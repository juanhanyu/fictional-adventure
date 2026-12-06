(function(global){
'use strict';
/**
 * wind_god_altar.js
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 场景模块
 * 场景：风暴眼 · 云巅风神古祭坛（卷三第 4.2 章《风暴眼》史诗 Boss 级苍穹神域）
 *
 * 五阶段只增不减精制架构：
 * 1. 精制：万丈翻涌云海浮空地貌、三层同心古白石圆台、左右浮空断桥、8 根后弧残破巨柱、云海浮空古神殿断柱群与悬浮巨岩碎片；
 * 2. 再精细化：4 套高分辨率程序化 Canvas 纹理（星盘符文阵/符文环带/三段刻铭碑/发光飞羽）、四大核心地标精雕；
 * 3. 高质量化：5 套自定义 GLSL Shader（漩涡云海、26m 雷云风暴墙、高空风暴眼极光风冠、猎猎风绸带、通天螺旋风柱）、6 道 3D 锯齿青白闪电弧与实时动态光影；
 * 4. 创意化：「风暴眼全开·风神试剑雷环」+「云海御风滑翔点」2 大震撼奇观 + 铭文逐段点亮 + 青铜风仪实时逆转全场气流；
 * 5. 检查：零外部 import、严格 walkBounds/视角防遮挡、tracker 全资源释放、update 零 GC 分配；
 *    终章精修增补：替换远景两侧简陋黑圆锥为漂浮在云海中的风化古神殿断裂石柱与悬浮巨岩碎片，相机后撤约 7.3%（dist 16.4→17.6, lookY 5.35, fov 44）让最外层巨型翠绿风神符文石环顶部完整入框不切顶。
 */

const SCENE_META = {
  id: 'wind_god_altar',
  walkBounds: { minX: -16.5, maxX: 16.5, minZ: -2.4, maxZ: 2.5 },
  camera: { height: 5.5, dist: 17.6, fov: 44, lookY: 5.35, minX: -10.5, maxX: 10.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['风暴眼全开·风神试剑雷环', '云海御风滑翔点'],
};

/* ============================================================================
 * 确定性伪随机数与辅助工具（零外部依赖）
 * ============================================================================ */
function createSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') {
    return null;
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 轻量 2D 确定性值噪声与分形噪声（用于程序化高频石材凹凸法线与干湿粗糙度图，浏览器与 Node 100% 零依赖） */
function hash2i(ix, iy, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function tileNoise2D(u, v, px, py, seed) {
  const x = ((u % 1) + 1) % 1 * px;
  const y = ((v % 1) + 1) % 1 * py;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = (x0 + 1) % px;
  const y1 = (y0 + 1) % py;
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2i(x0, y0, seed);
  const b = hash2i(x1, y0, seed);
  const c = hash2i(x0, y1, seed);
  const d = hash2i(x1, y1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

function tileFbm2D(u, v, px, py, seed) {
  let sum = 0;
  let amp = 0.52;
  let norm = 0;
  for (let o = 0; o < 3; o++) {
    sum += tileNoise2D(u, v, px << o, py << o, seed + o * 79) * amp;
    norm += amp;
    amp *= 0.48;
  }
  return sum / norm;
}

/** 由高度缓冲生成高频 Sobel 法线 DataTexture（纯 TypedArray，零 DOM 依赖，anisotropy=16） */
function buildNormalDataTexture(THREE, tracker, heightBuf, w, h, strength = 2.6, repeat = true) {
  const data = new Uint8Array(w * h * 4);
  const wrap = (val, max) => (repeat ? ((val % max) + max) % max : Math.max(0, Math.min(max - 1, val)));
  for (let y = 0; y < h; y++) {
    const ym = wrap(y - 1, h);
    const yp = wrap(y + 1, h);
    for (let x = 0; x < w; x++) {
      const xm = wrap(x - 1, w);
      const xp = wrap(x + 1, w);
      const tl = heightBuf[ym * w + xm];
      const t = heightBuf[ym * w + x];
      const tr = heightBuf[ym * w + xp];
      const l = heightBuf[y * w + xm];
      const r = heightBuf[y * w + xp];
      const bl = heightBuf[yp * w + xm];
      const b = heightBuf[yp * w + x];
      const br = heightBuf[yp * w + xp];
      const gx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const gy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      let nx = -gx * strength;
      let ny = -gy * strength;
      let nz = 1.0;
      const inv = 1.0 / Math.max(1e-5, Math.hypot(nx, ny, nz));
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const idx = (y * w + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = tracker.tex(new THREE.DataTexture(data, w, h, THREE.RGBAFormat));
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 0. 高频古希腊风化大理石砌石/石板 PBR 纹理套组（漫反射 + 高频 Sobel 法线 + 真实砖缝/裂纹粗糙度图）
 *    强化不规则错缝单砖随机明暗与冷暖微差、单砖独立微倾角、圆角风化崩缺倒角、深风化裂纹与砖缝 AO、
 *    多尺度风蚀蜂窝麻点起伏；砖缝与深裂纹哑光 0.93~0.98，风化麻点 0.82~0.92，踏磨砖心 0.64~0.78，
 *    微湿雨洼 0.50~0.60 柔光不死白，让古石祭坛在阳光/月光下呈现真实雕刻石材厚重感！
 */
function createTempleStonePbrSet(THREE, tracker, {
  size = 256,
  cols = 4,
  rows = 8,
  baseHex = [214, 224, 236],
  mortarHex = [62, 74, 94],
  seed = 7331,
  wetPuddle = false,
  repeatX = 1,
  repeatY = 1,
  normalStrength = 3.8,
  brickContrast = 1.0,
  crackIntensity = 1.0,
  pitIntensity = 1.0,
} = {}) {
  const w = size;
  const h = size;
  const diffData = new Uint8Array(w * h * 4);
  const roughData = new Uint8Array(w * h * 4);
  const heightBuf = new Float32Array(w * h);

  const clamp01 = (val) => (val < 0 ? 0 : val > 1 ? 1 : val);
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
    return t * t * (3 - 2 * t);
  };

  // 为每行生成确定性不规则错缝分界（彻底告别呆板等宽瓷砖感）
  const rowSplits = [];
  for (let r = 0; r < rows; r++) {
    const splits = [];
    const baseShift = ((r * 0.37 + hash2i(r, 13, seed + 5) * 0.28) % 1.0);
    for (let c = 0; c < cols; c++) {
      const jitter = (hash2i(c, r, seed + 29) - 0.5) * (0.28 / cols);
      splits.push((baseShift + c / cols + jitter + 1.0) % 1.0);
    }
    splits.sort((a, b) => a - b);
    rowSplits.push(splits);
  }

  // 预计算每块古石砖的随机明暗倍率、冷暖色温微偏、独立高程差、微倾角与磨损度
  const totalBricks = rows * cols;
  const brickLum = new Float32Array(totalBricks);
  const brickTemp = new Float32Array(totalBricks);
  const brickElev = new Float32Array(totalBricks);
  const brickTiltX = new Float32Array(totalBricks);
  const brickTiltY = new Float32Array(totalBricks);
  const brickWear = new Float32Array(totalBricks);
  const brickCorner = new Float32Array(totalBricks);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const bi = r * cols + c;
      const h1 = hash2i(c * 7 + 3, r * 11 + 5, seed + 101);
      const h2 = hash2i(c * 13 + 7, r * 17 + 11, seed + 211);
      const h3 = hash2i(c * 19 + 13, r * 23 + 17, seed + 307);
      const h4 = hash2i(c * 29 + 19, r * 31 + 23, seed + 409);
      const h5 = hash2i(c * 37 + 29, r * 41 + 31, seed + 521);
      const h6 = hash2i(c * 43 + 37, r * 47 + 41, seed + 613);
      // 保证相邻砖明暗反差鲜明（±11.5% * brickContrast）+ 微妙冷银蓝/暖古石色温差
      const checkerBias = ((r + c) & 1) ? 0.032 : -0.032;
      brickLum[bi] = 1.0 + ((h1 - 0.5) * 0.23 + checkerBias) * brickContrast;
      brickTemp[bi] = (h2 - 0.5) * 14.0 * brickContrast;
      brickElev[bi] = (h3 - 0.5) * 0.11;
      brickTiltX[bi] = (h4 - 0.5) * 0.16;
      brickTiltY[bi] = (h5 - 0.5) * 0.16;
      brickWear[bi] = h6;
      brickCorner[bi] = 0.048 + hash2i(bi, 71, seed + 709) * 0.036;
    }
  }

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;

      // 轻微手工砌石边缘波形扰动（无缝周期）
      const warpU = (tileNoise2D(u, v, 8, 8, seed + 809) - 0.5) * 0.0065;
      const warpV = (tileNoise2D(u, v, 8, 8, seed + 887) - 0.5) * 0.0065;
      const uw = ((u + warpU) % 1 + 1) % 1;
      const vw = ((v + warpV) % 1 + 1) % 1;

      const rowF = vw * rows;
      const rowIdx = Math.floor(rowF) % rows;
      const fy = rowF - Math.floor(rowF);
      const splits = rowSplits[rowIdx];

      // 定位当前像素所在不规则砖段
      let segIdx = cols - 1;
      let left = splits[cols - 1];
      let right = splits[0] + 1.0;
      const uwCheck = uw < splits[0] ? uw + 1.0 : uw;
      for (let c = 0; c < cols; c++) {
        const s0 = splits[c];
        const s1 = c + 1 < cols ? splits[c + 1] : splits[0] + 1.0;
        if (uwCheck >= s0 && uwCheck < s1) {
          segIdx = c;
          left = s0;
          right = s1;
          break;
        }
      }
      const spanW = Math.max(0.06, right - left);
      const fx = clamp01((uwCheck - left) / spanW);
      const bi = rowIdx * cols + segIdx;

      // 精确圆角石块边距 + 边缘风化微崩缺
      const distX = Math.min(fx, 1.0 - fx) * spanW * cols;
      const distY = Math.min(fy, 1.0 - fy);
      const cR = brickCorner[bi];
      const cxCorner = cR - distX;
      const cyCorner = cR - distY;
      const rawEdge = (cxCorner > 0 && cyCorner > 0)
        ? (cR - Math.hypot(cxCorner, cyCorner))
        : Math.min(distX, distY);

      const chipN = tileNoise2D(u, v, 48, 48, seed + 937);
      const wearEdgeN = tileNoise2D(u, v, 24, 24, seed + 991);
      const chipOff = (chipN - 0.5) * 0.022 + (wearEdgeN - 0.5) * 0.012;
      const groutHalf = 0.036 + chipOff * 0.65;
      const bevelW = 0.078 + (wearEdgeN - 0.5) * 0.022;

      const slabMask = smoothstep(groutHalf, groutHalf + bevelW, rawEdge);
      const bevelCurve = Math.sqrt(slabMask);
      const creviceAO = smoothstep(groutHalf * 0.35, groutHalf + bevelW * 2.25, rawEdge);

      // 多尺度风蚀石材颗粒、蜂窝麻点与矿物黑斑
      const macroWeather = tileFbm2D(u, v, 6, 6, seed + 17);
      const medGrain = tileFbm2D(u, v, 18, 18, seed + 53);
      const microGrit = tileNoise2D(u, v, 64, 64, seed + 83);
      const fineSpeck = tileNoise2D(u, v, 128, 128, seed + 127);

      const pitZone = smoothstep(0.38, 0.74, tileFbm2D(u, v, 10, 10, seed + 163) + (1.0 - brickWear[bi]) * 0.16);
      const pitRaw = tileNoise2D(u, v, 56, 56, seed + 199);
      const pitFine = pitRaw < 0.24 ? ((0.24 - pitRaw) / 0.24) * (0.45 + pitZone * 0.55) : 0.0;
      const pitCoarseRaw = tileNoise2D(u, v, 28, 28, seed + 229);
      const pitCoarse = pitCoarseRaw < 0.18 ? ((0.18 - pitCoarseRaw) / 0.18) * pitZone : 0.0;
      const pitDepth = clamp01((pitCoarse * 0.75 + pitFine * 0.52) * pitIntensity);

      // 域扭曲深风化裂纹（主裂纹 + 分支微裂）
      const cwU = u + (macroWeather - 0.5) * 0.14;
      const cwV = v + (medGrain - 0.5) * 0.10;
      const crackPrimaryRaw = Math.abs(tileFbm2D(cwU, cwV, 6, 6, seed + 271) - 0.49);
      const crackPrimary = crackPrimaryRaw < 0.022
        ? Math.pow(1.0 - crackPrimaryRaw / 0.022, 1.35) * smoothstep(0.32, 0.68, macroWeather)
        : 0.0;
      const crackBranchRaw = Math.abs(tileFbm2D(cwU * 1.0 + 0.37, cwV * 1.0 + 0.21, 12, 12, seed + 313) - 0.51);
      const crackBranch = crackBranchRaw < 0.017
        ? Math.pow(1.0 - crackBranchRaw / 0.017, 1.4) * 0.62 * smoothstep(0.42, 0.76, medGrain)
        : 0.0;
      const crackDepth = clamp01((crackPrimary * 0.92 + crackBranch * 0.65) * crackIntensity) * (0.35 + 0.65 * slabMask);

      const darkFleck = fineSpeck < 0.18 ? (0.18 - fineSpeck) * 3.4 : 0.0;
      const quartzGlint = fineSpeck > 0.92 ? (fineSpeck - 0.92) * 3.6 : 0.0;

      // 高空风雾微润色差（保持物理哑光底线 >= 0.72，绝不出假塑料积水反光）
      let damp = 0.0;
      if (wetPuddle) {
        const puddleN = tileFbm2D(u, v, 4, 4, seed + 353);
        damp = clamp01((puddleN - 0.64) / 0.22) * slabMask * (1.0 - crackDepth * 0.7);
      }

      // 合成高度场：深陷砂浆沟槽 (0.04~0.12) vs 独立倾角石板面 (0.78±) + 风化颗粒 + 麻点 + 深风化裂纹
      const tiltOff = (fx - 0.5) * brickTiltX[bi] + (fy - 0.5) * brickTiltY[bi];
      const slabH = 0.78
        + brickElev[bi]
        + tiltOff
        + (macroWeather - 0.5) * 0.095
        + (medGrain - 0.5) * 0.085
        + (microGrit - 0.5) * 0.045
        + (fineSpeck - 0.5) * 0.024
        - pitDepth * 0.17
        - crackDepth * 0.35
        - darkFleck * 0.032;
      const mortarH = 0.04 + medGrain * 0.055 + microGrit * 0.03;
      heightBuf[y * w + x] = clamp01(mortarH + (slabH - mortarH) * bevelCurve);

      // 古希腊雕刻大理石漫反射：单砖随机明暗 + 冷暖偏移 + 倒角迎光边 + 深陷砖缝/裂纹强 AO
      const weatherVar = (macroWeather - 0.5) * 22 + (medGrain - 0.5) * 18 + (microGrit - 0.5) * 11;
      const topLeftRim = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.15, Math.min(fy, fx * spanW * cols))) * slabMask;
      const botRightRim = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.15, Math.min(1.0 - fy, (1.0 - fx) * spanW * cols))) * slabMask;
      const edgeCatch = (topLeftRim * 13.0 - botRightRim * 12.0);
      const aoMul = (0.64 + creviceAO * 0.36) * (1.0 - crackDepth * 0.46) * (1.0 - damp * 0.08);

      const sr = ((baseHex[0] * brickLum[bi] + brickTemp[bi] * 0.85) + weatherVar - pitDepth * 28 - darkFleck * 34 + quartzGlint * 14 + edgeCatch) * aoMul;
      const sg = ((baseHex[1] * brickLum[bi] + brickTemp[bi] * 0.20) + weatherVar * 0.96 - pitDepth * 27 - darkFleck * 32 + quartzGlint * 14 + edgeCatch) * aoMul;
      const sb = ((baseHex[2] * brickLum[bi] - brickTemp[bi] * 0.78) + weatherVar * 0.92 - pitDepth * 24 - darkFleck * 28 + quartzGlint * 16 + edgeCatch * 1.05) * aoMul;

      const mortarGrit = (medGrain - 0.5) * 16 + (microGrit - 0.5) * 9;
      const mr = mortarHex[0] * 0.82 + mortarGrit;
      const mg = mortarHex[1] * 0.82 + mortarGrit;
      const mb = mortarHex[2] * 0.84 + mortarGrit * 1.06;

      const rCol = Math.max(0, Math.min(255, Math.round(mr + (sr - mr) * slabMask)));
      const gCol = Math.max(0, Math.min(255, Math.round(mg + (sg - mg) * slabMask)));
      const bCol = Math.max(0, Math.min(255, Math.round(mb + (sb - mb) * slabMask)));

      // 物理精准粗糙度图（严格校准 0.72~0.92，配合地面材质 roughness = 1.0）：
      //   深砖缝/深风化裂纹 0.89~0.92 | 蜂窝麻点/倒角边 0.84~0.90 | 踏磨古石砖心 0.72~0.81 | 高空风雾微润 0.72~0.75
      const centerWear = smoothstep(0.08, 0.28, rawEdge) * (0.42 + brickWear[bi] * 0.58);
      let stoneRough = 0.81
        - centerWear * 0.085
        + (1.0 - macroWeather) * 0.055
        + (medGrain - 0.5) * 0.075
        + (microGrit - 0.5) * 0.032
        + pitDepth * 0.10
        + crackDepth * 0.12
        + (1.0 - creviceAO) * 0.08
        - quartzGlint * 0.04;
      stoneRough = Math.max(0.72, Math.min(0.90, stoneRough));
      if (damp > 0.01) {
        stoneRough = stoneRough * (1.0 - damp) + (0.72 + (1.0 - medGrain) * 0.03) * damp;
      }
      const groutRough = Math.max(0.89, Math.min(0.92, 0.904 + (1.0 - medGrain) * 0.014 + (microGrit - 0.5) * 0.008));
      const finalRough = Math.max(0.72, Math.min(0.92, groutRough + (stoneRough - groutRough) * slabMask));
      const rghByte = Math.round(finalRough * 255);

      const idx = (y * w + x) * 4;
      diffData[idx] = rCol;
      diffData[idx + 1] = gCol;
      diffData[idx + 2] = bCol;
      diffData[idx + 3] = 255;

      roughData[idx] = rghByte;
      roughData[idx + 1] = rghByte;
      roughData[idx + 2] = rghByte;
      roughData[idx + 3] = 255;
    }
  }

  const map = tracker.tex(new THREE.DataTexture(diffData, w, h, THREE.RGBAFormat));
  const roughnessMap = tracker.tex(new THREE.DataTexture(roughData, w, h, THREE.RGBAFormat));
  const normalMap = buildNormalDataTexture(THREE, tracker, heightBuf, w, h, normalStrength, true);

  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  [map, roughnessMap, normalMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 16;
    t.needsUpdate = true;
  });
  return { map, normalMap, roughnessMap };
}

/**
 * 0b. 黄铜星盘基座顶盖做旧香槟金拉丝刻度环/风纹浮雕 PBR 纹理套组（512×512 纯 TypedArray，漫反射 + 凹凸 + 粗糙度）
 *     彻底告别光滑裸黄铜死白耀斑，提供精密星度刻度、八方位风纹浮雕与细腻同心拉丝磨砂质感！
 */
function createAstrolabeBrassCapPbrSet(THREE, tracker) {
  const sz = 512;
  const half = sz * 0.5;
  const diffData = new Uint8Array(sz * sz * 4);
  const bumpData = new Uint8Array(sz * sz * 4);
  const roughData = new Uint8Array(sz * sz * 4);

  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const dx = (x + 0.5 - half) / half;
      const dy = (y + 0.5 - half) / half;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx) + Math.PI; // 0..2PI
      const u = x / sz;
      const v = y / sz;

      // 同心微细车床拉丝 + 做旧氧化斑驳
      const brushed = Math.sin(r * 290.0) * 0.5 + 0.5;
      const microBrush = tileNoise2D(r * 2.0, ang / (Math.PI * 2), 48, 32, 8411);
      const patina = tileFbm2D(u, v, 10, 10, 8429);

      // 同心星盘雕刻沟槽（外缘双轨 + 中环风纹轨道 + 内法兰刻圈）
      const ringD = Math.min(
        Math.abs(r - 0.90),
        Math.abs(r - 0.84),
        Math.abs(r - 0.67),
        Math.abs(r - 0.62),
        Math.abs(r - 0.39)
      );
      const ringGroove = ringD < 0.011 ? (ringD / 0.011) : 1.0;

      // 72 细刻度 + 12 星位主刻度（r ∈ [0.68, 0.83]）
      let tickGroove = 1.0;
      if (r >= 0.68 && r <= 0.83) {
        const subPhase = (ang / (Math.PI * 2)) * 72.0;
        const subDist = Math.min(subPhase - Math.floor(subPhase), 1.0 - (subPhase - Math.floor(subPhase)));
        if (subDist < 0.11 && r >= 0.74) {
          tickGroove = Math.min(tickGroove, 0.38 + (subDist / 0.11) * 0.62);
        }
        const majPhase = (ang / (Math.PI * 2)) * 12.0;
        const majDist = Math.min(majPhase - Math.floor(majPhase), 1.0 - (majPhase - Math.floor(majPhase)));
        if (majDist < 0.045) {
          tickGroove = Math.min(tickGroove, 0.24 + (majDist / 0.045) * 0.76);
        }
      }

      // 八方位优雅风纹浮雕线条（r ∈ [0.42, 0.61]）
      let windRelief = 0.0;
      if (r >= 0.42 && r <= 0.61) {
        const octPhase = ((ang / (Math.PI * 2)) * 8.0) % 1.0;
        const swirlCenter = 0.5 + Math.sin((r - 0.42) / 0.19 * Math.PI * 2.0) * 0.16;
        const dSwirl = Math.abs(octPhase - swirlCenter);
        if (dSwirl < 0.055) {
          windRelief = (1.0 - dSwirl / 0.055) * 0.26;
        }
      }

      // 综合高度（用于 bumpMap 与漫反射阴刻暗槽）
      const grooveMask = Math.min(ringGroove, tickGroove);
      const hVal = Math.max(
        0.0,
        Math.min(1.0, 0.52 * grooveMask + windRelief + (brushed - 0.5) * 0.08 + (microBrush - 0.5) * 0.07 + (patina - 0.5) * 0.08)
      );

      // 温润做旧香槟金漫反射（外缘略微做旧氧化、阴刻槽加深古铜暗影，零泛绿死白！）
      const edgeWear = Math.max(0.0, Math.min(1.0, (r - 0.78) / 0.22));
      const baseR = 178 - edgeWear * 28;
      const baseG = 148 - edgeWear * 26;
      const baseB = 90 - edgeWear * 18;
      const litMod = (0.76 + 0.24 * grooveMask + windRelief * 0.25 + (brushed - 0.5) * 0.06 + (patina - 0.5) * 0.14);

      const idx = (y * sz + x) * 4;
      diffData[idx] = Math.max(0, Math.min(255, Math.round(baseR * litMod)));
      diffData[idx + 1] = Math.max(0, Math.min(255, Math.round(baseG * litMod)));
      diffData[idx + 2] = Math.max(0, Math.min(255, Math.round(baseB * litMod)));
      diffData[idx + 3] = 255;

      const bByte = Math.round(hVal * 255);
      bumpData[idx] = bByte;
      bumpData[idx + 1] = bByte;
      bumpData[idx + 2] = bByte;
      bumpData[idx + 3] = 255;

      // 做旧磨砂粗糙度贴图（配合 material.roughness = 0.58 → 全盘拉丝哑光不镜面爆白）
      const rgh = 0.86 + (1.0 - grooveMask) * 0.12 + (1.0 - patina) * 0.08 + edgeWear * 0.05;
      const rByte = Math.max(204, Math.min(252, Math.round(Math.min(1.0, rgh) * 255)));
      roughData[idx] = rByte;
      roughData[idx + 1] = rByte;
      roughData[idx + 2] = rByte;
      roughData[idx + 3] = 255;
    }
  }

  const map = tracker.tex(new THREE.DataTexture(diffData, sz, sz, THREE.RGBAFormat));
  const bumpMap = tracker.tex(new THREE.DataTexture(bumpData, sz, sz, THREE.RGBAFormat));
  const roughnessMap = tracker.tex(new THREE.DataTexture(roughData, sz, sz, THREE.RGBAFormat));
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  [map, bumpMap, roughnessMap].forEach((t) => {
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = 16;
    t.needsUpdate = true;
  });
  return { map, bumpMap, roughnessMap };
}

/* ============================================================================
 * 自定义高分辨率程序化 Canvas 纹理生成器（均由 tracker.tex 统一释放）
 * ============================================================================ */

/** 12 种造型迥异的风神星象古符文绘制器（彻底淘汰整圈重复简笔画 Λ！） */
function drawWindStarGlyph(ctx2d, glyphIdx, s = 13) {
  const k = ((glyphIdx % 12) + 12) % 12;
  ctx2d.beginPath();
  switch (k) {
    case 0: // 苍穹展翼符
      ctx2d.moveTo(-s * 0.95, -s * 0.35); ctx2d.lineTo(0, -s * 0.95); ctx2d.lineTo(s * 0.95, -s * 0.35);
      ctx2d.moveTo(-s * 0.62, s * 0.12); ctx2d.lineTo(0, -s * 0.42); ctx2d.lineTo(s * 0.62, s * 0.12);
      ctx2d.moveTo(0, -s * 0.95); ctx2d.lineTo(0, s * 0.95);
      break;
    case 1: // 风暴眼菱印
      ctx2d.moveTo(0, -s); ctx2d.lineTo(s * 0.72, 0); ctx2d.lineTo(0, s); ctx2d.lineTo(-s * 0.72, 0); ctx2d.closePath();
      ctx2d.moveTo(-s * 0.32, 0); ctx2d.lineTo(s * 0.32, 0);
      ctx2d.moveTo(0, -s * 0.32); ctx2d.lineTo(0, s * 0.32);
      break;
    case 2: // 北辰八芒星符
      ctx2d.moveTo(0, -s); ctx2d.lineTo(0, s);
      ctx2d.moveTo(-s * 0.85, 0); ctx2d.lineTo(s * 0.85, 0);
      ctx2d.moveTo(-s * 0.56, -s * 0.56); ctx2d.lineTo(s * 0.56, s * 0.56);
      ctx2d.moveTo(s * 0.56, -s * 0.56); ctx2d.lineTo(-s * 0.56, s * 0.56);
      break;
    case 3: // 雷霆折戟符
      ctx2d.moveTo(-s * 0.48, -s * 0.95); ctx2d.lineTo(s * 0.52, -s * 0.25);
      ctx2d.lineTo(-s * 0.36, s * 0.18); ctx2d.lineTo(s * 0.48, s * 0.95);
      ctx2d.moveTo(-s * 0.75, -s * 0.25); ctx2d.lineTo(s * 0.75, -s * 0.25);
      break;
    case 4: // 弦月星盘符
      ctx2d.arc(0, 0, s * 0.78, -Math.PI * 0.72, Math.PI * 0.72);
      ctx2d.moveTo(-s * 0.78, 0); ctx2d.lineTo(s * 0.92, 0);
      ctx2d.moveTo(s * 0.18, -s * 0.42); ctx2d.lineTo(s * 0.18, s * 0.42);
      break;
    case 5: // 三羽风冠符
      ctx2d.moveTo(-s * 0.78, s * 0.75); ctx2d.lineTo(s * 0.78, s * 0.75);
      ctx2d.moveTo(-s * 0.65, s * 0.75); ctx2d.lineTo(-s * 0.85, -s * 0.65);
      ctx2d.moveTo(0, s * 0.75); ctx2d.lineTo(0, -s * 0.98);
      ctx2d.moveTo(s * 0.65, s * 0.75); ctx2d.lineTo(s * 0.85, -s * 0.65);
      break;
    case 6: // 沙漏风阀符
      ctx2d.moveTo(-s * 0.72, -s * 0.88); ctx2d.lineTo(s * 0.72, -s * 0.88);
      ctx2d.lineTo(-s * 0.72, s * 0.88); ctx2d.lineTo(s * 0.72, s * 0.88); ctx2d.closePath();
      ctx2d.moveTo(-s * 0.92, 0); ctx2d.lineTo(s * 0.92, 0);
      break;
    case 7: // 苍穹经纬符
      ctx2d.arc(0, 0, s * 0.66, 0, Math.PI * 2);
      ctx2d.moveTo(0, -s * 1.02); ctx2d.lineTo(0, s * 1.02);
      ctx2d.moveTo(-s * 0.96, -s * 0.32); ctx2d.lineTo(s * 0.96, s * 0.32);
      break;
    case 8: // 试锋断剑符
      ctx2d.moveTo(0, -s * 1.02); ctx2d.lineTo(0, s * 0.98);
      ctx2d.moveTo(-s * 0.68, -s * 0.28); ctx2d.lineTo(0, -s * 0.62); ctx2d.lineTo(s * 0.68, -s * 0.28);
      ctx2d.moveTo(-s * 0.56, s * 0.45); ctx2d.lineTo(s * 0.56, s * 0.45);
      break;
    case 9: // 双环共振符
      ctx2d.arc(0, -s * 0.36, s * 0.46, 0, Math.PI * 2);
      ctx2d.moveTo(s * 0.46, s * 0.36);
      ctx2d.arc(0, s * 0.36, s * 0.46, 0, Math.PI * 2);
      ctx2d.moveTo(-s * 0.84, 0); ctx2d.lineTo(s * 0.84, 0);
      break;
    case 10: // 疾风三叠矢
      for (let t = -1; t <= 1; t++) {
        const oy = t * s * 0.56;
        ctx2d.moveTo(-s * 0.64, oy + s * 0.24);
        ctx2d.lineTo(0, oy - s * 0.28);
        ctx2d.lineTo(s * 0.64, oy + s * 0.24);
      }
      break;
    default: // 云巅星门符
      ctx2d.moveTo(-s * 0.72, s * 0.92); ctx2d.lineTo(-s * 0.72, -s * 0.25);
      ctx2d.lineTo(0, -s * 0.96); ctx2d.lineTo(s * 0.72, -s * 0.25); ctx2d.lineTo(s * 0.72, s * 0.92);
      ctx2d.moveTo(-s * 0.36, s * 0.22); ctx2d.lineTo(0, -s * 0.22); ctx2d.lineTo(s * 0.36, s * 0.22);
      ctx2d.lineTo(0, s * 0.66); ctx2d.closePath();
      break;
  }
  ctx2d.stroke();
}

/** 1. 风神星盘与青金羽翼浮雕符文阵（漫反射 + 克制冰青自发光 + 高频古石扇砖法线 + 精准物理粗糙度四贴图，1024x1024） */
function createAltarAstrolabeTextures(THREE, tracker) {
  const sz = 1024;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const rng = createSeededRandom(90421);

  const clamp01 = (val) => (val < 0 ? 0 : val > 1 ? 1 : val);
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
    return t * t * (3 - 2 * t);
  };

  // 同心石环严格对齐漫反射 Canvas（[60, 124, 172, 218, 272, 326, 376, 424, 468, 504] / 512）
  const bandRadii = [60, 124, 172, 218, 272, 326, 376, 424, 468, 504];
  const bandNormRadii = bandRadii.map((px) => px / 512);

  // 高频同心扇形古大理石砖拼缝法线 + 精准物理粗糙度图（512×512 纯 TypedArray）
  const pbrSz = 512;
  const pbrHalf = pbrSz * 0.5;
  const heightBuf = new Float32Array(pbrSz * pbrSz);
  const roughBytes = new Uint8Array(pbrSz * pbrSz * 4);

  for (let y = 0; y < pbrSz; y++) {
    for (let x = 0; x < pbrSz; x++) {
      const dx = (x + 0.5 - pbrHalf) / pbrHalf;
      const dy = (y + 0.5 - pbrHalf) / pbrHalf;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx) + Math.PI; // 0..2PI
      const u = x / pbrSz;
      const v = y / pbrSz;

      // 定位当前像素所在同心石带与扇形石块索引（与漫反射扇砖 1:1 严格对齐！）
      let bandIdx = 0;
      let rIn = 0.0;
      let rOut = bandNormRadii[0];
      for (let b = 0; b < bandNormRadii.length; b++) {
        if (r >= bandNormRadii[b]) {
          bandIdx = b + 1;
          rIn = bandNormRadii[b];
          rOut = b + 1 < bandNormRadii.length ? bandNormRadii[b + 1] : 1.05;
        }
      }
      const bClamp = Math.max(0, Math.min(bandRadii.length - 2, bandIdx - 1));
      const segs = bandIdx === 0 ? 8 : (bClamp < 2 ? 16 : (bClamp < 5 ? 32 : 48));
      const stagger = (bandIdx & 1) * 0.5;
      const secFloat = ((ang / (Math.PI * 2)) * segs - stagger + segs) % segs;
      const secIdx = Math.floor(secFloat);
      const secLocal = secFloat - secIdx;
      const radLocal = clamp01((r - rIn) / Math.max(0.02, rOut - rIn));

      // 单砖随机高程、径向/切向微倾角与磨损度
      const hElev = (hash2i(secIdx * 7 + 3, bandIdx * 11 + 5, 9011) - 0.5) * 0.11;
      const hTiltR = (hash2i(secIdx * 13 + 7, bandIdx * 17 + 11, 9029) - 0.5) * 0.14;
      const hTiltA = (hash2i(secIdx * 19 + 13, bandIdx * 23 + 17, 9041) - 0.5) * 0.14;
      const hWear = hash2i(secIdx * 29 + 19, bandIdx * 31 + 23, 9059);

      // 石板边缘崩缺噪声 + 同心/放射深拼缝凹槽 + 磨损倒角
      const chipN = tileNoise2D(u, v, 56, 56, 9067);
      const chipOff = (chipN - 0.5) * 0.0028;
      const distRing = Math.min(r - rIn, rOut - r);
      const distRad = Math.min(secLocal, 1.0 - secLocal) * (2.0 * Math.PI * Math.max(0.11, r) / segs);
      const rawEdge = Math.min(distRing, distRad);
      const groutW = 0.0046 + chipOff * 0.55;
      const bevelW = 0.0110;
      const slabMask = bandIdx === 0
        ? smoothstep(0.0032, 0.013, Math.min(rOut - r, distRad + 0.004))
        : smoothstep(groutW, groutW + bevelW, rawEdge);
      const bevelCurve = Math.sqrt(slabMask);
      const creviceAO = smoothstep(groutW * 0.35, groutW + bevelW * 2.3, rawEdge);

      // 星盘符文轨道浅阴刻槽（精确对应 1024px 的 r = 134, 210, 318, 340, 416, 468）
      const runeTrackD = Math.min(
        Math.abs(r - 134 / 512),
        Math.abs(r - 210 / 512),
        Math.abs(r - 318 / 512),
        Math.abs(r - 340 / 512),
        Math.abs(r - 416 / 512),
        Math.abs(r - 468 / 512)
      );
      const runeInlay = runeTrackD < 0.009 ? (1.0 - runeTrackD / 0.009) : 0.0;
      const runeGroove = 1.0 - runeInlay * 0.52;

      // 多尺度石面风蚀颗粒、蜂窝麻点与穿砖深风化裂纹
      const macroW = tileFbm2D(u, v, 8, 8, 9043);
      const grain = tileFbm2D(u, v, 24, 24, 9091);
      const micro = tileNoise2D(u, v, 72, 72, 9127);
      const fineSpeck = tileNoise2D(u, v, 128, 128, 9137);

      const cwU = u + (macroW - 0.5) * 0.12;
      const cwV = v + (grain - 0.5) * 0.09;
      const cRawA = Math.abs(tileFbm2D(cwU, cwV, 7, 7, 9173) - 0.49);
      const crackA = cRawA < 0.020 ? Math.pow(1.0 - cRawA / 0.020, 1.35) * smoothstep(0.28, 0.72, macroW) : 0.0;
      const cRawB = Math.abs(tileFbm2D(cwU + 0.31, cwV + 0.17, 13, 13, 9199) - 0.51);
      const crackB = cRawB < 0.015 ? Math.pow(1.0 - cRawB / 0.015, 1.4) * 0.58 * smoothstep(0.42, 0.78, grain) : 0.0;
      const crackDepth = clamp01(crackA * 0.90 + crackB * 0.62) * smoothstep(0.14, 0.34, r) * (0.38 + 0.62 * slabMask);

      const pitRaw = tileNoise2D(u, v, 60, 60, 9221);
      const pitZone = smoothstep(0.42, 0.78, tileFbm2D(u, v, 12, 12, 9241) + (1.0 - hWear) * 0.14);
      const pitDepth = pitRaw < 0.22 ? ((0.22 - pitRaw) / 0.22) * (0.40 + pitZone * 0.60) : 0.0;

      const puddleN = tileFbm2D(u, v, 6, 6, 9157);
      const damp = clamp01((puddleN - 0.66) / 0.22) * slabMask * (1.0 - crackDepth * 0.75);

      const tiltOff = (radLocal - 0.5) * hTiltR + (secLocal - 0.5) * hTiltA;
      const slabH = (0.78 + hElev + tiltOff + (macroW - 0.5) * 0.09 + (grain - 0.5) * 0.09 + (micro - 0.5) * 0.045 + (fineSpeck - 0.5) * 0.024 - pitDepth * 0.16 - crackDepth * 0.34) * runeGroove;
      const mortarH = 0.045 + grain * 0.05 + micro * 0.025;
      heightBuf[y * pbrSz + x] = clamp01(mortarH + (slabH - mortarH) * bevelCurve);

      // 物理精准粗糙度图（严格校准 0.72~0.92，配合 astrolabeFloorMat.roughness = 1.0）：
      //   深砖缝与风化裂纹 0.89~0.92 | 麻点与倒角 0.84~0.89 | 古石砖心 0.73~0.82 | 阴刻星轨与风雾 0.72~0.76
      const centerWear = smoothstep(0.008, 0.032, rawEdge) * (0.42 + hWear * 0.58);
      let stoneRgh = 0.81
        - centerWear * 0.08
        + (1.0 - macroW) * 0.05
        + (grain - 0.5) * 0.075
        + (micro - 0.5) * 0.032
        + pitDepth * 0.095
        + crackDepth * 0.115
        + (1.0 - creviceAO) * 0.085;
      stoneRgh = Math.max(0.72, Math.min(0.90, stoneRgh));
      if (runeInlay > 0.05) {
        stoneRgh = stoneRgh * (1.0 - runeInlay * 0.55) + 0.73 * (runeInlay * 0.55);
      }
      if (damp > 0.01) {
        stoneRgh = stoneRgh * (1.0 - damp) + 0.72 * damp;
      }
      const groutRgh = Math.max(0.89, Math.min(0.92, 0.905 + (1.0 - grain) * 0.014));
      const finalRgh = Math.max(0.72, Math.min(0.92, groutRgh + (stoneRgh - groutRgh) * slabMask));
      const rb = Math.round(finalRgh * 255);
      const idx = (y * pbrSz + x) * 4;
      roughBytes[idx] = rb;
      roughBytes[idx + 1] = rb;
      roughBytes[idx + 2] = rb;
      roughBytes[idx + 3] = 255;
    }
  }

  const normalMap = buildNormalDataTexture(THREE, tracker, heightBuf, pbrSz, pbrSz, 4.9, false);
  const roughnessMap = tracker.tex(new THREE.DataTexture(roughBytes, pbrSz, pbrSz, THREE.RGBAFormat));
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = 16;
  roughnessMap.needsUpdate = true;

  const diffC = makeCanvas(sz, sz);
  const emC = makeCanvas(sz, sz);
  if (!diffC || !emC) {
    const fbDiff = tracker.tex(new THREE.DataTexture(new Uint8Array([200, 214, 228, 255]), 1, 1, THREE.RGBAFormat));
    const fbEm = tracker.tex(new THREE.DataTexture(new Uint8Array([40, 140, 165, 255]), 1, 1, THREE.RGBAFormat));
    fbDiff.needsUpdate = true;
    fbEm.needsUpdate = true;
    return { map: fbDiff, emissiveMap: fbEm, normalMap, roughnessMap };
  }
  const dctx = diffC.getContext('2d');
  const ectx = emC.getContext('2d');

  // 古白石径向基底（哑光冷调古希腊风化大理石，告别光滑均质塑料盘）
  const bg = dctx.createRadialGradient(cx, cy, 36, cx, cy, 512);
  bg.addColorStop(0, '#d7e1ec');
  bg.addColorStop(0.45, '#c1cedf');
  bg.addColorStop(0.82, '#a6b6c9');
  bg.addColorStop(1, '#7d8fa6');
  dctx.fillStyle = bg;
  dctx.fillRect(0, 0, sz, sz);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, sz, sz);

  // 同心扇形古大理石块独立随机明暗微差与冷暖色温抖动（强化古石块逐砖厚重层次！）
  for (let b = 0; b < bandRadii.length - 1; b++) {
    const rIn = bandRadii[b];
    const rOut = bandRadii[b + 1];
    const segs = b < 2 ? 16 : (b < 5 ? 32 : 48);
    const stagger = ((b + 1) & 1) * 0.5;
    for (let s = 0; s < segs; s++) {
      const a0 = ((s + stagger) / segs) * Math.PI * 2;
      const a1 = ((s + 1 + stagger) / segs) * Math.PI * 2;
      const hLum = hash2i(s * 7 + 3, (b + 1) * 11 + 5, 9011);
      const hTmp = hash2i(s * 13 + 7, (b + 1) * 17 + 11, 9029);
      const checker = ((b + s) & 1) ? 0.032 : -0.032;
      const delta = (hLum - 0.5) * 0.24 + checker;
      if (delta >= 0) {
        const warmR = Math.round(238 + (hTmp - 0.5) * 16);
        const warmG = Math.round(244 + (hTmp - 0.5) * 6);
        const warmB = Math.round(252 - (hTmp - 0.5) * 12);
        dctx.fillStyle = `rgba(${warmR},${warmG},${warmB},${Math.min(0.26, delta * 1.45).toFixed(3)})`;
      } else {
        const coolR = Math.round(44 + (hTmp - 0.5) * 14);
        const coolG = Math.round(58 + (hTmp - 0.5) * 10);
        const coolB = Math.round(78 - (hTmp - 0.5) * 10);
        dctx.fillStyle = `rgba(${coolR},${coolG},${coolB},${Math.min(0.28, (-delta) * 1.55).toFixed(3)})`;
      }
      dctx.beginPath();
      dctx.arc(cx, cy, rOut, a0, a1);
      dctx.arc(cx, cy, rIn, a1, a0, true);
      dctx.closePath();
      dctx.fill();
    }
  }

  // 风蚀古石大云斑、粗凿颗粒与蜂窝麻点（多层次真实粗糙颗粒起伏）
  for (let i = 0; i < 3600; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const isPit = i % 5 === 0;
    const rad = isPit ? (0.8 + rng() * 3.0) : (1.6 + rng() * 12.5);
    if (isPit) {
      dctx.fillStyle = `rgba(34,46,66,${(0.08 + rng() * 0.14).toFixed(3)})`;
    } else {
      dctx.fillStyle = rng() > 0.50
        ? `rgba(250,252,255,${(0.04 + rng() * 0.055).toFixed(3)})`
        : `rgba(42,56,76,${(0.05 + rng() * 0.068).toFixed(3)})`;
    }
    dctx.beginPath();
    dctx.arc(px, py, rad, 0, Math.PI * 2);
    dctx.fill();
  }

  // 穿砖深风化岩石裂纹（主裂纹 + 细分支，带暗凹 AO 与边缘微亮石沿）
  dctx.save();
  dctx.lineCap = 'round';
  dctx.lineJoin = 'round';
  for (let cIdx = 0; cIdx < 26; cIdx++) {
    const baseA = (cIdx / 26) * Math.PI * 2 + (rng() - 0.5) * 0.22;
    let rCur = 92 + rng() * 210;
    let aCur = baseA;
    const steps = 6 + Math.floor(rng() * 8);
    const pts = [[cx + Math.cos(aCur) * rCur, cy + Math.sin(aCur) * rCur]];
    for (let st = 0; st < steps; st++) {
      rCur += 14 + rng() * 28;
      aCur += (rng() - 0.5) * 0.16;
      if (rCur > 502) break;
      pts.push([cx + Math.cos(aCur) * rCur, cy + Math.sin(aCur) * rCur]);
    }
    // 裂纹外围柔和风化暗晕 AO
    dctx.strokeStyle = 'rgba(36,48,68,0.22)';
    dctx.lineWidth = 4.6;
    dctx.beginPath();
    pts.forEach(([px, py], pi) => (pi === 0 ? dctx.moveTo(px, py) : dctx.lineTo(px, py)));
    dctx.stroke();
    // 裂纹迎光微亮石沿
    dctx.strokeStyle = 'rgba(242,248,255,0.22)';
    dctx.lineWidth = 1.2;
    dctx.beginPath();
    pts.forEach(([px, py], pi) => (pi === 0 ? dctx.moveTo(px + 1.4, py + 1.2) : dctx.lineTo(px + 1.4, py + 1.2)));
    dctx.stroke();
    // 裂纹深邃暗芯
    dctx.strokeStyle = 'rgba(26,38,56,0.58)';
    dctx.lineWidth = 1.5 + rng() * 0.9;
    dctx.beginPath();
    pts.forEach(([px, py], pi) => (pi === 0 ? dctx.moveTo(px, py) : dctx.lineTo(px, py)));
    dctx.stroke();
  }
  dctx.restore();

  // 高频同心 + 放射古石板深邃拼接暗缝 AO（先宽柔 AO 晕槽，再亮沿斜边，最后锐利深凹暗缝芯）
  const drawRadialGrid = (strokeStyle, lineWidth, offset = 0) => {
    dctx.strokeStyle = strokeStyle;
    dctx.lineWidth = lineWidth;
    bandRadii.forEach((r) => {
      dctx.beginPath();
      dctx.arc(cx + offset, cy + offset, r, 0, Math.PI * 2);
      dctx.stroke();
    });
    for (let b = 0; b < bandRadii.length - 1; b++) {
      const rIn = bandRadii[b];
      const rOut = bandRadii[b + 1];
      const segs = b < 2 ? 16 : (b < 5 ? 32 : 48);
      const stagger = ((b + 1) & 1) * 0.5;
      for (let s = 0; s < segs; s++) {
        const a = ((s + stagger) / segs) * Math.PI * 2;
        dctx.beginPath();
        dctx.moveTo(cx + offset + Math.cos(a) * rIn, cy + offset + Math.sin(a) * rIn);
        dctx.lineTo(cx + offset + Math.cos(a) * rOut, cy + offset + Math.sin(a) * rOut);
        dctx.stroke();
      }
    }
  };
  drawRadialGrid('rgba(34,46,66,0.26)', 7.5, 0);
  drawRadialGrid('rgba(244,249,255,0.34)', 1.8, 2.0);
  drawRadialGrid('rgba(28,40,58,0.74)', 2.8, 0);

  // 冰青与香槟金星盘双层轨道 + 12 种交替风神星象古符文（严格控光不糊白！）
  const drawRuneArcs = (ctx2d, strokeMain, strokeSub, glow) => {
    ctx2d.save();
    ctx2d.lineCap = 'round';
    ctx2d.lineJoin = 'round';
    if (glow) {
      ctx2d.shadowColor = '#4ce8ff';
      ctx2d.shadowBlur = 6;
    }
    [134, 210, 318, 340, 416, 468].forEach((r, idx) => {
      ctx2d.strokeStyle = idx % 2 === 0 ? strokeMain : strokeSub;
      ctx2d.lineWidth = idx === 2 || idx === 4 ? 3.8 : 2.2;
      ctx2d.beginPath();
      ctx2d.arc(cx, cy, r, 0, Math.PI * 2);
      ctx2d.stroke();
    });

    // 八方位苍穹圣羽浮雕与风神星芒
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const isMajor = i % 2 === 0;
      ctx2d.save();
      ctx2d.translate(cx, cy);
      ctx2d.rotate(a);

      ctx2d.strokeStyle = isMajor ? strokeMain : strokeSub;
      ctx2d.lineWidth = isMajor ? 3.4 : 2.2;
      ctx2d.beginPath();
      ctx2d.moveTo(68, 0);
      ctx2d.lineTo(isMajor ? 404 : 316, 0);
      ctx2d.stroke();

      ctx2d.beginPath();
      ctx2d.moveTo(138, 0);
      ctx2d.quadraticCurveTo(220, -32, 304, -11);
      ctx2d.quadraticCurveTo(250, -4, 152, 0);
      ctx2d.moveTo(138, 0);
      ctx2d.quadraticCurveTo(220, 32, 304, 11);
      ctx2d.quadraticCurveTo(250, 4, 152, 0);
      ctx2d.stroke();

      // 外圈镂空双菱风神星节（改为描边+小芯，彻底消除大面积实心死白耀斑！）
      ctx2d.strokeStyle = strokeMain;
      ctx2d.lineWidth = 2.4;
      ctx2d.beginPath();
      ctx2d.moveTo(416, -11);
      ctx2d.lineTo(429, 0);
      ctx2d.lineTo(416, 11);
      ctx2d.lineTo(403, 0);
      ctx2d.closePath();
      ctx2d.stroke();
      ctx2d.fillStyle = strokeSub;
      ctx2d.beginPath();
      ctx2d.arc(416, 0, 3.2, 0, Math.PI * 2);
      ctx2d.fill();
      ctx2d.restore();
    }

    // 中外圈 36 枚风神星象古符文（12 种迥异古符文交替排布 + 香槟金星点分隔，零简笔画重复！）
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const glyphIdx = (i + Math.floor(i / 12) * 5) % 12;
      ctx2d.save();
      ctx2d.translate(cx + Math.cos(a) * 378, cy + Math.sin(a) * 378);
      ctx2d.rotate(a + Math.PI * 0.5);
      ctx2d.strokeStyle = i % 3 === 0 ? strokeSub : strokeMain;
      ctx2d.lineWidth = 2.4;
      drawWindStarGlyph(ctx2d, glyphIdx, 13.5);
      ctx2d.restore();

      // 相邻符文间纤细香槟金星刻
      const aMid = ((i + 0.5) / 36) * Math.PI * 2;
      ctx2d.fillStyle = strokeSub;
      ctx2d.beginPath();
      ctx2d.arc(cx + Math.cos(aMid) * 378, cy + Math.sin(aMid) * 378, 2.2, 0, Math.PI * 2);
      ctx2d.fill();
    }

    // 内圈 12 枚交替星象小符文（半径 264）
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
      ctx2d.save();
      ctx2d.translate(cx + Math.cos(a) * 264, cy + Math.sin(a) * 264);
      ctx2d.rotate(a + Math.PI * 0.5);
      ctx2d.strokeStyle = i % 2 === 0 ? strokeMain : strokeSub;
      ctx2d.lineWidth = 2.0;
      drawWindStarGlyph(ctx2d, (i * 7 + 3) % 12, 9.5);
      ctx2d.restore();
    }

    // 中央涡旋双翼星阵
    ctx2d.strokeStyle = strokeMain;
    ctx2d.lineWidth = 3.2;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      ctx2d.beginPath();
      ctx2d.arc(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44, 52, a - 0.9, a + 1.5);
      ctx2d.stroke();
    }
    ctx2d.restore();
  };

  // 先在漫反射绘阴刻暗槽底影，再绘正色与克制冰青自发光
  dctx.save();
  dctx.translate(-1.5, -1.5);
  drawRuneArcs(dctx, 'rgba(32,48,70,0.62)', 'rgba(54,48,34,0.52)', false);
  dctx.restore();
  drawRuneArcs(dctx, '#4389a6', '#b89a56', false);
  drawRuneArcs(ectx, '#44c8e8', '#c9ae68', true);

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  const emissiveMap = tracker.tex(new THREE.CanvasTexture(emC));
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 16;
  emissiveMap.anisotropy = 16;
  return { map, emissiveMap, normalMap, roughnessMap };
}

/** 2. 疾风符文石环雕纹条带纹理（1024x128 · 精雕大理石拱石拼缝 + 典雅稀疏香槟金与淡冰青星轨刻符） */
function createRuneRingStripTextures(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const rng = createSeededRandom(55213);
  const diffC = makeCanvas(w, h);
  const emC = makeCanvas(w, h);
  if (!diffC || !emC) {
    const fb = tracker.tex(new THREE.DataTexture(new Uint8Array([215, 226, 240, 255]), 1, 1, THREE.RGBAFormat));
    const fbE = tracker.tex(new THREE.DataTexture(new Uint8Array([32, 96, 128, 255]), 1, 1, THREE.RGBAFormat));
    fb.needsUpdate = true;
    fbE.needsUpdate = true;
    return { map: fb, emissiveMap: fbE };
  }
  const dctx = diffC.getContext('2d');
  const ectx = emC.getContext('2d');

  // 温润雪瓷大理石拱石基底
  const g = dctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#c6d5e8');
  g.addColorStop(0.22, '#edf4fc');
  g.addColorStop(0.55, '#e2edf9');
  g.addColorStop(0.84, '#cad8ea');
  g.addColorStop(1, '#a9bdd6');
  dctx.fillStyle = g;
  dctx.fillRect(0, 0, w, h);

  // 细腻大理石自然云纹与微风蚀肌理
  for (let i = 0; i < 360; i++) {
    dctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(64,86,118,0.05)';
    dctx.fillRect(rng() * w, rng() * h, 8 + rng() * 34, 2 + rng() * 5);
  }

  // 纪念碑式石环拱石（Voussoir）分段拼缝线（每 128px 一块精雕巨石）
  for (let x = 0; x < w; x += 128) {
    dctx.fillStyle = 'rgba(58,76,104,0.34)';
    dctx.fillRect(x, 0, 3, h);
    dctx.fillStyle = 'rgba(255,255,255,0.42)';
    dctx.fillRect(x + 3, 0, 2, h);
  }

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  const drawAstrolabeBand = (ctx2d, colCyan, colGold, glow) => {
    ctx2d.save();
    if (glow) {
      ctx2d.shadowColor = '#7dd3fc';
      ctx2d.shadowBlur = 6;
    }
    // 双侧纤细古金镶边槽线
    ctx2d.fillStyle = colGold;
    ctx2d.fillRect(0, 14, w, 3);
    ctx2d.fillRect(0, h - 17, w, 3);

    // 稀疏精雅星盘分度与手写体苍穹风符（绝非密集绿色波纹风管！）
    ctx2d.strokeStyle = colGold;
    ctx2d.lineWidth = 1.8;
    for (let x = 16; x < w; x += 32) {
      const major = x % 128 === 64;
      ctx2d.beginPath();
      ctx2d.moveTo(x, 20);
      ctx2d.lineTo(x, major ? 34 : 27);
      ctx2d.moveTo(x, h - 20);
      ctx2d.lineTo(x, major ? h - 34 : h - 27);
      ctx2d.stroke();
    }

    ctx2d.strokeStyle = colCyan;
    ctx2d.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const cx = i * 128 + 64;
      const cy = h * 0.5;
      // 典雅流线风翼星弧铭记
      ctx2d.beginPath();
      ctx2d.moveTo(cx - 28, cy);
      ctx2d.quadraticCurveTo(cx - 10, cy - 16, cx + 10, cy);
      ctx2d.quadraticCurveTo(cx + 22, cy + 12, cx + 32, cy - 4);
      ctx2d.stroke();

      // 精细菱星节点
      ctx2d.strokeStyle = colGold;
      ctx2d.lineWidth = 1.8;
      ctx2d.beginPath();
      ctx2d.moveTo(cx, cy - 11);
      ctx2d.lineTo(cx + 7, cy);
      ctx2d.lineTo(cx, cy + 11);
      ctx2d.lineTo(cx - 7, cy);
      ctx2d.closePath();
      ctx2d.stroke();
      ctx2d.strokeStyle = colCyan;
      ctx2d.lineWidth = 2.4;
    }
    ctx2d.restore();
  };

  drawAstrolabeBand(dctx, '#4f86a6', '#c9aa5e', false);
  drawAstrolabeBand(ectx, '#7be6ff', '#e8c776', true);

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  const emissiveMap = tracker.tex(new THREE.CanvasTexture(emC));
  [map, emissiveMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 1);
    t.anisotropy = 16;
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
  });
  return { map, emissiveMap };
}

/** 16 种锐利风神几何古文字字形库（清晰建筑阴刻符文，彻底告别波浪涂鸦 ~ ~ ~） */
function drawAncientSteleGlyph(ctx2d, glyphId, cx, cy, sz) {
  const k = ((glyphId % 16) + 16) % 16;
  const hw = sz * 0.44;
  const hh = sz * 0.56;
  ctx2d.beginPath();
  switch (k) {
    case 0: // 苍穹主轴羽符
      ctx2d.moveTo(cx, cy - hh); ctx2d.lineTo(cx, cy + hh);
      ctx2d.moveTo(cx - hw, cy - hh * 0.25); ctx2d.lineTo(cx, cy - hh); ctx2d.lineTo(cx + hw, cy - hh * 0.25);
      ctx2d.moveTo(cx - hw * 0.72, cy + hh * 0.32); ctx2d.lineTo(cx + hw * 0.72, cy + hh * 0.32);
      break;
    case 1: // 双刃试剑符
      ctx2d.moveTo(cx, cy - hh); ctx2d.lineTo(cx + hw * 0.82, cy - hh * 0.12);
      ctx2d.lineTo(cx, cy + hh); ctx2d.lineTo(cx - hw * 0.82, cy - hh * 0.12); ctx2d.closePath();
      ctx2d.moveTo(cx, cy - hh * 0.62); ctx2d.lineTo(cx, cy + hh * 0.62);
      break;
    case 2: // 疾风折角卢恩
      ctx2d.moveTo(cx - hw * 0.55, cy - hh); ctx2d.lineTo(cx - hw * 0.55, cy + hh);
      ctx2d.moveTo(cx - hw * 0.55, cy - hh * 0.68); ctx2d.lineTo(cx + hw * 0.78, cy - hh * 0.10);
      ctx2d.lineTo(cx - hw * 0.55, cy + hh * 0.32);
      ctx2d.moveTo(cx + hw * 0.05, cy + hh * 0.12); ctx2d.lineTo(cx + hw * 0.75, cy + hh * 0.92);
      break;
    case 3: // 雷冠三戟符
      ctx2d.moveTo(cx - hw * 0.82, cy - hh * 0.85); ctx2d.lineTo(cx - hw * 0.82, cy + hh * 0.08);
      ctx2d.lineTo(cx + hw * 0.82, cy + hh * 0.08); ctx2d.lineTo(cx + hw * 0.82, cy - hh * 0.85);
      ctx2d.moveTo(cx, cy - hh); ctx2d.lineTo(cx, cy + hh);
      break;
    case 4: // 风眼菱镜符
      ctx2d.moveTo(cx - hw * 0.85, cy - hh * 0.78); ctx2d.lineTo(cx + hw * 0.85, cy + hh * 0.78);
      ctx2d.moveTo(cx + hw * 0.85, cy - hh * 0.78); ctx2d.lineTo(cx - hw * 0.85, cy + hh * 0.78);
      ctx2d.moveTo(cx, cy - hh); ctx2d.lineTo(cx + hw * 0.52, cy); ctx2d.lineTo(cx, cy + hh);
      ctx2d.lineTo(cx - hw * 0.52, cy); ctx2d.closePath();
      break;
    case 5: // 孤峰圣门符
      ctx2d.moveTo(cx - hw * 0.82, cy + hh); ctx2d.lineTo(cx - hw * 0.82, cy - hh * 0.32);
      ctx2d.lineTo(cx, cy - hh); ctx2d.lineTo(cx + hw * 0.82, cy - hh * 0.32); ctx2d.lineTo(cx + hw * 0.82, cy + hh);
      ctx2d.moveTo(cx - hw * 0.52, cy + hh * 0.18); ctx2d.lineTo(cx + hw * 0.52, cy + hh * 0.18);
      break;
    case 6: // 螺旋折矩风印
      ctx2d.moveTo(cx - hw * 0.78, cy - hh * 0.85); ctx2d.lineTo(cx + hw * 0.78, cy - hh * 0.85);
      ctx2d.lineTo(cx + hw * 0.78, cy + hh * 0.85); ctx2d.lineTo(cx - hw * 0.78, cy + hh * 0.85);
      ctx2d.lineTo(cx - hw * 0.78, cy - hh * 0.12); ctx2d.lineTo(cx + hw * 0.28, cy - hh * 0.12);
      ctx2d.lineTo(cx + hw * 0.28, cy + hh * 0.35);
      break;
    case 7: // 双羽斜契符
      ctx2d.moveTo(cx - hw * 0.62, cy - hh); ctx2d.lineTo(cx - hw * 0.62, cy + hh);
      ctx2d.moveTo(cx + hw * 0.62, cy - hh); ctx2d.lineTo(cx + hw * 0.62, cy + hh);
      ctx2d.moveTo(cx - hw * 0.62, cy - hh * 0.45); ctx2d.lineTo(cx + hw * 0.62, cy + hh * 0.08);
      ctx2d.moveTo(cx - hw * 0.62, cy + hh * 0.10); ctx2d.lineTo(cx + hw * 0.62, cy + hh * 0.62);
      break;
    case 8: // 苍穹沙漏契
      ctx2d.moveTo(cx - hw * 0.76, cy - hh * 0.90); ctx2d.lineTo(cx + hw * 0.76, cy - hh * 0.90);
      ctx2d.lineTo(cx - hw * 0.76, cy + hh * 0.90); ctx2d.lineTo(cx + hw * 0.76, cy + hh * 0.90);
      ctx2d.closePath();
      ctx2d.moveTo(cx, cy - hh * 0.90); ctx2d.lineTo(cx, cy + hh * 0.90);
      break;
    case 9: // 北风长戟符
      ctx2d.moveTo(cx + hw * 0.15, cy - hh); ctx2d.lineTo(cx + hw * 0.15, cy + hh);
      ctx2d.moveTo(cx + hw * 0.15, cy - hh * 0.85); ctx2d.lineTo(cx - hw * 0.76, cy - hh * 0.24);
      ctx2d.lineTo(cx + hw * 0.15, cy + hh * 0.22);
      ctx2d.moveTo(cx - hw * 0.56, cy + hh * 0.62); ctx2d.lineTo(cx + hw * 0.78, cy + hh * 0.62);
      break;
    case 10: // 星轨双弦符
      ctx2d.moveTo(cx - hw * 0.72, cy - hh * 0.85); ctx2d.lineTo(cx, cy - hh * 0.20); ctx2d.lineTo(cx + hw * 0.72, cy - hh * 0.85);
      ctx2d.moveTo(cx - hw * 0.72, cy + hh * 0.85); ctx2d.lineTo(cx, cy + hh * 0.20); ctx2d.lineTo(cx + hw * 0.72, cy + hh * 0.85);
      ctx2d.moveTo(cx - hw * 0.86, cy); ctx2d.lineTo(cx + hw * 0.86, cy);
      break;
    case 11: // 霜冠尖塔符
      ctx2d.moveTo(cx, cy - hh); ctx2d.lineTo(cx + hw * 0.78, cy + hh * 0.86);
      ctx2d.lineTo(cx - hw * 0.78, cy + hh * 0.86); ctx2d.closePath();
      ctx2d.moveTo(cx - hw * 0.45, cy + hh * 0.12); ctx2d.lineTo(cx + hw * 0.45, cy + hh * 0.12);
      ctx2d.moveTo(cx, cy - hh * 0.42); ctx2d.lineTo(cx, cy + hh * 0.86);
      break;
    case 12: // 疾雷双折符
      ctx2d.moveTo(cx - hw * 0.68, cy - hh * 0.90); ctx2d.lineTo(cx + hw * 0.62, cy - hh * 0.28);
      ctx2d.lineTo(cx - hw * 0.62, cy + hh * 0.28); ctx2d.lineTo(cx + hw * 0.68, cy + hh * 0.90);
      ctx2d.moveTo(cx - hw * 0.68, cy - hh * 0.90); ctx2d.lineTo(cx - hw * 0.68, cy + hh * 0.10);
      ctx2d.moveTo(cx + hw * 0.68, cy - hh * 0.10); ctx2d.lineTo(cx + hw * 0.68, cy + hh * 0.90);
      break;
    case 13: // 天翼双柱符
      ctx2d.moveTo(cx - hw * 0.34, cy - hh); ctx2d.lineTo(cx - hw * 0.34, cy + hh);
      ctx2d.moveTo(cx + hw * 0.34, cy - hh); ctx2d.lineTo(cx + hw * 0.34, cy + hh);
      ctx2d.moveTo(cx - hw * 0.86, cy - hh * 0.42); ctx2d.lineTo(cx + hw * 0.86, cy - hh * 0.42);
      ctx2d.moveTo(cx - hw * 0.86, cy + hh * 0.42); ctx2d.lineTo(cx + hw * 0.86, cy + hh * 0.42);
      break;
    case 14: // 圣羽分叉符
      ctx2d.moveTo(cx, cy + hh); ctx2d.lineTo(cx, cy - hh * 0.15);
      ctx2d.moveTo(cx - hw * 0.82, cy - hh * 0.92); ctx2d.lineTo(cx, cy - hh * 0.08); ctx2d.lineTo(cx + hw * 0.82, cy - hh * 0.92);
      ctx2d.moveTo(cx - hw * 0.56, cy + hh * 0.48); ctx2d.lineTo(cx, cy + hh * 0.10); ctx2d.lineTo(cx + hw * 0.56, cy + hh * 0.48);
      break;
    default: // 终章星环契
      ctx2d.moveTo(cx, cy - hh * 0.92); ctx2d.lineTo(cx + hw * 0.72, cy - hh * 0.36);
      ctx2d.lineTo(cx + hw * 0.72, cy + hh * 0.36); ctx2d.lineTo(cx, cy + hh * 0.92);
      ctx2d.lineTo(cx - hw * 0.72, cy + hh * 0.36); ctx2d.lineTo(cx - hw * 0.72, cy - hh * 0.36); ctx2d.closePath();
      ctx2d.moveTo(cx - hw * 0.92, cy); ctx2d.lineTo(cx + hw * 0.92, cy);
      ctx2d.moveTo(cx, cy - hh); ctx2d.lineTo(cx, cy + hh);
      break;
  }
  ctx2d.stroke();
}

/** 3. 左侧风神刻铭巨石碑纹理（1024×1024, anisotropy=16 · 16种锐利风神几何古文字 + 阴刻石槽暗边 + 柔和青光 + 法线贴图） */
function createInscriptionSteleTextures(THREE, tracker) {
  const w = 1024;
  const h = 1024;
  const rng = createSeededRandom(31907);

  // 生成匹配碑面石材风化+水平铭文阴刻槽的 256×256 Sobel 法线贴图（确保浏览器与 Node 均零依赖稳定）
  const nSz = 256;
  const hBuf = new Float32Array(nSz * nSz);
  const secBands = [
    [0.24, 0.42],
    [0.48, 0.66],
    [0.72, 0.90],
  ];
  for (let y = 0; y < nSz; y++) {
    const v = y / nSz;
    for (let x = 0; x < nSz; x++) {
      const u = x / nSz;
      const grain = tileFbm2D(u, v, 18, 18, 3191);
      const micro = tileNoise2D(u, v, 64, 64, 3209);
      let groove = 1.0;
      const edgeX = Math.min(u, 1.0 - u);
      const edgeY = Math.min(v, 1.0 - v);
      if ((edgeX > 0.048 && edgeX < 0.068 && v > 0.06 && v < 0.95) ||
          (edgeY > 0.045 && edgeY < 0.062 && u > 0.05 && u < 0.95)) {
        groove = 0.42;
      }
      for (let s = 0; s < secBands.length; s++) {
        const [v0, v1] = secBands[s];
        if (v >= v0 && v <= v1 && u > 0.13 && u < 0.87) {
          const rowFrac = ((v - v0) / (v1 - v0)) * 3.0;
          const rowSub = rowFrac - Math.floor(rowFrac);
          const colFrac = ((u - 0.13) / 0.74) * 11.0;
          const colSub = colFrac - Math.floor(colFrac);
          if (rowSub > 0.20 && rowSub < 0.78 && colSub > 0.22 && colSub < 0.78) {
            const glyphCut = Math.abs(colSub - 0.5) < 0.08 || Math.abs(rowSub - 0.5) < 0.09 ? 0.52 : 0.88;
            groove = Math.min(groove, glyphCut);
          }
        }
      }
      hBuf[y * nSz + x] = 0.48 * groove + (grain - 0.5) * 0.26 + (micro - 0.5) * 0.12;
    }
  }
  const normalMap = buildNormalDataTexture(THREE, tracker, hBuf, nSz, nSz, 3.0, false);

  const diffC = makeCanvas(w, h);
  const emC = makeCanvas(w, h);
  if (!diffC || !emC) {
    const fb = tracker.tex(new THREE.DataTexture(new Uint8Array([196, 210, 226, 255]), 1, 1, THREE.RGBAFormat));
    const fbE = tracker.tex(new THREE.DataTexture(new Uint8Array([40, 145, 175, 255]), 1, 1, THREE.RGBAFormat));
    fb.anisotropy = 16;
    fbE.anisotropy = 16;
    fb.needsUpdate = true;
    fbE.needsUpdate = true;
    return { map: fb, emissiveMap: fbE, normalMap };
  }
  const dctx = diffC.getContext('2d');
  const ectx = emC.getContext('2d');

  // 温润风蚀雪瓷花岗石底（哑光石感）
  const g = dctx.createLinearGradient(0, 0, w * 0.25, h);
  g.addColorStop(0, '#cfdbe8');
  g.addColorStop(0.5, '#b6c5d8');
  g.addColorStop(1, '#8c9eb6');
  dctx.fillStyle = g;
  dctx.fillRect(0, 0, w, h);

  // 高频花岗岩矿物斑驳、风霜肌理与水平古石层理
  for (let i = 0; i < 1600; i++) {
    dctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(34,48,68,0.075)';
    dctx.beginPath();
    dctx.ellipse(rng() * w, rng() * h, 4 + rng() * 24, 1.5 + rng() * 6, rng() * Math.PI, 0, Math.PI * 2);
    dctx.fill();
  }

  // 自然风蚀分叉细裂纹（暗影槽 + 亮沿高光）
  const drawCrack = (x0, y0, steps, dxBase, dyBase) => {
    let cx = x0;
    let cy = y0;
    const pts = [[cx, cy]];
    for (let s = 0; s < steps; s++) {
      cx += dxBase + (rng() - 0.5) * 42;
      cy += dyBase + (rng() - 0.35) * 36;
      pts.push([cx, cy]);
    }
    dctx.strokeStyle = 'rgba(36,48,68,0.52)';
    dctx.lineWidth = 3.2;
    dctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? dctx.moveTo(px, py) : dctx.lineTo(px, py)));
    dctx.stroke();
    dctx.strokeStyle = 'rgba(244,250,255,0.38)';
    dctx.lineWidth = 1.6;
    dctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? dctx.moveTo(px + 2.4, py + 1.8) : dctx.lineTo(px + 2.4, py + 1.8)));
    dctx.stroke();
  };
  drawCrack(82, 210, 6, 30, 32);
  drawCrack(932, 512, 7, -28, 34);
  drawCrack(156, 920, 5, 34, -20);

  // 拱顶式古典凹刻双线碑框（清晰阴刻槽暗边 + 受光亮沿）
  const strokeArchFrame = (ctx2d, inset, color, lw) => {
    ctx2d.strokeStyle = color;
    ctx2d.lineWidth = lw;
    ctx2d.beginPath();
    ctx2d.moveTo(inset, h - inset);
    ctx2d.lineTo(inset, inset + 148);
    ctx2d.quadraticCurveTo(inset, inset, w * 0.5, inset);
    ctx2d.quadraticCurveTo(w - inset, inset, w - inset, inset + 148);
    ctx2d.lineTo(w - inset, h - inset);
    ctx2d.closePath();
    ctx2d.stroke();
  };
  dctx.save();
  dctx.translate(-3, -3);
  strokeArchFrame(dctx, 56, 'rgba(32,44,64,0.68)', 11);
  dctx.restore();
  dctx.save();
  dctx.translate(2.5, 2.5);
  strokeArchFrame(dctx, 56, 'rgba(242,248,255,0.54)', 4);
  dctx.restore();
  strokeArchFrame(dctx, 78, 'rgba(176,144,74,0.62)', 3.5);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // 锐利风神几何古文字 + 展翼苍穹徽记绘制器（四层阴刻石槽套印，绝对零波浪涂鸦！）
  const drawGeometricRunes = (ctx2d, colMain, colGold, lwMain, glow) => {
    ctx2d.save();
    ctx2d.lineCap = 'square';
    ctx2d.lineJoin = 'miter';
    if (glow) {
      ctx2d.shadowColor = '#4ce8ff';
      ctx2d.shadowBlur = 7;
    }

    const emX = w * 0.5;
    const emY = 152;
    ctx2d.strokeStyle = colGold;
    ctx2d.lineWidth = lwMain * 1.12;
    ctx2d.beginPath();
    ctx2d.moveTo(emX, emY - 52); ctx2d.lineTo(emX + 36, emY);
    ctx2d.lineTo(emX, emY + 52); ctx2d.lineTo(emX - 36, emY); ctx2d.closePath();
    ctx2d.moveTo(emX, emY - 26); ctx2d.lineTo(emX + 18, emY);
    ctx2d.lineTo(emX, emY + 26); ctx2d.lineTo(emX - 18, emY); ctx2d.closePath();
    ctx2d.moveTo(emX - 52, emY); ctx2d.lineTo(emX + 52, emY);
    ctx2d.moveTo(emX, emY - 64); ctx2d.lineTo(emX, emY + 64);
    ctx2d.stroke();

    [-1, 1].forEach((side) => {
      ctx2d.strokeStyle = colMain;
      ctx2d.lineWidth = lwMain * 1.08;
      for (let f = 0; f < 3; f++) {
        const reach = 278 - f * 48;
        const yBase = emY - 14 + f * 20;
        const yPeak = emY - 54 + f * 22;
        ctx2d.beginPath();
        ctx2d.moveTo(emX + side * 46, yBase);
        ctx2d.lineTo(emX + side * (reach * 0.58), yPeak);
        ctx2d.lineTo(emX + side * reach, yPeak + 18);
        ctx2d.lineTo(emX + side * (reach * 0.62), yBase + 8);
        ctx2d.stroke();
      }
    });

    const sectionStarts = [278, 514, 750];
    const glyphRows = [
      [0, 2, 5, 1, 7, 10, 3, 14, 8, 15, 4],
      [6, 11, 0, 9, 13, 2, 12, 5, 1, 10, 7],
      [15, 3, 8, 14, 4, 11, 6, 9, 12],
      [1, 13, 4, 0, 12, 7, 15, 3, 10, 5, 2],
      [9, 6, 14, 2, 8, 11, 1, 13, 0, 12, 6],
      [4, 10, 15, 7, 3, 5, 9, 14, 8],
      [12, 0, 8, 15, 6, 1, 11, 4, 13, 2, 9],
      [5, 14, 3, 10, 12, 7, 0, 6, 15, 11, 1],
      [8, 2, 13, 9, 5, 4, 14, 10, 0],
    ];

    sectionStarts.forEach((secY, secIdx) => {
      ctx2d.strokeStyle = colGold;
      ctx2d.lineWidth = Math.max(2.2, lwMain * 0.72);
      ctx2d.beginPath();
      ctx2d.moveTo(116, secY - 36); ctx2d.lineTo(w * 0.5 - 32, secY - 36);
      ctx2d.moveTo(w * 0.5 + 32, secY - 36); ctx2d.lineTo(w - 116, secY - 36);
      ctx2d.moveTo(w * 0.5, secY - 50); ctx2d.lineTo(w * 0.5 + 16, secY - 36);
      ctx2d.lineTo(w * 0.5, secY - 22); ctx2d.lineTo(w * 0.5 - 16, secY - 36);
      ctx2d.closePath();
      ctx2d.stroke();

      for (let r = 0; r < 3; r++) {
        const rowGlyphs = glyphRows[secIdx * 3 + r];
        const count = rowGlyphs.length;
        const rowY = secY + r * 62 + 12;
        const stepX = 68;
        const totalW = (count - 1) * stepX;
        const startX = (w - totalW) * 0.5;

        for (let c = 0; c < count; c++) {
          const gx = startX + c * stepX;
          const isAccent = (c === 0 || (c === Math.floor(count / 2) && r === 0));
          ctx2d.strokeStyle = isAccent ? colGold : colMain;
          ctx2d.lineWidth = isAccent ? lwMain * 1.12 : lwMain;
          drawAncientSteleGlyph(ctx2d, rowGlyphs[c], gx, rowY, 40);

          if (c < count - 1 && (c + r) % 3 === 1) {
            ctx2d.fillStyle = colGold;
            ctx2d.beginPath();
            ctx2d.moveTo(gx + stepX * 0.5, rowY - 4);
            ctx2d.lineTo(gx + stepX * 0.5 + 4, rowY);
            ctx2d.lineTo(gx + stepX * 0.5, rowY + 4);
            ctx2d.lineTo(gx + stepX * 0.5 - 4, rowY);
            ctx2d.closePath();
            ctx2d.fill();
          }
        }
      }
    });

    ctx2d.restore();
  };

  dctx.save();
  dctx.translate(-3.0, -3.0);
  drawGeometricRunes(dctx, 'rgba(20,32,50,0.86)', 'rgba(34,28,18,0.78)', 6.8, false);
  dctx.restore();

  dctx.save();
  dctx.translate(2.6, 2.6);
  drawGeometricRunes(dctx, 'rgba(238,246,255,0.62)', 'rgba(255,244,214,0.52)', 2.4, false);
  dctx.restore();

  drawGeometricRunes(dctx, '#285a78', '#a6853c', 3.8, false);
  drawGeometricRunes(ectx, '#4cdcf8', '#e6c678', 3.4, true);

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  const emissiveMap = tracker.tex(new THREE.CanvasTexture(emC));
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 16;
  emissiveMap.anisotropy = 16;
  return { map, emissiveMap, normalMap };
}

/** 4. 3D 青白光羽粒子与滑翔风翼纹理（128x256） */
function createFeatherGlowTexture(THREE, tracker) {
  const w = 128;
  const h = 256;
  const c = makeCanvas(w, h);
  if (!c) {
    const fb = tracker.tex(new THREE.DataTexture(new Uint8Array([190, 245, 255, 220]), 1, 1, THREE.RGBAFormat));
    fb.needsUpdate = true;
    return fb;
  }
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 12, 0, h - 12);
  grad.addColorStop(0, 'rgba(255,255,255,0.98)');
  grad.addColorStop(0.35, 'rgba(155,250,245,0.92)');
  grad.addColorStop(0.78, 'rgba(64,225,220,0.68)');
  grad.addColorStop(1, 'rgba(56,189,248,0.0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 10);
  ctx.bezierCurveTo(w * 0.92, 58, w * 0.88, 168, w * 0.5, 240);
  ctx.bezierCurveTo(w * 0.12, 168, w * 0.08, 58, w * 0.5, 10);
  ctx.closePath();
  ctx.fill();

  // 中央羽轴高光与细羽枝
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 18);
  ctx.lineTo(w * 0.5, 244);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(220,255,255,0.45)';
  ctx.lineWidth = 1.6;
  for (let y = 46; y < 206; y += 18) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5, y);
    ctx.lineTo(w * 0.5 - 32, y - 16);
    ctx.moveTo(w * 0.5, y);
    ctx.lineTo(w * 0.5 + 32, y - 16);
    ctx.stroke();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
 * 立体 3D 锯齿青白闪电弧构造器（真正带厚度的 3D 交叉亮光带，Bloom 效果炸裂）
 * ============================================================================ */
function createLightningBoltMesh(THREE, tracker, start, end, seed, width = 0.22) {
  const rng = createSeededRandom(seed);
  const segs = 14;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = start[0] + (end[0] - start[0]) * t;
    const y = start[1] + (end[1] - start[1]) * t;
    const z = start[2] + (end[2] - start[2]) * t;
    const edgeFade = Math.sin(t * Math.PI);
    const jitter = edgeFade * 1.45;
    pts.push(
      x + (rng() - 0.5) * jitter * 1.6,
      y + (rng() - 0.5) * jitter * 0.5,
      z + (rng() - 0.5) * jitter * 1.2
    );
  }

  // 构建主干双正交十字扁带 + 2 条分叉细电弧
  const positions = [];
  const uvs = [];
  const indices = [];
  let vCursor = 0;

  const pushRibbon = (arrPts, ribWidth) => {
    const n = arrPts.length / 3;
    for (let plane = 0; plane < 2; plane++) {
      const ox = plane === 0 ? ribWidth : 0;
      const oz = plane === 1 ? ribWidth : 0;
      for (let i = 0; i < n; i++) {
        const px = arrPts[i * 3];
        const py = arrPts[i * 3 + 1];
        const pz = arrPts[i * 3 + 2];
        const taper = 1.0 - (i / (n - 1)) * 0.45;
        positions.push(px - ox * taper, py, pz - oz * taper);
        positions.push(px + ox * taper, py, pz + oz * taper);
        const v = i / (n - 1);
        uvs.push(0, v, 1, v);
        if (i < n - 1) {
          const base = vCursor + i * 2;
          indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }
      vCursor += n * 2;
    }
  };

  pushRibbon(pts, width);

  // 添加两条闪电分叉
  [4, 8].forEach((branchIdx, bi) => {
    const bx = pts[branchIdx * 3];
    const by = pts[branchIdx * 3 + 1];
    const bz = pts[branchIdx * 3 + 2];
    const bPts = [bx, by, bz];
    const dirX = (bi === 0 ? -1 : 1) * (1.2 + rng() * 1.4);
    for (let k = 1; k <= 4; k++) {
      const f = k / 4;
      bPts.push(
        bx + dirX * f + (rng() - 0.5) * 0.65,
        by - f * (2.6 + rng() * 1.4),
        bz + (rng() - 0.5) * 1.1
      );
    }
    pushRibbon(bPts, width * 0.52);
  });

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uIntensity: { value: 0.0 },
      uColorCore: { value: new THREE.Color(0xf2ffff) },
      uColorEdge: { value: new THREE.Color(0x38f8e8) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      uniform vec3 uColorCore;
      uniform vec3 uColorEdge;
      varying vec2 vUv;
      void main() {
        float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;
        float core = pow(clamp(edge, 0.0, 1.0), 2.4);
        float glow = pow(clamp(edge, 0.0, 1.0), 0.7);
        vec3 col = mix(uColorEdge, uColorCore, core) * (1.05 + uIntensity * 0.55);
        float alpha = clamp(glow * uIntensity, 0.0, 0.82);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  return { mesh, mat };
}

/* ============================================================================
 * 希腊 / 哥特浮空云海神殿高精度建筑构件工厂（零 NaN，全登记 tracker）
 * ============================================================================ */

/** 1. 真实 16 道凹槽古典大理石柱身（支持经典卷杀收分 + 自然斜断风蚀切面与凹凸断口封盖） */
function createFlutedMarbleShaftGeo(THREE, tracker, {
  rTop = 0.46,
  rBot = 0.56,
  height = 8.0,
  flutes = 16,
  radialPerFlute = 4,
  heightSegs = 14,
  fluteDepth = 0.048,
  entasis = 0.032,
  obliqueTop = null,
  obliqueBottom = null,
  seed = 101,
} = {}) {
  const safeH = Math.max(0.5, height);
  const radSegs = Math.max(12, flutes * radialPerFlute);
  const stride = radSegs + 1;
  const positions = [];
  const uvs = [];
  const indices = [];

  const evalRimRadius = (u, v, botFade, topFade) => {
    const rLin = rBot + (rTop - rBot) * v;
    const rEnt = rLin * (1.0 + Math.sin(v * Math.PI) * entasis);
    const fPhase = (u * flutes) % 1.0;
    let groove = 0;
    if (fPhase > 0.12 && fPhase < 0.88) {
      const lt = (fPhase - 0.12) / 0.76;
      groove = Math.pow(Math.max(0, Math.sin(lt * Math.PI)), 0.75);
    }
    const env = Math.min(botFade, topFade);
    return Math.max(0.08, rEnt - groove * fluteDepth * env);
  };

  const evalBounds = (theta) => {
    const nx = Math.cos(theta);
    const nz = Math.sin(theta);
    let yMin = 0;
    let yMax = safeH;
    if (obliqueBottom) {
      const rgh = obliqueBottom.rough !== undefined ? obliqueBottom.rough : 1.0;
      const jag = (Math.sin(theta * 3.0 + seed * 1.3) * 0.075 + Math.cos(theta * 7.0 - seed) * 0.038) * rgh;
      yMin = (obliqueBottom.tiltX * nx + obliqueBottom.tiltZ * nz) * rBot + jag;
    }
    if (obliqueTop) {
      const rgh = obliqueTop.rough !== undefined ? obliqueTop.rough : 1.0;
      const jag = (Math.sin(theta * 3.0 + seed) * 0.085 + Math.cos(theta * 7.0 + seed * 1.7) * 0.042) * rgh;
      yMax = safeH + (obliqueTop.tiltX * nx + obliqueTop.tiltZ * nz) * rTop + jag;
    }
    if (yMax < yMin + 0.25) yMax = yMin + 0.25;
    return [yMin, yMax];
  };

  // 侧面凹槽柱身顶点与索引
  const topRim = [];
  const botRim = [];
  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    const botFade = obliqueBottom ? 1.0 : Math.min(1.0, v / 0.055);
    const topFade = obliqueTop ? 1.0 : Math.min(1.0, (1.0 - v) / 0.055);
    for (let ix = 0; ix <= radSegs; ix++) {
      const u = ix / radSegs;
      const theta = u * Math.PI * 2;
      const [yMin, yMax] = evalBounds(theta);
      const r = evalRimRadius(u, v, botFade, topFade);
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const y = yMin + (yMax - yMin) * v;
      positions.push(x, y, z);
      uvs.push(u * 2.0, v * (safeH * 0.45));
      if (iy === heightSegs && ix < radSegs) topRim.push([x, y, z, theta, r]);
      if (iy === 0 && ix < radSegs) botRim.push([x, y, z, theta, r]);
    }
  }
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // 独立法线折痕的顶/底斜断石质封盖（两环立体凹凸石纹断口，彻底杜绝平滑齐切感）
  const appendCap = (rim, isTop, obCfg) => {
    const baseIdx = positions.length / 3;
    const n = rim.length;
    const avgY = rim.reduce((acc, p) => acc + p[1], 0) / Math.max(1, n);
    const sign = isTop ? 1 : -1;
    const centerRelief = obCfg ? sign * (obCfg.centerLift !== undefined ? obCfg.centerLift : 0.075) : 0;

    // 中心点
    positions.push(0, avgY + centerRelief, 0);
    uvs.push(0.5, 0.5);

    // 内圈折面断口环（r * 0.54）与外沿环（独立顶点保持棱角折痕）
    const midStart = baseIdx + 1;
    const outerStart = midStart + n;
    for (let i = 0; i < n; i++) {
      const [rx, ry, rz, th] = rim[i];
      const stepJag = obCfg ? sign * (Math.sin(th * 5.0 + seed * 2.1) * 0.055 + Math.cos(th * 2.0 - seed) * 0.04) : 0;
      const mx = rx * 0.52;
      const mz = rz * 0.52;
      const my = avgY + (ry - avgY) * 0.55 + stepJag;
      positions.push(mx, my, mz);
      uvs.push(0.5 + Math.cos(th) * 0.26, 0.5 + Math.sin(th) * 0.26);
    }
    for (let i = 0; i < n; i++) {
      const [rx, ry, rz, th] = rim[i];
      positions.push(rx, ry, rz);
      uvs.push(0.5 + Math.cos(th) * 0.5, 0.5 + Math.sin(th) * 0.5);
    }

    for (let i = 0; i < n; i++) {
      const iNext = (i + 1) % n;
      const m0 = midStart + i;
      const m1 = midStart + iNext;
      const o0 = outerStart + i;
      const o1 = outerStart + iNext;
      if (isTop) {
        indices.push(baseIdx, m1, m0);
        indices.push(m0, m1, o1, m0, o1, o0);
      } else {
        indices.push(baseIdx, m0, m1);
        indices.push(m0, o1, m1, m0, o0, o1);
      }
    }
  };

  appendCap(topRim, true, obliqueTop);
  appendCap(botRim, false, obliqueBottom);

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 2. 完整希腊阿提卡 / 哥特多阶大理石柱础（方石踏步 + 凹弧双圆环车床柱脚 + 黄铜镶环） */
function createClassicalColumnBase(THREE, tracker, radius, whiteMat, weatheredMat, brassMat) {
  const g = new THREE.Group();
  const s = radius / 0.56;

  // 双阶倒角方石柱座
  const plinthLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76 * s, 0.28, 1.76 * s)), weatheredMat);
  plinthLow.position.y = 0.14;
  plinthLow.receiveShadow = true;
  plinthLow.castShadow = true;

  const plinthHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52 * s, 0.22, 1.52 * s)), whiteMat);
  plinthHigh.position.y = 0.39;
  plinthHigh.receiveShadow = true;
  plinthHigh.castShadow = true;

  // 阿提卡双圆线脚车床柱脚（下圆环 -> 凹弧 Scotia -> 上圆环 -> 柱颈圆线）
  const atticProfile = [
    new THREE.Vector2(0.75 * s, 0.0),
    new THREE.Vector2(0.77 * s, 0.09),
    new THREE.Vector2(0.72 * s, 0.16),
    new THREE.Vector2(0.62 * s, 0.24),
    new THREE.Vector2(0.68 * s, 0.33),
    new THREE.Vector2(0.65 * s, 0.40),
    new THREE.Vector2(0.58 * s, 0.46),
  ];
  const atticBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(atticProfile, 24)), whiteMat);
  atticBase.position.y = 0.50;
  atticBase.receiveShadow = true;
  atticBase.castShadow = true;

  const brassCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.61 * s, 0.028, 8, 28)), brassMat);
  brassCollar.rotation.x = Math.PI * 0.5;
  brassCollar.position.y = 0.94;

  g.add(plinthLow, plinthHigh, atticBase, brassCollar);
  return { group: g, topY: 0.96 };
}

/** 3. 精雕希腊科林斯-哥特柱头（颈环 + 钟形雕花托 + 双层 16 瓣毛茛风翼叶饰 + 四角涡卷 Volutes + 多阶冠板） */
function createCarvedTempleCapital(THREE, tracker, radius, whiteMat, weatheredMat, brassMat, runeMat) {
  const g = new THREE.Group();
  const s = radius / 0.46;

  // 柱颈线脚与黄铜细箍
  const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.49 * s, 0.036, 8, 24)), brassMat);
  neckRing.rotation.x = Math.PI * 0.5;
  neckRing.position.y = 0.02;
  const runeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.51 * s, 0.02, 6, 24)), runeMat);
  runeRing.rotation.x = Math.PI * 0.5;
  runeRing.position.y = 0.08;

  // 钟形喇叭状柱头体（LatheGeometry）
  const bellProfile = [
    new THREE.Vector2(0.46 * s, 0.0),
    new THREE.Vector2(0.49 * s, 0.16),
    new THREE.Vector2(0.58 * s, 0.42),
    new THREE.Vector2(0.74 * s, 0.68),
    new THREE.Vector2(0.80 * s, 0.78),
  ];
  const bell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellProfile, 20)), whiteMat);
  bell.position.y = 0.04;
  bell.castShadow = true;
  g.add(neckRing, runeRing, bell);

  // 双层雕刻毛茛风翼叶片（下层 8 瓣 + 上层错位 8 瓣）
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.11, 0.08, 0.13, 0.24, 0.06, 0.38);
  leafShape.lineTo(0, 0.46);
  leafShape.lineTo(-0.06, 0.38);
  leafShape.bezierCurveTo(-0.13, 0.24, -0.11, 0.08, 0, 0);
  const leafGeo = tracker.geo(new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 6,
  }));
  leafGeo.translate(0, 0, -0.022);

  for (let tier = 0; tier < 2; tier++) {
    const count = 8;
    const rOff = (tier === 0 ? 0.51 : 0.59) * s;
    const yOff = tier === 0 ? 0.08 : 0.34;
    const tiltOut = tier === 0 ? 0.28 : 0.44;
    const lScale = (tier === 0 ? 0.88 : 1.04) * s;
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + tier * (Math.PI / count);
      const leaf = new THREE.Mesh(leafGeo, tier === 0 ? weatheredMat : whiteMat);
      leaf.scale.setScalar(lScale);
      leaf.position.set(Math.cos(a) * rOff, yOff, Math.sin(a) * rOff);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -a + Math.PI * 0.5;
      leaf.rotation.x = tiltOut;
      g.add(leaf);
    }
  }

  // 四角古典实体涡卷角饰（温润实体大理石螺鼓 + 淡金浮雕螺旋线，彻底消除暗洞机器人眼！）
  const voluteDrumGeo = tracker.geo(new THREE.CylinderGeometry(0.145 * s, 0.145 * s, 0.125 * s, 18));
  const voluteReliefRingGeo = tracker.geo(new THREE.TorusGeometry(0.095 * s, 0.015 * s, 6, 18));
  const voluteBossGeo = tracker.geo(new THREE.SphereGeometry(0.042 * s, 10, 8));
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
    const vx = Math.cos(a) * 0.70 * s;
    const vz = Math.sin(a) * 0.70 * s;
    const vHolder = new THREE.Group();
    vHolder.position.set(vx, 0.68, vz);
    vHolder.rotation.y = -a;
    const drum = new THREE.Mesh(voluteDrumGeo, whiteMat);
    drum.rotation.z = Math.PI * 0.5;
    const reliefL = new THREE.Mesh(voluteReliefRingGeo, brassMat);
    reliefL.rotation.y = Math.PI * 0.5;
    reliefL.position.x = 0.064 * s;
    const reliefR = reliefL.clone();
    reliefR.position.x = -0.064 * s;
    const bossL = new THREE.Mesh(voluteBossGeo, brassMat);
    bossL.scale.set(0.45, 1.0, 1.0);
    bossL.position.x = 0.066 * s;
    const bossR = bossL.clone();
    bossR.position.x = -0.066 * s;
    vHolder.add(drum, reliefL, reliefR, bossL, bossR);
    g.add(vHolder);
  }

  // 多阶雕花柱顶冠板（Abacus）与黄铜镶线
  const abacusLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36 * s, 0.14, 1.36 * s)), weatheredMat);
  abacusLow.position.y = 0.86;
  const abacusBrass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44 * s, 0.05, 1.44 * s)), brassMat);
  abacusBrass.position.y = 0.95;
  const abacusTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56 * s, 0.16, 1.56 * s)), whiteMat);
  abacusTop.position.y = 1.05;
  abacusTop.castShadow = true;
  g.add(abacusLow, abacusBrass, abacusTop);

  return { group: g, height: 1.13 };
}

/** 连续光滑圆柱弧面实体额枋/挑檐扫掠几何器（按真实弧长展开 UV 呈现精准石材块缝，零乐高台阶拼块！） */
function createSmoothArcBandGeo(THREE, tracker, rInner, rOuter, yBot, yTop, angStart, angEnd, segs = 24) {
  const n = Math.max(4, segs);
  const pos = [];
  const uv = [];
  const idx = [];
  const arcLen = Math.max(0.5, Math.abs(angEnd - angStart) * ((rInner + rOuter) * 0.5));
  const vSpan = Math.max(0.18, (yTop - yBot) * 1.15);
  const uScale = arcLen * 0.42;
  const pushQuad = (a, b, c, d, u0, u1, v0 = 0, v1 = vSpan) => {
    const base = pos.length / 3;
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (let i = 0; i < n; i++) {
    const f0 = i / n;
    const f1 = (i + 1) / n;
    const u0 = f0 * uScale;
    const u1 = f1 * uScale;
    const a0 = angStart + (angEnd - angStart) * f0;
    const a1 = angStart + (angEnd - angStart) * f1;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const ib0 = [c0 * rInner, yBot, s0 * rInner];
    const ib1 = [c1 * rInner, yBot, s1 * rInner];
    const it0 = [c0 * rInner, yTop, s0 * rInner];
    const it1 = [c1 * rInner, yTop, s1 * rInner];
    const ob0 = [c0 * rOuter, yBot, s0 * rOuter];
    const ob1 = [c1 * rOuter, yBot, s1 * rOuter];
    const ot0 = [c0 * rOuter, yTop, s0 * rOuter];
    const ot1 = [c1 * rOuter, yTop, s1 * rOuter];
    // 外弧面、内弧面、顶面、底面（独立法线棱角清晰）
    pushQuad(ob0, ob1, ot1, ot0, u0, u1, 0, vSpan);
    pushQuad(ib1, ib0, it0, it1, u1, u0, 0, vSpan);
    pushQuad(it0, ot0, ot1, it1, u0, u1, 0, 0.55);
    pushQuad(ib1, ob1, ob0, ib0, u1, u0, 0, 0.55);
    if (i === 0) pushQuad(ib0, ob0, ot0, it0, 0, 0.65, 0, vSpan);
    if (i === n - 1) pushQuad(ob1, ib1, it1, ot1, 0, 0.65, 0, vSpan);
  }
  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** 4. 连续光滑圆弧古典神殿额枋檐口（石材接缝风化纹理 + 密集古典齿饰浮雕线脚 Dentils + 三联纵槽与滴珠饰） */
function createCurvedArchitraveSpan(THREE, tracker, {
  radius = 8.65,
  centerZ = -4.2,
  angleStart,
  angleEnd,
  yBase = 9.05,
  segs = 18,
  brokenStart = false,
  brokenEnd = false,
  whiteMat,
  weatheredMat,
  brassMat,
  entablatureMat,
} = {}) {
  const g = new THREE.Group();
  const totalAng = angleEnd - angleStart;
  if (!Number.isFinite(totalAng) || Math.abs(totalAng) < 0.04) return g;

  const arcHolder = new THREE.Group();
  arcHolder.position.set(0, yBase, centerZ);
  g.add(arcHolder);

  const smoothSegs = Math.max(12, segs * 4);
  const trimStart = brokenStart ? 0.028 : 0.0;
  const trimEnd = brokenEnd ? 0.028 : 0.0;
  const beamStoneMat = entablatureMat || weatheredMat;

  // 连续圆弧多阶古典线脚剖面：阶梯石额枋 + 凸线脚 + 香槟金冠线 + 凹刻檐壁 + 齿饰托座 + 挑檐板 + 冠顶线脚
  const layers = [
    { hw: 0.50, y0: 0.00, y1: 0.24, insetS: 0, insetE: 0, mat: beamStoneMat },
    { hw: 0.56, y0: 0.24, y1: 0.48, insetS: trimStart * 0.30, insetE: trimEnd * 0.30, mat: whiteMat },
    { hw: 0.61, y0: 0.48, y1: 0.54, insetS: trimStart * 0.40, insetE: trimEnd * 0.40, mat: brassMat },
    { hw: 0.48, y0: 0.54, y1: 1.04, insetS: trimStart * 0.65, insetE: trimEnd * 0.65, mat: beamStoneMat },
    { hw: 0.60, y0: 1.04, y1: 1.12, insetS: trimStart * 0.80, insetE: trimEnd * 0.80, mat: weatheredMat },
    { hw: 0.66, y0: 1.22, y1: 1.30, insetS: trimStart * 0.96, insetE: trimEnd * 0.96, mat: whiteMat },
    { hw: 0.79, y0: 1.30, y1: 1.46, insetS: trimStart * 1.15, insetE: trimEnd * 1.15, mat: beamStoneMat },
    { hw: 0.84, y0: 1.46, y1: 1.54, insetS: trimStart * 1.30, insetE: trimEnd * 1.30, mat: brassMat },
  ];

  layers.forEach((ly) => {
    const aS = angleStart + ly.insetS;
    const aE = angleEnd - ly.insetE;
    if (aE - aS <= 0.025) return;
    const geo = createSmoothArcBandGeo(
      THREE,
      tracker,
      radius - ly.hw,
      radius + ly.hw,
      ly.y0,
      ly.y1,
      aS,
      aE,
      smoothSegs
    );
    const mesh = new THREE.Mesh(geo, ly.mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    arcHolder.add(mesh);
  });

  // 挑檐下沿密集古典齿饰浮雕线脚（Dentil Course：y = 1.12..1.22，内外弧双面精雕）
  const dentilSpanStart = angleStart + trimStart * 0.86;
  const dentilSpanEnd = angleEnd - trimEnd * 0.86;
  const dentilAng = dentilSpanEnd - dentilSpanStart;
  if (dentilAng > 0.05) {
    const dentilCount = Math.max(4, Math.floor((dentilAng * radius) / 0.24));
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.115, 0.105, 0.13));
    for (let i = 0; i <= dentilCount; i++) {
      const a = dentilSpanStart + (i / dentilCount) * dentilAng;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const ry = -a + Math.PI * 0.5;
      // 朝向祭坛前景的内弧齿饰
      const dIn = new THREE.Mesh(dentilGeo, i % 2 === 0 ? whiteMat : weatheredMat);
      dIn.position.set(ca * (radius - 0.62), 1.17, sa * (radius - 0.62));
      dIn.rotation.y = ry;
      arcHolder.add(dIn);
      // 朝向外侧的外弧齿饰
      const dOut = new THREE.Mesh(dentilGeo, i % 2 === 0 ? whiteMat : weatheredMat);
      dOut.position.set(ca * (radius + 0.62), 1.17, sa * (radius + 0.62));
      dOut.rotation.y = ry;
      arcHolder.add(dOut);
    }
  }

  // 檐壁内侧精雕古典三联纵槽（Triglyph）+ 下沿横饰块与三枚滴珠（Regula & Guttae）
  const triglyphCount = Math.max(2, Math.floor(Math.abs(totalAng) / 0.145));
  const triglyphGeo = tracker.geo(new THREE.BoxGeometry(0.058, 0.44, 0.055));
  const regulaGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.045, 0.065));
  const guttaGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.036, 6));
  for (let i = 1; i < triglyphCount; i++) {
    const a = angleStart + (i / triglyphCount) * totalAng;
    const tg = new THREE.Group();
    tg.position.set(Math.cos(a) * (radius - 0.495), 0.79, Math.sin(a) * (radius - 0.495));
    tg.rotation.y = -a + Math.PI * 0.5;
    for (let r = -1; r <= 1; r++) {
      const flute = new THREE.Mesh(triglyphGeo, whiteMat);
      flute.position.x = r * 0.092;
      tg.add(flute);
      const gutta = new THREE.Mesh(guttaGeo, brassMat);
      gutta.position.set(r * 0.092, -0.34, -0.02);
      tg.add(gutta);
    }
    const regula = new THREE.Mesh(regulaGeo, whiteMat);
    regula.position.set(0, -0.30, -0.02);
    tg.add(regula);
    arcHolder.add(tg);
  }

  return g;
}

/** 5. 柔和云团多层程序化体积积云贴图（边缘严格归零无硬边，绝不使用多面体球！） */
function createSoftCumulusPuffTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  if (!c) {
    const fb = tracker.tex(new THREE.DataTexture(new Uint8Array([190, 214, 240, 140]), 1, 1, THREE.RGBAFormat));
    fb.needsUpdate = true;
    return fb;
  }
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 多瓣积云有机叠加：上缘柔亮银白、下腹微敛冷蓝灰，边界严格高斯柔化归零
  const lobes = [
    { x: 0.50, y: 0.48, rx: 0.30, ry: 0.24, top: 'rgba(248,252,255,0.68)', mid: 'rgba(196,222,248,0.40)' },
    { x: 0.34, y: 0.52, rx: 0.24, ry: 0.19, top: 'rgba(240,248,255,0.58)', mid: 'rgba(176,206,238,0.34)' },
    { x: 0.66, y: 0.51, rx: 0.25, ry: 0.20, top: 'rgba(242,249,255,0.58)', mid: 'rgba(178,208,240,0.34)' },
    { x: 0.44, y: 0.38, rx: 0.22, ry: 0.19, top: 'rgba(255,255,255,0.72)', mid: 'rgba(212,234,252,0.36)' },
    { x: 0.58, y: 0.40, rx: 0.21, ry: 0.18, top: 'rgba(255,255,255,0.66)', mid: 'rgba(205,230,250,0.34)' },
    { x: 0.23, y: 0.58, rx: 0.17, ry: 0.13, top: 'rgba(220,238,252,0.44)', mid: 'rgba(148,182,222,0.22)' },
    { x: 0.77, y: 0.57, rx: 0.18, ry: 0.13, top: 'rgba(222,238,252,0.44)', mid: 'rgba(148,182,222,0.22)' },
    { x: 0.50, y: 0.60, rx: 0.28, ry: 0.15, top: 'rgba(182,208,236,0.48)', mid: 'rgba(116,150,196,0.26)' },
  ];

  lobes.forEach((lb) => {
    const cx = lb.x * sz;
    const cy = lb.y * sz;
    const rad = Math.max(lb.rx, lb.ry) * sz;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(lb.rx / Math.max(lb.rx, lb.ry), lb.ry / Math.max(lb.rx, lb.ry));
    const grad = ctx.createRadialGradient(0, -rad * 0.18, rad * 0.04, 0, 0, rad);
    grad.addColorStop(0.0, lb.top);
    grad.addColorStop(0.48, lb.mid);
    grad.addColorStop(0.82, 'rgba(155,190,228,0.08)');
    grad.addColorStop(1.0, 'rgba(155,190,228,0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 外缘安全柔化蒙版：确保四边边缘 100% 透明无任何方框裁切线
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(sz * 0.5, sz * 0.5, sz * 0.14, sz * 0.5, sz * 0.5, sz * 0.49);
  mask.addColorStop(0.0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.68, 'rgba(255,255,255,0.88)');
  mask.addColorStop(0.92, 'rgba(255,255,255,0.16)');
  mask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, sz, sz);
  ctx.globalCompositeOperation = 'source-over';

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** 6. 单批合批柔和体积云海云团系统（84 团分层积云柔和公告板，单 Draw Call、零硬边多面体球！） */
function createSoftCloudBankSystem(THREE, tracker, cloudPuffTex, cloudSpecs) {
  const count = cloudSpecs.length;
  const positions = new Float32Array(count * 4 * 3);
  const centers = new Float32Array(count * 4 * 3);
  const sizes = new Float32Array(count * 4 * 2);
  const metas = new Float32Array(count * 4 * 4);
  const uvs = new Float32Array(count * 4 * 2);
  const indices = [];

  const cornerPos = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ];
  const cornerUv = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];

  for (let i = 0; i < count; i++) {
    const sp = cloudSpecs[i];
    const vBase = i * 4;
    for (let k = 0; k < 4; k++) {
      const idx3 = (vBase + k) * 3;
      const idx2 = (vBase + k) * 2;
      const idx4 = (vBase + k) * 4;
      positions[idx3] = cornerPos[k][0];
      positions[idx3 + 1] = cornerPos[k][1];
      positions[idx3 + 2] = 0;

      centers[idx3] = sp.x;
      centers[idx3 + 1] = sp.y;
      centers[idx3 + 2] = sp.z;

      sizes[idx2] = sp.w;
      sizes[idx2 + 1] = sp.h;

      metas[idx4] = sp.phase;
      metas[idx4 + 1] = sp.driftAmp;
      metas[idx4 + 2] = sp.tier; // 0: 近缘雾气, 1: 中景托岛积云, 2: 远峰巍峨云层
      metas[idx4 + 3] = sp.opacity;

      uvs[idx2] = cornerUv[k][0];
      uvs[idx2 + 1] = cornerUv[k][1];
    }
    indices.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aCenter', new THREE.BufferAttribute(centers, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 2));
  geo.setAttribute('aMeta', new THREE.BufferAttribute(metas, 4));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -18), 90);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: cloudPuffTex },
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uFlowDir: { value: 1.0 },
      uFlash: { value: 0 },
      uTrial: { value: 0 },
      uTopCol: { value: new THREE.Color(0xeef7ff) },
      uBellyCol: { value: new THREE.Color(0x6da6dc) },
      uRimCol: { value: new THREE.Color(0x7be8ff) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aCenter;
      attribute vec2 aSize;
      attribute vec4 aMeta;
      uniform float uTime;
      uniform float uFlowPhase;
      uniform float uFlowDir;
      varying vec2 vUv;
      varying vec4 vMeta;
      varying float vRadial;

      void main() {
        vUv = uv;
        vMeta = aMeta;

        // 围绕云海轻柔涌动飘移（与风仪流向无缝联动）
        vec3 wc = aCenter;
        float sway = sin(uFlowPhase * 0.42 + aMeta.x) * aMeta.y;
        float lift = cos(uTime * 0.35 + aMeta.x * 1.4) * (aMeta.y * 0.28);
        wc.x += sway * uFlowDir;
        wc.y += lift;
        wc.z += cos(uFlowPhase * 0.31 + aMeta.x * 0.8) * (aMeta.y * 0.45);

        vec4 mvCenter = modelViewMatrix * vec4(wc, 1.0);
        float rot = sin(uTime * 0.14 + aMeta.x) * 0.06;
        float cs = cos(rot);
        float sn = sin(rot);
        vec2 off = position.xy * aSize;
        vec2 rOff = vec2(off.x * cs - off.y * sn, off.x * sn + off.y * cs);
        mvCenter.xy += rOff;
        vRadial = length(wc.xz - vec2(0.0, -4.2));
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uFlash;
      uniform float uTrial;
      uniform vec3 uTopCol;
      uniform vec3 uBellyCol;
      uniform vec3 uRimCol;
      varying vec2 vUv;
      varying vec4 vMeta;
      varying float vRadial;

      void main() {
        // 轻微有机热流扰动 UV，使云团呈现缓慢翻卷的呼吸感
        vec2 uvWarp = vUv + vec2(
          sin(vUv.y * 5.0 + uTime * 0.35 + vMeta.x) * 0.022,
          cos(vUv.x * 4.5 - uTime * 0.28 + vMeta.x) * 0.016
        );
        vec4 tex = texture2D(uMap, clamp(uvWarp, 0.0, 1.0));
        if (tex.a < 0.01) discard;

        // 上沿亮银积云顶 + 下腹深蔚蓝阴影 + 风暴眼青金边缘折射
        float heightGrad = smoothstep(0.18, 0.86, vUv.y);
        float silverLining = pow(clamp(tex.r * heightGrad, 0.0, 1.0), 1.4);
        vec3 col = mix(uBellyCol, uTopCol, 0.28 + 0.72 * heightGrad);
        col = mix(col, uTopCol * 1.16, silverLining * 0.45);

        float eyeGlow = exp(-abs(vRadial - 18.0) * 0.07) * (0.22 + uTrial * 0.55);
        col += uRimCol * (eyeGlow * heightGrad + uFlash * 0.28 * silverLining);
        col += vec3(0.62, 0.84, 1.0) * uFlash * (0.24 + 0.32 * heightGrad);

        // 柔和压肩防白爆
        col = col / (vec3(1.0) + col * 0.22);
        float alpha = tex.a * vMeta.w;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.86));
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return { mesh, mat };
}

/** 7. 远景柔和云雾雪岭远峰（平滑多棱山脊几何 + GLSL 底部云雾融隐着色器，零硬黑圆锥/硬边球！） */
function createSoftAtmosphericPeaks(THREE, tracker) {
  const g = new THREE.Group();
  const peakSpecs = [
    { x: -38.0, y: -4.2, z: -43.0, r: 15.5, h: 21.5, seed: 11 },
    { x: -23.5, y: -3.8, z: -47.0, r: 14.0, h: 24.0, seed: 23 },
    { x: -11.5, y: -4.6, z: -50.5, r: 11.5, h: 17.8, seed: 37 },
    { x: 12.2,  y: -4.5, z: -50.0, r: 12.0, h: 18.6, seed: 53 },
    { x: 24.5,  y: -3.8, z: -46.5, r: 14.5, h: 23.5, seed: 71 },
    { x: 38.5,  y: -4.2, z: -42.5, r: 15.8, h: 20.8, seed: 89 },
  ];

  const peakMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uFlash: { value: 0 },
      uTrial: { value: 0 },
      uRockShadow: { value: new THREE.Color(0x162b52) },
      uRidgeLit: { value: new THREE.Color(0x7cb6de) },
      uMistCol: { value: new THREE.Color(0x3a649c) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying float vHFrac;
      varying vec3 vWorldPos;
      void main() {
        vHFrac = uv.y;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlash;
      uniform float uTrial;
      uniform vec3 uRockShadow;
      uniform vec3 uRidgeLit;
      uniform vec3 uMistCol;
      varying vec3 vNormalW;
      varying float vHFrac;
      varying vec3 vWorldPos;

      void main() {
        vec3 sunDir = normalize(vec3(0.45, 0.72, 0.52));
        float ndl = clamp(dot(normalize(vNormalW), sunDir) * 0.5 + 0.5, 0.0, 1.0);
        float snowLine = smoothstep(0.56, 0.92, vHFrac + ndl * 0.18);

        vec3 col = mix(uRockShadow, uRidgeLit, smoothstep(0.2, 0.85, ndl));
        col = mix(col, uRidgeLit * 1.28 + vec3(0.12, 0.16, 0.20), snowLine * 0.55);

        // 山腰柔和云雾带与底部渐隐：与周围积云层自然融为一体
        float mistWave = 0.5 + 0.5 * sin(vWorldPos.x * 0.11 + uTime * 0.22);
        float baseMist = 1.0 - smoothstep(0.08, 0.54 + mistWave * 0.12, vHFrac);
        col = mix(col, uMistCol, baseMist * 0.78);

        // 风暴眼青金与雷电远天映辉
        col += vec3(0.32, 0.92, 0.90) * (uTrial * 0.18 + uFlash * 0.34) * smoothstep(0.35, 0.95, vHFrac);

        float alpha = smoothstep(0.02, 0.36, vHFrac) * 0.78;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  peakSpecs.forEach((sp) => {
    const radSegs = 28;
    const hSegs = 12;
    const stride = radSegs + 1;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let iy = 0; iy <= hSegs; iy++) {
      const v = iy / hSegs; // 0 = 山脚, 1 = 山顶
      for (let ix = 0; ix <= radSegs; ix++) {
        const u = ix / radSegs;
        const th = u * Math.PI * 2;
        const ridge = 1.0
          + 0.24 * Math.sin(th * 3.0 + sp.seed)
          + 0.14 * Math.cos(th * 5.0 - sp.seed * 0.7)
          + 0.07 * Math.sin(th * 8.0 + sp.seed * 1.3);
        const profile = Math.pow(1.0 - v, 1.28);
        const r = sp.r * profile * ridge;
        const shoulder = Math.sin(v * Math.PI) * 0.14 * sp.h * Math.cos(th * 2.0 + sp.seed);
        const x = Math.cos(th) * r + Math.sin(sp.seed) * v * 1.4;
        const z = Math.sin(th) * r * 0.72;
        const y = v * sp.h + shoulder * (1.0 - v * 0.65);
        pos.push(x, y, z);
        uv.push(u, v);
      }
    }
    for (let iy = 0; iy < hSegs; iy++) {
      for (let ix = 0; ix < radSegs; ix++) {
        const a = iy * stride + ix;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, peakMat);
    mesh.position.set(sp.x, sp.y, sp.z);
    mesh.renderOrder = -2;
    g.add(mesh);
  });

  return { group: g, mat: peakMat };
}

/** 8. 风蚀符文石碑造型生成器（倒角风蚀轮廓石身 + 斜断碑顶 + 青铜修补扣件，绝非平淡长方盒！） */
function createWindErodedMonolithGeo(THREE, tracker, w, h, d, seed = 17, slantDir = 1) {
  const hw = w * 0.5;
  const rngL = createSeededRandom(seed);
  const sh = new THREE.Shape();
  sh.moveTo(-hw * 1.06, 0);
  sh.lineTo(hw * 1.06, 0);
  // 右侧风蚀阶梯缺口
  sh.lineTo(hw * 1.02, h * 0.28);
  sh.lineTo(hw * (0.94 - rngL() * 0.05), h * 0.34);
  sh.lineTo(hw * 0.98, h * 0.62);
  sh.lineTo(hw * (0.88 - rngL() * 0.06), h * 0.70);
  sh.lineTo(hw * 0.92, h * (slantDir > 0 ? 0.90 : 0.98));
  // 自然斜断风蚀碑顶
  sh.lineTo(hw * 0.22 * slantDir, h * 1.04);
  sh.lineTo(-hw * 0.35 * slantDir, h * 0.96);
  sh.lineTo(-hw * 0.92, h * (slantDir > 0 ? 0.97 : 0.88));
  // 左侧风蚀凹痕
  sh.lineTo(-hw * (0.86 - rngL() * 0.05), h * 0.66);
  sh.lineTo(-hw * 0.98, h * 0.56);
  sh.lineTo(-hw * (0.93 - rngL() * 0.05), h * 0.24);
  sh.closePath();

  const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: Math.min(0.06, d * 0.16),
    bevelSize: Math.min(0.05, w * 0.06),
    bevelSegments: 2,
    curveSegments: 4,
  }));
  geo.translate(0, 0, -d * 0.5);
  return geo;
}

/**
 * 9. 中央圣坛双主柱高精度建筑雕花构建器（告别平直斜顶灰蓝裸方块！）
 *    包含：独立多级倒角方石座收口（水平坐实圆台）+ 45°倒角棱边柱身 + 三面垂直凹槽棱肋
 *    + 立体浮雕风神展翼羽纹 + 香槟金铆钉束箍 + 多级挑檐柱顶冠线与齿饰
 */
function createCarvedTwinPylonHalf(THREE, tracker, {
  side = -1,
  whiteMat,
  weatheredMat,
  brassMat,
  bronzeMat,
  runeMat,
} = {}) {
  const root = new THREE.Group();

  // 辅助：创建 45° 倒角八边形方石板（水平坐实，棱角清晰）
  const makeChamferedSlabGeo = (w, h, d, ch = 0.055, bv = 0.014) => {
    const hw = Math.max(0.06, w * 0.5 - bv);
    const hd = Math.max(0.06, d * 0.5 - bv);
    const c = Math.min(ch, hw * 0.45, hd * 0.45);
    const sh = new THREE.Shape();
    sh.moveTo(-hw + c, -hd);
    sh.lineTo(hw - c, -hd);
    sh.lineTo(hw, -hd + c);
    sh.lineTo(hw, hd - c);
    sh.lineTo(hw - c, hd);
    sh.lineTo(-hw + c, hd);
    sh.lineTo(-hw, hd - c);
    sh.lineTo(-hw, -hd + c);
    sh.closePath();
    const dep = Math.max(0.02, h - bv * 2);
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: dep,
      bevelEnabled: true,
      bevelThickness: bv,
      bevelSize: bv,
      bevelSegments: 2,
    }));
    geo.rotateX(-Math.PI * 0.5);
    geo.translate(0, bv, 0);
    return geo;
  };

  // 1. 独立多级石座收口（严格水平坐落于圆台顶面 y = 0.00，零歪斜翘缝）
  const plinthA = new THREE.Mesh(makeChamferedSlabGeo(0.94, 0.14, 0.78, 0.07, 0.015), weatheredMat);
  plinthA.castShadow = true;
  plinthA.receiveShadow = true;
  const plinthB = new THREE.Mesh(makeChamferedSlabGeo(0.82, 0.12, 0.66, 0.06, 0.012), whiteMat);
  plinthB.position.y = 0.14;
  plinthB.castShadow = true;
  plinthB.receiveShadow = true;
  const plinthTrim = new THREE.Mesh(makeChamferedSlabGeo(0.85, 0.032, 0.69, 0.06, 0.006), brassMat);
  plinthTrim.position.y = 0.255;
  const plinthNeck = new THREE.Mesh(makeChamferedSlabGeo(0.74, 0.10, 0.58, 0.055, 0.012), weatheredMat);
  plinthNeck.position.y = 0.285;
  plinthNeck.receiveShadow = true;
  root.add(plinthA, plinthB, plinthTrim, plinthNeck);

  // 2. 清晰倒角棱边主柱身（微微外撇 0.026 rad 保留裂柱张力，同时底端严密咬入石座颈口）
  const shaftGroup = new THREE.Group();
  shaftGroup.position.y = 0.36;
  shaftGroup.rotation.z = -side * 0.026;
  root.add(shaftGroup);

  const shaftH = 2.06;
  const coreBody = new THREE.Mesh(makeChamferedSlabGeo(0.64, shaftH, 0.50, 0.068, 0.018), weatheredMat);
  coreBody.castShadow = true;
  coreBody.receiveShadow = true;
  shaftGroup.add(coreBody);

  // 前后双面 4 条清晰倒角竖向棱肋（围出 3 道深邃垂直古典凹槽！）
  const ribGeoFront = tracker.geo(new THREE.BoxGeometry(0.064, shaftH - 0.16, 0.044));
  const fluteCapGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.046, 10));
  fluteCapGeo.rotateX(Math.PI * 0.5);
  [-0.21, -0.07, 0.07, 0.21].forEach((rx) => {
    [0.245, -0.245].forEach((rz) => {
      const rib = new THREE.Mesh(ribGeoFront, whiteMat);
      rib.position.set(rx, shaftH * 0.5, rz);
      rib.castShadow = true;
      rib.receiveShadow = true;
      shaftGroup.add(rib);
    });
  });
  // 凹槽顶/底拱形石刻收口
  [-0.14, 0.0, 0.14].forEach((fx) => {
    [0.12, shaftH - 0.12].forEach((fy) => {
      const fc = new THREE.Mesh(fluteCapGeo, whiteMat);
      fc.position.set(fx, fy, 0.242);
      shaftGroup.add(fc);
    });
  });

  // 外侧面 3 条垂直棱肋（围出 2 道侧立面垂直凹槽）
  const ribGeoSide = tracker.geo(new THREE.BoxGeometry(0.042, shaftH - 0.18, 0.062));
  [-0.14, 0.0, 0.14].forEach((rz) => {
    const sRib = new THREE.Mesh(ribGeoSide, whiteMat);
    sRib.position.set(side * 0.318, shaftH * 0.5, rz);
    shaftGroup.add(sRib);
  });

  // 正面立体浮雕「风神展翼羽纹」徽饰面板（ExtrudeGeometry 三层流线羽翼 + 中心菱星香槟金纹章）
  const reliefHolder = new THREE.Group();
  reliefHolder.position.set(0, shaftH * 0.54, 0.258);
  const plaqueFrame = new THREE.Mesh(makeChamferedSlabGeo(0.50, 0.028, 0.72, 0.04, 0.006), whiteMat);
  plaqueFrame.rotation.x = Math.PI * 0.5;
  reliefHolder.add(plaqueFrame);

  // 三层展开式立体羽翼浮雕（朝向各自外侧展翅，左右主柱对称成一对苍穹神翼！）
  const wingPlumeShape = new THREE.Shape();
  wingPlumeShape.moveTo(0, -0.04);
  wingPlumeShape.bezierCurveTo(side * 0.10, -0.02, side * 0.20, 0.06, side * 0.23, 0.14);
  wingPlumeShape.bezierCurveTo(side * 0.15, 0.13, side * 0.07, 0.08, 0, 0.04);
  wingPlumeShape.closePath();
  const wingPlumeGeo = tracker.geo(new THREE.ExtrudeGeometry(wingPlumeShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 8,
  }));
  for (let p = 0; p < 3; p++) {
    const plume = new THREE.Mesh(wingPlumeGeo, p === 0 ? brassMat : whiteMat);
    plume.position.set(-side * 0.04, 0.12 - p * 0.13, 0.012);
    plume.scale.set(1.0 - p * 0.14, 1.0 - p * 0.08, 1.0);
    reliefHolder.add(plume);
  }
  const crestDiamond = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), brassMat);
  crestDiamond.scale.set(0.8, 1.35, 0.45);
  crestDiamond.position.set(-side * 0.08, 0.06, 0.032);
  const crestRuneDot = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), runeMat);
  crestRuneDot.scale.set(0.8, 1.25, 0.5);
  crestRuneDot.position.set(-side * 0.08, 0.06, 0.046);
  reliefHolder.add(crestDiamond, crestRuneDot);
  shaftGroup.add(reliefHolder);

  // 柱身两道铆接古铜香槟金束箍（贴合柱身轮廓）
  const strapGeo = makeChamferedSlabGeo(0.71, 0.056, 0.57, 0.06, 0.008);
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));
  [0.52, 1.54].forEach((sy) => {
    const strap = new THREE.Mesh(strapGeo, bronzeMat);
    strap.position.y = sy;
    shaftGroup.add(strap);
    [-0.22, 0.0, 0.22].forEach((rx) => {
      const rv = new THREE.Mesh(rivetGeo, brassMat);
      rv.position.set(rx, sy + 0.028, 0.288);
      shaftGroup.add(rv);
    });
  });

  // 3. 多级古典柱顶冠线（颈线箍 + 阶梯外挑齿饰冠 + 倒角挑檐冠板 + 香槟金冠沿）
  const capY = shaftH - 0.02;
  const neckGold = new THREE.Mesh(makeChamferedSlabGeo(0.70, 0.036, 0.56, 0.06, 0.007), brassMat);
  neckGold.position.y = capY;
  const echinus = new THREE.Mesh(makeChamferedSlabGeo(0.76, 0.11, 0.62, 0.065, 0.014), whiteMat);
  echinus.position.y = capY + 0.036;
  echinus.castShadow = true;

  // 冠下迷你齿饰（前后各 4 枚精雕石齿）
  const miniDentGeo = tracker.geo(new THREE.BoxGeometry(0.072, 0.068, 0.065));
  [-0.225, -0.075, 0.075, 0.225].forEach((dx) => {
    [0.31, -0.31].forEach((dz) => {
      const md = new THREE.Mesh(miniDentGeo, weatheredMat);
      md.position.set(dx, capY + 0.175, dz);
      shaftGroup.add(md);
    });
  });

  const abacusMid = new THREE.Mesh(makeChamferedSlabGeo(0.84, 0.10, 0.70, 0.075, 0.015), whiteMat);
  abacusMid.position.y = capY + 0.21;
  abacusMid.castShadow = true;
  const abacusGold = new THREE.Mesh(makeChamferedSlabGeo(0.87, 0.032, 0.73, 0.075, 0.006), brassMat);
  abacusGold.position.y = capY + 0.31;
  const crownCap = new THREE.Mesh(makeChamferedSlabGeo(0.74, 0.09, 0.60, 0.07, 0.014), weatheredMat);
  crownCap.position.y = capY + 0.34;
  shaftGroup.add(neckGold, echinus, abacusMid, abacusGold, crownCap);

  return root;
}

/* ============================================================================
 * 主场景构建器
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = createSeededRandom(202642);

  // 共享 PBR 贴图安全可选链引用（严禁放进 tracker.tex()！）
  const pbrMarble = texLib?.marble || null;
  const pbrStone = texLib?.courtyardStone || null;
  const fbMarbleNorm = worldTex?.normals?.marble || null;
  const fbMarbleRough = worldTex?.roughness?.marble || null;
  const fbStoneNorm = worldTex?.normals?.ashlar || null;
  const fbStoneRough = worldTex?.roughness?.ashlar || null;

  // 共享程序化纹理（全部含高频石砖拼缝法线 + 干湿粗糙度图，彻底消灭塑料低模与打蜡地坪！）
  const astrolabeTex = createAltarAstrolabeTextures(THREE, tracker);
  const ringStripTex = createRuneRingStripTextures(THREE, tracker);
  const steleTex = createInscriptionSteleTextures(THREE, tracker);
  const featherTex = createFeatherGlowTexture(THREE, tracker);
  const cloudPuffTex = createSoftCumulusPuffTex(THREE, tracker);
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : featherTex;

  const whiteStoneTex = createTempleStonePbrSet(THREE, tracker, {
    size: 256, cols: 4, rows: 6,
    baseHex: [212, 223, 236], mortarHex: [72, 86, 108],
    seed: 4211, wetPuddle: false, repeatX: 2, repeatY: 2, normalStrength: 3.4,
    brickContrast: 0.78, crackIntensity: 0.72, pitIntensity: 0.78,
  });
  const weatheredStoneTex = createTempleStonePbrSet(THREE, tracker, {
    size: 256, cols: 4, rows: 6,
    baseHex: [164, 180, 200], mortarHex: [56, 68, 88],
    seed: 5323, wetPuddle: false, repeatX: 2, repeatY: 2, normalStrength: 4.0,
    brickContrast: 0.95, crackIntensity: 1.05, pitIntensity: 1.05,
  });
  const podiumStoneTex = createTempleStonePbrSet(THREE, tracker, {
    size: 512, cols: 8, rows: 4,
    baseHex: [198, 210, 226], mortarHex: [52, 64, 84],
    seed: 6427, wetPuddle: true, repeatX: 3, repeatY: 1, normalStrength: 4.8,
    brickContrast: 1.18, crackIntensity: 1.22, pitIntensity: 1.15,
  });
  const deckStoneTex = createTempleStonePbrSet(THREE, tracker, {
    size: 512, cols: 6, rows: 4,
    baseHex: [202, 213, 227], mortarHex: [50, 62, 82],
    seed: 7541, wetPuddle: true, repeatX: 7, repeatY: 2, normalStrength: 5.0,
    brickContrast: 1.20, crackIntensity: 1.25, pitIntensity: 1.18,
  });
  const crepidomaStoneTex = createTempleStonePbrSet(THREE, tracker, {
    size: 512, cols: 10, rows: 3,
    baseHex: [184, 198, 216], mortarHex: [46, 58, 76],
    seed: 7919, wetPuddle: false, repeatX: 4, repeatY: 1, normalStrength: 5.0,
    brickContrast: 1.26, crackIntensity: 1.30, pitIntensity: 1.22,
  });
  const bridgeStepStoneTex = createTempleStonePbrSet(THREE, tracker, {
    size: 512, cols: 4, rows: 4,
    baseHex: [206, 217, 230], mortarHex: [52, 64, 84],
    seed: 8237, wetPuddle: true, repeatX: 1, repeatY: 2, normalStrength: 4.9,
    brickContrast: 1.18, crackIntensity: 1.20, pitIntensity: 1.15,
  });
  const entablatureTex = createTempleStonePbrSet(THREE, tracker, {
    size: 256, cols: 6, rows: 3,
    baseHex: [188, 202, 218], mortarHex: [54, 66, 86],
    seed: 8629, wetPuddle: false, repeatX: 1, repeatY: 1, normalStrength: 4.2,
    brickContrast: 0.92, crackIntensity: 0.94, pitIntensity: 0.95,
  });

  // 共享高精度哑光古石材 PBR 材质（roughnessMap 严格校准 0.72~0.92 + 深陷砂浆缝高浮雕 Sobel 法线）
  const whiteStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: whiteStoneTex.map,
    normalMap: whiteStoneTex.normalMap,
    normalScale: new THREE.Vector2(1.04, 1.04),
    roughnessMap: whiteStoneTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.34,
  }));
  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: weatheredStoneTex.map,
    normalMap: weatheredStoneTex.normalMap,
    normalScale: new THREE.Vector2(1.14, 1.14),
    roughnessMap: weatheredStoneTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));
  const podiumStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: podiumStoneTex.map,
    normalMap: podiumStoneTex.normalMap,
    normalScale: new THREE.Vector2(1.24, 1.24),
    roughnessMap: podiumStoneTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));
  const deckStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: deckStoneTex.map,
    normalMap: deckStoneTex.normalMap,
    normalScale: new THREE.Vector2(1.28, 1.28),
    roughnessMap: deckStoneTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));
  const crepidomaStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: crepidomaStoneTex.map,
    normalMap: crepidomaStoneTex.normalMap,
    normalScale: new THREE.Vector2(1.30, 1.30),
    roughnessMap: crepidomaStoneTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.28,
  }));
  const bridgeStepStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bridgeStepStoneTex.map,
    normalMap: bridgeStepStoneTex.normalMap,
    normalScale: new THREE.Vector2(1.26, 1.26),
    roughnessMap: bridgeStepStoneTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));
  const entablatureStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: entablatureTex.map,
    normalMap: entablatureTex.normalMap,
    normalScale: new THREE.Vector2(0.98, 0.98),
    roughnessMap: entablatureTex.roughnessMap,
    roughness: 0.98,
    metalness: 0.04,
    envMapIntensity: 0.36,
  }));
  const deepCliffMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c6d87,
    normalMap: weatheredStoneTex.normalMap || pbrStone?.normalMap || fbStoneNorm || null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: weatheredStoneTex.roughnessMap || pbrStone?.roughnessMap || fbStoneRough || null,
    roughness: 0.90,
    metalness: 0.04,
  }));
  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc29e58,
    roughness: 0.44,
    metalness: 0.72,
    envMapIntensity: 0.44,
  }));
  const astroCapPbr = createAstrolabeBrassCapPbrSet(THREE, tracker);
  const astroCapBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: astroCapPbr.map,
    bumpMap: astroCapPbr.bumpMap,
    bumpScale: 0.024,
    roughnessMap: astroCapPbr.roughnessMap,
    roughness: 0.58,
    metalness: 0.52,
    envMapIntensity: 0.36,
  }));
  const astroTrimBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc6a562,
    bumpMap: astroCapPbr.bumpMap,
    bumpScale: 0.012,
    roughnessMap: astroCapPbr.roughnessMap,
    roughness: 0.56,
    metalness: 0.54,
    envMapIntensity: 0.38,
  }));
  const brassOrbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdab668,
    emissive: new THREE.Color(0x3a2808),
    emissiveIntensity: 0.14,
    roughness: 0.42,
    metalness: 0.72,
    envMapIntensity: 0.45,
  }));
  const darkBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x524738,
    roughness: 0.56,
    metalness: 0.56,
    envMapIntensity: 0.38,
  }));
  const cyanGoldRuneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ceeff,
    emissive: new THREE.Color(0x38d8f0),
    emissiveIntensity: 0.68,
    roughness: 0.28,
    metalness: 0.18,
  }));

  // 统一浮空石块/残柱自转浮沉动画容器（远景古神殿断柱碎片 + 断桥碎石 + 祭坛悬浮上柱 + 断额枋共享）
  const floatingDebris = [];

  /* --------------------------------------------------------------------------
   * 一、万丈翻涌云海（双层自定义 GLSL 气旋云海 + 远景破云孤峰剪影）
   * -------------------------------------------------------------------------- */
  const cloudSeaGeo = tracker.geo(new THREE.PlaneGeometry(150, 110, 64, 48));
  cloudSeaGeo.rotateX(-Math.PI * 0.5);
  const cloudSeaMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uFlowDir: { value: 1.0 },
      uFlash: { value: 0.0 },
      uTrial: { value: 0.0 },
      uGlide: { value: 0.0 },
      uNight: { value: 1.0 },
      uDeepCol: { value: new THREE.Color(0x0a1630) },
      uMidCol: { value: new THREE.Color(0x1b3766) },
      uCrestCol: { value: new THREE.Color(0x6b9ec8) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowPhase;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vUv = uv;
        vec3 p = position;
        float r = length(p.xz);
        float ang = atan(p.z, p.x);
        float swell = sin(r * 0.24 - uFlowPhase * 0.9 + ang * 3.0) * 0.55
                    + cos(p.x * 0.12 + uTime * 0.7) * 0.35;
        p.y += swell * smoothstep(6.0, 26.0, r);
        vWave = swell;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowPhase;
      uniform float uFlowDir;
      uniform float uFlash;
      uniform float uTrial;
      uniform float uGlide;
      uniform float uNight;
      uniform vec3 uDeepCol;
      uniform vec3 uMidCol;
      uniform vec3 uCrestCol;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = m * p * 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 xz = vWorldPos.xz - vec2(0.0, -3.5);
        float r = length(xz);
        float ang = atan(xz.y, xz.x);

        // 气旋漩涡坐标扭曲：风仪切换方向时会实时反向旋转
        float swirl = ang + (uFlowPhase * 0.20) + uFlowDir * (4.6 / (r + 7.5));
        vec2 q = vec2(cos(swirl), sin(swirl)) * (r * 0.075);
        float n1 = fbm(q * 1.40 + vec2(uFlowPhase * 0.14, -uFlowPhase * 0.10));
        float n2 = fbm(q * 2.60 - vec2(uFlowPhase * 0.24, uFlowPhase * 0.16) + n1 * 1.15);
        float billow = smoothstep(0.18, 0.82, n1 * 0.56 + n2 * 0.44 + vWave * 0.10);

        // 深靛月夜与昼景自适应云海调色（夜暴态冷银月辉，白昼态暖霞映雪）
        float eyeRing = exp(-pow((r - 17.5) * 0.10, 2.0)) * 0.42;
        vec3 col = mix(uDeepCol, uMidCol, smoothstep(0.05, 0.78, billow));
        float crest = smoothstep(0.46, 0.90, billow + eyeRing * 0.30);
        col = mix(col, uCrestCol, crest * (0.64 + uGlide * 0.18));
        col += mix(vec3(0.99, 0.93, 0.78) * 0.14, vec3(0.32, 0.68, 0.88) * 0.12, uNight) * crest;

        // 闪电与试剑青金受光边缘
        float electricEdge = smoothstep(0.66, 0.92, n2) * (uFlash * 1.15 + uTrial * 0.46);
        col += vec3(0.45, 0.94, 0.98) * electricEdge;
        col += vec3(0.68, 0.86, 1.0) * uFlash * (0.24 + crest * 0.36);

        float edgeFade = 1.0 - smoothstep(48.0, 74.0, r);
        float alpha = clamp((0.82 + billow * 0.16) * edgeFade, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const cloudSeaMain = new THREE.Mesh(cloudSeaGeo, cloudSeaMat);
  cloudSeaMain.position.set(0, -2.40, -8.0);
  group.add(cloudSeaMain);

  // 下层柔和银蓝高山云海基底（彻底删除漆黑 #060d20 与同心靶环 sin(a*5+r*14)！）
  const deepCloudMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uFlowPhase: { value: 0 },
      uFlash: { value: 0 },
      uColorA: { value: new THREE.Color(0x0a1630) },
      uColorB: { value: new THREE.Color(0x1b3766) },
      uColorCrest: { value: new THREE.Color(0x6b9ec8) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uFlowPhase;
      uniform float uFlash;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uColorCrest;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.53);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = m * p * 2.02;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        vec2 q = vUv * vec2(7.5, 6.0) + vec2(uFlowPhase * 0.08, -uFlowPhase * 0.05);
        float n1 = fbm(q);
        float n2 = fbm(q * 1.9 - vec2(uFlowPhase * 0.12, uFlowPhase * 0.07) + vec2(n1 * 0.85, -n1 * 0.65));
        float cloud = smoothstep(0.22, 0.82, n1 * 0.55 + n2 * 0.45);
        vec3 col = mix(uColorA, uColorB, cloud);
        col = mix(col, uColorCrest, smoothstep(0.55, 0.92, cloud) * 0.55);
        col += vec3(0.45, 0.78, 0.96) * uFlash * 0.28;
        float alpha = (1.0 - smoothstep(0.62, 1.0, r)) * 0.92;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const deepCloudPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(185, 145)),
    deepCloudMat
  );
  deepCloudPlane.rotation.x = -Math.PI * 0.5;
  deepCloudPlane.position.set(0, -4.6, -10.0);
  group.add(deepCloudPlane);

  // 终章精修：柔和云海多层次云团 + 远景云雾雪岭群峰（标注 farMaskTarget 供 far.js 可逆掩隐）
  const atmosphericPeaks = createSoftAtmosphericPeaks(THREE, tracker);
  atmosphericPeaks.group.userData.farMaskTarget = 'atmosphericPeaks';
  group.add(atmosphericPeaks.group);

  // 84 团分层柔和体积积云（近缘崖边薄雾 + 中景托岛翻涌积云 + 远峰巍峨云团层次）
  const softCloudSpecs = [];
  const cloudRng = createSeededRandom(88421);
  // 层 1：祭坛与左右断桥外缘下方涌动的柔和云气（绝不遮挡步行区与相机平视视野）
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2;
    const rad = 12.2 + (i % 3) * 2.8 + cloudRng() * 1.6;
    const cx = Math.cos(ang) * rad * 1.25;
    const cz = -4.2 + Math.sin(ang) * rad * 0.78;
    const cy = cz > 1.5 ? (-2.9 - cloudRng() * 0.9) : (-2.2 + (cloudRng() - 0.5) * 1.1);
    softCloudSpecs.push({
      x: cx,
      y: cy,
      z: cz,
      w: 8.5 + cloudRng() * 5.8,
      h: 3.6 + cloudRng() * 2.2,
      phase: cloudRng() * Math.PI * 2,
      driftAmp: 1.2 + cloudRng() * 0.9,
      tier: 0,
      opacity: 0.42 + cloudRng() * 0.18,
    });
  }
  // 层 2：环绕中远景浮空古神殿残岛的丰沛积云层（托举 5 座遗迹残岛破云而出）
  for (let i = 0; i < 34; i++) {
    const t = i / 33;
    const cx = (t - 0.5) * 76.0 + (cloudRng() - 0.5) * 5.0;
    const distCenter = Math.abs(cx);
    const cz = -16.5 - cloudRng() * 18.0;
    const cy = -2.6 + (distCenter * 0.08) + (cloudRng() - 0.3) * 4.2;
    softCloudSpecs.push({
      x: cx,
      y: cy,
      z: cz,
      w: 13.5 + cloudRng() * 9.5,
      h: 5.8 + cloudRng() * 3.8,
      phase: cloudRng() * Math.PI * 2,
      driftAmp: 1.8 + cloudRng() * 1.4,
      tier: 1,
      opacity: 0.48 + cloudRng() * 0.22,
    });
  }
  // 层 3：远景群峰山腰与两侧苍穹巍峨积云海（左右高耸云团层次，正中风暴眼通透留白）
  for (let i = 0; i < 30; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const wingBand = 10.0 + cloudRng() * 36.0;
    const cx = i < 6 ? (cloudRng() - 0.5) * 24.0 : side * wingBand;
    const cz = -33.0 - cloudRng() * 18.0;
    const cy = i < 6 ? (-2.2 + cloudRng() * 2.6) : (-1.0 + cloudRng() * 10.5);
    softCloudSpecs.push({
      x: cx,
      y: cy,
      z: cz,
      w: 18.5 + cloudRng() * 13.5,
      h: 7.8 + cloudRng() * 5.6,
      phase: cloudRng() * Math.PI * 2,
      driftAmp: 2.2 + cloudRng() * 1.8,
      tier: 2,
      opacity: 0.42 + cloudRng() * 0.22,
    });
  }
  const softCloudBanks = createSoftCloudBankSystem(THREE, tracker, cloudPuffTex, softCloudSpecs);
  group.add(softCloudBanks.mesh);

  // 远景漂浮在云海中的希腊/哥特凹槽风化古神殿断裂石柱群与悬浮巨岩碎片（z: -19..-33）
  const distantTempleStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9bb2cc,
    normalMap: pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.35, 0.35),
    emissive: new THREE.Color(0x1f3d5e),
    emissiveIntensity: 0.40,
    roughness: 0.76,
    metalness: 0.08,
  }));
  const distantWeatheredMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f84a1,
    normalMap: pbrStone?.normalMap || fbStoneNorm || null,
    normalScale: new THREE.Vector2(0.45, 0.45),
    emissive: new THREE.Color(0x162c4a),
    emissiveIntensity: 0.32,
    roughness: 0.86,
    metalness: 0.06,
  }));
  const distantBoulderMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ea6c4,
    emissive: new THREE.Color(0x2d507e),
    emissiveIntensity: 0.28,
    roughness: 0.82,
    metalness: 0.05,
  }));
  const distantRuneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbefcf5,
    emissive: new THREE.Color(0x3cd8f2),
    emissiveIntensity: 0.65,
    roughness: 0.28,
    metalness: 0.2,
  }));

  // 共享远景遗迹构件（远景柱身同步升级为凹槽自然斜断大理石断柱，石块高细分光滑雕刻零黑骰）
  const distRockDodecGeo = tracker.geo(new THREE.IcosahedronGeometry(1.0, 2));
  const distRockIcoGeo = tracker.geo(new THREE.IcosahedronGeometry(1.0, 2));
  const distFlutedBreakGeoA = createFlutedMarbleShaftGeo(THREE, tracker, {
    rTop: 0.48,
    rBot: 0.58,
    height: 1.0,
    flutes: 12,
    radialPerFlute: 3,
    heightSegs: 6,
    fluteDepth: 0.04,
    obliqueTop: { tiltX: 0.28, tiltZ: -0.18, rough: 0.5, centerLift: 0.04 },
    seed: 511,
  });
  const distFlutedBreakGeoB = createFlutedMarbleShaftGeo(THREE, tracker, {
    rTop: 0.46,
    rBot: 0.52,
    height: 1.65,
    flutes: 12,
    radialPerFlute: 3,
    heightSegs: 6,
    fluteDepth: 0.04,
    obliqueTop: { tiltX: -0.24, tiltZ: 0.22, rough: 0.6, centerLift: 0.05 },
    obliqueBottom: { tiltX: 0.30, tiltZ: -0.16, rough: 0.6, centerLift: 0.05 },
    seed: 613,
  });
  const distPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.75, 0.56, 1.75));
  const distRuneBandGeo = tracker.geo(new THREE.TorusGeometry(0.6, 0.055, 6, 20));
  const distBeamGeo = tracker.geo(new THREE.BoxGeometry(1.0, 0.52, 0.96));
  const distGemGeo = tracker.geo(new THREE.CylinderGeometry(0.0, 0.24, 0.48, 6));

  // 5 组漂浮于云海中的风化古神殿断裂凹槽石柱残岛（标注 farMaskTarget 供 far.js 可逆隐藏，让手绘雪峰无遮绽放）
  const ruinedIslandSpecs = [
    { x: -24.8, y: 0.6, z: -22.2, scale: 1.08, tiltZ: 0.09, tiltX: -0.05, cols: 2, hasLintel: true, hA: 6.4, hB: 4.1 },
    { x: -16.4, y: 3.1, z: -29.2, scale: 1.24, tiltZ: -0.06, tiltX: 0.04, cols: 2, hasLintel: true, hA: 7.2, hB: 5.2 },
    { x: 24.4, y: 0.8, z: -21.6, scale: 1.06, tiltZ: -0.08, tiltX: -0.04, cols: 2, hasLintel: true, hA: 6.1, hB: 3.9 },
    { x: 17.2, y: 3.0, z: -28.6, scale: 1.22, tiltZ: 0.07, tiltX: 0.05, cols: 2, hasLintel: true, hA: 7.0, hB: 4.8 },
    { x: -1.2, y: 4.6, z: -33.2, scale: 1.32, tiltZ: 0.03, tiltX: -0.03, cols: 2, hasLintel: false, hA: 6.6, hB: 5.5 },
  ];

  ruinedIslandSpecs.forEach((spec, idx) => {
    const island = new THREE.Group();
    island.userData.farMaskTarget = 'ruinedIsland';
    island.position.set(spec.x, spec.y, spec.z);
    island.scale.setScalar(spec.scale);
    island.rotation.set(spec.tiltX, (idx % 2 === 0 ? 1 : -1) * (0.28 + idx * 0.12), spec.tiltZ);
    group.add(island);

    // 1. 多层错落棱岩拼合的悬浮断岛岩基
    const rockParts = [
      [0, -1.25, 0, 3.2, 1.45, 2.35, 0.2, 0.4],
      [-1.55, -2.05, 0.35, 1.95, 1.75, 1.65, -0.3, 0.9],
      [1.48, -2.18, -0.25, 1.85, 1.9, 1.55, 0.4, -0.6],
      [0.15, -3.15, 0.1, 1.35, 2.1, 1.25, 0.15, 1.2],
    ];
    rockParts.forEach(([rx, ry, rz, sx, sy, sz, rotX, rotY], rIdx) => {
      const rMesh = new THREE.Mesh(rIdx % 2 === 0 ? distRockDodecGeo : distRockIcoGeo, distantBoulderMat);
      rMesh.position.set(rx, ry, rz);
      rMesh.scale.set(sx, sy, sz);
      rMesh.rotation.set(rotX, rotY, (rIdx - 1.5) * 0.18);
      island.add(rMesh);
    });

    // 2. 双阶残破古神殿石台基
    const templeDeck = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(5.6, 0.58, 3.1)),
      distantWeatheredMat
    );
    templeDeck.position.set(0, -0.15, 0);
    const templeDeckTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(5.9, 0.16, 3.4)),
      distantTempleStoneMat
    );
    templeDeckTrim.position.set(0, 0.18, 0);
    island.add(templeDeck, templeDeckTrim);

    // 3. 成对风化古神殿凹槽斜断大理石柱（高矮错落 + 自然斜断切面 + 青金风纹环）
    const colOffsets = [-1.65, 1.65];
    const colHeights = [spec.hA, spec.hB];
    colOffsets.forEach((cx, ci) => {
      const ch = colHeights[ci];
      const plinth = new THREE.Mesh(distPlinthGeo, distantWeatheredMat);
      plinth.position.set(cx, 0.48, 0);
      island.add(plinth);

      const shaft = new THREE.Mesh(distFlutedBreakGeoA, distantTempleStoneMat);
      shaft.scale.set(1.0, ch, 1.0);
      shaft.position.set(cx, 0.72, 0);
      shaft.rotation.y = ci * Math.PI + idx * 0.5;
      island.add(shaft);

      // 青金古风纹残环
      const band = new THREE.Mesh(distRuneBandGeo, distantRuneMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.set(cx, 0.72 + ch * 0.56, 0);
      island.add(band);
    });

    // 4. 断裂倾覆的双阶神殿额枋残梁
    if (spec.hasLintel) {
      const lintel = new THREE.Mesh(distBeamGeo, distantTempleStoneMat);
      lintel.scale.set(3.2, 1.0, 1.0);
      lintel.position.set(-0.75, 0.72 + spec.hA + 0.35, 0);
      lintel.rotation.z = idx % 2 === 0 ? -0.12 : 0.11;
      const corniceLip = new THREE.Mesh(distBeamGeo, distantWeatheredMat);
      corniceLip.scale.set(3.45, 0.42, 1.28);
      corniceLip.position.set(-0.75, 0.72 + spec.hA + 0.72, 0);
      corniceLip.rotation.z = lintel.rotation.z;
      island.add(lintel, corniceLip);
    }

    // 5. 在较矮断柱正上方悬空浮起一截斜断凹槽柱段与青金晶棱，随风缓缓浮沉
    const floatColPiece = new THREE.Group();
    const floatBaseY = 0.72 + spec.hB + 1.55;
    floatColPiece.position.set(1.65, floatBaseY, 0);
    const upperFrag = new THREE.Mesh(distFlutedBreakGeoB, distantTempleStoneMat);
    upperFrag.position.y = -0.82;
    upperFrag.rotation.set(0.16, idx * 0.7, -0.20);
    const upperGem = new THREE.Mesh(distGemGeo, distantRuneMat);
    upperGem.position.set(0, -1.12, 0);
    floatColPiece.add(upperFrag, upperGem);
    island.add(floatColPiece);
    floatingDebris.push({
      mesh: floatColPiece,
      baseY: floatBaseY,
      amp: 0.36,
      spd: 0.95 + idx * 0.14,
      phase: idx * 1.35,
      rotSpd: 0.18 * (idx % 2 === 0 ? 1 : -1),
    });

    // 整座远景断柱残岛本身亦随苍穹气流极其缓慢沉浮，增强天空神域失重感
    floatingDebris.push({
      mesh: island,
      baseY: spec.y,
      amp: 0.28,
      spd: 0.42 + idx * 0.07,
      phase: idx * 1.9,
      rotSpd: 0.0,
    });
  });

  // 18 块错落漂浮在云海左右两侧与雷云壁之间的「悬浮巨岩碎片群」（动态缓缓浮沉自转）
  const skyBoulderSpecs = [
    // 左侧漂浮巨岩碎片与风蚀断石
    [-30.5, 4.2, -20.5, 2.1, 1.35, 1.75, true],
    [-27.2, 7.6, -24.5, 1.55, 1.9, 1.3, false],
    [-21.4, -0.8, -19.2, 1.85, 1.15, 1.45, false],
    [-20.6, 5.8, -25.8, 1.35, 0.95, 1.25, true],
    [-14.2, 1.4, -23.5, 1.25, 1.55, 1.1, false],
    [-12.8, 8.6, -27.2, 1.15, 0.82, 1.05, true],
    [-28.8, 0.2, -27.8, 2.35, 1.5, 1.9, false],
    [-18.5, 9.2, -31.0, 1.45, 1.1, 1.2, false],
    [-9.5, 6.8, -30.5, 1.05, 0.85, 0.95, true],
    // 右侧漂浮巨岩碎片与风蚀断石
    [30.2, 4.5, -19.8, 2.05, 1.4, 1.65, true],
    [26.8, 7.8, -24.0, 1.5, 1.85, 1.35, false],
    [21.6, -0.6, -18.8, 1.8, 1.2, 1.4, false],
    [20.2, 6.2, -25.4, 1.3, 0.95, 1.2, true],
    [14.4, 1.6, -23.2, 1.2, 1.5, 1.05, false],
    [13.0, 8.8, -27.5, 1.12, 0.85, 1.0, true],
    [28.5, 0.5, -27.2, 2.25, 1.45, 1.85, false],
    [18.8, 9.4, -30.8, 1.4, 1.08, 1.18, false],
    [9.8, 7.0, -30.2, 1.02, 0.84, 0.92, true],
  ];
  skyBoulderSpecs.forEach(([bx, by, bz, sx, sy, sz, hasRuinSlab], bi) => {
    const chunk = new THREE.Group();
    chunk.userData.farMaskTarget = 'skyBoulder';
    chunk.position.set(bx, by, bz);
    const body = new THREE.Mesh(
      bi % 2 === 0 ? distRockDodecGeo : distRockIcoGeo,
      bi % 3 === 0 ? distantWeatheredMat : distantBoulderMat
    );
    body.scale.set(sx, sy, sz);
    body.rotation.set(bi * 0.7, bi * 1.1, bi * 0.45);
    chunk.add(body);

    // 部分悬浮巨岩附着风化神殿残砖或微光风晶，强化古神殿崩裂遗迹质感
    if (hasRuinSlab) {
      const slab = new THREE.Mesh(distBeamGeo, distantTempleStoneMat);
      slab.scale.set(sx * 1.15, 0.65, sz * 0.75);
      slab.position.set(0, sy * 0.68, 0);
      slab.rotation.set(0.18, bi * 0.6, -0.22);
      chunk.add(slab);
      if (bi % 4 === 0) {
        const shard = new THREE.Mesh(distGemGeo, distantRuneMat);
        shard.position.set(sx * 0.45, sy * 0.95, 0);
        chunk.add(shard);
      }
    }

    group.add(chunk);
    floatingDebris.push({
      mesh: chunk,
      baseY: by,
      amp: 0.34 + (bi % 4) * 0.12,
      spd: 0.62 + (bi % 5) * 0.14,
      phase: bi * 0.93,
      rotSpd: (bi % 2 === 0 ? 1 : -1) * (0.08 + (bi % 3) * 0.05),
    });
  });

  /* --------------------------------------------------------------------------
   * 二、26 米高巨型半圆柱「风暴眼雷云壁」+ 苍穹极光风冠 Shader（绝不遮挡 +Z 视线）
   * -------------------------------------------------------------------------- */
  const stormWallGeo = tracker.geo(
    new THREE.CylinderGeometry(39, 36, 27, 48, 10, true, Math.PI * 0.42, Math.PI * 1.16)
  );
  const stormWallMat = tracker.mat(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uFlash: { value: 0 },
      uTrial: { value: 0 },
      uBaseCol: { value: new THREE.Color(0x2c5694) },
      uMidCol: { value: new THREE.Color(0x72b0e4) },
      uGlowCol: { value: new THREE.Color(0x6de6f8) },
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
      uniform float uFlowPhase;
      uniform float uFlash;
      uniform float uTrial;
      uniform vec3 uBaseCol;
      uniform vec3 uMidCol;
      uniform vec3 uGlowCol;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float s = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          s += a * vnoise(p);
          p *= 2.07;
          a *= 0.5;
        }
        return s;
      }

      void main() {
        vec2 uv = vec2(vUv.x * 7.0 + uFlowPhase * 0.16, vUv.y * 3.4);
        float c1 = fbm(uv);
        float c2 = fbm(uv * 2.1 - vec2(uFlowPhase * 0.25, uTime * 0.08) + c1);
        float cloud = smoothstep(0.24, 0.86, c1 * 0.58 + c2 * 0.42);

        // 云墙内部周期性雷云暗闪脉动
        float cellPulse = pow(max(0.0, sin(vUv.x * 19.0 + uTime * 2.4) * cos(vUv.y * 7.0 - uTime * 1.9)), 6.0);
        float innerFlash = cellPulse * (0.28 + uTrial * 0.85) + uFlash * (0.65 + cloud * 0.55);

        vec3 col = mix(uBaseCol, uMidCol, cloud);
        col += uGlowCol * innerFlash * smoothstep(0.35, 0.9, c2);

        // 上缘消隐至风暴眼清澈苍穹，左右端头柔化过渡
        float vFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float hFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float alpha = clamp((0.45 + cloud * 0.52) * vFade * hFade, 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const stormWall = new THREE.Mesh(stormWallGeo, stormWallMat);
  stormWall.userData.farMaskTarget = 'stormWall';
  stormWall.position.set(0, 9.8, -2.0);
  group.add(stormWall);

  // 高空「风暴眼苍穹极光风冠」Shader（中心留出清澈风暴眼天窗，边缘青金气旋呼应）
  const skyCrownMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uFlowDir: { value: 1.0 },
      uTrial: { value: 0 },
      uFlash: { value: 0 },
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
      uniform float uFlowPhase;
      uniform float uFlowDir;
      uniform float uTrial;
      uniform float uFlash;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float eyeBand = smoothstep(0.32, 0.56, r) * (1.0 - smoothstep(0.76, 1.0, r));
        float spiral = 0.5 + 0.5 * sin(a * 6.0 + r * 12.0 * uFlowDir - uFlowPhase * 1.35);
        float fine = 0.5 + 0.5 * cos(a * 14.0 - uTime * 1.8 + r * 9.0);
        float intensity = eyeBand * (0.38 + spiral * 0.44 + fine * 0.22);
        vec3 col = mix(vec3(0.18, 0.58, 0.88), vec3(0.32, 0.98, 0.90), spiral);
        col += vec3(0.75, 0.96, 1.0) * (uFlash * 0.4 + uTrial * 0.35);
        float alpha = intensity * (0.24 + uTrial * 0.34 + uFlash * 0.22);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const skyCrown = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(76, 56)), skyCrownMat);
  skyCrown.rotation.x = Math.PI * 0.5 + 0.14;
  skyCrown.position.set(0, 18.8, -14.0);
  group.add(skyCrown);

  /* --------------------------------------------------------------------------
   * 三、浮空古白石圆形主祭坛（与正上方三道石环同轴 z = -4.2）+ 左右浮空断桥 + 滑翔悬崖
   * -------------------------------------------------------------------------- */
  const altarGroup = new THREE.Group();
  group.add(altarGroup);

  // 显式接管并关闭室外自动城市湿石板贴片（云巅浮空祭坛四面为万丈云海，严禁在云海上空悬空挂接湿石板贴片）
  const wetGroundDisabledSentinel = new THREE.Group();
  wetGroundDisabledSentinel.name = 'wind_god_altar_disable_city_wet_overlay';
  wetGroundDisabledSentinel.visible = false;
  wetGroundDisabledSentinel.userData = {
    isWetGroundOverlay: true,
    isWetGroundSheenOverlay: true,
    update: null,
  };
  group.add(wetGroundDisabledSentinel);

  const ALTAR_Z = -4.2;

  // 倒锥形浮空巨岩底部与发光风晶簇
  const islandCore = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(9.6, 5.4, 12)), deepCliffMat);
  islandCore.rotation.x = Math.PI;
  islandCore.position.set(0, -3.15, ALTAR_Z);
  altarGroup.add(islandCore);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.25;
    const rad = 4.6 + (i % 3) * 1.45;
    const stal = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(1.0 + (i % 2) * 0.45, 2.7 + (i % 3) * 0.9, 6)),
      deepCliffMat
    );
    stal.rotation.x = Math.PI;
    stal.position.set(Math.cos(ang) * rad, -2.25 - (i % 2) * 0.48, ALTAR_Z + Math.sin(ang) * rad * 0.85);
    altarGroup.add(stal);
  }

  // 多阶同心古希腊神殿三层浮雕石坛基座（Crepidoma：外扩三阶同心圆台 + 环周浮雕齿饰 + 黄铜镶边）
  const crepidomaSpecs = [
    { rTop: 9.85, rBot: 9.35, h: 0.42, y: -0.92, mat: crepidomaStoneMat },
    { rTop: 9.38, rBot: 9.02, h: 0.38, y: -0.52, mat: podiumStoneMat },
    { rTop: 8.95, rBot: 8.75, h: 0.24, y: -0.22, mat: crepidomaStoneMat },
  ];
  crepidomaSpecs.forEach((cs) => {
    const tierMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(cs.rTop, cs.rBot, cs.h, 48)),
      cs.mat
    );
    tierMesh.position.set(0, cs.y, ALTAR_Z);
    tierMesh.receiveShadow = true;
    altarGroup.add(tierMesh);
  });

  // 环周两道黄铜星轨嵌边环箍 + 36 枚神殿浮雕挑檐齿饰（Dentil Corbels）
  const outerBrassTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(9.42, 0.045, 8, 64)), brassOrbMat);
  outerBrassTrim.rotation.x = Math.PI * 0.5;
  outerBrassTrim.position.set(0, -0.34, ALTAR_Z);
  const innerBrassTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(8.46, 0.038, 8, 64)), brassOrbMat);
  innerBrassTrim.rotation.x = Math.PI * 0.5;
  innerBrassTrim.position.set(0, -0.02, ALTAR_Z);
  altarGroup.add(outerBrassTrim, innerBrassTrim);

  const dentilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.28, 0.42));
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const dent = new THREE.Mesh(dentilCorbelGeo, i % 3 === 0 ? whiteStoneMat : weatheredStoneMat);
    dent.position.set(Math.cos(a) * 9.36, -0.56, ALTAR_Z + Math.sin(a) * 9.36);
    dent.rotation.y = -a + Math.PI * 0.5;
    altarGroup.add(dent);
  }

  // 外缘 24 块古白石压顶楔块 + 嵌入青铜卡扣
  const capBlockGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.16, 0.58));
  const capClampGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.18, 0.34));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const bx = Math.cos(a) * 8.92;
    const bz = ALTAR_Z + Math.sin(a) * 8.92;
    const block = new THREE.Mesh(capBlockGeo, bridgeStepStoneMat);
    block.position.set(bx, -0.08, bz);
    block.rotation.y = -a + Math.PI * 0.5;
    block.receiveShadow = true;
    altarGroup.add(block);
    if (i % 2 === 0) {
      const clamp = new THREE.Mesh(capClampGeo, bronzeMat);
      clamp.position.set(Math.cos(a + Math.PI / 24) * 8.92, -0.075, ALTAR_Z + Math.sin(a + Math.PI / 24) * 8.92);
      clamp.rotation.y = -(a + Math.PI / 24) + Math.PI * 0.5;
      altarGroup.add(clamp);
    }
  }

  // 主行走风神星盘圆盘（顶面精确平齐 y = 0.004，挂接深嵌石缝古希腊扇砖法线 + 0.72~0.92 物理粗糙度图）
  const astrolabeFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: astrolabeTex.map,
    normalMap: astrolabeTex.normalMap || pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(1.28, 1.28),
    roughnessMap: astrolabeTex.roughnessMap || pbrMarble?.roughnessMap || fbMarbleRough || null,
    emissiveMap: astrolabeTex.emissiveMap,
    emissive: new THREE.Color(0x4ce8ff),
    emissiveIntensity: 0.48,
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));
  const tier2Side = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(8.35, 8.6, 0.18, 48)),
    podiumStoneMat
  );
  tier2Side.position.set(0, -0.1, ALTAR_Z);
  tier2Side.receiveShadow = true;
  altarGroup.add(tier2Side);

  const astrolabeDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(8.32, 64)),
    astrolabeFloorMat
  );
  astrolabeDisc.rotation.x = -Math.PI * 0.5;
  astrolabeDisc.position.set(0, 0.004, ALTAR_Z);
  astrolabeDisc.receiveShadow = true;
  altarGroup.add(astrolabeDisc);

  // 内圈发光青金镶边细环（远距完全淡隐 opacity = 0，仅靠近试剑碑或试剑激活时浮现）+ 试剑冲击波扩张光环
  const altarInnerHaloMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x6de8ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const altarInnerHalo = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(4.24, 4.38, 64)),
    altarInnerHaloMat
  );
  altarInnerHalo.rotation.x = -Math.PI * 0.5;
  altarInnerHalo.position.set(0, 0.015, ALTAR_Z);
  altarInnerHalo.visible = false;
  altarGroup.add(altarInnerHalo);

  const shockwaveMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x52fff4,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const shockwaveRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.82, 1.0, 64)),
    shockwaveMat
  );
  shockwaveRing.rotation.x = -Math.PI * 0.5;
  shockwaveRing.position.set(0, 0.028, -2.85);
  altarGroup.add(shockwaveRing);

  // 悬空弧形迎风观云主走道（高频古石板拼缝法线 + 干湿粗糙度图，彻底消灭塑料/环氧感！）
  const mainDeck = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(20.8, 0.26, 5.15)),
    deckStoneMat
  );
  mainDeck.position.set(0, -0.145, 0.05);
  mainDeck.receiveShadow = true;
  altarGroup.add(mainDeck);

  // 主走道下方浮空石拱托梁，凸显悬崖凌空结构
  [-7.6, 0, 7.6].forEach((bx) => {
    const underCorbel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.55, 2.2, 6)), deepCliffMat);
    underCorbel.rotation.x = Math.PI;
    underCorbel.position.set(bx, -1.35, 1.15);
    altarGroup.add(underCorbel);
  });

  // 左右两侧「浮空断裂白石阶梯」与出口跃台 + 伴随悬浮碎石块（复用前文声明的 floatingDebris 容器）
  const buildFloatingBridge = (dir) => {
    // dir = -1 左侧通向冰封峡谷，dir = +1 右侧通向安魂之地
    const steps = [
      { x: dir * 11.4, w: 2.3, d: 3.6, yOff: 0.0 },
      { x: dir * 13.6, w: 2.0, d: 3.1, yOff: -0.02 },
      { x: dir * 15.55, w: 2.6, d: 3.5, yOff: 0.0 },
    ];
    steps.forEach((st, idx) => {
      const slab = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(st.w, 0.30, st.d)),
        idx === 2 ? podiumStoneMat : crepidomaStoneMat
      );
      slab.position.set(st.x, -0.19 + st.yOff, 0.35);
      slab.receiveShadow = true;
      // 顶面微挑倒角古白风化石压顶檐
      const copingSlab = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(st.w + 0.12, 0.06, st.d + 0.12)),
        bridgeStepStoneMat
      );
      copingSlab.position.set(st.x, -0.03 + st.yOff, 0.35);
      copingSlab.receiveShadow = true;
      altarGroup.add(slab, copingSlab);

      // 端头下方锥形浮岩托底
      const subRock = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(st.w * 0.58, 1.8 + idx * 0.35, 8)),
        deepCliffMat
      );
      subRock.rotation.x = Math.PI;
      subRock.position.set(st.x, -1.25, 0.35);
      altarGroup.add(subRock);

      // 青金导风石条
      const railTrim = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(st.w * 0.85, 0.05, 0.14)),
        cyanGoldRuneMat
      );
      railTrim.position.set(st.x, 0.015, -st.d * 0.42 + 0.35);
      altarGroup.add(railTrim);
    });

    // 出口跃台后侧古典 12 凹槽石柱（带阿提卡柱础、铜箍与冠板，位于 z < -1.1，绝不挡视线）
    const pColGrp = new THREE.Group();
    pColGrp.position.set(dir * 16.2, 0, -1.15);
    const pBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.16, 0.76)), weatheredStoneMat);
    pBase.position.y = 0.08;
    const pTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.055, 8, 20)), whiteStoneMat);
    pTorus.rotation.x = Math.PI * 0.5;
    pTorus.position.y = 0.20;
    const p1 = new THREE.Mesh(
      createFlutedMarbleShaftGeo(THREE, tracker, {
        rTop: 0.22,
        rBot: 0.26,
        height: 1.76,
        flutes: 12,
        radialPerFlute: 3,
        heightSegs: 6,
        fluteDepth: 0.022,
        seed: dir > 0 ? 507 : 509,
      }),
      whiteStoneMat
    );
    p1.position.y = 0.24;
    p1.castShadow = true;
    const pNeckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.020, 6, 20)), brassOrbMat);
    pNeckRing.rotation.x = Math.PI * 0.5;
    pNeckRing.position.y = 1.98;
    const pAbacus = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.14, 0.62)), whiteStoneMat);
    pAbacus.position.y = 2.09;
    pColGrp.add(pBase, pTorus, p1, pNeckRing, pAbacus);

    const pCap = new THREE.Group();
    pCap.position.set(dir * 16.2, 2.55, -1.15);
    const pCapTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.16, 0.26, 6)), cyanGoldRuneMat);
    pCapTop.position.y = 0.13;
    const pCapBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.0, 0.26, 6)), cyanGoldRuneMat);
    pCapBot.position.y = -0.13;
    pCap.add(pCapTop, pCapBot);
    altarGroup.add(pColGrp, pCap);
    floatingDebris.push({ mesh: pCap, baseY: 2.55, amp: 0.18, spd: 2.1, phase: dir * 1.4, rotSpd: 0.9 });

    // 桥畔风蚀倒角大理石残板（3 块精简残块，彻底淘汰低模十二面体石骰）
    for (let k = 0; k < 3; k++) {
      const rMesh = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.46 + rng() * 0.28, 0.16 + rng() * 0.10, 0.36 + rng() * 0.22)),
        weatheredStoneMat
      );
      const rx = dir * (12.0 + k * 1.85 + (rng() - 0.5) * 0.5);
      const ry = -0.75 + (rng() - 0.5) * 0.9;
      const rz = -1.9 - rng() * 1.8;
      rMesh.position.set(rx, ry, rz);
      rMesh.rotation.set(0.25 + rng() * 0.5, rng() * Math.PI, -0.22 + rng() * 0.44);
      altarGroup.add(rMesh);
      floatingDebris.push({
        mesh: rMesh,
        baseY: ry,
        amp: 0.20 + rng() * 0.14,
        spd: 0.9 + rng() * 0.7,
        phase: rng() * Math.PI * 2,
        rotSpd: 0.16 + rng() * 0.20,
      });
    }
  };
  buildFloatingBridge(-1);
  buildFloatingBridge(1);

  // 前景极低矮外缘碎石压边（仅在最左/最右外侧且高度 <= 0.42m，严守 z > 3.2 零遮挡铁律）
  [-12.4, -7.8, 12.6].forEach((fx, idx) => {
    const lowRim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.6, 0.34, 0.45)),
      weatheredStoneMat
    );
    lowRim.position.set(fx, 0.12, 2.72);
    lowRim.rotation.y = (idx - 1) * 0.18;
    altarGroup.add(lowRim);
  });

  /* --------------------------------------------------------------------------
   * 四、8 根残破苍穹巨柱（严格分布在祭坛后半弧 z < -2.9）+ 浮空断柱 + 轻盈锥形半透明风丝带
   * -------------------------------------------------------------------------- */
  const ribbons = [];
  const ribbonMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFlowDir: { value: 1.0 },
      uWindPower: { value: 1.0 },
      uTrial: { value: 0.0 },
      uColA: { value: new THREE.Color(0xeaf8ff) },
      uColB: { value: new THREE.Color(0x7dd3fc) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowDir;
      uniform float uWindPower;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float dist = uv.x; // 0 在绑扎端，1 在纤细飘尾端
        float wave = sin(dist * 7.2 - uTime * (4.0 + uWindPower * 3.4)) * 0.32
                   + cos(dist * 12.5 - uTime * (6.4 + uWindPower * 4.0)) * 0.12;
        // 统一向左（-X）与暴风雨丝矢量一致顺风飘展，拨动青铜风仪切至逆风时自动转向
        p.x *= -uFlowDir;
        p.y += wave * dist * (0.55 + uWindPower * 0.38) - dist * dist * 0.24;
        p.z += cos(dist * 5.0 - uTime * 3.2) * 0.28 * dist;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColA;
      uniform vec3 uColB;
      uniform float uTrial;
      varying vec2 vUv;
      void main() {
        // 纵向高斯柔边羽化 + 尾端优雅消隐，呈现轻盈通透丝绸质感
        float across = (vUv.y - 0.5) * 2.0;
        float silkMask = exp(-across * across * 3.6);
        float headFade = smoothstep(0.0, 0.06, vUv.x);
        float tailFade = smoothstep(1.0, 0.36, vUv.x);
        float shimmer = 0.5 + 0.5 * sin(vUv.x * 24.0);
        vec3 col = mix(uColB, uColA, silkMask * 0.72 + shimmer * 0.16)
                 + vec3(0.95, 0.88, 0.68) * (1.0 - silkMask) * 0.22
                 + vec3(0.45, 0.92, 1.0) * uTrial * 0.32;
        float alpha = clamp(silkMask * headFade * tailFade * (0.44 + uTrial * 0.22), 0.0, 0.68);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  /* --------------------------------------------------------------------------
   * 四、高耸 16 凹槽希腊/哥特大理石柱列 + 多阶雕花额枋檐口 Architrave + 自然斜断浮空残柱
   * -------------------------------------------------------------------------- */
  const pillarTopPositions = [];
  const pillarAngles = [];
  const pillarCount = 8;
  const INTACT_SHAFT_H = 7.95; // 完整柱柱身高度 -> 柱础 0.96 + 柱身 7.95 + 柱头 1.13 = 10.04m 统一神殿额枋檐口基准线！
  const ENTABLATURE_Y = 0.96 + INTACT_SHAFT_H + 1.12;

  // 完整柱共享 16 凹槽大理石柱身几何
  const intactFlutedShaftGeo = createFlutedMarbleShaftGeo(THREE, tracker, {
    rTop: 0.46,
    rBot: 0.56,
    height: INTACT_SHAFT_H,
    flutes: 16,
    radialPerFlute: 4,
    heightSegs: 14,
    fluteDepth: 0.048,
    entasis: 0.032,
    seed: 101,
  });

  for (let i = 0; i < pillarCount; i++) {
    // 角度覆盖 -166° 到 -14°，以 ALTAR_Z (-4.2) 为圆心沿祭坛后半弧环绕三道石环（与 layers/near.js 严格同坐标！）
    const frac = i / (pillarCount - 1);
    const angle = Math.PI + 0.24 + frac * (Math.PI - 0.48);
    pillarAngles.push(angle);
    const radius = 8.65;
    const px = Math.cos(angle) * radius;
    const pz = ALTAR_Z + Math.sin(angle) * radius; // sin(angle) < 0 => pz < -6.2
    const isBrokenFloat = i === 1 || i === 3 || i === 4 || i === 6;
    const baseHeight = isBrokenFloat ? (4.7 + (i % 2) * 0.95) : INTACT_SHAFT_H;

    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);
    group.add(pGroup);

    // 1. 完整希腊阿提卡 / 哥特多阶大理石柱础
    const colBase = createClassicalColumnBase(THREE, tracker, 0.56, whiteStoneMat, weatheredStoneMat, brassOrbMat);
    pGroup.add(colBase.group);

    // 2. 16 凹槽古典大理石主柱身（破损柱带自然斜断风蚀切面！）
    const tiltDir = i < 4 ? 1 : -1;
    const shaftGeo = isBrokenFloat
      ? createFlutedMarbleShaftGeo(THREE, tracker, {
          rTop: 0.49,
          rBot: 0.56,
          height: baseHeight,
          flutes: 16,
          radialPerFlute: 4,
          heightSegs: 12,
          fluteDepth: 0.048,
          entasis: 0.028,
          obliqueTop: {
            tiltX: tiltDir * 0.42,
            tiltZ: (i % 2 === 0 ? -0.26 : 0.28),
            rough: 1.05,
            centerLift: 0.08,
          },
          seed: 311 + i * 73,
        })
      : intactFlutedShaftGeo;
    const shaft = new THREE.Mesh(shaftGeo, whiteStoneMat);
    shaft.position.y = colBase.topY;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pGroup.add(shaft);

    // 柱身缠绕两道发光青金风纹与黄铜镶箍
    [0.34, 0.72].forEach((hf, hi) => {
      const band = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.55 - hf * 0.05, 0.040, 8, 28)),
        hi === 0 ? brassOrbMat : cyanGoldRuneMat
      );
      band.rotation.x = Math.PI * 0.5;
      band.position.y = colBase.topY + baseHeight * hf;
      pGroup.add(band);
    });

    if (isBrokenFloat) {
      // 3a. 悬浮于半空的自然斜断上截凹槽柱段（上下皆为风蚀斜断切面 + 伴随悬浮石碎屑）
      const floatH = 2.25 + (i % 2) * 0.62;
      const floatBaseY = colBase.topY + baseHeight + 1.42;
      const upperHolder = new THREE.Group();
      upperHolder.position.y = floatBaseY;
      upperHolder.rotation.set((i % 2 === 0 ? 1 : -1) * 0.07, 0, -tiltDir * 0.10);

      const upperShaftGeo = createFlutedMarbleShaftGeo(THREE, tracker, {
        rTop: 0.45,
        rBot: 0.49,
        height: floatH,
        flutes: 16,
        radialPerFlute: 4,
        heightSegs: 8,
        fluteDepth: 0.046,
        entasis: 0.018,
        obliqueBottom: {
          tiltX: tiltDir * 0.44,
          tiltZ: (i % 2 === 0 ? -0.24 : 0.26),
          rough: 1.0,
          centerLift: 0.07,
        },
        obliqueTop: (i === 3 || i === 4)
          ? { tiltX: -tiltDir * 0.36, tiltZ: 0.24, rough: 1.0, centerLift: 0.08 }
          : null,
        seed: 719 + i * 59,
      });
      const upperShaft = new THREE.Mesh(upperShaftGeo, whiteStoneMat);
      upperShaft.castShadow = true;
      upperHolder.add(upperShaft);

      // 侧翼断柱 i=1/6 的悬浮上柱段保留半残雕花柱头，讲述古神殿受风神剑意斩裂之史诗
      if (i === 1 || i === 6) {
        const capRemnant = createCarvedTempleCapital(THREE, tracker, 0.45, whiteStoneMat, weatheredStoneMat, brassOrbMat, cyanGoldRuneMat);
        capRemnant.group.position.y = floatH;
        upperHolder.add(capRemnant.group);
      }

      // 断口缝隙中微光悬浮的六棱冰晶核
      const riftCrystal = new THREE.Group();
      riftCrystal.position.y = -0.52;
      const rcTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.10, 0.19, 6)), cyanGoldRuneMat);
      rcTop.position.y = 0.095;
      const rcBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.0, 0.19, 6)), cyanGoldRuneMat);
      rcBot.position.y = -0.095;
      riftCrystal.add(rcTop, rcBot);
      upperHolder.add(riftCrystal);

      pGroup.add(upperHolder);
      floatingDebris.push({
        mesh: upperHolder,
        baseY: floatBaseY,
        amp: 0.26,
        spd: 1.12 + i * 0.12,
        phase: i * 1.1,
        rotSpd: 0.045,
      });

      pillarTopPositions.push([px, floatBaseY + floatH, pz]);
    } else {
      // 3b. 完整高耸神殿科林斯-哥特雕花柱头（双层 16 瓣毛茛风翼叶饰 + 实体淡金涡卷 + 多阶冠板）
      const cap = createCarvedTempleCapital(THREE, tracker, 0.46, whiteStoneMat, weatheredStoneMat, brassOrbMat, cyanGoldRuneMat);
      cap.group.position.y = colBase.topY + baseHeight;
      pGroup.add(cap.group);
      pillarTopPositions.push([px, colBase.topY + baseHeight + cap.height + 1.55, pz]);
    }

    // 柱顶纤细锥形半透明轻纱风带（外移至柱面 +0.032m 金环锚扣处起飘，严防起点穿入实心大理石柱芯！）
    if (!isBrokenFloat) {
      const ribY = colBase.topY + baseHeight - 0.18;
      const ribColRadius = 0.463;
      const ribAnchorZ = ribColRadius + 0.032; // 0.495m，紧贴柱面外侧小金环锚扣，顺逆风全段零穿柱
      const ribCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(ribColRadius + 0.009, 0.020, 8, 28)), brassOrbMat);
      ribCollar.rotation.x = Math.PI * 0.5;
      ribCollar.position.y = ribY;
      const ribAnchorRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.040, 0.012, 8, 16)), brassOrbMat);
      ribAnchorRing.position.set(0, ribY, ribAnchorZ);
      pGroup.add(ribCollar, ribAnchorRing);

      const ribLen = 3.2 + (i % 2) * 0.6;
      const ribGeo = tracker.geo(new THREE.PlaneGeometry(ribLen, 0.22, 22, 3));
      const rPos = ribGeo.attributes.position;
      for (let vi = 0; vi < rPos.count; vi++) {
        const vx = rPos.getX(vi) + ribLen * 0.5;
        const vy = rPos.getY(vi);
        const u = Math.max(0, Math.min(1, vx / ribLen));
        const taper = 1.0 - Math.pow(u, 0.85) * 0.88;
        rPos.setXYZ(vi, vx, vy * taper, rPos.getZ(vi));
      }
      rPos.needsUpdate = true;
      const ribMesh = new THREE.Mesh(ribGeo, ribbonMat);
      ribMesh.position.set(0, ribY, ribAnchorZ);
      pGroup.add(ribMesh);
      ribbons.push(ribMesh);
    }

    // 柱脚点缀青金风晶簇（相对祭坛圆心 (0, ALTAR_Z) 径向内收落脚于星盘圆盘 y=0.004，并附贴地接触阴影）
    if (i % 2 === 0 && typeof H.createCrystalCluster === 'function') {
      const crysR = radius - 1.25; // 7.40m，严格位于 astrolabeDisc (r=8.32) 内且避开柱础外沿
      const crysX = Math.cos(angle) * crysR;
      const crysZ = ALTAR_Z + Math.sin(angle) * crysR;
      const crys = H.createCrystalCluster(tracker, { scale: 0.62, color: 0x99f6e4, emissive: 0x0d9488 });
      crys.group.position.set(crysX, 0.004, crysZ);
      group.add(crys.group);
      if (typeof H.createContactShadowDecal === 'function') {
        const crysSh = H.createContactShadowDecal(tracker, {
          w: 1.08,
          d: 1.08,
          opacity: 0.38,
          y: 0.012,
          color: 0x10203a,
        });
        crysSh.position.set(crysX, 0.012, crysZ);
        group.add(crysSh);
      }
    }
  }

  // 4. 弧形多阶雕花额枋檐口（Architrave + Triglyph Frieze + Dentil Cornice）
  //    左右双翼神殿柱廊挑檐宏伟合围，正中 3↔4 风暴眼天窗保持开阔，断柱 1/6 上方衔接悬浮折断额枋残段！
  const leftWingArchitraveA = createCurvedArchitraveSpan(THREE, tracker, {
    radius: 8.65,
    centerZ: ALTAR_Z,
    angleStart: pillarAngles[0] - 0.06,
    angleEnd: pillarAngles[0] + (pillarAngles[1] - pillarAngles[0]) * 0.62,
    yBase: ENTABLATURE_Y,
    segs: 3,
    brokenStart: false,
    brokenEnd: true,
    whiteMat: whiteStoneMat,
    weatheredMat: weatheredStoneMat,
    brassMat: brassOrbMat,
    entablatureMat: entablatureStoneMat,
  });
  const leftWingArchitraveB = createCurvedArchitraveSpan(THREE, tracker, {
    radius: 8.65,
    centerZ: ALTAR_Z,
    angleStart: pillarAngles[1] + (pillarAngles[2] - pillarAngles[1]) * 0.44,
    angleEnd: pillarAngles[2] + (pillarAngles[3] - pillarAngles[2]) * 0.36,
    yBase: ENTABLATURE_Y,
    segs: 4,
    brokenStart: true,
    brokenEnd: true,
    whiteMat: whiteStoneMat,
    weatheredMat: weatheredStoneMat,
    brassMat: brassOrbMat,
    entablatureMat: entablatureStoneMat,
  });
  const rightWingArchitraveA = createCurvedArchitraveSpan(THREE, tracker, {
    radius: 8.65,
    centerZ: ALTAR_Z,
    angleStart: pillarAngles[5] - (pillarAngles[5] - pillarAngles[4]) * 0.36,
    angleEnd: pillarAngles[5] + (pillarAngles[6] - pillarAngles[5]) * 0.56,
    yBase: ENTABLATURE_Y,
    segs: 4,
    brokenStart: true,
    brokenEnd: true,
    whiteMat: whiteStoneMat,
    weatheredMat: weatheredStoneMat,
    brassMat: brassOrbMat,
    entablatureMat: entablatureStoneMat,
  });
  const rightWingArchitraveB = createCurvedArchitraveSpan(THREE, tracker, {
    radius: 8.65,
    centerZ: ALTAR_Z,
    angleStart: pillarAngles[6] + (pillarAngles[7] - pillarAngles[6]) * 0.38,
    angleEnd: pillarAngles[7] + 0.06,
    yBase: ENTABLATURE_Y,
    segs: 3,
    brokenStart: true,
    brokenEnd: false,
    whiteMat: whiteStoneMat,
    weatheredMat: weatheredStoneMat,
    brassMat: brassOrbMat,
    entablatureMat: entablatureStoneMat,
  });
  group.add(leftWingArchitraveA, leftWingArchitraveB, rightWingArchitraveA, rightWingArchitraveB);

  // 4 根完整主柱檐口顶端的精雕古典希腊忍冬掌状隅饰（ExtrudeGeometry Anthemion Palmette Scrolls，彻底告别尖刺圆锥！）
  const anthemionShape = new THREE.Shape();
  anthemionShape.moveTo(-0.46, 0.0);
  anthemionShape.bezierCurveTo(-0.48, 0.24, -0.34, 0.34, -0.22, 0.28);
  anthemionShape.bezierCurveTo(-0.34, 0.44, -0.28, 0.66, -0.14, 0.62);
  anthemionShape.bezierCurveTo(-0.14, 0.80, -0.06, 0.96, 0.0, 1.02);
  anthemionShape.bezierCurveTo(0.06, 0.96, 0.14, 0.80, 0.14, 0.62);
  anthemionShape.bezierCurveTo(0.28, 0.66, 0.34, 0.44, 0.22, 0.28);
  anthemionShape.bezierCurveTo(0.34, 0.34, 0.48, 0.24, 0.46, 0.0);
  anthemionShape.closePath();

  const anthemionGeo = tracker.geo(new THREE.ExtrudeGeometry(anthemionShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.026,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  anthemionGeo.translate(0, 0, -0.07);

  const anthemionCoreShape = new THREE.Shape();
  anthemionCoreShape.moveTo(-0.14, 0.06);
  anthemionCoreShape.quadraticCurveTo(-0.12, 0.56, 0.0, 0.78);
  anthemionCoreShape.quadraticCurveTo(0.12, 0.56, 0.14, 0.06);
  anthemionCoreShape.closePath();
  const anthemionCoreGeo = tracker.geo(new THREE.ExtrudeGeometry(anthemionCoreShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 1,
    curveSegments: 8,
  }));
  anthemionCoreGeo.translate(0, 0, -0.09);

  [0, 2, 5, 7].forEach((pi) => {
    const a = pillarAngles[pi];
    const acro = new THREE.Group();
    acro.position.set(Math.cos(a) * 8.65, ENTABLATURE_Y + 1.52, ALTAR_Z + Math.sin(a) * 8.65);
    acro.rotation.y = -a + Math.PI * 0.5;
    const baseBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.18, 0.44)), whiteStoneMat);
    baseBlock.position.y = 0.09;
    const baseGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.04, 0.48)), brassOrbMat);
    baseGold.position.y = 0.19;
    const palmette = new THREE.Mesh(anthemionGeo, whiteStoneMat);
    palmette.position.y = 0.20;
    const palmetteGold = new THREE.Mesh(anthemionCoreGeo, brassOrbMat);
    palmetteGold.position.y = 0.22;
    acro.add(baseBlock, baseGold, palmette, palmetteGold);
    group.add(acro);
  });

  // 破损柱 i=1 与 i=6 缺口上方悬空浮沉的「折断额枋石段」（强化失重浮空奇观！）
  [1, 6].forEach((bi, idx) => {
    const a = pillarAngles[bi];
    const floatArch = createCurvedArchitraveSpan(THREE, tracker, {
      radius: 8.65,
      centerZ: ALTAR_Z,
      angleStart: a - 0.13,
      angleEnd: a + 0.13,
      yBase: 0,
      segs: 2,
      brokenStart: true,
      brokenEnd: true,
      whiteMat: whiteStoneMat,
      weatheredMat: weatheredStoneMat,
      brassMat: brassOrbMat,
      entablatureMat: entablatureStoneMat,
    });
    const floatY = ENTABLATURE_Y + 0.75;
    floatArch.position.y = floatY;
    floatArch.rotation.z = idx === 0 ? 0.035 : -0.035;
    group.add(floatArch);
    floatingDebris.push({
      mesh: floatArch,
      baseY: floatY,
      amp: 0.24,
      spd: 0.85 + idx * 0.15,
      phase: idx * 2.2,
      rotSpd: 0.0,
    });
  });

  // 6 座沿后半弧柱脚点亮的青白冷焰风灯石钵
  const brazierFlames = [];
  const brazierLights = [];
  [-8.6, -5.0, -2.3, 2.3, 5.0, 8.6].forEach((bx, idx) => {
    const bz = -3.4 - Math.abs(bx) * 0.14;
    const bowl = new THREE.Group();
    bowl.position.set(bx, 0, bz);
    group.add(bowl);

    const ped = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.36, 0.78, 8)), weatheredStoneMat);
    ped.position.y = 0.39;
    const basin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.22, 0.28, 8)), bronzeMat);
    basin.position.y = 0.86;
    const flameMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x4ce8ff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }));
    const flame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.20, 0.66, 8)), flameMat);
    flame.position.y = 1.22;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x4ce8ff,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.24;
    halo.scale.set(1.45, 1.45, 1);

    bowl.add(ped, basin, flame, halo);
    brazierFlames.push({ flame, haloMat, phase: idx * 1.17 });

    if (idx === 1 || idx === 4) {
      // 压低火盆补光强度并改用纯净冷月冰蓝（彻底消除照射右侧星盘黄铜顶盖左上角的泛绿死白耀斑！）
      const pt = new THREE.PointLight(0x6daef5, 0.44, 8.8, 2.0);
      pt.position.set(bx, 1.56, bz - 0.18);
      group.add(pt);
      brazierLights.push(pt);
    }
  });

  /* --------------------------------------------------------------------------
   * 五、震撼主视觉焦点：三道精雕倒角大理石拱石「疾风星盘石环」（x:0, y:5.75, z:-4.2，顶部留足清澈苍穹余白）
   *     彻底淘汰绿色波纹风管 Torus 与尖刺乱环，升级为八面倒角石砌星环 + 嵌套晶簇 filigree 核心！
   * -------------------------------------------------------------------------- */
  const runeRingsRoot = new THREE.Group();
  runeRingsRoot.position.set(0, 5.75, -4.2);
  group.add(runeRingsRoot);

  const ringStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ringStripTex.map,
    normalMap: whiteStoneTex.normalMap || pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughnessMap: whiteStoneTex.roughnessMap || pbrMarble?.roughnessMap || fbMarbleRough || null,
    emissiveMap: ringStripTex.emissiveMap,
    emissive: new THREE.Color(0x6cd8ff),
    emissiveIntensity: 0.34,
    roughness: 0.72,
    metalness: 0.08,
  }));

  // 八面建筑倒角石砌星环几何（平直精雕环面 + 45° 建筑斜角，绝非圆管波纹风管！）
  function createArchitecturalRingGeo(radius, radialHalfW, depthHalf, segs = 72) {
    const ch = Math.min(radialHalfW, depthHalf) * 0.34;
    // 8 顶点倒角矩形截面 (dr, dz) + 展开截面周长坐标 v
    const profile = [
      [radialHalfW - ch, depthHalf, 0.00],
      [radialHalfW, depthHalf - ch, 0.10],
      [radialHalfW, -depthHalf + ch, 0.35],
      [radialHalfW - ch, -depthHalf, 0.45],
      [-radialHalfW + ch, -depthHalf, 0.55],
      [-radialHalfW, -depthHalf + ch, 0.65],
      [-radialHalfW, depthHalf - ch, 0.90],
      [-radialHalfW + ch, depthHalf, 1.00],
    ];
    const pCount = profile.length;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      for (let j = 0; j <= pCount; j++) {
        const pt = profile[j % pCount];
        const r = radius + pt[0];
        pos.push(ca * r, sa * r, pt[1]);
        uv.push(u * 4.0, j === pCount ? 1.0 : pt[2]);
      }
    }
    const stride = pCount + 1;
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < pCount; j++) {
        const a = i * stride + j;
        const b = a + stride;
        const c = b + 1;
        const d = a + 1;
        idx.push(a, b, c, a, c, d);
      }
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  const buildRuneRing = (radius, bandW, bandD, keystoneCount, tiltX, tiltZ) => {
    const holder = new THREE.Group();
    holder.rotation.set(tiltX, 0, tiltZ);
    const spinGroup = new THREE.Group();
    holder.add(spinGroup);

    // 精雕倒角大理石拱石星环主体
    const mainRing = new THREE.Mesh(
      createArchitecturalRingGeo(radius, bandW, bandD, 72),
      ringStoneMat
    );
    spinGroup.add(mainRing);

    // 内外双侧纤细香槟金星轨镶边
    [-bandD * 0.96, bandD * 0.96].forEach((tz) => {
      const trim = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(radius, bandW * 0.14, 6, 72)),
        brassOrbMat
      );
      trim.position.z = tz;
      spinGroup.add(trim);
    });

    // 精雕大理石拱心锁石与淡金卡扣（替代尖刺圆锥与裸八面体）
    const claspStoneGeo = tracker.geo(new THREE.BoxGeometry(bandW * 2.38, bandW * 0.92, bandD * 2.26));
    const claspGoldGeo = tracker.geo(new THREE.BoxGeometry(bandW * 2.48, bandW * 0.24, bandD * 2.36));
    for (let i = 0; i < keystoneCount; i++) {
      const a = (i / keystoneCount) * Math.PI * 2;
      const kg = new THREE.Group();
      kg.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      kg.rotation.z = a;
      const stone = new THREE.Mesh(claspStoneGeo, whiteStoneMat);
      const gold = new THREE.Mesh(claspGoldGeo, brassOrbMat);
      kg.add(stone, gold);
      spinGroup.add(kg);
    }

    runeRingsRoot.add(holder);
    return { holder, spinGroup, baseTiltX: tiltX, baseTiltZ: tiltZ };
  };

  const outerRuneRing = buildRuneRing(4.85, 0.22, 0.15, 8, 0.34, 0.16);
  const midRuneRing = buildRuneRing(3.55, 0.18, 0.13, 6, -0.44, -0.22);
  const innerRuneRing = buildRuneRing(2.30, 0.14, 0.11, 4, 0.22, -0.38);

  // 合并精简为单道清雅香槟金天球星轨细环（无尖刺指针、留足顶部天空呼吸感）
  const skyBrassOrbitA = (() => {
    const holder = new THREE.Group();
    holder.rotation.set(0.46, 0, -0.20);
    const spin = new THREE.Group();
    holder.add(spin);
    const r = 5.28;
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, 0.036, 8, 84)), brassOrbMat);
    spin.add(hoop);
    const studGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.08));
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const stud = new THREE.Mesh(studGeo, brassOrbMat);
      stud.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      stud.rotation.z = a + Math.PI * 0.25;
      spin.add(stud);
    }
    runeRingsRoot.add(holder);
    return { holder, spin };
  })();

  // 重建「风暴眼苍穹核心晶簇」：多面嵌套八棱冰晶主尖 + 4 枚斜生侧晶针 + 镂空香槟金花丝托冠 + 柔润菲涅尔内辉（绝非裸八面体！）
  const coreCrystal = new THREE.Group();
  const coreGemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6fbff,
    emissive: new THREE.Color(0x46d8f8),
    emissiveIntensity: 0.72,
    roughness: 0.08,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.92,
    flatShading: true,
  }));
  const coreNeedleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd0f4ff,
    emissive: new THREE.Color(0x6de6ff),
    emissiveIntensity: 0.56,
    roughness: 0.12,
    metalness: 0.18,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.88,
    flatShading: true,
  }));

  // 1. 中央八面多棱双锥主晶尖
  const mainTipTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.34, 0.88, 8)), coreGemMat);
  mainTipTop.position.y = 0.66;
  const mainWaist = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.36, 0.44, 8)), coreGemMat);
  const mainTipBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.0, 0.88, 8)), coreGemMat);
  mainTipBot.position.y = -0.66;
  coreCrystal.add(mainTipTop, mainWaist, mainTipBot);

  // 2. 柔润内层菲涅尔边缘微光晶壳
  const fresnelShellMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uRimCol: { value: new THREE.Color(0x9eeeff) },
      uGoldCol: { value: new THREE.Color(0xf6dc92) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRimCol;
      uniform vec3 uGoldCol;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        float fres = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir))), 2.2);
        vec3 col = mix(uGoldCol, uRimCol, fres);
        gl_FragColor = vec4(col, clamp(fres * 0.62, 0.0, 0.72));
      }
    `,
  }));
  const fresnelShellTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.39, 0.94, 8)), fresnelShellMat);
  fresnelShellTop.position.y = 0.68;
  const fresnelShellBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.39, 0.0, 0.94, 8)), fresnelShellMat);
  fresnelShellBot.position.y = -0.68;
  coreCrystal.add(fresnelShellTop, fresnelShellBot);

  // 3. 4 枚高低错落、斜角簇生的六棱伴生水晶针
  const needleSpecs = [
    { ang: 0.35, r: 0.28, h: 0.72, rad: 0.11, tilt: 0.34, y: 0.14 },
    { ang: 1.92, r: 0.30, h: 0.58, rad: 0.095, tilt: 0.42, y: -0.06 },
    { ang: 3.55, r: 0.29, h: 0.68, rad: 0.105, tilt: 0.36, y: 0.08 },
    { ang: 5.10, r: 0.27, h: 0.54, rad: 0.09, tilt: 0.40, y: -0.10 },
  ];
  needleSpecs.forEach((ns) => {
    const ng = new THREE.Group();
    ng.position.set(Math.cos(ns.ang) * ns.r, ns.y, Math.sin(ns.ang) * ns.r);
    ng.rotation.y = -ns.ang;
    ng.rotation.z = -ns.tilt;
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(ns.rad * 0.85, ns.rad, ns.h * 0.65, 6)), coreNeedleMat);
    const tipA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, ns.rad * 0.85, ns.h * 0.45, 6)), coreNeedleMat);
    tipA.position.y = ns.h * 0.55;
    const tipB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(ns.rad, 0.0, ns.h * 0.35, 6)), coreNeedleMat);
    tipB.position.y = -ns.h * 0.50;
    ng.add(body, tipA, tipB);
    coreCrystal.add(ng);
  });

  // 4. 镂空香槟金花丝托冠（赤道金圈 + 4 道弧形托爪 + 4 枚金珠花冠）
  const crownBelt = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.026, 8, 32)), brassOrbMat);
  crownBelt.rotation.x = Math.PI * 0.5;
  const crownUpper = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.016, 6, 28)), brassOrbMat);
  crownUpper.rotation.x = Math.PI * 0.5;
  crownUpper.position.y = 0.36;
  const crownLower = crownUpper.clone();
  crownLower.position.y = -0.36;
  coreCrystal.add(crownBelt, crownUpper, crownLower);

  const prongCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, -0.58, 0),
    new THREE.Vector3(0.50, -0.22, 0),
    new THREE.Vector3(0.52, 0.22, 0),
    new THREE.Vector3(0.32, 0.58, 0),
  ]);
  const prongGeo = tracker.geo(new THREE.TubeGeometry(prongCurve, 14, 0.018, 6, false));
  const crownBeadGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const prong = new THREE.Mesh(prongGeo, brassOrbMat);
    prong.rotation.y = a;
    const bead = new THREE.Mesh(crownBeadGeo, brassOrbMat);
    bead.position.set(Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52);
    coreCrystal.add(prong, bead);
  }
  runeRingsRoot.add(coreCrystal);

  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7de6ff,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(3.6, 3.6, 1);
  runeRingsRoot.add(coreHalo);

  const ringsLight = new THREE.PointLight(0x7ac4fa, 1.28, 20, 1.9);
  ringsLight.position.set(0, 5.75, -3.5);
  group.add(ringsLight);

  /* --------------------------------------------------------------------------
   * 六、通天青金体积风柱（创意亮点 ① 高潮核心：双层 VolumetricShaft + 螺旋风筒）
   * -------------------------------------------------------------------------- */
  const trialPillarGroup = new THREE.Group();
  trialPillarGroup.position.set(0, 0, -2.85);
  group.add(trialPillarGroup);

  const outerShaft = H.createVolumetricShaft(tracker, {
    topR: 2.8,
    botR: 1.9,
    height: 24,
    color: 0x38f8e8,
    opacity: 0.0,
  });
  outerShaft.mesh.position.y = 12.0;
  trialPillarGroup.add(outerShaft.mesh);

  const innerShaft = H.createVolumetricShaft(tracker, {
    topR: 1.15,
    botR: 0.82,
    height: 24,
    color: 0xe8ffff,
    opacity: 0.0,
  });
  innerShaft.mesh.position.y = 12.0;
  trialPillarGroup.add(innerShaft.mesh);

  // 螺旋疾风风痕光筒 Shader（平时微弱隐约，试剑开启时化作冲天青金气旋柱）
  const vortexColumnMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFlowDir: { value: 1.0 },
      uPower: { value: 0.08 },
      uColorA: { value: new THREE.Color(0x38f8e8) },
      uColorB: { value: new THREE.Color(0xf4e29a) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPower;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec3 p = position;
        float flare = 1.0 + uv.y * 0.45 + sin(uv.y * 10.0 - uTime * 7.0) * 0.06 * uPower;
        p.x *= flare;
        p.z *= flare;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowDir;
      uniform float uPower;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        float ndotv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float edgeFresnel = pow(clamp(ndotv, 0.0, 1.0), 1.45) * smoothstep(0.0, 0.24, ndotv);
        float spiral1 = sin(vUv.x * 25.1327 * uFlowDir + vUv.y * 22.0 - uTime * 9.5);
        float spiral2 = sin(vUv.x * 12.5663 * uFlowDir - vUv.y * 14.0 - uTime * 6.2);
        float streak = smoothstep(0.35, 0.96, spiral1 * 0.65 + spiral2 * 0.35);
        float vFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        vec3 col = mix(uColorA, uColorB, smoothstep(0.65, 0.98, streak));
        float alpha = clamp((0.12 + streak * 0.72) * vFade * edgeFresnel * uPower, 0.0, 0.56);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * (1.00 + uPower * 0.30), alpha);
      }
    `,
  }));
  const vortexColumn = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.35, 1.35, 22, 28, 16, true)),
    vortexColumnMat
  );
  vortexColumn.position.y = 11.0;
  trialPillarGroup.add(vortexColumn);

  /* --------------------------------------------------------------------------
   * 七、6 条立体 3D 锯齿青白闪电弧（定期在雷云壁与残柱/符文环间凌厉劈落）
   * -------------------------------------------------------------------------- */
  const boltPairs = [
    [[-22, 19.5, -18], pillarTopPositions[0] || [-9.2, 8.2, -4.2]],
    [[-12, 20.5, -21], pillarTopPositions[2] || [-4.5, 9.0, -9.8]],
    [[-3.5, 21.0, -18], [-4.2, 8.8, -4.2]],
    [[3.5, 21.0, -18], [4.2, 8.8, -4.2]],
    [[12, 20.5, -21], pillarTopPositions[5] || [4.5, 9.0, -9.8]],
    [[22, 19.5, -18], pillarTopPositions[7] || [9.2, 8.2, -4.2]],
  ];
  const lightningBolts = boltPairs.map(([st, ed], idx) => {
    const b = createLightningBoltMesh(THREE, tracker, st, ed, 7701 + idx * 193, 0.24);
    group.add(b.mesh);
    return {
      mesh: b.mesh,
      mat: b.mat,
      life: 0,
      nextStrike: 1.2 + idx * 0.9 + rng() * 2.5,
    };
  });

  const boltFlashLight = new THREE.PointLight(0xa5f3fc, 0, 42, 1.3);
  boltFlashLight.position.set(0, 12, -8);
  group.add(boltFlashLight);

  /* --------------------------------------------------------------------------
   * 八、四大核心叙事地标装置
   * -------------------------------------------------------------------------- */

  // 装置 ① · 祭坛中央「多阶同心浮雕石坛 + 悬浮黄铜星轨环 + 风蚀裂风符文剑碑」 (x: 0, z: -2.85)
  const swordSteleGroup = new THREE.Group();
  swordSteleGroup.position.set(0, 0, -2.85);
  group.add(swordSteleGroup);

  // 3A 比例精校准：四阶古典雪瓷大理石浮雕圣坛基座（每级精准级高 0.195m，严守 0.18-0.22m 黄金比例，总高仍精确对齐 y = 0.78！）
  const centralPodiumGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(2.86, 0.0),
    new THREE.Vector2(2.82, 0.155),
    new THREE.Vector2(2.86, 0.195),
    new THREE.Vector2(2.40, 0.195),
    new THREE.Vector2(2.36, 0.350),
    new THREE.Vector2(2.40, 0.390),
    new THREE.Vector2(1.94, 0.390),
    new THREE.Vector2(1.90, 0.545),
    new THREE.Vector2(1.94, 0.585),
    new THREE.Vector2(1.48, 0.585),
    new THREE.Vector2(1.44, 0.740),
    new THREE.Vector2(1.48, 0.780),
    new THREE.Vector2(0.01, 0.780),
  ], 56));
  const centralPodium = new THREE.Mesh(centralPodiumGeo, podiumStoneMat);
  centralPodium.receiveShadow = true;
  centralPodium.castShadow = true;
  swordSteleGroup.add(centralPodium);

  // 四层圆台立面雪瓷压顶线脚与分节浮雕砌石凸棱（强化石雕压顶与神圣风翼刻槽质感！）
  [
    { r: 2.85, y: 0.185, h: 0.044, count: 24 },
    { r: 2.39, y: 0.380, h: 0.042, count: 20 },
    { r: 1.93, y: 0.575, h: 0.040, count: 16 },
    { r: 1.47, y: 0.770, h: 0.040, count: 12 },
  ].forEach((tier) => {
    const lipRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(tier.r, tier.h * 0.55, 8, 56)),
      whiteStoneMat
    );
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = tier.y;
    lipRing.receiveShadow = true;
    swordSteleGroup.add(lipRing);

    const riserBlockGeo = tracker.geo(new THREE.BoxGeometry(0.15, 0.155, 0.055));
    for (let k = 0; k < tier.count; k++) {
      const a = (k / tier.count) * Math.PI * 2;
      const rb = new THREE.Mesh(riserBlockGeo, k % 2 === 0 ? whiteStoneMat : weatheredStoneMat);
      rb.position.set(Math.cos(a) * (tier.r - 0.015), tier.y - 0.095, Math.sin(a) * (tier.r - 0.015));
      rb.rotation.y = -a + Math.PI * 0.5;
      swordSteleGroup.add(rb);
    }
  });

  // 三道克制精致的平嵌香槟金线脚环（贴合阶缘压顶凹槽，绝不遮挡裂风双主柱！）
  [
    { r: 2.41, y: 0.356 },
    { r: 1.95, y: 0.551 },
    { r: 1.49, y: 0.746 },
  ].forEach((tr) => {
    const trim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(tr.r, 0.016, 8, 56)), brassOrbMat);
    trim.rotation.x = Math.PI * 0.5;
    trim.position.y = tr.y;
    swordSteleGroup.add(trim);
  });

  // 彻底清理希尔维亚头后的 3 道杂乱缠绕铜丝毛球环！仅在碑座肩部保留 1 道低矮清雅水平圣环（y = 0.96）
  const altarBrassRoot = new THREE.Group();
  altarBrassRoot.position.set(0, 0.96, 0.0);
  swordSteleGroup.add(altarBrassRoot);

  const altarSanctuaryRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.36, 0.022, 8, 56)),
    brassOrbMat
  );
  altarSanctuaryRing.rotation.x = Math.PI * 0.5;
  altarBrassRoot.add(altarSanctuaryRing);

  // 中央双主柱重铸：独立多级倒角石座稳固坐落圆台 y = 0.78 + 45°倒角棱边 + 三面垂直凹槽 + 立体风神羽纹浮雕 + 多级柱顶冠线！
  const steleL = createCarvedTwinPylonHalf(THREE, tracker, {
    side: -1,
    whiteMat: whiteStoneMat,
    weatheredMat: weatheredStoneMat,
    brassMat: brassOrbMat,
    bronzeMat: bronzeMat,
    runeMat: cyanGoldRuneMat,
  });
  steleL.position.set(-0.56, 0.78, 0);

  const steleR = createCarvedTwinPylonHalf(THREE, tracker, {
    side: 1,
    whiteMat: whiteStoneMat,
    weatheredMat: weatheredStoneMat,
    brassMat: brassOrbMat,
    bronzeMat: bronzeMat,
    runeMat: cyanGoldRuneMat,
  });
  steleR.position.set(0.56, 0.78, 0);

  // 中央双柱间柔和菲涅尔衰减能量光柱 + 贴台柔化过渡光晕（彻底告别硬边平涂长条方盒！）
  const swordSlotBeamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 1.0 },
      uBaseCol: { value: new THREE.Color(0x1658eb) },
      uMidCol: { value: new THREE.Color(0x38d9ff) },
      uCoreCol: { value: new THREE.Color(0x9ceeff) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPower;
      uniform vec3 uBaseCol;
      uniform vec3 uMidCol;
      uniform vec3 uCoreCol;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        // 视图空间边缘菲涅尔衰减：柱身轮廓边界柔和羽化归零，零硬边直条！
        float ndotv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float edgeSoft = pow(clamp(ndotv, 0.0, 1.0), 1.95) * smoothstep(0.0, 0.20, ndotv);
        float coreAxis = pow(clamp(ndotv, 0.0, 1.0), 4.0);

        // 上下两端温柔渐隐过渡（底部丝滑融入圆台，顶部自然散逸）
        float botFade = smoothstep(0.0, 0.28, vUv.y);
        float topFade = smoothstep(1.0, 0.68, vUv.y);
        float vMask = botFade * topFade;

        // 细密上涌苍穹能量丝纹
        float ang = vUv.x * 6.2831853;
        float flowA = 0.5 + 0.5 * sin(ang * 3.0 + vUv.y * 9.0 - uTime * 3.2);
        float flowB = 0.5 + 0.5 * cos(ang * 6.0 - vUv.y * 14.0 - uTime * 4.6);
        float wisp = 0.68 + 0.32 * (flowA * 0.62 + flowB * 0.38);

        // 深皇家蓝底端 -> 冰晶青主身 -> 柔青轴心（严格控曝不死白）
        vec3 col = mix(uBaseCol, uMidCol, smoothstep(0.05, 0.52, vUv.y));
        col = mix(col, uCoreCol, coreAxis * 0.42 * smoothstep(0.18, 0.72, vUv.y));
        col *= (0.78 + 0.22 * wisp) * clamp(uPower, 0.65, 1.15);

        float alpha = clamp(edgeSoft * vMask * wisp * 0.66 * uPower, 0.0, 0.68);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const swordSlotGlow = new THREE.Group();
  swordSlotGlow.name = 'central_energy_beam_assembly';
  const swordBeamInner = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.11, 0.17, 2.54, 28, 16, true)),
    swordSlotBeamMat
  );
  swordBeamInner.position.set(0, 2.05, 0.04);
  swordBeamInner.renderOrder = 3;

  const swordBeamOuterMat = swordSlotBeamMat.clone();
  tracker.mat(swordBeamOuterMat);
  swordBeamOuterMat.uniforms = {
    uTime: { value: 0 },
    uPower: { value: 0.48 },
    uBaseCol: { value: new THREE.Color(0x1658eb) },
    uMidCol: { value: new THREE.Color(0x38d9ff) },
    uCoreCol: { value: new THREE.Color(0x6de6ff) },
  };
  const swordBeamOuter = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.22, 0.32, 2.28, 24, 12, true)),
    swordBeamOuterMat
  );
  swordBeamOuter.position.set(0, 1.94, 0.04);
  swordBeamOuter.renderOrder = 3;

  // 底部贴台柔化过渡光晕圆盘（径向高斯柔和羽化，抹平光柱底端与石台交界！）
  const swordSlotBaseGlowMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 1.0 },
      uColIn: { value: new THREE.Color(0x38d9ff) },
      uColOut: { value: new THREE.Color(0x1658eb) },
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
      uniform float uPower;
      uniform vec3 uColIn;
      uniform vec3 uColOut;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float gauss = exp(-r * r * 4.4);
        float edge = 1.0 - smoothstep(0.42, 1.0, r);
        float pulse = 0.88 + 0.12 * sin(uTime * 2.8 - r * 5.0);
        vec3 col = mix(uColOut, uColIn, exp(-r * r * 2.6));
        float alpha = clamp(gauss * edge * pulse * 0.46 * uPower, 0.0, 0.52);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const swordSlotBaseDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.56, 36)),
    swordSlotBaseGlowMat
  );
  swordSlotBaseDisc.rotation.x = -Math.PI * 0.5;
  swordSlotBaseDisc.position.set(0, 0.794, 0.04);
  swordSlotBaseDisc.renderOrder = 3;

  const swordSlotBaseHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x38c8ff,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const swordSlotBaseHalo = new THREE.Sprite(swordSlotBaseHaloMat);
  swordSlotBaseHalo.position.set(0, 1.06, 0.04);
  swordSlotBaseHalo.scale.set(1.18, 0.92, 1);

  swordSlotGlow.add(swordBeamInner, swordBeamOuter, swordSlotBaseDisc, swordSlotBaseHalo);
  swordSteleGroup.add(steleL, steleR, swordSlotGlow);

  // 插于剑槽中的精雕青铜裂风残剑影（倒角菱形宽剑刃 + 血槽风纹 + 展翼黄铜护手 + 车床剑柄）
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, 2.05, 0.08);
  swordSteleGroup.add(swordGroup);

  const bladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8f3f0,
    emissive: new THREE.Color(0x46d4f4),
    emissiveIntensity: 0.48,
    roughness: 0.22,
    metalness: 0.86,
  }));
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -1.12);
  bladeShape.lineTo(0.095, -0.78);
  bladeShape.lineTo(0.082, 0.08);
  bladeShape.lineTo(0.058, 0.16); // 风战细微崩口
  bladeShape.lineTo(0.092, 0.26);
  bladeShape.lineTo(0.105, 0.92);
  bladeShape.lineTo(-0.105, 0.92);
  bladeShape.lineTo(-0.088, 0.12);
  bladeShape.lineTo(-0.095, -0.78);
  bladeShape.closePath();
  const bladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.014,
    bevelSegments: 1,
  }));
  bladeGeo.translate(0, 0, -0.018);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  const bladeFuller = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 1.48, 0.072)), cyanGoldRuneMat);
  bladeFuller.position.y = -0.04;
  const guardWingL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.11, 0.15)), brassOrbMat);
  guardWingL.position.set(-0.26, 0.96, 0);
  guardWingL.rotation.z = 0.28;
  const guardWingR = guardWingL.clone();
  guardWingR.position.x = 0.26;
  guardWingR.rotation.z = -0.28;
  const guardCenter = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.12, 1)), cyanGoldRuneMat);
  guardCenter.position.set(0, 0.94, 0);
  const hilt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.064, 0.58, 12)), darkBronzeMat);
  hilt.position.y = 1.26;
  const pommel = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.105, 1)), cyanGoldRuneMat);
  pommel.position.y = 1.60;
  swordGroup.add(blade, bladeFuller, guardWingL, guardWingR, guardCenter, hilt, pommel);

  // 装置 ② · 左侧「风蚀符文古铭巨石碑」 (x: -6.8, z: -2.85)
  const inscGroup = new THREE.Group();
  inscGroup.position.set(-6.8, 0, -2.85);
  inscGroup.rotation.y = 0.24;
  group.add(inscGroup);

  // 多阶风蚀碑座 + 两侧护碑矮翼
  const inscPlinth1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.26, 1.28)), weatheredStoneMat);
  inscPlinth1.position.y = 0.13;
  const inscPlinth2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.98, 0.24, 1.02)), whiteStoneMat);
  inscPlinth2.position.y = 0.38;
  const inscBrassBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.05, 1.08)), brassOrbMat);
  inscBrassBase.position.y = 0.51;

  // 风蚀斜顶雕刻石碑本体（替代原直棱方盒）
  const inscBodyGeo = createWindErodedMonolithGeo(THREE, tracker, 1.76, 3.45, 0.52, 911, 1);
  const inscBody = new THREE.Mesh(inscBodyGeo, whiteStoneMat);
  inscBody.position.y = 0.48;
  inscBody.castShadow = true;

  // 两侧风蚀斜肩护墩与青铜加固扣
  [-0.96, 0.96].forEach((sx) => {
    const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 1.45, 0.64)), weatheredStoneMat);
    cheek.position.set(sx, 1.15, -0.02);
    cheek.rotation.z = -Math.sign(sx) * 0.12;
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.08, 0.62)), bronzeMat);
    strap.position.set(sx * 0.88, 2.55, 0);
    inscGroup.add(cheek, strap);
  });

  const inscFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex.map,
    normalMap: steleTex.normalMap || pbrStone?.normalMap || fbStoneNorm || null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    emissiveMap: steleTex.emissiveMap,
    emissive: new THREE.Color(0x4ce8ff),
    emissiveIntensity: 0.40,
    roughness: 0.74,
    metalness: 0.04,
  }));
  const inscFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.48, 2.86)), inscFaceMat);
  inscFace.position.set(0, 2.08, 0.32);
  inscGroup.add(inscPlinth1, inscPlinth2, inscBrassBase, inscBody, inscFace);

  // 三道对应三段铭文的浮空流光带（半径 1.38 严格宽于石碑四角最大包络 1.13，零穿角，未解读前透明隐去）
  const inscTierRings = [1.32, 2.16, 3.00].map((ry) => {
    const rm = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x72e6ff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.38, 0.020, 8, 48)), rm);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    inscGroup.add(ring);
    return { ring, mat: rm };
  });

  // 碑顶悬浮的「风神残章六棱晶簇」：随三段铭文解读进度逐级拔升加速并爆发明亮青金光晕
  const inscPrismMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfffff,
    emissive: new THREE.Color(0x52e2ff),
    emissiveIntensity: 0.58,
    roughness: 0.16,
    metalness: 0.24,
  }));
  const inscPrism = new THREE.Group();
  inscPrism.position.y = 4.65;
  const ipTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.18, 0.30, 6)), inscPrismMat);
  ipTop.position.y = 0.21;
  const ipMid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 6)), inscPrismMat);
  const ipBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.0, 0.30, 6)), inscPrismMat);
  ipBot.position.y = -0.21;
  const ipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.016, 6, 20)), brassOrbMat);
  ipRing.rotation.x = Math.PI * 0.5;
  inscPrism.add(ipTop, ipMid, ipBot, ipRing);
  inscGroup.add(inscPrism);

  const inscHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x4ef6ea,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const inscHalo = new THREE.Sprite(inscHaloMat);
  inscHalo.position.y = 4.65;
  inscHalo.scale.set(1.6, 1.6, 1);
  inscGroup.add(inscHalo);

  // 附加 4 座环绕后坛内圈的「风蚀守望符文石碑」（严格在 z = -5.6..-7.8，零侵入步行区与视线！）
  const sentinelSteleSpecs = [
    { x: -5.4, z: -6.4, ry: 0.42, h: 2.65, seed: 1201, slant: 1 },
    { x: -2.8, z: -7.6, ry: 0.18, h: 2.95, seed: 1303, slant: -1 },
    { x: 2.8,  z: -7.6, ry: -0.18, h: 2.95, seed: 1409, slant: 1 },
    { x: 5.4,  z: -6.4, ry: -0.42, h: 2.65, seed: 1511, slant: -1 },
  ];
  sentinelSteleSpecs.forEach((ss, si) => {
    const sg = new THREE.Group();
    sg.position.set(ss.x, 0, ss.z);
    sg.rotation.y = ss.ry;
    const sBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.28, 0.68)), weatheredStoneMat);
    sBase.position.y = 0.14;
    const sBody = new THREE.Mesh(
      createWindErodedMonolithGeo(THREE, tracker, 0.92, ss.h, 0.34, ss.seed, ss.slant),
      si % 2 === 0 ? whiteStoneMat : weatheredStoneMat
    );
    sBody.position.y = 0.26;
    sBody.castShadow = true;
    const sRuneBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, ss.h * 0.68, 0.39)), cyanGoldRuneMat);
    sRuneBar.position.set(0, 0.26 + ss.h * 0.46, 0);
    const sClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.07, 0.42)), bronzeMat);
    sClamp.position.set(0, 0.26 + ss.h * 0.32, 0);
    sg.add(sBase, sBody, sRuneBar, sClamp);
    if (typeof H.createContactShadowDecal === 'function') {
      const sShadow = H.createContactShadowDecal(tracker, {
        w: 1.56,
        d: 1.04,
        opacity: 0.42,
        y: 0.012,
        shape: 'rect',
        color: 0x10203a,
      });
      sg.add(sShadow);
    }
    group.add(sg);
  });

  // 精工机械浑天风仪专属双色金属材质：做旧古董黄铜 (#B8964E) vs 烤蓝深钢 (#232D3F)
  const astroAntiqueBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb8964e,
    roughness: 0.36,
    metalness: 0.82,
    envMapIntensity: 0.56,
  }));
  const astroBluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x232d3f,
    roughness: 0.32,
    metalness: 0.86,
    envMapIntensity: 0.62,
  }));

  // 倒角啮合齿轮程序化几何体构造器（ExtrudeGeometry 真正立体斜倒角齿廓 + 中心轴孔 + 镂空幅条孔）
  function buildBeveledGearGeo({
    teeth = 18,
    pitchRadius = 0.24,
    toothDepth = 0.042,
    thickness = 0.032,
    boreRadius = 0.036,
    spokeCount = 5,
    bevelThickness = 0.0055,
    bevelSize = 0.0045,
  }) {
    const rootR = Math.max(boreRadius + 0.025, pitchRadius - toothDepth * 0.52);
    const tipR = pitchRadius + toothDepth * 0.48;
    const step = (Math.PI * 2) / teeth;
    const shape = new THREE.Shape();
    for (let i = 0; i < teeth; i++) {
      const aC = i * step;
      const pts = [
        [aC - step * 0.28, rootR],
        [aC - step * 0.14, tipR],
        [aC + step * 0.14, tipR],
        [aC + step * 0.28, rootR],
        [aC + step * 0.50, rootR],
      ];
      for (let j = 0; j < pts.length; j++) {
        const px = Math.cos(pts[j][0]) * pts[j][1];
        const py = Math.sin(pts[j][0]) * pts[j][1];
        if (i === 0 && j === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
      }
    }
    shape.closePath();

    // 中央轴孔
    const borePath = new THREE.Path();
    borePath.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
    shape.holes.push(borePath);

    // 精密钟表减重扇形镂空幅窗
    const hubOuterR = Math.max(boreRadius + 0.022, rootR * 0.38);
    const rimInnerR = rootR * 0.78;
    if (spokeCount > 0 && rimInnerR - hubOuterR > 0.024) {
      const sStep = (Math.PI * 2) / spokeCount;
      const padA = Math.min(0.24, sStep * 0.18);
      for (let s = 0; s < spokeCount; s++) {
        const a0 = s * sStep + padA;
        const a1 = (s + 1) * sStep - padA;
        if (a1 - a0 < 0.14) continue;
        const win = new THREE.Path();
        const arcSegs = 6;
        win.moveTo(Math.cos(a1) * rimInnerR, Math.sin(a1) * rimInnerR);
        for (let k = 1; k <= arcSegs; k++) {
          const a = a1 - ((a1 - a0) * k) / arcSegs;
          win.lineTo(Math.cos(a) * rimInnerR, Math.sin(a) * rimInnerR);
        }
        for (let k = 0; k <= arcSegs; k++) {
          const a = a0 + ((a1 - a0) * k) / arcSegs;
          win.lineTo(Math.cos(a) * hubOuterR, Math.sin(a) * hubOuterR);
        }
        win.closePath();
        shape.holes.push(win);
      }
    }

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness,
      bevelSize,
      bevelSegments: 2,
      curveSegments: 16,
    });
    geo.translate(0, 0, -thickness * 0.5);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 双色精密锯齿刻度星环构造器（ExtrudeGeometry 倒角外/内刻度凹槽环）
  function buildNotchedDegreeRingGeo({
    rInner = 0.88,
    rOuter = 0.96,
    depth = 0.048,
    notches = 36,
    notchDepth = 0.018,
    cardinalEvery = 3,
    cardinalDepth = 0.030,
    innerNotches = 0,
    innerNotchDepth = 0.014,
    bevelThickness = 0.007,
    bevelSize = 0.006,
  }) {
    const shape = new THREE.Shape();
    if (notches > 0) {
      const step = (Math.PI * 2) / notches;
      for (let i = 0; i < notches; i++) {
        const aMid = i * step;
        const nD = (cardinalEvery > 0 && i % cardinalEvery === 0) ? cardinalDepth : notchDepth;
        const rNotch = Math.max(rInner + 0.018, rOuter - nD);
        const pts = [
          [aMid - step * 0.16, rOuter],
          [aMid - step * 0.07, rNotch],
          [aMid + step * 0.07, rNotch],
          [aMid + step * 0.16, rOuter],
          [aMid + step * 0.50, rOuter],
        ];
        for (let j = 0; j < pts.length; j++) {
          const px = Math.cos(pts[j][0]) * pts[j][1];
          const py = Math.sin(pts[j][0]) * pts[j][1];
          if (i === 0 && j === 0) shape.moveTo(px, py);
          else shape.lineTo(px, py);
        }
      }
      shape.closePath();
    } else {
      shape.absarc(0, 0, rOuter, 0, Math.PI * 2, false);
    }

    const hole = new THREE.Path();
    if (innerNotches > 0) {
      const iStep = (Math.PI * 2) / innerNotches;
      const rInNotch = Math.min(rOuter - 0.018, rInner + innerNotchDepth);
      for (let i = innerNotches - 1; i >= 0; i--) {
        const aMid = i * iStep;
        const pts = [
          [aMid + iStep * 0.50, rInner],
          [aMid + iStep * 0.16, rInner],
          [aMid + iStep * 0.07, rInNotch],
          [aMid - iStep * 0.07, rInNotch],
          [aMid - iStep * 0.16, rInner],
        ];
        for (let j = 0; j < pts.length; j++) {
          const px = Math.cos(pts[j][0]) * pts[j][1];
          const py = Math.sin(pts[j][0]) * pts[j][1];
          if (i === innerNotches - 1 && j === 0) hole.moveTo(px, py);
          else hole.lineTo(px, py);
        }
      }
      hole.closePath();
    } else {
      hole.absarc(0, 0, rInner, 0, Math.PI * 2, true);
    }
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness,
      bevelSize,
      bevelSegments: 2,
      curveSegments: 48,
    });
    geo.translate(0, 0, -depth * 0.5);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 装置 ③ · 中右区「古青铜星风浑天风仪」 (x: 5.4, z: -2.85) — 精工倒角啮合齿轮组 + 古董黄铜(#B8964E)/烤蓝深钢(#232D3F)双色刻齿星环
  const astroGroup = new THREE.Group();
  astroGroup.name = 'wind_astrolabe_assembly';
  astroGroup.position.set(5.4, 0, -2.85);
  astroGroup.rotation.y = -0.22;
  group.add(astroGroup);

  const astroPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 1.04, 0.28, 48)), weatheredStoneMat);
  astroPlinth.position.y = 0.14;
  astroPlinth.receiveShadow = true;
  astroPlinth.castShadow = true;
  const astroPedGeo = createFlutedMarbleShaftGeo(THREE, tracker, {
    rTop: 0.56,
    rBot: 0.68,
    height: 0.88,
    flutes: 12,
    radialPerFlute: 3,
    heightSegs: 6,
    fluteDepth: 0.032,
    seed: 809,
  });
  const astroPed = new THREE.Mesh(astroPedGeo, podiumStoneMat);
  astroPed.position.y = 0.26;
  astroPed.castShadow = true;
  astroPed.receiveShadow = true;

  // 64 段高精度星盘黄铜基座顶盖圆盘（拉丝做旧香槟金刻度环 + 风纹浮雕，roughness 0.58 / metalness 0.52 / envMapIntensity 0.36，零泛绿死白耀斑！）
  const astroCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.76, 0.70, 0.18, 64)),
    astroCapBrassMat
  );
  astroCollar.name = 'astrolabe_brass_cap_disc';
  astroCollar.position.y = 1.18;
  astroCollar.castShadow = true;
  astroCollar.receiveShadow = true;

  // 顶盖外缘 64 段古董黄铜 45° 斜倒角滚边 + 烤蓝钢下沿收口圆环 + 12 枚均布外缘微铆钉
  const astroCapBevelGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.700, 1.090),
    new THREE.Vector2(0.742, 1.115),
    new THREE.Vector2(0.782, 1.225),
    new THREE.Vector2(0.782, 1.258),
    new THREE.Vector2(0.752, 1.284),
    new THREE.Vector2(0.718, 1.284),
    new THREE.Vector2(0.712, 1.270),
  ], 64));
  const astroCapBevel = new THREE.Mesh(astroCapBevelGeo, astroAntiqueBrassMat);
  astroCapBevel.name = 'astrolabe_cap_chamfer_bezel';
  astroCapBevel.castShadow = true;
  astroCapBevel.receiveShadow = true;

  const astroCapLowerLip = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.716, 0.018, 10, 64)),
    astroBluedSteelMat
  );
  astroCapLowerLip.rotation.x = Math.PI * 0.5;
  astroCapLowerLip.position.y = 1.102;

  const capEdgeRivetGeo = tracker.geo(new THREE.SphereGeometry(0.014, 8, 6));
  for (let rIdx = 0; rIdx < 12; rIdx++) {
    const a = (rIdx / 12) * Math.PI * 2;
    const rv = new THREE.Mesh(capEdgeRivetGeo, rIdx % 2 === 0 ? astroAntiqueBrassMat : astroBluedSteelMat);
    rv.position.set(Math.cos(a) * 0.734, 1.284, Math.sin(a) * 0.734);
    rv.scale.set(1.0, 0.62, 1.0);
    astroGroup.add(rv);
  }

  // 中央烤蓝深钢主立柱 + 双阶古董黄铜/烤蓝钢法兰铆座承托（稳固抱接顶盖中心，告别光杆直插！）
  const astroStand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.148, 1.32, 28)), astroBluedSteelMat);
  astroStand.position.y = 1.92;
  astroStand.castShadow = true;

  const standFlangeLow = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.245, 0.285, 0.044, 48)),
    astroAntiqueBrassMat
  );
  standFlangeLow.position.y = 1.292;
  const standFlangeHigh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.175, 0.205, 0.056, 36)),
    astroBluedSteelMat
  );
  standFlangeHigh.position.y = 1.338;
  const standFlangeRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.258, 0.015, 8, 48)),
    astroAntiqueBrassMat
  );
  standFlangeRing.rotation.x = Math.PI * 0.5;
  standFlangeRing.position.y = 1.312;
  for (let rIdx = 0; rIdx < 8; rIdx++) {
    const a = (rIdx / 8) * Math.PI * 2;
    const bolt = new THREE.Mesh(capEdgeRivetGeo, astroAntiqueBrassMat);
    bolt.position.set(Math.cos(a) * 0.232, 1.316, Math.sin(a) * 0.232);
    bolt.scale.set(1.05, 0.65, 1.05);
    astroGroup.add(bolt);
  }

  // 精密基座水平啮合齿轮传动盘（y = 1.340，模数 m = 0.025：中央 24 齿古董黄铜主轮 + 左 12 齿烤蓝钢轮 + 右 16 齿黄铜惰轮 + 后 12 齿烤蓝钢风标轮，齿谷严格精准啮合！）
  const astroBaseGearDeck = new THREE.Group();
  astroBaseGearDeck.name = 'astrolabe_base_gear_train';
  astroBaseGearDeck.position.set(0, 1.342, 0);
  astroGroup.add(astroBaseGearDeck);

  const gearBaseMainGeo = buildBeveledGearGeo({
    teeth: 24, pitchRadius: 0.300, toothDepth: 0.042, thickness: 0.030, boreRadius: 0.142, spokeCount: 6, bevelThickness: 0.0055, bevelSize: 0.0045,
  });
  const gearBasePinionGeo = buildBeveledGearGeo({
    teeth: 12, pitchRadius: 0.150, toothDepth: 0.042, thickness: 0.028, boreRadius: 0.028, spokeCount: 4, bevelThickness: 0.005, bevelSize: 0.004,
  });
  const gearBaseIdlerGeo = buildBeveledGearGeo({
    teeth: 16, pitchRadius: 0.200, toothDepth: 0.042, thickness: 0.028, boreRadius: 0.032, spokeCount: 5, bevelThickness: 0.005, bevelSize: 0.004,
  });

  const gearBaseMain = new THREE.Mesh(gearBaseMainGeo, astroAntiqueBrassMat);
  gearBaseMain.name = 'astrolabe_gear_base_main_24t';
  gearBaseMain.rotation.x = -Math.PI * 0.5;
  gearBaseMain.castShadow = true;
  gearBaseMain.receiveShadow = true;

  const gearBasePinionL = new THREE.Mesh(gearBasePinionGeo, astroBluedSteelMat);
  gearBasePinionL.name = 'astrolabe_gear_base_pinion_l_12t';
  gearBasePinionL.rotation.x = -Math.PI * 0.5;
  gearBasePinionL.rotation.z = Math.PI / 12;
  gearBasePinionL.position.set(-0.450, 0, 0);
  gearBasePinionL.castShadow = true;

  const gearBaseIdlerR = new THREE.Mesh(gearBaseIdlerGeo, astroAntiqueBrassMat);
  gearBaseIdlerR.name = 'astrolabe_gear_base_idler_r_16t';
  gearBaseIdlerR.rotation.x = -Math.PI * 0.5;
  gearBaseIdlerR.rotation.z = Math.PI / 16;
  gearBaseIdlerR.position.set(0.500, 0, 0);
  gearBaseIdlerR.castShadow = true;

  const gearBaseRear = new THREE.Mesh(gearBasePinionGeo, astroBluedSteelMat);
  gearBaseRear.name = 'astrolabe_gear_base_rear_12t';
  gearBaseRear.rotation.x = -Math.PI * 0.5;
  gearBaseRear.rotation.z = Math.PI / 12;
  gearBaseRear.position.set(0, 0, -0.450);
  gearBaseRear.castShadow = true;

  // 齿轮轴柱 + 古董黄铜宝石轴承盖帽 + 烤蓝钢桥板夹板
  const pinionAxleGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.032, 0.115, 16));
  const axleCapGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.048, 0.022, 20));
  [[-0.450, 0], [0.500, 0], [0, -0.450]].forEach(([ax, az]) => {
    const post = new THREE.Mesh(pinionAxleGeo, astroBluedSteelMat);
    post.position.set(ax, -0.020, az);
    const cap = new THREE.Mesh(axleCapGeo, astroAntiqueBrassMat);
    cap.position.set(ax, 0.032, az);
    astroBaseGearDeck.add(post, cap);
  });
  const gearBridgePlate = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.98, 0.016, 0.056)),
    astroBluedSteelMat
  );
  gearBridgePlate.position.set(0.025, 0.048, -0.085);
  astroBaseGearDeck.add(gearBaseMain, gearBasePinionL, gearBaseIdlerR, gearBaseRear, gearBridgePlate);

  // 上部赤道面垂直啮合齿轮传动组（y = 2.09..2.26, z = +0.135 正向面向镜头，模数 m = 0.022：中央 18 齿黄铜主冠轮 + 左右对称 12 齿烤蓝钢/黄铜啮合小轮！）
  const astroCrownGearGroup = new THREE.Group();
  astroCrownGearGroup.name = 'astrolabe_crown_gear_train';
  astroCrownGearGroup.position.set(0, 2.26, 0.135);
  astroGroup.add(astroCrownGearGroup);

  const gearCrownMainGeo = buildBeveledGearGeo({
    teeth: 18, pitchRadius: 0.198, toothDepth: 0.038, thickness: 0.028, boreRadius: 0.042, spokeCount: 5, bevelThickness: 0.005, bevelSize: 0.004,
  });
  const gearCrownPinionGeo = buildBeveledGearGeo({
    teeth: 12, pitchRadius: 0.132, toothDepth: 0.038, thickness: 0.026, boreRadius: 0.026, spokeCount: 4, bevelThickness: 0.0045, bevelSize: 0.0038,
  });

  const gearCrownMain = new THREE.Mesh(gearCrownMainGeo, astroAntiqueBrassMat);
  gearCrownMain.name = 'astrolabe_gear_crown_main_18t';
  gearCrownMain.castShadow = true;

  const crownMeshDist = 0.198 + 0.132; // 0.330m 精确节圆中心距
  const crownOffX = crownMeshDist * Math.cos(Math.PI / 6);
  const crownOffY = -crownMeshDist * Math.sin(Math.PI / 6);

  const gearCrownPinionL = new THREE.Mesh(gearCrownPinionGeo, astroBluedSteelMat);
  gearCrownPinionL.name = 'astrolabe_gear_crown_pinion_l_12t';
  gearCrownPinionL.position.set(-crownOffX, crownOffY, 0);
  gearCrownPinionL.castShadow = true;

  const gearCrownPinionR = new THREE.Mesh(gearCrownPinionGeo, astroAntiqueBrassMat);
  gearCrownPinionR.name = 'astrolabe_gear_crown_pinion_r_12t';
  gearCrownPinionR.position.set(crownOffX, crownOffY, 0);
  gearCrownPinionR.castShadow = true;

  // 烤蓝钢双臂钟表轮系支架 + 黄铜中轴枢帽（稳固连回主立柱）
  const crownYokeBar = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(crownOffX * 2 + 0.08, 0.036, 0.030)),
    astroBluedSteelMat
  );
  crownYokeBar.position.set(0, crownOffY, -0.042);
  const crownStemMount = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.034, 0.042, 0.16, 16)),
    astroBluedSteelMat
  );
  crownStemMount.rotation.x = Math.PI * 0.5;
  crownStemMount.position.set(0, 0, -0.068);
  const crownHubCap = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.038, 20)),
    astroBluedSteelMat
  );
  crownHubCap.rotation.x = Math.PI * 0.5;
  crownHubCap.position.set(0, 0, 0.012);
  const crownPinionHubGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.065, 16));
  crownPinionHubGeo.rotateX(Math.PI * 0.5);
  [-crownOffX, crownOffX].forEach((px, pIdx) => {
    const pHub = new THREE.Mesh(crownPinionHubGeo, pIdx === 0 ? astroAntiqueBrassMat : astroBluedSteelMat);
    pHub.position.set(px, crownOffY, -0.012);
    astroCrownGearGroup.add(pHub);
  });
  astroCrownGearGroup.add(gearCrownMain, gearCrownPinionL, gearCrownPinionR, crownYokeBar, crownStemMount, crownHubCap);

  // 古典浑天仪双弧黄铜托臂 + 水平固定双色地平刻度环（机械托举旋转星环组，告别孤立悬空圆圈）
  const cradleArcGeo = tracker.geo(new THREE.TorusGeometry(1.32, 0.026, 10, 48, Math.PI));
  const cradleArc = new THREE.Mesh(cradleArcGeo, astroAntiqueBrassMat);
  cradleArc.rotation.z = Math.PI;
  cradleArc.position.set(0, 2.65, 0);
  cradleArc.castShadow = true;

  const horizonOuterGeo = buildNotchedDegreeRingGeo({
    rInner: 1.295, rOuter: 1.355, depth: 0.036, notches: 48, notchDepth: 0.014, cardinalEvery: 4, cardinalDepth: 0.024, bevelThickness: 0.005, bevelSize: 0.005,
  });
  const horizonOuterRing = new THREE.Mesh(horizonOuterGeo, astroBluedSteelMat);
  horizonOuterRing.name = 'astrolabe_horizon_blued_steel_ring';
  horizonOuterRing.rotation.x = Math.PI * 0.5;
  horizonOuterRing.position.set(0, 2.65, 0);
  const horizonInnerRail = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.292, 0.015, 10, 64)),
    astroAntiqueBrassMat
  );
  horizonInnerRail.rotation.x = Math.PI * 0.5;
  horizonInnerRail.position.set(0, 2.65, 0);

  astroGroup.add(
    astroPlinth,
    astroPed,
    astroCollar,
    astroCapBevel,
    astroCapLowerLip,
    astroStand,
    standFlangeLow,
    standFlangeHigh,
    standFlangeRing,
    cradleArc,
    horizonOuterRing,
    horizonInnerRail
  );

  const astroRingsCenter = new THREE.Group();
  astroRingsCenter.position.y = 2.65;
  astroGroup.add(astroRingsCenter);

  // 1) 外环子午仪：古董黄铜 (#B8964E) 36 齿精密刻度主环 + 内嵌烤蓝深钢 (#232D3F) 24 齿游标副环 + 12 枚方位精雕指针扣
  const astroRing1 = new THREE.Group();
  astroRing1.name = 'astrolabe_outer_dual_tone_degree_ring';
  const astroRing1Brass = new THREE.Mesh(
    buildNotchedDegreeRingGeo({
      rInner: 1.155, rOuter: 1.245, depth: 0.056, notches: 36, notchDepth: 0.018, cardinalEvery: 3, cardinalDepth: 0.032, bevelThickness: 0.008, bevelSize: 0.007,
    }),
    astroAntiqueBrassMat
  );
  astroRing1Brass.castShadow = true;
  const astroRing1Steel = new THREE.Mesh(
    buildNotchedDegreeRingGeo({
      rInner: 1.108, rOuter: 1.158, depth: 0.068, notches: 0, innerNotches: 24, innerNotchDepth: 0.016, bevelThickness: 0.006, bevelSize: 0.005,
    }),
    astroBluedSteelMat
  );
  astroRing1.add(astroRing1Brass, astroRing1Steel);
  const aTickGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.145, 0.086));
  const ringRivetGeo = tracker.geo(new THREE.SphereGeometry(0.012, 8, 6));
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const isCardinal = k % 3 === 0;
    const tk = new THREE.Mesh(aTickGeo, isCardinal ? cyanGoldRuneMat : astroAntiqueBrassMat);
    tk.position.set(Math.cos(a) * 1.238, Math.sin(a) * 1.238, 0);
    tk.rotation.z = a - Math.PI * 0.5;
    astroRing1.add(tk);

    // 铜钢交界处正反双面微型黄铜铆钉
    const rAng = a + Math.PI / 12;
    [-0.036, 0.036].forEach((rz) => {
      const rv = new THREE.Mesh(ringRivetGeo, astroAntiqueBrassMat);
      rv.position.set(Math.cos(rAng) * 1.156, Math.sin(rAng) * 1.156, rz);
      astroRing1.add(rv);
    });
  }

  // 2) 中环黄道仪：烤蓝深钢 (#232D3F) 36 齿精密刻度主环 + 内嵌古董黄铜 (#B8964E) 12 齿内游标环 + 8 枚黄铜紧固卡扣
  const astroRing2 = new THREE.Group();
  astroRing2.name = 'astrolabe_mid_dual_tone_degree_ring';
  const astroRing2Steel = new THREE.Mesh(
    buildNotchedDegreeRingGeo({
      rInner: 0.880, rOuter: 0.962, depth: 0.048, notches: 36, notchDepth: 0.017, cardinalEvery: 3, cardinalDepth: 0.028, bevelThickness: 0.007, bevelSize: 0.006,
    }),
    astroBluedSteelMat
  );
  astroRing2Steel.castShadow = true;
  const astroRing2Brass = new THREE.Mesh(
    buildNotchedDegreeRingGeo({
      rInner: 0.840, rOuter: 0.884, depth: 0.058, notches: 0, innerNotches: 12, innerNotchDepth: 0.015, bevelThickness: 0.005, bevelSize: 0.005,
    }),
    astroAntiqueBrassMat
  );
  astroRing2.add(astroRing2Steel, astroRing2Brass);
  const midClaspGeo = tracker.geo(new THREE.BoxGeometry(0.034, 0.110, 0.072));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const clasp = new THREE.Mesh(midClaspGeo, k % 2 === 0 ? astroAntiqueBrassMat : astroBluedSteelMat);
    clasp.position.set(Math.cos(a) * 0.902, Math.sin(a) * 0.902, 0);
    clasp.rotation.z = a - Math.PI * 0.5;
    astroRing2.add(clasp);
  }

  // 3) 内环风脉赤道仪：古董黄铜 (#B8964E) 24 齿刻度环 + 内嵌青金风纹导轨 + 4 枚烤蓝深钢万向耳轴
  const astroRing3 = new THREE.Group();
  astroRing3.name = 'astrolabe_inner_dual_tone_degree_ring';
  const astroRing3Brass = new THREE.Mesh(
    buildNotchedDegreeRingGeo({
      rInner: 0.618, rOuter: 0.678, depth: 0.040, notches: 24, notchDepth: 0.015, cardinalEvery: 6, cardinalDepth: 0.024, bevelThickness: 0.006, bevelSize: 0.005,
    }),
    astroAntiqueBrassMat
  );
  const astroRing3RuneHoop = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.612, 0.014, 10, 48)),
    cyanGoldRuneMat
  );
  astroRing3.add(astroRing3Brass, astroRing3RuneHoop);
  const trunnionGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.10, 12));
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const tr = new THREE.Mesh(trunnionGeo, astroBluedSteelMat);
    tr.position.set(Math.cos(a) * 0.678, Math.sin(a) * 0.678, 0);
    tr.rotation.z = a - Math.PI * 0.5;
    astroRing3.add(tr);
  }
  astroRingsCenter.add(astroRing1, astroRing2, astroRing3);

  // 中央苍穹尖羽风向指针（双色烤蓝钢中轴 + 古董黄铜箭杆 + 冰青锋尖 + 双色尾羽）
  const vaneGroup = new THREE.Group();
  const vaneHub = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.088, 16, 12)), astroBluedSteelMat);
  const vaneHubRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.014, 8, 24)), astroAntiqueBrassMat);
  const vaneShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 2.25, 12)), astroAntiqueBrassMat);
  vaneShaft.rotation.z = Math.PI * 0.5;
  const vaneTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.135, 0.44, 4)), cyanGoldRuneMat);
  vaneTip.rotation.z = -Math.PI * 0.5;
  vaneTip.position.x = 1.18;
  const vaneTail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.28, 0.036)), astroBluedSteelMat);
  vaneTail.position.x = -1.04;
  const vaneTailTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, 0.055, 0.048)), astroAntiqueBrassMat);
  vaneTailTrim.position.x = -1.04;
  vaneGroup.add(vaneHub, vaneHubRing, vaneShaft, vaneTip, vaneTail, vaneTailTrim);
  astroRingsCenter.add(vaneGroup);

  // 可拨动青铜斜撑锁位拨杆落点：补齐完整圆形铜铆座/基座法兰承托 + 双耳枢轴抱箍与 6 枚铆钉（告别裸杆直捅光秃圆盘！）
  const leverFlangeGroup = new THREE.Group();
  leverFlangeGroup.name = 'astrolabe_lever_rivet_flange';
  leverFlangeGroup.position.set(0, 1.27, 0.54);
  const leverBasePlate = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.152, 0.172, 0.036, 48)),
    astroTrimBrassMat
  );
  leverBasePlate.position.y = 0.014;
  leverBasePlate.castShadow = true;
  leverBasePlate.receiveShadow = true;
  const leverSocketBoss = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.102, 0.124, 0.052, 36)),
    darkBronzeMat
  );
  leverSocketBoss.position.y = 0.048;
  const leverSocketCollar = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.114, 0.013, 8, 32)),
    astroTrimBrassMat
  );
  leverSocketCollar.rotation.x = Math.PI * 0.5;
  leverSocketCollar.position.y = 0.036;
  // 双侧枢轴耳板与铜销轴（稳固夹持斜撑铜杆根部）
  const lugGeo = tracker.geo(new THREE.BoxGeometry(0.028, 0.088, 0.078));
  [-0.052, 0.052].forEach((lx) => {
    const lug = new THREE.Mesh(lugGeo, astroTrimBrassMat);
    lug.position.set(lx, 0.086, 0);
    leverFlangeGroup.add(lug);
  });
  const pivotAxle = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.145, 16)),
    darkBronzeMat
  );
  pivotAxle.rotation.z = Math.PI * 0.5;
  pivotAxle.position.y = 0.098;
  for (let rIdx = 0; rIdx < 6; rIdx++) {
    const a = (rIdx / 6) * Math.PI * 2 + Math.PI / 6;
    const fRivet = new THREE.Mesh(capEdgeRivetGeo, astroTrimBrassMat);
    fRivet.position.set(Math.cos(a) * 0.136, 0.034, Math.sin(a) * 0.136);
    fRivet.scale.set(0.95, 0.65, 0.95);
    leverFlangeGroup.add(fRivet);
  }
  leverFlangeGroup.add(leverBasePlate, leverSocketBoss, leverSocketCollar, pivotAxle);
  astroGroup.add(leverFlangeGroup);

  // 可拨动的青铜锁位斜撑铜杆（精工车床根球 + 护环，枢轴精确咬合铆座耳板）
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, 1.368, 0.54);
  const leverRootBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 16, 12)), darkBronzeMat);
  const leverRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.040, 0.66, 16)), astroTrimBrassMat);
  leverRod.position.y = 0.33;
  leverRod.castShadow = true;
  const leverMidRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.011, 8, 20)), astroTrimBrassMat);
  leverMidRing.rotation.x = Math.PI * 0.5;
  leverMidRing.position.y = 0.44;
  const leverKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.076, 14, 14)), cyanGoldRuneMat);
  leverKnob.position.y = 0.67;
  const leverKnobRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.012, 8, 24)), astroTrimBrassMat);
  leverKnobRing.rotation.x = Math.PI * 0.5;
  leverKnobRing.position.y = 0.67;
  leverPivot.add(leverRootBall, leverRod, leverMidRing, leverKnob, leverKnobRing);
  astroGroup.add(leverPivot);

  // 装置 ④ · 右前悬崖「云海御风滑翔断台」+ 创意亮点 ② 双层风翼虚影与托举风环 (x: 9.8, z: 1.0)
  const glideDeckGroup = new THREE.Group();
  glideDeckGroup.position.set(9.8, 0, 1.0);
  group.add(glideDeckGroup);

  // 向外探出云海的羽翼尖角古石台（顶面严格平齐 y = 0，高频古石板拼缝材质）
  const deckBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.36, 2.8)), deckStoneMat);
  deckBody.position.set(0, -0.18, 0.35);
  deckBody.receiveShadow = true;

  // 平齐 y = 0 的三角形倒角石板前探甲板（ExtrudeGeometry，替代旧锥台尖柱）
  const prowShape = new THREE.Shape();
  prowShape.moveTo(-1.55, 1.76);
  prowShape.lineTo(1.55, 1.76);
  prowShape.lineTo(0.14, 3.24);
  prowShape.lineTo(-0.14, 3.24);
  prowShape.closePath();
  const prowGeo = tracker.geo(new THREE.ExtrudeGeometry(prowShape, {
    depth: 0.30,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  }));
  prowGeo.rotateX(Math.PI * 0.5);
  prowGeo.translate(0, -0.03, 0);
  const deckProw = new THREE.Mesh(prowGeo, deckStoneMat);
  deckProw.receiveShadow = true;
  deckProw.castShadow = true;

  const prowSeamTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.14, 0.024, 0.08)), brassOrbMat);
  prowSeamTrim.position.set(0, 0.006, 1.75);

  const deckUnder = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.95, 2.4, 6)), deepCliffMat);
  deckUnder.rotation.x = Math.PI;
  deckUnder.position.set(0, -1.52, 1.15);
  const deckStripeL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.04, 2.2)), cyanGoldRuneMat);
  deckStripeL.position.set(-0.92, 0.02, 0.55);
  const deckStripeR = deckStripeL.clone();
  deckStripeR.position.x = 0.92;
  // 极低矮护角短柱（高 0.52m，绝不遮挡视角）
  [-1.35, 1.35].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.52, 0.28)), weatheredStoneMat);
    post.position.set(px, 0.26, 1.45);
    glideDeckGroup.add(post);
  });
  glideDeckGroup.add(deckBody, deckProw, prowSeamTrim, deckUnder, deckStripeL, deckStripeR);

  // 滑翔双层青翠风翼虚影（左右各由主翼 + 内羽组成，激活后绚丽绽放舒展！）
  const windWingsGroup = new THREE.Group();
  windWingsGroup.position.set(0, 1.45, -0.15);
  glideDeckGroup.add(windWingsGroup);

  const wingOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: featherTex,
    color: 0x3ef8c8,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const wingInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: featherTex,
    color: 0xdfffff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  const buildWingSide = (side) => {
    const pivot = new THREE.Group();
    const specs = [
      { w: 0.72, h: 2.85, rz: -side * 1.12, y: 0.62, x: side * 1.35, mat: wingOuterMat },
      { w: 0.62, h: 2.35, rz: -side * 1.34, y: 0.12, x: side * 1.18, mat: wingOuterMat },
      { w: 0.52, h: 1.85, rz: -side * 1.56, y: -0.34, x: side * 0.92, mat: wingInnerMat },
      { w: 0.48, h: 2.05, rz: -side * 0.96, y: 0.42, x: side * 0.98, mat: wingInnerMat },
    ];
    specs.forEach((sp) => {
      const f = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), sp.mat);
      f.position.set(sp.x, sp.y, -0.08);
      f.rotation.z = sp.rz;
      pivot.add(f);
    });
    windWingsGroup.add(pivot);
    return pivot;
  };
  const leftWingPivot = buildWingSide(-1);
  const rightWingPivot = buildWingSide(1);

  // 滑翔台 3 道上升托举风环（未激活时隐藏防多余地面光环，激活滑翔后绽放升腾）
  const updraftRings = [0, 1, 2].map((idx) => {
    const rm = tracker.mat(new THREE.MeshBasicMaterial({
      color: idx === 1 ? 0xdfffff : 0x4ce8ff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.15, 1.48, 36)), rm);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.set(0, 0.15 + idx * 0.85, 0.2);
    ring.visible = false;
    glideDeckGroup.add(ring);
    return { ring, mat: rm, phase: idx / 3 };
  });

  const glideLight = new THREE.PointLight(0x4ef8c8, 0.0, 14, 1.5);
  glideLight.position.set(9.8, 2.2, 1.2);
  group.add(glideLight);

  /* --------------------------------------------------------------------------
   * 九、漫天轻盈 3D 发光青白飞羽粒子（150 片精巧尺寸 0.14×0.34，严禁飞入近镜区 fz <= 2.8！）
   * -------------------------------------------------------------------------- */
  const featherCount = 150;
  const featherGeo = tracker.geo(new THREE.PlaneGeometry(0.14, 0.34));
  // 升级为近相机距离淡出 ShaderMaterial（camDist < 3.0m 平滑渐隐，严防近景大蓝点糊在石碑与书台正前方！）
  const featherMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: featherTex },
      uColor: { value: new THREE.Color(0xd8f8ff) },
      uOpacity: { value: 0.52 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vCamFade;
      void main() {
        vUv = uv;
        vec4 localPos = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          localPos = instanceMatrix * localPos;
        #endif
        vec4 mv = modelViewMatrix * localPos;
        float camDist = length(mv.xyz);
        vCamFade = smoothstep(2.3, 4.1, camDist) * smoothstep(1.9, 3.5, -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying float vCamFade;
      void main() {
        if (vCamFade < 0.01) discard;
        vec4 tex = texture2D(uMap, vUv);
        float alpha = tex.a * uOpacity * vCamFade;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(tex.rgb * uColor, alpha);
      }
    `,
  }));
  const featherInst = new THREE.InstancedMesh(featherGeo, featherMat, featherCount);
  const featherData = [];
  for (let i = 0; i < featherCount; i++) {
    featherData.push({
      angle: rng() * Math.PI * 2,
      radius: 4.2 + rng() * 14.0,
      y: -1.4 + rng() * 13.8,
      vy: 0.32 + rng() * 0.62,
      angSpd: 0.20 + rng() * 0.40,
      scale: 0.55 + rng() * 0.52,
      phase: rng() * Math.PI * 2,
    });
  }
  group.add(featherInst);

  // 滑翔台专属近景环绕光羽（48 片）
  const glideFeatherCount = 48;
  const glideFeatherMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: featherTex,
    color: 0x7efce0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const glideFeatherInst = new THREE.InstancedMesh(featherGeo, glideFeatherMat, glideFeatherCount);
  const glideFeatherData = [];
  for (let i = 0; i < glideFeatherCount; i++) {
    glideFeatherData.push({
      angle: rng() * Math.PI * 2,
      radius: 0.9 + rng() * 2.5,
      y: rng() * 4.2,
      vy: 1.1 + rng() * 1.4,
      angSpd: 1.6 + rng() * 1.8,
      scale: 0.65 + rng() * 0.7,
      phase: rng() * Math.PI * 2,
    });
  }
  glideDeckGroup.add(glideFeatherInst);

  /* --------------------------------------------------------------------------
   * 十、权威出口（buildPortalsFromMeta）与 4 个微交互（含地面微交互光环）
   * -------------------------------------------------------------------------- */
  const positionOverrides = {
    ice_canyon: { x: -15.4, z: 0.4, spawnX: -13.3, spawnZ: 0.5, radius: 2.25, color: 0x7dd3fc },
    requiem_basin: { x: 15.4, z: 0.4, spawnX: 13.3, spawnZ: 0.5, radius: 2.25, color: 0x38f8e8 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0, 1.45];

  // 隐藏出口光环悬浮八面体，并为其登记近距渐显（远距完全隐去）
  const portalMarkerMeta = markers.map((m, idx) => {
    for (let ci = 1; ci < m.group.children.length; ci++) {
      m.group.children[ci].visible = false;
    }
    const ringMesh = m.group.children[0] || null;
    if (ringMesh) {
      ringMesh.visible = false;
      if (ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity) {
        ringMesh.material.uniforms.uOpacity.value = 0;
      }
    }
    const px = portals[idx] ? portals[idx].x : (m.group.position.x || 0);
    const pz = portals[idx] ? portals[idx].z : (m.group.position.z || 0);
    return { marker: m, ringMesh, x: px, z: pz, fadeStart: 6.0, fadeFull: 3.2 };
  });

  // 交互实时状态机
  let trialTimer = 0;       // > 0 时开启 12 秒风暴眼试剑狂暴异象
  let trialBlend = 0;       // 0..1 平滑过渡因子
  let glideTimer = 0;       // > 0 时开启 10 秒御风滑翔异象
  let glideBlend = 0;       // 0..1 平滑过渡因子
  let inscriptionStage = 0; // 0..3 三段铭文点亮进度
  let inscReadCursor = 0;   // 顺序轮播三段史诗铭文索引
  let astrolabeMode = 0;    // 0: 顺风恒流, 1: 逆风倒卷, 2: 狂飙涡旋

  const ASTROLABE_MODES = [
    { name: '顺风 · 苍穹恒流', dir: 1.0, speed: 1.0, leverTilt: -0.42 },
    { name: '逆风 · 回旋倒卷', dir: -1.0, speed: 1.42, leverTilt: 0.0 },
    { name: '狂飙 · 极速涡旋', dir: 1.0, speed: 2.45, leverTilt: 0.46 },
  ];
  let smoothFlowDir = 1.0;
  let smoothFlowSpeed = 1.0;
  let flowPhase = 0.0;

  const INSCRIPTION_CHAPTERS = [
    '【风神古铭·其一】「凡逆暴雪登临云海之巅者，须先闻风之哀歌，再辨雷之轨路。」——碑身第一道青金刻痕流光亮起！',
    '【风神古铭·其二】「风暴眼内并非死寂，乃万千疾风收束之剑鞘；唯有不惧失重者，方可借风折翼而行。」——第二道苍穹铭文苏醒！',
    '【风神古铭·其三】「赫兰极北之约犹在——若终章暗雪覆天，愿执霜雪之剑的旅人，携吾一缕青风赴安魂深渊。」——三段古铭全数共鸣！',
  ];

  // 地面微交互光环构建助手（永久隐藏悬浮八面体，远距 opacity = 0，近距柔和显现）
  const interactMarkers = [];
  const addInteractMarker = (x, z, color) => {
    const m = H.createFloorMarker(tracker, { color, radius: 0.65, isPortal: false });
    m.group.position.set(x, 0, z);
    for (let ci = 1; ci < m.group.children.length; ci++) {
      m.group.children[ci].visible = false;
    }
    const ringMesh = m.group.children[0] || null;
    if (ringMesh) {
      ringMesh.visible = false;
      if (ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity) {
        ringMesh.material.uniforms.uOpacity.value = 0;
      }
    }
    group.add(m.group);
    interactMarkers.push({ marker: m, ringMesh, x, z, fadeStart: 2.55, fadeFull: 1.45 });
  };

  addInteractMarker(0.0, -1.4, 0x38f8e8);
  addInteractMarker(9.8, 1.0, 0x6ee7b7);
  addInteractMarker(-6.8, -1.3, 0x7dd3fc);
  addInteractMarker(5.4, -1.4, 0xf6d379);

  const interactables = [
    {
      id: 'awaken_wind_god_trial',
      label: '触碰风神试剑古碑·开启风暴眼雷环',
      prompt: '按 [E] 触碰风神试剑碑（风暴眼全开·试剑雷环）',
      x: 0.0,
      z: -1.4,
      radius: 2.35,
      onInteract(actCtx) {
        if (trialTimer > 0.5) {
          trialTimer = 0;
          actCtx.playSfx('wind');
          actCtx.playSfx('chime');
          actCtx.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.2, x: 0, y: 5.5, z: -2.8 });
          actCtx.notify('你轻按裂风残剑收束剑意，三道疾风石环渐归静谧，风暴眼重归凛冽澄明。', 4200);
        } else {
          trialTimer = 12.0;
          actCtx.playSfx('thunder');
          actCtx.playSfx('magic');
          actCtx.playSfx('wind');
          actCtx.triggerAtmospherePulse({ color: 0x38f8e8, intensity: 6.0, x: 0, y: 5.8, z: -2.8 });
          // 瞬间引爆全部 6 道青白雷弧共振狂劈
          for (let i = 0; i < lightningBolts.length; i++) {
            lightningBolts[i].life = 0.42 + (i % 3) * 0.14;
            lightningBolts[i].nextStrike = 0.45 + i * 0.16;
          }
          actCtx.notify(
            '剑意贯入风神古碑！三道巨型青金石环骤然超频逆转，通天风柱撕裂云海——「风暴眼已开，接下苍穹的一剑吧！」',
            5000
          );
        }
      },
    },
    {
      id: 'cloudsea_wind_glide',
      label: '踏上云海御风滑翔断台',
      prompt: '按 [E] 展开风翼·御风俯瞰万丈云海',
      x: 9.8,
      z: 1.0,
      radius: 2.25,
      onInteract(actCtx) {
        if (glideTimer > 0.5) {
          glideTimer = 0;
          actCtx.playSfx('chime');
          actCtx.notify('双层青翠风翼化作点点羽光消散，你安稳落回古石断台边缘。', 3600);
        } else {
          glideTimer = 10.0;
          actCtx.playSfx('wind');
          actCtx.playSfx('chime');
          actCtx.triggerAtmospherePulse({ color: 0x6ee7b7, intensity: 6.0, x: 9.8, y: 2.4, z: 1.0 });
          actCtx.notify(
            '上升气流托起衣袂，双层青翠风翼在崖畔舒展！万丈云海在脚下疾驰翻涌，仿佛正与风神并肩御风掠过苍穹。',
            4800
          );
        }
      },
    },
    {
      id: 'read_wind_inscription',
      label: '拂去冰尘·解读风神古老铭文',
      prompt: '按 [E] 解读风神试炼古老铭文',
      x: -6.8,
      z: -1.3,
      radius: 2.15,
      onInteract(actCtx) {
        const idx = inscReadCursor % 3;
        inscReadCursor += 1;
        inscriptionStage = Math.min(3, Math.max(inscriptionStage, idx + 1));
        actCtx.playSfx('chime');
        actCtx.playSfx('paper');
        actCtx.triggerAtmospherePulse({
          color: 0x4ef6ea,
          intensity: idx === 2 ? 6.8 : 4.8,
          x: -6.8,
          y: 2.8,
          z: -2.4,
        });
        actCtx.notify(INSCRIPTION_CHAPTERS[idx], 5200);
      },
    },
    {
      id: 'adjust_wind_astrolabe',
      label: '拨动古青铜风仪·逆转旋风流向',
      prompt: '按 [E] 拨动青铜风仪（逆转/加速旋风流向）',
      x: 5.4,
      z: -1.4,
      radius: 2.15,
      onInteract(actCtx) {
        astrolabeMode = (astrolabeMode + 1) % ASTROLABE_MODES.length;
        const cfg = ASTROLABE_MODES[astrolabeMode];
        actCtx.playSfx('bell');
        actCtx.playSfx('wind');
        actCtx.triggerAtmospherePulse({ color: 0xf6d379, intensity: 5.2, x: 5.4, y: 2.8, z: -2.4 });
        actCtx.notify(
          `青铜风仪三环咔哒锁位！【${cfg.name}】——整座风暴眼的云海漩涡、漫天飞羽与符文石环应声转向！`,
          4400
        );
      },
    },
  ];

  /* --------------------------------------------------------------------------
   * 十一、逐帧零 GC 分配动态驱动（update）与完整释放（dispose）
   * -------------------------------------------------------------------------- */
  const dummyObj = new THREE.Object3D();
  const tmpDeepCol = new THREE.Color();
  const tmpMidCol = new THREE.Color();
  const tmpCrestCol = new THREE.Color();
  const tmpBellyCol = new THREE.Color();
  // 昼夜与风暴自适应云海调色（night + storm 为深靛墨蓝暗云 + 冷银月辉云脊，告别白天晴空穿帮！）
  const cNightDeep = new THREE.Color(0x0a1630);
  const cNightMid = new THREE.Color(0x1b3766);
  const cNightCrest = new THREE.Color(0x6b9ec8);
  const cNightStormDeep = new THREE.Color(0x071024);
  const cNightStormMid = new THREE.Color(0x13284d);
  const cNightStormCrest = new THREE.Color(0x5282ad);
  const cDuskDeep = new THREE.Color(0x3f4378);
  const cDuskMid = new THREE.Color(0x9a7da8);
  const cDuskCrest = new THREE.Color(0xffe4be);
  const cDawnDeep = new THREE.Color(0x4578b4);
  const cDawnMid = new THREE.Color(0x90c4eb);
  const cDawnCrest = new THREE.Color(0xf4fbff);

  let ringOuterAngle = 0;
  let ringMidAngle = 0;
  let ringInnerAngle = 0;

  function update(dt, elapsed, env = {}) {
    const cdt = Math.min(Math.max(dt || 0, 0), 0.08);
    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const windStr = env.windStrength !== undefined ? env.windStrength : 0.85;
    const rainF = THREE.MathUtils.clamp(env.rainIntensity || 0, 0, 1);
    const fogF = THREE.MathUtils.clamp(env.fogDensity || 0, 0, 1);
    const stormF = THREE.MathUtils.clamp(rainF * 0.65 + fogF * 0.35 + Math.max(0, windStr - 0.55) * 0.55, 0, 1);
    const envFlash = env.lightningFlash || 0;

    // 1. 试剑与滑翔状态机平滑过渡
    if (trialTimer > 0) trialTimer = Math.max(0, trialTimer - cdt);
    if (glideTimer > 0) glideTimer = Math.max(0, glideTimer - cdt);

    const kSmooth = 1 - Math.exp(-cdt * 3.8);
    trialBlend += ((trialTimer > 0 ? 1 : 0) - trialBlend) * kSmooth;
    glideBlend += ((glideTimer > 0 ? 1 : 0) - glideBlend) * kSmooth;

    // 2. 青铜风仪驱动全场气流方向与流速
    const modeCfg = ASTROLABE_MODES[astrolabeMode];
    const targetSpeed = modeCfg.speed * (1.0 + windStr * 0.35 + trialBlend * 1.45 + glideBlend * 0.9);
    smoothFlowDir += (modeCfg.dir - smoothFlowDir) * (1 - Math.exp(-cdt * 2.8));
    smoothFlowSpeed += (targetSpeed - smoothFlowSpeed) * (1 - Math.exp(-cdt * 2.8));
    flowPhase += cdt * smoothFlowSpeed * smoothFlowDir;

    // 3. 3D 立体青白闪电弧随机触发与试剑狂暴共振
    let localFlash = 0;
    for (let i = 0; i < lightningBolts.length; i++) {
      const b = lightningBolts[i];
      if (b.life > 0) {
        b.life = Math.max(0, b.life - cdt);
        const flicker = 0.55 + 0.45 * Math.sin(elapsed * 58.0 + i * 3.7);
        const inten = Math.min(1.0, (b.life / 0.28) * flicker);
        b.mat.uniforms.uIntensity.value = inten;
        b.mesh.visible = inten > 0.03;
        if (inten > localFlash) localFlash = inten;
      } else {
        b.mesh.visible = false;
        b.nextStrike -= cdt * (1.0 + windStr * 0.5 + trialBlend * 4.4);
        if (b.nextStrike <= 0 || (envFlash > 0.72 && i % 2 === 0)) {
          b.life = 0.24 + (i % 3) * 0.08 + trialBlend * 0.14;
          b.nextStrike = trialBlend > 0.35 ? (0.45 + (i % 4) * 0.22) : (4.2 + (i % 5) * 1.6);
        }
      }
    }
    const combinedFlash = Math.min(1.0, envFlash + localFlash * 0.80);
    boltFlashLight.intensity = Math.min(3.6, combinedFlash * (2.6 + trialBlend * 1.0));

    // 4. 云海与雷云壁昼夜自适应调色 + Shader 更新（夜暴态深靛墨蓝，绝不穿帮正午晴空）
    const nightStormMix = stormF * nightF;
    tmpDeepCol.copy(cNightDeep).lerp(cNightStormDeep, nightStormMix).lerp(cDuskDeep, duskF).lerp(cDawnDeep, sunF);
    tmpMidCol.copy(cNightMid).lerp(cNightStormMid, nightStormMix).lerp(cDuskMid, duskF).lerp(cDawnMid, sunF);
    tmpCrestCol.copy(cNightCrest).lerp(cNightStormCrest, nightStormMix).lerp(cDuskCrest, duskF).lerp(cDawnCrest, sunF);

    cloudSeaMat.uniforms.uTime.value = elapsed;
    cloudSeaMat.uniforms.uFlowPhase.value = flowPhase;
    cloudSeaMat.uniforms.uFlowDir.value = smoothFlowDir;
    cloudSeaMat.uniforms.uFlash.value = combinedFlash;
    cloudSeaMat.uniforms.uTrial.value = trialBlend;
    cloudSeaMat.uniforms.uGlide.value = glideBlend;
    cloudSeaMat.uniforms.uNight.value = nightF;
    cloudSeaMat.uniforms.uDeepCol.value.copy(tmpDeepCol);
    cloudSeaMat.uniforms.uMidCol.value.copy(tmpMidCol);
    cloudSeaMat.uniforms.uCrestCol.value.copy(tmpCrestCol);

    deepCloudMat.uniforms.uFlowPhase.value = flowPhase * 0.7;
    deepCloudMat.uniforms.uFlash.value = combinedFlash;
    deepCloudMat.uniforms.uColorA.value.copy(tmpDeepCol);
    deepCloudMat.uniforms.uColorB.value.copy(tmpMidCol);
    deepCloudMat.uniforms.uColorCrest.value.copy(tmpCrestCol);

    stormWallMat.uniforms.uTime.value = elapsed;
    stormWallMat.uniforms.uFlowPhase.value = flowPhase;
    stormWallMat.uniforms.uFlash.value = combinedFlash;
    stormWallMat.uniforms.uTrial.value = trialBlend;
    stormWallMat.uniforms.uBaseCol.value.copy(tmpDeepCol);
    stormWallMat.uniforms.uMidCol.value.copy(tmpMidCol);

    skyCrownMat.uniforms.uTime.value = elapsed;
    skyCrownMat.uniforms.uFlowPhase.value = flowPhase;
    skyCrownMat.uniforms.uFlowDir.value = smoothFlowDir;
    skyCrownMat.uniforms.uTrial.value = trialBlend;
    skyCrownMat.uniforms.uFlash.value = combinedFlash;

    // 4b. 柔和云团系统与远景云雾雪岭群峰联动昼夜调色与风流
    softCloudBanks.mat.uniforms.uTime.value = elapsed;
    softCloudBanks.mat.uniforms.uFlowPhase.value = flowPhase;
    softCloudBanks.mat.uniforms.uFlowDir.value = smoothFlowDir;
    softCloudBanks.mat.uniforms.uFlash.value = combinedFlash;
    softCloudBanks.mat.uniforms.uTrial.value = trialBlend;
    softCloudBanks.mat.uniforms.uTopCol.value.copy(tmpCrestCol);
    tmpBellyCol.copy(tmpMidCol).lerp(tmpCrestCol, 0.16);
    softCloudBanks.mat.uniforms.uBellyCol.value.copy(tmpBellyCol);

    atmosphericPeaks.mat.uniforms.uTime.value = elapsed;
    atmosphericPeaks.mat.uniforms.uFlash.value = combinedFlash;
    atmosphericPeaks.mat.uniforms.uTrial.value = trialBlend;
    atmosphericPeaks.mat.uniforms.uRockShadow.value.copy(tmpDeepCol);
    atmosphericPeaks.mat.uniforms.uRidgeLit.value.copy(tmpCrestCol);
    atmosphericPeaks.mat.uniforms.uMistCol.value.copy(tmpMidCol);

    // 5. 三道逆向旋动的精雕石砌星环 + 单道清雅黄铜天球细环 + 试剑超频收束共鸣
    const ringSpinBase = smoothFlowDir * (0.36 + smoothFlowSpeed * 0.24 + trialBlend * 2.4);
    ringOuterAngle += cdt * ringSpinBase * 0.68;
    ringMidAngle -= cdt * ringSpinBase * 1.12;
    ringInnerAngle += cdt * ringSpinBase * 1.65;

    outerRuneRing.spinGroup.rotation.z = ringOuterAngle;
    midRuneRing.spinGroup.rotation.z = ringMidAngle;
    innerRuneRing.spinGroup.rotation.z = ringInnerAngle;
    skyBrassOrbitA.spin.rotation.z = -ringOuterAngle * 0.56;

    // 低位单道祭坛水平圣环缓慢转动（绝不干扰希尔维亚头后与剑碑剪影）
    altarSanctuaryRing.rotation.z += cdt * (0.32 + trialBlend * 1.8) * smoothFlowDir;
    altarBrassRoot.position.y = 0.96 + Math.sin(elapsed * 1.35) * 0.04 + trialBlend * 0.16;
    brassOrbMat.emissiveIntensity = Math.min(0.42, 0.15 + trialBlend * 0.20 + combinedFlash * 0.08);

    // 试剑开启时三环向中心收束对齐并微幅律动（基准高度 5.75 留足顶部清朗天空余白）
    const squeeze = 1.0 - trialBlend * 0.55;
    outerRuneRing.holder.rotation.x = outerRuneRing.baseTiltX * squeeze + Math.sin(elapsed * 1.4) * 0.05;
    midRuneRing.holder.rotation.x = midRuneRing.baseTiltX * squeeze + Math.cos(elapsed * 1.8) * 0.07;
    innerRuneRing.holder.rotation.x = innerRuneRing.baseTiltX * squeeze + Math.sin(elapsed * 2.4) * 0.09;
    runeRingsRoot.position.y = 5.75 + Math.sin(elapsed * 1.2) * 0.18 + trialBlend * 0.42;

    coreCrystal.rotation.y = elapsed * (0.85 + trialBlend * 3.8) * smoothFlowDir;
    coreCrystal.rotation.z = Math.sin(elapsed * 1.8) * 0.12;
    const coreScale = 1.0 + trialBlend * 0.32 + 0.05 * Math.sin(elapsed * 4.2);
    coreCrystal.scale.setScalar(coreScale);
    coreHaloMat.opacity = Math.min(0.50, 0.24 + trialBlend * 0.18 + combinedFlash * 0.08);
    const haloSz = 3.5 + trialBlend * 2.4 + Math.sin(elapsed * 3.4) * 0.28;
    coreHalo.scale.set(haloSz, haloSz, 1);

    // 严格控光：全部石环/符文节点/地面法阵自发光 <= 0.84，清零过曝死白！
    ringStoneMat.emissiveIntensity = Math.min(0.82, 0.34 + 0.06 * Math.sin(elapsed * 2.2) + trialBlend * 0.34 + combinedFlash * 0.10);
    cyanGoldRuneMat.emissiveIntensity = Math.min(0.84, 0.64 + 0.08 * Math.sin(elapsed * 3.0) + trialBlend * 0.14);
    ringsLight.intensity = Math.min(2.2, 1.24 + trialBlend * 0.72 + combinedFlash * 0.28);

    // 6. 祭坛星盘自发光 + 近距渐显内圈细环 + 试剑冲击波 + 通天风柱 + 裂风残剑浮升震颤 + 柔和菲涅尔中央光柱
    astrolabeFloorMat.emissiveIntensity = Math.min(0.82, 0.44 + 0.06 * Math.sin(elapsed * 2.1) + trialBlend * 0.26 + combinedFlash * 0.08);
    const slotPower = 0.86 + 0.10 * Math.sin(elapsed * 2.8) + trialBlend * 0.26;
    swordSlotBeamMat.uniforms.uTime.value = elapsed;
    swordSlotBeamMat.uniforms.uPower.value = Math.min(1.12, slotPower);
    swordBeamOuterMat.uniforms.uTime.value = elapsed * 0.85;
    swordBeamOuterMat.uniforms.uPower.value = Math.min(0.62, slotPower * 0.48);
    swordSlotBaseGlowMat.uniforms.uTime.value = elapsed;
    swordSlotBaseGlowMat.uniforms.uPower.value = Math.min(1.15, slotPower);
    swordSlotBaseHaloMat.opacity = Math.min(0.28, (0.19 + trialBlend * 0.08) * (0.92 + 0.08 * Math.sin(elapsed * 3.2)));

    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    let trialProx = 0;
    if (hasPlayer) {
      const distTrial = Math.hypot(env.playerX, env.playerZ - (-1.4));
      trialProx = THREE.MathUtils.clamp((2.55 - distTrial) / 1.15, 0, 1);
      trialProx = trialProx * trialProx * (3 - 2 * trialProx);
    }
    const haloVis = Math.max(trialProx * 0.36, trialBlend * 0.52);
    altarInnerHalo.visible = haloVis > 0.01;
    altarInnerHaloMat.opacity = haloVis * (0.88 + 0.12 * Math.sin(elapsed * 3.2));
    altarInnerHalo.rotation.z = flowPhase * 0.35;

    if (trialBlend > 0.02) {
      const swCyc = (elapsed * 0.95) % 1.0;
      const swScale = 1.2 + swCyc * 11.5;
      shockwaveRing.scale.set(swScale, swScale, 1);
      shockwaveMat.opacity = (1.0 - swCyc) * (1.0 - swCyc) * trialBlend * 0.52;
      shockwaveRing.visible = true;
    } else {
      shockwaveRing.visible = false;
    }

    outerShaft.setState(0x38d8f0, 0.020 + trialBlend * 0.24, elapsed * (1.0 + trialBlend * 2.4));
    innerShaft.setState(0xdcf8ff, 0.012 + trialBlend * 0.26, elapsed * (1.4 + trialBlend * 3.0));
    vortexColumnMat.uniforms.uTime.value = elapsed;
    vortexColumnMat.uniforms.uFlowDir.value = smoothFlowDir;
    vortexColumnMat.uniforms.uPower.value = 0.04 + trialBlend * 0.50;

    swordGroup.position.y = 2.05 + trialBlend * 0.62 + Math.sin(elapsed * (2.6 + trialBlend * 12.0)) * (0.04 + trialBlend * 0.06);
    swordGroup.rotation.y = trialBlend * elapsed * 2.8;
    bladeMat.emissiveIntensity = Math.min(0.84, 0.44 + trialBlend * 0.30 + combinedFlash * 0.10);

    // 7. 悬崖滑翔双层风翼虚影（贴合玩家朝向呼吸偏航）+ 托举风环（未激活完全隐藏）+ 专属近景飞羽
    const wingAlpha = glideBlend * (0.78 + 0.18 * Math.sin(elapsed * 4.5));
    wingOuterMat.opacity = wingAlpha;
    wingInnerMat.opacity = glideBlend * 0.92;
    const wingSpan = 0.35 + glideBlend * 0.82;
    windWingsGroup.scale.set(wingSpan, wingSpan, 1);
    const pxOff = env.playerX !== undefined ? THREE.MathUtils.clamp((env.playerX - 9.8) * 0.18, -0.35, 0.35) : 0;
    windWingsGroup.position.x += (pxOff - windWingsGroup.position.x) * kSmooth;
    windWingsGroup.position.y = 1.45 + Math.sin(elapsed * 2.6) * 0.12 * glideBlend;
    const flap = Math.sin(elapsed * 3.4) * 0.14 * glideBlend;
    leftWingPivot.rotation.y = 0.22 + flap;
    rightWingPivot.rotation.y = -0.22 - flap;
    glideLight.intensity = glideBlend * 2.6;

    const showUpdraft = glideBlend > 0.02;
    for (let i = 0; i < updraftRings.length; i++) {
      const ur = updraftRings[i];
      ur.ring.visible = showUpdraft;
      if (!showUpdraft) continue;
      const cyc = (elapsed * (0.45 + glideBlend * 1.15) + ur.phase) % 1.0;
      ur.ring.position.y = 0.12 + cyc * (1.8 + glideBlend * 2.4);
      const sc = 0.68 + cyc * (0.55 + glideBlend * 0.75);
      ur.ring.scale.set(sc, sc, 1);
      ur.mat.opacity = Math.sin(cyc * Math.PI) * glideBlend * 0.68;
    }

    glideFeatherMat.opacity = glideBlend * 0.92;
    glideFeatherInst.visible = glideBlend > 0.02;
    if (glideFeatherInst.visible) {
      for (let i = 0; i < glideFeatherCount; i++) {
        const fd = glideFeatherData[i];
        fd.angle += cdt * fd.angSpd * smoothFlowDir;
        fd.y += cdt * fd.vy * (0.8 + glideBlend * 1.4);
        if (fd.y > 4.6) fd.y = 0.05;
        const r = fd.radius * (0.75 + (fd.y / 4.6) * 0.55);
        dummyObj.position.set(Math.cos(fd.angle) * r, fd.y, Math.sin(fd.angle) * r + 0.2);
        dummyObj.rotation.set(elapsed * 2.2 + fd.phase, fd.angle + Math.PI * 0.5, 0.45);
        dummyObj.scale.setScalar(fd.scale * (0.5 + glideBlend * 0.6));
        dummyObj.updateMatrix();
        glideFeatherInst.setMatrixAt(i, dummyObj.matrix);
      }
      glideFeatherInst.instanceMatrix.needsUpdate = true;
    }

    // 8. 左侧风神铭文碑三层点亮动画（未解读层完全透明）+ 碑顶六棱晶簇悬升（严格防过曝 <= 0.84）
    const inscGlowBase = 0.36 + inscriptionStage * 0.14;
    inscFaceMat.emissiveIntensity = Math.min(0.82, inscGlowBase + 0.05 * Math.sin(elapsed * 2.8));
    for (let i = 0; i < inscTierRings.length; i++) {
      const lit = i < inscriptionStage ? 1 : 0;
      const tr = inscTierRings[i];
      tr.mat.opacity += ((lit ? 0.44 + 0.10 * Math.sin(elapsed * 3.4 + i) : 0.0) - tr.mat.opacity) * kSmooth;
      tr.ring.visible = tr.mat.opacity > 0.008;
      tr.ring.rotation.z = elapsed * (0.8 + i * 0.35) * (i % 2 === 0 ? 1 : -1);
    }
    const prismBaseY = 4.55 + inscriptionStage * 0.24;
    inscPrism.position.y = prismBaseY + Math.sin(elapsed * (2.0 + inscriptionStage * 0.8)) * 0.12;
    inscPrism.rotation.y += cdt * (0.8 + inscriptionStage * 0.9) * smoothFlowDir;
    inscPrismMat.emissiveIntensity = Math.min(0.84, 0.52 + inscriptionStage * 0.09 + 0.05 * Math.sin(elapsed * 3.6));
    inscHalo.position.y = inscPrism.position.y;
    const iHaloSz = 1.25 + inscriptionStage * 0.45;
    inscHalo.scale.set(iHaloSz, iHaloSz, 1);
    inscHaloMat.opacity = Math.min(0.36, 0.16 + inscriptionStage * 0.06);

    // 9. 古青铜浑天风仪双色刻齿星环 + 倒角啮合齿轮系按精确齿数反比联动旋转与拨杆锁位
    const baseGearStep = cdt * 0.52 * smoothFlowDir * smoothFlowSpeed;
    gearBaseMain.rotation.z += baseGearStep;
    gearBasePinionL.rotation.z -= baseGearStep * (24 / 12);
    gearBaseIdlerR.rotation.z -= baseGearStep * (24 / 16);
    gearBaseRear.rotation.z -= baseGearStep * (24 / 12);
    const crownGearStep = cdt * 0.68 * smoothFlowDir * smoothFlowSpeed;
    gearCrownMain.rotation.z += crownGearStep;
    gearCrownPinionL.rotation.z -= crownGearStep * (18 / 12);
    gearCrownPinionR.rotation.z -= crownGearStep * (18 / 12);

    astroRing1.rotation.y += cdt * 0.65 * smoothFlowDir * smoothFlowSpeed;
    astroRing1.rotation.x = 0.32 + Math.sin(elapsed * 0.9) * 0.12;
    astroRing2.rotation.x -= cdt * 0.92 * smoothFlowDir * smoothFlowSpeed;
    astroRing2.rotation.z = 0.28;
    astroRing3.rotation.y -= cdt * 1.45 * smoothFlowDir * smoothFlowSpeed;
    astroRing3.rotation.x += cdt * 0.85 * smoothFlowSpeed;
    const targetVaneRot = smoothFlowDir > 0 ? Math.PI : 0.0;
    vaneGroup.rotation.y += (targetVaneRot - vaneGroup.rotation.y) * (1 - Math.exp(-cdt * 4.5));
    leverPivot.rotation.z += (modeCfg.leverTilt - leverPivot.rotation.z) * (1 - Math.exp(-cdt * 6.0));

    // 10. 残柱风绸带、悬浮断石、冷焰石钵更新（火盆补光严格压低防星盘与地面过曝）
    ribbonMat.uniforms.uTime.value = elapsed;
    ribbonMat.uniforms.uFlowDir.value = smoothFlowDir;
    ribbonMat.uniforms.uWindPower.value = smoothFlowSpeed * (0.85 + trialBlend * 0.9);
    ribbonMat.uniforms.uTrial.value = trialBlend;

    for (let i = 0; i < floatingDebris.length; i++) {
      const fd = floatingDebris[i];
      fd.mesh.position.y = fd.baseY + Math.sin(elapsed * fd.spd + fd.phase) * fd.amp * (1.0 + trialBlend * 0.8);
      fd.mesh.rotation.y += cdt * fd.rotSpd * smoothFlowDir;
    }

    const nightBoost = Math.min(1.15, 0.72 + nightF * 0.22 + duskF * 0.14 + trialBlend * 0.16);
    for (let i = 0; i < brazierFlames.length; i++) {
      const bf = brazierFlames[i];
      const flick = 0.90 + 0.14 * Math.sin(elapsed * 12.5 + bf.phase);
      bf.flame.scale.set(0.92 + 0.08 * flick, flick * (1.0 + trialBlend * 0.28), 0.92 + 0.08 * flick);
      bf.flame.rotation.z = smoothFlowDir * (0.14 + smoothFlowSpeed * 0.08);
      bf.haloMat.opacity = Math.min(0.28, 0.20 * nightBoost * flick);
    }
    for (let i = 0; i < brazierLights.length; i++) {
      brazierLights[i].intensity = Math.min(0.56, (0.40 + 0.06 * Math.sin(elapsed * 9.5 + i)) * nightBoost);
    }

    // 11. 漫天轻盈 150 片青白飞羽螺旋盘旋上升（严格限制 fz <= 2.8，且 Shader 自动裁剪距相机 < 3.0m 飞羽！）
    const fSpdMult = smoothFlowSpeed * (1.0 + trialBlend * 1.45 + glideBlend * 0.65);
    featherMat.uniforms.uOpacity.value = Math.min(0.72, 0.48 + trialBlend * 0.16 + glideBlend * 0.10);
    for (let i = 0; i < featherCount; i++) {
      const fd = featherData[i];
      fd.angle += cdt * fd.angSpd * smoothFlowDir * fSpdMult;
      fd.y += cdt * fd.vy * (0.75 + fSpdMult * 0.55);
      if (fd.y > 13.0) fd.y = -1.6;
      const fx = Math.cos(fd.angle) * fd.radius;
      const rawZ = -5.8 + Math.sin(fd.angle) * fd.radius * 0.46;
      const fz = Math.min(2.8, rawZ);
      // 严禁飞入近镜区（fz > 2.0 渐隐）与主角站位中心区，杜绝贴脸巨型白米粒！
      const camZoneFade = THREE.MathUtils.clamp((2.8 - rawZ) / 1.4, 0, 1);
      const heroClear = (Math.abs(fx) < 2.2 && fz > -1.2 && fd.y < 3.6) ? 0.0 : 1.0;
      const sc = fd.scale * (1.0 + trialBlend * 0.25) * camZoneFade * heroClear;
      dummyObj.position.set(fx, fd.y, fz);
      dummyObj.rotation.set(
        Math.sin(elapsed * 1.8 + fd.phase) * 0.65,
        -fd.angle + Math.PI * 0.5,
        Math.cos(elapsed * 2.1 + fd.phase) * 0.55
      );
      dummyObj.scale.setScalar(sc);
      dummyObj.updateMatrix();
      featherInst.setMatrixAt(i, dummyObj.matrix);
    }
    featherInst.instanceMatrix.needsUpdate = true;

    // 12. 出口与微交互地面光环近距渐显（远距 opacity = 0，永久隐藏悬浮八面体）
    const applyProxMarker = (entry, phaseOff) => {
      entry.marker.update(elapsed + phaseOff);
      for (let ci = 1; ci < entry.marker.group.children.length; ci++) {
        entry.marker.group.children[ci].visible = false;
      }
      let prox = 0;
      if (hasPlayer) {
        const dist = Math.hypot(env.playerX - entry.x, env.playerZ - entry.z);
        prox = THREE.MathUtils.clamp((entry.fadeStart - dist) / Math.max(0.01, entry.fadeStart - entry.fadeFull), 0, 1);
        prox = prox * prox * (3 - 2 * prox);
      }
      if (entry.ringMesh) {
        entry.ringMesh.visible = prox > 0.01;
        if (entry.ringMesh.material && entry.ringMesh.material.uniforms && entry.ringMesh.material.uniforms.uOpacity) {
          entry.ringMesh.material.uniforms.uOpacity.value *= prox;
        }
      }
    };
    for (let i = 0; i < portalMarkerMeta.length; i++) applyProxMarker(portalMarkerMeta[i], 0);
    for (let i = 0; i < interactMarkers.length; i++) applyProxMarker(interactMarkers[i], i * 0.7);
  }

  function dispose() {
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
global.__WORLD3D_SCENES__["wind_god_altar"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["wind_god_altar"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/wind_god_altar/far.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 远景增强层
 *
 * 规范与艺术定位：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载高清手绘全景远景 assets/world3d/backdrops/wind_god_altar_far.webp（同心弧幕精确对齐 lookY: 5.35 高空宏大视野）
 *   - 可逆掩隐与全景弧幕硬冲突的昏暗低模雷云筒壁（stormWall）、低模浮空残岛/碎石与几何占位山峰（dispose() 100% 复原）
 *   - 叠加多层明亮通透的翻涌万丈云海与祭坛后缘 z=-22..-8 银蓝云雾衔接待（GLSL Shader 涡流涌动）、高空风暴眼冰青香槟金星环辉光与星芒微粒，严守手绘雪峰与风暴眼核心视野完全通透
 *   - 坚持明亮通透日系奇幻色彩（通透冰青 #7dd3fc + 灿烂香槟金 #e8c776 + 云海银白暖霞），夜晚默认态亦澄明壮阔
 *   - 全部新建几何/材质/纹理交由 H.createTracker() 统一释放，绝不污染共享 worldTex 纹理
 */

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 确保任意相机横移与仰角下永不相互穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 40, segsY = 4) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.20, Math.min(1.20, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 翻涌万丈云海 / 高空风暴卷云同心弧带（自定义 GLSL 气旋涌动 Shader）
 * 以纯程序化 fbm 涡流绘出云海银白暖霞与通透冰青气流，零 Canvas 依赖，Node/浏览器零报错。
 */
function createCloudSeaArcBand(THREE, tracker, {
  zPos,
  yPos,
  width,
  height,
  arcCenterZ,
  speed = 0.085,
  scaleX = 5.4,
  scaleY = 2.6,
  swirlAmp = 0.42,
  baseOpacity = 0.56,
  crestBias = 0.52,
  isUpperCirrus = false,
  parallax = 0.20,
}) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, arcCenterZ - zPos, 44, 6);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uScale: { value: new THREE.Vector2(scaleX, scaleY) },
      uSwirlAmp: { value: swirlAmp },
      uCrestBias: { value: crestBias },
      uUpperMode: { value: isUpperCirrus ? 1.0 : 0.0 },
      uOpacity: { value: baseOpacity },
      uFlash: { value: 0 },
      uShadowCol: { value: new THREE.Color(0x0a1630) },
      uMidCol: { value: new THREE.Color(0x18325e) },
      uCrestCol: { value: new THREE.Color(0x6c9cc8) },
      uRimGoldCol: { value: new THREE.Color(0x48bce6) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowPhase;
      uniform float uUpperMode;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float billow = sin(uv.x * 12.566 + uFlowPhase * 0.65) * 0.48
                     + cos(uv.x * 25.132 - uTime * 0.45) * 0.22;
        p.y += billow * (1.0 - abs(uv.x - 0.5) * 1.4) * (uUpperMode > 0.5 ? 0.35 : 0.65);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowPhase;
      uniform vec2 uScale;
      uniform float uSwirlAmp;
      uniform float uCrestBias;
      uniform float uUpperMode;
      uniform float uOpacity;
      uniform float uFlash;
      uniform vec3 uShadowCol;
      uniform vec3 uMidCol;
      uniform vec3 uCrestCol;
      uniform vec3 uRimGoldCol;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.53);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float centerX = uv.x - 0.5;
        // 向风暴眼外缘微微卷曲的气旋涌动
        float curl = sin(uv.x * 9.424 + uFlowPhase * 0.42) * uSwirlAmp;
        vec2 q = vec2(uv.x * uScale.x + uFlowPhase * 0.22, uv.y * uScale.y + curl * 0.25);

        float n1 = fbm(q);
        float n2 = fbm(q * 1.95 - vec2(uFlowPhase * 0.34, uTime * 0.06) + vec2(n1 * 1.15, -n1 * 0.65));
        float density = smoothstep(0.26, 0.84, n1 * 0.56 + n2 * 0.44);

        // 上缘云冠受光与香槟暖霞镶边
        float heightLit = clamp(uv.y * 0.82 + (n2 - 0.42) * 0.55, 0.0, 1.0);
        vec3 col = mix(uShadowCol, uMidCol, smoothstep(0.12, 0.72, heightLit));
        float crest = smoothstep(uCrestBias, 0.94, density * 0.62 + heightLit * 0.56);
        col = mix(col, uCrestCol, crest * 0.82);

        // 香槟金与冰青高空卷风边光
        float rimGlow = smoothstep(0.54, 0.92, n2) * smoothstep(0.32, 0.88, uv.y);
        col += uRimGoldCol * rimGlow * 0.36;
        col += vec3(0.55, 0.94, 1.0) * uFlash * (0.24 + crest * 0.45);

        // 高空卷云模式在中央留出清澈风暴眼天窗，绝不遮挡全景核心
        float eyeClear = uUpperMode > 0.5
          ? (0.34 + 0.66 * smoothstep(0.06, 0.34, abs(centerX)))
          : (0.76 + 0.24 * smoothstep(0.08, 0.38, abs(centerX)));

        float sideFade = smoothstep(0.0, 0.13, uv.x) * smoothstep(1.0, 0.87, uv.x);
        float vertFade = uUpperMode > 0.5
          ? smoothstep(0.0, 0.28, uv.y) * smoothstep(1.0, 0.72, uv.y)
          : smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.58, uv.y);

        float alpha = clamp(density * sideFade * vertFade * eyeClear * uOpacity, 0.0, 0.84);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, yPos, zPos);
  return { mesh, mat, speed, baseOpacity, baseY: yPos, parallax, phase: 0 };
}

/**
 * 深靛雷暴夜空暗云与冷银月辉雪峰轮廓罩层（同心弧面 GLSL Shader）
 * 专为 night + storm 打造：彻底遮蔽原手绘晴空烈日，呈现墨蓝/深靛雷暴夜空、翻涌暗云、
 * 闪电云隙冷青暗闪与冷银月光/冰青轮廓光雪峰，与前景风暴夜照明浑然一体！
 */
function createNightStormSkyOverlay(THREE, tracker, arcCenterZ) {
  const zPos = -41.4;
  const geo = createConcentricArcGeo(THREE, tracker, 126, 54, arcCenterZ - zPos, 44, 8);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uNight: { value: 1.0 },
      uStorm: { value: 1.0 },
      uFlash: { value: 0.0 },
      uSkyTopCol: { value: new THREE.Color(0x060f24) },
      uSkyMidCol: { value: new THREE.Color(0x0f2144) },
      uCloudDarkCol: { value: new THREE.Color(0x0a1733) },
      uMoonRimCol: { value: new THREE.Color(0x7fb4e2) },
      uIceRimCol: { value: new THREE.Color(0x4ce8ff) },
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
      uniform float uFlowPhase;
      uniform float uNight;
      uniform float uStorm;
      uniform float uFlash;
      uniform vec3 uSkyTopCol;
      uniform vec3 uSkyMidCol;
      uniform vec3 uCloudDarkCol;
      uniform vec3 uMoonRimCol;
      uniform vec3 uIceRimCol;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.53);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        float nightStorm = clamp(uNight * 0.92 + uStorm * 0.35 * (0.35 + 0.65 * uNight), 0.0, 1.0);
        if (nightStorm < 0.01) discard;

        vec2 uv = vUv;
        // 顺暴风向左（-X）翻涌的厚重墨蓝雷暴积雨云
        vec2 q = vec2(uv.x * 5.2 + uFlowPhase * 0.14, uv.y * 3.1);
        float n1 = fbm(q);
        float n2 = fbm(q * 2.1 + vec2(uFlowPhase * 0.22, -uTime * 0.04) + vec2(n1 * 0.95, -n1 * 0.55));
        float stormCloud = smoothstep(0.24, 0.84, n1 * 0.55 + n2 * 0.45);

        // 垂直分区：高空深靛墨蓝雷暴穹顶 -> 中段雪峰冷银月辉透视带 -> 底部深蓝暗云海
        float upperSky = smoothstep(0.54, 0.92, uv.y);
        float lowerSea = 1.0 - smoothstep(0.18, 0.46, uv.y);
        float mountainBand = smoothstep(0.36, 0.48, uv.y) * (1.0 - smoothstep(0.54, 0.72, uv.y));

        // 精准覆盖原图左侧白昼烈日区 (uv ~ 0.25, 0.48)，彻底消灭夜暴下的太阳光斑穿帮！
        vec2 sunDiff = (uv - vec2(0.25, 0.48)) * vec2(1.0, 2.2);
        float sunCover = exp(-dot(sunDiff, sunDiff) * 26.0);

        // 顶部正中风暴眼漩涡中心与外围气旋云环（彻底遮盖原手绘暖黄霞云，避免夜暴下混出偏脏土黄/棕褐云环！）
        vec2 eyeVec = (uv - vec2(0.51, 0.79)) * vec2(1.18, 2.08);
        float eyeR = length(eyeVec);
        float eyeAng = atan(eyeVec.y, eyeVec.x);
        float eyeCore = exp(-eyeR * eyeR * 20.0);
        float eyeRingBand = smoothstep(0.16, 0.36, eyeR) * (1.0 - smoothstep(0.56, 0.96, eyeR));
        float eyeSwirl = 0.5 + 0.5 * sin(eyeAng * 4.0 + eyeR * 12.0 - uFlowPhase * 0.85 + n1 * 2.8);
        float eyeBandCloud = smoothstep(0.28, 0.86, n2 * 0.58 + eyeSwirl * 0.42) * eyeRingBand;

        // 深靛墨蓝雷暴夜空底色 + 翻涌暗云
        vec3 col = mix(uSkyMidCol, uSkyTopCol, upperSky);
        col = mix(col, uCloudDarkCol, stormCloud * (0.60 + 0.28 * uStorm));

        // 漩涡外围云环校色为纯净冷银蓝 / 冰晶青（绝无土黄/棕褐偏色！）
        vec3 pureSilverBlue = vec3(0.56, 0.78, 0.96);
        col = mix(col, pureSilverBlue * 0.56 + uSkyMidCol * 0.44, eyeBandCloud * 0.74);

        // 冷银月光与冰青轮廓光沿雪峰带与风暴眼漩涡云环轻柔勾勒
        float ridgeRim = mountainBand * smoothstep(0.46, 0.88, n2) * (0.42 + 0.28 * uNight);
        float eyeRim = eyeBandCloud * smoothstep(0.44, 0.90, eyeSwirl * 0.65 + n1 * 0.35) * 0.52;
        col += uMoonRimCol * (ridgeRim * 0.48 + eyeRim * 0.62);
        col += uIceRimCol * (eyeRim * 0.46 + ridgeRim * 0.24 + eyeCore * 0.14);

        // 雷暴闪电瞬间云缝冰青暗闪
        float boltCell = smoothstep(0.58, 0.90, n2) * (upperSky + 0.35 * mountainBand);
        col += vec3(0.42, 0.82, 1.0) * uFlash * boltCell * 0.68;

        // 分区透明度：高空、漩涡外围云环与烈日区厚重校色覆盖，雪峰带半透明留出冷银雪峰轮廓
        float baseAlpha = 0.72 * upperSky + 0.54 * lowerSea + 0.28 * mountainBand;
        baseAlpha = mix(baseAlpha, 0.90, clamp(sunCover * 1.15, 0.0, 1.0));
        baseAlpha = mix(baseAlpha, 0.92, clamp(eyeRingBand * 0.88, 0.0, 0.92));
        baseAlpha += stormCloud * (0.20 + 0.12 * uStorm) * (1.0 - eyeCore * 0.45);
        baseAlpha -= eyeCore * 0.12;

        float edgeFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x);
        float alpha = clamp(baseAlpha * edgeFade * nightStorm, 0.0, 0.95);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 7.2, zPos);
  mesh.renderOrder = -1;
  return { mesh, mat };
}

/**
 * 高空风暴眼星环辉光（Additive GLSL：外环冰青气旋 + 内环香槟金星轨，中心通透不遮背景）
 */
function createStormEyeStarHalo(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(52, 34, 1, 1));
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.58 },
      uFlash: { value: 0 },
      uCyanCol: { value: new THREE.Color(0x7dd3fc) },
      uGoldCol: { value: new THREE.Color(0xf4d58d) },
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
      uniform float uIntensity;
      uniform float uFlash;
      uniform vec3 uCyanCol;
      uniform vec3 uGoldCol;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);

        // 主风暴眼发光气旋环（中心 r < 0.34 保持完全澄明）
        float outerRing = exp(-pow((r - 0.68) * 7.2, 2.0));
        float innerGoldRing = exp(-pow((r - 0.48) * 14.5, 2.0));
        float fineTrack = exp(-pow((r - 0.58) * 26.0, 2.0)) * (0.55 + 0.45 * sin(a * 16.0 - uTime * 1.4));

        // 螺旋疾风流光弧
        float spiral = 0.5 + 0.5 * sin(a * 5.0 + r * 11.0 - uTime * 0.95);
        float ribbon = smoothstep(0.38, 0.88, spiral) * outerRing;

        // 12 枚高空星环节点微芒
        float nodes = pow(max(0.0, cos(a * 6.0 - uTime * 0.25)), 16.0)
                    * exp(-pow((r - 0.58) * 16.0, 2.0));

        vec3 col = uCyanCol * (outerRing * 0.42 + ribbon * 0.72 + fineTrack * 0.38)
                 + uGoldCol * (innerGoldRing * 0.68 + nodes * 1.15);
        col += vec3(0.82, 0.96, 1.0) * uFlash * (outerRing + innerGoldRing) * 0.45;

        float edgeFade = 1.0 - smoothstep(0.76, 1.0, r);
        float alpha = clamp(
          (outerRing * 0.36 + ribbon * 0.42 + innerGoldRing * 0.52 + fineTrack * 0.24 + nodes * 0.55)
          * edgeFade * uIntensity,
          0.0,
          0.90
        );
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 15.8, -26.5);
  mesh.rotation.x = Math.PI * 0.36;
  return { mesh, mat };
}

/**
 * 苍穹风暴眼远天星芒与浮空遗迹微光粒子（GLSL Points，冰青 + 香槟金闪烁）
 */
function createCelestialStormStars(THREE, tracker, rng) {
  const total = 156;
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cIce = new THREE.Color(0x9ee8ff);
  const cAqua = new THREE.Color(0x67f5e8);
  const cGold = new THREE.Color(0xf7dc92);
  const cPearl = new THREE.Color(0xf4faff);
  const tmp = new THREE.Color();

  for (let i = 0; i < total; i++) {
    if (i < 72) {
      // 环绕高空风暴眼星环的璀璨星点
      const ang = (i / 72) * Math.PI * 2 + (rng() - 0.5) * 0.18;
      const radX = 12.5 + rng() * 19.0;
      const radY = 5.5 + rng() * 9.5;
      positions[i * 3] = Math.cos(ang) * radX;
      positions[i * 3 + 1] = 15.2 + Math.sin(ang) * radY;
      positions[i * 3 + 2] = -28.0 - rng() * 9.0;
    } else {
      // 远天苍穹与左右浮空遗迹周边的星辉微芒
      const side = i % 2 === 0 ? -1 : 1;
      positions[i * 3] = side * (16.0 + rng() * 28.0);
      positions[i * 3 + 1] = 4.5 + rng() * 18.5;
      positions[i * 3 + 2] = -29.0 - rng() * 10.5;
    }

    const pick = rng();
    if (pick < 0.36) tmp.copy(cIce);
    else if (pick < 0.64) tmp.copy(cGold);
    else if (pick < 0.84) tmp.copy(cAqua);
    else tmp.copy(cPearl);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;

    sizes[i] = 5.0 + rng() * 9.5;
    phases[i] = rng() * Math.PI * 2;
    speeds[i] = 0.9 + rng() * 2.2;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.88 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.56 + 0.30 * sin(uTime * aSpeed + aPhase) + 0.14 * cos(uTime * aSpeed * 0.53 + aPhase * 1.9);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(14.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist) * (0.88 + 0.18 * vTwinkle), 2.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 26.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.40;
        float crossFlare = (exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 6.0) +
                            exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 6.0)) * 0.32;
        float alpha = clamp((core + halo + crossFlare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.95), core * 0.55);
        gl_FragColor = vec4(col * (1.0 + core * 0.35), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 云巅风神古祭坛远景增强入口
 * @param {object} THREE
 * @param {object} ctx
 * @param {object} built
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'wind_god_altar_far_layer';

  const rng = makeSeededRng(20260904);

  /* ==========================================================================
   * 1. 可逆掩隐与全景弧幕硬冲突的昏暗低模雷云筒壁（stormWall）、全部 5 座外围低模浮空残岛、
   *    全部低模悬浮碎岩块（skyBoulderSpecs）与几何占位远峰（atmosphericPeaks），
   *    让高清手绘雪峰与万丈云海 100% 澄明呈现，dispose() 100% 完整还原
   * ========================================================================== */
  const maskedFarObjs = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;

      const taggedFar = !!(obj.userData && obj.userData.farMaskTarget);

      const isDarkStormWall =
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'CylinderGeometry' &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radiusTop >= 35;

      const isRuinedFarIsland =
        obj.isGroup &&
        obj.position &&
        obj.position.z <= -20.5 &&
        Array.isArray(obj.children) &&
        obj.children.length >= 6;

      const isFarSkyBoulder =
        obj.isGroup &&
        obj.position &&
        obj.position.z <= -18.0 &&
        Array.isArray(obj.children) &&
        obj.children.some((c) => c && c.isMesh && c.geometry && (
          c.geometry.type === 'DodecahedronGeometry' ||
          c.geometry.type === 'IcosahedronGeometry'
        ));

      const isGeometricFarPeaks =
        obj.isGroup &&
        Array.isArray(obj.children) &&
        obj.children.length === 6 &&
        obj.children.every((c) => c && c.isMesh && c.renderOrder === -2);

      if (taggedFar || isDarkStormWall || isRuinedFarIsland || isFarSkyBoulder || isGeometricFarPeaks) {
        maskedFarObjs.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景远景弧幕（wind_god_altar_far.webp）
   *    精准匹配 camera { height: 5.5, dist: 17.6, fov: 44, lookY: 5.35 } 与 far 广角仰视：
   *    z = -43.5, curveRadius = 64（共享同心弧心 ARC_CENTER_Z = +20.5）
   *    width = 128, height = 54, y = 7.2 → 下沿深入 y=-19.8 无穿帮，
   *    万丈云海地平线恰落于祭坛后缘 y≈1.5..3.5，风暴眼壮阔苍穹全景在 lookY=5.35 主视野中宏大铺陈！
   * ========================================================================== */
  const ARC_CENTER_Z = 20.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 7.2, -43.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/wind_god_altar_far.webp',
    fallbackType: 'storm',
    width: 128,
    height: 54,
    curveRadius: ARC_CENTER_Z - (-43.5),
    fog: false,
    opacity: 0.99,
    tint: 0x1a315a,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.22,
    parallax: 0.10,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  // 同心弧面「深靛雷暴夜空暗云与冷银月辉雪峰轮廓罩层」（彻底修复 night + storm 晴空穿帮！）
  const nightStormOverlay = createNightStormSkyOverlay(THREE, tracker, ARC_CENTER_Z);
  group.add(nightStormOverlay.mesh);

  /* ==========================================================================
   * 3. 翻涌万丈云海远景弧带 + 祭坛边缘 z = -22..-8 无缝银蓝云雾衔接待（GLSL Shader 涡流涌动）
   *    明亮通透银白/冰青/香槟暖霞配色，将浮空祭坛边缘丝滑融进 wind_god_altar_far.webp 手绘云海，
   *    绝不挡死风暴眼核心与左右手绘雪峰！
   * ========================================================================== */
  const cloudBands = [
    // 远景云海地平线涌动弧带
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -38.8,
      yPos: -0.6,
      width: 118,
      height: 15.5,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.10,
      scaleX: 5.2,
      scaleY: 2.4,
      swirlAmp: 0.44,
      baseOpacity: 0.48,
      crestBias: 0.48,
      isUpperCirrus: false,
      parallax: 0.22,
    }),
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -31.8,
      yPos: -2.0,
      width: 102,
      height: 11.4,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.15,
      scaleX: 6.2,
      scaleY: 2.7,
      swirlAmp: 0.48,
      baseOpacity: 0.44,
      crestBias: 0.50,
      isUpperCirrus: false,
      parallax: 0.15,
    }),
    // 祭坛外缘至远景过渡区（z = -21.5 / -15.4 / -9.8）三层银蓝翻涌云雾带，彻底消除海天/悬崖暗缝
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -21.5,
      yPos: -1.75,
      width: 86,
      height: 8.4,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.17,
      scaleX: 6.8,
      scaleY: 2.8,
      swirlAmp: 0.46,
      baseOpacity: 0.48,
      crestBias: 0.46,
      isUpperCirrus: false,
      parallax: 0.11,
    }),
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -15.4,
      yPos: -2.25,
      width: 74,
      height: 6.8,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.20,
      scaleX: 7.4,
      scaleY: 3.0,
      swirlAmp: 0.42,
      baseOpacity: 0.44,
      crestBias: 0.48,
      isUpperCirrus: false,
      parallax: 0.08,
    }),
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -9.8,
      yPos: -2.65,
      width: 60,
      height: 5.2,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.23,
      scaleX: 8.0,
      scaleY: 3.2,
      swirlAmp: 0.36,
      baseOpacity: 0.38,
      crestBias: 0.52,
      isUpperCirrus: false,
      parallax: 0.05,
    }),
    // 高空风暴眼外缘卷云弧带（正中保持完全澄明）
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -36.8,
      yPos: 19.2,
      width: 114,
      height: 10.6,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.13,
      scaleX: 4.8,
      scaleY: 2.2,
      swirlAmp: 0.36,
      baseOpacity: 0.30,
      crestBias: 0.56,
      isUpperCirrus: true,
      parallax: 0.19,
    }),
  ];
  for (let i = 0; i < cloudBands.length; i++) {
    group.add(cloudBands[i].mesh);
  }

  /* ==========================================================================
   * 4. 高空风暴眼星环辉光 & 苍穹星芒粒子（已彻底移除旧 6 边圆锥残塔，让手绘雪峰壮阔无遮）
   * ========================================================================== */
  const stormHalo = createStormEyeStarHalo(THREE, tracker);
  group.add(stormHalo.mesh);

  const stormStars = createCelestialStormStars(THREE, tracker, rng);
  group.add(stormStars.points);

  /* ==========================================================================
   * 5. 动态实时更新循环 update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -10.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 10.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 昼夜与风暴分层调色板（night + storm 严格呈现深靛墨蓝雷暴夜空与纯净冷银蓝/冰晶青云环，杜绝土黄棕褐！）
  const cDayBackdrop = new THREE.Color(0xf6fbff);
  const cDuskBackdrop = new THREE.Color(0xffecd4);
  const cNightBackdrop = new THREE.Color(0x1d3f7a);
  const cNightStormBackdrop = new THREE.Color(0x0d224b);
  const cFogDay = new THREE.Color(0xdff1ff);
  const cFogDusk = new THREE.Color(0xdfb8b4);
  const cFogNight = new THREE.Color(0x163060);
  const cFlash = new THREE.Color(0x88d4f8);

  const cCloudShadDay = new THREE.Color(0x6398d4);
  const cCloudShadDusk = new THREE.Color(0x6a5c9a);
  const cCloudShadNight = new THREE.Color(0x091632);
  const cCloudShadStorm = new THREE.Color(0x061026);

  const cCloudMidDay = new THREE.Color(0xbce4fc);
  const cCloudMidDusk = new THREE.Color(0xd2bce8);
  const cCloudMidNight = new THREE.Color(0x173566);
  const cCloudMidStorm = new THREE.Color(0x102750);

  const cCloudCrestDay = new THREE.Color(0xf4faff);
  const cCloudCrestDusk = new THREE.Color(0xfff1dc);
  const cCloudCrestNight = new THREE.Color(0x7eb6e6);
  const cCloudCrestStorm = new THREE.Color(0x68a4dc);

  const cCloudGoldDay = new THREE.Color(0xffe9b5);
  const cCloudGoldDusk = new THREE.Color(0xffcd8a);
  const cCloudGoldNight = new THREE.Color(0x52d6ff);

  const cHaloRingDay = new THREE.Color(0xf4d58d);
  const cHaloRingNight = new THREE.Color(0xaad8ff);
  const cHaloCyanNight = new THREE.Color(0x5ce1ff);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpColC = new THREE.Color();
  const tmpColD = new THREE.Color();
  let overlayFlowPhase = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor ?? 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0.25, e.windStrength ?? 0.78);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const storm = THREE.MathUtils.clamp(rain * 0.65 + fog * 0.35 + Math.max(0, wind - 0.55) * 0.55, 0, 1);

    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !safeDt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.0));
    }

    // 1. 全景弧幕视差与真实昼夜/风暴融色（night + storm 彻底压暗告别晴空白昼灯箱！）
    backdropPivot.position.x = smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.76);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.94);
      if (storm > 0.01) tmpColA.lerp(cNightStormBackdrop, storm * (0.35 + 0.55 * night));

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.80);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.92);

      const hazeMix = Math.min(0.42, fog * 0.26 + rain * 0.16);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.22);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.72 + sun * 0.06;
      const duskLit = 0.64;
      const nightLit = THREE.MathUtils.lerp(0.28, 0.18, storm);
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - storm * (1.0 - night) * 0.24);
      backdrop.material.emissiveIntensity = Math.min(0.82, emit + lightning * 0.20);
    }

    // 1b. 更新深靛雷暴夜空暗云与冷银月辉雪峰轮廓罩层
    overlayFlowPhase += safeDt * 0.18 * (0.65 + wind * 1.1);
    const ou = nightStormOverlay.mat.uniforms;
    ou.uTime.value = elapsed;
    ou.uFlowPhase.value = overlayFlowPhase;
    ou.uNight.value = night;
    ou.uStorm.value = storm;
    ou.uFlash.value = lightning;
    nightStormOverlay.mesh.position.x = smoothCamX * 0.22;
    nightStormOverlay.mesh.visible = (night > 0.02 || storm > 0.15);

    // 2. 六层万丈云海与高空卷云弧带动态涌动（统一向左顺风翻涌 + 夜暴墨蓝深暗配色）
    tmpColA.copy(cCloudShadDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudShadDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cCloudShadNight, night * 0.94);
    if (storm > 0.01) tmpColA.lerp(cCloudShadStorm, storm * (0.35 + 0.55 * night));

    tmpColB.copy(cCloudMidDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudMidDusk, dusk * 0.85);
    if (night > 0.01) tmpColB.lerp(cCloudMidNight, night * 0.94);
    if (storm > 0.01) tmpColB.lerp(cCloudMidStorm, storm * (0.35 + 0.55 * night));

    tmpColC.copy(cCloudCrestDay);
    if (dusk > 0.01) tmpColC.lerp(cCloudCrestDusk, dusk * 0.82);
    if (night > 0.01) tmpColC.lerp(cCloudCrestNight, night * 0.94);
    if (storm > 0.01) tmpColC.lerp(cCloudCrestStorm, storm * (0.30 + 0.55 * night));

    tmpColD.copy(cCloudGoldDay);
    if (dusk > 0.01) tmpColD.lerp(cCloudGoldDusk, dusk * 0.85);
    if (night > 0.01) tmpColD.lerp(cCloudGoldNight, night * 0.96);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.phase += safeDt * cb.speed * (0.65 + wind * 1.15);
      const u = cb.mat.uniforms;
      u.uTime.value = elapsed;
      u.uFlowPhase.value = cb.phase;
      u.uFlash.value = lightning;
      u.uShadowCol.value.copy(tmpColA);
      u.uMidCol.value.copy(tmpColB);
      u.uCrestCol.value.copy(tmpColC);
      u.uRimGoldCol.value.copy(tmpColD);
      u.uOpacity.value = THREE.MathUtils.clamp(
        cb.baseOpacity * (0.94 + fog * 0.25 + rain * 0.16 + night * 0.12) + lightning * 0.10,
        0.20,
        0.82
      );
      cb.mesh.position.x = smoothCamX * cb.parallax;
      cb.mesh.position.y = cb.baseY + Math.sin(elapsed * 0.35 + i * 1.7) * 0.16;
    }

    // 3. 高空风暴眼星环辉光呼吸脉动 + 夜暴纯净冷银蓝/冰晶青校色（彻底杜绝漩涡外环偏土黄棕褐！）
    stormHalo.mat.uniforms.uTime.value = elapsed;
    stormHalo.mat.uniforms.uFlash.value = lightning;
    stormHalo.mat.uniforms.uCyanCol.value.copy(cHaloCyanNight);
    stormHalo.mat.uniforms.uGoldCol.value.copy(cHaloRingDay).lerp(cHaloRingNight, Math.min(1.0, night * 0.95 + storm * 0.35));
    stormHalo.mat.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.32 + dusk * 0.10 + night * 0.14 + lightning * 0.16) * (0.94 + 0.06 * Math.sin(elapsed * 1.4)),
      0.22,
      0.56
    );
    stormHalo.mesh.position.x = smoothCamX * 0.16;
    stormHalo.mesh.rotation.z = elapsed * 0.045;

    // 4. 苍穹星芒闪烁
    stormStars.material.uniforms.uTime.value = elapsed;
    stormStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.30 + dusk * 0.22 + night * 0.42 + lightning * 0.14) * (1.0 - fog * 0.32),
      0.20,
      0.78
    );
  }

  function dispose() {
    for (let i = 0; i < maskedFarObjs.length; i++) {
      try {
        maskedFarObjs[i].obj.visible = maskedFarObjs[i].prevVisible;
      } catch (_) {}
    }
    maskedFarObjs.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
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
 * js/world3d/layers/wind_god_altar/near.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 前景框景与中景神殿精修层
 *
 * 严格遵循零 import、零新增 PointLight、纯 LF、绝不污染共享 worldTex 贴图、严防遮挡 4 机位铁律：
 *   1. 可逆替换粗糙占位（dispose() 100% 复原）：
 *      - 隐藏原景 6 座硬圆锥火焰火盆，原位精建雪瓷香槟金车床莲座灵火火盆 + GLSL 流动双色青金灵焰
 *      - 隐藏前缘 3 块粗方压边盒，原位精建风蚀斜角雕纹崖边护石
 *   2. R2 电影级前景框景（z >= 3.35 > walkBounds.maxZ + 0.75，严守左右外翼 |x| >= 7.4，零遮挡中央与 4 机位）：
 *      - 左右风蚀古神石拱翼（简洁无多余突兀圆箍与十二面体碎石块）+ 24 面真凹槽古典残柱鼓石
 *      - 4 道极纤细高斯羽化半透明淡青丝缕气流带（零粗水管，严格避开石拱柱体）
 *   3. R3 中景祭坛神柱与古石台立面精雕：
 *      - 沿后弧 8 根希腊科林斯神柱间改建通透低矮古典大理石雕栏护槛（彻底移除与希腊柱冲突的尖顶哥特拱）
 *      - 4 面悬于完整主柱、迎风顺流翻卷 38°–52° 的天翼风纹神殿绸幡（无中世纪十字盾、无独立落地旗杆）
 *   4. R4 全景建筑/仪器全量接触阴影贴花（零暗黑油斑水洼贴花）
 *   5. R7 螺旋升腾的冰青与香槟金体积魔力光尘（H.createSunbeamDustMotes）
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'wind_god_altar_near_layer';

  const walkBounds =
    (sceneMeta && sceneMeta.walkBounds) ||
    (meta && meta.walkBounds) ||
    { minX: -16.5, maxX: 16.5, minZ: -2.4, maxZ: 2.5 };
  const fgEdgeZ = walkBounds.maxZ + 0.85; // 3.35，严格位于 walkBounds 前缘之外
  const ALTAR_Z = -4.2;

  // 精确匹配祭坛圆盘 (y=0.004)、滑翔断台 (y=0.0)、主走道 (y=-0.015) 与两侧断桥 (y=-0.01) 地表高度，杜绝悬浮与 Z-fighting
  function getSurfaceY(x, z) {
    const dx = x;
    const dz = z - ALTAR_Z;
    if (dx * dx + dz * dz <= 8.30 * 8.30) return 0.004;
    if (x >= 8.2 && x <= 11.4 && z >= -0.05 && z <= 3.35) return 0.0;
    if (Math.abs(x) <= 10.4 && z >= -2.55 && z <= 2.65) return -0.015;
    return -0.010;
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁放进 tracker.tex()！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 哑光古雪瓷白石 / 风化圣石 / 崖岩 / 香槟古铜 / 克制冰青符文材质（干石 roughness 0.72~0.86，严禁死白过曝！）
  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f4,
    bumpMap: bumpAshlar,
    bumpScale: 0.032,
    roughnessMap: roughAshlar,
    roughness: 0.74,
    metalness: 0.04,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb4c6dc,
    bumpMap: bumpAshlar,
    bumpScale: 0.038,
    roughnessMap: roughAshlar,
    roughness: 0.82,
    metalness: 0.04,
  }));

  const cliffRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x738aa8,
    bumpMap: bumpAshlar,
    bumpScale: 0.040,
    roughnessMap: roughAshlar,
    roughness: 0.88,
    metalness: 0.04,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb96c,
    bumpMap: bumpIron,
    bumpScale: 0.014,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.78,
  }));

  const bronzeFiligreeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6a6152,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.44,
    metalness: 0.76,
  }));

  const iceRuneGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ceeff,
    emissive: new THREE.Color(0x4ce8ff),
    emissiveIntensity: 0.76,
    roughness: 0.24,
    metalness: 0.16,
  }));

  const goldRuneGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4e3b2,
    emissive: new THREE.Color(0xe6be68),
    emissiveIntensity: 0.72,
    roughness: 0.26,
    metalness: 0.22,
  }));

  const emberCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a5cc8,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.56,
    roughness: 0.68,
    metalness: 0.08,
  }));

  // 精细凹槽石雕 + 风化做旧 PBR 纹理套组（专供 6 尊火盆高脚石座，告别光滑白塑料高脚杯！）
  function createFlutedBrazierPedestalPbr() {
    const sz = 256;
    const hash2 = (ix, iy, sd) => {
      let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(sd, 1442695041);
      n = (n ^ (n >>> 13)) >>> 0;
      n = Math.imul(n, 1274126177) >>> 0;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };
    const tNoise = (u, v, p, sd) => {
      const x = ((u % 1) + 1) % 1 * p;
      const y = ((v % 1) + 1) % 1 * p;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const x1 = (x0 + 1) % p;
      const y1 = (y0 + 1) % p;
      const fx = x - x0;
      const fy = y - y0;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      return (hash2(x0, y0, sd) + (hash2(x1, y0, sd) - hash2(x0, y0, sd)) * sx) * (1 - sy)
           + (hash2(x0, y1, sd) + (hash2(x1, y1, sd) - hash2(x0, y1, sd)) * sx) * sy;
    };
    const diff = new Uint8Array(sz * sz * 4);
    const rough = new Uint8Array(sz * sz * 4);
    const hBuf = new Float32Array(sz * sz);
    const flutes = 16;

    for (let y = 0; y < sz; y++) {
      const v = y / sz;
      // 中柱段 v ∈ [0.22, 0.78] 呈现清晰古典垂直凹槽，上下端呈现横向石雕线脚与底座风化积灰
      const fluteBand = Math.max(0.0, Math.min(1.0, Math.min((v - 0.18) / 0.08, (0.82 - v) / 0.08)));
      const baseGrime = Math.max(0.0, 1.0 - v / 0.24) * 0.14;
      const ringGroove = (Math.abs(v - 0.19) < 0.014 || Math.abs(v - 0.81) < 0.014) ? 0.55 : 1.0;

      for (let x = 0; x < sz; x++) {
        const u = x / sz;
        const fp = (u * flutes) % 1.0;
        let fluteCut = 0.0;
        if (fp > 0.14 && fp < 0.86) {
          fluteCut = Math.sin(((fp - 0.14) / 0.72) * Math.PI);
        }
        const grain = tNoise(u, v, 16, 4401) * 0.55 + tNoise(u, v, 32, 4457) * 0.30 + tNoise(u, v, 64, 4513) * 0.15;
        const hVal = Math.max(0.0, (0.62 - fluteCut * 0.36 * fluteBand) * ringGroove + (grain - 0.5) * 0.18);
        hBuf[y * sz + x] = hVal;

        // 冷调风化雪瓷灰白石（凹槽内沉入柔和蓝灰 AO 阴影，彻底消除白塑料高脚杯感！）
        const ao = 1.0 - fluteCut * 0.20 * fluteBand - baseGrime - (1.0 - ringGroove) * 0.26;
        const shade = (0.86 + grain * 0.16) * ao;
        const idx = (y * sz + x) * 4;
        diff[idx] = Math.max(0, Math.min(255, Math.round(202 * shade)));
        diff[idx + 1] = Math.max(0, Math.min(255, Math.round(212 * shade)));
        diff[idx + 2] = Math.max(0, Math.min(255, Math.round(226 * shade)));
        diff[idx + 3] = 255;

        const rghByte = Math.max(212, Math.min(250, Math.round((0.86 + (1.0 - grain) * 0.10 + fluteCut * 0.04 * fluteBand) * 255)));
        rough[idx] = rghByte;
        rough[idx + 1] = rghByte;
        rough[idx + 2] = rghByte;
        rough[idx + 3] = 255;
      }
    }

    const norm = new Uint8Array(sz * sz * 4);
    const strength = 3.6;
    for (let y = 0; y < sz; y++) {
      const ym = Math.max(0, y - 1);
      const yp = Math.min(sz - 1, y + 1);
      for (let x = 0; x < sz; x++) {
        const xm = (x - 1 + sz) % sz;
        const xp = (x + 1) % sz;
        const gx = (hBuf[ym * sz + xp] + 2 * hBuf[y * sz + xp] + hBuf[yp * sz + xp])
                 - (hBuf[ym * sz + xm] + 2 * hBuf[y * sz + xm] + hBuf[yp * sz + xm]);
        const gy = (hBuf[yp * sz + xm] + 2 * hBuf[yp * sz + x] + hBuf[yp * sz + xp])
                 - (hBuf[ym * sz + xm] + 2 * hBuf[ym * sz + x] + hBuf[ym * sz + xp]);
        let nx = -gx * strength;
        let ny = -gy * strength;
        let nz = 1.0;
        const inv = 1.0 / Math.max(1e-5, Math.hypot(nx, ny, nz));
        nx *= inv; ny *= inv; nz *= inv;
        const idx = (y * sz + x) * 4;
        norm[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        norm[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        norm[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        norm[idx + 3] = 255;
      }
    }

    const map = tracker.tex(new THREE.DataTexture(diff, sz, sz, THREE.RGBAFormat));
    const normalMap = tracker.tex(new THREE.DataTexture(norm, sz, sz, THREE.RGBAFormat));
    const roughnessMap = tracker.tex(new THREE.DataTexture(rough, sz, sz, THREE.RGBAFormat));
    if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
    [map, normalMap, roughnessMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.anisotropy = 16;
      t.needsUpdate = true;
    });
    return { map, normalMap, roughnessMap };
  }

  const brazierPedPbr = createFlutedBrazierPedestalPbr();
  const brazierPedStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: brazierPedPbr.map,
    normalMap: brazierPedPbr.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: brazierPedPbr.roughnessMap,
    roughness: 0.80,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));

  // 哑光锻打黑铁钵材质（内壁粗糙度 0.78 >= 0.70，彻底消除铁碗内壁镜面死白！）
  const brazierIronBowlMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x363d48,
    bumpMap: bumpIron,
    bumpScale: 0.028,
    roughnessMap: roughIron,
    roughness: 0.78,
    metalness: 0.42,
    envMapIntensity: 0.26,
  }));

  // 动画与可逆掩隐容器
  const maskedNearObjs = [];
  const windFlowShaders = [];
  const spiritFlameMats = [];
  const spiritHaloEntries = [];
  const bannerAnimators = [];
  const dustAnimators = [];

  /* ==========================================================================
   * 【零】可逆替换原场景粗糙硬圆锥火焰火盆（6 座）与前缘粗方石盒（3 块）
   *       原场景 2 盏 brazierLights 直接挂在 built.group 下，掩隐火盆组完全保留原有光源
   * ========================================================================== */
  const brazierXs = [-8.6, -5.0, -2.3, 2.3, 5.0, 8.6];
  if (built && built.group && Array.isArray(built.group.children)) {
    const topChildren = built.group.children;
    for (let i = 0; i < topChildren.length; i++) {
      const obj = topChildren[i];
      if (!obj || !obj.isGroup) continue;

      // 精确匹配 6 座原始硬圆锥火焰火盆组
      const px = obj.position.x;
      const pz = obj.position.z;
      const matchesBrazierPos = brazierXs.some(
        (bx) => Math.abs(px - bx) < 0.15 && Math.abs(pz - (-3.4 - Math.abs(bx) * 0.14)) < 0.15
      );
      if (
        matchesBrazierPos &&
        Array.isArray(obj.children) &&
        obj.children.some((c) => c.isMesh && c.geometry && c.geometry.type === 'ConeGeometry')
      ) {
        maskedNearObjs.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
        continue;
      }

      // 精确匹配 altarGroup 内前缘 z=2.72 的 3 块粗方压边盒
      if (Math.abs(px) < 0.01 && Math.abs(pz) < 0.01 && Array.isArray(obj.children) && obj.children.length > 20) {
        for (let j = 0; j < obj.children.length; j++) {
          const ch = obj.children[j];
          if (
            ch &&
            ch.isMesh &&
            ch.geometry &&
            ch.geometry.type === 'BoxGeometry' &&
            ch.position &&
            Math.abs(ch.position.z - 2.72) < 0.08 &&
            Math.abs(ch.position.y - 0.12) < 0.08
          ) {
            maskedNearObjs.push({ obj: ch, prevVisible: ch.visible });
            ch.visible = false;
          }
        }
      }
    }
  }

  // 共享精细古典 16 凹槽石雕火盆高脚底座（48 段周向 + 实体凹凸柱槽）+ 32 段锻打黑铁莲瓣钵
  function createFlutedBrazierPedGeo() {
    const profile = [
      [0.002, 0.00, 0.0],
      [0.42,  0.00, 0.0],
      [0.41,  0.08, 0.0],
      [0.37,  0.13, 0.0],
      [0.32,  0.18, 0.0],
      [0.25,  0.24, 0.45],
      [0.215, 0.34, 1.0],
      [0.235, 0.50, 1.0],
      [0.205, 0.64, 1.0],
      [0.23,  0.71, 0.45],
      [0.34,  0.79, 0.0],
      [0.35,  0.82, 0.0],
      [0.002, 0.82, 0.0],
    ];
    const flutes = 16;
    const radSegs = 48;
    const stride = radSegs + 1;
    const pos = [];
    const uv = [];
    const idx = [];

    for (let iy = 0; iy < profile.length; iy++) {
      const [baseR, py, fluteWeight] = profile[iy];
      const v = Math.max(0, Math.min(1, py / 0.82));
      for (let ix = 0; ix <= radSegs; ix++) {
        const u = ix / radSegs;
        const th = u * Math.PI * 2;
        const fp = (u * flutes) % 1.0;
        let groove = 0.0;
        if (fp > 0.15 && fp < 0.85) {
          groove = Math.sin(((fp - 0.15) / 0.70) * Math.PI);
        }
        const r = Math.max(0.002, baseR - groove * 0.018 * fluteWeight);
        pos.push(Math.cos(th) * r, py, Math.sin(th) * r);
        uv.push(u, v);
      }
    }
    for (let iy = 0; iy < profile.length - 1; iy++) {
      for (let ix = 0; ix < radSegs; ix++) {
        const a = iy * stride + ix;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  const brazierPedGeo = createFlutedBrazierPedGeo();

  const brazierBowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.78),
    new THREE.Vector2(0.24, 0.80),
    new THREE.Vector2(0.46, 0.96),
    new THREE.Vector2(0.50, 1.06),
    new THREE.Vector2(0.42, 1.08),
    new THREE.Vector2(0.32, 0.94),
    new THREE.Vector2(0.002, 0.90),
  ], 32));

  const brazierCollarGeo = tracker.geo(new THREE.TorusGeometry(0.465, 0.024, 8, 24));
  const brazierLowRingGeo = tracker.geo(new THREE.TorusGeometry(0.39, 0.018, 8, 22));
  const brazierBaseRingGeo = tracker.geo(new THREE.TorusGeometry(0.35, 0.020, 8, 20));
  // 敞口外扩莲花护爪（由钵口 r=0.44 向外上方优雅翻卷至 r=0.61, y=1.24，绝不封顶交叉穿焰！）
  const brazierGuardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.41, 0.96, 0),
    new THREE.Vector3(0.50, 1.07, 0),
    new THREE.Vector3(0.58, 1.18, 0),
    new THREE.Vector3(0.61, 1.24, 0),
  ]);
  const brazierGuardGeo = tracker.geo(new THREE.TubeGeometry(brazierGuardCurve, 12, 0.017, 6, false));
  const brazierClawTipGeo = tracker.geo(new THREE.SphereGeometry(0.028, 8, 8));

  // 三片轻盈交错星形曲面（60° 均分 + 柔和灵焰轮廓，完全收束于敞口之内 r <= 0.30 < 0.44 零互插！）
  function buildLayeredFlameGeo() {
    const planes = [];
    for (let k = 0; k < 3; k++) {
      const p = new THREE.PlaneGeometry(0.58, 0.96, 6, 14);
      p.translate(0, 0.44, 0);
      p.rotateY((k / 3) * Math.PI);
      planes.push(p);
    }
    let totalVerts = 0;
    let totalIdx = 0;
    planes.forEach((p) => {
      totalVerts += p.attributes.position.count;
      totalIdx += p.index.count;
    });
    const mPos = new Float32Array(totalVerts * 3);
    const mUv = new Float32Array(totalVerts * 2);
    const mIdx = new Uint16Array(totalIdx);
    let vOff = 0;
    let iOff = 0;
    planes.forEach((p) => {
      mPos.set(p.attributes.position.array, vOff * 3);
      mUv.set(p.attributes.uv.array, vOff * 2);
      const idxArr = p.index.array;
      for (let j = 0; j < idxArr.length; j++) mIdx[iOff + j] = idxArr[j] + vOff;
      vOff += p.attributes.position.count;
      iOff += idxArr.length;
      p.dispose();
    });
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(mUv, 2));
    geo.setIndex(new THREE.BufferAttribute(mIdx, 1));
    return geo;
  }
  const spiritFlameGeo = buildLayeredFlameGeo();

  function createSpiritFlameMat(phase) {
    // 严格防过曝控光：底端压低亮度起燃（深皇家蓝 #1658EB -> 冰晶青 #38D9FF -> 柔青顶），向 -X（左下）轻盈迎风倾斜与 4 面旗帜统一！
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: phase },
        uWind: { value: 0.78 },
        uEmissiveScale: { value: 0.76 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uWind;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float h = clamp(uv.y, 0.0, 1.0);
          float bend = pow(h, 1.25);
          float sway = sin(uTime * 5.8 + h * 4.8 + uPhase) * 0.068 * h * h;
          // 与 4 面柱旗与暴风雨丝完全同向：向 -X（左下）轻盈迎风斜曳
          float gust = (0.145 + uWind * 0.165) * bend;
          p.x += sway - gust;
          p.y -= 0.048 * bend * (0.60 + uWind * 0.50);
          p.z += cos(uTime * 4.9 + h * 4.0 + uPhase) * 0.044 * h * h;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uEmissiveScale;
        varying vec2 vUv;
        void main() {
          vec2 uv = vUv;
          float cx = (uv.x - 0.5) * 2.0;
          // 多频轻盈焰舌剪影（外舌摇曳分叉 + 顺风尖顶轻扬，杜绝柱状白炽灯管）
          float w1 = sin(uv.y * 8.5 - uTime * 7.6 + uPhase) * 0.16;
          float w2 = cos(uv.y * 15.0 - uTime * 10.8 + uPhase * 1.9) * 0.08;
          float shiftX = cx - (w1 * 0.55 + w2 * 0.45) * pow(uv.y, 0.9);
          float halfW = mix(0.66, 0.04, pow(uv.y, 0.78)) + abs(w2) * 0.34 * (1.0 - uv.y * 0.4);
          float radial = 1.0 - smoothstep(halfW * 0.22, max(0.05, halfW), abs(shiftX));
          // 焰舌顶部轻盈分叉缺口
          float lick = 0.78 + 0.22 * sin(cx * 5.2 + uv.y * 11.0 - uTime * 9.0 + uPhase);
          float vMask = smoothstep(0.0, 0.16, uv.y) * (1.0 - smoothstep(0.60, 0.98, uv.y / lick));

          float coreFactor = smoothstep(0.50, 0.0, abs(shiftX) / max(0.08, halfW)) * smoothstep(0.18, 0.52, uv.y) * (1.0 - smoothstep(0.55, 0.92, uv.y));
          float heightGrad = smoothstep(0.08, 0.68, uv.y);

          // 深皇家蓝 #1658EB -> 冰晶青 #38D9FF -> 柔青顶 #8EEBFF（底端显式压暗彻底杜绝死白过曝！）
          vec3 baseRoyalBlue = vec3(0.086, 0.345, 0.922);
          vec3 midIceCyan    = vec3(0.220, 0.851, 1.000);
          vec3 tipSoftCyan   = vec3(0.557, 0.922, 1.000);
          vec3 col = mix(baseRoyalBlue, midIceCyan, heightGrad);
          col = mix(col, tipSoftCyan, smoothstep(0.52, 0.96, uv.y) * 0.68 + coreFactor * 0.36);

          // 火焰底端压低亮度避免三片交叠烧白
          float baseDim = mix(0.52, 1.0, smoothstep(0.0, 0.32, uv.y));
          col *= baseDim * clamp(uEmissiveScale, 0.45, 0.82);

          float flicker = 0.86 + 0.10 * sin(uTime * 9.5 + uPhase);
          float alpha = clamp(radial * vMask * flicker * 0.78, 0.0, 0.76);
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    mat.userData.isBrazierFlame = true;
    mat.userData.emissiveIntensity = 0.76;
    spiritFlameMats.push(mat);
    return mat;
  }

  brazierXs.forEach((bx, idx) => {
    const bz = -3.4 - Math.abs(bx) * 0.14;
    const bg = new THREE.Group();
    bg.name = `wind_altar_brazier_${idx}`;
    bg.position.set(bx, getSurfaceY(bx, bz), bz);

    const ped = new THREE.Mesh(brazierPedGeo, brazierPedStoneMat);
    ped.name = `brazier_pedestal_${idx}`;
    ped.castShadow = true;
    ped.receiveShadow = true;
    const bowl = new THREE.Mesh(brazierBowlGeo, brazierIronBowlMat);
    bowl.name = `brazier_iron_bowl_${idx}`;
    bowl.castShadow = true;
    bowl.receiveShadow = true;

    const collar = new THREE.Mesh(brazierCollarGeo, champagneGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 1.04;
    const lowRing = new THREE.Mesh(brazierLowRingGeo, champagneGoldMat);
    lowRing.rotation.x = Math.PI * 0.5;
    lowRing.position.y = 0.90;
    const baseRing = new THREE.Mesh(brazierBaseRingGeo, champagneGoldMat);
    baseRing.rotation.x = Math.PI * 0.5;
    baseRing.position.y = 0.16;

    // 8 道镂空雕花青铜/秘银立肋与符文腰饰（严格包覆钵体外缘 r >= 0.44 零穿焰，呈现精细雕镂火盆质感！）
    const filigreeRibGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.24, 6));
    const runeStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.026, 0));
    for (let f = 0; f < 8; f++) {
      const fa = (f / 8) * Math.PI * 2;
      const fRib = new THREE.Mesh(filigreeRibGeo, champagneGoldMat);
      fRib.position.set(Math.cos(fa) * 0.455, 0.96, Math.sin(fa) * 0.455);
      fRib.rotation.order = 'YXZ';
      fRib.rotation.y = -fa;
      fRib.rotation.z = -0.34;
      const stud = new THREE.Mesh(runeStudGeo, f % 2 === 0 ? emberCoreMat : champagneGoldMat);
      stud.position.set(Math.cos(fa) * 0.472, 1.04, Math.sin(fa) * 0.472);
      bg.add(fRib, stud);
    }

    // 4 道敞口外扩雕花黄铜护爪（完全向外敞开，零顶部交叉架穿焰！）
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(brazierGuardGeo, champagneGoldMat);
      rib.rotation.y = a;
      const tip = new THREE.Mesh(brazierClawTipGeo, champagneGoldMat);
      tip.position.set(Math.cos(a) * 0.61, 1.24, -Math.sin(a) * 0.61);
      bg.add(rib, tip);
    }

    // 钵心克制冰晶炭芯 + 多层轻盈灵火 + 微弱冰青辉晕（彻底清零死白过曝！）
    const ember = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.14, 1)), emberCoreMat);
    ember.scale.set(1.15, 0.50, 1.15);
    ember.position.y = 0.96;

    const flameMat = createSpiritFlameMat(idx * 1.37);
    const flame = new THREE.Mesh(spiritFlameGeo, flameMat);
    flame.name = `brazier_flame_${idx}`;
    flame.position.y = 0.97;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0x38b8ff,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(-0.08, 1.32, 0);
    halo.scale.set(1.26, 1.26, 1);
    spiritHaloEntries.push({ mat: haloMat, sprite: halo, phase: idx * 1.2 });

    bg.add(
      ped,
      bowl,
      collar,
      lowRing,
      baseRing,
      ember,
      flame,
      halo,
      H.createContactShadowDecal(tracker, { w: 1.28, d: 1.28, opacity: 0.42, y: 0.010 })
    );
    group.add(bg);
  });

  // 替换前缘 3 块粗方压边盒为精雕倒角梯形雪瓷崖边护石（ExtrudeGeometry 取代 6 边圆筒！）
  const curbProfileShape = new THREE.Shape();
  curbProfileShape.moveTo(-0.24, 0.0);
  curbProfileShape.lineTo(0.24, 0.0);
  curbProfileShape.lineTo(0.18, 0.24);
  curbProfileShape.lineTo(-0.18, 0.24);
  curbProfileShape.closePath();
  const cliffCurbGeo = tracker.geo(new THREE.ExtrudeGeometry(curbProfileShape, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  cliffCurbGeo.rotateY(Math.PI * 0.5);
  cliffCurbGeo.translate(-0.78, 0, 0);
  const curbBolsterGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.29, 0.46));
  [-12.4, -7.8, 12.6].forEach((fx, idx) => {
    const cg = new THREE.Group();
    cg.position.set(fx, -0.01, 2.72);
    cg.rotation.y = (idx - 1) * 0.16;
    const stone = new THREE.Mesh(cliffCurbGeo, weatheredStoneMat);
    stone.castShadow = true;
    stone.receiveShadow = true;
    const capSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.055, 0.42)), porcelainStoneMat);
    capSlab.position.y = 0.265;
    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.032, 0.10)), champagneGoldMat);
    trim.position.set(0, 0.30, 0);
    [-0.78, 0.78].forEach((bx) => {
      const bol = new THREE.Mesh(curbBolsterGeo, porcelainStoneMat);
      bol.position.set(bx, 0.145, 0);
      cg.add(bol);
    });
    cg.add(stone, capSlab, trim, H.createContactShadowDecal(tracker, { w: 1.92, d: 0.68, opacity: 0.36, y: 0.012, shape: 'rect' }));
    group.add(cg);
  });

  /* ==========================================================================
   * 【一】R2：电影级前景框景 — 残破古神石拱、真凹槽古典残柱鼓石与高斯羽化细风丝
   *       经 4 机位精确视锥验算：x = ±8.65, z = 5.15 仅在 hero/far 极左右边缘构图，
   *       彻底删除突兀白圆箍、低模十二面体石骰与粗塑胶水管！
   * ========================================================================== */
  const cliffPierGeo = tracker.geo(new THREE.ConeGeometry(1.65, 3.8, 10));
  cliffPierGeo.rotateX(Math.PI);

  // 真凹槽古典风化大理石残柱鼓石几何工厂（14 道凹槽 + 上下微斜风蚀端面，零粗陋 10 边圆柱）
  function createFlutedRuinDrumGeo(rTop, rBot, height, flutes = 14) {
    const radSegs = flutes * 3;
    const stride = radSegs + 1;
    const hSegs = 6;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let iy = 0; iy <= hSegs; iy++) {
      const v = iy / hSegs;
      const edgeFade = Math.min(1.0, Math.min(v / 0.14, (1.0 - v) / 0.14));
      for (let ix = 0; ix <= radSegs; ix++) {
        const u = ix / radSegs;
        const th = u * Math.PI * 2;
        const fp = (u * flutes) % 1.0;
        let groove = 0;
        if (fp > 0.15 && fp < 0.85) {
          groove = Math.sin(((fp - 0.15) / 0.70) * Math.PI);
        }
        const r = (rBot + (rTop - rBot) * v) - groove * 0.036 * edgeFade;
        const slant = v * (Math.cos(th) * 0.075 + Math.sin(th * 2.0) * 0.025);
        pos.push(Math.cos(th) * r, v * height + slant, Math.sin(th) * r);
        uv.push(u * 2.0, v);
      }
    }
    for (let iy = 0; iy < hSegs; iy++) {
      for (let ix = 0; ix < radSegs; ix++) {
        const a = iy * stride + ix;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    // 顶部斜断石质封盖
    const topCenter = pos.length / 3;
    pos.push(0, height + 0.03, 0);
    uv.push(0.5, 0.5);
    const rimStart = pos.length / 3;
    for (let ix = 0; ix < radSegs; ix++) {
      const u = ix / radSegs;
      const th = u * Math.PI * 2;
      const r = rTop - 0.01;
      const slant = Math.cos(th) * 0.075 + Math.sin(th * 2.0) * 0.025;
      pos.push(Math.cos(th) * r, height + slant, Math.sin(th) * r);
      uv.push(0.5 + Math.cos(th) * 0.5, 0.5 + Math.sin(th) * 0.5);
    }
    for (let ix = 0; ix < radSegs; ix++) {
      idx.push(topCenter, rimStart + ((ix + 1) % radSegs), rimStart + ix);
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  // P1 必清零项：彻底替换 4 座光滑塑料感哥特尖拱，重建与主殿古希腊 16 凹槽残柱 100% 统一画风的
  // 「风化凹槽古典断柱 + 残缺三槽雕花额枋」前景框景翼柱，并将内对翼柱外退至 x = ±10.2，彻底释放 starRingRoot (6.85, 1.95) 空间！
  const wingBaseProfileGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.62, 0.0),
    new THREE.Vector2(0.60, 0.12),
    new THREE.Vector2(0.50, 0.22),
    new THREE.Vector2(0.54, 0.30),
    new THREE.Vector2(0.45, 0.38),
  ], 24));
  const wingCapProfileGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.38, 0.0),
    new THREE.Vector2(0.42, 0.12),
    new THREE.Vector2(0.54, 0.30),
    new THREE.Vector2(0.58, 0.42),
  ], 24));
  const wingPlinthBoxGeo = tracker.geo(new THREE.BoxGeometry(1.32, 0.22, 1.32));
  const wingAbacusBoxGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.16, 1.24));
  const wingTallFlutedGeo = createFlutedRuinDrumGeo(0.39, 0.45, 5.45, 16);
  const wingShortFlutedGeo = createFlutedRuinDrumGeo(0.41, 0.45, 3.65, 16);
  const wingOuterTallFlutedGeo = createFlutedRuinDrumGeo(0.35, 0.41, 4.75, 16);
  const wingOuterShortFlutedGeo = createFlutedRuinDrumGeo(0.37, 0.41, 3.15, 16);

  function addForegroundBrokenArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.55,
      height = 6.85,
      depth = 0.56,
      isOuter = false,
    } = opts;

    const wing = new THREE.Group();
    wing.name = `wind_altar_classical_wing_${x < 0 ? 'L' : 'R'}_${isOuter ? 'out' : 'in'}`;
    wing.position.set(x, -0.35, z);
    wing.rotation.y = rotY;

    const halfSpan = width * 0.52;
    const outerSide = x < 0 ? -1 : 1; // 外侧柱完整承托残缺额枋，内侧柱自然斜断
    const innerSide = -outerSide;
    const tallH = isOuter ? 4.75 : 5.45;
    const shaftTallGeo = isOuter ? wingOuterTallFlutedGeo : wingTallFlutedGeo;
    const shaftShortGeo = isOuter ? wingOuterShortFlutedGeo : wingShortFlutedGeo;

    // 1. 完整外侧 16 凹槽风化古典大理石立柱（阿提卡柱础 + 铜箍 + 凹槽柱身 + 柱头冠板）
    const colTall = new THREE.Group();
    colTall.position.set(outerSide * halfSpan, 0.14, 0);
    const tPlinth = new THREE.Mesh(wingPlinthBoxGeo, weatheredStoneMat);
    tPlinth.position.y = 0.11;
    tPlinth.receiveShadow = true;
    const tBase = new THREE.Mesh(wingBaseProfileGeo, porcelainStoneMat);
    tBase.position.y = 0.22;
    const tShaft = new THREE.Mesh(shaftTallGeo, weatheredStoneMat);
    tShaft.position.y = 0.56;
    tShaft.castShadow = true;
    tShaft.receiveShadow = true;
    const tBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(isOuter ? 0.39 : 0.43, 0.024, 8, 24)), champagneGoldMat);
    tBand.rotation.x = Math.PI * 0.5;
    tBand.position.y = 0.56 + tallH * 0.52;
    const tCap = new THREE.Mesh(wingCapProfileGeo, porcelainStoneMat);
    tCap.position.y = 0.56 + tallH - 0.04;
    const tAbacus = new THREE.Mesh(wingAbacusBoxGeo, porcelainStoneMat);
    tAbacus.position.y = 0.56 + tallH + 0.44;
    const tGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.036, 1.28)), champagneGoldMat);
    tGold.position.y = 0.56 + tallH + 0.53;
    colTall.add(tPlinth, tBase, tShaft, tBand, tCap, tAbacus, tGold);
    wing.add(colTall);

    // 2. 内侧自然斜断 16 凹槽古典残柱（斜劈风蚀断口朝向祭坛风暴眼，视野通透不压迫！）
    const colBroken = new THREE.Group();
    colBroken.position.set(innerSide * halfSpan, 0.14, 0);
    const bPlinth = new THREE.Mesh(wingPlinthBoxGeo, weatheredStoneMat);
    bPlinth.position.y = 0.11;
    bPlinth.receiveShadow = true;
    const bBase = new THREE.Mesh(wingBaseProfileGeo, porcelainStoneMat);
    bBase.position.y = 0.22;
    const bShaft = new THREE.Mesh(shaftShortGeo, weatheredStoneMat);
    bShaft.position.y = 0.56;
    bShaft.rotation.y = outerSide > 0 ? 0.3 : Math.PI - 0.3;
    bShaft.castShadow = true;
    bShaft.receiveShadow = true;
    const bBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(isOuter ? 0.40 : 0.44, 0.022, 8, 24)), champagneGoldMat);
    bBand.rotation.x = Math.PI * 0.5;
    bBand.position.y = 0.56 + (isOuter ? 1.85 : 2.15);
    colBroken.add(bPlinth, bBase, bShaft, bBand);
    wing.add(colBroken);

    // 3. 外侧柱顶悬挑的残缺古典三阶额枋（Architrave + Triglyph Frieze + Dentil Cornice，内端折断呼应神殿史诗！）
    const entY = 0.14 + 0.56 + tallH + 0.55;
    const entLen = width * 0.84;
    const entCenterX = outerSide * (halfSpan - entLen * 0.26);
    const entGroup = new THREE.Group();
    entGroup.position.set(entCenterX, entY, 0);

    const architrave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(entLen, 0.34, depth + 0.36)), weatheredStoneMat);
    architrave.position.y = 0.17;
    architrave.castShadow = true;
    const frieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(entLen * 0.94, 0.36, depth + 0.30)), porcelainStoneMat);
    frieze.position.set(outerSide * 0.05, 0.52, 0);
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(entLen * 1.04, 0.16, depth + 0.56)), porcelainStoneMat);
    cornice.position.set(outerSide * 0.04, 0.78, 0);
    const entGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(entLen * 0.98, 0.036, depth + 0.42)), champagneGoldMat);
    entGold.position.set(outerSide * 0.04, 0.35, 0);
    entGroup.add(architrave, frieze, cornice, entGold);

    // 额枋腰带立体三槽饰块（Triglyphs）强化古希腊建筑细节
    const trigGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.34, depth + 0.38));
    for (let ti = -1; ti <= 1; ti++) {
      const trig = new THREE.Mesh(trigGeo, weatheredStoneMat);
      trig.position.set(ti * (entLen * 0.28) + outerSide * 0.04, 0.52, 0);
      entGroup.add(trig);
    }
    wing.add(entGroup);

    // 4. 下方双阶古典柱廊石基台 + 嶙峋浮岩托座（探入云海，绝不悬空截断）
    const spanW = width + 1.65;
    const slabBase = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.46, depth + 1.12)),
      weatheredStoneMat
    );
    slabBase.position.set(0, -0.18, 0);
    slabBase.receiveShadow = true;
    const slabCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.22, 0.14, depth + 1.26)),
      porcelainStoneMat
    );
    slabCap.position.set(0, 0.08, 0);
    slabCap.receiveShadow = true;
    const slabGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.16, 0.032, depth + 1.22)),
      champagneGoldMat
    );
    slabGold.position.set(0, 0.005, 0);
    const underRockA = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    underRockA.position.set(-0.75, -2.05, 0);
    underRockA.scale.set(1.08, 1.0, 0.78);
    const underRockB = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    underRockB.position.set(0.82, -2.25, 0.12);
    underRockB.scale.set(0.92, 1.12, 0.72);
    wing.add(slabBase, slabCap, slabGold, underRockA, underRockB);

    group.add(wing);
    return wing;
  }

  // 主画面左右对称古典凹槽残柱与残缺额枋翼（内对翼柱外退至 x = ±10.2，彻底避让右侧 starRingRoot (6.85, 1.95)！）
  addForegroundBrokenArchWing(-10.2, fgEdgeZ + 1.85, 0.46, { width: 2.55, height: 6.85, depth: 0.56, isOuter: false });
  addForegroundBrokenArchWing(10.2,  fgEdgeZ + 1.85, -0.46, { width: 2.55, height: 6.85, depth: 0.56, isOuter: false });

  // 东西远端漫游崖翼续接框景古典残柱列
  addForegroundBrokenArchWing(-17.4, fgEdgeZ + 1.40, 0.42, { width: 2.25, height: 6.05, depth: 0.50, isOuter: true });
  addForegroundBrokenArchWing(17.4,  fgEdgeZ + 1.40, -0.42, { width: 2.25, height: 6.05, depth: 0.50, isOuter: true });

  // 极左右下角古典 14 凹槽大理石残柱鼓石与倒角大理石残块：全部坐落于实体浮岩悬崖基座与雪瓷石台上（彻底消灭浮空石块！）
  const flutedDrumGeo = createFlutedRuinDrumGeo(0.50, 0.56, 1.48, 14);
  const drumBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(0.66, 0.12),
    new THREE.Vector2(0.59, 0.22),
    new THREE.Vector2(0.56, 0.28),
  ], 24));
  const marbleBlockGeo = tracker.geo(new THREE.BoxGeometry(0.96, 0.44, 0.68));
  const marbleBlockCapGeo = tracker.geo(new THREE.BoxGeometry(1.04, 0.08, 0.74));
  const outcropSlabBaseGeo = tracker.geo(new THREE.BoxGeometry(2.80, 0.44, 1.72));
  const outcropSlabCapGeo = tracker.geo(new THREE.BoxGeometry(2.96, 0.12, 1.88));
  const outcropGoldTrimGeo = tracker.geo(new THREE.BoxGeometry(2.88, 0.03, 1.82));

  function addForegroundCornerOutcrop(side) {
    // 独立实体浮岩露头（随内翼柱外扩至 ±9.35, z = fgEdgeZ + 3.15，与前景古典残柱翼错层不挤占 starRingRoot！）
    const outcrop = new THREE.Group();
    outcrop.position.set(side * 9.35, -0.28, fgEdgeZ + 3.15);
    outcrop.rotation.y = -side * 0.42;

    const slabBase = new THREE.Mesh(outcropSlabBaseGeo, weatheredStoneMat);
    slabBase.position.set(0, -0.32, 0);
    slabBase.receiveShadow = true;
    const slabCap = new THREE.Mesh(outcropSlabCapGeo, porcelainStoneMat);
    slabCap.position.set(0, -0.06, 0);
    slabCap.receiveShadow = true;
    const goldTrim = new THREE.Mesh(outcropGoldTrimGeo, champagneGoldMat);
    goldTrim.position.set(0, -0.125, 0);

    const pierA = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    pierA.position.set(-0.68, -2.18, -0.06);
    pierA.scale.set(0.92, 1.04, 0.78);
    const pierB = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    pierB.position.set(0.66, -2.30, 0.14);
    pierB.scale.set(0.84, 1.08, 0.72);
    const pierC = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    pierC.position.set(0.02, -2.55, 0.02);
    pierC.scale.set(0.68, 1.18, 0.64);
    outcrop.add(slabBase, slabCap, goldTrim, pierA, pierB, pierC);

    // 1. 14 凹槽古典大理石残柱鼓石（水平坐实于石台顶面 y = 0.00，零悬空倾缝）
    const drumGroup = new THREE.Group();
    drumGroup.position.set(-side * 0.64, 0.0, -0.06);
    drumGroup.rotation.set(0, -side * 0.24, 0);
    drumGroup.scale.setScalar(0.94);
    const base = new THREE.Mesh(drumBaseGeo, porcelainStoneMat);
    base.castShadow = true;
    base.receiveShadow = true;
    const drum = new THREE.Mesh(flutedDrumGeo, weatheredStoneMat);
    drum.position.y = 0.24;
    drum.castShadow = true;
    drum.receiveShadow = true;
    drumGroup.add(base, drum);
    const drumShadow = H.createContactShadowDecal(tracker, {
      w: 1.48,
      d: 1.48,
      opacity: 0.44,
      y: 0.010,
      color: 0x10203a,
    });
    drumShadow.position.set(-side * 0.64, 0.010, -0.06);
    outcrop.add(drumGroup, drumShadow);

    // 2. 倒角雪瓷大理石残块（底面精准落于石台顶面 y = 0.00，零悬空、配贴地接触影）
    const blockGroup = new THREE.Group();
    blockGroup.position.set(side * 0.64, 0.0, 0.22);
    blockGroup.rotation.set(0, side * 0.35, 0);
    blockGroup.scale.setScalar(0.88);
    const blk = new THREE.Mesh(marbleBlockGeo, weatheredStoneMat);
    blk.position.y = 0.22;
    blk.castShadow = true;
    blk.receiveShadow = true;
    const cap = new THREE.Mesh(marbleBlockCapGeo, porcelainStoneMat);
    cap.position.y = 0.47;
    cap.castShadow = true;
    cap.receiveShadow = true;
    blockGroup.add(blk, cap);
    const blockShadow = H.createContactShadowDecal(tracker, {
      w: 1.18,
      d: 0.92,
      opacity: 0.40,
      y: 0.010,
      shape: 'rect',
      color: 0x10203a,
    });
    blockShadow.position.set(side * 0.64, 0.010, 0.22);
    blockShadow.rotation.y = side * 0.35;
    outcrop.add(blockGroup, blockShadow);

    group.add(outcrop);
  }

  addForegroundCornerOutcrop(-1);
  addForegroundCornerOutcrop(1);

  // 4 道极纤细、边缘高斯羽化的半透明淡冰青微风丝缕（彻底淘汰粗 17cm LED 水管，严格远离前景石拱！）
  function addFeatheredWindWisp(pointsArr, halfWidth, colA, colB, speed, phase, baseOpacity = 0.24) {
    const curve = new THREE.CatmullRomCurve3(pointsArr);
    const segs = 44;
    const pts = curve.getPoints(segs);
    const positions = [];
    const uvs = [];
    const indices = [];
    const tangent = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3();
    const normal = new THREE.Vector3();

    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      curve.getTangent(u, tangent).normalize();
      side.crossVectors(tangent, up);
      if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
      side.normalize();
      normal.crossVectors(side, tangent).normalize();
      const twist = u * Math.PI * 1.35 + phase;
      const taper = Math.sin(u * Math.PI);
      const hw = halfWidth * (0.28 + 0.72 * taper);
      const ox = (side.x * Math.cos(twist) + normal.x * Math.sin(twist)) * hw;
      const oy = (side.y * Math.cos(twist) + normal.y * Math.sin(twist)) * hw;
      const oz = (side.z * Math.cos(twist) + normal.z * Math.sin(twist)) * hw;
      const p = pts[i];
      positions.push(p.x - ox, p.y - oy, p.z - oz);
      positions.push(p.x + ox, p.y + oy, p.z + oz);
      uvs.push(u, 0, u, 1);
      if (i < segs) {
        const b = i * 2;
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: speed },
        uPhase: { value: phase },
        uOpacity: { value: baseOpacity },
        uColA: { value: new THREE.Color(colA) },
        uColB: { value: new THREE.Color(colB) },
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
        uniform float uSpeed;
        uniform float uPhase;
        uniform float uOpacity;
        uniform vec3 uColA;
        uniform vec3 uColB;
        varying vec2 vUv;
        void main() {
          // 横向高斯羽化边缘，零硬管轮廓
          float across = (vUv.y - 0.5) * 2.0;
          float gauss = exp(-across * across * 6.5);
          float endFade = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.74, vUv.x);
          float flow = 0.5 + 0.5 * sin(vUv.x * 11.0 - uTime * uSpeed + uPhase);
          float wisp = smoothstep(0.18, 0.94, flow) * 0.72 + 0.28;
          vec3 col = mix(uColA, uColB, gauss * 0.65 + flow * 0.25);
          float alpha = clamp(gauss * endFade * wisp * uOpacity, 0.0, 0.42);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    windFlowShaders.push({ mat, baseOpacity, speed });
    return mesh;
  }

  // 高空左右外翼掠风丝缕（严格避开前景石拱框景与中央视线）
  addFeatheredWindWisp([
    new THREE.Vector3(-14.2, 7.6, 2.2),
    new THREE.Vector3(-11.4, 8.9, 1.4),
    new THREE.Vector3(-8.4, 9.8, 0.8),
    new THREE.Vector3(-5.6, 10.3, 0.4),
  ], 0.075, 0x9ce3ff, 0xf2fbff, 2.6, 0.3, 0.24);

  addFeatheredWindWisp([
    new THREE.Vector3(-13.8, 3.4, 1.6),
    new THREE.Vector3(-11.8, 4.6, 0.8),
    new THREE.Vector3(-10.2, 6.0, 0.2),
  ], 0.055, 0xf2dba0, 0xe8f8ff, 3.1, 2.0, 0.19);

  addFeatheredWindWisp([
    new THREE.Vector3(14.2, 7.7, 2.2),
    new THREE.Vector3(11.4, 9.0, 1.4),
    new THREE.Vector3(8.4, 9.9, 0.8),
    new THREE.Vector3(5.6, 10.4, 0.4),
  ], 0.075, 0x9ce3ff, 0xf2fbff, 2.7, 1.5, 0.24);

  addFeatheredWindWisp([
    new THREE.Vector3(13.8, 3.5, 1.6),
    new THREE.Vector3(11.8, 4.7, 0.8),
    new THREE.Vector3(10.2, 6.1, 0.2),
  ], 0.055, 0xf2dba0, 0xe8f8ff, 3.0, 3.6, 0.19);

  /* ==========================================================================
   * 【二】R3：中景后弧希腊柱列精雅低矮大理石雕栏护槛 + 顺风翻卷天翼绸幡
   *       - 彻底移除与希腊柱格格不入的 6 道尖顶哥特石拱，改为低矮古典柱间石栏与香槟金压顶
   *       - 正中 3-4 跨保持极低神坛石槛，让手绘雪峰与风暴眼苍穹全景通透呼吸！
   * ========================================================================== */
  const pillarCoords = [];
  const pillarCount = 8;
  for (let i = 0; i < pillarCount; i++) {
    const frac = i / (pillarCount - 1);
    const angle = Math.PI + 0.24 + frac * (Math.PI - 0.48);
    const px = Math.cos(angle) * 8.65;
    const pz = ALTAR_Z + Math.sin(angle) * 8.65;
    pillarCoords.push({ x: px, z: pz, angle, isIntact: !(i === 1 || i === 3 || i === 4 || i === 6) });
  }

  // 沿后弧相邻希腊神柱间铺设通透低矮古典大理石护栏（h = 0.62m，零尖顶哥特拱遮挡！）
  const balusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.068, 0.06),
    new THREE.Vector2(0.042, 0.14),
    new THREE.Vector2(0.062, 0.24),
    new THREE.Vector2(0.038, 0.34),
    new THREE.Vector2(0.056, 0.40),
  ], 10));

  const balustradeBays = [
    { a: 0, b: 1 },
    { a: 1, b: 2 },
    { a: 2, b: 3 },
    { a: 4, b: 5 },
    { a: 5, b: 6 },
    { a: 6, b: 7 },
  ];

  // 穿模清零：按两柱实测弦长动态扣减方形柱础外宽 (1.90m)，精准严丝合缝卡入相邻柱础净空之间，绝不刺入柱础与凹槽柱身！
  const endPilasterGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.66, 0.42));
  balustradeBays.forEach((bay) => {
    const pa = pillarCoords[bay.a];
    const pb = pillarCoords[bay.b];
    const mx = (pa.x + pb.x) * 0.5;
    const mz = (pa.z + pb.z) * 0.5;
    const dx = pb.x - pa.x;
    const dz = pb.z - pa.z;
    const chord = Math.hypot(dx, dz);
    const clearSpan = Math.max(0.85, chord - 1.90); // 约 1.37m，端头贴齐 1.92m 柱础外沿零互插！
    const rotY = Math.atan2(-dz, dx);

    const bayG = new THREE.Group();
    bayG.position.set(mx, 0.0, mz);
    bayG.rotation.y = rotY;

    // 底部古大理石栏座 + 两端雕石贴壁短墩 + 上沿倒角扶手与香槟金细线
    const sill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(clearSpan, 0.20, 0.42)),
      weatheredStoneMat
    );
    sill.position.y = 0.10;
    sill.receiveShadow = true;
    const rail = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(clearSpan + 0.06, 0.09, 0.46)),
      porcelainStoneMat
    );
    rail.position.y = 0.62;
    const railGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(clearSpan + 0.02, 0.028, 0.48)),
      champagneGoldMat
    );
    railGold.position.y = 0.67;
    bayG.add(sill, rail, railGold);

    [-1, 1].forEach((es) => {
      const endP = new THREE.Mesh(endPilasterGeo, porcelainStoneMat);
      endP.position.set(es * (clearSpan * 0.5 - 0.09), 0.33, 0);
      bayG.add(endP);
    });

    // 5 根古典车床大理石小栏柱，均匀嵌于两端短墩之间
    const innerSpan = Math.max(0.5, clearSpan - 0.36);
    for (let k = -2; k <= 2; k++) {
      const bal = new THREE.Mesh(balusterGeo, porcelainStoneMat);
      bal.position.set(k * (innerSpan * 0.22), 0.19, 0);
      bayG.add(bal);
    }
    group.add(bayG);
  });

  // 正中 3-4 跨低矮雕纹雪瓷神坛护槛（精准裁剪为 1.38m 严避两侧柱础穿模，高 0.42m 让风暴眼苍穹全景完美呈现！）
  {
    const p3 = pillarCoords[3];
    const p4 = pillarCoords[4];
    const mx = (p3.x + p4.x) * 0.5;
    const mz = (p3.z + p4.z) * 0.5;
    const lowCurb = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.38, 0.34, 0.50)),
      porcelainStoneMat
    );
    lowCurb.position.set(mx, 0.17, mz);
    lowCurb.receiveShadow = true;
    const lowCurbCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.44, 0.06, 0.56)),
      weatheredStoneMat
    );
    lowCurbCap.position.set(mx, 0.36, mz);
    const goldInlay = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.30, 0.036, 0.58)),
      champagneGoldMat
    );
    goldInlay.position.set(mx, 0.40, mz);
    group.add(lowCurb, lowCurbCap, goldInlay);
  }

  // 8 根后弧神柱底层倒角方形雪瓷阶缘踏步基座（严格外包 1.76×1.76 方座，彻底消除旧圆箍与方座互切穿模！）
  function createChamferedSquarePlinthGeo(halfSize, chamfer, height, bevel = 0.012) {
    const h = halfSize - bevel;
    const c = Math.max(0.02, chamfer);
    const sh = new THREE.Shape();
    sh.moveTo(-h + c, -h);
    sh.lineTo(h - c, -h);
    sh.lineTo(h, -h + c);
    sh.lineTo(h, h - c);
    sh.lineTo(h - c, h);
    sh.lineTo(-h + c, h);
    sh.lineTo(-h, h - c);
    sh.lineTo(-h, -h + c);
    sh.closePath();
    const depth = Math.max(0.01, height - bevel * 2);
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
    geo.rotateX(-Math.PI * 0.5);
    geo.translate(0, bevel, 0);
    return geo;
  }

  const plinthStepGeo = createChamferedSquarePlinthGeo(0.96, 0.08, 0.105, 0.012);
  const plinthGoldLipGeo = createChamferedSquarePlinthGeo(0.91, 0.07, 0.022, 0.004);
  pillarCoords.forEach((pc) => {
    const step = new THREE.Mesh(plinthStepGeo, porcelainStoneMat);
    step.position.set(pc.x, 0.004, pc.z);
    step.receiveShadow = true;
    const goldLip = new THREE.Mesh(plinthGoldLipGeo, champagneGoldMat);
    goldLip.position.set(pc.x, 0.109, pc.z);
    group.add(step, goldLip);
  });

  // 左右两侧浮空断桥石台精雕斜角压边线脚与香槟金圆柱角饰（零裸八面体）
  const bridgeEdgeGeo = tracker.geo(new THREE.BoxGeometry(2.36, 0.09, 0.16));
  const bridgeCornerCapGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.085, 0.14, 10));
  [-1, 1].forEach((dir) => {
    const stepSpecs = [
      { x: dir * 11.4, w: 2.3, d: 3.6 },
      { x: dir * 13.6, w: 2.0, d: 3.1 },
      { x: dir * 15.55, w: 2.6, d: 3.5 },
    ];
    stepSpecs.forEach((st) => {
      [-st.d * 0.5 + 0.35, st.d * 0.5 + 0.35].forEach((ez) => {
        const edge = new THREE.Mesh(bridgeEdgeGeo, porcelainStoneMat);
        edge.scale.x = st.w / 2.3;
        edge.position.set(st.x, 0.015, ez);
        group.add(edge);
      });
      [-st.w * 0.45, st.w * 0.45].forEach((ox) => {
        const corner = new THREE.Mesh(bridgeCornerCapGeo, champagneGoldMat);
        corner.position.set(st.x + ox, 0.07, -st.d * 0.46 + 0.35);
        group.add(corner);
      });
    });
  });

  // 4 面悬于完整主柱、迎风顺流翻卷 38°–52° 的天翼风纹神殿古绸幡
  // （彻底删除 2 根独立落地雨伞旗杆，彻底替换中世纪十字盾纹章为苍穹羽翼与风眼螺旋纹！）
  function createSkyWingBannerTex(primaryHex, accentHex) {
    if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') {
      return null;
    }
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx2d = c.getContext('2d');
    if (!ctx2d) return null;

    // 冰蓝天青丝绸渐变底色
    const bg = ctx2d.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, primaryHex);
    bg.addColorStop(0.65, '#1d6ab8');
    bg.addColorStop(1, '#12468a');
    ctx2d.fillStyle = bg;
    ctx2d.fillRect(0, 0, 256, 512);

    // 丝绸纵褶柔光
    const sheen = ctx2d.createLinearGradient(0, 0, 256, 0);
    sheen.addColorStop(0, 'rgba(10,24,52,0.22)');
    sheen.addColorStop(0.45, 'rgba(230,248,255,0.14)');
    sheen.addColorStop(1, 'rgba(10,24,52,0.24)');
    ctx2d.fillStyle = sheen;
    ctx2d.fillRect(0, 0, 256, 512);

    // 精致香槟金双道边缘滚线
    ctx2d.strokeStyle = accentHex;
    ctx2d.lineWidth = 7;
    ctx2d.strokeRect(14, 14, 228, 484);
    ctx2d.lineWidth = 2;
    ctx2d.strokeRect(26, 26, 204, 460);

    const cx = 128;
    const cy = 200;

    // 中央苍穹风眼螺旋纹（阿基米德优雅旋涡 + 外围星轨）
    ctx2d.save();
    ctx2d.strokeStyle = accentHex;
    ctx2d.lineWidth = 3.2;
    ctx2d.beginPath();
    for (let s = 0; s <= 90; s++) {
      const t = s / 90;
      const a = t * Math.PI * 3.8;
      const r = 4 + t * 30;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (s === 0) ctx2d.moveTo(px, py);
      else ctx2d.lineTo(px, py);
    }
    ctx2d.stroke();

    // 展翼风神圣羽（左右对称三层流线羽翼，替代旧中世纪十字盾）
    [-1, 1].forEach((side) => {
      ctx2d.strokeStyle = accentHex;
      ctx2d.lineWidth = 3.5;
      for (let f = 0; f < 3; f++) {
        const oy = f * 18 - 10;
        const reach = 82 - f * 14;
        ctx2d.beginPath();
        ctx2d.moveTo(cx + side * 24, cy + oy + 8);
        ctx2d.quadraticCurveTo(cx + side * (reach * 0.62), cy + oy - 24, cx + side * reach, cy + oy - 8);
        ctx2d.quadraticCurveTo(cx + side * (reach * 0.56), cy + oy + 6, cx + side * 26, cy + oy + 14);
        ctx2d.stroke();
      }
    });

    // 底部修长风流几何尾饰
    ctx2d.strokeStyle = 'rgba(220, 248, 255, 0.72)';
    ctx2d.lineWidth = 2.4;
    ctx2d.beginPath();
    ctx2d.moveTo(cx, cy + 48);
    ctx2d.lineTo(cx, 396);
    ctx2d.moveTo(cx - 26, cy + 72);
    ctx2d.quadraticCurveTo(cx - 10, 340, cx - 28, 412);
    ctx2d.moveTo(cx + 26, cy + 72);
    ctx2d.quadraticCurveTo(cx + 10, 340, cx + 28, 412);
    ctx2d.stroke();
    ctx2d.restore();

    const tex = tracker.tex(new THREE.CanvasTexture(c));
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // 接入 GPT 二次元动漫风「风暴苍蓝银翼神纹长旗」(banner_wind_altar，共享纹理严禁入 tracker.tex！)
  const windAltarArtTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('banner_wind_altar')
    : null;
  if (windAltarArtTex) {
    windAltarArtTex.wrapS = THREE.ClampToEdgeWrapping;
    windAltarArtTex.wrapT = THREE.ClampToEdgeWrapping;
    windAltarArtTex.repeat.set(1, 1);
    windAltarArtTex.offset.set(0, 0);
    windAltarArtTex.anisotropy = Math.max(windAltarArtTex.anisotropy || 1, 8);
  }
  const bannerTexRoyal = windAltarArtTex || createSkyWingBannerTex('#1b5dd6', '#eed184');
  const bannerTexCerulean = windAltarArtTex || createSkyWingBannerTex('#2577bd', '#f4dc98');

  function createWindSweptBanner(w, h, tex, fallbackColor, windTiltRad, rotY = 0) {
    const holder = new THREE.Group();
    // 世界空间暴风雨丝矢量固定向左下（-X），精确反投影到当前绸幡局部坐标轴
    // 局部旋转 Ry 后：localX -> (cos(ry), 0, -sin(ry))，localZ -> (sin(ry), 0, cos(ry))
    // 因此世界 (-1, 0, 0) 在局部坐标系的分量为 (-cos(ry), 0, -sin(ry))
    const windLocalX = -Math.cos(rotY);
    const windLocalZ = -Math.sin(rotY);
    holder.userData.isPillarBanner = true;
    holder.userData.windDirWorldX = -1;
    holder.userData.heraldryKey = 'banner_wind_altar';

    // 顶部古铜横杆与柱侧挂架
    const rodLen = w + 0.24;
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, rodLen, 10)), champagneGoldMat);
    rod.rotation.z = Math.PI * 0.5;
    holder.add(rod);

    const finGeo = tracker.geo(new THREE.SphereGeometry(0.048, 8, 8));
    [-rodLen * 0.5, rodLen * 0.5].forEach((fx) => {
      const fin = new THREE.Mesh(finGeo, champagneGoldMat);
      fin.position.x = fx;
      holder.add(fin);
    });

    // 横杆三处香槟金抱杆挂环（与柱身主托臂及左右分叉托臂精准咬合）
    const rodSaddleGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.011, 8, 16));
    [-w * 0.28, 0, w * 0.28].forEach((rx) => {
      const saddle = new THREE.Mesh(rodSaddleGeo, champagneGoldMat);
      saddle.rotation.y = Math.PI * 0.5;
      saddle.position.x = rx;
      holder.add(saddle);
    });

    // 多段丝绸旗面（与暴风雨丝矢量一致向左下方 -X 飘扬 38°–52°，逐帧注入顺风丝绸浪涌，完整呈现 banner_wind_altar 流苏下摆）
    const segsX = 14;
    const segsY = 24;
    const clothGeo = tracker.geo(new THREE.PlaneGeometry(w, h, segsX, segsY));
    const pos = clothGeo.attributes.position;
    const baseCoords = new Float32Array(pos.count * 2); // (u, downT)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = Math.max(0, Math.min(1, x / w + 0.5));
      const downT = Math.max(0, Math.min(1, 0.5 - y / h)); // 0 at top rod, 1 at bottom tip
      baseCoords[i * 2] = u;
      baseCoords[i * 2 + 1] = downT;
    }

    const clothMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tex || null,
      normalMap: (tex && tex.userData && tex.userData.normalMap) || null,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: (tex && tex.userData && tex.userData.roughnessMap) || null,
      color: tex ? 0xffffff : fallbackColor,
      emissiveMap: tex || null,
      emissive: new THREE.Color(0x52c8ff),
      emissiveIntensity: 0.14,
      roughness: 0.68,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }));
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.name = 'pillar_banner_cloth';
    clothMesh.castShadow = true;
    holder.add(clothMesh);

    function applyBillow(elapsed, windStr) {
      const effTilt = Math.abs(windTiltRad) * (0.86 + Math.min(0.42, windStr * 0.22));
      const sinT = Math.sin(effTilt);
      const cosT = Math.cos(effTilt);
      const waveAmp = 0.11 + windStr * 0.065;

      for (let i = 0; i < pos.count; i++) {
        const u = baseCoords[i * 2];
        const downT = Math.max(0, baseCoords[i * 2 + 1]);
        // 保留 banner_wind_altar 完整底边流苏织纹，仅在左右边缘略微柔和收弧
        const arcLen = Math.max(0, downT * h);
        // 顺暴风雨丝向左下方（世界 -X）悬链线吹扬 + 顺风涟漪
        const curveFactor = Math.pow(downT, 1.26);
        const sweepDist = arcLen * sinT * (0.62 + 0.48 * curveFactor);
        const ripple = Math.sin(downT * 7.6 - elapsed * 6.0 - u * 3.0) * waveAmp * downT
                     + Math.cos(downT * 3.8 - elapsed * 3.4) * waveAmp * 0.42 * curveFactor;
        const bx = (u - 0.5) * w + windLocalX * sweepDist;
        const by = -arcLen * cosT + Math.sin(downT * 6.4 - elapsed * 5.2 - u * 2.0) * waveAmp * downT * 0.48;
        const bz = windLocalZ * sweepDist + ripple;
        pos.setXYZ(i, bx, by, bz);
      }
      pos.needsUpdate = true;
      clothGeo.computeVertexNormals();
    }

    applyBillow(0, 0.85);
    return { holder, applyBillow };
  }

  const bannerSpecs = [
    { pillarIdx: 0, x: pillarCoords[0].x + 0.08, y: 6.55, z: pillarCoords[0].z + 0.82, ry: 0.16, w: 0.88, h: 2.08, tex: bannerTexCerulean, col: 0x2577bd, tilt: 0.74 },
    { pillarIdx: 2, x: pillarCoords[2].x + 0.06, y: 6.75, z: pillarCoords[2].z + 0.80, ry: 0.10, w: 0.88, h: 2.04, tex: bannerTexRoyal, col: 0x1b5dd6, tilt: 0.80 },
    { pillarIdx: 5, x: pillarCoords[5].x - 0.30, y: 6.95, z: pillarCoords[5].z + 0.62, ry: -0.22, w: 1.00, h: 2.28, tex: bannerTexRoyal, col: 0x1b5dd6, tilt: 0.84 },
    { pillarIdx: 7, x: pillarCoords[7].x - 0.46, y: 6.75, z: pillarCoords[7].z + 0.56, ry: -0.42, w: 1.04, h: 2.38, tex: bannerTexCerulean, col: 0x2577bd, tilt: 0.78 },
  ];

  // 共享柱身香槟金固定抱箍与铆接护板几何（消除绸幡横杆无托臂悬空！）
  const bannerCollarUpperGeo = tracker.geo(new THREE.TorusGeometry(0.515, 0.036, 10, 28));
  const bannerCollarLowerGeo = tracker.geo(new THREE.TorusGeometry(0.520, 0.026, 8, 28));
  const bannerMountBossGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.42, 0.08));
  const bannerJointBossGeo = tracker.geo(new THREE.SphereGeometry(0.044, 8, 8));

  bannerSpecs.forEach((bs, idx) => {
    const b = createWindSweptBanner(bs.w, bs.h, bs.tex, bs.col, bs.tilt, bs.ry);
    b.holder.position.set(bs.x, bs.y, bs.z);
    b.holder.rotation.y = bs.ry;
    group.add(b.holder);

    // 实体香槟金柱身固定抱箍 + 主横托臂 + 左右分叉支臂 + 下斜撑弧形托架
    const pc = pillarCoords[bs.pillarIdx];
    const bracketGroup = new THREE.Group();
    bracketGroup.position.set(pc.x, bs.y, pc.z);

    const upperCollar = new THREE.Mesh(bannerCollarUpperGeo, champagneGoldMat);
    upperCollar.rotation.x = Math.PI * 0.5;
    const lowerCollar = new THREE.Mesh(bannerCollarLowerGeo, champagneGoldMat);
    lowerCollar.rotation.x = Math.PI * 0.5;
    lowerCollar.position.y = -0.34;
    bracketGroup.add(upperCollar, lowerCollar);

    const pCenter = new THREE.Vector3(bs.x - pc.x, 0, bs.z - pc.z);
    const dirOut = pCenter.clone().normalize();
    const rodAxis = new THREE.Vector3(Math.cos(bs.ry), 0, -Math.sin(bs.ry));

    const mountBoss = new THREE.Mesh(bannerMountBossGeo, bronzeFiligreeMat);
    mountBoss.position.set(dirOut.x * 0.50, -0.17, dirOut.z * 0.50);
    mountBoss.rotation.y = Math.atan2(dirOut.x, dirOut.z);
    bracketGroup.add(mountBoss);

    const pColTop = dirOut.clone().multiplyScalar(0.49);
    const pColBot = dirOut.clone().multiplyScalar(0.495);
    pColBot.y = -0.34;

    // 1. 中央香槟金主横托臂（由上抱箍直连绸幡横杆中心）
    const mainArmCurve = new THREE.LineCurve3(pColTop, pCenter);
    const mainArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainArmCurve, 6, 0.030, 8, false)), champagneGoldMat);
    mainArm.castShadow = true;
    const jointBoss = new THREE.Mesh(bannerJointBossGeo, champagneGoldMat);
    jointBoss.position.copy(pCenter);
    bracketGroup.add(mainArm, jointBoss);

    // 2. 左右分叉横托支臂（由柱箍两端连至横杆 ±0.28w 抱环挂扣）
    [-1, 1].forEach((sideSign) => {
      const pRodPt = pCenter.clone().addScaledVector(rodAxis, sideSign * bs.w * 0.28);
      const pColSide = pColTop.clone().addScaledVector(rodAxis, sideSign * 0.14).normalize().multiplyScalar(0.49);
      const pMid = pColSide.clone().lerp(pRodPt, 0.52).addScaledVector(dirOut, 0.03);
      const sideCurve = new THREE.CatmullRomCurve3([pColSide, pMid, pRodPt]);
      const sideArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sideCurve, 10, 0.020, 7, false)), champagneGoldMat);
      bracketGroup.add(sideArm);
    });

    // 3. 下方弧形斜撑加强托臂（由下抱箍优雅承托主横托臂下腹）
    const pStrutMid = dirOut.clone().multiplyScalar(0.58);
    pStrutMid.y = -0.15;
    const pStrutEnd = pCenter.clone().multiplyScalar(0.92);
    pStrutEnd.y = -0.022;
    const strutCurve = new THREE.CatmullRomCurve3([pColBot, pStrutMid, pStrutEnd]);
    const strutMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strutCurve, 12, 0.022, 7, false)), champagneGoldMat);
    bracketGroup.add(strutMesh);

    group.add(bracketGroup);
    bannerAnimators.push({ applyBillow: b.applyBillow, phase: idx * 1.05 });
  });

  /* ==========================================================================
   * 【三】R4：全场景柱脚/石阶/石碑/仪器全量接触阴影（已彻底移除暗黑油斑水洼贴花！）
   * ========================================================================== */

  // 全量接触阴影辅助函数（按精确地表高程贴合，彻底去悬浮）
  function addGroundedShadow(x, z, w, d, opacity = 0.42, shape = 'oval') {
    const y = getSurfaceY(x, z) + 0.010;
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y,
      shape,
      color: 0x10203a,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 8 根后弧残破巨柱脚部接触阴影
  pillarCoords.forEach((pc) => addGroundedShadow(pc.x, pc.z, 2.35, 2.35, 0.46, 'oval'));
  // 中央风神试剑古石碑三层圆台接触阴影
  addGroundedShadow(0, -2.85, 5.85, 5.85, 0.36, 'oval');
  // 左侧风神刻铭巨石碑接触阴影
  addGroundedShadow(-6.8, -2.85, 2.65, 1.55, 0.44, 'rect');
  // 右侧古青铜浑天风仪接触阴影
  addGroundedShadow(5.4, -2.85, 2.25, 2.25, 0.44, 'oval');
  // 右前御风滑翔断台两侧短柱接触阴影
  addGroundedShadow(8.45, 2.45, 0.72, 0.72, 0.36, 'rect');
  addGroundedShadow(11.15, 2.45, 0.72, 0.72, 0.36, 'rect');
  // 左右浮空断桥出口跃台石标柱接触阴影
  addGroundedShadow(-16.2, -1.15, 0.96, 0.96, 0.40, 'oval');
  addGroundedShadow(16.2, -1.15, 0.96, 0.96, 0.40, 'oval');

  // 希尔维亚左右双靴鞋底柔和双椭圆 Contact AO 阴影组（实时紧贴 env.playerX / env.playerZ 与地表，确保右靴脚底 equally 扎实接地！）
  function createSoftBootAoTex() {
    const sz = 64;
    const data = new Uint8Array(sz * sz * 4);
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        const dx = (x + 0.5) / sz * 2.0 - 1.0;
        const dy = (y + 0.5) / sz * 2.0 - 1.0;
        const d = Math.hypot(dx, dy);
        let a = 0;
        if (d < 1.0) {
          const core = Math.exp(-d * d * 4.2);
          const edge = (1.0 - d) * (1.0 - d);
          a = Math.min(1.0, core * 0.78 + edge * 0.28);
        }
        const idx = (y * sz + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = Math.round(a * 255);
      }
    }
    const tex = tracker.tex(new THREE.DataTexture(data, sz, sz, THREE.RGBAFormat));
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  const bootAoTex = createSoftBootAoTex();
  const sylviaBootsAoGroup = new THREE.Group();
  sylviaBootsAoGroup.name = 'sylvia_dual_boot_contact_ao';

  const makeBootAoMesh = (w, d, ox, oz, opacity, name) => {
    const geo = tracker.geo(new THREE.PlaneGeometry(w, d));
    geo.rotateX(-Math.PI * 0.5);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x081122,
      map: bootAoTex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.position.set(ox, 0, oz);
    m.renderOrder = 3;
    return m;
  };

  const leftBootAo = makeBootAoMesh(0.46, 0.24, -0.21, 0.01, 0.58, 'sylvia_boot_ao_left');
  const rightBootAo = makeBootAoMesh(0.48, 0.25, 0.21, 0.01, 0.60, 'sylvia_boot_ao_right');
  const bootsBridgeAo = makeBootAoMesh(0.82, 0.30, 0.0, 0.015, 0.24, 'sylvia_boot_ao_bridge');
  sylviaBootsAoGroup.add(bootsBridgeAo, leftBootAo, rightBootAo);
  sylviaBootsAoGroup.position.set(0, getSurfaceY(0, 1.45) + 0.014, 1.45);
  group.add(sylviaBootsAoGroup);

  /* ==========================================================================
   * 【四】R7：风暴眼螺旋升腾的冰青与香槟金魔力星尘（H.createSunbeamDustMotes + 近相机距离 < 3.0m 渐隐防糊脸！）
   * ========================================================================== */
  function applyNearCameraFadeToDustMotes(dm, maxPx = 8.0) {
    if (!dm || !Array.isArray(dm.children)) return;
    for (let i = 0; i < dm.children.length; i++) {
      const ch = dm.children[i];
      if (ch && ch.isPoints && ch.material && ch.material.isShaderMaterial) {
        ch.material.vertexShader = /* glsl */ `
          attribute vec3 aColor;
          attribute float aSize;
          attribute float aPhase;
          uniform float uTime;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vTwinkle;
          varying float vNearFade;
          void main() {
            vColor = aColor;
            vTwinkle = 0.45 + 0.55 * sin(uTime * 1.85 + aPhase * 3.1);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            float camDist = length(mv.xyz);
            float dist = max(2.2, -mv.z);
            // 近相机距离 < 3.0m 强力渐隐裁剪，避免超大模糊蓝点糊在石碑与书台正前方
            vNearFade = smoothstep(2.2, 3.8, camDist) * smoothstep(1.9, 3.4, -mv.z);
            gl_PointSize = clamp(aSize * uPixelRatio * (7.2 / (dist + 2.8)), 1.5 * uPixelRatio, ${maxPx.toFixed(1)} * uPixelRatio);
            gl_Position = projectionMatrix * mv;
          }
        `;
        ch.material.needsUpdate = true;
      }
    }
  }

  const dustConfigs = [
    {
      x: -6.2, y: 4.1, z: -4.2, rz: -0.14,
      opts: { count: 78, width: 6.4, height: 6.8, depth: 5.2, colors: [0x7dd3fc, 0xe8c776, 0xe0f7ff, 0x99f6e4], size: 15, opacity: 0.68, speed: 0.42, seed: 901 },
    },
    {
      x: 6.2, y: 4.1, z: -4.2, rz: 0.14,
      opts: { count: 78, width: 6.4, height: 6.8, depth: 5.2, colors: [0x7dd3fc, 0xe8c776, 0xe0f7ff, 0x99f6e4], size: 15, opacity: 0.68, speed: 0.42, seed: 902 },
    },
    {
      x: 0.0, y: 4.6, z: -0.8, rz: 0.0,
      opts: { count: 64, width: 8.6, height: 6.0, depth: 4.4, colors: [0xbae6fd, 0xfef3c7, 0x7dd3fc, 0xf4d58d], size: 14, opacity: 0.64, speed: 0.38, seed: 903 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    applyNearCameraFadeToDustMotes(dm, 8.0);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.12);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.75;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 符文自发光呼吸与雷电响应（严格限幅 <= 0.84 防过曝烧白）
    const runeBreath = 0.96 + 0.06 * Math.sin(elapsed * 2.6) + lightning * 0.06;
    iceRuneGlowMat.emissiveIntensity = Math.min(0.84, (0.68 + dusk * 0.06 + night * 0.08) * runeBreath);
    goldRuneGlowMat.emissiveIntensity = Math.min(0.82, (0.64 + dusk * 0.06 + night * 0.08) * runeBreath);
    emberCoreMat.emissiveIntensity = Math.min(0.64, (0.52 + night * 0.06) * runeBreath);

    // 2. 6 座灵火火盆流动灵焰与柔光辉晕（严格限制 <= 0.82 <= 0.85，底端压暗清零白炽灯管过曝！）
    const flameEmissive = Math.min(0.82, 0.72 + dusk * 0.03 + night * 0.05 + lightning * 0.03);
    for (let i = 0; i < spiritFlameMats.length; i++) {
      const m = spiritFlameMats[i];
      const u = m.uniforms;
      u.uTime.value = elapsed;
      u.uWind.value = wind;
      u.uEmissiveScale.value = flameEmissive;
      m.userData.emissiveIntensity = flameEmissive;
    }
    for (let i = 0; i < spiritHaloEntries.length; i++) {
      const sh = spiritHaloEntries[i];
      const pulse = 0.92 + 0.08 * Math.sin(elapsed * 5.2 + sh.phase);
      sh.mat.opacity = Math.min(0.18, 0.14 * pulse);
      const sc = 1.22 + 0.12 * pulse;
      sh.sprite.scale.set(sc, sc, 1);
    }

    // 3. 高空羽化淡青微风丝缕流动
    const windBoost = 0.82 + wind * 0.72;
    for (let i = 0; i < windFlowShaders.length; i++) {
      const wf = windFlowShaders[i];
      wf.mat.uniforms.uTime.value = elapsed * windBoost;
      wf.mat.uniforms.uOpacity.value = Math.min(0.32, wf.baseOpacity * (0.85 + wind * 0.26 + lightning * 0.14));
    }

    // 4. 4 面柱悬天翼神殿古绸幡顺暴风雨丝（向左下 -X）翻卷浪涌
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.applyBillow(elapsed + ba.phase, wind);
    }

    // 5. 希尔维亚双靴接触 AO 紧贴主角实时坐标与地表高程
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : 0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.45;
    sylviaBootsAoGroup.position.set(px, getSurfaceY(px, pz) + 0.014, pz);

    // 6. 螺旋升腾魔力星尘粒子更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedNearObjs.length; i++) {
      try {
        maskedNearObjs[i].obj.visible = maskedNearObjs[i].prevVisible;
      } catch (_) {}
    }
    maskedNearObjs.length = 0;
    windFlowShaders.length = 0;
    spiritFlameMats.length = 0;
    spiritHaloEntries.length = 0;
    bannerAnimators.length = 0;
    dustAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/wind_god_altar/props.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 英雄级核心细致物品景与史诗微交互层
 *
 * 严格遵循零 import、零新增 PointLight、纯 LF、绝不污染共享 worldTex、严防遮挡风暴眼核心铁律：
 *   1. R5 英雄级核心奇观（全零 PointLight，以自发光材质 + Shader + glowDisc 吃 Bloom）：
 *      - 2 块高细分噪声风蚀古神殿大理石残块（分列左右极外侧苍穹 |x| = 12.6，零陀螺双锥与呼啦圈）
 *      - 古剑痕石台（(-3.95, -1.95)：车床古典雪瓷圆座 + 裂隙雕刻花岗岩体 + ExtrudeGeometry 斜嵌古剑残锋
 *        + 车床古典大理石斜坡书台 lecternGroup + 历代试剑羊皮古卷）
 *      - 冰青与香槟金共振星环（移至右前通透侧位 (+6.85, +1.95) 彻底解耦浑天风仪，精简优雅轮廓 + 嵌套晶簇核心）
 *   2. R7 螺旋升腾冰青香槟金魔力光尘（H.createSunbeamDustMotes）+ 全动态零 GC update
 *   3. R8 保留 2 处原著 Act 09「风暴眼·风神试剑」史诗感 [E] 微交互，地面光环远距完全淡隐且隐藏悬浮八面体
 */

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'wind_god_altar_props_layer';

  const rng = makeSeededRng(20260942);
  const ALTAR_Z = -4.2;

  function getSurfaceY(x, z) {
    const dz = z - ALTAR_Z;
    if (x * x + dz * dz <= 8.30 * 8.30) return 0.004;
    if (x >= 8.2 && x <= 11.4 && z >= -0.05 && z <= 3.35) return 0.0;
    if (Math.abs(x) <= 10.4 && z >= -2.55 && z <= 2.65) return -0.015;
    return -0.010;
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁放进 tracker.tex()！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 纯程序化风化花岗岩 PBR 套组（漫反射 + 高频 Sobel 法线 + 干石粗糙度 0.74~0.88，彻底告别 flat-shaded 塑料裂石！）
  function createWeatheredGranitePbrSet(seed = 9421) {
    const sz = 256;
    const hash2 = (ix, iy, sd) => {
      let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(sd, 1442695041);
      n = (n ^ (n >>> 13)) >>> 0;
      n = Math.imul(n, 1274126177) >>> 0;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };
    const tNoise = (u, v, p, sd) => {
      const x = ((u % 1) + 1) % 1 * p;
      const y = ((v % 1) + 1) % 1 * p;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const x1 = (x0 + 1) % p;
      const y1 = (y0 + 1) % p;
      const fx = x - x0;
      const fy = y - y0;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const a = hash2(x0, y0, sd);
      const b = hash2(x1, y0, sd);
      const c = hash2(x0, y1, sd);
      const d = hash2(x1, y1, sd);
      return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
    };
    const fbm = (u, v, sd) => (
      tNoise(u, v, 8, sd) * 0.45 +
      tNoise(u, v, 16, sd + 31) * 0.30 +
      tNoise(u, v, 32, sd + 67) * 0.16 +
      tNoise(u, v, 64, sd + 109) * 0.09
    );

    const diff = new Uint8Array(sz * sz * 4);
    const rough = new Uint8Array(sz * sz * 4);
    const hBuf = new Float32Array(sz * sz);
    for (let y = 0; y < sz; y++) {
      const v = y / sz;
      for (let x = 0; x < sz; x++) {
        const u = x / sz;
        const n = fbm(u, v, seed);
        const strata = Math.sin(v * Math.PI * 10 + n * 4.2) * 0.5 + 0.5;
        const speck = tNoise(u, v, 64, seed + 211);
        const crackN = Math.abs(fbm(u, v, seed + 307) - 0.5);
        const crack = crackN < 0.028 ? (1.0 - crackN / 0.028) * 0.42 : 0.0;
        const hVal = Math.max(0.0, 0.35 + n * 0.42 + strata * 0.12 + (speck - 0.5) * 0.16 - crack * 0.52);
        hBuf[y * sz + x] = hVal;

        // 提亮为与祭坛浅灰白砖石协调统一的冷雪灰/浅青靛风化花岗岩（绝不死黑发暗！）
        const shade = 0.82 + n * 0.24 + strata * 0.06 + (speck - 0.5) * 0.10 - crack * 0.22;
        const idx = (y * sz + x) * 4;
        diff[idx] = Math.max(0, Math.min(255, Math.round(198 * shade)));
        diff[idx + 1] = Math.max(0, Math.min(255, Math.round(210 * shade)));
        diff[idx + 2] = Math.max(0, Math.min(255, Math.round(224 * shade)));
        diff[idx + 3] = 255;

        const rb = Math.max(204, Math.min(248, Math.round((0.86 + (1.0 - n) * 0.12) * 255)));
        rough[idx] = rb;
        rough[idx + 1] = rb;
        rough[idx + 2] = rb;
        rough[idx + 3] = 255;
      }
    }

    const norm = new Uint8Array(sz * sz * 4);
    const strength = 3.8;
    for (let y = 0; y < sz; y++) {
      const ym = (y - 1 + sz) % sz;
      const yp = (y + 1) % sz;
      for (let x = 0; x < sz; x++) {
        const xm = (x - 1 + sz) % sz;
        const xp = (x + 1) % sz;
        const gx = (hBuf[ym * sz + xp] + 2 * hBuf[y * sz + xp] + hBuf[yp * sz + xp])
                 - (hBuf[ym * sz + xm] + 2 * hBuf[y * sz + xm] + hBuf[yp * sz + xm]);
        const gy = (hBuf[yp * sz + xm] + 2 * hBuf[yp * sz + x] + hBuf[yp * sz + xp])
                 - (hBuf[ym * sz + xm] + 2 * hBuf[ym * sz + x] + hBuf[ym * sz + xp]);
        let nx = -gx * strength;
        let ny = -gy * strength;
        let nz = 1.0;
        const inv = 1.0 / Math.max(1e-5, Math.hypot(nx, ny, nz));
        nx *= inv; ny *= inv; nz *= inv;
        const idx = (y * sz + x) * 4;
        norm[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        norm[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        norm[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        norm[idx + 3] = 255;
      }
    }

    const map = tracker.tex(new THREE.DataTexture(diff, sz, sz, THREE.RGBAFormat));
    const normalMap = tracker.tex(new THREE.DataTexture(norm, sz, sz, THREE.RGBAFormat));
    const roughnessMap = tracker.tex(new THREE.DataTexture(rough, sz, sz, THREE.RGBAFormat));
    if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
    [map, normalMap, roughnessMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 2);
      t.anisotropy = 16;
      t.needsUpdate = true;
    });
    return { map, normalMap, roughnessMap };
  }

  const granitePbr = createWeatheredGranitePbrSet(9421);

  // 哑光高级日系奇幻核心材质集合（全部干石 roughness 0.72~0.88，发光节点严控 <= 0.85 防过曝死白！）
  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce6f3,
    normalMap: granitePbr.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar || granitePbr.roughnessMap,
    roughness: 0.74,
    metalness: 0.04,
  }));

  const carvedGraniteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb6c7dc,
    normalMap: granitePbr.normalMap,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: granitePbr.roughnessMap,
    roughness: 0.80,
    metalness: 0.05,
  }));

  const cleftGraniteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: granitePbr.map,
    normalMap: granitePbr.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: granitePbr.roughnessMap,
    roughness: 0.84,
    metalness: 0.04,
    envMapIntensity: 0.36,
    side: THREE.FrontSide,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb86c,
    bumpMap: bumpIron,
    bumpScale: 0.012,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.78,
  }));

  const ancientBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e764a,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.44,
    metalness: 0.76,
  }));

  // 锐利冷钢/冰晶边缘高光长剑材质（高清晰金属冷冽感，零过曝）
  const steelBladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdceeff,
    emissive: new THREE.Color(0x3ecae8),
    emissiveIntensity: 0.34,
    roughness: 0.16,
    metalness: 0.92,
    clearcoat: 0.92,
    clearcoatRoughness: 0.10,
  }));

  const gripLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263756,
    roughness: 0.78,
    metalness: 0.08,
  }));

  const iceCyanGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9eeeff,
    emissive: new THREE.Color(0x4ce8ff),
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.16,
  }));

  const champagneGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7e6bc,
    emissive: new THREE.Color(0xe6be68),
    emissiveIntensity: 0.70,
    roughness: 0.24,
    metalness: 0.26,
  }));

  const scarGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaef4ff,
    emissive: new THREE.Color(0x4ce8ff),
    emissiveIntensity: 0.74,
    roughness: 0.20,
    metalness: 0.14,
  }));

  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4ebd6,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const dustAnimators = [];
  const interactMarkers = [];

  /* ==========================================================================
   * 【一】已彻底清除原左右拱门腰侧 2 块无支撑对称孤立悬浮扁石（|x|=12.6），
   *       对应拱门弧柱由 near.js 牢牢铆接实体雕花雪瓷石托，100% 零悬空！
   * ========================================================================== */

  /* ==========================================================================
   * 【二】R5 奇观 1：古剑痕石台（x: -3.95, z: -1.95）+ 车床大理石斜坡经卷书台
   *       平滑法线精细裂石 + 严格共面零穿模四棱冷钢石中剑 + 100% 保留典籍讲台道具群
   * ========================================================================== */
  const swordDaisX = -3.95;
  const swordDaisZ = -1.95;
  const swordDaisGroup = new THREE.Group();
  swordDaisGroup.name = 'wind_altar_sword_scar_dais';
  swordDaisGroup.position.set(swordDaisX, getSurfaceY(swordDaisX, swordDaisZ), swordDaisZ);
  swordDaisGroup.rotation.y = 0.22;
  group.add(swordDaisGroup);

  // 底层接触阴影（覆盖完整石台）
  swordDaisGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.15, d: 2.15, opacity: 0.42, y: 0.010 })
  );

  // 优雅车床雪瓷古典圆台基座（36 段顺滑旋削曲线 + 单道细香槟金嵌线，哑光石感）
  const daisLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(1.04, 0.0),
    new THREE.Vector2(1.02, 0.09),
    new THREE.Vector2(0.94, 0.14),
    new THREE.Vector2(0.90, 0.22),
    new THREE.Vector2(0.84, 0.27),
    new THREE.Vector2(0.80, 0.38),
    new THREE.Vector2(0.75, 0.42),
    new THREE.Vector2(0.002, 0.42),
  ], 36));
  const daisBaseMesh = new THREE.Mesh(daisLatheGeo, porcelainStoneMat);
  daisBaseMesh.castShadow = true;
  daisBaseMesh.receiveShadow = true;

  const daisGoldLine = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.014, 8, 36)), champagneGoldMat);
  daisGoldLine.rotation.x = Math.PI * 0.5;
  daisGoldLine.position.y = 0.23;
  swordDaisGroup.add(daisBaseMesh, daisGoldLine);

  // 严格朝外 CCW 绕序的水密封闭（Watertight Solid）冷雪灰风化花岗岩裂石半岩构建器：
  //   - 彻底告别 R2 反向绕序造成的发黑薄片/蝙蝠翼空腔！
  //   - 底面平齐并向下稳实嵌入圆台顶面 -0.035m（零翘角、零悬空缝，最大外半径 <= 0.64m < 0.75m 圆台顶面！）
  //   - 双侧窄剑槽净宽 0.100m（CLEFT_HALF_GAP = 0.050，严格落在 0.09~0.11m，且与长剑半厚 0.022m 保持双侧净空零穿模）
  //   - 具备多层同心细分的粗糙断石内壁 + 严格水密共享边界 + 散度定理有向体积自验（signedVolume > 0）
  const CLEFT_HALF_GAP = 0.050;
  const CLEFT_BASE_EMBED_Y = -0.035;

  function computeSignedVolume(posArr, idxArr) {
    let vol6 = 0;
    for (let i = 0; i < idxArr.length; i += 3) {
      const i0 = idxArr[i] * 3;
      const i1 = idxArr[i + 1] * 3;
      const i2 = idxArr[i + 2] * 3;
      const ax = posArr[i0], ay = posArr[i0 + 1], az = posArr[i0 + 2];
      const bx = posArr[i1], by = posArr[i1 + 1], bz = posArr[i1 + 2];
      const cx = posArr[i2], cy = posArr[i2 + 1], cz = posArr[i2 + 2];
      const crx = by * cz - bz * cy;
      const cry = bz * cx - bx * cz;
      const crz = bx * cy - by * cx;
      vol6 += ax * crx + ay * cry + az * crz;
    }
    return vol6 / 6.0;
  }

  function createCleftGraniteHalfGeo(sideSign, seed) {
    const uSegs = 28; // 周向 phi ∈ [0, PI]（+Z 前沿经外侧绕至 -Z 后沿）
    const vSegs = 16; // 纵向分层（iv=0 埋入底面 -0.035 -> iv=2 垂直岩脚 y=0.055 -> iv=vSegs 顶脊）
    const botSplitSegs = 10; // 劈口底边细分段数（内壁与底面严格共享，零 T-junction！）
    const pos = [];
    const uv = [];
    const idx = [];

    const cutX = sideSign * CLEFT_HALF_GAP;
    const peakY = 0.48 + (sideSign > 0 ? 0.025 : -0.010);

    const evalOuter = (phi, iv) => {
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);
      const vf = iv / vSegs;

      // 底部 2 段形成稳实垂直埋入圆台的岩脚裙座，中上段饱满厚重隆起
      let radScale = 1.0;
      let y = CLEFT_BASE_EMBED_Y;
      let domeT = 0.0;
      if (iv === 0) {
        radScale = 1.0;
        y = CLEFT_BASE_EMBED_Y;
      } else if (iv === 1) {
        radScale = 1.0;
        y = 0.010;
      } else if (iv === 2) {
        radScale = 0.985;
        y = 0.060;
      } else {
        domeT = (iv - 2) / (vSegs - 2); // 0..1
        const theta = domeT * Math.PI * 0.5;
        radScale = Math.pow(Math.max(0.0, Math.cos(theta)), 0.76);
        const ridgeMod = (1.0 - domeT) * (
          Math.sin(phi * 2.0 + seed * 0.9) * 0.055 +
          Math.cos(phi * 3.0 - seed * 0.6) * 0.032
        ) * Math.min(1.0, sinP * 2.2);
        y = 0.060 + (peakY - 0.060) * Math.pow(Math.sin(theta), 0.84) * (1.0 + ridgeMod);
      }

      // 在劈口沿 sinP -> 0 及埋入底面 iv === 0 处保持边界笔直平齐，外腹叠加自然花岗岩多棱起伏
      const blendOut = Math.min(1.0, sinP * 2.2) * (iv === 0 ? 0.45 : 1.0) * (1.0 - domeT * 0.65);
      const n1 = Math.sin(phi * 3.0 + vf * 4.5 + seed) * 0.060;
      const n2 = Math.cos(phi * 5.0 - vf * 6.0 + seed * 1.7) * 0.032;
      const radMod = 1.0 + (n1 + n2) * blendOut;

      // 严格约束最大水平半径 <= 0.63m < 0.75m 圆台顶面，杜绝任何外沿悬空
      const rX = 0.46 * radMod * radScale;
      const rZ = 0.50 * (1.0 + Math.cos(vf * 3.2 + seed) * 0.035 * (1.0 - domeT)) * radScale;

      const x = sideSign * (CLEFT_HALF_GAP + rX * sinP);
      const z = rZ * cosP;
      if (iv === vSegs) {
        return [cutX, peakY, 0.0];
      }
      return [x, y, z];
    };

    // 1. 饱满外穹顶曲面（严格朝外 CCW 绕序：sideSign > 0 为 (a,b,c),(b,d,c)；sideSign < 0 为 (a,c,b),(b,c,d)）
    const stride = uSegs + 1;
    for (let iv = 0; iv <= vSegs; iv++) {
      const vf = iv / vSegs;
      for (let iu = 0; iu <= uSegs; iu++) {
        const uf = iu / uSegs;
        const phi = uf * Math.PI;
        const [x, y, z] = evalOuter(phi, iv);
        pos.push(x, y, z);
        uv.push(uf * 1.8, vf * 1.4);
      }
    }
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        if (sideSign > 0) {
          idx.push(a, b, c, b, d, c);
        } else {
          idx.push(a, c, b, b, c, d);
        }
      }
    }

    // 2. 厚实粗糙断石内壁（3 圈同心细分环 + 中心点，外圈 100% 精准重合外穹顶劈沿与底边，绝无裂缝！）
    const cutLoop = [];
    // 前劈沿 (phi = 0, iv: 0 -> vSegs)
    for (let iv = 0; iv <= vSegs; iv++) {
      cutLoop.push(evalOuter(0, iv));
    }
    // 后劈沿 (phi = PI, iv: vSegs-1 -> 0)
    for (let iv = vSegs - 1; iv >= 0; iv--) {
      cutLoop.push(evalOuter(Math.PI, iv));
    }
    // 劈口底边（从后底点直线均分回前底点，排除首尾重复点）
    const pBackBot = evalOuter(Math.PI, 0);
    const pFrontBot = evalOuter(0, 0);
    const botCleftPts = [];
    for (let s = 1; s < botSplitSegs; s++) {
      const f = s / botSplitSegs;
      const pt = [
        cutX,
        CLEFT_BASE_EMBED_Y,
        pBackBot[2] + (pFrontBot[2] - pBackBot[2]) * f,
      ];
      cutLoop.push(pt);
      botCleftPts.push(pt);
    }

    const loopLen = cutLoop.length;
    const cutCenterY = 0.16;
    const cutCenterZ = 0.0;
    const rings = [0.34, 0.68, 1.0]; // 3 圈细分形成自然凹凸劈裂花岗岩断面
    const ringStarts = [];

    const cutCenterIdx = pos.length / 3;
    // 中心点轻微向岩体内凹 0.008m，保留厚实凿裂石感且严格远离剑身 (|x| >= CLEFT_HALF_GAP)
    pos.push(cutX + sideSign * 0.008, cutCenterY, cutCenterZ);
    uv.push(0.5, 0.42);

    for (let ri = 0; ri < rings.length; ri++) {
      const rf = rings[ri];
      ringStarts.push(pos.length / 3);
      for (let k = 0; k < loopLen; k++) {
        const bp = cutLoop[k];
        const py = cutCenterY + (bp[1] - cutCenterY) * rf;
        const pz = cutCenterZ + (bp[2] - cutCenterZ) * rf;
        let px = cutX;
        if (ri < rings.length - 1) {
          // 内部环叠加粗糙断石微起伏（严格 >= CLEFT_HALF_GAP - 0.003m，绝不触碰居中长剑！）
          const rough = (Math.sin(pz * 14.0 + py * 11.0 + seed) * 0.5 + 0.5) * 0.011
                      + (Math.cos(pz * 23.0 - py * 17.0 + seed * 1.4) * 0.5 + 0.5) * 0.005;
          px = cutX + sideSign * rough;
        }
        pos.push(px, py, pz);
        uv.push(0.5 + pz * 0.95, (py - CLEFT_BASE_EMBED_Y) * 1.85);
      }
    }

    // 中心扇面连接第 0 环（严格外向法线：sideSign > 0 朝 -X，sideSign < 0 朝 +X）
    const r0Start = ringStarts[0];
    for (let k = 0; k < loopLen; k++) {
      const kNext = (k + 1) % loopLen;
      if (sideSign > 0) {
        idx.push(cutCenterIdx, r0Start + k, r0Start + kNext);
      } else {
        idx.push(cutCenterIdx, r0Start + kNext, r0Start + k);
      }
    }
    // 相邻环间四边形带
    for (let ri = 0; ri < rings.length - 1; ri++) {
      const inS = ringStarts[ri];
      const outS = ringStarts[ri + 1];
      for (let k = 0; k < loopLen; k++) {
        const kNext = (k + 1) % loopLen;
        const i0 = inS + k;
        const i1 = inS + kNext;
        const o0 = outS + k;
        const o1 = outS + kNext;
        if (sideSign > 0) {
          idx.push(i0, o0, o1, i0, o1, i1);
        } else {
          idx.push(i0, o1, o0, i0, i1, o1);
        }
      }
    }

    // 3. 严格平齐埋入底面（y = CLEFT_BASE_EMBED_Y = -0.035，外法线严格朝 -Y，与外弧及劈口底边零缝闭合！）
    const botLoop = [];
    for (let iu = 0; iu <= uSegs; iu++) {
      botLoop.push(evalOuter((iu / uSegs) * Math.PI, 0));
    }
    for (let s = 0; s < botCleftPts.length; s++) {
      botLoop.push(botCleftPts[s]);
    }
    const botLen = botLoop.length;
    const botCenterIdx = pos.length / 3;
    pos.push(sideSign * (CLEFT_HALF_GAP + 0.19), CLEFT_BASE_EMBED_Y, 0.0);
    uv.push(0.5, 0.5);
    const botStart = pos.length / 3;
    for (let k = 0; k < botLen; k++) {
      const bp = botLoop[k];
      pos.push(bp[0], CLEFT_BASE_EMBED_Y, bp[2]);
      uv.push(0.5 + bp[0], 0.5 + bp[2]);
    }
    for (let k = 0; k < botLen; k++) {
      const kNext = (k + 1) % botLen;
      if (sideSign > 0) {
        idx.push(botCenterIdx, botStart + kNext, botStart + k);
      } else {
        idx.push(botCenterIdx, botStart + k, botStart + kNext);
      }
    }

    const signedVolume = computeSignedVolume(pos, idx);
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.userData.signedVolume = signedVolume;
    geo.userData.cleftHalfGap = CLEFT_HALF_GAP;
    geo.userData.baseEmbedY = CLEFT_BASE_EMBED_Y;
    return geo;
  }

  // 贴台细碎冷灰花岗岩块实体工厂（严格 CCW 闭合、底面平齐并向下嵌入圆台 -0.018m 自然压边遮缝）
  function createGroundedStoneChipGeo(rx, ry, rz, seed) {
    const baseGeo = new THREE.IcosahedronGeometry(1.0, 2);
    const pAttr = baseGeo.attributes.position;
    for (let i = 0; i < pAttr.count; i++) {
      const vx = pAttr.getX(i);
      const vy = pAttr.getY(i);
      const vz = pAttr.getZ(i);
      const fac = 1.0
        + Math.sin(vx * 3.8 + vz * 2.9 + seed) * 0.16
        + Math.cos(vy * 4.5 - vx * 3.1 + seed * 1.3) * 0.10;
      const sx = vx * rx * fac;
      const sz = vz * rz * fac;
      // 下半球直接压平并嵌入圆台 -0.018m，杜绝任何碎石悬空缝！
      const sy = vy < -0.15 ? -0.018 : Math.max(-0.018, (vy + 0.15) * ry * fac);
      pAttr.setXYZ(i, sx, sy, sz);
    }
    pAttr.needsUpdate = true;
    baseGeo.computeVertexNormals();
    return tracker.geo(baseGeo);
  }

  // 锐利四棱菱形中脊冷钢长剑几何构建器（宽面严格位于局部 YZ 平面，半厚严格 <= 0.022m 沿局部 X 轴！）
  // 与左右裂石（|local X| >= 0.062m）双侧各保持 >= 4.0cm 净空，100% 零穿模！
  function createDiamondRidgeSwordBladeGeo() {
    // 截面沿 Y 从剑尖(-0.24) 到护手根部(0.94)：每个截面 4 顶点（前刃+Z, 右脊+X, 后刃-Z, 左脊-X）
    const stations = [
      { y: -0.24, halfW: 0.010, halfT: 0.005 }, // 深嵌裂缝下端的锋利剑尖
      { y: -0.04, halfW: 0.062, halfT: 0.017 },
      { y: 0.36,  halfW: 0.072, halfT: 0.020 },
      { y: 0.44,  halfW: 0.064, halfT: 0.019 }, // 细微古战崩口收腰
      { y: 0.52,  halfW: 0.076, halfT: 0.021 },
      { y: 0.94,  halfW: 0.084, halfT: 0.022 }, // 护手根部最宽处，半厚严格 0.022 < 0.062！
    ];
    const pos = [];
    const uv = [];
    const idx = [];
    // 四面独立顶点组保证锋利棱角高光（中脊与刃缘如真冷钢般锐利！）
    const pushTri = (a, b, c) => {
      const base = pos.length / 3;
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      uv.push(0, 0, 1, 0, 0.5, 1);
      idx.push(base, base + 1, base + 2);
    };
    const pushQuad = (a, b, c, d) => {
      const base = pos.length / 3;
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    const ringPts = (st) => [
      [0, st.y, st.halfW],   // 0: 前刃 (+Z)
      [st.halfT, st.y, 0],   // 1: 右中脊 (+X)
      [0, st.y, -st.halfW],  // 2: 后刃 (-Z)
      [-st.halfT, st.y, 0],  // 3: 左中脊 (-X)
    ];

    for (let i = 0; i < stations.length - 1; i++) {
      const r0 = ringPts(stations[i]);
      const r1 = ringPts(stations[i + 1]);
      for (let f = 0; f < 4; f++) {
        const fNext = (f + 1) % 4;
        pushQuad(r0[f], r0[fNext], r1[fNext], r1[f]);
      }
    }
    // 剑尖尖端收口
    const tip = [0, -0.32, 0];
    const rBot = ringPts(stations[0]);
    for (let f = 0; f < 4; f++) {
      const fNext = (f + 1) % 4;
      pushTri(tip, rBot[fNext], rBot[f]);
    }

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  const cleftRoot = new THREE.Group();
  cleftRoot.name = 'sword_cleft_assembly';
  cleftRoot.position.y = 0.42; // 精确齐平车床圆台顶面 y = 0.42，半岩平齐底面 y = -0.035 稳实嵌入圆台！
  cleftRoot.rotation.y = 0.78; // 优雅 3/4 英雄视角：正面同时看清深邃垂直裂缝与宽阔锐利剑面！
  const rockHalfL = new THREE.Mesh(createCleftGraniteHalfGeo(-1, 11.4), cleftGraniteMat);
  rockHalfL.name = 'cleft_granite_half_left';
  rockHalfL.castShadow = true;
  rockHalfL.receiveShadow = true;
  const rockHalfR = new THREE.Mesh(createCleftGraniteHalfGeo(1, 29.8), cleftGraniteMat);
  rockHalfR.name = 'cleft_granite_half_right';
  rockHalfR.castShadow = true;
  rockHalfR.receiveShadow = true;

  // 深嵌剑槽极底处的克制微光脉（严格短于裂石前后边界，零亮青穿帮！）
  const cleftSeamGlow = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.012, 0.085, 0.42)),
    scarGlowMat
  );
  cleftSeamGlow.position.set(0, 0.042, 0);

  // 剑入石缝前后口与岩脚边点缀 6 枚贴台细碎冷灰花岗岩块自然压边遮缝（底面嵌入圆台 -0.018m，零悬空！）
  const rubbleChipSpecs = [
    { x: -0.085, z: 0.44,  rx: 0.105, ry: 0.078, rz: 0.088, ryRot: 0.45, seed: 31, mat: cleftGraniteMat },
    { x: 0.095,  z: 0.46,  rx: 0.092, ry: 0.068, rz: 0.082, ryRot: -0.62, seed: 47, mat: carvedGraniteMat },
    { x: -0.092, z: -0.44, rx: 0.098, ry: 0.072, rz: 0.086, ryRot: 1.15, seed: 63, mat: carvedGraniteMat },
    { x: 0.088,  z: -0.45, rx: 0.102, ry: 0.076, rz: 0.090, ryRot: -1.08, seed: 79, mat: cleftGraniteMat },
    { x: -0.44,  z: 0.24,  rx: 0.115, ry: 0.064, rz: 0.095, ryRot: 0.88, seed: 95, mat: cleftGraniteMat },
    { x: 0.45,   z: -0.22, rx: 0.108, ry: 0.062, rz: 0.092, ryRot: -0.74, seed: 113, mat: carvedGraniteMat },
  ];
  const rubbleChipMeshes = rubbleChipSpecs.map((cs, ci) => {
    const chip = new THREE.Mesh(createGroundedStoneChipGeo(cs.rx, cs.ry, cs.rz, cs.seed), cs.mat);
    chip.name = `cleft_rubble_chip_${ci}`;
    chip.position.set(cs.x, 0.0, cs.z);
    chip.rotation.y = cs.ryRot;
    chip.castShadow = true;
    chip.receiveShadow = true;
    return chip;
  });

  cleftRoot.add(rockHalfL, rockHalfR, cleftSeamGlow, ...rubbleChipMeshes);
  swordDaisGroup.add(cleftRoot);

  // 严格与垂直裂石切缝平行对齐的精雕四棱菱形长剑（完全零斜插穿模！）
  const embeddedSwordGroup = new THREE.Group();
  embeddedSwordGroup.name = 'embedded_trial_sword';
  embeddedSwordGroup.position.set(0, 0.34, 0);
  embeddedSwordGroup.rotation.set(0, 0, 0); // 剑身扶正与垂直裂缝严格平行，零侧向穿壁！
  embeddedSwordGroup.userData.cleftHalfGap = CLEFT_HALF_GAP;
  embeddedSwordGroup.userData.bladeHalfThickness = 0.022;

  const brokenBladeMesh = new THREE.Mesh(createDiamondRidgeSwordBladeGeo(), steelBladeMat);
  brokenBladeMesh.name = 'trial_sword_blade';
  brokenBladeMesh.castShadow = true;

  // 锋利双侧冷钢中脊冰晶微光流线（宽度仅 0.048m，严守 [-0.024, +0.024] < 0.062 裂缝净空！）
  const fullerLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.046, 0.94, 0.014)),
    scarGlowMat
  );
  fullerLine.position.set(0, 0.38, 0);

  // 展翼香槟金古铜护手（顺剑宽面沿 Z 轴双翼舒展，绝不撞击石块！）
  const guardCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.96, 0),
    new THREE.Vector3(0, 0.94, -0.14),
    new THREE.Vector3(0, 1.04, -0.28),
    new THREE.Vector3(0, 1.12, -0.34),
  ]);
  const guardCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.96, 0),
    new THREE.Vector3(0, 0.94, 0.14),
    new THREE.Vector3(0, 1.04, 0.28),
    new THREE.Vector3(0, 1.12, 0.34),
  ]);
  const guardL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(guardCurveL, 12, 0.026, 7, false)), champagneGoldMat);
  const guardR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(guardCurveR, 12, 0.026, 7, false)), champagneGoldMat);
  const guardCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.09, 0.21)), ancientBronzeMat);
  guardCollar.position.y = 0.95;

  // 车床卷纹剑柄 + 香槟金环 + 冰晶剑首
  const gripGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.036, 0.98),
    new THREE.Vector2(0.030, 1.08),
    new THREE.Vector2(0.034, 1.18),
    new THREE.Vector2(0.029, 1.28),
    new THREE.Vector2(0.038, 1.38),
  ], 10));
  const gripMesh = new THREE.Mesh(gripGeo, gripLeatherMat);
  const pommelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.014, 8, 16)), champagneGoldMat);
  pommelRing.rotation.y = Math.PI * 0.5;
  pommelRing.position.y = 1.44;
  const pommelGem = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.046, 1)), iceCyanGlowMat);
  pommelGem.position.y = 1.44;

  // 剑痕处克制轻柔冰青剑气微晕
  const swordAuraMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x4ce8ff,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const swordAura = new THREE.Sprite(swordAuraMat);
  swordAura.position.set(0, 0.54, 0);
  swordAura.scale.set(1.35, 1.35, 1);

  embeddedSwordGroup.add(brokenBladeMesh, fullerLine, guardL, guardR, guardCollar, gripMesh, pommelRing, pommelGem, swordAura);
  cleftRoot.add(embeddedSwordGroup);

  // 车床精雕古典雪瓷大理石斜坡阅读书台（替代旧灰方砖，清晰避开铭文碑与剑痕石台！）
  const lecternX = -5.68;
  const lecternZ = -0.82;
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(lecternX, getSurfaceY(lecternX, lecternZ), lecternZ);
  lecternGroup.rotation.y = 0.36;

  // 车床经典大理石柱脚与收腰立柱
  const lecPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.34, 0.07),
    new THREE.Vector2(0.25, 0.14),
    new THREE.Vector2(0.15, 0.26),
    new THREE.Vector2(0.12, 0.56),
    new THREE.Vector2(0.17, 0.72),
    new THREE.Vector2(0.24, 0.80),
    new THREE.Vector2(0.002, 0.80),
  ], 24));
  const lecPed = new THREE.Mesh(lecPedGeo, porcelainStoneMat);
  lecPed.castShadow = true;
  lecPed.receiveShadow = true;

  const lecCollarLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.015, 8, 24)), champagneGoldMat);
  lecCollarLow.rotation.x = Math.PI * 0.5;
  lecCollarLow.position.y = 0.14;
  const lecCollarHigh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.014, 8, 24)), champagneGoldMat);
  lecCollarHigh.rotation.x = Math.PI * 0.5;
  lecCollarHigh.position.y = 0.72;

  // 优雅 20° 倾斜雪瓷大理石书案面板 + 香槟金护书挡沿
  const deskPivot = new THREE.Group();
  deskPivot.position.set(0, 0.86, 0);
  deskPivot.rotation.x = 0.35; // 20° 舒适阅读倾角

  const deskBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.055, 0.56)), porcelainStoneMat);
  deskBoard.castShadow = true;
  deskBoard.receiveShadow = true;
  const deskUnder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.045, 0.48)), carvedGraniteMat);
  deskUnder.position.y = -0.045;
  const deskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.042, 0.036)), champagneGoldMat);
  deskLip.position.set(0, 0.035, 0.27);
  const deskTrimBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.024, 0.024)), champagneGoldMat);
  deskTrimBack.position.set(0, 0.030, -0.27);
  deskPivot.add(deskBoard, deskUnder, deskLip, deskTrimBack);

  // 古剑谱旧书与展开手稿（平贴斜坡书案，零穿模）
  const swordManuals = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.72,
    seed: 91,
    withShadow: false,
  });
  swordManuals.position.set(-0.04, 0.032, -0.02);
  swordManuals.rotation.y = 0.08;
  deskPivot.add(swordManuals);

  // 2 卷束以香槟金丝带的古老羊皮剑卷（倚靠书挡内侧）
  const scrollTubeGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 10));
  scrollTubeGeo.rotateZ(Math.PI * 0.5);
  const scrollTieGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.005, 6, 12));
  scrollTieGeo.rotateY(Math.PI * 0.5);
  [[-0.20, 0.056, 0.21, 0.06], [0.16, 0.056, 0.21, -0.08]].forEach(([sx, sy, sz, ry]) => {
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = ry;
    sg.add(new THREE.Mesh(scrollTubeGeo, parchmentMat), new THREE.Mesh(scrollTieGeo, champagneGoldMat));
    deskPivot.add(sg);
  });

  lecternGroup.add(
    lecPed,
    lecCollarLow,
    lecCollarHigh,
    deskPivot,
    H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.38, y: 0.010 })
  );
  group.add(lecternGroup);

  /* ==========================================================================
   * 【三】R5 奇观 3：冰青与香槟金共振星环（移至右前清晰通透侧位 x: +6.85, z: +1.95）
   *       彻底与右后浑天风仪 (5.4, -2.85) 解耦，修长纤巧比例（总高 ~2.22m），
   *       每件苍穹仪具皆拥有独立纯净剪影，彻底删除 2 盏维多利亚路灯与鸟屋画框！
   * ========================================================================== */
  const starRingX = 6.85;
  const starRingZ = 1.95;
  const starRingRoot = new THREE.Group();
  starRingRoot.name = 'wind_altar_resonant_star_ring';
  starRingRoot.position.set(starRingX, getSurfaceY(starRingX, starRingZ), starRingZ);
  group.add(starRingRoot);

  // 纤细车床雪瓷香槟金共振祭座 + 接触阴影
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.43, 0.10),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.15, 0.60),
    new THREE.Vector2(0.24, 0.74),
    new THREE.Vector2(0.32, 0.84),
    new THREE.Vector2(0.28, 0.88),
    new THREE.Vector2(0.002, 0.88),
  ];
  const starPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 24)), porcelainStoneMat);
  starPedestal.castShadow = true;
  starPedestal.receiveShadow = true;

  const pedGoldCollarA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.018, 8, 24)), champagneGoldMat);
  pedGoldCollarA.rotation.x = Math.PI * 0.5;
  pedGoldCollarA.position.y = 0.18;
  const pedGoldCollarB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.018, 8, 24)), champagneGoldMat);
  pedGoldCollarB.rotation.x = Math.PI * 0.5;
  pedGoldCollarB.position.y = 0.84;
  const pedCyanBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.014, 8, 20)), iceCyanGlowMat);
  pedCyanBand.rotation.x = Math.PI * 0.5;
  pedCyanBand.position.y = 0.50;

  // 4 根纤细弧形雕花黄铜托臂环抱上方星环悬浮腔
  const cradleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.84, 0),
    new THREE.Vector3(0.44, 1.04, 0),
    new THREE.Vector3(0.50, 1.28, 0),
    new THREE.Vector3(0.42, 1.48, 0),
  ]);
  const cradleGeo = tracker.geo(new THREE.TubeGeometry(cradleCurve, 14, 0.016, 7, false));
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Mesh(cradleGeo, champagneGoldMat);
    arm.rotation.y = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    starRingRoot.add(arm);
  }

  starRingRoot.add(
    starPedestal,
    pedGoldCollarA,
    pedGoldCollarB,
    pedCyanBand,
    H.createContactShadowDecal(tracker, { w: 1.24, d: 1.24, opacity: 0.42, y: 0.010 })
  );

  // 同心双轴反向旋转星环核心容器（悬停中心 y = 1.62，通透轻盈）
  const starOrbitHub = new THREE.Group();
  starOrbitHub.position.set(0, 1.62, 0);
  starRingRoot.add(starOrbitHub);

  // 外环（香槟金精雕星轨 + 4 枚微珠节点）
  const outerStarRing = new THREE.Group();
  outerStarRing.rotation.set(0.32, 0.18, 0.12);
  const outerMainTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.60, 0.026, 10, 48)), champagneGoldMat);
  const outerFineTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.66, 0.009, 6, 48)), champagneGlowMat);
  outerStarRing.add(outerMainTorus, outerFineTorus);

  const tickGeo = tracker.geo(new THREE.BoxGeometry(0.022, 0.08, 0.020));
  const nodeBeadGeo = tracker.geo(new THREE.SphereGeometry(0.042, 10, 10));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tx = Math.cos(a) * 0.63;
    const ty = Math.sin(a) * 0.63;
    if (i % 2 === 0) {
      const bead = new THREE.Mesh(nodeBeadGeo, iceCyanGlowMat);
      bead.position.set(tx, ty, 0);
      outerStarRing.add(bead);
    } else {
      const tick = new THREE.Mesh(tickGeo, champagneGoldMat);
      tick.position.set(tx, ty, 0);
      tick.rotation.z = a - Math.PI * 0.5;
      outerStarRing.add(tick);
    }
  }
  starOrbitHub.add(outerStarRing);

  // 中环（冰青自发光精雕星轨 + 双侧香槟金护箍，反向旋转）
  const midStarRing = new THREE.Group();
  midStarRing.rotation.set(-0.48, -0.22, -0.26);
  const midMainTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.022, 10, 40)), iceCyanGlowMat);
  const midTrimA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.008, 6, 40)), champagneGoldMat);
  midTrimA.position.z = 0.024;
  const midTrimB = midTrimA.clone();
  midTrimB.position.z = -0.024;
  midStarRing.add(midMainTorus, midTrimA, midTrimB);

  const pearlGeo = tracker.geo(new THREE.SphereGeometry(0.032, 8, 8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const pearl = new THREE.Mesh(pearlGeo, champagneGlowMat);
    pearl.position.set(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0);
    midStarRing.add(pearl);
  }
  starOrbitHub.add(midStarRing);

  // 内环（细雕香槟金浑天星环 + 多面棱柱共振晶核，绝非裸八面体！）
  const innerStarRing = new THREE.Group();
  const innerTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.014, 8, 32)), champagneGlowMat);
  innerStarRing.add(innerTorus);
  starOrbitHub.add(innerStarRing);

  const corePrism = new THREE.Group();
  const prismUpper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.11, 0.17, 6)), iceCyanGlowMat);
  prismUpper.position.y = 0.125;
  const prismWaist = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 6)), iceCyanGlowMat);
  const prismLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.0, 0.17, 6)), iceCyanGlowMat);
  prismLower.position.y = -0.125;
  const prismBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.012, 6, 18)), champagneGoldMat);
  prismBezel.rotation.x = Math.PI * 0.5;
  corePrism.add(prismUpper, prismWaist, prismLower, prismBezel);
  starOrbitHub.add(corePrism);

  // 共振中心克制柔和双色辉晕 + 交互扩张共振波环（零 PointLight，严防星盘底座泛白过曝）
  const starHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x4ce8ff,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const starHalo = new THREE.Sprite(starHaloMat);
  starHalo.scale.set(1.45, 1.45, 1);
  starOrbitHub.add(starHalo);

  const resonanceWaveMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf4d58d,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const resonanceWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.62, 0.74, 36)), resonanceWaveMat);
  resonanceWaveRing.rotation.x = -Math.PI * 0.5;
  resonanceWaveRing.position.y = 0.036;
  starRingRoot.add(resonanceWaveRing);

  /* ==========================================================================
   * 【六】R7：英雄道具专属螺旋魔力星尘（H.createSunbeamDustMotes + 近相机距离 < 3.0m 渐隐防糊脸！）
   * ========================================================================== */
  function applyNearCameraFadeToDustMotes(dm, maxPx = 8.0) {
    if (!dm || !Array.isArray(dm.children)) return;
    for (let i = 0; i < dm.children.length; i++) {
      const ch = dm.children[i];
      if (ch && ch.isPoints && ch.material && ch.material.isShaderMaterial) {
        ch.material.vertexShader = /* glsl */ `
          attribute vec3 aColor;
          attribute float aSize;
          attribute float aPhase;
          uniform float uTime;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vTwinkle;
          varying float vNearFade;
          void main() {
            vColor = aColor;
            vTwinkle = 0.45 + 0.55 * sin(uTime * 1.85 + aPhase * 3.1);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            float camDist = length(mv.xyz);
            float dist = max(2.2, -mv.z);
            // 近相机距离 < 3.0m 强力渐隐裁剪，避免超大模糊蓝点糊在石碑与书台正前方
            vNearFade = smoothstep(2.2, 3.8, camDist) * smoothstep(1.9, 3.4, -mv.z);
            gl_PointSize = clamp(aSize * uPixelRatio * (7.2 / (dist + 2.8)), 1.5 * uPixelRatio, ${maxPx.toFixed(1)} * uPixelRatio);
            gl_Position = projectionMatrix * mv;
          }
        `;
        ch.material.needsUpdate = true;
      }
    }
  }

  const heroDustSpecs = [
    {
      x: swordDaisX, y: 1.85, z: swordDaisZ,
      opts: { count: 44, radius: 1.55, height: 3.1, colors: [0x7dd3fc, 0xe0f7ff, 0xf5dc93], size: 14, opacity: 0.68, speed: 0.44, seed: 941 },
    },
    {
      x: starRingX, y: 2.05, z: starRingZ,
      opts: { count: 48, radius: 1.45, height: 3.2, colors: [0xf4d58d, 0x7dd3fc, 0xfff8dc], size: 15, opacity: 0.72, speed: 0.48, seed: 942 },
    },
  ];
  heroDustSpecs.forEach((hd) => {
    const dm = H.createSunbeamDustMotes(tracker, hd.opts);
    applyNearCameraFadeToDustMotes(dm, 8.0);
    dm.position.set(hd.x, hd.y, hd.z);
    group.add(dm);
    dustAnimators.push(dm);
  });

  /* ==========================================================================
   * 【七】R8：新增 2 处原著 Act 09「风暴眼·风神试剑」史诗感 [E] 微交互
   *       坐标严格位于 walkBounds [-16.5..16.5, -2.4..2.5] 内，严避原景 4 交互与 2 出口：
   *         1. wind_altar_sword_scars         @ (-3.75, -0.35), r = 1.65
   *         2. wind_altar_resonant_star_ring  @ (+3.40, +0.05), r = 1.60
   * ========================================================================== */
  const fxState = {
    swordBurstTimer: 0,
    swordBurstTotal: 4.6,
    swordDialogIdx: 0,

    ringBurstTimer: 0,
    ringBurstTotal: 4.8,
    ringDialogIdx: 0,
  };

  const swordScarLines = [
    '石台斜裂的剑痕深达半尺，断面却光滑得像被骤风一笔裁开。半截青铜古剑仍钉在缝里，指尖靠过去时，能感到极细的冰风正顺着刃脊微微震颤。',
    '旁边摊开的羊皮剑谱已经被高空寒霜浸得发硬，边角留着几行不同笔迹的批注——「第三步切莫迎风硬顶」「听见风眼转静的一瞬再出剑」。看来以前站在这里试剑的人，也吃过不少苦头。',
    '仔细看的话，几道较浅的斩痕彼此交错，像有人反复在同一处拆解着风的轨迹；唯独正中那道最深的裂隙笔直贯穿石阶，大概便是风神当年随手回礼的一剑吧。',
    '高空的风把残页吹得哗啦作响，石缝里的霜蓝小花却纹丝不动。……好吧，既然连古人留下的剑痕都这么坦诚，待会儿试剑的时候，我也不能太偷懒了。',
  ];

  const starRingLines = [
    '冰青与香槟金两道星环彼此逆向错转，掌心刚一靠近，环身刻着的古风纹便轻轻亮了一圈。风暴眼里的魔力比山脚下清澈得多，连呼吸都觉得轻快了些。',
    '双环在交错的瞬间发出一声极清脆的共鸣，像冰晶敲在黄铜钟沿上。外围肆虐的狂风被它们细细梳理过一遍，落在祭坛石坪上的只剩下恰到好处的微风。',
    '如果把自己的魔力稍微调到和星环一致的频率……嗯，环心那枚棱晶立刻跟着转快了半拍。这种借力而非对抗的运转方式，和冰晶护盾的构筑思路倒是异曲同工。',
    '星环散出的微光在湿润石面上映出一圈淡金涟漪。站在万丈云海之上听着风声和星环共振，刚才那点面对列强试炼的紧张，反倒悄悄散去了不少。',
  ];

  function addPropInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, getSurfaceY(x, z), z);
    // 永久隐藏悬浮八面体菱标，仅保留靠近后平滑显现的地面微光细环
    for (let ci = 1; ci < m.group.children.length; ci++) {
      m.group.children[ci].visible = false;
    }
    const ringMesh = m.group.children[0] || null;
    if (ringMesh) {
      ringMesh.visible = false;
      if (ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity) {
        ringMesh.material.uniforms.uOpacity.value = 0;
      }
    }
    group.add(m.group);
    interactMarkers.push({ marker: m, ringMesh, x, z, fadeStart: 2.55, fadeFull: 1.45 });
  }
  addPropInteractMarker(-3.95, -0.35, 0x7dd3fc);
  addPropInteractMarker(6.10, 1.15, 0xe8c776);

  const interactables = [
    {
      id: 'wind_altar_sword_scars',
      label: '细察古剑痕石台与残锋剑迹',
      prompt: '按 [E] 细察古剑痕石台 · 聆听历代试剑者的斩风余韵',
      x: -3.95,
      z: -0.35,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.swordBurstTimer = fxState.swordBurstTotal;
        playSfx('crystal');
        scheduleEvent(0.24, () => playSfx('magic'));
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.8, x: swordDaisX, y: 1.65, z: swordDaisZ });

        const msg = swordScarLines[fxState.swordDialogIdx % swordScarLines.length];
        fxState.swordDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'wind_altar_resonant_star_ring',
      label: '触碰冰青与香槟金共振星环',
      prompt: '按 [E] 调谐共振星环 · 感应风暴眼内的魔力回响',
      x: 6.10,
      z: 1.15,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.ringBurstTimer = fxState.ringBurstTotal;
        playSfx('magic');
        scheduleEvent(0.26, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0xe8c776, intensity: 5.2, x: starRingX, y: 1.85, z: starRingZ });

        const msg = starRingLines[fxState.ringDialogIdx % starRingLines.length];
        fxState.ringDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【八】逐帧零 GC 动态驱动 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let outerRingAngle = 0;
  let midRingAngle = 0;
  let innerRingAngle = 0;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.12);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.72;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互高亮平滑脉动衰减
    let swordBoost = 0;
    if (fxState.swordBurstTimer > 0) {
      fxState.swordBurstTimer = Math.max(0, fxState.swordBurstTimer - safeDt);
      swordBoost = Math.sin((1 - fxState.swordBurstTimer / fxState.swordBurstTotal) * Math.PI);
    }
    let ringBoost = 0;
    if (fxState.ringBurstTimer > 0) {
      fxState.ringBurstTimer = Math.max(0, fxState.ringBurstTimer - safeDt);
      ringBoost = Math.sin((1 - fxState.ringBurstTimer / fxState.ringBurstTotal) * Math.PI);
    }
    const sharedBoost = Math.max(swordBoost, ringBoost);

    // 3. 古剑痕石台剑气裂隙脉动 + 残剑仅沿裂口平面内微颤共鸣（零侧向穿壁，严格限幅 <= 0.85 防过曝！）
    const scarPulse = 0.94 + 0.06 * Math.sin(elapsed * 3.1);
    scarGlowMat.emissiveIntensity = Math.min(0.85, (0.66 + dusk * 0.05 + night * 0.06 + swordBoost * 0.14 + lightning * 0.06) * scarPulse);
    steelBladeMat.emissiveIntensity = Math.min(0.72, 0.30 + swordBoost * 0.32 + lightning * 0.10);
    embeddedSwordGroup.rotation.x = Math.sin(elapsed * (2.6 + swordBoost * 9.0)) * (0.005 + swordBoost * 0.016);
    embeddedSwordGroup.rotation.z = 0;
    swordAuraMat.opacity = Math.min(0.32, (0.16 + night * 0.04 + swordBoost * 0.12) * scarPulse);
    const auraSc = 1.32 + swordBoost * 0.45 + Math.sin(elapsed * 3.6) * 0.08;
    swordAura.scale.set(auraSc, auraSc, 1);

    // 4. 冰青与香槟金共振星环双轴反向流畅旋转 + 交互共振波纹
    const spinRate = 1.0 + wind * 0.28 + ringBoost * 2.4;
    outerRingAngle += safeDt * 0.58 * spinRate;
    midRingAngle -= safeDt * 0.96 * spinRate;
    innerRingAngle += safeDt * 1.48 * spinRate;

    outerStarRing.rotation.z = outerRingAngle;
    outerStarRing.rotation.x = 0.32 + Math.sin(elapsed * 1.1) * 0.12;
    midStarRing.rotation.z = midRingAngle;
    midStarRing.rotation.y = -0.22 + Math.cos(elapsed * 1.35) * 0.16;
    innerStarRing.rotation.y = innerRingAngle;
    innerStarRing.rotation.x = 0.45 + elapsed * 0.65;

    starOrbitHub.position.y = 1.62 + Math.sin(elapsed * 1.8) * 0.06 + ringBoost * 0.12;
    corePrism.rotation.y = -elapsed * (1.2 + ringBoost * 3.4);
    corePrism.rotation.z = Math.sin(elapsed * 2.2) * 0.14;
    const prismSc = 1.0 + ringBoost * 0.24 + 0.05 * Math.sin(elapsed * 4.0);
    corePrism.scale.setScalar(prismSc);

    iceCyanGlowMat.emissiveIntensity = Math.min(0.84, (0.66 + night * 0.06 + sharedBoost * 0.14 + lightning * 0.06) * scarPulse);
    champagneGlowMat.emissiveIntensity = Math.min(0.84, (0.64 + dusk * 0.05 + night * 0.06 + ringBoost * 0.14 + lightning * 0.06) * scarPulse);
    starHaloMat.opacity = Math.min(0.34, 0.18 + night * 0.04 + ringBoost * 0.10 + lightning * 0.05);
    const sHaloSc = 1.42 + ringBoost * 0.45 + Math.sin(elapsed * 3.2) * 0.08;
    starHalo.scale.set(sHaloSc, sHaloSc, 1);

    if (ringBoost > 0.02) {
      const cyc = (elapsed * 1.15) % 1.0;
      const wSc = 0.85 + cyc * 2.65;
      resonanceWaveRing.scale.set(wSc, wSc, 1);
      resonanceWaveMat.opacity = (1.0 - cyc) * (1.0 - cyc) * ringBoost * 0.50;
      resonanceWaveRing.visible = true;
    } else {
      resonanceWaveRing.visible = false;
    }

    // 5. 古书书签与螺旋星尘动态呼吸
    swordManuals.update(elapsed);
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }

    // 6. 地面微交互光环近距渐显（远距 opacity = 0 完全隐去，并永久隐藏悬浮八面体）
    const hasPlayer = typeof safeEnv.playerX === 'number' && typeof safeEnv.playerZ === 'number';
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.marker.update(elapsed + i * 0.85);
      for (let ci = 1; ci < im.marker.group.children.length; ci++) {
        im.marker.group.children[ci].visible = false;
      }
      let prox = 0;
      if (hasPlayer) {
        const dist = Math.hypot(safeEnv.playerX - im.x, safeEnv.playerZ - im.z);
        prox = THREE.MathUtils.clamp((im.fadeStart - dist) / Math.max(0.01, im.fadeStart - im.fadeFull), 0, 1);
        prox = prox * prox * (3 - 2 * prox);
      }
      if (im.ringMesh) {
        im.ringMesh.visible = prox > 0.01;
        if (im.ringMesh.material && im.ringMesh.material.uniforms && im.ringMesh.material.uniforms.uOpacity) {
          im.ringMesh.material.uniforms.uOpacity.value *= prox;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    dustAnimators.length = 0;
    interactMarkers.length = 0;
    if (group.parent) group.parent.remove(group);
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
