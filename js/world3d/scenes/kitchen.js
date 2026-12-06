/**
 * kitchen.js
 * 《转生千金～到了异世界就要悠闲地生活》HD-2D 3D 场景模块
 * 场景：公爵府 · 暖炉大厨房（砖砌烤炉、铜锅列阵与焦糖麦香）
 *
 * 严格遵循五阶段只增不减创作法：
 *   1. 精制：三层纵深厨房空间、红陶格纹地砖、雪瓷护墙+蓝白公爵府釉面背板、橡木桁架与三座实体出口门廊
 *   2. 再精细化：红砖拱形烘焙烤炉、7件抛光红铜挂锅阵、百年橡木备餐长案、碗柜水池柴堆与满格细节道具
 *   3. 高质量化：GLSL 炭火余烬/火焰/寒雾着色器、丁达尔晨光柱、6套专属动态粒子系统与昼夜天气实时联动
 *   4. 创意化：焦糖布丁烘焙炉机关、香料调配魔导秤、红铜锅阵打击乐、偷尝冰糖苹果派、添薪旺炉与靠近感应
 *   5. 检查：零泄漏 tracker 全量资源托管、精准对齐 world-map-registry 双向出口与语法零错校验
 */

export const SCENE_META = {
  id: 'kitchen',
  name: '公爵府 · 暖炉大厨房',
  subtitle: '砖砌烤炉、铜锅列阵与焦糖麦香',
  isInterior: true,
  defaultTime: 'dawn',
  defaultWeather: 'clear',
  leafType: null, // 烤炉内已有局部 emberPool，严禁全屏漂浮大橘色光球
  walkBounds: { minX: -15.5, maxX: 15.5, minZ: -2.2, maxZ: 2.6 },
  camera: { height: 4.8, dist: 14.2, fov: 36, lookY: 2.2, minX: -10.5, maxX: 10.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '焦糖布丁烘焙炉机关（铰链铁门开合、滑轨出炉与焦糖香气涡旋）',
    '香料调配魔导秤（物理摆动双盘天平、秘方切换与五彩香料火花喷泉）',
    '红铜锅阵打击乐（七件抛光铜器分阶阻尼摇摆与金色音波光环）',
  ],
};

// 确定性伪随机数，用于保证程序化纹理与陈设细节稳定一致
function createSeededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_kitchen';

  // 辅助快捷函数：登记 CanvasTexture
  function makeCanvasTex(width, height, drawFn, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const c2d = canvas.getContext('2d');
    drawFn(c2d, width, height);
    const tex = tracker.tex(new THREE.CanvasTexture(canvas));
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
    return tex;
  }

  // 安全克隆贴图 + 独立平铺
  function cloneRepeat(baseTex, rx = 1, ry = 1) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全可选链 PBR 通道装填（绝不污染共享缓存贴图）
  function safePbr(kind, rx = 1, ry = 1, normalScaleVal = 0.85) {
    const out = {};
    try {
      const maps = typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null;
      const nSrc = maps?.normalMap || worldTex?.normals?.[kind] || null;
      const rSrc = maps?.roughnessMap || worldTex?.roughness?.[kind] || null;
      const bSrc = maps?.bumpMap || worldTex?.bumps?.[kind] || null;
      const nTex = cloneRepeat(nSrc, rx, ry);
      const rTex = cloneRepeat(rSrc, rx, ry);
      if (nTex) {
        out.normalMap = nTex;
        out.normalScale = new THREE.Vector2(normalScaleVal, normalScaleVal);
      } else {
        const bTex = cloneRepeat(bSrc, rx, ry);
        if (bTex) {
          out.bumpMap = bTex;
          out.bumpScale = 0.026 * normalScaleVal;
        }
      }
      if (rTex) out.roughnessMap = rTex;
    } catch (_) {}
    return out;
  }

  // 从本场景 CanvasTexture 安全派生 Sobel 法线贴图（带可选链兜底）
  function safeNormalFromTex(srcTex, strength = 1.8, rx = 1, ry = 1, normalScaleVal = 0.85) {
    const out = {};
    try {
      if (srcTex && typeof worldTex?.createNormalFromCanvas === 'function') {
        const nTex = worldTex.createNormalFromCanvas(srcTex, strength, { repeat: true, rx, ry });
        if (nTex) {
          tracker.tex(nTex);
          out.normalMap = nTex;
          out.normalScale = new THREE.Vector2(normalScaleVal, normalScaleVal);
        }
      }
    } catch (_) {}
    return out;
  }

  // 安全 LatheGeometry 构造器（防零半径与重复点 NaN 法线）
  function makeSafeLathe(pairs, segments = 18, minR = 0.002) {
    const pts = [];
    for (let i = 0; i < pairs.length; i++) {
      const rx = Math.max(minR, Number(pairs[i][0]) || minR);
      const ry = Number(pairs[i][1]) || 0;
      if (pts.length > 0) {
        const prev = pts[pts.length - 1];
        if (Math.hypot(rx - prev.x, ry - prev.y) < 1e-4) continue;
      }
      pts.push(new THREE.Vector2(rx, ry));
    }
    return tracker.geo(new THREE.LatheGeometry(pts, Math.max(6, segments)));
  }

  // =========================================================================
  // 阶段一 · 专属程序化纹理套装（全部在 buildScene 内生成并由 tracker 托管）
  // =========================================================================

  // 1. 柔和暖象牙石灰石 + 浅杏古陶土大尺度拼花地面三通道 512×512 PBR 套件（单砖明暗冷暖微差 ±8.5% + 深陷砖缝 AO/法线凹槽 + 微坑颗粒高对比粗糙度）
  const floorPbrSuite = (() => {
    if (typeof document === 'undefined' || !document.createElement) {
      return { map: null, normalMap: null, roughnessMap: null };
    }
    const sz = 512;
    const invSz = 1 / sz;
    const cMap = document.createElement('canvas');
    cMap.width = sz; cMap.height = sz;
    const mCtx = cMap.getContext('2d');
    const cRough = document.createElement('canvas');
    cRough.width = sz; cRough.height = sz;
    const rCtx = cRough.getContext('2d');
    const cNorm = document.createElement('canvas');
    cNorm.width = sz; cNorm.height = sz;
    const nCtx = cNorm.getContext('2d');
    if (!mCtx || !rCtx || !nCtx || typeof mCtx.createImageData !== 'function') {
      return { map: null, normalMap: null, roughnessMap: null };
    }

    const rng = createSeededRng(202601);
    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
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
    const makePeriodicNoise = (px, py, seed) => {
      const stride = px + 1;
      const tbl = new Float32Array(stride * (py + 1));
      for (let y = 0; y < py; y++) {
        for (let x = 0; x < px; x++) tbl[y * stride + x] = hash2i(x, y, seed);
        tbl[y * stride + px] = tbl[y * stride];
      }
      for (let x = 0; x <= px; x++) tbl[py * stride + x] = tbl[x];
      return (u, v) => {
        const fx = u * px;
        const fy = v * py;
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const tx = fx - x0;
        const ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx);
        const sy = ty * ty * (3 - 2 * ty);
        const ix = ((x0 % px) + px) % px;
        const iy = ((y0 % py) + py) % py;
        const i0 = iy * stride + ix;
        const a = tbl[i0] + (tbl[i0 + 1] - tbl[i0]) * sx;
        const b = tbl[i0 + stride] + (tbl[i0 + stride + 1] - tbl[i0 + stride]) * sx;
        return a + (b - a) * sy;
      };
    };

    const macroN = makePeriodicNoise(8, 8, 202611);
    const midN = makePeriodicNoise(24, 24, 202623);
    const fineN = makePeriodicNoise(64, 64, 202637);
    const pitN = makePeriodicNoise(48, 48, 202651);
    const edgeWarpN = makePeriodicNoise(32, 32, 202669);

    const cells = 4;
    const totalCells = cells * cells;
    const tileTone = new Float32Array(totalCells);
    const tileWarm = new Float32Array(totalCells);
    const tileWear = new Float32Array(totalCells);
    const tileHeight = new Float32Array(totalCells);
    const tileGradDir = new Float32Array(totalCells);
    for (let i = 0; i < totalCells; i++) {
      tileTone[i] = 1.0 + (rng() - 0.5) * 0.175;   // ±8.75% 单砖明暗微差
      tileWarm[i] = (rng() - 0.5) * 14.0;          // 单砖冷暖色温微差
      tileWear[i] = 0.45 + rng() * 0.55;           // 单砖中心磨润程度差异
      tileHeight[i] = (rng() - 0.5) * 0.055;       // 单砖微高差
      tileGradDir[i] = rng() * Math.PI * 2;
    }

    const mImg = mCtx.createImageData(sz, sz);
    const rImg = rCtx.createImageData(sz, sz);
    const nImg = nCtx.createImageData(sz, sz);
    const mDst = mImg.data;
    const rDst = rImg.data;
    const nDst = nImg.data;
    const height = new Float32Array(sz * sz);

    const groutHalf = 0.017;
    const bevelW = 0.036;

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowBase = y * sz;
      const fy = v * cells;
      const gy = Math.floor(fy) % cells;
      const ly = fy - Math.floor(fy);

      for (let x = 0; x < sz; x++) {
        const u = x * invSz;
        const fx = u * cells;
        const gx = Math.floor(fx) % cells;
        const lx = fx - Math.floor(fx);
        const tid = gy * cells + gx;
        const isApricot = ((gx + gy) & 1) === 0;

        const mNoise = macroN(u, v);
        const dNoise = midN(u, v);
        const fNoise = fineN(u, v);
        const pNoise = pitN(u, v);
        const speck = hash2i(x, y, 202687);

        // 手工凿石微不规则砖边，彻底破除机械直线塑料格感
        const eJitter = (edgeWarpN(u, v) - 0.5) * 0.008 + (fNoise - 0.5) * 0.004;
        const distLeft = lx + eJitter;
        const distRight = (1.0 - lx) - eJitter;
        const distTop = ly + eJitter;
        const distBot = (1.0 - ly) - eJitter;
        const edgeDist = Math.min(Math.min(distLeft, distRight), Math.min(distTop, distBot));

        // 砖体遮罩、倒角坡度与深陷砖缝 AO
        const tileMask = smoothstep(groutHalf - 0.004, groutHalf + 0.006, edgeDist);
        const bevelRamp = smoothstep(groutHalf, groutHalf + bevelW, edgeDist);
        const creviceAO = smoothstep(groutHalf * 0.5, groutHalf + bevelW * 2.2, edgeDist);

        // 四角法式精致小菱角嵌石及其微细嵌缝
        const cornerSum = Math.min(
          lx + ly,
          (1.0 - lx) + ly,
          lx + (1.0 - ly),
          (1.0 - lx) + (1.0 - ly)
        );
        const cabEdge = 0.145 + (fNoise - 0.5) * 0.004;
        const isCabochon = cornerSum < cabEdge ? 1.0 : 0.0;
        const cabJointDist = Math.abs(cornerSum - cabEdge);
        const cabGroove = (1.0 - smoothstep(0.004, 0.015, cabJointDist)) * tileMask;

        // 表面天然石灰石/古陶微蚀坑与细粒矿物起伏
        const pitDepth = pNoise < 0.24 ? Math.pow((0.24 - pNoise) / 0.24, 1.8) : 0.0;
        const darkFleck = speck < 0.045 ? (0.045 - speck) / 0.045 : 0.0;
        const quartzSpark = speck > 0.962 ? (speck - 0.962) / 0.038 : 0.0;

        // 1) 真实几何高度场（砖缝深凹 0.12、倒角斜坡、单砖高差、微坑与菱角细缝）
        const surfMicro =
          (mNoise - 0.5) * 0.052 +
          (dNoise - 0.5) * 0.044 +
          (fNoise - 0.5) * 0.030 +
          (speck - 0.5) * 0.018 -
          pitDepth * 0.14;
        const tileDome = 0.68 + tileHeight[tid] + bevelRamp * 0.12 + surfMicro - cabGroove * 0.14;
        const groutH = 0.12 + (dNoise - 0.5) * 0.04 + (speck - 0.5) * 0.03;
        height[rowBase + x] = clamp01(lerp(groutH, tileDome, tileMask));

        // 2) 漫反射颜色（单砖 ±8.75% 明暗 + 冷暖偏移 + 块内微渐变 + 深陷暖灰砂浆 AO）
        const useApricotColor = isCabochon > 0.5 ? !isApricot : isApricot;
        const tone = tileTone[tid];
        const warm = tileWarm[tid];
        const gAngle = tileGradDir[tid];
        const slabGrad = ((lx - 0.5) * Math.cos(gAngle) + (ly - 0.5) * Math.sin(gAngle)) * 12.0;

        let sr, sg, sb;
        if (useApricotColor) {
          sr = (212 + warm * 0.65) * tone + slabGrad;
          sg = (183 + warm * 0.30) * tone + slabGrad * 0.85;
          sb = (154 - warm * 0.42) * tone + slabGrad * 0.72;
        } else {
          sr = (231 + warm * 0.52) * tone + slabGrad * 0.85;
          sg = (223 + warm * 0.24) * tone + slabGrad * 0.82;
          sb = (208 - warm * 0.48) * tone + slabGrad * 0.75;
        }
        if (isCabochon > 0.5) {
          // 菱角小嵌石色泽略沉，增加古典拼花立体层次
          sr *= 0.94; sg *= 0.93; sb *= 0.92;
        }

        const mineralVar = (mNoise - 0.5) * 16 + (dNoise - 0.5) * 13 + (fNoise - 0.5) * 9;
        sr += mineralVar - pitDepth * 24 - darkFleck * 30 + quartzSpark * 14;
        sg += mineralVar * 0.94 - pitDepth * 22 - darkFleck * 27 + quartzSpark * 14;
        sb += mineralVar * 0.88 - pitDepth * 19 - darkFleck * 23 + quartzSpark * 15;

        // 左上微受光石棱 + 右下深咬缝微影 + 周围接触 AO
        const topLeftRim = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.15, Math.min(distTop, distLeft))) * tileMask;
        const botRightRim = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.15, Math.min(distBot, distRight))) * tileMask;
        const edgeLight = topLeftRim * 13.0 - botRightRim * 15.0;
        const aoMul = (0.76 + creviceAO * 0.24) * (1.0 - cabGroove * 0.24);
        sr = (sr + edgeLight) * aoMul;
        sg = (sg + edgeLight * 0.96) * aoMul;
        sb = (sb + edgeLight * 0.92) * aoMul;

        // 深陷暖灰褐砖缝砂浆（自然深陷 AO，比砖面暗约 40%，带粗糙砂砾噪点）
        const groutGrit = (dNoise - 0.5) * 18 + (speck - 0.5) * 14;
        const mr = 122 + groutGrit;
        const mg = 113 + groutGrit * 0.94;
        const mb = 102 + groutGrit * 0.88;

        const r = lerp(mr, sr, tileMask);
        const g = lerp(mg, sg, tileMask);
        const b = lerp(mb, sb, tileMask);

        // 3) 高对比度真实厨房石板粗糙度贴图（石板面 0.62–0.78 温润磨石零塑料反光，微坑/嵌缝 0.76–0.86，砖缝砂浆 0.92–0.98 深哑光）
        const centerWear = smoothstep(0.05, 0.26, edgeDist) * tileWear[tid];
        const baseRough = useApricotColor ? 0.735 : 0.685;
        let stoneBody =
          baseRough -
          centerWear * 0.055 +
          (1.0 - mNoise) * 0.048 +
          (dNoise - 0.5) * 0.068 +
          (fNoise - 0.5) * 0.042 +
          darkFleck * 0.045 -
          quartzSpark * 0.035;
        stoneBody = Math.max(0.62, Math.min(0.78, stoneBody));
        const tileRough = Math.min(0.86, stoneBody + pitDepth * 0.11 + (1.0 - creviceAO) * 0.09 + cabGroove * 0.13);
        const groutRough = Math.max(0.92, Math.min(0.98, 0.955 + (speck - 0.5) * 0.036 + (1.0 - dNoise) * 0.02));
        const finalRough = lerp(groutRough, tileRough, tileMask);
        const rb = (clamp01(finalRough) * 255 + 0.5) | 0;

        const p = (rowBase + x) << 2;
        mDst[p] = clamp255(r) | 0;
        mDst[p + 1] = clamp255(g) | 0;
        mDst[p + 2] = clamp255(b) | 0;
        mDst[p + 3] = 255;

        rDst[p] = rb;
        rDst[p + 1] = rb;
        rDst[p + 2] = rb;
        rDst[p + 3] = 255;
      }
    }

    // 4) 周期无缝 3×3 Sobel 切线空间法线贴图（严格从独立高度场推导，零 Albedo 伪台阶！）
    const nStrength = 3.35;
    for (let y = 0; y < sz; y++) {
      const ym = (y - 1 + sz) & (sz - 1);
      const yp = (y + 1) & (sz - 1);
      const rowM = ym * sz;
      const rowC = y * sz;
      const rowP = yp * sz;
      for (let x = 0; x < sz; x++) {
        const xm = (x - 1 + sz) & (sz - 1);
        const xp = (x + 1) & (sz - 1);
        const gx =
          (height[rowM + xp] + 2 * height[rowC + xp] + height[rowP + xp]) -
          (height[rowM + xm] + 2 * height[rowC + xm] + height[rowP + xm]);
        const gy =
          (height[rowP + xm] + 2 * height[rowP + x] + height[rowP + xp]) -
          (height[rowM + xm] + 2 * height[rowM + x] + height[rowM + xp]);
        let nx = -gx * nStrength;
        let ny = -gy * nStrength;
        let nz = 1.0;
        const invL = 1.0 / Math.hypot(nx, ny, nz);
        nx *= invL; ny *= invL; nz *= invL;
        const p = (rowC + x) << 2;
        nDst[p] = clamp255((nx * 0.5 + 0.5) * 255 + 0.5) | 0;
        nDst[p + 1] = clamp255((ny * 0.5 + 0.5) * 255 + 0.5) | 0;
        nDst[p + 2] = clamp255((nz * 0.5 + 0.5) * 255 + 0.5) | 0;
        nDst[p + 3] = 255;
      }
    }

    mCtx.putImageData(mImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);

    const configureTex = (canvas, isColor) => {
      const tex = tracker.tex(new THREE.CanvasTexture(canvas));
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(6.4, 3.2);
      if (isColor && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
      else if (!isColor && 'NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      return tex;
    };

    return {
      map: configureTex(cMap, true),
      normalMap: configureTex(cNorm, false),
      roughnessMap: configureTex(cRough, false),
    };
  })();
  const floorMap = floorPbrSuite.map;
  const floorNormalMap = floorPbrSuite.normalMap;
  const floorRoughMap = floorPbrSuite.roughnessMap;

  // 1b. 细腻提花织边厨房走道长毯 + 柔和锦缎暗纹（1024×256）
  const kitchenRunnerTex = makeCanvasTex(1024, 256, (c, w, h) => {
    const rng = createSeededRng(202699);
    // 温润古红陶绛红羊毛编织底色
    const baseG = c.createLinearGradient(0, 0, 0, h);
    baseG.addColorStop(0, '#7d302a');
    baseG.addColorStop(0.5, '#913b33');
    baseG.addColorStop(1, '#792d27');
    c.fillStyle = baseG;
    c.fillRect(0, 0, w, h);

    // 细腻经纬织物肌理
    for (let y = 0; y < h; y += 3) {
      c.fillStyle = y % 6 === 0 ? 'rgba(255,235,210,0.035)' : 'rgba(38,14,10,0.045)';
      c.fillRect(0, y, w, 1.5);
    }
    for (let x = 0; x < w; x += 5) {
      c.fillStyle = rng() > 0.5 ? 'rgba(255,240,220,0.03)' : 'rgba(42,16,12,0.035)';
      c.fillRect(x, 0, 2, h);
    }

    // 皇家蓝 + 香槟金双道提花织边
    c.fillStyle = '#253d6e';
    c.fillRect(0, 10, w, 24);
    c.fillRect(0, h - 34, w, 24);
    c.fillStyle = '#dec07c';
    c.fillRect(0, 8, w, 3);
    c.fillRect(0, 34, w, 3);
    c.fillRect(0, h - 37, w, 3);
    c.fillRect(0, h - 11, w, 3);
    c.fillStyle = 'rgba(244,225,180,0.65)';
    c.fillRect(0, 44, w, 2);
    c.fillRect(0, h - 46, w, 2);

    // 蓝带内连续回纹菱花提花
    c.strokeStyle = 'rgba(232,202,132,0.72)';
    c.lineWidth = 1.6;
    for (let x = 12; x < w - 12; x += 24) {
      [22, h - 22].forEach((by) => {
        c.beginPath();
        c.moveTo(x, by - 7);
        c.lineTo(x + 8, by);
        c.lineTo(x, by + 7);
        c.lineTo(x - 8, by);
        c.closePath();
        c.stroke();
      });
    }

    // 中央优雅暗纹雪晶藤蔓菱花锦缎
    for (let cx = 64; cx < w - 40; cx += 128) {
      c.save();
      c.translate(cx, h * 0.5);
      c.strokeStyle = 'rgba(232,196,136,0.22)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, -48);
      c.lineTo(44, 0);
      c.lineTo(0, 48);
      c.lineTo(-44, 0);
      c.closePath();
      c.stroke();

      c.fillStyle = 'rgba(238,206,148,0.14)';
      for (let k = 0; k < 4; k++) {
        c.save();
        c.rotate(k * Math.PI * 0.5);
        c.beginPath();
        c.ellipse(0, -20, 7, 15, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      c.fillStyle = 'rgba(222,192,124,0.3)';
      c.beginPath();
      c.arc(0, 0, 6, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // 左右两端收边提花织带
    [16, w - 34].forEach((ex) => {
      c.fillStyle = '#253d6e';
      c.fillRect(ex, 10, 18, h - 20);
      c.fillStyle = '#dec07c';
      c.fillRect(ex - 2, 10, 2.5, h - 20);
      c.fillRect(ex + 18, 10, 2.5, h - 20);
    });
  }, { repeat: false, srgb: true });

  // 2. 公爵府手绘代尔夫特青花釉面瓷砖背板（去硬粗蓝框与浴室网格感，增手绘晕染与砖面微色差）
  const ceramicBackTex = makeCanvasTex(512, 256, (c, w, h) => {
    const rng = createSeededRng(314159);
    // 柔暖象牙釉缝底色
    c.fillStyle = '#e0e3e6';
    c.fillRect(0, 0, w, h);
    const cols = 8;
    const rows = 4;
    const tw = w / cols;
    const th = h / rows;
    const tileTints = [
      ['#fbfbf9', '#eef2f6'],
      ['#f7f9fc', '#e9eff5'],
      ['#f9f7f2', '#edece6'],
      ['#f5f8fb', '#e6edf4'],
    ];
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * tw;
        const y = r * th;
        const cx = x + tw * 0.5;
        const cy = y + th * 0.5;
        const tint = tileTints[Math.floor(rng() * tileTints.length)];
        const grd = c.createLinearGradient(x, y, x + tw, y + th);
        grd.addColorStop(0, tint[0]);
        grd.addColorStop(1, tint[1]);
        c.fillStyle = grd;
        c.fillRect(x + 1.0, y + 1.0, tw - 2.0, th - 2.0);

        // 窑变手绘柔和釉面光泽晕染
        const glaze = c.createRadialGradient(cx - 8, cy - 8, 2, cx, cy, tw * 0.62);
        glaze.addColorStop(0, 'rgba(255,255,255,0.28)');
        glaze.addColorStop(1, 'rgba(182,196,214,0.08)');
        c.fillStyle = glaze;
        c.fillRect(x + 1.5, y + 1.5, tw - 3, th - 3);

        // 代尔夫特经典四角手绘纤细钴蓝卷草点缀（彻底取代生硬深蓝方框！）
        c.fillStyle = 'rgba(54, 102, 178, 0.34)';
        const corners = [
          [x + 6, y + 6, 1, 1],
          [x + tw - 6, y + 6, -1, 1],
          [x + 6, y + th - 6, 1, -1],
          [x + tw - 6, y + th - 6, -1, -1],
        ];
        corners.forEach(([kx, ky, dx, dy]) => {
          c.beginPath();
          c.arc(kx, ky, 2.0, 0, Math.PI * 2);
          c.fill();
          c.beginPath();
          c.arc(kx + dx * 4.5, ky + dy * 1.5, 1.2, 0, Math.PI * 2);
          c.arc(kx + dx * 1.5, ky + dy * 4.5, 1.2, 0, Math.PI * 2);
          c.fill();
        });

        // 柔和手绘青花水彩晕染中心花卉/雪晶纹（笔触柔和有层次）
        if ((r + col) % 2 === 0) {
          // 晕染水彩底晕
          const wash = c.createRadialGradient(cx, cy, 2, cx, cy, 21);
          wash.addColorStop(0, 'rgba(72, 124, 206, 0.24)');
          wash.addColorStop(0.65, 'rgba(128, 172, 232, 0.12)');
          wash.addColorStop(1, 'rgba(128, 172, 232, 0)');
          c.fillStyle = wash;
          c.beginPath();
          c.arc(cx, cy, 21, 0, Math.PI * 2);
          c.fill();

          for (let k = 0; k < 4; k++) {
            const ang = k * Math.PI * 0.5 + (rng() - 0.5) * 0.06;
            c.save();
            c.translate(cx, cy);
            c.rotate(ang);
            c.fillStyle = 'rgba(42, 90, 174, 0.62)';
            c.beginPath();
            c.moveTo(0, -4);
            c.quadraticCurveTo(6.5, -12, 0, -19);
            c.quadraticCurveTo(-6.5, -12, 0, -4);
            c.fill();
            c.fillStyle = 'rgba(114, 160, 224, 0.44)';
            c.beginPath();
            c.ellipse(7, -8, 2.2, 5.2, 0.68, 0, Math.PI * 2);
            c.fill();
            c.restore();
          }
          c.fillStyle = 'rgba(206, 168, 92, 0.72)';
          c.beginPath();
          c.arc(cx, cy, 3.2, 0, Math.PI * 2);
          c.fill();
        } else {
          // 轻盈代尔夫特小郁金香/六瓣冰霜星花
          c.strokeStyle = 'rgba(66, 118, 196, 0.42)';
          c.lineWidth = 1.3;
          c.beginPath();
          c.moveTo(cx, cy - 14);
          c.quadraticCurveTo(cx + 8, cy - 6, cx + 14, cy);
          c.quadraticCurveTo(cx + 8, cy + 6, cx, cy + 14);
          c.quadraticCurveTo(cx - 8, cy + 6, cx - 14, cy);
          c.quadraticCurveTo(cx - 8, cy - 6, cx, cy - 14);
          c.stroke();
          c.fillStyle = 'rgba(84, 136, 212, 0.48)';
          c.beginPath();
          c.arc(cx, cy, 3.8, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = 'rgba(248, 250, 252, 0.85)';
          c.beginPath();
          c.arc(cx, cy, 1.6, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
    // 顶部与底部典雅柔蓝卷草滚边（告别粗硬荧光蓝条）
    c.fillStyle = 'rgba(46, 88, 162, 0.72)';
    c.fillRect(0, 0, w, 6);
    c.fillRect(0, h - 6, w, 6);
    c.fillStyle = 'rgba(214, 180, 108, 0.78)';
    c.fillRect(0, 6, w, 2);
    c.fillRect(0, h - 8, w, 2);
  }, { repeat: true, rx: 5, ry: 1, srgb: true });

  // 3. 老红砖拱炉砖墙贴图（温润古陶红砖 + 浅暖灰泥缝）
  const ovenBrickTex = makeCanvasTex(512, 512, (c, w, h) => {
    const rng = createSeededRng(77188);
    c.fillStyle = '#8d7d6e';
    c.fillRect(0, 0, w, h);
    const rows = 14;
    const cols = 6;
    const rh = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * cw * 0.5;
      for (let k = -1; k <= cols; k++) {
        const bx = k * cw + off;
        const by = r * rh;
        const tone = (rng() - 0.5) * 28;
        const soot = rng() * 14;
        const red = Math.min(218, Math.max(122, 174 + tone - soot));
        const grn = Math.min(138, Math.max(66, 94 + tone * 0.52 - soot * 0.65));
        const blu = Math.min(110, Math.max(48, 70 + tone * 0.36 - soot * 0.55));
        c.fillStyle = `rgb(${red | 0},${grn | 0},${blu | 0})`;
        c.fillRect(bx + 2.2, by + 2.2, cw - 4.4, rh - 4.4);
        c.fillStyle = 'rgba(255,224,195,0.12)';
        c.fillRect(bx + 2.5, by + 2.5, cw - 5, 2.8);
      }
    }
  }, { repeat: true, rx: 2.2, ry: 2.2, srgb: true });

  // 3b. 烤炉石砌基座干净横砌暖奶白切石纹理（彻底消除台座脚底发霉竖纹！）
  const ovenBaseStoneTex = makeCanvasTex(512, 256, (c, w, h) => {
    const rng = createSeededRng(77412);
    c.fillStyle = '#c4b8a6';
    c.fillRect(0, 0, w, h);
    const rows = 5;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const cw = w / cols;
      const off = (r % 2) * cw * 0.5;
      for (let k = -1; k <= cols; k++) {
        const bx = k * cw + off;
        const by = r * rh;
        const d = (rng() - 0.5) * 14;
        const cr = (224 + d) | 0;
        const cg = (214 + d * 0.9) | 0;
        const cb = (198 + d * 0.8) | 0;
        c.fillStyle = `rgb(${cr},${cg},${cb})`;
        c.fillRect(bx + 1.8, by + 1.8, cw - 3.6, rh - 3.6);
        c.fillStyle = 'rgba(255,252,244,0.18)';
        c.fillRect(bx + 2, by + 2, cw - 4, 2.5);
        for (let s = 0; s < 10; s++) {
          c.fillStyle = rng() > 0.5 ? 'rgba(255,250,242,0.08)' : 'rgba(130,114,94,0.06)';
          c.fillRect(bx + 3 + rng() * (cw - 8), by + 3 + rng() * (rh - 8), 4 + rng() * 10, 2 + rng() * 4);
        }
      }
    }
  }, { repeat: true, rx: 1.5, ry: 1.2, srgb: true });

  // 4. 暖象牙灰泥上墙贴图（带柔细腻批刮纹理）
  const plasterTex = makeCanvasTex(256, 256, (c, w, h) => {
    const rng = createSeededRng(4419);
    c.fillStyle = '#ede3d2';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(255,252,244,0.15)' : 'rgba(138,116,90,0.075)';
      c.fillRect(rng() * w, rng() * h, 2 + rng() * 7, 2 + rng() * 5);
    }
  }, { repeat: true, rx: 4, ry: 2, srgb: true });

  // 5. 深橡木横梁与备餐台木纹贴图（独立克隆不污染共享 worldTex）
  const oakWoodTex = makeCanvasTex(512, 256, (c, w, h) => {
    const rng = createSeededRng(8842);
    c.fillStyle = '#5e3c24';
    c.fillRect(0, 0, w, h);
    const planks = 6;
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const y = p * ph;
      const d = (rng() - 0.5) * 22;
      c.fillStyle = `rgb(${(112 + d) | 0},${(72 + d * 0.75) | 0},${(45 + d * 0.55) | 0})`;
      c.fillRect(0, y + 1.5, w, ph - 3);
      for (let g = 0; g < 18; g++) {
        c.fillStyle = rng() > 0.4 ? 'rgba(38,20,10,0.12)' : 'rgba(218,172,118,0.09)';
        c.fillRect(0, y + 2 + rng() * (ph - 4), w, 1.5);
      }
    }
  }, { repeat: true, rx: 2, ry: 1, srgb: true });

  // 5b. 柴火天然树皮纹理 & 真实年轮断面纹理
  const logBarkTex = makeCanvasTex(256, 256, (c, w, h) => {
    const rng = createSeededRng(9123);
    c.fillStyle = '#6c4930';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 95; i++) {
      const x = rng() * w;
      const bw = 2 + rng() * 6;
      c.fillStyle = rng() > 0.45 ? 'rgba(42,24,14,0.34)' : 'rgba(156,118,82,0.24)';
      c.fillRect(x, 0, bw, h);
    }
    for (let k = 0; k < 45; k++) {
      c.fillStyle = 'rgba(32,18,10,0.28)';
      c.fillRect(rng() * w, rng() * h, 1 + rng() * 3, 18 + rng() * 44);
    }
  }, { repeat: true, rx: 1, ry: 1, srgb: true });

  const logEndGrainTex = makeCanvasTex(256, 256, (c, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const rng = createSeededRng(9124);
    // 树皮外圈
    c.fillStyle = '#4f331f';
    c.beginPath();
    c.arc(cx, cy, 126, 0, Math.PI * 2);
    c.fill();
    // 浅边材 -> 暖心材径向渐变
    const g = c.createRadialGradient(cx, cy, 8, cx, cy, 114);
    g.addColorStop(0.0, '#9e6c3f');
    g.addColorStop(0.38, '#c79660');
    g.addColorStop(0.82, '#e2be8a');
    g.addColorStop(1.0, '#cfa56e');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, 114, 0, Math.PI * 2);
    c.fill();
    // 真实年轮同心波纹
    for (let rad = 12; rad < 110; rad += 8.5) {
      c.strokeStyle = rad < 55 ? 'rgba(104,64,32,0.42)' : 'rgba(128,84,44,0.32)';
      c.lineWidth = 1.4 + (rad % 17 < 8 ? 0.6 : 0);
      c.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.22) {
        const wob = rad + Math.sin(a * 3 + rad) * 1.8 + (rng() - 0.5) * 1.2;
        const px = cx + Math.cos(a) * wob;
        const py = cy + Math.sin(a) * wob;
        if (a === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.stroke();
    }
    // 干裂放射状木纹细缝
    c.strokeStyle = 'rgba(72,42,20,0.48)';
    c.lineWidth = 2.0;
    for (let cr = 0; cr < 3; cr++) {
      const a = cr * 2.1 + 0.4;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6);
      c.lineTo(cx + Math.cos(a + 0.06) * (62 + cr * 14), cy + Math.sin(a + 0.06) * (62 + cr * 14));
      c.stroke();
    }
  }, { repeat: false, srgb: true });

  // 5c. 烤炉精致黄铜珐琅温度计表盘贴图（512×512 罗马数字 + 精密刻度 + 烘焙温区）
  const thermoDialTex = makeCanvasTex(512, 512, (c, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    // 温润古瓷象牙珐琅表盘底
    const bg = c.createRadialGradient(cx - 28, cy - 32, 16, cx, cy, 248);
    bg.addColorStop(0.0, '#fffdf6');
    bg.addColorStop(0.72, '#f5ebd6');
    bg.addColorStop(0.92, '#decba8');
    bg.addColorStop(1.0, '#b59664');
    c.fillStyle = bg;
    c.beginPath();
    c.arc(cx, cy, 250, 0, Math.PI * 2);
    c.fill();

    // 烘烤温区暖琥珀/绯红弧带（150°~280° 区段）
    c.lineWidth = 20;
    c.strokeStyle = 'rgba(217, 134, 46, 0.34)';
    c.beginPath();
    c.arc(cx, cy, 206, -Math.PI * 0.35, Math.PI * 0.15);
    c.stroke();
    c.strokeStyle = 'rgba(185, 56, 36, 0.38)';
    c.beginPath();
    c.arc(cx, cy, 206, Math.PI * 0.15, Math.PI * 0.42);
    c.stroke();

    // 双道复古黄铜墨线内环
    c.strokeStyle = '#3a2a1d';
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(cx, cy, 224, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(72,50,32,0.65)';
    c.beginPath();
    c.arc(cx, cy, 192, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(cx, cy, 132, 0, Math.PI * 2);
    c.stroke();

    // 60 道精密小刻度 + 12 道加粗主刻度
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI * 0.5;
      const major = i % 5 === 0;
      const r0 = major ? 192 : 206;
      const r1 = 222;
      c.strokeStyle = major ? '#261a12' : 'rgba(56,38,24,0.62)';
      c.lineWidth = major ? 4.5 : 2.0;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      c.stroke();
    }

    // 12 枚古典鎏金菱形与珠点小时刻度（严格零数字零文字）
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
      const tx = cx + Math.cos(a) * 161;
      const ty = cy + Math.sin(a) * 161;
      const isCardinal = i % 3 === 0;
      c.save();
      c.translate(tx, ty);
      c.rotate(a + Math.PI * 0.5);
      c.fillStyle = isCardinal ? '#241810' : '#5e3d1e';
      c.beginPath();
      if (isCardinal) {
        c.moveTo(0, -14);
        c.lineTo(8, 0);
        c.lineTo(0, 14);
        c.lineTo(-8, 0);
        c.closePath();
        c.fill();
        c.fillStyle = '#d4a644';
        c.beginPath();
        c.arc(0, 0, 3.6, 0, Math.PI * 2);
        c.fill();
      } else {
        c.moveTo(0, -10);
        c.lineTo(4.2, 0);
        c.lineTo(0, 10);
        c.lineTo(-4.2, 0);
        c.closePath();
        c.fill();
      }
      c.restore();
    }

    // 中心复古鎏金弧饰与六瓣冰晶公爵府徽记（纯几何无铭文）
    c.strokeStyle = 'rgba(124, 83, 40, 0.55)';
    c.lineWidth = 2.0;
    c.beginPath();
    c.arc(cx, cy, 68, -Math.PI * 0.72, -Math.PI * 0.28);
    c.stroke();
    c.beginPath();
    c.arc(cx, cy, 68, Math.PI * 0.28, Math.PI * 0.72);
    c.stroke();
    [-68, 68].forEach((oy) => {
      c.fillStyle = '#8c5c26';
      c.beginPath();
      c.moveTo(cx, cy + oy - 6);
      c.lineTo(cx + 5, cy + oy);
      c.lineTo(cx, cy + oy + 6);
      c.lineTo(cx - 5, cy + oy);
      c.closePath();
      c.fill();
    });
    c.strokeStyle = 'rgba(30, 74, 158, 0.55)';
    c.lineWidth = 2.4;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
      c.stroke();
    }
  }, { repeat: false, srgb: true });

  // 5d. 公爵府浮雕感黄铜蓝釉雪晶盾徽贴图（512×512）
  const crestShieldTex = makeCanvasTex(512, 512, (c, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    // 典雅深蓝珐琅底渐变
    const bg = c.createRadialGradient(cx, cy - 45, 22, cx, cy, 260);
    bg.addColorStop(0.0, '#2a62c8');
    bg.addColorStop(0.55, '#19408e');
    bg.addColorStop(1.0, '#0f275c');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 精细织金斜纹底暗花
    c.strokeStyle = 'rgba(232, 196, 114, 0.14)';
    c.lineWidth = 2;
    for (let i = -w; i < w * 2; i += 28) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + h, h);
      c.stroke();
    }

    // 描金盾形内描线
    c.strokeStyle = '#e5c16b';
    c.lineWidth = 10;
    c.strokeRect(30, 30, w - 60, h - 60);
    c.strokeStyle = 'rgba(255, 240, 190, 0.55)';
    c.lineWidth = 3;
    c.strokeRect(46, 46, w - 92, h - 92);

    // 中心描金八瓣雪晶鸢尾纹章
    c.save();
    c.translate(cx, cy - 8);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const major = k % 2 === 0;
      c.save();
      c.rotate(a);
      const len = major ? 132 : 86;
      const wid = major ? 18 : 11;
      const grad = c.createLinearGradient(0, 0, 0, -len);
      grad.addColorStop(0, '#fff2c2');
      grad.addColorStop(0.5, '#e2b552');
      grad.addColorStop(1, '#b8832c');
      c.fillStyle = grad;
      c.beginPath();
      c.moveTo(0, -14);
      c.quadraticCurveTo(wid, -len * 0.52, 0, -len);
      c.quadraticCurveTo(-wid, -len * 0.52, 0, -14);
      c.fill();
      if (major) {
        c.strokeStyle = '#f8e3a2';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(0, -len * 0.62);
        c.lineTo(24, -len * 0.78);
        c.moveTo(0, -len * 0.62);
        c.lineTo(-24, -len * 0.78);
        c.stroke();
      }
      c.restore();
    }
    // 中央镶钻金蕊
    c.fillStyle = '#fff5cf';
    c.beginPath();
    c.arc(0, 0, 22, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#b47d24';
    c.lineWidth = 5;
    c.stroke();
    c.restore();
  }, { repeat: false, srgb: true });

  // 5e. 手绘面粉肌理与烤面包割痕面团贴图（彻底告别水煮蛋！）
  const doughTex = makeCanvasTex(256, 256, (c, w, h) => {
    const rng = createSeededRng(6623);
    const bg = c.createRadialGradient(w * 0.45, h * 0.4, 10, w * 0.5, h * 0.5, 145);
    bg.addColorStop(0, '#f3dfb6');
    bg.addColorStop(0.6, '#e5c68f');
    bg.addColorStop(1, '#cfa467');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 轻拍手工白面粉云斑与发酵微孔
    for (let i = 0; i < 42; i++) {
      const fx = rng() * w;
      const fy = rng() * h;
      const fr = 10 + rng() * 28;
      const fg = c.createRadialGradient(fx, fy, 1, fx, fy, fr);
      fg.addColorStop(0, 'rgba(255,253,247,0.48)');
      fg.addColorStop(1, 'rgba(255,253,247,0)');
      c.fillStyle = fg;
      c.beginPath();
      c.arc(fx, fy, fr, 0, Math.PI * 2);
      c.fill();
    }
    for (let p = 0; p < 160; p++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(154,108,58,0.16)' : 'rgba(255,252,244,0.34)';
      c.beginPath();
      c.arc(rng() * w, rng() * h, 1 + rng() * 2.2, 0, Math.PI * 2);
      c.fill();
    }
    // 3 道欧包刀割切痕（浅褐微焦割口 + 奶黄内馅肌理）
    [-42, 0, 42].forEach((off) => {
      c.save();
      c.translate(w * 0.5 + off, h * 0.48);
      c.rotate(-0.42);
      c.fillStyle = 'rgba(136, 86, 38, 0.58)';
      c.beginPath();
      c.ellipse(0, 0, 48, 8.5, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(246, 224, 174, 0.78)';
      c.beginPath();
      c.ellipse(0, 1, 40, 4.5, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    });
  }, { repeat: false, srgb: true });

  // 5f. 编织藤篮、斑斓哑光苹果、羊皮纸香料标签、轮制陶纹陶罐、蓝条纹亚麻厨巾贴图
  const wickerTex = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#7d562d';
    c.fillRect(0, 0, w, h);
    const step = 16;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const alt = ((x / step + y / step) % 2) === 0;
        c.fillStyle = alt ? '#b3834a' : '#946534';
        c.fillRect(x + 1, y + 2, step - 2, step - 4);
        c.fillStyle = 'rgba(255,232,190,0.18)';
        c.fillRect(x + 1, y + 2, step - 2, 2.5);
        c.fillStyle = 'rgba(42,24,10,0.22)';
        c.fillRect(x + 1, y + step - 4, step - 2, 2);
      }
    }
  }, { repeat: true, rx: 3, ry: 2, srgb: true });

  const appleSkinTex = makeCanvasTex(128, 128, (c, w, h) => {
    const rng = createSeededRng(4201);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#b53a2e');
    g.addColorStop(0.55, '#a83428');
    g.addColorStop(1, '#c9883e');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 65; i++) {
      c.fillStyle = rng() > 0.45 ? 'rgba(222,174,88,0.26)' : 'rgba(112,26,22,0.22)';
      c.fillRect(rng() * w, rng() * h, 2 + rng() * 3, 10 + rng() * 24);
    }
    for (let s = 0; s < 55; s++) {
      c.fillStyle = 'rgba(246,230,185,0.24)';
      c.fillRect(rng() * w, rng() * h, 1.5, 1.5);
    }
  }, { repeat: false, srgb: true });

  const spiceLabelTex = makeCanvasTex(128, 96, (c, w, h) => {
    c.fillStyle = '#efe3c6';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#7a5732';
    c.lineWidth = 3;
    c.strokeRect(6, 6, w - 12, h - 12);
    c.strokeStyle = 'rgba(138, 96, 48, 0.5)';
    c.lineWidth = 1;
    c.strokeRect(11, 11, w - 22, h - 22);
    if (typeof H?.drawFantasyScript === 'function') {
      H.drawFantasyScript(c, w * 0.5, 38, w - 34, {
        size: 13,
        color: '#3b2616',
        accentColor: '#9a6f35',
        align: 'center',
        seed: 311,
        withFlourish: true,
      });
      H.drawFantasyScript(c, w * 0.5, 62, w - 46, {
        size: 8.5,
        color: '#6b4728',
        accentColor: '#9a6f35',
        align: 'center',
        seed: 317,
      });
    } else {
      c.fillStyle = '#6b4728';
      c.fillRect(24, 54, w - 48, 2);
      c.fillRect(34, 64, w - 68, 2);
    }
  }, { repeat: false, srgb: true });

  const terracottaPotTex = makeCanvasTex(256, 256, (c, w, h) => {
    const rng = createSeededRng(7821);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#9c5234');
    g.addColorStop(0.45, '#b66341');
    g.addColorStop(0.85, '#9d4f32');
    g.addColorStop(1.0, '#7c3d26');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // 手工拉坯细腻水平陶轮旋纹
    for (let y = 0; y < h; y += 5) {
      c.fillStyle = y % 10 === 0 ? 'rgba(255,214,180,0.12)' : 'rgba(66,28,14,0.14)';
      c.fillRect(0, y, w, 2);
    }
    // 典雅浅米白彩绘陶带饰纹
    c.fillStyle = 'rgba(238, 224, 196, 0.45)';
    c.fillRect(0, 74, w, 5);
    c.fillRect(0, 96, w, 4);
    c.strokeStyle = 'rgba(238, 224, 196, 0.52)';
    c.lineWidth = 2;
    c.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const py = 86 + Math.sin((x / w) * Math.PI * 16) * 5;
      if (x === 0) c.moveTo(x, py);
      else c.lineTo(x, py);
    }
    c.stroke();
    // 烧制窑变微斑
    for (let k = 0; k < 120; k++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(248,220,188,0.08)' : 'rgba(54,24,14,0.09)';
      c.fillRect(rng() * w, rng() * h, 4 + rng() * 10, 2 + rng() * 4);
    }
  }, { repeat: true, rx: 1, ry: 1, srgb: true });

  const towelLinenTex = makeCanvasTex(128, 256, (c, w, h) => {
    c.fillStyle = '#f4ecdc';
    c.fillRect(0, 0, w, h);
    // 柔和天然亚麻纬经交织纹理与轻柔布褶明暗
    for (let x = 0; x < w; x += 6) {
      const shade = 0.025 + 0.025 * Math.sin((x / w) * Math.PI * 6);
      c.fillStyle = `rgba(148,132,108,${shade.toFixed(3)})`;
      c.fillRect(x, 0, 2, h);
    }
    for (let y = 0; y < h; y += 4) {
      c.fillStyle = 'rgba(136,120,98,0.07)';
      c.fillRect(0, y, w, 1.5);
    }
    // 法式公爵府柔和雾蓝双条纹织边与下摆绣线
    c.fillStyle = '#385e99';
    c.fillRect(14, 0, 7, h);
    c.fillStyle = '#6284b8';
    c.fillRect(25, 0, 3, h);
    c.fillStyle = '#385e99';
    c.fillRect(w - 21, 0, 7, h);
    c.fillStyle = '#6284b8';
    c.fillRect(w - 28, 0, 3, h);
    c.fillStyle = 'rgba(56,94,153,0.36)';
    c.fillRect(0, h - 22, w, 5);
    c.fillStyle = 'rgba(255,252,245,0.45)';
    c.fillRect(0, h - 14, w, 2);
  }, { repeat: false, srgb: true });

  // 6. 冰糖苹果派金黄网格派皮贴图
  const applePieTex = makeCanvasTex(256, 256, (c, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    // 焦糖苹果内馅底色
    const bg = c.createRadialGradient(cx, cy, 12, cx, cy, 120);
    bg.addColorStop(0, '#c86a1c');
    bg.addColorStop(0.65, '#9e4710');
    bg.addColorStop(1, '#73310a');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // 烤至金黄酥脆的交叉格栅派皮
    c.lineWidth = 17;
    for (let i = -w; i <= w * 2; i += 38) {
      c.strokeStyle = '#e7a94e';
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + h, h);
      c.stroke();
      c.strokeStyle = '#f5ca78';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(i - 2, 0);
      c.lineTo(i + h - 2, h);
      c.stroke();
      c.lineWidth = 17;
    }
    for (let i = -w; i <= w * 2; i += 38) {
      c.strokeStyle = '#dc993c';
      c.beginPath();
      c.moveTo(i, h);
      c.lineTo(i + h, 0);
      c.stroke();
    }
    // 表面晶莹冰糖碎粒
    const rng = createSeededRng(5521);
    c.fillStyle = 'rgba(255,253,242,0.88)';
    for (let i = 0; i < 65; i++) {
      const rx = 35 + rng() * 186;
      const ry = 35 + rng() * 186;
      c.fillRect(rx, ry, 3.5, 3.5);
    }
    // 波浪花边派缘
    c.strokeStyle = '#cf852c';
    c.lineWidth = 18;
    c.beginPath();
    c.arc(cx, cy, 114, 0, Math.PI * 2);
    c.stroke();
  }, { repeat: false, srgb: true });

  // 7. 焦糖布丁琥珀镜面顶部贴图
  const puddingTopTex = makeCanvasTex(256, 256, (c, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const g = c.createRadialGradient(cx - 24, cy - 26, 8, cx, cy, 122);
    g.addColorStop(0, '#fff2b2');
    g.addColorStop(0.24, '#e68a24');
    g.addColorStop(0.68, '#9a3d0a');
    g.addColorStop(0.92, '#5c1e04');
    g.addColorStop(1, '#f7d37e');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, 126, 0, Math.PI * 2);
    c.fill();
    // 镜面焦糖高光弧
    c.fillStyle = 'rgba(255,252,235,0.52)';
    c.beginPath();
    c.ellipse(cx - 32, cy - 36, 36, 16, -0.5, 0, Math.PI * 2);
    c.fill();
  }, { repeat: false, srgb: true });

  // 8. 柔边高亮粒子贴图（火花、香气、水汽、寒雾通用）
  const softDiscTex = makeCanvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 2, 64, 64, 60);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.32, 'rgba(255,250,235,0.75)');
    g.addColorStop(0.7, 'rgba(255,230,190,0.22)');
    g.addColorStop(1, 'rgba(255,220,170,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }, { repeat: false, srgb: true });

  // 10. 主角贴地柔和椭圆接触阴影贴图（双层柔边衰减）
  const contactOvalTex = makeCanvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.78)');
    g.addColorStop(0.68, 'rgba(255,255,255,0.26)');
    g.addColorStop(0.92, 'rgba(255,255,255,0.03)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }, { repeat: false, srgb: false });

  // =========================================================================
  // 共享 PBR 材质库（全面安全挂接法线与粗糙度通道，全部登记 tracker）
  // =========================================================================
  const stonePorcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('ashlar', 3.0, 2.0, 0.72),
    color: 0xe6dfd3,
    roughness: 0.68,
    metalness: 0.06,
  }));
  const darkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('ashlar', 2.4, 2.0, 0.85),
    color: 0x5c5b5e,
    roughness: 0.84,
    metalness: 0.08,
  }));
  const oakDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 2.4, 1.4, 0.72),
    color: 0x7c5132,
    map: oakWoodTex,
    roughness: 0.64,
    metalness: 0.05,
  }));
  const oakWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 2.2, 1.4, 0.60),
    color: 0xc48e5a,
    map: oakWoodTex,
    roughness: 0.54,
    metalness: 0.04,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.2, 2.2, 0.45),
    color: 0x20242c,
    roughness: 0.44,
    metalness: 0.84,
  }));
  const forgedIronSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.0, 2.0, 0.42),
    color: 0x3b4452,
    roughness: 0.42,
    metalness: 0.78,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.0, 2.0, 0.24),
    color: 0xe0b553,
    roughness: 0.24,
    metalness: 0.9,
  }));
  const copperBrightMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.0, 2.0, 0.28),
    color: 0xe3844e,
    roughness: 0.18,
    metalness: 0.92,
    side: THREE.DoubleSide,
  }));
  const tinLiningMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 1.8, 1.8, 0.14),
    color: 0xe4ecf5,
    roughness: 0.2,
    metalness: 0.88,
    side: THREE.DoubleSide,
  }));
  const porcelainWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xebe4d6,
    roughness: 0.28,
    metalness: 0.04,
  }));
  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.34,
    metalness: 0.12,
  }));
  const crestEnamelMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: crestShieldTex,
    roughness: 0.28,
    metalness: 0.26,
  }));

  // 共享哥特浮雕盾形纹章构造器（黄铜倒角盾框 + 蓝釉雪晶描金纹章牌 + 顶冠，告别乐高六边形！）
  function makeHeraldicShield(sc = 1.0) {
    const sg = new THREE.Group();
    const outerShape = new THREE.Shape();
    outerShape.moveTo(-0.28, 0.30);
    outerShape.quadraticCurveTo(0, 0.36, 0.28, 0.30);
    outerShape.lineTo(0.28, 0.04);
    outerShape.bezierCurveTo(0.28, -0.18, 0.12, -0.32, 0, -0.40);
    outerShape.bezierCurveTo(-0.12, -0.32, -0.28, -0.18, -0.28, 0.04);
    outerShape.closePath();

    const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 16,
    }));
    const frameMesh = new THREE.Mesh(frameGeo, brassMat);
    sg.add(frameMesh);

    const innerShape = new THREE.Shape();
    innerShape.moveTo(-0.225, 0.245);
    innerShape.quadraticCurveTo(0, 0.295, 0.225, 0.245);
    innerShape.lineTo(0.225, 0.03);
    innerShape.bezierCurveTo(0.225, -0.145, 0.095, -0.26, 0, -0.325);
    innerShape.bezierCurveTo(-0.095, -0.26, -0.225, -0.145, -0.225, 0.03);
    innerShape.closePath();
    const faceGeo = tracker.geo(new THREE.ShapeGeometry(innerShape, 16));
    const fPos = faceGeo.attributes.position;
    const fUv = faceGeo.attributes.uv;
    for (let i = 0; i < fPos.count; i++) {
      fUv.setXY(i, (fPos.getX(i) + 0.23) / 0.46, (fPos.getY(i) + 0.33) / 0.63);
    }
    fUv.needsUpdate = true;
    const faceMesh = new THREE.Mesh(faceGeo, crestEnamelMat);
    faceMesh.position.z = 0.062;
    sg.add(faceMesh);

    // 盾顶三瓣黄铜小冠饰与底端滴珠
    [-0.12, 0, 0.12].forEach((cx, ci) => {
      const tip = new THREE.Mesh(
        tracker.geo(new THREE.OctahedronGeometry(ci === 1 ? 0.052 : 0.036, 0)),
        brassMat
      );
      tip.scale.set(0.85, 1.35, 0.65);
      tip.position.set(cx, ci === 1 ? 0.40 : 0.36, 0.03);
      sg.add(tip);
    });
    sg.scale.setScalar(sc);
    return sg;
  }

  // =========================================================================
  // 阶段一 · 宏伟三层纵深建筑骨架（地面、三段后墙、左右侧墙、橡木桁架顶棚）
  // =========================================================================

  // 1.1 暖象牙石砖与浅杏陶土大尺度拼花地面 + 提花织边流苏长毯（真实物理 roughnessMap 直驱，彻底告别塑料釉感）
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(floorMap ? { map: floorMap } : { color: 0xe6dac7 }),
    ...(floorNormalMap ? { normalMap: floorNormalMap, normalScale: new THREE.Vector2(0.88, 0.88) } : {}),
    ...(floorRoughMap ? { roughnessMap: floorRoughMap } : {}),
    roughness: floorRoughMap ? 1.0 : 0.74,
    metalness: 0.015,
    envMapIntensity: 0.28,
  }));
  const floorMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36, 18)), floorMat);
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, 0, 1.2);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // 细腻提花织边厨房走道长毯 + 两端柔和象牙金流苏（彻底告别平地楼梯压杆！）
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: kitchenRunnerTex,
    ...safePbr('tapestry', 6, 1.2, 0.34),
    roughness: 0.88,
    metalness: 0.02,
  }));
  const runnerMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(23.2, 2.18)), runnerMat);
  runnerMesh.rotation.x = -Math.PI * 0.5;
  runnerMesh.position.set(-0.2, 0.012, 0.55);
  runnerMesh.receiveShadow = true;
  root.add(runnerMesh);

  // 长毯左右两短边细腻流苏穗带（平贴地面 y=0.011）
  const fringeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6d4a8,
    roughness: 0.92,
  }));
  const fringeStrandGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.006, 0.028));
  const fringeCount = 26;
  const fringeInst = new THREE.InstancedMesh(fringeStrandGeo, fringeMat, fringeCount * 2);
  {
    const fd = new THREE.Object3D();
    let fi = 0;
    [-11.88, 11.48].forEach((fx) => {
      for (let i = 0; i < fringeCount; i++) {
        const fz = 0.55 - 1.04 + (i / (fringeCount - 1)) * 2.08;
        fd.position.set(fx, 0.011, fz);
        fd.rotation.set(0, ((i % 3) - 1) * 0.05, 0);
        fd.updateMatrix();
        fringeInst.setMatrixAt(fi++, fd.matrix);
      }
    });
    fringeInst.instanceMatrix.needsUpdate = true;
    root.add(fringeInst);
  }

  // 1.2 后墙三段式结构（z = -6.0）
  const wallWidth = 34.4;
  // 底部雪瓷石踢脚与护墙基座
  const dadoWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth, 1.35, 0.5)), stonePorcelainMat);
  dadoWall.position.set(0, 0.675, -6.15);
  dadoWall.receiveShadow = true;
  root.add(dadoWall);

  // 踢脚线深石压边
  const baseboard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth, 0.24, 0.62)), darkStoneMat);
  baseboard.position.set(0, 0.12, -6.08);
  root.add(baseboard);

  // 中段手绘代尔夫特青花釉面瓷砖拼花背板（柔和釉面微法线，去浴室网格感）
  const ceramicWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ceramicBackTex,
    ...safeNormalFromTex(ceramicBackTex, 0.65, 5, 1, 0.24),
    roughness: 0.24,
    metalness: 0.06,
  }));
  const ceramicWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(wallWidth, 2.25)), ceramicWallMat);
  ceramicWall.position.set(0, 2.45, -5.88);
  ceramicWall.receiveShadow = true;
  root.add(ceramicWall);

  // 瓷砖上下橡木雕花压条（按 6 根石壁柱与烤炉自然分段收口，彻底退让壁柱零切割穿模！）
  const pilasterXs = [-14.2, -8.2, -1.6, 5.2, 11.2, 14.8];
  const backRailSpans = [
    [-16.10, -14.54],
    [-13.86, -8.54],
    [-7.86, -6.52],
    [-2.48, -1.94],
    [-1.26, 4.86],
    [5.54, 10.86],
    [11.54, 14.46],
    [15.14, 16.10],
  ];
  [1.35, 3.58].forEach((my) => {
    backRailSpans.forEach(([x0, x1]) => {
      const spanW = x1 - x0;
      const xc = (x0 + x1) * 0.5;
      const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW, 0.12, 0.14)), oakDarkMat);
      rail.position.set(xc, my, -5.86);
      const railLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW, 0.04, 0.18)), oakWarmMat);
      railLip.position.set(xc, my + 0.068, -5.84);
      root.add(rail, railLip);
    });
  });

  // 上段暖象牙灰泥高墙（严格保持 BoxGeometry(34.4, 4.8, 0.5) @ (0, 5.95, -6.15) 供 far.js 探针开窗）
  const plasterWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plasterTex,
    ...safePbr('plaster', 4, 2, 0.62),
    roughness: 0.84,
    metalness: 0.02,
  }));
  const upperWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth, 4.8, 0.5)), plasterWallMat);
  upperWall.position.set(0, 5.95, -6.15);
  upperWall.receiveShadow = true;
  root.add(upperWall);

  // 后墙 6 根雪瓷白石雕花壁柱（柱头承托上方 6 根深橡木承重横梁，零共面锯齿）
  const pilGeo = tracker.geo(new THREE.BoxGeometry(0.68, 6.86, 0.62));
  const pilCoreRibGeo = tracker.geo(new THREE.BoxGeometry(0.32, 6.04, 0.08));
  const capGeo = tracker.geo(new THREE.BoxGeometry(0.96, 0.22, 0.84));
  const capNeckGeo = tracker.geo(new THREE.BoxGeometry(0.82, 0.16, 0.72));
  const baseGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.45, 0.78));
  const baseStepGeo = tracker.geo(new THREE.BoxGeometry(0.78, 0.18, 0.7));
  pilasterXs.forEach((px) => {
    const pil = new THREE.Mesh(pilGeo, stonePorcelainMat);
    pil.position.set(px, 3.43, -5.82);
    pil.castShadow = false;
    pil.receiveShadow = true;
    const pilRib = new THREE.Mesh(pilCoreRibGeo, stonePorcelainMat);
    pilRib.position.set(px, 3.56, -5.49);
    const cap = new THREE.Mesh(capGeo, stonePorcelainMat);
    cap.position.set(px, 6.88, -5.74);
    const capNeck = new THREE.Mesh(capNeckGeo, darkStoneMat);
    capNeck.position.set(px, 6.72, -5.76);
    const bs = new THREE.Mesh(baseGeo, darkStoneMat);
    bs.position.set(px, 0.22, -5.78);
    const bsStep = new THREE.Mesh(baseStepGeo, stonePorcelainMat);
    bsStep.position.set(px, 0.52, -5.78);
    root.add(pil, pilRib, cap, capNeck, bs, bsStep);
  });

  // 1.3 左右侧墙围合（专属灰泥法线、深石踢脚线、护墙橡木腰线与建筑石壁柱，彻底消灭右侧死墙！）
  const sidePlasterTex = cloneRepeat(plasterTex, 3.5, 2.2) || plasterTex;
  const sidePlasterMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: sidePlasterTex,
    ...safePbr('plaster', 3.8, 2.4, 0.82),
    ...safeNormalFromTex(plasterTex, 1.35, 3.5, 2.2, 0.58),
    color: 0xf4ecdf,
    roughness: 0.82,
    metalness: 0.02,
  }));
  const sideWallGeo = tracker.geo(new THREE.BoxGeometry(0.5, 8.4, 15.8));
  const leftWall = new THREE.Mesh(sideWallGeo, sidePlasterMat);
  leftWall.position.set(-16.35, 4.2, 1.1);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(sideWallGeo, sidePlasterMat);
  rightWall.position.set(16.35, 4.2, 1.1);
  rightWall.receiveShadow = true;
  root.add(leftWall, rightWall);

  // 左右侧墙护墙石基 + 深青石踢脚线 + 橡木腰线压条（严密退让三座门洞，零穿模）
  const sideDadoGeo = tracker.geo(new THREE.BoxGeometry(0.5, 1.38, 15.6));
  const leftDado = new THREE.Mesh(sideDadoGeo, stonePorcelainMat);
  leftDado.position.set(-16.25, 0.69, 1.1);
  const rightDado = new THREE.Mesh(sideDadoGeo, stonePorcelainMat);
  rightDado.position.set(16.25, 0.69, 1.1);
  root.add(leftDado, rightDado);

  // 侧墙分段踢脚线与橡木护墙压线（精准避让左侧 dining/hallway 与右侧 cellar 门洞）
  const sideTrimSegments = [
    // 右侧墙（避开地窖拱门 z ∈ [-1.0, 1.8]）
    { side: 1, z0: -5.85, z1: -1.05 },
    { side: 1, z0: 1.85, z1: 6.4 },
    // 左侧墙（避开传菜拱门 z ∈ [-2.25, 0.15] 与后廊门 z ∈ [0.45, 2.85]）
    { side: -1, z0: -5.85, z1: -2.25 },
    { side: -1, z0: 2.85, z1: 6.4 },
  ];
  sideTrimSegments.forEach((seg) => {
    const len = seg.z1 - seg.z0;
    const zc = (seg.z0 + seg.z1) * 0.5;
    const wx = seg.side * 15.98;
    const sb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.26, len)), darkStoneMat);
    sb.position.set(wx, 0.13, zc);
    const dadoRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.12, len)), oakDarkMat);
    dadoRail.position.set(wx, 1.40, zc);
    const dadoLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.045, len)), oakWarmMat);
    dadoLip.position.set(wx, 1.47, zc);
    const upperFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.12, len)), oakDarkMat);
    upperFrieze.position.set(wx, 3.60, zc);
    const sideTileBand = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(len, 2.08)), ceramicWallMat);
    sideTileBand.rotation.y = -seg.side * Math.PI * 0.5;
    sideTileBand.position.set(seg.side * 16.06, 2.52, zc);
    root.add(sb, dadoRail, dadoLip, upperFrieze, sideTileBand);
  });
  // 右侧墙额外增加 2 根建筑转角石壁柱（z = -4.2 与 z = 3.2，彻底打破死墙平调）
  [
    { side: 1, z: -4.25 },
    { side: 1, z: 3.15 },
    { side: -1, z: -4.25 },
    { side: -1, z: 3.55 },
  ].forEach((sp) => {
    const sPil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 7.5, 0.52)), stonePorcelainMat);
    sPil.position.set(sp.side * 15.96, 3.75, sp.z);
    sPil.receiveShadow = true;
    const sBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.36, 0.64)), darkStoneMat);
    sBase.position.set(sp.side * 15.94, 0.18, sp.z);
    const sCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.22, 0.68)), stonePorcelainMat);
    sCap.position.set(sp.side * 15.94, 7.36, sp.z);
    root.add(sPil, sBase, sCap);
  });

  // 1.4 粗壮百年深橡木天花承重横梁与欧式弧形牛腿桁架屋顶
  const ceilingPlate = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36, 18)), oakDarkMat);
  ceilingPlate.rotation.x = Math.PI * 0.5;
  ceilingPlate.position.set(0, 7.85, 1.0);
  root.add(ceilingPlate);

  // 纵向主大梁（贯穿左右）
  [-4.4, -1.2, 2.2, 5.4].forEach((bz) => {
    const longBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.4, 0.36, 0.36)), oakDarkMat);
    longBeam.position.set(0, 7.38, bz);
    root.add(longBeam);
  });

  // 欧式曲线木托臂牛腿几何体（ExtrudeGeometry 弧形切肩斜撑，精准稳落于后墙石壁柱柱面之上）
  const trussCorbelShape = new THREE.Shape();
  trussCorbelShape.moveTo(0, 0);
  trussCorbelShape.lineTo(0, -1.18);
  trussCorbelShape.lineTo(0.22, -1.18);
  trussCorbelShape.quadraticCurveTo(0.34, -0.48, 1.16, -0.18);
  trussCorbelShape.lineTo(1.16, 0);
  trussCorbelShape.closePath();
  const trussCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(trussCorbelShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  trussCorbelGeo.translate(0, 0, -0.14);
  const beamBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.54, 6));
  beamBoltGeo.rotateZ(Math.PI * 0.5);

  // 6 根横向承重桁架主梁严格对齐后墙 6 根石壁柱 pilasterXs（100% 避让三扇高窗与铜锅架铁链！）
  pilasterXs.forEach((bx) => {
    const crossBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.48, 14.4)), oakDarkMat);
    crossBeam.position.set(bx, 7.18, 0.8);
    crossBeam.castShadow = true;
    root.add(crossBeam);

    // 贴合对应石壁柱正面的雕花曲线橡木牛腿托架（脚底稳落于 near.js y=5.74 石雕托座）
    const corbel = new THREE.Mesh(trussCorbelGeo, oakDarkMat);
    corbel.rotation.y = -Math.PI * 0.5;
    corbel.position.set(bx, 6.96, -5.52);
    root.add(corbel);

    // 精工青灰锻铁加固铁箍与黄铜穿心螺栓
    [-3.2, 1.2].forEach((iz) => {
      const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.49, 0.52, 0.16)), forgedIronSlateMat);
      strap.position.set(bx, 7.18, iz);
      const bolt1 = new THREE.Mesh(beamBoltGeo, brassMat);
      bolt1.position.set(bx, 7.31, iz);
      const bolt2 = new THREE.Mesh(beamBoltGeo, brassMat);
      bolt2.position.set(bx, 7.05, iz);
      root.add(strap, bolt1, bolt2);
    });
  });

  // 1.5 两扇清透高窗（压低过曝灯箱亮度透出 kitchen_far.webp）+ 细长多叶迷迭香/罗勒窗台盆栽
  const kitchenWindows = [];
  const sillPotMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: terracottaPotTex,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const sillSoilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3a281c, roughness: 0.96 }));
  const rosemaryStemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c4a36, roughness: 0.88 }));
  const rosemaryLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4f7558, roughness: 0.78 }));
  const rosemaryTipMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9cb8d8, roughness: 0.72 }));
  const basilStemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x47733a, roughness: 0.82 }));
  const basilLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b7a38, roughness: 0.54, side: THREE.DoubleSide }));
  const basilLeafLightMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x529448, roughness: 0.52, side: THREE.DoubleSide }));

  const rosemaryNeedleGeo = tracker.geo(new THREE.BoxGeometry(0.011, 0.052, 0.006));
  const basilBladeGeo = tracker.geo(new THREE.SphereGeometry(0.042, 7, 5));
  basilBladeGeo.scale(1.15, 0.14, 0.72);

  function buildSillHerbPot(kind, seedVal) {
    const rng = createSeededRng(seedVal);
    const pg = new THREE.Group();
    const potBody = new THREE.Mesh(
      makeSafeLathe([
        [0.003, 0.0], [0.095, 0.0], [0.132, 0.18], [0.145, 0.195],
        [0.145, 0.235], [0.128, 0.235], [0.122, 0.19], [0.003, 0.18],
      ], 14),
      sillPotMat
    );
    const soil = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.12, 12)), sillSoilMat);
    soil.rotation.x = -Math.PI * 0.5;
    soil.position.y = 0.205;
    pg.add(potBody, soil);

    if (kind === 'rosemary') {
      // 细长多枝针叶迷迭香（7 支弧展枝条 + 轮生针叶 + 淡蓝花蕾）
      for (let s = 0; s < 7; s++) {
        const ang = (s / 7) * Math.PI * 2 + rng() * 0.4;
        const h = 0.26 + rng() * 0.14;
        const tilt = 0.14 + rng() * 0.22;
        const sprig = new THREE.Group();
        sprig.position.set(Math.cos(ang) * 0.032, 0.2, Math.sin(ang) * 0.032);
        sprig.rotation.set(Math.sin(ang) * tilt, ang, -Math.cos(ang) * tilt);
        const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.008, h, 5)), rosemaryStemMat);
        stem.position.y = h * 0.5;
        sprig.add(stem);
        for (let lv = 0; lv < 7; lv++) {
          const ly = 0.05 + (lv / 6) * (h - 0.06);
          for (let side = 0; side < 3; side++) {
            const la = side * 2.094 + lv * 0.9;
            const nd = new THREE.Mesh(rosemaryNeedleGeo, lv === 6 && side === 0 ? rosemaryTipMat : rosemaryLeafMat);
            nd.position.set(Math.cos(la) * 0.018, ly, Math.sin(la) * 0.018);
            nd.rotation.set(Math.sin(la) * 0.65, la, -Math.cos(la) * 0.65);
            sprig.add(nd);
          }
        }
        pg.add(sprig);
      }
    } else {
      // 细长多叶甜罗勒（6 支翠绿分叉茎 + 舒展对生卵形嫩叶，告别绿色西兰花塑料球！）
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2 + rng() * 0.45;
        const h = 0.22 + rng() * 0.12;
        const tilt = 0.18 + rng() * 0.2;
        const sprig = new THREE.Group();
        sprig.position.set(Math.cos(ang) * 0.036, 0.2, Math.sin(ang) * 0.036);
        sprig.rotation.set(Math.sin(ang) * tilt, ang, -Math.cos(ang) * tilt);
        const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.007, h, 5)), basilStemMat);
        stem.position.y = h * 0.5;
        sprig.add(stem);
        for (let pair = 0; pair < 4; pair++) {
          const ly = 0.06 + (pair / 3.2) * (h - 0.05);
          const sc = 0.72 + (1 - pair / 5) * 0.42;
          [-1, 1].forEach((side) => {
            const lf = new THREE.Mesh(basilBladeGeo, pair % 2 === 0 ? basilLeafMat : basilLeafLightMat);
            lf.position.set(side * 0.036, ly, (pair % 2 === 0 ? 1 : -1) * 0.012);
            lf.rotation.set(0.22, pair * 1.15, side * -0.42);
            lf.scale.setScalar(sc);
            sprig.add(lf);
          });
        }
        pg.add(sprig);
      }
    }
    return pg;
  }

  function createKitchenHighWindow(wx, wy, wz, shaftZRot) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);

    // 统一真哥特尖拱窗（移除超出拱廓的矩形黑木外框 topF/sideL/sideR 与多余粗黑井字格，三层几何 100% 契合零黑耳朵！）
    const wW = 2.8;
    const wH = 2.35;
    const botSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wW + 0.56, 0.22, 0.54)), stonePorcelainMat);
    botSill.position.set(0, -wH * 0.5 - 0.08, 0.16);
    wg.add(botSill);

    // 清透微反光真哥特拱形玻璃背板（精准匹配 near.js 拱窗轮廓，命名供 far.js 可逆接管）
    const paneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf4ff,
      emissive: new THREE.Color(0xbcd8f8),
      emissiveIntensity: 0.16,
      roughness: 0.12,
      metalness: 0.06,
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
    }));
    const archHalfW = 1.40;
    const archY0 = -1.17;
    const archSpringY = 0.44;
    const archApexY = 1.29;
    const archRise = archApexY - archSpringY;
    const archPaneShape = new THREE.Shape();
    archPaneShape.moveTo(-archHalfW, archY0);
    archPaneShape.lineTo(-archHalfW, archSpringY);
    archPaneShape.quadraticCurveTo(-archHalfW, archSpringY + archRise * 0.62, 0, archApexY);
    archPaneShape.quadraticCurveTo(archHalfW, archSpringY + archRise * 0.62, archHalfW, archSpringY);
    archPaneShape.lineTo(archHalfW, archY0);
    archPaneShape.closePath();
    const pane = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(archPaneShape, 18)), paneMat);
    pane.name = 'kitchen_high_window_pane';
    pane.position.z = -0.02;
    wg.add(pane);

    // 窗台细长多叶迷迭香与罗勒盆栽
    [-0.78, 0.72].forEach((px, idx) => {
      const herbPot = buildSillHerbPot(idx % 2 === 0 ? 'rosemary' : 'basil', Math.abs(Math.round(wx * 31)) + idx * 97 + 11);
      herbPot.position.set(px, -wH * 0.5 + 0.02, 0.24);
      wg.add(herbPot);
    });

    // 克制柔和的体积丁达尔斜射光束（柔边低条纹，绝无生硬光柱边界）
    const shaft = H.createVolumetricShaft(tracker, {
      topR: 1.05,
      botR: 2.45,
      height: 11.0,
      color: 0xf4e8ce,
      opacity: 0.085,
      readabilityBoost: 0.66,
      streakIntensity: 0.54,
    });
    shaft.mesh.position.set(Math.sin(shaftZRot) * 2.2, -3.1, 4.1);
    shaft.mesh.rotation.set(0.58, 0, shaftZRot);
    shaft.mesh.userData = shaft.mesh.userData || {};
    shaft.mesh.userData.isVolumetricShaft = true;
    wg.add(shaft.mesh);

    root.add(wg);
    kitchenWindows.push({ paneMat, shaft });
  }
  createKitchenHighWindow(-11.1, 5.05, -5.85, -0.22);
  createKitchenHighWindow(8.2, 5.05, -5.85, -0.18);

  // =========================================================================
  // 阶段一 · 三座实体出口门廊（严格与 buildPortalsFromMeta 对齐）
  // =========================================================================
  const portalOverrides = {
    dining: { x: -14.2, z: -0.9, spawnX: -12.3, spawnZ: -0.8, radius: 2.15, color: 0xfbbf24 },
    hallway: { x: -14.2, z: 1.5, spawnX: -12.3, spawnZ: 1.4, radius: 2.15, color: 0x60a5fa },
    cellar: { x: 14.2, z: 0.4, spawnX: 12.2, spawnZ: 0.5, radius: 2.2, color: 0x38bdf8 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0.2, 1.05];
  // 适度收束出口地面圈尺寸，保持地面清雅不杂乱
  portalMarkers.forEach((mk) => {
    if (mk && mk.group && mk.group.children && mk.group.children[0]) {
      mk.group.children[0].scale.setScalar(0.76);
    }
  });

  // 出口实体 1：左侧偏后 · 配餐拱门与鎏金传菜窗台（dining: x=-14.2, z=-0.9）
  const diningDoorGroup = new THREE.Group();
  diningDoorGroup.position.set(-15.72, 0, -1.05);
  diningDoorGroup.rotation.y = Math.PI * 0.5;
  root.add(diningDoorGroup);

  const diningGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd584 }));
  const diningBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.75, 3.05)), diningGlowMat);
  diningBack.position.set(0, 1.55, -0.12);
  diningDoorGroup.add(diningBack);

  // 白石门柱 + 半圆石拱
  [-0.96, 0.96].forEach((sx) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 2.75, 0.44)), stonePorcelainMat);
    col.position.set(sx, 1.38, 0.08);
    diningDoorGroup.add(col);
  });
  const diningArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.16, 10, 22, Math.PI)), stonePorcelainMat);
  diningArch.position.set(0, 2.68, 0.12);
  diningDoorGroup.add(diningArch);

  // 鎏金传菜窗台与银质保温餐罩
  const passCounter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.14, 0.62)), brassMat);
  passCounter.position.set(0, 1.06, 0.32);
  const clocheMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdce4ef, roughness: 0.14, metalness: 0.94 }));
  const clocheBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 16)), clocheMat);
  clocheBase.position.set(-0.28, 1.15, 0.34);
  const clocheDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    clocheMat
  );
  clocheDome.position.set(-0.28, 1.17, 0.34);
  const clocheKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.045, 8, 8)), brassMat);
  clocheKnob.position.set(-0.28, 1.47, 0.34);
  const callBell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.09, 0.08, 12)), brassMat);
  callBell.position.set(0.45, 1.17, 0.36);
  diningDoorGroup.add(passCounter, clocheBase, clocheDome, clocheKnob, callBell);

  const diningLight = new THREE.PointLight(0xffcb6e, 2.4, 10, 1.7);
  diningLight.position.set(-14.6, 2.3, -0.95);
  root.add(diningLight);

  // 出口实体 2：左侧偏前 · 公爵府白石门框后廊木门（hallway: x=-14.2, z=1.5）
  const hallwayDoorGroup = new THREE.Group();
  hallwayDoorGroup.position.set(-15.72, 0, 1.65);
  hallwayDoorGroup.rotation.y = Math.PI * 0.5;
  root.add(hallwayDoorGroup);

  const hFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 3.25, 0.42)), stonePorcelainMat);
  hFrameL.position.set(-0.92, 1.625, 0.08);
  const hFrameR = hFrameL.clone();
  hFrameR.position.x = 0.92;
  const hLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.26, 0.32, 0.52)), stonePorcelainMat);
  hLintel.position.set(0, 3.32, 0.12);
  const hDoorLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 3.12, 0.16)), oakDarkMat);
  hDoorLeaf.position.set(0, 1.56, -0.02);
  // 门板镶框与黄铜门环
  const hInsetTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 1.05, 0.05)), oakWarmMat);
  hInsetTop.position.set(0, 2.25, 0.07);
  const hInsetBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 1.05, 0.05)), oakWarmMat);
  hInsetBot.position.set(0, 0.9, 0.07);
  const hRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.022, 8, 16)), brassMat);
  hRing.position.set(0.52, 1.48, 0.14);
  // 门楣公爵府浮雕黄铜蓝釉盾徽
  const crestShield = makeHeraldicShield(0.82);
  crestShield.position.set(0, 3.34, 0.36);
  hallwayDoorGroup.add(hFrameL, hFrameR, hLintel, hDoorLeaf, hInsetTop, hInsetBot, hRing, crestShield);

  // 出口实体 3：右侧 · 铆钉橡木地窖斜坡拱门、下沉石阶与冷雾对比（cellar: x=14.2, z=0.4）
  const cellarDoorGroup = new THREE.Group();
  cellarDoorGroup.position.set(15.72, 0, 0.4);
  cellarDoorGroup.rotation.y = -Math.PI * 0.5;
  root.add(cellarDoorGroup);

  // 深邃幽蓝拱洞背景
  const cellarVoidMat = tracker.mat(new THREE.ShaderMaterial({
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
        float mist = 0.5 + 0.5 * sin(vUv.x * 7.0 + uTime * 1.1) * cos(vUv.y * 5.0 - uTime * 0.8);
        vec3 deep = vec3(0.04, 0.10, 0.22);
        vec3 chill = vec3(0.20, 0.54, 0.84);
        float lower = smoothstep(0.95, 0.05, vUv.y);
        vec3 col = mix(deep, chill, lower * (0.48 + 0.28 * mist));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const cellarBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.15, 3.25)), cellarVoidMat);
  cellarBack.position.set(0, 1.62, -0.18);
  cellarDoorGroup.add(cellarBack);

  // 粗犷暗石拱门框与拱券石块
  [-1.12, 1.12].forEach((cx) => {
    const jam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 2.55, 0.64)), darkStoneMat);
    jam.position.set(cx, 1.275, 0.08);
    cellarDoorGroup.add(jam);
  });
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    const vx = Math.cos(a) * 1.12;
    const vy = 2.48 + Math.sin(a) * 1.04;
    const voussoir = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.28, 0.68)), darkStoneMat);
    voussoir.position.set(vx, vy, 0.08);
    voussoir.rotation.z = a - Math.PI * 0.5;
    cellarDoorGroup.add(voussoir);
  }

  // 半虚掩向厨房微敞的厚重铆钉铁箍橡木门（露出幽蓝石拱与下沉石阶，绝不穿墙）
  const cellarLeafPivot = new THREE.Group();
  cellarLeafPivot.position.set(-0.92, 0, 0.16);
  cellarLeafPivot.rotation.y = -0.44;
  const cellarLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 2.95, 0.18)), oakDarkMat);
  cellarLeaf.position.set(0.86, 1.475, 0);
  cellarLeafPivot.add(cellarLeaf);
  // 三道锻铁箍与圆头铆钉
  [0.55, 1.55, 2.45].forEach((sy) => {
    const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.12, 0.22)), ironMat);
    band.position.set(0.86, sy, 0);
    cellarLeafPivot.add(band);
    for (let r = 0; r < 5; r++) {
      const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 6, 6)), ironMat);
      rivet.position.set(0.22 + r * 0.32, sy, 0.12);
      cellarLeafPivot.add(rivet);
    }
  });
  const cellarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.025, 8, 14)), ironMat);
  cellarRing.position.set(1.48, 1.42, 0.14);
  cellarLeafPivot.add(cellarRing);
  cellarDoorGroup.add(cellarLeafPivot);

  // 下沉感石阶门槛
  for (let s = 0; s < 3; s++) {
    const stepMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92 - s * 0.12, 0.14, 0.34)), darkStoneMat);
    stepMesh.position.set(0, 0.07 - s * 0.035, 0.25 - s * 0.22);
    cellarDoorGroup.add(stepMesh);
  }

  // 地窖幽蓝冷光与厨房主体暖火形成鲜明冷暖对比
  const cellarChillLight = new THREE.PointLight(0x38bdf8, 2.6, 10.5, 1.6);
  cellarChillLight.position.set(14.6, 1.7, 0.4);
  root.add(cellarChillLight);

  // =========================================================================
  // 阶段二 · 核心地标 1：欧式古灶（立体楔形石拱券块 Voussoirs + 雕花烟罩托架，x = -4.5, z = -4.6）
  // =========================================================================
  const ovenGroup = new THREE.Group();
  ovenGroup.position.set(-4.5, 0, -4.6);
  root.add(ovenGroup);

  const ovenBrickMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ovenBrickTex,
    ...safeNormalFromTex(ovenBrickTex, 1.8, 2.2, 2.2, 0.78),
    ...(() => {
      const r = safePbr('ashlar', 2.2, 2.2, 0.45).roughnessMap;
      return r ? { roughnessMap: r } : {};
    })(),
    roughness: 0.82,
    metalness: 0.04,
  }));

  // 烤炉基座干净暖奶白切石材质（告别脚底发霉竖纹）
  const ovenBaseStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ovenBaseStoneTex,
    ...safeNormalFromTex(ovenBaseStoneTex, 0.9, 1.5, 1.2, 0.42),
    roughness: 0.74,
    metalness: 0.04,
  }));

  // 柔和拱石材质：暖奶白石灰石 + 温润浅陶红砖石过渡（彻底告别红白警戒带！）
  const ovenCreamStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('ashlar', 1.6, 1.6, 0.42),
    color: 0xe6d9c5,
    roughness: 0.72,
    metalness: 0.04,
  }));
  const ovenBuffStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('ashlar', 1.6, 1.6, 0.44),
    color: 0xd6c3aa,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const ovenWarmBrickStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('ashlar', 1.6, 1.6, 0.46),
    color: 0xc98f6d,
    roughness: 0.78,
    metalness: 0.04,
  }));

  // 辅助构造倒角楔形立体拱券块（Voussoir）
  function makeVoussoirGeo(innerW, outerW, h, depth) {
    const s = new THREE.Shape();
    s.moveTo(-innerW * 0.5, -h * 0.5);
    s.lineTo(innerW * 0.5, -h * 0.5);
    s.lineTo(outerW * 0.5, h * 0.5);
    s.lineTo(-outerW * 0.5, h * 0.5);
    s.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 2,
    }));
    g.translate(0, 0, -depth * 0.5);
    return g;
  }

  // 2.1 石砌基座（干净奶白切石两侧支柱 + 柔色隅石 Quoins + 立体小石拱储柴洞）
  const baseSideGeo = tracker.geo(new THREE.BoxGeometry(1.25, 1.08, 2.35));
  const baseL = new THREE.Mesh(baseSideGeo, ovenBaseStoneMat);
  baseL.position.set(-1.38, 0.54, 0);
  baseL.castShadow = true;
  baseL.receiveShadow = true;
  const baseR = baseL.clone();
  baseR.position.x = 1.38;
  const baseBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.6, 1.08, 0.65)), darkStoneMat);
  baseBack.position.set(0, 0.54, -0.82);
  ovenGroup.add(baseL, baseR, baseBack);

  // 精致倒角斜切角石构造器（淘汰简陋厚白块贴片，仅微凸砖面形成古堡石砌浮雕层次 + 细砖缝！）
  function makeChamferedQuoinGeo(w, h, d, bevel = 0.012) {
    const sh = new THREE.Shape();
    const hw = Math.max(0.02, w * 0.5 - bevel);
    const hh = Math.max(0.02, h * 0.5 - bevel);
    sh.moveTo(-hw, -hh);
    sh.lineTo(hw, -hh);
    sh.lineTo(hw, hh);
    sh.lineTo(-hw, hh);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.02, d - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
    g.translate(0, 0, -(d - bevel * 2) * 0.5);
    return g;
  }

  // 烤炉基座与炉体柔和饰石色调（与暖灰泥砖缝和谐一体，彻底告别突兀厚白积木贴片！）
  const quoinWarmSandMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('ashlar', 1.4, 1.4, 0.45),
    color: 0xd9cbb7,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const quoinSoftClayMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('ashlar', 1.4, 1.4, 0.48),
    color: 0xcab9a2,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const mortarJointMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9e8f7c,
    roughness: 0.92,
    metalness: 0.02,
  }));

  // 基座外角精致薄倒角石灰岩贴面隅石 + 细砖缝压线（外凸严格 3.5~4.5cm <= 0.06m，彻底告别乐高厚块！）
  const baseQuoinLongGeo = makeChamferedQuoinGeo(0.26, 0.195, 0.12, 0.010);
  const baseQuoinShortGeo = makeChamferedQuoinGeo(0.17, 0.195, 0.13, 0.010);
  const baseMortarGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.012, 0.11));
  [-1, 1].forEach((side) => {
    for (let r = 0; r < 4; r++) {
      const isLong = r % 2 === 0;
      const w = isLong ? 0.26 : 0.17;
      const q = new THREE.Mesh(isLong ? baseQuoinLongGeo : baseQuoinShortGeo, isLong ? quoinSoftClayMat : quoinWarmSandMat);
      q.position.set(side * (2.055 - w * 0.5), 0.13 + r * 0.235, isLong ? 1.165 : 1.170);
      q.castShadow = true;
      q.receiveShadow = true;
      ovenGroup.add(q);
      if (r < 3) {
        const seam = new THREE.Mesh(baseMortarGeo, mortarJointMat);
        seam.position.set(side * 1.92, 0.248 + r * 0.235, 1.160);
        ovenGroup.add(seam);
      }
    }
  });

  // 储柴洞精准低矢高扁弧段拱（Segmental Arch）：
  // 净跨 S=0.755m，起拱线 y=0.66，内拱顶 y=0.80，外拱顶严格 y=0.955 <= 0.96（距 hearthSubEdge 底 y=1.025 留足 7cm 实心拱肩！）
  {
    const segSpanHalf = 0.755;
    const segSpringY = 0.66;
    const segRise = 0.14;
    const segRin = (segSpanHalf * segSpanHalf + segRise * segRise) / (2 * segRise); // 2.106m
    const segCenterY = segSpringY + segRise - segRin; // -1.306m
    const segThick = 0.145;
    const segRout = segRin + segThick; // 2.251m -> 拱顶外缘 y = 0.945m（含倒角 <= 0.956m）
    const segRmid = (segRin + segRout) * 0.5;
    const segMaxTheta = Math.atan2(segSpanHalf, segSpringY - segCenterY);

    // 两侧水平拱座石（Skewback Impost）与内壁门框切石，稳承拱脚绝不斜插石墩
    [-1, 1].forEach((side) => {
      const impostBlock = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.24, 0.11, 0.28)),
        ovenCreamStoneMat
      );
      impostBlock.position.set(side * 0.85, segSpringY - 0.055, 1.13);
      const jambTrim = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.11, 0.55, 0.22)),
        ovenBuffStoneMat
      );
      jambTrim.position.set(side * 0.785, 0.275, 1.11);
      ovenGroup.add(impostBlock, jambTrim);
    });

    // 9 块精准径向楔形扁弧拱券石（中央拱心石微凸 1cm）
    const segCount = 9;
    const dTheta = (2 * segMaxTheta) / segCount;
    const segInnerW = 2 * segRin * Math.sin(dTheta * 0.5) - 0.008;
    const segOuterW = 2 * segRout * Math.sin(dTheta * 0.5) - 0.008;
    const segVoussoirGeo = makeVoussoirGeo(segInnerW, segOuterW, segThick, 0.24);
    const segKeyGeo = makeVoussoirGeo(segInnerW * 1.03, segOuterW * 1.08, segThick + 0.014, 0.28);
    for (let i = 0; i < segCount; i++) {
      const th = -segMaxTheta + (i + 0.5) * dTheta;
      const isKey = i === 4;
      const rPos = isKey ? segRmid + 0.005 : segRmid;
      const sv = new THREE.Mesh(
        isKey ? segKeyGeo : segVoussoirGeo,
        isKey ? ovenCreamStoneMat : (i % 2 === 0 ? ovenBuffStoneMat : ovenCreamStoneMat)
      );
      sv.position.set(Math.sin(th) * rPos, segCenterY + Math.cos(th) * rPos, isKey ? 1.135 : 1.12);
      sv.rotation.z = -th;
      ovenGroup.add(sv);
    }

    // 实心拱肩填砖墙（Spandrel Masonry）：严密填封拱背至 hearthSubEdge (y=1.035) 的全部三角缝隙！
    const spandrelShape = new THREE.Shape();
    const spR = segRout - 0.025;
    const spEdgeX = 0.80;
    const spTopY = 1.038;
    const spSideY = segCenterY + Math.cos(segMaxTheta) * spR;
    spandrelShape.moveTo(-spEdgeX, spTopY);
    spandrelShape.lineTo(spEdgeX, spTopY);
    spandrelShape.lineTo(spEdgeX, spSideY);
    const spSteps = 18;
    for (let s = 0; s <= spSteps; s++) {
      const th = segMaxTheta - (s / spSteps) * (2 * segMaxTheta);
      spandrelShape.lineTo(Math.sin(th) * spR, segCenterY + Math.cos(th) * spR);
    }
    spandrelShape.lineTo(-spEdgeX, spSideY);
    spandrelShape.closePath();
    const spandrelGeo = tracker.geo(new THREE.ExtrudeGeometry(spandrelShape, {
      depth: 0.44,
      bevelEnabled: false,
    }));
    const spandrelMesh = new THREE.Mesh(spandrelGeo, ovenBaseStoneMat);
    spandrelMesh.position.set(0, 0, 0.74);
    spandrelMesh.receiveShadow = true;
    ovenGroup.add(spandrelMesh);

    // 储柴洞内部浅弧石拱顶衬（杜绝仰视空缝）
    const soffitShape = new THREE.Shape();
    for (let s = 0; s <= spSteps; s++) {
      const th = -segMaxTheta + (s / spSteps) * (2 * segMaxTheta);
      const px = Math.sin(th) * (segRin + 0.005);
      const py = segCenterY + Math.cos(th) * (segRin + 0.005);
      if (s === 0) soffitShape.moveTo(px, py);
      else soffitShape.lineTo(px, py);
    }
    for (let s = spSteps; s >= 0; s--) {
      const th = -segMaxTheta + (s / spSteps) * (2 * segMaxTheta);
      soffitShape.lineTo(Math.sin(th) * (segRout - 0.01), segCenterY + Math.cos(th) * (segRout - 0.01));
    }
    soffitShape.closePath();
    const soffitGeo = tracker.geo(new THREE.ExtrudeGeometry(soffitShape, { depth: 0.86, bevelEnabled: false }));
    const soffitMesh = new THREE.Mesh(soffitGeo, darkStoneMat);
    soffitMesh.position.set(0, 0, 0.16);
    ovenGroup.add(soffitMesh);
  }

  // 多色天然树皮 + 年轮断面柴火堆构造器（半径/长度/旋转随机化 + 劈开半圆柴，烤炉洞与柴架共用）
  const barkMats = [
    tracker.mat(new THREE.MeshStandardMaterial({ map: logBarkTex, ...safeNormalFromTex(logBarkTex, 1.4, 1, 1, 0.6), color: 0x8f6646, roughness: 0.92 })),
    tracker.mat(new THREE.MeshStandardMaterial({ map: logBarkTex, ...safeNormalFromTex(logBarkTex, 1.4, 1, 1, 0.6), color: 0xb0825a, roughness: 0.88 })),
    tracker.mat(new THREE.MeshStandardMaterial({ map: logBarkTex, ...safeNormalFromTex(logBarkTex, 1.4, 1, 1, 0.6), color: 0x765a44, roughness: 0.94 })),
  ];
  const logEndMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: logEndGrainTex,
    roughness: 0.82,
    metalness: 0.02,
  }));
  const logSplitInnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9b382,
    roughness: 0.84,
  }));
  const unitLogGeo = tracker.geo(new THREE.CylinderGeometry(1.0, 1.06, 1.0, 10, 1, true));
  const unitSplitLogGeo = tracker.geo(new THREE.CylinderGeometry(1.0, 1.04, 1.0, 8, 1, false, 0, Math.PI));
  const unitEndCapGeo = tracker.geo(new THREE.CircleGeometry(1.0, 12));

  function populateNaturalFirewood(targetGroup, rowsSpec, zCenter, seedVal, bounds = null) {
    const rng = createSeededRng(seedVal);
    const maxHalfX = bounds && typeof bounds.maxHalfX === 'number' ? bounds.maxHalfX : 99;
    const minY = bounds && typeof bounds.minY === 'number' ? bounds.minY : 0.0;
    const maxZSpan = bounds && typeof bounds.maxZSpan === 'number' ? bounds.maxZSpan : 0.90;
    rowsSpec.forEach((rowCfg) => {
      const { count, yBase, spreadX } = rowCfg;
      for (let k = 0; k < count; k++) {
        const frac = count > 1 ? (k / (count - 1) - 0.5) : 0;
        const rad = 0.058 + rng() * 0.028;
        const len = Math.min(maxZSpan, 0.58 + rng() * 0.16);
        let lx = frac * spreadX + (rng() - 0.5) * 0.032;
        const effRad = rad * 1.12;
        if (lx + effRad > maxHalfX) lx = maxHalfX - effRad;
        if (lx - effRad < -maxHalfX) lx = -maxHalfX + effRad;
        const ly = Math.max(minY + rad * 1.10 + 0.012, yBase + (rng() - 0.5) * 0.016 + (rad - 0.072) * 0.55);
        const lz = zCenter + (rng() - 0.5) * 0.05;
        const isSplit = rng() > 0.72;
        const bMat = barkMats[Math.floor(rng() * barkMats.length)];

        const lg = new THREE.Group();
        lg.position.set(lx, ly, lz);
        lg.rotation.set(
          (rng() - 0.5) * 0.035,
          (rng() - 0.5) * 0.05,
          rng() * Math.PI * 2
        );

        if (isSplit) {
          const halfBark = new THREE.Mesh(unitSplitLogGeo, bMat);
          halfBark.rotation.x = Math.PI * 0.5;
          halfBark.scale.set(rad * 1.08, len, rad * 1.02);
          const flatFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(rad * 2.02, len)), logSplitInnerMat);
          flatFace.rotation.x = Math.PI * 0.5;
          flatFace.position.y = -0.002;
          lg.add(halfBark, flatFace);
        } else {
          const cyl = new THREE.Mesh(unitLogGeo, bMat);
          cyl.rotation.x = Math.PI * 0.5;
          cyl.scale.set(rad, len, rad);
          const frontCap = new THREE.Mesh(unitEndCapGeo, logEndMat);
          frontCap.scale.set(rad * 1.03, rad * 1.03, 1);
          frontCap.position.z = len * 0.5;
          frontCap.rotation.z = rng() * Math.PI * 2;
          const backCap = new THREE.Mesh(unitEndCapGeo, logEndMat);
          backCap.scale.set(rad * 0.99, rad * 0.99, 1);
          backCap.position.z = -len * 0.5;
          backCap.rotation.y = Math.PI;
          lg.add(cyl, frontCap, backCap);
        }
        targetGroup.add(lg);
      }
    });
  }

  // 基座下方储柴洞自然堆叠多色圆木（严格限制于洞内净宽 ±0.68m 与地面 y >= 0，零穿壁零悬空）
  populateNaturalFirewood(ovenGroup, [
    { count: 6, yBase: 0.08, spreadX: 0.96 },
    { count: 5, yBase: 0.22, spreadX: 0.80 },
    { count: 4, yBase: 0.36, spreadX: 0.60 },
    { count: 3, yBase: 0.49, spreadX: 0.38 },
  ], 0.28, 30411, { maxHalfX: 0.66, minY: 0.005, maxZSpan: 0.78 });

  // 厚实青石炉前操作台板（双阶倒角边沿 + 黄铜锻铁炉前护栏杆）
  const hearthSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.42, 0.2, 2.78)), darkStoneMat);
  hearthSlab.position.set(0, 1.19, 0.2);
  hearthSlab.castShadow = true;
  hearthSlab.receiveShadow = true;
  const hearthSubEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.24, 0.09, 2.62)), ovenCreamStoneMat);
  hearthSubEdge.position.set(0, 1.07, 0.16);
  const fenderBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 3.85, 8)), brassMat);
  fenderBar.rotation.z = Math.PI * 0.5;
  fenderBar.position.set(0, 1.24, 1.64);
  [-1.75, 0, 1.75].forEach((fx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.05, 0.14)), ironMat);
    post.position.set(fx, 1.24, 1.58);
    ovenGroup.add(post);
  });
  ovenGroup.add(hearthSlab, hearthSubEdge, fenderBar);

  // 2.2 红砖古灶主体 + 柔和切石隅石 + 13 块暖陶与奶白自然过渡拱券石（告别红白警戒带！）
  const bodySideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 2.38, 2.25)), ovenBrickMat);
  bodySideL.position.set(-1.38, 2.46, -0.05);
  bodySideL.castShadow = true;
  const bodySideR = bodySideL.clone();
  bodySideR.position.x = 1.38;
  const bodyBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 2.38, 0.52)), ovenBrickMat);
  bodyBack.position.set(0, 2.46, -0.92);
  const bodyTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.08, 0.85, 2.32)), ovenBrickMat);
  bodyTop.position.set(0, 3.7, -0.05);
  bodyTop.castShadow = true;
  ovenGroup.add(bodySideL, bodySideR, bodyBack, bodyTop);

  // 炉体正面两侧精致薄倒角石灰岩贴面隅石 + 细砖缝压线（外凸严格 4.0~5.0cm <= 0.06m，严避拱护券与烟罩托臂，零穿模！）
  const upperQuoinLongGeo = makeChamferedQuoinGeo(0.24, 0.210, 0.12, 0.010);
  const upperQuoinShortGeo = makeChamferedQuoinGeo(0.16, 0.210, 0.13, 0.010);
  const upperMortarGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.012, 0.11));
  [-1, 1].forEach((side) => {
    for (let r = 0; r < 9; r++) {
      const isLong = r % 2 === 0;
      const w = isLong ? 0.24 : 0.16;
      const q = new THREE.Mesh(
        isLong ? upperQuoinLongGeo : upperQuoinShortGeo,
        isLong ? quoinWarmSandMat : quoinSoftClayMat
      );
      // 紧贴红砖体正面 (z=1.075) 与侧面 (x=±1.94)，外凸严格 <= 0.05m，顶止于 y=3.70 退让檐梁
      q.position.set(side * (1.985 - w * 0.5), 1.44 + r * 0.265, isLong ? 1.055 : 1.060);
      q.castShadow = true;
      q.receiveShadow = true;
      ovenGroup.add(q);
      if (r < 8) {
        const seam = new THREE.Mesh(upperMortarGeo, mortarJointMat);
        seam.position.set(side * 1.86, 1.572 + r * 0.265, 1.050);
        ovenGroup.add(seam);
      }
    }
    const impost = new THREE.Mesh(makeChamferedQuoinGeo(0.46, 0.15, 0.36, 0.012), ovenCreamStoneMat);
    impost.position.set(side * 0.98, 2.12, 1.06);
    const jambPier = new THREE.Mesh(makeChamferedQuoinGeo(0.28, 0.82, 0.28, 0.010), quoinSoftClayMat);
    jambPier.position.set(side * 0.96, 1.66, 1.04);
    ovenGroup.add(impost, jambPier);
  });

  // 13 块立体倒角楔形拱券块：温润浅陶砖石与暖奶白石灰石柔和过渡 + 雕花奶白拱心石（0 刺眼警戒带！）
  const stdVoussoirGeo = makeVoussoirGeo(0.19, 0.31, 0.38, 0.34);
  const keystoneGeo = makeVoussoirGeo(0.24, 0.42, 0.52, 0.44);
  const voussoirCount = 13;
  for (let i = 0; i < voussoirCount; i++) {
    const a = (i / (voussoirCount - 1)) * Math.PI;
    const isKey = i === 6;
    const distFromKey = Math.abs(i - 6);
    const matChoice = isKey
      ? ovenCreamStoneMat
      : distFromKey <= 2
        ? (i % 2 === 0 ? ovenCreamStoneMat : ovenBuffStoneMat)
        : (i % 2 === 0 ? ovenBuffStoneMat : ovenWarmBrickStoneMat);
    const radX = isKey ? 0.99 : 0.96;
    const radY = isKey ? 0.95 : 0.91;
    const block = new THREE.Mesh(isKey ? keystoneGeo : stdVoussoirGeo, matChoice);
    block.position.set(Math.cos(a) * radX, 2.18 + Math.sin(a) * radY, isKey ? 1.11 : 1.06);
    block.rotation.z = a - Math.PI * 0.5;
    block.castShadow = true;
    ovenGroup.add(block);
  }
  // 拱心石正面黄铜麦穗纹章铆饰 + 拱券外沿立体温润护拱线脚（Hood Mold）
  const keyCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), brassMat);
  keyCrest.scale.set(0.9, 1.3, 0.42);
  keyCrest.position.set(0, 3.16, 1.36);
  const hoodMold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.16, 0.052, 8, 28, Math.PI)), ovenBuffStoneMat);
  hoodMold.position.set(0, 2.18, 1.1);
  ovenGroup.add(keyCrest, hoodMold);

  // 烤炉左侧铁艺挂钩与长柄木烤铲（Baker's Peel，收贴砖壁绝不外探；右侧挂具交 near.js sideToolRack 统一精致呈现，彻底消除重复穿模！）
  const peelBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.065, 0.065)), ironMat);
  peelBracket.position.set(-2.06, 3.20, 0.26);
  ovenGroup.add(peelBracket);
  const peelGroup = new THREE.Group();
  peelGroup.position.set(-2.14, 1.36, 0.26);
  peelGroup.rotation.z = 0.03;
  const peelPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.019, 0.022, 1.96, 10)), oakWarmMat);
  peelPole.position.y = 0.98;
  const peelPaddle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.42, 0.34)), oakWarmMat);
  peelPaddle.position.set(0, 0.14, 0);
  const peelBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.045, 10)), brassMat);
  peelBand.position.y = 0.36;
  const peelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.009, 6, 12)), brassMat);
  peelRing.position.set(0, 1.98, 0);
  peelGroup.add(peelPole, peelPaddle, peelBand, peelRing);
  ovenGroup.add(peelGroup);

  // 2.2B 欧式古灶多阶烟罩 + 4 组修长雅致古典涡卷石牛腿（收纤退让边角饰石与拱护券，彻底告别笨重大梯形块！）
  const hoodBracketShape = new THREE.Shape();
  hoodBracketShape.moveTo(0, 0);
  hoodBracketShape.lineTo(0, -0.52);
  hoodBracketShape.lineTo(0.11, -0.52);
  hoodBracketShape.bezierCurveTo(0.16, -0.34, 0.30, -0.28, 0.36, -0.14);
  hoodBracketShape.quadraticCurveTo(0.41, -0.04, 0.46, 0);
  hoodBracketShape.closePath();
  const hoodBracketGeo = tracker.geo(new THREE.ExtrudeGeometry(hoodBracketShape, {
    depth: 0.15,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 3,
    curveSegments: 22,
  }));
  hoodBracketGeo.translate(0, 0, -0.075);
  const bracketVoluteGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 0.185, 14));
  bracketVoluteGeo.rotateZ(Math.PI * 0.5);
  const bracketAbacusGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.06, 0.52));

  // 4 组法式修长雕花 S 涡卷石牛腿（置于 ±1.62, ±1.06，完整避开边角饰石与测温表盘！）
  [-1.62, -1.06, 1.06, 1.62].forEach((bx) => {
    const br = new THREE.Mesh(hoodBracketGeo, ovenCreamStoneMat);
    br.rotation.y = -Math.PI * 0.5;
    br.position.set(bx, 4.02, 1.04);
    br.castShadow = true;
    const abacus = new THREE.Mesh(bracketAbacusGeo, ovenBuffStoneMat);
    abacus.position.set(bx, 4.01, 1.26);
    const volTop = new THREE.Mesh(bracketVoluteGeo, ovenBuffStoneMat);
    volTop.position.set(bx, 3.92, 1.41);
    const volBot = new THREE.Mesh(bracketVoluteGeo, ovenBuffStoneMat);
    volBot.scale.set(0.74, 0.96, 0.74);
    volBot.position.set(bx, 3.56, 1.15);
    ovenGroup.add(br, abacus, volTop, volBot);
  });

  // 多阶烟罩檐台线脚（烟罩挑檐 + 深橡木厚实炉台大梁 + 青灰锻铁铆钉饰带）
  const mantelBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.46, 0.24, 2.82)), oakDarkMat);
  mantelBeam.position.set(0, 4.14, 0.14);
  mantelBeam.castShadow = true;
  const mantelStoneLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.62, 0.14, 2.94)), ovenCreamStoneMat);
  mantelStoneLip.position.set(0, 4.32, 0.16);
  const mantelIronBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.5, 0.056, 2.86)), forgedIronSlateMat);
  mantelIronBand.position.set(0, 4.14, 0.14);
  ovenGroup.add(mantelBeam, mantelStoneLip, mantelIronBand);
  // 炉台前缘黄铜圆头铆钉阵列
  const mantelRivetGeo = tracker.geo(new THREE.SphereGeometry(0.025, 7, 6));
  for (let r = -6; r <= 6; r++) {
    const rv = new THREE.Mesh(mantelRivetGeo, brassMat);
    rv.position.set(r * 0.34, 4.14, 1.58);
    ovenGroup.add(rv);
  }

  // 锥形收口石砌大烟罩 + 上部红砖烟囱井（烟囱铁箍交 near.js 双道精雕青灰扁箍统一承接，杜绝共面打架）
  const chimneyHood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.02, 2.02, 1.72, 4)), ovenBaseStoneMat);
  chimneyHood.rotation.y = Math.PI * 0.25;
  chimneyHood.position.set(0, 5.2, -0.05);
  chimneyHood.castShadow = true;
  const chimneyCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.68, 0.22, 1.58)), darkStoneMat);
  chimneyCollar.position.set(0, 6.08, -0.14);
  const chimneyShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 2.25, 1.36)), ovenBrickMat);
  chimneyShaft.position.set(0, 7.12, -0.18);
  ovenGroup.add(chimneyHood, chimneyCollar, chimneyShaft);

  // 烟罩正面两侧青灰铆钉锻铁压角扁条 + 浮雕黄铜蓝金盾徽（严密贴合四角斜棱）
  const hoodRivetGeo = tracker.geo(new THREE.SphereGeometry(0.022, 7, 6));
  [-1, 1].forEach((side) => {
    const pStart = new THREE.Vector3(side * 1.425, 4.38, 1.375);
    const pEnd = new THREE.Vector3(side * 0.735, 6.04, 0.685);
    const dir = new THREE.Vector3().subVectors(pEnd, pStart);
    const strapLen = dir.length();
    const mid = new THREE.Vector3().addVectors(pStart, pEnd).multiplyScalar(0.5);
    const flatStrap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.088, strapLen, 0.036)),
      forgedIronSlateMat
    );
    flatStrap.position.copy(mid);
    flatStrap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    flatStrap.rotateY(side * Math.PI * 0.25);
    ovenGroup.add(flatStrap);

    for (let k = 0; k < 5; k++) {
      const f = 0.12 + (k / 4) * 0.76;
      const rv = new THREE.Mesh(hoodRivetGeo, brassMat);
      rv.position.lerpVectors(pStart, pEnd, f);
      rv.position.z += 0.022;
      rv.position.x += side * 0.022;
      ovenGroup.add(rv);
    }
  });
  const hoodCrestShield = makeHeraldicShield(1.22);
  hoodCrestShield.rotation.x = -0.39;
  hoodCrestShield.position.set(0, 5.14, 1.06);
  ovenGroup.add(hoodCrestShield);

  // 烤炉正面复古黄铜珐琅测温表盘（512px 罗马数字刻度盘 + 多阶黄铜表圈 + 透明表蒙 + 雕花烤蓝指针）
  const thermoGroup = new THREE.Group();
  thermoGroup.position.set(0, 3.68, 1.15);
  const dialCasing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.285, 0.30, 0.06, 28)), brassMat);
  dialCasing.rotation.x = Math.PI * 0.5;
  dialCasing.position.z = -0.015;
  const dialRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.268, 0.028, 10, 28)), brassMat);
  dialRing.position.z = 0.018;
  const dialInnerLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.236, 0.012, 8, 28)), ironMat);
  dialInnerLip.position.z = 0.02;
  const dialFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: thermoDialTex,
    roughness: 0.28,
    metalness: 0.06,
  }));
  const dialFace = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.242, 32)), dialFaceMat);
  dialFace.position.z = 0.016;
  const dialGlass = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.242, 24)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }))
  );
  dialGlass.position.z = 0.042;
  const thermoNeedlePivot = new THREE.Group();
  thermoNeedlePivot.position.set(0, 0, 0.028);
  // 雕花剑形烤蓝精钢指针 + 尾平衡锤 + 中心黄铜表轴帽
  const needleShape = new THREE.Shape();
  needleShape.moveTo(0, 0.195);
  needleShape.lineTo(0.016, 0.025);
  needleShape.lineTo(0.008, -0.068);
  needleShape.lineTo(0, -0.082);
  needleShape.lineTo(-0.008, -0.068);
  needleShape.lineTo(-0.016, 0.025);
  needleShape.closePath();
  const bluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2c4a,
    roughness: 0.25,
    metalness: 0.85,
  }));
  const thermoNeedle = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(needleShape)), bluedSteelMat);
  const needleTailRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018, 0.005, 6, 12)), brassMat);
  needleTailRing.position.y = -0.058;
  const needleCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 10, 8)), brassMat);
  needleCap.scale.set(1, 1, 0.55);
  needleCap.position.z = 0.006;
  thermoNeedlePivot.add(thermoNeedle, needleTailRing, needleCap);
  thermoGroup.add(dialCasing, dialRing, dialInnerLip, dialFace, dialGlass, thermoNeedlePivot);
  ovenGroup.add(thermoGroup);

  // 2.3 开放内凹 U 型耐火砖炉膛（彻底废除封死炉口的 chamberDark 黑盒，让炭火与 5 束跃动火焰 100% 炽热透出！）
  const fireBrickChamberMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ovenBrickTex,
    color: 0x6b3a24,
    emissive: new THREE.Color(0xc2410c),
    emissiveIntensity: 0.52,
    roughness: 0.9,
    metalness: 0.04,
  }));
  // 左/右/后/顶 4 面耐火砖内衬壁（形成真正深邃、前口 100% 敞开的 U 型拱炉膛！）
  const chamberWallL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 1.66, 1.46)), fireBrickChamberMat);
  chamberWallL.position.set(-0.82, 2.12, -0.02);
  const chamberWallR = chamberWallL.clone();
  chamberWallR.position.x = 0.82;
  const chamberWallBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 1.78, 0.1)), fireBrickChamberMat);
  chamberWallBack.position.set(0, 2.16, -0.72);
  const chamberRoof = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.84, 0.84, 1.48, 16, 1, true, 0, Math.PI)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: ovenBrickTex,
      color: 0x522818,
      emissive: new THREE.Color(0xb45309),
      emissiveIntensity: 0.45,
      roughness: 0.92,
      side: THREE.BackSide,
    }))
  );
  chamberRoof.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.5);
  chamberRoof.position.set(0, 2.16, -0.02);
  const chamberFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.04, 1.42)), fireBrickChamberMat);
  chamberFloor.position.set(0, 1.30, -0.02);
  ovenGroup.add(chamberWallL, chamberWallR, chamberWallBack, chamberRoof, chamberFloor);

  // 炽热脉动炭火床（略微前倾让中景镜头饱览火红炭火）+ 炉膛深处 3 根燃烧焦木
  const emberBedMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: 1.0 },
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
      uniform float uHeat;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 8.5;
        float n = sin(p.x + uTime * 2.2) * cos(p.y - uTime * 1.7) * 0.5 + 0.5;
        float n2 = sin(p.x * 2.3 - uTime * 3.4 + p.y * 1.8) * 0.5 + 0.5;
        float glow = clamp((n * 0.52 + n2 * 0.48) * (0.95 + 0.45 * uHeat), 0.25, 1.8);
        vec3 ash = vec3(0.24, 0.06, 0.02);
        vec3 coal = vec3(0.98, 0.30, 0.04);
        vec3 core = vec3(1.0, 0.86, 0.36);
        vec3 col = mix(ash, coal, smoothstep(0.12, 0.62, glow));
        col = mix(col, core, smoothstep(0.62, 1.32, glow));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const emberBed = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.56, 1.28)), emberBedMat);
  emberBed.rotation.x = -Math.PI * 0.46;
  emberBed.position.set(0, 1.38, -0.06);
  ovenGroup.add(emberBed);

  // 炉膛内燃烧发光焦木（置于炉膛后半 z ∈ [-0.56, -0.28]，100% 避让焦糖布丁烤盘滑出）
  const charredLogMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a140a,
    emissive: new THREE.Color(0xea580c),
    emissiveIntensity: 0.72,
    roughness: 0.92,
  }));
  [
    { x: -0.26, y: 1.46, z: -0.44, rz: 0.24, ry: 0.32, len: 0.68 },
    { x: 0.24, y: 1.48, z: -0.42, rz: -0.28, ry: -0.36, len: 0.64 },
    { x: 0.02, y: 1.54, z: -0.50, rz: 0.12, ry: 0.08, len: 0.76 },
  ].forEach((bl) => {
    const bLog = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.078, bl.len, 8)), charredLogMat);
    bLog.position.set(bl.x, bl.y, bl.z);
    bLog.rotation.set(0.18, bl.ry, Math.PI * 0.5 + bl.rz);
    ovenGroup.add(bLog);
  });

  // 炉膛深处琥珀橙火光背晕精灵（让拱形炉膛内部洋溢炽热火光）
  const hearthCoreGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: softDiscTex,
    color: 0xff8c2a,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthCoreGlow = new THREE.Sprite(hearthCoreGlowMat);
  hearthCoreGlow.position.set(0, 2.02, -0.52);
  hearthCoreGlow.scale.set(1.75, 1.45, 1);
  ovenGroup.add(hearthCoreGlow);

  // GLSL 动态跃动琥珀橙火焰舌群（5 束高挑炽烈火焰舌，100% 跃出清晰可见！）
  const ovenFlameMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float sway = sin(uTime * 9.5 + pos.y * 4.5 + pos.x * 6.0) * 0.09 * uv.y;
        pos.x += sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
      varying vec2 vUv;
      void main() {
        float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;
        float shape = smoothstep(0.0, 0.50, edge * (1.0 - vUv.y * 0.72));
        float flick = 0.80 + 0.20 * sin(uTime * 15.0 + vUv.y * 10.0);
        vec3 bot = vec3(1.0, 0.96, 0.58);
        vec3 mid = vec3(1.0, 0.48, 0.08);
        vec3 tip = vec3(0.92, 0.16, 0.02);
        vec3 col = mix(bot, mid, smoothstep(0.0, 0.52, vUv.y));
        col = mix(col, tip, smoothstep(0.5, 0.95, vUv.y));
        float alpha = shape * (1.0 - smoothstep(0.68, 1.0, vUv.y)) * flick * clamp(0.82 + 0.25 * uHeat, 0.82, 1.0);
        gl_FragColor = vec4(col * (1.1 + 0.35 * uHeat), alpha);
      }
    `,
  }));
  const flameTongues = [];
  const flameSpecs = [
    [-0.44, 1.98, -0.34, 0.48, 1.12, 0.22],
    [-0.18, 2.12, -0.44, 0.60, 1.38, -0.10],
    [0.18, 2.08, -0.40, 0.56, 1.30, 0.18],
    [0.45, 1.96, -0.30, 0.46, 1.08, -0.22],
    [0.0, 2.02, -0.20, 0.58, 1.24, 0.0],
  ];
  flameSpecs.forEach(([fx, fy, fz, fw, fh, ry]) => {
    const fMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fw, fh, 4, 8)), ovenFlameMat);
    fMesh.position.set(fx, fy, fz);
    fMesh.rotation.y = ry;
    ovenGroup.add(fMesh);
    flameTongues.push({ mesh: fMesh, baseY: fy });
  });

  // 2.4 可真实绕铰链旋转开合的铸铁烤炉门（收低底门槛至 0.28m，大面积镂空拱形锻铁窥火窗让炉火清晰跃动！）
  const ovenDoorPivot = new THREE.Group();
  ovenDoorPivot.position.set(-0.82, 1.32, 1.14);
  ovenGroup.add(ovenDoorPivot);

  const doorBottom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 0.28, 0.08)), ironMat);
  doorBottom.position.set(0.82, 0.14, 0);
  const doorLeftStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 1.36, 0.08)), ironMat);
  doorLeftStile.position.set(0.08, 0.82, 0);
  const doorRightStile = doorLeftStile.clone();
  doorRightStile.position.x = 1.56;
  const doorArchTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.78, 0.075, 8, 20, Math.PI)), ironMat);
  doorArchTop.position.set(0.82, 0.96, 0);
  const doorMidRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.045, 0.06)), ironMat);
  doorMidRail.position.set(0.82, 0.96, 0);
  ovenDoorPivot.add(doorBottom, doorLeftStile, doorRightStile, doorArchTop, doorMidRail);

  // 纤细锻铁窥视竖栅（清晰透出炉膛炭火与 5 束跃动火焰）
  for (let b = 0; b < 5; b++) {
    const bx = 0.32 + b * 0.25;
    const dx = bx - 0.82;
    const archH = Math.sqrt(Math.max(0.04, 0.75 * 0.75 - dx * dx));
    const barH = 0.68 + archH;
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, barH, 6)), ironMat);
    bar.position.set(bx, 0.28 + barH * 0.5, 0);
    ovenDoorPivot.add(bar);
  }
  // 左侧两枚锻铁黄铜铰链与右侧弯曲黄铜隔热把手
  [0.24, 0.96].forEach((hy) => {
    const hinge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.15, 8)), brassMat);
    hinge.position.set(0.02, hy, 0.04);
    ovenDoorPivot.add(hinge);
  });
  const doorHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.022, 8, 14, Math.PI)), brassMat);
  doorHandle.position.set(1.48, 0.66, 0.08);
  doorHandle.rotation.y = Math.PI * 0.5;
  ovenDoorPivot.add(doorHandle);

  // 2.5 炉膛可滑动焦糖布丁烘焙托盘（触发机关后滑出炉膛！）
  const puddingTrayGroup = new THREE.Group();
  puddingTrayGroup.position.set(0, 1.36, 0.12); // 关闭时收于炉内，开门滑出至 z = 1.42
  ovenGroup.add(puddingTrayGroup);

  const trayPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.05, 0.86)), ironMat);
  trayPlate.castShadow = true;
  puddingTrayGroup.add(trayPlate);

  // 三只烤盅 + 金光流光焦糖布丁
  const puddingTopMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: puddingTopTex,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));
  const custardMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde293,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.18,
    roughness: 0.25,
  }));
  const puddingSpecs = [
    [0.0, 0.0, 0.24, 0.2],
    [-0.36, 0.1, 0.15, 0.14],
    [0.36, 0.08, 0.15, 0.14],
  ];
  puddingSpecs.forEach(([px, pz, rad, h]) => {
    const ramekin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad * 1.1, rad * 0.92, h * 0.62, 16)), porcelainWhiteMat);
    ramekin.position.set(px, 0.025 + h * 0.31, pz);
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad * 0.86, rad * 0.98, h, 16)), custardMat);
    body.position.set(px, 0.025 + h * 0.68, pz);
    const caramelCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad * 0.88, rad * 0.9, 0.04, 16)), puddingTopMat);
    caramelCap.position.set(px, 0.025 + h * 1.18, pz);
    puddingTrayGroup.add(ramekin, body, caramelCap);
  });

  // 焦糖布丁出炉金色微光光晕
  const puddingGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: softDiscTex,
    color: 0xffcf6e,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const puddingGlow = new THREE.Sprite(puddingGlowMat);
  puddingGlow.position.set(0, 0.45, 0);
  puddingGlow.scale.set(1.9, 1.4, 1);
  puddingTrayGroup.add(puddingGlow);

  // 烤炉主动态火光
  const ovenFireLight = new THREE.PointLight(0xff7e2e, 4.4, 16, 1.5);
  ovenFireLight.position.set(-4.5, 2.25, -3.1);
  root.add(ovenFireLight);

  // =========================================================================
  // 阶段二 · 核心地标 2：锻铁雕花挂架 + 7 件真实比例锤纹红铜悬吊锅阵（x = 1.65, y = 4.35, z = -2.80, L = 4.0）
  // =========================================================================
  const potRackGroup = new THREE.Group();
  potRackGroup.position.set(1.65, 4.35, -2.80);
  root.add(potRackGroup);

  // 锻铁双轨框架 + 铁艺卷草角饰 + 环环相扣立体吊链（左右吊链稳落 x = -0.07 与 x = 3.37，彻底退让石壁柱与吊灯！）
  const rackLength = 4.0;
  [-0.19, 0.19].forEach((rz) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(rackLength, 0.072, 0.062)), ironMat);
    bar.position.z = rz;
    const brassStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(rackLength - 0.10, 0.020, 0.074)), brassMat);
    brassStrip.position.z = rz;
    potRackGroup.add(bar, brassStrip);
  });
  [-1.86, -0.93, 0, 0.93, 1.86].forEach((rx) => {
    const tie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.062, 0.072, 0.48)), ironMat);
    tie.position.x = rx;
    potRackGroup.add(tie);
  });
  // 挂架两端锻铁 C 形卷草端饰与顶拱饰
  const rackScrollGeo = tracker.geo(new THREE.TorusGeometry(0.12, 0.020, 8, 16, Math.PI * 1.55));
  const chainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.013, 6, 12));
  const anchorPlateGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.04, 0.52));
  const anchorBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 8));
  [-1.72, 1.72].forEach((cx) => {
    const sign = cx > 0 ? 1 : -1;
    // 环环相扣的立体锻铁吊链（28 节锁环直抵天花板 y=7.85 锚座，零悬空）
    [-0.15, 0.15].forEach((cz) => {
      for (let lk = 0; lk < 28; lk++) {
        const link = new THREE.Mesh(chainLinkGeo, ironMat);
        link.position.set(cx, 0.10 + lk * 0.120, cz);
        link.rotation.y = lk % 2 === 0 ? 0 : Math.PI * 0.5;
        link.scale.set(0.72, 1.25, 0.72);
        potRackGroup.add(link);
      }
      const bolt = new THREE.Mesh(anchorBoltGeo, brassMat);
      bolt.position.set(cx, 3.38, cz);
      potRackGroup.add(bolt);
    });
    // 天花顶棚锚座与压板（4.35 + 3.49 = 7.84 严密锁入 y=7.85 天花板）
    const anchor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.11, 0.46)), ironMat);
    anchor.position.set(cx, 3.44, 0);
    const anchorPlate = new THREE.Mesh(anchorPlateGeo, ironMat);
    anchorPlate.position.set(cx, 3.49, 0);
    const scrollA = new THREE.Mesh(rackScrollGeo, ironMat);
    scrollA.position.set(sign * (rackLength * 0.5 + 0.06), 0.05, 0);
    scrollA.rotation.z = sign > 0 ? -0.4 : Math.PI - 0.4;
    const scrollFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 8)), brassMat);
    scrollFinial.position.set(sign * (rackLength * 0.5 + 0.16), 0.10, 0);
    potRackGroup.add(anchor, anchorPlate, scrollA, scrollFinial);
  });
  // 中央铁艺弧形拱撑
  const rackCrownCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.72, 0.04, 0),
    new THREE.Vector3(-0.86, 0.34, 0),
    new THREE.Vector3(0, 0.44, 0),
    new THREE.Vector3(0.86, 0.34, 0),
    new THREE.Vector3(1.72, 0.04, 0),
  ]);
  const rackCrown = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(rackCrownCurve, 24, 0.024, 7, false)), ironMat);
  const rackCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.078, 0)), brassMat);
  rackCrest.position.set(0, 0.44, 0);
  potRackGroup.add(rackCrown, rackCrest);

  // S 形锻铁挂钩与铆钉共享几何体（下弯钩实穿手柄挂环 hEye 中心孔 (0, -0.118, 0)）
  const sHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.06, 0.028),
    new THREE.Vector3(0, 0.04, -0.024),
    new THREE.Vector3(0, -0.02, 0.0),
    new THREE.Vector3(0, -0.085, 0.026),
    new THREE.Vector3(0, -0.112, 0.0),
    new THREE.Vector3(0, -0.086, -0.028),
  ]);
  const sHookGeo = tracker.geo(new THREE.TubeGeometry(sHookCurve, 18, 0.012, 6, false));
  const rivetHeadGeo = tracker.geo(new THREE.SphereGeometry(0.016, 7, 6));
  const potPbrSpec = safePbr('iron', 1.8, 1.8, 0.28);

  // 漏勺盘面细密均匀多孔程序化纹理（37 孔三环微凹滤孔 + 温润锤纹红铜底，告别 7 个大黑点！）
  const skimmerPerfTex = makeCanvasTex(256, 256, (c, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const bg = c.createRadialGradient(cx - 18, cy - 22, 12, cx, cy, 128);
    bg.addColorStop(0, '#f0b882');
    bg.addColorStop(0.55, '#d98a4e');
    bg.addColorStop(1, '#a95d2d');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // 细密同心车削金属拉丝微光
    c.strokeStyle = 'rgba(255, 232, 198, 0.14)';
    c.lineWidth = 1.2;
    for (let rad = 14; rad < 122; rad += 10) {
      c.beginPath();
      c.arc(cx, cy, rad, 0, Math.PI * 2);
      c.stroke();
    }
    // 1 + 6 + 12 + 18 = 37 个均匀微凹滤孔（深暗孔心 + 下沿暖金冲压倒角高光）
    const rings = [
      { count: 1, r: 0 },
      { count: 6, r: 28 },
      { count: 12, r: 58 },
      { count: 18, r: 88 },
    ];
    rings.forEach((ring, ri) => {
      for (let k = 0; k < ring.count; k++) {
        const a = (k / ring.count) * Math.PI * 2 + ri * 0.26;
        const hx = cx + Math.cos(a) * ring.r;
        const hy = cy + Math.sin(a) * ring.r;
        const hr = 5.2;
        c.fillStyle = 'rgba(255, 220, 172, 0.55)';
        c.beginPath();
        c.arc(hx + 0.8, hy + 1.1, hr + 1.2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#332018';
        c.beginPath();
        c.arc(hx, hy, hr, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#180f0b';
        c.beginPath();
        c.arc(hx - 0.7, hy - 0.7, hr * 0.68, 0, Math.PI * 2);
        c.fill();
      }
    });
  }, { repeat: false, srgb: true });
  const skimmerPerfMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: skimmerPerfTex,
    roughness: 0.24,
    metalness: 0.86,
    side: THREE.DoubleSide,
  }));
  const tinCenterCapGeo = tracker.geo(new THREE.CircleGeometry(0.022, 14));
  const ladleCenterCapGeo = tracker.geo(new THREE.CircleGeometry(0.015, 12));

  // 7 件锤纹红铜悬吊锅阵（精准校准至法式贵族厨房真实尺度，零叠压、完全释放后墙哥特拱窗视野！）
  const hangingPots = [];
  const potConfigs = [
    { x: -1.66, z: -0.09, kind: 'pan', r: 0.25, d: 0.09, hLen: 0.36, color: 0xe3844e, freq: 6.2, yaw: 0.24 },
    { x: -1.06, z: 0.11, kind: 'pot', r: 0.21, d: 0.21, hLen: 0.32, color: 0xd9733f, freq: 7.1, yaw: -0.28 },
    { x: -0.46, z: -0.08, kind: 'pan', r: 0.22, d: 0.085, hLen: 0.34, color: 0xec9760, freq: 7.8, yaw: 0.20 },
    { x: 0.12, z: 0.10, kind: 'pan', r: 0.185, d: 0.075, hLen: 0.32, color: 0xe3844e, freq: 8.6, yaw: -0.22 },
    { x: 0.64, z: -0.09, kind: 'pot', r: 0.16, d: 0.16, hLen: 0.30, color: 0xf0a068, freq: 9.4, yaw: 0.27 },
    { x: 1.12, z: 0.09, kind: 'skimmer', r: 0.135, d: 0.042, hLen: 0.31, color: 0xde8b4a, freq: 10.6, yaw: -0.19 },
    { x: 1.56, z: -0.06, kind: 'ladle', r: 0.115, d: 0.095, hLen: 0.32, color: 0xb97442, freq: 11.4, yaw: 0.25 },
  ];

  potConfigs.forEach((cfg, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(cfg.x, -0.04, cfg.z);
    pivot.rotation.y = cfg.yaw;
    potRackGroup.add(pivot);

    // 锻铁 S 形挂钩
    const hook = new THREE.Mesh(sHookGeo, ironMat);
    pivot.add(hook);

    // 独立锤纹红铜材质（强制 THREE.DoubleSide，零背面剔除！）
    const pMat = tracker.mat(new THREE.MeshStandardMaterial({
      ...potPbrSpec,
      color: cfg.color,
      emissive: new THREE.Color(0xffb84d),
      emissiveIntensity: 0.0,
      roughness: cfg.kind === 'ladle' ? 0.24 : 0.17,
      metalness: 0.91,
      side: THREE.DoubleSide,
    }));

    // 扁平弧面铆钉长柄（由锅沿厚壁平滑上收至 z = 0，使挂环 hEye 100% 实穿 S 形挂钩！）
    const handleMat = cfg.kind === 'ladle' ? ironMat : brassMat;
    const handleGroup = new THREE.Group();
    const rimAttachZ = cfg.d * 0.26;
    const bolsterY = -0.1 - cfg.hLen - 0.015;
    const eyeY = -0.118;
    const shaftTopY = eyeY - 0.026;
    const shaftDy = shaftTopY - bolsterY;
    const shaftLen = Math.hypot(shaftDy, rimAttachZ);
    const shaftTiltX = -Math.atan2(rimAttachZ, shaftDy);
    const shaftMidY = (shaftTopY + bolsterY) * 0.5;
    const shaftMidZ = rimAttachZ * 0.5;

    const hFlat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, shaftLen, 0.016)), handleMat);
    hFlat.position.set(0, shaftMidY, shaftMidZ);
    hFlat.rotation.x = shaftTiltX;
    const hSpine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.016, shaftLen * 0.88, 8)), handleMat);
    hSpine.position.set(0, shaftMidY, shaftMidZ + 0.008);
    hSpine.rotation.x = shaftTiltX;
    const hEye = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.01, 8, 16)), handleMat);
    hEye.position.set(0, eyeY, 0);
    // 锅壁结合处三角铆接垫片 + 3 枚立体圆头铜铆钉
    const bolster = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.068, 0.09, 4)), handleMat);
    bolster.rotation.y = Math.PI * 0.25;
    bolster.scale.set(1.2, 1, 0.34);
    bolster.position.set(0, bolsterY, rimAttachZ + 0.008);
    [[-0.026, bolsterY - 0.018], [0.026, bolsterY - 0.018], [0, bolsterY + 0.022]].forEach(([rx, ry]) => {
      const rv = new THREE.Mesh(rivetHeadGeo, copperBrightMat);
      rv.position.set(rx, ry, rimAttachZ + 0.024);
      handleGroup.add(rv);
    });
    handleGroup.add(hFlat, hSpine, hEye, bolster);
    pivot.add(handleGroup);

    const bodyY = -0.1 - cfg.hLen - cfg.r * 0.86;
    if (cfg.kind === 'pan') {
      // 完整闭合厚壁红铜平底煎锅（底盘 -> 圆弧厚壁 -> 外翻卷沿 -> 内壁折返 -> 闭合亮银镀锡内底）
      const r = cfg.r;
      const d = cfg.d;
      const panOuterGeo = makeSafeLathe([
        [0.003, -d * 0.52],
        [r * 0.74, -d * 0.52],
        [r * 0.86, -d * 0.40],
        [r * 0.95, -d * 0.08],
        [r * 1.00, d * 0.32],
        [r * 1.07, d * 0.48],
        [r * 1.01, d * 0.55],
        [r * 0.94, d * 0.46],
        [r * 0.90, d * 0.22],
        [r * 0.73, -d * 0.34],
        [0.003, -d * 0.34],
      ], 26);
      const panInnerGeo = makeSafeLathe([
        [r * 0.935, d * 0.44],
        [r * 0.885, d * 0.12],
        [r * 0.72, -d * 0.31],
        [0.0005, -d * 0.31],
      ], 24, 0.0005);
      const panOuter = new THREE.Mesh(panOuterGeo, pMat);
      panOuter.rotation.x = Math.PI * 0.5;
      panOuter.position.y = bodyY;
      panOuter.castShadow = true;
      const panInner = new THREE.Mesh(panInnerGeo, tinLiningMat);
      panInner.rotation.x = Math.PI * 0.5;
      panInner.position.set(0, bodyY, 0.006);
      const panTinCap = new THREE.Mesh(tinCenterCapGeo, tinLiningMat);
      panTinCap.position.set(0, bodyY, -d * 0.31 + 0.0065);
      const rolledLipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r * 1.01, 0.018, 8, 26)), pMat);
      rolledLipRing.position.set(0, bodyY, d * 0.49);
      const baseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r * 0.68, 0.015, 7, 22)), brassMat);
      baseRing.position.set(0, bodyY, -d * 0.50);
      pivot.add(panOuter, panInner, panTinCap, rolledLipRing, baseRing);
    } else if (cfg.kind === 'pot') {
      // 完整闭合厚壁欧式鼓腹收颈红铜炖锅 + 卷沿 + 闭合亮银镀锡内衬 + 底部黄铜助提副耳
      const r = cfg.r;
      const d = cfg.d;
      const potOuterGeo = makeSafeLathe([
        [0.003, -d * 0.52],
        [r * 0.82, -d * 0.52],
        [r * 0.96, -d * 0.32],
        [r * 1.04, 0.0],
        [r * 0.98, d * 0.32],
        [r * 1.07, d * 0.48],
        [r * 1.00, d * 0.55],
        [r * 0.93, d * 0.46],
        [r * 0.91, 0.0],
        [r * 0.78, -d * 0.38],
        [0.003, -d * 0.38],
      ], 24);
      const potInnerGeo = makeSafeLathe([
        [r * 0.92, d * 0.44],
        [r * 0.89, 0.0],
        [r * 0.76, -d * 0.35],
        [0.0005, -d * 0.35],
      ], 20, 0.0005);
      const potMesh = new THREE.Mesh(potOuterGeo, pMat);
      potMesh.rotation.x = Math.PI * 0.5;
      potMesh.position.y = bodyY;
      potMesh.castShadow = true;
      const potLiner = new THREE.Mesh(potInnerGeo, tinLiningMat);
      potLiner.rotation.x = Math.PI * 0.5;
      potLiner.position.set(0, bodyY, 0.006);
      const potTinCap = new THREE.Mesh(tinCenterCapGeo, tinLiningMat);
      potTinCap.position.set(0, bodyY, -d * 0.35 + 0.0065);
      const potLipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r * 1.01, 0.018, 8, 24)), pMat);
      potLipRing.position.set(0, bodyY, d * 0.49);
      const helperEar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.018, 7, 14, Math.PI)), brassMat);
      helperEar.rotation.z = Math.PI;
      helperEar.position.set(0, bodyY - r * 0.98, d * 0.22);
      pivot.add(potMesh, potLiner, potTinCap, potLipRing, helperEar);
    } else if (cfg.kind === 'skimmer') {
      // 完整闭合厚壁浅弧红铜漏勺盘 + 细密均匀多孔内碟 + 黄铜卷边
      const r = cfg.r;
      const skimGeo = makeSafeLathe([
        [0.0005, -0.036],
        [r * 0.52, -0.030],
        [r * 0.88, -0.008],
        [r * 1.03, 0.018],
        [r * 0.96, 0.026],
        [r * 0.84, 0.004],
        [r * 0.48, -0.016],
        [0.0005, -0.020],
      ], 22, 0.0005);
      const skimMesh = new THREE.Mesh(skimGeo, pMat);
      skimMesh.rotation.x = Math.PI * 0.5;
      skimMesh.position.y = bodyY;
      skimMesh.castShadow = true;
      const skimRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r * 0.98, 0.016, 8, 22)), brassMat);
      skimRim.position.set(0, bodyY, 0.02);
      const perfRad = r * 0.88;
      const perfDishGeo = tracker.geo(new THREE.CircleGeometry(perfRad, 28));
      const pPos = perfDishGeo.attributes.position;
      for (let i = 0; i < pPos.count; i++) {
        const px = pPos.getX(i);
        const py = pPos.getY(i);
        const nr = Math.min(1, Math.hypot(px, py) / perfRad);
        pPos.setZ(i, -0.015 * (1 - nr * nr) + 0.005);
      }
      pPos.needsUpdate = true;
      perfDishGeo.computeVertexNormals();
      const perfDish = new THREE.Mesh(perfDishGeo, skimmerPerfMat);
      perfDish.position.set(0, bodyY, 0.002);
      pivot.add(skimMesh, perfDish, skimRim);
    } else {
      // 完整闭合厚壁深肚红铜镀锡长柄汤勺
      const r = cfg.r;
      const ladleGeo = makeSafeLathe([
        [0.003, -r * 0.78],
        [r * 0.52, -r * 0.70],
        [r * 0.88, -r * 0.34],
        [r * 1.02, 0.04],
        [r * 1.06, 0.12],
        [r * 0.96, 0.13],
        [r * 0.82, -r * 0.28],
        [r * 0.46, -r * 0.58],
        [0.003, -r * 0.64],
      ], 20);
      const ladleInnerGeo = makeSafeLathe([
        [r * 0.94, 0.10],
        [r * 0.80, -r * 0.26],
        [r * 0.44, -r * 0.56],
        [0.0005, -r * 0.62],
      ], 18, 0.0005);
      const bowl = new THREE.Mesh(ladleGeo, pMat);
      bowl.rotation.x = Math.PI * 0.54;
      bowl.position.set(0, bodyY, 0.03);
      bowl.castShadow = true;
      const bowlInner = new THREE.Mesh(ladleInnerGeo, tinLiningMat);
      bowlInner.rotation.x = Math.PI * 0.54;
      bowlInner.position.set(0, bodyY, 0.036);
      const ladleTinCap = new THREE.Mesh(ladleCenterCapGeo, tinLiningMat);
      ladleTinCap.rotation.x = -Math.PI * 0.5;
      ladleTinCap.position.set(0, -r * 0.62 + 0.001, 0);
      bowlInner.add(ladleTinCap);
      pivot.add(bowl, bowlInner);
    }

    // 敲击时的金色音波扩散光环
    const waveMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffdf7a,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const waveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.18, 0.28, 22)), waveMat);
    waveRing.position.set(0, bodyY, 0.14);
    pivot.add(waveRing);

    hangingPots.push({
      pivot,
      mat: pMat,
      waveRing,
      waveMat,
      freq: cfg.freq,
      baseYaw: cfg.yaw,
      idx,
      amp: 0,
      phase: idx * 0.9,
      glow: 0,
      waveAge: 99,
    });
  });

  // =========================================================================
  // 阶段二 · 核心地标 3：百年橡木备餐岛台（精准 0.86m 人体工学操作高 + 车花重型腿 + 精细尺度烘焙/香料/天平阵，x = 1.8, z = -2.9）
  // =========================================================================
  const tableGroup = new THREE.Group();
  tableGroup.position.set(1.8, 0, -2.9);
  root.add(tableGroup);

  const tableW = 5.60;
  const tableD = 1.48;
  const tableY = 0.815;
  const SURFACE_Y = tableY + 0.045; // 案面顶精确位于 0.860m！

  // 宽大厚重倒角屠夫块橡木台面 + 阶梯护边 + 四角锻铁包角黄铜铆钉
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(tableW, 0.09, tableD)), oakWarmMat);
  tableTop.position.y = tableY;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableUnderLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(tableW - 0.10, 0.036, tableD - 0.08)), oakDarkMat);
  tableUnderLip.position.y = tableY - 0.062;
  tableGroup.add(tableTop, tableUnderLip);

  const cornerBracketGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.098, 0.18));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const brk = new THREE.Mesh(cornerBracketGeo, ironMat);
    brk.position.set(sx * (tableW * 0.5 - 0.07), tableY, sz * (tableD * 0.5 - 0.07));
    const rv = new THREE.Mesh(rivetHeadGeo, brassMat);
    rv.position.set(sx * (tableW * 0.5 - 0.04), tableY, sz * (tableD * 0.5 + 0.025));
    tableGroup.add(brk, rv);
  });

  // 桌裙边框与 3 只雕花镶框黄铜杯形拉手抽屉
  const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(tableW - 0.30, 0.21, tableD - 0.18)), oakDarkMat);
  apron.position.y = tableY - 0.168;
  tableGroup.add(apron);
  const cupPullGeo = tracker.geo(new THREE.TorusGeometry(0.056, 0.013, 7, 14, Math.PI));
  [-1.72, 0, 1.72].forEach((dx) => {
    const drawerTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.165, 0.030)), oakDarkMat);
    drawerTrim.position.set(dx, tableY - 0.168, tableD * 0.5 - 0.078);
    const drawerFace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.128, 0.038)), oakWarmMat);
    drawerFace.position.set(dx, tableY - 0.168, tableD * 0.5 - 0.066);
    const pullPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.17, 0.055, 0.014)), brassMat);
    pullPlate.position.set(dx, tableY - 0.168, tableD * 0.5 - 0.040);
    const pullArc = new THREE.Mesh(cupPullGeo, brassMat);
    pullArc.rotation.x = Math.PI * 0.35;
    pullArc.rotation.z = Math.PI;
    pullArc.position.set(dx, tableY - 0.164, tableD * 0.5 - 0.032);
    tableGroup.add(drawerTrim, drawerFace, pullPlate, pullArc);
  });

  // 6 根精致车花重型实木厨台腿（LatheGeometry + 上下方榫块 + 锻铁黄铜护脚 + 45° 斜撑牛腿，彻底告别粗糙方棍！）
  const turnedIslandLegGeo = makeSafeLathe([
    [0.044, 0.0],
    [0.068, 0.038],
    [0.054, 0.088],
    [0.074, 0.155],
    [0.052, 0.235],
    [0.078, 0.365],
    [0.072, 0.455],
    [0.054, 0.525],
    [0.068, 0.580],
    [0.064, 0.720],
  ], 16);
  const legTopBlockGeo = tracker.geo(new THREE.BoxGeometry(0.155, 0.18, 0.155));
  const legFootCapGeo = makeSafeLathe([
    [0.047, 0.0],
    [0.071, 0.042],
    [0.057, 0.086],
  ], 14);
  const legCollarRingGeo = tracker.geo(new THREE.TorusGeometry(0.062, 0.012, 8, 16));
  const kneeBraceGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.36, 0.085));
  const legPositions = [
    [-tableW * 0.45, -tableD * 0.42],
    [tableW * 0.45, -tableD * 0.42],
    [-tableW * 0.45, tableD * 0.42],
    [tableW * 0.45, tableD * 0.42],
    [0, -tableD * 0.42],
    [0, tableD * 0.42],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedIslandLegGeo, oakDarkMat);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const topBlk = new THREE.Mesh(legTopBlockGeo, oakDarkMat);
    topBlk.position.set(lx, tableY - 0.175, lz);
    const footShoe = new THREE.Mesh(legFootCapGeo, ironMat);
    footShoe.position.set(lx, 0.0, lz);
    const midCollar = new THREE.Mesh(legCollarRingGeo, brassMat);
    midCollar.rotation.x = Math.PI * 0.5;
    midCollar.position.set(lx, 0.24, lz);
    tableGroup.add(leg, topBlk, footShoe, midCollar);

    const braceDirX = lx < -0.5 ? 1 : lx > 0.5 ? -1 : 0;
    if (braceDirX !== 0) {
      const kbX = new THREE.Mesh(kneeBraceGeo, oakWarmMat);
      kbX.position.set(lx + braceDirX * 0.15, tableY - 0.37, lz);
      kbX.rotation.z = -braceDirX * 0.78;
      tableGroup.add(kbX);
    } else {
      [-1, 1].forEach((dir) => {
        const kbC = new THREE.Mesh(kneeBraceGeo, oakWarmMat);
        kbC.position.set(dir * 0.15, tableY - 0.37, lz);
        kbC.rotation.z = -dir * 0.78;
        tableGroup.add(kbC);
      });
    }
    const braceDirZ = lz < 0 ? 1 : -1;
    const kbZ = new THREE.Mesh(kneeBraceGeo, oakWarmMat);
    kbZ.position.set(lx, tableY - 0.37, lz + braceDirZ * 0.15);
    kbZ.rotation.x = braceDirZ * 0.78;
    tableGroup.add(kbZ);
  });

  // 岛台左右两端交叉 X 形橡木斜撑架（Cross X-Bracing）
  const xBraceLen = Math.hypot(tableD * 0.78, 0.40);
  const xBraceGeo = tracker.geo(new THREE.BoxGeometry(0.068, 0.076, xBraceLen));
  [-tableW * 0.45, tableW * 0.45].forEach((ex) => {
    [-1, 1].forEach((sign) => {
      const xb = new THREE.Mesh(xBraceGeo, oakDarkMat);
      xb.position.set(ex, 0.47, 0);
      xb.rotation.x = sign * 0.34;
      tableGroup.add(xb);
    });
    const ironHub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.11, 0.11)), ironMat);
    ironHub.position.set(ex, 0.47, 0);
    tableGroup.add(ironHub);
  });
  // 正面左段围板黄铜毛巾挂杆（横杆沿 X 轴，正面朝 +Z 舒展展示暖亚麻与代尔夫特蓝边垂褶厨巾）
  const towelBarX = -tableW * 0.35;
  const towelBarY = tableY - 0.14;
  const towelBarZ = tableD * 0.5 + 0.075;
  const towelBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.56, 10)), brassMat);
  towelBar.rotation.z = Math.PI * 0.5;
  towelBar.position.set(towelBarX, towelBarY, towelBarZ);
  const towelFinialGeo = tracker.geo(new THREE.SphereGeometry(0.019, 8, 8));
  [-0.23, 0.23].forEach((tx) => {
    const tBrk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.032, 0.16)), brassMat);
    tBrk.position.set(towelBarX + tx, towelBarY, tableD * 0.5 - 0.005);
    tableGroup.add(tBrk);
  });
  [-0.29, 0.29].forEach((fx) => {
    const finial = new THREE.Mesh(towelFinialGeo, brassMat);
    finial.position.set(towelBarX + fx, towelBarY, towelBarZ);
    tableGroup.add(finial);
  });
  const towelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfaf6ee,
    map: towelLinenTex,
    ...safePbr('tapestry', 1, 2, 0.24),
    roughness: 0.90,
    side: THREE.DoubleSide,
  }));
  const towelW = 0.38;
  const towelH = 0.42;
  const towelGeo = tracker.geo(new THREE.PlaneGeometry(towelW, towelH, 14, 12));
  const tPos = towelGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const tx = tPos.getX(i);
    const ty = tPos.getY(i);
    const drop = Math.max(0, 0.5 - ty / towelH);
    const u = tx / towelW + 0.5;
    const pleat = Math.sin(u * Math.PI * 5.0) * 0.018 * drop + Math.cos(u * Math.PI * 2.5) * 0.007 * drop;
    const sway = Math.sin(drop * Math.PI) * 0.012;
    tPos.setZ(i, pleat + sway);
    tPos.setX(i, tx * (1.0 + 0.05 * drop));
  }
  tPos.needsUpdate = true;
  towelGeo.computeVertexNormals();
  const towelFront = new THREE.Mesh(towelGeo, towelMat);
  towelFront.position.set(towelBarX, towelBarY - towelH * 0.5, towelBarZ + 0.019);
  const towelBack = new THREE.Mesh(towelGeo, towelMat);
  towelBack.rotation.y = Math.PI;
  towelBack.scale.y = 0.86;
  towelBack.position.set(towelBarX, towelBarY - towelH * 0.43, towelBarZ - 0.019);
  const towelTopLoopGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.019, towelW, 12, 1, false, 0, Math.PI));
  const loopPos = towelTopLoopGeo.attributes.position;
  const loopUv = towelTopLoopGeo.attributes.uv;
  for (let i = 0; i < loopPos.count; i++) {
    const uMapped = Math.min(1, Math.max(0, (-loopPos.getY(i)) / towelW + 0.5));
    loopUv.setXY(i, uMapped, 0.94);
  }
  loopUv.needsUpdate = true;
  const towelTopLoop = new THREE.Mesh(towelTopLoopGeo, towelMat);
  towelTopLoop.rotation.z = Math.PI * 0.5;
  towelTopLoop.position.set(towelBarX, towelBarY, towelBarZ);
  tableGroup.add(towelBar, towelFront, towelBack, towelTopLoop);

  // 下层透气实木条板搁板（纵横托木 + 8 条独立橡木搁板条，搁板顶面精确位于 y = 0.258m）
  [-tableD * 0.38, tableD * 0.38].forEach((rz) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(tableW - 0.36, 0.075, 0.075)), oakDarkMat);
    rail.position.set(0, 0.20, rz);
    tableGroup.add(rail);
  });
  const slatGeo = tracker.geo(new THREE.BoxGeometry(tableW - 0.48, 0.038, 0.11));
  for (let s = 0; s < 8; s++) {
    const sz = -tableD * 0.35 + (s / 7) * (tableD * 0.70);
    const slat = new THREE.Mesh(slatGeo, s % 2 === 0 ? oakDarkMat : oakWarmMat);
    slat.position.set(0, 0.239, sz);
    slat.receiveShadow = true;
    tableGroup.add(slat);
  }
  const SHELF_TOP_Y = 0.258;

  // 下层搁板道具：青花镶边瓷盘叠（右移至 -1.45 避开毛巾）、Lathe 曲线大红铜盆、代尔夫特彩釉陶罐（全部严实坐落搁板顶面！）
  for (let p = 0; p < 5; p++) {
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.135, 0.024, 18)), porcelainWhiteMat);
    plate.position.set(-1.42, SHELF_TOP_Y + 0.012 + p * 0.026, 0.04);
    const pRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.178, 0.006, 6, 18)), royalBlueMat);
    pRim.rotation.x = Math.PI * 0.5;
    pRim.position.set(-1.42, SHELF_TOP_Y + 0.022 + p * 0.026, 0.04);
    tableGroup.add(plate, pRim);
  }
  const copperBasinGeo = makeSafeLathe([
    [0.004, 0.0], [0.19, 0.0], [0.26, 0.072], [0.29, 0.165], [0.305, 0.195], [0.275, 0.205], [0.25, 0.15], [0.175, 0.016], [0.004, 0.016],
  ], 22);
  const copperBasin = new THREE.Mesh(copperBasinGeo, copperBrightMat);
  copperBasin.position.set(-0.56, SHELF_TOP_Y, -0.02);
  [-0.295, 0.295].forEach((hx) => {
    const handle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.048, 0.011, 6, 14)), brassMat);
    handle.position.set(-0.56 + hx, SHELF_TOP_Y + 0.145, -0.02);
    tableGroup.add(handle);
  });
  const crockMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: terracottaPotTex,
    roughness: 0.38,
    metalness: 0.04,
    clearcoat: 0.65,
    side: THREE.DoubleSide,
  }));
  const crockGeo = makeSafeLathe([
    [0.003, 0.0], [0.13, 0.0], [0.185, 0.095], [0.195, 0.19], [0.16, 0.285],
    [0.142, 0.325], [0.162, 0.345], [0.14, 0.35], [0.13, 0.31],
  ], 20);
  const storageCrock = new THREE.Mesh(crockGeo, crockMat);
  storageCrock.position.set(1.08, SHELF_TOP_Y, -0.04);
  const crockNeckGlaze = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.15, 0.172, 0.088, 20)),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x244c8f, roughness: 0.16, clearcoat: 0.95 }))
  );
  crockNeckGlaze.position.set(1.08, SHELF_TOP_Y + 0.295, -0.04);
  const jarLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.156, 0.148, 0.044, 16)), oakWarmMat);
  jarLid.position.set(1.08, SHELF_TOP_Y + 0.362, -0.04);
  const jarKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.025, 10, 8)), brassMat);
  jarKnob.position.set(1.08, SHELF_TOP_Y + 0.398, -0.04);
  tableGroup.add(copperBasin, storageCrock, crockNeckGlaze, jarLid, jarKnob);

  // --- 案面道具 A（左区）：圆角厚切原木砧板、饱满发酵欧包面团、精车双柄擀面杖与小面粉碗（严格净距零穿模！）---
  const boardMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd09f6a, roughness: 0.62 }));
  const boardShape = new THREE.Shape();
  {
    const bw = 0.33, bd = 0.22, br = 0.036;
    boardShape.moveTo(-bw + br, -bd);
    boardShape.lineTo(bw - br, -bd);
    boardShape.quadraticCurveTo(bw, -bd, bw, -bd + br);
    boardShape.lineTo(bw, bd - br);
    boardShape.quadraticCurveTo(bw, bd, bw - br, bd);
    boardShape.lineTo(-bw + br, bd);
    boardShape.quadraticCurveTo(-bw, bd, -bw, bd - br);
    boardShape.lineTo(-bw, -bd + br);
    boardShape.quadraticCurveTo(-bw, -bd, -bw + br, -bd);
    boardShape.closePath();
  }
  const cuttingBoardGeo = tracker.geo(new THREE.ExtrudeGeometry(boardShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  }));
  cuttingBoardGeo.rotateX(Math.PI * 0.5);
  const cuttingBoard = new THREE.Mesh(cuttingBoardGeo, boardMat);
  cuttingBoard.position.set(-1.98, SURFACE_Y + 0.030, 0.10);
  tableGroup.add(cuttingBoard);
  const BOARD_TOP_Y = SURFACE_Y + 0.036;

  // 撒落轻薄面粉云尘
  const flourDust = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.18, 20)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbf7ec, roughness: 0.96, transparent: true, opacity: 0.72 }))
  );
  flourDust.rotation.x = -Math.PI * 0.5;
  flourDust.position.set(-2.10, BOARD_TOP_Y + 0.002, 0.08);
  tableGroup.add(flourDust);

  // 真实尺度饱满发酵手工欧包面团（直径 26cm，立体蓬松微褶 + 三道法式斜割耳脊，彻底告别巨型白枕头！）
  const doughMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: doughTex,
    ...safeNormalFromTex(doughTex, 1.5, 1, 1, 0.65),
    roughness: 0.90,
  }));
  const doughBaseGeo = tracker.geo(new THREE.SphereGeometry(0.118, 22, 16));
  const dPosAttr = doughBaseGeo.attributes.position;
  for (let i = 0; i < dPosAttr.count; i++) {
    let dx = dPosAttr.getX(i);
    let dy = dPosAttr.getY(i);
    let dz = dPosAttr.getZ(i);
    const a = Math.atan2(dz, dx);
    // 底部柔和压平紧贴砧板，顶部微微鼓起自然褶皱
    if (dy < -0.04) dy = -0.04 + (dy + 0.04) * 0.35;
    const puff = 1.0 + 0.045 * Math.sin(a * 5 + dy * 14) + 0.025 * Math.cos(a * 3);
    dPosAttr.setXYZ(i, dx * puff, dy, dz * puff);
  }
  doughBaseGeo.computeVertexNormals();
  const doughMesh = new THREE.Mesh(doughBaseGeo, doughMat);
  doughMesh.scale.set(1.16, 0.66, 1.06);
  doughMesh.position.set(-2.11, BOARD_TOP_Y + 0.044, 0.08);
  const scoreEarMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd6aa6e, roughness: 0.88 }));
  [-0.044, 0, 0.044].forEach((sx) => {
    const ear = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.007, 6, 12, Math.PI * 0.72)), scoreEarMat);
    ear.position.set(sx, 0.088, 0.0);
    ear.rotation.set(0.18, 0.55, 0.16);
    doughMesh.add(ear);
  });
  tableGroup.add(doughMesh);

  // 精车双柄木擀面杖（LatheGeometry，严密静置于砧板右侧，与面团保持 >= 8cm 净距，零穿模零悬空！）
  const kitchenPinGeo = makeSafeLathe([
    [0.002, -0.19], [0.013, -0.185], [0.012, -0.135],
    [0.025, -0.12], [0.026, 0.0], [0.025, 0.12],
    [0.012, 0.135], [0.013, 0.185], [0.002, 0.19],
  ], 16);
  kitchenPinGeo.rotateZ(Math.PI * 0.5);
  const pinGroup = new THREE.Mesh(kitchenPinGeo, boardMat);
  pinGroup.position.set(-1.79, BOARD_TOP_Y + 0.026, 0.14);
  pinGroup.rotation.y = 1.25;
  tableGroup.add(pinGroup);

  // 砧板右后侧精致面粉小瓷碗与木勺
  const flourBowlFillMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.96 }));
  const flourBowlGeo = makeSafeLathe([
    [0.003, 0.0], [0.055, 0.0], [0.088, 0.036], [0.098, 0.072],
    [0.090, 0.074], [0.052, 0.012], [0.003, 0.012],
  ], 18);
  const flourBowl = new THREE.Mesh(flourBowlGeo, porcelainWhiteMat);
  flourBowl.position.set(-1.44, SURFACE_Y, -0.24);
  const flourMound = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.072, 12, 8)), flourBowlFillMat);
  flourMound.scale.set(1.0, 0.36, 1.0);
  flourMound.position.set(-1.44, SURFACE_Y + 0.056, -0.24);
  tableGroup.add(flourBowl, flourMound);

  // --- 案面道具 B（中左区）：真实法式 35cm 直径荷叶边瓷盘冰糖苹果派（微交互 4 实体，告别 92cm 巨盆！）---
  // 全局 x = 1.8 - 0.45 = 1.35, z = -2.9 + 0.18 = -2.72
  const pieGroup = new THREE.Group();
  pieGroup.position.set(-0.45, SURFACE_Y, 0.18);
  tableGroup.add(pieGroup);

  const pieDishGeo = makeSafeLathe([
    [0.003, 0.0], [0.135, 0.0], [0.168, 0.038], [0.182, 0.048],
    [0.172, 0.052], [0.132, 0.012], [0.003, 0.012],
  ], 26);
  const pieDish = new THREE.Mesh(pieDishGeo, porcelainWhiteMat);
  const pieDishRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.176, 0.005, 6, 28)), royalBlueMat);
  pieDishRim.rotation.x = Math.PI * 0.5;
  pieDishRim.position.y = 0.050;
  pieGroup.add(pieDish, pieDishRim);

  const pieTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: applePieTex,
    emissive: new THREE.Color(0xb45309),
    emissiveIntensity: 0.10,
    roughness: 0.44,
  }));
  const pieCrustGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdca048,
    roughness: 0.42,
    metalness: 0.04,
  }));
  const pieFillingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc26314,
    emissive: new THREE.Color(0x92400e),
    emissiveIntensity: 0.16,
    roughness: 0.24,
  }));

  // 派主体（缺角扇形：5/6 圆）+ 独立可偷尝的 1/6 派角 + 24 瓣立体波浪捏花派边 + 柔和弧拱酥皮编织格条！
  const pieMainBody = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.156, 0.140, 0.046, 26, 1, false, Math.PI / 3, Math.PI * 5 / 3)),
    pieTopMat
  );
  pieMainBody.position.y = 0.044;
  const pieInnerFill = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.146, 0.134, 0.034, 20)), pieFillingMat);
  pieInnerFill.position.y = 0.034;

  const pieSliceGroup = new THREE.Group();
  const pieSlice = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.156, 0.140, 0.047, 10, 1, false, 0, Math.PI / 3)),
    pieTopMat
  );
  pieSlice.position.y = 0.0445;
  pieSliceGroup.add(pieSlice);

  // 24 瓣立体波形捏花酥皮派边（属于 0..PI/3 派角的归入 pieSliceGroup 同步隐现）
  const crimpGeo = tracker.geo(new THREE.SphereGeometry(0.0175, 8, 6));
  crimpGeo.scale(1.18, 0.62, 0.92);
  for (let c = 0; c < 24; c++) {
    const a = (c / 24) * Math.PI * 2;
    const crimp = new THREE.Mesh(crimpGeo, pieCrustGoldMat);
    crimp.position.set(Math.sin(a) * 0.152, 0.068 + (c % 2) * 0.004, Math.cos(a) * 0.152);
    crimp.rotation.y = a;
    if (a < Math.PI / 3 - 0.02) pieSliceGroup.add(crimp);
    else pieGroup.add(crimp);
  }
  // 立体微拱交织金酥皮编织条（TubeGeometry 柔和圆润酥皮条，告别硬木方条！）
  const stripOffsets = [-0.088, -0.044, 0.0, 0.044, 0.088];
  stripOffsets.forEach((off, si) => {
    const halfL = Math.sqrt(Math.max(0.004, 0.142 * 0.142 - off * off));
    const archY = 0.072 + (si % 2) * 0.003;
    const curveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-halfL, 0.064, off),
      new THREE.Vector3(0, archY + 0.006, off),
      new THREE.Vector3(halfL, 0.064, off),
    ]);
    const s1 = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curveA, 10, 0.0085, 6, false)), pieCrustGoldMat);
    s1.scale.y = 0.55;
    s1.position.y = 0.032;
    const curveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(off, 0.064, -halfL),
      new THREE.Vector3(off, archY + 0.009, 0),
      new THREE.Vector3(off, 0.064, halfL),
    ]);
    const s2 = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curveB, 10, 0.0085, 6, false)), pieCrustGoldMat);
    s2.scale.y = 0.55;
    s2.position.y = 0.032;
    if (off < 0.03) pieGroup.add(s1, s2);
    else pieSliceGroup.add(s1, s2);
  });

  // 精致三齿镀银甜点小叉（16cm 真实尺度）+ 旁配小香草奶油酱壶
  const forkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.95 }));
  const forkGrp = new THREE.Group();
  forkGrp.position.set(0.24, 0.005, 0.07);
  forkGrp.rotation.y = -0.32;
  const fHandle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.010, 0.005, 0.105)), forkMat);
  fHandle.position.z = 0.025;
  const fShoulder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.004, 0.014)), forkMat);
  fShoulder.position.z = -0.032;
  [-0.0065, 0, 0.0065].forEach((tx) => {
    const tn = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.003, 0.003, 0.040)), forkMat);
    tn.position.set(tx, 0, -0.056);
    forkGrp.add(tn);
  });
  forkGrp.add(fHandle, fShoulder);

  const creamJugGeo = makeSafeLathe([
    [0.002, 0.0], [0.034, 0.0], [0.048, 0.028], [0.042, 0.075], [0.032, 0.098], [0.038, 0.112], [0.030, 0.114],
  ], 16);
  const creamJug = new THREE.Mesh(creamJugGeo, porcelainWhiteMat);
  creamJug.position.set(-0.26, 0, -0.14);

  pieGroup.add(pieMainBody, pieInnerFill, pieSliceGroup, forkGrp, creamJug);

  // --- 案面道具 C（中右区）：真实 38cm 直径编织水果藤篮 + 6 只精致 15cm 药房香料玻璃罐（稳坐薄橡木托盘！）---
  const basketGroup = new THREE.Group();
  basketGroup.position.set(0.62, SURFACE_Y, -0.22);
  tableGroup.add(basketGroup);

  const wickerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: wickerTex,
    ...safeNormalFromTex(wickerTex, 1.4, 3, 2, 0.58),
    roughness: 0.88,
    side: THREE.DoubleSide,
  }));
  const basketBody = new THREE.Mesh(
    makeSafeLathe([
      [0.003, 0.0], [0.135, 0.0], [0.182, 0.085], [0.198, 0.142], [0.180, 0.142], [0.130, 0.014], [0.003, 0.014],
    ], 20),
    wickerMat
  );
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.194, 0.016, 8, 22)), wickerMat);
  basketRim.rotation.x = Math.PI * 0.5;
  basketRim.position.y = 0.142;
  const basketHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.186, 0.013, 8, 20, Math.PI)), wickerMat);
  basketHandle.position.y = 0.142;
  basketGroup.add(basketBody, basketRim, basketHandle);

  const appleMat = tracker.mat(new THREE.MeshStandardMaterial({ map: appleSkinTex, roughness: 0.72, metalness: 0.02 }));
  const pearMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcba14a, roughness: 0.76, metalness: 0.02 }));
  const plumBerryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x45223a, roughness: 0.72 }));
  const wineBerryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8a2532, roughness: 0.70 }));
  const fruitStemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4e331e, roughness: 0.92 }));
  const appleGeo = makeSafeLathe([
    [0.003, 0.006], [0.024, 0.0], [0.042, 0.019], [0.045, 0.042],
    [0.037, 0.066], [0.020, 0.074], [0.003, 0.062],
  ], 14);
  const pearGeo = makeSafeLathe([
    [0.003, 0.004], [0.028, 0.0], [0.040, 0.022], [0.030, 0.052],
    [0.020, 0.074], [0.013, 0.092], [0.003, 0.096],
  ], 14);
  const stemTinyGeo = tracker.geo(new THREE.CylinderGeometry(0.0025, 0.0032, 0.022, 5));

  [
    { x: -0.064, y: 0.102, z: 0.052, rx: 0.22, rz: -0.18, sc: 1.05 },
    { x: 0.054, y: 0.114, z: 0.064, rx: -0.16, rz: 0.24, sc: 0.98 },
    { x: -0.012, y: 0.134, z: -0.024, rx: 0.14, rz: 0.12, sc: 1.08 },
    { x: 0.088, y: 0.098, z: -0.035, rx: -0.25, rz: -0.16, sc: 0.95 },
  ].forEach((ap) => {
    const ag = new THREE.Group();
    ag.position.set(ap.x, ap.y, ap.z);
    ag.rotation.set(ap.rx, ap.x * 6, ap.rz);
    ag.scale.setScalar(ap.sc);
    const m = new THREE.Mesh(appleGeo, appleMat);
    const st = new THREE.Mesh(stemTinyGeo, fruitStemMat);
    st.position.y = 0.074;
    st.rotation.z = 0.22;
    ag.add(m, st);
    basketGroup.add(ag);
  });
  [
    { x: -0.082, y: 0.104, z: -0.052, rx: 0.45, rz: 0.52 },
    { x: 0.024, y: 0.122, z: -0.076, rx: -0.38, rz: -0.42 },
    { x: -0.012, y: 0.140, z: 0.070, rx: 0.56, rz: -0.28 },
  ].forEach((pr) => {
    const pg = new THREE.Group();
    pg.position.set(pr.x, pr.y, pr.z);
    pg.rotation.set(pr.rx, pr.z * 5, pr.rz);
    const m = new THREE.Mesh(pearGeo, pearMat);
    const st = new THREE.Mesh(stemTinyGeo, fruitStemMat);
    st.position.y = 0.098;
    pg.add(m, st);
    basketGroup.add(pg);
  });
  const smallBerryGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));
  const berryRng = createSeededRng(3319);
  for (let b = 0; b < 11; b++) {
    const ang = berryRng() * Math.PI * 2;
    const rad = 0.045 + berryRng() * 0.092;
    const bm = new THREE.Mesh(smallBerryGeo, b % 2 === 0 ? plumBerryMat : wineBerryMat);
    bm.position.set(Math.cos(ang) * rad, 0.135 + berryRng() * 0.032, Math.sin(ang) * rad);
    basketGroup.add(bm);
  }
  for (let l = 0; l < 4; l++) {
    const la = l * 1.55 + 0.3;
    const lf = new THREE.Mesh(basilBladeGeo, basilLeafMat);
    lf.position.set(Math.cos(la) * 0.135, 0.148, Math.sin(la) * 0.135);
    lf.rotation.set(0.35, la, 0.2);
    lf.scale.setScalar(0.92);
    basketGroup.add(lf);
  }

  // 6 只精致药房香料玻璃罐（真实 14~17cm 高，整洁摆放在薄橡木托盘上）
  const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9fc,
    roughness: 0.08,
    metalness: 0.04,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9c6e44, roughness: 0.92 }));
  const spiceLabelMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: spiceLabelTex,
    roughness: 0.88,
    side: THREE.DoubleSide,
  }));
  const spiceTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.018, 0.34)), oakDarkMat);
  spiceTray.position.set(0.62, SURFACE_Y + 0.009, 0.31);
  tableGroup.add(spiceTray);
  const spiceNaturalColors = [0x8c3b1a, 0xc98820, 0x5c341f, 0x4e6b44, 0xeae6dc, 0xb89352];
  const labelArcGeo = tracker.geo(new THREE.CylinderGeometry(0.0455, 0.0455, 0.056, 14, 1, true, -0.75, 1.5));

  spiceNaturalColors.forEach((sc, i) => {
    const gx = 0.45 + (i % 3) * 0.17;
    const gz = 0.23 + Math.floor(i / 3) * 0.155;
    const jh = 0.138 + (i % 2) * 0.028;
    const fillRatio = 0.56 + ((i * 7) % 5) * 0.05;
    const jg = new THREE.Group();
    jg.position.set(gx, SURFACE_Y + 0.018, gz);

    const jarGeo = makeSafeLathe([
      [0.002, 0.0], [0.040, 0.0], [0.045, 0.012], [0.045, jh * 0.64],
      [0.031, jh * 0.82], [0.029, jh * 0.94], [0.034, jh], [0.027, jh],
    ], 16);
    const powderGeo = makeSafeLathe([
      [0.002, 0.008], [0.038, 0.008], [0.039, jh * fillRatio], [0.002, jh * fillRatio + 0.008],
    ], 14);
    const powderMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: sc,
      roughness: 0.92,
      metalness: 0.0,
    }));
    const powder = new THREE.Mesh(powderGeo, powderMat);
    const jar = new THREE.Mesh(jarGeo, glassMat);
    const label = new THREE.Mesh(labelArcGeo, spiceLabelMat);
    label.position.y = jh * 0.36;
    const cork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.023, 0.034, 10)), corkMat);
    cork.position.y = jh + 0.008;
    const neckTwine = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.0045, 6, 14)), corkMat);
    neckTwine.rotation.x = Math.PI * 0.5;
    neckTwine.position.y = jh * 0.88;
    jg.add(powder, jar, label, cork, neckTwine);
    tableGroup.add(jg);
  });

  // --- 案面道具 D（最右区 · 创意亮点②）：精致古典黄铜魔导双盘天平秤（彻底校准至 58cm 高 × 52cm 宽黄金厨房尺度，距铜锅架 > 1.3m！）---
  // 全局 x = 1.8 + 1.92 = 3.72, z = -2.9 + 0.08 = -2.82
  const scaleGroup = new THREE.Group();
  scaleGroup.position.set(1.92, SURFACE_Y, 0.08);
  tableGroup.add(scaleGroup);

  // 精车古典阶梯黄铜底座与车花细柱（LatheGeometry，彻底告别粗笨直筒！）
  const scalePedestalGeo = makeSafeLathe([
    [0.002, 0.0],
    [0.125, 0.0],
    [0.122, 0.018],
    [0.095, 0.034],
    [0.086, 0.056],
    [0.050, 0.082],
    [0.028, 0.125],
    [0.042, 0.165],
    [0.022, 0.215],
    [0.020, 0.385],
    [0.034, 0.435],
    [0.022, 0.485],
    [0.002, 0.495],
  ], 22);
  const scalePedestal = new THREE.Mesh(scalePedestalGeo, brassMat);
  const scaleArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.0085, 8, 20, Math.PI)), brassMat);
  scaleArc.position.y = 0.455;
  scaleGroup.add(scalePedestal, scaleArc);

  // 中央魔导晶核（黄铜四爪托架 + 细腻垂滴刻面晶珠，随调配秘方柔光变色）
  const scaleCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xb79df8,
    emissive: new THREE.Color(0x8b5cf6),
    emissiveIntensity: 0.72,
    roughness: 0.16,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));
  const spiceMoundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2a2e2,
    emissive: new THREE.Color(0x6d3ec4),
    emissiveIntensity: 0.18,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const scaleBezelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.0055, 8, 18)), brassMat);
  scaleBezelRing.rotation.x = Math.PI * 0.5;
  scaleBezelRing.position.y = 0.505;
  scaleGroup.add(scaleBezelRing);
  for (let p = 0; p < 4; p++) {
    const a = (p / 4) * Math.PI * 2 + Math.PI * 0.25;
    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.026, 0.500, Math.sin(a) * 0.026),
      new THREE.Vector3(Math.cos(a) * 0.036, 0.542, Math.sin(a) * 0.036),
      new THREE.Vector3(Math.cos(a) * 0.018, 0.576, Math.sin(a) * 0.018),
    ]);
    scaleGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(prongCurve, 8, 0.0038, 6, false)), brassMat));
  }
  const scaleCore = new THREE.Mesh(
    makeSafeLathe([
      [0.002, -0.034],
      [0.020, -0.024],
      [0.032, -0.004],
      [0.027, 0.020],
      [0.012, 0.038],
      [0.002, 0.048],
    ], 10),
    scaleCoreMat
  );
  scaleCore.position.y = 0.544;
  scaleGroup.add(scaleCore);

  // 可真实摇摆的雕花曲线天平横梁 pivot（总宽 52cm，优雅对称！）
  const scaleBeamPivot = new THREE.Group();
  scaleBeamPivot.position.y = 0.478;
  scaleGroup.add(scaleBeamPivot);

  const scaleBeamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.25, -0.012, 0),
    new THREE.Vector3(-0.14, 0.012, 0),
    new THREE.Vector3(0.0, 0.004, 0),
    new THREE.Vector3(0.14, 0.012, 0),
    new THREE.Vector3(0.25, -0.012, 0),
  ]);
  const scaleBeam = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scaleBeamCurve, 24, 0.011, 8, false)), brassMat);
  const scalePivotHub = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 10, 8)), brassMat);
  const scalePointer = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.012, 0.095, 6)), brassMat);
  scalePointer.rotation.z = Math.PI;
  scalePointer.position.y = -0.056;
  scaleBeamPivot.add(scaleBeam, scalePivotHub, scalePointer);

  const spicePaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4ead4, roughness: 0.92 }));
  const spiceMoundGeo = makeSafeLathe([
    [0.002, 0.036],
    [0.015, 0.033],
    [0.032, 0.024],
    [0.052, 0.012],
    [0.068, 0.004],
    [0.076, 0.001],
  ], 18);
  const spicePebbleGeo = makeSafeLathe([
    [0.002, 0.0],
    [0.016, 0.004],
    [0.022, 0.015],
    [0.018, 0.030],
    [0.008, 0.042],
    [0.002, 0.046],
  ], 10);
  const scalePanDishGeo = makeSafeLathe([
    [0.002, 0.0],
    [0.058, 0.002],
    [0.088, 0.016],
    [0.096, 0.026],
    [0.090, 0.028],
    [0.056, 0.008],
    [0.002, 0.006],
  ], 22);

  // 左右垂挂精车红铜秤盘（通过反旋转始终保持水平，净离案面 >= 0.19m 绝不撞桌或底座！）
  function createScalePan(sideX, hasWeights) {
    const panPivot = new THREE.Group();
    panPivot.position.set(sideX, -0.012, 0);
    scaleBeamPivot.add(panPivot);

    const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.014, 0.004, 6, 12)), brassMat);
    hookRing.position.y = -0.008;
    panPivot.add(hookRing);

    // 3 根纤细垂吊黄铜细链
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2;
      const chainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.014, 0),
        new THREE.Vector3(Math.cos(a) * 0.046, -0.135, Math.sin(a) * 0.046),
        new THREE.Vector3(Math.cos(a) * 0.090, -0.252, Math.sin(a) * 0.090),
      ]);
      const chain = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(chainCurve, 8, 0.0032, 5, false)), brassMat);
      panPivot.add(chain);
    }

    const panDish = new THREE.Mesh(scalePanDishGeo, copperBrightMat);
    panDish.position.y = -0.275;
    panPivot.add(panDish);

    if (hasWeights) {
      // 右盘：阶梯黄铜砝码 + 细腻打磨魔导晶珠
      [[-0.032, 0.044, 0.020], [0.036, 0.030, -0.020]].forEach(([wx, wh, wz]) => {
        const wt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.021, wh, 12)), brassMat);
        wt.position.set(wx, -0.267 + wh * 0.5, wz);
        const wKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.007, 8, 6)), brassMat);
        wKnob.position.set(wx, -0.267 + wh + 0.005, wz);
        panPivot.add(wt, wKnob);
      });
      const crystal = new THREE.Mesh(spicePebbleGeo, scaleCoreMat);
      crystal.position.set(0.008, -0.267, 0.026);
      crystal.rotation.set(0.12, 0.4, -0.1);
      panPivot.add(crystal);
    } else {
      // 左盘：称量羊皮纸 + 柔弧自然堆落香料粉丘
      const liner = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.080, 16)), spicePaperMat);
      liner.rotation.x = -Math.PI * 0.5;
      liner.position.y = -0.267;
      const mound = new THREE.Mesh(spiceMoundGeo, spiceMoundMat);
      mound.position.y = -0.266;
      mound.scale.set(1.04, 1.0, 0.94);
      panPivot.add(liner, mound);
    }
    return panPivot;
  }
  const scalePanL = createScalePan(-0.245, false);
  const scalePanR = createScalePan(0.245, true);

  // 实体吊链+壁托锚固的左右双侧风干香草木梁 + 主锅架侧钩干香草束（彻底杜绝裸黑杆两端悬空漂浮 & 100% 释放中央拱窗！）
  const hangingHerbs = [];
  const fineHerbStemGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.009, 0.54, 5));
  const fineHerbLeafGeo = tracker.geo(new THREE.BoxGeometry(0.044, 0.10, 0.009));

  function makeBotanicalHerbBundle(mainHex, tipHex, phaseVal) {
    const hg = new THREE.Group();
    const hook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.03, 0.008, 6, 10)), ironMat);
    hook.position.y = -0.01;
    const twine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.26, 6)), corkMat);
    twine.position.y = -0.14;
    const knot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.012, 6, 10)), corkMat);
    knot.rotation.x = Math.PI * 0.5;
    knot.position.y = -0.27;
    hg.add(hook, twine, knot);

    const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: mainHex, roughness: 0.86 }));
    const tipMat = tracker.mat(new THREE.MeshStandardMaterial({ color: tipHex, roughness: 0.82 }));
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2 + phaseVal;
      const sprig = new THREE.Group();
      sprig.position.set(Math.cos(a) * 0.042, -0.28, Math.sin(a) * 0.042);
      sprig.rotation.set(Math.sin(a) * 0.22, a, -Math.cos(a) * 0.22);
      const st = new THREE.Mesh(fineHerbStemGeo, stemMat);
      st.position.y = -0.25;
      sprig.add(st);
      const lm = s % 2 === 0 ? stemMat : tipMat;
      for (let k = 0; k < 4; k++) {
        const lf = new THREE.Mesh(fineHerbLeafGeo, lm);
        lf.position.set((k % 2 === 0 ? 1 : -1) * 0.025, -0.11 - k * 0.10, 0);
        lf.rotation.z = k % 2 === 0 ? -0.38 : 0.38;
        sprig.add(lf);
      }
      hg.add(sprig);
    }
    return hg;
  }

  // 优雅整合风干香草束至主铜锅架两端卷草挂钩（严格对齐 4.0m 锅架两端 ±1.94）+ 后墙石壁柱锻铁壁钩
  [-1.94, 1.94].forEach((sx, si) => {
    const rackHerb = makeBotanicalHerbBundle(si === 0 ? 0x4b7048 : 0x6e5a9c, 0xcba658, 5.1 + si * 1.4);
    rackHerb.scale.setScalar(0.84);
    rackHerb.position.set(sx, -0.04, 0);
    potRackGroup.add(rackHerb);
    hangingHerbs.push({ group: rackHerb, phase: 5.1 + si * 1.4 });
  });

  // 后墙石壁柱（x=-8.2, 5.2）精巧锻铁壁钩风干香草束（位于壁灯上方 y=4.34，远离吊灯与拱窗）
  [
    { x: -8.2, main: 0x456f42, tip: 0xc9a558, phase: 0.7 },
    { x: 5.2, main: 0x6b5899, tip: 0xc9a356, phase: 2.6 },
  ].forEach((wh) => {
    const mountPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.14, 0.03)), forgedIronSlateMat);
    mountPlate.position.set(wh.x, 4.36, -5.44);
    const pegCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(wh.x, 4.35, -5.43),
      new THREE.Vector3(wh.x, 4.34, -5.29),
      new THREE.Vector3(wh.x, 4.38, -5.24),
    ]);
    const pegHook = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(pegCurve, 8, 0.011, 6, false)), forgedIronSlateMat);
    const hb = makeBotanicalHerbBundle(wh.main, wh.tip, wh.phase);
    hb.scale.setScalar(0.82);
    hb.position.set(wh.x, 4.34, -5.27);
    root.add(mountPlate, pegHook, hb);
    hangingHerbs.push({ group: hb, phase: wh.phase });
  });

  // =========================================================================
  // 阶段二 · 周边满格精致陈设（欧式雕花碗柜、凹槽石砌水槽、麦穗亚麻面粉袋、柴堆、黑板、吊灯、壁灯）
  // =========================================================================

  // 2.6 右后方欧式贵族雕花餐具碗柜（Dresser Hutch：x = 11.55, z = -4.90，宽 2.40m / 顶冠 y = 3.42 <= 3.45）
  //     与右拱窗（x = 8.2, 窗台右缘 9.99）保持 0.29m >= 0.25m 呼吸缝且彻底退让石壁柱，零穿模与零底部空缝！
  const hutchBeadboardTex = makeCanvasTex(256, 256, (c, w, h) => {
    const rng = createSeededRng(33401);
    c.fillStyle = '#8b5d3a';
    c.fillRect(0, 0, w, h);
    const slats = 8;
    const sw = w / slats;
    for (let i = 0; i < slats; i++) {
      const x0 = i * sw;
      const d = (rng() - 0.5) * 14;
      const g = c.createLinearGradient(x0, 0, x0 + sw, 0);
      g.addColorStop(0.0, `rgb(${(116 + d) | 0},${(76 + d * 0.7) | 0},${(46 + d * 0.5) | 0})`);
      g.addColorStop(0.48, `rgb(${(148 + d) | 0},${(98 + d * 0.7) | 0},${(60 + d * 0.5) | 0})`);
      g.addColorStop(1.0, `rgb(${(122 + d) | 0},${(80 + d * 0.7) | 0},${(50 + d * 0.5) | 0})`);
      c.fillStyle = g;
      c.fillRect(x0 + 1.5, 0, sw - 3, h);
      // 企口 V 形竖缝阴影与微木纹
      c.fillStyle = 'rgba(40, 22, 10, 0.52)';
      c.fillRect(x0, 0, 2.2, h);
      c.fillStyle = 'rgba(232, 192, 144, 0.16)';
      c.fillRect(x0 + 2.4, 0, 1.4, h);
      for (let k = 0; k < 14; k++) {
        c.fillStyle = rng() > 0.5 ? 'rgba(48,26,12,0.12)' : 'rgba(228,188,138,0.09)';
        c.fillRect(x0 + 3 + rng() * (sw - 6), rng() * h, 1.5, 22 + rng() * 48);
      }
    }
  }, { repeat: true, rx: 1.5, ry: 1, srgb: true });

  const platePatternTex = makeCanvasTex(256, 256, (c, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    // 柔和温润象牙瓷釉底（防死白过曝）
    const bg = c.createRadialGradient(cx - 18, cy - 18, 10, cx, cy, 128);
    bg.addColorStop(0.0, '#f0e9db');
    bg.addColorStop(0.62, '#e6ddcc');
    bg.addColorStop(0.88, '#dbd0bc');
    bg.addColorStop(1.0, '#cfc2aa');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 淡金外滚边与钴蓝同心装饰环
    c.strokeStyle = '#c89b42';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(cx, cy, 120, 0, Math.PI * 2);
    c.stroke();

    c.strokeStyle = '#2452a6';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(cx, cy, 108, 0, Math.PI * 2);
    c.stroke();

    c.strokeStyle = 'rgba(36, 82, 166, 0.55)';
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(cx, cy, 94, 0, Math.PI * 2);
    c.stroke();

    // 盘沿 16 瓣钴蓝小花饰点
    c.fillStyle = '#2c5db8';
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      c.beginPath();
      c.arc(cx + Math.cos(a) * 101, cy + Math.sin(a) * 101, 3.2, 0, Math.PI * 2);
      c.fill();
    }
    // 盘心典雅八瓣青花雪晶花团
    c.strokeStyle = '#c89b42';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, 56, 0, Math.PI * 2);
    c.stroke();
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      c.save();
      c.translate(cx, cy);
      c.rotate(a);
      c.fillStyle = p % 2 === 0 ? 'rgba(32, 76, 162, 0.72)' : 'rgba(92, 140, 212, 0.54)';
      c.beginPath();
      c.ellipse(0, -24, 5.5, 14, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.fillStyle = '#cfa249';
    c.beginPath();
    c.arc(cx, cy, 6.5, 0, Math.PI * 2);
    c.fill();
  }, { repeat: false, srgb: true });

  const blueChinaTex = makeCanvasTex(256, 128, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#ede6d8');
    bg.addColorStop(0.55, '#e5dccb');
    bg.addColorStop(1.0, '#d8ccb7');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2452a6';
    c.fillRect(0, 14, w, 7);
    c.fillRect(0, h - 18, w, 6);
    c.fillStyle = '#cda048';
    c.fillRect(0, 23, w, 3);
    c.fillRect(0, h - 22, w, 2.5);
    for (let i = 0; i < 6; i++) {
      const cx = 22 + i * 42;
      const cy = h * 0.52;
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        c.save();
        c.translate(cx, cy);
        c.rotate(a);
        c.fillStyle = 'rgba(34, 78, 164, 0.72)';
        c.beginPath();
        c.ellipse(0, -10, 3.6, 8, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      c.fillStyle = '#cfa249';
      c.beginPath();
      c.arc(cx, cy, 3.2, 0, Math.PI * 2);
      c.fill();
    }
  }, { repeat: true, rx: 1, ry: 1, srgb: true });

  const wineLabelTex = makeCanvasTex(128, 96, (c, w, h) => {
    c.fillStyle = '#efe5cf';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#9c7838';
    c.lineWidth = 3;
    c.strokeRect(5, 5, w - 10, h - 10);
    if (typeof H?.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(c, 14, 14, w - 28, h - 28, {
        size: 8.5,
        lineHeight: 14,
        lines: 2,
        color: '#6c4d2c',
        titleColor: '#5e1f1f',
        accentColor: '#c49a45',
        seed: 519,
        withHeader: true,
        withDivider: true,
        withWaxSeal: false,
      });
    } else {
      c.fillStyle = '#5e1f1f';
      c.fillRect(28, 36, w - 56, 3);
      c.fillStyle = '#6c4d2c';
      c.fillRect(36, 58, w - 72, 2);
    }
  }, { repeat: false, srgb: true });

  const hutchOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 2.0, 1.4, 0.58),
    color: 0xc08654,
    map: oakWoodTex,
    roughness: 0.46,
    metalness: 0.05,
  }));
  const hutchTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 2.0, 1.4, 0.64),
    color: 0x916039,
    map: oakWoodTex,
    roughness: 0.50,
    metalness: 0.05,
  }));
  const hutchBackMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: hutchBeadboardTex,
    ...safeNormalFromTex(hutchBeadboardTex, 1.2, 1.5, 1, 0.45),
    roughness: 0.56,
    metalness: 0.04,
  }));
  const plateChinaMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: platePatternTex,
    roughness: 0.28,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const blueChinaMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: blueChinaTex,
    roughness: 0.26,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }));
  const wineLabelMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: wineLabelTex,
    roughness: 0.78,
  }));
  const wineGreenMat = tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x164e2e, roughness: 0.14, clearcoat: 1.0 }));
  const wineRedMat = tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x6e1a22, roughness: 0.14, clearcoat: 1.0 }));
  const foilGoldMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc99c42, roughness: 0.28, metalness: 0.85 }));

  const cupboardGroup = new THREE.Group();
  // 迁回右拱窗下壁柱净空间 Hero 黄金展示位（x = 8.45, z = -5.28, 宽 2.24m -> x ∈ [7.33, 9.57]，顶冠 y=3.42 低于窗台 3.70）
  cupboardGroup.position.set(8.45, 0, -5.28);
  root.add(cupboardGroup);

  const cupW = 2.24;
  // 1) 稳固落地深胡桃踢脚底座 + 雕花边脚线（严密贴地 y=0，彻底消灭底部灰蓝空缝）
  const cupPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cupW - 0.06, 0.11, 0.80)), hutchTrimMat);
  cupPlinth.position.set(0, 0.055, -0.01);
  const cupBaseMould = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cupW + 0.04, 0.045, 0.86)), hutchTrimMat);
  cupBaseMould.position.set(0, 0.125, 0.0);
  const cupBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cupW, 0.86, 0.84)), hutchOakMat);
  cupBase.position.set(0, 0.56, 0.0);
  cupBase.castShadow = true;
  cupBase.receiveShadow = true;
  // 悬挑倒角橡木操作台板 + 下沿承口线脚
  const cupCounterUnder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cupW + 0.06, 0.04, 0.88)), hutchTrimMat);
  cupCounterUnder.position.set(0, 0.975, 0.01);
  const cupCounter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cupW + 0.10, 0.065, 0.92)), oakWarmMat);
  cupCounter.position.set(0, 1.022, 0.02);
  cupCounter.castShadow = true;
  cupCounter.receiveShadow = true;
  cupboardGroup.add(cupPlinth, cupBaseMould, cupBase, cupCounterUnder, cupCounter);

  // 底座正面双开上抽屉 + 双开雕花凹框线脚下柜门 + 黄铜拉手与锁孔片
  [-0.52, 0.52].forEach((dx) => {
    // 上排餐具抽屉
    const drwFace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.17, 0.032)), hutchTrimMat);
    drwFace.position.set(dx, 0.84, 0.425);
    const drwInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.11, 0.024)), oakWarmMat);
    drwInset.position.set(dx, 0.84, 0.438);
    const drwPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.04, 0.012)), brassMat);
    drwPlate.position.set(dx, 0.84, 0.452);
    const drwPull = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.008, 6, 12, Math.PI)), brassMat);
    drwPull.rotation.z = Math.PI;
    drwPull.position.set(dx, 0.84, 0.464);
    // 下排雕花凹框柜门（外框 + 凹槽线脚 + 浮雕门芯 + 黄铜球钮与锁孔片）
    const doorFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.54, 0.032)), hutchTrimMat);
    doorFrame.position.set(dx, 0.44, 0.425);
    const doorRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.39, 0.02)), oakDarkMat);
    doorRecess.position.set(dx, 0.44, 0.436);
    const doorPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.31, 0.024)), hutchOakMat);
    doorPanel.position.set(dx, 0.44, 0.444);
    const handleX = dx < 0 ? dx + 0.35 : dx - 0.35;
    const escutcheon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.09, 0.012)), brassMat);
    escutcheon.position.set(handleX, 0.47, 0.448);
    const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), brassMat);
    knob.position.set(handleX, 0.50, 0.468);
    cupboardGroup.add(drwFace, drwInset, drwPlate, drwPull, doorFrame, doorRecess, doorPanel, escutcheon, knob);
  });
  // 中央竖框与两侧竖向护角壁柱装饰线
  [-1.08, 0, 1.08].forEach((px) => {
    const stile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.84, 0.04)), hutchTrimMat);
    stile.position.set(px, 0.56, 0.425);
    cupboardGroup.add(stile);
  });

  // 2) 上层开放式贵族陈列柜：嵌入式暖胡桃企口背板 + 竖框装饰侧板 + 多阶收口顶冠（顶高 y = 3.42 <= 3.45）
  const cupBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cupW - 0.14, 2.16, 0.06)), hutchBackMat);
  cupBack.position.set(0, 2.13, -0.35);
  cupBack.receiveShadow = true;
  cupboardGroup.add(cupBack);

  [-1.06, 1.06].forEach((sx) => {
    const side = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 2.16, 0.58)), hutchOakMat);
    side.position.set(sx, 2.13, -0.10);
    // 侧板前缘竖框线脚装饰条与上角弧形小托饰
    const frontPil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 2.14, 0.05)), hutchTrimMat);
    frontPil.position.set(sx, 2.13, 0.19);
    const fluting = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 1.94, 0.018)), oakWarmMat);
    fluting.position.set(sx, 2.13, 0.218);
    const topBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.06)), hutchTrimMat);
    topBracket.position.set(sx + (sx < 0 ? 0.07 : -0.07), 3.12, 0.16);
    cupboardGroup.add(side, frontPil, fluting, topBracket);
  });

  // 多阶收口欧式顶冠线脚（三阶渐出，总高严格 y = 3.42 <= 3.45）
  const crownFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cupW - 0.04, 0.12, 0.62)), hutchTrimMat);
  crownFrieze.position.set(0, 3.23, -0.08);
  const crownCove = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cupW + 0.06, 0.06, 0.68)), hutchOakMat);
  crownCove.position.set(0, 3.32, -0.06);
  const crownCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cupW + 0.14, 0.068, 0.74)), hutchTrimMat);
  crownCap.position.set(0, 3.384, -0.04); // top = 3.418 <= 3.42!
  cupboardGroup.add(crownFrieze, crownCove, crownCap);
  [-0.70, 0, 0.70].forEach((rx) => {
    const rosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 10)), brassMat);
    rosette.rotation.x = Math.PI * 0.5;
    rosette.position.set(rx, 3.23, 0.236);
    cupboardGroup.add(rosette);
  });

  // 3) 精工 LatheGeometry 餐具：凹碟青花描金餐盘、真实壶嘴/弯柄/盖钮青花茶壶与叠杯、收颈酒标红酒瓶
  // 凹碟轮廓（外沿起唇 + 内凹碟底，映射平面圆盘 UV 呈现同心钴蓝/淡金滚边）
  const concavePlateGeo = makeSafeLathe([
    [0.003, 0.006],
    [0.085, 0.006],
    [0.125, 0.024],
    [0.168, 0.036],
    [0.172, 0.042],
    [0.162, 0.044],
    [0.120, 0.030],
    [0.082, 0.014],
    [0.003, 0.014],
  ], 24);
  {
    const pPos = concavePlateGeo.attributes.position;
    const pUv = concavePlateGeo.attributes.uv;
    for (let i = 0; i < pPos.count; i++) {
      pUv.setXY(i, pPos.getX(i) / 0.35 + 0.5, pPos.getZ(i) / 0.35 + 0.5);
    }
    pUv.needsUpdate = true;
  }

  // 真实 LatheGeometry 青花茶壶（底座+鼓腹+壶口+弧盖+壶嘴+弯柄+盖钮）
  const teapotBodyGeo = makeSafeLathe([
    [0.003, 0.0],
    [0.088, 0.0],
    [0.095, 0.022],
    [0.145, 0.085],
    [0.152, 0.145],
    [0.122, 0.205],
    [0.078, 0.232],
    [0.086, 0.246],
    [0.072, 0.248],
    [0.068, 0.228],
  ], 20);
  const teapotLidGeo = makeSafeLathe([
    [0.074, 0.244],
    [0.064, 0.268],
    [0.032, 0.286],
    [0.003, 0.292],
  ], 16);
  const teapotSpoutGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.132, 0.115, 0),
    new THREE.Vector3(0.195, 0.135, 0),
    new THREE.Vector3(0.225, 0.215, 0),
    new THREE.Vector3(0.258, 0.242, 0),
  ]), 14, 0.017, 8, false));
  const teapotHandleGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.115, 0.202, 0),
    new THREE.Vector3(-0.198, 0.205, 0),
    new THREE.Vector3(-0.212, 0.132, 0),
    new THREE.Vector3(-0.135, 0.078, 0),
  ]), 14, 0.013, 7, false));

  function makeBlueWhiteTeapot(tx, ty, tz, rotY) {
    const tg = new THREE.Group();
    tg.position.set(tx, ty, tz);
    tg.rotation.y = rotY;
    const body = new THREE.Mesh(teapotBodyGeo, blueChinaMat);
    const lid = new THREE.Mesh(teapotLidGeo, porcelainWhiteMat);
    const lidRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.074, 0.006, 6, 16)), brassMat);
    lidRim.rotation.x = Math.PI * 0.5;
    lidRim.position.y = 0.245;
    const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 8)), brassMat);
    knob.position.y = 0.304;
    const spout = new THREE.Mesh(teapotSpoutGeo, porcelainWhiteMat);
    const handle = new THREE.Mesh(teapotHandleGeo, porcelainWhiteMat);
    tg.add(body, lid, lidRim, knob, spout, handle);
    return tg;
  }

  // 精致茶杯与凹碟托盘
  const teacupGeo = makeSafeLathe([
    [0.003, 0.0],
    [0.036, 0.0],
    [0.056, 0.038],
    [0.064, 0.082],
    [0.058, 0.084],
    [0.050, 0.038],
    [0.003, 0.010],
  ], 16);
  const saucerGeo = makeSafeLathe([
    [0.003, 0.0],
    [0.048, 0.0],
    [0.092, 0.018],
    [0.086, 0.022],
    [0.046, 0.008],
    [0.003, 0.008],
  ], 16);
  const cupEarGeo = tracker.geo(new THREE.TorusGeometry(0.024, 0.006, 6, 10, Math.PI * 1.25));

  function makeTeacupStack(cx, cy, cz, stacked) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const sc1 = new THREE.Mesh(saucerGeo, plateChinaMat);
    const cup1 = new THREE.Mesh(teacupGeo, blueChinaMat);
    cup1.position.y = 0.008;
    const ear1 = new THREE.Mesh(cupEarGeo, porcelainWhiteMat);
    ear1.position.set(0.062, 0.052, 0);
    ear1.rotation.z = -Math.PI * 0.5;
    cg.add(sc1, cup1, ear1);
    if (stacked) {
      const cup2 = new THREE.Mesh(teacupGeo, porcelainWhiteMat);
      cup2.position.set(0.004, 0.072, 0);
      cup2.rotation.y = 0.7;
      const ear2 = new THREE.Mesh(cupEarGeo, porcelainWhiteMat);
      ear2.position.set(0.056, 0.116, 0.025);
      ear2.rotation.z = -Math.PI * 0.5;
      cg.add(cup2, ear2);
    }
    return cg;
  }

  // 真实尺度 LatheGeometry 收肩长颈红酒瓶（总高 30.5cm / 直径 8.8cm，顶层与顶冠保持 2.7cm 呼吸净距零穿模！）
  const wineBottleGeo = makeSafeLathe([
    [0.002, 0.0],
    [0.043, 0.0],
    [0.044, 0.162],
    [0.040, 0.190],
    [0.028, 0.214],
    [0.017, 0.236],
    [0.0165, 0.288],
    [0.020, 0.295],
    [0.020, 0.304],
    [0.015, 0.306],
  ], 18);
  const wineLabelArcGeo = tracker.geo(new THREE.CylinderGeometry(0.0455, 0.0455, 0.078, 16, 1, true, -0.75, 1.5));
  const wineFoilGeo = tracker.geo(new THREE.CylinderGeometry(0.0175, 0.018, 0.046, 12));
  const gobletGeo = makeSafeLathe([
    [0.002, 0.0],
    [0.038, 0.0],
    [0.032, 0.012],
    [0.0085, 0.026],
    [0.0085, 0.094],
    [0.016, 0.108],
    [0.044, 0.136],
    [0.046, 0.190],
    [0.041, 0.191],
    [0.038, 0.138],
    [0.002, 0.116],
  ], 16);

  // 台面微陈设（y = 1.055）：左放叠放象牙瓷碗，右放橡木小托盘与铜壶
  const counterBowlGeo = makeSafeLathe([
    [0.003, 0.0], [0.062, 0.0], [0.105, 0.048], [0.115, 0.088], [0.105, 0.090], [0.056, 0.014], [0.003, 0.014],
  ], 18);
  for (let b = 0; b < 2; b++) {
    const bw = new THREE.Mesh(counterBowlGeo, b === 0 ? blueChinaMat : porcelainWhiteMat);
    bw.position.set(-0.64, 1.055 + b * 0.052, 0.06);
    cupboardGroup.add(bw);
  }
  const counterTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.026, 0.34)), oakWarmMat);
  counterTray.position.set(0.54, 1.068, 0.08);
  cupboardGroup.add(counterTray);
  cupboardGroup.add(makeTeacupStack(0.42, 1.082, 0.08, false));
  cupboardGroup.add(makeTeacupStack(0.66, 1.082, 0.06, false));

  // 三层置物板（y = 1.62, 2.22, 2.80）：青花茶壶与叠杯 / 凹碟描金餐盘 / 收颈红酒瓶与黄铜高脚杯
  [1.62, 2.22, 2.80].forEach((sy, sIdx) => {
    const shelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cupW - 0.16, 0.055, 0.50)), oakWarmMat);
    shelf.position.set(0, sy, -0.09);
    shelf.receiveShadow = true;
    const shelfLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cupW - 0.14, 0.032, 0.032)), hutchTrimMat);
    shelfLip.position.set(0, sy - 0.01, 0.16);
    cupboardGroup.add(shelf, shelfLip);

    if (sIdx === 0) {
      // 第一层：两把真实壶嘴弯柄青花茶壶 + 叠放茶杯托盘组
      cupboardGroup.add(makeBlueWhiteTeapot(-0.56, sy + 0.028, -0.04, 0.28));
      cupboardGroup.add(makeBlueWhiteTeapot(0.54, sy + 0.028, -0.05, -0.35));
      cupboardGroup.add(makeTeacupStack(-0.10, sy + 0.028, 0.02, true));
      cupboardGroup.add(makeTeacupStack(0.14, sy + 0.028, -0.02, false));
      cupboardGroup.add(makeTeacupStack(-0.88, sy + 0.028, 0.01, true));
      cupboardGroup.add(makeTeacupStack(0.87, sy + 0.028, 0.01, true));
    } else if (sIdx === 1) {
      // 第二层：6 只 28cm 竖立凹碟象牙青花描金餐盘（严密卡靠木限位槽条，底缘贴板零悬浮！）+ 前排 2 摞甜点碟
      const plateRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cupW - 0.24, 0.024, 0.026)), hutchTrimMat);
      plateRail.position.set(0, sy + 0.039, -0.17);
      cupboardGroup.add(plateRail);
      for (let p = 0; p < 6; p++) {
        const px = -0.78 + p * 0.312;
        const dish = new THREE.Mesh(concavePlateGeo, plateChinaMat);
        dish.scale.setScalar(0.82);
        dish.rotation.x = Math.PI * 0.44;
        dish.position.set(px, sy + 0.168, -0.22);
        cupboardGroup.add(dish);
      }
      [-0.50, 0.50].forEach((sx) => {
        for (let st = 0; st < 3; st++) {
          const flatDish = new THREE.Mesh(concavePlateGeo, plateChinaMat);
          flatDish.scale.setScalar(0.70);
          flatDish.position.set(sx, sy + 0.028 + st * 0.024, 0.04);
          cupboardGroup.add(flatDish);
        }
      });
    } else {
      // 第三层：优雅错落的收颈红酒瓶（30.5cm 真实比例 + 酒标金封，与顶冠零穿模！）+ 中央双只黄铜高脚杯
      [-0.82, -0.62, -0.42, 0.48, 0.72].forEach((bx, bi) => {
        const bMat = bi % 2 === 0 ? wineGreenMat : wineRedMat;
        const bg = new THREE.Group();
        bg.position.set(bx, sy + 0.028, -0.06 + (bi % 2) * 0.05);
        bg.rotation.y = (bi - 2) * 0.18;
        const bottle = new THREE.Mesh(wineBottleGeo, bMat);
        const label = new THREE.Mesh(wineLabelArcGeo, wineLabelMat);
        label.position.y = 0.098;
        const foil = new THREE.Mesh(wineFoilGeo, foilGoldMat);
        foil.position.y = 0.282;
        const cork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.020, 8)), corkMat);
        cork.position.y = 0.312;
        bg.add(bottle, label, foil, cork);
        cupboardGroup.add(bg);
      });
      [-0.10, 0.14].forEach((gx) => {
        const goblet = new THREE.Mesh(gobletGeo, brassMat);
        goblet.position.set(gx, sy + 0.028, -0.02);
        cupboardGroup.add(goblet);
      });
    }
  });

  // 2.7 靠左后方厚壁凹陷石砌洗菜水槽（双石墩支腿 + 28cm 凹槽深 + 鹅颈双阀铜龙头 + 大水缸，x = -11.0, z = -4.95）
  const sinkGroup = new THREE.Group();
  sinkGroup.position.set(-11.0, 0, -4.95);
  root.add(sinkGroup);

  const wetStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('ashlar', 2.0, 1.5, 0.58),
    color: 0xb7b0a5,
    roughness: 0.38,
    metalness: 0.08,
  }));
  // 双雕花石墩支腿 + 深青石脚座 + 底部橡木格栅置物板
  [-0.88, 0.88].forEach((lx) => {
    const legPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.08, 0.94)), darkStoneMat);
    legPlinth.position.set(lx, 0.04, 0);
    const legPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.56, 0.84)), stonePorcelainMat);
    legPier.position.set(lx, 0.36, 0);
    legPier.castShadow = true;
    legPier.receiveShadow = true;
    const legCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.06, 0.90)), darkStoneMat);
    legCap.position.set(lx, 0.62, 0);
    sinkGroup.add(legPlinth, legPier, legCap);
  });
  // 下层木栅搁板 + 叠放蓝白亚麻厨巾
  for (let sl = 0; sl < 4; sl++) {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.036, 0.13)), oakWarmMat);
    slat.position.set(0, 0.24, -0.24 + sl * 0.16);
    sinkGroup.add(slat);
  }
  const underTowel = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.42, 0.09, 0.32)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: towelLinenTex, roughness: 0.9 }))
  );
  underTowel.position.set(-0.28, 0.305, 0.04);
  underTowel.rotation.y = 0.12;
  const washBucket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.14, 0.28, 14)), oakWarmMat);
  washBucket.position.set(0.32, 0.40, 0.02);
  const bucketHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.01, 6, 16)), forgedIronSlateMat);
  bucketHoop.rotation.x = Math.PI * 0.5;
  bucketHoop.position.set(0.32, 0.45, 0.02);
  sinkGroup.add(underTowel, washBucket, bucketHoop);

  // 厚壁凹陷石砌水槽盆体（底板 y=0.65..0.73 + 四周 14cm 厚实围壁 y=0.73..1.03 -> 真实 30cm 内凹槽深！）
  const basinFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.10, 1.00)), stonePorcelainMat);
  basinFloor.position.set(0, 0.68, 0);
  basinFloor.castShadow = true;
  basinFloor.receiveShadow = true;
  const basinInnerFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.02, 0.72)), wetStoneMat);
  basinInnerFloor.position.set(0, 0.735, 0);
  const drainGrate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.058, 0.014, 14)), brassMat);
  drainGrate.position.set(-0.22, 0.745, 0.02);

  const wallFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.30, 0.14)), stonePorcelainMat);
  wallFront.position.set(0, 0.88, 0.43);
  wallFront.castShadow = true;
  const wallBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.30, 0.14)), stonePorcelainMat);
  wallBack.position.set(0, 0.88, -0.43);
  const wallLeft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.30, 0.72)), stonePorcelainMat);
  wallLeft.position.set(-1.12, 0.88, 0);
  const wallRight = wallLeft.clone();
  wallRight.position.x = 1.12;
  // 盆沿倒角石唇 + 正面石雕凹槽饰线 + 后档水石背板
  const rimFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.042, 0.17)), darkStoneMat);
  rimFront.position.set(0, 1.03, 0.43);
  const rimBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.042, 0.17)), darkStoneMat);
  rimBack.position.set(0, 1.03, -0.43);
  const rimLeft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.17, 0.042, 0.74)), darkStoneMat);
  rimLeft.position.set(-1.12, 1.03, 0);
  const rimRight = rimLeft.clone();
  rimRight.position.x = 1.12;
  const frontApronTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.14, 0.025)), wetStoneMat);
  frontApronTrim.position.set(0, 0.87, 0.505);
  const backsplash = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.40, 0.30, 0.09)), stonePorcelainMat);
  backsplash.position.set(0, 1.19, -0.46);
  const backsplashCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.46, 0.045, 0.12)), darkStoneMat);
  backsplashCap.position.set(0, 1.35, -0.455);
  // 右侧可滑动橡木沥水木板
  const drainBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.036, 0.82)), oakWarmMat);
  drainBoard.position.set(0.74, 1.06, 0.0);
  sinkGroup.add(
    basinFloor, basinInnerFloor, drainGrate,
    wallFront, wallBack, wallLeft, wallRight,
    rimFront, rimBack, rimLeft, rimRight,
    frontApronTrim, backsplash, backsplashCap, drainBoard
  );

  // 凹槽内下沉 14cm 的清透蓄水面（y = 0.89，明显低于盆沿 y = 1.05！）
  const sinkWaterMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x5ab8e8,
    emissive: new THREE.Color(0x0c5c8a),
    emissiveIntensity: 0.14,
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  }));
  const sinkWater = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.08, 0.72)), sinkWaterMat);
  sinkWater.rotation.x = -Math.PI * 0.5;
  sinkWater.position.set(0, 0.89, 0.0);
  // 精雕黄铜鹅颈双阀水龙头
  const faucetPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.09, 0.04)), brassMat);
  faucetPlate.position.set(-0.18, 1.18, -0.405);
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, 1.18, -0.40),
    new THREE.Vector3(-0.18, 1.44, -0.34),
    new THREE.Vector3(-0.18, 1.54, -0.22),
    new THREE.Vector3(-0.18, 1.44, -0.10),
    new THREE.Vector3(-0.18, 1.32, -0.09),
  ]);
  const faucetSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(faucetCurve, 18, 0.024, 10, false)), brassMat);
  const faucetNozzle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, 0.045, 10)), brassMat);
  faucetNozzle.position.set(-0.18, 1.30, -0.09);
  [-0.33, -0.03].forEach((tx) => {
    const tapStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.020, 0.08, 8)), brassMat);
    tapStem.rotation.x = Math.PI * 0.5;
    tapStem.position.set(tx, 1.18, -0.36);
    const tapBarA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 6)), brassMat);
    tapBarA.rotation.z = Math.PI * 0.5;
    tapBarA.position.set(tx, 1.18, -0.32);
    const tapBarB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 6)), brassMat);
    tapBarB.position.set(tx, 1.18, -0.32);
    sinkGroup.add(tapStem, tapBarA, tapBarB);
  });
  sinkGroup.add(sinkWater, faucetPlate, faucetSpout, faucetNozzle);

  // 旁边硕大的手工陶纹釉面大水缸（带拉坯陶纹 + 釉面颈圈 + 双耳）
  const clayMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: terracottaPotTex,
    ...safeNormalFromTex(terracottaPotTex, 1.3, 1, 1, 0.56),
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const glazeCollarMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x264d8f,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 0.96,
    clearcoatRoughness: 0.08,
  }));
  const creamGlazeRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeee6d4,
    roughness: 0.16,
    clearcoat: 0.92,
  }));
  const vatPts = [
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.49, 0.46),
    new THREE.Vector2(0.46, 0.84),
    new THREE.Vector2(0.38, 1.01),
    new THREE.Vector2(0.43, 1.08),
    new THREE.Vector2(0.37, 1.09),
  ];
  const waterVat = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vatPts, 22)), clayMat);
  waterVat.position.set(-1.75, 0, 0.15);
  waterVat.castShadow = true;
  const vatNeckBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.40, 0.45, 0.18, 22, 1, true)), glazeCollarMat);
  vatNeckBand.position.set(-1.75, 0.94, 0.15);
  const vatLipTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.41, 0.022, 8, 22)), creamGlazeRingMat);
  vatLipTrim.rotation.x = Math.PI * 0.5;
  vatLipTrim.position.set(-1.75, 1.06, 0.15);
  const vatWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.36, 16)), sinkWaterMat);
  vatWater.rotation.x = -Math.PI * 0.5;
  vatWater.position.set(-1.75, 0.96, 0.15);
  sinkGroup.add(waterVat, vatNeckBand, vatLipTrim, vatWater);

  // 2.8 烤炉左侧劈柴堆与面粉麻袋 / 右后拉坯陶纹釉颈大陶罐（微交互 5：柴堆添薪实体！x = -8.2, z = -3.85）
  const firewoodGroup = new THREE.Group();
  firewoodGroup.position.set(-8.2, 0, -3.85);
  root.add(firewoodGroup);

  // 精致镂空雕花卷草锻铁柴火架（淘汰黑铁实心厚板，改四柱卷脚 + C 形拱顶 + 侧面 X 锻铁花格 + 黄铜铆钉，原木严限架内零穿铁架！）
  const rackPostGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.94, 0.036));
  const rackFootPadGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.042, 0.024, 10));
  const rackCrossGeo = tracker.geo(new THREE.BoxGeometry(0.022, 0.84, 0.024));
  const rackRivetGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 8));
  [-0.62, 0.62].forEach((sx) => {
    [-0.28, 0.28].forEach((sz) => {
      const post = new THREE.Mesh(rackPostGeo, forgedIronSlateMat);
      post.position.set(sx, 0.49, sz);
      post.castShadow = true;
      const foot = new THREE.Mesh(rackFootPadGeo, brassMat);
      foot.position.set(sx, 0.012, sz);
      // 底部锻铁外卷弧脚（贴地 y=0.016）
      const scrollFootCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.14, sz),
        new THREE.Vector3(sx, 0.05, sz + Math.sign(sz) * 0.055),
        new THREE.Vector3(sx, 0.016, sz + Math.sign(sz) * 0.095),
      ]);
      const scrollFoot = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollFootCurve, 8, 0.012, 6, false)), forgedIronSlateMat);
      firewoodGroup.add(post, foot, scrollFoot);
    });
    // 顶部优雅 C 形卷草拱梁 + 中央黄铜饰珠
    const topArch = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.96, -0.28),
      new THREE.Vector3(sx, 1.05, -0.15),
      new THREE.Vector3(sx, 1.08, 0.0),
      new THREE.Vector3(sx, 1.05, 0.15),
      new THREE.Vector3(sx, 0.96, 0.28),
    ]);
    const archMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(topArch, 16, 0.016, 7, false)), forgedIronSlateMat);
    const archFinial = new THREE.Mesh(rackRivetGeo, brassMat);
    archFinial.position.set(sx, 1.095, 0);
    // 侧面镂空 X 交叉锻铁撑条 + 黄铜中心铆钉（清透露出原木柴段）
    [-1, 1].forEach((diag) => {
      const brace = new THREE.Mesh(rackCrossGeo, forgedIronSlateMat);
      brace.position.set(sx, 0.54, 0);
      brace.rotation.x = diag * 0.58;
      firewoodGroup.add(brace);
    });
    const midRivet = new THREE.Mesh(rackRivetGeo, brassMat);
    midRivet.position.set(sx + Math.sign(sx) * 0.014, 0.54, 0);
    const sideTopTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.030, 0.026, 0.56)), forgedIronSlateMat);
    sideTopTie.position.set(sx, 0.94, 0);
    firewoodGroup.add(archMesh, archFinial, midRivet, sideTopTie);
  });
  // 底部纵横锻铁承柴格栅（顶面 y = 0.145，离地 11cm 通风防潮）
  [-0.26, 0.26].forEach((rz) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.032, 0.032)), forgedIronSlateMat);
    rail.position.set(0, 0.129, rz);
    firewoodGroup.add(rail);
  });
  [-0.46, -0.16, 0.16, 0.46].forEach((rx) => {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.034, 0.022, 0.56)), forgedIronSlateMat);
    slat.position.set(rx, 0.134, 0);
    firewoodGroup.add(slat);
  });

  // 天然多色原木与年轮断面（严格钳制于架内净宽 ±0.565m 与底栏顶面 y >= 0.145，零柴火穿铁架！）
  populateNaturalFirewood(firewoodGroup, [
    { count: 5, yBase: 0.24, spreadX: 0.88 },
    { count: 5, yBase: 0.40, spreadX: 0.84 },
    { count: 4, yBase: 0.56, spreadX: 0.72 },
    { count: 4, yBase: 0.72, spreadX: 0.58 },
  ], 0.0, 50821, { maxHalfX: 0.565, minY: 0.148, maxZSpan: 0.64 });

  // 粗麻褶皱收腰 + 麦穗印纹面粉亚麻袋组（彻底告别光滑椭圆蛋壳！）
  const burlapSackTex = makeCanvasTex(256, 256, (c, w, h) => {
    const rng = createSeededRng(50917);
    c.fillStyle = '#c5ad86';
    c.fillRect(0, 0, w, h);
    // 粗麻布经纬编织肌理
    for (let y = 0; y < h; y += 4) {
      c.fillStyle = y % 8 === 0 ? 'rgba(84,62,36,0.16)' : 'rgba(245,232,202,0.12)';
      c.fillRect(0, y, w, 1.8);
    }
    for (let x = 0; x < w; x += 4) {
      c.fillStyle = rng() > 0.5 ? 'rgba(78,56,32,0.14)' : 'rgba(240,224,192,0.10)';
      c.fillRect(x, 0, 1.6, h);
    }
    // 袋口白面粉轻扑渐变
    const dustG = c.createLinearGradient(0, 0, 0, 74);
    dustG.addColorStop(0, 'rgba(252,248,238,0.68)');
    dustG.addColorStop(1, 'rgba(252,248,238,0.0)');
    c.fillStyle = dustG;
    c.fillRect(0, 0, w, 74);

    // 袋腹正反两处复古靛蓝/深褐公爵府麦穗面粉印纹
    [w * 0.25, w * 0.75].forEach((cx) => {
      const cy = h * 0.58;
      c.strokeStyle = 'rgba(42, 62, 102, 0.58)';
      c.lineWidth = 2.5;
      c.strokeRect(cx - 42, cy - 36, 84, 72);
      c.lineWidth = 1.2;
      c.strokeRect(cx - 37, cy - 31, 74, 62);
      // 交叉双麦穗图标
      [-1, 1].forEach((side) => {
        c.save();
        c.translate(cx, cy + 10);
        c.rotate(side * 0.34);
        c.strokeStyle = 'rgba(64, 48, 28, 0.72)';
        c.lineWidth = 2.0;
        c.beginPath();
        c.moveTo(0, 14);
        c.lineTo(0, -24);
        c.stroke();
        c.fillStyle = 'rgba(78, 56, 30, 0.72)';
        for (let g = 0; g < 5; g++) {
          const gy = -4 - g * 4.6;
          c.beginPath();
          c.ellipse(-4.5, gy, 2.2, 4.4, -0.5, 0, Math.PI * 2);
          c.ellipse(4.5, gy, 2.2, 4.4, 0.5, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      });
      if (typeof H?.drawFantasyScript === 'function') {
        H.drawFantasyScript(c, cx, cy + 27, 66, {
          size: 9,
          color: 'rgba(42, 62, 102, 0.78)',
          accentColor: 'rgba(42, 62, 102, 0.78)',
          align: 'center',
          seed: 709,
          withFlourish: true,
        });
      }
    });
  }, { repeat: false, srgb: true });

  const burlapMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: burlapSackTex,
    ...safeNormalFromTex(burlapSackTex, 1.5, 1, 1, 0.65),
    roughness: 0.94,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const flourFillMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.96 }));
  const hempCordMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9b794e, roughness: 0.92 }));

  // 程序化重力沉坠 + 束腰捏褶面粉麻袋几何体（24 环 × 16 阶纵截面 + 多谐波褶皱法线重算）
  const sculptedSackGeo = (() => {
    const profile = [
      [0.003, 0.0],
      [0.34, 0.0],
      [0.42, 0.09],
      [0.445, 0.24],
      [0.42, 0.42],
      [0.355, 0.58],
      [0.245, 0.70],
      [0.195, 0.76], // 麻绳紧束收腰
      [0.228, 0.82],
      [0.285, 0.91], // 敞开褶皱袋口
      [0.268, 0.93],
      [0.215, 0.84],
    ];
    const g = makeSafeLathe(profile, 24);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      let z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r > 0.02) {
        const ang = Math.atan2(z, x);
        // 袋腹微扁与自然沉坠不对称感
        const slump = 1.0 + 0.06 * Math.sin(ang * 2 + 0.5) * Math.max(0, 1 - y * 1.15);
        // 束腰与袋口强烈捏合纵褶
        const neckWeight = Math.exp(-Math.pow((y - 0.80) / 0.16, 2));
        const pleats = 1.0 + (0.085 * Math.sin(ang * 7 + y * 5.0) + 0.045 * Math.cos(ang * 11 - y * 3.0)) * (0.28 + neckWeight);
        // 底部承重水平软皱折
        const bellyFold = 1.0 + 0.028 * Math.sin(y * 22.0 + ang * 2.0) * Math.max(0, 0.55 - y);
        const factor = slump * pleats * bellyFold;
        x *= factor;
        z *= factor * 0.91;
        // 轻微自然歪斜
        x += Math.sin(y * 2.4) * 0.022;
        pos.setXYZ(i, x, y, z);
      }
    }
    g.computeVertexNormals();
    return g;
  })();
  const flourDomeGeo = makeSafeLathe([
    [0.003, 0.11],
    [0.08, 0.10],
    [0.16, 0.068],
    [0.225, 0.015],
    [0.235, 0.0],
  ], 18);
  const ropeTailGeoA = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.19, 0.76, 0.06),
    new THREE.Vector3(0.24, 0.67, 0.11),
    new THREE.Vector3(0.25, 0.56, 0.13),
  ]), 8, 0.011, 6, false));
  const ropeTailGeoB = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 0.76, 0.08),
    new THREE.Vector3(0.21, 0.65, 0.15),
    new THREE.Vector3(0.20, 0.55, 0.18),
  ]), 8, 0.011, 6, false));

  function addFlourSack(sx, sz, sc = 1.0, rotY = 0.25, withScoop = false) {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    sg.rotation.y = rotY;
    sg.scale.setScalar(sc);
    const body = new THREE.Mesh(sculptedSackGeo, burlapMat);
    body.castShadow = true;
    body.receiveShadow = true;
    // 双圈绞麻绳束腰 + 垂落绳结尾
    const cord1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.205, 0.015, 7, 20)), hempCordMat);
    cord1.rotation.x = Math.PI * 0.5;
    cord1.scale.set(1.0, 0.92, 1.0);
    cord1.position.y = 0.755;
    const cord2 = cord1.clone();
    cord2.position.y = 0.78;
    const knot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 7, 7)), hempCordMat);
    knot.position.set(0.195, 0.765, 0.07);
    const tailA = new THREE.Mesh(ropeTailGeoA, hempCordMat);
    const tailB = new THREE.Mesh(ropeTailGeoB, hempCordMat);
    // 袋口隆起松软白面粉丘
    const topFlour = new THREE.Mesh(flourDomeGeo, flourFillMat);
    topFlour.position.y = 0.835;
    sg.add(body, cord1, cord2, knot, tailA, tailB, topFlour);
    if (withScoop) {
      const scoopHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.22, 7)), oakWarmMat);
      scoopHandle.position.set(0.08, 0.98, 0.02);
      scoopHandle.rotation.z = -0.52;
      sg.add(scoopHandle);
    }
    root.add(sg);
  }
  addFlourSack(-9.35, -3.55, 1.0, 0.35, true);
  addFlourSack(-9.95, -3.05, 0.82, -0.55, false);

  // 右后方两只大陶罐（增拉坯陶纹 + 蓝白釉面颈圈 + 双陶耳，并与铁艺铜锅架后腿拉开间距 >= 0.9m！）
  const amphoraGeo = makeSafeLathe([
    [0.003, 0.0], [0.22, 0.0], [0.36, 0.24], [0.42, 0.50], [0.37, 0.74],
    [0.24, 0.88], [0.21, 0.98], [0.27, 1.06], [0.23, 1.08], [0.19, 0.98],
  ], 22);
  function addTerracottaAmphora(ax, az, sc = 1.0, rotY = 0) {
    const ag = new THREE.Group();
    ag.position.set(ax, 0, az);
    ag.rotation.y = rotY;
    ag.scale.setScalar(sc);
    const body = new THREE.Mesh(amphoraGeo, clayMat);
    body.castShadow = true;
    // 釉面颈圈 + 奶白釉唇沿
    const glazeCollar = new THREE.Mesh(
      makeSafeLathe([
        [0.355, 0.75], [0.245, 0.88], [0.215, 0.98], [0.274, 1.06], [0.234, 1.08],
      ], 22),
      glazeCollarMat
    );
    const rimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.252, 0.022, 8, 20)), creamGlazeRingMat);
    rimRing.rotation.x = Math.PI * 0.5;
    rimRing.position.y = 1.06;
    const bellyBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.415, 0.015, 6, 22)), creamGlazeRingMat);
    bellyBand.rotation.x = Math.PI * 0.5;
    bellyBand.position.y = 0.54;
    // 双侧拱形陶提耳
    [-1, 1].forEach((side) => {
      const earCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.23, 0.94, 0),
        new THREE.Vector3(side * 0.37, 0.88, 0),
        new THREE.Vector3(side * 0.39, 0.68, 0),
      ]);
      const ear = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earCurve, 12, 0.026, 7, false)), clayMat);
      ag.add(ear);
    });
    ag.add(body, glazeCollar, rimRing, bellyBand);
    root.add(ag);
  }
  addTerracottaAmphora(12.55, -4.65, 1.00, 0.32);
  // 迁至 (-1.55, -4.85, scale 0.72)：彻底脱离烤炉青石台面 (-2.21) 36cm、后墙石壁柱 (-5.45) 30cm 及长案台 (-1.00/-3.64) 零穿模！
  addTerracottaAmphora(-1.55, -4.85, 0.72, -0.42);

  // 2.10 两盏暖光铁艺吊灯（移至 -2.75 / 4.45 @ y=6.12, z=-1.40，与铜锅架左右铁链 -1.15/2.85、蓝盾徽 -4.5 及右拱窗 8.2 100% 错开！）
  const chandeliers = [];
  [-2.75, 4.45].forEach((cx) => {
    const ch = H.createChandelier(tracker, { radius: 0.80, candles: 8, withLight: true });
    ch.group.position.set(cx, 6.12, -1.40);
    root.add(ch.group);
    chandeliers.push(ch);
  });

  // 锻铁 S 形卷草托臂 + 黄铜烛盘 + 磨砂暖光玻璃灯罩壁灯（x = 11.2 回调至 y = 3.12 与其余壁灯严格齐平）
  const wallCandles = [];
  const sconceSpecs = [
    { x: -14.2, y: 3.12 },
    { x: -8.2, y: 3.12 },
    { x: 5.2, y: 3.12 },
    { x: 11.2, y: 3.12 },
  ];
  const flameBasicMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf78 }));
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 }));
  const frostedShadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfff5dc,
    emissive: new THREE.Color(0xffb554),
    emissiveIntensity: 0.55,
    roughness: 0.34,
    metalness: 0.02,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  }));

  // 拱形雕花锻铁壁灯背板与郁金香磨砂玻璃罩几何体
  const sconceBackShape = new THREE.Shape();
  sconceBackShape.moveTo(-0.085, -0.22);
  sconceBackShape.quadraticCurveTo(0, -0.27, 0.085, -0.22);
  sconceBackShape.lineTo(0.085, 0.16);
  sconceBackShape.quadraticCurveTo(0.085, 0.25, 0, 0.28);
  sconceBackShape.quadraticCurveTo(-0.085, 0.25, -0.085, 0.16);
  sconceBackShape.closePath();
  const sconceBackGeo = tracker.geo(new THREE.ExtrudeGeometry(sconceBackShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  }));
  const bobecheGeo = makeSafeLathe([
    [0.003, 0.0], [0.026, 0.0], [0.056, 0.016], [0.088, 0.032], [0.095, 0.044], [0.082, 0.044], [0.05, 0.022],
  ], 16);
  const tulipShadeGeo = makeSafeLathe([
    [0.048, 0.0], [0.082, 0.06], [0.096, 0.14], [0.084, 0.23], [0.104, 0.29], [0.096, 0.292],
  ], 18);
  const sconceFlameGeo = makeSafeLathe([
    [0.002, 0.0], [0.015, 0.010], [0.022, 0.028], [0.017, 0.056], [0.008, 0.080], [0.002, 0.094],
  ], 12);
  const sconceWickGeo = tracker.geo(new THREE.CylinderGeometry(0.0022, 0.0024, 0.014, 5));

  sconceSpecs.forEach((sp, i) => {
    const sc = new THREE.Group();
    sc.position.set(sp.x, sp.y, -5.44);
    const plate = new THREE.Mesh(sconceBackGeo, forgedIronSlateMat);
    const centerBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), brassMat);
    centerBoss.position.set(0, 0.02, 0.04);
    sc.add(plate, centerBoss);

    [-1, 1].forEach((side) => {
      // 锻铁 S 形卷草弯臂（CatmullRomCurve3 + TubeGeometry）
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.06, 0.035),
        new THREE.Vector3(side * 0.08, -0.14, 0.14),
        new THREE.Vector3(side * 0.18, -0.08, 0.24),
        new THREE.Vector3(side * 0.21, -0.01, 0.25),
      ]);
      const armTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.013, 7, false)), forgedIronSlateMat);
      // 托臂下方 S 卷草装饰耳
      const scrollCurl = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.008, 6, 12, Math.PI * 1.45)), forgedIronSlateMat);
      scrollCurl.position.set(side * 0.11, -0.15, 0.17);
      scrollCurl.rotation.y = side * 0.4;
      // 车削黄铜花边烛盘（Bobeche）
      const pan = new THREE.Mesh(bobecheGeo, brassMat);
      pan.position.set(side * 0.21, -0.015, 0.25);
      // 蜂蜡烛体 + 烛芯 + Lathe 柔润水滴火苗 + 磨砂暖光郁金香玻璃灯罩
      const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.026, 0.16, 10)), waxMat);
      wax.position.set(side * 0.21, 0.09, 0.25);
      const wick = new THREE.Mesh(sconceWickGeo, forgedIronSlateMat);
      wick.position.set(side * 0.21, 0.174, 0.25);
      const fl = new THREE.Mesh(sconceFlameGeo, flameBasicMat);
      fl.position.set(side * 0.21, 0.172, 0.25);
      const shade = new THREE.Mesh(tulipShadeGeo, frostedShadeMat);
      shade.position.set(side * 0.21, 0.015, 0.25);
      sc.add(armTube, scrollCurl, pan, wax, wick, fl, shade);
      wallCandles.push({ fl, phase: i * 1.7 + side * 0.85 });
    });

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: softDiscTex,
      color: 0xffcb72,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.20, 0.28);
    halo.scale.set(1.35, 1.35, 1);
    sc.add(halo);
    root.add(sc);
  });

  // 2.11 备餐长案与铜锅区上方暖金补光点光源
  const tableWarmLight = new THREE.PointLight(0xffd794, 2.2, 14, 1.6);
  tableWarmLight.position.set(1.8, 3.6, -1.6);
  root.add(tableWarmLight);

  // 2.12 前景左右精车鼓腹橡木酒桶与面粉袋（z = 3.8..5.0，营造电影级 HD-2D 前景景深，绝不遮挡玩家！）
  const barrelMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 2.2, 1.4, 0.62),
    map: oakWoodTex,
    color: 0xa8764a,
    roughness: 0.68,
    metalness: 0.04,
  }));
  const barrelBodyGeo = makeSafeLathe([
    [0.003, 0.024],
    [0.305, 0.024],
    [0.312, 0.0],
    [0.335, 0.0],
    [0.365, 0.14],
    [0.392, 0.34],
    [0.396, 0.44],
    [0.392, 0.54],
    [0.365, 0.74],
    [0.335, 0.88],
    [0.312, 0.88],
    [0.305, 0.848],
    [0.003, 0.848],
  ], 22);
  const barrelHoopSpecs = [
    { y: 0.085, r: 0.354 },
    { y: 0.265, r: 0.386 },
    { y: 0.615, r: 0.386 },
    { y: 0.795, r: 0.354 },
  ];
  const barrelRivetGeo = tracker.geo(new THREE.SphereGeometry(0.010, 6, 6));
  function addOakBarrel(bx, bz, scale = 1.0) {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.scale.setScalar(scale);
    const body = new THREE.Mesh(barrelBodyGeo, barrelMat);
    body.castShadow = true;
    body.receiveShadow = true;
    bg.add(body);
    barrelHoopSpecs.forEach((hs) => {
      const hoop = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(hs.r, hs.r, 0.036, 22, 1, true)),
        forgedIronSlateMat
      );
      hoop.position.y = hs.y;
      bg.add(hoop);
      for (let rv = 0; rv < 6; rv++) {
        const a = (rv / 6) * Math.PI * 2;
        const stud = new THREE.Mesh(barrelRivetGeo, brassMat);
        stud.position.set(Math.cos(a) * (hs.r + 0.004), hs.y, Math.sin(a) * (hs.r + 0.004));
        bg.add(stud);
      }
    });
    // 桶顶凹盖橡木横条与木质酒塞
    const bung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.028, 0.024, 10)), corkMat);
    bung.position.set(0.09, 0.858, 0.04);
    bg.add(bung);
    root.add(bg);
  }
  addOakBarrel(-12.6, 4.15, 0.95);
  addOakBarrel(-11.4, 4.6, 0.76);
  addOakBarrel(12.2, 4.25, 0.92);
  addFlourSack(11.1, 4.55, 0.78);

  // =========================================================================
  // 阶段三 · 6 套专属动态 3D 粒子系统（火星、焦糖香气、五彩香料火花、热气、寒雾、晨光微尘）
  // =========================================================================

  // 粒子辅助构造器
  function createParticlePool(count, { size = 0.25, opacity = 0.85, color = 0xffffff, vertexColors = false, blending = THREE.AdditiveBlending } = {}) {
    const positions = new Float32Array(count * 3);
    const colors = vertexColors ? new Float32Array(count * 3) : null;
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    if (colors) geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = tracker.mat(new THREE.PointsMaterial({
      size,
      map: softDiscTex,
      color,
      vertexColors,
      transparent: true,
      opacity,
      depthWrite: false,
      blending,
    }));
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    root.add(points);
    return { geo, mat, points, positions, colors };
  }

  // 3.1 烤炉火星上升粒子（64 颗）
  const emberCount = 64;
  const emberPool = createParticlePool(emberCount, { size: 0.22, opacity: 0.92, color: 0xff9b38 });
  const emberState = Array.from({ length: emberCount }, () => ({
    x: -4.5 + (Math.random() - 0.5) * 1.1,
    y: 1.45 + Math.random() * 4.4,
    z: -4.4 + (Math.random() - 0.5) * 0.8,
    vy: 0.7 + Math.random() * 1.2,
    phase: Math.random() * Math.PI * 2,
  }));

  // 3.2 焦糖香气金色涡旋粒子（96 颗，开门出炉时猛烈螺旋上升！）
  const aromaCount = 96;
  const aromaPool = createParticlePool(aromaCount, { size: 0.36, opacity: 0.0, color: 0xffd670 });
  const aromaState = Array.from({ length: aromaCount }, (_, i) => ({
    angle: (i / aromaCount) * Math.PI * 6,
    radius: 0.2 + Math.random() * 0.85,
    y: 1.55 + Math.random() * 4.2,
    speed: 0.55 + Math.random() * 0.75,
    spin: 1.2 + Math.random() * 1.4,
  }));

  // 3.3 五彩异国香料火花粒子喷泉（110 颗，围绕校准后的魔导秤 x=3.72, y=1.38, z=-2.82 爆发！）
  const spiceSparkCount = 110;
  const spiceSparkPool = createParticlePool(spiceSparkCount, {
    size: 0.26,
    opacity: 0.95,
    color: 0xffffff,
    vertexColors: true,
  });
  const spicePalette = [
    new THREE.Color(0xf43f5e), // 玫瑰红
    new THREE.Color(0xfbbf24), // 藏红花金
    new THREE.Color(0x34d399), // 北境薄荷翠
    new THREE.Color(0xc084fc), // 巴依星茴紫
    new THREE.Color(0x38bdf8), // 冰晶霜蓝
  ];
  const spiceSparkState = Array.from({ length: spiceSparkCount }, (_, i) => {
    const col = spicePalette[i % spicePalette.length];
    spiceSparkPool.colors[i * 3] = col.r;
    spiceSparkPool.colors[i * 3 + 1] = col.g;
    spiceSparkPool.colors[i * 3 + 2] = col.b;
    return {
      x: 3.72, y: -10, z: -2.82,
      vx: 0, vy: 0, vz: 0,
      life: 0, maxLife: 1,
    };
  });
  spiceSparkPool.geo.attributes.color.needsUpdate = true;

  function triggerSpiceFountain(themeHex) {
    const accent = new THREE.Color(themeHex);
    for (let i = 0; i < spiceSparkCount; i++) {
      const st = spiceSparkState[i];
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.55 + Math.random() * 1.8;
      st.x = 3.72 + (Math.random() - 0.5) * 0.62;
      st.y = 1.38 + Math.random() * 0.26;
      st.z = -2.82 + (Math.random() - 0.5) * 0.36;
      st.vx = Math.cos(ang) * spd;
      st.vy = 1.8 + Math.random() * 2.4;
      st.vz = Math.sin(ang) * spd * 0.72;
      st.maxLife = 1.4 + Math.random() * 1.4;
      st.life = st.maxLife;
      // 混合五彩基底与当次秘方主色
      const baseCol = i % 3 === 0 ? accent : spicePalette[i % spicePalette.length];
      spiceSparkPool.colors[i * 3] = baseCol.r;
      spiceSparkPool.colors[i * 3 + 1] = baseCol.g;
      spiceSparkPool.colors[i * 3 + 2] = baseCol.b;
    }
    spiceSparkPool.geo.attributes.color.needsUpdate = true;
  }

  // 3.4 苹果派热气与烟囱炊烟（48 颗纤细温柔白金蒸汽，同步校准后的 0.86m 案台与 35cm 苹果派高度）
  const steamCount = 48;
  const steamPool = createParticlePool(steamCount, {
    size: 0.26,
    opacity: 0.26,
    color: 0xfff5e0,
    blending: THREE.NormalBlending,
  });
  const steamState = Array.from({ length: steamCount }, (_, i) => {
    const isPie = i < 28;
    return {
      isPie,
      x: isPie ? 1.35 + (Math.random() - 0.5) * 0.26 : -4.5 + (Math.random() - 0.5) * 0.55,
      y: isPie ? 0.94 + Math.random() * 0.96 : 5.6 + Math.random() * 2.0,
      z: isPie ? -2.72 + (Math.random() - 0.5) * 0.26 : -4.6 + (Math.random() - 0.5) * 0.4,
      vy: isPie ? 0.26 + Math.random() * 0.20 : 0.45 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
    };
  });

  // 3.5 地窖冰蓝冷雾粒子（52 颗，在右侧 x ≈ 14.5 拱门低空流动，冷暖对照！）
  const chillMistCount = 52;
  const chillMistPool = createParticlePool(chillMistCount, {
    size: 0.92,
    opacity: 0.42,
    color: 0x7dd3fc,
    blending: THREE.AdditiveBlending,
  });
  const chillMistState = Array.from({ length: chillMistCount }, () => ({
    x: 13.3 + Math.random() * 2.2,
    y: 0.18 + Math.random() * 2.0,
    z: -0.9 + Math.random() * 2.6,
    vx: -0.35 - Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2,
  }));

  // 3.6 纤细晨光悬浮微尘（缩减粒子尺寸并避开菜单黑板视域，彻底告别大白头皮屑！）
  const dustCount = 46;
  const dustPool = createParticlePool(dustCount, { size: 0.072, opacity: 0.25, color: 0xffeec2 });
  const dustState = Array.from({ length: dustCount }, () => {
    let dx = -13.0 + Math.random() * 25.0;
    let dy = 0.8 + Math.random() * 5.2;
    let dz = -4.2 + Math.random() * 6.8;
    // 避让菜单黑板前方视区 x ∈ [0.6, 4.6], y ∈ [1.4, 3.8], z < -1.5
    if (dx > 0.6 && dx < 4.6 && dy > 1.4 && dy < 3.8 && dz < -1.5) {
      dx = dx < 2.6 ? -3.2 - Math.random() * 4.5 : 5.8 + Math.random() * 4.5;
    }
    return {
      x: dx,
      y: dy,
      z: dz,
      phase: Math.random() * Math.PI * 2,
      speed: 0.28 + Math.random() * 0.42,
    };
  });

  // 3.7 主角希尔维亚双靴脚底贴地柔和椭圆接触阴影（Ground Contact Shadow，彻底告别悬浮贴纸感！）
  const playerShadowGroup = new THREE.Group();
  playerShadowGroup.name = 'kitchen_player_ground_contact_shadow';
  const playerShadowOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x1a0f08,
    alphaMap: contactOvalTex,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const playerShadowCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x100804,
    alphaMap: contactOvalTex,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }));
  const playerShadowOuter = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.28, 0.62)), playerShadowOuterMat);
  playerShadowOuter.rotation.x = -Math.PI * 0.5;
  playerShadowOuter.position.y = 0.022;
  playerShadowOuter.renderOrder = 2;
  const playerShadowCore = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.74, 0.34)), playerShadowCoreMat);
  playerShadowCore.rotation.x = -Math.PI * 0.5;
  playerShadowCore.position.y = 0.024;
  playerShadowCore.renderOrder = 3;
  playerShadowGroup.add(playerShadowOuter, playerShadowCore);
  playerShadowGroup.position.set(spawns.default[0], 0, spawns.default[1] - 0.02);
  root.add(playerShadowGroup);

  // =========================================================================
  // 阶段四 · 5 个高表现力微交互 + 2 项独家机关奇观状态机
  // =========================================================================
  const interactMarkers = [];
  function registerInteractMarker(x, z, color) {
    // 弱化地面交互圈尺寸与不透明度，保持贵族石砖与织毯地面洁净清雅
    const mk = H.createFloorMarker(tracker, { color, radius: 0.44, isPortal: false, opacity: 0.11 });
    mk.group.position.set(x, 0, z);
    root.add(mk.group);
    interactMarkers.push(mk);
  }

  // 交互状态变量
  let ovenOpen = false;
  let ovenDoorAngle = 0; // 当前角度（0 .. 1.95 rad）
  let ovenTrayZ = 0.12;  // 托盘 Z 位置（0.12 炉内 .. 1.38 出炉）
  let ovenHeatBoost = 0; // 额外火力跃升
  let aromaBurst = 0;    // 焦糖香气爆发强度
  let ovenBakeCount = 0;

  let scaleAngle = 0;
  let scaleVel = 0;
  let scaleRecipeIdx = -1;
  let scaleCoreGlow = 0;
  const SPICE_RECIPES = [
    {
      name: '巴依星茴蜜',
      color: 0xc084fc,
      line: '魔导天平精准停在黄金刻度！紫色星辉与甜辛香气同时迸发——原来学院食堂最神秘的「巴依星茴蜜」配方，公爵府厨房早就藏着一罐。',
    },
    {
      name: '北境薄荷霜糖',
      color: 0x38bdf8,
      line: '冰蓝色结晶火花如细雪飞舞，薄荷清冽直冲鼻尖！希尔维亚眼睛一亮：「这股凉意，和我的冰系魔力简直绝配……」',
    },
    {
      name: '维斯特利亚红茶香料',
      color: 0xfbbf24,
      line: '藏红花与佛手柑的暖金光尘在铜盘上旋舞，满室顿时弥漫起三姐妹午后茶会最熟悉的典雅香气。',
    },
    {
      name: '龙息肉桂粉',
      color: 0xf43f5e,
      line: '赤红暖光火花啪地炸开！辛甜醇厚的肉桂热气扑面而来，撒在热可可或苹果派上准能暖透一整个寒冬。',
    },
  ];

  // 红铜锅阵打击乐节拍队列（纯时间驱动，无 setTimeout 泄漏）
  const potStrikeQueue = [];
  let potSongIdx = 0;

  // 冰糖苹果派偷尝状态
  let pieBitten = false;
  let pieTasteCount = 0;
  let pieSparkBoost = 0;

  // 添薪状态
  let firewoodStokeCount = 0;
  let firewoodShake = 0;

  // 注册 5 个地面微交互光环
  registerInteractMarker(-4.5, -1.6, 0xff9f43); // 焦糖布丁烘焙炉机关
  registerInteractMarker(3.8, -1.4, 0xc084fc);  // 香料调配魔导秤
  registerInteractMarker(-0.2, -1.5, 0xe89b5a); // 红铜锅阵打击乐
  registerInteractMarker(1.4, -1.4, 0xfcd34d);  // 偷尝冰糖苹果派
  registerInteractMarker(-8.2, -1.4, 0xf97316); // 柴堆添薪与暖炉祈暖

  const interactables = [
    // 创意亮点①：焦糖布丁烘焙炉机关
    {
      id: 'caramel_oven',
      label: '焦糖布丁烘焙炉机关',
      prompt: '按 [E] 拉开铸铁烤炉门 · 出炉焦糖布丁',
      x: -4.5,
      z: -1.6,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        ovenOpen = !ovenOpen;
        if (ovenOpen) {
          ovenBakeCount++;
          ovenHeatBoost = 1.65;
          aromaBurst = 1.45;
          playSfx('fire');
          playSfx('chime');
          triggerAtmospherePulse({ color: 0xffa94d, intensity: 6.5, x: -4.5, y: 2.2, z: -2.0 });
          const lines = [
            '「咔哒——」铸铁炉门豁然洞开，炙热炉火映亮烤盘！三盅琥珀镜面焦糖布丁滑出炉膛，浓郁的焦糖奶香瞬间席卷了整间厨房！',
            '金黄脆壳在暖光下泛着诱人微光，希尔维亚悄悄咽了口唾沫：「就趁热试一口温度……这也是为了确保姐妹们的下午茶万无一失嘛。」',
            '又一炉完美火候的焦糖布丁出炉！甜暖的焦糖香气如金色丝带般盘旋升空，连冷冽的晨风都被烘得软绵绵的。',
          ];
          notify(lines[(ovenBakeCount - 1) % lines.length], 4600);
          this.prompt = '按 [E] 合上烤炉门 · 闷烤焦糖脆皮';
        } else {
          ovenHeatBoost = 0.65;
          playSfx('door');
          playSfx('fire');
          triggerAtmospherePulse({ color: 0xff7b29, intensity: 3.4, x: -4.5, y: 2.0, z: -2.6 });
          notify('「哐当」一声合拢厚重的铸铁炉门，炭火透过铁栅格低低跃动，静静把下一批布丁闷出酥脆的琥珀糖衣。', 3800);
          this.prompt = '按 [E] 拉开铸铁烤炉门 · 出炉焦糖布丁';
        }
      },
    },

    // 创意亮点②：香料调配魔导秤
    {
      id: 'spice_scale',
      label: '香料调配魔导秤',
      prompt: '按 [E] 拨动黄铜魔导秤 · 调配异国香料',
      x: 3.8,
      z: -1.4,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        scaleRecipeIdx = (scaleRecipeIdx + 1) % SPICE_RECIPES.length;
        const recipe = SPICE_RECIPES[scaleRecipeIdx];
        scaleVel = (scaleRecipeIdx % 2 === 0 ? 1 : -1) * 3.8;
        scaleCoreGlow = 1.8;
        scaleCoreMat.color.setHex(recipe.color);
        scaleCoreMat.emissive.setHex(recipe.color);
        spiceMoundMat.color.setHex(recipe.color);
        spiceMoundMat.emissive.setHex(recipe.color);
        triggerSpiceFountain(recipe.color);
        playSfx('magic');
        triggerAtmospherePulse({ color: recipe.color, intensity: 5.8, x: 4.0, y: 2.2, z: -2.2 });
        notify(`✦ 魔导秘方调配成功【${recipe.name}】——${recipe.line}`, 4800);
      },
    },

    // 微交互 3：红铜锅阵打击乐
    {
      id: 'copper_pots',
      label: '红铜锅阵打击乐',
      prompt: '按 [E] 敲响悬垂红铜锅阵 · 演奏厨房协奏曲',
      x: -0.2,
      z: -1.5,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        potSongIdx++;
        const mode = potSongIdx % 3;
        potStrikeQueue.length = 0;
        const order = mode === 1
          ? [0, 1, 2, 3, 4, 5, 6]
          : mode === 2
            ? [6, 5, 4, 3, 2, 1, 0]
            : [0, 2, 4, 6, 5, 3, 1];
        order.forEach((potIdx, step) => {
          potStrikeQueue.push({
            delay: step * 0.125,
            potIdx,
            sfx: step % 2 === 0 ? 'bell' : 'chime',
            playSfx,
          });
        });
        triggerAtmospherePulse({ color: 0xffd27d, intensity: 4.5, x: 0.85, y: 4.0, z: -2.2 });
        const lines = [
          '叮——咚——锵！希尔维亚用木勺轻快地从大铜锅一路敲到小奶勺，七声由厚重到清亮的金属泛音在拱顶下欢快回荡！',
          '反向敲响铜锅协奏曲！一圈圈金色余音荡开，挂在横梁上的干薰衣草都跟着节拍轻轻晃动起来。',
          '跳音节奏敲击铜锅阵！清脆欢快的旋律让整间公爵府大厨房仿佛变成了精灵的甜点音乐厅。',
        ];
        notify(lines[(potSongIdx - 1) % lines.length], 4200);
      },
    },

    // 微交互 4：偷尝冰糖苹果派
    {
      id: 'apple_pie',
      label: '冰糖苹果派',
      prompt: '按 [E] 偷尝刚出炉的冰糖苹果派',
      x: 1.4,
      z: -1.4,
      radius: 2.05,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        pieBitten = !pieBitten;
        pieTasteCount++;
        pieSparkBoost = 1.4;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0xfde047, intensity: 4.2, x: 1.4, y: 1.6, z: -2.4 });
        if (pieBitten) {
          const lines = [
            '趁厨娘去酒窖取黄油的空档，希尔维亚飞快用银叉挖走一小角热乎乎的苹果派！冰糖脆皮咔嚓作响，酸甜果肉暖到心坎里。',
            '「唔——肉桂与苹果的焦香太犯规了！」希尔维亚满足地眯起冰蓝色眼睛，顺手把银叉擦得亮晶晶销毁证据。',
          ];
          notify(lines[pieTasteCount % lines.length], 4400);
          this.prompt = '按 [E] 悄悄抹平糖霜补好派角';
        } else {
          notify('希尔维亚一本正经地舀了一勺焦糖奶油补在缺口处，再撒上细碎冰糖——「完美伪装，这下黑板上那条警告就抓不到我啦。」', 4200);
          this.prompt = '按 [E] 偷尝刚出炉的冰糖苹果派';
        }
      },
    },

    // 微交互 5（加分）：柴堆添薪与暖炉祈暖
    {
      id: 'firewood_stoke',
      label: '松木柴堆',
      prompt: '按 [E] 抱起松木添薪 · 让暖炉更旺',
      x: -8.2,
      z: -1.4,
      radius: 2.1,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        firewoodStokeCount++;
        firewoodShake = 1.0;
        ovenHeatBoost = Math.min(2.2, ovenHeatBoost + 1.35);
        aromaBurst = Math.max(aromaBurst, 0.75);
        playSfx('wood');
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xff8533, intensity: 5.5, x: -5.2, y: 2.1, z: -3.2 });
        const lines = [
          '往炉膛添入两根干燥的北境松木，炭火「噼啪」爆出一串橘红火星！淡淡的松脂暖香混着麦香扑面而来，驱散了指尖的凉意。',
          '烤炉温度表指针欢快地向右一跳！柴火熊熊燃烧，整座公爵府大厨房仿佛都被一层金红色的温柔怀抱轻轻裹住。',
        ];
        notify(lines[(firewoodStokeCount - 1) % lines.length], 4200);
      },
    },
  ];

  // =========================================================================
  // 实时更新循环：动画、物理阻尼、粒子系统、昼夜天气响应与靠近感应
  // =========================================================================
  function update(dt, elapsed, env) {
    const stepDt = Math.min(dt, 0.06);
    const sunF = env.sunFactor ?? 0.8;
    const duskF = env.duskFactor ?? 0.0;
    const nightF = env.nightFactor ?? 0.0;
    const fogD = env.fogDensity ?? 0.0;
    const flash = env.lightningFlash ?? 0.0;
    const px = env.playerX ?? spawns.default[0];
    const pz = env.playerZ ?? spawns.default[1];

    // 0. 主角脚底贴地柔和椭圆接触阴影实时咬合（零悬浮）
    playerShadowGroup.position.set(px, 0, pz - 0.02);
    playerShadowOuterMat.opacity = 0.44 + nightF * 0.08;
    playerShadowCoreMat.opacity = 0.56 + nightF * 0.08;

    // 1. 更新全部出口与微交互地面光环
    for (const m of portalMarkers) m.update(elapsed);
    for (const m of interactMarkers) m.update(elapsed);

    // 2. 玩家靠近自动呼应（Passive Proximity Magic）
    const distOven = Math.hypot(px - (-4.5), pz - (-2.2));
    const nearOven = Math.max(0, 1 - distOven / 4.8);
    const distScale = Math.hypot(px - 3.9, pz - (-1.6));
    const nearScale = Math.max(0, 1 - distScale / 4.2);
    const nearCellar = Math.max(0, (px - 10.2) / 5.0);

    // 3. 高窗背光（压低过曝灯箱亮度，清透展现远景）、丁达尔光柱、吊灯与挂壁烛台动态呼吸
    const winCol = duskF > 0.4
      ? 0xffb36c
      : nightF > 0.5
        ? 0x6ea8fe
        : 0xe6f2ff;
    const shaftOp = (0.08 + sunF * 0.07 + duskF * 0.08 + nightF * 0.04 + flash * 0.16) * (1 - fogD * 0.35);
    kitchenWindows.forEach((kw) => {
      kw.paneMat.emissive.setHex(winCol);
      kw.paneMat.emissiveIntensity = 0.10 + sunF * 0.12 + duskF * 0.10 + nightF * 0.06 + flash * 0.45;
      kw.shaft.setState(winCol, shaftOp, elapsed);
    });

    const indoorWarmBoost = 0.92 + duskF * 0.25 + nightF * 0.48 + ovenHeatBoost * 0.16;
    chandeliers.forEach((ch) => {
      ch.setBoost(indoorWarmBoost);
      ch.update(elapsed);
    });
    wallCandles.forEach((wc) => {
      wc.fl.scale.y = (0.86 + 0.24 * Math.sin(elapsed * 10.5 + wc.phase)) * indoorWarmBoost;
      wc.fl.scale.x = 0.9 + 0.12 * Math.cos(elapsed * 8.2 + wc.phase);
    });

    diningLight.intensity = (2.1 + 0.22 * Math.sin(elapsed * 4.5)) * (0.9 + duskF * 0.25 + nightF * 0.35);
    tableWarmLight.intensity = (1.95 + 0.15 * Math.sin(elapsed * 3.1) + pieSparkBoost * 0.9) * indoorWarmBoost;
    cellarChillLight.intensity = 2.2 + nearCellar * 1.45 + 0.35 * Math.sin(elapsed * 2.4);
    cellarVoidMat.uniforms.uTime.value = elapsed;

    // 4. 焦糖布丁烘焙炉动画（门铰链旋转、滑轨出炉、开放炉膛火光与火焰着色器、测温指针）
    const targetDoor = ovenOpen ? -1.94 : 0.0;
    ovenDoorAngle += (targetDoor - ovenDoorAngle) * (1 - Math.exp(-stepDt * 5.8));
    ovenDoorPivot.rotation.y = ovenDoorAngle;

    const targetTrayZ = ovenOpen ? 1.42 : 0.12;
    ovenTrayZ += (targetTrayZ - ovenTrayZ) * (1 - Math.exp(-stepDt * 4.4));
    puddingTrayGroup.position.z = ovenTrayZ;
    puddingGlowMat.opacity = ovenOpen
      ? 0.42 + 0.22 * Math.sin(elapsed * 4.2) + aromaBurst * 0.25
      : Math.max(0, puddingGlowMat.opacity - stepDt * 1.5);
    puddingTopMat.emissiveIntensity = ovenOpen ? (0.48 + 0.2 * Math.sin(elapsed * 3.8)) : 0.18;

    ovenHeatBoost = Math.max(0, ovenHeatBoost - stepDt * 0.32);
    aromaBurst = Math.max(0, aromaBurst - stepDt * 0.18);
    const totalHeat = 1.0 + (ovenOpen ? 0.48 : 0.0) + ovenHeatBoost + nearOven * 0.32;

    emberBedMat.uniforms.uTime.value = elapsed;
    emberBedMat.uniforms.uHeat.value = totalHeat;
    ovenFlameMat.uniforms.uTime.value = elapsed;
    ovenFlameMat.uniforms.uHeat.value = totalHeat;
    flameTongues.forEach((ft, i) => {
      const sY = (0.88 + 0.24 * Math.sin(elapsed * 12.2 + i * 1.7)) * Math.min(1.65, totalHeat);
      ft.mesh.scale.set(0.95 + 0.14 * Math.cos(elapsed * 9.3 + i), sY, 1);
    });
    const fireFlicker = 0.9 + 0.1 * Math.sin(elapsed * 14.5) + 0.06 * Math.sin(elapsed * 23.1);
    fireBrickChamberMat.emissiveIntensity = (0.46 + 0.18 * totalHeat) * fireFlicker;
    hearthCoreGlowMat.opacity = Math.min(0.88, (0.52 + 0.18 * totalHeat) * fireFlicker);
    ovenFireLight.intensity = (3.6 + (ovenOpen ? 2.1 : 0) + ovenHeatBoost * 2.2 + nearOven * 0.9) * fireFlicker;
    // 温度表指针平滑偏转
    const targetNeedle = -0.75 + Math.min(1.65, (totalHeat - 0.8) * 0.72) + Math.sin(elapsed * 5.2) * 0.04;
    thermoNeedlePivot.rotation.z += (targetNeedle - thermoNeedlePivot.rotation.z) * (1 - Math.exp(-stepDt * 4.0));

    // 5. 香料调配魔导秤物理阻尼摆动 + 秤盘保持重力水平
    const scaleSpring = -18.5 * scaleAngle - 2.35 * scaleVel;
    scaleVel += scaleSpring * stepDt;
    scaleAngle += scaleVel * stepDt;
    const idleBias = Math.sin(elapsed * 1.5) * (0.02 + nearScale * 0.055);
    scaleBeamPivot.rotation.z = scaleAngle + idleBias;
    scalePanL.rotation.z = -(scaleAngle + idleBias);
    scalePanR.rotation.z = -(scaleAngle + idleBias);
    scaleCore.rotation.y = elapsed * (1.2 + scaleCoreGlow * 3.5);
    scaleCoreGlow = Math.max(0, scaleCoreGlow - stepDt * 0.65);
    scaleCoreMat.emissiveIntensity = 0.55 + nearScale * 0.45 + scaleCoreGlow * 1.45 + 0.14 * Math.sin(elapsed * 4.0);
    spiceMoundMat.emissiveIntensity = 0.12 + nearScale * 0.12 + scaleCoreGlow * 0.35;

    // 6. 红铜锅阵打击乐节拍器 + 保留 10°~18° 错落偏转 + 独立阻尼摆动 + 金色音波扩散
    for (let i = potStrikeQueue.length - 1; i >= 0; i--) {
      const ev = potStrikeQueue[i];
      ev.delay -= stepDt;
      if (ev.delay <= 0) {
        const pot = hangingPots[ev.potIdx];
        if (pot) {
          pot.amp = 0.34;
          pot.glow = 1.0;
          pot.waveAge = 0;
        }
        ev.playSfx(ev.sfx);
        potStrikeQueue.splice(i, 1);
      }
    }
    hangingPots.forEach((p) => {
      p.amp *= Math.exp(-stepDt * 1.55);
      p.glow = Math.max(0, p.glow - stepDt * 1.25);
      const ambientSway = Math.sin(elapsed * 1.2 + p.idx * 0.85) * 0.018;
      p.pivot.rotation.y = (p.baseYaw || 0) + Math.sin(elapsed * 0.85 + p.phase) * 0.025;
      p.pivot.rotation.z = ambientSway + Math.sin(elapsed * p.freq + p.phase) * p.amp;
      p.pivot.rotation.x = Math.cos(elapsed * p.freq * 0.8 + p.phase) * p.amp * 0.55;
      p.mat.emissiveIntensity = p.glow * 1.35;
      if (p.waveAge < 0.85) {
        p.waveAge += stepDt;
        const t = p.waveAge / 0.85;
        p.waveRing.scale.setScalar(1 + t * 2.8);
        p.waveMat.opacity = (1 - t) * 0.72;
      } else {
        p.waveMat.opacity = 0;
      }
    });

    // 7. 苹果派偷尝动画 + 发酵面团呼吸 + 倒挂干草药微摆 + 柴堆轻颤
    const sliceTargetScale = pieBitten ? 0.001 : 1.0;
    const scNow = pieSliceGroup.scale.x + (sliceTargetScale - pieSliceGroup.scale.x) * (1 - Math.exp(-stepDt * 9.0));
    pieSliceGroup.scale.setScalar(scNow);
    pieSliceGroup.visible = scNow > 0.02;
    pieSparkBoost = Math.max(0, pieSparkBoost - stepDt * 0.7);
    pieTopMat.emissiveIntensity = 0.14 + pieSparkBoost * 0.45;

    const doughPulse = 1 + 0.024 * Math.sin(elapsed * 1.6);
    doughMesh.scale.set(1.16 * doughPulse, 0.66 * doughPulse, 1.06 * doughPulse);

    hangingHerbs.forEach((h) => {
      h.group.rotation.z = Math.sin(elapsed * 1.1 + h.phase) * 0.04;
    });

    if (firewoodShake > 0.01) {
      firewoodShake = Math.max(0, firewoodShake - stepDt * 2.6);
      firewoodGroup.rotation.z = Math.sin(elapsed * 32) * 0.035 * firewoodShake;
    } else {
      firewoodGroup.rotation.z = 0;
    }

    // 8. 更新 6 套专属 3D 粒子系统
    // 8.1 烤炉火星上升
    const ePos = emberPool.positions;
    const emberSpdMult = 1.0 + ovenHeatBoost * 0.85 + (ovenOpen ? 0.45 : 0);
    for (let i = 0; i < emberCount; i++) {
      const st = emberState[i];
      st.y += st.vy * emberSpdMult * stepDt;
      st.x += Math.sin(elapsed * 3.2 + st.phase) * 0.25 * stepDt;
      if (st.y > 6.2) {
        st.y = 1.4 + Math.random() * 0.5;
        st.x = -4.5 + (Math.random() - 0.5) * 1.15;
        st.z = ovenOpen ? (-3.55 + Math.random() * 0.6) : (-4.4 + (Math.random() - 0.5) * 0.6);
      }
      ePos[i * 3] = st.x;
      ePos[i * 3 + 1] = st.y;
      ePos[i * 3 + 2] = st.z;
    }
    emberPool.geo.attributes.position.needsUpdate = true;

    // 8.2 焦糖香气金色涡旋粒子
    const targetAromaOp = ovenOpen ? Math.min(0.92, 0.52 + aromaBurst * 0.35) : aromaBurst * 0.45;
    aromaPool.mat.opacity += (targetAromaOp - aromaPool.mat.opacity) * (1 - Math.exp(-stepDt * 3.5));
    if (aromaPool.mat.opacity > 0.01) {
      const aPos = aromaPool.positions;
      for (let i = 0; i < aromaCount; i++) {
        const st = aromaState[i];
        st.y += st.speed * (1.0 + aromaBurst * 0.7) * stepDt;
        st.angle += st.spin * stepDt;
        if (st.y > 5.8) {
          st.y = 1.55 + Math.random() * 0.35;
          st.radius = 0.22 + Math.random() * 0.65;
        }
        const spread = st.radius + (st.y - 1.55) * 0.36;
        aPos[i * 3] = -4.5 + Math.cos(st.angle) * spread;
        aPos[i * 3 + 1] = st.y;
        aPos[i * 3 + 2] = -3.2 + Math.sin(st.angle) * spread * 0.65;
      }
      aromaPool.geo.attributes.position.needsUpdate = true;
    }

    // 8.3 五彩异国香料火花喷泉
    let anySpark = false;
    const spPos = spiceSparkPool.positions;
    for (let i = 0; i < spiceSparkCount; i++) {
      const st = spiceSparkState[i];
      if (st.life > 0) {
        anySpark = true;
        st.life -= stepDt;
        st.vy -= 3.2 * stepDt;
        st.x += st.vx * stepDt;
        st.y += st.vy * stepDt;
        st.z += st.vz * stepDt;
        if (st.y < 0.88) {
          st.y = 0.88;
          st.vy = Math.abs(st.vy) * 0.32;
          st.vx *= 0.75;
          st.vz *= 0.75;
        }
        spPos[i * 3] = st.x;
        spPos[i * 3 + 1] = st.y;
        spPos[i * 3 + 2] = st.z;
      } else {
        spPos[i * 3 + 1] = -20;
      }
    }
    spiceSparkPool.points.visible = anySpark;
    if (anySpark) spiceSparkPool.geo.attributes.position.needsUpdate = true;

    // 8.4 苹果派热气与烟囱炊烟
    const smPos = steamPool.positions;
    for (let i = 0; i < steamCount; i++) {
      const st = steamState[i];
      const boost = st.isPie ? (1 + pieSparkBoost * 1.2) : (1 + ovenHeatBoost * 0.5);
      st.y += st.vy * boost * stepDt;
      st.x += Math.sin(elapsed * 1.9 + st.phase) * 0.14 * stepDt;
      const limitY = st.isPie ? 1.98 : 7.6;
      if (st.y > limitY) {
        st.y = st.isPie ? 0.94 : 5.55;
        st.x = st.isPie ? 1.35 + (Math.random() - 0.5) * 0.26 : -4.5 + (Math.random() - 0.5) * 0.55;
        st.z = st.isPie ? -2.72 + (Math.random() - 0.5) * 0.26 : -4.6 + (Math.random() - 0.5) * 0.4;
      }
      smPos[i * 3] = st.x;
      smPos[i * 3 + 1] = st.y;
      smPos[i * 3 + 2] = st.z;
    }
    steamPool.geo.attributes.position.needsUpdate = true;

    // 8.5 右侧地窖冰蓝冷雾粒子
    const cmPos = chillMistPool.positions;
    const chillMult = 1.0 + nearCellar * 0.75 + fogD * 0.65;
    chillMistPool.mat.opacity = 0.34 + nearCellar * 0.18 + fogD * 0.14;
    for (let i = 0; i < chillMistCount; i++) {
      const st = chillMistState[i];
      st.x += st.vx * chillMult * stepDt;
      st.y += Math.sin(elapsed * 1.4 + st.phase) * 0.12 * stepDt;
      if (st.x < 12.1) {
        st.x = 15.15 + Math.random() * 0.45;
        st.y = 0.18 + Math.random() * 2.1;
        st.z = -0.8 + Math.random() * 2.4;
      }
      cmPos[i * 3] = st.x;
      cmPos[i * 3 + 1] = st.y;
      cmPos[i * 3 + 2] = st.z;
    }
    chillMistPool.geo.attributes.position.needsUpdate = true;

    // 8.6 晨光面粉悬浮微尘
    const dPos = dustPool.positions;
    dustPool.mat.color.setHex(nightF > 0.5 ? 0xbad7ff : duskF > 0.4 ? 0xffd29b : 0xfff0c8);
    for (let i = 0; i < dustCount; i++) {
      const st = dustState[i];
      st.x += Math.sin(elapsed * 0.55 + st.phase) * 0.16 * stepDt;
      st.y += Math.cos(elapsed * 0.68 + st.phase * 1.2) * 0.1 * stepDt;
      dPos[i * 3] = st.x;
      dPos[i * 3 + 1] = st.y;
      dPos[i * 3 + 2] = st.z;
    }
    dustPool.geo.attributes.position.needsUpdate = true;
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      potStrikeQueue.length = 0;
      tracker.dispose();
    },
  };
}
