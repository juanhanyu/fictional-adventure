/**
 * cafeteria.js
 * 《转生千金～到了异世界就要悠闲地生活》 · 阿斯拉魔法大学核心场景 #5
 * 阿斯拉 · 学院长厅食堂 · 布丁圣地与巴依异国香料锅
 *
 * 严格遵循五阶段只增不减打磨工艺：
 *   【阶段 1：精制】 -> 【阶段 2：再精细化】 -> 【阶段 3：高质量化】 -> 【阶段 4：创意化】 -> 【阶段 5：检查】
 */

export const SCENE_META = {
  id: 'cafeteria',
  isInterior: true,
  defaultTime: 'dusk',
  defaultWeather: 'clear',
  leafType: 'ember',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.6, maxZ: 2.8 },
  camera: { height: 5.0, dist: 15.2, fov: 36, lookY: 2.3, minX: -14, maxX: 14 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['布丁圣地·黄金焦糖布丁塔', '第一锅巴依异国咖喱·香料热雾'],
};

export function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_cafeteria';

  // 安全工具：克隆共享纹理并定制 repeat，严禁篡改 worldTex 全局缓存
  function cloneTexRepeat(orig, rx, ry) {
    if (!orig) return null;
    const t = orig.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    tracker.tex(t);
    return t;
  }

  // 安全工具：创建 CanvasTexture 并统一配置 sRGB 与 tracker 追踪
  function makeCanvasTexture(w, h, drawFn, { repeat = false } = {}) {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c2d = canvas.getContext('2d');
    if (c2d && typeof drawFn === 'function') {
      drawFn(c2d, w, h);
    }
    const tex = new THREE.CanvasTexture(canvas);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if ('SRGBColorSpace' in THREE) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    tracker.tex(tex);
    return tex;
  }

  // 安全可选链挂接 PBR 法线/粗糙度/凹凸通道（绝不篡改 worldTex 缓存，零 NaN）
  function buildPbrChannels(kind, rx = 1, ry = 1, { normalScale = 0.65, bumpScale = 0.024 } = {}) {
    const out = {};
    const nSrc = worldTex?.normals?.[kind];
    const bSrc = worldTex?.bumps?.[kind];
    const rSrc = worldTex?.roughness?.[kind];
    if (nSrc) {
      const nt = cloneTexRepeat(nSrc, rx, ry);
      if (nt) {
        out.normalMap = nt;
        out.normalScale = new THREE.Vector2(normalScale, normalScale);
      }
    } else if (bSrc) {
      const bt = cloneTexRepeat(bSrc, rx, ry);
      if (bt) {
        out.bumpMap = bt;
        out.bumpScale = bumpScale;
      }
    }
    if (rSrc) {
      const rt = cloneTexRepeat(rSrc, rx, ry);
      if (rt) out.roughnessMap = rt;
    }
    return out;
  }

  // 共享复用几何体与基础材质池（全套安全可选链 PBR 通道，兼顾极致细节与高帧率）
  const warmWoodTex = cloneTexRepeat(worldTex?.woodPlanks?.('warm')?.map, 14, 6);
  const darkWoodTex = cloneTexRepeat(worldTex?.woodPlanks?.('dark')?.map, 4, 2);
  const warmStoneWalkTex = cloneTexRepeat(worldTex?.stoneWall?.('warm'), 16, 2.2);
  const backStoneWallTex = cloneTexRepeat(worldTex?.stoneWall?.('warm'), 10, 3.6);
  const porcelainWallTex = cloneTexRepeat(worldTex?.stoneWall?.('porcelain'), 6, 3.0);
  const royalCarpetTex = cloneTexRepeat(worldTex?.royalCarpet?.('#7f1d28', '#f0c975'), 1.5, 2.5);
  const hearthCarpetTex = cloneTexRepeat(worldTex?.royalCarpet?.('#8c232c', '#f5d07a'), 2.0, 1.4);

  // 食堂地面 3 通道无缝 PBR 基础辅助（周期噪声 + Sobel 法线烘焙，零外部依赖，全量 tracker 追踪）
  function buildFloorPbrUtils() {
    const clampVal = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const lerp = (a, b, t) => a + (b - a) * t;
    const smoothstep = (e0, e1, x) => {
      const t = clamp01((x - e0) / (e1 - e0));
      return t * t * (3 - 2 * t);
    };
    const hash2i = (ix, iy, seed) => {
      let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const makePeriodicGrid = (px, py, seed) => {
      const stride = px + 1;
      const tbl = new Float32Array(stride * (py + 1));
      for (let y = 0; y < py; y++) {
        const off = y * stride;
        for (let x = 0; x < px; x++) tbl[off + x] = hash2i(x, y, seed);
        tbl[off + px] = tbl[off];
      }
      const last = py * stride;
      for (let x = 0; x <= px; x++) tbl[last + x] = tbl[x];
      const mx = px - 1;
      const my = py - 1;
      return (u, v) => {
        const x = u * px;
        const y = v * py;
        const x0 = Math.floor(x);
        const y0 = Math.floor(y);
        const fx = x - x0;
        const fy = y - y0;
        const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
        const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
        const ix0 = x0 & mx;
        const iy0 = y0 & my;
        const idx = iy0 * stride + ix0;
        const n00 = tbl[idx];
        const n01 = tbl[idx + stride];
        const nx0 = n00 + (tbl[idx + 1] - n00) * sx;
        const nx1 = n01 + (tbl[idx + stride + 1] - n01) * sx;
        return nx0 + (nx1 - nx0) * sy;
      };
    };
    const bakeSobelNormal = (height, sz, strength, nDst) => {
      const nScale = strength * 0.25;
      for (let y = 0; y < sz; y++) {
        const ym = y === 0 ? sz - 1 : y - 1;
        const yp = y === sz - 1 ? 0 : y + 1;
        const rM = ym * sz;
        const rC = y * sz;
        const rP = yp * sz;
        for (let x = 0; x < sz; x++) {
          const xm = x === 0 ? sz - 1 : x - 1;
          const xp = x === sz - 1 ? 0 : x + 1;
          const gx =
            (height[rM + xp] + 2 * height[rC + xp] + height[rP + xp]) -
            (height[rM + xm] + 2 * height[rC + xm] + height[rP + xm]);
          const gy =
            (height[rP + xm] + 2 * height[rP + x] + height[rP + xp]) -
            (height[rM + xm] + 2 * height[rM + x] + height[rM + xp]);
          let nx = -gx * nScale;
          let ny = gy * nScale;
          let nz = 1.0;
          const invL = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
          nx *= invL;
          ny *= invL;
          nz *= invL;
          const p = (rC + x) << 2;
          nDst[p] = clampVal((nx * 127.5 + 127.5 + 0.5) | 0, 0, 255);
          nDst[p + 1] = clampVal((ny * 127.5 + 127.5 + 0.5) | 0, 0, 255);
          nDst[p + 2] = clampVal((nz * 127.5 + 127.5 + 0.5) | 0, 0, 255);
          nDst[p + 3] = 255;
        }
      }
    };
    const packRepeatTex = (canvas, rx, ry, isSrgb) => {
      const t = new THREE.CanvasTexture(canvas);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      if (isSrgb && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      else if (!isSrgb && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      tracker.tex(t);
      return t;
    };
    return { clampVal, clamp01, lerp, smoothstep, hash2i, makePeriodicGrid, bakeSobelNormal, packRepeatTex };
  }

  // (A) 食堂两侧暖蜂蜜橡木宽地板 3 通道像素对齐 PBR（10 行交错宽板，单板 ±8% 明暗差 + 温润木缝槽法线 + 丝缎木蜡粗糙度）
  function buildCafeteriaOakFloorPbr(rx = 13, ry = 4.5) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 512;
    const mapC = document.createElement('canvas');
    const roughC = document.createElement('canvas');
    const normC = document.createElement('canvas');
    mapC.width = roughC.width = normC.width = sz;
    mapC.height = roughC.height = normC.height = sz;
    const mapCtx = mapC.getContext('2d');
    const roughCtx = roughC.getContext('2d');
    const normCtx = normC.getContext('2d');
    if (!mapCtx || !roughCtx || !normCtx) return null;

    const { clampVal, clamp01, lerp, smoothstep, hash2i, makePeriodicGrid, bakeSobelNormal, packRepeatTex } = buildFloorPbrUtils();
    const fiberA = makePeriodicGrid(4, 32, 51203);
    const fiberB = makePeriodicGrid(8, 64, 51307);
    const poreN = makePeriodicGrid(16, 128, 51419);
    const waxN = makePeriodicGrid(4, 8, 51521);

    const rows = 10;
    const rowMeta = new Array(rows);
    for (let r = 0; r < rows; r++) {
      const j0 = (r * 0.41 + 0.08 + hash2i(r, 2, 51101) * 0.14) % 1.0;
      const j1 = (j0 + 0.45 + hash2i(r, 5, 51109) * 0.12) % 1.0;
      const segs = [0, 1].map((s) => {
        const id = r * 2 + s;
        return {
          tone: (hash2i(id, 1, 51131) - 0.5) * 30.0,       // ±8% 单板明暗层次
          warm: (hash2i(id, 2, 51151) - 0.5) * 14.0,       // 蜂蜜橡木 ↔ 暖琥珀微差
          freq: 1.4 + hash2i(id, 3, 51169) * 2.0,
          phase: hash2i(id, 4, 51193) * Math.PI * 2.0,
          elev: (hash2i(id, 5, 51199) - 0.5) * 0.036,
          roughBias: (hash2i(id, 6, 51217) - 0.5) * 0.08,
        };
      });
      rowMeta[r] = { j0, j1, segs };
    }

    const mapImg = mapCtx.createImageData(sz, sz);
    const roughImg = roughCtx.createImageData(sz, sz);
    const normImg = normCtx.createImageData(sz, sz);
    const mapDst = mapImg.data;
    const roughDst = roughImg.data;
    const height = new Float32Array(sz * sz);

    const baseR = 196;
    const baseG = 151;
    const baseB = 103;
    const invSz = 1 / sz;

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowOff = y * sz;
      const pFloat = v * rows;
      const rIdx = Math.floor(pFloat) % rows;
      const lv = pFloat - Math.floor(pFloat);
      const rm = rowMeta[rIdx];

      const edgeY = Math.min(lv, 1.0 - lv);
      const seamY = smoothstep(0.015, 0.064, edgeY);
      const topBev = smoothstep(0.018, 0.052, lv) * (1.0 - smoothstep(0.052, 0.120, lv));
      const botBev = smoothstep(0.018, 0.052, 1.0 - lv) * (1.0 - smoothstep(0.052, 0.128, 1.0 - lv));
      const aoY = 0.82 + 0.18 * smoothstep(0.014, 0.135, edgeY);
      const wearY = smoothstep(0.08, 0.34, edgeY);
      const jLo = Math.min(rm.j0, rm.j1);
      const jHi = Math.max(rm.j0, rm.j1);

      for (let x = 0; x < sz; x++) {
        const u = x * invSz;
        const segIdx = (u >= jLo && u < jHi) ? 1 : 0;
        const seg = rm.segs[segIdx];

        let d0 = Math.abs(u - rm.j0);
        if (d0 > 0.5) d0 = 1.0 - d0;
        let d1 = Math.abs(u - rm.j1);
        if (d1 > 0.5) d1 = 1.0 - d1;
        const djU = d0 < d1 ? d0 : d1;

        const seamX = smoothstep(0.0022, 0.0076, djU);
        const aoX = 0.84 + 0.16 * smoothstep(0.002, 0.020, djU);
        const plankMask = seamY * seamX;
        const bevelCurve = Math.sqrt(plankMask);

        const fNoise = fiberA(u, v + rIdx * 0.17) * 0.68 + fiberB(u, v + segIdx * 0.29) * 0.32;
        const pore = poreN(u, v);
        const wax = waxN(u + segIdx * 0.23, v);

        const cathedral = Math.sin(u * seg.freq * Math.PI * 2.0 + seg.phase) * 0.42;
        const ringVal = Math.sin(lv * 18.0 + cathedral * 3.1 + (fNoise - 0.5) * 4.4);
        const ringBand = smoothstep(-0.34, 0.74, ringVal);
        const fineStreak = smoothstep(0.30, 0.76, pore);
        const darkPore = pore < 0.18 ? (0.18 - pore) * 3.4 : 0;

        const faceH =
          0.74 +
          seg.elev +
          (ringBand - 0.5) * 0.062 +
          (fineStreak - 0.5) * 0.038 -
          darkPore * 0.044;
        const grooveH = 0.18 + (pore - 0.5) * 0.03;
        height[rowOff + x] = clamp01(lerp(grooveH, faceH, bevelCurve));

        // 陈年橡木/胡桃木粗糙度对比：板面 0.48–0.62 温润哑缎零塑料高光，木缝细槽哑光 0.86–0.92
        let rough =
          0.55 +
          seg.roughBias * 0.72 -
          wearY * 0.04 +
          (1.0 - ringBand) * 0.06 +
          darkPore * 0.09 +
          (wax - 0.5) * 0.06 +
          (1.0 - aoY) * 0.06;
        rough = clampVal(rough, 0.48, 0.62);
        const grooveRough = clampVal(0.89 + (pore - 0.5) * 0.04, 0.86, 0.92);
        rough = lerp(grooveRough, rough, plankMask);
        const rb = (clamp01(rough) * 255 + 0.5) | 0;
        const p = (rowOff + x) << 2;
        roughDst[p] = rb;
        roughDst[p + 1] = rb;
        roughDst[p + 2] = rb;
        roughDst[p + 3] = 255;

        const grainMod = (ringBand - 0.5) * 21 + (fineStreak - 0.5) * 8.5 - darkPore * 22 + (wax - 0.5) * 11;
        let r = baseR + seg.tone + seg.warm * 0.65 + grainMod * 1.02;
        let g = baseG + seg.tone * 0.82 + seg.warm * 0.25 + grainMod * 0.80;
        let b = baseB + seg.tone * 0.62 - seg.warm * 0.25 + grainMod * 0.58;

        r += topBev * 16 - botBev * 15;
        g += topBev * 13 - botBev * 12;
        b += topBev * 9 - botBev * 9;

        const aoShade = aoX * aoY;
        r *= aoShade;
        g *= aoShade;
        b *= aoShade;

        // 温润深棕木缝（柔和清晰不死黑）
        r = lerp(baseR * 0.34, r, plankMask);
        g = lerp(baseG * 0.30, g, plankMask);
        b = lerp(baseB * 0.27, b, plankMask);

        mapDst[p] = clampVal(r, 0, 255) | 0;
        mapDst[p + 1] = clampVal(g, 0, 255) | 0;
        mapDst[p + 2] = clampVal(b, 0, 255) | 0;
        mapDst[p + 3] = 255;
      }
    }

    bakeSobelNormal(height, sz, 3.4, normImg.data);
    mapCtx.putImageData(mapImg, 0, 0);
    roughCtx.putImageData(roughImg, 0, 0);
    normCtx.putImageData(normImg, 0, 0);

    return {
      map: packRepeatTex(mapC, rx, ry, true),
      normalMap: packRepeatTex(normC, rx, ry, false),
      roughnessMap: packRepeatTex(roughC, rx, ry, false),
    };
  }

  // (B) 食堂中央石灰岩石板砖过道 3 通道像素对齐 PBR（5×5 错缝石砖，单砖 ±9% 明暗差 + 深色砖缝 AO/法线凹槽 + 0.92–0.96 哑光砖缝对比丝缎微磨润石面）
  function buildCafeteriaFlagstonePbr(rx = 14, ry = 1.07) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 512;
    const mapC = document.createElement('canvas');
    const roughC = document.createElement('canvas');
    const normC = document.createElement('canvas');
    mapC.width = roughC.width = normC.width = sz;
    mapC.height = roughC.height = normC.height = sz;
    const mapCtx = mapC.getContext('2d');
    const roughCtx = roughC.getContext('2d');
    const normCtx = normC.getContext('2d');
    if (!mapCtx || !roughCtx || !normCtx) return null;

    const { clampVal, clamp01, lerp, smoothstep, hash2i, makePeriodicGrid, bakeSobelNormal, packRepeatTex } = buildFloorPbrUtils();
    const macroA = makePeriodicGrid(8, 8, 61211);
    const macroB = makePeriodicGrid(16, 16, 61331);
    const gritA = makePeriodicGrid(32, 32, 61409);
    const gritB = makePeriodicGrid(64, 64, 61511);
    const chiselN = makePeriodicGrid(32, 8, 61603);
    const chipN = makePeriodicGrid(32, 32, 61703);

    // 5 行错缝古学院石灰岩石板砖（每行 5 块微调宽度错落石砖，总计 25 块独立明暗/冷暖石砖）
    const rows = 5;
    const cols = 5;
    const rowOffsets = [0.0, 0.52, 0.18, 0.68, 0.34];
    const stoneMeta = new Array(rows * cols);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const id = r * cols + c;
        stoneMeta[id] = {
          tone: (hash2i(c, r, 61001) - 0.5) * 38.0,       // ±9.5% 单砖随机明暗微差
          warm: (hash2i(c, r, 61027) - 0.5) * 18.0,       // 暖燕麦石 ↔ 浅暖灰 ↔ 微青灰岩错落
          elev: (hash2i(c, r, 61043) - 0.5) * 0.062,      // 单砖手工铺贴高低微差
          tiltX: (hash2i(c, r, 61057) - 0.5) * 0.032,
          tiltY: (hash2i(c, r, 61079) - 0.5) * 0.032,
          roughBias: (hash2i(c, r, 61091) - 0.5) * 0.095, // 单砖踩磨润度个体差异
          offU: hash2i(c, r, 61121),
          offV: hash2i(c, r, 61141),
          hasCrack: hash2i(c, r, 61153) > 0.72,
          crackU: 0.25 + hash2i(c, r, 61169) * 0.50,
          crackTilt: (hash2i(c, r, 61181) - 0.5) * 0.7,
        };
      }
    }

    const mapImg = mapCtx.createImageData(sz, sz);
    const roughImg = roughCtx.createImageData(sz, sz);
    const normImg = normCtx.createImageData(sz, sz);
    const mapDst = mapImg.data;
    const roughDst = roughImg.data;
    const height = new Float32Array(sz * sz);

    const baseR = 192;
    const baseG = 180;
    const baseB = 164;
    const mortarR = 84;
    const mortarG = 75;
    const mortarB = 65;
    const invSz = 1 / sz;

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowOff = y * sz;
      const fy = v * rows;
      const rIdx = Math.floor(fy) % rows;
      const lv = fy - Math.floor(fy);
      const rShift = rowOffsets[rIdx];

      for (let x = 0; x < sz; x++) {
        const u = x * invSz;
        const uShifted = (u + rShift) % 1.0;
        const fx = uShifted * cols;
        const cIdx = Math.floor(fx) % cols;
        const lu = fx - Math.floor(fx);
        const sm = stoneMeta[rIdx * cols + cIdx];

        // 略微圆角化的手工切凿石砖边界（含微崩边扰动）
        const distL = lu;
        const distR = 1.0 - lu;
        const distT = lv;
        const distB = 1.0 - lv;
        const distX = distL < distR ? distL : distR;
        const distY = distT < distB ? distT : distB;

        const cornerR = 0.085;
        const cx = cornerR - distX;
        const cy = cornerR - distY;
        const edgeDist =
          cx > 0 && cy > 0
            ? cornerR - Math.sqrt(cx * cx + cy * cy)
            : (distX < distY ? distX : distY);

        const chip = (chipN(u, v) - 0.5) * 0.011;
        const groutHalf = 0.025 + chip;
        const bevelW = 0.032;
        const slabMask = smoothstep(groutHalf, groutHalf + bevelW, edgeDist);
        const bevelCurve = Math.sqrt(slabMask);

        // 深色砖缝柔和接触 AO（压深 23%）+ 手工石砖圆润倒角受光/阴影棱
        const aoEdge = smoothstep(groutHalf * 0.55, groutHalf + 0.072, edgeDist);
        const seamAO = 0.77 + 0.23 * aoEdge;
        const ex = smoothstep(groutHalf, groutHalf + bevelW, distX);
        const ey = smoothstep(groutHalf, groutHalf + bevelW, distY);
        const topBev = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.3, distT)) * ex;
        const leftBev = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.3, distL)) * ey;
        const botBev = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.3, distB)) * ex;
        const rightBev = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.3, distR)) * ey;
        const bevHi = clamp01((topBev + leftBev) * 0.72) * slabMask;
        const bevLo = clamp01((botBev + rightBev) * 0.72) * slabMask;

        // 独立石砖天然沉积石纹、微风化孔隙、手工凿痕与高频岩石砂砾
        const su = (u + sm.offU) % 1.0;
        const sv = (v + sm.offV) % 1.0;
        const macro = macroA(su, sv) * 0.64 + macroB(u, v) * 0.36;
        const grit = gritA(u, v) * 0.55 + gritB(u, v) * 0.45;
        const chisel = (chiselN(su, sv) - 0.5) * 0.038;
        const speck = hash2i(x, y, 61909);
        const microPit = grit < 0.24 ? (0.24 - grit) * 2.9 : 0;

        let crackMask = 0;
        if (sm.hasCrack && slabMask > 0.25) {
          const cWarp = (macroB(su, sv) - 0.5) * 0.14;
          const cDist = Math.abs((lu - sm.crackU) + (lv - 0.5) * sm.crackTilt + cWarp);
          crackMask =
            (1.0 - smoothstep(0.004, 0.015, cDist)) *
            smoothstep(0.14, 0.38, lv) *
            (1.0 - smoothstep(0.68, 0.90, lv));
        }

        // 高度场：深凹石砖缝槽 + 单砖高低/微倾角 + 石面天然微起伏/微孔/微裂
        const tiltOff = (lu - 0.5) * sm.tiltX + (lv - 0.5) * sm.tiltY;
        const faceH =
          0.77 +
          sm.elev +
          tiltOff +
          (macro - 0.5) * 0.072 +
          (grit - 0.5) * 0.048 +
          chisel -
          microPit * 0.095 -
          crackMask * 0.075;
        const mortarH = 0.15 + grit * 0.06;
        height[rowOff + x] = clamp01(lerp(mortarH, faceH, bevelCurve));

        // 颗粒粗糙度对比：
        //   石砖缝砂浆：0.88–0.94（深缝哑光）
        //   砖心微哑精磨石面：0.38–0.52（matte-honed 石材对比木地板，零塑料高光！）
        const centerWear = smoothstep(0.06, 0.30, edgeDist);
        let rough =
          0.46 +
          sm.roughBias * 0.65 -
          centerWear * 0.055 +
          (1.0 - macro) * 0.045 +
          (grit - 0.5) * 0.06 +
          microPit * 0.08 +
          crackMask * 0.06 +
          (1.0 - aoEdge) * 0.05 +
          (speck - 0.5) * 0.024;
        rough = clampVal(rough, 0.38, 0.52);
        const groutRough = clampVal(0.91 + (speck - 0.5) * 0.04, 0.88, 0.94);
        rough = lerp(groutRough, rough, slabMask);
        const rb = (clamp01(rough) * 255 + 0.5) | 0;
        const p = (rowOff + x) << 2;
        roughDst[p] = rb;
        roughDst[p + 1] = rb;
        roughDst[p + 2] = rb;
        roughDst[p + 3] = 255;

        // 漫反射：古学院暖灰燕麦石板砖 + 单砖 ±9.5% 随机明暗冷暖 + 砖缝深色 AO
        const texVar =
          (macro - 0.5) * 18 +
          (grit - 0.5) * 13 +
          chisel * 86 -
          microPit * 20 +
          (speck - 0.5) * 8;
        let sr = baseR + sm.tone + sm.warm * 0.62 + texVar;
        let sg = baseG + sm.tone + sm.warm * 0.24 + texVar;
        let sb = baseB + sm.tone - sm.warm * 0.36 + texVar;

        sr += bevHi * 15 - bevLo * 15 - crackMask * 19;
        sg += bevHi * 14 - bevLo * 14 - crackMask * 18;
        sb += bevHi * 13 - bevLo * 13 - crackMask * 16;

        sr *= seamAO;
        sg *= seamAO;
        sb *= seamAO;

        const mr = mortarR + (grit - 0.5) * 14 + (speck - 0.5) * 8;
        const mg = mortarG + (grit - 0.5) * 14 + (speck - 0.5) * 8;
        const mb = mortarB + (grit - 0.5) * 13 + (speck - 0.5) * 8;

        mapDst[p] = clampVal(lerp(mr, sr, slabMask), 0, 255) | 0;
        mapDst[p + 1] = clampVal(lerp(mg, sg, slabMask), 0, 255) | 0;
        mapDst[p + 2] = clampVal(lerp(mb, sb, slabMask), 0, 255) | 0;
        mapDst[p + 3] = 255;
      }
    }

    bakeSobelNormal(height, sz, 4.2, normImg.data);
    mapCtx.putImageData(mapImg, 0, 0);
    roughCtx.putImageData(roughImg, 0, 0);
    normCtx.putImageData(normImg, 0, 0);

    return {
      map: packRepeatTex(mapC, rx, ry, true),
      normalMap: packRepeatTex(normC, rx, ry, false),
      roughnessMap: packRepeatTex(roughC, rx, ry, false),
    };
  }

  const cafeteriaOakFloorPbr = buildCafeteriaOakFloorPbr(13, 4.5);
  const cafeteriaFlagstonePbr = buildCafeteriaFlagstonePbr(14, 1.07);

  // 暖香槟手锻锤纹铜三通道纹理（色彩 + 锤击凹坑凹凸 + 粗糙度变化，消除光滑塑料金属感）
  const forgedCopperTex = makeCanvasTexture(256, 256, (c, w, h) => {
    const grad = c.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#b98258');
    grad.addColorStop(0.42, '#d8a678');
    grad.addColorStop(0.74, '#cc9566');
    grad.addColorStop(1.0, '#a87148');
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      const cx = (i * 53 + (i % 7) * 11) % w;
      const cy = (i * 89 + (i % 5) * 13) % h;
      const r = 6 + (i % 9);
      const rg = c.createRadialGradient(cx, cy, 1, cx, cy, r);
      rg.addColorStop(0, i % 2 === 0 ? 'rgba(255, 232, 200, 0.16)' : 'rgba(98, 56, 28, 0.14)');
      rg.addColorStop(0.72, 'rgba(130, 78, 42, 0.06)');
      rg.addColorStop(1, 'rgba(204, 149, 102, 0)');
      c.fillStyle = rg;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fill();
    }
  }, { repeat: true });
  if (forgedCopperTex) forgedCopperTex.repeat.set(3, 2);

  const forgedCopperBumpTex = makeCanvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#808080';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 280; i++) {
      const cx = (i * 53 + (i % 7) * 11) % w;
      const cy = (i * 89 + (i % 5) * 13) % h;
      const r = 6 + (i % 9);
      const rg = c.createRadialGradient(cx, cy, 0.8, cx, cy, r);
      rg.addColorStop(0.0, 'rgba(54, 54, 54, 0.72)');
      rg.addColorStop(0.68, 'rgba(138, 138, 138, 0.45)');
      rg.addColorStop(0.90, 'rgba(196, 196, 196, 0.55)');
      rg.addColorStop(1.0, 'rgba(128, 128, 128, 0)');
      c.fillStyle = rg;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fill();
    }
  }, { repeat: true });
  if (forgedCopperBumpTex) {
    if ('NoColorSpace' in THREE) forgedCopperBumpTex.colorSpace = THREE.NoColorSpace;
    forgedCopperBumpTex.repeat.set(3, 2);
  }

  const forgedCopperRoughTex = makeCanvasTexture(256, 256, (c, w, h) => {
    // 亮锤面微光 (~0.30) × 凹缘铜锈微哑 (~0.56)，自然金属锤纹粗糙度打散
    c.fillStyle = '#6c6c6c';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 280; i++) {
      const cx = (i * 53 + (i % 7) * 11) % w;
      const cy = (i * 89 + (i % 5) * 13) % h;
      const r = 6 + (i % 9);
      const rg = c.createRadialGradient(cx, cy, 1.0, cx, cy, r);
      rg.addColorStop(0.0, 'rgba(72, 72, 72, 0.78)');
      rg.addColorStop(0.62, 'rgba(116, 116, 116, 0.42)');
      rg.addColorStop(0.92, 'rgba(154, 154, 154, 0.58)');
      rg.addColorStop(1.0, 'rgba(108, 108, 108, 0)');
      c.fillStyle = rg;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fill();
    }
  }, { repeat: true });
  if (forgedCopperRoughTex) {
    if ('NoColorSpace' in THREE) forgedCopperRoughTex.colorSpace = THREE.NoColorSpace;
    forgedCopperRoughTex.repeat.set(3, 2);
  }

  // 直接绑定 worldTex 卡拉拉大理石 PBR 套件（支持异步 WebP 实时热升级，绝不 clone 断链）
  const carraraPorcelainTex = typeof worldTex?.carvedMarble === 'function' ? worldTex.carvedMarble('porcelain') : null;
  const carraraWarmTex = typeof worldTex?.carvedMarble === 'function' ? worldTex.carvedMarble('warm') : null;
  const carraraNormTex = carraraPorcelainTex?.userData?.normalMap || worldTex?.normals?.marble || null;
  const carraraRoughTex = carraraPorcelainTex?.userData?.roughnessMap || worldTex?.roughness?.marble || null;

  const oakFloorMat = tracker.mat(new THREE.MeshStandardMaterial(cafeteriaOakFloorPbr
    ? {
        map: cafeteriaOakFloorPbr.map,
        normalMap: cafeteriaOakFloorPbr.normalMap,
        normalScale: new THREE.Vector2(0.56, 0.56),
        roughnessMap: cafeteriaOakFloorPbr.roughnessMap,
        color: 0xf0e0c9,
        roughness: 1.0,
        metalness: 0.03,
        envMapIntensity: 0.44,
      }
    : {
        ...(warmWoodTex ? { map: warmWoodTex } : {}),
        ...buildPbrChannels('walnut', 13, 4.5, { normalScale: 0.52 }),
        color: 0xf0e0c9,
        roughness: 0.56,
        metalness: 0.03,
        envMapIntensity: 0.44,
      }));
  // 中央石灰岩石板砖过道（等比 14×1.07 铺装，matte-honed 0.38–0.52 精磨石面对比深缝哑光与温润木地板）
  const stoneWalkMat = tracker.mat(new THREE.MeshStandardMaterial(cafeteriaFlagstonePbr
    ? {
        map: cafeteriaFlagstonePbr.map,
        normalMap: cafeteriaFlagstonePbr.normalMap,
        normalScale: new THREE.Vector2(0.78, 0.78),
        roughnessMap: cafeteriaFlagstonePbr.roughnessMap,
        color: 0xe6ddd0,
        roughness: 1.0,
        metalness: 0.03,
        envMapIntensity: 0.44,
      }
    : {
        ...(warmStoneWalkTex ? { map: warmStoneWalkTex } : {}),
        ...buildPbrChannels('ashlar', 14, 1.07, { normalScale: 0.74 }),
        color: 0xdcd0be,
        roughness: 0.46,
        metalness: 0.03,
        envMapIntensity: 0.44,
      }));
  // 门前石阶专用石灰岩材质（保持小尺度台阶比例协调且无塑料高光）
  const stoneStepTex = cloneTexRepeat(worldTex?.stoneWall?.('warm'), 2.6, 0.6);
  const stoneStepMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(stoneStepTex ? { map: stoneStepTex } : {}),
    ...buildPbrChannels('ashlar', 2.6, 0.6, { normalScale: 0.68 }),
    color: 0xdcd0be,
    roughness: 0.96,
    metalness: 0.03,
    envMapIntensity: 0.76,
  }));
  const wallStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(backStoneWallTex ? { map: backStoneWallTex } : {}),
    ...buildPbrChannels('ashlar', 10, 3.6, { normalScale: 0.58 }),
    color: 0xe9ddcc,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(porcelainWallTex ? { map: porcelainWallTex } : {}),
    ...buildPbrChannels('ashlar', 4, 3, { normalScale: 0.48 }),
    color: 0xeeeef3,
    roughness: 0.62,
    metalness: 0.03,
  }));
  // 雪瓷哥特簇柱专用卡拉拉大理石材质（含顶点腔隙 AO + 哑光石质粗糙度 0.62，彻底消除塑料棉花糖反光！）
  const pilasterMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carraraPorcelainTex ? { map: carraraPorcelainTex } : (porcelainWallTex ? { map: porcelainWallTex } : {})),
    ...(carraraNormTex ? { normalMap: carraraNormTex, normalScale: new THREE.Vector2(0.52, 0.52) } : {}),
    ...(carraraRoughTex ? { roughnessMap: carraraRoughTex } : {}),
    color: 0xf1f3f7,
    roughness: 0.62,
    metalness: 0.03,
    vertexColors: true,
  }));
  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...buildPbrChannels('walnut', 3, 2, { normalScale: 0.56 }),
    color: 0x6b472d,
    roughness: 0.62,
    metalness: 0.05,
  }));
  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(warmWoodTex ? { map: cloneTexRepeat(worldTex?.woodPlanks?.('warm')?.map, 3, 2) } : {}),
    ...buildPbrChannels('walnut', 3, 2, { normalScale: 0.45 }),
    color: 0x9b6840,
    roughness: 0.52,
    metalness: 0.05,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('iron', 2, 2, { normalScale: 0.24 }),
    color: 0xd9ad55,
    roughness: 0.28,
    metalness: 0.86,
  }));
  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(forgedCopperTex ? { map: forgedCopperTex } : {}),
    ...(forgedCopperBumpTex ? { bumpMap: forgedCopperBumpTex, bumpScale: 0.022 } : {}),
    ...(forgedCopperRoughTex ? { roughnessMap: forgedCopperRoughTex } : {}),
    color: forgedCopperTex ? 0xf2dcc4 : 0xd49a6a,
    roughness: forgedCopperRoughTex ? 0.88 : 0.40,
    metalness: 0.78,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('iron', 2, 2, { normalScale: 0.55 }),
    color: 0x262a34,
    roughness: 0.45,
    metalness: 0.78,
  }));
  const porcelainWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfaf7f2,
    roughness: 0.24,
    metalness: 0.04,
  }));
  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('iron', 2, 2, { normalScale: 0.22 }),
    color: 0xe6edf6,
    roughness: 0.22,
    metalness: 0.9,
  }));
  const marbleCreamMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carraraWarmTex ? { map: carraraWarmTex } : {}),
    ...(carraraNormTex ? { normalMap: carraraNormTex, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
    ...(carraraRoughTex ? { roughnessMap: carraraRoughTex } : {}),
    color: 0xf4efe6,
    roughness: 0.60,
    metalness: 0.03,
  }));
  // 微哑精磨卡拉拉大理石台面专用 PBR 材质（matte-honed 0.44 零塑料油光 + 真实石脉法线/粗糙度，零 transmission）
  const marbleCounterTopMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    ...(carraraWarmTex ? { map: carraraWarmTex } : {}),
    ...(carraraNormTex ? { normalMap: carraraNormTex, normalScale: new THREE.Vector2(0.46, 0.46) } : {}),
    ...(carraraRoughTex ? { roughnessMap: carraraRoughTex } : {}),
    color: 0xf8f4ec,
    roughness: 0.44,
    metalness: 0.03,
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.52,
  }));

  // 大教堂彩窗专用锐利深铅条材质（#1E2538）
  const leadCameMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2538,
    roughness: 0.56,
    metalness: 0.68,
  }));

  // =========================================================================
  // 【阶段 1：精制】空间比例、三层景深骨架、哥特大食堂架构、地面与 4 大出口地标
  // =========================================================================

  // 1.1 主地面：温暖橡木宽地板 + 浅米暖石拼砖中央过道 + 鎏金黄铜收边
  const mainFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(48, 16.5)), oakFloorMat);
  mainFloor.rotation.x = -Math.PI * 0.5;
  mainFloor.position.set(0, 0, 1.2);
  mainFloor.receiveShadow = true;
  group.add(mainFloor);

  const centralPromenade = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(42, 3.2)), stoneWalkMat);
  centralPromenade.rotation.x = -Math.PI * 0.5;
  centralPromenade.position.set(0, 0.008, 0.05);
  centralPromenade.receiveShadow = true;
  group.add(centralPromenade);

  // 过道两侧镶嵌胡桃木与黄铜细收边条
  const trimStripGeo = tracker.geo(new THREE.BoxGeometry(42, 0.022, 0.14));
  const brassTrimGeo = tracker.geo(new THREE.BoxGeometry(42, 0.026, 0.04));
  [-1.58, 1.68].forEach((tz) => {
    const woodTrim = new THREE.Mesh(trimStripGeo, darkOakMat);
    woodTrim.position.set(0, 0.01, tz);
    const goldLine = new THREE.Mesh(brassTrimGeo, brassMat);
    goldLine.position.set(0, 0.012, tz + (tz < 0 ? 0.09 : -0.09));
    group.add(woodTrim, goldLine);
  });

  // 图书馆北侧连廊迎宾地毯（精确对齐图书馆石拱门 x = -9.65，后延贴齐门坎 z = -5.24，彻底消除 45cm 断层木缝！）
  const libRunnerMat = tracker.mat(new THREE.MeshStandardMaterial({ map: royalCarpetTex, roughness: 0.86 }));
  const libRunner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.05, 3.72)), libRunnerMat);
  libRunner.rotation.x = -Math.PI * 0.5;
  libRunner.position.set(-9.65, 0.014, -3.38);
  libRunner.receiveShadow = true;
  group.add(libRunner);

  const hearthRugMat = tracker.mat(new THREE.MeshStandardMaterial({ map: hearthCarpetTex, roughness: 0.88 }));
  const hearthRug = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.2, 2.2)), hearthRugMat);
  hearthRug.rotation.x = -Math.PI * 0.5;
  hearthRug.position.set(13.8, 0.015, -1.75);
  hearthRug.receiveShadow = true;
  group.add(hearthRug);

  // 1.2 哥特大食堂后壁、左右侧壁与挑高木石尖拱穹顶（霍格沃茨长厅骨架）
  const backWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(46, 13.0, 0.7)), wallStoneMat);
  backWall.position.set(0, 6.5, -5.8);
  backWall.receiveShadow = true;
  group.add(backWall);

  // 后壁深橡木护墙板 + 顶檐线脚（corniceTop 精准抬升至 y = 9.96，彻底位于彩窗尖拱顶饰上方！）
  const wainscot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.5, 2.68, 0.22)), darkOakMat);
  wainscot.position.set(0, 1.34, -5.36);
  const wainscotBaseboard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.6, 0.24, 0.30)), darkOakMat);
  wainscotBaseboard.position.set(0, 0.12, -5.32);
  const dadoRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.8, 0.16, 0.36)), honeyOakMat);
  dadoRail.position.set(0, 2.72, -5.29);
  const dadoGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.6, 0.045, 0.38)), brassMat);
  dadoGoldFillet.position.set(0, 2.81, -5.28);
  const corniceTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(45.2, 0.36, 0.54)), porcelainStoneMat);
  corniceTop.position.set(0, 9.96, -5.22);
  const corniceGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(45.0, 0.055, 0.48)), brassMat);
  corniceGoldLine.position.set(0, 9.76, -5.18);
  group.add(wainscot, wainscotBaseboard, dadoRail, dadoGoldFillet, corniceTop, corniceGoldLine);

  // 统一模数哥特尖拱盲窗木嵌板（实心斜切 ExtrudeGeometry 盲窗花框，完全贴合护墙板，告别悬空错位橙色半圆环！）
  const wFrameW = 1.44;
  const wFrameH = 1.94;
  const blindArchOuter = new THREE.Shape();
  blindArchOuter.moveTo(-wFrameW * 0.5, -wFrameH * 0.5);
  blindArchOuter.lineTo(wFrameW * 0.5, -wFrameH * 0.5);
  blindArchOuter.lineTo(wFrameW * 0.5, wFrameH * 0.5);
  blindArchOuter.lineTo(-wFrameW * 0.5, wFrameH * 0.5);
  blindArchOuter.closePath();

  const bInW = wFrameW * 0.5 - 0.16;
  const bInBot = -wFrameH * 0.5 + 0.16;
  const bInSpring = 0.24;
  const bInApex = wFrameH * 0.5 - 0.16;
  const blindArchHole = new THREE.Path();
  blindArchHole.moveTo(-bInW, bInBot);
  blindArchHole.lineTo(-bInW, bInSpring);
  blindArchHole.quadraticCurveTo(-bInW, bInSpring + (bInApex - bInSpring) * 0.65, 0, bInApex);
  blindArchHole.quadraticCurveTo(bInW, bInSpring + (bInApex - bInSpring) * 0.65, bInW, bInSpring);
  blindArchHole.lineTo(bInW, bInBot);
  blindArchHole.closePath();
  blindArchOuter.holes.push(blindArchHole);

  const blindArchFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(blindArchOuter, {
    depth: 0.058,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  const blindBackGeo = tracker.geo(new THREE.BoxGeometry(wFrameW - 0.18, wFrameH - 0.18, 0.025));
  const blindMullionGeo = tracker.geo(new THREE.BoxGeometry(0.052, wFrameH - 0.44, 0.045));
  const wStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.026, 0));

  function buildWainscotBay(x, z, rotY = 0) {
    const wg = new THREE.Group();
    wg.position.set(x, 1.44, z);
    wg.rotation.y = rotY;
    const backRecess = new THREE.Mesh(blindBackGeo, darkOakMat);
    backRecess.position.z = 0.012;
    const frame = new THREE.Mesh(blindArchFrameGeo, honeyOakMat);
    frame.position.z = 0.012;
    const mullion = new THREE.Mesh(blindMullionGeo, darkOakMat);
    mullion.position.set(0, -0.06, 0.036);
    const stud = new THREE.Mesh(wStudGeo, brassMat);
    stud.position.set(0, bInApex + 0.06, 0.082);
    wg.add(backRecess, frame, mullion, stud);
    group.add(wg);
  }

  // 严格按柱跨中心模数对称分布，精准避开所有石壁柱(±19,±11.4,±3.8)、图书馆门[-10.62,-8.68]与壁炉[12.2,15.4]
  const backWainscotXs = [
    -20.30,
    -17.5, -15.9, -14.3, -12.7,
    -7.45, -5.60,
    -2.4, -0.8, 0.8, 2.4,
    5.2, 6.8, 8.4, 10.0,
    16.25, 17.70,
    20.30,
  ];
  backWainscotXs.forEach((wx) => buildWainscotBay(wx, -5.25, 0));

  // 左右两侧石墙 + 侧墙橡木护墙板与立体镶框
  const sideWallGeo = tracker.geo(new THREE.BoxGeometry(0.8, 13.0, 15.0));
  const westWall = new THREE.Mesh(sideWallGeo, wallStoneMat);
  westWall.position.set(-21.6, 6.5, 1.2);
  const eastWall = new THREE.Mesh(sideWallGeo, wallStoneMat);
  eastWall.position.set(21.6, 6.5, 1.2);
  group.add(westWall, eastWall);

  const sideWainscotGeo = tracker.geo(new THREE.BoxGeometry(0.18, 2.68, 14.4));
  const sideDadoGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.16, 14.6));
  [-1, 1].forEach((sSign) => {
    const sw = new THREE.Mesh(sideWainscotGeo, darkOakMat);
    sw.position.set(sSign * 21.14, 1.34, 1.2);
    const sd = new THREE.Mesh(sideDadoGeo, honeyOakMat);
    sd.position.set(sSign * 21.08, 2.72, 1.2);
    group.add(sw, sd);
    // 避开西侧双门(z=0.85, -1.6)与东侧大门(z=0.4)，在前后段布设侧墙立体镶框
    [-4.1, 3.6, 5.4].forEach((sz) => {
      buildWainscotBay(sSign * 21.03, sz, sSign > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
    });
  });

  // 挑高木石穹顶天棚（深色哥特双坡木屋顶 + 纵檩与拱肋托衬）
  const roofSlopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...buildPbrChannels('walnut', 12, 4, { normalScale: 0.62 }),
    color: 0x3b261a,
    roughness: 0.80,
  }));
  const roofBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(46, 10.6)), roofSlopeMat);
  roofBack.position.set(0, 11.48, -1.9);
  roofBack.rotation.x = Math.PI * 0.34;
  const roofFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(46, 10.6)), roofSlopeMat);
  roofFront.position.set(0, 11.48, 5.1);
  roofFront.rotation.x = Math.PI * 0.66;
  group.add(roofBack, roofFront);

  // =========================================================================
  // 宏伟哥特壁柱 + 牛津基督教堂学院 / 霍格沃茨级「橡木锤梁屋架 (Hammerbeam Timber Trusses)」
  // =========================================================================
  const pilasterX = [-19.0, -11.4, -3.8, 3.8, 11.4, 19.0];

  // 一体化雪瓷哥特簇柱 + 车旋古典八角束腰线脚 + 软垂直腔隙 AO（min >= 0.74）+ 阶梯雕花哥特石牛腿
  const pilBaseLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.56, 0.18),
    new THREE.Vector2(0.49, 0.28),
    new THREE.Vector2(0.43, 0.42),
    new THREE.Vector2(0.46, 0.49),
    new THREE.Vector2(0.37, 0.60),
  ], 8));
  pilBaseLatheGeo.rotateY(Math.PI / 8);

  const pilCapLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.43, 0.10),
    new THREE.Vector2(0.52, 0.28),
    new THREE.Vector2(0.58, 0.40),
    new THREE.Vector2(0.58, 0.48),
    new THREE.Vector2(0.48, 0.50),
  ], 8));
  pilCapLatheGeo.rotateY(Math.PI / 8);

  const pilasterShaftGeo = tracker.geo(new THREE.BoxGeometry(0.58, 9.05, 0.56, 2, 12, 2));
  const pilColonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.102, 8.98, 12, 12));
  // 车旋古典八角柱箍线脚（多级圆线-凹槽-方缘，彻底告别平直乐高方块！）
  const pilAnnuletGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.36, -0.095),
    new THREE.Vector2(0.44, -0.075),
    new THREE.Vector2(0.49, -0.045),
    new THREE.Vector2(0.46, -0.018),
    new THREE.Vector2(0.52, 0.004),
    new THREE.Vector2(0.52, 0.026),
    new THREE.Vector2(0.46, 0.052),
    new THREE.Vector2(0.49, 0.076),
    new THREE.Vector2(0.37, 0.095),
  ], 8));
  pilAnnuletGeo.rotateY(Math.PI / 8);
  const pilGoldBandGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.43, -0.048),
    new THREE.Vector2(0.49, -0.030),
    new THREE.Vector2(0.53, 0.0),
    new THREE.Vector2(0.49, 0.030),
    new THREE.Vector2(0.43, 0.048),
  ], 8));
  pilGoldBandGeo.rotateY(Math.PI / 8);

  // 阶梯雕花哥特石牛腿几何体（凹弧涡卷轮廓 + 阶梯承重顶冠，顶面严格位于局部 y = 0.80 -> 世界 y = 7.12）
  const corbelBracketShape = new THREE.Shape();
  corbelBracketShape.moveTo(0.0, 0.0);
  corbelBracketShape.quadraticCurveTo(0.10, 0.08, 0.14, 0.22);
  corbelBracketShape.bezierCurveTo(0.18, 0.36, 0.34, 0.44, 0.40, 0.62);
  corbelBracketShape.lineTo(0.46, 0.66);
  corbelBracketShape.lineTo(0.46, 0.74);
  corbelBracketShape.lineTo(0.52, 0.74);
  corbelBracketShape.lineTo(0.52, 0.80);
  corbelBracketShape.lineTo(0.0, 0.80);
  corbelBracketShape.closePath();
  const corbelBracketGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelBracketShape, {
    depth: 0.46,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.020,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  corbelBracketGeo.translate(0, 0, -0.23);
  // 旋转使其沿 +Z 方向向前挑出（x=0 紧贴石柱 z=-5.06，前缘挑至 z=-4.54）
  corbelBracketGeo.rotateY(-Math.PI * 0.5);
  // 斜切倒角石牛腿承重顶冠板（告别直角裸盒，顶面仍严格位于世界 y = 7.12）
  const corbelAbacusShape = new THREE.Shape();
  const caW = 0.30, caD = 0.27, caC = 0.055;
  corbelAbacusShape.moveTo(-caW + caC, -caD);
  corbelAbacusShape.lineTo(caW - caC, -caD);
  corbelAbacusShape.lineTo(caW, -caD + caC);
  corbelAbacusShape.lineTo(caW, caD - caC);
  corbelAbacusShape.lineTo(caW - caC, caD);
  corbelAbacusShape.lineTo(-caW + caC, caD);
  corbelAbacusShape.lineTo(-caW, caD - caC);
  corbelAbacusShape.lineTo(-caW, -caD + caC);
  corbelAbacusShape.closePath();
  const corbelAbacusGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelAbacusShape, {
    depth: 0.072,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  }));
  corbelAbacusGeo.rotateX(-Math.PI * 0.5);
  corbelAbacusGeo.translate(0, -0.036, 0);
  const corbelGoldMoldGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.04, 0.52));
  const corbelBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 1));
  const wallPostShoeGeo = tracker.geo(new THREE.BoxGeometry(0.38, 0.11, 0.40));

  // 为全部大理石簇柱构件烘焙柔和垂直腔隙 AO（maxDarken: 0.26 -> 最低亮度 >= 0.74，消除死白塑料块感）
  if (typeof H.applyVerticalCavityAO === 'function') {
    const aoOpts = {
      shadowColor: 0x687a96,
      bottomBand: 0.16,
      bottomStrength: 0.20,
      topBand: 0.12,
      topStrength: 0.14,
      downwardStrength: 0.16,
      maxDarken: 0.26,
    };
    H.applyVerticalCavityAO(pilBaseLatheGeo, { ...aoOpts, bottomBand: 0.24, bottomStrength: 0.22, topStrength: 0.12 });
    H.applyVerticalCavityAO(pilasterShaftGeo, {
      ...aoOpts,
      cavityBands: [
        { y: -2.28, halfSpan: 0.36, strength: 0.15 },
        { y: 1.22, halfSpan: 0.36, strength: 0.15 },
      ],
    });
    H.applyVerticalCavityAO(pilColonnetteGeo, {
      ...aoOpts,
      cavityBands: [
        { y: -2.28, halfSpan: 0.36, strength: 0.16 },
        { y: 1.22, halfSpan: 0.36, strength: 0.16 },
      ],
    });
    H.applyVerticalCavityAO(pilAnnuletGeo, { ...aoOpts, bottomStrength: 0.18, topStrength: 0.10, downwardStrength: 0.20 });
    H.applyVerticalCavityAO(pilCapLatheGeo, { ...aoOpts, bottomStrength: 0.16, topStrength: 0.14, downwardStrength: 0.18 });
    H.applyVerticalCavityAO(corbelBracketGeo, { ...aoOpts, bottomStrength: 0.14, downwardStrength: 0.22 });
    H.applyVerticalCavityAO(corbelAbacusGeo, { ...aoOpts, bottomStrength: 0.14, downwardStrength: 0.18 });
  }

  // 锤梁屋架共享木构几何体（严格在 Z 轴跨越 -5.05 ~ +5.85，中心屋脊 z = 0.40）
  const zBackW = -5.05;
  const zFrontW = 5.85;
  const zRidge = 0.40;
  // 木立柱高 2.38，中心 y = 8.31 -> 底面严格坐落于 y = 7.12（牛腿顶面），绝对零戳穿！
  const wallPostGeo = tracker.geo(new THREE.BoxGeometry(0.32, 2.38, 0.34));
  const hammerBeamGeo = tracker.geo(new THREE.BoxGeometry(0.34, 0.42, 3.05));
  const hammerPostGeo = tracker.geo(new THREE.BoxGeometry(0.30, 1.88, 0.30));
  const collarBeamGeo = tracker.geo(new THREE.BoxGeometry(0.34, 0.40, 5.75));
  const kingPostGeo = tracker.geo(new THREE.BoxGeometry(0.28, 1.65, 0.28));
  const queenStrutGeo = tracker.geo(new THREE.BoxGeometry(0.20, 1.55, 0.20));
  const principalRafterGeo = tracker.geo(new THREE.BoxGeometry(0.34, 0.42, 6.45));
  const spandrelMullionGeo = tracker.geo(new THREE.BoxGeometry(0.11, 1.22, 0.11));
  const hammerFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.03, 0.0),
    new THREE.Vector2(0.14, 0.14),
    new THREE.Vector2(0.19, 0.30),
    new THREE.Vector2(0.16, 0.48),
    new THREE.Vector2(0.24, 0.56),
  ], 8));
  const strapBandGeo = tracker.geo(new THREE.BoxGeometry(0.39, 0.48, 0.22));

  // 下部弧形木托撑（起自木立柱 y = 7.28 稳稳位于石牛腿 y = 7.12 之上，0 穿牛腿！）
  const lowerBraceBGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 7.28, zBackW + 0.18),
    new THREE.Vector3(0, 8.28, zBackW + 0.44),
    new THREE.Vector3(0, 9.18, zBackW + 1.55),
    new THREE.Vector3(0, 9.38, -2.28)
  ), 16, 0.135, 8, false));
  const lowerBraceFGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 7.28, zFrontW - 0.18),
    new THREE.Vector3(0, 8.28, zFrontW - 0.44),
    new THREE.Vector3(0, 9.18, zFrontW - 1.55),
    new THREE.Vector3(0, 9.38, 3.08)
  ), 16, 0.135, 8, false));

  // 中央巨型尖拱弧形木托撑（双侧锤梁内端 -> 高位横拉梁中央垂莲结）
  const centralArchBGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 9.52, -2.28),
    new THREE.Vector3(0, 10.42, -2.02),
    new THREE.Vector3(0, 10.98, -0.78),
    new THREE.Vector3(0, 11.06, zRidge)
  ), 16, 0.155, 8, false));
  const centralArchFGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 9.52, 3.08),
    new THREE.Vector3(0, 10.42, 2.82),
    new THREE.Vector3(0, 10.98, 1.58),
    new THREE.Vector3(0, 11.06, zRidge)
  ), 16, 0.155, 8, false));

  // 纵向弧形风撑（沿 X 轴连接屋架与纵檩）
  const windBraceLGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 9.58, 0),
    new THREE.Vector3(-0.45, 10.32, 0),
    new THREE.Vector3(-1.35, 10.74, 0),
    new THREE.Vector3(-2.35, 10.82, 0)
  ), 12, 0.095, 6, false));
  const windBraceRGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 9.58, 0),
    new THREE.Vector3(0.45, 10.32, 0),
    new THREE.Vector3(1.35, 10.74, 0),
    new THREE.Vector3(2.35, 10.82, 0)
  ), 12, 0.095, 6, false));

  pilasterX.forEach((px, pIdx) => {
    // A. 一体化雪瓷卡拉拉大理石哥特簇柱 + 车旋八角束腰线脚 + 阶梯雕花哥特石牛腿（y = 6.32 .. 7.12）
    const pBase = new THREE.Mesh(pilBaseLatheGeo, pilasterMarbleMat);
    pBase.position.set(px, 0.0, -5.18);
    const shaft = new THREE.Mesh(pilasterShaftGeo, pilasterMarbleMat);
    shaft.position.set(px, 5.02, -5.22);
    const colL = new THREE.Mesh(pilColonnetteGeo, pilasterMarbleMat);
    colL.position.set(px - 0.30, 5.02, -5.00);
    const colR = new THREE.Mesh(pilColonnetteGeo, pilasterMarbleMat);
    colR.position.set(px + 0.30, 5.02, -5.00);
    const colMid = new THREE.Mesh(pilColonnetteGeo, pilasterMarbleMat);
    colMid.position.set(px, 5.02, -4.90);
    const ann1 = new THREE.Mesh(pilAnnuletGeo, pilasterMarbleMat);
    ann1.scale.set(1.06, 1.0, 0.88);
    ann1.position.set(px, 2.74, -5.12);
    const ann2 = new THREE.Mesh(pilAnnuletGeo, pilasterMarbleMat);
    ann2.scale.set(1.06, 1.0, 0.88);
    ann2.position.set(px, 6.24, -5.12);
    const pCap = new THREE.Mesh(pilCapLatheGeo, pilasterMarbleMat);
    pCap.position.set(px, 9.48, -5.14);
    const goldBand = new THREE.Mesh(pilGoldBandGeo, brassMat);
    goldBand.scale.set(1.06, 1.0, 0.90);
    goldBand.position.set(px, 9.45, -5.16);

    // 阶梯雕花哥特石牛腿（顶面精确 y = 7.12，托住木立柱底座，0 底部穿模）
    const corbel = new THREE.Mesh(corbelBracketGeo, pilasterMarbleMat);
    corbel.position.set(px, 6.32, -5.08);
    const corbelAbacus = new THREE.Mesh(corbelAbacusGeo, pilasterMarbleMat);
    corbelAbacus.position.set(px, 7.07, -4.84);
    const corbelGold = new THREE.Mesh(corbelGoldMoldGeo, brassMat);
    corbelGold.position.set(px, 7.00, -4.84);
    const corbelBoss = new THREE.Mesh(corbelBossGeo, brassMat);
    corbelBoss.scale.set(0.95, 1.25, 0.85);
    corbelBoss.position.set(px, 6.35, -4.94);

    group.add(pBase, shaft, colL, colR, colMid, ann1, ann2, pCap, goldBand, corbel, corbelAbacus, corbelGold, corbelBoss);

    // B. 宏伟哥特橡木锤梁屋架（Hammerbeam Timber Truss）
    const truss = new THREE.Group();
    truss.position.x = px;

    // 贴墙木立柱（底面 y = 7.12 严密坐落于石牛腿顶冠之上 + 雕花木座靴）
    const wpB = new THREE.Mesh(wallPostGeo, darkOakMat);
    wpB.position.set(0, 8.31, zBackW + 0.18);
    const wpShoeB = new THREE.Mesh(wallPostShoeGeo, honeyOakMat);
    wpShoeB.position.set(0, 7.175, zBackW + 0.18);
    const wpF = new THREE.Mesh(wallPostGeo, darkOakMat);
    wpF.position.set(0, 8.31, zFrontW - 0.18);
    truss.add(wpShoeB);

    // 双侧悬挑锤梁（Hammerbeams）+ 鎏金包铁榫箍 + 端头垂花雕饰
    const hbB = new THREE.Mesh(hammerBeamGeo, darkOakMat);
    hbB.position.set(0, 9.52, -3.65);
    const hbF = new THREE.Mesh(hammerBeamGeo, darkOakMat);
    hbF.position.set(0, 9.52, 4.45);
    const strapB = new THREE.Mesh(strapBandGeo, brassMat);
    strapB.position.set(0, 9.52, -2.35);
    const strapF = new THREE.Mesh(strapBandGeo, brassMat);
    strapF.position.set(0, 9.52, 3.15);
    const finialB = new THREE.Mesh(hammerFinialGeo, brassMat);
    finialB.position.set(0, 8.88, -2.18);
    const finialF = new THREE.Mesh(hammerFinialGeo, brassMat);
    finialF.position.set(0, 8.88, 2.98);

    // 下部大弧形木托撑 + 三角拱肩透空垂直木棂（Spandrel Tracery）
    const lbB = new THREE.Mesh(lowerBraceBGeo, darkOakMat);
    const lbF = new THREE.Mesh(lowerBraceFGeo, darkOakMat);
    [-4.35, -3.80, -3.25].forEach((mz, mi) => {
      const spB = new THREE.Mesh(spandrelMullionGeo, honeyOakMat);
      spB.scale.y = 1.0 - mi * 0.26;
      spB.position.set(0, 8.85 + mi * 0.16, mz);
      const spF = spB.clone();
      spF.position.z = 0.80 - mz;
      truss.add(spB, spF);
    });

    // 锤梁立柱（Hammerposts）+ 高位横拉梁（Collar Beam）+ 中央镀金垂莲结
    const hpB = new THREE.Mesh(hammerPostGeo, darkOakMat);
    hpB.position.set(0, 10.42, -2.28);
    const hpF = new THREE.Mesh(hammerPostGeo, darkOakMat);
    hpF.position.set(0, 10.42, 3.08);
    const collar = new THREE.Mesh(collarBeamGeo, darkOakMat);
    collar.position.set(0, 11.12, zRidge);
    const centerPendant = new THREE.Mesh(hammerFinialGeo, brassMat);
    centerPendant.position.set(0, 10.46, zRidge);
    const centerStrap = new THREE.Mesh(strapBandGeo, brassMat);
    centerStrap.position.set(0, 11.12, zRidge);

    // 中央双弧尖拱大木托撑
    const caB = new THREE.Mesh(centralArchBGeo, honeyOakMat);
    const caF = new THREE.Mesh(centralArchFGeo, honeyOakMat);

    // 上部中柱（King Post）+ 左右八字斜撑（Queen Struts）+ 双坡主屋架斜梁（Principal Rafters）
    const king = new THREE.Mesh(kingPostGeo, darkOakMat);
    king.position.set(0, 11.88, zRidge);
    const qsB = new THREE.Mesh(queenStrutGeo, honeyOakMat);
    qsB.position.set(0, 11.72, zRidge - 0.72);
    qsB.rotation.x = -0.58;
    const qsF = new THREE.Mesh(queenStrutGeo, honeyOakMat);
    qsF.position.set(0, 11.72, zRidge + 0.72);
    qsF.rotation.x = 0.58;

    const rafB = new THREE.Mesh(principalRafterGeo, darkOakMat);
    rafB.position.set(0, 11.08, -2.25);
    rafB.rotation.x = -0.49;
    const rafF = new THREE.Mesh(principalRafterGeo, darkOakMat);
    rafF.position.set(0, 11.08, 3.05);
    rafF.rotation.x = 0.49;

    truss.add(
      wpB, wpF, hbB, hbF, strapB, strapF, finialB, finialF,
      lbB, lbF, hpB, hpF, collar, centerPendant, centerStrap,
      caB, caF, king, qsB, qsF, rafB, rafF
    );

    // 纵檩处弧形木风撑（与相邻屋架咬合连贯）
    [-2.28, 3.08].forEach((pz) => {
      if (pIdx > 0) {
        const wbL = new THREE.Mesh(windBraceLGeo, darkOakMat);
        wbL.position.z = pz;
        truss.add(wbL);
      }
      if (pIdx < pilasterX.length - 1) {
        const wbR = new THREE.Mesh(windBraceRGeo, darkOakMat);
        wbR.position.z = pz;
        truss.add(wbR);
      }
    });

    group.add(truss);
  });

  // 东西端墙附加哥特石壁柱（补齐八角倒角柱箍环与鎏金环，形成完整四面闭合大礼堂石木结构）
  [-21.06, 21.06].forEach((sx) => {
    [-3.6, 3.8].forEach((sz) => {
      const sBase = new THREE.Mesh(pilBaseLatheGeo, pilasterMarbleMat);
      sBase.position.set(sx, 0, sz);
      sBase.scale.set(0.75, 0.9, 0.75);
      const sShaft = new THREE.Mesh(pilasterShaftGeo, pilasterMarbleMat);
      sShaft.position.set(sx, 4.95, sz);
      sShaft.scale.set(0.65, 1.0, 0.72);
      const sAnn1 = new THREE.Mesh(pilAnnuletGeo, pilasterMarbleMat);
      sAnn1.position.set(sx, 2.74, sz);
      sAnn1.scale.set(0.76, 0.95, 0.78);
      const sAnn2 = new THREE.Mesh(pilAnnuletGeo, pilasterMarbleMat);
      sAnn2.position.set(sx, 6.24, sz);
      sAnn2.scale.set(0.76, 0.95, 0.78);
      const sCap = new THREE.Mesh(pilCapLatheGeo, pilasterMarbleMat);
      sCap.position.set(sx, 9.22, sz);
      sCap.scale.set(0.75, 0.9, 0.75);
      const sGold = new THREE.Mesh(pilGoldBandGeo, brassMat);
      sGold.position.set(sx, 9.18, sz);
      sGold.scale.set(0.76, 0.95, 0.78);
      group.add(sBase, sShaft, sAnn1, sAnn2, sCap, sGold);
    });
  });

  // 纵贯大厅的中央高脊木梁 + 两侧重型橡木纵檩（Purlins）
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(45, 0.56, 0.56)), darkOakMat);
  ridgeBeam.position.set(0, 12.56, zRidge);
  const purlinGeo = tracker.geo(new THREE.BoxGeometry(45, 0.34, 0.34));
  const purlinB = new THREE.Mesh(purlinGeo, darkOakMat);
  purlinB.position.set(0, 10.92, -2.28);
  const purlinF = new THREE.Mesh(purlinGeo, darkOakMat);
  purlinF.position.set(0, 10.92, 3.08);
  group.add(ridgeBeam, purlinB, purlinF);

  // 精准剔除 createGothicWindow 合并细部网格中多余的中央单根垂直石棂（GPT 蓝紫彩玻纹理已自带真实双尖拱中棂，防止纵贯刺穿中央四角星徽！）
  function stripCenterMullionFromWindow(winGroup, safeW, safeH) {
    if (!winGroup || typeof winGroup.traverse !== 'function') return;
    const halfH = safeH * 0.5;
    const rise = Math.max(safeW * 0.62, Math.min(safeW * 0.78, safeH * 0.34));
    const bottomY = -halfH;
    const springY = halfH - rise * 0.46;
    winGroup.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry || !obj.geometry.index) return;
      if (obj.geometry.type === 'ShapeGeometry' || obj.geometry.type === 'ExtrudeGeometry' || obj.geometry.type === 'TubeGeometry') return;
      const geo = obj.geometry;
      const pos = geo.attributes && geo.attributes.position;
      const idx = geo.index;
      if (!pos || !idx || !idx.array) return;
      const arr = idx.array;
      const kept = [];
      for (let i = 0; i < arr.length; i += 3) {
        const a = arr[i];
        const b = arr[i + 1];
        const c = arr[i + 2];
        const inMullion = (vi) => {
          const x = pos.getX(vi);
          const y = pos.getY(vi);
          const z = pos.getZ(vi);
          return Math.abs(x) < 0.045 && y >= bottomY - 0.03 && y <= springY + 0.03 && z >= -0.01 && z <= 0.065;
        };
        if (inMullion(a) && inMullion(b) && inMullion(c)) continue;
        kept.push(a, b, c);
      }
      if (kept.length !== arr.length) {
        geo.setIndex(kept);
        geo.computeBoundingSphere();
      }
    });
  }

  // 1.3 后壁 5 扇高挑哥特彩窗（与 far.js 100% 几何对齐：w=2.36, h=4.60, y=5.90；冷宝石蓝紫调 + 剔除冗余单中柱，零粉漂零过曝！）
  const gothicWindows = [];
  const windowShafts = [];
  const cathedralGlassTex =
    (typeof worldTex?.artTexture === 'function' ? worldTex.artTexture('stained_lancet_cathedral_violet') : null) ||
    (typeof worldTex?.stainedGlass === 'function' ? worldTex.stainedGlass('cathedral_violet') : null);
  const windowSpecs = [
    { x: -15.2, angleZ: 0.14, warmTint: false },
    { x: -7.6, angleZ: 0.16, warmTint: false },
    { x: 0.0, angleZ: 0.18, isCenter: true, warmTint: false },
    { x: 7.6, angleZ: 0.16, warmTint: false },
    { x: 15.2, angleZ: 0.12, warmTint: false },
  ];
  const cafeCameSaddleGeo = tracker.geo(new THREE.BoxGeometry(2.30, 0.015, 0.012));
  const cafeCameSideVertGeo = tracker.geo(new THREE.BoxGeometry(0.014, 3.82, 0.012));
  windowSpecs.forEach((ws) => {
    const win = H.createGothicWindow(tracker, {
      width: 2.36,
      height: 4.60,
      theme: 'cathedral_violet',
      shaft: false,
      shaftAngleX: 0.50,
      shaftAngleZ: ws.angleZ,
      frameColor: 0xe8e0d2,
    });
    stripCenterMullionFromWindow(win.group, 2.36, 4.60);
    if (win.glassMat && cathedralGlassTex) {
      const ud = cathedralGlassTex.userData || {};
      win.glassMat.map = cathedralGlassTex;
      win.glassMat.emissiveMap = ud.emissiveMap || cathedralGlassTex;
      if (ud.normalMap) {
        win.glassMat.normalMap = ud.normalMap;
        win.glassMat.normalScale = new THREE.Vector2(0.62, 0.62);
      }
      if (ud.roughnessMap) {
        win.glassMat.roughnessMap = ud.roughnessMap;
      }
      // 校准大教堂蓝青紫宝石彩玻自发光区间（0.72–0.92，零 #FFFFFF 过曝与粉漂）
      win.glassMat.color = new THREE.Color(0xbcd2ff);
      win.glassMat.emissive = new THREE.Color(ws.isCenter ? 0x7096ff : 0x7c9eff);
      win.glassMat.emissiveIntensity = ws.isCenter ? 0.78 : 0.84;
      win.glassMat.envMapIntensity = 0.42;
      win.glassMat.roughness = 0.22;
      win.glassMat.metalness = 0.04;
      win.glassMat.needsUpdate = true;
    }
    // 锐利 #1E2538 横向铅条压筋与双侧细竖铅条（避开 x=0 中心四角星徽）
    [-1.62, -0.82, -0.02, 0.78, 1.48].forEach((cy) => {
      const bar = new THREE.Mesh(cafeCameSaddleGeo, leadCameMat);
      bar.position.set(0, cy, -0.018);
      win.group.add(bar);
    });
    [-0.56, 0.56].forEach((cx) => {
      const vBar = new THREE.Mesh(cafeCameSideVertGeo, leadCameMat);
      vBar.position.set(cx, -0.34, -0.018);
      win.group.add(vBar);
    });
    win.group.position.set(ws.x, 5.90, -5.36);
    group.add(win.group);
    gothicWindows.push({ win, isCenter: !!ws.isCenter });

    // 独立前移柔和体积光柱（冷蓝紫冰晶调与新彩玻呼应，杜绝暖粉冲白中窗！）
    if (typeof H.createVolumetricShaft === 'function') {
      const shaft = H.createVolumetricShaft(tracker, {
        topR: 0.78,
        botR: 1.85,
        height: 8.2,
        color: ws.isCenter ? 0x9ec0ff : 0xabc6ff,
        opacity: ws.isCenter ? 0.068 : 0.092,
        readabilityBoost: 0.80,
        streakIntensity: 0.82,
        tintWeight: 0.08,
      });
      shaft.mesh.position.set(ws.x + Math.sin(ws.angleZ) * 1.9, 3.85, -1.85);
      shaft.mesh.rotation.set(0.46, 0, ws.angleZ);
      group.add(shaft.mesh);
      windowShafts.push(shaft);
    }
  });

  // 1.4 精确 4 大出口衔接（西侧双门拉开至 z=1.05 / -1.75 彻底零重叠，图书馆门扩至 1.85m 气派宽敞！）
  const portalOverrides = {
    academy_cloister: { x: -18.5, z: 1.05, spawnX: -16.0, spawnZ: 1.05, color: 0x60a5fa, radius: 1.75 },
    dorm: { x: -18.5, z: -1.75, spawnX: -16.0, spawnZ: -1.65, color: 0x93c5fd, radius: 1.75 },
    library: { x: -9.65, z: -2.1, spawnX: -9.65, spawnZ: -0.2, color: 0xc4b5fd, radius: 1.85 },
    training_field: { x: 18.5, z: 0.4, spawnX: 16.0, spawnZ: 0.4, color: 0x38bdf8, radius: 2.0 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0, 1.1];

  // 构建四座精雕哥特尖拱实景石门（已彻底移除全部门牌）
  function buildGothicPortalArch({
    x, z, rotY = 0, width = 2.0, height = 3.4, glowColor = 0x60a5fa,
    isStairs = false, isOpenBlue = false,
  }) {
    const ag = new THREE.Group();
    ag.position.set(x, 0, z);
    ag.rotation.y = rotY;

    const frameW = Math.min(0.24, Math.max(0.18, width * 0.14));
    const archSurround = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth: frameW,
      depth: 0.36,
      springRatio: 0.66,
      color: 0xede6da,
      accentColor: 0xd9ad55,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    ag.add(archSurround);

    const springY = height * 0.66;
    const innerApex = height - frameW * 1.12;

    if (isStairs) {
      const recessMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x262134, roughness: 0.9 }));
      const recess = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, innerApex)), recessMat);
      recess.position.set(0, innerApex * 0.5, -0.14);
      ag.add(recess);
      for (let s = 0; s < 5; s++) {
        const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.10, 0.24, 0.34)), porcelainStoneMat);
        step.position.set(0, 0.12 + s * 0.28, 0.16 - s * 0.12);
        ag.add(step);
      }
      // 精雕锻铁车花栏杆与涡卷圆扶手（告别粗方条，严格顺踏步斜率起止并铆入后壁！）
      const railX = width * 0.42;
      const railZ0 = 0.30;
      const railY0 = 0.94;
      const railZ1 = -0.06;
      const railY1 = railY0 + (railZ0 - railZ1) * (0.28 / 0.12); // 1.78
      const handrailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(railX, railY0 - 0.04, railZ0 + 0.07),
        new THREE.Vector3(railX, railY0, railZ0),
        new THREE.Vector3(railX, (railY0 + railY1) * 0.5, (railZ0 + railZ1) * 0.5),
        new THREE.Vector3(railX, railY1, railZ1),
        new THREE.Vector3(railX, railY1 + 0.02, railZ1 - 0.04),
      ]);
      const rail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handrailCurve, 16, 0.026, 10, false)), ironMat);
      const railGoldFillet = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handrailCurve, 14, 0.011, 8, false)), brassMat);
      railGoldFillet.position.y = 0.024;
      const postBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.030, railY0, 10)), ironMat);
      postBot.position.set(railX, railY0 * 0.5, railZ0);
      const postBotBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.064, 0.055, 10)), ironMat);
      postBotBase.position.set(railX, 0.028, railZ0);
      const postBotRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 12)), brassMat);
      postBotRing.rotation.x = Math.PI * 0.5;
      postBotRing.position.set(railX, railY0 - 0.08, railZ0);
      const postBotCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 10, 8)), brassMat);
      postBotCap.position.set(railX, railY0 + 0.042, railZ0);
      const railZMid = (railZ0 + railZ1) * 0.5;
      const railYMid = (railY0 + railY1) * 0.5;
      const postMidH = railYMid - 0.48;
      const postMid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.020, postMidH, 8)), ironMat);
      postMid.position.set(railX, 0.48 + postMidH * 0.5, railZMid);
      const postMidBead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 8, 6)), brassMat);
      postMidBead.position.set(railX, 0.48 + postMidH * 0.5, railZMid);
      const postTopH = railY1 - 0.76;
      const postTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, postTopH, 10)), ironMat);
      postTop.position.set(railX, 0.76 + postTopH * 0.5, railZ1);
      const wallAnchorLen = Math.max(0.14, width * 0.54 - railX);
      const postTopAnchor = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, wallAnchorLen, 8)), ironMat);
      postTopAnchor.rotation.z = Math.PI * 0.5;
      postTopAnchor.position.set(railX + wallAnchorLen * 0.5, railY1 - 0.08, railZ1);
      const anchorRosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 0.024, 10)), brassMat);
      anchorRosette.rotation.z = Math.PI * 0.5;
      anchorRosette.position.set(railX + wallAnchorLen - 0.01, railY1 - 0.08, railZ1);
      ag.add(rail, railGoldFillet, postBot, postBotBase, postBotRing, postBotCap, postMid, postMidBead, postTop, postTopAnchor, anchorRosette);
    } else if (isOpenBlue) {
      const skyGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: glowColor,
        transparent: true,
        opacity: 0.36,
      }));
      const skyPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, innerApex)), skyGlowMat);
      skyPane.position.set(0, innerApex * 0.5, -0.12);
      ag.add(skyPane);
      for (let s = 0; s < 3; s++) {
        const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.35 - s * 0.12, 0.14, 0.44)), stoneStepMat);
        step.position.set(0, 0.07 + s * 0.11, 0.40 - s * 0.22);
        ag.add(step);
      }
    } else {
      // 实木哥特尖拱双开嵌板大门（与尖拱洞口精确咬合 + 上下立体木嵌板 + 锻铁合页 + 黄铜门环）
      const doorMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: darkWoodTex,
        color: 0x5c3922,
        roughness: 0.58,
      }));
      const halfW = width * 0.5;
      const doorShape = new THREE.Shape();
      doorShape.moveTo(-halfW, 0);
      doorShape.lineTo(-halfW, springY);
      doorShape.quadraticCurveTo(-halfW, springY + (innerApex - springY) * 0.62, 0, innerApex);
      doorShape.quadraticCurveTo(halfW, springY + (innerApex - springY) * 0.62, halfW, springY);
      doorShape.lineTo(halfW, 0);
      doorShape.closePath();
      const doorLeafGeo = tracker.geo(new THREE.ExtrudeGeometry(doorShape, {
        depth: 0.12,
        bevelEnabled: false,
        curveSegments: 18,
      }));
      const doorSlab = new THREE.Mesh(doorLeafGeo, doorMat);
      doorSlab.position.z = -0.10;
      ag.add(doorSlab);

      // 中央对开缝立梃与左右上下雕花实木嵌板框
      const centerStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, innerApex - 0.08, 0.05)), honeyOakMat);
      centerStile.position.set(0, (innerApex - 0.08) * 0.5, 0.025);
      ag.add(centerStile);

      const pW = halfW * 0.68;
      const pLowerGeo = tracker.geo(new THREE.BoxGeometry(pW, springY * 0.36, 0.036));
      const pUpperGeo = tracker.geo(new THREE.BoxGeometry(pW, springY * 0.42, 0.036));
      const hingeGeo = tracker.geo(new THREE.BoxGeometry(halfW * 0.52, 0.042, 0.032));
      const ringGeo = tracker.geo(new THREE.TorusGeometry(0.085, 0.020, 8, 16));
      const plateGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.024, 10));
      plateGeo.rotateX(Math.PI * 0.5);

      [-1, 1].forEach((side) => {
        const cx = side * halfW * 0.50;
        const pLo = new THREE.Mesh(pLowerGeo, honeyOakMat);
        pLo.position.set(cx, springY * 0.25, 0.024);
        const pHi = new THREE.Mesh(pUpperGeo, honeyOakMat);
        pHi.position.set(cx, springY * 0.72, 0.024);
        const h1 = new THREE.Mesh(hingeGeo, ironMat);
        h1.position.set(side * (halfW - halfW * 0.28), springY * 0.22, 0.036);
        const h2 = new THREE.Mesh(hingeGeo, ironMat);
        h2.position.set(side * (halfW - halfW * 0.28), springY * 0.80, 0.036);
        const esc = new THREE.Mesh(plateGeo, brassMat);
        esc.position.set(side * 0.14, 1.38, 0.036);
        const ring = new THREE.Mesh(ringGeo, brassMat);
        ring.position.set(side * 0.14, 1.33, 0.062);
        ag.add(pLo, pHi, h1, h2, esc, ring);
      });
    }

    // 拱门上方克制柔和微光晕
    const sconceHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: glowColor,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    sconceHalo.position.set(0, height + 0.18, 0.24);
    sconceHalo.scale.set(1.45, 1.45, 1);
    ag.add(sconceHalo);

    group.add(ag);
    return { group: ag, haloMat: sconceHalo.material };
  }

  // 西侧哥特大门（返回教学回廊，z=1.05 与宿舍石阶拱门 z=-1.75 拉开 0.40m 净距，彻底消除柱础碰撞！）
  const cloisterPortalArch = buildGothicPortalArch({
    x: -21.1, z: 1.05, rotY: Math.PI * 0.5, width: 1.90, height: 3.55, glowColor: 0x60a5fa,
  });
  // 西侧石阶拱门（通往东区宿舍）
  const dormPortalArch = buildGothicPortalArch({
    x: -21.1, z: -1.75, rotY: Math.PI * 0.5, width: 1.75, height: 3.35, glowColor: 0x93c5fd, isStairs: true,
  });
  // 北侧书香连廊哥特尖拱双开门（总宽扩至 1.85m，气派舒展且不拥挤！）
  const libraryPortalArch = buildGothicPortalArch({
    x: -9.65, z: -5.20, rotY: 0, width: 1.85, height: 3.28, glowColor: 0xc4b5fd,
  });
  // 书香矮书柜配合 1.85m 图书馆宽门微调留白：右柜外移至 x = -7.48（净距 0.37m！），左柜稳居 x = -13.35！
  const libShelfL = H.createBookshelf(tracker, { width: 1.38, height: 2.52, depth: 0.46 });
  libShelfL.position.set(-13.35, 0, -4.96);
  const libShelfR = H.createBookshelf(tracker, { width: 1.26, height: 1.56, depth: 0.44 });
  libShelfR.position.set(-7.48, 0, -4.96);
  group.add(libShelfL, libShelfR);

  // 东门石阶拱门（前往演武训练场）
  const fieldPortalArch = buildGothicPortalArch({
    x: 21.1, z: 0.4, rotY: -Math.PI * 0.5, width: 2.2, height: 3.9, glowColor: 0x38bdf8, isOpenBlue: true,
  });
  const portalArchHalos = [cloisterPortalArch.haloMat, dormPortalArch.haloMat, libraryPortalArch.haloMat, fieldPortalArch.haloMat];

  // =========================================================================
  // 【阶段 2：再精细化】定制程序化 CanvasTexture、四分院挂旗、吊灯、长餐桌阵列、
  //                   「布丁圣地」甜品吧台、「巴依异国香料热锅台」与砖石大壁炉
  // =========================================================================

  // 2.1 定制程序化 CanvasTexture #1：纯无字粉笔手绘美食插画黑板（焦糖布丁塔 / 香料热锅 / 红茶杯 / 雪晶星饰）
  const blackboardTex = makeCanvasTexture(1024, 1024, (c, w, h) => {
    c.save();
    c.scale(2, 2);
    const lw = 512, lh = 512;
    const bg = c.createLinearGradient(0, 0, lw, lh);
    bg.addColorStop(0, '#112620');
    bg.addColorStop(0.55, '#173128');
    bg.addColorStop(1, '#0e1f19');
    c.fillStyle = bg;
    c.fillRect(0, 0, lw, lh);

    // 细腻粉笔拭痕
    for (let i = 0; i < 260; i++) {
      const gx = ((i * 73) % lw);
      const gy = ((i * 137) % lh);
      c.fillStyle = 'rgba(240, 248, 242, 0.025)';
      c.fillRect(gx, gy, 18, 3.5);
    }

    // 手绘双层粉笔花边边框
    c.strokeStyle = 'rgba(253, 230, 138, 0.92)';
    c.lineWidth = 4;
    c.strokeRect(18, 18, lw - 36, lh - 36);
    c.strokeStyle = 'rgba(248, 250, 252, 0.52)';
    c.lineWidth = 2;
    c.strokeRect(28, 28, lw - 56, lh - 56);

    const drawChalkStar = (sx, sy, rOut, rIn, pts, col) => {
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < pts * 2; i++) {
        const r = i % 2 === 0 ? rOut : rIn;
        const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI * 0.5;
        if (i === 0) c.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
        else c.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
      }
      c.closePath();
      c.fill();
    };

    const hasFS = Boolean(H && typeof H.drawFantasyScript === 'function');
    const drawChalkSquiggle = (x0, y, len, lwLine, col, phase) => {
      if (hasFS) {
        H.drawFantasyScript(c, x0, y, len, {
          size: lwLine >= 3 ? 17 : 12.5,
          color: col,
          accentColor: '#fef08a',
          align: 'left',
          seed: Math.round(phase * 100 + y),
          density: 0.84,
        });
        return;
      }
      c.strokeStyle = col;
      c.lineWidth = lwLine;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x0, y);
      for (let x = x0; x < x0 + len; x += 14) {
        c.lineTo(x + 7, y - 2.6 + Math.sin(x * 0.22 + phase) * 2.2);
        c.lineTo(x + 14, y);
      }
      c.stroke();
    };

    // 顶部提瓦特/枫丹风粉笔花体横幅与波浪分隔线（零汉字/拉丁字）
    if (hasFS) {
      H.drawFantasyScript(c, lw * 0.5, 68, lw - 120, {
        size: 24, color: '#fff5b8', accentColor: '#fcd34d', align: 'center', seed: 3501, density: 0.78, withFlourish: true, glowColor: 'rgba(254, 240, 138, 0.45)',
      });
    } else {
      drawChalkStar(lw * 0.5, 68, 22, 8.5, 8, '#fff5b8');
    }
    c.strokeStyle = '#fcd34d';
    c.lineWidth = 2.6;
    c.beginPath();
    for (let x = 56; x <= lw - 56; x += 12) {
      const y = 104 + Math.sin(x * 0.14) * 3.5;
      if (x === 56) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();

    // 手绘焦糖布丁简笔画 + 右侧波纹装饰线
    const px = 112, py = 186;
    c.strokeStyle = '#fde047';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(px - 36, py + 24);
    c.lineTo(px + 36, py + 24);
    c.lineTo(px + 24, py - 18);
    c.lineTo(px - 24, py - 18);
    c.closePath();
    c.stroke();
    c.strokeStyle = '#fb923c';
    c.beginPath();
    c.ellipse(px, py - 18, 24, 9, 0, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#fca5a5';
    c.beginPath();
    c.arc(px, py - 32, 7, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(248, 250, 252, 0.65)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(px, py + 28, 48, 10, 0, 0, Math.PI * 2);
    c.stroke();
    drawChalkSquiggle(186, 166, 242, 3.2, '#fde047', 0.4);
    drawChalkSquiggle(186, 198, 198, 2.2, '#fef9c3', 1.6);

    // 手绘热香料炖锅与袅袅热气 + 右侧波纹装饰线
    const cx = 112, cy = 294;
    c.strokeStyle = '#fdba74';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx, cy + 4, 34, 0, Math.PI);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.moveTo(cx - 44, cy + 4);
    c.lineTo(cx + 44, cy + 4);
    c.stroke();
    [-16, 0, 16].forEach((ox, si) => {
      c.strokeStyle = 'rgba(255, 237, 213, 0.78)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(cx + ox, cy - 6);
      c.quadraticCurveTo(cx + ox + (si % 2 === 0 ? 8 : -8), cy - 20, cx + ox, cy - 34);
      c.stroke();
    });
    drawChalkSquiggle(186, 274, 234, 3.2, '#fdba74', 2.4);
    drawChalkSquiggle(186, 306, 186, 2.2, '#ffedd5', 3.5);

    // 底部手绘热红茶杯 + 冰蓝粉笔六瓣雪晶星阵花边（零文字）
    c.strokeStyle = '#7dd3fc';
    c.lineWidth = 2.2;
    c.strokeRect(42, 368, lw - 84, 104);
    for (let k = 0; k < 3; k++) {
      const sx = 128 + k * 128;
      const sy = 420;
      c.strokeStyle = k === 1 ? '#bae6fd' : '#fde68a';
      c.lineWidth = 2.2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(sx + Math.cos(a) * 22, sy + Math.sin(a) * 22);
        c.stroke();
      }
      c.beginPath();
      c.arc(sx, sy, 10, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  });

  // 2.3 定制程序化 CanvasTexture #3：诺艾儿与希尔维亚的「水冰魔导作业草稿纸」（纯法阵图解 + 无字抽象手写波纹 + 布丁小涂鸦）
  const homeworkDraftTex = makeCanvasTexture(512, 384, (c, w, h) => {
    // 暖羊皮纸底色
    c.fillStyle = '#f8f0dc';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d6c39c';
    c.lineWidth = 6;
    c.strokeRect(6, 6, w - 12, h - 12);

    // 横向草稿暗线
    c.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    c.lineWidth = 1.5;
    for (let y = 44; y < h - 20; y += 28) {
      c.beginPath(); c.moveTo(22, y); c.lineTo(w - 22, y); c.stroke();
    }

    // 左侧：冰蓝手绘水冰魔导法阵与凝结拓扑图
    const mcx = 138, mcy = 186;
    c.strokeStyle = '#1d4ed8';
    c.lineWidth = 2.6;
    c.beginPath(); c.arc(mcx, mcy, 88, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(mcx, mcy, 68, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#0284c7';
    c.lineWidth = 2;
    // 六芒星晶格
    for (let t = 0; t < 2; t++) {
      c.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 - Math.PI * 0.5 + t * Math.PI;
        const x = mcx + Math.cos(a) * 66;
        const y = mcy + Math.sin(a) * 66;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      c.stroke();
    }
    // 法阵中心水滴霜符
    c.fillStyle = '#38bdf8';
    c.beginPath(); c.arc(mcx, mcy, 12, 0, Math.PI * 2); c.fill();

    // 右侧：提瓦特/枫丹风蓝墨手写魔导公式花体草稿（零汉字/拉丁字）
    if (H && typeof H.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(c, 254, 42, 226, 186, {
        size: 13.5,
        lineHeight: 28,
        lines: 5,
        color: '#334155',
        titleColor: '#1e3a8a',
        accentColor: '#0369a1',
        seed: 3560,
        withHeader: true,
        withDivider: true,
        withInitialCrest: false,
        withWaxSeal: false,
      });
    }

    // 淡茶杯渍痕（靠窗一边喝茶一边写作业的生活感！）
    c.strokeStyle = 'rgba(180, 83, 9, 0.22)';
    c.lineWidth = 5;
    c.beginPath(); c.arc(432, 74, 34, 0, Math.PI * 2); c.stroke();

    // 右下角彩蛋：诺艾儿偷偷画的小焦糖布丁涂鸦 + 绯红花体小附注
    const dx = 392, dy = 316;
    c.fillStyle = '#facc15';
    c.beginPath();
    c.moveTo(dx - 30, dy + 24);
    c.lineTo(dx + 30, dy + 24);
    c.lineTo(dx + 20, dy - 14);
    c.lineTo(dx - 20, dy - 14);
    c.closePath();
    c.fill();
    c.strokeStyle = '#92400e';
    c.lineWidth = 2.2;
    c.stroke();
    c.fillStyle = '#b45309';
    c.beginPath(); c.ellipse(dx, dy - 13, 21, 9, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ef4444';
    c.beginPath(); c.arc(dx, dy - 26, 6, 0, Math.PI * 2); c.fill();
    if (H && typeof H.drawFantasyScript === 'function') {
      H.drawFantasyScript(c, 258, 326, 98, { size: 12.5, color: '#be123c', accentColor: '#e11d48', align: 'left', seed: 3577, density: 0.84 });
    }
  });

  // 柔和暖金径向羽化光点贴图（替代生硬大菱形纸片，细腻如午后暖尘星光）
  const goldenStarTex = makeCanvasTexture(128, 128, (c, w, h) => {
    const cx = w * 0.5, cy = h * 0.5;
    c.clearRect(0, 0, w, h);
    const rg = c.createRadialGradient(cx, cy, 1, cx, cy, 56);
    rg.addColorStop(0.0, 'rgba(255, 252, 232, 0.96)');
    rg.addColorStop(0.24, 'rgba(255, 232, 148, 0.72)');
    rg.addColorStop(0.55, 'rgba(245, 184, 72, 0.22)');
    rg.addColorStop(1.0, 'rgba(245, 158, 11, 0)');
    c.fillStyle = rg;
    c.beginPath();
    c.arc(cx, cy, 56, 0, Math.PI * 2);
    c.fill();
  });

  // 2.5 三盏温暖黄铜烛火吊灯（高度微调至 y = 6.18, radius = 1.38，压柔底部水晶垂坠高光防止裁剪至 (255,255,255)！）
  const chandeliers = [];
  const tmpChMat = new THREE.Matrix4();
  const tmpChPos = new THREE.Vector3();
  const tmpChQuat = new THREE.Quaternion();
  const tmpChScale = new THREE.Vector3();
  [-10.5, 0.0, 10.5].forEach((cx) => {
    const ch = H.createChandelier(tracker, { radius: 1.38, candles: 10, withLight: true });
    // 柔化水晶棱镜高光色与底部主垂坠尺寸，保留冰蓝宝石折射且杜绝死白过曝
    if (ch.crystalMat && ch.crystalMat.uniforms) {
      const u = ch.crystalMat.uniforms;
      if (u.uRimColor) u.uRimColor.value.setHex(0x8eb8e2);
      if (u.uWarmGlint) u.uWarmGlint.value.setHex(0xc8a468);
      if (u.uCoreColor) u.uCoreColor.value.setHex(0x2662c4);
      if (u.uOpacity) u.uOpacity.value = 0.76;
    }
    ch.group.traverse((obj) => {
      if (obj && obj.isInstancedMesh && obj.material === ch.crystalMat && obj.count > 0) {
        const lastIdx = obj.count - 1;
        obj.getMatrixAt(lastIdx, tmpChMat);
        tmpChMat.decompose(tmpChPos, tmpChQuat, tmpChScale);
        if (tmpChPos.y < -0.60) {
          tmpChScale.set(1.42, 1.56, 1.42);
          tmpChMat.compose(tmpChPos, tmpChQuat, tmpChScale);
          obj.setMatrixAt(lastIdx, tmpChMat);
          obj.instanceMatrix.needsUpdate = true;
        }
      }
    });
    ch.group.position.set(cx, 6.18, -0.35);
    group.add(ch.group);
    chandeliers.push(ch);
  });
  const houseBanners = [];

  // 2.6 今日特供无字粉笔插画黑板画架（精修为 2.02m 车旋红木 A 字学院画架 + 鎏金角花 + 精致粉笔擦与鹅颈灯，告别粗大 2.5m 方木柱！）
  const blackboardGroup = new THREE.Group();
  blackboardGroup.position.set(-5.65, 0, -3.15);
  blackboardGroup.rotation.y = 0.20;
  const bbFrameW = 1.56, bbFrameH = 1.14;
  const bbCenterY = 1.32;
  const bbPostProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.036, 0.08),
    new THREE.Vector2(0.046, 0.14),
    new THREE.Vector2(0.034, 0.24),
    new THREE.Vector2(0.032, 1.84),
    new THREE.Vector2(0.044, 1.90),
    new THREE.Vector2(0.028, 1.97),
    new THREE.Vector2(0.002, 2.02),
  ];
  const bbPostGeo = tracker.geo(new THREE.LatheGeometry(bbPostProfile, 12));
  const bbPostL = new THREE.Mesh(bbPostGeo, darkOakMat);
  bbPostL.position.set(-bbFrameW * 0.5 - 0.02, 0, 0);
  bbPostL.rotation.z = -0.04;
  const bbPostR = new THREE.Mesh(bbPostGeo, darkOakMat);
  bbPostR.position.set(bbFrameW * 0.5 + 0.02, 0, 0);
  bbPostR.rotation.z = 0.04;
  const bbBackLegGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 1.88, 10));
  const bbBackLegL = new THREE.Mesh(bbBackLegGeo, darkOakMat);
  bbBackLegL.position.set(-bbFrameW * 0.46, 0.90, -0.34);
  bbBackLegL.rotation.x = 0.28;
  const bbBackLegR = bbBackLegL.clone();
  bbBackLegR.position.x = bbFrameW * 0.46;
  // 底部稳定横档 + 两侧黄铜剪刀限位链杆
  const bbLowerBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, bbFrameW + 0.06, 8)), honeyOakMat);
  bbLowerBar.rotation.z = Math.PI * 0.5;
  bbLowerBar.position.set(0, 0.34, 0);
  [-1, 1].forEach((side) => {
    const stay = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6)), brassMat);
    stay.rotation.x = Math.PI * 0.5;
    stay.position.set(side * (bbFrameW * 0.48), 0.46, -0.22);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 10, 8)), brassMat);
    finial.position.set(side * (bbFrameW * 0.5 - 0.04), 2.02, 0);
    blackboardGroup.add(stay, finial);
  });
  const bbBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bbFrameW, bbFrameH, 0.068)), darkOakMat);
  bbBoard.position.set(0, bbCenterY, 0);
  const bbGoldFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bbFrameW - 0.06, bbFrameH - 0.06, 0.074)), brassMat);
  bbGoldFrame.position.set(0, bbCenterY, 0);
  const bbFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: blackboardTex,
    emissiveMap: blackboardTex,
    emissive: new THREE.Color(0xffe4b0),
    emissiveIntensity: 0.14,
    roughness: 0.62,
    metalness: 0.05,
  }));
  const bbFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bbFrameW - 0.12, bbFrameH - 0.12)), bbFaceMat);
  bbFace.name = 'cafeteria_chalk_board_art';
  bbFace.position.set(0, bbCenterY, 0.040);
  const bbTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bbFrameW + 0.08, 0.058, 0.16)), honeyOakMat);
  bbTray.position.set(0, 0.72, 0.09);
  const bbTrayLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bbFrameW + 0.08, 0.022, 0.018)), brassMat);
  bbTrayLip.position.set(0, 0.752, 0.164);
  // 托盘上的彩色粉笔与实木毛毡粉笔擦
  [0xfef08a, 0x7dd3fc, 0xfdba74].forEach((cc, i) => {
    const chalk = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.095, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: cc, roughness: 0.9 }))
    );
    chalk.rotation.z = Math.PI * 0.5;
    chalk.position.set(-0.34 + i * 0.14, 0.760, 0.12);
    blackboardGroup.add(chalk);
  });
  const eraserWood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.026, 0.054)), honeyOakMat);
  eraserWood.position.set(0.36, 0.774, 0.115);
  const eraserFelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.016, 0.054)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.95 })));
  eraserFelt.position.set(0.36, 0.756, 0.115);
  // 顶部复古黄铜鹅颈壁灯（随画架高度优雅降至 y = 1.98..2.06m）
  const bbArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.92, 0.02),
    new THREE.Vector3(0, 2.08, 0.16),
    new THREE.Vector3(0, 2.05, 0.30),
    new THREE.Vector3(0, 1.98, 0.31),
  ]);
  const bbLampArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bbArmCurve, 12, 0.014, 7, false)), brassMat);
  const bbLampShade = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.026, 0.105),
    new THREE.Vector2(0.048, 0.070),
    new THREE.Vector2(0.120, 0.018),
    new THREE.Vector2(0.155, 0.0),
  ], 16)), brassMat);
  bbLampShade.position.set(0, 1.91, 0.31);
  const bbBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffebb8,
    emissive: new THREE.Color(0xffbd59),
    emissiveIntensity: 1.15,
  }));
  const bbBulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 10, 10)), bbBulbMat);
  bbBulb.position.set(0, 1.91, 0.31);
  const bbLampHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd27d,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bbLampHalo = new THREE.Sprite(bbLampHaloMat);
  bbLampHalo.position.set(0, 1.90, 0.32);
  bbLampHalo.scale.set(0.84, 0.84, 1);

  blackboardGroup.add(bbPostL, bbPostR, bbBackLegL, bbBackLegR, bbLowerBar, bbBoard, bbGoldFrame, bbFace, bbTray, bbTrayLip, eraserWood, eraserFelt, bbLampArm, bbLampShade, bbBulb, bbLampHalo);
  group.add(blackboardGroup);

  // =========================================================================
  // 2.7 美食地标 ①：「布丁圣地」3A 焦糖布丁塔 + 雪瓷浮雕甜品吧台（x = -1.6, z = -3.2，台面精确校准 0.96m 齐平取餐台，布丁塔 0.58x 皇家甜点黄金比例！）
  // =========================================================================
  const puddingBarGroup = new THREE.Group();
  puddingBarGroup.position.set(-1.6, 0, -3.2);

  // 雪瓷卡拉拉大理石吧台基座 + 浮雕壁柱 + 哥特尖拱石雕面板 + 倒角厚卡拉拉大理石台面与前缘圆弧线脚
  const barPlinthStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.36, 0.09, 1.48)), darkOakMat);
  barPlinthStep.position.y = 0.045;
  const barBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.26, 0.08, 1.40)), porcelainStoneMat);
  barBase.position.y = 0.13;
  const barBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.14, 0.67, 1.28)), marbleCreamMat);
  barBody.position.y = 0.505;
  barBody.castShadow = true;
  barBody.receiveShadow = true;
  const barCrownMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.30, 0.048, 1.42)), porcelainStoneMat);
  barCrownMold.position.y = 0.855;

  // 倒角卡拉拉大理石台面（顶面精确 y = 0.960m，与右侧取餐台严格齐平并匹配 1.65m 主角人体工学！）
  const pbW = 2.18;
  const pbD = 0.76;
  const pbC = 0.042;
  const pbShape = new THREE.Shape();
  pbShape.moveTo(-pbW + pbC, -pbD);
  pbShape.lineTo(pbW - pbC, -pbD);
  pbShape.lineTo(pbW, -pbD + pbC);
  pbShape.lineTo(pbW, pbD - pbC);
  pbShape.lineTo(pbW - pbC, pbD);
  pbShape.lineTo(-pbW + pbC, pbD);
  pbShape.lineTo(-pbW, pbD - pbC);
  pbShape.lineTo(-pbW, -pbD + pbC);
  pbShape.closePath();
  const barTopGeo = tracker.geo(new THREE.ExtrudeGeometry(pbShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.015,
    bevelSegments: 2,
  }));
  barTopGeo.rotateX(-Math.PI * 0.5);
  const btPos = barTopGeo.attributes.position;
  const btUv = barTopGeo.attributes.uv;
  if (btPos && btUv) {
    for (let i = 0; i < btPos.count; i++) {
      btUv.setXY(i, ((btPos.getX(i) + pbW) / (pbW * 2)) * 3.0, ((btPos.getZ(i) + pbD) / (pbD * 2)) * 1.1);
    }
    btUv.needsUpdate = true;
  }
  // y = 0.892 => 底面 0.880, 顶面精确 0.892 + 0.056 + 0.012 = 0.960m！
  const barCounterTop = new THREE.Mesh(barTopGeo, marbleCounterTopMat);
  barCounterTop.position.y = 0.892;
  barCounterTop.receiveShadow = true;

  // 前缘古典倒角圆弧石线脚（Beveled Ogee Front Molding + 归一化卡拉拉石脉 UV）
  const barFrontMoldShape = new THREE.Shape();
  barFrontMoldShape.moveTo(0.0, 0.0);
  barFrontMoldShape.lineTo(0.032, 0.008);
  barFrontMoldShape.quadraticCurveTo(0.044, 0.024, 0.028, 0.038);
  barFrontMoldShape.lineTo(0.038, 0.056);
  barFrontMoldShape.lineTo(0.0, 0.056);
  barFrontMoldShape.closePath();
  const barFrontMoldGeo = tracker.geo(new THREE.ExtrudeGeometry(barFrontMoldShape, {
    depth: 4.36,
    bevelEnabled: false,
    curveSegments: 8,
  }));
  barFrontMoldGeo.rotateY(Math.PI * 0.5);
  barFrontMoldGeo.translate(-2.18, 0.884, 0.758);
  const bfmPos = barFrontMoldGeo.attributes.position;
  const bfmUv = barFrontMoldGeo.attributes.uv;
  if (bfmPos && bfmUv) {
    for (let i = 0; i < bfmPos.count; i++) {
      bfmUv.setXY(i, ((bfmPos.getX(i) + 2.18) / 4.36) * 3.0, ((bfmPos.getY(i) - 0.884) / 0.056) * 0.14);
    }
    bfmUv.needsUpdate = true;
  }
  const barFrontMold = new THREE.Mesh(barFrontMoldGeo, marbleCounterTopMat);

  const barTopGoldRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.40, 0.020, 1.54)), brassMat);
  barTopGoldRim.position.y = 0.874;
  puddingBarGroup.add(barPlinthStep, barBase, barBody, barCrownMold, barCounterTop, barFrontMold, barTopGoldRim);

  // 吧台正面雪瓷雕花分隔壁柱 + 三格哥特尖拱浮雕石框 + 鎏金四叶花饰
  const cPilGeo = tracker.geo(new THREE.BoxGeometry(0.13, 0.65, 0.085));
  const cPilCapGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.052, 0.115));
  [-1.96, -0.65, 0.65, 1.96].forEach((px) => {
    const pil = new THREE.Mesh(cPilGeo, porcelainWhiteMat);
    pil.position.set(px, 0.505, 0.65);
    const pCap = new THREE.Mesh(cPilCapGeo, porcelainStoneMat);
    pCap.position.set(px, 0.815, 0.655);
    const pFoot = new THREE.Mesh(cPilCapGeo, porcelainStoneMat);
    pFoot.position.set(px, 0.195, 0.655);
    puddingBarGroup.add(pil, pCap, pFoot);
  });

  const counterArchOuter = new THREE.Shape();
  counterArchOuter.moveTo(-0.52, -0.25);
  counterArchOuter.lineTo(0.52, -0.25);
  counterArchOuter.lineTo(0.52, 0.25);
  counterArchOuter.lineTo(-0.52, 0.25);
  counterArchOuter.closePath();
  const counterArchHole = new THREE.Path();
  counterArchHole.moveTo(-0.40, -0.18);
  counterArchHole.lineTo(-0.40, 0.03);
  counterArchHole.quadraticCurveTo(-0.40, 0.15, 0, 0.195);
  counterArchHole.quadraticCurveTo(0.40, 0.15, 0.40, 0.03);
  counterArchHole.lineTo(0.40, -0.18);
  counterArchHole.closePath();
  counterArchOuter.holes.push(counterArchHole);
  const counterReliefGeo = tracker.geo(new THREE.ExtrudeGeometry(counterArchOuter, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  const counterMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));
  [-1.305, 0, 1.305].forEach((px) => {
    const relief = new THREE.Mesh(counterReliefGeo, porcelainWhiteMat);
    relief.position.set(px, 0.505, 0.635);
    const goldEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.53, 0.016)), brassMat);
    goldEdge.position.set(px, 0.505, 0.634);
    const med = new THREE.Mesh(counterMedallionGeo, brassMat);
    med.scale.set(1.0, 1.32, 0.35);
    med.position.set(px, 0.495, 0.655);
    puddingBarGroup.add(goldEdge, relief, med);
  });

  // 四角雕花黄铜细柱（带底座法兰盘 + 柱头冠 + 弧形鎏金卷草角托 + 橡果顶饰）完整承托顶部檐框（顶梁降至 2.44m 比例舒展！）
  const postFlangeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.088, 0.022),
    new THREE.Vector2(0.066, 0.050),
    new THREE.Vector2(0.048, 0.088),
    new THREE.Vector2(0.038, 0.115),
  ], 14));
  const postCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.056, 0.042),
    new THREE.Vector2(0.076, 0.078),
    new THREE.Vector2(0.070, 0.100),
  ], 14));
  const barPostGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 1.38, 12));
  const spandrelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.26, 0),
    new THREE.Vector3(0.10, -0.10, 0),
    new THREE.Vector3(0.26, 0, 0),
  ]);
  const spandrelGeo = tracker.geo(new THREE.TubeGeometry(spandrelCurve, 10, 0.014, 7, false));
  const canopyFinialGeo = tracker.geo(new THREE.SphereGeometry(0.042, 10, 8));
  [[-2.00, -0.58], [2.00, -0.58], [-2.00, 0.58], [2.00, 0.58]].forEach(([cx, cz]) => {
    const flange = new THREE.Mesh(postFlangeGeo, brassMat);
    flange.position.set(cx, 0.960, cz);
    const col = new THREE.Mesh(barPostGeo, brassMat);
    col.position.set(cx, 1.66, cz);
    const cap = new THREE.Mesh(postCapGeo, brassMat);
    cap.position.set(cx, 2.31, cz);
    const spandrel = new THREE.Mesh(spandrelGeo, brassMat);
    spandrel.position.set(cx, 2.38, cz);
    if (cx > 0) spandrel.scale.x = -1;
    const finial = new THREE.Mesh(canopyFinialGeo, brassMat);
    finial.scale.set(0.85, 1.35, 0.85);
    finial.position.set(cx, 2.54, cz);
    puddingBarGroup.add(flange, col, cap, spandrel, finial);
  });

  // 顶部四边闭合胡桃木+黄铜檐梁（完整框接前后四柱）
  const canopyBeamFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.16, 0.11, 0.11)), darkOakMat);
  canopyBeamFront.position.set(0, 2.44, 0.58);
  const canopyBeamBack = canopyBeamFront.clone();
  canopyBeamBack.position.z = -0.58;
  const canopySideGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.11, 1.28));
  const canopySideL = new THREE.Mesh(canopySideGeo, darkOakMat);
  canopySideL.position.set(-2.00, 2.44, 0);
  const canopySideR = canopySideL.clone();
  canopySideR.position.x = 2.00;
  const canopyGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.20, 0.026, 0.13)), brassMat);
  canopyGoldTrim.position.set(0, 2.385, 0.58);
  puddingBarGroup.add(canopyBeamFront, canopyBeamBack, canopySideL, canopySideR, canopyGoldTrim);

  // 无顶框超低矮晶莹斜角防尘玻璃围沿（严控 y = 0.96..1.08）
  const glassCaseMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf8fdff,
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const sneezeGuardFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.86, 0.12)), glassCaseMat);
  sneezeGuardFront.position.set(0, 1.02, 0.58);
  sneezeGuardFront.rotation.x = -0.10;
  const sneezeGuardRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.88, 0.015, 0.020)), brassMat);
  sneezeGuardRail.position.set(0, 0.968, 0.584);
  puddingBarGroup.add(sneezeGuardFront, sneezeGuardRail);

  // 核心雕塑：3A 级「三层黄金焦糖鸡蛋布丁塔」（柔嫩高分段倒角 Lathe + 深琥珀焦糖柔顺垂流 + 多瓣奶油旋纹 + 薄荷浆果）
  const custardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfbe07e,
    emissive: new THREE.Color(0xd98a18),
    emissiveIntensity: 0.13,
    roughness: 0.18,
    metalness: 0.01,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  }));
  const caramelMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x5c2408,
    emissive: new THREE.Color(0x3b1504),
    emissiveIntensity: 0.06,
    roughness: 0.08,
    metalness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  }));
  const creamMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffdf6,
    emissive: new THREE.Color(0xfef3c7),
    emissiveIntensity: 0.06,
    roughness: 0.44,
  }));
  const cherryMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc81e28,
    emissive: new THREE.Color(0x7f1d1d),
    emissiveIntensity: 0.16,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  }));
  const blueberryMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x26356b,
    roughness: 0.24,
    clearcoat: 0.72,
  }));
  const mintLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x227848,
    roughness: 0.48,
    side: THREE.DoubleSide,
  }));

  // 共享精雕薄荷尖叶片与多瓣奶油旋纹几何体
  const mintShape = new THREE.Shape();
  mintShape.moveTo(0, 0);
  mintShape.quadraticCurveTo(0.022, 0.020, 0.018, 0.052);
  mintShape.quadraticCurveTo(0.008, 0.072, 0, 0.082);
  mintShape.quadraticCurveTo(-0.008, 0.072, -0.018, 0.052);
  mintShape.quadraticCurveTo(-0.022, 0.020, 0, 0);
  const mintLeafGeo = tracker.geo(new THREE.ExtrudeGeometry(mintShape, { depth: 0.003, bevelEnabled: false }));

  // 辅助构建一朵多瓣花嘴挤出的立体鲜奶油旋纹花
  function buildWhippedRosette(scale = 1.0) {
    const rg = new THREE.Group();
    const coreProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.048, 0.0),
      new THREE.Vector2(0.044, 0.018),
      new THREE.Vector2(0.032, 0.036),
      new THREE.Vector2(0.016, 0.054),
      new THREE.Vector2(0.002, 0.070),
    ];
    const swirlCore = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(coreProfile, 14)), creamMat);
    rg.add(swirlCore);
    const lobeGeo = tracker.geo(new THREE.SphereGeometry(0.024, 8, 6));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lobe = new THREE.Mesh(lobeGeo, creamMat);
      lobe.scale.set(1.1, 0.68, 0.9);
      lobe.position.set(Math.cos(a) * 0.028, 0.018 + (i % 2) * 0.005, Math.sin(a) * 0.028);
      lobe.rotation.y = -a;
      rg.add(lobe);
    }
    rg.scale.setScalar(scale);
    return rg;
  }

  // 辅助构建 3A 级柔嫩焦糖鸡蛋布丁（32 段柔和倒角 Lathe + 有机波浪裙边 + 贴壁自然垂流焦糖 + 多瓣奶油与薄荷浆果）
  function buildCaramelPudding({ topR, botR, h, withCherry = true, creamCount = 8, isHero = false }) {
    const pg = new THREE.Group();

    // 1. 柔嫩鸡蛋布丁本体：32 段高分段柔和倒角 LatheGeometry（丰润微鼓布丁曲线，告别塑料交通锥！）
    const bodyProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(botR * 0.96, 0.0),
      new THREE.Vector2(botR * 1.00, h * 0.05),
      new THREE.Vector2(botR * 0.985, h * 0.16),
      new THREE.Vector2(botR * 0.90 + topR * 0.10, h * 0.42),
      new THREE.Vector2(botR * 0.45 + topR * 0.55, h * 0.72),
      new THREE.Vector2(topR * 1.03, h * 0.88),
      new THREE.Vector2(topR * 0.96, h * 0.965),
      new THREE.Vector2(topR * 0.80, h * 1.00),
      new THREE.Vector2(0.002, h * 1.005),
    ];
    const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bodyProfile, 32)), custardMat);
    pg.add(body);

    // 2. 顶部柔光焦糖顶盖（紧贴布丁圆润肩部的薄釉面 LatheGeometry）
    const glazeProfile = [
      new THREE.Vector2(topR * 1.035, h * 0.84),
      new THREE.Vector2(topR * 1.038, h * 0.89),
      new THREE.Vector2(topR * 0.97, h * 0.975),
      new THREE.Vector2(topR * 0.80, h * 1.012),
      new THREE.Vector2(0.002, h * 1.022),
    ];
    const glazeCap = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(glazeProfile, 32)), caramelMat);
    pg.add(glazeCap);

    // 3. 精准贴合布丁真实曲面的光滑有机波浪焦糖淋面（无直棍流挂，底部自然圆润收弧呈液滴张力感！）
    function samplePuddingWallR(fracH) {
      const f = Math.max(0.05, Math.min(0.96, fracH));
      if (f <= 0.42) {
        const u = (f - 0.16) / 0.26;
        return botR * 0.985 * (1 - u) + (botR * 0.90 + topR * 0.10) * u;
      }
      if (f <= 0.72) {
        const u = (f - 0.42) / 0.30;
        return (botR * 0.90 + topR * 0.10) * (1 - u) + (botR * 0.45 + topR * 0.55) * u;
      }
      if (f <= 0.88) {
        const u = (f - 0.72) / 0.16;
        return (botR * 0.45 + topR * 0.55) * (1 - u) + (topR * 1.03) * u;
      }
      const u = (f - 0.88) / 0.085;
      return topR * 1.03 * (1 - u) + topR * 0.96 * u;
    }

    const skirtSegs = 48;
    const skirtRows = 10;
    const skirtGeo = tracker.geo(new THREE.CylinderGeometry(topR * 1.032, botR * 0.96, h * 0.30, skirtSegs, skirtRows, true));
    const sPos = skirtGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const vx = sPos.getX(i);
      const vy = sPos.getY(i);
      const vz = sPos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const tDown = Math.max(0, Math.min(1, 0.5 - vy / (h * 0.30)));
      // 多谐波有机波浪垂流淋面：平滑饱满、长短自然错落
      const lobe = 0.48
        + 0.22 * Math.sin(ang * 5.0 + 0.4)
        + 0.15 * Math.cos(ang * 8.0 - 0.7)
        + 0.09 * Math.sin(ang * 3.0 + 1.3);
      const yWorld = h * 0.90 - tDown * h * (0.11 + 0.22 * lobe);
      const baseR = samplePuddingWallR(yWorld / h);
      // 液滴前缘微胀蓄珠 + 底边平滑贴回布丁外壁，杜绝浮空硬切边
      const lipSwell = Math.sin(tDown * Math.PI) * Math.min(0.011, topR * 0.028);
      const edgeTuck = tDown > 0.88 ? (1.0 - (tDown - 0.88) / 0.12) * 0.004 : 0.004;
      const wallR = baseR + edgeTuck + lipSwell;
      sPos.setXYZ(i, Math.cos(ang) * wallR, yWorld, Math.sin(ang) * wallR);
    }
    sPos.needsUpdate = true;
    skirtGeo.computeVertexNormals();
    const caramelSkirt = new THREE.Mesh(skirtGeo, caramelMat);
    pg.add(caramelSkirt);

    // 4. 有机圆润焦糖光泽水滴珠（贴壁扁圆泪滴顺沿波浪尖点缀，彻底取代僵硬竖直糖浆棍！）
    if (topR >= 0.16) {
      const dropProfile = [
        new THREE.Vector2(0.001, 0.000),
        new THREE.Vector2(0.55, 0.14),
        new THREE.Vector2(0.82, 0.34),
        new THREE.Vector2(0.68, 0.62),
        new THREE.Vector2(0.32, 0.86),
        new THREE.Vector2(0.001, 1.00),
      ];
      const dropGeo = tracker.geo(new THREE.LatheGeometry(dropProfile, 12));
      const dropCount = isHero ? 5 : 7;
      for (let i = 0; i < dropCount; i++) {
        const a = (i / dropCount) * Math.PI * 2 + 0.24;
        const lobe = 0.48
          + 0.22 * Math.sin(a * 5.0 + 0.4)
          + 0.15 * Math.cos(a * 8.0 - 0.7)
          + 0.09 * Math.sin(a * 3.0 + 1.3);
        const dropLen = Math.min(0.075, h * (0.14 + 0.05 * (i % 3)));
        const yTip = h * 0.90 - h * (0.11 + 0.22 * lobe);
        const rWall = samplePuddingWallR(yTip / h) + 0.002;
        const drop = new THREE.Mesh(dropGeo, caramelMat);
        const radW = Math.min(0.022, topR * 0.052);
        drop.scale.set(radW, dropLen, radW * 0.58);
        drop.position.set(Math.cos(a) * rWall, yTip - dropLen * 0.32, Math.sin(a) * rWall);
        drop.rotation.y = -a + Math.PI * 0.5;
        pg.add(drop);
      }
    }

    // 5. 顶部多瓣奶油旋纹花环 + 新鲜薄荷叶与红蓝浆果点缀
    if (creamCount > 0) {
      const rosScale = Math.max(0.55, topR * 2.15);
      for (let i = 0; i < creamCount; i++) {
        const a = (i / creamCount) * Math.PI * 2;
        const rad = topR * (isHero ? 0.54 : 0.72);
        const ros = buildWhippedRosette(rosScale * 0.78);
        ros.position.set(Math.cos(a) * rad, h * 1.01, Math.sin(a) * rad);
        pg.add(ros);

        // 间隔点缀蓝莓与鲜绿薄荷叶
        if (i % 2 === 0 && topR >= 0.22) {
          const berryA = a + Math.PI / creamCount;
          const bMesh = new THREE.Mesh(
            tracker.geo(new THREE.SphereGeometry(topR * 0.072, 9, 8)),
            i % 4 === 0 ? cherryMat : blueberryMat
          );
          bMesh.position.set(Math.cos(berryA) * rad, h * 1.035, Math.sin(berryA) * rad);
          pg.add(bMesh);
        }
      }
      if (isHero) {
        const centerRos = buildWhippedRosette(rosScale * 1.48);
        centerRos.position.y = h * 1.015;
        pg.add(centerRos);
      }
    }

    // 6. 顶冠鲜红樱桃、弯弧果蒂与对称舒展的新鲜薄荷双叶
    if (withCherry) {
      const chR = Math.max(0.032, topR * 0.20);
      const cherryY = h * (isHero ? 1.34 : 1.13);
      const cherry = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(chR, 14, 12)), cherryMat);
      cherry.position.y = cherryY;
      pg.add(cherry);
      if (isHero) {
        const stemCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.0, cherryY + chR * 0.7, 0.0),
          new THREE.Vector3(0.025, cherryY + chR * 1.8, 0.01),
          new THREE.Vector3(0.068, cherryY + chR * 2.3, 0.0),
        ]);
        const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0055, 6, false)), mintLeafMat);
        pg.add(stem);
        // 樱桃旁两片舒展的新鲜薄荷叶 + 两颗蓝莓
        [-1, 1].forEach((side) => {
          const mLeaf = new THREE.Mesh(mintLeafGeo, mintLeafMat);
          mLeaf.position.set(side * chR * 0.85, cherryY - chR * 0.45, 0.015);
          mLeaf.rotation.set(1.12, side * 0.48, -side * 0.42);
          mLeaf.scale.setScalar(1.35);
          pg.add(mLeaf);
        });
        [[-0.075, -0.025], [0.068, 0.038]].forEach(([bx, bz]) => {
          const bb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 9, 8)), blueberryMat);
          bb.position.set(bx, cherryY - chR * 0.65, bz);
          pg.add(bb);
        });
      }
    }
    return pg;
  }

  // 雕花银盘层间甜品架底座构造（Lathe 车旋银座 + 卷边鎏金珠环）
  function buildSilverCakePedestal(radius, stemH = 0.04) {
    const sg = new THREE.Group();
    const prof = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(radius * 0.46, 0.0),
      new THREE.Vector2(radius * 0.34, stemH * 0.5),
      new THREE.Vector2(radius * 0.92, stemH),
      new THREE.Vector2(radius * 1.02, stemH + 0.026),
      new THREE.Vector2(radius * 0.99, stemH + 0.038),
      new THREE.Vector2(radius * 0.88, stemH + 0.024),
      new THREE.Vector2(0.002, stemH + 0.022),
    ];
    sg.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(prof, 32)), silverMat));
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius * 1.00, 0.012, 8, 36)), brassMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = stemH + 0.032;
    sg.add(rim);
    return sg;
  }

  // 三层银瓷甜品塔底座（坐落于 0.96m 大理石吧台顶面，整体精炼至 0.58x 皇家甜品展台黄金比例，顶樱桃 ~1.88m 绝非 2.7m 巨兽！）
  const towerRoot = new THREE.Group();
  towerRoot.position.set(0, 0.960, 0.02);
  puddingBarGroup.add(towerRoot);

  const standBase = buildSilverCakePedestal(0.45, 0.105);
  towerRoot.add(standBase);

  // 第一层底座大布丁（y = 0.125）
  const puddingTier1 = buildCaramelPudding({ topR: 0.29, botR: 0.38, h: 0.21, withCherry: false, creamCount: 10 });
  puddingTier1.position.y = 0.125;
  towerRoot.add(puddingTier1);

  const platter2 = buildSilverCakePedestal(0.31, 0.032);
  platter2.position.y = 0.340;
  towerRoot.add(platter2);

  // 第二层中布丁（y = 0.390）
  const puddingTier2 = buildCaramelPudding({ topR: 0.20, botR: 0.265, h: 0.19, withCherry: false, creamCount: 8 });
  puddingTier2.position.y = 0.390;
  towerRoot.add(puddingTier2);

  const platter3 = buildSilverCakePedestal(0.215, 0.030);
  platter3.position.y = 0.585;
  towerRoot.add(platter3);

  // 第三层顶冠：皇家焦糖鸡蛋布丁（执行核心 Q 弹弹性形变动画！）
  const heroCrownPudding = buildCaramelPudding({ topR: 0.145, botR: 0.195, h: 0.22, withCherry: true, creamCount: 6, isHero: true });
  heroCrownPudding.position.y = 0.630;
  towerRoot.add(heroCrownPudding);

  // 外围对称陈列 8 碟精致迷你焦糖布丁（精炼 0.55x 真实甜品碟尺寸 + 银甜品小勺，围绕银底盘留足宽裕净距！）
  const miniSaucerGeo = tracker.geo(new THREE.CylinderGeometry(0.105, 0.074, 0.018, 18));
  const miniSaucerRimGeo = tracker.geo(new THREE.TorusGeometry(0.104, 0.0032, 6, 22));
  miniSaucerRimGeo.rotateX(Math.PI * 0.5);
  const miniCaramelPoolGeo = tracker.geo(new THREE.CylinderGeometry(0.082, 0.082, 0.004, 18));
  const miniSpoonHandleGeo = tracker.geo(new THREE.BoxGeometry(0.008, 0.003, 0.095));
  const miniPuddings = [];
  const miniPuddingCoords = [
    [-0.86, 0.34], [0.86, 0.34],
    [-1.24, 0.30], [1.24, 0.30],
    [-1.60, 0.04], [1.60, 0.04],
    [-1.22, -0.22], [1.22, -0.22],
  ];
  for (let i = 0; i < miniPuddingCoords.length; i++) {
    const [rx, rz] = miniPuddingCoords[i];
    const plate = new THREE.Mesh(miniSaucerGeo, porcelainWhiteMat);
    plate.position.set(rx, 0.969, rz);
    const plateRim = new THREE.Mesh(miniSaucerRimGeo, brassMat);
    plateRim.position.set(rx, 0.978, rz);
    const pool = new THREE.Mesh(miniCaramelPoolGeo, caramelMat);
    pool.position.set(rx, 0.979, rz);
    const mini = buildCaramelPudding({ topR: 0.048, botR: 0.064, h: 0.068, withCherry: true, creamCount: 0 });
    mini.position.set(rx, 0.979, rz);
    const spoon = new THREE.Mesh(miniSpoonHandleGeo, silverMat);
    spoon.position.set(rx + (rx < 0 ? 0.088 : -0.088), 0.974, rz + 0.02);
    spoon.rotation.y = rx < 0 ? -0.28 : 0.28;
    puddingBarGroup.add(plate, plateRim, pool, mini, spoon);
    miniPuddings.push(mini);
  }

  // 大幅压低布丁塔柔光环（移至塔中后方、低 opacity = 0.12，彻底杜绝顶部死白爆光！）
  const puddingGlowSpriteMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const puddingGlowSprite = new THREE.Sprite(puddingGlowSpriteMat);
  puddingGlowSprite.position.set(0, 1.40, -0.16);
  puddingGlowSprite.scale.set(1.38, 1.02, 1);
  puddingBarGroup.add(puddingGlowSprite);

  group.add(puddingBarGroup);

  // =========================================================================
  // 2.8 美食地标 ②：「巴依异国香料热锅台」— 移至实体石墙位 CURRY_X = 5.88（向右 +0.53m 并精炼台宽，石灶左缘 4.402 彻底脱离 x=3.8 白柱柱础 4.36，烟道法兰右缘 6.28 严避右侧彩窗！）
  //     32 段暖香槟锻铜钟形排烟罩 + 铆接法兰吊杆 + 零自相交铸铁拱门与 7 块放射拱券石 + 斜切石斑花岗岩炉面
  // =========================================================================
  const CURRY_X = 5.88;
  const CURRY_Z = -3.35;
  const curryStationGroup = new THREE.Group();
  curryStationGroup.position.set(CURRY_X, 0, CURRY_Z);

  // 深色花岗岩石斑纹理（天然石英、长石与云母微粒，告别纯黑塑料块炉面！）
  const graniteSpeckleTex = makeCanvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#2d333c';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const gx = (i * 79 + (i % 13) * 17) % w;
      const gy = (i * 131 + (i % 11) * 19) % h;
      const sz = 1 + (i % 3);
      const tone = i % 7 === 0 ? 'rgba(218, 224, 232, 0.28)'
        : i % 5 === 0 ? 'rgba(138, 148, 162, 0.24)'
        : i % 3 === 0 ? 'rgba(18, 22, 28, 0.36)'
        : 'rgba(92, 98, 108, 0.22)';
      c.fillStyle = tone;
      c.fillRect(gx, gy, sz, sz);
    }
  }, { repeat: true });
  if (graniteSpeckleTex) graniteSpeckleTex.repeat.set(3, 1.5);

  // 手工烘烤鼓泡烤馕纹理（焦香鼓泡斑点 + 暖融酥油光泽 + 细绿香菜碎）
  const naanBlisterTex = makeCanvasTexture(256, 256, (c, w, h) => {
    const bg = c.createRadialGradient(w * 0.48, h * 0.48, 14, w * 0.5, h * 0.5, w * 0.56);
    bg.addColorStop(0.0, '#f3d9a4');
    bg.addColorStop(0.65, '#e2be7c');
    bg.addColorStop(1.0, '#be8c4a');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // 烘烤深褐焦香鼓泡斑
    const spots = [
      [78, 86, 20, 14], [156, 72, 24, 15], [116, 142, 28, 18],
      [182, 156, 22, 14], [74, 178, 18, 12], [136, 204, 20, 12],
      [126, 62, 14, 10], [58, 128, 16, 12], [198, 114, 15, 11],
    ];
    for (let i = 0; i < spots.length; i++) {
      const [sx, sy, rx, ry] = spots[i];
      const sg = c.createRadialGradient(sx, sy, 2, sx, sy, rx);
      sg.addColorStop(0.0, 'rgba(92, 46, 16, 0.72)');
      sg.addColorStop(0.55, 'rgba(138, 76, 28, 0.42)');
      sg.addColorStop(1.0, 'rgba(196, 142, 72, 0)');
      c.save();
      c.translate(sx, sy);
      c.scale(1, ry / rx);
      c.fillStyle = sg;
      c.beginPath();
      c.arc(0, 0, rx, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    // 细碎翠绿香菜点缀
    for (let i = 0; i < 28; i++) {
      c.fillStyle = i % 2 === 0 ? '#2f7a46' : '#409154';
      c.fillRect(42 + ((i * 53) % 172), 42 + ((i * 79) % 172), 4 + (i % 3), 2 + (i % 3));
    }
  });

  // 柔光窑砖火膛内壁贴图（暖火映照古砖纹理 + 底部炭火柔暖晕光，彻底消除死黑方形黑洞！）
  const fireboxBrickGlowTex = makeCanvasTexture(256, 256, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#2a1d18');
    bg.addColorStop(0.45, '#4c281b');
    bg.addColorStop(0.80, '#7c3618');
    bg.addColorStop(1.0, '#b24b18');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    const rows = 8;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const off = (r % 2) * 32;
      c.strokeStyle = 'rgba(24, 14, 10, 0.46)';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.stroke();
      for (let bx = off; bx < w; bx += 64) {
        c.beginPath();
        c.moveTo(bx, y);
        c.lineTo(bx, y + rowH);
        c.stroke();
      }
    }
    const fg = c.createRadialGradient(w * 0.5, h * 0.86, 10, w * 0.5, h * 0.72, w * 0.62);
    fg.addColorStop(0.0, 'rgba(255, 168, 68, 0.56)');
    fg.addColorStop(0.50, 'rgba(224, 96, 28, 0.28)');
    fg.addColorStop(1.0, 'rgba(38, 18, 12, 0.0)');
    c.fillStyle = fg;
    c.fillRect(0, 0, w, h);
  });

  // 石砌/拱券砖炉台纹理（暖灰岩砌石 + 温润窑砖层次）
  const hearthStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeat(worldTex.stoneWall('warm'), 2.4, 1.1),
    ...buildPbrChannels('ashlar', 2.4, 1.1, { normalScale: 0.58 }),
    color: 0xd8cab6,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const kilnBrickMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeat(worldTex.stoneWall('warm'), 3.2, 1.8),
    ...buildPbrChannels('ashlar', 3.2, 1.8, { normalScale: 0.48 }),
    color: 0xb68464,
    roughness: 0.84,
    metalness: 0.03,
  }));
  const darkGraniteMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(graniteSpeckleTex ? { map: graniteSpeckleTex, bumpMap: graniteSpeckleTex, bumpScale: 0.012 } : {}),
    ...buildPbrChannels('ashlar', 3.0, 1.4, { normalScale: 0.28 }),
    color: graniteSpeckleTex ? 0xeef2f7 : 0x2c323b,
    roughness: 0.38,
    metalness: 0.14,
  }));
  const sootRecessMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(fireboxBrickGlowTex ? { map: fireboxBrickGlowTex, emissiveMap: fireboxBrickGlowTex } : {}),
    color: fireboxBrickGlowTex ? 0xd8b29c : 0x3b241c,
    emissive: new THREE.Color(0xb44a14),
    emissiveIntensity: 0.36,
    roughness: 0.90,
  }));
  const charredCoalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x241b17,
    emissive: new THREE.Color(0x5c1d06),
    emissiveIntensity: 0.26,
    roughness: 0.92,
    metalness: 0.04,
  }));

  // 1. 阶梯深花岗岩地台 + 石砌炉体（炉面精准校准 0.96m 与布丁吧台/取餐台齐平，左缘清晰脱离 x=3.8 白柱柱础！）
  const stovePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.88, 0.11, 1.44)), darkGraniteMat);
  stovePlinth.position.y = 0.055;
  const stoveLeftPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.75, 1.32)), hearthStoneMat);
  stoveLeftPier.position.set(-0.94, 0.485, 0);
  stoveLeftPier.castShadow = true;
  stoveLeftPier.receiveShadow = true;
  const stoveRightPier = stoveLeftPier.clone();
  stoveRightPier.position.x = 0.94;
  const stoveBackWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.75, 0.92)), kilnBrickMat);
  stoveBackWall.position.set(0, 0.485, -0.20);
  const stoveLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.16, 1.32)), hearthStoneMat);
  stoveLintel.position.set(0, 0.78, 0);
  const stoveHearthBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.085, 1.34)), darkGraniteMat);
  stoveHearthBed.position.set(0, 0.152, 0.02);
  curryStationGroup.add(stovePlinth, stoveLeftPier, stoveRightPier, stoveBackWall, stoveLintel, stoveHearthBed);

  // 左右石砌隅石（Quoins）交错凸石，强化厚重砌石层次感
  for (let q = 0; q < 4; q++) {
    const qw = q % 2 === 0 ? 0.26 : 0.18;
    const qGeo = tracker.geo(new THREE.BoxGeometry(qw, 0.15, 0.06));
    [-1, 1].forEach((side) => {
      const quoin = new THREE.Mesh(qGeo, porcelainStoneMat);
      quoin.position.set(side * (1.36 - qw * 0.5), 0.20 + q * 0.172, 0.67);
      curryStationGroup.add(quoin);
    });
  }

  // 2. 零自相交铸铁炉膛拱门 + 7 块放射状斜切拱券石（严格嵌于 0.86m 石灶胸壁之内！）
  const archOuter = new THREE.Shape();
  archOuter.moveTo(-0.62, 0.0);
  archOuter.lineTo(0.62, 0.0);
  archOuter.lineTo(0.62, 0.65);
  archOuter.lineTo(-0.62, 0.65);
  archOuter.closePath();
  const archOpening = new THREE.Path();
  archOpening.moveTo(-0.35, 0.025);
  archOpening.lineTo(-0.35, 0.18);
  archOpening.absarc(0, 0.18, 0.35, Math.PI, 0, true);
  archOpening.lineTo(0.35, 0.025);
  archOpening.closePath();
  archOuter.holes.push(archOpening);
  const fireboxArchGeo = tracker.geo(new THREE.ExtrudeGeometry(archOuter, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
    curveSegments: 22,
  }));
  const fireboxArchFrame = new THREE.Mesh(fireboxArchGeo, ironMat);
  fireboxArchFrame.position.set(0, 0.17, 0.56);
  curryStationGroup.add(fireboxArchFrame);

  // 7 块沿 r = 0.38..0.495 放射状斜切拱券石环绕拱门外圈（拱心 y = 0.35）
  const archCenterY = 0.35;
  const voussoirCount = 7;
  const angStart = Math.PI * 0.13;
  const angEnd = Math.PI * 0.87;
  const angStep = (angEnd - angStart) / voussoirCount;
  for (let v = 0; v < voussoirCount; v++) {
    const isKey = v === 3;
    const a0 = angStart + v * angStep + 0.012;
    const a1 = angStart + (v + 1) * angStep - 0.012;
    const rIn = isKey ? 0.375 : 0.385;
    const rOut = isKey ? 0.505 : 0.488;
    const vShape = new THREE.Shape();
    vShape.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    vShape.lineTo(Math.cos(a0) * rOut, Math.sin(a0) * rOut);
    vShape.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
    vShape.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
    vShape.closePath();
    const vGeo = tracker.geo(new THREE.ExtrudeGeometry(vShape, {
      depth: isKey ? 0.070 : 0.050,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.007,
      bevelSegments: 2,
    }));
    const vMesh = new THREE.Mesh(vGeo, isKey ? porcelainStoneMat : (v % 2 === 0 ? hearthStoneMat : kilnBrickMat));
    vMesh.position.set(0, archCenterY, isKey ? 0.652 : 0.648);
    curryStationGroup.add(vMesh);
  }

  // 内凹炉膛黑炭后壁 + 暗黑炭底与克制缝隙余烬（emissiveIntensity <= 0.65，彻底告别荧光荷包蛋！）+ 多层小火舌
  const fireboxChamberBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.86, 0.60)), sootRecessMat);
  fireboxChamberBack.position.set(0, 0.50, 0.24);
  const fireboxEmberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b1508,
    emissive: new THREE.Color(0xd9480f),
    emissiveIntensity: 0.52,
    roughness: 0.78,
  }));
  const emberBedGeo = tracker.geo(new THREE.SphereGeometry(0.36, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const ebPos = emberBedGeo.attributes.position;
  for (let i = 0; i < ebPos.count; i++) {
    const vx = ebPos.getX(i), vy = ebPos.getY(i), vz = ebPos.getZ(i);
    const bump = 1.0 + 0.12 * Math.sin(vx * 18 + vz * 15) * Math.cos(vy * 14);
    ebPos.setXYZ(i, vx * bump, vy * (0.34 + 0.06 * Math.sin(vx * 22)), vz * bump);
  }
  ebPos.needsUpdate = true;
  emberBedGeo.computeVertexNormals();
  const emberBed = new THREE.Mesh(emberBedGeo, charredCoalMat);
  emberBed.scale.set(1.06, 1.0, 0.66);
  emberBed.position.set(0, 0.215, 0.43);
  const curryChamberGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xff9238,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const curryChamberGlow = new THREE.Sprite(curryChamberGlowMat);
  curryChamberGlow.position.set(0, 0.46, 0.34);
  curryChamberGlow.scale.set(0.92, 0.66, 1);
  curryStationGroup.add(fireboxChamberBack, emberBed, curryChamberGlow);

  // 暗黑木炭块堆叠 + 缝隙间克制微红余烬块
  const coalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.056, 0));
  const emberNuggetGeo = tracker.geo(new THREE.DodecahedronGeometry(0.036, 0));
  for (let c = 0; c < 13; c++) {
    const cx = -0.30 + (c / 12) * 0.60;
    const cz = 0.41 + ((c % 3) - 1) * 0.065;
    const cy = 0.245 + (1 - Math.abs(cx) * 2.2) * 0.055 + (c % 2) * 0.015;
    const coal = new THREE.Mesh(coalGeo, c % 3 === 0 ? ironMat : charredCoalMat);
    coal.scale.set(1.15, 0.72, 0.92);
    coal.position.set(cx, cy, cz);
    coal.rotation.set(c * 0.7, c * 1.1, 0.4 + c * 0.3);
    curryStationGroup.add(coal);
  }
  for (let e = 0; e < 7; e++) {
    const ex = -0.22 + e * 0.072;
    const ez = 0.43 + ((e % 2) - 0.5) * 0.07;
    const ey = 0.24 + (1 - Math.abs(ex) * 2.5) * 0.04;
    const nugget = new THREE.Mesh(emberNuggetGeo, fireboxEmberMat);
    nugget.scale.set(1.2, 0.65, 1.0);
    nugget.position.set(ex, ey, ez);
    nugget.rotation.set(e * 0.9, e * 1.3, 0.5);
    curryStationGroup.add(nugget);
  }

  // 多层自然摇曳小火舌（LatheGeometry 水滴形，双层橙金半透暖焰）
  const fireTongueGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.035),
    new THREE.Vector2(0.040, 0.082),
    new THREE.Vector2(0.025, 0.145),
    new THREE.Vector2(0.010, 0.195),
    new THREE.Vector2(0.001, 0.235),
  ], 10));
  const fireInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffd166,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const fireOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xff6b1a,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const curryFireTongues = [];
  [
    [-0.16, 0.28, 0.43, 0.78],
    [-0.07, 0.30, 0.45, 0.95],
    [0.01, 0.31, 0.42, 1.08],
    [0.09, 0.29, 0.45, 0.90],
    [0.17, 0.27, 0.43, 0.74],
  ].forEach(([fx, fy, fz, fsc], fi) => {
    const fRig = new THREE.Group();
    fRig.position.set(fx, fy, fz);
    const fIn = new THREE.Mesh(fireTongueGeo, fireInnerMat);
    fIn.scale.set(fsc * 0.76, fsc * 0.82, fsc * 0.76);
    const fOut = new THREE.Mesh(fireTongueGeo, fireOuterMat);
    fOut.scale.set(fsc * 1.18, fsc * 1.08, fsc * 1.18);
    fRig.add(fIn, fOut);
    curryStationGroup.add(fRig);
    curryFireTongues.push({ rig: fRig, baseScale: fsc, phase: fi * 1.27 });
  });

  // 立体锻铁弧形炉栅栏（严格贴合新弧门 r = 0.35, 门槛 y = 0.195）
  for (let b = -3; b <= 3; b++) {
    const bx = b * 0.098;
    const archTopY = archCenterY + Math.sqrt(Math.max(0.01, 0.34 * 0.34 - bx * bx));
    const barH = Math.max(0.16, archTopY - 0.195);
    const grateBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, barH, 8)), ironMat);
    grateBar.position.set(bx, 0.195 + barH * 0.5, 0.625);
    curryStationGroup.add(grateBar);
  }
  const grateCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.030, 0.032)), ironMat);
  grateCross.position.set(0, 0.37, 0.635);
  const ashDrawerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.010, 8, 14)), brassMat);
  ashDrawerRing.position.set(0, 0.145, 0.70);
  curryStationGroup.add(grateCross, ashDrawerRing);

  // 3. 厚重深花岗岩斜切倒角炉面（顶面精确 y = 0.960m，与全排吧台严格齐平！）+ 黄铜前置护栏杆
  const topSlabShape = new THREE.Shape();
  const stW = 1.46, stD = 0.72, stC = 0.045;
  topSlabShape.moveTo(-stW + stC, -stD);
  topSlabShape.lineTo(stW - stC, -stD);
  topSlabShape.lineTo(stW, -stD + stC);
  topSlabShape.lineTo(stW, stD - stC);
  topSlabShape.lineTo(stW - stC, stD);
  topSlabShape.lineTo(-stW + stC, stD);
  topSlabShape.lineTo(-stW, stD - stC);
  topSlabShape.lineTo(-stW, -stD + stC);
  topSlabShape.closePath();
  const stoveTopGeo = tracker.geo(new THREE.ExtrudeGeometry(topSlabShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  stoveTopGeo.rotateX(-Math.PI * 0.5);
  const stPos = stoveTopGeo.attributes.position;
  const stUv = stoveTopGeo.attributes.uv;
  if (stPos && stUv) {
    for (let i = 0; i < stPos.count; i++) {
      stUv.setXY(i, (stPos.getX(i) + stW) / (stW * 2), (stPos.getZ(i) + stD) / (stD * 2));
    }
    stUv.needsUpdate = true;
  }
  // y = 0.876 => 底面 0.860, 顶面精确 0.876 + 0.068 + 0.016 = 0.960m！
  const stoveTop = new THREE.Mesh(stoveTopGeo, darkGraniteMat);
  stoveTop.position.y = 0.876;
  stoveTop.receiveShadow = true;
  const copperHandrail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 2.82, 12)), brassMat);
  copperHandrail.rotation.z = Math.PI * 0.5;
  copperHandrail.position.set(0, 0.855, 0.78);
  [-1.26, 0, 1.26].forEach((bx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.020, 0.10, 8)), brassMat);
    post.rotation.x = Math.PI * 0.5;
    post.position.set(bx, 0.855, 0.73);
    curryStationGroup.add(post);
  });
  curryStationGroup.add(stoveTop, copperHandrail);

  // 4. 32 段圆弧收腰暖香槟锻铜钟形排烟罩（同步精炼半径 0.70m 下调至 y = 2.66m，紧密笼罩 0.62x 炖锅上方蒸汽！）
  const bellHoodProfile = [
    new THREE.Vector2(0.67, 0.00),
    new THREE.Vector2(0.70, 0.035),
    new THREE.Vector2(0.68, 0.12),
    new THREE.Vector2(0.60, 0.26),
    new THREE.Vector2(0.47, 0.46),
    new THREE.Vector2(0.34, 0.68),
    new THREE.Vector2(0.24, 0.86),
    new THREE.Vector2(0.20, 0.99),
    new THREE.Vector2(0.23, 1.03),
    new THREE.Vector2(0.195, 1.05),
  ];
  const hoodBell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellHoodProfile, 32)), copperMat);
  hoodBell.position.set(0, 2.66, 0.02);
  const hoodBrassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.695, 0.026, 12, 36)), brassMat);
  hoodBrassRim.rotation.x = Math.PI * 0.5;
  hoodBrassRim.position.set(0, 2.69, 0.02);
  const hoodNeckCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.020, 10, 28)), brassMat);
  hoodNeckCollar.rotation.x = Math.PI * 0.5;
  hoodNeckCollar.position.set(0, 3.69, 0.02);
  curryStationGroup.add(hoodBell, hoodBrassRim, hoodNeckCollar);

  // 钟形罩底缘 14 颗鎏金铆钉
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.017, 8, 6));
  for (let r = 0; r < 14; r++) {
    const a = (r / 14) * Math.PI * 2;
    const rv = new THREE.Mesh(rivetGeo, brassMat);
    rv.position.set(Math.cos(a) * 0.685, 2.77, 0.02 + Math.sin(a) * 0.685);
    curryStationGroup.add(rv);
  }
  // 32 段平滑圆弧锻铜弯管烟道：平顺向后实插进实体石墙（世界 y = 5.35, z = -5.49，严避右侧彩窗！）
  const flueCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 3.66, 0.02),
    new THREE.Vector3(0, 4.52, -0.02),
    new THREE.Vector3(0, 5.14, -0.46),
    new THREE.Vector3(0, 5.35, -1.30),
    new THREE.Vector3(0, 5.35, -2.14),
  ]);
  const hoodFlue = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(flueCurve, 28, 0.18, 24, false)), copperMat);
  const flueBandA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.192, 0.018, 10, 28)), brassMat);
  flueBandA.rotation.x = Math.PI * 0.5;
  flueBandA.position.set(0, 4.48, -0.02);
  const flueWallFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 24)), brassMat);
  flueWallFlange.rotation.x = Math.PI * 0.5;
  flueWallFlange.position.set(0, 5.35, -2.08);
  curryStationGroup.add(hoodFlue, flueBandA, flueWallFlange);

  const flangeStudGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));
  for (let s = 0; s < 8; s++) {
    const sa = (s / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(flangeStudGeo, brassMat);
    stud.position.set(Math.cos(sa) * 0.275, 5.35 + Math.sin(sa) * 0.275, -2.036);
    curryStationGroup.add(stud);
  }

  // 竖直铜烟管中段铜箍（y = 4.48）对称双根水平黄铜承重支架
  const flueClampLugGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.11, 14));
  flueClampLugGeo.rotateX(Math.PI * 0.5);
  const flueBracketRodGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 1.92, 12));
  flueBracketRodGeo.rotateX(Math.PI * 0.5);
  const flueBracketRingGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 8, 16));
  const flueWallPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.100, 0.112, 0.036, 22));
  flueWallPlateGeo.rotateX(Math.PI * 0.5);
  const flueWallHubGeo = tracker.geo(new THREE.CylinderGeometry(0.040, 0.052, 0.054, 16));
  flueWallHubGeo.rotateX(Math.PI * 0.5);
  const plateBoltGeo = tracker.geo(new THREE.SphereGeometry(0.010, 7, 6));

  [-0.15, 0.15].forEach((bx) => {
    const clampLug = new THREE.Mesh(flueClampLugGeo, brassMat);
    clampLug.position.set(bx, 4.48, -0.20);
    const strut = new THREE.Mesh(flueBracketRodGeo, brassMat);
    strut.position.set(bx, 4.48, -1.15);
    const midRing = new THREE.Mesh(flueBracketRingGeo, brassMat);
    midRing.position.set(bx, 4.48, -1.14);
    const wallPlate = new THREE.Mesh(flueWallPlateGeo, brassMat);
    wallPlate.position.set(bx, 4.48, -2.09);
    const wallHub = new THREE.Mesh(flueWallHubGeo, brassMat);
    wallHub.position.set(bx, 4.48, -2.055);
    curryStationGroup.add(clampLug, strut, midRing, wallPlate, wallHub);

    for (let k = 0; k < 4; k++) {
      const ba = (k + 0.5) * Math.PI * 0.5;
      const bolt = new THREE.Mesh(plateBoltGeo, brassMat);
      bolt.position.set(bx + Math.cos(ba) * 0.076, 4.48 + Math.sin(ba) * 0.076, -2.068);
      curryStationGroup.add(bolt);
    }
  });

  // 5. 升级带塞玻璃香料罐阵列（稳坐 0.96m 花岗岩炉面左端内侧）
  const spiceRackBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.06, 0.62)), darkOakMat);
  spiceRackBase.position.set(-1.04, 0.99, -0.10);
  const spiceRackStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.11, 0.30)), darkOakMat);
  spiceRackStep.position.set(-1.04, 1.05, -0.26);
  curryStationGroup.add(spiceRackBase, spiceRackStep);

  const spiceColors = [0xf59e0b, 0xdc2626, 0x92400e, 0x15803d, 0xef4444, 0xd97706];
  const jarGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf8fcff,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.38,
  }));
  const jarBottleProfile = [
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.064, 0.000),
    new THREE.Vector2(0.068, 0.020),
    new THREE.Vector2(0.068, 0.145),
    new THREE.Vector2(0.044, 0.185),
    new THREE.Vector2(0.044, 0.215),
    new THREE.Vector2(0.052, 0.222),
    new THREE.Vector2(0.042, 0.224),
  ];
  const jarGeo = tracker.geo(new THREE.LatheGeometry(jarBottleProfile, 16));
  const powderGeo = tracker.geo(new THREE.CylinderGeometry(0.054, 0.058, 0.125, 14));
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.035, 0.052, 10));
  const labelGeo = tracker.geo(new THREE.PlaneGeometry(0.065, 0.045));
  const labelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf6ebd4, roughness: 0.85 }));

  spiceColors.forEach((sc, idx) => {
    const row = idx < 3 ? 0 : 1;
    const col = idx < 3 ? idx : idx - 3;
    const jx = -1.24 + col * 0.20;
    const jz = row === 0 ? -0.26 : 0.05;
    const jy = row === 0 ? 1.105 : 1.02;

    const powder = new THREE.Mesh(powderGeo, tracker.mat(new THREE.MeshStandardMaterial({
      color: sc,
      emissive: new THREE.Color(sc),
      emissiveIntensity: 0.12,
      roughness: 0.88,
    })));
    powder.position.set(jx, jy + 0.068, jz);
    const glass = new THREE.Mesh(jarGeo, jarGlassMat);
    glass.position.set(jx, jy, jz);
    const cork = new THREE.Mesh(corkGeo, honeyOakMat);
    cork.position.set(jx, jy + 0.236, jz);
    const lbl = new THREE.Mesh(labelGeo, labelMat);
    lbl.position.set(jx, jy + 0.088, jz + 0.069);
    curryStationGroup.add(powder, glass, cork, lbl);
  });

  // 6. 右侧精雕陶钵、零穿碗斜置大木勺与烤馕藤篮（同步校准落于 y = 0.960m 炉面！）
  const bowlProfile = [
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.095, 0.000),
    new THREE.Vector2(0.145, 0.055),
    new THREE.Vector2(0.155, 0.115),
    new THREE.Vector2(0.142, 0.118),
    new THREE.Vector2(0.128, 0.058),
    new THREE.Vector2(0.002, 0.018),
  ];
  const tastingBowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bowlProfile, 20)), hearthStoneMat);
  tastingBowl.position.set(0.92, 0.960, 0.36);
  curryStationGroup.add(tastingBowl);

  const ladleRig = new THREE.Group();
  ladleRig.position.set(0.92, 1.015, 0.36);
  ladleRig.rotation.set(0.20, 0.26, -0.68);
  const ladleScoop = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.068, 12, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55)),
    honeyOakMat
  );
  const ladleHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.019, 0.50, 10)), honeyOakMat);
  ladleHandle.position.set(0, 0.26, 0);
  const ladleTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 8, 8)), brassMat);
  ladleTip.position.set(0, 0.51, 0);
  ladleRig.add(ladleScoop, ladleHandle, ladleTip);
  curryStationGroup.add(ladleRig);

  const naanBasketGroup = new THREE.Group();
  naanBasketGroup.position.set(1.16, 0.960, -0.32);
  const naanBasketProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.17, 0.0),
    new THREE.Vector2(0.23, 0.055),
    new THREE.Vector2(0.26, 0.105),
    new THREE.Vector2(0.245, 0.110),
    new THREE.Vector2(0.165, 0.018),
    new THREE.Vector2(0.002, 0.016),
  ];
  const naanBasketMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(naanBasketProfile, 22)), honeyOakMat);
  const naanLinenMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf6eedf, roughness: 0.88, side: THREE.DoubleSide }));
  const naanCloth = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.242, 0.020, 7, 20)), naanLinenMat);
  naanCloth.rotation.x = Math.PI * 0.5;
  naanCloth.position.y = 0.098;
  naanBasketGroup.add(naanBasketMesh, naanCloth);

  // 有机不规则水滴形烤馕轮廓 + 顶点起伏烘烤鼓泡
  const naanShape = new THREE.Shape();
  naanShape.moveTo(0.0, -0.175);
  naanShape.bezierCurveTo(0.115, -0.170, 0.165, -0.075, 0.145, 0.035);
  naanShape.bezierCurveTo(0.125, 0.125, 0.055, 0.195, -0.010, 0.195);
  naanShape.bezierCurveTo(-0.075, 0.190, -0.135, 0.115, -0.148, 0.020);
  naanShape.bezierCurveTo(-0.160, -0.085, -0.105, -0.172, 0.0, -0.175);
  const naanGeo = tracker.geo(new THREE.ExtrudeGeometry(naanShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  naanGeo.rotateX(-Math.PI * 0.5);
  const nPos = naanGeo.attributes.position;
  const nUv = naanGeo.attributes.uv;
  if (nPos && nUv) {
    for (let i = 0; i < nPos.count; i++) {
      const nx = nPos.getX(i), ny = nPos.getY(i), nz = nPos.getZ(i);
      // 手工炉烤起伏鼓泡微凸
      const puff = 0.009 * Math.sin(nx * 24 + nz * 18) * Math.cos(nx * 14 - nz * 21);
      nPos.setY(i, ny + puff);
      nUv.setXY(i, (nx + 0.17) / 0.34, (nz + 0.20) / 0.40);
    }
    nPos.needsUpdate = true;
    nUv.needsUpdate = true;
    naanGeo.computeVertexNormals();
  }
  const naanMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(naanBlisterTex ? { map: naanBlisterTex } : {}),
    color: naanBlisterTex ? 0xffffff : 0xe6b874,
    roughness: 0.78,
  }));
  [
    [-0.03, 0.048, 0.01, 0.10, 0.15, -0.12],
    [0.03, 0.072, -0.02, -0.08, 1.35, 0.14],
    [-0.01, 0.098, 0.02, 0.12, 2.45, -0.08],
    [0.04, 0.124, -0.01, -0.14, 0.72, 0.18],
  ].forEach(([nx, ny, nz, rx, ry, rz]) => {
    const naan = new THREE.Mesh(naanGeo, naanMat);
    naan.position.set(nx, ny, nz);
    naan.rotation.set(rx, ry, rz);
    naanBasketGroup.add(naan);
  });
  curryStationGroup.add(naanBasketGroup);

  // 核心器物：0.62x 皇家宴会级弧腹锻铜大炖锅（32 段鼓腹 LatheGeometry 告别直筒大浴缸，锅口精确 y=1.44m 契合 1.65m 角色俯视金汤！）
  const potCenterY = 1.20;
  const potRimY = 1.44;
  const cauldronProfile = [
    new THREE.Vector2(0.002, 0.00),
    new THREE.Vector2(0.35, 0.00),
    new THREE.Vector2(0.42, 0.04),
    new THREE.Vector2(0.495, 0.14),
    new THREE.Vector2(0.505, 0.24),
    new THREE.Vector2(0.485, 0.35),
    new THREE.Vector2(0.455, 0.43),
    new THREE.Vector2(0.475, 0.48),
    new THREE.Vector2(0.445, 0.48),
    new THREE.Vector2(0.432, 0.42),
  ];
  const cauldronBelly = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cauldronProfile, 32)), copperMat);
  cauldronBelly.position.set(0, 0.960, 0.02);
  const cauldronRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.470, 0.036, 10, 32)), brassMat);
  cauldronRim.rotation.x = Math.PI * 0.5;
  cauldronRim.position.set(0, potRimY, 0.02);
  // 锅身双道锻造黄铜箍环 + 20 颗黄铜铆钉
  const potRivetGeo = tracker.geo(new THREE.SphereGeometry(0.012, 7, 6));
  [[1.11, 0.498], [1.31, 0.485]].forEach(([hy, hr]) => {
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hr, 0.013, 8, 32)), brassMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.set(0, hy, 0.02);
    curryStationGroup.add(hoop);
    for (let r = 0; r < 10; r++) {
      const a = (r / 10) * Math.PI * 2;
      const pr = new THREE.Mesh(potRivetGeo, brassMat);
      pr.position.set(Math.cos(a) * (hr + 0.011), hy, 0.02 + Math.sin(a) * (hr + 0.011));
      curryStationGroup.add(pr);
    }
  });
  const handleGeo = tracker.geo(new THREE.TorusGeometry(0.105, 0.022, 8, 16, Math.PI));
  const handlePlateGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.042, 0.018, 10));
  handlePlateGeo.rotateZ(Math.PI * 0.5);
  const potHandleL = new THREE.Mesh(handleGeo, brassMat);
  potHandleL.position.set(-0.50, 1.30, 0.02);
  potHandleL.rotation.z = Math.PI * 0.5;
  const potHandleR = new THREE.Mesh(handleGeo, brassMat);
  potHandleR.position.set(0.50, 1.30, 0.02);
  potHandleR.rotation.z = -Math.PI * 0.5;
  [-0.478, 0.478].forEach((hx) => {
    [-0.095, 0.095].forEach((hyo) => {
      const hp = new THREE.Mesh(handlePlateGeo, brassMat);
      hp.position.set(hx, 1.30 + hyo, 0.02);
      curryStationGroup.add(hp);
    });
  });
  curryStationGroup.add(cauldronBelly, cauldronRim, potHandleL, potHandleR);

  // 动态巴依异国咖喱金汤 Shader 液面
  const currySoupMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBoil: { value: 0.45 },
      uGlow: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoil;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float r = length((uv - 0.5) * 2.0);
        p.z += sin(r * 14.0 - uTime * (3.5 + uBoil * 5.0)) * 0.014 * (1.0 - r * 0.6) * (0.6 + uBoil);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoil;
      uniform float uGlow;
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float r = length(c);
        float a = atan(c.y, c.x);
        float swirl = sin(a * 3.0 + r * 9.0 - uTime * (1.6 + uBoil * 2.5)) * 0.5 + 0.5;
        float spice = sin(c.x * 18.0 + uTime * 2.4) * cos(c.y * 18.0 - uTime * 2.1) * 0.5 + 0.5;
        vec3 deepAmber = vec3(0.76, 0.28, 0.04);
        vec3 goldenCurry = vec3(0.98, 0.62, 0.10);
        vec3 saffronHot = vec3(1.0, 0.85, 0.34);
        vec3 col = mix(deepAmber, goldenCurry, swirl * 0.72 + 0.22);
        col = mix(col, saffronHot, smoothstep(0.68, 0.96, spice) * (0.45 + uBoil * 0.5));
        float rimShade = smoothstep(1.0, 0.72, r);
        col *= (0.72 + 0.45 * rimShade) * uGlow;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const currySurface = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.44, 28)), currySoupMat);
  currySurface.rotation.x = -Math.PI * 0.5;
  currySurface.position.set(0, potRimY - 0.035, 0.02);
  curryStationGroup.add(currySurface);

  // 7 颗实体 3D 翻滚咖喱气泡球
  const curryBubbles = [];
  const bubbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: new THREE.Color(0xf97316),
    emissiveIntensity: 0.75,
    roughness: 0.15,
  }));
  const bubbleGeo = tracker.geo(new THREE.SphereGeometry(0.036, 10, 8));
  for (let i = 0; i < 7; i++) {
    const bm = new THREE.Mesh(bubbleGeo, bubbleMat);
    const ang = (i / 7) * Math.PI * 2 + 0.4;
    const rad = 0.09 + (i % 3) * 0.105;
    bm.position.set(Math.cos(ang) * rad, potRimY - 0.04, 0.02 + Math.sin(ang) * rad);
    curryStationGroup.add(bm);
    curryBubbles.push({ mesh: bm, phase: i * 0.92, baseX: bm.position.x, baseZ: bm.position.z });
  }

  // 可平滑掀开/盖上的沉重黄铜锅盖（按 0.62x 精准扣合锅沿）
  const curryLidGroup = new THREE.Group();
  curryLidGroup.position.set(0, potRimY + 0.015, 0.02);
  const lidDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.47, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42)),
    copperMat
  );
  lidDome.scale.y = 0.44;
  const lidFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.49, 0.505, 0.036, 24)), brassMat);
  const lidKnob = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.022, 8, 16, Math.PI)), brassMat);
  lidKnob.position.y = 0.20;
  curryLidGroup.add(lidDome, lidFlange, lidKnob);
  curryStationGroup.add(curryLidGroup);

  // 锅口热浪扩展光环（掀盖瞬间绽放！）
  const curryWaveRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfdba74,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const curryWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.34, 0.52, 28)), curryWaveRingMat);
  curryWaveRing.rotation.x = -Math.PI * 0.5;
  curryWaveRing.position.set(0, potRimY + 0.025, 0.02);
  curryStationGroup.add(curryWaveRing);

  group.add(curryStationGroup);

  // =========================================================================
  // 2.9 砖石大壁炉（x = 13.8, z = -3.4）与炉台精雕陈设（柔化炉膛耐火砖与暖火映壁，零 #000000 黑方洞！）
  // =========================================================================
  const fireplace = H.createFireplace(tracker, { width: 3.1, height: 2.6, color: 0xdccab4 });
  fireplace.group.position.set(13.8, 0, -3.55);
  fireplace.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.material || !obj.material.isMeshStandardMaterial) return;
    const hex = obj.material.color ? obj.material.color.getHex() : 0;
    if (hex === 0x241a17) {
      // 柔化壁炉内膛深色耐火砖，赋予炭火映照温润暖棕辉光
      obj.material.color.setHex(0x563528);
      if (fireboxBrickGlowTex) {
        obj.material.map = fireboxBrickGlowTex;
        obj.material.emissiveMap = fireboxBrickGlowTex;
      }
      obj.material.emissive = new THREE.Color(0x9a3a14);
      obj.material.emissiveIntensity = 0.34;
      obj.material.roughness = 0.88;
      obj.material.needsUpdate = true;
    } else if (hex === 0x1a1e26) {
      obj.material.color.setHex(0x322926);
      obj.material.emissive = new THREE.Color(0x521c08);
      obj.material.emissiveIntensity = 0.16;
      obj.material.needsUpdate = true;
    }
  });
  // 炉膛内壁柔暖火光映衬层（消除开口上沿黑洞感）
  const hearthBackGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: fireboxBrickGlowTex || worldTex.glowDisc(),
    color: 0xffa652,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthBackGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.64, 1.48)), hearthBackGlowMat);
  hearthBackGlow.position.set(0, 0.90, -0.22);
  fireplace.group.add(hearthBackGlow);
  group.add(fireplace.group);

  // 精雕阶梯收分哥特石烟囱胸墙（仍严守 x=12.88 避开 +15.2 远右窗！）+ 立体倒角阿斯拉纹章盾 + 锻铁条栅柴架
  const chimneyHood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.92, 1.24, 1.45, 4)), porcelainStoneMat);
  chimneyHood.rotation.y = Math.PI * 0.25;
  chimneyHood.scale.set(1.06, 1.0, 0.66);
  chimneyHood.position.set(12.88, 3.38, -3.95);
  const chimneyHoodMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.14, 1.04)), darkOakMat);
  chimneyHoodMolding.position.set(12.88, 2.66, -3.92);
  const chimneyBreast = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 5.45, 0.86)), porcelainStoneMat);
  chimneyBreast.position.set(12.88, 6.82, -3.96);
  const chimneyMidBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 0.14, 0.94)), brassMat);
  chimneyMidBelt.position.set(12.88, 4.14, -3.94);
  const chimneyTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.82, 0.22, 1.02)), darkOakMat);
  chimneyTrim.position.set(12.88, 9.52, -3.92);
  // 立体倒角哥特纹章盾牌（ExtrudeGeometry 替换原圆锥块！）
  const fpShieldSh = new THREE.Shape();
  fpShieldSh.moveTo(0, 0.40);
  fpShieldSh.bezierCurveTo(0.20, 0.40, 0.34, 0.34, 0.36, 0.18);
  fpShieldSh.bezierCurveTo(0.36, -0.06, 0.22, -0.28, 0, -0.44);
  fpShieldSh.bezierCurveTo(-0.22, -0.28, -0.36, -0.06, -0.36, 0.18);
  fpShieldSh.bezierCurveTo(-0.34, 0.34, -0.20, 0.40, 0, 0.40);
  const fpShieldGeo = tracker.geo(new THREE.ExtrudeGeometry(fpShieldSh, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  const crestShield = new THREE.Mesh(fpShieldGeo, brassMat);
  crestShield.position.set(12.88, 3.68, -3.44);
  const crestGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.15, 0)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.68, roughness: 0.15 }))
  );
  crestGem.scale.set(0.82, 1.32, 0.48);
  crestGem.position.set(12.88, 3.68, -3.35);
  group.add(chimneyHood, chimneyHoodMolding, chimneyBreast, chimneyMidBelt, chimneyTrim, crestShield, crestGem);

  // 壁炉台面双车花黄铜烛台（Lathe 雕花座 + 水滴柔焰）+ 锻铁拱条木柴摇篮（彻底替换实心黑铁垃圾桶！）
  const mantelHolderGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.085, 0.025),
    new THREE.Vector2(0.036, 0.075),
    new THREE.Vector2(0.022, 0.155),
    new THREE.Vector2(0.044, 0.215),
    new THREE.Vector2(0.022, 0.265),
    new THREE.Vector2(0.062, 0.295),
    new THREE.Vector2(0.036, 0.310),
  ], 14));
  const mantelFlameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.022, 0.022),
    new THREE.Vector2(0.024, 0.048),
    new THREE.Vector2(0.012, 0.084),
    new THREE.Vector2(0.001, 0.110),
  ], 10));
  [-1.08, 1.08].forEach((ox) => {
    const holder = new THREE.Mesh(mantelHolderGeo, brassMat);
    holder.position.set(13.8 + ox, 2.72, -3.45);
    const candle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.031, 0.24, 10)), creamMat);
    candle.position.set(13.8 + ox, 3.14, -3.45);
    const fl = new THREE.Mesh(
      mantelFlameGeo,
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe082 }))
    );
    fl.position.set(13.8 + ox, 3.26, -3.45);
    group.add(holder, candle, fl);
  });

  // 锻铁 U 形弧条柴火摇篮 + 横叠劈柴（告别实心铁桶！）
  const logCradle = new THREE.Group();
  logCradle.position.set(15.72, 0, -3.32);
  logCradle.rotation.y = -0.22;
  const cradleArcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.32, 0.34, 0),
    new THREE.Vector3(-0.24, 0.13, 0),
    new THREE.Vector3(0, 0.09, 0),
    new THREE.Vector3(0.24, 0.13, 0),
    new THREE.Vector3(0.32, 0.34, 0),
  ]);
  const cradleArcGeo = tracker.geo(new THREE.TubeGeometry(cradleArcCurve, 14, 0.016, 7, false));
  [-0.22, 0, 0.22].forEach((cz) => {
    const rib = new THREE.Mesh(cradleArcGeo, ironMat);
    rib.position.z = cz;
    logCradle.add(rib);
  });
  [-0.24, 0.24].forEach((fx) => {
    const runner = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.50, 8)), ironMat);
    runner.rotation.x = Math.PI * 0.5;
    runner.position.set(fx, 0.02, 0);
    const topBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.50, 8)), ironMat);
    topBar.rotation.x = Math.PI * 0.5;
    topBar.position.set(fx * 1.32, 0.34, 0);
    [-0.20, 0.20].forEach((fz) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.12, 7)), ironMat);
      leg.position.set(fx, 0.06, fz);
      logCradle.add(leg);
    });
    logCradle.add(runner, topBar);
  });
  const logSpecs = [
    [-0.12, 0.17, 0.0, 0.04],
    [0.02, 0.16, 0.02, -0.05],
    [0.14, 0.17, -0.01, 0.06],
    [-0.06, 0.27, -0.02, -0.03],
    [0.08, 0.26, 0.01, 0.05],
    [0.00, 0.35, 0.0, -0.04],
  ];
  logSpecs.forEach(([lx, ly, lz, ry]) => {
    const fw = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.060, 0.58, 9)), darkOakMat);
    fw.rotation.set(Math.PI * 0.5, ry, 0);
    fw.position.set(lx, ly, lz);
    const endA = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.050, 8)), honeyOakMat);
    endA.position.set(lx, ly, lz + 0.292);
    logCradle.add(fw, endA);
  });
  group.add(logCradle);

  // =========================================================================
  // 2.10 牛津基督教堂学院级橡木长餐桌与雕花长凳阵列
  //      （全厅统一阿斯拉皇家蓝金桌旗制式，告别红桌旗空盘桌 + 丰盛摆盘！）
  // =========================================================================
  const tableRunnerTex = makeCanvasTexture(512, 128, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#102b68');
    bg.addColorStop(0.14, '#1648b8');
    bg.addColorStop(0.5, '#1954d4');
    bg.addColorStop(0.86, '#1648b8');
    bg.addColorStop(1.0, '#102b68');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 双道香槟金绣边与雪白细边线
    c.fillStyle = '#e7c570';
    c.fillRect(0, 12, w, 4);
    c.fillRect(0, h - 16, w, 4);
    c.fillStyle = 'rgba(240, 249, 255, 0.72)';
    c.fillRect(0, 20, w, 2);
    c.fillRect(0, h - 22, w, 2);

    // 阿斯拉冰晶菱格星花锦缎暗纹
    c.strokeStyle = 'rgba(236, 206, 126, 0.65)';
    c.lineWidth = 2;
    for (let x = 24; x < w; x += 48) {
      c.beginPath();
      c.moveTo(x, h * 0.5 - 22);
      c.lineTo(x + 20, h * 0.5);
      c.lineTo(x, h * 0.5 + 22);
      c.lineTo(x - 20, h * 0.5);
      c.closePath();
      c.stroke();
      c.fillStyle = '#f5d480';
      c.beginPath();
      c.arc(x, h * 0.5, 4, 0, Math.PI * 2);
      c.fill();
    }
  }, { repeat: true });

  const tableRunnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(tableRunnerTex ? { map: tableRunnerTex } : {}),
    ...buildPbrChannels('tapestry', 3, 1, { normalScale: 0.40 }),
    color: tableRunnerTex ? 0xffffff : 0x1658eb,
    roughness: 0.82,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));

  // 共享 Lathe 车花橡木粗壮桌腿 & 长凳雕花腿（校准适配 0.78m 人体工学餐桌与 0.45m 长凳！）
  const tableBalusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.110, 0.0),
    new THREE.Vector2(0.110, 0.06),
    new THREE.Vector2(0.084, 0.115),
    new THREE.Vector2(0.126, 0.22),
    new THREE.Vector2(0.138, 0.30),
    new THREE.Vector2(0.080, 0.39),
    new THREE.Vector2(0.098, 0.445),
    new THREE.Vector2(0.076, 0.505),
    new THREE.Vector2(0.106, 0.575),
    new THREE.Vector2(0.106, 0.615),
  ], 10));
  const benchBalusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.064, 0.045),
    new THREE.Vector2(0.048, 0.10),
    new THREE.Vector2(0.076, 0.19),
    new THREE.Vector2(0.046, 0.28),
    new THREE.Vector2(0.062, 0.345),
  ], 8));
  const tableBraceCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0.23, 0),
    new THREE.Vector3(0.08, 0.44, 0),
    new THREE.Vector3(0.22, 0.58, 0),
    new THREE.Vector3(0.42, 0.60, 0)
  );
  const tableKneeBraceGeo = tracker.geo(new THREE.TubeGeometry(tableBraceCurve, 10, 0.036, 6, false));

  // 共享精雕餐具与三头哥特银烛台 Lathe / Tube 几何体
  const plateGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.125, 0.0),
    new THREE.Vector2(0.145, 0.012),
    new THREE.Vector2(0.188, 0.028),
    new THREE.Vector2(0.182, 0.033),
    new THREE.Vector2(0.122, 0.015),
    new THREE.Vector2(0.004, 0.013),
  ], 18));
  const gobletGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.046, 0.0),
    new THREE.Vector2(0.038, 0.014),
    new THREE.Vector2(0.014, 0.032),
    new THREE.Vector2(0.024, 0.056),
    new THREE.Vector2(0.013, 0.074),
    new THREE.Vector2(0.046, 0.098),
    new THREE.Vector2(0.056, 0.142),
    new THREE.Vector2(0.060, 0.168),
    new THREE.Vector2(0.052, 0.168),
  ], 14));
  const gobletGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.056, 0.0045, 6, 14));
  const ewerBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.078, 0.0),
    new THREE.Vector2(0.064, 0.035),
    new THREE.Vector2(0.122, 0.125),
    new THREE.Vector2(0.112, 0.215),
    new THREE.Vector2(0.056, 0.285),
    new THREE.Vector2(0.068, 0.345),
    new THREE.Vector2(0.084, 0.375),
  ], 16));
  const ewerHandleGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0.06, 0.33, 0),
    new THREE.Vector3(0.17, 0.34, 0),
    new THREE.Vector3(0.19, 0.19, 0),
    new THREE.Vector3(0.11, 0.13, 0)
  ), 12, 0.012, 6, false));
  const forkGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.012, 0.19));

  // 三头精雕银/黄铜哥特烛台共享几何体
  const candStemGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.096, 0.028),
    new THREE.Vector2(0.048, 0.072),
    new THREE.Vector2(0.026, 0.135),
    new THREE.Vector2(0.045, 0.185),
    new THREE.Vector2(0.024, 0.245),
    new THREE.Vector2(0.052, 0.305),
    new THREE.Vector2(0.064, 0.322),
  ], 12));
  const candBranchLGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0.22, 0),
    new THREE.Vector3(-0.08, 0.17, 0),
    new THREE.Vector3(-0.16, 0.21, 0),
    new THREE.Vector3(-0.17, 0.29, 0)
  ), 12, 0.012, 6, false));
  const candBranchRGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0.22, 0),
    new THREE.Vector3(0.08, 0.17, 0),
    new THREE.Vector3(0.16, 0.21, 0),
    new THREE.Vector3(0.17, 0.29, 0)
  ), 12, 0.012, 6, false));
  const bobecheGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.026, 0.022, 10));
  const taperWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.024, 0.18, 8));
  const taperFlameGeo = tracker.geo(new THREE.ConeGeometry(0.025, 0.082, 6));
  const candFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf78 }));

  // 程序化带面粉割纹乡村欧包贴图（彻底告别秃头橙蛋！）
  const rusticLoafTex = makeCanvasTexture(256, 256, (c, w, h) => {
    const rg = c.createRadialGradient(w * 0.5, h * 0.5, 12, w * 0.5, h * 0.5, w * 0.52);
    rg.addColorStop(0.0, '#d8aa6a');
    rg.addColorStop(0.62, '#c38f4e');
    rg.addColorStop(1.0, '#99642e');
    c.fillStyle = rg;
    c.fillRect(0, 0, w, h);
    // 手工柔白面粉薄撒雾斑
    for (let i = 0; i < 36; i++) {
      const fx = 34 + ((i * 59) % 188);
      const fy = 34 + ((i * 83) % 188);
      const fr = 12 + (i % 16);
      const fg = c.createRadialGradient(fx, fy, 1, fx, fy, fr);
      fg.addColorStop(0, 'rgba(255, 250, 238, 0.42)');
      fg.addColorStop(1, 'rgba(255, 250, 238, 0)');
      c.fillStyle = fg;
      c.beginPath();
      c.arc(fx, fy, fr, 0, Math.PI * 2);
      c.fill();
    }
    // 十字/叶脉欧包割纹（深焦脆边 + 暖奶白气孔内芯）
    const drawScore = (rot) => {
      c.save();
      c.translate(w * 0.5, h * 0.5);
      c.rotate(rot);
      c.fillStyle = '#754117';
      c.beginPath();
      c.ellipse(0, 0, 74, 14, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f5e4be';
      c.beginPath();
      c.ellipse(0, 0, 62, 8.5, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff9ec';
      c.beginPath();
      c.ellipse(0, 0, 44, 3.8, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };
    drawScore(0.45);
    drawScore(0.45 + Math.PI * 0.5);
  });

  const breadMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc99352, roughness: 0.84 }));
  const rusticLoafMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(rusticLoafTex ? { map: rusticLoafTex } : {}),
    color: rusticLoafTex ? 0xffffff : 0xc99352,
    roughness: 0.82,
  }));
  const tableLinenMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf6eedf, roughness: 0.88, side: THREE.DoubleSide }));
  const tableBasketGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.215, 0.055),
    new THREE.Vector2(0.242, 0.105),
    new THREE.Vector2(0.228, 0.110),
    new THREE.Vector2(0.154, 0.018),
    new THREE.Vector2(0.002, 0.015),
  ], 20));
  const tableLinenRimGeo = tracker.geo(new THREE.TorusGeometry(0.226, 0.022, 8, 20));
  tableLinenRimGeo.rotateX(Math.PI * 0.5);
  // 扁圆乡村欧包几何体（顶部平面 UV 映射，清晰呈现面粉割纹！）
  const rusticBouleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.168, 0.032),
    new THREE.Vector2(0.160, 0.068),
    new THREE.Vector2(0.118, 0.098),
    new THREE.Vector2(0.056, 0.114),
    new THREE.Vector2(0.002, 0.118),
  ], 22));
  {
    const bp = rusticBouleGeo.attributes.position;
    const buv = rusticBouleGeo.attributes.uv;
    if (bp && buv) {
      for (let i = 0; i < bp.count; i++) {
        buv.setXY(i, 0.5 + bp.getX(i) / 0.35, 0.5 + bp.getZ(i) / 0.35);
      }
      buv.needsUpdate = true;
    }
  }
  const breadSliceGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.072, 0.024));

  function buildRefectoryTable({ x, z, length = 4.6, depth = 1.25, placeCount = 4, includeDraft = false }) {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);

    // 厚实橡木桌面（精准人体工学顶面 y = 0.780m，匹配 1.65m 角色与 props.js 同步桌面高度！）+ 线脚镶边 + 黄铜包角 + 雕花桌裙
    const tblTopY = 0.780;
    const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length, 0.095, depth)), honeyOakMat);
    top.position.y = tblTopY - 0.0475;
    top.castShadow = true;
    top.receiveShadow = true;
    const topEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length + 0.05, 0.038, depth + 0.05)), darkOakMat);
    topEdge.position.y = tblTopY - 0.082;
    const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.36, 0.115, depth - 0.22)), darkOakMat);
    apron.position.y = tblTopY - 0.155;
    tg.add(top, topEdge, apron);
    // 桌面四角典雅黄铜包角片
    const cornerBracketGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.042, 0.11));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cb = new THREE.Mesh(cornerBracketGeo, brassMat);
        cb.position.set(sx * (length * 0.5 - 0.02), tblTopY - 0.068, sz * (depth * 0.5 - 0.02));
        tg.add(cb);
      }
    }

    // 两侧重型雕花车旋双柱橡木桌腿（Trestle Balusters + 阶梯底座 + 弧形木托撑 + 纵横拉枨）
    const legSpan = length * 0.39;
    const footZOff = (depth - 0.34) * 0.36;
    [-legSpan, legSpan].forEach((lx) => {
      const footBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.075, depth - 0.06)), darkOakMat);
      footBase.position.set(lx, 0.038, 0);
      const footStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.055, depth - 0.18)), honeyOakMat);
      footStep.position.set(lx, 0.092, 0);
      const topBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.08, depth - 0.20)), darkOakMat);
      topBlock.position.set(lx, 0.635, 0);
      tg.add(footBase, footStep, topBlock);

      [-footZOff, footZOff].forEach((lz) => {
        const bal = new THREE.Mesh(tableBalusterGeo, darkOakMat);
        bal.position.set(lx, 0.075, lz);
        bal.castShadow = true;
        tg.add(bal);
      });

      const brace = new THREE.Mesh(tableKneeBraceGeo, honeyOakMat);
      brace.position.set(lx, 0.0, 0);
      if (lx > 0) brace.rotation.y = Math.PI;
      tg.add(brace);
    });

    // 中央厚重贯穿横枨与黄铜榫箍
    const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length * 0.84, 0.10, 0.13)), darkOakMat);
    stretcher.position.y = 0.20;
    [-legSpan, legSpan].forEach((lx) => {
      const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.12, 0.16)), brassMat);
      collar.position.set(lx, 0.20, 0);
      tg.add(collar);
    });
    tg.add(stretcher);

    // 皇家织锦刺绣桌旗（桌面主带 + 左右两端优雅垂坠下摆与金边流苏）
    const runnerW = Math.max(0.32, depth * 0.30);
    const runnerTop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(length + 0.02, runnerW)), tableRunnerMat);
    runnerTop.rotation.x = -Math.PI * 0.5;
    runnerTop.position.y = tblTopY + 0.004;
    tg.add(runnerTop);

    const dropH = 0.32;
    const runnerDropGeo = tracker.geo(new THREE.PlaneGeometry(runnerW, dropH, 12, 10));
    const rdPos = runnerDropGeo.attributes.position;
    for (let i = 0; i < rdPos.count; i++) {
      const px = rdPos.getX(i);
      const py = rdPos.getY(i);
      const u = px / runnerW + 0.5;
      const downT = 0.5 - py / dropH;
      const rollOut = downT < 0.16 ? -Math.pow(1 - downT / 0.16, 2) * 0.018 : 0;
      const foldWave = Math.sin(u * Math.PI * 3.0 + 0.35) * 0.018 * downT * downT
        + Math.sin(u * Math.PI * 5.0) * 0.004 * downT;
      const swayOut = Math.sin(downT * Math.PI) * 0.008;
      rdPos.setZ(i, rollOut + foldWave + swayOut);
    }
    rdPos.needsUpdate = true;
    runnerDropGeo.computeVertexNormals();
    const runnerFringePts = [];
    for (let k = 0; k <= 12; k++) {
      const u = k / 12;
      const lz = (u - 0.5) * (runnerW + 0.01);
      const lx = Math.sin(u * Math.PI * 3.0 + 0.35) * 0.018 + Math.sin(u * Math.PI * 5.0) * 0.004;
      runnerFringePts.push(new THREE.Vector3(lx, 0, lz));
    }
    const fringeBarGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(runnerFringePts), 14, 0.010, 6, false));
    [-1, 1].forEach((side) => {
      const drop = new THREE.Mesh(runnerDropGeo, tableRunnerMat);
      drop.rotation.y = side * Math.PI * 0.5;
      drop.position.set(side * (length * 0.5 + 0.018), tblTopY + 0.001 - dropH * 0.5, 0);
      const fringe = new THREE.Mesh(fringeBarGeo, brassMat);
      fringe.position.set(side * (length * 0.5 + 0.018), tblTopY + 0.001 - dropH, 0);
      if (side < 0) fringe.scale.x = -1;
      tg.add(drop, fringe);
    });

    // 前后两条配套厚实雕花橡木长凳（座顶精确校准 0.450m，严格匹配 0.78m 餐桌与 1.65m 主角腿高！）
    [-depth * 0.69, depth * 0.69].forEach((bz) => {
      const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.24, 0.068, 0.38)), honeyOakMat);
      seat.position.set(0, 0.416, bz);
      seat.castShadow = true;
      seat.receiveShadow = true;
      const seatApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.46, 0.056, 0.28)), darkOakMat);
      seatApron.position.set(0, 0.360, bz);
      const benchStr = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length * 0.74, 0.055, 0.068)), darkOakMat);
      benchStr.position.set(0, 0.145, bz);
      tg.add(seat, seatApron, benchStr);
      [-legSpan * 0.88, legSpan * 0.88].forEach((blx) => {
        const bFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.050, 0.36)), darkOakMat);
        bFoot.position.set(blx, 0.025, bz);
        [-0.09, 0.09].forEach((boz) => {
          const bLeg = new THREE.Mesh(benchBalusterGeo, darkOakMat);
          bLeg.position.set(blx, 0.045, bz + boz);
          tg.add(bLeg);
        });
        tg.add(bFoot);
      });
    });

    // 精美桌面摆盘：车旋白瓷餐盘 + 丰盛烤肉蔬菜/面包餐点 + 银餐具 + 高脚银杯（精准贴合 tblTopY = 0.780）
    const roastMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9c4e24, roughness: 0.46 }));
    const vegMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b8c52, roughness: 0.62 }));
    const roastGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.072, 0.022, 10));
    const vegGeo = tracker.geo(new THREE.SphereGeometry(0.022, 7, 6));
    const stepX = (length - 0.9) / Math.max(1, placeCount - 1);
    for (let i = 0; i < placeCount; i++) {
      const px = placeCount === 1 ? 0 : -((length - 0.9) * 0.5) + i * stepX;
      if (includeDraft && i === 0) continue; // 预留给诺艾儿的作业草稿纸！
      [-depth * 0.28, depth * 0.28].forEach((pz, pSide) => {
        const plate = new THREE.Mesh(plateGeo, porcelainWhiteMat);
        plate.position.set(px, tblTopY + 0.001, pz);
        if ((i + pSide) % 2 === 0 || !includeDraft) {
          const roast = new THREE.Mesh(roastGeo, roastMat);
          roast.scale.set(1.22, 1.0, 0.82);
          roast.position.set(px - 0.02, tblTopY + 0.021, pz);
          const vegA = new THREE.Mesh(vegGeo, vegMat);
          vegA.position.set(px + 0.055, tblTopY + 0.021, pz - 0.028);
          const vegB = new THREE.Mesh(vegGeo, breadMat);
          vegB.scale.set(1.25, 0.85, 1.15);
          vegB.position.set(px + 0.052, tblTopY + 0.021, pz + 0.032);
          tg.add(roast, vegA, vegB);
        }
        const fork = new THREE.Mesh(forkGeo, silverMat);
        fork.position.set(px - 0.23, tblTopY + 0.009, pz);
        const knife = new THREE.Mesh(forkGeo, silverMat);
        knife.position.set(px + 0.23, tblTopY + 0.009, pz);
        const goblet = new THREE.Mesh(gobletGeo, silverMat);
        goblet.position.set(px + 0.18, tblTopY + 0.001, pz * 0.56);
        const gRim = new THREE.Mesh(gobletGoldRimGeo, brassMat);
        gRim.rotation.x = Math.PI * 0.5;
        gRim.position.set(px + 0.18, tblTopY + 0.169, pz * 0.56);
        tg.add(plate, fork, knife, goblet, gRim);
      });
    }

    // 精雕银水壶、亚麻布衬乡村欧包篮与精致小焦糖布丁碟
    const ewerGroup = new THREE.Group();
    ewerGroup.position.set(length * 0.24, tblTopY + 0.001, 0);
    ewerGroup.add(new THREE.Mesh(ewerBodyGeo, silverMat), new THREE.Mesh(ewerHandleGeo, brassMat));
    const breadBasketGroup = new THREE.Group();
    breadBasketGroup.position.set(-length * 0.26, tblTopY + 0.001, 0.04);
    const basket = new THREE.Mesh(tableBasketGeo, honeyOakMat);
    const basketLinen = new THREE.Mesh(tableLinenRimGeo, tableLinenMat);
    basketLinen.position.y = 0.098;
    const loaf = new THREE.Mesh(rusticBouleGeo, rusticLoafMat);
    loaf.scale.set(1.06, 0.92, 0.92);
    loaf.position.set(-0.02, 0.032, 0.0);
    loaf.rotation.y = 0.35;
    const sliceA = new THREE.Mesh(breadSliceGeo, breadMat);
    sliceA.position.set(0.12, 0.074, 0.02);
    sliceA.rotation.set(0.16, -0.35, -0.42);
    breadBasketGroup.add(basket, basketLinen, loaf, sliceA);
    const tblPudding = buildCaramelPudding({ topR: 0.054, botR: 0.072, h: 0.074, withCherry: true, creamCount: 0 });
    tblPudding.position.set(includeDraft ? 0.68 : 0.22, tblTopY + 0.004, 0.02);
    tg.add(ewerGroup, breadBasketGroup, tblPudding);

    // 精雕三头哥特银/黄铜烛台（中心主烛 + 双弧臂侧烛）
    const candXs = includeDraft ? [0.98] : (length >= 4.4 ? [-0.92, 0.92] : [-0.1]);
    candXs.forEach((cx) => {
      const cg = new THREE.Group();
      cg.position.set(cx, tblTopY + 0.001, -0.02);
      const stem = new THREE.Mesh(candStemGeo, silverMat);
      const brL = new THREE.Mesh(candBranchLGeo, brassMat);
      const brR = new THREE.Mesh(candBranchRGeo, brassMat);
      cg.add(stem, brL, brR);

      [[0, 0.32], [-0.17, 0.29], [0.17, 0.29]].forEach(([ox, oy]) => {
        const bob = new THREE.Mesh(bobecheGeo, brassMat);
        bob.position.set(ox, oy, 0);
        const wax = new THREE.Mesh(taperWaxGeo, creamMat);
        wax.position.set(ox, oy + 0.095, 0);
        const fl = new THREE.Mesh(taperFlameGeo, candFlameMat);
        fl.position.set(ox, oy + 0.22, 0);
        cg.add(bob, wax, fl);
      });
      tg.add(cg);
    });

    group.add(tg);
    return tg;
  }

  // 长餐桌组 1：西侧中后排学院长餐桌（x = -14.2, z = -3.25）
  buildRefectoryTable({ x: -14.2, z: -3.25, length: 4.4, depth: 1.22, placeCount: 4 });

  // 长餐桌组 2：诺艾儿的靠窗双人据点长桌（x = 9.8, z = -0.95，与诺艾儿 x=11.4, z=-0.6 及交互点 x=9.8, z=0.2 完美咬合！）
  const noelleTable = buildRefectoryTable({ x: 9.8, z: -0.95, length: 2.65, depth: 1.05, placeCount: 2, includeDraft: true });

  // 摊开在诺艾儿桌上的「水冰魔导作业草稿纸」+ 动态羽毛笔 + 魔导算式微光层 + 精雕奶油果酱黄油司康碟（精准贴合 0.78m 桌面！）
  const draftPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: homeworkDraftTex,
    emissiveMap: homeworkDraftTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.06,
    roughness: 0.82,
  }));
  const draftPaper = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.84, 0.62)), draftPaperMat);
  draftPaper.rotation.set(-Math.PI * 0.5, 0, 0.08);
  draftPaper.position.set(-0.36, 0.789, 0.05);
  noelleTable.add(draftPaper);

  const draftHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const draftHalo = new THREE.Sprite(draftHaloMat);
  draftHalo.position.set(-0.36, 0.96, 0.05);
  draftHalo.scale.set(1.2, 0.9, 1);
  noelleTable.add(draftHalo);

  const inkwell = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.04, 0.058, 0.09, 10)),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x1e3a8a, roughness: 0.15, clearcoat: 1.0 }))
  );
  inkwell.position.set(0.16, 0.825, -0.14);
  noelleTable.add(inkwell);

  const quillGroup = new THREE.Group();
  quillGroup.position.set(0.16, 0.875, -0.14);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.012, 0.42, 6)), porcelainWhiteMat);
  quillShaft.position.y = 0.21;
  const quillPlume = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.052, 0.26, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x7dd3fc, emissiveIntensity: 0.22, roughness: 0.6 }))
  );
  quillPlume.scale.set(1.0, 1.0, 0.32);
  quillPlume.position.y = 0.32;
  quillGroup.add(quillShaft, quillPlume);
  quillGroup.rotation.z = -0.28;
  noelleTable.add(quillGroup);

  // 一盘刚出炉的饱满裂口英式黄油司康（Lathe 鼓肚司康 + 凝脂奶油花 + 覆盆子果酱点缀！）
  const sconePlate = new THREE.Mesh(plateGeo, porcelainWhiteMat);
  sconePlate.position.set(0.28, 0.781, 0.24);
  noelleTable.add(sconePlate);
  const sconeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.050, 0.0),
    new THREE.Vector2(0.055, 0.016),
    new THREE.Vector2(0.046, 0.025),
    new THREE.Vector2(0.056, 0.036),
    new THREE.Vector2(0.045, 0.052),
    new THREE.Vector2(0.022, 0.060),
    new THREE.Vector2(0.002, 0.062),
  ], 14));
  const sconeCreamGeo = tracker.geo(new THREE.SphereGeometry(0.024, 10, 8));
  sconeCreamGeo.scale(1.15, 0.65, 1.15);
  const sconeJamGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));
  sconeJamGeo.scale(1.1, 0.62, 1.1);
  for (let sc = 0; sc < 3; sc++) {
    const sx = 0.22 + sc * 0.062;
    const sz = 0.21 + (sc % 2) * 0.062;
    const scone = new THREE.Mesh(sconeGeo, breadMat);
    scone.position.set(sx, 0.794, sz);
    const scCream = new THREE.Mesh(sconeCreamGeo, creamMat);
    scCream.position.set(sx, 0.858, sz);
    const scJam = new THREE.Mesh(sconeJamGeo, cherryMat);
    scJam.position.set(sx + 0.006, 0.870, sz - 0.004);
    noelleTable.add(scone, scCream, scJam);
  }

  // 长餐桌组 3：外侧左右对称长宴餐桌（移至 ±9.6 彻底避开 ±6.35 前景柱截断，统一阿斯拉蓝金桌旗！）
  buildRefectoryTable({ x: -9.6, z: 4.35, length: 4.8, depth: 1.24, placeCount: 4 });
  buildRefectoryTable({ x: 9.6, z: 4.35, length: 4.8, depth: 1.24, placeCount: 4 });

  // （已彻底拆除原 ±18.2 素白方柱 fgPier，避免与 near.js 前景雕花橡木拱柱打架及吞没挂旗！）

  // =========================================================================
  // 【阶段 3：高质量化】电影级暖光布局、昼夜联动与三套持续运行环境微粒系统
  // =========================================================================

  // 补充 2 盏核心美食地标暖光（同步校准至新吧台与锅口高度，克制暖金亮度杜绝过曝！）
  const puddingSpotLight = new THREE.PointLight(0xfbbf24, 1.55, 10.5, 1.65);
  puddingSpotLight.position.set(-1.6, 2.30, -2.55);
  group.add(puddingSpotLight);

  const curryHearthLight = new THREE.PointLight(0xf97316, 2.35, 11.5, 1.55);
  curryHearthLight.position.set(CURRY_X, 1.95, -2.55);
  group.add(curryHearthLight);

  // 3.1 环境微粒系统 A：布丁圣地周围细碎暖金光点（尺寸缩小 65%+ 改柔和径向羽化光点！）
  const ambientStarCount = 24;
  const ambientStars = [];
  for (let i = 0; i < ambientStarCount; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: goldenStarTex || worldTex.glowDisc(),
      color: i % 3 === 0 ? 0xfff8dc : 0xffdf80,
      transparent: true,
      opacity: 0.40,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    const angle = (i / ambientStarCount) * Math.PI * 2;
    const rad = 0.45 + (i % 5) * 0.28;
    const baseY = 1.12 + (i % 6) * 0.18;
    sp.position.set(-1.6 + Math.cos(angle) * rad, baseY, -3.15 + Math.sin(angle) * rad * 0.42);
    const baseScale = 0.048 + (i % 4) * 0.014;
    sp.scale.set(baseScale, baseScale, 1);
    group.add(sp);
    ambientStars.push({ sp, mat: sm, angle, rad, baseY, baseScale, speed: 0.30 + (i % 5) * 0.10, phase: i * 0.77 });
  }

  // 3.2 环境微粒系统 B：巴依异国咖喱铜锅袅袅升腾的「暖橙热雾」（32 团柔和蒸汽）
  const currySteamCount = 32;
  const currySteams = [];
  for (let i = 0; i < currySteamCount; i++) {
    const colHex = i % 3 === 0 ? 0xfdba74 : i % 3 === 1 ? 0xfde68a : 0xfb923c;
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: colHex,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    group.add(sp);
    currySteams.push({
      sp,
      mat: sm,
      life: i / currySteamCount,
      speed: 0.22 + (i % 5) * 0.055,
      angOff: (i * 2.39996) % (Math.PI * 2),
      rad: 0.12 + (i % 4) * 0.14,
    });
  }

  // 3.3 环境微粒系统 C：大壁炉上方舞动的「暖红火星微粒」（26 颗火星）
  const emberCount = 26;
  const hearthEmbers = [];
  for (let i = 0; i < emberCount; i++) {
    const em = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.leafSprite('ember'),
      color: i % 2 === 0 ? 0xff8a3d : 0xffd166,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(em);
    group.add(sp);
    hearthEmbers.push({
      sp,
      mat: em,
      life: i / emberCount,
      speed: 0.38 + (i % 5) * 0.09,
      offsetX: ((i % 7) - 3) * 0.24,
      offsetZ: ((i % 3) - 1) * 0.16,
      phase: i * 1.13,
    });
  }

  // =========================================================================
  // 【阶段 4：创意化】2 大独创核心动态特效 + 5 项剧情微交互 + 诺艾儿 NPC 彩蛋
  // =========================================================================

  // 4.1 核心亮点 ① 状态与 55 颗「布丁庆典甜蜜金星爆发」粒子池
  let puddingBounceActive = false;
  let puddingBounceT = 0;
  let puddingFlash = 0;
  let puddingMsgIdx = 0;
  const puddingMessages = [
    '✦ 布丁圣地庆典！三层黄金焦糖布丁塔 Q 弹晃动，浓郁蛋奶香与微苦流心焦糖直击灵魂——「这才是转生异世界的终极幸福啊！」',
    '✦ 顶层特大号皇家焦糖布丁在暖灯下泛起蜂蜜流金光泽，舀起一勺入口即化，甜蜜金星在舌尖绽放！',
    '✦ 食堂大厨骄傲地擦了擦围裙：「今天这批焦糖布丁用了北境鲜牛乳，希尔维亚同学要再来一小碟吗？」',
  ];

  const burstStarCount = 55;
  const burstStars = [];
  for (let i = 0; i < burstStarCount; i++) {
    const colHex = i % 3 === 0 ? 0xfef08a : i % 3 === 1 ? 0xfbbf24 : 0xfffbeb;
    const mat = tracker.mat(new THREE.SpriteMaterial({
      map: goldenStarTex || worldTex.glowDisc(),
      color: colHex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    group.add(sp);
    burstStars.push({
      sp,
      mat,
      active: false,
      age: 0,
      maxAge: 2.2,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      scale: 0.28,
    });
  }

  function spawnPuddingStarBurst() {
    for (let i = 0; i < burstStarCount; i++) {
      const p = burstStars[i];
      const theta = (i / burstStarCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const spd = 1.4 + Math.random() * 2.8;
      p.active = true;
      p.age = 0;
      p.maxAge = 1.75 + Math.random() * 1.15;
      p.vx = Math.cos(theta) * spd;
      p.vy = 2.4 + Math.random() * 2.9;
      p.vz = Math.sin(theta) * spd * 0.65 + 0.5;
      p.spin = (Math.random() - 0.5) * 7.0;
      p.scale = 0.22 + Math.random() * 0.24;
      p.sp.position.set(-1.6 + (Math.random() - 0.5) * 0.36, 1.82 + Math.random() * 0.22, -3.15 + (Math.random() - 0.5) * 0.28);
      p.sp.scale.set(p.scale, p.scale, 1);
      p.sp.visible = true;
      p.mat.opacity = 1.0;
    }
  }

  // 4.2 核心亮点 ② 状态与 70 粒「巴依异国咖喱香料光雾漩涡」粒子池
  let curryLidOpen = false;
  let curryLidProgress = 0; // 0 = 盖上, 1 = 完全掀开侧悬
  let curryWaveAge = 99;
  let curryMsgIdx = 0;
  const curryOpenMessages = [
    '✦ 掀开沉重的黄铜锅盖！浓郁炽热的姜黄、藏红花与肉桂香气喷薄而出，满厅瞬间弥漫《异国之味》的黄金暖雾！',
    '✦ 锅内巴依异国咖喱金汤剧烈咕嘟翻涌，辛香与椰奶醇厚交织——阿琼在后厨挥着大木勺大喊：「刚熬出第一锅，快趁热盛一碗！」',
    '✦ 暖橙色香料光雾化作金色漩涡冲向彩窗穹顶，连隔壁桌啃面包的学员都忍不住探头深吸了一口气！',
  ];

  const vortexCount = 70;
  const curryVortex = [];
  const vortexPalette = [0xf97316, 0xfb923c, 0xfacc15, 0xfdba74, 0xea580c];
  for (let i = 0; i < vortexCount; i++) {
    const mat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: vortexPalette[i % vortexPalette.length],
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    group.add(sp);
    curryVortex.push({
      sp,
      mat,
      active: false,
      age: 0,
      maxAge: 2.6,
      angle: 0,
      angVel: 0,
      radStart: 0.2,
      radGrow: 0.6,
      vy: 1.5,
      baseScale: 0.6,
    });
  }

  function spawnCurrySpiceVortex() {
    curryWaveAge = 0;
    for (let i = 0; i < vortexCount; i++) {
      const v = curryVortex[i];
      v.active = true;
      v.age = -Math.random() * 0.48; // 交错喷涌，形成连绵螺旋雾柱
      v.maxAge = 2.0 + Math.random() * 1.35;
      v.angle = (i / vortexCount) * Math.PI * 6 + Math.random() * 0.5;
      v.angVel = 2.2 + Math.random() * 2.1;
      v.radStart = 0.12 + Math.random() * 0.45;
      v.radGrow = 0.75 + Math.random() * 1.15;
      v.vy = 1.45 + Math.random() * 1.45;
      v.baseScale = 0.55 + Math.random() * 0.75;
      v.sp.visible = false;
      v.mat.opacity = 0;
    }
  }

  // 4.3 其余三项微交互动画状态
  let blackboardFlash = 0;
  let blackboardMsgIdx = 0;
  const blackboardLines = [
    '黑板菜单：「今日限量 皇家焦糖鸡蛋布丁 下午四点半新鲜出炉，先到先得！」',
    '黑板菜单：「阿琼新研·巴依异国黄金咖喱，搭配手拍黄油烤馕，暖胃驱寒绝配！」',
    '黑板角落粉笔字：「温馨提示：请勿在布丁塔前施放冰系保鲜咒——上次布丁被冻成砖头差点崩断银勺！」',
    '黑板菜单：「靠窗茶歇套餐：伯爵红茶一壶 + 刚出炉黄油司康三枚，附赠温暖夕阳一份。」',
  ];

  let quillWriteTimer = 0;
  let draftGlowBoost = 0;
  let homeworkMsgIdx = 0;
  const homeworkLines = [
    '羽毛笔在草稿纸上欢快轻点，水汽凝结公式泛起淡蓝微光——角落里诺艾儿偷偷画的小布丁正冲你眨眼！',
    '你一边啃着酥香黄油司康，一边帮诺艾儿补全三重冰晶折射算式；诺艾儿小声嘟囔：「写完最后两行我们就去抢第二轮布丁！」',
    '安娜·贝尔导师的随堂作业笔记被工整填满，纸角沾着淡淡的伯爵红茶香与焦糖气息，是学院里最悠闲惬意的午后。',
  ];

  let hearthEmberBoost = 0;

  // 4.4 为 5 项微交互构建近距浮现地面符印（远观归零隐去，彻底清理裸露淡黄咖啡渍圆环！）
  const interactMarkers = [];
  function addInteractMarker(x, z, color = 0x60a5fa) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.46, isPortal: false, opacity: 0.0 });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interactMarkers.push({ mk, x, z });
    return mk;
  }

  addInteractMarker(-1.6, -1.5, 0xfde68a);    // 亮点① 布丁圣地
  addInteractMarker(CURRY_X, -1.5, 0xfde68a); // 亮点② 巴依异国咖喱
  addInteractMarker(-5.65, -1.65, 0xfde68a);  // 微交互③ 今日特供黑板菜单
  addInteractMarker(9.8, 0.2, 0xfde68a);      // 微交互④ 诺艾儿靠窗作业桌
  addInteractMarker(13.8, -1.5, 0xfde68a);    // 微交互⑤ 食堂大壁炉

  const interactables = [
    {
      id: 'pudding_sanctuary',
      label: '布丁圣地·黄金焦糖布丁塔',
      prompt: '按 [E] 触发「布丁圣地」特大号皇家焦糖布丁庆典',
      x: -1.6,
      z: -1.5,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        puddingBounceActive = true;
        puddingBounceT = 0;
        puddingFlash = 1.0;
        spawnPuddingStarBurst();
        playSfx('chime');
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 6.2, x: -1.6, y: 2.8, z: -2.4 });
        notify(puddingMessages[puddingMsgIdx % puddingMessages.length], 4200);
        puddingMsgIdx++;
      },
    },
    {
      id: 'bayi_curry_cauldron',
      label: '第一锅巴依异国咖喱',
      prompt: '按 [E] 掀开 / 盖上「第一锅巴依异国咖喱」黄铜锅盖',
      x: CURRY_X,
      z: -1.5,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        curryLidOpen = !curryLidOpen;
        playSfx('fire');
        playSfx('water');
        triggerAtmospherePulse({ color: 0xf97316, intensity: 6.5, x: CURRY_X, y: 2.8, z: -2.4 });
        if (curryLidOpen) {
          spawnCurrySpiceVortex();
          notify(curryOpenMessages[curryMsgIdx % curryOpenMessages.length], 4400);
          curryMsgIdx++;
        } else {
          notify('你轻轻盖回温热的黄铜锅盖，留住小火慢炖的异国香料精髓，空气中仍久久萦绕着诱人的黄金咖喱香！', 3800);
        }
      },
    },
    {
      id: 'special_menu_blackboard',
      label: '查看今日特供黑板菜单',
      prompt: '按 [E] 细读今日特供黑板菜单',
      x: -5.65,
      z: -1.65,
      radius: 1.95,
      onInteract({ notify, playSfx }) {
        blackboardFlash = 1.0;
        playSfx('paper');
        notify(blackboardLines[blackboardMsgIdx % blackboardLines.length], 4200);
        blackboardMsgIdx++;
      },
    },
    {
      id: 'noelle_study_table',
      label: '靠窗长桌·与诺艾儿合写作业草稿',
      prompt: '按 [E] 与诺艾儿合写水冰魔导作业草稿',
      x: 9.8,
      z: 0.2,
      radius: 1.65,
      onInteract({ notify, playSfx }) {
        quillWriteTimer = 3.2;
        draftGlowBoost = 1.0;
        playSfx('paper');
        playSfx('chime');
        notify(homeworkLines[homeworkMsgIdx % homeworkLines.length], 4300);
        homeworkMsgIdx++;
      },
    },
    {
      id: 'cafeteria_fireplace',
      label: '在食堂大壁炉边烤火暖手',
      prompt: '按 [E] 在食堂大壁炉边添柴暖手',
      x: 13.8,
      z: -1.5,
      radius: 2.0,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fireplace.stoke(1.8);
        hearthEmberBoost = 1.0;
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xff7b29, intensity: 4.8, x: 13.8, y: 2.2, z: -2.4 });
        notify('炉中橡木柴火噼啪爆响，橘红暖意裹住微凉的指尖，窗外寒意被彻底隔绝在这座飘满焦糖与咖喱香的大厅之外。', 4000);
      },
    },
  ];

  // 4.5 NPC 彩蛋：靠窗热情占座的诺艾儿
  const npcs = [
    {
      spriteId: 'noelle',
      name: '诺艾儿',
      x: 11.4,
      z: -0.6,
      facing: -1,
      height: 2.34,
      greeting: '希尔维亚！快坐快坐，我帮你占好靠窗位置啦——今天甜品台刚端出特大号焦糖布丁，还有阿琼那锅香到不行的异国咖喱！',
    },
  ];

  // =========================================================================
  // 【阶段 5：检查】逐帧物理/光影/昼夜天气联动 update() 与零泄漏 dispose()
  // =========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(dt || 0.016, 0.08);
    const sunFactor = env.sunFactor ?? 0.3;
    const duskFactor = env.duskFactor ?? 1.0;
    const nightFactor = env.nightFactor ?? 0.25;
    const rainIntensity = env.rainIntensity ?? 0;
    const fogDensity = env.fogDensity ?? 0;
    const windStrength = env.windStrength ?? 0.22;
    const lightningFlash = env.lightningFlash ?? 0;
    const playerX = env.playerX ?? 0;
    const playerZ = env.playerZ ?? 0;
    const safeEnv = {
      sunFactor,
      duskFactor,
      nightFactor,
      rainIntensity,
      fogDensity,
      windStrength,
      lightningFlash,
      playerX,
      playerZ,
    };

    // 1. 蓝紫大教堂彩窗（校准至 Obs-RefBenchmarks-1 蓝青紫宝石区间 0.72–0.92，零白爆与粉漂）与柔和前移体积光束联动
    for (let i = 0; i < gothicWindows.length; i++) {
      const gw = gothicWindows[i];
      gw.win.update(elapsed, safeEnv);
      if (gw.win.glassMat) {
        const targetEmis = gw.isCenter
          ? Math.min(0.84, Math.max(0.72, 0.74 + sunFactor * 0.06 + duskFactor * 0.03 + lightningFlash * 0.04))
          : Math.min(0.92, Math.max(0.76, 0.78 + sunFactor * 0.08 + duskFactor * 0.04 + lightningFlash * 0.04));
        gw.win.glassMat.emissiveIntensity = targetEmis;
      }
    }
    for (let i = 0; i < windowShafts.length; i++) {
      windowShafts[i].update(elapsed, safeEnv);
    }

    // 2. 吊灯烛火 & 壁炉火光随黄昏/夜晚倍增温馨暖度
    const warmBoost = 0.72 + duskFactor * 0.30 + nightFactor * 0.48 + fogDensity * 0.16 + lightningFlash * 0.12;
    for (let i = 0; i < chandeliers.length; i++) {
      chandeliers[i].setBoost(warmBoost);
      chandeliers[i].update(elapsed);
    }
    fireplace.update(elapsed);
    hearthBackGlowMat.opacity = 0.36 + 0.08 * Math.sin(elapsed * 7.2) + hearthEmberBoost * 0.18;

    // 3. 挂旗占位循环（统一由 props.js 柱挂蓝金院旗驱动）
    for (let i = 0; i < houseBanners.length; i++) {
      const b = houseBanners[i];
      b.cloth.rotation.x = Math.sin(elapsed * 1.4 + b.phase) * 0.03;
    }

    // 4. 出口与微交互地面符印（微交互仅在主角靠近 3.2m 内柔和显现，平时地面纯净零咖啡渍圆环）
    for (let i = 0; i < portalMarkers.length; i++) {
      portalMarkers[i].update(elapsed + i * 0.45);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed + i * 0.62);
      const dist = Math.hypot(playerX - im.x, playerZ - im.z);
      const prox = Math.max(0, Math.min(1, (3.2 - dist) / 1.8));
      const ringMesh = im.mk.group.children[0];
      const gemMesh = im.mk.group.children[1];
      if (ringMesh && ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity) {
        ringMesh.material.uniforms.uOpacity.value = prox * 0.22;
      }
      if (gemMesh && gemMesh.material) {
        gemMesh.material.opacity = 0.08 + prox * 0.42;
      }
    }
    for (let i = 0; i < portalArchHalos.length; i++) {
      portalArchHalos[i].opacity = (0.20 + nightFactor * 0.16 + duskFactor * 0.10) * (0.9 + 0.1 * Math.sin(elapsed * 2.4 + i));
    }

    // 5. 亮点 ①：布丁塔 Q 弹体积守恒弹性阻尼震荡 + 克制温润光泽（绝不顶爆死白）
    if (puddingBounceActive) {
      puddingBounceT += safeDt;
      const decay = Math.exp(-3.1 * puddingBounceT);
      const osc = Math.cos(17.5 * puddingBounceT);
      const sy = Math.max(0.68, 1.0 + 0.34 * decay * osc);
      const sxz = 1.0 / Math.sqrt(sy);
      heroCrownPudding.scale.set(sxz, sy, sxz);
      heroCrownPudding.position.y = 0.630 + Math.max(0, Math.sin(17.5 * puddingBounceT)) * 0.075 * decay;

      const syMid = Math.max(0.84, 1.0 + 0.14 * decay * Math.cos(16.0 * puddingBounceT - 0.5));
      const sxzMid = 1.0 / Math.sqrt(syMid);
      puddingTier2.scale.set(sxzMid, syMid, sxzMid);
      const syBot = Math.max(0.91, 1.0 + 0.07 * decay * Math.cos(14.5 * puddingBounceT - 1.0));
      const sxzBot = 1.0 / Math.sqrt(syBot);
      puddingTier1.scale.set(sxzBot, syBot, sxzBot);

      for (let i = 0; i < miniPuddings.length; i++) {
        const ms = 1.0 + 0.16 * decay * Math.cos(19.0 * puddingBounceT - i * 0.4);
        miniPuddings[i].scale.set(1 / Math.sqrt(ms), ms, 1 / Math.sqrt(ms));
      }

      if (puddingBounceT > 2.4) {
        puddingBounceActive = false;
        heroCrownPudding.scale.set(1, 1, 1);
        heroCrownPudding.position.y = 0.630;
        puddingTier2.scale.set(1, 1, 1);
        puddingTier1.scale.set(1, 1, 1);
        for (let i = 0; i < miniPuddings.length; i++) miniPuddings[i].scale.set(1, 1, 1);
      }
    } else {
      const idleBreath = 1.0 + Math.sin(elapsed * 2.2) * 0.010;
      heroCrownPudding.scale.set(1 / Math.sqrt(idleBreath), idleBreath, 1 / Math.sqrt(idleBreath));
    }

    puddingFlash = Math.max(0, puddingFlash - safeDt * 0.65);
    const puddingProx = Math.max(0, 1 - Math.hypot(playerX - (-1.6), playerZ - (-1.5)) / 5.5);
    caramelMat.emissiveIntensity = 0.05 + puddingFlash * 0.28 + 0.015 * Math.sin(elapsed * 3.1);
    custardMat.emissiveIntensity = 0.12 + puddingFlash * 0.35 + duskFactor * 0.04;
    puddingGlowSpriteMat.opacity = Math.min(0.28, 0.09 + duskFactor * 0.04 + nightFactor * 0.05 + puddingFlash * 0.14);
    puddingSpotLight.intensity = (1.35 + duskFactor * 0.38 + nightFactor * 0.55 + puddingProx * 0.25 + puddingFlash * 1.45) * (0.97 + 0.03 * Math.sin(elapsed * 5.2));

    // 55 颗爆发金星粒子物理更新
    for (let i = 0; i < burstStarCount; i++) {
      const p = burstStars[i];
      if (!p.active) continue;
      p.age += safeDt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.sp.visible = false;
        continue;
      }
      p.vy -= 2.45 * safeDt;
      p.vx *= 1 - safeDt * 0.55;
      p.vz *= 1 - safeDt * 0.55;
      p.sp.position.x += p.vx * safeDt;
      p.sp.position.y += p.vy * safeDt;
      p.sp.position.z += p.vz * safeDt;
      if (p.sp.position.y < 0.25) {
        p.sp.position.y = 0.25;
        p.vy *= -0.35;
      }
      p.mat.rotation += p.spin * safeDt;
      const tNorm = p.age / p.maxAge;
      const twinkle = 0.72 + 0.28 * Math.sin(elapsed * 18 + i * 1.7);
      p.mat.opacity = Math.sin(tNorm * Math.PI) * twinkle * 0.85;
      const sc = p.scale * 0.55 * (0.65 + 0.55 * (1 - tNorm));
      p.sp.scale.set(sc, sc, 1);
    }

    // 布丁圣地柔和暖金微光点
    for (let i = 0; i < ambientStarCount; i++) {
      const a = ambientStars[i];
      const ang = a.angle + elapsed * a.speed;
      a.sp.position.x = -1.6 + Math.cos(ang) * a.rad;
      a.sp.position.y = a.baseY + Math.sin(elapsed * 1.9 + a.phase) * 0.18;
      a.sp.position.z = -3.15 + Math.sin(ang) * a.rad * 0.40;
      const tw = 0.42 + 0.58 * Math.sin(elapsed * 4.0 + a.phase);
      a.mat.opacity = tw * (0.34 + duskFactor * 0.14 + nightFactor * 0.18 + puddingFlash * 0.22);
      const s = a.baseScale * (0.82 + tw * 0.36);
      a.sp.scale.set(s, s, 1);
    }

    // 6. 亮点 ②：巴依异国咖喱黄铜锅盖平滑启闭 + 沸腾金汤 + 气泡 + 70 粒香料光雾漩涡
    const targetOpen = curryLidOpen ? 1.0 : 0.0;
    curryLidProgress += (targetOpen - curryLidProgress) * (1 - Math.exp(-safeDt * 4.8));

    const rattle = (1 - curryLidProgress) * Math.sin(elapsed * 22.0) * 0.006;
    const liftArc = Math.sin(curryLidProgress * Math.PI) * 0.34;
    curryLidGroup.position.set(
      curryLidProgress * 0.68,
      potRimY + 0.015 + curryLidProgress * 0.46 + liftArc + Math.abs(rattle),
      0.02 - curryLidProgress * 0.22
    );
    curryLidGroup.rotation.set(
      curryLidProgress * 0.22,
      curryLidProgress * 0.35,
      -curryLidProgress * 0.68 + rattle * 2.2
    );

    const boilLevel = 0.38 + curryLidProgress * 0.92;
    currySoupMat.uniforms.uTime.value = elapsed;
    currySoupMat.uniforms.uBoil.value = boilLevel;
    currySoupMat.uniforms.uGlow.value = 0.95 + curryLidProgress * 0.35 + duskFactor * 0.1;

    for (let i = 0; i < curryBubbles.length; i++) {
      const b = curryBubbles[i];
      const cyc = (elapsed * (1.1 + boilLevel * 1.45) + b.phase) % 1.0;
      const pop = Math.sin(cyc * Math.PI);
      b.mesh.position.set(b.baseX, potRimY - 0.045 + cyc * 0.065, b.baseZ);
      const bs = (0.35 + pop * 0.95) * (0.75 + curryLidProgress * 0.55);
      b.mesh.scale.setScalar(bs);
      b.mesh.visible = pop > 0.08;
    }

    // 灶台炭火与咖喱区暖橙灯（严格对齐 CURRY_X = 5.88，余烬自发光 <= 0.65 + 多层小火舌自然跃动！）
    const curryProx = Math.max(0, 1 - Math.hypot(playerX - CURRY_X, playerZ - (-1.5)) / 5.5);
    fireboxEmberMat.emissiveIntensity = Math.min(0.65, 0.42 + Math.sin(elapsed * 8.5) * 0.10 + curryLidProgress * 0.10);
    for (let i = 0; i < curryFireTongues.length; i++) {
      const ft = curryFireTongues[i];
      const lick = 0.86 + 0.24 * Math.sin(elapsed * 10.2 + ft.phase) + curryLidProgress * 0.16;
      ft.rig.scale.set(1.0, lick, 1.0);
      ft.rig.rotation.z = Math.sin(elapsed * 6.8 + ft.phase) * 0.12;
    }
    curryHearthLight.intensity = (1.95 + duskFactor * 0.55 + nightFactor * 0.8 + curryProx * 0.35 + curryLidProgress * 1.35) * (0.94 + 0.06 * Math.sin(elapsed * 8.1));

    if (curryWaveAge < 1.35) {
      curryWaveAge += safeDt;
      const wn = curryWaveAge / 1.35;
      const ws = 1.0 + wn * 2.2;
      curryWaveRing.scale.set(ws, ws, 1);
      curryWaveRing.position.y = potRimY + 0.025 + wn * 0.62;
      curryWaveRingMat.opacity = (1 - wn) * 0.75;
    } else {
      curryWaveRingMat.opacity = 0;
    }

    const steamIntensity = 0.32 + curryLidProgress * 0.68;
    for (let i = 0; i < currySteamCount; i++) {
      const st = currySteams[i];
      st.life = (st.life + safeDt * st.speed * (0.75 + curryLidProgress * 0.85)) % 1.0;
      const ang = st.angOff + elapsed * (0.9 + curryLidProgress * 1.1) + st.life * 2.4;
      const r = st.rad * (0.42 + st.life * (0.95 + curryLidProgress * 0.72));
      st.sp.position.set(
        CURRY_X + Math.cos(ang) * r,
        potRimY + 0.04 + st.life * (1.25 + curryLidProgress * 0.92),
        CURRY_Z + 0.02 + Math.sin(ang) * r * 0.65
      );
      const sc = (0.24 + st.life * (0.56 + curryLidProgress * 0.48));
      st.sp.scale.set(sc, sc, 1);
      st.mat.opacity = Math.sin(st.life * Math.PI) * 0.28 * steamIntensity;
    }

    for (let i = 0; i < vortexCount; i++) {
      const v = curryVortex[i];
      if (!v.active) continue;
      v.age += safeDt;
      if (v.age < 0) continue;
      if (v.age >= v.maxAge) {
        if (curryLidOpen && i % 2 === 0) {
          v.age = 0;
        } else {
          v.active = false;
          v.sp.visible = false;
          continue;
        }
      }
      v.sp.visible = true;
      const tn = v.age / v.maxAge;
      const ang = v.angle + v.angVel * v.age;
      const rad = v.radStart * 0.75 + tn * v.radGrow * 0.80;
      v.sp.position.set(
        CURRY_X + Math.cos(ang) * rad,
        potRimY + 0.06 + v.age * v.vy,
        CURRY_Z + 0.02 + Math.sin(ang) * rad * 0.72
      );
      const sc = v.baseScale * (0.45 + tn * 1.45);
      v.sp.scale.set(sc, sc, 1);
      v.mat.opacity = Math.sin(tn * Math.PI) * 0.48;
    }

    // 7. 壁炉暖红火星环境微粒
    hearthEmberBoost = Math.max(0, hearthEmberBoost - safeDt * 0.55);
    for (let i = 0; i < emberCount; i++) {
      const eb = hearthEmbers[i];
      eb.life = (eb.life + safeDt * eb.speed * (1.0 + hearthEmberBoost * 0.9)) % 1.0;
      const swayX = Math.sin(elapsed * 3.8 + eb.phase) * 0.22;
      eb.sp.position.set(
        13.8 + eb.offsetX + swayX,
        0.55 + eb.life * (2.3 + hearthEmberBoost * 1.2),
        -3.32 + eb.offsetZ + Math.cos(elapsed * 2.9 + eb.phase) * 0.1
      );
      const sc = (0.09 + (1 - eb.life) * 0.11) * (1 + hearthEmberBoost * 0.45);
      eb.sp.scale.set(sc, sc, 1);
      eb.mat.opacity = Math.sin(eb.life * Math.PI) * (0.68 + nightFactor * 0.18 + hearthEmberBoost * 0.25);
    }

    // 8. 黑板顶灯闪亮与诺艾儿桌面羽毛笔自动书写动画
    blackboardFlash = Math.max(0, blackboardFlash - safeDt * 1.15);
    const bbPulse = 1.0 + blackboardFlash * 1.25 * (0.85 + 0.15 * Math.sin(elapsed * 22));
    bbBulbMat.emissiveIntensity = (1.1 + duskFactor * 0.35 + nightFactor * 0.55) * bbPulse;
    bbLampHaloMat.opacity = Math.min(0.55, (0.22 + duskFactor * 0.10 + nightFactor * 0.16) * bbPulse);
    bbFaceMat.emissiveIntensity = Math.min(0.36, 0.12 + blackboardFlash * 0.22);

    if (quillWriteTimer > 0) {
      quillWriteTimer = Math.max(0, quillWriteTimer - safeDt);
      const wt = elapsed * 10.5;
      quillGroup.position.set(
        -0.36 + Math.sin(wt * 0.35) * 0.24,
        0.825 + Math.abs(Math.sin(wt)) * 0.055,
        0.04 + Math.cos(wt * 0.5) * 0.14
      );
      quillGroup.rotation.set(Math.sin(wt) * 0.16, 0, -0.32 + Math.cos(wt * 1.2) * 0.18);
    } else {
      // 平滑归位至墨水瓶旁
      quillGroup.position.x += (0.16 - quillGroup.position.x) * (1 - Math.exp(-safeDt * 5.0));
      quillGroup.position.y += (0.875 - quillGroup.position.y) * (1 - Math.exp(-safeDt * 5.0));
      quillGroup.position.z += (-0.14 - quillGroup.position.z) * (1 - Math.exp(-safeDt * 5.0));
      quillGroup.rotation.set(0, 0, -0.28 + Math.sin(elapsed * 1.8) * 0.03);
    }

    draftGlowBoost = Math.max(0, draftGlowBoost - safeDt * 0.42);
    draftPaperMat.emissiveIntensity = 0.05 + draftGlowBoost * 0.65 + nightFactor * 0.08 + sunFactor * 0.02;
    draftHaloMat.opacity = 0.06 + draftGlowBoost * 0.52 * (0.85 + 0.15 * Math.sin(elapsed * 6.0));
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs,
    update,
    dispose,
  };
}
