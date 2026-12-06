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
  const sz = 1024;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');

  const rc = document.createElement('canvas');
  rc.width = sz; rc.height = sz;
  const rctx = rc.getContext('2d');

  const rng = makeRng(20260417);

  // Ultra-fine light silver-gray marble grout base (#c2d0de)
  ctx.fillStyle = '#c2d0de';
  ctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#a4a4a4';
  rctx.fillRect(0, 0, sz, sz);

  // Natural fractal mineral clouding + broken hairline capillary veins (zero repeating toothpaste ribbons!)
  function drawNaturalMarble(x, y, size, palette) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, size, size);
    ctx.clip();

    // 1. Multi-octave soft mineral cloud drift washes (varied scales & aspect ratios per tile)
    for (let m = 0; m < 16; m++) {
      const mx = x + rng() * size;
      const my = y + rng() * size;
      const rx = size * (0.14 + rng() * 0.34);
      const ry = size * (0.08 + rng() * 0.22);
      const rot = rng() * Math.PI;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(rot);
      ctx.scale(rx, ry);
      const mg = ctx.createRadialGradient(0, 0, 0.08, 0, 0, 1.0);
      const cloudCol = palette.clouds[m % palette.clouds.length];
      mg.addColorStop(0.0, cloudCol);
      mg.addColorStop(0.65, cloudCol.replace(/[\d.]+\)$/, '0.04)'));
      mg.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Broken organic hairline capillary mineral veins (jittered random-walk micro-segments with natural gaps & forks)
    const veinCount = 5 + Math.floor(rng() * 4);
    for (let v = 0; v < veinCount; v++) {
      const col = palette.veins[v % palette.veins.length];
      let vx = x + rng() * size;
      let vy = y + rng() * size;
      let heading = rng() * Math.PI * 2;
      const steps = 14 + Math.floor(rng() * 14);
      const stepLen = 8 + rng() * 9;

      // Subtle discontinuous whisper-soft mineral feather along fracture path
      for (let s = 0; s < steps; s++) {
        heading += (rng() - 0.5) * 0.68;
        const nx = vx + Math.cos(heading) * stepLen;
        const ny = vy + Math.sin(heading) * stepLen;
        // Natural discontinuity breaks (skip ~22% of segments so veins fade & resume organically)
        if (rng() > 0.22) {
          ctx.strokeStyle = col.soft;
          ctx.lineWidth = 1.6 + rng() * 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(vx, vy);
          ctx.lineTo(nx, ny);
          ctx.stroke();

          ctx.strokeStyle = col.crisp;
          ctx.lineWidth = 0.45 + rng() * 0.85;
          ctx.beginPath();
          ctx.moveTo(vx + (rng() - 0.5) * 1.5, vy + (rng() - 0.5) * 1.5);
          ctx.lineTo(nx + (rng() - 0.5) * 1.5, ny + (rng() - 0.5) * 1.5);
          ctx.stroke();
        }
        // Occasional fine secondary capillary fork
        if (rng() > 0.78) {
          const fa = heading + (rng() > 0.5 ? 0.55 : -0.55) + (rng() - 0.5) * 0.3;
          const flen = 6 + rng() * 14;
          ctx.strokeStyle = col.crisp;
          ctx.lineWidth = 0.45 + rng() * 0.5;
          ctx.beginPath();
          ctx.moveTo(nx, ny);
          ctx.lineTo(nx + Math.cos(fa) * flen, ny + Math.sin(fa) * flen);
          ctx.stroke();
        }
        vx = nx;
        vy = ny;
      }
    }

    // 3. Delicate crystalline mineral micro-flecks
    for (let f = 0; f < 22; f++) {
      ctx.fillStyle = palette.fleck;
      ctx.fillRect(x + rng() * size, y + rng() * size, 1.2 + rng() * 1.5, 1.2 + rng() * 1.5);
    }
    ctx.restore();
  }

  // Alternating Snow-Porcelain White Marble & Peacock-Jade / Ice-Teal Natural Marble Tiles
  const tile = 256;
  const grout = 2;
  const whitePalette = {
    clouds: [
      'rgba(206, 220, 236, 0.20)',
      'rgba(246, 251, 255, 0.24)',
      'rgba(196, 212, 228, 0.16)',
      'rgba(222, 214, 198, 0.12)',
    ],
    veins: [
      { soft: 'rgba(154, 174, 196, 0.08)', crisp: 'rgba(132, 156, 180, 0.19)' },
      { soft: 'rgba(176, 190, 206, 0.07)', crisp: 'rgba(156, 174, 194, 0.16)' },
      { soft: 'rgba(196, 184, 156, 0.07)', crisp: 'rgba(178, 162, 128, 0.14)' },
    ],
    fleck: 'rgba(255, 255, 255, 0.26)',
  };
  const jadePalette = {
    clouds: [
      'rgba(92, 152, 158, 0.22)',
      'rgba(40, 86, 92, 0.20)',
      'rgba(132, 188, 192, 0.14)',
      'rgba(62, 118, 124, 0.18)',
    ],
    veins: [
      { soft: 'rgba(148, 202, 208, 0.09)', crisp: 'rgba(192, 228, 234, 0.20)' },
      { soft: 'rgba(34, 76, 82, 0.11)', crisp: 'rgba(24, 58, 64, 0.22)' },
      { soft: 'rgba(208, 228, 236, 0.08)', crisp: 'rgba(224, 240, 246, 0.18)' },
    ],
    fleck: 'rgba(210, 238, 242, 0.16)',
  };

  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const x = gx * tile + grout;
      const y = gy * tile + grout;
      const tw = tile - grout * 2;
      const isSnowMarble = (gx + gy) % 2 === 0;

      if (isSnowMarble) {
        const baseLum = 230 + Math.floor((rng() - 0.5) * 10);
        const grad = ctx.createLinearGradient(x, y, x + tw, y + tw);
        grad.addColorStop(0, `rgb(${baseLum - 2}, ${baseLum + 2}, ${Math.min(248, baseLum + 7)})`);
        grad.addColorStop(0.55, `rgb(${baseLum - 6}, ${baseLum - 1}, ${Math.min(246, baseLum + 5)})`);
        grad.addColorStop(1, `rgb(${baseLum - 3}, ${baseLum + 1}, ${Math.min(247, baseLum + 6)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, tw, tw);

        drawNaturalMarble(x, y, tw, whitePalette);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x + 2, y + 2, tw - 4, tw - 4);
        ctx.strokeStyle = 'rgba(182, 198, 216, 0.20)';
        ctx.lineWidth = 1.0;
        ctx.strokeRect(x + 12, y + 12, tw - 24, tw - 24);

        const rv = 132 + Math.floor(rng() * 28);
        rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rctx.fillRect(x, y, tw, tw);
      } else {
        const shift = Math.floor((rng() - 0.5) * 14);
        const r0 = 56 + Math.floor(shift * 0.4);
        const g0 = 104 + shift;
        const b0 = 108 + shift;
        const grad = ctx.createLinearGradient(x, y, x + tw, y + tw);
        grad.addColorStop(0, `rgb(${r0 + 5}, ${g0 + 9}, ${b0 + 10})`);
        grad.addColorStop(0.5, `rgb(${r0}, ${g0}, ${b0 + 3})`);
        grad.addColorStop(1, `rgb(${r0 - 5}, ${g0 - 7}, ${b0 - 4})`);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, tw, tw);

        drawNaturalMarble(x, y, tw, jadePalette);

        ctx.strokeStyle = 'rgba(218, 236, 244, 0.20)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 2, y + 2, tw - 4, tw - 4);
        ctx.strokeStyle = 'rgba(212, 198, 152, 0.18)';
        ctx.lineWidth = 1.0;
        ctx.strokeRect(x + 13, y + 13, tw - 26, tw - 26);

        const rv = 120 + Math.floor(rng() * 28);
        rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rctx.fillRect(x, y, tw, tw);
      }
    }
  }

  // Subtle satin honed-marble micro-roughness variation (no glossy slippery puddles!)
  for (let i = 0; i < 10; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const pr = 80 + rng() * 140;
    const g = rctx.createRadialGradient(px, py, 8, px, py, pr);
    g.addColorStop(0, 'rgba(118,118,118,0.22)');
    g.addColorStop(1, 'rgba(148,148,148,0)');
    rctx.fillStyle = g;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  const map = tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(7.5, 3.75);
  map.anisotropy = 8;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rc));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(7.5, 3.75);
  roughnessMap.anisotropy = 8;

  return { map, roughnessMap };
}

function createVictorianFiligreeTexture(THREE, tracker) {
  const w = 512, h = 160;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = '#dce8f4';
  ctx.fillStyle = '#d4e2f0';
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
  ctx.clearRect(0, 0, w, h);

  // Soft warm snow-ivory linen cloth body with subtle rollover & draped pleat shading
  const bodyH = h - 38;
  const baseGrad = ctx.createLinearGradient(0, 0, 0, bodyH);
  baseGrad.addColorStop(0.00, '#dfe5ef');
  baseGrad.addColorStop(0.16, '#f1f5fa');
  baseGrad.addColorStop(0.82, '#f7f9fc');
  baseGrad.addColorStop(1.00, '#eaeff6');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(10, 0, w - 20, bodyH);

  // Soft vertical cloth pleat shadow bands (banishes stiff flat white board!)
  for (let p = 0; p < 10; p++) {
    const px = 26 + p * ((w - 52) / 9);
    const foldGrad = ctx.createLinearGradient(px - 20, 0, px + 20, 0);
    foldGrad.addColorStop(0.0, 'rgba(128, 148, 178, 0.0)');
    foldGrad.addColorStop(0.5, 'rgba(128, 148, 178, 0.14)');
    foldGrad.addColorStop(1.0, 'rgba(128, 148, 178, 0.0)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(px - 20, 0, 40, bodyH);
  }

  // Delicate linen weave
  ctx.strokeStyle = 'rgba(156, 178, 206, 0.18)';
  ctx.lineWidth = 1;
  for (let x = 14; x < w - 14; x += 6) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, bodyH); ctx.stroke();
  }
  for (let y = 4; y < bodyH; y += 6) {
    ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(w - 10, y); ctx.stroke();
  }

  // Embroidered ice-blue & champagne-gold hem stitch lines
  ctx.strokeStyle = 'rgba(104, 162, 220, 0.76)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(16, bodyH - 20); ctx.lineTo(w - 16, bodyH - 20); ctx.stroke();
  ctx.strokeStyle = 'rgba(208, 180, 114, 0.84)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(16, bodyH - 12); ctx.lineTo(w - 16, bodyH - 12); ctx.stroke();

  // Crisp scalloped soft-edge Victorian lace trim along bottom edge
  const scallops = 20;
  const step = (w - 20) / scallops;
  for (let i = 0; i < scallops; i++) {
    const sx = 10 + (i + 0.5) * step;
    ctx.fillStyle = 'rgba(246, 250, 255, 0.96)';
    ctx.beginPath();
    ctx.arc(sx, bodyH + 2, step * 0.54, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(164, 186, 212, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Crisp lace eyelet perforation
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(sx, bodyH + step * 0.22, step * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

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

/** Graceful Arctic Bellflower leaf texture with parallel botanical veins & frost-sheen tip gradient */
function createBellflowerLeafTexture(THREE, tracker) {
  const w = 128, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Tapered graceful lance leaf mask
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.99);
  ctx.bezierCurveTo(w * 0.14, h * 0.78, w * 0.08, h * 0.34, w * 0.5, h * 0.02);
  ctx.bezierCurveTo(w * 0.92, h * 0.34, w * 0.86, h * 0.78, w * 0.5, h * 0.99);
  ctx.closePath();
  ctx.clip();

  // Rich emerald base -> vibrant conservatory jade -> frost-kissed pale tip
  const g = ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0.0, '#1e5c40');
  g.addColorStop(0.32, '#2e7c54');
  g.addColorStop(0.72, '#4ba070');
  g.addColorStop(0.92, '#7bc49a');
  g.addColorStop(1.0, '#c6ecdd');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle translucent longitudinal sheen across left/right blade halves
  const sideGrad = ctx.createLinearGradient(0, 0, w, 0);
  sideGrad.addColorStop(0.0, 'rgba(18, 56, 38, 0.24)');
  sideGrad.addColorStop(0.46, 'rgba(195, 245, 224, 0.16)');
  sideGrad.addColorStop(0.50, 'rgba(220, 252, 240, 0.36)');
  sideGrad.addColorStop(0.54, 'rgba(145, 215, 182, 0.12)');
  sideGrad.addColorStop(1.0, 'rgba(18, 56, 38, 0.24)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, w, h);

  // Parallel curving lily-of-the-valley leaf veins (signature botanical readability!)
  ctx.strokeStyle = 'rgba(204, 246, 228, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.98);
  ctx.lineTo(w * 0.5, h * 0.04);
  ctx.stroke();

  const veinOffsets = [-0.28, -0.17, -0.08, 0.08, 0.17, 0.28];
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(188, 238, 216, 0.28)';
  for (let v = 0; v < veinOffsets.length; v++) {
    const off = veinOffsets[v];
    ctx.beginPath();
    ctx.moveTo(w * (0.5 + off * 0.18), h * 0.96);
    ctx.bezierCurveTo(
      w * (0.5 + off * 1.12), h * 0.68,
      w * (0.5 + off * 1.05), h * 0.34,
      w * (0.5 + off * 0.12), h * 0.05
    );
    ctx.stroke();
  }
  ctx.restore();

  const tex = tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** 80+ leaf fine botanical trailing ivy spray texture (banishes rigid plastic diamonds on straight ropes!) */
function createTrailingIvySprayTexture(THREE, tracker) {
  const w = 512, h = 512;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const rng = makeRng(314159);
  const leafPalette = ['#235a3c', '#2e724c', '#3c885c', '#4fa070', '#69b887', '#8fd0a8'];

  // Draw 4 graceful arching & branching slender stems sweeping down across the card
  const stems = [
    { x0: w * 0.24, cx: w * 0.18, x1: w * 0.30, y1: h * 0.92, count: 22 },
    { x0: w * 0.46, cx: w * 0.54, x1: w * 0.42, y1: h * 0.96, count: 26 },
    { x0: w * 0.68, cx: w * 0.76, x1: w * 0.62, y1: h * 0.88, count: 22 },
    { x0: w * 0.84, cx: w * 0.80, x1: w * 0.88, y1: h * 0.72, count: 16 },
  ];

  function drawIvyLeaf(x, y, sz, angle, fillCol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    // Delicate 3-lobed heart-shaped English ivy silhouette
    ctx.moveTo(0, -sz * 0.35);
    ctx.bezierCurveTo(sz * 0.55, -sz * 0.55, sz * 0.92, -sz * 0.08, sz * 0.52, sz * 0.22);
    ctx.bezierCurveTo(sz * 0.62, sz * 0.55, sz * 0.22, sz * 0.75, 0, sz * 1.0);
    ctx.bezierCurveTo(-sz * 0.22, sz * 0.75, -sz * 0.62, sz * 0.55, -sz * 0.52, sz * 0.22);
    ctx.bezierCurveTo(-sz * 0.92, -sz * 0.08, -sz * 0.55, -sz * 0.55, 0, -sz * 0.35);
    ctx.closePath();
    ctx.fill();

    // Fine pale midrib & side veins
    ctx.strokeStyle = 'rgba(218, 248, 232, 0.34)';
    ctx.lineWidth = Math.max(0.8, sz * 0.07);
    ctx.beginPath();
    ctx.moveTo(0, -sz * 0.2);
    ctx.lineTo(0, sz * 0.78);
    ctx.moveTo(0, sz * 0.08);
    ctx.lineTo(sz * 0.34, sz * 0.24);
    ctx.moveTo(0, sz * 0.08);
    ctx.lineTo(-sz * 0.34, sz * 0.24);
    ctx.stroke();
    ctx.restore();
  }

  for (let s = 0; s < stems.length; s++) {
    const st = stems[s];
    ctx.strokeStyle = '#2d6245';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(st.x0, 6);
    ctx.quadraticCurveTo(st.cx, st.y1 * 0.52, st.x1, st.y1);
    ctx.stroke();

    // 86 total delicate leaves distributed naturally along stems (larger near top, tiny buds near tips)
    for (let i = 0; i < st.count; i++) {
      const t = 0.04 + (i / st.count) * 0.93;
      const omt = 1 - t;
      const sx = omt * omt * st.x0 + 2 * omt * t * st.cx + t * t * st.x1;
      const sy = 6 * omt * omt + 2 * omt * t * (st.y1 * 0.52) + t * t * st.y1;
      const side = i % 2 === 0 ? -1 : 1;
      const offset = (7 + rng() * 16) * (1.05 - t * 0.42);
      const lx = sx + side * offset + (rng() - 0.5) * 6;
      const ly = sy + (rng() - 0.5) * 8;
      const leafSz = (16 + rng() * 11) * (1.06 - t * 0.48);
      const ang = side * (0.45 + rng() * 0.55) + (rng() - 0.5) * 0.35;
      const palIdx = Math.min(leafPalette.length - 1, Math.floor(t * 2.4 + rng() * 3.8));

      // Tiny petiole connecting leaf to stem
      ctx.strokeStyle = 'rgba(46, 108, 72, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(lx, ly);
      ctx.stroke();

      drawIvyLeaf(lx, ly, leafSz, ang, leafPalette[palIdx]);

      // Occasional tiny frost-white blossom bud nestled in spray
      if (rng() > 0.84) {
        ctx.fillStyle = 'rgba(232, 246, 255, 0.86)';
        ctx.beginPath();
        ctx.arc(lx + side * 4, ly + 5, 3.2 + rng() * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Natural rich conservatory humus & dappled moss bed texture (banishes uniform billiard-table felt!) */
function createVelvetMossGroundTexture(THREE, tracker) {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  const rng = makeRng(77123);

  ctx.fillStyle = '#2c3d30';
  ctx.fillRect(0, 0, sz, sz);

  const soilMossCols = [
    'rgba(52, 86, 62, 0.52)',
    'rgba(66, 112, 78, 0.44)',
    'rgba(38, 52, 40, 0.56)',
    'rgba(82, 132, 96, 0.34)',
    'rgba(46, 36, 28, 0.38)',
  ];
  for (let i = 0; i < 240; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const r = 6 + rng() * 20;
    const g = ctx.createRadialGradient(px, py, 1, px, py, r);
    g.addColorStop(0, soilMossCols[i % soilMossCols.length]);
    g.addColorStop(1, 'rgba(44, 61, 48, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 2);
  return tex;
}

/** Soft feathered botanical grass blades & clover groundcover tuft texture (breaks rigid flowerbed box edges!) */
function createGroundcoverTuftTexture(THREE, tracker) {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  const rng = makeRng(44921);

  const bladeCols = ['#275c3e', '#34754e', '#448e61', '#58a877', '#72c292'];
  // Arching feathery conservatory grass blades fanning naturally from bottom base
  for (let i = 0; i < 38; i++) {
    const bx = sz * (0.14 + rng() * 0.72);
    const lean = (bx / sz - 0.5) * 120 + (rng() - 0.5) * 58;
    const h = sz * (0.38 + rng() * 0.54);
    const tipX = bx + lean;
    const tipY = sz - h;
    const bw = 4.5 + rng() * 5.0;
    ctx.fillStyle = bladeCols[Math.floor(rng() * bladeCols.length)];
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.5, sz);
    ctx.quadraticCurveTo(bx + lean * 0.36 - bw * 0.35, sz - h * 0.56, tipX, tipY);
    ctx.quadraticCurveTo(bx + lean * 0.36 + bw * 0.35, sz - h * 0.56, bx + bw * 0.5, sz);
    ctx.closePath();
    ctx.fill();
  }

  // Soft 3-leaf conservatory clover rosettes nestled along lower/mid tuft
  const cloverCols = ['#388456', '#4ba06c', '#63ba84'];
  for (let k = 0; k < 14; k++) {
    const cx = sz * (0.14 + rng() * 0.72);
    const cy = sz * (0.48 + rng() * 0.42);
    const r = 8 + rng() * 7;
    const col = cloverCols[k % cloverCols.length];
    ctx.fillStyle = col;
    for (let p = 0; p < 3; p++) {
      const a = (p / 3) * Math.PI * 2 + rng() * 0.4;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72, r * 0.68, r * 0.56, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(218, 250, 230, 0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Airy baby's-breath (满天星) & ice-blue forget-me-not (勿忘我) micro-blossom cluster texture */
function createMicroBlossomTexture(THREE, tracker) {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  const rng = makeRng(82107);

  // Delicate branching hair-thin stems
  const tips = [];
  ctx.strokeStyle = '#3b8259';
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  for (let b = 0; b < 14; b++) {
    const sx = sz * (0.34 + rng() * 0.32);
    const tx = sz * (0.10 + rng() * 0.80);
    const ty = sz * (0.10 + rng() * 0.62);
    const mx = (sx + tx) * 0.5 + (rng() - 0.5) * 28;
    const my = (sz + ty) * 0.52;
    ctx.beginPath();
    ctx.moveTo(sx, sz - 2);
    ctx.quadraticCurveTo(mx, my, tx, ty);
    ctx.stroke();
    tips.push([tx, ty], [mx + (rng() - 0.5) * 16, my - 10]);
  }

  // Dainty 5-petal ice-blue forget-me-nots & pure-white baby's-breath florets
  for (let i = 0; i < tips.length; i++) {
    const [fx, fy] = tips[i];
    const isBlue = i % 3 === 0;
    const r = isBlue ? (6.5 + rng() * 3.5) : (4.5 + rng() * 3.0);
    const col = isBlue ? '#b6e2fe' : '#f7fbff';
    ctx.fillStyle = col;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 + rng() * 0.3;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * r * 0.55, fy + Math.sin(a) * r * 0.55, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isBlue ? '#fef08a' : '#dbeafe';
    ctx.beginPath();
    ctx.arc(fx, fy, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** High-craft embossed pinnate conservatory fern frond alpha texture (banishes sawtooth fishbone 3D triangles!) */
function createPinnateFernFrondTexture(THREE, tracker) {
  const w = 256, h = 512;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Tapering central rachis stem (bottom y=506 -> tip y=14)
  const stemGrad = ctx.createLinearGradient(0, h, 0, 0);
  stemGrad.addColorStop(0.0, '#205538');
  stemGrad.addColorStop(0.55, '#3b8d5c');
  stemGrad.addColorStop(1.0, '#7ed0a0');
  ctx.strokeStyle = stemGrad;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h - 4);
  ctx.quadraticCurveTo(w * 0.52, h * 0.48, w * 0.5, 14);
  ctx.stroke();

  // 22 pairs of soft organic veined pinnae tapering gracefully from base to curling apex
  const pairs = 22;
  for (let i = 0; i < pairs; i++) {
    const t = 0.06 + (i / (pairs - 1)) * 0.90; // 0.06 base -> 0.96 apex
    const py = h * (1.0 - t);
    const px = w * 0.5 + Math.sin(t * Math.PI) * 3.0;
    // Graceful diamond-lance frond envelope
    const env = Math.sin(Math.pow(Math.max(0, t), 0.72) * Math.PI) * (1.05 - 0.16 * t);
    const len = w * (0.08 + env * 0.40);
    const pw = 6.0 + env * 7.8;

    const rCol = Math.round(36 + t * 52);
    const gCol = Math.round(108 + t * 76);
    const bCol = Math.round(68 + t * 52);
    const fillBase = `rgb(${rCol},${gCol},${bCol})`;
    const fillTip = `rgb(${Math.min(220, rCol + 42)},${Math.min(242, gCol + 44)},${Math.min(218, bCol + 38)})`;

    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(px, py);
      const sweepAng = side * (0.28 + t * 0.34);
      ctx.rotate(-sweepAng);

      const g = ctx.createLinearGradient(0, 0, side * len, 0);
      g.addColorStop(0, fillBase);
      g.addColorStop(0.75, fillTip);
      g.addColorStop(1, '#bcecd2');
      ctx.fillStyle = g;

      // Smooth organically lobed pinna leaflet
      ctx.beginPath();
      ctx.moveTo(0, -pw * 0.36);
      ctx.bezierCurveTo(side * len * 0.35, -pw * 0.72, side * len * 0.78, -pw * 0.48, side * len, -pw * 0.08);
      ctx.bezierCurveTo(side * len * 0.78, pw * 0.48, side * len * 0.35, pw * 0.62, 0, pw * 0.36);
      ctx.closePath();
      ctx.fill();

      // Delicate central costa highlight & fine embossed sub-veins
      ctx.strokeStyle = 'rgba(220, 252, 236, 0.36)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * len * 0.90, -pw * 0.04);
      ctx.stroke();

      ctx.restore();
    });
  }

  const tex = tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Delicate multi-leaf veined English ivy cluster card texture (banishes giant untextured plastic green triangles!) */
function createIvyClusterCardTexture(THREE, tracker) {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  const rng = makeRng(61803);

  function paintIvy(x, y, s, rot, colA, colB) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const g = ctx.createLinearGradient(0, -s * 0.35, 0, s);
    g.addColorStop(0, colA);
    g.addColorStop(1, colB);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.36);
    ctx.bezierCurveTo(s * 0.60, -s * 0.56, s * 0.96, -s * 0.04, s * 0.52, s * 0.24);
    ctx.bezierCurveTo(s * 0.62, s * 0.56, s * 0.22, s * 0.78, 0, s * 1.0);
    ctx.bezierCurveTo(-s * 0.22, s * 0.78, -s * 0.62, s * 0.56, -s * 0.52, s * 0.24);
    ctx.bezierCurveTo(-s * 0.96, -s * 0.04, -s * 0.60, -s * 0.56, 0, -s * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 250, 232, 0.44)';
    ctx.lineWidth = Math.max(0.9, s * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.22); ctx.lineTo(0, s * 0.82);
    ctx.moveTo(0, s * 0.08); ctx.lineTo(s * 0.38, s * 0.24);
    ctx.moveTo(0, s * 0.08); ctx.lineTo(-s * 0.38, s * 0.24);
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = '#2d6847';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(128, 246);
  ctx.bezierCurveTo(116, 174, 146, 108, 126, 36);
  ctx.stroke();

  const specs = [
    [66, 174, 38, -1.05, '#256140', '#499d6d'],
    [190, 170, 38, 1.05, '#256140', '#499d6d'],
    [90, 142, 42, -0.58, '#2f784f', '#5bb480'],
    [168, 138, 42, 0.56, '#2f784f', '#5bb480'],
    [128, 130, 44, 0.04, '#348155', '#64be89'],
    [74, 92, 34, -0.82, '#3d9060', '#74cc98'],
    [182, 92, 34, 0.80, '#3d9060', '#74cc98'],
    [104, 62, 32, -0.34, '#4aa270', '#89daa9'],
    [152, 60, 32, 0.36, '#4aa270', '#89daa9'],
    [128, 36, 28, 0.0, '#5bb482', '#a8e6c2'],
    [126, 198, 40, -0.08, '#22593a', '#3f8a5e'],
  ];
  for (let i = 0; i < specs.length; i++) {
    const [lx, ly, ls, lr, ca, cb] = specs[i];
    paintIvy(lx + (rng() - 0.5) * 6, ly + (rng() - 0.5) * 6, ls, lr, ca, cb);
  }

  const tex = tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Soft feathered contact shadow texture for Sylvia's boots */
function createPlayerContactShadowTex(THREE, tracker) {
  const sz = 128;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  const g = ctx.createRadialGradient(sz * 0.5, sz * 0.5, 4, sz * 0.5, sz * 0.5, sz * 0.48);
  g.addColorStop(0.0, 'rgba(22, 38, 58, 0.88)');
  g.addColorStop(0.38, 'rgba(26, 44, 68, 0.56)');
  g.addColorStop(0.72, 'rgba(30, 50, 76, 0.18)');
  g.addColorStop(1.0, 'rgba(30, 50, 76, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/* ============================================================================
 * Pass 2 Shared Geometries for Articulated 3D Arctic Bellflowers (北极铃兰)
 * ============================================================================ */
function mergePlacedGeos(THREE, baseGeo, transforms) {
  const srcPos = baseGeo.attributes.position;
  const srcNorm = baseGeo.attributes.normal;
  const srcUv = baseGeo.attributes.uv;
  const srcIdx = baseGeo.index;
  const vCount = srcPos.count;
  const positions = new Float32Array(vCount * transforms.length * 3);
  const normals = new Float32Array(vCount * transforms.length * 3);
  const uvs = srcUv ? new Float32Array(vCount * transforms.length * 2) : null;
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
      positions[(vOff + i) * 3] = Number.isFinite(v.x) ? v.x : 0;
      positions[(vOff + i) * 3 + 1] = Number.isFinite(v.y) ? v.y : 0;
      positions[(vOff + i) * 3 + 2] = Number.isFinite(v.z) ? v.z : 0;
      if (srcNorm) {
        n.fromBufferAttribute(srcNorm, i).applyMatrix3(nMat);
        if (n.lengthSq() > 1e-8) n.normalize();
        else n.set(0, 1, 0);
        normals[(vOff + i) * 3] = n.x;
        normals[(vOff + i) * 3 + 1] = n.y;
        normals[(vOff + i) * 3 + 2] = n.z;
      }
      if (srcUv && uvs) {
        const ux = srcUv.getX(i);
        const uy = srcUv.getY(i);
        uvs[(vOff + i) * 2] = Number.isFinite(ux) ? ux : 0;
        uvs[(vOff + i) * 2 + 1] = Number.isFinite(uy) ? uy : 0;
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
  if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  if (!srcNorm) merged.computeVertexNormals();
  return merged;
}

function createBellflowerSharedGeos(THREE, tracker) {
  // 1. Delicate translucent lily-of-the-valley blossom bell (refined ~1/2 scale, 16-seg smooth flared cup with 6-petal fluted rim!)
  const bellPts = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.017, -0.008),
    new THREE.Vector2(0.036, -0.026),
    new THREE.Vector2(0.048, -0.056),
    new THREE.Vector2(0.052, -0.078),
    new THREE.Vector2(0.058, -0.095),
    new THREE.Vector2(0.050, -0.091),
  ];
  const bellGeo = tracker.geo(new THREE.LatheGeometry(bellPts, 16));
  // Subtle 6-petal fluted scallop along lower bell rim for botanical delicacy
  const bPos = bellGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const by = bPos.getY(i);
    const bz = bPos.getZ(i);
    if (by < -0.068) {
      const ang = Math.atan2(bz, bx);
      const rimT = Math.min(1, (-by - 0.068) / 0.028);
      const flute = Math.cos(ang * 6.0);
      const radBoost = 1.0 + flute * 0.09 * rimT;
      bPos.setXYZ(i, bx * radBoost, by - flute * 0.006 * rimT, bz * radBoost);
    }
  }
  bellGeo.computeVertexNormals();

  // 2. Slender gracefully curled lance leaf (with UV preserved for parallel veined gradient texture — zero thick garlic leaves!)
  const leafGeo = tracker.geo(new THREE.PlaneGeometry(0.145, 0.64, 4, 9));
  const lPos = leafGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const x = lPos.getX(i);
    const y = lPos.getY(i); // -0.32 to +0.32
    const t = Math.max(0, Math.min(1, (y + 0.32) / 0.64));
    const widthProfile = Math.sin(Math.pow(t, 0.68) * Math.PI) * (0.95 - 0.12 * t);
    const nx = x * widthProfile * 1.06;
    // Graceful S-curl arch outward with delicate V-rib crease & gently drooping tip
    const archZ = Math.pow(t, 1.75) * 0.34 + Math.abs(nx) * 0.16 + Math.sin(t * Math.PI * 1.2) * 0.025;
    const ny = t * 0.60 - Math.pow(t, 3.1) * 0.13;
    lPos.setXYZ(i, nx, ny, archZ);
  }
  leafGeo.computeVertexNormals();

  // 3. Slender S-curved arching bellflower stem (CatmullRomCurve3, delicate 8.2mm radius)
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(-0.02, 0.24, 0.04),
    new THREE.Vector3(0.04, 0.54, 0.14),
    new THREE.Vector3(0.10, 0.72, 0.32),
    new THREE.Vector3(0.15, 0.70, 0.52),
  ]);
  const stemGeo = tracker.geo(new THREE.TubeGeometry(stemCurve, 18, 0.0082, 6, false));

  // Pre-sampled anchor points along upper S-arch for 6 gracefully graduated drooping bells
  const bellAnchors = [0.40, 0.52, 0.64, 0.76, 0.88, 0.99].map((t) => stemCurve.getPoint(t));

  // 4. Tiny glowing crystal stamen bead inside each bell
  const stamenGeo = tracker.geo(new THREE.OctahedronGeometry(0.014, 0));

  // 5. Pre-merged 6-bell & 6-stamen cluster geometries for ultra-fast GPU rendering at 60 FPS
  const dummy = new THREE.Object3D();
  const bellMatrices = [];
  const stamenMatrices = [];
  bellAnchors.forEach((pt, b) => {
    // Larger blossoms lower on the raceme, delicate buds toward the tip
    const bSc = 1.06 - b * 0.09;
    const hangDrop = 0.020 * bSc;
    dummy.position.set(pt.x + 0.006, pt.y - hangDrop, pt.z + 0.012);
    dummy.rotation.set(0.10 + b * 0.03, 0, -0.10 - b * 0.025);
    dummy.scale.setScalar(bSc);
    dummy.updateMatrix();
    bellMatrices.push(dummy.matrix.clone());

    dummy.position.set(pt.x + 0.012, pt.y - hangDrop - 0.062 * bSc, pt.z + 0.014);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(bSc);
    dummy.updateMatrix();
    stamenMatrices.push(dummy.matrix.clone());
  });
  const stemBellsGeo = tracker.geo(mergePlacedGeos(THREE, bellGeo, bellMatrices));
  const stemStamensGeo = tracker.geo(mergePlacedGeos(THREE, stamenGeo, stamenMatrices));

  // 6. Slender inner upright sheathing leaf for airy multi-layered Arctic Bellflower rosettes
  const innerLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.105, 0.74, 4, 9));
  const ilPos = innerLeafGeo.attributes.position;
  for (let i = 0; i < ilPos.count; i++) {
    const x = ilPos.getX(i);
    const y = ilPos.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.37) / 0.74));
    const widthProfile = Math.sin(Math.pow(t, 0.75) * Math.PI);
    const nx = x * widthProfile * 1.02;
    const archZ = Math.pow(t, 2.0) * 0.24 + Math.abs(nx) * 0.18;
    const ny = t * 0.71 - Math.pow(t, 3.2) * 0.09;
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
  // Bottom-to-top closed double-wall 32-seg smooth lotus-bell profile (outward-facing normals — zero backface culling!)
  const wallT = Math.max(0.016, radius * 0.055);
  const pts = [
    new THREE.Vector2(radius * 0.99, -0.012),
    new THREE.Vector2(radius, 0.008),
    new THREE.Vector2(radius * 0.94, height * 0.14),
    new THREE.Vector2(radius * 0.80, height * 0.34),
    new THREE.Vector2(radius * 0.60, height * 0.58),
    new THREE.Vector2(radius * 0.42, height * 0.78),
    new THREE.Vector2(radius * 0.28, height * 0.92),
    new THREE.Vector2(radius * 0.22, height),
    new THREE.Vector2(Math.max(0.05, radius * 0.22 - wallT), height),
    new THREE.Vector2(Math.max(0.06, radius * 0.28 - wallT), height * 0.90),
    new THREE.Vector2(radius * 0.42 - wallT, height * 0.76),
    new THREE.Vector2(radius * 0.60 - wallT, height * 0.56),
    new THREE.Vector2(radius * 0.80 - wallT, height * 0.32),
    new THREE.Vector2(radius * 0.94 - wallT, height * 0.12),
    new THREE.Vector2(radius - wallT, 0.002),
    new THREE.Vector2(radius - wallT * 0.45, -0.016),
    new THREE.Vector2(radius * 0.99, -0.012),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  // Subtle 12-petal scalloped lotus fluting along the lower frosted-glass skirt
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    if (py < height * 0.44) {
      const ang = Math.atan2(pz, px);
      const skirtT = Math.max(0, Math.min(1, (height * 0.44 - py) / (height * 0.44)));
      const flute = Math.cos(ang * 12.0);
      const scaleR = 1.0 + flute * 0.032 * skirtT;
      pos.setXYZ(i, px * scaleR, py - flute * 0.009 * skirtT, pz * scaleR);
    }
  }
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
  // Substantial forged cast-iron spandrel bracket lying in the YZ plane: origin at column capital corner,
  // sweeping upward (+Y) and outward (+Z) with solid C/S volute coils & bossed filigree medallion!
  const parts = [];
  const tempGeos = [];
  const pushPart = (g, mat = null) => {
    tempGeos.push(g);
    parts.push({ geo: g, matrix: mat });
  };

  // 1. Primary concave diagonal arch strut (solid forged cast-iron profile)
  const chordCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0.0, 0.02),
    new THREE.Vector3(0, 0.78, 0.42),
    new THREE.Vector3(0, 1.38, 1.42)
  );
  pushPart(new THREE.TubeGeometry(chordCurve, 18, 0.064, 8, false));

  // 2. Vertical wall rail & top beam rail framing the spandrel triangle
  const vRail = new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.4, 0));
  const hRail = new THREE.LineCurve3(new THREE.Vector3(0, 1.4, 0), new THREE.Vector3(0, 1.4, 1.42));
  pushPart(new THREE.TubeGeometry(vRail, 6, 0.052, 8, false));
  pushPart(new THREE.TubeGeometry(hRail, 6, 0.052, 8, false));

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
  pushPart(new THREE.TubeGeometry(sScroll, 24, 0.044, 8, false));

  // 4. Tight inner lower C-volute spiral
  const cScroll = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.76, 0.08),
    new THREE.Vector3(0, 1.06, 0.14),
    new THREE.Vector3(0, 1.28, 0.34),
    new THREE.Vector3(0, 1.24, 0.54),
    new THREE.Vector3(0, 1.08, 0.44),
  ]);
  pushPart(new THREE.TubeGeometry(cScroll, 16, 0.038, 7, false));

  // 5. Outer upper C-scroll near beam shoulder
  const uScroll = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.32, 0.78),
    new THREE.Vector3(0, 1.35, 1.12),
    new THREE.Vector3(0, 1.22, 1.24),
    new THREE.Vector3(0, 1.14, 1.08),
  ]);
  pushPart(new THREE.TubeGeometry(uScroll, 12, 0.036, 7, false));

  // 6. Central solid wrought-iron filigree medallion ring + raised boss
  const ringGeo = new THREE.TorusGeometry(0.18, 0.038, 8, 20);
  const ringM = new THREE.Matrix4().makeRotationY(Math.PI * 0.5);
  ringM.setPosition(0, 0.98, 0.46);
  pushPart(ringGeo, ringM);
  const bossSphere = new THREE.SphereGeometry(0.068, 10, 8);
  const bossM = new THREE.Matrix4().makeTranslation(0, 0.98, 0.46);
  pushPart(bossSphere, bossM);

  const merged = mergeGeosArray(THREE, parts);
  tempGeos.forEach((g) => g.dispose());
  return tracker.geo(merged);
}

function createCurvedIvyLeafGeo(THREE, tracker) {
  // Compact deeply cupped 3D botanical ivy spray card preserving full UVs (zero flat pale edge sticking out!)
  const g = new THREE.PlaneGeometry(0.36, 0.38, 3, 4);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.19) / 0.38));
    const taper = 0.86 + 0.18 * Math.sin(t * Math.PI);
    const cupZ = Math.pow(t, 1.60) * 0.12 + (x * x) * 0.62;
    pos.setXYZ(i, x * taper, t * 0.38, cupZ);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
}

function createSculptedRoseGeo(THREE, tracker) {
  // Authentic 4-whorl cupped white rose rosette (21 curved petals + warm-pearl rose-heart vertex shading!)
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
    { count: 4, rad: 0.009, tilt: 0.14, sc: 0.48, yOff: 0.032, phase: 0.55 },
    { count: 5, rad: 0.021, tilt: 0.34, sc: 0.68, yOff: 0.024, phase: 0.20 },
    { count: 6, rad: 0.038, tilt: 0.64, sc: 0.90, yOff: 0.012, phase: 0.85 },
    { count: 6, rad: 0.057, tilt: 0.98, sc: 1.08, yOff: 0.000, phase: 0.15 },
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
  // Subtle champagne-pearl / soft ice-blue shadow inside the rose heart -> luminous snow-white outer petal tips
  const mPos = merged.attributes.position;
  const cols = new Float32Array(mPos.count * 3);
  for (let i = 0; i < mPos.count; i++) {
    const rx = mPos.getX(i);
    const ry = mPos.getY(i);
    const rz = mPos.getZ(i);
    const radial = Math.min(1, Math.hypot(rx, rz) / 0.125);
    const tipT = Math.min(1, Math.max(0, ry / 0.12));
    const mixT = Math.min(1, radial * 0.74 + tipT * 0.36);
    cols[i * 3] = 0.84 + 0.16 * mixT;
    cols[i * 3 + 1] = 0.87 + 0.13 * mixT;
    cols[i * 3 + 2] = 0.92 + 0.08 * mixT;
  }
  merged.setAttribute('color', new THREE.BufferAttribute(cols, 3));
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
  // Soft cupped Alpine Snow Lotus (雪莲): 3 gracefully cupped rings of rounded-ovate translucent petals + basal green leaf rosette!
  const petal = new THREE.PlaneGeometry(0.18, 0.24, 4, 5);
  const pPos = petal.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i);
    const y = pPos.getY(i);
    const u = x / 0.09; // -1..1
    const t = Math.max(0, Math.min(1, (y + 0.12) / 0.24));
    // Soft broad spoon-ovate lotus petal silhouette (goodbye rigid origami starfish!)
    const width = Math.sin(Math.pow(t, 0.54) * Math.PI) * (0.94 + 0.12 * Math.sin(t * Math.PI));
    const nx = x * width * 1.08;
    const ny = t * 0.23;
    // Deep gentle inward spoon cup curving softly upward around the lotus heart
    const cupZ = (u * u) * 0.038 * Math.sin(t * Math.PI) - Math.pow(t, 2.0) * 0.055 + t * 0.028;
    pPos.setXYZ(i, nx, ny, cupZ);
  }
  petal.computeVertexNormals();

  const dummy = new THREE.Object3D();
  const mats = [];
  const rings = [
    { count: 10, rad: 0.044, tilt: 0.80, sc: 1.08, y: 0.016, phase: 0.0 },
    { count: 8,  rad: 0.032, tilt: 0.52, sc: 0.90, y: 0.036, phase: 0.39 },
    { count: 6,  rad: 0.020, tilt: 0.26, sc: 0.72, y: 0.054, phase: 0.82 },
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

  // Lush basal green leaf rosette grounding every snow lotus softly into the flowerbed!
  const bLeaf = new THREE.PlaneGeometry(0.16, 0.28, 3, 4);
  const blPos = bLeaf.attributes.position;
  for (let i = 0; i < blPos.count; i++) {
    const x = blPos.getX(i);
    const y = blPos.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.14) / 0.28));
    const w = Math.sin(Math.pow(t, 0.62) * Math.PI);
    blPos.setXYZ(i, x * w * 1.12, t * 0.26, Math.pow(t, 1.55) * 0.05 + Math.abs(x) * 0.15);
  }
  bLeaf.computeVertexNormals();
  const leafMats = [];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + 0.22;
    dummy.position.set(Math.cos(a) * 0.032, 0.008, Math.sin(a) * 0.032);
    dummy.rotation.set(0, -a + Math.PI * 0.5, 0);
    dummy.rotateX(1.24 + (k % 2) * 0.10);
    dummy.scale.setScalar(0.95 + (k % 3) * 0.10);
    dummy.updateMatrix();
    leafMats.push(dummy.matrix.clone());
  }
  const leafRosetteGeo = tracker.geo(mergePlacedGeos(THREE, bLeaf, leafMats));
  bLeaf.dispose();

  // Soft domed crystalline golden-ice lotus heart crown
  const corePts = [
    new THREE.Vector2(0.005, 0.02),
    new THREE.Vector2(0.064, 0.05),
    new THREE.Vector2(0.074, 0.10),
    new THREE.Vector2(0.052, 0.14),
    new THREE.Vector2(0.006, 0.16),
  ];
  const coreGeo = tracker.geo(new THREE.LatheGeometry(corePts, 14));
  return { petalsGeo, coreGeo, leafRosetteGeo };
}

function createFernFrondGeo(THREE, tracker) {
  // Gracefully arching curved pinnate fern frond ribbon preserving clean UVs for embossed alpha frond texture!
  const g = new THREE.PlaneGeometry(0.48, 1.28, 4, 12);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); // -0.24..0.24
    const y = pos.getY(i); // -0.64..0.64
    const t = Math.max(0, Math.min(1, (y + 0.64) / 1.28)); // 0 base -> 1 tip
    // Graceful botanical S-arch: rises steeply then cascades outward with delicate tip droop & midrib V-cup
    const ny = Math.sin(t * Math.PI * 0.72) * 0.78 - Math.pow(t, 2.8) * 0.22;
    const nz = Math.pow(t, 1.32) * 1.06 + Math.abs(x) * 0.18;
    const nx = x * (0.85 + 0.20 * Math.sin(t * Math.PI));
    pos.setXYZ(i, nx, ny, nz);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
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

        // Dawn / Dusk / Night blended sky outside the conservatory glass (controlled luminance — zero white blowout)
        vec3 dawnTop = vec3(0.28, 0.54, 0.84);
        vec3 dawnHor = vec3(0.68, 0.82, 0.94);
        vec3 duskTop = vec3(0.18, 0.21, 0.44);
        vec3 duskHor = vec3(0.92, 0.62, 0.50);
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
        vec3 cloudCol = mix(vec3(0.86, 0.92, 0.97), vec3(0.96, 0.78, 0.68), uDusk);
        cloudCol = mix(cloudCol, vec3(0.30, 0.42, 0.66), uNight);
        col = mix(col, cloudCol, cloud * cloudBand * 0.24);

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
    color: 0xe3edf7,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    roughness: 0.38,
    metalness: 0.24,
  }));
  const whiteIronTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbdbe9,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    roughness: 0.40,
    metalness: 0.22,
  }));
  const darkIronMullionMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa4bcd4,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
    roughness: 0.36,
    metalness: 0.34,
  }));

  const carvedMarbleRaw = worldTex?.carvedMarble?.() || null;
  const baseCarvedMarbleTex = (carvedMarbleRaw && typeof carvedMarbleRaw.clone === 'function')
    ? carvedMarbleRaw
    : (carvedMarbleRaw?.map && typeof carvedMarbleRaw.map.clone === 'function' ? carvedMarbleRaw.map : null);
  const carvedMarbleNormSrc = carvedMarbleRaw?.userData?.normalMap || carvedMarbleRaw?.normalMap || worldTex?.normals?.marble || null;
  const carvedMarbleRoughSrc = carvedMarbleRaw?.userData?.roughnessMap || carvedMarbleRaw?.roughnessMap || worldTex?.roughness?.marble || null;

  const marbleWallTex = cloneRepeatTex(baseCarvedMarbleTex, 2.5, 1.5);
  const marbleWallNorm = cloneRepeatTex(carvedMarbleNormSrc, 2.5, 1.5);
  const marbleWallRough = cloneRepeatTex(carvedMarbleRoughSrc, 2.5, 1.5);

  const whiteStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe5eef6,
    ...(marbleWallTex ? { map: marbleWallTex } : {}),
    ...(marbleWallNorm ? { normalMap: marbleWallNorm, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
    ...(marbleWallRough ? { roughnessMap: marbleWallRough } : {}),
    roughness: 0.50,
    metalness: 0.06,
  }));

  const marbleCopingTex = cloneRepeatTex(baseCarvedMarbleTex, 2, 2);
  const marbleNorm = cloneRepeatTex(carvedMarbleNormSrc, 2, 2);
  const marbleRough = cloneRepeatTex(carvedMarbleRoughSrc, 2, 2);
  const carvedCopingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xecf3fa,
    ...(marbleCopingTex ? { map: marbleCopingTex } : {}),
    ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.26, 0.26) } : {}),
    ...(marbleRough ? { roughnessMap: marbleRough } : {}),
    roughness: 0.44,
    metalness: 0.07,
  }));
  const recessedPanelTex = cloneRepeatTex(baseCarvedMarbleTex, 2, 1);
  const recessedPanelNorm = cloneRepeatTex(carvedMarbleNormSrc, 2, 1);
  const recessedPanelRough = cloneRepeatTex(carvedMarbleRoughSrc, 2, 1);
  const recessedStonePanelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd0deec,
    ...(recessedPanelTex ? { map: recessedPanelTex } : {}),
    ...(recessedPanelNorm ? { normalMap: recessedPanelNorm, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
    ...(recessedPanelRough ? { roughnessMap: recessedPanelRough } : {}),
    roughness: 0.56,
    metalness: 0.06,
  }));
  const velvetMossTex = createVelvetMossGroundTexture(THREE, tracker);
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x89ba98,
    map: velvetMossTex,
    roughness: 0.92,
    metalness: 0.01,
  }));
  const brassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8b668,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.16, 0.16) } : {}),
    roughness: 0.26,
    metalness: 0.86,
    clearcoat: 0.50,
    clearcoatRoughness: 0.18,
  }));
  const antiqueBronzeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x625444,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.20, 0.20) } : {}),
    roughness: 0.34,
    metalness: 0.82,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
  }));
  const copperPotMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc27650,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.14, 0.14) } : {}),
    roughness: 0.24,
    metalness: 0.86,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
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

  // 1C. Conservatory Ground & Snow-Porcelain × Peacock-Jade Marble Mosaic Floor (wide x ∈ [-28, 28], z ∈ [-15, 7])
  const pavingTex = createConservatoryPavingTextures(THREE, tracker);
  const floorNorm = resolveNormalTex(null, 'marble', 9.5, 4.75);
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8fc,
    map: pavingTex.map,
    roughnessMap: pavingTex.roughnessMap,
    ...(floorNorm ? { normalMap: floorNorm, normalScale: new THREE.Vector2(0.14, 0.14) } : {}),
    roughness: 0.64,
    metalness: 0.04,
  }));
  const mainFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(58, 24)), floorMat);
  mainFloor.rotation.x = -Math.PI * 0.5;
  mainFloor.position.set(0, 0, -4.0);
  mainFloor.receiveShadow = true;
  group.add(mainFloor);

  // Solid 3D beveled low snow-marble stepped pedestal beneath central fountain (flat horizontal rim seats steam valve cleanly!)
  const ivyClusterTex = createIvyClusterCardTexture(THREE, tracker);
  const inlayMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6eff8,
    ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.16, 0.16) } : {}),
    roughness: 0.36,
    metalness: 0.08,
  }));
  const inlayGoldRingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcc07a,
    roughness: 0.30,
    metalness: 0.78,
  }));
  const fountainPedestalStep = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(3.02, 0.000),
      new THREE.Vector2(3.01, 0.046),
      new THREE.Vector2(2.96, 0.064),
      new THREE.Vector2(2.50, 0.064),
      new THREE.Vector2(2.44, 0.056),
    ], 48)),
    inlayMat
  );
  fountainPedestalStep.position.set(0, 0, -3.2);
  fountainPedestalStep.receiveShadow = true;
  const fountainPedestalGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.95, 0.014, 8, 48)), inlayGoldRingMat);
  fountainPedestalGoldRim.rotation.x = Math.PI * 0.5;
  fountainPedestalGoldRim.position.set(0, 0.062, -3.2);
  const walkwayBorderBackL = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 11.6, 0.11, 0.24, 0.028), carvedCopingMat);
  walkwayBorderBackL.position.set(-9.2, 0.055, -2.72);
  const walkwayBorderBackR = walkwayBorderBackL.clone();
  walkwayBorderBackR.position.x = 9.2;
  group.add(fountainPedestalStep, fountainPedestalGoldRim, walkwayBorderBackL, walkwayBorderBackR);

  // Soft feathered dual-layer contact shadow grounding Sylvia's boots (follows env.playerX / env.playerZ in real time!)
  const playerShadowTex = createPlayerContactShadowTex(THREE, tracker);
  const playerShadowGroup = new THREE.Group();
  playerShadowGroup.position.set(0, 0, 1.15);
  const playerShadowOuter = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.06, 0.56)),
    tracker.mat(new THREE.MeshBasicMaterial({
      map: playerShadowTex,
      transparent: true,
      opacity: 0.40,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }))
  );
  playerShadowOuter.rotation.x = -Math.PI * 0.5;
  playerShadowOuter.position.y = 0.012;
  playerShadowOuter.renderOrder = 2;
  const playerShadowCore = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.58, 0.30)),
    tracker.mat(new THREE.MeshBasicMaterial({
      map: playerShadowTex,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }))
  );
  playerShadowCore.rotation.x = -Math.PI * 0.5;
  playerShadowCore.position.y = 0.014;
  playerShadowCore.renderOrder = 2;
  playerShadowGroup.add(playerShadowOuter, playerShadowCore);
  group.add(playerShadowGroup);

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
  const rearBaySpokeGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.022, 4.2, 6));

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

    // Ornate forged cast-iron scrollwork spandrel bracket under each vault rib shoulder
    if (Math.abs(rx) <= 20) {
      const vaultBracket = new THREE.Mesh(scrollBracketGeo, whiteIronTrimMat);
      vaultBracket.position.set(rx, 4.82, -11.02);
      vaultBracket.scale.setScalar(isMajor ? 1.14 : 0.88);
      group.add(vaultBracket);
    }

    // Intermediate roof glazing ribs & clean rear glass mullions (conflicting semicircular bayArch/bayOculus/2D lace strips REMOVED!)
    if (idx < ribXs.length - 1) {
      const nextRx = ribXs[idx + 1];
      for (let sub = 1; sub <= 3; sub++) {
        const subX = rx + (nextRx - rx) * (sub / 4);
        const subRib = new THREE.Mesh(fineMullionRibGeo, darkIronMullionMat);
        subRib.position.x = subX;
        group.add(subRib);

        // Rear glazed wall slender vertical mullion bars tucked cleanly behind Gothic arches
        const vMull = new THREE.Mesh(rearBaySpokeGeo, darkIronMullionMat);
        vMull.position.set(subX, 3.65, -11.24);
        group.add(vMull);
      }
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

        // Victorian fine silver-white glazing bars (muntins)
        vec2 gUv = fract(vUv * uGridScale);
        float barX = smoothstep(0.032, 0.010, min(gUv.x, 1.0 - gUv.x));
        float barY = smoothstep(0.038, 0.012, min(gUv.y, 1.0 - gUv.y));
        float muntin = max(barX, barY);

        // Crystal-clear sky sheen reflected on curved glass (low opacity so exterior cedar painting & arches stay razor-crisp!)
        vec3 dawnTint = vec3(0.52, 0.70, 0.88);
        vec3 duskTint = vec3(0.92, 0.68, 0.58);
        vec3 nightTint = vec3(0.36, 0.56, 0.90);
        float wSum = max(0.001, uSun + uDusk + uNight);
        vec3 glassCol = (dawnTint * uSun + duskTint * uDusk + nightTint * uNight) / wSum;

        // Ultra-subtle condensation sheen along lowest rim only
        float mist = smoothstep(0.24, 0.0, vUv.y) * 0.06;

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
          vec2 dVec = vec2((f.x - dropX) * 1.9, (f.y - dropY) * 1.1);
          float bead = exp(-dot(dVec, dVec) * 42.0);
          float trailMask = smoothstep(dropY, dropY + 0.38, f.y) * smoothstep(dropY + 0.42, dropY + 0.04, f.y);
          float trail = exp(-pow((f.x - dropX) * 9.5, 2.0)) * trailMask * 0.45;
          float sp = hash21(cell + 19.7);
          float ripple = smoothstep(0.06, 0.0, abs(length(f - vec2(0.5)) - fract(uTime * 0.9 + sp) * 0.42)) * 0.28;
          rainHighlight = (bead * 1.25 + trail + ripple) * clamp(uRain, 0.0, 1.2);
        }

        // Subtle iridescent prism sheen when greenhouse rainbow is active
        vec3 prismCol = vec3(
          0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 0.8),
          0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 0.8 + 2.1),
          0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 0.8 + 4.2)
        );
        glassCol = mix(glassCol, prismCol, uRainbowGlow * 0.14);

        vec3 finalCol = glassCol + vec3(0.84, 0.92, 0.98) * (fresnel * 0.14 + rainHighlight * 0.65 + uFlash * 0.40);
        finalCol = mix(finalCol, vec3(0.82, 0.88, 0.94), muntin * 0.72);

        float alpha = clamp(0.05 + fresnel * 0.10 + mist + rainHighlight * 0.34 + muntin * 0.46, 0.04, 0.68);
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

  // 1G. Four Soft Morning Tyndall Volumetric Shafts Slanting Gracefully Top-Left -> Bottom-Right (rz > 0 tilts +Y left, -Y right!)
  const shaftConfigs = [
    { x: -8.6, y: 5.8, z: -4.4, rx: 0.14, rz: 0.42, topR: 0.54, botR: 1.65, h: 13.8 },
    { x: -2.8, y: 6.0, z: -4.8, rx: 0.15, rz: 0.39, topR: 0.64, botR: 1.92, h: 14.0 },
    { x:  3.0, y: 5.9, z: -4.5, rx: 0.15, rz: 0.40, topR: 0.60, botR: 1.82, h: 13.8 },
    { x:  8.8, y: 5.7, z: -4.1, rx: 0.14, rz: 0.43, topR: 0.52, botR: 1.60, h: 13.4 },
  ];
  const domeShafts = shaftConfigs.map((cfg) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: cfg.topR,
      botR: cfg.botR,
      height: cfg.h,
      color: 0xe6f1ff,
      opacity: 0.068,
      readabilityBoost: 0.72,
      streakIntensity: 1.15,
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
      // Right exit -> Memorial Grove: multi-leaf veined ivy spray cards + 3D white rose rosettes (zero solid green triangles!)
      const doorIvyMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xeefcf4,
        map: ivyClusterTex,
        transparent: true,
        alphaTest: 0.22,
        roughness: 0.52,
        side: THREE.DoubleSide,
      }));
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

  // Helper: hollow 4-rail beveled stone coping frame exposing true recessed planting soil trough!
  function addHollowCopingFrame(parent, cx, yCenter, cz, outerW, outerD, copH, railW) {
    const halfD = outerD * 0.5 - railW * 0.5;
    const halfW = outerW * 0.5 - railW * 0.5;
    const innerSpanD = Math.max(0.24, outerD - railW * 2 + 0.02);
    const fbGeo = createBeveledBoxGeo(THREE, tracker, outerW, copH, railW, 0.032);
    const lrGeo = createBeveledBoxGeo(THREE, tracker, railW, copH, innerSpanD, 0.032);
    const frontRail = new THREE.Mesh(fbGeo, carvedCopingMat);
    frontRail.position.set(cx, yCenter, cz + halfD);
    frontRail.receiveShadow = true;
    const backRail = new THREE.Mesh(fbGeo, carvedCopingMat);
    backRail.position.set(cx, yCenter, cz - halfD);
    backRail.receiveShadow = true;
    const leftRail = new THREE.Mesh(lrGeo, carvedCopingMat);
    leftRail.position.set(cx - halfW, yCenter, cz);
    leftRail.receiveShadow = true;
    const rightRail = new THREE.Mesh(lrGeo, carvedCopingMat);
    rightRail.position.set(cx + halfW, yCenter, cz);
    rightRail.receiveShadow = true;
    parent.add(frontRail, backRail, leftRail, rightRail);
  }

  function buildTerracedFlowerbedWing(side) {
    const wg = new THREE.Group();
    const tiers = [
      { w: 10.6, h: 0.42, d: 2.35, z: -4.15, xOff: 8.6 },
      { w: 10.2, h: 0.86, d: 2.45, z: -6.55, xOff: 8.8 },
      { w: 9.8, h: 1.32, d: 2.25, z: -9.05, xOff: 9.0 },
    ];
    tiers.forEach((tr) => {
      const cx = side * tr.xOff;
      // Beveled ashlar planter body + molded base plinth + HOLLOW 4-rail stone coping frame + recessed humus soil (top = tr.h + 0.08, 3cm below coping rim tr.h + 0.11!)
      const plinth = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, tr.w + 0.16, 0.12, tr.d + 0.16, 0.028), carvedCopingMat);
      plinth.position.set(cx, 0.06, tr.z);
      const wall = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, tr.w, tr.h, tr.d, 0.04), whiteStoneMat);
      wall.position.set(cx, tr.h * 0.5, tr.z);
      wall.receiveShadow = true;
      wall.castShadow = true;
      addHollowCopingFrame(wg, cx, tr.h + 0.04, tr.z, tr.w + 0.24, tr.d + 0.24, 0.14, 0.22);
      const soil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(tr.w - 0.14, 0.10, tr.d - 0.14)), soilMat);
      soil.position.set(cx, tr.h + 0.03, tr.z);
      soil.receiveShadow = true;
      wg.add(plinth, wall, soil);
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

  // Rear symmetrical semicircular terraced bed wrapping cleanly BEHIND the central fountain (0.67m clearance & 100% supports both snow lotuses!)
  const rearTier1 = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(3.95, 4.10, 0.52, 28, 1, false, Math.PI * 0.52, Math.PI * 0.96)),
    whiteStoneMat
  );
  rearTier1.position.set(0, 0.26, -6.2);
  rearTier1.receiveShadow = true;
  const rearTier1Rim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(4.02, 0.09, 8, 28, Math.PI * 0.96)),
    carvedCopingMat
  );
  rearTier1Rim.rotation.set(Math.PI * 0.5, 0, Math.PI * 1.02);
  rearTier1Rim.position.set(0, 0.54, -6.2);
  // Rich mossy soil surface capping rearTier1 top (banishes stark white concrete top!)
  const rearTier1Soil = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(3.86, 28, Math.PI * 0.02, Math.PI * 0.96)),
    soilMat
  );
  rearTier1Soil.rotation.x = -Math.PI * 0.5;
  rearTier1Soil.position.set(0, 0.54, -6.2);
  rearTier1Soil.receiveShadow = true;
  // Sealed beveled stone front chords closing the partial-cylinder front V-edges cleanly
  [-1, 1].forEach((side) => {
    const chordWall = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 3.98, 0.52, 0.18, 0.025), whiteStoneMat);
    chordWall.position.set(side * 1.97, 0.26, -6.325);
    chordWall.rotation.y = side * 0.0634;
    const chordCoping = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 4.04, 0.10, 0.24, 0.024), carvedCopingMat);
    chordCoping.position.set(side * 1.97, 0.54, -6.325);
    chordCoping.rotation.y = side * 0.0634;
    group.add(chordWall, chordCoping);
  });

  const rearTier2 = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 8.6, 0.96, 2.5, 0.045), whiteStoneMat);
  rearTier2.position.set(0, 0.48, -9.4);
  rearTier2.receiveShadow = true;
  addHollowCopingFrame(group, 0, 0.99, -9.4, 8.9, 2.78, 0.15, 0.24);
  const rearSoil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.48, 0.10, 2.36)), soilMat);
  rearSoil.position.set(0, 0.99, -9.4);
  rearSoil.receiveShadow = true;
  group.add(rearTier1, rearTier1Rim, rearTier1Soil, rearTier2, rearSoil);
  // Carved pilasters & gold rosettes on rearTier2 facade (unique, zero duplicate slab from near.js!)
  const rearPilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.80, 0.08));
  const rearMedGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.046, 0.018, 12));
  rearMedGeo.rotateX(Math.PI * 0.5);
  for (let p = -2; p <= 2; p++) {
    const pil = new THREE.Mesh(rearPilGeo, carvedCopingMat);
    pil.position.set(p * 1.95, 0.48, -8.13);
    const med = new THREE.Mesh(rearMedGeo, brassMat);
    med.position.set(p * 1.95, 0.52, -8.08);
    group.add(pil, med);
  }

  // Lush multi-layered organic botanical bed groundcover (banishes flat dark-green pool-table slabs!)
  // Layer 1: Soft undulating moss cushions recessed cleanly inside stone coping + Layer 2: ~460 volumetric feathered grass/clover tufts
  // + Layer 3: ~240 airy white baby's-breath & ice-blue forget-me-not micro-blossom sprays!
  {
    const mossMoundGeo = tracker.geo(new THREE.SphereGeometry(0.32, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52));
    mossMoundGeo.scale(1.22, 0.22, 0.98);
    const mossMoundMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.01,
    }));
    // All mossZones inset >= 0.35m behind inner front coping edge (>= 0.57m behind outer stone rim) so ZERO moss clips or floats over stone!
    const mossZones = [
      { minX: -13.35, maxX: -3.85, minZ: -4.95, maxZ: -3.45, y: 0.49, n: 54 },
      { minX: -13.35, maxX: -4.25, minZ: -7.38, maxZ: -5.80, y: 0.93, n: 40 },
      { minX: -13.35, maxX: -4.65, minZ: -9.75, maxZ: -8.38, y: 1.39, n: 32 },
      { minX:   3.85, maxX: 13.35, minZ: -4.95, maxZ: -3.45, y: 0.49, n: 54 },
      { minX:   4.25, maxX: 13.35, minZ: -7.38, maxZ: -5.80, y: 0.93, n: 40 },
      { minX:   4.65, maxX: 13.35, minZ: -9.75, maxZ: -8.38, y: 1.39, n: 32 },
      { minX:  -3.75, maxX:  3.75, minZ: -10.20, maxZ: -8.62, y: 1.03, n: 24 },
    ];
    // Include rearTier1 semicircular moss cushions
    const rearArcMossCount = 26;
    const totalMoss = mossZones.reduce((acc, z) => acc + z.n, 0) + rearArcMossCount;
    const mossInst = new THREE.InstancedMesh(mossMoundGeo, mossMoundMat, totalMoss);
    const mossDummy = new THREE.Object3D();
    const mossColor = new THREE.Color();
    const mossPalette = [0x4c8a64, 0x5d9d74, 0x417d5a, 0x69ab82, 0x52926c];
    let mIdx = 0;
    mossZones.forEach((zone) => {
      for (let i = 0; i < zone.n; i++) {
        const mx = zone.minX + rng() * (zone.maxX - zone.minX);
        const mz = zone.minZ + rng() * (zone.maxZ - zone.minZ);
        mossDummy.position.set(mx, zone.y, mz);
        mossDummy.rotation.set((rng() - 0.5) * 0.10, rng() * Math.PI * 2, (rng() - 0.5) * 0.10);
        mossDummy.scale.set(0.68 + rng() * 0.72, 0.70 + rng() * 0.58, 0.62 + rng() * 0.52);
        mossDummy.updateMatrix();
        mossInst.setMatrixAt(mIdx, mossDummy.matrix);
        mossColor.setHex(mossPalette[mIdx % mossPalette.length]).offsetHSL((rng() - 0.5) * 0.02, (rng() - 0.5) * 0.05, (rng() - 0.5) * 0.05);
        mossInst.setColorAt(mIdx, mossColor);
        mIdx++;
      }
    });
    for (let i = 0; i < rearArcMossCount; i++) {
      const a = Math.PI * (0.08 + (i / (rearArcMossCount - 1)) * 0.84);
      const r = 1.65 + rng() * 1.82;
      mossDummy.position.set(Math.cos(a) * r, 0.535, -6.2 - Math.sin(a) * r);
      mossDummy.rotation.set(0, rng() * Math.PI * 2, 0);
      mossDummy.scale.set(0.74 + rng() * 0.58, 0.72 + rng() * 0.45, 0.66 + rng() * 0.50);
      mossDummy.updateMatrix();
      mossInst.setMatrixAt(mIdx, mossDummy.matrix);
      mossColor.setHex(mossPalette[mIdx % mossPalette.length]);
      mossInst.setColorAt(mIdx, mossColor);
      mIdx++;
    }
    mossInst.instanceMatrix.needsUpdate = true;
    if (mossInst.instanceColor) mossInst.instanceColor.needsUpdate = true;
    mossInst.receiveShadow = true;
    group.add(mossInst);

    // Volumetric 3-plane crossed feathered grass & clover tuft geometry (UVs now preserved via mergePlacedGeos!)
    const tuftBlade = new THREE.PlaneGeometry(0.56, 0.34, 2, 2);
    tuftBlade.translate(0, 0.16, 0);
    const tbPos = tuftBlade.attributes.position;
    for (let i = 0; i < tbPos.count; i++) {
      const ty = tbPos.getY(i);
      const tf = Math.max(0, Math.min(1, ty / 0.34));
      tbPos.setZ(i, Math.pow(tf, 1.6) * 0.06);
    }
    tuftBlade.computeVertexNormals();
    const tuftMats = [];
    const td = new THREE.Object3D();
    for (let k = 0; k < 3; k++) {
      td.position.set(0, 0, 0);
      td.rotation.set(0.14, (k / 3) * Math.PI, 0);
      td.scale.setScalar(1.0);
      td.updateMatrix();
      tuftMats.push(td.matrix.clone());
    }
    const crossTuftGeo = tracker.geo(mergePlacedGeos(THREE, tuftBlade, tuftMats));
    tuftBlade.dispose();

    const tuftTex = createGroundcoverTuftTexture(THREE, tracker);
    const tuftMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4fff8,
      map: tuftTex,
      transparent: true,
      alphaTest: 0.22,
      roughness: 0.62,
      metalness: 0.01,
      side: THREE.DoubleSide,
    }));

    const microTex = createMicroBlossomTexture(THREE, tracker);
    const microMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: microTex,
      transparent: true,
      alphaTest: 0.22,
      roughness: 0.48,
      metalness: 0.01,
      side: THREE.DoubleSide,
    }));

    const tuftCoords = [];
    const microCoords = [];
    const bedDefList = [
      { minX: -13.65, maxX: -3.55, minZ: -5.12, maxZ: -3.22, frontZ: -3.14, y: 0.49, n: 88, edgeN: 26, mN: 44 },
      { minX: -13.65, maxX: -3.95, minZ: -7.56, maxZ: -5.56, frontZ: -5.48, y: 0.93, n: 64, edgeN: 20, mN: 34 },
      { minX: -13.65, maxX: -4.35, minZ: -9.96, maxZ: -8.16, frontZ: -8.08, y: 1.39, n: 44, edgeN: 14, mN: 24 },
      { minX:   3.55, maxX: 13.65, minZ: -5.12, maxZ: -3.22, frontZ: -3.14, y: 0.49, n: 88, edgeN: 26, mN: 44 },
      { minX:   3.95, maxX: 13.65, minZ: -7.56, maxZ: -5.56, frontZ: -5.48, y: 0.93, n: 64, edgeN: 20, mN: 34 },
      { minX:   4.35, maxX: 13.65, minZ: -9.96, maxZ: -8.16, frontZ: -8.08, y: 1.39, n: 44, edgeN: 14, mN: 24 },
      { minX:  -4.05, maxX:  4.05, minZ: -10.42, maxZ: -8.38, frontZ: -8.30, y: 1.03, n: 34, edgeN: 12, mN: 22 },
    ];
    bedDefList.forEach((bd) => {
      for (let i = 0; i < bd.n; i++) {
        tuftCoords.push([
          bd.minX + rng() * (bd.maxX - bd.minX),
          bd.y,
          bd.minZ + rng() * (bd.maxZ - bd.minZ),
          0.78 + rng() * 0.56,
          0.0,
        ]);
      }
      // Front-edge foliage tufts rooted inside soil trough, gently arching toward inner stone lip
      for (let i = 0; i < bd.edgeN; i++) {
        const ex = bd.minX + (i / Math.max(1, bd.edgeN - 1)) * (bd.maxX - bd.minX) + (rng() - 0.5) * 0.22;
        tuftCoords.push([ex, bd.y + 0.01, bd.frontZ, 0.80 + rng() * 0.42, 0.24 + rng() * 0.14]);
      }
      for (let i = 0; i < bd.mN; i++) {
        const isEdge = i % 3 === 0;
        const mx = bd.minX + rng() * (bd.maxX - bd.minX);
        const mz = isEdge ? (bd.frontZ - 0.02) : (bd.minZ + rng() * (bd.maxZ - bd.minZ));
        microCoords.push([mx, bd.y + 0.02, mz, 0.84 + rng() * 0.50, isEdge ? 0.20 : 0.05]);
      }
    });
    // Rear semicircle bed lush tufts + spilling rim tufts + forget-me-nots
    for (let i = 0; i < 34; i++) {
      const a = Math.PI * (0.06 + (i / 33) * 0.88);
      const r = 1.60 + rng() * 2.02;
      tuftCoords.push([Math.cos(a) * r, 0.535, -6.2 - Math.sin(a) * r, 0.84 + rng() * 0.45, 0.12]);
      if (i % 2 === 0) {
        microCoords.push([Math.cos(a) * (r * 0.92), 0.55, -6.2 - Math.sin(a) * (r * 0.92), 0.90 + rng() * 0.40, 0.10]);
      }
    }

    const tuftInst = new THREE.InstancedMesh(crossTuftGeo, tuftMat, tuftCoords.length);
    const tuftPalette = [0xdffce9, 0xcff7de, 0xe8fff1, 0xc5f0d6];
    tuftCoords.forEach(([tx, ty, tz, sc, tiltX], idx) => {
      mossDummy.position.set(tx, ty, tz);
      mossDummy.rotation.set(tiltX, rng() * Math.PI * 2, (rng() - 0.5) * 0.16);
      mossDummy.scale.set(sc, sc * (0.85 + rng() * 0.45), sc);
      mossDummy.updateMatrix();
      tuftInst.setMatrixAt(idx, mossDummy.matrix);
      mossColor.setHex(tuftPalette[idx % tuftPalette.length]).offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * 0.05);
      tuftInst.setColorAt(idx, mossColor);
    });
    tuftInst.instanceMatrix.needsUpdate = true;
    if (tuftInst.instanceColor) tuftInst.instanceColor.needsUpdate = true;
    group.add(tuftInst);

    const microInst = new THREE.InstancedMesh(crossTuftGeo, microMat, microCoords.length);
    microCoords.forEach(([mx, my, mz, sc, tiltX], idx) => {
      mossDummy.position.set(mx, my, mz);
      mossDummy.rotation.set(tiltX, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
      mossDummy.scale.set(sc * 0.92, sc * (0.95 + rng() * 0.45), sc * 0.92);
      mossDummy.updateMatrix();
      microInst.setMatrixAt(idx, mossDummy.matrix);
    });
    microInst.instanceMatrix.needsUpdate = true;
    group.add(microInst);
  }

  /* --------------------------------------------------------------------------
   * PASS 2: 再精细化 — 46 株 3D 北极铃兰花海、自然抛物线 80 叶常春藤、立体缠绕花架、透明水幕喷泉、雪瓷花艺台、藤蔓长椅
   * -------------------------------------------------------------------------- */

  // 2A. 46 Articulated 3D Arctic Bellflower Clusters (北极铃兰 — Refined Delicate Translucent Pearly Bells + Veined Slender Leaves!)
  const bfGeos = createBellflowerSharedGeos(THREE, tracker);
  const bfLeafTex = createBellflowerLeafTexture(THREE, tracker);
  const bfLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bfLeafTex,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.44,
    metalness: 0.03,
    side: THREE.DoubleSide,
  }));
  const bfStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4da874,
    roughness: 0.48,
  }));
  const bfStamenMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe6f8ff,
  }));

  // Carefully curated 46-cluster layout across all 3 tiers + rear crescent + 4 carved stone corner urns (aligned precisely to recessed soil tops!)
  const bellflowerCoords = [
    // Left Tier 1 (soil top = 0.50)
    [-3.7, 0.50, -3.55, 1.06], [-4.5, 0.50, -3.95, 0.98], [-5.3, 0.50, -3.55, 1.08],
    [-6.2, 0.50, -4.15, 1.00], [-7.1, 0.50, -3.65, 0.96], [-8.0, 0.50, -4.25, 1.04],
    [-9.2, 0.50, -3.75, 1.00], [-10.4, 0.50, -4.25, 0.96], [-11.6, 0.50, -3.75, 1.02],
    [-12.8, 0.50, -4.15, 0.92],
    // Left Tier 2 (soil top = 0.94)
    [-4.2, 0.94, -6.05, 1.08], [-5.6, 0.94, -6.65, 1.02], [-7.0, 0.94, -6.15, 1.10],
    [-8.6, 0.94, -6.75, 1.02], [-10.2, 0.94, -6.20, 1.06], [-11.8, 0.94, -6.70, 0.98],
    // Left Tier 3 (soil top = 1.40)
    [-4.8, 1.40, -8.85, 1.10], [-6.8, 1.40, -9.15, 1.06], [-9.2, 1.40, -8.75, 1.04],
    [-11.6, 1.40, -9.05, 1.00],
    // Central Rear Crescent behind Fountain (rearSoil top = 1.04)
    [-2.8, 1.04, -8.85, 1.06], [-1.3, 1.04, -9.25, 1.12], [0.0, 1.04, -8.75, 1.14],
    [1.4, 1.04, -9.20, 1.10], [2.9, 1.04, -8.85, 1.06],
    // Right Tier 1 (soil top = 0.50)
    [3.7, 0.50, -3.60, 1.04], [4.6, 0.50, -4.05, 1.00], [5.5, 0.50, -3.55, 1.08],
    [6.5, 0.50, -4.15, 0.98], [7.5, 0.50, -3.65, 1.02], [8.8, 0.50, -4.25, 0.96],
    [10.2, 0.50, -3.75, 1.04], [11.5, 0.50, -4.20, 0.98], [12.8, 0.50, -3.80, 0.94],
    // Right Tier 2 (soil top = 0.94)
    [4.4, 0.94, -6.10, 1.06], [6.0, 0.94, -6.65, 1.02], [7.8, 0.94, -6.15, 1.08],
    [9.6, 0.94, -6.70, 1.02], [11.4, 0.94, -6.20, 1.04],
    // Right Tier 3 (soil top = 1.40)
    [5.2, 1.40, -8.85, 1.08], [7.6, 1.40, -9.15, 1.06], [10.4, 1.40, -8.85, 1.04],
    // 4 Carved Stone Corner Urn Accent Bellflowers
    [-3.25, 1.44, -3.15, 0.84], [-13.95, 1.44, -3.15, 0.82],
    [3.25, 1.44, -3.15, 0.84], [13.95, 1.44, -3.15, 0.82],
  ];

  const bellflowerClusters = [];
  // Batch all slender veined basal leaves across all 46 clusters into ONE InstancedMesh
  const bfLeafInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bfLeafTex,
    transparent: true,
    alphaTest: 0.24,
    roughness: 0.44,
    metalness: 0.03,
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

    // Individual pearly translucent milky-white / pale-ice-blue bell material (refined low base glow, radiant during 霜萤齐放!)
    const bellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4faff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.24,
      roughness: 0.18,
      metalness: 0.02,
      clearcoat: 0.92,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    }));

    // 4–5 slender curled veined emerald basal leaves (collected into instanced batch)
    const leafCount = 4 + (idx % 2);
    for (let l = 0; l < leafCount; l++) {
      const lyaw = baseYaw + (l / leafCount) * Math.PI * 2 + (rng() - 0.5) * 0.42;
      tmpLeafObj.position.set(bx, by, bz);
      tmpLeafObj.rotation.set(0.10 + rng() * 0.16, lyaw, (rng() - 0.5) * 0.10);
      const lsc = sc * (0.82 + rng() * 0.28);
      tmpLeafObj.scale.set(lsc, lsc, lsc);
      tmpLeafObj.updateMatrix();
      leafMatsList.push(tmpLeafObj.matrix.clone());
      tmpCol.setHex(0xe8fff2).offsetHSL((rng() - 0.5) * 0.02, (rng() - 0.5) * 0.04, (rng() - 0.5) * 0.06);
      leafColsList.push(tmpCol.clone());
    }

    // 2–3 slender S-arched stems per cluster, each hanging 6 delicate graduated bells (rich airy sea of blossoms!)
    const stemPivot = new THREE.Group();
    const stemsCount = idx % 2 === 0 ? 2 : (idx % 5 === 0 ? 3 : 2);
    const subStems = [];
    for (let st = 0; st < stemsCount; st++) {
      const subStem = new THREE.Group();
      subStem.rotation.y = st * ((Math.PI * 2) / stemsCount) + (rng() - 0.5) * 0.5;
      const stSc = 0.84 + st * 0.11 + (rng() - 0.5) * 0.10;
      subStem.scale.setScalar(stSc);
      const stemMesh = new THREE.Mesh(bfGeos.stemGeo, bfStemMat);
      const bellsMesh = new THREE.Mesh(bfGeos.stemBellsGeo, bellMat);
      const stamensMesh = new THREE.Mesh(bfGeos.stemStamensGeo, bfStamenMat);
      subStem.add(stemMesh, bellsMesh, stamensMesh);
      stemPivot.add(subStem);
      subStems.push(subStem);
    }
    cg.add(stemPivot);

    // Subtle micro halo sprite over clusters (quiet by default, blossoms radiantly during 霜萤齐放!)
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xb6ecff,
      transparent: true,
      opacity: 0.04,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0.06, 0.58, 0.22);
    halo.scale.set(0.88, 0.88, 1);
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

  // Secondary slender upright sheathing leaves for graceful botanical rosette silhouette
  const innerLeafMatsList = [];
  const innerLeafColsList = [];
  bellflowerCoords.forEach(([bx, by, bz, sc], idx) => {
    for (let l = 0; l < 2; l++) {
      const lyaw = (idx * 1.17) + l * Math.PI + (rng() - 0.5) * 0.55;
      tmpLeafObj.position.set(bx, by + 0.01, bz);
      tmpLeafObj.rotation.set(0.05 + rng() * 0.08, lyaw, 0);
      const lsc = sc * (0.76 + rng() * 0.22);
      tmpLeafObj.scale.set(lsc, lsc, lsc);
      tmpLeafObj.updateMatrix();
      innerLeafMatsList.push(tmpLeafObj.matrix.clone());
      tmpCol.setHex(0xdffcef).offsetHSL((rng() - 0.5) * 0.02, 0.02, (rng() - 0.5) * 0.05);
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

  // 2A-2. 26 Soft Cupped Arctic Snow Lotuses (雪莲) with Basal Green Leaf Rosettes (Corner Urns keep ONLY Bellflowers — zero clipping!)
  const snowLotusGeos = createSnowLotusGeo(THREE, tracker);
  const snowLotusPetalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf0f8ff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.16,
    roughness: 0.22,
    metalness: 0.02,
    clearcoat: 0.84,
    clearcoatRoughness: 0.16,
    side: THREE.DoubleSide,
  }));
  const snowLotusCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.30,
    roughness: 0.24,
  }));
  const snowLotusLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f764e,
    roughness: 0.56,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const snowLotusSpots = [
    // Tier 1 foreground showcase accents (soil top = 0.50)
    [-4.1, 0.50, -3.35, 0.92], [-5.8, 0.50, -3.45, 0.86], [-7.6, 0.50, -3.38, 0.94],
    [-9.8, 0.50, -3.48, 0.84], [-11.9, 0.50, -3.42, 0.88],
    [4.1, 0.50, -3.38, 0.92], [5.9, 0.50, -3.45, 0.86], [8.1, 0.50, -3.40, 0.94],
    [10.7, 0.50, -3.48, 0.85], [12.3, 0.50, -3.42, 0.88],
    // Tier 2 terraced mid-level highlights (soil top = 0.94)
    [-4.9, 0.94, -5.85, 0.98], [-7.8, 0.94, -5.92, 0.95], [-10.9, 0.94, -5.88, 0.92],
    [5.1, 0.94, -5.88, 0.96], [8.5, 0.94, -5.90, 0.94], [11.2, 0.94, -5.85, 0.90],
    // Rear semicircle (0.54) & rearTier2 (1.04) behind fountain
    [-3.4, 0.54, -7.25, 1.00], [-2.1, 1.04, -8.45, 1.06], [-0.6, 1.04, -8.35, 1.10],
    [0.7, 1.04, -8.35, 1.08], [2.2, 1.04, -8.48, 1.04], [3.4, 0.54, -7.25, 0.98],
    // Tier 3 highlights (soil top = 1.40)
    [-6.0, 1.40, -8.35, 1.02], [-10.4, 1.40, -8.40, 0.96],
    [6.4, 1.40, -8.35, 1.00], [9.2, 1.40, -8.42, 0.98],
  ];
  const lotusPetalInst = new THREE.InstancedMesh(snowLotusGeos.petalsGeo, snowLotusPetalMat, snowLotusSpots.length);
  const lotusCoreInst = new THREE.InstancedMesh(snowLotusGeos.coreGeo, snowLotusCoreMat, snowLotusSpots.length);
  const lotusLeafInst = new THREE.InstancedMesh(snowLotusGeos.leafRosetteGeo, snowLotusLeafMat, snowLotusSpots.length);
  const lotusDummy = new THREE.Object3D();
  snowLotusSpots.forEach(([lx, ly, lz, sc], idx) => {
    lotusDummy.position.set(lx, ly, lz);
    lotusDummy.rotation.set(0.06, idx * 1.37, 0);
    lotusDummy.scale.setScalar(sc);
    lotusDummy.updateMatrix();
    lotusPetalInst.setMatrixAt(idx, lotusDummy.matrix);
    lotusCoreInst.setMatrixAt(idx, lotusDummy.matrix);
    lotusLeafInst.setMatrixAt(idx, lotusDummy.matrix);
  });
  lotusPetalInst.instanceMatrix.needsUpdate = true;
  lotusCoreInst.instanceMatrix.needsUpdate = true;
  lotusLeafInst.instanceMatrix.needsUpdate = true;
  group.add(lotusPetalInst, lotusCoreInst, lotusLeafInst);

  // 2A-3. 38 Lush Embossed Pinnate Conservatory Fern Rosettes (高清羽状压纹 alpha 弯曲蕨叶卡告别锯齿鱼骨!)
  const fernFrondGeo = createFernFrondGeo(THREE, tracker);
  const fernFrondTex = createPinnateFernFrondTexture(THREE, tracker);
  const fernMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4fff8,
    map: fernFrondTex,
    transparent: true,
    alphaTest: 0.22,
    roughness: 0.48,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const fernSpots = [
    // Tier 3 lush conservatory fern backdrop (soil top = 1.40)
    [-4.1, 1.40, -9.55, 1.18], [-5.8, 1.40, -9.65, 1.24], [-7.9, 1.40, -9.50, 1.20],
    [-10.2, 1.40, -9.65, 1.18], [-12.6, 1.40, -9.50, 1.14], [-13.4, 1.40, -8.65, 1.06],
    [4.2, 1.40, -9.55, 1.18], [6.2, 1.40, -9.65, 1.22], [8.6, 1.40, -9.52, 1.20],
    [11.2, 1.40, -9.60, 1.16], [13.2, 1.40, -9.35, 1.12],
    // Rear fountain backdrop ferns (rearSoil top = 1.04)
    [-3.6, 1.04, -9.95, 1.22], [-1.9, 1.04, -10.10, 1.28], [0.0, 1.04, -10.15, 1.32],
    [1.9, 1.04, -10.10, 1.26], [3.6, 1.04, -9.95, 1.20],
    // Tier 2 mid-bed ferns framing bellflowers & snow lotuses (soil top = 0.94)
    [-4.6, 0.94, -7.25, 0.96], [-6.6, 0.94, -7.30, 1.02], [-9.2, 0.94, -7.25, 1.00],
    [-12.4, 0.94, -7.15, 0.96], [-13.5, 0.94, -6.10, 0.88],
    [4.8, 0.94, -7.25, 0.98], [7.0, 0.94, -7.30, 1.04], [9.8, 0.94, -7.25, 1.00],
    [12.5, 0.94, -7.10, 0.96], [13.5, 0.94, -6.10, 0.88],
    // Tier 1 back-row framing ferns (soil top = 0.50)
    [-3.7, 0.50, -4.92, 0.80], [-6.7, 0.50, -4.95, 0.82], [-10.0, 0.50, -4.95, 0.80],
    [-13.2, 0.50, -4.85, 0.84],
    [3.8, 0.50, -4.92, 0.80], [7.0, 0.50, -4.95, 0.82], [10.4, 0.50, -4.95, 0.80],
    [13.2, 0.50, -4.85, 0.84],
    // Outer wing dwarf wall ferns beside doorways
    [-15.2, 0.04, -5.2, 1.08], [-15.2, 0.04, -8.4, 1.14],
    [15.2, 0.04, -5.2, 1.08], [15.2, 0.04, -8.4, 1.14],
  ];
  const frondsPerFern = 9;
  const fernInst = new THREE.InstancedMesh(fernFrondGeo, fernMat, fernSpots.length * frondsPerFern);
  const fernDummy = new THREE.Object3D();
  const fernPalette = [0xe8fff1, 0xd8f8e6, 0xf2fff8, 0xcff2de];
  let fernIdx = 0;
  fernSpots.forEach(([fx, fy, fz, fsc], ci) => {
    const baseA = ci * 0.73;
    for (let k = 0; k < frondsPerFern; k++) {
      const tierUp = k % 2 === 0 ? 0.02 : 0.24;
      const yaw = baseA + (k / frondsPerFern) * Math.PI * 2 + (rng() - 0.5) * 0.24;
      fernDummy.position.set(fx, fy + 0.01, fz);
      fernDummy.rotation.set(-tierUp + (rng() - 0.5) * 0.08, yaw, (rng() - 0.5) * 0.12);
      const sc = fsc * (k % 2 === 0 ? 1.0 : 0.76) * (0.88 + rng() * 0.22);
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

  // 2B. Natural Parabolic Catenary Ceiling Ivy Swags + Multi-Leaf Veined Botanical Spray Cards
  const ivyVineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x346e4b, roughness: 0.72 }));
  const ivyLeafGeo = createCurvedIvyLeafGeo(THREE, tracker);
  const ivyLeafMatA = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6fcee,
    map: ivyClusterTex,
    transparent: true,
    alphaTest: 0.22,
    roughness: 0.54,
    side: THREE.DoubleSide,
  }));
  const ivyLeafMatB = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4fff8,
    map: ivyClusterTex,
    transparent: true,
    alphaTest: 0.22,
    roughness: 0.52,
    side: THREE.DoubleSide,
  }));
  const ivyInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2e6ce,
    map: ivyClusterTex,
    transparent: true,
    alphaTest: 0.24,
    roughness: 0.54,
    side: THREE.DoubleSide,
  }));
  const ivySprayTex = createTrailingIvySprayTexture(THREE, tracker);
  const ivySprayMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ivySprayTex,
    color: 0xeaf8ef,
    transparent: true,
    alphaTest: 0.22,
    roughness: 0.58,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  // Gently curved hanging spray card geometry (natural parabolic belly curve so sprays feel volumetric!)
  const sprayCardGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0, 4, 6));
  {
    const spPos = sprayCardGeo.attributes.position;
    for (let i = 0; i < spPos.count; i++) {
      const px = spPos.getX(i);
      const py = spPos.getY(i);
      const down = 0.5 - py; // 0 top -> 1 bottom
      const curveZ = Math.sin(down * Math.PI) * 0.14 + Math.abs(px) * 0.06;
      const swayX = Math.sin(down * Math.PI * 1.4) * 0.06;
      spPos.setXYZ(i, px + swayX, -down, curveZ);
    }
    sprayCardGeo.computeVertexNormals();
  }

  const hangingIvies = [];
  // Graceful parabolic festoon arcs spanning between vault ribs (leaves central dome glass view open & airy!)
  const swagArcSpecs = [
    { x0: -19.2, x1: -14.4, y: 8.85, z: -8.95, dip: 1.05, sprays: 3 },
    { x0: -14.4, x1:  -9.6, y: 9.05, z: -8.60, dip: 1.25, sprays: 3 },
    { x0:  -9.6, x1:  -4.8, y: 9.25, z: -8.40, dip: 1.10, sprays: 2 },
    { x0:   4.8, x1:   9.6, y: 9.25, z: -8.40, dip: 1.10, sprays: 2 },
    { x0:   9.6, x1:  14.4, y: 9.05, z: -8.60, dip: 1.25, sprays: 3 },
    { x0:  14.4, x1:  19.2, y: 8.85, z: -8.95, dip: 1.05, sprays: 3 },
  ];
  swagArcSpecs.forEach((sa, si) => {
    const midX = (sa.x0 + sa.x1) * 0.5;
    const pivot = new THREE.Group();
    pivot.position.set(midX, sa.y, sa.z);

    // Primary natural catenary parabolic vine branch spanning rib-to-rib
    const halfSpan = (sa.x1 - sa.x0) * 0.5;
    const catCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-halfSpan, 0.0, 0.0),
      new THREE.Vector3(-halfSpan * 0.52, -sa.dip * 0.76, 0.14),
      new THREE.Vector3(0.0, -sa.dip, 0.22),
      new THREE.Vector3(halfSpan * 0.52, -sa.dip * 0.74, 0.12),
      new THREE.Vector3(halfSpan, 0.0, 0.0),
    ]);
    const mainStem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(catCurve, 20, 0.016, 6, false)), ivyVineMat);
    pivot.add(mainStem);

    // Secondary gracefully arching trailing tendrils branching off the catenary curve + 80-leaf botanical spray cards
    for (let k = 0; k < sa.sprays; k++) {
      const u = (k + 0.5) / sa.sprays;
      const anchor = catCurve.getPoint(0.18 + u * 0.64);
      const dropLen = 1.15 + rng() * 0.85;
      const driftX = (rng() - 0.5) * 0.45;
      const tendrilCurve = new THREE.CatmullRomCurve3([
        anchor.clone(),
        anchor.clone().add(new THREE.Vector3(driftX * 0.35, -dropLen * 0.42, 0.14)),
        anchor.clone().add(new THREE.Vector3(driftX * 0.85, -dropLen * 0.78, 0.04)),
        anchor.clone().add(new THREE.Vector3(driftX, -dropLen, 0.18)),
      ]);
      const tendril = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tendrilCurve, 12, 0.008, 5, false)), ivyVineMat);
      pivot.add(tendril);

      // Pair of softly crossed curved 80-leaf spray cards draped naturally along each parabolic tendril
      for (let c = 0; c < 2; c++) {
        const card = new THREE.Mesh(sprayCardGeo, ivySprayMat);
        card.position.copy(anchor);
        card.position.y += 0.08;
        card.rotation.y = (c === 0 ? 0.18 : -0.42) + (rng() - 0.5) * 0.35;
        card.rotation.z = (rng() - 0.5) * 0.16;
        const cw = 0.78 + rng() * 0.34;
        const ch = dropLen * (0.95 + rng() * 0.25);
        card.scale.set(cw, ch, 1.0);
        pivot.add(card);
      }
    }

    group.add(pivot);
    hangingIvies.push({ pivot, phase: si * 1.15 + rng() * 0.6, speed: 0.95 + rng() * 0.45 });
  });

  // 2C. Left & Right White Rose & Ice-Blue Hydrangea Wrought-Iron Arbors (3D Spiraling Vine Branches + Lush Rose/Bellflower Crown!)
  const whiteRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbfdff,
    emissive: 0xe6f2ff,
    emissiveIntensity: 0.06,
    roughness: 0.36,
    vertexColors: true,
    side: THREE.DoubleSide,
  }));
  const hydrangeaInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x60a5fa,
    emissiveIntensity: 0.14,
    roughness: 0.38,
    side: THREE.DoubleSide,
  }));
  const roseSculptedGeo = createSculptedRoseGeo(THREE, tracker);
  const hydrangeaClusterGeo = createHydrangeaClusterGeo(THREE, tracker);
  const arborPostGeo = tracker.geo(new THREE.CylinderGeometry(0.04, 0.045, 3.6, 8));
  const arborRungGeo = tracker.geo(new THREE.BoxGeometry(0.04, 0.04, 0.5));
  const arborArchGeo = tracker.geo(new THREE.TorusGeometry(1.15, 0.048, 8, 24, Math.PI));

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

      // 3D spiraling vine branch winding organically up each trellis pillar (replaces flat green screen!)
      const spirePts = [];
      for (let sp = 0; sp <= 14; sp++) {
        const st = sp / 14;
        const ang = st * Math.PI * 5.2 + (ox < 0 ? 0.3 : 2.1);
        spirePts.push(new THREE.Vector3(
          ox + Math.cos(ang) * 0.14,
          0.35 + st * 3.32,
          Math.sin(ang) * 0.29
        ));
      }
      const pillarVineCurve = new THREE.CatmullRomCurve3(spirePts);
      ag.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(pillarVineCurve, 26, 0.015, 5, false)), ivyVineMat));
    });
    const archF = new THREE.Mesh(arborArchGeo, whiteIronMat);
    archF.position.set(0, 3.6, 0.25);
    const archB = new THREE.Mesh(arborArchGeo, whiteIronMat);
    archB.position.set(0, 3.6, -0.25);
    ag.add(archF, archB);

    // 3D intertwined vine garlands spiraling naturally along the arched top frame
    const crownVinePts = [];
    for (let cv = 0; cv <= 18; cv++) {
      const ct = cv / 18;
      const ca = ct * Math.PI;
      const twist = ct * Math.PI * 6.0;
      crownVinePts.push(new THREE.Vector3(
        Math.cos(ca) * (1.16 + Math.sin(twist) * 0.09),
        3.6 + Math.sin(ca) * (1.16 + Math.cos(twist) * 0.09),
        Math.cos(twist) * 0.28
      ));
    }
    const crownVineCurve = new THREE.CatmullRomCurve3(crownVinePts);
    ag.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(crownVineCurve, 30, 0.017, 5, false)), ivyVineMat));

    // Lush multi-leaf veined ivy spray cards + sculpted white roses + lacy ice-blue hydrangeas (banishes plastic triangles!)
    const folInst = new THREE.InstancedMesh(ivyLeafGeo, ivyInstMat, 116);
    const roseInst = new THREE.InstancedMesh(roseSculptedGeo, whiteRoseMat, 32);
    const hydInst = new THREE.InstancedMesh(hydrangeaClusterGeo, hydrangeaInstMat, 68);
    const dummyA = new THREE.Object3D();
    let fIdx = 0;
    let rIdx = 0;
    let hIdx = 0;
    const hydPalette = [0xbae6fd, 0xdbeafe, 0x93c5fd, 0xc7d2fe];

    // Cross-arch iron tie rungs & gilded finial collars enriching trellis depth
    for (let t = 0; t < 7; t++) {
      const ca = (0.12 + (t / 6) * 0.76) * Math.PI;
      const tie = new THREE.Mesh(arborRungGeo, whiteIronTrimMat);
      tie.position.set(Math.cos(ca) * 1.15, 3.6 + Math.sin(ca) * 1.15, 0);
      ag.add(tie);
    }

    for (let i = 0; i < 30; i++) {
      const t = i / 29;
      const a = t * Math.PI;
      const crownFull = 0.84 + Math.sin(a) * 0.28;
      const bx = Math.cos(a) * 1.14 + (rng() - 0.5) * 0.16;
      const by = 3.58 + Math.sin(a) * 1.14 + (rng() - 0.5) * 0.13;
      const bz = (rng() - 0.5) * 0.44;

      for (let lf = 0; lf < 2 && fIdx < 116; lf++) {
        dummyA.position.set(bx + (rng() - 0.5) * 0.14, by + (rng() - 0.5) * 0.12, bz + (rng() - 0.5) * 0.14);
        dummyA.rotation.set(0.32 + (rng() - 0.5) * 0.72, (rng() - 0.5) * 2.2, a - Math.PI * 0.5 + (rng() - 0.5) * 0.6);
        dummyA.scale.setScalar((0.76 + rng() * 0.28) * crownFull);
        dummyA.updateMatrix();
        folInst.setMatrixAt(fIdx, dummyA.matrix);
        tmpCol.setHex((i + lf) % 2 === 0 ? 0xaad4b9 : 0xc0e4cc).offsetHSL(0, 0.02, (rng() - 0.5) * 0.05);
        folInst.setColorAt(fIdx, tmpCol);
        fIdx++;
      }

      if (rIdx < 32 && (i % 2 === 0 || (t > 0.22 && t < 0.78))) {
        dummyA.position.set(bx + (rng() - 0.5) * 0.14, by + 0.05, bz + 0.18 + (rng() - 0.5) * 0.08);
        dummyA.rotation.set(Math.PI * 0.40 + (rng() - 0.5) * 0.35, (rng() - 0.5) * 0.8, rng() * Math.PI);
        dummyA.scale.setScalar((1.16 + rng() * 0.32) * crownFull);
        dummyA.updateMatrix();
        roseInst.setMatrixAt(rIdx++, dummyA.matrix);
      }
      if (i % 2 === 1 || (t > 0.20 && t < 0.80)) {
        for (let f = 0; f < 3 && hIdx < 68; f++) {
          dummyA.position.set(bx + (rng() - 0.5) * 0.22, by + (rng() - 0.5) * 0.18, bz + 0.14 + rng() * 0.12);
          dummyA.rotation.set(Math.PI * 0.4 + (rng() - 0.5) * 0.6, rng() * Math.PI * 2, (rng() - 0.5) * 0.5);
          dummyA.scale.setScalar((1.00 + rng() * 0.32) * crownFull);
          dummyA.updateMatrix();
          hydInst.setMatrixAt(hIdx, dummyA.matrix);
          tmpCol.setHex(hydPalette[(i + f) % hydPalette.length]);
          hydInst.setColorAt(hIdx, tmpCol);
          hIdx++;
        }
      }
    }
    // Delicate hanging ivy sprays draped organically from both arbor shoulders
    [-1.08, 1.08].forEach((ox) => {
      const drape = new THREE.Mesh(sprayCardGeo, ivySprayMat);
      drape.position.set(ox, 3.68, 0.24);
      drape.rotation.y = ox < 0 ? 0.32 : -0.32;
      drape.scale.set(0.54, 1.02, 1.0);
      ag.add(drape);
    });
    // Climbing multi-leaf veined ivy clusters wrapping both upright trellises
    [-1.15, 1.15].forEach((ox) => {
      for (let k = 0; k < 24 && fIdx < 116; k++) {
        const kt = k / 23;
        const ang = kt * Math.PI * 5.2 + (ox < 0 ? 0.3 : 2.1);
        dummyA.position.set(
          ox + Math.cos(ang) * 0.16 + (rng() - 0.5) * 0.05,
          0.45 + kt * 3.10,
          Math.sin(ang) * 0.28
        );
        dummyA.rotation.set(0.36 + rng() * 0.42, ang + Math.PI * 0.5, (rng() - 0.5) * 0.42);
        dummyA.scale.setScalar(0.76 + rng() * 0.28);
        dummyA.updateMatrix();
        folInst.setMatrixAt(fIdx, dummyA.matrix);
        tmpCol.setHex(k % 2 === 0 ? 0xa4cfb4 : 0xbae0c7);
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

  // Hanging Crystal Glass Wind Chime with Sculpted Gilded Rose Crown on right-mid Arbor (x: 4.8, z: -3.05; interactive at x: 4.8, z: -1.6)
  const windChimePivot = new THREE.Group();
  windChimePivot.position.set(0, 4.58, 0.26);
  const chimeGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f6ff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.30,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
  }));
  // Sculpted white rose & gilded filigree top crown medallion crowning the wind chime!
  const chimeCrownRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.018, 8, 20)), brassMat);
  chimeCrownRing.rotation.x = Math.PI * 0.5;
  chimeCrownRing.position.y = -0.04;
  windChimePivot.add(chimeCrownRing);
  for (let cr = 0; cr < 5; cr++) {
    const ca = (cr / 5) * Math.PI * 2;
    const crRose = new THREE.Mesh(roseSculptedGeo, whiteRoseMat);
    crRose.position.set(Math.cos(ca) * 0.13, -0.04, Math.sin(ca) * 0.13);
    crRose.rotation.set(Math.PI * 0.32, -ca, 0);
    crRose.scale.setScalar(0.82);
    windChimePivot.add(crRose);
  }
  const chimeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.018, 8, 24)), brassMat);
  chimeRing.rotation.x = Math.PI * 0.5;
  chimeRing.position.y = -0.34;
  const chimeInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.12, 0.010, 6, 16)), brassMat);
  chimeInnerRing.rotation.x = Math.PI * 0.5;
  chimeInnerRing.position.y = -0.34;
  const chimeCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6)), brassMat);
  chimeCord.position.y = -0.17;
  windChimePivot.add(chimeCord, chimeRing, chimeInnerRing);
  const chimeTubes = [];
  for (let c = 0; c < 6; c++) {
    const a = (c / 6) * Math.PI * 2;
    const tubeLen = 0.36 + (c % 3) * 0.11;
    const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, tubeLen, 6)), chimeGlassMat);
    tube.position.set(Math.cos(a) * 0.21, -0.37 - tubeLen * 0.5, Math.sin(a) * 0.21);
    const tipBead = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.022, 0)), brassMat);
    tipBead.position.set(0, -tubeLen * 0.5 - 0.018, 0);
    tube.add(tipBead);
    windChimePivot.add(tube);
    chimeTubes.push(tube);
  }
  // Faceted star-crystal wind catcher suspended below center
  const windCatcher = new THREE.Group();
  windCatcher.position.y = -1.04;
  const catcherCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), chimeGlassMat);
  catcherCore.scale.set(0.85, 1.45, 0.85);
  const catcherHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.008, 6, 18)), brassMat);
  windCatcher.add(catcherCore, catcherHalo);
  windChimePivot.add(windCatcher);
  rightMidArbor.add(windChimePivot);

  // 2D. Central Three-Tier Crystal-Water & Snow-Porcelain Fountain (x: 0.0, z: -3.2) + Integrated Antique-Bronze Steam Valve Assembly
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, -3.2);

  // Carved hollow concave snow-porcelain outer basin (LatheGeometry: outer rim top 0.58, inner pool depth 0.22 — releases crystal water pool!)
  const basinPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.52, 2.56, 0.14, 32)), carvedCopingMat);
  basinPlinth.position.y = 0.07;
  const basinHollowPts = [
    new THREE.Vector2(2.54, 0.10),
    new THREE.Vector2(2.52, 0.18),
    new THREE.Vector2(2.44, 0.25),
    new THREE.Vector2(2.42, 0.45),
    new THREE.Vector2(2.48, 0.53),
    new THREE.Vector2(2.45, 0.58),
    new THREE.Vector2(2.26, 0.58),
    new THREE.Vector2(2.21, 0.55),
    new THREE.Vector2(2.18, 0.26),
    new THREE.Vector2(2.12, 0.22),
    new THREE.Vector2(0.46, 0.22),
    new THREE.Vector2(0.004, 0.22),
  ];
  const basinBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basinHollowPts, 32)), whiteStoneMat);
  basinBase.castShadow = true;
  basinBase.receiveShadow = true;
  // Deep glacial-blue glazed mosaic basin floor lining (gives rich translucent water depth beneath poolDisc)
  const poolFloorLiner = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(2.12, 32)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a567a, roughness: 0.32, metalness: 0.06 }))
  );
  poolFloorLiner.rotation.x = -Math.PI * 0.5;
  poolFloorLiner.position.y = 0.228;
  const basinRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.34, 0.105, 10, 32)), carvedCopingMat);
  basinRim.rotation.x = Math.PI * 0.5;
  basinRim.position.y = 0.59;
  const basinGoldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.45, 0.018, 6, 32)), brassMat);
  basinGoldBand.rotation.x = Math.PI * 0.5;
  basinGoldBand.position.y = 0.49;
  fountainGroup.add(basinPlinth, basinBase, poolFloorLiner, basinRim, basinGoldBand);

  // Custom Shimmering Circular Fountain Water Pool Shader (clear teal-ice depth + splash ripples + rainbow glint)
  const poolMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color(0x52c4e4) },
      uDeep: { value: new THREE.Color(0x134a70) },
      uSparkle: { value: new THREE.Color(0xd2f2ff) },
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
        vec3 col = mix(uDeep, uShallow, smoothstep(0.14, 0.96, r));
        float rings = sin(r * 28.0 - uTime * 4.2) * 0.5 + 0.5;
        float caustics = sin(p.x * 18.0 + uTime * 2.2) * cos(p.y * 18.0 - uTime * 1.8);
        col += uSparkle * (rings * 0.14 + max(0.0, caustics) * 0.16);
        if (uMistBoost > 0.02) {
          vec3 rb = vec3(
            0.5 + 0.5 * sin(p.x * 5.0 + uTime),
            0.5 + 0.5 * sin(p.x * 5.0 + uTime + 2.1),
            0.5 + 0.5 * sin(p.x * 5.0 + uTime + 4.2)
          );
          col = mix(col, rb * 1.05, uMistBoost * 0.24 * (1.0 - r * 0.4));
        }
        float dt = uTime - uRippleT;
        if (dt > 0.0 && dt < 2.6) {
          float wave = smoothstep(0.08, 0.0, abs(r - dt * 0.55)) * (1.0 - dt / 2.6);
          col += vec3(0.88, 0.98, 1.0) * wave * 0.75;
        }
        gl_FragColor = vec4(col, 0.86);
      }
    `,
  }));
  const poolDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.21, 36)), poolMat);
  poolDisc.rotation.x = -Math.PI * 0.5;
  poolDisc.position.y = 0.53;
  poolDisc.renderOrder = 2;
  fountainGroup.add(poolDisc);

  // Inner Carved Snow-Porcelain Fountain Column & Fluted European Tiers (emissiveIntensity <= 0.08 — visible clearly through translucent ice-water!)
  const fountainPorcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6eff8,
    ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
    emissive: new THREE.Color(0x6ec3e8),
    emissiveIntensity: 0.06,
    roughness: 0.28,
    metalness: 0.05,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
  }));
  const fountainCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbde8fa,
    emissive: new THREE.Color(0x4cb8e8),
    emissiveIntensity: 0.12,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.68,
  }));
  const tierWaterMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x3ea8ce,
    emissive: new THREE.Color(0x1f6e96),
    emissiveIntensity: 0.10,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  }));

  // Sculpted LatheGeometry inner porcelain baluster column (anchored solidly down into recessed basin floor y = 0.20!)
  const colProfile = [
    new THREE.Vector2(0.56, 0.20),
    new THREE.Vector2(0.50, 0.36),
    new THREE.Vector2(0.46, 0.48),
    new THREE.Vector2(0.42, 0.58),
    new THREE.Vector2(0.28, 0.78),
    new THREE.Vector2(0.32, 0.94),
    new THREE.Vector2(0.24, 1.12),
    new THREE.Vector2(0.32, 1.24),
    new THREE.Vector2(0.24, 1.48),
    new THREE.Vector2(0.19, 1.72),
    new THREE.Vector2(0.24, 1.88),
    new THREE.Vector2(0.18, 2.08),
    new THREE.Vector2(0.22, 2.24),
    new THREE.Vector2(0.15, 2.52),
    new THREE.Vector2(0.18, 2.74),
    new THREE.Vector2(0.13, 2.95),
    new THREE.Vector2(0.16, 3.08),
    new THREE.Vector2(0.08, 3.16),
  ];
  const fountainPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(colProfile, 20)), fountainPorcelainMat);
  fountainPedestal.castShadow = true;
  fountainPedestal.receiveShadow = true;
  fountainGroup.add(fountainPedestal);

  // Delicate gilded collar rings along the inner snow-porcelain column
  [
    { y: 0.94, r: 0.325 },
    { y: 1.88, r: 0.245 },
    { y: 2.74, r: 0.185 },
  ].forEach((cr) => {
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(cr.r, 0.016, 8, 24)), brassMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = cr.y;
    fountainGroup.add(ring);
  });

  // Translucent Vertical-Streaming Ice-Water Curtain Shader (Fresnel cyan refraction + clear gaps revealing inner column, zero white blowout!)
  const waterVeilShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uMistBoost: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uMistBoost;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;

      void main() {
        vec3 V = normalize(vViewPos);
        float ndotv = abs(dot(normalize(vNormalV), V));
        float fresnel = pow(1.0 - ndotv, 2.2);

        // Crisp separated vertical ice-water filaments with clear transparent air gaps between streams!
        float ang = vUv.x * 6.2831853;
        float s1 = 0.5 + 0.5 * sin(ang * 24.0 + sin(vUv.y * 6.0 + uTime * 4.4) * 0.38);
        float s2 = 0.5 + 0.5 * sin(ang * 42.0 - vUv.y * 4.0 + uTime * 2.8);
        float flowA = 0.5 + 0.5 * sin(vUv.y * 22.0 + uTime * 7.4 + sin(ang * 12.0) * 1.2);
        float flowB = 0.5 + 0.5 * sin(vUv.y * 36.0 + uTime * 11.2 - cos(ang * 18.0) * 1.1);
        float strands = pow(s1, 3.2) * 0.68 + pow(s2, 3.8) * 0.32;
        float droplets = pow(flowA * flowB, 2.2) * (0.35 + 0.65 * strands);

        // Delicate aerated foam lip at rim (vUv.y ~ 1) & frothy splash mist at landing (vUv.y ~ 0)
        float lipFoam = smoothstep(0.84, 0.99, vUv.y) * (0.34 + 0.32 * strands);
        float splashFoam = smoothstep(0.18, 0.0, vUv.y) * (0.28 + 0.34 * flowA);
        float endFade = smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.96, vUv.y);

        vec3 bodyCol = mix(vec3(0.36, 0.76, 0.92), vec3(0.88, 0.97, 1.0), clamp(strands * 0.52 + fresnel * 0.58 + droplets * 0.48 + lipFoam * 0.55, 0.0, 1.0));
        float alpha = (0.018 + strands * 0.34 + fresnel * 0.20 + droplets * 0.22 + lipFoam * 0.28 + splashFoam * 0.26) * endFade;
        alpha = clamp(alpha * (1.0 + uMistBoost * 0.18), 0.0, 0.60);
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(bodyCol, alpha);
      }
    `,
  }));

  // Churning White-Cyan Foam Ring Shader where falling curtains meet lower bowls & main pool
  const foamRingMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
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
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float radialBand = exp(-pow((r - 0.78) * 6.5, 2.0));
        float bubbles = 0.5 + 0.5 * sin(a * 22.0 + uTime * 3.4) * cos(r * 36.0 - uTime * 5.2);
        float churn = 0.5 + 0.5 * sin(a * 37.0 - uTime * 4.6 + sin(r * 20.0));
        float foam = radialBand * (0.35 + 0.65 * pow(bubbles * 0.6 + churn * 0.4, 1.3));
        vec3 col = mix(vec3(0.62, 0.88, 0.97), vec3(0.92, 0.98, 1.0), bubbles);
        float alpha = clamp(foam * 0.46, 0.0, 0.48);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  // Helper: sculpted scalloped thin-walled porcelain basin profile (LatheGeometry)
  function createFountainBowlGeo(rTop, rBot, h) {
    const pts = [
      new THREE.Vector2(rBot, -h * 0.55),
      new THREE.Vector2(rBot * 1.15, -h * 0.46),
      new THREE.Vector2(rTop * 0.58, -h * 0.30),
      new THREE.Vector2(rTop * 0.86, -h * 0.08),
      new THREE.Vector2(rTop * 1.02, h * 0.24),
      new THREE.Vector2(rTop * 1.04, h * 0.38),
      new THREE.Vector2(rTop * 0.95, h * 0.38),
      new THREE.Vector2(rTop * 0.84, h * 0.10),
      new THREE.Vector2(rBot * 0.92, -h * 0.22),
    ];
    return tracker.geo(new THREE.LatheGeometry(pts, 28));
  }

  // Helper: parabolic arching translucent water curtain spilling smoothly from rim (rTop) to lower splash radius (rLanding)
  function createParabolicWaterVeilGeo(rRim, rLanding, dropH) {
    const pts = [];
    const steps = 10;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps; // 0 bottom -> 1 top rim
      const fall = 1.0 - f; // 0 rim -> 1 landing
      const rad = rRim + (rLanding - rRim) * Math.pow(fall, 0.65);
      const y = f * dropH;
      pts.push(new THREE.Vector2(rad, y));
    }
    return tracker.geo(new THREE.LatheGeometry(pts, 28));
  }

  const bowlTiers = [
    { y: 1.28, rTop: 1.24, rBot: 0.30, h: 0.28, veilDrop: 0.845, rLand: 1.48 },
    { y: 2.18, rTop: 0.84, rBot: 0.22, h: 0.24, veilDrop: 0.90, rLand: 1.00 },
    { y: 2.94, rTop: 0.48, rBot: 0.15, h: 0.18, veilDrop: 0.74, rLand: 0.60 },
  ];
  const waterVeils = [];
  bowlTiers.forEach((bt, tierIdx) => {
    const bowl = new THREE.Mesh(createFountainBowlGeo(bt.rTop, bt.rBot, bt.h), fountainPorcelainMat);
    bowl.position.y = bt.y;
    bowl.castShadow = true;
    bowl.receiveShadow = true;

    // Translucent teal-ice water surface filling each sculpted basin
    const bowlWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(bt.rTop * 0.94, 28)), tierWaterMat);
    bowlWater.rotation.x = -Math.PI * 0.5;
    bowlWater.position.y = bt.y + bt.h * 0.32;

    // Fine gilded brass rim ring encircling the sculpted porcelain lip
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(bt.rTop * 1.02, 0.022, 8, 32)), brassMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = bt.y + bt.h * 0.35;

    // Parabolic transparent streaming water curtain spilling from rim
    const veil = new THREE.Mesh(createParabolicWaterVeilGeo(bt.rTop * 0.99, bt.rLand, bt.veilDrop), waterVeilShaderMat);
    veil.position.y = bt.y + bt.h * 0.34 - bt.veilDrop;
    veil.renderOrder = 4;

    // Churning water-foam splash ring right where this curtain lands (bottom pool foam at y = 0.545 above poolDisc 0.53!)
    const foam = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bt.rLand * 2.55, bt.rLand * 2.55)), foamRingMat);
    foam.rotation.x = -Math.PI * 0.5;
    foam.position.y = tierIdx === 0 ? 0.545 : (bt.y + bt.h * 0.34 - bt.veilDrop + 0.025);
    foam.renderOrder = 4;

    fountainGroup.add(bowl, bowlWater, rim, veil, foam);
    waterVeils.push(veil);
  });

  // Finely Lathe-Turned Snow-Porcelain Lotus-Bud Nozzle embraced OUTSIDE by 6 Warm-Gilded DoubleSide Calyx Petals
  // + Airy Slender Parabolic Crystal Water Jet (banishes black-eyed ghost & striped shower cap!)
  const finialCrownBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.115, 0.00),
    new THREE.Vector2(0.145, 0.045),
    new THREE.Vector2(0.102, 0.11),
    new THREE.Vector2(0.118, 0.155),
  ], 24)), brassMat);
  finialCrownBase.position.y = 3.06;

  const lotusNozzleBud = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.088, 0.00),
    new THREE.Vector2(0.116, 0.075),
    new THREE.Vector2(0.106, 0.16),
    new THREE.Vector2(0.064, 0.24),
    new THREE.Vector2(0.040, 0.295),
    new THREE.Vector2(0.048, 0.32),
    new THREE.Vector2(0.028, 0.32),
  ], 24)), fountainPorcelainMat);
  lotusNozzleBud.position.y = 3.18;

  const lotusCalyxGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c87a,
    emissive: new THREE.Color(0x8c6d2c),
    emissiveIntensity: 0.12,
    roughness: 0.28,
    metalness: 0.62,
    side: THREE.DoubleSide,
  }));
  const calyxCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.015, 8, 24)), lotusCalyxGoldMat);
  calyxCollar.rotation.x = Math.PI * 0.5;
  calyxCollar.position.y = 3.20;
  fountainGroup.add(calyxCollar);

  // 6 sculpted warm-gilded calyx petals placed cleanly OUTSIDE the porcelain bud at radius 0.128!
  const calyxPetalGeo = tracker.geo(new THREE.PlaneGeometry(0.084, 0.175, 3, 4));
  {
    const cp = calyxPetalGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const cx = cp.getX(i);
      const cy = cp.getY(i);
      const ct = Math.max(0, Math.min(1, (cy + 0.0875) / 0.175));
      const cw = Math.sin(Math.pow(ct, 0.58) * Math.PI) * (1.04 - 0.14 * ct);
      const cupZ = Math.pow(ct, 1.55) * 0.036 + (cx * cx) * 2.2;
      cp.setXYZ(i, cx * cw * 1.08, ct * 0.175, cupZ);
    }
    calyxPetalGeo.computeVertexNormals();
  }
  for (let k = 0; k < 6; k++) {
    const ka = (k / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(calyxPetalGeo, lotusCalyxGoldMat);
    petal.position.set(Math.cos(ka) * 0.128, 3.19, Math.sin(ka) * 0.128);
    petal.rotation.order = 'YXZ';
    petal.rotation.set(0.24, -ka + Math.PI * 0.5, 0);
    fountainGroup.add(petal);
  }

  // Airy, light translucent parabolic crystal water jet leaping gracefully from the lotus orifice (zero shower-cap stripes!)
  const crownJetMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uMistBoost: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uMistBoost;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec3 V = normalize(vViewPos);
        float ndotv = abs(dot(normalize(vNormalV), V));
        float fresnel = pow(1.0 - ndotv, 1.8);
        float ang = vUv.x * 6.2831853;
        float jetFlow = 0.5 + 0.5 * sin(vUv.y * 18.0 - uTime * 9.5 + sin(ang * 7.0) * 0.9);
        float spray = 0.5 + 0.5 * sin(ang * 11.0 + vUv.y * 10.0 - uTime * 6.2);
        float endFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
        vec3 col = mix(vec3(0.56, 0.88, 0.98), vec3(0.92, 0.99, 1.0), clamp(fresnel * 0.62 + jetFlow * 0.35 + spray * 0.25, 0.0, 1.0));
        float alpha = (0.08 + fresnel * 0.26 + jetFlow * spray * 0.22) * endFade * (1.0 + uMistBoost * 0.20);
        alpha = clamp(alpha, 0.0, 0.48);
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const crownPlumeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.016, 0.00),
    new THREE.Vector2(0.022, 0.14),
    new THREE.Vector2(0.036, 0.28),
    new THREE.Vector2(0.058, 0.39),
    new THREE.Vector2(0.095, 0.33),
    new THREE.Vector2(0.132, 0.16),
    new THREE.Vector2(0.156, -0.02),
  ], 24));
  const crownPlume = new THREE.Mesh(crownPlumeGeo, crownJetMat);
  crownPlume.position.y = 3.49;
  crownPlume.renderOrder = 4;
  const crownSpireGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.014, 0.00),
    new THREE.Vector2(0.012, 0.22),
    new THREE.Vector2(0.007, 0.42),
    new THREE.Vector2(0.002, 0.46),
  ], 14));
  const crownSpire = new THREE.Mesh(crownSpireGeo, crownJetMat);
  crownSpire.position.y = 3.48;
  crownSpire.renderOrder = 4;
  fountainGroup.add(finialCrownBase, lotusNozzleBud, crownPlume, crownSpire);

  // Restrained underwater/inner-column cyan light tucked up & back so zero specular white dot hits floor between Sylvia's boots!
  const fountainLight = new THREE.PointLight(0x6ecdf5, 0.55, 8.0, 2.0);
  fountainLight.position.set(0, 2.35, -0.35);
  fountainGroup.add(fountainLight);

  // Integrated Antique-Bronze Steam Valve & Dual Pressure-Hygrometer Assembly
  // Shifted +0.15m radially outward onto flat horizontal fountain pedestal step: local (2.17, 0.062, 1.64) -> world (2.17, 0.062, -1.56)!
  const valveGroup = new THREE.Group();
  valveGroup.position.set(2.17, 0.062, 1.64);
  valveGroup.rotation.y = -0.52;

  // Stepped antique-bronze flange plinth + twin collars + solid radially-embedded copper feed pipe into fountain stone wall!
  const pipeFlange = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.15, 0.0),
    new THREE.Vector2(0.142, 0.05),
    new THREE.Vector2(0.106, 0.09),
    new THREE.Vector2(0.088, 0.14),
    new THREE.Vector2(0.052, 0.16),
  ], 16)), antiqueBronzeMat);
  const pipeStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.054, 0.78, 12)), antiqueBronzeMat);
  pipeStem.position.y = 0.48;
  const pipeCollarA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.012, 6, 16)), brassMat);
  pipeCollarA.rotation.x = Math.PI * 0.5;
  pipeCollarA.position.y = 0.26;
  const pipeCollarB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.050, 0.011, 6, 16)), brassMat);
  pipeCollarB.rotation.x = Math.PI * 0.5;
  pipeCollarB.position.y = 0.72;

  // Copper feed pipe extended radially to reach cleanly into the hollow fountain stone wall + brass wall escutcheon flush on stone
  const feedPipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.28, 0),
    new THREE.Vector3(-0.20, 0.28, -0.022),
    new THREE.Vector3(-0.42, 0.26, -0.048),
    new THREE.Vector3(-0.62, 0.24, -0.072),
  ]);
  const feedPipe = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(feedPipeCurve, 14, 0.034, 8, false)), copperPotMat);
  const wallEscutcheon = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.074, 0.038, 14)), brassMat);
  wallEscutcheon.rotation.z = Math.PI * 0.5;
  wallEscutcheon.rotation.y = 0.12;
  wallEscutcheon.position.set(-0.28, 0.272, -0.032);
  valveGroup.add(wallEscutcheon);

  // Compact machined bronze valve manifold block
  const valveBody = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.14, 0.15, 0.15, 0.022), antiqueBronzeMat);
  valveBody.position.y = 0.86;

  // Refined compact 6-spoke antique-bronze & brass handwheel (radius 0.135m — elegant steamcraft, never a pirate ship wheel!)
  const valveWheel = new THREE.Group();
  valveWheel.position.set(0, 0.86, 0.115);
  const wheelRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.017, 8, 22)), antiqueBronzeMat);
  const wheelGoldLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.008, 6, 22)), brassMat);
  wheelGoldLip.position.z = 0.012;
  valveWheel.add(wheelRim, wheelGoldLip);
  for (let sp = 0; sp < 3; sp++) {
    const spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.255, 6)), brassMat);
    spoke.rotation.z = (sp / 3) * Math.PI;
    valveWheel.add(spoke);
  }
  const wheelHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.032, 0.04, 10)), brassMat);
  wheelHub.rotation.x = Math.PI * 0.5;
  valveWheel.add(wheelHub);

  // Integrated side-mounted compact Victorian brass steam pressure & hygrometer dial (replaces separate lollipop stand!)
  const gaugeArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 0.90, 0),
    new THREE.Vector3(0.10, 0.97, 0.01),
    new THREE.Vector3(0.08, 1.05, 0.01),
  ]);
  const gaugeArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(gaugeArmCurve, 8, 0.013, 6, false)), brassMat);
  const gaugeCase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.078, 0.042, 18)), antiqueBronzeMat);
  gaugeCase.rotation.x = Math.PI * 0.5;
  gaugeCase.position.set(0.08, 1.11, 0.01);
  const gaugeBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.074, 0.009, 6, 20)), brassMat);
  gaugeBezel.position.set(0.08, 1.11, 0.030);
  const gaugeDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.065, 18)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf7ea, emissive: 0xbae6fd, emissiveIntensity: 0.14, roughness: 0.24,
  })));
  gaugeDial.position.set(0.08, 1.11, 0.033);
  const gNeedle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.008, 0.052, 0.006)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0x1658eb })));
  gNeedle.position.set(0.08, 1.11, 0.037);

  // Companion mini top pressure cap on left shoulder of manifold
  const subGauge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.032, 14)), brassMat);
  subGauge.rotation.x = Math.PI * 0.5;
  subGauge.position.set(-0.07, 1.00, 0.01);

  valveGroup.add(pipeFlange, pipeStem, pipeCollarA, pipeCollarB, feedPipe, valveBody, valveWheel, gaugeArm, gaugeCase, gaugeBezel, gaugeDial, gNeedle, subGauge);
  fountainGroup.add(valveGroup);

  group.add(fountainGroup);

  // 2E. 120 Delicate Translucent Fountain Crown-Jet Droplets, Rim Beads & Fine Splash Mist Particles
  const mistCount = 120;
  const mistSprites = [];
  const mistBaseTex = worldTex.glowDisc();
  const mistPalette = [0xdaf5ff, 0xe8f9ff, 0xbceafe, 0xf2fbff];
  for (let i = 0; i < mistCount; i++) {
    const kind = i % 4 === 0 ? 'crown' : (i % 4 === 3 ? 'splash' : 'droplet');
    const mMat = tracker.mat(new THREE.SpriteMaterial({
      map: mistBaseTex,
      color: mistPalette[i % mistPalette.length],
      transparent: true,
      opacity: kind === 'splash' ? 0.15 : 0.30,
      blending: THREE.NormalBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mMat);
    sp.renderOrder = 5;
    const life = rng();
    const ang = rng() * Math.PI * 2;
    const tierIdx = i % 3;
    const radSpd = kind === 'crown' ? (0.30 + rng() * 0.26) : (kind === 'droplet' ? (0.42 + rng() * 0.55) : (0.55 + rng() * 0.95));
    sp.position.set(0, 3.48, -3.2);
    group.add(sp);
    mistSprites.push({
      sp,
      mat: mMat,
      life,
      kind,
      tierIdx,
      speed: kind === 'crown' ? (0.82 + rng() * 0.36) : (kind === 'droplet' ? (0.52 + rng() * 0.34) : (0.30 + rng() * 0.20)),
      ang,
      radSpd,
      baseScale: kind === 'crown' ? (0.055 + rng() * 0.05) : (kind === 'droplet' ? (0.065 + rng() * 0.07) : (0.16 + rng() * 0.18)),
      colorIdx: i % mistPalette.length,
    });
  }

  // 2F. Sculpted Victorian Snow-Porcelain Wrought-Iron Florist Stand (x: -8.6, z: -2.2) — Replaces 6-plank blocky brown table & yellow plastic can!
  const benchWorkGroup = new THREE.Group();
  benchWorkGroup.position.set(-8.6, 0, -2.2);

  // Beveled snow-porcelain marble tabletop + champagne-gold edging band + openwork lower iron filigree shelf
  const tableTop = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 2.38, 0.075, 0.98, 0.028), carvedCopingMat);
  tableTop.position.y = 0.99;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.41, 0.018, 1.01)), brassMat);
  tableGoldTrim.position.y = 0.96;
  const tableApron = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 2.22, 0.095, 0.84, 0.018), whiteIronTrimMat);
  tableApron.position.y = 0.91;

  // Lower wrought-iron scrollwork slatted shelf
  const lowerFrameF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.032, 0.032)), whiteIronMat);
  lowerFrameF.position.set(0, 0.32, 0.34);
  const lowerFrameB = lowerFrameF.clone();
  lowerFrameB.position.z = -0.34;
  benchWorkGroup.add(tableTop, tableGoldTrim, tableApron, lowerFrameF, lowerFrameB);
  for (let sl = -0.92; sl <= 0.93; sl += 0.185) {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.016, 0.68)), whiteIronTrimMat);
    slat.position.set(sl, 0.32, 0);
    benchWorkGroup.add(slat);
  }

  // Four gracefully curved Victorian cabriole snow-iron legs with gilded foot ferrules & corner scrollwork
  [[-1.02, -0.38], [1.02, -0.38], [-1.02, 0.38], [1.02, 0.38]].forEach(([lx, lz]) => {
    const sx = lx < 0 ? -1 : 1;
    const sz = lz < 0 ? -1 : 1;
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx + sx * 0.05, 0.0, lz + sz * 0.04),
      new THREE.Vector3(lx - sx * 0.03, 0.32, lz - sz * 0.02),
      new THREE.Vector3(lx + sx * 0.04, 0.68, lz + sz * 0.03),
      new THREE.Vector3(lx, 0.95, lz),
    ]);
    const legMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 14, 0.028, 8, false)), whiteIronMat);
    legMesh.castShadow = true;
    const ferrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.06, 10)), brassMat);
    ferrule.position.set(lx + sx * 0.05, 0.03, lz + sz * 0.04);
    const kneeCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.008, 6, 14)), brassMat);
    kneeCollar.rotation.x = Math.PI * 0.5;
    kneeCollar.position.set(lx + sx * 0.02, 0.82, lz + sz * 0.02);
    benchWorkGroup.add(legMesh, ferrule, kneeCollar);
  });

  // Soft-edge Scalloped Lace Linen Cloth draped gracefully over the marble tabletop
  const linenMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createBotanicalLinenTexture(THREE, tracker),
    transparent: true,
    alphaTest: 0.16,
    roughness: 0.78,
    side: THREE.DoubleSide,
  }));
  const linenTop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.62, 1.01)), linenMat);
  linenTop.rotation.x = -Math.PI * 0.5;
  linenTop.position.set(-0.08, 1.032, 0);
  // Sculpted soft-pleated scalloped lace valance cloth with smooth edge rollover & wavy bottom hem
  const laceDropGeo = tracker.geo(new THREE.PlaneGeometry(1.62, 0.27, 40, 8));
  {
    const dp = laceDropGeo.attributes.position;
    const scallops = 20;
    for (let i = 0; i < dp.count; i++) {
      const x = dp.getX(i);
      const y = dp.getY(i);
      const downT = Math.max(0, Math.min(1, 0.5 - y / 0.27));
      const uNorm = Math.max(0, Math.min(1, (x + 0.81) / 1.62));
      const rollover = -Math.pow(Math.max(0, 1.0 - downT * 5.0), 2.0) * 0.014;
      const pleats = Math.sin(x * 11.5) * 0.026 * Math.pow(downT, 1.55) + Math.cos(x * 19.0) * 0.009 * downT;
      const hemMask = Math.max(0, (downT - 0.72) / 0.28);
      const scallopWave = Math.abs(Math.sin(uNorm * scallops * Math.PI));
      const scallopedY = y - scallopWave * 0.020 * hemMask + (1.0 - scallopWave) * 0.009 * hemMask;
      dp.setXYZ(i, x, scallopedY, rollover + pleats + downT * 0.016);
    }
    laceDropGeo.computeVertexNormals();
  }
  const linenDropF = new THREE.Mesh(laceDropGeo, linenMat);
  linenDropF.position.set(-0.08, 0.898, 0.506);
  const linenDropB = new THREE.Mesh(laceDropGeo, linenMat);
  linenDropB.position.set(-0.08, 0.898, -0.506);
  linenDropB.rotation.y = Math.PI;
  benchWorkGroup.add(linenTop, linenDropF, linenDropB);

  // Open Botanical Sketch Ledger
  const ledgerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createBotanicalSketchPageTexture(THREE, tracker),
    roughness: 0.78,
  }));
  const ledger = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.032, 0.38)), ledgerMat);
  ledger.position.set(-0.74, 1.052, 0.12);
  ledger.rotation.y = 0.14;
  benchWorkGroup.add(ledger);

  // Delicate Glazed Porcelain & Terracotta Seedling Pots seated cleanly on lower shelf (ample clearance!)
  const terraMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb87458, roughness: 0.74 }));
  const shelfPotGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.085, 0.0),
    new THREE.Vector2(0.115, 0.17),
    new THREE.Vector2(0.126, 0.18),
    new THREE.Vector2(0.126, 0.205),
    new THREE.Vector2(0.105, 0.205),
  ], 14));
  [-0.72, -0.36, 0.62].forEach((px, pi) => {
    const pot = new THREE.Mesh(shelfPotGeo, pi === 1 ? carvedCopingMat : terraMat);
    pot.position.set(px, 0.33, pi === 1 ? -0.08 : 0.06);
    benchWorkGroup.add(pot);
  });

  // Pruning Shears & Satin Silver-Blue Ribbon Spool
  const steelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd0dae6, roughness: 0.26, metalness: 0.88 }));
  const shear1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.014, 0.032)), steelMat);
  shear1.position.set(-0.34, 1.046, 0.28);
  shear1.rotation.y = 0.42;
  const shear2 = shear1.clone();
  shear2.rotation.y = 0.05;
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.34, metalness: 0.18 }));
  const spool = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.065, 0.095, 14)), ribbonMat);
  spool.position.set(-0.46, 1.082, -0.20);
  benchWorkGroup.add(shear1, shear2, spool);

  // Delicate Glazed Snow-Porcelain Floral Dew Carafe & Gilded Tray (replaces duplicate copper watering can; Aino's table keeps the unique copper can!)
  const carafeGroup = new THREE.Group();
  carafeGroup.position.set(0.72, 1.03, 0.04);
  const trayMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.16, 0.016, 20)), brassMat);
  trayMesh.position.y = 0.008;
  const carafeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.102, 0.08),
    new THREE.Vector2(0.092, 0.18),
    new THREE.Vector2(0.042, 0.27),
    new THREE.Vector2(0.056, 0.33),
    new THREE.Vector2(0.048, 0.34),
  ], 18));
  const carafeMesh = new THREE.Mesh(carafeGeo, fountainCrystalMat);
  carafeMesh.position.y = 0.016;
  const carafeNeckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.045, 0.007, 6, 16)), brassMat);
  carafeNeckRing.rotation.x = Math.PI * 0.5;
  carafeNeckRing.position.y = 0.275;
  carafeGroup.add(trayMesh, carafeMesh, carafeNeckRing);
  benchWorkGroup.add(carafeGroup);

  // Shimmering Ice-Dew Mist Droplets sparkling around the Porcelain Vase during bouquet arrangement interaction
  const pourDrops = [];
  const dropMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbaf2ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dropGeo = tracker.geo(new THREE.SphereGeometry(0.020, 6, 6));
  for (let d = 0; d < 14; d++) {
    const dm = new THREE.Mesh(dropGeo, dropMat);
    dm.visible = false;
    benchWorkGroup.add(dm);
    pourDrops.push({ mesh: dm, phase: d / 14 });
  }

  // Glazed Porcelain Vase + Lush First-Bloom 3D Arctic Bellflower Bouquet (hero centerpiece at bouquetScale = 0.78!)
  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf0f7fe,
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }));
  const vasePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.18, 0.15),
    new THREE.Vector2(0.14, 0.32),
    new THREE.Vector2(0.092, 0.44),
    new THREE.Vector2(0.125, 0.50),
  ];
  const vase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vasePts, 20)), porcelainMat);
  vase.position.set(0.12, 1.03, -0.02);
  const vaseGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.122, 0.008, 8, 22)), brassMat);
  vaseGoldRim.rotation.x = Math.PI * 0.5;
  vaseGoldRim.position.set(0.12, 1.525, -0.02);
  benchWorkGroup.add(vase, vaseGoldRim);

  // Full lush Arctic Bellflower Bouquet inside the porcelain vase (starts visibly blooming at scale 0.78!)
  const bouquetGroup = new THREE.Group();
  bouquetGroup.position.set(0.12, 1.48, -0.02);
  const bouquetBellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf6fbff,
    emissive: 0x7fd4ff,
    emissiveIntensity: 0.34,
    roughness: 0.16,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
  }));
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2 + 0.2;
    const stemWrap = new THREE.Group();
    stemWrap.rotation.y = a;
    stemWrap.rotation.x = 0.16 + (s % 2) * 0.09;
    const lf = new THREE.Mesh(bfGeos.leafGeo, bfLeafMat);
    lf.scale.setScalar(0.72);
    const st = new THREE.Mesh(bfGeos.stemGeo, bfStemMat);
    st.scale.setScalar(0.76);
    stemWrap.add(lf, st);
    for (let b = 0; b < 5; b++) {
      const pt = bfGeos.bellAnchors[b + 1];
      const bl = new THREE.Mesh(bfGeos.bellGeo, bouquetBellMat);
      bl.position.set(pt.x * 0.76, pt.y * 0.76, pt.z * 0.76);
      bl.scale.setScalar(0.88 - b * 0.05);
      stemWrap.add(bl);
    }
    bouquetGroup.add(stemWrap);
  }
  const ribbonCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.102, 0.022, 8, 18)), ribbonMat);
  ribbonCollar.rotation.x = Math.PI * 0.5;
  ribbonCollar.position.y = -0.05;
  const bowLoopGeo = tracker.geo(new THREE.TorusGeometry(0.052, 0.016, 6, 16));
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
  bouquetHalo.scale.set(1.25, 1.25, 1);
  bouquetGroup.add(bouquetHalo);

  bouquetGroup.scale.setScalar(0.78);
  benchWorkGroup.add(bouquetGroup);

  // Fresh cut unarranged bellflower sprigs lying beside vase on the lace linen
  for (let f = 0; f < 2; f++) {
    const cutStem = new THREE.Mesh(bfGeos.stemGeo, bfStemMat);
    cutStem.position.set(-0.22 + f * 0.14, 1.055, -0.18 + f * 0.12);
    cutStem.rotation.set(Math.PI * 0.46, 0.6 + f * 0.4, 0);
    cutStem.scale.setScalar(0.45);
    benchWorkGroup.add(cutStem);
  }

  group.add(benchWorkGroup);

  // 2G. Warm Ivory-Wood & Mist-Blue Cast-Iron Vine-Crest Conservatory Bench (x: 8.8, z: -2.0) + Frosted Lotus Pendant Lamps
  const vineBenchWrap = new THREE.Group();
  vineBenchWrap.position.set(8.8, 0, -2.0);
  vineBenchWrap.rotation.y = -0.12;

  const baseBench = H.createWoodenBench(tracker, { scale: 1.08 });
  // Distinct two-tone aristocratic finish: warm ivory wood slats + mist-blue cast-iron scrollwork + champagne-gold bolts (zero white-on-white!)
  const benchIvoryWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf2e7d6,
    map: woodBase?.map || null,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
    roughness: 0.54,
    metalness: 0.02,
  }));
  const benchMistIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6c84a0,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    roughness: 0.36,
    metalness: 0.68,
  }));
  baseBench.traverse((ch) => {
    if (!ch.isMesh || !ch.material) return;
    if (ch.material.metalness < 0.2) {
      ch.material = benchIvoryWoodMat;
    } else if (ch.material.color && ch.material.color.r < 0.35) {
      ch.material = benchMistIronMat;
    } else {
      ch.material = brassMat;
    }
  });
  vineBenchWrap.add(baseBench);

  // Decorative mist-blue wrought-iron upper crest arch + clean restrained rose/ivy swag strictly ABOVE backrest slats (zero slat/grass clipping!)
  const benchCrest = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.48, 0.030, 8, 22, Math.PI)), benchMistIronMat);
  benchCrest.position.set(0, 1.08, -0.37);
  const benchCrestFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 10, 8)), brassMat);
  benchCrestFinial.position.set(0, 1.56, -0.37);
  vineBenchWrap.add(benchCrest, benchCrestFinial);
  for (let v = 0; v < 7; v++) {
    const u = 0.12 + (v / 6) * 0.76;
    const ang = Math.PI * u;
    const vx = Math.cos(ang) * 0.49;
    const vy = 1.12 + Math.sin(ang) * 0.49;
    const lf = new THREE.Mesh(ivyLeafGeo, v % 2 === 0 ? ivyLeafMatA : ivyLeafMatB);
    lf.position.set(vx, vy, -0.33);
    lf.rotation.set(0.18, (u - 0.5) * 0.5, ang - Math.PI * 0.5);
    lf.scale.setScalar(0.50);
    vineBenchWrap.add(lf);
    if (v % 2 === 1) {
      const fl = new THREE.Mesh(roseSculptedGeo, whiteRoseMat);
      fl.position.set(vx, vy + 0.02, -0.29);
      fl.rotation.x = Math.PI * 0.42;
      fl.scale.setScalar(0.56);
      vineBenchWrap.add(fl);
    }
  }

  // Soft Draped Pleated Knitted Cashmere Throw Blanket wrapping smoothly over backrest, seat & front knee-roll (replaces rigid brick!)
  const throwGeo = tracker.geo(new THREE.PlaneGeometry(0.58, 0.88, 24, 26));
  {
    const tp = throwGeo.attributes.position;
    const drapePts = [
      new THREE.Vector2(-0.32, 0.82),
      new THREE.Vector2(-0.27, 0.64),
      new THREE.Vector2(-0.21, 0.525),
      new THREE.Vector2(-0.02, 0.518),
      new THREE.Vector2(0.18, 0.516),
      new THREE.Vector2(0.285, 0.502),
      new THREE.Vector2(0.322, 0.41),
      new THREE.Vector2(0.335, 0.25),
    ];
    const drapeCurve = new THREE.SplineCurve(drapePts);
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i); // -0.29..0.29
      const y = tp.getY(i); // -0.44..0.44
      const t = Math.max(0, Math.min(1, 0.5 - y / 0.88)); // 0 backrest top -> 1 front hang hem
      const uNorm = (x + 0.29) / 0.58;
      const cp = drapeCurve.getPoint(t);
      // Soft knitted pleats & gentle organic hem drape
      const pleatAmp = 0.011 + 0.014 * Math.pow(t, 1.4);
      const pleat = Math.sin(uNorm * Math.PI * 7.0 + t * 1.4) * pleatAmp + Math.cos(uNorm * Math.PI * 13.0) * 0.004;
      const edgeTaper = Math.sin(uNorm * Math.PI);
      const nx = x * (0.96 + 0.08 * t) + Math.sin(t * Math.PI) * 0.022;
      const ny = cp.y + (t > 0.72 ? Math.sin(uNorm * Math.PI * 7.0) * 0.010 * (t - 0.72) : Math.abs(pleat) * 0.55 * edgeTaper);
      const nz = cp.x + pleat * (t > 0.68 ? 1.15 : 0.45);
      tp.setXYZ(i, nx, ny, nz);
    }
    throwGeo.computeVertexNormals();
  }
  const throwTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, '#a6c4e2');
    g.addColorStop(0.5, '#b6d2ec');
    g.addColorStop(1.0, '#9ebcdd');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // Soft knit rib weave
    ctx.strokeStyle = 'rgba(244, 249, 255, 0.24)';
    ctx.lineWidth = 2;
    for (let kx = 4; kx < 256; kx += 8) {
      ctx.beginPath(); ctx.moveTo(kx, 0); ctx.lineTo(kx, 256); ctx.stroke();
    }
    // Elegant warm-cream & pale-gold border stripes near hem
    ctx.fillStyle = 'rgba(246, 241, 230, 0.82)';
    ctx.fillRect(0, 212, 256, 12);
    ctx.fillStyle = 'rgba(218, 192, 128, 0.78)';
    ctx.fillRect(0, 228, 256, 5);
    ctx.fillStyle = 'rgba(246, 241, 230, 0.76)';
    ctx.fillRect(0, 238, 256, 8);
    const t = tracker.tex(setSrgb(THREE, new THREE.CanvasTexture(c)));
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  })();
  const shawlMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: throwTex,
    ...(resolveNormalTex(null, 'tapestry', 3, 3) ? { normalMap: resolveNormalTex(null, 'tapestry', 3, 3), normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    roughness: 0.90,
    metalness: 0.01,
    side: THREE.DoubleSide,
  }));
  const shawl = new THREE.Mesh(throwGeo, shawlMat);
  shawl.position.set(0.56, 0.0, 0.0);
  shawl.castShadow = true;
  // Grounded porcelain teacup & matching saucer seated squarely on seat slat (y = 0.502)
  const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.062, 0.014, 16)), porcelainMat);
  saucer.position.set(-0.74, 0.506, 0.04);
  const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.038, 0.078, 14)), porcelainMat);
  cup.position.set(-0.74, 0.550, 0.04);
  const cupRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.005, 6, 16)), brassMat);
  cupRim.rotation.x = Math.PI * 0.5;
  cupRim.position.set(-0.74, 0.588, 0.04);
  vineBenchWrap.add(shawl, saucer, cup, cupRim);
  group.add(vineBenchWrap);

  // Warm Frosted Snow-Porcelain Glass Lotus Pendant Lamps with Gilded Meridional Ribs & Sockets (fixed outward normals!)
  const pendantShadeGeo = createVictorianBellShadeGeo(THREE, tracker, 0.38, 0.32);
  const pendantRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.382, -0.004, 0),
    new THREE.Vector3(0.358, 0.046, 0),
    new THREE.Vector3(0.305, 0.110, 0),
    new THREE.Vector3(0.229, 0.186, 0),
    new THREE.Vector3(0.160, 0.250, 0),
    new THREE.Vector3(0.086, 0.320, 0),
  ]);
  const pendantRibGeo = tracker.geo(new THREE.TubeGeometry(pendantRibCurve, 14, 0.0068, 6, false));
  const pendantSocketGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.078, 0.00),
    new THREE.Vector2(0.105, 0.02),
    new THREE.Vector2(0.082, 0.065),
    new THREE.Vector2(0.054, 0.11),
    new THREE.Vector2(0.064, 0.14),
    new THREE.Vector2(0.040, 0.18),
  ], 18));
  const pendantLowerRimGeo = tracker.geo(new THREE.TorusGeometry(0.376, 0.009, 8, 32));
  pendantLowerRimGeo.rotateX(Math.PI * 0.5);

  function addPendantShadeHardware(parent, scale = 1.0) {
    const hw = new THREE.Group();
    hw.position.y = 0.04;
    hw.scale.setScalar(scale);
    const sock = new THREE.Mesh(pendantSocketGeo, brassMat);
    sock.position.y = 0.31;
    hw.add(sock);
    const rim = new THREE.Mesh(pendantLowerRimGeo, brassMat);
    rim.position.y = 0.002;
    hw.add(rim);
    for (let r = 0; r < 8; r++) {
      const rib = new THREE.Mesh(pendantRibGeo, brassMat);
      rib.rotation.y = (r / 8) * Math.PI * 2;
      hw.add(rib);
    }
    parent.add(hw);
  }

  // Right Pendant Lamp nudged slightly inward/forward (8.25, 5.25, -1.65) to clear rear hanging vine swag cleanly!
  const pendantGroup = new THREE.Group();
  pendantGroup.position.set(8.25, 5.25, -1.65);
  const pendantRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.028, 5.85, 10)), whiteIronMat);
  pendantRod.position.y = 2.925;
  const pendantAnchor = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.09, 0.14, 16)), brassMat);
  pendantAnchor.position.y = 5.80;
  const pendantShadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfbf5ea,
    emissive: new THREE.Color(0xffd994),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.86,
    clearcoatRoughness: 0.18,
    transparent: true,
    opacity: 0.92,
  }));
  const pendantCage = new THREE.Mesh(pendantShadeGeo, pendantShadeMat);
  pendantCage.position.y = 0.04;
  addPendantShadeHardware(pendantGroup, 1.0);
  const pendantGlobeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8e1,
    emissive: new THREE.Color(0xffcf7a),
    emissiveIntensity: 0.72,
    roughness: 0.20,
  }));
  const pendantGlobe = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.17, 16, 12)), pendantGlobeMat);
  pendantGlobe.position.y = -0.02;
  const pendantHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd280,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pendantHalo = new THREE.Sprite(pendantHaloMat);
  pendantHalo.position.y = -0.02;
  pendantHalo.scale.set(1.8, 1.8, 1);
  const pendantLight = new THREE.PointLight(0xffcf7a, 0.85, 11, 1.7);
  pendantLight.position.set(0, -0.35, 0.25);
  pendantGroup.add(pendantRod, pendantAnchor, pendantCage, pendantGlobe, pendantHalo, pendantLight);
  group.add(pendantGroup);

  // Companion Left Frosted Snow-Porcelain Pendant Lamp above the Left Florist Stand
  const leftLampGroup = new THREE.Group();
  leftLampGroup.position.set(-8.6, 5.4, -2.1);
  const leftRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.028, 5.7, 10)), whiteIronMat);
  leftRod.position.y = 2.85;
  const leftAnchor = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.09, 0.14, 16)), brassMat);
  leftAnchor.position.y = 5.65;
  const leftShadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0xc8e8ff),
    emissiveIntensity: 0.20,
    roughness: 0.26,
    metalness: 0.02,
    clearcoat: 0.88,
    clearcoatRoughness: 0.16,
    transparent: true,
    opacity: 0.92,
  }));
  const leftShade = new THREE.Mesh(pendantShadeGeo, leftShadeMat);
  leftShade.position.y = 0.04;
  leftShade.scale.setScalar(0.95);
  addPendantShadeHardware(leftLampGroup, 0.95);
  const leftGlobeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4fbff,
    emissive: new THREE.Color(0xbce8ff),
    emissiveIntensity: 0.62,
    roughness: 0.20,
  }));
  const leftGlobe = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 16, 12)), leftGlobeMat);
  leftGlobe.position.y = -0.02;
  const leftLampLight = new THREE.PointLight(0xdbf2ff, 0.72, 10, 1.7);
  leftLampLight.position.set(0, -0.3, 0.2);
  leftLampGroup.add(leftRod, leftAnchor, leftShade, leftGlobe, leftLampLight);
  group.add(leftLampGroup);

  // 2H. Flanking Snow-White European Doorway Lamps (recolored to snow-iron & cleanly anchored by side portals — zero headless floating lamp at hero left edge!)
  const lampL = H.createWroughtIronLamp(tracker, { height: 3.85, doubleHead: false, color: 0xffe0a0, withLight: false });
  lampL.group.position.set(-14.8, 0, -1.75);
  const lampR = H.createWroughtIronLamp(tracker, { height: 3.85, doubleHead: false, color: 0xffe0a0, withLight: false });
  lampR.group.position.set(14.8, 0, -1.75);
  [lampL.group, lampR.group].forEach((lg) => {
    lg.traverse((ch) => {
      if (ch.isMesh && ch.material && ch.material.color && ch.material.color.r < 0.2 && ch.material.color.b < 0.3) {
        ch.material = whiteIronMat;
      }
    });
  });
  group.add(lampL.group, lampR.group);
  updatables.push(lampL, lampR);

  // European Carved Snow-Porcelain Crystal Garden Bollard Lamps (replaces jarring Japanese temple stone lanterns at ±5.8, 1.35, -9.2!)
  const crystalBollards = [];
  function buildVictorianCrystalBollardLamp(bx, by, bz) {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);

    // Octagonal beveled snow-marble base + fluted turned porcelain bollard column + gilded collar rings
    const baseProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.28, 0.0),
      new THREE.Vector2(0.27, 0.08),
      new THREE.Vector2(0.21, 0.14),
      new THREE.Vector2(0.16, 0.22),
      new THREE.Vector2(0.14, 0.62),
      new THREE.Vector2(0.17, 0.70),
      new THREE.Vector2(0.22, 0.78),
      new THREE.Vector2(0.20, 0.84),
    ];
    const shaft = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(baseProfile, 8)), carvedCopingMat);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    bg.add(shaft);

    [
      { y: 0.14, r: 0.215 },
      { y: 0.78, r: 0.222 },
    ].forEach((rg) => {
      const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rg.r, 0.014, 6, 16)), brassMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.y = rg.y;
      bg.add(collar);
    });

    // Hexagonal Victorian white-iron open lantern cage with 6 slender corner ribs
    const cageFloor = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.20, 0.05, 6)), whiteIronMat);
    cageFloor.position.y = 0.86;
    bg.add(cageFloor);
    const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.42, 6));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(ribGeo, whiteIronMat);
      rib.position.set(Math.cos(a) * 0.165, 1.08, Math.sin(a) * 0.165);
      bg.add(rib);
    }

    // Faceted ice-crystal lantern core (soft controlled crystal radiance, zero blown-out blob)
    const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f7ff,
      emissive: new THREE.Color(0x88d4fc),
      emissiveIntensity: 0.42,
      roughness: 0.10,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    }));
    const crystalCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.115, 0)), coreMat);
    crystalCore.scale.set(0.85, 1.55, 0.85);
    crystalCore.position.y = 1.08;
    const glassShade = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.168, 0.148, 0.38, 6)),
      tracker.mat(new THREE.MeshPhysicalMaterial({
        color: 0xeaf7ff,
        roughness: 0.08,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      }))
    );
    glassShade.position.y = 1.08;
    bg.add(crystalCore, glassShade);

    // Ornate European domed cupola cap & gilded spire finial (100% Victorian, zero pagoda eaves!)
    const domeCap = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.21, 0.0),
      new THREE.Vector2(0.19, 0.05),
      new THREE.Vector2(0.14, 0.12),
      new THREE.Vector2(0.06, 0.19),
      new THREE.Vector2(0.028, 0.26),
      new THREE.Vector2(0.042, 0.30),
      new THREE.Vector2(0.004, 0.38),
    ], 12)), whiteIronMat);
    domeCap.position.y = 1.28;
    const capGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.195, 0.012, 6, 18)), brassMat);
    capGoldRing.rotation.x = Math.PI * 0.5;
    capGoldRing.position.y = 1.29;
    bg.add(domeCap, capGoldRing);

    group.add(bg);
    crystalBollards.push({ coreMat, crystalCore, phase: bx * 0.4 });
  }
  buildVictorianCrystalBollardLamp(-5.8, 1.40, -9.2);
  buildVictorianCrystalBollardLamp(5.8, 1.40, -9.2);

  // 2J. 44 Fine Crystalline Dew-Dust Motes Dancing Inside the Volumetric Sunbeams (refined delicate size!)
  const dustCount = 44;
  const dustMotes = [];
  for (let i = 0; i < dustCount; i++) {
    const dMat = tracker.mat(new THREE.SpriteMaterial({
      map: mistBaseTex,
      color: i % 3 === 0 ? 0xe0f8ff : 0xfff8e6,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const dsp = new THREE.Sprite(dMat);
    const bx = -13.5 + rng() * 27.0;
    const by = 1.2 + rng() * 6.8;
    const bz = -8.5 + rng() * 9.5;
    dsp.position.set(bx, by, bz);
    const dsc = 0.055 + rng() * 0.065;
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
    waveOriginX: -4.45,
    waveOriginZ: -1.65,
    // ② Greenhouse Mist Rainbow Curtain (0 = off, 1 = soft misty bow, 2 = full vibrant double bow)
    rainbowMode: 0,
    rainbowOpacity: 0,
    valveAngle: 0,
    valveSpinVel: 0,
    // ③ Florist Bouquet Arrangement (starts lush & blooming at 0.78!)
    bouquetStage: 0,
    bouquetTargetScale: 0.78,
    bouquetScale: 0.78,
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
    const mk = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false, opacity: 0.16 });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    allMarkers.push(mk);
  }

  // Offset bellflower marker cleanly left of Aino's watering can sightline; align valve marker with relocated bronze steam valve assembly!
  addHotspotMarker(-4.45, -1.65, 0xbae6fd);
  addHotspotMarker(1.95, -0.95, 0xfde68a);
  addHotspotMarker(-8.6, -0.9, 0xa5f3fc);
  addHotspotMarker(8.8, -0.9, 0xfef08a);
  addHotspotMarker(4.8, -1.6, 0xe0f2fe);

  const bouquetNotes = [
    '你剪去多余叶梗，用银蓝丝带系好一束凝着薄霜的北极铃兰——清冽花香拂散了所有疲惫。',
    '你轻倾紫铜洒水壶为瓷瓶续上冰露，新绽的铃兰花铃轻轻晃动，像是想送给远方的姐姐们。',
    '你整理好瓶中晶莹的铃兰花束，在花签上悄悄写下：「愿今年冬天也能在温室里悠闲晒太阳」。',
  ];

  const interactables = [
    {
      id: 'bellflower_bloom',
      label: '唤醒北极铃兰·霜萤齐放',
      prompt: '按 [E] 释放冰系微魔力·唤醒北极铃兰星海',
      x: -4.45,
      z: -1.65,
      radius: 2.35,
      onInteract(actCtx) {
        fxState.bellflowerStarSea = true;
        fxState.waveActive = true;
        fxState.waveTime = 0;
        fxState.waveOriginX = actCtx.playerPos ? actCtx.playerPos.x : -4.45;
        fxState.waveOriginZ = actCtx.playerPos ? actCtx.playerPos.z : -1.65;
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
      label: '旋转喷泉蒸汽阀门·凝聚彩虹幕',
      prompt: '按 [E] 旋转复古青铜蒸汽阀组·唤出温室悬浮彩虹',
      x: 1.95,
      z: -0.95,
      radius: 2.3,
      onInteract(actCtx) {
        fxState.rainbowMode = (fxState.rainbowMode + 1) % 3;
        fxState.valveSpinVel = fxState.rainbowMode === 0 ? -7.5 : 8.5;
        poolMat.uniforms.uRippleT.value = poolMat.uniforms.uTime.value;
        actCtx.playSfx('water');
        if (fxState.rainbowMode === 1) {
          scheduleSfx(() => actCtx.playSfx('chime'), 140);
          actCtx.triggerAtmospherePulse({ color: 0xe0f8ff, intensity: 4.8, x: 0, y: 4.5, z: -3.2 });
          actCtx.notify('✦ 复古青铜蒸汽阀轻转，细密水雾腾空散开——玻璃穹顶下缓缓浮现出一道晶莹的 3D 悬浮小彩虹！', 4400);
        } else if (fxState.rainbowMode === 2) {
          scheduleSfx(() => actCtx.playSfx('crystal'), 120);
          actCtx.triggerAtmospherePulse({ color: 0xfef3c7, intensity: 5.8, x: 0, y: 5.2, z: -3.2 });
          actCtx.notify('✦ 喷雾调至全盛虹彩档——双重七彩弧形虹幕横跨温室穹顶，万千水雾折出璀璨星芒！', 4400);
        } else {
          actCtx.notify('你轻轻关小了青铜蒸汽阀门，水雾渐散，悬浮彩虹在微光中温柔隐去。', 3400);
        }
      },
    },
    {
      id: 'florist_bouquet',
      label: '在园艺工作台插一束铃兰花束',
      prompt: '按 [E] 在雪瓷花艺台亲手插一束铃兰花束',
      x: -8.6,
      z: -0.9,
      radius: 2.25,
      onInteract(actCtx) {
        fxState.bouquetStage = (fxState.bouquetStage % 3) + 1;
        fxState.bouquetTargetScale = 0.84 + fxState.bouquetStage * 0.10;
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

    // 0. Keep Sylvia's feathered dual-layer boot contact shadow locked cleanly beneath her feet!
    if (typeof env.playerX === 'number' && typeof env.playerZ === 'number') {
      playerShadowGroup.position.set(env.playerX, 0, env.playerZ);
    }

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

    // 4. Update 4 soft diagonal morning Tyndall shafts (opacity cut ~58% to preserve crisp ironwork & zero white blowout!)
    const shaftCol = duskF > 0.45 ? 0xffc690 : nightF > 0.5 ? 0x8ab8f5 : 0xeaf4ff;
    const shaftOp = (0.036 + sunF * 0.044 + duskF * 0.050 + nightF * 0.030 + flash * 0.085) * (1 - fogD * 0.25);
    for (let i = 0; i < domeShafts.length; i++) {
      domeShafts[i].setState(shaftCol, shaftOp, elapsed + i * 0.8);
    }

    // Door glass subtle mood reactivity
    leftDoor.doorGlassMat.emissiveIntensity = 0.18 + nightF * 0.42 + flash * 0.45;
    rightDoor.doorGlassMat.emissiveIntensity = 0.16 + sunF * 0.12 + duskF * 0.20 + nightF * 0.26;

    // 5. Innovation ①: Arctic Bellflower Radial Resonance Wave & 72 Rising Frost Spores
    if (fxState.waveActive) {
      fxState.waveTime += dt;
      const waveDist = fxState.waveTime * 7.2;
      const normRad = Math.min(1.25, waveDist / 17.0);
      pulseRingMat.uniforms.uRadius.value = normRad;
      pulseRingMat.uniforms.uAlpha.value = Math.max(0, 1.0 - fxState.waveTime / 2.8) * 0.65;
      if (fxState.waveTime > 3.2) {
        fxState.waveActive = false;
        pulseRingMat.uniforms.uAlpha.value = 0;
      }
    }

    const baseBellGlow = (fxState.bellflowerStarSea ? 0.92 : 0.22) + nightF * 0.46 + duskF * 0.16;
    const lotusPulse = 0.92 + 0.08 * Math.sin(elapsed * 2.1);
    snowLotusPetalMat.emissiveIntensity = (0.14 + nightF * 0.34 + duskF * 0.12 + (fxState.bellflowerStarSea ? 0.45 : 0)) * lotusPulse;
    snowLotusCoreMat.emissiveIntensity = (0.26 + nightF * 0.48 + (fxState.bellflowerStarSea ? 0.58 : 0)) * lotusPulse;
    for (let i = 0; i < bellflowerClusters.length; i++) {
      const bf = bellflowerClusters[i];
      if (fxState.waveActive) {
        const d = Math.hypot(bf.x - fxState.waveOriginX, bf.z - fxState.waveOriginZ);
        const frontDist = Math.abs(d - fxState.waveTime * 7.2);
        if (frontDist < 1.35) {
          bf.glowBoost = Math.max(bf.glowBoost, (1.0 - frontDist / 1.35) * 1.85);
          bf.swayImpulse = Math.max(bf.swayImpulse, (1.0 - frontDist / 1.35) * 0.24);
        }
      }
      bf.glowBoost = Math.max(0, bf.glowBoost - dt * 0.55);
      bf.swayImpulse = Math.max(0, bf.swayImpulse - dt * 0.42);

      const shimmer = 0.90 + 0.10 * Math.sin(elapsed * 2.6 + bf.phase);
      bf.bellMat.emissiveIntensity = (baseBellGlow + bf.glowBoost) * shimmer;

      const haloOp = Math.min(0.68, (fxState.bellflowerStarSea ? 0.22 : 0.03) + nightF * 0.14 + bf.glowBoost * 0.30);
      bf.haloMat.opacity = haloOp * shimmer;
      const hSc = 0.88 + bf.glowBoost * 0.34;
      bf.halo.scale.set(hSc, hSc, 1);

      const swayAmt = 0.022 + windS * 0.032 + bf.swayImpulse;
      bf.stemPivot.rotation.z = Math.sin(elapsed * (1.8 + bf.swayImpulse * 6.0) + bf.phase) * swayAmt;
      bf.stemPivot.rotation.x = Math.cos(elapsed * 1.4 + bf.phase) * swayAmt * 0.65;
      if (bf.swayImpulse > 0.01) {
        for (let s = 0; s < bf.subStems.length; s++) {
          bf.subStems[s].rotation.z = Math.sin(elapsed * 10.5 + s * 1.9 + bf.phase) * bf.swayImpulse * 0.85;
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
      sp.mat.opacity = envFade * twinkle * 0.88;
      const sc = sp.size * (0.75 + 0.45 * envFade);
      sp.sp.scale.set(sc, sc, 1);
    }

    // 6. Innovation ②: Antique-Bronze Valve Spin, Transparent Water Curtain Shader, Foam Rings, Soft Droplets & Floating 3D Rainbow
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
      rainbowMat.uniforms.uIntensity.value = fxState.rainbowMode === 2 ? 1.24 : 1.00;
      rainbowSecondaryMat.uniforms.uTime.value = elapsed * 0.85;
      rainbowSecondaryMat.uniforms.uOpacity.value = Math.max(0, fxState.rainbowOpacity - 0.15) * (fxState.rainbowMode === 2 ? 1.0 : 0.55);
      rainbowLight.intensity = fxState.rainbowOpacity * (fxState.rainbowMode === 2 ? 2.4 : 1.5);

      for (let i = 0; i < rainbowMotes.length; i++) {
        const m = rainbowMotes[i];
        m.sp.position.x = m.baseX + Math.sin(elapsed * 1.1 + m.phase) * m.amp;
        m.sp.position.y = m.baseY + Math.cos(elapsed * 1.4 + m.phase) * m.amp * 0.8;
        m.mat.opacity = fxState.rainbowOpacity * (0.45 + 0.45 * Math.sin(elapsed * 3.4 + m.phase));
      }
    }

    // Update fountain pool caustics, transparent streaming water veils, airy crown jet, churning foam rings & fine droplets
    poolMat.uniforms.uTime.value = elapsed;
    poolMat.uniforms.uMistBoost.value = fxState.rainbowOpacity;
    waterVeilShaderMat.uniforms.uTime.value = elapsed;
    waterVeilShaderMat.uniforms.uMistBoost.value = fxState.rainbowOpacity;
    crownJetMat.uniforms.uTime.value = elapsed;
    crownJetMat.uniforms.uMistBoost.value = fxState.rainbowOpacity;
    foamRingMat.uniforms.uTime.value = elapsed;
    fountainLight.intensity = 0.45 + nightF * 0.90 + fxState.rainbowOpacity * 0.80 + 0.08 * Math.sin(elapsed * 3.8);

    const mistSurge = 1.0 + fxState.rainbowOpacity * 1.15;
    for (let i = 0; i < mistSprites.length; i++) {
      const m = mistSprites[i];
      m.life += dt * m.speed * (0.85 + fxState.rainbowOpacity * 0.45);
      if (m.life >= 1.0) m.life -= 1.0;
      const t = m.life;
      if (m.kind === 'crown') {
        // Sparkling crystal droplets leaping UP from the lotus-bud crown nozzle and arcing into top bowl!
        const spread = 0.03 + t * 0.44 * m.radSpd;
        const mx = Math.cos(m.ang + elapsed * 0.25) * spread;
        const mz = -3.2 + Math.sin(m.ang + elapsed * 0.25) * spread;
        const my = 3.48 + Math.sin(t * Math.PI) * (0.36 + fxState.rainbowOpacity * 0.14) - t * t * 0.48;
        m.sp.position.set(mx, my, mz);
        const fade = Math.sin(t * Math.PI);
        m.mat.opacity = fade * (0.34 + fxState.rainbowOpacity * 0.16);
        const sc = m.baseScale * (0.75 + 0.50 * fade);
        m.sp.scale.set(sc, sc * 1.35, 1);
      } else if (m.kind === 'droplet') {
        // Delicate arcing crystal water droplets leaping from bowl rims down into lower basins
        const tierR = m.tierIdx === 0 ? 0.50 : m.tierIdx === 1 ? 0.86 : 1.26;
        const startY = m.tierIdx === 0 ? 3.00 : m.tierIdx === 1 ? 2.24 : 1.38;
        const dropSpan = m.tierIdx === 0 ? 0.78 : m.tierIdx === 1 ? 0.92 : 0.84;
        const spread = tierR + t * 0.42 * m.radSpd;
        const mx = Math.cos(m.ang + elapsed * 0.16) * spread;
        const mz = -3.2 + Math.sin(m.ang + elapsed * 0.16) * spread;
        const my = startY + Math.sin(t * Math.PI) * 0.18 - t * t * dropSpan;
        m.sp.position.set(mx, my, mz);
        const fade = Math.sin(t * Math.PI);
        m.mat.opacity = fade * (0.28 + fxState.rainbowOpacity * 0.16);
        const sc = m.baseScale * (0.75 + 0.45 * fade);
        m.sp.scale.set(sc, sc * 1.25, 1);
      } else {
        // Fine aerated white splash mist rising softly right where falling curtains hit lower pool
        const landR = m.tierIdx === 0 ? 0.62 : m.tierIdx === 1 ? 1.02 : 1.48;
        const landY = m.tierIdx === 0 ? 2.22 : m.tierIdx === 1 ? 1.34 : 0.56;
        const spread = landR + Math.pow(t, 0.78) * 0.42 * mistSurge * m.radSpd;
        const mx = Math.cos(m.ang + elapsed * 0.22) * spread;
        const mz = -3.2 + Math.sin(m.ang + elapsed * 0.22) * spread;
        const my = landY + Math.sin(t * Math.PI * 0.85) * (0.48 + fxState.rainbowOpacity * 0.55);
        m.sp.position.set(mx, my, mz);
        const fade = Math.sin(t * Math.PI);
        m.mat.opacity = fade * (0.12 + fxState.rainbowOpacity * 0.14);
        const sc = m.baseScale * (0.62 + t * 1.10) * (1.0 + fxState.rainbowOpacity * 0.24);
        m.sp.scale.set(sc, sc, 1);
      }
    }

    // 7. Micro-Interaction ③: Florist Stand Lush Bellflower Bouquet & Shimmering Ice-Dew Mist
    fxState.bouquetScale += (fxState.bouquetTargetScale - fxState.bouquetScale) * (1 - Math.exp(-dt * 3.4));
    bouquetGroup.scale.setScalar(fxState.bouquetScale);
    bouquetGroup.rotation.y = Math.sin(elapsed * 0.8) * 0.06;
    bouquetHaloMat.opacity = Math.max(0, (fxState.bouquetScale - 0.72) * 0.48) * (0.85 + 0.15 * Math.sin(elapsed * 3.0));

    if (fxState.wateringTimer > 0) {
      fxState.wateringTimer = Math.max(0, fxState.wateringTimer - dt);
      const p = Math.sin(Math.min(1, fxState.wateringTimer / 2.6) * Math.PI);
      carafeGroup.position.y = 1.03 + p * 0.36;
      carafeGroup.position.x = 0.72 - p * 0.26;
      carafeGroup.rotation.z = p * 0.42;
      dropMat.opacity = p * 0.82;
      for (let d = 0; d < pourDrops.length; d++) {
        const dr = pourDrops[d];
        const ft = (elapsed * 2.1 + dr.phase) % 1.0;
        const da = dr.phase * Math.PI * 2 + elapsed * 1.6;
        dr.mesh.visible = p > 0.15;
        dr.mesh.position.set(
          0.12 + Math.cos(da) * (0.14 + ft * 0.10),
          1.56 + ft * 0.36,
          -0.02 + Math.sin(da) * (0.14 + ft * 0.10)
        );
      }
    } else {
      carafeGroup.position.set(0.72, 1.03, 0.04);
      carafeGroup.rotation.z = 0;
      dropMat.opacity = 0;
      for (let d = 0; d < pourDrops.length; d++) pourDrops[d].mesh.visible = false;
    }

    // 8. Micro-Interaction ④: Restrained Daytime / Cozy Dusk-Night Conservatory Pendant Lamps & European Crystal Bollards
    const warmLv = 0.22 + duskF * 0.58 + nightF * 0.98 + fxState.benchWarmth * 0.82;
    const lampFlicker = 0.96 + 0.04 * Math.sin(elapsed * 5.8);
    pendantGlobeMat.emissiveIntensity = warmLv * 1.35 * lampFlicker;
    pendantShadeMat.emissiveIntensity = (0.16 + warmLv * 0.24) * lampFlicker;
    pendantHaloMat.opacity = Math.min(0.62, warmLv * 0.26);
    pendantLight.intensity = warmLv * 1.75 * lampFlicker;
    const pScale = 1.65 + fxState.benchWarmth * 0.85;
    pendantHalo.scale.set(pScale, pScale, 1);

    const leftLv = 0.20 + duskF * 0.48 + nightF * 0.88;
    leftGlobeMat.emissiveIntensity = leftLv * 1.20;
    leftShadeMat.emissiveIntensity = 0.14 + leftLv * 0.22;
    leftLampLight.intensity = leftLv * 1.45;

    for (let i = 0; i < crystalBollards.length; i++) {
      const cb = crystalBollards[i];
      cb.coreMat.emissiveIntensity = (0.28 + duskF * 0.35 + nightF * 0.72) * (0.94 + 0.06 * Math.sin(elapsed * 2.2 + cb.phase));
      cb.crystalCore.rotation.y = elapsed * 0.35 + cb.phase;
    }

    // 9. Natural Parabolic Hanging Ivy Gentle Breeze Sway
    for (let i = 0; i < hangingIvies.length; i++) {
      const iv = hangingIvies[i];
      const amp = 0.018 + windS * 0.042;
      iv.pivot.rotation.z = Math.sin(elapsed * iv.speed + iv.phase) * amp;
      iv.pivot.rotation.x = Math.cos(elapsed * iv.speed * 0.7 + iv.phase) * amp * 0.50;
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

    // 11. Integrated Steam Valve Hygrometer Needle Reactivity & 48 Restrained Dew-Dust Motes
    const humidityLevel = Math.min(1.0, 0.35 + effectiveGlassRain * 0.35 + fxState.rainbowOpacity * 0.38);
    gNeedle.rotation.z = -0.75 + humidityLevel * 1.45 + Math.sin(elapsed * 0.9) * 0.03;

    const dustAlphaBase = 0.08 + sunF * 0.08 + duskF * 0.09 + nightF * 0.08 + fxState.rainbowOpacity * 0.08;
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
 * 1. 无损可逆隐藏基底 6 棵低模夏日外景树占位与翠绿草坪圆盘，彻底清空窗外低模占位（dispose 100% 复原）；
 * 2. 挂载纯室外冬日公爵府雪松花园全景弧幕 assets/world3d/backdrops/garden_far.webp（fallbackType: 'garden'），
 *    精准下沉高度与拓宽弧幅，使温室后窗只呈现纯室外覆雪冬林、远方公爵府雪顶尖塔与清蓝冬晴天空，
 *    彻底消灭窗外双层室内玻璃花房鬼影，同时严控自发光保持零死白曝光；
 * 3. 铺设低明度冷蓝雪原基座、极轻薄两翼地平线银雾带、柔美窗外飘雪微粒与克制晶莹的穹顶晨光尘。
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

/** 程序化窗外冬林薄银雾水平飘带贴图（四边羽化零硬边，柔和冷青低亮度不糊白） */
function createWinterMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const blobs = [
    [0.20, 0.56, 0.20, 0.34, 0.26],
    [0.42, 0.50, 0.26, 0.38, 0.34],
    [0.62, 0.52, 0.25, 0.38, 0.32],
    [0.82, 0.56, 0.18, 0.32, 0.24],
  ];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, rx, ry, alpha] = blobs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(212, 232, 248, ${alpha})`);
    grad.addColorStop(0.55, `rgba(176, 208, 238, ${(alpha * 0.45).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(176, 208, 238, 0)');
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

/** 窗外覆雪冬原柔和微纹理（清冷浅蓝雪地起伏，避免过曝反白） */
function createSnowGroundTexture(THREE, tracker) {
  const sz = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, sz);
  grad.addColorStop(0, '#b5cfe6');
  grad.addColorStop(0.5, '#cde0f2');
  grad.addColorStop(1, '#dcebf7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  const rng = makeRng(60519);
  for (let i = 0; i < 36; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const pr = 16 + rng() * 38;
    const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
    const cool = i % 2 === 0;
    g.addColorStop(0, cool ? 'rgba(148,184,222,0.22)' : 'rgba(236,246,255,0.24)');
    g.addColorStop(1, 'rgba(220,236,252,0)');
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

/** 柔和雪花圆点贴图（NormalBlending 使用，零死白爆点） */
function createSoftSnowflakeTex(THREE, tracker) {
  const sz = 64;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  g.addColorStop(0.0, 'rgba(238,248,255,0.92)');
  g.addColorStop(0.42, 'rgba(208,232,252,0.52)');
  g.addColorStop(1.0, 'rgba(186,218,248,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  const tex = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 窗外冬日大气透视柔雾幕（柔和虚化远景画窗格防重影，聚焦覆雪冬松与冰蓝晴空） */
function createWinterAerialHazeTexture(THREE, tracker) {
  const w = 256;
  const h = 256;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const vGrad = ctx.createLinearGradient(0, h, 0, 0);
  vGrad.addColorStop(0.00, 'rgba(202, 224, 244, 0.42)');
  vGrad.addColorStop(0.28, 'rgba(196, 220, 244, 0.28)');
  vGrad.addColorStop(0.62, 'rgba(184, 214, 242, 0.14)');
  vGrad.addColorStop(0.88, 'rgba(176, 208, 240, 0.04)');
  vGrad.addColorStop(1.00, 'rgba(176, 208, 240, 0.00)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  // 左右边沿柔和羽化，杜绝垂直截断硬边
  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, w, 0);
  hGrad.addColorStop(0.00, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.14, 'rgba(255,255,255,1)');
  hGrad.addColorStop(0.86, 'rgba(255,255,255,1)');
  hGrad.addColorStop(1.00, 'rgba(255,255,255,0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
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
  //    保留 58m 天穹球幕与全部温室玻璃穹顶/雨丝着色器；dispose() 100% 复原
  // ===========================================================================
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (!ch) continue;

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
  // 2. 纯室外冬日公爵府雪松花园全景弧幕（assets/world3d/backdrops/garden_far.webp）
  //    拓宽弧幅（width = 116, height = 36, curveRadius = 110）并下沉至 y = 3.2，
  //    将画面两侧前景廊柱/拱门与底部花圃藏出温室玻璃窗外，使后窗精准呈现纯室外覆雪雪松冬林、
  //    远景雪顶庄园尖塔与清蓝冬晴天空，彻底消灭双层室内花房重影！
  // ===========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/garden_far.webp',
    fallbackType: 'garden',
    width: 116,
    height: 36,
    curveRadius: 110,
    fog: true,
    opacity: 0.99,
    tint: 0xd0e6fa,
    edgeFade: true,
    emissiveIntensity: 0.16,
    parallax: 0.09,
    segsX: 48,
    segsY: 6,
    depthWrite: false,
  });
  backdrop.position.set(0, 3.2, -28.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = 1;
  }
  group.add(backdrop);

  // 柔和冬日低地平线大气透视薄雾幕（温和衔接窗台底沿与室外覆雪冬林，保持晴空与雪松层次通透）
  const aerialHazeTex = createWinterAerialHazeTexture(THREE, tracker);
  let aerialHazeMat = null;
  if (aerialHazeTex) {
    aerialHazeMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: aerialHazeTex,
      color: 0xcce4f8,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      fog: false,
    }));
    const aerialHazePlane = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(86, 15.0)),
      aerialHazeMat
    );
    aerialHazePlane.position.set(0, 6.2, -20.5);
    aerialHazePlane.renderOrder = 1;
    group.add(aerialHazePlane);
  }

  // ===========================================================================
  // 3. 窗外覆雪冬原基座（无任何原始圆锥树，与远景弧幕无缝衔接）
  // ===========================================================================
  const snowGroundTex = createSnowGroundTexture(THREE, tracker);
  const snowApronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc6dcf0,
    map: snowGroundTex,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const snowApron = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(114, 38)),
    snowApronMat
  );
  snowApron.rotation.x = -Math.PI * 0.5;
  snowApron.position.set(0, -0.05, -29.8);
  group.add(snowApron);

  // ===========================================================================
  // 4. 窗外低地平线轻薄银雾层 + 极克制左上方斜射晨曦微光（杜绝中央穹顶死白！）
  // ===========================================================================
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistRibbonTex = createWinterMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];

  if (mistRibbonTex) {
    // 仅在窗外低矮地平线与左右远翼铺设极轻薄柔雾，彻底让出中央雪松远景画幅
    const ribbonSpecs = [
      { x: -16.5, y: 1.9, z: -15.2, w: 26, h: 3.6, baseOp: 0.08, speed: 0.30, phase: 0.4 },
      { x: 0.0,   y: 1.6, z: -17.8, w: 30, h: 3.0, baseOp: 0.06, speed: 0.24, phase: 1.9 },
      { x: 17.0,  y: 1.9, z: -15.4, w: 26, h: 3.6, baseOp: 0.08, speed: 0.28, phase: 3.4 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistRibbonTex,
        color: 0xc4ddf4,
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

  // 压控 75% 的斜向清晨微光氛围精灵（偏左上晨光来向，完全避开中央穹顶核爆区）
  const domeGlowSprites = [];
  if (glowTex) {
    const glowSpecs = [
      { x: -12.5, y: 12.0, z: -16.8, sx: 18, sy: 10, baseOp: 0.055, col: 0xffecc8, phase: 0.8 },
      { x:  12.5, y: 11.4, z: -17.2, sx: 16, sy: 9,  baseOp: 0.042, col: 0xb8dcfa, phase: 2.7 },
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
  // 5. R7 窗外静谧冬林飘雪微粒 + 柔和克制的穹顶微光尘
  // ===========================================================================
  const densityScale = isSoftware ? 0.60 : 1.0;

  // 5a. 窗外玻璃后轻盈飘落的冬雪微粒（NormalBlending，清透自然绝不叠白块）
  const snowCount = Math.round(120 * densityScale);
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
    snowVel[i3 + 1] = -0.34 - snowRng() * 0.40;
    snowVel[i3 + 2] = (snowRng() - 0.5) * 0.06;
    snowPhase[i] = snowRng() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const softSnowTex = createSoftSnowflakeTex(THREE, tracker) || glowTex;
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    ...(softSnowTex ? { map: softSnowTex } : {}),
    color: 0xe2f2ff,
    size: 0.14,
    transparent: true,
    opacity: 0.34,
    blending: THREE.NormalBlending,
    depthWrite: false,
    fog: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.renderOrder = 1;
  group.add(snowPoints);

  // 5b. 穹顶高空与窗外冬林细碎轻盈光尘（精致微尘颗粒，告别大块雪球感）
  const exteriorMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(58 * densityScale),
    width: 44,
    height: 10.5,
    depth: 6.5,
    colors: [0xdcf0ff, 0x9bd4fa, 0xf6e6be, 0xcbe4fc],
    size: 8.0,
    opacity: 0.24,
    speed: 0.20,
    seed: 613,
  });
  exteriorMotes.position.set(0, 7.2, -16.8);
  if (exteriorMotes.points) exteriorMotes.points.renderOrder = 1;
  group.add(exteriorMotes);

  const upperDomeMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(46 * densityScale),
    width: 28,
    height: 5.4,
    depth: 5.0,
    colors: [0xe6f4ff, 0xf8e7b8, 0xa8dafc, 0xd4ecfe],
    size: 7.5,
    opacity: 0.19,
    speed: 0.22,
    seed: 677,
  });
  upperDomeMotes.position.set(0, 8.0, -5.6);
  if (upperDomeMotes.points) upperDomeMotes.points.renderOrder = 3;
  group.add(upperDomeMotes);

  // ===========================================================================
  // 6. 零 GC 预分配调色板与实时帧更新
  // ===========================================================================
  const colMistDawn = new THREE.Color(0xc4ddf4);
  const colMistDusk = new THREE.Color(0xebc0a4);
  const colMistNight = new THREE.Color(0x4c74b4);

  const colGlowDawn = new THREE.Color(0xd8ecff);
  const colGlowDusk = new THREE.Color(0xf8c896);
  const colGlowNight = new THREE.Color(0x6ba4e8);

  const colSnowDawn = new THREE.Color(0xe2f2ff);
  const colSnowDusk = new THREE.Color(0xf6dbc2);
  const colSnowNight = new THREE.Color(0xa6cef5);

  const colApronDawn = new THREE.Color(0xc6dcf0);
  const colApronDusk = new THREE.Color(0xcab4b8);
  const colApronNight = new THREE.Color(0x526e98);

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

    // 6a. 全景弧幕相机视差与克制昼夜亮度（彻底扑灭中央穹顶过曝死白）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      const targetEm = 0.13 + sun * 0.07 + dusk * 0.09 + night * 0.12 + flash * 0.20;
      backdrop.material.emissiveIntensity = targetEm;
      if (fog > 0.02) {
        tmpCol.copy(colMistDawn);
        if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.55);
        if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.65);
        backdrop.material.color.lerp(tmpCol, Math.min(0.24, fog * 0.24));
      }
    }

    // 6b. 覆雪外景基座与冬日大气透视轻雾幕随昼夜染光
    tmpCol.copy(colApronDawn);
    if (dusk > 0.01) tmpCol.lerp(colApronDusk, dusk * 0.55);
    if (night > 0.01) tmpCol.lerp(colApronNight, night * 0.72);
    snowApronMat.color.copy(tmpCol);

    if (aerialHazeMat) {
      tmpCol.copy(colMistDawn);
      if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.58);
      if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.72);
      aerialHazeMat.color.copy(tmpCol);
      aerialHazeMat.opacity = Math.min(0.56, 0.30 + fog * 0.24 + dusk * 0.05 - night * 0.06);
    }

    // 6c. 窗外低地平线轻薄银雾飘带缓慢流动
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.62);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.70);
    const windBoost = 0.72 + wind * 1.25;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      r.mesh.position.x = sp.x + Math.sin(elapsed * 0.14 * windBoost + sp.phase) * 3.0 + camX * 0.12;
      r.mesh.position.y = sp.y + Math.cos(elapsed * 0.20 + sp.phase) * 0.20;
      r.mat.color.copy(tmpCol);
      r.mat.opacity = Math.min(0.16, sp.baseOp * (0.82 + fog * 0.95 + dusk * 0.16 + night * 0.14) + flash * 0.06);
    }

    // 6d. 穹顶外克制晨光呼吸（严控上限 <= 0.11）
    tmpCol.copy(colGlowDawn);
    if (dusk > 0.01) tmpCol.lerp(colGlowDusk, dusk * 0.68);
    if (night > 0.01) tmpCol.lerp(colGlowNight, night * 0.72);
    for (let i = 0; i < domeGlowSprites.length; i++) {
      const dg = domeGlowSprites[i];
      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 0.85 + dg.spec.phase);
      dg.mat.color.copy(tmpCol);
      dg.mat.opacity = Math.min(
        0.11,
        dg.spec.baseOp * (0.76 + sun * 0.30 + dusk * 0.22 + night * 0.18) * breathe + flash * 0.08
      );
      dg.sprite.position.x = dg.spec.x + camX * 0.16;
    }

    // 6e. 窗外飘雪微粒循环（零 GC）
    tmpCol.copy(colSnowDawn);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.5);
    if (night > 0.01) tmpCol.lerp(colSnowNight, night * 0.55);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.52, 0.30 + sun * 0.08 + dusk * 0.06 + night * 0.12 + fog * 0.10);

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.25;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.6 + ph) * 0.06) * safeDt;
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

    // 6f. 窗外与穹顶轻盈光尘更新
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
 * 圣阿斯拉 · 北极铃兰温室花坊（flowerhouse）— R3 近景框景与中景建筑精修层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 export function enhanceNear(THREE, ctx, built)
 * - 严格保留中央通道与 hero/near/props/far 四机位主体视野；严禁新增 PointLight（0 盏）
 * - 严守冬日雪瓷配色（冷白/冰蓝/冷翠/香槟淡金，零亮粉/零 rose）；零每帧 GC；无 DOM 安全回退
 * - 精修要点：
 *   1. 前景大柱外移至 x = ±8.50 彻底清出底角切边柱脚并释放左花艺台与右藤蔓长椅；24 边平滑科林斯凹面柱头；
 *      精雕雪瓷凹槽浮雕板 + 淡金藤蔓花环纹饰；内柱内壁配纤巧雪瓷鎏金温室壁灯（0 点光源，清晨 emissive<=0.18）；
 *      彻底移除悬空金杆幽灵白纱帘与顶部海带藤；
 *   2. 后墙全 10 跨统一唯一哥特雪瓷尖拱窗 + 彩璃拱眼；移除与基底重复的第二套穹顶细丝卷草；花圃矮墙仅保留非重叠雕花壁柱与鎏金花结；
 *   3. 实体投射阴影家具下方接触影压低至 <= 0.12 防叠死黑；喷泉与蒸汽阀接触阴影稳落于 3D 大理石基台/石阶。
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

  // 柔和轻透冷蓝灰 AO 接触阴影（彻底告别生硬黑灰圆饼！）
  function addContactShadow(x, z, w, d, opacity = 0.22, { shape = 'oval', y = 0.009, rotY = 0, color = 0x24384e } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // 纯冬日雪瓷冷白/冰蓝花瓣改色
  const coolPetalPalette = [0xf6fcff, 0xe8f5ff, 0xdbeafe, 0xeff6fc, 0xe0f2fe];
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
  // 共享 PBR 雪瓷铁艺、无缝大理石壁柱、香槟鎏金与壁灯磨砂琉璃材质
  // ===========================================================================
  const mats = {
    snowIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5eef8,
      roughness: 0.36,
      metalness: 0.24,
    })),
    snowIronTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcfddeb,
      roughness: 0.40,
      metalness: 0.22,
    })),
    seamlessPorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef4fb,
      roughness: 0.30,
      metalness: 0.08,
      clearcoat: 0.48,
      clearcoatRoughness: 0.24,
    })),
    fluteRecess: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd3e0ee,
      roughness: 0.44,
      metalness: 0.10,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2c882,
      roughness: 0.26,
      metalness: 0.86,
    })),
    softGoldRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcc588,
      roughness: 0.34,
      metalness: 0.72,
    })),
    royalGlassInlay: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1658eb,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.28,
      roughness: 0.12,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    })),
    sconceShade: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff8eb,
      emissive: new THREE.Color(0xffe0a4),
      emissiveIntensity: 0.14,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.72,
      transparent: true,
      opacity: 0.90,
      side: THREE.DoubleSide,
    })),
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4edf6,
      bumpMap: cloneRepeatMap(ashlarBump, 4, 1),
      bumpScale: 0.026,
      roughnessMap: cloneRepeatMap(ashlarRough, 4, 1),
      roughness: 0.60,
      metalness: 0.05,
    })),
    marbleCoping: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf4fb,
      bumpMap: cloneRepeatMap(marbleBump, 4, 1),
      bumpScale: 0.018,
      roughnessMap: cloneRepeatMap(marbleRough, 4, 1),
      roughness: 0.30,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e4f0,
      bumpMap: marbleBump,
      bumpScale: 0.020,
      roughnessMap: marbleRough,
      roughness: 0.38,
      metalness: 0.06,
    })),
    frostBell: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4fbff,
      emissive: new THREE.Color(0x88dafc),
      emissiveIntensity: 0.32,
      roughness: 0.16,
      clearcoat: 0.95,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })),
    vineStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b8458,
      roughness: 0.62,
    })),
  };

  const swayingFoliage = [];
  const scatterClusters = [];

  // ===========================================================================
  // 0. 4 座花拱门与右侧玻璃拱门立体垂坠铃兰细蔓点缀
  //    （彻底移除旧版垂直矩形绿贴图屏风！完全配合基底全新 3D 螺旋缠绕花藤与立体白玫瑰绣球顶冠）
  // ===========================================================================
  const arborPosSpecs = [
    { x: -12.2, z: -3.5, rotY: 0.18, seed: 31 },
    { x: -5.1,  z: -3.4, rotY: 0.08, seed: 47 },
    { x: 4.8,   z: -3.3, rotY: -0.06, seed: 63 },
    { x: 12.2,  z: -3.5, rotY: -0.18, seed: 79 },
  ];
  const arborBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.024, -0.018),
    new THREE.Vector2(0.044, -0.058),
    new THREE.Vector2(0.052, -0.088),
    new THREE.Vector2(0.044, -0.084),
  ], 12));

  // 精致 3D 微垂铃兰花穗挂件（挂于拱肩左右，自然轻盈绝不形成绿屏风）
  const garlandStemGeo = tracker.geo(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, -0.18, 0.04),
      new THREE.Vector3(0.02, -0.40, 0.08),
      new THREE.Vector3(-0.04, -0.60, 0.05),
    ]),
    10, 0.007, 5, false
  ));

  for (let i = 0; i < arborPosSpecs.length; i++) {
    const ap = arborPosSpecs[i];
    const ag = new THREE.Group();
    ag.position.set(ap.x, 0, ap.z);
    ag.rotation.y = ap.rotY;

    // 沿半圆拱线错落垂挂 8 串精致冰白铃兰小花铃（避开 x=4.8 拱顶中央风铃区）
    for (let b = 0; b < 8; b++) {
      const u = 0.12 + (b / 7) * 0.76;
      if (ap.x === 4.8 && u > 0.38 && u < 0.62) continue;
      const ang = Math.PI * u;
      const ax = Math.cos(ang) * 1.18;
      const ay = 3.58 + Math.sin(ang) * 1.18;

      const sprig = new THREE.Group();
      sprig.position.set(ax, ay, 0.22);
      sprig.rotation.y = (b % 2 === 0 ? 0.4 : -0.4);
      sprig.add(new THREE.Mesh(garlandStemGeo, mats.vineStem));

      for (let k = 0; k < 3; k++) {
        const bell = new THREE.Mesh(arborBellGeo, mats.frostBell);
        bell.position.set(0.03 - k * 0.02, -0.18 - k * 0.18, 0.05 + (k % 2) * 0.03);
        bell.scale.setScalar(1.0 - k * 0.14);
        sprig.add(bell);
      }
      ag.add(sprig);
    }

    group.add(ag);
  }

  // 右侧纪念林玻璃拱门：沿半圆拱顶轻缀立体微光铃兰垂穗（零矩形平面卡屏风）
  {
    const rdGroup = new THREE.Group();
    rdGroup.position.set(16.4, 0, 0.6);
    rdGroup.rotation.y = -Math.PI * 0.44;
    for (let b = 0; b < 7; b++) {
      const ang = Math.PI * (0.14 + (b / 6) * 0.72);
      const sprig = new THREE.Group();
      sprig.position.set(Math.cos(ang) * 1.66, 4.10 + Math.sin(ang) * 1.66, 0.20);
      sprig.add(new THREE.Mesh(garlandStemGeo, mats.vineStem));
      for (let k = 0; k < 2; k++) {
        const bell = new THREE.Mesh(arborBellGeo, mats.frostBell);
        bell.position.set(0.03, -0.22 - k * 0.20, 0.06);
        sprig.add(bell);
      }
      rdGroup.add(sprig);
    }
    group.add(rdGroup);
  }

  // ===========================================================================
  // 1. R4 电影级前景框景（z = frontArchZ = 4.36 > walkBounds.maxZ + 0.5）
  //    前景内柱外移至 x = ±8.50（彻底清出底角 30px 切边柱脚并解放左花艺台与右藤蔓长椅！）
  //    24 边平滑 LatheGeometry 科林斯凹面柱头 + 精雕雪瓷凹槽浮雕板与柔和淡金藤蔓花环
  //    + 内柱内壁精致雪瓷鎏金温室壁灯（0 点光源，清晨 emissiveIntensity <= 0.18）
  //    （已彻底移除悬空浴帘杆、穿模幽灵白纱帘及顶部无根海带藤！）
  // ===========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'flowerhouse_near_foreground_frame';
  group.add(fgGroup);

  const fgBaySpecs = [
    { x: -13.875, width: 10.0 },
    { x: 0.0,     width: 16.2 },
    { x: 13.875,  width: 10.0 },
  ];
  for (let i = 0; i < fgBaySpecs.length; i++) {
    const spec = fgBaySpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 8.45,
      frameWidth: 0.42,
      depth: 0.34,
      springRatio: 0.62,
      color: 0xe5eef8,
      accentColor: 0xe2c882,
      tracery: false,
      pillarBases: false,
      withShadow: false,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 无缝精雕前景大柱（内柱外移至 ±8.50 彻底清出画面底角切边柱脚，外柱 ±19.25）
  const fgPierXs = [-19.25, -8.50, 8.50, 19.25];
  const pierMainGeo = tracker.geo(new THREE.BoxGeometry(0.96, 5.18, 0.54));
  const pierFluteGeo = tracker.geo(new THREE.BoxGeometry(0.10, 4.35, 0.026));
  const pierGoldEdgeGeo = tracker.geo(new THREE.BoxGeometry(0.020, 4.40, 0.024));

  // 3 级倒角大理石阶梯柱座
  const baseStep1Geo = tracker.geo(new THREE.BoxGeometry(1.34, 0.14, 0.78));
  const baseStep2Geo = tracker.geo(new THREE.BoxGeometry(1.18, 0.14, 0.68));
  const baseStep3Geo = tracker.geo(new THREE.BoxGeometry(1.06, 0.12, 0.60));
  const baseGoldTrimGeo = tracker.geo(new THREE.BoxGeometry(1.10, 0.032, 0.63));

  // 24 边平滑 LatheGeometry 科林斯凹面柱头（彻底告别 8 边粗棱柱！）
  const capNeckGeo = tracker.geo(new THREE.BoxGeometry(1.04, 0.08, 0.58));
  const capGoldBand1Geo = tracker.geo(new THREE.BoxGeometry(1.08, 0.040, 0.62));
  const capBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.46, 0.00),
    new THREE.Vector2(0.49, 0.04),
    new THREE.Vector2(0.45, 0.11),
    new THREE.Vector2(0.47, 0.19),
    new THREE.Vector2(0.55, 0.28),
    new THREE.Vector2(0.66, 0.36),
    new THREE.Vector2(0.72, 0.40),
    new THREE.Vector2(0.68, 0.42),
  ], 24));
  const capGoldBand2Geo = tracker.geo(new THREE.BoxGeometry(1.24, 0.044, 0.70));
  const capAbacusLowerGeo = tracker.geo(new THREE.BoxGeometry(1.26, 0.11, 0.72));
  const capAbacusTopGeo = tracker.geo(new THREE.BoxGeometry(1.38, 0.12, 0.78));
  const capVoluteGeo = tracker.geo(new THREE.TorusGeometry(0.075, 0.018, 8, 16, Math.PI * 1.45));

  // 精雕雪瓷凹槽浮雕板（Recessed Fluted Panel）+ 柔和淡金藤蔓花环细饰（彻底取代蓝底黄十字牌！）
  const panelFrameRailVGeo = tracker.geo(new THREE.BoxGeometry(0.036, 1.38, 0.028));
  const panelFrameRailHGeo = tracker.geo(new THREE.BoxGeometry(0.44, 0.036, 0.028));
  const panelCavityGeo = tracker.geo(new THREE.BoxGeometry(0.36, 1.30, 0.014));
  const panelInnerFluteGeo = tracker.geo(new THREE.BoxGeometry(0.032, 1.12, 0.018));
  const wreathRingGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.009, 8, 24));
  const wreathLeafGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 6));
  wreathLeafGeo.scale(1.45, 0.55, 0.35);
  const wreathCenterGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 0.014, 14));
  wreathCenterGeo.rotateX(Math.PI * 0.5);

  // 纤巧雪瓷鎏金温室壁灯几何（装配于内柱内侧面，0 PointLight，清晨微暖克制不挡花拱门）
  const sconceBackplateGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.068, 0.016),
    new THREE.Vector2(0.042, 0.028),
    new THREE.Vector2(0.018, 0.034),
  ], 18));
  sconceBackplateGeo.rotateZ(-Math.PI * 0.5);
  const sconceArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.0, 0),
    new THREE.Vector3(0.10, -0.04, 0),
    new THREE.Vector3(0.19, 0.02, 0),
    new THREE.Vector3(0.21, 0.10, 0),
  ]);
  const sconceArmGeo = tracker.geo(new THREE.TubeGeometry(sconceArmCurve, 14, 0.010, 8, false));
  const sconceCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.048, 0.018),
    new THREE.Vector2(0.056, 0.032),
    new THREE.Vector2(0.044, 0.032),
  ], 16));
  const sconceShadeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.064, 0.055),
    new THREE.Vector2(0.072, 0.13),
    new THREE.Vector2(0.058, 0.19),
    new THREE.Vector2(0.066, 0.22),
  ], 18));

  const scrollCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.30, 0.24, 0),
    new THREE.Vector3(-0.54, 0.60, 0),
    new THREE.Vector3(-0.26, 0.84, 0),
    new THREE.Vector3(-0.08, 0.68, 0),
  ]);
  const scrollCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.30, 0.24, 0),
    new THREE.Vector3(0.54, 0.60, 0),
    new THREE.Vector3(0.26, 0.84, 0),
    new THREE.Vector3(0.08, 0.68, 0),
  ]);
  const fgScrollGeoL = tracker.geo(new THREE.TubeGeometry(scrollCurveL, 14, 0.026, 7, false));
  const fgScrollGeoR = tracker.geo(new THREE.TubeGeometry(scrollCurveR, 14, 0.026, 7, false));
  const bossGeo = tracker.geo(new THREE.SphereGeometry(0.048, 10, 8));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const pg = new THREE.Group();
    pg.position.set(px, 0, frontArchZ);

    // 无缝光滑雪瓷主柱体（完整覆盖两拱连接竖缝！）
    const mainShaft = new THREE.Mesh(pierMainGeo, mats.seamlessPorcelain);
    mainShaft.position.y = 2.75;
    mainShaft.castShadow = true;
    mainShaft.receiveShadow = true;
    pg.add(mainShaft);

    // 两侧竖槽线脚 + 中央精雕雪瓷凹槽浮雕板 + 淡金藤蔓花环细饰（正反面各一套）
    [-1, 1].forEach((faceZ) => {
      const zOff = faceZ * 0.273;
      [-0.34, 0.34].forEach((fx) => {
        const flute = new THREE.Mesh(pierFluteGeo, mats.fluteRecess);
        flute.position.set(fx, 2.72, zOff);
        pg.add(flute);
      });
      [-0.42, 0.42].forEach((gx) => {
        const gLine = new THREE.Mesh(pierGoldEdgeGeo, mats.softGoldRelief);
        gLine.position.set(gx, 2.72, zOff);
        pg.add(gLine);
      });

      // 中部精雕雪瓷凹槽浮雕框 + 3 条竖向浅凹槽 + 淡金圆花环浮雕（优雅建筑石雕，零涂鸦方块！）
      const panelY = 2.95;
      const cavity = new THREE.Mesh(panelCavityGeo, mats.fluteRecess);
      cavity.position.set(0, panelY, zOff + faceZ * 0.002);
      const rL = new THREE.Mesh(panelFrameRailVGeo, mats.marbleCoping);
      rL.position.set(-0.20, panelY, zOff + faceZ * 0.008);
      const rR = new THREE.Mesh(panelFrameRailVGeo, mats.marbleCoping);
      rR.position.set(0.20, panelY, zOff + faceZ * 0.008);
      const rT = new THREE.Mesh(panelFrameRailHGeo, mats.marbleCoping);
      rT.position.set(0, panelY + 0.67, zOff + faceZ * 0.008);
      const rB = new THREE.Mesh(panelFrameRailHGeo, mats.marbleCoping);
      rB.position.set(0, panelY - 0.67, zOff + faceZ * 0.008);
      pg.add(cavity, rL, rR, rT, rB);

      [-0.10, 0, 0.10].forEach((ix) => {
        const iFlute = new THREE.Mesh(panelInnerFluteGeo, mats.seamlessPorcelain);
        iFlute.position.set(ix, panelY, zOff + faceZ * 0.006);
        pg.add(iFlute);
      });

      const wreath = new THREE.Group();
      wreath.position.set(0, panelY + 0.16, zOff + faceZ * 0.016);
      wreath.add(new THREE.Mesh(wreathRingGeo, mats.softGoldRelief));
      for (let wl = 0; wl < 8; wl++) {
        const wa = (wl / 8) * Math.PI * 2;
        const leaf = new THREE.Mesh(wreathLeafGeo, mats.softGoldRelief);
        leaf.position.set(Math.cos(wa) * 0.118, Math.sin(wa) * 0.118, 0);
        leaf.rotation.z = wa + 0.55;
        wreath.add(leaf);
      }
      const centerRosette = new THREE.Mesh(wreathCenterGeo, mats.marbleCoping);
      centerRosette.position.z = faceZ * 0.002;
      wreath.add(centerRosette);
      pg.add(wreath);
    });

    // 3 级倒角大理石阶梯柱座
    const bs1 = new THREE.Mesh(baseStep1Geo, mats.marblePlinth);
    bs1.position.y = 0.07;
    const bs2 = new THREE.Mesh(baseStep2Geo, mats.marbleCoping);
    bs2.position.y = 0.21;
    const bs3 = new THREE.Mesh(baseStep3Geo, mats.seamlessPorcelain);
    bs3.position.y = 0.34;
    const bsGold = new THREE.Mesh(baseGoldTrimGeo, mats.champagneGold);
    bsGold.position.y = 0.41;
    pg.add(bs1, bs2, bs3, bsGold);

    // 24 边平滑科林斯凹面柱头 + 四角淡金卷涡饰
    const cNeck = new THREE.Mesh(capNeckGeo, mats.snowIronTrim);
    cNeck.position.y = 5.04;
    const cGold1 = new THREE.Mesh(capGoldBand1Geo, mats.champagneGold);
    cGold1.position.y = 5.10;
    const cBell = new THREE.Mesh(capBellGeo, mats.seamlessPorcelain);
    cBell.position.y = 5.11;
    cBell.scale.set(0.86, 1.0, 0.54);
    const cGold2 = new THREE.Mesh(capGoldBand2Geo, mats.champagneGold);
    cGold2.position.y = 5.53;
    const cAb1 = new THREE.Mesh(capAbacusLowerGeo, mats.snowIronTrim);
    cAb1.position.y = 5.60;
    const cAb2 = new THREE.Mesh(capAbacusTopGeo, mats.marbleCoping);
    cAb2.position.y = 5.71;
    pg.add(cNeck, cGold1, cBell, cGold2, cAb1, cAb2);

    [[-0.50, 0.26], [0.50, 0.26], [-0.50, -0.26], [0.50, -0.26]].forEach(([vx, vz]) => {
      const vol = new THREE.Mesh(capVoluteGeo, mats.softGoldRelief);
      vol.position.set(vx, 5.45, vz);
      vol.rotation.y = vx < 0 ? 0.35 : Math.PI - 0.35;
      pg.add(vol);
    });

    // 柱头左右雪白锻铁卷草撑架 + 淡金花结
    const scL = new THREE.Mesh(fgScrollGeoL, mats.snowIron);
    scL.position.set(-0.46, 5.60, 0);
    const scR = new THREE.Mesh(fgScrollGeoR, mats.snowIron);
    scR.position.set(0.46, 5.60, 0);
    const bossL = new THREE.Mesh(bossGeo, mats.champagneGold);
    bossL.position.set(-0.74, 6.30, 0.03);
    const bossR = new THREE.Mesh(bossGeo, mats.champagneGold);
    bossR.position.set(0.74, 6.30, 0.03);
    pg.add(scL, scR, bossL, bossR);

    // 仅在两根前景内柱（x = ±8.50）内侧壁面装配纤巧雪瓷鎏金温室壁灯（0 PointLight，清晨柔和克制绝不挡景）
    if (i === 1 || i === 2) {
      const inwardDir = px < 0 ? 1 : -1;
      const sconce = new THREE.Group();
      sconce.position.set(inwardDir * 0.48, 3.16, -0.06);
      if (inwardDir < 0) sconce.rotation.y = Math.PI;
      const backplate = new THREE.Mesh(sconceBackplateGeo, mats.champagneGold);
      const arm = new THREE.Mesh(sconceArmGeo, mats.champagneGold);
      const cup = new THREE.Mesh(sconceCupGeo, mats.champagneGold);
      cup.position.set(0.21, 0.095, 0);
      const shade = new THREE.Mesh(sconceShadeGeo, mats.sconceShade);
      shade.position.set(0.21, 0.12, 0);
      sconce.add(backplate, arm, cup, shade);
      pg.add(sconce);
    }

    fgGroup.add(pg);
  }

  // 前景檐口细雪瓷铁艺横梁与淡金细饰条
  const fgHeaderBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(40.2, 0.24, 0.44)), mats.snowIron);
  fgHeaderBeam.position.set(0, 8.48, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(40.4, 0.055, 0.48)), mats.champagneGold);
  fgGoldLine.position.set(0, 8.34, frontArchZ);
  fgGroup.add(fgHeaderBeam, fgGoldLine);

  // ===========================================================================
  // 2. R3 中景铁艺玻璃温室统一唯一架构（彻底消除后墙与花圃双套叠架 z-fighting！）
  // ===========================================================================
  const midArchGroup = new THREE.Group();
  midArchGroup.name = 'flowerhouse_near_midground_architecture';
  group.add(midArchGroup);

  // 2a. 后玻璃幕墙全 10 跨唯一哥特雪瓷尖拱窗 + 彩璃拱眼（基底冲突半圆拱与 2D 蕾丝条已清空）
  const rearBayXs = [-21.6, -16.8, -12.0, -7.2, -2.4, 2.4, 7.2, 12.0, 16.8, 21.6];
  const oculusDiscGeo = tracker.geo(new THREE.CircleGeometry(0.19, 20));
  const oculusRingGeo = tracker.geo(new THREE.TorusGeometry(0.195, 0.018, 6, 20));
  for (let i = 0; i < rearBayXs.length; i++) {
    const bx = rearBayXs[i];
    const rearArch = H.createExtrudedGothicArch(tracker, {
      width: 4.30,
      height: 4.38,
      frameWidth: 0.16,
      depth: 0.14,
      springRatio: 0.56,
      color: 0xe2ecf6,
      accentColor: 0xe2c882,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    rearArch.position.set(bx, 1.48, -11.00);
    midArchGroup.add(rearArch);

    const disc = new THREE.Mesh(oculusDiscGeo, mats.royalGlassInlay);
    disc.position.set(bx, 4.78, -10.96);
    const frame = new THREE.Mesh(oculusRingGeo, mats.champagneGold);
    frame.position.set(bx, 4.78, -10.95);
    midArchGroup.add(disc, frame);
  }

  // (已移除与基底 scrollBracketGeo 重叠的第二套细丝卷草撑架，统一由基底加粗实心锻铁卷草承担穹顶肋撑)

  // 2b. 花圃矮墙唯一非重叠欧式雕花壁柱与鎏金花结（基底已移除重复普通壁柱，零双层面板打架！）
  const wingTiers = [
    { w: 10.6, h: 0.42, d: 2.35, z: -4.15, xOff: 8.6 },
    { w: 10.2, h: 0.86, d: 2.45, z: -6.55, xOff: 8.8 },
  ];
  const bedPilasterGeo0 = tracker.geo(new THREE.BoxGeometry(0.18, 0.34, 0.08));
  const bedPilasterGeo1 = tracker.geo(new THREE.BoxGeometry(0.18, 0.72, 0.08));
  const bedMedallionGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.018, 12));
  bedMedallionGeo.rotateX(Math.PI * 0.5);

  [-1, 1].forEach((side) => {
    for (let t = 0; t < wingTiers.length; t++) {
      const tr = wingTiers[t];
      const cx = side * tr.xOff;
      const frontZ = tr.z + tr.d * 0.5 + 0.032;
      const pilGeo = t === 0 ? bedPilasterGeo0 : bedPilasterGeo1;
      for (let p = -2; p <= 2; p++) {
        const px = cx + p * 2.12;
        const pil = new THREE.Mesh(pilGeo, mats.marbleCoping);
        pil.position.set(px, tr.h * 0.5, frontZ);
        const med = new THREE.Mesh(bedMedallionGeo, mats.champagneGold);
        med.position.set(px, tr.h * 0.54, frontZ + 0.046);
        midArchGroup.add(pil, med);
      }
    }

    // 4 座花圃转角石柱正面仅镶嵌淡金纹章花结（零重复石盒叠加！）
    const pierXs = [side * 3.25, side * 13.95];
    for (let k = 0; k < pierXs.length; k++) {
      const px = pierXs[k];
      const crestDisc = new THREE.Mesh(bedMedallionGeo, mats.champagneGold);
      crestDisc.position.set(px, 0.52, -2.80);
      crestDisc.scale.set(1.45, 1.45, 1.0);
      midArchGroup.add(crestDisc);
    }
  });

  // ===========================================================================
  // 3. R4 轻柔冷灰蓝单层接触阴影（实体 castShadow 家具下方严控 <= 0.12 防叠死黑）
  // ===========================================================================
  // 3a. 中央喷泉 3D 大理石基台外缘下方轻柔羽化 AO + 外移坐实石阶的复古青铜蒸汽阀组 (2.17, -1.56)
  addContactShadow(0.0, -3.2, 6.32, 6.32, 0.11, { shape: 'oval', y: 0.007 });
  addContactShadow(2.17, -1.56, 0.48, 0.48, 0.12, { shape: 'oval', y: 0.068 });

  // 3b. 左侧雪瓷花艺台与右侧藤蔓长椅（均含实体 castShadow，贴花压至 0.11 防叠死黑）
  addContactShadow(-8.6, -2.2, 2.55, 1.24, 0.11, { shape: 'rect', y: 0.009 });
  addContactShadow(8.8, -2.0, 2.48, 1.08, 0.11, { shape: 'rect', y: 0.009, rotY: -0.12 });

  // 3c. 门廊雪瓷落地灯 (±14.8, -1.75) 与 4 座花圃转角石柱墩
  addContactShadow(-14.8, -1.75, 0.98, 0.98, 0.12, { shape: 'oval', y: 0.009 });
  addContactShadow(14.8, -1.75, 0.98, 0.98, 0.12, { shape: 'oval', y: 0.009 });
  [[-3.25, -3.15], [-13.95, -3.15], [3.25, -3.15], [13.95, -3.15]].forEach(([px, pz]) => {
    addContactShadow(px, pz, 0.96, 0.96, 0.11, { shape: 'rect', y: 0.009 });
  });

  // 3d. 4 座铁艺花架双足接地影
  for (let i = 0; i < arborPosSpecs.length; i++) {
    const ap = arborPosSpecs[i];
    const cosR = Math.cos(ap.rotY);
    const sinR = Math.sin(ap.rotY);
    [-1.15, 1.15].forEach((ox) => {
      const wx = ap.x + ox * cosR;
      const wz = ap.z - ox * sinR;
      addContactShadow(wx, wz, 0.54, 0.80, 0.12, { shape: 'rect', y: 0.009, rotY: ap.rotY });
    });
  }

  // 3e. 左右拱形玻璃门石阶、花圃矮墙脚轻柔 AO、与前景大柱底座轻柔接地影
  addContactShadow(-16.1, 0.6, 1.55, 3.65, 0.11, { shape: 'rect', y: 0.008 });
  addContactShadow(16.1, 0.6, 1.55, 3.65, 0.11, { shape: 'rect', y: 0.008 });
  addContactShadow(-8.6, -2.86, 10.6, 0.44, 0.10, { shape: 'rect', y: 0.007 });
  addContactShadow(8.6, -2.86, 10.6, 0.44, 0.10, { shape: 'rect', y: 0.007 });
  for (let i = 0; i < fgPierXs.length; i++) {
    addContactShadow(fgPierXs[i], frontArchZ, 1.56, 1.02, 0.11, { shape: 'rect', y: 0.009 });
  }

  // ===========================================================================
  // 4. R6 远后角柔和绿植过渡（零挡铃兰，对齐三层花圃新土面 y=1.40）与极稀疏精致雪白落瓣
  // ===========================================================================
  const terraceFoliageSpecs = [
    { x: -12.6, y: 1.40, z: -9.55, variant: 'bush', style: 'snowPine', w: 1.85, h: 1.28, d: 1.25, color: 0xe2f2fb, seed: 443 },
    { x:  12.6, y: 1.40, z: -9.55, variant: 'bush', style: 'snowPine', w: 1.85, h: 1.28, d: 1.25, color: 0xe2f2fb, seed: 461 },
  ];
  for (let i = 0; i < terraceFoliageSpecs.length; i++) {
    const tf = terraceFoliageSpecs[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: tf.variant,
      style: tf.style,
      width: tf.w,
      height: tf.h,
      depth: tf.d,
      layers: isSoftware ? 4 : 5,
      color: tf.color,
      swayAmp: 0.020,
      withShadow: false,
      seed: tf.seed,
    });
    cl.position.set(tf.x, tf.y, tf.z);
    group.add(cl);
    swayingFoliage.push({ handle: cl, phase: i * 0.72, scale: 0.55 });
  }

  // 仅在花圃前与外翼通道撒极少量精致雪白铃兰落瓣（彻底留净修剪台周围与水洼周围地面！）
  const scatterSpecs = [
    { type: 'petals', x: -7.8, z: -0.95, w: 2.8, d: 1.2, count: 9, scale: 0.62, color: 0xf4fbff, seed: 521 },
    { type: 'petals', x:  7.8, z: -0.95, w: 2.8, d: 1.2, count: 9, scale: 0.62, color: 0xeef8ff, seed: 523 },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const ss = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, {
      type: ss.type,
      count: isSoftware ? Math.max(5, Math.round(ss.count * 0.7)) : ss.count,
      width: ss.w,
      depth: ss.d,
      scale: ss.scale,
      color: ss.color,
      y: 0.015,
      seed: ss.seed,
    });
    recolorSnowPetals(cl, i * 3);
    cl.position.set(ss.x, 0, ss.z);
    group.add(cl);
    scatterClusters.push(cl);
  }

  // ===========================================================================
  // 5. 零 GC 实时帧更新（壁灯昼夜微光、绿植摇曳、落瓣微颤）
  // ===========================================================================
  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const nightF = e.nightFactor || 0;
    const duskF = e.duskFactor || 0;

    mats.royalGlassInlay.emissiveIntensity = 0.22 + duskF * 0.16 + nightF * 0.34 + 0.04 * Math.sin(elapsed * 1.8);
    mats.frostBell.emissiveIntensity = 0.26 + nightF * 0.42 + 0.06 * Math.sin(elapsed * 2.4);
    // 清晨严格 <= 0.18，黄昏与夜晚柔和点亮壁灯微暖光晕（0 PointLight）
    mats.sconceShade.emissiveIntensity = 0.14 + duskF * 0.28 + nightF * 0.52 + 0.02 * Math.sin(elapsed * 2.1);

    const windAmt = 0.55 + rawWind * 1.1;
    for (let i = 0; i < swayingFoliage.length; i++) {
      const f = swayingFoliage[i];
      f.handle.sway(elapsed + f.phase, windAmt * f.scale);
    }

    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try {
        restorers[i]();
      } catch (_) {}
    }
    restorers.length = 0;
    swayingFoliage.length = 0;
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
 * 圣阿斯拉 · 北极铃兰温室花坊（flowerhouse）— R5 / R7 / R8 叙事道具精修与氛围交互层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 export function enhanceProps(THREE, ctx, built)
 * - 全部自建资源归 H.createTracker() 托管；零每帧 GC；无 DOM（Node）安全回退
 * - 零新增 PointLight（0 盏）
 * - 严守冬日雪瓷配色（冷白/冰蓝/冷翠/香槟淡金，零亮粉/零粉色）；保留全部 2 处新增 [E] 交互
 *
 * R4 精修升级：
 * 1. 英雄玉瓷花台：柔化为冰瓷淡蓝釉雕纹嵌带；钵口加微隆起柔润苔藓垫 + 18 片外倾 55°–75° 宽叶铃兰叶彻底盖死黑土，
 *    删除贴壁半透霉渍绿卡改用 6 支 3D 立体弧形垂蔓细茎与微雕心形叶；
 * 2. 艾诺修剪工作台：垂巾升级为 48 段波形几何扇贝蕾丝边；紫铜水壶内收至 x=-0.68、茶具内收至 x=0.60；
 * 3. 4 盏悬垂花篮整体下移 0.60m 避开顶部 HUD，升级为实体雪瓷雕纹托碗 + 12 肋锻铁篮骨 + 更饱满垂瀑花球；
 * 4. 全部已有 castShadow 家具接触影压低至 <= 0.12 防叠死黑；保持 0 新增 PointLight 与全部 2 处 [E] 交互。
 */

const BELLFLOWER_PEDESTAL_NOTES = [
  '玉瓷台上的北极铃兰迎着晨光轻晃，清冷的雪松与薄荷冷香顺着鼻尖漾开，连指尖残留的魔力疲惫都散了大半。',
  '花瓣内侧凝着细小如星屑的晨霜水珠——艾诺今早刚用融雪井水替它们润过根，花铃才显得格外莹润通透。',
  '你凑近端详最上方那朵初绽的花铃，淡青色冰光随呼吸轻轻明灭，仿佛在安静回应你的冰系魔力。',
];

const AINO_TABLE_NOTES = [
  '修剪笔记的最新一页用工整字迹写着：「北极铃兰喜冷畏闷，晴日正午须轻启半格天窗，午后三时以雪水喷雾一次。」',
  '紫铜长嘴壶壁还留着微凉水汽，一旁的红茶尚有余温，书页夹着几枚压平的铃兰叶标本，标注着各株花期。',
  '玻璃标本罩下封存着一枝最完整的双生铃兰，底座贴着艾诺的小字便签：「留待希尔维亚小姐有空来画水彩」。',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 玉瓷雕花花台表面冰纹大理石贴图 */
function makeSnowPorcelainTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#eff5fc';
  ctx.fillRect(0, 0, sz, sz);

  const g = ctx.createLinearGradient(0, 0, sz, sz);
  g.addColorStop(0, 'rgba(222,236,248,0.34)');
  g.addColorStop(0.5, 'rgba(248,252,255,0.16)');
  g.addColorStop(1, 'rgba(206,226,246,0.30)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  ctx.strokeStyle = 'rgba(156,184,214,0.22)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 24 + i * 40);
    ctx.bezierCurveTo(sz * 0.32, 10 + i * 42, sz * 0.68, 48 + i * 36, sz, 28 + i * 40);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 冰瓷淡蓝釉雕纹嵌带贴图（柔润天青冰瓷底釉 + 雪白卷草浮雕 + 淡金珠点纹） */
function makeIcePorcelainEnamelTex(THREE, tracker) {
  const w = 512;
  const h = 96;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#96bfe6');
  grad.addColorStop(0.28, '#b5d6f4');
  grad.addColorStop(0.55, '#c6e1f8');
  grad.addColorStop(0.82, '#a6cceF');
  grad.addColorStop(1.0, '#8db8e2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 上下精致雪瓷浮雕压边线
  ctx.strokeStyle = 'rgba(244, 250, 255, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 11); ctx.lineTo(w, 11);
  ctx.moveTo(0, h - 11); ctx.lineTo(w, h - 11);
  ctx.stroke();

  // 8 组重复西幻雪瓷浮雕卷草花环与淡金微珠
  const seg = w / 8;
  for (let i = 0; i < 8; i++) {
    const cx = (i + 0.5) * seg;
    const cy = h * 0.5;
    ctx.strokeStyle = 'rgba(246, 251, 255, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(232, 245, 255, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - seg * 0.44, cy);
    ctx.bezierCurveTo(cx - seg * 0.28, cy - 22, cx - seg * 0.14, cy + 20, cx - 16, cy);
    ctx.moveTo(cx + 16, cy);
    ctx.bezierCurveTo(cx + seg * 0.14, cy - 20, cx + seg * 0.28, cy + 22, cx + seg * 0.44, cy);
    ctx.stroke();

    ctx.fillStyle = 'rgba(248, 252, 255, 0.90)';
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, 4.2, 2.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(232, 206, 138, 0.92)';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔润丝绒苔藓垫贴图（哑光翡翠苔藓质感，彻底告别黑土饼与反光绿果冻） */
function makePedMossTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#336a47';
  ctx.fillRect(0, 0, sz, sz);

  let s = 44219;
  const nextRng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const cols = [
    'rgba(40, 88, 56, 0.56)',
    'rgba(62, 118, 78, 0.52)',
    'rgba(82, 146, 98, 0.44)',
    'rgba(104, 168, 116, 0.34)',
    'rgba(32, 72, 46, 0.50)',
  ];
  for (let i = 0; i < 320; i++) {
    const px = nextRng() * sz;
    const py = nextRng() * sz;
    const r = 4 + nextRng() * 14;
    const g = ctx.createRadialGradient(px, py, 0.5, px, py, r);
    g.addColorStop(0, cols[i % cols.length]);
    g.addColorStop(1, 'rgba(51, 106, 71, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 实体雪瓷/浮雕编织吊篮托碗贴图 */
function makeBasketPorcelainTex(THREE, tracker) {
  const w = 256;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#f3f8fd');
  g.addColorStop(0.55, '#e7f0f9');
  g.addColorStop(1.0, '#d7e4f2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 优雅菱格编织压纹与纵棱凹槽
  ctx.strokeStyle = 'rgba(156, 182, 210, 0.36)';
  ctx.lineWidth = 2.0;
  for (let x = 0; x < w; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(176, 198, 222, 0.30)';
  ctx.lineWidth = 1.6;
  for (let d = -h; d < w + h; d += 24) {
    ctx.beginPath();
    ctx.moveTo(d, 0); ctx.lineTo(d + h, h);
    ctx.moveTo(d, h); ctx.lineTo(d + h, 0);
    ctx.stroke();
  }
  // 碗口淡蓝冰瓷细釉带
  ctx.fillStyle = 'rgba(154, 196, 236, 0.42)';
  ctx.fillRect(0, 12, w, 14);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 艾诺修剪工作台温润亚麻米白桌巾贴图（立体折角阴影 + 细密亚麻织纹 + 加倍清晰镂空蕾丝边） */
function makeAinoLinenRunnerTex(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);

  const bodyH = h - 54;
  // 温润米白亚麻底色（带上方折角柔暗阴影与柔和织物层次，彻底告别硬白纸板感！）
  const baseGrad = ctx.createLinearGradient(0, 0, 0, bodyH);
  baseGrad.addColorStop(0.00, '#dfd6c7');
  baseGrad.addColorStop(0.14, '#efe8dc');
  baseGrad.addColorStop(0.76, '#f3ede2');
  baseGrad.addColorStop(1.00, '#e8dfd1');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(8, 0, w - 16, bodyH);

  // 柔和垂褶明暗条带（模拟自然布料垂坠软阴影）
  for (let p = 0; p < 8; p++) {
    const px = 28 + p * ((w - 56) / 7);
    const foldGrad = ctx.createLinearGradient(px - 22, 0, px + 22, 0);
    foldGrad.addColorStop(0.0, 'rgba(138, 122, 102, 0.0)');
    foldGrad.addColorStop(0.5, 'rgba(138, 122, 102, 0.13)');
    foldGrad.addColorStop(1.0, 'rgba(138, 122, 102, 0.0)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(px - 22, 0, 44, bodyH);
  }

  // 细密暖亚麻经纬织纹
  ctx.strokeStyle = 'rgba(164, 146, 120, 0.22)';
  ctx.lineWidth = 1;
  for (let x = 12; x < w - 12; x += 5) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, bodyH); ctx.stroke();
  }
  for (let y = 4; y < bodyH; y += 5) {
    ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(w - 8, y); ctx.stroke();
  }

  // 左右侧暗阴影折边
  const edgeShadowL = ctx.createLinearGradient(8, 0, 32, 0);
  edgeShadowL.addColorStop(0, 'rgba(130, 114, 94, 0.24)');
  edgeShadowL.addColorStop(1, 'rgba(130, 114, 94, 0)');
  ctx.fillStyle = edgeShadowL;
  ctx.fillRect(8, 0, 24, bodyH);
  const edgeShadowR = ctx.createLinearGradient(w - 32, 0, w - 8, 0);
  edgeShadowR.addColorStop(0, 'rgba(130, 114, 94, 0)');
  edgeShadowR.addColorStop(1, 'rgba(130, 114, 94, 0.24)');
  ctx.fillStyle = edgeShadowR;
  ctx.fillRect(w - 32, 0, 24, bodyH);

  // 下摆香槟淡金与冰蓝精致双线绣边 + 交叉细绣菱格
  ctx.strokeStyle = 'rgba(196, 162, 92, 0.86)';
  ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.moveTo(14, bodyH - 22); ctx.lineTo(w - 14, bodyH - 22); ctx.stroke();
  ctx.strokeStyle = 'rgba(104, 156, 208, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(14, bodyH - 12); ctx.lineTo(w - 14, bodyH - 12); ctx.stroke();

  // 中央细小霜星十字绣纹
  const cx = w * 0.5;
  const cy = bodyH * 0.48;
  ctx.strokeStyle = 'rgba(122, 166, 210, 0.42)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 24 : 14;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }

  // 加倍清晰欧式双层镂空扇贝蕾丝边（54px 深镂空大花边 + 明显镂空花眼！）
  const scallops = 18;
  const step = (w - 16) / scallops;
  // 先画一层细蕾丝花桥镂空带
  ctx.strokeStyle = 'rgba(232, 224, 210, 0.92)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < scallops; i++) {
    const sx = 8 + (i + 0.5) * step;
    // 外层扇贝蕾丝拱环
    ctx.fillStyle = '#f4eee4';
    ctx.beginPath();
    ctx.arc(sx, bodyH + 4, step * 0.54, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(172, 156, 134, 0.78)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 扇贝下缘三颗精巧蕾丝小珠点
    for (let k = -1; k <= 1; k++) {
      const ba = Math.PI * 0.5 + k * 0.46;
      const bx = sx + Math.cos(ba) * (step * 0.54);
      const by = bodyH + 4 + Math.sin(ba) * (step * 0.54);
      ctx.fillStyle = '#f6f1e8';
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 主镂空大花眼 + 左右小镂空菱眼（真正通透可见木桌裙边！）
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(sx, bodyH + 14, step * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx - step * 0.34, bodyH + 6, step * 0.11, 0, Math.PI * 2);
    ctx.arc(sx + step * 0.34, bodyH + 6, step * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // 镂空花眼精致锁边丝线
    ctx.strokeStyle = 'rgba(182, 168, 146, 0.72)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(sx, bodyH + 14, step * 0.24, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 精致北极铃兰平行叶脉渐变纹理（深翡翠叶基 -> 清润翠绿 -> 微霜柔尖） */
function makeBellflowerLeafTex(THREE, tracker) {
  const w = 128;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.99);
  ctx.bezierCurveTo(w * 0.14, h * 0.78, w * 0.08, h * 0.34, w * 0.5, h * 0.02);
  ctx.bezierCurveTo(w * 0.92, h * 0.34, w * 0.86, h * 0.78, w * 0.5, h * 0.99);
  ctx.closePath();
  ctx.clip();

  const g = ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0.0, '#1e5e41');
  g.addColorStop(0.35, '#2f8258');
  g.addColorStop(0.75, '#4da676');
  g.addColorStop(0.93, '#7ec89e');
  g.addColorStop(1.0, '#c8eedf');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(206, 248, 230, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.98);
  ctx.lineTo(w * 0.5, h * 0.04);
  ctx.stroke();

  const offsets = [-0.26, -0.15, 0.15, 0.26];
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(190, 240, 218, 0.28)';
  for (let i = 0; i < offsets.length; i++) {
    const off = offsets[i];
    ctx.beginPath();
    ctx.moveTo(w * (0.5 + off * 0.16), h * 0.96);
    ctx.bezierCurveTo(w * (0.5 + off * 1.1), h * 0.66, w * (0.5 + off * 1.04), h * 0.32, w * (0.5 + off * 0.10), h * 0.05);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 吊篮与花台用高清叶脉常春藤/蕨叶羽化 alpha 贴图（彻底告别秃顶绿半球！） */
function makeBasketIvyClusterTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  function drawIvyLeaf(x, y, s, rot, colA, colB) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const g = ctx.createLinearGradient(0, -s * 0.4, 0, s);
    g.addColorStop(0, colA);
    g.addColorStop(1, colB);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.36);
    ctx.bezierCurveTo(s * 0.58, -s * 0.54, s * 0.96, -s * 0.04, s * 0.52, s * 0.24);
    ctx.bezierCurveTo(s * 0.60, s * 0.56, s * 0.20, s * 0.78, 0, s * 1.0);
    ctx.bezierCurveTo(-s * 0.20, s * 0.78, -s * 0.60, s * 0.56, -s * 0.52, s * 0.24);
    ctx.bezierCurveTo(-s * 0.96, -s * 0.04, -s * 0.58, -s * 0.54, 0, -s * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 250, 232, 0.46)';
    ctx.lineWidth = Math.max(1.0, s * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.22); ctx.lineTo(0, s * 0.84);
    ctx.moveTo(0, s * 0.08); ctx.lineTo(s * 0.38, s * 0.22);
    ctx.moveTo(0, s * 0.08); ctx.lineTo(-s * 0.38, s * 0.22);
    ctx.moveTo(0, s * 0.38); ctx.lineTo(s * 0.24, s * 0.54);
    ctx.moveTo(0, s * 0.38); ctx.lineTo(-s * 0.24, s * 0.54);
    ctx.stroke();
    ctx.restore();
  }

  // 优雅放射状枝茎
  ctx.strokeStyle = '#2d6847';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  const branchEnds = [[62, 168], [194, 168], [84, 92], [174, 92], [128, 42]];
  for (let i = 0; i < branchEnds.length; i++) {
    ctx.beginPath();
    ctx.moveTo(128, 244);
    ctx.quadraticCurveTo(128 + (branchEnds[i][0] - 128) * 0.4, 190, branchEnds[i][0], branchEnds[i][1]);
    ctx.stroke();
  }

  // 11 片错落深浅渐变叶脉常春藤叶
  const leaves = [
    [68, 174, 42, -1.05, '#256140', '#489d6c'],
    [188, 174, 42, 1.05, '#256140', '#489d6c'],
    [94, 152, 46, -0.55, '#2d724c', '#57b07c'],
    [162, 152, 46, 0.55, '#2d724c', '#57b07c'],
    [76, 102, 40, -0.78, '#368558', '#6ac18e'],
    [180, 102, 40, 0.78, '#368558', '#6ac18e'],
    [128, 134, 48, 0.02, '#2f7a50', '#5eb683'],
    [104, 72, 36, -0.34, '#449968', '#83d4a4'],
    [152, 72, 36, 0.34, '#449968', '#83d4a4'],
    [128, 42, 32, 0.0, '#55ac79', '#a6e4c0'],
    [128, 198, 44, -0.10, '#22593a', '#3d885c'],
  ];
  for (let i = 0; i < leaves.length; i++) {
    const [lx, ly, ls, lr, c1, c2] = leaves[i];
    drawIvyLeaf(lx, ly, ls, lr, c1, c2);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 吊篮溢垂细叶常春藤与小花蕾垂蔓 alpha 卡贴图 */
function makeBasketTrailSprayTex(THREE, tracker) {
  const w = 256;
  const h = 384;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const strands = [
    { x0: 84, cx: 64, x1: 96, y1: 348, count: 14 },
    { x0: 132, cx: 152, x1: 122, y1: 368, count: 16 },
    { x0: 178, cx: 192, x1: 168, y1: 318, count: 12 },
  ];
  const greens = ['#266241', '#337d53', '#449868', '#61b684', '#86d2a5'];

  for (let s = 0; s < strands.length; s++) {
    const st = strands[s];
    ctx.strokeStyle = '#2d6a48';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(st.x0, 6);
    ctx.quadraticCurveTo(st.cx, st.y1 * 0.5, st.x1, st.y1);
    ctx.stroke();

    for (let i = 0; i < st.count; i++) {
      const t = 0.06 + (i / st.count) * 0.90;
      const omt = 1 - t;
      const sx = omt * omt * st.x0 + 2 * omt * t * st.cx + t * t * st.x1;
      const sy = 6 * omt * omt + 2 * omt * t * (st.y1 * 0.5) + t * t * st.y1;
      const side = i % 2 === 0 ? -1 : 1;
      const sz = (19 - t * 9);
      const lx = sx + side * (11 - t * 4);
      const ly = sy + 4;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(side * 0.58);
      ctx.fillStyle = greens[Math.min(greens.length - 1, Math.floor(t * 3.5 + (i % 2)))];
      ctx.beginPath();
      ctx.moveTo(0, -sz * 0.35);
      ctx.bezierCurveTo(sz * 0.62, -sz * 0.48, sz * 0.92, -0.04 * sz, sz * 0.48, sz * 0.25);
      ctx.bezierCurveTo(sz * 0.56, s * 0.05 + sz * 0.55, sz * 0.18, sz * 0.78, 0, sz);
      ctx.bezierCurveTo(-sz * 0.18, sz * 0.78, -sz * 0.56, sz * 0.55, -sz * 0.48, sz * 0.25);
      ctx.bezierCurveTo(-sz * 0.92, -0.04 * sz, -sz * 0.62, -sz * 0.48, 0, -sz * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(218, 250, 232, 0.42)';
      ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(0, -sz * 0.18); ctx.lineTo(0, sz * 0.76); ctx.stroke();
      ctx.restore();

      if (i % 4 === 2) {
        ctx.fillStyle = 'rgba(234, 248, 255, 0.90)';
        ctx.beginPath();
        ctx.arc(lx + side * 4, ly + 7, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 将多个变换后的 BufferGeometry 安全合并为单个 BufferGeometry（零 NaN） */
function mergePlacedGeosSafe(THREE, baseGeo, matrices) {
  const srcPos = baseGeo.attributes.position;
  const srcNorm = baseGeo.attributes.normal;
  const srcIdx = baseGeo.index;
  const vCount = srcPos.count;
  const positions = new Float32Array(vCount * matrices.length * 3);
  const normals = new Float32Array(vCount * matrices.length * 3);
  const indices = [];
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nMat = new THREE.Matrix3();

  for (let t = 0; t < matrices.length; t++) {
    const m = matrices[t];
    nMat.getNormalMatrix(m);
    const vOff = t * vCount;
    for (let i = 0; i < vCount; i++) {
      v.fromBufferAttribute(srcPos, i).applyMatrix4(m);
      positions[(vOff + i) * 3] = Number.isFinite(v.x) ? v.x : 0;
      positions[(vOff + i) * 3 + 1] = Number.isFinite(v.y) ? v.y : 0;
      positions[(vOff + i) * 3 + 2] = Number.isFinite(v.z) ? v.z : 0;
      if (srcNorm) {
        n.fromBufferAttribute(srcNorm, i).applyMatrix3(nMat);
        if (n.lengthSq() > 1e-8) n.normalize();
        else n.set(0, 1, 0);
      } else {
        n.set(0, 1, 0);
      }
      normals[(vOff + i) * 3] = n.x;
      normals[(vOff + i) * 3 + 1] = n.y;
      normals[(vOff + i) * 3 + 2] = n.z;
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

/** 构造吊篮用真正多瓣雕塑白玫瑰（4 圈 17 片弯曲花瓣 + 暖珠光花心顶点着色层次，零扁平白棉球！） */
function createBasketRoseGeo(THREE, tracker) {
  const petal = new THREE.PlaneGeometry(0.092, 0.108, 3, 3);
  const pp = petal.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i);
    const y = pp.getY(i);
    const u = x / 0.046;
    const t = Math.max(0, Math.min(1, (y + 0.054) / 0.108));
    const width = Math.sin(Math.pow(Math.max(0, t), 0.58) * Math.PI) * (0.72 + 0.34 * t);
    const cup = (u * u) * 0.022 * (0.4 + 0.6 * t) - Math.pow(Math.max(0, t), 2.1) * 0.018;
    pp.setXYZ(i, x * width * 1.18, t * 0.11, cup);
  }
  petal.computeVertexNormals();

  const dummy = new THREE.Object3D();
  const mats = [];
  const tiers = [
    { count: 3, rad: 0.008, tilt: 0.14, sc: 0.50, yOff: 0.028, phase: 0.5 },
    { count: 4, rad: 0.018, tilt: 0.34, sc: 0.68, yOff: 0.020, phase: 0.2 },
    { count: 5, rad: 0.032, tilt: 0.64, sc: 0.90, yOff: 0.010, phase: 0.7 },
    { count: 5, rad: 0.048, tilt: 0.98, sc: 1.08, yOff: 0.000, phase: 0.1 },
  ];
  for (let ti = 0; ti < tiers.length; ti++) {
    const tr = tiers[ti];
    for (let k = 0; k < tr.count; k++) {
      const a = (k / tr.count) * Math.PI * 2 + tr.phase;
      dummy.position.set(Math.cos(a) * tr.rad, tr.yOff, Math.sin(a) * tr.rad);
      dummy.rotation.set(0, -a + Math.PI * 0.5, 0);
      dummy.rotateX(tr.tilt);
      dummy.scale.setScalar(tr.sc);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }
  }
  const merged = mergePlacedGeosSafe(THREE, petal, mats);
  // 暖乳白/淡冰青花心顶点渐变，雕刻花瓣叠层立体感
  const mPos = merged.attributes.position;
  const cols = new Float32Array(mPos.count * 3);
  for (let i = 0; i < mPos.count; i++) {
    const rx = mPos.getX(i);
    const ry = mPos.getY(i);
    const rz = mPos.getZ(i);
    const radial = Math.min(1, Math.hypot(rx, rz) / 0.105);
    const tipT = Math.min(1, Math.max(0, ry / 0.10));
    const mixT = Math.min(1, radial * 0.72 + tipT * 0.38);
    cols[i * 3] = 0.85 + 0.15 * mixT;
    cols[i * 3 + 1] = 0.88 + 0.12 * mixT;
    cols[i * 3 + 2] = 0.93 + 0.07 * mixT;
  }
  merged.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  petal.dispose();
  return tracker.geo(merged);
}

/** 构造吊篮用真正多瓣冰蓝绣球花簇（5 朵 4 瓣小花 = 20 片精雕花瓣，彻底删除 DodecahedronGeometry！） */
function createBasketHydrangeaGeo(THREE, tracker) {
  const fPetal = new THREE.PlaneGeometry(0.048, 0.056, 2, 2);
  const fp = fPetal.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i);
    const y = fp.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.028) / 0.056));
    const w = Math.sin(Math.pow(Math.max(0, t), 0.64) * Math.PI);
    fp.setXYZ(i, x * w * 1.16, t * 0.056, Math.pow(Math.max(0, t), 1.5) * 0.011 + Math.abs(x) * 0.16);
  }
  fPetal.computeVertexNormals();

  const dummy = new THREE.Object3D();
  const mats = [];
  const florets = [
    [0, 0.040, 0, 0, 0, 0],
    [0.056, 0.012, 0.032, 0.34, 0.4, -0.42],
    [-0.054, 0.014, 0.036, 0.30, -0.48, 0.40],
    [0.032, 0.010, -0.054, -0.38, 0.25, -0.30],
    [-0.036, 0.012, -0.050, -0.35, -0.28, 0.34],
  ];
  for (let fi = 0; fi < florets.length; fi++) {
    const [ox, oy, oz, rx, ry, rz] = florets[fi];
    for (let p = 0; p < 4; p++) {
      const pa = (p / 4) * Math.PI * 2 + fi * 0.36;
      dummy.position.set(ox, oy, oz);
      dummy.rotation.set(rx, ry + pa, rz);
      dummy.rotateX(1.20);
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }
  }
  const merged = mergePlacedGeosSafe(THREE, fPetal, mats);
  fPetal.dispose();
  return tracker.geo(merged);
}

/** 构造吊篮用弯曲叶脉常春藤/蕨叶叶簇卡几何（带自然拱曲防平面硬边） */
function createBasketFoliageCardGeo(THREE, tracker, w = 0.38, h = 0.40) {
  const geo = new THREE.PlaneGeometry(w, h, 3, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + h * 0.5) / h));
    const archZ = Math.pow(t, 1.65) * 0.12 + (x * x) * 0.55;
    pos.setXYZ(i, x, t * h, archZ);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 构造吊篮用自然下垂弧曲垂蔓卡几何 */
function createBasketTrailCardGeo(THREE, tracker, w = 0.40, h = 0.78) {
  const geo = new THREE.PlaneGeometry(w, h, 3, 5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const downT = Math.max(0, Math.min(1, 0.5 - y / h));
    const curveZ = Math.sin(downT * Math.PI) * 0.09 + Math.abs(x) * 0.10;
    const swayX = Math.sin(downT * Math.PI * 1.3) * 0.03;
    pos.setXYZ(i, x + swayX, -downT * h, curveZ);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function enhanceProps(THREE, ctx) {
  const { worldTex, H, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'flowerhouse_layer_props';

  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const walnutBase = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('warm') : null;
  const walnutMap = walnutBase && walnutBase.map ? walnutBase.map : null;
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;

  const snowPorcelainTex = makeSnowPorcelainTex(THREE, tracker);
  const icePorcelainEnamelTex = makeIcePorcelainEnamelTex(THREE, tracker);
  const pedMossTex = makePedMossTex(THREE, tracker);
  const basketPorcelainTex = makeBasketPorcelainTex(THREE, tracker);
  const ainoRunnerTex = makeAinoLinenRunnerTex(THREE, tracker);
  const heroLeafTex = makeBellflowerLeafTex(THREE, tracker);
  const basketIvyCardTex = makeBasketIvyClusterTex(THREE, tracker);
  const basketTrailSprayTex = makeBasketTrailSprayTex(THREE, tracker);

  // 共享精细材质（全部归 tracker 托管，严格雪瓷冷白 × 冰青 × 淡金，零亮粉/零死白）
  const mats = {
    porcelainGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef5fc,
      map: snowPorcelainTex,
      bumpMap: marbleBump,
      bumpScale: 0.012,
      roughnessMap: marbleRough,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    })),
    porcelainInner: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e5f3,
      roughness: 0.36,
      metalness: 0.05,
    })),
    snowIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5eef8,
      roughness: 0.34,
      metalness: 0.28,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0c47e,
      roughness: 0.26,
      metalness: 0.88,
    })),
    royalEnamel: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f3ff,
      ...(icePorcelainEnamelTex ? { map: icePorcelainEnamelTex } : { color: 0x9fc6eb }),
      roughness: 0.20,
      metalness: 0.08,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    })),
    pedMossMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(pedMossTex ? { map: pedMossTex } : { color: 0x3b7a52 }),
      roughness: 0.94,
      metalness: 0.01,
    })),
    pedVineLeafMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b8658,
      roughness: 0.46,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    basketBowlPorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf2f7fc,
      ...(basketPorcelainTex ? { map: basketPorcelainTex } : {}),
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.62,
      clearcoatRoughness: 0.20,
      side: THREE.DoubleSide,
    })),
    walnutWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6f4a2e,
      map: walnutMap,
      roughness: 0.56,
      metalness: 0.05,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4e321e,
      map: walnutMap,
      roughness: 0.62,
      metalness: 0.06,
    })),
    burnishedCopper: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc2764f,
      roughness: 0.22,
      metalness: 0.88,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    })),
    forgedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.92,
    })),
    clocheGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      emissive: new THREE.Color(0x68c4f0),
      emissiveIntensity: 0.04,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })),
    terracotta: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb97154,
      roughness: 0.76,
      metalness: 0.02,
    })),
    dampSoil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2d3f33,
      roughness: 0.96,
      metalness: 0.01,
    })),
    linenRunner: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbf5ec,
      map: ainoRunnerTex,
      transparent: true,
      alphaTest: 0.22,
      roughness: 0.88,
      metalness: 0.01,
      side: THREE.DoubleSide,
    })),
    twine: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbb28b,
      roughness: 0.88,
    })),
    heroBellMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf5fbff,
      emissive: new THREE.Color(0x7fd4ff),
      emissiveIntensity: 0.26,
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.94,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })),
    bellStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4aa572,
      roughness: 0.48,
    })),
    bellLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(heroLeafTex ? { map: heroLeafTex, transparent: true, alphaTest: 0.24 } : { color: 0x308256 }),
      roughness: 0.44,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    basketRoseMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbfdff,
      emissive: 0xe6f2ff,
      emissiveIntensity: 0.06,
      roughness: 0.36,
      vertexColors: true,
      side: THREE.DoubleSide,
    })),
    basketHydrangeaMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc4e8fe,
      emissive: 0x60a5fa,
      emissiveIntensity: 0.12,
      roughness: 0.36,
      side: THREE.DoubleSide,
    })),
    basketIvyCardMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2fff8,
      ...(basketIvyCardTex ? { map: basketIvyCardTex, transparent: true, alphaTest: 0.22 } : { color: 0x3a8b5d }),
      roughness: 0.48,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    basketTrailCardMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2fff8,
      ...(basketTrailSprayTex ? { map: basketTrailSprayTex, transparent: true, alphaTest: 0.22 } : { color: 0x3a8b5d }),
      roughness: 0.50,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    stamen: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xeaf9ff,
    })),
  };

  // ===========================================================================
  // 共享精细 3D 北极铃兰几何（精缩小 16 边 6 瓣微卷口花冠 + 细长卷曲渐变叶脉叶）
  // ===========================================================================
  const bellCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.014, -0.007),
    new THREE.Vector2(0.030, -0.022),
    new THREE.Vector2(0.040, -0.046),
    new THREE.Vector2(0.044, -0.064),
    new THREE.Vector2(0.049, -0.078),
    new THREE.Vector2(0.042, -0.075),
  ], 16));
  {
    const bp = bellCupGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const bx = bp.getX(i);
      const by = bp.getY(i);
      const bz = bp.getZ(i);
      if (by < -0.056) {
        const ang = Math.atan2(bz, bx);
        const rimT = Math.min(1, (-by - 0.056) / 0.022);
        const flute = Math.cos(ang * 6.0);
        const rb = 1.0 + flute * 0.09 * rimT;
        bp.setXYZ(i, bx * rb, by - flute * 0.005 * rimT, bz * rb);
      }
    }
    bellCupGeo.computeVertexNormals();
  }
  const stamenGeo = tracker.geo(new THREE.OctahedronGeometry(0.011, 0));

  // 纤细优雅外展 S 卷曲铃兰叶（保留完整 UV 贴合平行叶脉纹理，彻底告别宽大蒜叶）
  const lanceLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.115, 0.54, 4, 8));
  {
    const lp = lanceLeafGeo.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      const t = Math.max(0, Math.min(1, (ly + 0.27) / 0.54));
      const wProf = Math.sin(Math.pow(t, 0.68) * Math.PI) * (0.94 - 0.12 * t);
      const nx = lx * wProf * 1.06;
      const ny = t * 0.51 - Math.pow(t, 3.1) * 0.11;
      const nz = Math.pow(t, 1.75) * 0.28 + Math.abs(nx) * 0.15;
      lp.setXYZ(i, nx, ny, nz);
    }
    lanceLeafGeo.computeVertexNormals();
  }

  function buildBellflowerSprig(stemHeight = 0.60, arcReach = 0.28, bellCount = 6, bellScale = 1.0) {
    const sg = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.012, stemHeight * 0.34, arcReach * 0.12),
      new THREE.Vector3(0.018, stemHeight * 0.74, arcReach * 0.42),
      new THREE.Vector3(0.036, stemHeight * 0.98, arcReach * 0.78),
      new THREE.Vector3(0.044, stemHeight * 0.92, arcReach * 1.06),
    ]);
    const stemMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, 16, 0.0068, 6, false)),
      mats.bellStem
    );
    sg.add(stemMesh);

    const pedicelGeo = tracker.geo(new THREE.CylinderGeometry(0.0022, 0.0022, 0.022, 5));
    for (let b = 0; b < bellCount; b++) {
      const u = 0.44 + (b / Math.max(1, bellCount - 1)) * 0.54;
      const pt = curve.getPoint(u);
      const sc = bellScale * (1.06 - b * 0.09);

      const ped = new THREE.Mesh(pedicelGeo, mats.bellStem);
      ped.position.set(pt.x, pt.y - 0.011, pt.z);
      sg.add(ped);

      const bell = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
      bell.position.set(pt.x, pt.y - 0.020, pt.z);
      bell.rotation.set(0.10 + b * 0.03, b * 0.8, -0.08);
      bell.scale.setScalar(sc);
      sg.add(bell);

      const st = new THREE.Mesh(stamenGeo, mats.stamen);
      st.position.set(pt.x, pt.y - 0.020 - 0.050 * sc, pt.z);
      st.scale.setScalar(sc);
      sg.add(st);
    }
    return sg;
  }

  // ===========================================================================
  // 1. 英雄道具 A：右侧前廊「玉瓷雕花发光北极铃兰花台」（x: 2.45, z: 1.82）
  //    精工 16 边微卷口铃兰 + 平行叶脉细叶 + 柔润苔藓垫 + 柔和轻透冷蓝 AO 阴影
  // ===========================================================================
  const bellflowerPedestal = new THREE.Group();
  bellflowerPedestal.name = 'hero_arctic_bellflower_pedestal';
  bellflowerPedestal.position.set(2.45, 0, 1.82);

  bellflowerPedestal.add(
    H.createContactShadowDecal(tracker, { w: 1.24, d: 1.24, opacity: 0.11, y: 0.009, color: 0x24384e })
  );

  // 八角阶梯雪瓷基座 + 车制凹槽细腰花柱 + 宽沿玉瓷承花钵
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.42, 0.07),
    new THREE.Vector2(0.36, 0.11),
    new THREE.Vector2(0.34, 0.16),
    new THREE.Vector2(0.24, 0.24),
    new THREE.Vector2(0.20, 0.44),
    new THREE.Vector2(0.23, 0.50),
    new THREE.Vector2(0.19, 0.56),
    new THREE.Vector2(0.23, 0.72),
    new THREE.Vector2(0.35, 0.80),
    new THREE.Vector2(0.38, 0.86),
    new THREE.Vector2(0.28, 0.90),
    new THREE.Vector2(0.44, 1.00),
    new THREE.Vector2(0.50, 1.12),
    new THREE.Vector2(0.47, 1.15),
    new THREE.Vector2(0.41, 1.06),
    new THREE.Vector2(0.002, 1.03),
  ];
  const pedBody = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(pedProfile, 24)),
    mats.porcelainGlaze
  );
  pedBody.castShadow = true;
  pedBody.receiveShadow = true;
  bellflowerPedestal.add(pedBody);

  // 柱身香槟金箍环 + 中腰精工鎏金夹边皇家蓝釉嵌带（彻底告别蓝色橡皮筋！）
  const pedRings = [
    { y: 0.11, r: 0.365, mat: mats.champagneGold },
    { y: 0.86, r: 0.382, mat: mats.champagneGold },
    { y: 1.13, r: 0.495, mat: mats.champagneGold },
  ];
  for (let i = 0; i < pedRings.length; i++) {
    const rg = pedRings[i];
    const rMesh = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(rg.r, 0.009, 8, 28)),
      rg.mat
    );
    rMesh.rotation.x = Math.PI * 0.5;
    rMesh.position.y = rg.y;
    bellflowerPedestal.add(rMesh);
  }
  // 冰瓷淡蓝釉雕纹嵌带（柔润天青冰瓷釉面 + 上下香槟金细压边 + 12 颗鎏金微珠饰）
  const enamelBand = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.228, 0.228, 0.056, 32, 1, true)),
    mats.royalEnamel
  );
  enamelBand.position.y = 0.50;
  const enamelGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.231, 0.0075, 8, 32));
  const enamelGoldTop = new THREE.Mesh(enamelGoldRimGeo, mats.champagneGold);
  enamelGoldTop.rotation.x = Math.PI * 0.5;
  enamelGoldTop.position.y = 0.530;
  const enamelGoldBot = new THREE.Mesh(enamelGoldRimGeo, mats.champagneGold);
  enamelGoldBot.rotation.x = Math.PI * 0.5;
  enamelGoldBot.position.y = 0.470;
  bellflowerPedestal.add(enamelBand, enamelGoldTop, enamelGoldBot);
  const studGeo = tracker.geo(new THREE.SphereGeometry(0.0072, 8, 6));
  for (let st = 0; st < 12; st++) {
    const sa = (st / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, mats.champagneGold);
    stud.position.set(Math.cos(sa) * 0.232, 0.50, Math.sin(sa) * 0.232);
    bellflowerPedestal.add(stud);
  }

  // 下沉暗腐殖土 + 钵口微隆起柔润丝绒苔藓垫（彻底封死黑土饼！）+ 18 片外倾 55°–75° 宽叶铃兰叶
  // + 6 支 3D 立体弧形细茎垂蔓（彻底删除 6 张贴壁发霉绿渍半透卡！）
  const pedSoil = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.41, 0.35, 0.05, 20)),
    mats.dampSoil
  );
  pedSoil.position.y = 1.015;
  bellflowerPedestal.add(pedSoil);

  const pedMossDomeGeo = tracker.geo(new THREE.SphereGeometry(0.455, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.54));
  pedMossDomeGeo.scale(1.0, 0.24, 1.0);
  const pedMossDome = new THREE.Mesh(pedMossDomeGeo, mats.pedMossMat);
  pedMossDome.position.y = 1.045;
  pedMossDome.receiveShadow = true;
  bellflowerPedestal.add(pedMossDome);

  // 优雅宽叶下垂溢沿铃兰叶几何（保留平行叶脉 UV，柔和 S 拱舒展溢过瓷沿）
  const pedBroadLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.185, 0.56, 5, 9));
  {
    const blp = pedBroadLeafGeo.attributes.position;
    for (let i = 0; i < blp.count; i++) {
      const lx = blp.getX(i);
      const ly = blp.getY(i);
      const t = Math.max(0, Math.min(1, (ly + 0.28) / 0.56));
      const wProf = Math.sin(Math.pow(t, 0.62) * Math.PI) * (0.98 - 0.10 * t);
      const nx = lx * wProf * 1.08;
      const ny = t * 0.48 - Math.pow(t, 2.5) * 0.16;
      const nz = Math.pow(t, 1.55) * 0.34 + Math.abs(nx) * 0.14;
      blp.setXYZ(i, nx, ny, nz);
    }
    pedBroadLeafGeo.computeVertexNormals();
  }

  // 外圈 18 片外倾 55°–75°（0.96–1.31 rad）优雅下垂溢沿宽叶铃兰叶，彻底盖死钵口土面
  for (let l = 0; l < 18; l++) {
    const a = (l / 18) * Math.PI * 2 + (l % 2) * 0.11;
    const tilt = 0.96 + (l % 3) * 0.17; // 55° / 65° / 75°
    const rad = 0.16 + (l % 3) * 0.036;
    const leaf = new THREE.Mesh(pedBroadLeafGeo, mats.bellLeaf);
    leaf.position.set(Math.cos(a) * rad, 1.115 - (l % 2) * 0.012, Math.sin(a) * rad);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.set(tilt, -a + Math.PI * 0.5, (l % 2 === 0 ? 0.07 : -0.07));
    leaf.scale.setScalar(0.90 + (l % 3) * 0.10);
    bellflowerPedestal.add(leaf);
  }
  // 内圈 10 片半立舒展铃兰叶托举花茎，形成饱满立体叶冠
  for (let l = 0; l < 10; l++) {
    const a = (l / 10) * Math.PI * 2 + 0.26;
    const innerLeaf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
    innerLeaf.position.set(Math.cos(a) * 0.095, 1.12, Math.sin(a) * 0.095);
    innerLeaf.rotation.order = 'YXZ';
    innerLeaf.rotation.set(0.36 + (l % 3) * 0.14, -a + Math.PI * 0.5, 0);
    innerLeaf.scale.setScalar(0.84 + (l % 2) * 0.10);
    bellflowerPedestal.add(innerLeaf);
  }

  // 6 支 3D 立体弧形细茎垂蔓（越过瓷沿 r=0.525 悬垂于钵外壁外侧，零贴壁穿模霉渍！）
  const pedMiniIvyLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.068, 0.078, 3, 3));
  {
    const mlp = pedMiniIvyLeafGeo.attributes.position;
    for (let i = 0; i < mlp.count; i++) {
      const mx = mlp.getX(i);
      const my = mlp.getY(i);
      const t = Math.max(0, Math.min(1, (my + 0.039) / 0.078));
      const heartW = Math.sin(Math.pow(t, 0.58) * Math.PI) * (1.05 - 0.18 * t);
      mlp.setXYZ(i, mx * heartW, t * 0.078, Math.pow(t, 1.4) * 0.018 + Math.abs(mx) * 0.18);
    }
    pedMiniIvyLeafGeo.computeVertexNormals();
  }
  const pedBudGeo = tracker.geo(new THREE.SphereGeometry(0.012, 8, 6));
  for (let tr = 0; tr < 6; tr++) {
    const ta = (tr / 6) * Math.PI * 2 + 0.28;
    const dropLen = 0.30 + (tr % 3) * 0.07;
    const trailPivot = new THREE.Group();
    trailPivot.rotation.y = ta;

    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.32, 1.12, 0.00),
      new THREE.Vector3(0.47, 1.168, 0.01),
      new THREE.Vector3(0.535, 1.135, 0.02),
      new THREE.Vector3(0.555, 1.02 - dropLen * 0.25, -0.015),
      new THREE.Vector3(0.545, 1.02 - dropLen * 0.65, 0.025),
      new THREE.Vector3(0.525, 1.02 - dropLen, 0.005),
    ]);
    const vineStem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(vineCurve, 18, 0.0058, 6, false)),
      mats.bellStem
    );
    trailPivot.add(vineStem);

    for (let k = 0; k < 6; k++) {
      const u = 0.28 + (k / 5) * 0.68;
      const pt = vineCurve.getPoint(u);
      const side = k % 2 === 0 ? 1 : -1;
      const ivLeaf = new THREE.Mesh(pedMiniIvyLeafGeo, mats.pedVineLeafMat);
      ivLeaf.position.set(pt.x + 0.012, pt.y, pt.z + side * 0.018);
      ivLeaf.rotation.set(0.95 + (k % 2) * 0.22, Math.PI * 0.5 + side * 0.52, side * 0.35);
      ivLeaf.scale.setScalar(1.08 - k * 0.09);
      trailPivot.add(ivLeaf);

      if (k === 2 || k === 5) {
        const bud = new THREE.Mesh(pedBudGeo, mats.heroBellMat);
        bud.position.set(pt.x + 0.022, pt.y - 0.012, pt.z + side * 0.024);
        trailPivot.add(bud);
      }
    }
    bellflowerPedestal.add(trailPivot);
  }

  // 7 枝高矮错落 S 型垂茎的晶莹北极铃兰（39 朵 16 边微卷口精致花铃）
  const heroStemPivots = [];
  const heroStemSpecs = [
    { x:  0.00, z:  0.00, yaw: 0.35, h: 0.64, r: 0.25, bells: 6, sc: 1.04 },
    { x: -0.14, z:  0.08, yaw: 1.25, h: 0.56, r: 0.28, bells: 6, sc: 0.96 },
    { x:  0.15, z:  0.09, yaw: 2.30, h: 0.58, r: 0.27, bells: 6, sc: 0.98 },
    { x: -0.15, z: -0.12, yaw: 3.35, h: 0.52, r: 0.26, bells: 5, sc: 0.92 },
    { x:  0.14, z: -0.11, yaw: 4.45, h: 0.54, r: 0.26, bells: 5, sc: 0.94 },
    { x:  0.02, z:  0.17, yaw: 5.45, h: 0.48, r: 0.24, bells: 5, sc: 0.90 },
    { x: -0.04, z: -0.16, yaw: 0.85, h: 0.60, r: 0.24, bells: 6, sc: 0.96 },
  ];
  for (let i = 0; i < heroStemSpecs.length; i++) {
    const hs = heroStemSpecs[i];
    const pivot = new THREE.Group();
    pivot.position.set(hs.x, 1.08, hs.z);
    pivot.rotation.y = hs.yaw;
    pivot.rotation.x = 0.08;
    pivot.add(buildBellflowerSprig(hs.h, hs.r, hs.bells, hs.sc));
    bellflowerPedestal.add(pivot);
    heroStemPivots.push({ pivot, baseRx: 0.08, phase: i * 0.92 });
  }

  // 极克制柔和的铃兰顶微光晕（交互轻嗅时脉冲亮起，默认不泛白雾）
  const pedHaloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0xbaf2ff,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pedHalo = new THREE.Sprite(pedHaloMat);
  pedHalo.position.set(0, 1.56, 0);
  pedHalo.scale.set(1.15, 1.15, 1);
  bellflowerPedestal.add(pedHalo);

  group.add(bellflowerPedestal);

  // ===========================================================================
  // 2. 英雄道具 B：左侧前廊「艾诺的温室修剪工作台」（x: -2.35, z: 2.28）
  //    升级点：柔边扇贝蕾丝波浪垂布、下层 4 盆迷你育苗留足 >22cm 净空零穿模、
  //    紫铜水壶与低自发光玻璃罩错开且关半空茶雾，彻底消灭切穿铜壶嘴的淡蓝光圈！
  // ===========================================================================
  const ainoTable = new THREE.Group();
  ainoTable.name = 'hero_aino_pruning_table';
  ainoTable.position.set(-2.35, 0, 2.28);
  ainoTable.rotation.y = 0.16;

  ainoTable.add(
    H.createContactShadowDecal(tracker, { w: 2.28, d: 1.18, opacity: 0.11, shape: 'rect', y: 0.009, color: 0x24384e })
  );

  // 2a. 胡桃木雕花车制四足与大理石嵌板台面 + 下层置物架
  const tableW = 2.02;
  const tableD = 0.88;
  const tableH = 0.80;

  const topFrame = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(tableW, 0.056, tableD)),
    mats.walnutWood
  );
  topFrame.position.y = tableH - 0.028;
  topFrame.castShadow = true;
  topFrame.receiveShadow = true;

  const topMarble = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(tableW - 0.10, 0.016, tableD - 0.10)),
    mats.porcelainGlaze
  );
  topMarble.position.y = tableH + 0.002;
  topMarble.receiveShadow = true;

  const apron = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(tableW - 0.18, 0.084, tableD - 0.16)),
    mats.walnutDark
  );
  apron.position.y = tableH - 0.098;

  const lowerShelf = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(tableW - 0.24, 0.028, tableD - 0.22)),
    mats.walnutWood
  );
  lowerShelf.position.y = 0.22;
  lowerShelf.receiveShadow = true;

  ainoTable.add(topFrame, topMarble, apron, lowerShelf);

  const legGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.026, 0.0),
    new THREE.Vector2(0.032, 0.05),
    new THREE.Vector2(0.024, 0.12),
    new THREE.Vector2(0.034, 0.23),
    new THREE.Vector2(0.028, 0.34),
    new THREE.Vector2(0.032, 0.56),
    new THREE.Vector2(0.042, 0.64),
    new THREE.Vector2(0.038, 0.76),
  ], 12));
  const collarRingGeo = tracker.geo(new THREE.TorusGeometry(0.041, 0.006, 6, 14));
  [[-0.88, -0.32], [0.88, -0.32], [-0.88, 0.32], [0.88, 0.32]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.walnutWood);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const col = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    col.rotation.x = Math.PI * 0.5;
    col.position.set(lx, 0.64, lz);
    ainoTable.add(leg, col);
  });

  // 2b. 温润米白亚麻波浪垂坠蕾丝桌巾（圆润过桌沿折角 + 立体软褶 + 48 段波形几何清晰扇贝蕾丝边！）
  const runnerTop = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.16, tableD + 0.012)),
    mats.linenRunner
  );
  runnerTop.rotation.x = -Math.PI * 0.5;
  runnerTop.position.set(0.06, tableH + 0.012, 0);

  function createScallopedDropGeo(width, dropH) {
    const g = tracker.geo(new THREE.PlaneGeometry(width, dropH, 48, 8));
    const p = g.attributes.position;
    const scallopCount = 18;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const downT = Math.max(0, Math.min(1, 0.5 - y / dropH));
      const uNorm = Math.max(0, Math.min(1, (x + width * 0.5) / width));
      // 上端平滑包覆桌缘圆角，下摆自然柔波垂褶 + 真实 3D 扇贝波形蕾丝底边
      const rollover = -Math.pow(Math.max(0, 1.0 - downT * 5.0), 2.0) * 0.012;
      const ripple = Math.sin(x * 11.5) * 0.024 * downT * downT + Math.cos(x * 20.0) * 0.008 * downT;
      const hemMask = Math.max(0, (downT - 0.72) / 0.28);
      const scallopArch = Math.abs(Math.sin(uNorm * scallopCount * Math.PI));
      const scallopedY = y - scallopArch * 0.022 * hemMask + (1.0 - scallopArch) * 0.010 * hemMask;
      p.setXYZ(i, x, scallopedY, rollover + ripple + downT * 0.016);
    }
    g.computeVertexNormals();
    return g;
  }
  const runnerDropGeo = createScallopedDropGeo(1.16, 0.23);
  const runnerDropBack = new THREE.Mesh(runnerDropGeo, mats.linenRunner);
  runnerDropBack.position.set(0.06, tableH - 0.098, -(tableD * 0.5 + 0.012));
  runnerDropBack.rotation.y = Math.PI;
  const runnerDropFront = new THREE.Mesh(runnerDropGeo, mats.linenRunner);
  runnerDropFront.position.set(0.06, tableH - 0.098, tableD * 0.5 + 0.012);
  ainoTable.add(runnerTop, runnerDropBack, runnerDropFront);

  const surfaceY = tableH + 0.015;

  // 2c. 精致紫铜长嘴洒水壶（稳妥内收至 x=-0.68 坐实桌角内侧，与右侧玻璃标本罩净距 >= 0.45m 零穿插！）
  const copperCan = new THREE.Group();
  copperCan.position.set(-0.68, surfaceY, 0.06);
  copperCan.rotation.y = -Math.PI + 0.62;

  const canBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.112, 0.0),
    new THREE.Vector2(0.126, 0.025),
    new THREE.Vector2(0.120, 0.15),
    new THREE.Vector2(0.104, 0.25),
    new THREE.Vector2(0.086, 0.28),
    new THREE.Vector2(0.094, 0.29),
    new THREE.Vector2(0.078, 0.29),
  ], 22));
  const canBodyMesh = new THREE.Mesh(canBodyGeo, mats.burnishedCopper);
  canBodyMesh.castShadow = true;
  const canRimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.090, 0.006, 8, 22)), mats.champagneGold);
  canRimRing.rotation.x = Math.PI * 0.5;
  canRimRing.position.y = 0.285;

  const canSpoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.092, 0.055, 0),
    new THREE.Vector3(0.20, 0.12, 0),
    new THREE.Vector3(0.31, 0.22, 0),
    new THREE.Vector3(0.39, 0.285, 0),
  ]);
  const canSpoutMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(canSpoutCurve, 16, 0.013, 8, false)),
    mats.burnishedCopper
  );
  const canRose = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.012, 0.0),
      new THREE.Vector2(0.036, 0.032),
      new THREE.Vector2(0.034, 0.040),
      new THREE.Vector2(0.002, 0.042),
    ], 14)),
    mats.champagneGold
  );
  canRose.position.set(0.405, 0.296, 0);
  canRose.rotation.z = -0.82;

  const canHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.078, 0.27, 0),
    new THREE.Vector3(-0.17, 0.30, 0),
    new THREE.Vector3(-0.22, 0.18, 0),
    new THREE.Vector3(-0.17, 0.06, 0),
    new THREE.Vector3(-0.11, 0.035, 0),
  ]);
  const canHandleMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(canHandleCurve, 16, 0.011, 8, false)),
    mats.burnishedCopper
  );
  const canTopHandle = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.27, 0),
      new THREE.Vector3(0.0, 0.39, 0),
      new THREE.Vector3(0.085, 0.27, 0),
    ]), 14, 0.009, 8, false)),
    mats.champagneGold
  );
  copperCan.add(
    canBodyMesh,
    canRimRing,
    canSpoutMesh,
    canRose,
    canHandleMesh,
    canTopHandle,
    H.createContactShadowDecal(tracker, { w: 0.32, d: 0.32, opacity: 0.10, y: 0.004, color: 0x24384e })
  );
  ainoTable.add(copperCan);

  // 2d. 锻钢园艺修枝剪 + 新剪北极铃兰嫩枝 + 麻绳线轴
  const shearsGroup = new THREE.Group();
  shearsGroup.position.set(-0.26, surfaceY + 0.006, 0.24);
  shearsGroup.rotation.y = 0.58;
  const bladeGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.006, 0.020));
  const bladeA = new THREE.Mesh(bladeGeo, mats.forgedSteel);
  bladeA.position.set(0.045, 0, 0.012);
  bladeA.rotation.y = -0.22;
  const bladeB = new THREE.Mesh(bladeGeo, mats.forgedSteel);
  bladeB.position.set(0.045, 0.004, -0.012);
  bladeB.rotation.y = 0.22;
  const pivotBolt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 10)), mats.champagneGold);
  const gripLoopGeo = tracker.geo(new THREE.TorusGeometry(0.034, 0.006, 6, 16));
  const gripA = new THREE.Mesh(gripLoopGeo, mats.champagneGold);
  gripA.rotation.x = Math.PI * 0.5;
  gripA.position.set(-0.068, 0, 0.032);
  const gripB = new THREE.Mesh(gripLoopGeo, mats.champagneGold);
  gripB.rotation.x = Math.PI * 0.5;
  gripB.position.set(-0.068, 0.004, -0.032);
  shearsGroup.add(bladeA, bladeB, pivotBolt, gripA, gripB);
  ainoTable.add(shearsGroup);

  // 剪枝北极铃兰稳妥收回桌面内侧（z = 0.14，横斜平放 rotation.y = 1.15，全部顶点严格 z <= 0.36 100% 零穿桌布！）
  const clippedSprig = buildBellflowerSprig(0.24, 0.10, 3, 0.60);
  clippedSprig.position.set(-0.14, surfaceY + 0.036, 0.14);
  clippedSprig.rotation.order = 'YXZ';
  clippedSprig.rotation.set(0.06, 1.15, -Math.PI * 0.47);
  ainoTable.add(clippedSprig);

  const twineSpool = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.070, 14)),
    mats.twine
  );
  twineSpool.position.set(-0.52, surfaceY + 0.035, 0.24);
  ainoTable.add(twineSpool);

  // 2e. 透明玻璃铃兰标本罩（右移至 x=-0.20, z=-0.23，与紫铜壶及壶嘴彻底净空 >= 0.30m！）
  const clocheGroup = new THREE.Group();
  clocheGroup.position.set(-0.20, surfaceY, -0.23);
  const clocheBase = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.118, 0.128, 0.026, 20)),
    mats.walnutDark
  );
  clocheBase.position.y = 0.013;
  const clocheRimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.005, 6, 22)), mats.champagneGold);
  clocheRimGold.rotation.x = Math.PI * 0.5;
  clocheRimGold.position.y = 0.026;
  const clocheDome = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.106, 0.025),
      new THREE.Vector2(0.106, 0.255),
      new THREE.Vector2(0.096, 0.312),
      new THREE.Vector2(0.068, 0.352),
      new THREE.Vector2(0.030, 0.368),
      new THREE.Vector2(0.010, 0.372),
      new THREE.Vector2(0.018, 0.392),
      new THREE.Vector2(0.002, 0.402),
    ], 22)),
    mats.clocheGlass
  );
  clocheDome.renderOrder = 5;

  const specStem = buildBellflowerSprig(0.25, 0.075, 4, 0.62);
  specStem.position.set(-0.018, 0.026, -0.01);
  const specLeaf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
  specLeaf.position.set(0.015, 0.028, 0.01);
  specLeaf.scale.setScalar(0.38);
  specLeaf.rotation.set(0.16, 1.8, 0);

  clocheGroup.add(
    clocheBase,
    clocheRimGold,
    specStem,
    specLeaf,
    clocheDome,
    H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.10, y: 0.004, color: 0x24384e })
  );
  ainoTable.add(clocheGroup);

  // 2f. 艾诺的精装温室修剪笔记与植物图鉴叠书 + 精致白瓷茶具（内收至 x=0.60 稳落台面内侧）
  const ainoLedger = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    withShadow: false,
    scale: 0.72,
    seed: 604,
  });
  ainoLedger.position.set(0.10, surfaceY, -0.06);
  ainoLedger.rotation.y = -0.14;
  ainoTable.add(ainoLedger);

  const conservatoryTea = H.createTeaServiceSet(tracker, {
    scale: 0.76,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: false,
    porcelainColor: 0xf4f9ff,
    goldColor: 0xe2c47c,
    accentBlue: 0x1658eb,
  });
  conservatoryTea.position.set(0.60, surfaceY, -0.02);
  conservatoryTea.rotation.y = -0.45;
  ainoTable.add(conservatoryTea);

  // 2g. 下层置物架 4 盆迷你铃兰小育苗（精细缩小至 sc 0.62~0.72，顶部距桌底裙边留足 > 23cm 清爽净空，100% 零穿模！）
  const seedlingPotGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.078, 0.13),
    new THREE.Vector2(0.086, 0.136),
    new THREE.Vector2(0.086, 0.155),
    new THREE.Vector2(0.072, 0.155),
  ], 14));
  const seedlingSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.070, 0.064, 0.018, 12));
  const seedlingSpecs = [
    { x: -0.58, z:  0.04, sc: 0.72 },
    { x: -0.24, z: -0.05, sc: 0.64 },
    { x:  0.22, z:  0.05, sc: 0.68 },
    { x:  0.54, z: -0.04, sc: 0.70 },
  ];
  for (let i = 0; i < seedlingSpecs.length; i++) {
    const sp = seedlingSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0.234, sp.z);
    pg.scale.setScalar(sp.sc);
    pg.add(new THREE.Mesh(seedlingPotGeo, mats.terracotta));
    const pSoil = new THREE.Mesh(seedlingSoilGeo, mats.dampSoil);
    pSoil.position.y = 0.135;
    pg.add(pSoil);
    // 2 片小巧嫩绿铃兰幼叶（总高严格 <= 0.24m，远离桌底裙边 0.66m！）
    for (let l = 0; l < 2; l++) {
      const sl = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
      sl.position.y = 0.138;
      sl.rotation.set(0.24, l * Math.PI + i * 0.7, 0);
      sl.scale.setScalar(0.24);
      pg.add(sl);
    }
    ainoTable.add(pg);
  }

  // 查看艾诺工作台交互触发时的暖金微光晕（默认 opacity 0.0）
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
  ledgerGlow.scale.set(1.25, 1.05, 1);
  ainoTable.add(ledgerGlow);

  group.add(ainoTable);
  updaters.push((dt, elapsed) => {
    conservatoryTea.update(elapsed);
    ainoLedger.update(elapsed);
  });

  // ===========================================================================
  // 3. 东西外翼对称白瓷铃兰花钵（室内户外维多利亚路灯柱已彻底删除！）
  // ===========================================================================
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
      H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.12, y: 0.009, color: 0x24384e })
    );
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.305, 0.010, 8, 22)), mats.champagneGold);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.51;
    ug.add(rim);

    // 钵内立体北极铃兰簇（立体花茎 + 细叶，零平面纸卡）
    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2 + wi * 0.5;
      const sprig = buildBellflowerSprig(0.42, 0.22, 4, 0.85);
      sprig.position.set(Math.cos(sa) * 0.08, 0.46, Math.sin(sa) * 0.08);
      sprig.rotation.y = sa;
      ug.add(sprig);
      const lf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
      lf.position.set(Math.cos(sa) * 0.10, 0.46, Math.sin(sa) * 0.10);
      lf.rotation.set(0.26, -sa + Math.PI * 0.5, 0);
      lf.scale.setScalar(0.65);
      ug.add(lf);
    }
    group.add(ug);
  });

  // ===========================================================================
  // 4. 4 盏悬垂花篮（整体下移 0.60m 避开顶部 HUD + 实体雪瓷雕纹编织托碗 + 饱满垂瀑花球！）
  //    3 根吊链精确锚定篮口外缘 r=0.56, y=0.37 鎏金环并四元数精确汇聚于主链底端挂钩 y=1.18，100% 零穿模！
  // ===========================================================================
  const basketBowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.00),
    new THREE.Vector2(0.14, 0.015),
    new THREE.Vector2(0.30, 0.065),
    new THREE.Vector2(0.46, 0.18),
    new THREE.Vector2(0.55, 0.34),
    new THREE.Vector2(0.57, 0.38),
    new THREE.Vector2(0.52, 0.39),
    new THREE.Vector2(0.46, 0.24),
    new THREE.Vector2(0.002, 0.12),
  ], 24));
  const basketMossFillGeo = tracker.geo(new THREE.SphereGeometry(0.51, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
  basketMossFillGeo.scale(1.0, 0.34, 1.0);
  const basketRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.02, 0.0),
    new THREE.Vector3(0.30, 0.05, 0.0),
    new THREE.Vector3(0.49, 0.19, 0.0),
    new THREE.Vector3(0.58, 0.37, 0.0),
  ]);
  const basketRibGeo = tracker.geo(new THREE.TubeGeometry(basketRibCurve, 12, 0.014, 6, false));
  const basketBottomFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.22),
    new THREE.Vector2(0.026, -0.14),
    new THREE.Vector2(0.058, -0.07),
    new THREE.Vector2(0.042, -0.02),
    new THREE.Vector2(0.076, 0.01),
  ], 12));

  // 下移 0.60m 避开顶部 HUD：basketBody.position.y = -4.15，三链汇于局部 y = 1.18（pivot y = -2.97）
  // 主链长 2.97m 严格从纵梁 y = 0 垂至 y = -2.97 挂钩节点，绝不刺入花球！
  const basketDropY = -4.15;
  const hookLocalY = 1.18;
  const mainChainLen = -(basketDropY + hookLocalY); // 2.97m
  const rimAnchorR = 0.56;
  const rimAnchorY = 0.37;
  const hangerChainLen = Math.hypot(rimAnchorR, hookLocalY - rimAnchorY); // ~0.9847m

  const chainGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, mainChainLen, 6));
  const hangerChainGeo = tracker.geo(new THREE.CylinderGeometry(0.0085, 0.0085, hangerChainLen, 6));
  const rimEyeletGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.007, 6, 12));
  const hookRingGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.011, 8, 16));
  const hookKnobGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 8));
  const basketRimGeo = tracker.geo(new THREE.TorusGeometry(0.57, 0.024, 8, 28));
  basketRimGeo.rotateX(Math.PI * 0.5);
  const basketMidBandGeo = tracker.geo(new THREE.TorusGeometry(0.47, 0.015, 6, 24));
  basketMidBandGeo.rotateX(Math.PI * 0.5);
  const basketLowerBandGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.013, 6, 20));
  basketLowerBandGeo.rotateX(Math.PI * 0.5);

  const basketRoseGeo = createBasketRoseGeo(THREE, tracker);
  const basketHydGeo = createBasketHydrangeaGeo(THREE, tracker);
  const basketFoliageCardGeo = createBasketFoliageCardGeo(THREE, tracker, 0.40, 0.44);
  const basketTrailCardGeo = createBasketTrailCardGeo(THREE, tracker, 0.38, 0.88);
  const upVec = new THREE.Vector3(0, 1, 0);
  const chainStart = new THREE.Vector3();
  const chainEnd = new THREE.Vector3(0, hookLocalY, 0);
  const chainDir = new THREE.Vector3();
  const chainMid = new THREE.Vector3();

  const basketXs = [-10.5, -4.2, 4.2, 10.5];
  const hangingBaskets = [];
  for (let i = 0; i < basketXs.length; i++) {
    const bx = basketXs[i];
    const pivot = new THREE.Group();
    pivot.position.set(bx, 10.45, -6.95);

    // 顶部纵梁鎏金锚环 + 主悬链（严格止于三链汇聚挂钩节点！）
    const topAnchor = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.06, 0.014, 6, 14)), mats.champagneGold);
    const topChain = new THREE.Mesh(chainGeo, mats.champagneGold);
    topChain.position.y = -mainChainLen * 0.5;
    pivot.add(topAnchor, topChain);

    const basketBody = new THREE.Group();
    basketBody.position.y = basketDropY;

    // 实体雪瓷编织雕花托碗 + 内衬丝绒苔藓垫 + 12 肋雪白锻铁笼骨 + 三层鎏金箍环 + 底部鎏金花蕾尖饰
    basketBody.add(new THREE.Mesh(basketBowlGeo, mats.basketBowlPorcelain));
    const mossFill = new THREE.Mesh(basketMossFillGeo, mats.pedMossMat);
    mossFill.position.y = 0.33;
    basketBody.add(mossFill);
    for (let r = 0; r < 12; r++) {
      const rib = new THREE.Mesh(basketRibGeo, mats.snowIron);
      rib.rotation.y = (r / 12) * Math.PI * 2;
      basketBody.add(rib);
    }
    const bRim = new THREE.Mesh(basketRimGeo, mats.champagneGold);
    bRim.position.y = rimAnchorY;
    const bMid = new THREE.Mesh(basketMidBandGeo, mats.champagneGold);
    bMid.position.y = 0.19;
    const bLow = new THREE.Mesh(basketLowerBandGeo, mats.champagneGold);
    bLow.position.y = 0.075;
    const bFinial = new THREE.Mesh(basketBottomFinialGeo, mats.champagneGold);
    basketBody.add(bRim, bMid, bLow, bFinial);

    // 3 根吊链起点精确锁定于篮口外缘 r=0.56, y=0.37 鎏金小环，四元数精确汇聚于 y=1.18 挂钩节点
    const hookRing = new THREE.Mesh(hookRingGeo, mats.champagneGold);
    hookRing.position.set(0, hookLocalY, 0);
    const hookKnob = new THREE.Mesh(hookKnobGeo, mats.champagneGold);
    hookKnob.position.set(0, hookLocalY - 0.036, 0);
    basketBody.add(hookRing, hookKnob);

    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2 + Math.PI / 6;
      const sx = Math.cos(a) * rimAnchorR;
      const sz = Math.sin(a) * rimAnchorR;

      const eyelet = new THREE.Mesh(rimEyeletGeo, mats.champagneGold);
      eyelet.position.set(sx, rimAnchorY + 0.014, sz);
      eyelet.rotation.y = -a;
      basketBody.add(eyelet);

      chainStart.set(sx, rimAnchorY + 0.01, sz);
      chainDir.copy(chainEnd).sub(chainStart).normalize();
      chainMid.copy(chainStart).add(chainEnd).multiplyScalar(0.5);

      const hc = new THREE.Mesh(hangerChainGeo, mats.champagneGold);
      hc.position.copy(chainMid);
      hc.quaternion.setFromUnitVectors(upVec, chainDir);
      basketBody.add(hc);
    }

    // 满溢式饱满垂瀑花球：54 片叶脉弯曲叶满溢篮沿 + 18 朵雕塑白玫瑰 + 18 团多瓣冰蓝绣球 + 10 串繁密铃兰垂瀑
    const bouquetDome = new THREE.Group();
    bouquetDome.position.y = 0.35;

    // 外圈 22 片弯曲常春藤/蕨叶叶簇卡环绕篮沿蓬松溢满
    for (let f = 0; f < 22; f++) {
      const fa = (f / 22) * Math.PI * 2 + i * 0.25;
      const rad = 0.38 + (f % 3) * 0.075;
      const card = new THREE.Mesh(basketFoliageCardGeo, mats.basketIvyCardMat);
      card.position.set(Math.cos(fa) * rad, -0.02 + (f % 2) * 0.06, Math.sin(fa) * rad);
      card.rotation.set(0.42 + (f % 3) * 0.16, -fa + Math.PI * 0.5, (f % 2 === 0 ? 0.12 : -0.12));
      card.scale.setScalar(0.92 + (f % 3) * 0.14);
      bouquetDome.add(card);
    }
    // 中内圈 16 片常春藤叶簇卡 + 16 片细长平行叶脉铃兰叶向上放射舒展
    for (let f = 0; f < 16; f++) {
      const fa = (f / 16) * Math.PI * 2 + 0.22 + i * 0.3;
      const rad = 0.16 + (f % 2) * 0.12;
      const card = new THREE.Mesh(basketFoliageCardGeo, mats.basketIvyCardMat);
      card.position.set(Math.cos(fa) * rad, 0.10 + (f % 3) * 0.055, Math.sin(fa) * rad);
      card.rotation.set(-0.06 + (f % 3) * 0.14, -fa + Math.PI * 0.5, 0);
      card.scale.setScalar(0.80 + (f % 2) * 0.14);
      bouquetDome.add(card);
    }
    for (let lf = 0; lf < 16; lf++) {
      const la = (lf / 16) * Math.PI * 2 + i * 0.4;
      const rad = 0.18 + (lf % 3) * 0.11;
      const bLeaf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
      bLeaf.position.set(Math.cos(la) * rad, 0.06, Math.sin(la) * rad);
      bLeaf.rotation.set(0.28 + (lf % 3) * 0.14, -la + Math.PI * 0.5, 0);
      bLeaf.scale.setScalar(0.86 + (lf % 3) * 0.10);
      bouquetDome.add(bLeaf);
    }

    // 18 朵多瓣雕塑暖心雪白玫瑰饱满簇拥盛放
    for (let r = 0; r < 18; r++) {
      const phi = r < 5 ? 0.32 : (r < 11 ? 0.78 : 1.18);
      const theta = r * 2.39996 + i * 0.7;
      const rad = 0.52;
      const rose = new THREE.Mesh(basketRoseGeo, mats.basketRoseMat);
      rose.position.set(
        Math.sin(phi) * Math.cos(theta) * rad * 1.14,
        Math.cos(phi) * rad * 0.76 + 0.10,
        Math.sin(phi) * Math.sin(theta) * rad * 1.14
      );
      rose.lookAt(rose.position.x * 2.2, rose.position.y * 2.2 + 0.35, rose.position.z * 2.2);
      rose.scale.setScalar(1.12 + (r % 3) * 0.16);
      bouquetDome.add(rose);
    }

    // 18 团真正多瓣冰蓝绣球花簇从篮沿与花冠间轻盈溢垂
    for (let h = 0; h < 18; h++) {
      const phi = 0.44 + (h % 3) * 0.32;
      const theta = h * 1.92 + 0.5 + i * 0.6;
      const rad = 0.51;
      const hyd = new THREE.Mesh(basketHydGeo, mats.basketHydrangeaMat);
      hyd.position.set(
        Math.sin(phi) * Math.cos(theta) * rad * 1.16,
        Math.cos(phi) * rad * 0.72 + 0.06,
        Math.sin(phi) * Math.sin(theta) * rad * 1.16
      );
      hyd.lookAt(hyd.position.x * 2, hyd.position.y * 2 + 0.3, hyd.position.z * 2);
      hyd.scale.setScalar(1.08 + (h % 3) * 0.18);
      bouquetDome.add(hyd);
    }

    // 10 串繁密多叶常春藤垂瀑 + 晶莹北极铃兰花铃沿篮沿自然垂落
    for (let t = 0; t < 10; t++) {
      const ta = (t / 10) * Math.PI * 2 + i * 0.42;
      const trailGroup = new THREE.Group();
      trailGroup.position.set(Math.cos(ta) * 0.55, 0.04, Math.sin(ta) * 0.55);
      trailGroup.rotation.y = -ta + Math.PI * 0.5;
      const tCard = new THREE.Mesh(basketTrailCardGeo, mats.basketTrailCardMat);
      tCard.rotation.x = 0.08 + (t % 2) * 0.08;
      tCard.scale.setScalar(0.92 + (t % 3) * 0.12);
      trailGroup.add(tCard);

      const bellA = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
      bellA.position.set(0.04, -0.26, 0.08);
      bellA.scale.setScalar(1.22);
      const bellB = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
      bellB.position.set(-0.04, -0.46, 0.09);
      bellB.scale.setScalar(1.08);
      trailGroup.add(bellA, bellB);
      if (t % 2 === 0) {
        const bellC = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
        bellC.position.set(0.02, -0.64, 0.08);
        bellC.scale.setScalar(0.94);
        trailGroup.add(bellC);
      }
      bouquetDome.add(trailGroup);
    }

    basketBody.add(bouquetDome);
    pivot.add(basketBody);
    group.add(pivot);
    hangingBaskets.push({ pivot, phase: i * 1.45 });
  }

  // ===========================================================================
  // 5. R7 左上->右下斜射细腻丁达尔光尘（缩小微尘尺寸告别大雪球）+ 极轻薄喷泉水汽薄纱
  // ===========================================================================
  const sunbeamMotes = [];
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const beamConfigs = [
    { x: -5.6, y: 3.85, z: -1.85, w: 4.2, h: 5.2, d: 3.4, count: 38, rz: 0.41, seed: 911 },
    { x:  0.2, y: 4.00, z: -1.65, w: 4.6, h: 5.4, d: 3.8, count: 44, rz: 0.39, seed: 937 },
    { x:  5.8, y: 3.85, z: -1.85, w: 4.2, h: 5.2, d: 3.4, count: 38, rz: 0.41, seed: 967 },
  ];
  for (let i = 0; i < beamConfigs.length; i++) {
    const bc = beamConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(bc.count * moteDensity),
      width: bc.w,
      height: bc.h,
      depth: bc.d,
      colors: [0xeaf5ff, 0xa8dcfa, 0xfcf0c2, 0xd4e8fc],
      size: 8.5,
      opacity: 0.24,
      speed: 0.22,
      seed: bc.seed,
    });
    dm.position.set(bc.x, bc.y, bc.z);
    dm.rotation.set(0.15, 0, bc.rz);
    group.add(dm);
    sunbeamMotes.push(dm);
  }

  // 喷泉周围极轻薄 NormalBlending 水雾薄纱（绝不把喷泉叠白！）
  const mistVeils = [];
  if (glowTex) {
    const veilCount = isSoftware ? 8 : 12;
    for (let i = 0; i < veilCount; i++) {
      const vMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: i % 2 === 0 ? 0xd2f0fc : 0xe2f5ff,
        transparent: true,
        opacity: 0.06,
        blending: THREE.NormalBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(vMat);
      const ang = (i / veilCount) * Math.PI * 2;
      const rad = 0.72 + (i % 4) * 0.36;
      sp.position.set(Math.cos(ang) * rad, 0.75, -3.2 + Math.sin(ang) * rad * 0.78);
      sp.scale.set(0.82, 0.64, 1);
      sp.renderOrder = 4;
      group.add(sp);
      mistVeils.push({
        sp,
        mat: vMat,
        ang,
        rad,
        phase: (i / veilCount) + (i % 3) * 0.17,
        speed: 0.16 + (i % 5) * 0.025,
        baseScale: 0.62 + (i % 4) * 0.16,
      });
    }
  }

  // ===========================================================================
  // 6. R8 新增 2 处原著感 [E] 微交互（全部严格保留，地标雅致克制且零遮挡铜壶嘴）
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
      x: -1.60,
      z: 1.02,
      radius: 1.75,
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
      radius: 0.54,
      isPortal: false,
      opacity: 0.16,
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
  // 7. 零 GC 实时帧更新
  // ===========================================================================
  const defaultEnv = {
    sunFactor: 0.8,
    duskFactor: 0.10,
    nightFactor: 0.0,
    fogDensity: 0.0,
    windStrength: 0.22,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || defaultEnv;
    const windS = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const nightF = e.nightFactor || 0;
    const duskF = e.duskFactor || 0;

    // 7b. 英雄铃兰花台花茎微颤与冰光脉动
    if (state.pedestalPulse > 0.001) {
      state.pedestalPulse = Math.max(0, state.pedestalPulse - safeDt * 0.62);
    }
    const pedWave = Math.sin(state.pedestalPulse * Math.PI);
    const swayAmt = 0.020 + windS * 0.024 + pedWave * 0.060;
    for (let i = 0; i < heroStemPivots.length; i++) {
      const hs = heroStemPivots[i];
      hs.pivot.rotation.x = hs.baseRx + Math.sin(elapsed * 1.65 + hs.phase) * swayAmt;
      hs.pivot.rotation.z = Math.cos(elapsed * 1.35 + hs.phase) * swayAmt * 0.72;
    }

    const bellShimmer = 0.92 + 0.08 * Math.sin(elapsed * 2.5);
    mats.heroBellMat.emissiveIntensity = (0.24 + nightF * 0.44 + duskF * 0.14 + pedWave * 1.15) * bellShimmer;
    pedHaloMat.opacity = Math.min(0.62, (0.07 + nightF * 0.16 + pedWave * 0.40) * bellShimmer);
    const haloSc = 1.15 + pedWave * 0.48;
    pedHalo.scale.set(haloSc, haloSc, 1);

    // 7c. 艾诺工作台交互暖金微光与玻璃罩极克制微反光
    if (state.ainoPulse > 0.001) {
      state.ainoPulse = Math.max(0, state.ainoPulse - safeDt * 0.72);
      const aWave = Math.sin(state.ainoPulse * Math.PI);
      ledgerGlowMat.opacity = aWave * 0.42;
      const lSc = 1.18 + (1.0 - state.ainoPulse) * 0.36;
      ledgerGlow.scale.set(lSc, lSc * 0.85, 1);
    } else if (ledgerGlowMat.opacity > 0) {
      ledgerGlowMat.opacity = 0;
    }
    mats.clocheGlass.emissiveIntensity = 0.03 + nightF * 0.10 + 0.015 * Math.sin(elapsed * 1.9);

    // 7d. 4 盏饱满铸铁立体花球吊篮舒缓摇摆
    const basketAmp = 0.014 + windS * 0.022;
    for (let i = 0; i < hangingBaskets.length; i++) {
      const hb = hangingBaskets[i];
      hb.pivot.rotation.z = Math.sin(elapsed * 0.92 + hb.phase) * basketAmp;
      hb.pivot.rotation.x = Math.cos(elapsed * 0.74 + hb.phase) * basketAmp * 0.55;
    }

    // 7e. 丁达尔光尘与轻薄喷泉水雾
    for (let i = 0; i < sunbeamMotes.length; i++) {
      sunbeamMotes[i].update(safeDt, elapsed, e);
    }
    const veilAlphaBase = 0.05 + (e.sunFactor || 0) * 0.02 + nightF * 0.03 + (e.fogDensity || 0) * 0.05;
    for (let i = 0; i < mistVeils.length; i++) {
      const mv = mistVeils[i];
      const cyc = (elapsed * mv.speed + mv.phase) % 1.0;
      const spread = mv.rad * (0.78 + cyc * 0.52);
      const a = mv.ang + elapsed * 0.14;
      mv.sp.position.set(
        Math.cos(a) * spread,
        0.58 + cyc * 1.95,
        -3.2 + Math.sin(a) * spread * 0.78
      );
      const sc = mv.baseScale * (0.68 + cyc * 0.78);
      mv.sp.scale.set(sc, sc * 0.76, 1);
      mv.mat.opacity = Math.sin(cyc * Math.PI) * veilAlphaBase;
    }

    // 7f. 茶具、手札与 2 处新增 [E] 地标更新
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.95);
    }
  }

  function dispose() {
    updaters.length = 0;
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
