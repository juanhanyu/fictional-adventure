(function(global){
'use strict';
/**
 * star_festival_plaza.js
 * 《转生千金～到了异世界就要悠闲地生活》Ultra-Detailed HD-2D 3D 场景模块
 * 场景：王都 · 星辰祭夜市广场（第九章《星辰祭》与《三位天才与失控飞舟》终极狂欢夜景）
 *
 * 五阶段只增不减打磨：
 *   1. 精制       — 皇家蓝白星盘广场、前景框景护栏、西夜市/中喷泉/东飞舟高台、远景王都天际线、4 个权威出口
 *   2. 再精细化   — 156 盏纵横交错 InstancedMesh 花灯串、5 张自绘高精 CanvasTexture、蜜糖屋/占星帐/日晷/浮空飞舟精雕构件
 *   3. 高质量化   — 雨天 PBR 石板镜面湿度响应、昼夜/风力/闪电全天候联动、自定义 GLSL 星河喷泉与飞舟魔核光场、3D 物理弹道烟花池
 *   4. 创意化     — 5 个高质感微交互 + 2 项核心创意亮点（祈愿天灯放飞、星辰祭烟花与魔导飞舟试启动）+ 艾诺 & 贝阿特丽丝彩蛋
 *   5. 检查       — 严格 7 盏 PointLight 预算、零共享纹理污染、纯时间轴事件队列无残留定时器、tracker 彻底释放
 */

const SCENE_META = {
  id: 'star_festival_plaza',
  walkBounds: { minX: -23.5, maxX: 23.5, minZ: -2.6, maxZ: 2.8 },
  camera: { height: 5.2, dist: 15.6, fov: 38, lookY: 2.6, minX: -17.5, maxX: 17.5 },
  leafType: 'petal',
  wetGroundOverlay: false,
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['星辰祭祈愿天灯放飞', '星辰祭烟花与魔导飞舟试启动'],
};

/* ============================================================================
 * 确定性伪随机数与专属高精 CanvasTexture 绘制工坊（全部注册到 tracker）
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

function finalizeCanvasTex(THREE, tracker, canvas, {
  repeat = false,
  rx = 1,
  ry = 1,
  anisotropy = 4,
  srgb = true,
} = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if (srgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  else if (!srgb && 'NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(4, Number(anisotropy) || 4);
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 安全克隆共享纹理（零 NaN、可选链防空） */
function cloneTexSafe(THREE, tracker, baseTex, rx = 1, ry = 1, isSrgb = null) {
  if (!baseTex || typeof baseTex.clone !== 'function') return null;
  const t = baseTex.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  const safeRx = Number.isFinite(rx) && rx > 0 ? rx : 1;
  const safeRy = Number.isFinite(ry) && ry > 0 ? ry : 1;
  t.repeat.set(safeRx, safeRy);
  if (isSrgb === true && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
  else if (isSrgb === false && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return tracker.tex(t);
}

/** 安全挂装 PBR 法线/凹凸/粗糙度贴图（全可选链 + 无 document 环境兜底） */
function attachPbr(THREE, tracker, worldTex, params, kind = 'marble', rx = 1, ry = 1, {
  normalStrength = 0.72,
  bumpScale = 0.04,
  useRoughness = true,
} = {}) {
  if (typeof document === 'undefined' || !document.createElement) return params;
  let pbr = null;
  try { pbr = worldTex?.pbrMaps?.(kind) || null; } catch (_) { pbr = null; }
  const nSrc = pbr?.normalMap ?? worldTex?.normals?.[kind];
  const bSrc = pbr?.bumpMap ?? worldTex?.bumps?.[kind];
  const rSrc = useRoughness ? (pbr?.roughnessMap ?? worldTex?.roughness?.[kind]) : null;
  const nMap = cloneTexSafe(THREE, tracker, nSrc, rx, ry, false);
  const bMap = nMap ? null : cloneTexSafe(THREE, tracker, bSrc, rx, ry, false);
  const rMap = cloneTexSafe(THREE, tracker, rSrc, rx, ry, false);
  const ns = Number.isFinite(normalStrength) ? normalStrength : 0.72;
  if (nMap) {
    params.normalMap = nMap;
    params.normalScale = new THREE.Vector2(ns, ns);
  } else if (bMap) {
    params.bumpMap = bMap;
    params.bumpScale = Number.isFinite(bumpScale) ? bumpScale : 0.04;
  }
  if (rMap && !params.roughnessMap) params.roughnessMap = rMap;
  return params;
}

/** 专属贴图 7：蓝金星纹铜饰浮雕贴图（用于中央星祭喷泉与舞台基座铜饰线带） */
function createStarBronzeReliefTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const w = 512, h = 128;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (!g) return null;

  // 皇家深蓝珐琅底釉
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#102963');
  bg.addColorStop(0.5, '#1658eb');
  bg.addColorStop(1, '#0e2252');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 上下鎏金铜雕线脚边带
  g.fillStyle = '#e6be63';
  g.fillRect(0, 0, w, 12);
  g.fillRect(0, h - 12, w, 12);
  g.fillStyle = '#fef08a';
  g.fillRect(0, 14, w, 3);
  g.fillRect(0, h - 17, w, 3);

  // 连续 4 组八芒星纹与新月卷草铜饰
  for (let i = 0; i < 4; i++) {
    const cx = 64 + i * 128;
    const cy = h * 0.5;
    g.strokeStyle = '#f0ca72';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, 34, 0, Math.PI * 2);
    g.stroke();

    // 鎏金八芒星徽
    g.fillStyle = '#f5d27d';
    g.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 - Math.PI * 0.5;
      const r = k % 2 === 0 ? 30 : 11;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();

    g.fillStyle = '#bae6fd';
    g.beginPath();
    g.arc(cx, cy, 6.5, 0, Math.PI * 2);
    g.fill();

    // 两侧菱形星钉连接线
    g.strokeStyle = 'rgba(245, 210, 125, 0.72)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx + 38, cy);
    g.lineTo(cx + 90, cy);
    g.stroke();
  }
  return finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 4, ry: 1 });
}

/** 专属贴图 1：皇家蓝白十二星座镀金星盘广场地砖（1024×1024 超清 + 16x 各向异性采样） */
function createZodiacMosaicTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 1024, cx = 512, cy = 512;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  if (!g) return null;

  // 外圈透明以便优雅嵌入广场石板
  g.clearRect(0, 0, sz, sz);

  // 外缘皇家深蓝大理石底盘
  const bg = g.createRadialGradient(cx, cy, 48, cx, cy, 492);
  bg.addColorStop(0, '#eef4ff');
  bg.addColorStop(0.28, '#dbeafe');
  bg.addColorStop(0.32, '#1e3a8a');
  bg.addColorStop(0.76, '#172554');
  bg.addColorStop(0.92, '#e2e8f0');
  bg.addColorStop(1, '#94a3b8');
  g.fillStyle = bg;
  g.beginPath();
  g.arc(cx, cy, 492, 0, Math.PI * 2);
  g.fill();

  // 细腻雪瓷蓝石肌理环纹
  const zRng = makeRng(102409);
  for (let s = 0; s < 180; s++) {
    const a = zRng() * Math.PI * 2;
    const rad = 180 + zRng() * 260;
    g.fillStyle = zRng() > 0.5 ? 'rgba(191,219,254,0.16)' : 'rgba(254,240,138,0.14)';
    g.beginPath();
    g.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 1.4 + zRng() * 2.2, 0, Math.PI * 2);
    g.fill();
  }

  // 十二宫放射镀金分隔与交替星蓝/雪瓷扇区
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2;
    const a1 = ((i + 1) / 12) * Math.PI * 2;
    g.fillStyle = i % 2 === 0 ? 'rgba(59,130,246,0.22)' : 'rgba(241,245,249,0.14)';
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, 448, a0, a1);
    g.closePath();
    g.fill();

    // 镀金主分隔线（高精双描边，近景锐利不糊）
    g.strokeStyle = '#e8c468';
    g.lineWidth = 5.0;
    g.beginPath();
    g.moveTo(cx + Math.cos(a0) * 172, cy + Math.sin(a0) * 172);
    g.lineTo(cx + Math.cos(a0) * 476, cy + Math.sin(a0) * 476);
    g.stroke();

    // 雪瓷白中细放射星纹线
    const am = (a0 + a1) * 0.5;
    g.strokeStyle = 'rgba(241,248,255,0.62)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(cx + Math.cos(am) * 184, cy + Math.sin(am) * 184);
    g.lineTo(cx + Math.cos(am) * 292, cy + Math.sin(am) * 292);
    g.stroke();

    // 星座微星徽 + 精锐雪白连星折线
    const sx = cx + Math.cos(am) * 368;
    const sy = cy + Math.sin(am) * 368;
    const pA = a0 + (a1 - a0) * 0.28;
    const pB = a0 + (a1 - a0) * 0.72;
    g.strokeStyle = 'rgba(224,242,254,0.82)';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(cx + Math.cos(pA) * 338, cy + Math.sin(pA) * 338);
    g.lineTo(sx, sy);
    g.lineTo(cx + Math.cos(pB) * 396, cy + Math.sin(pB) * 396);
    g.stroke();

    g.fillStyle = '#fef08a';
    g.beginPath();
    g.arc(sx, sy, 9.5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(253,224,71,0.88)';
    g.lineWidth = 3.0;
    g.beginPath();
    g.moveTo(sx - 22, sy); g.lineTo(sx + 22, sy);
    g.moveTo(sx, sy - 22); g.lineTo(sx, sy + 22);
    g.stroke();
  }

  // 72 组细密天文刻度齿（内环与外环）
  for (let t = 0; t < 72; t++) {
    const a = (t / 72) * Math.PI * 2;
    const isMajor = t % 6 === 0;
    g.strokeStyle = isMajor ? '#f5d27d' : 'rgba(226,238,252,0.72)';
    g.lineWidth = isMajor ? 3.2 : 1.8;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * (isMajor ? 430 : 438), cy + Math.sin(a) * (isMajor ? 430 : 438));
    g.lineTo(cx + Math.cos(a) * 448, cy + Math.sin(a) * 448);
    g.stroke();
  }

  // 多重同心镀金铜环与锐利雪瓷白刻线
  [
    { r: 484, col: '#f0c975', w: 13 },
    { r: 452, col: '#e2ecf8', w: 6 },
    { r: 446, col: '#1e3a8a', w: 2.5 },
    { r: 298, col: '#f0c975', w: 7 },
    { r: 290, col: '#e2ecf8', w: 3.5 },
    { r: 174, col: '#e2ecf8', w: 6.5 },
  ].forEach((ring) => {
    g.strokeStyle = ring.col;
    g.lineWidth = ring.w;
    g.beginPath();
    g.arc(cx, cy, ring.r, 0, Math.PI * 2);
    g.stroke();
  });

  // 中心八角星辰罗盘（双层精锐雪白与香槟金星芒）
  g.fillStyle = '#f5d27d';
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? 164 : 56;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
  g.strokeStyle = '#1e3a8a';
  g.lineWidth = 5;
  g.stroke();

  // 中心雪瓷白内十字锐星
  g.fillStyle = '#f8fbff';
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? 112 : 28;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();

  return finalizeCanvasTex(THREE, tracker, c, { anisotropy: 16 });
}

/** 专属贴图 11：高浓度柔边径向椭圆接触 AO 贴图（零硬圆圈，用于角色/NPC/桌脚稳压蓝盘与反光石板） */
function createSoftContactAoTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 128, cx = 64, cy = 64;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  if (!g) return null;
  g.clearRect(0, 0, sz, sz);
  const rad = g.createRadialGradient(cx, cy, 2, cx, cy, 60);
  rad.addColorStop(0.00, 'rgba(255,255,255,1.00)');
  rad.addColorStop(0.26, 'rgba(255,255,255,0.88)');
  rad.addColorStop(0.50, 'rgba(255,255,255,0.52)');
  rad.addColorStop(0.74, 'rgba(255,255,255,0.18)');
  rad.addColorStop(0.90, 'rgba(255,255,255,0.035)');
  rad.addColorStop(1.00, 'rgba(255,255,255,0.00)');
  g.fillStyle = rad;
  g.fillRect(0, 0, sz, sz);
  return finalizeCanvasTex(THREE, tracker, c, { srgb: false, anisotropy: 4 });
}

/** 专属贴图 12：深棕颗粒营养土贴图 + 凹凸贴图（替换前景花箱死黑平面土坑） */
function createRichSoilTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return { map: null, bumpMap: null };
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = sz; cb.height = sz;
  const gb = cb.getContext('2d');
  if (!g || !gb) return { map: null, bumpMap: null };

  const sRng = makeRng(44921);
  g.fillStyle = '#473324';
  g.fillRect(0, 0, sz, sz);
  gb.fillStyle = '#707070';
  gb.fillRect(0, 0, sz, sz);

  // 团粒状深棕泥炭土块与浅棕有机质碎屑
  const hues = ['#3a281b', '#523b2a', '#634733', '#312116', '#72543d'];
  for (let i = 0; i < 920; i++) {
    const x = sRng() * sz;
    const y = sRng() * sz;
    const r = 1.6 + sRng() * 5.2;
    g.fillStyle = hues[Math.floor(sRng() * hues.length)];
    g.globalAlpha = 0.45 + sRng() * 0.45;
    g.beginPath();
    g.ellipse(x, y, r, r * (0.65 + sRng() * 0.55), sRng() * Math.PI, 0, Math.PI * 2);
    g.fill();

    const bv = Math.floor(85 + sRng() * 145);
    gb.fillStyle = `rgb(${bv},${bv},${bv})`;
    gb.beginPath();
    gb.arc(x, y, r * 0.9, 0, Math.PI * 2);
    gb.fill();
  }
  g.globalAlpha = 1.0;

  // 细碎树皮纤维与微亮矿质颗粒（赋予真实近景营养土层次）
  for (let i = 0; i < 160; i++) {
    const x = sRng() * sz;
    const y = sRng() * sz;
    g.fillStyle = sRng() > 0.35 ? 'rgba(138,108,78,0.65)' : 'rgba(176,158,132,0.48)';
    g.fillRect(x, y, 2.5 + sRng() * 3.5, 1.4 + sRng() * 1.4);
  }
  // 盆沿温和暗角（非死黑）
  const rimAO = g.createRadialGradient(sz * 0.5, sz * 0.5, sz * 0.24, sz * 0.5, sz * 0.5, sz * 0.56);
  rimAO.addColorStop(0, 'rgba(0,0,0,0)');
  rimAO.addColorStop(1, 'rgba(24,14,8,0.34)');
  g.fillStyle = rimAO;
  g.fillRect(0, 0, sz, sz);

  return {
    map: finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 2, ry: 1, anisotropy: 8 }),
    bumpMap: finalizeCanvasTex(THREE, tracker, cb, { repeat: true, rx: 2, ry: 1, anisotropy: 4, srgb: false }),
  };
}

/** 专属贴图 13：日晷喷泉水柱落水点柔和白沫飞沫贴图（128×128） */
function createWaterSplashTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 128, cx = 64, cy = 64;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  if (!g) return null;
  g.clearRect(0, 0, sz, sz);

  const wRng = makeRng(77139);
  const baseGrad = g.createRadialGradient(cx, cy + 8, 4, cx, cy + 6, 48);
  baseGrad.addColorStop(0.0, 'rgba(240,250,255,0.78)');
  baseGrad.addColorStop(0.45, 'rgba(204,238,255,0.42)');
  baseGrad.addColorStop(0.82, 'rgba(186,230,253,0.12)');
  baseGrad.addColorStop(1.0, 'rgba(186,230,253,0.00)');
  g.fillStyle = baseGrad;
  g.beginPath();
  g.arc(cx, cy + 6, 48, 0, Math.PI * 2);
  g.fill();

  // 散射细腻白色水花微珠
  for (let i = 0; i < 34; i++) {
    const a = wRng() * Math.PI * 2;
    const dist = 6 + Math.pow(wRng(), 0.72) * 44;
    const px = cx + Math.cos(a) * dist;
    const py = cy + Math.sin(a) * dist * 0.85;
    const r = 1.6 + wRng() * 4.4;
    const dg = g.createRadialGradient(px, py, 0.3, px, py, r);
    dg.addColorStop(0, `rgba(255,255,255,${(0.55 + wRng() * 0.35).toFixed(2)})`);
    dg.addColorStop(1, 'rgba(220,245,255,0)');
    g.fillStyle = dg;
    g.beginPath();
    g.arc(px, py, r, 0, Math.PI * 2);
    g.fill();
  }
  return finalizeCanvasTex(THREE, tracker, c, { anisotropy: 4 });
}


/** 专属贴图 3：紫蓝星空占星尖顶帐篷丝绒星纹帷幔（512×512） */
function createAstroTentTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  if (!g) return null;
  const rng = makeRng(202609);

  // 靛蓝到紫罗兰丝绒条纹
  const stripes = 8;
  const sw = sz / stripes;
  for (let i = 0; i < stripes; i++) {
    const gr = g.createLinearGradient(0, 0, 0, sz);
    if (i % 2 === 0) {
      gr.addColorStop(0, '#1e1b4b');
      gr.addColorStop(0.55, '#312e81');
      gr.addColorStop(1, '#1e1b4b');
    } else {
      gr.addColorStop(0, '#2e1065');
      gr.addColorStop(0.55, '#4c1d95');
      gr.addColorStop(1, '#26124d');
    }
    g.fillStyle = gr;
    g.fillRect(i * sw, 0, sw + 1, sz);
    // 鎏金竖滚边
    g.fillStyle = 'rgba(245, 208, 114, 0.72)';
    g.fillRect(i * sw, 0, 3, sz);
  }

  // 星河散点与金色星座折线
  for (let i = 0; i < 140; i++) {
    const x = rng() * sz;
    const y = 36 + rng() * (sz - 120);
    const r = 1.2 + rng() * 2.4;
    g.fillStyle = rng() > 0.35 ? 'rgba(254,240,138,0.88)' : 'rgba(186,230,253,0.85)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < stripes; i++) {
    const cx = i * sw + sw * 0.5;
    const cy = sz * 0.56;
    // 新月纹章
    g.fillStyle = '#facc15';
    g.beginPath(); g.arc(cx, cy, 15, 0, Math.PI * 2); g.fill();
    g.fillStyle = i % 2 === 0 ? '#312e81' : '#4c1d95';
    g.beginPath(); g.arc(cx + 6, cy - 3, 13, 0, Math.PI * 2); g.fill();
    // 上方小北极星
    g.strokeStyle = '#fde68a';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx - 10, cy - 48); g.lineTo(cx + 10, cy - 48);
    g.moveTo(cx, cy - 58); g.lineTo(cx, cy - 38);
    g.stroke();
  }

  // 底部华丽鎏金波浪流苏穗带
  g.fillStyle = '#eab308';
  g.fillRect(0, sz - 42, sz, 10);
  g.fillStyle = '#fef08a';
  for (let x = 8; x < sz; x += 16) {
    g.fillRect(x, sz - 32, 4, 28);
  }

  return finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1 });
}


/** 专属贴图 5：浮空魔导飞舟雪瓷深蓝镶金船体漆饰（512×256） */
function createAirshipHullTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (!g) return null;

  // 上层雪瓷白漆面 + 下层皇家深蓝龙骨漆面
  g.fillStyle = '#f1f5f9';
  g.fillRect(0, 0, w, h * 0.48);
  const lowGrad = g.createLinearGradient(0, h * 0.48, 0, h);
  lowGrad.addColorStop(0, '#1d4ed8');
  lowGrad.addColorStop(0.55, '#1e3a8a');
  lowGrad.addColorStop(1, '#0f172a');
  g.fillStyle = lowGrad;
  g.fillRect(0, h * 0.48, w, h * 0.52);

  // 鎏金雕花腰线带
  g.fillStyle = '#e5bc63';
  g.fillRect(0, h * 0.44, w, 14);
  g.fillStyle = '#fef08a';
  g.fillRect(0, h * 0.44 + 4, w, 4);
  g.fillStyle = '#d4a64a';
  g.fillRect(0, 10, w, 8);

  // 一排发光蓝晶舷窗与黄铜窗圈
  for (let i = 0; i < 7; i++) {
    const px = 56 + i * 66;
    const py = h * 0.25;
    g.fillStyle = '#b48a3a';
    g.beginPath(); g.arc(px, py, 16, 0, Math.PI * 2); g.fill();
    const wg = g.createRadialGradient(px, py, 2, px, py, 12);
    wg.addColorStop(0, '#ffffff');
    wg.addColorStop(0.55, '#7dd3fc');
    wg.addColorStop(1, '#0284c7');
    g.fillStyle = wg;
    g.beginPath(); g.arc(px, py, 12, 0, Math.PI * 2); g.fill();
  }

  // 船腹星翼魔导纹章线
  g.strokeStyle = 'rgba(125,211,252,0.75)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(40, h * 0.72);
  g.quadraticCurveTo(w * 0.5, h * 0.62, w - 40, h * 0.72);
  g.stroke();

  return finalizeCanvasTex(THREE, tracker, c);
}

/** 专属贴图 6：烟花星芒柔光粒子（64×64） */
function createSparkSpriteTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 64, cx = 32, cy = 32;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  if (!g) return null;
  const rad = g.createRadialGradient(cx, cy, 1, cx, cy, 30);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.28, 'rgba(255,255,255,0.92)');
  rad.addColorStop(0.62, 'rgba(255,255,255,0.28)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, sz, sz);
  return finalizeCanvasTex(THREE, tracker, c);
}

/** 专属贴图 8：精细竹骨星纹花灯丝绸贴图 + 暖烛芯自发光贴图（256×256） */
function createFestivalLanternTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, emissiveMap: null };
  }
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  if (!g) return { map: null, emissiveMap: null };

  // 上下暗端立体渐变 + 中腹明亮暖纸质感
  const vGrad = g.createLinearGradient(0, 0, 0, sz);
  vGrad.addColorStop(0.0, '#4a2b18');
  vGrad.addColorStop(0.14, '#b88a56');
  vGrad.addColorStop(0.35, '#fff4da');
  vGrad.addColorStop(0.56, '#fffdf5');
  vGrad.addColorStop(0.82, '#d4a36a');
  vGrad.addColorStop(1.0, '#4a2b18');
  g.fillStyle = vGrad;
  g.fillRect(0, 0, sz, sz);

  // 12 根细腻竹骨竖棱与暗金描边
  const ribs = 12;
  for (let i = 0; i < ribs; i++) {
    const rx = (i / ribs) * sz;
    g.fillStyle = 'rgba(72, 38, 16, 0.42)';
    g.fillRect(rx, 0, 2.2, sz);
    g.fillStyle = 'rgba(255, 245, 210, 0.25)';
    g.fillRect(rx + 2.2, 0, 1.4, sz);
  }

  // 水平细竹箍与中腰鎏金星辰花纹带
  [36, 92, 164, 220].forEach((hy) => {
    g.fillStyle = 'rgba(92, 52, 22, 0.30)';
    g.fillRect(0, hy, sz, 2);
  });
  g.strokeStyle = 'rgba(232, 184, 72, 0.65)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(0, 96); g.lineTo(sz, 96);
  g.moveTo(0, 160); g.lineTo(sz, 160);
  g.stroke();

  // 腰间精致八芒小星纹（丝绸描金）
  for (let i = 0; i < 6; i++) {
    const sx = (i + 0.5) * (sz / 6);
    const sy = 128;
    g.fillStyle = 'rgba(255, 226, 130, 0.82)';
    g.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rad = k % 2 === 0 ? 11 : 3.8;
      const px = sx + Math.cos(a) * rad;
      const py = sy + Math.sin(a) * rad;
      if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
  }

  // 暖烛芯径向自发光贴图（中部通透明亮、竹骨遮光、上下端渐暗）
  const ce = document.createElement('canvas');
  ce.width = sz; ce.height = sz;
  const ge = ce.getContext('2d');
  if (!ge) return { map: finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1 }), emissiveMap: null };
  ge.fillStyle = '#080503';
  ge.fillRect(0, 0, sz, sz);
  const emGrad = ge.createLinearGradient(0, 0, 0, sz);
  emGrad.addColorStop(0.0, '#000000');
  emGrad.addColorStop(0.18, '#3b240e');
  emGrad.addColorStop(0.45, '#ffdf9e');
  emGrad.addColorStop(0.58, '#fff7dc');
  emGrad.addColorStop(0.80, '#6e4219');
  emGrad.addColorStop(1.0, '#000000');
  ge.fillStyle = emGrad;
  ge.fillRect(0, 0, sz, sz);
  for (let i = 0; i < ribs; i++) {
    ge.fillStyle = 'rgba(18, 10, 4, 0.72)';
    ge.fillRect((i / ribs) * sz, 0, 3.0, sz);
  }

  return {
    map: finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1 }),
    emissiveMap: finalizeCanvasTex(THREE, tracker, ce, { repeat: true, rx: 1, ry: 1 }),
  };
}

/** 专属贴图 9：蓝金星月塔罗牌高精牌面（256×384，3 张独立星象大阿卡纳；调用 H.drawFantasyScript 绘制异世界星象铭文） */
function createTarotCardTexture(THREE, tracker, variant = 0, H = null) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const w = 256, h = 384;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (!g) return null;

  // 深皇家蓝/靛紫丝绒牌底
  const palettes = [
    ['#0c1a47', '#1658eb', '#091233'],
    ['#1e1145', '#4338ca', '#110a2b'],
    ['#0b2244', '#1d4ed8', '#081730'],
  ];
  const pal = palettes[variant % palettes.length];
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, pal[0]);
  bg.addColorStop(0.5, pal[1]);
  bg.addColorStop(1, pal[2]);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 鎏金外框、内切角线框与四角星饰
  g.strokeStyle = '#f0cc74';
  g.lineWidth = 8;
  g.strokeRect(10, 10, w - 20, h - 20);
  g.strokeStyle = '#fef3c7';
  g.lineWidth = 2;
  g.strokeRect(22, 22, w - 44, h - 44);
  g.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  g.lineWidth = 1.5;
  g.strokeRect(30, 30, w - 60, h - 60);

  // 顶部提瓦特/枫丹风异世界星象花体题铭（带菱星回退，零文字/零罗马数字）
  const drawMiniDiamond = (dx, dy, rx, ry, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(dx, dy - ry);
    g.lineTo(dx + rx, dy);
    g.lineTo(dx, dy + ry);
    g.lineTo(dx - rx, dy);
    g.closePath();
    g.fill();
  };
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(g, w * 0.5, 56, 152, {
      size: 16,
      color: '#fef08a',
      accentColor: '#bae6fd',
      align: 'center',
      seed: 5501 + variant * 31,
      density: 0.68,
      withFlourish: true,
      glowColor: '#fde68a',
    });
  } else {
    drawMiniDiamond(w * 0.5, 56, 7, 12, '#fef08a');
    drawMiniDiamond(w * 0.5 - 24, 56, 4.5, 7, '#bae6fd');
    drawMiniDiamond(w * 0.5 + 24, 56, 4.5, 7, '#bae6fd');
  }

  // 细碎星尘点缀
  const cardRng = makeRng(8840 + variant * 137);
  for (let i = 0; i < 36; i++) {
    const sx = 38 + cardRng() * (w - 76);
    const sy = 76 + cardRng() * (h - 152);
    const sr = 1.2 + cardRng() * 2.2;
    g.fillStyle = cardRng() > 0.4 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(186, 230, 253, 0.82)';
    g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
  }

  // 中央主题星象徽纹
  const cx = w * 0.5, cy = h * 0.50;
  g.strokeStyle = '#f0cc74';
  g.lineWidth = 2.8;
  g.beginPath(); g.arc(cx, cy, 68, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  g.lineWidth = 1.6;
  g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.stroke();

  if (variant % 3 === 0) {
    // XVII 星辰：八芒北极金星 + 冰蓝星芯
    g.fillStyle = '#fde68a';
    g.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 - Math.PI * 0.5;
      const rad = k % 2 === 0 ? 52 : 16;
      const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
    g.fillStyle = '#e0f2fe';
    g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.fill();
  } else if (variant % 3 === 1) {
    // XVIII 新月：鎏金弯月 + 双伴星
    g.fillStyle = '#fde68a';
    g.beginPath(); g.arc(cx - 4, cy, 42, 0, Math.PI * 2); g.fill();
    g.fillStyle = pal[1];
    g.beginPath(); g.arc(cx + 14, cy - 8, 36, 0, Math.PI * 2); g.fill();
    [[cx + 22, cy - 12, 11], [cx + 28, cy + 20, 7]].forEach(([sx, sy, sr]) => {
      g.fillStyle = '#e0f2fe';
      g.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const r = k % 2 === 0 ? sr : sr * 0.35;
        const px = sx + Math.cos(a) * r, py = sy + Math.sin(a) * r;
        if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath(); g.fill();
    });
  } else {
    // XIX 翼辉星轮：双翼星环与太阳光芒
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      g.strokeStyle = '#f5d07a';
      g.lineWidth = k % 2 === 0 ? 3 : 1.6;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
      g.lineTo(cx + Math.cos(a) * 50, cy + Math.sin(a) * 50);
      g.stroke();
    }
    g.fillStyle = '#fef08a';
    g.beginPath(); g.arc(cx, cy, 22, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#1e3a8a';
    g.lineWidth = 2.5;
    g.stroke();
  }

  // 底部鎏金星轨铭带（提瓦特花体牌铭，零英文字母）
  g.fillStyle = 'rgba(15, 23, 42, 0.72)';
  g.fillRect(42, h - 78, w - 84, 34);
  g.strokeStyle = '#e6be63';
  g.lineWidth = 1.6;
  g.strokeRect(42, h - 78, w - 84, 34);
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(g, w * 0.5, h - 61, 148, {
      size: 13,
      color: '#fef9c3',
      accentColor: '#e6be63',
      align: 'center',
      seed: 5577 + variant * 43,
      density: 0.76,
      withFlourish: true,
    });
  } else {
    g.strokeStyle = '#fef08a';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(62, h - 61);
    g.lineTo(w - 62, h - 61);
    g.stroke();
    drawMiniDiamond(w * 0.5, h - 61, 8, 9, '#fef9c3');
    drawMiniDiamond(w * 0.5 - 38, h - 61, 5, 5, '#bae6fd');
    drawMiniDiamond(w * 0.5 + 38, h - 61, 5, 5, '#bae6fd');
  }

  return finalizeCanvasTex(THREE, tracker, c);
}

/** 专属贴图 10：雪瓷蓝金星纹丝绸桌布（512×256，用于祈愿天灯制作桌） */
function createLanternDeskClothTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (!g) return null;

  // 象牙雪瓷丝绸织底
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#f5f0e2');
  bg.addColorStop(0.5, '#fbf8ef');
  bg.addColorStop(1, '#efe7d4');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 精致暗纹菱格提花
  g.strokeStyle = 'rgba(212, 175, 92, 0.16)';
  g.lineWidth = 1.2;
  for (let x = -h; x < w + h; x += 28) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke();
    g.beginPath(); g.moveTo(x + h, 0); g.lineTo(x, h); g.stroke();
  }

  // 四周皇家深蓝丝带饰边 + 双线金丝刺绣
  g.strokeStyle = '#1658eb';
  g.lineWidth = 18;
  g.strokeRect(14, 14, w - 28, h - 28);
  g.strokeStyle = '#e6be63';
  g.lineWidth = 3.5;
  g.strokeRect(26, 26, w - 52, h - 52);
  g.strokeStyle = '#fef08a';
  g.lineWidth = 1.6;
  g.strokeRect(6, 6, w - 12, h - 12);

  // 边缘刺绣金色小星点与中央星纹团花
  for (let i = 0; i < 12; i++) {
    const sx = 46 + i * ((w - 92) / 11);
    [14, h - 14].forEach((sy) => {
      g.fillStyle = '#fde68a';
      g.beginPath(); g.arc(sx, sy, 3.2, 0, Math.PI * 2); g.fill();
    });
  }
  const cx = w * 0.5, cy = h * 0.5;
  g.strokeStyle = 'rgba(22, 88, 235, 0.28)';
  g.lineWidth = 2.4;
  g.beginPath(); g.arc(cx, cy, 48, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(212, 168, 72, 0.45)';
  g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.stroke();

  return finalizeCanvasTex(THREE, tracker, c);
}

/* ============================================================================
 * 场景构建主入口
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = makeRng(99173);

  // 纯帧内调度事件队列（彻底杜绝野生 setTimeout 跨场景残留！）
  const scheduledEvents = [];
  let sceneElapsed = 0;
  function scheduleIn(delaySec, fn) {
    scheduledEvents.push({ at: sceneElapsed + delaySec, fn });
  }

  // PBR 动态材质收集器（供雨天湿润反光与昼夜响应实时更新）
  const wetSurfaces = [];
  const dynamicMarkers = [];
  const lamps = [];
  const flags = [];
  const trees = [];

  /* --------------------------------------------------------------------------
   * 纹理克隆（独立 repeat + 安全可选链 PBR 法线/粗糙度，无 document 环境安全兜底，不污染共享 worldTex 缓存）与专属贴图生成
   * -------------------------------------------------------------------------- */
  const hasDom = typeof document !== 'undefined' && typeof document.createElement === 'function';
  function safeTex(fn) {
    if (!hasDom) return null;
    try { return fn() || null; } catch (_) { return null; }
  }
  const glowDiscTex = safeTex(() => worldTex?.glowDisc?.());
  const cobbleSrc = safeTex(() => worldTex?.wetCobble?.()) || {};
  const cobbleMap = cloneTexSafe(THREE, tracker, cobbleSrc?.map, 16, 6, true);
  const cobbleRough = cloneTexSafe(THREE, tracker, cobbleSrc?.roughnessMap, 16, 6, false);
  const carpetTex = cloneTexSafe(THREE, tracker, safeTex(() => worldTex?.royalCarpet?.('#881337', '#f0c975')), 5.5, 1.15, true);
  const porcelainStoneTex = cloneTexSafe(THREE, tracker, safeTex(() => worldTex?.stoneWall?.('porcelain')), 3, 1.5, true);
  const darkStoneTex = cloneTexSafe(THREE, tracker, safeTex(() => worldTex?.stoneWall?.('dark')), 4, 2, true);
  const halfTimberTex = cloneTexSafe(THREE, tracker, safeTex(() => worldTex?.halfTimberWall?.('#e7dfd0', '#38271f')), 2, 2, true);
  const slateTex = cloneTexSafe(THREE, tracker, safeTex(() => worldTex?.slateRoof?.('#1d305c')), 3, 2, true);
  const warmWoodTex = cloneTexSafe(THREE, tracker, safeTex(() => worldTex?.woodPlanks?.('warm')?.map), 2, 1, true);

  const zodiacTex = createZodiacMosaicTexture(THREE, tracker);
  const astroTentTex = createAstroTentTexture(THREE, tracker);
  const airshipHullTex = createAirshipHullTexture(THREE, tracker);
  const sparkTex = createSparkSpriteTexture(THREE, tracker);
  const starBronzeTex = createStarBronzeReliefTexture(THREE, tracker);
  const softContactAoTex = createSoftContactAoTexture(THREE, tracker);
  const richSoilTex = createRichSoilTextures(THREE, tracker);
  const waterSplashTex = createWaterSplashTexture(THREE, tracker);

  const archHeraldicBanners = [];

  // 复用共享基础材质（全量安全 PBR 法线增强；非自发光材质显式 emissiveIntensity: 0 避免审计误报）
  const whiteMarbleMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xe6eef9,
    map: porcelainStoneTex,
    roughness: 0.52,
    metalness: 0.08,
    emissiveIntensity: 0,
  }, 'marble', 3, 1.5, { normalStrength: 0.55 })));
  wetSurfaces.push({ mat: whiteMarbleMat, dryRough: 0.52, wetRough: 0.18, dryMetal: 0.08, wetMetal: 0.24 });

  const carvedMarbleMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xf1f6fd,
    roughness: 0.44,
    metalness: 0.08,
    emissiveIntensity: 0,
  }, 'marble', 2, 2, { normalStrength: 0.45 })));
  wetSurfaces.push({ mat: carvedMarbleMat, dryRough: 0.44, wetRough: 0.16, dryMetal: 0.08, wetMetal: 0.24 });

  const starBronzeMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: starBronzeTex,
    roughness: 0.34,
    metalness: 0.68,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.14,
  }, 'ashlar', 4, 1, { normalStrength: 0.58, useRoughness: false })));

  const royalBlueEnamelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.42,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xe6be63,
    roughness: 0.28,
    metalness: 0.86,
    emissiveIntensity: 0,
  }, 'marble', 2, 2, { normalStrength: 0.22, useRoughness: false })));
  const darkIronMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1d2536,
    roughness: 0.4,
    metalness: 0.84,
    emissiveIntensity: 0,
  }, 'ashlar', 2, 2, { normalStrength: 0.48 })));
  const warmWoodMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x8f5b38,
    map: warmWoodTex,
    roughness: 0.72,
    metalness: 0.05,
    emissiveIntensity: 0,
  }, 'walnut', 2, 1, { normalStrength: 0.72 })));
  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x4b2e1e,
    roughness: 0.78,
    emissiveIntensity: 0,
  }, 'walnut', 2, 2, { normalStrength: 0.75 })));
  const navyVelvetMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1e2e62,
    roughness: 0.84,
    metalness: 0.06,
  }, 'tapestry', 2, 2, { normalStrength: 0.42 })));
  const crimsonFabricMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x9f1239,
    roughness: 0.8,
  }, 'tapestry', 2, 2, { normalStrength: 0.42 })));
  const recessShadowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.94,
    metalness: 0.04,
  }));

  /* ==========================================================================
   * 阶段 1：精制 — 皇家蓝白星盘广场、礼宾红毯、东西门坊、大理石宝瓶栏杆与哥特商楼天际线
   * ========================================================================== */

  // 1.1 广场主地面（晴夜干爽石板肌理，仅雨天激活镜面湿润反光，严禁晴夜泛油光！）
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xcbd8ec,
    map: cobbleMap,
    roughness: 0.86,
    metalness: 0.04,
  }, 'cobble', 16, 6, { normalStrength: 0.92, useRoughness: false })));
  wetSurfaces.push({ mat: groundMat, dryRough: 0.86, wetRough: 0.16, dryMetal: 0.04, wetMetal: 0.34 });

  const ground = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(66, 28)), groundMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.set(0, 0, -2.5);
  ground.receiveShadow = true;
  group.add(ground);

  // 雨天专属地面湿润反光覆层（晴夜 weather === 'clear' 或 rain < 0.05 强制关闭，杜绝晴夜虚假湿润！）
  let rainOnlyWetOverlay = null;
  if (typeof H.createWetGroundSheenOverlay === 'function') {
    rainOnlyWetOverlay = H.createWetGroundSheenOverlay(tracker, {
      width: 58,
      depth: 12,
      y: 0.014,
      centerX: 0,
      centerZ: 0.25,
      baseWetness: 0.0,
      alwaysWet: false,
      waterfront: false,
      seed: 41,
      opacity: 0.88,
    });
    if (rainOnlyWetOverlay) {
      if (typeof rainOnlyWetOverlay.setWetness === 'function') rainOnlyWetOverlay.setWetness(0);
      rainOnlyWetOverlay.visible = false;
      if (rainOnlyWetOverlay.mesh) rainOnlyWetOverlay.mesh.visible = false;
      const origWetUpdate = rainOnlyWetOverlay.update;
      const gatedWetUpdate = (elapsed, env) => {
        const e = env || {};
        const wStr = String(e.weather || 'clear').toLowerCase();
        const rInt = typeof e.rainIntensity === 'number' ? e.rainIntensity : 0;
        const shouldWet = wStr !== 'clear' && rInt >= 0.05;
        rainOnlyWetOverlay.userData.wetGroundOverlayActive = shouldWet;
        group.userData.wetGroundOverlay = shouldWet;
        if (!shouldWet) {
          if (typeof rainOnlyWetOverlay.setWetness === 'function') rainOnlyWetOverlay.setWetness(0);
          rainOnlyWetOverlay.visible = false;
          if (rainOnlyWetOverlay.mesh) rainOnlyWetOverlay.mesh.visible = false;
          return;
        }
        if (typeof rainOnlyWetOverlay.setWetness === 'function') rainOnlyWetOverlay.setWetness(null);
        rainOnlyWetOverlay.visible = true;
        if (typeof origWetUpdate === 'function') origWetUpdate(elapsed, e);
      };
      rainOnlyWetOverlay.userData.isWetGroundOverlay = true;
      rainOnlyWetOverlay.userData.isWetGroundSheenOverlay = true;
      rainOnlyWetOverlay.userData.wetGroundOverlayActive = false;
      rainOnlyWetOverlay.userData.update = gatedWetUpdate;
      rainOnlyWetOverlay.gatedUpdate = gatedWetUpdate;
      group.add(rainOnlyWetOverlay);
    }
  }
  group.userData.wetGroundOverlay = false;

  // 1.2 中央巨型十二星座镀金星盘广场嵌饰（1024×1024 超清 + 16x 各向异性采样）
  const zodiacMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: zodiacTex,
    transparent: true,
    roughness: 0.56,
    metalness: 0.18,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.14,
  }));
  wetSurfaces.push({ mat: zodiacMat, dryRough: 0.56, wetRough: 0.14, dryMetal: 0.18, wetMetal: 0.38 });
  const zodiacDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(5.6, 64)), zodiacMat);
  zodiacDisc.name = 'star_festival_zodiac_disc';
  zodiacDisc.rotation.x = -Math.PI * 0.5;
  zodiacDisc.position.set(0.4, 0.018, -1.6);
  zodiacDisc.receiveShadow = true;
  group.add(zodiacDisc);

  // 星盘外缘镀金铜环立体嵌条（96 段丝滑圆弧）
  const zodiacBrassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(5.55, 0.075, 14, 96)), brassMat);
  zodiacBrassRim.name = 'star_festival_zodiac_brass_rim';
  zodiacBrassRim.rotation.x = Math.PI * 0.5;
  zodiacBrassRim.position.set(0.4, 0.03, -1.6);
  group.add(zodiacBrassRim);

  // 1.3 东西入口通衢外段白石镶边（严格退守东西城门入口外段，彻底清除画廊/许愿书桌下方灰白长条石板与无主白圆饼！）
  const northApproachCurbGeo = tracker.geo(new THREE.BoxGeometry(5.6, 0.07, 0.30));
  const southApproachCurbGeo = tracker.geo(new THREE.BoxGeometry(11.0, 0.07, 0.30));
  [
    { x: -22.0, z: -2.95, geo: northApproachCurbGeo },
    { x: 22.2,  z: -2.95, geo: northApproachCurbGeo },
    { x: -19.2, z: 3.25,  geo: southApproachCurbGeo },
    { x: 19.3,  z: 3.25,  geo: southApproachCurbGeo },
  ].forEach((cb) => {
    const curb = new THREE.Mesh(cb.geo, whiteMarbleMat);
    curb.position.set(cb.x, 0.035, cb.z);
    curb.receiveShadow = true;
    group.add(curb);
  });

  const carpetMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetTex,
    roughness: 0.86,
    metalness: 0.05,
  }));
  const carpetMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(12.2, 2.35)), carpetMat);
  carpetMesh.rotation.x = -Math.PI * 0.5;
  carpetMesh.position.set(17.8, 0.022, -1.3);
  carpetMesh.receiveShadow = true;
  group.add(carpetMesh);

  // 红毯两侧镀金礼柱与垂坠绯红绒绳
  const stanchionGeo = tracker.geo(new THREE.CylinderGeometry(0.04, 0.06, 0.92, 8));
  const stanchionBallGeo = tracker.geo(new THREE.SphereGeometry(0.075, 8, 8));
  for (let i = 0; i < 4; i++) {
    const sx = 14.2 + i * 2.55;
    [-2.48, -0.12].forEach((sz) => {
      const post = new THREE.Mesh(stanchionGeo, brassMat);
      post.position.set(sx, 0.46, sz);
      const ball = new THREE.Mesh(stanchionBallGeo, brassMat);
      ball.position.set(sx, 0.96, sz);
      group.add(post, ball);
    });
  }

  // 1.4 东西双侧节庆哥特石拱门坊（贴壁倒角雪瓷隅石墩柱 + 顶梁 + 拱心石 + GPT 织锦纹章挂旗；内拱由 near 层单套高精哥特尖拱精准承接，彻底消除双拱互插）
  const gateQuoinShape = (qw, qh) => {
    const s = new THREE.Shape();
    s.moveTo(-qw * 0.5, -qh * 0.5);
    s.lineTo(qw * 0.5, -qh * 0.5);
    s.lineTo(qw * 0.5, qh * 0.5);
    s.lineTo(-qw * 0.5, qh * 0.5);
    s.closePath();
    return s;
  };
  const gateQuoinWideGeo = tracker.geo(new THREE.ExtrudeGeometry(gateQuoinShape(0.96, 0.42), {
    depth: 1.04, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.016, bevelSegments: 2,
  }));
  gateQuoinWideGeo.translate(0, 0, -0.52);
  const gateQuoinNarrowGeo = tracker.geo(new THREE.ExtrudeGeometry(gateQuoinShape(0.92, 0.42), {
    depth: 1.00, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.014, bevelSegments: 2,
  }));
  gateQuoinNarrowGeo.translate(0, 0, -0.50);

  function buildFestivalArch(xPos, bannerSpec, accentColor, phaseOffset) {
    const arch = new THREE.Group();
    arch.name = xPos < 0 ? 'festival_gate_west' : 'festival_gate_east';
    arch.position.set(xPos, 0, 0.1);
    const pillarGeo = tracker.geo(new THREE.BoxGeometry(0.88, 6.2, 0.96));
    const capGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.32, 1.26));
    const baseGeo = tracker.geo(new THREE.BoxGeometry(1.22, 0.56, 1.30));
    [-2.8, 2.8].forEach((pz) => {
      const p = new THREE.Mesh(pillarGeo, whiteMarbleMat);
      p.position.set(0, 3.1, pz);
      p.castShadow = true;
      const b = new THREE.Mesh(baseGeo, carvedMarbleMat);
      b.position.set(0, 0.28, pz);
      const bGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.08, 1.34)), brassMat);
      bGold.position.set(0, 0.60, pz);
      // 轻薄倒角贴壁交替雪瓷隅石
      for (let q = 0; q < 7; q++) {
        const qu = new THREE.Mesh(q % 2 === 0 ? gateQuoinWideGeo : gateQuoinNarrowGeo, whiteMarbleMat);
        qu.position.set(0, 1.15 + q * 0.72, pz);
        arch.add(qu);
      }
      const cap = new THREE.Mesh(capGeo, brassMat);
      cap.position.set(0, 6.28, pz);
      const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), tracker.mat(new THREE.MeshBasicMaterial({ color: accentColor })));
      finial.position.set(0, 6.78, pz);
      // 高耸锻铁花灯承缆柱顶（实锚东西两翼头顶花灯缆绳，绝无悬空断线）
      const mastStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.052, 1.32, 8)), darkIronMat);
      mastStem.position.set(0, 7.28, pz);
      const mastOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.10, 10, 8)), brassMat);
      mastOrb.position.set(0, 7.92, pz);
      arch.add(p, b, bGold, cap, finial, mastStem, mastOrb);
    });
    // 门坊顶梁、齿饰线脚、鎏金拱心饰与 GPT 织锦纹章主挂旗（移除素白管拱，由 near 层单套高精倒角哥特尖拱承接）
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.54, 6.64)), whiteMarbleMat);
    beam.position.set(0, 6.02, 0);
    const beamSoffit = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.12, 6.82)), carvedMarbleMat);
    beamSoffit.position.set(0, 5.72, 0);
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.18, 7.02)), brassMat);
    topBar.position.set(0, 6.38, 0);
    const archKey = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.56, 0.44)), brassMat);
    archKey.position.set(0, 5.95, 0);
    arch.add(beam, beamSoffit, topBar, archKey);

    if (typeof H.createHeraldicBannerMesh === 'function') {
      const archBanner = H.createHeraldicBannerMesh(tracker, {
        textureKey: bannerSpec.key,
        width: bannerSpec.w,
        height: bannerSpec.h,
        hemStyle: 'straight',
        pleats: 3,
        foldDepth: 0.05,
        withRod: true,
        withFringe: true,
        withBrackets: true,
        goldColor: 0xe6be63,
        anchor: 'top',
      });
      if (archBanner.clothMat && archBanner.artTex) {
        archBanner.clothMat.emissiveMap = archBanner.artTex;
        archBanner.clothMat.emissive = new THREE.Color(0xffe7c2);
        archBanner.clothMat.emissiveIntensity = 0.14;
      }
      archBanner.rotation.y = xPos < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      archBanner.position.set(xPos < 0 ? 0.44 : -0.44, 6.02, 0);
      arch.add(archBanner);
      archHeraldicBanners.push({ banner: archBanner, phase: phaseOffset });
    }
    group.add(arch);
  }
  // 西拱坊：王都皇家纹章主旗 (1:1 零拉伸) | 东拱坊：圣阿斯拉星穹主旗 (2:3 零拉伸)
  buildFestivalArch(-22.8, { key: 'crest_royal_capital', w: 1.32, h: 1.34 }, 0xfbbf24, 0.4);
  buildFestivalArch(22.8, { key: 'banner_asra_grand', w: 0.96, h: 1.44 }, 0x38bdf8, 2.1);

  // 1.5 【大理石宝瓶栏杆】（LatheGeometry 古典车制大理石宝瓶柱 + 多阶扶手线脚 + 可选蓝金星徽方墩）
  const vaseBalusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.092, 0.07),
    new THREE.Vector2(0.062, 0.12),
    new THREE.Vector2(0.048, 0.17),
    new THREE.Vector2(0.104, 0.30),
    new THREE.Vector2(0.112, 0.38),
    new THREE.Vector2(0.086, 0.48),
    new THREE.Vector2(0.046, 0.56),
    new THREE.Vector2(0.074, 0.63),
    new THREE.Vector2(0.084, 0.68),
  ], 14));

  function buildMarbleVaseBalustrade(parent, { x0, x1, yBase = 0, z = 4.08, step = 0.52, withEndPiers = true, name = '' }) {
    const bg = new THREE.Group();
    if (name) bg.name = name;
    const len = Math.max(0.6, x1 - x0);
    const midX = (x0 + x1) * 0.5;
    // 多阶底座线脚 + 香槟金细压条 + 顶扶手线脚
    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.15, 0.32)), whiteMarbleMat);
    basePlinth.position.set(midX, yBase + 0.075, z);
    const baseBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.055, 0.26)), carvedMarbleMat);
    baseBead.position.set(midX, yBase + 0.175, z);
    const railUnder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.055, 0.22)), carvedMarbleMat);
    railUnder.position.set(midX, yBase + 0.855, z);
    const railGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.020, 0.25)), brassMat);
    railGold.position.set(midX, yBase + 0.890, z);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + (withEndPiers ? 0.06 : 0.0), 0.10, 0.32)), carvedMarbleMat);
    railTop.position.set(midX, yBase + 0.945, z);
    bg.add(basePlinth, baseBead, railUnder, railGold, railTop);

    // InstancedMesh 批量排布光滑车制大理石宝瓶柱
    const margin = withEndPiers ? 0.34 : 0.22;
    const cnt = Math.max(2, Math.floor((len - margin * 2) / step) + 1);
    const inst = new THREE.InstancedMesh(vaseBalusterGeo, carvedMarbleMat, cnt);
    const bDummy = new THREE.Object3D();
    for (let i = 0; i < cnt; i++) {
      const bx = (x0 + margin) + (cnt > 1 ? (i / (cnt - 1)) * (len - margin * 2) : (len - margin * 2) * 0.5);
      bDummy.position.set(bx, yBase + 0.19, z);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.setScalar(1);
      bDummy.updateMatrix();
      inst.setMatrixAt(i, bDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    bg.add(inst);

    // 两端雕花大理石望柱（带蓝金星徽与鎏金宝珠顶，供自由端与翼段使用）
    if (withEndPiers) {
      [x0, x1].forEach((px) => {
        const pierBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.16, 0.46)), carvedMarbleMat);
        pierBase.position.set(px, yBase + 0.08, z);
        const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.92, 0.38)), whiteMarbleMat);
        pier.position.set(px, yBase + 0.58, z);
        const pNeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.04, 0.42)), brassMat);
        pNeck.position.set(px, yBase + 1.02, z);
        const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.10, 0.48)), carvedMarbleMat);
        pCap.position.set(px, yBase + 1.08, z);
        const pMedallion = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.10, 0)), brassMat);
        pMedallion.scale.set(0.9, 0.9, 0.35);
        pMedallion.position.set(px, yBase + 0.58, z + 0.20);
        const pFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), brassMat);
        pFinial.position.set(px, yBase + 1.23, z);
        bg.add(pierBase, pier, pNeck, pCap, pMedallion, pFinial);
      });
    }
    parent.add(bg);
    return bg;
  }

  // 前景南缘分段护栏（移至 z = 4.30 与中央花箱齐平，严格避让外侧两座雪瓷花箱 -17.5 / +18.2 与南侧路灯/长椅，零穿插！）
  const fgSections = [
    [-21.5, -19.05],
    [-15.95, -13.5],
    [14.0, 16.65],
    [19.75, 21.8],
  ];
  fgSections.forEach(([x0, x1], sIdx) => {
    buildMarbleVaseBalustrade(group, { x0, x1, yBase: 0, z: 4.30, step: 0.48, name: `south_balustrade_${sIdx}` });
  });

  // 前景枫丹精雕雪瓷大理石花槽（三阶倒角基座 + 四角雕花壁柱 + 倒角外挑压顶口沿 + 香槟金嵌条 + 皇家蓝八芒星饰板，彻底淘汰简陋方块花箱！）
  const flowerBoxPositions = [
    { x: -17.5, z: 4.05 },
    { x: -11.2, z: 4.25 },
    { x: -4.05, z: 4.30 },
    { x: 4.85,  z: 4.30 },
    { x: 11.4,  z: 4.05 },
    { x: 18.2,  z: 4.25 },
  ];
  const flowerMatBlue = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.5,
  }));
  const flowerMatGold = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.55, roughness: 0.5,
  }));
  const bushLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x164e3f, roughness: 0.82 }));
  function makeBevelRectGeo(w, h, d, bev = 0.022) {
    const sh = new THREE.Shape();
    const hw = Math.max(0.02, w * 0.5 - bev);
    const hd = Math.max(0.02, d * 0.5 - bev);
    sh.moveTo(-hw, -hd);
    sh.lineTo(hw, -hd);
    sh.lineTo(hw, hd);
    sh.lineTo(-hw, hd);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.01, h - bev * 2),
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 2,
    });
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, -(h - bev * 2) * 0.5, 0);
    return tracker.geo(g);
  }
  const troughFootGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.125, 0.075, 8));
  const troughPlinth0Geo = makeBevelRectGeo(1.74, 0.075, 0.78, 0.016);
  const troughPlinth1Geo = makeBevelRectGeo(1.62, 0.065, 0.68, 0.014);
  const troughBodyGeo = makeBevelRectGeo(1.52, 0.31, 0.60, 0.016);
  const troughPilGeo = makeBevelRectGeo(0.14, 0.34, 0.14, 0.014);
  const troughPilCapGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.030, 0.16));
  const troughCopingUnderGeo = makeBevelRectGeo(1.60, 0.042, 0.68, 0.010);
  const troughCopingGeo = makeBevelRectGeo(1.72, 0.072, 0.78, 0.018);
  const troughTrimGeo = tracker.geo(new THREE.BoxGeometry(1.62, 0.026, 0.70));
  const troughGoldBaseTrimGeo = tracker.geo(new THREE.BoxGeometry(1.64, 0.022, 0.70));
  const troughRecessGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.19, 0.028));
  const troughGoldFrameGeo = tracker.geo(new THREE.BoxGeometry(1.20, 0.24, 0.020));
  const troughRosetteRingGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 6, 16));
  const troughRosetteStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  const soilBedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: richSoilTex.map ? 0xffffff : 0x563d2c,
    map: richSoilTex.map,
    bumpMap: richSoilTex.bumpMap,
    bumpScale: 0.028,
    roughness: 0.92,
    metalness: 0.02,
  }));
  // 带微起伏颗粒质感的拱形深棕营养土基座（告别平面死黑矩形孔！）
  function buildMoundedSoilGeo(w, d, crownH) {
    const geo = new THREE.BoxGeometry(w, 0.055, d, 14, 1, 6);
    const pos = geo.attributes.position;
    const hw = w * 0.5;
    const hd = d * 0.5;
    for (let i = 0; i < pos.count; i++) {
      const vy = pos.getY(i);
      if (vy > 0) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const nx = vx / hw;
        const nz = vz / hd;
        const dome = Math.max(0, 1.0 - (nx * nx * 0.72 + nz * nz * 0.85));
        const bump = (Math.sin(vx * 11.4 + vz * 7.2) * 0.5 + Math.cos(vx * 6.8 - vz * 13.5) * 0.5) * 0.012;
        pos.setY(i, vy + dome * crownH + bump);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const troughSoilGeo = buildMoundedSoilGeo(1.44, 0.52, 0.068);
  flowerBoxPositions.forEach((fp, idx) => {
    const fg = new THREE.Group();
    fg.name = `fg_marble_planter_${idx}`;
    fg.userData.isFgPlanter = true;
    fg.position.set(fp.x, 0, fp.z);

    // 阶梯倒角底座 + 四角八棱承脚 + 香槟金底座嵌条
    const plinth0 = new THREE.Mesh(troughPlinth0Geo, carvedMarbleMat);
    plinth0.position.y = 0.038;
    plinth0.receiveShadow = true;
    const plinth1 = new THREE.Mesh(troughPlinth1Geo, whiteMarbleMat);
    plinth1.position.y = 0.105;
    plinth1.receiveShadow = true;
    const baseGold = new THREE.Mesh(troughGoldBaseTrimGeo, brassMat);
    baseGold.position.y = 0.140;
    const box = new THREE.Mesh(troughBodyGeo, whiteMarbleMat);
    box.position.y = 0.295;
    box.castShadow = true;
    box.receiveShadow = true;
    // 四角雕花壁柱与香槟金柱头
    [[-0.73, -0.27], [0.73, -0.27], [-0.73, 0.27], [0.73, 0.27]].forEach(([cx, cz]) => {
      const foot = new THREE.Mesh(troughFootGeo, carvedMarbleMat);
      foot.position.set(cx, 0.038, cz);
      const pil = new THREE.Mesh(troughPilGeo, carvedMarbleMat);
      pil.position.set(cx, 0.295, cz);
      const pCap = new THREE.Mesh(troughPilCapGeo, brassMat);
      pCap.position.set(cx, 0.448, cz);
      fg.add(foot, pil, pCap);
    });
    // 两阶倒角外挑压顶口沿 + 香槟金腰带
    const copingUnder = new THREE.Mesh(troughCopingUnderGeo, carvedMarbleMat);
    copingUnder.position.y = 0.460;
    const coping = new THREE.Mesh(troughCopingGeo, carvedMarbleMat);
    coping.position.y = 0.502;
    coping.castShadow = true;
    const trim = new THREE.Mesh(troughTrimGeo, brassMat);
    trim.position.y = 0.445;
    const soil = new THREE.Mesh(troughSoilGeo, soilBedMat);
    soil.name = `fg_marble_planter_soil_${idx}`;
    soil.position.y = 0.508;
    soil.receiveShadow = true;

    // 前后双面皇家蓝金线脚凹饰板 + 立体鎏金星徽圆花
    [-1, 1].forEach((sz) => {
      const gf = new THREE.Mesh(troughGoldFrameGeo, brassMat);
      gf.position.set(0, 0.295, sz * 0.304);
      const bp = new THREE.Mesh(troughRecessGeo, royalBlueEnamelMat);
      bp.position.set(0, 0.295, sz * 0.310);
      const rRing = new THREE.Mesh(troughRosetteRingGeo, brassMat);
      rRing.position.set(0, 0.295, sz * 0.326);
      const rStar = new THREE.Mesh(troughRosetteStarGeo, brassMat);
      rStar.scale.set(1.0, 1.0, 0.36);
      rStar.position.set(0, 0.295, sz * 0.330);
      fg.add(gf, bp, rRing, rStar);
    });

    // 基础兜底花丛（启用 near 增强层时自动可逆替换为饱满前中后三层花灌与翻沿垂花枝蔓）
    const foliage = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.32, 0.46)), bushLeafMat);
    foliage.position.y = 0.58;
    fg.add(plinth0, plinth1, baseGold, box, copingUnder, coping, trim, soil, foliage);
    for (let k = 0; k < 5; k++) {
      const fl = new THREE.Mesh(
        tracker.geo(new THREE.DodecahedronGeometry(0.11, 0)),
        (k + idx) % 2 === 0 ? flowerMatBlue : flowerMatGold
      );
      fl.position.set(-0.5 + k * 0.25, 0.78 + (k % 2) * 0.08, (k % 2 - 0.5) * 0.16);
      fg.add(fl);
    }
    group.add(fg);
  });

  // 广场边缘高挑枫丹行道树（自然舒展 scale 0.95 零二次压扁 + 精雕三阶八角雪瓷树池围石与香槟金压边，全员距北墙 >= 3.0m、树冠距北墙/栏杆/华盖亭/飞舟 >= 0.5m 零穿模！）
  const treePlanterStep0Geo = tracker.geo(new THREE.CylinderGeometry(0.84, 0.90, 0.12, 8));
  const treePlanterStep1Geo = tracker.geo(new THREE.CylinderGeometry(0.76, 0.80, 0.10, 8));
  const treePlanterWallGeo = tracker.geo(new THREE.CylinderGeometry(0.70, 0.74, 0.30, 8));
  const treePlanterBlueBandGeo = tracker.geo(new THREE.CylinderGeometry(0.728, 0.738, 0.11, 8, 1, true));
  const treePlanterCopingGeo = tracker.geo(new THREE.TorusGeometry(0.72, 0.062, 8, 8));
  const treePlanterGoldTopGeo = tracker.geo(new THREE.TorusGeometry(0.765, 0.018, 6, 8));
  const treePlanterGoldBotGeo = tracker.geo(new THREE.TorusGeometry(0.785, 0.016, 6, 8));
  const treePlanterRibGeo = tracker.geo(new THREE.BoxGeometry(0.085, 0.32, 0.095));
  const treePlanterStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));
  const treePlanterSoilGeo = tracker.geo(new THREE.CircleGeometry(0.67, 8));
  const treeSpecs = [
    { x: -26.80, z: -5.60, style: 'mapleBlue', scale: 0.95, seed: 11, name: 'west_blue_maple',  ry: Math.PI },
    { x: -7.50,  z: -5.42, style: 'mapleRed',  scale: 0.95, seed: 23, name: 'left_red_maple',   ry: 0 },
    { x: 7.60,   z: -5.45, style: 'mapleBlue', scale: 0.95, seed: 37, name: 'right_blue_maple', ry: 0 },
    { x: 26.80,  z: -5.55, style: 'cherry',    scale: 0.95, seed: 51, name: 'east_cherry_tree', ry: 0 },
  ];
  treeSpecs.forEach((td, tidx) => {
    const planter = new THREE.Group();
    planter.name = `tree_planter_${td.name}`;
    planter.position.set(td.x, 0, td.z);
    const pStep0 = new THREE.Mesh(treePlanterStep0Geo, carvedMarbleMat);
    pStep0.position.y = 0.06;
    pStep0.receiveShadow = true;
    const pStep1 = new THREE.Mesh(treePlanterStep1Geo, whiteMarbleMat);
    pStep1.position.y = 0.16;
    pStep1.receiveShadow = true;
    const pWall = new THREE.Mesh(treePlanterWallGeo, whiteMarbleMat);
    pWall.position.y = 0.34;
    pWall.castShadow = true;
    pWall.receiveShadow = true;
    const pBlueBand = new THREE.Mesh(treePlanterBlueBandGeo, royalBlueEnamelMat);
    pBlueBand.position.y = 0.33;
    const pCoping = new THREE.Mesh(treePlanterCopingGeo, carvedMarbleMat);
    pCoping.rotation.x = Math.PI * 0.5;
    pCoping.rotation.z = Math.PI / 8;
    pCoping.position.y = 0.50;
    const pGoldTop = new THREE.Mesh(treePlanterGoldTopGeo, brassMat);
    pGoldTop.rotation.x = Math.PI * 0.5;
    pGoldTop.rotation.z = Math.PI / 8;
    pGoldTop.position.y = 0.445;
    const pGoldBot = new THREE.Mesh(treePlanterGoldBotGeo, brassMat);
    pGoldBot.rotation.x = Math.PI * 0.5;
    pGoldBot.rotation.z = Math.PI / 8;
    pGoldBot.position.y = 0.205;
    const pSoil = new THREE.Mesh(treePlanterSoilGeo, soilBedMat);
    pSoil.rotation.x = -Math.PI * 0.5;
    pSoil.rotation.z = Math.PI / 8;
    pSoil.position.y = 0.46;
    // 八角转角雕花石肋柱与香槟金星钉
    for (let c = 0; c < 8; c++) {
      const ca = (c / 8) * Math.PI * 2 + Math.PI / 8;
      const rib = new THREE.Mesh(treePlanterRibGeo, carvedMarbleMat);
      rib.position.set(Math.cos(ca) * 0.72, 0.34, Math.sin(ca) * 0.72);
      rib.rotation.y = -ca;
      const stud = new THREE.Mesh(treePlanterStudGeo, brassMat);
      stud.position.set(Math.cos(ca) * 0.77, 0.34, Math.sin(ca) * 0.77);
      planter.add(rib, stud);
    }
    planter.add(pStep0, pStep1, pWall, pBlueBand, pCoping, pGoldTop, pGoldBot, pSoil);
    group.add(planter);

    const tr = H.createStylizedTree(tracker, { style: td.style, scale: td.scale, seed: td.seed, inPlanter: true });
    tr.group.name = `tree_canopy_${td.name}`;
    tr.group.userData.treeIndex = tidx;
    if (td.ry) tr.group.rotation.y = td.ry;
    tr.group.position.set(td.x, 0.32, td.z);
    group.add(tr.group);
    trees.push(tr);
  });

  // 1.6 广场北缘枫丹石雕露台护墙（分段倒角放射状石拱券块 + 楔形拱心石 + 柱头柱础壁柱，彻底淘汰光滑弯管拱！）+ 连续大理石宝瓶栏杆
  const darkStoneWallMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x9aa8bf,
    map: darkStoneTex,
    roughness: 0.72,
    metalness: 0.08,
  }, 'ashlar', 4, 2, { normalStrength: 0.85 })));
  wetSurfaces.push({ mat: darkStoneWallMat, dryRough: 0.72, wetRough: 0.24, dryMetal: 0.08, wetMetal: 0.22 });
  // 专用于隅石与石拱券块的带 ashlar PBR 法线纹理雪瓷灰石材质（明暗起伏更立体）
  const ashlarTrimMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xdde7f5,
    map: porcelainStoneTex,
    roughness: 0.56,
    metalness: 0.06,
    emissiveIntensity: 0,
  }, 'ashlar', 2, 2, { normalStrength: 0.78 })));
  const ashlarShadeMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xc8d5e8,
    map: porcelainStoneTex,
    roughness: 0.62,
    metalness: 0.06,
    emissiveIntensity: 0,
  }, 'ashlar', 2, 2, { normalStrength: 0.82 })));
  wetSurfaces.push(
    { mat: ashlarTrimMat, dryRough: 0.56, wetRough: 0.20, dryMetal: 0.06, wetMetal: 0.22 },
    { mat: ashlarShadeMat, dryRough: 0.62, wetRough: 0.22, dryMetal: 0.06, wetMetal: 0.22 }
  );

  const northWallGroup = new THREE.Group();
  northWallGroup.name = 'north_retaining_wall';
  const northRetainingWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 1.45, 0.72)), darkStoneWallMat);
  northRetainingWall.position.set(0, 0.725, -9.5);
  northRetainingWall.receiveShadow = true;
  const northWallPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58.4, 0.24, 0.92)), ashlarTrimMat);
  northWallPlinth.position.set(0, 0.12, -9.48);
  const northWallCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58.4, 0.18, 0.96)), ashlarTrimMat);
  northWallCoping.position.set(0, 1.54, -9.5);
  const northWallGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58.4, 0.032, 0.98)), brassMat);
  northWallGoldLine.position.set(0, 1.44, -9.5);
  northWallGroup.add(northRetainingWall, northWallPlinth, northWallCoping, northWallGoldLine);

  // 北缘挡土墙正面【分段倒角放射状石拱券块（9 块楔形拱石）+ 雕花拱心石 + 阶梯柱础柱头壁柱】
  const wallPilPlinthGeo = makeBevelRectGeo(0.36, 0.14, 0.20, 0.014);
  const wallPilShaftGeo = makeBevelRectGeo(0.24, 1.02, 0.14, 0.012);
  const wallPilImpostGeo = makeBevelRectGeo(0.36, 0.10, 0.20, 0.014);
  const wallPilNeckGeo = tracker.geo(new THREE.BoxGeometry(0.29, 0.034, 0.17));
  const wallNicheBackGeo = tracker.geo(new THREE.BoxGeometry(1.78, 0.88, 0.04));
  const wallNicheSemicircleGeo = tracker.geo(new THREE.CircleGeometry(0.84, 24, 0, Math.PI));

  // 构造单个倒角楔形拱券石几何体（ExtrudeGeometry，沿径向排列 9 块形成真实砌石弧拱）
  function buildVoussoirGeo(rIn, rOut, halfAng, depth, bev = 0.012) {
    const sh = new THREE.Shape();
    const a0 = -halfAng;
    const a1 = halfAng;
    sh.moveTo(Math.sin(a0) * rIn, Math.cos(a0) * rIn);
    sh.lineTo(Math.sin(a0) * rOut, Math.cos(a0) * rOut);
    sh.lineTo(Math.sin(a1) * rOut, Math.cos(a1) * rOut);
    sh.lineTo(Math.sin(a1) * rIn, Math.cos(a1) * rIn);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 2,
    });
    g.translate(0, 0, -depth * 0.5);
    return tracker.geo(g);
  }
  const voussoirGeo = buildVoussoirGeo(0.75, 0.94, 0.148, 0.09, 0.011);
  const keystoneGeo = buildVoussoirGeo(0.73, 1.00, 0.155, 0.13, 0.014);
  const keystoneGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));

  for (let bx = -24.7; bx <= 24.8; bx += 2.6) {
    const pBase = new THREE.Mesh(wallPilPlinthGeo, ashlarTrimMat);
    pBase.position.set(bx, 0.29, -9.11);
    const pShaft = new THREE.Mesh(wallPilShaftGeo, whiteMarbleMat);
    pShaft.position.set(bx, 0.84, -9.12);
    const pNeck = new THREE.Mesh(wallPilNeckGeo, brassMat);
    pNeck.position.set(bx, 1.32, -9.11);
    const pCap = new THREE.Mesh(wallPilImpostGeo, ashlarTrimMat);
    pCap.position.set(bx, 1.39, -9.10);
    northWallGroup.add(pBase, pShaft, pNeck, pCap);

    if (bx + 2.6 <= 24.9) {
      const midX = bx + 1.3;
      const springY = 0.48;
      // 深凹拱龛阴影底背
      const nicheRect = new THREE.Mesh(wallNicheBackGeo, recessShadowMat);
      nicheRect.position.set(midX, 0.44, -9.135);
      const nicheTop = new THREE.Mesh(wallNicheSemicircleGeo, recessShadowMat);
      nicheTop.position.set(midX, springY, -9.114);
      northWallGroup.add(nicheRect, nicheTop);

      // 9 块放射状倒角楔形石拱券块（中间第 5 块为加高外凸雕花拱心石 + 香槟金星钉）
      const vCount = 9;
      for (let v = 0; v < vCount; v++) {
        const isKey = v === 4;
        const frac = (v + 0.5) / vCount; // 0..1
        const theta = (frac - 0.5) * Math.PI * 0.94; // -0.47pi .. +0.47pi
        const vMesh = new THREE.Mesh(
          isKey ? keystoneGeo : voussoirGeo,
          isKey ? ashlarTrimMat : (v % 2 === 0 ? ashlarTrimMat : ashlarShadeMat)
        );
        vMesh.position.set(midX, springY, isKey ? -9.085 : -9.102);
        vMesh.rotation.z = -theta;
        northWallGroup.add(vMesh);
        if (isKey) {
          const gem = new THREE.Mesh(keystoneGemGeo, brassMat);
          gem.scale.set(1.0, 1.2, 0.45);
          gem.position.set(midX, springY + 0.87, -9.01);
          northWallGroup.add(gem);
        }
      }
    }
  }
  group.add(northWallGroup);

  // 北露台全线连续大理石宝瓶栏杆（每 6m 一段带雕花望柱，彻底告别与冗余拱柱互插打架！）
  for (let wx = -24; wx < 24; wx += 6) {
    buildMarbleVaseBalustrade(group, {
      x0: wx,
      x1: wx + 6,
      yBase: 1.6,
      z: -9.5,
      step: 0.54,
      withEndPiers: true,
      name: `north_balustrade_${Math.round((wx + 24) / 6)}`,
    });
  }

  const warmWinTex = safeTex(() => worldTex?.windowPanes?.(true));
  const coolWinTex = safeTex(() => worldTex?.windowPanes?.(false));
  const warmWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmWinTex,
    emissiveMap: warmWinTex,
    emissive: new THREE.Color(0xffca68),
    emissiveIntensity: 0.85,
    roughness: 0.25,
  }));
  const coolWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: coolWinTex,
    emissiveMap: coolWinTex,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.80,
    roughness: 0.22,
  }));
  const cottageWallMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xb8c4d9,
    map: halfTimberTex,
    roughness: 0.84,
  }, 'plaster', 2, 2, { normalStrength: 0.62 })));
  const roofMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x3b4d78,
    map: slateTex,
    roughness: 0.68,
    metalness: 0.16,
  }, 'ashlar', 5, 3, { normalStrength: 0.72 })));

  // 中远景王都哥特商楼与礼堂立面群（贴壁倒角 ashlar 纹理雪瓷隅石外凸 <= 0.025m + 屋檐全宽齿饰 + 窗台托石/雕花阳台栏杆 + 哥特山花 + 老虎窗）
  const houseSpecs = [
    { x: -24.5, w: 6.2, h: 7.4, z: -11.5, cool: false, hall: false },
    { x: -17.5, w: 5.8, h: 7.2, z: -12.4, cool: false, hall: true },
    { x: -11.2, w: 5.6, h: 8.2, z: -12.8, cool: true, hall: false },
    { x: -4.8,  w: 6.0, h: 8.0, z: -13.2, cool: false, hall: true },
    { x: 5.8,   w: 5.8, h: 7.9, z: -13.0, cool: true, hall: true },
    { x: 12.2,  w: 6.2, h: 8.0, z: -13.4, cool: false, hall: false },
    { x: 18.8,  w: 6.0, h: 8.4, z: -12.2, cool: true, hall: true },
    { x: 25.0,  w: 6.4, h: 7.5, z: -11.5, cool: false, hall: false },
  ];

  // 共享轻薄精致倒角雪瓷隅石几何体（ExtrudeGeometry bevel 倒角，正/侧面外凸严格 <= 0.025m，彻底消灭 30cm 粗糙积木块！）
  function makeBeveledQuoinGeo(w, h, d, bev = 0.010) {
    const sh = new THREE.Shape();
    const hw = Math.max(0.008, w * 0.5 - bev);
    const hh = Math.max(0.012, h * 0.5 - bev);
    sh.moveTo(-hw, -hh);
    sh.lineTo(hw, -hh);
    sh.lineTo(hw, hh);
    sh.lineTo(-hw, hh);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.012, d - bev * 2),
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 2,
    });
    g.translate(0, 0, -(d - bev * 2) * 0.5);
    return tracker.geo(g);
  }
  const quoinLongGeo = makeBeveledQuoinGeo(0.32, 0.38, 0.044, 0.009);
  const quoinShortGeo = makeBeveledQuoinGeo(0.20, 0.38, 0.040, 0.009);
  const quoinSideGeo = makeBeveledQuoinGeo(0.042, 0.38, 0.28, 0.009);
  const winCorbelGeo = makeBeveledQuoinGeo(0.11, 0.22, 0.20, 0.012);
  const winKeyGeo = makeBeveledQuoinGeo(0.15, 0.22, 0.14, 0.012);
  const winDripGeo = makeBeveledQuoinGeo(1.34, 0.10, 0.28, 0.014);
  const julietPostGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 6));
  const julietBarGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.026, 0.032));
  const julietGoldGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.022, 0.036));
  const julietScrollGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.010, 6, 12));
  const winBoxBloomGeo = tracker.geo(new THREE.DodecahedronGeometry(0.068, 0));
  const winBoxLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x265946, roughness: 0.80 }));
  const winBoxRoseMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffc8dc, emissive: new THREE.Color(0x9f1239), emissiveIntensity: 0.16, roughness: 0.52 }));
  const winBoxFrostMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc8ebff, emissive: new THREE.Color(0x0284c7), emissiveIntensity: 0.18, roughness: 0.48 }));

  houseSpecs.forEach((hs, hIdx) => {
    const hg = new THREE.Group();
    hg.name = `north_house_${hIdx}`;
    hg.position.set(hs.x, 0, hs.z);
    const depth = 3.8;
    const frontZ = depth * 0.5;

    // 底层石基 + 主体墙身 + 双阶楼层腰线 + 出挑檐口与全宽齿饰
    const bodyMat = hs.hall ? whiteMarbleMat : cottageWallMat;
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w, hs.h, depth)), bodyMat);
    body.position.y = hs.h * 0.5;
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.16, 1.35, depth + 0.16)), darkStoneWallMat);
    plinth.position.y = 0.675;
    const belt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.14, 0.18, depth + 0.14)), ashlarTrimMat);
    belt.position.y = hs.h * 0.5;
    const beltGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.16, 0.032, depth + 0.16)), brassMat);
    beltGold.position.y = hs.h * 0.5 + 0.105;
    const corniceUnder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.24, 0.12, depth + 0.24)), ashlarShadeMat);
    corniceUnder.position.y = hs.h - 0.10;
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.42, 0.26, depth + 0.40)), ashlarTrimMat);
    cornice.position.y = hs.h + 0.08;
    const corniceGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.28, 0.032, depth + 0.28)), brassMat);
    corniceGold.position.y = hs.h - 0.02;
    hg.add(body, plinth, belt, beltGold, corniceUnder, cornice, corniceGold);

    // 屋檐全宽经典齿饰块（Dentil Molding）
    const eaveDentilCount = Math.floor((hs.w - 0.4) / 0.34);
    for (let d = 0; d < eaveDentilCount; d++) {
      const dx = -(eaveDentilCount - 1) * 0.17 + d * 0.34;
      const dt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.11, 0.12)), ashlarTrimMat);
      dt.position.set(dx, hs.h - 0.16, frontZ + 0.12);
      hg.add(dt);
    }

    // 两侧建筑转角【贴壁轻薄倒角雪瓷隅石（ashlar PBR 纹理 + 交替明暗起伏 + 外凸严格 <= 0.025m，彻底消除外悬积木块！）】
    const quoinStep = 0.44;
    const qCnt = Math.max(8, Math.floor((hs.h - 1.55) / quoinStep));
    [-1, 1].forEach((side) => {
      // 转角纤细壁柱收口竖线脚（紧贴墙角）
      const pilStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, hs.h - 1.45, 0.032)), ashlarShadeMat);
      pilStrip.position.set(side * (hs.w * 0.5 - 0.045), 1.35 + (hs.h - 1.45) * 0.5, frontZ + 0.008);
      hg.add(pilStrip);

      for (let q = 0; q < qCnt; q++) {
        const qy = 1.60 + q * quoinStep;
        if (Math.abs(qy - hs.h * 0.5) < 0.20 || qy > hs.h - 0.32) continue;
        const isLong = q % 2 === 0;
        const qw = isLong ? 0.32 : 0.20;
        const qMat = isLong ? ashlarTrimMat : ashlarShadeMat;
        // 正面贴壁倒角隅石：外边缘严格对齐 hs.w * 0.5 + 0.016，正面外凸仅 0.024m！
        const frontQuoin = new THREE.Mesh(isLong ? quoinLongGeo : quoinShortGeo, qMat);
        frontQuoin.position.set(side * (hs.w * 0.5 - qw * 0.5 + 0.016), qy, frontZ + 0.002);
        // 侧面回转倒角隅石：紧贴侧墙，外凸仅 0.022m，无缝包角
        const sideQuoin = new THREE.Mesh(quoinSideGeo, qMat);
        sideQuoin.position.set(side * (hs.w * 0.5 + 0.001), qy, frontZ - 0.125);
        hg.add(frontQuoin, sideQuoin);
      }
    });

    // 陡峭双坡石板瓦屋顶 + 实体面街【哥特三角山花（Pediment Gable）】+ 鎏金星徽浮雕
    const roofRise = 3.1;
    const roofPitch = Math.atan2(roofRise, depth * 0.56);
    const slopeLen = Math.hypot(depth * 0.58, roofRise) + 0.25;
    [-1, 1].forEach((s) => {
      const slope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.56, 0.16, slopeLen)), roofMat);
      slope.position.set(0, hs.h + 0.18 + roofRise * 0.5, s * depth * 0.28);
      slope.rotation.x = s * roofPitch;
      hg.add(slope);
    });
    const ridgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.6, 0.18, 0.2)), brassMat);
    ridgeGold.position.set(0, hs.h + 0.2 + roofRise, 0);
    hg.add(ridgeGold);

    // 面街中央【精雕哥特三角山花（阶梯石/木檐线脚 + 深凹鼓墙 + 辐射花窗棂玫瑰圆窗）】
    const pedW = hs.w * 0.58;
    const pedH = 2.25;
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-pedW * 0.5, 0);
    pedShape.lineTo(pedW * 0.5, 0);
    pedShape.lineTo(0, pedH);
    pedShape.closePath();
    const pedMesh = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(pedShape, { depth: 1.55, bevelEnabled: false })),
      hs.hall ? whiteMarbleMat : cottageWallMat
    );
    pedMesh.position.set(0, hs.h + 0.18, frontZ - 1.52);

    // 山花底部水平石檐线脚 + 齿饰块（Dentil Molding）
    const pedBaseCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pedW + 0.42, 0.18, 0.42)), ashlarTrimMat);
    pedBaseCornice.position.set(0, hs.h + 0.22, frontZ + 0.12);
    const pedTrimBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pedW + 0.24, 0.06, 0.34)), hs.hall ? brassMat : darkWoodMat);
    pedTrimBand.position.set(0, hs.h + 0.34, frontZ + 0.10);
    hg.add(pedBaseCornice, pedTrimBand);
    for (let d = -3; d <= 3; d++) {
      const dentil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.12, 0.14)), ashlarTrimMat);
      dentil.position.set(d * (pedW * 0.13), hs.h + 0.10, frontZ + 0.22);
      hg.add(dentil);
    }

    // 双层出挑斜檐线脚 + 石板瓦山花屋面 + 两侧装饰立柱/木撑
    const pedPitch = Math.atan2(pedH, pedW * 0.5);
    const pedLen = Math.hypot(pedW * 0.58, pedH + 0.26);
    const pedTrimMat = hs.hall ? ashlarTrimMat : darkWoodMat;
    [-1, 1].forEach((side) => {
      const rakeSlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pedLen + 0.14, 0.16, 1.72)), roofMat);
      rakeSlate.position.set(side * pedW * 0.26, hs.h + 0.32 + pedH * 0.5, frontZ - 0.66);
      rakeSlate.rotation.z = side * -pedPitch;
      const rakeMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pedLen, 0.20, 0.34)), pedTrimMat);
      rakeMolding.position.set(side * pedW * 0.27, hs.h + 0.22 + pedH * 0.5, frontZ + 0.12);
      rakeMolding.rotation.z = side * -pedPitch;
      const rakeInner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pedLen * 0.86, 0.08, 0.22)), brassMat);
      rakeInner.position.set(side * pedW * 0.24, hs.h + 0.16 + pedH * 0.45, frontZ + 0.10);
      rakeInner.rotation.z = side * -pedPitch;
      const sidePil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.82, 0.16)), pedTrimMat);
      sidePil.position.set(side * (pedW * 0.34), hs.h + 0.68, frontZ + 0.06);
      hg.add(rakeSlate, rakeMolding, rakeInner, sidePil);
    });

    // 深凹玫瑰窗框 + 8 辐石/铜放射花窗棂（Mullioned Rose Tracery）
    const pedRoseRecess = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.44, 0.44, 0.14, 18)), recessShadowMat);
    pedRoseRecess.rotation.x = Math.PI * 0.5;
    pedRoseRecess.position.set(0, hs.h + 0.98, frontZ + 0.05);
    const pedRoseStone = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.075, 8, 20)), ashlarTrimMat);
    pedRoseStone.position.set(0, hs.h + 0.98, frontZ + 0.12);
    const pedRose = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.042, 8, 20)), brassMat);
    pedRose.position.set(0, hs.h + 0.98, frontZ + 0.15);
    const pedRoseHub = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.025, 6, 14)), brassMat);
    pedRoseHub.position.set(0, hs.h + 0.98, frontZ + 0.16);
    const pedRoseGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.35, 18)), hs.cool ? coolWinMat : warmWinMat);
    pedRoseGlass.position.set(0, hs.h + 0.98, frontZ + 0.11);
    for (let sp = 0; sp < 4; sp++) {
      const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.036, 0.04)), brassMat);
      spoke.position.set(0, hs.h + 0.98, frontZ + 0.145);
      spoke.rotation.z = (sp / 4) * Math.PI;
      hg.add(spoke);
    }
    const pedFin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.075, 0.62, 8)), brassMat);
    pedFin.position.set(0, hs.h + pedH + 0.56, frontZ + 0.12);
    const pedFinOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.09, 10, 8)), brassMat);
    pedFinOrb.position.set(0, hs.h + pedH + 0.88, frontZ + 0.12);
    hg.add(pedMesh, pedRoseRecess, pedRoseStone, pedRose, pedRoseHub, pedRoseGlass, pedFin, pedFinOrb);

    // 屋顶两侧【双坡人字石板瓦哥特老虎窗（Gabled Tiled Dormers，彻底替换塑料锥帽！）】
    const dGableShape = new THREE.Shape();
    dGableShape.moveTo(-0.50, 0);
    dGableShape.lineTo(0.50, 0);
    dGableShape.lineTo(0, 0.54);
    dGableShape.closePath();
    const dGableGeo = tracker.geo(new THREE.ExtrudeGeometry(dGableShape, { depth: 1.06, bevelEnabled: false }));
    [-hs.w * 0.32, hs.w * 0.32].forEach((dx) => {
      const dm = new THREE.Group();
      dm.position.set(dx, hs.h + 0.55, frontZ * 0.62);
      const dBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 1.02, 1.04)), ashlarTrimMat);
      dBody.position.y = 0.51;
      const dGable = new THREE.Mesh(dGableGeo, ashlarTrimMat);
      dGable.position.set(0, 1.02, -0.52);
      // 人字双坡石板瓦屋面 + 屋脊 + 出挑木封檐板
      const dPitch = Math.atan2(0.56, 0.54);
      [-1, 1].forEach((ds) => {
        const dSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.10, 1.24)), roofMat);
        dSlope.position.set(ds * 0.32, 1.32, 0.04);
        dSlope.rotation.z = ds * -dPitch;
        const dBarge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.075, 0.09)), darkWoodMat);
        dBarge.position.set(ds * 0.32, 1.26, 0.62);
        dBarge.rotation.z = ds * -dPitch;
        dm.add(dSlope, dBarge);
      });
      const dRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.09, 1.28)), brassMat);
      dRidge.position.set(0, 1.62, 0.04);
      const dFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 8, 8)), brassMat);
      dFinial.position.set(0, 1.72, 0.60);
      // 凹窗 + 窗台 + 锻铁纤细十字窗棂
      const dRec = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.72, 0.12)), recessShadowMat);
      dRec.position.set(0, 0.54, 0.48);
      const dGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.50, 0.62)), hs.cool ? coolWinMat : warmWinMat);
      dGlass.position.set(0, 0.54, 0.55);
      const dMullV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.64, 0.04)), darkIronMat);
      dMullV.position.set(0, 0.54, 0.565);
      const dMullH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.032, 0.04)), darkIronMat);
      dMullH.position.set(0, 0.60, 0.565);
      const dSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.09, 0.22)), ashlarTrimMat);
      dSill.position.set(0, 0.16, 0.54);
      dm.add(dBody, dGable, dRidge, dFinial, dRec, dGlass, dMullV, dMullH, dSill);
      hg.add(dm);
    });

    // 各层【深凹枫丹精雕石窗套（Recessed Molded Window Surrounds + 窗台双托石 + 倒角滴水窗楣 + 拱心石 + 二楼雕花铁艺小阳台花槽）】
    const cols = 3, rows = 2;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const wx = (k - 1) * (hs.w * 0.29);
        const wy = 2.35 + r * 2.45;
        const wRec = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 1.46, 0.18)), recessShadowMat);
        wRec.position.set(wx, wy, frontZ + 0.02);
        const wMesh = new THREE.Mesh(
          tracker.geo(new THREE.PlaneGeometry(0.90, 1.32)),
          (hs.cool && (r + k) % 2 === 0) ? coolWinMat : warmWinMat
        );
        wMesh.position.set(wx, wy, frontZ + 0.12);
        const wJambL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 1.54, 0.20)), ashlarTrimMat);
        wJambL.position.set(wx - 0.51, wy, frontZ + 0.07);
        const wJambR = wJambL.clone();
        wJambR.position.x = wx + 0.51;
        const wSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.13, 0.30)), ashlarTrimMat);
        wSill.position.set(wx, wy - 0.77, frontZ + 0.12);
        // 窗台下方成对倒角雕石托块（Window Sill Corbels）
        [-0.44, 0.44].forEach((cx) => {
          const corbel = new THREE.Mesh(winCorbelGeo, ashlarShadeMat);
          corbel.position.set(wx + cx, wy - 0.93, frontZ + 0.11);
          hg.add(corbel);
        });
        const wLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.15, 0.24)), ashlarTrimMat);
        wLintel.position.set(wx, wy + 0.79, frontZ + 0.10);
        const wDrip = new THREE.Mesh(winDripGeo, ashlarTrimMat);
        wDrip.position.set(wx, wy + 0.90, frontZ + 0.15);
        const wKey = new THREE.Mesh(winKeyGeo, ashlarShadeMat);
        wKey.position.set(wx, wy + 0.82, frontZ + 0.18);
        // 纤细深色锻铁十字窗棂（高雅通透不显钝重）
        const wMullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 1.34, 0.045)), darkIronMat);
        wMullion.position.set(wx, wy, frontZ + 0.145);
        const wTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.036, 0.045)), darkIronMat);
        wTransom.position.set(wx, wy + 0.15, frontZ + 0.145);
        hg.add(wRec, wMesh, wJambL, wJambR, wSill, wLintel, wDrip, wKey, wMullion, wTransom);

        // 二楼窗台加装精雕锻铁法式小阳台护栏 + 香槟金扶手 + 点缀窗台花簇
        if (r === 1) {
          const railZ = frontZ + 0.23;
          const railBaseY = wy - 0.70;
          const jTop = new THREE.Mesh(julietGoldGeo, brassMat);
          jTop.position.set(wx, railBaseY + 0.44, railZ);
          const jBot = new THREE.Mesh(julietBarGeo, darkIronMat);
          jBot.position.set(wx, railBaseY + 0.04, railZ);
          hg.add(jTop, jBot);
          for (let p = -3; p <= 3; p++) {
            const post = new THREE.Mesh(julietPostGeo, darkIronMat);
            post.position.set(wx + p * 0.17, railBaseY + 0.24, railZ);
            hg.add(post);
          }
          [-0.34, 0, 0.34].forEach((sx) => {
            const sc = new THREE.Mesh(julietScrollGeo, brassMat);
            sc.position.set(wx + sx, railBaseY + 0.24, railZ);
            hg.add(sc);
          });
          // 中央窗与交替侧窗置入精致雪瓷花盒绿叶与星花微簇
          if (k === 1 || (hIdx + k) % 2 === 0) {
            const wbBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.12, 0.14)), winBoxLeafMat);
            wbBase.position.set(wx, railBaseY + 0.10, frontZ + 0.16);
            hg.add(wbBase);
            const flMat = hs.cool ? winBoxFrostMat : winBoxRoseMat;
            for (let f = -2; f <= 2; f++) {
              const bl = new THREE.Mesh(winBoxBloomGeo, flMat);
              bl.position.set(wx + f * 0.17, railBaseY + 0.18 + (Math.abs(f) % 2) * 0.03, frontZ + 0.18);
              hg.add(bl);
            }
          }
        }
      }
    }
    group.add(hg);
  });

  // 极远景圣阿斯拉双尖塔、王都旧钟楼与皇宫天际线剪影（z: -28 ~ -36）
  const silhouetteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x162241,
    roughness: 0.9,
    metalness: 0.08,
  }));
  const spireLightMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfde68a }));
  const cyanSpireLightMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));

  const skylineSpecs = [
    { x: -24, w: 4.2, h: 19, z: -31, spire: 6.5, cyan: false }, // 王都旧钟楼远影
    { x: -14, w: 8.5, h: 11, z: -33, spire: 0, cyan: false },
    { x: -2.5, w: 11.0, h: 13.5, z: -34, dome: 5.5, cyan: true }, // 王都星穹皇宫穹顶
    { x: 11.5, w: 4.0, h: 21, z: -30, spire: 7.5, cyan: true }, // 圣阿斯拉西塔
    { x: 17.5, w: 4.0, h: 22.5, z: -30, spire: 8.0, cyan: true }, // 圣阿斯拉东塔
    { x: 25.5, w: 8.0, h: 12, z: -32, spire: 4.0, cyan: false },
  ];
  skylineSpecs.forEach((sk) => {
    const sg = new THREE.Group();
    sg.position.set(sk.x, 0, sk.z);
    const tower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sk.w, sk.h, 4.2)), silhouetteMat);
    tower.position.y = sk.h * 0.5;
    sg.add(tower);
    if (sk.spire) {
      const sp = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(sk.w * 0.62, sk.spire, 4)), silhouetteMat);
      sp.rotation.y = Math.PI * 0.25;
      sp.position.y = sk.h + sk.spire * 0.5;
      const tip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 8, 8)), sk.cyan ? cyanSpireLightMat : spireLightMat);
      tip.position.y = sk.h + sk.spire + 0.25;
      sg.add(sp, tip);
    }
    if (sk.dome) {
      const dm = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(sk.dome, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), silhouetteMat);
      dm.position.y = sk.h;
      const crown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.55, 0)), cyanSpireLightMat);
      crown.position.y = sk.h + sk.dome + 0.6;
      sg.add(dm, crown);
    }
    // 远影点状灯火
    for (let r = 0; r < 3; r++) {
      const dot = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(0.8, 1.5)),
        sk.cyan ? cyanSpireLightMat : spireLightMat
      );
      dot.position.set((r - 1) * (sk.w * 0.24), sk.h * 0.68, 2.15);
      sg.add(dot);
    }
    group.add(sg);
  });

  /* ==========================================================================
   * 阶段 2：再精细化 — 百盏纵横花灯串 + 夜市甜摊 + 占星帐篷 + 天灯桌 + 日晷喷泉 + 浮空飞舟
   * ========================================================================== */

  // 2.1 雕花铁艺灯柱与节日彩杆（全部移至独立安全点位：距北墙/石拱 >= 1.12m，距树干/花箱/华盖亭/码头/护栏 >= 0.45m；加装八角雪瓷香槟金灯座基石！）
  const lampSpecs = [
    { x: -14.70, z: -2.55, h: 4.95, doubleHead: false, color: 0xffcf78 }, // 西段蜜糖屋与占星帐间独立位
    { x: -11.45, z: -2.65, h: 4.95, doubleHead: false, color: 0x93c5fd }, // 占星帐与星穹画廊间独立位
    { x: -3.66,  z: -7.55, h: 5.15, doubleHead: true,  color: 0xffcf78 }, // 中央日晷喷泉西北对称双头礼灯（距北墙 1.15m）
    { x: 4.46,   z: -7.55, h: 5.15, doubleHead: true,  color: 0x93c5fd }, // 中央日晷喷泉东北对称双头礼灯（距北墙 1.15m）
    { x: 21.05,  z: -7.55, h: 4.85, doubleHead: false, color: 0xffcf78 }, // 东侧飞舟码头东北后院独立位（距北墙 1.15m）
    { x: -18.95, z: 2.90,  h: 4.50, doubleHead: false, color: 0xffcf78 }, // 南西外侧通衢独立位
    { x: -12.95, z: 3.00,  h: 4.50, doubleHead: false, color: 0x93c5fd }, // 南中西独立位（远离长椅与花箱）
    { x: 9.55,   z: 3.00,  h: 4.50, doubleHead: false, color: 0xffcf78 }, // 南中东独立位（远离花钵与花箱）
    { x: 17.00,  z: 2.95,  h: 4.50, doubleHead: false, color: 0x93c5fd }, // 南东独立位（远离长椅与花箱）
    { x: 19.50,  z: 2.95,  h: 4.50, doubleHead: false, color: 0xffcf78 }, // 南东外侧通衢独立位
  ];
  const lampPlinth0Geo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.32, 0.13, 8));
  const lampPlinth1Geo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.27, 0.14, 8));
  const lampPlinthRingGeo = tracker.geo(new THREE.TorusGeometry(0.25, 0.016, 6, 16));
  const lampCrownRingGeo = tracker.geo(new THREE.TorusGeometry(0.145, 0.016, 6, 16));

  lampSpecs.forEach((ls, idx) => {
    const lp = H.createWroughtIronLamp(tracker, {
      height: ls.h,
      doubleHead: ls.doubleHead,
      color: ls.color,
      withLight: false,
    });
    // 为每座广场路灯补足枫丹雪瓷八角基座 + 香槟金束环与灯颈托圈，彻底告别细杆直插石板
    const p0 = new THREE.Mesh(lampPlinth0Geo, ashlarTrimMat);
    p0.position.y = 0.07;
    p0.receiveShadow = true;
    const p1 = new THREE.Mesh(lampPlinth1Geo, whiteMarbleMat);
    p1.position.y = 0.21;
    p1.receiveShadow = true;
    const pRing = new THREE.Mesh(lampPlinthRingGeo, brassMat);
    pRing.rotation.x = Math.PI * 0.5;
    pRing.position.y = 0.295;
    const cRing = new THREE.Mesh(lampCrownRingGeo, brassMat);
    cRing.rotation.x = Math.PI * 0.5;
    cRing.position.y = ls.h - 0.52;
    lp.group.add(p0, p1, pRing, cRing);

    // 压制灯芯 toneMapped 与灯笼玻璃自发光（<= 0.72，远低于 0.95 上限）及光晕（<= 0.28），确保灯骨网格清晰不烧白
    const glassMats = [];
    const haloSprites = [];
    lp.group.traverse((node) => {
      if (node && node.isSprite && node.material && node.material.blending === THREE.AdditiveBlending) {
        node.scale.multiplyScalar(0.50);
        node.material.opacity = Math.min(0.28, node.material.opacity * 0.44);
        haloSprites.push(node);
      } else if (node && node.isMesh && node.material) {
        if (node.material.isMeshBasicMaterial && node.material.toneMapped === false) {
          node.material.toneMapped = true;
          if (node.material.color) node.material.color.multiplyScalar(0.76);
        }
        if (typeof node.material.emissiveIntensity === 'number' && node.material.emissiveIntensity > 0.4) {
          node.material.emissiveIntensity = Math.min(0.72, node.material.emissiveIntensity * 0.40);
          if (!glassMats.includes(node.material)) glassMats.push(node.material);
        }
      }
    });
    lp._clampGlassMats = glassMats;
    lp._clampHaloSprites = haloSprites;
    lp.group.name = `street_lamp_${idx}`;
    lp.group.position.set(ls.x, 0, ls.z);
    group.add(lp.group);
    lamps.push(lp);
  });

  // 2.2 头顶分翼精雕星辰祭花灯串（84 盏 LatheGeometry 竹骨丝绸花灯，静态审计 P0 修复：缆绳端点锁死铁拱外弦/石坊金球/北排屋檐，每盏灯笼由抛物线精确求值并补 0.08m 垂线！）
  const festLanternTex = createFestivalLanternTextures(THREE, tracker);
  // 与下方 buildIronFestivalArch(xPos) 严格共享同一外弦解析方程（zN=-3.05, zS=3.35, postH=5.60）
  const IRON_ARCH_ZN = -3.05;
  const IRON_ARCH_ZS = 3.35;
  const IRON_ARCH_SPAN_Z = IRON_ARCH_ZS - IRON_ARCH_ZN;
  function ironArchOuterY(z) {
    const t = THREE.MathUtils.clamp((z - IRON_ARCH_ZN) / IRON_ARCH_SPAN_Z, 0, 1);
    return 5.60 + 0.60 + Math.sin(t * Math.PI) * 2.45;
  }

  const cableSpecs = [
    // 西翼三缆（石坊北柱金球 [-22.8, 7.92, -2.70] / 西铁拱外弦精确坐标 / 北排屋檐前缘）
    { p0: [-22.8, 7.92, -2.70],                   p1: [-20.10, ironArchOuterY(2.05), 2.05],   sag: 0.36, count: 13 },
    { p0: [-20.10, ironArchOuterY(0.00), 0.00],   p1: [-11.2, 8.28, -10.67],                  sag: 0.48, count: 15 },
    { p0: [-20.10, ironArchOuterY(-2.10), -2.10], p1: [-6.80, 8.08, -11.07],                  sag: 0.46, count: 14 },
    // 东翼三缆（北排屋檐前缘 / 东铁拱外弦精确坐标 / 东石坊北柱金球 [22.8, 7.92, -2.70]）
    { p0: [7.60,  7.98, -10.87],                  p1: [20.80, ironArchOuterY(-2.10), -2.10],  sag: 0.46, count: 14 },
    { p0: [12.2,  8.08, -11.27],                  p1: [20.80, ironArchOuterY(0.00), 0.00],    sag: 0.48, count: 15 },
    { p0: [20.80, ironArchOuterY(2.05), 2.05],    p1: [22.8, 7.92, -2.70],                    sag: 0.36, count: 13 },
  ];

  const lanternPalette = [
    new THREE.Color(0xffcf5c), // 暖金
    new THREE.Color(0x60a5fa), // 星蓝
    new THREE.Color(0xc084fc), // 淡紫
    new THREE.Color(0xfb7185), // 珊瑚红
    new THREE.Color(0xfde68a), // 香槟金
  ];
  const stringLanterns = [];
  const cableMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x1e293b }));
  const cableAnchorRingGeo = tracker.geo(new THREE.TorusGeometry(0.052, 0.014, 6, 12));
  const STRING_CORD_LEN = 0.08;

  cableSpecs.forEach((cs, ci) => {
    const v0 = new THREE.Vector3(...cs.p0);
    const v1 = new THREE.Vector3(...cs.p1);
    const mid = v0.clone().lerp(v1, 0.5);
    mid.y -= cs.sag;
    const curve = new THREE.QuadraticBezierCurve3(v0, mid, v1);
    const tube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 24, 0.02, 5, false)), cableMat);
    group.add(tube);

    // 缆绳两端实体黄铜挂环，直观锁死在铁拱外弦、石坊柱顶与北排屋檐上
    [v0, v1].forEach((ep) => {
      const ring = new THREE.Mesh(cableAnchorRingGeo, brassMat);
      ring.position.copy(ep);
      group.add(ring);
    });

    for (let i = 1; i <= cs.count; i++) {
      const t = i / (cs.count + 1);
      const pt = curve.getPoint(t);
      const baseCol = lanternPalette[(i + ci * 2) % lanternPalette.length];
      const sc = 0.76 + (i % 4) * 0.065;
      // 顶帽上沿距灯心距离为 0.195 * sc，补 0.08m 垂线使顶帽精确衔接垂线底端（0 脱离！）
      const drop = STRING_CORD_LEN + 0.195 * sc;
      stringLanterns.push({
        ax: pt.x,
        ay: pt.y,
        az: pt.z,
        cordLen: STRING_CORD_LEN,
        drop,
        phase: ci * 1.37 + i * 0.55,
        scale: sc,
        baseCol,
      });
    }
  });

  const lanternCount = stringLanterns.length; // 84 盏
  const festLanternProfile = [
    new THREE.Vector2(0.055, -0.175),
    new THREE.Vector2(0.092, -0.145),
    new THREE.Vector2(0.128, -0.075),
    new THREE.Vector2(0.136, 0.0),
    new THREE.Vector2(0.128, 0.078),
    new THREE.Vector2(0.090, 0.145),
    new THREE.Vector2(0.055, 0.175),
  ];
  const lanternBodyGeo = tracker.geo(new THREE.LatheGeometry(festLanternProfile, 16));
  const lanternBodyMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: festLanternTex.map,
    emissive: new THREE.Color(0xffc96b),
    emissiveMap: festLanternTex.emissiveMap,
    emissiveIntensity: 0.72,
    roughness: 0.54,
    metalness: 0.06,
  }));
  const lanternBodyInst = new THREE.InstancedMesh(lanternBodyGeo, lanternBodyMat, lanternCount);
  group.add(lanternBodyInst);

  // 84 根 0.08m 实心锻铁垂线（顶部精确锁死于所属缆绳抛物线求值点，底端紧衔灯笼顶帽，彻底消灭 2.2-26.3cm 悬浮！）
  const lanternCordGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, STRING_CORD_LEN, 5));
  const lanternCordInst = new THREE.InstancedMesh(lanternCordGeo, darkIronMat, lanternCount);
  group.add(lanternCordInst);

  // 车制喇叭口黄铜上下灯领 + 细长垂穗
  const lanternCapProfile = [
    new THREE.Vector2(0.052, -0.024),
    new THREE.Vector2(0.078, -0.012),
    new THREE.Vector2(0.088, 0.008),
    new THREE.Vector2(0.064, 0.026),
    new THREE.Vector2(0.022, 0.032),
  ];
  const lanternCapGeo = tracker.geo(new THREE.LatheGeometry(lanternCapProfile, 12));
  const lanternCapInst = new THREE.InstancedMesh(lanternCapGeo, brassMat, lanternCount * 2);
  group.add(lanternCapInst);

  const lanternTasselGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.022, 0.14, 7));
  const lanternTasselMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6be63,
    roughness: 0.65,
    metalness: 0.25,
  }));
  const lanternTasselInst = new THREE.InstancedMesh(lanternTasselGeo, lanternTasselMat, lanternCount);
  group.add(lanternTasselInst);

  // 仅在东西两翼花灯带添加 6 枚轻柔散射光晕（严格避开中央星穹天幕与大圣堂尖塔）
  const canopyGlowMats = [];
  const canopyGlowSpots = [
    { x: -19.0, y: 7.9, z: -1.6, c: 0xffcf70 },
    { x: -13.2, y: 8.1, z: -5.2, c: 0x60a5fa },
    { x: -8.6,  y: 8.0, z: -7.0, c: 0xc084fc },
    { x: 9.2,   y: 8.0, z: -7.0, c: 0x60a5fa },
    { x: 13.8,  y: 8.1, z: -5.2, c: 0xffcf70 },
    { x: 19.2,  y: 7.9, z: -1.6, c: 0xc084fc },
  ];
  for (let i = 0; i < canopyGlowSpots.length; i++) {
    const cg = canopyGlowSpots[i];
    const gm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: cg.c,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(gm);
    sp.position.set(cg.x, cg.y, cg.z);
    sp.scale.set(4.2, 2.5, 1);
    group.add(sp);
    canopyGlowMats.push(gm);
  }

  // 2.2b 【远翼精细铁艺拱架 + 雕花玻璃星笼灯】（移至 -20.10 / +20.80 净空跨街位，彻底避开蜜糖屋、登舟高台、花箱与护栏！）
  const ironGantryX = [-20.10, 20.80];
  const gantryStarLanterns = [];
  const starCageGlassWarmMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffbe52),
    emissiveIntensity: 0.80,
    roughness: 0.16,
    metalness: 0.06,
    clearcoat: 0.85,
  }));
  const starCageGlassIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f6ff,
    emissive: new THREE.Color(0x60c5ff),
    emissiveIntensity: 0.78,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.85,
  }));
  const starCageBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.015, -0.22),
    new THREE.Vector2(0.085, -0.18),
    new THREE.Vector2(0.165, -0.07),
    new THREE.Vector2(0.185, 0.05),
    new THREE.Vector2(0.142, 0.16),
    new THREE.Vector2(0.075, 0.21),
    new THREE.Vector2(0.015, 0.23),
  ], 12));
  const starCageCrownGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.195, 0.0),
    new THREE.Vector2(0.145, 0.07),
    new THREE.Vector2(0.075, 0.14),
    new THREE.Vector2(0.025, 0.21),
    new THREE.Vector2(0.005, 0.24),
  ], 12));
  const starCageFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.14),
    new THREE.Vector2(0.032, -0.06),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.115, 0.025),
  ], 10));
  const starCageRibGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6));

  function buildIronFestivalArch(xPos, idx) {
    const ag = new THREE.Group();
    ag.name = `iron_festival_gantry_${idx}`;
    ag.position.set(xPos, 0, 0);
    const zN = IRON_ARCH_ZN;
    const zS = IRON_ARCH_ZS;
    const postH = 5.60;

    // 南北双侧雕花大理石墩座 + 双管锻铁立柱 + 铁艺卷草花心
    [zN, zS].forEach((pz) => {
      const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.62, 0.46)), carvedMarbleMat);
      base.position.set(0, 0.31, pz);
      const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.1, 0.52)), brassMat);
      collar.position.set(0, 0.65, pz);
      [-0.1, 0.1].forEach((oz) => {
        const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.048, postH, 8)), darkIronMat);
        col.position.set(0, 0.65 + postH * 0.5, pz + oz);
        ag.add(col);
      });
      for (let r = 0; r < 6; r++) {
        const scrollRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.016, 6, 12)), darkIronMat);
        scrollRing.rotation.y = Math.PI * 0.5;
        scrollRing.position.set(0, 1.35 + r * 0.82, pz);
        ag.add(scrollRing);
      }
      ag.add(base, collar);
    });

    // 跨街双弦锻铁弧拱（外弦 + 内弦 + 11 枚卷草铁环格栅，拱顶 y = 8.65 实锚花灯主缆）
    const outerPts = [];
    const innerPts = [];
    const spanZ = zS - zN;
    for (let k = 0; k <= 14; k++) {
      const t = k / 14;
      const z = zN + t * spanZ;
      const arcH = Math.sin(t * Math.PI);
      outerPts.push(new THREE.Vector3(0, postH + 0.60 + arcH * 2.45, z));
      innerPts.push(new THREE.Vector3(0, postH + 0.24 + arcH * 2.22, z));
    }
    const outerCurve = new THREE.CatmullRomCurve3(outerPts);
    const innerCurve = new THREE.CatmullRomCurve3(innerPts);
    const outerChord = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerCurve, 24, 0.045, 6, false)), darkIronMat);
    const innerChord = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerCurve, 24, 0.036, 6, false)), darkIronMat);
    ag.add(outerChord, innerChord);

    for (let s = 1; s <= 11; s++) {
      const t = s / 12;
      const pOut = outerCurve.getPoint(t);
      const pIn = innerCurve.getPoint(t);
      const mid = pOut.clone().lerp(pIn, 0.5);
      const rad = Math.max(0.08, pOut.distanceTo(pIn) * 0.44);
      const filigree = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rad, 0.015, 6, 12)), brassMat);
      filigree.rotation.y = Math.PI * 0.5;
      filigree.position.copy(mid);
      ag.add(filigree);
    }

    // 拱顶中央精雕双环鎏金星徽冠饰 + 3 盏车制暖玻璃星笼灯（彻底淘汰裸八面体）
    const apex = outerCurve.getPoint(0.5);
    const crestOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.026, 8, 24)), brassMat);
    crestOuter.rotation.y = Math.PI * 0.5;
    crestOuter.position.set(0, apex.y + 0.36, apex.z);
    const crestInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.018, 8, 20)), brassMat);
    crestInner.rotation.y = Math.PI * 0.5;
    crestInner.position.set(0, apex.y + 0.36, apex.z);
    for (let rs = 0; rs < 4; rs++) {
      const ray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.035, 0.64, 0.042)), brassMat);
      ray.position.set(0, apex.y + 0.36, apex.z);
      ray.rotation.x = (rs / 4) * Math.PI;
      ag.add(ray);
    }
    ag.add(crestOuter, crestInner);

    [0.24, 0.5, 0.76].forEach((ft, fi) => {
      const anchor = innerCurve.getPoint(ft);
      const slPivot = new THREE.Group();
      slPivot.position.set(0, anchor.y, anchor.z);
      const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 6)), darkIronMat);
      chain.position.y = -0.22;

      const isWarm = (idx + fi) % 2 === 0;
      const bell = new THREE.Mesh(starCageBellGeo, isWarm ? starCageGlassWarmMat : starCageGlassIceMat);
      bell.position.y = -0.64;
      const crown = new THREE.Mesh(starCageCrownGeo, brassMat);
      crown.position.y = -0.44;
      const baseFin = new THREE.Mesh(starCageFinialGeo, brassMat);
      baseFin.position.y = -0.86;
      const waistBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.186, 0.014, 8, 18)), brassMat);
      waistBand.rotation.x = Math.PI * 0.5;
      waistBand.position.y = -0.61;
      for (let rb = 0; rb < 4; rb++) {
        const ra = (rb / 4) * Math.PI * 2 + Math.PI * 0.25;
        const rib = new THREE.Mesh(starCageRibGeo, brassMat);
        rib.position.set(Math.cos(ra) * 0.165, -0.64, Math.sin(ra) * 0.165);
        slPivot.add(rib);
      }

      const slHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: isWarm ? 0xffd570 : 0x7dd3fc,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      slHalo.position.y = -0.64;
      slHalo.scale.set(1.25, 1.25, 1);
      slPivot.add(chain, bell, crown, baseFin, waistBand, slHalo);
      ag.add(slPivot);
      gantryStarLanterns.push({ pivot: slPivot, phase: idx * 1.4 + fi * 0.9 });
    });

    group.add(ag);
  }
  ironGantryX.forEach((gx, idx) => buildIronFestivalArch(gx, idx));

  // 东西翼彩旗串（精确锚定于 -20.10 / +20.65 远翼铁拱与石坊，悬于外立面之前零穿墙！）
  const buntingSpans = [
    { p0: [-22.8, 5.85, -2.80],  p1: [-20.10, 5.85, IRON_ARCH_ZN], sag: 0.42 },
    { p0: [-22.8, 5.85, 2.80],   p1: [-20.10, 5.85, IRON_ARCH_ZS], sag: 0.42 },
    { p0: [-20.10, 6.25, IRON_ARCH_ZN], p1: [-11.2, 7.65, -9.95],  sag: 0.62 },
    { p0: [12.2,  7.65, -10.48], p1: [20.80, 6.25, IRON_ARCH_ZN],  sag: 0.62 },
    { p0: [20.80, 5.85, IRON_ARCH_ZN],  p1: [22.8,  5.85, -2.80],  sag: 0.42 },
    { p0: [20.80, 5.85, IRON_ARCH_ZS],  p1: [22.8,  5.85, 2.80],   sag: 0.42 },
  ];
  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(-0.18, 0);
  pennantShape.lineTo(0.18, 0);
  pennantShape.lineTo(0, -0.44);
  pennantShape.closePath();
  const pennantGeo = tracker.geo(new THREE.ShapeGeometry(pennantShape));
  const pennantPalette = [
    new THREE.Color(0x1658eb),
    new THREE.Color(0xf8fafc),
    new THREE.Color(0xf5d07a),
    new THREE.Color(0xe11d48),
    new THREE.Color(0x38bdf8),
  ];
  const pennantData = [];
  buntingSpans.forEach((bs, bi) => {
    const p0 = new THREE.Vector3(...bs.p0);
    const p1 = new THREE.Vector3(...bs.p1);
    const mid = p0.clone().lerp(p1, 0.5);
    mid.y -= bs.sag;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
    const rope = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 16, 0.014, 4, false)), darkIronMat);
    group.add(rope);
    const spanLen = p0.distanceTo(p1);
    const yaw = -Math.atan2(p1.z - p0.z, p1.x - p0.x);
    const cnt = Math.max(6, Math.floor(spanLen / 0.68));
    for (let k = 1; k <= cnt; k++) {
      const pt = curve.getPoint(k / (cnt + 1));
      pennantData.push({
        x: pt.x, y: pt.y, z: pt.z,
        ry: yaw,
        phase: bi * 1.1 + k * 0.45,
        col: pennantPalette[(k + bi) % pennantPalette.length],
      });
    }
  });
  const pennantInst = new THREE.InstancedMesh(
    pennantGeo,
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, side: THREE.DoubleSide })),
    pennantData.length
  );
  const pInitDummy = new THREE.Object3D();
  for (let i = 0; i < pennantData.length; i++) {
    const pd = pennantData[i];
    pInitDummy.position.set(pd.x, pd.y, pd.z);
    pInitDummy.rotation.set(0, pd.ry, 0);
    pInitDummy.updateMatrix();
    pennantInst.setMatrixAt(i, pInitDummy.matrix);
    pennantInst.setColorAt(i, pd.col);
  }
  pennantInst.instanceMatrix.needsUpdate = true;
  if (pennantInst.instanceColor) pennantInst.instanceColor.needsUpdate = true;
  group.add(pennantInst);

  // 2.3 【西段 x: -17.45, z: -4.65】《星夜蜜糖屋》方案 B 皇家雪瓷丝绒甜点亭 + 枫丹精雕前展炉台（拉足与西铁拱/占星帐及花束车净空，严守 z <= -3.15）
  const festivalMedievalStalls = [];
  const sweetPavilion = H.createRoyalVelvetPavilion(tracker, {
    width: 3.24,
    depth: 1.66,
    height: 3.14,
    canopyColor: 0x1642a8,
    trimColor: 0xe4c77b,
    waresType: 'patisserie',
    withLight: false,
  });
  sweetPavilion.name = 'star_festival_sweet_pavilion';
  sweetPavilion.position.set(-17.45, 0, -4.65);
  festivalMedievalStalls.push(sweetPavilion);
  group.add(sweetPavilion);

  const sweetStall = new THREE.Group();
  sweetStall.name = 'star_festival_sweet_stall';
  sweetStall.position.set(-17.45, 0, -4.65);
  group.add(sweetStall);

  // 紧贴主亭正前的枫丹胡桃木雪瓷前展炉台（高 0.90m 精准匹配 1.65m 人体尺度，配阶梯石基、四角壁柱与蓝金纹章饰板）
  const sweetFrontPlinth = new THREE.Mesh(makeBevelRectGeo(3.32, 0.10, 0.70, 0.014), carvedMarbleMat);
  sweetFrontPlinth.position.set(0, 0.05, 1.10);
  sweetFrontPlinth.receiveShadow = true;
  const sweetFrontBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.16, 0.74, 0.58)), warmWoodMat);
  sweetFrontBase.position.set(0, 0.47, 1.10);
  sweetFrontBase.castShadow = true;
  sweetFrontBase.receiveShadow = true;
  const sweetFrontTop = new THREE.Mesh(makeBevelRectGeo(3.36, 0.085, 0.70, 0.015), darkWoodMat);
  sweetFrontTop.position.set(0, 0.88, 1.10);
  const sweetFrontTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.26, 0.028, 0.64)), brassMat);
  sweetFrontTrim.position.set(0, 0.825, 1.10);
  const sweetHearthPad = new THREE.Mesh(makeBevelRectGeo(0.90, 0.04, 0.64, 0.010), ashlarTrimMat);
  sweetHearthPad.position.set(0.96, 0.935, 1.10);
  sweetStall.add(sweetFrontPlinth, sweetFrontBase, sweetFrontTop, sweetFrontTrim, sweetHearthPad);
  // 前立面四柱与三面蓝金嵌框饰板（消除平直木盒感）
  [-1.50, -0.50, 0.50, 1.50].forEach((px) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.74, 0.62)), carvedMarbleMat);
    pil.position.set(px, 0.47, 1.10);
    const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.036, 0.65)), brassMat);
    pCap.position.set(px, 0.81, 1.10);
    sweetStall.add(pil, pCap);
  });
  [-1.00, 0.0, 1.00].forEach((mx) => {
    const mGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.46, 0.022)), brassMat);
    mGold.position.set(mx, 0.47, 1.395);
    const mBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.36, 0.028)), royalBlueEnamelMat);
    mBlue.position.set(mx, 0.47, 1.400);
    const mStar = new THREE.Mesh(troughRosetteStarGeo, brassMat);
    mStar.scale.set(1.1, 1.1, 0.35);
    mStar.position.set(mx, 0.47, 1.418);
    sweetStall.add(mGold, mBlue, mStar);
  });

  // 晶莹红亮 3D 蜂蜜苹果糖展示架（15 根带 clearcoat 高光糖衣，严密坐落前展台面 y=0.925！）
  const appleCandyGroup = new THREE.Group();
  appleCandyGroup.position.set(-0.90, 0.925, 1.12);
  sweetStall.add(appleCandyGroup);

  const standBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.20, 0.50)), darkWoodMat);
  standBlock.position.y = 0.10;
  appleCandyGroup.add(standBlock);

  const candyAppleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe11d48,
    emissive: 0x881337,
    emissiveIntensity: 0.35,
    roughness: 0.07,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }));
  const stickMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.7 }));
  const appleGeo = tracker.geo(new THREE.SphereGeometry(0.088, 10, 8));
  const stickGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5));
  const candyApples = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const ac = new THREE.Group();
      const bx = -0.52 + col * 0.26;
      const by = 0.19 + row * 0.08;
      const bz = -0.14 + row * 0.14;
      ac.position.set(bx, by, bz);
      const st = new THREE.Mesh(stickGeo, stickMat);
      st.position.y = 0.16;
      const ap = new THREE.Mesh(appleGeo, candyAppleMat);
      ap.position.y = 0.35;
      ap.scale.set(1.0, 0.94, 1.0);
      ac.add(st, ap);
      appleCandyGroup.add(ac);
      candyApples.push({ grp: ac, baseY: by, phase: col * 0.6 + row });
    }
  }

  // 右侧冒热气的铜锅烤栗子炉与街边木桶道具（严密坐落石炉垫 y=0.955 与广场 y=0）
  const stoveBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.30, 0.34, 0.40, 12)), darkIronMat);
  stoveBody.position.set(1.00, 1.155, 1.12);
  const copperWok = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)), brassMat);
  copperWok.position.set(1.00, 1.40, 1.12);
  const emberBed = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.26, 12)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0xff6b2b })));
  emberBed.rotation.x = -Math.PI * 0.5;
  emberBed.position.set(1.00, 1.36, 1.12);
  sweetStall.add(stoveBody, copperWok, emberBed);

  // 烤栗子上升热气 Sprite 群
  const steamSprites = [];
  for (let i = 0; i < 6; i++) {
    const stm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffe4c4,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(stm);
    sp.position.set(1.00 + (i % 3 - 1) * 0.10, 1.60 + i * 0.22, 1.12);
    sp.scale.set(0.62, 0.62, 1);
    sweetStall.add(sp);
    steamSprites.push({ sp, mat: stm, phase: i * 1.1 });
  }

  // 复用主亭内置六角马车灯核心材质作交互闪烁同步（保留 stallLanternMat 引用零报错）
  const stallLanternMat = (sweetPavilion.lanterns && sweetPavilion.lanterns[0] && sweetPavilion.lanterns[0].coreMat)
    || tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffe8b5,
      emissive: new THREE.Color(0xffb84c),
      emissiveIntensity: 0.72,
      roughness: 0.52,
      metalness: 0.06,
    }));
  const barrel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.25, 0.72, 12)), warmWoodMat);
  barrel.position.set(1.86, 0.36, -0.22);
  const barrelHoopTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.020, 6, 16)), darkIronMat);
  barrelHoopTop.rotation.x = Math.PI * 0.5;
  barrelHoopTop.position.set(1.86, 0.56, -0.22);
  const barrelHoopBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.260, 0.020, 6, 16)), darkIronMat);
  barrelHoopBot.rotation.x = Math.PI * 0.5;
  barrelHoopBot.position.set(1.86, 0.18, -0.22);
  sweetStall.add(barrel, barrelHoopTop, barrelHoopBot);

  // 小吃摊甜蜜粉金交互爆发粒子池（18 颗）
  const sweetSparks = [];
  const sweetSparkMat = tracker.mat(new THREE.SpriteMaterial({
    map: sparkTex,
    color: 0xffa6c9,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(sweetSparkMat.clone());
    tracker.mat(sp.material);
    sp.visible = false;
    group.add(sp);
    sweetSparks.push({ sp, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
  }

  // [PointLight #1] 西侧小吃摊暖橘主光
  const sweetLight = new THREE.PointLight(0xffaa4c, 3.0, 14, 1.65);
  sweetLight.position.set(-17.45, 2.85, -3.52);
  group.add(sweetLight);

  // 2.4 【西中 x: -12.85, z: -6.05】紫蓝星空占星帐篷（8 棱黄铜穹肋 + 雕花鎏金檐环 + 0.82m 人体尺度占星圆桌 + 鎏金塔罗牌 + 双烛台，距左红枫/画廊/蜜糖屋充裕净空！）
  const astroGroup = new THREE.Group();
  astroGroup.name = 'star_festival_astro_tent';
  astroGroup.position.set(-12.85, 0, -6.05);
  group.add(astroGroup);

  const tentMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: astroTentTex,
    roughness: 0.78,
    metalness: 0.12,
    side: THREE.DoubleSide,
  }));
  // 八棱锥高耸尖顶帷帐（收径 r = 2.00m，左右净空充裕零穿插）
  const tentRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.00, 2.95, 8, 1, true)), tentMat);
  tentRoof.position.y = 3.74;
  tentRoof.castShadow = true;
  const tentWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.86, 1.96, 2.32, 8, 1, true, Math.PI * 0.25, Math.PI * 1.5)), tentMat);
  tentWall.position.y = 1.16;
  // 八道鎏金帐顶棱脊线与檐口鎏金圆环（大幅增强尖顶帷帐轮廓精致度）
  const tentEaveRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.96, 0.032, 8, 8)), brassMat);
  tentEaveRing.rotation.x = Math.PI * 0.5;
  tentEaveRing.rotation.z = Math.PI / 8;
  tentEaveRing.position.y = 2.28;
  astroGroup.add(tentRoof, tentWall, tentEaveRing);
  const ribLen = Math.hypot(1.98, 2.95);
  const tentRibGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.022, ribLen, 6));
  const ribTilt = Math.atan2(1.98, 2.95);
  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const ribPivot = new THREE.Group();
    ribPivot.rotation.y = a;
    const rib = new THREE.Mesh(tentRibGeo, brassMat);
    rib.position.set(0.99, 3.74, 0);
    rib.rotation.z = ribTilt;
    const eaveOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.050, 8, 8)), brassMat);
    eaveOrb.position.set(1.98, 2.28, 0);
    ribPivot.add(rib, eaveOrb);
    astroGroup.add(ribPivot);
  }

  // 帐顶鎏金新月尖饰与两侧束起门帘立柱
  const crescentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.044, 8, 20, Math.PI * 1.45)), brassMat);
  crescentRing.position.set(0, 5.54, 0);
  crescentRing.rotation.z = 0.5;
  const tentPoleTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.054, 0.60, 8)), brassMat);
  tentPoleTop.position.y = 5.20;
  astroGroup.add(crescentRing, tentPoleTop);

  // 天文帐门帘横杆严格内收至屋檐内侧与帐壁开口平面 (z=1.38, y=2.22)，两端落地雕花门柱与黄铜支撑托架
  const curtainZ = 1.38;
  const curtainY = 2.22;
  const curtainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 2.76, 8)), brassMat);
  curtainRod.rotation.z = Math.PI * 0.5;
  curtainRod.position.set(0, curtainY, curtainZ);
  astroGroup.add(curtainRod);
  [-1, 1].forEach((side) => {
    const postX = side * 1.38;
    const doorPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.040, 0.048, curtainY + 0.06, 10)), darkWoodMat);
    doorPost.position.set(postX, (curtainY + 0.06) * 0.5, curtainZ);
    doorPost.castShadow = true;
    const postBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.070, 0.086, 0.14, 10)), brassMat);
    postBase.position.set(postX, 0.07, curtainZ);
    const bracketCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.050, 0.014, 6, 14)), brassMat);
    bracketCollar.rotation.y = Math.PI * 0.5;
    bracketCollar.position.set(postX, curtainY, curtainZ);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 10, 8)), brassMat);
    finial.position.set(side * 1.44, curtainY, curtainZ);
    const swagCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 1.28, curtainY - 0.02, curtainZ),
      new THREE.Vector3(side * 1.15, 1.46, curtainZ + 0.02),
      new THREE.Vector3(side * 1.28, 1.00, curtainZ + 0.01),
      new THREE.Vector3(side * 1.36, 0.08, curtainZ),
    ]);
    const swag = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(swagCurve, 14, 0.110, 8, false)), navyVelvetMat);
    const tieRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.020, 6, 16)), brassMat);
    tieRing.rotation.x = Math.PI * 0.42;
    tieRing.position.set(side * 1.26, 1.06, curtainZ + 0.02);
    astroGroup.add(doorPost, postBase, bracketCollar, finial, swag, tieRing);
  });

  const beadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde68a, emissive: new THREE.Color(0xf59e0b), emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.65,
  }));
  const beadGeo = tracker.geo(new THREE.SphereGeometry(0.032, 8, 8));
  for (let i = 0; i < 9; i++) {
    const bx = -1.04 + i * 0.26;
    const dropCnt = 2 + Math.abs(i - 4);
    const cordLen = dropCnt * 0.18 + 0.10;
    const cord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0055, 0.0055, cordLen, 5)), brassMat);
    cord.position.set(bx, curtainY - cordLen * 0.5, curtainZ);
    astroGroup.add(cord);
    for (let k = 0; k < dropCnt; k++) {
      const bd = new THREE.Mesh(beadGeo, beadMat);
      bd.position.set(bx, (curtainY - 0.13) - k * 0.18, curtainZ);
      astroGroup.add(bd);
    }
  }

  // 占星圆桌（精准校准至 0.82m 人体尺度 + 底部雕木圆盘 + 双层金边丝绒桌布 + 发光水晶占卜球 + 两侧黄铜细烛台 + 悬浮鎏金塔罗牌）
  const astroTable = new THREE.Group();
  astroTable.name = 'star_festival_astro_table';
  astroTable.position.set(0, 0, 0.96);
  astroGroup.add(astroTable);

  const velvetMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b1d70, roughness: 0.85 }));
  const tableWoodFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.88, 0.94, 0.05, 16)), darkWoodMat);
  tableWoodFoot.position.y = 0.025;
  const tableCloth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.80, 0.90, 0.80, 20)), velvetMat);
  tableCloth.position.y = 0.42;
  const clothBotTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.895, 0.018, 6, 24)), brassMat);
  clothBotTrim.rotation.x = Math.PI * 0.5;
  clothBotTrim.position.y = 0.06;
  const clothGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.81, 0.024, 6, 24)), brassMat);
  clothGoldTrim.rotation.x = Math.PI * 0.5;
  clothGoldTrim.position.y = 0.82;
  const crystalPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.21, 0.16, 14)), brassMat);
  crystalPedestal.position.y = 0.90;
  astroTable.add(tableWoodFoot, tableCloth, clothBotTrim, clothGoldTrim, crystalPedestal);

  // 桌侧一对精致黄铜星象细蜡烛（纯控曝自发光，严格零新增 PointLight）
  const candleWaxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.65 }));
  const candleFlameMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff4c2, emissive: new THREE.Color(0xffb84c), emissiveIntensity: 0.72, roughness: 0.22,
  }));
  [[-0.46, -0.18], [0.46, -0.18]].forEach(([cx, cz]) => {
    const cDish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.052, 0.022, 12)), brassMat);
    cDish.position.set(cx, 0.832, cz);
    const cStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.022, 0.14, 10)), candleWaxMat);
    cStem.position.set(cx, 0.912, cz);
    const cFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.016, 0.048, 8)), candleFlameMat);
    cFlame.position.set(cx, 1.005, cz);
    astroTable.add(cDish, cStem, cFlame);
  });

  const crystalBallMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc4b5fd,
    emissive: 0x6366f1,
    emissiveIntensity: 0.78,
    roughness: 0.06,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  const crystalBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 20, 16)), crystalBallMat);
  crystalBall.position.y = 1.20;
  astroTable.add(crystalBall);

  const crystalHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crystalHalo = new THREE.Sprite(crystalHaloMat);
  crystalHalo.position.y = 1.20;
  crystalHalo.scale.set(1.58, 1.58, 1);
  astroTable.add(crystalHalo);

  // 占星命运扩散光环（抽牌瞬间向外扩散）
  const tarotRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tarotRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.62, 32)), tarotRingMat);
  tarotRing.rotation.x = -Math.PI * 0.5;
  tarotRing.position.y = 1.24;
  astroTable.add(tarotRing);

  // 三张悬浮微颤的高精蓝金星月塔罗牌（独立自绘星象大阿卡纳牌面 + 鎏金雕框，零素青方块！）
  const tarotCards = [];
  const cardFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.36));
  const cardCoreGeo = tracker.geo(new THREE.BoxGeometry(0.255, 0.375, 0.012));
  for (let i = 0; i < 3; i++) {
    const cardTex = createTarotCardTexture(THREE, tracker, i, H);
    const cm = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cardTex,
      emissiveMap: cardTex,
      emissive: new THREE.Color(0xffe9b0),
      emissiveIntensity: 0.32,
      roughness: 0.32,
      metalness: 0.22,
    }));
    const card = new THREE.Group();
    const core = new THREE.Mesh(cardCoreGeo, brassMat);
    const front = new THREE.Mesh(cardFaceGeo, cm);
    front.position.z = 0.0072;
    const back = new THREE.Mesh(cardFaceGeo, cm);
    back.rotation.y = Math.PI;
    back.position.z = -0.0072;
    card.add(core, front, back);
    astroTable.add(card);
    tarotCards.push({ mesh: card, mat: cm, idx: i });
  }

  // 黄铜桌侧星盘小道具
  const miniAstrolabe = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.016, 6, 18)), brassMat);
  miniAstrolabe.position.set(0.50, 0.98, 0.16);
  miniAstrolabe.rotation.set(0.4, 0.5, 0);
  astroTable.add(miniAstrolabe);

  // [PointLight #2] 占星帐篷秘紫星光
  const astroLight = new THREE.PointLight(0x9b8cff, 2.6, 12, 1.65);
  astroLight.position.set(-12.85, 2.75, -4.85);
  group.add(astroLight);

  // 2.5 【偏西中 x: -5.45, z: -2.95】祈愿天灯制作桌（精准校准至 0.82m 桌面尺度 + 倒角木缘 + H 型拉档横撑，彻底脱离喷泉基阶与红枫树池/树冠！）
  const lanternDeskGroup = new THREE.Group();
  lanternDeskGroup.name = 'star_festival_lantern_desk';
  lanternDeskGroup.position.set(-5.45, 0, -2.95);
  lanternDeskGroup.rotation.y = 0.28;
  group.add(lanternDeskGroup);

  const deskTop = new THREE.Mesh(makeBevelRectGeo(2.08, 0.085, 0.96, 0.014), warmWoodMat);
  deskTop.position.y = 0.82;
  deskTop.castShadow = true;
  const deskApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.02, 0.11, 0.82)), darkWoodMat);
  deskApron.position.y = 0.725;
  const deskEdgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.10, 0.022, 0.88)), brassMat);
  deskEdgeGold.position.y = 0.775;
  // 底部 H 型木质横撑（增强桌脚稳重结构感）
  const stretchLong = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.042, 0.052)), darkWoodMat);
  stretchLong.position.set(0, 0.22, 0);
  [-1.02, 1.02].forEach((sx) => {
    const stretchSide = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.042, 0.84)), darkWoodMat);
    stretchSide.position.set(sx, 0.22, 0);
    lanternDeskGroup.add(stretchSide);
  });
  lanternDeskGroup.add(deskTop, deskApron, deskEdgeGold, stretchLong);

  // 刺绣雪瓷蓝金丝绸桌布（桌面 + 四周垂坠织布裙摆与淡金流苏滚边）
  const deskClothTex = createLanternDeskClothTexture(THREE, tracker);
  const deskClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: deskClothTex,
    roughness: 0.76,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));
  const deskRunner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.98, 1.10)), deskClothMat);
  deskRunner.rotation.x = -Math.PI * 0.5;
  deskRunner.position.y = 0.868;
  lanternDeskGroup.add(deskRunner);

  // 前后垂挂桌布裙摆（带柔和自然斜倾 + 金丝滚边）
  [-1, 1].forEach((sz) => {
    const flap = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.98, 0.34)), deskClothMat);
    flap.position.set(0, 0.695, sz * 0.562);
    flap.rotation.x = sz * -0.08;
    const hem = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.98, 0.020, 0.014)), brassMat);
    hem.position.set(0, 0.526, sz * 0.578);
    lanternDeskGroup.add(flap, hem);
  });
  [-1, 1].forEach((sx) => {
    const sideFlap = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.10, 0.28)), deskClothMat);
    sideFlap.rotation.y = sx * Math.PI * 0.5;
    sideFlap.position.set(sx * 1.00, 0.725, 0);
    lanternDeskGroup.add(sideFlap);
  });
  const deskFootShadowGeo = tracker.geo(new THREE.PlaneGeometry(0.38, 0.38));
  deskFootShadowGeo.rotateX(-Math.PI * 0.5);
  const deskFootShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x050914,
    alphaMap: softContactAoTex,
    transparent: true,
    opacity: 0.60,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  [[-1.02, -0.42], [1.02, -0.42], [-1.02, 0.42], [1.02, 0.42]].forEach(([lx, lz], legIdx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.036, 0.78, 10)), darkWoodMat);
    leg.position.set(lx, 0.39, lz);
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.060, 0.06, 10)), brassMat);
    foot.name = `lantern_desk_foot_${legIdx}`;
    foot.position.set(lx, 0.03, lz);
    const footShadow = new THREE.Mesh(deskFootShadowGeo, deskFootShadowMat);
    footShadow.name = `lantern_desk_foot_shadow_${legIdx}`;
    footShadow.position.set(lx, 0.011, lz);
    footShadow.renderOrder = 2;
    lanternDeskGroup.add(leg, foot, footShadow);
  });

  // 左侧：平叠宣纸祈愿灯坯 + 皇家蓝丝带束结 + 精致竹箍环（严格坐落 0.868m 桌布顶面）
  const ricePaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.86 }));
  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc89a54, roughness: 0.58, metalness: 0.06 }));
  for (let s = 0; s < 4; s++) {
    const sheet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.016, 0.28)), ricePaperMat);
    sheet.position.set(-0.76 + s * 0.008, 0.880 + s * 0.018, 0.12 - s * 0.006);
    sheet.rotation.y = 0.08 - s * 0.06;
    lanternDeskGroup.add(sheet);
  }
  const stackRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.078, 0.295)), royalBlueEnamelMat);
  stackRibbon.position.set(-0.75, 0.910, 0.11);
  stackRibbon.rotation.y = 0.02;
  lanternDeskGroup.add(stackRibbon);

  // 精细竹箍圈（3 枚错落叠放的轻盈圆竹骨 + 十字细撑丝）
  const hoopGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.010, 8, 24));
  const reedGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.27, 5));
  [
    { x: -0.45, y: 0.880, z: -0.20, rx: Math.PI * 0.5, rz: 0.0 },
    { x: -0.43, y: 0.902, z: -0.18, rx: Math.PI * 0.5, rz: 0.15 },
    { x: -0.60, y: 0.948, z: -0.26, rx: Math.PI * 0.34, rz: -0.24 },
  ].forEach((hp) => {
    const hg = new THREE.Group();
    hg.position.set(hp.x, hp.y, hp.z);
    hg.rotation.set(hp.rx, 0, hp.rz);
    const hoop = new THREE.Mesh(hoopGeo, bambooMat);
    const reedA = new THREE.Mesh(reedGeo, bambooMat);
    const reedB = new THREE.Mesh(reedGeo, bambooMat);
    reedB.rotation.z = Math.PI * 0.5;
    hg.add(hoop, reedA, reedB);
    lanternDeskGroup.add(hg);
  });

  // 右后方：折叠金箔祈愿签碟 + 小木浆糊罐
  const goldLeafDish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.085, 0.025, 16)), carvedMarbleMat);
  goldLeafDish.position.set(0.80, 0.882, -0.18);
  const pastePot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.075, 0.12, 14)), warmWoodMat);
  pastePot.position.set(0.74, 0.928, 0.06);
  const pasteRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.008, 6, 16)), brassMat);
  pasteRim.rotation.x = Math.PI * 0.5;
  pasteRim.position.set(0.74, 0.988, 0.06);
  lanternDeskGroup.add(goldLeafDish, pastePot, pasteRim);

  // 雕凹石砚台（深凹亮釉墨池 + 雕花砚边 + 墨锭）+ 雪瓷三峰笔山 + 精致狼毫毛笔
  const slateInkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x262c38, roughness: 0.62, metalness: 0.15 }));
  const glossyInkMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x05080f, roughness: 0.05, metalness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.04,
  }));
  const inkstoneGroup = new THREE.Group();
  inkstoneGroup.position.set(0.40, 0.868, 0.22);
  inkstoneGroup.rotation.y = -0.14;
  const inkSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.026, 0.30)), slateInkMat);
  inkSlab.position.y = 0.013;
  // 四周雕起砚缘（形成真实下凹墨堂与墨池）
  const rimN = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.022, 0.032)), slateInkMat);
  rimN.position.set(0, 0.034, -0.134);
  const rimS = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.022, 0.032)), slateInkMat);
  rimS.position.set(0, 0.034, 0.134);
  const rimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.022, 0.24)), slateInkMat);
  rimL.position.set(-0.096, 0.034, 0);
  const rimR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.022, 0.24)), slateInkMat);
  rimR.position.set(0.096, 0.034, 0);
  const inkWell = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.155, 0.11)), glossyInkMat);
  inkWell.rotation.x = -Math.PI * 0.5;
  inkWell.position.set(0, 0.029, -0.055);
  const inkStick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.018, 0.11)), slateInkMat);
  inkStick.position.set(-0.06, 0.044, 0.055);
  inkStick.rotation.y = 0.25;
  inkstoneGroup.add(inkSlab, rimN, rimS, rimL, rimR, inkWell, inkStick);

  // 雪瓷三峰小笔山
  const brushRest = new THREE.Group();
  brushRest.position.set(0.62, 0.868, 0.26);
  brushRest.rotation.y = 0.32;
  const restBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.014, 0.034)), carvedMarbleMat);
  restBase.position.y = 0.007;
  [[-0.045, 0.028], [0, 0.046], [0.045, 0.028]].forEach(([px, ph]) => {
    const peak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, ph, 10)), carvedMarbleMat);
    peak.position.set(px, 0.012 + ph * 0.5, 0);
    brushRest.add(peak);
  });
  brushRest.add(restBase);

  // 精致竹管狼毫毛笔（竹管 + 象牙笔斗 + 浸墨尖毫）
  const brushGroup = new THREE.Group();
  brushGroup.position.set(0.60, 0.908, 0.26);
  brushGroup.rotation.set(0.06, 0.35, Math.PI * 0.48);
  const brushShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0085, 0.011, 0.30, 8)), bambooMat);
  const brushFerrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0115, 0.0105, 0.028, 8)), carvedMarbleMat);
  brushFerrule.position.y = -0.16;
  const brushTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.0105, 0.052, 8)), slateInkMat);
  brushTip.rotation.x = Math.PI;
  brushTip.position.y = -0.198;
  brushGroup.add(brushShaft, brushFerrule, brushTip);
  lanternDeskGroup.add(inkstoneGroup, brushRest, brushGroup);

  // 桌面上方悬停预热的精雕竹骨示范花灯（LatheGeometry + 丝绸烛芯贴图 + 黄铜箍 + 垂穗，自发光严格 <= 0.85 防过曝）
  const demoLantern = new THREE.Group();
  demoLantern.position.set(0, 1.32, 0);
  const demoPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    map: festLanternTex.map,
    emissive: new THREE.Color(0xffb444),
    emissiveMap: festLanternTex.emissiveMap,
    emissiveIntensity: 0.78,
    roughness: 0.44,
  }));
  const demoProfile = [
    new THREE.Vector2(0.105, -0.24),
    new THREE.Vector2(0.168, -0.18),
    new THREE.Vector2(0.228, -0.05),
    new THREE.Vector2(0.232, 0.08),
    new THREE.Vector2(0.192, 0.19),
    new THREE.Vector2(0.118, 0.25),
  ];
  const demoShell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(demoProfile, 16)), demoPaperMat);
  const demoRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.014, 8, 20)), brassMat);
  demoRim.rotation.x = Math.PI * 0.5;
  demoRim.position.y = -0.238;
  const demoTopRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.012, 8, 20)), brassMat);
  demoTopRim.rotation.x = Math.PI * 0.5;
  demoTopRim.position.y = 0.248;
  const demoFlame = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8dc }))
  );
  demoFlame.position.y = -0.15;
  const demoTassel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.024, 0.14, 7)), lanternTasselMat);
  demoTassel.position.y = -0.32;
  const demoGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffc04d,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const demoGlow = new THREE.Sprite(demoGlowMat);
  demoGlow.scale.set(1.35, 1.35, 1);
  demoLantern.add(demoShell, demoRim, demoTopRim, demoFlame, demoTassel, demoGlow);
  lanternDeskGroup.add(demoLantern);

  // [PointLight #3] 天灯祈愿桌暖金主光（精准对齐平移后书桌中心 -5.45, -2.95）
  const deskLight = new THREE.PointLight(0xffcb66, 2.5, 12, 1.65);
  deskLight.position.set(-5.45, 2.48, -2.95);
  group.add(deskLight);

  // 2.6 【中段 x: 0.4, z: -4.2】宏伟星辰祭魔导日晷喷泉（32段圆润精雕空心湿岸石池 + 3A 物理马赛克池底星河水面 + 优雅抛物水柱 + 雕花黄铜摇篮托举天球仪）
  const FOUNTAIN_X = 0.4;
  const FOUNTAIN_Z = -4.2;
  const FOUNTAIN_MAIN_WATER_Y = 1.03;
  const FOUNTAIN_UPPER_WATER_Y = 2.84;

  const fountainGroup = new THREE.Group();
  fountainGroup.name = 'star_festival_fountain_group';
  fountainGroup.position.set(FOUNTAIN_X, 0, FOUNTAIN_Z);
  group.add(fountainGroup);

  // 喷泉池壁与中柱专属大理石材质（独立克隆避免污染全广场白石，并挂接 H.applyWetShoreShader 物理湿岸毛细浸润着色器）
  const fountainBasinWallMat = tracker.mat(whiteMarbleMat.clone());
  const fountainPedBaseMat = tracker.mat(carvedMarbleMat.clone());
  const fountainUpperBowlMat = tracker.mat(carvedMarbleMat.clone());
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(fountainBasinWallMat, {
      waterY: FOUNTAIN_MAIN_WATER_Y,
      below: 0.32,
      above: 0.22,
      darken: 0.56,
      wetRoughness: 0.14,
      mossColor: 0x24485c,
      mossStrength: 0.05,
      noiseAmp: 0.045,
      noiseFreq: 1.4,
      cacheTag: 'sfp_fountain_basin',
    });
    H.applyWetShoreShader(fountainPedBaseMat, {
      waterY: FOUNTAIN_MAIN_WATER_Y,
      below: 0.32,
      above: 0.24,
      darken: 0.55,
      wetRoughness: 0.14,
      mossColor: 0x24485c,
      mossStrength: 0.05,
      noiseAmp: 0.045,
      noiseFreq: 1.6,
      cacheTag: 'sfp_fountain_ped',
    });
    H.applyWetShoreShader(fountainUpperBowlMat, {
      waterY: FOUNTAIN_UPPER_WATER_Y,
      below: 0.12,
      above: 0.10,
      darken: 0.58,
      wetRoughness: 0.14,
      mossColor: 0x24485c,
      mossStrength: 0.03,
      noiseAmp: 0.025,
      noiseFreq: 2.2,
      cacheTag: 'sfp_fountain_bowl',
    });
  }
  wetSurfaces.push(
    { mat: fountainBasinWallMat, dryRough: 0.52, wetRough: 0.18, dryMetal: 0.08, wetMetal: 0.24 },
    { mat: fountainPedBaseMat, dryRough: 0.44, wetRough: 0.16, dryMetal: 0.08, wetMetal: 0.24 },
    { mat: fountainUpperBowlMat, dryRough: 0.44, wetRough: 0.16, dryMetal: 0.08, wetMetal: 0.24 }
  );

  // 32 段圆润阶梯雪瓷基座 + 香槟金踏步压边 + LatheGeometry 空心斜切内沿水池池壁（挂接物理湿岸水痕着色器）
  const stepTier0 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.32, 4.52, 0.16, 32)), whiteMarbleMat);
  stepTier0.position.y = 0.08;
  stepTier0.receiveShadow = true;
  const stepTier0Gold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(4.32, 0.024, 8, 56)), brassMat);
  stepTier0Gold.rotation.x = Math.PI * 0.5;
  stepTier0Gold.position.y = 0.165;
  const stepBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(3.88, 4.12, 0.24, 32)), carvedMarbleMat);
  stepBase.position.y = 0.26;
  stepBase.receiveShadow = true;
  const stepGoldFillet = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.86, 0.036, 10, 48)), brassMat);
  stepGoldFillet.rotation.x = Math.PI * 0.5;
  stepGoldFillet.position.y = 0.39;

  // 空心环形喷泉石壁（外立面 → 斜切挑檐 → 圆润池冠 → 斜切内沿 → 内池壁直落至池底 y = 0.72）
  const basinProfile = [
    new THREE.Vector2(3.62, 0.38),
    new THREE.Vector2(3.59, 0.47),
    new THREE.Vector2(3.54, 0.52),
    new THREE.Vector2(3.52, 0.94),
    new THREE.Vector2(3.62, 1.01),
    new THREE.Vector2(3.60, 1.13),
    new THREE.Vector2(3.46, 1.19),
    new THREE.Vector2(3.26, 1.19),
    new THREE.Vector2(3.15, 1.12),
    new THREE.Vector2(3.11, 1.02),
    new THREE.Vector2(3.05, 0.71),
  ];
  const basinWall = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basinProfile, 32)), fountainBasinWallMat);
  basinWall.castShadow = true;
  basinWall.receiveShadow = true;

  // 喷泉下凹深蓝马赛克内池底（y = 0.72）
  const innerBasinFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0b1f4f,
    emissive: new THREE.Color(0x102f7a),
    emissiveIntensity: 0.28,
    roughness: 0.32,
    metalness: 0.22,
  }));
  const innerBasinFloor = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(3.12, 32)), innerBasinFloorMat);
  innerBasinFloor.rotation.x = -Math.PI * 0.5;
  innerBasinFloor.position.y = 0.72;

  // 喷泉外壁环绕【32段蓝金星纹铜饰浮雕带】+ 顶部鎏金压条环
  const basinBronzeFrieze = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(3.555, 3.575, 0.34, 32, 1, true)),
    starBronzeMat
  );
  basinBronzeFrieze.position.y = 0.72;
  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.36, 0.042, 10, 48)), brassMat);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.position.y = 1.20;
  fountainGroup.add(stepTier0, stepTier0Gold, stepBase, stepGoldFillet, basinWall, innerBasinFloor, basinBronzeFrieze, rimGold);

  // 8 根八角车制雕花大理石角柱（淘汰生硬方块角柱！）+ 8 枚齐平贴附外壁的立体蓝金星纹铜饰徽章 + 16 支鎏金喷水嘴（下沿 8 支 + 上碗 8 支）
  const fPilBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.165, 0.195, 0.12, 8));
  const fPilShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.135, 0.150, 0.62, 8));
  const fPilCapGeo = tracker.geo(new THREE.CylinderGeometry(0.175, 0.140, 0.10, 8));
  const fPilNeckGeo = tracker.geo(new THREE.TorusGeometry(0.145, 0.016, 6, 16));
  const fFinPedGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.088, 0.06, 10));
  const fNozzleBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.064, 0.08, 10));
  const fNozzleTipGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.042, 0.14, 10));
  const fUpperSpoutGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.040, 0.14, 8));

  for (let i = 0; i < 8; i++) {
    const ca = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cCos = Math.cos(ca), cSin = Math.sin(ca);
    const pilG = new THREE.Group();
    pilG.position.set(cCos * 3.56, 0, cSin * 3.56);
    pilG.rotation.y = -ca;
    const pB = new THREE.Mesh(fPilBaseGeo, ashlarTrimMat);
    pB.position.y = 0.44;
    const pS = new THREE.Mesh(fPilShaftGeo, carvedMarbleMat);
    pS.position.y = 0.80;
    const pN = new THREE.Mesh(fPilNeckGeo, brassMat);
    pN.rotation.x = Math.PI * 0.5;
    pN.position.y = 1.07;
    const pC = new THREE.Mesh(fPilCapGeo, ashlarTrimMat);
    pC.position.y = 1.14;
    const pFBase = new THREE.Mesh(fFinPedGeo, brassMat);
    pFBase.position.y = 1.21;
    const pilFin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.082, 12, 10)), brassMat);
    pilFin.position.y = 1.30;
    pilG.add(pB, pS, pN, pC, pFBase, pilFin);
    fountainGroup.add(pilG);

    // 内沿鎏金弧形喷水嘴（精准对齐 rimJet 起点 r = 2.94, y = 1.12，喷水不再凭空冒出！）
    const rimNozG = new THREE.Group();
    rimNozG.position.set(cCos * 3.04, 1.08, cSin * 3.04);
    rimNozG.rotation.y = Math.atan2(-cCos, -cSin);
    const nBase = new THREE.Mesh(fNozzleBaseGeo, brassMat);
    nBase.rotation.x = Math.PI * 0.5;
    const nTip = new THREE.Mesh(fNozzleTipGeo, brassMat);
    nTip.rotation.x = Math.PI * 0.34;
    nTip.position.set(0, 0.04, 0.08);
    rimNozG.add(nBase, nTip);
    fountainGroup.add(rimNozG);

    const fa = (i / 8) * Math.PI * 2;
    const fCos = Math.cos(fa), fSin = Math.sin(fa);
    // 上碗外沿 8 支鎏金溢水龙首嘴（精准对齐 upperJet 起点 r = 1.16, y = 2.86）
    const upNoz = new THREE.Mesh(fUpperSpoutGeo, brassMat);
    upNoz.position.set(fCos * 1.16, 2.84, fSin * 1.16);
    upNoz.rotation.y = Math.atan2(fCos, fSin);
    upNoz.rotation.x = Math.PI * 0.36;
    fountainGroup.add(upNoz);

    const plaque = new THREE.Group();
    plaque.position.set(fCos * 3.63, 0.72, fSin * 3.63);
    plaque.rotation.y = Math.atan2(fCos, fSin);
    const discEnamel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.055, 16)), royalBlueEnamelMat);
    discEnamel.rotation.x = Math.PI * 0.5;
    const starBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.145, 0)), brassMat);
    starBoss.scale.set(1.0, 1.0, 0.36);
    starBoss.position.z = 0.04;
    const bronzeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.028, 8, 20)), brassMat);
    bronzeRim.position.z = 0.03;
    plaque.add(discEnamel, starBoss, bronzeRim);
    fountainGroup.add(plaque);
  }

  // 收集喷泉周边 12 处真实星灯与礼堂光影世界坐标，用于 3A 水面各向异性倒影光柱
  const nearestWestLanterns = stringLanterns
    .filter((l) => l.ax < FOUNTAIN_X)
    .sort((a, b) => Math.hypot(a.ax - FOUNTAIN_X, a.az - FOUNTAIN_Z) - Math.hypot(b.ax - FOUNTAIN_X, b.az - FOUNTAIN_Z))
    .slice(0, 2);
  const nearestEastLanterns = stringLanterns
    .filter((l) => l.ax >= FOUNTAIN_X)
    .sort((a, b) => Math.hypot(a.ax - FOUNTAIN_X, a.az - FOUNTAIN_Z) - Math.hypot(b.ax - FOUNTAIN_X, b.az - FOUNTAIN_Z))
    .slice(0, 2);
  const fountainLanterns = [
    { x: FOUNTAIN_X, y: 5.05, z: FOUNTAIN_Z, color: 0x60c5ff, intensity: 0.95 }, // 天球仪蓝晶魔核正上方星辉
    { x: -3.66, y: 4.95, z: -7.55, color: 0xffcf78, intensity: 0.90 },           // 西邻雕花铁艺暖金双头灯
    { x: 4.46, y: 4.95, z: -7.55, color: 0x93c5fd, intensity: 0.88 },            // 东邻雕花铁艺星蓝双头灯
    { x: -5.45, y: 1.48, z: -2.95, color: 0xffcb66, intensity: 0.78 },           // 祈愿天灯桌悬停示范灯
    { x: -3.06, y: 4.80, z: -11.17, color: 0xffca68, intensity: 0.72 },          // 北西礼堂暖金花窗
    { x: 4.12, y: 4.80, z: -10.97, color: 0x7dd3fc, intensity: 0.72 },           // 北东礼堂冰蓝花窗
    ...nearestWestLanterns.map((l) => ({
      x: l.ax,
      y: l.ay - l.drop,
      z: l.az,
      color: l.baseCol.getHex(),
      intensity: 0.68,
    })),
    ...nearestEastLanterns.map((l) => ({
      x: l.ax,
      y: l.ay - l.drop,
      z: l.az,
      color: l.baseCol.getHex(),
      intensity: 0.68,
    })),
    { x: 16.70, y: 3.65, z: -5.85, color: 0x38bdf8, intensity: 0.54 },           // 东侧浮空魔导飞舟蓝晶魔核
    { x: -12.85, y: 2.2, z: -4.85, color: 0xa78bfa, intensity: 0.52 },           // 西侧占星帐篷星辉水晶球
  ];

  // 新版 3A 物理星河喷泉主池水面（r = 3.11 @ y = 1.03，马赛克池底折射 + RGB 焦散 + 周边星灯倒影 + 中柱接触泡沫/AO + 雨滴微涟漪）
  const fountainWater = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 3.11,
    preset: 'fountain',
    bedStyle: 'mosaic',
    maxDepth: 0.80,
    lanterns: fountainLanterns,
    lightPositions: fountainLanterns,
    obstacles: [{ x: FOUNTAIN_X, z: FOUNTAIN_Z, r: 1.02, kind: 0 }],
  });
  fountainWater.mesh.name = 'star_festival_fountain_main_water';
  fountainWater.mesh.position.set(0, FOUNTAIN_MAIN_WATER_Y, 0);
  fountainGroup.add(fountainWater.mesh);

  // 高细分头细中润尾散抛物线水柱弧线（36×12 段变径流线几何 + 流动水纹着色器 + 16 落水点白沫飞沫与细腻同心涟漪）
  function buildTaperedWaterArcGeo(curve, tubularSegs, radialSegs, rStart, rMid, rEnd) {
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const vertCount = (tubularSegs + 1) * (radialSegs + 1);
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];
    const pt = new THREE.Vector3();
    const norm = new THREE.Vector3();

    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      curve.getPointAt(t, pt);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      // 头细 (t=0) → 中润 (t≈0.48) → 尾散气化加宽 (t→1.0)
      const rad = t < 0.48
        ? THREE.MathUtils.lerp(rStart, rMid, Math.sin((t / 0.48) * Math.PI * 0.5))
        : THREE.MathUtils.lerp(rMid, rEnd, Math.pow((t - 0.48) / 0.52, 1.35));

      for (let j = 0; j <= radialSegs; j++) {
        const v = j / radialSegs;
        const theta = v * Math.PI * 2;
        const cs = Math.cos(theta);
        const sn = Math.sin(theta);
        norm.set(
          cs * N.x + sn * B.x,
          cs * N.y + sn * B.y,
          cs * N.z + sn * B.z
        ).normalize();
        const vi = i * (radialSegs + 1) + j;
        positions[vi * 3] = pt.x + norm.x * rad;
        positions[vi * 3 + 1] = pt.y + norm.y * rad;
        positions[vi * 3 + 2] = pt.z + norm.z * rad;
        normals[vi * 3] = norm.x;
        normals[vi * 3 + 1] = norm.y;
        normals[vi * 3 + 2] = norm.z;
        uvs[vi * 2] = t;
        uvs[vi * 2 + 1] = v;
      }
    }
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * (radialSegs + 1) + j;
        const b = (i + 1) * (radialSegs + 1) + j;
        const c = (i + 1) * (radialSegs + 1) + (j + 1);
        const d = i * (radialSegs + 1) + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return tracker.geo(geo);
  }

  const waterArcShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uResonance: { value: 0 },
      uCoreCol: { value: new THREE.Color(0xcceeff) },
      uFoamCol: { value: new THREE.Color(0xf4fbff) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uResonance;
      uniform vec3 uCoreCol;
      uniform vec3 uFoamCol;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        float t = vUv.x;
        float flowA = 0.5 + 0.5 * sin(t * 28.0 - uTime * 11.0 + vUv.y * 12.566);
        float flowB = 0.5 + 0.5 * sin(t * 46.0 - uTime * 15.5 - vUv.y * 6.283);
        float streak = mix(0.62, 1.0, flowA * 0.65 + flowB * 0.35);
        float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float edgeSoft = smoothstep(0.06, 0.55, ndv);
        float headFade = smoothstep(0.0, 0.06, t);
        float tailDisperse = smoothstep(1.0, 0.72, t);
        float foamMix = smoothstep(0.42, 0.96, t) * 0.65 + flowA * 0.25;
        vec3 col = mix(uCoreCol, uFoamCol, clamp(foamMix, 0.0, 1.0));
        col *= (0.86 + uResonance * 0.16);
        float alpha = clamp((0.24 + 0.38 * streak) * edgeSoft * headFade * (0.42 + 0.58 * tailDisperse), 0.0, 0.68);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  // 落水点细腻同心涟漪 GLSL 着色器（双圈扩展冰白水纹 + 中心柔沫，完整保留下层 3A 水面折射与池底马赛克砖纹）
  const fountainImpactRipples = [];
  const impactRippleGeo = tracker.geo(new THREE.CircleGeometry(0.44, 28));
  impactRippleGeo.rotateX(-Math.PI * 0.5);
  const impactRippleMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uResonance: { value: 0 },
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
      uniform float uResonance;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ph1 = fract(uTime * 0.92);
        float ph2 = fract(uTime * 0.92 + 0.5);
        float ring1 = smoothstep(0.09, 0.0, abs(r - (0.12 + ph1 * 0.82))) * (1.0 - ph1);
        float ring2 = smoothstep(0.08, 0.0, abs(r - (0.12 + ph2 * 0.82))) * (1.0 - ph2);
        float foamDot = smoothstep(0.32, 0.04, r) * (0.48 + 0.16 * sin(uTime * 7.5));
        float edgeMask = smoothstep(1.0, 0.72, r);
        float alpha = clamp((ring1 * 0.56 + ring2 * 0.44 + foamDot * 0.58) * edgeMask * (0.85 + uResonance * 0.20), 0.0, 0.64);
        if (alpha < 0.008) discard;
        vec3 col = mix(vec3(0.84, 0.95, 1.0), vec3(0.98, 0.99, 1.0), clamp(foamDot, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const fountainSplashSprites = [];
  const splashLandingSpecs = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const upperJetCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 1.16, 2.86, sa * 1.16),
      new THREE.Vector3(ca * 1.98, 2.62, sa * 1.98),
      new THREE.Vector3(ca * 2.46, FOUNTAIN_MAIN_WATER_Y + 0.01, sa * 2.46)
    );
    const upperJet = new THREE.Mesh(
      buildTaperedWaterArcGeo(upperJetCurve, 36, 12, 0.016, 0.032, 0.046),
      waterArcShaderMat
    );
    upperJet.name = `fountain_upper_water_arc_${i}`;
    upperJet.renderOrder = 3;

    const rimA = a + Math.PI / 8;
    const rca = Math.cos(rimA), rsa = Math.sin(rimA);
    const rimJetCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(rca * 2.94, 1.12, rsa * 2.94),
      new THREE.Vector3(rca * 2.28, 2.04, rsa * 2.28),
      new THREE.Vector3(rca * 1.62, FOUNTAIN_MAIN_WATER_Y + 0.01, rsa * 1.62)
    );
    const rimJet = new THREE.Mesh(
      buildTaperedWaterArcGeo(rimJetCurve, 32, 12, 0.014, 0.026, 0.038),
      waterArcShaderMat
    );
    rimJet.name = `fountain_rim_water_arc_${i}`;
    rimJet.renderOrder = 3;
    fountainGroup.add(upperJet, rimJet);

    splashLandingSpecs.push(
      { x: ca * 2.46, z: sa * 2.46, scale: 1.05, phase: i * 0.78 },
      { x: rca * 1.62, z: rsa * 1.62, scale: 0.84, phase: i * 0.78 + 1.55 }
    );
  }

  for (let i = 0; i < splashLandingSpecs.length; i++) {
    const sl = splashLandingSpecs[i];
    const rMesh = new THREE.Mesh(impactRippleGeo, impactRippleMat);
    rMesh.position.set(sl.x, FOUNTAIN_MAIN_WATER_Y + 0.012, sl.z);
    rMesh.scale.setScalar(sl.scale);
    rMesh.renderOrder = 3;
    fountainGroup.add(rMesh);
    fountainImpactRipples.push(rMesh);

    // 每处落水点叠加 2 层柔和半透明白色水花飞沫
    for (let k = 0; k < 2; k++) {
      const spMat = tracker.mat(new THREE.SpriteMaterial({
        map: waterSplashTex || sparkTex,
        color: k === 0 ? 0xf2fbff : 0xd6f2ff,
        transparent: true,
        opacity: k === 0 ? 0.42 : 0.30,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(sl.x, FOUNTAIN_MAIN_WATER_Y + 0.09 + k * 0.08, sl.z);
      const baseSc = (k === 0 ? 0.44 : 0.34) * sl.scale;
      sp.scale.set(baseSc, baseSc * 0.85, 1);
      sp.renderOrder = 4;
      fountainGroup.add(sp);
      fountainSplashSprites.push({ sp, mat: spMat, x: sl.x, z: sl.z, baseSc, layer: k, phase: sl.phase + k * 1.9 });
    }
  }

  // 中央 28–32 段圆润线脚雕花石柱 + 蓝金星纹铜环 + 上层承水盘（湿岸着色 + 3A 物理上碗水面）+ 雕花黄铜天球仪托架摇篮
  const pedBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.95, 1.16, 0.48, 28)), fountainPedBaseMat);
  pedBase.position.y = 0.94;
  const centerPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.82, 1.65, 28)), fountainBasinWallMat);
  centerPedestal.position.y = 1.78;
  const pedBronzeBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.71, 0.77, 0.36, 28, 1, true)), starBronzeMat);
  pedBronzeBand.position.y = 1.72;
  const bowlProfile = [
    new THREE.Vector2(0.48, 2.46),
    new THREE.Vector2(0.74, 2.58),
    new THREE.Vector2(1.16, 2.74),
    new THREE.Vector2(1.24, 2.86),
    new THREE.Vector2(1.14, 2.90),
    new THREE.Vector2(1.06, 2.82),
    new THREE.Vector2(0.36, 2.76),
  ];
  const bowlUpper = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bowlProfile, 32)), fountainUpperBowlMat);
  const bowlUpperWater = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 1.08,
    preset: 'fountain',
    bedStyle: 'mosaic',
    maxDepth: 0.45,
    waveAmp: 0.20,
    lanterns: fountainLanterns,
    lightPositions: fountainLanterns,
    obstacles: [{ x: FOUNTAIN_X, z: FOUNTAIN_Z, r: 0.32, kind: 0 }],
  });
  bowlUpperWater.mesh.name = 'star_festival_fountain_upper_water';
  bowlUpperWater.mesh.position.set(0, FOUNTAIN_UPPER_WATER_Y, 0);
  const bowlGoldLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.22, 0.044, 10, 36)), brassMat);
  bowlGoldLip.rotation.x = Math.PI * 0.5;
  bowlGoldLip.position.y = 2.88;

  // 雕花黄铜天球仪托架摇篮（球心抬高至 y = 5.05 + 4 支外扩弧臂外径达 1.76 >= 1.65 + 静态赤道外护圈 + 中心底枢轴，彻底杜绝中/外旋转环切割穿模！）
  const cradleStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.34, 0.34, 20)), brassMat);
  cradleStem.position.y = 2.96;
  const cradleCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.036, 8, 24)), brassMat);
  cradleCollar.rotation.x = Math.PI * 0.5;
  cradleCollar.position.y = 3.08;
  // 中心底枢轴柱精准承托外环静止南极点 (0, 5.05 - 1.52 = 3.53, 0)，视觉零悬浮且远离中/内环扫掠球
  const cradlePivotPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.095, 0.44, 16)), brassMat);
  cradlePivotPost.position.y = 3.30;
  const cradlePivotBearing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.024, 8, 20)), brassMat);
  cradlePivotBearing.rotation.x = Math.PI * 0.5;
  cradlePivotBearing.position.y = 3.51;
  // 静态水平黄铜赤道外护圈（r = 1.74 @ y = 4.92，内缘距球心 1.707 > 外环最大扫掠球半径 1.592，全程净空 >= 0.115m！）
  const cradleEquatorialRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.74, 0.036, 10, 48)), brassMat);
  cradleEquatorialRing.rotation.x = Math.PI * 0.5;
  cradleEquatorialRing.position.y = 4.92;
  fountainGroup.add(
    pedBase, centerPedestal, pedBronzeBand, bowlUpper, bowlUpperWater.mesh, bowlGoldLip,
    cradleStem, cradleCollar, cradlePivotPost, cradlePivotBearing, cradleEquatorialRing
  );
  const armFinialGeo = tracker.geo(new THREE.SphereGeometry(0.068, 10, 8));
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.20, 3.04, sa * 0.20),
      new THREE.Vector3(ca * 0.85, 3.22, sa * 0.85),
      new THREE.Vector3(ca * 1.48, 3.68, sa * 1.48),
      new THREE.Vector3(ca * 1.76, 4.38, sa * 1.76),
      new THREE.Vector3(ca * 1.74, 4.92, sa * 1.74),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 22, 0.034, 8, false)), brassMat);
    const armTip = new THREE.Mesh(armFinialGeo, brassMat);
    armTip.position.set(ca * 1.74, 4.95, sa * 1.74);
    fountainGroup.add(armMesh, armTip);
  }

  // 抬高天球仪球心至 y = 5.05（外环最底端 y = 3.53 稳坐中心枢轴，全程距 4 支摇篮臂与外护圈净空 >= 0.11m，永不切割穿模！）
  const armillaryGroup = new THREE.Group();
  armillaryGroup.position.y = 5.05;
  fountainGroup.add(armillaryGroup);

  const armRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.52, 0.072, 12, 48)), brassMat);
  const armRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.22, 0.062, 12, 40)), brassMat);
  armRingMid.rotation.x = Math.PI * 0.38;
  const armRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.92, 0.052, 10, 36)), brassMat);
  armRingInner.rotation.y = Math.PI * 0.42;

  const gnomonPivot = new THREE.Group();
  gnomonPivot.rotation.z = 0.42;
  const gnomonRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 2.72, 12)), brassMat);
  const gnomonArrow = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.082, 0.24, 8)), brassMat);
  gnomonArrow.position.y = 1.44;
  const gnomonOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.072, 10, 10)), brassMat);
  gnomonOrb.position.y = -1.36;
  gnomonPivot.add(gnomonRod, gnomonArrow, gnomonOrb);
  armillaryGroup.add(armRingOuter, armRingMid, armRingInner, gnomonPivot);

  // 在外环点缀 12 颗微亮星座钉 + 中环 8 颗刻度黄铜星钉（天球仪工艺精进）
  const studMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const studGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  const midStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.044, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(studGeo, studMat);
    st.position.set(Math.cos(a) * 1.52, Math.sin(a) * 1.52, 0);
    armRingOuter.add(st);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ms = new THREE.Mesh(midStudGeo, brassMat);
    ms.position.set(Math.cos(a) * 1.22, Math.sin(a) * 1.22, 0);
    armRingMid.add(ms);
  }

  // 天球仪核心：多面体璀璨水晶晶簇 + 精巧星芒金环（自发光严格压制 <= 1.25 防过曝烧白）
  const sundialCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f3ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.85,
    roughness: 0.06,
    metalness: 0.14,
    clearcoat: 1.0,
    flatShading: true,
  }));
  const sundialCore = new THREE.Group();
  const coreHeart = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.30, 0)), sundialCoreMat);
  coreHeart.scale.set(0.95, 1.38, 0.95);
  sundialCore.add(coreHeart);
  const shardGeo = tracker.geo(new THREE.CylinderGeometry(0.0, 0.11, 0.44, 6));
  const shardSpecs = [
    { pos: [0.16, 0.12, 0.10], rot: [0.35, 0.2, -0.58], s: 0.92 },
    { pos: [-0.17, 0.08, 0.09], rot: [0.28, -0.3, 0.62], s: 0.86 },
    { pos: [0.05, 0.10, -0.18], rot: [-0.62, 0.1, -0.18], s: 0.88 },
    { pos: [-0.10, -0.16, -0.10], rot: [2.55, 0.4, 0.35], s: 0.78 },
    { pos: [0.12, -0.15, 0.12], rot: [-2.45, -0.2, -0.45], s: 0.76 },
  ];
  shardSpecs.forEach((sh) => {
    const m = new THREE.Mesh(shardGeo, sundialCoreMat);
    m.position.set(...sh.pos);
    m.rotation.set(...sh.rot);
    m.scale.setScalar(sh.s);
    sundialCore.add(m);
  });
  const coreStarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.018, 8, 36)), brassMat);
  coreStarRing.rotation.set(0.45, 0.25, 0);
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const pip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 6, 6)), studMat);
    pip.position.set(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0);
    coreStarRing.add(pip);
  }
  sundialCore.add(coreStarRing);
  armillaryGroup.add(sundialCore);

  const sundialHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.40,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sundialHalo = new THREE.Sprite(sundialHaloMat);
  sundialHalo.scale.set(3.0, 3.0, 1);
  armillaryGroup.add(sundialHalo);

  // 喷泉 144 颗抛物线水珠与落水飞沫微粒（80 颗沿 16 道水弧流泻 + 64 颗落水点跃起水花飞沫，单 DrawCall）
  const jetCount = 144;
  const jetPos = new Float32Array(jetCount * 3);
  const jetGeo = tracker.geo(new THREE.BufferGeometry());
  jetGeo.setAttribute('position', new THREE.BufferAttribute(jetPos, 3));
  const jetMat = tracker.mat(new THREE.PointsMaterial({
    map: waterSplashTex || sparkTex,
    color: 0xe6f6ff,
    size: 0.22,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const jetPoints = new THREE.Points(jetGeo, jetMat);
  jetPoints.renderOrder = 4;
  fountainGroup.add(jetPoints);

  // [PointLight #4] 中央魔导日晷喷泉苍蓝主光（严格压制 <= 4.5）
  const fountainLight = new THREE.PointLight(0x60a5fa, 2.8, 16, 1.55);
  fountainLight.position.set(0.4, 4.25, -3.2);
  group.add(fountainLight);

  // 2.7 【东段 x: 16.65, z: -6.00】多阶石线脚星祭登舟礼台 + 蓝金星纹铜饰 + 精致魔导烟花发射台 + 浮空魔导飞舟（拉足与糖果亭/东翼占星亭/仪旗杆/东铁拱净空！）
  const dockGroup = new THREE.Group();
  dockGroup.name = 'star_festival_airship_dock';
  dockGroup.position.set(16.65, 0, -6.00);
  group.add(dockGroup);

  // 深皇家青蓝雕石顶板材质（用于登舟高台与烟花发射台顶面，杜绝高光烧穿死白 #FFFFFF！）
  const royalSlateDeckMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x2a3b64,
    roughness: 0.62,
    metalness: 0.16,
    emissiveIntensity: 0,
  }, 'ashlar', 3, 2, { normalStrength: 0.52, useRoughness: false })));
  wetSurfaces.push({ mat: royalSlateDeckMat, dryRough: 0.62, wetRough: 0.22, dryMetal: 0.16, wetMetal: 0.30 });

  // 多阶白石线脚登舟礼台 + 蓝金星纹铜饰腰带 + 两侧大理石宝瓶护栏（精炼收宽 6.70m，左右净空充裕）
  const tier0 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.70, 0.16, 5.05)), carvedMarbleMat);
  tier0.position.y = 0.08;
  tier0.receiveShadow = true;
  const tier1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.40, 0.46, 4.60)), whiteMarbleMat);
  tier1.position.y = 0.39;
  tier1.receiveShadow = true;
  const tier1Cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.62, 0.10, 4.82)), carvedMarbleMat);
  tier1Cornice.position.y = 0.65;
  const tier2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.96, 0.48, 3.88)), whiteMarbleMat);
  tier2.position.y = 0.88;
  tier2.receiveShadow = true;
  const tier2SlateInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.58, 0.032, 3.52)), royalSlateDeckMat);
  tier2SlateInset.position.y = 1.132;
  tier2SlateInset.receiveShadow = true;
  const stageBronzeApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.04, 0.30, 3.95)), starBronzeMat);
  stageBronzeApron.position.y = 0.88;
  dockGroup.add(tier0, tier1, tier1Cornice, tier2, tier2SlateInset, stageBronzeApron);

  // 舞台前缘两翼大理石宝瓶护栏（留空中央登舟礼阶）
  buildMarbleVaseBalustrade(dockGroup, { x0: -2.84, x1: -1.30, yBase: 1.1, z: 1.84, step: 0.44 });
  buildMarbleVaseBalustrade(dockGroup, { x0: 1.30, x1: 2.84, yBase: 1.1, z: 1.84, step: 0.44 });

  // 平台正前方四阶均布礼梯（配香槟金踏步压边与两侧大理石梯帮，最南缘 -6.00 + 2.82 = -3.18 严避行走区）
  for (let s = 0; s < 4; s++) {
    const sw = 2.50 - s * 0.12;
    const sy = 0.14 + s * 0.28;
    const sz = 2.62 - s * 0.32;
    const stp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw, 0.28, 0.38)), carvedMarbleMat);
    stp.position.set(0, sy, sz);
    const nosing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw + 0.02, 0.026, 0.04)), brassMat);
    nosing.position.set(0, sy + 0.138, sz + 0.185);
    dockGroup.add(stp, nosing);
  }
  [-1.32, 1.32].forEach((cx) => {
    const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.56, 1.24)), whiteMarbleMat);
    cheek.position.set(cx, 0.28, 2.20);
    const cheekCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.06, 1.28)), brassMat);
    cheekCap.position.set(cx, 0.58, 2.20);
    dockGroup.add(cheek, cheekCap);
  });
  const deckGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.10, 0.08, 4.00)), brassMat);
  deckGoldTrim.position.y = 1.12;
  dockGroup.add(deckGoldTrim);

  // 6 根黄铜系泊柱 + 受光控曝红蓝魔导航标灯（emissiveIntensity <= 0.72 防过曝，严格错开 consoleGroup！）
  const beaconMats = [];
  [[-2.74, 1.52], [2.74, 1.52], [-2.74, -1.64], [2.74, -1.64], [-1.28, 1.52], [1.28, 1.52]].forEach(([bx, bz], idx) => {
    const bollard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.14, 0.84, 10)), brassMat);
    bollard.position.set(bx, 1.52, bz);
    const colHex = idx % 2 === 0 ? 0x38bdf8 : 0xf43f5e;
    const bm = tracker.mat(new THREE.MeshStandardMaterial({
      color: idx % 2 === 0 ? 0xbae6fd : 0xfecdd3,
      emissive: new THREE.Color(colHex),
      emissiveIntensity: 0.65,
      roughness: 0.28,
      metalness: 0.18,
    }));
    const lampTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.082, 10, 10)), bm);
    lampTop.position.set(bx, 2.00, bz);
    dockGroup.add(bollard, lampTop);
    beaconMats.push(bm);
  });

  // 观星烟花发射控台：稳坐 tier2 净空石板顶面 (y=1.148, z=0.80, x=-1.98, scale=0.82)，距前护栏与系泊柱均留足净空零穿模！
  const consoleGroup = new THREE.Group();
  consoleGroup.name = 'star_festival_airship_console';
  consoleGroup.userData.isFireworkLaunchPlatform = true;
  consoleGroup.position.set(-1.98, 1.148, 0.80);
  consoleGroup.scale.setScalar(0.82);
  dockGroup.add(consoleGroup);

  // 1) 多级雪瓷石/胡桃木雕花基座 + 香槟金腰线
  const fwPlinth0 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.12, 1.08)), carvedMarbleMat);
  fwPlinth0.position.y = 0.06;
  fwPlinth0.receiveShadow = true;
  const fwPlinth1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.14, 0.94)), whiteMarbleMat);
  fwPlinth1.position.y = 0.19;
  fwPlinth1.castShadow = true;
  fwPlinth1.receiveShadow = true;
  const fwPlinthTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.036, 0.98)), brassMat);
  fwPlinthTrim.position.y = 0.27;

  const fwBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.62, 0.82)), darkWoodMat);
  fwBody.position.y = 0.59;
  fwBody.castShadow = true;
  fwBody.receiveShadow = true;
  const fwBronzeBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.16, 0.86)), starBronzeMat);
  fwBronzeBand.position.y = 0.37;
  consoleGroup.add(fwPlinth0, fwPlinth1, fwPlinthTrim, fwBody, fwBronzeBand);

  // 四角雪瓷雕花方壁柱 + 香槟金柱头柱础
  [[-0.72, -0.39], [0.72, -0.39], [-0.72, 0.39], [0.72, 0.39]].forEach(([px, pz]) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.68, 0.14)), carvedMarbleMat);
    pil.position.set(px, 0.61, pz);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.055, 0.18)), brassMat);
    cap.position.set(px, 0.94, pz);
    consoleGroup.add(pil, cap);
  });

  // 2) 正面与两侧皇家蓝金纹章饰板（控曝深皇家蓝釉面 + 双线鎏金框 + 八芒星浮雕徽章）
  const fwCrestBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1644b8,
    emissive: new THREE.Color(0x133380),
    emissiveIntensity: 0.14,
    roughness: 0.34,
    metalness: 0.38,
  }));
  [-0.36, 0.36].forEach((ix) => {
    const fGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.38, 0.028)), brassMat);
    fGold.position.set(ix, 0.66, 0.415);
    const fBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.30, 0.036)), fwCrestBlueMat);
    fBlue.position.set(ix, 0.66, 0.420);
    const fStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), brassMat);
    fStar.scale.set(1.0, 1.0, 0.32);
    fStar.position.set(ix, 0.66, 0.445);
    const fRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.012, 6, 16)), brassMat);
    fRing.position.set(ix, 0.66, 0.442);
    consoleGroup.add(fGold, fBlue, fStar, fRing);
  });
  [-1, 1].forEach((side) => {
    const sGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.38, 0.56)), brassMat);
    sGold.position.set(side * 0.745, 0.66, 0);
    const sBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.30, 0.48)), fwCrestBlueMat);
    sBlue.position.set(side * 0.750, 0.66, 0);
    consoleGroup.add(sGold, sBlue);
  });

  // 3) 控曝深青蓝石板顶台面（emissive = 0，彻底杜绝死白爆光）+ 香槟金出挑压边
  const fwDeckFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.065, 0.96)), carvedMarbleMat);
  fwDeckFrame.position.y = 0.955;
  fwDeckFrame.receiveShadow = true;
  const fwDeckRimGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.70, 0.032, 1.00)), brassMat);
  fwDeckRimGold.position.y = 0.925;
  const fwDeckSlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.028, 0.80)), royalSlateDeckMat);
  fwDeckSlate.position.y = 0.992;
  fwDeckSlate.receiveShadow = true;
  consoleGroup.add(fwDeckFrame, fwDeckRimGold, fwDeckSlate);

  // 4) 香槟金镂空雕花护栏边框（环绕左、后、右三边，正面留空供点火操控）
  const fwRailPostGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.28, 8));
  const fwRailOrbGeo = tracker.geo(new THREE.SphereGeometry(0.032, 8, 8));
  const railCorners = [
    [-0.76, -0.41], [0.0, -0.41], [0.76, -0.41],
    [-0.76, 0.39], [0.76, 0.39],
  ];
  railCorners.forEach(([rx, rz]) => {
    const p = new THREE.Mesh(fwRailPostGeo, brassMat);
    p.position.set(rx, 1.13, rz);
    const orb = new THREE.Mesh(fwRailOrbGeo, brassMat);
    orb.position.set(rx, 1.28, rz);
    consoleGroup.add(p, orb);
  });
  const backRailTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 1.54, 8)), brassMat);
  backRailTop.rotation.z = Math.PI * 0.5;
  backRailTop.position.set(0, 1.23, -0.41);
  const backRailMid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 1.54, 8)), brassMat);
  backRailMid.rotation.z = Math.PI * 0.5;
  backRailMid.position.set(0, 1.09, -0.41);
  consoleGroup.add(backRailTop, backRailMid);
  [-0.76, 0.76].forEach((sx) => {
    const sTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.82, 8)), brassMat);
    sTop.rotation.x = Math.PI * 0.5;
    sTop.position.set(sx, 1.23, -0.01);
    const sMid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.82, 8)), brassMat);
    sMid.rotation.x = Math.PI * 0.5;
    sMid.position.set(sx, 1.09, -0.01);
    consoleGroup.add(sTop, sMid);
  });
  [-0.38, 0.38].forEach((ax) => {
    const scroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.011, 6, 14, Math.PI)), brassMat);
    scroll.position.set(ax, 1.09, -0.41);
    consoleGroup.add(scroll);
  });

  // 5) 排布整齐的 10 联装黄铜/皇家深蓝魔导烟花发射筒阵列 + 夹持木架 + 鎏金引线汇流管
  const mortarRackFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.14, 0.44)), warmWoodMat);
  mortarRackFrame.position.set(-0.22, 1.07, -0.08);
  const mortarRackBrass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.99, 0.032, 0.47)), brassMat);
  mortarRackBrass.position.set(-0.22, 1.13, -0.08);
  consoleGroup.add(mortarRackFrame, mortarRackBrass);

  const mortarNavyMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x162b5c,
    roughness: 0.36,
    metalness: 0.62,
    emissiveIntensity: 0,
  }));
  const mortarBoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x090d18,
    roughness: 0.92,
    metalness: 0.10,
    emissiveIntensity: 0,
  }));
  const fuseCordMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9b25f,
    emissive: new THREE.Color(0x9a6418),
    emissiveIntensity: 0.24,
    roughness: 0.62,
  }));
  const mortarTubeGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.052, 0.44, 14));
  const mortarFlangeGeo = tracker.geo(new THREE.TorusGeometry(0.048, 0.010, 6, 16));
  const mortarBoreGeo = tracker.geo(new THREE.CircleGeometry(0.034, 12));

  // 中央点火汇流分配器
  const manifoldBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.10, 0.16)), brassMat);
  manifoldBox.position.set(0.32, 1.05, -0.06);
  consoleGroup.add(manifoldBox);

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      const mx = -0.58 + col * 0.18;
      const mz = row === 0 ? -0.20 : 0.04;
      const fanTiltZ = (2 - col) * 0.085;
      const fanTiltX = row === 0 ? -0.10 : 0.05;
      const mg = new THREE.Group();
      mg.position.set(mx, 1.04, mz);
      mg.rotation.set(fanTiltX, 0, fanTiltZ);

      const tube = new THREE.Mesh(mortarTubeGeo, (row + col) % 2 === 0 ? brassMat : mortarNavyMat);
      tube.position.y = 0.22;
      const muzzle = new THREE.Mesh(mortarFlangeGeo, brassMat);
      muzzle.rotation.x = Math.PI * 0.5;
      muzzle.position.y = 0.435;
      const waistBand = new THREE.Mesh(mortarFlangeGeo, brassMat);
      waistBand.rotation.x = Math.PI * 0.5;
      waistBand.position.y = 0.26;
      const bore = new THREE.Mesh(mortarBoreGeo, mortarBoreMat);
      bore.rotation.x = -Math.PI * 0.5;
      bore.position.y = 0.442;
      mg.add(tube, muzzle, waistBand, bore);
      consoleGroup.add(mg);

      // 每支发射筒底部的曲弧引线接入右侧点火汇流器
      const fuseCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(mx, 1.07, mz + 0.04),
        new THREE.Vector3((mx + 0.30) * 0.5, 1.03 + (col % 2) * 0.03, mz + 0.11),
        new THREE.Vector3(0.28, 1.06, -0.06)
      );
      const fuse = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(fuseCurve, 8, 0.006, 5, false)), fuseCordMat);
      consoleGroup.add(fuse);
    }
  }

  // 6) 右侧整合式黄铜试启动/礼花点火操控台（保留完整 [E] 拉杆动画，全面控曝 emissiveIntensity <= 0.72！）
  const lecternBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.22, 0.36)), darkIronMat);
  lecternBase.position.set(0.46, 1.11, 0.14);
  const conPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.06, 0.38)), brassMat);
  conPanel.position.set(0.46, 1.24, 0.15);
  conPanel.rotation.x = 0.34;
  const conGaugeBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.014, 6, 18)), brassMat);
  conGaugeBezel.position.set(0.36, 1.285, 0.175);
  conGaugeBezel.rotation.x = -Math.PI * 0.5 + 0.34;
  const conGaugeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.56,
    roughness: 0.25,
    metalness: 0.14,
  }));
  const conGauge = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.082, 16)), conGaugeMat);
  conGauge.position.set(0.36, 1.288, 0.176);
  conGauge.rotation.x = -Math.PI * 0.5 + 0.34;

  const leverPivot = new THREE.Group();
  leverPivot.position.set(0.56, 1.25, 0.16);
  const leverArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.34, 8)), brassMat);
  leverArm.position.y = 0.17;
  const leverKnobMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcf4ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.64,
    roughness: 0.22,
    metalness: 0.18,
  }));
  const leverKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 12, 10)), leverKnobMat);
  leverKnob.position.y = 0.35;
  leverPivot.add(leverArm, leverKnob);
  leverPivot.rotation.x = -0.35;
  consoleGroup.add(lecternBase, conPanel, conGaugeBezel, conGauge, leverPivot);

  // ----- 精巧华丽「浮空魔导飞舟」（精准悬浮于登舟礼台正上方，与右侧冰蓝霜树/糖果亭/东翼占星亭/东侧樱树均留足清晰净空！） -----
  const AIRSHIP_BASE_X = 16.70;
  const AIRSHIP_BASE_Y = 3.65;
  const AIRSHIP_BASE_Z = -5.85;
  const airshipGroup = new THREE.Group();
  airshipGroup.name = 'star_festival_magic_airship';
  airshipGroup.position.set(AIRSHIP_BASE_X, AIRSHIP_BASE_Y, AIRSHIP_BASE_Z);
  airshipGroup.rotation.y = 0.06;
  airshipGroup.scale.setScalar(0.72);
  group.add(airshipGroup);

  const hullMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: airshipHullTex,
    roughness: 0.36,
    metalness: 0.24,
  }));
  wetSurfaces.push({ mat: hullMat, dryRough: 0.36, wetRough: 0.14, dryMetal: 0.24, wetMetal: 0.38 });

  // 流线型主船体：24 段平滑曲面龙骨前艏/后艉 + 船舯 + 鎏金舷侧护条 + 优雅弧形船首龙骨
  const hullMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.5, 1.48, 2.34)), hullMat);
  hullMid.castShadow = true;
  airshipGroup.add(hullMid);

  const bowProfile = [
    new THREE.Vector2(1.22, 0.0),
    new THREE.Vector2(1.18, 0.56),
    new THREE.Vector2(1.04, 1.18),
    new THREE.Vector2(0.80, 1.78),
    new THREE.Vector2(0.48, 2.34),
    new THREE.Vector2(0.18, 2.74),
    new THREE.Vector2(0.02, 2.94),
  ];
  const hullBow = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bowProfile, 24)), hullMat);
  hullBow.rotation.z = Math.PI * 0.5;
  hullBow.scale.set(0.62, 1.0, 0.96);
  hullBow.position.set(-2.72, 0.02, 0);
  hullBow.castShadow = true;
  airshipGroup.add(hullBow);

  const sternProfile = [
    new THREE.Vector2(1.20, 0.0),
    new THREE.Vector2(1.14, 0.54),
    new THREE.Vector2(0.98, 1.12),
    new THREE.Vector2(0.74, 1.68),
    new THREE.Vector2(0.48, 2.12),
    new THREE.Vector2(0.26, 2.34),
    new THREE.Vector2(0.02, 2.40),
  ];
  const hullStern = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(sternProfile, 24)), hullMat);
  hullStern.rotation.z = -Math.PI * 0.5;
  hullStern.scale.set(0.62, 1.0, 0.95);
  hullStern.position.set(2.72, 0.04, 0);
  hullStern.castShadow = true;
  airshipGroup.add(hullStern);

  // 左右舷鎏金流线护条（沿船艏至船艉一气呵成）+ 底部弧形鎏金龙骨与上翘船首斜桅
  [-1, 1].forEach((side) => {
    const upperStrakeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-5.45, 0.14, side * 0.14),
      new THREE.Vector3(-3.80, 0.52, side * 1.02),
      new THREE.Vector3(-2.40, 0.62, side * 1.18),
      new THREE.Vector3(2.40, 0.62, side * 1.18),
      new THREE.Vector3(3.85, 0.52, side * 0.96),
      new THREE.Vector3(4.92, 0.16, side * 0.22),
    ]);
    const lowerStrakeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-5.25, -0.04, side * 0.12),
      new THREE.Vector3(-3.65, -0.10, side * 1.04),
      new THREE.Vector3(-2.40, -0.06, side * 1.19),
      new THREE.Vector3(2.40, -0.06, side * 1.19),
      new THREE.Vector3(3.75, -0.08, side * 0.98),
      new THREE.Vector3(4.85, -0.02, side * 0.24),
    ]);
    airshipGroup.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(upperStrakeCurve, 28, 0.045, 8, false)), brassMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lowerStrakeCurve, 28, 0.036, 8, false)), brassMat)
    );
  });

  const keelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.35, 0.68, 0),
    new THREE.Vector3(-5.30, 0.08, 0),
    new THREE.Vector3(-3.60, -0.78, 0),
    new THREE.Vector3(0.0, -0.84, 0),
    new THREE.Vector3(3.60, -0.76, 0),
    new THREE.Vector3(4.95, -0.10, 0),
  ]);
  const keel = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(keelCurve, 28, 0.105, 8, false)), brassMat);
  const bowsprit = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.11, 1.88, 12)), brassMat);
  bowsprit.rotation.z = Math.PI * 0.5 + 0.24;
  bowsprit.position.set(-5.88, 0.54, 0);
  airshipGroup.add(keel, bowsprit);

  // 船首精雕流羽星翼船首像（ExtrudeGeometry 掠翼飞羽轮廓 + 鎏金前缘羽脊饰条 + 冰蓝航行灯）
  const figureheadMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.26,
    roughness: 0.18,
    metalness: 0.18,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
  }));
  const starWingShape = new THREE.Shape();
  starWingShape.moveTo(0.0, 0.0);
  starWingShape.bezierCurveTo(0.32, 0.22, 0.92, 0.44, 1.52, 0.48); // 上掠前缘
  starWingShape.bezierCurveTo(1.28, 0.26, 1.06, 0.20, 0.88, 0.18); // 第一片主羽
  starWingShape.bezierCurveTo(1.06, 0.10, 1.18, 0.08, 1.24, 0.06);
  starWingShape.bezierCurveTo(1.02, -0.02, 0.80, -0.04, 0.66, -0.04); // 第二片羽
  starWingShape.bezierCurveTo(0.82, -0.11, 0.92, -0.14, 0.96, -0.15);
  starWingShape.bezierCurveTo(0.72, -0.22, 0.48, -0.22, 0.36, -0.20); // 第三片羽
  starWingShape.bezierCurveTo(0.46, -0.27, 0.54, -0.30, 0.56, -0.31);
  starWingShape.bezierCurveTo(0.30, -0.34, 0.10, -0.24, 0.0, -0.12);
  starWingShape.closePath();
  const starWingGeo = tracker.geo(new THREE.ExtrudeGeometry(starWingShape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  }));
  const wingTrimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.02),
    new THREE.Vector3(0.45, 0.24, 0.02),
    new THREE.Vector3(0.98, 0.42, 0.02),
    new THREE.Vector3(1.52, 0.48, 0.02),
  ]);
  const wingTrimGeo = tracker.geo(new THREE.TubeGeometry(wingTrimCurve, 16, 0.024, 8, false));
  const wingSpineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, -0.04, 0.022),
    new THREE.Vector3(0.54, 0.04, 0.022),
    new THREE.Vector3(1.16, 0.07, 0.022),
  ]);
  const wingSpineGeo = tracker.geo(new THREE.TubeGeometry(wingSpineCurve, 12, 0.015, 6, false));

  [-1, 1].forEach((side) => {
    const wg = new THREE.Group();
    wg.position.set(-5.32, 0.28, side * 0.22);
    wg.rotation.y = side * -0.44;
    wg.rotation.z = 0.06;
    wg.rotation.x = side * 0.18;
    const wingMesh = new THREE.Mesh(starWingGeo, figureheadMat);
    const wingTrim = new THREE.Mesh(wingTrimGeo, brassMat);
    const wingSpine = new THREE.Mesh(wingSpineGeo, brassMat);
    wg.add(wingMesh, wingTrim, wingSpine);
    airshipGroup.add(wg);
  });
  const bowCrest = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.026, 8, 20)), brassMat);
  bowCrest.rotation.y = Math.PI * 0.5;
  bowCrest.position.set(-5.42, 0.28, 0);
  const bowLampMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcf4ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.72,
    roughness: 0.22,
  }));
  const bowLamp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.13, 12, 12)), bowLampMat);
  bowLamp.position.set(-6.76, 0.76, 0);
  airshipGroup.add(bowCrest, bowLamp);

  // 船顶甲板、雕花护栏与木质驾驶舱 + 多辐舵轮
  const deckFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.8, 0.12, 2.25)), warmWoodMat);
  deckFloor.position.set(0.1, 0.76, 0);
  airshipGroup.add(deckFloor);

  [-1.08, 1.08].forEach((rz) => {
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.4, 0.07, 0.07)), brassMat);
    topRail.position.set(0.1, 1.24, rz);
    airshipGroup.add(topRail);
    for (let i = 0; i < 8; i++) {
      const rp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.48, 6)), brassMat);
      rp.position.set(-2.9 + i * 0.86, 1.0, rz);
      airshipGroup.add(rp);
    }
  });

  // 驾驶舱与发光琉璃窗 + 舵轮
  const cabinBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 1.18, 1.65)), navyVelvetMat);
  cabinBody.position.set(1.35, 1.38, 0);
  const cabinRoof = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.95, 1.05, 2.55, 12, 1, false, 0, Math.PI)), brassMat);
  cabinRoof.rotation.z = Math.PI * 0.5;
  cabinRoof.position.set(1.35, 1.96, 0);
  const cabinWin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.44, 1.48)), warmWinMat);
  cabinWin.position.set(1.35, 1.52, 0);
  airshipGroup.add(cabinBody, cabinRoof, cabinWin);

  // 船甲板多辐木质舵轮
  const helmGroup = new THREE.Group();
  helmGroup.position.set(-0.35, 1.28, 0);
  const helmRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.035, 8, 20)), warmWoodMat);
  helmRim.rotation.y = Math.PI * 0.5;
  helmGroup.add(helmRim);
  for (let i = 0; i < 6; i++) {
    const spk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.78, 5)), brassMat);
    spk.rotation.x = (i / 6) * Math.PI;
    helmGroup.add(spk);
  }
  airshipGroup.add(helmGroup);

  // 船艉飘扬的圣阿斯拉冰蓝星辰三角旌旗
  const mast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.055, 2.4, 8)), brassMat);
  mast.position.set(3.2, 1.95, 0);
  const pennantMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.42, side: THREE.DoubleSide, roughness: 0.5,
  }));
  const pennant = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.65, 0.65, 6, 1)), pennantMat);
  pennant.position.set(4.02, 2.72, 0);
  airshipGroup.add(mast, pennant);
  flags.push(pennant);

  // 3 组可高速旋转的黄铜多叶螺旋桨（左右舷吊臂 + 船艉主推进器）
  const propellers = [];
  const propSpecs = [
    { x: -0.6, y: 0.12, z: 1.88, scale: 1.0, axis: 'x' },
    { x: -0.6, y: 0.12, z: -1.88, scale: 1.0, axis: 'x' },
    { x: 5.25, y: 0.22, z: 0, scale: 1.15, axis: 'x' },
  ];
  const bladeGeo = tracker.geo(new THREE.BoxGeometry(0.05, 0.92, 0.17));
  propSpecs.forEach((ps) => {
    if (ps.z !== 0) {
      const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.22, Math.abs(ps.z))), brassMat);
      strut.position.set(ps.x, ps.y, ps.z * 0.5);
      airshipGroup.add(strut);
    }
    const pod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.96, 10)), brassMat);
    pod.rotation.z = Math.PI * 0.5;
    pod.position.set(ps.x, ps.y, ps.z);
    airshipGroup.add(pod);

    const rotor = new THREE.Group();
    rotor.position.set(ps.z === 0 ? ps.x + 0.54 : ps.x - 0.52, ps.y, ps.z);
    const hub = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.12 * ps.scale, 8, 8)), brassMat);
    rotor.add(hub);
    for (let b = 0; b < 4; b++) {
      const bl = new THREE.Mesh(bladeGeo, brassMat);
      bl.rotation.x = (b / 4) * Math.PI * 2;
      bl.scale.setScalar(ps.scale);
      rotor.add(bl);
    }
    airshipGroup.add(rotor);
    propellers.push(rotor);
  });

  // 两对优雅半透明发光魔导星翼帆（控曝 <= 0.72）
  const wingSailMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    roughness: 0.18,
  }));
  const wingSails = [];
  [-1, 1].forEach((side) => {
    const wg = new THREE.Group();
    wg.position.set(0.35, 0.65, side * 1.16);
    const spar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.05, 2.8, 6)), brassMat);
    spar.rotation.x = side * Math.PI * 0.38;
    spar.position.set(0, 0.42, side * 1.1);
    const sail = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.75, 1.45)), wingSailMat);
    sail.position.set(0.35, 0.45, side * 1.25);
    sail.rotation.x = side * 0.92;
    wg.add(spar, sail);
    airshipGroup.add(wg);
    wingSails.push({ grp: wg, side });
  });

  // 船腹冰蓝浮空魔导晶核 + 双魔纹光环 + 柔和 GLSL 浮空能量光锥（严控自发光 <= 0.82 防下方高台过曝烧白！）
  const coreMount = new THREE.Group();
  coreMount.position.set(0, -1.25, 0);
  airshipGroup.add(coreMount);

  const airshipCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f1ff,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.72,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
  }));
  const airshipCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.62, 0)), airshipCoreMat);
  airshipCore.scale.set(1.15, 1.35, 1.15);
  coreMount.add(airshipCore);

  const runeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.15, 0.045, 8, 36)), runeRingMat);
  coreRingA.rotation.x = Math.PI * 0.5;
  const coreRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.52, 0.035, 8, 40)), runeRingMat);
  coreRingB.rotation.x = Math.PI * 0.5;
  coreRingB.position.y = -0.25;
  coreMount.add(coreRingA, coreRingB);

  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(3.0, 3.0, 1);
  coreMount.add(coreHalo);

  // 向下投射的浮空魔导能量光锥（高度 2.05m 精准落于登舟礼台顶面 y≈1.15，绝不刺穿礼台与地面！）
  const levitationCone = H.createVolumetricShaft(tracker, {
    topR: 0.46,
    botR: 1.78,
    height: 2.05,
    color: 0x38bdf8,
    opacity: 0.18,
  });
  levitationCone.mesh.position.set(0, -1.02, 0);
  coreMount.add(levitationCone.mesh);

  // [PointLight #5] 浮空魔导飞舟蓝晶魔核主光（控曝压低至 1.8~2.8，保留香槟金与冰青层次）
  const airshipLight = new THREE.PointLight(0x38bdf8, 1.9, 16, 1.75);
  airshipLight.position.set(AIRSHIP_BASE_X, 2.55, -4.85);
  group.add(airshipLight);

  // [PointLight #6] 东侧学院礼宾红毯与星门暖金灯（控曝 <= 2.4）
  const eastArchLight = new THREE.PointLight(0xffc978, 2.1, 14, 1.7);
  eastArchLight.position.set(20.4, 3.9, -0.5);
  group.add(eastArchLight);

  /* ==========================================================================
   * 阶段 3：高质量化 — 背景 28 盏远空天灯 + 玩家放飞祈愿天灯池 + 3D 物理弹道烟花系统
   * ========================================================================== */

  // 3.1 夜空持续缓慢升起的 28 盏远空背景祈愿天灯（InstancedMesh + Points 柔光 = 2 DrawCall）
  const bgLanternCount = 28;
  const bgLanternGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.16, 0.52, 7));
  const bgLanternMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffc05c }));
  const bgLanternInst = new THREE.InstancedMesh(bgLanternGeo, bgLanternMat, bgLanternCount);
  group.add(bgLanternInst);

  const bgGlowPos = new Float32Array(bgLanternCount * 3);
  const bgGlowGeo = tracker.geo(new THREE.BufferGeometry());
  bgGlowGeo.setAttribute('position', new THREE.BufferAttribute(bgGlowPos, 3));
  const bgGlowMat = tracker.mat(new THREE.PointsMaterial({
    map: glowDiscTex,
    color: 0xffb347,
    size: 2.8,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bgGlowPoints = new THREE.Points(bgGlowGeo, bgGlowMat);
  group.add(bgGlowPoints);

  const bgLanterns = [];
  for (let i = 0; i < bgLanternCount; i++) {
    bgLanterns.push({
      x: -26 + rng() * 52,
      y: 3.5 + rng() * 24,
      z: -15 - rng() * 22,
      vy: 0.36 + rng() * 0.34,
      drift: (rng() - 0.5) * 0.25,
      phase: rng() * Math.PI * 2,
      scale: 0.72 + rng() * 0.65,
    });
  }

  // 3.2 【创意亮点① 视觉实体】玩家亲手点燃放飞的 3D 祈愿天灯池（最多 12 盏同屏齐飞！）
  const WISH_POOL_SIZE = 12;
  const wishLanternPool = [];
  const wishShellGeo = tracker.geo(new THREE.CylinderGeometry(0.25, 0.16, 0.54, 8));
  const wishRimGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.015, 6, 16));
  const wishFlameGeo = tracker.geo(new THREE.SphereGeometry(0.065, 6, 6));
  const wishFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8dc }));

  for (let i = 0; i < WISH_POOL_SIZE; i++) {
    const wg = new THREE.Group();
    wg.visible = false;
    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.96,
    }));
    const shell = new THREE.Mesh(wishShellGeo, pMat);
    const rim = new THREE.Mesh(wishRimGeo, brassMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = -0.26;
    const flame = new THREE.Mesh(wishFlameGeo, wishFlameMat);
    flame.position.y = -0.18;
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffb74d,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.scale.set(2.1, 2.1, 1);

    // 4 颗尾随金色火星微粒
    const trail = [];
    for (let t = 0; t < 4; t++) {
      const tm = tracker.mat(new THREE.SpriteMaterial({
        map: sparkTex,
        color: 0xfde68a,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const ts = new THREE.Sprite(tm);
      ts.scale.set(0.22 - t * 0.03, 0.22 - t * 0.03, 1);
      wg.add(ts);
      trail.push({ sp: ts, mat: tm, off: t * 0.9 });
    }
    wg.add(shell, rim, flame, halo);
    group.add(wg);
    wishLanternPool.push({
      group: wg,
      shellMat: pMat,
      haloMat: hMat,
      trail,
      active: false,
      age: 0,
      maxAge: 22,
      baseX: -4.2,
      baseZ: -1.6,
      spiralR: 0.45,
      phase: 0,
      vy: 1.05,
    });
  }
  let wishCursor = 0;

  function launchWishLantern(startX, startZ) {
    const slot = wishLanternPool[wishCursor % WISH_POOL_SIZE];
    wishCursor++;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 20 + Math.random() * 5;
    slot.baseX = startX + (Math.random() - 0.5) * 0.45;
    slot.baseZ = startZ - 0.45;
    slot.spiralR = 0.35 + Math.random() * 0.55;
    slot.phase = Math.random() * Math.PI * 2;
    slot.vy = 0.92 + Math.random() * 0.32;
    const tintList = [0xffcf5c, 0xffb347, 0xffe082, 0xff9e7d];
    const tint = tintList[wishCursor % tintList.length];
    slot.shellMat.color.setHex(tint);
    slot.haloMat.color.setHex(tint);
    slot.group.position.set(slot.baseX, 1.38, slot.baseZ);
    slot.group.scale.setScalar(0.25);
    slot.group.visible = true;
  }

  // 3.3 真实物理弹道 3D 星辰祭节庆烟花粒子系统（6 枚并发 × 72 颗星火 = 432 粒子单 DrawCall）
  const MAX_FIREWORKS = 6;
  const SPARKS_PER_FW = 72;
  const TOTAL_FW_PTS = MAX_FIREWORKS * (SPARKS_PER_FW + 1); // +1 为升空火箭头
  const fwPositions = new Float32Array(TOTAL_FW_PTS * 3);
  const fwColors = new Float32Array(TOTAL_FW_PTS * 3);
  for (let i = 0; i < TOTAL_FW_PTS; i++) fwPositions[i * 3 + 1] = -999;

  const fwGeo = tracker.geo(new THREE.BufferGeometry());
  fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPositions, 3));
  fwGeo.setAttribute('color', new THREE.BufferAttribute(fwColors, 3));
  const fwMat = tracker.mat(new THREE.PointsMaterial({
    map: sparkTex,
    size: 0.72,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const fwPoints = new THREE.Points(fwGeo, fwMat);
  fwPoints.frustumCulled = false;
  group.add(fwPoints);

  // [PointLight #7] 高空烟花动态闪光点光源（平时为 0，爆裂瞬间照亮整座星辰祭广场！）
  const fireworkFlashLight = new THREE.PointLight(0x7dd3fc, 0, 42, 1.35);
  fireworkFlashLight.position.set(0, 12, -10);
  group.add(fireworkFlashLight);

  const fwPalettes = [
    [new THREE.Color(0x38bdf8), new THREE.Color(0xfde047)], // 冰蓝 + 香槟金
    [new THREE.Color(0xa78bfa), new THREE.Color(0xf8fafc)], // 星河紫 + 银白
    [new THREE.Color(0xfb7185), new THREE.Color(0xfbbf24)], // 珊瑚玫 + 暖金
    [new THREE.Color(0x60a5fa), new THREE.Color(0x7dd3fc)], // 皇家蓝 + 冰青
    [new THREE.Color(0xf59e0b), new THREE.Color(0xfef08a)], // 流金锦簇
  ];

  const fireworks = [];
  for (let i = 0; i < MAX_FIREWORKS; i++) {
    const sparks = [];
    for (let k = 0; k < SPARKS_PER_FW; k++) {
      sparks.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, col: new THREE.Color() });
    }
    fireworks.push({
      state: 'idle', // 'idle' | 'rising' | 'burst'
      rx: 0, ry: 0, rz: -20,
      vy: 0, targetY: 14,
      age: 0, duration: 2.2,
      paletteIdx: 0,
      pattern: 'peony',
      withSfx: false,
      sparks,
    });
  }
  let fwCursor = 0;

  function launchFirework({ x = 0, z = -20, targetY = 13.5, paletteIdx = -1, pattern = 'peony', withSfx = false } = {}) {
    const fw = fireworks[fwCursor % MAX_FIREWORKS];
    fwCursor++;
    fw.state = 'rising';
    fw.rx = x;
    fw.ry = 2.8;
    fw.rz = z;
    fw.targetY = targetY;
    fw.vy = (targetY - 2.8) / 0.72;
    fw.age = 0;
    fw.duration = pattern === 'willow' ? 2.65 : 2.15;
    fw.paletteIdx = paletteIdx >= 0 ? (paletteIdx % fwPalettes.length) : (fwCursor % fwPalettes.length);
    fw.pattern = pattern;
    fw.withSfx = withSfx;
  }

  function explodeFirework(fw) {
    fw.state = 'burst';
    fw.age = 0;
    const [cA, cB] = fwPalettes[fw.paletteIdx];
    const tiltX = (Math.random() - 0.5) * 0.7;
    const tiltZ = (Math.random() - 0.5) * 0.7;

    for (let k = 0; k < SPARKS_PER_FW; k++) {
      const sp = fw.sparks[k];
      sp.x = fw.rx;
      sp.y = fw.ry;
      sp.z = fw.rz;
      if (fw.pattern === 'ring' && k < 44) {
        const a = (k / 44) * Math.PI * 2;
        const speed = 6.8 + Math.random() * 0.8;
        const lx = Math.cos(a) * speed;
        const ly = Math.sin(a) * speed * Math.cos(tiltX);
        const lz = Math.sin(a) * speed * Math.sin(tiltX);
        sp.vx = lx * Math.cos(tiltZ) - ly * Math.sin(tiltZ);
        sp.vy = lx * Math.sin(tiltZ) + ly * Math.cos(tiltZ);
        sp.vz = lz;
        sp.col.copy(cA);
      } else {
        // 黄金螺旋球面分布，绽放极为饱满均匀
        const phi = Math.acos(1 - (2 * (k + 0.5)) / SPARKS_PER_FW);
        const theta = Math.PI * (1 + Math.sqrt(5)) * k;
        const baseSpd = fw.pattern === 'willow' ? 4.4 : 6.4;
        const speed = baseSpd * (0.65 + (k % 3) * 0.22) * (0.9 + Math.random() * 0.2);
        sp.vx = Math.sin(phi) * Math.cos(theta) * speed;
        sp.vy = Math.cos(phi) * speed;
        sp.vz = Math.sin(phi) * Math.sin(theta) * speed;
        sp.col.copy(k % 3 === 0 ? cB : cA);
      }
    }

    // 联动高空动态闪光点光源照亮广场
    fireworkFlashLight.color.copy(cA);
    fireworkFlashLight.position.set(fw.rx, fw.ry - 2.5, fw.rz + 8.0);
    fireworkFlashLight.intensity = fw.withSfx ? 7.8 : 4.2;

    if (fw.withSfx) {
      playSfx('fire');
      scheduleIn(0.08, () => playSfx('chime'));
    }
  }

  /* ==========================================================================
   * 阶段 4：创意化 — 权威 4 出口 + 5 个高质感微交互 + 2 项核心创意亮点 + 艾诺/贝阿特丽丝 NPC
   * ========================================================================== */

  // 4.1 权威 4 个场景出口（严格使用 H.buildPortalsFromMeta，并全部接入玩家近距渐显）
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      market: { x: -22.2, z: 1.5, spawnX: -19.8, spawnZ: 1.3, color: 0xfbbf24 },
      capital_belltower: { x: -21.8, z: -1.3, spawnX: -19.4, spawnZ: -1.0, color: 0x818cf8 },
      academy_gate: { x: 22.2, z: 1.4, spawnX: 19.8, spawnZ: 1.2, color: 0x38bdf8 },
      auditorium: { x: 21.8, z: -1.3, spawnX: 19.4, spawnZ: -1.0, color: 0xf43f5e },
    },
    SCENE_META.walkBounds
  );

  function registerProximityFloorMarker(mk, x, z, isPortal) {
    let ringMat = mk?.ring?.material || null;
    let gemMesh = mk?.gem || null;
    if (mk && mk.group && Array.isArray(mk.group.children)) {
      for (let i = 0; i < mk.group.children.length; i++) {
        const ch = mk.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (!gemMesh && ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          gemMesh = ch;
        } else if (!ringMat && ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMat = ch.material;
        }
      }
      mk.group.visible = false;
    }
    if (gemMesh) gemMesh.visible = false;
    dynamicMarkers.push({
      mk,
      x,
      z,
      ringMat,
      gemMesh,
      outerR: isPortal ? 5.6 : 4.0,
      innerR: isPortal ? 2.4 : 1.8,
    });
  }

  portalMarkers.forEach((m) => {
    registerProximityFloorMarker(m, m.group.position.x, m.group.position.z, true);
  });
  spawns.default = [0.4, 1.35];

  // 互动动画状态变量
  let wishCount = 0;
  let demoLanternFlash = 0;
  let sweetBounce = 0;
  let sweetSignBoost = 0;
  let tarotSpinTimer = 0;
  let tarotSelectedIdx = 1;
  let fountainResonance = 0;
  let fountainWaveTimer = 0;
  let fountainAmbientSplashTimer = 0.45;
  let fountainAmbientSplashStep = 0;
  let lanternWaveTime = -10;
  let airshipLaunchTimer = 0;
  let airshipOverdrive = 0;
  let airshipWobble = 0;
  let nextAutoFwAt = 3.2;

  const wishPoems = [
    '你在金箔纸灯上轻落银毫：「愿姐姐们与家人都平安顺遂，日子像今晚一样暖融融。」天灯摇曳升入星海。',
    '暖橙灯火托起祈愿天灯缓缓旋升：「愿明天也能睡到自然醒，喝到不苦的热红茶与焦糖布丁。」',
    '微风拂过灯穗，祈愿天灯越过王都尖塔：「愿在圣阿斯拉度过的每个春夏秋冬，都有并肩同行的挚友。」',
    '笔尖墨香未散，天灯已汇入璀璨星河：「愿北境的风雪轻一点，所有珍视之人都平安归来。」',
  ];

  const tarotFortunes = [
    '【冰霜星冠 · 悠闲大吉】魔力澄澈如霜镜，今晚适合慢步夜市，连甜品摊老板都会多送一颗糖栗。',
    '【双星并耀 · 姊妹同心】远方维斯特利亚的思念与你同频，羁绊如同永不熄灭的星穹双灯。',
    '【浮空之翼 · 奇遇降临】小心东边那艘魔导飞舟——说不定下一秒就会掀起王都最响亮的烟花！',
    '【北极铃兰 · 静夜安澜】冷冽清香守护心神，即便风雪将至，你的脚步依旧从容优雅。',
    '【霜雪茶会 · 甜点满盈】近期口福爆棚！建议立刻去蜜糖屋买两串蜂蜜苹果糖带给姐姐们。',
  ];

  const candyReviews = [
    '咔嚓咬开晶莹酥脆的焦糖衣，清甜多汁的苹果蜜香在舌尖化开——「嗯！果然星辰祭和苹果糖是绝配！」',
    '暖烘烘的炭烤栗子香气缠着蜂蜜甜味：「真想多买两串，一串留给爱丽丝，一串带给贝阿特丽丝姐姐。」',
    '糖衣在花灯下泛着琥珀微光，希尔维亚满足地眯起冰蓝眼眸：「为了这口甜味，多逛两圈广场也值得。」',
  ];
  let candyIdx = 0;
  let tarotIdx = 0;

  // 为 5 个微交互布置专属主题色地面光符（远离隐藏、玩家走近柔和浮现，零闲置悬浮菱晶）
  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.82, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    registerProximityFloorMarker(mk, x, z, false);
  }

  addInteractMarker(-5.45, -1.55, 0xfbbf24);
  addInteractMarker(14.65, -1.85, 0x38bdf8);
  addInteractMarker(-12.85, -2.05, 0xa78bfa);
  addInteractMarker(-17.45, -1.85, 0xfb7185);
  addInteractMarker(0.4, -1.2, 0x60a5fa);

  const interactables = [
    // 【创意亮点①】星辰祭祈愿天灯放飞
    {
      id: 'release_wish_lantern',
      label: '点燃并放飞祈愿天灯',
      prompt: '按 [E] 提笔许愿 · 放飞星辰祭祈愿天灯',
      x: -5.45,
      z: -1.55,
      radius: 2.20,
      onInteract() {
        launchWishLantern(-5.45, -2.95);
        demoLanternFlash = 1.0;
        playSfx('fire');
        scheduleIn(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 5.8, x: -5.45, y: 3.5, z: -2.95 });
        const line = wishPoems[wishCount % wishPoems.length];
        wishCount++;
        notify(`✦ 第 ${wishCount} 盏祈愿天灯升空：${line}`, 4600);
      },
    },
    // 【创意亮点②】星辰祭烟花与魔导飞舟试启动
    {
      id: 'airship_firework_launch',
      label: '试启动浮空魔导飞舟与节庆烟花',
      prompt: '按 [E] 激活魔导飞舟蓝晶魔核 · 齐放星辰祭烟花',
      x: 14.65,
      z: -1.85,
      radius: 2.35,
      onInteract() {
        const alreadyRunning = airshipLaunchTimer > 2.0;
        airshipLaunchTimer = 9.2;
        if (alreadyRunning) {
          airshipOverdrive++;
          airshipWobble = 1.0;
        } else {
          airshipOverdrive = 0;
        }
        playSfx('magic');
        scheduleIn(0.18, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x38bdf8, intensity: 5.6, x: AIRSHIP_BASE_X, y: 4.5, z: -5.85 });

        // 梯次连发 5 朵漫天 3D 蓝金/星紫/玫瑰金节庆大烟花！
        const salvo = [
          { delay: 0.05, x: 13.2, z: -17.5, targetY: 14.2, paletteIdx: 0, pattern: 'peony' },
          { delay: 0.58, x: 2.2, z: -19.5, targetY: 15.6, paletteIdx: 1, pattern: 'ring' },
          { delay: 1.15, x: -9.8, z: -18.5, targetY: 14.8, paletteIdx: 2, pattern: 'willow' },
          { delay: 1.78, x: 8.6, z: -21.0, targetY: 16.4, paletteIdx: 3, pattern: 'peony' },
          { delay: 2.42, x: -1.6, z: -20.5, targetY: 16.8, paletteIdx: 4, pattern: 'ring' },
        ];
        salvo.forEach((s) => {
          scheduleIn(s.delay, () => {
            launchFirework({
              x: s.x, z: s.z, targetY: s.targetY,
              paletteIdx: s.paletteIdx, pattern: s.pattern, withSfx: true,
            });
            triggerAtmospherePulse({ color: s.paletteIdx % 2 === 0 ? 0xfbbf24 : 0x7dd3fc, intensity: 5.8, x: s.x * 0.4, y: 8.5, z: -6 });
          });
        });

        if (airshipOverdrive >= 1) {
          notify('✦ 魔核出力飙升！浮空飞舟俏皮地斜翼一晃——台下艾诺扶额大喊：「喂喂！说好只是试启动，别真的把这玩意开去撞礼堂屋顶啊！」五朵大烟花轰然映彻夜空！', 5200);
        } else {
          notify('✦ 黄铜螺旋桨轰鸣旋起残影，船腹冰蓝晶核迸发耀眼光柱！华丽飞舟稳稳腾空悬停，五朵星辰祭蓝金礼花紧随其后齐放天穹！', 4800);
        }
      },
    },
    // 微交互 3：占星帐篷抽取星辰命运牌
    {
      id: 'draw_star_tarot',
      label: '触碰水晶球抽取星辰命运牌',
      prompt: '按 [E] 轻触占星水晶球 · 抽取星辰命运牌',
      x: -12.85,
      z: -2.05,
      radius: 2.15,
      onInteract() {
        tarotSpinTimer = 3.4;
        tarotSelectedIdx = tarotIdx % 3;
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0xa78bfa, intensity: 5.8, x: -12.85, y: 2.6, z: -4.85 });
        const fortune = tarotFortunes[tarotIdx % tarotFortunes.length];
        tarotIdx++;
        notify(`✦ 鎏金星牌腾空旋舞，水晶球映出今日星谕：${fortune}`, 4800);
      },
    },
    // 微交互 4：品尝星辰祭限定蜂蜜苹果糖
    {
      id: 'taste_apple_candy',
      label: '品尝星辰祭限定蜂蜜苹果糖',
      prompt: '按 [E] 买一串晶莹的星辰祭蜂蜜苹果糖',
      x: -17.45,
      z: -1.85,
      radius: 2.15,
      onInteract() {
        sweetBounce = 1.0;
        sweetSignBoost = 1.0;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0xfb7185, intensity: 5.0, x: -17.45, y: 2.5, z: -3.20 });
        // 迸发 18 颗甜蜜粉金星芒粒子
        for (let i = 0; i < sweetSparks.length; i++) {
          const sk = sweetSparks[i];
          const a = (i / sweetSparks.length) * Math.PI * 2 + Math.random() * 0.4;
          sk.sp.position.set(-17.45 + (Math.random() - 0.5) * 1.4, 1.45, -3.20);
          sk.vx = Math.cos(a) * (0.6 + Math.random() * 1.0);
          sk.vy = 1.4 + Math.random() * 1.6;
          sk.vz = Math.sin(a) * 0.65 + 0.35;
          sk.life = 0;
          sk.maxLife = 1.05 + Math.random() * 0.55;
          sk.sp.visible = true;
          sk.sp.scale.setScalar(0.32 + Math.random() * 0.24);
        }
        const msg = candyReviews[candyIdx % candyReviews.length];
        candyIdx++;
        notify(`✦ 星夜蜜糖屋：${msg}`, 4400);
      },
    },
    // 微交互 5：旋转魔导日晷喷泉·星河谐振
    {
      id: 'resonate_sundial_fountain',
      label: '拨动魔导日晷星环 · 星河谐振',
      prompt: '按 [E] 拨动巨型魔导日晷 · 触发全广场花灯星河谐振',
      x: 0.4,
      z: -1.2,
      radius: 2.3,
      onInteract() {
        fountainResonance = 1.0;
        fountainWaveTimer = 0.62;
        lanternWaveTime = sceneElapsed;
        if (typeof fountainWater.triggerWave === 'function') {
          fountainWater.triggerWave(FOUNTAIN_X, FOUNTAIN_Z, { strength: 1.85 });
        }
        if (typeof bowlUpperWater.triggerWave === 'function') {
          bowlUpperWater.triggerWave(FOUNTAIN_X, FOUNTAIN_Z, { strength: 1.55 });
        }
        playSfx('organ');
        scheduleIn(0.14, () => playSfx('water'));
        triggerAtmospherePulse({ color: 0x60a5fa, intensity: 6.6, x: 0.4, y: 4.3, z: -3.8 });
        notify('✦ 镀金天球仪三环齐鸣加速，星河池水骤然泛起璀璨蓝金涟漪，头顶百余盏星辰祭花灯随之掀起流光浪潮！', 4600);
      },
    },
  ];

  // 4.2 场景 NPC 彩蛋（艾诺守望浮空飞舟 + 贝阿特丽丝微笑同游夜市）
  const npcs = [
    {
      spriteId: 'aino',
      name: '艾诺',
      x: 7.4,
      z: 0.6,
      height: 2.38,
      facing: 1,
      greeting: '喂，别把那艘飞舟的出力拧过头啊……算了，今晚是星辰祭，烟花放得越响越像样。',
    },
    {
      spriteId: 'beatrice',
      name: '贝阿特丽丝',
      x: -12.6,
      z: 0.95,
      height: 2.4,
      facing: 1,
      greeting: '希尔维亚，蜜糖屋的苹果糖闻起来好香呢。等会儿我们一起去那边放一盏祈愿天灯吧？',
    },
  ];

  // 4.3 希尔维亚（主角实时跟随 + 默认出生位）与全部 NPC 双靴正下方高浓度柔和径向椭圆接触 AO 阴影（核心透明度 0.62~0.64，柔边无硬圆圈，稳压皇家蓝星盘与反光石板！）
  function getFloorSurfaceY(wx, wz) {
    if (wx >= 11.65 && wx <= 23.95 && wz >= -2.50 && wz <= -0.10) return 0.022; // 东侧礼宾红毯
    if (Math.hypot(wx - 0.4, wz + 1.6) <= 5.65) return 0.018; // 中央皇家蓝十二星座星盘
    return 0.0; // 平整石板地面
  }
  const charBootShadowGeo = tracker.geo(new THREE.PlaneGeometry(1.42, 0.66));
  charBootShadowGeo.rotateX(-Math.PI * 0.5);
  function createCharacterBootShadow(characterId, x, z, coreOpacity = 0.64) {
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x050914,
      alphaMap: softContactAoTex,
      transparent: true,
      opacity: coreOpacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    const mesh = new THREE.Mesh(charBootShadowGeo, mat);
    mesh.name = `char_contact_shadow_${characterId}`;
    mesh.userData.isCharacterContactShadow = true;
    mesh.userData.characterId = characterId;
    mesh.position.set(x, getFloorSurfaceY(x, z) + 0.010, z);
    mesh.renderOrder = 3;
    group.add(mesh);
    return mesh;
  }
  const playerBootShadow = createCharacterBootShadow('player', spawns.default[0], spawns.default[1], 0.64);
  npcs.forEach((npc) => {
    createCharacterBootShadow(npc.spriteId || npc.name, npc.x, npc.z, 0.63);
  });

  /* ==========================================================================
   * 实时逐帧驱动 update(dt, elapsed, env)
   * ========================================================================== */
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const waveAccent = new THREE.Color(0x93c5fd);
  const fountainRippleIdleCol = new THREE.Color(0xbce8ff);
  const fountainRippleGoldCol = new THREE.Color(0xfde088);
  const tmpRippleCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    sceneElapsed = elapsed;
    const weatherStr = String(safeEnv.weather || 'clear').toLowerCase();
    const rawRain = safeEnv.rainIntensity || 0;
    const rain = weatherStr === 'clear' ? 0 : rawRain;
    const wind = safeEnv.windStrength || 0.22;
    const night = safeEnv.nightFactor || 0;
    const dusk = safeEnv.duskFactor || 0;
    const flash = safeEnv.lightningFlash || 0;
    const festGlow = 0.42 + dusk * 0.52 + night * 0.85;
    const hasPlayer = Number.isFinite(safeEnv.playerX) && Number.isFinite(safeEnv.playerZ);
    const playerX = hasPlayer ? safeEnv.playerX : spawns.default[0];
    const playerZ = hasPlayer ? safeEnv.playerZ : spawns.default[1];

    // 同步希尔维亚双靴接触 AO 阴影贴紧脚底地表（y = surfaceY + 0.010 防 Z-fighting）
    playerBootShadow.position.set(playerX, getFloorSurfaceY(playerX, playerZ) + 0.010, playerZ);

    // 同步雨天专属地面湿润反光覆层（晴夜强制关闭）
    if (rainOnlyWetOverlay && typeof rainOnlyWetOverlay.gatedUpdate === 'function') {
      rainOnlyWetOverlay.gatedUpdate(elapsed, safeEnv);
    }

    // 0. 推进纯帧内延时事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      if (elapsed >= scheduledEvents[i].at) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        fn();
      }
    }

    // 1. PBR 雨天石板与建筑湿度镜面反光响应（晴夜保持干爽石板，窗格与星盘严格压制防过曝）
    for (let i = 0; i < wetSurfaces.length; i++) {
      const ws = wetSurfaces[i];
      ws.mat.roughness = ws.dryRough + (ws.wetRough - ws.dryRough) * rain;
      ws.mat.metalness = ws.dryMetal + (ws.wetMetal - ws.dryMetal) * rain;
    }
    zodiacMat.emissiveIntensity = Math.min(0.75, 0.08 + festGlow * 0.20 + fountainResonance * 0.30);
    warmWinMat.emissiveIntensity = Math.min(1.05, 0.36 + festGlow * 0.38 + flash * 0.25);
    coolWinMat.emissiveIntensity = Math.min(1.00, 0.32 + festGlow * 0.35 + flash * 0.28);

    // 2. 更新 9 处地面交互/传送光符（玩家近距渐显，远离自动隐匿）、铁艺路灯与风曳树木
    for (let i = 0; i < dynamicMarkers.length; i++) {
      const entry = dynamicMarkers[i];
      let prox = 0;
      if (hasPlayer) {
        const dist = Math.hypot(playerX - entry.x, playerZ - entry.z);
        const t = THREE.MathUtils.clamp((entry.outerR - dist) / (entry.outerR - entry.innerR), 0, 1);
        prox = t * t * (3 - 2 * t);
      }
      if (prox <= 0.005) {
        if (entry.mk && entry.mk.group) entry.mk.group.visible = false;
      } else {
        if (entry.mk && entry.mk.group) entry.mk.group.visible = true;
        entry.mk.update(elapsed);
        if (entry.gemMesh) entry.gemMesh.visible = false;
        if (entry.ringMat && entry.ringMat.uniforms && entry.ringMat.uniforms.uOpacity) {
          entry.ringMat.uniforms.uOpacity.value *= prox;
        }
      }
    }
    for (let i = 0; i < lamps.length; i++) {
      const lp = lamps[i];
      lp.update(elapsed, safeEnv);
      if (lp._clampGlassMats) {
        for (let m = 0; m < lp._clampGlassMats.length; m++) {
          lp._clampGlassMats[m].emissiveIntensity = Math.min(0.72, lp._clampGlassMats[m].emissiveIntensity * 0.40);
        }
      }
      if (lp._clampHaloSprites) {
        for (let s = 0; s < lp._clampHaloSprites.length; s++) {
          lp._clampHaloSprites[s].material.opacity = Math.min(0.28, lp._clampHaloSprites[s].material.opacity * 0.44);
        }
      }
    }
    for (let i = 0; i < trees.length; i++) trees[i].update(elapsed, safeEnv);

    // 3. 更新头顶分翼 84 盏竹骨丝绸花灯串（风力摇曳 + 波浪呼吸 + 日晷谐振流光浪潮，灯体自发光严格 <= 0.85）
    const waveAge = elapsed - lanternWaveTime;
    const waveActive = waveAge >= 0 && waveAge < 4.5;
    const waveRadius = waveAge * 12.5;
    const swayAmp = 0.055 + wind * 0.20;
    lanternBodyMat.emissiveIntensity = Math.min(0.85, 0.46 + festGlow * 0.20 + fountainResonance * 0.16);

    for (let i = 0; i < lanternCount; i++) {
      const l = stringLanterns[i];
      const swing = Math.sin(elapsed * (1.8 + wind * 2.4) + l.phase) * swayAmp;
      const sSin = Math.sin(swing);
      const sCos = Math.cos(swing);

      // 0.08m 实心垂线（顶端精确锁死于所属缆绳抛物线求值点，底端紧衔灯笼顶帽）
      const cordMidDist = l.cordLen * 0.5;
      dummy.position.set(l.ax + sSin * cordMidDist, l.ay - sCos * cordMidDist, l.az);
      dummy.rotation.set(0, 0, swing);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lanternCordInst.setMatrixAt(i, dummy.matrix);

      const lx = l.ax + sSin * l.drop;
      const ly = l.ay - sCos * l.drop;
      const lz = l.az;

      dummy.position.set(lx, ly, lz);
      dummy.rotation.set(0, elapsed * 0.12 + l.phase, swing);
      dummy.scale.setScalar(l.scale);
      dummy.updateMatrix();
      lanternBodyInst.setMatrixAt(i, dummy.matrix);

      // 呼吸明灭 + 日晷谐振金蓝流光浪潮（颜色倍率封顶防过曝）
      let bright = (0.58 + festGlow * 0.26) * (0.90 + 0.10 * Math.sin(elapsed * 2.4 + l.phase));
      tmpColor.copy(l.baseCol);
      if (waveActive) {
        const distFromCenter = Math.abs(l.ax - 0.4);
        const crest = Math.exp(-Math.pow((distFromCenter - waveRadius) * 0.34, 2));
        if (crest > 0.02) {
          tmpColor.lerp(waveAccent, crest * 0.50);
          bright += crest * 0.28;
        }
      }
      tmpColor.multiplyScalar(Math.min(1.05, bright));
      lanternBodyInst.setColorAt(i, tmpColor);

      // 上下车制黄铜灯领 + 垂穗（与 0.08m 垂线同轴刚性摆动，零错位分离）
      const topCapDist = l.drop - 0.175 * l.scale;
      dummy.rotation.set(0, 0, swing);
      dummy.position.set(l.ax + sSin * topCapDist, l.ay - sCos * topCapDist, lz);
      dummy.scale.setScalar(l.scale);
      dummy.updateMatrix();
      lanternCapInst.setMatrixAt(i * 2, dummy.matrix);

      const botCapDist = l.drop + 0.175 * l.scale;
      dummy.rotation.set(Math.PI, 0, -swing);
      dummy.position.set(l.ax + sSin * botCapDist, l.ay - sCos * botCapDist, lz);
      dummy.updateMatrix();
      lanternCapInst.setMatrixAt(i * 2 + 1, dummy.matrix);

      const tasselDist = l.drop + 0.255 * l.scale;
      dummy.rotation.set(0, 0, swing * 1.12);
      dummy.position.set(l.ax + sSin * tasselDist, l.ay - sCos * tasselDist, lz);
      dummy.updateMatrix();
      lanternTasselInst.setMatrixAt(i, dummy.matrix);
    }
    lanternCordInst.instanceMatrix.needsUpdate = true;
    lanternBodyInst.instanceMatrix.needsUpdate = true;
    if (lanternBodyInst.instanceColor) lanternBodyInst.instanceColor.needsUpdate = true;
    lanternCapInst.instanceMatrix.needsUpdate = true;
    lanternTasselInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < festivalMedievalStalls.length; i++) {
      if (typeof festivalMedievalStalls[i]?.update === 'function') {
        festivalMedievalStalls[i].update(elapsed, safeEnv);
      }
    }

    for (let i = 0; i < canopyGlowMats.length; i++) {
      canopyGlowMats[i].opacity = Math.min(0.55, (0.06 + festGlow * 0.08 + fountainResonance * 0.06) * (0.9 + 0.1 * Math.sin(elapsed * 1.9 + i)));
    }

    // 4. 更新西侧小吃摊（烤栗热气、苹果糖弹跳、粉金甜蜜粒子、受光油纸灯笼呼吸、门坊织锦旗与锻铁悬吊店招）
    if (sweetBounce > 0.001) sweetBounce = Math.max(0, sweetBounce - dt * 1.4);
    if (sweetSignBoost > 0.001) sweetSignBoost = Math.max(0, sweetSignBoost - dt * 0.9);
    stallLanternMat.emissiveIntensity = Math.min(0.85, 0.50 + festGlow * 0.18 + sweetSignBoost * 0.10 + Math.sin(elapsed * 3.4) * 0.04);
    const archBannerStr = 0.45 + wind * 1.35;
    for (let i = 0; i < archHeraldicBanners.length; i++) {
      const ab = archHeraldicBanners[i];
      ab.banner.sway(elapsed + ab.phase, archBannerStr);
    }
    sweetLight.intensity = Math.min(4.2, (1.5 + festGlow * 1.65 + sweetSignBoost * 0.85) * (0.94 + 0.06 * Math.sin(elapsed * 7.8)));

    for (let i = 0; i < candyApples.length; i++) {
      const ca = candyApples[i];
      const hop = sweetBounce > 0 ? Math.abs(Math.sin(elapsed * 16 + ca.phase)) * 0.11 * sweetBounce : 0;
      ca.grp.position.y = ca.baseY + hop;
    }
    for (let i = 0; i < steamSprites.length; i++) {
      const st = steamSprites[i];
      const cyc = (elapsed * 0.68 + st.phase) % 1.0;
      st.sp.position.y = 1.72 + cyc * 1.25;
      st.sp.position.x = 1.15 + Math.sin(elapsed * 2.1 + st.phase) * 0.14 + wind * cyc * 0.35;
      const sc = 0.45 + cyc * 0.72 + sweetBounce * 0.25;
      st.sp.scale.set(sc, sc, 1);
      st.mat.opacity = Math.min(0.55, Math.sin(cyc * Math.PI) * (0.26 + sweetBounce * 0.18));
    }
    for (let i = 0; i < sweetSparks.length; i++) {
      const sk = sweetSparks[i];
      if (!sk.sp.visible) continue;
      sk.life += dt;
      if (sk.life >= sk.maxLife) {
        sk.sp.visible = false;
        continue;
      }
      sk.vy -= dt * 1.6;
      sk.sp.position.x += sk.vx * dt;
      sk.sp.position.y += sk.vy * dt;
      sk.sp.position.z += sk.vz * dt;
      sk.sp.material.opacity = (1 - sk.life / sk.maxLife) * 0.92;
    }

    // 5. 更新紫蓝星空占星帐篷（水晶球星辉 + 三张悬浮塔罗牌旋舞升腾，压制防过曝）
    if (tarotSpinTimer > 0) tarotSpinTimer = Math.max(0, tarotSpinTimer - dt);
    const spinRatio = Math.min(1, tarotSpinTimer / 1.4);
    crystalBallMat.emissiveIntensity = Math.min(1.20, 0.48 + festGlow * 0.26 + spinRatio * 0.42);
    crystalHaloMat.opacity = Math.min(0.55, 0.24 + festGlow * 0.14 + spinRatio * 0.16);
    const hScale = 1.55 + Math.sin(elapsed * 2.8) * 0.12 + spinRatio * 0.75;
    crystalHalo.scale.set(hScale, hScale, 1);
    astroLight.intensity = Math.min(4.0, 1.35 + festGlow * 1.45 + spinRatio * 0.95);
    miniAstrolabe.rotation.y = elapsed * 0.85;

    // 占星光环扩散
    if (tarotSpinTimer > 0.05) {
      const prog = 1 - (tarotSpinTimer / 3.4);
      const rs = 0.8 + prog * 2.8;
      tarotRing.scale.set(rs, rs, 1);
      tarotRingMat.opacity = Math.min(0.55, Math.sin(prog * Math.PI) * 0.52);
    } else {
      tarotRingMat.opacity = 0;
    }

    for (let i = 0; i < tarotCards.length; i++) {
      const tc = tarotCards[i];
      const baseAngle = (i - 1) * 0.62;
      const orbitA = baseAngle + (spinRatio > 0.02 ? elapsed * (3.2 + spinRatio * 6.5) + i * 2.094 : Math.sin(elapsed * 0.9 + i) * 0.14);
      const orbitR = 0.46 + spinRatio * 0.24;
      const isChosen = spinRatio > 0.05 && i === tarotSelectedIdx;
      const cx = isChosen && tarotSpinTimer < 2.1 ? 0 : Math.sin(orbitA) * orbitR;
      const cz = isChosen && tarotSpinTimer < 2.1 ? 0.34 : Math.cos(orbitA) * orbitR * 0.55 + 0.16;
      const cy = 1.12 + Math.sin(elapsed * 2.6 + i * 1.7) * 0.06 + spinRatio * (isChosen ? 0.82 : 0.42);
      tc.mesh.position.set(cx, cy, cz);
      tc.mesh.rotation.y = spinRatio > 0.02 ? elapsed * 5.2 + i : Math.sin(elapsed * 1.3 + i) * 0.28;
      tc.mesh.rotation.z = Math.sin(elapsed * 2.0 + i) * 0.08;
      tc.mat.emissiveIntensity = Math.min(0.95, 0.20 + festGlow * 0.16 + (isChosen ? spinRatio * 0.48 : spinRatio * 0.22));
    }

    // 6. 更新祈愿天灯桌示范灯 & 玩家亲手放飞的 12 盏祈愿天灯池（灯体自发光严格 <= 0.85，光晕 <= 0.55）
    if (demoLanternFlash > 0) demoLanternFlash = Math.max(0, demoLanternFlash - dt * 1.1);
    demoLantern.position.y = 1.32 + Math.sin(elapsed * 2.3) * 0.055 + demoLanternFlash * 0.14;
    demoLantern.rotation.y = elapsed * 0.55;
    demoPaperMat.emissiveIntensity = Math.min(0.85, 0.48 + festGlow * 0.18 + demoLanternFlash * 0.18);
    demoGlowMat.opacity = Math.min(0.55, 0.22 + festGlow * 0.14 + demoLanternFlash * 0.16);
    deskLight.intensity = Math.min(4.0, 1.45 + festGlow * 1.45 + demoLanternFlash * 0.85);

    for (let i = 0; i < wishLanternPool.length; i++) {
      const wl = wishLanternPool[i];
      if (!wl.active) continue;
      wl.age += dt;
      if (wl.age >= wl.maxAge) {
        wl.active = false;
        wl.group.visible = false;
        continue;
      }
      const t = wl.age;
      const grow = Math.min(1, t * 2.4);
      const fade = t > wl.maxAge - 3.5 ? Math.max(0, (wl.maxAge - t) / 3.5) : 1.0;
      const windDrift = (wind - 0.15) * t * 0.55;
      const wx = wl.baseX + Math.sin(t * 0.72 + wl.phase) * wl.spiralR + windDrift;
      const wy = 1.38 + t * wl.vy + Math.sin(t * 1.9 + wl.phase) * 0.09;
      const wz = wl.baseZ - t * 0.52 + Math.cos(t * 0.65 + wl.phase) * (wl.spiralR * 0.45);
      wl.group.position.set(wx, wy, wz);
      wl.group.rotation.y = t * 0.42;
      wl.group.rotation.z = Math.sin(t * 1.6 + wl.phase) * (0.07 + wind * 0.08);
      wl.group.scale.setScalar(0.35 + grow * 0.75);
      wl.shellMat.opacity = fade * 0.96;
      wl.haloMat.opacity = Math.min(0.55, fade * (0.38 + 0.12 * Math.sin(t * 6.0 + wl.phase)));
      for (let k = 0; k < wl.trail.length; k++) {
        const tr = wl.trail[k];
        const cy = ((t * 1.5 + tr.off) % 1.0);
        tr.sp.position.set(
          Math.sin(t * 4.5 + tr.off * 3) * 0.12,
          -0.28 - cy * 0.85,
          Math.cos(t * 4.0 + tr.off * 2) * 0.12
        );
        tr.mat.opacity = Math.min(0.55, (1 - cy) * fade * 0.52);
      }
    }

    // 7. 更新中央魔导日晷喷泉（三层天球仪旋转 + 3A 物理星河水面/金蓝谐振波/雨滴联动 + 16 股喷泉水柱；晶核 <= 1.25、光晕 <= 0.55、主光 <= 4.5）
    const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0;
    if (fountainResonance > 0) fountainResonance = Math.max(0, fountainResonance - safeDt * 0.34);
    const spinMul = 1.0 + fountainResonance * 6.5;
    armRingOuter.rotation.y += safeDt * 0.36 * spinMul;
    armRingMid.rotation.z -= safeDt * 0.54 * spinMul;
    armRingInner.rotation.x += safeDt * 0.76 * spinMul;
    sundialCore.rotation.y = elapsed * (1.2 + fountainResonance * 4.5);
    sundialCore.position.y = Math.sin(elapsed * 2.4) * 0.09;
    sundialCoreMat.emissiveIntensity = Math.min(1.25, 0.55 + festGlow * 0.30 + fountainResonance * 0.35);
    sundialHaloMat.opacity = Math.min(0.55, 0.24 + festGlow * 0.14 + fountainResonance * 0.16);
    const shs = 3.0 + fountainResonance * 1.8 + Math.sin(elapsed * 3.1) * 0.22;
    sundialHalo.scale.set(shs, shs, 1);
    fountainLight.intensity = Math.min(4.5, 1.80 + festGlow * 1.25 + fountainResonance * 1.15);

    // 同步新版 3A 水面引擎（昼夜/雨滴微涟漪/风力/星灯倒影全链路联动）
    fountainWater.update(elapsed, safeEnv);
    bowlUpperWater.update(elapsed, safeEnv);

    // 金蓝谐振波色相平滑映射 + 中心天球仪晶核水中倒影随谐振律动（内置软钳位防过曝）
    if (fountainResonance > 0.001) {
      const goldMix = Math.min(1.0, fountainResonance * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(elapsed * 6.4))));
      tmpRippleCol.copy(fountainRippleIdleCol).lerp(fountainRippleGoldCol, goldMix);
    } else {
      tmpRippleCol.copy(fountainRippleIdleCol);
    }
    if (fountainWater.uniforms && fountainWater.uniforms.uRippleColor) {
      fountainWater.uniforms.uRippleColor.value.copy(tmpRippleCol);
    }
    if (bowlUpperWater.uniforms && bowlUpperWater.uniforms.uRippleColor) {
      bowlUpperWater.uniforms.uRippleColor.value.copy(tmpRippleCol);
    }
    const coreReflInt = Math.min(1.42, 0.74 + festGlow * 0.24 + fountainResonance * 0.42);
    if (fountainWater.uniforms && fountainWater.uniforms.uLanternPos && fountainWater.uniforms.uLanternPos.value[0]) {
      fountainWater.uniforms.uLanternPos.value[0].w = coreReflInt;
    }
    if (bowlUpperWater.uniforms && bowlUpperWater.uniforms.uLanternPos && bowlUpperWater.uniforms.uLanternPos.value[0]) {
      bowlUpperWater.uniforms.uLanternPos.value[0].w = coreReflInt * 0.85;
    }

    // 原 uResonance 金蓝谐振波无缝映射到 triggerWave(...) 节律谐振涟漪；日常保持水柱落点微浪
    if (fountainResonance > 0.08) {
      fountainWaveTimer -= safeDt;
      if (fountainWaveTimer <= 0) {
        fountainWaveTimer = 0.62;
        const waveStrength = Math.min(1.9, 0.68 + fountainResonance * 1.12);
        fountainWater.triggerWave(FOUNTAIN_X, FOUNTAIN_Z, { strength: waveStrength });
        bowlUpperWater.triggerWave(FOUNTAIN_X, FOUNTAIN_Z, { strength: Math.min(1.55, waveStrength * 0.85) });
      }
    } else {
      fountainAmbientSplashTimer -= safeDt;
      if (fountainAmbientSplashTimer <= 0) {
        fountainAmbientSplashTimer = 0.85;
        const splashAng = ((fountainAmbientSplashStep * 3) % 8) * (Math.PI * 0.25);
        fountainWater.triggerWave(
          FOUNTAIN_X + Math.cos(splashAng) * 2.46,
          FOUNTAIN_Z + Math.sin(splashAng) * 2.46,
          { strength: 0.36 }
        );
        if (fountainAmbientSplashStep % 2 === 0) {
          bowlUpperWater.triggerWave(FOUNTAIN_X, FOUNTAIN_Z, { strength: 0.24 });
        }
        fountainAmbientSplashStep++;
      }
    }

    // 更新变径流线水柱、落水点同心涟漪与柔和白色飞沫喷雾
    waterArcShaderMat.uniforms.uTime.value = elapsed;
    waterArcShaderMat.uniforms.uResonance.value = fountainResonance;
    impactRippleMat.uniforms.uTime.value = elapsed;
    impactRippleMat.uniforms.uResonance.value = fountainResonance;
    for (let i = 0; i < fountainSplashSprites.length; i++) {
      const fs = fountainSplashSprites[i];
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * (4.6 + fs.layer * 1.9) + fs.phase);
      const lift = (0.07 + fs.layer * 0.08) + pulse * (0.07 + fountainResonance * 0.08);
      fs.sp.position.set(
        fs.x + Math.sin(elapsed * 2.8 + fs.phase) * 0.035,
        FOUNTAIN_MAIN_WATER_Y + lift,
        fs.z + Math.cos(elapsed * 2.4 + fs.phase) * 0.035
      );
      const sc = fs.baseSc * (0.86 + pulse * 0.30 + fountainResonance * 0.16);
      fs.sp.scale.set(sc, sc * (0.78 + pulse * 0.24), 1);
      fs.mat.opacity = Math.min(0.50, (fs.layer === 0 ? 0.32 : 0.22) + pulse * 0.14 + fountainResonance * 0.08);
    }

    // 144 颗水柱流珠与落水跃起水花飞沫（80 颗沿 16 道抛物线 + 64 颗落水点跃沫）
    const jArr = jetGeo.attributes.position.array;
    const jetBoost = 1.0 + fountainResonance * 0.55;
    for (let j = 0; j < 16; j++) {
      const isUpper = j < 8;
      const ang = ((j % 8) / 8) * Math.PI * 2 + (isUpper ? 0 : Math.PI / 8);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      for (let p = 0; p < 5; p++) {
        const idx = (j * 5 + p) * 3;
        const t = ((elapsed * (0.95 + fountainResonance * 0.45) + p * 0.20 + (j % 3) * 0.11) % 1.0);
        const rad = isUpper ? (1.16 + t * 1.30) : (2.94 - t * 1.32);
        const y = isUpper
          ? (2.86 * (1 - t * t) + 1.04 * (t * t) + Math.sin(t * Math.PI) * 0.38 * jetBoost)
          : (1.12 + Math.sin(t * Math.PI) * 0.94 * jetBoost);
        jArr[idx] = ca * rad;
        jArr[idx + 1] = y;
        jArr[idx + 2] = sa * rad;
      }
      // 落水点 4 颗细碎飞沫跃珠
      const landR = isUpper ? 2.46 : 1.62;
      const lx = ca * landR;
      const lz = sa * landR;
      for (let s = 0; s < 4; s++) {
        const idx = (80 + j * 4 + s) * 3;
        const cyc = ((elapsed * 1.85 + j * 0.23 + s * 0.25) % 1.0);
        const sprayAng = ang + (s - 1.5) * 1.48 + j * 0.7;
        const sprayR = (0.04 + cyc * 0.24) * (isUpper ? 1.0 : 0.85);
        jArr[idx] = lx + Math.cos(sprayAng) * sprayR;
        jArr[idx + 1] = FOUNTAIN_MAIN_WATER_Y + 0.03 + Math.sin(cyc * Math.PI) * (0.28 + fountainResonance * 0.14);
        jArr[idx + 2] = lz + Math.sin(sprayAng) * sprayR;
      }
    }
    jetGeo.attributes.position.needsUpdate = true;

    // 8. 更新东侧浮空魔导飞舟（悬停呼吸 + 试启动跃升/螺旋桨飙速/彩蛋摇摆/控曝发光与点光源）
    if (airshipLaunchTimer > 0) airshipLaunchTimer = Math.max(0, airshipLaunchTimer - dt);
    if (airshipWobble > 0) airshipWobble = Math.max(0, airshipWobble - dt * 0.75);

    // 平滑起降包络：起飞 1.2s、悬停展示 ~5.8s、缓降 2.2s
    let launchEnv = 0;
    if (airshipLaunchTimer > 0) {
      if (airshipLaunchTimer > 8.0) launchEnv = 1 - (airshipLaunchTimer - 8.0) / 1.2;
      else if (airshipLaunchTimer < 2.2) launchEnv = airshipLaunchTimer / 2.2;
      else launchEnv = 1.0;
    }
    const smoothLaunch = launchEnv * launchEnv * (3 - 2 * launchEnv);

    const idleBob = Math.sin(elapsed * 1.55) * 0.14;
    airshipGroup.position.y = AIRSHIP_BASE_Y + idleBob + smoothLaunch * 2.15;
    airshipGroup.position.x = AIRSHIP_BASE_X + Math.sin(elapsed * 0.9) * (0.06 + smoothLaunch * 0.36);
    const wobbleRoll = airshipWobble > 0 ? Math.sin(elapsed * 11.5) * 0.14 * airshipWobble : 0;
    airshipGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.024 - smoothLaunch * 0.072 + wobbleRoll * 0.5;
    airshipGroup.rotation.x = Math.cos(elapsed * 1.3) * 0.02 + smoothLaunch * 0.042 + wobbleRoll;

    // 3 组黄铜螺旋桨转速响应
    const propOmega = 2.8 + smoothLaunch * 32.0 + airshipWobble * 12.0;
    for (let i = 0; i < propellers.length; i++) {
      propellers[i].rotation.x += dt * propOmega * (i === 1 ? -1 : 1);
    }

    // 魔导星翼帆舒展与船腹晶核/双光环/能量光锥（严格控曝 <= 0.82，绝不把下方发射台烧白！）
    for (let i = 0; i < wingSails.length; i++) {
      const ws = wingSails[i];
      ws.grp.rotation.x = ws.side * (Math.sin(elapsed * 2.4) * 0.04 + smoothLaunch * 0.28);
    }
    wingSailMat.emissiveIntensity = Math.min(0.72, 0.28 + festGlow * 0.18 + smoothLaunch * 0.24);
    airshipCore.rotation.y += dt * (1.2 + smoothLaunch * 6.2);
    coreRingA.rotation.z += dt * (1.5 + smoothLaunch * 7.5);
    coreRingB.rotation.z -= dt * (1.1 + smoothLaunch * 6.0);
    airshipCoreMat.emissiveIntensity = Math.min(0.82, 0.45 + festGlow * 0.18 + smoothLaunch * 0.18);
    coreHaloMat.opacity = Math.min(0.42, 0.18 + festGlow * 0.10 + smoothLaunch * 0.12);
    const chs = 2.8 + smoothLaunch * 1.8 + Math.sin(elapsed * 5.0) * 0.18;
    coreHalo.scale.set(chs, chs, 1);
    levitationCone.setState(
      smoothLaunch > 0.4 ? 0x7dd3fc : 0x38bdf8,
      Math.min(0.24, 0.12 + festGlow * 0.05 + smoothLaunch * 0.07),
      elapsed * (1 + smoothLaunch * 2.5)
    );
    airshipLight.position.y = airshipGroup.position.y - 0.85;
    airshipLight.intensity = Math.min(2.8, 1.35 + festGlow * 0.62 + smoothLaunch * 0.72);

    // 控制台拉杆、压控仪表盘与航标灯反馈（严格 emissiveIntensity <= 0.78）
    leverPivot.rotation.x += ((-0.35 + smoothLaunch * 0.82) - leverPivot.rotation.x) * Math.min(1, dt * 8);
    const beaconBlink = 0.5 + 0.5 * Math.sin(elapsed * (3.2 + smoothLaunch * 10));
    conGaugeMat.emissiveIntensity = Math.min(0.72, 0.44 + festGlow * 0.12 + smoothLaunch * 0.14);
    leverKnobMat.emissiveIntensity = Math.min(0.78, 0.48 + festGlow * 0.14 + smoothLaunch * 0.14);
    for (let i = 0; i < beaconMats.length; i++) {
      const lit = i % 2 === 0 ? beaconBlink > 0.4 : beaconBlink <= 0.4;
      beaconMats[i].emissiveIntensity = lit ? 0.72 : 0.22;
    }

    // 飞舟尾旗、铁艺拱架悬垂星灯与全广场彩旗串迎风轻曳
    for (let i = 0; i < flags.length; i++) {
      flags[i].rotation.y = Math.sin(elapsed * (4.2 + wind * 5.5) + i) * (0.14 + wind * 0.18 + smoothLaunch * 0.22);
    }
    for (let i = 0; i < gantryStarLanterns.length; i++) {
      const gs = gantryStarLanterns[i];
      gs.pivot.rotation.z = Math.sin(elapsed * (1.7 + wind * 2.2) + gs.phase) * (0.04 + wind * 0.1);
    }
    for (let i = 0; i < pennantData.length; i++) {
      const pd = pennantData[i];
      dummy.position.set(pd.x, pd.y, pd.z);
      dummy.rotation.set(Math.sin(elapsed * (2.6 + wind * 3.8) + pd.phase) * (0.14 + wind * 0.26), pd.ry, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pennantInst.setMatrixAt(i, dummy.matrix);
    }
    pennantInst.instanceMatrix.needsUpdate = true;
    eastArchLight.intensity = Math.min(2.4, 1.2 + festGlow * 0.85);

    // 9. 更新远空 28 盏持续升起的背景祈愿天灯
    const bgArr = bgGlowGeo.attributes.position.array;
    for (let i = 0; i < bgLanternCount; i++) {
      const b = bgLanterns[i];
      b.y += b.vy * dt;
      b.x += (b.drift + (wind - 0.2) * 0.55) * dt;
      if (b.y > 29.0) {
        b.y = 3.2;
        b.x = -26 + ((i * 7.31 + elapsed * 3.1) % 52);
      }
      if (b.x > 29) b.x = -29;
      if (b.x < -29) b.x = 29;
      const sway = Math.sin(elapsed * 1.3 + b.phase) * 0.22;
      const bx = b.x + sway;
      dummy.position.set(bx, b.y, b.z);
      dummy.rotation.set(0, elapsed * 0.3 + b.phase, sway * 0.35);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      bgLanternInst.setMatrixAt(i, dummy.matrix);

      bgArr[i * 3] = bx;
      bgArr[i * 3 + 1] = b.y;
      bgArr[i * 3 + 2] = b.z;
    }
    bgLanternInst.instanceMatrix.needsUpdate = true;
    bgGlowGeo.attributes.position.needsUpdate = true;
    bgGlowMat.opacity = Math.min(0.55, 0.20 + festGlow * 0.24);

    // 10. 更新 3D 物理弹道星辰祭烟花粒子池与自动远空背景燃放
    if (elapsed >= nextAutoFwAt) {
      nextAutoFwAt = elapsed + 5.2 + Math.random() * 2.8;
      const patterns = ['peony', 'willow', 'ring'];
      launchFirework({
        x: -16 + Math.random() * 32,
        z: -19 - Math.random() * 8,
        targetY: 13.5 + Math.random() * 4.0,
        pattern: patterns[Math.floor(Math.random() * patterns.length)],
        withSfx: false,
      });
    }

    if (fireworkFlashLight.intensity > 0.02) {
      fireworkFlashLight.intensity *= Math.exp(-dt * 4.2);
    } else {
      fireworkFlashLight.intensity = 0;
    }

    const pArr = fwGeo.attributes.position.array;
    const cArr = fwGeo.attributes.color.array;
    for (let f = 0; f < MAX_FIREWORKS; f++) {
      const fw = fireworks[f];
      const baseIdx = f * (SPARKS_PER_FW + 1);
      if (fw.state === 'idle') {
        pArr[baseIdx * 3 + 1] = -999;
        continue;
      }
      if (fw.state === 'rising') {
        fw.ry += fw.vy * dt;
        fw.rx += (wind - 0.2) * 1.4 * dt;
        pArr[baseIdx * 3] = fw.rx;
        pArr[baseIdx * 3 + 1] = fw.ry;
        pArr[baseIdx * 3 + 2] = fw.rz;
        cArr[baseIdx * 3] = 1.0;
        cArr[baseIdx * 3 + 1] = 0.92;
        cArr[baseIdx * 3 + 2] = 0.65;
        // 隐藏未爆裂粒子
        for (let k = 0; k < SPARKS_PER_FW; k++) {
          pArr[(baseIdx + 1 + k) * 3 + 1] = -999;
        }
        if (fw.ry >= fw.targetY) {
          explodeFirework(fw);
        }
      } else if (fw.state === 'burst') {
        fw.age += dt;
        pArr[baseIdx * 3 + 1] = -999;
        const progress = fw.age / fw.duration;
        if (progress >= 1.0) {
          fw.state = 'idle';
          for (let k = 0; k < SPARKS_PER_FW; k++) {
            pArr[(baseIdx + 1 + k) * 3 + 1] = -999;
          }
          continue;
        }
        const drag = Math.exp(-dt * (fw.pattern === 'willow' ? 1.55 : 1.15));
        const grav = fw.pattern === 'willow' ? 4.2 : 3.2;
        const fade = Math.pow(1.0 - progress, 1.45);
        for (let k = 0; k < SPARKS_PER_FW; k++) {
          const sp = fw.sparks[k];
          sp.vx *= drag;
          sp.vy = sp.vy * drag - grav * dt;
          sp.vz *= drag;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.z += sp.vz * dt;

          const pi = (baseIdx + 1 + k) * 3;
          const twinkle = 0.78 + 0.22 * Math.sin(elapsed * 24 + k * 1.9);
          pArr[pi] = sp.x;
          pArr[pi + 1] = sp.y;
          pArr[pi + 2] = sp.z;
          cArr[pi] = sp.col.r * fade * twinkle;
          cArr[pi + 1] = sp.col.g * fade * twinkle;
          cArr[pi + 2] = sp.col.b * fade * twinkle;
        }
      }
    }
    fwGeo.attributes.position.needsUpdate = true;
    fwGeo.attributes.color.needsUpdate = true;
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = 0; i < festivalMedievalStalls.length; i++) {
      if (typeof festivalMedievalStalls[i]?.dispose === 'function') festivalMedievalStalls[i].dispose();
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
global.__WORLD3D_SCENES__["star_festival_plaza"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["star_festival_plaza"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/star_festival_plaza/far.js
 * 王都 · 星辰祭夜市广场（star_festival_plaza）— 远景增强层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、tracker 全量释放契约：
 *   1. 可逆掩隐原场景 z <= -29 处与星灯大圣堂全景弧幕硬穿模的 6 座低模深蓝方块天际线塔（dispose 完整复原）
 *   2. 抬高放宽挂载高清手绘全景弧幕 assets/world3d/backdrops/star_festival_plaza_far.webp
 *      （width=114, height=36, yPos=7.2, 同心弧心 Z_center=+21.5，确保大圣堂玫瑰花窗、尖塔群与银河浮灯从屋脊上方壮阔展露）
 *   3. 2 层星穹银河薄云带（同心弧幕 GLSL Shader，水平无缝缓移，昼夜/风雾/闪电联动）
 *   4. 漫天缓缓升腾的远空祈愿星灯海（GLSL Shader Points，暖琥珀金 + 雪瓷冰青双色柔光灯晕，循环缓升摇曳）
 *   5. 远处大圣堂玫瑰窗格与王都阶梯城郭节庆暖星点（GLSL Shader Points，呼吸微闪烁）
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
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 确保多层星云与背景在相机横移和广角仰视下永不穿模或互相相交。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 40, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.24, Math.min(1.24, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制无缝水平循环的星穹银河薄云带贴图（深靛蓝微云 + 冰青星尘流 + 暖金灯映底缘）
 */
function createMilkyWayCloudBandTex(THREE, tracker, seed = 701, galaxyBias = 0.6) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 绵软飘逸的夜空星云与银河薄雾带（越界镜像保证 RepeatWrapping 零接缝）
  const clusterCount = 12;
  const puffs = [];
  for (let cl = 0; cl < clusterCount; cl++) {
    const u = cl / clusterCount;
    const baseCx = u * w + (rng() - 0.5) * 60;
    // 轻微斜向波浪银河走向，呼应原画左斜上方的银河光带
    const baseCy = h * (0.48 + Math.sin(u * Math.PI * 2.0 + seed * 0.13) * 0.16 + (rng() - 0.5) * 0.12);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 140) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 48,
        rx: 48 + rng() * 88,
        ry: 16 + rng() * 30,
        alpha: 0.14 + rng() * 0.20,
        iceTint: rng() < galaxyBias,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 星云主雾体（冰蓝银白 / 幽紫靛蓝）
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.12);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.06, 0, 0, p.rx);
      if (p.iceTint) {
        gTop.addColorStop(0.0, `rgba(218, 240, 255, ${(p.alpha * 1.05).toFixed(3)})`);
        gTop.addColorStop(0.45, `rgba(116, 174, 248, ${(p.alpha * 0.62).toFixed(3)})`);
        gTop.addColorStop(1.0, 'rgba(72, 118, 214, 0)');
      } else {
        gTop.addColorStop(0.0, `rgba(202, 216, 255, ${(p.alpha * 0.92).toFixed(3)})`);
        gTop.addColorStop(0.50, `rgba(118, 134, 224, ${(p.alpha * 0.52).toFixed(3)})`);
        gTop.addColorStop(1.0, 'rgba(64, 82, 168, 0)');
      }
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 下缘承接城郭灯海的柔和香槟金映晕
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.36);
      ctx.scale(1, (p.ry * 0.62) / (p.rx * 0.88));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.04, 0, 0, p.rx * 0.88);
      gRim.addColorStop(0.0, `rgba(255, 228, 174, ${(p.alpha * 0.55).toFixed(3)})`);
      gRim.addColorStop(0.55, `rgba(214, 184, 216, ${(p.alpha * 0.24).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(180, 160, 210, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 2. 银河薄云中的微细星尘粒（沿云带轻洒）
  for (let s = 0; s < 160; s++) {
    const sx = rng() * w;
    const u = sx / w;
    const bandY = h * (0.48 + Math.sin(u * Math.PI * 2.0 + seed * 0.13) * 0.16);
    const sy = bandY + (rng() - 0.5) * h * 0.44;
    if (sy < 18 || sy > h - 18) continue;
    const sr = 0.8 + rng() * 1.9;
    ctx.fillStyle = rng() > 0.32
      ? `rgba(224, 244, 255, ${(0.35 + rng() * 0.55).toFixed(3)})`
      : `rgba(254, 240, 184, ${(0.35 + rng() * 0.50).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. 上下柔边遮罩（左右保持无缝循环）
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
 * 构建漫天缓缓升腾的远空祈愿星灯海（GLSL Shader Points）
 * - 暖琥珀金 + 雪瓷冰青双色柔光灯晕，纯 GPU 循环缓升摇曳（零每帧 CPU 遍历与 GC）
 * - 分布在 z: -36.5 ~ -18.5、x: -50 ~ +50、y: 3.0 ~ 31.5 的宽广夜空弧带
 */
function createRisingSkyLanternSea(THREE, tracker, rng, count = 240) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  const kinds = new Float32Array(count); // 0 = 暖琥珀星灯, 1 = 雪瓷冰青祈愿星芒

  const warmAmber = new THREE.Color(0xffb84d);
  const warmGold = new THREE.Color(0xffd778);
  const champGlow = new THREE.Color(0xfff0b8);
  const iceCyan = new THREE.Color(0x88dcff);
  const snowPorcelain = new THREE.Color(0xdcf4ff);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < count; i++) {
    // 略微沿弧幕曲率排布，避免两侧冲进中景建筑
    const u = (rng() - 0.5) * 2.0; // -1..1
    const baseX = u * 48.0;
    const baseZ = -20.0 - rng() * 15.8 + (u * u) * 3.8;
    const baseY = rng(); // 归一化初始高度 0..1，由着色器映射至 [yMin, yMax]

    positions[i * 3] = baseX;
    positions[i * 3 + 1] = baseY;
    positions[i * 3 + 2] = baseZ;

    const isIce = rng() > 0.72;
    kinds[i] = isIce ? 1.0 : 0.0;
    if (isIce) {
      tmpCol.copy(rng() > 0.42 ? iceCyan : snowPorcelain);
    } else {
      const r = rng();
      if (r < 0.36) tmpCol.copy(warmAmber);
      else if (r < 0.78) tmpCol.copy(warmGold);
      else tmpCol.copy(champGlow);
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;

    // 远近结合尺寸（大灯笼暖晕 + 细密星芒）
    sizes[i] = isIce ? (7.5 + rng() * 9.5) : (10.5 + rng() * 15.5);
    speeds[i] = 0.014 + rng() * 0.022;
    phases[i] = rng() * Math.PI * 2;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.32 },
      uIntensity: { value: 1.0 },
      uYMin: { value: 4.8 },
      uYMax: { value: 31.8 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aSpeed;
      attribute float aPhase;
      attribute float aKind;
      uniform float uTime;
      uniform float uWind;
      uniform float uYMin;
      uniform float uYMax;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;
      varying float vFlicker;

      void main() {
        float t = fract(position.y + uTime * aSpeed);
        float wy = mix(uYMin, uYMax, t);
        float swayX = sin(uTime * (0.65 + aSpeed * 14.0) + aPhase) * (0.75 + uWind * 0.95)
                    + (t - 0.5) * uWind * 2.8;
        float swayZ = cos(uTime * 0.48 + aPhase * 1.3) * 0.45;
        vec3 worldP = vec3(position.x + swayX, wy, position.z + swayZ);

        // 底部自城郭屋脊后柔和升起、顶缘融于星穹淡出
        float envFade = smoothstep(0.0, 0.14, t) * smoothstep(1.0, 0.82, t);
        vFlicker = 0.78 + 0.16 * sin(uTime * (2.2 + aSpeed * 45.0) + aPhase)
                        + 0.08 * sin(uTime * 5.7 + aPhase * 2.1);
        vColor = aColor;
        vAlpha = envFade;
        vKind = aKind;

        vec4 mvPos = modelViewMatrix * vec4(worldP, 1.0);
        float dist = max(14.0, -mvPos.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (42.0 / dist) * (0.88 + 0.16 * vFlicker), 2.5, 34.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;
      varying float vFlicker;

      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;

        // 暖灯模式：微竖椭圆纸灯体 + 柔和暖金晕圈；冰青星芒模式：菱形星芯 + 十字柔芒
        vec2 lanternP = vec2(p.x * 1.28, p.y * 0.92);
        float ld = length(lanternP);
        float lanternBody = smoothstep(0.24, 0.06, ld) * 0.88;
        float lanternCore = exp(-dot(p - vec2(0.0, -0.04), p - vec2(0.0, -0.04)) * 34.0);
        float softHalo = smoothstep(0.50, 0.04, d) * 0.48;
        float crossStar = (exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 5.8) +
                           exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 5.8)) * 0.42;

        float lum = mix(
          lanternBody * 0.75 + lanternCore * 0.85 + softHalo,
          lanternCore * 0.95 + softHalo * 0.78 + crossStar,
          vKind
        );
        float alpha = clamp(lum * vAlpha * vFlicker * uIntensity, 0.0, 1.0);
        if (alpha < 0.006) discard;

        vec3 hotCore = mix(vec3(1.0, 0.96, 0.82), vec3(0.92, 0.98, 1.0), vKind);
        vec3 col = mix(vColor, hotCore, clamp(lanternCore * 0.68, 0.0, 0.85));
        gl_FragColor = vec4(col * (0.95 + lanternCore * 0.45), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 构建远处大圣堂窗格、圣堂主塔星冠与王都阶梯城郭节庆暖星点（GLSL Shader Points）
 * 精确贴合 star_festival_plaza_far.webp 的建筑群与玫瑰花窗位置，营造活体呼吸感。
 */
function createCathedralAndCityStars(THREE, tracker, rng) {
  const clusters = [
    // 右上方星灯大圣堂玫瑰花窗与群塔圣光（对齐抬高后 y=9.4 弧幕的玫瑰窗与尖塔位置）
    { cx: 19.5, cy: 10.6, cz: -34.6, sx: 8.5, sy: 2.6, sz: 1.6, count: 34, iceBias: 0.52 },
    { cx: 21.8, cy: 15.6, cz: -35.2, sx: 4.2, sy: 1.8, sz: 1.2, count: 14, iceBias: 0.72 },
    // 中右高架桥拱与大圣堂基座灯火
    { cx: 11.5, cy: 7.4,  cz: -34.2, sx: 9.2, sy: 1.8, sz: 1.8, count: 24, iceBias: 0.28 },
    // 中央远岸山城阶梯灯火
    { cx: -3.5, cy: 6.2,  cz: -34.8, sx: 11.5, sy: 1.6, sz: 1.8, count: 26, iceBias: 0.22 },
    // 左侧山麓穹顶钟楼与远岸街屋灯火
    { cx: -22.5, cy: 6.4, cz: -33.2, sx: 10.5, sy: 2.0, sz: 2.0, count: 24, iceBias: 0.24 },
    // 左上银河星轨璀璨闪烁主星
    { cx: -16.0, cy: 14.8, cz: -35.6, sx: 15.0, sy: 3.6, sz: 1.5, count: 32, iceBias: 0.80 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const warmGold = new THREE.Color(0xffd77e);
  const warmAmber = new THREE.Color(0xffb556);
  const ivoryGlow = new THREE.Color(0xfff4d6);
  const starIce = new THREE.Color(0x9ce2ff);
  const royalSky = new THREE.Color(0x7cc4ff);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
    const cl = clusters[cIdx];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(2.2, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick < cl.iceBias) {
        tmpCol.copy(rng() > 0.45 ? starIce : royalSky);
      } else if (pick < 0.72) {
        tmpCol.copy(warmGold);
      } else if (pick < 0.88) {
        tmpCol.copy(warmAmber);
      } else {
        tmpCol.copy(ivoryGlow);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.0 + rng() * 9.5;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 1.2 + rng() * 2.6;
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
      uIntensity: { value: 0.92 },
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
        float wB = sin(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vTwinkle = 0.58 + 0.28 * wA + 0.16 * wB;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float dist = max(14.0, -mvPos.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist) * (0.86 + 0.20 * vTwinkle), 2.0, 26.0);
        gl_Position = projectionMatrix * mvPos;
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
        float core = exp(-d * d * 30.0);
        float halo = smoothstep(0.5, 0.05, d) * 0.40;
        float flare = (exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 6.0) +
                       exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 6.0)) * 0.34;
        float alpha = clamp((core + halo + flare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.98, 0.94), core * 0.55);
        gl_FragColor = vec4(col * (0.95 + core * 0.42), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 王都星辰祭夜市广场远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'star_festival_plaza_far_layer';

  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -29 处与星灯大圣堂弧幕硬穿模的 6 座低模深蓝方块天际线塔
   *    （严格按 Group + 位置 z ∈ [-36, -29] + 塔体结构特征匹配，绝不触碰中景排屋/浮灯/烟花）
   * ========================================================================== */
  const maskedFarTowers = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isGroup &&
        obj.position &&
        obj.position.z <= -29.0 &&
        obj.position.z >= -36.5 &&
        Array.isArray(obj.children) &&
        obj.children.length >= 4
      ) {
        const firstChild = obj.children[0];
        if (
          firstChild &&
          firstChild.isMesh &&
          firstChild.geometry &&
          firstChild.geometry.type === 'BoxGeometry' &&
          firstChild.geometry.parameters &&
          firstChild.geometry.parameters.height >= 10
        ) {
          maskedFarTowers.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        }
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘全景弧幕（assets/world3d/backdrops/star_festival_plaza_far.webp）
   *    - 抬升至 backdropPivot.y = 9.4、height = 18.4（世界高度 y ∈ [0.2, 18.6]）
   *    - UV 纵向裁切采样 v ∈ [0.47, 1.0]，彻底剔除原画下方 2D 前景帐篷/广场，
   *      仅保留哥特大圣堂尖塔群、玫瑰花窗、远岸灯火与星穹银河
   *    - 配合定制纵横柔边 alphaMap（y < 4.5 渐隐）+ 蓝紫暮夜大气薄雾弧带，
   *      让 3D 天球仪背后只剩清朗大圣堂尖塔与浩瀚星空！
   * ========================================================================== */
  const ARC_CENTER_Z = 21.5;
  const BACKDROP_V_MIN = 0.47;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 9.4, -40.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/star_festival_plaza_far.webp',
    fallbackType: 'star_festival_plaza',
    width: 114,
    height: 18.4,
    curveRadius: ARC_CENTER_Z - (-40.5),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.84,
    parallax: 0.11,
    segsX: 44,
    segsY: 10,
    depthWrite: false,
  });

  // 重映射弧幕几何体纵向 UV 至 [0.47, 1.0]，杜绝 2D 前景帐篷进入 3D 天球仪视野
  if (backdrop.mesh && backdrop.mesh.geometry && backdrop.mesh.geometry.attributes && backdrop.mesh.geometry.attributes.uv) {
    const uvAttr = backdrop.mesh.geometry.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      const origV = uvAttr.getY(i);
      uvAttr.setY(i, BACKDROP_V_MIN + origV * (1.0 - BACKDROP_V_MIN));
    }
    uvAttr.needsUpdate = true;
  }

  // 定制高柔边 alphaMap（匹配 v ∈ [0.47, 1.0]，在 y < 4.5 即 v < 0.59 处柔和淡出）
  const fadeCanvas = makeSafeCanvas(256, 256);
  if (fadeCanvas && backdrop.material) {
    const fg = fadeCanvas.getContext('2d');
    if (fg) {
      fg.fillStyle = '#000000';
      fg.fillRect(0, 0, 256, 256);
      // 纵向渐变（canvas y = (1 - v) * 256）
      const vG = fg.createLinearGradient(0, 0, 0, 256);
      vG.addColorStop(0.00, '#000000'); // v = 1.00 顶边淡入 3D 星空穹顶
      vG.addColorStop(0.05, '#ffffff'); // v = 0.95
      vG.addColorStop(0.35, '#ffffff'); // v = 0.65 (world y ≈ 6.4)
      vG.addColorStop(0.41, '#b8b8b8'); // v = 0.59 (world y ≈ 4.4)
      vG.addColorStop(0.47, '#262626'); // v = 0.53 (world y ≈ 2.2)
      vG.addColorStop(0.52, '#000000'); // v = 0.48 (world y ≈ 0.5)
      vG.addColorStop(1.00, '#000000');
      fg.fillStyle = vG;
      fg.fillRect(0, 0, 256, 256);

      // 左右边缘柔和淡出
      fg.globalCompositeOperation = 'multiply';
      const hG = fg.createLinearGradient(0, 0, 256, 0);
      hG.addColorStop(0.00, '#000000');
      hG.addColorStop(0.08, '#ffffff');
      hG.addColorStop(0.92, '#ffffff');
      hG.addColorStop(1.00, '#000000');
      fg.fillStyle = hG;
      fg.fillRect(0, 0, 256, 256);
      fg.globalCompositeOperation = 'source-over';

      const customAlphaTex = new THREE.CanvasTexture(fadeCanvas);
      customAlphaTex.wrapS = THREE.ClampToEdgeWrapping;
      customAlphaTex.wrapT = THREE.ClampToEdgeWrapping;
      customAlphaTex.needsUpdate = true;
      backdrop.material.alphaMap = tracker.tex(customAlphaTex);
      backdrop.material.transparent = true;
      backdrop.material.needsUpdate = true;
    }
  }
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  // 2.5 下缘蓝紫大气柔和雾带（z = -39.4, y ∈ [-0.4, 6.4]，无缝衔接远景大圣堂底缘与 3D 天球仪背景）
  const lowerMistGeo = createConcentricArcGeo(THREE, tracker, 112, 6.8, ARC_CENTER_Z - (-39.4), 36, 2);
  const lowerMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    fog: false,
    uniforms: {
      uColorLow: { value: new THREE.Color(0x142048) },
      uColorHigh: { value: new THREE.Color(0x28356e) },
      uOpacity: { value: 0.62 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorLow;
      uniform vec3 uColorHigh;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        // 底部稳固覆盖远地平线、y > 4.5（vUv.y > 0.72）平滑消散露出大圣堂与远城灯火
        float topFade = smoothstep(1.0, 0.42, vUv.y);
        float botFade = smoothstep(0.0, 0.18, vUv.y);
        vec3 col = mix(uColorLow, uColorHigh, smoothstep(0.15, 0.85, vUv.y));
        float alpha = sideFade * topFade * botFade * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const lowerMistMesh = new THREE.Mesh(lowerMistGeo, lowerMistMat);
  lowerMistMesh.position.set(0, 3.0, -39.4);
  group.add(lowerMistMesh);

  /* ==========================================================================
   * 3. 2 层星穹银河薄云带（同心弧幕 GLSL Shader，水平无缝缓移，零穿模）
   * ========================================================================== */
  const cloudTexA = createMilkyWayCloudBandTex(THREE, tracker, 701, 0.68);
  const cloudTexB = createMilkyWayCloudBandTex(THREE, tracker, 1307, 0.45);

  function buildGalaxyCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 36, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xc8e0ff) },
        uGlowTint: { value: new THREE.Color(0xffe1a6) },
        uGlowMix: { value: 0.38 },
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
          float sideFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
          float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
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
    return { mesh, mat, speed, baseOpacity, offset: rng() };
  }

  const cloudBands = [];
  if (cloudTexA) {
    cloudBands.push(buildGalaxyCloudBand({
      zPos: -37.6,
      yPos: 21.8,
      width: 108,
      height: 12.8,
      tex: cloudTexA,
      repeatX: 1.45,
      speed: 0.0042,
      baseOpacity: 0.36,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildGalaxyCloudBand({
      zPos: -35.8,
      yPos: 15.6,
      width: 102,
      height: 9.6,
      tex: cloudTexB,
      repeatX: 1.75,
      speed: 0.0068,
      baseOpacity: 0.28,
    }));
  }

  /* ==========================================================================
   * 4. 漫天缓缓升腾的远空祈愿星灯海（暖琥珀金 + 雪瓷冰青双色柔光灯晕）
   * ========================================================================== */
  const lanternSea = createRisingSkyLanternSea(THREE, tracker, rng, isSoftware ? 160 : 240);
  group.add(lanternSea.points);

  /* ==========================================================================
   * 5. 远处大圣堂窗格与王都城郭节庆暖星点
   * ========================================================================== */
  const cathedralStars = createCathedralAndCityStars(THREE, tracker, rng);
  group.add(cathedralStars.points);

  /* ==========================================================================
   * 6. 逐帧实时更新 update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -17.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 17.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色彩（热循环零 new Color）
  const cDayBackdrop = new THREE.Color(0xd6e6ff);
  const cDuskBackdrop = new THREE.Color(0xffe7d4);
  const cNightBackdrop = new THREE.Color(0xf4f8ff); // 星辰祭夜空本身就是夜景主图，保持清透华丽不过暗
  const cFogDay = new THREE.Color(0xc8dcf8);
  const cFogDusk = new THREE.Color(0x9b7fa6);
  const cFogNight = new THREE.Color(0x1b2e5a);
  const cFlash = new THREE.Color(0xe0f2fe);

  const cCloudDay = new THREE.Color(0xdcebff);
  const cCloudDusk = new THREE.Color(0xc8b6e6);
  const cCloudNight = new THREE.Color(0x9ac4ff);
  const cCloudGlowDay = new THREE.Color(0xfff0d4);
  const cCloudGlowDusk = new THREE.Color(0xffbd86);
  const cCloudGlowNight = new THREE.Color(0xffd78a);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.30);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 同步相机横移，赋予星灯大圣堂弧幕自然远景视差
    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !safeDt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.2));
    }

    // 1. 主手绘全景弧幕色彩与自发光（保留星辰祭夜晚大圣堂的璀璨高光，平滑适应昼昏夜雨雾）
    backdropPivot.position.x = smoothCamX * 0.25;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.78);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.92);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.85);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.90);

      const hazeMix = Math.min(0.40, fog * 0.32 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 夜晚与黄昏高星辉通透，白天略微柔和避免违和（闪电峰值严格 <= 1.15 防过曝）
      const dayEmit = 0.66 + sun * 0.08;
      const duskEmit = 0.82;
      const nightEmit = 0.84;
      let emit = THREE.MathUtils.lerp(dayEmit, duskEmit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightEmit, night);
      emit *= (1.0 - fog * 0.16);
      backdrop.material.emissiveIntensity = Math.min(1.15, emit + lightning * 0.30);
    }

    // 1.5 下缘蓝紫大气柔和雾带随昼夜/雾雨平滑联动
    lowerMistMesh.position.x = smoothCamX * 0.24;
    tmpColA.setHex(0x6e8ac2);
    if (dusk > 0.01) tmpColA.lerp(cFogDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cFogNight, night * 0.94);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.32);
    lowerMistMat.uniforms.uColorLow.value.copy(tmpColA);
    tmpColB.setHex(0x88a2d6);
    if (dusk > 0.01) tmpColB.lerp(cCloudDusk, dusk * 0.82);
    if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.72);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.36);
    lowerMistMat.uniforms.uColorHigh.value.copy(tmpColB);
    lowerMistMat.uniforms.uOpacity.value = Math.min(0.84, 0.56 + night * 0.14 + fog * 0.18 + rain * 0.08);

    // 2. 2 层星穹银河薄云带缓行联动
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.90);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.50);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.85);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.88);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.65 + wind * 1.4)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.32 + dusk * 0.44 + night * 0.28;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.64,
        cb.baseOpacity * (0.85 + fog * 0.28 + rain * 0.14 + night * 0.18) + lightning * 0.16
      );
      cb.mesh.position.x = smoothCamX * (0.22 - i * 0.04);
    }

    // 3. 漫天升腾的远空祈愿星灯海（昼弱、昏暖、夜炽，受雾气与闪电自然影响）
    const uLantern = lanternSea.material.uniforms;
    uLantern.uTime.value = elapsed;
    uLantern.uWind.value = wind;
    const lanternBright = (0.34 + dusk * 0.62 + night * 0.88) * (1.0 - fog * 0.34) * (1.0 - rain * 0.18);
    uLantern.uIntensity.value = THREE.MathUtils.clamp(lanternBright + lightning * 0.18, 0.20, 1.35);
    lanternSea.points.position.x = smoothCamX * 0.14;

    // 4. 远处大圣堂玫瑰窗格与王都城郭节庆暖星点
    const uStars = cathedralStars.material.uniforms;
    uStars.uTime.value = elapsed;
    const starBright = (0.28 + dusk * 0.68 + night * 0.96) * (1.0 - fog * 0.40);
    uStars.uIntensity.value = THREE.MathUtils.clamp(starBright + lightning * 0.25, 0.16, 1.40);
    cathedralStars.points.position.x = smoothCamX * 0.20;
  }

  function dispose() {
    for (let i = 0; i < maskedFarTowers.length; i++) {
      try {
        maskedFarTowers[i].obj.visible = maskedFarTowers[i].prevVisible;
      } catch (_) {}
    }
    maskedFarTowers.length = 0;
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
 * js/world3d/layers/star_festival_plaza/near.js
 * 王都 · 星辰祭夜市广场（star_festival_plaza）— 前景框景、中景建筑精修与湿石倒影层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、tracker 全量释放契约：
 *   1. 清剿前景 6 座花箱中的低模塑料绿块与多面体球（按精确特征可逆隐藏，dispose 完整恢复），
 *      原位换为细腻多层 H.createLayeredFoliageCluster（frostBloom / wisteria / rose）手绘花丛与垂藤
 *   2. R2 电影级前景框景（z > walkBounds.maxZ，留空中央视野与 hero/near/props/far 4 机位）：
 *      左右对称前景星辰祭花拱翼（白石淡金哥特尖拱 + 紫藤/冰花/蔷薇花簇 + 皇家蓝镶金三角彩旗串 + 低垂星灯笼）
 *   3. R3 中景拱廊与立面解积木化：东西节庆门坊哥特券、广场北缘星辰祭三连礼仪拱廊、中景排屋凹窗尖拱套、
 *      10 面皇家蓝与星金八芒星纹章长幅挂旗（H.createDrapedFabricBanner，微风柔摆）
 *   4. R4 湿石星光倒影浅水镜（5 处 H.createWetPuddleMirror + 主角踏水星漪）+ 全员接触阴影贴花（去悬浮）
 *   5. R7 广场中景漂浮上升的祈愿星火与暖金星辉光尘（4 组 H.createSunbeamDustMotes）
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'star_festival_plaza_near_layer';

  const walkBounds = (meta && meta.walkBounds) || { minX: -23.5, maxX: 23.5, minZ: -2.6, maxZ: 2.8 };
  const fgBaseZ = walkBounds.maxZ + 0.85; // 3.65

  // 共享 worldTex PBR 程序化贴图（仅引用，严禁放入 tracker.tex；无 document 环境安全兜底）
  const hasDom = typeof document !== 'undefined' && typeof document.createElement === 'function';
  function safeTex(fn) {
    if (!hasDom) return null;
    try { return fn() || null; } catch (_) { return null; }
  }
  const bumpAshlar = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const roughAshlar = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);
  const bumpIron = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const roughIron = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const bumpWood = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);
  const glowDiscTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xecf3fc,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.58,
    metalness: 0.08,
  }));

  const plinthStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaab9d0,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughness: 0.72,
    metalness: 0.08,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b2333,
    bumpMap: bumpIron,
    bumpScale: 0.015,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.86,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeac76e,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38251c,
    bumpMap: bumpWood,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.03,
  }));

  // 皇家蓝镶金三角彩旗材质组
  const pennantBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    emissive: new THREE.Color(0x0d2d7a),
    emissiveIntensity: 0.22,
    roughness: 0.62,
    metalness: 0.10,
    side: THREE.DoubleSide,
  }));
  const pennantGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0cf7b,
    emissive: new THREE.Color(0xb88628),
    emissiveIntensity: 0.26,
    roughness: 0.42,
    metalness: 0.55,
    side: THREE.DoubleSide,
  }));
  const pennantIceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbe8ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.24,
    roughness: 0.54,
    metalness: 0.14,
    side: THREE.DoubleSide,
  }));

  // 前景低垂星灯笼材质（纯自发光 + 柔光晕，严格零 PointLight，灯笼玻璃 <= 0.85 防过曝）
  const fgLanternWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffbe52),
    emissiveIntensity: 0.78,
    roughness: 0.24,
    metalness: 0.04,
  }));
  const fgLanternIceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf7ff,
    emissive: new THREE.Color(0x6fd0ff),
    emissiveIntensity: 0.76,
    roughness: 0.20,
    metalness: 0.08,
  }));

  // 动态收集器
  const maskedLowPolyNodes = [];
  const foliageAnimators = [];
  const planterVineSwayers = [];
  const boughSwayers = [];
  const pennantSwingers = [];
  const hangingLanterns = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

  /* ==========================================================================
   * 【零】清剿原场景前景 6 座雪瓷大理石花槽中的低模兜底绿块与 Dodecahedron 花球
   *      （严格可逆隐藏，保留雪瓷雕花石槽底座与微起伏颗粒营养土，原位升级饱满前中后三层花灌 + 自然翻越盆沿的高分段垂花枝蔓）
   * ========================================================================== */
  const replacedBoxSites = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isGroup &&
        obj.position &&
        ((obj.userData && obj.userData.isFgPlanter) ||
          (obj.position.z >= 3.95 && obj.position.z <= 4.45 && Array.isArray(obj.children) && obj.children.length >= 6))
      ) {
        let matchedLowPoly = 0;
        for (let k = 0; k < obj.children.length; k++) {
          const ch = obj.children[k];
          if (!ch || !ch.isMesh || !ch.geometry) continue;
          const gType = ch.geometry.type;
          const isGreenSlab = gType === 'BoxGeometry' && ch.position && ch.position.y > 0.55 && !(ch.name && ch.name.includes('soil'));
          const isPolyBall = gType === 'DodecahedronGeometry' || gType === 'IcosahedronGeometry' || gType === 'SphereGeometry';
          if (isGreenSlab || isPolyBall) {
            maskedLowPolyNodes.push({ obj: ch, prevVisible: ch.visible });
            ch.visible = false;
            matchedLowPoly++;
          }
        }
        if (matchedLowPoly > 0) {
          replacedBoxSites.push({ x: obj.position.x, z: obj.position.z });
        }
      }
    }
  }

  // 在 6 座雪瓷花槽原位植入饱满前中后三层花灌与自然翻过盆沿垂落的高分段垂花枝蔓（零隔空花带、零穿正面大理石立面！）
  const boxFallbackSites = replacedBoxSites.length > 0
    ? replacedBoxSites
    : [
        { x: -17.5, z: 4.05 }, { x: -11.2, z: 4.25 }, { x: -4.05, z: 4.30 },
        { x: 4.85, z: 4.30 }, { x: 11.4, z: 4.05 }, { x: 18.2, z: 4.25 },
      ];
  const boxStyles = ['frostBloom', 'wisteria', 'rose', 'frostBloom', 'rose', 'wisteria'];
  const vineStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2d5a3c,
    roughness: 0.78,
    metalness: 0.02,
  }));
  const vineLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b7a52,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const vineBlossomMats = [
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 0.28, roughness: 0.44 })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdcc4ff, emissive: new THREE.Color(0x9333ea), emissiveIntensity: 0.24, roughness: 0.46 })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffd1e2, emissive: new THREE.Color(0xe11d48), emissiveIntensity: 0.24, roughness: 0.46 })),
  ];
  const vineLeafGeo = tracker.geo(new THREE.SphereGeometry(0.042, 7, 5));
  vineLeafGeo.scale(1.25, 0.28, 0.72);
  const vinePetalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.036, 0));

  for (let i = 0; i < boxFallbackSites.length; i++) {
    const site = boxFallbackSites[i];
    const fbGroup = new THREE.Group();
    fbGroup.name = `fg_planter_flora_${i}`;
    fbGroup.position.set(site.x, 0, site.z);
    const primaryStyle = boxStyles[i % boxStyles.length];
    const accentStyle = boxStyles[(i + 1) % boxStyles.length];

    // 1) 后排饱满高冠花灌（压实后半盆腔）
    const backCrown = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: primaryStyle,
      width: 1.46,
      height: 0.68,
      depth: 0.34,
      layers: 8,
      swayAmp: 0.038,
      seed: 710 + i * 19,
      withShadow: false,
    });
    backCrown.position.set(0, 0.51, -0.10);
    fbGroup.add(backCrown);
    foliageAnimators.push(backCrown);

    // 2) 中排主花丛（宽幅撑满盆腔左右壁，彻底覆盖土壤接缝）
    const midFlowers = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: accentStyle,
      width: 1.54,
      height: 0.54,
      depth: 0.42,
      layers: 9,
      swayAmp: 0.040,
      seed: 730 + i * 21,
      withShadow: false,
    });
    midFlowers.position.set(0, 0.50, 0.03);
    fbGroup.add(midFlowers);
    foliageAnimators.push(midFlowers);

    // 3) 前排左右双团饱满低矮漫沿花枕（自然贴住营养土前缘并轻溢盆沿）
    [-0.38, 0.38].forEach((ox, sideIdx) => {
      const frontPillow = H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: sideIdx === 0 ? primaryStyle : accentStyle,
        width: 0.76,
        height: 0.38,
        depth: 0.30,
        layers: 6,
        swayAmp: 0.035,
        seed: 760 + i * 29 + sideIdx * 11,
        withShadow: false,
      });
      frontPillow.position.set(ox, 0.50, 0.14);
      fbGroup.add(frontPillow);
      foliageAnimators.push(frontPillow);
    });

    // 4) 5 支高分段自然翻越倒角压顶沿垂落的垂花枝蔓（起于盆内营养土 z=0.17, y=0.55 → 翻越倒角压顶 z=0.41, y=0.58 → 贴石面外侧 z=0.43..0.46 垂落，零穿墙、零隔空！）
    const blossomMat = vineBlossomMats[i % vineBlossomMats.length];
    const stemXs = [-0.56, -0.28, 0.02, 0.30, 0.55];
    for (let s = 0; s < stemXs.length; s++) {
      const sx = stemXs[s];
      const dropLen = 0.26 + ((i + s) % 3) * 0.075;
      const swayOff = ((s % 2 === 0 ? 1 : -1) * 0.062);
      const vPivot = new THREE.Group();
      vPivot.name = 'fg_planter_trailing_vine';
      vPivot.position.set(sx, 0.55, 0.17);
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 0.0, 0.0),                         // 扎根营养土 (z = 0.17, y = 0.55)
        new THREE.Vector3(swayOff * 0.3, 0.052, 0.145),           // 跃上倒角压顶石沿 (z = 0.315, y = 0.602)
        new THREE.Vector3(swayOff * 0.6, 0.028, 0.250),           // 翻过外沿倒角 lip (z = 0.420, y = 0.578 > 0.542!)
        new THREE.Vector3(swayOff * 0.9, -dropLen * 0.45, 0.275), // 柔顺垂落大理石立面外侧 (z = 0.445)
        new THREE.Vector3(swayOff * 0.5, -dropLen, 0.290),        // 梢端微翘 (z = 0.460)
      ]);
      const stemMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(stemCurve, 16, 0.011, 6, false)),
        vineStemMat
      );
      vPivot.add(stemMesh);

      // 沿枝蔓排布 6 对细腻叶片与 4 簇垂花朵
      for (let tIdx = 1; tIdx <= 6; tIdx++) {
        const u = tIdx / 6.3;
        const pt = stemCurve.getPoint(u);
        for (const side of [-1, 1]) {
          const lf = new THREE.Mesh(vineLeafGeo, vineLeafMat);
          lf.position.set(pt.x + side * 0.026, pt.y, pt.z + 0.012);
          lf.rotation.set(0.32, side * 0.48, side * -0.35);
          vPivot.add(lf);
        }
        if (tIdx >= 2 && tIdx <= 5) {
          const fl = new THREE.Mesh(vinePetalGeo, blossomMat);
          fl.position.set(pt.x + ((tIdx % 2 === 0) ? 0.020 : -0.020), pt.y - 0.012, pt.z + 0.024);
          fl.scale.setScalar(0.84 + (tIdx === 3 ? 0.30 : 0));
          vPivot.add(fl);
        }
      }
      fbGroup.add(vPivot);
      planterVineSwayers.push({ pivot: vPivot, phase: i * 1.15 + s * 0.85 });
    }

    // 雪瓷花槽底部贴地接触阴影
    fbGroup.add(H.createContactShadowDecal(tracker, { width: 1.92, depth: 0.98, opacity: 0.40, shape: 'rect' }));
    group.add(fbGroup);
  }

  /* ==========================================================================
   * 【一】R2 电影级前景框景（z > walkBounds.maxZ，严格留空中央广场视野与 4 机位）
   *      左右对称星辰祭花拱翼 + 皇家蓝镶金三角彩旗串 + 低垂定制星灯笼 + 角落紫藤探枝
   * ========================================================================== */

  // 共享定制 LatheGeometry 前景垂吊星灯几何体
  const lanternProfile = [
    new THREE.Vector2(0.002, -0.26),
    new THREE.Vector2(0.06, -0.23),
    new THREE.Vector2(0.14, -0.14),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.15, 0.14),
    new THREE.Vector2(0.08, 0.22),
    new THREE.Vector2(0.002, 0.24),
  ];
  const fgLanternBodyGeo = tracker.geo(new THREE.LatheGeometry(lanternProfile, 8));
  const fgLanternCapGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.125, 0.055, 8));
  const fgLanternTasselGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.022, 0.22, 6));
  const fgLanternCordGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.58, 5));

  // 三角彩旗几何体（顶边挂绳、尖角朝下）
  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(-0.15, 0);
  pennantShape.lineTo(0.15, 0);
  pennantShape.lineTo(0, -0.34);
  pennantShape.closePath();
  const pennantGeo = tracker.geo(new THREE.ShapeGeometry(pennantShape));
  const pennantTrimGeo = tracker.geo(new THREE.BoxGeometry(0.30, 0.024, 0.012));

  function buildHangingStarLantern(useIce, phase, cordLen = 0.58) {
    const safeCordLen = Math.max(0.32, Number(cordLen) || 0.58);
    const lg = new THREE.Group();
    const mountRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.008, 6, 12)), goldMat);
    mountRing.position.y = -0.015;
    const cord = new THREE.Mesh(fgLanternCordGeo, ironMat);
    cord.scale.y = safeCordLen / 0.58;
    cord.position.y = -safeCordLen * 0.5;
    const topCap = new THREE.Mesh(fgLanternCapGeo, goldMat);
    topCap.position.y = -safeCordLen;
    const body = new THREE.Mesh(fgLanternBodyGeo, useIce ? fgLanternIceMat : fgLanternWarmMat);
    body.position.y = -safeCordLen - 0.24;
    const botCap = new THREE.Mesh(fgLanternCapGeo, goldMat);
    botCap.scale.setScalar(0.82);
    botCap.position.y = -safeCordLen - 0.49;
    const tassel = new THREE.Mesh(fgLanternTasselGeo, goldMat);
    tassel.position.y = -safeCordLen - 0.63;

    // 柔光光晕（吃移轴虚化 bokeh，绝不使用 PointLight，严格 <= 0.55）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: useIce ? 0x7dd3fc : 0xffcb66,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -safeCordLen - 0.24;
    halo.scale.set(1.55, 1.55, 1);

    lg.add(mountRing, cord, topCap, body, botCap, tassel, halo);
    hangingLanterns.push({ grp: lg, haloMat, halo, phase, useIce });
    return lg;
  }

  function addForegroundFlowerArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.45,
      height = 6.35,
      frameWidth = 0.40,
      depth = 0.48,
      seedBase = 100,
      isLeft = true,
      withBunting = true,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, 0, z);
    wing.rotation.y = rotY;

    // 1. 雪瓷白石淡金哥特尖拱主体
    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.58,
      color: 0xeaf2fc,
      accentColor: 0xeac76e,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wing.add(arch);

    // 实心白石柱础墩台（稳扎路面下探 -0.22，零悬空）
    const spanW = width + frameWidth * 2 + 0.44;
    const plinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.48, depth + 0.46)),
      plinthStoneMat
    );
    plinth.position.set(0, -0.08, 0);
    plinth.receiveShadow = true;
    const plinthCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.14, 0.14, depth + 0.58)),
      porcelainMat
    );
    plinthCap.position.set(0, 0.22, 0);
    wing.add(plinth, plinthCap);
    wing.add(H.createContactShadowDecal(tracker, { width: spanW + 0.55, depth: depth + 0.92, opacity: 0.42, shape: 'rect' }));

    // 拱角底部低矮铸铁星纹护栏（高度 0.80m，点缀底角景深虚化）
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.055, 0.07)), ironMat);
    railTop.position.set(0, 0.88, 0);
    const railMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.036, 0.05)), goldMat);
    railMid.position.set(0, 0.72, 0);
    wing.add(railTop, railMid);

    // 2. 缠绕拱肩的紫藤 / 冰晶花 / 蔷薇花簇（H.createLayeredFoliageCluster）
    const innerSign = isLeft ? 1 : -1;
    const crownVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'wisteria',
      width: 2.15,
      height: 2.25,
      depth: 0.45,
      layers: 6,
      swayAmp: 0.068,
      seed: seedBase + 1,
      withShadow: false,
    });
    crownVine.position.set(innerSign * 0.42, height * 0.86, depth * 0.34);
    wing.add(crownVine);
    foliageAnimators.push(crownVine);

    const shoulderBloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: isLeft ? 'frostBloom' : 'rose',
      width: 2.05,
      height: 1.48,
      depth: 1.25,
      layers: 7,
      swayAmp: 0.052,
      seed: seedBase + 2,
      withShadow: false,
    });
    shoulderBloom.position.set(innerSign * (width * 0.44), height * 0.74, depth * 0.25);
    wing.add(shoulderBloom);
    foliageAnimators.push(shoulderBloom);

    const baseBush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: isLeft ? 'rose' : 'frostBloom',
      width: 1.52,
      height: 0.96,
      depth: 1.08,
      layers: 6,
      swayAmp: 0.040,
      seed: seedBase + 3,
      withShadow: false,
    });
    baseBush.position.set(innerSign * (width * 0.32), 0.22, depth * 0.46);
    wing.add(baseBush);
    foliageAnimators.push(baseBush);

    // 3. 皇家蓝镶金三角彩旗串（横跨拱顶并略向内弧垂）
    if (withBunting) {
      const p0 = new THREE.Vector3(-width * 0.56, height * 0.78, depth * 0.42);
      const p1 = new THREE.Vector3(0, height * 0.68, depth * 0.54);
      const p2 = new THREE.Vector3(width * 0.56, height * 0.78, depth * 0.42);
      const buntingCurve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
      const rope = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(buntingCurve, 16, 0.015, 5, false)),
        goldMat
      );
      wing.add(rope);

      const flagCount = 7;
      for (let f = 0; f < flagCount; f++) {
        const t = (f + 0.5) / flagCount;
        const pt = buntingCurve.getPoint(t);
        const pg = new THREE.Group();
        pg.position.copy(pt);
        const fMat = f % 3 === 0 ? pennantBlueMat : (f % 3 === 1 ? pennantGoldMat : pennantIceMat);
        const tri = new THREE.Mesh(pennantGeo, fMat);
        const trim = new THREE.Mesh(pennantTrimGeo, goldMat);
        trim.position.y = -0.012;
        pg.add(tri, trim);
        wing.add(pg);
        pennantSwingers.push({ grp: pg, phase: seedBase * 0.13 + f * 0.65 });
      }
    }

    // 4. 静态审计 P0 修复：8 盏翼拱吊灯按 createExtrudedGothicArch 拱腹解析方程精确延长挂绳顶至拱腹石面（z=0 正中拱腹，彻底消除 27-71cm 悬空！）
    const archInnerHalfW = Math.max(0.45, width * 0.5);
    const archFw = Math.max(0.14, frameWidth);
    const archSpringY = Math.max(0.5, height * 0.58);
    const archOuterApexY = Math.max(archSpringY + 0.6, height);
    const archInnerApexY = Math.max(archSpringY + 0.35, archOuterApexY - archFw * 1.15);
    const archInnerRise = archInnerApexY - archSpringY;
    const evalArchIntradosY = (lx) => {
      const ratio = Math.min(1, Math.abs(lx) / archInnerHalfW);
      const t = Math.sqrt(Math.max(0, 1 - ratio));
      return archSpringY + archInnerRise * (1.24 * t - 0.24 * t * t);
    };

    const lanAX = innerSign * (width * 0.24);
    const lanATopY = evalArchIntradosY(lanAX) + 0.025;
    const lanACordLen = Math.max(0.58, lanATopY - height * 0.80 + 0.58);
    const lanA = buildHangingStarLantern(false, seedBase * 0.21, lanACordLen);
    lanA.position.set(lanAX, lanATopY, 0);
    wing.add(lanA);

    const lanBX = -innerSign * (width * 0.20);
    const lanBTopY = evalArchIntradosY(lanBX) + 0.025;
    const lanBCordLen = Math.max(0.58, (lanBTopY - height * 0.75) / 0.82 + 0.58);
    const lanB = buildHangingStarLantern(true, seedBase * 0.21 + 1.9, lanBCordLen);
    lanB.scale.setScalar(0.82);
    lanB.position.set(lanBX, lanBTopY, 0);
    wing.add(lanB);

    group.add(wing);
    return wing;
  }

  // 主画面外缘优雅收纤的左右前景星辰祭花拱翼（外推至 x = -9.6 / +10.4，充分敞开占星帐篷与浮空飞舟视野！）
  addForegroundFlowerArchWing(-9.60, fgBaseZ + 2.25, 0.38, {
    width: 2.05, height: 5.85, frameWidth: 0.30, depth: 0.40, seedBase: 101, isLeft: true, withBunting: true,
  });
  addForegroundFlowerArchWing(10.40, fgBaseZ + 2.25, -0.38, {
    width: 2.05, height: 5.85, frameWidth: 0.30, depth: 0.40, seedBase: 201, isLeft: false, withBunting: true,
  });

  // 东西远端收边花拱翼（漫游至西蜜糖屋或东飞舟台时延续画框景深）
  addForegroundFlowerArchWing(-23.6, fgBaseZ + 2.00, 0.44, {
    width: 2.10, height: 5.85, frameWidth: 0.32, depth: 0.40, seedBase: 301, isLeft: true, withBunting: true,
  });
  addForegroundFlowerArchWing(23.8, fgBaseZ + 2.00, -0.44, {
    width: 2.10, height: 5.85, frameWidth: 0.32, depth: 0.40, seedBase: 401, isLeft: false, withBunting: true,
  });

  // 左右上极角柔化探入的紫藤花枝与垂吊小星灯（轻盈勾勒顶角画框，零穿柱、零遮挡飞舟）
  function addCornerStarVineBough({ rootX, rootY, rootZ, dirSign, seedBase }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const reach = 2.35;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.28, 0.20),
      new THREE.Vector3(dirSign * reach * 0.38, 0.06, 0.02),
      new THREE.Vector3(dirSign * reach * 0.74, -0.18, -0.14),
      new THREE.Vector3(dirSign * reach, -0.34, -0.24),
    ]);
    const branch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, 12, 0.058, 7, false)),
      darkBarkMat
    );
    pivot.add(branch);

    const canopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: dirSign > 0 ? 'wisteria' : 'frostBloom',
      width: 1.85,
      height: 1.22,
      depth: 1.08,
      layers: 7,
      swayAmp: 0.052,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopy.position.set(dirSign * reach * 0.76, -0.18, -0.14);
    pivot.add(canopy);
    foliageAnimators.push(canopy);

    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: dirSign > 0 ? 'wisteria' : 'rose',
      width: 1.15,
      height: 1.65,
      depth: 0.36,
      layers: 5,
      swayAmp: 0.064,
      seed: seedBase + 2,
      withShadow: false,
    });
    vine.position.set(dirSign * reach * 0.84, -0.16, -0.22);
    pivot.add(vine);
    foliageAnimators.push(vine);

    const tipLantern = buildHangingStarLantern(dirSign < 0, seedBase * 0.33);
    tipLantern.scale.setScalar(0.70);
    tipLantern.position.set(dirSign * reach * 0.90, -0.30, -0.24);
    pivot.add(tipLantern);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  addCornerStarVineBough({ rootX: -10.45, rootY: 6.95, rootZ: fgBaseZ + 3.10, dirSign: 1, seedBase: 511 });
  addCornerStarVineBough({ rootX: 11.25,  rootY: 6.95, rootZ: fgBaseZ + 3.10, dirSign: -1, seedBase: 611 });

  /* ==========================================================================
   * 【二】R3 中景广场门坊与北排立面精修（彻底删除切穿北墙盲拱与栏杆的 3 座冗余北拱及拱顶宝石！）
   *      1. 东西双侧节庆石拱门坊唯一单套白石淡金哥特尖拱券（原场景素白管拱已清除，零双拱互插）
   *      2. 中景排屋一楼中央窗 6 座倒角哥特尖拱套 + 补齐窗楣滴水檐（Drip-Mold Cornice）与双侧雕石托块（Corbels）
   *      3. 10 面皇家蓝与星金八芒星长幅纹章挂旗（东翼仪杆精准移至飞舟高台后角 12.15 / 19.45，距树冠/糖果亭 >= 3.3m！）
   * ========================================================================== */
  const facadeArches = [
    // (a) 西侧与东侧节庆石拱门坊唯一内嵌哥特尖拱（外拱顶精准承托顶横幅下沿，零双拱穿模）
    {
      name: 'gate_gothic_arch_west',
      x: -22.82, y: 0.02, z: 0.1, ry: Math.PI * 0.5, isWindowArch: false,
      opts: { width: 4.68, height: 4.42, frameWidth: 0.34, depth: 0.54, springRatio: 0.66, tracery: false, pillarBases: true, withShadow: false, color: 0xecf3fc, accentColor: 0xeac76e },
    },
    {
      name: 'gate_gothic_arch_east',
      x: 22.82, y: 0.02, z: 0.1, ry: -Math.PI * 0.5, isWindowArch: false,
      opts: { width: 4.68, height: 4.42, frameWidth: 0.34, depth: 0.54, springRatio: 0.66, tracery: false, pillarBases: true, withShadow: false, color: 0xecf3fc, accentColor: 0xeac76e },
    },
    // (b) 中景王都排屋一楼中央凹窗哥特尖拱套（严格止于二楼腰线下沿之下，补齐倒角窗楣滴水檐 + 左右雕石托块）
    {
      name: 'facade_window_arch_0',
      x: -17.5, y: 1.42, z: -10.52, ry: 0, isWindowArch: true,
      opts: { width: 1.54, height: 1.96, frameWidth: 0.17, depth: 0.22, springRatio: 0.62, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      name: 'facade_window_arch_1',
      x: -11.2, y: 1.42, z: -10.92, ry: 0, isWindowArch: true,
      opts: { width: 1.54, height: 2.38, frameWidth: 0.18, depth: 0.24, springRatio: 0.64, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      name: 'facade_window_arch_2',
      x: -4.8, y: 1.42, z: -11.32, ry: 0, isWindowArch: true,
      opts: { width: 1.58, height: 2.32, frameWidth: 0.17, depth: 0.22, springRatio: 0.64, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      name: 'facade_window_arch_3',
      x: 5.8, y: 1.42, z: -11.12, ry: 0, isWindowArch: true,
      opts: { width: 1.56, height: 2.28, frameWidth: 0.17, depth: 0.22, springRatio: 0.64, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      name: 'facade_window_arch_4',
      x: 12.2, y: 1.42, z: -11.52, ry: 0, isWindowArch: true,
      opts: { width: 1.58, height: 2.32, frameWidth: 0.17, depth: 0.22, springRatio: 0.64, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      name: 'facade_window_arch_5',
      x: 18.8, y: 1.42, z: -10.32, ry: 0, isWindowArch: true,
      opts: { width: 1.58, height: 2.46, frameWidth: 0.18, depth: 0.24, springRatio: 0.64, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
  ];

  // 窗楣倒角滴水檐（Drip-Mold Hood Cornice）+ 成对雕石托块（Corbels）共享几何
  const dripMoldTopGeo = tracker.geo(new THREE.BoxGeometry(2.16, 0.085, 0.32));
  const dripMoldUnderGeo = tracker.geo(new THREE.BoxGeometry(2.02, 0.055, 0.26));
  const dripMoldGoldGeo = tracker.geo(new THREE.BoxGeometry(2.06, 0.022, 0.28));
  const corbelUpperGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.14, 0.26));
  const corbelLowerGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.12, 0.18));
  const sillLedgerGeo = tracker.geo(new THREE.BoxGeometry(2.08, 0.10, 0.28));

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.name = fa.name;
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;

    if (fa.isWindowArch) {
      const h = fa.opts.height;
      const halfSpan = fa.opts.width * 0.5 + fa.opts.frameWidth;
      const springY = h * fa.opts.springRatio;
      // 顶部倒角滴水檐（止于二楼腰线之下，零穿腰线！）
      const dripTop = new THREE.Mesh(dripMoldTopGeo, porcelainMat);
      dripTop.position.set(0, h + 0.085, 0.08);
      const dripUnder = new THREE.Mesh(dripMoldUnderGeo, plinthStoneMat);
      dripUnder.position.set(0, h + 0.018, 0.06);
      const dripGold = new THREE.Mesh(dripMoldGoldGeo, goldMat);
      dripGold.position.set(0, h + 0.052, 0.09);
      // 底部承托窗台石沿
      const sillLedger = new THREE.Mesh(sillLedgerGeo, porcelainMat);
      sillLedger.position.set(0, -0.02, 0.06);
      archObj.add(dripTop, dripUnder, dripGold, sillLedger);

      // 左右起拱点与底部成对阶梯雕石托块（Corbels）
      for (const side of [-1, 1]) {
        const springCorbelTop = new THREE.Mesh(corbelUpperGeo, porcelainMat);
        springCorbelTop.position.set(side * (halfSpan + 0.04), springY - 0.04, 0.08);
        const springCorbelBot = new THREE.Mesh(corbelLowerGeo, plinthStoneMat);
        springCorbelBot.position.set(side * (halfSpan + 0.03), springY - 0.16, 0.05);
        const baseCorbelTop = new THREE.Mesh(corbelUpperGeo, porcelainMat);
        baseCorbelTop.position.set(side * (halfSpan - 0.04), -0.12, 0.07);
        const baseCorbelBot = new THREE.Mesh(corbelLowerGeo, plinthStoneMat);
        baseCorbelBot.position.set(side * (halfSpan - 0.04), -0.24, 0.04);
        archObj.add(springCorbelTop, springCorbelBot, baseCorbelTop, baseCorbelBot);
      }
    }

    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // 高悬王都皇家纹章与圣阿斯拉星穹织锦挂旗（10 面；东侧仪杆精准移至飞舟高台后方 12.15 / 19.45，距右蓝霜树与东樱树冠均 >= 3.3m！）
  const bannerConfigs = [
    // 北西礼堂 (x=-4.8, frontZ=-11.30) 与北东礼堂 (x=+5.8, frontZ=-11.10) 外实墙柱位贴墙挂靠
    { x: -7.25, y: 6.42, z: -11.20, ry: 0, w: 0.80, h: 0.82, key: 'crest_royal_capital', fringe: true },
    { x: -2.35, y: 6.42, z: -11.20, ry: 0, w: 0.92, h: 1.46, key: 'banner_asra_grand',   fringe: true },
    { x: 3.35,  y: 6.42, z: -11.00, ry: 0, w: 0.92, h: 1.46, key: 'banner_asra_grand',   fringe: true },
    { x: 8.25,  y: 6.42, z: -11.00, ry: 0, w: 0.80, h: 0.82, key: 'crest_royal_capital', fringe: true },
    // 西侧与东侧节庆石拱门坊内面双旗
    { x: -22.25, y: 5.45, z: -2.55, ry: Math.PI * 0.5,  w: 0.96, h: 0.98, key: 'crest_royal_capital', fringe: true },
    { x: -22.25, y: 5.45, z: 2.75,  ry: Math.PI * 0.5,  w: 0.90, h: 1.36, key: 'banner_asra_grand',   fringe: true },
    { x: 22.25,  y: 5.45, z: -2.55, ry: -Math.PI * 0.5, w: 0.90, h: 1.36, key: 'banner_asra_grand',   fringe: true },
    { x: 22.25,  y: 5.45, z: 2.75,  ry: -Math.PI * 0.5, w: 0.96, h: 0.98, key: 'crest_royal_capital', fringe: true },
    // 东侧飞舟登舟高台后角仪柱双旗（12.65 / 20.45 紧靠北缘护墙前缘，距高台/右蓝霜树冠/糖果亭/东樱树均充裕净空！）
    { x: 12.65, y: 5.15, z: -8.86, ry: 0, w: 1.02, h: 1.04, key: 'crest_royal_capital', fringe: true },
    { x: 20.45, y: 5.15, z: -8.86, ry: 0, w: 0.96, h: 1.44, key: 'banner_asra_grand',   fringe: true },
  ];

  // 为飞舟高台后角双旗补立精雕雪瓷八角基座 + 锻铁鎏金仪杆（杜绝悬空挂旗）
  const bannerPolePlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.22, 0.26, 8));
  const bannerPoleCollarGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.016, 6, 14));
  const bannerPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.05, 0.068, 5.45, 8));
  const bannerPoleFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  [12.65, 20.45].forEach((px, pIdx) => {
    const pg = new THREE.Group();
    pg.name = `near_banner_pole_${pIdx}`;
    pg.position.set(px, 0, -8.98);
    const pBase = new THREE.Mesh(bannerPolePlinthGeo, porcelainMat);
    pBase.position.y = 0.13;
    const pCollar = new THREE.Mesh(bannerPoleCollarGeo, goldMat);
    pCollar.rotation.x = Math.PI * 0.5;
    pCollar.position.y = 0.27;
    const pole = new THREE.Mesh(bannerPoleGeo, ironMat);
    pole.position.y = 2.725;
    const fin = new THREE.Mesh(bannerPoleFinialGeo, goldMat);
    fin.position.y = 5.54;
    pg.add(pBase, pCollar, pole, fin);
    group.add(pg);
    const sh = H.createContactShadowDecal(tracker, { width: 0.78, depth: 0.78, opacity: 0.36 });
    sh.position.set(px, 0.011, -8.98);
    group.add(sh);
  });

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    const b = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bc.key,
          width: bc.w,
          height: bc.h,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.055,
          withRod: true,
          withFringe: bc.fringe,
          withBrackets: true,
          goldColor: 0xeac76e,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bc.w,
          height: bc.h,
          primaryColor: '#1658eb',
          accentColor: '#f0cf7b',
          emblem: 'crystal',
          swallowtail: false,
          fringe: bc.fringe,
          withRod: true,
          anchor: 'top',
        });
    if (b.clothMat && b.artTex) {
      b.clothMat.emissiveMap = b.artTex;
      b.clothMat.emissive = new THREE.Color(0xffe7c2);
      b.clothMat.emissiveIntensity = 0.14;
    }
    b.name = `near_heraldic_banner_${i}`;
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 0.92 });
  }

  /* ==========================================================================
   * 【三】R4 外侧通衢湿石星光倒影浅水镜（4 处，彻底清除星盘与希尔维亚靴下水洼，柔边羽化零硬边）+ 全员接触阴影贴花
   * ========================================================================== */

  // 生成径向羽化水洼边缘 alphaMap（确保浅水镜四周自然渗入湿石板，绝无生硬玻璃板边框）
  let puddleFeatherAlpha = null;
  if (hasDom) {
    const pc = document.createElement('canvas');
    pc.width = 128; pc.height = 128;
    const pg = pc.getContext('2d');
    if (pg) {
      const gr = pg.createRadialGradient(64, 64, 14, 64, 64, 62);
      gr.addColorStop(0.0, '#ffffff');
      gr.addColorStop(0.55, '#dcdcdc');
      gr.addColorStop(0.80, '#666666');
      gr.addColorStop(1.0, '#000000');
      pg.fillStyle = gr;
      pg.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(pc);
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      puddleFeatherAlpha = tracker.tex(tex);
    }
  }

  // 4 处外侧通衢雨天星光浅水镜（严格避开星盘铜环与希尔维亚立足点，默认晴天 visible = false，仅雨天 rainIntensity >= 0.05 淡入）
  const puddleConfigs = [
    { x: -7.85,  z: 0.55,  rx: 1.50, rz: 0.80, col: 0x9bc4f6, starCol: 0xffd27a, baseOp: 0.45, seed: 47 },
    { x: 8.85,   z: 1.35,  rx: 1.46, rz: 0.78, col: 0x94c6f8, starCol: 0xffe29a, baseOp: 0.46, seed: 61 },
    { x: -12.45, z: -0.45, rx: 1.66, rz: 0.88, col: 0xa4b8f4, starCol: 0xc4b5fd, baseOp: 0.42, seed: 73 },
    { x: 13.45,  z: 1.15,  rx: 1.58, rz: 0.84, col: 0x86c8fa, starCol: 0x7dd3fc, baseOp: 0.48, seed: 89 },
  ];

  const sheenGeo = tracker.geo(new THREE.CircleGeometry(1.0, 24));
  sheenGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.025,
    });
    let dampRimMat = null;
    if (puddleFeatherAlpha && puddle.material) {
      puddle.material.alphaMap = puddleFeatherAlpha;
      puddle.material.needsUpdate = true;
    }
    // 定位并柔化外围湿石暗边（默认晴天透明隐藏，雨天同步淡入消除硬边）
    for (let c = 0; c < puddle.children.length; c++) {
      const ch = puddle.children[c];
      if (ch && ch.isMesh && ch.material && ch.material !== puddle.material && ch.position && ch.position.y < 0.024) {
        dampRimMat = ch.material;
        if (puddleFeatherAlpha) {
          dampRimMat.alphaMap = puddleFeatherAlpha;
          dampRimMat.needsUpdate = true;
        }
        dampRimMat.opacity = 0;
        break;
      }
    }
    puddle.position.set(pc.x, 0, pc.z);
    puddle.visible = false;
    if (puddle.material) puddle.material.opacity = 0;
    group.add(puddle);

    // 水镜星灯柔光倒影微晕（随水洼严格联动雨天显隐，晴天绝对零残留光斑）
    const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: pc.starCol,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glint = new THREE.Mesh(sheenGeo, glintMat);
    glint.scale.set(pc.rx * 0.72, 1, pc.rz * 0.68);
    glint.position.set(pc.x, 0.028, pc.z);
    glint.visible = false;
    group.add(glint);

    puddleEntries.push({
      puddle,
      dampRimMat,
      glint,
      glintMat,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      phase: i * 1.37,
      lastStepRipple: -10,
    });
  }

  // 全员贴地接触阴影贴花（覆盖广场全部既有建筑、摊位、灯柱、喷泉、飞舟台、礼柱与树木）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval', rotY = 0) {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0b1324,
    });
    sh.position.set(x, y, z);
    if (rotY) sh.rotation.y = rotY;
    group.add(sh);
  }

  const floorY = 0.011;
  // 东西节庆石拱门坊 4 座大石柱
  [[-22.8, -2.7], [-22.8, 2.9], [22.8, -2.7], [22.8, 2.9]].forEach(([ax, az]) => {
    addShadow(ax, floorY, az, 1.75, 1.85, 0.44, 'rect');
  });
  // 10 盏既有铁艺灯柱（与精修后独立安全点位精确对齐）
  [
    [-14.70, -2.55], [-11.45, -2.65], [-3.66, -7.55], [4.46, -7.55], [21.05, -7.55],
    [-18.95, 2.90], [-12.95, 3.00], [9.55, 3.00], [17.00, 2.95], [19.50, 2.95],
  ].forEach(([lx, lz]) => addShadow(lx, floorY, lz, 1.12, 1.12, 0.38, 'oval'));
  // 东西远翼铁艺承缆拱架 4 座石墩
  [[-20.10, -3.05], [-20.10, 3.35], [20.80, -3.05], [20.80, 3.35]].forEach(([gx, gz]) => {
    addShadow(gx, floorY, gz, 0.92, 0.92, 0.36, 'rect');
  });
  // 4 棵广场高挑枫丹行道树八角雪瓷树池（精确对齐拉离北墙 >= 3.0m 后的树池坐标）
  [[-26.80, -5.60], [-7.50, -5.42], [7.60, -5.45], [26.80, -5.55]].forEach(([tx, tz]) => {
    addShadow(tx, floorY, tz, 2.24, 2.14, 0.42, 'oval');
  });
  // 西侧《星夜蜜糖屋》摊体与木桶
  addShadow(-17.45, floorY, -4.32, 4.95, 2.65, 0.44, 'rect');
  addShadow(-15.59, floorY, -4.87, 0.88, 0.88, 0.36, 'oval');
  // 紫蓝星空占星帐篷与占星圆桌（同步至 -12.85, -6.05）
  addShadow(-12.85, floorY, -6.05, 4.55, 4.55, 0.42, 'oval');
  addShadow(-12.85, floorY, -5.09, 2.15, 2.15, 0.40, 'oval');
  // 祈愿天灯制作桌（同步至 -5.45, -2.95, ry = 0.28）
  addShadow(-5.45, floorY, -2.95, 2.65, 1.40, 0.36, 'rect', 0.28);
  // 中央日晷喷泉圆润大基座外圈
  addShadow(0.4, floorY, -4.2, 8.95, 8.95, 0.38, 'oval');
  // 东侧飞舟登舟高台（同步至 16.65, -6.00；控台坐落于 tier2 顶面，已清除多余地面影）
  addShadow(16.65, floorY, -6.00, 7.50, 5.65, 0.42, 'rect');
  // 东侧礼宾红毯 8 根黄铜礼柱（抬至 0.025 高于红毯 0.022）
  for (let i = 0; i < 4; i++) {
    const sx = 14.2 + i * 2.55;
    addShadow(sx, 0.025, -2.48, 0.46, 0.46, 0.34, 'oval');
    addShadow(sx, 0.025, -0.12, 0.46, 0.46, 0.34, 'oval');
  }
  // 东西前景分段白石矮护栏底部接触阴影（精准匹配 z = 4.30 分段护栏）
  addShadow(-20.28, floorY, 4.30, 2.75, 0.68, 0.34, 'rect');
  addShadow(-14.72, floorY, 4.30, 2.75, 0.68, 0.34, 'rect');
  addShadow(15.32, floorY, 4.30, 2.95, 0.68, 0.34, 'rect');
  addShadow(20.78, floorY, 4.30, 2.35, 0.68, 0.34, 'rect');

  /* ==========================================================================
   * 【四】R7 广场中高空细腻星辉光尘（H.createSunbeamDustMotes，尺寸缩小 ~45% 并降透抬高，严禁糊挡塔罗桌与甜品摊！）
   * ========================================================================== */
  const dustConfigs = [
    // 中央星盘与日晷喷泉高空（香槟金 + 冰蓝星辉）
    {
      x: 0.4, y: 3.95, z: -3.25, rz: 0.08,
      opts: { count: 76, width: 10.2, height: 5.2, depth: 4.8, colors: [0xffe9a8, 0xfff8e2, 0x7dd3fc, 0xbae6fd], size: 12, opacity: 0.44, speed: 0.32, seed: 801 },
    },
    // 西夜市占星帐篷与祈愿桌上空（暖金 + 淡紫星辉，避开前景低空）
    {
      x: -10.8, y: 3.85, z: -3.45, rz: -0.10,
      opts: { count: 56, width: 10.6, height: 4.6, depth: 4.2, colors: [0xffd888, 0xffe9b8, 0xc4b5fd, 0xfecdd3], size: 11, opacity: 0.40, speed: 0.30, seed: 802 },
    },
    // 中东星糖甜点摊上空（香槟金 + 冰青星露，避开甜品柜台）
    {
      x: 7.2, y: 3.75, z: -3.15, rz: 0.12,
      opts: { count: 52, width: 6.8, height: 4.4, depth: 4.0, colors: [0xffe9a8, 0xbae6fd, 0x7dd3fc, 0xfef08a], size: 11, opacity: 0.40, speed: 0.28, seed: 803 },
    },
    // 东侧浮空魔导飞舟蓝晶光场周边（星辉冰蓝 + 鎏金星屑）
    {
      x: 15.0, y: 4.25, z: -4.25, rz: -0.12,
      opts: { count: 64, width: 9.2, height: 5.4, depth: 4.6, colors: [0x7dd3fc, 0xe0f2fe, 0xffe9a8, 0x93c5fd], size: 12, opacity: 0.45, speed: 0.34, seed: 804 },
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
   * 【五】逐帧实时更新 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.30;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;
    const festGlow = 0.48 + dusk * 0.56 + night * 0.92;

    // 1. 前景低垂星灯笼随风轻摆与烛火呼吸（零 PointLight，灯笼玻璃 <= 0.85，光晕 <= 0.55）
    fgLanternWarmMat.emissiveIntensity = Math.min(0.85, 0.48 + festGlow * 0.20 + lightning * 0.12 + Math.sin(elapsed * 3.1) * 0.05);
    fgLanternIceMat.emissiveIntensity = Math.min(0.85, 0.45 + festGlow * 0.20 + lightning * 0.12 + Math.cos(elapsed * 2.7) * 0.05);

    const lanAmp = 0.045 + wind * 0.11;
    for (let i = 0; i < hangingLanterns.length; i++) {
      const hl = hangingLanterns[i];
      hl.grp.rotation.z = Math.sin(elapsed * (1.7 + wind * 1.8) + hl.phase) * lanAmp;
      hl.grp.rotation.x = Math.cos(elapsed * 1.25 + hl.phase) * lanAmp * 0.55;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + hl.phase);
      hl.haloMat.opacity = Math.min(0.55, (0.20 + festGlow * 0.18 + lightning * 0.10) * breath);
      const sc = 1.45 + 0.18 * breath;
      hl.halo.scale.set(sc, sc, 1);
    }

    // 2. 皇家蓝镶金三角彩旗串随微风波动
    const flagAmp = 0.08 + wind * 0.24;
    for (let i = 0; i < pennantSwingers.length; i++) {
      const ps = pennantSwingers[i];
      ps.grp.rotation.x = Math.sin(elapsed * (2.6 + wind * 3.0) + ps.phase) * flagAmp;
      ps.grp.rotation.z = Math.cos(elapsed * 1.9 + ps.phase) * flagAmp * 0.42;
    }

    // 3. 花箱三层花灌、翻沿垂花枝蔓、拱肩紫藤/冰花与高角花枝随风轻曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const vineAmp = 0.020 + wind * 0.042;
    for (let i = 0; i < planterVineSwayers.length; i++) {
      const pv = planterVineSwayers[i];
      pv.pivot.rotation.z = Math.sin(elapsed * (1.85 + wind * 1.9) + pv.phase) * vineAmp;
      pv.pivot.rotation.x = Math.cos(elapsed * 1.35 + pv.phase) * vineAmp * 0.55;
    }
    const boughAmp = 0.015 + wind * 0.032;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.15 + wind * 1.35) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.85 + bs.seed) * boughAmp * 0.42;
    }

    // 4. 10 面皇家蓝星金纹章长幅挂旗随风拂动
    const bannerStrength = 0.46 + wind * 1.45;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 5. 4 处湿石星光倒影浅水镜天气门控：晴天（rainIntensity < 0.05）严格隐藏，仅雨天淡入并联动星漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    const weatherStr = String(safeEnv.weather || '').toLowerCase();
    const isWet = weatherStr !== 'clear' && rain >= 0.05;
    const wetBlend = isWet ? Math.min(1, (rain - 0.04) / 0.46) : 0;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = isWet;
      pe.glint.visible = isWet;
      if (!isWet) {
        if (pe.puddle.material) pe.puddle.material.opacity = 0;
        if (pe.dampRimMat) pe.dampRimMat.opacity = 0;
        pe.glintMat.opacity = 0;
        continue;
      }
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.56, pe.baseOp * (0.82 + rain * 0.28 + night * 0.08) * wetBlend);
      }
      if (pe.dampRimMat) {
        pe.dampRimMat.opacity = (0.10 + rain * 0.08) * wetBlend;
      }
      const shimmer = 0.84 + 0.16 * Math.sin(elapsed * 2.5 + pe.phase);
      pe.glintMat.opacity = Math.min(0.28, (0.09 + festGlow * 0.10 + rain * 0.08) * shimmer * wetBlend);

      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 6. 中景漂浮上升的祈愿星火与暖金星辉光尘
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }

    // 7. 哥特拱券更新
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedLowPolyNodes.length; i++) {
      try {
        maskedLowPolyNodes[i].obj.visible = maskedLowPolyNodes[i].prevVisible;
      } catch (_) {}
    }
    maskedLowPolyNodes.length = 0;
    foliageAnimators.length = 0;
    planterVineSwayers.length = 0;
    boughSwayers.length = 0;
    pennantSwingers.length = 0;
    hangingLanterns.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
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
 * js/world3d/layers/star_festival_plaza/props.js
 * 王都 · 星辰祭夜市广场（star_festival_plaza）— 英雄级细致物品景与故事微交互层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、tracker 全量释放契约：
 *   1. 英雄道具组 A【星辰祭限定甜点星糖摊 @ (+5.65, -2.55)】：
 *      蓝白金条纹布艺低矮摊篷 + H.createTeaServiceSet（热苹果红茶与三层星辰塔点心架）
 *      + 3 只定制 LatheGeometry 晶莹玻璃星糖罐（内置冰蓝/淡金/蔷薇多面体星糖）
 *      + 手绘 CanvasTexture《星辰祭限定甜点菜单》人字黑板立牌 + 全员接触阴影
 *   2. 英雄道具组 B【雪瓷雕花许愿灯座与近景升空祈愿浮灯群 @ (-2.25, +2.22)】：
 *      定制 LatheGeometry 雕花雪瓷石座 + 许愿签木案（H.createDetailedBookstack 祈愿名录、青瓷墨水瓶与羽毛笔）
 *      + 8 盏近景定制 LatheGeometry 多面星芒纸灯笼（暖琥珀烛芯微光，优雅缓升回环，零 PointLight）
 *   3. 英雄道具组 C【星辰祭星穹画廊架 @ (-6.38, -2.28) + 4 盏车床雕花节庆路灯 + 雪瓷星花槽 + 地面星彩落瓣与金纸屑】：
 *      H.createOrnateFramePainting(subject:'starry') + 手绘节庆铭牌告示 + 4 盏 H.createCarvedLanternPost(withLight:false)
 *   4. R8 新增 3 处克制西幻轻小说口吻 [E] 微交互（每处 4 条轮播台词，与既有 5 交互/4 出口/2 NPC 均相距 >= 2.43m）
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

/** 蓝白金条纹星纹摊篷布艺 CanvasTexture（交由 tracker.tex 释放） */
function createStarCanopyTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1658eb' : '#f5f9ff';
    ctx.fillRect(i * sw, 0, sw, 256);
    // 细腻织布竖纹与淡金细丝
    ctx.fillStyle = i % 2 === 0 ? 'rgba(240, 207, 123, 0.28)' : 'rgba(22, 88, 235, 0.08)';
    ctx.fillRect(i * sw + 2, 0, 3, 256);
  }
  // 底部皇家星金滚边与小四角星纹
  ctx.fillStyle = '#e8c468';
  ctx.fillRect(0, 212, 256, 10);
  ctx.fillStyle = '#172554';
  ctx.fillRect(0, 222, 256, 34);
  ctx.fillStyle = '#fde68a';
  for (let i = 0; i < 8; i++) {
    const sx = i * 32 + 16;
    const sy = 239;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 7);
    ctx.lineTo(sx + 2.5, sy - 2.5);
    ctx.lineTo(sx + 7, sy);
    ctx.lineTo(sx + 2.5, sy + 2.5);
    ctx.lineTo(sx, sy + 7);
    ctx.lineTo(sx - 2.5, sy + 2.5);
    ctx.lineTo(sx - 7, sy);
    ctx.lineTo(sx - 2.5, sy - 2.5);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 《王都星辰祭星图与枫丹风花体仪程画》高精画廊右侧展板 CanvasTexture（严格零文字，调用 H.drawFantasyScript / H.drawFantasyGlyphBlock） */
function createFestivalPlaqueTex(THREE, tracker, H) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 淡金羊皮纸暖底
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f8f2e4');
  bg.addColorStop(1, '#e8dcc4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 皇家深蓝纹章抬头
  const hdr = ctx.createLinearGradient(0, 0, 384, 152);
  hdr.addColorStop(0, '#0f1f4d');
  hdr.addColorStop(0.5, '#1658eb');
  hdr.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = hdr;
  ctx.fillRect(14, 14, 356, 144);

  ctx.strokeStyle = '#e6c36c';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 356, 484);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, 340, 128);

  // 王都星辰祭八芒星徽
  const cx = 192;
  const cy = 72;
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 38 : 22;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();

  // 抬头底部：提瓦特/枫丹风鎏金花体星辰祭题铭
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 192, 132, 304, {
      size: 14,
      color: '#fef9c3',
      accentColor: '#e6c36c',
      align: 'center',
      seed: 5601,
      density: 0.78,
      withFlourish: true,
      glowColor: '#fde68a',
    });
  }

  // 中上部：星夜天穹星盘圆图与星座连线（零文字）
  const chartGrad = ctx.createLinearGradient(30, 170, 30, 268);
  chartGrad.addColorStop(0, '#0f1d45');
  chartGrad.addColorStop(0.65, '#1e3a8a');
  chartGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = chartGrad;
  ctx.fillRect(30, 170, 324, 98);
  ctx.strokeStyle = '#e6c36c';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(30, 170, 324, 98);

  const scx = 192;
  const scy = 219;
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.78)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(scx, scy, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.65)';
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.arc(scx, scy, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const starPts = [[72, 206], [114, 188], [154, 218], [192, 198], [234, 220], [276, 192], [316, 214]];
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < starPts.length; i++) {
    if (i === 0) ctx.moveTo(starPts[i][0], starPts[i][1]);
    else ctx.lineTo(starPts[i][0], starPts[i][1]);
  }
  ctx.stroke();
  for (let i = 0; i < starPts.length; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#fde68a' : '#e0f2fe';
    ctx.beginPath();
    ctx.arc(starPts[i][0], starPts[i][1], i === 3 ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 中下部：枫丹风异世界花体星辰祭仪程铭文块
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 34, 278, 316, 80, {
      size: 11,
      lineHeight: 19,
      lines: 2,
      color: '#334155',
      titleColor: '#1e293b',
      accentColor: '#1658eb',
      seed: 5611,
      withHeader: true,
      withDivider: true,
      withInitialCrest: false,
      withWaxSeal: false,
    });
  }

  // 右下角斜贴一张圣阿斯拉工坊手绘星图飞舟小纸签 + 提瓦特花体附注 + 蓝色火漆蜡印（严零文字）
  ctx.save();
  ctx.translate(206, 420);
  ctx.rotate(-0.055);
  ctx.fillStyle = '#fffdf8';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 7;
  ctx.fillRect(-138, -54, 276, 108);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#c9b796';
  ctx.lineWidth = 2;
  ctx.strokeRect(-138, -54, 276, 108);

  // 蓝色蜡印钉
  ctx.fillStyle = '#1658eb';
  ctx.beginPath();
  ctx.arc(0, -42, 7, 0, Math.PI * 2);
  ctx.fill();

  // 左侧微型双桅浮空飞舟线稿
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-114, 12);
  ctx.quadraticCurveTo(-78, 30, -42, 12);
  ctx.lineTo(-52, 2);
  ctx.lineTo(-104, 2);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-86, 2); ctx.lineTo(-86, -24); ctx.lineTo(-66, -8); ctx.closePath();
  ctx.moveTo(-66, 2); ctx.lineTo(-66, -16); ctx.lineTo(-50, -4); ctx.closePath();
  ctx.stroke();

  // 右侧提瓦特花体小便笺与星辉蓝色蜡封
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, -32, -32, 158, 80, {
      size: 9.5,
      lineHeight: 15,
      lines: 3,
      color: '#475569',
      titleColor: '#1e3a8a',
      accentColor: '#c9a145',
      seed: 5629,
      withHeader: true,
      withDivider: true,
      withWaxSeal: true,
      sealColor: '#1658eb',
    });
  } else {
    ctx.fillStyle = '#1658eb';
    ctx.beginPath();
    ctx.arc(100, 18, 17, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 王都星辰祭夜市广场细致物品景与故事微交互层入口
 */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'star_festival_plaza_props_layer';
  const rng = makeSeededRng(2026125);

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全帧内延迟事件队列（由 update 推进，dispose 清空，零野生 setTimeout）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 worldTex PBR 凹凸与粗糙度贴图（仅引用，严禁放入 tracker.tex；无 document 环境安全兜底）
  const hasDom = typeof document !== 'undefined' && typeof document.createElement === 'function';
  function safeTex(fn) {
    if (!hasDom) return null;
    try { return fn() || null; } catch (_) { return null; }
  }
  const woodBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);
  const woodRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.wood);
  const ironBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const ironRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const glowDiscTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  const darkPlankMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && cloneTex(worldTex.woodPlanks('dark').map, 1.5, 1.5));
  const warmPlankMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5));

  const walnutOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3121,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x825739,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fe,
    roughness: 0.20,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  }));

  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.42,
    metalness: 0.16,
  }));

  const slateEaveMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x243b68,
    roughness: 0.54,
    metalness: 0.16,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2534,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughnessMap: ironRough,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c36c,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const clearGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4fbff,
    roughness: 0.03,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }));

  const rainWetMats = [walnutOakMat, honeyOakMat, slateEaveMat];
  const baseRoughness = [0.72, 0.68, 0.54];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];

  /* ==========================================================================
   * 【一】英雄道具组 A：星辰祭限定皇家丝绒甜点星糖亭（广场中东 x = +11.20, z = -3.55，距右蓝霜树冠 >= 0.69m、距飞舟码头 >= 0.52m！）
   *      方案 B H.createRoyalVelvetPavilion（patisserie / 0x1642a8 / 0xe4c77b）
   *      + 前置枫丹精雕雪瓷蓝金星糖茶席展示柜（H.createTeaServiceSet + 3 只定制 LatheGeometry 晶莹星糖罐）
   * ========================================================================== */
  const medievalStalls = [];
  const boothSignSwingers = [];
  const boothValanceSwingers = [];
  const boothElixirMats = [];

  const candyStallGroup = new THREE.Group();
  candyStallGroup.name = 'star_festival_starcandy_stall';
  candyStallGroup.position.set(11.40, 0, -3.55);
  candyStallGroup.rotation.y = -0.02;
  group.add(candyStallGroup);

  const patisseriePavilion = H.createRoyalVelvetPavilion(tracker, {
    width: 2.20,
    depth: 1.38,
    height: 2.96,
    canopyColor: 0x1642a8,
    trimColor: 0xe4c77b,
    waresType: 'patisserie',
    withLight: false,
  });
  patisseriePavilion.name = 'star_plaza_patisserie_pavilion';
  candyStallGroup.add(patisseriePavilion);
  medievalStalls.push(patisseriePavilion);

  // 前置枫丹雪瓷蓝金星糖茶席展示柜（高 0.84m 人体尺度 + 阶梯雪瓷基座 + 雕花壁柱 + 双皇家蓝鎏金星徽饰板，彻底淘汰死黑木盒！）
  const teaTablePlinth0 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.06, 0.58)), porcelainMat);
  teaTablePlinth0.position.set(0, 0.03, 0.84);
  const teaTablePlinth1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.05, 0.52)), porcelainMat);
  teaTablePlinth1.position.set(0, 0.085, 0.84);
  const teaTableBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 0.67, 0.46)), walnutOakMat);
  teaTableBody.position.set(0, 0.445, 0.84);
  teaTableBody.castShadow = true;
  teaTableBody.receiveShadow = true;
  const teaTableTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.068, 0.56)), porcelainMat);
  teaTableTop.position.set(0, 0.815, 0.84);
  teaTableTop.receiveShadow = true;
  const teaTableRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.06, 0.024, 0.58)), brassMat);
  teaTableRim.position.set(0, 0.778, 0.84);
  const teaTableBaseGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.020, 0.54)), brassMat);
  teaTableBaseGold.position.set(0, 0.115, 0.84);
  candyStallGroup.add(teaTablePlinth0, teaTablePlinth1, teaTableBody, teaTableTop, teaTableRim, teaTableBaseGold);
  // 正面雪瓷雕花三壁柱 + 双蓝金八芒星饰板
  [-0.90, 0.0, 0.90].forEach((px) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.67, 0.50)), porcelainMat);
    pil.position.set(px, 0.445, 0.84);
    const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.032, 0.53)), brassMat);
    pCap.position.set(px, 0.76, 0.84);
    candyStallGroup.add(pil, pCap);
  });
  [-0.45, 0.45].forEach((mx) => {
    const pGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.42, 0.022)), brassMat);
    pGold.position.set(mx, 0.45, 1.076);
    const pBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.34, 0.028)), royalBlueMat);
    pBlue.position.set(mx, 0.45, 1.080);
    const pStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.056, 0)), brassMat);
    pStar.scale.set(1.0, 1.0, 0.34);
    pStar.position.set(mx, 0.45, 1.098);
    candyStallGroup.add(pGold, pBlue, pStar);
  });

  // 兼容动画变量引用（零条纹帘，复用主亭自带六角鎏金马车灯）
  const stallValancePivot = new THREE.Group();
  const miniStallBulbMat = (patisseriePavilion.lanterns && patisseriePavilion.lanterns[0] && patisseriePavilion.lanterns[0].coreMat)
    || tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff7da,
      emissive: new THREE.Color(0xffca62),
      emissiveIntensity: 0.78,
      roughness: 0.18,
    }));

  // 3. 热苹果红茶与三层星辰塔点心架（H.createTeaServiceSet，置星糖茶席左侧 y=0.85 严格接地台面）
  const stallTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.90,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe8c468,
    accentBlue: 0x1658eb,
  });
  stallTeaSet.position.set(-0.46, 0.85, 0.84);
  stallTeaSet.rotation.y = 0.18;
  candyStallGroup.add(stallTeaSet);

  // 4. 3 只定制 LatheGeometry 高光晶莹玻璃星糖罐（冰蓝 / 淡金 / 蔷薇多面体星糖 + 黄铜锁扣与高光玻璃颈环）
  const jarProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.130, 0.03),
    new THREE.Vector2(0.138, 0.16),
    new THREE.Vector2(0.120, 0.23),
    new THREE.Vector2(0.082, 0.265),
    new THREE.Vector2(0.090, 0.295),
    new THREE.Vector2(0.078, 0.308),
  ];
  const jarGlassGeo = tracker.geo(new THREE.LatheGeometry(jarProfile, 22));
  const jarLidProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.096, 0.0),
    new THREE.Vector2(0.094, 0.026),
    new THREE.Vector2(0.044, 0.054),
    new THREE.Vector2(0.024, 0.076),
    new THREE.Vector2(0.002, 0.084),
  ];
  const jarLidGeo = tracker.geo(new THREE.LatheGeometry(jarLidProfile, 18));
  const candyPieceGeo = tracker.geo(new THREE.OctahedronGeometry(0.027, 0));
  const jarHighlightMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }));

  const candyJarSpecs = [
    { x: 0.26, z: 0.81, sc: 1.00, col: 0x7dd3fc, em: 0x38bdf8, ribbon: 0x1658eb }, // 冰蓝薄荷星糖
    { x: 0.54, z: 0.88, sc: 0.90, col: 0xfef08a, em: 0xf59e0b, ribbon: 0xe6c36c }, // 淡金蜂蜜星糖
    { x: 0.78, z: 0.79, sc: 0.85, col: 0xf9a8d4, em: 0xf472b6, ribbon: 0x9f1239 }, // 蔷薇莓果星糖
  ];
  const candyGlowMats = [];

  for (let j = 0; j < candyJarSpecs.length; j++) {
    const js = candyJarSpecs[j];
    const jg = new THREE.Group();
    jg.position.set(js.x, 0.85, js.z);
    jg.scale.setScalar(js.sc);

    const coaster = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.134, 0.140, 0.014, 18)), brassMat);
    coaster.position.y = 0.007;
    jg.add(coaster);

    const cMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: js.col,
      emissive: new THREE.Color(js.em),
      emissiveIntensity: 0.68,
      roughness: 0.10,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      flatShading: true,
    }));
    candyGlowMats.push(cMat);

    for (let k = 0; k < 15; k++) {
      const layer = Math.floor(k / 5);
      const a = (k % 5) * (Math.PI * 2 / 5) + layer * 0.7;
      const rad = (k % 5 === 0 && layer > 0) ? 0.015 : (0.042 + (k % 3) * 0.018);
      const piece = new THREE.Mesh(candyPieceGeo, cMat);
      piece.position.set(Math.cos(a) * rad, 0.044 + layer * 0.056 + (k % 2) * 0.014, Math.sin(a) * rad);
      piece.rotation.set(k * 0.6, k * 1.1, k * 0.4);
      piece.scale.set(1.0, 0.82 + (k % 3) * 0.18, 1.0);
      jg.add(piece);
    }

    const jarWall = new THREE.Mesh(jarGlassGeo, clearGlassMat);
    jarWall.position.y = 0.014;
    // 晶莹玻璃竖向高光折射条与底部亮环
    const jarSpecArc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.136, 0.132, 0.16, 10, 1, true, 0.25, 0.35)), jarHighlightMat);
    jarSpecArc.position.y = 0.135;
    const jarLid = new THREE.Mesh(jarLidGeo, brassMat);
    jarLid.position.y = 0.308;
    const claspRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.007, 6, 18)), brassMat);
    claspRing.rotation.x = Math.PI * 0.5;
    claspRing.position.y = 0.302;
    const ribbon = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.088, 0.010, 6, 18)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: js.ribbon, roughness: 0.50 }))
    );
    ribbon.rotation.x = Math.PI * 0.5;
    ribbon.position.y = 0.272;
    jg.add(jarWall, jarSpecArc, jarLid, claspRing, ribbon);

    candyStallGroup.add(jg);
  }

  // 5. 手绘人字黑板菜单立牌已按全局无字无牌规范彻底移除（保留甜点华盖亭、星糖茶席、3 只星糖罐与 [E] 交互）

  /* ==========================================================================
   * 【一B】东西两翼中世纪 B+C 精品店铺升级（彻底消灭全部旧条纹小摊与邻物穿模！）
   *        - 西翼花束摊：方案 C H.createArtisanWagonStall（x = -21.35, z = -5.85，距西蓝霜树/西门坊/西铁拱均 >= 1.1m！）
   *        - 东翼星辉占星亭：方案 B H.createRoyalVelvetPavilion（x = +21.65, z = -5.65，距码头/东铁拱/东樱树均留足净空！）
   * ========================================================================== */
  // 西翼花束车摊（方案 C 旅商双轮原麻木车花摊 + 旁侧鲜花桶点缀，距西蓝霜树与路灯均零穿模）
  const floristBooth = H.createArtisanWagonStall(tracker, {
    width: 2.15,
    depth: 1.32,
    tarpColor: 0xeae0cc,
    accentColor: 0x1b5e43,
    waresType: 'florist',
    withLight: false,
  });
  floristBooth.name = 'star_festival_florist_stall';
  floristBooth.position.set(-21.50, 0, -5.95);
  floristBooth.rotation.y = 0.04;
  group.add(floristBooth);
  medievalStalls.push(floristBooth);

  // 马车左侧净空地面点缀一只落地玫瑰花桶（严密 y=0 接地）
  const sideBucket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.13, 0.34, 12)), honeyOakMat);
  sideBucket.position.set(-1.42, 0.17, 0.35);
  const sideBucketHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.010, 6, 14)), brassMat);
  sideBucketHoop.rotation.x = Math.PI * 0.5;
  sideBucketHoop.position.set(-1.42, 0.26, 0.35);
  const sideBouquet = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'rose',
    width: 0.44,
    height: 0.42,
    depth: 0.44,
    layers: 5,
    seed: 811,
    swayAmp: 0.04,
    withShadow: false,
  });
  sideBouquet.position.set(-1.42, 0.32, 0.35);
  floristBooth.add(sideBucket, sideBucketHoop, sideBouquet);
  foliageItems.push(sideBouquet);

  // 东翼星辉占星亭（方案 B 深午夜蓝丝绒雪瓷亭，移至 21.75, -5.65 彻底脱离飞舟码头、东铁拱与东樱树！）
  const fortuneBooth = H.createRoyalVelvetPavilion(tracker, {
    width: 2.12,
    depth: 1.36,
    height: 2.94,
    canopyColor: 0x24306e,
    trimColor: 0xe4c77b,
    waresType: 'fortune',
    withLight: false,
  });
  fortuneBooth.name = 'star_festival_apothecary_stall';
  fortuneBooth.position.set(21.75, 0, -5.65);
  fortuneBooth.rotation.y = -0.04;
  group.add(fortuneBooth);
  medievalStalls.push(fortuneBooth);

  /* ==========================================================================
   * 【二】英雄道具组 B：雪瓷雕花许愿灯座与近景升空祈愿浮灯群
   *      - 典雅雪瓷八角阶梯基座许愿石座 @ (-7.05, +3.50)（补齐 4 支鎏金卷草承托臂）
   *      - 精准校准 0.78m 成人书写尺度许愿签木案 @ (-5.65, +3.30)（补齐横撑与黄铜脚套）
   * ========================================================================== */
  const wishPedestalGroup = new THREE.Group();
  wishPedestalGroup.name = 'star_festival_wish_pedestal';
  wishPedestalGroup.position.set(-7.05, 0, 3.50);
  wishPedestalGroup.rotation.y = 0.20;
  group.add(wishPedestalGroup);

  // 1. 端庄雪瓷雕花两阶八角底座 + 柱身石座 + 4 支黄铜卷草托臂（高 0.98m）
  const pedPlinthBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.52, 0.56, 0.08, 8)), porcelainMat);
  pedPlinthBase.position.y = 0.04;
  pedPlinthBase.receiveShadow = true;
  const pedPlinthOct = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.44, 0.48, 0.12, 8)), porcelainMat);
  pedPlinthOct.position.y = 0.13;
  pedPlinthOct.receiveShadow = true;
  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.14),
    new THREE.Vector2(0.40, 0.14),
    new THREE.Vector2(0.36, 0.22),
    new THREE.Vector2(0.28, 0.30),
    new THREE.Vector2(0.24, 0.64),
    new THREE.Vector2(0.30, 0.78),
    new THREE.Vector2(0.44, 0.88),
    new THREE.Vector2(0.43, 0.97),
    new THREE.Vector2(0.35, 0.99),
    new THREE.Vector2(0.28, 0.94),
    new THREE.Vector2(0.002, 0.93),
  ];
  const pedestalMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedestalProfile, 24)), porcelainMat);
  pedestalMesh.castShadow = true;
  pedestalMesh.receiveShadow = true;

  const pedBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.41, 0.020, 8, 28)), brassMat);
  pedBaseRing.rotation.x = Math.PI * 0.5;
  pedBaseRing.position.y = 0.19;
  const pedWaistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.255, 0.018, 8, 28)), royalBlueMat);
  pedWaistRing.rotation.x = Math.PI * 0.5;
  pedWaistRing.position.y = 0.56;
  const pedTopRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.435, 0.018, 8, 28)), brassMat);
  pedTopRing.rotation.x = Math.PI * 0.5;
  pedTopRing.position.y = 0.94;
  // 4 支精致黄铜托臂衔接柱腰与灯盘
  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
    const bc = Math.cos(ba), bs = Math.sin(ba);
    const scCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bc * 0.25, 0.60, bs * 0.25),
      new THREE.Vector3(bc * 0.37, 0.72, bs * 0.37),
      new THREE.Vector3(bc * 0.41, 0.88, bs * 0.41),
    ]);
    const scMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scCurve, 10, 0.014, 6, false)), brassMat);
    wishPedestalGroup.add(scMesh);
  }

  const pedGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffd166,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pedGlowDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.35, 24)), pedGlowMat);
  pedGlowDisc.rotation.x = -Math.PI * 0.5;
  pedGlowDisc.position.y = 0.955;

  const wishPulseRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const wishPulseRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.40, 0.52, 32)), wishPulseRingMat);
  wishPulseRing.rotation.x = -Math.PI * 0.5;
  wishPulseRing.position.y = 0.99;

  wishPedestalGroup.add(
    pedPlinthBase,
    pedPlinthOct,
    pedestalMesh,
    pedBaseRing,
    pedWaistRing,
    pedTopRing,
    pedGlowDisc,
    wishPulseRing,
    H.createContactShadowDecal(tracker, { width: 1.32, depth: 1.32, opacity: 0.42 })
  );

  // 2. 紧邻石座的真实人体书写尺度 0.78m 许愿签木案（相对 1.65m 希尔维亚精准校准，补齐底部横撑、黄铜脚套与四桌脚接触暗影）
  const slipTableGroup = new THREE.Group();
  slipTableGroup.name = 'star_festival_slip_table';
  slipTableGroup.position.set(-5.65, 0, 3.30);
  slipTableGroup.rotation.y = -0.08;
  group.add(slipTableGroup);

  const slipTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.058, 0.64)), honeyOakMat);
  slipTop.position.y = 0.785;
  slipTop.castShadow = true;
  slipTop.receiveShadow = true;
  const slipApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.00, 0.095, 0.52)), walnutOakMat);
  slipApron.position.y = 0.715;
  const slipRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.018, 0.66)), brassMat);
  slipRim.position.y = 0.758;
  const slipStretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.032, 0.040)), walnutOakMat);
  slipStretcher.position.set(0, 0.20, 0);
  [-0.46, 0.46].forEach((sx) => {
    const sSide = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.032, 0.48)), walnutOakMat);
    sSide.position.set(sx, 0.20, 0);
    slipTableGroup.add(sSide);
  });
  [[-0.46, -0.24], [0.46, -0.24], [-0.46, 0.24], [0.46, 0.24]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.024, 0.75, 10)), walnutOakMat);
    leg.position.set(lx, 0.375, lz);
    const sabot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.032, 0.055, 10)), brassMat);
    sabot.position.set(lx, 0.028, lz);
    const legSh = H.createContactShadowDecal(tracker, { width: 0.24, depth: 0.24, opacity: 0.54, y: 0.012, color: 0x050914 });
    legSh.position.set(lx, 0.012, lz);
    slipTableGroup.add(leg, sabot, legSh);
  });
  slipTableGroup.add(
    slipTop,
    slipApron,
    slipRim,
    slipStretcher,
    H.createContactShadowDecal(tracker, { width: 1.30, depth: 0.88, opacity: 0.38, shape: 'rect' })
  );

  // 祈愿名录精装书堆（H.createDetailedBookstack，贴合 0.815m 案面）
  const wishBookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.82,
    seed: 29,
    withShadow: true,
  });
  wishBookstack.position.set(-0.18, 0.816, -0.02);
  wishBookstack.rotation.y = 0.12;
  slipTableGroup.add(wishBookstack);

  // 青瓷 LatheGeometry 墨水瓶 + 黄铜羽毛笔
  const inkProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.052, 0.046),
    new THREE.Vector2(0.024, 0.072),
    new THREE.Vector2(0.028, 0.094),
    new THREE.Vector2(0.020, 0.098),
  ];
  const inkBottle = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(inkProfile, 14)), royalBlueMat);
  inkBottle.position.set(0.34, 0.814, 0.07);
  const inkCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.0045, 6, 14)), brassMat);
  inkCollar.rotation.x = Math.PI * 0.5;
  inkCollar.position.set(0.34, 0.897, 0.07);

  const quillGroup = new THREE.Group();
  quillGroup.position.set(0.34, 0.891, 0.07);
  quillGroup.rotation.set(0.22, 0.35, -0.32);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0065, 0.28, 6)), brassMat);
  quillShaft.position.y = 0.12;
  const quillPlume = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.030, 0.20, 6)), porcelainMat);
  quillPlume.scale.set(0.42, 1.0, 1.35);
  quillPlume.position.y = 0.21;
  quillGroup.add(quillShaft, quillPlume);

  // 案面一叠金边祈愿纸签
  const slipPaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.84 }));
  for (let s = 0; s < 3; s++) {
    const slip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.007, 0.075)), slipPaperMat);
    slip.position.set(0.28 + s * 0.016, 0.818 + s * 0.007, -0.15 + s * 0.01);
    slip.rotation.y = 0.12 - s * 0.16;
    slipTableGroup.add(slip);
  }
  slipTableGroup.add(inkBottle, inkCollar, quillGroup);

  // 3. 8 盏近景定制 LatheGeometry 多面星芒纸灯笼（暖琥珀烛芯微光，零 PointLight）
  const starLanternProfile = [
    new THREE.Vector2(0.002, -0.22),
    new THREE.Vector2(0.105, -0.22),
    new THREE.Vector2(0.155, -0.10),
    new THREE.Vector2(0.185, 0.04),
    new THREE.Vector2(0.162, 0.17),
    new THREE.Vector2(0.095, 0.25),
    new THREE.Vector2(0.002, 0.27),
  ];
  const nearLanternGeo = tracker.geo(new THREE.LatheGeometry(starLanternProfile, 8));
  const nearLanternRimGeo = tracker.geo(new THREE.TorusGeometry(0.112, 0.011, 6, 16));
  const nearLanternTopRimGeo = tracker.geo(new THREE.TorusGeometry(0.096, 0.009, 6, 16));
  const nearLanternRibGeo = tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.44, 5));
  const nearLanternFlameGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  const nearLanternTasselGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.016, 0.18, 6));
  const flameCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8dc }));

  const nearLanternSpecs = [
    // index 0：许愿石座专属预热待飞灯（跟随石座移至 (-7.05, 3.50)，互动时优雅跃升！）
    { x: -7.05, z: 3.50, yMin: 1.38, yMax: 11.8, isPedestalHero: true,  warm: true,  scale: 1.02, vy: 0.92 },
    // index 1..7：广场四周近中景优雅螺旋缓升回环星芒浮灯群（index 1/4 拉高并偏移至清朗空档，100% 脱离左右红蓝树冠包络！）
    { x: -10.35, z: -2.45, yMin: 5.8,  yMax: 12.6, isPedestalHero: false, warm: true,  scale: 0.96, vy: 0.44 },
    { x: -3.4,   z: -4.8,  yMin: 2.8,  yMax: 13.4, isPedestalHero: false, warm: true,  scale: 1.05, vy: 0.39 },
    { x: 3.6,    z: -4.4,  yMin: 2.6,  yMax: 13.0, isPedestalHero: false, warm: false, scale: 0.94, vy: 0.42 },
    { x: 8.6,    z: -2.8,  yMin: 5.4,  yMax: 12.8, isPedestalHero: false, warm: true,  scale: 0.98, vy: 0.46 },
    { x: -10.4, z: 1.9,  yMin: 2.6,  yMax: 12.2, isPedestalHero: false, warm: true,  scale: 0.90, vy: 0.41 },
    { x: 6.8,   z: 2.1,  yMin: 2.7,  yMax: 12.5, isPedestalHero: false, warm: true,  scale: 0.92, vy: 0.38 },
    { x: 11.2,  z: -5.2, yMin: 3.0,  yMax: 13.6, isPedestalHero: false, warm: false, scale: 1.02, vy: 0.43 },
  ];

  const floatingStarLanterns = [];
  for (let i = 0; i < nearLanternSpecs.length; i++) {
    const ns = nearLanternSpecs[i];
    const lg = new THREE.Group();

    const paperMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: ns.warm ? 0xfff3cc : 0xe8f6ff,
      emissive: new THREE.Color(ns.warm ? 0xffae3d : 0x60c8ff),
      emissiveIntensity: 0.78,
      roughness: 0.42,
      transparent: true,
      opacity: 0.94,
    }));
    const shell = new THREE.Mesh(nearLanternGeo, paperMat);
    const botRim = new THREE.Mesh(nearLanternRimGeo, brassMat);
    botRim.rotation.x = Math.PI * 0.5;
    botRim.position.y = -0.21;
    const topRim = new THREE.Mesh(nearLanternTopRimGeo, brassMat);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.position.y = 0.245;
    const flame = new THREE.Mesh(nearLanternFlameGeo, flameCoreMat);
    flame.position.y = -0.10;
    const tassel = new THREE.Mesh(nearLanternTasselGeo, brassMat);
    tassel.position.y = -0.32;

    lg.add(shell, botRim, topRim, flame, tassel);
    // 4 条精致黄铜外棱筋
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(nearLanternRibGeo, brassMat);
      rib.position.set(Math.cos(a) * 0.145, 0.02, Math.sin(a) * 0.145);
      lg.add(rib);
    }

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: ns.warm ? 0xffc052 : 0x7dd3fc,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.65, 1.65, 1);
    lg.add(halo);

    lg.scale.setScalar(ns.scale);
    group.add(lg);

    floatingStarLanterns.push({
      grp: lg,
      paperMat,
      haloMat,
      halo,
      flame,
      baseX: ns.x,
      baseZ: ns.z,
      yMin: ns.yMin,
      yMax: ns.yMax,
      y: ns.isPedestalHero ? ns.yMin : (ns.yMin + (i / nearLanternSpecs.length) * (ns.yMax - ns.yMin)),
      vy: ns.vy,
      scale: ns.scale,
      phase: i * 1.43 + 0.5,
      spiralR: ns.isPedestalHero ? 0.34 : (0.38 + (i % 3) * 0.16),
      isPedestalHero: ns.isPedestalHero,
      heroFlying: false,
      heroAge: 0,
    });
  }

  /* ==========================================================================
   * 【三】英雄道具组 C：星辰祭星穹画廊架（x = -9.35, z = -2.35，高 2.52m 严避左红枫树冠）
   *      + 4 盏车床雕花路灯（全部移出拱柱与花箱旁，加装雪瓷香槟金八角灯座）
   *      + 3 座阶梯基座雪瓷星花槽 + 2 座枫丹铁艺胡桃木长椅 + 地面星彩落瓣与金纸屑
   * ========================================================================== */
  const galleryGroup = new THREE.Group();
  galleryGroup.name = 'star_festival_starry_gallery';
  galleryGroup.position.set(-9.35, 0, -2.35);
  galleryGroup.rotation.y = 0.04;
  group.add(galleryGroup);

  galleryGroup.add(H.createContactShadowDecal(tracker, { width: 2.42, depth: 1.18, opacity: 0.45, shape: 'rect' }));

  // 左右雕花橡木立柱 + 两阶雪瓷柱础 + 锻铁斜撑托架
  [-0.96, 0.96].forEach((px) => {
    const plinth0 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.10, 0.34)), porcelainMat);
    plinth0.position.set(px, 0.05, 0);
    const plinth1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.14, 0.26)), porcelainMat);
    plinth1.position.set(px, 0.17, 0);
    const baseGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.026, 0.28)), brassMat);
    baseGold.position.set(px, 0.245, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.98, 0.12)), walnutOakMat);
    post.position.set(px, 1.24, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.045, 0.18)), brassMat);
    collar.position.set(px, 2.16, 0);
    // 顶部锻铁弧形斜撑角托
    const braceDir = px < 0 ? 1 : -1;
    const braceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px + braceDir * 0.05, 1.88, 0),
      new THREE.Vector3(px + braceDir * 0.14, 2.02, 0),
      new THREE.Vector3(px + braceDir * 0.28, 2.08, 0),
    ]);
    const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 8, 0.015, 6, false)), forgedIronMat);
    galleryGroup.add(plinth0, plinth1, baseGold, post, collar, brace);
  });

  // 展板背墙与防雨双坡青灰小檐（总高 2.52m 严密低于左红枫 2.77m 枝冠下沿！）
  const galBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 1.24, 0.085)), walnutOakMat);
  galBack.position.set(0, 1.38, 0);
  galBack.castShadow = true;
  const galLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.075, 0.20)), honeyOakMat);
  galLedge.position.set(0, 0.72, 0.04);
  const galBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.095, 0.22)), walnutOakMat);
  galBeam.position.set(0, 2.08, 0);

  const eaveFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.32, 0.072, 0.50)), slateEaveMat);
  eaveFront.position.set(0, 2.28, 0.17);
  eaveFront.rotation.x = 0.44;
  const eaveBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.32, 0.072, 0.46)), slateEaveMat);
  eaveBack.position.set(0, 2.28, -0.15);
  eaveBack.rotation.x = -0.44;
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.062, 0.082)), brassMat);
  eaveRidge.position.set(0, 2.41, 0.01);
  const ridgeStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.082, 0)), brassMat);
  ridgeStar.position.set(0, 2.53, 0.01);
  galleryGroup.add(galBack, galLedge, galBeam, eaveFront, eaveBack, eaveRidge, ridgeStar);

  // 左侧主画框：H.createOrnateFramePainting(subject: 'starry', withPointLight: false)
  const starryPainting = H.createOrnateFramePainting(tracker, {
    width: 1.06,
    height: 0.88,
    frameWidth: 0.085,
    subject: 'starry',
    seed: 9,
    frameColor: 0xe2bc62,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  starryPainting.position.set(-0.34, 1.38, 0.055);
  galleryGroup.add(starryPainting);

  // 右侧展区：手绘《王都星辰祭节庆铭牌与烟花时程》+ 画廊黄铜鹅颈射灯柔暖照亮星图与铭牌（零 PointLight）
  const plaqueTex = createFestivalPlaqueTex(THREE, tracker, H);
  const plaqueFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.90, 0.04)), brassMat);
  plaqueFrame.position.set(0.55, 1.38, 0.06);
  const plaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plaqueTex,
    emissiveMap: plaqueTex,
    emissive: new THREE.Color(0xffe6b8),
    emissiveIntensity: 0.22,
    roughness: 0.64,
    metalness: 0.04,
  }));
  const plaquePlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.62, 0.84)), plaqueMat);
  plaquePlane.position.set(0.55, 1.38, 0.083);
  galleryGroup.add(plaqueFrame, plaquePlane);

  // 黄铜画廊顶灯罩（兼顾左侧星夜图与右侧铭牌的柔和暖光洗墙效果，灯条 <= 0.85 防过曝）
  const galLampHoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3c4, emissive: new THREE.Color(0xffc966), emissiveIntensity: 0.82, roughness: 0.25,
  }));
  [-0.34, 0.55].forEach((gx) => {
    const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.22, 6)), brassMat);
    neck.rotation.x = Math.PI * 0.42;
    neck.position.set(gx, 1.90, 0.14);
    const hood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.36, 10)), brassMat);
    hood.rotation.z = Math.PI * 0.5;
    hood.position.set(gx, 1.88, 0.24);
    const strip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.32, 0.035)), galLampHoodMat);
    strip.rotation.x = Math.PI * 0.5;
    strip.position.set(gx, 1.845, 0.24);
    const wash = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffd98e,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    wash.position.set(gx, 1.50, 0.16);
    wash.scale.set(0.95, 0.82, 1);
    galleryGroup.add(neck, hood, strip, wash);
  });

  // 画廊底前阶梯式雪瓷大理石雕花槽（阶梯底脚 + 皇家蓝金镶板 + 鎏金星徽圆花 + 雕花压顶 + 整洁星花坛）
  const galPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.08, 0.44)), porcelainMat);
  galPlinth.position.set(0, 0.04, 0.26);
  const galPlanter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.36)), porcelainMat);
  galPlanter.position.set(0, 0.20, 0.26);
  const galPlanterInlayGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.16, 0.02)), brassMat);
  galPlanterInlayGold.position.set(0, 0.20, 0.442);
  const galPlanterInlayBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 0.12, 0.026)), royalBlueMat);
  galPlanterInlayBlue.position.set(0, 0.20, 0.445);
  const galPlanterRosette = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), brassMat);
  galPlanterRosette.scale.set(1.0, 1.0, 0.35);
  galPlanterRosette.position.set(0, 0.20, 0.462);
  const galPlanterCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.06, 0.44)), porcelainMat);
  galPlanterCoping.position.set(0, 0.34, 0.26);
  const galPlanterTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.40, 0.025, 0.40)), brassMat);
  galPlanterTrim.position.set(0, 0.305, 0.26);
  const galSoil = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.24, 0.036, 0.28)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4e3727, roughness: 0.92 }))
  );
  galSoil.position.set(0, 0.362, 0.26);
  const galFlowers = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.22,
    height: 0.42,
    depth: 0.30,
    layers: 6,
    seed: 63,
    swayAmp: 0.036,
    withShadow: false,
  });
  galFlowers.position.set(0, 0.34, 0.26);
  galleryGroup.add(galPlinth, galPlanter, galPlanterInlayGold, galPlanterInlayBlue, galPlanterRosette, galPlanterCoping, galPlanterTrim, galSoil, galFlowers);
  foliageItems.push(galFlowers);

  // 4 盏车床雕花节庆路灯（彻底移出拱柱、树冠与花箱旁：candy 移至 +11.15, -7.25 距北墙 1.47m、距树冠/码头/糖果亭均 >= 1.6m；加装修长八角雪瓷香槟金灯座！）
  const carvedLanternSpecs = [
    { x: 11.15, z: -7.25, style: 'standing', height: 3.00, ry: 0.0, color: 0xffcf78, tag: 'candy' },
    { x: -7.35, z: -2.15, style: 'standing', height: 2.70, ry: 0.0, color: 0xffd685, tag: 'gallery' },
    { x: -9.50, z: 3.00,  style: 'standing', height: 3.12, ry: 0.0, color: 0xffd07a, tag: 'wish' },
    { x: 13.30, z: 3.00,  style: 'standing', height: 3.15, ry: 0.0, color: 0x93c5fd, tag: 'east' },
  ];
  const carvedPlinth0Geo = tracker.geo(new THREE.CylinderGeometry(0.26, 0.30, 0.12, 8));
  const carvedPlinth1Geo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.25, 0.13, 8));
  const carvedPlinthGoldGeo = tracker.geo(new THREE.TorusGeometry(0.23, 0.015, 6, 16));

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.26, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < carvedLanternSpecs.length; i++) {
    const spec = carvedLanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: spec.color,
      ironColor: 0x1b2332,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 1.0,
    });
    // 八角雪瓷基石 + 香槟金束圈
    const cp0 = new THREE.Mesh(carvedPlinth0Geo, porcelainMat);
    cp0.position.y = 0.06;
    const cp1 = new THREE.Mesh(carvedPlinth1Geo, porcelainMat);
    cp1.position.y = 0.18;
    const cpGold = new THREE.Mesh(carvedPlinthGoldGeo, brassMat);
    cpGold.rotation.x = Math.PI * 0.5;
    cpGold.position.y = 0.255;
    post.add(cp0, cp1, cpGold);

    // 压制灯芯 toneMapped 与灯笼玻璃自发光（<= 0.72，远低于 0.95 上限）及光晕（<= 0.28），确保灯骨网格清晰不烧白
    const glassMats = [];
    const haloSprites = [];
    post.traverse((node) => {
      if (node && node.isSprite && node.material && node.material.blending === THREE.AdditiveBlending) {
        node.scale.multiplyScalar(0.50);
        node.material.opacity = Math.min(0.28, node.material.opacity * 0.44);
        haloSprites.push(node);
      } else if (node && node.isMesh && node.material) {
        if (node.material.isMeshBasicMaterial && node.material.toneMapped === false) {
          node.material.toneMapped = true;
          if (node.material.color) node.material.color.multiplyScalar(0.76);
        }
        if (typeof node.material.emissiveIntensity === 'number' && node.material.emissiveIntensity > 0.4) {
          node.material.emissiveIntensity = Math.min(0.72, node.material.emissiveIntensity * 0.44);
          if (!glassMats.includes(node.material)) glassMats.push(node.material);
        }
      }
    });
    post.name = `carved_lantern_post_${spec.tag}`;
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: spec.color,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.56 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.56 : 0;
    pool.position.set(spec.x + ox, 0.014, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, glassMats, haloSprites, phase: i * 1.52, tag: spec.tag });
  }

  // 3 座阶梯底座精雕 LatheGeometry 雪瓷星花钵（彻底移出糖果亭/蓝霜树旁拥挤点，改对称装点广场南缘！）
  const urnProfile = [
    new THREE.Vector2(0.002, 0.14),
    new THREE.Vector2(0.18, 0.14),
    new THREE.Vector2(0.15, 0.21),
    new THREE.Vector2(0.24, 0.34),
    new THREE.Vector2(0.22, 0.50),
    new THREE.Vector2(0.26, 0.59),
    new THREE.Vector2(0.22, 0.60),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 20));
  const urnPlinth0Geo = tracker.geo(new THREE.BoxGeometry(0.48, 0.08, 0.48));
  const urnPlinth1Geo = tracker.geo(new THREE.BoxGeometry(0.40, 0.06, 0.40));
  const urnBandGeo = tracker.geo(new THREE.TorusGeometry(0.236, 0.013, 6, 20));

  function buildPorcelainStarUrn(x, z, style, seed, idx) {
    const ug = new THREE.Group();
    ug.name = `porcelain_urn_${idx}`;
    ug.position.set(x, 0, z);
    const p0 = new THREE.Mesh(urnPlinth0Geo, porcelainMat);
    p0.position.y = 0.04;
    const p1 = new THREE.Mesh(urnPlinth1Geo, porcelainMat);
    p1.position.y = 0.11;
    const pGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.018, 0.42)), brassMat);
    pGold.position.y = 0.145;
    const urn = new THREE.Mesh(urnGeo, porcelainMat);
    urn.castShadow = true;
    const band = new THREE.Mesh(urnBandGeo, royalBlueMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.39;
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.255, 0.012, 6, 20)), brassMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.585;

    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style,
      width: 0.64,
      height: 0.52,
      depth: 0.64,
      layers: 6,
      seed,
      swayAmp: 0.05,
      withShadow: false,
    });
    bloom.position.y = 0.54;
    ug.add(
      p0, p1, pGold,
      urn,
      band,
      rim,
      bloom,
      H.createContactShadowDecal(tracker, { width: 0.72, depth: 0.72, opacity: 0.40 })
    );
    foliageItems.push(bloom);
    return ug;
  }

  group.add(buildPorcelainStarUrn(6.65, 3.60, 'frostBloom', 701, 0));
  group.add(buildPorcelainStarUrn(-8.40, 3.60, 'wisteria', 709, 1));
  group.add(buildPorcelainStarUrn(8.15, 3.60, 'frostBloom', 719, 2));

  // 2 座枫丹锻铁胡桃木精雕休憩长椅（座高 0.45m 精准校准 1.65m 主角尺度，对称置于广场南缘净空位，距护栏/路灯/花箱均 >= 0.55m！）
  function buildFontaineBench(x, z, ry, name) {
    const bg = new THREE.Group();
    bg.name = name;
    bg.position.set(x, 0, z);
    bg.rotation.y = ry;

    // 两侧锻铁 S 形涡卷铸铁腿架与扶手
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0.22),
      new THREE.Vector3(0, 0.26, 0.24),
      new THREE.Vector3(0, 0.44, 0.20),
      new THREE.Vector3(0, 0.44, -0.20),
      new THREE.Vector3(0, 0.24, -0.23),
      new THREE.Vector3(0, 0.02, -0.22),
    ]);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.44, 0.21),
      new THREE.Vector3(0, 0.62, 0.23),
      new THREE.Vector3(0, 0.64, -0.14),
      new THREE.Vector3(0, 0.84, -0.25),
    ]);
    const legGeo = tracker.geo(new THREE.TubeGeometry(legCurve, 18, 0.022, 6, false));
    const armGeo = tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.018, 6, false));
    const scrollRingGeo = tracker.geo(new THREE.TorusGeometry(0.085, 0.012, 6, 14));
    [-0.68, 0.68].forEach((sx) => {
      const fLeg = new THREE.Mesh(legGeo, forgedIronMat);
      fLeg.position.x = sx;
      const fArm = new THREE.Mesh(armGeo, forgedIronMat);
      fArm.position.x = sx;
      const fScroll = new THREE.Mesh(scrollRingGeo, brassMat);
      fScroll.rotation.y = Math.PI * 0.5;
      fScroll.position.set(sx, 0.53, 0.02);
      const footF = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.044, 0.04, 8)), brassMat);
      footF.position.set(sx, 0.02, 0.22);
      const footB = footF.clone();
      footB.position.set(sx, 0.02, -0.22);
      bg.add(fLeg, fArm, fScroll, footF, footB);
    });
    // 胡桃木座板（4 条格栅）与微倾靠背板（3 条格栅）+ 中央鎏金八芒星徽
    for (let s = 0; s < 4; s++) {
      const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.032, 0.095)), honeyOakMat);
      slat.position.set(0, 0.45, -0.16 + s * 0.11);
      slat.castShadow = true;
      slat.receiveShadow = true;
      bg.add(slat);
    }
    for (let b = 0; b < 3; b++) {
      const bSlat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.085, 0.028)), walnutOakMat);
      bSlat.position.set(0, 0.58 + b * 0.115, -0.205 - b * 0.024);
      bSlat.rotation.x = -0.18;
      bSlat.castShadow = true;
      bg.add(bSlat);
    }
    const backCrest = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.012, 6, 16)), brassMat);
    backCrest.position.set(0, 0.70, -0.225);
    const backStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), brassMat);
    backStar.scale.set(1.0, 1.0, 0.34);
    backStar.position.set(0, 0.70, -0.225);
    bg.add(
      backCrest, backStar,
      H.createContactShadowDecal(tracker, { width: 1.72, depth: 0.74, opacity: 0.40, shape: 'rect' })
    );
    return bg;
  }
  group.add(buildFontaineBench(-14.75, 3.25, Math.PI, 'plaza_bench_west'));
  group.add(buildFontaineBench(15.30, 3.25, Math.PI, 'plaza_bench_east'));

  // 广场外侧通衢星彩落瓣与鹅卵石边（严格清空中央十二星座大理石星盘 x ∈ [-5.8, +6.6]，零碎纸片与石子污染星盘！）
  const scatterSpecs = [
    { x: 11.40, z: -2.25, opts: { type: 'petals',  count: 24, width: 2.6, depth: 1.3, scale: 1.0, seed: 201 } },
    { x: -6.30, z: 2.50,  opts: { type: 'petals',  count: 20, radius: 1.55, scale: 0.96, seed: 202 } },
    { x: -9.35, z: -1.65, opts: { type: 'petals',  count: 20, width: 2.5, depth: 1.2, scale: 0.96, seed: 203 } },
    { x: -12.6, z: -2.76, opts: { type: 'pebbles', count: 22, width: 12.0, depth: 0.44, scale: 0.76, color: 0x738299, seed: 301 } },
    { x: 13.0,  z: -2.76, opts: { type: 'pebbles', count: 22, width: 11.4, depth: 0.44, scale: 0.76, color: 0x738299, seed: 302 } },
    { x: -12.4, z: 3.05,  opts: { type: 'pebbles', count: 22, width: 11.8, depth: 0.40, scale: 0.74, color: 0x6c7c94, seed: 303 } },
    { x: 13.2,  z: 3.05,  opts: { type: 'pebbles', count: 22, width: 11.6, depth: 0.40, scale: 0.74, color: 0x6c7c94, seed: 304 } },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // 广场外侧通衢细碎节庆金纸屑与星屑（严格避开中央星盘半径 6.0m，保证皇家蓝大理石星盘洁净璀璨）
  const confettiCount = 80;
  const confettiGeo = tracker.geo(new THREE.PlaneGeometry(0.088, 0.088));
  confettiGeo.rotateX(-Math.PI * 0.5);
  const confettiMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0x554422),
    emissiveIntensity: 0.32,
    roughness: 0.28,
    metalness: 0.72,
    side: THREE.DoubleSide,
  }));
  const confettiInst = new THREE.InstancedMesh(confettiGeo, confettiMat, confettiCount);
  const tmpDummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const confettiColors = [0xfde047, 0xf5d07a, 0x7dd3fc, 0xbae6fd, 0xf9a8d4, 0xfff8dc];
  for (let i = 0; i < confettiCount; i++) {
    let cx = i % 2 === 0 ? (-18.5 + rng() * 12.2) : (6.8 + rng() * 11.8);
    let cz = -2.2 + rng() * 4.8;
    if (Math.hypot(cx - 0.4, cz + 1.6) < 6.0) {
      cx = cx < 0.4 ? -6.4 - rng() * 5.0 : 7.0 + rng() * 5.0;
    }
    const sc = 0.65 + rng() * 0.80;
    tmpDummy.position.set(cx, 0.023 + (i % 3) * 0.001, cz);
    tmpDummy.rotation.set(0, rng() * Math.PI * 2, 0);
    tmpDummy.scale.set(sc, 1, sc * (0.7 + rng() * 0.6));
    tmpDummy.updateMatrix();
    confettiInst.setMatrixAt(i, tmpDummy.matrix);
    tmpCol.setHex(confettiColors[i % confettiColors.length]);
    confettiInst.setColorAt(i, tmpCol);
  }
  confettiInst.instanceMatrix.needsUpdate = true;
  if (confettiInst.instanceColor) confettiInst.instanceColor.needsUpdate = true;
  group.add(confettiInst);

  /* ==========================================================================
   * 【四】R8 新增 3 处梦幻克制西幻轻小说口吻 [E] 微交互
   *      严格避开 star_festival_plaza.js 既有 5 交互 / 4 出口 / 2 NPC（全部 >= 2.43m）
   *      1. star_plaza_wish_pedestal   @ (-2.25, +1.48) r=1.65
   *      2. star_plaza_starcandy_stall @ (+5.35, -1.35) r=1.65
   *      3. star_plaza_starry_gallery  @ (-6.60, -0.95) r=1.65
   * ========================================================================== */
  const fxState = {
    wishPulseTimer: 0,
    wishPulseTotal: 5.5,
    wishDialogIdx: 0,

    candyBurstTimer: 0,
    candyBurstTotal: 4.4,
    candyDialogIdx: 0,

    galleryBurstTimer: 0,
    galleryBurstTotal: 4.0,
    galleryDialogIdx: 0,
  };

  const wishPedestalLines = [
    '你在金边许愿签上写下很短的一行字：「今年冬天，大家都要好好吃晚饭。」暖灯刚离手便被夜风轻轻托高，很快融进广场上空那片微晃的灯海。',
    '雪瓷石座边缘沾着一层细微的夜露。望见星灯晃晃悠悠擦过日晷喷泉的水雾，忽然觉得能在圣阿斯拉念书之余慢吞吞逛一回夜市，其实很划算。',
    '放灯时听见东边飞舟高台传来一声闷响，艾诺大概又在和学长争论出力刻度了。你顺手多画了一颗小冰晶在灯纸角落——就当祝那艘船今晚安分点吧。',
    '羽毛笔尖还留着一点青蓝墨香。星灯越升越远，映在湿润的广场石板上像落了半条星河；等明天写信回维斯特利亚，把今晚的烟花也一并夹进信封里好了。',
  ];

  const starCandyLines = [
    '玻璃罐里盛满多面体的冰蓝薄荷星糖，对着花灯看几乎是半透明的。咬开一颗，清凉的薄荷味混着一点点苹果甜香，正适合在热闹的夜风里醒醒神。',
    '三层点心架最顶上的肉桂苹果派还带着微温。摊主见你多看了两眼，笑眯眯地递来一只印着八芒星的小纸袋——正好装两份，一袋给贝阿特丽丝，一袋给爱丽丝。',
    '端起刚沏好的热苹果红茶轻抿一口，暖意顺着指尖散开。比起公爵府里讲究礼数与坐姿的茶会，靠在星灯摊前捧着热茶看行人走过，反倒更让人松快。',
    '手写黑板最底下添了一行小字：「星糖罐盖请轻合，以免夜露受潮」。你挑了两颗淡金与蔷薇色的装进袖袋，待会儿走去东边看飞舟时正好可以解馋。',
  ];

  const starryGalleryLines = [
    '鎏金画框里画着大圣堂顶着星环的夜色，颜料在黄铜顶灯下泛出温和的光泽。比起白日里威严的石塔，还是挂满星灯与蓝金长旗的今夜更柔和些。',
    '铭牌上记着星辰祭的旧俗：百年前王都遇过一场罕见的早霜，城民点起暖纸灯替晚归的旅人引路，后来便演成了每年深秋的放灯夜。',
    '告示板右下角斜贴着一张圣阿斯拉魔导工坊的手写便笺：「东台飞舟系留试航，请勿反复推拉出力杆」。底下另有一行小字怨念极深：「去年碰歪的灯柱还没修完」。',
    '画廊前的雪瓷花槽里开了几簇冰蓝星花，花瓣上凝着细碎水珠。夜风卷起几片落瓣擦过石板，远处隐约传来大圣堂整点前的钟声余韵。',
  ];

  function addPropInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    mk.group.position.set(x, 0, z);
    let ringMat = mk?.ring?.material || null;
    let gemMesh = mk?.gem || null;
    if (mk && mk.group && Array.isArray(mk.group.children)) {
      for (let i = 0; i < mk.group.children.length; i++) {
        const ch = mk.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (!gemMesh && ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          gemMesh = ch;
        } else if (!ringMat && ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMat = ch.material;
        }
      }
      mk.group.visible = false;
    }
    if (gemMesh) gemMesh.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x, z, ringMat, gemMesh, outerR: 3.8, innerR: 1.8 });
  }
  addPropInteractMarker(-6.30, 2.25, 0xfbbf24);
  addPropInteractMarker(11.40, -2.00, 0x7dd3fc);
  addPropInteractMarker(-9.35, -1.25, 0xe5c16b);

  const interactables = [
    {
      id: 'star_plaza_wish_pedestal',
      label: '在雪瓷许愿灯座放飞一盏星芒浮灯',
      prompt: '按 [E] 执笔落签 · 放飞雪瓷灯座的祈愿星灯',
      x: -6.30,
      z: 2.25,
      radius: 1.85,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.wishPulseTimer = fxState.wishPulseTotal;
        // 触发石座专属星灯跃升放飞
        const heroLantern = floatingStarLanterns[0];
        if (heroLantern) {
          heroLantern.heroFlying = true;
          heroLantern.heroAge = 0;
          heroLantern.y = heroLantern.yMin;
        }
        if (typeof playSfx === 'function') {
          playSfx('fire');
          scheduleEvent(0.24, () => playSfx('chime'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfbbf24, intensity: 5.4, x: -7.05, y: 2.2, z: 3.50 });
        }
        const msg = wishPedestalLines[fxState.wishDialogIdx % wishPedestalLines.length];
        fxState.wishDialogIdx++;
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
    {
      id: 'star_plaza_starcandy_stall',
      label: '驻足品尝冰蓝薄荷星糖与热苹果红茶',
      prompt: '按 [E] 挑几颗冰蓝薄荷星糖 · 啜一口热苹果红茶',
      x: 11.40,
      z: -2.00,
      radius: 1.80,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.candyBurstTimer = fxState.candyBurstTotal;
        if (typeof playSfx === 'function') {
          playSfx('chime');
          scheduleEvent(0.22, () => playSfx('crystal'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: 11.40, y: 1.8, z: -3.30 });
        }
        const msg = starCandyLines[fxState.candyDialogIdx % starCandyLines.length];
        fxState.candyDialogIdx++;
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
    {
      id: 'star_plaza_starry_gallery',
      label: '端详星夜画架与星辰祭百年铭牌',
      prompt: '按 [E] 细看星夜油画展架与星辰祭节庆铭牌',
      x: -9.35,
      z: -1.25,
      radius: 1.70,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.galleryBurstTimer = fxState.galleryBurstTotal;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.25, () => playSfx('crystal'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xe5c16b, intensity: 4.0, x: -9.35, y: 2.1, z: -2.35 });
        }
        const msg = starryGalleryLines[fxState.galleryDialogIdx % starryGalleryLines.length];
        fxState.galleryDialogIdx++;
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【五】逐帧动态更新 update(dt, elapsed, env) 与完整释放 dispose()（严格零 GC）
   * ========================================================================== */
  const flutterEnv = { windStrength: 0.62 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const rain = safeEnv.rainIntensity || 0;
    const wind = safeEnv.windStrength ?? 0.30;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const festGlow = 0.44 + dusk * 0.56 + night * 0.94;
    const hasPlayer = Number.isFinite(safeEnv.playerX) && Number.isFinite(safeEnv.playerZ);
    const playerX = hasPlayer ? safeEnv.playerX : 0;
    const playerZ = hasPlayer ? safeEnv.playerZ : 0;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 3 处交互动效包络衰减（光环严格 <= 0.55）
    let wishBoost = 0;
    if (fxState.wishPulseTimer > 0) {
      fxState.wishPulseTimer = Math.max(0, fxState.wishPulseTimer - safeDt);
      const prog = 1 - fxState.wishPulseTimer / fxState.wishPulseTotal;
      wishBoost = Math.sin(prog * Math.PI);
      // 许愿座脉冲光环扩散
      const ringProg = Math.min(1, prog * 2.4);
      const ringScale = 0.8 + ringProg * 3.2;
      wishPulseRing.scale.set(ringScale, ringScale, 1);
      wishPulseRingMat.opacity = ringProg < 1 ? Math.min(0.55, Math.sin(ringProg * Math.PI) * 0.52) : 0;
    } else {
      wishPulseRingMat.opacity = 0;
    }

    let candyBoost = 0;
    if (fxState.candyBurstTimer > 0) {
      fxState.candyBurstTimer = Math.max(0, fxState.candyBurstTimer - safeDt);
      candyBoost = Math.sin((1 - fxState.candyBurstTimer / fxState.candyBurstTotal) * Math.PI);
    }

    let galleryBoost = 0;
    if (fxState.galleryBurstTimer > 0) {
      fxState.galleryBurstTimer = Math.max(0, fxState.galleryBurstTimer - safeDt);
      galleryBoost = Math.sin((1 - fxState.galleryBurstTimer / fxState.galleryBurstTotal) * Math.PI);
    }

    // 3. 雨天露天木面与青灰檐面湿度反光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.44, rain);
    }

    // 4. 英雄道具组 A：星糖罐星辉脉动 + 热苹果红茶白气 + 摊篷波浪帘 + 暖星灯（严格压制防过曝）
    const candyEmissive = Math.min(1.10, 0.42 + festGlow * 0.28 + candyBoost * 0.35);
    for (let i = 0; i < candyGlowMats.length; i++) {
      candyGlowMats[i].emissiveIntensity = candyEmissive * (0.90 + 0.10 * Math.sin(elapsed * 3.4 + i * 1.9));
    }
    miniStallBulbMat.emissiveIntensity = Math.min(0.85, 0.48 + festGlow * 0.18 + candyBoost * 0.14 + Math.sin(elapsed * 4.2) * 0.04);
    stallValancePivot.rotation.x = Math.sin(elapsed * (2.1 + wind * 2.6) + 0.7) * (0.04 + wind * 0.085);
    for (let i = 0; i < boothValanceSwingers.length; i++) {
      const bv = boothValanceSwingers[i];
      bv.pivot.rotation.x = Math.sin(elapsed * (2.0 + wind * 2.5) + bv.phase) * (0.036 + wind * 0.075);
    }
    for (let i = 0; i < boothSignSwingers.length; i++) {
      const bs = boothSignSwingers[i];
      bs.pivot.rotation.x = Math.sin(elapsed * (1.45 + wind * 1.55) + bs.phase) * (0.016 + wind * 0.038);
      if (bs.mat) {
        bs.mat.emissiveIntensity = Math.min(0.18, 0.08 + festGlow * 0.05);
      }
    }
    for (let i = 0; i < boothElixirMats.length; i++) {
      boothElixirMats[i].emissiveIntensity = Math.min(0.95, (0.42 + festGlow * 0.28) * (0.88 + 0.12 * Math.sin(elapsed * 3.1 + i * 1.3)));
    }

    steamClock += safeDt * (1.0 + candyBoost * 1.15);
    stallTeaSet.update(steamClock);
    for (let i = 0; i < medievalStalls.length; i++) {
      if (typeof medievalStalls[i]?.update === 'function') {
        medievalStalls[i].update(elapsed, safeEnv);
      }
    }

    // 5. 英雄道具组 B：雪瓷许愿灯座光碟 + 祈愿名录 + 8 盏近景多面星芒纸灯笼（灯纸 <= 0.85，光晕 <= 0.55）
    pedGlowMat.opacity = Math.min(0.55, (0.22 + festGlow * 0.14 + wishBoost * 0.18) * (0.90 + 0.10 * Math.sin(elapsed * 3.2)));
    wishBookstack.update(elapsed);

    const lanternSpeedMul = 1.0 + wishBoost * 2.15;
    for (let i = 0; i < floatingStarLanterns.length; i++) {
      const fl = floatingStarLanterns[i];
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.6 + fl.phase);

      if (fl.isPedestalHero) {
        if (fl.heroFlying) {
          fl.heroAge += safeDt;
          fl.y += fl.vy * 1.65 * safeDt;
          const totalDist = fl.yMax - fl.yMin;
          const frac = (fl.y - fl.yMin) / totalDist;
          if (frac >= 1.0) {
            fl.heroFlying = false;
            fl.y = fl.yMin;
            fl.heroAge = 0;
          }
          const fade = frac > 0.78 ? Math.max(0, (1.0 - frac) / 0.22) : 1.0;
          fl.grp.position.set(
            fl.baseX + Math.sin(fl.heroAge * 1.45 + fl.phase) * fl.spiralR + (wind - 0.2) * fl.heroAge * 0.28,
            fl.y,
            fl.baseZ - fl.heroAge * 0.32 + Math.cos(fl.heroAge * 1.2 + fl.phase) * 0.18
          );
          fl.grp.rotation.y = fl.heroAge * 0.75;
          fl.grp.rotation.z = Math.sin(fl.heroAge * 2.2) * (0.08 + wind * 0.06);
          fl.paperMat.opacity = 0.94 * fade;
          fl.paperMat.emissiveIntensity = Math.min(0.85, (0.50 + festGlow * 0.18 + wishBoost * 0.16) * breath);
          fl.haloMat.opacity = Math.min(0.55, (0.32 + wishBoost * 0.18) * fade * breath);
        } else {
          // 平时在雪瓷石座正上方轻颤预热待放
          fl.grp.position.set(fl.baseX, fl.yMin + Math.sin(elapsed * 2.2) * 0.065, fl.baseZ);
          fl.grp.rotation.y = elapsed * 0.48;
          fl.grp.rotation.z = Math.sin(elapsed * 1.6) * 0.035;
          fl.paperMat.opacity = 0.95;
          fl.paperMat.emissiveIntensity = Math.min(0.85, (0.48 + festGlow * 0.18) * breath);
          fl.haloMat.opacity = Math.min(0.55, (0.28 + festGlow * 0.14) * breath);
        }
      } else {
        fl.y += fl.vy * lanternSpeedMul * safeDt;
        if (fl.y > fl.yMax) fl.y = fl.yMin;
        const frac = (fl.y - fl.yMin) / (fl.yMax - fl.yMin);
        const envFade = Math.min(1, frac / 0.12) * Math.min(1, (1.0 - frac) / 0.18);
        const swayX = Math.sin(elapsed * 0.82 + fl.phase) * fl.spiralR + (wind - 0.22) * frac * 1.45;
        const swayZ = Math.cos(elapsed * 0.68 + fl.phase) * (fl.spiralR * 0.45);
        fl.grp.position.set(fl.baseX + swayX, fl.y, fl.baseZ + swayZ);
        fl.grp.rotation.y = elapsed * (0.36 + wishBoost * 0.55) + fl.phase;
        fl.grp.rotation.z = Math.sin(elapsed * 1.5 + fl.phase) * (0.055 + wind * 0.06);
        fl.paperMat.opacity = 0.92 * envFade;
        fl.paperMat.emissiveIntensity = Math.min(0.85, (0.46 + festGlow * 0.18 + wishBoost * 0.16) * breath);
        fl.haloMat.opacity = Math.min(0.55, (0.26 + festGlow * 0.14 + wishBoost * 0.14) * envFade * breath);
      }

      const hSc = (1.52 + wishBoost * 0.42) * (0.94 + 0.08 * breath);
      fl.halo.scale.set(hSc, hSc, 1);
      fl.flame.scale.setScalar(0.92 + 0.16 * Math.sin(elapsed * 9.5 + fl.phase));
    }

    // 6. 英雄道具组 C：星夜画廊顶灯条 + 4 盏车床雕花路灯烛火呼吸与地面反光池（严格压制玻璃 <= 0.85、光晕 <= 0.50）
    starryPainting.update(elapsed, safeEnv);
    if (starryPainting.lampMat) {
      starryPainting.lampMat.emissiveIntensity = Math.min(0.85, starryPainting.lampMat.emissiveIntensity * 0.44 + galleryBoost * 0.25);
    }

    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'candy'
        ? candyBoost
        : cl.tag === 'gallery'
          ? galleryBoost
          : cl.tag === 'wish'
            ? wishBoost
            : 0;
      cl.post.setForcedOn(tagBoost > 0.10);
      cl.post.update(elapsed, safeEnv);
      if (cl.glassMats) {
        for (let m = 0; m < cl.glassMats.length; m++) {
          cl.glassMats[m].emissiveIntensity = Math.min(0.72, cl.glassMats[m].emissiveIntensity * 0.44);
        }
      }
      if (cl.haloSprites) {
        for (let s = 0; s < cl.haloSprites.length; s++) {
          cl.haloSprites[s].material.opacity = Math.min(0.28, cl.haloSprites[s].material.opacity * 0.44);
        }
      }

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.5 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.34,
        (0.08 + festGlow * 0.10 + rain * 0.08 + tagBoost * 0.14) * breath
      );
    }

    // 7. 雪瓷星花槽与广场地面微散落随微风轻颤（复用预分配 flutterEnv，彻底零 GC）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const useFlutter = wishBoost > 0.05 || candyBoost > 0.05 || galleryBoost > 0.05;
    if (useFlutter) {
      flutterEnv.windStrength = Math.max(wind, 0.58);
    }
    const scEnv = useFlutter ? flutterEnv : safeEnv;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, scEnv);
    }

    // 8. 3 处地面微交互星符脉冲（玩家近距渐显，远离自动隐匿，零闲置悬浮菱晶）
    for (let i = 0; i < interactMarkers.length; i++) {
      const entry = interactMarkers[i];
      let prox = 0;
      if (hasPlayer) {
        const dist = Math.hypot(playerX - entry.x, playerZ - entry.z);
        const t = THREE.MathUtils.clamp((entry.outerR - dist) / (entry.outerR - entry.innerR), 0, 1);
        prox = t * t * (3 - 2 * t);
      }
      if (prox <= 0.005) {
        if (entry.mk && entry.mk.group) entry.mk.group.visible = false;
      } else {
        if (entry.mk && entry.mk.group) entry.mk.group.visible = true;
        entry.mk.update(elapsed);
        if (entry.gemMesh) entry.gemMesh.visible = false;
        if (entry.ringMat && entry.ringMat.uniforms && entry.ringMat.uniforms.uOpacity) {
          entry.ringMat.uniforms.uOpacity.value *= prox;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    floatingStarLanterns.length = 0;
    candyGlowMats.length = 0;
    boothSignSwingers.length = 0;
    boothValanceSwingers.length = 0;
    boothElixirMats.length = 0;
    for (let i = 0; i < medievalStalls.length; i++) {
      if (typeof medievalStalls[i]?.dispose === 'function') medievalStalls[i].dispose();
    }
    medievalStalls.length = 0;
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
