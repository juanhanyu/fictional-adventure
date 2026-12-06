(function(global){
'use strict';
/**
 * scenes/market.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 场景：王都 · 中央魔导材料市场（宏伟哥特穹顶拱廊集市）
 *
 * 五阶段电影级打磨：
 * 1. 精制：宏伟双层哥特石拱商廊、中央凯旋双拱门、石板主大道、远景皇宫尖塔天际线、前景货箱推车与权威四向出口
 * 2. 再精细化：四大特色魔导摊位（冰晶鉴宝、炼金药剂、精灵织锦、卷轴书铺+商会告示栏）、星辉天使喷泉、自绘高清 CanvasTexture 贴图与王都锦旗
 * 3. 高质量化：雨天石板 PBR 湿度反光响应、自定义 GLSL 水池涟漪与棱光射线着色器、3 条悬链线 36 盏暖色吊灯串与昼夜天气全域联动
 * 4. 创意化：5 项高质感微交互 + 2 项核心创意亮点（魔晶原矿纯度鉴宝台七彩折射射线 + 炼金药剂双瓶倾倒霓虹星云气泡群）
 * 5. 检查：严格 6 盏 PointLight（<=7）、共享 worldTex 零污染、全量 tracker 显存释放、零语法错误
 */

const SCENE_META = {
  id: 'market',
  walkBounds: { minX: -22, maxX: 22, minZ: -2.5, maxZ: 2.8 },
  camera: { height: 5.0, dist: 14.8, fov: 36, lookY: 2.2, minX: -16.5, maxX: 16.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['魔晶原矿纯度鉴宝台', '炼金药剂霓虹调和架'],
};

/* ============================================================================
 * 自绘高精细 CanvasTexture 工具集（均由 buildScene 内 tracker.tex() 托管释放）
 * ============================================================================ */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 安全克隆共享纹理以便定制独立 repeat，避免污染 worldTex 全局缓存（带可选链与零 NaN 防护） */
function cloneSharedTex(THREE, tracker, sharedTex, rx = 1, ry = 1, isSrgb = null) {
  if (!sharedTex || typeof sharedTex.clone !== 'function') return null;
  const t = sharedTex.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  const safeRx = Number.isFinite(rx) && rx > 0 ? rx : 1;
  const safeRy = Number.isFinite(ry) && ry > 0 ? ry : 1;
  t.repeat.set(safeRx, safeRy);
  if (isSrgb === true && 'SRGBColorSpace' in THREE) {
    t.colorSpace = THREE.SRGBColorSpace;
  } else if (isSrgb === false && 'NoColorSpace' in THREE) {
    t.colorSpace = THREE.NoColorSpace;
  }
  t.needsUpdate = true;
  return tracker.tex(t);
}

/** 安全附加 PBR 法线/凹凸/粗糙度贴图（全链路可选链，零崩溃、零 NaN） */
function attachPbr(THREE, tracker, worldTex, params, kind = 'ashlar', rx = 1, ry = 1, {
  normalStrength = 0.72,
  bumpScale = 0.04,
  useRoughness = true,
} = {}) {
  const pbr = worldTex?.pbrMaps?.(kind);
  const nSrc = pbr?.normalMap ?? worldTex?.normals?.[kind];
  const bSrc = pbr?.bumpMap ?? worldTex?.bumps?.[kind];
  const rSrc = useRoughness ? (pbr?.roughnessMap ?? worldTex?.roughness?.[kind]) : null;
  const nMap = cloneSharedTex(THREE, tracker, nSrc, rx, ry, false);
  const bMap = nMap ? null : cloneSharedTex(THREE, tracker, bSrc, rx, ry, false);
  const rMap = cloneSharedTex(THREE, tracker, rSrc, rx, ry, false);
  const ns = Number.isFinite(normalStrength) ? normalStrength : 0.72;
  if (nMap) {
    params.normalMap = nMap;
    params.normalScale = new THREE.Vector2(ns, ns);
  } else if (bMap) {
    params.bumpMap = bMap;
    params.bumpScale = Number.isFinite(bumpScale) ? bumpScale : 0.04;
  }
  if (rMap && !params.roughnessMap) {
    params.roughnessMap = rMap;
  }
  return params;
}

/** 根据高度画布确定性烘焙切线空间 Sobel 法线贴图（纯像素数学、兼容离线与 Node 干跑、零 NaN！） */
function createSobelNormalTexFromCanvas(THREE, tracker, heightCanvas, {
  strength = 3.2,
  repeat = true,
  rx = 1,
  ry = 1,
} = {}) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d');
  const src = hCtx && typeof hCtx.getImageData === 'function' ? hCtx.getImageData(0, 0, w, h).data : null;
  const nc = makeCanvas(w, h);
  const nCtx = nc.getContext('2d');
  if (src && nCtx && typeof nCtx.createImageData === 'function') {
    const outImg = nCtx.createImageData(w, h);
    const dst = outImg.data;
    const scale = strength / 255.0;
    for (let y = 0; y < h; y++) {
      const ym1 = (repeat ? (y === 0 ? h - 1 : y - 1) : (y > 0 ? y - 1 : 0)) * w;
      const y0 = y * w;
      const yp1 = (repeat ? (y === h - 1 ? 0 : y + 1) : (y < h - 1 ? y + 1 : h - 1)) * w;
      for (let x = 0; x < w; x++) {
        const xm1 = repeat ? (x === 0 ? w - 1 : x - 1) : (x > 0 ? x - 1 : 0);
        const xp1 = repeat ? (x === w - 1 ? 0 : x + 1) : (x < w - 1 ? x + 1 : w - 1);
        const tl = src[(ym1 + xm1) * 4];
        const tc = src[(ym1 + x) * 4];
        const tr = src[(ym1 + xp1) * 4];
        const ml = src[(y0 + xm1) * 4];
        const mr = src[(y0 + xp1) * 4];
        const bl = src[(yp1 + xm1) * 4];
        const bc = src[(yp1 + x) * 4];
        const br = src[(yp1 + xp1) * 4];
        const dx = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * scale;
        const dy = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) * scale;
        let nx = -dx;
        let ny = dy;
        let nz = 1.0;
        const inv = 1.0 / Math.hypot(nx, ny, nz);
        nx *= inv;
        ny *= inv;
        nz *= inv;
        const idx = (y0 + x) * 4;
        dst[idx] = Math.max(0, Math.min(255, Math.round((nx * 0.5 + 0.5) * 255)));
        dst[idx + 1] = Math.max(0, Math.min(255, Math.round((ny * 0.5 + 0.5) * 255)));
        dst[idx + 2] = Math.max(0, Math.min(255, Math.round((nz * 0.5 + 0.5) * 255)));
        dst[idx + 3] = 255;
      }
    }
    nCtx.putImageData(outImg, 0, 0);
  } else if (nCtx) {
    nCtx.fillStyle = 'rgb(128,128,255)';
    nCtx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(nc);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 贴图①：中央广场 1536px 高清抗锯齿嵌地大理石星盘拼花（平滑抗锯齿双层描边 + 多尺度天然微石粒法线/粗糙度，消除 2× 锯齿与灰点平印感！） */
function createMarketMedallionTex(THREE, tracker) {
  const sz = 1536;
  const sc = sz / 1024;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const bc = makeCanvas(sz, sz);
  const bctx = bc.getContext('2d');
  const rc = makeCanvas(sz, sz);
  const rctx = rc.getContext('2d');
  [ctx, bctx, rctx].forEach((g) => {
    if (!g) return;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if ('imageSmoothingEnabled' in g) g.imageSmoothingEnabled = true;
    g.scale(sc, sc);
  });
  const lCx = 512;
  const lCy = 512;

  let rngS = 0x3b71a495;
  const mRand = () => {
    rngS = (Math.imul(rngS, 1664525) + 1013904223) >>> 0;
    return rngS / 4294967296;
  };
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const varyRgb = (r, g, b, spread = 0.09) => {
    const f = 1.0 + (mRand() - 0.5) * 2.0 * spread;
    return `rgb(${clampByte(r * f)},${clampByte(g * f)},${clampByte(b * f)})`;
  };

  ctx.clearRect(0, 0, 1024, 1024);
  bctx.fillStyle = '#484848';
  bctx.fillRect(0, 0, 1024, 1024);
  // 砂浆接缝哑光基底（0.94 粗糙度）
  rctx.fillStyle = 'rgb(242,242,242)';
  rctx.fillRect(0, 0, 1024, 1024);

  // 外缘扇形过渡碎拼石圈（每块 ±10% 明暗微差 + 平滑抗锯齿深凹 AO 灰浆缝 + 哑光干石粗糙度 0.78~0.90）
  const outerR = 492;
  const ringR = 446;
  const segCount = 32;
  for (let i = 0; i < segCount; i++) {
    const a0 = (i / segCount) * Math.PI * 2;
    const a1 = ((i + 1) / segCount) * Math.PI * 2;
    const base = i % 2 === 0 ? [216, 224, 236] : [204, 214, 228];
    ctx.fillStyle = varyRgb(base[0], base[1], base[2], 0.10);
    ctx.beginPath();
    ctx.arc(lCx, lCy, outerR, a0 + 0.008, a1 - 0.008);
    ctx.arc(lCx, lCy, ringR, a1 - 0.008, a0 + 0.008, true);
    ctx.closePath();
    ctx.fill();
    // 平滑双层抗锯齿深凹砂浆缝
    ctx.strokeStyle = 'rgba(92, 106, 128, 0.42)';
    ctx.lineWidth = 6.2;
    ctx.stroke();
    ctx.strokeStyle = '#657389';
    ctx.lineWidth = 3.4;
    ctx.stroke();

    const bh = 166 + Math.floor(mRand() * 28);
    bctx.fillStyle = `rgb(${bh},${bh},${bh})`;
    bctx.beginPath();
    bctx.arc(lCx, lCy, outerR, a0 + 0.008, a1 - 0.008);
    bctx.arc(lCx, lCy, ringR, a1 - 0.008, a0 + 0.008, true);
    bctx.closePath();
    bctx.fill();
    bctx.strokeStyle = '#202020';
    bctx.lineWidth = 4.4;
    bctx.stroke();

    const rv = 198 + Math.floor(mRand() * 32); // 0.78..0.90 哑光干石
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.beginPath();
    rctx.arc(lCx, lCy, outerR, a0 + 0.008, a1 - 0.008);
    rctx.arc(lCx, lCy, ringR, a1 - 0.008, a0 + 0.008, true);
    rctx.closePath();
    rctx.fill();
    rctx.strokeStyle = 'rgb(242,242,242)';
    rctx.lineWidth = 4.4;
    rctx.stroke();
  }

  // 主象牙雪瓷大理石拼花圆盘底（分 16 瓣扇形拼石，消除整体平滑塑料圆片感）
  const baseGrad = ctx.createRadialGradient(lCx, lCy, 40, lCx, lCy, ringR);
  baseGrad.addColorStop(0, '#eaeff6');
  baseGrad.addColorStop(0.55, '#dce3ef');
  baseGrad.addColorStop(0.86, '#cdd7e6');
  baseGrad.addColorStop(1, '#b8c5d6');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(lCx, lCy, ringR, 0, Math.PI * 2);
  ctx.fill();

  bctx.fillStyle = '#b4b4b4';
  bctx.beginPath();
  bctx.arc(lCx, lCy, ringR, 0, Math.PI * 2);
  bctx.fill();

  rctx.fillStyle = 'rgb(206,206,206)'; // 0.81 哑光粗磨大理石
  rctx.beginPath();
  rctx.arc(lCx, lCy, ringR, 0, Math.PI * 2);
  rctx.fill();

  // 16 瓣主盘单块微差叠加（±9% 明暗起伏 + 单块独立哑光粗糙度 0.76~0.89）
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2;
    const a1 = ((i + 1) / 16) * Math.PI * 2;
    const delta = (mRand() - 0.5) * 0.18;
    ctx.fillStyle = delta >= 0
      ? `rgba(255,253,247,${(delta * 0.88).toFixed(3)})`
      : `rgba(92,108,134,${(-delta * 0.96).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(lCx, lCy, 372, a0 + 0.005, a1 - 0.005);
    ctx.arc(lCx, lCy, 116, a1 - 0.005, a0 + 0.005, true);
    ctx.closePath();
    ctx.fill();

    const sh = 172 + Math.floor(mRand() * 24);
    bctx.fillStyle = `rgb(${sh},${sh},${sh})`;
    bctx.beginPath();
    bctx.arc(lCx, lCy, 372, a0 + 0.005, a1 - 0.005);
    bctx.arc(lCx, lCy, 116, a1 - 0.005, a0 + 0.005, true);
    bctx.closePath();
    bctx.fill();

    const sr = 194 + Math.floor(mRand() * 32); // 0.76..0.89
    rctx.fillStyle = `rgb(${sr},${sr},${sr})`;
    rctx.beginPath();
    rctx.arc(lCx, lCy, 372, a0 + 0.005, a1 - 0.005);
    rctx.arc(lCx, lCy, 116, a1 - 0.005, a0 + 0.005, true);
    rctx.closePath();
    rctx.fill();
  }

  // 天然雪瓷大理石云脉与柔焦石材微纹（替代生硬灰圆点，消除平印灰点感！）
  for (let k = 0; k < 28; k++) {
    const a0 = mRand() * Math.PI * 2;
    const r0 = 70 + mRand() * (ringR - 90);
    const a1 = a0 + (mRand() - 0.5) * 1.1;
    const r1 = 70 + mRand() * (ringR - 90);
    const x0 = lCx + Math.cos(a0) * r0;
    const y0 = lCy + Math.sin(a0) * r0;
    const x1 = lCx + Math.cos(a1) * r1;
    const y1 = lCy + Math.sin(a1) * r1;
    ctx.strokeStyle = k % 3 === 0 ? 'rgba(255,253,248,0.16)' : 'rgba(116,134,160,0.11)';
    ctx.lineWidth = 1.4 + mRand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5 + (mRand() - 0.5) * 60, (y0 + y1) * 0.5 + (mRand() - 0.5) * 60, x1, y1);
    ctx.stroke();
  }

  // 柔和低饱和雾霾皇家板岩蓝同心嵌石环（分段拼接石块 + 真实凹缝 AO）
  const blueOuter = 424;
  const blueInner = 372;
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2;
    const a1 = ((i + 1) / 16) * Math.PI * 2;
    const bRgb = i % 2 === 0 ? [77, 103, 148] : [88, 115, 161];
    ctx.fillStyle = varyRgb(bRgb[0], bRgb[1], bRgb[2], 0.09);
    ctx.beginPath();
    ctx.arc(lCx, lCy, blueOuter, a0 + 0.007, a1 - 0.007);
    ctx.arc(lCx, lCy, blueInner, a1 - 0.007, a0 + 0.007, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a6982';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    bctx.beginPath();
    bctx.arc(lCx, lCy, blueOuter, a0 + 0.007, a1 - 0.007);
    bctx.arc(lCx, lCy, blueInner, a1 - 0.007, a0 + 0.007, true);
    bctx.closePath();
    bctx.strokeStyle = '#242424';
    bctx.lineWidth = 4.0;
    bctx.stroke();

    const br = 200 + Math.floor(mRand() * 26); // 0.78..0.89 哑光板岩
    rctx.fillStyle = `rgb(${br},${br},${br})`;
    rctx.beginPath();
    rctx.arc(lCx, lCy, blueOuter, a0 + 0.007, a1 - 0.007);
    rctx.arc(lCx, lCy, blueInner, a1 - 0.007, a0 + 0.007, true);
    rctx.closePath();
    rctx.fill();
    rctx.strokeStyle = 'rgb(242,242,242)';
    rctx.lineWidth = 4.0;
    rctx.stroke();
  }

  // 同心放射石块接缝（16 瓣深度凹槽 AO 切缝）
  ctx.strokeStyle = 'rgba(84, 98, 122, 0.82)';
  ctx.lineWidth = 3.4;
  bctx.strokeStyle = '#202020';
  bctx.lineWidth = 4.4;
  rctx.strokeStyle = 'rgb(244,244,244)';
  rctx.lineWidth = 4.4;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x0 = lCx + Math.cos(a) * 114;
    const y0 = lCy + Math.sin(a) * 114;
    const x1 = lCx + Math.cos(a) * ringR;
    const y1 = lCy + Math.sin(a) * ringR;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(x0, y0);
    bctx.lineTo(x1, y1);
    bctx.stroke();

    rctx.beginPath();
    rctx.moveTo(x0, y0);
    rctx.lineTo(x1, y1);
    rctx.stroke();
  }

  // 磨砂香槟淡金铜条嵌线环（双层平滑抗锯齿描边 + 金属嵌槽微法线）
  [446, 424, 372, 276, 118].forEach((r, idx) => {
    ctx.strokeStyle = 'rgba(78, 90, 112, 0.42)';
    ctx.lineWidth = idx === 0 ? 7.6 : 6.4;
    ctx.beginPath();
    ctx.arc(lCx, lCy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = idx === 0 ? '#b7a67c' : '#d2ba7a';
    ctx.lineWidth = idx === 0 ? 4.6 : 3.8;
    ctx.beginPath();
    ctx.arc(lCx, lCy, r, 0, Math.PI * 2);
    ctx.stroke();

    bctx.strokeStyle = '#dcdcdc';
    bctx.lineWidth = 4.4;
    bctx.beginPath();
    bctx.arc(lCx, lCy, r, 0, Math.PI * 2);
    bctx.stroke();

    rctx.strokeStyle = 'rgb(168,168,168)';
    rctx.lineWidth = 4.4;
    rctx.beginPath();
    rctx.arc(lCx, lCy, r, 0, Math.PI * 2);
    rctx.stroke();
  });

  // 八角星轨嵌入式大理石拼花（灰蓝岩 + 淡米石双色镶嵌，双层抗锯齿精雕金线与深凹石缝）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const aNext = ((i + 0.5) / 8) * Math.PI * 2;
    const aPrev = ((i - 0.5) / 8) * Math.PI * 2;

    const lRgb = i % 2 === 0 ? [80, 107, 153] : [106, 130, 173];
    ctx.fillStyle = varyRgb(lRgb[0], lRgb[1], lRgb[2], 0.08);
    ctx.beginPath();
    ctx.moveTo(lCx, lCy);
    ctx.lineTo(lCx + Math.cos(aPrev) * 142, lCy + Math.sin(aPrev) * 142);
    ctx.lineTo(lCx + Math.cos(a) * 362, lCy + Math.sin(a) * 362);
    ctx.closePath();
    ctx.fill();

    const rRgb = i % 2 === 0 ? [63, 87, 130] : [88, 113, 156];
    ctx.fillStyle = varyRgb(rRgb[0], rRgb[1], rRgb[2], 0.08);
    ctx.beginPath();
    ctx.moveTo(lCx, lCy);
    ctx.lineTo(lCx + Math.cos(a) * 362, lCy + Math.sin(a) * 362);
    ctx.lineTo(lCx + Math.cos(aNext) * 142, lCy + Math.sin(aNext) * 142);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 68, 90, 0.45)';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(lCx, lCy);
    ctx.lineTo(lCx + Math.cos(aPrev) * 142, lCy + Math.sin(aPrev) * 142);
    ctx.lineTo(lCx + Math.cos(a) * 362, lCy + Math.sin(a) * 362);
    ctx.lineTo(lCx + Math.cos(aNext) * 142, lCy + Math.sin(aNext) * 142);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = '#d4bc7e';
    ctx.lineWidth = 3.0;
    ctx.stroke();

    bctx.strokeStyle = '#262626';
    bctx.lineWidth = 4.4;
    bctx.beginPath();
    bctx.moveTo(lCx + Math.cos(aPrev) * 142, lCy + Math.sin(aPrev) * 142);
    bctx.lineTo(lCx + Math.cos(a) * 362, lCy + Math.sin(a) * 362);
    bctx.lineTo(lCx + Math.cos(aNext) * 142, lCy + Math.sin(aNext) * 142);
    bctx.stroke();

    const sx = lCx + Math.cos(a) * 398;
    const sy = lCy + Math.sin(a) * 398;
    ctx.fillStyle = '#e4d29e';
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 次级香槟金石八芒星
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    ctx.fillStyle = varyRgb(214, 192, 138, 0.08);
    ctx.beginPath();
    ctx.moveTo(lCx, lCy);
    ctx.lineTo(lCx + Math.cos(a - 0.14) * 108, lCy + Math.sin(a - 0.14) * 108);
    ctx.lineTo(lCx + Math.cos(a) * 268, lCy + Math.sin(a) * 268);
    ctx.lineTo(lCx + Math.cos(a + 0.14) * 108, lCy + Math.sin(a + 0.14) * 108);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6b7990';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // 中心嵌地雪瓷星辉石盘（柔和淡蓝石芯 + 磨砂铜框）
  const coreGrad = ctx.createRadialGradient(lCx, lCy, 12, lCx, lCy, 110);
  coreGrad.addColorStop(0, '#eff3f9');
  coreGrad.addColorStop(0.58, '#c2d6ec');
  coreGrad.addColorStop(1, '#5874a4');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(lCx, lCy, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(64, 78, 102, 0.48)';
  ctx.lineWidth = 10.5;
  ctx.stroke();
  ctx.strokeStyle = '#d4bc7c';
  ctx.lineWidth = 7.4;
  ctx.stroke();

  // 内心精细八瓣罗盘刻线
  ctx.strokeStyle = 'rgba(255, 250, 236, 0.78)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(lCx + Math.cos(a) * 24, lCy + Math.sin(a) * 24);
    ctx.lineTo(lCx + Math.cos(a) * 92, lCy + Math.sin(a) * 92);
    ctx.stroke();
  }

  // 高频天然微石粒法线与哑光粗糙度微起伏（写实石质微颗粒，彻底杜绝平印灰点！）
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  bctx.setTransform(1, 0, 0, 1, 0, 0);
  rctx.setTransform(1, 0, 0, 1, 0, 0);
  const outerPx = outerR * sc;
  for (let g = 0; g < 6400; g++) {
    const gx = mRand() * sz;
    const gy = mRand() * sz;
    const dist = Math.hypot(gx - cx, gy - cy);
    if (dist > outerPx) continue;
    const isPit = mRand() < 0.56;
    const gs = 1.0 + mRand() * 1.4;
    ctx.fillStyle = isPit ? 'rgba(92,106,128,0.065)' : 'rgba(255,253,247,0.075)';
    ctx.fillRect(gx, gy, gs, gs);
    const rv = isPit ? (222 + Math.floor(mRand() * 20)) : (186 + Math.floor(mRand() * 18));
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(gx, gy, gs, gs);
    const bv = isPit ? (110 + Math.floor(mRand() * 28)) : (192 + Math.floor(mRand() * 28));
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(gx, gy, gs, gs);
  }

  const bumpTex = new THREE.CanvasTexture(bc);
  bumpTex.wrapS = THREE.ClampToEdgeWrapping;
  bumpTex.wrapT = THREE.ClampToEdgeWrapping;
  if ('NoColorSpace' in THREE) bumpTex.colorSpace = THREE.NoColorSpace;
  bumpTex.anisotropy = 8;
  bumpTex.needsUpdate = true;

  const roughTex = new THREE.CanvasTexture(rc);
  roughTex.wrapS = THREE.ClampToEdgeWrapping;
  roughTex.wrapT = THREE.ClampToEdgeWrapping;
  if ('NoColorSpace' in THREE) roughTex.colorSpace = THREE.NoColorSpace;
  roughTex.anisotropy = 8;
  roughTex.needsUpdate = true;

  const normalTex = createSobelNormalTexFromCanvas(THREE, tracker, bc, {
    strength: 3.8,
    repeat: false,
  });
  normalTex.anisotropy = 8;

  const mapTex = finalizeCanvasTex(THREE, tracker, c, { repeat: false });
  mapTex.anisotropy = 8;

  return {
    map: mapTex,
    normalMap: normalTex,
    bumpMap: tracker.tex(bumpTex),
    roughnessMap: tracker.tex(roughTex),
  };
}

/** 贴图②：王都皇家商会 512×1024 高清燕尾金蓝锦旗（精致百合/天平盾徽，彻底删除“笑脸”下方弧线！） */
function createGuildBannerTex(THREE, tracker, variant = 0) {
  const w = 512;
  const h = 1024;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  // 燕尾旗轮廓路径
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(26, 18);
  ctx.lineTo(w - 26, 18);
  ctx.lineTo(w - 26, h - 34);
  ctx.lineTo(w * 0.5, h - 186);
  ctx.lineTo(26, h - 34);
  ctx.closePath();
  ctx.clip();

  // 皇家蓝织锦丝绒渐变底
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (variant === 0) {
    bg.addColorStop(0, '#13317a');
    bg.addColorStop(0.5, '#1b47ab');
    bg.addColorStop(1, '#0e235c');
  } else {
    bg.addColorStop(0, '#163880');
    bg.addColorStop(0.5, '#1e4ea8');
    bg.addColorStop(1, '#10275e');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 精细织锦暗菱纹与垂直丝绒织光
  ctx.strokeStyle = 'rgba(240, 206, 122, 0.11)';
  ctx.lineWidth = 2.5;
  for (let y = 32; y < h; y += 56) {
    for (let x = 32; x < w; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, y - 22);
      ctx.lineTo(x + 22, y);
      ctx.lineTo(x, y + 22);
      ctx.lineTo(x - 22, y);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // 双层鎏金装饰滚边与四角菱花
  ctx.strokeStyle = '#e6c36c';
  ctx.lineWidth = 14;
  ctx.strokeRect(42, 34, w - 84, h - 84);
  ctx.strokeStyle = '#f8e39e';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(64, 56, w - 128, h - 134);

  const cx = w * 0.5;
  const cy = 385;

  // 绘制高贵金丝百合花（Fleur-de-lis）辅助函数
  function drawFleurDeLis(fx, fy, sc) {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#f6dc8b';
    ctx.strokeStyle = '#9a7122';
    ctx.lineWidth = 2.5;

    // 中央花瓣
    ctx.beginPath();
    ctx.moveTo(0, -105);
    ctx.bezierCurveTo(28, -58, 30, -8, 12, 24);
    ctx.lineTo(-12, 24);
    ctx.bezierCurveTo(-30, -8, -28, -58, 0, -105);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 左右卷瓣
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 10, 18);
      ctx.bezierCurveTo(side * 24, -46, side * 86, -56, side * 84, -8);
      ctx.bezierCurveTo(side * 82, 22, side * 52, 28, side * 44, 6);
      ctx.bezierCurveTo(side * 58, 10, side * 64, -14, side * 48, -16);
      ctx.bezierCurveTo(side * 34, -18, side * 26, 6, side * 22, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // 束带横箍 + 下瓣三尖
    ctx.fillRect(-34, 20, 68, 13);
    ctx.strokeRect(-34, 20, 68, 13);
    ctx.beginPath();
    ctx.moveTo(0, 82);
    ctx.bezierCurveTo(18, 58, 22, 42, 16, 33);
    ctx.lineTo(-16, 33);
    ctx.bezierCurveTo(-22, 42, -18, 58, 0, 82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 外围精致盾形鎏金线框（绝无下弯微笑弧线！）
  ctx.save();
  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 5;
  ctx.fillStyle = 'rgba(12, 29, 76, 0.52)';
  ctx.beginPath();
  ctx.moveTo(cx - 122, cy - 156);
  ctx.lineTo(cx + 122, cy - 156);
  ctx.lineTo(cx + 122, cy + 28);
  ctx.quadraticCurveTo(cx + 122, cy + 126, cx, cy + 178);
  ctx.quadraticCurveTo(cx - 122, cy + 126, cx - 122, cy + 28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (variant === 0) {
    // 变体0：皇家金丝星百合纹章（百合主徽 + 顶星）
    drawFleurDeLis(cx, cy + 10, 1.15);
    // 盾顶八芒小星
    ctx.fillStyle = '#fff5cc';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rOut = i % 2 === 0 ? 34 : 18;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 118);
      ctx.lineTo(cx + Math.cos(a - 0.18) * 9, cy - 118 + Math.sin(a - 0.18) * 9);
      ctx.lineTo(cx + Math.cos(a) * rOut, cy - 118 + Math.sin(a) * rOut);
      ctx.lineTo(cx + Math.cos(a + 0.18) * 9, cy - 118 + Math.sin(a + 0.18) * 9);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // 变体1：王都商会典雅天平与迷你王冠百合（精致纤细镂空秤盘，彻底杜绝笑脸！）
    drawFleurDeLis(cx, cy - 102, 0.36);

    ctx.strokeStyle = '#f6dc8b';
    ctx.fillStyle = '#f6dc8b';
    ctx.lineCap = 'round';
    // 立柱与优雅底座
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 42);
    ctx.lineTo(cx, cy + 108);
    ctx.stroke();

    // 阶梯鎏金天平底台
    ctx.fillRect(cx - 48, cy + 102, 96, 10);
    ctx.fillRect(cx - 32, cy + 92, 64, 10);

    // 优雅微拱平衡横梁
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 88, cy - 18);
    ctx.quadraticCurveTo(cx, cy - 42, cx + 88, cy - 18);
    ctx.stroke();

    // 两侧纤细吊链 + 优雅扁平菱角浅碟（绝非实心半圆“眯眯眼”！）
    [-82, 82].forEach((ox) => {
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy - 20);
      ctx.lineTo(cx + ox - 28, cy + 44);
      ctx.moveTo(cx + ox, cy - 20);
      ctx.lineTo(cx + ox + 28, cy + 44);
      ctx.moveTo(cx + ox, cy - 20);
      ctx.lineTo(cx + ox, cy + 44);
      ctx.stroke();

      // 纤巧金属托盘（菱形浅碟轮廓）
      ctx.beginPath();
      ctx.moveTo(cx + ox - 34, cy + 44);
      ctx.lineTo(cx + ox + 34, cy + 44);
      ctx.lineTo(cx + ox + 20, cy + 56);
      ctx.lineTo(cx + ox - 20, cy + 56);
      ctx.closePath();
      ctx.fill();
    });

    // 中央支点小菱饰
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 46);
    ctx.lineTo(cx + 10, cy - 34);
    ctx.lineTo(cx, cy - 22);
    ctx.lineTo(cx - 10, cy - 34);
    ctx.closePath();
    ctx.fill();
  }

  // 下方对称鎏金菱形垂饰与垂直星穗（严禁画下方弧线！）
  ctx.fillStyle = '#e8c468';
  [615, 675, 735].forEach((dy, idx) => {
    const r = idx === 1 ? 16 : 11;
    ctx.beginPath();
    ctx.moveTo(cx, dy - r);
    ctx.lineTo(cx + r * 0.72, dy);
    ctx.lineTo(cx, dy + r);
    ctx.lineTo(cx - r * 0.72, dy);
    ctx.closePath();
    ctx.fill();
  });
  ctx.strokeStyle = 'rgba(246, 220, 139, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, 586);
  ctx.lineTo(cx, 772);
  ctx.stroke();

  ctx.restore();

  // 外缘金色织边
  ctx.strokeStyle = '#f3d47d';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(26, 18);
  ctx.lineTo(w - 26, 18);
  ctx.lineTo(w - 26, h - 34);
  ctx.lineTo(w * 0.5, h - 186);
  ctx.lineTo(26, h - 34);
  ctx.closePath();
  ctx.stroke();

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/** 贴图④：条纹织布摊位篷布（含帆布纹理与底边扇贝金饰） */
function createAwningStripeTex(THREE, tracker, primaryHex, secondaryHex, trimHex = '#eab308') {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  const stripes = 8;
  const sw = sz / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? primaryHex : secondaryHex;
    ctx.fillRect(i * sw, 0, sw, sz);
  }
  // 帆布织线微噪
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < sz; y += 6) ctx.fillRect(0, y, sz, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let x = 0; x < sz; x += 8) ctx.fillRect(x, 0, 1.5, sz);

  // 底部金丝滚边
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, sz - 18, sz, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, sz - 10, sz, 10);

  return finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 1.5, ry: 1 });
}

/** 贴图⑤：王都商会告示栏 1024px 枫丹风异世界花体公文与图徽羊皮卷贴图（零文字，调用 H.drawFantasyGlyphBlock） */
function createNoticeBoardTex(THREE, tracker, H) {
  const w = 1024;
  const h = 768;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 精抛深胡桃木板底纹
  ctx.fillStyle = '#3c2517';
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 48) {
    ctx.fillStyle = y % 96 === 0 ? 'rgba(255,224,185,0.055)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, y, w, 44);
    ctx.fillStyle = '#24150c';
    ctx.fillRect(0, y + 44, w, 4);
  }
  ctx.strokeStyle = '#d9b562';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  // 5 张泛黄羊皮纸公文（枫丹风异世界花体铭文 + 菱星分割线 + 首字星辉框 + 立体彩色火漆蜡封）
  const papers = [
    { x: 44,  y: 46,  pw: 296, ph: 356, rot: -0.025, tint: '#f7ebd0', seal: '#1658eb', seed: 3101, crest: true },
    { x: 364, y: 38,  pw: 304, ph: 372, rot:  0.018, tint: '#fbf2dc', seal: '#b91c1c', seed: 3119, crest: true },
    { x: 690, y: 54,  pw: 282, ph: 344, rot: -0.016, tint: '#f4e4bf', seal: '#b45309', seed: 3137, crest: false },
    { x: 78,  y: 432, pw: 416, ph: 286, rot:  0.012, tint: '#f2e4c4', seal: '#991b1b', seed: 3153, crest: true },
    { x: 526, y: 438, pw: 424, ph: 280, rot: -0.018, tint: '#f8edd5', seal: '#047857', seed: 3171, crest: false },
  ];

  papers.forEach((p) => {
    ctx.save();
    ctx.translate(p.x + p.pw * 0.5, p.y + p.ph * 0.5);
    ctx.rotate(p.rot);
    // 纸张投影
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(-p.pw * 0.5 + 8, -p.ph * 0.5 + 10, p.pw, p.ph);
    // 羊皮底与温润做旧边缘
    const pg = ctx.createLinearGradient(-p.pw * 0.5, -p.ph * 0.5, p.pw * 0.5, p.ph * 0.5);
    pg.addColorStop(0, p.tint);
    pg.addColorStop(1, '#e8d4a6');
    ctx.fillStyle = pg;
    ctx.fillRect(-p.pw * 0.5, -p.ph * 0.5, p.pw, p.ph);
    ctx.strokeStyle = '#c5a25b';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(-p.pw * 0.5 + 10, -p.ph * 0.5 + 10, p.pw - 20, p.ph - 20);

    // 提瓦特/枫丹风异世界花体公文排印 + 菱星分割线 + 首字星辉框 + 蜡封章
    if (typeof H?.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(ctx, -p.pw * 0.5 + 28, -p.ph * 0.5 + 34, p.pw - 56, p.ph - 56, {
        size: p.ph > 300 ? 15 : 14,
        lineHeight: p.ph > 300 ? 32 : 28,
        lines: p.ph > 300 ? 5 : 4,
        color: '#3f2b1a',
        titleColor: '#2d1a0d',
        accentColor: '#c5a25b',
        seed: p.seed,
        withHeader: true,
        withDivider: true,
        withInitialCrest: p.crest,
        crestBg: p.seal,
        withWaxSeal: true,
        sealColor: p.seal,
      });
    } else {
      ctx.strokeStyle = p.seal;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = p.seal;
      ctx.beginPath();
      ctx.arc(p.pw * 0.5 - 38, p.ph * 0.5 - 36, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // 顶部鎏金圆钉
    ctx.fillStyle = '#d99b26';
    ctx.beginPath();
    ctx.arc(0, -p.ph * 0.5 + 18, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(-2, -p.ph * 0.5 + 16, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/** 贴图⑦：1024px 王都雪瓷广场参考视频级手琢粗石板与鹅卵石带（±10% 单砖随机明暗微差 + 22~35% 深凹 AO 砂浆石缝 + Sobel 切线法线 + 0.72~0.92 哑光干石颗粒粗糙度，零塑料油光！） */
function createPlazaStoneTex(THREE, tracker) {
  const sz = 1024;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const bc = makeCanvas(sz, sz);
  const bctx = bc.getContext('2d');
  const rc = makeCanvas(sz, sz);
  const rctx = rc.getContext('2d');

  // 确定性伪随机生成器（单砖明暗、砖宽节奏、凹槽倒角与粗砾颗粒稳定可复现）
  let rngState = 0x51a7c3d9;
  const nextRand = () => {
    rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));

  // 1. 深凹 AO 砂浆缝底色（压暗 28%：深冷板岩灰石缝 + 极深凹槽高度 + 0.95 粗砂哑光，彻底打破网格平铺！）
  ctx.fillStyle = '#6a778b';
  ctx.fillRect(0, 0, sz, sz);
  bctx.fillStyle = '#141414';
  bctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = 'rgb(245,245,245)';
  rctx.fillRect(0, 0, sz, sz);

  // 砂浆槽内的微弱冷灰粗砂颗粒与底缝微影
  for (let g = 0; g < 2600; g++) {
    const gx = nextRand() * sz;
    const gy = nextRand() * sz;
    const shade = 86 + Math.floor(nextRand() * 34);
    ctx.fillStyle = `rgba(${shade - 6},${shade},${shade + 12},0.44)`;
    ctx.fillRect(gx, gy, 2, 2);
    const bs = 14 + Math.floor(nextRand() * 24);
    bctx.fillStyle = `rgb(${bs},${bs},${bs})`;
    bctx.fillRect(gx, gy, 2, 2);
    const rs = 238 + Math.floor(nextRand() * 14); // 0.93..0.99 干灰浆
    rctx.fillStyle = `rgb(${rs},${rs},${rs})`;
    rctx.fillRect(gx, gy, 2, 2);
  }

  // 欧陆王都大石板 + 窄鹅卵石饰带交错行韵律（8 行合计 1024px，无缝平铺且每块带随机宽窄微差）
  const rowSpecs = [
    { h: 136, cols: 4, offsetFrac: 0.00, isCobble: false },
    { h: 120, cols: 6, offsetFrac: 0.35, isCobble: true },
    { h: 140, cols: 5, offsetFrac: 0.18, isCobble: false },
    { h: 112, cols: 7, offsetFrac: 0.52, isCobble: true },
    { h: 138, cols: 4, offsetFrac: 0.44, isCobble: false },
    { h: 124, cols: 5, offsetFrac: 0.12, isCobble: false },
    { h: 114, cols: 6, offsetFrac: 0.62, isCobble: true },
    { h: 140, cols: 5, offsetFrac: 0.28, isCobble: false },
  ];

  // 雪瓷白、冷板岩灰蓝与淡暖砂岩交替的王都石材色组（拉大冷暖与明度反差，彻底破除平铺机械感！）
  const baseTilesRGB = [
    [232, 237, 246],
    [198, 210, 226],
    [238, 232, 220],
    [192, 205, 222],
    [228, 222, 210],
    [212, 222, 236],
    [222, 228, 237],
    [196, 208, 224],
    [236, 233, 224],
    [206, 216, 230],
  ];

  // 辅助绘制微圆角手琢石块轮廓（避免硬直纸片方框，还原欧陆磨圆石角）
  const fillRoundedStone = (targetCtx, sx, sy, sw, sh, rad) => {
    const r = Math.max(1.5, Math.min(rad, sw * 0.22, sh * 0.22));
    targetCtx.beginPath();
    targetCtx.moveTo(sx + r, sy);
    targetCtx.lineTo(sx + sw - r, sy);
    targetCtx.quadraticCurveTo(sx + sw, sy, sx + sw, sy + r);
    targetCtx.lineTo(sx + sw, sy + sh - r);
    targetCtx.quadraticCurveTo(sx + sw, sy + sh, sx + sw - r, sy + sh);
    targetCtx.lineTo(sx + r, sy + sh);
    targetCtx.quadraticCurveTo(sx, sy + sh, sx, sy + sh - r);
    targetCtx.lineTo(sx, sy + r);
    targetCtx.quadraticCurveTo(sx, sy, sx + r, sy);
    targetCtx.closePath();
    targetCtx.fill();
  };

  let curY = 0;
  for (let r = 0; r < rowSpecs.length; r++) {
    const spec = rowSpecs[r];
    const rowH = spec.h;
    const cols = spec.cols;
    const colW = sz / cols;
    const offset = spec.offsetFrac * colW;

    for (let col = -1; col <= cols; col++) {
      const wrapCol = ((col % cols) + cols) % cols;
      let ts = ((r * 73856093) ^ (wrapCol * 19349663) ^ 0x2c9277b5) >>> 0;
      const tRand = () => {
        ts = (Math.imul(ts, 1664525) + 1013904223) >>> 0;
        return ts / 4294967296;
      };

      const x = col * colW + offset;
      const y = curY;
      const pad = (spec.isCobble ? 5.6 : 5.2) + tRand() * 1.8;
      const bw = colW - pad * 2;
      const bh = rowH - pad * 2;
      const bx = x + pad;
      const by = y + pad;
      const cornerR = spec.isCobble ? (6.5 + tRand() * 3.0) : (3.5 + tRand() * 2.2);

      // 拉大单砖 ±15% 乘法反照率明度差（0.84 ~ 1.14）+ 明显冷暖矿物色偏
      const rgb = baseTilesRGB[Math.floor(tRand() * baseTilesRGB.length)];
      const albedoMul = 0.84 + tRand() * 0.30;
      const warmBias = (tRand() - 0.5) * 16.0;
      const tr = clampByte(rgb[0] * albedoMul + warmBias);
      const tg = clampByte(rgb[1] * albedoMul + warmBias * 0.35);
      const tb = clampByte(rgb[2] * albedoMul - warmBias * 0.85);

      // 2. 加深双层 AO 砖缝咬合阴影（再压深 25~30%，塑造极强石块实体起伏感）
      ctx.fillStyle = 'rgba(42, 54, 72, 0.72)';
      fillRoundedStone(ctx, bx - 3.0, by - 3.0, bw + 6.0, bh + 6.0, cornerR + 1.8);
      ctx.fillStyle = 'rgba(30, 40, 56, 0.62)';
      fillRoundedStone(ctx, bx - 1.3, by - 1.3, bw + 2.6, bh + 2.6, cornerR + 0.7);

      // 主砖体底色
      ctx.fillStyle = `rgb(${tr},${tg},${tb})`;
      fillRoundedStone(ctx, bx, by, bw, bh, cornerR);

      // 柔和的手琢石面斜向光影起伏（左上微受光、右下微沉）
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx, by, bw, bh);
      ctx.clip();

      const g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      g.addColorStop(0, `rgba(255, 253, 248, ${(0.18 + tRand() * 0.08).toFixed(3)})`);
      g.addColorStop(0.50, 'rgba(228, 236, 246, 0.02)');
      g.addColorStop(1, `rgba(104, 120, 144, ${(0.18 + tRand() * 0.10).toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, bw, bh);

      // 3. 多层天然石灰岩矿物云斑与轻度风化水渍（打破平面贴纸块感）
      for (let m = 0; m < 4; m++) {
        const mx = bx + tRand() * bw;
        const my = by + tRand() * bh;
        const mr = 14 + tRand() * 32;
        const darkCloud = tRand() > 0.40;
        const mg = ctx.createRadialGradient(mx, my, 1, mx, my, mr);
        mg.addColorStop(0, darkCloud ? 'rgba(120, 136, 160, 0.17)' : 'rgba(255, 252, 245, 0.15)');
        mg.addColorStop(1, 'rgba(176, 188, 206, 0)');
        ctx.fillStyle = mg;
        ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
      }

      // 细微天然石理微裂丝与手凿刀痕
      if (tRand() > 0.30) {
        ctx.strokeStyle = 'rgba(108, 124, 148, 0.24)';
        ctx.lineWidth = 0.9 + tRand() * 0.7;
        ctx.beginPath();
        const vx0 = bx + bw * (0.10 + tRand() * 0.32);
        const vy0 = by + bh * (0.14 + tRand() * 0.72);
        const vx1 = bx + bw * (0.52 + tRand() * 0.40);
        const vy1 = by + bh * (0.14 + tRand() * 0.72);
        ctx.moveTo(vx0, vy0);
        ctx.quadraticCurveTo(
          (vx0 + vx1) * 0.5 + (tRand() - 0.5) * 16,
          (vy0 + vy1) * 0.5 + (tRand() - 0.5) * 12,
          vx1,
          vy1
        );
        ctx.stroke();
      }
      ctx.restore();

      // 4. 立体凿石倒角：左上柔暖高光棱 + 右下深灰背光边
      ctx.strokeStyle = 'rgba(255, 254, 250, 0.44)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(bx + cornerR * 0.6, by + bh - cornerR);
      ctx.lineTo(bx + cornerR * 0.6, by + cornerR * 0.6);
      ctx.lineTo(bx + bw - cornerR, by + cornerR * 0.6);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(84, 98, 122, 0.44)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(bx + bw - cornerR * 0.6, by + cornerR);
      ctx.lineTo(bx + bw - cornerR * 0.6, by + bh - cornerR * 0.6);
      ctx.lineTo(bx + cornerR, by + bh - cornerR * 0.6);
      ctx.stroke();

      // 5. 同步高度图（深切砂浆凹槽 + 倒角斜坡 + 单砖微高差平台，供 Sobel 切线法线烘焙）
      const bSlope = 112 + Math.floor(tRand() * 24);
      const bVal = 178 + Math.floor(tRand() * 52);
      bctx.fillStyle = `rgb(${bSlope},${bSlope},${bSlope})`;
      fillRoundedStone(bctx, bx - 1.2, by - 1.2, bw + 2.4, bh + 2.4, cornerR + 0.8);
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      fillRoundedStone(bctx, bx + 3.2, by + 3.2, Math.max(4, bw - 6.4), Math.max(4, bh - 6.4), Math.max(1.5, cornerR - 1.5));

      // 6. 严控干态哑光粗糙度图（对应 material.roughness=1.0 时单砖稳定落在 0.75~0.88，倒角边 0.88~0.92，零塑料油光！）
      const rVal = 192 + Math.floor(tRand() * 32); // 0.753..0.878
      rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      fillRoundedStone(rctx, bx + 0.5, by + 0.5, bw - 1.0, bh - 1.0, cornerR);
      // 砖沿凿磨粗糙微边（0.89..0.92）
      rctx.strokeStyle = 'rgb(230,230,230)';
      rctx.lineWidth = 3.2;
      rctx.strokeRect(bx + 1.8, by + 1.8, Math.max(2, bw - 3.6), Math.max(2, bh - 3.6));

      // 7. 高频粗砺矿物颗粒、浅凿孔与干哑石英微晶（同步写入三通道，粗糙度严格锁定在 [184, 238] 即 [0.722, 0.933]！）
      const gritCount = spec.isCobble ? 56 : 78;
      for (let k = 0; k < gritCount; k++) {
        const px = bx + 3.2 + tRand() * Math.max(4, bw - 6.4);
        const py = by + 3.2 + tRand() * Math.max(4, bh - 6.4);
        const gw = 1.1 + tRand() * 2.5;
        const gh = 1.0 + tRand() * 2.1;
        const isPit = tRand() < 0.58;
        if (isPit) {
          ctx.fillStyle = `rgba(${clampByte(tr - 38)},${clampByte(tg - 36)},${clampByte(tb - 30)},${(0.18 + tRand() * 0.18).toFixed(3)})`;
          ctx.fillRect(px, py, gw, gh);
          const bp = Math.max(54, bVal - 44 - Math.floor(tRand() * 36));
          bctx.fillStyle = `rgb(${bp},${bp},${bp})`;
          bctx.fillRect(px, py, gw, gh);
          const rp = Math.min(238, rVal + 14 + Math.floor(tRand() * 18));
          rctx.fillStyle = `rgb(${rp},${rp},${rp})`;
          rctx.fillRect(px, py, gw, gh);
        } else {
          ctx.fillStyle = `rgba(255,253,247,${(0.14 + tRand() * 0.17).toFixed(3)})`;
          ctx.fillRect(px, py, gw * 0.85, gh * 0.85);
          const bp = Math.min(250, bVal + 16 + Math.floor(tRand() * 20));
          bctx.fillStyle = `rgb(${bp},${bp},${bp})`;
          bctx.fillRect(px, py, gw * 0.85, gh * 0.85);
          // 干石石英颗粒粗糙度地板 184（0.722），严格杜绝局部塑料反光点
          const rp = Math.max(184, rVal - 10 - Math.floor(tRand() * 10));
          rctx.fillStyle = `rgb(${rp},${rp},${rp})`;
          rctx.fillRect(px, py, gw * 0.85, gh * 0.85);
        }
      }
    }
    curY += rowH;
  }

  const bumpTex = new THREE.CanvasTexture(bc);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(16, 6);
  if ('NoColorSpace' in THREE) bumpTex.colorSpace = THREE.NoColorSpace;
  bumpTex.anisotropy = 8;
  bumpTex.needsUpdate = true;

  const roughTex = new THREE.CanvasTexture(rc);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(16, 6);
  if ('NoColorSpace' in THREE) roughTex.colorSpace = THREE.NoColorSpace;
  roughTex.anisotropy = 8;
  roughTex.needsUpdate = true;

  const normalTex = createSobelNormalTexFromCanvas(THREE, tracker, bc, {
    strength: 4.3,
    repeat: true,
    rx: 16,
    ry: 6,
  });
  normalTex.anisotropy = 8;

  const mapTex = finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 16, ry: 6 });
  mapTex.anisotropy = 8;

  return {
    map: mapTex,
    normalMap: normalTex,
    bumpMap: tracker.tex(bumpTex),
    roughnessMap: tracker.tex(roughTex),
  };
}

/** 贴图⑧：拱廊下浅暖白粗磨石灰大理石拼砖 PBR 套装（±10% 单砖随机微差 + 24~33% 深凹 AO 接缝 + Sobel 法线 + 0.73~0.91 哑光干石粗糙度！） */
function createArcadeMarbleTileTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const bc = makeCanvas(sz, sz);
  const bctx = bc.getContext('2d');
  const rc = makeCanvas(sz, sz);
  const rctx = rc.getContext('2d');
  let s = 0x7a2b51e3;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));

  // 凹槽石灰缝底（压暗 26~33% + 深凹高度槽 + 0.94 哑光灰浆）
  ctx.fillStyle = '#9aa6b8';
  ctx.fillRect(0, 0, sz, sz);
  bctx.fillStyle = '#242424';
  bctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = 'rgb(240,240,240)';
  rctx.fillRect(0, 0, sz, sz);

  const step = 128;
  for (let y = 0; y < sz; y += step) {
    for (let x = 0; x < sz; x += step) {
      const alt = ((x / step) + (y / step)) % 2 === 0;
      const base = alt ? [236, 232, 223] : [225, 231, 240];
      const albedoMul = 0.90 + rand() * 0.20; // ±10% 单砖明暗微差
      const tr = clampByte(base[0] * albedoMul);
      const tg = clampByte(base[1] * albedoMul);
      const tb = clampByte(base[2] * albedoMul);

      // 接缝深凹 AO 阴影边 + 单砖底色
      ctx.fillStyle = 'rgba(78, 90, 110, 0.52)';
      ctx.fillRect(x + 1.5, y + 1.5, step - 3, step - 3);
      ctx.fillStyle = `rgb(${tr},${tg},${tb})`;
      ctx.fillRect(x + 3.8, y + 3.8, step - 7.6, step - 7.6);

      // 单砖细微倒角高光与背光棱
      ctx.strokeStyle = 'rgba(255, 254, 250, 0.44)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 4.2, y + step - 4.5);
      ctx.lineTo(x + 4.2, y + 4.2);
      ctx.lineTo(x + step - 4.5, y + 4.2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(92, 106, 128, 0.36)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + step - 4.2, y + 4.5);
      ctx.lineTo(x + step - 4.2, y + step - 4.2);
      ctx.lineTo(x + 4.5, y + step - 4.2);
      ctx.stroke();

      // 高度与哑光粗磨粗糙度（0.74..0.88，砖沿磨损 0.90）
      const bEdge = 132 + Math.floor(rand() * 20);
      const bVal = 186 + Math.floor(rand() * 40);
      bctx.fillStyle = `rgb(${bEdge},${bEdge},${bEdge})`;
      bctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bctx.fillRect(x + 5, y + 5, step - 10, step - 10);

      const rVal = 190 + Math.floor(rand() * 32); // 0.745..0.871
      rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rctx.fillRect(x + 3, y + 3, step - 6, step - 6);
      rctx.strokeStyle = 'rgb(228,228,228)';
      rctx.lineWidth = 2.6;
      rctx.strokeRect(x + 4, y + 4, step - 8, step - 8);

      // 大理石细脉与粗磨矿物微颗粒
      ctx.strokeStyle = `rgba(148, 162, 184, ${(0.20 + rand() * 0.12).toFixed(3)})`;
      ctx.lineWidth = 1.4 + rand() * 0.8;
      ctx.beginPath();
      ctx.moveTo(x + 10 + rand() * 12, y + 18 + rand() * 24);
      ctx.quadraticCurveTo(x + step * (0.42 + rand() * 0.16), y + step * (0.36 + rand() * 0.24), x + step - 12, y + step - 16 - rand() * 18);
      ctx.stroke();

      for (let p = 0; p < 38; p++) {
        const px = x + 6 + rand() * (step - 12);
        const py = y + 6 + rand() * (step - 12);
        const isPit = rand() < 0.56;
        ctx.fillStyle = isPit ? 'rgba(116, 130, 152, 0.18)' : 'rgba(255, 253, 248, 0.18)';
        ctx.fillRect(px, py, 1.8, 1.8);
        const rp = isPit ? Math.min(234, rVal + 16) : Math.max(185, rVal - 10);
        rctx.fillStyle = `rgb(${rp},${rp},${rp})`;
        rctx.fillRect(px, py, 1.8, 1.8);
        const bp = isPit ? Math.max(88, bVal - 38) : Math.min(242, bVal + 18);
        bctx.fillStyle = `rgb(${bp},${bp},${bp})`;
        bctx.fillRect(px, py, 1.8, 1.8);
      }

      // 淡金四角嵌菱（香槟金细节）
      ctx.fillStyle = '#cdb579';
      ctx.beginPath();
      ctx.moveTo(x, y - 9);
      ctx.lineTo(x + 9, y);
      ctx.lineTo(x, y + 9);
      ctx.lineTo(x - 9, y);
      ctx.closePath();
      ctx.fill();

      rctx.fillStyle = 'rgb(176,176,176)';
      rctx.beginPath();
      rctx.moveTo(x, y - 9);
      rctx.lineTo(x + 9, y);
      rctx.lineTo(x, y + 9);
      rctx.lineTo(x - 9, y);
      rctx.closePath();
      rctx.fill();
    }
  }

  const roughTex = new THREE.CanvasTexture(rc);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(10, 3.5);
  if ('NoColorSpace' in THREE) roughTex.colorSpace = THREE.NoColorSpace;
  roughTex.anisotropy = 4;
  roughTex.needsUpdate = true;

  const normalTex = createSobelNormalTexFromCanvas(THREE, tracker, bc, {
    strength: 2.8,
    repeat: true,
    rx: 10,
    ry: 3.5,
  });

  return {
    map: finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 10, ry: 3.5 }),
    normalMap: normalTex,
    roughnessMap: tracker.tex(roughTex),
  };
}

/** 贴图⑨：细腻雪瓷大理石微脉纹理（用于拱廊、凹槽立柱与凯旋门石材，告别塑料纯白块！） */
function createPorcelainMarbleTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, sz, sz);
  g.addColorStop(0, '#f4f7fc');
  g.addColorStop(0.5, '#ecf1f8');
  g.addColorStop(1, '#f2efe8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 淡雅冰灰/浅冷蓝天然大理石丝脉
  for (let i = 0; i < 16; i++) {
    const sy = (i / 16) * sz;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(155, 174, 202, 0.16)' : 'rgba(182, 194, 214, 0.12)';
    ctx.lineWidth = 1.6 + (i % 3) * 1.1;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.bezierCurveTo(sz * 0.32, sy + 22 - (i % 5) * 9, sz * 0.68, sy - 18 + (i % 4) * 10, sz, sy + 6);
    ctx.stroke();
  }

  // 极其克制的精琢大石块柔和水平接缝
  ctx.strokeStyle = 'rgba(146, 162, 188, 0.30)';
  ctx.lineWidth = 2;
  for (let y = 128; y < sz; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(sz, y);
    ctx.stroke();
  }
  for (let r = 0; r < 4; r++) {
    const vx = (r % 2 === 0) ? 256 : 128;
    ctx.beginPath();
    ctx.moveTo(vx, r * 128);
    ctx.lineTo(vx, (r + 1) * 128);
    ctx.stroke();
  }

  return finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 1.5, ry: 1.5 });
}

/** 贴图⑩：暖金渐变哥特花窗贴图（用于商廊矩窗/百叶窗，精致菱格铅条与尖拱饰线） */
function createWarmArchWindowTex(THREE, tracker, coolTint = false) {
  const w = 256;
  const h = 384;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 温馨室内暖金→琥珀→淡青渐层透光
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (coolTint) {
    g.addColorStop(0.0, '#4f86c6');
    g.addColorStop(0.32, '#9ed0f0');
    g.addColorStop(0.68, '#f6dea8');
    g.addColorStop(1.0, '#f5ba68');
  } else {
    g.addColorStop(0.0, '#6c92c4');
    g.addColorStop(0.28, '#e8ca8e');
    g.addColorStop(0.65, '#ffe5a3');
    g.addColorStop(1.0, '#f4ae56');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 柔和室内烛光径向漫射
  const rg = ctx.createRadialGradient(w * 0.5, h * 0.66, 12, w * 0.5, h * 0.66, w * 0.65);
  rg.addColorStop(0, 'rgba(255, 250, 224, 0.70)');
  rg.addColorStop(0.55, 'rgba(255, 214, 128, 0.26)');
  rg.addColorStop(1, 'rgba(120, 148, 196, 0.0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);

  // 菱形铅条暗格
  ctx.strokeStyle = 'rgba(54, 40, 28, 0.36)';
  ctx.lineWidth = 1.8;
  for (let y = -h; y < h * 1.5; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + w);
    ctx.moveTo(w, y);
    ctx.lineTo(0, y + w);
    ctx.stroke();
  }

  // 精细哥特竖横铅条窗格
  ctx.strokeStyle = '#3b2b1e';
  ctx.lineWidth = 4.2;
  for (let x = w / 3; x < w - 10; x += w / 3) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = h / 4; y < h - 10; y += h / 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // 顶部哥特双尖弧细铅条饰线（消除旧版拉伸圆环）
  ctx.strokeStyle = '#483424';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(8, 108);
  ctx.quadraticCurveTo(w * 0.25, 18, w * 0.5, 14);
  ctx.quadraticCurveTo(w * 0.75, 18, w - 8, 108);
  ctx.stroke();
  ctx.strokeRect(4, 4, w - 8, h - 8);

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/** 贴图⑩a：商铺底层大格子橱窗深邃室内暖暗渐变玻璃贴图（冷暗上景深 + 室内暖烛微光架影 + 晨光斜玻璃反光，消除平涂感！） */
function createDeepShopfrontWindowTex(THREE, tracker) {
  const w = 512;
  const h = 384;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 上深蓝褐室内景深 -> 中下琥珀暖光室内渐变（塑造深邃玻璃纵深）
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#162033');
  g.addColorStop(0.28, '#233049');
  g.addColorStop(0.58, '#4a3d3b');
  g.addColorStop(0.84, '#92673d');
  g.addColorStop(1.0, '#bf8849');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 室内深处暖烛灯晕与木质陈列架暗轮廓剪影
  const glowA = ctx.createRadialGradient(w * 0.34, h * 0.64, 10, w * 0.34, h * 0.64, w * 0.36);
  glowA.addColorStop(0.0, 'rgba(255, 224, 152, 0.56)');
  glowA.addColorStop(0.45, 'rgba(222, 158, 76, 0.24)');
  glowA.addColorStop(1.0, 'rgba(30, 36, 56, 0.0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, w, h);

  const glowB = ctx.createRadialGradient(w * 0.72, h * 0.58, 8, w * 0.72, h * 0.58, w * 0.30);
  glowB.addColorStop(0.0, 'rgba(255, 214, 138, 0.44)');
  glowB.addColorStop(0.50, 'rgba(184, 128, 66, 0.16)');
  glowB.addColorStop(1.0, 'rgba(22, 32, 52, 0.0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, w, h);

  // 隐约室内书架/瓶罐剪影层次
  ctx.fillStyle = 'rgba(14, 18, 28, 0.44)';
  ctx.fillRect(0, h * 0.44, w, 10);
  ctx.fillRect(0, h * 0.72, w, 12);
  for (let i = 0; i < 12; i++) {
    const sx = 28 + i * 40;
    const sh = 24 + (i % 4) * 14;
    ctx.fillRect(sx, h * 0.44 - sh, 16 + (i % 3) * 4, sh);
    ctx.fillRect(sx + 8, h * 0.72 - (sh * 0.85), 14, sh * 0.85);
  }

  // 清晨斜射天光玻璃反光带（左上至右下清透冰蓝斜光）
  const refl = ctx.createLinearGradient(0, 0, w * 0.85, h * 0.9);
  refl.addColorStop(0.0, 'rgba(196, 228, 255, 0.22)');
  refl.addColorStop(0.22, 'rgba(196, 228, 255, 0.06)');
  refl.addColorStop(0.42, 'rgba(220, 240, 255, 0.18)');
  refl.addColorStop(0.56, 'rgba(255, 255, 255, 0.0)');
  refl.addColorStop(1.0, 'rgba(14, 20, 34, 0.18)');
  ctx.fillStyle = refl;
  ctx.fillRect(0, 0, w, h);

  // 四周窗框深阴影压边 AO
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.54, w * 0.24, w * 0.5, h * 0.5, w * 0.62);
  vig.addColorStop(0.0, 'rgba(0,0,0,0)');
  vig.addColorStop(1.0, 'rgba(10, 14, 24, 0.54)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // 精细哥特大格子窗铅条与微反光亮边
  ctx.strokeStyle = 'rgba(24, 18, 14, 0.74)';
  ctx.lineWidth = 5;
  for (let x = w / 4; x < w - 10; x += w / 4) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = h / 3; y < h - 10; y += h / 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(22, 16, 12, 0.85)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/** 贴图⑩b：凯旋门 1:2.5 真实比例哥特高拱彩绘花窗（256×640，严格按 0.90×2.65m 实体比例校准真圆玫瑰窗与冰蓝暖金彩玻铅条！） */
function createArchLancetWindowTex(THREE, tracker) {
  const w = 256;
  const h = 640;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  // 像素/米纵横比补偿：实体宽 0.90m (284.4px/m)、高 2.65m (241.5px/m) → ry = rx * 0.849 保证 3D 绝对正圆不拉伸！
  const vyScale = 0.849;

  // 上拱冰蓝天光 → 中段霜青暖金 → 下段琥珀烛火彩玻渐层
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#1e4fa8');
  g.addColorStop(0.16, '#3b82d6');
  g.addColorStop(0.32, '#82c5ee');
  g.addColorStop(0.56, '#ebd299');
  g.addColorStop(0.82, '#f5c76e');
  g.addColorStop(1.0, '#d88e42');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 中下段室内暖烛辉光与顶部星蓝柔辉
  const warmGlow = ctx.createRadialGradient(w * 0.5, h * 0.68, 14, w * 0.5, h * 0.68, w * 0.78);
  warmGlow.addColorStop(0.0, 'rgba(255, 248, 214, 0.68)');
  warmGlow.addColorStop(0.55, 'rgba(255, 206, 114, 0.25)');
  warmGlow.addColorStop(1.0, 'rgba(255, 206, 114, 0.0)');
  ctx.fillStyle = warmGlow;
  ctx.fillRect(0, 0, w, h);

  // 顶部拱心真圆八瓣玫瑰彩玻窗（精准对齐 3D 石雕玫瑰环 y=5.02 → 画布 y=89.4, r=0.20m → rx=58, ry=49）
  const roseCx = w * 0.5;
  const roseCy = 89.4;
  const roseRx = 58;
  const roseRy = roseRx * vyScale;
  ctx.save();
  ctx.translate(roseCx, roseCy);
  ctx.scale(1, vyScale);
  const roseBg = ctx.createRadialGradient(0, 0, 6, 0, 0, roseRx);
  roseBg.addColorStop(0.0, '#fff4c4');
  roseBg.addColorStop(0.34, '#7dd3fc');
  roseBg.addColorStop(0.74, '#1d4ed8');
  roseBg.addColorStop(1.0, '#10285e');
  ctx.fillStyle = roseBg;
  ctx.beginPath();
  ctx.arc(0, 0, roseRx, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 34;
    const py = Math.sin(a) * 34;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 178, 0.80)' : 'rgba(147, 215, 253, 0.84)';
    ctx.beginPath();
    ctx.arc(px, py, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2d241d';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * roseRx, Math.sin(a) * roseRx);
    ctx.stroke();
  }
  ctx.strokeStyle = '#2c231c';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, 0, roseRx, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, roseRx - 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fef6d4';
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2c231c';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();

  // 玫瑰环下方精细彩玻菱格铅条（y = 142..640）
  const springY = 142;
  ctx.save();
  ctx.beginPath();
  ctx.rect(10, springY, w - 20, h - springY - 6);
  ctx.clip();

  // 左右冰蓝彩玻镶边带与鎏金细边
  ctx.fillStyle = 'rgba(22, 88, 235, 0.30)';
  ctx.fillRect(10, springY, 22, h - springY);
  ctx.fillRect(w - 32, springY, 22, h - springY);
  ctx.fillStyle = 'rgba(235, 196, 98, 0.40)';
  ctx.fillRect(32, springY, 7, h - springY);
  ctx.fillRect(w - 39, springY, 7, h - springY);

  // 细腻正菱形铅条网（按纵横比校准斜率）
  ctx.strokeStyle = 'rgba(42, 31, 22, 0.42)';
  ctx.lineWidth = 1.9;
  const diagDrop = w * vyScale;
  for (let y = springY - diagDrop; y < h + diagDrop; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + diagDrop);
    ctx.moveTo(w, y);
    ctx.lineTo(0, y + diagDrop);
    ctx.stroke();
  }

  // 两枚对称彩玻菱形星徽镶嵌（居于两道石横棂之间）
  [358, 540].forEach((my, mi) => {
    ctx.fillStyle = mi === 0 ? 'rgba(96, 185, 248, 0.64)' : 'rgba(250, 212, 118, 0.66)';
    ctx.beginPath();
    ctx.moveTo(w * 0.5, my - 30);
    ctx.lineTo(w * 0.5 + 24, my);
    ctx.lineTo(w * 0.5, my + 30);
    ctx.lineTo(w * 0.5 - 24, my);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#33251a';
    ctx.lineWidth = 3.0;
    ctx.stroke();
  });

  // 哥特竖向双尖拱分格铅条与横梁（精准呼应 3D 石横棂 y=263, 452）
  ctx.strokeStyle = '#2d2219';
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, springY);
  ctx.lineTo(w * 0.5, h);
  ctx.moveTo(39, springY);
  ctx.lineTo(39, h);
  ctx.moveTo(w - 39, springY);
  ctx.lineTo(w - 39, h);
  ctx.stroke();

  [springY, 263, 452, 558].forEach((hy) => {
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.lineTo(w, hy);
    ctx.stroke();
  });
  ctx.restore();

  // 外圈贴合半圆拱顶的厚铅条框（精准贴合 y = 109 半圆弧顶）
  ctx.strokeStyle = '#2a1f17';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(6, h - 4);
  ctx.lineTo(6, 109);
  if (typeof ctx.ellipse === 'function') {
    ctx.ellipse(w * 0.5, 109, w * 0.5 - 6, 109 - 5, 0, Math.PI, 0, false);
  } else {
    ctx.quadraticCurveTo(w * 0.5, -90, w - 6, 109);
  }
  ctx.lineTo(w - 6, h - 4);
  ctx.closePath();
  ctx.stroke();

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/** 贴图⑥：精灵织锦冰蓝星纹丝绸挂毯 */
function createElvenTapestryTex(THREE, tracker) {
  const w = 256;
  const h = 384;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0ea5e9');
  g.addColorStop(0.45, '#1d4ed8');
  g.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 银蓝丝绸纵纹
  ctx.fillStyle = 'rgba(224,242,254,0.12)';
  for (let x = 0; x < w; x += 16) ctx.fillRect(x, 0, 5, h);

  // 鎏金与月银边框
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = '#f5d07a';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // 中央精灵冰晶星花纹
  const cx = w * 0.5;
  const cy = h * 0.44;
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 68, cy + Math.sin(a) * 68);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
    ctx.lineTo(cx + Math.cos(a + 0.35) * 56, cy + Math.sin(a + 0.35) * 56);
    ctx.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
    ctx.lineTo(cx + Math.cos(a - 0.35) * 56, cy + Math.sin(a - 0.35) * 56);
    ctx.stroke();
  }
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();

  // 下摆星辰流苏图案
  for (let x = 32; x <= w - 32; x += 24) {
    ctx.fillStyle = '#f5d07a';
    ctx.fillRect(x - 2, h - 54, 4, 32);
    ctx.beginPath();
    ctx.arc(x, h - 20, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/* ============================================================================
 * 主场景构建：buildScene(THREE, ctx)
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_market';

  // 统一动画更新池
  const updaters = [];

  /* --------------------------------------------------------------------------
   * 【阶段一：精制】石板主广场、商廊台基、双层哥特拱廊、凯旋双拱门与远景天际线
   * -------------------------------------------------------------------------- */

  // 1.1 王都精砌大石板与鹅卵石主广场（±10% 单砖微差 + 22~35% 深凹 AO 砂浆缝 + Sobel 法线 + 0.72~0.92 干石哑光粗糙度，零塑料油光！北缘精准收口至 z=-12.6 对接河岸石栏）
  const plazaStonePack = createPlazaStoneTex(THREE, tracker);
  const plazaFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef2f9,
    map: plazaStonePack.map,
    normalMap: plazaStonePack.normalMap,
    normalScale: new THREE.Vector2(1.32, 1.32),
    roughnessMap: plazaStonePack.roughnessMap,
    roughness: 1.0,
    metalness: 0.015,
  }));
  const plazaFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(76, 22.0)), plazaFloorMat);
  plazaFloor.rotation.x = -Math.PI * 0.5;
  plazaFloor.position.set(0, 0, -1.6);
  plazaFloor.receiveShadow = true;
  group.add(plazaFloor);

  // 1.2 中央嵌地大理石星盘拼花（1536px 抗锯齿精雕 + 高频微石粒法线/粗糙度 + 48 段斜切过渡嵌石外圈）
  const medallionPack = createMarketMedallionTex(THREE, tracker);
  const medallionMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: medallionPack.map,
    normalMap: medallionPack.normalMap,
    normalScale: new THREE.Vector2(1.14, 1.14),
    roughnessMap: medallionPack.roughnessMap,
    transparent: true,
    roughness: 1.0,
    metalness: 0.03,
  }));
  const medallionDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(3.25, 48)), medallionMat);
  medallionDisc.rotation.x = -Math.PI * 0.5;
  medallionDisc.position.set(0, 0.012, 0.05);
  medallionDisc.receiveShadow = true;
  group.add(medallionDisc);

  // 1.3 纯净雪瓷大理石细纹理 & 精雕石灰石材质（彻底赋予细腻石纹，告别塑料纯白块！）
  const finePorcelainTex = createPorcelainMarbleTex(THREE, tracker);
  const rawCarvedMarble = worldTex?.carvedMarble?.();
  const carvedMarbleNorm = rawCarvedMarble?.userData?.normalMap || rawCarvedMarble?.normalMap || worldTex?.normals?.marble || worldTex?.normals?.plaster || null;
  const carvedMarbleRough = rawCarvedMarble?.userData?.roughnessMap || rawCarvedMarble?.roughnessMap || worldTex?.roughness?.marble || worldTex?.roughness?.plaster || null;

  const rawCarvedLimestone = worldTex?.carvedLimestone?.();
  const carvedLimestoneTex = rawCarvedLimestone?.isTexture ? rawCarvedLimestone : (rawCarvedLimestone?.map || null);
  const carvedLimestoneNorm = rawCarvedLimestone?.userData?.normalMap || rawCarvedLimestone?.normalMap || carvedMarbleNorm || null;
  const carvedLimestoneRough = rawCarvedLimestone?.userData?.roughnessMap || rawCarvedLimestone?.roughnessMap || carvedMarbleRough || null;

  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd2dce9,
    map: finePorcelainTex || carvedLimestoneTex,
    normalMap: carvedLimestoneNorm,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: carvedLimestoneRough,
    roughness: 0.62,
    metalness: 0.04,
  }));

  // 嵌地星盘外围 36 段斜切过渡大理石嵌边圈
  const medallionRimProfile = [
    new THREE.Vector2(3.16, 0.0),
    new THREE.Vector2(3.22, 0.022),
    new THREE.Vector2(3.38, 0.022),
    new THREE.Vector2(3.46, 0.0),
  ];
  const medallionRim = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(medallionRimProfile, 48)),
    trimStoneMat
  );
  medallionRim.position.set(0, 0.0, 0.05);
  medallionRim.receiveShadow = true;
  group.add(medallionRim);

  // 拱廊下粗磨浅暖白石灰大理石拼砖材质（Sobel 凹缝法线 + 0.73~0.91 哑光干石粗糙度，彻底取代死蓝灰与塑料反光！）
  const arcadeTilePack = createArcadeMarbleTileTex(THREE, tracker);
  const arcadeFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f1eb,
    map: arcadeTilePack.map,
    normalMap: arcadeTilePack.normalMap,
    normalScale: new THREE.Vector2(0.86, 0.86),
    roughnessMap: arcadeTilePack.roughnessMap,
    roughness: 1.0,
    metalness: 0.02,
  }));

  // 南侧主道边缘镶石
  const southCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(56, 0.14, 0.45)), trimStoneMat);
  southCurb.position.set(0, 0.07, 3.25);
  southCurb.receiveShadow = true;
  group.add(southCurb);

  // 北侧商业走廊精致浅暖白大理石拼砖台基 + 齐平收边鼻线与一级石阶（西翼在喷泉处作 L 形退台切口，零埋台、零阶缘绊脚！）
  // 1. 东翼完整台基 (x ∈ [3.90, 24.50], z ∈ [-9.90, -2.70])
  {
    const platE = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.6, 0.12, 7.2)), arcadeFloorMat);
    platE.position.set(14.2, 0.06, -6.3);
    platE.receiveShadow = true;
    const stepLowerE = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.72, 0.065, 0.42)), trimStoneMat);
    stepLowerE.position.set(14.2, 0.033, -2.56);
    stepLowerE.receiveShadow = true;
    const edgeE = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.6, 0.12, 0.26)), trimStoneMat);
    edgeE.position.set(14.2, 0.06, -2.74);
    edgeE.receiveShadow = true;
    group.add(platE, stepLowerE, edgeE);
  }
  // 2. 西翼 L 形精雕台基：后排拱廊台地 (z ∈ [-9.90, -5.35]) 完整承托全部廊柱，前排商摊台地退让至 x ∈ [-24.50, -6.85]，为星辉喷泉留出宽裕独立广场位！
  {
    const platWBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.6, 0.12, 4.55)), arcadeFloorMat);
    platWBack.position.set(-14.2, 0.06, -7.625);
    platWBack.receiveShadow = true;
    const notchEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.82, 0.12, 0.24)), trimStoneMat);
    notchEdge.position.set(-5.31, 0.06, -5.35);
    notchEdge.receiveShadow = true;

    const platWFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.65, 0.12, 2.65)), arcadeFloorMat);
    platWFront.position.set(-15.675, 0.06, -4.025);
    platWFront.receiveShadow = true;
    const stepLowerW = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.78, 0.065, 0.42)), trimStoneMat);
    stepLowerW.position.set(-15.675, 0.033, -2.56);
    stepLowerW.receiveShadow = true;
    const edgeW = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.52, 0.12, 0.26)), trimStoneMat);
    edgeW.position.set(-15.74, 0.06, -2.74);
    edgeW.receiveShadow = true;
    // 西翼喷泉退台东侧返折收边与踏步（严密对缝不互插）
    const returnEdgeW = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.12, 2.86)), trimStoneMat);
    returnEdgeW.position.set(-6.85, 0.06, -4.04);
    returnEdgeW.receiveShadow = true;
    const returnStepW = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.065, 2.80)), trimStoneMat);
    returnStepW.position.set(-6.55, 0.033, -3.96);
    returnStepW.receiveShadow = true;
    group.add(platWBack, notchEdge, platWFront, stepLowerW, edgeW, returnEdgeW, returnStepW);
  }

  // 1.4 共用高质量建筑 PBR 材质（安全克隆纹理与可选链法线/粗糙度贴图）
  const warmStoneMap = cloneSharedTex(THREE, tracker, worldTex?.stoneWall?.('warm'), 4, 2, true);
  const warmStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xf4ead9,
    map: warmStoneMap,
    roughness: 0.74,
    metalness: 0.05,
  }, 'ashlar', 4, 2, { normalStrength: 0.52 })));

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6ebf3,
    map: finePorcelainTex,
    normalMap: carvedMarbleNorm,
    normalScale: new THREE.Vector2(0.46, 0.46),
    roughnessMap: carvedMarbleRough,
    roughness: 0.58,
    metalness: 0.04,
  }));

  const carvedPlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4dce8,
    map: finePorcelainTex || carvedLimestoneTex,
    normalMap: carvedLimestoneNorm,
    normalScale: new THREE.Vector2(0.46, 0.46),
    roughnessMap: carvedLimestoneRough,
    roughness: 0.60,
    metalness: 0.05,
  }));

  const rusticPlinthMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x9aa6b8,
    map: cloneSharedTex(THREE, tracker, worldTex?.stoneWall?.('dark'), 5, 1.2, true),
    roughness: 0.76,
    metalness: 0.08,
  }, 'ashlar', 5, 1.2, { normalStrength: 0.55 })));

  const alsacePlasterMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xf7efe1,
    map: cloneSharedTex(THREE, tracker, worldTex?.halfTimberWall?.('#f4ead9', '#4a311f'), 2, 1.5, true),
    roughness: 0.84,
    metalness: 0.03,
  }, 'plaster', 3, 2, { normalStrength: 0.58 })));

  const gablePlasterMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xf6eedf,
    roughness: 0.86,
    metalness: 0.02,
  }, 'plaster', 2, 2, { normalStrength: 0.62 })));

  const slateRoofMap = cloneSharedTex(THREE, tracker, worldTex?.slateRoof?.('#1f3b6e'), 7, 3, true);
  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xdbeafe,
    map: slateRoofMap,
    roughness: 0.52,
    metalness: 0.18,
  }, 'ashlar', 9, 4, { normalStrength: 0.68 })));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6be5c,
    roughness: 0.26,
    metalness: 0.86,
  }));

  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x8b6239,
    roughness: 0.36,
    metalness: 0.78,
  }, 'iron', 2, 2, { normalStrength: 0.26, useRoughness: false })));

  const copperGutterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3f786d,
    roughness: 0.44,
    metalness: 0.68,
  }));

  const darkIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2636,
    roughness: 0.42,
    metalness: 0.84,
  }));

  const oakMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x6b4428,
    map: cloneSharedTex(THREE, tracker, worldTex?.woodPlanks?.('warm')?.map, 2, 1, true),
    roughness: 0.72,
    metalness: 0.05,
  }, 'walnut', 2, 1, { normalStrength: 0.78 })));

  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x472d1c,
    map: cloneSharedTex(THREE, tracker, worldTex?.woodPlanks?.('dark')?.map, 2, 1, true),
    roughness: 0.76,
    metalness: 0.05,
  }, 'walnut', 2, 1, { normalStrength: 0.82 })));

  const shutterRoyalBlueMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x244985,
    roughness: 0.6,
    metalness: 0.08,
  }, 'walnut', 1.5, 2, { normalStrength: 0.55 })));

  const shutterTealMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1f5358,
    roughness: 0.62,
    metalness: 0.08,
  }, 'walnut', 1.5, 2, { normalStrength: 0.55 })));

  const recessShadowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x192131,
    roughness: 0.92,
    metalness: 0.04,
  }));

  const clearGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f6ff,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.42,
  }));

  const warmArchWinTex = createWarmArchWindowTex(THREE, tracker, false);
  const coolWarmArchWinTex = createWarmArchWindowTex(THREE, tracker, true);
  const archLancetWinTex = createArchLancetWindowTex(THREE, tracker);
  const deepShopfrontWinTex = createDeepShopfrontWindowTex(THREE, tracker);

  const groundShopWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: deepShopfrontWinTex,
    emissiveMap: deepShopfrontWinTex,
    emissive: new THREE.Color(0xffca7a),
    emissiveIntensity: 0.24,
    roughness: 0.12,
    metalness: 0.16,
  }));

  const shopWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmArchWinTex,
    emissiveMap: warmArchWinTex,
    emissive: new THREE.Color(0xffd078),
    emissiveIntensity: 0.56,
    roughness: 0.16,
    metalness: 0.10,
  }));

  const coldWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: coolWarmArchWinTex,
    emissiveMap: coolWarmArchWinTex,
    emissive: new THREE.Color(0xffe0a8),
    emissiveIntensity: 0.42,
    roughness: 0.16,
    metalness: 0.10,
  }));

  const triumphWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: archLancetWinTex,
    emissiveMap: archLancetWinTex,
    emissive: new THREE.Color(0xffe2a6),
    emissiveIntensity: 0.34,
    roughness: 0.14,
    metalness: 0.12,
  }));

  // 1.5 连绵双层哥特石拱廊 + 阿尔萨斯半木构精雕商楼（左翼 x: -23.2 ~ -4.8，右翼 x: +4.8 ~ +23.2）
  const bannerTex0 = createGuildBannerTex(THREE, tracker, 0);
  const bannerTex1 = createGuildBannerTex(THREE, tracker, 1);
  const hangingBanners = [];
  const wallSconceGlowMats = [];
  const wallSconceHaloMats = [];
  const riverPlanterFoliage = [];

  /** 建筑构件①：立体楔形石拱券 + 连续圆滑外拱线脚（Extrados）+ 实心雕刻雪瓷拱心石（零锯齿黑缝、零浮空棱锥！） */
  function buildStoneVoussoirArch({
    radius = 2.02,
    depth = 0.58,
    voussoirCount = 11,
    archThick = 0.34,
    mat = porcelainMat,
  }) {
    const ag = new THREE.Group();
    const safeCnt = Math.max(5, voussoirCount | 1);
    const midIdx = (safeCnt - 1) * 0.5;
    const step = Math.PI / safeCnt;
    const segW = Math.max(0.14, (radius * step) * 1.04);

    // 1. 内侧连续退进阶梯石券肋圈（增强拱洞厚度与阴影纵深）
    const intrados = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius - archThick * 0.34, Math.max(0.08, archThick * 0.30), 12, 36, Math.PI)),
      mat
    );
    ag.add(intrados);

    // 2. 连续实心拱腹密封底环（彻底封死楔形拱券石之间的三角黑洞与细缝！）
    const sealRIn = Math.max(0.10, radius - archThick * 0.44);
    const sealROut = radius + archThick * 0.44;
    const sealShape = new THREE.Shape();
    sealShape.absarc(0, 0, sealROut, 0, Math.PI, false);
    sealShape.absarc(0, 0, sealRIn, Math.PI, 0, true);
    sealShape.closePath();
    const sealD = Math.max(0.12, depth - 0.04);
    const sealGeo = tracker.geo(new THREE.ExtrudeGeometry(sealShape, {
      depth: sealD,
      bevelEnabled: false,
      curveSegments: 32,
    }));
    sealGeo.translate(0, 0, -sealD * 0.5);
    const sealRing = new THREE.Mesh(sealGeo, mat);
    sealRing.receiveShadow = true;
    ag.add(sealRing);

    // 3. 平滑双阶外拱帽线脚（Continuous Extrados Hood-Molding / Archivolt + 退台阴影槽 + 细香槟金嵌弧线，彻底根治外缘锯齿并塑造清晰欧式浮雕投影！）
    const extRIn = radius + archThick * 0.38;
    const extROut = radius + archThick * 0.62;
    const extShape = new THREE.Shape();
    extShape.absarc(0, 0, extROut, 0, Math.PI, false);
    extShape.absarc(0, 0, extRIn, Math.PI, 0, true);
    extShape.closePath();
    const extD = depth + 0.16;
    const extGeo = tracker.geo(new THREE.ExtrudeGeometry(extShape, {
      depth: extD,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 2,
      curveSegments: 36,
    }));
    extGeo.translate(0, 0, -extD * 0.5);
    const extradosMolding = new THREE.Mesh(extGeo, carvedPlinthMat);
    extradosMolding.castShadow = true;
    extradosMolding.receiveShadow = true;
    ag.add(extradosMolding);

    // 外拱帽前沿立体阴线细棱与香槟淡金压线弧（令外拱线脚在明朗日光下轮廓利落分明）
    const hoodRimR = radius + archThick * 0.55;
    const hoodBead = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(hoodRimR, Math.max(0.014, archThick * 0.068), 8, 36, Math.PI)),
      mat
    );
    hoodBead.position.z = extD * 0.5 + 0.012;
    const hoodGoldFillet = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius + archThick * 0.42, Math.max(0.009, archThick * 0.036), 6, 36, Math.PI)),
      goldMat
    );
    hoodGoldFillet.position.z = extD * 0.5 + 0.008;
    ag.add(hoodBead, hoodGoldFillet);

    // 4. 逐块浅浮雕楔形拱券石（规整镶嵌于平滑外拱线脚之内，正中为实心梯形雕刻雪瓷拱心石）
    for (let k = 0; k < safeCnt; k++) {
      const ang = (k + 0.5) * step;
      const isKeystone = k === midIdx;
      const radOut = isKeystone ? archThick * 1.46 : archThick * (k % 2 === 0 ? 0.96 : 0.90);
      const blkW = isKeystone ? segW * 1.18 : segW;
      const blkD = isKeystone ? depth + 0.16 : depth + (k % 2 === 0 ? 0.055 : 0.025);

      if (isKeystone) {
        // 实心梯形雕刻拱心石（ExtrudeGeometry 楔形本体 + 正面浮雕双阶盾板 + 压顶石线脚，严禁浮空棱锥！）
        const ksShape = new THREE.Shape();
        const botW = blkW * 0.44;
        const topW = blkW * 0.64;
        ksShape.moveTo(-botW, -radOut * 0.5);
        ksShape.lineTo(botW, -radOut * 0.5);
        ksShape.lineTo(topW, radOut * 0.5);
        ksShape.lineTo(-topW, radOut * 0.5);
        ksShape.closePath();
        const ksGeo = tracker.geo(new THREE.ExtrudeGeometry(ksShape, {
          depth: blkD,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.02,
          bevelSegments: 2,
        }));
        ksGeo.translate(0, 0, -blkD * 0.5);
        const ksMesh = new THREE.Mesh(ksGeo, mat);
        ksMesh.position.set(0, radius + archThick * 0.22, 0.03);
        ksMesh.castShadow = true;

        // 拱心石正面内嵌实心大理石卷框浮雕与精巧淡金压顶线
        const reliefPlate = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(blkW * 0.66, radOut * 0.54, 0.055)),
          trimStoneMat
        );
        reliefPlate.position.set(0, radius + archThick * 0.22, blkD * 0.5 + 0.045);
        const keyCap = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(topW * 2.16, 0.10, blkD + 0.09)),
          mat
        );
        keyCap.position.set(0, radius + archThick * 0.22 + radOut * 0.54, 0.04);
        const keyGoldBead = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(topW * 2.00, 0.035, blkD + 0.11)),
          goldMat
        );
        keyGoldBead.position.set(0, radius + archThick * 0.22 + radOut * 0.48, 0.045);
        ag.add(ksMesh, reliefPlate, keyCap, keyGoldBead);
      } else {
        const vGeo = tracker.geo(new THREE.BoxGeometry(blkW, radOut, blkD));
        const vMesh = new THREE.Mesh(vGeo, mat);
        vMesh.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
        vMesh.rotation.z = ang - Math.PI * 0.5;
        vMesh.castShadow = true;
        ag.add(vMesh);
      }
    }

    // 5. 左右起拱石帽（Impost springer blocks，与连续外拱帽平滑收口）
    [-radius, radius].forEach((sx) => {
      const imp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(archThick * 1.48, 0.16, depth + 0.16)), mat);
      imp.position.set(sx, -0.04, 0.02);
      const impSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(archThick * 1.24, 0.08, depth + 0.10)), trimStoneMat);
      impSub.position.set(sx, -0.15, 0.02);
      ag.add(imp, impSub);
    });

    return ag;
  }

  /** 通用 3D 植物网格安全合批器（保留 position / normal / uv / color 与索引，合批后立刻释放临时几何体） */
  function mergeColoredParts(parts) {
    let totalVerts = 0;
    let totalIdx = 0;
    for (let i = 0; i < parts.length; i++) {
      const g = parts[i];
      const pAttr = g.attributes.position;
      totalVerts += pAttr.count;
      totalIdx += g.index ? g.index.count : pAttr.count;
    }
    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = new Float32Array(totalVerts * 2);
    const colArr = new Float32Array(totalVerts * 3);
    const idxArr = totalVerts > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx);

    let vOff = 0;
    let iOff = 0;
    for (let i = 0; i < parts.length; i++) {
      const g = parts[i];
      if (!g.attributes.normal) g.computeVertexNormals();
      const p = g.attributes.position;
      const n = g.attributes.normal;
      const u = g.attributes.uv;
      const c = g.attributes.color;
      const cnt = p.count;
      for (let v = 0; v < cnt; v++) {
        const o3 = (vOff + v) * 3;
        const o2 = (vOff + v) * 2;
        posArr[o3] = p.getX(v);
        posArr[o3 + 1] = p.getY(v);
        posArr[o3 + 2] = p.getZ(v);
        normArr[o3] = n ? n.getX(v) : 0;
        normArr[o3 + 1] = n ? n.getY(v) : 1;
        normArr[o3 + 2] = n ? n.getZ(v) : 0;
        uvArr[o2] = u ? u.getX(v) : 0.5;
        uvArr[o2 + 1] = u ? u.getY(v) : 0.5;
        colArr[o3] = c ? c.getX(v) : 1;
        colArr[o3 + 1] = c ? c.getY(v) : 1;
        colArr[o3 + 2] = c ? c.getZ(v) : 1;
      }
      if (g.index) {
        const src = g.index.array;
        for (let k = 0; k < src.length; k++) idxArr[iOff++] = src[k] + vOff;
      } else {
        for (let k = 0; k < cnt; k++) idxArr[iOff++] = k + vOff;
      }
      vOff += cnt;
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    merged.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    merged.setIndex(new THREE.BufferAttribute(idxArr, 1));
    return merged;
  }

  function tintGeoVertexColors(geo, hex, yBright = 0.14) {
    const col = new THREE.Color(hex);
    const p = geo.attributes.position;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const span = Math.max(1e-4, maxY - minY);
    const cArr = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) - minY) / span;
      const mul = (1.0 - yBright * 0.5) + t * yBright;
      cArr[i * 3] = Math.min(1.0, col.r * mul);
      cArr[i * 3 + 1] = Math.min(1.0, col.g * mul);
      cArr[i * 3 + 2] = Math.min(1.0, col.b * mul);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
    return geo;
  }

  /** 构建单片立体叶脉常春藤/花叶（三裂心形微弯中脉叶，零扁平片片！） */
  function createVeinedLeafPart(len = 0.085, wid = 0.068, hex = 0x3b7a44) {
    const pos = new Float32Array([
      0.0, 0.0, 0.0,                           // 0 stem base
      -wid * 0.44, 0.008, len * 0.28,          // 1 left basal lobe
      0.0, -0.006, len * 0.38,                 // 2 midrib inner crease
      wid * 0.44, 0.008, len * 0.28,           // 3 right basal lobe
      -wid * 0.34, 0.004, len * 0.72,          // 4 left upper margin
      0.0, -0.008, len * 0.74,                 // 5 midrib outer crease
      wid * 0.34, 0.004, len * 0.72,           // 6 right upper margin
      0.0, -0.022, len,                        // 7 drooping pointed tip
    ]);
    const uv = new Float32Array([
      0.5, 0.0,
      0.08, 0.30,
      0.5, 0.38,
      0.92, 0.30,
      0.16, 0.72,
      0.5, 0.74,
      0.84, 0.72,
      0.5, 1.0,
    ]);
    const idx = [
      0, 1, 2,  0, 2, 3,
      1, 4, 2,  2, 4, 5,
      2, 5, 6,  2, 6, 3,
      4, 7, 5,  5, 7, 6,
    ];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const base = new THREE.Color(hex);
    const vein = base.clone().offsetHSL(0.015, 0.04, 0.10);
    const tip = base.clone().offsetHSL(-0.01, 0.06, 0.06);
    const cArr = new Float32Array(8 * 3);
    for (let i = 0; i < 8; i++) {
      const c = (i === 2 || i === 5) ? vein : (i === 7 ? tip : base);
      cArr[i * 3] = c.r;
      cArr[i * 3 + 1] = c.g;
      cArr[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
    return g;
  }

  /** 构建真实 3D 碗状多层玫瑰花朵（内芯花蕾 + 双层五瓣微卷碗状花瓣 + 花萼托） */
  function createCuppedRoseParts(radius, outerHex, innerHex, targetArr, mat4) {
    const outerCol = new THREE.Color(outerHex);
    const innerCol = new THREE.Color(innerHex);
    const stamCol = new THREE.Color(0xfef08a);
    const calyxCol = new THREE.Color(0x2d5e36);

    const buildPetal = (pLen, pWid, cupY, tiltRad, yawRad, liftY, col) => {
      const pos = new Float32Array([
        0, 0, 0,
        -pWid * 0.48, cupY * 0.55, pLen * 0.44,
        0, cupY * 0.25, pLen * 0.50,
        pWid * 0.48, cupY * 0.55, pLen * 0.44,
        -pWid * 0.36, cupY * 0.92, pLen * 0.88,
        0, cupY * 0.78, pLen,
        pWid * 0.36, cupY * 0.92, pLen * 0.88,
      ]);
      const idx = [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 6, 2, 6, 3];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.rotateX(-tiltRad);
      g.translate(0, liftY, 0);
      g.rotateY(yawRad);
      g.applyMatrix4(mat4);
      g.computeVertexNormals();
      const cArr = new Float32Array(7 * 3);
      for (let v = 0; v < 7; v++) {
        const edgeLift = v >= 4 ? 1.12 : (v === 0 ? 0.78 : 1.0);
        cArr[v * 3] = Math.min(1, col.r * edgeLift);
        cArr[v * 3 + 1] = Math.min(1, col.g * edgeLift);
        cArr[v * 3 + 2] = Math.min(1, col.b * edgeLift);
      }
      g.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
      targetArr.push(g);
    };

    // 外轮 5 枚舒展碗瓣 + 中轮 5 枚半开瓣 + 内轮 4 枚紧卷花心
    for (let k = 0; k < 5; k++) {
      buildPetal(radius * 1.02, radius * 0.86, radius * 0.40, 0.22, (k / 5) * Math.PI * 2, radius * 0.04, outerCol);
      buildPetal(radius * 0.72, radius * 0.66, radius * 0.36, 0.54, (k / 5) * Math.PI * 2 + 0.62, radius * 0.14, innerCol);
    }
    for (let k = 0; k < 4; k++) {
      buildPetal(radius * 0.44, radius * 0.40, radius * 0.28, 0.92, (k / 4) * Math.PI * 2 + 0.30, radius * 0.22, innerCol);
    }
    const core = new THREE.OctahedronGeometry(radius * 0.22, 0);
    core.translate(0, radius * 0.26, 0);
    core.applyMatrix4(mat4);
    tintGeoVertexColors(core, stamCol.getHex(), 0.12);
    targetArr.push(core);

    const calyx = new THREE.ConeGeometry(radius * 0.44, radius * 0.30, 5);
    calyx.rotateX(Math.PI);
    calyx.translate(0, -radius * 0.06, 0);
    calyx.applyMatrix4(mat4);
    tintGeoVertexColors(calyx, calyxCol.getHex(), 0.10);
    targetArr.push(calyx);
  }

  /** 构建真实 3D 霜蓝绣球花球簇（10-12 朵独立四瓣星形小花聚集成半球花序） */
  function createHydrangeaUmbelParts(radius, hexPalette, seed, targetArr, mat4) {
    const floretCnt = 11;
    const golden = 2.3999632;
    const tmpM = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const posV = new THREE.Vector3();
    const scl = new THREE.Vector3(1, 1, 1);

    for (let i = 0; i < floretCnt; i++) {
      const frac = (i + 0.5) / floretCnt;
      const uy = 0.25 + (1 - frac) * 0.74;
      const sinP = Math.sqrt(Math.max(0, 1 - uy * uy));
      const th = i * golden + seed * 1.7;
      dir.set(sinP * Math.cos(th), uy, sinP * Math.sin(th)).normalize();
      posV.copy(dir).multiplyScalar(radius * (0.78 + (i % 3) * 0.10));
      q.setFromUnitVectors(up, dir);
      tmpM.compose(posV, q, scl);
      tmpM.premultiply(mat4);

      const fCol = new THREE.Color(hexPalette[(i + Math.floor(seed)) % hexPalette.length]);
      const pR = radius * (0.42 + (i % 2) * 0.08);
      for (let p = 0; p < 4; p++) {
        const pa = (p / 4) * Math.PI * 2 + seed * 0.4;
        const pg = new THREE.BufferGeometry();
        const verts = new Float32Array([
          0, 0, 0,
          -pR * 0.36, pR * 0.16, pR * 0.52,
          0, pR * 0.22, pR,
          pR * 0.36, pR * 0.16, pR * 0.52,
        ]);
        pg.setAttribute('position', new THREE.BufferAttribute(verts, 3));
        pg.setIndex([0, 1, 2, 0, 2, 3]);
        pg.rotateY(pa);
        pg.applyMatrix4(tmpM);
        pg.computeVertexNormals();
        const cArr = new Float32Array(12);
        for (let v = 0; v < 4; v++) {
          const boost = v === 2 ? 1.10 : (v === 0 ? 0.84 : 1.0);
          cArr[v * 3] = Math.min(1, fCol.r * boost);
          cArr[v * 3 + 1] = Math.min(1, fCol.g * boost);
          cArr[v * 3 + 2] = Math.min(1, fCol.b * boost);
        }
        pg.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
        targetArr.push(pg);
      }
      const eye = new THREE.OctahedronGeometry(pR * 0.20, 0);
      eye.translate(0, pR * 0.12, 0);
      eye.applyMatrix4(tmpM);
      tintGeoVertexColors(eye, 0xfef9c3, 0.08);
      targetArr.push(eye);
    }
  }

  /** 构建渐变粗细 3D 垂蔓细藤条（真收尖 CatmullRomCurve3 柔弧藤茎，彻底告别硬塑料直管！） */
  function createTaperedVineTubePart(points, rStart, rEnd, tubularSegs, radialSegs, hex) {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, tubularSegs, 1.0, radialSegs, false);
    const pos = geo.attributes.position;
    const center = new THREE.Vector3();
    const vtx = new THREE.Vector3();
    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      curve.getPointAt(t, center);
      const r = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85));
      for (let j = 0; j <= radialSegs; j++) {
        const idx = i * (radialSegs + 1) + j;
        vtx.fromBufferAttribute(pos, idx);
        vtx.sub(center).multiplyScalar(r).add(center);
        pos.setXYZ(idx, vtx.x, vtx.y, vtx.z);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    tintGeoVertexColors(geo, hex, 0.12);
    return { geo, curve };
  }

  /**
   * 英雄级 3D 植物盆栽组合构建器（彻底消灭波点纸帽 + 悬浮绿帘布 + 塑料直管！）
   *   - 起伏暗暖培养土填满 100% 钵口内壁
   *   - 纯绿锯齿体积叶团（H.createLayeredFoliageCluster oak + 球面法线 + 掠角渐隐）
   *   - 真实立体多瓣碗状玫瑰 / 霜蓝绣球花序 / 薰衣草竖向花穗
   *   - 贴合雪瓷钵口与弧腹曲线的自然收尖 3D 常春藤蔓与独立叶脉心形叶
   */
  function buildBotanicalUrnArrangement({
    theme = 'rose', // 'rose' | 'hydrangea'
    lipRadius = 0.44,
    lipOuterR = null,
    soilY = 0.74,
    bellyR = 0.48,
    rimH = 0.82,
    vineDrop = 0.42,
    foliageW = 0.76,
    foliageH = 0.44,
    seed = 101,
  }) {
    const safeLipOuterR = lipOuterR !== null ? lipOuterR : (lipRadius + 0.09);
    const arrGroup = new THREE.Group();
    const swayGroup = new THREE.Group();
    swayGroup.position.set(0, soilY, 0);
    arrGroup.add(swayGroup);

    let s = (Math.floor(seed * 937) >>> 0) || 17;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    // 1. 满铺钵口 100% 的起伏松软暗褐培养土丘 + 边缘苔石颗粒
    const soilGeo = tracker.geo(new THREE.SphereGeometry(lipRadius * 1.03, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.48));
    soilGeo.scale(1.0, 0.32, 1.0);
    const sp = soilGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const vx = sp.getX(i);
      const vz = sp.getZ(i);
      const vy = sp.getY(i);
      sp.setY(i, vy + Math.sin(vx * 14 + seed) * Math.cos(vz * 13 - seed) * 0.016);
    }
    soilGeo.computeVertexNormals();
    const soilMesh = new THREE.Mesh(
      soilGeo,
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x3a2820,
        emissive: new THREE.Color(0x221610),
        emissiveIntensity: 0.22,
        roughness: 0.90,
        metalness: 0.02,
      }))
    );
    soilMesh.position.y = soilY - 0.015;
    soilMesh.receiveShadow = true;
    arrGroup.add(soilMesh);

    // 2. 纯绿体积多层叶片基底（采用 oak 真实锯齿叶贴图，杜绝任何波点圆帽！）
    let foliageBush = null;
    if (typeof H.createLayeredFoliageCluster === 'function') {
      foliageBush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: 'oak',
        width: foliageW,
        height: foliageH,
        depth: foliageW * 0.94,
        layers: 7,
        color: theme === 'hydrangea' ? 0xd9f0e2 : 0xe4f2d8,
        swayAmp: 0.028,
        seed: seed + 19,
        withShadow: false,
      });
      foliageBush.position.set(0, 0.01, 0);
      swayGroup.add(foliageBush);
    }

    // 3. 真实立体 3D 多瓣花朵 + 竖向薰衣草/飞燕草花穗 + 边缘散射嫩叶（合批成单 DrawCall！）
    const blossomParts = [];
    const ivyParts = [];
    const dummy = new THREE.Object3D();
    const upV = new THREE.Vector3(0, 1, 0);
    const outN = new THREE.Vector3();
    const q = new THREE.Quaternion();

    if (theme === 'rose') {
      const roseSpecs = [
        [0.0, 0.36, 0.02, 0.102, 0xf472b6, 0xe11d48],
        [-0.22, 0.28, 0.16, 0.092, 0xfda4af, 0xf43f5e],
        [0.23, 0.29, 0.14, 0.095, 0xffe4e6, 0xfb7185],
        [-0.14, 0.26, -0.18, 0.088, 0xf9a8d4, 0xdb2777],
        [0.18, 0.27, -0.15, 0.086, 0xfecdd3, 0xe11d48],
        [-0.02, 0.22, 0.29, 0.092, 0xfb7185, 0xbe123c],
        [-0.31, 0.17, 0.04, 0.082, 0xffe4e6, 0xf472b6],
        [0.31, 0.18, 0.05, 0.084, 0xf9a8d4, 0xe11d48],
        [0.09, 0.19, 0.26, 0.080, 0xfda4af, 0xe11d48],
      ];
      for (let i = 0; i < roseSpecs.length; i++) {
        const [rx, ry, rz, rad, oH, iH] = roseSpecs[i];
        const scX = foliageW / 0.76;
        const scY = foliageH / 0.44;
        const px = rx * scX;
        const py = ry * scY;
        const pz = rz * scX;
        outN.set(px * 0.9, 0.72, pz * 0.9).normalize();
        q.setFromUnitVectors(upV, outN);
        dummy.position.set(px, py, pz);
        dummy.quaternion.copy(q);
        dummy.scale.setScalar(0.90 + rnd() * 0.22);
        dummy.updateMatrix();
        createCuppedRoseParts(rad * scX, oH, iH, blossomParts, dummy.matrix);
      }
    } else {
      const hydPal = [0x60a5fa, 0x93c5fd, 0x818cf8, 0xdbeafe, 0x7dd3fc];
      const hydSpecs = [
        [0.0, 0.34, 0.03, 0.145],
        [-0.22, 0.26, 0.15, 0.132],
        [0.23, 0.27, 0.13, 0.136],
        [-0.16, 0.25, -0.17, 0.125],
        [0.17, 0.25, -0.16, 0.128],
        [-0.02, 0.19, 0.27, 0.132],
        [0.29, 0.16, 0.02, 0.118],
      ];
      const scX = foliageW / 0.76;
      const scY = foliageH / 0.44;
      for (let i = 0; i < hydSpecs.length; i++) {
        const [hx, hy, hz, rad] = hydSpecs[i];
        const px = hx * scX;
        const py = hy * scY;
        const pz = hz * scX;
        outN.set(px * 0.75, 0.85, pz * 0.75).normalize();
        q.setFromUnitVectors(upV, outN);
        dummy.position.set(px, py, pz);
        dummy.quaternion.copy(q);
        dummy.scale.setScalar(0.92 + rnd() * 0.18);
        dummy.updateMatrix();
        createHydrangeaUmbelParts(rad * scX, hydPal, seed + i * 3.1, blossomParts, dummy.matrix);
      }
    }

    // 4-5 支优雅竖向 3D 薰衣草 / 霜铃花穗增添自然错落轮廓
    const spireCols = theme === 'rose' ? [0xa78bfa, 0xc4b5fd, 0xf9a8d4] : [0x818cf8, 0x93c5fd, 0xe0f2fe];
    for (let spIdx = 0; spIdx < 5; spIdx++) {
      const ang = (spIdx / 5) * Math.PI * 2 + seed * 0.37;
      const dist = foliageW * (0.14 + (spIdx % 2) * 0.14);
      const spH = foliageH * (0.62 + (spIdx % 3) * 0.16);
      const lean = 0.20 + (spIdx % 2) * 0.12;
      const sx = Math.cos(ang) * dist;
      const sz = Math.sin(ang) * dist;
      const stalk = createTaperedVineTubePart([
        new THREE.Vector3(sx, 0.06, sz),
        new THREE.Vector3(sx + Math.cos(ang) * 0.06, spH * 0.55, sz + Math.sin(ang) * 0.06),
        new THREE.Vector3(sx + Math.cos(ang) * lean, spH + 0.12, sz + Math.sin(ang) * lean),
      ], 0.007, 0.003, 7, 5, 0x3b6e3c);
      ivyParts.push(stalk.geo);
      for (let b = 0; b < 5; b++) {
        const bt = 0.42 + (b / 4) * 0.56;
        const bp = stalk.curve.getPointAt(bt);
        const budR = (0.028 - b * 0.0035) * (foliageW / 0.76);
        for (let w = 0; w < 3; w++) {
          const wa = (w / 3) * Math.PI * 2 + b * 0.9;
          const bud = new THREE.OctahedronGeometry(budR, 0);
          bud.scale(0.85, 1.35, 0.85);
          bud.translate(bp.x + Math.cos(wa) * budR * 0.9, bp.y, bp.z + Math.sin(wa) * budR * 0.9);
          tintGeoVertexColors(bud, spireCols[(spIdx + b) % spireCols.length], 0.16);
          blossomParts.push(bud);
        }
      }
    }

    // 4. 5 条自然收尖弧形 3D 常春藤蔓紧密贴合雪瓷卷口与弧腹垂落 + 独立叶脉心形叶（彻底零悬浮绿帘！）
    const ivyLeafHexes = [0x295932, 0x3b7642, 0x4f8e4d, 0x629f58];
    const vineAngles = [Math.PI * 0.5, Math.PI * 0.5 - 0.56, Math.PI * 0.5 + 0.56, Math.PI * 0.5 - 1.15, Math.PI * 0.5 + 1.15];
    const lipLocalY = Math.max(0.05, rimH - soilY);
    for (let v = 0; v < vineAngles.length; v++) {
      const va = vineAngles[v] + (rnd() - 0.5) * 0.14;
      const ca = Math.cos(va);
      const sa = Math.sin(va);
      const drop = vineDrop * (v === 0 ? 1.06 : (v < 3 ? 0.92 : 0.74));
      const swaySide = (v % 2 === 0 ? 1 : -1) * 0.055;
      const tx = -sa;
      const tz = ca;
      const crestR = safeLipOuterR + 0.030;
      const underLipR = Math.max(bellyR + 0.032, safeLipOuterR + 0.018);
      const midBellyR = bellyR + 0.026;
      const lowerWaistR = Math.max(bellyR - 0.055, lipRadius * 0.76);
      const vPts = [
        new THREE.Vector3(ca * lipRadius * 0.52, 0.04, sa * lipRadius * 0.52),
        new THREE.Vector3(ca * (safeLipOuterR * 0.86), lipLocalY + 0.048, sa * (safeLipOuterR * 0.86)),
        new THREE.Vector3(ca * crestR, lipLocalY + 0.028, sa * crestR),
        new THREE.Vector3(ca * underLipR + tx * swaySide * 0.55, lipLocalY - drop * 0.22, sa * underLipR + tz * swaySide * 0.55),
        new THREE.Vector3(ca * midBellyR + tx * swaySide, lipLocalY - drop * 0.52, sa * midBellyR + tz * swaySide),
        new THREE.Vector3(ca * (midBellyR - 0.022) - tx * swaySide * 0.55, lipLocalY - drop * 0.78, sa * (midBellyR - 0.022) - tz * swaySide * 0.55),
        new THREE.Vector3(ca * lowerWaistR + tx * swaySide * 0.32, lipLocalY - drop, sa * lowerWaistR + tz * swaySide * 0.32),
      ];
      const vineTube = createTaperedVineTubePart(vPts, 0.0085, 0.0024, 14, 5, 0x2f5a30);
      ivyParts.push(vineTube.geo);

      const leafCnt = v < 3 ? 11 : 8;
      for (let lf = 1; lf <= leafCnt; lf++) {
        const lt = lf / (leafCnt + 0.4);
        const lp = vineTube.curve.getPointAt(lt);
        const sideSign = lf % 2 === 0 ? 1 : -1;
        const sizeFade = 1.05 - lt * 0.42;
        const leafGeo = createVeinedLeafPart(
          0.088 * sizeFade * (0.9 + rnd() * 0.22),
          0.072 * sizeFade * (0.9 + rnd() * 0.22),
          ivyLeafHexes[(v + lf) % ivyLeafHexes.length]
        );
        // 叶片沿外法线微翘自然摊开，随藤蔓左右交错排布
        dummy.position.set(
          lp.x + tx * sideSign * 0.018 + ca * 0.012,
          lp.y,
          lp.z + tz * sideSign * 0.018 + sa * 0.012
        );
        const yawOut = Math.atan2(ca, sa) + sideSign * (0.48 + rnd() * 0.35);
        dummy.rotation.set(0.55 + lt * 0.32 + (rnd() - 0.5) * 0.24, yawOut, sideSign * (0.18 + rnd() * 0.22));
        dummy.scale.setScalar(1.0);
        dummy.updateMatrix();
        leafGeo.applyMatrix4(dummy.matrix);
        ivyParts.push(leafGeo);
      }
    }

    const blossomGeo = tracker.geo(mergeColoredParts(blossomParts));
    const blossomMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.58,
      metalness: 0.02,
    }));
    if (typeof H.injectGrazingFadeFoliageShader === 'function') {
      H.injectGrazingFadeFoliageShader(blossomMat, {
        grazingFade: false,
        doubleSideSphericalNormal: true,
        sssColor: theme === 'rose' ? 0xffd2de : 0xcbeeff,
        sssStrength: 0.30,
        cacheTag: 'market_urn_blossom',
      });
    }
    const blossomMesh = new THREE.Mesh(blossomGeo, blossomMat);
    blossomMesh.castShadow = true;
    swayGroup.add(blossomMesh);

    const ivyGeo = tracker.geo(mergeColoredParts(ivyParts));
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(ivyGeo, { x: 0, y: 0.0, z: 0 }, {
        upBias: 0.28,
        innerAO: 0.78,
        outerAO: 1.04,
      });
    }
    const ivyMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.72,
      metalness: 0.02,
    }));
    if (typeof H.injectGrazingFadeFoliageShader === 'function') {
      H.injectGrazingFadeFoliageShader(ivyMat, {
        grazingFade: false,
        doubleSideSphericalNormal: true,
        sssColor: 0x9ed88c,
        sssStrength: 0.26,
        cacheTag: 'market_urn_ivy',
      });
    }
    const ivyMesh = new THREE.Mesh(ivyGeo, ivyMat);
    ivyMesh.castShadow = true;
    swayGroup.add(ivyMesh);

    const phase = seed * 0.71;
    arrGroup.update = (elapsed = 0, env = null) => {
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.32;
      if (foliageBush && typeof foliageBush.update === 'function') {
        foliageBush.update(elapsed, env);
      }
      const amp = 0.012 + wind * 0.024;
      swayGroup.rotation.z = Math.sin(elapsed * 1.45 + phase) * amp;
      swayGroup.rotation.x = Math.cos(elapsed * 1.15 + phase) * amp * 0.5;
    };

    return arrGroup;
  }

  /** 建筑构件①b：凹槽雪瓷石柱 + 多级车削柱础 + 精致爱奥尼/科林斯卷草柱头 */
  function buildFlutedColumnWithScrollCapital({
    radiusTop = 0.21,
    radiusBot = 0.25,
    shaftHeight = 5.2,
    flutes = 12,
    mat = porcelainMat,
  }) {
    const cg = new THREE.Group();

    // 1. 多级古典阿提卡车削柱础（Plinth + 双环线脚）
    const basePlinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(radiusBot * 2.75, 0.18, radiusBot * 2.75)),
      carvedPlinthMat
    );
    basePlinth.position.y = 0.09;
    const baseProfile = [
      new THREE.Vector2(radiusBot * 1.38, 0.0),
      new THREE.Vector2(radiusBot * 1.38, 0.08),
      new THREE.Vector2(radiusBot * 1.18, 0.14),
      new THREE.Vector2(radiusBot * 1.24, 0.22),
      new THREE.Vector2(radiusBot * 1.02, 0.28),
    ];
    const atticBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(baseProfile, 24)), mat);
    atticBase.position.y = 0.18;
    cg.add(basePlinth, atticBase);

    // 2. 24 段收分柱身 + 12 道立体凹槽竖棱（高质感石柱光影层次）
    const shaftBaseY = 0.46;
    const shaftMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(radiusTop, radiusBot, shaftHeight, 24)),
      mat
    );
    shaftMesh.position.y = shaftBaseY + shaftHeight * 0.5;
    shaftMesh.castShadow = true;
    shaftMesh.receiveShadow = true;
    cg.add(shaftMesh);

    const fluteH = shaftHeight - 0.18;
    const fluteGeo = tracker.geo(new THREE.CylinderGeometry(radiusTop * 0.095, radiusBot * 0.105, fluteH, 6));
    const rMid = (radiusTop + radiusBot) * 0.5;
    for (let f = 0; f < flutes; f++) {
      const a = (f / flutes) * Math.PI * 2;
      const rib = new THREE.Mesh(fluteGeo, trimStoneMat);
      rib.position.set(Math.cos(a) * (rMid * 0.96), shaftBaseY + shaftHeight * 0.5, Math.sin(a) * (rMid * 0.96));
      cg.add(rib);
    }

    // 3. 精致卷草柱头（淡金颈环 + 倒钟形莲瓣颈座 + 左右对称螺旋卷草涡卷 + 顶板）
    const capY = shaftBaseY + shaftHeight;
    const neckRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radiusTop * 1.06, 0.024, 8, 24)),
      goldMat
    );
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.y = capY + 0.02;

    const bellProfile = [
      new THREE.Vector2(radiusTop * 0.98, 0.0),
      new THREE.Vector2(radiusTop * 1.12, 0.12),
      new THREE.Vector2(radiusTop * 1.38, 0.28),
      new THREE.Vector2(radiusTop * 1.48, 0.34),
    ];
    const bell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellProfile, 24)), mat);
    bell.position.y = capY + 0.02;

    // 四个转角优雅卷草涡卷（Volute Scrolls）
    const voluteGeo = tracker.geo(new THREE.TorusGeometry(radiusTop * 0.38, radiusTop * 0.12, 8, 18));
    const voluteCenterGeo = tracker.geo(new THREE.SphereGeometry(radiusTop * 0.16, 8, 8));
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
      const vol = new THREE.Mesh(voluteGeo, mat);
      vol.position.set(sx * radiusTop * 1.14, capY + 0.24, sz * radiusTop * 0.88);
      vol.rotation.y = sx * sz * 0.36;
      const eye = new THREE.Mesh(voluteCenterGeo, goldMat);
      eye.position.set(sx * radiusTop * 1.14, capY + 0.24, sz * radiusTop * 0.98);
      cg.add(vol, eye);
    });

    // 柱头雕花盖板（Abacus）+ 细淡金嵌边
    const abacus = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(radiusTop * 3.1, 0.12, radiusTop * 3.1)),
      mat
    );
    abacus.position.y = capY + 0.38;
    const abacusTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(radiusTop * 3.22, 0.036, radiusTop * 3.22)),
      goldMat
    );
    abacusTrim.position.y = capY + 0.32;
    cg.add(neckRing, bell, abacus, abacusTrim);

    return cg;
  }

  /** 建筑构件①c：壁挂式锻铁卷草壁灯（贴挂凯旋门洞内侧立面，紧凑 0.24m 悬臂，远离喷泉与红枫、零新增 PointLight！） */
  function buildWallSconce(inwardSign = 1, { armX = 0.24, armZ = 0.16 } = {}) {
    const sg = new THREE.Group();

    // 紧贴门洞内壁的锻铁盾形底座板（法线沿 inwardSign 指向门洞内侧，绝不悬空/埋墙）
    const plate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.44, 0.14)), darkIronMat);
    const plateGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.34, 0.08)), goldMat);
    sg.add(plate, plateGold);

    // 精致紧凑 S 形内挑锻铁卷草托臂（悬臂长度 = 0.24m）
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.08, 0.0),
      new THREE.Vector3(inwardSign * (armX * 0.42), 0.18, armZ * 0.45),
      new THREE.Vector3(inwardSign * (armX * 0.84), 0.14, armZ * 0.85),
      new THREE.Vector3(inwardSign * armX, 0.03, armZ),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.020, 8, false)), darkIronMat);
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.15, 0.0),
      new THREE.Vector3(inwardSign * (armX * 0.34), -0.04, armZ * 0.38),
      new THREE.Vector3(inwardSign * (armX * 0.66), 0.11, armZ * 0.68),
    ]);
    const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 10, 0.014, 6, false)), goldMat);
    sg.add(armMesh, scrollMesh);

    // 悬垂六角镂空玻璃壁灯笼
    const lx = inwardSign * armX;
    const ly = -0.18;
    const lz = armZ;
    const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.165, 0.18, 6)), darkIronMat);
    hood.position.set(lx, ly + 0.22, lz);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), goldMat);
    finial.position.set(lx, ly + 0.33, lz);
    const bottomCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.11, 6)), darkIronMat);
    bottomCap.rotation.x = Math.PI;
    bottomCap.position.set(lx, ly - 0.19, lz);

    const glassGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: new THREE.Color(0xffc864),
      emissiveIntensity: 0.95,
      transparent: true,
      opacity: 0.90,
      roughness: 0.14,
    }));
    const glassBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.088, 0.30, 6)), glassGlowMat);
    glassBody.position.set(lx, ly, lz);
    wallSconceGlowMats.push(glassGlowMat);

    // 6 根精致角肋
    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 5)), darkIronMat);
      rib.position.set(lx + Math.cos(a) * 0.116, ly, lz + Math.sin(a) * 0.116);
      sg.add(rib);
    }

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.(),
      color: 0xffd27a,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(lx, ly, lz);
    halo.scale.set(1.05, 1.05, 1);
    wallSconceHaloMats.push(haloMat);

    sg.add(hood, finial, bottomCap, glassBody, halo);
    return sg;
  }

  /** 建筑构件②：深凹木格窗 + 雕花石窗台 + 两侧敞开立体百叶窗（零扁平贴片！） */
  function buildRecessedTimberWindow({
    width = 1.46,
    height = 1.98,
    glassMat = shopWinMat,
    shutterMat = shutterRoyalBlueMat,
    hasShutters = true,
    hasFlowerBox = true,
    isArched = false,
  }) {
    const wg = new THREE.Group();
    const frameDepth = 0.26;
    const jambT = 0.11;

    // 1. 深凹暗影窗洞退台（让窗玻璃真实沉入墙体凹龛内）
    const recessBox = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width + 0.06, height + 0.06, frameDepth * 0.72)),
      recessShadowMat
    );
    recessBox.position.z = 0.04;
    wg.add(recessBox);

    // 发光窗玻璃坐于凹槽内侧
    const glassPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width - 0.12, height - 0.12)), glassMat);
    glassPane.position.z = 0.145;
    wg.add(glassPane);

    // 2. 外凸深凹木窗套（上下左右四边厚木框 + 十字木格窗棂与细铅条）
    const jambGeo = tracker.geo(new THREE.BoxGeometry(jambT, height + jambT * 1.4, frameDepth));
    [-1, 1].forEach((side) => {
      const jamb = new THREE.Mesh(jambGeo, darkOakMat);
      jamb.position.set(side * (width * 0.5 + jambT * 0.35), 0, frameDepth * 0.45);
      wg.add(jamb);
    });
    const headBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + jambT * 3.1, 0.17, frameDepth + 0.08)), darkOakMat);
    headBeam.position.set(0, height * 0.5 + 0.1, frameDepth * 0.52);
    const sillStone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + jambT * 3.4, 0.16, frameDepth + 0.16)), porcelainMat);
    sillStone.position.set(0, -height * 0.5 - 0.09, frameDepth * 0.62);
    wg.add(headBeam, sillStone);

    // 窗台下双雕花石托架
    [-width * 0.34, width * 0.34].forEach((cx) => {
      const corb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.2, 0.18)), porcelainMat);
      corb.position.set(cx, -height * 0.5 - 0.24, frameDepth * 0.52);
      wg.add(corb);
    });

    // 十字主木格窗棂 + 横向次棂条
    const mullionV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, height - 0.06, 0.08)), oakMat);
    mullionV.position.set(0, 0, 0.18);
    const transomH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.06, 0.068, 0.08)), oakMat);
    transomH.position.set(0, height * 0.14, 0.18);
    const subBarL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.08, 0.036, 0.05)), oakMat);
    subBarL.position.set(0, -height * 0.2, 0.175);
    wg.add(mullionV, transomH, subBarL);

    if (isArched) {
      const hood = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(width * 0.5 + 0.05, 0.085, 8, 18, Math.PI)),
        porcelainMat
      );
      hood.position.set(0, height * 0.5 + 0.06, frameDepth * 0.56);
      wg.add(hood);
    }

    // 3. 左右敞开式立体百叶窗（含木框、倾斜百叶条与锻铁铰链带）
    if (hasShutters) {
      const shW = width * 0.44;
      const shH = height - 0.04;
      const louverGeo = tracker.geo(new THREE.BoxGeometry(shW - 0.09, 0.052, 0.046));
      [-1, 1].forEach((side) => {
        const shPivot = new THREE.Group();
        shPivot.position.set(side * (width * 0.5 + jambT * 0.72), 0, frameDepth * 0.88);
        shPivot.rotation.y = side * -0.32; // 向外优雅微敞

        const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(shW, shH, 0.052)), shutterMat);
        panel.position.x = side * shW * 0.5;
        shPivot.add(panel);

        // 7 片立体倾斜百叶条
        for (let lv = 0; lv < 7; lv++) {
          const ly = -shH * 0.38 + (lv / 6) * (shH * 0.76);
          const slat = new THREE.Mesh(louverGeo, shutterMat);
          slat.position.set(side * shW * 0.5, ly, 0.022);
          slat.rotation.x = 0.34;
          shPivot.add(slat);
        }

        // 上下黑铁折页铰链带
        [-shH * 0.34, shH * 0.34].forEach((hy) => {
          const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(shW * 0.62, 0.045, 0.064)), darkIronMat);
          strap.position.set(side * shW * 0.32, hy, 0.008);
          shPivot.add(strap);
        });
        wg.add(shPivot);
      });
    }

    // 4. 窗台雕花橡木花槽 + 自然起伏暗土 + 柔和立体绿叶团与多色微花簇（彻底替代 5 颗尖刺蓝色乐高锥！）
    if (hasFlowerBox) {
      const fbW = width * 0.88;
      const fbZ = frameDepth + 0.15;
      const fbY = -height * 0.5 + 0.08;
      const fb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fbW, 0.21, 0.24)), oakMat);
      fb.position.set(0, fbY, fbZ);
      const fbLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fbW + 0.06, 0.045, 0.28)), darkOakMat);
      fbLip.position.set(0, fbY + 0.10, fbZ);
      const fbSoil = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(fbW - 0.08, 0.04, 0.18)),
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0x332216, roughness: 0.96 }))
      );
      fbSoil.position.set(0, fbY + 0.105, fbZ);
      wg.add(fb, fbLip, fbSoil);

      // 柔和错落的有机叶丛（6 组平滑微凹凸球冠叶团 + 16 片向前微垂的立体叶脉叶片 + 3 条贴沿 3D 常春藤小蔓，彻底接入体积球面法线与 SSS 透光！）
      const fbLeafParts = [];
      const fbLeafHexes = [0x245538, 0x316d44, 0x458450, 0x5c9b5c];
      for (let m = 0; m < 6; m++) {
        const u = (m / 5) - 0.5;
        const rM = 0.102 + (m % 3) * 0.020;
        const dome = new THREE.SphereGeometry(rM, 12, 8);
        dome.scale(1.36, 0.76 + (m % 2) * 0.16, 0.90);
        dome.translate(u * (fbW * 0.72), fbY + 0.18 + (m % 2) * 0.032, fbZ + (m % 2 === 0 ? 0.02 : -0.01));
        tintGeoVertexColors(dome, fbLeafHexes[m % fbLeafHexes.length], 0.18);
        fbLeafParts.push(dome);
      }
      const fbDummy = new THREE.Object3D();
      for (let lf = 0; lf < 16; lf++) {
        const u = (lf / 15) - 0.5;
        const leaf = createVeinedLeafPart(0.085 + (lf % 3) * 0.018, 0.064 + (lf % 2) * 0.014, fbLeafHexes[(lf + 1) % fbLeafHexes.length]);
        fbDummy.position.set(
          u * (fbW * 0.80),
          fbY + 0.16 + (lf % 3) * 0.035,
          fbZ + 0.08 + (lf % 2) * 0.04
        );
        fbDummy.rotation.set(0.42 + (lf % 3) * 0.24, (u * -0.5) + ((lf % 2 ? 1 : -1) * 0.35), ((lf % 3) - 1) * 0.22);
        fbDummy.scale.setScalar(1.0);
        fbDummy.updateMatrix();
        leaf.applyMatrix4(fbDummy.matrix);
        fbLeafParts.push(leaf);
      }
      // 3 条自然翻过橡木花箱前唇（z = fbZ + 0.14）垂落的 3D 常春藤小枝
      for (let v = 0; v < 3; v++) {
        const vx = (v - 1) * (fbW * 0.30);
        const drop = 0.22 + (v === 1 ? 0.06 : 0.0);
        const swayX = (v === 1 ? 0.03 : (v === 0 ? -0.028 : 0.028));
        const vine = createTaperedVineTubePart([
          new THREE.Vector3(vx, fbY + 0.14, fbZ + 0.04),
          new THREE.Vector3(vx, fbY + 0.155, fbZ + 0.158),
          new THREE.Vector3(vx + swayX, fbY + 0.06, fbZ + 0.168),
          new THREE.Vector3(vx - swayX * 0.4, fbY - drop * 0.55, fbZ + 0.156),
          new THREE.Vector3(vx + swayX * 0.25, fbY - drop, fbZ + 0.146),
        ], 0.0065, 0.0020, 8, 5, 0x2f5a30);
        fbLeafParts.push(vine.geo);
        for (let lv = 1; lv <= 5; lv++) {
          const lt = lv / 5.4;
          const lp = vine.curve.getPointAt(lt);
          const side = lv % 2 === 0 ? 1 : -1;
          const fade = 1.0 - lt * 0.32;
          const vLeaf = createVeinedLeafPart(0.068 * fade, 0.054 * fade, fbLeafHexes[(v + lv) % fbLeafHexes.length]);
          fbDummy.position.set(lp.x + side * 0.014, lp.y, lp.z + 0.012);
          fbDummy.rotation.set(0.66 + lt * 0.28, side * 0.52, side * 0.18);
          fbDummy.scale.setScalar(1.0);
          fbDummy.updateMatrix();
          vLeaf.applyMatrix4(fbDummy.matrix);
          fbLeafParts.push(vLeaf);
        }
      }
      const fbFoliageGeo = tracker.geo(mergeColoredParts(fbLeafParts));
      if (typeof H.applySphericalFoliageNormals === 'function') {
        H.applySphericalFoliageNormals(fbFoliageGeo, { x: 0, y: fbY + 0.14, z: fbZ }, {
          upBias: 0.24,
          innerAO: 0.78,
          outerAO: 1.04,
        });
      }
      const fbFoliageMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.76,
        metalness: 0.02,
      }));
      if (typeof H.injectGrazingFadeFoliageShader === 'function') {
        H.injectGrazingFadeFoliageShader(fbFoliageMat, {
          grazingFade: false,
          doubleSideSphericalNormal: true,
          sssColor: 0x9ed88c,
          sssStrength: 0.26,
          cacheTag: 'market_winbox_foliage',
        });
      }
      wg.add(new THREE.Mesh(fbFoliageGeo, fbFoliageMat));

      // 柔和错落的微型立体花簇（冰蓝、浅紫罗兰、奶白粉与淡金，零尖刺蓝锥！）
      const fbBloomParts = [];
      const fbBloomPal = [0x7dd3fc, 0x93c5fd, 0xfff1f2, 0xc4b5fd, 0xfef08a, 0x60a5fa];
      const fbUmbelDummy = new THREE.Object3D();
      for (let b = 0; b < 11; b++) {
        const u = (b / 10) - 0.5;
        const bx = u * (fbW * 0.78) + Math.sin(b * 2.4) * 0.03;
        const by = fbY + 0.25 + (b % 3) * 0.032 + Math.cos(b * 1.9) * 0.015;
        const bz = fbZ + 0.02 + (b % 2) * 0.055;
        fbUmbelDummy.position.set(bx, by, bz);
        fbUmbelDummy.rotation.set(0.28 + (b % 2) * 0.16, b * 0.9, ((b % 3) - 1) * 0.14);
        fbUmbelDummy.scale.setScalar(0.85 + (b % 3) * 0.16);
        fbUmbelDummy.updateMatrix();
        createHydrangeaUmbelParts(0.042, [
          fbBloomPal[b % fbBloomPal.length],
          fbBloomPal[(b + 2) % fbBloomPal.length],
        ], 41 + b * 2.3, fbBloomParts, fbUmbelDummy.matrix);
      }
      const fbBloomGeo = tracker.geo(mergeColoredParts(fbBloomParts));
      const fbBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.60,
        metalness: 0.02,
      }));
      if (typeof H.injectGrazingFadeFoliageShader === 'function') {
        H.injectGrazingFadeFoliageShader(fbBloomMat, {
          grazingFade: false,
          doubleSideSphericalNormal: true,
          sssColor: 0xdbeeff,
          sssStrength: 0.28,
          cacheTag: 'market_winbox_blossom',
        });
      }
      wg.add(new THREE.Mesh(fbBloomGeo, fbBloomMat));
    }

    return wg;
  }

  /** 建筑构件③：阿尔萨斯面街三角形半木构山墙封堵壁 + 坡瓦双檐 + 吊货滑轮梁 */
  function buildFrontMerchantGable({ spanW = 3.8, riseH = 2.35, depth = 2.15, hasPulley = true, glassMat = shopWinMat }) {
    const gg = new THREE.Group();
    const halfW = spanW * 0.5;
    const pitch = Math.atan2(riseH, halfW);
    const slopeLen = Math.hypot(halfW + 0.34, riseH + 0.28);

    // 1. 完整实体三角形山墙封堵壁（ExtrudeGeometry 向后插入主屋顶，严丝合缝零透光）
    const tri = new THREE.Shape();
    tri.moveTo(-halfW, 0);
    tri.lineTo(halfW, 0);
    tri.lineTo(0, riseH);
    tri.closePath();
    const triGeo = tracker.geo(new THREE.ExtrudeGeometry(tri, { depth, bevelEnabled: false }));
    triGeo.translate(0, 0, -depth);
    const triMesh = new THREE.Mesh(triGeo, gablePlasterMat);
    triMesh.castShadow = true;
    gg.add(triMesh);

    // 2. 山墙正面立体半木构木桁架（水平底梁 + 竖中柱 + 腰横梁 + 两侧八字斜撑）
    const tieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW + 0.18, 0.18, 0.2)), darkOakMat);
    tieBeam.position.set(0, 0.08, 0.06);
    const kingPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, riseH - 0.12, 0.14)), darkOakMat);
    kingPost.position.set(0, riseH * 0.5, 0.05);
    const collarY = riseH * 0.46;
    const collarW = spanW * (1 - collarY / riseH) + 0.06;
    const collarBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(collarW, 0.13, 0.14)), darkOakMat);
    collarBeam.position.set(0, collarY, 0.05);
    gg.add(tieBeam, kingPost, collarBeam);

    [-1, 1].forEach((side) => {
      // 山墙斜撑木方
      const strutLen = Math.hypot(halfW * 0.42, collarY * 0.85);
      const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, strutLen, 0.12)), darkOakMat);
      strut.position.set(side * halfW * 0.36, collarY * 0.48, 0.05);
      strut.rotation.z = side * 0.48;
      gg.add(strut);

      // 左右斜坡石板瓦屋面 + 雕花封檐板（Bargeboard）
      const roofPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen, 0.15, depth + 0.52)), slateRoofMat);
      roofPanel.position.set(side * (halfW * 0.5 + 0.08), riseH * 0.5 + 0.08, -depth * 0.5 + 0.14);
      roofPanel.rotation.z = side * -pitch;
      roofPanel.castShadow = true;
      const barge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen + 0.06, 0.22, 0.11)), darkOakMat);
      barge.position.set(side * (halfW * 0.5 + 0.08), riseH * 0.5 + 0.03, 0.38);
      barge.rotation.z = side * -pitch;
      gg.add(roofPanel, barge);

      // 山墙侧檐外露小椽头（4 根/侧）
      for (let r = 0; r < 4; r++) {
        const rt = (r + 0.4) / 4;
        const rx = side * (halfW + 0.18 - rt * halfW * 0.85);
        const ry = rt * riseH * 0.84 - 0.06;
        const purlin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.11, 0.44)), oakMat);
        purlin.position.set(rx, ry, 0.22);
        gg.add(purlin);
      }
    });

    // 阁楼拱形小木格窗
    const atticRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.92, 0.16)), recessShadowMat);
    atticRecess.position.set(0, riseH * 0.32, 0.03);
    const atticPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.62, 0.78)), glassMat);
    atticPane.position.set(0, riseH * 0.32, 0.12);
    const atticCrossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.82, 0.07)), darkOakMat);
    atticCrossV.position.set(0, riseH * 0.32, 0.14);
    const atticCrossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.05, 0.07)), darkOakMat);
    atticCrossH.position.set(0, riseH * 0.36, 0.14);
    gg.add(atticRecess, atticPane, atticCrossV, atticCrossH);

    // 屋脊尖顶木雕塔刹 + 阿尔萨斯商楼吊货挑梁滑轮
    const ridgeCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.16, depth + 0.54)), goldMat);
    ridgeCap.position.set(0, riseH + 0.2, -depth * 0.5 + 0.14);
    const finial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.78, 6)), goldMat);
    finial.position.set(0, riseH + 0.56, 0.36);
    gg.add(ridgeCap, finial);

    if (hasPulley) {
      const hoistBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.95)), darkOakMat);
      hoistBeam.position.set(0, riseH * 0.76, 0.42);
      const pulleyWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.12, 0.025, 6, 14)), darkIronMat);
      pulleyWheel.rotation.y = Math.PI * 0.5;
      pulleyWheel.position.set(0, riseH * 0.76 - 0.16, 0.78);
      const hookLine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.58, 5)), bronzeMat);
      hookLine.position.set(0, riseH * 0.76 - 0.48, 0.78);
      gg.add(hoistBeam, pulleyWheel, hookLine);
    }

    return gg;
  }

  /** 精雕倒角平砌石隅石几何体（2~3cm 细腻建筑浮雕起伏 + 利落 45° 倒角，彻底消灭厚重突兀的积木方砖！） */
  function makeFlushBeveledQuoinGeo(w, h, d) {
    const sh = new THREE.Shape();
    sh.moveTo(-w * 0.5, -h * 0.5);
    sh.lineTo(w * 0.5, -h * 0.5);
    sh.lineTo(w * 0.5, h * 0.5);
    sh.lineTo(-w * 0.5, h * 0.5);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: d,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
    });
    g.translate(0, 0, -d * 0.5);
    return tracker.geo(g);
  }
  const flushQuoinLongGeo = makeFlushBeveledQuoinGeo(0.24, 0.34, 0.042);
  const flushQuoinShortGeo = makeFlushBeveledQuoinGeo(0.15, 0.34, 0.034);
  const wingEndQuoinLongGeo = makeFlushBeveledQuoinGeo(0.044, 0.34, 0.34);
  const wingEndQuoinShortGeo = makeFlushBeveledQuoinGeo(0.036, 0.34, 0.22);

  // 阳台古典车削宝瓶栏柱共享几何体（彻底升级原直筒圆柱栏杆！）
  const balconyBalusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.058, 0.06),
    new THREE.Vector2(0.038, 0.12),
    new THREE.Vector2(0.068, 0.24),
    new THREE.Vector2(0.062, 0.36),
    new THREE.Vector2(0.034, 0.46),
    new THREE.Vector2(0.052, 0.54),
    new THREE.Vector2(0.052, 0.60),
  ], 14));
  const balconyCorbelShape = new THREE.Shape();
  balconyCorbelShape.moveTo(0, 0);
  balconyCorbelShape.lineTo(0.12, 0);
  balconyCorbelShape.bezierCurveTo(0.16, 0.12, 0.30, 0.18, 0.42, 0.28);
  balconyCorbelShape.lineTo(0.42, 0.36);
  balconyCorbelShape.lineTo(0, 0.36);
  balconyCorbelShape.closePath();
  const balconyCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(balconyCorbelShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.008,
    bevelSegments: 2,
  }));
  balconyCorbelGeo.translate(0, 0, -0.07);
  balconyCorbelGeo.rotateY(-Math.PI * 0.5);

  function buildGothicArcadeWing(startX, bayCount, bayWidth) {
    const wing = new THREE.Group();
    const totalW = bayCount * bayWidth;
    const centerX = startX + totalW * 0.5;
    const isEastWing = startX > 0;
    // 内端贴近凯旋门处精控外挑仅 0.06m（与凯旋门檐口 ±4.825 保持 0.075m 清晰阴影缝零互插！），外端保留经典 0.38m 大挑檐
    const innerPad = 0.06;
    const outerPad = 0.38;
    const trimShift = isEastWing ? (outerPad - innerPad) * 0.5 : -(outerPad - innerPad) * 0.5;
    const asymW = (baseExtra) => totalW + innerPad + Math.min(outerPad, baseExtra);

    // 一层退进式商铺背墙 + 连续厚重石材勒脚（Rusticated Stone Plinth）
    const lowerBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, 4.4, 0.6)), warmStoneMat);
    lowerBack.position.set(centerX, 2.28, -9.3);
    lowerBack.receiveShadow = true;
    const backPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(asymW(0.24), 0.88, 0.86)), rusticPlinthMat);
    backPlinth.position.set(centerX + trimShift * 0.55, 0.48, -9.24);
    backPlinth.receiveShadow = true;
    const backWaterTable = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(asymW(0.30), 0.12, 0.96)), porcelainMat);
    backWaterTable.position.set(centerX + trimShift * 0.68, 0.95, -9.22);
    wing.add(lowerBack, backPlinth, backWaterTable);

    // 二层宏伟阿尔萨斯半木构 + 石砌交替外立面（含微挑出托檐层次）
    const upperWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, 3.85, 2.65)), alsacePlasterMat);
    upperWall.position.set(centerX, 6.45, -8.25);
    upperWall.castShadow = true;
    upperWall.receiveShadow = true;
    wing.add(upperWall);

    // 商廊一层与二层雕花水平檐口线脚 + 半木构外露挑梁（内端精准齐平凯旋门零互插！）
    const corniceMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(asymW(0.28), 0.32, 3.12)), porcelainMat);
    corniceMid.position.set(centerX + trimShift * 0.68, 4.5, -8.14);
    const bressummer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(asymW(0.24), 0.2, 0.26)), darkOakMat);
    bressummer.position.set(centerX + trimShift * 0.56, 4.74, -6.82);
    const upperGirt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(asymW(0.20), 0.16, 0.2)), darkOakMat);
    upperGirt.position.set(centerX + trimShift * 0.46, 8.22, -6.88);
    const corniceTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(asymW(0.36), 0.34, 3.36)), porcelainMat);
    corniceTop.position.set(centerX + trimShift * 0.94, 8.44, -8.12);
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(asymW(0.26), 0.08, 3.16)), goldMat);
    goldBand.position.set(centerX + trimShift * 0.62, 4.66, -8.14);
    wing.add(corniceMid, bressummer, upperGirt, corniceTop, goldBand);

    // 斜坡石板瓦屋顶（严格按 0.72 rad 坡角精密对接山墙封堵壁，内端严守凯旋门净界零互插！）
    const roofPitch = 0.72;
    const halfRun = 2.02;
    const roofRise = halfRun * Math.tan(roofPitch);
    const slopeLen = Math.hypot(halfRun, roofRise) + 0.16;
    const eavesY = 8.56;
    const ridgeY = eavesY + roofRise;

    const slopeGeo = tracker.geo(new THREE.BoxGeometry(asymW(0.38), 0.16, slopeLen));
    const frontSlope = new THREE.Mesh(slopeGeo, slateRoofMat);
    frontSlope.position.set(centerX + trimShift, eavesY + roofRise * 0.5, -8.25 + halfRun * 0.5);
    frontSlope.rotation.x = roofPitch;
    frontSlope.castShadow = true;
    const backSlope = new THREE.Mesh(slopeGeo, slateRoofMat);
    backSlope.position.set(centerX + trimShift, eavesY + roofRise * 0.5, -8.25 - halfRun * 0.5);
    backSlope.rotation.x = -roofPitch;
    wing.add(frontSlope, backSlope);

    // 外露屋檐椽头（沿前檐每 0.48m 排布倾斜木雕椽头 + 铜质排水檐沟）
    const rafterCount = Math.max(8, Math.floor(totalW / 0.48));
    const rafterGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.14, 0.76));
    const rafterInst = new THREE.InstancedMesh(rafterGeo, darkOakMat, rafterCount + 1);
    const rDummy = new THREE.Object3D();
    for (let r = 0; r <= rafterCount; r++) {
      const rx = startX + (r / rafterCount) * totalW;
      rDummy.position.set(rx, eavesY + 0.22, -8.25 + halfRun - 0.34);
      rDummy.rotation.set(roofPitch, 0, 0);
      rDummy.updateMatrix();
      rafterInst.setMatrixAt(r, rDummy.matrix);
    }
    rafterInst.instanceMatrix.needsUpdate = true;
    wing.add(rafterInst);

    // 檐口青铜排水槽（配挂钩）
    const gutter = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.085, 0.085, asymW(0.36), 8, 1, true, 0, Math.PI)),
      copperGutterMat
    );
    gutter.rotation.z = Math.PI * 0.5;
    gutter.rotation.x = Math.PI;
    gutter.position.set(centerX + trimShift * 0.94, eavesY - 0.04, -8.25 + halfRun + 0.04);
    wing.add(gutter);

    // 商廊两翼两端【完整三角形山墙封堵壁】（配半木构斜撑与封檐板，严密封堵零透光）
    const endGableHalf = halfRun - 0.08;
    const endGableShape = new THREE.Shape();
    endGableShape.moveTo(-endGableHalf, 0);
    endGableShape.lineTo(endGableHalf, 0);
    endGableShape.lineTo(0, roofRise - 0.04);
    endGableShape.closePath();
    const endGableGeo = tracker.geo(new THREE.ExtrudeGeometry(endGableShape, { depth: 0.34, bevelEnabled: false }));
    [startX - 0.02, startX + totalW - 0.32].forEach((gx, idx) => {
      const gable = new THREE.Mesh(endGableGeo, gablePlasterMat);
      gable.rotation.y = Math.PI * 0.5;
      gable.position.set(gx, eavesY - 0.02, -8.25);
      gable.castShadow = true;
      wing.add(gable);

      // 端面山墙立体木桁架立柱与斜撑
      const faceX = idx === 0 ? gx - 0.02 : gx + 0.36;
      const kp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, roofRise - 0.1, 0.15)), darkOakMat);
      kp.position.set(faceX, eavesY + (roofRise - 0.1) * 0.5, -8.25);
      const cb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.14, endGableHalf * 1.1)), darkOakMat);
      cb.position.set(faceX, eavesY + roofRise * 0.45, -8.25);
      wing.add(kp, cb);

      // 外端墙转角精雕倒角平砌石隅石（仅 2~3cm 优雅浅浮雕，彻底取代厚重凸出积木方块！）
      const isArchInnerEnd = (!isEastWing && idx === 1) || (isEastWing && idx === 0);
      if (!isArchInnerEnd) {
        const edgeX = idx === 0 ? startX - 0.012 : startX + totalW + 0.012;
        for (let q = 0; q < 8; q++) {
          const isLong = q % 2 === 0;
          const quoin = new THREE.Mesh(isLong ? wingEndQuoinLongGeo : wingEndQuoinShortGeo, porcelainMat);
          quoin.position.set(edgeX, 4.94 + q * 0.42, -7.08 + (isLong ? 0.05 : -0.01));
          wing.add(quoin);
        }
      }
    });

    // 屋脊金色装饰嵴线与两侧屋脊饰球
    const ridge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(asymW(0.38), 0.2, 0.22)), goldMat);
    ridge.position.set(centerX + trimShift, ridgeY + 0.06, -8.25);
    wing.add(ridge);

    // 逐跨构建石材勒脚墩柱、立体石拱券+拱心石、半木构斜撑、深凹木格百叶窗、面街三角山墙与老虎窗
    for (let i = 0; i <= bayCount; i++) {
      const px = startX + i * bayWidth;
      const isInnerEdge = (!isEastWing && i === bayCount) || (isEastWing && i === 0);

      // 精雕凹槽雪瓷廊柱 + 阶梯石材勒脚 + 卷草柱头
      const arcadeCol = buildFlutedColumnWithScrollCapital({
        radiusTop: 0.26,
        radiusBot: 0.30,
        shaftHeight: 3.46,
        flutes: 12,
        mat: porcelainMat,
      });
      arcadeCol.position.set(px, 0.12, -6.82);

      // 精雕 S 形卷草牛腿木托架（严密咬合坐落于柱头盖板 y=4.44 与二层横梁 bressummer y=4.74 之间，彻底消灭悬空斜木块！）
      const corbelShape = new THREE.Shape();
      corbelShape.moveTo(0.0, 0.0);
      corbelShape.lineTo(0.14, 0.0);
      corbelShape.bezierCurveTo(0.15, 0.12, 0.25, 0.14, 0.27, 0.24);
      corbelShape.bezierCurveTo(0.29, 0.30, 0.31, 0.34, 0.31, 0.38);
      corbelShape.lineTo(0.0, 0.38);
      corbelShape.closePath();
      const corbelGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 2,
      }));
      corbelGeo.translate(0, 0, -0.09);
      corbelGeo.rotateY(-Math.PI * 0.5); // 令卷草轮廓沿 +Z 优雅承托挑檐
      const corbelGroup = new THREE.Group();
      corbelGroup.position.set(px, 4.38, -6.86);
      const corbelBody = new THREE.Mesh(corbelGeo, darkOakMat);
      corbelBody.castShadow = true;
      const corbelCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.06, 0.36)), darkOakMat);
      corbelCap.position.set(0, 0.38, 0.16);
      const corbelScrollEye = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.22, 10)), goldMat);
      corbelScrollEye.rotation.z = Math.PI * 0.5;
      corbelScrollEye.position.set(0, 0.26, 0.24);
      corbelGroup.add(corbelBody, corbelCap, corbelScrollEye);
      wing.add(arcadeCol, corbelGroup);

      // 二层粗壮竖向半木构立柱（紧邻凯旋门最内侧立柱向外错层 >= 0.06m 且 Z 错层，100% 根治共面斑马 Z-fighting！）
      const upperPostX = isInnerEdge ? px + (isEastWing ? 0.06 : -0.06) : px;
      const upperPostZ = isInnerEdge ? -6.81 : -6.86;
      const upperPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 3.68, 0.22)), darkOakMat);
      upperPost.position.set(upperPostX, 6.45, upperPostZ);
      wing.add(upperPost);

      // 屋檐顶冠石尖顶小塔（最内侧微外移避免与凯旋门檐口相切）
      const pinX = isInnerEdge ? px + (isEastWing ? 0.08 : -0.08) : px;
      const pinnacle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 1.25, 6)), porcelainMat);
      pinnacle.position.set(pinX, 9.22, -6.76);
      const fin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.085, 8, 8)), goldMat);
      fin.position.set(pinX, 9.92, -6.76);
      wing.add(pinnacle, fin);

      if (i < bayCount) {
        const bx = px + bayWidth * 0.5;

        // 一层【立体石拱券 + 实心雕刻雪瓷拱心石】
        const arcadeArch = buildStoneVoussoirArch({
          radius: bayWidth * 0.43,
          depth: 0.54,
          voussoirCount: 11,
          archThick: 0.30,
          mat: porcelainMat,
        });
        arcadeArch.position.set(bx, 2.74, -6.82);
        wing.add(arcadeArch);

        // 拱廊内退进式深邃暖暗室内渐变大格子橱窗（带横竖木格棂与室内微光层次，告别平涂感！）
        const shopRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bayWidth * 0.66, 2.42, 0.22)), recessShadowMat);
        shopRecess.position.set(bx, 2.02, -9.06);
        const shopWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bayWidth * 0.6, 2.28)), groundShopWinMat);
        shopWin.position.set(bx, 2.02, -8.94);
        const shopFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bayWidth * 0.72, 0.22, 0.28)), darkOakMat);
        shopFrame.position.set(bx, 3.24, -8.9);
        const shopSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bayWidth * 0.7, 0.14, 0.3)), porcelainMat);
        shopSill.position.set(bx, 0.88, -8.9);
        // 橱窗立体纵横木格棂
        for (let m = -1; m <= 1; m++) {
          const mv = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 2.26, 0.06)), darkOakMat);
          mv.position.set(bx + m * (bayWidth * 0.18), 2.02, -8.91);
          wing.add(mv);
        }
        for (const hy of [1.62, 2.42]) {
          const mh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bayWidth * 0.60, 0.055, 0.055)), darkOakMat);
          mh.position.set(bx, hy, -8.91);
          wing.add(mh);
        }
        wing.add(shopRecess, shopWin, shopFrame, shopSill);

        // 二层阿尔萨斯半木构斜撑木桁架（左右对称斜撑 + 腰横木）
        const midRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bayWidth - 0.2, 0.14, 0.14)), darkOakMat);
        midRail.position.set(bx, 5.45, -6.9);
        wing.add(midRail);
        [-1, 1].forEach((side) => {
          const diag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 1.32, 0.14)), darkOakMat);
          diag.position.set(bx + side * (bayWidth * 0.37), 7.55, -6.88);
          diag.rotation.z = side * 0.56;
          const lowerDiag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.92, 0.13)), darkOakMat);
          lowerDiag.position.set(bx + side * (bayWidth * 0.38), 5.12, -6.88);
          lowerDiag.rotation.z = side * -0.52;
          wing.add(diag, lowerDiag);
        });

        // 二层【深凹木格窗 + 敞开立体百叶窗】 + 雕花石栏阳台
        const uWinMat = (i % 2 === 0) ? shopWinMat : coldWinMat;
        const shMat = ((i + (isEastWing ? 1 : 0)) % 2 === 0) ? shutterRoyalBlueMat : shutterTealMat;
        const timberWin = buildRecessedTimberWindow({
          width: 1.54,
          height: 2.02,
          glassMat: uWinMat,
          shutterMat: shMat,
          hasShutters: true,
          hasFlowerBox: i % 2 === 1,
          isArched: i % 2 === 0,
        });
        timberWin.position.set(bx, 6.52, -6.95);
        wing.add(timberWin);

        // 二层雕花石栏阳台（下方配 3 座 S 卷石牛腿托架 + 阶梯压顶栏板 + 车削雪瓷宝瓶栏柱 + 鎏金细线）
        const balconyFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 0.14, 0.74)), porcelainMat);
        balconyFloor.position.set(bx, 4.93, -6.58);
        const balconyFloorSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.36, 0.07, 0.64)), trimStoneMat);
        balconyFloorSub.position.set(bx, 4.83, -6.62);
        const balconyRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.50, 0.10, 0.16)), porcelainMat);
        balconyRail.position.set(bx, 5.65, -6.28);
        const balconyGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.46, 0.026, 0.17)), goldMat);
        balconyGold.position.set(bx, 5.59, -6.28);
        wing.add(balconyFloor, balconyFloorSub, balconyRail, balconyGold);
        [-0.92, 0, 0.92].forEach((cx) => {
          const bCorbel = new THREE.Mesh(balconyCorbelGeo, porcelainMat);
          bCorbel.position.set(bx + cx, 4.48, -6.86);
          wing.add(bCorbel);
        });
        [-1.16, 1.16].forEach((ex) => {
          const endPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.66, 0.18)), porcelainMat);
          endPier.position.set(bx + ex, 5.30, -6.28);
          const endBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 10, 8)), goldMat);
          endBall.position.set(bx + ex, 5.75, -6.28);
          wing.add(endPier, endBall);
        });

        // 阳台古典车削雪瓷宝瓶栏柱群（5 根精雕宝瓶柱）
        for (let b = -2; b <= 2; b++) {
          const bal = new THREE.Mesh(balconyBalusterGeo, porcelainMat);
          bal.position.set(bx + b * 0.44, 5.00, -6.28);
          wing.add(bal);
        }

        // 交替设置【面街阿尔萨斯三角山墙】与【尖顶木构老虎窗】，塑造圣米歇尔山错落屋顶天际线！
        const isMerchantGable = isEastWing ? (i % 2 === 1) : (i % 2 === 0);
        if (isMerchantGable) {
          const mGable = buildFrontMerchantGable({
            spanW: bayWidth * 0.84,
            riseH: 2.48,
            depth: 2.35,
            hasPulley: true,
            glassMat: uWinMat,
          });
          mGable.position.set(bx, 8.48, -6.82);
          wing.add(mGable);
        } else {
          // 精雕双坡三角山墙老虎窗（含实体三角山墙壁、斜坡蓝瓦、外露小椽头与木格窗）
          const dormGroup = new THREE.Group();
          dormGroup.position.set(bx, 8.95, -7.12);
          const dormBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 1.12, 1.18)), gablePlasterMat);
          dormBody.position.set(0, 0.56, -0.35);
          const dormTri = new THREE.Shape();
          dormTri.moveTo(-0.74, 0);
          dormTri.lineTo(0.74, 0);
          dormTri.lineTo(0, 0.78);
          dormTri.closePath();
          const dormGable = new THREE.Mesh(
            tracker.geo(new THREE.ExtrudeGeometry(dormTri, { depth: 1.24, bevelEnabled: false })),
            gablePlasterMat
          );
          dormGable.position.set(0, 1.12, -0.96);
          const dormPitch = Math.atan2(0.78, 0.74);
          const dormSlopeLen = Math.hypot(0.88, 0.88);
          [-1, 1].forEach((side) => {
            const ds = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dormSlopeLen, 0.1, 1.48)), slateRoofMat);
            ds.position.set(side * 0.42, 1.5, -0.28);
            ds.rotation.z = side * -dormPitch;
            const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 1.16, 0.11)), darkOakMat);
            post.position.set(side * 0.62, 0.56, 0.24);
            dormGroup.add(ds, post);
          });
          const dormWinRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.84, 0.14)), recessShadowMat);
          dormWinRecess.position.set(0, 0.58, 0.21);
          const dormWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.72, 0.74)), shopWinMat);
          dormWin.position.set(0, 0.58, 0.29);
          const dormCrossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.76, 0.06)), darkOakMat);
          dormCrossV.position.set(0, 0.58, 0.31);
          const dormCrossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.045, 0.06)), darkOakMat);
          dormCrossH.position.set(0, 0.58, 0.31);
          const dormFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06, 0.42, 5)), goldMat);
          dormFinial.position.set(0, 2.08, 0.38);
          dormGroup.add(dormBody, dormGable, dormWinRecess, dormWin, dormCrossV, dormCrossH, dormFinial);
          wing.add(dormGroup);
        }

        // 悬垂王都金蓝皇家商会燕尾锦旗（接入正版 banner_royal_capital；前移至 z=-6.34 位于拱心石最外线脚 -6.370 前方 +0.03m 零嵌入，并补实心锻铁墙锚托臂直锚二层实墙！）
        const bPivot = new THREE.Group();
        bPivot.position.set(bx, 4.66, -6.34);
        const royalBannerTex = worldTex?.heraldryTexture?.('banner_royal_capital') || null;
        if (typeof H.createHeraldicBannerMesh === 'function') {
          const royalBanner = H.createHeraldicBannerMesh(tracker, {
            textureKey: 'banner_royal_capital',
            width: 1.02,
            height: 1.72,
            hemStyle: 'swallowtail',
            pleats: 3,
            foldDepth: 0.042,
            withRod: true,
            withFringe: true,
            withBrackets: true,
            anchor: 'top',
          });
          bPivot.add(royalBanner);
          [-0.45, 0.45].forEach((ax) => {
            const bracketArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.046, 0.046, 0.42)), darkIronMat);
            bracketArm.position.set(ax, 0.032, -0.22);
            const wallPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.032, 10)), goldMat);
            wallPlate.rotation.x = Math.PI * 0.5;
            wallPlate.position.set(ax, 0.032, -0.42);
            bPivot.add(bracketArm, wallPlate);
          });
          wing.add(bPivot);
          hangingBanners.push({ pivot: bPivot, banner: royalBanner, phase: bx * 0.45 });
        } else {
          const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 6)), goldMat);
          pole.rotation.z = Math.PI * 0.5;
          bPivot.add(pole);
          [-0.48, 0.48].forEach((ax) => {
            const bracketArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.046, 0.046, 0.42)), darkIronMat);
            bracketArm.position.set(ax, 0, -0.22);
            bPivot.add(bracketArm);
          });
          const bTex = royalBannerTex || (((i + (isEastWing ? 1 : 0)) % 2 === 0) ? bannerTex0 : bannerTex1);
          const bMat = tracker.mat(new THREE.MeshStandardMaterial({
            map: bTex,
            transparent: true,
            alphaTest: 0.15,
            side: THREE.DoubleSide,
            roughness: 0.65,
            metalness: 0.12,
          }));
          const bCloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.04, 1.76, 4, 8)), bMat);
          bCloth.position.y = -0.90;
          bPivot.add(bCloth);
          wing.add(bPivot);
          hangingBanners.push({ pivot: bPivot, banner: null, phase: bx * 0.45 });
        }
      }
    }

    return wing;
  }

  group.add(buildGothicArcadeWing(-23.66, 4, 4.6));
  group.add(buildGothicArcadeWing(5.26, 4, 4.6));

  // 1.55 沿街商廊悬挑商铺招牌与配套悬挑铁架已按全局无牌匾规范彻底移除；保留西外跨肉馅饼屋暖香橱窗陈列台（精退至拱廊下 x=-11.45, z=-6.48 彻底避开魔晶亭屋檐，并升级阶梯石脚与角壁柱！）
  {
    const pieDisplay = new THREE.Group();
    pieDisplay.name = 'market_pie_window_counter';
    pieDisplay.position.set(-11.45, 0.12, -6.48);
    const piePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.09, 0.72)), carvedPlinthMat);
    piePlinth.position.y = 0.045;
    piePlinth.receiveShadow = true;
    const pieCounterBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.68, 0.62)), oakMat);
    pieCounterBase.position.y = 0.43;
    pieCounterBase.castShadow = true;
    pieCounterBase.receiveShadow = true;
    const pieApronTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 0.036, 0.68)), goldMat);
    pieApronTrim.position.y = 0.75;
    const pieCounterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.075, 0.74)), darkOakMat);
    pieCounterTop.position.y = 0.805;
    [[-0.74, -0.30], [0.74, -0.30], [-0.74, 0.30], [0.74, 0.30]].forEach(([px, pz]) => {
      const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.68, 0.085)), darkOakMat);
      pil.position.set(px, 0.43, pz);
      pieDisplay.add(pil);
    });
    [-0.44, 0.44].forEach((px) => {
      const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.44, 0.025)), darkOakMat);
      panel.position.set(px, 0.43, 0.315);
      pieDisplay.add(panel);
    });
    const pieClothMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7efe0,
      roughness: 0.76,
    }));
    const pieRunnerMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9f1239,
      roughness: 0.70,
    }));
    const pieCloth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.02, 0.68)), pieClothMat);
    pieCloth.position.y = 0.85;
    const pieRunner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.024, 0.76)), pieRunnerMat);
    pieRunner.position.set(0, 0.852, 0.04);
    const pieFrontApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.34, 0.02)), pieRunnerMat);
    pieFrontApron.position.set(0, 0.68, 0.38);
    pieDisplay.add(piePlinth, pieCounterBase, pieApronTrim, pieCounterTop, pieCloth, pieRunner, pieFrontApron);

    // 两枚刚出炉的金黄酥皮格子肉馅饼（陶瓷荷叶边烤盘 + 立体编织金黄酥壳）
    const pieCrustMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd98a36, roughness: 0.48, metalness: 0.04 }));
    const pieLatticeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbe6d22, roughness: 0.42 }));
    [-0.42, 0.36].forEach((px, pi) => {
      const dish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.18, 0.08, 18)), porcelainMat);
      dish.position.set(px, 0.90, 0.04);
      const crust = new THREE.Mesh(
        tracker.geo(new THREE.SphereGeometry(0.215, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.46)),
        pieCrustMat
      );
      crust.scale.set(1.0, 0.42, 1.0);
      crust.position.set(px, 0.92, 0.04);
      const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.026, 8, 20)), pieLatticeMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(px, 0.945, 0.04);
      pieDisplay.add(dish, crust, rim);
      for (let lt = -1; lt <= 1; lt++) {
        const stripA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.016, 0.028)), pieLatticeMat);
        stripA.position.set(px, 0.99, 0.04 + lt * 0.07);
        stripA.rotation.y = pi * 0.25;
        const stripB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.016, 0.34)), pieLatticeMat);
        stripB.position.set(px + lt * 0.07, 0.992, 0.04);
        stripB.rotation.y = pi * 0.25;
        pieDisplay.add(stripA, stripB);
      }
    });
    group.add(pieDisplay);
  }

  // 1.6 中央气宇轩昂的【王都凯旋双拱门】（x: 0, z: -6.65，立体双层石拱券 + 巨型拱心石 + 桶形拱肋）
  const triumphArch = new THREE.Group();
  triumphArch.position.set(0, 0, -6.65);

  // 左右主巨型墩柱（留出 4.4m 宽宏伟穿廊门洞，加装阶梯石材勒脚与交替石隅石）
  [-3.25, 3.25].forEach((px) => {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 7.6, 2.5)), porcelainMat);
    pier.position.set(px, 3.8, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    const baseLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.56, 2.94)), carvedPlinthMat);
    baseLower.position.set(px, 0.28, 0);
    const baseUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.4, 0.28, 2.76)), porcelainMat);
    baseUpper.position.set(px, 0.7, 0);
    triumphArch.add(pier, baseLower, baseUpper);

    // 巨墩转角精雕倒角平砌石隅石（紧贴巨墩立面 2cm 细腻浅浮雕 + 45° 倒角，彻底消灭乐高凸出方块！）
    [-1, 1].forEach((sideSign) => {
      for (let q = 0; q < 10; q++) {
        const isLong = q % 2 === 0;
        const bw = isLong ? 0.24 : 0.15;
        const quoin = new THREE.Mesh(isLong ? flushQuoinLongGeo : flushQuoinShortGeo, trimStoneMat);
        quoin.position.set(px + sideSign * (1.075 - bw * 0.5 + 0.014), 1.15 + q * 0.60, 1.245);
        triumphArch.add(quoin);
      }
    });

    // 每座巨墩前立一对精雕凹槽科林斯圆柱（凹槽柱身 + 卷草涡卷柱头 + 多级柱础）
    [-0.68, 0.68].forEach((cx) => {
      const flutedCol = buildFlutedColumnWithScrollCapital({
        radiusTop: 0.19,
        radiusBot: 0.23,
        shaftHeight: 5.28,
        flutes: 12,
        mat: porcelainMat,
      });
      flutedCol.position.set(px + cx, 0.78, 1.34);
      triumphArch.add(flutedCol);
    });

    // 凯旋门洞内侧立面壁挂式锻铁卷草壁灯（精准位于起拱线 y=3.74 以下，零拱券干涉！）
    const sideSign = px < 0 ? -1 : 1;
    const inwardSign = -sideSign;
    const sconce = buildWallSconce(inwardSign, { armX: 0.24, armZ: 0.16 });
    sconce.position.set(sideSign * 2.055, 3.30, 1.16);
    triumphArch.add(sconce);

    // 墩柱深凹哥特高拱彩绘花窗（真实上弧下直 ShapeGeometry 严密填满 nicheArch 内弧，零黑缝、零白洞、1:2.5 精致玫瑰彩玻！）
    const archWinHalfW = 0.45;
    const archWinBotY = -2.20; // 相对起拱线 y = 4.94 → 底部 y = 2.74（严丝合缝坐落窗台）
    const archBackShape = new THREE.Shape();
    archBackShape.moveTo(-archWinHalfW - 0.03, archWinBotY - 0.02);
    archBackShape.lineTo(archWinHalfW + 0.03, archWinBotY - 0.02);
    archBackShape.lineTo(archWinHalfW + 0.03, 0);
    archBackShape.absarc(0, 0, archWinHalfW + 0.03, 0, Math.PI, false);
    archBackShape.closePath();
    const nicheBackGeo = tracker.geo(new THREE.ExtrudeGeometry(archBackShape, { depth: 0.18, bevelEnabled: false }));
    const nicheBack = new THREE.Mesh(nicheBackGeo, recessShadowMat);
    nicheBack.position.set(px, 4.94, 1.11);

    const archGlassShape = new THREE.Shape();
    archGlassShape.moveTo(-archWinHalfW, archWinBotY);
    archGlassShape.lineTo(archWinHalfW, archWinBotY);
    archGlassShape.lineTo(archWinHalfW, 0);
    archGlassShape.absarc(0, 0, archWinHalfW, 0, Math.PI, false);
    archGlassShape.closePath();
    const nicheWinGeo = tracker.geo(new THREE.ShapeGeometry(archGlassShape, 24));
    const nwPos = nicheWinGeo.attributes.position;
    const nwUv = nicheWinGeo.attributes.uv;
    const totalWinH = archWinHalfW - archWinBotY; // 0.45 - (-2.20) = 2.65
    for (let vi = 0; vi < nwPos.count; vi++) {
      const u = (nwPos.getX(vi) + archWinHalfW) / (archWinHalfW * 2);
      const v = (nwPos.getY(vi) - archWinBotY) / totalWinH;
      nwUv.setXY(vi, u, v);
    }
    nwUv.needsUpdate = true;
    const nicheWin = new THREE.Mesh(nicheWinGeo, triumphWinMat);
    nicheWin.position.set(px, 4.94, 1.295);

    // 左右立体石窗框与通顶精致哥特石窗棂 + 上拱石雕玫瑰环
    [-0.47, 0.47].forEach((jx) => {
      const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 2.26, 0.22)), porcelainMat);
      jamb.position.set(px + jx, 3.85, 1.30);
      triumphArch.add(jamb);
    });
    const nicheMullionV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 2.08, 0.08)), porcelainMat);
    nicheMullionV.position.set(px, 3.78, 1.33);
    const nicheTransomH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.052, 0.08)), porcelainMat);
    nicheTransomH.position.set(px, 4.30, 1.33);
    const nicheTransomLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.046, 0.075)), porcelainMat);
    nicheTransomLow.position.set(px, 3.52, 1.33);
    const nicheRosetteRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.022, 8, 24)), porcelainMat);
    nicheRosetteRing.position.set(px, 5.02, 1.335);

    // 立体双层挑出雪瓷石窗台 + 左右雕花牛腿石托座
    const nicheSillTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.14, 0.42)), porcelainMat);
    nicheSillTop.position.set(px, 2.68, 1.38);
    const nicheSillSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.10, 0.32)), trimStoneMat);
    nicheSillSub.position.set(px, 2.57, 1.34);
    [-0.40, 0.40].forEach((cx) => {
      const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.24, 0.28)), porcelainMat);
      corbel.position.set(px + cx, 2.42, 1.32);
      triumphArch.add(corbel);
    });
    const nicheArch = buildStoneVoussoirArch({
      radius: 0.47,
      depth: 0.24,
      voussoirCount: 9,
      archThick: 0.15,
      mat: porcelainMat,
    });
    nicheArch.position.set(px, 4.94, 1.31);
    triumphArch.add(
      nicheBack,
      nicheWin,
      nicheMullionV,
      nicheTransomH,
      nicheTransomLow,
      nicheRosetteRing,
      nicheSillTop,
      nicheSillSub,
      nicheArch
    );
  });

  // 中央凯旋门【前后双层立体石拱券 + 实心拱肩墙 + 实心雕刻拱心石 + 穿廊桶形石拱肋 + 皇家主徽 crest_royal_capital】
  const mainArchSpringY = 3.74;
  const mainArchR = 2.16;

  // 拱肩实心雪瓷石墙（ExtrudeGeometry 下弧拱洞切口，完美填充圆拱与水平额枋间三角空隙且绝不封堵门洞！）
  const spandrelShape = new THREE.Shape();
  spandrelShape.moveTo(-2.22, 0.0);
  spandrelShape.lineTo(-2.14, 0.0);
  spandrelShape.absarc(0, 0, 2.14, Math.PI, 0, true);
  spandrelShape.lineTo(2.22, 0.0);
  spandrelShape.lineTo(2.22, 2.38);
  spandrelShape.lineTo(-2.22, 2.38);
  spandrelShape.closePath();
  const spandrelGeo = tracker.geo(new THREE.ExtrudeGeometry(spandrelShape, {
    depth: 2.46,
    bevelEnabled: false,
    curveSegments: 32,
  }));
  spandrelGeo.translate(0, 0, -1.23);
  const archSpandrel = new THREE.Mesh(spandrelGeo, porcelainMat);
  archSpandrel.position.set(0, mainArchSpringY, 0);
  archSpandrel.castShadow = true;
  archSpandrel.receiveShadow = true;

  // 上层古典额枋与阁楼墙面（y = 6.06 .. 8.42，额枋线脚精准收口在拱心石顶帽 y=6.25 之上，零穿模托起皇家主徽 y = 6.85！）
  const archSpanTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.0, 2.36, 2.68)), porcelainMat);
  archSpanTop.position.set(0, 7.24, 0);
  archSpanTop.castShadow = true;
  archSpanTop.receiveShadow = true;
  const archFriezeTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.18, 0.14, 2.92)), trimStoneMat);
  archFriezeTrim.position.set(0, 6.22, 0.04);

  const frontMainVoussoir = buildStoneVoussoirArch({
    radius: mainArchR,
    depth: 0.56,
    voussoirCount: 15,
    archThick: 0.30,
    mat: porcelainMat,
  });
  frontMainVoussoir.position.set(0, mainArchSpringY, 1.14);

  const rearMainVoussoir = buildStoneVoussoirArch({
    radius: mainArchR,
    depth: 0.54,
    voussoirCount: 13,
    archThick: 0.30,
    mat: porcelainMat,
  });
  rearMainVoussoir.position.set(0, mainArchSpringY, -1.10);

  // 穿廊内部 3 道石雕拱顶横肋（增加穿洞立体结构感）
  [-0.55, 0.0, 0.55].forEach((rz) => {
    const vaultRib = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(mainArchR - 0.08, 0.13, 8, 28, Math.PI)),
      trimStoneMat
    );
    vaultRib.position.set(0, mainArchSpringY, rz);
    triumphArch.add(vaultRib);
  });

  const archCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.65, 0.42, 3.18)), porcelainMat);
  archCornice.position.set(0, 8.58, 0);
  // 檐口下方齿饰线脚（Dentil Moulding）
  for (let d = -10; d <= 10; d++) {
    const dentil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.16, 0.24)), trimStoneMat);
    dentil.position.set(d * 0.43, 8.30, 1.44);
    triumphArch.add(dentil);
  }
  triumphArch.add(archSpandrel, archSpanTop, archFriezeTrim, frontMainVoussoir, rearMainVoussoir, archCornice);

  // 凯旋门顶冠牌匾框已按全局无牌匾规范彻底移除，保留纯净雪瓷石拱额枋与哥特蓝瓦三尖塔

  // 凯旋门顶冠三座哥特蓝瓦尖顶塔（带石鼓座与鎏金脊线）
  [[-3.2, 9.85, 0.74, 2.35], [0, 10.55, 1.12, 3.45], [3.2, 9.85, 0.74, 2.35]].forEach(([tx, ty, r, h]) => {
    const drum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r * 0.88, r * 0.94, 0.42, 6)), porcelainMat);
    drum.position.set(tx, ty - h * 0.5 - 0.16, 0);
    const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(r, h, 6)), slateRoofMat);
    spire.position.set(tx, ty, 0);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 8, 8)), goldMat);
    finial.position.set(tx, ty + h * 0.5 + 0.12, 0);
    triumphArch.add(drum, spire, finial);
  });

  // 凯旋拱门主暖光 PointLight #1（白天严格压至 0.12 杜绝烧白，暮夜温润点亮）
  const archLight = new THREE.PointLight(0xffd28a, 0.12, 14, 1.9);
  archLight.position.set(0, 4.4, 1.6);
  triumphArch.add(archLight);
  group.add(triumphArch);

  // 1.65 拱门尽头【白色石质河岸宝瓶栏杆与岸边石柱花箱】（z = -12.35，彻底消灭“石板断崖硬贴河水图”！）
  const riverParapetGroup = new THREE.Group();
  riverParapetGroup.position.set(0, 0, -12.35);

  // 河岸雪瓷石砌挡水堤壁 + 多级压顶石条（向下自然没入运河远景）
  const quayWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.0, 2.2, 0.62)), carvedPlinthMat);
  quayWall.position.set(0, -1.06, -0.18);
  const quayCurbBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.2, 0.24, 0.68)), porcelainMat);
  quayCurbBase.position.set(0, 0.12, 0);
  quayCurbBase.receiveShadow = true;
  const quayGoldStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.0, 0.04, 0.72)), goldMat);
  quayGoldStrip.position.set(0, 0.23, 0);
  const quayHandrail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.2, 0.14, 0.42)), porcelainMat);
  quayHandrail.position.set(0, 1.12, 0);
  quayHandrail.castShadow = true;
  const quayHandrailSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.0, 0.07, 0.34)), trimStoneMat);
  quayHandrailSub.position.set(0, 1.03, 0);
  riverParapetGroup.add(quayWall, quayCurbBase, quayGoldStrip, quayHandrail, quayHandrailSub);

  // 48 根 24 段高精度 LatheGeometry 古典雪瓷宝瓶栏柱（InstancedMesh 合批，零性能负担！）
  const balusterProfile = [
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.088, 0.08),
    new THREE.Vector2(0.062, 0.14),
    new THREE.Vector2(0.102, 0.30),
    new THREE.Vector2(0.096, 0.44),
    new THREE.Vector2(0.052, 0.58),
    new THREE.Vector2(0.066, 0.68),
    new THREE.Vector2(0.084, 0.76),
    new THREE.Vector2(0.084, 0.80),
  ];
  const balusterGeo = tracker.geo(new THREE.LatheGeometry(balusterProfile, 20));
  const riverPiersX = [-9.6, -4.3, -1.78, 1.78, 4.3, 9.6];
  const balusterXs = [];
  for (let bx = -11.4; bx <= 11.45; bx += 0.38) {
    let nearPier = false;
    for (let pi = 0; pi < riverPiersX.length; pi++) {
      if (Math.abs(bx - riverPiersX[pi]) < 0.44) {
        nearPier = true;
        break;
      }
    }
    if (!nearPier) balusterXs.push(bx);
  }
  const balusterInst = new THREE.InstancedMesh(balusterGeo, porcelainMat, balusterXs.length);
  const bDummy = new THREE.Object3D();
  for (let i = 0; i < balusterXs.length; i++) {
    bDummy.position.set(balusterXs[i], 0.24, 0);
    bDummy.updateMatrix();
    balusterInst.setMatrixAt(i, bDummy.matrix);
  }
  balusterInst.instanceMatrix.needsUpdate = true;
  riverParapetGroup.add(balusterInst);

  // 河岸雕花石柱 + 顶置罗马雪瓷花箱与蓝白绣球/柔垂青藤（完美呼应远景手绘河岸花栏！）
  const quayUrnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.15, 0.14),
    new THREE.Vector2(0.32, 0.28),
    new THREE.Vector2(0.36, 0.42),
    new THREE.Vector2(0.41, 0.48),
    new THREE.Vector2(0.34, 0.49),
    new THREE.Vector2(0.29, 0.36),
  ];
  const quayUrnGeo = tracker.geo(new THREE.LatheGeometry(quayUrnProfile, 28));
  riverPiersX.forEach((rx, idx) => {
    const pierBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 1.24, 0.68)), porcelainMat);
    pierBody.position.set(rx, 0.62, 0);
    pierBody.castShadow = true;
    const pierCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.14, 0.80)), trimStoneMat);
    pierCap.position.set(rx, 1.28, 0);
    const pierRelief = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.72, 0.72)), trimStoneMat);
    pierRelief.position.set(rx, 0.64, 0);
    riverParapetGroup.add(pierBody, pierCap, pierRelief);

    // 内侧 4 座核心视野石柱顶置精雕车削花箱与真实 3D 立体绣球/玫瑰/常春藤垂蔓（零波点纸帽、零悬浮绿帘！）
    if (Math.abs(rx) <= 5.0) {
      const urn = new THREE.Mesh(quayUrnGeo, porcelainMat);
      urn.position.set(rx, 1.35, 0);
      riverParapetGroup.add(urn);

      const arrangement = buildBotanicalUrnArrangement({
        theme: idx % 2 === 0 ? 'hydrangea' : 'rose',
        lipRadius: 0.34,
        lipOuterR: 0.41,
        soilY: 0.40,
        bellyR: 0.36,
        rimH: 0.48,
        vineDrop: 0.36,
        foliageW: 0.70,
        foliageH: 0.38,
        seed: 610 + idx * 29,
      });
      arrangement.position.set(rx, 1.35, 0);
      riverParapetGroup.add(arrangement);
      riverPlanterFoliage.push(arrangement);
    }
  });
  group.add(riverParapetGroup);

  // 1.66 河岸栏杆外柔化薄雾层（双层空气透视水雾幕 + 低空水面羽化雾带，自然融合 3D 石栏堤岸与 2D 远景运河水面！）
  const riverMistMats = [];
  const riverMistDayCol = new THREE.Color(0xcce2f7);
  const riverMistDuskCol = new THREE.Color(0xe6bfa6);
  const riverMistNightCol = new THREE.Color(0x28406e);
  const riverMistTmpCol = new THREE.Color();

  [
    { w: 28, h: 3.1, y: 1.05, z: -13.55, baseOp: 0.28, speed: 0.18, seed: 1.3 },
    { w: 34, h: 4.2, y: 1.55, z: -16.40, baseOp: 0.22, speed: -0.13, seed: 4.7 },
  ].forEach((mc) => {
    const mMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: riverMistDayCol.clone() },
        uOpacity: { value: mc.baseOp },
        uSeed: { value: mc.seed },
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
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uSeed;
        varying vec2 vUv;
        void main() {
          float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          float vertFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.26, vUv.y);
          float w1 = 0.5 + 0.5 * sin(vUv.x * 11.0 + uTime * 0.45 + uSeed + sin(vUv.y * 5.0) * 0.8);
          float w2 = 0.5 + 0.5 * cos(vUv.x * 19.0 - uTime * 0.32 + uSeed * 1.7);
          float cloud = 0.56 + 0.44 * (w1 * 0.62 + w2 * 0.38);
          float alpha = sideFade * vertFade * cloud * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    }));
    const mPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(mc.w, mc.h, 1, 1)), mMat);
    mPlane.position.set(0, mc.y, mc.z);
    group.add(mPlane);
    riverMistMats.push({ mat: mMat, baseOp: mc.baseOp, speed: mc.speed });
  });

  // 贴近运河堤岸外水面的水平羽化薄雾毯（柔和消除石堤底与远景河面的硬交界）
  const riverWaterMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: riverMistDayCol.clone() },
      uOpacity: { value: 0.30 },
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
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float fx = smoothstep(0.0, 0.20, vUv.x) * smoothstep(1.0, 0.80, vUv.x);
        float fy = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.16, vUv.y);
        float ripple = 0.72 + 0.28 * sin(vUv.x * 14.0 + uTime * 0.5 + vUv.y * 9.0);
        float alpha = fx * fy * ripple * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
  const riverWaterMist = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(30, 7.6, 1, 1)), riverWaterMistMat);
  riverWaterMist.rotation.x = -Math.PI * 0.5;
  riverWaterMist.position.set(0, -0.04, -16.0);
  group.add(riverWaterMist);
  riverMistMats.push({ mat: riverWaterMistMat, baseOp: 0.30, speed: 0.15 });

  // 1.7 凯旋拱门后方穿廊透视：星辰祭夜市暖金灯海（仅黄昏入夜亮起，白天保持清澈零过曝！）
  const vistaLanternMats = [];
  for (let i = 0; i < 16; i++) {
    const vx = -3.8 + (i % 8) * 1.08 + (i >= 8 ? 0.35 : 0);
    const vy = 2.6 + Math.sin(i * 1.3) * 0.9 + (i >= 8 ? 1.5 : 0);
    const vz = -13.5 - (i >= 8 ? 4.4 : 1.4) - (i % 3) * 0.8;
    const lm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: i % 3 === 0 ? 0xf9a8d4 : 0xffd27d,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(lm);
    sp.position.set(vx, vy, vz);
    sp.scale.set(1.15, 1.15, 1);
    group.add(sp);
    vistaLanternMats.push({ mat: lm, sp, baseY: vy, phase: i * 0.7 });
  }

  // 远景王都皇宫与哥特尖塔天际线剪影（z: -28 ~ -46）
  const skylineGroup = new THREE.Group();
  const skylineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4d70,
    roughness: 0.9,
    metalness: 0.05,
  }));
  const spireSpecs = [
    [-34, 10, -34, 4.8, 20, 4.2],
    [-22, 12.5, -38, 3.6, 25, 3.6],
    [-11, 14, -42, 5.2, 28, 4.6],
    [0, 17.5, -45, 7.0, 35, 6.0],   // 皇宫中央大穹顶主塔
    [12, 13.5, -41, 4.4, 27, 4.4],
    [24, 12, -37, 3.8, 24, 3.8],
    [35, 10.5, -33, 5.0, 21, 4.2],
  ];
  const castleGlowMats = [];
  spireSpecs.forEach(([sx, sy, sz, bw, bh, bd], idx) => {
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, bh, bd)), skylineMat);
    body.position.set(sx, sy, sz);
    const roof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(bw * 0.58, bh * 0.42, 6)), skylineMat);
    roof.position.set(sx, sy + bh * 0.5 + bh * 0.21, sz);
    skylineGroup.add(body, roof);

    // 远景高塔零星暖灯点（入夜后熠熠生辉）
    for (let w = 0; w < 3; w++) {
      const wm = tracker.mat(new THREE.MeshBasicMaterial({
        color: 0xffd896,
        transparent: true,
        opacity: 0.35,
      }));
      const win = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.45, 0.85)), wm);
      win.position.set(sx + (w - 1) * (bw * 0.24), sy + bh * 0.16 + (idx % 2) * 1.4, sz + bd * 0.52);
      skylineGroup.add(win);
      castleGlowMats.push(wm);
    }
  });
  group.add(skylineGroup);

  // 1.8 东西两端王都雕花石方尖牌坊柱（移至平整广场石板 z=-1.72 彻底脱离台基石阶，升级阶梯倒角石座+凹板角壁柱+鎏金齿饰冠+蓝瓦尖顶！）
  [-22.6, 22.6].forEach((gx) => {
    const gatePost = new THREE.Group();
    gatePost.position.set(gx, 0, -1.72);
    // 多级倒角石砌基座
    const pBase1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.28, 1.16)), carvedPlinthMat);
    pBase1.position.y = 0.14;
    pBase1.receiveShadow = true;
    const pBase2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.48, 0.98)), porcelainMat);
    pBase2.position.y = 0.52;
    pBase2.castShadow = true;
    const pBaseGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.045, 1.02)), goldMat);
    pBaseGold.position.y = 0.77;
    // 主柱身 + 四角凸起石壁柱 + 四面凹板浮雕
    const pCol = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 3.36, 0.76)), porcelainMat);
    pCol.position.y = 2.46;
    pCol.castShadow = true;
    pCol.receiveShadow = true;
    [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]].forEach(([px, pz]) => {
      const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 3.32, 0.14)), trimStoneMat);
      pil.position.set(px, 2.46, pz);
      gatePost.add(pil);
    });
    const pWaist = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.90, 0.12, 0.90)), porcelainMat);
    pWaist.position.y = 2.38;
    const pWaistGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.93, 0.036, 0.93)), goldMat);
    pWaistGold.position.y = 2.38;
    // 顶部阶梯齿饰檐口 + 四角锻铁卷草角饰
    const pCapNeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.14, 0.88)), trimStoneMat);
    pCapNeck.position.y = 4.20;
    const pCapCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.16, 1.06)), porcelainMat);
    pCapCornice.position.y = 4.35;
    const pCapGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.038, 1.08)), goldMat);
    pCapGold.position.y = 4.44;
    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2 + Math.PI * 0.25;
      const sc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.018, 6, 14, Math.PI * 1.1)), darkIronMat);
      sc.position.set(Math.cos(sa) * 0.48, 3.92, Math.sin(sa) * 0.48);
      sc.rotation.y = -sa;
      gatePost.add(sc);
    }
    // 蓝瓦金脊四坡尖冠 + 鎏金双环星徽
    const pCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.66, 0.96, 4)), slateRoofMat);
    pCap.rotation.y = Math.PI * 0.25;
    pCap.position.y = 4.94;
    pCap.castShadow = true;
    const finialRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.018, 8, 18)), goldMat);
    finialRing.position.y = 5.56;
    const emblem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), goldMat);
    emblem.scale.set(0.85, 1.35, 0.85);
    emblem.position.y = 5.56;
    gatePost.add(pBase1, pBase2, pBaseGold, pCol, pWaist, pWaistGold, pCapNeck, pCapCornice, pCapGold, pCap, finialRing, emblem);
    group.add(gatePost);
  });

  /* --------------------------------------------------------------------------
   * 【阶段二：再精细化】四大特色魔导摊位群 + 中央星辉喷泉 + 商会告示栏 + 前景道具
   * -------------------------------------------------------------------------- */

  /** 通用精雕摊位构架构造器（弧形波浪花边帆布棚顶 + 木雕斜撑支架 + 雕花橡木柜台 + 鎏金牌匾） */
  function createStallFrame({ width = 4.2, depth = 1.9, awningTex, signTex, woodMat = oakMat }) {
    const sg = new THREE.Group();

    // 1. 雕花橡木柜台底座、石板台面、踢脚线脚与锻铁护角
    const baseMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.14, 0.14, depth * 0.78)), darkOakMat);
    baseMold.position.set(0, 0.07, 0.16);
    const counter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, 0.96, depth * 0.72)), woodMat);
    counter.position.set(0, 0.6, 0.16);
    counter.castShadow = true;
    counter.receiveShadow = true;
    const apronMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.12, 0.08, depth * 0.78)), darkOakMat);
    apronMold.position.set(0, 1.04, 0.16);
    const tableTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.28, 0.12, depth * 0.9)), trimStoneMat);
    tableTop.position.set(0, 1.12, 0.16);
    tableTop.receiveShadow = true;
    sg.add(baseMold, counter, apronMold, tableTop);

    // 柜台正面雕花双层线框镶板 + 黄铜菱钉
    for (let i = -1; i <= 1; i++) {
      const px = i * width * 0.31;
      const outerMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.28, 0.68, 0.07)), darkOakMat);
      outerMold.position.set(px, 0.58, depth * 0.36 + 0.16);
      const innerPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.22, 0.54, 0.09)), woodMat);
      innerPanel.position.set(px, 0.58, depth * 0.36 + 0.165);
      const brassStud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), goldMat);
      brassStud.position.set(px, 0.58, depth * 0.36 + 0.22);
      sg.add(outerMold, innerPanel, brassStud);
    }

    // 2. 四根车木雕花立柱 + 石质柱础 + 柱头 + 顶横梁
    const frontZ = depth * 0.44;
    const backZ = -depth * 0.46;
    const halfX = width * 0.47;
    const frontTopY = 3.04;
    const backTopY = 3.54;

    const postSpecs = [
      { x: -halfX, z: frontZ, h: frontTopY, sx: 1, sz: -1 },
      { x: halfX, z: frontZ, h: frontTopY, sx: -1, sz: -1 },
      { x: -halfX, z: backZ, h: backTopY, sx: 1, sz: 1 },
      { x: halfX, z: backZ, h: backTopY, sx: -1, sz: 1 },
    ];

    // 弧形镂空木雕斜撑支架（Concave carved wooden knee brace）
    const braceShape = new THREE.Shape();
    braceShape.moveTo(0, 0);
    braceShape.lineTo(0.46, 0);
    braceShape.lineTo(0.46, -0.09);
    braceShape.quadraticCurveTo(0.14, -0.14, 0.09, -0.46);
    braceShape.lineTo(0, -0.46);
    braceShape.closePath();
    const braceGeo = tracker.geo(new THREE.ExtrudeGeometry(braceShape, { depth: 0.08, bevelEnabled: false }));
    braceGeo.translate(0, 0, -0.04);

    postSpecs.forEach((ps) => {
      const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.22, 0.24)), carvedPlinthMat);
      foot.position.set(ps.x, 0.11, ps.z);
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.092, ps.h - 0.2, 10)), darkOakMat);
      post.position.set(ps.x, 0.2 + (ps.h - 0.2) * 0.5, ps.z);
      post.castShadow = true;
      const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.022, 6, 12)), goldMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(ps.x, ps.h - 0.18, ps.z);
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 0.12, 0.2)), darkOakMat);
      cap.position.set(ps.x, ps.h, ps.z);
      sg.add(foot, post, collar, cap);

      // X 向木雕斜撑支架（支撑横梁）
      const braceX = new THREE.Mesh(braceGeo, oakMat);
      braceX.position.set(ps.x + ps.sx * 0.06, ps.h - 0.04, ps.z);
      braceX.scale.x = ps.sx;
      // Z 向木雕斜撑支架（支撑前后斜椽）
      const braceZ = new THREE.Mesh(braceGeo, oakMat);
      braceZ.position.set(ps.x, ps.h - 0.04, ps.z + ps.sz * 0.06);
      braceZ.rotation.y = ps.sz > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      sg.add(braceX, braceZ);
    });

    // 前后水平雕花檐梁与 5 根弧形木肋支撑架
    const frontBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.34, 0.12, 0.14)), darkOakMat);
    frontBeam.position.set(0, frontTopY, frontZ);
    const backBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.34, 0.14, 0.14)), darkOakMat);
    backBeam.position.set(0, backTopY, backZ);
    sg.add(frontBeam, backBeam);

    // 3. 【弧形波浪花边帆布棚顶】（优雅向下垂弧的欧陆条纹帆布 + 真实立体扇贝波浪裙边 + 金丝流苏珠）
    const awningMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
      map: awningTex,
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }, 'tapestry', 2, 1.5, { normalStrength: 0.42 })));

    const canopyW = width + 0.56;
    const zBack = backZ - 0.24;
    const zFront = frontZ + 0.54;
    const canopyZLen = zFront - zBack;
    const segX = 16;
    const segZ = 10;
    const canopyGeo = tracker.geo(new THREE.PlaneGeometry(canopyW, canopyZLen, segX, segZ));
    canopyGeo.rotateX(-Math.PI * 0.5);
    const cPos = canopyGeo.attributes.position;
    for (let vi = 0; vi < cPos.count; vi++) {
      const zLocal = cPos.getZ(vi); // -canopyZLen/2 (back) .. +canopyZLen/2 (front)
      const t = (zLocal + canopyZLen * 0.5) / canopyZLen; // 0 (back) -> 1 (front)
      // 优雅外凸弧形棚顶曲线（后高前倾并带欧陆穹弧感）
      const yCurve = (backTopY + 0.18) * (1 - t) + (frontTopY - 0.02) * t + Math.sin(t * Math.PI) * 0.22;
      cPos.setY(vi, yCurve);
      cPos.setZ(vi, zBack + t * canopyZLen);
    }
    canopyGeo.computeVertexNormals();
    const canopy = new THREE.Mesh(canopyGeo, awningMat);
    canopy.castShadow = true;
    sg.add(canopy);

    // 棚顶下方 5 根顺弧弯曲木雕撑肋
    const ribPts = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      const rz = zBack + t * canopyZLen;
      const ry = (backTopY + 0.14) * (1 - t) + (frontTopY - 0.06) * t + Math.sin(t * Math.PI) * 0.22;
      ribPts.push(new THREE.Vector3(0, ry, rz));
    }
    const ribCurve = new THREE.CatmullRomCurve3(ribPts);
    const ribGeo = tracker.geo(new THREE.TubeGeometry(ribCurve, 12, 0.036, 6, false));
    for (let r = -2; r <= 2; r++) {
      const rib = new THREE.Mesh(ribGeo, darkOakMat);
      rib.position.x = r * (width * 0.235);
      sg.add(rib);
    }

    // 真实立体弧形波浪花边前裙檐（10 道半圆波浪扇贝边 + 金线流苏缀珠）
    const scallopCount = 10;
    const lobeW = canopyW / scallopCount;
    const valH = 0.34;
    const scallopShape = new THREE.Shape();
    scallopShape.moveTo(-canopyW * 0.5, 0);
    scallopShape.lineTo(canopyW * 0.5, 0);
    scallopShape.lineTo(canopyW * 0.5, -valH * 0.55);
    for (let s = scallopCount - 1; s >= 0; s--) {
      const cx = -canopyW * 0.5 + (s + 0.5) * lobeW;
      scallopShape.absarc(cx, -valH * 0.55, lobeW * 0.5, 0, Math.PI, true);
    }
    scallopShape.closePath();
    const frontValGeo = tracker.geo(new THREE.ExtrudeGeometry(scallopShape, { depth: 0.026, bevelEnabled: false }));
    const frontValance = new THREE.Mesh(frontValGeo, awningMat);
    frontValance.position.set(0, frontTopY - 0.01, zFront - 0.02);
    sg.add(frontValance);

    // 每一瓣波浪底缘悬垂一颗鎏金流苏珠 + 两侧短波浪花边
    const tasselGeo = tracker.geo(new THREE.SphereGeometry(0.028, 6, 6));
    for (let s = 0; s < scallopCount; s++) {
      const tx = -canopyW * 0.5 + (s + 0.5) * lobeW;
      const bead = new THREE.Mesh(tasselGeo, goldMat);
      bead.position.set(tx, frontTopY - valH * 0.55 - lobeW * 0.5 - 0.03, zFront);
      sg.add(bead);
    }
    const sideScallopCnt = 4;
    const sideLobe = (canopyZLen * 0.72) / sideScallopCnt;
    const sideShape = new THREE.Shape();
    const sideSpan = canopyZLen * 0.72;
    sideShape.moveTo(0, 0);
    sideShape.lineTo(sideSpan, 0);
    sideShape.lineTo(sideSpan, -0.2);
    for (let s = sideScallopCnt - 1; s >= 0; s--) {
      sideShape.absarc((s + 0.5) * sideLobe, -0.2, sideLobe * 0.5, 0, Math.PI, true);
    }
    sideShape.closePath();
    const sideValGeo = tracker.geo(new THREE.ExtrudeGeometry(sideShape, { depth: 0.022, bevelEnabled: false }));
    [-1, 1].forEach((side) => {
      const sv = new THREE.Mesh(sideValGeo, awningMat);
      sv.position.set(side * (canopyW * 0.5 - 0.02), frontTopY + 0.14, zFront - 0.04);
      sv.rotation.y = Math.PI * 0.5;
      sv.rotation.z = 0.22;
      sg.add(sv);
    });

    return { group: sg, awningMat };
  }

  const stallAwningMats = [];
  const medievalStalls = [];

  /** 精雕胡桃木雪瓷前置交互专台（严格 y=0 落地，角壁柱+凹嵌板+倒角台面，位于主亭前柱之前 +0.105m 净空处，彻底零穿柱、零悬空！） */
  function createInteractiveShowcaseCounter({ width = 3.24, depth = 0.62, height = 0.96, accentColor = 0x1642a8 } = {}) {
    const cg = new THREE.Group();
    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.14, 0.10, depth + 0.12)), carvedPlinthMat);
    basePlinth.position.y = 0.05;
    basePlinth.receiveShadow = true;
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, height - 0.18, depth)), darkOakMat);
    body.position.y = 0.10 + (height - 0.18) * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    const topSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.16, 0.08, depth + 0.14)), porcelainMat);
    topSlab.position.y = height - 0.04;
    topSlab.receiveShadow = true;
    const goldEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.18, 0.024, depth + 0.16)), goldMat);
    goldEdge.position.y = height - 0.085;
    cg.add(basePlinth, body, topSlab, goldEdge);

    // 前立面四角木壁柱与左右对称凹槽雕花面板（摆脱单调实木方盒）
    const halfW = width * 0.5;
    [-halfW + 0.05, -width * 0.19, width * 0.19, halfW - 0.05].forEach((px) => {
      const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, height - 0.20, 0.045)), oakMat);
      pil.position.set(px, 0.10 + (height - 0.18) * 0.5, depth * 0.5 + 0.01);
      cg.add(pil);
    });
    [-width * 0.34, width * 0.34].forEach((px) => {
      const pan = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.22, height - 0.36, 0.024)), oakMat);
      pan.position.set(px, 0.10 + (height - 0.18) * 0.5, depth * 0.5 + 0.012);
      const stud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), goldMat);
      stud.position.set(px, 0.10 + (height - 0.18) * 0.5, depth * 0.5 + 0.030);
      cg.add(pan, stud);
    });

    const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.78, metalness: 0.06 }));
    const runnerFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.32, height * 0.58, 0.025)), runnerMat);
    runnerFront.position.set(0, height * 0.58, depth * 0.5 + 0.016);
    const runnerTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.34, 0.028, 0.030)), goldMat);
    runnerTrim.position.set(0, height * 0.29, depth * 0.5 + 0.018);
    cg.add(runnerFront, runnerTrim);
    return cg;
  }

  /* --------------------------------------------------------------------------
   * 摊位①：王都魔晶鉴宝行（左中 x: -12.25, z: -4.88）—— 方案 B 皇家雪瓷丝绒亭 + 前置鉴宝专台 (z=-3.22 彻底零穿亭檐零越台沿!)
   * -------------------------------------------------------------------------- */
  const crystalPavilion = H.createRoyalVelvetPavilion(tracker, {
    width: 4.1,
    depth: 1.85,
    height: 3.3,
    canopyColor: 0x1642a8,
    trimColor: 0xe4c77b,
    waresType: 'fortune',
    withLight: false,
  });
  crystalPavilion.position.set(-12.25, 0.12, -4.88);
  medievalStalls.push(crystalPavilion);

  const crystalStallRoot = new THREE.Group();
  crystalStallRoot.position.set(-12.25, 0.12, -3.22);
  const crystalShowcaseCounter = createInteractiveShowcaseCounter({ width: 3.24, depth: 0.62, height: 0.96, accentColor: 0x1642a8 });
  crystalShowcaseCounter.position.set(0, 0, 0);
  crystalStallRoot.add(crystalShowcaseCounter);

  const crystalStall = { group: new THREE.Group() };
  crystalStall.group.position.set(0, -0.22, -0.20);
  crystalStallRoot.add(crystalStall.group);
  group.add(crystalPavilion, crystalStallRoot);

  // 鉴宝台中央八角黄铜底座与可悬浮鉴定的主冰晶原矿簇（精确匹配 0.62m 展台进深，零越界悬空零碰亭檐！）
  const appraisalPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 0.14, 8)), bronzeMat);
  appraisalPedestal.position.set(0, 1.25, 0.2);
  const velvetPad = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.88 }))
  );
  velvetPad.position.set(0, 1.345, 0.2);
  crystalStall.group.add(appraisalPedestal, velvetPad);

  // 悬浮冰晶主簇（由微交互触发悬浮自转 + 绽放七彩棱光！）
  const mainCrystal = H.createCrystalCluster(tracker, {
    scale: 0.48,
    color: 0x93c5fd,
    emissive: 0x0ea5e9,
  });
  const crystalBaseY = 1.37;
  mainCrystal.group.position.set(0, crystalBaseY, 0.2);
  crystalStall.group.add(mainCrystal.group);

  // 环绕原矿的精密黄铜魔导校准双环（常驻缓转，鉴定时高速星轨旋舞）
  const gimbalGroup = new THREE.Group();
  gimbalGroup.position.set(0, crystalBaseY + 0.46, 0.2);
  const gimbalOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.015, 8, 32)), goldMat);
  gimbalOuter.rotation.x = 0.52;
  const gimbalInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.012, 8, 28)), goldMat);
  gimbalInner.rotation.y = 0.78;
  gimbalGroup.add(gimbalOuter, gimbalInner);
  crystalStall.group.add(gimbalGroup);

  // 魔导法阵双层同心光环（鉴定时展开旋转）
  const runeRingOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const runeRingOuter = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.66, 0.84, 32)), runeRingOuterMat);
  runeRingOuter.rotation.x = -Math.PI * 0.5;
  runeRingOuter.position.set(0, 1.44, 0.2);

  const runeRingInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const runeRingInner = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.36, 0.48, 6)), runeRingInnerMat);
  runeRingInner.rotation.x = -Math.PI * 0.5;
  runeRingInner.position.set(0, 1.46, 0.2);
  crystalStall.group.add(runeRingOuter, runeRingInner);

  // 8 道自定义 GLSL 七彩折射棱光射线（围绕主原矿呈扇形绽放）
  const prismRaysGroup = new THREE.Group();
  prismRaysGroup.position.set(0, crystalBaseY + 0.55, 0.2);
  const prismColors = [0x38bdf8, 0x818cf8, 0xc084fc, 0xf472b6, 0xfde047, 0x34d399, 0x67e8f9, 0xe0f2fe];
  const prismRayUniforms = [];
  for (let i = 0; i < 8; i++) {
    const rayGeo = tracker.geo(new THREE.ConeGeometry(0.24, 3.2, 10, 1, true));
    rayGeo.translate(0, 1.6, 0);
    const rayMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(prismColors[i]) },
        uIntensity: { value: 0.0 },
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
        uniform float uIntensity;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float fade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float shimmer = 0.72 + 0.28 * sin(vUv.x * 25.13 + uTime * 5.0 + vUv.y * 8.0);
          float alpha = fade * shimmer * uIntensity * 0.56;
          gl_FragColor = vec4(uColor * (1.2 + (1.0 - vUv.y) * 0.6), alpha);
        }
      `,
    }));
    const rayMesh = new THREE.Mesh(rayGeo, rayMat);
    const angle = (i / 8) * Math.PI * 2;
    rayMesh.rotation.z = Math.cos(angle) * 0.92;
    rayMesh.rotation.x = Math.sin(angle) * 0.58;
    prismRaysGroup.add(rayMesh);
    prismRayUniforms.push(rayMat.uniforms);
  }
  crystalStall.group.add(prismRaysGroup);

  // 鉴宝台左翼：紫晶与冰蓝原矿展示盘 + 黄铜双盘天平（全员严密落坐大理石台面内 x ∈ [-1.42..1.42], z_counter ∈ [-0.14..0.14]，零悬空！）
  const amethystCluster = H.createCrystalCluster(tracker, { scale: 0.34, color: 0xc4b5fd, emissive: 0x7c3aed });
  amethystCluster.group.position.set(-1.12, 1.2, 0.18);
  const aquaCluster = H.createCrystalCluster(tracker, { scale: 0.3, color: 0x67e8f9, emissive: 0x0891b2 });
  aquaCluster.group.position.set(-1.42, 1.2, 0.08);
  crystalStall.group.add(amethystCluster.group, aquaCluster.group);

  // 精致黄铜天平
  const scaleGroup = new THREE.Group();
  scaleGroup.position.set(-0.78, 1.18, 0.24);
  const scalePillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.08, 0.58, 8)), goldMat);
  scalePillar.position.y = 0.29;
  const scaleBeam = new THREE.Group();
  scaleBeam.position.y = 0.54;
  const beamBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.03, 0.03)), goldMat);
  scaleBeam.add(beamBar);
  [-0.24, 0.24].forEach((ox) => {
    const pan = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.08, 0.03, 12)), goldMat);
    pan.position.set(ox, -0.22, 0);
    const wire = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 4)), goldMat);
    wire.position.set(ox, -0.11, 0);
    scaleBeam.add(pan, wire);
  });
  scaleGroup.add(scalePillar, scaleBeam);
  crystalStall.group.add(scaleGroup);

  // 鉴宝台右翼：黄铜聚焦棱镜支架（双层嵌套折射冰蓝六棱晶 + 四爪金属托座） + 3 尊透明水晶钟罩样本瓶 + 铁箍橡木碎晶桶
  const prismStand = new THREE.Group();
  prismStand.position.set(1.25, 1.18, 0.22);
  const standFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.15, 0.08, 12)), bronzeMat);
  standFoot.position.y = 0.04;
  const standStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.075, 0.44, 10)), bronzeMat);
  standStem.position.y = 0.26;
  const saddleCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.042, 0.08, 12)), goldMat);
  saddleCup.position.y = 0.48;
  const lensCradle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.25, 0.020, 8, 24)), goldMat);
  lensCradle.position.y = 0.74;

  // 4 根精致黄铜弧形镶爪紧握外层棱晶腰部
  for (let c = 0; c < 4; c++) {
    const ca = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ca) * 0.245, 0.74 + Math.sin(ca) * 0.245, 0),
      new THREE.Vector3(Math.cos(ca) * 0.19, 0.74 + Math.sin(ca) * 0.16, 0.04),
      new THREE.Vector3(Math.cos(ca) * 0.138, 0.74 + Math.sin(ca) * 0.09, 0.055),
    ]);
    const claw = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(clawCurve, 8, 0.011, 6, false)), goldMat);
    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 6)), bronzeMat);
    rivet.position.set(Math.cos(ca) * 0.245, 0.74 + Math.sin(ca) * 0.245, 0);
    prismStand.add(claw, rivet);
  }

  // 双层嵌套冰蓝切面六棱晶（清透折射外壳 + 错位 30° 深邃海蓝发光晶核）
  const focusLens = new THREE.Group();
  focusLens.position.y = 0.74;
  const outerPrismMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.26,
    roughness: 0.04,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  }));
  const innerCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 1.05,
    roughness: 0.10,
    metalness: 0.20,
  }));
  const outerShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.132, 0.132, 0.22, 6)), outerPrismMat);
  const outerTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.132, 0.15, 6)), outerPrismMat);
  outerTop.position.y = 0.185;
  const outerBot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.132, 0.15, 6)), outerPrismMat);
  outerBot.rotation.x = Math.PI;
  outerBot.position.y = -0.185;

  const innerCoreGroup = new THREE.Group();
  innerCoreGroup.rotation.y = Math.PI / 6;
  const innerShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.072, 0.15, 6)), innerCoreMat);
  const innerTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.072, 0.095, 6)), innerCoreMat);
  innerTop.position.y = 0.122;
  const innerBot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.072, 0.095, 6)), innerCoreMat);
  innerBot.rotation.x = Math.PI;
  innerBot.position.y = -0.122;
  innerCoreGroup.add(innerShaft, innerTop, innerBot);

  focusLens.add(innerCoreGroup, outerShaft, outerTop, outerBot);
  prismStand.add(standFoot, standStem, saddleCup, lensCradle, focusLens);
  crystalStall.group.add(prismStand);

  // 精雕透明水晶钟罩瓶（LatheGeometry 弧顶玻璃罩 + 车木底座 + 内藏微光星晶标本）
  const clochePts = [
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.148, 0.28),
    new THREE.Vector2(0.135, 0.37),
    new THREE.Vector2(0.095, 0.43),
    new THREE.Vector2(0.032, 0.46),
    new THREE.Vector2(0.042, 0.49),
    new THREE.Vector2(0.004, 0.52),
  ];
  const clocheGeo = tracker.geo(new THREE.LatheGeometry(clochePts, 14));
  [
    { x: 1.44, z: 0.12, col: 0x7dd3fc, em: 0x0284c7 },
    { x: 0.80, z: 0.08, col: 0xd8b4fe, em: 0x7c3aed },
    { x: -1.42, z: 0.30, col: 0xfde68a, em: 0xd97706 },
  ].forEach((cl) => {
    const cg = new THREE.Group();
    cg.position.set(cl.x, 1.18, cl.z);
    const cBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.155, 0.175, 0.06, 14)), darkOakMat);
    cBase.position.y = 0.03;
    const cTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.012, 6, 16)), goldMat);
    cTrim.rotation.x = Math.PI * 0.5;
    cTrim.position.y = 0.065;
    const cGem = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.08, 0)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: cl.col, emissive: cl.em, emissiveIntensity: 0.9, roughness: 0.15 }))
    );
    cGem.scale.set(0.75, 1.6, 0.75);
    cGem.position.y = 0.21;
    const cDome = new THREE.Mesh(clocheGeo, clearGlassMat);
    cDome.position.y = 0.06;
    cg.add(cBase, cTrim, cGem, cDome);
    crystalStall.group.add(cg);
  });

  // 鼓腹车削碎晶橡木桶（紧邻前置专台右侧 x=-10.09, z=-3.28 严密落地 plat，彻底远离主亭前柱与西长椅！）
  const oreBarrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.36, 0.22),
    new THREE.Vector2(0.38, 0.42),
    new THREE.Vector2(0.36, 0.62),
    new THREE.Vector2(0.32, 0.78),
    new THREE.Vector2(0.28, 0.78),
    new THREE.Vector2(0.28, 0.68),
  ];
  const oreBarrel = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(oreBarrelProfile, 24)), darkOakMat);
  oreBarrel.position.set(2.16, 0.0, 0.0);
  oreBarrel.castShadow = true;
  [0.16, 0.38, 0.62].forEach((hy, hi) => {
    const rad = hi === 1 ? 0.384 : 0.354;
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rad, 0.018, 6, 24)), darkIronMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.set(2.16, hy, 0.0);
    crystalStallRoot.add(hoop);
  });
  const barrelCrystal = H.createCrystalCluster(tracker, { scale: 0.36, color: 0x7dd3fc, emissive: 0x0284c7 });
  barrelCrystal.group.position.set(2.16, 0.70, 0.0);
  crystalStallRoot.add(oreBarrel, barrelCrystal.group);

  // 鉴宝台冷蓝动态聚光 PointLight #2（严格预算内）
  const crystalLight = new THREE.PointLight(0x38bdf8, 1.4, 10, 1.7);
  crystalLight.position.set(0, 2.75, 0.7);
  crystalStall.group.add(crystalLight);

  /* --------------------------------------------------------------------------
   * 摊位②：星露炼金坊 · 药剂魔药铺（右中 x: 11.45, z: -4.88）—— 方案 B 皇家丝绒亭 + 前置调和专台 (z=-3.22 彻底零穿亭檐零越台沿!)
   * -------------------------------------------------------------------------- */
  const alchemyPavilion = H.createRoyalVelvetPavilion(tracker, {
    width: 4.1,
    depth: 1.85,
    height: 3.3,
    canopyColor: 0x1e4096,
    trimColor: 0xe4c77b,
    waresType: 'apothecary',
    bannerTextureKey: 'banner_royal_capital',
    withLight: false,
  });
  alchemyPavilion.position.set(11.45, 0.12, -4.88);
  medievalStalls.push(alchemyPavilion);

  const alchemyStallRoot = new THREE.Group();
  alchemyStallRoot.position.set(11.45, 0.12, -3.22);
  const alchemyShowcaseCounter = createInteractiveShowcaseCounter({ width: 3.18, depth: 0.62, height: 0.96, accentColor: 0x5b21b6 });
  alchemyShowcaseCounter.position.set(0, 0, 0);
  alchemyStallRoot.add(alchemyShowcaseCounter);

  const alchemyStall = { group: new THREE.Group() };
  alchemyStall.group.position.set(0, -0.22, -0.20);
  alchemyStallRoot.add(alchemyStall.group);
  group.add(alchemyPavilion, alchemyStallRoot);

  // 炼金铺内后侧发光魔药瓶阵（衔接 Plan B 内置双层白石后架 y=1.06/1.48，驱动霓虹呼吸动画！）
  const potionPalette = [0xf43f5e, 0x38bdf8, 0x10b981, 0xa855f7, 0xf59e0b, 0xec4899, 0x22d3ee];
  const shelfPotionMats = [];
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb48a5a, roughness: 0.88 }));
  const labelPaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7e7c0, roughness: 0.85 }));

  // 3 种精致 LatheGeometry 水晶药剂瓶廓形（泪滴魔瓶 / 双耳细颈安瓿 / 宽肩菱形炼金烧瓶）
  const bottleGeos = [
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, 0.0), new THREE.Vector2(0.056, 0.01), new THREE.Vector2(0.080, 0.06),
      new THREE.Vector2(0.078, 0.12), new THREE.Vector2(0.048, 0.18), new THREE.Vector2(0.026, 0.22),
      new THREE.Vector2(0.025, 0.27), new THREE.Vector2(0.038, 0.29), new THREE.Vector2(0.026, 0.30),
    ], 12)),
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, 0.0), new THREE.Vector2(0.050, 0.01), new THREE.Vector2(0.042, 0.04),
      new THREE.Vector2(0.076, 0.11), new THREE.Vector2(0.068, 0.18), new THREE.Vector2(0.028, 0.215),
      new THREE.Vector2(0.026, 0.26), new THREE.Vector2(0.040, 0.28), new THREE.Vector2(0.026, 0.29),
    ], 10)),
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, 0.0), new THREE.Vector2(0.066, 0.012), new THREE.Vector2(0.086, 0.08),
      new THREE.Vector2(0.062, 0.15), new THREE.Vector2(0.026, 0.20), new THREE.Vector2(0.026, 0.25),
      new THREE.Vector2(0.038, 0.27), new THREE.Vector2(0.026, 0.28),
    ], 8)),
  ];
  const neckRingGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 12));
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.020, 0.048, 8));

  // 在展台左右两翼台面（x = -1.36..-1.00 与 +1.00..+1.36）点缀发光霓虹试剂小瓶阵，100% 坐稳台面零悬空
  [-1.36, -1.18, -1.00, 1.00, 1.18, 1.36].forEach((bx, b) => {
    const colHex = potionPalette[b % potionPalette.length];
    const pm = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: colHex,
      emissive: new THREE.Color(colHex),
      emissiveIntensity: 0.72,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.9,
    }));
    const bMesh = new THREE.Mesh(bottleGeos[b % bottleGeos.length], pm);
    bMesh.position.set(bx, 1.18, 0.12);
    const collar = new THREE.Mesh(neckRingGeo, goldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(bx, 1.40, 0.12);
    const label = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.072, 0.046, 8, 1, true, -0.7, 1.4)), labelPaperMat);
    label.position.set(bx, 1.29, 0.13);
    const cork = new THREE.Mesh(corkGeo, corkMat);
    cork.position.set(bx, 1.48, 0.12);
    alchemyStall.group.add(bMesh, collar, label, cork);
    shelfPotionMats.push({ mat: pm, phase: b * 0.65 });
  });

  // 右侧黄铜螺旋长颈蒸馏器 + 冷却铜蛇管（稳坐台面右侧 x = 1.32, z = 0.24 零悬出）
  const alembicGroup = new THREE.Group();
  alembicGroup.position.set(1.32, 1.18, 0.26);
  const aBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 0.32, 14)), bronzeMat);
  aBase.position.y = 0.16;
  const aDome = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.18, 14, 10)), goldMat);
  aDome.position.y = 0.36;
  const aPipe = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.2, 0.028, 8, 18, Math.PI * 1.2)), goldMat);
  aPipe.position.set(-0.18, 0.54, 0);
  const coilPts = [];
  for (let c = 0; c <= 16; c++) {
    const a = (c / 16) * Math.PI * 4;
    coilPts.push(new THREE.Vector3(-0.36 + Math.cos(a) * 0.07, 0.44 - (c / 16) * 0.34, Math.sin(a) * 0.07));
  }
  const coilTube = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 20, 0.015, 6, false)),
    copperGutterMat
  );
  alembicGroup.add(aBase, aDome, aPipe, coilTube);
  alchemyStall.group.add(alembicGroup);

  // 中央炼金铜锅（带三足铸铁炉架）与魔药液面
  const cauldronGroup = new THREE.Group();
  cauldronGroup.position.set(0, 1.18, 0.24);
  for (let leg = 0; leg < 3; leg++) {
    const la = (leg / 3) * Math.PI * 2;
    const cLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, 0.26, 6)), darkIronMat);
    cLeg.position.set(Math.cos(la) * 0.24, 0.12, Math.sin(la) * 0.24);
    cauldronGroup.add(cLeg);
  }
  const cauldronBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.36, 16, 12, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.68)), bronzeMat);
  cauldronBody.position.y = 0.28;
  const cauldronRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.04, 8, 20)), goldMat);
  cauldronRim.rotation.x = Math.PI * 0.5;
  cauldronRim.position.y = 0.47;
  const brewMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: new THREE.Color(0x9333ea),
    emissiveIntensity: 1.15,
    roughness: 0.14,
  }));
  const brewDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.29, 20)), brewMat);
  brewDisc.rotation.x = -Math.PI * 0.5;
  brewDisc.position.y = 0.44;
  cauldronGroup.add(cauldronBody, cauldronRim, brewDisc);
  alchemyStall.group.add(cauldronGroup);

  // 悬浮双瓶精雕水晶调和烧瓶（LatheGeometry 精致雕花长颈魔药瓶，按[E]双双倾斜倾倒流光！）
  const heroFlaskGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.006, -0.17), new THREE.Vector2(0.115, -0.155), new THREE.Vector2(0.175, -0.05),
    new THREE.Vector2(0.165, 0.065), new THREE.Vector2(0.095, 0.155), new THREE.Vector2(0.052, 0.22),
    new THREE.Vector2(0.048, 0.315), new THREE.Vector2(0.075, 0.345), new THREE.Vector2(0.048, 0.355),
  ], 16));
  function createHeroFlask(colHex, emissiveHex) {
    const fg = new THREE.Group();
    const fm = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: colHex,
      emissive: new THREE.Color(emissiveHex),
      emissiveIntensity: 1.1,
      roughness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.9,
    }));
    const body = new THREE.Mesh(heroFlaskGeo, fm);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.014, 6, 16)), goldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.23;
    const lip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.014, 6, 16)), goldMat);
    lip.rotation.x = Math.PI * 0.5;
    lip.position.y = 0.34;
    const waistBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.174, 0.011, 6, 20)), goldMat);
    waistBand.rotation.x = Math.PI * 0.5;
    waistBand.position.y = -0.02;
    fg.add(body, collar, lip, waistBand);
    return { group: fg, mat: fm };
  }

  // 双瓶下方黄铜三脚托座
  [-0.76, 0.76].forEach((fx) => {
    const cradle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.016, 6, 16)), bronzeMat);
    cradle.rotation.x = Math.PI * 0.5;
    cradle.position.set(fx, 1.34, 0.26);
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.065, 0.16, 8)), bronzeMat);
    stem.position.set(fx, 1.26, 0.26);
    alchemyStall.group.add(cradle, stem);
  });

  const redFlask = createHeroFlask(0xfb7185, 0xe11d48);
  redFlask.group.position.set(-0.76, 1.54, 0.26);
  const blueFlask = createHeroFlask(0x38bdf8, 0x0284c7);
  blueFlask.group.position.set(0.76, 1.54, 0.26);
  alchemyStall.group.add(redFlask.group, blueFlask.group);

  // 倾倒时的红蓝双光流弧柱
  const redStreamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xff5c8a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const blueStreamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const redStream = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.055, 0.72, 8)), redStreamMat);
  redStream.position.set(-0.24, 1.9, 0.25);
  redStream.rotation.z = 0.52;
  const blueStream = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.055, 0.72, 8)), blueStreamMat);
  blueStream.position.set(0.24, 1.9, 0.25);
  blueStream.rotation.z = -0.52;
  alchemyStall.group.add(redStream, blueStream);

  // 28 颗璀璨紫金星云气泡群（调和后螺旋上升膨胀并绽放霓虹微光）
  const nebulaBubbles = [];
  const bubbleGeo = tracker.geo(new THREE.SphereGeometry(0.11, 12, 10));
  const nebulaColors = [0xc084fc, 0xfde047, 0xf472b6, 0x38bdf8, 0xe879f9];
  for (let i = 0; i < 28; i++) {
    const col = nebulaColors[i % nebulaColors.length];
    const bm = tracker.mat(new THREE.MeshStandardMaterial({
      color: col,
      emissive: new THREE.Color(col),
      emissiveIntensity: 1.65,
      transparent: true,
      opacity: 0.0,
      roughness: 0.1,
    }));
    const mesh = new THREE.Mesh(bubbleGeo, bm);
    mesh.visible = false;
    alchemyStall.group.add(mesh);
    nebulaBubbles.push({
      mesh,
      mat: bm,
      angle: (i / 28) * Math.PI * 2 * 3,
      radius: 0.16 + (i % 7) * 0.12,
      speed: 0.72 + (i % 5) * 0.18,
      delay: (i / 28) * 1.45,
      baseScale: 0.45 + (i % 6) * 0.24,
    });
  }

  // 炼金铺紫金霓虹氛围 PointLight #3（严格预算内）
  const alchemyLight = new THREE.PointLight(0xc084fc, 1.45, 10, 1.7);
  alchemyLight.position.set(0, 2.75, 0.72);
  alchemyStall.group.add(alchemyLight);

  /* --------------------------------------------------------------------------
   * 摊位③：欧陆半木鱼鳞瓦烘焙香料亭 + 精灵织锦展架（西侧 x: -19.25 与 -16.05，彻底错开留出 >= 0.46m 净距，零穿模！）
   * -------------------------------------------------------------------------- */
  const bakeryKiosk = H.createMedievalTimberKiosk(tracker, {
    width: 3.5,
    depth: 1.85,
    height: 3.22,
    withOven: false,
    waresType: 'bakery',
    roofTint: 0x3c4654,
    woodTint: 0x5c3a22,
    withLight: false,
  });
  bakeryKiosk.position.set(-19.25, 0.12, -4.10);
  medievalStalls.push(bakeryKiosk);
  group.add(bakeryKiosk);

  // 紧邻木亭与魔晶亭之间开阔空档的精雕橡木鎏金精灵织锦展架（严密落地 y=0.12，100% 保留 [E] 轻触精灵织锦微交互！）
  const silkStall = { group: new THREE.Group() };
  silkStall.group.position.set(-16.05, 0.12, -4.15);

  const tapStandPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.12, 0.44)), carvedPlinthMat);
  tapStandPlinth.position.set(0, 0.06, 0);
  tapStandPlinth.receiveShadow = true;
  silkStall.group.add(tapStandPlinth);
  [-0.62, 0.62].forEach((sx) => {
    const sPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.056, 2.52, 10)), darkOakMat);
    sPost.position.set(sx, 1.32, 0);
    sPost.castShadow = true;
    const sCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.062, 8, 8)), goldMat);
    sCap.position.set(sx, 2.62, 0);
    silkStall.group.add(sPost, sCap);
  });
  const tapCrossBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.40, 0.08, 0.10)), darkOakMat);
  tapCrossBeam.position.set(0, 2.54, 0);
  silkStall.group.add(tapCrossBeam);

  // 主打【冰蓝精灵织锦挂毯】（升级绑定 GPT 馆藏级挂毯贴图 + 织锦法线贴图 + 星光波纹微交互演出！）
  const rawTapestryArt = worldTex?.artTexture?.('painting_gallery_tapestry');
  const tapestryTex = (rawTapestryArt?.isTexture ? rawTapestryArt : rawTapestryArt?.map)
    || createElvenTapestryTex(THREE, tracker);
  const tapestryMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tapestryTex,
    emissiveMap: tapestryTex,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.22,
    normalMap: tapestryTex?.userData?.normalMap || null,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.48,
    metalness: 0.18,
    side: THREE.DoubleSide,
  }));
  const tapestryPivot = new THREE.Group();
  tapestryPivot.position.set(0, 2.48, 0.06);
  const tapRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 1.24, 8)), goldMat);
  tapRod.rotation.z = Math.PI * 0.5;
  const tapMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.08, 1.48)), tapestryMat);
  tapMesh.position.y = -0.76;

  // 自定义 GLSL 精灵织锦星光波纹叠加层（轻触挂毯时星辉光浪自上而下拂过丝缎）
  const tapWaveMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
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
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        float wave = 0.5 + 0.5 * sin(vUv.y * 18.0 - uTime * 7.5 + sin(vUv.x * 10.0) * 1.2);
        float glint = pow(wave, 4.0);
        float stars = pow(max(0.0, sin(vUv.x * 36.0 + uTime * 2.0) * cos(vUv.y * 44.0 - uTime * 3.0)), 10.0);
        vec3 col = mix(vec3(0.45, 0.88, 1.0), vec3(1.0, 0.96, 0.82), stars);
        float alpha = (glint * 0.45 + stars * 0.7) * uPulse;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const tapWaveMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.09, 1.49)), tapWaveMat);
  tapWaveMesh.position.set(0, -0.76, 0.02);

  const tapGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tapGlow = new THREE.Sprite(tapGlowMat);
  tapGlow.position.set(0, -0.72, 0.15);
  tapGlow.scale.set(2.1, 2.5, 1);
  tapestryPivot.add(tapRod, tapMesh, tapWaveMesh, tapGlow);
  silkStall.group.add(tapestryPivot);

  // 旁侧精编圆腹丝线筐（回归展架前左侧 (-0.42, 0.0, 0.58) 严密落地 plat，彻底消除原 -4.35m 穿透烘焙木亭！）
  const basketPts = [
    new THREE.Vector2(0.01, 0.0), new THREE.Vector2(0.24, 0.02), new THREE.Vector2(0.32, 0.22),
    new THREE.Vector2(0.34, 0.42), new THREE.Vector2(0.31, 0.48), new THREE.Vector2(0.28, 0.46),
  ];
  const yarnBasket = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basketPts, 14)), oakMat);
  yarnBasket.position.set(-0.42, 0.0, 0.58);
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.325, 0.026, 6, 16)), darkOakMat);
  basketRim.rotation.x = Math.PI * 0.5;
  basketRim.position.set(-0.42, 0.47, 0.58);
  silkStall.group.add(yarnBasket, basketRim);
  [0x38bdf8, 0xfbbf24, 0xf43f5e, 0xe0f2fe].forEach((sc, si) => {
    const skein = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.115, 10, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: sc, roughness: 0.72 }))
    );
    skein.scale.set(1.1, 0.82, 1.1);
    const sa = (si / 4) * Math.PI * 2;
    skein.position.set(-0.42 + Math.cos(sa) * 0.12, 0.48 + (si % 2) * 0.06, 0.58 + Math.sin(sa) * 0.12);
    silkStall.group.add(skein);
  });
  group.add(silkStall.group);

  /* --------------------------------------------------------------------------
   * 摊位④：星羽卷轴书铺旅商木车摊 + 王都商会精雕双坡石板瓦告示栏（东侧 x: 18.85 & 15.25，净距 >= 0.45m 零穿模！）
   * -------------------------------------------------------------------------- */
  const scrollWagon = H.createArtisanWagonStall(tracker, {
    width: 3.1,
    depth: 1.65,
    tarpColor: 0xeae0cc,
    accentColor: 0x1e4096,
    waresType: 'scrolls',
    withLight: false,
  });
  scrollWagon.position.set(18.85, 0.12, -3.95);
  medievalStalls.push(scrollWagon);
  group.add(scrollWagon);

  // 王都商会精雕双坡蓝瓦告示栏（彻底替换巨型 3.44m 穿模四角锥顶！配石柱础 + 倒角木柱 + 弧形锻铁角撑 + 欧式双坡蓝瓦檐 + 金脊饰！）
  const noticeBoard = new THREE.Group();
  noticeBoard.position.set(15.25, 0.12, -3.75);
  [-0.96, 0.96].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.24, 0.28)), porcelainMat);
    plinth.position.set(px, 0.12, 0);
    plinth.receiveShadow = true;
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.06, 0.32)), trimStoneMat);
    plinthCap.position.set(px, 0.27, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.34, 0.14)), darkOakMat);
    post.position.set(px, 1.47, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.06, 0.18)), goldMat);
    collar.position.set(px, 2.52, 0);
    // 两侧弧形锻铁撑花
    const dirIn = px < 0 ? 1 : -1;
    const brace = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.015, 6, 12, Math.PI * 0.5)), darkIronMat);
    brace.position.set(px + dirIn * 0.22, 2.26, 0);
    brace.rotation.z = px < 0 ? Math.PI * 0.5 : 0;
    noticeBoard.add(plinth, plinthCap, post, collar, brace);
  });
  const boardFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 1.38, 0.12)), darkOakMat);
  boardFrame.position.set(0, 1.66, 0);
  const boardSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.08, 0.22)), oakMat);
  boardSill.position.set(0, 0.94, 0.03);
  const boardHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.10, 0.22)), darkOakMat);
  boardHeader.position.set(0, 2.40, 0);
  const boardTex = createNoticeBoardTex(THREE, tracker, H);
  const boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: boardTex,
    emissiveMap: boardTex,
    emissive: new THREE.Color(0xffdf99),
    emissiveIntensity: 0.12,
    roughness: 0.72,
  }));
  const boardFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.80, 1.24)), boardFaceMat);
  boardFace.position.set(0, 1.66, 0.068);

  // 紧凑精雕双坡蓝瓦小雨檐（宽 2.24m × 深 0.78m，彻底告别 3.44m 穿模巨锥！）
  const nbRoofFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.075, 0.52)), slateRoofMat);
  nbRoofFront.position.set(0, 2.74, 0.19);
  nbRoofFront.rotation.x = 0.48;
  nbRoofFront.castShadow = true;
  const nbRoofBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.075, 0.52)), slateRoofMat);
  nbRoofBack.position.set(0, 2.74, -0.19);
  nbRoofBack.rotation.x = -0.48;
  const nbGableSh = new THREE.Shape();
  nbGableSh.moveTo(-0.36, 0);
  nbGableSh.lineTo(0.36, 0);
  nbGableSh.lineTo(0, 0.24);
  nbGableSh.closePath();
  const nbGableGeo = tracker.geo(new THREE.ExtrudeGeometry(nbGableSh, { depth: 0.08, bevelEnabled: false }));
  [-1.02, 0.94].forEach((gx) => {
    const gMesh = new THREE.Mesh(nbGableGeo, oakMat);
    gMesh.rotation.y = Math.PI * 0.5;
    gMesh.position.set(gx, 2.60, 0);
    noticeBoard.add(gMesh);
  });
  const nbRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.28, 0.07, 0.09)), goldMat);
  nbRidge.position.set(0, 2.88, 0);
  const nbFascia = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.06, 0.04)), goldMat);
  nbFascia.position.set(0, 2.61, 0.42);

  const guildSealMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.85,
  }));
  const guildSeal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), guildSealMat);
  guildSeal.position.set(0, 3.04, 0);

  const sealHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfde047,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sealHalo = new THREE.Sprite(sealHaloMat);
  sealHalo.position.set(0, 3.04, 0.04);
  sealHalo.scale.set(1.0, 1.0, 1);

  const noticeBell = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.085, 0.15, 10)), goldMat);
  noticeBell.position.set(1.06, 2.38, 0.14);

  noticeBoard.add(boardFrame, boardSill, boardHeader, boardFace, nbRoofFront, nbRoofBack, nbRidge, nbFascia, guildSeal, sealHalo, noticeBell);
  group.add(noticeBoard);

  /* --------------------------------------------------------------------------
   * 推倒重做：左侧【王都星辉双层贝壳水晶礼器喷泉】（x: -4.35, z: -2.85，100% 坐落西翼 L 形退台切口开阔广场，零埋台、零撞凯旋门！）
   * -------------------------------------------------------------------------- */
  const FOUNTAIN_WORLD_X = -4.35;
  const FOUNTAIN_WORLD_Z = -2.85;
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(FOUNTAIN_WORLD_X, 0, FOUNTAIN_WORLD_Z);

  // 喷泉内壁 / 立柱 / 双贝壳盘专属克隆材质（严禁污染全场景共用 porcelainMat），挂接物理湿岸微渗暗化与水膜高光
  const fountainBasinInnerWetMat = tracker.mat(porcelainMat.clone());
  const fountainStemWetMat = tracker.mat(porcelainMat.clone());
  const lowerBowlInnerWetMat = tracker.mat(porcelainMat.clone());
  const upperBowlInnerWetMat = tracker.mat(porcelainMat.clone());
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(fountainBasinInnerWetMat, {
      waterY: 0.72,
      below: 0.56,
      above: 0.11,
      darken: 0.48,
      wetRoughness: 0.14,
      mossColor: 0x3b606e,
      mossStrength: 0.09,
      noiseAmp: 0.022,
      noiseFreq: 2.4,
      cacheTag: 'market_fountain_basin_inner',
    });
    H.applyWetShoreShader(fountainStemWetMat, {
      waterY: 0.72,
      below: 0.56,
      above: 0.30,
      darken: 0.50,
      wetRoughness: 0.14,
      mossColor: 0x3b606e,
      mossStrength: 0.08,
      noiseAmp: 0.028,
      noiseFreq: 2.6,
      cacheTag: 'market_fountain_stem',
    });
    H.applyWetShoreShader(lowerBowlInnerWetMat, {
      waterY: 1.78,
      below: 0.18,
      above: 0.065,
      darken: 0.52,
      wetRoughness: 0.14,
      mossColor: 0x3b606e,
      mossStrength: 0.06,
      noiseAmp: 0.015,
      noiseFreq: 3.2,
      cacheTag: 'market_fountain_lower_bowl',
    });
    H.applyWetShoreShader(upperBowlInnerWetMat, {
      waterY: 2.56,
      below: 0.14,
      above: 0.055,
      darken: 0.54,
      wetRoughness: 0.14,
      mossColor: 0x3b606e,
      mossStrength: 0.05,
      noiseAmp: 0.012,
      noiseFreq: 3.6,
      cacheTag: 'market_fountain_upper_bowl',
    });
  }

  // 1. 40 段高精度 LatheGeometry 车削雪瓷大理石水池（干爽外壁与湿岸内沿在池唇顶脊 (1.56, 0.84) 零缝对接）
  const basinOuterProfile = [
    new THREE.Vector2(1.86, 0.00),
    new THREE.Vector2(1.86, 0.12),
    new THREE.Vector2(1.72, 0.16),
    new THREE.Vector2(1.66, 0.24),
    new THREE.Vector2(1.52, 0.34), // 优雅收腰弧面凹槽
    new THREE.Vector2(1.56, 0.48), // 鼓腹雕花外壁
    new THREE.Vector2(1.50, 0.62), // 上收颈线脚
    new THREE.Vector2(1.64, 0.72), // 挑出池沿下托
    new THREE.Vector2(1.68, 0.80), // 圆润宽阔池唇外缘
    new THREE.Vector2(1.56, 0.84), // 池沿顶脊对接点
  ];
  const basinInnerProfile = [
    new THREE.Vector2(1.56, 0.84), // 池沿顶脊对接点
    new THREE.Vector2(1.40, 0.81), // 池唇内缘（湿岸水渍过渡）
    new THREE.Vector2(1.36, 0.68), // 内壁直落（水线暗化湿润高光）
    new THREE.Vector2(1.32, 0.18), // 池底转折
    new THREE.Vector2(0.02, 0.18), // 池底中心
  ];
  const basinOuterMesh = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(basinOuterProfile, 40)),
    porcelainMat
  );
  basinOuterMesh.castShadow = true;
  basinOuterMesh.receiveShadow = true;
  const basinInnerMesh = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(basinInnerProfile, 40)),
    fountainBasinInnerWetMat
  );
  basinInnerMesh.castShadow = true;
  basinInnerMesh.receiveShadow = true;
  fountainGroup.add(basinOuterMesh, basinInnerMesh);

  // 外壁 12 枚贴曲古典薄浮雕圆章（厚度 <= 0.022m，紧贴弧腹零外凸方块！） + 两条 40 段纤细香槟淡金拉丝环线
  const reliefMedGeo = tracker.geo(new THREE.CylinderGeometry(0.140, 0.150, 0.022, 24));
  const reliefRimGeo = tracker.geo(new THREE.TorusGeometry(0.118, 0.008, 8, 24));
  const reliefStudGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.046, 0.016, 16));
  for (let m = 0; m < 12; m++) {
    const a = (m / 12) * Math.PI * 2;
    const medGroup = new THREE.Group();
    medGroup.position.set(Math.cos(a) * 1.552, 0.48, Math.sin(a) * 1.552);
    medGroup.rotation.y = Math.PI * 0.5 - a;

    const med = new THREE.Mesh(reliefMedGeo, trimStoneMat);
    med.rotation.x = Math.PI * 0.5;
    med.position.z = 0.004;
    const rim = new THREE.Mesh(reliefRimGeo, goldMat);
    rim.position.z = 0.014;
    const stud = new THREE.Mesh(reliefStudGeo, goldMat);
    stud.rotation.x = Math.PI * 0.5;
    stud.position.z = 0.014;

    medGroup.add(med, rim, stud);
    fountainGroup.add(medGroup);
  }
  [
    [1.67, 0.22, 0.018],
    [1.61, 0.68, 0.020],
  ].forEach(([r, y, tubeR]) => {
    const gBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, tubeR, 8, 40)), goldMat);
    gBand.rotation.x = Math.PI * 0.5;
    gBand.position.y = y;
    fountainGroup.add(gBand);
  });

  // 深冰蓝釉面底盘衬托半透明浅岸羽化边缘（位于水面下方 0.52m，避免露白瓷底）
  const poolFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b5e96,
    roughness: 0.32,
    metalness: 0.12,
  }));
  const poolFloorDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.33, 36)), poolFloorMat);
  poolFloorDisc.rotation.x = -Math.PI * 0.5;
  poolFloorDisc.position.y = 0.20;
  fountainGroup.add(poolFloorDisc);

  // 2. 新版大厂 3A 水面引擎主池水体（Gerstner + 双法线 + 马赛克折射池底 + RGB 焦散 + 中柱碰撞泡沫/接触暗影）
  const poolWater = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 1.38,
    preset: 'fountain',
    bedStyle: 'mosaic',
    maxDepth: 0.72,
    waveAmp: 0.28,
    flowDir: [0.35, 0.94],
    flowSpeed: 0.42,
    obstacles: [{ x: FOUNTAIN_WORLD_X, z: FOUNTAIN_WORLD_Z, r: 0.36, kind: 0 }],
  });
  poolWater.mesh.position.set(0, 0.72, 0);
  fountainGroup.add(poolWater.mesh);

  // 3. 高分段古典车削中心立柱 + 双层贝壳浮雕喷水托盘（36 段车削，内壁湿岸暗化 + 3A 碗内马赛克水体）
  const lowerStemProfile = [
    new THREE.Vector2(0.54, 0.16),
    new THREE.Vector2(0.46, 0.28),
    new THREE.Vector2(0.30, 0.48),
    new THREE.Vector2(0.36, 0.72),
    new THREE.Vector2(0.26, 1.02),
    new THREE.Vector2(0.22, 1.28),
    new THREE.Vector2(0.34, 1.44),
  ];
  const lowerStem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(lowerStemProfile, 32)), fountainStemWetMat);
  lowerStem.castShadow = true;
  lowerStem.receiveShadow = true;

  // 第一层大型雪瓷贝壳托盘（y=1.44..1.84, r=0.96，外碗雪瓷 + 内碗湿岸着色）
  const lowerShellOuterProfile = [
    new THREE.Vector2(0.28, 1.42),
    new THREE.Vector2(0.54, 1.50),
    new THREE.Vector2(0.82, 1.62),
    new THREE.Vector2(0.98, 1.76),
    new THREE.Vector2(1.02, 1.82),
    new THREE.Vector2(0.94, 1.84),
  ];
  const lowerShellInnerProfile = [
    new THREE.Vector2(0.94, 1.84),
    new THREE.Vector2(0.84, 1.74),
    new THREE.Vector2(0.42, 1.66),
    new THREE.Vector2(0.18, 1.66),
  ];
  const lowerShellOuter = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(lowerShellOuterProfile, 36)), porcelainMat);
  lowerShellOuter.castShadow = true;
  lowerShellOuter.receiveShadow = true;
  const lowerShellInner = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(lowerShellInnerProfile, 36)), lowerBowlInnerWetMat);
  lowerShellInner.receiveShadow = true;

  // 下盘底部 16 瓣立体扇贝浮雕肋骨 + 盘缘鎏金细线 + 盘内 3A 水面引擎水盘
  const shellRibGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.048, 0.66, 8));
  for (let s = 0; s < 16; s++) {
    const a = (s / 16) * Math.PI * 2;
    const rib = new THREE.Mesh(shellRibGeo, trimStoneMat);
    rib.position.set(Math.cos(a) * 0.62, 1.58, Math.sin(a) * 0.62);
    rib.rotation.y = -a;
    rib.rotation.z = -1.16;
    fountainGroup.add(rib);
  }
  const lowerBowlGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.99, 0.016, 8, 36)), goldMat);
  lowerBowlGold.rotation.x = Math.PI * 0.5;
  lowerBowlGold.position.y = 1.80;
  const lowerBowlWater = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 0.90,
    preset: 'fountain',
    bedStyle: 'mosaic',
    maxDepth: 0.38,
    waveAmp: 0.18,
    flowDir: [-0.42, 0.91],
    flowSpeed: 0.48,
    obstacles: [{ x: FOUNTAIN_WORLD_X, z: FOUNTAIN_WORLD_Z, r: 0.20, kind: 0 }],
  });
  lowerBowlWater.mesh.position.set(0, 1.78, 0);

  // 第二层细腰车削立柱 + 上层精巧贝壳喷水托盘（y=2.34..2.62, r=0.58，内壁湿岸 + 3A 碗内马赛克水体）
  const upperStemProfile = [
    new THREE.Vector2(0.24, 1.66),
    new THREE.Vector2(0.18, 1.86),
    new THREE.Vector2(0.21, 2.04),
    new THREE.Vector2(0.15, 2.24),
    new THREE.Vector2(0.22, 2.36),
  ];
  const upperStem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(upperStemProfile, 32)), lowerBowlInnerWetMat);
  upperStem.castShadow = true;

  const upperShellOuterProfile = [
    new THREE.Vector2(0.18, 2.34),
    new THREE.Vector2(0.36, 2.40),
    new THREE.Vector2(0.56, 2.52),
    new THREE.Vector2(0.61, 2.59),
    new THREE.Vector2(0.55, 2.61),
  ];
  const upperShellInnerProfile = [
    new THREE.Vector2(0.55, 2.61),
    new THREE.Vector2(0.48, 2.53),
    new THREE.Vector2(0.16, 2.48),
  ];
  const upperShellOuter = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(upperShellOuterProfile, 32)), porcelainMat);
  upperShellOuter.castShadow = true;
  upperShellOuter.receiveShadow = true;
  const upperShellInner = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(upperShellInnerProfile, 32)), upperBowlInnerWetMat);
  upperShellInner.receiveShadow = true;
  for (let s = 0; s < 12; s++) {
    const a = (s / 12) * Math.PI * 2;
    const uRib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, 0.38, 6)), trimStoneMat);
    uRib.position.set(Math.cos(a) * 0.37, 2.44, Math.sin(a) * 0.37);
    uRib.rotation.y = -a;
    uRib.rotation.z = -1.12;
    fountainGroup.add(uRib);
  }
  const upperBowlGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.59, 0.013, 8, 32)), goldMat);
  upperBowlGold.rotation.x = Math.PI * 0.5;
  upperBowlGold.position.y = 2.58;
  const upperBowlWater = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 0.52,
    preset: 'fountain',
    bedStyle: 'mosaic',
    maxDepth: 0.30,
    waveAmp: 0.14,
    flowDir: [0.65, -0.76],
    flowSpeed: 0.52,
    obstacles: [{ x: FOUNTAIN_WORLD_X, z: FOUNTAIN_WORLD_Z, r: 0.18, kind: 0 }],
  });
  upperBowlWater.mesh.position.set(0, 2.56, 0);

  const fountainWaters = [poolWater, lowerBowlWater, upperBowlWater];
  const fountainRippleBaseCol = new THREE.Color(0xdcf0ff);
  const fountainRippleWishCol = new THREE.Color(0xffd98a);
  const fountainWaterLanterns = [
    { x: FOUNTAIN_WORLD_X, y: 2.35, z: FOUNTAIN_WORLD_Z + 0.45, intensity: 0.14, color: 0x7dd3fc },
  ];
  poolWater.setLanterns(fountainWaterLanterns);

  fountainGroup.add(
    lowerStem,
    lowerShellOuter,
    lowerShellInner,
    lowerBowlGold,
    lowerBowlWater.mesh,
    upperStem,
    upperShellOuter,
    upperShellInner,
    upperBowlGold,
    upperBowlWater.mesh
  );

  // 4. 顶冠【多面切面水晶柱 / 星芒鎏金皇家礼器】（完全替代电视天线金环与粗糙天使！）
  const relicBaseProfile = [
    new THREE.Vector2(0.22, 2.48),
    new THREE.Vector2(0.18, 2.56),
    new THREE.Vector2(0.11, 2.66),
    new THREE.Vector2(0.16, 2.76),
    new THREE.Vector2(0.24, 2.86),
    new THREE.Vector2(0.18, 2.88),
  ];
  const relicChalice = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(relicBaseProfile, 32)), goldMat);
  fountainGroup.add(relicChalice);

  // 4 条优雅 S 形鎏金卷草托臂环抱水晶主柱
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.14, 2.74, sa * 0.14),
      new THREE.Vector3(ca * 0.30, 2.94, sa * 0.30),
      new THREE.Vector3(ca * 0.24, 3.22, sa * 0.24),
      new THREE.Vector3(ca * 0.17, 3.36, sa * 0.17),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.018, 6, false)), goldMat);
    fountainGroup.add(arm);
  }

  // 可在抛币许愿时缓旋泛辉的多面切面冰蓝水晶主柱与星芒礼器
  const fountainRelicGroup = new THREE.Group();
  fountainRelicGroup.position.set(0, 3.34, 0);

  const fountainCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xb8ecff,
    emissive: new THREE.Color(0x2898e8),
    emissiveIntensity: 0.42,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.88,
  }));

  // 挺拔六棱切面主晶柱（柱身 + 上下尖棱锥冠）
  const mainPrismShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.155, 0.62, 6)), fountainCrystalMat);
  const mainPrismTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.13, 0.28, 6)), fountainCrystalMat);
  mainPrismTop.position.y = 0.45;
  const mainPrismBot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.155, 0.22, 6)), fountainCrystalMat);
  mainPrismBot.rotation.x = Math.PI;
  mainPrismBot.position.y = -0.42;
  fountainRelicGroup.add(mainPrismShaft, mainPrismTop, mainPrismBot);

  // 6 枚环绕副晶簇（参差斜插，呈现天然晶簇折光）
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const subH = k % 2 === 0 ? 0.34 : 0.25;
    const subMesh = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.056, subH, 6)), fountainCrystalMat);
    subMesh.position.set(Math.cos(a) * 0.15, -0.18 + (k % 2) * 0.06, Math.sin(a) * 0.15);
    subMesh.rotation.z = -Math.cos(a) * 0.42;
    subMesh.rotation.x = Math.sin(a) * 0.42;
    fountainRelicGroup.add(subMesh);
  }

  // 精致紧致的鎏金星芒冠饰（四瓣对称小菱芒，绝非浮夸天线大环）
  const relicCrownCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.016, 8, 24)), goldMat);
  relicCrownCollar.rotation.x = Math.PI * 0.5;
  relicCrownCollar.position.y = -0.24;
  fountainRelicGroup.add(relicCrownCollar);
  for (let s = 0; s < 4; s++) {
    const a = (s / 4) * Math.PI * 2;
    const petal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), goldMat);
    petal.scale.set(0.55, 1.55, 0.35);
    petal.position.set(Math.cos(a) * 0.21, -0.12, Math.sin(a) * 0.21);
    petal.rotation.y = -a;
    fountainRelicGroup.add(petal);
  }
  const relicTopStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.082, 0)), goldMat);
  relicTopStar.scale.set(0.75, 1.35, 0.75);
  relicTopStar.position.y = 0.66;
  fountainRelicGroup.add(relicTopStar);

  const relicGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.(),
    color: 0x9be4ff,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const relicGlow = new THREE.Sprite(relicGlowMat);
  relicGlow.position.y = 0.14;
  relicGlow.scale.set(1.35, 1.55, 1);
  fountainRelicGroup.add(relicGlow);
  fountainGroup.add(fountainRelicGroup);

  // 5. 优雅弧形柔边半透明水帘（双层动态 GLSL Shader 水裙 + 8 道柔和弧形细水丝 + 24 颗常驻水花粒子）
  const fountainVeilMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uEvening: { value: 0.25 },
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
      uniform float uEvening;
      varying vec2 vUv;
      void main() {
        // 向下优雅流动的细腻水丝条纹（vUv.y: 0 底 -> 1 顶）
        float fall = vUv.y * 5.0 + uTime * 2.6;
        float streams = 0.55 + 0.45 * sin(vUv.x * 62.83 + sin(fall * 1.4) * 0.7);
        float droplets = 0.65 + 0.35 * sin(fall * 8.0 + vUv.x * 25.13);
        float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        // 顶部溢水唇与底部溅落柔白水沫
        float foam = smoothstep(0.24, 0.0, vUv.y) * 0.55 + smoothstep(0.84, 1.0, vUv.y) * 0.35;
        vec3 col = mix(vec3(0.62, 0.90, 1.0), vec3(0.95, 0.99, 1.0), foam + streams * 0.28);
        float alpha = clamp((streams * droplets * 0.34 + foam * 0.26) * vertFade * (0.85 + uEvening * 0.22), 0.0, 0.58);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  // 上层水盘→下层水盘 柔边弧形水帘
  const upperVeilPts = [];
  for (let k = 0; k <= 10; k++) {
    const t = k / 10; // 0 底 -> 1 顶
    const y = THREE.MathUtils.lerp(1.78, 2.57, t);
    const r = 0.58 + Math.pow(1 - t, 1.35) * 0.24;
    upperVeilPts.push(new THREE.Vector2(r, y));
  }
  const upperVeil = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(upperVeilPts, 36)), fountainVeilMat);
  upperVeil.renderOrder = 3;

  // 下层水盘→主池 柔边弧形水帘
  const lowerVeilPts = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12;
    const y = THREE.MathUtils.lerp(0.72, 1.80, t);
    const r = 0.96 + Math.pow(1 - t, 1.35) * 0.16;
    lowerVeilPts.push(new THREE.Vector2(r, y));
  }
  const lowerVeil = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(lowerVeilPts, 36)), fountainVeilMat);
  lowerVeil.renderOrder = 3;
  fountainGroup.add(upperVeil, lowerVeil);

  // 8 道纤细柔边半透明抛物线细水丝（从上层贝壳盘轻跃而出）
  const waterJetMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xcff0ff,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  }));
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2;
    const pts = [];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const rad = 0.20 + t * 0.88;
      const py = 2.66 + Math.sin(t * Math.PI) * 0.34 - t * 1.94;
      pts.push(new THREE.Vector3(Math.cos(a) * rad, py, Math.sin(a) * rad));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 14, 0.013, 6, false)), waterJetMat);
    fountainGroup.add(tube);
  }

  // 24 颗常驻晶莹水花微粒（围绕水帘落水圈灵动跳跃！）
  const ambientSprayGeo = tracker.geo(new THREE.SphereGeometry(0.028, 6, 6));
  const ambientSprayMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe6f8ff,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  }));
  const fountainSprayParticles = [];
  for (let s = 0; s < 24; s++) {
    const spMesh = new THREE.Mesh(ambientSprayGeo, ambientSprayMat);
    fountainGroup.add(spMesh);
    fountainSprayParticles.push({
      mesh: spMesh,
      angle: (s / 24) * Math.PI * 2 + (s % 3) * 0.14,
      baseR: s % 3 === 0 ? 0.78 : 1.08,
      baseY: s % 3 === 0 ? 1.78 : 0.73,
      peak: 0.14 + (s % 4) * 0.06,
      speed: 2.2 + (s % 5) * 0.45,
      phase: s * 0.83,
    });
  }

  // 抛币许愿专属 3D 金币 + 升腾好运星环 + 12 颗星辉水花微粒（100% 保留完整交互体验）
  const wishCoin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.028, 16)), goldMat);
  wishCoin.visible = false;
  fountainGroup.add(wishCoin);

  const wishStarRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const wishStarRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.62, 32)), wishStarRingMat);
  wishStarRing.rotation.x = -Math.PI * 0.5;
  wishStarRing.position.y = 0.76;
  wishStarRing.renderOrder = 4;
  fountainGroup.add(wishStarRing);

  const wishStarRing2Mat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const wishStarRing2 = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.32, 0.44, 32)), wishStarRing2Mat);
  wishStarRing2.rotation.x = -Math.PI * 0.5;
  wishStarRing2.position.y = 0.78;
  wishStarRing2.renderOrder = 4;
  fountainGroup.add(wishStarRing2);

  const splashDropGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  const splashDropMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const splashDrops = [];
  for (let d = 0; d < 12; d++) {
    const dm = new THREE.Mesh(splashDropGeo, splashDropMat);
    dm.visible = false;
    fountainGroup.add(dm);
    splashDrops.push({
      mesh: dm,
      angle: (d / 12) * Math.PI * 2,
      speedR: 0.55 + (d % 4) * 0.22,
      peakY: 0.75 + (d % 3) * 0.32,
    });
  }

  // 喷泉水光折射 PointLight #4（严格预算内）
  const fountainLight = new THREE.PointLight(0x67e8f9, 1.35, 11, 1.6);
  fountainLight.position.set(0, 2.05, 0.55);
  fountainGroup.add(fountainLight);
  group.add(fountainGroup);

  /* --------------------------------------------------------------------------
   * 东侧英雄级自然舒展广场主红枫（Wave 2 根治全部三处穿模与中心异色灰白团块：
   *   1. 彻底移除导致树冠主分叉灰白/浅青异色团块的 mapleForkCushions（原 createLayeredFoliageCluster recolorMix 覆盖了红枫色相）；
   *   2. 前移略左至 (6.50, 0.12, -2.96)（Δx=-0.45m, Δz=+0.58m），搭配 scale=0.74, seed=61, ry=4.71 并平滑内收最左/右下外探叶簇，
   *      经 3D Box3 与 1080p 投影双验，与凯旋门白柱柱头、东拱廊白柱、东侧蓝篷顶部均保持 >= 0.50m 清晰视觉空气间隙！
   *   3. 树干根部升级为八角雕花雪瓷石砌树池围边（基础延伸至 y=0.00 稳跨台沿零浮空）+ 池内外散落红枫落叶！）
   * -------------------------------------------------------------------------- */
  const heroMapleGroup = new THREE.Group();
  heroMapleGroup.name = 'market_hero_crimson_maple';
  heroMapleGroup.position.set(6.50, 0.12, -2.96);

  // 1. 精雕八角雪瓷石砌树池围边（下延实体砌基至世界 y=0.00 彻底零浮空 + 八角凹嵌石板壁 + 雕花角柱 + 淡金腰带 + 倒角宽沿压顶！）
  const octPlinthProfile = [
    new THREE.Vector2(0.84, -0.12),
    new THREE.Vector2(0.84, 0.08),
    new THREE.Vector2(0.77, 0.12),
    new THREE.Vector2(0.75, 0.34),
    new THREE.Vector2(0.83, 0.40),
    new THREE.Vector2(0.81, 0.46),
    new THREE.Vector2(0.69, 0.46),
    new THREE.Vector2(0.67, 0.38),
    new THREE.Vector2(0.67, 0.16),
  ];
  const heroOctWellGeo = tracker.geo(new THREE.LatheGeometry(octPlinthProfile, 8));
  const heroOctWell = new THREE.Mesh(heroOctWellGeo, porcelainMat);
  heroOctWell.rotation.y = Math.PI / 8;
  heroOctWell.castShadow = true;
  heroOctWell.receiveShadow = true;

  // 底部深色精雕石灰石踢脚台座（在雪白大理石台基上提供利落轮廓明暗反差）
  const heroWellSkirt = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.845, 0.87, 0.21, 8)),
    carvedPlinthMat
  );
  heroWellSkirt.rotation.y = Math.PI / 8;
  heroWellSkirt.position.y = -0.015;
  heroWellSkirt.receiveShadow = true;

  const heroWellGoldBand = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.775, 0.016, 6, 8)),
    goldMat
  );
  heroWellGoldBand.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
  heroWellGoldBand.position.y = 0.26;
  heroMapleGroup.add(heroOctWell, heroWellSkirt, heroWellGoldBand);

  // 八角壁面雕花转角石柱与凹槽浅浮雕框板（让树池在 1080p 中远景极具古典石砌立体感！）
  const cornerPilGeo = tracker.geo(new THREE.BoxGeometry(0.085, 0.34, 0.085));
  const facePanelGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.18, 0.032));
  for (let oct = 0; oct < 8; oct++) {
    const ca = (oct / 8) * Math.PI * 2 + Math.PI / 8;
    const pil = new THREE.Mesh(cornerPilGeo, trimStoneMat);
    pil.position.set(Math.cos(ca) * 0.76, 0.23, Math.sin(ca) * 0.76);
    pil.rotation.y = -ca;
    heroMapleGroup.add(pil);

    const fa = (oct / 8) * Math.PI * 2;
    const panel = new THREE.Mesh(facePanelGeo, carvedPlinthMat);
    panel.position.set(Math.cos(fa) * 0.71, 0.23, Math.sin(fa) * 0.71);
    panel.rotation.y = -fa + Math.PI * 0.5;
    heroMapleGroup.add(panel);
  }

  // 共用外围圆弧树池几何体（供外围与景深多树种复用）
  const treePlanterProfile = [
    new THREE.Vector2(0.74, 0.00),
    new THREE.Vector2(0.74, 0.08),
    new THREE.Vector2(0.68, 0.13),
    new THREE.Vector2(0.66, 0.32),
    new THREE.Vector2(0.73, 0.39),
    new THREE.Vector2(0.71, 0.44),
    new THREE.Vector2(0.61, 0.44),
    new THREE.Vector2(0.59, 0.36),
    new THREE.Vector2(0.59, 0.18),
  ];
  const treePlanterRimGeo = tracker.geo(new THREE.LatheGeometry(treePlanterProfile, 24));
  const treePlanterGoldGeo = tracker.geo(new THREE.TorusGeometry(0.68, 0.014, 6, 24));

  // 自然起伏的松软暗暖褐培养土丘 + 8 块苔痕圆石 + 树池内外散落红枫落叶
  const soilGeo = tracker.geo(new THREE.CircleGeometry(0.68, 24, 0, Math.PI * 2));
  soilGeo.rotateX(-Math.PI * 0.5);
  const sPos = soilGeo.attributes.position;
  for (let vi = 0; vi < sPos.count; vi++) {
    const sx = sPos.getX(vi);
    const sz = sPos.getZ(vi);
    const dist = Math.hypot(sx, sz);
    const mound = Math.max(0, 1.0 - dist / 0.69) * 0.14 + Math.sin(sx * 6.4) * Math.cos(sz * 6.0) * 0.018;
    sPos.setY(vi, 0.35 + mound);
  }
  soilGeo.computeVertexNormals();
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b291c,
    roughness: 0.96,
    metalness: 0.02,
  }));
  const treeSoilMesh = new THREE.Mesh(soilGeo, soilMat);
  treeSoilMesh.receiveShadow = true;
  heroMapleGroup.add(treeSoilMesh);

  const riverStoneMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8b95a6, roughness: 0.86 }));
  for (let st = 0; st < 8; st++) {
    const sa = (st / 8) * Math.PI * 2 + 0.3;
    const sr = 0.36 + (st % 3) * 0.09;
    const stone = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.056 + (st % 2) * 0.018, 1)), riverStoneMat);
    stone.scale.set(1.25, 0.55, 0.95);
    stone.position.set(Math.cos(sa) * sr, 0.41, Math.sin(sa) * sr);
    stone.rotation.y = sa * 1.7;
    heroMapleGroup.add(stone);
  }

  // 树池泥土上的 18 片立体微弯暖红/金橙红枫落叶 + 池外石板自然散落的 20 片红枫落叶（按台阶高度精准贴地零浮空！）
  const leafPalette = [0xc9352a, 0xe25b32, 0xb82924, 0xf08c3c, 0xda4a2e];
  const leafMats = leafPalette.map((hex) => tracker.mat(new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.76,
    side: THREE.DoubleSide,
  })));
  const fallenLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.112, 0.088, 2, 2));
  fallenLeafGeo.rotateX(-Math.PI * 0.5);
  const flPos = fallenLeafGeo.attributes.position;
  for (let vi = 0; vi < flPos.count; vi++) {
    const lx = flPos.getX(vi);
    flPos.setY(vi, Math.abs(lx) * 0.24);
  }
  fallenLeafGeo.computeVertexNormals();
  for (let lf = 0; lf < 18; lf++) {
    const la = lf * 2.39996;
    const lr = 0.18 + Math.sqrt((lf + 0.5) / 18) * 0.44;
    const leafMesh = new THREE.Mesh(fallenLeafGeo, leafMats[lf % leafMats.length]);
    const localH = Math.max(0, 1.0 - lr / 0.69) * 0.14;
    leafMesh.position.set(Math.cos(la) * lr, 0.375 + localH, Math.sin(la) * lr);
    leafMesh.rotation.set((lf % 3 - 1) * 0.12, la, ((lf * 7) % 3 - 1) * 0.10);
    heroMapleGroup.add(leafMesh);
  }
  for (let lf = 0; lf < 20; lf++) {
    const la = lf * 2.39996 + 0.42;
    const lr = 0.94 + ((lf * 37) % 100) / 100 * 0.86;
    const lx = Math.cos(la) * lr;
    const lz = Math.sin(la) * lr;
    const worldZ = -2.96 + lz;
    // 精准贴合东台基 (y=0.12)、下踏步 (y=0.065) 或广场石板 (y=0.00)，杜绝任何悬空/埋地！
    const groundY = worldZ <= -2.64 ? 0.008 : (worldZ <= -2.37 ? -0.050 : -0.108);
    const leafMesh = new THREE.Mesh(fallenLeafGeo, leafMats[(lf + 2) % leafMats.length]);
    leafMesh.scale.setScalar(0.88 + (lf % 4) * 0.11);
    leafMesh.position.set(lx, groundY, lz);
    leafMesh.rotation.set((lf % 3 - 1) * 0.06, la * 1.3, ((lf * 5) % 3 - 1) * 0.06);
    heroMapleGroup.add(leafMesh);
  }

  // 2. 纯净绯红/橘红/金琥珀主红枫（彻底清除异色 mapleForkCushions，等比 scale=0.74，平滑微收外探侧枝确保全向 >= 0.50m 空气净距！）
  const heroMapleTree = H.createStylizedTree(tracker, {
    style: 'mapleRed',
    scale: 0.74,
    seed: 61,
    inPlanter: true,
  });
  heroMapleTree.group.position.set(0, 0.42, 0);
  heroMapleTree.group.scale.set(1.0, 1.0, 1.0);
  heroMapleTree.group.rotation.y = 4.71;
  heroMapleGroup.add(heroMapleTree.group);

  // 对最左侧与右下低垂外探叶簇做柔和向心微收（保持自然圆润树冠剪影，与凯旋门白柱头、东侧蓝篷均保留 >= 0.50m 清晰视觉空气间隙！）
  heroMapleGroup.updateMatrixWorld(true);
  heroMapleTree.group.traverse((ch) => {
    if (!ch || !ch.isInstancedMesh) return;
    const mat4 = new THREE.Matrix4();
    const invWorld = ch.matrixWorld.clone().invert();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    const wPos = new THREE.Vector3();
    let touched = false;
    for (let i = 0; i < ch.count; i++) {
      ch.getMatrixAt(i, mat4);
      mat4.decompose(pos, quat, scl);
      wPos.copy(pos).applyMatrix4(ch.matrixWorld);
      let mod = false;
      // 微收左侧外延叶簇（距凯旋门白柱头确保 AABB 净空 >= 0.45m！）
      if (wPos.x < 5.18) {
        wPos.x = 5.18 + (wPos.x - 5.18) * 0.16;
        scl.multiplyScalar(0.88);
        mod = true;
      }
      // 微收右下低垂侧枝叶簇（距东侧蓝篷顶部 xMin=8.61 确保 AABB 净空 >= 0.48m！）
      if (wPos.x > 7.78) {
        const pull = wPos.y < 4.25 ? 0.14 : 0.30;
        wPos.x = 7.78 + (wPos.x - 7.78) * pull;
        if (wPos.y < 4.05) wPos.y = Math.max(wPos.y, 3.75) + 0.16;
        scl.multiplyScalar(0.86);
        mod = true;
      }
      if (wPos.z < -4.88) {
        wPos.z = -4.88 + (wPos.z - -4.88) * 0.25;
        mod = true;
      }
      if (mod) {
        pos.copy(wPos).applyMatrix4(invWorld);
        mat4.compose(pos, quat, scl);
        ch.setMatrixAt(i, mat4);
        touched = true;
      }
    }
    if (touched) ch.instanceMatrix.needsUpdate = true;
  });

  group.add(heroMapleGroup);

  // 3. 多树种生态布局（4 株主力白桦/冰紫乔木精准进入默认 1080p 主镜头视野 + 6 株东西外围漫步林道，红枫 + 银白桦 + 冰紫 3+ 树种一眼尽览，全员零穿模！）
  const outerPromenadeTrees = [];
  [
    // 【默认 1080p 主视野核心多树种群】（西翼拱廊开阔庭院银白金桦 + 凯旋门左右后方景深冰紫/金绿白桦）
    { name: 'market_mid_birch_west',       style: 'birchGold',  x: -7.35, y: 0.12, z: -4.02, scale: 0.72, seed: 121, ry: 0.85 },
    { name: 'market_mid_violet_arch_l',    style: 'iceViolet',  x: -3.25, y: 0.00, z: -10.72, scale: 0.84, seed: 122, ry: 1.45 },
    { name: 'market_mid_birch_arch_r',     style: 'birchGreen', x:  3.28, y: 0.00, z: -10.72, scale: 0.84, seed: 126, ry: 0.55 },
    { name: 'market_mid_violet_east_back', style: 'iceViolet',  x:  5.45, y: 0.00, z: -11.45, scale: 0.72, seed: 135, ry: 2.15 },
    // 【东西漫步林道外围多树种交错林】
    { name: 'market_outer_birch_west_n',   style: 'birchGold',  x: -26.8, y: 0.00, z: -9.4,  scale: 0.86, seed: 133, ry: 0.65 },
    { name: 'market_outer_maple_west_s',   style: 'mapleRed',   x: -27.0, y: 0.00, z:  3.5,  scale: 0.80, seed: 129, ry: 0.45 },
    { name: 'market_outer_birch_west_fn',  style: 'birchGreen', x: -33.0, y: 0.00, z: -6.4,  scale: 0.88, seed: 123, ry: 2.35 },
    { name: 'market_outer_birch_east_n',   style: 'birchGold',  x:  26.8, y: 0.00, z: -9.4,  scale: 0.86, seed: 124, ry: 1.15 },
    { name: 'market_outer_violet_east',    style: 'iceViolet',  x:  27.6, y: 0.00, z: -2.8,  scale: 0.80, seed: 125, ry: 2.05 },
    { name: 'market_outer_maple_east_fn',  style: 'mapleRed',   x:  33.0, y: 0.00, z: -6.4,  scale: 0.82, seed: 131, ry: 2.60 },
  ].forEach((spec) => {
    const tg = new THREE.Group();
    tg.name = spec.name;
    tg.position.set(spec.x, spec.y || 0, spec.z);

    const rim = new THREE.Mesh(treePlanterRimGeo, porcelainMat);
    rim.castShadow = true;
    rim.receiveShadow = true;
    const goldBand = new THREE.Mesh(treePlanterGoldGeo, goldMat);
    goldBand.rotation.x = Math.PI * 0.5;
    goldBand.position.y = 0.24;
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.scale.setScalar(0.88);
    soil.receiveShadow = true;
    tg.add(rim, goldBand, soil);

    const tr = H.createStylizedTree(tracker, {
      style: spec.style,
      scale: spec.scale,
      seed: spec.seed,
      inPlanter: true,
    });
    tr.group.position.set(0, 0.40, 0);
    tr.group.rotation.y = spec.ry;
    tg.add(tr.group);
    group.add(tg);
    outerPromenadeTrees.push(tr);
  });

  updaters.push((dt, elapsed, env) => {
    heroMapleTree.update(elapsed, env);
    for (let i = 0; i < outerPromenadeTrees.length; i++) {
      outerPromenadeTrees[i].update(elapsed, env);
    }
  });

  // 复古铁艺木长椅加固器（加粗前后弧形铸铁腿 + 宽厚阶梯铸铁脚垫 + 横向拉杆 + 四脚独立接触阴影！）
  function reinforceBenchIronwork(bench) {
    const legFootGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.072, 0.044, 12));
    const footRingGeo = tracker.geo(new THREE.TorusGeometry(0.054, 0.010, 6, 14));
    const footShadowGeo = tracker.geo(new THREE.CircleGeometry(0.115, 16));
    footShadowGeo.rotateX(-Math.PI * 0.5);
    const footShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0d1628,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));

    [-0.76, 0.76].forEach((lx) => {
      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.018, 0.27),
        new THREE.Vector3(lx, 0.14, 0.21),
        new THREE.Vector3(lx, 0.30, 0.23),
        new THREE.Vector3(lx, 0.43, 0.20),
        new THREE.Vector3(lx, 0.62, 0.19),
      ]);
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.018, -0.29),
        new THREE.Vector3(lx, 0.16, -0.22),
        new THREE.Vector3(lx, 0.36, -0.23),
        new THREE.Vector3(lx, 0.46, -0.24),
      ]);
      const fLeg = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(fCurve, 20, 0.036, 10, false)), darkIronMat);
      fLeg.castShadow = true;
      const rLeg = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(rCurve, 18, 0.036, 10, false)), darkIronMat);
      rLeg.castShadow = true;
      const tieBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8)), darkIronMat);
      tieBar.rotation.x = Math.PI * 0.5;
      tieBar.position.set(lx, 0.17, -0.01);
      const tieRosette = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 8, 6)), goldMat);
      tieRosette.position.set(lx, 0.17, -0.01);
      bench.add(fLeg, rLeg, tieBar, tieRosette);

      [0.27, -0.29].forEach((fz) => {
        const pad = new THREE.Mesh(legFootGeo, darkIronMat);
        pad.position.set(lx, 0.022, fz);
        pad.castShadow = true;
        const ring = new THREE.Mesh(footRingGeo, goldMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.set(lx, 0.044, fz);
        const fSh = new THREE.Mesh(footShadowGeo, footShadowMat);
        fSh.position.set(lx, 0.008, fz);
        bench.add(pad, ring, fSh);
      });
    });

    // 底部水平前后铸铁联系横撑杆（稳固左右脚架）
    const crossStrut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 1.52, 8)), darkIronMat);
    crossStrut.rotation.z = Math.PI * 0.5;
    crossStrut.position.set(0, 0.17, -0.02);
    bench.add(crossStrut);
    return bench;
  }

  // 复古铁艺木长椅（东长椅同步微退至 (4.70, 0.12, -3.82) 与前移主红枫八角树池留足 >=0.28m 净空；西长椅稳坐 (-8.45, 0.12, -3.22) 严避西银白桦树池！）
  const benchEast = reinforceBenchIronwork(H.createWoodenBench(tracker, { scale: 0.96 }));
  benchEast.position.set(4.70, 0.12, -3.82);
  benchEast.rotation.y = -0.06;
  const benchWest = reinforceBenchIronwork(H.createWoodenBench(tracker, { scale: 0.96 }));
  benchWest.position.set(-8.45, 0.12, -3.22);
  benchWest.rotation.y = 0.08;
  group.add(benchEast, benchWest);

  // 大幅精简独立黑路灯：仅保留远西与东侧宽敞通道 2 盏功能主灯（PointLight #5 与 #6；总高精校为 3.83m 对标 1.65m 希尔维亚，并全面控曝！）
  const lampSpecs = [
    { x: -16.05, z: -1.92, withLight: true },
    { x: 15.25, z: -1.92, withLight: true },
  ];
  lampSpecs.forEach(({ x, z, withLight }) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 2.9,
      doubleHead: true,
      color: 0xf0be68,
      withLight,
    });
    lamp.group.position.set(x, 0, z);
    lamp.group.traverse((ch) => {
      if (!ch || !ch.material) return;
      if (ch.isSprite && ch.material.isSpriteMaterial) {
        ch.scale.set(0.84, 0.84, 1);
        ch.material.opacity = 0.16;
      } else if (ch.isMesh && ch.material.isMeshBasicMaterial) {
        ch.material.toneMapped = true;
        ch.material.color.setHex(0xfff1c4);
      } else if (ch.isMesh && ch.material.transparent && ch.material.emissive && ch.material.emissiveIntensity > 0) {
        ch.material.emissiveIntensity = Math.min(ch.material.emissiveIntensity, 0.95);
      }
    });
    group.add(lamp.group);
    updaters.push((dt, elapsed, env) => lamp.update(elapsed, env));
  });

  /* --------------------------------------------------------------------------
   * 前景层次道具群（z: +3.85 ~ +4.95，升级精雕木板条货箱、编织果筐与八辐带支撑腿手推车！）
   * -------------------------------------------------------------------------- */
  const fgGroup = new THREE.Group();

  // 通用精雕木框板条商货箱构造器（四角立柱 + 凹面水平板条 + 锻铁角箍 + 倒角盖板，彻底告别光面正方体！）
  function buildFramedMerchantCrate(w, h, d) {
    const cg = new THREE.Group();
    const core = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.06, h - 0.04, d - 0.06)), darkOakMat);
    core.castShadow = true;
    core.receiveShadow = true;
    cg.add(core);
    const hw = w * 0.5;
    const hh = h * 0.5;
    const hd = d * 0.5;
    // 四角坚固木柱与锻铁护角箍
    [[-hw + 0.032, -hd + 0.032], [hw - 0.032, -hd + 0.032], [-hw + 0.032, hd - 0.032], [hw - 0.032, hd - 0.032]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.064, h, 0.064)), oakMat);
      post.position.set(px, 0, pz);
      const strapTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.076, 0.034, 0.076)), darkIronMat);
      strapTop.position.set(px, hh - 0.05, pz);
      const strapBot = strapTop.clone();
      strapBot.position.y = -hh + 0.05;
      cg.add(post, strapTop, strapBot);
    });
    // 前后左右三道水平外突板条
    [-0.30, 0, 0.30].forEach((yf) => {
      const sy = yf * h;
      const slatF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.02, h * 0.22, 0.024)), oakMat);
      slatF.position.set(0, sy, hd - 0.012);
      const slatB = slatF.clone();
      slatB.position.z = -hd + 0.012;
      const slatL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, h * 0.22, d - 0.02)), oakMat);
      slatL.position.set(-hw + 0.012, sy, 0);
      const slatR = slatL.clone();
      slatR.position.x = hw - 0.012;
      cg.add(slatF, slatB, slatL, slatR);
    });
    const lid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.03, 0.038, d + 0.03)), oakMat);
    lid.position.y = hh - 0.012;
    lid.receiveShadow = true;
    cg.add(lid);
    return cg;
  }

  // 左前景：精雕板条商货箱堆 + 车削编织果篮与带柄红苹果
  const cratePositions = [
    [-13.8, 0.34, 4.10, 0.76, 0.68, 0.72, 0.14],
    [-12.88, 0.27, 4.35, 0.60, 0.54, 0.58, -0.22],
    [-13.48, 0.90, 4.12, 0.52, 0.44, 0.50, 0.32],
  ];
  cratePositions.forEach(([x, y, z, w, h, d, ry]) => {
    const cr = buildFramedMerchantCrate(w, h, d);
    cr.position.set(x, y, z);
    cr.rotation.y = ry;
    fgGroup.add(cr);
  });
  // 右箱顶置敞口编织果篮 + 层次分明带蒂红苹果与绿叶
  const appleBasketGroup = new THREE.Group();
  appleBasketGroup.position.set(-12.88, 0.55, 4.35);
  const appleBasketGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.24, 0.10),
    new THREE.Vector2(0.26, 0.18),
    new THREE.Vector2(0.23, 0.19),
    new THREE.Vector2(0.20, 0.09),
  ], 18));
  const appleBasket = new THREE.Mesh(appleBasketGeo, oakMat);
  appleBasket.castShadow = true;
  const appleBasketRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.25, 0.014, 6, 18)), darkOakMat);
  appleBasketRim.rotation.x = Math.PI * 0.5;
  appleBasketRim.position.y = 0.185;
  appleBasketGroup.add(appleBasket, appleBasketRim);
  const appleMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc82323, roughness: 0.30, metalness: 0.04 }));
  const appleGoldMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe68a2e, roughness: 0.34 }));
  const appleLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b7642, roughness: 0.62, side: THREE.DoubleSide }));
  for (let a = 0; a < 8; a++) {
    const rad = a === 7 ? 0.0 : 0.125;
    const ang = a * 0.90;
    const ap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 10, 8)), a % 3 === 0 ? appleGoldMat : appleMat);
    ap.scale.set(1.04, 0.90, 1.04);
    ap.position.set(Math.cos(ang) * rad, a === 7 ? 0.22 : (0.165 + (a % 2) * 0.025), Math.sin(ang) * rad);
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.006, 0.032, 5)), darkOakMat);
    stem.position.set(ap.position.x, ap.position.y + 0.065, ap.position.z);
    appleBasketGroup.add(ap, stem);
    if (a % 2 === 0) {
      const lf = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.046, 0.026)), appleLeafMat);
      lf.position.set(ap.position.x + 0.024, ap.position.y + 0.068, ap.position.z);
      lf.rotation.set(-0.5, ang, 0.3);
      appleBasketGroup.add(lf);
    }
  }
  fgGroup.add(appleBasketGroup);

  // 右前景：精雕八辐双轮欧陆商旅手推车（外倾栏板车厢 + 落地后支撑腿 + 弯曲木扶手 + 锻铁轴箍 + 蓝布绑带精装货箱！）
  const cart = new THREE.Group();
  cart.position.set(12.6, 0, 4.25);
  cart.rotation.y = -0.26;
  // 车厢底板与四面栏板护柱
  const cartFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.075, 0.96)), darkOakMat);
  cartFloor.position.y = 0.42;
  cartFloor.castShadow = true;
  cartFloor.receiveShadow = true;
  cart.add(cartFloor);
  // 两侧栏板 + 前后端板 + 锻铁角箍
  [-0.48, 0.48].forEach((sz) => {
    const railLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.70, 0.16, 0.05)), oakMat);
    railLow.position.set(0, 0.56, sz);
    const railHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.14, 0.05)), oakMat);
    railHigh.position.set(0, 0.76, sz * 1.06);
    const topCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.045, 0.07)), darkOakMat);
    topCap.position.set(0, 0.85, sz * 1.08);
    cart.add(railLow, railHigh, topCap);
    [-0.78, -0.26, 0.26, 0.78].forEach((sx) => {
      const stake = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.46, 0.055)), darkOakMat);
      stake.position.set(sx, 0.64, sz * 1.03);
      cart.add(stake);
    });
  });
  [-0.84, 0.84].forEach((ex) => {
    const endBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.42, 0.98)), oakMat);
    endBoard.position.set(ex, 0.64, 0);
    cart.add(endBoard);
  });
  // 落地后支撑木腿（严密接触地面 y=0，彻底告别车尾悬空！）
  [-0.34, 0.34].forEach((lz) => {
    const restLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.42, 0.065)), darkOakMat);
    restLeg.position.set(-0.68, 0.21, lz);
    restLeg.castShadow = true;
    const legShoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.04, 0.08)), darkIronMat);
    legShoe.position.set(-0.68, 0.02, lz);
    cart.add(restLeg, legShoe);
  });
  // 弯曲人体工学双木推杆 + 铁环箍
  [-0.34, 0.34].forEach((hz) => {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.72, 0.44, hz),
      new THREE.Vector3(-1.18, 0.48, hz),
      new THREE.Vector3(-1.68, 0.60, hz * 0.96),
      new THREE.Vector3(-1.94, 0.64, hz * 0.92),
    ]);
    const handle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hCurve, 12, 0.030, 8, false)), darkOakMat);
    handle.castShadow = true;
    const gripCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 8, 6)), bronzeMat);
    gripCap.position.set(-1.94, 0.64, hz * 0.92);
    cart.add(handle, gripCap);
  });
  // 贯通车轴 + 两侧精雕 8 辐木轮与铁轮箍（轮底严密触地 y=0！）
  const axle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 1.28, 10)), darkIronMat);
  axle.rotation.x = Math.PI * 0.5;
  axle.position.set(0.22, 0.41, 0);
  cart.add(axle);
  [-0.58, 0.58].forEach((wz) => {
    const wg = new THREE.Group();
    wg.position.set(0.22, 0.41, wz);
    const wheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.045, 8, 22)), darkOakMat);
    const ironRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.40, 0.015, 6, 22)), darkIronMat);
    const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.15, 12)), bronzeMat);
    hub.rotation.x = Math.PI * 0.5;
    const hubCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 8, 6)), goldMat);
    hubCap.position.z = wz > 0 ? 0.08 : -0.08;
    wg.add(wheel, ironRim, hub, hubCap);
    for (let sp = 0; sp < 4; sp++) {
      const spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.70, 6)), oakMat);
      spoke.rotation.z = (sp / 4) * Math.PI;
      wg.add(spoke);
    }
    cart.add(wg);
  });
  // 车厢内载精雕板条商箱 + 皇家蓝绒布盖毡与金色束带
  const cartCrate = buildFramedMerchantCrate(0.84, 0.52, 0.62);
  cartCrate.position.set(0.18, 0.72, 0);
  const cargoClothMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.74, metalness: 0.06 }));
  const cargoDrapeTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.032, 0.66)), cargoClothMat);
  cargoDrapeTop.position.set(0.18, 0.99, 0);
  const cargoDrapeFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.24, 0.025)), cargoClothMat);
  cargoDrapeFront.position.set(0.18, 0.88, 0.335);
  const cargoStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.56, 0.68)), goldMat);
  cargoStrap.position.set(0.18, 0.74, 0);
  const sideParcel = buildFramedMerchantCrate(0.46, 0.34, 0.56);
  sideParcel.position.set(-0.50, 0.63, 0.04);
  sideParcel.rotation.y = 0.08;
  cart.add(cartCrate, cargoDrapeTop, cargoDrapeFront, cargoStrap, sideParcel);
  fgGroup.add(cart);

  // 街角 36 段车削雪瓷罗马大花钵 + 全 3D 体积盆栽花艺（起伏暗土填满钵口 + 锯齿绿叶团 + 真实立体多瓣玫瑰/霜蓝绣球 + 贴沿自然垂落叶脉常春藤！）
  const romanUrnProfile = [
    new THREE.Vector2(0.36, 0.00),
    new THREE.Vector2(0.36, 0.07),
    new THREE.Vector2(0.28, 0.12),
    new THREE.Vector2(0.20, 0.22), // 收腰古典高脚
    new THREE.Vector2(0.26, 0.30),
    new THREE.Vector2(0.44, 0.46), // 饱满鼓腹罗马钵身
    new THREE.Vector2(0.47, 0.62),
    new THREE.Vector2(0.43, 0.70), // 上颈收口
    new THREE.Vector2(0.55, 0.76), // 外翻宽阔卷口唇边
    new THREE.Vector2(0.56, 0.81),
    new THREE.Vector2(0.49, 0.82),
    new THREE.Vector2(0.43, 0.74), // 真实中空凹陷内壁
    new THREE.Vector2(0.40, 0.56),
  ];
  const romanUrnGeo = tracker.geo(new THREE.LatheGeometry(romanUrnProfile, 36));
  const romanUrnFoliage = [];

  // 前景左白瓷玫瑰大花钵 (-4.38, 0, 2.50) 完整归位平整主广场石面，彻底告别骑跨南侧道牙高低差边沿！
  [
    { x: -18.8, z: 4.48, theme: 'hydrangea' },
    { x: -4.38, z: 2.50, theme: 'rose' },
    { x:  6.95, z: 4.48, theme: 'hydrangea' },
    { x:  18.6, z: 4.48, theme: 'rose' },
  ].forEach((spec, idx) => {
    const ug = new THREE.Group();
    ug.position.set(spec.x, 0, spec.z);

    // 切角大理石方座底盘 + 36 段车削罗马花钵 + 淡金腰带环
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.09, 0.76)), trimStoneMat);
    plinth.position.y = 0.045;
    plinth.receiveShadow = true;
    const urnMesh = new THREE.Mesh(romanUrnGeo, porcelainMat);
    urnMesh.position.y = 0.08;
    urnMesh.castShadow = true;
    urnMesh.receiveShadow = true;
    const urnGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.472, 0.013, 8, 36)), goldMat);
    urnGoldRing.rotation.x = Math.PI * 0.5;
    urnGoldRing.position.y = 0.68;
    ug.add(plinth, urnMesh, urnGoldRing);

    // 英雄级 3D 玫瑰 / 霜蓝绣球与贴合钵沿的自然收尖 3D 叶脉常春藤蔓（零波点纸帽、零悬浮绿帘、零硬直管！）
    const arrangement = buildBotanicalUrnArrangement({
      theme: spec.theme,
      lipRadius: 0.44,
      lipOuterR: 0.56,
      soilY: 0.82,
      bellyR: 0.47,
      rimH: 0.90,
      vineDrop: 0.46,
      foliageW: 0.86,
      foliageH: 0.48,
      seed: 910 + idx * 31,
    });
    ug.add(arrangement);
    romanUrnFoliage.push(arrangement);

    fgGroup.add(ug);
  });

  group.add(fgGroup);

  /* --------------------------------------------------------------------------
   * 【阶段三：高质量化】左右翼商廊细金链微光垂饰（彻底删除横穿中央拱廊的黑高压电线与白乒乓球！）
   * -------------------------------------------------------------------------- */
  const garlandGroup = new THREE.Group();
  const garlandBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d4,
    emissive: new THREE.Color(0xffbe55),
    emissiveIntensity: 1.15,
    roughness: 0.16,
  }));
  const garlandHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd27a,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const garlandStrings = [];
  // 静态审计 P0 修复：彻底拆分为柱间分段抛物线（左右翼各 4 跨共 8 段），每根石柱柱头盖板正面 (y=4.42, z=-6.417) 实装锻铁挂环，
  // 悬链两端锁死于相邻柱顶铁环中心 (y=4.39, z=-6.395)，全段位于拱券 (z=-6.44) 前方净空、拱心石下方净空、商会旗 (z=-6.34) 后方净空，零切穿石柱、零端点悬空！
  const garlandAnchorY = 4.39;
  const garlandAnchorZ = -6.395;
  const columnAnchorXs = [-23.66, -19.06, -14.46, -9.86, -5.26, 5.26, 9.86, 14.46, 19.06, 23.66];
  const anchorPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.046, 10));
  const anchorRingGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.011, 6, 14));
  for (let ci = 0; ci < columnAnchorXs.length; ci++) {
    const cx = columnAnchorXs[ci];
    const plate = new THREE.Mesh(anchorPlateGeo, darkIronMat);
    plate.rotation.x = Math.PI * 0.5;
    plate.position.set(cx, garlandAnchorY + 0.02, -6.432);
    const ring = new THREE.Mesh(anchorRingGeo, goldMat);
    ring.rotation.y = Math.PI * 0.5;
    ring.position.set(cx, garlandAnchorY, garlandAnchorZ);
    garlandGroup.add(plate, ring);
  }

  const stringSpecs = [
    { x0: -23.66, x1: -19.06, z: garlandAnchorZ, yTop: garlandAnchorY, sag: 0.30, bulbs: 3 },
    { x0: -19.06, x1: -14.46, z: garlandAnchorZ, yTop: garlandAnchorY, sag: 0.30, bulbs: 3 },
    { x0: -14.46, x1: -9.86, z: garlandAnchorZ, yTop: garlandAnchorY, sag: 0.30, bulbs: 3 },
    { x0: -9.86, x1: -5.26, z: garlandAnchorZ, yTop: garlandAnchorY, sag: 0.30, bulbs: 3 },
    { x0: 5.26, x1: 9.86, z: garlandAnchorZ, yTop: garlandAnchorY, sag: 0.30, bulbs: 3 },
    { x0: 9.86, x1: 14.46, z: garlandAnchorZ, yTop: garlandAnchorY, sag: 0.30, bulbs: 3 },
    { x0: 14.46, x1: 19.06, z: garlandAnchorZ, yTop: garlandAnchorY, sag: 0.30, bulbs: 3 },
    { x0: 19.06, x1: 23.66, z: garlandAnchorZ, yTop: garlandAnchorY, sag: 0.30, bulbs: 3 },
  ];

  const pendantGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  const pendantCapGeo = tracker.geo(new THREE.ConeGeometry(0.056, 0.065, 6));
  const pendantDropGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.062, 5));
  stringSpecs.forEach((sp, sIdx) => {
    const sg = new THREE.Group();
    sg.position.set(0, sp.yTop, sp.z);
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const x = THREE.MathUtils.lerp(sp.x0, sp.x1, t);
      const y = -4 * t * (1 - t) * sp.sag;
      pts.push(new THREE.Vector3(x, y, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    // 极细香槟金悬链（r = 0.008），彻底告别黑色高压粗电线
    const chain = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 20, 0.008, 6, false)), goldMat);
    sg.add(chain);

    for (let b = 1; b <= sp.bulbs; b++) {
      const t = b / (sp.bulbs + 1);
      const p = curve.getPoint(t);
      const dropWire = new THREE.Mesh(pendantDropGeo, goldMat);
      dropWire.position.set(p.x, p.y - 0.031, 0);
      const cap = new THREE.Mesh(pendantCapGeo, goldMat);
      cap.position.set(p.x, p.y - 0.068, 0);
      const bulb = new THREE.Mesh(pendantGemGeo, garlandBulbMat);
      bulb.scale.set(0.85, 1.35, 0.85);
      bulb.position.set(p.x, p.y - 0.158, 0);
      const halo = new THREE.Sprite(garlandHaloMat);
      halo.position.set(p.x, p.y - 0.158, 0);
      halo.scale.set(0.62, 0.62, 1);
      sg.add(dropWire, cap, bulb, halo);
    }
    garlandGroup.add(sg);
    garlandStrings.push({ group: sg, baseZ: sp.z, phase: sIdx * 0.95 });
  });
  group.add(garlandGroup);

  // 4 道穿廊与广场斜射清晨丁达尔体积光束（Z 轴倾角对齐主方向光 dawn [-18,20,14] 左上→右下 `\`，凯旋门双光束轻薄通透 opacity 0.09–0.12！）
  const marketShafts = [];
  [
    { x: -10.5, y: 5.5, z: -2.2, rz: 0.26, col: 0xffe9be, topR: 0.85, botR: 2.8, height: 12.5, opacity: 0.11, isCenter: false },
    { x: -0.15, y: 3.7, z: -6.55, rz: 0.34, col: 0xffe4ad, topR: 0.72, botR: 2.25, height: 8.6, opacity: 0.11, isCenter: true },
    { x:  0.65, y: 3.3, z: -5.45, rz: 0.32, col: 0xffe9c2, topR: 0.56, botR: 1.85, height: 7.4, opacity: 0.09, isCenter: true },
    { x:  10.8, y: 5.5, z: -2.2, rz: 0.24, col: 0xffe9be, topR: 0.85, botR: 2.8, height: 12.5, opacity: 0.11, isCenter: false },
  ].forEach((cfg) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: cfg.topR,
      botR: cfg.botR,
      height: cfg.height,
      color: cfg.col,
      opacity: cfg.opacity,
    });
    sh.mesh.position.set(cfg.x, cfg.y, cfg.z);
    sh.mesh.rotation.set(0.30, 0, cfg.rz);
    group.add(sh.mesh);
    marketShafts.push({ shaft: sh, isCenter: cfg.isCenter, baseOp: cfg.opacity });
  });

  /* --------------------------------------------------------------------------
   * 权威四向出口传送阵（严格对齐 meta.connections）
   * -------------------------------------------------------------------------- */
  const positionOverrides = {
    road: { x: -20.8, z: 1.5, spawnX: -18.5, spawnZ: 1.3, color: 0xfbbf24 },
    capital_belltower: { x: -20.4, z: -1.2, spawnX: -18.0, spawnZ: -0.9, color: 0x818cf8 },
    star_festival_plaza: { x: 0.0, z: -2.1, spawnX: 0.0, spawnZ: -0.5, color: 0xf472b6 },
    academy_gate: { x: 20.8, z: 0.4, spawnX: 18.6, spawnZ: 0.4, color: 0x38bdf8 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0, 1.2];

  // 永久隐藏全场景 FloorMarker 悬浮八面体菱晶，且默认初始隐匿地环（仅玩家靠近 < 2.6m 时柔和淡入！）
  function initProximityMarker(marker) {
    const ring = marker?.group?.children?.[0];
    const gem = marker?.group?.children?.[1];
    if (gem) {
      gem.visible = false;
      if (gem.material) gem.material.opacity = 0;
    }
    if (ring) {
      ring.visible = false;
      if (ring.material?.uniforms?.uOpacity) ring.material.uniforms.uOpacity.value = 0;
    }
  }
  function updateProximityMarker(marker, elapsed, px, pz) {
    marker.update(elapsed);
    const ring = marker?.group?.children?.[0];
    const gem = marker?.group?.children?.[1];
    if (gem) {
      gem.visible = false;
      if (gem.material) gem.material.opacity = 0;
    }
    if (!ring) return;
    const dist = Math.hypot(px - marker.group.position.x, pz - marker.group.position.z);
    const t = THREE.MathUtils.clamp((2.6 - dist) / 1.15, 0.0, 1.0);
    const fade = t * t * (3.0 - 2.0 * t);
    ring.visible = fade > 0.004;
    if (ring.material?.uniforms?.uOpacity) {
      ring.material.uniforms.uOpacity.value *= fade;
    }
  }
  for (let i = 0; i < portalMarkers.length; i++) initProximityMarker(portalMarkers[i]);

  /* --------------------------------------------------------------------------
   * 【阶段四：创意化】5 大高质感微交互与 2 项核心创意亮点 + 地面提示符
   * -------------------------------------------------------------------------- */
  const interactionMarkers = [];
  function placeInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    m.group.position.set(x, 0, z);
    initProximityMarker(m);
    group.add(m.group);
    interactionMarkers.push(m);
  }

  // 交互动画状态机
  const animState = {
    // ① 魔晶原矿纯度鉴宝台
    crystalTimer: 0,
    crystalCount: 0,
    crystalColor: 0x38bdf8,
    // ② 炼金药剂霓虹调和架
    alchemyTimer: 0,
    alchemyCount: 0,
    // ③ 商会告示栏
    noticeTimer: 0,
    noticeCount: 0,
    // ④ 星辉喷泉抛币与周期落水波纹
    wishTimer: 99,
    wishCount: 0,
    wishWaveFired: false,
    wishEchoFired: false,
    poolSplashAccum: 0.55,
    poolSplashIdx: 0,
    lowerBowlSplashAccum: 0.60,
    lowerBowlSplashIdx: 0,
    upperBowlSplashAccum: 0.75,
    upperBowlSplashIdx: 0,
    // ⑤ 精灵织锦挂毯
    silkTimer: 0,
    silkCount: 0,
  };

  const crystalTiers = [
    {
      title: '【甲等 · 极寒苍晶】纯度 94.2%',
      desc: '冰蓝棱光清澈如北境初雪，内蕴微弱水灵共鸣，适合雕琢高阶冰系魔导杖芯。',
      color: 0x38bdf8,
      emissive: 0x0284c7,
    },
    {
      title: '【王室级 · 月辉星晶】纯度 98.7%',
      desc: '七彩折射间浮现银月纹路！连一旁的鉴宝师都忍不住连连惊叹，估值抵得上半座庄园。',
      color: 0xa5f3fc,
      emissive: 0x6366f1,
    },
    {
      title: '【传说级 · 万象零度心核】纯度 99.9%',
      desc: '极寒与星辉交织的稀世结晶！它仿佛感应到了希尔维亚体内的冰水魔力，轻鸣着向你致意。',
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
    },
  ];

  const alchemyRecipes = [
    {
      name: '《星夜极光露》',
      desc: '赤焰与深海魔药在铜锅中化作漫天紫金星云！饮下一滴，据说连施法咏唱都会带出极光尾迹。',
      color: 0xc084fc,
    },
    {
      name: '《霜玫瑰霓虹膏》',
      desc: '紫蓝霓虹气泡螺旋升空、香气沁凉甜美——这可是阿斯拉贵族千金间最抢手的冰系增幅秘药！',
      color: 0xf472b6,
    },
    {
      name: '《澄星秘酿 · 维斯特利亚特调》',
      desc: '星云般的金青气泡在空中炸成细碎微光，炼金店主笑称你天生就有炼金大师的手感！',
      color: 0x38bdf8,
    },
  ];

  const noticeBulletins = [
    '【王都商会 · 魔晶行情】北境冰晶原矿今秋供不应求，甲等苍晶收购价上浮三成，持矿贵族可至西侧鉴宝台验货。',
    '【星辰祭 · 特别通告】星辰祭夜市广场将于入夜后试飞皇家双桅浮空魔导飞舟，穿过中央凯旋拱门即可抵达！',
    '【阿斯拉 · 开学特惠】凭阿斯拉魔法大学徽章，在东侧《星羽卷轴书铺》选购羊皮卷轴与鹅毛笔一律九折。',
    '【北境商队 · 旅途见闻】昨夜抵都的澄岚镇商队带来霜枫蜜酒，听说澄岚溪街的草叶小船与肉饼摊依旧热气腾腾。',
  ];

  const fountainWishes = [
    '金币划出清脆金弧落入星辉池心，涟漪化作星芒——愿维斯特利亚家的人永远平安自在。',
    '星仪天使顶端的黄铜星环为你轻快旋舞，池水泛起柔和金光：今日的好运与悠闲都已落袋！',
    '水花与金币清音交融，碧蓝水波层层漾开——希望接下来在阿斯拉的每一天，都能偷得浮生半日闲。',
    '一枚金币沉入星辉池底，映出一抹淡蓝倒影：无论风雪或晴昼，都要按自己的步调好好生活呀。',
  ];

  const silkComments = [
    '指尖轻拂冰蓝精灵织锦，丝缎漾起一泓月华星光——这般冷清又雅致的色调，最衬银发千金不过了。',
    '织锦上的银线雪花随着微风泛起柔波，摸起来凉滑如初雪，拿来裁成披肩定会引来全学院侧目。',
    '精灵工匠以月露浸染的星纹布匹流光溢彩，希尔维亚暗自记下了价格——等攒够零花钱再悄悄来买。',
  ];

  // 布置 5 个微交互地面光符（同步对齐精修后的摊位与喷泉坐标）
  placeInteractMarker(-12.25, -1.15, 0x38bdf8);
  placeInteractMarker(11.45, -1.15, 0xc084fc);
  placeInteractMarker(15.25, -1.25, 0xfbbf24);
  placeInteractMarker(-4.10, -0.58, 0x67e8f9);
  placeInteractMarker(-16.05, -1.15, 0x5eead4);

  const interactables = [
    {
      id: 'crystal_appraisal',
      label: '鉴定冰晶原矿纯度',
      prompt: '按 [E] 注入冰水魔力 · 鉴定魔晶原矿纯度',
      x: -12.25,
      z: -1.15,
      radius: 2.3,
      onInteract() {
        const tier = crystalTiers[animState.crystalCount % crystalTiers.length];
        animState.crystalCount++;
        animState.crystalTimer = 4.8;
        animState.crystalColor = tier.color;
        mainCrystal.mat.color.setHex(tier.color);
        mainCrystal.mat.emissive.setHex(tier.emissive);
        playSfx('crystal');
        triggerAtmospherePulse({ color: tier.color, intensity: 7.2, x: -12.25, y: 3.5, z: -2.2 });
        notify(`✦ 魔晶纯度鉴定：${tier.title} — ${tier.desc}`, 4600);
      },
    },
    {
      id: 'alchemy_mixer',
      label: '调和霓虹炼金药剂',
      prompt: '按 [E] 倾倒红蓝魔药 · 启动霓虹星云调和架',
      x: 11.45,
      z: -1.15,
      radius: 2.3,
      onInteract() {
        const rec = alchemyRecipes[animState.alchemyCount % alchemyRecipes.length];
        animState.alchemyCount++;
        animState.alchemyTimer = 5.2;
        brewMat.color.setHex(rec.color);
        brewMat.emissive.setHex(rec.color);
        playSfx('magic');
        triggerAtmospherePulse({ color: rec.color, intensity: 7.0, x: 11.45, y: 3.5, z: -2.2 });
        notify(`✦ 炼金调和成功：${rec.name} — ${rec.desc}`, 4600);
      },
    },
    {
      id: 'guild_notice_board',
      label: '查阅王都商会告示栏',
      prompt: '按 [E] 翻阅王都商会物价表与奇闻通告',
      x: 15.25,
      z: -1.25,
      radius: 2.2,
      onInteract() {
        const text = noticeBulletins[animState.noticeCount % noticeBulletins.length];
        animState.noticeCount++;
        animState.noticeTimer = 3.2;
        playSfx('paper');
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 4.5, x: 15.25, y: 2.8, z: -2.4 });
        notify(text, 4800);
      },
    },
    {
      id: 'fountain_wish',
      label: '星辉喷泉抛币许愿',
      prompt: '按 [E] 抛出金币 · 向星辉喷泉许愿',
      x: -4.10,
      z: -0.58,
      radius: 2.25,
      onInteract() {
        const wish = fountainWishes[animState.wishCount % fountainWishes.length];
        animState.wishCount++;
        animState.wishTimer = 0.0;
        animState.wishWaveFired = false;
        animState.wishEchoFired = false;
        playSfx('water');
        playSfx('chime');
        triggerAtmospherePulse({ color: 0xfde047, intensity: 5.5, x: -4.35, y: 2.6, z: -2.5 });
        notify(`✦ 星辉喷泉祈愿：${wish}`, 4400);
      },
    },
    {
      id: 'elven_tapestry',
      label: '挑选精灵织锦丝绸',
      prompt: '按 [E] 轻触精灵织锦挂毯 · 赏鉴冰蓝星缎',
      x: -16.05,
      z: -1.15,
      radius: 2.2,
      onInteract() {
        const line = silkComments[animState.silkCount % silkComments.length];
        animState.silkCount++;
        animState.silkTimer = 3.4;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0x67e8f9, intensity: 4.8, x: -16.05, y: 2.8, z: -2.5 });
        notify(`✦ 月织精灵锦缎：${line}`, 4200);
      },
    },
  ];

  // 可选 NPC 彩蛋：学院熟人诺艾儿（移至 (4.90, 1.05) 与左侧卷轴摊及右侧商会行情立牌均拉开 +60px 黄金呼吸留白！）
  const npcs = [
    {
      spriteId: 'noelle',
      name: '诺艾儿',
      x: 4.90,
      z: 1.05,
      height: 2.35,
      facing: -1,
      greeting: '希尔维亚同学！这里的冰晶原矿刚到了一批北境新货，要不要先去西边鉴宝台试试手气？东边的星露炼金坊今天也能免费体验调和哦！',
    },
  ];

  /* --------------------------------------------------------------------------
   * 每帧电影级实时动画、环境响应与微交互演出更新
   * -------------------------------------------------------------------------- */
  function update(dt, elapsed, env) {
    const rain = env.rainIntensity || 0;
    const wind = env.windStrength || 0.25;
    const dusk = env.duskFactor || 0;
    const night = env.nightFactor || 0;
    const sun = env.sunFactor || 0;
    const flash = env.lightningFlash || 0;
    const eveningLevel = Math.min(1.25, 0.28 + dusk * 0.75 + night * 1.05 + (env.fogDensity || 0) * 0.35);

    // 1. 更新树木、路灯、罗马花钵/河岸花箱花藤与近距淡显地面光符（远离时完全隐匿，永久隐藏悬浮菱晶）
    const pX = typeof env.playerX === 'number' ? env.playerX : 0;
    const pZ = typeof env.playerZ === 'number' ? env.playerZ : 1.2;
    for (let i = 0; i < updaters.length; i++) updaters[i](dt, elapsed, env);
    for (let i = 0; i < portalMarkers.length; i++) updateProximityMarker(portalMarkers[i], elapsed, pX, pZ);
    for (let i = 0; i < interactionMarkers.length; i++) updateProximityMarker(interactionMarkers[i], elapsed, pX, pZ);
    for (let i = 0; i < riverPlanterFoliage.length; i++) riverPlanterFoliage[i].update(elapsed, env);
    for (let i = 0; i < romanUrnFoliage.length; i++) romanUrnFoliage[i].update(elapsed, env);
    for (let i = 0; i < medievalStalls.length; i++) {
      if (typeof medievalStalls[i]?.update === 'function') medievalStalls[i].update(elapsed, env);
    }

    // 2. 雨天 PBR 湿度反光响应（晴天保持 roughness=1.0 × roughnessMap 精确锁定 0.72~0.92 干石哑光，雨天平滑过渡湿润反光）
    plazaFloorMat.roughness = THREE.MathUtils.lerp(1.0, 0.24, rain);
    plazaFloorMat.metalness = THREE.MathUtils.lerp(0.015, 0.16, rain);
    medallionMat.roughness = THREE.MathUtils.lerp(1.0, 0.24, rain);
    medallionMat.metalness = THREE.MathUtils.lerp(0.03, 0.18, rain);
    arcadeFloorMat.roughness = THREE.MathUtils.lerp(1.0, 0.28, rain);
    arcadeFloorMat.metalness = THREE.MathUtils.lerp(0.02, 0.14, rain);
    slateRoofMat.roughness = THREE.MathUtils.lerp(0.52, 0.20, rain);
    for (let i = 0; i < stallAwningMats.length; i++) {
      stallAwningMats[i].roughness = THREE.MathUtils.lerp(0.72, 0.36, rain);
    }

    // 3. 商廊底层暖暗橱窗、二层暖光花窗、凯旋门高拱彩窗、壁灯、远景灯海与翼廊细金链垂饰昼夜严格控曝响应
    const isDaytime = dusk < 0.2 && night < 0.2;
    const archNightMix = THREE.MathUtils.smoothstep(Math.max(dusk, night), 0.18, 0.65);
    groundShopWinMat.emissiveIntensity = Math.min(1.05, 0.22 + dusk * 0.48 + night * 0.72 + flash * 0.20);
    shopWinMat.emissiveIntensity = Math.min(1.28, 0.36 + dusk * 0.56 + night * 0.78 + flash * 0.25);
    coldWinMat.emissiveIntensity = Math.min(1.18, 0.28 + dusk * 0.44 + night * 0.68 + flash * 0.32);
    triumphWinMat.emissiveIntensity = Math.min(1.22, 0.26 + dusk * 0.50 + night * 0.76 + flash * 0.25);
    archLight.intensity = (isDaytime ? 0.18 : (0.18 + archNightMix * (dusk * 1.40 + night * 2.20)))
      * (0.95 + 0.05 * Math.sin(elapsed * 4.5));

    const sconceIntensity = Math.min(1.35, 0.72 + dusk * 0.45 + night * 0.62 + Math.sin(elapsed * 3.6) * 0.06);
    const sconceHaloOp = Math.min(0.46, (isDaytime ? 0.10 : 0.14) + dusk * 0.18 + night * 0.28);
    for (let i = 0; i < wallSconceGlowMats.length; i++) wallSconceGlowMats[i].emissiveIntensity = sconceIntensity;
    for (let i = 0; i < wallSconceHaloMats.length; i++) wallSconceHaloMats[i].opacity = sconceHaloOp;

    const castleWinOp = Math.min(0.95, 0.08 + dusk * 0.52 + night * 0.85);
    for (let i = 0; i < castleGlowMats.length; i++) {
      castleGlowMats[i].opacity = castleWinOp * (0.88 + 0.12 * Math.sin(elapsed * 2.4 + i));
    }

    // 河岸栏杆外柔化水雾层昼夜联动
    riverMistTmpCol.copy(riverMistDayCol);
    if (dusk > 0.01) riverMistTmpCol.lerp(riverMistDuskCol, dusk * 0.82);
    if (night > 0.01) riverMistTmpCol.lerp(riverMistNightCol, night * 0.88);
    const mistWeatherBoost = 0.88 + (env.fogDensity || 0) * 0.55 + rain * 0.24;
    for (let i = 0; i < riverMistMats.length; i++) {
      const rm = riverMistMats[i];
      rm.mat.uniforms.uTime.value = elapsed * (rm.speed / 0.18);
      rm.mat.uniforms.uColor.value.copy(riverMistTmpCol);
      rm.mat.uniforms.uOpacity.value = Math.min(0.52, rm.baseOp * mistWeatherBoost * (1.0 - night * 0.25));
    }

    // 凯旋门后方星辰祭夜市远景灯海（仅黄昏/入夜柔和点亮，白天 0 透明度防过曝！）
    const vistaNightOp = dusk * 0.42 + night * 0.72;
    for (let i = 0; i < vistaLanternMats.length; i++) {
      const vl = vistaLanternMats[i];
      vl.sp.position.y = vl.baseY + Math.sin(elapsed * 1.4 + vl.phase) * 0.14;
      vl.mat.opacity = vistaNightOp * (0.82 + 0.18 * Math.sin(elapsed * 3.1 + vl.phase));
    }

    // 左右翼廊细金链暖金棱晶垂饰随风轻摆（严格控曝 <= 1.38 防暮夜烧白！）
    garlandBulbMat.emissiveIntensity = Math.min(1.38, 0.42 + dusk * 0.58 + night * 0.92);
    garlandHaloMat.opacity = Math.min(0.48, 0.10 + dusk * 0.22 + night * 0.34);
    for (let i = 0; i < garlandStrings.length; i++) {
      const gs = garlandStrings[i];
      gs.group.rotation.x = Math.sin(elapsed * (1.3 + wind * 1.8) + gs.phase) * (0.018 + wind * 0.032);
    }

    // 商廊 8 面王都金蓝锦旗迎风柔和起伏（严格前向正角，绝不向后穿入拱心石）
    for (let i = 0; i < hangingBanners.length; i++) {
      const hb = hangingBanners[i];
      if (hb.banner && typeof hb.banner.sway === 'function') {
        hb.banner.sway(elapsed + hb.phase, 0.42 + wind * 1.20);
      } else {
        hb.pivot.rotation.x = 0.06 + Math.abs(Math.sin(elapsed * (2.1 + wind * 3.4) + hb.phase)) * (0.04 + wind * 0.10);
        hb.pivot.rotation.z = Math.cos(elapsed * (1.5 + wind * 2.2) + hb.phase) * (0.02 + wind * 0.04);
      }
    }

    // 清晨斜射丁达尔体积光束昼夜换色（凯旋门拱洞清晨暖金斜光束稳定在 0.08–0.13 轻薄通透区间！）
    const shaftCol = dusk > 0.45 ? 0xffb67a : night > 0.5 ? 0x818cf8 : 0xffe5b0;
    const sideShaftOp = Math.max(0.05, (0.10 + sun * 0.05 + dusk * 0.09 + night * 0.04 + flash * 0.14) * (1 - rain * 0.45));
    for (let i = 0; i < marketShafts.length; i++) {
      const item = marketShafts[i];
      const base = item.baseOp || 0.10;
      const archOp = isDaytime
        ? THREE.MathUtils.clamp((base + sun * 0.015) * (1 - rain * 0.45), 0.08, 0.13)
        : Math.min(0.13, (base * 0.78 + dusk * 0.04 + night * 0.02 + flash * 0.08) * (1 - rain * 0.45));
      item.shaft.setState(shaftCol, item.isCenter ? archOp : sideShaftOp, elapsed);
    }

    // 黄铜天平与聚焦棱镜常驻轻晃
    scaleBeam.rotation.z = Math.sin(elapsed * 1.8) * 0.08;
    focusLens.rotation.y = elapsed * 0.85;

    // 4. 【创意亮点①演出】魔晶原矿纯度鉴宝台：悬浮自转 + 魔导法阵 + 8道七彩折射棱光射线
    if (animState.crystalTimer > 0) {
      animState.crystalTimer = Math.max(0, animState.crystalTimer - dt);
      const tNorm = animState.crystalTimer / 4.8; // 1 -> 0
      const envCurve = Math.sin(Math.min(1, (1 - tNorm) * 6.0) * Math.PI * 0.5) * Math.min(1, tNorm * 3.2);

      // 凌空浮起 + 加速自转 + 精密黄铜魔导校准双环高速星轨旋舞
      mainCrystal.group.position.y = crystalBaseY + envCurve * 1.02 + Math.sin(elapsed * 5.2) * 0.07 * envCurve;
      mainCrystal.group.rotation.y += dt * (1.2 + envCurve * 4.2);
      mainCrystal.mat.emissiveIntensity = 0.65 + envCurve * 2.15;
      gimbalGroup.position.y = mainCrystal.group.position.y + 0.56;
      gimbalOuter.rotation.y += dt * (1.5 + envCurve * 5.2);
      gimbalOuter.rotation.z += dt * (0.8 + envCurve * 2.6);
      gimbalInner.rotation.x -= dt * (1.8 + envCurve * 6.0);

      // 双层魔导法阵圆环展开反旋
      runeRingOuterMat.opacity = envCurve * 0.78;
      runeRingOuter.rotation.z = elapsed * 1.8;
      runeRingOuter.scale.setScalar(0.6 + envCurve * 0.65);

      runeRingInnerMat.opacity = envCurve * 0.82;
      runeRingInner.rotation.z = -elapsed * 2.9;
      runeRingInner.scale.setScalar(0.65 + envCurve * 0.55);

      // 七彩折射棱光射线扇形旋转绽放
      prismRaysGroup.position.y = mainCrystal.group.position.y + 0.52;
      prismRaysGroup.rotation.y = elapsed * 1.45;
      for (let i = 0; i < prismRayUniforms.length; i++) {
        prismRayUniforms[i].uIntensity.value = envCurve * (0.85 + 0.25 * Math.sin(elapsed * 8.0 + i));
        prismRayUniforms[i].uTime.value = elapsed;
      }

      crystalLight.color.setHex(animState.crystalColor);
      crystalLight.intensity = 1.4 + envCurve * 4.8;
    } else {
      mainCrystal.group.position.y += (crystalBaseY - mainCrystal.group.position.y) * Math.min(1, dt * 6);
      mainCrystal.group.rotation.y += dt * 0.35;
      mainCrystal.mat.emissiveIntensity = 0.55 + eveningLevel * 0.35 + Math.sin(elapsed * 2.4) * 0.1;
      gimbalGroup.position.y = mainCrystal.group.position.y + 0.56;
      gimbalOuter.rotation.y += dt * 0.45;
      gimbalInner.rotation.x -= dt * 0.62;
      runeRingOuterMat.opacity = 0;
      runeRingInnerMat.opacity = 0;
      for (let i = 0; i < prismRayUniforms.length; i++) prismRayUniforms[i].uIntensity.value = 0;
      crystalLight.intensity = 1.15 + eveningLevel * 0.9;
    }

    // 5. 【创意亮点②演出】炼金药剂霓虹调和架：红蓝双瓶倾倒流光 + 28颗紫金星云气泡螺旋升腾 + 整架霓虹呼吸
    if (animState.alchemyTimer > 0) {
      animState.alchemyTimer = Math.max(0, animState.alchemyTimer - dt);
      const age = 5.2 - animState.alchemyTimer;
      const pourFactor = age < 1.8 ? Math.sin((age / 1.8) * Math.PI) : 0;
      const glowFactor = Math.min(1, age * 2.0) * Math.min(1, animState.alchemyTimer * 1.4);

      // 红蓝双烧瓶凌空抬升并向铜锅倾倒 48°
      redFlask.group.position.set(-0.76 + pourFactor * 0.3, 1.54 + pourFactor * 0.68, 0.26);
      redFlask.group.rotation.z = -pourFactor * 0.88;
      blueFlask.group.position.set(0.76 - pourFactor * 0.3, 1.54 + pourFactor * 0.68, 0.26);
      blueFlask.group.rotation.z = pourFactor * 0.88;

      redStreamMat.opacity = pourFactor * 0.85;
      blueStreamMat.opacity = pourFactor * 0.85;
      brewMat.emissiveIntensity = 1.2 + glowFactor * 2.2 + Math.sin(elapsed * 12) * 0.3;

      // 28 颗璀璨紫金星云气泡螺旋上升膨胀
      for (let i = 0; i < nebulaBubbles.length; i++) {
        const nb = nebulaBubbles[i];
        const localT = age - 0.35 - nb.delay;
        if (localT > 0 && localT < 3.4) {
          const prog = localT / 3.4;
          const swirlA = nb.angle + localT * 2.8;
          const spreadR = nb.radius * (0.4 + prog * 2.4);
          nb.mesh.visible = true;
          nb.mesh.position.set(
            Math.cos(swirlA) * spreadR,
            1.64 + prog * 2.75 * nb.speed,
            0.24 + Math.sin(swirlA) * spreadR * 0.55
          );
          const sc = nb.baseScale * (0.4 + Math.sin(prog * Math.PI) * 1.35);
          nb.mesh.scale.setScalar(sc);
          nb.mat.opacity = Math.sin(prog * Math.PI) * 0.92;
        } else {
          nb.mesh.visible = false;
        }
      }

      // 背后 24 支彩色药瓶同步波浪式霓虹呼吸脉动
      for (let i = 0; i < shelfPotionMats.length; i++) {
        const sp = shelfPotionMats[i];
        sp.mat.emissiveIntensity = 0.85 + glowFactor * (1.2 + 0.9 * Math.sin(elapsed * 8.5 + sp.phase));
      }
      alchemyLight.intensity = 1.5 + glowFactor * 4.4;
    } else {
      redFlask.group.position.set(-0.76, 1.54 + Math.sin(elapsed * 2.0) * 0.03, 0.26);
      redFlask.group.rotation.z = 0;
      blueFlask.group.position.set(0.76, 1.54 + Math.cos(elapsed * 2.0) * 0.03, 0.26);
      blueFlask.group.rotation.z = 0;
      redStreamMat.opacity = 0;
      blueStreamMat.opacity = 0;
      brewMat.emissiveIntensity = 0.85 + eveningLevel * 0.55 + Math.sin(elapsed * 3.0) * 0.15;
      for (let i = 0; i < nebulaBubbles.length; i++) nebulaBubbles[i].mesh.visible = false;
      for (let i = 0; i < shelfPotionMats.length; i++) {
        const sp = shelfPotionMats[i];
        sp.mat.emissiveIntensity = 0.52 + eveningLevel * 0.65 + 0.18 * Math.sin(elapsed * 2.6 + sp.phase);
      }
      alchemyLight.intensity = 1.2 + eveningLevel * 1.1;
    }

    // 6. 商会告示栏徽印耀光与小铜铃摆动
    if (animState.noticeTimer > 0) {
      animState.noticeTimer = Math.max(0, animState.noticeTimer - dt);
      const nt = animState.noticeTimer / 3.2;
      guildSealMat.emissiveIntensity = 0.65 + Math.sin(nt * Math.PI) * 2.6;
      guildSeal.rotation.y += dt * 4.2;
      sealHaloMat.opacity = 0.25 + Math.sin(nt * Math.PI) * 0.7;
      boardFaceMat.emissiveIntensity = 0.16 + Math.sin(nt * Math.PI) * 0.42;
      noticeBell.rotation.z = Math.sin(elapsed * 16) * 0.35 * nt;
    } else {
      guildSealMat.emissiveIntensity = 0.45 + eveningLevel * 0.45;
      guildSeal.rotation.y += dt * 0.7;
      sealHaloMat.opacity = 0.18 + eveningLevel * 0.24;
      boardFaceMat.emissiveIntensity = 0.12 + eveningLevel * 0.16;
      noticeBell.rotation.z = Math.sin(elapsed * 2.2) * 0.04 * wind;
    }

    // 7. 星辉喷泉实时动画（3A 三层水面引擎更新 + 周期落水涟漪 + 多面水晶礼器缓旋 + 双层柔边水帘 + 抛币暖金冲击波）
    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.25) : 0;
    for (let w = 0; w < fountainWaters.length; w++) {
      fountainWaters[w].update(elapsed, env);
    }
    fountainVeilMat.uniforms.uTime.value = elapsed;
    fountainVeilMat.uniforms.uEvening.value = eveningLevel;

    // 周期落水波纹：水帘/细水丝持续落入主池与双上碗（抛币暖金波纹峰值期间暂缓主池落水波，防止顶掉 6 槽涟漪环）
    const wishPeakActive = animState.wishTimer >= 0.78 && animState.wishTimer < 2.6;
    if (!wishPeakActive) {
      animState.poolSplashAccum += safeDt;
      if (animState.poolSplashAccum >= 0.68) {
        animState.poolSplashAccum %= 0.68;
        const jetIdx = animState.poolSplashIdx % 8;
        animState.poolSplashIdx++;
        const splashAng = ((jetIdx * 3) % 8) * (Math.PI * 0.25) + (animState.poolSplashIdx % 3) * 0.09;
        const splashR = 0.98 + (animState.poolSplashIdx % 2) * 0.08;
        poolWater.triggerWave(
          FOUNTAIN_WORLD_X + Math.cos(splashAng) * splashR,
          FOUNTAIN_WORLD_Z + Math.sin(splashAng) * splashR,
          { strength: 0.42, amp: 0.42, color: 0xdcf0ff, speed: 1.35 }
        );
      }
    }
    animState.lowerBowlSplashAccum += safeDt;
    if (animState.lowerBowlSplashAccum >= 0.78) {
      animState.lowerBowlSplashAccum %= 0.78;
      const lowerAng = animState.lowerBowlSplashIdx * 2.39996;
      animState.lowerBowlSplashIdx++;
      lowerBowlWater.triggerWave(
        FOUNTAIN_WORLD_X + Math.cos(lowerAng) * 0.56,
        FOUNTAIN_WORLD_Z + Math.sin(lowerAng) * 0.56,
        { strength: 0.36, amp: 0.36, color: 0xdcf0ff, speed: 1.25 }
      );
    }
    animState.upperBowlSplashAccum += safeDt;
    if (animState.upperBowlSplashAccum >= 0.92) {
      animState.upperBowlSplashAccum %= 0.92;
      const upperAng = animState.upperBowlSplashIdx * 2.39996;
      animState.upperBowlSplashIdx++;
      upperBowlWater.triggerWave(
        FOUNTAIN_WORLD_X + Math.cos(upperAng) * 0.30,
        FOUNTAIN_WORLD_Z + Math.sin(upperAng) * 0.30,
        { strength: 0.32, amp: 0.32, color: 0xdcf0ff, speed: 1.15 }
      );
    }

    const wishExtraSpin = animState.wishTimer < 3.6 ? 2.6 : 0;
    fountainRelicGroup.rotation.y += dt * (0.45 + wishExtraSpin);
    fountainCrystalMat.emissiveIntensity = 0.36 + eveningLevel * 0.35 + (animState.wishTimer < 3.6 ? 0.85 : 0);
    relicGlowMat.opacity = 0.22 + eveningLevel * 0.24 + (animState.wishTimer < 3.6 ? 0.32 : 0);
    waterJetMat.opacity = 0.30 + 0.10 * Math.sin(elapsed * 5.2) + eveningLevel * 0.10;

    for (let s = 0; s < fountainSprayParticles.length; s++) {
      const sp = fountainSprayParticles[s];
      const cyc = (elapsed * sp.speed + sp.phase) % 1.0;
      const rShift = sp.baseR + cyc * 0.14;
      const yShift = sp.baseY + Math.sin(cyc * Math.PI) * sp.peak;
      sp.mesh.position.set(Math.cos(sp.angle) * rShift, yShift, Math.sin(sp.angle) * rShift);
      const sc = Math.max(0.15, Math.sin(cyc * Math.PI));
      sp.mesh.scale.setScalar(sc);
    }

    if (animState.wishTimer < 4.0) {
      animState.wishTimer += dt;
      const t = animState.wishTimer;
      // 0 ~ 0.78s：金币沿抛物线翻转落入喷泉前池开阔水面 (local z = 0.56)
      if (t < 0.78) {
        const p = t / 0.78;
        wishCoin.visible = true;
        wishCoin.position.set(0, 1.35 + Math.sin(p * Math.PI) * 1.85 - p * 0.68, THREE.MathUtils.lerp(1.95, 0.56, p));
        wishCoin.rotation.x = t * 18.0;
        wishCoin.rotation.z = t * 9.0;
        poolWater.uniforms.uRippleColor.value.copy(fountainRippleBaseCol);
        lowerBowlWater.uniforms.uRippleColor.value.copy(fountainRippleBaseCol);
        wishStarRingMat.opacity = 0;
        wishStarRing2Mat.opacity = 0;
        splashDropMat.opacity = 0;
        for (let d = 0; d < splashDrops.length; d++) splashDrops[d].mesh.visible = false;
      } else {
        // 0.78s 后落水激起 3A 水面暖金冲击波（triggerWave + uRippleColor 暖金染色）+ 双重升腾好运星环 + 12 颗星辉水花跃起
        wishCoin.visible = false;
        const splashAge = t - 0.78;
        if (!animState.wishWaveFired) {
          animState.wishWaveFired = true;
          poolWater.triggerWave(FOUNTAIN_WORLD_X, FOUNTAIN_WORLD_Z + 0.56, {
            strength: 1.55,
            amp: 1.0,
            color: 0xffd98a,
            speed: 1.8,
          });
        }
        if (!animState.wishEchoFired && splashAge >= 0.24) {
          animState.wishEchoFired = true;
          poolWater.triggerWave(FOUNTAIN_WORLD_X, FOUNTAIN_WORLD_Z, {
            strength: 1.25,
            amp: 0.85,
            color: 0xffd98a,
            speed: 1.8,
          });
          lowerBowlWater.triggerWave(FOUNTAIN_WORLD_X, FOUNTAIN_WORLD_Z + 0.48, {
            strength: 0.95,
            amp: 0.72,
            color: 0xffd98a,
            speed: 1.8,
          });
        }

        const goldMix = splashAge < 2.2 ? 1.0 : Math.max(0, 1.0 - (splashAge - 2.2) / 1.02);
        poolWater.uniforms.uRippleColor.value.copy(fountainRippleBaseCol).lerp(fountainRippleWishCol, goldMix);
        lowerBowlWater.uniforms.uRippleColor.value.copy(fountainRippleBaseCol).lerp(fountainRippleWishCol, goldMix * 0.85);
        fountainWaterLanterns[0].color = 0xffd98a;
        fountainWaterLanterns[0].intensity = 0.46 + Math.sin(Math.min(1, splashAge / 2.6) * Math.PI) * 0.36;
        poolWater.setLanterns(fountainWaterLanterns);

        const ringProg = Math.min(1, splashAge / 2.2);
        wishStarRing.position.y = 0.72 + ringProg * 2.45;
        wishStarRing.scale.setScalar(0.75 + ringProg * 1.85);
        wishStarRing.rotation.z = elapsed * 2.4;
        wishStarRingMat.opacity = Math.sin(ringProg * Math.PI) * 0.88;

        const ring2Prog = Math.max(0, Math.min(1, (splashAge - 0.22) / 2.1));
        wishStarRing2.position.y = 0.74 + ring2Prog * 2.15;
        wishStarRing2.scale.setScalar(0.65 + ring2Prog * 2.1);
        wishStarRing2.rotation.z = -elapsed * 2.0;
        wishStarRing2Mat.opacity = Math.sin(ring2Prog * Math.PI) * 0.72;

        const dropProg = Math.min(1, splashAge / 1.15);
        const dropVisible = splashAge < 1.15;
        splashDropMat.opacity = dropVisible ? Math.sin(dropProg * Math.PI) * 0.95 : 0;
        for (let d = 0; d < splashDrops.length; d++) {
          const sd = splashDrops[d];
          sd.mesh.visible = dropVisible;
          if (dropVisible) {
            const rad = dropProg * sd.speedR;
            sd.mesh.position.set(
              Math.cos(sd.angle) * rad,
              0.72 + Math.sin(dropProg * Math.PI) * sd.peakY,
              0.56 + Math.sin(sd.angle) * rad
            );
            sd.mesh.rotation.y = elapsed * 6 + d;
          }
        }
      }
      fountainLight.color.setHex(t >= 0.78 && t < 2.8 ? 0xfde047 : 0x67e8f9);
      fountainLight.intensity = 1.6 + Math.max(0, 1 - t / 3.6) * 3.2;
    } else {
      wishCoin.visible = false;
      wishStarRingMat.opacity = 0;
      wishStarRing2Mat.opacity = 0;
      splashDropMat.opacity = 0;
      for (let d = 0; d < splashDrops.length; d++) splashDrops[d].mesh.visible = false;
      poolWater.uniforms.uRippleColor.value.copy(fountainRippleBaseCol);
      lowerBowlWater.uniforms.uRippleColor.value.copy(fountainRippleBaseCol);
      upperBowlWater.uniforms.uRippleColor.value.copy(fountainRippleBaseCol);
      fountainWaterLanterns[0].color = 0x7dd3fc;
      fountainWaterLanterns[0].intensity = 0.10 + dusk * 0.24 + night * 0.42;
      poolWater.setLanterns(fountainWaterLanterns);
      fountainLight.color.setHex(0x67e8f9);
      fountainLight.intensity = 1.2 + eveningLevel * 1.15;
    }

    // 8. 精灵织锦挂毯轻颤与自定义 GLSL 星光波纹反馈
    tapWaveMat.uniforms.uTime.value = elapsed;
    if (animState.silkTimer > 0) {
      animState.silkTimer = Math.max(0, animState.silkTimer - dt);
      const st = animState.silkTimer / 3.4;
      const pulse = Math.sin(st * Math.PI);
      tapestryMat.emissiveIntensity = 0.24 + pulse * 1.15;
      tapWaveMat.uniforms.uPulse.value = pulse * 1.05;
      tapGlowMat.opacity = pulse * 0.62;
      tapestryPivot.rotation.x = 0.06 + Math.sin(elapsed * 9.5) * 0.14 * st;
    } else {
      tapestryMat.emissiveIntensity = 0.18 + eveningLevel * 0.22;
      tapWaveMat.uniforms.uPulse.value = 0.08 + eveningLevel * 0.12;
      tapGlowMat.opacity = 0.0;
      tapestryPivot.rotation.x = 0.03 + Math.sin(elapsed * (1.8 + wind * 2.6)) * (0.04 + wind * 0.08);
    }
  }

  function dispose() {
    for (let i = 0; i < medievalStalls.length; i++) {
      if (typeof medievalStalls[i]?.dispose === 'function') medievalStalls[i].dispose();
    }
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["market"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["market"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/market/far.js
 * 王都 · 中央魔导材料市场（market）— 远景全景与晨光大气增强层
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、共享 worldTex 零污染、每帧零 GC、全量 tracker 释放铁律：
 *   1. 可逆掩隐 scenes/market.js 中与手绘弧幕硬穿模的低模积木天际线塔群（skylineGroup，dispose 完整还原）；
 *   2. 挂载高清手绘全景弧幕 assets/world3d/backdrops/market_far.webp（抬高放宽同心弧幕 y=13.0, w=128, h=42，
 *      确保王都蓝金大穹顶、双钟塔与晨曦雪峰从商廊屋脊上方壮阔展露，且拱桥河景精准对齐凯旋门洞）；
 *   3. 2 层无缝高空晨光/日落流云带（GLSL Shader 同心弧幕，随风速与昼夜平滑漫游）；
 *   4. 2 层低对比王都穹顶与河谷晨岚层次弧幕（柔和衔接商街屋脊与远景宫殿，绝不遮挡主穹顶）；
 *   5. 远处皇宫、钟塔与石桥暖金窗火微闪星点（GLSL Points）+ 高空晨曦柔光微尘霞带。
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
 * 与全景弧幕共享同心弧心（ARC_CENTER_Z = zPos + radius）的弧面几何体，
 * 保证任意视角与相机横移下多层远景永不穿模或互相相交。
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
 * 绘制无缝水平循环的高空晨光/暮霭流云贴图（RepeatWrapping 零接缝）
 */
function createSeamlessCloudBandTex(THREE, tracker, { seed = 521, airy = false } = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusterCount = airy ? 9 : 12;
  for (let cl = 0; cl < clusterCount; cl++) {
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 62;
    const baseCy = h * (airy ? (0.34 + rng() * 0.34) : (0.38 + rng() * 0.30));
    const lobes = airy ? (4 + Math.floor(rng() * 4)) : (6 + Math.floor(rng() * 5));
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 140) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * (airy ? 34 : 46),
        rx: (airy ? 56 : 44) + rng() * (airy ? 94 : 78),
        ry: (airy ? 13 : 18) + rng() * (airy ? 19 : 28),
        alpha: (airy ? 0.13 : 0.17) + rng() * (airy ? 0.18 : 0.24),
        warm: 0.42 + rng() * 0.58,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 雪瓷微暖受光云顶
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.18);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 251, 244, ${(p.alpha * 1.08).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(224, 236, 255, ${(p.alpha * 0.56).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(224, 236, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 晨曦/暮光杏金云腹镶边
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.34);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.92));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.92);
      gRim.addColorStop(0.0, `rgba(255, 224, 174, ${(p.alpha * p.warm * 0.78).toFixed(3)})`);
      gRim.addColorStop(0.62, `rgba(244, 198, 178, ${(p.alpha * p.warm * 0.34).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(244, 198, 178, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下边缘柔化（左右保持无缝拼接）
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.22, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.78, 'rgba(255,255,255,1)');
  vMask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制低对比王都穹顶、尖塔与运河晨雾大气弧幕贴图
 */
function createCapitalMistArcTex(THREE, tracker, {
  seed = 701,
  baseYRatio = 0.68,
  ridgeColor = '#6682b5',
  mistColor = '#d4e6fb',
  rimColor = '#fff4df',
  mistOpacity = 0.78,
  withDomeSilhouettes = true,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 柔和起伏的远岸丘陵与城墙基础线
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    const wave =
      Math.sin(u * Math.PI * 2.5 + seed * 0.4) * 0.14 +
      Math.sin(u * Math.PI * 6.0 + seed * 1.1) * 0.08 +
      Math.cos(u * Math.PI * 11.0 + seed * 1.7) * 0.04;
    ridgeYs[x] = h * (baseYRatio - wave * 0.22);
  }

  // 1. 低对比城廓丘陵大气底影
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) ctx.lineTo(x, ridgeYs[x]);
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.28, 0, h);
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.55, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(212, 230, 251, 0.0)');
  ctx.globalAlpha = withDomeSilhouettes ? 0.42 : 0.26;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 低对比远方王都穹顶与纤细哥特尖塔暗示（紧贴丘陵，绝不压盖主手绘大穹顶）
  if (withDomeSilhouettes) {
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.34;
    const domes = [
      { u: 0.18, r: 22, h: 18 },
      { u: 0.36, r: 18, h: 16 },
      { u: 0.62, r: 24, h: 20 },
      { u: 0.87, r: 20, h: 18 },
    ];
    for (let i = 0; i < domes.length; i++) {
      const dm = domes[i];
      const cx = dm.u * w;
      const by = ridgeYs[Math.min(w - 1, Math.floor(cx))] + 8;
      ctx.beginPath();
      ctx.arc(cx, by - dm.h * 0.45, dm.r, Math.PI, 0);
      ctx.lineTo(cx + dm.r, by + 18);
      ctx.lineTo(cx - dm.r, by + 18);
      ctx.closePath();
      ctx.fill();
      // 穹顶纤细塔刹
      ctx.fillRect(cx - 1.5, by - dm.h * 0.45 - dm.r - 12, 3, 14);
    }

    const spires = [0.12, 0.25, 0.44, 0.54, 0.70, 0.92];
    for (let i = 0; i < spires.length; i++) {
      const sx = spires[i] * w;
      const by = ridgeYs[Math.min(w - 1, Math.floor(sx))] + 6;
      const sh = 18 + (i % 3) * 9;
      const sw = 5 + (i % 2) * 3;
      ctx.beginPath();
      ctx.moveTo(sx - sw, by + 14);
      ctx.lineTo(sx - sw * 0.6, by - sh * 0.45);
      ctx.lineTo(sx, by - sh);
      ctx.lineTo(sx + sw * 0.6, by - sh * 0.45);
      ctx.lineTo(sx + sw, by + 14);
      ctx.closePath();
      ctx.fill();
    }

    // 淡金晨曦脊线微光
    ctx.beginPath();
    for (let x = 0; x < w; x += 3) {
      if (x === 0) ctx.moveTo(x, ridgeYs[x]);
      else ctx.lineTo(x, ridgeYs[x]);
    }
    ctx.strokeStyle = rimColor;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  ctx.restore();

  // 3. 轻柔流动的晨岚雾带（横向椭圆柔云）
  const mistCount = withDomeSilhouettes ? 26 : 34;
  for (let i = 0; i < mistCount; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (withDomeSilhouettes ? (0.02 + rng() * 0.28) : (-0.12 + rng() * 0.42));
    const rx = 74 + rng() * 160;
    const ry = 16 + rng() * 32;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(212, 230, 251, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.18);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 四周柔化遮罩（零生硬矩形边）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.12, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.88, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.18, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.82, 'rgba(255,255,255,1)');
  maskY.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskY;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建王都皇宫、双钟塔、石桥与运河商廊暖金窗火微闪星点（GLSL Points）
 * 精确映射 market_far.webp 的建筑地标布局
 */
function createCapitalWindowStars(THREE, tracker, rng) {
  const clusters = [
    // 左岸河畔商廊与阶梯城屋窗火（u: 0.06..0.34）
    { cx: -36.5, cy: 10.5, cz: -34.2, sx: 8.5, sy: 4.0, sz: 1.8, count: 24, warmBias: 0.92 },
    { cx: -21.5, cy: 13.8, cz: -38.8, sx: 7.2, sy: 3.6, sz: 1.8, count: 20, warmBias: 0.88 },
    // 中央双钟塔与河桥灯柱（u: 0.42..0.58，可透过凯旋门与屋脊间隙遥望）
    { cx: -1.8, cy: 20.5, cz: -41.4, sx: 5.5, sy: 4.2, sz: 1.6, count: 22, warmBias: 0.86 },
    { cx: 2.2, cy: 9.8, cz: -41.2, sx: 11.5, sy: 1.6, sz: 1.4, count: 20, warmBias: 0.94 },
    // 右上方王都皇宫大穹顶与环廊高窗（u: 0.64..0.88，高耸于右翼拱廊屋脊之上）
    { cx: 22.5, cy: 21.8, cz: -38.4, sx: 7.5, sy: 4.5, sz: 1.8, count: 28, warmBias: 0.84 },
    { cx: 32.8, cy: 23.6, cz: -35.6, sx: 6.8, sy: 4.8, sz: 1.8, count: 30, warmBias: 0.82 },
    // 右岸河畔商铺与低矮尖顶群
    { cx: 36.2, cy: 11.2, cz: -34.4, sx: 8.0, sy: 3.6, sz: 1.6, count: 22, warmBias: 0.90 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const warmGold = new THREE.Color(0xffda85);
  const warmAmber = new THREE.Color(0xffb454);
  const ivoryGlow = new THREE.Color(0xfff4d4);
  const arcaneBlue = new THREE.Color(0x9be2ff);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(2.2, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick > cl.warmBias) tmpCol.copy(arcaneBlue);
      else if (pick < 0.36) tmpCol.copy(warmAmber);
      else if (pick < 0.74) tmpCol.copy(warmGold);
      else tmpCol.copy(ivoryGlow);

      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.5 + rng() * 9.5;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 1.0 + rng() * 2.3;
      idx++;
    }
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
      uIntensity: { value: 0.72 },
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
        float wA = sin(uTime * aSpeed + aPhase);
        float wB = sin(uTime * (aSpeed * 0.48) + aPhase * 1.63);
        vTwinkle = 0.64 + 0.25 * wA + 0.14 * wB;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(14.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist) * (0.9 + 0.16 * vTwinkle), 2.0, 26.0);
        gl_Position = projectionMatrix * mvPosition;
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
        float core = exp(-d * d * 28.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.42;
        float flare = (exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 6.5) +
                       exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 6.5)) * 0.26;
        float alpha = clamp((core + halo + flare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), core * 0.55);
        gl_FragColor = vec4(col * (0.95 + core * 0.42), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 构建高空晨光微尘霞带（GLSL Shader 同心弧幕，呼应左侧朝阳雪山与右侧王都穹顶天际线光晕）
 */
function createDawnHazeRibbon(THREE, tracker, arcCenterZ, zPos) {
  const geo = createConcentricArcGeo(THREE, tracker, 118, 22, arcCenterZ - zPos, 32, 2);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSunColor: { value: new THREE.Color(0xffdfa6) },
      uRimColor: { value: new THREE.Color(0x9ed8ff) },
      uStrength: { value: 0.34 },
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
      uniform vec3 uSunColor;
      uniform vec3 uRimColor;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float vertFade = smoothstep(0.0, 0.26, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        // 左侧朝阳晨光晕（克制柔光，避免中央拱门区过曝）
        vec2 sunPos = vec2(0.16, 0.56);
        vec2 dp = (vUv - sunPos) * vec2(2.9, 2.0);
        float sunGlow = exp(-dot(dp, dp) * 4.8);
        // 右侧穹顶大气折射柔和光带
        vec2 domePos = vec2(0.78, 0.62);
        vec2 dd = (vUv - domePos) * vec2(2.6, 2.1);
        float domeGlow = exp(-dot(dd, dd) * 5.6) * 0.36;
        // 中央拱门上方保护衰减（防止石桥与门洞天空死白烧穿）
        float centerProtect = 1.0 - 0.62 * exp(-pow((vUv.x - 0.50) * 6.5, 2.0));
        // 缓动横向晨曦尘雾微纹
        float shimmer = 0.84 + 0.16 * sin(vUv.x * 16.0 - uTime * 0.45 + vUv.y * 6.0);
        float horizonBand = exp(-pow((vUv.y - 0.42) * 3.8, 2.0)) * 0.28;

        vec3 col = uSunColor * (sunGlow * 0.82 + horizonBand * 0.52) + uRimColor * domeGlow;
        float alpha = sideFade * vertFade * centerProtect * shimmer * uStrength * clamp(sunGlow * 0.78 + domeGlow + horizonBand, 0.0, 0.85);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 18.8, zPos);
  return { mesh, material: mat };
}

/**
 * 构建高空清晨湛蓝→冰青大气滤色幕（柔和压稳拱门上方天空高光，找回湛蓝与暖金云霞层次）
 */
function createSkyAtmosphereVeil(THREE, tracker, arcCenterZ, zPos) {
  const geo = createConcentricArcGeo(THREE, tracker, 126, 22, arcCenterZ - zPos, 32, 2);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x2867b8) },
      uMidColor: { value: new THREE.Color(0x70b8e8) },
      uHorizonColor: { value: new THREE.Color(0xf6cf92) },
      uOpacity: { value: 0.24 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        // 下缘平滑淡出，不压盖桥面与河水；上段与中段强化湛蓝→冰青→淡金过渡
        float lowerFade = smoothstep(0.0, 0.34, vUv.y);
        float upperFade = smoothstep(1.0, 0.88, vUv.y);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.05, 0.48, vUv.y));
        col = mix(col, uTopColor, smoothstep(0.42, 0.95, vUv.y));
        float alpha = sideFade * lowerFade * upperFade * uOpacity;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 24.5, zPos);
  return { mesh, material: mat };
}

/**
 * 探测并可逆掩隐 scenes/market.js 中与手绘全景弧幕穿模的低模积木远景塔群（skylineGroup）
 * 精确特征：built.group 直接子 Group，内含多座 z <= -30 且高度 >= 18 的 BoxGeometry 塔体
 */
function maskLegacySkylineGroup(built) {
  const masked = [];
  if (!built || !built.group || !Array.isArray(built.group.children)) return masked;
  const children = built.group.children;
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (!child || !child.isGroup || !Array.isArray(child.children) || child.children.length < 10) {
      continue;
    }
    let farTallBoxCount = 0;
    let farConeCount = 0;
    for (let k = 0; k < child.children.length; k++) {
      const m = child.children[k];
      if (!m || !m.isMesh || !m.geometry || !m.position) continue;
      if (m.position.z <= -30) {
        if (m.geometry.type === 'BoxGeometry' && m.geometry.parameters && m.geometry.parameters.height >= 18) {
          farTallBoxCount++;
        } else if (m.geometry.type === 'ConeGeometry') {
          farConeCount++;
        }
      }
    }
    if (farTallBoxCount >= 3 && farConeCount >= 3) {
      masked.push({ obj: child, prevVisible: child.visible });
      child.visible = false;
    }
  }
  return masked;
}

/**
 * 王都中央魔导材料市场远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'market_far_layer';

  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆掩隐原 scenes/market.js 中 z <= -33 的 7 座低模积木远景塔（dispose 恢复）
   * ========================================================================== */
  const maskedSkyline = maskLegacySkylineGroup(built);

  /* ==========================================================================
   * 2. 抬高放宽挂载高清手绘全景弧幕（assets/world3d/backdrops/market_far.webp）
   *    基准核算（已通过 4 机位 3D 视锥投影验证）：
   *    - z = -44.0, curveRadius = 88 → 同心弧心 ARC_CENTER_Z = +44.0
   *    - width = 128, height = 42, y = 13.0 → 覆盖 y ∈ [-8.0, +34.0]
   *    - 王都蓝金大穹顶（v≈0.58..0.96）落于 y = 16.4..32.3，壮阔越过商廊屋脊投影（19.2m）
   *      且完整留在 far 镜头 33.2m 顶边之内；石拱桥与河景（y = 2.5..12.2）正对凯旋拱门洞！
   * ========================================================================== */
  const ARC_CENTER_Z = 44.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 13.0, -44.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/market_far.webp',
    fallbackType: 'market',
    width: 128,
    height: 42,
    curveRadius: ARC_CENTER_Z - (-44.0),
    fog: false,
    opacity: 0.99,
    tint: 0xd0ddef,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.24,
    parallax: 0.11,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  if (backdrop.material) {
    backdrop.material.roughness = 1.0;
    backdrop.material.metalness = 0.0;
  }
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  // 高空清晨湛蓝→冰青→暖金滤色幕（稳住拱门上方天空层次，杜绝死白烧穿）
  const skyVeil = createSkyAtmosphereVeil(THREE, tracker, ARC_CENTER_Z, -41.8);
  group.add(skyVeil.mesh);

  /* ==========================================================================
   * 3. 2 层晨光/日落高空无缝流云带（GLSL Shader 同心弧幕，零接缝风动漫游）
   * ========================================================================== */
  const cloudTexA = createSeamlessCloudBandTex(THREE, tracker, { seed: 521, airy: false });
  const cloudTexB = createSeamlessCloudBandTex(THREE, tracker, { seed: 887, airy: true });

  function buildCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity, parallaxFactor }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 34, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xf8fbff) },
        uGlowTint: { value: new THREE.Color(0xffddb3) },
        uGlowMix: { value: 0.48 },
        uOpacity: { value: baseOpacity },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uOffset;
        uniform float uRepeatX;
        uniform vec3 uTint;
        uniform vec3 uGlowTint;
        uniform float uGlowMix;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float vertFade = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.80, vUv.y);
          vec3 col = mix(texel.rgb * uTint, texel.rgb * uGlowTint, (1.0 - vUv.y) * uGlowMix);
          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, parallaxFactor, offset: rng() };
  }

  const cloudBands = [];
  if (cloudTexA) {
    cloudBands.push(buildCloudBand({
      zPos: -39.6,
      yPos: 28.0,
      width: 124,
      height: 13.8,
      tex: cloudTexA,
      repeatX: 1.55,
      speed: 0.0052,
      baseOpacity: 0.24,
      parallaxFactor: 0.22,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -37.2,
      yPos: 22.8,
      width: 118,
      height: 10.6,
      tex: cloudTexB,
      repeatX: 1.85,
      speed: 0.0082,
      baseOpacity: 0.17,
      parallaxFactor: 0.17,
    }));
  }

  /* ==========================================================================
   * 4. 2 层低对比王都穹顶与河谷雾岚层次弧幕（清透控曝，绝不泛白遮糊石桥）
   * ========================================================================== */
  const mistConfigs = [
    {
      zPos: -35.0,
      yPos: 12.2,
      width: 114,
      height: 15.0,
      baseOpacity: 0.11,
      parallaxFactor: 0.19,
      dayHex: 0xa8c8eb,
      duskHex: 0xc298b2,
      nightHex: 0x2c4274,
      texOpts: {
        seed: 701,
        baseYRatio: 0.66,
        ridgeColor: '#5a78ad',
        mistColor: '#bfd8f6',
        rimColor: '#fae8c8',
        mistOpacity: 0.56,
        withDomeSilhouettes: true,
      },
    },
    {
      zPos: -28.6,
      yPos: 5.2,
      width: 102,
      height: 9.6,
      baseOpacity: 0.08,
      parallaxFactor: 0.11,
      dayHex: 0xb8d4f2,
      duskHex: 0xc89d98,
      nightHex: 0x223664,
      texOpts: {
        seed: 947,
        baseYRatio: 0.64,
        ridgeColor: '#6b88b8',
        mistColor: '#cde2fa',
        rimColor: '#f7ebd4',
        mistOpacity: 0.58,
        withDomeSilhouettes: false,
      },
    },
  ];

  const mistArcs = [];
  for (let i = 0; i < mistConfigs.length; i++) {
    const mc = mistConfigs[i];
    const tex = createCapitalMistArcTex(THREE, tracker, mc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, mc.width, mc.height, ARC_CENTER_Z - mc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(mc.dayHex),
      transparent: true,
      opacity: mc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, mc.yPos, mc.zPos);
    group.add(mesh);
    mistArcs.push({
      mesh,
      mat,
      baseY: mc.yPos,
      baseOpacity: mc.baseOpacity,
      parallaxFactor: mc.parallaxFactor,
      dayCol: new THREE.Color(mc.dayHex),
      duskCol: new THREE.Color(mc.duskHex),
      nightCol: new THREE.Color(mc.nightHex),
      phase: i * 2.1,
    });
  }

  /* ==========================================================================
   * 5. 远处钟塔、王都皇宫与石桥暖金窗火微闪星点（GLSL Points）+ 高空晨光微尘霞带
   * ========================================================================== */
  const windowStars = createCapitalWindowStars(THREE, tracker, rng);
  group.add(windowStars.points);

  const dawnRibbon = createDawnHazeRibbon(THREE, tracker, ARC_CENTER_Z, -32.4);
  group.add(dawnRibbon.mesh);

  /* ==========================================================================
   * 6. 零 GC 实时动态更新循环 update(dt, elapsed, env)
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -16.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 16.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（热循环严格零 GC；精准压低高光增益彻底消除死白烧穿）
  const cDayBackdrop = new THREE.Color(0xc8d8eb);
  const cDuskBackdrop = new THREE.Color(0xe6c8ab);
  const cNightBackdrop = new THREE.Color(0x415e96);
  const cFogDay = new THREE.Color(0xc4d8f0);
  const cFogDusk = new THREE.Color(0xc48f8a);
  const cFogNight = new THREE.Color(0x1f3258);
  const cFlash = new THREE.Color(0xd8ecfc);

  const cCloudDay = new THREE.Color(0xdde8f6);
  const cCloudDusk = new THREE.Color(0xd6bfd9);
  const cCloudNight = new THREE.Color(0x45629a);
  const cCloudGlowDay = new THREE.Color(0xf6d5a4);
  const cCloudGlowDusk = new THREE.Color(0xf5a664);
  const cCloudGlowNight = new THREE.Color(0x6e98dc);

  const cRibbonSunDay = new THREE.Color(0xf5cc88);
  const cRibbonSunDusk = new THREE.Color(0xf29656);
  const cRibbonSunNight = new THREE.Color(0x4a6eb8);
  const cRibbonRimDay = new THREE.Color(0x88c8f4);
  const cRibbonRimDusk = new THREE.Color(0xe6a0c2);
  const cRibbonRimNight = new THREE.Color(0x6498e4);

  const cSkyTopDay = new THREE.Color(0x2867b8);
  const cSkyTopDusk = new THREE.Color(0x3a4f8c);
  const cSkyTopNight = new THREE.Color(0x132145);
  const cSkyMidDay = new THREE.Color(0x70b8e8);
  const cSkyMidDusk = new THREE.Color(0xc88da2);
  const cSkyMidNight = new THREE.Color(0x213a6e);
  const cSkyHorDay = new THREE.Color(0xf6cf92);
  const cSkyHorDusk = new THREE.Color(0xf2a266);
  const cSkyHorNight = new THREE.Color(0x2d487a);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength !== undefined ? e.windStrength : 0.32);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-dt * 5.0));
    }

    // 1. 全景弧幕视差与控曝昼夜色彩联动（漫反射+自发光精准稳控，杜绝 RGB 255 烧穿）
    backdropPivot.position.x = smoothCamX * 0.26;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.72);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.86);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.85);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.90);

      const hazeMix = Math.min(0.32, fog * 0.26 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.38);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 白天极低自发光增益（约 0.22..0.30），保证天空湛蓝、石桥与水面高光颗粒清晰细腻
      const dayLit = 0.22 + sun * 0.07;
      let emit = THREE.MathUtils.lerp(dayLit, 0.34, dusk);
      emit = THREE.MathUtils.lerp(emit, 0.28, night);
      emit *= (1.0 - fog * 0.14);
      backdrop.material.emissiveIntensity = emit + lightning * 0.36;
    }

    // 1b. 高空湛蓝→冰青→暖金大气滤色幕联动
    const uVeil = skyVeil.material.uniforms;
    tmpColA.copy(cSkyTopDay);
    if (dusk > 0.01) tmpColA.lerp(cSkyTopDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cSkyTopNight, night * 0.88);
    uVeil.uTopColor.value.copy(tmpColA);

    tmpColA.copy(cSkyMidDay);
    if (dusk > 0.01) tmpColA.lerp(cSkyMidDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cSkyMidNight, night * 0.88);
    uVeil.uMidColor.value.copy(tmpColA);

    tmpColA.copy(cSkyHorDay);
    if (dusk > 0.01) tmpColA.lerp(cSkyHorDusk, dusk * 0.82);
    if (night > 0.01) tmpColA.lerp(cSkyHorNight, night * 0.88);
    uVeil.uHorizonColor.value.copy(tmpColA);
    uVeil.uOpacity.value = THREE.MathUtils.clamp((0.25 - night * 0.10 - fog * 0.08), 0.10, 0.30);
    skyVeil.mesh.position.x = smoothCamX * 0.24;

    // 2. 2 层高空晨光/日落无缝流云带
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.86);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.45);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.86);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.82);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.7 + wind * 1.4)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.38 + dusk * 0.46 + sun * 0.12 * (1 - night);
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.46,
        cb.baseOpacity * (0.84 + fog * 0.28 + rain * 0.18) * (1 - night * 0.28) + lightning * 0.14
      );
      cb.mesh.position.x = smoothCamX * cb.parallaxFactor;
    }

    // 3. 2 层王都穹顶与河谷雾岚层次弧幕（白天轻薄通透）
    for (let i = 0; i < mistArcs.length; i++) {
      const ma = mistArcs[i];
      tmpColA.copy(ma.dayCol);
      if (dusk > 0.01) tmpColA.lerp(ma.duskCol, dusk * 0.86);
      if (night > 0.01) tmpColA.lerp(ma.nightCol, night * 0.90);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.28);
      ma.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.35 + ma.phase);
      ma.mat.opacity = Math.min(0.32, ma.baseOpacity * (0.75 + fog * 0.85 + rain * 0.22) * breathe);
      ma.mesh.position.x = smoothCamX * ma.parallaxFactor + Math.sin(elapsed * 0.15 + ma.phase) * 0.42;
      ma.mesh.position.y = ma.baseY + Math.cos(elapsed * 0.22 + ma.phase) * 0.07;
    }

    // 4. 远处皇宫、钟塔与石桥暖金窗火微闪星点（白天极克制，黄昏入夜璀璨点亮）
    windowStars.material.uniforms.uTime.value = elapsed;
    const starGlow = (0.04 + dusk * 0.72 + night * 1.12) * (1.0 - fog * 0.38);
    windowStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(starGlow, 0.03, 1.32);
    windowStars.points.position.x = smoothCamX * 0.22;

    // 5. 高空晨光微尘霞带（控曝克制，仅左侧远山与高空边缘柔和润色）
    const uRib = dawnRibbon.material.uniforms;
    uRib.uTime.value = elapsed;
    tmpColA.copy(cRibbonSunDay);
    if (dusk > 0.01) tmpColA.lerp(cRibbonSunDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cRibbonSunNight, night * 0.88);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);
    uRib.uSunColor.value.copy(tmpColA);

    tmpColB.copy(cRibbonRimDay);
    if (dusk > 0.01) tmpColB.lerp(cRibbonRimDusk, dusk * 0.80);
    if (night > 0.01) tmpColB.lerp(cRibbonRimNight, night * 0.85);
    uRib.uRimColor.value.copy(tmpColB);

    uRib.uStrength.value = THREE.MathUtils.clamp(
      (0.12 + sun * 0.06 + dusk * 0.14 - night * 0.06) * (1.0 - rain * 0.40) + lightning * 0.18,
      0.05,
      0.34
    );
    dawnRibbon.mesh.position.x = smoothCamX * 0.18;
  }

  function dispose() {
    for (let i = 0; i < maskedSkyline.length; i++) {
      try {
        maskedSkyline[i].obj.visible = maskedSkyline[i].prevVisible;
      } catch (_) {}
    }
    maskedSkyline.length = 0;
    if (group.parent) group.parent.remove(group);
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
 * js/world3d/layers/market/near.js
 * 王都 · 中央魔导材料市场（market）— 电影级前景框景、锻铁S卷草护栏、湿石倒影、主角双靴接地阴影与微尘层
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、共享 worldTex 零污染、每帧零 GC、全量 tracker 释放铁律：
 *   1. 外移精瘦化前景布篷拱架（x = ±8.35, z = 5.95）+ 多级线脚雕饰大理石墩，彻底消除与前景栏杆挤压碰撞，
 *      彻底清除右侧悬空深棕木梁与绿红垂丝恶性穿模，左上花藤严格贴合外柱零穿棚檐；
 *   2. 南侧道牙外缘分段 S 形锻铁卷草护栏 + 立体雪瓷石柱头立墩（InstancedMesh 合批，零穿插）；
 *   3. 清理与 scenes/market.js 拱券本体打架重影的叠层拱框（根治浮空棱锥与细金丝环），精简商廊垂旗显露凹槽柱；
 *   4. 4 处有机湿石水洼倒影 + 全员接触阴影贴花 + 主角希尔维亚与诺艾儿双靴柔和贴地强接触阴影；
 *   5. 5 组柔和克制的晨光丁达尔微尘粒子。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 绘制王都前景市集单色皇家丝绒提花锦缎贴图（彻底消灭现代糖果条纹！改用深绒底色 + 暗纹菱格提花 + 鎏金滚边）
 */
function createCanopyCanvasTex(THREE, tracker, {
  primaryHex = '#1658eb',
  ivoryHex = '#f7f2e6',
  accentHex = '#e6c166',
  borderHex = '#102c6b',
} = {}) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 皇家丝绒单色底面（带柔和垂坠明暗渐变，0 条纹！）
  const grad = ctx.createLinearGradient(0, 0, 0, 224);
  grad.addColorStop(0.0, primaryHex);
  grad.addColorStop(0.65, primaryHex);
  grad.addColorStop(1.0, borderHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // 精致暗纹菱格提花（Damask Trellis）与中心四芒星徽纹
  ctx.strokeStyle = 'rgba(230,193,102,0.16)';
  ctx.lineWidth = 1.5;
  const step = 32;
  for (let y = 0; y < 224; y += step) {
    for (let x = 0; x < 256; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + step * 0.5, y + 3);
      ctx.lineTo(x + step - 3, y + step * 0.5);
      ctx.lineTo(x + step * 0.5, y + step - 3);
      ctx.lineTo(x + 3, y + step * 0.5);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(247,242,230,0.10)';
      ctx.fillRect(x + step * 0.5 - 2, y + step * 0.5 - 2, 4, 4);
    }
  }

  // 细织锦缎经纬微纹
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 224; y += 4) ctx.fillRect(0, y, 256, 1.2);
  ctx.fillStyle = 'rgba(0,0,0,0.045)';
  for (let x = 0; x < 256; x += 5) ctx.fillRect(x, 0, 1, 224);

  // 底部皇家香槟金织带与深色收边
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 218, 256, 10);
  ctx.fillStyle = ivoryHex;
  ctx.fillRect(0, 228, 256, 3);
  ctx.fillStyle = borderHex;
  ctx.fillRect(0, 231, 256, 25);
  ctx.fillStyle = '#fef3c7';
  for (let x = 16; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 237);
    ctx.lineTo(x + 5, 243);
    ctx.lineTo(x, 249);
    ctx.lineTo(x - 5, 243);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1.5, 1.0);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制主角/NPC 双靴强接地柔和接触阴影贴图（广域冷蓝灰柔影 + 双靴底核心凝聚阴影）
 */
function createBootsContactShadowTex(THREE, tracker) {
  const w = 128;
  const h = 128;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);

  // 外圈广域柔散投影（椭圆冷灰暗影）
  ctx.save();
  ctx.translate(64, 64);
  ctx.scale(1.0, 0.56);
  const outer = ctx.createRadialGradient(0, 0, 8, 0, 0, 60);
  outer.addColorStop(0.0, 'rgba(14, 24, 46, 0.68)');
  outer.addColorStop(0.48, 'rgba(18, 30, 56, 0.38)');
  outer.addColorStop(0.82, 'rgba(24, 38, 68, 0.12)');
  outer.addColorStop(1.0, 'rgba(24, 38, 68, 0.0)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(0, 0, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 双靴底面紧贴接触核心深影（左右双靴椭圆焦点，彻底消除漂浮感！）
  [-17, 17].forEach((ox) => {
    ctx.save();
    ctx.translate(64 + ox, 66);
    ctx.scale(1.0, 0.62);
    const boot = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    boot.addColorStop(0.0, 'rgba(8, 15, 32, 0.86)');
    boot.addColorStop(0.55, 'rgba(12, 22, 44, 0.48)');
    boot.addColorStop(1.0, 'rgba(12, 22, 44, 0.0)');
    ctx.fillStyle = boot;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制东侧魔法少女 NPC 诺艾儿专属高对比双靴贴地接触阴影贴图（匹配亮白雪瓷石板上的稳固接地质感）
 */
function createNpcBootsContactShadowTex(THREE, tracker) {
  const w = 128;
  const h = 128;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);

  // 柔和晨光方向广域椭圆投影（呼应 dawn 太阳位置 [-18,20,14]，投影向右后方 +X/-Z 微偏！）
  ctx.save();
  ctx.translate(69, 60);
  ctx.scale(1.06, 0.56);
  const outer = ctx.createRadialGradient(0, 0, 8, 0, 0, 56);
  outer.addColorStop(0.0, 'rgba(10, 20, 42, 0.78)');
  outer.addColorStop(0.46, 'rgba(14, 26, 52, 0.46)');
  outer.addColorStop(0.80, 'rgba(20, 34, 64, 0.14)');
  outer.addColorStop(1.0, 'rgba(20, 34, 64, 0.0)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 左右双靴底核心紧贴暗影（精准匹配诺艾儿双靴站距并稳压脚底）
  [-21, 21].forEach((ox) => {
    ctx.save();
    ctx.translate(64 + ox, 66);
    ctx.scale(1.08, 0.60);
    const boot = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    boot.addColorStop(0.0, 'rgba(6, 12, 28, 0.94)');
    boot.addColorStop(0.55, 'rgba(10, 18, 38, 0.56)');
    boot.addColorStop(1.0, 'rgba(10, 18, 38, 0.0)');
    ctx.fillStyle = boot;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'market_near_layer';

  const walkBounds = (meta && meta.walkBounds) || { minX: -22, maxX: 22, minZ: -2.5, maxZ: 2.8 };
  const fgEdgeZ = walkBounds.maxZ + 0.58; // 3.38（紧贴南侧道牙外缘）

  function safeTex(getter) {
    if (typeof document === 'undefined') return null;
    try { return getter() || null; } catch (_) { return null; }
  }
  const bumpMarble = safeTex(() => worldTex && worldTex.bumps && (worldTex.bumps.marble || worldTex.bumps.plaster));
  const roughMarble = safeTex(() => worldTex && worldTex.roughness && (worldTex.roughness.marble || worldTex.roughness.plaster));
  const bumpIron = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const roughIron = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const glowDiscTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6ebf3,
    bumpMap: bumpMarble,
    bumpScale: 0.015,
    roughnessMap: roughMarble,
    roughness: 0.58,
    metalness: 0.04,
  }));

  const trimMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd2dce9,
    bumpMap: bumpMarble,
    bumpScale: 0.018,
    roughness: 0.62,
    metalness: 0.04,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2536,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.86,
  }));

  const brassGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c166,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const fgSconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8df,
    emissive: new THREE.Color(0xffce70),
    emissiveIntensity: 1.35,
    roughness: 0.14,
  }));

  const canopyRoyalTex = createCanopyCanvasTex(THREE, tracker, {
    primaryHex: '#1658eb',
    ivoryHex: '#f6f2e8',
    accentHex: '#e6c166',
    borderHex: '#102b68',
  });
  const canopyWineTex = createCanopyCanvasTex(THREE, tracker, {
    primaryHex: '#841b39',
    ivoryHex: '#f7efe0',
    accentHex: '#e8c468',
    borderHex: '#4a1023',
  });

  const canopyRoyalMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: canopyRoyalTex,
    color: 0xffffff,
    roughness: 0.74,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const canopyWineMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: canopyWineTex,
    color: 0xffffff,
    roughness: 0.74,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  // 动画池
  const foliageAnimators = [];
  const bannerAnimators = [];
  const valanceSwayers = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const sconceHaloMats = [];

  /** 多级古典线脚雕饰大理石墩（彻底替代纯白直角方块石墩！） */
  function buildCarvedMarblePedestal(scale = 1.0) {
    const pg = new THREE.Group();
    const s = scale;
    const baseFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62 * s, 0.10 * s, 0.62 * s)), trimMarbleMat);
    baseFoot.position.y = 0.05 * s;
    baseFoot.receiveShadow = true;

    const baseStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54 * s, 0.08 * s, 0.54 * s)), porcelainMat);
    baseStep.position.y = 0.14 * s;

    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44 * s, 0.30 * s, 0.44 * s)), porcelainMat);
    shaft.position.y = 0.33 * s;
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    // 四面内凹线框装饰浅浮雕
    const panelF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32 * s, 0.20 * s, 0.46 * s)), trimMarbleMat);
    panelF.position.y = 0.33 * s;
    const panelS = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46 * s, 0.20 * s, 0.32 * s)), trimMarbleMat);
    panelS.position.y = 0.33 * s;

    const neckGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48 * s, 0.028 * s, 0.48 * s)), brassGoldMat);
    neckGold.position.y = 0.49 * s;

    const capLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54 * s, 0.06 * s, 0.54 * s)), trimMarbleMat);
    capLower.position.y = 0.53 * s;

    const capTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60 * s, 0.07 * s, 0.60 * s)), porcelainMat);
    capTop.position.y = 0.595 * s;
    capTop.receiveShadow = true;

    pg.add(baseFoot, baseStep, shaft, panelF, panelS, neckGold, capLower, capTop);
    return pg;
  }

  /* ==========================================================================
   * 【一】R2 前景外框彩色条纹市集布篷拱架（外移画框极边缘 x=±8.35, z=5.95，缩小体量，
   *       彻底删除右侧深棕悬空木梁与绿红垂丝穿模，绝不挤压前景栏杆！）
   * ========================================================================== */

  function addForegroundCanopyArch({
    x,
    z,
    rotY,
    sideSign, // -1 左侧，+1 右侧
    canopyMat,
    bannerPrimary,
    bannerAccent,
    bannerEmblem,
    outerVineStyle = null, // 仅外侧柱安全净空处垂挂柔和紫藤，绝不穿透棚檐、绝不伸向右侧红枫！
    seedBase,
    hasLantern = true,
  }) {
    const wing = new THREE.Group();
    wing.position.set(x, 0, z);
    wing.rotation.y = rotY;

    const spanW = 2.02;
    const postH = 4.42;

    // 1. 两侧优雅纤细锻铁柱 + 多级线脚雕饰大理石墩
    [-spanW * 0.5, spanW * 0.5].forEach((px, pIdx) => {
      const ped = buildCarvedMarblePedestal(0.92);
      ped.position.set(px, 0, 0);
      wing.add(ped);

      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.066, 0.082, postH - 0.58, 12)), forgedIronMat);
      col.position.set(px, 0.58 + (postH - 0.58) * 0.5, 0);
      col.castShadow = true;

      const collarLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.018, 6, 16)), brassGoldMat);
      collarLow.rotation.x = Math.PI * 0.5;
      collarLow.position.set(px, 1.28, 0);
      const collarTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.018, 6, 16)), brassGoldMat);
      collarTop.rotation.x = Math.PI * 0.5;
      collarTop.position.set(px, postH - 0.24, 0);

      const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), brassGoldMat);
      finial.position.set(px, postH + 0.14, 0);
      wing.add(col, collarLow, collarTop, finial);

      // 内侧锻铁卷草角花托架
      const scrollDir = pIdx === 0 ? 1 : -1;
      const scrollMain = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.020, 8, 16, Math.PI * 1.45)), forgedIronMat);
      scrollMain.position.set(px + scrollDir * 0.26, postH - 0.48, 0);
      scrollMain.rotation.z = scrollDir > 0 ? 0.35 : Math.PI - 0.35;
      wing.add(scrollMain);

      const pShadow = H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.40, shape: 'rect' });
      pShadow.position.set(px, 0.011, 0);
      wing.add(pShadow);
    });

    // 2. 顶部镂空锻铁花格拱梁
    const topBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW + 0.28, 0.11, 0.13)), forgedIronMat);
    topBeam.position.set(0, postH - 0.06, 0);
    const subBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW + 0.08, 0.055, 0.08)), brassGoldMat);
    subBeam.position.set(0, postH - 0.34, 0);
    wing.add(topBeam, subBeam);

    for (let k = -2; k <= 2; k++) {
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.015, 6, 14)), forgedIronMat);
      ring.position.set(k * 0.36, postH - 0.20, 0);
      wing.add(ring);
    }

    // 3. 优雅拱弧斜坡彩色条纹市集帆布顶篷 + 锻铁支撑肋 + 波浪流苏前垂帘（告别僵硬平板方块！）
    const awningW = spanW + 0.62;
    const awningD = 1.56;
    const awningGeo = tracker.geo(new THREE.PlaneGeometry(awningW, awningD, 16, 12));
    awningGeo.rotateX(-Math.PI * 0.5);
    const awPos = awningGeo.attributes.position;
    for (let vi = 0; vi < awPos.count; vi++) {
      const vx = awPos.getX(vi);
      const vz = awPos.getZ(vi);
      const u = vx / (awningW * 0.5);
      const v = (vz + awningD * 0.5) / awningD; // 0 (front -Z) .. 1 (back +Z)
      // 前后柔和下弯拱弧 + 轻微横肋绷布起伏
      const archCurve = Math.sin(v * Math.PI) * 0.14;
      const ribRipple = Math.cos(u * Math.PI * 3.0) * 0.012;
      awPos.setY(vi, archCurve + ribRipple);
    }
    awPos.needsUpdate = true;
    awningGeo.computeVertexNormals();
    const awningSlope = new THREE.Mesh(awningGeo, canopyMat);
    awningSlope.position.set(-sideSign * 0.12, postH + 0.08, -0.26);
    awningSlope.rotation.x = 0.24;
    awningSlope.castShadow = true;
    wing.add(awningSlope);

    // 前后双黄铜张布圆杆 + 左右锻铁支撑斜杆
    const frontRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, awningW + 0.08, 10)), brassGoldMat);
    frontRod.rotation.z = Math.PI * 0.5;
    frontRod.position.set(-sideSign * 0.12, postH - 0.09, -0.98);
    wing.add(frontRod);

    [-spanW * 0.46, spanW * 0.46].forEach((rx) => {
      const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.18, 6)), brassGoldMat);
      strut.rotation.x = Math.PI * 0.38;
      strut.position.set(rx - sideSign * 0.10, postH - 0.20, -0.44);
      wing.add(strut);
    });

    const valancePivot = new THREE.Group();
    valancePivot.position.set(-sideSign * 0.12, postH - 0.09, -0.98);
    const valanceCloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(spanW + 0.60, 0.36, 10, 2)), canopyMat);
    valanceCloth.position.y = -0.18;
    valancePivot.add(valanceCloth);
    wing.add(valancePivot);
    valanceSwayers.push({ pivot: valancePivot, phase: seedBase * 0.31 });

    // 4. 内侧柱旁优雅悬垂鎏金流苏垂幔
    const innerPostX = -sideSign * (spanW * 0.5);
    const sideDrape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.60,
      height: 2.38,
      primaryColor: bannerPrimary,
      accentColor: bannerAccent,
      emblem: bannerEmblem,
      pleats: 4,
      foldDepth: 0.075,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    sideDrape.position.set(innerPostX + sideSign * 0.32, postH - 0.38, 0.05);
    wing.add(sideDrape);
    bannerAnimators.push({ banner: sideDrape, phase: seedBase * 0.19 });

    // 5. 棚梁下方内侧精致壁挂暖晶小灯（严避花盆与木桶，零新增 PointLight）
    if (hasLantern) {
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.036, 0.036)), forgedIronMat);
      arm.position.set(innerPostX - sideSign * 0.16, 2.86, -0.05);
      const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.13, 0.15, 6)), forgedIronMat);
      hood.position.set(innerPostX - sideSign * 0.30, 2.77, -0.05);
      const crystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), fgSconceGlowMat);
      crystal.position.set(innerPostX - sideSign * 0.30, 2.61, -0.05);
      wing.add(arm, hood, crystal);

      if (glowDiscTex) {
        const haloMat = tracker.mat(new THREE.SpriteMaterial({
          map: glowDiscTex,
          color: 0xffd27a,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const halo = new THREE.Sprite(haloMat);
        halo.position.set(innerPostX - sideSign * 0.30, 2.61, -0.05);
        halo.scale.set(0.92, 0.92, 1);
        wing.add(halo);
        sconceHaloMats.push(haloMat);
      }
    }

    // 6. 可选外侧立柱垂挂柔和紫藤（严格挂于棚梁下方外侧柱沿，与蓝白斜棚保留 >= 0.30m 净空零穿模！）
    if (outerVineStyle) {
      const outerPostX = sideSign * (spanW * 0.5);
      const safeVine = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: outerVineStyle,
        width: 0.72,
        height: 1.48,
        depth: 0.26,
        layers: 4,
        swayAmp: 0.048,
        seed: seedBase + 13,
        withShadow: false,
      });
      safeVine.position.set(outerPostX - sideSign * 0.14, postH - 0.42, 0.10);
      wing.add(safeVine);
      foliageAnimators.push(safeVine);
    }

    group.add(wing);
    return wing;
  }

  // 主画面左右对称前景外框拱架（外移画框极边缘 x = ±8.35, z = 5.95，右侧 100% 清零穿模植物与悬空木梁！）
  addForegroundCanopyArch({
    x: -8.35,
    z: 5.95,
    rotY: 0.36,
    sideSign: -1,
    canopyMat: canopyRoyalMat,
    bannerPrimary: '#1658eb',
    bannerAccent: '#e6c166',
    bannerEmblem: 'crystal',
    outerVineStyle: 'wisteria',
    seedBase: 111,
  });
  addForegroundCanopyArch({
    x: 8.35,
    z: 5.95,
    rotY: -0.36,
    sideSign: 1,
    canopyMat: canopyWineMat,
    bannerPrimary: '#841b39',
    bannerAccent: '#e8c468',
    bannerEmblem: 'fleur',
    outerVineStyle: null,
    seedBase: 222,
  });

  // 街区东西漫游远端对称前景布篷拱架
  addForegroundCanopyArch({
    x: -22.4,
    z: 5.65,
    rotY: 0.38,
    sideSign: -1,
    canopyMat: canopyWineMat,
    bannerPrimary: '#1e3a8a',
    bannerAccent: '#e8c468',
    bannerEmblem: 'crest',
    outerVineStyle: 'wisteria',
    seedBase: 333,
    hasLantern: false,
  });
  addForegroundCanopyArch({
    x: 22.4,
    z: 5.65,
    rotY: -0.38,
    sideSign: 1,
    canopyMat: canopyRoyalMat,
    bannerPrimary: '#1658eb',
    bannerAccent: '#e6c166',
    bannerEmblem: 'crystal',
    outerVineStyle: null,
    seedBase: 444,
    hasLantern: false,
  });

  // 画面最左上极边缘轻盈不遮挡的冰紫/红枫前景框景枝叶（精准框住 35.5° 新近景画幅左上 7%–10% 边角，0 穿模、0 遮主景！）
  {
    const fgFrameBough = new THREE.Group();
    fgFrameBough.name = 'market_fg_topleft_framing_bough';
    fgFrameBough.position.set(-4.45, 4.92, 5.65);
    const boughCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.35, 0.68, 0.55),
      new THREE.Vector3(-0.48, 0.14, 0.12),
      new THREE.Vector3(0.45, -0.08, -0.06),
      new THREE.Vector3(1.18, -0.22, -0.18),
    ]);
    const boughBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(boughCurve, 12, 0.045, 7, false)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b3324, roughness: 0.88, metalness: 0.02 }))
    );
    fgFrameBough.add(boughBranch);

    // 轻盈垂坠紫藤冰紫叶串（variant='vine' 保持纯净冰紫花叶色相）+ 极少量立体手琢绯红枫叶簇点缀
    if (typeof H.createLayeredFoliageCluster === 'function') {
      const violetSpray = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'wisteria',
        width: 1.55,
        height: 1.18,
        depth: 0.42,
        layers: 5,
        swayAmp: 0.036,
        seed: 781,
        withShadow: false,
      });
      violetSpray.position.set(0.32, 0.06, -0.04);
      fgFrameBough.add(violetSpray);
      foliageAnimators.push(violetSpray);
    }

    // 精致立体绯红/金琥珀五裂感小枫叶簇（纯顶点色标准材质，绝无灰白/青偏色！）
    const fgMapleLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.22, 2, 2));
    const fgLp = fgMapleLeafGeo.attributes.position;
    for (let vi = 0; vi < fgLp.count; vi++) {
      fgLp.setZ(vi, Math.abs(fgLp.getX(vi)) * 0.28 + Math.abs(fgLp.getY(vi)) * 0.18);
    }
    fgMapleLeafGeo.computeVertexNormals();
    const fgMapleCols = [0xc9352a, 0xe25832, 0xf2903e, 0xd8442c];
    const fgMapleMats = fgMapleCols.map((hex) => tracker.mat(new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })));
    const mapleSprigGroup = new THREE.Group();
    mapleSprigGroup.position.set(0.86, -0.14, -0.12);
    for (let k = 0; k < 14; k++) {
      const a = k * 2.39996;
      const r = 0.10 + Math.sqrt((k + 0.5) / 14) * 0.48;
      const lf = new THREE.Mesh(fgMapleLeafGeo, fgMapleMats[k % fgMapleMats.length]);
      lf.position.set(Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.62 - 0.10, (k % 3 - 1) * 0.14);
      lf.rotation.set(-0.35 + (k % 3 - 1) * 0.26, a * 0.6, (k % 4 - 1.5) * 0.35);
      lf.scale.setScalar(0.82 + (k % 4) * 0.14);
      mapleSprigGroup.add(lf);
    }
    fgFrameBough.add(mapleSprigGroup);
    group.add(fgFrameBough);
    foliageAnimators.push({
      update(elapsed = 0, env = null) {
        const w = env && typeof env.windStrength === 'number' ? env.windStrength : 0.32;
        fgFrameBough.rotation.z = Math.sin(elapsed * 1.25 + 0.8) * (0.012 + w * 0.022);
      },
    });
  }

  /* ==========================================================================
   * 【二】南侧道牙外缘分段 S 形锻铁卷草护栏 + 立体石柱头立墩（严避罗马花钵与拱架零穿插！）
   * ========================================================================== */
  const railBays = [
    [-21.4, -19.7],
    [-17.9, -14.2],
    [-11.8, -7.2],
    [-6.65, -5.25], // 外科精修：缩短右端并由右侧白石矮端柱(-5.25)完整收口，距雪瓷白大花盆(-3.85, xMin=-4.48)留出 0.60m 清晰空隙！
    [8.25, 11.6],   // 对称外移左端柱远离右侧雪瓷大花盆(6.95, xMax=7.58)留足 0.50m 清晰空隙
    [13.8, 17.7],
    [19.5, 21.4],
  ];
  const barList = [];
  const picketList = [];
  const finialList = [];
  const sScrollList = [];
  const stonePierXs = [];
  const railZ = fgEdgeZ + 0.06;

  // 生成扎实顺滑的 S 形锻铁卷草几何体（加粗至 r = 0.022、28 段光滑 TubeGeometry，上下卷环实焊嵌入横梁！）
  const sScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.072, -0.174, 0),
    new THREE.Vector3(-0.114, -0.206, 0),
    new THREE.Vector3(-0.052, -0.238, 0),
    new THREE.Vector3(0.032, -0.214, 0),
    new THREE.Vector3(0.066, -0.112, 0),
    new THREE.Vector3(0.0, 0.0, 0),
    new THREE.Vector3(-0.066, 0.112, 0),
    new THREE.Vector3(-0.032, 0.214, 0),
    new THREE.Vector3(0.052, 0.238, 0),
    new THREE.Vector3(0.114, 0.206, 0),
    new THREE.Vector3(0.072, 0.174, 0),
  ]);
  const sScrollGeo = new THREE.TubeGeometry(sScrollCurve, 28, 0.022, 10, false);
  const finialCollarList = [];

  for (let b = 0; b < railBays.length; b++) {
    const [x0, x1] = railBays[b];
    const barX0 = x0 + 0.11;
    const barX1 = x1 - 0.11;
    const barLen = Math.max(0.4, barX1 - barX0);
    const mid = (barX0 + barX1) * 0.5;

    stonePierXs.push(x0, x1);

    // 上圆弧锻铁扶手 + 中上饰条 + 下横梁（严丝合缝榫接入两端石柱，并与 S 卷环实焊相连！）
    barList.push({ x: mid, y: 0.78, z: railZ, sx: barLen, sy: 0.058, sz: 0.078 });
    barList.push({ x: mid, y: 0.66, z: railZ, sx: barLen, sy: 0.036, sz: 0.052 });
    barList.push({ x: mid, y: 0.19, z: railZ, sx: barLen, sy: 0.044, sz: 0.062 });

    // 两端严格对称预留 pierMargin = 0.35m（石墩顶帽半宽 0.17m + 矛尖半径 0.028m → 两侧净空 0.152m >= 0.14m，彻底杜绝半吃金矛尖！）
    const pierMargin = 0.35;
    const pStart = x0 + pierMargin;
    const pEnd = x1 - pierMargin;
    const usableSpan = Math.max(0.0, pEnd - pStart);
    const pickets = usableSpan < 0.16 ? 1 : Math.max(2, Math.round(usableSpan / 0.34) + 1);
    const step = pickets > 1 ? usableSpan / (pickets - 1) : 0;
    for (let i = 0; i < pickets; i++) {
      const px = pickets > 1 ? (pStart + i * step) : mid;
      picketList.push({ x: px, y: 0.48, z: railZ });
      finialList.push({ x: px, y: 0.865, z: railZ });
      finialCollarList.push({ x: px, y: 0.812, z: railZ });
      if (i < pickets - 1) {
        sScrollList.push({ x: px + step * 0.5, y: 0.425, z: railZ, flip: i % 2 === 0 ? 1 : -1 });
      }
    }
  }

  const tmpDummy = new THREE.Object3D();
  function addInstancedBatch(geo, mat, items, setFn) {
    if (!items.length) return;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, items.length);
    for (let i = 0; i < items.length; i++) {
      tmpDummy.position.set(0, 0, 0);
      tmpDummy.rotation.set(0, 0, 0);
      tmpDummy.scale.set(1, 1, 1);
      setFn(tmpDummy, items[i]);
      tmpDummy.updateMatrix();
      inst.setMatrixAt(i, tmpDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  addInstancedBatch(new THREE.BoxGeometry(1, 1, 1), forgedIronMat, barList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  addInstancedBatch(new THREE.CylinderGeometry(0.020, 0.022, 0.60, 10), forgedIronMat, picketList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  addInstancedBatch(new THREE.TorusGeometry(0.024, 0.008, 6, 12), brassGoldMat, finialCollarList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.x = Math.PI * 0.5;
  });
  addInstancedBatch(new THREE.ConeGeometry(0.028, 0.104, 8), brassGoldMat, finialList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  addInstancedBatch(sScrollGeo, forgedIronMat, sScrollList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.flip, 1, 1);
  });

  // 每一段栏杆两端的车削八角雪瓷古典石柱头立墩（阶梯倒角底座 + 收腰石柱 + 香槟金颈环 + 外扩雕花压顶 + 托座金球，告别叠方块！）
  const railPierProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.185, 0.085),
    new THREE.Vector2(0.150, 0.135),
    new THREE.Vector2(0.132, 0.18),
    new THREE.Vector2(0.124, 0.78),
    new THREE.Vector2(0.155, 0.835),
    new THREE.Vector2(0.178, 0.89),
    new THREE.Vector2(0.178, 0.94),
    new THREE.Vector2(0.115, 0.975),
    new THREE.Vector2(0.002, 0.985),
  ];
  const railPierGeo = new THREE.LatheGeometry(railPierProfile, 8);
  addInstancedBatch(railPierGeo, porcelainMat, stonePierXs, (o, px) => {
    o.position.set(px, 0, railZ);
    o.rotation.y = Math.PI / 8;
  });
  addInstancedBatch(new THREE.TorusGeometry(0.136, 0.013, 6, 8), brassGoldMat, stonePierXs, (o, px) => {
    o.position.set(px, 0.815, railZ);
    o.rotation.set(Math.PI * 0.5, Math.PI / 8, 0);
  });
  addInstancedBatch(new THREE.CylinderGeometry(0.032, 0.052, 0.045, 8), trimMarbleMat, stonePierXs, (o, px) => {
    o.position.set(px, 1.00, railZ);
  });
  addInstancedBatch(new THREE.SphereGeometry(0.064, 12, 10), brassGoldMat, stonePierXs, (o, px) => {
    o.position.set(px, 1.07, railZ);
  });

  /* ==========================================================================
   * 【三】R3 精简优雅的王都二楼纹章垂旗（同步商廊柱位 ±9.86 / ±14.46，退贴实墙补双铁臂零浮空！）
   * ========================================================================== */
  const arcadeBannerSpecs = [
    { x: -9.86, y: 7.52, z: -6.71, w: 0.72, h: 1.94, p: '#1658eb', a: '#e6c166', emblem: 'crystal' },
    { x: -14.46, y: 7.52, z: -6.71, w: 0.72, h: 1.94, p: '#0f766e', a: '#f0cf7b', emblem: 'fleur' },
    { x: 9.86, y: 7.52, z: -6.71, w: 0.72, h: 1.94, p: '#1658eb', a: '#e6c166', emblem: 'crystal' },
    { x: 14.46, y: 7.52, z: -6.71, w: 0.72, h: 1.94, p: '#841b39', a: '#f0cf7b', emblem: 'fleur' },
  ];

  const bannerMountArmGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.042, 0.28));
  const bannerWallPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.062, 0.062, 0.028, 10));
  for (let i = 0; i < arcadeBannerSpecs.length; i++) {
    const ab = arcadeBannerSpecs[i];
    const b = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
        textureKey: 'banner_royal_capital',
        width: ab.w,
        height: ab.h,
        hemStyle: 'swallowtail',
        pleats: 3,
        foldDepth: 0.036,
        withRod: true,
        withFringe: true,
        withBrackets: true,
        anchor: 'top',
      })
      : H.createDrapedFabricBanner(tracker, {
        style: 'banner',
        width: ab.w,
        height: ab.h,
        primaryColor: ab.p,
        accentColor: ab.a,
        emblem: ab.emblem,
        swallowtail: true,
        fringe: true,
        withRod: true,
        anchor: 'top',
      });
    b.position.set(ab.x, ab.y, ab.z);
    group.add(b);
    bannerAnimators.push({ banner: b, phase: 2.4 + i * 0.92 });

    // 左右双锻铁墙锚托臂（从挂杆 z=-6.71 直锚入二层实墙 z=-6.94 + 紧贴墙面锚固金座板）
    const armHalfX = ab.w * 0.42;
    [-armHalfX, armHalfX].forEach((ox) => {
      const arm = new THREE.Mesh(bannerMountArmGeo, forgedIronMat);
      arm.position.set(ab.x + ox, ab.y + 0.025, ab.z - 0.13);
      const wallPlate = new THREE.Mesh(bannerWallPlateGeo, brassGoldMat);
      wallPlate.rotation.x = Math.PI * 0.5;
      wallPlate.position.set(ab.x + ox, ab.y + 0.025, -6.925);
      group.add(arm, wallPlate);
    });
  }

  /* ==========================================================================
   * 【四】R4 湿石镜面水洼 + 全员扎根接触阴影 + 主角希尔维亚与诺艾儿双靴强接地阴影
   * ========================================================================== */

  // 1. 4 处严格雨天驱动的有机水洼倒影（晴天 visible=false 绝不硬贴灰补丁；水洼 1 南移撤出喷泉底盘 minZ >= -1.00 且严避星盘 r=3.46！）
  const puddleConfigs = [
    { x: -5.35, z: -0.12, rx: 1.24, rz: 0.58, col: 0x8ccdf8, baseOp: 0.72, alwaysRipple: false, seed: 31 },
    { x: 4.65, z: -0.52, rx: 1.46, rz: 0.74, col: 0x9bc4f2, baseOp: 0.68, alwaysRipple: false, seed: 47 },
    { x: -10.95, z: 0.38, rx: 1.66, rz: 0.80, col: 0x8ad0f7, baseOp: 0.66, alwaysRipple: false, seed: 63 },
    { x: 11.35, z: 0.45, rx: 1.62, rz: 0.78, col: 0xb7a6f2, baseOp: 0.66, alwaysRipple: false, seed: 79 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: pc.alwaysRipple,
      y: 0.022,
    });
    puddle.position.set(pc.x, 0, pc.z);
    puddle.visible = false; // 默认晴朗天气隐藏，仅雨天（rain >= 0.05）显露
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 2. 主角希尔维亚双靴柔和贴地强接触阴影（每帧跟随 env.playerX / env.playerZ，绝不悬浮！）
  const bootsShadowTex = createBootsContactShadowTex(THREE, tracker);
  const playerShadowGeo = tracker.geo(new THREE.PlaneGeometry(1.18, 0.82));
  playerShadowGeo.rotateX(-Math.PI * 0.5);
  const playerShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: bootsShadowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }));
  const playerShadowMesh = new THREE.Mesh(playerShadowGeo, playerShadowMat);
  playerShadowMesh.position.set(0, 0.026, 1.2);
  playerShadowMesh.renderOrder = 4;
  group.add(playerShadowMesh);

  // NPC 诺艾儿（新坐标 x: 4.90, z: 1.05）专属高对比双靴贴地接触阴影（y=0.015 紧贴石板零视差浮空，严格匹配希尔维亚扎根质感！）
  const npcBootsShadowTex = createNpcBootsContactShadowTex(THREE, tracker);
  const npcShadowGeo = tracker.geo(new THREE.PlaneGeometry(1.38, 0.90));
  npcShadowGeo.rotateX(-Math.PI * 0.5);
  const npcShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: npcBootsShadowTex || bootsShadowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  }));
  const npcShadowMesh = new THREE.Mesh(npcShadowGeo, npcShadowMat);
  npcShadowMesh.position.set(4.92, 0.015, 1.03);
  npcShadowMesh.renderOrder = 6;
  group.add(npcShadowMesh);

  // 3. 全场景既有建筑/摊位/喷泉/红枫/长椅/木桶/路灯/罗马花钵接触阴影贴花（全部与最新坐标及台基高度 100% 对齐！）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0e1729,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const plazaY = 0.011;
  const platY = 0.132;

  // 新星辉贝壳喷泉大圆池底座（同步新坐标 -4.35, -2.85）
  addShadow(-4.35, plazaY, -2.85, 4.25, 4.25, 0.48, 'oval');
  // 凯旋双拱门左右巨型墩柱 + 前置 4 根科林斯白柱脚紧贴接触 AO 环（受光右侧柱础加深约 +10%，强化清晨体积立体感！）
  addShadow(-3.25, plazaY, -6.65, 3.25, 3.60, 0.55, 'rect');
  addShadow(3.25, plazaY, -6.65, 3.25, 3.60, 0.58, 'rect');
  [-3.93, -2.57, 2.57, 3.93].forEach((cx) => {
    const sunlit = cx > 0;
    addShadow(cx, 0.792, -5.31, 0.82, 0.82, sunlit ? 0.56 : 0.54, 'oval');
    addShadow(cx, plazaY + 0.002, -5.31, 0.96, 0.96, sunlit ? 0.50 : 0.48, 'oval');
  });

  // 左右翼哥特拱廊 10 根前廊凹槽石柱柱础双层接触 AO 环（外层柔散 + 内圈紧贴柱础深 AO，迎向左侧朝阳的受光侧加深约 +10% 扎实咬地！）
  [-23.66, -19.06, -14.46, -9.86, -5.26, 5.26, 9.86, 14.46, 19.06, 23.66].forEach((px) => {
    const sunlit = px > 0;
    addShadow(px, platY, -6.82, 1.54, 1.54, sunlit ? 0.44 : 0.42, 'rect');
    addShadow(px, platY + 0.003, -6.82, 0.96, 0.96, sunlit ? 0.58 : 0.55, 'oval');
  });

  // 西外跨肉馅饼橱窗陈列台接触阴影（同步 -11.45, -6.48）
  addShadow(-11.45, platY, -6.48, 1.88, 0.88, 0.42, 'rect');

  // 4 座既有主商摊柜台与碎晶木桶/丝线筐（全员与精校净距坐标 100% 同步）
  addShadow(-12.25, platY, -3.22, 3.70, 1.10, 0.42, 'rect');
  addShadow(-10.09, platY, -3.22, 1.02, 1.02, 0.40, 'oval');
  addShadow(11.45, platY, -3.22, 3.65, 1.10, 0.42, 'rect');
  addShadow(-19.25, platY, -4.10, 4.25, 2.25, 0.42, 'rect');
  addShadow(-16.05, platY, -4.15, 1.75, 1.35, 0.38, 'rect');
  addShadow(18.85, platY, -3.95, 4.15, 2.15, 0.42, 'rect');
  addShadow(15.25, platY, -3.75, 2.45, 0.95, 0.40, 'rect');

  // 东侧主红枫八角树池（同步前移略左新位 6.50, -2.96）+ 视野内 4 株多树种乔木 + 6 株外围树池 + 东西复古木长椅接触阴影
  addShadow(6.50, platY, -2.96, 2.18, 2.18, 0.48, 'oval');
  addShadow(6.50, plazaY, -2.32, 1.72, 0.68, 0.36, 'oval');
  addShadow(-7.35, platY, -4.02, 1.92, 1.92, 0.44, 'oval');
  [
    [-3.25, -10.72], [ 3.28, -10.72], [ 5.45, -11.45],
    [-26.8, -9.4], [-27.0, 3.5], [-33.0, -6.4],
    [ 26.8, -9.4], [ 27.6, -2.8], [ 33.0, -6.4],
  ].forEach(([tx, tz]) => addShadow(tx, plazaY, tz, 2.04, 2.04, 0.42, 'oval'));
  addShadow(4.70, platY, -3.82, 2.28, 1.18, 0.46, 'rect');
  addShadow(-8.45, platY, -3.22, 2.28, 1.18, 0.46, 'rect');

  // 前景铁栏石柱立墩底脚柔和接触阴影（稳固扎根雪瓷石板）
  for (let i = 0; i < stonePierXs.length; i++) {
    addShadow(stonePierXs[i], plazaY, railZ, 0.56, 0.56, 0.34, 'rect');
  }

  // 精简后仅保留的 2 座远西与东侧宽敞通道双头路灯底座（同步 -16.05 / 15.25, -1.92）
  [[-16.05, -1.92], [15.25, -1.92]].forEach(([lx, lz]) => addShadow(lx, plazaY, lz, 1.06, 1.06, 0.38, 'oval'));

  // 东西城门精雕石坊牌柱（同步前置石板广场新位 ±22.6, -1.72）
  addShadow(-22.6, plazaY, -1.72, 1.55, 1.55, 0.42, 'rect');
  addShadow(22.6, plazaY, -1.72, 1.55, 1.55, 0.42, 'rect');

  // 前景货箱堆、双轮手推车与 4 只 36 段雪瓷罗马大花钵底座（同步归位平整石面的左玫瑰大花盆 -4.38, 2.50 柔和底影！）
  addShadow(-13.40, plazaY, 4.20, 2.15, 1.38, 0.42, 'rect');
  addShadow(12.60, plazaY, 4.25, 2.55, 1.65, 0.42, 'rect');
  [
    [-18.8, 4.48, 1.38, 0.42],
    [-4.38, 2.50, 1.52, 0.48],
    [ 6.95, 4.48, 1.38, 0.42],
    [ 18.6, 4.48, 1.38, 0.42],
  ].forEach(([fx, fz, sz, op]) => addShadow(fx, plazaY, fz, sz, sz, op, 'oval'));

  /* ==========================================================================
   * 【五】R7 柔和晨光穿透拱廊的丁达尔微尘粒子（克制柔和不增曝光）
   * ========================================================================== */
  const dustConfigs = [
    {
      x: 0.0, y: 3.45, z: -2.35, rz: 0.18,
      opts: {
        count: 72, width: 8.8, height: 5.6, depth: 5.0,
        colors: [0xffe7a3, 0xfff8e6, 0x7dd3fc, 0xbae6fd],
        size: 19, opacity: 0.46, speed: 0.30, seed: 701,
      },
    },
    {
      x: -4.65, y: 2.35, z: -2.45, rz: 0.12,
      opts: {
        count: 52, width: 4.2, height: 4.0, depth: 3.6,
        colors: [0x7dd3fc, 0xe0f2fe, 0xffe9a8, 0x93c5fd],
        size: 18, opacity: 0.56, speed: 0.34, seed: 702,
      },
    },
    {
      x: -11.4, y: 3.05, z: -2.15, rz: 0.24,
      opts: {
        count: 58, width: 7.0, height: 4.8, depth: 4.0,
        colors: [0x7dd3fc, 0xc4b5fd, 0xffe9a8, 0xe0f2fe],
        size: 19, opacity: 0.52, speed: 0.30, seed: 703,
      },
    },
    {
      x: 11.2, y: 3.05, z: -2.15, rz: 0.22,
      opts: {
        count: 58, width: 7.0, height: 4.8, depth: 4.0,
        colors: [0xffe4a8, 0xd8b4fe, 0x7dd3fc, 0xfde68a],
        size: 19, opacity: 0.52, speed: 0.30, seed: 704,
      },
    },
    {
      x: 6.25, y: 3.25, z: -2.25, rz: 0.20,
      opts: {
        count: 46, width: 5.0, height: 4.6, depth: 3.6,
        colors: [0xffe7a8, 0xffd6a5, 0xfff8e6, 0xbae6fd],
        size: 18, opacity: 0.50, speed: 0.28, seed: 705,
      },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【六】零 GC 动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 雨天前景帆布湿润度与前景壁灯柔和呼吸
    const wetCanopyRough = THREE.MathUtils.lerp(0.74, 0.34, rain);
    canopyRoyalMat.roughness = wetCanopyRough;
    canopyWineMat.roughness = wetCanopyRough;

    const glowPulse = Math.min(1.38, 0.62 + dusk * 0.34 + night * 0.56 + lightning * 0.16 + Math.sin(elapsed * 2.5) * 0.06);
    fgSconceGlowMat.emissiveIntensity = glowPulse;
    const haloOp = Math.min(0.68, 0.16 + dusk * 0.24 + night * 0.36 + Math.sin(elapsed * 3.1) * 0.04);
    for (let i = 0; i < sconceHaloMats.length; i++) {
      sconceHaloMats[i].opacity = haloOp;
    }

    // 2. 前景垂藤与条纹布篷前垂帘微风摆动
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const valAmp = 0.04 + wind * 0.10;
    for (let i = 0; i < valanceSwayers.length; i++) {
      const vs = valanceSwayers[i];
      vs.pivot.rotation.x = 0.04 + Math.sin(elapsed * (2.2 + wind * 2.8) + vs.phase) * valAmp;
    }

    // 3. 商行纹章垂旗与前景流苏垂幔迎风轻摆
    const bannerStrength = 0.42 + wind * 1.38;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 主角双靴强接地接触阴影实时同步 + 4 处湿石镜面水洼踏水涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : 0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.2;
    playerShadowMesh.position.x = px;
    playerShadowMesh.position.z = pz;
    const shadowAlpha = THREE.MathUtils.clamp(0.84 - night * 0.24 - rain * 0.14, 0.46, 0.88);
    playerShadowMat.opacity = shadowAlpha;
    npcShadowMat.opacity = Math.min(0.95, shadowAlpha * 1.08);

    const playerMoved = prevPlayerX !== null && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    const showPuddles = rain >= 0.05;
    const rainBlend = showPuddles ? THREE.MathUtils.smoothstep(rain, 0.05, 0.45) : 0;
    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = showPuddles;
      if (!showPuddles) continue;
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.86, pe.baseOp * (0.28 + rainBlend * 0.72));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 5 组晨光丁达尔微尘粒子
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
  }

  function dispose() {
    foliageAnimators.length = 0;
    bannerAnimators.length = 0;
    valanceSwayers.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    sconceHaloMats.length = 0;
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
 * js/world3d/layers/market/props.js
 * 王都 · 中央魔导材料市场（market）— 英雄级魔导材料市集道具群与原著克制微交互层
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、共享 worldTex 零污染、每帧零 GC、全量 tracker 释放铁律：
 *   1. 英雄道具组 A【精雕斜边胡桃木魔晶药剂柜与黄铜天平秤】（x: +2.25, z: -1.88，与后排东长椅留出 > 1.05m 净空）：
 *      - 斜边雕花抽屉面板 + 黄铜花片垂环拉手 + 24 段半透折射琉璃魔晶瓶阵 + 精密黄铜天平秤；
 *   2. 英雄道具组 B【完整桌布市场摊位 · 颗粒晶矿与异域香料篮】（x: -2.48, z: +2.22）：
 *      - 四腿雕花矮摊桌 + 垂褶雪瓷蓝金棉麻桌布 + 4 只 28 段编织藤篮/翻口麻袋 + 立体晶矿颗粒/番红花丝/霜薄荷干叶/星茴粉丘
 *        + 抛光金属小勺 + 2 座立体胡桃木雕价目立牌（彻底告别黏土圆锥与牙签纸片！）；
 *   3. 英雄道具组 C【精致羊皮卷轴与精装典籍书案】（x: +2.82, z: +2.46）：
 *      - 去“白保龄球瓶”感：做旧羊皮纹理卷轴 + 木轴芯棒 + 丝带火漆蜡封 + 立体烫金筋带精装典籍叠堆；
 *   4. 侧置斜放 1024px 高清羊皮纸鎏金行情立牌（移至东侧柱旁 x: +7.55, z: -2.25，100% 彻底解放暗红发 NPC 诺艾儿！）；
 *   5. 彻底删除喷泉前、炼金柜旁、告示牌旁 3 根冗余黑路灯杆（仅保留远西段 1 根独立雕花灯柱）；
 *      彻底清理地上散乱硬白纸片与平贴红叶贴纸；100% 保留 3 处克制轻小说 [E] 微交互。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 贴图①：手绘编织藤筐/亚麻袋斜纹 CanvasTexture */
function createWovenRattanTex(THREE, tracker, baseHex = '#9e7242', darkHex = '#6c4924', lightHex = '#c59963') {
  const c = makeSafeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 10) {
    for (let x = 0; x < 128; x += 16) {
      const shift = ((y / 10) % 2) * 8;
      ctx.fillStyle = lightHex;
      ctx.fillRect((x + shift) % 128, y + 1, 11, 6);
      ctx.fillStyle = darkHex;
      ctx.fillRect((x + shift + 11) % 128, y, 5, 10);
    }
    ctx.fillStyle = 'rgba(40,22,8,0.28)';
    ctx.fillRect(0, y + 8, 128, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 贴图②：雪瓷棉麻桌布细织纹理与皇家蓝金丝垂边 CanvasTexture（匹配一体包角垂褶桌布 UV！） */
function createTableclothTex(THREE, tracker) {
  const sz = 512;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f3ece0';
  ctx.fillRect(0, 0, sz, sz);

  // 柔和亚麻经纬织纹与微暖暗褶底调
  ctx.fillStyle = 'rgba(116, 132, 164, 0.08)';
  for (let y = 0; y < sz; y += 6) ctx.fillRect(0, y, sz, 1.5);
  for (let x = 0; x < sz; x += 6) ctx.fillRect(x, 0, 1.5, sz);

  // 边缘柔和织布暗影过渡（衬托下摆立体褶皱）
  const edgeG = ctx.createRadialGradient(sz * 0.5, sz * 0.5, sz * 0.28, sz * 0.5, sz * 0.5, sz * 0.68);
  edgeG.addColorStop(0.0, 'rgba(255, 252, 245, 0.08)');
  edgeG.addColorStop(0.74, 'rgba(130, 118, 102, 0.04)');
  edgeG.addColorStop(1.0, 'rgba(84, 72, 58, 0.20)');
  ctx.fillStyle = edgeG;
  ctx.fillRect(0, 0, sz, sz);

  // 外缘皇家蓝织带与香槟淡金双道绣边（精确落于垂裙底摆！）
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 22;
  ctx.strokeRect(20, 20, sz - 40, sz - 40);
  ctx.strokeStyle = '#dfb85c';
  ctx.lineWidth = 5;
  ctx.strokeRect(38, 38, sz - 76, sz - 76);
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(50, 50, sz - 100, sz - 100);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 贴图③：高对比细腻香料/干花颗粒质感贴图 + 配套凹凸高度图（彻底强化颗粒质感与暗缝对比！） */
function createGranularPowderTex(THREE, tracker, baseHex, lightHex, darkHex, creviceHex = '#1e1008') {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  const bc = makeSafeCanvas(sz, sz);
  if (!c || !bc) return { map: null, bumpMap: null };
  const ctx = c.getContext('2d');
  const bctx = bc.getContext('2d');
  if (!ctx || !bctx) return { map: null, bumpMap: null };

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, sz, sz);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, sz, sz);

  let s = baseHex.charCodeAt(1) * 97 + baseHex.charCodeAt(3) * 31 + darkHex.charCodeAt(2) * 17;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // 先铺深色颗粒间隙暗缝，拉开明暗微对比
  for (let i = 0; i < 420; i++) {
    const x = rnd() * sz;
    const y = rnd() * sz;
    const rx = 2.0 + rnd() * 5.2;
    const ry = 1.4 + rnd() * 3.8;
    ctx.fillStyle = creviceHex;
    ctx.globalAlpha = 0.24 + rnd() * 0.28;
    ctx.fillRect(x - rx * 0.5, y - ry * 0.5, rx, ry);

    bctx.fillStyle = '#202020';
    bctx.globalAlpha = 0.45 + rnd() * 0.35;
    bctx.fillRect(x - rx * 0.5, y - ry * 0.5, rx, ry);
  }

  // 再叠加粗、中、细三层有机香料团粒与受光高光点
  for (let i = 0; i < 1650; i++) {
    const x = rnd() * sz;
    const y = rnd() * sz;
    const tier = i % 5;
    const r = tier === 0 ? (2.6 + rnd() * 3.2) : (0.9 + rnd() * 2.1);
    ctx.fillStyle = tier === 1 ? lightHex : (tier === 2 ? darkHex : (tier === 3 ? creviceHex : baseHex));
    ctx.globalAlpha = tier === 1 ? (0.48 + rnd() * 0.42) : (0.38 + rnd() * 0.48);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = tier === 1 ? '#f0f0f0' : (tier === 3 ? '#282828' : '#b8b8b8');
    bctx.globalAlpha = 0.50 + rnd() * 0.40;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }
  ctx.globalAlpha = 1.0;
  bctx.globalAlpha = 1.0;

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.2, 2.2);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.2, 2.2);
  bumpMap.needsUpdate = true;

  return { map: tracker.tex(map), bumpMap: tracker.tex(bumpMap) };
}

/** 贴图④：做旧卷轴羊皮纸纹理（带边缘柔和阴影与隐约手抄符文，告别死白保龄球瓶！） */
function createAgedParchmentTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#d8be90');
  g.addColorStop(0.14, '#efe0be');
  g.addColorStop(0.50, '#f5e8cb');
  g.addColorStop(0.86, '#ead6ae');
  g.addColorStop(1.0, '#cfa972');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // 细微羊皮纤维与隐约淡墨卷痕
  ctx.fillStyle = 'rgba(110, 78, 42, 0.14)';
  for (let y = 34; y < 224; y += 18) {
    ctx.fillRect(24, y, 208, 2);
  }
  ctx.strokeStyle = 'rgba(155, 118, 66, 0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 14, 236, 228);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 贴图⑥：高清摊开的星霜魔导图谱与枫丹风花体手记羊皮卷 768×512 CanvasTexture（零文字，调用 H.drawFantasyGlyphBlock） */
function createScrollLedgerTex(THREE, tracker, H) {
  const c = makeSafeCanvas(768, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 768, 512);
  bg.addColorStop(0, '#f8eed3');
  bg.addColorStop(0.5, '#f1e1bc');
  bg.addColorStop(1, '#e4ce9e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 512);

  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 7;
  ctx.strokeRect(22, 22, 724, 468);
  ctx.strokeStyle = '#c9a145';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 696, 440);

  // 左侧八芒冰晶结构图谱
  const cx = 186;
  const cy = 256;
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 68, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 90 : 54;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }

  // 右侧：提瓦特/枫丹风异世界花体魔导材料手记 + 首字星辉框 + 菱星分割线 + 绯红蜡封章
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 326, 74, 378, 372, {
      size: 18,
      lineHeight: 36,
      lines: 5,
      color: '#3f2c1b',
      titleColor: '#1e3a8a',
      accentColor: '#c9a145',
      seed: 3307,
      withHeader: true,
      withDivider: true,
      withInitialCrest: true,
      crestBg: '#1658eb',
      withWaxSeal: true,
      sealColor: '#991b1b',
    });
  } else {
    ctx.strokeStyle = 'rgba(139, 98, 57, 0.50)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const y = 180 + i * 44;
      ctx.beginPath();
      ctx.moveTo(340, y);
      ctx.quadraticCurveTo(468, y - 5, 640, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(652, 424, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'market_props_layer';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  function safeTex(getter) {
    if (typeof document === 'undefined') return null;
    try { return getter() || null; } catch (_) { return null; }
  }
  const woodBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);
  const woodRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.wood);
  const ironBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const ironRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const glowDiscTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  const darkPlankMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function'
    && cloneTex(worldTex.woodPlanks('dark').map, 1.5, 1.5));
  const warmPlankMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function'
    && cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5));

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2f1f,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.015,
    roughnessMap: woodRough,
    roughness: 0.70,
    metalness: 0.05,
  }));

  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x825736,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.013,
    roughnessMap: woodRough,
    roughness: 0.66,
    metalness: 0.04,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4bf66,
    roughness: 0.22,
    metalness: 0.90,
  }));

  const pewterSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8e0ec,
    roughness: 0.20,
    metalness: 0.92,
  }));

  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x996b3d,
    roughness: 0.34,
    metalness: 0.82,
  }));

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6ebf3,
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.42,
    clearcoatRoughness: 0.22,
  }));

  const royalVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x173c8a,
    roughness: 0.86,
    metalness: 0.04,
  }));

  const agedParchmentTex = createAgedParchmentTex(THREE, tracker);
  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6ead0,
    map: agedParchmentTex,
    roughness: 0.84,
    metalness: 0.02,
  }));

  const waxRedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9f1722,
    roughness: 0.34,
    metalness: 0.10,
  }));

  const ribbonBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.56,
    metalness: 0.10,
  }));

  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb68a5a,
    roughness: 0.88,
  }));

  // 高通透折射琉璃玻璃外壳（用于 24 段精雕药剂瓶）
  const glassShellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef9ff,
    roughness: 0.04,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  }));

  const rainWetMats = [walnutMat, honeyOakMat];
  const rainBaseRough = [0.70, 0.66];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const elixirVialMats = [];

  /* ==========================================================================
   * 【一】英雄道具组 A：精雕斜边魔晶药剂炼金木柜与黄铜天平秤（x: +2.25, z: -1.88, ry: -0.14）
   *   与后排东长椅（4.55, -3.38）拉开 > 1.05m 宽敞净空，彻底消除贴脸穿模！
   * ========================================================================== */
  const apothecaryGroup = new THREE.Group();
  apothecaryGroup.name = 'market_hero_apothecary';
  apothecaryGroup.position.set(2.25, 0, -1.88);
  apothecaryGroup.rotation.y = -0.14;
  group.add(apothecaryGroup);

  apothecaryGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.96, d: 1.18, opacity: 0.44, shape: 'rect' })
  );

  // 1. 精雕胡桃木台柜（多级底座裙脚 + 四角凹槽壁柱 + 斜边雕花双抽屉 + 垂环黄铜拉手 + 皇家蓝绒垫）
  const apoPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.09, 0.76)), walnutMat);
  apoPlinth.position.set(0, 0.045, 0);
  const apoCabinet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.68, 0.66)), walnutMat);
  apoCabinet.position.set(0, 0.42, 0);
  apoCabinet.castShadow = true;
  apoCabinet.receiveShadow = true;

  // 四角雕花胡桃木立柱 + 黄铜包角护片
  [[-0.74, 0.32], [0.74, 0.32], [-0.74, -0.32], [0.74, -0.32]].forEach(([px, pz]) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 0.70, 10)), honeyOakMat);
    pil.position.set(px, 0.42, pz);
    const cornerCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.05, 0.095)), brassMat);
    cornerCap.position.set(px, 0.74, pz);
    const cornerFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.06, 0.095)), brassMat);
    cornerFoot.position.set(px, 0.08, pz);
    apothecaryGroup.add(pil, cornerCap, cornerFoot);
  });

  // 斜切倒角压线桌面（双层出挑线脚）
  const apoTopSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 0.04, 0.74)), walnutMat);
  apoTopSub.position.set(0, 0.745, 0);
  const apoTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.055, 0.80)), honeyOakMat);
  apoTop.position.set(0, 0.79, 0);
  apoTop.castShadow = true;
  apoTop.receiveShadow = true;
  const apoGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.022, 0.76)), brassMat);
  apoGoldTrim.position.set(0, 0.758, 0);
  const apoVelvetPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.014, 0.64)), royalVelvetMat);
  apoVelvetPad.position.set(0, 0.824, 0);
  apothecaryGroup.add(apoPlinth, apoCabinet, apoTopSub, apoTop, apoGoldTrim, apoVelvetPad);

  // 正面斜边雕花双抽屉 + 下层斜切镶板门 + 精细黄铜花片背板与垂环拉手
  [-0.36, 0.36].forEach((dx) => {
    // 上排斜切雕花抽屉
    const drawerOuter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.23, 0.036)), walnutMat);
    drawerOuter.position.set(dx, 0.56, 0.34);
    const drawerBevel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.16, 0.048)), honeyOakMat);
    drawerBevel.position.set(dx, 0.56, 0.348);
    const backplate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.055, 0.016)), brassMat);
    backplate.position.set(dx, 0.56, 0.376);
    const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 8)), brassMat);
    knob.position.set(dx, 0.56, 0.39);
    const dropRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.007, 8, 16)), brassMat);
    dropRing.position.set(dx, 0.532, 0.392);

    // 下排斜切画框门板 + 中心黄铜小菱花
    const doorOuter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.28, 0.032)), walnutMat);
    doorOuter.position.set(dx, 0.26, 0.34);
    const doorBevel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.20, 0.046)), honeyOakMat);
    doorBevel.position.set(dx, 0.26, 0.346);
    const doorStud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.024, 0)), brassMat);
    doorStud.scale.set(1.0, 1.0, 0.45);
    doorStud.position.set(dx, 0.26, 0.375);

    apothecaryGroup.add(drawerOuter, drawerBevel, backplate, knob, dropRing, doorOuter, doorBevel, doorStud);
  });

  // 2. 双层阶梯胡桃木药剂瓶陈列架（右半台面，开放镂空防遮挡背景）
  const rackGroup = new THREE.Group();
  rackGroup.position.set(0.28, 0.832, -0.06);
  const rackShelfLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.030, 0.26)), honeyOakMat);
  rackShelfLow.position.set(0, 0.04, 0.06);
  const rackShelfHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.030, 0.22)), honeyOakMat);
  rackShelfHigh.position.set(0, 0.26, -0.10);
  [-0.41, 0.41].forEach((sx) => {
    const sidePost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.038, 0.54, 0.38)), walnutMat);
    sidePost.position.set(sx, 0.27, -0.02);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 10, 8)), brassMat);
    finial.position.set(sx, 0.56, -0.02);
    rackGroup.add(sidePost, finial);
  });
  const rackRailLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.82, 8)), brassMat);
  rackRailLow.rotation.z = Math.PI * 0.5;
  rackRailLow.position.set(0, 0.12, 0.18);
  const rackRailHigh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.82, 8)), brassMat);
  rackRailHigh.rotation.z = Math.PI * 0.5;
  rackRailHigh.position.set(0, 0.34, 0.0);
  rackGroup.add(rackShelfLow, rackShelfHigh, rackRailLow, rackRailHigh);
  apothecaryGroup.add(rackGroup);

  // 3. 24 段高光滑半透折射琉璃魔晶瓶/细颈烧瓶阵（11 支发光试剂，带内液面、迷你羊皮标签与水晶塞）
  const vialProfileTeardrop = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.062, 0.045),
    new THREE.Vector2(0.056, 0.105),
    new THREE.Vector2(0.022, 0.165),
    new THREE.Vector2(0.018, 0.215),
    new THREE.Vector2(0.028, 0.232),
  ];
  const vialProfileFlask = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.068, 0.055),
    new THREE.Vector2(0.048, 0.115),
    new THREE.Vector2(0.017, 0.165),
    new THREE.Vector2(0.017, 0.235),
    new THREE.Vector2(0.026, 0.252),
  ];
  const vialProfileDecanter = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.046, 0.0),
    new THREE.Vector2(0.036, 0.022),
    new THREE.Vector2(0.072, 0.082),
    new THREE.Vector2(0.066, 0.145),
    new THREE.Vector2(0.024, 0.195),
    new THREE.Vector2(0.034, 0.220),
  ];

  const vialGeos = [
    tracker.geo(new THREE.LatheGeometry(vialProfileTeardrop, 24)),
    tracker.geo(new THREE.LatheGeometry(vialProfileFlask, 24)),
    tracker.geo(new THREE.LatheGeometry(vialProfileDecanter, 24)),
  ];

  const potionVialSpecs = [
    // 上排 5 支精雕水晶瓶（均匀内收，距左右木立柱内壁 x=±0.391 净空均 >= 0.055m）
    { x: -0.27, y: 0.276, z: -0.10, shape: 0, col: 0x38bdf8, em: 0x0ea5e9, sc: 0.94 },
    { x: -0.135, y: 0.276, z: -0.10, shape: 1, col: 0xf59e0b, em: 0xd97706, sc: 0.98 },
    { x: 0.00, y: 0.276, z: -0.10, shape: 2, col: 0xa855f7, em: 0x9333ea, sc: 1.04 },
    { x: 0.135, y: 0.276, z: -0.10, shape: 0, col: 0x7dd3fc, em: 0x0284c7, sc: 0.92 },
    { x: 0.27, y: 0.276, z: -0.10, shape: 1, col: 0xfbbf24, em: 0xd97706, sc: 0.94 },
    // 下排 4 支精雕水晶瓶（整体收紧左移，最右大圆肚蓝药瓶右缘 x=0.312 距右木立柱内壁 0.391 净空 0.079m >= 0.04m，100% 完整落于双立柱内侧层板上！）
    { x: -0.27, y: 0.056, z: 0.06, shape: 1, col: 0xc084fc, em: 0x7e22ce, sc: 0.90 },
    { x: -0.10, y: 0.056, z: 0.06, shape: 0, col: 0x38bdf8, em: 0x0284c7, sc: 0.95 },
    { x: 0.07, y: 0.056, z: 0.06, shape: 2, col: 0xf59e0b, em: 0xb45309, sc: 0.92 },
    { x: 0.24, y: 0.056, z: 0.06, shape: 2, col: 0x7dd3fc, em: 0x0ea5e9, sc: 1.00 },
    // 层板前侧独立展示瓶（左移至安全空位 x=-0.22, z=0.28，彻底远离左右木立柱 zMax=0.17 与铜护栏！）
    { x: -0.22, y: 0.0, z: 0.28, shape: 0, col: 0xa855f7, em: 0x7c3aed, sc: 0.98 },
  ];

  const neckRingGeo = tracker.geo(new THREE.TorusGeometry(0.022, 0.005, 8, 16));
  const corkStopGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.014, 0.032, 10));
  const crystalStopGeo = tracker.geo(new THREE.OctahedronGeometry(0.024, 0));
  const vialLabelGeo = tracker.geo(new THREE.CylinderGeometry(0.061, 0.061, 0.042, 12, 1, true, -0.75, 1.5));

  for (let i = 0; i < potionVialSpecs.length; i++) {
    const vs = potionVialSpecs[i];
    const vg = new THREE.Group();
    vg.position.set(vs.x, vs.y, vs.z);
    vg.scale.setScalar(vs.sc);

    const liquidMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: vs.col,
      emissive: new THREE.Color(vs.em),
      emissiveIntensity: 0.68,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.78,
    }));
    const liquidCore = new THREE.Mesh(vialGeos[vs.shape], liquidMat);
    liquidCore.scale.set(0.84, 0.74, 0.84);
    const outerGlass = new THREE.Mesh(vialGeos[vs.shape], glassShellMat);

    const neckRing = new THREE.Mesh(neckRingGeo, brassMat);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.y = vs.shape === 1 ? 0.22 : 0.195;

    const label = new THREE.Mesh(vialLabelGeo, parchmentMat);
    label.position.y = 0.088;

    const stopper = new THREE.Mesh(
      vs.shape === 2 ? crystalStopGeo : corkStopGeo,
      vs.shape === 2 ? liquidMat : corkMat
    );
    stopper.position.y = vs.shape === 1 ? 0.262 : 0.238;

    vg.add(liquidCore, outerGlass, neckRing, label, stopper);
    rackGroup.add(vg);
    elixirVialMats.push({ mat: liquidMat, phase: i * 0.65 });
  }

  // 4. 定制精密黄铜天平秤（左半台面）
  const scaleRoot = new THREE.Group();
  scaleRoot.position.set(-0.38, 0.832, 0.06);
  apothecaryGroup.add(scaleRoot);

  const scaleBaseProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.112, 0.022),
    new THREE.Vector2(0.082, 0.044),
    new THREE.Vector2(0.036, 0.072),
    new THREE.Vector2(0.022, 0.125),
    new THREE.Vector2(0.032, 0.175),
    new THREE.Vector2(0.018, 0.255),
    new THREE.Vector2(0.026, 0.345),
    new THREE.Vector2(0.014, 0.435),
    new THREE.Vector2(0.028, 0.468),
    new THREE.Vector2(0.002, 0.505),
  ];
  const scalePedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(scaleBaseProfile, 20)), brassMat);
  scalePedestal.castShadow = true;
  const scaleDialArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.006, 6, 18, Math.PI)), bronzeMat);
  scaleDialArc.position.set(0, 0.39, 0.018);
  scaleRoot.add(scalePedestal, scaleDialArc);

  const scaleBeamPivot = new THREE.Group();
  scaleBeamPivot.position.set(0, 0.438, 0);
  scaleRoot.add(scaleBeamPivot);

  const beamBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.018, 0.018)), brassMat);
  const pointerNeedle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.010, 0.088, 4)), bronzeMat);
  pointerNeedle.rotation.z = Math.PI;
  pointerNeedle.position.set(0, -0.045, 0.012);
  scaleBeamPivot.add(beamBar, pointerNeedle);

  const panProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.055, 0.004),
    new THREE.Vector2(0.088, 0.018),
    new THREE.Vector2(0.094, 0.028),
    new THREE.Vector2(0.084, 0.028),
  ];
  const panGeo = tracker.geo(new THREE.LatheGeometry(panProfile, 20));
  const chainGeo = tracker.geo(new THREE.CylinderGeometry(0.003, 0.003, 0.21, 5));

  const scalePanGroups = [];
  [-0.21, 0.21].forEach((sideX, idx) => {
    const hook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.014, 0.004, 6, 10)), brassMat);
    hook.position.set(sideX, -0.008, 0);
    scaleBeamPivot.add(hook);

    const panHang = new THREE.Group();
    panHang.position.set(sideX, -0.012, 0);
    for (let c = 0; c < 3; c++) {
      const ang = (c / 3) * Math.PI * 2;
      const chain = new THREE.Mesh(chainGeo, brassMat);
      chain.position.set(Math.cos(ang) * 0.040, -0.102, Math.sin(ang) * 0.040);
      chain.rotation.z = Math.cos(ang) * 0.36;
      chain.rotation.x = -Math.sin(ang) * 0.36;
      panHang.add(chain);
    }
    const panDish = new THREE.Mesh(panGeo, brassMat);
    panDish.position.y = -0.218;
    panHang.add(panDish);

    if (idx === 0) {
      const sampleShardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        emissive: new THREE.Color(0x38bdf8),
        emissiveIntensity: 0.78,
        roughness: 0.08,
        clearcoat: 1.0,
      }));
      const shard = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), sampleShardMat);
      shard.scale.set(0.85, 1.35, 0.85);
      shard.position.set(0, -0.175, 0);
      panHang.add(shard);
      elixirVialMats.push({ mat: sampleShardMat, phase: 9.2 });
    } else {
      const wA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.034, 12)), bronzeMat);
      wA.position.set(-0.018, -0.190, 0.01);
      const wB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.024, 12)), brassMat);
      wB.position.set(0.022, -0.195, -0.01);
      panHang.add(wA, wB);
    }

    scaleBeamPivot.add(panHang);
    scalePanGroups.push(panHang);
  });

  // 砝码盒
  const weightBox = new THREE.Group();
  weightBox.position.set(-0.18, 0.832, 0.24);
  weightBox.rotation.y = 0.22;
  const wbBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.048, 0.11)), walnutMat);
  wbBase.position.y = 0.024;
  const wbVelvet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.21, 0.012, 0.085)), royalVelvetMat);
  wbVelvet.position.y = 0.048;
  const wbLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.016, 0.11)), walnutMat);
  wbLid.position.set(0, 0.095, -0.068);
  wbLid.rotation.x = -1.25;
  weightBox.add(wbBase, wbVelvet, wbLid);
  for (let w = 0; w < 5; w++) {
    const r = 0.016 - w * 0.0022;
    const h = 0.032 - w * 0.0038;
    const wt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r * 0.88, r, h, 10)), brassMat);
    wt.position.set(-0.08 + w * 0.04, 0.052 + h * 0.5, 0);
    weightBox.add(wt);
  }
  apothecaryGroup.add(weightBox);

  /* ==========================================================================
   * 【二】英雄道具组 B：左下完整精致市场摊位 · 颗粒晶矿/干花/粉末篮 + 金属小勺 + 立体木雕价牌
   *   （x: -2.48, z: +2.22, ry: +0.24，彻底告别“4 个黏土冰激凌圆锥 + 牙签纸片”！）
   * ========================================================================== */
  const spiceGroup = new THREE.Group();
  spiceGroup.name = 'market_hero_spices';
  spiceGroup.position.set(-2.48, 0, 2.22);
  spiceGroup.rotation.y = 0.24;
  group.add(spiceGroup);

  spiceGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.28, d: 1.38, opacity: 0.44, shape: 'rect' })
  );

  // 1. 完整精致的四腿车木摊桌 + 垂褶雪瓷蓝金棉麻桌布（精校桌面高 0.74m 契合 1.65m 主角比例并与右侧卷轴桌对称，且丝毫不遮挡左侧喷泉！）
  const spiceTableH = 0.70;
  const spTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.052, 0.92)), honeyOakMat);
  spTop.position.set(0, spiceTableH, 0);
  spTop.castShadow = true;
  spTop.receiveShadow = true;
  const spApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 0.09, 0.78)), walnutMat);
  spApron.position.set(0, spiceTableH - 0.068, 0);
  const spLowerShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.034, 0.62)), walnutMat);
  spLowerShelf.position.set(0, 0.16, 0);
  spiceGroup.add(spTop, spApron, spLowerShelf);

  const spLegGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.042, spiceTableH - 0.02, 10));
  [[-0.78, -0.36], [0.78, -0.36], [-0.78, 0.36], [0.78, 0.36]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(spLegGeo, walnutMat);
    leg.position.set(lx, (spiceTableH - 0.02) * 0.5, lz);
    leg.castShadow = true;
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.048, 0.055, 10)), brassMat);
    foot.position.set(lx, 0.028, lz);
    spiceGroup.add(leg, foot);
  });

  // 一体化包角垂褶雪瓷棉麻桌布（单张连续高密网格沿桌沿 0.032m 圆角自然包裹垂落，四角柔褶绝不开裂！）
  const clothTex = createTableclothTex(THREE, tracker);
  const clothMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: clothTex,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const drapedClothGeo = tracker.geo(new THREE.PlaneGeometry(2.36, 1.50, 44, 30));
  drapedClothGeo.rotateX(-Math.PI * 0.5);
  const dcPos = drapedClothGeo.attributes.position;
  const clothHx = 0.90;
  const clothHz = 0.47;
  const clothTopY = spiceTableH + 0.035;
  const rEdge = 0.032;
  const arcLen = rEdge * Math.PI * 0.5;
  for (let i = 0; i < dcPos.count; i++) {
    const x = dcPos.getX(i);
    const z = dcPos.getZ(i);
    const ox = Math.max(0, Math.abs(x) - clothHx);
    const oz = Math.max(0, Math.abs(z) - clothHz);
    const overhang = Math.hypot(ox, oz);
    if (overhang <= 1e-5) {
      const microCrease = Math.sin(x * 9.0) * Math.cos(z * 11.0) * 0.002;
      dcPos.setXYZ(i, x, clothTopY + microCrease, z);
    } else {
      const cx = THREE.MathUtils.clamp(x, -clothHx, clothHx);
      const cz = THREE.MathUtils.clamp(z, -clothHz, clothHz);
      const nx = (ox / overhang) * (x >= 0 ? 1 : -1);
      const nz = (oz / overhang) * (z >= 0 ? 1 : -1);
      let radialOut;
      let drop;
      if (overhang <= arcLen) {
        const theta = overhang / rEdge;
        radialOut = rEdge * Math.sin(theta);
        drop = rEdge * (1.0 - Math.cos(theta));
      } else {
        const dVert = overhang - arcLen;
        const dropFrac = Math.min(1.0, dVert / 0.22);
        const cornerFactor = (ox > 0 && oz > 0) ? Math.min(1.0, Math.min(ox, oz) / 0.14) : 0;
        const pleat = Math.sin(Math.atan2(z, x) * 18.0) * 0.015 * dropFrac
          + cornerFactor * 0.022 * dropFrac;
        radialOut = rEdge + dVert * 0.065 + pleat;
        drop = rEdge + dVert;
      }
      dcPos.setXYZ(i, cx + nx * radialOut, clothTopY - drop, cz + nz * radialOut);
    }
  }
  dcPos.needsUpdate = true;
  drapedClothGeo.computeVertexNormals();
  const drapedClothMesh = new THREE.Mesh(drapedClothGeo, clothMat);
  drapedClothMesh.castShadow = true;
  drapedClothMesh.receiveShadow = true;
  spiceGroup.add(drapedClothMesh);

  // 后排低矮橡木斜托架，让 4 只编织篮自然错落展示
  const tableY = spiceTableH + 0.04;
  const spiceTierBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.09, 0.36)), honeyOakMat);
  spiceTierBlock.position.set(0, tableY + 0.045, -0.20);
  spiceGroup.add(spiceTierBlock);

  const rattanTex = createWovenRattanTex(THREE, tracker, '#a47644', '#6d4a23', '#cba06a');
  const burlapTex = createWovenRattanTex(THREE, tracker, '#b99d73', '#8a704c', '#d8c39e');
  const rattanMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: rattanTex,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const burlapMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: burlapTex,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.01,
    side: THREE.DoubleSide,
  }));

  // 28 段高精度浅口宽编织篮 & 翻边麻袋（中空壁厚真实！）
  const shallowBasketProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.24, 0.08),
    new THREE.Vector2(0.27, 0.19),
    new THREE.Vector2(0.285, 0.23),
    new THREE.Vector2(0.26, 0.24),
    new THREE.Vector2(0.24, 0.16),
    new THREE.Vector2(0.18, 0.04),
  ];
  const sackProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.24, 0.11),
    new THREE.Vector2(0.23, 0.22),
    new THREE.Vector2(0.27, 0.26),
    new THREE.Vector2(0.25, 0.28),
    new THREE.Vector2(0.21, 0.22),
  ];
  const basketGeo = tracker.geo(new THREE.LatheGeometry(shallowBasketProfile, 28));
  const sackGeo = tracker.geo(new THREE.LatheGeometry(sackProfile, 28));
  const rimRopeGeo = tracker.geo(new THREE.TorusGeometry(0.268, 0.016, 8, 28));

  /** 构建 6 环细分高低起伏颗粒床（真实多环凹凸立体丘壑，彻底告别单环光滑塑料饼！） */
  function createOrganicPowderBed(radius, seedOffset, mat) {
    const rings = 6;
    const segs = 28;
    const positions = [0, 0, 0];
    const uvs = [0.5, 0.5];
    const indices = [];

    const evalH = (vx, vz) => {
      const rn = Math.min(1.0, Math.hypot(vx, vz) / radius);
      const dome = Math.pow(Math.max(0, 1.0 - rn * rn), 0.85) * 0.072;
      const ridge = (Math.sin(vx * 24.0 + seedOffset) * Math.cos(vz * 22.0 - seedOffset) * 0.018
        + Math.sin((vx * 1.3 - vz) * 38.0 + seedOffset * 1.9) * 0.010) * Math.max(0.18, 1.0 - rn * 0.65);
      // 靠边缘微凹收口，形成与篮壁的真实阴影暗缝！
      const rimDip = -Math.pow(rn, 4.0) * 0.024;
      return dome + ridge + rimDip;
    };

    positions[1] = evalH(0, 0);
    for (let r = 1; r <= rings; r++) {
      const frac = r / rings;
      const rad = radius * frac;
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const vx = Math.cos(a) * rad;
        const vz = Math.sin(a) * rad;
        positions.push(vx, evalH(vx, vz), vz);
        uvs.push(0.5 + (vx / (radius * 2)), 0.5 + (vz / (radius * 2)));
      }
    }
    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs;
      indices.push(0, 1 + next, 1 + s);
    }
    for (let r = 1; r < rings; r++) {
      const rowA = 1 + (r - 1) * segs;
      const rowB = 1 + r * segs;
      for (let s = 0; s < segs; s++) {
        const next = (s + 1) % segs;
        indices.push(rowA + s, rowA + next, rowB + next);
        indices.push(rowA + s, rowB + next, rowB + s);
      }
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  /** 构建精致抛光金属小勺（LatheGeometry 弧面勺斗 + 纤细带卷环柄） */
  function createMetalScoop(mat) {
    const sg = new THREE.Group();
    const bowlGeo = tracker.geo(new THREE.SphereGeometry(0.038, 12, 8, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58));
    bowlGeo.scale(1.15, 0.65, 1.45);
    const bowl = new THREE.Mesh(bowlGeo, mat);
    const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.008, 0.19, 8)), mat);
    neck.rotation.x = Math.PI * 0.5;
    neck.position.set(0, 0.016, -0.12);
    const endLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.014, 0.004, 6, 12)), mat);
    endLoop.rotation.x = Math.PI * 0.5;
    endLoop.position.set(0, 0.016, -0.22);
    sg.add(bowl, neck, endLoop);
    return sg;
  }

  const saffronPack = createGranularPowderTex(THREE, tracker, '#cf7910', '#f7c244', '#8a3908', '#331204');
  const pepperPack = createGranularPowderTex(THREE, tracker, '#981d14', '#df4c34', '#5c0c08', '#240504');
  const mintPack = createGranularPowderTex(THREE, tracker, '#3c96b8', '#9be2f7', '#1d5672', '#0d2638');
  const crystalSandPack = createGranularPowderTex(THREE, tracker, '#8ac6ec', '#e8f8ff', '#3a76b2', '#173454');

  const innerCreviceRimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26180d,
    roughness: 0.98,
    metalness: 0.0,
  }));
  const innerCreviceRimGeo = tracker.geo(new THREE.TorusGeometry(0.242, 0.014, 6, 28));

  const crystalShardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbbeeff,
    emissive: new THREE.Color(0x2898e0),
    emissiveIntensity: 0.34,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.90,
  }));
  const saffronThreadMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 }));
  const mintLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4ca6be, roughness: 0.76, side: THREE.DoubleSide }));
  const starAniseMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4a2210, roughness: 0.84 }));

  const basketContents = [
    { x: -0.58, y: tableY + 0.09, z: -0.18, isSack: false, kind: 'crystal', tiltX: 0.14, scoop: 'silver' },
    { x: 0.00, y: tableY + 0.09, z: -0.20, isSack: true, kind: 'saffron', tiltX: 0.12, scoop: 'brass' },
    { x: 0.58, y: tableY + 0.09, z: -0.18, isSack: false, kind: 'mint', tiltX: 0.14, scoop: null },
    { x: -0.34, y: tableY, z: 0.19, isSack: true, kind: 'pepper', tiltX: 0.08, scoop: null },
  ];

  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));
  const dryLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.062, 0.038));
  const threadGeo = tracker.geo(new THREE.CylinderGeometry(0.0035, 0.0035, 0.060, 5));
  const clodGeo = tracker.geo(new THREE.DodecahedronGeometry(0.022, 0));

  basketContents.forEach((bc, bi) => {
    const bg = new THREE.Group();
    bg.position.set(bc.x, bc.y, bc.z);
    bg.rotation.x = bc.tiltX;

    const vessel = new THREE.Mesh(bc.isSack ? sackGeo : basketGeo, bc.isSack ? burlapMat : rattanMat);
    vessel.castShadow = true;
    vessel.receiveShadow = true;
    const rimRope = new THREE.Mesh(rimRopeGeo, bc.isSack ? walnutMat : honeyOakMat);
    rimRope.rotation.x = Math.PI * 0.5;
    rimRope.position.y = bc.isSack ? 0.255 : 0.225;
    // 篮口内侧暗缝遮蔽圈（加强香料堆与藤篮内壁的暗缝对比层次！）
    const innerCrevice = new THREE.Mesh(innerCreviceRimGeo, innerCreviceRimMat);
    innerCrevice.rotation.x = Math.PI * 0.5;
    innerCrevice.position.y = 0.196;
    bg.add(vessel, rimRope, innerCrevice);

    const bedPack = bc.kind === 'crystal'
      ? crystalSandPack
      : bc.kind === 'saffron'
        ? saffronPack
        : bc.kind === 'mint'
          ? mintPack
          : pepperPack;
    const bedMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: bedPack.map,
      bumpMap: bedPack.bumpMap,
      bumpScale: 0.042,
      color: 0xffffff,
      roughness: bc.kind === 'crystal' ? 0.34 : 0.94,
      metalness: bc.kind === 'crystal' ? 0.12 : 0.01,
    }));
    const bed = createOrganicPowderBed(0.24, bi * 3.7 + 1.2, bedMat);
    bed.position.y = 0.196;
    bg.add(bed);

    // 真实立体表面颗粒/晶簇/干花/星茴与香料团粒细节堆叠（彻底杜绝平滑黏土！）
    if (bc.kind === 'crystal') {
      for (let k = 0; k < 30; k++) {
        const a = k * 2.39996;
        const r = Math.sqrt((k + 0.5) / 30) * 0.20;
        const sh = new THREE.Mesh(shardGeo, crystalShardMat);
        const hSc = 0.65 + (k % 5) * 0.28;
        sh.scale.set(0.62 + (k % 3) * 0.18, hSc, 0.62 + ((k + 1) % 3) * 0.18);
        sh.position.set(Math.cos(a) * r, 0.238 + Math.max(0, 1 - r / 0.22) * 0.056, Math.sin(a) * r);
        sh.rotation.set((k % 5 - 2) * 0.24, a, ((k * 3) % 5 - 2) * 0.22);
        bg.add(sh);
      }
    } else if (bc.kind === 'saffron') {
      for (let k = 0; k < 32; k++) {
        const a = k * 2.39996;
        const r = Math.sqrt((k + 0.5) / 32) * 0.20;
        const th = new THREE.Mesh(threadGeo, saffronThreadMat);
        th.position.set(Math.cos(a) * r, 0.242 + Math.max(0, 1 - r / 0.22) * 0.052, Math.sin(a) * r);
        th.rotation.set(0.75 + (k % 3) * 0.28, a, (k % 4 - 1.5) * 0.35);
        bg.add(th);
      }
      for (let c = 0; c < 10; c++) {
        const a = c * 2.39996 + 0.4;
        const r = 0.04 + (c % 4) * 0.042;
        const cl = new THREE.Mesh(clodGeo, bedMat);
        cl.scale.set(1.1, 0.65, 0.9);
        cl.position.set(Math.cos(a) * r, 0.235 + (1 - r / 0.22) * 0.04, Math.sin(a) * r);
        bg.add(cl);
      }
    } else if (bc.kind === 'mint') {
      for (let k = 0; k < 30; k++) {
        const a = k * 2.39996;
        const r = Math.sqrt((k + 0.5) / 30) * 0.21;
        const lf = new THREE.Mesh(dryLeafGeo, mintLeafMat);
        lf.position.set(Math.cos(a) * r, 0.238 + Math.max(0, 1 - r / 0.22) * 0.055, Math.sin(a) * r);
        lf.rotation.set(-Math.PI * 0.36 + (k % 3 - 1) * 0.26, a, (k % 4 - 1.5) * 0.22);
        bg.add(lf);
      }
    } else {
      // 八角星茴果、肉桂卷与粗砾香料团粒立体点缀
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + 0.3;
        const r = 0.04 + (k % 4) * 0.045;
        const pod = new THREE.Mesh(k % 2 === 0 ? shardGeo : clodGeo, starAniseMat);
        pod.scale.set(1.15, 0.52, 1.15);
        pod.position.set(Math.cos(a) * r, 0.244 + (1 - r / 0.22) * 0.044, Math.sin(a) * r);
        pod.rotation.set((k % 3) * 0.2, a, 0);
        bg.add(pod);
      }
    }

    // 抛光金属小勺优雅斜倚篮沿
    if (bc.scoop) {
      const scoop = createMetalScoop(bc.scoop === 'silver' ? pewterSilverMat : brassMat);
      scoop.position.set(0.08, 0.265, 0.06);
      scoop.rotation.set(-0.32, 0.55, 0.16);
      bg.add(scoop);
    }

    spiceGroup.add(bg);
  });

  // 前景香料篮木雕价目立牌已按全局无字无牌规范移除（保留全部香料筐、碎晶、金属小勺与 [E] 交互）

  /* ==========================================================================
   * 【三】英雄道具组 C：精致羊皮卷轴与精装典籍书案（x: +2.36, z: +2.46, ry: -0.22）
   *   紧凑精巧（宽 1.54m，与诺艾儿双靴拉开 +60px 黄金留白并与西侧香料摊对称！），卷轴带木轴丝带蜡封与烫金书脊！
   * ========================================================================== */
  const scrollTableGroup = new THREE.Group();
  scrollTableGroup.name = 'market_hero_scroll_stall';
  scrollTableGroup.position.set(2.36, 0, 2.46);
  scrollTableGroup.rotation.y = -0.22;
  group.add(scrollTableGroup);

  scrollTableGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.94, d: 1.16, opacity: 0.44, shape: 'rect' })
  );

  // 1. 实木雕花四腿长摊桌 + 皇家蓝金边绒布桌旗
  const stTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.060, 0.80)), honeyOakMat);
  stTop.position.set(0, 0.74, 0);
  stTop.castShadow = true;
  stTop.receiveShadow = true;
  const stApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.095, 0.68)), walnutMat);
  stApron.position.set(0, 0.665, 0);
  const stRunner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.016, 0.86)), royalVelvetMat);
  stRunner.position.set(0, 0.778, 0);
  const stRunnerTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.010, 0.82)), brassMat);
  stRunnerTrim.position.set(0, 0.774, 0);
  scrollTableGroup.add(stTop, stApron, stRunner, stRunnerTrim);

  const tableLegGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.042, 0.72, 10));
  [[-0.68, -0.30], [0.68, -0.30], [-0.68, 0.30], [0.68, 0.30]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tableLegGeo, walnutMat);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    const brassFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.046, 0.055, 10)), brassMat);
    brassFoot.position.set(lx, 0.028, lz);
    scrollTableGroup.add(leg, brassFoot);
  });
  const lowerRack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.038, 0.52)), walnutMat);
  lowerRack.position.set(0, 0.21, 0);
  scrollTableGroup.add(lowerRack);

  // 2. 精致束丝带火漆羊皮卷轴架（5 卷错落带木轴芯棒、金端珠、双圈绸带、垂尾与红蜡封，告别白保龄球瓶！）
  const scrollRack = new THREE.Group();
  scrollRack.position.set(-0.46, 0.775, 0.02);
  const cradleBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.032, 0.40)), walnutMat);
  cradleBase.position.y = 0.016;
  [-0.20, 0.20].forEach((cx) => {
    const side = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.16, 0.38)), walnutMat);
    side.position.set(cx, 0.09, 0);
    const barGold = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), brassMat);
    barGold.position.set(cx, 0.175, 0.17);
    scrollRack.add(side, barGold);
  });
  scrollRack.add(cradleBase);

  function createDetailedScroll(len, rad, ribbonMat) {
    const sg = new THREE.Group();
    // 做旧羊皮卷筒本体
    const paper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad, rad, len, 14)), parchmentMat);
    // 内穿深胡桃木卷轴芯棒 + 两端车削鎏金端珠
    const coreRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad * 0.36, rad * 0.36, len + 0.12, 10)), walnutMat);
    const finialT = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(rad * 0.68, 10, 8)), brassMat);
    finialT.position.y = (len + 0.12) * 0.5;
    const finialB = finialT.clone();
    finialB.position.y = -(len + 0.12) * 0.5;
    // 双圈绸缎丝带 + 飘垂丝带尾 + 立体凸起鲜红皇家火漆印章
    const bandA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad + 0.004, rad + 0.004, 0.032, 14)), ribbonMat);
    const bandTrim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad + 0.005, rad + 0.005, 0.008, 14)), brassMat);
    bandTrim.position.y = 0.014;
    const tailL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.075, 0.004)), ribbonMat);
    tailL.position.set(0.012, -0.04, rad + 0.008);
    tailL.rotation.z = 0.24;
    const tailR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.068, 0.004)), ribbonMat);
    tailR.position.set(-0.012, -0.036, rad + 0.008);
    tailR.rotation.z = -0.26;
    const seal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.012, 12)), waxRedMat);
    seal.rotation.x = Math.PI * 0.5;
    seal.position.set(0, 0, rad + 0.007);
    sg.add(paper, coreRod, finialT, finialB, bandA, bandTrim, tailL, tailR, seal);
    return sg;
  }

  const scrollStackSpecs = [
    { x: -0.105, y: 0.064, z: 0.00, len: 0.42, r: 0.032, ry: 0.04, rib: ribbonBlueMat },
    { x: 0.00, y: 0.064, z: 0.01, len: 0.44, r: 0.034, ry: -0.03, rib: waxRedMat },
    { x: 0.108, y: 0.064, z: -0.01, len: 0.40, r: 0.031, ry: 0.05, rib: ribbonBlueMat },
    { x: -0.055, y: 0.124, z: 0.01, len: 0.43, r: 0.032, ry: -0.05, rib: waxRedMat },
    { x: 0.058, y: 0.124, z: -0.01, len: 0.41, r: 0.031, ry: 0.06, rib: ribbonBlueMat },
  ];
  scrollStackSpecs.forEach((ss) => {
    const scr = createDetailedScroll(ss.len, ss.r, ss.rib);
    scr.rotation.x = Math.PI * 0.5;
    scr.rotation.z = ss.ry;
    scr.position.set(ss.x, ss.y, ss.z);
    scrollRack.add(scr);
  });
  scrollTableGroup.add(scrollRack);

  // 3. 摊开的高清《王都魔导材料旬报》羊皮卷 + 黄铜镇纸
  const ledgerTex = createScrollLedgerTex(THREE, tracker, H);
  const ledgerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ledgerTex,
    emissiveMap: ledgerTex,
    emissive: new THREE.Color(0xffe8b0),
    emissiveIntensity: 0.10,
    roughness: 0.74,
  }));
  const openLedger = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.44, 0.30)), ledgerMat);
  openLedger.rotation.x = -Math.PI * 0.5;
  openLedger.position.set(0.05, 0.792, 0.04);
  const ledgerRollL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.017, 0.31, 10)), parchmentMat);
  ledgerRollL.rotation.x = Math.PI * 0.5;
  ledgerRollL.position.set(-0.17, 0.802, 0.04);
  const ledgerRollR = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.017, 0.31, 10)), parchmentMat);
  ledgerRollR.rotation.x = Math.PI * 0.5;
  ledgerRollR.position.set(0.27, 0.802, 0.04);
  scrollTableGroup.add(openLedger, ledgerRollL, ledgerRollR);

  // 4. 精雕立体精装魔导典籍叠堆（弧形书脊 + 4 道烫金筋带 + 金属护角 + 垂落红丝绸书签带！）
  const bookStackGroup = new THREE.Group();
  bookStackGroup.position.set(0.52, 0.775, -0.02);
  bookStackGroup.rotation.y = -0.32;

  const bookCovers = [0x1b3a78, 0x6b1d2e, 0x1e4d42, 0x4b2f1f];
  const pageBlockMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4e8ce, roughness: 0.88 }));
  let stackY = 0;
  [
    { w: 0.24, d: 0.32, h: 0.054, ry: 0.04 },
    { w: 0.22, d: 0.30, h: 0.048, ry: -0.10 },
    { w: 0.20, d: 0.28, h: 0.044, ry: 0.08 },
    { w: 0.19, d: 0.26, h: 0.040, ry: -0.04 },
  ].forEach((bk, bi) => {
    const bg = new THREE.Group();
    bg.position.set(0, stackY + bk.h * 0.5, 0);
    bg.rotation.y = bk.ry;
    const covMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: bookCovers[bi % bookCovers.length],
      roughness: 0.62,
      metalness: 0.08,
    }));
    // 上下精装皮面 + 内夹发黄纸页块
    const coverTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bk.w, 0.008, bk.d)), covMat);
    coverTop.position.y = bk.h * 0.5 - 0.004;
    const coverBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bk.w, 0.008, bk.d)), covMat);
    coverBot.position.y = -bk.h * 0.5 + 0.004;
    const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bk.w - 0.014, bk.h - 0.014, bk.d - 0.016)), pageBlockMat);
    pages.position.x = 0.004;
    // 立体半圆弧形精装书脊 + 4 道凸起烫金脊筋带
    const spine = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(bk.h * 0.52, bk.h * 0.52, bk.d, 10, 1, false, 0, Math.PI)),
      covMat
    );
    spine.rotation.x = Math.PI * 0.5;
    spine.rotation.z = Math.PI;
    spine.position.x = -bk.w * 0.5 + 0.004;
    bg.add(coverTop, coverBot, pages, spine);

    for (let rib = -1.5; rib <= 1.5; rib += 1.0) {
      const band = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(bk.h * 0.54, 0.0045, 6, 12, Math.PI)),
        brassMat
      );
      band.rotation.z = Math.PI * 0.5;
      band.position.set(-bk.w * 0.5 + 0.003, 0, rib * (bk.d * 0.22));
      bg.add(band);
    }

    // 顶册增加黄铜护角与飘垂红绸书签带
    if (bi === 3) {
      const bookmarkRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.020, 0.004, 0.14)), waxRedMat);
      bookmarkRibbon.position.set(0.02, 0.0, bk.d * 0.5 + 0.04);
      bookmarkRibbon.rotation.x = 0.45;
      bg.add(bookmarkRibbon);
    }
    bookStackGroup.add(bg);
    stackY += bk.h;
  });
  scrollTableGroup.add(bookStackGroup);

  // 卷轴桌前缘招牌框与东侧王都商会带字支架行情立牌（未绑定独立 [E] 交互）均已按全局无字无招牌规范彻底移除

  /* ==========================================================================
   * 【五】精简市集雕花灯柱（彻底删除喷泉前、炼金柜旁、告示牌旁 3 根冗余黑杆！仅留远西 1 座）
   *       + 3 座街角雪瓷花槽 + 东段市集小景
   * ========================================================================== */
  const carvedLanternSpecs = [
    { x: -14.85, z: 2.75, style: 'standing', height: 2.75, ry: 0.0, tag: 'west' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.26, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < carvedLanternSpecs.length; i++) {
    const spec = carvedLanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xf2c068,
      ironColor: 0x1c2330,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 1.0,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    post.traverse((ch) => {
      if (ch && ch.isMesh && ch.material && ch.material.isMeshBasicMaterial) {
        ch.material.toneMapped = true;
        ch.material.color.setHex(0xfff1c4);
      }
    });
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffd07a,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(spec.x, 0.015, spec.z);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: i * 1.48, tag: spec.tag });
  }

  // 3 座街角雪瓷镶金花槽（全面升级为起伏暗土 + 纯绿体积叶团 + 真实 3D 立体绣球/玫瑰花序 + 贴沿自然收尖 3D 叶脉常春藤！）
  function mergePropBotanicalGeos(parts) {
    let totalVerts = 0;
    let totalIdx = 0;
    for (let i = 0; i < parts.length; i++) {
      const g = parts[i];
      totalVerts += g.attributes.position.count;
      totalIdx += g.index ? g.index.count : g.attributes.position.count;
    }
    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = new Float32Array(totalVerts * 2);
    const colArr = new Float32Array(totalVerts * 3);
    const idxArr = totalVerts > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx);
    let vOff = 0;
    let iOff = 0;
    for (let i = 0; i < parts.length; i++) {
      const g = parts[i];
      if (!g.attributes.normal) g.computeVertexNormals();
      const p = g.attributes.position;
      const n = g.attributes.normal;
      const u = g.attributes.uv;
      const c = g.attributes.color;
      const cnt = p.count;
      for (let v = 0; v < cnt; v++) {
        const o3 = (vOff + v) * 3;
        const o2 = (vOff + v) * 2;
        posArr[o3] = p.getX(v);
        posArr[o3 + 1] = p.getY(v);
        posArr[o3 + 2] = p.getZ(v);
        normArr[o3] = n ? n.getX(v) : 0;
        normArr[o3 + 1] = n ? n.getY(v) : 1;
        normArr[o3 + 2] = n ? n.getZ(v) : 0;
        uvArr[o2] = u ? u.getX(v) : 0.5;
        uvArr[o2 + 1] = u ? u.getY(v) : 0.5;
        colArr[o3] = c ? c.getX(v) : 1;
        colArr[o3 + 1] = c ? c.getY(v) : 1;
        colArr[o3 + 2] = c ? c.getZ(v) : 1;
      }
      if (g.index) {
        const src = g.index.array;
        for (let k = 0; k < src.length; k++) idxArr[iOff++] = src[k] + vOff;
      } else {
        for (let k = 0; k < cnt; k++) idxArr[iOff++] = k + vOff;
      }
      vOff += cnt;
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    merged.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    merged.setIndex(new THREE.BufferAttribute(idxArr, 1));
    return merged;
  }

  function tintPropGeo(geo, hex, yBoost = 0.14) {
    const col = new THREE.Color(hex);
    const p = geo.attributes.position;
    const cArr = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const mul = 0.94 + Math.min(0.20, Math.max(0, p.getY(i)) * yBoost);
      cArr[i * 3] = Math.min(1, col.r * mul);
      cArr[i * 3 + 1] = Math.min(1, col.g * mul);
      cArr[i * 3 + 2] = Math.min(1, col.b * mul);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
    return geo;
  }

  function makePropVeinedLeaf(len, wid, hex) {
    const pos = new Float32Array([
      0, 0, 0,
      -wid * 0.44, 0.007, len * 0.28,
      0, -0.005, len * 0.38,
      wid * 0.44, 0.007, len * 0.28,
      -wid * 0.34, 0.003, len * 0.72,
      0, -0.007, len * 0.74,
      wid * 0.34, 0.003, len * 0.72,
      0, -0.018, len,
    ]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 6, 2, 6, 3, 4, 7, 5, 5, 7, 6]);
    g.computeVertexNormals();
    const base = new THREE.Color(hex);
    const vein = base.clone().offsetHSL(0.014, 0.04, 0.10);
    const cArr = new Float32Array(24);
    for (let i = 0; i < 8; i++) {
      const cc = (i === 2 || i === 5) ? vein : base;
      cArr[i * 3] = cc.r;
      cArr[i * 3 + 1] = cc.g;
      cArr[i * 3 + 2] = cc.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
    return g;
  }

  function addPorcelainPlanterTrough(x, z, ry, style, vineStyle, seed, baseY = 0) {
    const pg = new THREE.Group();
    pg.position.set(x, baseY, z);
    pg.rotation.y = ry;

    // 精雕古典枫丹风雪瓷花槽（阶梯底脚 + 角壁柱 + 凹面浮雕框板与鎏金星花 + 双阶倒角压顶檐口，告别光面大方盒！）
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.065, 0.52)), porcelainMat);
    plinth.position.y = 0.032;
    plinth.receiveShadow = true;
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.34, 0.28, 0.44)), porcelainMat);
    base.position.y = 0.20;
    base.castShadow = true;
    base.receiveShadow = true;
    const rimSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.030, 0.50)), brassMat);
    rimSub.position.y = 0.34;
    const rim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.055, 0.56)), porcelainMat);
    rim.position.y = 0.375;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.39, 0.024, 0.48)), brassMat);
    goldBand.position.y = 0.072;
    [-0.64, 0.0, 0.64].forEach((px) => {
      const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.28, 0.48)), porcelainMat);
      pil.position.set(px, 0.20, 0);
      pg.add(pil);
    });
    [-0.32, 0.32].forEach((px) => {
      [-0.225, 0.225].forEach((pz) => {
        const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.16, 0.022)), royalVelvetMat);
        panel.position.set(px, 0.20, pz);
        const ros = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.030, 0)), brassMat);
        ros.position.set(px, 0.20, pz + (pz > 0 ? 0.016 : -0.016));
        pg.add(panel, ros);
      });
    });
    pg.add(plinth, rimSub);

    // 填满槽口 100% 的起伏松软暗褐培养土丘（零空洞、零平盖！）
    const soilGeo = tracker.geo(new THREE.BoxGeometry(1.32, 0.09, 0.42, 10, 1, 4));
    const sp = soilGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      if (sp.getY(i) > 0) {
        const sx = sp.getX(i);
        const sz = sp.getZ(i);
        const mound = Math.max(0, 1 - (sx * sx) / 0.56 - (sz * sz) / 0.065) * 0.055;
        sp.setY(i, 0.045 + mound + Math.sin(sx * 9 + seed) * 0.012);
      }
    }
    soilGeo.computeVertexNormals();
    const soil = new THREE.Mesh(
      soilGeo,
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x322115, roughness: 0.96 }))
    );
    soil.position.y = 0.35;

    // 1. 纯绿锯齿体积多层叶丛（采用 oak 真实锯齿叶贴图 + 3D 核心 + 掠角渐隐，彻底杜绝波点纸帽！）
    const isFrost = style === 'frostBloom';
    const foliageBase = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'oak',
      width: 1.24,
      height: 0.42,
      depth: 0.44,
      layers: 7,
      color: isFrost ? 0xd9f0e4 : 0xe4f2d8,
      seed,
      swayAmp: 0.030,
      withShadow: false,
    });
    foliageBase.position.set(0, 0.36, 0);

    // 2. 真实 3D 立体碗状玫瑰 / 霜蓝绣球花序 + 竖向薰衣草花穗 + 贴沿自然垂落 3D 常春藤叶脉蔓（零悬浮绿帘！）
    const swayTop = new THREE.Group();
    swayTop.position.set(0, 0.38, 0);
    const blossomParts = [];
    const ivyParts = [];
    const dummy = new THREE.Object3D();
    const upV = new THREE.Vector3(0, 1, 0);
    const dirV = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const palette = isFrost
      ? [0x60a5fa, 0x93c5fd, 0x818cf8, 0xdbeafe, 0x7dd3fc]
      : [0xf472b6, 0xe11d48, 0xfda4af, 0xffe4e6, 0xfb7185];

    // 9 朵错落分布的 3D 多瓣花簇（霜蓝绣球花球或分层碗状玫瑰）
    for (let i = 0; i < 9; i++) {
      const u = (i / 8) - 0.5;
      const fx = u * 1.06 + Math.sin(i * 2.1 + seed) * 0.04;
      const fy = 0.22 + (1 - Math.abs(u) * 1.35) * 0.14 + (i % 2) * 0.045;
      const fz = ((i % 3) - 1) * 0.11;
      dirV.set(u * 0.4, 0.9, fz * 1.1).normalize();
      q.setFromUnitVectors(upV, dirV);
      dummy.position.set(fx, fy, fz);
      dummy.quaternion.copy(q);
      dummy.scale.setScalar(0.92 + (i % 3) * 0.10);
      dummy.updateMatrix();

      if (isFrost) {
        const uR = 0.115;
        for (let fl = 0; fl < 9; fl++) {
          const frac = (fl + 0.5) / 9;
          const uy = 0.28 + (1 - frac) * 0.70;
          const spR = Math.sqrt(Math.max(0, 1 - uy * uy));
          const th = fl * 2.39996 + i * 1.3;
          const fd = new THREE.Vector3(spR * Math.cos(th), uy, spR * Math.sin(th)).normalize();
          const fm = new THREE.Matrix4().compose(
            fd.clone().multiplyScalar(uR * 0.80),
            new THREE.Quaternion().setFromUnitVectors(upV, fd),
            new THREE.Vector3(1, 1, 1)
          ).premultiply(dummy.matrix);
          const fCol = new THREE.Color(palette[(fl + i) % palette.length]);
          const pR = uR * 0.44;
          for (let p = 0; p < 4; p++) {
            const pg2 = new THREE.BufferGeometry();
            pg2.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
              0, 0, 0, -pR * 0.36, pR * 0.15, pR * 0.52, 0, pR * 0.22, pR, pR * 0.36, pR * 0.15, pR * 0.52,
            ]), 3));
            pg2.setIndex([0, 1, 2, 0, 2, 3]);
            pg2.rotateY((p / 4) * Math.PI * 2 + fl * 0.3);
            pg2.applyMatrix4(fm);
            pg2.computeVertexNormals();
            const ca = new Float32Array(12);
            for (let v = 0; v < 4; v++) {
              ca[v * 3] = fCol.r;
              ca[v * 3 + 1] = fCol.g;
              ca[v * 3 + 2] = fCol.b;
            }
            pg2.setAttribute('color', new THREE.BufferAttribute(ca, 3));
            blossomParts.push(pg2);
          }
        }
      } else {
        const rRad = 0.088;
        const cOut = new THREE.Color(palette[i % palette.length]);
        const cIn = new THREE.Color(palette[(i + 1) % palette.length]);
        for (let k = 0; k < 5; k++) {
          [
            [rRad, rRad * 0.84, rRad * 0.36, 0.24, (k / 5) * Math.PI * 2, 0.0, cOut],
            [rRad * 0.68, rRad * 0.62, rRad * 0.32, 0.58, (k / 5) * Math.PI * 2 + 0.62, rRad * 0.10, cIn],
          ].forEach(([pl, pw, cy, tl, yw, ly, col]) => {
            const pg2 = new THREE.BufferGeometry();
            pg2.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
              0, 0, 0, -pw * 0.48, cy * 0.55, pl * 0.45, 0, cy * 0.25, pl * 0.5, pw * 0.48, cy * 0.55, pl * 0.45,
              -pw * 0.36, cy * 0.90, pl * 0.88, 0, cy * 0.78, pl, pw * 0.36, cy * 0.90, pl * 0.88,
            ]), 3));
            pg2.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 6, 2, 6, 3]);
            pg2.rotateX(-tl);
            pg2.translate(0, ly, 0);
            pg2.rotateY(yw);
            pg2.applyMatrix4(dummy.matrix);
            pg2.computeVertexNormals();
            const ca = new Float32Array(21);
            for (let v = 0; v < 7; v++) {
              ca[v * 3] = col.r;
              ca[v * 3 + 1] = col.g;
              ca[v * 3 + 2] = col.b;
            }
            pg2.setAttribute('color', new THREE.BufferAttribute(ca, 3));
            blossomParts.push(pg2);
          });
        }
        const core = new THREE.OctahedronGeometry(rRad * 0.22, 0);
        core.translate(0, rRad * 0.22, 0);
        core.applyMatrix4(dummy.matrix);
        tintPropGeo(core, 0xfef08a, 0.1);
        blossomParts.push(core);
      }
    }

    // 5 条紧密贴合花槽雪瓷前缘弧落的自然收尖 3D 常春藤叶脉蔓
    const ivyHexes = [0x295932, 0x3b7642, 0x4f8e4d, 0x629f58];
    for (let v = 0; v < 5; v++) {
      const vx = -0.50 + v * 0.25;
      const drop = 0.26 + (v % 2 === 0 ? 0.08 : 0.02);
      const swayX = (v % 2 === 0 ? 1 : -1) * 0.045;
      const vCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(vx, 0.045, 0.12),
        new THREE.Vector3(vx, 0.068, 0.294),
        new THREE.Vector3(vx + swayX, -drop * 0.34, 0.284),
        new THREE.Vector3(vx - swayX * 0.5, -drop * 0.70, 0.270),
        new THREE.Vector3(vx + swayX * 0.3, -drop, 0.260),
      ]);
      const tGeo = new THREE.TubeGeometry(vCurve, 10, 1.0, 5, false);
      const tPos = tGeo.attributes.position;
      const cPt = new THREE.Vector3();
      const vv = new THREE.Vector3();
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        vCurve.getPointAt(t, cPt);
        const r = THREE.MathUtils.lerp(0.0075, 0.0022, t);
        for (let j = 0; j <= 5; j++) {
          const idx = i * 6 + j;
          vv.fromBufferAttribute(tPos, idx).sub(cPt).multiplyScalar(r).add(cPt);
          tPos.setXYZ(idx, vv.x, vv.y, vv.z);
        }
      }
      tPos.needsUpdate = true;
      tGeo.computeVertexNormals();
      tintPropGeo(tGeo, 0x2e5930, 0.1);
      ivyParts.push(tGeo);

      for (let lf = 1; lf <= 8; lf++) {
        const lt = lf / 8.5;
        const lp = vCurve.getPointAt(lt);
        const side = lf % 2 === 0 ? 1 : -1;
        const fade = 1.0 - lt * 0.38;
        const leaf = makePropVeinedLeaf(0.078 * fade, 0.064 * fade, ivyHexes[(v + lf) % ivyHexes.length]);
        dummy.position.set(lp.x + side * 0.016, lp.y, lp.z + 0.012);
        dummy.rotation.set(0.62 + lt * 0.28, side * 0.56, side * 0.20);
        dummy.scale.setScalar(1.0);
        dummy.updateMatrix();
        leaf.applyMatrix4(dummy.matrix);
        ivyParts.push(leaf);
      }
    }

    const blossomGeo = tracker.geo(mergePropBotanicalGeos(blossomParts));
    const blossomMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.58,
      metalness: 0.02,
    }));
    if (typeof H.injectGrazingFadeFoliageShader === 'function') {
      H.injectGrazingFadeFoliageShader(blossomMat, {
        grazingFade: false,
        doubleSideSphericalNormal: true,
        sssColor: isFrost ? 0xcbeeff : 0xffd2de,
        sssStrength: 0.30,
        cacheTag: 'props_trough_blossom',
      });
    }
    const blossomMesh = new THREE.Mesh(blossomGeo, blossomMat);
    blossomMesh.castShadow = true;

    const ivyGeo = tracker.geo(mergePropBotanicalGeos(ivyParts));
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(ivyGeo, { x: 0, y: 0.0, z: 0.10 }, { upBias: 0.24, innerAO: 0.78, outerAO: 1.04 });
    }
    const ivyMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.72,
      metalness: 0.02,
    }));
    if (typeof H.injectGrazingFadeFoliageShader === 'function') {
      H.injectGrazingFadeFoliageShader(ivyMat, {
        grazingFade: false,
        doubleSideSphericalNormal: true,
        sssColor: 0x9ed88c,
        sssStrength: 0.26,
        cacheTag: 'props_trough_ivy',
      });
    }
    const ivyMesh = new THREE.Mesh(ivyGeo, ivyMat);
    swayTop.add(blossomMesh, ivyMesh);

    pg.add(
      base,
      rim,
      goldBand,
      soil,
      foliageBase,
      swayTop,
      H.createContactShadowDecal(tracker, { w: 1.62, d: 0.70, opacity: 0.38, shape: 'rect' })
    );
    foliageItems.push(foliageBase, {
      update(elapsed = 0, env = null) {
        const w = env && typeof env.windStrength === 'number' ? env.windStrength : 0.32;
        swayTop.rotation.z = Math.sin(elapsed * 1.45 + seed * 0.6) * (0.010 + w * 0.020);
      },
    });
    group.add(pg);
  }

  addPorcelainPlanterTrough(-9.25, -5.85, 0.0, 'frostBloom', 'ivy', 81, 0.12);
  addPorcelainPlanterTrough(9.15, 2.58, -0.06, 'rose', 'ivy', 97, 0);
  addPorcelainPlanterTrough(-16.55, 2.58, 0.05, 'rose', 'ivy', 113, 0);

  // 东段商道补充生活小景（香料麻袋与精雕木框板条羊皮卷货箱，告别裸立方体！）
  const eastCrateVignette = new THREE.Group();
  eastCrateVignette.position.set(15.35, 0, 2.52);
  eastCrateVignette.rotation.y = -0.18;
  const ecCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.40, 0.48)), walnutMat);
  ecCore.position.y = 0.22;
  ecCore.castShadow = true;
  ecCore.receiveShadow = true;
  const ecLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.036, 0.56)), honeyOakMat);
  ecLid.position.y = 0.435;
  ecLid.receiveShadow = true;
  [[-0.35, -0.24], [0.35, -0.24], [-0.35, 0.24], [0.35, 0.24]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.42, 0.055)), honeyOakMat);
    post.position.set(px, 0.21, pz);
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.066, 0.030, 0.066)), bronzeMat);
    strap.position.set(px, 0.11, pz);
    const strapT = strap.clone();
    strapT.position.y = 0.35;
    eastCrateVignette.add(post, strap, strapT);
  });
  [-0.25, 0.25].forEach((fz) => {
    [0.12, 0.24, 0.36].forEach((sy) => {
      const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.045, 0.020)), honeyOakMat);
      slat.position.set(0, sy, fz);
      eastCrateVignette.add(slat);
    });
  });
  const ecSack = new THREE.Mesh(sackGeo, burlapMat);
  ecSack.position.set(0.62, 0.0, 0.04);
  ecSack.scale.setScalar(1.05);
  const ecSpiceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: saffronPack.map,
    bumpMap: saffronPack.bumpMap,
    bumpScale: 0.036,
    color: 0xffffff,
    roughness: 0.92,
  }));
  const ecSpice = createOrganicPowderBed(0.24, 7.1, ecSpiceMat);
  ecSpice.position.set(0.62, 0.21, 0.04);
  const ecScroll = createDetailedScroll(0.42, 0.034, ribbonBlueMat);
  ecScroll.rotation.z = Math.PI * 0.5;
  ecScroll.position.set(0, 0.486, 0);
  eastCrateVignette.add(
    ecCore,
    ecLid,
    ecSack,
    ecSpice,
    ecScroll,
    H.createContactShadowDecal(tracker, { w: 1.68, d: 0.88, opacity: 0.38, shape: 'oval' })
  );
  group.add(eastCrateVignette);

  /* ==========================================================================
   * 【六】克制干净的路面自然细碎石粒与喷泉边细瓣（彻底清零地上散乱硬白纸片与平贴红叶贴纸！）
   * ========================================================================== */
  const scatterSpecs = [
    // 沿南侧道牙石缝自然点缀的柔和淡灰细石粒
    { x: -8.6, z: 2.98, opts: { type: 'pebbles', count: 16, width: 9.2, depth: 0.36, scale: 0.66, color: 0x8a97ab, seed: 511 } },
    { x: 9.4, z: 2.98, opts: { type: 'pebbles', count: 16, width: 9.2, depth: 0.36, scale: 0.66, color: 0x8a97ab, seed: 513 } },
    // 星辉喷泉外缘极细微的轻盈花瓣（同步喷泉新坐标）
    { x: -4.00, z: -1.55, opts: { type: 'petals', count: 12, radius: 1.25, scale: 0.78, seed: 521 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  /* ==========================================================================
   * 【七】R8 完整保留 3 处贴合原著王都采买日常的克制轻小说 [E] 微交互
   * ========================================================================== */
  const fxState = {
    apothecaryTimer: 0,
    apothecaryTotal: 4.0,
    apothecaryIdx: 0,

    spiceTimer: 0,
    spiceTotal: 3.8,
    spiceIdx: 0,

    scrollTimer: 0,
    scrollTotal: 4.0,
    scrollIdx: 0,
  };

  const apothecaryLines = [
    '「三阶冰晶溶露，市价十二银币」。瓶壁透出干净的浅蓝色微光，纯度倒还扎实——至少比公爵府外头那几家专宰贵族的药铺实在多了。',
    '黄铜天平的指针晃了两下才停稳。右盘压着半钱重的星砂砝码，左盘那枚碎冰晶在晨光里折射出细碎蓝斑，拿来校对基础魔导具正合手。',
    '木盒里整整齐齐码着五枚铜砝码，边角已被掌柜摸得发亮。做正经生意的摊主通常会在秤盘底下擦得很干净，这家大概可以记进采买清单里。',
    '紫罗兰色的安神剂闻着带一点冷松香。若是装两小瓶带回阿斯拉宿舍，夜里看书困了滴在手帕上……算了，还是早点睡觉比较划算。',
  ];

  const spiceLines = [
    '编织藤筐里堆满细碎的极北苍晶与番红花丝，晨风里飘来一阵淡淡辛香。木雕价牌刻得方方正正，摊主倒是讲究人。',
    '最靠边那筐浅蓝色的干叶标着「北境霜薄荷」。凑近一闻，凉意顺着鼻尖直冲脑门——用来配热红茶或者醒神点心，比学院的苦药水讨喜多了。',
    '小金属勺斜倚在番红花与碎晶之间，掌柜给路过的女仆舀了一小撮试香。……悄悄买半袋霜薄荷寄回维斯特利亚，厨房大概会高兴吧。',
    '桌布角熨得服服帖帖，麻袋口卷得很仔细，生怕清晨的水汽打湿干花。王都的早市总是这样，还没到正午便飘满暖香。',
  ];

  const scrollLines = [
    '摊桌上摊着一份刚盖过火漆的《王都魔导材料旬报》，冰系导魔银丝的价格比上月回落了两成。抄在随身笔记里，往后采购省得被人糊弄。',
    '卷轴架里束着蓝红丝带的羊皮卷码得齐齐整整，大多是基础法阵抄本与防潮符纸。比起学院藏书馆那些大部头，市集上的实用笔记反而更接地气。',
    '翻开压在最上头的烫金精装图鉴，书页间夹着红绸书签，页边密密麻麻记着各家工坊的成色评语——前一位翻书的客人，多半也是个精打细算的行家。',
    '东边石柱旁立着王都中央商会核准的行情立牌。逛完市场顺路去东头阿斯拉正门看看，时间应当刚好。',
  ];

  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, 0, z);
    // 永久隐藏悬浮八面体菱晶，且默认隐匿地环（仅玩家靠近 < 2.6m 才柔和淡入！）
    const ring = m.group && m.group.children && m.group.children[0];
    const gem = m.group && m.group.children && m.group.children[1];
    if (gem) {
      gem.visible = false;
      if (gem.material) gem.material.opacity = 0;
    }
    if (ring) {
      ring.visible = false;
      if (ring.material && ring.material.uniforms && ring.material.uniforms.uOpacity) {
        ring.material.uniforms.uOpacity.value = 0;
      }
    }
    group.add(m.group);
    interactMarkers.push({ marker: m, x, z });
  }
  addPropMarker(2.32, -1.08, 0x7dd3fc);
  addPropMarker(-2.45, 1.55, 0xf59e0b);
  addPropMarker(2.36, 1.62, 0xe5c16b);

  const interactables = [
    {
      id: 'market_potion_scale',
      label: '端详魔晶药剂瓶架与黄铜天平秤',
      prompt: '按 [E] 细看魔晶试剂瓶与黄铜天平秤',
      x: 2.32,
      z: -1.08,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.apothecaryTimer = fxState.apothecaryTotal;
        if (typeof playSfx === 'function') playSfx('crystal');
        scheduleEvent(0.24, () => {
          if (typeof playSfx === 'function') playSfx('chime');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.8, x: 2.25, y: 1.55, z: -1.88 });
        }
        const msg = apothecaryLines[fxState.apothecaryIdx % apothecaryLines.length];
        fxState.apothecaryIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'market_exotic_spices',
      label: '细闻异域香料编织筐',
      prompt: '按 [E] 俯身细看魔导碎晶与异域香料篮',
      x: -2.45,
      z: 1.55,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.spiceTimer = fxState.spiceTotal;
        if (typeof playSfx === 'function') playSfx('paper');
        scheduleEvent(0.22, () => {
          if (typeof playSfx === 'function') playSfx('chime');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfbbf24, intensity: 3.4, x: -2.48, y: 1.15, z: 2.22 });
        }
        const msg = spiceLines[fxState.spiceIdx % spiceLines.length];
        fxState.spiceIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'market_scroll_ledger',
      label: '翻阅羊皮卷轴与魔导材料名录',
      prompt: '按 [E] 翻看束带羊皮卷轴与精装魔导图鉴',
      x: 2.36,
      z: 1.62,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.scrollTimer = fxState.scrollTotal;
        if (typeof playSfx === 'function') playSfx('paper');
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.6, x: 2.36, y: 1.35, z: 2.46 });
        }
        const msg = scrollLines[fxState.scrollIdx % scrollLines.length];
        fxState.scrollIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【八】零 GC 每帧动态更新与资源清理
   * ========================================================================== */
  const flutterEnv = {
    windStrength: 0.3,
    rainIntensity: 0,
    duskFactor: 0,
    nightFactor: 0,
    sunFactor: 0,
    fogDensity: 0,
    lightningFlash: 0,
  };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.30;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    let apoBoost = 0;
    if (fxState.apothecaryTimer > 0) {
      fxState.apothecaryTimer = Math.max(0, fxState.apothecaryTimer - safeDt);
      apoBoost = Math.sin((1 - fxState.apothecaryTimer / fxState.apothecaryTotal) * Math.PI);
    }
    let spiceBoost = 0;
    if (fxState.spiceTimer > 0) {
      fxState.spiceTimer = Math.max(0, fxState.spiceTimer - safeDt);
      spiceBoost = Math.sin((1 - fxState.spiceTimer / fxState.spiceTotal) * Math.PI);
    }
    let scrollBoost = 0;
    if (fxState.scrollTimer > 0) {
      fxState.scrollTimer = Math.max(0, fxState.scrollTimer - safeDt);
      scrollBoost = Math.sin((1 - fxState.scrollTimer / fxState.scrollTotal) * Math.PI);
    }

    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(rainBaseRough[i], rainBaseRough[i] * 0.46, rain);
    }

    const scaleTilt = Math.sin(elapsed * 1.45) * (0.045 + wind * 0.04)
      + Math.sin(elapsed * 6.4) * 0.16 * apoBoost;
    scaleBeamPivot.rotation.z = scaleTilt;
    for (let i = 0; i < scalePanGroups.length; i++) {
      scalePanGroups[i].rotation.z = -scaleTilt;
    }

    const nightWarm = 0.24 + dusk * 0.66 + night * 1.02;
    for (let i = 0; i < elixirVialMats.length; i++) {
      const ev = elixirVialMats[i];
      ev.mat.emissiveIntensity = Math.min(
        1.38,
        0.46 + nightWarm * 0.42 + apoBoost * 0.65 + 0.10 * Math.sin(elapsed * 2.8 + ev.phase)
      );
    }

    ledgerMat.emissiveIntensity = 0.08 + nightWarm * 0.16 + scrollBoost * 0.50;

    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      cl.post.update(elapsed, safeEnv);
      cl.post.traverse((ch) => {
        if (ch.isMesh && ch.material && typeof ch.material.emissiveIntensity === 'number' && ch.material.emissiveIntensity > 1.35) {
          ch.material.emissiveIntensity = 1.35;
        }
      });
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.5 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.52,
        (0.10 + nightWarm * 0.16 + rain * 0.10) * breath
      );
    }

    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnv.windStrength = (apoBoost > 0.05 || spiceBoost > 0.05 || scrollBoost > 0.05)
      ? Math.max(wind, 0.52)
      : wind;
    flutterEnv.rainIntensity = rain;
    flutterEnv.duskFactor = dusk;
    flutterEnv.nightFactor = night;
    flutterEnv.sunFactor = safeEnv.sunFactor || 0;
    flutterEnv.fogDensity = safeEnv.fogDensity || 0;
    flutterEnv.lightningFlash = safeEnv.lightningFlash || 0;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    const pX = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : 0;
    const pZ = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.2;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.marker.update(elapsed);
      const ring = im.marker.group && im.marker.group.children && im.marker.group.children[0];
      const gem = im.marker.group && im.marker.group.children && im.marker.group.children[1];
      if (gem) {
        gem.visible = false;
        if (gem.material) gem.material.opacity = 0;
      }
      if (ring) {
        const dist = Math.hypot(pX - im.x, pZ - im.z);
        const t = THREE.MathUtils.clamp((2.6 - dist) / 1.15, 0.0, 1.0);
        const fade = t * t * (3.0 - 2.0 * t);
        ring.visible = fade > 0.004;
        if (ring.material && ring.material.uniforms && ring.material.uniforms.uOpacity) {
          ring.material.uniforms.uOpacity.value *= fade;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    elixirVialMats.length = 0;
    carvedLanterns.length = 0;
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
