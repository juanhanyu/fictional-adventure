(function(global){
'use strict';
/**
 * clocktower.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 钟塔顶层观风台（Asra Academy - Clocktower Belfry & Wind Terrace）
 *
 * 室外百米高空哥特观景圣地：
 * - 背面 7.6m 琥珀暖光巨型哥特钟盘 + 实时运转鎏金指针 + 体积暖光倾泻
 * - 5 组数学精确咬合 3D 黄铜巨型齿轮轴 + 巨型黄铜钟摆 + 高悬青铜大钟 + 拉钟铜链
 * - 右侧暖阳石阶格纹毛毯与精细多部件 3D「钟塔橘猫」（投喂跃起蹭腿 + 3D 爱心光粒）
 * - 左侧哥特石亭罩螺旋铁梯下口（精准衔接星穹图书馆）+ 守钟日志石台 + 黄铜风向标测风仪
 * - 8 只双翼独立扇动盘旋白鸽群（鸣钟受惊振翅四散与羽毛飘落）
 * - 16 座阿斯拉远景哥特尖顶海 + 三层昼夜变色柔光流动云海
 * 终章精修增补：压低巨型钟盘中心轴过曝自发光约 42% 并换装深铁包金高对比指针、相机后撤约 6.5% 完整收入 XII 顶部、
 *               石柱外侧增建哥特透光侧拱窗与双翼晚霞云海景深消除纯黑死区、根治橘猫胸毛与嘴颊白色片状穿模异物
 */

const SCENE_META = {
  id: 'clocktower',
  walkBounds: { minX: -15, maxX: 15, minZ: -2.2, maxZ: 2.6 },
  camera: { height: 5.75, dist: 16.6, fov: 41, lookY: 3.55, minX: -9.5, maxX: 9.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '巨型古铜钟表齿轮·侧悬手动鸣钟（拉动侧悬青铜链令5大真实咬合古铜齿轮加速轰转、钟盘泛金并惊起白鸽群）',
    '投喂钟塔蜷卧橘猫（喂小鱼干令3D毛绒橘猫开心跃起蹭腿并冒出温暖爱心光粒，致敬《钟塔野猫》）',
  ],
};

/* ============================================================================
 * 定制程序化 CanvasTexture 生成工具（全数交由 tracker.tex 管理，零泄漏，无 DOM 安全降级）
 * ============================================================================ */

function makeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
  if (!canvas) return null;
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
  return tracker.tex(tex);
}

/** 克隆全局缓存纹理并独立设置 repeat，绝不污染 worldTex 缓存 */
function cloneRepeatTex(THREE, tracker, srcTex, rx, ry, srgb = true) {
  if (!srcTex || typeof srcTex.clone !== 'function') return null;
  const t = srcTex.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (srgb && 'SRGBColorSpace' in THREE) {
    t.colorSpace = THREE.SRGBColorSpace;
  }
  t.needsUpdate = true;
  return tracker.tex(t);
}

/** 安全可选链 PBR 通道提取器（永不污染 worldTex 缓存、无 DOM 安全降级、零报错） */
function safePbrProps(THREE, tracker, worldTex, kind, rx = 1, ry = 1, opts = {}) {
  const out = {};
  try {
    const maps = typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null;
    const rawBump = maps?.bumpMap ?? worldTex?.bumps?.[kind] ?? null;
    const rawRough = maps?.roughnessMap ?? worldTex?.roughness?.[kind] ?? null;
    const rawNormal = maps?.normalMap ?? worldTex?.normals?.[kind] ?? null;
    const prep = (tex) => {
      if (!tex) return null;
      if (rx === 1 && ry === 1) return tex;
      return cloneRepeatTex(THREE, tracker, tex, rx, ry, false) || tex;
    };
    if (opts.useNormal && rawNormal) {
      out.normalMap = prep(rawNormal);
      const ns = opts.normalScale ?? 0.6;
      out.normalScale = new THREE.Vector2(ns, ns);
    } else if (rawBump) {
      out.bumpMap = prep(rawBump);
      out.bumpScale = opts.bumpScale ?? 0.03;
    }
    if (opts.useRoughness !== false && rawRough) {
      out.roughnessMap = prep(rawRough);
    }
  } catch (_) {}
  return out;
}

/** 0. 高空钟楼观风露台风化雪青石板拼花 PBR 套件（1024×1024 8×8=64 块独立哈希 Anti-Tiling ±9.5% + 深陷风化青灰缝 AO + 粗糙颗粒粗糙度与 Sobel 切线法线） */
function createPorcelainMarbleFloorSuite(THREE, tracker, rx = 5, ry = 1.5) {
  const sz = 1024;
  const c = makeCanvas(sz, sz);
  const roughC = makeCanvas(sz, sz);
  const normC = makeCanvas(sz, sz);
  if (!c || !roughC || !normC) return { map: null, normalMap: null, roughnessMap: null, bumpMap: null };
  const ctx = c.getContext('2d');
  const rctx = roughC.getContext('2d');
  const nctx = normC.getContext('2d');
  if (!ctx || !rctx || !nctx) return { map: null, normalMap: null, roughnessMap: null, bumpMap: null };

  const clampVal = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const smooth = (e0, e1, x) => {
    const t = clampVal((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const hash2i = (ix, iy, seed) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const makePeriodicNoise = (p, seed) => {
    const stride = p + 1;
    const tbl = new Float32Array(stride * stride);
    for (let y = 0; y < p; y++) {
      const ro = y * stride;
      for (let x = 0; x < p; x++) tbl[ro + x] = hash2i(x, y, seed);
      tbl[ro + p] = tbl[ro];
    }
    const last = p * stride;
    for (let x = 0; x <= p; x++) tbl[last + x] = tbl[x];
    const mask = p - 1;
    return (u, v) => {
      const fx = u * p;
      const fy = v * p;
      const x0 = fx | 0;
      const y0 = fy | 0;
      const tx = fx - x0;
      const ty = fy - y0;
      const sx = tx * tx * tx * (tx * (tx * 6 - 15) + 10);
      const sy = ty * ty * ty * (ty * (ty * 6 - 15) + 10);
      const idx = (y0 & mask) * stride + (x0 & mask);
      const a = tbl[idx] + (tbl[idx + 1] - tbl[idx]) * sx;
      const b = tbl[idx + stride] + (tbl[idx + stride + 1] - tbl[idx + stride]) * sx;
      return a + (b - a) * sy;
    };
  };

  const nMacro = makePeriodicNoise(8, 91201);
  const nMid = makePeriodicNoise(32, 91253);
  const nFine = makePeriodicNoise(128, 91309);

  // 8×8 = 64 块独立风化雪瓷/青石露台方砖（配合 repeat(5, 1.5) 映射 38×11.4m -> 精准 0.95m×0.95m 正方石板）
  const tiles = 8;
  const step = sz / tiles; // 128px
  const tileData = new Array(tiles * tiles);
  for (let row = 0; row < tiles; row++) {
    for (let col = 0; col < tiles; col++) {
      const isPorcelain = ((row + col) & 1) === 0;
      const hLum = hash2i(col, row, 91367);
      const hTemp = hash2i(col, row, 91411);
      const hElev = hash2i(col, row, 91457);
      const hRough = hash2i(col, row, 91513);
      const hTiltX = hash2i(col, row, 91571) - 0.5;
      const hTiltY = hash2i(col, row, 91621) - 0.5;

      // 单砖 ±9.5% 亮度偏移 + 高空风化暖灰/冷青石色相微差，彻底打破均一塑料棋盘感
      const lumMul = 1.0 + (hLum - 0.5) * 0.19;
      const warm = (hTemp - 0.5) * 16.0;
      const baseR = (isPorcelain ? 212 : 184) * lumMul + warm * 0.78;
      const baseG = (isPorcelain ? 220 : 196) * lumMul + warm * 0.30;
      const baseB = (isPorcelain ? 232 : 214) * lumMul - warm * 0.48;

      tileData[row * tiles + col] = {
        isPorcelain,
        r: clampVal(baseR, 140, 236),
        g: clampVal(baseG, 150, 242),
        b: clampVal(baseB, 166, 248),
        elev: 0.75 + (hElev - 0.5) * 0.085,
        roughBase: (isPorcelain ? 0.72 : 0.77) + (hRough - 0.5) * 0.10,
        tiltX: hTiltX * 12.0,
        tiltY: hTiltY * 12.0,
      };
    }
  }

  const diffImg = ctx.createImageData(sz, sz);
  const roughImg = rctx.createImageData(sz, sz);
  const dDst = diffImg.data;
  const rDst = roughImg.data;
  const heightField = new Float32Array(sz * sz);
  const invSz = 1 / sz;
  const groutHalf = 2.65;
  const bevelW = 7.2;

  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const row = y >> 7;
    const ly = y & 127;
    const distY = ly < 64 ? ly : 127 - ly;
    const cornerY = ly < 64 ? ly : 128 - ly;
    const dyC = (ly - 63.5) / 64;
    const rowOff = y * sz;

    for (let x = 0; x < sz; x++) {
      const u = x * invSz;
      const col = x >> 7;
      const lx = x & 127;
      const td = tileData[row * tiles + col];

      const mac = nMacro(u, v);
      const mid = nMid(u, v);
      const fin = nFine(u, v);
      const spk = hash2i(x, y, 91691);

      const distX = lx < 64 ? lx : 127 - lx;
      const cornerX = lx < 64 ? lx : 128 - lx;
      const dxC = (lx - 63.5) / 64;
      const rawEdge = distX < distY ? distX : distY;

      // 室外高空风化青石板不规则磨损砖缘与霜蚀微崩角
      const chip = (mid > 0.73 && fin < 0.30) ? (mid - 0.73) * 6.8 : 0.0;
      const edgeWobble = (mid - 0.5) * 2.25 + (fin - 0.5) * 1.25 - chip;
      const dEdge = rawEdge - groutHalf + edgeWobble;
      const slabMask = smooth(-0.8, 0.8, dEdge);

      // 深陷风化青灰浆缝（极哑光 0.94~0.98 + 深缝 AO + 细砂颗粒）
      const gDepth = smooth(-groutHalf, 0.25, dEdge);
      const gShade = 0.70 + gDepth * 0.22;
      const gGrit = (fin - 0.5) * 22.0 + (spk - 0.5) * 16.0;
      const siltHint = (mac > 0.65 && mid > 0.55) ? (mac - 0.65) * 16.0 : 0.0;
      const mr = clampVal(74 * gShade + gGrit - siltHint * 0.2, 34, 118);
      const mg = clampVal(84 * gShade + gGrit + siltHint * 0.35, 42, 128);
      const mb = clampVal(100 * gShade + gGrit - siltHint * 0.1, 52, 146);
      const mH = 0.05 + gDepth * 0.10 + (fin - 0.5) * 0.05;
      const mRough = clampVal(0.96 + (fin - 0.5) * 0.035 + (spk - 0.5) * 0.02, 0.94, 0.98);

      // 风化青石板面：明显倒角阴影 + 边缘磨损亮棱 + 高对比风蚀矿物微孔
      const bevelT = smooth(0.0, bevelW, dEdge);
      const seamAO = 0.72 + 0.28 * smooth(0.0, 11.5, dEdge);
      const rimGlow = Math.sin(bevelT * Math.PI) * 9.0 * (0.58 + 0.42 * fin);
      const pit = spk < 0.09 ? -1.0 : (spk > 0.945 ? 0.55 : 0.0);
      const weatherPatch = (mac - 0.5) * 18.0 + (mid - 0.5) * 13.5 + (fin - 0.5) * 14.5 + pit * 16.0;
      const tiltCol = dxC * td.tiltX + dyC * td.tiltY;

      let sr = (td.r + weatherPatch + tiltCol + rimGlow) * seamAO;
      let sg = (td.g + weatherPatch + tiltCol + rimGlow) * seamAO;
      let sb = (td.b + weatherPatch * 0.94 + tiltCol + rimGlow) * seamAO;
      let sH = td.elev - (1.0 - bevelT) * 0.36 + (mid - 0.5) * 0.078 + (fin - 0.5) * 0.055 + pit * 0.105;

      const rad = Math.hypot(dxC, dyC);
      let sRough = clampVal(
        td.roughBase
        + (1.0 - bevelT) * 0.13
        + (rad - 0.55) * 0.055
        + (mid - 0.5) * 0.10
        + (fin - 0.5) * 0.105
        + (pit < 0 ? 0.13 : (pit > 0 ? -0.045 : 0)),
        0.64,
        0.92
      );

      // 石板内圈微阴刻装饰浅槽（与法线联动，夕阳低角度掠射清晰立体）
      const grooveDist = Math.abs(rawEdge - 10.2);
      if (grooveDist < 1.55) {
        const gt = 1.0 - smooth(0.45, 1.55, grooveDist);
        sr *= (1.0 - 0.14 * gt);
        sg *= (1.0 - 0.13 * gt);
        sb *= (1.0 - 0.10 * gt);
        sH -= 0.08 * gt;
        sRough = clampVal(sRough + 0.12 * gt, 0.66, 0.94);
      }

      let fr = mr + (sr - mr) * slabMask;
      let fg = mg + (sg - mg) * slabMask;
      let fb = mb + (sb - mb) * slabMask;
      let fH = mH + (sH - mH) * slabMask;
      let fRough = mRough + (sRough - mRough) * slabMask;

      // 四角拼花交点：纤巧拉丝古香槟铜菱形钉（100% 无缝跨边界，微凸金属质感）
      const cManh = cornerX + cornerY;
      if (cManh < 10.6) {
        if (cManh > 8.6) {
          const bt = 1.0 - smooth(0.3, 1.2, Math.abs(cManh - 9.6));
          fr = fr * (1.0 - bt) + 98 * bt;
          fg = fg * (1.0 - bt) + 78 * bt;
          fb = fb * (1.0 - bt) + 42 * bt;
          fH = fH * (1.0 - bt) + 0.18 * bt;
          fRough = fRough * (1.0 - bt) + 0.88 * bt;
        } else {
          const dome = clampVal(1.0 - cManh / 9.2, 0, 1);
          const bShift = (fin - 0.5) * 18.0 + dome * 22.0;
          fr = clampVal(188 + bShift, 148, 224);
          fg = clampVal(158 + bShift * 0.85, 120, 192);
          fb = clampVal(92 + bShift * 0.55, 62, 124);
          fH = 0.78 + dome * 0.12;
          fRough = clampVal(0.41 + (fin - 0.5) * 0.06, 0.36, 0.48);
        }
      }

      const idx = rowOff + x;
      const p = idx << 2;
      dDst[p] = clampVal(fr, 0, 255) | 0;
      dDst[p + 1] = clampVal(fg, 0, 255) | 0;
      dDst[p + 2] = clampVal(fb, 0, 255) | 0;
      dDst[p + 3] = 255;

      const rb = clampVal(Math.round(fRough * 255), 0, 255);
      rDst[p] = rb;
      rDst[p + 1] = rb;
      rDst[p + 2] = rb;
      rDst[p + 3] = 255;

      heightField[idx] = clampVal(fH, 0.0, 1.0);
    }
  }

  ctx.putImageData(diffImg, 0, 0);
  rctx.putImageData(roughImg, 0, 0);

  // 叠加自然风化青石脉络（仅限砖内，绝不破坏深陷砖缝）
  for (let row = 0; row < tiles; row++) {
    for (let col = 0; col < tiles; col++) {
      const x0 = col * step;
      const y0 = row * step;
      const isPorcelain = ((row + col) & 1) === 0;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0 + 5, y0 + 5, step - 10, step - 10);
      ctx.clip();
      for (let v = 0; v < 3; v++) {
        const s = hash2i(row * 13 + v, col * 17 + v, 91753);
        ctx.strokeStyle = isPorcelain ? 'rgba(136, 150, 174, 0.16)' : 'rgba(116, 130, 156, 0.19)';
        ctx.lineWidth = 0.9 + s * 1.5;
        ctx.beginPath();
        const sy = y0 + s * step;
        ctx.moveTo(x0 - 6, sy);
        ctx.bezierCurveTo(
          x0 + step * 0.34, sy + (hash2i(v, col, 91801) - 0.5) * 40,
          x0 + step * 0.68, sy + (hash2i(row, v, 91841) - 0.5) * 40,
          x0 + step + 6, sy + (s - 0.5) * 32
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 从连续 Float32Array 高度场构建无量化台阶 OpenGL 切线空间 Sobel 法线贴图
  const normImg = nctx.createImageData(sz, sz);
  const nDst = normImg.data;
  const nScale = 3.1 * 0.25;
  for (let y = 0; y < sz; y++) {
    const ym = y === 0 ? sz - 1 : y - 1;
    const yp = y === sz - 1 ? 0 : y + 1;
    const rM = ym * sz;
    const rC = y * sz;
    const rP = yp * sz;
    for (let x = 0; x < sz; x++) {
      const xm = x === 0 ? sz - 1 : x - 1;
      const xp = x === sz - 1 ? 0 : x + 1;
      const gx = (heightField[rM + xp] + 2 * heightField[rC + xp] + heightField[rP + xp])
        - (heightField[rM + xm] + 2 * heightField[rC + xm] + heightField[rP + xm]);
      const gy = (heightField[rP + xm] + 2 * heightField[rP + x] + heightField[rP + xp])
        - (heightField[rM + xm] + 2 * heightField[rM + x] + heightField[rM + xp]);
      let nx = -gx * nScale;
      let ny = gy * nScale;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;
      const p = (rC + x) << 2;
      nDst[p] = clampVal((nx * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      nDst[p + 1] = clampVal((ny * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      nDst[p + 2] = clampVal((nz * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      nDst[p + 3] = 255;
    }
  }
  nctx.putImageData(normImg, 0, 0);

  const map = finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx, ry, srgb: true });
  const normalMap = finalizeCanvasTex(THREE, tracker, normC, { repeat: true, rx, ry, srgb: false });
  const roughnessMap = finalizeCanvasTex(THREE, tracker, roughC, { repeat: true, rx, ry, srgb: false });
  if (map) {
    map.userData = Object.assign(map.userData || {}, { normalMap, roughnessMap });
  }

  return { map, normalMap, roughnessMap, bumpMap: null };
}

/** 1. 中央真 3D 罗盘深皇家蓝珐琅内盘星图贴图（配合真 3D 拉丝黄铜外圈与立体八芒星！） */
function createCompassMedallionTex(THREE, tracker) {
  const sz = 512, cx = 256, cy = 256;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 深皇家蓝珐琅底圆盘
  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 246);
  bg.addColorStop(0.0, '#1e4db8');
  bg.addColorStop(0.58, '#14388c');
  bg.addColorStop(0.88, '#0e2868');
  bg.addColorStop(1.0, '#091b4a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 246, 0, Math.PI * 2);
  ctx.fill();

  // 双层细腻香槟金同心刻度环
  ctx.strokeStyle = '#dfbe72';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, 232, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, 198, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(223, 190, 114, 0.52)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 134, 0, Math.PI * 2); ctx.stroke();

  // 72 道精密风向方位刻度
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    ctx.strokeStyle = major ? '#f3d88c' : 'rgba(218, 196, 138, 0.62)';
    ctx.lineWidth = major ? 3 : 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (major ? 198 : 210), cy + Math.sin(a) * (major ? 198 : 210));
    ctx.lineTo(cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
    ctx.stroke();
  }

  // 四正方位立体感香槟金菱形星标（零字母，纯几何罗盘刻度）
  [
    { x: cx, y: cy - 214, ang: 0, major: true },
    { x: cx, y: cy + 214, ang: Math.PI, major: false },
    { x: cx - 214, y: cy, ang: -Math.PI * 0.5, major: false },
    { x: cx + 214, y: cy, ang: Math.PI * 0.5, major: false },
  ].forEach(({ x, y, ang, major }) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = major ? '#fce7a8' : '#e6c675';
    ctx.beginPath();
    ctx.moveTo(0, major ? -14 : -10);
    ctx.lineTo(major ? 8 : 6, 0);
    ctx.lineTo(0, major ? 12 : 10);
    ctx.lineTo(major ? -8 : -6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0c1f54';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  });

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 2. 雕花石卧榻：红金织锦暗纹软垫贴图（暖绒哑光织物，绝不塑料反光！） */
function createPlaidBlanketTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');

  // 皇家酒红丝绒基底
  const bg = ctx.createRadialGradient(sz * 0.5, sz * 0.5, 40, sz * 0.5, sz * 0.5, sz * 0.72);
  bg.addColorStop(0, '#9c2536');
  bg.addColorStop(0.65, '#841b2b');
  bg.addColorStop(1, '#661320');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 巴洛克红金织锦菱格暗纹
  ctx.strokeStyle = 'rgba(232, 194, 108, 0.34)';
  ctx.lineWidth = 2.2;
  const cell = 64;
  for (let y = -cell; y <= sz + cell; y += cell) {
    for (let x = -cell; x <= sz + cell; x += cell) {
      ctx.beginPath();
      ctx.moveTo(x, y - 24);
      ctx.lineTo(x + 24, y);
      ctx.lineTo(x, y + 24);
      ctx.lineTo(x - 24, y);
      ctx.closePath();
      ctx.stroke();

      // 中心四瓣金色织锦小花
      ctx.fillStyle = 'rgba(238, 204, 122, 0.44)';
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 外缘双层香槟金织锦滚边框
  ctx.strokeStyle = '#e5c270';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, sz - 36, sz - 36);
  ctx.strokeStyle = 'rgba(248, 224, 160, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 32, sz - 64, sz - 64);

  // 细密暖绒织物肌理噪点
  for (let i = 0; i < 2400; i++) {
    const x = (i * 97) % sz;
    const y = (i * 193) % sz;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,244,226,0.055)' : 'rgba(30,6,10,0.065)';
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 2b. 3A 暖绒橘猫虎斑毛发贴图（柔顺暖橘毛绒肌理 + 温柔奶油白肚皮 + 细腻虎斑条纹，roughness 0.90！） */
function createCatFurTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');

  // 顶部暖蜜橘过渡到底部温柔奶油白肚皮
  const base = ctx.createLinearGradient(0, 0, 0, sz);
  base.addColorStop(0.0, '#d87e36');
  base.addColorStop(0.35, '#e69448');
  base.addColorStop(0.68, '#f0ae66');
  base.addColorStop(0.84, '#fae6c8');
  base.addColorStop(1.0, '#fff4e2');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, sz, sz);

  // 柔和曲线虎斑背纹（自然柔和晕染，绝非生硬塑料环！）
  for (let s = 0; s < 6; s++) {
    const sx = (s + 0.5) * (sz / 6);
    const g = ctx.createLinearGradient(sx - 24, 0, sx + 24, 0);
    g.addColorStop(0, 'rgba(168, 78, 24, 0)');
    g.addColorStop(0.5, 'rgba(168, 78, 24, 0.42)');
    g.addColorStop(1, 'rgba(168, 78, 24, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(sx, sz * 0.34, 22, sz * 0.30, (s % 2 === 0 ? 0.12 : -0.12), 0, Math.PI * 2);
    ctx.fill();
  }

  // 3200 根柔和短绒毛笔触
  for (let i = 0; i < 3200; i++) {
    const fx = (i * 157 + (i % 13) * 19) % sz;
    const fy = (i * 263 + (i % 17) * 29) % sz;
    const len = 6 + (i % 7);
    const isLight = i % 3 === 0;
    ctx.strokeStyle = isLight ? 'rgba(255, 244, 224, 0.14)' : 'rgba(154, 72, 22, 0.11)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + len, fy + (i % 2 === 0 ? 1.5 : -1.5));
    ctx.stroke();
  }

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 2c. 清晰气压表表盘贴图（高空风向标专用，替代糊掉的复用钟面） */
function createBarometerDialTex(THREE, tracker) {
  const sz = 512, cx = 256, cy = 256;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, 244);
  g.addColorStop(0, '#fcfdff');
  g.addColorStop(0.76, '#eef3fa');
  g.addColorStop(0.95, '#d5dfed');
  g.addColorStop(1, '#9fb0c8');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, 244, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(cx, cy, 228, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#b99346';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 206, 0, Math.PI * 2); ctx.stroke();

  // 气压刻度 960 ~ 1060 hPa
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI * 0.75 + (i / 40) * Math.PI * 1.5;
    const major = i % 4 === 0;
    ctx.strokeStyle = major ? '#16284c' : 'rgba(30, 50, 88, 0.65)';
    ctx.lineWidth = major ? 4.5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (major ? 172 : 186), cy + Math.sin(a) * (major ? 172 : 186));
    ctx.lineTo(cx + Math.cos(a) * 204, cy + Math.sin(a) * 204);
    ctx.stroke();
  }

  // 晴雨风象纯几何色带弧与鎏金星标（零文字零数字）
  const bands = [
    { start: Math.PI * 0.78, end: Math.PI * 1.24, col: 'rgba(30, 64, 138, 0.42)' },
    { start: Math.PI * 1.26, end: Math.PI * 1.74, col: 'rgba(56, 136, 206, 0.36)' },
    { start: Math.PI * 1.76, end: Math.PI * 2.22, col: 'rgba(196, 152, 62, 0.45)' },
  ];
  bands.forEach((b) => {
    ctx.strokeStyle = b.col;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 152, b.start, b.end);
    ctx.stroke();
  });
  // 三个主气象方位菱形徽点 + 底部星徽
  [
    [cx - 88, cy - 58, '#1e3a8a'],
    [cx, cy - 118, '#2563eb'],
    [cx + 88, cy - 58, '#b99346'],
  ].forEach(([mx, my, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(mx, my - 10);
    ctx.lineTo(mx + 8, my);
    ctx.lineTo(mx, my + 10);
    ctx.lineTo(mx - 8, my);
    ctx.closePath();
    ctx.fill();
  });
  ctx.strokeStyle = '#9aaac2';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy + 114, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#c9a24c';
  ctx.beginPath();
  ctx.arc(cx, cy + 114, 5, 0, Math.PI * 2);
  ctx.fill();

  // 蓝钢指针
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.55);
  ctx.fillStyle = '#16429e';
  ctx.beginPath();
  ctx.moveTo(-7, 46);
  ctx.lineTo(0, -162);
  ctx.lineTo(7, 46);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#cfa954';
  ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();
  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 2d. 独立黄铜斜置「阿斯拉全景方位盘」高清晰星象刻度盘面贴图（纯几何无字） */
function createPanoramicDialTex(THREE, tracker) {
  const sz = 512, cx = 256, cy = 256;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');

  // 深皇家蓝珐琅底 + 香槟黄铜刻度圈
  const bg = ctx.createRadialGradient(cx, cy, 24, cx, cy, 246);
  bg.addColorStop(0.0, '#1e4bb0');
  bg.addColorStop(0.68, '#13327c');
  bg.addColorStop(0.88, '#c59e50');
  bg.addColorStop(1.0, '#8d6c2c');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(cx, cy, 246, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = '#f2d382';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 212, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 146, 0, Math.PI * 2); ctx.stroke();

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const maj = i % 3 === 0;
    ctx.strokeStyle = maj ? '#fae29e' : 'rgba(242, 211, 130, 0.55)';
    ctx.lineWidth = maj ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (maj ? 190 : 198), cy + Math.sin(a) * (maj ? 190 : 198));
    ctx.lineTo(cx + Math.cos(a) * 212, cy + Math.sin(a) * 212);
    ctx.stroke();
  }

  // 指向远景地标的星象射线与鎏金箭镞菱标（纯几何无字）
  [-Math.PI * 0.5, -Math.PI * 0.18, -Math.PI * 0.82, Math.PI * 0.5, 0, Math.PI].forEach((ang, idx) => {
    const major = idx < 4;
    ctx.strokeStyle = major ? 'rgba(250, 226, 158, 0.78)' : 'rgba(250, 226, 158, 0.42)';
    ctx.lineWidth = major ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 42, cy + Math.sin(ang) * 42);
    ctx.lineTo(cx + Math.cos(ang) * 144, cy + Math.sin(ang) * 144);
    ctx.stroke();

    const tipX = cx + Math.cos(ang) * 168;
    const tipY = cy + Math.sin(ang) * 168;
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(ang + Math.PI * 0.5);
    ctx.fillStyle = major ? '#fef0b8' : '#d8b462';
    ctx.beginPath();
    ctx.moveTo(0, major ? -14 : -9);
    ctx.lineTo(major ? 8 : 5, 4);
    ctx.lineTo(0, major ? 10 : 6);
    ctx.lineTo(major ? -8 : -5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  ctx.fillStyle = '#e7c572';
  ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 3. 守钟维护日志摊开双页（原神/枫丹风异世界花体日志 + 时钟齿轮草图 + 风速折线 + 小猫爪印，零汉字/英文字母） */
function createKeeperLogTex(THREE, tracker, H) {
  const w = 512, h = 320;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');

  // 羊皮纸双页
  const pg = ctx.createLinearGradient(0, 0, w, 0);
  pg.addColorStop(0, '#ead8b4');
  pg.addColorStop(0.47, '#f5e8cc');
  pg.addColorStop(0.5, '#b69c74');
  pg.addColorStop(0.53, '#f5e8cc');
  pg.addColorStop(1, '#e8d4ac');
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, w, h);

  // 书页装订边框
  ctx.strokeStyle = '#8b6843';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, w * 0.5 - 22, h - 24);
  ctx.strokeRect(w * 0.5 + 10, 12, w * 0.5 - 22, h - 24);

  // 左页：枫丹风带首字星徽的异世界花体守钟日志（零汉字/英文字母）
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 24, 24, 206, 178, {
      size: 13,
      lineHeight: 22,
      lines: 5,
      color: '#4a311e',
      titleColor: '#2c1a0e',
      accentColor: '#b48a3c',
      seed: 1011,
      withHeader: true,
      withDivider: true,
      withInitialCrest: true,
    });
  } else {
    ctx.strokeStyle = 'rgba(72, 46, 26, 0.72)';
    ctx.lineWidth = 1.8;
    for (let row = 0; row < 6; row++) {
      const y = 66 + row * 22;
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(216 - ((row * 29) % 44), y);
      ctx.stroke();
    }
  }

  // 左页下方小齿轮草图
  ctx.strokeStyle = '#7c4a21';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(92, 248, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(154, 256, 22, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(92 + Math.cos(a) * 34, 248 + Math.sin(a) * 34);
    ctx.lineTo(92 + Math.cos(a) * 41, 248 + Math.sin(a) * 41);
    ctx.stroke();
  }

  // 右页：异世界花体题眉 + 高空风速曲线 + 花体注记 + 绯红蜡印 + 小猫爪印彩蛋
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 378, 40, 194, {
      size: 16,
      color: '#3b2416',
      accentColor: '#b48a3c',
      align: 'center',
      seed: 1022,
      density: 0.78,
      withFlourish: true,
    });
    H.drawFantasyScript(ctx, 282, 152, 190, {
      size: 12,
      color: '#5c3c24',
      align: 'left',
      seed: 1029,
      density: 0.80,
    });
    H.drawFantasyScript(ctx, 282, 174, 168, {
      size: 12,
      color: '#5c3c24',
      align: 'left',
      seed: 1037,
      density: 0.70,
    });
  }

  // 风速折线图
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  [120, 102, 134, 96, 118, 86, 108].forEach((vy, idx) => {
    const vx = 282 + idx * 32;
    if (idx === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  });
  ctx.stroke();

  // 绯红蜡印
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath(); ctx.arc(452, 264, 18, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fca5a5';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 橘猫踩出的萌萌爪印
  ctx.fillStyle = 'rgba(180, 83, 9, 0.58)';
  ctx.beginPath(); ctx.ellipse(348, 232, 18, 14, -0.2, 0, Math.PI * 2); ctx.fill();
  [[-18, -18], [-6, -24], [8, -22], [19, -14]].forEach(([ox, oy]) => {
    ctx.beginPath(); ctx.arc(348 + ox, 232 + oy, 6, 0, Math.PI * 2); ctx.fill();
  });

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 5. 高细腻度水彩柔光云朵精灵贴图（远景滚滚云海） */
function createCloudPuffTex(THREE, tracker) {
  const w = 512, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [130, 152, 86],
    [206, 118, 108],
    [292, 114, 114],
    [368, 146, 88],
    [252, 154, 104],
    [172, 162, 76],
    [330, 162, 82],
  ];
  for (const [px, py, pr] of puffs) {
    const g = ctx.createRadialGradient(px, py - pr * 0.16, pr * 0.08, px, py, pr);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    g.addColorStop(0.45, 'rgba(248, 250, 255, 0.58)');
    g.addColorStop(0.8, 'rgba(226, 236, 250, 0.18)');
    g.addColorStop(1, 'rgba(226, 236, 250, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 6. 小鱼干牛皮纸袋图案 */
function createFishBagTex(THREE, tracker) {
  const sz = 128;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c89d6c';
  ctx.fillRect(0, 0, sz, sz);
  ctx.strokeStyle = '#7c4a21';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, sz - 16, sz - 16);
  // 可爱小鱼剪影
  ctx.fillStyle = '#5c3317';
  ctx.beginPath();
  ctx.ellipse(58, 66, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(82, 66);
  ctx.lineTo(104, 52);
  ctx.lineTo(104, 80);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath(); ctx.arc(44, 63, 3, 0, Math.PI * 2); ctx.fill();
  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 7. 巨型透明哥特教堂玻璃钟盘贴图（清透星网中央透视 5 枚咬合古铜齿轮 + 深蓝珐琅刻度带衬托金色正立罗马数字，零白洞过曝！） */
function createTransparentClockGlassTex(THREE, tracker) {
  const sz = 1024;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 1. 中心清透淡冰蓝/暖琥珀教堂玻璃基底（彻底压低死白，让背后 5 枚古铜咬合齿轮清晰可见！）
  const bg = ctx.createRadialGradient(cx, cy, 42, cx, cy, 496);
  bg.addColorStop(0.0, 'rgba(220, 232, 250, 0.14)');
  bg.addColorStop(0.54, 'rgba(186, 206, 236, 0.18)');
  bg.addColorStop(0.65, 'rgba(22, 46, 98, 0.72)');
  bg.addColorStop(0.89, 'rgba(18, 40, 88, 0.80)');
  bg.addColorStop(0.96, 'rgba(196, 158, 86, 0.88)');
  bg.addColorStop(1.0, 'rgba(92, 68, 32, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 496, 0, Math.PI * 2);
  ctx.fill();

  // 2. 深青铜与香槟金同心花窗铅条环
  [164, 286, 336, 452, 484].forEach((r, idx) => {
    ctx.strokeStyle = idx >= 2 ? 'rgba(226, 192, 114, 0.85)' : 'rgba(52, 66, 94, 0.56)';
    ctx.lineWidth = idx >= 3 ? 6 : 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 12 道辐射优雅花窗肋线与哥特尖瓣弧线
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(218, 186, 112, 0.42)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 86, cy + Math.sin(a) * 86);
    ctx.lineTo(cx + Math.cos(a) * 336, cy + Math.sin(a) * 336);
    ctx.stroke();

    const aNext = ((i + 1) / 12) * Math.PI * 2;
    const aMid = (a + aNext) * 0.5;
    ctx.strokeStyle = 'rgba(228, 196, 120, 0.62)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 286, cy + Math.sin(a) * 286);
    ctx.quadraticCurveTo(
      cx + Math.cos(aMid) * 338, cy + Math.sin(aMid) * 338,
      cx + Math.cos(aNext) * 286, cy + Math.sin(aNext) * 286
    );
    ctx.stroke();
  }

  // 3. 精细 60 分香槟金铁道式分钟刻度环
  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2;
    const isHour = m % 5 === 0;
    ctx.strokeStyle = isHour ? '#f4d98c' : 'rgba(228, 198, 126, 0.72)';
    ctx.lineWidth = isHour ? 6.5 : 2.6;
    const r0 = isHour ? 450 : 460;
    const r1 = 482;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // 4. 罗马数字统一由 3D 立体 build3DRomanNumerals 呈现（删除 2D 平面文字彻底杜绝视差双影！）
  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/* ============================================================================
 * 高精度程序化 3D 组件构造器（真轮齿 ExtrudeGeometry 齿轮、3D 罗马数字、巴洛克金针、
 * 宝瓶石栏杆、尖拱石廊、分形山峰、橘猫、白鸽）
 * ============================================================================ */

/** 一体化真轮齿 ExtrudeGeometry 黄铜巨型齿轮（单段闭合梯形齿廓 + 扇形镂空轮辐 + 车旋轴毂 + 铆钉） */
function createBrassGear(THREE, tracker, {
  radius = 1.6,
  teeth = 16,
  thickness = 0.24,
  spokes = 6,
  brassMat,
  darkBrassMat,
  rivetMat,
}) {
  const g = new THREE.Group();
  const safeTeeth = Math.max(8, Math.round(teeth));
  const pitch = (2 * Math.PI * radius) / safeTeeth;
  const addendum = Math.min(0.15, pitch * 0.25);
  const dedendum = Math.min(0.13, pitch * 0.23);
  const tipR = radius + addendum;
  const rootR = Math.max(0.22, radius - dedendum);
  const rimWidth = Math.max(0.18, radius * 0.145);
  const holeOuterR = Math.max(0.18, rootR - rimWidth);
  const hubR = Math.max(0.24, radius * 0.25);
  const holeInnerR = hubR + 0.07;

  // 1. 单段闭合真实立体轮齿 Shape（角度严格递增，绝不自相交）
  const gearShape = new THREE.Shape();
  const step = (Math.PI * 2) / safeTeeth;
  for (let i = 0; i < safeTeeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.30;
    const a3 = a0 + step * 0.56;
    const a4 = a0 + step * 0.70;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) gearShape.moveTo(p0x, p0y);
    else gearShape.lineTo(p0x, p0y);

    gearShape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    gearShape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    gearShape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    gearShape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  gearShape.closePath();

  // 2. 在齿轮内部冲切出多扇哥特弧形镂空窗（形成一体化精密钟表辐条！）
  if (holeOuterR - holeInnerR > 0.18 && spokes >= 3) {
    const slotStep = (Math.PI * 2) / spokes;
    const pad = Math.min(0.20, slotStep * 0.17);
    const arcSegs = 8;
    for (let k = 0; k < spokes; k++) {
      const sA0 = k * slotStep + pad;
      const sA1 = (k + 1) * slotStep - pad;
      if (sA1 - sA0 < 0.14) continue;
      const hole = new THREE.Path();
      // 外弧顺时针（反向绕序）
      for (let s = 0; s <= arcSegs; s++) {
        const a = sA1 - (s / arcSegs) * (sA1 - sA0);
        const hx = Math.cos(a) * holeOuterR;
        const hy = Math.sin(a) * holeOuterR;
        if (s === 0) hole.moveTo(hx, hy);
        else hole.lineTo(hx, hy);
      }
      // 内弧逆时针回归闭合
      for (let s = 0; s <= arcSegs; s++) {
        const a = sA0 + (s / arcSegs) * (sA1 - sA0);
        hole.lineTo(Math.cos(a) * holeInnerR, Math.sin(a) * holeInnerR);
      }
      hole.closePath();
      gearShape.holes.push(hole);
    }
  }

  // 中央主轴穿孔
  const boreR = Math.max(0.08, radius * 0.09);
  const boreHole = new THREE.Path();
  boreHole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
  gearShape.holes.push(boreHole);

  const gearGeo = tracker.geo(new THREE.ExtrudeGeometry(gearShape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: Math.min(0.036, thickness * 0.17),
    bevelSize: Math.min(0.028, pitch * 0.08),
    bevelSegments: 3,
    curveSegments: 18,
  }));
  gearGeo.translate(0, 0, -thickness * 0.5);
  const gearMesh = new THREE.Mesh(gearGeo, brassMat);
  gearMesh.castShadow = true;
  gearMesh.receiveShadow = true;
  g.add(gearMesh);

  // 3. 双面装饰凹槽钢环 + 沉头铆钉圈 + 辐条中段哥特尖棱饰
  const accentR = (rootR + holeOuterR) * 0.5;
  const accentRingF = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(accentR, Math.max(0.026, rimWidth * 0.15), 10, 36)),
    darkBrassMat
  );
  accentRingF.position.z = thickness * 0.54;
  const accentRingB = accentRingF.clone();
  accentRingB.position.z = -thickness * 0.54;
  g.add(accentRingF, accentRingB);

  // 内轮缘香槟金细线环（突出 3A 钟表机芯精密层次）
  const innerRimRingF = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(holeOuterR + 0.015, Math.max(0.014, rimWidth * 0.08), 8, 32)),
    rivetMat
  );
  innerRimRingF.position.z = thickness * 0.55;
  const innerRimRingB = innerRimRingF.clone();
  innerRimRingB.position.z = -thickness * 0.55;
  g.add(innerRimRingF, innerRimRingB);

  const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.054, thickness + 0.10, 8));
  rivetGeo.rotateX(Math.PI * 0.5);
  const spokeGemGeo = tracker.geo(new THREE.OctahedronGeometry(Math.max(0.032, rimWidth * 0.19), 0));
  const rivetCount = Math.max(spokes, 6);
  const spokeMidR = (holeOuterR + holeInnerR) * 0.5;
  for (let i = 0; i < rivetCount; i++) {
    const a = (i / rivetCount) * Math.PI * 2;
    const rv = new THREE.Mesh(rivetGeo, rivetMat);
    rv.position.set(Math.cos(a) * accentR, Math.sin(a) * accentR, 0);
    g.add(rv);
    if (holeOuterR - holeInnerR > 0.22 && i < spokes) {
      const sa = (i / spokes) * Math.PI * 2;
      const sg = new THREE.Mesh(spokeGemGeo, rivetMat);
      sg.scale.set(0.85, 0.85, 0.65);
      sg.position.set(Math.cos(sa) * spokeMidR, Math.sin(sa) * spokeMidR, thickness * 0.52);
      g.add(sg);
    }
  }

  // 4. 车旋多阶法兰轴毂（LatheGeometry）与六角锁定大螺帽
  const hubProfile = [
    new THREE.Vector2(boreR, -thickness * 0.78),
    new THREE.Vector2(hubR * 0.92, -thickness * 0.78),
    new THREE.Vector2(hubR * 1.05, -thickness * 0.52),
    new THREE.Vector2(hubR * 1.05, thickness * 0.52),
    new THREE.Vector2(hubR * 0.88, thickness * 0.76),
    new THREE.Vector2(hubR * 0.62, thickness * 0.86),
    new THREE.Vector2(boreR, thickness * 0.86),
  ];
  const hubGeo = tracker.geo(new THREE.LatheGeometry(hubProfile, 16));
  hubGeo.rotateX(Math.PI * 0.5);
  const hub = new THREE.Mesh(hubGeo, darkBrassMat);

  const nut = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(hubR * 0.52, hubR * 0.55, thickness * 2.05, 6)),
    rivetMat
  );
  nut.rotation.x = Math.PI * 0.5;
  g.add(hub, nut);

  return g;
}

/** 构建 12 方位纯几何 3D 立体鎏金菱形与倒角刻度条时标环（零罗马字母数字，庄严清晰） */
function build3DRomanNumerals(THREE, tracker, { radius = 2.94, zPos = 0.14, darkMat, goldMat }) {
  const ring = new THREE.Group();
  const depth = 0.058;

  // 四主正点（12/3/6/9）：双层立体鎏金菱形 + 内嵌棱钻 + 侧翼菱尖 + 深古铜衬底
  const cardinalOuterShape = new THREE.Shape();
  cardinalOuterShape.moveTo(0, 0.28);
  cardinalOuterShape.lineTo(0.14, 0);
  cardinalOuterShape.lineTo(0, -0.28);
  cardinalOuterShape.lineTo(-0.14, 0);
  cardinalOuterShape.closePath();
  const cardinalBackGeo = tracker.geo(new THREE.ExtrudeGeometry(cardinalOuterShape, {
    depth: depth * 0.55,
    bevelEnabled: false,
  }));
  cardinalBackGeo.center();

  const cardinalGoldShape = new THREE.Shape();
  cardinalGoldShape.moveTo(0, 0.25);
  cardinalGoldShape.lineTo(0.115, 0);
  cardinalGoldShape.lineTo(0, -0.25);
  cardinalGoldShape.lineTo(-0.115, 0);
  cardinalGoldShape.closePath();
  const cardinalGoldGeo = tracker.geo(new THREE.ExtrudeGeometry(cardinalGoldShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  cardinalGoldGeo.center();

  const cardinalPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  const cardinalSideDotGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));

  // 其余 8 正点：立体鎏金倒角刻度棒 + 外端菱形饰钉 + 深古铜衬底
  const batonBackGeo = tracker.geo(new THREE.BoxGeometry(0.088, 0.44, depth * 0.55));
  const batonGoldGeo = tracker.geo(new THREE.BoxGeometry(0.068, 0.41, depth));
  const batonCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.044, 0));

  for (let i = 0; i < 12; i++) {
    const ang = Math.PI * 0.5 - (i / 12) * Math.PI * 2; // 12点在正顶 +Y
    const holder = new THREE.Group();
    holder.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, zPos);
    holder.rotation.z = ang - Math.PI * 0.5; // 沿径向优雅辐射

    if (i % 3 === 0) {
      const bk = new THREE.Mesh(cardinalBackGeo, darkMat);
      bk.position.z = -0.022;
      const fg = new THREE.Mesh(cardinalGoldGeo, goldMat);
      const pin = new THREE.Mesh(cardinalPinGeo, goldMat);
      pin.scale.set(0.9, 1.4, 0.75);
      pin.position.z = depth * 0.55;
      holder.add(bk, fg, pin);
      if (i === 0) {
        // 12 点主方位左右对称双小菱星强调顶冠
        const dotL = new THREE.Mesh(cardinalSideDotGeo, goldMat);
        dotL.position.set(-0.19, 0.04, 0.01);
        const dotR = new THREE.Mesh(cardinalSideDotGeo, goldMat);
        dotR.position.set(0.19, 0.04, 0.01);
        holder.add(dotL, dotR);
        holder.scale.setScalar(1.12);
      } else {
        holder.scale.setScalar(1.04);
      }
    } else {
      const bk = new THREE.Mesh(batonBackGeo, darkMat);
      bk.position.z = -0.022;
      const fg = new THREE.Mesh(batonGoldGeo, goldMat);
      const cap = new THREE.Mesh(batonCapGeo, goldMat);
      cap.position.set(0, 0.22, 0.012);
      holder.add(bk, fg, cap);
    }
    ring.add(holder);
  }
  return ring;
}

/** 真 3D 实心鎏金巴洛克镂空指针（带立体中脊倒角与哥特雕花，彻底去除廉价黑描边！） */
function createBaroqueClockHand(THREE, tracker, {
  length = 2.6,
  tailLen = 0.65,
  maxW = 0.24,
  thickness = 0.058,
  isHour = false,
  bronzeMat,
  goldMat,
}) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, -tailLen);
  shape.quadraticCurveTo(maxW * 0.78, -tailLen * 0.52, maxW * 0.38, -tailLen * 0.12);
  shape.quadraticCurveTo(maxW * 0.90, 0.10, maxW * 0.48, length * 0.28);
  shape.quadraticCurveTo(maxW * 1.05, length * 0.56, maxW * 0.32, length * 0.78);
  shape.lineTo(maxW * 0.58, length * 0.80);
  shape.quadraticCurveTo(maxW * 0.20, length * 0.92, 0, length);
  shape.quadraticCurveTo(-maxW * 0.20, length * 0.92, -maxW * 0.58, length * 0.80);
  shape.lineTo(-maxW * 0.32, length * 0.78);
  shape.quadraticCurveTo(-maxW * 1.05, length * 0.56, -maxW * 0.48, length * 0.28);
  shape.quadraticCurveTo(-maxW * 0.90, 0.10, -maxW * 0.38, -tailLen * 0.12);
  shape.quadraticCurveTo(-maxW * 0.78, -tailLen * 0.52, 0, -tailLen);
  shape.closePath();

  // 哥特镂空菱眼与尾环眼
  const mainHole = new THREE.Path();
  const hy0 = length * 0.42;
  const hy1 = length * 0.67;
  const hw = maxW * 0.44;
  mainHole.moveTo(0, hy0);
  mainHole.lineTo(-hw, (hy0 + hy1) * 0.5);
  mainHole.lineTo(0, hy1);
  mainHole.lineTo(hw, (hy0 + hy1) * 0.5);
  mainHole.closePath();
  shape.holes.push(mainHole);

  const tailHole = new THREE.Path();
  tailHole.absarc(0, -tailLen * 0.44, maxW * 0.24, 0, Math.PI * 2, true);
  shape.holes.push(tailHole);

  // 真 3D 倒角实心鎏金主针体（无黑色廉价描边！）
  const mainGeo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 20,
  }));
  mainGeo.translate(0, 0, -thickness * 0.5);
  const mainMesh = new THREE.Mesh(mainGeo, goldMat);
  mainMesh.castShadow = true;
  g.add(mainMesh);

  // 立体中脊倒角棱条（沿针轴隆起的四面棱脊，受光后自然分出明暗双坡面！）
  const ridgeLow = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.014, 0.042, length * 0.36, 4)),
    bronzeMat
  );
  ridgeLow.rotation.y = Math.PI * 0.25;
  ridgeLow.position.set(0, length * 0.20, thickness * 0.58);
  const ridgeTip = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(maxW * 0.24, length * 0.26, 4)),
    goldMat
  );
  ridgeTip.rotation.y = Math.PI * 0.25;
  ridgeTip.position.set(0, length * 0.86, thickness * 0.52);
  g.add(ridgeLow, ridgeTip);

  // 时针镂空星环 / 分针月桂星花雕饰
  const ornamentR = isHour ? maxW * 0.70 : maxW * 0.80;
  const ornament = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(ornamentR, 0.026, 10, 24)),
    goldMat
  );
  ornament.position.set(0, length * (isHour ? 0.54 : 0.74), thickness * 0.65);
  g.add(ornament);

  return g;
}

/** 构造哥特尖拱镂空石廊单跨（ExtrudeGeometry 尖拱 + 四叶草镂空窗花 + 簇柱） */
function createOpenworkGothicBay(THREE, tracker, {
  width = 2.4,
  height = 3.25,
  frameW = 0.24,
  depth = 0.34,
  stoneMat,
  trimMat,
  goldMat,
}) {
  const g = new THREE.Group();
  const innerHalf = width * 0.5 - frameW;
  const outerHalf = width * 0.5;
  const springY = height * 0.56;
  const outerApex = height;
  const innerApex = height - frameW * 1.12;

  const archShape = new THREE.Shape();
  archShape.moveTo(-outerHalf, 0);
  archShape.lineTo(-outerHalf, springY);
  archShape.quadraticCurveTo(-outerHalf, springY + (outerApex - springY) * 0.62, 0, outerApex);
  archShape.quadraticCurveTo(outerHalf, springY + (outerApex - springY) * 0.62, outerHalf, springY);
  archShape.lineTo(outerHalf, 0);
  archShape.lineTo(innerHalf, 0);
  archShape.lineTo(innerHalf, springY);
  archShape.quadraticCurveTo(innerHalf, springY + (innerApex - springY) * 0.62, 0, innerApex);
  archShape.quadraticCurveTo(-innerHalf, springY + (innerApex - springY) * 0.62, -innerHalf, springY);
  archShape.lineTo(-innerHalf, 0);
  archShape.closePath();

  const archGeo = tracker.geo(new THREE.ExtrudeGeometry(archShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  archGeo.translate(0, 0, -depth * 0.5);
  const archMesh = new THREE.Mesh(archGeo, trimMat);
  archMesh.castShadow = true;
  g.add(archMesh);

  // 拱心四叶草镂空窗花圆环 + 中细石棂
  const oculusR = Math.min(innerHalf * 0.36, (innerApex - springY) * 0.32);
  const oculusY = springY + (innerApex - springY) * 0.44;
  const ocRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(oculusR, 0.034, 8, 20)), stoneMat);
  ocRing.position.set(0, oculusY, 0);
  g.add(ocRing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const cusp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(oculusR * 0.36, 0.022, 6, 12)), trimMat);
    cusp.position.set(Math.cos(a) * oculusR * 0.48, oculusY + Math.sin(a) * oculusR * 0.48, 0);
    g.add(cusp);
  }

  const keyGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), goldMat);
  keyGem.position.set(0, (outerApex + innerApex) * 0.5, depth * 0.52);
  g.add(keyGem);

  return g;
}

/** 程序化分形起伏雪峰山脉构造器（多层脊噪声 Ridge-Noise 顶点地形 + 大气散射雪线晚霞 Shader，彻底告别 6 边圆锥！） */
function createFractalMountainRange(THREE, tracker, {
  width = 186,
  height = 34,
  segsX = 96,
  segsY = 20,
  seed = 1.0,
  baseCol = 0x3b486b,
  snowCol = 0xf4ece6,
  ridgeAmp = 14.5,
}) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const elevArr = new Float32Array(pos.count);

  const ridgeNoise = (x, s) => {
    const n1 = 1.0 - Math.abs(Math.sin(x * 0.048 + s * 1.7));
    const n2 = 1.0 - Math.abs(Math.sin(x * 0.115 - s * 2.3 + 0.8));
    const n3 = 1.0 - Math.abs(Math.cos(x * 0.245 + s * 3.1));
    const n4 = Math.sin(x * 0.51 + s * 5.2) * 0.5 + 0.5;
    return n1 * n1 * 0.52 + n2 * n2 * 0.28 + n3 * 0.14 + n4 * 0.06;
  };

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vNorm = (vy + height * 0.5) / height; // 0 = 底, 1 = 山脊顶线
    const edgeFade = Math.sin(Math.max(0, Math.min(1, (vx + width * 0.5) / width)) * Math.PI);
    const rProfile = ridgeNoise(vx, seed) * (0.45 + 0.55 * Math.pow(edgeFade, 0.55));

    // 山体上部雕刻出陡峭七峰分形脊线，向前后产生真实山谷凹凸起伏
    const peakLift = (rProfile - 0.35) * ridgeAmp * Math.pow(vNorm, 1.35);
    const cragZ = Math.sin(vx * 0.14 + vy * 0.22 + seed) * 2.4 * vNorm
      + Math.cos(vx * 0.31 - vy * 0.18) * 1.15 * vNorm;
    pos.setY(i, vy + peakLift);
    pos.setZ(i, cragZ);

    const elev = Math.max(0, Math.min(1, vNorm * 0.72 + rProfile * 0.42));
    elevArr[i] = elev;
    cols[i * 3] = elev;
    cols[i * 3 + 1] = rProfile;
    cols[i * 3 + 2] = vNorm;
  }
  pos.needsUpdate = true;
  geo.setAttribute('aElev', new THREE.BufferAttribute(elevArr, 1));
  geo.setAttribute('aMask', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.FrontSide,
    uniforms: {
      uBaseCol: { value: new THREE.Color(baseCol) },
      uSnowCol: { value: new THREE.Color(snowCol) },
      uSunRimCol: { value: new THREE.Color(0xffc082) },
      uMistCol: { value: new THREE.Color(0x9fb3d4) },
      uSunRimAmt: { value: 0.55 },
    },
    vertexShader: /* glsl */ `
      attribute float aElev;
      attribute vec3 aMask;
      varying float vElev;
      varying vec3 vMask;
      varying vec3 vNorm;
      void main() {
        vElev = aElev;
        vMask = aMask;
        vNorm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseCol;
      uniform vec3 uSnowCol;
      uniform vec3 uSunRimCol;
      uniform vec3 uMistCol;
      uniform float uSunRimAmt;
      varying float vElev;
      varying vec3 vMask;
      varying vec3 vNorm;
      void main() {
        vec3 L = normalize(vec3(0.45, 0.65, 0.55));
        float ndl = max(0.0, dot(normalize(vNorm), L));
        float snowMask = smoothstep(0.62, 0.88, vElev + ndl * 0.14);
        vec3 rock = uBaseCol * (0.68 + ndl * 0.55);
        vec3 col = mix(rock, uSnowCol, snowMask);
        // 山脊向阳晚霞金边
        col += uSunRimCol * pow(ndl, 2.2) * smoothstep(0.45, 0.95, vMask.z) * uSunRimAmt;
        // 山麓云海大气透视融雾
        float mist = smoothstep(0.36, 0.0, vMask.z);
        col = mix(col, uMistCol, mist * 0.85);
        float alpha = smoothstep(0.0, 0.08, vMask.z);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  return { mesh: new THREE.Mesh(geo, mat), mat };
}

/** 3A 毛绒蜷卧/揣手晒太阳橘猫模型（Cat Loaf：柔和曲线高细分身躯 + 收拢揣手白爪 + 蓬松绕身长尾 + 立体三角耳与耳毛簇 + 暖绒哑光贴图！） */
function createClocktowerOrangeCat(THREE, tracker) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const furTex = createCatFurTex(THREE, tracker);
  // 暖绒哑光 PBR（roughness: 0.90, metalness: 0.0 — 彻底告别高光塑料鸡蛋！）
  const furMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: furTex ? 0xffffff : 0xe49248,
    map: furTex,
    roughness: 0.90,
    metalness: 0.0,
  }));
  const furSoftMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6974e,
    roughness: 0.90,
    metalness: 0.0,
  }));
  const stripeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb95f24,
    roughness: 0.92,
    metalness: 0.0,
  }));
  const creamMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5e6,
    roughness: 0.92,
    metalness: 0.0,
  }));
  const pinkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4a8b6,
    roughness: 0.76,
    metalness: 0.0,
  }));
  const eyeAmberMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf0a01c,
    emissive: 0x8f4c06,
    emissiveIntensity: 0.22,
    roughness: 0.12,
    clearcoat: 0.9,
  }));
  const pupilMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x161c28 }));
  const shineMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.78,
  }));
  const whiskerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8e7cf, roughness: 0.75 }));
  const bellMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdfc06e, roughness: 0.30, metalness: 0.84 }));

  // 1. 高细分柔和曲线蜷卧面包身躯（Cat Loaf：圆润饱满贴靠软垫 y = 0，自然颈背弧线 + 收拢后臀！）
  const loafGeo = tracker.geo(new THREE.SphereGeometry(0.32, 32, 24));
  const loafPos = loafGeo.attributes.position;
  for (let i = 0; i < loafPos.count; i++) {
    let x = loafPos.getX(i);
    let y = loafPos.getY(i);
    let z = loafPos.getZ(i);
    // 纵向舒展为慵懒趴卧曲线，底部温柔压平贴紧软垫，背部自然弓起
    x *= 1.32;
    z *= 0.94;
    if (y < 0) {
      y *= 0.56;
    } else {
      const arch = Math.cos(x * 2.2) * 0.045;
      y = y * 0.88 + Math.max(0, arch);
    }
    // 后臀圆润饱满，前肩温柔收窄衔接脖颈
    if (x > 0) {
      z *= 1.0 + x * 0.26;
      y += x * 0.06;
    } else {
      z *= 1.0 + x * 0.14;
    }
    loafPos.setXYZ(i, x, y, z);
  }
  loafGeo.computeVertexNormals();
  const torso = new THREE.Mesh(loafGeo, furMat);
  torso.position.set(0.02, 0.18, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // 温柔奶油白肚皮底绒 + 自然过渡颈背连接部（无生硬拼接缝！）
  const chestRuff = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.18, 20, 16)), creamMat);
  chestRuff.scale.set(0.95, 0.82, 0.88);
  chestRuff.position.set(-0.24, 0.17, 0.04);
  bodyPivot.add(chestRuff);

  const neckBridge = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.17, 20, 16)), furSoftMat);
  neckBridge.scale.set(1.02, 0.92, 0.92);
  neckBridge.position.set(-0.26, 0.29, 0.03);
  bodyPivot.add(neckBridge);

  // 2. 揣在胸前的两只奶油白手套肉垫前爪（Cat Loaf 揣手姿态！投喂时俏皮扬起！）
  const frontPaws = [];
  const pawGeo = tracker.geo(new THREE.SphereGeometry(0.088, 16, 12));
  [
    { x: -0.30, y: 0.068, z:  0.115, ry:  0.32 },
    { x: -0.24, y: 0.068, z: -0.095, ry: -0.24 },
  ].forEach((lp) => {
    const pawG = new THREE.Group();
    pawG.position.set(lp.x, lp.y, lp.z);
    pawG.rotation.y = lp.ry;
    const arm = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.078, 14, 10)), furSoftMat);
    arm.scale.set(1.32, 0.68, 0.88);
    arm.position.set(0.05, 0.02, 0);
    const mitten = new THREE.Mesh(pawGeo, creamMat);
    mitten.scale.set(1.18, 0.62, 0.92);
    mitten.position.set(-0.04, -0.01, 0.01);
    pawG.add(arm, mitten);
    bodyPivot.add(pawG);
    frontPaws.push(pawG);
  });

  //  tucked 后大腿柔和曲线包边
  [-1, 1].forEach((side) => {
    const haunch = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.175, 18, 14)), furSoftMat);
    haunch.scale.set(1.22, 0.72, 0.78);
    haunch.position.set(0.20, 0.13, side * 0.17);
    bodyPivot.add(haunch);
  });

  // 颈间皇家蓝丝带项圈 + 迷你古铜金铃铛
  const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.020, 10, 24)), ribbonMat);
  collar.position.set(-0.27, 0.30, 0.04);
  collar.rotation.set(Math.PI * 0.44, 0.25, 0.28);
  const bell = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 12, 10)), bellMat);
  bell.position.set(-0.34, 0.24, 0.15);
  bodyPivot.add(collar, bell);

  // 3. 高细分软萌虎斑猫头（独立 Pivot，自然微歪晒太阳）
  const headPivot = new THREE.Group();
  headPivot.position.set(-0.34, 0.40, 0.06);
  bodyPivot.add(headPivot);

  // 柔和腮帮曲线头型（高细分 28×22 球体微塑形，告别生硬圆球）
  const headGeo = tracker.geo(new THREE.SphereGeometry(0.225, 28, 22));
  const hPos = headGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i);
    let y = hPos.getY(i);
    let z = hPos.getZ(i);
    // 略扁圆猫脸 + 柔和饱满双颊
    y *= 0.90;
    x *= 1.05;
    if (y < 0.02) {
      x *= 1.06;
      z *= 1.03;
    }
    hPos.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();
  const head = new THREE.Mesh(headGeo, furMat);
  head.castShadow = true;
  headPivot.add(head);

  // 奶油白圆润嘴肉垫与柔软小下巴
  const muzzleL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056, 14, 12)), creamMat);
  muzzleL.scale.set(1.06, 0.84, 0.84);
  muzzleL.position.set(-0.132, -0.048, 0.178);
  const muzzleR = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056, 14, 12)), creamMat);
  muzzleR.scale.set(1.06, 0.84, 0.84);
  muzzleR.position.set(-0.068, -0.048, 0.206);
  const chin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.046, 12, 10)), creamMat);
  chin.scale.set(1.08, 0.72, 0.82);
  chin.position.set(-0.098, -0.086, 0.178);
  headPivot.add(muzzleL, muzzleR, chin);

  // 额头 M 字温柔虎斑绒纹
  [-0.042, 0, 0.042].forEach((oz, i) => {
    const brow = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.011, 0.052, 4, 8)), stripeMat);
    brow.position.set(-0.075, 0.155 + (i === 1 ? 0.008 : 0), 0.11 + oz);
    brow.rotation.z = Math.PI * 0.5 + (i - 1) * 0.24;
    brow.rotation.y = 0.50;
    headPivot.add(brow);
  });

  // 温暖琥珀大眼 + 杏仁眼线 + 竖瞳 + 晶亮高光
  [
    { pos: [-0.180, 0.032, 0.136], rotY: -0.78 },
    { pos: [-0.020, 0.032, 0.218], rotY: -0.22 },
  ].forEach(({ pos, rotY }) => {
    const eyeG = new THREE.Group();
    eyeG.position.set(pos[0], pos[1], pos[2]);
    eyeG.rotation.y = rotY;
    const iris = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.050, 14, 12)), eyeAmberMat);
    iris.scale.set(0.98, 0.92, 0.54);
    const pupil = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 10, 8)), pupilMat);
    pupil.scale.set(0.50, 1.08, 0.56);
    pupil.position.z = 0.022;
    const glint = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.013, 8, 6)), shineMat);
    glint.position.set(0.015, 0.016, 0.036);
    eyeG.add(iris, pupil, glint);
    headPivot.add(eyeG);
  });

  // 娇小珊瑚粉小鼻 + 温柔微笑「ω」嘴线 + 纤细外展胡须
  const nose = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 10, 8)), pinkMat);
  nose.scale.set(1.15, 0.85, 0.85);
  nose.position.set(-0.106, -0.018, 0.214);
  headPivot.add(nose);

  const mouthSmileL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.0055, 6, 12, Math.PI)), stripeMat);
  mouthSmileL.position.set(-0.130, -0.044, 0.198);
  mouthSmileL.rotation.set(0, -0.48, Math.PI);
  const mouthSmileR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.0055, 6, 12, Math.PI)), stripeMat);
  mouthSmileR.position.set(-0.084, -0.044, 0.218);
  mouthSmileR.rotation.set(0, -0.48, Math.PI);
  headPivot.add(mouthSmileL, mouthSmileR);

  const whiskerGeo = tracker.geo(new THREE.CylinderGeometry(0.0022, 0.0012, 0.098, 5));
  whiskerGeo.rotateZ(Math.PI * 0.5);
  [-1, 1].forEach((side) => {
    [-0.015, 0.012].forEach((wy, wi) => {
      const wh = new THREE.Mesh(whiskerGeo, whiskerMat);
      const baseX = side < 0 ? -0.184 : -0.022;
      const baseZ = side < 0 ? 0.174 : 0.226;
      wh.position.set(baseX + side * 0.034, -0.046 + wy, baseZ + side * 0.016);
      wh.rotation.y = -0.45 + side * 0.18;
      wh.rotation.z = side * (wi === 0 ? -0.10 : 0.08);
      headPivot.add(wh);
    });
  });

  // 立体三角猫耳（光滑圆润外耳廓 + 粉嫩耳窝 + 蓬松奶白耳毛簇！）
  const earShape = new THREE.Shape();
  earShape.moveTo(-0.078, 0);
  earShape.quadraticCurveTo(-0.068, 0.10, 0, 0.175);
  earShape.quadraticCurveTo(0.068, 0.10, 0.078, 0);
  earShape.closePath();
  const earOuterGeo = tracker.geo(new THREE.ExtrudeGeometry(earShape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 14,
  }));
  earOuterGeo.translate(0, 0, -0.017);

  const earInnerShape = new THREE.Shape();
  earInnerShape.moveTo(-0.046, 0.015);
  earInnerShape.quadraticCurveTo(-0.038, 0.085, 0, 0.128);
  earInnerShape.quadraticCurveTo(0.038, 0.085, 0.046, 0.015);
  earInnerShape.closePath();
  const earInnerGeo = tracker.geo(new THREE.ExtrudeGeometry(earInnerShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 10,
  }));

  const tuftGeo = tracker.geo(new THREE.ConeGeometry(0.016, 0.056, 6));
  const buildEar = (pos, rot) => {
    const eg = new THREE.Group();
    eg.position.set(pos[0], pos[1], pos[2]);
    eg.rotation.set(rot[0], rot[1], rot[2]);
    const outer = new THREE.Mesh(earOuterGeo, furSoftMat);
    const inner = new THREE.Mesh(earInnerGeo, pinkMat);
    inner.position.set(0, 0.004, 0.022);
    // 蓬松耳内绒毛簇 + 耳尖小撮绒毛
    const tuftIn1 = new THREE.Mesh(tuftGeo, creamMat);
    tuftIn1.position.set(-0.024, 0.052, 0.034);
    tuftIn1.rotation.z = -0.52;
    const tuftIn2 = new THREE.Mesh(tuftGeo, creamMat);
    tuftIn2.position.set(0.024, 0.052, 0.034);
    tuftIn2.rotation.z = 0.52;
    const tipTuft = new THREE.Mesh(tuftGeo, creamMat);
    tipTuft.scale.set(0.7, 0.65, 0.7);
    tipTuft.position.set(0, 0.195, 0);
    eg.add(outer, inner, tuftIn1, tuftIn2, tipTuft);
    return eg;
  };
  const earL = buildEar([-0.125, 0.155, -0.045], [-0.14, -0.52, 0.24]);
  const earR = buildEar([ 0.068, 0.155,  0.075], [ 0.12, -0.18, -0.22]);
  headPivot.add(earL, earR);

  // 4. 蓬松绕身长尾（平滑 CatmullRomCurve3 柔和绕过身侧并搭在前缘软垫上，彻底告别硬直香肠棍！）
  const tailBase = new THREE.Group();
  tailBase.position.set(0.36, 0.10, 0.02);
  bodyPivot.add(tailBase);

  const tailCurveMain = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0,  0.04, 0.0),
    new THREE.Vector3(0.14, 0.02, 0.18),
    new THREE.Vector3(0.06, 0.01, 0.34),
    new THREE.Vector3(-0.14, 0.00, 0.36),
  ]);
  const tailMainMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(tailCurveMain, 24, 0.056, 12, false)),
    furMat
  );
  tailMainMesh.castShadow = true;
  tailBase.add(tailMainMesh);

  // 尾尖独立柔和摆动段（带蓬松奶白毛球尾尖）
  const tailTipPivot = new THREE.Group();
  tailTipPivot.position.set(-0.14, 0.0, 0.36);
  const tailTipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.12, 0.01, -0.02),
    new THREE.Vector3(-0.22, 0.03, -0.06),
  ]);
  const tailTipMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(tailTipCurve, 12, 0.046, 10, false)),
    furSoftMat
  );
  const tailJoint = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 12, 10)), furSoftMat);
  const tailWhiteTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.050, 12, 10)), creamMat);
  tailWhiteTip.scale.set(1.22, 0.92, 0.92);
  tailWhiteTip.position.set(-0.23, 0.032, -0.065);
  tailTipPivot.add(tailJoint, tailTipMesh, tailWhiteTip);
  tailBase.add(tailTipPivot);

  return {
    root,
    bodyPivot,
    headPivot,
    earL,
    earR,
    frontPaws,
    tailBase,
    tailSegs: [tailTipPivot],
  };
}

/** 精致 3D 流线白鸽构造器（LatheGeometry 优雅流线身躯 + 分片翼羽与展翅弧度 + 停栖小脚爪，彻底告别粉色肥皂飞艇！） */
function createPigeon(THREE, tracker, bodyMat, wingTipMat, beakMat, { perched = false } = {}) {
  const g = new THREE.Group();

  // 1. 优雅流线型飞鸟躯干（LatheGeometry 饱满胸腹自然收束至尾根）
  const bodyProfile = [
    new THREE.Vector2(0.004, -0.22),
    new THREE.Vector2(0.048, -0.16),
    new THREE.Vector2(0.092, -0.06),
    new THREE.Vector2(0.118,  0.04),
    new THREE.Vector2(0.106,  0.13),
    new THREE.Vector2(0.064,  0.19),
    new THREE.Vector2(0.004,  0.22),
  ];
  const bodyGeo = tracker.geo(new THREE.LatheGeometry(bodyProfile, 16));
  bodyGeo.rotateX(Math.PI * 0.5);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.scale.set(0.92, 0.86, 1.15);
  body.castShadow = true;
  g.add(body);

  // 修长微曲脖颈 + 灵动圆润鸽首 + 黑色小眼珠 + 精致象牙金尖喙
  const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.064, 0.13, 12)), bodyMat);
  neck.position.set(0, 0.09, 0.17);
  neck.rotation.x = 0.24;
  const head = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.066, 14, 12)), bodyMat);
  head.scale.set(0.92, 0.94, 1.08);
  head.position.set(0, 0.16, 0.205);
  const beak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.017, 0.062, 6)), beakMat);
  beak.rotation.x = Math.PI * 0.54;
  beak.position.set(0, 0.152, 0.285);
  const eyeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x161b26 }));
  const eyeGeo = tracker.geo(new THREE.SphereGeometry(0.011, 8, 6));
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat); eyeL.position.set(-0.052, 0.172, 0.232);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat); eyeR.position.set( 0.052, 0.172, 0.232);
  g.add(neck, head, beak, eyeL, eyeR);

  // 分片扇形尾羽（5 片交叠流线尾羽）
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.01, -0.22);
  const tailFeatherGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.010, 0.24));
  for (let i = -2; i <= 2; i++) {
    const tf = new THREE.Mesh(tailFeatherGeo, i === 0 ? bodyMat : wingTipMat);
    tf.position.set(i * 0.022, -Math.abs(i) * 0.004, -0.10);
    tf.rotation.y = i * 0.14;
    tf.rotation.x = 0.10;
    tailGroup.add(tf);
  }
  g.add(tailGroup);

  // 2. 分片翼羽与展翅弧度双翼（内翼弓面 + 5 片扇形错落初级飞羽！）
  const covertShape = new THREE.Shape();
  covertShape.moveTo(0, 0.07);
  covertShape.quadraticCurveTo(0.18, 0.12, 0.34, 0.04);
  covertShape.quadraticCurveTo(0.24, -0.09, 0, -0.08);
  covertShape.closePath();
  const covertGeo = tracker.geo(new THREE.ExtrudeGeometry(covertShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 1,
    curveSegments: 10,
  }));
  covertGeo.rotateX(Math.PI * 0.5);

  const primaryFeatherGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.008, 0.044));

  function buildWing(side) {
    const wg = new THREE.Group();
    wg.position.set(side * 0.078, 0.045, 0.02);
    const cov = new THREE.Mesh(covertGeo, bodyMat);
    if (side < 0) cov.scale.x = -1;
    cov.rotation.z = side * 0.10; // 自然展翅上拱弧度
    wg.add(cov);

    // 5 片分叉展开的优雅初级飞羽（外长内短，层次分明！）
    for (let f = 0; f < 5; f++) {
      const feather = new THREE.Mesh(primaryFeatherGeo, f >= 3 ? wingTipMat : bodyMat);
      const frac = f / 4;
      const fx = side * (0.26 + (1 - frac) * 0.14);
      const fy = 0.025 - frac * 0.018;
      const fz = 0.04 - frac * 0.12;
      feather.scale.x = 1.15 - frac * 0.25;
      feather.position.set(fx, fy, fz);
      feather.rotation.y = side * (-0.18 - frac * 0.26);
      feather.rotation.z = side * (0.14 - frac * 0.06);
      wg.add(feather);
    }
    return wg;
  }

  const wingL = buildWing(-1);
  const wingR = buildWing(1);

  // 停栖态专用：贴合身侧收拢的流线折翼（起飞时自动隐藏折翼、展开飞翼！）
  const foldedWings = new THREE.Group();
  [-1, 1].forEach((side) => {
    const fw = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 12, 10)), wingTipMat);
    fw.scale.set(0.38, 0.62, 1.55);
    fw.position.set(side * 0.088, 0.02, -0.02);
    fw.rotation.y = side * -0.14;
    foldedWings.add(fw);
  });

  // 精致珊瑚粉停栖双脚爪（精准触地 y = -0.165）
  const footMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd98a7c, roughness: 0.72 }));
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.007, 0.095, 6));
  const toeGeo = tracker.geo(new THREE.BoxGeometry(0.016, 0.008, 0.055));
  const feetGroup = new THREE.Group();
  [-0.036, 0.036].forEach((fx) => {
    const lg = new THREE.Mesh(legGeo, footMat);
    lg.position.set(fx, -0.115, 0.01);
    const toe = new THREE.Mesh(toeGeo, footMat);
    toe.position.set(fx, -0.162, 0.028);
    feetGroup.add(lg, toe);
  });

  wingL.visible = !perched;
  wingR.visible = !perched;
  foldedWings.visible = !!perched;
  feetGroup.visible = !!perched;

  g.add(wingL, wingR, foldedWings, feetGroup);
  return { group: g, wingL, wingR, foldedWings, feetGroup };
}

/** 立体 3D 心形几何体（用于投喂橘猫后的粉金爱心光粒！） */
function createHeartGeometry(THREE, tracker) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.14);
  s.bezierCurveTo(-0.18, -0.02, -0.22, 0.16, -0.1, 0.20);
  s.bezierCurveTo(-0.02, 0.22, 0, 0.13, 0, 0.10);
  s.bezierCurveTo(0, 0.13, 0.02, 0.22, 0.1, 0.20);
  s.bezierCurveTo(0.22, 0.16, 0.18, -0.02, 0, -0.14);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geo.center();
  return tracker.geo(geo);
}

/* ============================================================================
 * 场景主入口：buildScene(THREE, ctx)
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 共享 PBR 材质库（高空风化雪青石板拼花地坪 × 雪瓷石材 × 拉丝古铜/香槟黄铜 × 深青铜钢骨）
  const marbleFloorSuite = createPorcelainMarbleFloorSuite(THREE, tracker, 5, 1.5);
  const terraceFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef3fa,
    map: marbleFloorSuite.map,
    ...(marbleFloorSuite.normalMap ? { normalMap: marbleFloorSuite.normalMap, normalScale: new THREE.Vector2(0.78, 0.78) } : {}),
    ...(marbleFloorSuite.roughnessMap ? { roughnessMap: marbleFloorSuite.roughnessMap } : {}),
    roughness: marbleFloorSuite.roughnessMap ? 1.0 : 0.74,
    metalness: 0.04,
    envMapIntensity: 0.64,
  }));

  const ashlarDarkTex = cloneRepeatTex(THREE, tracker, worldTex?.stoneWall?.('dark'), 3, 3, true);
  const ashlarPorcelainTex = cloneRepeatTex(THREE, tracker, worldTex?.stoneWall?.('porcelain'), 2.5, 2.5, true);
  const ashlarWarmTex = cloneRepeatTex(THREE, tracker, worldTex?.stoneWall?.('warm'), 2, 2, true);

  const stoneMainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8e2f0,
    map: ashlarPorcelainTex,
    ...safePbrProps(THREE, tracker, worldTex, 'ashlar', 2.5, 2.5, { bumpScale: 0.032 }),
    roughness: 0.68,
    metalness: 0.05,
  }));
  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xedf3fb,
    ...safePbrProps(THREE, tracker, worldTex, 'marble', 2.2, 2.2, { bumpScale: 0.020 }),
    roughness: 0.44,
    metalness: 0.06,
  }));
  const stoneDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b889e,
    map: ashlarDarkTex,
    ...safePbrProps(THREE, tracker, worldTex, 'ashlar', 3, 3, { bumpScale: 0.036 }),
    roughness: 0.78,
    metalness: 0.06,
  }));
  // 深青铜哥特花窗钢架材质
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a241f,
    ...safePbrProps(THREE, tracker, worldTex, 'iron', 2, 2, { bumpScale: 0.018 }),
    roughness: 0.36,
    metalness: 0.84,
  }));
  // 拉丝香槟黄铜 PBR（metalness: 0.82, roughness: 0.32 — 告别塑料亮橙！）
  const brassBrightMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4b56c,
    emissive: 0x241806,
    emissiveIntensity: 0.07,
    ...safePbrProps(THREE, tracker, worldTex, 'iron', 2, 2, { bumpScale: 0.012 }),
    roughness: 0.32,
    metalness: 0.82,
  }));
  // 拉丝古铜 PBR（metalness: 0.82, roughness: 0.32，低阈值暖铜微自发光防背光死黑）
  const brassAgedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa88648,
    emissive: 0x3a280b,
    emissiveIntensity: 0.12,
    ...safePbrProps(THREE, tracker, worldTex, 'iron', 2, 2, { bumpScale: 0.015 }),
    roughness: 0.32,
    metalness: 0.82,
  }));
  // 深古铜轴承座/锚固支架材质
  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c4429,
    ...safePbrProps(THREE, tracker, worldTex, 'iron', 2, 2, { bumpScale: 0.018 }),
    roughness: 0.38,
    metalness: 0.84,
  }));
  const goldTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeac976,
    emissive: 0x362408,
    emissiveIntensity: 0.12,
    ...safePbrProps(THREE, tracker, worldTex, 'iron', 2, 2, { bumpScale: 0.01 }),
    roughness: 0.26,
    metalness: 0.88,
  }));
  const royalEnamelMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1644a8,
    roughness: 0.16,
    metalness: 0.12,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
  }));

  /* ==========================================================================
   * PASS 1: 精制 — 雪瓷大理石高空观风露台、真 3D 镶嵌黄铜珐琅罗盘、受控晴天防油渍层与低矮石栏
   * ========================================================================== */

  // 1.1 主露台台面（向后延展至 z = -6.7，100% 实心承托落地大窗石槛与青铜窗棂！）
  const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.0, 1.1, 11.4)), terraceFloorMat);
  deck.position.set(0, -0.55, -1.0);
  deck.receiveShadow = true;
  group.add(deck);

  // 露台底部厚重塔身与悬挑哥特斜撑托座
  const towerCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 22.0, 10.0)), stoneDarkMat);
  towerCore.position.set(0, -12.0, -1.1);
  group.add(towerCore);

  const corniceFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.8, 0.36, 0.55)), stoneTrimMat);
  corniceFront.position.set(0, -0.18, 4.48);
  group.add(corniceFront);

  // 受控雨湿反光覆层（向引擎声明已接管 wetGroundOverlay：晴天 weather === 'clear' 严格关闭零油渍！）
  const wetOverlay = typeof H.createWetGroundSheenOverlay === 'function'
    ? H.createWetGroundSheenOverlay(tracker, {
      width: 36,
      depth: 10.5,
      y: 0.017,
      centerX: 0,
      centerZ: 0.2,
      baseWetness: 0.0,
      alwaysWet: false,
      opacity: 0.72,
    })
    : null;
  if (wetOverlay) {
    wetOverlay.userData = wetOverlay.userData || {};
    wetOverlay.userData.isWetGroundOverlay = true;
    wetOverlay.userData.isWetGroundSheenOverlay = true;
    // 交由本场景 update() 按天气精准控制，禁用引擎无条件刷新
    wetOverlay.userData.update = null;
    if (wetOverlay.mesh) wetOverlay.mesh.visible = false;
    group.add(wetOverlay);
  }

  // 主角脚底实时追踪柔和冷灰蓝接触阴影（首帧即稳贴于出生点脚下！）
  const playerShadow = H.createContactShadowDecal(tracker, {
    w: 1.08,
    d: 0.72,
    opacity: 0.36,
    y: 0.011,
    color: 0x223250,
    shape: 'oval',
  });
  playerShadow.position.set(0.0, 0.011, 0.85);
  group.add(playerShadow);

  // 前缘悬挑哥特石托座（Corbels）
  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.56, 1.45, 0.88));
  for (let cx = -16.8; cx <= 16.8; cx += 2.8) {
    const corb = new THREE.Mesh(corbelGeo, stoneMainMat);
    corb.position.set(cx, -0.98, 4.22);
    corb.rotation.x = 0.26;
    group.add(corb);
  }

  // 中央真 3D 镶嵌拉丝黄铜 + 深皇家蓝珐琅浮雕罗盘（中心 (0, 0, -0.05), 半径 2.28m，100% 完整露于前石栏上方！）
  const compassRoot = new THREE.Group();
  compassRoot.position.set(0, 0, -0.05);
  group.add(compassRoot);

  // 外圈雪瓷雕花嵌边石环外缘极细柔和嵌入接触 AO（消除高视角白环轻微贴片感，稳贴于 y=0.0085 低于白环 y=0.010）
  const compOuterAoGeo = tracker.geo(new THREE.RingGeometry(2.30, 2.56, 72));
  compOuterAoGeo.rotateX(-Math.PI * 0.5);
  const compOuterAoMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uColor: { value: new THREE.Color(0x162238) },
    },
    vertexShader: /* glsl */ `
      varying float vR;
      void main() {
        vR = length(position.xz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vR;
      void main() {
        float innerMask = smoothstep(2.305, 2.338, vR);
        float crease = exp(-pow((vR - 2.344) / 0.024, 2.0)) * 0.44;
        float softFalloff = pow(smoothstep(2.545, 2.340, vR), 2.35) * 0.26;
        float alpha = clamp((crease + softFalloff) * innerMask, 0.0, 0.52);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
  const compOuterAo = new THREE.Mesh(compOuterAoGeo, compOuterAoMat);
  compOuterAo.position.y = 0.0085;
  compOuterAo.renderOrder = 1;

  // 外圈雪瓷雕花嵌边石环 + 真 3D 拉丝黄铜外圈
  const compCurbGeo = tracker.geo(new THREE.RingGeometry(2.12, 2.34, 64));
  compCurbGeo.rotateX(-Math.PI * 0.5);
  const compCurb = new THREE.Mesh(compCurbGeo, stoneTrimMat);
  compCurb.position.y = 0.010;
  compCurb.receiveShadow = true;

  const compBrassBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.12, 0.055, 10, 56)), brassBrightMat);
  compBrassBezel.rotation.x = Math.PI * 0.5;
  compBrassBezel.scale.set(1, 1, 0.42);
  compBrassBezel.position.y = 0.018;

  const compInnerBrass = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.72, 0.026, 8, 48)), goldTrimMat);
  compInnerBrass.rotation.x = Math.PI * 0.5;
  compInnerBrass.scale.set(1, 1, 0.45);
  compInnerBrass.position.y = 0.018;

  // 深皇家蓝珐琅星图内盘
  const compassTex = createCompassMedallionTex(THREE, tracker);
  const compassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: compassTex ? 0xffffff : 0x1644a8,
    map: compassTex,
    roughness: 0.18,
    metalness: 0.16,
    clearcoat: 0.88,
    clearcoatRoughness: 0.10,
  }));
  const compassDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.10, 56)), compassMat);
  compassDisc.rotation.x = -Math.PI * 0.5;
  compassDisc.position.y = 0.013;
  compassDisc.receiveShadow = true;

  // 真 3D 浮雕八芒黄铜罗盘星（ExtrudeGeometry 立体倒角星芒！）
  const buildStarShape = (pts, rOut, rIn, rotOff) => {
    const sh = new THREE.Shape();
    for (let i = 0; i < pts * 2; i++) {
      const a = rotOff + (i / (pts * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? rOut : rIn;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    sh.closePath();
    return sh;
  };
  const starMajorGeo = tracker.geo(new THREE.ExtrudeGeometry(buildStarShape(4, 1.66, 0.34, 0), {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.008,
    bevelSegments: 2,
  }));
  starMajorGeo.rotateX(-Math.PI * 0.5);
  const starMajor = new THREE.Mesh(starMajorGeo, goldTrimMat);
  starMajor.position.y = 0.015;

  const starMinorGeo = tracker.geo(new THREE.ExtrudeGeometry(buildStarShape(4, 1.24, 0.26, Math.PI * 0.25), {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.006,
    bevelSegments: 2,
  }));
  starMinorGeo.rotateX(-Math.PI * 0.5);
  const starMinor = new THREE.Mesh(starMinorGeo, brassAgedMat);
  starMinor.position.y = 0.014;

  // 中央立体鎏金太阳浮雕圆脐 + 皇家蓝宝石嵌心
  const compBoss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.026, 24)), goldTrimMat);
  compBoss.position.y = 0.024;
  const compGem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.14, 0.032, 20)), royalEnamelMat);
  compGem.position.y = 0.026;
  compassRoot.add(compOuterAo, compCurb, compBrassBezel, compInnerBrass, compassDisc, starMajor, starMinor, compBoss, compGem);

  // 1.2 观风台前缘：低矮精雕宝瓶石栏杆（z = 3.88, 顶高 0.62m 完整露脚露罗盘！）+ 高细分雪瓷雕花棱晶柱头
  const frontRailZ = 3.88;
  const railBarMat = stoneTrimMat;
  const frontTopRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.6, 0.095, 0.36)), railBarMat);
  frontTopRail.position.set(0, 0.575, frontRailZ);
  frontTopRail.castShadow = true;
  const frontBotRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.6, 0.12, 0.40)), stoneMainMat);
  frontBotRail.position.set(0, 0.06, frontRailZ);
  group.add(frontTopRail, frontBotRail);

  const balusterProfileFront = [
    new THREE.Vector2(0.015, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.088, 0.042),
    new THREE.Vector2(0.064, 0.072),
    new THREE.Vector2(0.050, 0.115),
    new THREE.Vector2(0.088, 0.180),
    new THREE.Vector2(0.098, 0.235),
    new THREE.Vector2(0.076, 0.300),
    new THREE.Vector2(0.046, 0.355),
    new THREE.Vector2(0.060, 0.388),
    new THREE.Vector2(0.050, 0.412),
    new THREE.Vector2(0.082, 0.440),
    new THREE.Vector2(0.086, 0.468),
    new THREE.Vector2(0.015, 0.468),
  ];
  const balusterFrontGeo = tracker.geo(new THREE.LatheGeometry(balusterProfileFront, 16));
  const balusterSideGeo = tracker.geo(new THREE.LatheGeometry(
    balusterProfileFront.map((p) => new THREE.Vector2(p.x * 1.08, p.y * 1.56)),
    16
  ));

  // 严密跨接相邻宝瓶柱的连续哥特小拱券（半径 0.355 使左右拱脚深入相邻宝瓶柱 0.09m，拱顶嵌入顶梁底面 0.53，彻底消灭浮空括号！）
  const miniArchGeo = tracker.geo(new THREE.TorusGeometry(0.355, 0.028, 8, 18, Math.PI));
  const balGoldCollarGeo = tracker.geo(new THREE.TorusGeometry(0.092, 0.011, 6, 16));
  balGoldCollarGeo.rotateX(Math.PI * 0.5);
  for (let rx = -15.6; rx <= 15.6; rx += 0.72) {
    const bal = new THREE.Mesh(balusterFrontGeo, stoneTrimMat);
    bal.position.set(rx, 0.10, frontRailZ);
    bal.castShadow = true;
    const balGold = new THREE.Mesh(balGoldCollarGeo, goldTrimMat);
    balGold.position.set(rx, 0.335, frontRailZ);
    group.add(bal, balGold);
    if (rx + 0.72 <= 15.6) {
      const arch = new THREE.Mesh(miniArchGeo, stoneTrimMat);
      arch.position.set(rx + 0.36, 0.20, frontRailZ);
      group.add(arch);
    }
  }

  // 外扩前缘分节墩柱（[-16.8, -12.0, -7.75, 7.75, 12.0, 16.8] 零劈橘猫尾巴！）+ 倒角柱身、香槟金腰线与 24 面雕花棱晶尖顶
  const lowPostShape = new THREE.Shape();
  lowPostShape.moveTo(-0.20, -0.20);
  lowPostShape.lineTo(0.20, -0.20);
  lowPostShape.lineTo(0.20, 0.20);
  lowPostShape.lineTo(-0.20, 0.20);
  lowPostShape.closePath();
  const lowPostGeo = tracker.geo(new THREE.ExtrudeGeometry(lowPostShape, {
    depth: 0.68,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  lowPostGeo.rotateX(-Math.PI * 0.5);
  const lowPostFootGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.12, 0.54));
  const lowPostBeltGeo = tracker.geo(new THREE.BoxGeometry(0.49, 0.032, 0.49));
  const lowCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.24,  0.0),
    new THREE.Vector2(0.22,  0.055),
    new THREE.Vector2(0.15,  0.115),
    new THREE.Vector2(0.185, 0.185),
    new THREE.Vector2(0.145, 0.255),
    new THREE.Vector2(0.085, 0.325),
    new THREE.Vector2(0.012, 0.410),
  ], 24));
  [-16.8, -12.0, -7.75, 7.75, 12.0, 16.8].forEach((px) => {
    const post = new THREE.Mesh(lowPostGeo, stoneTrimMat);
    post.position.set(px, 0.02, frontRailZ);
    post.castShadow = true;
    const foot = new THREE.Mesh(lowPostFootGeo, stoneMainMat);
    foot.position.set(px, 0.06, frontRailZ);
    const belt = new THREE.Mesh(lowPostBeltGeo, goldTrimMat);
    belt.position.set(px, 0.58, frontRailZ);
    const cap = new THREE.Mesh(lowCapGeo, stoneTrimMat);
    cap.position.set(px, 0.72, frontRailZ);
    group.add(post, foot, belt, cap);
  });

  // 左右两侧边缘：宝瓶石栏杆 + 3 跨连续哥特尖拱镂空石廊（Openwork Gothic Stone Gallery）+ 雕花卷叶角塔
  const crocketGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  [-16.9, 16.9].forEach((sx) => {
    const sideTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.16, 8.8)), stoneTrimMat);
    sideTop.position.set(sx, 0.96, -0.8);
    const sideBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.22, 8.8)), stoneMainMat);
    sideBot.position.set(sx, 0.11, -0.8);
    group.add(sideTop, sideBot);
    for (let sz = -4.6; sz <= 3.0; sz += 0.78) {
      const sb = new THREE.Mesh(balusterSideGeo, stoneTrimMat);
      sb.position.set(sx, 0.18, sz);
      group.add(sb);
    }

    // 宝瓶石栏杆上方：3 跨真正 ExtrudeGeometry 哥特尖拱镂空石廊与镂空冠檐
    const galleryGroup = new THREE.Group();
    galleryGroup.position.set(sx, 1.02, -0.85);
    galleryGroup.rotation.y = sx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    [-2.5, 0.0, 2.5].forEach((bz) => {
      const bay = createOpenworkGothicBay(THREE, tracker, {
        width: 2.5,
        height: 3.15,
        frameW: 0.24,
        depth: 0.34,
        stoneMat: stoneMainMat,
        trimMat: stoneTrimMat,
        goldMat: goldTrimMat,
      });
      bay.position.set(bz, 0, 0);
      galleryGroup.add(bay);
    });
    const galCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.9, 0.22, 0.48)), stoneTrimMat);
    galCornice.position.set(0, 3.24, 0);
    // 镂空石廊顶饰小尖塔垛口
    for (let k = -3; k <= 3; k++) {
      const merlon = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.56, 4)), stoneTrimMat);
      merlon.rotation.y = Math.PI * 0.25;
      merlon.position.set(k * 1.25, 3.62, 0);
      galleryGroup.add(merlon);
    }
    galleryGroup.add(galCornice);
    group.add(galleryGroup);

    // 远角巍峨哥特尖塔石像鬼角柱（加哥特卷叶石雕 Crockets 与镂空灯笼冠）
    const cornerPillar = new THREE.Group();
    cornerPillar.position.set(sx, 0, -4.8);
    const cpBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.35, 3.8, 1.35)), stoneMainMat);
    cpBase.position.y = 1.9;
    cpBase.castShadow = true;
    const cpCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 0.26, 1.58)), stoneTrimMat);
    cpCornice.position.y = 3.88;
    const cpSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.76, 3.0, 8)), stoneDarkMat);
    cpSpire.rotation.y = Math.PI / 8;
    cpSpire.position.y = 5.5;
    // 角柱尖塔四棱卷叶石雕（Gothic Crockets）
    for (let lv = 0; lv < 3; lv++) {
      const rr = 0.62 - lv * 0.16;
      const cy = 4.55 + lv * 0.72;
      for (let c = 0; c < 4; c++) {
        const a = c * Math.PI * 0.5 + Math.PI * 0.25;
        const cr = new THREE.Mesh(crocketGeo, stoneTrimMat);
        cr.position.set(Math.cos(a) * rr, cy, Math.sin(a) * rr);
        cornerPillar.add(cr);
      }
    }
    const cpFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.20, 0)), goldTrimMat);
    cpFinial.position.y = 7.12;
    // 石像鬼翼形雕塑剪影（向外探出）
    const gargoyle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.85, 0.42, 0.36)), stoneDarkMat);
    gargoyle.position.set(sx > 0 ? 0.86 : -0.86, 3.62, 0.25);
    gargoyle.rotation.z = sx > 0 ? -0.18 : 0.18;
    const gWing = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 0.92, 4)), stoneDarkMat);
    gWing.position.set(sx > 0 ? 0.68 : -0.68, 4.02, 0.12);
    gWing.rotation.z = sx > 0 ? -0.58 : 0.58;
    cornerPillar.add(cpBase, cpCornice, cpSpire, cpFinial, gargoyle, gWing);
    group.add(cornerPillar);
  });

  /* ==========================================================================
   * PASS 1 & 2: 背面巨型哥特钟塔开放机械室立面 + 雕花飞扶壁 + 7.6m 透明巨型钟盘
   * ========================================================================== */

  const towerWallGroup = new THREE.Group();
  towerWallGroup.position.set(0, 0, -5.8);
  group.add(towerWallGroup);

  // 显式获取新 GPT 蓝紫大教堂彩玻贴图（附 normalMap / emissiveMap / roughnessMap，全局共享缓存不入 tracker.tex）
  const cathedralGlassTex =
    (typeof worldTex?.artTexture === 'function' ? worldTex.artTexture('stained_lancet_cathedral_violet') : null) ||
    (typeof worldTex?.stainedGlass === 'function' ? worldTex.stainedGlass('cathedral_violet') : null);
  const cathedralGlassUd = cathedralGlassTex?.userData || {};
  const stainedWindowMats = [];
  const lancetLeadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2538,
    emissive: new THREE.Color(0x0c111d),
    emissiveIntensity: 0.08,
    roughness: 0.42,
    metalness: 0.68,
  }));
  const buildLancetLeadwork = (halfW, springY, apexY, horizCount, ribR) => {
    const lg = new THREE.Group();
    const rise = apexY - springY;
    const pts = [];
    for (let s = 0; s <= 10; s++) {
      const t = s / 10, omt = 1 - t;
      pts.push(new THREE.Vector3(
        omt * omt * (-halfW) + 2 * omt * t * (-halfW),
        omt * omt * springY + 2 * omt * t * (springY + rise * 0.62) + t * t * apexY,
        0
      ));
    }
    for (let s = 1; s <= 10; s++) {
      const t = s / 10, omt = 1 - t;
      pts.push(new THREE.Vector3(
        2 * omt * t * halfW + t * t * halfW,
        omt * omt * apexY + 2 * omt * t * (springY + rise * 0.62) + t * t * springY,
        0
      ));
    }
    lg.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, ribR * 1.15, 6, false)),
      lancetLeadMat
    ));
    // 对齐蓝紫大教堂三联尖拱分格的双侧铅条竖棂（避让中央金星）+ 水平锻铁横档（ferramenta）
    const mullH = springY + rise * 0.36;
    const mullGeo = tracker.geo(new THREE.CylinderGeometry(ribR * 0.82, ribR * 0.82, mullH, 6));
    [-halfW * 0.42, halfW * 0.42].forEach((mx) => {
      const m = new THREE.Mesh(mullGeo, lancetLeadMat);
      m.position.set(mx, mullH * 0.5, 0);
      lg.add(m);
    });
    const hGeo = tracker.geo(new THREE.CylinderGeometry(ribR * 0.72, ribR * 0.72, halfW * 2 - 0.02, 6));
    hGeo.rotateZ(Math.PI * 0.5);
    for (let hi = 1; hi <= horizCount; hi++) {
      const hb = new THREE.Mesh(hGeo, lancetLeadMat);
      hb.position.set(0, (hi / (horizCount + 1)) * springY, 0);
      lg.add(hb);
    }
    const springBar = new THREE.Mesh(hGeo, lancetLeadMat);
    springBar.scale.set(1, 1.25, 1.25);
    springBar.position.set(0, springY, 0);
    lg.add(springBar);
    return lg;
  };

  // 左右对称哥特大扶壁石墩 + 双层曲线雕花飞扶壁与哥特卷叶顶饰
  [-9.4, 9.4].forEach((tx) => {
    const buttress = new THREE.Group();
    buttress.position.set(tx, 0, 0);
    const outSign = tx < 0 ? -1 : 1;

    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.8, 13.4, 3.2)), stoneMainMat);
    pier.position.set(0, 6.5, -0.4);
    pier.castShadow = true;
    pier.receiveShadow = true;
    buttress.add(pier);

    // 外阶梯雪瓷扶壁 + 哥特斜坡石压顶（weathering cap）与淡金饰线
    const step1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 8.2, 3.6)), stoneMainMat);
    step1.position.set(outSign * 2.65, 3.9, -0.35);
    step1.castShadow = true;
    step1.receiveShadow = true;
    const cap1Shape = new THREE.Shape();
    cap1Shape.moveTo(0, 0);
    cap1Shape.lineTo(1.24, 0);
    cap1Shape.lineTo(1.24, 0.16);
    cap1Shape.lineTo(0, 0.68);
    cap1Shape.closePath();
    const cap1Geo = tracker.geo(new THREE.ExtrudeGeometry(cap1Shape, {
      depth: 3.74,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    }));
    cap1Geo.translate(0, 0, -1.87);
    const step1Cap = new THREE.Mesh(cap1Geo, stoneMainMat);
    if (outSign < 0) step1Cap.rotation.y = Math.PI;
    step1Cap.position.set(outSign * 2.08, 8.0, -0.35);
    const step1Gold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.045, 3.72)), goldTrimMat);
    step1Gold.position.set(outSign * 2.68, 7.98, -0.35);

    const step2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 4.5, 3.9)), stoneTrimMat);
    step2.position.set(outSign * 3.15, 2.05, -0.25);
    const cap2Shape = new THREE.Shape();
    cap2Shape.moveTo(0, 0);
    cap2Shape.lineTo(0.90, 0);
    cap2Shape.lineTo(0.90, 0.12);
    cap2Shape.lineTo(0, 0.46);
    cap2Shape.closePath();
    const cap2Geo = tracker.geo(new THREE.ExtrudeGeometry(cap2Shape, {
      depth: 4.02,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
    }));
    cap2Geo.translate(0, 0, -2.01);
    const step2Cap = new THREE.Mesh(cap2Geo, stoneMainMat);
    if (outSign < 0) step2Cap.rotation.y = Math.PI;
    step2Cap.position.set(outSign * 2.74, 4.30, -0.25);
    const step2Gold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.90, 0.04, 4.00)), goldTrimMat);
    step2Gold.position.set(outSign * 3.17, 4.28, -0.25);

    // 彩窗窗台腰线收窄至 4.05（严格止于 ±2.05 附壁圆柱内侧零浮耳）并抬至 y = 5.92，彻底避让下方皇家蓝垂旗！
    const beltCourse = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.05, 0.30, 3.55)), stoneTrimMat);
    beltCourse.position.set(0, 5.92, -0.32);
    const topCourse = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.95, 0.34, 3.55)), stoneTrimMat);
    topCourse.position.set(0, 12.2, -0.32);
    buttress.add(step1, step1Cap, step1Gold, step2, step2Cap, step2Gold, beltCourse, topCourse);

    // 扶壁嵌镶新 GPT 蓝紫大教堂尖拱彩窗（显式绑定 stained_lancet_cathedral_violet + PBR 法线/自发光，宝石蓝青紫 0.76–0.92 + #1E2538 立体铅条！）
    const lancetMat = tracker.mat(new THREE.MeshStandardMaterial({
      ...(cathedralGlassTex ? { map: cathedralGlassTex } : {}),
      ...(cathedralGlassUd.emissiveMap || cathedralGlassTex ? { emissiveMap: cathedralGlassUd.emissiveMap || cathedralGlassTex } : {}),
      ...(cathedralGlassUd.normalMap ? { normalMap: cathedralGlassUd.normalMap, normalScale: new THREE.Vector2(0.64, 0.64) } : {}),
      ...(cathedralGlassUd.roughnessMap ? { roughnessMap: cathedralGlassUd.roughnessMap } : {}),
      color: new THREE.Color(0xd6e2ff),
      emissive: new THREE.Color(0xdce6ff),
      emissiveIntensity: 0.82,
      envMapIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.05,
    }));
    stainedWindowMats.push({ mat: lancetMat, baseEmis: 0.78 });
    const lHalfW = 0.72;
    const lSpringY = 2.54;
    const lApexY = 3.96;
    const lRise = lApexY - lSpringY;
    const lancetShape = new THREE.Shape();
    lancetShape.moveTo(-lHalfW, 0);
    lancetShape.lineTo(-lHalfW, lSpringY);
    lancetShape.quadraticCurveTo(-lHalfW, lSpringY + lRise * 0.62, 0, lApexY);
    lancetShape.quadraticCurveTo(lHalfW, lSpringY + lRise * 0.62, lHalfW, lSpringY);
    lancetShape.lineTo(lHalfW, 0);
    lancetShape.closePath();
    const lancetGeo = tracker.geo(new THREE.ShapeGeometry(lancetShape, 24));
    const lPos = lancetGeo.attributes.position;
    const lUv = lancetGeo.attributes.uv;
    // 贴图 768x1536 (1:2)，窄高尖拱 1.44x3.96 (0.364)：精准取主尖拱中心 [0.10..0.90] 零挤压变形！
    for (let li = 0; li < lPos.count; li++) {
      const uNorm = Math.max(0, Math.min(1, (lPos.getX(li) + lHalfW) / (lHalfW * 2)));
      const vNorm = Math.max(0, Math.min(1, lPos.getY(li) / lApexY));
      lUv.setXY(li, 0.10 + uNorm * 0.80, vNorm);
    }
    lUv.needsUpdate = true;
    const lancet = new THREE.Mesh(lancetGeo, lancetMat);
    lancet.position.set(0, 6.06, 1.26);
    const lancetLead = buildLancetLeadwork(lHalfW, lSpringY, lApexY, 3, 0.015);
    lancetLead.position.set(0, 6.06, 1.275);
    buttress.add(lancet, lancetLead);

    // 扶壁顶端八角镂空石灯小冠 + 哥特卷叶石雕尖塔 + 鎏金鸢尾花十字
    const lanternBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.22, 1.38, 1.25, 8)), stoneTrimMat);
    lanternBase.position.set(0, 13.55, -0.4);
    const pinnacle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.55, 4.6, 8)), stoneDarkMat);
    pinnacle.rotation.y = Math.PI / 8;
    pinnacle.position.set(0, 16.4, -0.4);
    for (let lv = 0; lv < 4; lv++) {
      const rr = 1.32 - lv * 0.28;
      const cy = 14.5 + lv * 0.92;
      for (let c = 0; c < 4; c++) {
        const a = c * Math.PI * 0.5 + Math.PI * 0.25;
        const cr = new THREE.Mesh(crocketGeo, stoneTrimMat);
        cr.scale.setScalar(1.35);
        cr.position.set(Math.cos(a) * rr, cy, -0.4 + Math.sin(a) * rr);
        buttress.add(cr);
      }
    }
    const crossV = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.09, 1.55, 8)), goldTrimMat);
    crossV.position.set(0, 19.35, -0.4);
    const crossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.11, 0.11)), goldTrimMat);
    crossH.position.set(0, 19.52, -0.4);
    buttress.add(lanternBase, pinnacle, crossV, crossH);

    // 柱外延展哥特侧翼透光飞拱与彩绘尖拱侧窗（优雅衔接漫天云海，彻底消除柱外纯黑死区！）
    const wingWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 11.2, 1.35)), stoneMainMat);
    wingWall.position.set(outSign * 5.2, 5.4, -0.8);
    const wingCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.0, 0.36, 1.68)), stoneTrimMat);
    wingCornice.position.set(outSign * 5.2, 11.05, -0.75);
    const wingOuterPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.45, 11.8, 1.75)), stoneTrimMat);
    wingOuterPier.position.set(outSign * 8.15, 5.8, -0.75);
    const wingSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.02, 3.4, 8)), stoneDarkMat);
    wingSpire.rotation.y = Math.PI / 8;
    wingSpire.position.set(outSign * 8.15, 13.3, -0.75);

    // 双层真正弧形雕花哥特飞扶壁（上层连接主墩顶冠与外墩柱，下层带迷你镂空扶柱列！）
    [
      { yStart: 10.6, yMid: 12.15, yEnd: 13.25, xIn: outSign * 2.15, xOut: outSign * 7.65 },
      { yStart: 6.4, yMid: 8.1, yEnd: 9.45, xIn: outSign * 2.35, xOut: outSign * 7.65 },
    ].forEach((fb) => {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fb.xOut, fb.yStart, -0.62),
        new THREE.Vector3((fb.xOut + fb.xIn) * 0.5, fb.yMid, -0.62),
        new THREE.Vector3(fb.xIn, fb.yEnd, -0.62),
      ]);
      const flyerRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archCurve, 18, 0.24, 8, false)), stoneTrimMat);
      const flyerCap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(fb.xOut, fb.yStart + 0.56, -0.62),
          new THREE.Vector3((fb.xOut + fb.xIn) * 0.5, fb.yMid + 0.44, -0.62),
          new THREE.Vector3(fb.xIn, fb.yEnd + 0.34, -0.62),
        ]),
        16, 0.13, 6, false
      )), stoneDarkMat);
      buttress.add(flyerRib, flyerCap);

      // 飞扶壁拱券下 4 根镂空迷你雕花扶柱
      for (let s = 1; s <= 3; s++) {
        const t = s / 4;
        const pLow = archCurve.getPointAt(t);
        const colH = 0.46;
        const miniCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.075, colH, 8)), stoneTrimMat);
        miniCol.position.set(pLow.x, pLow.y + colH * 0.5, -0.62);
        buttress.add(miniCol);
      }
    });

    // 侧翼高耸哥特尖拱彩窗（与 near.js wingArch 精确尖拱对齐，蓝紫大教堂彩玻 0.76–0.92 + #1E2538 立体铅条！）
    const sideWindowMat = tracker.mat(new THREE.MeshStandardMaterial({
      ...(cathedralGlassTex ? { map: cathedralGlassTex } : {}),
      ...(cathedralGlassUd.emissiveMap || cathedralGlassTex ? { emissiveMap: cathedralGlassUd.emissiveMap || cathedralGlassTex } : {}),
      ...(cathedralGlassUd.normalMap ? { normalMap: cathedralGlassUd.normalMap, normalScale: new THREE.Vector2(0.62, 0.62) } : {}),
      ...(cathedralGlassUd.roughnessMap ? { roughnessMap: cathedralGlassUd.roughnessMap } : {}),
      color: new THREE.Color(0xd2dfff),
      emissive: new THREE.Color(0xd6e2ff),
      emissiveIntensity: 0.80,
      envMapIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.05,
    }));
    stainedWindowMats.push({ mat: sideWindowMat, baseEmis: 0.76 });
    const swHalfW = 1.24;
    const swSpringY = 3.96;
    const swApexY = 6.08;
    const swRise = swApexY - swSpringY;
    const sideWinShape = new THREE.Shape();
    sideWinShape.moveTo(-swHalfW, 0);
    sideWinShape.lineTo(-swHalfW, swSpringY);
    sideWinShape.quadraticCurveTo(-swHalfW, swSpringY + swRise * 0.62, 0, swApexY);
    sideWinShape.quadraticCurveTo(swHalfW, swSpringY + swRise * 0.62, swHalfW, swSpringY);
    sideWinShape.lineTo(swHalfW, 0);
    sideWinShape.closePath();
    const sideWinGeo = tracker.geo(new THREE.ShapeGeometry(sideWinShape, 24));
    const swPos = sideWinGeo.attributes.position;
    const swUv = sideWinGeo.attributes.uv;
    for (let si = 0; si < swPos.count; si++) {
      const uNorm = Math.max(0, Math.min(1, (swPos.getX(si) + swHalfW) / (swHalfW * 2)));
      const vNorm = Math.max(0, Math.min(1, swPos.getY(si) / swApexY));
      swUv.setXY(si, 0.08 + uNorm * 0.84, vNorm);
    }
    swUv.needsUpdate = true;
    const sideWin = new THREE.Mesh(sideWinGeo, sideWindowMat);
    sideWin.position.set(outSign * 5.2, 3.45, -0.04);
    const sideWinLead = buildLancetLeadwork(swHalfW, swSpringY, swApexY, 4, 0.019);
    sideWinLead.position.set(outSign * 5.2, 3.45, -0.022);
    const sideWinSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.75, 0.22, 0.42)), stoneTrimMat);
    sideWinSill.position.set(outSign * 5.2, 3.45, -0.04);
    buttress.add(wingWall, wingCornice, wingOuterPier, wingSpire, sideWin, sideWinLead, sideWinSill);

    towerWallGroup.add(buttress);
  });

  // 跨越中央的宏伟 ExtrudeGeometry 真正哥特尖拱大门楣与多层退台肋拱圈（宽跨 14.0m）
  const grandArchShape = new THREE.Shape();
  grandArchShape.moveTo(-7.75, 0);
  grandArchShape.lineTo(-7.75, 5.95);
  grandArchShape.quadraticCurveTo(-7.75, 11.45, 0, 14.25);
  grandArchShape.quadraticCurveTo(7.75, 11.45, 7.75, 5.95);
  grandArchShape.lineTo(7.75, 0);
  grandArchShape.lineTo(6.92, 0);
  grandArchShape.lineTo(6.92, 5.95);
  grandArchShape.quadraticCurveTo(6.92, 10.72, 0, 13.28);
  grandArchShape.quadraticCurveTo(-6.92, 10.72, -6.92, 5.95);
  grandArchShape.lineTo(-6.92, 0);
  grandArchShape.closePath();

  const grandArchGeo = tracker.geo(new THREE.ExtrudeGeometry(grandArchShape, {
    depth: 0.96,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.065,
    bevelSegments: 3,
    curveSegments: 36,
  }));
  grandArchGeo.translate(0, 0, -0.48);
  const grandArch = new THREE.Mesh(grandArchGeo, stoneTrimMat);
  grandArch.position.set(0, 0, 0.55);
  grandArch.castShadow = true;
  towerWallGroup.add(grandArch);

  // 中央大拱窗落地内拱券（完整延展至地面 y=0，彻底消灭半空平头斩断 PVC 管！起拱点设雪瓷/淡金哥特柱头与石牛腿承托）
  const innerArchShape = new THREE.Shape();
  innerArchShape.moveTo(-6.98, 0);
  innerArchShape.lineTo(-6.98, 5.95);
  innerArchShape.quadraticCurveTo(-6.98, 10.78, 0, 13.34);
  innerArchShape.quadraticCurveTo(6.98, 10.78, 6.98, 5.95);
  innerArchShape.lineTo(6.98, 0);
  innerArchShape.lineTo(6.54, 0);
  innerArchShape.lineTo(6.54, 5.95);
  innerArchShape.quadraticCurveTo(6.54, 10.42, 0, 12.90);
  innerArchShape.quadraticCurveTo(-6.54, 10.42, -6.54, 5.95);
  innerArchShape.lineTo(-6.54, 0);
  innerArchShape.closePath();
  const innerArchGeo = tracker.geo(new THREE.ExtrudeGeometry(innerArchShape, {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 36,
  }));
  innerArchGeo.translate(0, 0, -0.28);
  const innerArch = new THREE.Mesh(innerArchGeo, stoneDarkMat);
  innerArch.position.set(0, 0, 0.62);
  innerArch.castShadow = true;
  towerWallGroup.add(innerArch);

  // 左右起拱点（y = 5.95, x = ±6.78）：雪瓷/淡金哥特柱头 + 雕刻石牛腿承托 + 多层落地柱础 + 柱身凹槽 Fluting
  [-1, 1].forEach((side) => {
    const sx = side * 6.84;
    // 多层雪瓷柱础（y = -0.02..0.64）
    const pBase1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.24, 1.38)), stoneTrimMat);
    pBase1.position.set(sx, 0.10, 0.56);
    const pBase2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.22, 1.18)), stoneMainMat);
    pBase2.position.set(sx, 0.33, 0.56);
    const pBase3 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.18, 1.04)), stoneTrimMat);
    pBase3.position.set(sx, 0.52, 0.56);
    // 附壁竖向凹槽半柱（Fluting）
    [-0.22, 0, 0.22].forEach((fz) => {
      const flCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 5.15, 10)), stoneTrimMat);
      flCol.position.set(sx - side * 0.34, 3.16, 0.56 + fz);
      towerWallGroup.add(flCol);
    });
    // 起拱点雪瓷哥特多层柱头 + 淡金颈环 + 石牛腿（Corbel）承托
    const capNeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.10, 1.10)), goldTrimMat);
    capNeck.position.set(sx, 5.74, 0.58);
    const capMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.22, 1.24)), stoneTrimMat);
    capMid.position.set(sx, 5.90, 0.58);
    const capAbacus = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.16, 1.36)), stoneTrimMat);
    capAbacus.position.set(sx, 6.08, 0.58);
    const corbel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.42, 0.72, 4)), stoneTrimMat);
    corbel.rotation.x = Math.PI;
    corbel.rotation.y = Math.PI * 0.25;
    corbel.position.set(sx - side * 0.34, 5.42, 0.62);
    towerWallGroup.add(pBase1, pBase2, pBase3, capNeck, capMid, capAbacus, corbel);
  });

  // 顶部哥特三角山墙与悬铃阁雕花脊饰
  const crownBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.4, 0.88, 3.3)), stoneMainMat);
  crownBeam.position.set(0, 13.1, -0.4);
  const gable = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(8.8, 5.2, 4)), stoneDarkMat);
  gable.rotation.y = Math.PI * 0.25;
  gable.scale.set(1.25, 1.0, 0.38);
  gable.position.set(0, 15.8, -0.4);
  const gableFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), goldTrimMat);
  gableFinial.scale.set(0.75, 1.85, 0.75);
  gableFinial.position.set(0, 18.85, -0.4);
  towerWallGroup.add(crownBeam, gable, gableFinial);

  // 落地巨窗底部完整雪瓷石质窗台石槛 + 低矮鎏金锻铁护栏（宽度收束至 13.2m 稳嵌两侧内拱柱间、零戳柱！）
  const sillWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(13.2, 1.08, 1.15)), stoneMainMat);
  sillWall.position.set(0, 0.50, 0.22);
  sillWall.castShadow = true;
  sillWall.receiveShadow = true;
  const sillToe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(13.2, 0.16, 1.28)), stoneDarkMat);
  sillToe.position.set(0, 0.06, 0.24);
  const sillLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(13.2, 0.16, 1.38)), stoneTrimMat);
  sillLedge.position.set(0, 1.08, 0.26);
  sillLedge.castShadow = true;
  sillLedge.receiveShadow = true;
  const sillGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(13.2, 0.04, 1.40)), goldTrimMat);
  sillGoldTrim.position.set(0, 1.01, 0.26);
  towerWallGroup.add(sillWall, sillToe, sillLedge, sillGoldTrim);

  // 石槛正面 6 组哥特双尖拱盲拱雕花饰板 + 雪瓷分隔壁柱与香槟金细线（顶高 0.84 < 0.89 严密镶嵌零捅穿压顶石！）
  const sillPilasterGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.82, 0.14));
  const sillPanelFrameGeo = tracker.geo(new THREE.BoxGeometry(1.74, 0.70, 0.06));
  const sillPanelInnerGeo = tracker.geo(new THREE.BoxGeometry(1.52, 0.56, 0.04));
  const sillGoldBarGeo = tracker.geo(new THREE.BoxGeometry(1.56, 0.022, 0.045));
  const sillArchGeo = tracker.geo(new THREE.TorusGeometry(0.30, 0.030, 8, 18, Math.PI));
  const sillRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  for (let i = -5; i <= 5; i += 2) {
    const px = i * 1.08;
    const frame = new THREE.Mesh(sillPanelFrameGeo, stoneTrimMat);
    frame.position.set(px, 0.54, 0.79);
    const panel = new THREE.Mesh(sillPanelInnerGeo, stoneMainMat);
    panel.position.set(px, 0.54, 0.82);
    const goldTop = new THREE.Mesh(sillGoldBarGeo, goldTrimMat);
    goldTop.position.set(px, 0.84, 0.835);
    const goldBot = new THREE.Mesh(sillGoldBarGeo, goldTrimMat);
    goldBot.position.set(px, 0.24, 0.835);
    // 左右双拱雕花盲窗 + 中心小菱花
    [-0.36, 0.36].forEach((ox) => {
      const panelArch = new THREE.Mesh(sillArchGeo, stoneTrimMat);
      panelArch.position.set(px + ox, 0.44, 0.845);
      towerWallGroup.add(panelArch);
    });
    const centerRos = new THREE.Mesh(sillRosetteGeo, goldTrimMat);
    centerRos.scale.set(1.0, 1.0, 0.45);
    centerRos.position.set(px, 0.62, 0.85);
    towerWallGroup.add(frame, panel, goldTop, goldBot, centerRos);
  }
  for (let p = -6; p <= 6; p += 2) {
    const pil = new THREE.Mesh(sillPilasterGeo, stoneTrimMat);
    pil.position.set(p * 1.08, 0.54, 0.81);
    towerWallGroup.add(pil);
  }

  // 窗台石槛顶部：精工锻铁观景护栏（y = 1.16..1.62，加铸铁底花座、金圈与哥特矛尖饰）
  const guardTopBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(13.2, 0.056, 0.078)), brassBrightMat);
  guardTopBar.position.set(0, 1.62, 0.62);
  const guardMidBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(13.2, 0.032, 0.05)), ironMat);
  guardMidBar.position.set(0, 1.24, 0.62);
  towerWallGroup.add(guardTopBar, guardMidBar);
  const guardPickGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.46, 6));
  const guardFootGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.042, 0.045, 8));
  const guardRingGeo = tracker.geo(new THREE.TorusGeometry(0.085, 0.015, 6, 14));
  const guardFinGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));
  for (let gx = -6.3; gx <= 6.31; gx += 0.45) {
    const pk = new THREE.Mesh(guardPickGeo, ironMat);
    pk.position.set(gx, 1.39, 0.62);
    const ft = new THREE.Mesh(guardFootGeo, bronzeMat);
    ft.position.set(gx, 1.18, 0.62);
    towerWallGroup.add(pk, ft);
    if (Math.abs(gx) < 6.0 && Math.round((gx + 6.3) / 0.45) % 2 === 0) {
      const gr = new THREE.Mesh(guardRingGeo, goldTrimMat);
      gr.position.set(gx + 0.225, 1.43, 0.62);
      towerWallGroup.add(gr);
    }
  }
  [-6.3, -3.15, 0, 3.15, 6.3].forEach((fx) => {
    const orb = new THREE.Mesh(guardFinGeo, goldTrimMat);
    orb.scale.set(1.0, 1.45, 1.0);
    orb.position.set(fx, 1.70, 0.62);
    towerWallGroup.add(orb);
  });

  // 哥特花窗钢骨窗棂（微退嵌入石拱内槽平面 z = +0.18，按 innerArchShape 尖拱曲线精确解析实心插壁，
  // 垂直直落 sillLedge 顶面且平切端头藏入青铜钟框背面 r = 3.92，彻底零露平口！）
  const mullionZ = 0.18;
  const clockCenterY = 6.18;
  const clockAnchorR = 3.92;
  function innerArchTopY(x) {
    const ax = Math.min(6.53, Math.abs(x));
    const t = Math.sqrt(Math.max(0, 1 - ax / 6.54));
    return (1 - t) * (1 - t) * 5.95 + 2 * (1 - t) * t * 10.42 + t * t * 12.90;
  }
  function innerArchHalfSpanAtY(y) {
    if (y <= 5.95) return 6.54;
    if (y >= 12.90) return 0;
    const disc = Math.max(0, 8.94 * 8.94 - 4 * 1.99 * (y - 5.95));
    const t = (8.94 - Math.sqrt(disc)) / (2 * 1.99);
    return 6.54 * (1 - t * t);
  }

  const mullionXs = [-5.4, -3.6, -1.8, 0.0, 1.8, 3.6, 5.4];
  mullionXs.forEach((mx) => {
    const botY = 1.12;
    const topY = innerArchTopY(mx) + 0.22;
    if (Math.abs(mx) >= clockAnchorR) {
      const h = topY - botY;
      const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, h, 0.16)), ironMat);
      bar.position.set(mx, botY + h * 0.5, mullionZ);
      towerWallGroup.add(bar);
    } else {
      const dy = Math.sqrt(clockAnchorR * clockAnchorR - mx * mx);
      const lowTop = clockCenterY - dy;
      const highBot = clockCenterY + dy;
      if (lowTop - botY > 0.06) {
        const hLow = lowTop - botY;
        const lowBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, hLow, 0.16)), ironMat);
        lowBar.position.set(mx, botY + hLow * 0.5, mullionZ);
        towerWallGroup.add(lowBar);
      }
      if (topY - highBot > 0.06) {
        const hHigh = topY - highBot;
        const highBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, hHigh, 0.16)), ironMat);
        highBar.position.set(mx, highBot + hHigh * 0.5, mullionZ);
        towerWallGroup.add(highBar);
      }
    }
  });

  // 横向哥特花窗钢骨横梁（按解析弦宽 spanW + 0.30m 实心插进左右雪瓷石拱内壁，中段干净停于钟盘外环）
  [2.98, 6.18, 9.48].forEach((by) => {
    const halfSpan = innerArchHalfSpanAtY(by) + 0.15;
    const dy = Math.abs(by - clockCenterY);
    if (dy < clockAnchorR) {
      const dx = Math.sqrt(clockAnchorR * clockAnchorR - dy * dy);
      const segW = Math.max(0.10, halfSpan - dx);
      [-1, 1].forEach((side) => {
        const beamH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, 0.16, 0.18)), ironMat);
        beamH.position.set(side * (dx + segW * 0.5), by, mullionZ);
        towerWallGroup.add(beamH);
      });
    } else {
      const beamH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(halfSpan * 2, 0.16, 0.18)), ironMat);
      beamH.position.set(0, by, mullionZ);
      towerWallGroup.add(beamH);
    }
  });

  // 2.1 高悬青铜巨钟本尊（LatheGeometry 钟形轮廓，位于钟盘后上方，鸣钟时剧烈摇晃！）
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 12.0, -1.55);
  towerWallGroup.add(bellPivot);

  const bellPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.38, -0.05),
    new THREE.Vector2(0.55, -0.32),
    new THREE.Vector2(0.68, -0.95),
    new THREE.Vector2(0.86, -1.45),
    new THREE.Vector2(1.16, -1.85),
    new THREE.Vector2(1.24, -1.96),
    new THREE.Vector2(1.06, -1.96),
  ];
  const greatBellMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e6b36,
    emissive: 0x1e1305,
    emissiveIntensity: 0.12,
    roughness: 0.34,
    metalness: 0.84,
  }));
  const greatBell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellPts, 24)), greatBellMat);
  const bellClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 12, 10)), goldTrimMat);
  bellClapper.position.set(0, -1.92, 0);
  const bellYoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.6, 0.32, 0.42)), ironMat);
  bellYoke.position.set(0, 0.14, 0);
  bellPivot.add(greatBell, bellClapper, bellYoke);

  // 静止承重双竖吊钢架 + 顶部锚法兰 + 中央前后枢轴吊板（牢接上方 crownBeam 底面 y = 12.66 深 12cm，彻底消除 bellYoke 悬空 36cm！）
  const bellHangerGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.88, 0.44));
  const bellFlangeGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.10, 0.62));
  const bellBearingGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 12));
  bellBearingGeo.rotateX(Math.PI * 0.5);
  [-1.22, 1.22].forEach((hx) => {
    const hanger = new THREE.Mesh(bellHangerGeo, ironMat);
    hanger.position.set(hx, 12.34, -1.55);
    const flange = new THREE.Mesh(bellFlangeGeo, ironMat);
    flange.position.set(hx, 12.66, -1.55);
    const bearing = new THREE.Mesh(bellBearingGeo, bronzeMat);
    bearing.position.set(hx, 12.14, -1.55);
    towerWallGroup.add(hanger, flange, bearing);
  });
  const bellCenterPivotGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.84, 0.14));
  [-0.28, 0.28].forEach((hz) => {
    const strap = new THREE.Mesh(bellCenterPivotGeo, ironMat);
    strap.position.set(0, 12.36, -1.55 + hz);
    towerWallGroup.add(strap);
  });
  const bellPivotPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.085, 0.72, 12)), bronzeMat);
  bellPivotPin.rotation.x = Math.PI * 0.5;
  bellPivotPin.position.set(0, 12.02, -1.55);
  towerWallGroup.add(bellPivotPin);

  // 2.2 直径 7.6m（半径 3.8m）巨型教堂玻璃哥特钟盘 + 正立 3D 金色罗马数字 + 实心鎏金倒角指针 + 哥特雪瓷鎏金尖瓣环
  // 抬升钟盘圆心至 y = 6.18，确保 6 点钟最底尖瓣宝石 (y = 1.66) 完整凌驾窗台护栏 (1.62) 之上零切穿！
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0, clockCenterY, 0.18);
  towerWallGroup.add(clockGroup);

  const clockGlassTex = createTransparentClockGlassTex(THREE, tracker);
  const clockFaceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf6efe0,
    map: clockGlassTex,
    emissiveMap: clockGlassTex,
    emissive: new THREE.Color(0xe6b868),
    emissiveIntensity: 0.22, // 彻底压低中心死白强光，绝不烧成白洞！
    roughness: 0.18,
    metalness: 0.06,
    clearcoat: 0.78,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
  }));
  const clockDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(3.8, 64)), clockFaceMat);
  clockGroup.add(clockDisc);

  // 多层深青铜 + 拉丝香槟黄铜 + 雪瓷雕花外框 + 8 道辐射锚固钢骨连至窗框
  const clockOuterBronze = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.92, 0.20, 12, 64)), bronzeMat);
  const clockOuterPorcelain = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(4.10, 0.095, 10, 64)), stoneTrimMat);
  const clockInnerGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.66, 0.082, 10, 64)), goldTrimMat);
  const clockTrackGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.54, 0.048, 8, 56)), brassBrightMat);
  const clockInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.76, 0.038, 8, 48)), brassAgedMat);
  clockOuterBronze.position.z = 0.08;
  clockOuterPorcelain.position.z = 0.04;
  clockInnerGold.position.z = 0.12;
  clockTrackGold.position.z = 0.10;
  clockInnerRing.position.z = 0.08;
  clockGroup.add(clockOuterBronze, clockOuterPorcelain, clockInnerGold, clockTrackGold, clockInnerRing);

  // 精雕黄铜花窗连肋 + 四向主锚箍（彻底删除半空斩断的 8 根浮空黑棍与底部黑蜘蛛叉腿！
  // 4 道斜向黄铜花窗连肋起止严格锚定于钟框外环 r=3.98 与正交窗棂交点 (±3.6, 9.25 / 2.75)，零浮空！）
  const ribZLocal = mullionZ - clockGroup.position.z; // 严格与窗棂同平面 (0.36 - 0.18 = +0.18)
  const ribRosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.17, 0.17, 0.22, 12));
  ribRosetteGeo.rotateX(Math.PI * 0.5);
  const ribGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.10, 0));
  const cardinalClampGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.24, 0.24));

  // 四向正交主锚箍（稳固焊死 x=0 竖棂与 y=5.95 横梁汇入钟框外环处）
  [[0, 4.02], [0, -4.02], [-4.02, 0], [4.02, 0]].forEach(([cx, cy]) => {
    const clamp = new THREE.Mesh(cardinalClampGeo, bronzeMat);
    clamp.position.set(cx, cy, ribZLocal);
    const boss = new THREE.Mesh(ribGemGeo, goldTrimMat);
    boss.position.set(cx, cy, ribZLocal + 0.12);
    clockGroup.add(clamp, boss);
  });

  // 四向对称斜向精雕黄铜花窗连肋（精确起于钟框外环，严密止于正交窗棂交点 ±3.6 × (2.75 / 9.25)！）
  [[-3.6, 3.30], [3.6, 3.30], [-3.6, -3.20], [3.6, -3.20]].forEach(([jx, jy]) => {
    const jDist = Math.hypot(jx, jy);
    const ux = jx / jDist;
    const uy = jy / jDist;
    const startR = 3.96;
    const ribLen = Math.max(0.2, jDist - startR);
    const midR = startR + ribLen * 0.5;
    const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, ribLen, 0.13)), brassAgedMat);
    rib.position.set(ux * midR, uy * midR, ribZLocal);
    rib.rotation.z = Math.atan2(uy, ux) - Math.PI * 0.5;
    const ringBoss = new THREE.Mesh(ribRosetteGeo, bronzeMat);
    ringBoss.position.set(jx, jy, ribZLocal);
    const nodeGem = new THREE.Mesh(ribGemGeo, goldTrimMat);
    nodeGem.position.set(jx, jy, ribZLocal + 0.12);
    clockGroup.add(rib, ringBoss, nodeGem);
  });

  // 全盘 12 枚严格正立的 3D 金色衬线罗马数字（IV / V / VI / VII / VIII 绝不倒立成 Λ！）
  const romanRing = build3DRomanNumerals(THREE, tracker, {
    radius: 3.04,
    zPos: 0.15,
    darkMat: bronzeMat,
    goldMat: goldTrimMat,
  });
  clockGroup.add(romanRing);

  // 优雅哥特雪瓷 & 鎏金尖瓣刻度环（彻底告别黑色狼牙棒尖刺！）
  const numeralPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.115, 0));
  const minTickGeo = tracker.geo(new THREE.BoxGeometry(0.030, 0.12, 0.035));
  const gothicPetalShape = new THREE.Shape();
  gothicPetalShape.moveTo(-0.14, 0);
  gothicPetalShape.quadraticCurveTo(-0.16, 0.18, 0, 0.36);
  gothicPetalShape.quadraticCurveTo(0.16, 0.18, 0.14, 0);
  gothicPetalShape.closePath();
  const gothicPetalGeo = tracker.geo(new THREE.ExtrudeGeometry(gothicPetalShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  gothicPetalGeo.translate(0, 0, -0.0275);
  const gothicFinialGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.072, 0));

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    if (i % 5 === 0) {
      const pin = new THREE.Mesh(numeralPinGeo, goldTrimMat);
      pin.position.set(Math.cos(a) * 3.66, Math.sin(a) * 3.66, 0.17);
      clockGroup.add(pin);
    } else {
      const tk = new THREE.Mesh(minTickGeo, brassBrightMat);
      tk.position.set(Math.cos(a) * 3.55, Math.sin(a) * 3.55, 0.13);
      tk.rotation.z = a - Math.PI * 0.5;
      clockGroup.add(tk);
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const isHour = i % 2 === 0;
    const petal = new THREE.Mesh(gothicPetalGeo, isHour ? goldTrimMat : stoneTrimMat);
    petal.scale.setScalar(isHour ? 1.08 : 0.80);
    petal.position.set(Math.cos(a) * 4.10, Math.sin(a) * 4.10, 0.07);
    petal.rotation.z = a - Math.PI * 0.5;
    clockGroup.add(petal);
    if (isHour) {
      const gem = new THREE.Mesh(gothicFinialGemGeo, stoneTrimMat);
      gem.position.set(Math.cos(a) * 4.52, Math.sin(a) * 4.52, 0.09);
      clockGroup.add(gem);
    }
  }

  // 真 3D 实心鎏金倒角指针（无廉价黑描边！）
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.z = 0.24;
  hourHandPivot.add(createBaroqueClockHand(THREE, tracker, {
    length: 2.32,
    tailLen: 0.60,
    maxW: 0.25,
    thickness: 0.062,
    isHour: true,
    bronzeMat,
    goldMat: goldTrimMat,
  }));

  const minHandPivot = new THREE.Group();
  minHandPivot.position.z = 0.35;
  minHandPivot.add(createBaroqueClockHand(THREE, tracker, {
    length: 3.30,
    tailLen: 0.70,
    maxW: 0.19,
    thickness: 0.054,
    isHour: false,
    bronzeMat,
    goldMat: goldTrimMat,
  }));

  // 中央典雅太阳纹黄铜轴帽 + 深皇家蓝珐琅嵌心（温润克制零过曝）
  const centerHubRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.40, 0.44, 0.14, 24)), bronzeMat);
  centerHubRim.rotation.x = Math.PI * 0.5;
  centerHubRim.position.z = 0.37;
  const centerCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 20)), goldTrimMat);
  centerCap.rotation.x = Math.PI * 0.5;
  centerCap.position.z = 0.40;
  const centerSunRayGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.22, 4));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sr = new THREE.Mesh(centerSunRayGeo, goldTrimMat);
    sr.position.set(Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0.40);
    sr.rotation.z = a - Math.PI * 0.5;
    clockGroup.add(sr);
  }
  const centerEnamel = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 16, 12)), royalEnamelMat);
  centerEnamel.scale.set(1, 1, 0.45);
  centerEnamel.position.z = 0.51;
  clockGroup.add(hourHandPivot, minHandPivot, centerHubRim, centerCap, centerEnamel);

  // 3 束优雅斜射暖金黄昏丁达尔圣光（右侧光柱微调避开右侧蓝钴彩窗，绝不把彩窗烤白！）
  const clockShaftSpecs = [
    { pos: [-0.65, 4.35, -1.95], rot: [0.46, 0, -0.34], topR: 0.72, botR: 2.25, h: 11.4, op: 0.105, weight: 1.00 }, // 洒向中央罗盘与希尔维亚
    { pos: [ 2.75, 4.55, -2.55], rot: [0.44, 0, -0.30], topR: 0.64, botR: 1.95, h: 11.0, op: 0.088, weight: 0.84 }, // 洒向风铃草法式细腿茶桌
    { pos: [ 5.45, 3.35, -2.35], rot: [0.42, 0, -0.24], topR: 0.52, botR: 1.65, h:  8.6, op: 0.082, weight: 0.82 }, // 柔洒向右前方露台，严格避开 x=9.4 蓝钴彩窗
  ];
  const clockShafts = clockShaftSpecs.map((ss) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: ss.topR,
      botR: ss.botR,
      height: ss.h,
      color: 0xffd280,
      opacity: ss.op,
    });
    sh.mesh.position.set(ss.pos[0], ss.pos[1], ss.pos[2]);
    sh.mesh.rotation.set(ss.rot[0], ss.rot[1], ss.rot[2]);
    group.add(sh.mesh);
    return { shaft: sh, weight: ss.weight };
  });

  // 柔和克制钟盘暖光点光源（告别中心烧成白洞！）
  const clockLight = new THREE.PointLight(0xffcb78, 0.78, 22, 1.72);
  clockLight.position.set(0, clockCenterY, -2.6);
  group.add(clockLight);

  /* ==========================================================================
   * PASS 2 & 4: 5 枚按真实分度圆中心距 r1 + r2 严格咬合的拉丝古铜/香槟黄铜齿轮组
   * + 实体锚固轴架固定至窗框钢骨 + 温补格子太阳摆锤（彻底清除 1 点钟浮空残件！）
   * ========================================================================== */

  const computeMeshPhase = (pPhase, pTeeth, cTeeth, linkAng) => {
    const pPitch = (Math.PI * 2) / pTeeth;
    const cPitch = (Math.PI * 2) / cTeeth;
    const pAngleAtContact = linkAng - pPhase;
    return (linkAng + Math.PI) + (cPitch * 0.5) - (pAngleAtContact / pPitch) * cPitch;
  };

  // 统一齿轮模数 mod = 0.122 → 5 枚咬合齿轮全部收拢于钟盘玻璃内侧（g3.x = 2.165 <= 2.3），零向右孤立外探、零被窗棂劈穿！
  const gearMod = 0.122;
  const g0T = 22, g0R = gearMod * g0T * 0.5, g0Phase = 0.0;
  const g0Pos = { x: -1.38, y: clockCenterY - 0.50, z: -0.78 };

  const g1T = 16, g1R = gearMod * g1T * 0.5, ang01 = 0.12;
  const d01 = g0R + g1R;
  const g1Pos = { x: g0Pos.x + Math.cos(ang01) * d01, y: g0Pos.y + Math.sin(ang01) * d01, z: -0.78 };
  const g1Phase = computeMeshPhase(g0Phase, g0T, g1T, ang01);

  const g2T = 14, g2R = gearMod * g2T * 0.5, ang12 = -1.65;
  const d12 = g1R + g2R;
  const g2Pos = { x: g1Pos.x + Math.cos(ang12) * d12, y: g1Pos.y + Math.sin(ang12) * d12, z: -0.78 };
  const g2Phase = computeMeshPhase(g1Phase, g1T, g2T, ang12);

  const g3T = 16, g3R = gearMod * g3T * 0.5, ang13 = 0.88;
  const d13 = g1R + g3R;
  const g3Pos = { x: g1Pos.x + Math.cos(ang13) * d13, y: g1Pos.y + Math.sin(ang13) * d13, z: -0.78 };
  const g3Phase = computeMeshPhase(g1Phase, g1T, g3T, ang13);

  const g4T = 12, g4R = gearMod * g4T * 0.5, ang04 = 1.18;
  const d04 = g0R + g4R;
  const g4Pos = { x: g0Pos.x + Math.cos(ang04) * d04, y: g0Pos.y + Math.sin(ang04) * d04, z: -0.78 };
  const g4Phase = computeMeshPhase(g0Phase, g0T, g4T, ang04);

  const gearConfigs = [
    { pos: g0Pos, r: g0R, teeth: g0T, dir:  1, spokes: 6, phase: g0Phase, mat: brassBrightMat, anchorY: clockCenterY },
    { pos: g1Pos, r: g1R, teeth: g1T, dir: -1, spokes: 5, phase: g1Phase, mat: brassAgedMat,   anchorY: clockCenterY },
    { pos: g2Pos, r: g2R, teeth: g2T, dir:  1, spokes: 5, phase: g2Phase, mat: brassBrightMat, anchorY: clockCenterY },
    { pos: g3Pos, r: g3R, teeth: g3T, dir:  1, spokes: 6, phase: g3Phase, mat: brassAgedMat,   anchorY: clockCenterY },
    { pos: g4Pos, r: g4R, teeth: g4T, dir: -1, spokes: 4, phase: g4Phase, mat: brassBrightMat, anchorY: clockCenterY },
  ];

  // 自包含镂空青铜机芯后支架环（z = -1.12，四向拉杆紧连前方钟框，十字青铜机芯桥承载 5 组齿轮与钟摆，零悬空杆！）
  const cageZ = -1.12;
  const cageBackRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.84, 0.085, 8, 48)), bronzeMat);
  cageBackRing.position.set(0, clockCenterY, cageZ);
  const cageBridgeH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.62, 0.16, 0.14)), bronzeMat);
  cageBridgeH.position.set(0, clockCenterY, cageZ);
  const cageBridgeV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 7.62, 0.12)), bronzeMat);
  cageBridgeV.position.set(0, clockCenterY, cageZ);
  const pendBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.24, 0.50)), bronzeMat);
  pendBracket.position.set(0, clockCenterY, -1.34);
  towerWallGroup.add(cageBackRing, cageBridgeH, cageBridgeV, pendBracket);
  const cageSpacerGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.068, 1.38, 10));
  cageSpacerGeo.rotateX(Math.PI * 0.5);
  [[3.86, clockCenterY], [-3.86, clockCenterY], [0, clockCenterY + 3.86], [0, clockCenterY - 3.86]].forEach(([sx, sy]) => {
    const sp = new THREE.Mesh(cageSpacerGeo, bronzeMat);
    sp.position.set(sx, sy, (cageZ + 0.26) * 0.5);
    towerWallGroup.add(sp);
  });

  // 实体锚固轴架（车旋传动轴 + 深铜轴承法兰 + 直连十字青铜机芯桥架！）
  const driveShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.115, 0.44, 14));
  driveShaftGeo.rotateX(Math.PI * 0.5);
  const flangeBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.10, 6));
  flangeBoltGeo.rotateX(Math.PI * 0.5);

  const gears = gearConfigs.map((cfg) => {
    const mesh = createBrassGear(THREE, tracker, {
      radius: cfg.r,
      teeth: cfg.teeth,
      thickness: 0.20,
      spokes: cfg.spokes,
      brassMat: cfg.mat,
      darkBrassMat: bronzeMat,
      rivetMat: goldTrimMat,
    });
    mesh.position.set(cfg.pos.x, cfg.pos.y, cfg.pos.z);
    mesh.rotation.z = cfg.phase;
    towerWallGroup.add(mesh);

    // 实体轴承座与锚固钢架直连后方机芯主桥（z = -1.12, y = 5.95），100% 物理刚性承载！
    const axle = new THREE.Mesh(driveShaftGeo, bronzeMat);
    axle.position.set(cfg.pos.x, cfg.pos.y, (cfg.pos.z + cageZ) * 0.5);
    const flange = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.048, 8, 20)), bronzeMat);
    flange.position.set(cfg.pos.x, cfg.pos.y, cageZ + 0.04);
    const strutH = Math.max(0.20, Math.abs(cfg.anchorY - cfg.pos.y));
    const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, strutH, 0.13)), ironMat);
    strut.position.set(cfg.pos.x, (cfg.pos.y + cfg.anchorY) * 0.5, cageZ);
    const collarNode = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.22, 0.20)), bronzeMat);
    collarNode.position.set(cfg.pos.x, cfg.anchorY, cageZ);
    towerWallGroup.add(axle, flange, strut, collarNode);

    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(flangeBoltGeo, goldTrimMat);
      bolt.position.set(cfg.pos.x + Math.cos(ba) * 0.24, cfg.pos.y + Math.sin(ba) * 0.24, cageZ + 0.06);
      towerWallGroup.add(bolt);
    }

    return {
      mesh,
      dir: cfg.dir,
      ratio: g0T / cfg.teeth,
      phase: cfg.phase,
    };
  });

  // 温补格子太阳巨型摆锤（5 杆温补格子摆杆 + 双面凸透镜太阳摆锤，摆尖最低 y=1.60 完整浮现于窗台护栏之上零截断！）
  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0, clockCenterY, -1.55);
  towerWallGroup.add(pendulumPivot);

  const gridRodSpecs = [
    { x:  0.0,  mat: ironMat,        r: 0.042, len: 3.50 },
    { x: -0.10, mat: brassBrightMat, r: 0.028, len: 3.12 },
    { x:  0.10, mat: brassBrightMat, r: 0.028, len: 3.12 },
    { x: -0.19, mat: ironMat,        r: 0.024, len: 2.74 },
    { x:  0.19, mat: ironMat,        r: 0.024, len: 2.74 },
  ];
  gridRodSpecs.forEach((gr) => {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(gr.r, gr.r, gr.len, 8)), gr.mat);
    rod.position.set(gr.x, -gr.len * 0.5 - 0.14, 0);
    pendulumPivot.add(rod);
  });
  [-0.86, -1.80, -2.74].forEach((by, idx) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52 - idx * 0.04, 0.075, 0.11)), goldTrimMat);
    bar.position.y = by;
    pendulumPivot.add(bar);
  });

  const bobProfile = [
    new THREE.Vector2(0.01, -0.20),
    new THREE.Vector2(0.26, -0.18),
    new THREE.Vector2(0.50, -0.11),
    new THREE.Vector2(0.66, -0.04),
    new THREE.Vector2(0.68,  0.0),
    new THREE.Vector2(0.66,  0.04),
    new THREE.Vector2(0.50,  0.11),
    new THREE.Vector2(0.26,  0.18),
    new THREE.Vector2(0.01,  0.20),
  ];
  const pendBobGeo = tracker.geo(new THREE.LatheGeometry(bobProfile, 32));
  pendBobGeo.rotateX(Math.PI * 0.5);
  const pendBob = new THREE.Mesh(pendBobGeo, brassBrightMat);
  pendBob.position.y = -3.60;
  const pendRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.062, 10, 32)), goldTrimMat);
  pendRim.position.y = -3.60;
  const pendInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.40, 0.032, 8, 24)), bronzeMat);
  pendInnerRing.position.set(0, -3.60, 0.16);
  pendulumPivot.add(pendBob, pendRim, pendInnerRing);

  const sunRayGeo = tracker.geo(new THREE.ConeGeometry(0.064, 0.28, 4));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ray = new THREE.Mesh(sunRayGeo, goldTrimMat);
    ray.position.set(Math.cos(a) * 0.80, -3.60 + Math.sin(a) * 0.80, 0);
    ray.rotation.z = a - Math.PI * 0.5;
    pendulumPivot.add(ray);
  }
  const pendAdjustNut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 6)), goldTrimMat);
  pendAdjustNut.position.y = -4.34;
  const pendSpike = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.10, 0.30, 8)), goldTrimMat);
  pendSpike.rotation.x = Math.PI;
  pendSpike.position.y = -4.54;
  pendulumPivot.add(pendAdjustNut, pendSpike);

  // 侧悬式鸣钟黄铜滑轮悬臂 + 柱侧配重锤 + 偏置青铜拉链（升级为哥特盾形倒角铸铁墙座板 + 鎏金框边 + 卷草装饰耳！）
  const pulleyBracket = new THREE.Group();
  pulleyBracket.position.set(-6.62, 5.24, -4.92);

  // 雕花哥特盾形古铜墙座板（贴合左侧石柱正面并严密包住 y = -0.72..+0.36 及双臂根部，告别粗糙直方盒！）
  const mountPlateShape = new THREE.Shape();
  mountPlateShape.moveTo(0, 0.42);
  mountPlateShape.quadraticCurveTo(0.24, 0.36, 0.25, 0.16);
  mountPlateShape.lineTo(0.23, -0.58);
  mountPlateShape.quadraticCurveTo(0.18, -0.76, 0, -0.82);
  mountPlateShape.quadraticCurveTo(-0.18, -0.76, -0.23, -0.58);
  mountPlateShape.lineTo(-0.25, 0.16);
  mountPlateShape.quadraticCurveTo(-0.24, 0.36, 0, 0.42);
  mountPlateShape.closePath();
  const mountPlateGeo = tracker.geo(new THREE.ExtrudeGeometry(mountPlateShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.026,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  mountPlateGeo.translate(0, 0, -0.08);
  const wallMountPlate = new THREE.Mesh(mountPlateGeo, bronzeMat);
  const mountGoldFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.88, 0.035)), goldTrimMat);
  mountGoldFrame.position.set(0, -0.18, 0.165);
  const mountCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), goldTrimMat);
  mountCrest.scale.set(0.85, 1.35, 0.55);
  mountCrest.position.set(0, 0.34, 0.18);
  pulleyBracket.add(wallMountPlate, mountGoldFrame, mountCrest);
  const plateBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 8));
  plateBoltGeo.rotateX(Math.PI * 0.5);
  [[-0.15, 0.24], [0.15, 0.24], [-0.15, -0.60], [0.15, -0.60]].forEach(([bx, by]) => {
    const bt = new THREE.Mesh(plateBoltGeo, goldTrimMat);
    bt.position.set(bx, by, 0.19);
    pulleyBracket.add(bt);
  });
  const wallSocketGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 12));
  wallSocketGeo.rotateX(Math.PI * 0.5);
  [0.16, -0.58].forEach((sy) => {
    const sock = new THREE.Mesh(wallSocketGeo, brassAgedMat);
    sock.position.set(0, sy, 0.16);
    pulleyBracket.add(sock);
  });

  const armCurveMain = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.16, 0.08),
    new THREE.Vector3(1.25, 0.22, 1.32),
    new THREE.Vector3(2.60, -0.06, 2.70),
  ]);
  const armBeam = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurveMain, 20, 0.075, 10, false)), bronzeMat);

  // 斜撑终点精确取自 armCurveMain.getPoint(0.78)，配实体古铜焊接套箍，零空气缝！
  const braceEnd = armCurveMain.getPoint(0.78);
  const braceMid = new THREE.Vector3(braceEnd.x * 0.52, -0.35, braceEnd.z * 0.52);
  const braceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.58, 0.08),
    braceMid,
    braceEnd.clone(),
  ]);
  const armBrace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 16, 0.048, 8, false)), brassAgedMat);

  const upVec = new THREE.Vector3(0, 1, 0);
  function makeSleeveAt(curve, t, r = 0.112, len = 0.24, mat = bronzeMat) {
    const pos = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const sleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r, r, len, 12)), mat);
    sleeve.position.copy(pos);
    sleeve.quaternion.setFromUnitVectors(upVec, tan);
    return sleeve;
  }
  const braceJointFerrule = makeSleeveAt(armCurveMain, 0.78, 0.115, 0.26, bronzeMat);
  const braceJointRing = makeSleeveAt(armCurveMain, 0.78, 0.125, 0.07, goldTrimMat);
  pulleyBracket.add(armBeam, armBrace, braceJointFerrule, braceJointRing);

  // 滑轮 U 形古铜叉架 + 抱臂套箍 + 同平面拉丝黄铜轮构建器
  const cwAnchor = armCurveMain.getPoint(0.28);
  const tipAnchor = armCurveMain.getPoint(1.0);
  const armPlaneYaw = Math.atan2(-tipAnchor.z, tipAnchor.x);

  function addPulleyRig(tVal, anchorPos, wheelR, tubeR, dropY, wheelMat) {
    pulleyBracket.add(makeSleeveAt(armCurveMain, tVal, 0.11, 0.22, bronzeMat));
    const rig = new THREE.Group();
    rig.position.copy(anchorPos);
    rig.rotation.y = armPlaneYaw;

    // 竖向悬柄 + U 形滑轮叉架双颊板 + 贯通黄铜轮轴
    const stem = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.13, 0.13)), bronzeMat);
    stem.position.y = -0.055;
    const yokeBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.045, 0.22)), bronzeMat);
    yokeBar.position.y = -0.105;
    const cheekH = Math.max(0.14, dropY - 0.06);
    const cheekGeo = tracker.geo(new THREE.BoxGeometry(0.085, cheekH, 0.028));
    [-0.095, 0.095].forEach((cz) => {
      const cheek = new THREE.Mesh(cheekGeo, brassAgedMat);
      cheek.position.set(0, -0.10 - cheekH * 0.5, cz);
      rig.add(cheek);
    });

    const wheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(wheelR, tubeR, 10, 24)), wheelMat);
    wheel.position.y = -dropY;
    const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(wheelR * 0.34, wheelR * 0.34, 0.07, 14)), bronzeMat);
    hub.rotation.x = Math.PI * 0.5;
    hub.position.y = -dropY;
    const axle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.25, 10)), goldTrimMat);
    axle.rotation.x = Math.PI * 0.5;
    axle.position.y = -dropY;

    rig.add(stem, yokeBar, wheel, hub, axle);
    pulleyBracket.add(rig);
    return new THREE.Vector3(anchorPos.x, anchorPos.y - dropY, anchorPos.z);
  }

  const tipWheelCenter = addPulleyRig(1.0, tipAnchor, 0.24, 0.052, 0.38, brassBrightMat);
  const cwWheelCenter = addPulleyRig(0.28, cwAnchor, 0.18, 0.040, 0.32, brassAgedMat);

  // 连接配重轮与外端拉链轮的绷紧青铜拉索
  const cableStart = new THREE.Vector3(cwWheelCenter.x, cwWheelCenter.y + 0.17, cwWheelCenter.z);
  const cableEnd = new THREE.Vector3(tipWheelCenter.x, tipWheelCenter.y + 0.23, tipWheelCenter.z);
  const topCable = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.LineCurve3(cableStart, cableEnd), 6, 0.018, 6, false)),
    bronzeMat
  );
  pulleyBracket.add(topCable);

  // 柱侧配重链 + 车旋古铜圆柱配重锤（严格垂挂于 cwWheelCenter 正下方，零脱轨！）
  const cwDropLen = 2.25;
  const cwChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, cwDropLen, 8)), bronzeMat);
  cwChain.position.set(cwWheelCenter.x, cwWheelCenter.y - cwDropLen * 0.5, cwWheelCenter.z);
  const cwWeightY = cwWheelCenter.y - cwDropLen - 0.44;
  const cwWeight = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, -0.52),
      new THREE.Vector2(0.08, -0.44),
      new THREE.Vector2(0.15, -0.34),
      new THREE.Vector2(0.16,  0.34),
      new THREE.Vector2(0.10,  0.44),
      new THREE.Vector2(0.04,  0.50),
    ], 16)),
    brassAgedMat
  );
  cwWeight.position.set(cwWheelCenter.x, cwWeightY, cwWheelCenter.z);
  const cwBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.018, 8, 20)), goldTrimMat);
  cwBand.rotation.x = Math.PI * 0.5;
  cwBand.position.set(cwWheelCenter.x, cwWeightY, cwWheelCenter.z);
  pulleyBracket.add(cwChain, cwWeight, cwBand);
  group.add(pulleyBracket);

  const chainPivot = new THREE.Group();
  chainPivot.position.set(
    pulleyBracket.position.x + tipWheelCenter.x,
    pulleyBracket.position.y + tipWheelCenter.y,
    pulleyBracket.position.z + tipWheelCenter.z
  );
  group.add(chainPivot);

  const chainSlide = new THREE.Group();
  chainPivot.add(chainSlide);
  const linkGeo = tracker.geo(new THREE.TorusGeometry(0.072, 0.022, 7, 14));
  for (let i = 0; i < 17; i++) {
    const lk = new THREE.Mesh(linkGeo, i % 2 === 0 ? bronzeMat : brassAgedMat);
    lk.position.y = -0.16 - i * 0.165;
    lk.rotation.y = (i % 2) * Math.PI * 0.5;
    lk.scale.set(0.76, 1.25, 1.0);
    chainSlide.add(lk);
  }
  const pullRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.036, 10, 20)), goldTrimMat);
  pullRing.position.y = -3.14;
  const tasselMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.78 }));
  const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.072, 0.30, 10)), tasselMat);
  tassel.position.y = -3.44;
  chainSlide.add(pullRing, tassel);

  // 3 道自定义 ShaderMaterial 金色钟声波纹光环（鸣钟时自钟盘中心错峰扩散！）
  const chimeWaves = [];
  for (let i = 0; i < 3; i++) {
    const wGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
    const wMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(0xffd36e) },
        uOpacity: { value: 0.0 },
        uTime: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float ang = atan(p.y, p.x);
          float wobble = 0.018 * sin(ang * 12.0 + uTime * 9.0);
          float ring = smoothstep(0.09, 0.0, abs(r - (0.82 + wobble)));
          float inner = smoothstep(0.04, 0.0, abs(r - (0.68 - wobble * 0.7))) * 0.45;
          float alpha = (ring + inner) * uOpacity;
          gl_FragColor = vec4(uColor * 1.4, alpha);
        }
      `,
    }));
    const wMesh = new THREE.Mesh(wGeo, wMat);
    wMesh.position.set(0, clockCenterY, -5.25 + i * 0.14);
    wMesh.visible = false;
    group.add(wMesh);
    chimeWaves.push({ mesh: wMesh, mat: wMat, delay: i * 0.36 });
  }

  /* ==========================================================================
   * PASS 1 & 2: 左侧螺旋铁梯下口（衔接图书馆）+ 守钟日志台 + 高空风向标测风仪
   * ========================================================================== */

  // 3.1 左侧螺旋铁梯下口与哥特石亭罩（精准对应 portal library: x=-13.2, z=-0.6）
  const stairPavilion = new THREE.Group();
  stairPavilion.position.set(-13.2, 0, -2.0);
  group.add(stairPavilion);

  // 深邃螺旋楼梯井口（圆环石井沿 + 井内深影）
  const wellHoleMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x0b101d }));
  const wellHole = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.48, 28)), wellHoleMat);
  wellHole.rotation.x = -Math.PI * 0.5;
  wellHole.position.y = 0.025;
  stairPavilion.add(wellHole);

  const wellCurb = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.56, 0.16, 10, 28, Math.PI * 1.45)),
    stoneTrimMat
  );
  wellCurb.rotation.x = Math.PI * 0.5;
  wellCurb.rotation.z = Math.PI * 0.78;
  wellCurb.position.y = 0.12;
  stairPavilion.add(wellCurb);

  // 螺旋铁梯中心立柱 + 14 级螺旋铸铁扇形踏步（向井下盘旋延伸，遥应星穹图书馆！）
  const spiralPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.14, 5.2, 12)), ironMat);
  spiralPole.position.y = -0.25;
  const poleFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), brassBrightMat);
  poleFinial.position.y = 2.48;
  stairPavilion.add(spiralPole, poleFinial);

  const treadGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.07, 0.42));
  for (let i = 0; i < 14; i++) {
    const a = 0.6 + i * 0.42;
    const tread = new THREE.Mesh(treadGeo, ironMat);
    tread.position.set(Math.cos(a) * 0.68, -0.08 - i * 0.22, Math.sin(a) * 0.68);
    tread.rotation.y = -a;
    stairPavilion.add(tread);
  }

  // 半圈弧形铸铁护栏（前方面向 z+ 敞开迎客）
  const railArc = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.56, 0.045, 8, 28, Math.PI * 1.38)),
    ironMat
  );
  railArc.rotation.x = Math.PI * 0.5;
  railArc.rotation.z = Math.PI * 0.81;
  railArc.position.y = 1.02;
  stairPavilion.add(railArc);

  const railPostGeo = tracker.geo(new THREE.CylinderGeometry(0.030, 0.036, 0.74, 8));
  const railFootGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.072, 0.055, 8));
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.82 + (i / 8) * Math.PI * 1.36;
    const px = Math.cos(a) * 1.56;
    const pz = Math.sin(a) * 1.56;
    const post = new THREE.Mesh(railPostGeo, ironMat);
    post.position.set(px, 0.65, pz);
    const foot = new THREE.Mesh(railFootGeo, bronzeMat);
    foot.position.set(px, 0.295, pz);
    stairPavilion.add(post, foot);
  }

  // 哥特石亭罩（4 根纤细雪瓷石柱 + 三阶倒角檐口 + 鎏金脊肋尖顶蓝灰瓦亭盖 + 防过曝精工铁艺吊灯）
  [[-1.65, -1.65], [1.65, -1.65], [-1.65, 1.45], [1.65, 1.45]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.17, 3.6, 12)), stoneTrimMat);
    col.position.set(px, 1.8, pz);
    col.castShadow = true;
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.28, 0.44)), stoneMainMat);
    plinth.position.set(px, 0.14, pz);
    const plinthTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.08, 0.38)), stoneTrimMat);
    plinthTop.position.set(px, 0.32, pz);
    const colRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.018, 8, 16)), goldTrimMat);
    colRing.rotation.x = Math.PI * 0.5;
    colRing.position.set(px, 0.37, pz);
    stairPavilion.add(col, plinth, plinthTop, colRing);
  });

  const pavRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.slateRoof('#263d68'),
    roughness: 0.62,
    metalness: 0.16,
  }));
  const pavEaveLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.72, 0.12, 3.52)), stoneMainMat);
  pavEaveLow.position.set(0, 3.56, -0.1);
  const pavEave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.96, 0.16, 3.76)), stoneTrimMat);
  pavEave.position.set(0, 3.70, -0.1);
  const pavEaveGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.02, 0.042, 3.82)), goldTrimMat);
  pavEaveGold.position.set(0, 3.78, -0.1);
  const pavRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.86, 2.38, 4)), pavRoofMat);
  pavRoof.rotation.y = Math.PI * 0.25;
  pavRoof.position.set(0, 4.98, -0.1);
  // 四条斜脊鎏金瓦脊肋条
  const roofRibLen = Math.hypot(2.02, 2.38);
  const roofRibGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.048, roofRibLen, 8));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const pStart = new THREE.Vector3(sx * 2.02, 3.80, -0.1 + sz * 2.02);
    const pEnd = new THREE.Vector3(0, 6.16, -0.1);
    const dir = pEnd.clone().sub(pStart);
    const rib = new THREE.Mesh(roofRibGeo, brassAgedMat);
    rib.position.copy(pStart.clone().add(pEnd).multiplyScalar(0.5));
    rib.quaternion.setFromUnitVectors(upVec, dir.normalize());
    stairPavilion.add(rib);
  });
  const pavFinialBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.22, 0.16, 8)), goldTrimMat);
  pavFinialBase.position.set(0, 6.18, -0.1);
  const pavFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), goldTrimMat);
  pavFinial.scale.set(0.85, 1.55, 0.85);
  pavFinial.position.set(0, 6.46, -0.1);
  stairPavilion.add(pavEaveLow, pavEave, pavEaveGold, pavRoof, pavFinialBase, pavFinial);

  // 亭檐暖光铁艺小吊灯（压低 emissiveIntensity 至 1.28 防过曝烧白 + 6 根镂空锻铁灯笼肋条！）
  const pavLampGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff4d6,
    emissive: 0xffc66d,
    emissiveIntensity: 1.28,
    roughness: 0.22,
  }));
  const pavLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.155, 0.115, 0.34, 6)), pavLampGlowMat);
  pavLantern.position.set(0, 3.12, 1.35);
  const pavRibGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.36, 5));
  for (let ri = 0; ri < 6; ri++) {
    const ra = (ri / 6) * Math.PI * 2;
    const lr = new THREE.Mesh(pavRibGeo, ironMat);
    lr.position.set(Math.cos(ra) * 0.145, 3.12, 1.35 + Math.sin(ra) * 0.145);
    stairPavilion.add(lr);
  }
  // 锻铁顶檐锚座 + 连续吊链/吊杆 + 灯顶盖与灯底托（严密衔接 pavEave 底面 y = 3.54，彻底消除 25cm 悬空！）
  const pavChainMount = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.06, 0.06, 8)), ironMat);
  pavChainMount.position.set(0, 3.53, 1.35);
  const pavChainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 6)), ironMat);
  pavChainRod.position.set(0, 3.42, 1.35);
  const pavLanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.20, 0.12, 6)), ironMat);
  pavLanternCap.position.set(0, 3.33, 1.35);
  const pavLanternBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.09, 0.05, 6)), ironMat);
  pavLanternBase.position.set(0, 2.94, 1.35);
  const pavLinkGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.009, 6, 12));
  [3.40, 3.45, 3.50].forEach((ly, li) => {
    const link = new THREE.Mesh(pavLinkGeo, ironMat);
    link.position.set(0, ly, 1.35);
    if (li % 2 === 1) link.rotation.y = Math.PI * 0.5;
    stairPavilion.add(link);
  });
  const pavLight = new THREE.PointLight(0xffcb78, 2.2, 10, 1.6);
  pavLight.position.set(0, 2.95, 1.45);
  stairPavilion.add(pavChainMount, pavChainRod, pavLanternCap, pavLanternBase, pavLantern, pavLight);

  // 3.2 钟塔维护日志石台（微交互⑤，x = -10.2, z = -2.2；交互触发点 -10.2, -1.4）
  const logDeskGroup = new THREE.Group();
  logDeskGroup.position.set(-10.2, 0, -2.35);
  logDeskGroup.rotation.y = 0.22;
  group.add(logDeskGroup);

  // 阶梯八角雪瓷底座 + 八角凹槽柱身 + 淡金颈环 + 斜面读经台板（告别白方箱！）
  const deskPlinth1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.52, 0.14, 8)), stoneMainMat);
  deskPlinth1.position.y = 0.07;
  deskPlinth1.rotation.y = Math.PI / 8;
  deskPlinth1.castShadow = true;
  deskPlinth1.receiveShadow = true;
  const deskPlinth2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.42, 0.12, 8)), stoneTrimMat);
  deskPlinth2.position.y = 0.19;
  deskPlinth2.rotation.y = Math.PI / 8;
  const deskBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.015, 8, 8)), goldTrimMat);
  deskBaseGold.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
  deskBaseGold.position.y = 0.255;

  const deskShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.29, 0.64, 8)), stoneMainMat);
  deskShaft.position.y = 0.57;
  deskShaft.rotation.y = Math.PI / 8;
  deskShaft.castShadow = true;
  const deskFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.58, 8));
  for (let fk = 0; fk < 8; fk++) {
    const fa = (fk + 0.5) * (Math.PI / 4);
    const fl = new THREE.Mesh(deskFluteGeo, stoneTrimMat);
    fl.position.set(Math.cos(fa) * 0.258, 0.57, Math.sin(fa) * 0.258);
    logDeskGroup.add(fl);
  }
  const deskGoldNeck = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.265, 0.018, 8, 16)), goldTrimMat);
  deskGoldNeck.rotation.x = Math.PI * 0.5;
  deskGoldNeck.position.y = 0.89;
  const deskCapital = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.25, 0.14, 8)), stoneTrimMat);
  deskCapital.position.y = 0.96;
  deskCapital.rotation.y = Math.PI / 8;

  const deskSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.12, 0.76)), stoneTrimMat);
  deskSlope.position.set(0, 1.06, 0.06);
  deskSlope.rotation.x = 0.32;
  deskSlope.castShadow = true;
  const deskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.045, 0.036)), goldTrimMat);
  deskLip.position.set(0, 0.995, 0.435);
  deskLip.rotation.x = 0.32;
  logDeskGroup.add(deskPlinth1, deskPlinth2, deskBaseGold, deskShaft, deskGoldNeck, deskCapital, deskSlope, deskLip);

  // 摊开双页守钟维护日志（定制 CanvasTexture）
  const logTex = createKeeperLogTex(THREE, tracker, H);
  const logBookBase = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.84, 0.06, 0.56)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4c2416, roughness: 0.78 }))
  );
  logBookBase.position.set(-0.06, 1.13, 0.08);
  logBookBase.rotation.x = 0.32;
  const logPages = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.78, 0.5)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: logTex, roughness: 0.85 }))
  );
  logPages.position.set(-0.06, 1.168, 0.092);
  logPages.rotation.x = -Math.PI * 0.5 + 0.32;
  logDeskGroup.add(logBookBase, logPages);

  // 黄铜防风小提灯与鹅毛墨水瓶
  const inkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.065, 0.1, 8)), ironMat);
  inkwell.position.set(0.42, 1.15, -0.02);
  const quill = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.035, 0.34, 5)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 }))
  );
  quill.position.set(0.45, 1.32, -0.02);
  quill.rotation.z = -0.35;
  logDeskGroup.add(inkwell, quill);

  // 3.3 升级高空黄铜风向标与三杯凹面测风仪（微交互④，x = -6.75, z = -2.15；八角雪瓷底座 + 雕花黄铜箭羽 + 凹面风杯 + 清晰气压表！）
  const vaneGroup = new THREE.Group();
  vaneGroup.position.set(-6.75, 0, -2.15);
  group.add(vaneGroup);

  const vaneBase1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.62, 0.16, 8)), stoneTrimMat);
  vaneBase1.position.y = 0.08;
  vaneBase1.rotation.y = Math.PI / 8;
  const vaneBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.40, 0.50, 0.72, 8)), stoneTrimMat);
  vaneBase.position.y = 0.52;
  vaneBase.rotation.y = Math.PI / 8;
  vaneBase.castShadow = true;
  const vaneCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.42, 0.10, 8)), stoneTrimMat);
  vaneCap.position.y = 0.92;
  vaneCap.rotation.y = Math.PI / 8;
  const vaneCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.32, 0.24, 12)), bronzeMat);
  vaneCollar.position.y = 1.08;
  const vaneGoldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.455, 0.022, 8, 8)), goldTrimMat);
  vaneGoldBand.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
  vaneGoldBand.position.y = 0.865;
  const vanePole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.050, 0.072, 2.65, 14)), bronzeMat);
  vanePole.position.y = 2.38;
  // 八角柱身 8 条精致雪瓷雕棱 + 底座香槟金箍环
  const vaneFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.030, 0.68, 8));
  for (let vf = 0; vf < 8; vf++) {
    const va = (vf + 0.5) * (Math.PI / 4);
    const vfl = new THREE.Mesh(vaneFluteGeo, stoneMainMat);
    vfl.position.set(Math.cos(va) * 0.435, 0.52, Math.sin(va) * 0.435);
    vaneGroup.add(vfl);
  }
  const vaneBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.018, 8, 8)), goldTrimMat);
  vaneBaseGold.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
  vaneBaseGold.position.y = 0.165;
  vaneGroup.add(vaneBase1, vaneBase, vaneCap, vaneCollar, vaneGoldBand, vaneBaseGold, vanePole);

  // 东南西北方位十字黄铜臂
  const crossArmA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 1.24, 8)), brassAgedMat);
  crossArmA.rotation.z = Math.PI * 0.5;
  crossArmA.position.y = 2.90;
  const crossArmB = crossArmA.clone();
  crossArmB.rotation.set(Math.PI * 0.5, 0, 0);
  vaneGroup.add(crossArmA, crossArmB);
  [[0.65, 0], [-0.65, 0], [0, 0.65], [0, -0.65]].forEach(([ox, oz]) => {
    const tipBall = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.056, 0)), goldTrimMat);
    tipBall.position.set(ox, 2.90, oz);
    vaneGroup.add(tipBall);
  });

  // 雕花黄铜箭羽风向标本体（ExtrudeGeometry 雕花尾羽 + 尖矛箭首 + 雅致展翼鹰雕）
  const vaneArrowPivot = new THREE.Group();
  vaneArrowPivot.position.y = 3.58;
  vaneGroup.add(vaneArrowPivot);

  const arrowShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 1.68, 10)), goldTrimMat);
  arrowShaft.rotation.z = Math.PI * 0.5;
  const arrowHead = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.105, 0.36, 4)), goldTrimMat);
  arrowHead.rotation.z = -Math.PI * 0.5;
  arrowHead.position.x = 0.94;

  const fletchShape = new THREE.Shape();
  fletchShape.moveTo(0, 0);
  fletchShape.quadraticCurveTo(-0.18, 0.22, -0.52, 0.20);
  fletchShape.lineTo(-0.40, 0.06);
  fletchShape.lineTo(-0.56, 0.0);
  fletchShape.lineTo(-0.40, -0.06);
  fletchShape.lineTo(-0.52, -0.20);
  fletchShape.quadraticCurveTo(-0.18, -0.22, 0, 0);
  fletchShape.closePath();
  const fletchGeo = tracker.geo(new THREE.ExtrudeGeometry(fletchShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  }));
  fletchGeo.translate(0, 0, -0.012);
  const arrowTail = new THREE.Mesh(fletchGeo, brassBrightMat);
  arrowTail.position.x = -0.34;
  const vaneRingOrn = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.018, 8, 18)), goldTrimMat);
  vaneRingOrn.position.set(0.10, 0.14, 0);
  vaneArrowPivot.add(arrowShaft, arrowHead, arrowTail, vaneRingOrn);

  // 侧臂三杯真实空心凹面风速旋转仪（增设 S 形黄铜卷草斜撑托架 + 杆身抱箍，告别直方棍！）
  const anemoBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.75, 0.048, 0.048)), bronzeMat);
  anemoBracket.position.set(0.38, 2.40, 0);
  const anemoPoleCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.088, 0.14, 12)), brassAgedMat);
  anemoPoleCollar.position.set(0, 2.40, 0);
  const anemoScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, 2.02, 0),
    new THREE.Vector3(0.24, 2.12, 0),
    new THREE.Vector3(0.34, 2.30, 0),
    new THREE.Vector3(0.58, 2.39, 0),
  ]);
  const anemoScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(anemoScrollCurve, 16, 0.018, 8, false)), goldTrimMat);
  const anemoScrollCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.082, 0.08, 12)), bronzeMat);
  anemoScrollCollar.position.set(0, 2.02, 0);
  vaneGroup.add(anemoPoleCollar, anemoScroll, anemoScrollCollar);
  const anemoSpinPivot = new THREE.Group();
  anemoSpinPivot.position.set(0.74, 2.68, 0);
  const anemoShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8)), brassAgedMat);
  anemoShaft.position.y = -0.14;
  anemoSpinPivot.add(anemoShaft);

  const cupMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8b86a,
    roughness: 0.28,
    metalness: 0.84,
    side: THREE.DoubleSide,
  }));
  const cupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.052, 0.018),
    new THREE.Vector2(0.092, 0.056),
    new THREE.Vector2(0.112, 0.102),
  ], 16));
  const cupRimGeo = tracker.geo(new THREE.TorusGeometry(0.112, 0.010, 6, 16));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 6)), brassBrightMat);
    arm.rotation.z = Math.PI * 0.5;
    arm.rotation.y = -a;
    arm.position.set(Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18);
    const cupHolder = new THREE.Group();
    cupHolder.position.set(Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38);
    cupHolder.rotation.y = -a;
    const cup = new THREE.Mesh(cupGeo, cupMat);
    cup.rotation.x = Math.PI * 0.5;
    const rim = new THREE.Mesh(cupRimGeo, goldTrimMat);
    rim.position.z = 0.102;
    cupHolder.add(cup, rim);
    anemoSpinPivot.add(arm, cupHolder);
  }
  vaneGroup.add(anemoBracket, anemoSpinPivot);

  // 高清晰定制雪瓷蓝金气压表（独立表盘贴图 + 拱形表镜 + 黄铜表圈）
  const baroTex = createBarometerDialTex(THREE, tracker);
  const dialFace = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.22, 28)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: baroTex ? 0xffffff : 0xf4f8fc, map: baroTex, roughness: 0.25 }))
  );
  dialFace.position.set(0, 1.62, 0.128);
  const dialRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.028, 10, 28)), brassBrightMat);
  dialRim.position.set(0, 1.62, 0.128);
  const dialBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.235, 0.235, 0.08, 24)), bronzeMat);
  dialBack.rotation.x = Math.PI * 0.5;
  dialBack.position.set(0, 1.62, 0.08);
  const dialClamp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.092, 0.092, 0.16, 12)), brassAgedMat);
  dialClamp.position.set(0, 1.62, 0);
  const dialHand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.16, 0.008)), goldTrimMat);
  dialHand.position.set(0.032, 1.655, 0.136);
  dialHand.rotation.z = -0.58;
  const dialPin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), goldTrimMat);
  dialPin.position.set(0, 1.62, 0.138);
  vaneGroup.add(dialBack, dialClamp, dialFace, dialRim, dialHand, dialPin);

  // 调试风向标时激起的掠过露台螺旋风丝粒子带（ShaderMaterial 动态涡旋风丝）
  const windRibbonCount = 6;
  const windRibbons = [];
  for (let i = 0; i < windRibbonCount; i++) {
    const pts = [];
    for (let s = 0; s <= 24; s++) {
      const t = s / 24;
      const x = -11 + t * 22;
      const y = 1.2 + i * 0.48 + Math.sin(t * Math.PI * 3.0 + i) * 0.42;
      const z = -1.6 + Math.cos(t * Math.PI * 2.4 + i * 1.1) * 1.35;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = tracker.geo(new THREE.TubeGeometry(curve, 36, 0.036, 6, false));
    const tubeMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color(0xdbeafe) },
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
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float head = fract(uTime * 0.72);
          float streak = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
          float pulse = 0.5 + 0.5 * sin(vUv.x * 18.0 - uTime * 9.0);
          float wave = smoothstep(0.32, 0.0, abs(vUv.x - head));
          float alpha = streak * (0.35 * pulse + 0.85 * wave) * uOpacity;
          gl_FragColor = vec4(uColor * 1.35, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(tubeGeo, tubeMat);
    mesh.visible = false;
    group.add(mesh);
    windRibbons.push({ mesh, mat: tubeMat, phase: i * 0.55 });
  }

  /* ==========================================================================
   * PASS 2: 中右观风扶栏全景导览牌 + 右侧暖阳石阶与萌萌「钟塔橘猫」
   * ========================================================================== */

  // 4.1 独立黄铜斜置「阿斯拉全景观景方位盘」（x = 4.0, z = 2.55；抬升仰角黄铜 U 形叉架使斜盘底缘 0.91 > 柱顶 0.90 彻底零穿模！）
  const overlookGroup = new THREE.Group();
  overlookGroup.position.set(4.0, 0, 2.55);
  group.add(overlookGroup);

  const dialPedBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.38, 0.14, 8)), stoneTrimMat);
  dialPedBase.position.y = 0.07;
  dialPedBase.rotation.y = Math.PI / 8;
  const dialPedBase2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.31, 0.08, 8)), stoneMainMat);
  dialPedBase2.position.y = 0.18;
  dialPedBase2.rotation.y = Math.PI / 8;
  const dialPedShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.21, 0.62, 8)), stoneTrimMat);
  dialPedShaft.position.y = 0.51;
  dialPedShaft.rotation.y = Math.PI / 8;
  dialPedShaft.castShadow = true;
  const dialFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.020, 0.56, 6));
  for (let df = 0; df < 8; df++) {
    const da = (df + 0.5) * (Math.PI / 4);
    const fl = new THREE.Mesh(dialFluteGeo, stoneMainMat);
    fl.position.set(Math.cos(da) * 0.175, 0.51, Math.sin(da) * 0.175);
    overlookGroup.add(fl);
  }
  const dialPedCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.17, 0.10, 8)), stoneTrimMat);
  dialPedCap.position.y = 0.85;
  dialPedCap.rotation.y = Math.PI / 8;
  const dialPedGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.020, 8, 20)), goldTrimMat);
  dialPedGold.rotation.x = Math.PI * 0.5;
  dialPedGold.position.y = 0.895;
  // 精雕黄铜 U 形仰角托架 + 俯仰半圆刻度弧 + 双侧锁紧铜旋钮（物理承托斜置方位盘，零穿柱顶！）
  const yokeBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.15, 0.07, 16)), bronzeMat);
  yokeBase.position.y = 0.935;
  const yokeArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.022, 8, 20, Math.PI)), brassAgedMat);
  yokeArc.rotation.z = Math.PI;
  yokeArc.position.y = 1.12;
  const yokeKnobGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.06, 10));
  yokeKnobGeo.rotateZ(Math.PI * 0.5);
  [-0.22, 0.22].forEach((kx) => {
    const kn = new THREE.Mesh(yokeKnobGeo, goldTrimMat);
    kn.position.set(kx, 1.12, 0);
    overlookGroup.add(kn);
  });
  overlookGroup.add(dialPedBase, dialPedBase2, dialPedShaft, dialPedCap, dialPedGold, yokeBase, yokeArc);

  // 斜置圆形拉丝黄铜 + 皇家蓝珐琅全景方位盘 + 立体黄铜观景指针（圆心 y = 1.12，倾斜 24° 底缘 y = 0.91 > 0.90 零穿石柱！）
  const panoDialTilt = new THREE.Group();
  panoDialTilt.position.set(0, 1.12, 0);
  panoDialTilt.rotation.x = 0.42; // 优雅向观者微微倾斜 24°
  const panoTex = createPanoramicDialTex(THREE, tracker);
  const panoHousing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.43, 0.065, 32)), brassAgedMat);
  const panoUnderBoss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.12, 0.05, 16)), bronzeMat);
  panoUnderBoss.position.y = -0.05;
  const panoBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.455, 0.030, 10, 36)), brassBrightMat);
  panoBezel.rotation.x = Math.PI * 0.5;
  panoBezel.position.y = 0.032;
  const panoPlate = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.43, 36)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: panoTex ? 0xffffff : 0x1644a8,
      map: panoTex,
      roughness: 0.22,
      metalness: 0.24,
      clearcoat: 0.85,
    }))
  );
  panoPlate.rotation.x = -Math.PI * 0.5;
  panoPlate.position.y = 0.036;
  const panoNeedle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024, 0.34, 4)), goldTrimMat);
  panoNeedle.rotation.x = -Math.PI * 0.5;
  panoNeedle.position.set(0, 0.056, -0.06);
  const panoHub = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 12, 10)), goldTrimMat);
  panoHub.position.y = 0.056;
  panoDialTilt.add(panoHousing, panoUnderBoss, panoBezel, panoPlate, panoNeedle, panoHub);
  overlookGroup.add(panoDialTilt);

  // 4.2 右侧落地雕花石卧榻 + 红金织锦厚软垫（四角垂卧流苏零穿石台）+ 青瓷猫碗 + 稳落台面小鱼干木盒 + 3A 蜷卧晒太阳橘猫
  const catCorner = new THREE.Group();
  catCorner.position.set(8.95, 0, -1.75);
  group.add(catCorner);

  // 稳固埋地雕花台基（深入 y = -0.05 彻底消灭整块浮空离地穿帮！）+ 四角雕花墩头与正面雪瓷浮雕饰板
  const plinthSkirt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.38, 0.14, 2.18)), stoneDarkMat);
  plinthSkirt.position.set(0, 0.02, 0.12); // 底面 y = -0.05 牢牢扎根大理石地坪！
  const stepBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.26, 0.16, 2.06)), stoneMainMat);
  stepBot.position.set(0, 0.12, 0.12); // 顶面 y = 0.20
  stepBot.castShadow = true;
  stepBot.receiveShadow = true;
  const stepBotTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.32, 0.042, 2.12)), stoneTrimMat);
  stepBotTrim.position.set(0, 0.19, 0.12);
  const stepBotGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.30, 0.022, 2.10)), goldTrimMat);
  stepBotGold.position.set(0, 0.165, 0.12);
  const stepTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.68, 0.26, 1.46)), stoneTrimMat);
  stepTop.position.set(0.06, 0.33, -0.10); // 顶面 y = 0.46
  stepTop.castShadow = true;
  stepTop.receiveShadow = true;
  const seatGoldMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.032, 1.52)), goldTrimMat);
  seatGoldMold.position.set(0.06, 0.445, -0.10);
  // 石卧榻正面三格凹槽浮雕与雕花小角墩（消除大白方块阶梯感！）
  const seatFrontInsetGeo = tracker.geo(new THREE.BoxGeometry(0.70, 0.14, 0.028));
  [-0.78, 0.06, 0.90].forEach((ix) => {
    const ins = new THREE.Mesh(seatFrontInsetGeo, stoneMainMat);
    ins.position.set(ix, 0.33, 0.635);
    catCorner.add(ins);
  });
  [[-1.26, 0.61], [1.38, 0.61]].forEach(([px, pz]) => {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.28, 0.18)), stoneTrimMat);
    pier.position.set(px, 0.33, pz);
    catCorner.add(pier);
  });
  catCorner.add(plinthSkirt, stepBot, stepBotTrim, stepBotGold, stepTop, seatGoldMold);

  // 带优雅弧线哥特雕花靠背与左右卷草石扶手（落地雕花石卧榻！）
  const backShape = new THREE.Shape();
  backShape.moveTo(-1.38, 0);
  backShape.lineTo(-1.38, 0.72);
  backShape.quadraticCurveTo(-1.12, 0.96, -0.66, 0.94);
  backShape.quadraticCurveTo(0, 1.26, 0.66, 0.94);
  backShape.quadraticCurveTo(1.12, 0.96, 1.38, 0.72);
  backShape.lineTo(1.38, 0);
  backShape.closePath();
  const backGeo = tracker.geo(new THREE.ExtrudeGeometry(backShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 24,
  }));
  backGeo.translate(0, 0, -0.14);
  const windWall = new THREE.Mesh(backGeo, stoneTrimMat);
  windWall.position.set(0.06, 0.45, -0.84);
  windWall.castShadow = true;
  windWall.receiveShadow = true;
  catCorner.add(windWall);

  // 雕花靠背正面雪瓷凹陷框线与淡金弧线压边（删除卡猫耳的菱形 backCrest，消除棉花糖平滑块感！）
  [-0.84, 0.06, 0.96].forEach((px, idx) => {
    const pw = idx === 1 ? 0.86 : 0.66;
    const ph = idx === 1 ? 0.66 : 0.46;
    const py = idx === 1 ? 0.96 : 0.86;
    const recess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, ph, 0.028)), stoneMainMat);
    recess.position.set(px, py, -0.668);
    const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw + 0.06, 0.032, 0.036)), stoneTrimMat);
    frameTop.position.set(px, py + ph * 0.5, -0.662);
    const frameBot = frameTop.clone();
    frameBot.position.y = py - ph * 0.5;
    const goldEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw - 0.06, 0.018, 0.034)), goldTrimMat);
    goldEdge.position.set(px, py + ph * 0.5 - 0.036, -0.660);
    catCorner.add(recess, frameTop, frameBot, goldEdge);
  });
  const backCrestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.30, 1.17, -0.675),
    new THREE.Vector3(-0.60, 1.39, -0.675),
    new THREE.Vector3( 0.06, 1.55, -0.675),
    new THREE.Vector3( 0.72, 1.39, -0.675),
    new THREE.Vector3( 1.42, 1.17, -0.675),
  ]);
  const backGoldCrest = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(backCrestCurve, 28, 0.018, 8, false)),
    goldTrimMat
  );
  const backGoldBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.60, 0.026, 0.034)), goldTrimMat);
  backGoldBase.position.set(0.06, 0.56, -0.668);
  catCorner.add(backGoldCrest, backGoldBase);

  // 左右雕花卷草石卧榻扶手（Bolster Scroll Arms：先沿 Z 居中再 rotateY(-PI/2) 使卷草朝 +Z 向前探出，稳妥置于座垫左右两侧且零穿 windWall！）
  const armShape = new THREE.Shape();
  armShape.moveTo(0, 0);
  armShape.lineTo(0, 0.46);
  armShape.quadraticCurveTo(0.24, 0.56, 0.42, 0.36);
  armShape.quadraticCurveTo(0.54, 0.22, 0.52, 0);
  armShape.closePath();
  const armGeo = tracker.geo(new THREE.ExtrudeGeometry(armShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.020,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  armGeo.translate(0, 0, -0.11);
  armGeo.rotateY(-Math.PI * 0.5);
  [-1.13, 1.25].forEach((ax) => {
    const arm = new THREE.Mesh(armGeo, stoneTrimMat);
    arm.position.set(ax, 0.455, -0.68);
    arm.castShadow = true;
    catCorner.add(arm);
  });

  // 圆润饱满红金织锦软垫（手动归一化 UV 至 [0..1, 0..1] 彻底消灭正中竖缝！悬离石台顶 1.2cm 零 Z-fighting！）
  const blanketTex = createPlaidBlanketTex(THREE, tracker);
  const blanketMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: blanketTex ? 0xffffff : 0x8b1e2d,
    map: blanketTex,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const cW = 0.92, cD = 0.58, cR = 0.14;
  const cushShape = new THREE.Shape();
  cushShape.moveTo(-cW + cR, -cD);
  cushShape.lineTo(cW - cR, -cD);
  cushShape.quadraticCurveTo(cW, -cD, cW, -cD + cR);
  cushShape.lineTo(cW, cD - cR);
  cushShape.quadraticCurveTo(cW, cD, cW - cR, cD);
  cushShape.lineTo(-cW + cR, cD);
  cushShape.quadraticCurveTo(-cW, cD, -cW, cD - cR);
  cushShape.lineTo(-cW, -cD + cR);
  cushShape.quadraticCurveTo(-cW, -cD, -cW + cR, -cD);
  cushShape.closePath();
  const cushGeo = tracker.geo(new THREE.ExtrudeGeometry(cushShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.034,
    bevelSegments: 4,
    curveSegments: 16,
  }));
  cushGeo.rotateX(Math.PI * 0.5);
  cushGeo.computeBoundingBox();
  if (cushGeo.boundingBox && cushGeo.attributes.position && cushGeo.attributes.uv) {
    const cbb = cushGeo.boundingBox;
    const cPos = cushGeo.attributes.position;
    const cUv = cushGeo.attributes.uv;
    const spanX = Math.max(1e-4, cbb.max.x - cbb.min.x);
    const spanZ = Math.max(1e-4, cbb.max.z - cbb.min.z);
    for (let ci = 0; ci < cPos.count; ci++) {
      cUv.setXY(ci, (cPos.getX(ci) - cbb.min.x) / spanX, (cPos.getZ(ci) - cbb.min.z) / spanZ);
    }
    cUv.needsUpdate = true;
  }
  const cushion = new THREE.Mesh(cushGeo, blanketMat);
  cushion.position.set(0.03, 0.548, -0.10); // 底面 0.472 > 0.46 零穿模，顶面 0.580！
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  catCorner.add(cushion);

  // 软垫四角垂卧香槟金丝流苏（自然平贴躺卧于 stepTop 顶面 y = 0.46 之上，彻底消除流苏穿入石台 13cm 穿模！）
  const cornerTasselGeo = tracker.geo(new THREE.ConeGeometry(0.034, 0.14, 10));
  const cornerKnotGeo = tracker.geo(new THREE.SphereGeometry(0.030, 10, 8));
  [
    [-0.90,  0.46, -0.82,  0.82],
    [ 0.96,  0.46,  0.82,  0.82],
    [-0.90, -0.64, -0.82, -0.68],
    [ 0.96, -0.64,  0.82, -0.68],
  ].forEach(([tx, tz, dx, dz]) => {
    const knot = new THREE.Mesh(cornerKnotGeo, goldTrimMat);
    knot.position.set(tx, 0.505, tz);
    const ts = new THREE.Mesh(cornerTasselGeo, goldTrimMat);
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len, uz = dz / len;
    ts.position.set(tx + ux * 0.075, 0.494, tz + uz * 0.075);
    ts.quaternion.setFromUnitVectors(upVec, new THREE.Vector3(-ux, 0.22, -uz).normalize());
    catCorner.add(knot, ts);
  });

  // 青瓷釉面猫碗（DoubleSide 釉瓷 + 加厚碗沿 + 精准置顶金边，整体缩至 0.65 校正 43.6cm 洗脸盆比例！）
  const celadonMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcbe8df,
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 0.94,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
  }));
  const bowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.188, 0.048),
    new THREE.Vector2(0.218, 0.114),
    new THREE.Vector2(0.214, 0.124),
    new THREE.Vector2(0.194, 0.124),
    new THREE.Vector2(0.184, 0.110),
    new THREE.Vector2(0.162, 0.068),
    new THREE.Vector2(0.118, 0.028),
    new THREE.Vector2(0.004, 0.028),
  ], 28));
  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(-1.03, 0.202, 0.91);
  bowlGroup.scale.setScalar(0.65);
  const bowl = new THREE.Mesh(bowlGeo, celadonMat);
  bowl.castShadow = true;
  const bowlGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.205, 0.011, 10, 28)), goldTrimMat);
  bowlGoldRim.rotation.x = Math.PI * 0.5;
  bowlGoldRim.position.set(0, 0.122, 0);
  const bowlWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.178, 22)),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0xa5d6fa, roughness: 0.06, metalness: 0.12, clearcoat: 1.0 }))
  );
  bowlWater.rotation.x = -Math.PI * 0.5;
  bowlWater.position.set(0, 0.093, 0);
  bowlGroup.add(bowl, bowlGoldRim, bowlWater);
  catCorner.add(bowlGroup);

  // 精致小鱼干胡桃木盒（移至前阶中央偏左 -0.46, 0.202, 0.92，彻底修复左角悬空 6cm 与开盖穿入 stepTop 16cm！）
  const woodBoxGroup = new THREE.Group();
  woodBoxGroup.position.set(-0.46, 0.202, 0.92);
  woodBoxGroup.rotation.y = 0.14;
  const walnutBoxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3a22, roughness: 0.54, metalness: 0.06 }));
  const boxFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.024, 0.25)), walnutBoxMat);
  boxFloor.position.y = 0.012;
  const boxWallF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.11, 0.024)), walnutBoxMat);
  boxWallF.position.set(0, 0.06, 0.113);
  const boxWallB = boxWallF.clone(); boxWallB.position.z = -0.113;
  const boxWallL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.11, 0.21)), walnutBoxMat);
  boxWallL.position.set(-0.168, 0.06, 0);
  const boxWallR = boxWallL.clone(); boxWallR.position.x = 0.168;
  const boxLiner = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.30, 0.19)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4e6ca, roughness: 0.88 }))
  );
  boxLiner.rotation.x = -Math.PI * 0.5;
  boxLiner.position.y = 0.028;
  const boxLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.020, 0.24)), walnutBoxMat);
  boxLid.position.set(0, 0.205, -0.175);
  boxLid.rotation.x = -1.18;
  const boxClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.032, 0.018)), goldTrimMat);
  boxClasp.position.set(0, 0.075, 0.128);
  woodBoxGroup.add(boxFloor, boxWallF, boxWallB, boxWallL, boxWallR, boxLiner, boxLid, boxClasp);

  const driedFishMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd9e6f6, roughness: 0.34, metalness: 0.45 }));
  const fishBodyGeo = tracker.geo(new THREE.CapsuleGeometry(0.016, 0.088, 4, 8));
  const fishTailGeo = tracker.geo(new THREE.ConeGeometry(0.018, 0.032, 3));
  for (let i = 0; i < 5; i++) {
    const fg = new THREE.Group();
    const fb = new THREE.Mesh(fishBodyGeo, driedFishMat);
    fb.rotation.z = Math.PI * 0.5;
    const ft = new THREE.Mesh(fishTailGeo, driedFishMat);
    ft.rotation.z = Math.PI * 0.5;
    ft.position.x = 0.062;
    fg.add(fb, ft);
    fg.position.set(-0.085 + i * 0.042, 0.048 + (i % 2) * 0.014, (i % 2 === 0 ? -0.02 : 0.02));
    fg.rotation.y = 0.18 + (i - 2) * 0.22;
    woodBoxGroup.add(fg);
  }
  catCorner.add(woodBoxGroup);

  // 雪瓷蓝金猫薄荷小花盆（内收至 1.12, 0.58, 0.32 稳坐 stepTop 平台内部零探边，同步对接 props.js 精工霜绿叶簇！）
  const potMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.18, 0.13, 0.24, 18)),
    stoneTrimMat
  );
  potMesh.position.set(1.12, 0.58, 0.32);
  const potBlueBand = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.168, 0.148, 0.065, 18, 1, true)),
    royalEnamelMat
  );
  potBlueBand.position.set(1.12, 0.61, 0.32);
  const potGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.012, 8, 20)), goldTrimMat);
  potGoldRim.rotation.x = Math.PI * 0.5;
  potGoldRim.position.set(1.12, 0.70, 0.32);
  const mintLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.72 }));
  const mintCrown = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.20, 0)), mintLeafMat);
  mintCrown.position.set(1.12, 0.80, 0.32);
  catCorner.add(potMesh, potBlueBand, potGoldRim, mintCrown);

  // 3A 毛绒蜷卧/揣手晒太阳「钟塔橘猫」安稳卧于红金织锦软垫中央（y = 0.580，比例精校至 0.58 告别 1.3m 美洲狮尺度！）
  const orangeCat = createClocktowerOrangeCat(THREE, tracker);
  orangeCat.root.position.set(0.03, 0.580, -0.09);
  orangeCat.root.scale.setScalar(0.58);
  orangeCat.root.rotation.y = 0.28;
  catCorner.add(orangeCat.root);

  // 投喂橘猫爆发的 14 颗立体粉红与暖金 3D 爱心 + 星光粒子
  const heartGeo = createHeartGeometry(THREE, tracker);
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const catParticles = [];
  for (let i = 0; i < 14; i++) {
    const isHeart = i < 10;
    const colHex = i % 3 === 0 ? 0xff7eb6 : i % 3 === 1 ? 0xffd166 : 0xff9ec4;
    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: colHex,
      transparent: true,
      opacity: 0,
    }));
    const pMesh = new THREE.Mesh(isHeart ? heartGeo : starGeo, pMat);
    pMesh.visible = false;
    group.add(pMesh);
    catParticles.push({
      mesh: pMesh,
      mat: pMat,
      age: 99,
      life: 1.8,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      baseScale: isHeart ? (0.62 + (i % 4) * 0.14) : 0.75,
    });
  }

  /* ==========================================================================
   * PASS 2: 东侧观景街灯（已移除阻挡左蓝旗的 lampL，对称古铜壁灯由 props.js 挂载于拱柱！）& 石灯笼 & 长椅
   * ========================================================================== */

  const lamps = [];
  const lampR = H.createWroughtIronLamp(tracker, { height: 4.15, doubleHead: true, color: 0xffce73, withLight: true });
  lampR.group.position.set(14.2, 0, -3.35);
  group.add(lampR.group);
  lamps.push(lampR);

  const lanterns = [];
  [[-15.6, 2.75], [15.5, 2.75]].forEach(([lx, lz]) => {
    const lan = H.createStoneLantern(tracker, { height: 1.58, color: 0xffd27a, withLight: false });
    lan.group.position.set(lx, 0, lz);
    group.add(lan.group);
    lanterns.push(lan);
  });

  // 露台东侧避风处的一张观景木长椅
  const bench = H.createWoodenBench(tracker, { scale: 1.05 });
  bench.position.set(13.6, 0, -0.35);
  bench.rotation.y = -0.38;
  group.add(bench);

  /* ==========================================================================
   * PASS 2 & 3: 流线白鸽群（3 只精准停栖在窗台石槛与拱柱柱头 + 5 只高空盘旋，绝不飘在钟面 II 处！）
   * ========================================================================== */

  const pigeonBodyMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.72, metalness: 0.02 }));
  const pigeonTipMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcad6e6, roughness: 0.76, metalness: 0.02 }));
  const pigeonBeakMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdfb154, roughness: 0.45 }));

  const perchConfigs = [
    { x: -5.55, y: 1.32, z: -5.22, rotY:  0.65, scale: 0.96 }, // 左雪瓷窗台石槛（脚爪精准踩于 y=1.16 石面！）
    { x:  5.65, y: 1.32, z: -5.22, rotY: -0.72, scale: 0.94 }, // 右雪瓷窗台石槛
    { x:  6.85, y: 6.32, z: -5.12, rotY: -0.58, scale: 0.98 }, // 右拱门柱头石台
  ];

  const pigeons = [];
  for (let i = 0; i < 8; i++) {
    const isPerched = i < perchConfigs.length;
    const p = createPigeon(THREE, tracker, pigeonBodyMat, pigeonTipMat, pigeonBeakMat, { perched: isPerched });
    if (isPerched) {
      const pc = perchConfigs[i];
      p.group.position.set(pc.x, pc.y, pc.z);
      p.group.rotation.y = pc.rotY;
      p.group.scale.setScalar(pc.scale);
      group.add(p.group);
      pigeons.push({
        ...p,
        perched: true,
        homeX: pc.x,
        homeY: pc.y,
        homeZ: pc.z,
        homeRotY: pc.rotY,
        phase: i * 1.9,
        scatterX: 0, scatterY: 0, scatterZ: 0,
        svx: 0, svy: 0, svz: 0,
      });
    } else {
      const fi = i - perchConfigs.length;
      const orbitR = 9.2 + (fi % 3) * 2.6;
      const baseY = 11.4 + (fi % 3) * 1.35;
      const phase = (fi / 5) * Math.PI * 2 + 0.55;
      p.group.scale.setScalar(0.86 + (fi % 2) * 0.12);
      group.add(p.group);
      pigeons.push({
        ...p,
        perched: false,
        orbitR,
        baseY,
        phase,
        speed: 0.30 + (fi % 3) * 0.08,
        centerX: (fi % 2 === 0 ? -2.2 : 2.6),
        centerZ: -15.8 - (fi % 3) * 2.4, // 严格在窗外高空盘旋，绝不飘在钟面 II 前！
        scatterX: 0, scatterY: 0, scatterZ: 0,
        svx: 0, svy: 0, svz: 0,
      });
    }
  }

  // 惊飞时洒下的 16 片飘落雪白羽毛
  const featherGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.09));
  const feathers = [];
  for (let i = 0; i < 16; i++) {
    const fMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    }));
    const fm = new THREE.Mesh(featherGeo, fMat);
    fm.visible = false;
    group.add(fm);
    feathers.push({ mesh: fm, mat: fMat, age: 99, life: 4.5, vx: 0, vy: 0, vz: 0, phase: i * 0.9 });
  }

  /* ==========================================================================
   * PASS 2 & 3: 壮阔高空远景 — 16 座阿斯拉哥特学院尖顶海 + 三层流光云海
   * ========================================================================== */

  const skylineGroup = new THREE.Group();
  group.add(skylineGroup);

  const roofBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.slateRoof('#1f355e'),
    roughness: 0.64,
    metalness: 0.18,
  }));
  const roofVioletMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.slateRoof('#322952'),
    roughness: 0.66,
    metalness: 0.18,
  }));
  const distantStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa9c4,
    map: ashlarWarmTex,
    roughness: 0.82,
  }));
  const distantWinTex = worldTex.windowPanes(true);
  const distantWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: distantWinTex,
    emissiveMap: distantWinTex,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 1.0,
    roughness: 0.25,
  }));

  // 16 座高低错落的精雕哥特尖塔、钟楼与肋拱穹顶（LatheGeometry 凹弧尖顶与八角灯笼冠，彻底告别 6 边圆锥！）
  const spireSpecs = [
    { x: -34, y: -11.5, z: -26, w: 3.4, h: 10.5, sh: 6.4, style: 'spire' },
    { x: -27, y: -10.8, z: -20, w: 2.8, h: 9.8, sh: 5.8, style: 'spire' },
    { x: -21, y: -12.0, z: -34, w: 4.6, h: 11.2, sh: 5.2, style: 'hall' },
    { x: -16.5, y: -10.2, z: -18, w: 2.6, h: 9.2, sh: 5.6, style: 'spire' },
    { x: -12, y: -12.6, z: -42, w: 3.8, h: 12.8, sh: 7.4, style: 'spire' },
    { x: -6.5, y: -11.8, z: -28, w: 4.2, h: 10.2, sh: 4.5, style: 'dome' },
    { x: -1.5, y: -12.8, z: -44, w: 3.2, h: 12.2, sh: 6.8, style: 'spire' },
    { x: 5.5, y: -11.4, z: -30, w: 3.6, h: 10.8, sh: 6.2, style: 'spire' },
    { x: 11.5, y: -10.6, z: -20, w: 3.1, h: 9.8, sh: 5.4, style: 'spire' },
    { x: 16.5, y: -11.6, z: -35, w: 5.2, h: 11.0, sh: 4.8, style: 'hall' },
    { x: 21.5, y: -9.8, z: -17, w: 2.7, h: 9.4, sh: 5.9, style: 'spire' },
    { x: 26.5, y: -11.5, z: -29, w: 3.8, h: 11.4, sh: 6.6, style: 'spire' },
    { x: 32.5, y: -10.8, z: -23, w: 3.3, h: 10.2, sh: 5.6, style: 'dome' },
    { x: 38.5, y: -12.0, z: -36, w: 4.0, h: 11.8, sh: 6.8, style: 'spire' },
    { x: -24, y: -11.2, z: -14.5, w: 2.4, h: 8.6, sh: 4.8, style: 'spire' },
    { x: 18.2, y: -11.0, z: -14.2, w: 2.5, h: 8.8, sh: 5.1, style: 'spire' },
  ];

  // 共享 LatheGeometry 优雅凹弧哥特尖塔帽（12 面精细轮廓，彻底告别 6 边圆锥）
  const gothicSpireLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.72, 0.0),
    new THREE.Vector2(0.56, 0.14),
    new THREE.Vector2(0.40, 0.36),
    new THREE.Vector2(0.24, 0.64),
    new THREE.Vector2(0.10, 0.88),
    new THREE.Vector2(0.015, 1.0),
  ], 12));
  const lanternDomeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.58, 0.0),
    new THREE.Vector2(0.62, 0.24),
    new THREE.Vector2(0.50, 0.56),
    new THREE.Vector2(0.26, 0.84),
    new THREE.Vector2(0.14, 0.96),
    new THREE.Vector2(0.015, 1.18),
  ], 16));

  const distantSparkles = [];
  spireSpecs.forEach((sp, idx) => {
    const bld = new THREE.Group();
    bld.position.set(sp.x, sp.y, sp.z);
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, sp.h, sp.w * 0.92)), distantStoneMat);
    body.position.y = sp.h * 0.5;
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w * 1.12, 0.36, sp.w * 1.04)), stoneTrimMat);
    cornice.position.y = sp.h - 0.12;
    bld.add(body, cornice);

    const rMat = idx % 2 === 0 ? roofBlueMat : roofVioletMat;
    if (sp.style === 'dome') {
      const dome = new THREE.Mesh(lanternDomeGeo, rMat);
      dome.scale.set(sp.w * 0.96, sp.w * 0.92, sp.w * 0.96);
      dome.position.y = sp.h;
      const tip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.09, 2.0, 8)), goldTrimMat);
      tip.position.y = sp.h + sp.w * 0.96 + 0.9;
      bld.add(dome, tip);
    } else if (sp.style === 'hall') {
      const roof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(sp.w * 0.74, sp.sh, 4)), rMat);
      roof.rotation.y = Math.PI * 0.25;
      roof.scale.set(1.2, 1, 0.85);
      roof.position.y = sp.h + sp.sh * 0.5;
      const ridgeCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.26, 0)), goldTrimMat);
      ridgeCrest.position.y = sp.h + sp.sh + 0.22;
      bld.add(roof, ridgeCrest);
    } else {
      // 八角钟室灯笼颈 + 12 面凹弧哥特尖顶 + 鎏金避雷星针
      const belfryNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(sp.w * 0.38, sp.w * 0.44, sp.h * 0.22, 8)), stoneTrimMat);
      belfryNeck.position.y = sp.h + sp.h * 0.11;
      const spire = new THREE.Mesh(gothicSpireLatheGeo, rMat);
      spire.scale.set(sp.w * 0.86, sp.sh, sp.w * 0.86);
      spire.position.y = sp.h + sp.h * 0.20;
      const finial = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.06, 1.35, 8)), goldTrimMat);
      finial.position.y = sp.h + sp.h * 0.20 + sp.sh + 0.55;
      bld.add(belfryNeck, spire, finial);
    }

    // 远景建筑暖窗格
    const winW = Math.min(1.3, sp.w * 0.42);
    const winH = Math.min(2.4, sp.h * 0.34);
    const win = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(winW, winH)), distantWinMat);
    win.position.set(0, sp.h * 0.68, sp.w * 0.47);
    bld.add(win);

    // 俯瞰全景微交互时泛起的温柔星芒精灵
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.(),
      color: 0xffe4a0,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const star = new THREE.Sprite(spMat);
    star.position.set(sp.x, sp.y + sp.h + (sp.style === 'dome' ? 2.2 : sp.sh * 0.7), sp.z + 1.2);
    star.scale.set(2.4, 2.4, 1);
    skylineGroup.add(bld, star);
    distantSparkles.push({ sprite: star, mat: spMat, phase: idx * 0.73 });
  });

  // 远景 2 层高细分程序化分形起伏雪峰山脉（彻底告别 6 边圆锥，且优雅兼容 layers/clocktower/far.js 切换！）
  const fractalMountains = [];
  const nearRidge = createFractalMountainRange(THREE, tracker, {
    width: 176,
    height: 28,
    segsX: 96,
    segsY: 18,
    seed: 2.35,
    baseCol: 0x425178,
    snowCol: 0xf4ece2,
    ridgeAmp: 12.5,
  });
  nearRidge.mesh.position.set(0, -4.5, -48.0);
  group.add(nearRidge.mesh);
  fractalMountains.push({ mat: nearRidge.mat, depth: 0 });

  const farSnowPeaks = createFractalMountainRange(THREE, tracker, {
    width: 224,
    height: 40,
    segsX: 112,
    segsY: 22,
    seed: 5.72,
    baseCol: 0x5c6e98,
    snowCol: 0xfff6ee,
    ridgeAmp: 17.5,
  });
  farSnowPeaks.mesh.position.set(-4.0, 2.5, -66.0);
  group.add(farSnowPeaks.mesh);
  fractalMountains.push({ mat: farSnowPeaks.mat, depth: 1 });

  // 三层半透明柔光漂浮云海精灵团（含左右砖柱外侧高密度延展云海与黄昏霞光背景幕，彻底消除柱外纯黑死区！）
  const wingHorizonSkyMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTopCol: { value: new THREE.Color(0x4b3d72) },
      uMidCol: { value: new THREE.Color(0xd9736b) },
      uLowCol: { value: new THREE.Color(0xffbe7d) },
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
      uniform vec3 uTopCol;
      uniform vec3 uMidCol;
      uniform vec3 uLowCol;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec3 col = mix(uLowCol, uMidCol, smoothstep(0.05, 0.52, vUv.y));
        col = mix(col, uTopCol, smoothstep(0.48, 0.96, vUv.y));
        float cloudBand = 0.5 + 0.5 * sin(vUv.x * 9.0 + uTime * 0.14 + sin(vUv.y * 7.0) * 1.4);
        col += vec3(1.0, 0.82, 0.62) * cloudBand * 0.14 * (1.0 - vUv.y * 0.6);
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x)
                   * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        gl_FragColor = vec4(col, edge * 0.82);
      }
    `,
  }));
  [-24.5, 24.5].forEach((wx) => {
    const skyWing = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(34, 24)), wingHorizonSkyMat);
    skyWing.position.set(wx, 4.2, -26.5);
    skyWing.rotation.y = wx < 0 ? 0.18 : -0.18;
    group.add(skyWing);
  });

  const cloudTex = createCloudPuffTex(THREE, tracker);
  const cloudSprites = [];
  for (let i = 0; i < 58; i++) {
    const layer = i % 3; // 0: 近下层, 1: 中层, 2: 远天际层
    const isWingExtra = i >= 38;
    const cMat = tracker.mat(new THREE.SpriteMaterial({
      map: cloudTex,
      color: 0xffd5b8,
      transparent: true,
      opacity: layer === 0 ? 0.52 : layer === 1 ? 0.42 : 0.34,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(cMat);
    const baseX = isWingExtra
      ? ((i % 2 === 0 ? -1 : 1) * (15.5 + ((i * 3.7) % 24)))
      : (-46 + ((i * 7.3) % 92));
    const baseY = isWingExtra
      ? (-2.4 + (i % 6) * 1.85)
      : (layer === 0 ? (-5.2 + (i % 5) * 0.9) : layer === 1 ? (-1.8 + (i % 5) * 1.1) : (1.2 + (i % 4) * 1.15));
    const baseZ = isWingExtra
      ? (-10.5 - (i % 5) * 3.2)
      : (layer === 0 ? (-11.5 - (i % 4) * 1.8) : layer === 1 ? (-21.0 - (i % 5) * 2.4) : (-33.0 - (i % 4) * 2.8));
    const sx = (layer === 0 ? 11.5 : layer === 1 ? 15.5 : 21.0) + (i % 3) * 2.8;
    const sy = sx * (0.44 + (i % 2) * 0.07);
    sp.position.set(baseX, baseY, baseZ);
    sp.scale.set(sx, sy, 1);
    group.add(sp);
    cloudSprites.push({
      sprite: sp,
      mat: cMat,
      baseX,
      baseY,
      baseOp: cMat.opacity,
      speed: (layer === 0 ? 0.82 : layer === 1 ? 0.52 : 0.30) + (i % 4) * 0.08,
      bobPhase: i * 1.17,
      layer,
    });
  }

  /* ==========================================================================
   * PASS 3: 高空风中金色光尘 ShaderMaterial 粒子层（营造极致的 HD-2D 空气感）
   * ========================================================================== */

  const moteCount = 96;
  const motePos = new Float32Array(moteCount * 3);
  const moteSeed = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 32;
    motePos[i * 3 + 1] = 0.4 + Math.random() * 9.2;
    motePos[i * 3 + 2] = -6.0 + Math.random() * 9.4;
    moteSeed[i] = Math.random() * 6.283;
  }
  const moteGeo = tracker.geo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeed, 1));
  const moteMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.3 },
      uColor: { value: new THREE.Color(0xffe19c) },
      uOpacity: { value: 0.72 },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform float uWind;
      varying float vTwinkle;
      void main() {
        vec3 p = position;
        p.x = mod(p.x + uTime * (0.45 + uWind * 1.65) + 16.0, 32.0) - 16.0;
        p.y += sin(uTime * 1.15 + aSeed) * 0.42;
        p.z += cos(uTime * 0.85 + aSeed * 1.7) * 0.28;
        vTwinkle = 0.45 + 0.55 * sin(uTime * 2.8 + aSeed * 3.1);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(24.0 / -mv.z, 2.0, 9.0) * (0.7 + 0.5 * vTwinkle);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float soft = smoothstep(0.5, 0.06, d);
        gl_FragColor = vec4(uColor, soft * vTwinkle * uOpacity);
      }
    `,
  }));
  const dustMotes = new THREE.Points(moteGeo, moteMat);
  group.add(dustMotes);

  /* ==========================================================================
   * 传送门与出生点（严格调用 H.buildPortalsFromMeta）
   * ========================================================================== */

  const positionOverrides = {
    library: { x: -13.2, z: -0.6, spawnX: -10.8, spawnZ: 0.45, radius: 2.25, color: 0x60a5fa },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  // 默认出生点：观风台中央罗盘前方，首帧完整露出双脚与真 3D 镶嵌罗盘，绝不切脚！
  spawns.default = [0.0, 0.85];

  /* ==========================================================================
   * PASS 4: 5 大微交互 & 2 项惊艳创意亮点状态机（全配柔和 H.createFloorMarker）
   * ========================================================================== */

  const interMarkers = [];
  function addInterMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false, opacity: 0.18 });
    mk.group.position.set(x, 0, z);
    // 隐藏微交互地标的悬浮菱形（含 feed_cat 等全部非传送门地标），仅保留远距隐藏、近距柔显的贴地光环！
    const ringMesh = mk.group.children.find((ch) => ch && ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity);
    const gemMesh = mk.group.children.find((ch) => ch && ch.geometry && ch.geometry.type === 'OctahedronGeometry');
    if (gemMesh) gemMesh.visible = false;
    mk.group.visible = false;
    group.add(mk.group);
    interMarkers.push({ mk, x, z, ringMesh, gemMesh });
  }

  // 实时互动状态变量
  let gearSpeedBoost = 1.0;
  let gearAngleAccum = 0.0;
  let bellChimeTimer = 0.0;
  let bellRingCount = 0;
  let chainPullOffset = 0.0;
  let chainPullVel = 0.0;
  let pigeonStartleTimer = 0.0;

  let catJoyTimer = 0.0;
  let catFeedCount = 0;
  let scenicPulseTimer = 0.0;
  let vaneCalibTimer = 0.0;
  let vaneTargetYaw = 0.45;
  let vaneCurrentYaw = 0.45;
  let logPageIndex = 0;
  let lastEnvSnapshot = { timeOfDay: 'dusk', windStrength: 0.25, weather: 'clear' };

  let isDisposed = false;
  const pendingTimers = new Set();
  function scheduleDelayed(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      if (isDisposed) return;
      try { fn(); } catch (_) {}
    }, ms);
    pendingTimers.add(id);
  }

  /** 触发白鸽受惊四散 + 洒下飘飘雪白羽毛 */
  function startlePigeons() {
    pigeonStartleTimer = 7.2;
    pigeons.forEach((p, idx) => {
      const a = (idx / pigeons.length) * Math.PI * 2 + 0.35;
      p.svx = Math.cos(a) * (4.2 + (idx % 3) * 1.2);
      p.svy = 3.6 + (idx % 4) * 0.9;
      p.svz = Math.sin(a) * 3.2 - 2.4;
    });
    feathers.forEach((f, idx) => {
      f.age = 0;
      f.life = 3.6 + (idx % 4) * 0.65;
      f.mesh.position.set(
        (Math.random() - 0.5) * 9.0,
        6.5 + Math.random() * 4.5,
        -6.5 + Math.random() * 3.5
      );
      f.vx = (Math.random() - 0.5) * 1.4;
      f.vy = -0.75 - Math.random() * 0.55;
      f.vz = 0.45 + Math.random() * 0.95;
      f.mesh.visible = true;
    });
  }

  /** 触发橘猫开心头顶升腾 14 颗立体粉金爱心与星光粒子 */
  function burstCatHearts() {
    catParticles.forEach((p, i) => {
      p.age = -i * 0.09;
      p.life = 2.0 + (i % 3) * 0.35;
      const a = (i / catParticles.length) * Math.PI * 2;
      p.vx = Math.cos(a) * (0.45 + (i % 3) * 0.22);
      p.vy = 1.45 + (i % 4) * 0.26;
      p.vz = Math.sin(a) * 0.38;
      p.spin = (i % 2 === 0 ? 1 : -1) * (2.2 + (i % 3) * 0.9);
      p.mesh.position.set(8.98, 1.38, -1.84);
      p.mesh.visible = false;
    });
  }

  // 放置 5 个微交互地标光环（全部与新位置精准对齐且无重叠！）
  addInterMarker(-4.15, -1.65, 0xf59e0b); // ① 侧悬鸣钟青铜链
  addInterMarker(8.6,   -0.6,  0xf472b6); // ② 投喂蜷卧橘猫
  addInterMarker(4.0,    1.65, 0x38bdf8); // ③ 黄铜全景方位盘
  addInterMarker(-6.75, -0.95, 0xfacc15); // ④ 调试风向标
  addInterMarker(-10.2, -1.4,  0xa78bfa); // ⑤ 守钟维护日志

  const interactables = [
    // 创意亮点①：巨型古铜钟表齿轮 · 侧悬拉链手动鸣钟
    {
      id: 'bell_chain',
      label: '青铜鸣钟链条',
      prompt: '按 [E] 拉动侧悬青铜鸣钟链 · 敲响阿斯拉大钟',
      x: -4.15,
      z: -1.65,
      radius: 2.15,
      onInteract(actCtx) {
        bellRingCount++;
        gearSpeedBoost = 6.2;
        bellChimeTimer = 5.4;
        chainPullOffset = -0.88;
        chainPullVel = -1.6;
        startlePigeons();

        actCtx.playSfx('bell');
        scheduleDelayed(() => actCtx.playSfx('bell'), 480);
        actCtx.triggerAtmospherePulse({ color: 0xffc857, intensity: 6.2, x: 0, y: clockCenterY, z: -3.2 });

        const bellLines = [
          '当——！侧悬青铜链骤然绷紧，五组真实咬合的古铜巨轮轰然提速，漫天白鸽振翅冲向云海！',
          '当——！哥特玻璃钟盘泛起典雅金辉，悠长钟声滚过百米高空，响彻阿斯拉每一座蓝瓦尖顶。',
          '当——！巨型温补钟摆共振生鸣，连雕花石卧榻上蜷着晒太阳的橘猫也好奇地支起了耳朵！',
        ];
        actCtx.notify(bellLines[(bellRingCount - 1) % bellLines.length], 4200);
      },
    },
    // 创意亮点②：投喂钟塔蜷卧橘猫（致敬原著《钟塔野猫》）
    {
      id: 'feed_cat',
      label: '钟塔橘猫',
      prompt: '按 [E] 递上小鱼干 · 投喂钟塔橘猫',
      x: 8.6,
      z: -0.6,
      radius: 2.25,
      onInteract(actCtx) {
        catFeedCount++;
        catJoyTimer = 5.6;
        burstCatHearts();

        actCtx.playSfx('cat');
        scheduleDelayed(() => actCtx.playSfx('chime'), 220);
        actCtx.triggerAtmospherePulse({ color: 0xffa6c9, intensity: 4.0, x: 8.98, y: 2.0, z: -1.75 });

        if (catFeedCount === 1) {
          actCtx.notify(
            '「咪呜～♪」原本揣手晒太阳的胖橘猫闻到小鱼干香，开心跃起蹭了蹭你的裙角，发出滚雷般的温暖呼噜声！【隐藏印象 · 钟塔野猫】',
            4800
          );
        } else if (catFeedCount === 2) {
          actCtx.notify(
            '橘猫翘着蓬松尾巴原地雀跃了两圈，舔完小鱼干还慷慨地分了你半块晒暖的红金织锦软垫。',
            4400
          );
        } else {
          actCtx.notify(
            `「呼噜呼噜～」这只常驻百米高空的阿斯拉橘猫早已记住你的脚步声（今日已投喂 ${catFeedCount} 条小鱼干）。`,
            4400
          );
        }
      },
    },
    // 微交互③：黄铜全景方位盘俯瞰阿斯拉
    {
      id: 'scenic_rail',
      label: '阿斯拉全景方位盘',
      prompt: '按 [E] 凭栏远眺 · 转动黄铜方位盘俯瞰阿斯拉',
      x: 4.0,
      z: 1.65,
      radius: 2.2,
      onInteract(actCtx) {
        scenicPulseTimer = 4.6;
        actCtx.playSfx('wind');
        scheduleDelayed(() => actCtx.playSfx('chime'), 260);
        actCtx.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: 4.0, y: 2.8, z: -4.0 });

        const tod = lastEnvSnapshot.timeOfDay;
        if (tod === 'dawn') {
          actCtx.notify(
            '晨风清冽，白金云海在百米脚下徐徐铺开，阿斯拉蓝瓦白墙尖顶群于朝露晨光中熠熠生辉。',
            4500
          );
        } else if (tod === 'night') {
          actCtx.notify(
            '星野低垂，月影银蓝洒满流动云海，下方学院宿舍、礼堂与星穹图书馆的万点暖窗宛若坠落人间的银河。',
            4600
          );
        } else {
          actCtx.notify(
            '晚霞将漫天云海染作蜜糖橙粉与玫瑰暮紫，远方七座雪峰与整座阿斯拉都在黄昏钟影下静静呼吸。',
            4500
          );
        }
      },
    },
    // 微交互④：调试高空黄铜风向标与凹面测风仪
    {
      id: 'wind_vane',
      label: '高空黄铜风向标',
      prompt: '按 [E] 校准黄铜风向标 · 观测高空气压与风速',
      x: -6.75,
      z: -0.95,
      radius: 2.15,
      onInteract(actCtx) {
        vaneCalibTimer = 4.8;
        vaneTargetYaw += Math.PI * 2.35;
        actCtx.playSfx('wind');
        actCtx.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 3.5, x: -6.75, y: 3.2, z: -1.8 });

        const knots = Math.round(9 + (lastEnvSnapshot.windStrength || 0.25) * 28);
        const dirs = ['西北高空流', '正西暮风', '西南暖湿气流', '北境霜风'];
        const dirName = dirs[Math.floor((Math.abs(vaneTargetYaw) * 1.7) % dirs.length)];
        actCtx.notify(
          `雕花黄铜箭羽呼啸回旋，三杯凹面测风仪飞速急转——当前百米高空风速 ${knots} 节（${dirName}），气压稳定晴朗！`,
          4500
        );
      },
    },
    // 额外微交互⑤：钟塔维护日志石台
    {
      id: 'keeper_log',
      label: '守钟维护日志',
      prompt: '按 [E] 翻阅历代守钟学长的维护日志',
      x: -10.2,
      z: -1.4,
      radius: 2.1,
      onInteract(actCtx) {
        actCtx.playSfx('paper');
        const entries = [
          '《守钟日志 · 霜月十四日》：「今日为五组咬合古铜主轮补涂鲸脂，分度圆严丝合缝。PS：右阶石卧榻那只橘猫又把我的羽毛笔叼去当逗猫棒了。」',
          '《守钟日志 · 花月三日》：「黄昏时从这里俯瞰全校最让人安心。若课业烦闷，拉一次侧悬青铜钟链听白鸽惊飞，烦恼也会被风吹散吧。」',
          '《守钟日志 · 扉页涂鸦》：纸角印着一枚淡橘色的小猫梅花爪印，旁边用蓝墨水批注——『阿斯拉真正的大钟塔守护神 · 供奉小鱼干可获好运』！',
        ];
        actCtx.notify(entries[logPageIndex % entries.length], 4800);
        logPageIndex++;
      },
    },
  ];

  /* ==========================================================================
   * 实时逐帧驱动：update(dt, elapsed, env)
   * 全面联动 昼夜三态 / 天气五态 / 5组咬合齿轮 / 钟摆 / 白鸽 / 橘猫 / 云海
   * ========================================================================== */

  const tmpCloudCol = new THREE.Color();
  const colCloudDawn = new THREE.Color(0xf6f1e6);
  const colCloudDusk = new THREE.Color(0xffb48a);
  const colCloudNight = new THREE.Color(0x6482b8);
  const colCloudStorm = new THREE.Color(0x52637d);

  const tmpMoteCol = new THREE.Color();
  const colMoteDawn = new THREE.Color(0xfff5d6);
  const colMoteDusk = new THREE.Color(0xffc978);
  const colMoteNight = new THREE.Color(0xbae6fd);

  function update(dt, rawElapsed, env = {}) {
    const cDt = Math.min(Math.max(dt || 0.016, 0.001), 0.08);
    const elapsed = Number.isFinite(rawElapsed) ? rawElapsed : 0;
    const tElapsed = elapsed;
    const safeEnv = env || {};
    const sunF = safeEnv.sunFactor || 0;
    const duskF = safeEnv.duskFactor || 0;
    const nightF = safeEnv.nightFactor || 0;
    const rain = safeEnv.rainIntensity || 0;
    const wind = safeEnv.windStrength || 0.25;
    const flash = safeEnv.lightningFlash || 0;

    lastEnvSnapshot.timeOfDay = safeEnv.timeOfDay || 'dusk';
    lastEnvSnapshot.windStrength = wind;
    lastEnvSnapshot.weather = safeEnv.weather || 'clear';

    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : spawns.default[0];
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : spawns.default[1];

    // 1. 传送门与微交互贴地光环更新（交互地标远距隐藏、近距 <= 3.6m 柔显贴地光环，永不显示悬浮菱形！）
    for (const m of markers) m.update(tElapsed);
    for (const item of interMarkers) {
      item.mk.update(tElapsed);
      if (item.gemMesh) item.gemMesh.visible = false;
      const dist = Math.hypot(px - item.x, pz - item.z);
      const prox = THREE.MathUtils.clamp((3.6 - dist) / 1.4, 0, 1);
      item.mk.group.visible = prox > 0.01;
      if (item.ringMesh && item.ringMesh.material && item.ringMesh.material.uniforms && item.ringMesh.material.uniforms.uOpacity) {
        item.ringMesh.material.uniforms.uOpacity.value *= prox;
      }
    }

    // 2. 路灯与石灯笼更新（高空迎风轻微摇曳）
    for (const lp of lamps) {
      lp.update(tElapsed, safeEnv);
      lp.group.rotation.z = Math.sin(tElapsed * (1.8 + wind * 2.5) + lp.group.position.x) * (0.008 + wind * 0.022);
    }
    for (const lan of lanterns) lan.update(tElapsed, safeEnv);
    pavLampGlowMat.emissiveIntensity = 1.4 + duskF * 0.9 + nightF * 1.4;
    pavLight.intensity = 1.1 + duskF * 1.3 + nightF * 2.2;

    // 3. 露台风化雪青石板雨湿联动 & 晴天严格关闭 wetGroundOverlay 油渍反光 & 主角脚底柔和接触阴影追踪
    const isClearWeather = String(safeEnv.weather || 'clear').toLowerCase() === 'clear' && rain < 0.05;
    const dryTerraceRough = marbleFloorSuite.roughnessMap ? 1.0 : 0.74;
    const wetTerraceRough = marbleFloorSuite.roughnessMap ? 0.42 : 0.30;
    terraceFloorMat.roughness = isClearWeather ? dryTerraceRough : THREE.MathUtils.lerp(dryTerraceRough, wetTerraceRough, rain);
    terraceFloorMat.metalness = isClearWeather ? 0.04 : THREE.MathUtils.lerp(0.04, 0.18, rain);
    if (wetOverlay) {
      if (isClearWeather) {
        if (typeof wetOverlay.setWetness === 'function') wetOverlay.setWetness(0);
        if (wetOverlay.mesh) wetOverlay.mesh.visible = false;
      } else {
        if (typeof wetOverlay.setWetness === 'function') wetOverlay.setWetness(null);
        if (typeof wetOverlay.update === 'function') wetOverlay.update(tElapsed, safeEnv);
      }
    }
    playerShadow.position.set(px, 0.011, pz);

    // 4. 5 组真实咬合古铜齿轮 + 温补太阳钟摆 + 青铜巨钟 + 侧悬拉链物理动画
    if (bellChimeTimer > 0) {
      bellChimeTimer = Math.max(0, bellChimeTimer - cDt);
    }
    gearSpeedBoost += (1.0 - gearSpeedBoost) * (1 - Math.exp(-cDt * 0.85));
    const baseOmega = 0.28 * gearSpeedBoost;
    gearAngleAccum += baseOmega * cDt;

    for (const gr of gears) {
      gr.mesh.rotation.z = gr.phase - gr.dir * gearAngleAccum * gr.ratio;
    }

    const chimeFactor = Math.min(1.0, bellChimeTimer / 4.2);
    const pendAmp = 0.20 + chimeFactor * 0.18;
    pendulumPivot.rotation.z = Math.sin(elapsed * (1.45 + chimeFactor * 0.65)) * pendAmp;

    if (bellChimeTimer > 0.01) {
      bellPivot.rotation.z = Math.sin(elapsed * 7.8) * 0.42 * chimeFactor;
    } else {
      bellPivot.rotation.z *= Math.exp(-cDt * 3.0);
    }

    const springK = 36.0;
    const damp = 6.2;
    const acc = -springK * chainPullOffset - damp * chainPullVel;
    chainPullVel += acc * cDt;
    chainPullOffset += chainPullVel * cDt;
    chainSlide.position.y = THREE.MathUtils.clamp(chainPullOffset, -1.1, 0.25);
    chainPivot.rotation.z = Math.sin(elapsed * (1.7 + wind * 2.4)) * (0.03 + wind * 0.07) + chimeFactor * 0.12 * Math.sin(elapsed * 9.0);
    chainPivot.rotation.x = Math.cos(elapsed * 1.3) * (0.015 + wind * 0.035);

    // 5. 哥特玻璃钟盘温润克制发光（绝不烧成死白洞！）+ 实心鎏金指针 + 左右蓝紫大教堂彩窗昼夜呼吸 + 3 束斜射暖金丁达尔圣光
    const clockGlowBoost = chimeFactor * 0.45 + flash * 0.45;
    clockFaceMat.emissiveIntensity = 0.16 + sunF * 0.06 + duskF * 0.12 + nightF * 0.18 + clockGlowBoost;
    clockLight.intensity = 0.55 + sunF * 0.22 + duskF * 0.35 + nightF * 0.45 + chimeFactor * 1.6 + flash * 1.1;
    const winEmisDelta = sunF * 0.04 + duskF * 0.07 + nightF * 0.10 + chimeFactor * 0.05 + flash * 0.05;
    for (let i = 0; i < stainedWindowMats.length; i++) {
      const sw = stainedWindowMats[i];
      sw.mat.emissiveIntensity = THREE.MathUtils.clamp(sw.baseEmis + winEmisDelta, 0.76, 0.92);
    }

    const targetHour = safeEnv.timeOfDay === 'dawn' ? 7.25 : safeEnv.timeOfDay === 'night' ? 22.15 : 17.65;
    const liveMin = ((targetHour % 1) * 60 + tElapsed * 0.35 + chimeFactor * 0.8) % 60;
    const liveHour = (targetHour + tElapsed * 0.006) % 12;
    minHandPivot.rotation.z = -(liveMin / 60) * Math.PI * 2 + (chimeFactor > 0.05 ? Math.sin(tElapsed * 28) * 0.025 * chimeFactor : 0);
    hourHandPivot.rotation.z = -(liveHour / 12) * Math.PI * 2;

    const shaftCol = duskF > 0.35 ? 0xffc872 : nightF > 0.45 ? 0xa5d2ff : 0xfff0cc;
    const shaftBaseOp = Math.min(0.135, 0.065 + sunF * 0.048 + duskF * 0.055 + nightF * 0.038 + chimeFactor * 0.05);
    for (let i = 0; i < clockShafts.length; i++) {
      clockShafts[i].shaft.setState(shaftCol, shaftBaseOp * clockShafts[i].weight, tElapsed + i * 0.8);
    }

    // 3 道金色钟声波纹扩散圆环
    const chimeAge = 5.4 - bellChimeTimer;
    for (const cw of chimeWaves) {
      const t = chimeAge - cw.delay;
      if (bellChimeTimer > 0 && t > 0 && t < 2.4) {
        const p = t / 2.4;
        const sc = 7.4 + p * 22.5;
        cw.mesh.visible = true;
        cw.mesh.scale.set(sc, sc, 1);
        cw.mat.uniforms.uTime.value = tElapsed;
        cw.mat.uniforms.uOpacity.value = Math.sin(p * Math.PI) * 0.78 * (1.0 - p * 0.45);
      } else {
        cw.mesh.visible = false;
      }
    }

    // 6. 流线白鸽群（3 只停栖于石槛/拱柱并受惊起飞归巢 + 5 只窗外高空盘旋）
    if (pigeonStartleTimer > 0) {
      pigeonStartleTimer = Math.max(0, pigeonStartleTimer - cDt);
    }
    const startleAmt = Math.min(1.0, pigeonStartleTimer / 5.5);

    pigeons.forEach((p, idx) => {
      if (p.perched) {
        const isAirborne = pigeonStartleTimer > 0.12;
        p.wingL.visible = isAirborne;
        p.wingR.visible = isAirborne;
        p.foldedWings.visible = !isAirborne;
        p.feetGroup.visible = !isAirborne;

        if (isAirborne) {
          const thrust = Math.max(0, (pigeonStartleTimer - 3.6) / 3.6);
          p.scatterX += p.svx * thrust * cDt * 1.2;
          p.scatterY += p.svy * thrust * cDt * 1.25;
          p.scatterZ += p.svz * thrust * cDt * 1.1;
          const returnK = 1 - Math.exp(-cDt * (pigeonStartleTimer < 3.6 ? 1.45 : 0.18));
          p.scatterX *= (1 - returnK);
          p.scatterY *= (1 - returnK);
          p.scatterZ *= (1 - returnK);
          const nx = p.homeX + p.scatterX;
          const ny = p.homeY + Math.max(0, p.scatterY);
          const nz = p.homeZ + p.scatterZ;
          const dx = nx - p.group.position.x;
          const dz = nz - p.group.position.z;
          p.group.position.set(nx, ny, nz);
          if (Math.hypot(dx, dz) > 0.002) p.group.rotation.y = Math.atan2(dx, dz);
          const flap = Math.sin(elapsed * 19.0 + idx * 1.4) * 0.72;
          p.wingL.rotation.z = flap;
          p.wingR.rotation.z = -flap;
        } else {
          p.scatterX = 0; p.scatterY = 0; p.scatterZ = 0;
          p.group.position.set(p.homeX, p.homeY, p.homeZ);
          p.group.rotation.set(0, p.homeRotY + Math.sin(elapsed * 0.8 + p.phase) * 0.14, 0);
        }
        return;
      }

      const ang = p.phase + elapsed * p.speed;
      const baseX = p.centerX + Math.cos(ang) * p.orbitR;
      const baseY = p.baseY + Math.sin(elapsed * 0.85 + idx) * 0.65 - wind * 0.35;
      const baseZ = p.centerZ + Math.sin(ang * 0.9) * (p.orbitR * 0.42);

      if (pigeonStartleTimer > 0.05) {
        const thrust = Math.max(0, (pigeonStartleTimer - 3.6) / 3.6);
        p.scatterX += p.svx * thrust * cDt * 1.3;
        p.scatterY += p.svy * thrust * cDt * 1.15;
        p.scatterZ += p.svz * thrust * cDt * 1.1;
        const returnK = 1 - Math.exp(-cDt * (pigeonStartleTimer < 3.6 ? 1.15 : 0.22));
        p.scatterX *= (1 - returnK);
        p.scatterY *= (1 - returnK);
        p.scatterZ *= (1 - returnK);
      } else {
        p.scatterX *= 0.92;
        p.scatterY *= 0.92;
        p.scatterZ *= 0.92;
      }

      const nx = baseX + p.scatterX;
      const ny = baseY + p.scatterY;
      const nz = baseZ + p.scatterZ;
      const dx = nx - p.group.position.x;
      const dy = ny - p.group.position.y;
      const dz = nz - p.group.position.z;
      p.group.position.set(nx, ny, nz);
      if (Math.hypot(dx, dz) > 0.001) {
        p.group.rotation.y = Math.atan2(dx, dz);
        p.group.rotation.x = THREE.MathUtils.clamp(-dy * 1.6, -0.45, 0.45);
      }

      const flapFreq = startleAmt > 0.08 ? (18.5 + (idx % 3) * 2.5) : (5.0 + wind * 3.0);
      const glideMask = startleAmt > 0.08 ? 1.0 : (Math.sin(elapsed * 0.8 + idx * 1.7) > -0.15 ? 0.82 : 0.14);
      const flapAng = Math.sin(elapsed * flapFreq + idx * 1.3) * (0.28 + startleAmt * 0.60) * glideMask;
      p.wingL.rotation.z = flapAng;
      p.wingR.rotation.z = -flapAng;
    });

    // 惊飞洒下的飘落白羽
    for (const f of feathers) {
      if (f.age < f.life) {
        f.age += cDt;
        const t = f.age / f.life;
        f.mesh.position.x += (f.vx + Math.sin(elapsed * 2.6 + f.phase) * 0.65 + wind * 0.8) * cDt;
        f.mesh.position.y += f.vy * cDt;
        f.mesh.position.z += f.vz * cDt;
        f.mesh.rotation.set(elapsed * 2.1 + f.phase, elapsed * 1.6, Math.sin(elapsed * 3.2 + f.phase) * 0.9);
        f.mat.opacity = t < 0.15 ? (t / 0.15) * 0.92 : (1.0 - t) * 0.92;
        if (f.mesh.position.y < 0.08 || f.age >= f.life) {
          f.mesh.visible = false;
          f.age = f.life + 1;
        }
      }
    }

    // 7. 3A 蜷卧晒太阳「钟塔橘猫」呼吸/摇尾/抖耳 + 投喂欢快跃起蹭腿 + 3D 爱心粒子
    if (catJoyTimer > 0) {
      catJoyTimer = Math.max(0, catJoyTimer - cDt);
    }
    const joyAmt = Math.min(1.0, catJoyTimer / 3.2);

    if (catJoyTimer > 0.01) {
      const hopPhase = (5.6 - catJoyTimer) * 4.4;
      const hopWave = Math.abs(Math.sin(hopPhase));
      const jumpH = (catJoyTimer > 4.2 ? 0.56 : 0.28) * hopWave * joyAmt;
      orangeCat.root.position.y = 0.580 + jumpH;
      orangeCat.root.position.z = -0.09 + Math.sin(hopPhase * 0.5) * 0.18 * joyAmt;
      orangeCat.root.rotation.y = 0.28 + Math.sin(elapsed * 5.2) * 0.38 * joyAmt;
      orangeCat.bodyPivot.rotation.z = Math.sin(hopPhase) * 0.12 * joyAmt;
      orangeCat.headPivot.rotation.z = Math.sin(elapsed * 7.5) * 0.16 * joyAmt;
      orangeCat.headPivot.rotation.x = -0.14 * joyAmt;
      orangeCat.frontPaws.forEach((fp, i) => {
        fp.rotation.z = (0.42 + i * 0.16) * hopWave * joyAmt;
      });
    } else {
      orangeCat.root.position.y = 0.580;
      orangeCat.root.position.z = -0.09;
      orangeCat.root.rotation.y = 0.28 + Math.sin(elapsed * 0.42) * 0.05;
      orangeCat.bodyPivot.scale.y = 1.0 + Math.sin(elapsed * 2.0) * 0.022;
      orangeCat.bodyPivot.rotation.z = 0;
      orangeCat.headPivot.rotation.z = Math.sin(elapsed * 0.85) * 0.06;
      orangeCat.headPivot.rotation.x = Math.sin(elapsed * 0.55) * 0.035;
      orangeCat.frontPaws.forEach((fp) => { fp.rotation.z *= 0.85; });
    }

    const earTwitch = Math.pow(Math.max(0, Math.sin(elapsed * 3.1)), 12) * 0.20 + chimeFactor * 0.18;
    orangeCat.earL.rotation.z = 0.24 + earTwitch + joyAmt * 0.10 * Math.sin(elapsed * 12);
    orangeCat.earR.rotation.z = -0.22 - earTwitch * 0.7 - joyAmt * 0.10 * Math.cos(elapsed * 12);

    // 绕身蓬松尾巴尖惬意轻摆，投喂时开心轻翘！
    orangeCat.tailBase.rotation.z = THREE.MathUtils.lerp(0.02, 0.55, joyAmt);
    const tailFreq = 1.8 + joyAmt * 7.5;
    orangeCat.tailBase.rotation.y = Math.sin(elapsed * tailFreq) * (0.06 + joyAmt * 0.22);
    orangeCat.tailSegs.forEach((seg, idx) => {
      seg.rotation.y = Math.sin(elapsed * tailFreq - idx * 0.65) * (0.14 + joyAmt * 0.26);
    });
    mintCrown.rotation.z = Math.sin(elapsed * 2.3) * (0.04 + wind * 0.08);

    // 橘猫头顶升腾的 14 颗立体粉金爱心与星光粒子
    for (const p of catParticles) {
      if (p.age < p.life) {
        p.age += cDt;
        if (p.age >= 0 && p.age < p.life) {
          const t = p.age / p.life;
          p.mesh.visible = true;
          p.mesh.position.x += p.vx * cDt * (1 - t * 0.5);
          p.mesh.position.y += p.vy * cDt;
          p.mesh.position.z += p.vz * cDt;
          p.mesh.rotation.y += p.spin * cDt;
          const sc = p.baseScale * (t < 0.2 ? t / 0.2 : 1.0 - (t - 0.2) * 0.35);
          p.mesh.scale.setScalar(Math.max(0.01, sc));
          p.mat.opacity = t < 0.15 ? t / 0.15 : Math.max(0, 1.0 - (t - 0.15) / 0.85);
        } else if (p.age >= p.life) {
          p.mesh.visible = false;
        }
      }
    }

    // 8. 高空黄铜风向标与三杯测风仪实时联动 + 螺旋风丝粒子带
    if (vaneCalibTimer > 0) {
      vaneCalibTimer = Math.max(0, vaneCalibTimer - cDt);
    }
    const calibAmt = Math.min(1.0, vaneCalibTimer / 3.8);
    const windJitter = Math.sin(elapsed * (1.2 + wind * 2.5)) * (0.12 + wind * 0.34);
    vaneCurrentYaw += ((vaneTargetYaw + windJitter) - vaneCurrentYaw) * (1 - Math.exp(-cDt * (2.6 + calibAmt * 3.5)));
    vaneArrowPivot.rotation.y = vaneCurrentYaw;
    anemoSpinPivot.rotation.y += (2.2 + wind * 9.5 + calibAmt * 18.0) * cDt;

    for (const wr of windRibbons) {
      if (vaneCalibTimer > 0.02) {
        wr.mesh.visible = true;
        wr.mat.uniforms.uTime.value = elapsed + wr.phase;
        wr.mat.uniforms.uOpacity.value = Math.sin(Math.min(1, vaneCalibTimer / 4.8) * Math.PI) * 0.72;
      } else {
        wr.mesh.visible = false;
      }
    }

    // 9. 远景学院尖顶灯火 + 俯瞰全景星芒脉冲 + 三层昼夜变色云海漂移
    if (scenicPulseTimer > 0) {
      scenicPulseTimer = Math.max(0, scenicPulseTimer - cDt);
    }
    const scenicBoost = Math.sin(Math.min(1, scenicPulseTimer / 4.6) * Math.PI);
    distantWinMat.emissiveIntensity = 0.28 + duskF * 0.95 + nightF * 1.65 + scenicBoost * 1.4;
    for (const sp of distantSparkles) {
      const tw = 0.65 + 0.35 * Math.sin(elapsed * 2.4 + sp.phase);
      sp.mat.opacity = Math.min(0.95, (0.08 + duskF * 0.16 + nightF * 0.32 + scenicBoost * 0.65) * tw);
      const sc = 2.0 + scenicBoost * 2.4 * tw;
      sp.sprite.scale.set(sc, sc, 1);
    }

    // 云海、分形雪峰山脉与双侧柱外晚霞景深幕色彩精准适配 清晨白金 / 黄昏晚霞橙粉 / 夜晚月影银蓝 / 雷暴电光
    wingHorizonSkyMat.uniforms.uTime.value = tElapsed;
    wingHorizonSkyMat.uniforms.uLowCol.value.setHex(nightF > 0.5 ? 0x2c426e : duskF > 0.4 ? 0xffbe7d : 0xf4e8d8);
    wingHorizonSkyMat.uniforms.uMidCol.value.setHex(nightF > 0.5 ? 0x1b2b52 : duskF > 0.4 ? 0xd9736b : 0x9ac8f6);
    wingHorizonSkyMat.uniforms.uTopCol.value.setHex(nightF > 0.5 ? 0x0d1736 : duskF > 0.4 ? 0x4b3d72 : 0x4b82d6);

    for (let i = 0; i < fractalMountains.length; i++) {
      const fm = fractalMountains[i];
      const isFar = fm.depth === 1;
      fm.mat.uniforms.uBaseCol.value.setHex(
        nightF > 0.5 ? (isFar ? 0x1d2b50 : 0x14203d) : duskF > 0.4 ? (isFar ? 0x62547c : 0x423a60) : (isFar ? 0x6885b8 : 0x456294)
      );
      fm.mat.uniforms.uSnowCol.value.setHex(
        nightF > 0.5 ? 0xb5cdf5 : duskF > 0.4 ? 0xffe4d0 : 0xf8fbff
      );
      fm.mat.uniforms.uSunRimCol.value.setHex(
        nightF > 0.5 ? 0x7da8eb : duskF > 0.4 ? 0xffb36b : 0xfff0cc
      );
      fm.mat.uniforms.uMistCol.value.setHex(
        nightF > 0.5 ? 0x263a64 : duskF > 0.4 ? 0xeaa98c : 0xd8e8fa
      );
      fm.mat.uniforms.uSunRimAmt.value = nightF > 0.5 ? 0.25 : duskF > 0.4 ? 0.68 : 0.42;
    }

    tmpCloudCol.copy(colCloudDawn);
    if (duskF > 0.01) tmpCloudCol.lerp(colCloudDusk, Math.min(1, duskF));
    if (nightF > 0.01) tmpCloudCol.lerp(colCloudNight, Math.min(1, nightF));
    if (rain > 0.2) tmpCloudCol.lerp(colCloudStorm, rain * 0.45);
    if (flash > 0.05) tmpCloudCol.lerp(colMoteNight, Math.min(0.85, flash));

    for (const c of cloudSprites) {
      const drift = tElapsed * c.speed * (0.65 + wind * 2.2);
      const wrappedX = (((c.baseX + drift + 48) % 96) + 96) % 96 - 48;
      c.sprite.position.x = wrappedX;
      c.sprite.position.y = c.baseY + Math.sin(tElapsed * 0.45 + c.bobPhase) * 0.32;
      c.mat.color.copy(tmpCloudCol);
      c.mat.opacity = Math.min(0.76, c.baseOp * (1.0 + (safeEnv.fogDensity || 0) * 0.45 + scenicBoost * 0.28));
    }

    // 10. 高空光尘 ShaderMaterial 动态更新
    tmpMoteCol.copy(colMoteDawn);
    if (duskF > 0.01) tmpMoteCol.lerp(colMoteDusk, Math.min(1, duskF));
    if (nightF > 0.01) tmpMoteCol.lerp(colMoteNight, Math.min(1, nightF));
    moteMat.uniforms.uTime.value = tElapsed;
    moteMat.uniforms.uWind.value = wind + calibAmt * 1.4;
    moteMat.uniforms.uColor.value.copy(tmpMoteCol);
    moteMat.uniforms.uOpacity.value = 0.48 + duskF * 0.25 + nightF * 0.32 + chimeFactor * 0.3;
  }

  function dispose() {
    isDisposed = true;
    for (const id of pendingTimers) {
      clearTimeout(id);
    }
    pendingTimers.clear();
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
global.__WORLD3D_SCENES__["clocktower"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["clocktower"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/clocktower/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 钟塔顶层观风台 — 远景精修层（Far Layer · R1 & R7）
 *
 * 规范铁律：
 *   - 严禁任何 import 语句，纯 LF 行尾；仅导出 enhanceFar(THREE, ctx, built)
 *   - 无 DOM 环境下 Canvas 纹理安全返回 null，确保 Node 运行态冒烟零报错
 *   - 全部资源经 H.createTracker() 闭环释放；dispose() 100% 复原基底隐藏节点
 *
 * 视觉构成：
 *   1. 可逆掩隐基底非 Cone 远山墙（nearRidge @ z=-48 / farSnowPeaks @ z=-66）、两翼渐变挡板（z=-26.5）、
 *      16 座低模尖顶占位组（y<=-8, z<=-13.5）及远排旧云（z<=-20.5），绝不误伤钟塔建筑、巨型钟盘、齿轮、
 *      橘猫石阶、螺旋铁梯亭与可走露台；完全释放高清手绘七座雪峰、翻涌云海、阿斯拉蓝顶城堡与璀璨银河全景；
 *   2. 挂载 assets/world3d/backdrops/clocktower_far.webp（166×58 大跨度同心弧幕 + 轻柔边缘羽化遮罩，
 *      fallbackType: 'mountain'，精准标定高度让七座雪峰于 hero 与 far 机位完整跃出云海之上）；
 *   3. 同心下缘云海大气雾融合幕 + 三层流动高空云海飘带 + 8 缕高空羽化流云，随昼夜与风力动态染色与飘移；
 *   4. 苍穹倾斜星河光带、140 颗闪烁高空星芒点阵、天际霞光光晕与双层流光微尘
 *      （H.createSunbeamDustMotes），在默认黄昏 dusk 与星夜 night 呈现戏剧化光色交响。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 构建与主远景弧幕同轴的圆柱弧面几何，避免多层云带与背景幕在横移时互相穿插。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.22, Math.min(1.22, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制无缝水平循环的高空翻涌云海飘带贴图（上下软羽化，支持 RepeatWrapping 平滑滚动）
 */
function createCloudSeaBandTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const clusters = 12;
  const puffs = [];
  for (let cl = 0; cl < clusters; cl++) {
    const cx0 = (cl / clusters) * w + (rng() - 0.5) * 54;
    const cy0 = h * (0.42 + rng() * 0.26);
    const lobes = 5 + Math.floor(rng() * 4);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: (((cx0 + (rng() - 0.5) * 124) % w) + w) % w,
        cy: cy0 + (rng() - 0.5) * 38,
        rx: 46 + rng() * 82,
        ry: 18 + rng() * 28,
        alpha: 0.16 + rng() * 0.22,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const shifts = [0, -w, w];
    for (let si = 0; si < shifts.length; si++) {
      const ox = p.cx + shifts[si];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 云顶亮白冷辉层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.22);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 250, 244, ${(p.alpha * 1.15).toFixed(3)})`);
      gTop.addColorStop(0.52, `rgba(226, 238, 255, ${(p.alpha * 0.62).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(226, 238, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云腹柔和光染层
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.26);
      ctx.scale(1, (p.ry * 0.72) / (p.rx * 0.94));
      const gBot = ctx.createRadialGradient(0, 0, p.rx * 0.1, 0, 0, p.rx * 0.94);
      gBot.addColorStop(0.0, `rgba(255, 224, 196, ${(p.alpha * 0.72).toFixed(3)})`);
      gBot.addColorStop(0.6, `rgba(196, 184, 236, ${(p.alpha * 0.34).toFixed(3)})`);
      gBot.addColorStop(1.0, 'rgba(180, 172, 220, 0)');
      ctx.fillStyle = gBot;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.94, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边遮罩（保持水平完全无缝循环）
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.22, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.76, 'rgba(255,255,255,1)');
  vMask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2.2, 1);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制高空四边羽化流云飘带贴图（用于近中景与远景交界处的多层薄纱流云）
 */
function createWispCloudTex(THREE, tracker, seed = 727) {
  const w = 512;
  const h = 160;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);
  const blobs = [
    [0.20, 0.56, 0.18, 0.30, 0.42],
    [0.37, 0.48, 0.24, 0.38, 0.58],
    [0.54, 0.46, 0.26, 0.40, 0.62],
    [0.71, 0.52, 0.22, 0.34, 0.46],
    [0.83, 0.58, 0.14, 0.26, 0.30],
  ];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, rx, ry, al] = blobs[i];
    ctx.save();
    ctx.translate((bx + (rng() - 0.5) * 0.04) * w, (by + (rng() - 0.5) * 0.05) * h);
    ctx.scale(rx * w, ry * h);
    const g = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.0);
    g.addColorStop(0.0, `rgba(255, 250, 246, ${al.toFixed(3)})`);
    g.addColorStop(0.5, `rgba(224, 236, 255, ${(al * 0.46).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(216, 232, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制苍穹倾斜星河星云光带贴图（AdditiveBlending，随黄昏与星夜渐现璀璨星雾）
 */
function createMilkyWayRibbonTex(THREE, tracker, seed = 901) {
  const w = 1024;
  const h = 384;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 斜贯右上至中上的宽幅星云基底
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const x = w * (0.14 + t * 0.78) + (rng() - 0.5) * 42;
    const y = h * (0.18 + t * 0.62) + (rng() - 0.5) * 34;
    const r = 68 + rng() * 96;
    const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
    const isWarmCore = i % 3 === 1;
    if (isWarmCore) {
      g.addColorStop(0.0, 'rgba(248, 224, 255, 0.34)');
      g.addColorStop(0.45, 'rgba(167, 139, 250, 0.18)');
      g.addColorStop(1.0, 'rgba(96, 165, 250, 0)');
    } else {
      g.addColorStop(0.0, 'rgba(186, 230, 253, 0.30)');
      g.addColorStop(0.48, 'rgba(96, 165, 250, 0.14)');
      g.addColorStop(1.0, 'rgba(59, 130, 246, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 细密银蓝与香槟金银河星尘
  for (let i = 0; i < 240; i++) {
    const t = rng();
    const spread = (rng() - 0.5) * 125;
    const sx = w * (0.10 + t * 0.82) + spread * 0.65;
    const sy = h * (0.14 + t * 0.68) - spread * 0.42;
    const sr = 0.7 + rng() * 1.9;
    const bright = 0.38 + rng() * 0.60;
    ctx.fillStyle = i % 5 === 0
      ? `rgba(254, 243, 199, ${bright.toFixed(2)})`
      : `rgba(224, 242, 254, ${bright.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 四边柔和羽化，杜绝硬矩形边缘
  ctx.globalCompositeOperation = 'destination-in';
  const gx = ctx.createLinearGradient(0, 0, w, 0);
  gx.addColorStop(0.0, 'rgba(255,255,255,0)');
  gx.addColorStop(0.14, 'rgba(255,255,255,1)');
  gx.addColorStop(0.86, 'rgba(255,255,255,1)');
  gx.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = gx;
  ctx.fillRect(0, 0, w, h);

  const gy = ctx.createLinearGradient(0, 0, 0, h);
  gy.addColorStop(0.0, 'rgba(255,255,255,0)');
  gy.addColorStop(0.16, 'rgba(255,255,255,1)');
  gy.addColorStop(0.84, 'rgba(255,255,255,1)');
  gy.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = gy;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 极细四周羽化遮罩：精准匹配重映射后的 UV 区间 u∈[0.36, 1.00]（彻底裁去底图左侧重复前景阳台，
 * 完整保留 100% 纯净七座雪峰、翻涌云海与蓝瓦白墙阿斯拉学院城堡全景），四周柔化无硬切缝。
 */
function createClocktowerVistaAlphaMask(THREE, tracker, uMin = 0.36) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  const x0 = Math.floor(w * uMin);
  const spanW = w - x0;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x0, 0, spanW, h);

  const lg = ctx.createLinearGradient(x0, 0, x0 + spanW * 0.08, 0);
  lg.addColorStop(0, '#000000');
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(x0, 0, spanW * 0.08, h);

  const rg = ctx.createLinearGradient(w, 0, w - spanW * 0.07, 0);
  rg.addColorStop(0, '#000000');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(w - spanW * 0.07, 0, spanW * 0.07, h);

  const tg = ctx.createLinearGradient(0, 0, 0, h * 0.09);
  tg.addColorStop(0, '#000000');
  tg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = tg;
  ctx.fillRect(x0, 0, spanW, h * 0.09);

  const bg = ctx.createLinearGradient(0, h, 0, h * 0.94);
  bg.addColorStop(0, '#000000');
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(x0, h * 0.94, spanW, h * 0.06);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 窗外多层次大气远山云霞柔和剪影带（纯柔和曲线多峰剪影，绝非折纸三角山！）
 */
function createSoftDistantRidgeLayer(THREE, tracker, { width, height, radius, y, z, seed = 1.7 }) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, radius, 64, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uRidgeCol: { value: new THREE.Color(0x6c7fa8) },
      uRimCol: { value: new THREE.Color(0xffcfa0) },
      uMistCol: { value: new THREE.Color(0xd8c6da) },
      uOpacity: { value: 0.44 },
      uSeed: { value: seed },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRidgeCol;
      uniform vec3 uRimCol;
      uniform vec3 uMistCol;
      uniform float uOpacity;
      uniform float uSeed;
      varying vec2 vUv;
      void main() {
        float x = vUv.x * 6.2831853;
        float h = 0.42
          + 0.14 * sin(x * 1.8 + uSeed)
          + 0.10 * sin(x * 3.7 - uSeed * 1.4)
          + 0.055 * cos(x * 7.3 + uSeed * 2.1)
          + 0.025 * sin(x * 13.5 + uSeed * 0.7);
        float ridgeMask = smoothstep(h + 0.035, h - 0.035, vUv.y);
        if (ridgeMask < 0.005) discard;
        float rimGlow = exp(-pow((vUv.y - (h - 0.01)) * 18.0, 2.0));
        float lowMist = smoothstep(h * 0.78, 0.05, vUv.y);
        vec3 col = mix(uRidgeCol, uMistCol, lowMist * 0.72);
        col += uRimCol * rimGlow * 0.42;
        float sideFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        float botFade = smoothstep(0.0, 0.10, vUv.y);
        float alpha = ridgeMask * sideFade * botFade * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, y, z);
  mesh.renderOrder = -11;
  return { mesh, mat };
}

/**
 * 同心云海下缘大气雾融合幕（将脚下翻涌云海与远方雪峰山麓平滑融入 scene.fog 雾色）
 */
function createHorizonFogVeil(THREE, tracker, { width, height, radius }) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, radius, 36, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uFogColor: { value: new THREE.Color(0xc88a7d) },
      uOpacity: { value: 0.28 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uFogColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        float bottomRise = smoothstep(0.0, 0.14, vUv.y);
        float vertical = exp(-pow(max(0.0, vUv.y - 0.14) * 2.45, 1.6)) * bottomRise;
        float alpha = clamp(vertical * sideFade * uOpacity, 0.0, 0.65);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uFogColor, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return { mesh, mat };
}

/**
 * 可逆调整 clocktower.js 基底中会遮挡/穿帮手绘全景弧幕的粗糙远景占位体与非 Cone 远山墙：
 *   1. 分形远山墙 nearRidge（z=-48）与 farSnowPeaks（z=-66），以及任何 z<=-28 的非 Cone/Cone 远山网格；
 *   2. 两翼大渐变背景板 skyWing（PlaneGeometry, width>=20, z<=-20），避免左右两翼遮死雪峰与云海；
 *   3. skylineGroup 中 16 座低模方块/尖顶远景建筑组（Group, y<=-8, z<=-13.5）；
 *   4. 远排高悬挡住雪峰轮廓的旧版远层云团 Sprite（Sprite, z<=-20.5）；
 *   5. 中央半透机械室背板 vaultBack（BoxGeometry 14.4×12.6×0.35, opacity≈0.62）轻度降不透明度至 0.34，
 *      让 hero 视角也能透过 14m 哥特大拱门清晰望见后方的云海与雪峰霞光；
 *   严格保护钟塔扶壁、侧翼彩窗、巨型钟盘、齿轮、钟摆、大钟、橘猫石阶、螺旋铁梯亭与可走观风台！
 *   全部改动均记录原始状态并在 dispose() 时 100% 精确复原！
 */
function adaptBaseFarPlaceholders(THREE, built) {
  const hidden = [];
  const matRestores = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return { hidden, matRestores };
  }

  try {
    built.group.updateMatrixWorld(true);
  } catch (_) {}

  const seenHidden = new Set();
  const seenMat = new Set();
  const wp = new THREE.Vector3();
  const hideObj = (obj) => {
    if (!obj || seenHidden.has(obj)) return;
    seenHidden.add(obj);
    hidden.push({ obj, prevVisible: obj.visible });
    obj.visible = false;
  };

  built.group.traverse((obj) => {
    if (!obj || obj === built.group || !obj.position) return;

    obj.getWorldPosition(wp);

    // 1. 分形/程序化远山墙 nearRidge（z=-48）与 farSnowPeaks（z=-66），及任意 z <= -28 远山网格
    if (obj.isMesh && !obj.isPoints && wp.z <= -28.0) {
      const attrs = obj.geometry && obj.geometry.attributes;
      const uniforms = obj.material && obj.material.uniforms;
      const geoType = obj.geometry ? obj.geometry.type : '';
      const gw = obj.geometry && obj.geometry.parameters ? (obj.geometry.parameters.width || 0) : 0;
      const isFractalMountain = !!(
        (attrs && (attrs.aElev || attrs.aMask)) ||
        (uniforms && uniforms.uBaseCol && uniforms.uSnowCol) ||
        (obj.material && obj.material.vertexColors) ||
        geoType === 'ConeGeometry' ||
        ((geoType === 'PlaneGeometry' || geoType === 'BufferGeometry') && gw >= 40)
      );
      if (isFractalMountain) {
        hideObj(obj);
        return;
      }
    }

    // 2. 左右两翼渐变平面 skyWing（x = ±24.5, y = 4.2, z = -26.5, PlaneGeometry(34, 24)）
    if (
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'PlaneGeometry' &&
      wp.z <= -20.0
    ) {
      const gw = obj.geometry.parameters && obj.geometry.parameters.width;
      const hasSkyUniforms = !!(obj.material && obj.material.uniforms && obj.material.uniforms.uTopCol);
      if (gw >= 20 || hasSkyUniforms) {
        hideObj(obj);
        return;
      }
    }

    // 3. 远景 16 座低模尖顶建筑组（y ∈ [-12.8, -9.8], z ∈ [-44, -14.2]）
    if (
      obj.isGroup &&
      wp.y <= -8.0 &&
      wp.z <= -13.5
    ) {
      hideObj(obj);
      return;
    }

    // 4. 远层旧版 Sprite 云团（z <= -20.5），由本层高清同心弧面云海飘带接替，消除发灰糊遮雪峰
    if (obj.isSprite && wp.z <= -20.5) {
      hideObj(obj);
      return;
    }

    // 5. 中央机械室半透背板 vaultBack（BoxGeometry 14.4×12.6×0.35, opacity≈0.62），适度通透显露后方雪峰霞光
    if (
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'BoxGeometry' &&
      obj.geometry.parameters &&
      obj.geometry.parameters.width >= 14 &&
      obj.geometry.parameters.height >= 12 &&
      obj.material &&
      obj.material.transparent &&
      typeof obj.material.opacity === 'number' &&
      obj.material.opacity > 0.45 &&
      !seenMat.has(obj.material)
    ) {
      seenMat.add(obj.material);
      matRestores.push({ mat: obj.material, prevOpacity: obj.material.opacity });
      obj.material.opacity = 0.34;
    }
  });

  return { hidden, matRestores };
}

/* ============================================================================
 * 远景精修层主入口：enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'clocktower_far_layer';

  // 1. 可逆隐藏基底非 Cone 远山墙（nearRidge/farSnowPeaks）、遮挡板、低模尖顶与远排旧云，并柔化拱洞背板透光度
  const { hidden: hiddenNodes, matRestores } = adaptBaseFarPlaceholders(THREE, built);

  // 2. 挂载手绘全景弧幕 assets/world3d/backdrops/clocktower_far.webp
  //    通过几何 UV 重映射至 u∈[0.36, 1.00] 彻底裁除原图左端重复的前景阳台/齿轮，
  //    让窗外 100% 呈现阿斯拉蓝瓦白墙城堡群、翻涌云海、七座晚霞雪峰与璀璨银河！
  const VISTA_U_MIN = 0.36;
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/clocktower_far.webp',
    fallbackType: 'mountain',
    width: 158,
    height: 56,
    curveRadius: 86,
    fog: false,
    edgeFade: false,
    opacity: 0.99,
    tint: 0xfaf6ff,
    emissiveIntensity: 0.72,
    parallax: 0.20,
    segsX: 48,
    segsY: 8,
    depthWrite: false,
  });
  if (backdrop.mesh && backdrop.mesh.geometry && backdrop.mesh.geometry.attributes.uv) {
    const uvAttr = backdrop.mesh.geometry.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      const origU = uvAttr.getX(i);
      uvAttr.setX(i, VISTA_U_MIN + origU * (1.0 - VISTA_U_MIN));
    }
    uvAttr.needsUpdate = true;
  }
  const vistaMask = createClocktowerVistaAlphaMask(THREE, tracker, VISTA_U_MIN);
  if (vistaMask && backdrop.material) {
    backdrop.material.alphaMap = vistaMask;
    backdrop.material.transparent = true;
    backdrop.material.needsUpdate = true;
  }
  backdrop.position.set(-2.0, 11.4, -56.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -12;
  }
  group.add(backdrop);

  // 2.2 窗外轻盈远山薄雾剪影（彻底移除遮挡 clocktower_far.webp 的低模方块圆锥塔，让手绘城堡/云海/雪峰 100% 通透绽放！）
  const softRidge = createSoftDistantRidgeLayer(THREE, tracker, {
    width: 146,
    height: 22,
    radius: 78,
    y: 4.8,
    z: -49.5,
    seed: 2.4,
  });
  group.add(softRidge.mesh);

  // 2.5 同心云海下缘大气雾融合幕（将脚下翻涌云海与远方雪峰山麓平滑融入 scene.fog 雾色，消除地平线硬切缝）
  const horizonFogVeil = createHorizonFogVeil(THREE, tracker, {
    width: 156,
    height: 32,
    radius: 80.5,
  });
  horizonFogVeil.mesh.position.set(0, 3.2, -50.8);
  group.add(horizonFogVeil.mesh);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 3. 三层同心弧面高空流动云海飘带（精准衔接百米脚下云海与七座雪峰山麓）
  const cloudBandTexA = createCloudSeaBandTex(THREE, tracker, 613);
  const cloudBandTexB = createCloudSeaBandTex(THREE, tracker, 829);
  const cloudArcBands = [];

  if (cloudBandTexA && cloudBandTexB) {
    const arcSpecs = [
      { tex: cloudBandTexA, w: 132, h: 16.5, r: 76, y: -4.8, z: -47.0, baseOp: 0.34, speed: 0.011, ro: -9, tint: 0xffdfc8 },
      { tex: cloudBandTexB, w: 126, h: 14.5, r: 70, y: 4.6,  z: -43.0, baseOp: 0.26, speed: -0.0085, ro: -8, tint: 0xf4e4ff },
      { tex: cloudBandTexA, w: 118, h: 12.2, r: 64, y: 13.8, z: -39.0, baseOp: 0.18, speed: 0.0068, ro: -7, tint: 0xffe8d2 },
    ];
    for (let i = 0; i < arcSpecs.length; i++) {
      const sp = arcSpecs[i];
      const t = sp.tex.clone();
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.repeat.set(2.2 + i * 0.35, 1);
      if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      tracker.tex(t);

      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: t,
        color: sp.tint,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const geo = createConcentricArcGeo(THREE, tracker, sp.w, sp.h, sp.r, 36, 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, sp.y, sp.z);
      mesh.renderOrder = sp.ro;
      group.add(mesh);
      cloudArcBands.push({ mesh, mat, tex: t, spec: sp });
    }
  }

  // 4. 8 缕羽化高空卷云飘带（左右双翼与雪峰山腰间轻柔飘荡，强化高空纵深层次）
  const wispTex = createWispCloudTex(THREE, tracker, 727);
  const wispRibbons = [];
  if (wispTex) {
    const wispSpecs = [
      { x: -34, y: 6.4,  z: -34.0, w: 28, h: 6.4, baseOp: 0.20, amp: 4.5, spd: 0.16, phase: 0.4 },
      { x: -20, y: 15.6, z: -38.5, w: 32, h: 7.0, baseOp: 0.17, amp: 5.2, spd: 0.13, phase: 1.5 },
      { x: -4,  y: 21.8, z: -43.0, w: 36, h: 7.4, baseOp: 0.14, amp: 4.8, spd: 0.11, phase: 2.3 },
      { x: 18,  y: 17.2, z: -39.5, w: 34, h: 7.0, baseOp: 0.18, amp: 5.4, spd: 0.14, phase: 3.2 },
      { x: 34,  y: 7.8,  z: -33.5, w: 29, h: 6.6, baseOp: 0.22, amp: 4.6, spd: 0.17, phase: 4.1 },
      { x: 24,  y: -1.4, z: -31.0, w: 30, h: 6.8, baseOp: 0.24, amp: 4.0, spd: 0.19, phase: 5.0 },
      { x: -26, y: -2.0, z: -31.5, w: 30, h: 7.0, baseOp: 0.23, amp: 4.2, spd: 0.18, phase: 5.8 },
      { x: 8,   y: 27.5, z: -45.5, w: 40, h: 7.6, baseOp: 0.13, amp: 5.5, spd: 0.10, phase: 6.4 },
    ];
    const unitPlane = tracker.geo(new THREE.PlaneGeometry(1, 1));
    for (let i = 0; i < wispSpecs.length; i++) {
      const ws = wispSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: wispTex,
        color: 0xffdfc8,
        transparent: true,
        opacity: ws.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(unitPlane, mat);
      mesh.scale.set(ws.w, ws.h, 1);
      mesh.position.set(ws.x, ws.y, ws.z);
      mesh.renderOrder = -6;
      group.add(mesh);
      wispRibbons.push({ mesh, mat, spec: ws });
    }
  }

  // 5. 苍穹银河星云光带 + 天际霞光光晕 + 140 颗高空闪烁群星点阵
  const milkyTex = createMilkyWayRibbonTex(THREE, tracker, 901);
  let milkyMesh = null;
  let milkyMat = null;
  if (milkyTex) {
    milkyMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: milkyTex,
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const milkyGeo = createConcentricArcGeo(THREE, tracker, 108, 34, 80, 32, 2);
    milkyMesh = new THREE.Mesh(milkyGeo, milkyMat);
    milkyMesh.position.set(10.0, 33.0, -51.5);
    milkyMesh.rotation.z = -0.14;
    milkyMesh.renderOrder = -10;
    group.add(milkyMesh);
  }

  // 天际双光晕（雪峰地平线晚霞金辉 + 苍穹右上银河冷辉）
  const skyAuras = [];
  if (glowTex) {
    const auraConfigs = [
      { x: -2.0, y: 18.5, z: -48.5, sx: 62, sy: 24, baseOp: 0.21, isWarm: true },
      { x: 24.0, y: 32.5, z: -49.5, sx: 50, sy: 28, baseOp: 0.19, isWarm: false },
    ];
    for (let i = 0; i < auraConfigs.length; i++) {
      const ac = auraConfigs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: ac.isWarm ? 0xffcb8c : 0x93c5fd,
        transparent: true,
        opacity: ac.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(ac.x, ac.y, ac.z);
      sp.scale.set(ac.sx, ac.sy, 1);
      sp.renderOrder = -9;
      group.add(sp);
      skyAuras.push({ sprite: sp, mat, cfg: ac });
    }
  }

  // 高空闪烁群星点阵（ShaderMaterial 柔和星芒，覆盖 y∈[18, 52] 随黄昏与星夜渐亮）
  const starCount = isSoftware ? 72 : 140;
  const starRng = makeSeededRng(4201);
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const starSize = new Float32Array(starCount);
  const starPhase = new Float32Array(starCount);
  const starPalette = [
    new THREE.Color(0xf0f9ff),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xddd6fe),
  ];
  for (let i = 0; i < starCount; i++) {
    const theta = (starRng() - 0.5) * 1.72;
    const rad = 52 + starRng() * 14;
    starPos[i * 3] = Math.sin(theta) * rad;
    starPos[i * 3 + 1] = 18.0 + starRng() * 34.0;
    starPos[i * 3 + 2] = -Math.cos(theta) * rad + 4.0;
    const c = starPalette[i % starPalette.length];
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
    starSize[i] = 11.0 + starRng() * 17.0;
    starPhase[i] = starRng() * Math.PI * 2;
  }
  const starGeo = tracker.geo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starCol, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));

  const starMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.48 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.42 + 0.58 * sin(uTime * 1.9 + aPhase * 3.7);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (34.0 / max(12.0, -mv.z)), 1.8, 12.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = (gl_PointCoord - 0.5) * 2.0;
        float d = length(p);
        if (d > 1.0) discard;
        float core = smoothstep(0.55, 0.0, d);
        float crossRays = exp(-abs(p.x) * 6.5) * exp(-abs(p.y) * 1.8)
                        + exp(-abs(p.y) * 6.5) * exp(-abs(p.x) * 1.8);
        float a = clamp(core * 0.9 + crossRays * 0.35, 0.0, 1.0) * vTwinkle * uOpacity;
        gl_FragColor = vec4(vColor, a);
      }
    `,
  }));
  const starField = new THREE.Points(starGeo, starMat);
  starField.renderOrder = -8;
  group.add(starField);

  // 6. 高空星尘流光微尘带（H.createSunbeamDustMotes · 双纵深层，晚霞金 × 星河蓝）
  const farMotesMid = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 56 : 124,
    width: 60,
    height: 22,
    depth: 16,
    colors: [0xffe4a0, 0xffc77d, 0x93c5fd, 0xbae6fd, 0xf5f3ff],
    size: 25,
    opacity: 0.70,
    speed: 0.28,
    seed: 641,
  });
  farMotesMid.position.set(0, 14.2, -26.0);
  if (farMotesMid.points) farMotesMid.points.renderOrder = -3;
  group.add(farMotesMid);

  const farMotesHigh = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 40 : 88,
    width: 72,
    height: 20,
    depth: 14,
    colors: [0xbae6fd, 0x7dd3fc, 0xfef3c7, 0xddd6fe],
    size: 28,
    opacity: 0.64,
    speed: 0.22,
    seed: 883,
  });
  farMotesHigh.position.set(4.0, 29.5, -38.0);
  if (farMotesHigh.points) farMotesHigh.points.renderOrder = -3;
  group.add(farMotesHigh);

  // ============================================================================
  // 预分配色彩对象，保证逐帧 update() 绝对零 GC 分配
  // ============================================================================
  const colCloudDawn = new THREE.Color(0xf8efe2);
  const colCloudDay = new THREE.Color(0xeef6ff);
  const colCloudDusk = new THREE.Color(0xffbfa0);
  const colCloudNight = new THREE.Color(0x5b7ec2);
  const colCloudStorm = new THREE.Color(0x4b5c78);

  const colWarmDawn = new THREE.Color(0xffe9b8);
  const colWarmDusk = new THREE.Color(0xffb474);
  const colWarmNight = new THREE.Color(0x6c8fd8);

  const colCoolDawn = new THREE.Color(0xbae6fd);
  const colCoolDusk = new THREE.Color(0xc4b5fd);
  const colCoolNight = new THREE.Color(0x7dd3fc);

  const colBackdropDay = new THREE.Color(0xf6f9ff);
  const colBackdropDusk = new THREE.Color(0xfff0e6);
  const colBackdropNight = new THREE.Color(0x9fbdf0);
  const colFogDay = new THREE.Color(0xd8e8f8);
  const colFogDusk = new THREE.Color(0xc88a7d);
  const colFogNight = new THREE.Color(0x21355e);
  const colMistFog = new THREE.Color(0xdbeafe);
  const tmpCloudCol = new THREE.Color();
  const tmpAuraCol = new THREE.Color();
  const tmpBackdropCol = new THREE.Color();
  const tmpFogCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.08);
    const t = Number.isFinite(elapsed) ? elapsed : 0;
    const e = env || {};
    const sunF = e.sunFactor ?? 0.35;
    const duskF = e.duskFactor ?? 0.65;
    const nightF = e.nightFactor ?? 0;
    const fog = e.fogDensity ?? 0;
    const rain = e.rainIntensity ?? 0;
    const wind = e.windStrength ?? 0.32;
    const flash = e.lightningFlash ?? 0;
    const tod = e.timeOfDay || 'dusk';

    const camX = typeof e.cameraX === 'number'
      ? e.cameraX
      : Math.max(-10, Math.min(10, e.playerX || 0));

    // 动态计算四时同步大气雾色（对齐 world-atmosphere.js TIME_PRESETS）
    tmpFogCol.copy(colFogDay);
    if (duskF > 0.01) tmpFogCol.lerp(colFogDusk, Math.min(1, duskF * 0.88));
    if (nightF > 0.01) tmpFogCol.lerp(colFogNight, Math.min(1, nightF * 0.86));
    if (flash > 0.02) tmpFogCol.lerp(colMistFog, Math.min(0.45, flash * 0.45));

    // 1. 全景雪峰星河弧幕视差与昼夜调色（color + emissive 双通道同步大气雾融合）
    backdrop.update(t, null, camX);
    if (backdrop.material) {
      tmpBackdropCol.copy(colBackdropDay);
      if (duskF > 0.01) tmpBackdropCol.lerp(colBackdropDusk, Math.min(1, duskF * 0.78));
      if (nightF > 0.01) tmpBackdropCol.lerp(colBackdropNight, Math.min(1, nightF * 0.64));
      const hazeMix = Math.min(0.44, 0.04 + fog * 0.36 + rain * 0.06);
      tmpBackdropCol.lerp(tmpFogCol, hazeMix);
      if (flash > 0.02) tmpBackdropCol.lerp(colMistFog, Math.min(0.35, flash * 0.35));

      backdrop.material.color.copy(tmpBackdropCol);
      backdrop.material.emissive.copy(tmpBackdropCol);

      const baseEm = 0.62;
      const fogAtten = Math.max(0.62, 1.0 - fog * 0.24);
      backdrop.material.emissiveIntensity =
        baseEm * (0.86 + sunF * 0.14 + duskF * 0.24 + nightF * 0.28) * fogAtten + flash * 0.45;
    }

    // 1.5 同心云海下缘大气雾融合幕 & 柔和远山薄雾剪影昼夜染色
    horizonFogVeil.mat.uniforms.uFogColor.value.copy(tmpFogCol);
    horizonFogVeil.mat.uniforms.uOpacity.value = Math.min(0.56, 0.24 + fog * 0.30 + rain * 0.08);
    horizonFogVeil.mesh.position.x = camX * 0.16;

    softRidge.mesh.position.x = camX * 0.18;
    softRidge.mat.uniforms.uRidgeCol.value.setHex(
      nightF > 0.5 ? 0x2a4072 : duskF > 0.35 ? 0x6c72a4 : 0x7c9bc6
    );
    softRidge.mat.uniforms.uRimCol.value.setHex(
      nightF > 0.5 ? 0x93c5fd : duskF > 0.35 ? 0xffc896 : 0xf4f8ff
    );
    softRidge.mat.uniforms.uMistCol.value.copy(tmpFogCol);
    softRidge.mat.uniforms.uOpacity.value = Math.min(0.36, 0.20 + duskF * 0.08 + fog * 0.08);

    // 2. 计算当前高空云海色彩（清晨白金 / 白昼雪瓷 / 默认黄昏熔金晚霞 / 星夜月辉 / 雷暴）
    if (tod === 'dawn') {
      tmpCloudCol.copy(colCloudDawn);
    } else {
      tmpCloudCol.copy(colCloudDay);
    }
    if (duskF > 0.01) tmpCloudCol.lerp(colCloudDusk, Math.min(1, duskF * 0.92));
    if (nightF > 0.01) tmpCloudCol.lerp(colCloudNight, Math.min(1, nightF * 0.92));
    if (rain > 0.05) tmpCloudCol.lerp(colCloudStorm, Math.min(0.52, rain * 0.52));
    if (flash > 0.02) tmpCloudCol.lerp(colCoolNight, Math.min(0.7, flash * 0.7));

    const windBoost = 0.75 + wind * 1.95;

    // 3. 三层同心弧面云海飘带滚动与微伏
    for (let i = 0; i < cloudArcBands.length; i++) {
      const band = cloudArcBands[i];
      band.tex.offset.x = (band.tex.offset.x + band.spec.speed * windBoost * safeDt) % 1;
      band.mesh.position.y = band.spec.y + Math.sin(t * 0.28 + i * 1.7) * 0.42;
      band.mat.color.copy(tmpCloudCol);
      const op = band.spec.baseOp * (0.88 + fog * 0.75 + duskF * 0.16 + nightF * 0.12) + flash * 0.12;
      band.mat.opacity = Math.min(0.56, op);
    }

    // 4. 8 缕羽化卷云随风缓飘
    for (let i = 0; i < wispRibbons.length; i++) {
      const wr = wispRibbons[i];
      const sp = wr.spec;
      wr.mesh.position.x = sp.x + Math.sin(t * sp.spd * windBoost + sp.phase) * sp.amp + camX * 0.14;
      wr.mesh.position.y = sp.y + Math.cos(t * 0.24 + sp.phase) * 0.36;
      wr.mat.color.copy(tmpCloudCol);
      wr.mat.opacity = Math.min(0.42, sp.baseOp * (0.85 + fog * 0.9 + duskF * 0.18) + flash * 0.1);
    }

    // 5. 银河星云带与群星闪烁（清晨淡隐，默认黄昏绚烂半现，星夜银河璀璨！）
    const starVis = Math.min(1.0, Math.max(0.08, duskF * 0.62 + nightF * 1.05 - sunF * 0.45));
    const clearMask = Math.max(0.28, 1.0 - fog * 0.55 - rain * 0.35);

    if (milkyMesh && milkyMat) {
      milkyMesh.position.x = 10.0 + camX * 0.12;
      const breath = 0.90 + 0.10 * Math.sin(t * 0.52);
      milkyMat.opacity = Math.min(0.68, (0.08 + starVis * 0.54) * clearMask * breath + flash * 0.15);
      tmpAuraCol.copy(colCoolDusk).lerp(colCoolNight, nightF);
      milkyMat.color.copy(tmpAuraCol);
    }

    starMat.uniforms.uTime.value = t;
    starMat.uniforms.uOpacity.value = Math.min(0.95, starVis * 0.88 * clearMask);
    starField.position.x = camX * 0.08;

    // 6. 双天际霞光/银河光晕呼吸
    for (let i = 0; i < skyAuras.length; i++) {
      const sa = skyAuras[i];
      if (sa.cfg.isWarm) {
        tmpAuraCol.copy(colWarmDawn);
        if (duskF > 0.01) tmpAuraCol.lerp(colWarmDusk, duskF * 0.9);
        if (nightF > 0.01) tmpAuraCol.lerp(colWarmNight, nightF * 0.85);
      } else {
        tmpAuraCol.copy(colCoolDawn);
        if (duskF > 0.01) tmpAuraCol.lerp(colCoolDusk, duskF * 0.72);
        if (nightF > 0.01) tmpAuraCol.lerp(colCoolNight, nightF * 0.9);
      }
      sa.mat.color.copy(tmpAuraCol);
      const pulse = 0.88 + 0.12 * Math.sin(t * 0.75 + i * 2.1);
      const boost = sa.cfg.isWarm ? (0.75 + duskF * 0.65 + sunF * 0.25) : (0.65 + duskF * 0.35 + nightF * 0.78);
      sa.mat.opacity = Math.min(0.44, sa.cfg.baseOp * boost * pulse + flash * 0.22);
      sa.sprite.position.x = sa.cfg.x + camX * 0.16;
    }

    // 7. 高空星尘流光微尘更新
    farMotesMid.update(safeDt, t, e);
    farMotesHigh.update(safeDt, t, e);
  }

  function dispose() {
    for (let i = 0; i < hiddenNodes.length; i++) {
      const item = hiddenNodes[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenNodes.length = 0;
    for (let i = 0; i < matRestores.length; i++) {
      const item = matRestores[i];
      try {
        if (item.mat) item.mat.opacity = item.prevOpacity;
      } catch (_) {}
    }
    matRestores.length = 0;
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
 * js/world3d/layers/clocktower/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 钟塔顶层观风台 — 近景框景、中景建筑精修与地坪扎根层（Near Layer · R2/R3/R4/R6）
 *
 * 规范铁律：
 *   - 严禁任何 import 语句，纯 LF 行尾；仅导出 enhanceNear(THREE, ctx, built)
 *   - 前景框景严格位于 z > walkBounds.maxZ + 0.5（z ≈ 4.02~4.38），并留空中央 11.2m 超宽视窗，
 *     保证 hero / near / props / far 四机位零遮挡、零穿模
 *   - 严守冬日雪瓷配色（雪瓷白 / 皇家蓝 / 冰青 / 香槟金 / 霜绿），杜绝突兀亮粉
 *   - 全部新建几何/材质/贴图交由 H.createTracker() 闭环释放，每帧更新零 GC 分配
 *
 * 视觉构成：
 *   1. R2 电影级前景框景：左右对称斜角哥特石拱观风窗框（H.createExtrudedGothicArch）+
 *      定制 ExtrudeGeometry 精雕「金色巨型钟表镂空齿轮剪影」（主副双轮精确齿距咬合缓转）+
 *      前景石柱下延承重托座与柱脚覆雪冬青/风铃草点缀；
 *   2. R3 中景建筑立面解积木化：背面双扶壁彩窗与侧翼琥珀窗加装真斜角哥特窗框与四叶草窗肋、
 *      4 道哥特弧形石质飞扶壁、PBR ashlar/marble 凹凸粗糙度齿饰檐口与柱身凹槽线脚、
 *      尖顶黄铜风向标尖饰、石栏压顶雕纹及左侧螺旋梯亭尖拱檐楣与井口黄铜包边；
 *   3. R6 迎风垂旗：4 面阿斯拉 GPT 纹章织锦垂旗（H.createHeraldicBannerMesh，左右大扶壁搭载 banner_asra_grand & banner_asra_combat，
 *      外角尖塔搭载 banner_asra_ice & banner_asra_water），绝不穿钟盘/栏杆/窗台齿饰，随高空风力猎猎飘扬；
 *   4. R4 地坪水镜与全员扎根：4 处有机雨水清浅水镜（H.createWetPuddleMirror，微风持续涟漪）+
 *      全场景石柱/栏杆墩/石亭/风向标/日志台/长椅/街灯/暖阳石阶与「晒太阳的橘猫」身下精准接触阴影。
 */

/**
 * 精雕镂空黄铜巨齿轮构建器（单段封闭真梯形齿廓 + 弧形镂空扇窗轮辐 + 铆钉轴花）
 */
function createFiligreeBrassGear(THREE, tracker, {
  outerR = 2.15,
  rimWidth = 0.28,
  hubR = 0.42,
  teeth = 24,
  spokes = 6,
  thickness = 0.20,
  brassMat,
  goldMat,
  ironMat,
}) {
  const g = new THREE.Group();
  const rootR = outerR - 0.14;
  const tipR = outerR + 0.13;
  const innerRimR = Math.max(hubR + 0.22, rootR - rimWidth);

  // 1. 精确梯形齿廓外轮廓（单段非自交闭合 THREE.Shape）
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.28;
    const a3 = a0 + step * 0.56;
    const a4 = a0 + step * 0.68;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    shape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  // 2. 扇形哥特镂空孔洞（保留辐条与轮缘，逆着外轮廓挖孔营造通透剪影）
  const holeInner = hubR + 0.16;
  const holeOuter = innerRimR;
  const spokeStep = (Math.PI * 2) / spokes;
  const halfGap = Math.max(0.10, spokeStep * 0.17);
  const arcSteps = 7;

  if (holeOuter > holeInner + 0.15) {
    for (let s = 0; s < spokes; s++) {
      const sa0 = s * spokeStep + halfGap;
      const sa1 = (s + 1) * spokeStep - halfGap;
      if (sa1 <= sa0 + 0.08) continue;

      const hole = new THREE.Path();
      for (let k = 0; k <= arcSteps; k++) {
        const a = sa0 + ((sa1 - sa0) * k) / arcSteps;
        const hx = Math.cos(a) * holeOuter;
        const hy = Math.sin(a) * holeOuter;
        if (k === 0) hole.moveTo(hx, hy);
        else hole.lineTo(hx, hy);
      }
      for (let k = arcSteps; k >= 0; k--) {
        const a = sa0 + ((sa1 - sa0) * k) / arcSteps;
        hole.lineTo(Math.cos(a) * holeInner, Math.sin(a) * holeInner);
      }
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  const gearGeo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  gearGeo.translate(0, 0, -thickness * 0.5);
  const gearMesh = new THREE.Mesh(gearGeo, brassMat);
  gearMesh.castShadow = true;
  gearMesh.receiveShadow = true;
  g.add(gearMesh);

  // 3. 双面鎏金内环压条 + 精细铆钉圈 + 中心锻铁轴毂太阳花帽
  const trimRingGeo = tracker.geo(new THREE.TorusGeometry((rootR + innerRimR) * 0.5, 0.036, 8, 36));
  const frontRing = new THREE.Mesh(trimRingGeo, goldMat);
  frontRing.position.z = thickness * 0.54;
  const backRing = new THREE.Mesh(trimRingGeo, goldMat);
  backRing.position.z = -thickness * 0.54;
  g.add(frontRing, backRing);

  const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.048, thickness + 0.09, 6));
  rivetGeo.rotateX(Math.PI * 0.5);
  const rivetCount = spokes * 2;
  const rivetInst = new THREE.InstancedMesh(rivetGeo, goldMat, rivetCount);
  const rDummy = new THREE.Object3D();
  const rivetR = (rootR + innerRimR) * 0.5;
  for (let i = 0; i < rivetCount; i++) {
    const a = (i / rivetCount) * Math.PI * 2;
    rDummy.position.set(Math.cos(a) * rivetR, Math.sin(a) * rivetR, 0);
    rDummy.updateMatrix();
    rivetInst.setMatrixAt(i, rDummy.matrix);
  }
  rivetInst.instanceMatrix.needsUpdate = true;
  g.add(rivetInst);

  const hubCyl = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(hubR * 0.85, hubR * 0.94, thickness * 1.55, 16)),
    ironMat
  );
  hubCyl.rotation.x = Math.PI * 0.5;
  const hubRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(hubR * 0.86, 0.045, 8, 20)),
    goldMat
  );
  hubRing.position.z = thickness * 0.72;
  const hubCap = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(hubR * 0.42, 0)),
    goldMat
  );
  hubCap.scale.set(1.0, 1.0, 0.55);
  hubCap.position.z = thickness * 0.84;
  g.add(hubCyl, hubRing, hubCap);

  return g;
}

/**
 * 哥特斜角弧形石质飞扶壁（ExtrudeGeometry，彻底消除中景大立面方块感）
 */
function createFlyingButtress(THREE, tracker, { span = 4.2, rise = 3.1, thickness = 0.44, side = 1, stoneMat, trimMat, withFinial = false }) {
  const g = new THREE.Group();
  const s = side >= 0 ? 1 : -1;

  // 单段平滑拱券飞撑轮廓
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.quadraticCurveTo(s * span * 0.42, rise * 0.18, s * span, rise);
  sh.lineTo(s * span, rise + 0.52);
  sh.quadraticCurveTo(s * span * 0.36, rise * 0.42 + 0.45, 0, 0.62);
  sh.closePath();

  const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  geo.translate(0, 0, -thickness * 0.5);
  const archMesh = new THREE.Mesh(geo, stoneMat);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  g.add(archMesh);

  // 可选外端小尖顶（默认关闭，彻底杜绝与外翼尖塔互插穿模！）
  if (withFinial) {
    const capGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.16, thickness + 0.14));
    const cap = new THREE.Mesh(capGeo, trimMat);
    cap.position.set(s * span * 0.06, 0.68, 0);
    const fin = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.26, 0.95, 4)), trimMat);
    fin.rotation.y = Math.PI * 0.25;
    fin.position.set(s * span * 0.06, 1.24, 0);
    g.add(cap, fin);
  }

  return g;
}

/**
 * 尖顶黄铜风向标尖饰（十字方位杆 + 镂空鎏金风标片 + 太阳矛尖）
 */
function createSpireFinialVane(THREE, tracker, { scale = 1.0, brassMat, goldMat, ironMat }) {
  const g = new THREE.Group();
  const mast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.052, 2.05, 8)), ironMat);
  mast.position.y = 1.02;
  const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.13, 10, 8)), goldMat);
  orb.position.y = 0.34;
  const spear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.075, 0.38, 4)), goldMat);
  spear.position.y = 2.18;

  const armA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.88, 6)), brassMat);
  armA.rotation.z = Math.PI * 0.5;
  armA.position.y = 1.18;
  const armB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.88, 6)), brassMat);
  armB.rotation.x = Math.PI * 0.5;
  armB.position.y = 1.18;

  // 迎风可转风标旗片组
  const vanePivot = new THREE.Group();
  vanePivot.position.y = 1.62;
  const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 1.15, 6)), goldMat);
  rod.rotation.z = Math.PI * 0.5;
  const head = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.28, 4)), goldMat);
  head.rotation.z = -Math.PI * 0.5;
  head.position.x = 0.64;
  const tail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.22, 0.025)), brassMat);
  tail.position.x = -0.44;
  vanePivot.add(rod, head, tail);

  g.add(mast, orb, spear, armA, armB, vanePivot);
  if (scale !== 1.0) g.scale.setScalar(scale);
  return { group: g, vanePivot };
}

/* ============================================================================
 * 近景框景与中景建筑精修主入口：enhanceNear(THREE, ctx, built)
 * ============================================================================ */
function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'clocktower_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15,
    maxX: 15,
    minZ: -2.2,
    maxZ: 2.6,
  };
  // 严格满足 z > walkBounds.maxZ + 0.5（3.1m），同时落于露台实石边缘 z<=4.60 之上
  const frontFrameZ = Math.max((walkBounds.maxZ || 2.6) + 1.82, 4.42);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;

  // 共享 PBR 微浮雕材质库（雪瓷石材 × 拉丝古铜/香槟黄铜 × 深铜轴承 × 深蓝锻铁）
  const mats = {
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe5f2,
      bumpMap: ashlarBump,
      bumpScale: 0.032,
      roughnessMap: ashlarRough,
      roughness: 0.64,
      metalness: 0.05,
    })),
    ashlarDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8e9db4,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.72,
      metalness: 0.06,
    })),
    marbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf4fc,
      bumpMap: marbleBump,
      bumpScale: 0.020,
      roughnessMap: marbleRough,
      roughness: 0.34,
      metalness: 0.06,
    })),
    marbleRailCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6effa,
      bumpMap: cloneRepeatMap(marbleBump, 14, 1),
      bumpScale: 0.022,
      roughnessMap: cloneRepeatMap(marbleRough, 14, 1),
      roughness: 0.34,
      metalness: 0.06,
    })),
    // 拉丝香槟黄铜 PBR（告别塑料亮橙！）
    brassBright: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd2b36e,
      bumpMap: ironBump,
      bumpScale: 0.010,
      emissive: new THREE.Color(0x221706),
      emissiveIntensity: 0.06,
      roughness: 0.32,
      metalness: 0.82,
    })),
    // 拉丝古铜 PBR（metalness: 0.82, roughness: 0.32）
    brassAged: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa68346,
      bumpMap: ironBump,
      bumpScale: 0.014,
      roughness: 0.32,
      metalness: 0.82,
    })),
    // 深古铜轴承座与连杆材质
    bronzeBearing: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x523d26,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughness: 0.38,
      metalness: 0.84,
    })),
    goldTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe7ca7c,
      emissive: new THREE.Color(0x2e1f06),
      emissiveIntensity: 0.08,
      roughness: 0.28,
      metalness: 0.86,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x263042,
      bumpMap: ironBump,
      bumpScale: 0.016,
      roughness: 0.42,
      metalness: 0.82,
    })),
  };

  function addContactShadow(x, z, w, d, opacity = 0.36, { shape = 'oval', y = 0.009, rotY = 0, color = 0x243452 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 电影级前景框景（z = 4.42，中央 15.0m 超宽开阔零遮挡）
  //    左右对称哥特雪瓷凹槽石拱（内柱外移至 x = ±7.72，绝不劈断右侧橘猫与石卧榻！）
  //    pillarBases: false 彻底根除白柱中段「半个乒乓球」凸块，改以精雕凹槽柱身与多层方座柱头！
  //    左右巨型古铜齿轮退入石拱后方专属机械壁龛（z = 3.42，与白拱安全净空 0.60m >= 0.35m）！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'clocktower_foreground_frame';
  group.add(fgGroup);

  // 1a. 左右主框拱 + 外翼续拱（内柱中心退至 x = ±7.72，内缘 ±7.50，与橘猫卧榻零遮挡；curveSegments: 36 高细分顺滑尖拱）
  function createSmoothFgGothicArch({ width, height, frameWidth, depth, springRatio = 0.62 }) {
    const g = new THREE.Group();
    const innerHalfW = Math.max(0.45, width * 0.5);
    const fw = Math.max(0.14, frameWidth);
    const outerHalfW = innerHalfW + fw;
    const springY = Math.max(0.5, height * springRatio);
    const outerApexY = Math.max(springY + 0.6, height);
    const innerApexY = Math.max(springY + 0.35, outerApexY - fw * 1.15);
    const outerRise = outerApexY - springY;
    const innerRise = innerApexY - springY;

    const archShape = new THREE.Shape();
    archShape.moveTo(-outerHalfW, 0);
    archShape.lineTo(-outerHalfW, springY);
    archShape.quadraticCurveTo(-outerHalfW, springY + outerRise * 0.62, 0, outerApexY);
    archShape.quadraticCurveTo(outerHalfW, springY + outerRise * 0.62, outerHalfW, springY);
    archShape.lineTo(outerHalfW, 0);
    archShape.lineTo(innerHalfW, 0);
    archShape.lineTo(innerHalfW, springY);
    archShape.quadraticCurveTo(innerHalfW, springY + innerRise * 0.62, 0, innerApexY);
    archShape.quadraticCurveTo(-innerHalfW, springY + innerRise * 0.62, -innerHalfW, springY);
    archShape.lineTo(-innerHalfW, 0);
    archShape.closePath();

    const archGeo = tracker.geo(new THREE.ExtrudeGeometry(archShape, {
      depth,
      bevelEnabled: true,
      bevelThickness: Math.min(0.065, depth * 0.16),
      bevelSize: Math.min(0.055, fw * 0.18),
      bevelSegments: 4,
      curveSegments: 36,
    }));
    archGeo.translate(0, 0, -depth * 0.5);
    g.add(new THREE.Mesh(archGeo, mats.marbleTrim));

    const stepW = fw * 0.42;
    const stepShape = new THREE.Shape();
    stepShape.moveTo(-(innerHalfW + stepW), 0);
    stepShape.lineTo(-(innerHalfW + stepW), springY);
    stepShape.quadraticCurveTo(-(innerHalfW + stepW), springY + (innerRise + stepW) * 0.62, 0, innerApexY + stepW * 1.05);
    stepShape.quadraticCurveTo(innerHalfW + stepW, springY + (innerRise + stepW) * 0.62, innerHalfW + stepW, springY);
    stepShape.lineTo(innerHalfW + stepW, 0);
    stepShape.lineTo(innerHalfW - 0.01, 0);
    stepShape.lineTo(innerHalfW - 0.01, springY);
    stepShape.quadraticCurveTo(innerHalfW - 0.01, springY + innerRise * 0.62, 0, innerApexY);
    stepShape.quadraticCurveTo(-(innerHalfW - 0.01), springY + innerRise * 0.62, -(innerHalfW - 0.01), springY);
    stepShape.lineTo(-(innerHalfW - 0.01), 0);
    stepShape.closePath();

    const stepDepth = depth * 1.16;
    const stepGeo = tracker.geo(new THREE.ExtrudeGeometry(stepShape, {
      depth: stepDepth,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 3,
      curveSegments: 36,
    }));
    stepGeo.translate(0, 0, -stepDepth * 0.5);
    g.add(new THREE.Mesh(stepGeo, mats.ashlarStone));

    const keyGeo = tracker.geo(new THREE.CylinderGeometry(fw * 0.44, fw * 0.28, fw * 0.92, 6));
    const keystone = new THREE.Mesh(keyGeo, mats.marbleTrim);
    keystone.position.set(0, (outerApexY + innerApexY) * 0.5, 0);
    keystone.scale.set(1.0, 1.0, (depth * 1.35) / Math.max(0.1, fw * 0.8));
    const keyGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(fw * 0.22, 0)), mats.goldTrim);
    keyGem.position.set(0, (outerApexY + innerApexY) * 0.5, depth * 0.52);
    g.add(keystone, keyGem);
    return g;
  }

  const fgArchSpecs = [
    { x: -16.10, width: 4.2, height: 8.4, frameWidth: 0.42, depth: 0.50 },
    { x: -10.54, width: 5.2, height: 9.0, frameWidth: 0.44, depth: 0.52 },
    { x:  10.54, width: 5.2, height: 9.0, frameWidth: 0.44, depth: 0.52 },
    { x:  16.10, width: 4.2, height: 8.4, frameWidth: 0.42, depth: 0.50 },
  ];
  const fgCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.74, 1.35, 0.74));
  const fgPierCapGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.24, 0.76));
  const fgPinGeo = tracker.geo(new THREE.ConeGeometry(0.30, 1.28, 8));
  const fgGoldTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.105, 0));

  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = createSmoothFgGothicArch({
      width: sp.width,
      height: sp.height,
      frameWidth: sp.frameWidth,
      depth: sp.depth,
      springRatio: 0.62,
    });
    arch.position.set(sp.x, 0, frontFrameZ);
    fgGroup.add(arch);

    // 每根前景拱柱下延石托座直达露台檐底 y=-1.1，彻底消除边缘悬空
    const halfSpan = sp.width * 0.5 + sp.frameWidth * 0.5;
    [-halfSpan, halfSpan].forEach((ox) => {
      const px = sp.x + ox;
      const corb = new THREE.Mesh(fgCorbelGeo, mats.ashlarDark);
      corb.position.set(px, -0.58, frontFrameZ - 0.04);
      corb.rotation.x = 0.14;
      fgGroup.add(corb);
    });
  }

  // 前景主石柱精雕凹槽 Fluting + 多层方形柱础 + 齐平多层柱头与鎏金颈箍（零凸球、零穿模）
  const fgFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.056, 4.95, 10));
  const fgPlinth1Geo = tracker.geo(new THREE.BoxGeometry(0.76, 0.20, 0.74));
  const fgPlinth2Geo = tracker.geo(new THREE.BoxGeometry(0.64, 0.18, 0.66));
  const fgPlinth3Geo = tracker.geo(new THREE.BoxGeometry(0.54, 0.16, 0.58));
  const fgCapLowGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.12, 0.60));
  const fgCapMidGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.14, 0.66));
  const fgCapTopGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.12, 0.72));
  const fgGoldCollarGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.045, 0.58));

  [-13.36, -7.72, 7.72, 13.36].forEach((px) => {
    // 三级多层雪瓷柱础（埋入 y=-0.02 稳固落地）
    const p1 = new THREE.Mesh(fgPlinth1Geo, mats.ashlarStone);
    p1.position.set(px, 0.08, frontFrameZ);
    const p2 = new THREE.Mesh(fgPlinth2Geo, mats.marbleTrim);
    p2.position.set(px, 0.27, frontFrameZ);
    const p3 = new THREE.Mesh(fgPlinth3Geo, mats.ashlarStone);
    p3.position.set(px, 0.44, frontFrameZ);
    fgGroup.add(p1, p2, p3);

    // 柱身正面与内侧三道古典垂直凹槽棱柱（Fluting）
    [-0.14, 0, 0.14].forEach((fx) => {
      const fl = new THREE.Mesh(fgFluteGeo, mats.marbleTrim);
      fl.position.set(px + fx, 2.98, frontFrameZ - 0.25);
      fgGroup.add(fl);
      const flFront = new THREE.Mesh(fgFluteGeo, mats.marbleTrim);
      flFront.position.set(px + fx, 2.98, frontFrameZ + 0.25);
      fgGroup.add(flFront);
    });

    // 起拱点多层齐平雕花柱头 + 淡金颈带（y = 5.45）
    const cBand = new THREE.Mesh(fgGoldCollarGeo, mats.goldTrim);
    cBand.position.set(px, 5.26, frontFrameZ);
    const cLow = new THREE.Mesh(fgCapLowGeo, mats.ashlarStone);
    cLow.position.set(px, 5.36, frontFrameZ);
    const cMid = new THREE.Mesh(fgCapMidGeo, mats.marbleTrim);
    cMid.position.set(px, 5.49, frontFrameZ);
    const cTop = new THREE.Mesh(fgCapTopGeo, mats.marbleTrim);
    cTop.position.set(px, 5.62, frontFrameZ);
    fgGroup.add(cBand, cLow, cMid, cTop);

    // 拱柱顶端雕刻石小尖塔冠与鎏金菱尖
    const cap = new THREE.Mesh(fgPierCapGeo, mats.marbleTrim);
    cap.position.set(px, 8.98, frontFrameZ);
    const pin = new THREE.Mesh(fgPinGeo, mats.ashlarDark);
    pin.rotation.y = Math.PI / 8;
    pin.position.set(px, 9.72, frontFrameZ);
    const tip = new THREE.Mesh(fgGoldTipGeo, mats.goldTrim);
    tip.position.set(px, 10.44, frontFrameZ);
    fgGroup.add(cap, pin, tip);
  });

  // 1b. 左右对称「拉丝古铜巨型机械壁龛齿轮井」（彻底撤离前景白拱与蓝旗，零穿模！）
  //     石拱背缘 z = 4.12；齿轮井平面 z = 3.42（齿厚 0.20 → 前缘 z = 3.52，Z向净空 = 0.60m >= 0.35m！）
  //     水平居中于 5.2m 侧拱洞内 x = ±10.54（主轮齿尖半径 1.70 → 左右净空 0.84m >= 0.35m！）
  const fgGears = [];
  const gearWellZ = 3.42;
  const fgGearAssemblySpecs = [
    {
      side: -1,
      nicheCenterX: -10.54,
      mainPos: [-10.54, 5.35, gearWellZ],
      mainR: 1.56,
      mainTeeth: 24,
      subAngle: -2.14, // 下外侧机械壁龛内，严密贴合壁龛且与内/外白柱净空 >= 0.38m
      subR: 0.78,
      subTeeth: 12,
      dir: 1,
    },
    {
      side: 1,
      nicheCenterX: 10.54,
      mainPos: [10.54, 5.35, gearWellZ],
      mainR: 1.56,
      mainTeeth: 24,
      subAngle: -(Math.PI - 2.14),
      subR: 0.78,
      subTeeth: 12,
      dir: -1,
    },
  ];

  for (let i = 0; i < fgGearAssemblySpecs.length; i++) {
    const gs = fgGearAssemblySpecs[i];

    // 专属深铜机械壁龛护环与横向/竖向连杆钢架（独立安装于齿轮后平面 z = 3.16，绝不触碰前方白拱！）
    const wellRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(gs.mainR + 0.30, 0.075, 10, 40)),
      mats.bronzeBearing
    );
    wellRing.position.set(gs.mainPos[0], gs.mainPos[1], gearWellZ - 0.18);
    fgGroup.add(wellRing);

    const mainGear = createFiligreeBrassGear(THREE, tracker, {
      outerR: gs.mainR,
      rimWidth: 0.24,
      hubR: 0.36,
      teeth: gs.mainTeeth,
      spokes: 6,
      thickness: 0.18,
      brassMat: mats.brassBright,
      goldMat: mats.brassAged,
      ironMat: mats.bronzeBearing,
    });
    mainGear.position.set(gs.mainPos[0], gs.mainPos[1], gs.mainPos[2]);
    fgGroup.add(mainGear);
    fgGears.push({ mesh: mainGear, dir: gs.dir, ratio: 1.0, phase: i * 0.25 });

    // 精确分度圆啮合副轮（中心距 = mainR + subR = 2.34，反向 2:1 啮合）
    const dist = gs.mainR + gs.subR;
    const subX = gs.mainPos[0] + Math.cos(gs.subAngle) * dist;
    const subY = gs.mainPos[1] + Math.sin(gs.subAngle) * dist;
    const subGear = createFiligreeBrassGear(THREE, tracker, {
      outerR: gs.subR,
      rimWidth: 0.16,
      hubR: 0.22,
      teeth: gs.subTeeth,
      spokes: 5,
      thickness: 0.15,
      brassMat: mats.brassAged,
      goldMat: mats.brassBright,
      ironMat: mats.bronzeBearing,
    });
    subGear.position.set(subX, subY, gearWellZ);
    const subPhase = gs.subAngle + Math.PI + (Math.PI / gs.subTeeth) - (gs.subAngle * gs.mainTeeth) / gs.subTeeth;
    subGear.rotation.z = subPhase;
    fgGroup.add(subGear);
    fgGears.push({ mesh: subGear, dir: -gs.dir, ratio: gs.mainTeeth / gs.subTeeth, phase: subPhase });

    // 深铜枕式轴承座（Pillow-Block Bearing Housing）与高强度机械连杆（向后锚固至壁龛后支架）
    const bearingHousing = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.32, 0.38, 0.34, 12)),
      mats.bronzeBearing
    );
    bearingHousing.rotation.x = Math.PI * 0.5;
    bearingHousing.position.set(gs.mainPos[0], gs.mainPos[1], gearWellZ - 0.22);

    const subBearing = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.22, 0.26, 0.30, 10)),
      mats.bronzeBearing
    );
    subBearing.rotation.x = Math.PI * 0.5;
    subBearing.position.set(subX, subY, gearWellZ - 0.20);

    // 连接主副轴承座的精密深铜传动连杆
    const rodLen = dist;
    const tieRod = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(rodLen, 0.14, 0.12)),
      mats.bronzeBearing
    );
    tieRod.position.set((gs.mainPos[0] + subX) * 0.5, (gs.mainPos[1] + subY) * 0.5, gearWellZ - 0.26);
    tieRod.rotation.z = gs.subAngle;

    // 水平深铜主横梁（仅连接至壁龛后侧柱脚，严格停留于 z = 3.12 绝不靠近前方白拱 z = 4.12！）
    const hBeam = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(4.65, 0.16, 0.14)),
      mats.bronzeBearing
    );
    hBeam.position.set(gs.nicheCenterX, gs.mainPos[1], gearWellZ - 0.28);

    // 竖向深铜立撑直落入露台地面石座（确保整个齿轮井机构 100% 实体落地！）
    const vPostL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 5.45, 0.16)), mats.bronzeBearing);
    vPostL.position.set(gs.nicheCenterX - 2.24, 2.72, gearWellZ - 0.28);
    const vPostR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 5.45, 0.16)), mats.bronzeBearing);
    vPostR.position.set(gs.nicheCenterX + 2.24, 2.72, gearWellZ - 0.28);

    fgGroup.add(bearingHousing, subBearing, tieRod, hBeam, vPostL, vPostR);
  }

  // （已彻底删除露台石板上所有无盆无土的蓝紫/绿灌木球，改由 props.js 置入雪瓷蓝金雕花花盆）
  const nearFoliage = [];

  // =========================================================================
  // 2. R3 中景钟塔建筑立面解积木化（斜角哥特窗框、飞扶壁、PBR 齿饰、风向标尖饰与石亭精修）
  // =========================================================================
  const archGroup = new THREE.Group();
  archGroup.name = 'clocktower_midground_architecture';
  group.add(archGroup);

  const animatedFinials = [];

  // 2a. 背面左右大扶壁（x=±9.4）与侧翼（x=±14.6）立面精修
  [-1, 1].forEach((side) => {
    const bx = side * 9.4;

    // 扶壁蓝钴彩窗：真斜角哥特尖拱窗框 + 四叶草窗肋（位于世界 z = -4.52）
    const lancetArch = H.createExtrudedGothicArch(tracker, {
      width: 1.34,
      height: 4.10,
      frameWidth: 0.18,
      depth: 0.22,
      springRatio: 0.62,
      color: 0xdbe6f4,
      accentColor: 0xe6c370,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    lancetArch.position.set(bx, 6.06, -4.52);
    archGroup.add(lancetArch);

    // 侧翼琥珀大彩窗：真斜角哥特大尖拱窗框与窗肋（世界 x = ±14.6, z = -5.78）
    const wingArch = H.createExtrudedGothicArch(tracker, {
      width: 2.48,
      height: 6.25,
      frameWidth: 0.22,
      depth: 0.24,
      springRatio: 0.64,
      color: 0xd7e3f2,
      accentColor: 0xe5be68,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    wingArch.position.set(side * 14.6, 3.45, -5.78);
    archGroup.add(wingArch);

    // 扶壁正面左右附壁半圆线脚柱 + 雕花石柱础与柱头（消除整块方块石墩感）
    [-2.05, 2.05].forEach((ox) => {
      const flute = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.22, 0.25, 11.8, 10)),
        mats.ashlarStone
      );
      flute.position.set(bx + ox, 5.95, -4.55);
      flute.castShadow = true;
      const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.42, 0.68)), mats.marbleTrim);
      plinth.position.set(bx + ox, 0.21, -4.55);
      const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12)), mats.marbleTrim);
      collar.position.set(bx + ox, 5.92, -4.55);
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.32, 0.72)), mats.marbleTrim);
      cap.position.set(bx + ox, 11.98, -4.55);
      archGroup.add(flute, plinth, collar, cap);
    });

    // 高位哥特飞扶壁（彻底删除冗余切彩窗的 flyLow，并取消外端尖顶 withFinial:false 杜绝与外翼尖塔互插！）：
    // 起脚抬升至实心外墩 wingOuterPier 高位（y = 9.85 > 侧翼彩窗顶 9.70 彻底零穿窗！x = ±17.35 深插外墩 52cm），
    // span = 6.05 使内端延至 x = ±11.30, y = 12.40 深插主扶壁墩 pier（x ∈ [±7.0, ±11.8]）达 50cm，彻底消灭 35cm 悬空！
    const flyHigh = createFlyingButtress(THREE, tracker, {
      span: 6.05,
      rise: 2.55,
      thickness: 0.42,
      side: -side,
      stoneMat: mats.ashlarDark,
      trimMat: mats.marbleTrim,
      withFinial: false,
    });
    flyHigh.position.set(side * 17.35, 9.85, -5.85);
    archGroup.add(flyHigh);

    // 扶壁主尖塔、外翼尖塔与后角石像鬼角柱顶部：精雕黄铜风向标尖饰
    const mainFinial = createSpireFinialVane(THREE, tracker, {
      scale: 0.95,
      brassMat: mats.brassBright,
      goldMat: mats.goldTrim,
      ironMat: mats.forgedIron,
    });
    mainFinial.group.position.set(bx, 17.6, -6.2);
    archGroup.add(mainFinial.group);
    animatedFinials.push({ pivot: mainFinial.vanePivot, phase: side * 1.1 });

    const cornerFinial = createSpireFinialVane(THREE, tracker, {
      scale: 0.76,
      brassMat: mats.brassAged,
      goldMat: mats.goldTrim,
      ironMat: mats.forgedIron,
    });
    cornerFinial.group.position.set(side * 16.9, 6.85, -4.8);
    archGroup.add(cornerFinial.group);
    animatedFinials.push({ pivot: cornerFinial.vanePivot, phase: side * 2.4 });
  });

  // 2b. 背面大钟塔檐口与彩窗窗台腰线哥特齿饰（收束于附壁柱内侧 bx ± 1.68，抬至 y=5.72 彻底避让下方双蓝旗！）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.18, 0.22));
    const dentilCoords = [];
    // 左右大扶壁彩窗下沿腰线齿饰 (y=5.72) 与顶檐齿饰 (y=11.95)，严格止于 ±2.05 附壁圆柱内侧零浮耳
    [-9.4, 9.4].forEach((bx) => {
      for (let ox = -1.68; ox <= 1.69; ox += 0.56) {
        dentilCoords.push([bx + ox, 5.72, -4.36]);
        dentilCoords.push([bx + ox, 11.95, -4.36]);
      }
    });
    // 中央顶部悬铃阁横梁底缘齿饰 (y=12.56)
    for (let cx = -9.6; cx <= 9.61; cx += 0.64) {
      dentilCoords.push([cx, 12.55, -4.48]);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.marbleTrim, dentilCoords.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilCoords.length; i++) {
      const [dx, dy, dz] = dentilCoords[i];
      dummy.position.set(dx, dy, dz);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    archGroup.add(dentilInst);
  }

  // 2c. 中央 14m 尖拱门外圈加镶真正尖拱轮廓鎏金棱条（精准贴合哥特尖拱并落于起拱柱头，绝不半圆错位！）
  const pointedArchL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.42, 5.95, -5.06),
    new THREE.Vector3(-7.26, 8.85, -5.06),
    new THREE.Vector3(-5.10, 11.42, -5.06),
    new THREE.Vector3(-2.40, 12.96, -5.06),
    new THREE.Vector3(0, 13.78, -5.06),
  ]);
  const pointedArchR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(7.42, 5.95, -5.06),
    new THREE.Vector3(7.26, 8.85, -5.06),
    new THREE.Vector3(5.10, 11.42, -5.06),
    new THREE.Vector3(2.40, 12.96, -5.06),
    new THREE.Vector3(0, 13.78, -5.06),
  ]);
  const archGoldTrimL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(pointedArchL, 24, 0.068, 8, false)), mats.goldTrim);
  const archGoldTrimR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(pointedArchR, 24, 0.068, 8, false)), mats.goldTrim);
  const archKeystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 1.05, 0.72)), mats.marbleTrim);
  archKeystone.position.set(0, 13.55, -5.18);
  const keystoneGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), mats.goldTrim);
  keystoneGem.scale.set(0.85, 1.4, 0.55);
  keystoneGem.position.set(0, 13.55, -4.78);
  archGroup.add(archGoldTrimL, archGoldTrimR, archKeystone, keystoneGem);

  // 2d. 前缘哥特低矮雪瓷石栏杆压顶雕纹线脚 & 分节墩柱高细分雪瓷雕花棱晶尖顶（z = 3.88, 顶高 0.62m 绝不切脚/挡罗盘）
  const frontRailZ = 3.88;
  const railCapMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.6, 0.046, 0.40)), mats.marbleRailCap);
  railCapMold.position.set(0, 0.635, frontRailZ);
  const railGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.6, 0.020, 0.384)), mats.brassAged);
  railGoldFillet.position.set(0, 0.602, frontRailZ);
  const railSkirtMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.7, 0.068, 0.46)), mats.ashlarStone);
  railSkirtMold.position.set(0, 0.034, frontRailZ);
  archGroup.add(railCapMold, railGoldFillet, railSkirtMold);

  // 高细分雪瓷雕花棱晶尖顶装饰件（对齐外扩分节墩柱 [-16.8, -12.0, -7.75, 7.75, 12.0, 16.8]，零切猫尾）
  const postCollarGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.075, 0.56));
  const postGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.018, 10, 24));
  const postPrismGeo = tracker.geo(new THREE.OctahedronGeometry(0.088, 0));
  [-16.8, -12.0, -7.75, 7.75, 12.0, 16.8].forEach((px) => {
    const pCollar = new THREE.Mesh(postCollarGeo, mats.marbleTrim);
    pCollar.position.set(px, 0.74, frontRailZ);
    const pRing = new THREE.Mesh(postGoldRingGeo, mats.goldTrim);
    pRing.rotation.x = Math.PI * 0.5;
    pRing.position.set(px, 0.80, frontRailZ);
    const pFin = new THREE.Mesh(postPrismGeo, mats.goldTrim);
    pFin.scale.set(0.82, 1.55, 0.82);
    pFin.position.set(px, 1.18, frontRailZ);
    archGroup.add(pCollar, pRing, pFin);
  });

  // 2e. 左侧螺旋铁梯石亭（-13.2, 0, -2.0）哥特尖拱檐楣与井口黄铜包边精修
  const pavGroup = new THREE.Group();
  pavGroup.position.set(-13.2, 0, -2.0);
  archGroup.add(pavGroup);

  const pavFrontArch = H.createExtrudedGothicArch(tracker, {
    width: 2.98,
    height: 3.55,
    frameWidth: 0.16,
    depth: 0.18,
    springRatio: 0.68,
    color: 0xe0eaf7,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: false,
    withShadow: false,
  });
  pavFrontArch.position.set(0, 0.05, 1.45);
  pavGroup.add(pavFrontArch);

  const pavRightArch = H.createExtrudedGothicArch(tracker, {
    width: 2.84,
    height: 3.55,
    frameWidth: 0.16,
    depth: 0.18,
    springRatio: 0.68,
    color: 0xe0eaf7,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: false,
    withShadow: false,
  });
  pavRightArch.rotation.y = Math.PI * 0.5;
  pavRightArch.position.set(1.65, 0.05, -0.10);
  pavGroup.add(pavRightArch);

  // 螺旋井口抛光黄铜安全镶边环（精准贴合 wellCurb r=1.56 顶面 y=0.285，零半埋嵌套！）+ 石亭四角雕花柱头
  const wellBrassRim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.56, 0.032, 8, 32, Math.PI * 1.45)),
    mats.brassBright
  );
  wellBrassRim.rotation.x = Math.PI * 0.5;
  wellBrassRim.rotation.z = Math.PI * 0.78;
  wellBrassRim.position.y = 0.285;
  pavGroup.add(wellBrassRim);

  [[-1.65, -1.65], [1.65, -1.65], [-1.65, 1.45], [1.65, 1.45]].forEach(([cx, cz]) => {
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.18, 0.46)), mats.marbleTrim);
    cap.position.set(cx, 3.52, cz);
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.05, 0.42)), mats.goldTrim);
    goldBand.position.set(cx, 3.38, cz);
    pavGroup.add(cap, goldBand);
  });

  // =========================================================================
  // 3. R6 迎风猎猎阿斯拉 GPT 纹章织锦长垂旗（H.createHeraldicBannerMesh，左右大扶壁搭载 grand & combat，
  //    外角尖塔搭载 ice & water，顶杆齐平 y=5.55 严格低于齿饰 y=5.63，离钟盘/栏杆安全净空 >= 1.2m！）
  // =========================================================================
  const bannerGroup = new THREE.Group();
  bannerGroup.name = 'clocktower_wind_banners';
  group.add(bannerGroup);

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  const banners = [];
  const bannerSpecs = [
    // 背面左右大扶壁中段主旗（左 banner_asra_grand 2:3 零拉伸，右 banner_asra_combat 1:2 零拉伸，背板紧贴扶壁正面 z = -4.60）
    { x:  -9.4, y: 4.40, z: -4.22, rotY:  0,    w: 1.44, h: 2.24, key: 'banner_asra_grand',  hem: 'straight',    fringe: true, phase: 0.4, windScale: 1.12 },
    { x:   9.4, y: 4.28, z: -4.22, rotY:  0,    w: 1.24, h: 2.48, key: 'banner_asra_combat', hem: 'pointed',     fringe: true, phase: 1.8, windScale: 1.12 },
    // 左右后角石像鬼锥塔迎风燕尾长旗（按锥轴 ±16.9, -4.8 极坐标内收贴壁，旗底 y = 4.15 避开檐口 4.01，窄双托臂 ±0.14 锚入锥身零浮出！）
    { x: -16.9 + Math.sin( 0.18) * 0.78, y: 4.95, z: -4.8 + Math.cos( 0.18) * 0.78, rotY:  0.18, w: 0.80, h: 1.60, key: 'banner_asra_ice',   hem: 'swallowtail', fringe: true, phase: 2.7, windScale: 1.42, isTurret: true },
    { x:  16.9 + Math.sin(-0.18) * 0.78, y: 4.95, z: -4.8 + Math.cos(-0.18) * 0.78, rotY: -0.18, w: 0.80, h: 1.60, key: 'banner_asra_water', hem: 'swallowtail', fringe: true, phase: 4.1, windScale: 1.42, isTurret: true },
  ];

  // 内侧主旗纤细古铜外挂肩托（精准夹持于横杆旗幅外肩 ax = ±(w/2 + 0.075)，臂端止于横杆背面 z = -0.025，背板紧贴石壁 z = -0.38 且低于齿饰，彻底根除挂环与旗顶重叠！）
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.044, 0.34));
  const bracketCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, 0.048, 12));
  bracketCollarGeo.rotateZ(Math.PI * 0.5);
  const bracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.24, 0.04));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.28, 8));
  const turretArmGeo = tracker.geo(new THREE.BoxGeometry(0.048, 0.048, 0.56));
  const turretPlateGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.32, 0.05));
  const turretBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.48, 6));
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const mount = new THREE.Group();
    mount.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) mount.rotation.y = bs.rotY;

    const ban = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
        textureKey: bs.key,
        width: bs.w,
        height: bs.h,
        hemStyle: bs.hem,
        pleats: 4,
        foldDepth: 0.072,
        withRod: true,
        withFringe: bs.fringe,
        withBrackets: false,
        goldColor: 0xdcb864,
        anchor: 'center',
      })
      : H.createDrapedFabricBanner(tracker, {
        style: 'banner',
        width: bs.w,
        height: bs.h,
        primaryColor: '#1658eb',
        accentColor: '#e8c776',
        emblem: 'crystal',
        pleats: 4,
        foldDepth: 0.085,
        swallowtail: true,
        tieBack: false,
        fringe: true,
        withRod: true,
        anchor: 'center',
      });
    mount.add(ban);

    // 古铜双柱托臂 + 墙锚背板沿旗面法线精准锚接至雪瓷扶壁/锥塔壁面，零穿模、零重叠旗顶与挂环
    const rodLocalY = bs.h * 0.5 + 0.032;
    if (bs.isTurret) {
      [-0.14, 0.14].forEach((ax) => {
        const arm = new THREE.Mesh(turretArmGeo, mats.bronzeBearing);
        arm.position.set(ax, rodLocalY, -0.305);
        const plate = new THREE.Mesh(turretPlateGeo, mats.bronzeBearing);
        plate.position.set(ax, rodLocalY - 0.10, -0.53);
        const brace = new THREE.Mesh(turretBraceGeo, mats.bronzeBearing);
        brace.position.set(ax, rodLocalY - 0.20, -0.27);
        brace.rotation.x = 0.86;
        mount.add(arm, plate, brace);
      });
    } else {
      const shoulderX = bs.w * 0.5 + 0.075;
      [-shoulderX, shoulderX].forEach((ax) => {
        const arm = new THREE.Mesh(bracketArmGeo, mats.bronzeBearing);
        arm.position.set(ax, rodLocalY, -0.195);
        const collar = new THREE.Mesh(bracketCollarGeo, mats.bronzeBearing);
        collar.position.set(ax, rodLocalY, 0);
        const plate = new THREE.Mesh(bracketPlateGeo, mats.bronzeBearing);
        plate.position.set(ax, rodLocalY - 0.06, -0.365);
        const brace = new THREE.Mesh(bracketBraceGeo, mats.bronzeBearing);
        brace.position.set(ax, rodLocalY - 0.085, -0.23);
        brace.rotation.x = 1.08;
        mount.add(arm, collar, plate, brace);
      });
    }

    bannerGroup.add(mount);
    banners.push({ handle: ban, phase: bs.phase, windScale: bs.windScale });
  }

  // =========================================================================
  // 4. R4 观风台雨天水镜（晴天 weather === 'clear' 严格隐藏关闭！仅雨天自动浮现）
  // =========================================================================
  const puddles = [];
  const puddleSpecs = [
    { x: -5.45, z: 2.28, rx: 1.38, rz: 0.78, color: 0x9bc4ee, op: 0.72, seed: 19 },
    { x: -8.55, z: 0.72, rx: 1.24, rz: 0.74, color: 0x95bee8, op: 0.68, seed: 37 },
    { x:  5.95, z: 0.95, rx: 1.40, rz: 0.80, color: 0x9dc6f0, op: 0.72, seed: 53 },
    { x: 11.35, z: 1.92, rx: 1.42, rz: 0.78, color: 0x93bce6, op: 0.68, seed: 71 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const pud = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.op,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.013,
    });
    pud.position.set(ps.x, 0, ps.z);
    pud.visible = false; // 默认晴天严格关闭油渍/水镜！
    group.add(pud);
    puddles.push({ handle: pud, phase: i * 1.15 });
  }

  // =========================================================================
  // 5. R4 全员柔和冷灰蓝接触阴影扎根（color: 0x243452）
  //    柱脚 / 栏杆墩 / 石亭 / 风向标 / 日志台 / 全景方位盘 / 灯座 / 长椅 / 雕花石卧榻与蜷卧橘猫！
  // =========================================================================

  // 5a. 背面大扶壁石墩、阶梯扶壁、窗台石槛底沿与角柱基座阴影
  [-9.4, 9.4].forEach((bx) => {
    addContactShadow(bx, -4.65, 5.4, 2.35, 0.40, { shape: 'rect', y: 0.009 });
  });
  addContactShadow(0.0, -4.92, 14.4, 1.35, 0.36, { shape: 'rect', y: 0.009 });
  [-12.2, 12.2].forEach((sx) => {
    addContactShadow(sx, -4.72, 1.85, 2.15, 0.38, { shape: 'rect', y: 0.009 });
  });
  [-16.9, 16.9].forEach((cx) => {
    addContactShadow(cx, -4.55, 2.15, 2.15, 0.40, { shape: 'rect', y: 0.009 });
    addContactShadow(cx, -0.75, 0.88, 8.6, 0.28, { shape: 'rect', y: 0.008 });
  });

  // 5b. 前缘低矮石栏杆（z = 3.88）6 根分节墩柱 + 栏杆底边连续柔和软影带
  [-16.8, -12.0, -7.75, 7.75, 12.0, 16.8].forEach((px) => {
    addContactShadow(px, frontRailZ, 0.96, 0.94, 0.38, { shape: 'rect', y: 0.009 });
  });
  [-14.4, -9.88, -3.88, 3.88, 9.88, 14.4].forEach((segX) => {
    addContactShadow(segX, frontRailZ, 5.2, 0.68, 0.26, { shape: 'rect', y: 0.008 });
  });

  // 5c. 前景 4 座外扩哥特石拱柱脚柔和接触阴影（±7.72, ±13.36, ±18.41）
  [-18.41, -13.79, -13.36, -7.72, 7.72, 13.36, 13.79, 18.41].forEach((px) => {
    addContactShadow(px, frontFrameZ, 1.24, 1.05, 0.38, { shape: 'rect', y: 0.009 });
  });

  // 5d. 左侧螺旋铁梯石亭 4 柱脚 + 井沿外圈软影
  [[-14.85, -3.65], [-11.55, -3.65], [-14.85, -0.55], [-11.55, -0.55]].forEach(([px, pz]) => {
    addContactShadow(px, pz, 0.88, 0.88, 0.38, { shape: 'rect', y: 0.009 });
  });
  addContactShadow(-13.2, -2.0, 3.65, 3.65, 0.28, { shape: 'oval', y: 0.008 });

  // 5e. 守钟日志石台、风向标、独立黄铜斜置观景方位盘、东侧路灯、石灯笼、长椅
  addContactShadow(-10.2, -2.35, 1.42, 1.18, 0.38, { shape: 'rect', y: 0.009, rotY: 0.22 });
  addContactShadow(-6.75, -2.15, 1.56, 1.56, 0.40, { shape: 'oval', y: 0.009 });
  addContactShadow(4.0, 2.55, 1.08, 1.08, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(14.2, -3.35, 1.22, 1.22, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-15.6, 2.75, 1.15, 1.15, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(15.5, 2.75, 1.15, 1.15, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(13.6, -0.35, 2.48, 1.24, 0.38, { shape: 'rect', y: 0.009, rotY: -0.38 });

  // 5f. 右侧落地雕花石卧榻（catCorner: 8.95, 0, -1.75）与蜷卧晒太阳橘猫全套柔和冷灰蓝/暖棕接触阴影！
  addContactShadow(8.95, -1.62, 3.72, 2.48, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(9.05, -2.68, 3.62, 0.92, 0.40, { shape: 'rect', y: 0.009 });
  //     红金织锦软垫底缘微影（seat top y = 0.46）
  addContactShadow(8.98, -1.85, 1.92, 1.24, 0.28, { shape: 'rect', y: 0.464, color: 0x241612 });
  //     蜷卧橘猫本尊身下柔和接触阴影（同步比例 0.58，软垫顶面 y = 0.580，阴影贴于 y = 0.584）
  addContactShadow(8.98, -1.84, 0.54, 0.42, 0.38, { shape: 'oval', y: 0.584, rotY: 0.28, color: 0x2a1410 });
  //     青瓷猫碗（缩放 0.65）、小鱼干木盒（新位 8.49,-0.83）、雪瓷蓝金猫薄荷盆（精准同步 10.07,-1.43 消除 67cm 错位！）接地软影
  addContactShadow(7.92, -0.84, 0.34, 0.34, 0.34, { shape: 'oval', y: 0.205, color: 0x22304a });
  addContactShadow(8.49, -0.83, 0.44, 0.34, 0.34, { shape: 'rect', y: 0.205, rotY: 0.14, color: 0x22304a });
  addContactShadow(10.07, -1.43, 0.44, 0.44, 0.34, { shape: 'oval', y: 0.464, color: 0x22304a });

  // =========================================================================
  // 帧更新：零每帧 GC 分配
  // =========================================================================
  let gearAngle = 0;
  let frameTick = 0;
  const bannerEnv = { windStrength: 0.65 };

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.08);
    const t = Number.isFinite(elapsed) ? elapsed : 0;
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.35;
    const rain = typeof e.rainIntensity === 'number' ? e.rainIntensity : 0;
    const weatherKey = String(e.weather || 'clear').toLowerCase();
    const showPuddles = weatherKey !== 'clear' && rain > 0.05;

    // 1. 机械壁龛古铜巨齿轮组缓慢精密啮合运转
    gearAngle += 0.14 * safeDt;
    for (let i = 0; i < fgGears.length; i++) {
      const gr = fgGears[i];
      gr.mesh.rotation.z = gr.phase - gr.dir * gearAngle * gr.ratio;
    }

    // 2. 尖顶黄铜风向标随高空阵风摇摆指向
    for (let i = 0; i < animatedFinials.length; i++) {
      const fn = animatedFinials[i];
      fn.pivot.rotation.y = 0.4 + Math.sin(t * (0.95 + wind * 1.6) + fn.phase) * (0.28 + wind * 0.42);
    }

    // 3. 迎风皇家蓝鎏金垂旗（高空百米强风响应，软渲染时隔帧降载但首帧全更）
    bannerEnv.windStrength = 0.55 + wind * 1.55;
    const bLen = banners.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < bLen; i += stride) {
      const b = banners[i];
      bannerEnv.windStrength = (0.52 + wind * 1.45) * b.windScale;
      b.handle.update(t + b.phase, bannerEnv);
    }

    // 4. 雨天水镜联动（晴天严格彻底隐藏，绝不出现油渍湿反光与绿圈！）
    for (let i = 0; i < puddles.length; i++) {
      const pud = puddles[i].handle;
      pud.visible = showPuddles;
      if (showPuddles) {
        pud.update(t + puddles[i].phase, e);
      }
    }

    // 5. 保留花簇扩展钩子
    for (let i = 0; i < nearFoliage.length; i++) {
      nearFoliage[i].update(t, e);
    }

    frameTick++;
  }

  function dispose() {
    fgGears.length = 0;
    animatedFinials.length = 0;
    banners.length = 0;
    puddles.length = 0;
    nearFoliage.length = 0;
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
 * js/world3d/layers/clocktower/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 钟塔顶层观风台 — 英雄级细致物品景、烟火微细节与微交互层（Props Layer · R5/R6/R7/R8）
 *
 * 规范铁律：
 *   - 严禁任何 import 语句，纯 LF 行尾；仅导出 enhanceProps(THREE, ctx, built)
 *   - 无 DOM 环境下 Canvas 纹理安全返回 null，确保 Node 运行态冒烟零报错
 *   - 严格控制新增 PointLight 总计 <= 2（且 isSoftware 时自动关闭为 0）
 *   - 严格冬日雪瓷配色（雪瓷白 / 皇家蓝 / 冰青 / 淡紫风铃草 / 香槟金 / 霜绿），杜绝突兀亮粉
 *   - 可逆替换右侧橘猫陶盆上的低模 DodecahedronGeometry 猫薄荷球为精细植物叶簇，dispose() 100% 复原
 *   - 新增 2 处原著轻小说感 [E] 微交互严格落于 walkBounds 内，与所有既有出口/交互/出生点间距 >= 2.75m
 */

const ASTROLABE_NOTES = [
  '轻轻拨动黄铜黄道环，刻度尺咔哒停在正北偏西——顺着铜镜望去，云海尽头那七座落着晚霞的雪峰，再往北翻过山口，便是维斯特利亚家的领地。',
  '冰晶天球心随齿轮微颤泛起淡蓝清辉。站在百米高空俯瞰整座阿斯拉的尖顶与灯火，课业与王都那些纷扰似乎都被高空风吹得很远了。',
  '把折光铜镜微微调低半格，恰好能看清下方星穹图书馆的青瓦飞檐与中庭小径——平时走惯了的校园，从云端望下去倒像一方精致的微缩庭院。',
  '黄昏的高空风带着北境雪峰的清冽气息。转动一圈子午环听完铜齿轻响，便顺手收拢袖口，转身去右阶替晒暖的橘猫挡一会儿风。',
];

const BELLFLOWER_LETTER_NOTES = [
  '掀开压在纸角的青灰小石子，淡蓝信笺上字迹清隽：“五点半的风最柔，若赶在钟声敲响前带一壶薄荷热茶上来，右阶那只橘猫会赏脸蹭你的靴尖。”',
  '石台边的雪瓷瓶里插着几枝刚采的高山风铃草，花瓣在风里微微晃动。旁边的手札夹页里夹了半片干枯枫叶，像是哪位前辈留给后来人的偷闲指南。',
  '端起雪瓷银边茶杯啜了一口尚带余温的薄荷白花茶，热气被风吹散成薄薄一缕。能这样什么也不必操心地吹着晚风、偶尔逗逗猫，正是我最想要的生活。',
  '翻过信笺背面，右下角画了一只圆滚滚的橘猫剪影，旁边批着行小字：“别把鱼干全藏在风衣口袋里，它会顺着香味一路跟到螺旋铁梯口。”',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化黄铜浑天仪黄道刻度环带贴图（无 DOM 自动返回 null） */
function createZodiacBandTex(THREE, tracker) {
  const w = 512;
  const h = 96;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#c7973e');
  bg.addColorStop(0.5, '#f1cf77');
  bg.addColorStop(1.0, '#a67628');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 上下深古铜细线
  g.strokeStyle = '#3b240c';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 10); g.lineTo(w, 10);
  g.moveTo(0, h - 10); g.lineTo(w, h - 10);
  g.stroke();

  // 72 等分黄道度刻度
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const major = i % 6 === 0;
    g.strokeStyle = major ? '#2a1807' : 'rgba(59, 36, 12, 0.72)';
    g.lineWidth = major ? 2.4 : 1.2;
    const len = major ? 18 : 10;
    g.beginPath();
    g.moveTo(x, 10); g.lineTo(x, 10 + len);
    g.moveTo(x, h - 10); g.lineTo(x, h - 10 - len);
    g.stroke();
  }

  // 十二宫纯几何星象菱标与圆点刻符（零罗马数字与字母）
  g.fillStyle = '#241406';
  g.strokeStyle = '#3b240c';
  g.lineWidth = 1.6;
  for (let i = 0; i < 12; i++) {
    const cx = ((i + 0.5) / 12) * w;
    const cy = h * 0.5;
    if (i % 3 === 0) {
      // 四正宫：精雕四角星芒
      g.beginPath();
      g.moveTo(cx, cy - 11);
      g.lineTo(cx + 3.5, cy - 3.5);
      g.lineTo(cx + 11, cy);
      g.lineTo(cx + 3.5, cy + 3.5);
      g.lineTo(cx, cy + 11);
      g.lineTo(cx - 3.5, cy + 3.5);
      g.lineTo(cx - 11, cy);
      g.lineTo(cx - 3.5, cy - 3.5);
      g.closePath();
      g.fill();
    } else if (i % 2 === 0) {
      // 偶宫：实心菱形 + 双小星点
      g.beginPath();
      g.moveTo(cx, cy - 8);
      g.lineTo(cx + 7, cy);
      g.lineTo(cx, cy + 8);
      g.lineTo(cx - 7, cy);
      g.closePath();
      g.fill();
    } else {
      // 奇宫：空心双环星印
      g.beginPath();
      g.arc(cx, cy, 7, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(cx, cy, 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 程序化风铃草信笺羊皮纸贴图（淡蓝花饰 + 原神/枫丹风花体书信 + 绯红蜡印，无 DOM 安全返回 null） */
function createBellflowerLetterTex(THREE, tracker, H) {
  const w = 256;
  const h = 320;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  // 暖象牙信纸底色
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0.0, '#fbf5e8');
  bg.addColorStop(0.55, '#f3e7cf');
  bg.addColorStop(1.0, '#e8d7b8');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 淡皇家蓝细框线
  g.strokeStyle = 'rgba(22, 88, 235, 0.36)';
  g.lineWidth = 2.4;
  g.strokeRect(14, 14, w - 28, h - 28);
  g.lineWidth = 1;
  g.strokeRect(20, 20, w - 40, h - 40);

  // 左上角淡蓝风铃草水彩剪影
  g.strokeStyle = '#3b6b59';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(42, 84);
  g.quadraticCurveTo(46, 52, 68, 36);
  g.stroke();
  g.fillStyle = 'rgba(125, 165, 245, 0.78)';
  [[56, 46], [68, 42], [48, 62]].forEach(([fx, fy]) => {
    g.beginPath();
    g.arc(fx, fy, 7, 0, Math.PI * 2);
    g.fill();
  });

  // 隽秀枫丹风手写异世界花体书信（零汉字/英文字母）
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(g, 34, 94, w - 68, h - 134, {
      size: 11,
      lineHeight: 19,
      lines: 7,
      color: 'rgba(42, 54, 82, 0.76)',
      titleColor: '#1e3a8a',
      accentColor: '#c59e50',
      seed: 1205,
      withHeader: true,
      withDivider: true,
    });
  } else {
    g.strokeStyle = 'rgba(42, 54, 82, 0.64)';
    g.lineWidth = 1.6;
    for (let row = 0; row < 9; row++) {
      const y = 104 + row * 18;
      const endX = row === 8 ? 148 : 218 - ((row * 17) % 28);
      g.beginPath();
      g.moveTo(36, y);
      for (let x = 44; x <= endX; x += 14) {
        g.lineTo(x, y + Math.sin(x * 0.19 + row) * 2.1);
      }
      g.stroke();
    }
  }

  // 右下绯红蜡印印记
  g.fillStyle = '#9f1d28';
  g.beginPath();
  g.arc(198, 266, 17, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#e5c16b';
  g.lineWidth = 1.8;
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 可逆隐藏 clocktower.js 中右侧橘猫陶土花盆上粗糙低模的 DodecahedronGeometry 猫薄荷绿球，
 * 原位以精工植物叶簇替换，同时 100% 保留花盆、石阶、毛毯与橘猫！
 */
function hideLowPolyCatmintBall(built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  built.group.traverse((obj) => {
    if (
      obj &&
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'DodecahedronGeometry'
    ) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

/* ============================================================================
 * 细致物品景与原著微交互主入口：enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'clocktower_props_layer';

  const hiddenBaseNodes = hideLowPolyCatmintBall(built);
  const updaters = [];
  const instMeshes = [];

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const darkWoodTex = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;

  // -------------------------------------------------------------------------
  // 精密机械浑天仪专属几何构建器（零 import、零悬空、全数 tracker 管理）
  // -------------------------------------------------------------------------

  /** 精密渐开线梯形齿廓倒角正齿轮（ExtrudeGeometry + 弧形轮辐镂空 + 车削轴毂，平置于 XZ 平面） */
  function createPrecisionSpurGear({
    pitchR = 0.18,
    teeth = 24,
    moduleVal = 0.015,
    thickness = 0.036,
    boreR = 0.024,
    spokes = 6,
    gearMat,
    hubMat,
    accentMat,
  }) {
    const g = new THREE.Group();
    const tipR = pitchR + moduleVal * 0.80;
    const rootR = pitchR - moduleVal * 1.00;
    const step = (Math.PI * 2) / teeth;

    const shape = new THREE.Shape();
    for (let i = 0; i < teeth; i++) {
      const aC = i * step;
      const a0 = aC - step * 0.36;
      const a1 = aC - step * 0.16;
      const a2 = aC + step * 0.16;
      const a3 = aC + step * 0.36;
      const x0 = Math.cos(a0) * rootR;
      const y0 = Math.sin(a0) * rootR;
      if (i === 0) shape.moveTo(x0, y0);
      else shape.lineTo(x0, y0);
      shape.lineTo(Math.cos(a1) * tipR, Math.sin(a1) * tipR);
      shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
      shape.lineTo(Math.cos(a3) * rootR, Math.sin(a3) * rootR);
    }
    shape.closePath();

    // 中心轴孔（顺时针绕向）
    const boreHole = new THREE.Path();
    boreHole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(boreHole);

    // 弧形扇窗减重镂空（Web Cutouts，顺时针绕向避免三角化退化）
    const holeOuter = rootR - Math.max(0.016, rootR * 0.135);
    const holeInner = boreR + Math.max(0.016, rootR * 0.145);
    if (spokes >= 3 && holeOuter > holeInner + 0.016) {
      const spokeStep = (Math.PI * 2) / spokes;
      const halfSpoke = Math.max(0.15, spokeStep * 0.18);
      const arcSteps = 8;
      for (let s = 0; s < spokes; s++) {
        const sa0 = s * spokeStep + halfSpoke;
        const sa1 = (s + 1) * spokeStep - halfSpoke;
        if (sa1 <= sa0 + 0.08) continue;
        const hole = new THREE.Path();
        for (let k = arcSteps; k >= 0; k--) {
          const a = sa0 + ((sa1 - sa0) * k) / arcSteps;
          const hx = Math.cos(a) * holeOuter;
          const hy = Math.sin(a) * holeOuter;
          if (k === arcSteps) hole.moveTo(hx, hy);
          else hole.lineTo(hx, hy);
        }
        for (let k = 0; k <= arcSteps; k++) {
          const a = sa0 + ((sa1 - sa0) * k) / arcSteps;
          hole.lineTo(Math.cos(a) * holeInner, Math.sin(a) * holeInner);
        }
        hole.closePath();
        shape.holes.push(hole);
      }
    }

    const gearGeo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.0032,
      bevelSegments: 2,
      curveSegments: 10,
    }));
    gearGeo.translate(0, 0, -thickness * 0.5);
    gearGeo.rotateX(-Math.PI * 0.5);

    const gearMesh = new THREE.Mesh(gearGeo, gearMat);
    gearMesh.castShadow = true;
    gearMesh.receiveShadow = true;
    g.add(gearMesh);

    // 车削轮毂台肩与精雕轮缘细倒角环
    const hubCyl = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(holeInner * 0.90, holeInner * 0.98, thickness + 0.014, 20)),
      hubMat
    );
    const rimRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry((rootR + holeOuter) * 0.5, 0.0034, 6, 36)),
      accentMat
    );
    rimRing.rotation.x = Math.PI * 0.5;
    rimRing.position.y = thickness * 0.5 + 0.0035;
    g.add(hubCyl, rimRing);
    return g;
  }

  /** 精密倒角刻度缺口万向环（ExtrudeGeometry 倒角环体 + 径向分度凸耳阵列 + 实心金属耳轴销，平置于 XZ 平面） */
  function createNotchedGimbalRing({
    innerR,
    outerR,
    depth,
    ringMat,
    lugMat,
    trimMat,
    pinMat,
    lugCount = 36,
    majorEvery = 3,
    lugMinorLen = 0.013,
    lugMajorLen = 0.021,
    pinAxis = null,
    pinSpanOuter = 0.030,
    withHexCaps = true,
  }) {
    const g = new THREE.Group();
    const sh = new THREE.Shape();
    sh.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hl = new THREE.Path();
    hl.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    sh.holes.push(hl);

    const ringGeo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.0042,
      bevelSize: 0.0036,
      bevelSegments: 2,
      curveSegments: 48,
    }));
    ringGeo.translate(0, 0, -depth * 0.5);
    ringGeo.rotateX(-Math.PI * 0.5);
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.castShadow = true;
    ringMesh.receiveShadow = true;
    g.add(ringMesh);

    // 上下精雕棱线饰箍（增强金属斜切倒角反光层次）
    const trimGeo = tracker.geo(new THREE.TorusGeometry((innerR + outerR) * 0.5, 0.0028, 6, 48));
    const trimTop = new THREE.Mesh(trimGeo, trimMat);
    trimTop.rotation.x = Math.PI * 0.5;
    trimTop.position.y = depth * 0.5 + 0.0028;
    const trimBot = new THREE.Mesh(trimGeo, trimMat);
    trimBot.rotation.x = Math.PI * 0.5;
    trimBot.position.y = -(depth * 0.5 + 0.0028);
    g.add(trimTop, trimBot);

    // 径向分度刻度凸耳（避开耳轴销位置，1 次 InstancedMesh 合批）
    const pinAngles = pinAxis === 'x' ? [0, Math.PI] : pinAxis === 'z' ? [Math.PI * 0.5, Math.PI * 1.5] : [];
    const lugEntries = [];
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      let nearPin = false;
      for (let p = 0; p < pinAngles.length; p++) {
        let diff = Math.abs(a - pinAngles[p]) % (Math.PI * 2);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.13) { nearPin = true; break; }
      }
      if (nearPin) continue;
      const isMajor = (i % majorEvery === 0);
      lugEntries.push({ a, isMajor });
    }
    if (lugEntries.length > 0) {
      const lugGeo = tracker.geo(new THREE.BoxGeometry(1.0, depth * 0.72, 0.0115));
      const lugInst = new THREE.InstancedMesh(lugGeo, lugMat, lugEntries.length);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < lugEntries.length; i++) {
        const le = lugEntries[i];
        const len = le.isMajor ? lugMajorLen : lugMinorLen;
        const r = outerR + len * 0.40;
        dummy.position.set(Math.cos(le.a) * r, 0, Math.sin(le.a) * r);
        dummy.rotation.set(0, -le.a, 0);
        dummy.scale.set(len, le.isMajor ? 1.08 : 0.84, le.isMajor ? 1.18 : 0.86);
        dummy.updateMatrix();
        lugInst.setMatrixAt(i, dummy.matrix);
      }
      lugInst.instanceMatrix.needsUpdate = true;
      instMeshes.push(lugInst);
      g.add(lugInst);
    }

    // 实心对置精密耳轴销 + 车削轴承套 + 六角防松螺帽（真正物理衔接相邻万向环，零浮空环！）
    if (pinAxis === 'x' || pinAxis === 'z') {
      const pinTotalLen = (outerR - innerR) * 0.55 + pinSpanOuter;
      const pinGeo = tracker.geo(new THREE.CylinderGeometry(0.0085, 0.0085, pinTotalLen, 10));
      const collarGeo = tracker.geo(new THREE.CylinderGeometry(0.0155, 0.0175, 0.015, 12));
      const hexCapGeo = withHexCaps ? tracker.geo(new THREE.CylinderGeometry(0.0115, 0.0115, 0.010, 6)) : null;
      const pinCenterR = outerR + (pinSpanOuter - (outerR - innerR) * 0.55) * 0.5;
      [-1, 1].forEach((side) => {
        const pin = new THREE.Mesh(pinGeo, pinMat);
        const col = new THREE.Mesh(collarGeo, trimMat);
        if (pinAxis === 'x') {
          pin.rotation.z = Math.PI * 0.5;
          pin.position.set(side * pinCenterR, 0, 0);
          col.rotation.z = Math.PI * 0.5;
          col.position.set(side * (outerR + 0.006), 0, 0);
        } else {
          pin.rotation.x = Math.PI * 0.5;
          pin.position.set(0, 0, side * pinCenterR);
          col.rotation.x = Math.PI * 0.5;
          col.position.set(0, 0, side * (outerR + 0.006));
        }
        g.add(pin, col);
        if (hexCapGeo) {
          const cap = new THREE.Mesh(hexCapGeo, pinMat);
          if (pinAxis === 'x') {
            cap.rotation.z = Math.PI * 0.5;
            cap.position.set(side * (outerR + pinSpanOuter + 0.002), 0, 0);
          } else {
            cap.rotation.x = Math.PI * 0.5;
            cap.position.set(0, 0, side * (outerR + pinSpanOuter + 0.002));
          }
          g.add(cap);
        }
      });
    }

    return g;
  }

  /** 深色金属三维测地线球笼（真实 120 根三维圆柱金属棱杆 + 42 枚顶点铆珠，规避 WebGL 1px 线宽限制） */
  function createGeodesicWireframeCage(radius, strutRadius, strutMat, nodeMat, bushingMat) {
    const g = new THREE.Group();
    const tmpGeo = new THREE.IcosahedronGeometry(radius, 1);
    const posAttr = tmpGeo.attributes.position;
    const vertMap = new Map();
    const verts = [];
    const getVertIdx = (x, y, z) => {
      const k = `${Math.round(x * 10000)},${Math.round(y * 10000)},${Math.round(z * 10000)}`;
      let idx = vertMap.get(k);
      if (idx === undefined) {
        idx = verts.length;
        vertMap.set(k, idx);
        verts.push(new THREE.Vector3(x, y, z));
      }
      return idx;
    };

    const edgeSet = new Set();
    const edges = [];
    const addEdge = (a, b) => {
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const k = `${lo}_${hi}`;
      if (!edgeSet.has(k)) {
        edgeSet.add(k);
        edges.push([lo, hi]);
      }
    };

    const indexAttr = tmpGeo.index;
    if (indexAttr) {
      for (let i = 0; i < indexAttr.count; i += 3) {
        const i0 = indexAttr.getX(i);
        const i1 = indexAttr.getX(i + 1);
        const i2 = indexAttr.getX(i + 2);
        const a = getVertIdx(posAttr.getX(i0), posAttr.getY(i0), posAttr.getZ(i0));
        const b = getVertIdx(posAttr.getX(i1), posAttr.getY(i1), posAttr.getZ(i1));
        const c = getVertIdx(posAttr.getX(i2), posAttr.getY(i2), posAttr.getZ(i2));
        addEdge(a, b); addEdge(b, c); addEdge(c, a);
      }
    } else {
      for (let i = 0; i < posAttr.count; i += 3) {
        const a = getVertIdx(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
        const b = getVertIdx(posAttr.getX(i + 1), posAttr.getY(i + 1), posAttr.getZ(i + 1));
        const c = getVertIdx(posAttr.getX(i + 2), posAttr.getY(i + 2), posAttr.getZ(i + 2));
        addEdge(a, b); addEdge(b, c); addEdge(c, a);
      }
    }
    tmpGeo.dispose();

    const strutGeo = tracker.geo(new THREE.CylinderGeometry(strutRadius, strutRadius, 1.0, 6));
    const strutInst = new THREE.InstancedMesh(strutGeo, strutMat, edges.length);
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    const mat4 = new THREE.Matrix4();

    for (let i = 0; i < edges.length; i++) {
      const va = verts[edges[i][0]];
      const vb = verts[edges[i][1]];
      dir.subVectors(vb, va);
      const len = dir.length();
      if (len < 1e-5) continue;
      dir.multiplyScalar(1 / len);
      mid.addVectors(va, vb).multiplyScalar(0.5);
      quat.setFromUnitVectors(up, dir);
      scl.set(1, len, 1);
      mat4.compose(mid, quat, scl);
      strutInst.setMatrixAt(i, mat4);
    }
    strutInst.instanceMatrix.needsUpdate = true;
    instMeshes.push(strutInst);
    g.add(strutInst);

    const nodeGeo = tracker.geo(new THREE.OctahedronGeometry(strutRadius * 1.85, 0));
    const nodeInst = new THREE.InstancedMesh(nodeGeo, nodeMat, verts.length);
    const unitScale = new THREE.Vector3(1, 1, 1);
    const idQuat = new THREE.Quaternion();
    for (let i = 0; i < verts.length; i++) {
      mat4.compose(verts[i], idQuat, unitScale);
      nodeInst.setMatrixAt(i, mat4);
    }
    nodeInst.instanceMatrix.needsUpdate = true;
    instMeshes.push(nodeInst);
    g.add(nodeInst);

    // 上下极轴黄铜轴套（实体固联于中心黄铜立轴）
    const bushGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.022, 0.024, 12));
    [-1, 1].forEach((side) => {
      const bush = new THREE.Mesh(bushGeo, bushingMat);
      bush.position.y = side * radius;
      if (side < 0) bush.rotation.x = Math.PI;
      g.add(bush);
    });

    return g;
  }

  // =========================================================================
  // 共享精工材质库（雪瓷石材 × 抛光黄铜 × 深胡桃木 × 冰晶玻璃 × 风铃草紫蓝）
  // =========================================================================
  const mats = {
    snowStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2ebf6,
      bumpMap: ashlarBump,
      bumpScale: 0.024,
      roughness: 0.56,
      metalness: 0.06,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf2f7fe,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: marbleRough,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    })),
    brassBright: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8b86e,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.18,
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 1.28,
    })),
    brassAged: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb08b4a,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.16,
      roughness: 0.32,
      metalness: 0.82,
      envMapIntensity: 1.24,
    })),
    bronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6c5030,
      emissive: new THREE.Color(0x4a3414),
      emissiveIntensity: 0.14,
      roughness: 0.38,
      metalness: 0.82,
      envMapIntensity: 1.20,
    })),
    royalBlueGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1658eb,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 0.90,
      clearcoatRoughness: 0.10,
    })),
    pottingSoil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b2c22,
      roughness: 0.96,
      metalness: 0.0,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4d278,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.20,
      roughness: 0.22,
      metalness: 0.90,
      envMapIntensity: 1.32,
    })),
    iron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x222b3d,
      emissive: new THREE.Color(0x162238),
      emissiveIntensity: 0.14,
      roughness: 0.36,
      metalness: 0.84,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2e1e,
      map: darkWoodTex || null,
      roughness: 0.48,
      metalness: 0.08,
    })),
    // 精密机械浑天仪专属钟表级 PBR 金属材质库（防背光变黑：拉丝古铜 0x5c4218 0.16–0.24 × 烤蓝钢 0x162238 0.14–0.20 × 金阳星核 0.50–0.62）
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc4a154,
      bumpMap: ironBump,
      bumpScale: 0.008,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.20,
      roughness: 0.27,
      metalness: 0.86,
      envMapIntensity: 1.30,
    })),
    antiqueBrassBright: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfc074,
      bumpMap: ironBump,
      bumpScale: 0.006,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.24,
      roughness: 0.21,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    bluedSteel: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x335386,
      bumpMap: ironBump,
      bumpScale: 0.008,
      emissive: new THREE.Color(0x1f3d72),
      emissiveIntensity: 0.30,
      roughness: 0.27,
      metalness: 0.82,
      envMapIntensity: 1.85,
      clearcoat: 0.52,
      clearcoatRoughness: 0.22,
    })),
    bluedSteelDeep: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x2b446e,
      emissive: new THREE.Color(0x1b3464),
      emissiveIntensity: 0.26,
      roughness: 0.30,
      metalness: 0.84,
      envMapIntensity: 1.72,
      clearcoat: 0.44,
      clearcoatRoughness: 0.26,
    })),
    turnedBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7a5c36,
      bumpMap: ironBump,
      bumpScale: 0.010,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.16,
      roughness: 0.33,
      metalness: 0.84,
      envMapIntensity: 1.24,
    })),
    sunGoldCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffe494,
      emissive: new THREE.Color(0xffbe42),
      emissiveIntensity: 0.56,
      roughness: 0.22,
      metalness: 0.32,
    })),
    orbitalHairline: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedd48a,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.22,
      roughness: 0.20,
      metalness: 0.90,
      envMapIntensity: 1.32,
    })),
    lensGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.24,
      roughness: 0.06,
      metalness: 0.15,
      clearcoat: 1.0,
    })),
    porcelainBottle: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })),
    bellflowerPetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9ab7f8,
      emissive: new THREE.Color(0x3b63d6),
      emissiveIntensity: 0.10,
      roughness: 0.52,
      side: THREE.DoubleSide,
    })),
    bellflowerDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7b98ec,
      roughness: 0.54,
      side: THREE.DoubleSide,
    })),
    frostStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b7468,
      roughness: 0.72,
    })),
    waxSeal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9f1d28,
      roughness: 0.36,
      metalness: 0.08,
    })),
    pebble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7a889e,
      roughness: 0.68,
      metalness: 0.06,
    })),
    warmLampGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff6dc,
      emissive: new THREE.Color(0xffc96b),
      emissiveIntensity: 1.65,
      roughness: 0.14,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.92,
    })),
  };

  // =========================================================================
  // 0. 精准替换右侧橘猫雪瓷蓝金花盆上的低模十二面体猫薄荷球为精工霜绿叶簇
  // =========================================================================
  const catmintCluster = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'ivy',
    width: 0.42,
    height: 0.34,
    depth: 0.42,
    layers: 6,
    color: 0xcbe8d6,
    swayAmp: 0.042,
    withShadow: false,
    seed: 808,
  });
  catmintCluster.position.set(10.07, 0.70, -1.43);
  group.add(catmintCluster);
  updaters.push((dt, elapsed, env) => {
    catmintCluster.update(elapsed, env);
  });

  // =========================================================================
  // 1. R5 英雄级招牌物 A：阿斯拉精密机械浑天仪（对标标杆级机械天体仪）+ 独立错开望远镜
  //    浑天仪 (-2.55, 0, 1.40)，望远镜独立外移至 (-4.85, 0, 1.48) 朝向窗外远景雪峰！
  // =========================================================================
  const observatoryGroup = new THREE.Group();
  observatoryGroup.name = 'clocktower_hero_armillary_observatory';
  group.add(observatoryGroup);

  // 1A. 精密机械黄铜 × 烤蓝钢浑天仪本体（八角雪瓷大理石柱基 + 齐平车削法兰底座 + 3 枚精确咬合倒角齿轮 +
  //     弧形烤蓝钢托臂 + 5 层交替拉丝古铜/烤蓝钢刻度缺口万向环 + 测地线金属球笼暖金太阳核 + 细丝轨道黄铜行星）
  const armillaryRoot = new THREE.Group();
  armillaryRoot.position.set(-2.55, 0, 1.40);
  observatoryGroup.add(armillaryRoot);

  // 柔和冷灰蓝落地接触阴影
  armillaryRoot.add(H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 1.56,
    opacity: 0.38,
    y: 0.009,
    color: 0x243452,
  }));

  // 雕花大理石八角柱基（3 阶八角柱础 + 竖棱八角柱身 + 宽檐八角石冠顶面 y = 0.910）
  const octBase1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.50, 0.11, 8)), mats.snowStone);
  octBase1.position.y = 0.055;
  octBase1.rotation.y = Math.PI / 8;
  octBase1.castShadow = true;
  octBase1.receiveShadow = true;

  const octBase2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.43, 0.10, 8)), mats.snowMarble);
  octBase2.position.y = 0.16;
  octBase2.rotation.y = Math.PI / 8;

  const octShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.52, 8)), mats.snowMarble);
  octShaft.position.y = 0.47;
  octShaft.rotation.y = Math.PI / 8;
  octShaft.castShadow = true;
  octShaft.receiveShadow = true;

  const octCap1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.41, 0.25, 0.11, 8)), mats.snowStone);
  octCap1.position.y = 0.785;
  octCap1.rotation.y = Math.PI / 8;

  const octCap2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.45, 0.42, 0.07, 8)), mats.snowMarble);
  octCap2.position.y = 0.875;
  octCap2.rotation.y = Math.PI / 8;
  octCap2.castShadow = true;
  octCap2.receiveShadow = true;
  armillaryRoot.add(octBase1, octBase2, octShaft, octCap1, octCap2);

  // 八角柱身 8 条精致垂直雕棱与上下古铜八角线脚箍
  const octRibGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.50, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rib = new THREE.Mesh(octRibGeo, mats.snowStone);
    rib.position.set(Math.cos(a) * 0.255, 0.47, Math.sin(a) * 0.255);
    armillaryRoot.add(rib);
  }

  const collarLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.022, 8, 8)), mats.antiqueBrass);
  collarLow.rotation.x = Math.PI * 0.5;
  collarLow.rotation.z = Math.PI / 8;
  collarLow.position.y = 0.21;
  const collarMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.016, 8, 8)), mats.antiqueBrassBright);
  collarMid.rotation.x = Math.PI * 0.5;
  collarMid.rotation.z = Math.PI / 8;
  collarMid.position.y = 0.725;
  const collarTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.43, 0.020, 8, 8)), mats.antiqueBrass);
  collarTop.rotation.x = Math.PI * 0.5;
  collarTop.rotation.z = Math.PI / 8;
  collarTop.position.y = 0.902;
  armillaryRoot.add(collarLow, collarMid, collarTop);

  // -------------------------------------------------------------------------
  // 1A-i. 实心车削烤蓝钢/青铜法兰底座与黄铜齿轮甲板（严丝合缝坐落于大理石冠顶 y=0.910，零悬空爪！）
  // -------------------------------------------------------------------------
  const steelFlangeProfile = [
    new THREE.Vector2(0.002, 0.906),
    new THREE.Vector2(0.415, 0.906),
    new THREE.Vector2(0.415, 0.930),
    new THREE.Vector2(0.396, 0.956),
    new THREE.Vector2(0.372, 0.962),
    new THREE.Vector2(0.002, 0.962),
  ];
  const steelBaseFlange = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(steelFlangeProfile, 40)), mats.bluedSteel);
  steelBaseFlange.castShadow = true;
  steelBaseFlange.receiveShadow = true;

  const brassDeckProfile = [
    new THREE.Vector2(0.002, 0.958),
    new THREE.Vector2(0.368, 0.958),
    new THREE.Vector2(0.368, 0.992),
    new THREE.Vector2(0.354, 1.005),
    new THREE.Vector2(0.002, 1.005),
  ];
  const brassGearDeck = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(brassDeckProfile, 40)), mats.antiqueBrass);
  brassGearDeck.castShadow = true;
  brassGearDeck.receiveShadow = true;

  // 甲板外侧车削刻度铭环（复用无字几何黄道刻度贴图）与顶面精密刻线沟槽环
  const zodiacTex = createZodiacBandTex(THREE, tracker);
  const zodiacCollarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: zodiacTex ? 0xe8d094 : 0xc4a154,
    map: zodiacTex,
    emissive: new THREE.Color(0x5c4218),
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.86,
    envMapIntensity: 1.26,
  }));
  const deckZodiacCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.370, 0.370, 0.032, 40, 1, true)),
    zodiacCollarMat
  );
  deckZodiacCollar.position.y = 0.976;

  const deckGrooveRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.335, 0.0045, 8, 44)),
    mats.bluedSteelDeep
  );
  deckGrooveRing.rotation.x = Math.PI * 0.5;
  deckGrooveRing.position.y = 1.005;

  // 中心实心车削青铜/烤蓝钢阶梯轴承座（由甲板 y=1.002 连续向上承托主齿轮与中央黄铜主轴！）
  const centerBossProfile = [
    new THREE.Vector2(0.002, 1.000),
    new THREE.Vector2(0.132, 1.000),
    new THREE.Vector2(0.124, 1.012),
    new THREE.Vector2(0.068, 1.016),
    new THREE.Vector2(0.056, 1.058),
    new THREE.Vector2(0.044, 1.066),
    new THREE.Vector2(0.044, 1.115),
    new THREE.Vector2(0.034, 1.124),
    new THREE.Vector2(0.002, 1.124),
  ];
  const centerMountingBoss = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(centerBossProfile, 32)), mats.turnedBronze);
  centerMountingBoss.castShadow = true;

  // 主轴下段烤蓝钢精车轴套（精准还原标杆中心烤蓝钢柱套！）
  const spindleSleeve = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.030, 0.036, 0.135, 20)),
    mats.bluedSteel
  );
  spindleSleeve.position.y = 1.186;
  const spindleSleeveCap = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.031, 0.0055, 8, 20)),
    mats.antiqueBrassBright
  );
  spindleSleeveCap.rotation.x = Math.PI * 0.5;
  spindleSleeveCap.position.y = 1.252;
  armillaryRoot.add(steelBaseFlange, brassGearDeck, deckZodiacCollar, deckGrooveRing, centerMountingBoss, spindleSleeve, spindleSleeveCap);

  // -------------------------------------------------------------------------
  // 1A-ii. 3 枚数学精确啮合的倒角正齿轮组（ExtrudeGeometry 倒角 + 扇窗镂空，模数 m=0.015）
  // -------------------------------------------------------------------------
  const GEAR_Y = 1.036;
  const GEAR_MOD = 0.015;

  // 主驱动轮：24 齿，分度圆 R1 = 0.180，居于中心轴承座之上
  const gearMain = createPrecisionSpurGear({
    pitchR: 0.180,
    teeth: 24,
    moduleVal: GEAR_MOD,
    thickness: 0.034,
    boreR: 0.045,
    spokes: 6,
    gearMat: mats.antiqueBrassBright,
    hubMat: mats.turnedBronze,
    accentMat: mats.antiqueBrass,
  });
  gearMain.position.set(0, GEAR_Y, 0);
  armillaryRoot.add(gearMain);

  // 前左副齿轮：14 齿，分度圆 R2 = 0.105，精确中心距 d12 = 0.285，角度 theta2 = 2.28 rad
  const theta2 = 2.28;
  const d12 = 0.180 + 0.105;
  const g2X = Math.cos(theta2) * d12;
  const g2Z = Math.sin(theta2) * d12;
  const gearFrontL = createPrecisionSpurGear({
    pitchR: 0.105,
    teeth: 14,
    moduleVal: GEAR_MOD,
    thickness: 0.032,
    boreR: 0.020,
    spokes: 5,
    gearMat: mats.antiqueBrass,
    hubMat: mats.bluedSteel,
    accentMat: mats.antiqueBrassBright,
  });
  gearFrontL.position.set(g2X, GEAR_Y, g2Z);
  const gearFrontLPhase = (Math.PI - 24 * theta2) / 14 - (theta2 + Math.PI);
  gearFrontL.rotation.y = gearFrontLPhase;

  const g2Post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.030, 0.072, 16)), mats.bluedSteel);
  g2Post.position.set(g2X, 1.036, g2Z);
  const g2Cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 6)), mats.antiqueBrassBright);
  g2Cap.position.set(g2X, 1.076, g2Z);
  armillaryRoot.add(gearFrontL, g2Post, g2Cap);

  // 前右副齿轮：16 齿，分度圆 R3 = 0.120，精确中心距 d13 = 0.300，角度 theta3 = 0.32 rad
  const theta3 = 0.32;
  const d13 = 0.180 + 0.120;
  const g3X = Math.cos(theta3) * d13;
  const g3Z = Math.sin(theta3) * d13;
  const gearFrontR = createPrecisionSpurGear({
    pitchR: 0.120,
    teeth: 16,
    moduleVal: GEAR_MOD,
    thickness: 0.032,
    boreR: 0.022,
    spokes: 5,
    gearMat: mats.antiqueBrass,
    hubMat: mats.bluedSteel,
    accentMat: mats.antiqueBrassBright,
  });
  gearFrontR.position.set(g3X, GEAR_Y, g3Z);
  const gearFrontRPhase = (Math.PI - 24 * theta3) / 16 - (theta3 + Math.PI);
  gearFrontR.rotation.y = gearFrontRPhase;

  const g3Post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.032, 0.072, 16)), mats.bluedSteel);
  g3Post.position.set(g3X, 1.036, g3Z);
  const g3Cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 6)), mats.antiqueBrassBright);
  g3Cap.position.set(g3X, 1.076, g3Z);
  armillaryRoot.add(gearFrontR, g3Post, g3Cap);

  // -------------------------------------------------------------------------
  // 1A-iii. 18 枚精密六角螺栓 + 铜垫圈（外圈法兰 8 枚 + 中心轴座 6 枚 + 弧形托臂底座 4 枚，2 次合批）
  // -------------------------------------------------------------------------
  const boltCoords = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    boltCoords.push([Math.cos(a) * 0.382, 0.958, Math.sin(a) * 0.382]);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    boltCoords.push([Math.cos(a) * 0.112, 1.013, Math.sin(a) * 0.112]);
  }
  [-1, 1].forEach((side) => {
    boltCoords.push([-0.030, 1.030, side * 0.295]);
    boltCoords.push([ 0.030, 1.030, side * 0.295]);
  });
  const hexBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.014, 6));
  const washerGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.020, 0.004, 12));
  const hexBoltInst = new THREE.InstancedMesh(hexBoltGeo, mats.antiqueBrassBright, boltCoords.length);
  const washerInst = new THREE.InstancedMesh(washerGeo, mats.bluedSteelDeep, boltCoords.length);
  const bDummy = new THREE.Object3D();
  for (let i = 0; i < boltCoords.length; i++) {
    const [bx, by, bz] = boltCoords[i];
    bDummy.position.set(bx, by + 0.008, bz);
    bDummy.rotation.set(0, i * 0.4, 0);
    bDummy.updateMatrix();
    hexBoltInst.setMatrixAt(i, bDummy.matrix);
    bDummy.position.set(bx, by + 0.002, bz);
    bDummy.updateMatrix();
    washerInst.setMatrixAt(i, bDummy.matrix);
  }
  hexBoltInst.instanceMatrix.needsUpdate = true;
  washerInst.instanceMatrix.needsUpdate = true;
  instMeshes.push(hexBoltInst, washerInst);
  armillaryRoot.add(hexBoltInst, washerInst);

  // -------------------------------------------------------------------------
  // 1A-iv. 弧形烤蓝钢托臂（Curved Blued-Steel Cradle Arms）+ 中心黄铜极轴立柱
  //        前后双臂精准落座于齿轮甲板螺栓基靴 (0, 1.002, ±0.295)，与 3 枚齿轮净空 >= 5.7cm！
  // -------------------------------------------------------------------------
  const SPHERE_Y = 1.66;
  const cradleShoeGeo = tracker.geo(new THREE.BoxGeometry(0.094, 0.028, 0.068));
  const trunnionBlockGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.028, 0.044, 14));
  trunnionBlockGeo.rotateX(Math.PI * 0.5);
  const trunnionHexGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.016, 6));
  trunnionHexGeo.rotateX(Math.PI * 0.5);
  const cradleCollarGeo = tracker.geo(new THREE.TorusGeometry(0.023, 0.0055, 8, 16));

  [-1, 1].forEach((side) => {
    const shoe = new THREE.Mesh(cradleShoeGeo, mats.bluedSteel);
    shoe.position.set(0, 1.016, side * 0.295);
    shoe.castShadow = true;

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.018, side * 0.295),
      new THREE.Vector3(0, 1.062, side * 0.402),
      new THREE.Vector3(0, 1.215, side * 0.542),
      new THREE.Vector3(0, 1.448, side * 0.594),
      new THREE.Vector3(0, SPHERE_Y, side * 0.580),
    ]);
    const armMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(armCurve, 28, 0.020, 12, false)),
      mats.bluedSteel
    );
    armMesh.castShadow = true;

    // 托臂弯肘黄铜加强环 + 顶端青铜耳轴夹座与六角锁帽（精准咬合外环 z = ±0.556）
    const midCollar = new THREE.Mesh(cradleCollarGeo, mats.antiqueBrassBright);
    midCollar.position.set(0, 1.215, side * 0.542);
    midCollar.rotation.x = side * 0.65;

    const trunnion = new THREE.Mesh(trunnionBlockGeo, mats.turnedBronze);
    trunnion.position.set(0, SPHERE_Y, side * 0.568);
    const trunnionCap = new THREE.Mesh(trunnionHexGeo, mats.antiqueBrassBright);
    trunnionCap.position.set(0, SPHERE_Y, side * 0.596);
    armillaryRoot.add(shoe, armMesh, midCollar, trunnion, trunnionCap);
  });

  // 中央垂直拉丝黄铜极轴立柱（由中心轴承座 y=1.10 直贯太阳测地线球笼至天顶铜尖 y=2.26）
  const centralSpindle = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.011, 0.013, 1.15, 14)),
    mats.antiqueBrassBright
  );
  centralSpindle.position.y = 1.675;
  const zenithCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.022, 0.016, 0.032, 14)),
    mats.bluedSteel
  );
  zenithCollar.position.y = 2.23;
  const zenithFinial = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.024, 0.095, 8)),
    mats.antiqueBrassBright
  );
  zenithFinial.position.y = 2.29;
  armillaryRoot.add(centralSpindle, zenithCollar, zenithFinial);

  // -------------------------------------------------------------------------
  // 1A-v. 5 层交替拉丝古铜 (#B8964E) × 深烤蓝钢 (#232D3F) 刻度缺口万向环（全实心耳轴销衔接）
  // -------------------------------------------------------------------------
  const sphereCenter = new THREE.Group();
  sphereCenter.position.set(0, SPHERE_Y, 0);
  armillaryRoot.add(sphereCenter);

  // Ring 0：外固定水平方位刻度环（拉丝古铜 #B8964E，受前后弧形烤蓝钢托臂耳轴承托）
  const outerRing0 = createNotchedGimbalRing({
    innerR: 0.518,
    outerR: 0.556,
    depth: 0.042,
    ringMat: mats.antiqueBrass,
    lugMat: mats.antiqueBrassBright,
    trimMat: mats.turnedBronze,
    pinMat: mats.bluedSteel,
    lugCount: 36,
    majorEvery: 3,
    lugMinorLen: 0.014,
    lugMajorLen: 0.023,
    pinAxis: 'z',
    pinSpanOuter: 0.016,
    withHexCaps: false,
  });
  sphereCenter.add(outerRing0);

  // Ring 1：外摆动万向环（深烤蓝钢 #232D3F，经 ±X 实心黄铜耳轴销铰接于 Ring 0）
  const gimbal1Pivot = new THREE.Group();
  gimbal1Pivot.rotation.x = 0.56;
  sphereCenter.add(gimbal1Pivot);
  const gimbalRing1 = createNotchedGimbalRing({
    innerR: 0.454,
    outerR: 0.490,
    depth: 0.036,
    ringMat: mats.bluedSteel,
    lugMat: mats.bluedSteel,
    trimMat: mats.antiqueBrassBright,
    pinMat: mats.antiqueBrassBright,
    lugCount: 36,
    majorEvery: 3,
    lugMinorLen: 0.012,
    lugMajorLen: 0.020,
    pinAxis: 'x',
    pinSpanOuter: 0.030,
    withHexCaps: true,
  });
  gimbal1Pivot.add(gimbalRing1);

  // Ring 2：中层黄道万向环（拉丝古铜 #B8964E，经 ±Z 烤蓝钢耳轴销铰接于 Ring 1）
  const gimbal2Pivot = new THREE.Group();
  gimbal2Pivot.rotation.z = -0.44;
  gimbal1Pivot.add(gimbal2Pivot);
  const gimbalRing2 = createNotchedGimbalRing({
    innerR: 0.390,
    outerR: 0.426,
    depth: 0.034,
    ringMat: mats.antiqueBrass,
    lugMat: mats.antiqueBrassBright,
    trimMat: mats.bluedSteelDeep,
    pinMat: mats.bluedSteel,
    lugCount: 32,
    majorEvery: 4,
    lugMinorLen: 0.011,
    lugMajorLen: 0.018,
    pinAxis: 'z',
    pinSpanOuter: 0.030,
    withHexCaps: true,
  });
  gimbal2Pivot.add(gimbalRing2);

  // Ring 3：内摆动万向环（深烤蓝钢 #232D3F，经 ±X 黄铜耳轴销铰接于 Ring 2）
  const gimbal3Pivot = new THREE.Group();
  gimbal3Pivot.rotation.x = -0.50;
  gimbal2Pivot.add(gimbal3Pivot);
  const gimbalRing3 = createNotchedGimbalRing({
    innerR: 0.326,
    outerR: 0.360,
    depth: 0.030,
    ringMat: mats.bluedSteel,
    lugMat: mats.bluedSteel,
    trimMat: mats.antiqueBrassBright,
    pinMat: mats.antiqueBrassBright,
    lugCount: 24,
    majorEvery: 3,
    lugMinorLen: 0.010,
    lugMajorLen: 0.016,
    pinAxis: 'x',
    pinSpanOuter: 0.032,
    withHexCaps: true,
  });
  gimbal3Pivot.add(gimbalRing3);

  // Ring 4：最内纤巧游标环（拉丝古铜 #B8964E，经 ±Z 烤蓝钢耳轴销铰接于 Ring 3）
  const gimbal4Pivot = new THREE.Group();
  gimbal4Pivot.rotation.z = 0.42;
  gimbal3Pivot.add(gimbal4Pivot);
  const gimbalRing4 = createNotchedGimbalRing({
    innerR: 0.278,
    outerR: 0.302,
    depth: 0.022,
    ringMat: mats.antiqueBrassBright,
    lugMat: mats.antiqueBrass,
    trimMat: mats.bluedSteelDeep,
    pinMat: mats.bluedSteel,
    lugCount: 24,
    majorEvery: 4,
    lugMinorLen: 0.008,
    lugMajorLen: 0.012,
    pinAxis: 'z',
    pinSpanOuter: 0.026,
    withHexCaps: false,
  });
  gimbal4Pivot.add(gimbalRing4);

  // -------------------------------------------------------------------------
  // 1A-vi. 3 条纤细发丝轨道环 + 车削黄铜行星组（位于球笼 r=0.132 与最内环 r=0.278 之间，零碰触！）
  // -------------------------------------------------------------------------
  const orbitCarrier = new THREE.Group();
  sphereCenter.add(orbitCarrier);

  // 轨道 1（内轨 r=0.168，亮黄铜小行星）
  const orbitPlane1 = new THREE.Group();
  orbitPlane1.rotation.set(0.28, 0.2, 0.14);
  orbitCarrier.add(orbitPlane1);
  const rail1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.168, 0.0030, 8, 56)), mats.orbitalHairline);
  rail1.rotation.x = Math.PI * 0.5;
  orbitPlane1.add(rail1);
  const planetOrbit1 = new THREE.Group();
  orbitPlane1.add(planetOrbit1);
  const planet1 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 16, 12)), mats.antiqueBrassBright);
  planet1.position.set(0.168, 0, 0);
  const planet1Collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018, 0.0022, 6, 18)), mats.bluedSteel);
  planet1Collar.rotation.x = Math.PI * 0.5;
  planet1Collar.position.set(0.168, 0, 0);
  planetOrbit1.add(planet1, planet1Collar);

  // 轨道 2（中轨 r=0.204，古铜主行星 + 微型伴星卫星环）
  const orbitPlane2 = new THREE.Group();
  orbitPlane2.rotation.set(-0.36, 0.9, 0.22);
  orbitCarrier.add(orbitPlane2);
  const rail2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.204, 0.0032, 8, 56)), mats.orbitalHairline);
  rail2.rotation.x = Math.PI * 0.5;
  orbitPlane2.add(rail2);
  const planetOrbit2 = new THREE.Group();
  orbitPlane2.add(planetOrbit2);
  const planet2Anchor = new THREE.Group();
  planet2Anchor.position.set(0.204, 0, 0);
  planetOrbit2.add(planet2Anchor);
  const planet2 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 18, 14)), mats.antiqueBrass);
  const planetMoonRail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.0018, 6, 24)), mats.orbitalHairline);
  planetMoonRail.rotation.x = Math.PI * 0.5 + 0.35;
  const planetMoonPivot = new THREE.Group();
  planetMoonPivot.rotation.x = 0.35;
  const planetMoon = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.007, 10, 8)), mats.antiqueBrassBright);
  planetMoon.position.set(0.034, 0, 0);
  planetMoonPivot.add(planetMoon);
  planet2Anchor.add(planet2, planetMoonRail, planetMoonPivot);

  // 轨道 3（外轨 r=0.242，车削古青铜环状行星 + 倾斜黄铜行星环）
  const orbitPlane3 = new THREE.Group();
  orbitPlane3.rotation.set(0.20, -0.5, -0.32);
  orbitCarrier.add(orbitPlane3);
  const rail3 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.242, 0.0032, 8, 60)), mats.orbitalHairline);
  rail3.rotation.x = Math.PI * 0.5;
  orbitPlane3.add(rail3);
  const planetOrbit3 = new THREE.Group();
  orbitPlane3.add(planetOrbit3);
  const planet3Anchor = new THREE.Group();
  planet3Anchor.position.set(0.242, 0, 0);
  planetOrbit3.add(planet3Anchor);
  const planet3 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 18, 14)), mats.turnedBronze);
  const planet3Ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.0042, 6, 28)), mats.antiqueBrassBright);
  planet3Ring.rotation.x = Math.PI * 0.5 + 0.42;
  planet3Ring.scale.set(1.0, 1.0, 0.35);
  planet3Anchor.add(planet3, planet3Ring);

  // -------------------------------------------------------------------------
  // 1A-vii. 温润发光暖金太阳核 + 深烤蓝钢三维测地线球笼（120 棱杆 + 42 顶点铆珠）+ 共鸣光晕
  // -------------------------------------------------------------------------
  const sunCoreOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.106, 24, 18)), mats.sunGoldCore);
  sphereCenter.add(sunCoreOrb);

  const geodesicCageGroup = createGeodesicWireframeCage(
    0.132,
    0.0032,
    mats.bluedSteel,
    mats.bluedSteel,
    mats.antiqueBrassBright
  );
  sphereCenter.add(geodesicCageGroup);

  const astrolabeHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd67a,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astrolabeHalo = new THREE.Sprite(astrolabeHaloMat);
  astrolabeHalo.scale.set(0.58, 0.58, 1);
  sphereCenter.add(astrolabeHalo);

  // 贴身柔和斜掠射补光（仅非软渲染态启用，精准勾勒暖古铜齿轮齿与冷钴蓝钢拱架/子午环/测地笼双金属高光）
  if (!isSoftware) {
    const orreryGrazingLight = new THREE.PointLight(0xffe8c2, 1.18, 3.8, 1.9);
    orreryGrazingLight.position.set(0.46, 1.72, 0.86);
    armillaryRoot.add(orreryGrazingLight);
  }

  // 1B. 独立错开摆放的精雕黄铜折射望远镜三脚架（(-4.85, 0, 1.48)，与浑天仪拉距 2.30m，物镜昂首望向窗外远景七峰！）
  const telescopeRoot = new THREE.Group();
  telescopeRoot.position.set(-4.85, 0, 1.48);
  telescopeRoot.rotation.y = Math.PI - 0.30; // +Z 物镜朝向 -Z 窗外阿斯拉远景雪峰与银河！
  observatoryGroup.add(telescopeRoot);

  telescopeRoot.add(H.createContactShadowDecal(tracker, {
    w: 1.18,
    d: 1.18,
    opacity: 0.36,
    y: 0.009,
    color: 0x243452,
  }));

  // 3 根包铜箍胡桃木三脚架腿 + 铜脚尖垫座 + 三向水平拉杆 + 中层黄铜拉环联撑 + 实体黄铜经纬 U 形叉架（消除镜筒悬空！）
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.019, 1.40, 10));
  const legCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.030, 0.030, 0.08, 10));
  const legPadGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.038, 0.024, 10));
  const spreaderGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.22, 6));
  spreaderGeo.rotateZ(Math.PI * 0.5);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const legG = new THREE.Group();
    legG.position.set(0, 1.28, 0);
    legG.rotation.y = a;
    const leg = new THREE.Mesh(legGeo, mats.walnut);
    leg.position.set(0.22, -0.65, 0);
    leg.rotation.z = 0.30;
    leg.castShadow = true;
    const footCap = new THREE.Mesh(legCollarGeo, mats.brassAged);
    footCap.position.set(0.41, -1.24, 0);
    footCap.rotation.z = 0.30;
    const footPad = new THREE.Mesh(legPadGeo, mats.bronze);
    footPad.position.set(0.425, -1.268, 0);
    const midCollar = new THREE.Mesh(legCollarGeo, mats.gold);
    midCollar.position.set(0.21, -0.62, 0);
    midCollar.rotation.z = 0.30;
    const spreader = new THREE.Mesh(spreaderGeo, mats.brassAged);
    spreader.position.set(0.11, -0.62, 0);
    legG.add(leg, footCap, footPad, midCollar, spreader);
    telescopeRoot.add(legG);
    const padSh = H.createContactShadowDecal(tracker, {
      w: 0.18,
      d: 0.18,
      opacity: 0.44,
      y: 0.0095,
      shape: 'oval',
      color: 0x1e2c46,
    });
    padSh.position.set(Math.cos(a) * 0.425, 0.0095, -Math.sin(a) * 0.425);
    telescopeRoot.add(padSh);
  }
  const tripodHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.125, 0.13, 18)), mats.bronze);
  tripodHub.position.y = 1.28;
  const tripodCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.015, 8, 20)), mats.gold);
  tripodCollar.rotation.x = Math.PI * 0.5;
  tripodCollar.position.y = 1.34;
  const tripodCenterPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.052, 0.14, 14)), mats.brassAged);
  tripodCenterPost.position.y = 1.37;
  // 实体黄铜 U 形叉架（严密连结中心云台柱与镜筒耳轴 y=1.48，彻底消灭望远镜悬空感！）
  const yokeBaseBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.036, 0.064)), mats.bronze);
  yokeBaseBar.position.y = 1.40;
  const yokeCheekGeo = tracker.geo(new THREE.BoxGeometry(0.032, 0.16, 0.060));
  const yokeKnobGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 10));
  yokeKnobGeo.rotateZ(Math.PI * 0.5);
  [-0.098, 0.098].forEach((yx) => {
    const ch = new THREE.Mesh(yokeCheekGeo, mats.brassAged);
    ch.position.set(yx, 1.47, 0);
    const kn = new THREE.Mesh(yokeKnobGeo, mats.gold);
    kn.position.set(yx + Math.sign(yx) * 0.036, 1.50, 0);
    telescopeRoot.add(ch, kn);
  });
  const tripodBraceHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 0.045, 12)), mats.gold);
  tripodBraceHub.position.y = 0.66;
  const tripodBraceRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.014, 8, 24)), mats.brassAged);
  tripodBraceRing.rotation.x = Math.PI * 0.5;
  tripodBraceRing.position.y = 0.66;
  const altArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.014, 8, 20, Math.PI)), mats.gold);
  altArc.rotation.y = Math.PI * 0.5;
  altArc.rotation.z = Math.PI;
  altArc.position.y = 1.50;
  telescopeRoot.add(tripodHub, tripodCollar, tripodCenterPost, yokeBaseBar, tripodBraceHub, tripodBraceRing, altArc);

  // LatheGeometry 多段阶梯收口黄铜主镜筒 + 双抱箍寻星镜 + 镀膜物镜（负 X 仰角让 +Z 物镜昂首望向雪峰！）
  const scopePivot = new THREE.Group();
  scopePivot.position.set(0, 1.50, 0);
  scopePivot.rotation.x = -0.30;
  telescopeRoot.add(scopePivot);

  const tubeProfile = [
    new THREE.Vector2(0.024, -0.58),
    new THREE.Vector2(0.038, -0.56),
    new THREE.Vector2(0.038, -0.45),
    new THREE.Vector2(0.052, -0.42),
    new THREE.Vector2(0.062, -0.08),
    new THREE.Vector2(0.076, 0.40),
    new THREE.Vector2(0.092, 0.44),
    new THREE.Vector2(0.094, 0.66),
    new THREE.Vector2(0.080, 0.66),
  ];
  const tubeGeo = tracker.geo(new THREE.LatheGeometry(tubeProfile, 20));
  tubeGeo.rotateX(Math.PI * 0.5);
  const mainTube = new THREE.Mesh(tubeGeo, mats.brassBright);
  mainTube.castShadow = true;

  const objLens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.078, 18)), mats.lensGlass);
  objLens.position.z = 0.65;
  const finderScope = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.016, 0.38, 10)), mats.brassAged);
  finderScope.rotation.x = Math.PI * 0.5;
  finderScope.position.set(0.082, 0.084, 0.04);
  const finderBracketGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.072, 0.024));
  [-0.08, 0.14].forEach((fz) => {
    const fb = new THREE.Mesh(finderBracketGeo, mats.bronze);
    fb.position.set(0.055, 0.058, fz);
    fb.rotation.z = -0.75;
    scopePivot.add(fb);
  });
  const tubeBandA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.074, 0.011, 8, 20)), mats.gold);
  tubeBandA.position.z = 0.16;
  const tubeBandB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.060, 0.011, 8, 20)), mats.gold);
  tubeBandB.position.z = -0.22;
  const focusKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.095, 12)), mats.gold);
  focusKnob.rotation.z = Math.PI * 0.5;
  focusKnob.position.set(0, -0.052, -0.44);
  scopePivot.add(mainTube, objLens, finderScope, tubeBandA, tubeBandB, focusKnob);

  // =========================================================================
  // 2. R5 英雄级招牌物 B：法式弯腿雕花细腿风铃草信笺茶桌（位置 3.25, 0, -1.65）
  //    纤细 S 形法式弯腿雕花细腿 + 鎏金滚边椭圆雪瓷大理石桌面 + 观星手札 + 风铃草信笺与暖茶
  // =========================================================================
  const tableRoot = new THREE.Group();
  tableRoot.name = 'clocktower_hero_bellflower_table';
  tableRoot.position.set(3.25, 0, -1.65);
  tableRoot.rotation.y = -0.22;
  group.add(tableRoot);

  // 柔和深冷蓝灰桌底整体环境接触阴影
  tableRoot.add(H.createContactShadowDecal(tracker, {
    w: 1.88,
    d: 1.28,
    opacity: 0.40,
    y: 0.0085,
    shape: 'oval',
    color: 0x1c2a44,
  }));

  // 2a. 比例精校的椭圆雪瓷大理石桌面 + 鎏金双线滚边 + 4 根饱满优雅法式 S 形弯腿（对照 1.65m 主角去细铁丝玩具感！）
  const tHalfW = 0.78;
  const tHalfD = 0.43;
  const tHeight = 0.86;
  const tableContour = new THREE.Shape();
  tableContour.absellipse(0, 0, tHalfW, tHalfD, 0, Math.PI * 2, false, 0);

  const tableTopGeo = tracker.geo(new THREE.ExtrudeGeometry(tableContour, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 36,
  }));
  tableTopGeo.rotateX(Math.PI * 0.5);
  const tableTop = new THREE.Mesh(tableTopGeo, mats.snowMarble);
  tableTop.position.y = tHeight - 0.014;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableRoot.add(tableTop);

  // 桌面边缘纤细鎏金镶边与精致法式弧形桌裙
  const rimPts = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    rimPts.push(new THREE.Vector3(Math.cos(a) * (tHalfW + 0.014), tHeight - 0.036, Math.sin(a) * (tHalfD + 0.014)));
  }
  const goldRimTube = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 48, 0.014, 8, true)),
    mats.gold
  );
  tableRoot.add(goldRimTube);

  const apronGeo = tracker.geo(new THREE.ExtrudeGeometry(tableContour, {
    depth: 0.074,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 32,
  }));
  apronGeo.rotateX(Math.PI * 0.5);
  const tableApron = new THREE.Mesh(apronGeo, mats.snowStone);
  tableApron.scale.set(0.91, 1.0, 0.88);
  tableApron.position.y = tHeight - 0.056;
  tableRoot.add(tableApron);

  // 桌裙前后中心法式雕花金徽章
  [-1, 1].forEach((sz) => {
    const medal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), mats.gold);
    medal.scale.set(1.35, 0.88, 0.45);
    medal.position.set(0, tHeight - 0.104, sz * tHalfD * 0.88);
    tableRoot.add(medal);
  });

  // 4 根优雅饱满法式 S 形弯腿（Cabriole Legs，增粗至 0.033 告别细针感！）+ 腿顶雕花涡卷 + 膝部金花饰 + 鎏金脚套
  const cabCorners = [
    [-0.53, -0.26],
    [ 0.53, -0.26],
    [-0.53,  0.26],
    [ 0.53,  0.26],
  ];
  const kneeMedallionGeo = tracker.geo(new THREE.SphereGeometry(0.036, 10, 8));
  const topScrollGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.034, 0.08, 12));
  const sabotGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 0.072, 12));
  for (let i = 0; i < cabCorners.length; i++) {
    const [cx, cz] = cabCorners[i];
    const cabCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 0.94, tHeight - 0.062, cz * 0.94),
      new THREE.Vector3(cx * 1.12, tHeight - 0.23,  cz * 1.14), // 优雅外弓弯膝
      new THREE.Vector3(cx * 0.95, tHeight * 0.46,  cz * 0.95), // 纤细收腰
      new THREE.Vector3(cx * 1.02, 0.16,            cz * 1.02),
      new THREE.Vector3(cx * 1.08, 0.015,           cz * 1.08), // 外撇法式脚尖紧贴石板
    ]);
    const legMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(cabCurve, 22, 0.033, 12, false)),
      mats.snowMarble
    );
    legMesh.castShadow = true;
    const topScroll = new THREE.Mesh(topScrollGeo, mats.snowStone);
    topScroll.position.set(cx * 0.96, tHeight - 0.10, cz * 0.96);
    const kneeGold = new THREE.Mesh(kneeMedallionGeo, mats.gold);
    kneeGold.scale.set(0.85, 1.35, 0.85);
    kneeGold.position.set(cx * 1.15, tHeight - 0.22, cz * 1.17);
    const sabot = new THREE.Mesh(sabotGeo, mats.gold);
    sabot.position.set(cx * 1.08, 0.033, cz * 1.08);
    sabot.castShadow = true;

    // 四足双层紧贴接触 AO（重点加重右前/左前金足尖小半径深色 contact AO 消除微悬空感）
    const isFrontFoot = cz > 0;
    const footX = cx * 1.08;
    const footZ = cz * 1.08;
    const legFootHalo = H.createContactShadowDecal(tracker, {
      w: isFrontFoot ? 0.34 : 0.29,
      d: isFrontFoot ? 0.28 : 0.24,
      opacity: isFrontFoot ? 0.44 : 0.35,
      y: 0.010,
      shape: 'oval',
      color: 0x162238,
    });
    legFootHalo.position.set(footX, 0.010, footZ);
    legFootHalo.renderOrder = 1;

    const legFootCore = H.createContactShadowDecal(tracker, {
      w: isFrontFoot ? 0.21 : 0.18,
      d: isFrontFoot ? 0.18 : 0.15,
      opacity: isFrontFoot ? 0.78 : 0.66,
      y: 0.0115,
      shape: 'oval',
      color: 0x0d1626,
    });
    legFootCore.position.set(footX, 0.0115, footZ);
    legFootCore.renderOrder = 2;

    tableRoot.add(legMesh, topScroll, kneeGold, sabot, legFootHalo, legFootCore);

    // 优雅弧形下联撑汇向桌下中心
    const stretcherCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 0.99, 0.22, cz * 0.99),
      new THREE.Vector3(cx * 0.48, 0.26, cz * 0.42),
      new THREE.Vector3(0, 0.23, 0),
    ]);
    const strMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(stretcherCurve, 14, 0.015, 8, false)),
      mats.brassAged
    );
    tableRoot.add(strMesh);
  }

  // 下联撑中央迷你车旋黄铜花饰尖瓮
  const finialUrn = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.038, 0.02),
      new THREE.Vector2(0.052, 0.065),
      new THREE.Vector2(0.024, 0.115),
      new THREE.Vector2(0.002, 0.165),
    ], 12)),
    mats.gold
  );
  finialUrn.position.set(0, 0.22, 0);
  tableRoot.add(finialUrn);

  const surfaceY = tHeight + 0.002;

  // 2b. 石台左侧：风中微翻的观星手札典籍（比例精校至 0.76 对齐 1.65m 主角尺度！）
  const tableBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.76,
    seed: 14,
    withShadow: true,
  });
  tableBooks.position.set(-0.46, surfaceY, 0.06);
  tableBooks.rotation.y = 0.14;
  tableRoot.add(tableBooks);
  updaters.push((dt, elapsed) => {
    tableBooks.update(elapsed);
  });

  // 2c. 石台中央：风铃草信笺 + 绯红蜡封 + 压纸圆鹅卵石 + 雪瓷小瓶风铃草花束
  const letterGroup = new THREE.Group();
  letterGroup.position.set(0.05, surfaceY, 0.08);
  tableRoot.add(letterGroup);

  const letterTex = createBellflowerLetterTex(THREE, tracker, H);
  const letterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: letterTex ? 0xffffff : 0xf6ebd4,
    map: letterTex,
    roughness: 0.84,
    side: THREE.DoubleSide,
  }));

  // 底层叠放信纸
  const bottomSheet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.24, 0.30)), letterMat);
  bottomSheet.rotation.x = -Math.PI * 0.5;
  bottomSheet.rotation.z = -0.18;
  bottomSheet.position.set(-0.02, 0.004, 0.01);
  letterGroup.add(bottomSheet);

  // 上层在微风中轻颤翘角的风铃草信笺
  const topLetterGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.30, 6, 8));
  topLetterGeo.rotateX(-Math.PI * 0.5);
  const topLetterMesh = new THREE.Mesh(topLetterGeo, letterMat);
  topLetterMesh.position.set(0.01, 0.010, -0.01);
  topLetterMesh.rotation.y = 0.12;
  letterGroup.add(topLetterMesh);
  const letterPosAttr = topLetterGeo.attributes.position;
  const letterRestY = new Float32Array(letterPosAttr.count);
  for (let i = 0; i < letterPosAttr.count; i++) {
    letterRestY[i] = letterPosAttr.getY(i);
  }

  // 立体绯红火漆蜡封 + 压住信角的温润青灰鹅卵石
  const waxDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.030, 0.012, 12)), mats.waxSeal);
  waxDisc.position.set(0.075, 0.016, 0.085);
  const paperweight = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 12, 10)), mats.pebble);
  paperweight.scale.set(1.25, 0.62, 0.96);
  paperweight.position.set(-0.068, 0.028, -0.085);
  paperweight.castShadow = true;
  letterGroup.add(waxDisc, paperweight);

  // 雪瓷小花瓶（LatheGeometry）+ 5 枝高山淡紫蓝风铃草垂钟花束
  const bottleGroup = new THREE.Group();
  bottleGroup.position.set(-0.08, 0, -0.22);
  letterGroup.add(bottleGroup);

  const bottleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.068, 0.06),
    new THREE.Vector2(0.062, 0.13),
    new THREE.Vector2(0.026, 0.19),
    new THREE.Vector2(0.034, 0.23),
    new THREE.Vector2(0.026, 0.232),
  ];
  const bottleMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bottleProfile, 16)), mats.porcelainBottle);
  bottleMesh.castShadow = true;
  const bottleGoldNeck = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.004, 6, 16)), mats.gold);
  bottleGoldNeck.rotation.x = Math.PI * 0.5;
  bottleGoldNeck.position.y = 0.20;
  bottleGroup.add(bottleMesh, bottleGoldNeck);

  const bellFlowerBouquet = new THREE.Group();
  bellFlowerBouquet.position.y = 0.21;
  bottleGroup.add(bellFlowerBouquet);

  const bellCupGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.046, 7, 1, true));
  const stemGeo = tracker.geo(new THREE.CylinderGeometry(0.0035, 0.0045, 0.22, 5));
  const stemSpecs = [
    { rx: 0.18, rz: -0.22, h: 1.05, col: 0 },
    { rx: -0.15, rz: 0.26, h: 0.96, col: 1 },
    { rx: 0.24, rz: 0.14, h: 0.88, col: 0 },
    { rx: -0.22, rz: -0.18, h: 0.92, col: 1 },
    { rx: 0.05, rz: 0.06, h: 1.12, col: 0 },
  ];
  for (let i = 0; i < stemSpecs.length; i++) {
    const ss = stemSpecs[i];
    const st = new THREE.Group();
    st.rotation.set(ss.rx, i * 1.25, ss.rz);
    const stemMesh = new THREE.Mesh(stemGeo, mats.frostStem);
    stemMesh.scale.y = ss.h;
    stemMesh.position.y = 0.11 * ss.h;
    st.add(stemMesh);

    // 每枝悬垂 2 朵钟形淡紫蓝风铃草小花
    [0.16 * ss.h, 0.22 * ss.h].forEach((by, bi) => {
      const bell = new THREE.Mesh(bellCupGeo, ss.col === 0 ? mats.bellflowerPetal : mats.bellflowerDeep);
      bell.position.set(bi === 0 ? 0.022 : -0.016, by, 0.012);
      bell.rotation.z = bi === 0 ? -0.45 : 0.35;
      st.add(bell);
    });
    bellFlowerBouquet.add(st);
  }

  // 2d. 石台右侧：热气袅袅的雪瓷银边暖茶保温壶杯组（比例精校至 0.95 完美契合 1.65m 主角尺度！）
  const tableTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.95,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  tableTeaSet.position.set(0.45, surfaceY, 0.02);
  tableTeaSet.rotation.y = -0.24;
  tableRoot.add(tableTeaSet);
  updaters.push((dt, elapsed) => {
    tableTeaSet.update(elapsed);
  });

  // 2e. 石台左后角精巧黄铜防风桌灯（无 PointLight，新增 4 根纤细黄铜防风笼柱与暖光玻璃）
  const deskLamp = new THREE.Group();
  deskLamp.position.set(-0.56, surfaceY, -0.22);
  const dlBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.095, 0.045, 14)), mats.bronze);
  dlBase.position.y = 0.022;
  const dlGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.056, 0.19, 8)), mats.warmLampGlass);
  dlGlass.position.y = 0.135;
  const dlRibGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.20, 5));
  for (let ri = 0; ri < 4; ri++) {
    const ra = (ri / 4) * Math.PI * 2 + Math.PI * 0.25;
    const dlRib = new THREE.Mesh(dlRibGeo, mats.brassAged);
    dlRib.position.set(Math.cos(ra) * 0.064, 0.135, Math.sin(ra) * 0.064);
    deskLamp.add(dlRib);
  }
  const dlCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.086, 0.082, 8)), mats.brassAged);
  dlCap.position.y = 0.268;
  const dlRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.006, 6, 12)), mats.gold);
  dlRing.position.y = 0.326;
  deskLamp.add(dlBase, dlGlass, dlCap, dlRing);
  tableRoot.add(deskLamp);

  // 石台阅读微交互暖金柔光精灵
  const letterGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const letterGlow = new THREE.Sprite(letterGlowMat);
  letterGlow.position.set(0.06, surfaceY + 0.36, 0.06);
  letterGlow.scale.set(1.25, 1.05, 1);
  tableRoot.add(letterGlow);

  // =========================================================================
  // 3. R5 优雅古铜雕花壁灯 × 2（平贴背面雪瓷大扶壁平整石墙面 x = ±8.15, y = 3.55, z = -4.58，
  //    稳居内侧附壁圆柱 ±7.35 与皇家蓝垂旗 ±9.4 中间，零半截穿柱、零挡风向标！）
  // =========================================================================
  const lanternPosts = [];
  const wallSconceSpecs = [
    { x: -8.15, y: 3.55, z: -4.58, side: -1 },
    { x:  8.15, y: 3.55, z: -4.58, side:  1 },
  ];
  const sconceBackGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.52, 0.06));
  const sconceGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.155, 0.115, 0.34, 6));
  const sconceCapGeo = tracker.geo(new THREE.ConeGeometry(0.19, 0.18, 6));
  const sconceBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.125, 0.075, 0.10, 6));

  for (let i = 0; i < wallSconceSpecs.length; i++) {
    const ws = wallSconceSpecs[i];
    const sconce = new THREE.Group();
    sconce.position.set(ws.x, ws.y, ws.z);

    const plate = new THREE.Mesh(sconceBackGeo, mats.bronze);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.08, 0.03),
      new THREE.Vector3(0, -0.14, 0.24),
      new THREE.Vector3(0, 0.02, 0.42),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.024, 8, false)), mats.brassAged);
    const lBase = new THREE.Mesh(sconceBaseGeo, mats.bronze);
    lBase.position.set(0, 0.05, 0.42);
    const lGlass = new THREE.Mesh(sconceGlassGeo, mats.warmLampGlass);
    lGlass.position.set(0, 0.26, 0.42);
    const lCap = new THREE.Mesh(sconceCapGeo, mats.brassAged);
    lCap.position.set(0, 0.51, 0.42);
    const lTip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), mats.gold);
    lTip.position.set(0, 0.62, 0.42);
    sconce.add(plate, arm, lBase, lGlass, lCap, lTip);

    let ptLight = null;
    if (!isSoftware) {
      ptLight = new THREE.PointLight(0xffd486, 1.35, 11.5, 1.75);
      ptLight.position.set(0, 0.26, 0.52);
      sconce.add(ptLight);
    }

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd78c,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.26, 0.46);
    halo.scale.set(1.18, 1.18, 1);
    sconce.add(halo);

    group.add(sconce);
    lanternPosts.push({
      update(elapsed, env) {
        const df = env ? (env.duskFactor || 0.5) : 0.5;
        const nf = env ? (env.nightFactor || 0) : 0;
        const breath = 0.94 + 0.06 * Math.sin(elapsed * 4.2 + i * 1.9);
        if (ptLight) ptLight.intensity = (0.75 + df * 0.72 + nf * 1.15) * breath;
        haloMat.opacity = (0.16 + df * 0.16 + nf * 0.24) * breath;
      },
    });
  }

  // =========================================================================
  // 4. R6 雪瓷蓝金雕花花盆绿植 × 4（彻底删除石板地上所有无盆无土的「发霉灌木球」与杂乱灰石纸屑！）
  // =========================================================================
  const foliageClusters = [];
  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.15, 0.12),
    new THREE.Vector2(0.14, 0.22),
    new THREE.Vector2(0.26, 0.34),
    new THREE.Vector2(0.32, 0.52),
    new THREE.Vector2(0.34, 0.62),
    new THREE.Vector2(0.29, 0.64),
    new THREE.Vector2(0.27, 0.56),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 24));
  const urnBlueBandGeo = tracker.geo(new THREE.CylinderGeometry(0.305, 0.255, 0.11, 24, 1, true));
  const urnGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.018, 8, 28));
  const urnGoldBaseGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.015, 8, 24));
  const urnSoilGeo = tracker.geo(new THREE.CircleGeometry(0.275, 20));
  const urnHandleGeo = tracker.geo(new THREE.TorusGeometry(0.075, 0.015, 8, 14, Math.PI));

  const planterSpecs = [
    // 外移脱离螺旋铁梯石亭前柱 (-11.55,-0.55) 与 (-14.85,-0.55) 达 0.70m+，彻底消除花盆穿爆石柱！
    { x: -10.85, z: -0.45, style: 'frostBloom', color: 0xe6f2ff, seed: 601 },
    { x: -15.55, z: -0.45, style: 'frostBloom', color: 0xe2eeff, seed: 613 },
    { x: -11.45, z:  2.55, style: 'ivy',        color: 0xd0e8dc, seed: 631 },
    { x:  11.45, z:  2.55, style: 'frostBloom', color: 0xe6f2ff, seed: 641 },
  ];

  for (let i = 0; i < planterSpecs.length; i++) {
    const ps = planterSpecs[i];
    const potGroup = new THREE.Group();
    potGroup.position.set(ps.x, 0, ps.z);

    // 柔和冷灰蓝接地阴影
    potGroup.add(H.createContactShadowDecal(tracker, {
      w: 0.92,
      d: 0.92,
      opacity: 0.36,
      y: 0.009,
      color: 0x243452,
    }));

    const urn = new THREE.Mesh(urnGeo, mats.snowMarble);
    urn.castShadow = true;
    urn.receiveShadow = true;
    const blueBand = new THREE.Mesh(urnBlueBandGeo, mats.royalBlueGlaze);
    blueBand.position.y = 0.44;
    const rimGold = new THREE.Mesh(urnGoldRimGeo, mats.gold);
    rimGold.rotation.x = Math.PI * 0.5;
    rimGold.position.y = 0.62;
    const baseGold = new THREE.Mesh(urnGoldBaseGeo, mats.gold);
    baseGold.rotation.x = Math.PI * 0.5;
    baseGold.position.y = 0.07;
    const soil = new THREE.Mesh(urnSoilGeo, mats.pottingSoil);
    soil.rotation.x = -Math.PI * 0.5;
    soil.position.y = 0.57;

    // 左右优雅鎏金花盆耳环
    [-1, 1].forEach((side) => {
      const hdl = new THREE.Mesh(urnHandleGeo, mats.gold);
      hdl.position.set(side * 0.31, 0.48, 0);
      hdl.rotation.z = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      potGroup.add(hdl);
    });

    const flora = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: ps.style,
      width: 0.58,
      height: 0.52,
      depth: 0.58,
      layers: 6,
      seed: ps.seed,
      color: ps.color,
      swayAmp: 0.042,
      withShadow: false,
    });
    flora.position.set(0, 0.54, 0);
    potGroup.add(urn, blueBand, rimGold, baseGold, soil, flora);
    group.add(potGroup);
    foliageClusters.push(flora);
  }

  // 清扫石板地面所有杂乱灰石块与纸屑，保持雪瓷大理石拼花广场极致洁净！
  const scatterClusters = [];

  // =========================================================================
  // 5. R7 高空斜穿塔拱的晚霞金 × 星河蓝体积流光微尘（H.createSunbeamDustMotes × 3）
  // =========================================================================
  const dustMotes = [];
  const moteSpecs = [
    { x: 0.0,  y: 3.6, z: -1.6, w: 7.4, h: 5.2, d: 4.2, count: isSoftware ? 34 : 68, seed: 811 },
    { x: -2.9, y: 2.3, z: 1.3,  w: 3.8, h: 3.6, d: 3.2, count: isSoftware ? 24 : 48, seed: 823 },
    { x: 4.6,  y: 2.4, z: -1.4, w: 4.4, h: 3.6, d: 3.2, count: isSoftware ? 24 : 48, seed: 829 },
  ];
  for (let i = 0; i < moteSpecs.length; i++) {
    const ms = moteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xffe4a0, 0xffc97d, 0x93c5fd, 0xe0f2fe],
      size: 21,
      opacity: 0.68,
      speed: 0.30,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // 6. R8 新增 2 处原著感 [E] 微交互（带 H.createFloorMarker，间距 >= 2.45m）
  // =========================================================================
  const state = {
    astrolabeIdx: 0,
    astrolabeBoost: 0,
    letterIdx: 0,
    letterPulse: 0,
  };

  const interactDefs = [
    {
      id: 'armillary_astrolabe',
      label: '观星黄铜浑天仪',
      prompt: '按 [E] 转动观星黄铜浑天仪 · 眺望七座雪峰',
      x: -2.45,
      z: 1.05,
      radius: 1.65,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = ASTROLABE_NOTES[state.astrolabeIdx % ASTROLABE_NOTES.length];
        state.astrolabeIdx++;
        state.astrolabeBoost = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.5, x: -2.65, y: 1.85, z: 1.55 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'bellflower_letter_table',
      label: '风铃草信笺石台',
      prompt: '按 [E] 拾读石台上压着风铃草的信笺',
      x: 3.15,
      z: -0.95,
      radius: 1.65,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = BELLFLOWER_LETTER_NOTES[state.letterIdx % BELLFLOWER_LETTER_NOTES.length];
        state.letterIdx++;
        state.letterPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 4.0, x: 3.25, y: 1.25, z: -1.65 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  // 默认隐藏道具区 [E] 交互贴地发光圆环（彻底清除茶桌正下方与星仪旁石板上的淡青白半透明圆环痕迹，100% 保留 [E] 交互热点）
  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
      opacity: 0.0,
    });
    mk.group.position.set(d.x, 0, d.z);
    if (mk.group && Array.isArray(mk.group.children)) {
      for (let ci = 0; ci < mk.group.children.length; ci++) {
        const ch = mk.group.children[ci];
        if (!ch) continue;
        ch.visible = false;
        if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ch.material.uniforms.uOpacity.value = 0.0;
        }
      }
      mk.group.visible = false;
    }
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

  // =========================================================================
  // 逐帧动态更新（零每帧 GC 对象分配）
  // =========================================================================
  let astroSpin = 0;
  let frameTick = 0;
  const lampEnv = { sunFactor: 0.35, duskFactor: 0.65, nightFactor: 0, windStrength: 0.35 };

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.08);
    const t = Number.isFinite(elapsed) ? elapsed : 0;
    const e = env || lampEnv;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.35;
    const duskF = e.duskFactor ?? 0.65;
    const nightF = e.nightFactor ?? 0;

    lampEnv.sunFactor = e.sunFactor ?? 0.35;
    lampEnv.duskFactor = Math.max(duskF, 0.32);
    lampEnv.nightFactor = nightF;
    lampEnv.windStrength = wind;

    // 1. 精密机械浑天仪：3 枚正齿轮精确咬合传动 + 4 层正交万向环进动 + 3 轨黄铜行星公转 + 暖金太阳核脉冲
    if (state.astrolabeBoost > 0.001) {
      state.astrolabeBoost = Math.max(0, state.astrolabeBoost - safeDt * 0.42);
    }
    const boostWave = state.astrolabeBoost > 0.001 ? Math.sin(state.astrolabeBoost * Math.PI) : 0;
    astroSpin += (0.34 + boostWave * 2.4) * safeDt;
    gearMain.rotation.y = astroSpin;
    gearFrontL.rotation.y = gearFrontLPhase - astroSpin * (24 / 14);
    gearFrontR.rotation.y = gearFrontRPhase - astroSpin * (24 / 16);
    gimbal1Pivot.rotation.x = 0.56 + Math.sin(astroSpin * 0.72) * 0.14;
    gimbal2Pivot.rotation.z = -0.44 + Math.cos(astroSpin * 0.95) * 0.18;
    gimbal3Pivot.rotation.x = -0.50 + Math.sin(astroSpin * 1.18 + 0.8) * 0.20;
    gimbal4Pivot.rotation.z = 0.42 + Math.cos(astroSpin * 1.45 + 1.5) * 0.22;
    planetOrbit1.rotation.y = astroSpin * 2.40;
    planetOrbit2.rotation.y = -astroSpin * 1.55;
    planetMoonPivot.rotation.y = astroSpin * 4.20;
    planetOrbit3.rotation.y = astroSpin * 0.92;
    geodesicCageGroup.rotation.y = -astroSpin * 0.55;
    mats.sunGoldCore.emissiveIntensity = Math.min(0.92, 0.52 + duskF * 0.05 + nightF * 0.06 + Math.sin(t * 2.6) * 0.03 + boostWave * 0.32);
    astrolabeHaloMat.opacity = Math.min(0.64, (0.12 + duskF * 0.05 + nightF * 0.08 + boostWave * 0.38) * (0.92 + 0.08 * Math.sin(t * 2.2)));
    const haloScale = 0.56 + boostWave * 0.44;
    astrolabeHalo.scale.set(haloScale, haloScale, 1);

    // 2. 风铃草信笺纸角微颤 + 雪瓷花束轻曳 + 防风桌灯暖光呼吸 + 交互光晕
    if (!isSoftware || (frameTick & 1) === 0) {
      const flutterAmp = 0.012 + wind * 0.022 + state.letterPulse * 0.018;
      for (let i = 0; i < letterPosAttr.count; i++) {
        const lx = letterPosAttr.getX(i);
        const lz = letterPosAttr.getZ(i);
        // 压石位于左上 (-0.068, -0.085)，右下自由纸角随风轻掀
        const freeDist = Math.max(0, (lx + 0.08) * 2.8 + (lz + 0.10) * 2.2);
        const lift = Math.max(0, freeDist) * (0.35 + 0.65 * Math.sin(t * (2.6 + wind * 2.8) + lx * 8.0)) * flutterAmp;
        letterPosAttr.setY(i, letterRestY[i] + lift);
      }
      letterPosAttr.needsUpdate = true;
    }

    bellFlowerBouquet.rotation.z = Math.sin(t * (1.9 + wind * 2.2)) * (0.04 + wind * 0.06);
    bellFlowerBouquet.rotation.x = Math.cos(t * 1.4) * (0.025 + wind * 0.04);
    mats.warmLampGlass.emissiveIntensity = 1.25 + duskF * 0.65 + nightF * 1.05 + Math.sin(t * 5.2) * 0.12;

    if (state.letterPulse > 0.001) {
      state.letterPulse = Math.max(0, state.letterPulse - safeDt * 0.65);
      const lp = Math.sin(state.letterPulse * Math.PI);
      letterGlowMat.opacity = lp * 0.46;
      const sc = 1.15 + (1.0 - state.letterPulse) * 0.42;
      letterGlow.scale.set(sc, sc * 0.84, 1);
    } else if (letterGlowMat.opacity > 0) {
      letterGlowMat.opacity = 0;
    }

    // 3. 抗风铜灯柱、风铃草蕨簇、地面枫叶信纸散落、高空体积光尘、茶雾书页与微交互地标
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(t + i * 0.85, lampEnv);
    }
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(t, e);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(t, e);
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, t, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, t, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      if (interactMarkers[i].group && interactMarkers[i].group.visible) {
        interactMarkers[i].update(t + i * 0.9);
      }
    }

    frameTick++;
  }

  function dispose() {
    for (let i = 0; i < hiddenBaseNodes.length; i++) {
      const item = hiddenBaseNodes[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenBaseNodes.length = 0;
    for (let i = 0; i < instMeshes.length; i++) {
      try {
        if (typeof instMeshes[i].dispose === 'function') instMeshes[i].dispose();
      } catch (_) {}
    }
    instMeshes.length = 0;
    updaters.length = 0;
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
