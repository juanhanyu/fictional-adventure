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

  function toTex(canvas, { repeat = true, srgb = true, rx = 1, ry = 1 } = {}) {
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
    dispose() {
      for (const t of created) {
        try { t.dispose(); } catch (_) {}
      }
      created.length = 0;
    },
  };
}
