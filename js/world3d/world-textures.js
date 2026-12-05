/**
 * world-textures.js
 * Rich procedural canvas PBR & emissive texture suite for the 45-scene HD-2D World Engine.
 * Lazy-cached, deterministic, zero external image dependencies.
 */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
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

export function createWorldTextureLibrary(THREE) {
  const created = [];
  const cache = Object.create(null);
  let disposed = false;

  function toTex(canvas, { repeat = true, srgb = true, rx = 1, ry = 1, linearFilter = false } = {}) {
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
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  }

  function cached(key, builder) {
    if (!(key in cache)) cache[key] = builder();
    return cache[key];
  }

  // 1. Wet Gothic Cobblestone / Courtyard Paving (diffuse + roughness)
  function wetCobble() {
    return cached('wetCobble', () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const rc = makeCanvas(sz, sz);
      const rctx = rc.getContext('2d');
      const rng = mulberry32(104729);

      ctx.fillStyle = '#5f687a';
      ctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#c8c8c8';
      rctx.fillRect(0, 0, sz, sz);

      const rows = 12;
      const rh = sz / rows;
      for (let r = 0; r < rows; r++) {
        const cols = 8;
        const cw = sz / cols;
        const off = (r % 2) * (cw * 0.5);
        for (let k = -1; k <= cols; k++) {
          const x = k * cw + off;
          const y = r * rh;
          const v = 135 + Math.floor((rng() - 0.5) * 44);
          const bShift = Math.floor((rng() - 0.3) * 18);
          ctx.fillStyle = `rgb(${v - 4}, ${v}, ${Math.min(255, v + 14 + bShift)})`;
          ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
          // Bevel highlight top edge
          ctx.fillStyle = `rgba(240,248,255,${0.12 + rng() * 0.14})`;
          ctx.fillRect(x + 3, y + 3, cw - 6, 3);
          // Specular variation for rain puddles
          const rv = 115 + Math.floor(rng() * 95);
          rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
        }
      }
      // Subtle puddle patches
      for (let i = 0; i < 6; i++) {
        const px = rng() * sz, py = rng() * sz, pr = 38 + rng() * 56;
        const g = rctx.createRadialGradient(px, py, 4, px, py, pr);
        g.addColorStop(0, 'rgba(28,28,28,0.85)');
        g.addColorStop(1, 'rgba(180,180,180,0)');
        rctx.fillStyle = g;
        rctx.beginPath();
        rctx.arc(px, py, pr, 0, Math.PI * 2);
        rctx.fill();
      }
      return {
        map: toTex(c, { repeat: true, srgb: true }),
        roughnessMap: toTex(rc, { repeat: true, srgb: false }),
      };
    });
  }

  // 2. Warm Parquet / Oak Wood Planks
  function woodPlanks(tone = 'warm') {
    return cached('woodPlanks_' + tone, () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const rng = mulberry32(tone === 'dark' ? 2219 : 7717);
      const base = tone === 'dark' ? [74, 52, 38] : tone === 'pale' ? [184, 152, 114] : [132, 92, 62];
      ctx.fillStyle = `rgb(${base[0] - 24},${base[1] - 20},${base[2] - 16})`;
      ctx.fillRect(0, 0, sz, sz);

      const planks = 10;
      const ph = sz / planks;
      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        const d = (rng() - 0.5) * 24;
        ctx.fillStyle = `rgb(${Math.max(10, base[0] + d)},${Math.max(10, base[1] + d * 0.8)},${Math.max(10, base[2] + d * 0.65)})`;
        ctx.fillRect(0, y + 1.5, sz, ph - 3);
        // Wood grain streaks
        for (let g = 0; g < 16; g++) {
          ctx.fillStyle = `rgba(30,16,8,${0.04 + rng() * 0.08})`;
          ctx.fillRect(0, y + 2 + rng() * (ph - 5), sz, 1.4);
        }
        // Plank joints
        const jx = Math.floor(rng() * sz);
        ctx.fillStyle = 'rgba(20,12,6,0.55)';
        ctx.fillRect(jx, y, 2.5, ph);
      }
      return { map: toTex(c, { repeat: true, srgb: true }) };
    });
  }

  // 3. Gothic Stained Glass Lancet Window (Matching video's vivid cobalt-violet-gold glow!)
  function stainedGlass(theme = 'cobalt') {
    return cached('stainedGlass_' + theme, () => {
      const w = 256, h = 512;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      const palettes = {
        cobalt: ['#1d4ed8', '#3b82f6', '#60a5fa', '#818cf8', '#a5f3fc', '#fde68a'],
        crimson: ['#991b1b', '#dc2626', '#f59e0b', '#fbbf24', '#fef08a', '#6366f1'],
        frost: ['#0284c7', '#38bdf8', '#7dd3fc', '#e0f2fe', '#c4b5fd', '#ffffff'],
        emerald: ['#047857', '#10b981', '#34d399', '#6ee7b7', '#fde68a', '#38bdf8'],
        starry: ['#1e1b4b', '#3730a3', '#4f46e5', '#60a5fa', '#fcd34d', '#e0e7ff'],
      };
      const pal = palettes[theme] || palettes.cobalt;
      const rng = mulberry32(theme.charCodeAt(0) * 997);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      // Diamond leaded glass grid
      const step = 28;
      for (let y = -step; y < h + step; y += step) {
        for (let x = -step; x < w + step; x += step) {
          const cx = x + ((Math.floor(y / step) % 2) * step) * 0.5;
          const color = pal[Math.floor(rng() * pal.length)];
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(cx, y - step * 0.55);
          ctx.lineTo(cx + step * 0.55, y);
          ctx.lineTo(cx, y + step * 0.55);
          ctx.lineTo(cx - step * 0.55, y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#0b1020';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }
      }

      // Vertical Gothic mullions & quatrefoil top tracery
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 96);
      ctx.lineTo(w * 0.5, h);
      ctx.stroke();
      for (let y = 130; y < h; y += 84) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Rosette medallion near apex
      const rcx = w * 0.5, rcy = 92, rr = 48;
      const gr = ctx.createRadialGradient(rcx, rcy, 4, rcx, rcy, rr);
      gr.addColorStop(0, '#fffbeb');
      gr.addColorStop(0.45, pal[5]);
      gr.addColorStop(1, pal[0]);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(rcx, rcy, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Golden inner border trim
      ctx.strokeStyle = '#f5d07a';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, w - 16, h - 16);

      return toTex(c, { repeat: false, srgb: true });
    });
  }

  // 4. Circular Gothic Rose Window (like Cathedral Interior in video!)
  function roseWindow(theme = 'cobalt') {
    return cached('roseWindow_' + theme, () => {
      const sz = 512, cx = 256, cy = 256;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const pal = theme === 'gold'
        ? ['#78350f', '#d97706', '#f59e0b', '#fcd34d', '#fef3c7', '#60a5fa']
        : ['#1e3a8a', '#2563eb', '#60a5fa', '#93c5fd', '#fcd34d', '#e0f2fe'];

      ctx.clearRect(0, 0, sz, sz);
      // Outer stone rim
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(cx, cy, 246, 0, Math.PI * 2);
      ctx.fill();

      // Concentric glowing jewel rings
      const rings = [226, 174, 114, 58];
      rings.forEach((r, ri) => {
        const petals = ri === 0 ? 16 : ri === 1 ? 12 : 8;
        for (let i = 0; i < petals; i++) {
          const a0 = (i / petals) * Math.PI * 2;
          const a1 = ((i + 1) / petals) * Math.PI * 2;
          const rIn = rings[ri + 1] || 18;
          ctx.fillStyle = pal[(i + ri * 2) % pal.length];
          ctx.beginPath();
          ctx.arc(cx, cy, r, a0, a1);
          ctx.arc(cx, cy, rIn, a1, a0, true);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 5;
          ctx.stroke();
        }
      });

      // Center sun/star crystal
      const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.55, '#fde68a');
      cg.addColorStop(1, '#3b82f6');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.stroke();

      return toTex(c, { repeat: false, srgb: true });
    });
  }

  // 5. Half-Timbered Medieval European Facade (like the town cottages in video!)
  function halfTimberWall(plasterHex = '#e6decb', timberHex = '#3c2b21') {
    return cached('halfTimber_' + plasterHex + '_' + timberHex, () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const rng = mulberry32(31415);
      ctx.fillStyle = plasterHex;
      ctx.fillRect(0, 0, sz, sz);
      // Plaster grain
      for (let i = 0; i < 1200; i++) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(60,45,30,0.06)';
        ctx.fillRect(rng() * sz, rng() * sz, 3 + rng() * 5, 3 + rng() * 5);
      }
      // Timber beams (horizontal, vertical & diagonal X braces)
      ctx.fillStyle = timberHex;
      ctx.strokeStyle = timberHex;
      const bw = 20;
      ctx.fillRect(0, 0, sz, bw);
      ctx.fillRect(0, sz * 0.5 - bw * 0.5, sz, bw);
      ctx.fillRect(0, sz - bw, sz, bw);
      [0, sz * 0.33, sz * 0.66, sz - bw].forEach((x) => ctx.fillRect(x, 0, bw, sz));
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(10, sz * 0.5); ctx.lineTo(sz * 0.33, 10);
      ctx.moveTo(sz * 0.66 + 10, 10); ctx.lineTo(sz - 10, sz * 0.5);
      ctx.moveTo(10, sz - 10); ctx.lineTo(sz * 0.33, sz * 0.5);
      ctx.moveTo(sz * 0.66 + 10, sz * 0.5); ctx.lineTo(sz - 10, sz - 10);
      ctx.stroke();
      return toTex(c, { repeat: true, srgb: true });
    });
  }

  // 6. Bookshelf Spines Atlas (rich library & study bookshelves!)
  function bookshelfFacade() {
    return cached('bookshelfFacade', () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const rng = mulberry32(9901);
      ctx.fillStyle = '#24160e';
      ctx.fillRect(0, 0, sz, sz);
      const bookCols = ['#7f1d1d', '#1e3a8a', '#14532d', '#78350f', '#4c1d95', '#334155', '#9a3412', '#1e40af', '#6b21a8'];
      const shelves = 5;
      const sh = sz / shelves;
      for (let s = 0; s < shelves; s++) {
        const sy = s * sh;
        let x = 8;
        while (x < sz - 16) {
          const bw = 11 + Math.floor(rng() * 14);
          const bh = sh * (0.64 + rng() * 0.24);
          const col = bookCols[Math.floor(rng() * bookCols.length)];
          ctx.fillStyle = col;
          ctx.fillRect(x, sy + sh - 10 - bh, bw - 1.5, bh);
          // Gold spine bands
          ctx.fillStyle = '#e5c16b';
          ctx.fillRect(x + 1, sy + sh - 10 - bh + 8, bw - 3.5, 2.5);
          ctx.fillRect(x + 1, sy + sh - 22, bw - 3.5, 2.5);
          x += bw + (rng() > 0.88 ? 6 : 0);
        }
        // Oak shelf plank
        ctx.fillStyle = '#4e321e';
        ctx.fillRect(0, sy + sh - 10, sz, 10);
        ctx.fillStyle = 'rgba(255,220,170,0.18)';
        ctx.fillRect(0, sy + sh - 10, sz, 2);
      }
      return toTex(c, { repeat: true, srgb: true });
    });
  }

  // 7. Ornate Royal Carpet / Rug
  function royalCarpet(primary = '#7f1d28', accent = '#e8c776') {
    return cached('carpet_' + primary + '_' + accent, () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, sz, sz);
      // Outer borders
      ctx.strokeStyle = accent;
      ctx.lineWidth = 10;
      ctx.strokeRect(20, 20, sz - 40, sz - 40);
      ctx.lineWidth = 4;
      ctx.strokeRect(38, 38, sz - 76, sz - 76);
      // Repeating damask diamonds
      ctx.strokeStyle = 'rgba(255,230,170,0.28)';
      ctx.lineWidth = 2;
      for (let y = 72; y < sz - 60; y += 64) {
        for (let x = 72; x < sz - 60; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, y - 20); ctx.lineTo(x + 20, y); ctx.lineTo(x, y + 20); ctx.lineTo(x - 20, y);
          ctx.closePath();
          ctx.stroke();
        }
      }
      return toTex(c, { repeat: true, srgb: true });
    });
  }

  // 8. Aristocratic Snow-Porcelain Damask Wallpaper
  function damaskWallpaper(baseHex = '#e6eef8', motifHex = '#c5d6ee') {
    return cached('damask_' + baseHex + '_' + motifHex, () => {
      const sz = 256;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, sz, sz);
      // Subtle vertical silk stripes
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      for (let x = 0; x < sz; x += 32) ctx.fillRect(x, 0, 12, sz);
      // Fleur-de-lis diamond motifs
      ctx.strokeStyle = motifHex;
      ctx.lineWidth = 2.5;
      for (let y = 32; y < sz; y += 64) {
        for (let x = 32; x < sz; x += 64) {
          ctx.beginPath();
          ctx.arc(x, y, 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x, y - 22); ctx.lineTo(x + 16, y); ctx.lineTo(x, y + 22); ctx.lineTo(x - 16, y);
          ctx.closePath();
          ctx.stroke();
        }
      }
      return toTex(c, { repeat: true, srgb: true });
    });
  }

  // 9. Gothic Ashlar Stone Wall
  function stoneWall(tint = 'porcelain') {
    return cached('stoneWall_' + tint, () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const rng = mulberry32(tint.charCodeAt(0) * 1337);
      const base = tint === 'dark' ? [72, 78, 92] : tint === 'warm' ? [188, 174, 152] : [208, 218, 232];
      ctx.fillStyle = `rgb(${base[0] - 32},${base[1] - 32},${base[2] - 28})`;
      ctx.fillRect(0, 0, sz, sz);
      const rows = 10, rh = sz / rows;
      for (let r = 0; r < rows; r++) {
        const cols = 5, cw = sz / cols;
        const off = (r % 2) * cw * 0.5;
        for (let k = -1; k <= cols; k++) {
          const d = (rng() - 0.5) * 26;
          ctx.fillStyle = `rgb(${Math.min(250, Math.max(20, base[0] + d))},${Math.min(250, Math.max(20, base[1] + d))},${Math.min(250, Math.max(20, base[2] + d))})`;
          ctx.fillRect(k * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
        }
      }
      return toTex(c, { repeat: true, srgb: true });
    });
  }

  // 10. Clock Tower Brass & Ivory Dial
  function clockFace() {
    return cached('clockFace', () => {
      const sz = 512, cx = 256, cy = 256;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 240);
      g.addColorStop(0, '#fffdf4');
      g.addColorStop(0.75, '#f4e6c0');
      g.addColorStop(1, '#c9a455');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, 244, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 14;
      ctx.stroke();
      // Roman numerals & ticks
      const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.fillText(romans[i], cx + Math.cos(a) * 184, cy + Math.sin(a) * 184);
      }
      // Inner star ornament
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 134, 0, Math.PI * 2); ctx.stroke();
      return toTex(c, { repeat: false, srgb: true });
    });
  }

  // 11. Maple Leaf / Sakura Petal / Snowflake Particle Sprites
  function leafSprite(type = 'maple') {
    return cached('leafSprite_' + type, () => {
      const sz = 128, cx = 64, cy = 64;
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
        // Refined painterly autumn maple leaf (subtle warm crimson-amber veins, not cartoonish star)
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
        ctx.strokeStyle = 'rgba(255,210,160,0.35)';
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

  // 11b. Painterly Botanical Foliage Cluster Alpha Card (for Ultra-Detailed HD-2D Trees!)
  function foliageCluster(style = 'mapleRed') {
    return cached('foliageCluster_' + style, () => {
      const sz = 256;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const rng = mulberry32(style.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 17));
      const palettes = {
        mapleRed: ['#5e1419', '#8a1c22', '#b92b27', '#d9483b', '#f2785c', '#f5a962'],
        mapleBlue: ['#272c64', '#394696', '#5472c8', '#7ba4ec', '#b3d4fc', '#e2effe'],
        birch: ['#2d4a1e', '#466e28', '#689336', '#94ba4c', '#c8dc70', '#eef2a8'],
        cherry: ['#9d3b66', '#c95c88', '#ea89b0', '#f7b7d2', '#fde2ee', '#fff5f9'],
        oak: ['#163822', '#205231', '#2f7242', '#499153', '#70b16a', '#9ecc84'],
        snowPine: ['#14282b', '#1d3a3e', '#2a5054', '#5c7c88', '#cde2f6', '#eef6ff'],
      };
      const pal = palettes[style] || palettes.mapleRed;
      ctx.clearRect(0, 0, sz, sz);

      // Build rich painter-ly organic canopy silhouette from 165 overlapping soft leaf strokes
      const count = style === 'snowPine' ? 190 : 165;
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.pow(rng(), 0.62) * 88;
        const lx = 128 + Math.cos(ang) * rad * 1.08;
        const ly = 128 + Math.sin(ang) * rad * 0.88;
        // Upper leaves catch brighter sky/sun highlight; lower leaves are darker shadow foliage
        const heightBias = (1 - (ly / sz)) * 0.72 + rng() * 0.28;
        const ci = Math.min(pal.length - 1, Math.max(0, Math.floor(heightBias * pal.length)));
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rng() * Math.PI * 2);
        ctx.fillStyle = pal[ci];
        if (style === 'snowPine') {
          ctx.beginPath();
          ctx.moveTo(0, -15 - rng() * 8);
          ctx.lineTo(5 + rng() * 4, 8);
          ctx.lineTo(-5 - rng() * 4, 8);
          ctx.closePath();
          ctx.fill();
        } else {
          const rw = 10 + rng() * 14;
          const rh = 6 + rng() * 9;
          ctx.beginPath();
          ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      return toTex(c, { repeat: false, srgb: true });
    });
  }

  // 11c. Painterly Wildflower & Soft Curved Grass Tuft Alpha Card (Replaces spiky cones!)
  function wildflowerTuft(accentHex = '#fef08a', grassHex = '#3d6e38') {
    return cached('wfTuft_' + accentHex + '_' + grassHex, () => {
      const sz = 128;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const rng = mulberry32(accentHex.charCodeAt(1) * 733 + grassHex.charCodeAt(2) * 97);
      ctx.clearRect(0, 0, sz, sz);

      // 11 graceful curved grass blades radiating from base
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

      // 4-6 delicate soft flower blossoms nestled at natural heights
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

  // 12. Warm Window Panes (for cottages & town buildings)
  function windowPanes(warm = true) {
    return cached('windowPanes_' + (warm ? 'w' : 'c'), () => {
      const sz = 256;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, sz);
      if (warm) {
        g.addColorStop(0, '#fef08a');
        g.addColorStop(0.6, '#f59e0b');
        g.addColorStop(1, '#b45309');
      } else {
        g.addColorStop(0, '#e0f2fe');
        g.addColorStop(0.5, '#7dd3fc');
        g.addColorStop(1, '#1d4ed8');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, sz, sz);
      ctx.strokeStyle = '#291d16';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, sz - 14, sz - 14);
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(sz * 0.5, 0); ctx.lineTo(sz * 0.5, sz);
      ctx.moveTo(0, sz * 0.35); ctx.lineTo(sz, sz * 0.35);
      ctx.moveTo(0, sz * 0.7); ctx.lineTo(sz, sz * 0.7);
      ctx.stroke();
      return toTex(c, { repeat: false, srgb: true });
    });
  }

  // 13. Distinct Aristocratic Oil-Painting Ancestor Portraits (unique face, hair, regalia per seed!)
  function portraitCanvas(seed = 1) {
    return cached('portrait_' + seed, () => {
      const w = 192, h = 256;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      const idx = Math.abs(Math.floor(seed)) % 6;
      const bgPal = [
        ['#142038', '#2a3d66'], ['#28182a', '#4a263e'], ['#172a28', '#294842'],
        ['#261c16', '#4a3525'], ['#1a1e3c', '#353e73'], ['#2a1a1e', '#522930'],
      ][idx];
      const cloakPal = ['#1e3a8a', '#7f1d1d', '#14532d', '#4c1d95', '#334155', '#831843'][idx];
      const hairPal = ['#dce6f2', '#d4a653', '#523a28', '#94a3b8', '#27272a', '#c9b498'][idx];
      const isLady = idx % 2 === 1;

      const bg = ctx.createRadialGradient(w * 0.5, h * 0.36, 12, w * 0.5, h * 0.5, h * 0.65);
      bg.addColorStop(0, bgPal[1]);
      bg.addColorStop(1, bgPal[0]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Flowing royal velvet mantle & shoulders
      ctx.fillStyle = cloakPal;
      ctx.beginPath();
      ctx.moveTo(w * 0.14, h);
      ctx.quadraticCurveTo(w * 0.22, h * 0.58, w * 0.5, h * 0.55);
      ctx.quadraticCurveTo(w * 0.78, h * 0.58, w * 0.86, h);
      ctx.closePath();
      ctx.fill();

      // Gold brocade sash & collar
      ctx.strokeStyle = '#e2be68';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w * 0.3, h * 0.62); ctx.lineTo(w * 0.7, h * 0.94);
      ctx.stroke();
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(w * 0.36, h * 0.56); ctx.lineTo(w * 0.5, h * 0.72); ctx.lineTo(w * 0.64, h * 0.56);
      ctx.closePath(); ctx.fill();
      // Crest medallion
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.68, 6, 0, Math.PI * 2); ctx.fill();

      // Back hair for ladies
      if (isLady) {
        ctx.fillStyle = hairPal;
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.44, 34, 44, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Neck & shaded aristocratic face
      ctx.fillStyle = '#e5be9e';
      ctx.fillRect(w * 0.44, h * 0.48, w * 0.12, 22);
      const fg = ctx.createRadialGradient(w * 0.46, h * 0.36, 4, w * 0.5, h * 0.39, 34);
      fg.addColorStop(0, '#fae0c8');
      fg.addColorStop(1, '#d8ab88');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.38, 25, 32, 0, 0, Math.PI * 2); ctx.fill();

      // Facial features (brows, eyes, nose shadow, lips, optional duke beard)
      ctx.strokeStyle = '#4a3528';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.39, h * 0.33); ctx.quadraticCurveTo(w * 0.43, h * 0.31, w * 0.47, h * 0.33);
      ctx.moveTo(w * 0.53, h * 0.33); ctx.quadraticCurveTo(w * 0.57, h * 0.31, w * 0.61, h * 0.33);
      ctx.stroke();
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.arc(w * 0.43, h * 0.365, 2.7, 0, Math.PI * 2);
      ctx.arc(w * 0.57, h * 0.365, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(130,82,60,0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.36); ctx.lineTo(w * 0.485, h * 0.42); ctx.lineTo(w * 0.515, h * 0.425); ctx.stroke();
      ctx.strokeStyle = '#9f4a4a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(w * 0.45, h * 0.46); ctx.quadraticCurveTo(w * 0.5, h * 0.475, w * 0.55, h * 0.46); ctx.stroke();

      if (!isLady && idx >= 2) {
        // Refined duke mustache / short goatee
        ctx.fillStyle = hairPal;
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.495, 13, 6, 0, 0, Math.PI);
        ctx.fill();
      }

      // Sculpted crown hair + optional tiara/circlet
      ctx.fillStyle = hairPal;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.31, 28, Math.PI * 0.92, Math.PI * 2.08);
      ctx.fill();
      if (isLady) {
        ctx.strokeStyle = '#f5d07a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(w * 0.38, h * 0.23); ctx.lineTo(w * 0.5, h * 0.17); ctx.lineTo(w * 0.62, h * 0.23);
        ctx.stroke();
      }

      // Ornate inner gilded museum frame
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 9;
      ctx.strokeRect(4.5, 4.5, w - 9, h - 9);
      ctx.strokeStyle = '#785a1c';
      ctx.lineWidth = 2;
      ctx.strokeRect(11, 11, w - 22, h - 22);
      return toTex(c, { repeat: false, srgb: true });
    });
  }

  // 14. Soft Radial Glow Halo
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

  // 15. Slate Roof Shingles
  function slateRoof(hex = '#243b67') {
    return cached('slateRoof_' + hex, () => {
      const sz = 256;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      ctx.fillStyle = hex;
      ctx.fillRect(0, 0, sz, sz);
      const rows = 8, cols = 8;
      const rh = sz / rows, cw = sz / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * cw * 0.5;
        for (let k = -1; k <= cols; k++) {
          ctx.strokeStyle = 'rgba(10,16,32,0.5)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(k * cw + off + cw * 0.5, r * rh + rh * 0.5, cw * 0.5, 0, Math.PI);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(k * cw + off + 3, r * rh + 2, cw - 6, 4);
        }
      }
      return toTex(c, { repeat: true, srgb: true });
    });
  }

  // =========================================================================
  // 16. Paired PBR Relief Texture Suite: Bump / Sobel Normal / Roughness Maps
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
   * Luminance is centered around mid-gray (128) and scaled by `strength` for crisp relief.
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
    const sctx = src.getContext('2d', { willReadFrequently: true });
    const srcData = sctx.getImageData(0, 0, w, h).data;

    const n = w * h;
    const heightField = new Float32Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      heightField[i] = (srcData[p] * 0.299 + srcData[p + 1] * 0.587 + srcData[p + 2] * 0.114) / 255;
    }

    const out = makeCanvas(w, h);
    const octx = out.getContext('2d');
    const outImg = octx.createImageData(w, h);
    const dst = outImg.data;
    const s = Number.isFinite(strength) ? Math.max(0.1, Math.min(12.0, strength)) : 2.0;

    for (let y = 0; y < h; y++) {
      const ym = ((y - 1 + h) % h) * w;
      const y0 = y * w;
      const yp = ((y + 1) % h) * w;
      for (let x = 0; x < w; x++) {
        const xm = (x - 1 + w) % w;
        const xp = (x + 1) % w;

        const tl = heightField[ym + xm];
        const t = heightField[ym + x];
        const tr = heightField[ym + xp];
        const l = heightField[y0 + xm];
        const r = heightField[y0 + xp];
        const bl = heightField[yp + xm];
        const b = heightField[yp + x];
        const br = heightField[yp + xp];

        const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
        const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);
        const nx = -dX * s;
        const ny = dY * s;
        const nz = 1.0;
        const invLen = 1.0 / Math.hypot(nx, ny, nz);

        const p = (y0 + x) * 4;
        dst[p] = Math.max(0, Math.min(255, Math.round((nx * invLen * 0.5 + 0.5) * 255)));
        dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * invLen * 0.5 + 0.5) * 255)));
        dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * invLen * 0.5 + 0.5) * 255)));
        dst[p + 3] = 255;
      }
    }
    octx.putImageData(outImg, 0, 0);
    return toTex(out, { repeat, srgb: false, rx, ry });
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

  const PBR_SURFACE_KEYS = ['cobble', 'ashlar', 'walnut', 'marble', 'plaster', 'tapestry', 'iron'];

  function buildPbrSurfaceCanvases(kind) {
    const sz = 512;
    const hc = makeCanvas(sz, sz);
    const hctx = hc.getContext('2d');
    const rc = makeCanvas(sz, sz);
    const rctx = rc.getContext('2d');

    if (kind === 'cobble') {
      const rng = mulberry32(41017);
      // Deep recessed mortar bed
      hctx.fillStyle = '#141414';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#ebebe8';
      rctx.fillRect(0, 0, sz, sz);

      const rows = 10;
      const cols = 7;
      const rh = sz / rows;
      const cw = sz / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * cw * 0.5;
        for (let k = -1; k <= cols; k++) {
          const sx = k * cw + off + 3.5;
          const sy = r * rh + 3.5;
          const sw = cw - 7;
          const sh = rh - 7;
          const crown = 185 + Math.floor(rng() * 52);
          const rim = Math.max(85, crown - 70);
          const g = hctx.createRadialGradient(sx + sw * 0.48, sy + sh * 0.44, 4, sx + sw * 0.5, sy + sh * 0.5, Math.max(sw, sh) * 0.68);
          g.addColorStop(0, `rgb(${crown},${crown},${crown})`);
          g.addColorStop(0.76, `rgb(${Math.round((crown + rim) * 0.5)},${Math.round((crown + rim) * 0.5)},${Math.round((crown + rim) * 0.5)})`);
          g.addColorStop(1, `rgb(${rim},${rim},${rim})`);
          drawRoundedRectPath(hctx, sx, sy, sw, sh, 8);
          hctx.fillStyle = g;
          hctx.fill();

          const rv = 88 + Math.floor(rng() * 82);
          drawRoundedRectPath(rctx, sx, sy, sw, sh, 8);
          rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rctx.fill();
        }
      }
      // Fine stone mineral pitting & rain-sheen veins
      for (let i = 0; i < 1400; i++) {
        const px = rng() * sz, py = rng() * sz, pr = 1 + rng() * 2.2;
        hctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
        hctx.fillRect(px, py, pr, pr);
      }
      for (let i = 0; i < 5; i++) {
        const px = rng() * sz, py = rng() * sz, pr = 42 + rng() * 64;
        const pg = rctx.createRadialGradient(px, py, 4, px, py, pr);
        pg.addColorStop(0, 'rgba(28,28,28,0.72)');
        pg.addColorStop(1, 'rgba(150,150,150,0)');
        rctx.fillStyle = pg;
        rctx.beginPath(); rctx.arc(px, py, pr, 0, Math.PI * 2); rctx.fill();
      }
      return { heightCanvas: hc, roughCanvas: rc, bumpStrength: 1.15, normalStrength: 2.6 };
    }

    if (kind === 'ashlar') {
      const rng = mulberry32(52029);
      hctx.fillStyle = '#1e1e1e';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#e8e8e8';
      rctx.fillRect(0, 0, sz, sz);

      const rows = 8;
      const cols = 4;
      const rh = sz / rows;
      const cw = sz / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * cw * 0.5;
        for (let k = -1; k <= cols; k++) {
          const sx = k * cw + off + 3;
          const sy = r * rh + 3;
          const sw = cw - 6;
          const sh = rh - 6;
          const base = 172 + Math.floor((rng() - 0.5) * 44);
          hctx.fillStyle = `rgb(${base},${base},${base})`;
          hctx.fillRect(sx, sy, sw, sh);
          // Chamfered carved stone bezel
          hctx.strokeStyle = 'rgba(70,70,70,0.65)';
          hctx.lineWidth = 3;
          hctx.strokeRect(sx + 1.5, sy + 1.5, sw - 3, sh - 3);
          // Subtle horizontal chisel tooling marks
          for (let t = 0; t < 14; t++) {
            const ty = sy + 4 + rng() * (sh - 8);
            const tx = sx + 4 + rng() * (sw - 26);
            hctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)';
            hctx.fillRect(tx, ty, 12 + rng() * 18, 1.6);
          }

          const rv = 152 + Math.floor(rng() * 52);
          rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rctx.fillRect(sx, sy, sw, sh);
        }
      }
      for (let i = 0; i < 1200; i++) {
        hctx.fillStyle = rng() > 0.45 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.07)';
        hctx.fillRect(rng() * sz, rng() * sz, 2 + rng() * 3, 2);
      }
      return { heightCanvas: hc, roughCanvas: rc, bumpStrength: 1.2, normalStrength: 2.3 };
    }

    if (kind === 'walnut') {
      const rng = mulberry32(63031);
      hctx.fillStyle = '#242424';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#d4d4d4';
      rctx.fillRect(0, 0, sz, sz);

      const planks = 8;
      const ph = sz / planks;
      for (let i = 0; i < planks; i++) {
        const y0 = i * ph;
        const baseH = 166 + Math.floor((rng() - 0.5) * 28);
        const baseR = 88 + Math.floor(rng() * 34);
        hctx.fillStyle = `rgb(${baseH},${baseH},${baseH})`;
        hctx.fillRect(0, y0 + 2, sz, ph - 4);
        rctx.fillStyle = `rgb(${baseR},${baseR},${baseR})`;
        rctx.fillRect(0, y0 + 2, sz, ph - 4);

        // Flowing walnut cathedral grain ribbons
        const freq = 0.012 + rng() * 0.014;
        const phase = rng() * Math.PI * 2;
        for (let g = 0; g < 26; g++) {
          const gy = y0 + 4 + (g / 26) * (ph - 8);
          hctx.strokeStyle = g % 3 === 0 ? 'rgba(30,30,30,0.22)' : 'rgba(255,255,255,0.12)';
          hctx.lineWidth = 1.1 + (g % 2) * 0.7;
          hctx.beginPath();
          for (let x = 0; x <= sz; x += 16) {
            const wy = gy + Math.sin(x * freq + phase + g * 0.35) * 3.2;
            if (x === 0) hctx.moveTo(x, wy); else hctx.lineTo(x, wy);
          }
          hctx.stroke();

          if (g % 3 === 0) {
            rctx.strokeStyle = 'rgba(185,185,185,0.28)';
            rctx.lineWidth = 1.4;
            rctx.beginPath();
            for (let x = 0; x <= sz; x += 24) {
              const wy = gy + Math.sin(x * freq + phase + g * 0.35) * 3.2;
              if (x === 0) rctx.moveTo(x, wy); else rctx.lineTo(x, wy);
            }
            rctx.stroke();
          }
        }
        // Staggered plank butt-joint
        const jx = Math.floor(rng() * sz);
        hctx.fillStyle = '#181818';
        hctx.fillRect(jx, y0, 3, ph);
        rctx.fillStyle = '#dcdcdc';
        rctx.fillRect(jx, y0, 3, ph);
      }
      return { heightCanvas: hc, roughCanvas: rc, bumpStrength: 1.05, normalStrength: 1.9 };
    }

    if (kind === 'marble') {
      const rng = mulberry32(74047);
      // Honed snow-porcelain marble slabs with crystalline veins
      hctx.fillStyle = '#d4d4d4';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#323232';
      rctx.fillRect(0, 0, sz, sz);

      // Subtle cloud mineral density variation
      for (let i = 0; i < 22; i++) {
        const cx = rng() * sz, cy = rng() * sz, cr = 50 + rng() * 110;
        const mg = rctx.createRadialGradient(cx, cy, 4, cx, cy, cr);
        mg.addColorStop(0, rng() > 0.5 ? 'rgba(72,72,72,0.35)' : 'rgba(22,22,22,0.35)');
        mg.addColorStop(1, 'rgba(50,50,50,0)');
        rctx.fillStyle = mg;
        rctx.beginPath(); rctx.arc(cx, cy, cr, 0, Math.PI * 2); rctx.fill();
      }

      // Delicate meandering crystalline mineral veins
      for (let v = 0; v < 14; v++) {
        let vx = rng() * sz;
        let vy = rng() * sz;
        let ang = rng() * Math.PI * 2;
        const steps = 42;
        hctx.strokeStyle = 'rgba(135,135,135,0.36)';
        hctx.lineWidth = 1.2 + rng() * 2.2;
        rctx.strokeStyle = 'rgba(138,138,138,0.48)';
        rctx.lineWidth = hctx.lineWidth + 1.0;
        hctx.beginPath(); rctx.beginPath();
        hctx.moveTo(vx, vy); rctx.moveTo(vx, vy);
        for (let s = 0; s < steps; s++) {
          ang += (rng() - 0.5) * 0.65;
          vx += Math.cos(ang) * 14;
          vy += Math.sin(ang) * 14;
          hctx.lineTo(vx, vy);
          rctx.lineTo(vx, vy);
        }
        hctx.stroke();
        rctx.stroke();
      }

      // Hairline polished 2x2 slab joints
      hctx.strokeStyle = '#525252';
      hctx.lineWidth = 3;
      rctx.strokeStyle = '#c4c4c4';
      rctx.lineWidth = 3.5;
      [0, sz * 0.5].forEach((pos) => {
        hctx.beginPath(); hctx.moveTo(pos, 0); hctx.lineTo(pos, sz); hctx.stroke();
        hctx.beginPath(); hctx.moveTo(0, pos); hctx.lineTo(sz, pos); hctx.stroke();
        rctx.beginPath(); rctx.moveTo(pos, 0); rctx.lineTo(pos, sz); rctx.stroke();
        rctx.beginPath(); rctx.moveTo(0, pos); rctx.lineTo(sz, pos); rctx.stroke();
      });
      return { heightCanvas: hc, roughCanvas: rc, bumpStrength: 0.9, normalStrength: 1.35 };
    }

    if (kind === 'plaster') {
      const rng = mulberry32(85051);
      hctx.fillStyle = '#848484';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#c8c8c8';
      rctx.fillRect(0, 0, sz, sz);

      // Sweeping hand-troweled stucco arcs (wrapped across borders for seamless tiling)
      for (let i = 0; i < 68; i++) {
        const cx = rng() * sz;
        const cy = rng() * sz;
        const rad = 36 + rng() * 68;
        const a0 = rng() * Math.PI * 2;
        const a1 = a0 + 0.8 + rng() * 1.4;
        const bright = rng() > 0.5;
        hctx.strokeStyle = bright ? 'rgba(225,225,225,0.18)' : 'rgba(42,42,42,0.16)';
        hctx.lineWidth = 10 + rng() * 18;
        hctx.lineCap = 'round';
        rctx.strokeStyle = bright ? 'rgba(155,155,155,0.22)' : 'rgba(222,222,222,0.22)';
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
      // Fine sand mineral stipple
      for (let i = 0; i < 3200; i++) {
        const px = rng() * sz, py = rng() * sz;
        hctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(20,20,20,0.12)';
        hctx.fillRect(px, py, 2, 2);
      }
      return { heightCanvas: hc, roughCanvas: rc, bumpStrength: 1.0, normalStrength: 1.65 };
    }

    if (kind === 'tapestry') {
      const rng = mulberry32(96061);
      hctx.fillStyle = '#686868';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#dcdcdc';
      rctx.fillRect(0, 0, sz, sz);

      // Fine orthogonal warp & weft linen micro-weave
      for (let y = 0; y < sz; y += 4) {
        hctx.fillStyle = (y % 8 === 0) ? 'rgba(210,210,210,0.18)' : 'rgba(30,30,30,0.16)';
        hctx.fillRect(0, y, sz, 2);
      }
      for (let x = 0; x < sz; x += 4) {
        hctx.fillStyle = (x % 8 === 0) ? 'rgba(210,210,210,0.16)' : 'rgba(30,30,30,0.14)';
        hctx.fillRect(x, 0, 2, sz);
      }

      // Raised silk brocade damask medallions (higher bump, sleeker silk roughness)
      const step = 128;
      for (let gy = 0; gy <= sz; gy += step) {
        for (let gx = 0; gx <= sz; gx += step) {
          const pts = [[gx, gy], [gx + step * 0.5, gy + step * 0.5]];
          for (const [cx, cy] of pts) {
            // Outer diamond lattice
            hctx.strokeStyle = 'rgba(235,235,235,0.58)';
            hctx.lineWidth = 4;
            rctx.strokeStyle = 'rgba(130,130,130,0.65)';
            rctx.lineWidth = 5;
            for (const c2d of [hctx, rctx]) {
              c2d.beginPath();
              c2d.moveTo(cx, cy - 42);
              c2d.quadraticCurveTo(cx + 18, cy - 18, cx + 42, cy);
              c2d.quadraticCurveTo(cx + 18, cy + 18, cx, cy + 42);
              c2d.quadraticCurveTo(cx - 18, cy + 18, cx - 42, cy);
              c2d.quadraticCurveTo(cx - 18, cy - 18, cx, cy - 42);
              c2d.closePath();
              c2d.stroke();
            }
            // Inner raised quatrefoil medallion
            hctx.fillStyle = 'rgba(245,245,245,0.62)';
            rctx.fillStyle = 'rgba(122,122,122,0.7)';
            for (let p = 0; p < 4; p++) {
              const a = (p / 4) * Math.PI * 2;
              const px = cx + Math.cos(a) * 14;
              const py = cy + Math.sin(a) * 14;
              hctx.beginPath(); hctx.ellipse(px, py, 10, 6, a, 0, Math.PI * 2); hctx.fill();
              rctx.beginPath(); rctx.ellipse(px, py, 10, 6, a, 0, Math.PI * 2); rctx.fill();
            }
          }
        }
      }
      // Subtle thread irregularity
      for (let i = 0; i < 800; i++) {
        hctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
        hctx.fillRect(rng() * sz, rng() * sz, 6, 1.5);
      }
      return { heightCanvas: hc, roughCanvas: rc, bumpStrength: 1.25, normalStrength: 2.1 };
    }

    // Default / 'iron': Brushed & Hand-Forged Wrought Iron
    const rng = mulberry32(107071);
    hctx.fillStyle = '#929292';
    hctx.fillRect(0, 0, sz, sz);
    rctx.fillStyle = '#686868';
    rctx.fillRect(0, 0, sz, sz);

    // Directional fine brushed wire-drawn streaks
    for (let y = 0; y < sz; y += 2) {
      const bright = rng() > 0.48;
      hctx.fillStyle = bright ? `rgba(235,235,235,${0.06 + rng() * 0.14})` : `rgba(25,25,25,${0.06 + rng() * 0.14})`;
      hctx.fillRect(0, y, sz, 1.4);
      rctx.fillStyle = bright ? `rgba(70,70,70,${0.12 + rng() * 0.2})` : `rgba(175,175,175,${0.1 + rng() * 0.18})`;
      rctx.fillRect(0, y, sz, 1.6);
    }
    // Hand-forged shallow hammer planishing dimples + dark oxide pits
    for (let i = 0; i < 95; i++) {
      const dx = rng() * sz, dy = rng() * sz, dr = 10 + rng() * 20;
      const dg = hctx.createRadialGradient(dx, dy, 1, dx, dy, dr);
      dg.addColorStop(0, 'rgba(38,38,38,0.42)');
      dg.addColorStop(0.75, 'rgba(130,130,130,0.12)');
      dg.addColorStop(1, 'rgba(215,215,215,0)');
      hctx.fillStyle = dg;
      hctx.beginPath(); hctx.arc(dx, dy, dr, 0, Math.PI * 2); hctx.fill();

      const rg = rctx.createRadialGradient(dx, dy, 1, dx, dy, dr);
      rg.addColorStop(0, 'rgba(198,198,198,0.48)');
      rg.addColorStop(1, 'rgba(100,100,100,0)');
      rctx.fillStyle = rg;
      rctx.beginPath(); rctx.arc(dx, dy, dr, 0, Math.PI * 2); rctx.fill();
    }
    return { heightCanvas: hc, roughCanvas: rc, bumpStrength: 1.15, normalStrength: 2.0 };
  }

  const pbrEntryCache = Object.create(null);

  function ensurePbrEntry(kind) {
    const key = PBR_SURFACE_KEYS.includes(kind) ? kind : 'ashlar';
    if (!pbrEntryCache[key]) {
      const { heightCanvas, roughCanvas, bumpStrength, normalStrength } = buildPbrSurfaceCanvases(key);
      pbrEntryCache[key] = {
        bump: createBumpFromCanvas(heightCanvas, bumpStrength),
        roughness: toTex(roughCanvas, { repeat: true, srgb: false }),
        normal: null,
        _heightCanvas: heightCanvas,
        _normalStrength: normalStrength,
      };
    }
    return pbrEntryCache[key];
  }

  function ensurePbrNormal(kind) {
    const entry = ensurePbrEntry(kind);
    if (!entry.normal) {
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

  function pbrMaps(kind = 'ashlar') {
    const entry = ensurePbrEntry(kind);
    return {
      bumpMap: entry.bump,
      normalMap: ensurePbrNormal(kind),
      roughnessMap: entry.roughness,
    };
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
    wildflowerTuft,
    windowPanes,
    portraitCanvas,
    glowDisc,
    slateRoof,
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
