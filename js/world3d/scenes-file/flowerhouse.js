(function(global){
'use strict';
/**
 * flowerhouse.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉魔法大学 · 北极铃兰温室花坊 (Saint Asra · Arctic Bellflower Conservatory)
 *
 * Ultra-Detailed HD-2D Victorian Cast-Iron & Glass Conservatory
 * 5-Pass Artisan Build: 精制 → 再精细化 → 高质量化 → 创意化 → 检查
 * Innovations:
 *   1. 北极铃兰·霜萤齐放（46 株 3D 铃兰按径向冰魔力波浪逐层点亮 + 72 颗上升治愈霜萤光孢子）
 *   2. 温室雾化彩虹幕（旋转黄铜喷雾阀门激发喷泉水雾，在穹顶下凝聚 11.3m 绚丽双层 3D 弧形悬浮彩虹）
 */

const SCENE_META = {
  id: 'flowerhouse',
  walkBounds: { minX: -16, maxX: 16, minZ: -2.5, maxZ: 2.8 },
  camera: { height: 5.1, dist: 14.8, fov: 37, lookY: 2.45, minX: -10.5, maxX: 10.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '北极铃兰·霜萤齐放（以冰系微魔力唤醒整片铃兰星海齐放冷白冰光并飘起治愈光孢子）',
    '温室雾化彩虹幕（开启喷雾阀门在玻璃穹顶下浮现一道绚丽的3D弧形悬浮小彩虹）',
  ],
};

/* ============================================================================
 * Deterministic Seeded PRNG (保证每次进入温室花株排布和谐如画)
 * ============================================================================ */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function setSrgb(THREE, tex) {
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
 * Pass 2 Procedural Textures: 温室湿润花砖、维多利亚铁艺蕾丝、园艺台亚麻花谱
 * ============================================================================ */
function createConservatoryPavingTextures(THREE, tracker) {
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');

  const rc = document.createElement('canvas');
  rc.width = sz; rc.height = sz;
  const rctx = rc.getContext('2d');

  const rng = makeRng(20260417);

  // Moist mossy mortar base
  ctx.fillStyle = '#4e5d56';
  ctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#a8a8a8';
  rctx.fillRect(0, 0, sz, sz);

  // Alternating white limestone flagstones & inlaid river pebble mosaics
  const tile = 128;
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const x = gx * tile;
      const y = gy * tile;
      const isFlagstone = (gx + gy) % 2 === 0;
      if (isFlagstone) {
        const lum = 216 + Math.floor((rng() - 0.5) * 18);
        ctx.fillStyle = `rgb(${lum - 2}, ${lum + 3}, ${Math.min(255, lum + 8)})`;
        ctx.fillRect(x + 4, y + 4, tile - 8, tile - 8);
        // Subtle bevel & botanical corner rosette inlay
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 7, y + 7, tile - 14, tile - 14);
        ctx.strokeStyle = 'rgba(130,155,168,0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x + tile * 0.5, y + tile * 0.5, 22, 0, Math.PI * 2);
        ctx.stroke();

        // Smooth wet limestone roughness
        const rv = 92 + Math.floor(rng() * 44);
        rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rctx.fillRect(x + 4, y + 4, tile - 8, tile - 8);
      } else {
        // River cobble pebble inlay bed
        ctx.fillStyle = '#5c6965';
        ctx.fillRect(x + 3, y + 3, tile - 6, tile - 6);
        for (let py = 0; py < 4; py++) {
          for (let px = 0; px < 4; px++) {
            const cx = x + 16 + px * 30 + (rng() - 0.5) * 6;
            const cy = y + 16 + py * 30 + (rng() - 0.5) * 6;
            const rx = 10 + rng() * 3.5;
            const ry = 8 + rng() * 3.5;
            const tone = 152 + Math.floor((rng() - 0.5) * 42);
            ctx.fillStyle = `rgb(${tone - 4}, ${tone + 4}, ${Math.min(245, tone + 12)})`;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(240,250,255,0.28)';
            ctx.beginPath();
            ctx.ellipse(cx - 2, cy - 2, rx * 0.45, ry * 0.35, 0, 0, Math.PI * 2);
            ctx.fill();

            const rv = 68 + Math.floor(rng() * 55);
            rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
            rctx.beginPath();
            rctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            rctx.fill();
          }
        }
      }
      // Fine emerald moss accents along mortar seams
      for (let m = 0; m < 6; m++) {
        const mx = x + (rng() > 0.5 ? rng() * tile : (rng() > 0.5 ? 2 : tile - 4));
        const my = y + (rng() > 0.5 ? (rng() > 0.5 ? 2 : tile - 4) : rng() * tile);
        ctx.fillStyle = `rgba(74, 136, 86, ${0.28 + rng() * 0.32})`;
        ctx.beginPath();
        ctx.arc(mx, my, 2.5 + rng() * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Soft glossy mist dampness patches in roughnessMap
  for (let i = 0; i < 8; i++) {
    const px = rng() * sz, py = rng() * sz, pr = 42 + rng() * 68;
    const g = rctx.createRadialGradient(px, py, 4, px, py, pr);
    g.addColorStop(0, 'rgba(24,24,24,0.85)');
    g.addColorStop(1, 'rgba(160,160,160,0)');
    rctx.fillStyle = g;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  const map = tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 4.5);
  map.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rc));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 4.5);
  roughnessMap.anisotropy = 4;

  return { map, roughnessMap };
}

function createVictorianFiligreeTexture(THREE, tracker) {
  const w = 512, h = 160;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = '#f4f8fc';
  ctx.fillStyle = '#edf4fa';
  // Top & bottom cast-iron border rails
  ctx.fillRect(0, 4, w, 10);
  ctx.fillRect(0, h - 14, w, 10);

  // Repeating Victorian botanical scroll medallions
  const step = 64;
  for (let x = 0; x < w; x += step) {
    const cx = x + step * 0.5;
    const cy = h * 0.5;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.stroke();

    // Inner 4-petal bellflower rosette
    ctx.lineWidth = 3.5;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Delicate vertical pickets & corner volutes
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, 12); ctx.lineTo(x, h - 12);
    ctx.moveTo(cx - 28, 22); ctx.quadraticCurveTo(cx, 6, cx + 28, 22);
    ctx.moveTo(cx - 28, h - 22); ctx.quadraticCurveTo(cx, h - 6, cx + 28, h - 22);
    ctx.stroke();
  }

  const tex = tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

function createBotanicalLinenTexture(THREE, tracker) {
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  // Cream woven linen background
  ctx.fillStyle = '#f6f2e9';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(180,170,152,0.22)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 6) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 0; y < h; y += 6) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  // Embroidered ice-blue hem borders
  ctx.strokeStyle = '#7db8e8';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = '#b9dcfa';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Subtle botanical corner sprigs
  const corners = [[42, 42], [w - 42, 42], [42, h - 42], [w - 42, h - 42]];
  corners.forEach(([cx, cy]) => {
    ctx.fillStyle = '#5c9c72';
    ctx.beginPath(); ctx.ellipse(cx, cy, 12, 5, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath(); ctx.arc(cx + 8, cy - 6, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx - 7, cy + 5, 4, 0, Math.PI * 2); ctx.fill();
  });

  const tex = tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
  return tex;
}

function createBotanicalSketchPageTexture(THREE, tracker) {
  const w = 256, h = 192;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  // Cream parchment open spread
  ctx.fillStyle = '#fbf6e8';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(130,110,85,0.22)';
  ctx.fillRect(w * 0.5 - 2, 4, 4, h - 8);
  ctx.strokeStyle = '#c8b698';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Left page: Arctic Bellflower botanical ink & watercolor drawing
  ctx.strokeStyle = '#2d6a4f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(52, 162);
  ctx.quadraticCurveTo(44, 92, 86, 44);
  ctx.stroke();
  ctx.fillStyle = 'rgba(64,145,108,0.65)';
  ctx.beginPath(); ctx.ellipse(42, 134, 12, 34, -0.35, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(72, 138, 10, 30, 0.35, 0, Math.PI * 2); ctx.fill();
  // Little drawn ice-white flower bells
  const bells = [[64, 78], [76, 60], [88, 48], [58, 98]];
  bells.forEach(([bx, by]) => {
    ctx.fillStyle = '#dbeafe';
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, by + 6, 7, Math.PI, 0);
    ctx.lineTo(bx + 8, by + 13);
    ctx.lineTo(bx - 8, by + 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Right page: Delicate handwritten notes & magic rune notes
  ctx.fillStyle = '#4a5568';
  for (let i = 0; i < 8; i++) {
    const rw = 62 + ((i * 23) % 34);
    ctx.fillRect(144, 28 + i * 16, rw, 3);
  }
  // Tiny ice-crystal diagram at bottom right
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.8;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(192, 162);
    ctx.lineTo(192 + Math.cos(a) * 14, 162 + Math.sin(a) * 14);
    ctx.stroke();
  }

  return tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
}

/* ============================================================================
 * Pass 2 Shared Geometries for Articulated 3D Arctic Bellflowers (北极铃兰)
 * ============================================================================ */
function mergePlacedGeos(THREE, baseGeo, transforms) {
  const srcPos = baseGeo.attributes.position;
  const srcNorm = baseGeo.attributes.normal;
  const srcIdx = baseGeo.index;
  const vCount = srcPos.count;
  const positions = new Float32Array(vCount * transforms.length * 3);
  const normals = new Float32Array(vCount * transforms.length * 3);
  const indices = [];
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nMat = new THREE.Matrix3();

  for (let t = 0; t < transforms.length; t++) {
    const m = transforms[t];
    nMat.getNormalMatrix(m);
    const vOff = t * vCount;
    for (let i = 0; i < vCount; i++) {
      v.fromBufferAttribute(srcPos, i).applyMatrix4(m);
      positions[(vOff + i) * 3] = v.x;
      positions[(vOff + i) * 3 + 1] = v.y;
      positions[(vOff + i) * 3 + 2] = v.z;
      if (srcNorm) {
        n.fromBufferAttribute(srcNorm, i).applyMatrix3(nMat).normalize();
        normals[(vOff + i) * 3] = n.x;
        normals[(vOff + i) * 3 + 1] = n.y;
        normals[(vOff + i) * 3 + 2] = n.z;
      }
    }
    if (srcIdx) {
      for (let k = 0; k < srcIdx.count; k++) indices.push(srcIdx.getX(k) + vOff);
    } else {
      for (let k = 0; k < vCount; k++) indices.push(k + vOff);
    }
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setIndex(indices);
  if (!srcNorm) merged.computeVertexNormals();
  return merged;
}

function createBellflowerSharedGeos(THREE, tracker) {
  // 1. Flared bell-shaped lily-of-the-valley blossom cup (LatheGeometry, apex at y=0, hangs downward to -0.17)
  const bellPts = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.032, -0.014),
    new THREE.Vector2(0.068, -0.052),
    new THREE.Vector2(0.088, -0.108),
    new THREE.Vector2(0.104, -0.152),
    new THREE.Vector2(0.118, -0.176),
    new THREE.Vector2(0.098, -0.168),
  ];
  const bellGeo = tracker.geo(new THREE.LatheGeometry(bellPts, 10));

  // 2. Gracefully curved broad lance leaf (PlaneGeometry bent along Z & Y)
  const leafGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.92, 3, 7));
  const lPos = leafGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const x = lPos.getX(i);
    const y = lPos.getY(i); // -0.46 to +0.46
    const t = Math.max(0, Math.min(1, (y + 0.46) / 0.92)); // 0 base -> 1 tip (clamped against Float32 -0.0)
    // Taper to pointed lance silhouette
    const widthProfile = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const nx = x * widthProfile * 1.15;
    // Outward grace arch + gentle central rib cupping
    const archZ = Math.pow(t, 1.85) * 0.42 + Math.abs(nx) * 0.14;
    const ny = t * 0.88 - Math.pow(t, 2.8) * 0.14;
    lPos.setXYZ(i, nx, ny, archZ);
  }
  leafGeo.computeVertexNormals();

  // 3. Arching slender flower stem (TubeGeometry along QuadraticBezierCurve3)
  const stemCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, 0.78, 0.18),
    new THREE.Vector3(0.14, 0.86, 0.56)
  );
  const stemGeo = tracker.geo(new THREE.TubeGeometry(stemCurve, 12, 0.015, 5, false));

  // Pre-sampled anchor points along upper arch of stem for 5 drooping flower bells
  const bellAnchors = [0.46, 0.60, 0.73, 0.86, 0.98].map((t) => stemCurve.getPoint(t));

  // 4. Tiny glowing crystal stamen bead inside each bell
  const stamenGeo = tracker.geo(new THREE.OctahedronGeometry(0.028, 0));

  // 5. Pre-merged 5-bell & 5-stamen cluster geometries for ultra-fast GPU rendering at 60 FPS!
  const dummy = new THREE.Object3D();
  const bellMatrices = [];
  const stamenMatrices = [];
  bellAnchors.forEach((pt, b) => {
    const bSc = 0.88 + (4 - b) * 0.06;
    dummy.position.set(pt.x, pt.y - 0.01, pt.z);
    dummy.rotation.set(0, 0, -0.14 - b * 0.04);
    dummy.scale.setScalar(bSc);
    dummy.updateMatrix();
    bellMatrices.push(dummy.matrix.clone());

    dummy.position.set(pt.x + Math.sin(0.14 + b * 0.04) * 0.12 * bSc, pt.y - 0.01 - Math.cos(0.14 + b * 0.04) * 0.12 * bSc, pt.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1.0);
    dummy.updateMatrix();
    stamenMatrices.push(dummy.matrix.clone());
  });
  const stemBellsGeo = tracker.geo(mergePlacedGeos(THREE, bellGeo, bellMatrices));
  const stemStamensGeo = tracker.geo(mergePlacedGeos(THREE, stamenGeo, stamenMatrices));

  // 6. Taller slender inner sheathing leaf for richer 2-tier Arctic Bellflower rosettes
  const innerLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.16, 1.06, 3, 7));
  const ilPos = innerLeafGeo.attributes.position;
  for (let i = 0; i < ilPos.count; i++) {
    const x = ilPos.getX(i);
    const y = ilPos.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.53) / 1.06));
    const widthProfile = Math.sin(Math.pow(t, 0.78) * Math.PI);
    const nx = x * widthProfile * 1.05;
    const archZ = Math.pow(t, 2.05) * 0.28 + Math.abs(nx) * 0.16;
    const ny = t * 1.02 - Math.pow(t, 3.0) * 0.1;
    ilPos.setXYZ(i, nx, ny, archZ);
  }
  innerLeafGeo.computeVertexNormals();

  return { bellGeo, leafGeo, innerLeafGeo, stemGeo, bellAnchors, stamenGeo, stemBellsGeo, stemStamensGeo };
}

/* ============================================================================
 * High-Craft Botanical & Kew-Victorian Architectural Geometry Builders
 * (Zero cones / polyhedral spheres for plants; true beveled masonry & wrought iron)
 * ============================================================================ */
function mergeGeosArray(THREE, items) {
  let totalVerts = 0;
  const normalized = [];
  for (let idx = 0; idx < items.length; idx++) {
    const it = items[idx];
    const geo = it.geo || it;
    const mat = it.matrix || null;
    if (!geo || !geo.attributes || !geo.attributes.position) continue;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    normalized.push({ geo, mat });
    totalVerts += geo.attributes.position.count;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const indices = [];
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nMat = new THREE.Matrix3();
  let vOff = 0;

  for (let k = 0; k < normalized.length; k++) {
    const { geo, mat } = normalized[k];
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const idxAttr = geo.index;
    if (mat) nMat.getNormalMatrix(mat);

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (mat) v.applyMatrix4(mat);
      positions[(vOff + i) * 3] = Number.isFinite(v.x) ? v.x : 0;
      positions[(vOff + i) * 3 + 1] = Number.isFinite(v.y) ? v.y : 0;
      positions[(vOff + i) * 3 + 2] = Number.isFinite(v.z) ? v.z : 0;

      if (norm) {
        n.fromBufferAttribute(norm, i);
        if (mat) n.applyMatrix3(nMat);
        if (n.lengthSq() > 1e-8) n.normalize();
        else n.set(0, 1, 0);
      } else {
        n.set(0, 1, 0);
      }
      normals[(vOff + i) * 3] = n.x;
      normals[(vOff + i) * 3 + 1] = n.y;
      normals[(vOff + i) * 3 + 2] = n.z;
    }

    if (idxAttr) {
      for (let j = 0; j < idxAttr.count; j++) indices.push(idxAttr.getX(j) + vOff);
    } else {
      for (let j = 0; j < pos.count; j++) indices.push(j + vOff);
    }
    vOff += pos.count;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setIndex(indices);
  return out;
}

function createBeveledBoxGeo(THREE, tracker, w, h, d, bevel = 0.045) {
  const b = Math.min(bevel, Math.min(w, h, d) * 0.28);
  const iw = Math.max(0.04, w - b * 2);
  const ih = Math.max(0.04, h - b * 2);
  const id = Math.max(0.04, d - b * 2);
  const shape = new THREE.Shape();
  shape.moveTo(-iw * 0.5, -ih * 0.5);
  shape.lineTo(iw * 0.5, -ih * 0.5);
  shape.lineTo(iw * 0.5, ih * 0.5);
  shape.lineTo(-iw * 0.5, ih * 0.5);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.center();
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function createVictorianFinialGeo(THREE, tracker) {
  const pts = [
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.125, 0.04),
    new THREE.Vector2(0.068, 0.11),
    new THREE.Vector2(0.115, 0.19),
    new THREE.Vector2(0.095, 0.28),
    new THREE.Vector2(0.044, 0.36),
    new THREE.Vector2(0.072, 0.44),
    new THREE.Vector2(0.052, 0.52),
    new THREE.Vector2(0.022, 0.68),
    new THREE.Vector2(0.005, 0.82),
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function createVictorianBellShadeGeo(THREE, tracker, radius = 0.46, height = 0.36) {
  const pts = [
    new THREE.Vector2(0.04, height),
    new THREE.Vector2(0.11, height * 0.92),
    new THREE.Vector2(0.18, height * 0.72),
    new THREE.Vector2(0.32, height * 0.42),
    new THREE.Vector2(radius * 0.92, height * 0.14),
    new THREE.Vector2(radius, 0.0),
    new THREE.Vector2(radius * 0.96, -0.02),
  ];
  const geo = new THREE.LatheGeometry(pts, 16);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function createMediciUrnGeo(THREE, tracker) {
  const pts = [
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.25, 0.05),
    new THREE.Vector2(0.17, 0.11),
    new THREE.Vector2(0.11, 0.21),
    new THREE.Vector2(0.14, 0.29),
    new THREE.Vector2(0.28, 0.40),
    new THREE.Vector2(0.31, 0.54),
    new THREE.Vector2(0.29, 0.65),
    new THREE.Vector2(0.37, 0.72),
    new THREE.Vector2(0.35, 0.77),
    new THREE.Vector2(0.28, 0.74),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function createVictorianScrollBracketGeo(THREE, tracker) {
  // Forged cast-iron spandrel bracket lying in the YZ plane: origin at column capital corner,
  // sweeping upward (+Y) and outward (+Z) with twin C/S volute coils & filigree ring!
  const parts = [];
  const tempGeos = [];
  const pushPart = (g, mat = null) => {
    tempGeos.push(g);
    parts.push({ geo: g, matrix: mat });
  };

  // 1. Primary concave diagonal arch strut
  const chordCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0.0, 0.02),
    new THREE.Vector3(0, 0.78, 0.42),
    new THREE.Vector3(0, 1.38, 1.42)
  );
  pushPart(new THREE.TubeGeometry(chordCurve, 16, 0.042, 6, false));

  // 2. Vertical wall rail & top beam rail framing the spandrel triangle
  const vRail = new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.4, 0));
  const hRail = new THREE.LineCurve3(new THREE.Vector3(0, 1.4, 0), new THREE.Vector3(0, 1.4, 1.42));
  pushPart(new THREE.TubeGeometry(vRail, 6, 0.032, 6, false));
  pushPart(new THREE.TubeGeometry(hRail, 6, 0.032, 6, false));

  // 3. Large ornate Victorian S-scroll volute filling the spandrel heart
  const sScroll = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.24, 0.06),
    new THREE.Vector3(0, 0.56, 0.24),
    new THREE.Vector3(0, 0.94, 0.22),
    new THREE.Vector3(0, 1.18, 0.52),
    new THREE.Vector3(0, 1.14, 0.88),
    new THREE.Vector3(0, 0.94, 0.94),
    new THREE.Vector3(0, 0.86, 0.72),
    new THREE.Vector3(0, 1.00, 0.64),
  ]);
  pushPart(new THREE.TubeGeometry(sScroll, 22, 0.026, 6, false));

  // 4. Tight inner lower C-volute spiral
  const cScroll = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.76, 0.08),
    new THREE.Vector3(0, 1.06, 0.14),
    new THREE.Vector3(0, 1.28, 0.34),
    new THREE.Vector3(0, 1.24, 0.54),
    new THREE.Vector3(0, 1.08, 0.44),
  ]);
  pushPart(new THREE.TubeGeometry(cScroll, 14, 0.022, 5, false));

  // 5. Outer upper C-scroll near beam shoulder
  const uScroll = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.32, 0.78),
    new THREE.Vector3(0, 1.35, 1.12),
    new THREE.Vector3(0, 1.22, 1.24),
    new THREE.Vector3(0, 1.14, 1.08),
  ]);
  pushPart(new THREE.TubeGeometry(uScroll, 10, 0.02, 5, false));

  // 6. Central wrought-iron filigree medallion ring
  const ringGeo = new THREE.TorusGeometry(0.18, 0.024, 6, 16);
  const ringM = new THREE.Matrix4().makeRotationY(Math.PI * 0.5);
  ringM.setPosition(0, 0.98, 0.46);
  pushPart(ringGeo, ringM);

  const merged = mergeGeosArray(THREE, parts);
  tempGeos.forEach((g) => g.dispose());
  return tracker.geo(merged);
}

function createCurvedIvyLeafGeo(THREE, tracker) {
  // Sculpted 3-lobed curved ivy leaf blade with midrib crease and arching tip
  const g = new THREE.PlaneGeometry(0.22, 0.26, 4, 4);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); // -0.11..0.11
    const y = pos.getY(i); // -0.13..0.13
    const t = Math.max(0, Math.min(1, (y + 0.13) / 0.26));
    const lobe = 0.72 + 0.36 * Math.sin(t * Math.PI * 1.35) + 0.18 * Math.sin(t * Math.PI * 2.4);
    const taper = Math.sin(Math.pow(t, 0.65) * Math.PI);
    const nx = x * taper * lobe * 1.18;
    const ny = t * 0.24;
    const cupZ = Math.pow(t, 1.7) * 0.065 + Math.abs(nx) * 0.22 - (1 - t) * 0.012;
    pos.setXYZ(i, nx, ny, cupZ);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
}

function createSculptedRoseGeo(THREE, tracker) {
  // Authentic multi-whorl cupped white rose rosette (15 curved petals, zero spheres/dodecahedrons)
  const petal = new THREE.PlaneGeometry(0.11, 0.13, 3, 3);
  const pPos = petal.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i);
    const y = pPos.getY(i);
    const u = x / 0.055; // -1..1
    const t = Math.max(0, Math.min(1, (y + 0.065) / 0.13));
    const width = Math.sin(Math.pow(t, 0.58) * Math.PI) * (0.7 + 0.38 * t);
    const nx = x * width * 1.2;
    const ny = t * 0.135;
    const cup = (u * u) * 0.026 * (0.4 + 0.6 * t) - Math.pow(t, 2.2) * 0.022;
    pPos.setXYZ(i, nx, ny, cup);
  }
  petal.computeVertexNormals();

  const dummy = new THREE.Object3D();
  const mats = [];
  const tiers = [
    { count: 4, rad: 0.018, tilt: 0.30, sc: 0.66, yOff: 0.024, phase: 0.2 },
    { count: 5, rad: 0.036, tilt: 0.62, sc: 0.88, yOff: 0.012, phase: 0.85 },
    { count: 6, rad: 0.055, tilt: 0.98, sc: 1.08, yOff: 0.0, phase: 0.15 },
  ];
  tiers.forEach((tr) => {
    for (let k = 0; k < tr.count; k++) {
      const a = (k / tr.count) * Math.PI * 2 + tr.phase;
      dummy.position.set(Math.cos(a) * tr.rad, tr.yOff, Math.sin(a) * tr.rad);
      dummy.rotation.set(0, -a + Math.PI * 0.5, 0);
      dummy.rotateX(tr.tilt);
      dummy.scale.setScalar(tr.sc);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }
  });
  const merged = mergePlacedGeos(THREE, petal, mats);
  petal.dispose();
  return tracker.geo(merged);
}

function createHydrangeaClusterGeo(THREE, tracker) {
  // Airy domed cluster of 5 delicate 4-petal hydrangea florets (zero icosahedrons!)
  const floretPetal = new THREE.PlaneGeometry(0.052, 0.062, 2, 2);
  const fPos = floretPetal.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const y = fPos.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.031) / 0.062));
    const w = Math.sin(Math.pow(t, 0.65) * Math.PI);
    fPos.setXYZ(i, x * w * 1.15, t * 0.062, Math.pow(t, 1.5) * 0.012 + Math.abs(x) * 0.18);
  }
  floretPetal.computeVertexNormals();

  const dummy = new THREE.Object3D();
  const mats = [];
  const floretOffsets = [
    [0, 0.045, 0, 0, 0, 0],
    [0.065, 0.015, 0.038, 0.35, 0.4, -0.45],
    [-0.062, 0.018, 0.042, 0.32, -0.5, 0.42],
    [0.038, 0.012, -0.062, -0.42, 0.25, -0.32],
    [-0.042, 0.015, -0.058, -0.38, -0.3, 0.36],
  ];
  floretOffsets.forEach(([ox, oy, oz, rx, ry, rz], fi) => {
    for (let p = 0; p < 4; p++) {
      const pa = (p / 4) * Math.PI * 2 + fi * 0.38;
      dummy.position.set(ox, oy, oz);
      dummy.rotation.set(rx, ry + pa, rz);
      dummy.rotateX(1.22);
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }
  });
  const merged = mergePlacedGeos(THREE, floretPetal, mats);
  floretPetal.dispose();
  return tracker.geo(merged);
}

function createSnowLotusGeo(THREE, tracker) {
  // Multi-tier Arctic Snow Lotus (雪莲): 3 concentric rings of sculpted translucent pointed petals
  const petal = new THREE.PlaneGeometry(0.14, 0.28, 3, 5);
  const pPos = petal.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i);
    const y = pPos.getY(i);
    const u = x / 0.07;
    const t = Math.max(0, Math.min(1, (y + 0.14) / 0.28));
    // Pointed ovate lotus bract silhouette
    const width = Math.sin(Math.pow(t, 0.68) * Math.PI) * (1.05 - 0.18 * t);
    const nx = x * width * 1.18;
    const ny = t * 0.28;
    // Spoon-like inward cupping with gently flared pointed apex
    const cupZ = (u * u) * 0.034 * Math.sin(t * Math.PI) - Math.pow(t, 2.2) * 0.025 + Math.pow(t, 1.35) * 0.055;
    pPos.setXYZ(i, nx, ny, cupZ);
  }
  petal.computeVertexNormals();

  const dummy = new THREE.Object3D();
  const mats = [];
  const rings = [
    { count: 9, rad: 0.055, tilt: 1.18, sc: 1.15, y: 0.01, phase: 0.0 },
    { count: 7, rad: 0.042, tilt: 0.72, sc: 0.94, y: 0.035, phase: 0.45 },
    { count: 5, rad: 0.024, tilt: 0.34, sc: 0.72, y: 0.058, phase: 0.9 },
  ];
  rings.forEach((rg) => {
    for (let k = 0; k < rg.count; k++) {
      const a = (k / rg.count) * Math.PI * 2 + rg.phase;
      dummy.position.set(Math.cos(a) * rg.rad, rg.y, Math.sin(a) * rg.rad);
      dummy.rotation.set(0, -a + Math.PI * 0.5, 0);
      dummy.rotateX(rg.tilt);
      dummy.scale.setScalar(rg.sc);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }
  });
  const petalsGeo = tracker.geo(mergePlacedGeos(THREE, petal, mats));
  petal.dispose();

  // Crystalline golden-ice lotus heart crown
  const corePts = [
    new THREE.Vector2(0.005, 0.02),
    new THREE.Vector2(0.068, 0.05),
    new THREE.Vector2(0.082, 0.11),
    new THREE.Vector2(0.054, 0.16),
    new THREE.Vector2(0.006, 0.19),
  ];
  const coreGeo = tracker.geo(new THREE.LatheGeometry(corePts, 10));
  return { petalsGeo, coreGeo };
}

function createFernFrondGeo(THREE, tracker) {
  // Arching pinnate conservatory fern frond (curved rachis + 10 pairs of sculpted curved pinnae!)
  const rachisCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.62, 0.34),
    new THREE.Vector3(0, 0.44, 1.08)
  );
  const rachisGeo = new THREE.TubeGeometry(rachisCurve, 12, 0.008, 4, false);

  const pinnaGeo = new THREE.PlaneGeometry(0.075, 0.26, 2, 3);
  const pp = pinnaGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i);
    const y = pp.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.13) / 0.26));
    const taper = Math.sin(Math.pow(t, 0.62) * Math.PI);
    pp.setXYZ(i, x * taper * 1.12, t * 0.25, Math.pow(t, 1.6) * 0.032 + Math.abs(x) * 0.12);
  }
  pinnaGeo.computeVertexNormals();

  const parts = [{ geo: rachisGeo, matrix: null }];
  const dummy = new THREE.Object3D();
  const tangent = new THREE.Vector3();
  const pinnaMatrices = [];

  for (let pair = 0; pair < 10; pair++) {
    const u = 0.14 + (pair / 9) * 0.80;
    const pt = rachisCurve.getPoint(u);
    rachisCurve.getTangent(u, tangent);
    const pitch = Math.atan2(tangent.y, Math.max(0.001, tangent.z));
    const env = Math.sin(Math.pow(u, 0.72) * Math.PI);
    const lenSc = 0.42 + env * 0.92;

    [-1, 1].forEach((side) => {
      dummy.position.set(pt.x, pt.y, pt.z);
      dummy.rotation.set(Math.PI * 0.5 - pitch * 0.75, side * 0.34, -side * 1.24);
      dummy.scale.set(0.85, lenSc, 1.0);
      dummy.updateMatrix();
      pinnaMatrices.push(dummy.matrix.clone());
    });
  }
  const allPinnaeGeo = mergePlacedGeos(THREE, pinnaGeo, pinnaMatrices);
  parts.push({ geo: allPinnaeGeo, matrix: null });

  const merged = mergeGeosArray(THREE, parts);
  rachisGeo.dispose();
  pinnaGeo.dispose();
  allPinnaeGeo.dispose();
  return tracker.geo(merged);
}

/* ============================================================================
 * Main Scene Builder: 圣阿斯拉 · 北极铃兰温室花坊
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = makeRng(88421);

  const updatables = [];
  const allMarkers = [];
  const pendingTimers = [];
  const scheduleSfx = (fn, ms) => {
    const id = setTimeout(() => {
      try { fn(); } catch (_) {}
    }, ms);
    pendingTimers.push(id);
  };

  /* --------------------------------------------------------------------------
   * PASS 1: 精制 — 远景花园天穹球幕 + 维多利亚白铁艺玻璃穹顶 + 地面与门廊
   * -------------------------------------------------------------------------- */

  // 1A. Full-Horizon Exterior Botanical Garden & Sky Sphere Backdrop
  //     (radius 58m enclosing the entire conservatory & outer trees so zero clipping & zero black void!)
  const backdropGeo = tracker.geo(new THREE.SphereGeometry(58, 36, 22));
  const backdropMat = tracker.mat(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: 1.0 },
      uDusk: { value: 0.0 },
      uNight: { value: 0.0 },
      uFog: { value: 0.0 },
      uFlash: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      varying vec2 vUv;
      void main() {
        vDir = normalize(position);
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSun;
      uniform float uDusk;
      uniform float uNight;
      uniform float uFog;
      uniform float uFlash;
      varying vec3 vDir;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        float h = clamp(vDir.y * 0.92 + 0.14, 0.0, 1.0);
        float az = atan(vDir.x, -vDir.z); // 0 directly behind conservatory center

        // Dawn / Dusk / Night blended sky outside the conservatory glass
        vec3 dawnTop = vec3(0.36, 0.65, 0.94);
        vec3 dawnHor = vec3(0.91, 0.96, 0.99);
        vec3 duskTop = vec3(0.18, 0.21, 0.44);
        vec3 duskHor = vec3(0.98, 0.64, 0.50);
        vec3 nightTop = vec3(0.05, 0.09, 0.22);
        vec3 nightHor = vec3(0.15, 0.25, 0.46);

        float wSum = max(0.001, uSun + uDusk + uNight);
        vec3 topCol = (dawnTop * uSun + duskTop * uDusk + nightTop * uNight) / wSum;
        vec3 horCol = (dawnHor * uSun + duskHor * uDusk + nightHor * uNight) / wSum;
        vec3 col = mix(horCol, topCol, smoothstep(0.08, 0.72, h));

        // Drifting soft morning/dusk cloud ribbons overhead & behind glass
        float cx = az * 3.4 + uTime * 0.018;
        float cloud = sin(cx * 2.1) * cos(cx * 3.5 + h * 11.0) * 0.5 + 0.5;
        float cloudBand = smoothstep(0.22, 0.46, h) * smoothstep(0.95, 0.50, h);
        vec3 cloudCol = mix(vec3(1.0, 0.99, 0.97), vec3(1.0, 0.80, 0.68), uDusk);
        cloudCol = mix(cloudCol, vec3(0.30, 0.42, 0.66), uNight);
        col = mix(col, cloudCol, cloud * cloudBand * 0.34);

        // Soft moon halo & twinkling stars outside at night
        if (uNight > 0.10) {
          vec2 moonD = vec2((az - 0.36) * 1.4, vDir.y - 0.34);
          float moonGlow = exp(-dot(moonD, moonD) * 16.0);
          float moonDisc = 1.0 - smoothstep(0.044, 0.050, length(moonD));
          col += vec3(0.86, 0.93, 1.0) * (moonGlow * 0.48 + moonDisc * 0.95) * uNight;
          vec2 sg = floor(vec2(az * 32.0, vDir.y * 58.0));
          float sh = hash(sg);
          if (sh > 0.974 && vDir.y > 0.16) {
            float tw = 0.6 + 0.4 * sin(uTime * 2.6 + sh * 90.0);
            col += vec3(0.85, 0.94, 1.0) * tw * uNight * 0.88;
          }
        }

        // Distant Saint Asra Academy spires & misty botanical garden canopy skyline
        float treesFar = 0.17 + 0.038 * sin(az * 7.2) + 0.024 * cos(az * 14.5) + 0.014 * sin(az * 24.0);
        float spire1 = exp(-pow((az + 0.52) * 11.0, 2.0)) * 0.17;
        float spire2 = exp(-pow((az - 0.58) * 10.5, 2.0)) * 0.19;
        float spire3 = exp(-pow((az - 0.08) * 14.0, 2.0)) * 0.11;
        float skyline = max(treesFar, 0.17 + spire1 + spire2 + spire3);

        vec3 farTreeCol = mix(vec3(0.42, 0.62, 0.58), vec3(0.35, 0.30, 0.43), uDusk);
        farTreeCol = mix(farTreeCol, vec3(0.09, 0.16, 0.28), uNight);
        col = mix(col, farTreeCol, smoothstep(skyline + 0.014, skyline - 0.01, h));

        // Near lush garden hedges outside the conservatory walls
        float treesNear = 0.13 + 0.032 * sin(az * 10.2 + 1.1) + 0.018 * cos(az * 19.0);
        vec3 nearTreeCol = mix(vec3(0.24, 0.46, 0.36), vec3(0.23, 0.21, 0.28), uDusk);
        nearTreeCol = mix(nearTreeCol, vec3(0.06, 0.13, 0.18), uNight);
        col = mix(col, nearTreeCol, smoothstep(treesNear + 0.012, treesNear - 0.008, h));

        // Soft outdoor atmospheric mist + storm lightning glint
        vec3 fogTint = mix(vec3(0.84, 0.90, 0.96), vec3(0.20, 0.28, 0.44), uNight);
        col = mix(col, fogTint, uFog * 0.42);
        col += vec3(0.75, 0.88, 1.0) * uFlash * 0.55;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const backdropMesh = new THREE.Mesh(backdropGeo, backdropMat);
  backdropMesh.position.set(0, 2.0, -2.0);
  backdropMesh.renderOrder = 0;
  group.add(backdropMesh);

  // Exterior garden turf apron surrounding the conservatory outside the glass walls
  const outerLawnMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x355c42,
    roughness: 0.92,
    metalness: 0.02,
  }));
  const outerLawn = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(54, 36)), outerLawnMat);
  outerLawn.rotation.x = -Math.PI * 0.5;
  outerLawn.position.set(0, -0.06, -4.0);
  group.add(outerLawn);

  // Exterior stylized silhouetted garden trees just beyond the glass so parallax depth reads richly!
  const outerTreeSpecs = [
    [-20, -14.8, 'birch', 1.25, 11],
    [-12.5, -15.4, 'oak', 1.35, 22],
    [-4.2, -15.8, 'birch', 1.18, 33],
    [5.0, -15.6, 'cherry', 1.22, 44],
    [13.4, -15.2, 'birch', 1.3, 55],
    [20.5, -14.6, 'oak', 1.2, 66],
  ];
  outerTreeSpecs.forEach(([tx, tz, style, sc, seed]) => {
    const tr = H.createStylizedTree(tracker, { style, scale: sc, seed });
    tr.group.position.set(tx, -0.3, tz);
    group.add(tr.group);
    updatables.push(tr);
  });

  // 1B. Safe PBR Texture Channel Resolvers & Conservatory Architectural Materials
  function cloneRepeatTex(baseTex, rx = 1, ry = 1) {
    if (!baseTex) return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }
  function resolveNormalTex(baseTex, key, rx = 1, ry = 1) {
    const raw = baseTex?.userData?.normalMap || worldTex?.normals?.[key] || null;
    return raw ? cloneRepeatTex(raw, rx, ry) : null;
  }
  function resolveRoughTex(baseTex, key, rx = 1, ry = 1) {
    const raw = baseTex?.userData?.roughnessMap || worldTex?.roughness?.[key] || null;
    return raw ? cloneRepeatTex(raw, rx, ry) : null;
  }

  const ironNorm = resolveNormalTex(null, 'iron', 2, 2);
  const ironRough = resolveRoughTex(null, 'iron', 2, 2);
  const whiteIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8fc,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    roughness: 0.34,
    metalness: 0.28,
  }));
  const whiteIronTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3edf8,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    roughness: 0.38,
    metalness: 0.24,
  }));
  const darkIronMullionMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6e4f2,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
    roughness: 0.32,
    metalness: 0.36,
  }));

  const basePorcelainStoneTex = worldTex.stoneWall('porcelain');
  const marbleWallTex = cloneRepeatTex(basePorcelainStoneTex, 6, 1.2);
  const ashlarNorm = resolveNormalTex(basePorcelainStoneTex, 'ashlar', 6, 1.2);
  const ashlarRough = resolveRoughTex(basePorcelainStoneTex, 'ashlar', 6, 1.2);

  const whiteStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f5fa,
    map: marbleWallTex,
    ...(ashlarNorm ? { normalMap: ashlarNorm, normalScale: new THREE.Vector2(0.68, 0.68) } : {}),
    ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
    roughness: 0.62,
    metalness: 0.06,
  }));

  const marbleNorm = resolveNormalTex(null, 'marble', 2, 2);
  const marbleRough = resolveRoughTex(null, 'marble', 2, 2);
  const carvedCopingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7fafd,
    ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    ...(marbleRough ? { roughnessMap: marbleRough } : {}),
    roughness: 0.44,
    metalness: 0.08,
  }));
  const recessedStonePanelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce6f2,
    map: cloneRepeatTex(basePorcelainStoneTex, 3, 1),
    ...(ashlarNorm ? { normalMap: resolveNormalTex(basePorcelainStoneTex, 'ashlar', 3, 1), normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
    roughness: 0.68,
    metalness: 0.05,
  }));
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263327,
    ...(resolveNormalTex(null, 'cobble', 4, 2) ? { normalMap: resolveNormalTex(null, 'cobble', 4, 2), normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    roughness: 0.94,
    metalness: 0.02,
  }));
  const brassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd9b056,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.18, 0.18) } : {}),
    roughness: 0.24,
    metalness: 0.88,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  }));
  const woodBase = worldTex.woodPlanks('warm');
  const woodNorm = resolveNormalTex(woodBase?.map, 'walnut', 2, 2);
  const woodRough = resolveRoughTex(woodBase?.map, 'walnut', 2, 2);
  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x82593a,
    map: woodBase?.map || null,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.52, 0.52) } : {}),
    ...(woodRough ? { roughnessMap: woodRough } : {}),
    roughness: 0.64,
    metalness: 0.05,
  }));

  // 1C. Conservatory Ground & Moist Botanical Flagstone Paving (wide x ∈ [-28, 28], z ∈ [-15, 7])
  const pavingTex = createConservatoryPavingTextures(THREE, tracker);
  const floorNorm = resolveNormalTex(null, 'cobble', 9, 4.5);
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fa,
    map: pavingTex.map,
    roughnessMap: pavingTex.roughnessMap,
    ...(floorNorm ? { normalMap: floorNorm, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
    roughness: 0.72,
    metalness: 0.08,
  }));
  const mainFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(58, 24)), floorMat);
  mainFloor.rotation.x = -Math.PI * 0.5;
  mainFloor.position.set(0, 0, -4.0);
  mainFloor.receiveShadow = true;
  group.add(mainFloor);

  // Decorative white-marble compass medallion mosaic inlay beneath central fountain & walkway
  const inlayMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf5f9ff,
    ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
    roughness: 0.32,
    metalness: 0.12,
  }));
  const inlayRingOuter = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(2.55, 2.88, 36)), inlayMat);
  inlayRingOuter.rotation.x = -Math.PI * 0.5;
  inlayRingOuter.position.set(0, 0.015, -3.2);
  const walkwayBorderL = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 34, 0.10, 0.24, 0.028), carvedCopingMat);
  walkwayBorderL.position.set(0, 0.05, 3.05);
  const walkwayBorderBackL = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 11.6, 0.11, 0.24, 0.028), carvedCopingMat);
  walkwayBorderBackL.position.set(-9.2, 0.055, -2.72);
  const walkwayBorderBackR = walkwayBorderBackL.clone();
  walkwayBorderBackR.position.x = 9.2;
  group.add(inlayRingOuter, walkwayBorderL, walkwayBorderBackL, walkwayBorderBackR);

  // 1D. Victorian Ashlar Stone Perimeter Dwarf Walls (with Molded Plinth, Dado Panels & Beveled Coping!)
  const rearPlinth = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 52.5, 0.26, 0.78, 0.04), carvedCopingMat);
  rearPlinth.position.set(0, 0.13, -11.5);
  const rearDwarfWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(52, 1.18, 0.60)), whiteStoneMat);
  rearDwarfWall.position.set(0, 0.80, -11.5);
  rearDwarfWall.receiveShadow = true;
  const rearDadoCornice = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 52.3, 0.12, 0.70, 0.03), whiteIronTrimMat);
  rearDadoCornice.position.set(0, 1.36, -11.5);
  const rearCoping = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 52.6, 0.19, 0.84, 0.045), carvedCopingMat);
  rearCoping.position.set(0, 1.48, -11.5);
  group.add(rearPlinth, rearDwarfWall, rearDadoCornice, rearCoping);

  // Carved ashlar recessed wall panels & cast-iron ventilation grille rosettes between every rear bay!
  const wallPanelGeo = createBeveledBoxGeo(THREE, tracker, 3.7, 0.78, 0.12, 0.03);
  const ventGrilleRingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.026, 6, 16));
  const ventBarGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.026, 0.026));
  for (let bx = -21.6; bx <= 21.6; bx += 4.8) {
    const pan = new THREE.Mesh(wallPanelGeo, recessedStonePanelMat);
    pan.position.set(bx, 0.80, -11.18);
    const vRing = new THREE.Mesh(ventGrilleRingGeo, darkIronMullionMat);
    vRing.position.set(bx, 0.80, -11.10);
    const vBarH = new THREE.Mesh(ventBarGeo, darkIronMullionMat);
    vBarH.position.set(bx, 0.80, -11.10);
    const vBarV = new THREE.Mesh(ventBarGeo, darkIronMullionMat);
    vBarV.position.set(bx, 0.80, -11.10);
    vBarV.rotation.z = Math.PI * 0.5;
    group.add(pan, vRing, vBarH, vBarV);
  }

  // Left & Right side wing dwarf walls (with beveled plinth & stone coping sealing x = ±24.5)
  [-1, 1].forEach((side) => {
    const sx = side * 24.5;
    const endPlinth = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.82, 0.24, 18.7, 0.035), carvedCopingMat);
    endPlinth.position.set(sx, 0.12, -2.6);
    const endWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.65, 1.24, 18.5)), whiteStoneMat);
    endWall.position.set(sx, 0.78, -2.6);
    const endCop = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.88, 0.19, 18.9, 0.045), carvedCopingMat);
    endCop.position.set(sx, 1.48, -2.6);
    group.add(endPlinth, endWall, endCop);

    // Side bay low wall segments beside portals (x = ±16.4, rear half z ∈ [-11.5, -1.6])
    const bayPlinth = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.70, 0.22, 9.75, 0.03), carvedCopingMat);
    bayPlinth.position.set(side * 16.4, 0.11, -6.7);
    const bayWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 1.20, 9.6)), whiteStoneMat);
    bayWall.position.set(side * 16.4, 0.76, -6.7);
    const bayCop = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.76, 0.18, 9.9, 0.04), carvedCopingMat);
    bayCop.position.set(side * 16.4, 1.44, -6.7);
    group.add(bayPlinth, bayWall, bayCop);
  });

  // 1E. Kew Gardens Victorian Cast-Iron Open-Web Arch Ribs, Fine Glazing Muntins, Scrollwork Brackets & Lantern Cupola
  const filigreeTex = createVictorianFiligreeTexture(THREE, tracker);
  const filigreeMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: filigreeTex,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.36,
    metalness: 0.24,
  }));

  // Outer vaulted rib profile from rear wall (z = -11.2, y = 1.4) curving over apex (z = -4.0, y = 11.35) to front soffit
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.4, -11.2),
    new THREE.Vector3(0, 5.4, -11.15),
    new THREE.Vector3(0, 9.2, -8.8),
    new THREE.Vector3(0, 11.35, -4.0),
    new THREE.Vector3(0, 10.6, 1.2),
    new THREE.Vector3(0, 8.2, 5.2),
  ]);
  // Inner parallel wrought-iron truss chord curve offset ~0.34m inward for genuine open-web Kew conservatory arches!
  const innerChordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 5.55, -10.78),
    new THREE.Vector3(0, 8.92, -8.56),
    new THREE.Vector3(0, 10.98, -4.0),
    new THREE.Vector3(0, 10.25, 1.05),
    new THREE.Vector3(0, 7.95, 4.92),
  ]);

  const mainRibGeo = tracker.geo(new THREE.TubeGeometry(ribCurve, 32, 0.135, 8, false));
  const innerChordGeo = tracker.geo(new THREE.TubeGeometry(innerChordCurve, 28, 0.068, 7, false));
  const fineMullionRibGeo = tracker.geo(new THREE.TubeGeometry(ribCurve, 26, 0.036, 5, false));

  // Pre-build open-web circular filigree rings between outer rib & inner truss chord (merged into 1 geometry per rib!)
  const trussWebParts = [];
  const trussTempGeos = [];
  const trussRingBase = new THREE.TorusGeometry(0.135, 0.022, 5, 12);
  trussTempGeos.push(trussRingBase);
  const trussStrutBase = new THREE.CylinderGeometry(0.018, 0.018, 0.36, 5);
  trussTempGeos.push(trussStrutBase);
  const tDummy = new THREE.Object3D();
  for (let s = 0; s < 14; s++) {
    const uIn = 0.04 + (s / 13) * 0.92;
    const uOut = 0.24 + (s / 13) * 0.74;
    const pIn = innerChordCurve.getPoint(uIn);
    const pOut = ribCurve.getPoint(uOut);
    const mid = pIn.clone().add(pOut).multiplyScalar(0.5);
    tDummy.position.copy(mid);
    tDummy.rotation.set(0, Math.PI * 0.5, 0);
    tDummy.scale.setScalar(1.0);
    tDummy.updateMatrix();
    trussWebParts.push({ geo: trussRingBase, matrix: tDummy.matrix.clone() });

    const dir = pOut.clone().sub(pIn);
    const len = dir.length();
    if (len > 0.05) {
      tDummy.position.copy(mid);
      tDummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      tDummy.scale.set(1, len / 0.36, 1);
      tDummy.updateMatrix();
      trussWebParts.push({ geo: trussStrutBase, matrix: tDummy.matrix.clone() });
    }
  }
  const trussWebGeo = tracker.geo(mergeGeosArray(THREE, trussWebParts));
  trussTempGeos.forEach((g) => g.dispose());

  const scrollBracketGeo = createVictorianScrollBracketGeo(THREE, tracker);
  const finialGeo = createVictorianFinialGeo(THREE, tracker);

  const ribXs = [-24, -19.2, -14.4, -9.6, -4.8, 0, 4.8, 9.6, 14.4, 19.2, 24];
  const colShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.175, 4.05, 12));
  const colRingGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.036, 6, 16));
  const colCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.15, 0.0),
    new THREE.Vector2(0.19, 0.08),
    new THREE.Vector2(0.27, 0.22),
    new THREE.Vector2(0.32, 0.32),
    new THREE.Vector2(0.28, 0.38),
  ], 12));
  const colPlinthGeo = createBeveledBoxGeo(THREE, tracker, 0.52, 0.42, 0.52, 0.045);
  const colAbacusGeo = createBeveledBoxGeo(THREE, tracker, 0.56, 0.14, 0.56, 0.03);
  const rearFanArchGeo = tracker.geo(new THREE.TorusGeometry(2.26, 0.046, 6, 22, Math.PI));
  const rearBaySpokeGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 4.2, 6));
  const rearOculusGeo = tracker.geo(new THREE.TorusGeometry(0.38, 0.028, 6, 18));

  ribXs.forEach((rx, idx) => {
    const isMajor = idx % 2 === 1 || rx === 0 || Math.abs(rx) === 24;
    const rib = new THREE.Mesh(isMajor ? mainRibGeo : fineMullionRibGeo, whiteIronMat);
    rib.position.x = rx;
    group.add(rib);

    if (isMajor && Math.abs(rx) <= 20) {
      const innerC = new THREE.Mesh(innerChordGeo, whiteIronTrimMat);
      innerC.position.x = rx;
      const web = new THREE.Mesh(trussWebGeo, whiteIronTrimMat);
      web.position.x = rx;
      group.add(innerC, web);
    }

    // Fluted Victorian cast-iron column with stepped beveled plinth, collar rings & molded capital
    const col = new THREE.Mesh(colShaftGeo, whiteIronMat);
    col.position.set(rx, 3.62, -11.08);
    const pl = new THREE.Mesh(colPlinthGeo, carvedCopingMat);
    pl.position.set(rx, 1.68, -11.08);
    const ringLow = new THREE.Mesh(colRingGeo, brassMat);
    ringLow.rotation.x = Math.PI * 0.5;
    ringLow.position.set(rx, 2.02, -11.08);
    const ringHigh = new THREE.Mesh(colRingGeo, whiteIronTrimMat);
    ringHigh.rotation.x = Math.PI * 0.5;
    ringHigh.position.set(rx, 5.22, -11.08);
    const cap = new THREE.Mesh(colCapGeo, whiteIronTrimMat);
    cap.position.set(rx, 5.42, -11.08);
    const abacus = new THREE.Mesh(colAbacusGeo, carvedCopingMat);
    abacus.position.set(rx, 5.84, -11.08);
    group.add(col, pl, ringLow, ringHigh, cap, abacus);

    // Ornate forged cast-iron scrollwork spandrel bracket under each vault rib shoulder!
    if (Math.abs(rx) <= 20) {
      const vaultBracket = new THREE.Mesh(scrollBracketGeo, whiteIronTrimMat);
      vaultBracket.position.set(rx, 4.75, -11.05);
      vaultBracket.scale.setScalar(isMajor ? 1.08 : 0.78);
      group.add(vaultBracket);
    }

    // Longitudinal Victorian scrollwork brackets & arched glazing tracery across every rear window bay
    if (idx < ribXs.length - 1) {
      const nextRx = ribXs[idx + 1];
      const midX = (rx + nextRx) * 0.5;
      // Intermediate fine arched roof glazing mullions (3 per bay for dense Kew glasshouse grid!)
      for (let sub = 1; sub <= 3; sub++) {
        const subX = rx + (nextRx - rx) * (sub / 4);
        const subRib = new THREE.Mesh(fineMullionRibGeo, darkIronMullionMat);
        subRib.position.x = subX;
        group.add(subRib);

        // Rear glazed wall slender vertical mullion bars
        const vMull = new THREE.Mesh(rearBaySpokeGeo, darkIronMullionMat);
        vMull.position.set(subX, 3.65, -11.16);
        group.add(vMull);
      }

      // Rear bay arched fanlight frame + delicate rosette tracery ring
      const bayArch = new THREE.Mesh(rearFanArchGeo, whiteIronTrimMat);
      bayArch.position.set(midX, 3.55, -11.12);
      const bayOculus = new THREE.Mesh(rearOculusGeo, whiteIronTrimMat);
      bayOculus.position.set(midX, 5.02, -11.10);
      group.add(bayArch, bayOculus);

      // Pair of symmetrical forged iron scroll brackets flanking each bay along the eaves beam
      [-1, 1].forEach((dir) => {
        const sideBr = new THREE.Mesh(scrollBracketGeo, whiteIronTrimMat);
        sideBr.position.set(dir < 0 ? rx + 0.14 : nextRx - 0.14, 4.62, -11.06);
        sideBr.rotation.y = dir < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        sideBr.scale.setScalar(0.76);
        group.add(sideBr);
      });
    }
  });

  // Dense 3D longitudinal glazing transoms & structural purlins sampled accurately along ribCurve!
  const transomUs = [0.09, 0.18, 0.27, 0.36, 0.45, 0.54, 0.63, 0.72, 0.81, 0.90, 0.98];
  transomUs.forEach((u, idx) => {
    const pt = ribCurve.getPoint(u);
    const isStructural = idx === 2 || idx === 5 || idx === 8;
    const rad = isStructural ? 0.15 : 0.048;
    const bar = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(50.2, rad, rad * 1.15)),
      isStructural ? whiteIronMat : darkIronMullionMat
    );
    bar.position.set(0, pt.y, pt.z);
    group.add(bar);
  });

  // Victorian scroll-lace filigree frieze strips along rear eaves & apex lantern base
  const eavesFiligree = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(49, 0.92)), filigreeMat);
  eavesFiligree.position.set(0, 5.45, -10.92);
  const apexFiligree = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(48, 0.82)), filigreeMat);
  apexFiligree.position.set(0, 11.74, -4.0);
  group.add(eavesFiligree, apexFiligree);

  // Raised Kew-Style Glazed Clerestory Cupola Lantern along apex (y = 11.35 ~ 12.62) with Lathe Finials!
  const ridgeBeam = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 48.8, 0.20, 0.26, 0.03), whiteIronMat);
  ridgeBeam.position.set(0, 12.56, -4.0);
  group.add(ridgeBeam);
  // Glazed side clerestory louvers + curved lantern mini-ribs
  const lanternRibCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 11.35, -5.15),
    new THREE.Vector3(0, 12.68, -4.0),
    new THREE.Vector3(0, 11.35, -2.85)
  );
  const lanternRibGeo = tracker.geo(new THREE.TubeGeometry(lanternRibCurve, 12, 0.055, 6, false));
  for (let fx = -21; fx <= 21; fx += 4.2) {
    const lRib = new THREE.Mesh(lanternRibGeo, whiteIronTrimMat);
    lRib.position.x = fx;
    const finial = new THREE.Mesh(finialGeo, whiteIronTrimMat);
    finial.position.set(fx, 12.56, -4.0);
    const finialCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.022, 6, 12)), brassMat);
    finialCollar.rotation.x = Math.PI * 0.5;
    finialCollar.position.set(fx, 12.74, -4.0);
    group.add(lRib, finial, finialCollar);
  }

  // 1F. Custom Victorian Glass Dome & Rear Glass Curtain Shader (with live Raindrop Streaks!)
  const glassDomeMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: 1.0 },
      uDusk: { value: 0.0 },
      uNight: { value: 0.0 },
      uRain: { value: 0.0 },
      uFlash: { value: 0.0 },
      uRainbowGlow: { value: 0.0 },
      uGridScale: { value: new THREE.Vector2(28.0, 9.0) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalW = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSun;
      uniform float uDusk;
      uniform float uNight;
      uniform float uRain;
      uniform float uFlash;
      uniform float uRainbowGlow;
      uniform vec2 uGridScale;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 V = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalW), V)), 2.1);

        // Victorian fine white glazing bars (muntins)
        vec2 gUv = fract(vUv * uGridScale);
        float barX = smoothstep(0.036, 0.012, min(gUv.x, 1.0 - gUv.x));
        float barY = smoothstep(0.044, 0.014, min(gUv.y, 1.0 - gUv.y));
        float muntin = max(barX, barY);

        // Time-of-day sky sheen reflected on curved glass
        vec3 dawnTint = vec3(0.76, 0.90, 1.0);
        vec3 duskTint = vec3(1.0, 0.72, 0.62);
        vec3 nightTint = vec3(0.42, 0.62, 0.96);
        float wSum = max(0.001, uSun + uDusk + uNight);
        vec3 glassCol = (dawnTint * uSun + duskTint * uDusk + nightTint * uNight) / wSum;

        // Soft dew condensation mist along lower panes
        float mist = smoothstep(0.32, 0.0, vUv.y) * 0.24;

        // Live sliding raindrop rivulets & sparkling water beads when raining or listening to rain
        float rainHighlight = 0.0;
        if (uRain > 0.04) {
          vec2 dropGrid = vUv * vec2(44.0, 16.0);
          vec2 cell = floor(dropGrid);
          vec2 f = fract(dropGrid);
          float rnd = hash21(cell);
          float speed = 0.55 + rnd * 0.85;
          float dropY = fract(1.0 - (uTime * speed + rnd * 7.13));
          float dropX = 0.5 + 0.26 * sin(uTime * 1.4 + rnd * 19.0 + dropY * 6.0);
          // Tear-shaped glistening drop bead
          vec2 dVec = vec2((f.x - dropX) * 1.9, (f.y - dropY) * 1.1);
          float bead = exp(-dot(dVec, dVec) * 42.0);
          // Trailing wet streak behind the sliding drop
          float trailMask = smoothstep(dropY, dropY + 0.38, f.y) * smoothstep(dropY + 0.42, dropY + 0.04, f.y);
          float trail = exp(-pow((f.x - dropX) * 9.5, 2.0)) * trailMask * 0.45;
          // Secondary tiny shimmering splash rings on dome roof
          float sp = hash21(cell + 19.7);
          float ripple = smoothstep(0.06, 0.0, abs(length(f - vec2(0.5)) - fract(uTime * 0.9 + sp) * 0.42)) * 0.28;
          rainHighlight = (bead * 1.35 + trail + ripple) * clamp(uRain, 0.0, 1.2);
        }

        // Subtle iridescent prism sheen when greenhouse rainbow is active
        vec3 prismCol = vec3(
          0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 0.8),
          0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 0.8 + 2.1),
          0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 0.8 + 4.2)
        );
        glassCol = mix(glassCol, prismCol, uRainbowGlow * 0.16);

        vec3 finalCol = glassCol + vec3(0.92, 0.97, 1.0) * (fresnel * 0.42 + rainHighlight * 0.92 + uFlash * 0.65);
        finalCol = mix(finalCol, vec3(0.94, 0.97, 1.0), muntin * 0.88);

        float alpha = clamp(0.14 + fresnel * 0.22 + mist + rainHighlight * 0.44 + muntin * 0.72, 0.08, 0.92);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
  }));

  // Build smooth curved vaulted glass roof shell matching the ribs (extruded profile along X ∈ [-25.5, 25.5])
  const domeSegsX = 32;
  const domeSegsU = 18;
  const domeGeo = tracker.geo(new THREE.BufferGeometry());
  const domePos = [];
  const domeUvs = [];
  const domeIdx = [];
  const samplePts = ribCurve.getPoints(domeSegsU);
  for (let ix = 0; ix <= domeSegsX; ix++) {
    const fx = ix / domeSegsX;
    const x = -25.5 + fx * 51.0;
    for (let iu = 0; iu <= domeSegsU; iu++) {
      const p = samplePts[iu];
      domePos.push(x, p.y, p.z);
      domeUvs.push(fx, iu / domeSegsU);
    }
  }
  const stride = domeSegsU + 1;
  for (let ix = 0; ix < domeSegsX; ix++) {
    for (let iu = 0; iu < domeSegsU; iu++) {
      const a = ix * stride + iu;
      const b = (ix + 1) * stride + iu;
      const c = (ix + 1) * stride + (iu + 1);
      const d = ix * stride + (iu + 1);
      domeIdx.push(a, b, d, b, c, d);
    }
  }
  domeGeo.setAttribute('position', new THREE.Float32BufferAttribute(domePos, 3));
  domeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(domeUvs, 2));
  domeGeo.setIndex(domeIdx);
  domeGeo.computeVertexNormals();

  const domeGlassMesh = new THREE.Mesh(domeGeo, glassDomeMat);
  domeGlassMesh.renderOrder = 2;
  group.add(domeGlassMesh);

  // Profile-matched Victorian glazed end gable walls at x = ±24.3 fitting the exact rib curve!
  const sideGlassMat = tracker.mat(glassDomeMat.clone());
  sideGlassMat.uniforms = THREE.UniformsUtils.clone(glassDomeMat.uniforms);
  sideGlassMat.uniforms.uGridScale.value.set(0.45, 0.45);
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-11.2, 1.4);
  samplePts.forEach((pt) => gableShape.lineTo(pt.z, pt.y));
  gableShape.lineTo(5.2, 1.4);
  gableShape.closePath();
  const gableGeo = tracker.geo(new THREE.ShapeGeometry(gableShape, 16));
  [-1, 1].forEach((side) => {
    const sg = new THREE.Mesh(gableGeo, sideGlassMat);
    sg.position.set(side * 24.3, 0, 0);
    sg.rotation.y = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    sg.renderOrder = 2;
    group.add(sg);
  });

  // 1G. Four Soft Volumetric Daylight / Moonlight Shafts Slanting Down from the Glass Dome
  const shaftConfigs = [
    { x: -9.0, y: 5.5, z: -4.2, rx: 0.36, rz: 0.22, topR: 0.85, botR: 2.8, h: 12.5 },
    { x: -2.4, y: 5.8, z: -4.6, rx: 0.32, rz: 0.16, topR: 1.05, botR: 3.3, h: 13.0 },
    { x: 3.6, y: 5.7, z: -4.4, rx: 0.34, rz: 0.18, topR: 0.95, botR: 3.1, h: 12.8 },
    { x: 9.8, y: 5.4, z: -4.0, rx: 0.36, rz: 0.21, topR: 0.85, botR: 2.7, h: 12.2 },
  ];
  const domeShafts = shaftConfigs.map((cfg) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: cfg.topR,
      botR: cfg.botR,
      height: cfg.h,
      color: 0xe6f4ff,
      opacity: 0.18,
    });
    sh.mesh.position.set(cfg.x, cfg.y, cfg.z);
    sh.mesh.rotation.set(cfg.rx, 0, cfg.rz);
    sh.mesh.renderOrder = 3;
    group.add(sh.mesh);
    return sh;
  });

  // 1H. Authoritative Portals + Bespoke Arched Glass Conservatory Doors
  const positionOverrides = {
    ice_class: { x: -14.6, z: 0.6, spawnX: -12.4, spawnZ: 0.9, radius: 2.25, color: 0x7dd3fc },
    memorial: { x: 14.6, z: 0.6, spawnX: 12.4, spawnZ: 0.9, radius: 2.25, color: 0x86efac },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0, 1.15];
  markers.forEach((m) => allMarkers.push(m));

  // Helper to build Victorian arched double glass doors at left (ice_class) and right (memorial)
  function buildVictorianDoorway({ x, z, side, frostBackdrop }) {
    const dg = new THREE.Group();
    dg.position.set(x, 0, z);
    // Angle slightly toward camera so player clearly sees the sculpted French glass doors
    dg.rotation.y = side < 0 ? Math.PI * 0.44 : -Math.PI * 0.44;

    const frameW = 3.2;
    const frameH = 4.1;

    // Stone threshold step
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW + 0.8, 0.14, 1.15)), carvedCopingMat);
    step.position.set(0, 0.07, 0.18);
    dg.add(step);

    // Side cast-iron jamb columns & capitals
    [-1, 1].forEach((s) => {
      const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, frameH, 0.34)), whiteIronMat);
      jamb.position.set(s * (frameW * 0.5 + 0.08), frameH * 0.5, 0);
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.22, 0.46)), whiteIronTrimMat);
      cap.position.set(s * (frameW * 0.5 + 0.08), frameH + 0.06, 0);
      dg.add(jamb, cap);
    });

    // Arched Victorian fanlight crown
    const archCrown = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(frameW * 0.52, 0.16, 10, 24, Math.PI)),
      whiteIronMat
    );
    archCrown.position.set(0, frameH, 0);
    dg.add(archCrown);

    // Radial spokes inside the semicircular transom fanlight
    for (let k = 1; k < 6; k++) {
      const ang = (k / 6) * Math.PI;
      const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, frameW * 0.5, 0.06)), whiteIronTrimMat);
      spoke.position.set(Math.cos(ang) * frameW * 0.25, frameH + Math.sin(ang) * frameW * 0.25, 0);
      spoke.rotation.z = ang - Math.PI * 0.5;
      dg.add(spoke);
    }

    // Translucent double door glass leaves + muntins + brass handles
    const doorGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: frostBackdrop ? 0xcbeafe : 0xdcfce7,
      emissive: frostBackdrop ? 0x38bdf8 : 0x4ade80,
      emissiveIntensity: 0.32,
      roughness: 0.12,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.62,
    }));

    [-1, 1].forEach((leafSide) => {
      const leaf = new THREE.Group();
      leaf.position.set(leafSide * (frameW * 0.24), 0, 0);
      // Slight inviting ajar angle
      leaf.rotation.y = leafSide * -0.14;
      const glassPane = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW * 0.44, frameH - 0.5, 0.06)), doorGlassMat);
      glassPane.position.y = frameH * 0.5 + 0.1;
      const lowerKick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW * 0.46, 0.72, 0.11)), whiteIronMat);
      lowerKick.position.y = 0.42;
      const midRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW * 0.46, 0.09, 0.1)), whiteIronMat);
      midRail.position.y = 2.15;
      const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW * 0.46, 0.12, 0.1)), whiteIronMat);
      topRail.position.y = frameH - 0.16;
      const handle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8)), brassMat);
      handle.position.set(-leafSide * (frameW * 0.16), 1.38, 0.09);
      leaf.add(glassPane, lowerKick, midRail, topRail, handle);
      dg.add(leaf);
    });

    // Fanlight backing glow glass
    const fanGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(frameW * 0.5, 22, 0, Math.PI)), doorGlassMat);
    fanGlass.position.set(0, frameH, -0.02);
    dg.add(fanGlass);

    // Beyond-the-door scenic alcove hints (so both portals visually telegraph their destination!)
    if (frostBackdrop) {
      // Left exit -> Ice Classroom: pale frost-blue teaching corridor stone pillars & icy shimmer
      const iceHallMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xbde0fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.42,
        roughness: 0.45,
      }));
      [-0.85, 0.85].forEach((px) => {
        const pil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 5.2, 10)), iceHallMat);
        pil.position.set(px, 2.6, -1.65);
        dg.add(pil);
      });
      const backGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.2, 5.6)), tracker.mat(new THREE.MeshBasicMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.45,
      })));
      backGlow.position.set(0, 2.8, -2.5);
      dg.add(backGlow);
    } else {
      // Right exit -> Memorial Grove: sculpted curved climbing ivy leaves + 3D white rose rosettes (zero polyhedral balls!)
      const doorIvyMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.62, side: THREE.DoubleSide }));
      const whiteBlossomMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xdbeafe,
        emissiveIntensity: 0.42,
        roughness: 0.34,
        side: THREE.DoubleSide,
      }));
      const dIvyGeo = createCurvedIvyLeafGeo(THREE, tracker);
      const dBlossomGeo = createSculptedRoseGeo(THREE, tracker);
      const dIvyInst = new THREE.InstancedMesh(dIvyGeo, doorIvyMat, 60);
      const dBlInst = new THREE.InstancedMesh(dBlossomGeo, whiteBlossomMat, 14);
      const dummyD = new THREE.Object3D();
      let ivyIdx = 0;
      let blIdx = 0;
      for (let i = 0; i < 36; i++) {
        const t = i / 35;
        const ang = t * Math.PI;
        const vx = Math.cos(ang) * (frameW * 0.54 + (rng() - 0.5) * 0.24);
        const vy = frameH + Math.sin(ang) * (frameW * 0.54) + (rng() - 0.5) * 0.18;
        dummyD.position.set(vx, vy, 0.16 + (rng() - 0.5) * 0.10);
        dummyD.rotation.set(0.35 + (rng() - 0.5) * 0.7, (rng() - 0.5) * 1.4, ang - Math.PI * 0.5 + (rng() - 0.5) * 0.5);
        dummyD.scale.setScalar(0.95 + rng() * 0.55);
        dummyD.updateMatrix();
        dIvyInst.setMatrixAt(ivyIdx++, dummyD.matrix);
        if (i % 2 === 0 && blIdx < 14) {
          dummyD.position.set(vx + (rng() - 0.5) * 0.10, vy - 0.04, 0.24);
          dummyD.rotation.set(Math.PI * 0.45, (rng() - 0.5) * 0.8, rng() * Math.PI);
          dummyD.scale.setScalar(0.92 + rng() * 0.25);
          dummyD.updateMatrix();
          dBlInst.setMatrixAt(blIdx++, dummyD.matrix);
        }
      }
      // Side trailing curved ivy leaves cascading down the right jambs
      [-1, 1].forEach((s) => {
        for (let k = 0; k < 12; k++) {
          dummyD.position.set(s * (frameW * 0.54) + (rng() - 0.5) * 0.14, 0.65 + k * 0.30, 0.18);
          dummyD.rotation.set(0.45 + rng() * 0.4, s * 0.5 + (rng() - 0.5) * 0.6, Math.PI + s * 0.35);
          dummyD.scale.setScalar(0.95 + rng() * 0.35);
          dummyD.updateMatrix();
          dIvyInst.setMatrixAt(ivyIdx++, dummyD.matrix);
        }
      });
      dIvyInst.instanceMatrix.needsUpdate = true;
      dBlInst.instanceMatrix.needsUpdate = true;
      dg.add(dIvyInst, dBlInst);
      // Glimpse of birch trunks & warm grove glow beyond the glass
      const birchMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe8eef5, roughness: 0.8 }));
      [-0.7, 0.9].forEach((bx) => {
        const tr = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.19, 5.4, 8)), birchMat);
        tr.position.set(bx, 2.7, -1.8);
        dg.add(tr);
      });
    }

    // Victorian wrought-iron scrollwork spandrels crowning each arched conservatory doorway
    [-1, 1].forEach((s) => {
      const doorBr = new THREE.Mesh(scrollBracketGeo, whiteIronTrimMat);
      doorBr.position.set(s * (frameW * 0.5 + 0.08), frameH - 0.95, 0.06);
      doorBr.rotation.y = s < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      doorBr.scale.setScalar(0.54);
      dg.add(doorBr);
    });

    group.add(dg);
    return { doorGlassMat };
  }

  const leftDoor = buildVictorianDoorway({ x: -16.4, z: 0.6, side: -1, frostBackdrop: true });
  const rightDoor = buildVictorianDoorway({ x: 16.4, z: 0.6, side: 1, frostBackdrop: false });

  // Side Victorian cast-iron mullions & arched transom tracery connecting the portals to the rear wall
  [-1, 1].forEach((side) => {
    for (let mz = -10.0; mz <= -2.0; mz += 2.0) {
      const mPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.075, 4.3, 8)), whiteIronMat);
      mPost.position.set(side * 16.4, 3.55, mz);
      group.add(mPost);
    }
    const mBeam = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.18, 0.18, 10.2, 0.025), whiteIronMat);
    mBeam.position.set(side * 16.4, 5.72, -6.4);
    const mMidRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.08, 10.0)), darkIronMullionMat);
    mMidRail.position.set(side * 16.4, 3.55, -6.4);
    group.add(mBeam, mMidRail);
  });

  // 1I. Three-Tier Beveled Ashlar Stone Terraced Flowerbeds & Fluted Medici Urns (Left, Right & Rear Crescent)
  const mediciUrnGeo = createMediciUrnGeo(THREE, tracker);
  const urnPierGeo = createBeveledBoxGeo(THREE, tracker, 0.66, 0.88, 0.66, 0.045);
  const urnPierCapGeo = createBeveledBoxGeo(THREE, tracker, 0.78, 0.14, 0.78, 0.032);
  const urnPierBaseGeo = createBeveledBoxGeo(THREE, tracker, 0.76, 0.14, 0.76, 0.03);

  function buildTerracedFlowerbedWing(side) {
    const wg = new THREE.Group();
    const tiers = [
      { w: 10.6, h: 0.42, d: 2.35, z: -4.15, xOff: 8.6 },
      { w: 10.2, h: 0.86, d: 2.45, z: -6.55, xOff: 8.8 },
      { w: 9.8, h: 1.32, d: 2.25, z: -9.05, xOff: 9.0 },
    ];
    tiers.forEach((tr) => {
      const cx = side * tr.xOff;
      // Beveled ashlar planter body + molded base plinth + beveled overhanging stone coping frame!
      const plinth = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, tr.w + 0.16, 0.12, tr.d + 0.16, 0.028), carvedCopingMat);
      plinth.position.set(cx, 0.06, tr.z);
      const wall = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, tr.w, tr.h, tr.d, 0.04), whiteStoneMat);
      wall.position.set(cx, tr.h * 0.5, tr.z);
      wall.receiveShadow = true;
      wall.castShadow = true;
      const coping = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, tr.w + 0.24, 0.14, tr.d + 0.24, 0.04), carvedCopingMat);
      coping.position.set(cx, tr.h + 0.04, tr.z);
      const soil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(tr.w - 0.32, 0.08, tr.d - 0.32)), soilMat);
      soil.position.set(cx, tr.h + 0.07, tr.z);
      wg.add(plinth, wall, coping, soil);

      // Carved stone pilasters & recessed front panels along each tier facade
      const frontZ = tr.z + tr.d * 0.5 + 0.015;
      const pilH = Math.max(0.24, tr.h - 0.1);
      for (let p = 0; p <= 4; p++) {
        const px = cx - tr.w * 0.46 + (p / 4) * (tr.w * 0.92);
        const pil = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.20, pilH, 0.10, 0.022), carvedCopingMat);
        pil.position.set(px, tr.h * 0.5, frontZ);
        wg.add(pil);
      }
    });

    // Ornate beveled corner piers crowned with sculpted Lathe Medici Stone Urns
    const pierXs = [side * 3.25, side * 13.95];
    pierXs.forEach((px) => {
      const pBase = new THREE.Mesh(urnPierBaseGeo, carvedCopingMat);
      pBase.position.set(px, 0.07, -3.15);
      const pier = new THREE.Mesh(urnPierGeo, whiteStoneMat);
      pier.position.set(px, 0.50, -3.15);
      const pCap = new THREE.Mesh(urnPierCapGeo, carvedCopingMat);
      pCap.position.set(px, 0.96, -3.15);
      const urn = new THREE.Mesh(mediciUrnGeo, carvedCopingMat);
      urn.position.set(px, 1.02, -3.15);
      urn.castShadow = true;
      wg.add(pBase, pier, pCap, urn);
    });

    group.add(wg);
  }
  buildTerracedFlowerbedWing(-1);
  buildTerracedFlowerbedWing(1);

  // Rear semicircular terraced bed wrapping behind the central fountain (with beveled stone coping ring!)
  const rearTier1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.4, 4.6, 0.52, 28, 1, false, Math.PI * 0.92, Math.PI * 1.16)), whiteStoneMat);
  rearTier1.position.set(0, 0.26, -6.2);
  const rearTier1Rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(4.46, 0.09, 8, 28, Math.PI * 1.16)), carvedCopingMat);
  rearTier1Rim.rotation.x = Math.PI * 0.5;
  rearTier1Rim.rotation.z = Math.PI * 0.42;
  rearTier1Rim.position.set(0, 0.54, -6.2);
  const rearTier2 = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 8.6, 0.96, 2.5, 0.045), whiteStoneMat);
  rearTier2.position.set(0, 0.48, -9.4);
  const rearTier2Cop = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 8.9, 0.15, 2.78, 0.04), carvedCopingMat);
  rearTier2Cop.position.set(0, 0.98, -9.4);
  const rearSoil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.2, 0.08, 2.2)), soilMat);
  rearSoil.position.set(0, 1.01, -9.4);
  group.add(rearTier1, rearTier1Rim, rearTier2, rearTier2Cop, rearSoil);

  // Layered instanced conservatory moss & tiny meadow blooms seated accurately on Tier 1 (y=0.46) & Tier 2 (y=0.90)
  const terraceMeadowL1 = H.createWildflowerMeadow(tracker, {
    minX: -13.6, maxX: -3.6, minZ: -5.05, maxZ: -3.25,
    count: 130,
    grassColor: 0x2e6f4a,
    flowerColors: [0xe0f2fe, 0xffffff, 0xbae6fd, 0xc7d2fe],
  });
  terraceMeadowL1.group.position.y = 0.46;
  const terraceMeadowL2 = H.createWildflowerMeadow(tracker, {
    minX: -13.4, maxX: -3.9, minZ: -7.55, maxZ: -5.65,
    count: 110,
    grassColor: 0x266341,
    flowerColors: [0xe0f2fe, 0xffffff, 0xbae6fd],
  });
  terraceMeadowL2.group.position.y = 0.90;
  const terraceMeadowR1 = H.createWildflowerMeadow(tracker, {
    minX: 3.6, maxX: 13.6, minZ: -5.05, maxZ: -3.25,
    count: 130,
    grassColor: 0x2e6f4a,
    flowerColors: [0xe0f2fe, 0xffffff, 0xbae6fd, 0xdcfce7],
  });
  terraceMeadowR1.group.position.y = 0.46;
  const terraceMeadowR2 = H.createWildflowerMeadow(tracker, {
    minX: 3.9, maxX: 13.4, minZ: -7.55, maxZ: -5.65,
    count: 110,
    grassColor: 0x266341,
    flowerColors: [0xe0f2fe, 0xffffff, 0xdcfce7],
  });
  terraceMeadowR2.group.position.y = 0.90;
  group.add(terraceMeadowL1.group, terraceMeadowL2.group, terraceMeadowR1.group, terraceMeadowR2.group);
  updatables.push(terraceMeadowL1, terraceMeadowL2, terraceMeadowR1, terraceMeadowR2);

  /* --------------------------------------------------------------------------
   * PASS 2: 再精细化 — 46 株 3D 北极铃兰花海、常春藤、白玫瑰绣球花架、水雾喷泉、园艺台、藤蔓长椅
   * -------------------------------------------------------------------------- */

  // 2A. 46 Articulated 3D Arctic Bellflower Clusters (北极铃兰 — The Star of the Conservatory!)
  const bfGeos = createBellflowerSharedGeos(THREE, tracker);
  const bfLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x246b47,
    roughness: 0.48,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const bfStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x439c68,
    roughness: 0.52,
  }));
  const bfStamenMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdff6ff,
  }));

  // Carefully curated 46-cluster layout across all 3 tiers + rear crescent + 4 carved stone corner urns!
  const bellflowerCoords = [
    // Left Tier 1 (front-mid hero bellflower sea near interaction point x = -3.6)
    [-3.7, 0.48, -3.55, 1.12], [-4.5, 0.48, -3.95, 1.05], [-5.3, 0.48, -3.55, 1.15],
    [-6.2, 0.48, -4.15, 1.08], [-7.1, 0.48, -3.65, 1.02], [-8.0, 0.48, -4.25, 1.10],
    [-9.2, 0.48, -3.75, 1.06], [-10.4, 0.48, -4.25, 1.04], [-11.6, 0.48, -3.75, 1.08],
    [-12.8, 0.48, -4.15, 0.98],
    // Left Tier 2
    [-4.2, 0.92, -6.05, 1.14], [-5.6, 0.92, -6.65, 1.10], [-7.0, 0.92, -6.15, 1.16],
    [-8.6, 0.92, -6.75, 1.08], [-10.2, 0.92, -6.20, 1.12], [-11.8, 0.92, -6.70, 1.05],
    // Left Tier 3
    [-4.8, 1.38, -8.85, 1.18], [-6.8, 1.38, -9.15, 1.14], [-9.2, 1.38, -8.75, 1.12],
    [-11.6, 1.38, -9.05, 1.08],
    // Central Rear Crescent behind Fountain
    [-2.8, 1.04, -8.85, 1.15], [-1.3, 1.04, -9.25, 1.22], [0.0, 1.04, -8.75, 1.24],
    [1.4, 1.04, -9.20, 1.20], [2.9, 1.04, -8.85, 1.15],
    // Right Tier 1
    [3.7, 0.48, -3.60, 1.10], [4.6, 0.48, -4.05, 1.08], [5.5, 0.48, -3.55, 1.14],
    [6.5, 0.48, -4.15, 1.04], [7.5, 0.48, -3.65, 1.08], [8.8, 0.48, -4.25, 1.02],
    [10.2, 0.48, -3.75, 1.10], [11.5, 0.48, -4.20, 1.05], [12.8, 0.48, -3.80, 1.00],
    // Right Tier 2
    [4.4, 0.92, -6.10, 1.14], [6.0, 0.92, -6.65, 1.10], [7.8, 0.92, -6.15, 1.16],
    [9.6, 0.92, -6.70, 1.08], [11.4, 0.92, -6.20, 1.10],
    // Right Tier 3
    [5.2, 1.38, -8.85, 1.16], [7.6, 1.38, -9.15, 1.14], [10.4, 1.38, -8.85, 1.12],
    // 4 Carved Stone Corner Urn Accent Bellflowers
    [-3.25, 1.44, -3.15, 0.88], [-13.95, 1.44, -3.15, 0.86],
    [3.25, 1.44, -3.15, 0.88], [13.95, 1.44, -3.15, 0.86],
  ];

  const bellflowerClusters = [];
  // Batch all 161 basal emerald leaves across all 46 clusters into ONE InstancedMesh for silky-smooth 60fps!
  const bfLeafInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.48,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const leafMatsList = [];
  const leafColsList = [];
  const tmpLeafObj = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  bellflowerCoords.forEach(([bx, by, bz, sc], idx) => {
    const cg = new THREE.Group();
    cg.position.set(bx, by, bz);
    const baseYaw = rng() * Math.PI * 2;
    cg.rotation.y = baseYaw;
    cg.scale.setScalar(sc);

    // Individual glossy crystal-white bell material so radial frost-resonance wave lights each cluster smoothly!
    const bellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4fbff,
      emissive: new THREE.Color(0x9be2ff),
      emissiveIntensity: 0.42,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.12,
      side: THREE.DoubleSide,
    }));

    // 3–4 broad arching emerald basal leaves (collected into instanced batch)
    const leafCount = 3 + (idx % 2);
    for (let l = 0; l < leafCount; l++) {
      const lyaw = baseYaw + (l / leafCount) * Math.PI * 2 + (rng() - 0.5) * 0.4;
      tmpLeafObj.position.set(bx, by, bz);
      tmpLeafObj.rotation.set(0.08 + rng() * 0.14, lyaw, 0);
      const lsc = sc * (0.85 + rng() * 0.3);
      tmpLeafObj.scale.set(lsc, lsc, lsc);
      tmpLeafObj.updateMatrix();
      leafMatsList.push(tmpLeafObj.matrix.clone());
      tmpCol.setHex(0x246b47).offsetHSL((rng() - 0.5) * 0.03, (rng() - 0.5) * 0.08, (rng() - 0.5) * 0.08);
      leafColsList.push(tmpCol.clone());
    }

    // 1–2 graceful arched stems, each hanging 5 sculpted crystal bell blossoms (merged per stem for 60fps!)
    const stemPivot = new THREE.Group();
    const stemsCount = idx % 3 === 0 ? 2 : 1;
    const subStems = [];
    for (let st = 0; st < stemsCount; st++) {
      const subStem = new THREE.Group();
      subStem.rotation.y = st * 2.25 + (rng() - 0.5) * 0.4;
      const stemMesh = new THREE.Mesh(bfGeos.stemGeo, bfStemMat);
      const bellsMesh = new THREE.Mesh(bfGeos.stemBellsGeo, bellMat);
      const stamensMesh = new THREE.Mesh(bfGeos.stemStamensGeo, bfStamenMat);
      subStem.add(stemMesh, bellsMesh, stamensMesh);
      stemPivot.add(subStem);
      subStems.push(subStem);
    }
    cg.add(stemPivot);

    // Soft micro halo sprite over hero clusters (activates strongly during 霜萤齐放!)
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xc2f0ff,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0.08, 0.72, 0.24);
    halo.scale.set(1.25, 1.25, 1);
    cg.add(halo);

    group.add(cg);
    bellflowerClusters.push({
      group: cg,
      stemPivot,
      subStems,
      bellMat,
      haloMat,
      halo,
      x: bx,
      y: by,
      z: bz,
      phase: rng() * Math.PI * 2,
      glowBoost: 0,
      swayImpulse: 0,
    });
  });

  const basalLeavesInst = new THREE.InstancedMesh(bfGeos.leafGeo, bfLeafInstMat, leafMatsList.length);
  for (let i = 0; i < leafMatsList.length; i++) {
    basalLeavesInst.setMatrixAt(i, leafMatsList[i]);
    basalLeavesInst.setColorAt(i, leafColsList[i]);
  }
  basalLeavesInst.instanceMatrix.needsUpdate = true;
  if (basalLeavesInst.instanceColor) basalLeavesInst.instanceColor.needsUpdate = true;
  group.add(basalLeavesInst);

  // Secondary upright curved inner sheathing leaves for multi-layered bellflower depth
  const innerLeafMatsList = [];
  const innerLeafColsList = [];
  bellflowerCoords.forEach(([bx, by, bz, sc], idx) => {
    for (let l = 0; l < 2; l++) {
      const lyaw = (idx * 1.17) + l * Math.PI + (rng() - 0.5) * 0.55;
      tmpLeafObj.position.set(bx, by + 0.01, bz);
      tmpLeafObj.rotation.set(0.04 + rng() * 0.08, lyaw, 0);
      const lsc = sc * (0.78 + rng() * 0.22);
      tmpLeafObj.scale.set(lsc, lsc, lsc);
      tmpLeafObj.updateMatrix();
      innerLeafMatsList.push(tmpLeafObj.matrix.clone());
      tmpCol.setHex(0x318054).offsetHSL((rng() - 0.5) * 0.025, 0.04, (rng() - 0.5) * 0.06);
      innerLeafColsList.push(tmpCol.clone());
    }
  });
  const innerLeavesInst = new THREE.InstancedMesh(bfGeos.innerLeafGeo, bfLeafInstMat, innerLeafMatsList.length);
  for (let i = 0; i < innerLeafMatsList.length; i++) {
    innerLeavesInst.setMatrixAt(i, innerLeafMatsList[i]);
    innerLeavesInst.setColorAt(i, innerLeafColsList[i]);
  }
  innerLeavesInst.instanceMatrix.needsUpdate = true;
  if (innerLeavesInst.instanceColor) innerLeavesInst.instanceColor.needsUpdate = true;
  group.add(innerLeavesInst);

  // 2A-2. 28 Sculpted 3D Arctic Snow Lotuses (雪莲) nestled across the terraced flowerbeds & Medici urns
  const snowLotusGeos = createSnowLotusGeo(THREE, tracker);
  const snowLotusPetalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4fbff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.02,
    clearcoat: 0.92,
    clearcoatRoughness: 0.14,
    side: THREE.DoubleSide,
  }));
  const snowLotusCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.48,
    roughness: 0.22,
  }));
  const snowLotusSpots = [
    // Tier 1 foreground showcase accents
    [-4.1, 0.49, -3.35, 1.05], [-5.8, 0.49, -3.45, 0.96], [-7.6, 0.49, -3.38, 1.08],
    [-9.8, 0.49, -3.48, 0.94], [-11.9, 0.49, -3.42, 1.0],
    [4.1, 0.49, -3.38, 1.04], [5.9, 0.49, -3.45, 0.98], [8.1, 0.49, -3.40, 1.06],
    [10.7, 0.49, -3.48, 0.95], [12.3, 0.49, -3.42, 0.98],
    // Tier 2 terraced mid-level highlights
    [-4.9, 0.93, -5.85, 1.12], [-7.8, 0.93, -5.92, 1.08], [-10.9, 0.93, -5.88, 1.04],
    [5.1, 0.93, -5.88, 1.10], [8.5, 0.93, -5.90, 1.06], [11.2, 0.93, -5.85, 1.02],
    // Rear crescent behind fountain (framing the fountain basin!)
    [-3.4, 0.56, -7.25, 1.14], [-2.1, 1.05, -8.45, 1.22], [-0.6, 1.05, -8.35, 1.26],
    [0.7, 1.05, -8.35, 1.24], [2.2, 1.05, -8.48, 1.20], [3.4, 0.56, -7.25, 1.12],
    // Tier 3 & Medici Urn crowns
    [-6.0, 1.39, -8.35, 1.16], [-10.4, 1.39, -8.40, 1.10],
    [6.4, 1.39, -8.35, 1.15], [9.2, 1.39, -8.42, 1.12],
    [-3.25, 1.76, -3.15, 0.92], [3.25, 1.76, -3.15, 0.92],
  ];
  const lotusPetalInst = new THREE.InstancedMesh(snowLotusGeos.petalsGeo, snowLotusPetalMat, snowLotusSpots.length);
  const lotusCoreInst = new THREE.InstancedMesh(snowLotusGeos.coreGeo, snowLotusCoreMat, snowLotusSpots.length);
  const lotusDummy = new THREE.Object3D();
  snowLotusSpots.forEach(([lx, ly, lz, sc], idx) => {
    lotusDummy.position.set(lx, ly, lz);
    lotusDummy.rotation.set(0.06, idx * 1.37, 0);
    lotusDummy.scale.setScalar(sc);
    lotusDummy.updateMatrix();
    lotusPetalInst.setMatrixAt(idx, lotusDummy.matrix);
    lotusCoreInst.setMatrixAt(idx, lotusDummy.matrix);
  });
  lotusPetalInst.instanceMatrix.needsUpdate = true;
  lotusCoreInst.instanceMatrix.needsUpdate = true;
  group.add(lotusPetalInst, lotusCoreInst);

  // 2A-3. 38 Multi-Tier Arching Conservatory Fern Rosettes (蕨类曲线叶片 — Pinnate Curved Fronds!)
  const fernFrondGeo = createFernFrondGeo(THREE, tracker);
  const fernMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.54,
    metalness: 0.03,
    side: THREE.DoubleSide,
  }));
  const fernSpots = [
    // Tier 3 lush conservatory fern backdrop
    [-4.1, 1.38, -9.55, 1.25], [-5.8, 1.38, -9.65, 1.32], [-7.9, 1.38, -9.50, 1.28],
    [-10.2, 1.38, -9.65, 1.24], [-12.6, 1.38, -9.50, 1.20], [-13.4, 1.38, -8.65, 1.12],
    [4.2, 1.38, -9.55, 1.26], [6.2, 1.38, -9.65, 1.30], [8.6, 1.38, -9.52, 1.28],
    [11.2, 1.38, -9.60, 1.22], [13.2, 1.38, -9.35, 1.18],
    // Rear fountain backdrop ferns
    [-3.6, 1.03, -9.95, 1.32], [-1.9, 1.03, -10.10, 1.38], [0.0, 1.03, -10.15, 1.42],
    [1.9, 1.03, -10.10, 1.36], [3.6, 1.03, -9.95, 1.30],
    // Tier 2 mid-bed ferns framing bellflowers & snow lotuses
    [-4.6, 0.92, -7.25, 1.05], [-6.6, 0.92, -7.30, 1.10], [-9.2, 0.92, -7.25, 1.08],
    [-12.4, 0.92, -7.15, 1.04], [-13.5, 0.92, -6.10, 0.96],
    [4.8, 0.92, -7.25, 1.06], [7.0, 0.92, -7.30, 1.12], [9.8, 0.92, -7.25, 1.08],
    [12.5, 0.92, -7.10, 1.04], [13.5, 0.92, -6.10, 0.96],
    // Tier 1 flanking & corner urn accent ferns
    [-3.7, 0.48, -4.80, 0.88], [-6.7, 0.48, -4.85, 0.90], [-10.0, 0.48, -4.85, 0.88],
    [-13.2, 0.48, -4.75, 0.92],
    [3.8, 0.48, -4.80, 0.88], [7.0, 0.48, -4.85, 0.90], [10.4, 0.48, -4.85, 0.88],
    [13.2, 0.48, -4.75, 0.92],
    // Outer wing dwarf wall ferns beside doorways
    [-15.2, 0.04, -5.2, 1.18], [-15.2, 0.04, -8.4, 1.24],
    [15.2, 0.04, -5.2, 1.18], [15.2, 0.04, -8.4, 1.24],
  ];
  const frondsPerFern = 8;
  const fernInst = new THREE.InstancedMesh(fernFrondGeo, fernMat, fernSpots.length * frondsPerFern);
  const fernDummy = new THREE.Object3D();
  const fernPalette = [0x1f6b43, 0x2a8252, 0x34965f, 0x1d5c3b];
  let fernIdx = 0;
  fernSpots.forEach(([fx, fy, fz, fsc], ci) => {
    const baseA = ci * 0.73;
    for (let k = 0; k < frondsPerFern; k++) {
      const tierUp = k % 2 === 0 ? 0.0 : 0.24;
      const yaw = baseA + (k / frondsPerFern) * Math.PI * 2 + (rng() - 0.5) * 0.28;
      fernDummy.position.set(fx, fy + 0.02, fz);
      fernDummy.rotation.set(-tierUp + (rng() - 0.5) * 0.08, yaw, (rng() - 0.5) * 0.1);
      const sc = fsc * (k % 2 === 0 ? 1.0 : 0.78) * (0.9 + rng() * 0.22);
      fernDummy.scale.set(sc, sc, sc);
      fernDummy.updateMatrix();
      fernInst.setMatrixAt(fernIdx, fernDummy.matrix);
      tmpCol.setHex(fernPalette[(ci + k) % fernPalette.length]).offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * 0.05);
      fernInst.setColorAt(fernIdx, tmpCol);
      fernIdx++;
    }
  });
  fernInst.instanceMatrix.needsUpdate = true;
  if (fernInst.instanceColor) fernInst.instanceColor.needsUpdate = true;
  group.add(fernInst);

  // 2B. 14 Swaying Hanging Ivy Garlands Cascading from the Conservatory Purlins (Curved Lobed Ivy Leaves!)
  const ivyVineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x265c3e, roughness: 0.78 }));
  const ivyLeafGeo = createCurvedIvyLeafGeo(THREE, tracker);
  const ivyLeafMatA = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2f7a4e, roughness: 0.58, side: THREE.DoubleSide }));
  const ivyLeafMatB = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4ca66b, roughness: 0.56, side: THREE.DoubleSide }));
  const ivyInstMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.58, side: THREE.DoubleSide }));
  const hangingIvies = [];
  const tmpIvyObj = new THREE.Object3D();

  for (let i = 0; i < 14; i++) {
    const ix = -17.5 + i * 2.7 + (rng() - 0.5) * 0.55;
    const iz = i % 2 === 0 ? -9.55 : -6.9;
    const iy = i % 2 === 0 ? 8.2 : 9.45;
    const len = i % 2 === 0 ? (2.3 + rng() * 1.9) : (2.7 + rng() * 1.8);

    const pivot = new THREE.Group();
    pivot.position.set(ix, iy, iz);
    const cord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.012, len, 5)), ivyVineMat);
    cord.position.y = -len * 0.5;
    pivot.add(cord);

    const leavesCount = Math.floor(len * 7.5);
    const vineLeaves = new THREE.InstancedMesh(ivyLeafGeo, ivyInstMat, leavesCount);
    for (let k = 0; k < leavesCount; k++) {
      const ly = -0.16 - (k / leavesCount) * (len - 0.12);
      const ang = k * 1.48;
      tmpIvyObj.position.set(Math.cos(ang) * 0.08, ly, Math.sin(ang) * 0.08);
      const lsc = 0.85 + (1 - k / leavesCount) * 0.35;
      tmpIvyObj.scale.set(lsc, lsc, lsc);
      tmpIvyObj.rotation.set(Math.PI * 0.72, ang, 0.25);
      tmpIvyObj.updateMatrix();
      vineLeaves.setMatrixAt(k, tmpIvyObj.matrix);
      tmpCol.setHex(k % 2 === 0 ? 0x2f7a4e : 0x4ca66b).offsetHSL(0, 0, (rng() - 0.5) * 0.08);
      vineLeaves.setColorAt(k, tmpCol);
    }
    vineLeaves.instanceMatrix.needsUpdate = true;
    if (vineLeaves.instanceColor) vineLeaves.instanceColor.needsUpdate = true;
    pivot.add(vineLeaves);

    group.add(pivot);
    hangingIvies.push({ pivot, phase: rng() * Math.PI * 2, speed: 1.1 + rng() * 0.7 });
  }

  // 2C. Left & Right White Rose & Ice-Blue Hydrangea Wrought-Iron Arbors (Sculpted Petals & Curved Leaves — Zero Polyhedral Balls!)
  const whiteRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffdfd,
    emissive: 0xfff5f5,
    emissiveIntensity: 0.16,
    roughness: 0.34,
    side: THREE.DoubleSide,
  }));
  const hydrangeaInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x60a5fa,
    emissiveIntensity: 0.22,
    roughness: 0.38,
    side: THREE.DoubleSide,
  }));
  const roseSculptedGeo = createSculptedRoseGeo(THREE, tracker);
  const hydrangeaClusterGeo = createHydrangeaClusterGeo(THREE, tracker);
  const arborPostGeo = tracker.geo(new THREE.CylinderGeometry(0.04, 0.045, 3.6, 8));
  const arborRungGeo = tracker.geo(new THREE.BoxGeometry(0.04, 0.04, 0.5));
  const arborArchGeo = tracker.geo(new THREE.TorusGeometry(1.15, 0.048, 8, 22, Math.PI));

  function buildRoseHydrangeaArbor(ax, az, rotY = 0) {
    const ag = new THREE.Group();
    ag.position.set(ax, 0, az);
    ag.rotation.y = rotY;

    // Two slender arched white iron trellis uprights + decorative scrollwork shoulders + curved arch
    [-1.15, 1.15].forEach((ox) => {
      const p1 = new THREE.Mesh(arborPostGeo, whiteIronMat);
      p1.position.set(ox, 1.8, -0.25);
      const p2 = new THREE.Mesh(arborPostGeo, whiteIronMat);
      p2.position.set(ox, 1.8, 0.25);
      ag.add(p1, p2);
      for (let ry = 0.7; ry <= 3.3; ry += 0.65) {
        const rung = new THREE.Mesh(arborRungGeo, whiteIronTrimMat);
        rung.position.set(ox, ry, 0);
        ag.add(rung);
      }
      const sBr = new THREE.Mesh(scrollBracketGeo, whiteIronTrimMat);
      sBr.position.set(ox, 2.95, 0.0);
      sBr.rotation.y = ox < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      sBr.scale.setScalar(0.42);
      ag.add(sBr);
    });
    const archF = new THREE.Mesh(arborArchGeo, whiteIronMat);
    archF.position.set(0, 3.6, 0.25);
    const archB = new THREE.Mesh(arborArchGeo, whiteIronMat);
    archB.position.set(0, 3.6, -0.25);
    ag.add(archF, archB);

    // Lush climbing curved ivy foliage + sculpted 3D white roses + lacy 4-petal hydrangea clusters
    const folInst = new THREE.InstancedMesh(ivyLeafGeo, ivyInstMat, 64);
    const roseInst = new THREE.InstancedMesh(roseSculptedGeo, whiteRoseMat, 14);
    const hydInst = new THREE.InstancedMesh(hydrangeaClusterGeo, hydrangeaInstMat, 48);
    const dummyA = new THREE.Object3D();
    let fIdx = 0;
    let rIdx = 0;
    let hIdx = 0;
    const hydPalette = [0xbae6fd, 0xdbeafe, 0x93c5fd, 0xc7d2fe];

    for (let i = 0; i < 24; i++) {
      const t = i / 23;
      const a = t * Math.PI;
      const bx = Math.cos(a) * 1.18 + (rng() - 0.5) * 0.22;
      const by = 3.55 + Math.sin(a) * 1.18 + (rng() - 0.5) * 0.16;
      const bz = (rng() - 0.5) * 0.50;

      // 2-3 layered curved ivy leaves at each arch node
      for (let lf = 0; lf < 2 && fIdx < 64; lf++) {
        dummyA.position.set(bx + (rng() - 0.5) * 0.18, by + (rng() - 0.5) * 0.14, bz + (rng() - 0.5) * 0.14);
        dummyA.rotation.set(0.35 + (rng() - 0.5) * 0.9, (rng() - 0.5) * 2.2, a - Math.PI * 0.5 + (rng() - 0.5) * 0.7);
        dummyA.scale.setScalar(1.05 + rng() * 0.45);
        dummyA.updateMatrix();
        folInst.setMatrixAt(fIdx, dummyA.matrix);
        tmpCol.setHex((i + lf) % 2 === 0 ? 0x2d6a4f : 0x40916c).offsetHSL(0, 0, (rng() - 0.5) * 0.06);
        folInst.setColorAt(fIdx, tmpCol);
        fIdx++;
      }

      if (i % 2 === 0 && rIdx < 14) {
        dummyA.position.set(bx, by + 0.04, bz + 0.18);
        dummyA.rotation.set(Math.PI * 0.42 + (rng() - 0.5) * 0.35, (rng() - 0.5) * 0.7, rng() * Math.PI);
        dummyA.scale.setScalar(1.22 + rng() * 0.32);
        dummyA.updateMatrix();
        roseInst.setMatrixAt(rIdx++, dummyA.matrix);
      } else {
        for (let f = 0; f < 4 && hIdx < 48; f++) {
          dummyA.position.set(bx + (rng() - 0.5) * 0.22, by + (rng() - 0.5) * 0.20, bz + 0.15 + rng() * 0.10);
          dummyA.rotation.set(Math.PI * 0.4 + (rng() - 0.5) * 0.6, rng() * Math.PI * 2, (rng() - 0.5) * 0.5);
          dummyA.scale.setScalar(1.08 + rng() * 0.38);
          dummyA.updateMatrix();
          hydInst.setMatrixAt(hIdx, dummyA.matrix);
          tmpCol.setHex(hydPalette[(i + f) % hydPalette.length]);
          hydInst.setColorAt(hIdx, tmpCol);
          hIdx++;
        }
      }
    }
    // Climbing side ivy leaves along both upright trellises
    [-1.15, 1.15].forEach((ox) => {
      for (let k = 0; k < 8 && fIdx < 64; k++) {
        dummyA.position.set(ox + (rng() - 0.5) * 0.18, 0.9 + k * 0.34, (rng() - 0.5) * 0.42);
        dummyA.rotation.set(0.5 + rng() * 0.5, rng() * Math.PI * 2, (rng() - 0.5) * 0.6);
        dummyA.scale.setScalar(0.95 + rng() * 0.38);
        dummyA.updateMatrix();
        folInst.setMatrixAt(fIdx, dummyA.matrix);
        tmpCol.setHex(k % 2 === 0 ? 0x266341 : 0x3d8b5c);
        folInst.setColorAt(fIdx, tmpCol);
        fIdx++;
      }
    });
    folInst.count = fIdx;
    roseInst.count = rIdx;
    hydInst.count = hIdx;
    folInst.instanceMatrix.needsUpdate = true;
    if (folInst.instanceColor) folInst.instanceColor.needsUpdate = true;
    roseInst.instanceMatrix.needsUpdate = true;
    hydInst.instanceMatrix.needsUpdate = true;
    if (hydInst.instanceColor) hydInst.instanceColor.needsUpdate = true;
    ag.add(folInst, roseInst, hydInst);

    group.add(ag);
    return ag;
  }

  buildRoseHydrangeaArbor(-12.2, -3.5, 0.18);
  buildRoseHydrangeaArbor(-5.1, -3.4, 0.08);
  const rightMidArbor = buildRoseHydrangeaArbor(4.8, -3.3, -0.06);
  buildRoseHydrangeaArbor(12.2, -3.5, -0.18);

  // Hanging Crystal Glass Wind Chime on the right-mid White Rose Arbor (x: 4.8, z: -3.05; interactive at x: 4.8, z: -1.6)
  const windChimePivot = new THREE.Group();
  windChimePivot.position.set(0, 4.55, 0.25);
  const chimeGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f6ff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));
  const chimeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.02, 8, 18)), brassMat);
  chimeRing.rotation.x = Math.PI * 0.5;
  chimeRing.position.y = -0.35;
  const chimeCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 5)), brassMat);
  chimeCord.position.y = -0.18;
  windChimePivot.add(chimeCord, chimeRing);
  const chimeTubes = [];
  for (let c = 0; c < 5; c++) {
    const a = (c / 5) * Math.PI * 2;
    const tubeLen = 0.38 + (c % 3) * 0.1;
    const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, tubeLen, 8)), chimeGlassMat);
    tube.position.set(Math.cos(a) * 0.19, -0.38 - tubeLen * 0.5, Math.sin(a) * 0.19);
    windChimePivot.add(tube);
    chimeTubes.push(tube);
  }
  const windCatcher = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), chimeGlassMat);
  windCatcher.position.y = -1.06;
  windChimePivot.add(windCatcher);
  rightMidArbor.add(windChimePivot);

  // 2D. Central Three-Tier Crystal Glass Mist Fountain (x: 0.0, z: -3.2) + Brass Mist Control Valve
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, -3.2);

  // Carved octagonal white-stone outer basin rim
  const basinBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.35, 2.52, 0.56, 16)), whiteStoneMat);
  basinBase.position.y = 0.28;
  basinBase.castShadow = true;
  basinBase.receiveShadow = true;
  const basinRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.3, 0.14, 10, 24)), carvedCopingMat);
  basinRim.rotation.x = Math.PI * 0.5;
  basinRim.position.y = 0.56;
  fountainGroup.add(basinBase, basinRim);

  // Custom Shimmering Circular Fountain Water Pool Shader (with splash ripples + rainbow reflection!)
  const poolMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color(0x67d8f7) },
      uDeep: { value: new THREE.Color(0x16537e) },
      uSparkle: { value: new THREE.Color(0xe0f8ff) },
      uMistBoost: { value: 0.0 },
      uRippleT: { value: -10.0 },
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
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      uniform vec3 uSparkle;
      uniform float uMistBoost;
      uniform float uRippleT;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        vec3 col = mix(uDeep, uShallow, smoothstep(0.15, 0.95, r));
        // Concentric fountain splash rings
        float rings = sin(r * 28.0 - uTime * 4.4) * 0.5 + 0.5;
        float caustics = sin(p.x * 18.0 + uTime * 2.3) * cos(p.y * 18.0 - uTime * 1.9);
        col += uSparkle * (rings * 0.18 + max(0.0, caustics) * 0.22);
        // Rainbow reflection glint on water surface when mist rainbow is active
        if (uMistBoost > 0.02) {
          vec3 rb = vec3(
            0.5 + 0.5 * sin(p.x * 5.0 + uTime),
            0.5 + 0.5 * sin(p.x * 5.0 + uTime + 2.1),
            0.5 + 0.5 * sin(p.x * 5.0 + uTime + 4.2)
          );
          col = mix(col, rb * 1.15, uMistBoost * 0.26 * (1.0 - r * 0.4));
        }
        // Interactive burst ripple
        float dt = uTime - uRippleT;
        if (dt > 0.0 && dt < 2.6) {
          float wave = smoothstep(0.08, 0.0, abs(r - dt * 0.55)) * (1.0 - dt / 2.6);
          col += vec3(0.95, 1.0, 1.0) * wave * 0.9;
        }
        gl_FragColor = vec4(col, 0.88);
      }
    `,
  }));
  const poolDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.22, 32)), poolMat);
  poolDisc.rotation.x = -Math.PI * 0.5;
  poolDisc.position.y = 0.52;
  fountainGroup.add(poolDisc);

  // Three-tier Crystal Glass Fountain Bowls (MeshPhysicalMaterial clearcoat crystal)
  const crystalGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.78,
  }));
  const waterVeilMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xcffafe,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const fountainPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.36, 2.95, 12)), crystalGlassMat);
  fountainPedestal.position.y = 1.62;
  fountainGroup.add(fountainPedestal);

  const bowlTiers = [
    { y: 1.25, rTop: 1.28, rBot: 0.36, h: 0.32, veilH: 0.75 },
    { y: 2.18, rTop: 0.88, rBot: 0.26, h: 0.26, veilH: 0.90 },
    { y: 2.92, rTop: 0.52, rBot: 0.18, h: 0.20, veilH: 0.72 },
  ];
  const waterVeils = [];
  bowlTiers.forEach((bt) => {
    const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(bt.rTop, bt.rBot, bt.h, 20, 1, false)), crystalGlassMat);
    bowl.position.y = bt.y;
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(bt.rTop, 0.036, 8, 24)), brassMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = bt.y + bt.h * 0.45;
    const veil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(bt.rTop * 0.96, bt.rTop * 1.04, bt.veilH, 18, 1, true)), waterVeilMat);
    veil.position.y = bt.y - bt.veilH * 0.5 + 0.08;
    fountainGroup.add(bowl, rim, veil);
    waterVeils.push(veil);
  });

  // Crystal finial nozzle at top of fountain
  const finialSpire = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), crystalGlassMat);
  finialSpire.position.y = 3.28;
  finialSpire.scale.set(0.8, 1.5, 0.8);
  fountainGroup.add(finialSpire);

  // Soft underwater cyan light inside fountain
  const fountainLight = new THREE.PointLight(0x7dd3fc, 2.2, 12, 1.6);
  fountainLight.position.set(0, 1.4, 0.2);
  fountainGroup.add(fountainLight);

  // Ornate Brass Mist-Control Valve Stand beside fountain (x = 0.65, z = -1.78 in world coords -> local 0.65, 0, 1.42)
  const valveGroup = new THREE.Group();
  valveGroup.position.set(0.68, 0, 1.48);
  const pipeStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.075, 1.12, 10)), brassMat);
  pipeStem.position.y = 0.56;
  const pipeFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 10)), brassMat);
  pipeFlange.position.y = 0.06;
  const valveBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 0.2, 0.24)), brassMat);
  valveBody.position.y = 1.08;
  // Rotating spoked brass handwheel
  const valveWheel = new THREE.Group();
  valveWheel.position.set(0, 1.08, 0.16);
  const wheelRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.032, 8, 20)), brassMat);
  valveWheel.add(wheelRim);
  for (let sp = 0; sp < 4; sp++) {
    const spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 6)), brassMat);
    spoke.rotation.z = (sp / 4) * Math.PI;
    valveWheel.add(spoke);
  }
  const wheelHub = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 8, 8)), brassMat);
  valveWheel.add(wheelHub);
  // Pressure gauge crystal dial on top
  const gaugeDial = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffdf2, emissive: 0xbae6fd, emissiveIntensity: 0.35, roughness: 0.2,
  })));
  gaugeDial.rotation.x = Math.PI * 0.5;
  gaugeDial.position.set(0, 1.32, 0.02);
  valveGroup.add(pipeStem, pipeFlange, valveBody, valveWheel, gaugeDial);
  fountainGroup.add(valveGroup);

  group.add(fountainGroup);

  // 2E. 90 Iridescent Fountain Water Mist Particles (billowing continuously + surging when rainbow valve opens!)
  const mistCount = 90;
  const mistSprites = [];
  const mistBaseTex = worldTex.glowDisc();
  const mistPalette = [0xe0f8ff, 0xf0f9ff, 0xcffafe, 0xe0e7ff, 0xfdf4ff];
  for (let i = 0; i < mistCount; i++) {
    const mMat = tracker.mat(new THREE.SpriteMaterial({
      map: mistBaseTex,
      color: mistPalette[i % mistPalette.length],
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mMat);
    sp.renderOrder = 6;
    const life = rng();
    const ang = rng() * Math.PI * 2;
    const radSpd = 0.45 + rng() * 1.15;
    sp.position.set(0, 3.25, -3.2);
    group.add(sp);
    mistSprites.push({
      sp,
      mat: mMat,
      life,
      speed: 0.26 + rng() * 0.22,
      ang,
      radSpd,
      baseScale: 0.48 + rng() * 0.85,
      colorIdx: i % mistPalette.length,
    });
  }

  // 2F. Botanical Florist Workbench (x: -8.6, z: -2.2) with Watering Can, Shears, Porcelain Vase & Dynamic Bouquet
  const benchWorkGroup = new THREE.Group();
  benchWorkGroup.position.set(-8.6, 0, -2.2);

  const tableTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.12, 1.05)), darkWoodMat);
  tableTop.position.y = 0.98;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const lowerShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.22, 0.08, 0.85)), darkWoodMat);
  lowerShelf.position.y = 0.34;
  benchWorkGroup.add(tableTop, lowerShelf);

  [[-1.08, -0.42], [1.08, -0.42], [-1.08, 0.42], [1.08, 0.42]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.96, 0.1)), darkWoodMat);
    leg.position.set(lx, 0.48, lz);
    benchWorkGroup.add(leg);
  });

  // Embroidered Linen Cloth draped over workbench
  const linenMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createBotanicalLinenTexture(THREE, tracker),
    roughness: 0.82,
  }));
  const linenTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.025, 1.09)), linenMat);
  linenTop.position.set(-0.08, 1.055, 0);
  const linenDropF = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.75, 0.36)), linenMat);
  linenDropF.position.set(-0.08, 0.88, 0.55);
  benchWorkGroup.add(linenTop, linenDropF);

  // Open Botanical Sketch Ledger
  const ledgerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createBotanicalSketchPageTexture(THREE, tracker),
    roughness: 0.78,
  }));
  const ledger = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.035, 0.4)), ledgerMat);
  ledger.position.set(-0.76, 1.085, 0.14);
  ledger.rotation.y = 0.14;
  benchWorkGroup.add(ledger);

  // Terracotta Pots & Twine Spools on lower shelf
  const terraMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb56547, roughness: 0.78 }));
  [-0.75, -0.42, 0.65].forEach((px, pi) => {
    const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.1, 0.24, 10)), terraMat);
    pot.position.set(px, 0.5, pi === 1 ? -0.1 : 0.08);
    benchWorkGroup.add(pot);
  });

  // Pruning Shears & Satin Silver-Blue Ribbon Spools
  const steelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.88 }));
  const shear1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.02, 0.04)), steelMat);
  shear1.position.set(-0.34, 1.08, 0.3);
  shear1.rotation.y = 0.42;
  const shear2 = shear1.clone();
  shear2.rotation.y = 0.05;
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.34, metalness: 0.18 }));
  const spool = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.08, 0.11, 12)), ribbonMat);
  spool.position.set(-0.46, 1.12, -0.22);
  benchWorkGroup.add(shear1, shear2, spool);

  // Vintage Long-Spout Brass Watering Can (animated when player arranges bouquet!)
  const wateringCanPivot = new THREE.Group();
  wateringCanPivot.position.set(0.76, 1.06, 0.06);
  const canBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.17, 0.32, 12)), brassMat);
  canBody.position.y = 0.16;
  const canSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.036, 0.46, 8)), brassMat);
  canSpout.position.set(-0.24, 0.24, 0);
  canSpout.rotation.z = 1.05;
  const canRose = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.07, 8)), brassMat);
  canRose.position.set(-0.44, 0.36, 0);
  canRose.rotation.z = -0.52;
  const canHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.12, 0.02, 6, 14, Math.PI * 1.25)), brassMat);
  canHandle.position.set(0.16, 0.22, 0);
  canHandle.rotation.z = -Math.PI * 0.6;
  wateringCanPivot.add(canBody, canSpout, canRose, canHandle);
  benchWorkGroup.add(wateringCanPivot);

  // Sparkle Water Droplets pouring from Watering Can into Vase during bouquet interaction
  const pourDrops = [];
  const dropMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbaf2ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dropGeo = tracker.geo(new THREE.SphereGeometry(0.028, 6, 6));
  for (let d = 0; d < 14; d++) {
    const dm = new THREE.Mesh(dropGeo, dropMat);
    dm.visible = false;
    benchWorkGroup.add(dm);
    pourDrops.push({ mesh: dm, phase: d / 14 });
  }

  // Glazed Porcelain Vase + Dynamic Growing 3D Arctic Bellflower Bouquet (tied with silver-blue satin ribbon!)
  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    roughness: 0.12,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }));
  const vasePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.16, 0.14),
    new THREE.Vector2(0.13, 0.30),
    new THREE.Vector2(0.085, 0.42),
    new THREE.Vector2(0.115, 0.48),
  ];
  const vase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vasePts, 16)), porcelainMat);
  vase.position.set(0.12, 1.06, -0.02);
  benchWorkGroup.add(vase);

  // Bouquet group inside the porcelain vase (starts minimal at scale 0.25, blooms dynamically to 1.05 on interact!)
  const bouquetGroup = new THREE.Group();
  bouquetGroup.position.set(0.12, 1.48, -0.02);
  const bouquetBellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf8fdff,
    emissive: 0x9be7ff,
    emissiveIntensity: 0.85,
    roughness: 0.15,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  }));
  for (let s = 0; s < 5; s++) {
    const a = (s / 5) * Math.PI * 2 + 0.2;
    const stemWrap = new THREE.Group();
    stemWrap.rotation.y = a;
    stemWrap.rotation.x = 0.18 + (s % 2) * 0.08;
    const lf = new THREE.Mesh(bfGeos.leafGeo, bfLeafMat);
    lf.scale.setScalar(0.56);
    const st = new THREE.Mesh(bfGeos.stemGeo, bfStemMat);
    st.scale.setScalar(0.62);
    stemWrap.add(lf, st);
    for (let b = 0; b < 3; b++) {
      const pt = bfGeos.bellAnchors[b + 1];
      const bl = new THREE.Mesh(bfGeos.bellGeo, bouquetBellMat);
      bl.position.set(pt.x * 0.62, pt.y * 0.62, pt.z * 0.62);
      bl.scale.setScalar(0.68);
      stemWrap.add(bl);
    }
    bouquetGroup.add(stemWrap);
  }
  // Tied Silver-Blue Satin Ribbon Collar & Sculpted Looped Bow around the vase neck / bouquet stems
  const ribbonCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.102, 0.024, 8, 18)), ribbonMat);
  ribbonCollar.rotation.x = Math.PI * 0.5;
  ribbonCollar.position.y = -0.05;
  const bowLoopGeo = tracker.geo(new THREE.TorusGeometry(0.052, 0.018, 6, 16));
  const bowL = new THREE.Mesh(bowLoopGeo, ribbonMat);
  bowL.position.set(-0.068, -0.055, 0.115);
  bowL.scale.set(1.25, 0.72, 0.65);
  bowL.rotation.z = 0.22;
  const bowR = bowL.clone();
  bowR.position.x = 0.068;
  bowR.rotation.z = -0.22;
  bouquetGroup.add(ribbonCollar, bowL, bowR);

  const bouquetHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xc2f2ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bouquetHalo = new THREE.Sprite(bouquetHaloMat);
  bouquetHalo.position.set(0, 0.36, 0);
  bouquetHalo.scale.set(1.45, 1.45, 1);
  bouquetGroup.add(bouquetHalo);

  bouquetGroup.scale.setScalar(0.26);
  benchWorkGroup.add(bouquetGroup);

  // Fresh cut unarranged bellflower sprigs lying beside vase on the linen
  for (let f = 0; f < 2; f++) {
    const cutStem = new THREE.Mesh(bfGeos.stemGeo, bfStemMat);
    cutStem.position.set(-0.22 + f * 0.14, 1.09, -0.18 + f * 0.12);
    cutStem.rotation.set(Math.PI * 0.46, 0.6 + f * 0.4, 0);
    cutStem.scale.setScalar(0.45);
    benchWorkGroup.add(cutStem);
  }

  group.add(benchWorkGroup);

  // 2G. White-Painted Vine-Carved Garden Bench (x: 8.8, z: -2.0) + Cozy Conservatory Pendant Lamp
  const vineBenchWrap = new THREE.Group();
  vineBenchWrap.position.set(8.8, 0, -2.0);
  vineBenchWrap.rotation.y = -0.12;

  const baseBench = H.createWoodenBench(tracker, { scale: 1.08 });
  // Restyle bench slats to soft ivory-white conservatory enamel & vine-painted frame
  const benchWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
    roughness: 0.44,
    metalness: 0.14,
  }));
  baseBench.traverse((ch) => {
    if (ch.isMesh) ch.material = benchWhiteMat;
  });
  vineBenchWrap.add(baseBench);

  // Decorative white wrought-iron crest + curved ivy leaves & sculpted 3D white roses woven along bench backrest
  const benchCrest = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.48, 0.032, 8, 18, Math.PI)), whiteIronMat);
  benchCrest.position.set(0, 1.12, -0.34);
  vineBenchWrap.add(benchCrest);
  for (let v = 0; v < 14; v++) {
    const t = v / 13;
    const vx = -1.02 + t * 2.04;
    const vy = 1.12 + Math.sin(t * Math.PI) * 0.22 + (rng() - 0.5) * 0.08;
    const lf = new THREE.Mesh(ivyLeafGeo, v % 2 === 0 ? ivyLeafMatA : ivyLeafMatB);
    lf.position.set(vx, vy, -0.31);
    lf.rotation.set(0.32, (v - 6.5) * 0.14, (v % 2 === 0 ? 0.35 : -0.35));
    lf.scale.setScalar(0.95);
    vineBenchWrap.add(lf);
    if (v % 3 === 0) {
      const fl = new THREE.Mesh(roseSculptedGeo, whiteRoseMat);
      fl.position.set(vx, vy + 0.04, -0.24);
      fl.rotation.x = Math.PI * 0.44;
      fl.scale.setScalar(0.68);
      vineBenchWrap.add(fl);
    }
  }
  // Folded ice-blue shawl & porcelain teacup on bench corner
  const shawl = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.52, 0.08, 0.36, 0.022), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbfdbfe,
    ...(resolveNormalTex(null, 'tapestry', 2, 2) ? { normalMap: resolveNormalTex(null, 'tapestry', 2, 2), normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
    roughness: 0.85,
  })));
  shawl.position.set(0.64, 0.56, 0.0);
  shawl.rotation.y = 0.18;
  const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.042, 0.085, 10)), porcelainMat);
  cup.position.set(-0.74, 0.57, 0.06);
  vineBenchWrap.add(shawl, cup);
  group.add(vineBenchWrap);

  // Warm European Conservatory Pendant Lamp suspended above the Vine Bench (Lathe Scalloped Brass Bell Shade!)
  const pendantShadeGeo = createVictorianBellShadeGeo(THREE, tracker, 0.46, 0.36);
  const pendantGroup = new THREE.Group();
  pendantGroup.position.set(8.8, 5.4, -1.9);
  const pendantChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 4.9, 6)), brassMat);
  pendantChain.position.y = 2.45;
  const pendantCage = new THREE.Mesh(pendantShadeGeo, brassMat);
  pendantCage.position.y = 0.04;
  const pendantGlobeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8e1,
    emissive: new THREE.Color(0xffcf7a),
    emissiveIntensity: 1.6,
    roughness: 0.18,
  }));
  const pendantGlobe = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 12, 10)), pendantGlobeMat);
  pendantGlobe.position.y = -0.08;
  const pendantHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd280,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pendantHalo = new THREE.Sprite(pendantHaloMat);
  pendantHalo.position.y = -0.08;
  pendantHalo.scale.set(2.8, 2.8, 1);
  const pendantLight = new THREE.PointLight(0xffcf7a, 2.2, 13, 1.6);
  pendantLight.position.set(0, -0.35, 0.25);
  pendantGroup.add(pendantChain, pendantCage, pendantGlobe, pendantHalo, pendantLight);
  group.add(pendantGroup);

  // Companion Conservatory Pendant Lamp above the Left Workbench for visual & lighting symmetry
  const leftLampGroup = new THREE.Group();
  leftLampGroup.position.set(-8.6, 5.4, -2.1);
  const leftChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 4.9, 6)), brassMat);
  leftChain.position.y = 2.45;
  const leftShade = new THREE.Mesh(pendantShadeGeo, brassMat);
  leftShade.position.y = 0.04;
  leftShade.scale.setScalar(0.95);
  const leftGlobeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4fbff,
    emissive: new THREE.Color(0xbce8ff),
    emissiveIntensity: 1.25,
    roughness: 0.18,
  }));
  const leftGlobe = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.25, 12, 10)), leftGlobeMat);
  leftGlobe.position.y = -0.06;
  const leftLampLight = new THREE.PointLight(0xdbf2ff, 1.8, 12, 1.6);
  leftLampLight.position.set(0, -0.3, 0.2);
  leftLampGroup.add(leftChain, leftShade, leftGlobe, leftLampLight);
  group.add(leftLampGroup);

  // 2H. Wrought-Iron Conservatory Lamps & Stone Garden Lanterns (using H helpers)
  const lampL = H.createWroughtIronLamp(tracker, { height: 4.0, doubleHead: false, color: 0xffd584, withLight: true });
  lampL.group.position.set(-13.2, 0, -2.9);
  const lampR = H.createWroughtIronLamp(tracker, { height: 4.0, doubleHead: false, color: 0xffd584, withLight: true });
  lampR.group.position.set(13.2, 0, -2.9);
  group.add(lampL.group, lampR.group);
  updatables.push(lampL, lampR);

  const stoneLanternL = H.createStoneLantern(tracker, { height: 1.55, color: 0xbae6fd, withLight: false });
  stoneLanternL.group.position.set(-5.8, 1.35, -9.2);
  const stoneLanternR = H.createStoneLantern(tracker, { height: 1.55, color: 0xbae6fd, withLight: false });
  stoneLanternR.group.position.set(5.8, 1.35, -9.2);
  group.add(stoneLanternL.group, stoneLanternR.group);
  updatables.push(stoneLanternL, stoneLanternR);

  // 2I. Victorian Brass Botanical Hygrometer & Thermometer Pedestal Stand (x = -2.45, z = -2.65)
  const gaugeStand = new THREE.Group();
  gaugeStand.position.set(-2.45, 0, -2.65);
  const gFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.24, 0.14, 12)), brassMat);
  gFoot.position.y = 0.07;
  const gPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.044, 1.48, 8)), brassMat);
  gPole.position.y = 0.82;
  const gCase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 18)), brassMat);
  gCase.rotation.x = Math.PI * 0.5;
  gCase.position.set(0, 1.62, 0);
  const gFace = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.155, 18)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffdf6, emissive: 0xbae6fd, emissiveIntensity: 0.35, roughness: 0.22,
  })));
  gFace.position.set(0, 1.62, 0.045);
  const gNeedle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.12, 0.01)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0x1d4ed8 })));
  gNeedle.position.set(0, 1.62, 0.052);
  gaugeStand.add(gFoot, gPole, gCase, gFace, gNeedle);
  group.add(gaugeStand);

  // 2J. 48 Ambient Luminous Conservatory Dew-Dust Motes Dancing Inside the Volumetric Sunbeams
  const dustCount = 48;
  const dustMotes = [];
  for (let i = 0; i < dustCount; i++) {
    const dMat = tracker.mat(new THREE.SpriteMaterial({
      map: mistBaseTex,
      color: i % 3 === 0 ? 0xe0f8ff : 0xfff8e6,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const dsp = new THREE.Sprite(dMat);
    const bx = -13.5 + rng() * 27.0;
    const by = 1.2 + rng() * 6.8;
    const bz = -8.5 + rng() * 9.5;
    dsp.position.set(bx, by, bz);
    const dsc = 0.14 + rng() * 0.18;
    dsp.scale.set(dsc, dsc, 1);
    dsp.renderOrder = 4;
    group.add(dsp);
    dustMotes.push({ sp: dsp, mat: dMat, bx, by, bz, phase: rng() * Math.PI * 2, spd: 0.4 + rng() * 0.5 });
  }

  /* --------------------------------------------------------------------------
   * PASS 4: 创意化 — 两大惊艳创意机制专属 3D 特效系统
   *   ① 北极铃兰·霜萤齐放：径向扩散冰纹光环 + 72 颗治愈霜萤光孢子
   *   ② 温室雾化彩虹幕：11.4m 3D 弧形双层光谱悬浮彩虹 + 40 颗虹彩折射星尘
   *   ③ 风铃散落白玫瑰花瓣池（24 片 3D 飘落花瓣）
   * -------------------------------------------------------------------------- */

  // Innovation ①A: Radial Ice-Mana Resonance Pulse Ring across the Bellflower Terraces
  const pulseRingMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uRadius: { value: 0.0 },
      uAlpha: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uRadius;
      uniform float uAlpha;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ring = exp(-pow((r - uRadius) * 18.0, 2.0));
        float inner = exp(-pow((r - uRadius * 0.72) * 24.0, 2.0)) * 0.45;
        vec3 col = mix(vec3(0.68, 0.94, 1.0), vec3(0.95, 1.0, 1.0), ring);
        gl_FragColor = vec4(col, (ring + inner) * uAlpha);
      }
    `,
  }));
  const pulseRingMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(34, 18)), pulseRingMat);
  pulseRingMesh.rotation.x = -Math.PI * 0.5;
  pulseRingMesh.position.set(-3.6, 0.62, -5.2);
  pulseRingMesh.renderOrder = 4;
  group.add(pulseRingMesh);

  // Innovation ①B: 72 Healing Frost-Firefly Spores Rising from the Bellflower Sea
  const sporeCount = 72;
  const frostSpores = [];
  const sporeColors = [0xe8fbff, 0x99f6e4, 0xbae6fd, 0xffffff];
  for (let i = 0; i < sporeCount; i++) {
    const sMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: sporeColors[i % sporeColors.length],
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sMat);
    sp.visible = false;
    sp.renderOrder = 6;
    group.add(sp);
    const homeCluster = bellflowerClusters[i % bellflowerClusters.length];
    frostSpores.push({
      sp,
      mat: sMat,
      homeX: homeCluster.x + (rng() - 0.5) * 0.9,
      homeY: homeCluster.y + 0.55,
      homeZ: homeCluster.z + (rng() - 0.5) * 0.7,
      active: false,
      age: 0,
      maxAge: 5.5 + rng() * 4.5,
      riseSpd: 0.65 + rng() * 0.85,
      swirlRad: 0.25 + rng() * 0.65,
      phase: rng() * Math.PI * 2,
      size: 0.24 + rng() * 0.34,
      delay: 0,
    });
  }

  // Innovation ②A: 11.4-Meter Floating 3D Arched Greenhouse Rainbow Curtain (Primary + Faint Secondary Arc!)
  function createRainbowArcGeo(radiusX, radiusY, bandHalfWidth, segs = 56) {
    const geo = tracker.geo(new THREE.BufferGeometry());
    const pos = [];
    const uvs = [];
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      // Graceful 150-degree rainbow arch spanning cleanly under the glass dome
      const ang = Math.PI * (0.08 + u * 0.84);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const xIn = ca * (radiusX - bandHalfWidth);
      const yIn = sa * (radiusY - bandHalfWidth);
      const xOut = ca * (radiusX + bandHalfWidth);
      const yOut = sa * (radiusY + bandHalfWidth);
      // Slight gentle bow in Z to feel genuinely 3D volumetric
      const zCurve = Math.sin(u * Math.PI) * 0.55;
      pos.push(xIn, yIn, zCurve, xOut, yOut, zCurve);
      uvs.push(u, 0, u, 1);
      if (i < segs) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        idx.push(a, c, b, b, c, d);
      }
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  const rainbowMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
      uIntensity: { value: 1.0 },
      uIsSecondary: { value: 0.0 },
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
      uniform float uOpacity;
      uniform float uIntensity;
      uniform float uIsSecondary;
      varying vec2 vUv;

      // Smooth physically-inspired pastel crystal rainbow dispersion spectrum (vivid in Dawn, Dusk & Night!)
      vec3 spectralColor(float t) {
        vec3 violet = vec3(0.56, 0.34, 1.00);
        vec3 indigo = vec3(0.24, 0.56, 1.00);
        vec3 cyan   = vec3(0.16, 0.90, 0.96);
        vec3 green  = vec3(0.32, 0.96, 0.54);
        vec3 yellow = vec3(1.00, 0.92, 0.30);
        vec3 orange = vec3(1.00, 0.56, 0.22);
        vec3 red    = vec3(1.00, 0.26, 0.40);

        vec3 col = mix(violet, indigo, smoothstep(0.0, 0.18, t));
        col = mix(col, cyan,   smoothstep(0.18, 0.36, t));
        col = mix(col, green,  smoothstep(0.36, 0.52, t));
        col = mix(col, yellow, smoothstep(0.52, 0.68, t));
        col = mix(col, orange, smoothstep(0.68, 0.84, t));
        col = mix(col, red,    smoothstep(0.84, 1.00, t));
        return col;
      }

      void main() {
        float t = uIsSecondary > 0.5 ? (1.0 - vUv.y) : vUv.y;
        // Soft feathery inner/outer ribbon edges and tapered arch feet
        float bandFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        float arcFade  = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);

        // Drifting water-mist shimmer waves coursing through the rainbow curtain
        float mistWave1 = 0.78 + 0.22 * sin(vUv.x * 26.0 - uTime * 1.45 + vUv.y * 8.0);
        float mistWave2 = 0.84 + 0.16 * cos(vUv.x * 42.0 + uTime * 0.95 - vUv.y * 12.0);
        float sparkle = pow(max(0.0, sin(vUv.x * 92.0 + uTime * 3.1) * cos(vUv.y * 28.0 - uTime * 2.2)), 6.0);

        vec3 col = spectralColor(t) * (1.02 + sparkle * 0.9) * uIntensity;
        float alpha = bandFade * arcFade * mistWave1 * mistWave2 * uOpacity * (uIsSecondary > 0.5 ? 0.36 : 0.72);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const rainbowGroup = new THREE.Group();
  // Positioned right behind the crystal fountain spire so the full 11.3m primary + secondary arcs frame cleanly inside the viewport!
  rainbowGroup.position.set(0, 1.55, -4.4);

  // Primary 11.3m-span arched rainbow ribbon (radiusX = 5.65 => span = 11.3m, peak y ≈ 6.82m)
  const primaryArcMesh = new THREE.Mesh(createRainbowArcGeo(5.65, 4.65, 0.62, 56), rainbowMat);
  primaryArcMesh.renderOrder = 5;
  rainbowGroup.add(primaryArcMesh);

  // Delicate luminous secondary outer rainbow reflection (AdditiveBlending glow halo, peak y ≈ 7.36m)
  const rainbowSecondaryMat = tracker.mat(rainbowMat.clone());
  rainbowSecondaryMat.blending = THREE.AdditiveBlending;
  rainbowSecondaryMat.uniforms = THREE.UniformsUtils.clone(rainbowMat.uniforms);
  rainbowSecondaryMat.uniforms.uIsSecondary.value = 1.0;
  const secondaryArcMesh = new THREE.Mesh(createRainbowArcGeo(6.55, 5.45, 0.36, 48), rainbowSecondaryMat);
  secondaryArcMesh.renderOrder = 5;
  rainbowGroup.add(secondaryArcMesh);

  // 40 Prismatic Droplet Motes floating along the Rainbow Arch
  const rainbowMotes = [];
  const moteColors = [0xff9fb2, 0xffd08a, 0xfef08a, 0x86efac, 0x7dd3fc, 0xc4b5fd];
  for (let i = 0; i < 40; i++) {
    const mm = tracker.mat(new THREE.SpriteMaterial({
      map: mistBaseTex,
      color: moteColors[i % moteColors.length],
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mm);
    sp.renderOrder = 6;
    const u = 0.08 + (i / 39) * 0.84;
    const ang = Math.PI * u;
    const rOff = (rng() - 0.5) * 1.05;
    sp.position.set(Math.cos(ang) * (5.65 + rOff), Math.sin(ang) * (4.65 + rOff * 0.8), 0.35 + (rng() - 0.5) * 0.6);
    sp.scale.setScalar(0.28 + rng() * 0.35);
    rainbowGroup.add(sp);
    rainbowMotes.push({
      sp,
      mat: mm,
      baseX: sp.position.x,
      baseY: sp.position.y,
      phase: rng() * Math.PI * 2,
      amp: 0.14 + rng() * 0.22,
    });
  }

  // Soft prismatic illumination over the fountain when rainbow blooms
  const rainbowLight = new THREE.PointLight(0xdff8ff, 0.0, 18, 1.4);
  rainbowLight.position.set(0, 4.4, 0.6);
  rainbowGroup.add(rainbowLight);

  group.add(rainbowGroup);

  // Wind-Chime Falling White Rose Petals Pool (24 petals)
  const rosePetals = [];
  const fallingPetalGeo = tracker.geo(new THREE.PlaneGeometry(0.18, 0.14));
  const fallingPetalMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff8fa,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  for (let p = 0; p < 24; p++) {
    const pm = new THREE.Mesh(fallingPetalGeo, fallingPetalMat);
    pm.visible = false;
    group.add(pm);
    rosePetals.push({
      mesh: pm,
      active: false,
      x: 4.8,
      y: 4.2,
      z: -3.0,
      vx: 0,
      vy: 0,
      vz: 0,
      phase: rng() * Math.PI * 2,
    });
  }

  /* --------------------------------------------------------------------------
   * Interactive State Machine & 5 Floor-Marked Micro-Interactions
   * -------------------------------------------------------------------------- */
  const fxState = {
    // ① Bellflower Frost-Firefly Resonance
    bellflowerStarSea: false,
    waveActive: false,
    waveTime: 0,
    waveOriginX: -3.6,
    waveOriginZ: -1.4,
    // ② Greenhouse Mist Rainbow Curtain (0 = off, 1 = soft misty bow, 2 = full vibrant double bow)
    rainbowMode: 0,
    rainbowOpacity: 0,
    valveAngle: 0,
    valveSpinVel: 0,
    // ③ Florist Bouquet Arrangement
    bouquetStage: 0,
    bouquetTargetScale: 0.26,
    bouquetScale: 0.26,
    wateringTimer: 0,
    // ④ Vine Bench Cozy Rain Listening
    benchRainMode: false,
    benchRainVisual: 0,
    benchWarmth: 0,
    // ⑤ Rose Arbor Wind Chime
    chimeAngle: 0,
    chimeVel: 0,
  };

  function addHotspotMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.76, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    allMarkers.push(mk);
  }

  addHotspotMarker(-3.6, -1.4, 0xbae6fd);
  addHotspotMarker(0.4, -1.2, 0xfde68a);
  addHotspotMarker(-8.6, -0.9, 0xa5f3fc);
  addHotspotMarker(8.8, -0.9, 0xfef08a);
  addHotspotMarker(4.8, -1.6, 0xe0f2fe);

  const bouquetNotes = [
    '你剪去多余叶梗，用银蓝丝带系好一束凝着薄霜的北极铃兰——清冽花香拂散了所有疲惫。',
    '你轻倾黄铜洒水壶为瓷瓶续上冰露，新绽的铃兰花铃轻轻晃动，像是想送给远方的姐姐们。',
    '你整理好瓶中晶莹的铃兰花束，在花签上悄悄写下：「愿今年冬天也能在温室里悠闲晒太阳」。',
  ];

  const interactables = [
    {
      id: 'bellflower_bloom',
      label: '唤醒北极铃兰·霜萤齐放',
      prompt: '按 [E] 释放冰系微魔力·唤醒北极铃兰星海',
      x: -3.6,
      z: -1.4,
      radius: 2.3,
      onInteract(actCtx) {
        fxState.bellflowerStarSea = true;
        fxState.waveActive = true;
        fxState.waveTime = 0;
        fxState.waveOriginX = actCtx.playerPos ? actCtx.playerPos.x : -3.6;
        fxState.waveOriginZ = actCtx.playerPos ? actCtx.playerPos.z : -1.4;
        pulseRingMesh.position.set(fxState.waveOriginX, 0.62, Math.min(-2.8, fxState.waveOriginZ - 1.5));

        // Launch 72 healing frost-firefly spores staggered by radial distance from player!
        frostSpores.forEach((sp) => {
          const d = Math.hypot(sp.homeX - fxState.waveOriginX, sp.homeZ - fxState.waveOriginZ);
          sp.active = true;
          sp.age = 0;
          sp.delay = d * 0.11 + rng() * 0.35;
          sp.sp.position.set(sp.homeX, sp.homeY, sp.homeZ);
        });

        actCtx.playSfx('crystal');
        scheduleSfx(() => actCtx.playSfx('magic'), 120);
        actCtx.triggerAtmospherePulse({ color: 0xbaf2ff, intensity: 6.4, x: -3.2, y: 2.8, z: -4.2 });
        actCtx.notify('✦ 冰系微魔力轻拂花圃——整片北极铃兰如星海般逐层点亮冷白冰光，治愈霜萤光孢子翩然升向穹顶！', 4600);
      },
    },
    {
      id: 'mist_rainbow_valve',
      label: '旋转喷泉喷雾阀门·凝聚彩虹幕',
      prompt: '按 [E] 旋转黄铜喷雾阀门·唤出温室悬浮彩虹',
      x: 0.4,
      z: -1.2,
      radius: 2.3,
      onInteract(actCtx) {
        fxState.rainbowMode = (fxState.rainbowMode + 1) % 3;
        fxState.valveSpinVel = fxState.rainbowMode === 0 ? -7.5 : 8.5;
        poolMat.uniforms.uRippleT.value = poolMat.uniforms.uTime.value;
        actCtx.playSfx('water');
        if (fxState.rainbowMode === 1) {
          scheduleSfx(() => actCtx.playSfx('chime'), 140);
          actCtx.triggerAtmospherePulse({ color: 0xe0f8ff, intensity: 4.8, x: 0, y: 4.5, z: -3.2 });
          actCtx.notify('✦ 黄铜阀门轻转，细密水雾腾空散开——玻璃穹顶下缓缓浮现出一道晶莹的 3D 悬浮小彩虹！', 4400);
        } else if (fxState.rainbowMode === 2) {
          scheduleSfx(() => actCtx.playSfx('crystal'), 120);
          actCtx.triggerAtmospherePulse({ color: 0xfef3c7, intensity: 5.8, x: 0, y: 5.2, z: -3.2 });
          actCtx.notify('✦ 喷雾调至全盛虹彩档——双重七彩弧形虹幕横跨温室穹顶，万千水雾折出璀璨星芒！', 4400);
        } else {
          actCtx.notify('你轻轻关小了黄铜喷雾阀门，水雾渐散，悬浮彩虹在微光中温柔隐去。', 3400);
        }
      },
    },
    {
      id: 'florist_bouquet',
      label: '在园艺工作台插一束铃兰花束',
      prompt: '按 [E] 在园艺工作台亲手插一束铃兰花束',
      x: -8.6,
      z: -0.9,
      radius: 2.25,
      onInteract(actCtx) {
        fxState.bouquetStage = (fxState.bouquetStage % 3) + 1;
        fxState.bouquetTargetScale = 0.72 + fxState.bouquetStage * 0.14;
        fxState.wateringTimer = 2.6;
        actCtx.playSfx('paper');
        scheduleSfx(() => actCtx.playSfx('water'), 180);
        actCtx.triggerAtmospherePulse({ color: 0xc2f2ff, intensity: 3.6, x: -8.6, y: 2.2, z: -2.0 });
        actCtx.notify(`✦ ${bouquetNotes[fxState.bouquetStage - 1]}`, 4200);
      },
    },
    {
      id: 'vine_bench_rain',
      label: '坐在藤蔓长椅听雨打玻璃穹顶',
      prompt: '按 [E] 坐在藤蔓长椅静听雨打玻璃穹顶',
      x: 8.8,
      z: -0.9,
      radius: 2.25,
      onInteract(actCtx) {
        fxState.benchRainMode = !fxState.benchRainMode;
        actCtx.playSfx('water');
        scheduleSfx(() => actCtx.playSfx('wind'), 160);
        if (fxState.benchRainMode) {
          actCtx.triggerAtmospherePulse({ color: 0xffd280, intensity: 3.4, x: 8.8, y: 3.8, z: -1.8 });
          actCtx.notify('✦ 你在白色藤蔓长椅上轻憩片刻——头顶暖灯渐柔，细密雨珠顺着玻璃穹顶滑落，奏响静谧的听雨乐章。', 4600);
        } else {
          actCtx.notify('你从藤蔓长椅缓缓起身，玻璃穹顶外云雾渐霁，留下一室清润草木香气。', 3400);
        }
      },
    },
    {
      id: 'rose_windchime',
      label: '轻摇白玫瑰花架风铃',
      prompt: '按 [E] 轻摇白玫瑰花架上的玻璃风铃',
      x: 4.8,
      z: -1.6,
      radius: 2.15,
      onInteract(actCtx) {
        fxState.chimeVel = 4.2 * (Math.random() > 0.5 ? 1 : -1);
        // Shower 24 fluttering white rose petals from the arbor!
        rosePetals.forEach((pt) => {
          pt.active = true;
          pt.x = 4.8 + (Math.random() - 0.5) * 1.8;
          pt.y = 3.9 + Math.random() * 0.9;
          pt.z = -3.1 + (Math.random() - 0.5) * 0.8;
          pt.vx = (Math.random() - 0.5) * 0.7;
          pt.vy = -0.35 - Math.random() * 0.45;
          pt.vz = 0.25 + Math.random() * 0.55;
          pt.mesh.visible = true;
          pt.mesh.position.set(pt.x, pt.y, pt.z);
        });
        actCtx.playSfx('chime');
        actCtx.notify('✦ 玻璃风铃清脆晃动，几缕白玫瑰与淡冰绣球花瓣随清风悠然飘落。', 3600);
      },
    },
  ];

  /* --------------------------------------------------------------------------
   * PASS 3 & 4: Real-Time Frame Update (昼夜三态 + 天气风力 + 双创意亮点动画)
   * -------------------------------------------------------------------------- */
  function update(dtRaw, elapsed, envRaw) {
    const dt = Math.min(Math.max(dtRaw || 0.016, 0.001), 0.08);
    const env = envRaw || {};
    const sunF = env.sunFactor ?? 1.0;
    const duskF = env.duskFactor ?? 0.0;
    const nightF = env.nightFactor ?? 0.0;
    const rainI = env.rainIntensity ?? 0.0;
    const fogD = env.fogDensity ?? 0.0;
    const windS = env.windStrength ?? 0.25;
    const flash = env.lightningFlash ?? 0.0;

    // 1. Update portal & interactable floor markers + helper instances
    for (let i = 0; i < allMarkers.length; i++) allMarkers[i].update(elapsed);
    for (let i = 0; i < updatables.length; i++) updatables[i].update(elapsed, env);

    // 2. Smoothly blend cozy bench rain-listening ambiance
    const targetBenchRain = fxState.benchRainMode ? 0.92 : 0.0;
    const targetBenchWarm = fxState.benchRainMode ? 1.0 : 0.0;
    fxState.benchRainVisual += (targetBenchRain - fxState.benchRainVisual) * (1 - Math.exp(-dt * 2.2));
    fxState.benchWarmth += (targetBenchWarm - fxState.benchWarmth) * (1 - Math.exp(-dt * 2.6));
    const effectiveGlassRain = Math.max(rainI, fxState.benchRainVisual);

    // 3. Update exterior garden backdrop & Victorian glass dome shaders
    backdropMat.uniforms.uTime.value = elapsed;
    backdropMat.uniforms.uSun.value = sunF;
    backdropMat.uniforms.uDusk.value = duskF;
    backdropMat.uniforms.uNight.value = nightF;
    backdropMat.uniforms.uFog.value = fogD;
    backdropMat.uniforms.uFlash.value = flash;

    [glassDomeMat, sideGlassMat].forEach((gm) => {
      gm.uniforms.uTime.value = elapsed;
      gm.uniforms.uSun.value = sunF;
      gm.uniforms.uDusk.value = duskF;
      gm.uniforms.uNight.value = nightF;
      gm.uniforms.uRain.value = effectiveGlassRain;
      gm.uniforms.uFlash.value = flash;
      gm.uniforms.uRainbowGlow.value = fxState.rainbowOpacity;
    });

    // 4. Update 4 dome volumetric god-ray shafts across Dawn / Dusk / Night
    const shaftCol = duskF > 0.45 ? 0xffc694 : nightF > 0.5 ? 0x93c5fd : 0xeef8ff;
    const shaftOp = (0.11 + sunF * 0.11 + duskF * 0.12 + nightF * 0.07 + flash * 0.22) * (1 - fogD * 0.28);
    for (let i = 0; i < domeShafts.length; i++) {
      domeShafts[i].setState(shaftCol, shaftOp, elapsed + i * 0.8);
    }

    // Door glass subtle mood reactivity
    leftDoor.doorGlassMat.emissiveIntensity = 0.26 + nightF * 0.45 + flash * 0.6;
    rightDoor.doorGlassMat.emissiveIntensity = 0.22 + sunF * 0.18 + duskF * 0.25 + nightF * 0.28;

    // 5. Innovation ①: Arctic Bellflower Radial Resonance Wave & 72 Rising Frost Spores
    if (fxState.waveActive) {
      fxState.waveTime += dt;
      const waveDist = fxState.waveTime * 7.2; // meters expanded
      const normRad = Math.min(1.25, waveDist / 17.0);
      pulseRingMat.uniforms.uRadius.value = normRad;
      pulseRingMat.uniforms.uAlpha.value = Math.max(0, 1.0 - fxState.waveTime / 2.8) * 0.72;
      if (fxState.waveTime > 3.2) {
        fxState.waveActive = false;
        pulseRingMat.uniforms.uAlpha.value = 0;
      }
    }

    const baseBellGlow = (fxState.bellflowerStarSea ? 1.15 : 0.34) + nightF * 0.58 + duskF * 0.22;
    const lotusPulse = 0.90 + 0.10 * Math.sin(elapsed * 2.1);
    snowLotusPetalMat.emissiveIntensity = (0.20 + nightF * 0.42 + duskF * 0.14 + (fxState.bellflowerStarSea ? 0.55 : 0)) * lotusPulse;
    snowLotusCoreMat.emissiveIntensity = (0.38 + nightF * 0.58 + (fxState.bellflowerStarSea ? 0.72 : 0)) * lotusPulse;
    for (let i = 0; i < bellflowerClusters.length; i++) {
      const bf = bellflowerClusters[i];
      if (fxState.waveActive) {
        const d = Math.hypot(bf.x - fxState.waveOriginX, bf.z - fxState.waveOriginZ);
        const frontDist = Math.abs(d - fxState.waveTime * 7.2);
        if (frontDist < 1.35) {
          bf.glowBoost = Math.max(bf.glowBoost, (1.0 - frontDist / 1.35) * 2.15);
          bf.swayImpulse = Math.max(bf.swayImpulse, (1.0 - frontDist / 1.35) * 0.26);
        }
      }
      bf.glowBoost = Math.max(0, bf.glowBoost - dt * 0.55);
      bf.swayImpulse = Math.max(0, bf.swayImpulse - dt * 0.42);

      const shimmer = 0.88 + 0.12 * Math.sin(elapsed * 2.6 + bf.phase);
      const totalEmissive = (baseBellGlow + bf.glowBoost) * shimmer;
      bf.bellMat.emissiveIntensity = totalEmissive;

      // Halo glows brightly when star-sea is awakened or at night
      const haloOp = Math.min(0.82, (fxState.bellflowerStarSea ? 0.28 : 0.06) + nightF * 0.16 + bf.glowBoost * 0.34);
      bf.haloMat.opacity = haloOp * shimmer;
      const hSc = 1.05 + bf.glowBoost * 0.38;
      bf.halo.scale.set(hSc, hSc, 1);

      // Gentle breeze + resonance bobbing sway + harmonic flower-stem chime tremble!
      const swayAmt = 0.025 + windS * 0.035 + bf.swayImpulse;
      bf.stemPivot.rotation.z = Math.sin(elapsed * (1.8 + bf.swayImpulse * 6.0) + bf.phase) * swayAmt;
      bf.stemPivot.rotation.x = Math.cos(elapsed * 1.4 + bf.phase) * swayAmt * 0.65;
      if (bf.swayImpulse > 0.01) {
        for (let s = 0; s < bf.subStems.length; s++) {
          bf.subStems[s].rotation.z = Math.sin(elapsed * 10.5 + s * 1.9 + bf.phase) * bf.swayImpulse * 0.9;
        }
      }
    }

    // Update 72 healing frost-firefly spores floating upward to the glass dome
    for (let i = 0; i < frostSpores.length; i++) {
      const sp = frostSpores[i];
      if (!sp.active) continue;
      if (sp.delay > 0) {
        sp.delay -= dt;
        continue;
      }
      sp.sp.visible = true;
      sp.age += dt;
      const t = sp.age / sp.maxAge;
      if (t >= 1.0) {
        // If Star-Sea mode is awakened, gently recycle 1/3 of spores as subtle ambient conservatory fireflies!
        if (fxState.bellflowerStarSea && i % 3 === 0) {
          sp.age = 0;
          sp.delay = rng() * 2.5;
          sp.sp.position.set(sp.homeX, sp.homeY, sp.homeZ);
        } else {
          sp.active = false;
          sp.sp.visible = false;
          sp.mat.opacity = 0;
        }
        continue;
      }
      const nx = sp.homeX + Math.sin(elapsed * 1.3 + sp.phase + sp.age * 1.1) * sp.swirlRad;
      const ny = sp.homeY + sp.age * sp.riseSpd;
      const nz = sp.homeZ + Math.cos(elapsed * 1.1 + sp.phase) * (sp.swirlRad * 0.65);
      sp.sp.position.set(nx, Math.min(10.8, ny), nz);
      const envFade = Math.sin(t * Math.PI);
      const twinkle = 0.72 + 0.28 * Math.sin(elapsed * 5.2 + sp.phase);
      sp.mat.opacity = envFade * twinkle * 0.92;
      const sc = sp.size * (0.75 + 0.45 * envFade);
      sp.sp.scale.set(sc, sc, 1);
    }

    // 6. Innovation ②: Brass Valve Spin, Central Fountain Mist Surge & Floating 3D Arched Rainbow Curtain
    if (Math.abs(fxState.valveSpinVel) > 0.02) {
      fxState.valveAngle += fxState.valveSpinVel * dt;
      fxState.valveSpinVel *= Math.exp(-dt * 2.6);
      valveWheel.rotation.z = fxState.valveAngle;
    }

    const targetRbOp = fxState.rainbowMode === 2 ? 1.0 : fxState.rainbowMode === 1 ? 0.68 : 0.0;
    fxState.rainbowOpacity += (targetRbOp - fxState.rainbowOpacity) * (1 - Math.exp(-dt * 1.9));
    rainbowGroup.visible = fxState.rainbowOpacity > 0.01;
    if (rainbowGroup.visible) {
      rainbowMat.uniforms.uTime.value = elapsed;
      rainbowMat.uniforms.uOpacity.value = fxState.rainbowOpacity;
      rainbowMat.uniforms.uIntensity.value = fxState.rainbowMode === 2 ? 1.28 : 1.02;
      rainbowSecondaryMat.uniforms.uTime.value = elapsed * 0.85;
      rainbowSecondaryMat.uniforms.uOpacity.value = Math.max(0, fxState.rainbowOpacity - 0.15) * (fxState.rainbowMode === 2 ? 1.0 : 0.55);
      rainbowLight.intensity = fxState.rainbowOpacity * (fxState.rainbowMode === 2 ? 3.2 : 1.9);

      for (let i = 0; i < rainbowMotes.length; i++) {
        const m = rainbowMotes[i];
        m.sp.position.x = m.baseX + Math.sin(elapsed * 1.1 + m.phase) * m.amp;
        m.sp.position.y = m.baseY + Math.cos(elapsed * 1.4 + m.phase) * m.amp * 0.8;
        m.mat.opacity = fxState.rainbowOpacity * (0.45 + 0.45 * Math.sin(elapsed * 3.4 + m.phase));
      }
    }

    // Update fountain pool caustics, water veils & 90 billowing mist particles
    poolMat.uniforms.uTime.value = elapsed;
    poolMat.uniforms.uMistBoost.value = fxState.rainbowOpacity;
    fountainLight.intensity = 1.8 + nightF * 1.3 + fxState.rainbowOpacity * 1.4 + 0.22 * Math.sin(elapsed * 4.2);
    for (let i = 0; i < waterVeils.length; i++) {
      waterVeils[i].rotation.y = elapsed * (0.45 + i * 0.12);
    }

    const mistSurge = 1.0 + fxState.rainbowOpacity * 1.35;
    for (let i = 0; i < mistSprites.length; i++) {
      const m = mistSprites[i];
      m.life += dt * m.speed * (0.85 + fxState.rainbowOpacity * 0.65);
      if (m.life >= 1.0) m.life -= 1.0;
      const t = m.life;
      const spread = (0.28 + Math.pow(t, 0.82) * 2.55 * mistSurge) * m.radSpd;
      const mx = Math.cos(m.ang + elapsed * 0.25) * spread;
      const mz = -3.2 + Math.sin(m.ang + elapsed * 0.25) * spread * 0.72;
      const my = 3.22 + t * (2.65 + fxState.rainbowOpacity * 2.15) - Math.pow(t, 2.2) * 0.95;
      m.sp.position.set(mx, my, mz);
      const fade = Math.sin(t * Math.PI);
      m.mat.opacity = fade * (0.22 + fxState.rainbowOpacity * 0.28);
      const sc = m.baseScale * (0.55 + t * 1.45) * (1.0 + fxState.rainbowOpacity * 0.35);
      m.sp.scale.set(sc, sc, 1);
    }

    // 7. Micro-Interaction ③: Florist Workbench Watering Can Pour & Growing Bellflower Bouquet
    fxState.bouquetScale += (fxState.bouquetTargetScale - fxState.bouquetScale) * (1 - Math.exp(-dt * 3.4));
    bouquetGroup.scale.setScalar(fxState.bouquetScale);
    bouquetGroup.rotation.y = Math.sin(elapsed * 0.8) * 0.06;
    bouquetHaloMat.opacity = Math.max(0, (fxState.bouquetScale - 0.3) * 0.55) * (0.85 + 0.15 * Math.sin(elapsed * 3.0));

    if (fxState.wateringTimer > 0) {
      fxState.wateringTimer = Math.max(0, fxState.wateringTimer - dt);
      const p = Math.sin(Math.min(1, fxState.wateringTimer / 2.6) * Math.PI);
      wateringCanPivot.position.y = 1.06 + p * 0.52;
      wateringCanPivot.position.x = 0.76 - p * 0.14;
      wateringCanPivot.rotation.z = p * 0.48;
      dropMat.opacity = p * 0.88;
      for (let d = 0; d < pourDrops.length; d++) {
        const dr = pourDrops[d];
        const ft = (elapsed * 2.1 + dr.phase) % 1.0;
        dr.mesh.visible = p > 0.15;
        dr.mesh.position.set(
          0.10 + ft * 0.025 + Math.sin(ft * 6.0 + d) * 0.018,
          1.70 - ft * 0.28,
          0.02 - ft * 0.04 + Math.cos(ft * 5.0 + d) * 0.015
        );
      }
    } else {
      wateringCanPivot.position.set(0.76, 1.06, 0.06);
      wateringCanPivot.rotation.z = 0;
      dropMat.opacity = 0;
      for (let d = 0; d < pourDrops.length; d++) pourDrops[d].mesh.visible = false;
    }

    // 8. Micro-Interaction ④: Warm Conservatory Pendant Lamp & Left Workbench Lamp
    const warmLv = 0.45 + duskF * 0.55 + nightF * 0.95 + fxState.benchWarmth * 0.85;
    const lampFlicker = 0.96 + 0.04 * Math.sin(elapsed * 5.8);
    pendantGlobeMat.emissiveIntensity = warmLv * 1.65 * lampFlicker;
    pendantHaloMat.opacity = Math.min(0.92, warmLv * 0.48);
    pendantLight.intensity = warmLv * 2.55 * lampFlicker;
    const pScale = 2.5 + fxState.benchWarmth * 1.1;
    pendantHalo.scale.set(pScale, pScale, 1);

    const leftLv = 0.42 + duskF * 0.45 + nightF * 0.85;
    leftGlobeMat.emissiveIntensity = leftLv * 1.45;
    leftLampLight.intensity = leftLv * 1.95;

    // 9. Hanging Ivy Gentle Breeze Sway
    for (let i = 0; i < hangingIvies.length; i++) {
      const iv = hangingIvies[i];
      const amp = 0.03 + windS * 0.065;
      iv.pivot.rotation.z = Math.sin(elapsed * iv.speed + iv.phase) * amp;
      iv.pivot.rotation.x = Math.cos(elapsed * iv.speed * 0.7 + iv.phase) * amp * 0.55;
    }

    // 10. Micro-Interaction ⑤: Rose Arbor Glass Wind Chime Physics & Falling Petals
    const windNudge = Math.sin(elapsed * 2.3) * (0.04 + windS * 0.14);
    fxState.chimeVel += (-12.5 * (fxState.chimeAngle - windNudge) - 1.6 * fxState.chimeVel) * dt;
    fxState.chimeAngle += fxState.chimeVel * dt;
    windChimePivot.rotation.z = fxState.chimeAngle;
    windChimePivot.rotation.x = Math.cos(elapsed * 1.9) * (0.03 + Math.abs(fxState.chimeAngle) * 0.35);
    for (let c = 0; c < chimeTubes.length; c++) {
      chimeTubes[c].rotation.z = Math.sin(elapsed * 6.5 + c * 1.2) * (0.03 + Math.abs(fxState.chimeAngle) * 0.32);
    }

    for (let p = 0; p < rosePetals.length; p++) {
      const pt = rosePetals[p];
      if (!pt.active) continue;
      pt.x += (pt.vx + Math.sin(elapsed * 2.2 + pt.phase) * 0.45) * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      pt.mesh.position.set(pt.x, pt.y, pt.z);
      pt.mesh.rotation.set(elapsed * 1.8 + pt.phase, elapsed * 2.4 + pt.phase, Math.sin(elapsed * 2.0 + pt.phase));
      if (pt.y <= 0.06) {
        pt.active = false;
        pt.mesh.visible = false;
      }
    }

    // 11. Hygrometer needle reactivity & 48 Ambient Sunbeam Dew-Dust Motes
    const humidityLevel = Math.min(1.0, 0.35 + effectiveGlassRain * 0.35 + fxState.rainbowOpacity * 0.38);
    gNeedle.rotation.z = -0.75 + humidityLevel * 1.45 + Math.sin(elapsed * 0.9) * 0.03;

    const dustAlphaBase = 0.16 + sunF * 0.16 + duskF * 0.14 + nightF * 0.12 + fxState.rainbowOpacity * 0.12;
    for (let i = 0; i < dustMotes.length; i++) {
      const dm = dustMotes[i];
      dm.sp.position.x = dm.bx + Math.sin(elapsed * dm.spd + dm.phase) * 0.55;
      dm.sp.position.y = dm.by + Math.cos(elapsed * (dm.spd * 0.7) + dm.phase) * 0.38;
      dm.mat.opacity = dustAlphaBase * (0.55 + 0.45 * Math.sin(elapsed * 2.4 + dm.phase));
    }
  }

  function dispose() {
    for (let i = 0; i < pendingTimers.length; i++) {
      try { clearTimeout(pendingTimers[i]); } catch (_) {}
    }
    pendingTimers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["flowerhouse"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["flowerhouse"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/flowerhouse/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 北极铃兰温室花坊（flowerhouse）— R1 / R7 远景精修层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 export function enhanceFar(THREE, ctx, built)
 * - 全部自建几何/材质/贴图归 H.createTracker() 托管；对 built.group 的可见性调整在 dispose() 100% 复原
 * - 零每帧 GC；无 DOM（Node）环境下安全回退零报错
 *
 * 视觉构成：
 * 1. 无损可逆隐藏基底 6 棵低模夏日外景树占位与翠绿草坪圆盘，释放窗外雪白冬林视野（dispose 100% 复原）；
 * 2. 挂载高清手绘全景弧幕 assets/world3d/backdrops/flowerhouse_far.webp（fallbackType: 'garden'），
 *    全弧严格位于玻璃温室幕墙外侧（z <= -14.4 < -11.5）绝不穿墙，Y 轴精准对齐铁艺幕墙与穹顶，
 *    使 hero 与 far 四机位皆可清晰通透观赏窗外雪白冬林与玻璃花亭远景；
 * 3. 铺设窗外覆雪冬原基座、两翼远景覆雪雪松剪影（留空中央 x∈[-11,11] 主画幅）、多层漂移银雾飘带、
 *    玻璃穹顶外漫射冷白晨光、窗外飘雪微粒与穹顶体积光尘（H.createSunbeamDustMotes）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 程序化窗外冬林银雾水平飘带贴图（四边羽化零硬边，Node 无 DOM 安全返回 null） */
function createWinterMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const blobs = [
    [0.20, 0.56, 0.20, 0.34, 0.36],
    [0.40, 0.48, 0.27, 0.42, 0.52],
    [0.60, 0.52, 0.26, 0.40, 0.48],
    [0.80, 0.56, 0.20, 0.34, 0.34],
  ];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, rx, ry, alpha] = blobs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(240, 249, 255, ${alpha})`);
    grad.addColorStop(0.55, `rgba(206, 234, 254, ${(alpha * 0.46).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(206, 234, 254, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 窗外覆雪冬原微纹理（冰白雪地柔和阴影起伏） */
function createSnowGroundTexture(THREE, tracker) {
  const sz = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, sz);
  grad.addColorStop(0, '#cfe3f5');
  grad.addColorStop(0.5, '#e7f2fc');
  grad.addColorStop(1, '#f4f9ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  const rng = makeRng(60519);
  for (let i = 0; i < 42; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const pr = 16 + rng() * 38;
    const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
    const cool = i % 2 === 0;
    g.addColorStop(0, cool ? 'rgba(186,216,245,0.22)' : 'rgba(255,255,255,0.34)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建窗外远景覆雪雪松（多层霜雪针叶轮盘 + 深松皮树干 + H.createLayeredFoliageCluster snowPine 冠层）
 */
function buildWinterCedar(THREE, tracker, H, { scale = 1.0, seed = 1, mats }) {
  const cg = new THREE.Group();

  const trunk = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.14 * scale, 0.28 * scale, 4.8 * scale, 7)),
    mats.trunk
  );
  trunk.position.y = 2.4 * scale;
  cg.add(trunk);

  // 4 层渐缩深青雪松轮冠 + 顶沿蓬松积雪覆帽（远景轮廓立体柔和，无生硬单一圆锥感）
  const tiers = [
    { y: 3.1, r: 2.15, h: 2.25 },
    { y: 4.8, r: 1.72, h: 2.1 },
    { y: 6.35, r: 1.28, h: 1.9 },
    { y: 7.7, r: 0.78, h: 1.55 },
  ];
  for (let i = 0; i < tiers.length; i++) {
    const tr = tiers[i];
    const pineCone = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(tr.r * scale, tr.h * scale, 9)),
      mats.pineNeedle
    );
    pineCone.position.y = tr.y * scale;
    pineCone.rotation.y = (seed + i) * 0.52;

    const snowCap = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(tr.r * 0.86 * scale, tr.h * 0.48 * scale, 9)),
      mats.snowCap
    );
    snowCap.position.y = (tr.y + tr.h * 0.28) * scale;
    snowCap.rotation.y = (seed + i) * 0.52 + 0.2;
    cg.add(pineCone, snowCap);
  }

  // 外覆柔和 painterly snowPine 叶簇软化剪影边缘
  const crown = H.createLayeredFoliageCluster(tracker, {
    variant: 'canopy',
    style: 'snowPine',
    width: 3.4 * scale,
    height: 4.2 * scale,
    depth: 2.6 * scale,
    layers: 6,
    color: 0xe6f2fc,
    swayAmp: 0.028,
    withShadow: false,
    seed,
  });
  crown.position.set(0, 4.9 * scale, 0.25 * scale);
  cg.add(crown);

  return { group: cg, crown };
}

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -10.5, maxX: 10.5 };

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'flowerhouse_layer_far';

  const restorers = [];
  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      obj.visible = prevVisible;
    });
  }

  // ===========================================================================
  // 1. 可逆隐藏基底中遮挡/破坏冬林氛围的 6 棵夏日占位外景树与深绿草坪圆盘
  //    保留 58m 天穹球幕（供高仰角/边缘无缝衔接天际）与全部温室玻璃穹顶/雨丝着色器
  // ===========================================================================
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (!ch) continue;

      // 基底 6 棵外景夏日树（H.createStylizedTree 根 Group，位于 y = -0.3, z ∈ [-15.8, -14.6]）
      if (
        ch.isGroup &&
        ch.position &&
        ch.position.z <= -14.0 &&
        ch.position.z >= -17.0 &&
        Math.abs(ch.position.y - (-0.3)) < 0.2
      ) {
        hideTemporarily(ch);
        continue;
      }

      // 基底深绿夏日外草坪圆盘（CircleGeometry radius=54，位于 y = -0.06, z = -4.0）
      if (
        ch.isMesh &&
        ch.geometry &&
        ch.geometry.type === 'CircleGeometry' &&
        ch.geometry.parameters &&
        (ch.geometry.parameters.radius || 0) >= 50 &&
        Math.abs(ch.position.y - (-0.06)) < 0.1
      ) {
        hideTemporarily(ch);
      }
    }
  }

  // ===========================================================================
  // 2. 高清手绘远景全景弧幕（assets/world3d/backdrops/flowerhouse_far.webp）
  //    几何校核：width=96, curveRadius=96 => thetaMax = 0.50 rad =>
  //    弧端前凸 deltaZ = (1 - cos(0.50)) * 96 = 11.75m；中心置 z = -26.2 =>
  //    最前弧端 z = -14.45 < 温室后幕墙 z = -11.5（余量 2.95m 零穿墙！）
  //    高度校核：height=25, center y=9.4 => y∈[-3.1, 21.9]，
  //    在 hero 视角（z=-26.2 对应视野 y∈[1.0, 11.5]）与 far 仰拍（y∈[1.5, 22]）下，
  //    窗外雪白冬林、远景玻璃圆亭与铁艺玻璃穹顶完整呈现，彻底不被矮墙截断！
  // ===========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/flowerhouse_far.webp',
    fallbackType: 'garden',
    width: 96,
    height: 25,
    curveRadius: 96,
    fog: false,
    opacity: 0.99,
    tint: 0xf7fbff,
    edgeFade: true,
    emissiveIntensity: 0.68,
    parallax: 0.14,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdrop.position.set(0, 9.4, -26.2);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = 1;
  }
  group.add(backdrop);

  // ===========================================================================
  // 3. 窗外覆雪冬原基座与两翼远景雪松林剪影（严格留空中央 x∈[-11, 11] 冬林玻璃亭主画幅）
  // ===========================================================================
  const snowGroundTex = createSnowGroundTexture(THREE, tracker);
  const snowApronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f2fc,
    map: snowGroundTex,
    roughness: 0.86,
    metalness: 0.04,
  }));
  const snowApron = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(108, 36)),
    snowApronMat
  );
  snowApron.rotation.x = -Math.PI * 0.5;
  snowApron.position.set(0, -0.05, -29.8);
  group.add(snowApron);

  // 两翼覆雪雪松材质（冷青松针 + 莹白积雪帽，严守冬日雪瓷配色）
  const cedarMats = {
    trunk: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b4958,
      roughness: 0.9,
      metalness: 0.04,
    })),
    pineNeedle: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2b5064,
      emissive: new THREE.Color(0x163147),
      emissiveIntensity: 0.18,
      roughness: 0.84,
      flatShading: true,
    })),
    snowCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f8ff,
      emissive: new THREE.Color(0xbce0ff),
      emissiveIntensity: 0.14,
      roughness: 0.62,
      flatShading: true,
    })),
  };

  // 8 棵分层次覆雪雪松位于左右玻璃幕墙外侧，构成优雅的左右视差林带
  const cedarSpecs = [
    { x: -24.5, z: -15.6, scale: 1.18, seed: 101 },
    { x: -18.4, z: -16.8, scale: 1.28, seed: 102 },
    { x: -12.6, z: -18.2, scale: 1.12, seed: 103 },
    { x: -15.2, z: -20.6, scale: 1.38, seed: 104 },
    { x: 12.8,  z: -18.4, scale: 1.10, seed: 105 },
    { x: 18.6,  z: -16.6, scale: 1.26, seed: 106 },
    { x: 24.4,  z: -15.5, scale: 1.20, seed: 107 },
    { x: 15.6,  z: -20.8, scale: 1.36, seed: 108 },
  ];
  const winterCedars = [];
  for (let i = 0; i < cedarSpecs.length; i++) {
    const cs = cedarSpecs[i];
    const cedar = buildWinterCedar(THREE, tracker, H, {
      scale: cs.scale,
      seed: cs.seed,
      mats: cedarMats,
    });
    cedar.group.position.set(cs.x, -0.15, cs.z);
    group.add(cedar.group);
    winterCedars.push(cedar);
  }

  // ===========================================================================
  // 4. 窗外冬林银雾层 + 玻璃穹顶外漫射冷白晨光
  // ===========================================================================
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistRibbonTex = createWinterMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];

  if (mistRibbonTex) {
    const ribbonSpecs = [
      { x: -16.5, y: 2.6, z: -14.2, w: 28, h: 4.8, baseOp: 0.22, speed: 0.34, phase: 0.4 },
      { x: 0.0,   y: 3.1, z: -15.6, w: 34, h: 5.4, baseOp: 0.20, speed: 0.28, phase: 1.9 },
      { x: 17.0,  y: 2.7, z: -14.5, w: 28, h: 4.8, baseOp: 0.22, speed: 0.32, phase: 3.4 },
      { x: -10.0, y: 6.4, z: -19.8, w: 36, h: 6.2, baseOp: 0.14, speed: -0.22, phase: 4.8 },
      { x: 11.0,  y: 6.8, z: -20.2, w: 36, h: 6.2, baseOp: 0.14, speed: -0.20, phase: 5.9 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistRibbonTex,
        color: 0xe6f4ff,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = 1;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 玻璃穹顶外漫射冷白晨光精灵（斜透玻璃拱顶，塑造清冽通透的冬日温室晨曦光环）
  const domeGlowSprites = [];
  if (glowTex) {
    const glowSpecs = [
      { x: 0.0,   y: 13.6, z: -17.5, sx: 34, sy: 17, baseOp: 0.24, col: 0xe8f6ff, phase: 0.0 },
      { x: -11.5, y: 11.2, z: -15.8, sx: 22, sy: 13, baseOp: 0.18, col: 0xdff2ff, phase: 1.7 },
      { x: 11.5,  y: 11.4, z: -15.8, sx: 22, sy: 13, baseOp: 0.18, col: 0xfff6dc, phase: 3.1 },
    ];
    for (let i = 0; i < glowSpecs.length; i++) {
      const gs = glowSpecs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: gs.col,
        transparent: true,
        opacity: gs.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(gs.x, gs.y, gs.z);
      sp.scale.set(gs.sx, gs.sy, 1);
      sp.renderOrder = 1;
      group.add(sp);
      domeGlowSprites.push({ sprite: sp, mat, spec: gs });
    }
  }

  // ===========================================================================
  // 5. R7 窗外静谧冬林飘雪微粒 + 穿透玻璃穹顶的冷白晨光尘
  // ===========================================================================
  const densityScale = isSoftware ? 0.62 : 1.0;

  // 5a. 窗外玻璃后轻盈飘落的冬雪微粒（z ∈ [-22.5, -13.0]，零每帧 GC）
  const snowCount = Math.round(140 * densityScale);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  const snowRng = makeRng(91247);
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = (snowRng() - 0.5) * 52;
    snowPos[i3 + 1] = 0.6 + snowRng() * 14.5;
    snowPos[i3 + 2] = -13.0 - snowRng() * 9.5;
    snowVel[i3] = -0.18 - snowRng() * 0.24;
    snowVel[i3 + 1] = -0.36 - snowRng() * 0.44;
    snowVel[i3 + 2] = (snowRng() - 0.5) * 0.06;
    snowPhase[i] = snowRng() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0xeef8ff,
    size: 0.36,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.renderOrder = 1;
  group.add(snowPoints);

  // 5b. 穹顶高空与窗外冬林柔和晨光光尘（H.createSunbeamDustMotes）
  const exteriorMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(92 * densityScale),
    width: 44,
    height: 11.5,
    depth: 6.5,
    colors: [0xf0f9ff, 0xbae6fd, 0xfff4cc, 0xdbeafe],
    size: 24,
    opacity: 0.64,
    speed: 0.22,
    seed: 613,
  });
  exteriorMotes.position.set(0, 7.6, -16.8);
  if (exteriorMotes.points) exteriorMotes.points.renderOrder = 1;
  group.add(exteriorMotes);

  const upperDomeMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(78 * densityScale),
    width: 30,
    height: 5.8,
    depth: 5.4,
    colors: [0xf4fbff, 0xfff3c4, 0xbae6fd, 0xe0f2fe],
    size: 22,
    opacity: 0.62,
    speed: 0.25,
    seed: 677,
  });
  upperDomeMotes.position.set(0, 8.2, -5.6);
  if (upperDomeMotes.points) upperDomeMotes.points.renderOrder = 3;
  group.add(upperDomeMotes);

  // ===========================================================================
  // 6. 零 GC 预分配调色板与实时帧更新
  // ===========================================================================
  const colMistDawn = new THREE.Color(0xe6f4ff);
  const colMistDusk = new THREE.Color(0xffd7b8);
  const colMistNight = new THREE.Color(0x5b86c9);

  const colGlowDawn = new THREE.Color(0xeaf7ff);
  const colGlowDusk = new THREE.Color(0xffd5a2);
  const colGlowNight = new THREE.Color(0x7cb8f8);

  const colSnowDawn = new THREE.Color(0xeef8ff);
  const colSnowDusk = new THREE.Color(0xffe6cc);
  const colSnowNight = new THREE.Color(0xbce0ff);

  const colApronDawn = new THREE.Color(0xe6f2fc);
  const colApronDusk = new THREE.Color(0xdcc7c8);
  const colApronNight = new THREE.Color(0x637fa8);

  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor ?? 1.0;
    const dusk = e.duskFactor ?? 0.0;
    const night = e.nightFactor ?? 0.0;
    const fog = e.fogDensity ?? 0.0;
    const wind = e.windStrength ?? 0.25;
    const flash = e.lightningFlash ?? 0.0;

    // 6a. 全景弧幕相机视差与昼夜调色（保持玻璃后清晰通透）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      const targetEm = 0.50 + sun * 0.26 + dusk * 0.18 + night * 0.16 + flash * 0.52;
      backdrop.material.emissiveIntensity = targetEm;
      if (fog > 0.02) {
        tmpCol.copy(colMistDawn);
        if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.55);
        if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.65);
        backdrop.material.color.lerp(tmpCol, Math.min(0.32, fog * 0.32));
      }
    }

    // 6b. 覆雪外景基座随昼夜染光
    tmpCol.copy(colApronDawn);
    if (dusk > 0.01) tmpCol.lerp(colApronDusk, dusk * 0.55);
    if (night > 0.01) tmpCol.lerp(colApronNight, night * 0.72);
    snowApronMat.color.copy(tmpCol);

    // 6c. 两翼覆雪雪松随风轻晃
    for (let i = 0; i < winterCedars.length; i++) {
      winterCedars[i].crown.update(elapsed + i * 0.6, e);
    }

    // 6d. 窗外冬林银雾飘带缓慢流动
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.62);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.70);
    const windBoost = 0.72 + wind * 1.3;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      r.mesh.position.x = sp.x + Math.sin(elapsed * 0.14 * windBoost + sp.phase) * 3.4 + camX * 0.12;
      r.mesh.position.y = sp.y + Math.cos(elapsed * 0.21 + sp.phase) * 0.26;
      r.mat.color.copy(tmpCol);
      r.mat.opacity = Math.min(0.42, sp.baseOp * (0.85 + fog * 1.25 + dusk * 0.18 + night * 0.15) + flash * 0.12);
    }

    // 6e. 玻璃穹顶外漫射冷白晨光呼吸
    tmpCol.copy(colGlowDawn);
    if (dusk > 0.01) tmpCol.lerp(colGlowDusk, dusk * 0.68);
    if (night > 0.01) tmpCol.lerp(colGlowNight, night * 0.72);
    for (let i = 0; i < domeGlowSprites.length; i++) {
      const dg = domeGlowSprites[i];
      const breathe = 0.90 + 0.10 * Math.sin(elapsed * 0.85 + dg.spec.phase);
      dg.mat.color.copy(tmpCol);
      dg.mat.opacity = Math.min(
        0.48,
        dg.spec.baseOp * (0.72 + sun * 0.42 + dusk * 0.25 + night * 0.22) * breathe + flash * 0.22
      );
      dg.sprite.position.x = dg.spec.x + camX * 0.16;
    }

    // 6f. 窗外飘雪微粒循环（零 GC）
    tmpCol.copy(colSnowDawn);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.5);
    if (night > 0.01) tmpCol.lerp(colSnowNight, night * 0.55);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.84, 0.46 + sun * 0.14 + dusk * 0.10 + night * 0.18 + fog * 0.16);

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.3;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.24) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.6 + ph) * 0.07) * safeDt;
      if (y < 0.4) y = 15.2;
      if (x < -26.0) x = 26.0;
      else if (x > 26.0) x = -26.0;
      if (z < -22.6) z = -13.0;
      else if (z > -12.9) z = -22.5;
      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 6g. 窗外与穹顶体积光尘更新
    exteriorMotes.update(safeDt, elapsed, e);
    upperDomeMotes.update(safeDt, elapsed, e);
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try {
        restorers[i]();
      } catch (_) {}
    }
    restorers.length = 0;
    winterCedars.length = 0;
    mistRibbons.length = 0;
    domeGlowSprites.length = 0;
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
 * js/world3d/layers/flowerhouse/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 北极铃兰温室花坊（flowerhouse）— R2 / R3 / R4 / R6 近景框景与中景建筑精修层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 export function enhanceNear(THREE, ctx, built)
 * - 严格保留中央通道与 hero/near/props/far 四机位主体视野；严禁新增 PointLight（0 盏）
 * - 严守冬日雪瓷配色：所有枝叶花卉仅用 ivy / frostBloom / wisteria / snowPine，零亮粉/零 rose
 * - 可逆隐藏基底 4 座花架与右侧玻璃门上低模占位球块，原位替换为高精分层枝叶（dispose 100% 复原）
 */

function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'flowerhouse_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16,
    maxX: 16,
    minZ: -2.5,
    maxZ: 2.8,
  };
  // 严格置于 walkBounds.maxZ + 0.5 之外，贴近铺装前缘并完整留空中央视野
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 1.56, 4.36);

  const restorers = [];
  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      obj.visible = prevVisible;
    });
  }

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x121d2d } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // 安全改写散落花瓣实例色为纯冬日雪瓷冷白/冰蓝色系（杜绝任何粉色瓣）
  const coolPetalPalette = [0xf8fdff, 0xeaf6ff, 0xdbeafe, 0xf1f5fb, 0xe0f2fe];
  const tmpColor = new THREE.Color();
  function recolorSnowPetals(cluster, seedOffset = 0) {
    if (!cluster || !cluster.mesh || !cluster.mesh.isInstancedMesh) return;
    const inst = cluster.mesh;
    const cnt = inst.count || 0;
    for (let i = 0; i < cnt; i++) {
      tmpColor.setHex(coolPetalPalette[(i + seedOffset) % coolPetalPalette.length]);
      inst.setColorAt(i, tmpColor);
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }

  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;

  // ===========================================================================
  // 共享 PBR 雪瓷铁艺、灰石浮雕、抛光大理石与皇家蓝彩璃材质（全归 tracker 托管）
  // ===========================================================================
  const mats = {
    snowIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f8fd,
      roughness: 0.30,
      metalness: 0.28,
    })),
    snowIronTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6eff8,
      roughness: 0.36,
      metalness: 0.24,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6d08e,
      roughness: 0.24,
      metalness: 0.88,
    })),
    royalGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1658eb,
      emissive: new THREE.Color(0x2563eb),
      emissiveIntensity: 0.38,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
    })),
    iceGlassPane: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.14,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    })),
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf3fa,
      bumpMap: cloneRepeatMap(ashlarBump, 4, 1),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(ashlarRough, 4, 1),
      roughness: 0.62,
      metalness: 0.05,
    })),
    ashlarWide: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe7eff8,
      bumpMap: cloneRepeatMap(ashlarBump, 10, 1.2),
      bumpScale: 0.036,
      roughnessMap: cloneRepeatMap(ashlarRough, 10, 1.2),
      roughness: 0.66,
      metalness: 0.05,
    })),
    marbleCoping: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7fbff,
      bumpMap: cloneRepeatMap(marbleBump, 4, 1),
      bumpScale: 0.020,
      roughnessMap: cloneRepeatMap(marbleRough, 4, 1),
      roughness: 0.28,
      metalness: 0.07,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe9f4,
      bumpMap: marbleBump,
      bumpScale: 0.024,
      roughnessMap: marbleRough,
      roughness: 0.36,
      metalness: 0.06,
    })),
    frostBell: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4fbff,
      emissive: new THREE.Color(0x9be2ff),
      emissiveIntensity: 0.55,
      roughness: 0.14,
      clearcoat: 1.0,
    })),
  };

  const swayingFoliage = [];
  const swayingFabrics = [];
  const puddleMirrors = [];
  const scatterClusters = [];

  // ===========================================================================
  // 0. 可逆隐藏基底 4 座花架与右侧玻璃门上的低模球块占位（保留铁艺支架、风铃与门扇本体）
  //    原位以高精多面片 ivy / frostBloom / wisteria 分层枝叶替代，dispose() 100% 复原
  // ===========================================================================
  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.traverse((obj) => {
      if (!obj || !obj.isInstancedMesh || !obj.geometry || !obj.parent) return;
      const gType = obj.geometry.type;
      const pPos = obj.parent.position;
      if (!pPos) return;

      // 4 座花架位于 z ∈ [-3.6, -3.2], x ∈ {-12.2, -5.1, 4.8, 12.2}
      const onArbor =
        Math.abs(pPos.z - (-3.4)) < 0.35 &&
        (Math.abs(Math.abs(pPos.x) - 12.2) < 0.3 ||
          Math.abs(pPos.x - (-5.1)) < 0.3 ||
          Math.abs(pPos.x - 4.8) < 0.3);

      // 右侧玻璃门位于 x ≈ 16.4, z ≈ 0.6
      const onRightDoor = Math.abs(pPos.x - 16.4) < 0.35 && Math.abs(pPos.z - 0.6) < 0.35;

      if (
        (onArbor || onRightDoor) &&
        (gType === 'IcosahedronGeometry' ||
          gType === 'DodecahedronGeometry' ||
          gType === 'SphereGeometry')
      ) {
        hideTemporarily(obj);
      }
    });
  }

  // 在 4 座铁艺花架拱顶与立柱上精装冷翠常春藤 + 莹白北极铃兰花蔓 + 淡冰紫藤（零亮粉！）
  const arborPosSpecs = [
    { x: -12.2, z: -3.5, rotY: 0.18, seed: 31 },
    { x: -5.1,  z: -3.4, rotY: 0.08, seed: 47 },
    { x: 4.8,   z: -3.3, rotY: -0.06, seed: 63 },
    { x: 12.2,  z: -3.5, rotY: -0.18, seed: 79 },
  ];
  const arborBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.032, -0.025),
    new THREE.Vector2(0.056, -0.085),
    new THREE.Vector2(0.068, -0.125),
    new THREE.Vector2(0.055, -0.118),
  ], 8));

  for (let i = 0; i < arborPosSpecs.length; i++) {
    const ap = arborPosSpecs[i];
    const ag = new THREE.Group();
    ag.position.set(ap.x, 0, ap.z);
    ag.rotation.y = ap.rotY;

    // 拱肩左右冷翠常春藤垂蔓
    [-1, 1].forEach((side) => {
      const sideIvy = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'ivy',
        width: 0.95,
        height: 2.45,
        depth: 0.56,
        layers: 5,
        color: 0xdff4ea,
        swayAmp: 0.036,
        withShadow: false,
        seed: ap.seed + (side > 0 ? 5 : 1),
      });
      sideIvy.position.set(side * 1.12, 4.05, 0.05);
      ag.add(sideIvy);
      swayingFoliage.push({ handle: sideIvy, phase: i * 1.1 + side * 0.5, scale: 0.72 });

      // 拱肩上方莹白北极铃兰霜花簇
      const shoulderBloom = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: 'frostBloom',
        width: 1.05,
        height: 0.85,
        depth: 0.72,
        layers: 5,
        color: 0xeef8ff,
        swayAmp: 0.022,
        withShadow: false,
        seed: ap.seed + (side > 0 ? 13 : 9),
      });
      shoulderBloom.position.set(side * 0.88, 3.82, 0.06);
      ag.add(shoulderBloom);
      swayingFoliage.push({ handle: shoulderBloom, phase: i * 0.9 + side, scale: 0.55 });
    });

    // 拱顶中央冷白花冠 + 淡冰紫藤垂穗（避让 x=4.8 拱顶风铃中心下方）
    const crownBloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: 1.55,
      height: 0.92,
      depth: 0.74,
      layers: 6,
      color: 0xf4fbff,
      swayAmp: 0.022,
      withShadow: false,
      seed: ap.seed + 21,
    });
    crownBloom.position.set(0, 4.55, 0.02);
    ag.add(crownBloom);
    swayingFoliage.push({ handle: crownBloom, phase: i * 1.4, scale: 0.6 });

    const crownWisteria = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'wisteria',
      width: 1.35,
      height: ap.x === 4.8 ? 0.85 : 1.35,
      depth: 0.45,
      layers: 4,
      color: 0xe6f2ff,
      swayAmp: 0.032,
      withShadow: false,
      seed: ap.seed + 29,
    });
    crownWisteria.position.set(0, 4.78, -0.18);
    ag.add(crownWisteria);
    swayingFoliage.push({ handle: crownWisteria, phase: i * 1.7 + 0.4, scale: 0.78 });

    // 6 枚微光冰白铃兰小花铃点缀拱肩
    for (let b = 0; b < 6; b++) {
      const ang = Math.PI * (0.14 + (b / 5) * 0.72);
      const bell = new THREE.Mesh(arborBellGeo, mats.frostBell);
      bell.position.set(Math.cos(ang) * 1.18, 3.6 + Math.sin(ang) * 1.18, 0.24);
      ag.add(bell);
    }

    group.add(ag);
  }

  // 右侧纪念林玻璃拱门：以高精冷翠常春藤 + 雪白霜花替代低模球块
  {
    const rdGroup = new THREE.Group();
    rdGroup.position.set(16.4, 0, 0.6);
    rdGroup.rotation.y = -Math.PI * 0.44;

    const rdTopBloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: 2.35,
      height: 1.15,
      depth: 0.68,
      layers: 6,
      color: 0xeef8ff,
      swayAmp: 0.022,
      withShadow: false,
      seed: 191,
    });
    rdTopBloom.position.set(0, 5.25, 0.14);
    rdGroup.add(rdTopBloom);
    swayingFoliage.push({ handle: rdTopBloom, phase: 2.2, scale: 0.55 });

    [-1, 1].forEach((side) => {
      const rdVine = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'ivy',
        width: 0.85,
        height: 3.15,
        depth: 0.46,
        layers: 5,
        color: 0xdff4ea,
        swayAmp: 0.032,
        withShadow: false,
        seed: side > 0 ? 197 : 193,
      });
      rdVine.position.set(side * 1.62, 4.35, 0.16);
      rdGroup.add(rdVine);
      swayingFoliage.push({ handle: rdVine, phase: side > 0 ? 3.1 : 1.3, scale: 0.68 });
    });

    group.add(rdGroup);
  }

  // ===========================================================================
  // 1. R2 电影级前景框景（z = frontArchZ = 4.36 > walkBounds.maxZ + 0.5）
  //    3 跨雪白铁艺玻璃尖拱框 + 淡金卷花节点 + 皇家蓝彩璃菱饰 + 左右垂蔓常春藤/铃兰花蔓
  //    中央净跨宽 11.4m（内缘 ±5.70m），100% 留空中央通道与 hero/near/props/far 四机位！
  // ===========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'flowerhouse_near_foreground_frame';
  group.add(fgGroup);

  const fgBaySpecs = [
    { x: -12.28, width: 11.4 },
    { x: 0.0,    width: 11.4 },
    { x: 12.28,  width: 11.4 },
  ];
  for (let i = 0; i < fgBaySpecs.length; i++) {
    const spec = fgBaySpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 8.45,
      frameWidth: 0.44,
      depth: 0.36,
      springRatio: 0.62,
      color: 0xf4f8fd,
      accentColor: 0xe6d08e,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 前景双联雪白铁艺柱节点：雕花柱座、皇家蓝菱形彩璃镶嵌、淡金卷草花结与上檐玻璃收边
  const fgPierXs = [-18.42, -6.14, 6.14, 18.42];
  const pierShaftGeo = tracker.geo(new THREE.BoxGeometry(0.16, 5.2, 0.52));
  const pierBaseGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.24, 0.64));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.22, 0.64));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(1.22, 0.065, 0.68));
  const jewelGeo = tracker.geo(new THREE.OctahedronGeometry(0.17, 0));
  const scrollCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.32, 0.24, 0),
    new THREE.Vector3(-0.56, 0.62, 0),
    new THREE.Vector3(-0.28, 0.88, 0),
    new THREE.Vector3(-0.08, 0.72, 0),
  ]);
  const scrollCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.32, 0.24, 0),
    new THREE.Vector3(0.56, 0.62, 0),
    new THREE.Vector3(0.28, 0.88, 0),
    new THREE.Vector3(0.08, 0.72, 0),
  ]);
  const fgScrollGeoL = tracker.geo(new THREE.TubeGeometry(scrollCurveL, 14, 0.026, 7, false));
  const fgScrollGeoR = tracker.geo(new THREE.TubeGeometry(scrollCurveR, 14, 0.026, 7, false));
  const bossGeo = tracker.geo(new THREE.SphereGeometry(0.055, 8, 8));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const shaft = new THREE.Mesh(pierShaftGeo, mats.snowIron);
    shaft.position.set(px, 2.6, frontArchZ);
    const base = new THREE.Mesh(pierBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(pierCapGeo, mats.snowIronTrim);
    cap.position.set(px, 5.26, frontArchZ);
    const goldBand = new THREE.Mesh(pierGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 5.40, frontArchZ);

    // 柱身皇家蓝宝石彩璃菱饰（呼应 flowerhouse_far.webp 与全站雪瓷皇家蓝视觉）
    const jewelMid = new THREE.Mesh(jewelGeo, mats.royalGlass);
    jewelMid.position.set(px, 3.35, frontArchZ + 0.26);
    jewelMid.scale.set(0.68, 1.55, 0.35);
    const jewelTop = new THREE.Mesh(jewelGeo, mats.royalGlass);
    jewelTop.position.set(px, 7.25, frontArchZ + 0.24);
    jewelTop.scale.set(0.82, 1.45, 0.38);

    // 柱头左右铁艺卷草撑架 + 淡金花结
    const scL = new THREE.Mesh(fgScrollGeoL, mats.snowIron);
    scL.position.set(px - 0.38, 5.36, frontArchZ);
    const scR = new THREE.Mesh(fgScrollGeoR, mats.snowIron);
    scR.position.set(px + 0.38, 5.36, frontArchZ);
    const bossL = new THREE.Mesh(bossGeo, mats.champagneGold);
    bossL.position.set(px - 0.66, 6.08, frontArchZ + 0.03);
    const bossR = new THREE.Mesh(bossGeo, mats.champagneGold);
    bossR.position.set(px + 0.66, 6.08, frontArchZ + 0.03);

    fgGroup.add(shaft, base, cap, goldBand, jewelMid, jewelTop, scL, scR, bossL, bossR);
  }

  // 前景檐口细雪白铁艺横梁与淡金细饰条（衔接穹顶前缘，绝不形成厚重石墙压顶）
  const fgHeaderBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.4, 0.24, 0.44)), mats.snowIron);
  fgHeaderBeam.position.set(0, 8.48, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.5, 0.055, 0.48)), mats.champagneGold);
  fgGoldLine.position.set(0, 8.34, frontArchZ);
  fgGroup.add(fgHeaderBeam, fgGoldLine);

  // R2 前景左右上沿垂落常春藤与冷白北极铃兰花蔓（留空中央 x∈[-4.55, 4.55] 视野）
  const fgVineConfigs = [
    // hero 视野左上角与右上角电影框景垂蔓
    { x: -5.55, y: 6.72, z: frontArchZ - 0.34, style: 'ivy',        w: 1.55, h: 2.35, color: 0xdff5ea, seed: 301, phase: 0.4 },
    { x: -4.92, y: 7.12, z: frontArchZ - 0.42, style: 'frostBloom', w: 1.18, h: 1.65, color: 0xf4fbff, seed: 307, phase: 1.1 },
    { x:  5.55, y: 6.72, z: frontArchZ - 0.34, style: 'ivy',        w: 1.55, h: 2.35, color: 0xdff5ea, seed: 311, phase: 1.8 },
    { x:  4.92, y: 7.12, z: frontArchZ - 0.42, style: 'frostBloom', w: 1.18, h: 1.65, color: 0xf4fbff, seed: 317, phase: 2.5 },
    // 两侧拱柱顶部轻柔垂落淡冰紫藤（极浅雪白淡冰色调）
    { x: -6.68, y: 6.85, z: frontArchZ - 0.34, style: 'wisteria',   w: 1.35, h: 2.15, color: 0xeaf2ff, seed: 323, phase: 3.1 },
    { x:  6.68, y: 6.85, z: frontArchZ - 0.34, style: 'wisteria',   w: 1.35, h: 2.15, color: 0xeaf2ff, seed: 331, phase: 3.9 },
    // 东西翼拱跨外缘垂蔓（漫游至左右通道时亦享前景移轴层次）
    { x: -17.55, y: 6.80, z: frontArchZ - 0.34, style: 'ivy',       w: 1.65, h: 2.45, color: 0xdff5ea, seed: 337, phase: 4.5 },
    { x: -12.28, y: 8.15, z: frontArchZ - 0.32, style: 'frostBloom',w: 1.45, h: 1.35, color: 0xf4fbff, seed: 347, phase: 5.1 },
    { x:  17.55, y: 6.80, z: frontArchZ - 0.34, style: 'ivy',       w: 1.65, h: 2.45, color: 0xdff5ea, seed: 353, phase: 5.7 },
    { x:  12.28, y: 8.15, z: frontArchZ - 0.32, style: 'frostBloom',w: 1.45, h: 1.35, color: 0xf4fbff, seed: 359, phase: 6.2 },
  ];
  for (let i = 0; i < fgVineConfigs.length; i++) {
    const vc = fgVineConfigs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vc.style,
      width: vc.w,
      height: vc.h,
      depth: 0.44,
      layers: isSoftware ? 4 : 5,
      color: vc.color,
      swayAmp: 0.032,
      withShadow: false,
      seed: vc.seed,
    });
    vine.position.set(vc.x, vc.y, vc.z);
    fgGroup.add(vine);
    swayingFoliage.push({ handle: vine, phase: vc.phase, scale: 0.78 });
  }

  // R6 拱廊轻透冰白花纹遮阳纱帘（H.createDrapedFabricBanner style: 'curtain'，束腰贴柱零遮挡）
  const curtainConfigs = [
    { x: -17.80, w: 0.86, side: -1, phase: 0.5 },
    { x: -6.72,  w: 0.86, side: 1,  phase: 1.4 },
    { x: -5.54,  w: 0.84, side: -1, phase: 2.3 },
    { x:  5.54,  w: 0.84, side: 1,  phase: 3.2 },
    { x:  6.72,  w: 0.86, side: -1, phase: 4.1 },
    { x:  17.80, w: 0.86, side: 1,  phase: 5.0 },
  ];
  const curtainTieGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 16));
  const curtainZ = frontArchZ - 0.38; // z = 3.98，紧贴前景铁艺柱内缘
  for (let i = 0; i < curtainConfigs.length; i++) {
    const cc = curtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 5.05,
      primaryColor: '#edf5fe',
      accentColor: '#dfc88c',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.11,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    // 调轻透遮阳薄纱质感，让光线柔和透出
    if (curtain.clothMesh && curtain.clothMesh.material) {
      curtain.clothMesh.material.transparent = true;
      curtain.clothMesh.material.opacity = 0.78;
      curtain.clothMesh.material.roughness = 0.72;
      curtain.clothMesh.material.needsUpdate = true;
    }
    curtain.position.set(cc.x, 2.82, curtainZ);
    fgGroup.add(curtain);
    swayingFabrics.push({ handle: curtain, phase: cc.phase, draftScale: 0.65 });

    const tie = new THREE.Mesh(curtainTieGeo, mats.champagneGold);
    tie.rotation.x = Math.PI * 0.5;
    tie.scale.set(1.15, 0.55, 1.0);
    tie.position.set(cc.x, 2.22, curtainZ + 0.03);
    fgGroup.add(tie);
  }

  // ===========================================================================
  // 2. R3 中景铁艺玻璃温室解积木化 + PBR ashlar / marble 雕花石砌花圃矮墙
  // ===========================================================================
  const midArchGroup = new THREE.Group();
  midArchGroup.name = 'flowerhouse_near_midground_architecture';
  group.add(midArchGroup);

  // 2a. 后玻璃幕墙 8 跨雪白斜角哥特玻璃尖拱与四叶草窗肋（立于后矮墙压顶 y=1.48, z=-10.95）
  //     彻底消除圆柱立杆+平板玻璃的简陋感，并完全透出后方冬林全景！
  const rearBayXs = [-16.8, -12.0, -7.2, -2.4, 2.4, 7.2, 12.0, 16.8];
  const oculusGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 0));
  for (let i = 0; i < rearBayXs.length; i++) {
    const bx = rearBayXs[i];
    const rearArch = H.createExtrudedGothicArch(tracker, {
      width: 4.30,
      height: 4.38,
      frameWidth: 0.16,
      depth: 0.14,
      springRatio: 0.56,
      color: 0xf4f8fd,
      accentColor: 0xe3ce92,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    rearArch.position.set(bx, 1.48, -11.00);
    midArchGroup.add(rearArch);

    // 四叶草拱眼镶嵌细小皇家蓝彩璃晶核（通透灵动，致敬 flowerhouse_far.webp）
    const gem = new THREE.Mesh(oculusGemGeo, mats.royalGlass);
    gem.position.set(bx, 4.78, -10.96);
    gem.scale.set(0.95, 1.25, 0.32);
    midArchGroup.add(gem);
  }

  // 2b. 玻璃穹顶弧肋下方铁艺卷草撑架与淡金花结（破除纯圆柱弧管单调感）
  const vaultScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.34, 0.36),
    new THREE.Vector3(0, -0.52, 0.86),
    new THREE.Vector3(0, -0.22, 1.05),
    new THREE.Vector3(0, -0.06, 0.78),
  ]);
  const vaultScrollGeo = tracker.geo(new THREE.TubeGeometry(vaultScrollCurve, 14, 0.032, 7, false));
  const vaultRibXs = [-14.4, -9.6, -4.8, 0, 4.8, 9.6, 14.4];
  for (let i = 0; i < vaultRibXs.length; i++) {
    const rx = vaultRibXs[i];
    const scrollA = new THREE.Mesh(vaultScrollGeo, mats.snowIron);
    scrollA.position.set(rx, 8.22, -9.62);
    const scrollB = new THREE.Mesh(vaultScrollGeo, mats.snowIron);
    scrollB.position.set(rx, 10.42, -6.92);
    const rosette = new THREE.Mesh(bossGeo, mats.champagneGold);
    rosette.position.set(rx, 7.95, -8.82);
    rosette.scale.setScalar(1.35);
    midArchGroup.add(scrollA, scrollB, rosette);
  }

  // 2c. PBR ashlar / marble 石砌花圃矮墙与雕花花床压顶石沿（覆盖三阶花圃与后矮墙大平板）
  const wingTiers = [
    { w: 10.6, h: 0.42, d: 2.35, z: -4.15, xOff: 8.6 },
    { w: 10.2, h: 0.86, d: 2.45, z: -6.55, xOff: 8.8 },
    { w: 9.8,  h: 1.32, d: 2.25, z: -9.05, xOff: 9.0 },
  ];
  const bedPilasterGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.44, 0.14));
  const bedMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));

  [-1, 1].forEach((side) => {
    for (let t = 0; t < wingTiers.length; t++) {
      const tr = wingTiers[t];
      const cx = side * tr.xOff;
      const frontZ = tr.z + tr.d * 0.5;

      // PBR ashlar 雕石立面浮雕饰板（精准贴合原石墙前缘 +0.025m，杜绝穿模与 z-fighting）
      const faceSlab = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(tr.w + 0.04, Math.max(0.24, tr.h - 0.06), 0.05)),
        mats.ashlarRelief
      );
      faceSlab.position.set(cx, tr.h * 0.5, frontZ + 0.022);
      faceSlab.receiveShadow = true;

      // 抛光大理石斜角压顶滴水檐口
      const lipCoping = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(tr.w + 0.28, 0.085, 0.18)),
        mats.marbleCoping
      );
      lipCoping.position.set(cx, tr.h + 0.068, frontZ + 0.08);
      const lipBead = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(tr.w + 0.22, 0.036, 0.12)),
        mats.marblePlinth
      );
      lipBead.position.set(cx, tr.h + 0.015, frontZ + 0.075);

      midArchGroup.add(faceSlab, lipCoping, lipBead);

      // 第一阶花圃额外增补接地大理石踢脚线、等距雕花石壁柱与淡金徽钉
      if (t === 0) {
        const plinthBand = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(tr.w + 0.24, 0.10, 0.14)),
          mats.marblePlinth
        );
        plinthBand.position.set(cx, 0.05, frontZ + 0.06);
        midArchGroup.add(plinthBand);

        for (let p = -2; p <= 2; p++) {
          const px = cx + p * 2.12;
          const pil = new THREE.Mesh(bedPilasterGeo, mats.marbleCoping);
          pil.position.set(px, 0.22, frontZ + 0.06);
          const med = new THREE.Mesh(bedMedallionGeo, mats.champagneGold);
          med.position.set(px, 0.24, frontZ + 0.135);
          med.scale.set(1.0, 1.0, 0.4);
          midArchGroup.add(pil, med);
        }
      }
    }

    // 4 座花圃转角雕花石柱 urn pier 精修：大理石柱脚套环 + 淡金纹章贴饰
    const pierXs = [side * 3.25, side * 13.95];
    for (let k = 0; k < pierXs.length; k++) {
      const px = pierXs[k];
      const baseCollar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.76, 0.14, 0.76)),
        mats.marblePlinth
      );
      baseCollar.position.set(px, 0.07, -3.15);
      const capCollar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.76, 0.10, 0.76)),
        mats.marbleCoping
      );
      capCollar.position.set(px, 0.94, -3.15);
      const reliefPanel = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.46, 0.56, 0.66)),
        mats.ashlarRelief
      );
      reliefPanel.position.set(px, 0.50, -3.15);
      const crestGem = new THREE.Mesh(bedMedallionGeo, mats.champagneGold);
      crestGem.position.set(px, 0.52, -2.81);
      crestGem.scale.set(1.3, 1.5, 0.45);
      midArchGroup.add(baseCollar, capCollar, reliefPanel, crestGem);
    }
  });

  // 喷泉正后方半圆花圃与后墙矮墙 PBR ashlar/marble 压顶精修
  {
    const rearBedSlab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(8.7, 0.88, 0.06)),
      mats.ashlarRelief
    );
    rearBedSlab.position.set(0, 0.46, -8.13);
    const rearBedLip = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(8.92, 0.09, 0.20)),
      mats.marbleCoping
    );
    rearBedLip.position.set(0, 1.00, -8.06);
    const rearWallFace = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(48.0, 1.24, 0.06)),
      mats.ashlarWide
    );
    rearWallFace.position.set(0, 0.68, -11.18);
    const rearWallLip = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(48.4, 0.12, 0.24)),
      mats.marbleCoping
    );
    rearWallLip.position.set(0, 1.44, -11.14);
    midArchGroup.add(rearBedSlab, rearBedLip, rearWallFace, rearWallLip);
  }

  // 前缘步行道大理石修边路沿（升级 walkwayBorderL 质感）
  const frontCurbCap = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(34.2, 0.045, 0.30)),
    mats.marbleCoping
  );
  frontCurbCap.position.set(0, 0.088, 3.05);
  midArchGroup.add(frontCurbCap);

  // ===========================================================================
  // 3. R4 湿润石径水镜（H.createWetPuddleMirror，带水雾落滴涟漪）与全员接触阴影扎根
  // ===========================================================================
  const puddleSpecs = [
    // 喷泉周边与浇花青石小径水膜反光洼镜（严格避开 inlayRingOuter 半径 2.88m）
    { x: -1.68, z: -0.58, rx: 1.04, rz: 0.60, color: 0xacd6f6, op: 0.66, seed: 41 },
    { x:  1.58, z: -0.44, rx: 0.96, rz: 0.56, color: 0xb4dcf8, op: 0.64, seed: 53 },
    { x: -0.14, z: -0.04, rx: 0.88, rz: 0.50, color: 0xbde0fa, op: 0.60, seed: 67 },
    { x: -7.25, z: -0.78, rx: 0.86, rz: 0.48, color: 0xaad4f4, op: 0.58, seed: 79 },
    { x:  6.55, z: -0.82, rx: 0.82, rz: 0.46, color: 0xb0d8f6, op: 0.56, seed: 89 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.op,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: true,
      y: 0.012,
    });
    puddle.position.set(ps.x, 0, ps.z);
    group.add(puddle);
    puddleMirrors.push(puddle);
  }

  // 全员精准接触阴影扎根（彻底消除悬浮感！）
  // 3a. 中央雾化喷泉底座（外层大柔影 + 内层深咬地核心影）与黄铜喷雾阀门立座
  addContactShadow(0.0, -3.2, 5.95, 5.95, 0.46, { shape: 'oval', y: 0.008 });
  addContactShadow(0.0, -3.2, 5.15, 5.15, 0.30, { shape: 'oval', y: 0.010 });
  addContactShadow(0.68, -1.72, 0.68, 0.68, 0.44, { shape: 'oval', y: 0.010 });

  // 3b. 左侧园艺工作台（桌面整体软影 + 四腿核心阴影）与右侧白色藤蔓长椅
  addContactShadow(-8.6, -2.2, 2.95, 1.48, 0.45, { shape: 'rect', y: 0.009 });
  [[-9.68, -2.62], [-7.52, -2.62], [-9.68, -1.78], [-7.52, -1.78]].forEach(([lx, lz]) => {
    addContactShadow(lx, lz, 0.42, 0.42, 0.34, { shape: 'oval', y: 0.011 });
  });
  addContactShadow(8.8, -2.0, 2.68, 1.18, 0.44, { shape: 'rect', y: 0.009, rotY: -0.12 });

  // 3c. 黄铜温湿度计底座、2 盏维多利亚铁艺落地灯、4 座花圃转角石柱墩
  addContactShadow(-2.45, -2.65, 0.72, 0.72, 0.42, { shape: 'oval', y: 0.010 });
  addContactShadow(-13.2, -2.9, 1.28, 1.28, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(13.2, -2.9, 1.28, 1.28, 0.44, { shape: 'oval', y: 0.009 });
  [[-3.25, -3.15], [-13.95, -3.15], [3.25, -3.15], [13.95, -3.15]].forEach(([px, pz]) => {
    addContactShadow(px, pz, 1.08, 1.08, 0.44, { shape: 'rect', y: 0.009 });
  });

  // 3d. 4 座铁艺花架双足接地影
  for (let i = 0; i < arborPosSpecs.length; i++) {
    const ap = arborPosSpecs[i];
    const cosR = Math.cos(ap.rotY);
    const sinR = Math.sin(ap.rotY);
    [-1.15, 1.15].forEach((ox) => {
      const wx = ap.x + ox * cosR;
      const wz = ap.z - ox * sinR;
      addContactShadow(wx, wz, 0.62, 0.92, 0.40, { shape: 'rect', y: 0.009, rotY: ap.rotY });
    });
  }

  // 3e. 左右拱形玻璃门石阶 + 花圃矮墙根部 / 前石路沿 / 侧墙脚连续 AO 影带
  addContactShadow(-16.1, 0.6, 1.65, 3.85, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(16.1, 0.6, 1.65, 3.85, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(-8.6, -2.86, 10.9, 0.58, 0.32, { shape: 'rect', y: 0.007 });
  addContactShadow(8.6, -2.86, 10.9, 0.58, 0.32, { shape: 'rect', y: 0.007 });
  for (let i = 0; i < 6; i++) {
    const sx = -14.0 + i * 5.6;
    addContactShadow(sx, 2.86, 5.9, 0.40, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(sx, 3.24, 5.9, 0.42, 0.28, { shape: 'rect', y: 0.007 });
  }
  for (let i = 0; i < fgPierXs.length; i++) {
    addContactShadow(fgPierXs[i], frontArchZ, 1.68, 1.16, 0.44, { shape: 'rect', y: 0.009 });
  }

  // ===========================================================================
  // 4. R6 环绕花坛分层冷光绿植（严守冬日雪瓷配色，零亮粉！）与石径落瓣/青苔/鹅卵石
  // ===========================================================================
  const terraceFoliageSpecs = [
    // 第一阶花圃边缘簇拥（让出全部 46 株互动北极铃兰主体，仅丰富台沿过渡层次）
    { x: -13.2, y: 0.46, z: -3.28, variant: 'flowerbed', style: 'frostBloom', w: 1.55, h: 0.78, d: 1.15, color: 0xeef8ff, seed: 401 },
    { x: -6.0,  y: 0.46, z: -3.18, variant: 'flowerbed', style: 'ivy',        w: 1.65, h: 0.62, d: 1.05, color: 0xdff5ea, seed: 407 },
    { x:  6.2,  y: 0.46, z: -3.18, variant: 'flowerbed', style: 'ivy',        w: 1.65, h: 0.62, d: 1.05, color: 0xdff5ea, seed: 413 },
    { x:  13.2, y: 0.46, z: -3.28, variant: 'flowerbed', style: 'frostBloom', w: 1.55, h: 0.78, d: 1.15, color: 0xeef8ff, seed: 419 },
    // 第二阶后缘霜松与冷翠灌木层
    { x: -12.6, y: 0.90, z: -6.95, variant: 'bush',      style: 'snowPine',   w: 1.85, h: 1.18, d: 1.35, color: 0xe6f4fb, seed: 421 },
    { x: -4.1,  y: 0.90, z: -7.05, variant: 'bush',      style: 'frostBloom', w: 1.55, h: 1.02, d: 1.20, color: 0xf0f9ff, seed: 431 },
    { x:  4.2,  y: 0.90, z: -7.05, variant: 'bush',      style: 'frostBloom', w: 1.55, h: 1.02, d: 1.20, color: 0xf0f9ff, seed: 433 },
    { x:  12.6, y: 0.90, z: -6.95, variant: 'bush',      style: 'snowPine',   w: 1.85, h: 1.18, d: 1.35, color: 0xe6f4fb, seed: 439 },
    // 第三阶高台与喷泉正后方半圆圃（柔和衬托后玻璃幕墙与冬林远景）
    { x: -10.8, y: 1.36, z: -9.55, variant: 'bush',      style: 'snowPine',   w: 2.15, h: 1.48, d: 1.45, color: 0xe2f2fb, seed: 443 },
    { x: -3.4,  y: 1.02, z: -9.65, variant: 'flowerbed', style: 'wisteria',   w: 1.85, h: 1.12, d: 1.25, color: 0xeaf2ff, seed: 449 },
    { x:  3.4,  y: 1.02, z: -9.65, variant: 'flowerbed', style: 'wisteria',   w: 1.85, h: 1.12, d: 1.25, color: 0xeaf2ff, seed: 457 },
    { x:  10.8, y: 1.36, z: -9.55, variant: 'bush',      style: 'snowPine',   w: 2.15, h: 1.48, d: 1.45, color: 0xe2f2fb, seed: 461 },
  ];
  for (let i = 0; i < terraceFoliageSpecs.length; i++) {
    const tf = terraceFoliageSpecs[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: tf.variant,
      style: tf.style,
      width: tf.w,
      height: tf.h,
      depth: tf.d,
      layers: isSoftware ? 4 : 6,
      color: tf.color,
      swayAmp: 0.024,
      withShadow: false,
      seed: tf.seed,
    });
    cl.position.set(tf.x, tf.y, tf.z);
    group.add(cl);
    swayingFoliage.push({ handle: cl, phase: i * 0.72, scale: 0.55 });
  }

  // 石径散落雪白铃兰落瓣（显式冷白改色，零粉色）、细碎青苔与湿润鹅卵石
  const scatterSpecs = [
    // 雪白铃兰落瓣
    { type: 'petals', x: -3.2,  z: -0.65, w: 3.4, d: 1.9, count: 18, scale: 0.72, color: 0xf4fbff, seed: 501 },
    { type: 'petals', x:  2.8,  z:  0.15, w: 3.6, d: 2.1, count: 18, scale: 0.72, color: 0xf4fbff, seed: 509 },
    { type: 'petals', x: -8.2,  z:  0.35, w: 3.2, d: 1.8, count: 14, scale: 0.70, color: 0xeef8ff, seed: 521 },
    { type: 'petals', x:  8.4,  z:  0.25, w: 3.2, d: 1.8, count: 14, scale: 0.70, color: 0xeef8ff, seed: 523 },
    // 细碎青苔（紧贴花圃墙脚、喷泉外沿与前路沿）
    { type: 'moss',   x: -5.4,  z: -2.62, w: 4.8, d: 0.55, count: 16, scale: 0.56, color: 0x2e6b4a, seed: 541 },
    { type: 'moss',   x:  5.4,  z: -2.62, w: 4.8, d: 0.55, count: 16, scale: 0.56, color: 0x2e6b4a, seed: 547 },
    { type: 'moss',   x:  0.0,  z:  2.78, w: 8.6, d: 0.42, count: 18, scale: 0.48, color: 0x2d6647, seed: 557 },
    // 湿润青灰鹅卵石（点缀水镜边缘与石路沿）
    { type: 'pebbles', x: -1.8, z: -0.68, w: 2.6, d: 1.4, count: 14, scale: 0.52, color: 0xa4b8cc, seed: 563 },
    { type: 'pebbles', x:  1.7, z: -0.52, w: 2.6, d: 1.4, count: 14, scale: 0.52, color: 0xa4b8cc, seed: 569 },
    { type: 'pebbles', x: -11.5,z:  2.66, w: 4.2, d: 0.55, count: 14, scale: 0.48, color: 0xa0b4c8, seed: 571 },
    { type: 'pebbles', x:  11.5,z:  2.66, w: 4.2, d: 0.55, count: 14, scale: 0.48, color: 0xa0b4c8, seed: 577 },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const ss = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, {
      type: ss.type,
      count: isSoftware ? Math.max(6, Math.round(ss.count * 0.65)) : ss.count,
      width: ss.w,
      depth: ss.d,
      scale: ss.scale,
      color: ss.color,
      y: ss.type === 'petals' ? 0.015 : 0.010,
      seed: ss.seed,
    });
    if (ss.type === 'petals') {
      recolorSnowPetals(cl, i * 3);
    }
    cl.position.set(ss.x, 0, ss.z);
    group.add(cl);
    scatterClusters.push(cl);
  }

  // ===========================================================================
  // 5. 零 GC 实时帧更新（水镜涟漪、垂蔓呼吸摇曳、遮阳纱帘轻拂、落瓣微颤）
  // ===========================================================================
  const draftEnv = { windStrength: 0.24 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.24;
    const nightF = e.nightFactor || 0;
    const duskF = e.duskFactor || 0;

    // 皇家蓝彩璃菱饰微光随昼夜柔和呼吸
    mats.royalGlass.emissiveIntensity = 0.34 + duskF * 0.18 + nightF * 0.36 + 0.05 * Math.sin(elapsed * 1.8);
    mats.frostBell.emissiveIntensity = 0.48 + nightF * 0.45 + 0.08 * Math.sin(elapsed * 2.4);

    // 5a. 水镜反光与喷泉水雾落滴涟漪
    for (let i = 0; i < puddleMirrors.length; i++) {
      puddleMirrors[i].update(elapsed, e);
    }

    // 5b. 垂蔓与分层冷光枝叶轻柔摇曳
    const windAmt = 0.55 + rawWind * 1.15;
    for (let i = 0; i < swayingFoliage.length; i++) {
      const f = swayingFoliage[i];
      f.handle.sway(elapsed + f.phase, windAmt * f.scale);
    }

    // 5c. 遮阳纱帘舒缓微摆（软渲染隔帧分批，首帧全量同步）
    const fCount = swayingFabrics.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < fCount; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = (0.14 + rawWind * 0.32) * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }

    // 5d. 地面落瓣微颤
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }

    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try {
        restorers[i]();
      } catch (_) {}
    }
    restorers.length = 0;
    swayingFoliage.length = 0;
    swayingFabrics.length = 0;
    puddleMirrors.length = 0;
    scatterClusters.length = 0;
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
 * js/world3d/layers/flowerhouse/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 北极铃兰温室花坊（flowerhouse）— R5 / R6 / R7 / R8 英雄物品景、动态呼吸感与原著微交互层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 export function enhanceProps(THREE, ctx, built)
 * - 全部几何/材质/贴图归 H.createTracker() 托管并于 dispose() 彻底释放
 * - 严格预算控制：新增 PointLight <= 2（且 isSoftware 时为 0）
 * - 严守冬日雪瓷配色（冷白/冰蓝/冷翠/香槟淡金，零亮粉/零 rose）；零每帧 GC；无 DOM 安全回退
 */

const BELLFLOWER_PEDESTAL_NOTES = [
  '凑近玉瓷花台轻嗅，北极铃兰的香气极淡，像是初冬晨雪落在冷泉边，清凉温润却不刺骨；每朵垂落的小花铃边缘，都凝着一圈细密的冰晶纹。',
  '仔细看去，这几株从赫兰移栽来的铃兰叶面覆着一层近乎透明的薄冰膜——收口处特意顺着叶脉收薄半寸，既透进晨光，又稳稳锁住花心寒气。',
  '指尖刚悬在花穗旁，几串莹白小铃便顺着暖流轻晃，细碎的冷白露光沿着玉瓷台沿滑落。冬日午后若能常来温室里发会儿呆，倒真不错。',
];

const AINO_TABLE_NOTES = [
  '紫铜长嘴洒水壶的壶口还挂着半滴冷水，旁边的铁艺花剪擦得雪亮。翻开摊在亚麻布上的园艺手札，字迹瘦硬克制，只短短记着“北窗风急，冰膜减薄二分”。',
  '玻璃罩里留着一枝刚修剪下来的北极铃兰标本，底座压着一张折得方正的小纸条：“新芽怕闷，午后开半扇天窗”。平时话那样少的艾诺，记起花期倒细心得很。',
  '白瓷花茶壶还留着一丝余温，壶里泡着晒干的白花与薄荷叶。趁艾诺去冰系教室前还没回来，悄悄替台角那盆新抽嫩叶的铃兰补了一缕恒温薄霜。',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'flowerhouse_layer_props';

  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // ===========================================================================
  // 程序化精工纹理（均含无 DOM 安全回退）
  // ===========================================================================
  function makeBellflowerPorcelainTex() {
    const c = makeSafeCanvas(256, 256);
    if (!c) return null;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f9fcff');
    bg.addColorStop(0.45, '#eef5fc');
    bg.addColorStop(0.85, '#e2edf9');
    bg.addColorStop(1.0, '#d6e5f5');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 皇家蓝细纹带与香槟淡金边线
    g.fillStyle = '#1658eb';
    g.fillRect(0, 14, 256, 7);
    g.fillRect(0, 232, 256, 8);
    g.fillStyle = '#e4cc86';
    g.fillRect(0, 22, 256, 3);
    g.fillRect(0, 227, 256, 3);

    // 环绕瓶腹的铃兰枝叶与冰晶菱饰
    g.strokeStyle = 'rgba(22, 88, 235, 0.72)';
    g.lineWidth = 2.0;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 128;
      g.beginPath();
      g.moveTo(cx - 12, cy + 46);
      g.quadraticCurveTo(cx - 14, cy - 8, cx + 12, cy - 36);
      g.stroke();

      for (let b = 0; b < 3; b++) {
        const bx = cx - 4 + b * 8;
        const by = cy + 6 - b * 18;
        g.fillStyle = 'rgba(224, 242, 254, 0.92)';
        g.beginPath();
        g.arc(bx, by, 5.5, Math.PI, 0);
        g.lineTo(bx + 6, by + 7);
        g.lineTo(bx - 6, by + 7);
        g.closePath();
        g.fill();
        g.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeAinoLinenRunnerTex() {
    const c = makeSafeCanvas(256, 128);
    if (!c) return null;
    const g = c.getContext('2d');
    if (!g) return null;

    g.fillStyle = '#f6f8fc';
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = 'rgba(148, 178, 210, 0.24)';
    g.lineWidth = 1;
    for (let x = 0; x < 256; x += 6) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke();
    }
    for (let y = 0; y < 128; y += 6) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
    }
    g.strokeStyle = '#6ba7df';
    g.lineWidth = 3;
    g.strokeRect(8, 8, 240, 112);
    g.strokeStyle = '#d9c48a';
    g.lineWidth = 1.5;
    g.strokeRect(14, 14, 228, 100);

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const warmWoodTex =
    worldTex && typeof worldTex.woodPlanks === 'function'
      ? worldTex.woodPlanks('warm').map
      : null;

  // ===========================================================================
  // 共享精工材质库（严守雪瓷冰白 + 皇家蓝 + 淡金 + 暖铜器物层次）
  // ===========================================================================
  const mats = {
    porcelainGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeBellflowerPorcelainTex(),
      roughness: 0.13,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf5f9fe,
      roughness: 0.18,
      metalness: 0.05,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    })),
    ivoryWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6eef6,
      roughness: 0.42,
      metalness: 0.10,
    })),
    warmAshWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9b7454,
      map: warmWoodTex,
      roughness: 0.52,
      metalness: 0.06,
    })),
    walnutBase: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b3120,
      roughness: 0.46,
      metalness: 0.08,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4c77c,
      roughness: 0.24,
      metalness: 0.88,
    })),
    burnishedCopper: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc97b52,
      roughness: 0.24,
      metalness: 0.88,
      clearcoat: 0.62,
      clearcoatRoughness: 0.16,
    })),
    forgedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe5f0,
      roughness: 0.22,
      metalness: 0.92,
    })),
    darkGripIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x324052,
      roughness: 0.44,
      metalness: 0.72,
    })),
    terracotta: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb97154,
      roughness: 0.78,
      metalness: 0.04,
    })),
    dampSoil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x263428,
      roughness: 0.94,
    })),
    linenRunner: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: makeAinoLinenRunnerTex(),
      roughness: 0.82,
    })),
    clocheGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeaf7ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.14,
      roughness: 0.06,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: THREE.DoubleSide,
    })),
    bellLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x246b49,
      roughness: 0.46,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    bellStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3f9664,
      roughness: 0.50,
    })),
    heroBellMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7fdff,
      emissive: new THREE.Color(0x9be4ff),
      emissiveIntensity: 0.62,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      side: THREE.DoubleSide,
    })),
    dewBeadMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.85,
      roughness: 0.05,
      clearcoat: 1.0,
    })),
    stamenMat: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xe6faff,
    })),
    satinRibbon: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8cc8f5,
      roughness: 0.34,
      metalness: 0.16,
    })),
  };

  // ===========================================================================
  // 共享精细铃兰叶片与花铃几何（供英雄花台、玻璃罩标本、剪下花枝复用）
  // ===========================================================================
  const bellCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.022, -0.010),
    new THREE.Vector2(0.048, -0.036),
    new THREE.Vector2(0.062, -0.074),
    new THREE.Vector2(0.076, -0.106),
    new THREE.Vector2(0.086, -0.124),
    new THREE.Vector2(0.070, -0.118),
  ], 12));

  const dewGeo = tracker.geo(new THREE.SphereGeometry(0.013, 8, 8));
  const stamenGeo = tracker.geo(new THREE.OctahedronGeometry(0.018, 0));

  const lanceLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.18, 0.68, 3, 7));
  {
    const lp = lanceLeafGeo.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const x = lp.getX(i);
      const y = lp.getY(i);
      const t = Math.max(0, Math.min(1, (y + 0.34) / 0.68));
      const wProf = Math.sin(Math.pow(t, 0.72) * Math.PI);
      const nx = x * wProf * 1.12;
      const archZ = Math.pow(t, 1.8) * 0.32 + Math.abs(nx) * 0.14;
      const ny = t * 0.64 - Math.pow(t, 2.7) * 0.11;
      lp.setXYZ(i, nx, ny, archZ);
    }
    lanceLeafGeo.computeVertexNormals();
  }

  function buildExtrudedOctagonGeo(radius, thickness, bevel = 0.014) {
    const sh = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    sh.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  function buildRoundedRectGeo(w, d, r, thickness, bevel = 0.014) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const rad = Math.min(r, hw * 0.45, hd * 0.45);
    const sh = new THREE.Shape();
    sh.moveTo(-hw + rad, -hd);
    sh.lineTo(hw - rad, -hd);
    sh.quadraticCurveTo(hw, -hd, hw, -hd + rad);
    sh.lineTo(hw, hd - rad);
    sh.quadraticCurveTo(hw, hd, hw - rad, hd);
    sh.lineTo(-hw + rad, hd);
    sh.quadraticCurveTo(-hw, hd, -hw, hd - rad);
    sh.lineTo(-hw, -hd + rad);
    sh.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
    sh.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 16,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  // ===========================================================================
  // 1. R5 英雄级核心道具 A：「成簇微光北极铃兰玉瓷花台」（位于 x=2.45, z=1.82）
  //    在 hero / near / props 镜头黄金构图区完整呈现，底座接触阴影清晰扎根！
  // ===========================================================================
  const bellflowerPedestal = new THREE.Group();
  bellflowerPedestal.name = 'hero_arctic_bellflower_pedestal';
  bellflowerPedestal.position.set(2.45, 0, 1.82);

  // 落地接触阴影
  bellflowerPedestal.add(H.createContactShadowDecal(tracker, {
    w: 1.38,
    d: 1.38,
    opacity: 0.45,
    y: 0.009,
  }));

  // 八角斜角雪瓷大理石底座 + 车制曲线雪瓷高脚花台柱 + 淡金束腰环
  const plinthBot = new THREE.Mesh(buildExtrudedOctagonGeo(0.42, 0.07, 0.014), mats.snowMarble);
  plinthBot.position.y = 0.084;
  plinthBot.castShadow = true;
  plinthBot.receiveShadow = true;

  const plinthMid = new THREE.Mesh(buildExtrudedOctagonGeo(0.34, 0.055, 0.012), mats.snowMarble);
  plinthMid.position.y = 0.145;

  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.14),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.22, 0.18),
    new THREE.Vector2(0.14, 0.25),
    new THREE.Vector2(0.115, 0.42),
    new THREE.Vector2(0.145, 0.48),
    new THREE.Vector2(0.112, 0.54),
    new THREE.Vector2(0.132, 0.72),
    new THREE.Vector2(0.22, 0.82),
    new THREE.Vector2(0.32, 0.90),
    new THREE.Vector2(0.36, 0.96),
    new THREE.Vector2(0.33, 0.97),
    new THREE.Vector2(0.26, 0.92),
    new THREE.Vector2(0.002, 0.90),
  ];
  const pedestalCol = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(pedestalProfile, 24)),
    mats.porcelainGlaze
  );
  pedestalCol.castShadow = true;
  pedestalCol.receiveShadow = true;

  const pedSoil = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.27, 0.24, 0.06, 16)),
    mats.dampSoil
  );
  pedSoil.position.y = 0.91;

  // 三道香槟金包边套环
  [
    { y: 0.18, r: 0.224 },
    { y: 0.48, r: 0.148 },
    { y: 0.96, r: 0.356 },
  ].forEach((rg) => {
    const ring = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(rg.r, 0.009, 8, 28)),
      mats.champagneGold
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = rg.y;
    bellflowerPedestal.add(ring);
  });

  bellflowerPedestal.add(plinthBot, plinthMid, pedestalCol, pedSoil);

  // 台顶成簇微光北极铃兰（7 根弧弯翠茎 × 4–5 朵垂落玉铃 + 冰蓝露珠高光 + 8 片舒展宽翠叶 + 冷白霜花基底）
  const heroBouquetPivot = new THREE.Group();
  heroBouquetPivot.position.set(0, 0.93, 0);
  bellflowerPedestal.add(heroBouquetPivot);

  const pedFoliageBase = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 0.68,
    height: 0.36,
    depth: 0.68,
    layers: 6,
    color: 0xeef8ff,
    swayAmp: 0.018,
    withShadow: false,
    seed: 701,
  });
  pedFoliageBase.position.y = -0.02;
  heroBouquetPivot.add(pedFoliageBase);

  // 8 片宽大弧弯北极铃兰绿叶
  for (let l = 0; l < 8; l++) {
    const ang = (l / 8) * Math.PI * 2 + 0.15;
    const lf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
    lf.position.set(Math.cos(ang) * 0.08, 0, Math.sin(ang) * 0.08);
    lf.rotation.set(0.18 + (l % 2) * 0.10, ang, 0);
    lf.scale.setScalar(0.84 + (l % 3) * 0.10);
    heroBouquetPivot.add(lf);
  }

  // 7 支弧弯花茎 + 垂铃 + 冰蓝露珠（每支独立微晃，层次如画）
  const heroStemPivots = [];
  const stemCurveA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.03, 0.34, 0.07),
    new THREE.Vector3(0.07, 0.62, 0.22),
    new THREE.Vector3(0.11, 0.67, 0.44),
  ]);
  const heroStemGeo = tracker.geo(new THREE.TubeGeometry(stemCurveA, 14, 0.011, 6, false));
  const bellTs = [0.44, 0.58, 0.72, 0.86, 0.98];
  const bellPts = bellTs.map((t) => stemCurveA.getPoint(t));

  for (let s = 0; s < 7; s++) {
    const sp = new THREE.Group();
    const isCenter = s === 0;
    const ang = isCenter ? 0.35 : ((s - 1) / 6) * Math.PI * 2 + 0.22;
    const rad = isCenter ? 0.0 : 0.11;
    sp.position.set(Math.cos(ang) * rad, 0.0, Math.sin(ang) * rad);
    sp.rotation.y = ang;
    sp.rotation.x = isCenter ? 0.06 : 0.18 + (s % 2) * 0.08;
    const sc = isCenter ? 1.14 : 0.88 + (s % 3) * 0.09;
    sp.scale.setScalar(sc);

    sp.add(new THREE.Mesh(heroStemGeo, mats.bellStem));
    const countBells = isCenter ? 5 : 4;
    for (let b = 0; b < countBells; b++) {
      const pt = bellPts[b + (5 - countBells)];
      const bScale = 0.78 + (countBells - 1 - b) * 0.065;
      const bell = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
      bell.position.set(pt.x, pt.y - 0.008, pt.z);
      bell.rotation.z = -0.14 - b * 0.03;
      bell.scale.setScalar(bScale);

      const stamen = new THREE.Mesh(stamenGeo, mats.stamenMat);
      stamen.position.set(pt.x + 0.012, pt.y - 0.086 * bScale, pt.z);

      const dew = new THREE.Mesh(dewGeo, mats.dewBeadMat);
      dew.position.set(pt.x + 0.038 * bScale, pt.y - 0.122 * bScale, pt.z + 0.025 * bScale);
      sp.add(bell, stamen, dew);
    }

    heroBouquetPivot.add(sp);
    heroStemPivots.push({
      pivot: sp,
      baseRx: sp.rotation.x,
      phase: s * 0.92,
    });
  }

  // 轻嗅花台触发的冷白冰光晕环与微粒
  const pedHaloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0xbaf2ff,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pedHalo = new THREE.Sprite(pedHaloMat);
  pedHalo.position.set(0, 1.48, 0);
  pedHalo.scale.set(1.55, 1.55, 1);
  bellflowerPedestal.add(pedHalo);

  group.add(bellflowerPedestal);

  // ===========================================================================
  // 2. R5 英雄级核心道具 B：「艾诺的园艺修剪工作台」（位于 x=-2.35, z=2.28）
  //    含：紫铜长嘴洒水壶 + 精工铁艺花剪 + 玻璃罩铃兰标本 + 素陶育苗盆
  //       + 艾诺的园艺手札(createDetailedBookstack) + 花坊白瓷花茶组(createTeaServiceSet)
  // ===========================================================================
  const ainoTable = new THREE.Group();
  ainoTable.name = 'hero_aino_pruning_table';
  ainoTable.position.set(-2.35, 0, 2.28);
  ainoTable.rotation.y = 0.16;

  // 落地接触阴影（完整包覆台底与桌腿）
  ainoTable.add(H.createContactShadowDecal(tracker, {
    w: 2.32,
    d: 1.12,
    opacity: 0.46,
    shape: 'rect',
    y: 0.009,
  }));

  const tableW = 1.94;
  const tableD = 0.76;
  const tableH = 0.80;

  // 2a. 倒角圆角木框台面 + 嵌入雪瓷大理石工作台板 + 雕花裙边 + 车削细腿 + 底层置物搁板
  const topFrame = new THREE.Mesh(buildRoundedRectGeo(tableW, tableD, 0.10, 0.044, 0.014), mats.warmAshWood);
  topFrame.position.y = tableH - 0.014;
  topFrame.castShadow = true;
  topFrame.receiveShadow = true;

  const topMarble = new THREE.Mesh(buildRoundedRectGeo(tableW - 0.10, tableD - 0.10, 0.08, 0.014, 0.004), mats.snowMarble);
  topMarble.position.y = tableH + 0.001;
  topMarble.receiveShadow = true;

  const apron = new THREE.Mesh(buildRoundedRectGeo(tableW - 0.14, tableD - 0.14, 0.07, 0.088, 0.008), mats.ivoryWood);
  apron.position.y = tableH - 0.062;

  const lowerShelf = new THREE.Mesh(buildRoundedRectGeo(tableW - 0.24, tableD - 0.22, 0.06, 0.026, 0.006), mats.warmAshWood);
  lowerShelf.position.y = 0.23;

  // 车制雕花桌腿与淡金套环
  const tableLegProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.038, 0.045),
    new THREE.Vector2(0.025, 0.09),
    new THREE.Vector2(0.030, 0.22),
    new THREE.Vector2(0.040, 0.26),
    new THREE.Vector2(0.028, 0.30),
    new THREE.Vector2(0.035, 0.58),
    new THREE.Vector2(0.046, 0.66),
    new THREE.Vector2(0.038, 0.74),
  ];
  const tableLegGeo = tracker.geo(new THREE.LatheGeometry(tableLegProfile, 12));
  const collarRingGeo = tracker.geo(new THREE.TorusGeometry(0.041, 0.006, 6, 14));
  collarRingGeo.rotateX(Math.PI * 0.5);

  [[-0.82, -0.26], [0.82, -0.26], [-0.82, 0.26], [0.82, 0.26]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tableLegGeo, mats.ivoryWood);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const cBot = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cBot.position.set(lx, 0.05, lz);
    const cTop = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cTop.position.set(lx, 0.66, lz);
    ainoTable.add(leg, cBot, cTop);
  });

  // 亚麻绣边桌旗铺在台面中央
  const runnerTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.008, tableD + 0.02)), mats.linenRunner);
  runnerTop.position.set(-0.04, tableH + 0.006, 0);
  const runnerDrop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.12, 0.16)), mats.linenRunner);
  runnerDrop.position.set(-0.04, tableH - 0.075, -(tableD * 0.5 + 0.012));
  runnerDrop.rotation.y = Math.PI;
  const runnerDropF = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.12, 0.16)), mats.linenRunner);
  runnerDropF.position.set(-0.04, tableH - 0.075, tableD * 0.5 + 0.012);

  ainoTable.add(topFrame, topMarble, apron, lowerShelf, runnerTop, runnerDrop, runnerDropF);

  const surfaceY = tableH + 0.010;

  // 2b. 车制紫铜长嘴洒水壶（左前角 x=-0.74, z=0.02，壶嘴朝右前3/4舒展，与玻璃罩严格零穿模）
  const copperCan = new THREE.Group();
  copperCan.position.set(-0.74, surfaceY, 0.02);
  copperCan.rotation.y = -0.58;

  const canBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.128, 0.03),
    new THREE.Vector2(0.122, 0.16),
    new THREE.Vector2(0.105, 0.25),
    new THREE.Vector2(0.088, 0.275),
    new THREE.Vector2(0.095, 0.285),
    new THREE.Vector2(0.078, 0.285),
  ], 20));
  const canBodyMesh = new THREE.Mesh(canBodyGeo, mats.burnishedCopper);
  canBodyMesh.castShadow = true;

  const canRimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.006, 8, 22)), mats.champagneGold);
  canRimRing.rotation.x = Math.PI * 0.5;
  canRimRing.position.y = 0.282;

  const canSpoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.095, 0.055, 0),
    new THREE.Vector3(0.21, 0.115, 0),
    new THREE.Vector3(0.32, 0.215, 0),
    new THREE.Vector3(0.41, 0.295, 0),
  ]);
  const canSpoutMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(canSpoutCurve, 16, 0.014, 8, false)),
    mats.burnishedCopper
  );
  const canRose = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.052, 12)), mats.champagneGold);
  canRose.position.set(0.425, 0.308, 0);
  canRose.rotation.z = -0.92;

  const canHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.075, 0.27, 0),
    new THREE.Vector3(-0.18, 0.31, 0),
    new THREE.Vector3(-0.22, 0.18, 0),
    new THREE.Vector3(-0.18, 0.06, 0),
    new THREE.Vector3(-0.11, 0.04, 0),
  ]);
  const canHandleMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(canHandleCurve, 18, 0.011, 8, false)),
    mats.burnishedCopper
  );
  const topArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.275, 0),
    new THREE.Vector3(0.0, 0.385, 0),
    new THREE.Vector3(0.085, 0.275, 0),
  ]);
  const canTopHandle = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(topArchCurve, 14, 0.009, 8, false)),
    mats.champagneGold
  );

  copperCan.add(
    canBodyMesh,
    canRimRing,
    canSpoutMesh,
    canRose,
    canHandleMesh,
    canTopHandle,
    H.createContactShadowDecal(tracker, { w: 0.30, d: 0.30, opacity: 0.34, y: 0.003 })
  );
  ainoTable.add(copperCan);

  // 2c. 精工铁艺园艺修剪花剪（双弧刃 ExtrudeGeometry + 黄铜铆钉 + 环形锻铁剪柄 + 新剪下的铃兰花枝）
  const shearsGroup = new THREE.Group();
  shearsGroup.position.set(-0.24, surfaceY + 0.005, 0.16);
  shearsGroup.rotation.y = -0.45;

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.08, 0.022, 0.15, 0.004);
  bladeShape.quadraticCurveTo(0.07, -0.014, 0, -0.012);
  bladeShape.closePath();
  const bladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.007,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
  }));
  bladeGeo.rotateX(Math.PI * 0.5);

  const bladeA = new THREE.Mesh(bladeGeo, mats.forgedSteel);
  bladeA.position.y = 0.010;
  bladeA.rotation.y = 0.22;
  const bladeB = new THREE.Mesh(bladeGeo, mats.forgedSteel);
  bladeB.position.y = 0.003;
  bladeB.rotation.y = -0.22;
  bladeB.scale.z = -1;

  const pivotBolt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.022, 10)), mats.champagneGold);
  pivotBolt.position.y = 0.008;

  const gripLoopGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.007, 6, 16));
  gripLoopGeo.rotateX(Math.PI * 0.5);
  const gripA = new THREE.Mesh(gripLoopGeo, mats.darkGripIron);
  gripA.position.set(-0.078, 0.008, 0.032);
  gripA.scale.set(1.45, 1.0, 0.78);
  const gripB = new THREE.Mesh(gripLoopGeo, mats.darkGripIron);
  gripB.position.set(-0.078, 0.008, -0.032);
  gripB.scale.set(1.45, 1.0, 0.78);

  shearsGroup.add(bladeA, bladeB, pivotBolt, gripA, gripB);
  ainoTable.add(shearsGroup);

  // 台面旁剪下待整理的一枝北极铃兰 + 银蓝丝带卷
  const clippedSprig = new THREE.Group();
  clippedSprig.position.set(-0.20, surfaceY + 0.016, -0.04);
  clippedSprig.rotation.set(Math.PI * 0.48, 0.55, 0.1);
  clippedSprig.scale.setScalar(0.38);
  clippedSprig.add(new THREE.Mesh(heroStemGeo, mats.bellStem));
  for (let b = 0; b < 3; b++) {
    const pt = bellPts[b + 2];
    const bl = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
    bl.position.set(pt.x, pt.y, pt.z);
    clippedSprig.add(bl);
  }
  const twineSpool = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.068, 12)), mats.satinRibbon);
  twineSpool.position.set(-0.68, surfaceY + 0.034, -0.22);
  ainoTable.add(clippedSprig, twineSpool);

  // 2d. 玻璃罩北极铃兰标本（胡桃木底盘 + LatheGeometry 吹制水晶玻璃罩 + 内部发光铃兰枝）
  const clocheGroup = new THREE.Group();
  clocheGroup.position.set(-0.44, surfaceY, -0.14);

  const clocheBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.138, 0.032, 20)), mats.walnutBase);
  clocheBase.position.y = 0.016;
  const clocheRimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.122, 0.005, 6, 22)), mats.champagneGold);
  clocheRimGold.rotation.x = Math.PI * 0.5;
  clocheRimGold.position.y = 0.032;

  const clocheDomeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.112, 0.03),
    new THREE.Vector2(0.112, 0.24),
    new THREE.Vector2(0.104, 0.295),
    new THREE.Vector2(0.082, 0.34),
    new THREE.Vector2(0.042, 0.365),
    new THREE.Vector2(0.012, 0.376),
    new THREE.Vector2(0.022, 0.398),
    new THREE.Vector2(0.002, 0.415),
  ], 22));
  const clocheDome = new THREE.Mesh(clocheDomeGeo, mats.clocheGlass);
  clocheDome.renderOrder = 5;

  // 玻璃罩内保存的北极铃兰标本
  const specStem = new THREE.Group();
  specStem.position.set(-0.02, 0.032, -0.02);
  specStem.scale.setScalar(0.38);
  specStem.add(new THREE.Mesh(heroStemGeo, mats.bellStem));
  for (let b = 0; b < 4; b++) {
    const pt = bellPts[b + 1];
    const bl = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
    bl.position.set(pt.x, pt.y, pt.z);
    specStem.add(bl);
  }
  const specLeaf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
  specLeaf.position.set(0.01, 0.032, 0.01);
  specLeaf.scale.setScalar(0.34);
  specLeaf.rotation.y = 2.1;

  clocheGroup.add(
    clocheBase,
    clocheRimGold,
    specStem,
    specLeaf,
    clocheDome,
    H.createContactShadowDecal(tracker, { w: 0.30, d: 0.30, opacity: 0.34, y: 0.003 })
  );
  ainoTable.add(clocheGroup);

  // 2e. 艾诺的园艺手札与花期记录册（H.createDetailedBookstack）
  const ainoLedger = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.50,
    seed: 29,
    withShadow: true,
  });
  ainoLedger.position.set(0.06, surfaceY, 0.04);
  ainoLedger.rotation.y = -0.12;
  ainoTable.add(ainoLedger);

  // 2f. 花坊白瓷花茶组（H.createTeaServiceSet，带细缕温润花茶热气）
  const conservatoryTea = H.createTeaServiceSet(tracker, {
    scale: 0.48,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf8fcff,
    goldColor: 0xdce6f4,
    accentBlue: 0x1658eb,
  });
  conservatoryTea.position.set(0.68, surfaceY, -0.02);
  ainoTable.add(conservatoryTea);

  // 2g. 底层搁板上的 4 只素陶小育苗盆与新抽北极铃兰幼苗
  const seedlingPotGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.088, 0.14),
    new THREE.Vector2(0.098, 0.148),
    new THREE.Vector2(0.098, 0.172),
    new THREE.Vector2(0.084, 0.172),
    new THREE.Vector2(0.076, 0.135),
  ], 14));
  const seedlingSpecs = [
    { x: -0.54, z: 0.04, sc: 1.0 },
    { x: -0.32, z: -0.06, sc: 0.88 },
    { x:  0.28, z: 0.06, sc: 0.96 },
    { x:  0.52, z: -0.04, sc: 1.05 },
  ];
  for (let i = 0; i < seedlingSpecs.length; i++) {
    const sp = seedlingSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0.244, sp.z);
    pg.scale.setScalar(sp.sc);
    pg.add(new THREE.Mesh(seedlingPotGeo, mats.terracotta));
    const pSoil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.080, 0.072, 0.02, 12)), mats.dampSoil);
    pSoil.position.y = 0.145;
    pg.add(pSoil);
    // 2 片嫩绿铃兰幼叶
    for (let l = 0; l < 2; l++) {
      const sl = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
      sl.position.y = 0.15;
      sl.rotation.set(0.22, l * Math.PI + i * 0.7, 0);
      sl.scale.setScalar(0.26);
      pg.add(sl);
    }
    ainoTable.add(pg);
  }

  // 查看艾诺工作台交互触发时的暖金微光晕
  const ledgerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ledgerGlow = new THREE.Sprite(ledgerGlowMat);
  ledgerGlow.position.set(0.12, surfaceY + 0.34, 0.02);
  ledgerGlow.scale.set(1.42, 1.18, 1);
  ainoTable.add(ledgerGlow);

  group.add(ainoTable);
  updaters.push((dt, elapsed) => {
    conservatoryTea.update(elapsed);
    ainoLedger.update(elapsed);
  });

  // ===========================================================================
  // 3. R5 / R6 雪白铁艺挂灯柱（PointLight 严格 <= 2 且 isSoftware=false）、
  //    翼部白瓷铃兰盆栽与穹顶 4 盏悬垂水晶花篮（呼应 flowerhouse_far.webp）
  // ===========================================================================
  const lanternPosts = [];
  const lanternSpecs = [
    { x: -6.35, z: 2.38, rotY: 0.32, withLight: !isSoftware },
    { x:  6.35, z: 2.38, rotY: Math.PI - 0.32, withLight: !isSoftware },
  ];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: 2.95,
      style: 'curved',
      color: 0xffe4a8,
      ironColor: 0xf0f5fb,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    post.rotation.y = ls.rotY;
    group.add(post);
    lanternPosts.push(post);
  }

  // 东西外翼对称白瓷铃兰花钵（丰富走向左右传送门时的前缘节奏，严守冷白雪瓷配色）
  const wingUrnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.18, 0.06),
    new THREE.Vector2(0.13, 0.16),
    new THREE.Vector2(0.26, 0.34),
    new THREE.Vector2(0.32, 0.50),
    new THREE.Vector2(0.29, 0.53),
    new THREE.Vector2(0.24, 0.46),
  ], 18));

  [-11.4, 11.4].forEach((wx, wi) => {
    const ug = new THREE.Group();
    ug.position.set(wx, 0, 2.34);
    ug.add(
      new THREE.Mesh(wingUrnGeo, mats.porcelainGlaze),
      H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.42, y: 0.009 })
    );
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.305, 0.010, 8, 22)), mats.champagneGold);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.51;
    ug.add(rim);

    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.86,
      height: 0.62,
      depth: 0.86,
      layers: 6,
      color: 0xf0f9ff,
      swayAmp: 0.022,
      withShadow: false,
      seed: 811 + wi * 17,
    });
    bloom.position.y = 0.48;
    ug.add(bloom);
    group.add(ug);
    updaters.push((dt, elapsed) => {
      bloom.sway(elapsed + wi * 1.5, 0.45);
    });
  });

  // 4 盏悬垂水晶玻璃花篮（精准锚固于既有高空纵梁 y=10.45, z=-6.95，致敬 flowerhouse_far.webp，零悬空零遮挡）
  const basketBowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.04),
    new THREE.Vector2(0.46, 0.16),
    new THREE.Vector2(0.56, 0.34),
    new THREE.Vector2(0.52, 0.36),
    new THREE.Vector2(0.42, 0.18),
  ], 18));
  const chainGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 3.25, 6));
  const hangerChainGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.92, 5));
  const basketRimGeo = tracker.geo(new THREE.TorusGeometry(0.54, 0.018, 8, 22));
  basketRimGeo.rotateX(Math.PI * 0.5);

  const basketXs = [-10.5, -4.2, 4.2, 10.5];
  const hangingBaskets = [];
  for (let i = 0; i < basketXs.length; i++) {
    const bx = basketXs[i];
    const pivot = new THREE.Group();
    pivot.position.set(bx, 10.45, -6.95);

    const topChain = new THREE.Mesh(chainGeo, mats.champagneGold);
    topChain.position.y = -1.62;
    pivot.add(topChain);

    const basketBody = new THREE.Group();
    basketBody.position.y = -3.38;
    basketBody.add(new THREE.Mesh(basketBowlGeo, mats.clocheGlass));
    const bRim = new THREE.Mesh(basketRimGeo, mats.champagneGold);
    bRim.position.y = 0.35;
    basketBody.add(bRim);

    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2;
      const hc = new THREE.Mesh(hangerChainGeo, mats.champagneGold);
      hc.position.set(Math.cos(a) * 0.28, 0.72, Math.sin(a) * 0.28);
      hc.rotation.z = Math.cos(a) * 0.52;
      hc.rotation.x = -Math.sin(a) * 0.52;
      basketBody.add(hc);
    }

    // 篮内莹白北极铃兰簇 + 下垂冷翠常春藤（零亮粉！）
    const bCrown = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: 1.25,
      height: 0.78,
      depth: 1.15,
      layers: isSoftware ? 4 : 5,
      color: 0xf4fbff,
      swayAmp: 0.022,
      withShadow: false,
      seed: 853 + i * 19,
    });
    bCrown.position.y = 0.34;
    const bVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: i % 2 === 0 ? 'ivy' : 'wisteria',
      width: 1.05,
      height: 1.18,
      depth: 0.85,
      layers: 4,
      color: i % 2 === 0 ? 0xe0f4ea : 0xeaf2ff,
      swayAmp: 0.032,
      withShadow: false,
      seed: 881 + i * 23,
    });
    bVine.position.y = 0.30;
    basketBody.add(bCrown, bVine);

    pivot.add(basketBody);
    group.add(pivot);
    hangingBaskets.push({ pivot, crown: bCrown, vine: bVine, phase: i * 1.45 });
  }

  // ===========================================================================
  // 4. R7 穿透玻璃穹顶的冰白 × 暖晨金水雾光粒 + 雾化喷泉上升水雾薄纱（零每帧 GC）
  // ===========================================================================
  const sunbeamMotes = [];
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const beamConfigs = [
    { x: -5.8, y: 3.65, z: -1.65, w: 4.6, h: 5.2, d: 3.8, count: 54, rz: 0.18, seed: 911 },
    { x:  0.2, y: 3.85, z: -1.45, w: 5.2, h: 5.4, d: 4.2, count: 64, rz: 0.14, seed: 937 },
    { x:  6.0, y: 3.65, z: -1.65, w: 4.6, h: 5.2, d: 3.8, count: 54, rz: 0.18, seed: 967 },
  ];
  for (let i = 0; i < beamConfigs.length; i++) {
    const bc = beamConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(bc.count * moteDensity),
      width: bc.w,
      height: bc.h,
      depth: bc.d,
      colors: [0xf4fbff, 0xbae6fd, 0xfff3c4, 0xdbeafe],
      size: 21,
      opacity: 0.68,
      speed: 0.25,
      seed: bc.seed,
    });
    dm.position.set(bc.x, bc.y, bc.z);
    dm.rotation.set(0.28, 0, bc.rz);
    group.add(dm);
    sunbeamMotes.push(dm);
  }

  // 雾化喷泉周围轻盈上升的水雾薄纱精灵（零每帧分配）
  const mistVeils = [];
  if (glowTex) {
    const veilCount = isSoftware ? 10 : 18;
    for (let i = 0; i < veilCount; i++) {
      const vMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: i % 2 === 0 ? 0xe6f8ff : 0xf2fbff,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(vMat);
      const ang = (i / veilCount) * Math.PI * 2;
      const rad = 0.85 + (i % 4) * 0.48;
      sp.position.set(Math.cos(ang) * rad, 0.75, -3.2 + Math.sin(ang) * rad * 0.78);
      sp.scale.set(1.4, 1.1, 1);
      sp.renderOrder = 4;
      group.add(sp);
      mistVeils.push({
        sp,
        mat: vMat,
        ang,
        rad,
        phase: (i / veilCount) + (i % 3) * 0.17,
        speed: 0.16 + (i % 5) * 0.025,
        baseScale: 1.15 + (i % 4) * 0.34,
      });
    }
  }

  // ===========================================================================
  // 5. R8 新增 2 处原著感 [E] 微交互（克制轻小说质感，严格避开既有 5 交互与 2 出口 >= 1.8m）
  // ===========================================================================
  const state = {
    pedestalIdx: 0,
    pedestalPulse: 0,
    ainoIdx: 0,
    ainoPulse: 0,
  };

  const interactDefs = [
    {
      id: 'arctic_bellflower_pedestal',
      label: '轻嗅玉瓷台上的北极铃兰',
      prompt: '按 [E] 轻嗅成簇发光的北极铃兰花台',
      x: 2.45,
      z: 0.72,
      radius: 1.65,
      markerColor: 0xbae6fd,
      onInteract(api) {
        const msg = BELLFLOWER_PEDESTAL_NOTES[state.pedestalIdx % BELLFLOWER_PEDESTAL_NOTES.length];
        state.pedestalIdx++;
        state.pedestalPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xbaf2ff, intensity: 4.4, x: 2.45, y: 1.45, z: 1.82 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'aino_pruning_table',
      label: '查看艾诺的修剪工作台',
      prompt: '按 [E] 查看艾诺留在木台上的铜水壶与修剪笔记',
      x: -2.25,
      z: 1.15,
      radius: 1.65,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = AINO_TABLE_NOTES[state.ainoIdx % AINO_TABLE_NOTES.length];
        state.ainoIdx++;
        state.ainoPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 3.8, x: -2.35, y: 1.25, z: 2.28 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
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

  // ===========================================================================
  // 6. 零 GC 实时帧更新
  // ===========================================================================
  const lanternEnv = {
    sunFactor: 0.8,
    duskFactor: 0.28,
    nightFactor: 0.0,
    fogDensity: 0.0,
    windStrength: 0.22,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || lanternEnv;
    const windS = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const nightF = e.nightFactor || 0;
    const duskF = e.duskFactor || 0;

    // 6a. 挂灯柱柔和暖光呼吸（日间保底淡暖灯芯，黄昏与夜晚渐亮）
    lanternEnv.sunFactor = e.sunFactor || 0;
    lanternEnv.duskFactor = Math.max(duskF, 0.28);
    lanternEnv.nightFactor = nightF;
    lanternEnv.fogDensity = e.fogDensity || 0;
    lanternEnv.windStrength = windS;
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.9, lanternEnv);
    }

    // 6b. 英雄铃兰花台花茎微颤与冷白冰光脉动
    if (state.pedestalPulse > 0.001) {
      state.pedestalPulse = Math.max(0, state.pedestalPulse - safeDt * 0.62);
    }
    const pedWave = Math.sin(state.pedestalPulse * Math.PI);
    const swayAmt = 0.022 + windS * 0.028 + pedWave * 0.065;
    for (let i = 0; i < heroStemPivots.length; i++) {
      const hs = heroStemPivots[i];
      hs.pivot.rotation.x = hs.baseRx + Math.sin(elapsed * 1.65 + hs.phase) * swayAmt;
      hs.pivot.rotation.z = Math.cos(elapsed * 1.35 + hs.phase) * swayAmt * 0.72;
    }
    pedFoliageBase.sway(elapsed, 0.42 + pedWave * 0.65);

    const bellShimmer = 0.90 + 0.10 * Math.sin(elapsed * 2.5);
    mats.heroBellMat.emissiveIntensity = (0.56 + nightF * 0.52 + duskF * 0.16 + pedWave * 1.25) * bellShimmer;
    pedHaloMat.opacity = Math.min(0.76, (0.16 + nightF * 0.22 + pedWave * 0.44) * bellShimmer);
    const haloSc = 1.48 + pedWave * 0.58;
    pedHalo.scale.set(haloSc, haloSc, 1);

    // 6c. 艾诺工作台交互暖金微光与玻璃罩冷霜呼吸
    if (state.ainoPulse > 0.001) {
      state.ainoPulse = Math.max(0, state.ainoPulse - safeDt * 0.72);
      const aWave = Math.sin(state.ainoPulse * Math.PI);
      ledgerGlowMat.opacity = aWave * 0.46;
      const lSc = 1.28 + (1.0 - state.ainoPulse) * 0.42;
      ledgerGlow.scale.set(lSc, lSc * 0.85, 1);
    } else if (ledgerGlowMat.opacity > 0) {
      ledgerGlowMat.opacity = 0;
    }
    mats.clocheGlass.emissiveIntensity = 0.12 + nightF * 0.24 + 0.04 * Math.sin(elapsed * 1.9);

    // 6d. 高空悬垂水晶花篮舒缓摇摆
    const basketAmp = 0.016 + windS * 0.026;
    for (let i = 0; i < hangingBaskets.length; i++) {
      const hb = hangingBaskets[i];
      hb.pivot.rotation.z = Math.sin(elapsed * 0.92 + hb.phase) * basketAmp;
      hb.pivot.rotation.x = Math.cos(elapsed * 0.74 + hb.phase) * basketAmp * 0.55;
      hb.crown.sway(elapsed + hb.phase, 0.48);
      hb.vine.sway(elapsed + hb.phase, 0.62);
    }

    // 6e. 穿透穹顶的水雾光粒与雾化喷泉上升水雾薄纱
    for (let i = 0; i < sunbeamMotes.length; i++) {
      sunbeamMotes[i].update(safeDt, elapsed, e);
    }
    const veilAlphaBase = 0.14 + (e.sunFactor || 0) * 0.06 + nightF * 0.08 + (e.fogDensity || 0) * 0.10;
    for (let i = 0; i < mistVeils.length; i++) {
      const mv = mistVeils[i];
      const cyc = (elapsed * mv.speed + mv.phase) % 1.0;
      const spread = mv.rad * (0.78 + cyc * 0.58);
      const a = mv.ang + elapsed * 0.14;
      mv.sp.position.set(
        Math.cos(a) * spread,
        0.58 + cyc * 2.35,
        -3.2 + Math.sin(a) * spread * 0.78
      );
      const sc = mv.baseScale * (0.68 + cyc * 0.95);
      mv.sp.scale.set(sc, sc * 0.76, 1);
      mv.mat.opacity = Math.sin(cyc * Math.PI) * veilAlphaBase;
    }

    // 6f. 茶具热气、手札书签、外翼花钵与 2 处新增 [E] 地标更新
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.95);
    }
  }

  function dispose() {
    updaters.length = 0;
    lanternPosts.length = 0;
    heroStemPivots.length = 0;
    hangingBaskets.length = 0;
    sunbeamMotes.length = 0;
    mistVeils.length = 0;
    interactMarkers.length = 0;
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
