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

export const SCENE_META = {
  id: 'star_festival_plaza',
  walkBounds: { minX: -23.5, maxX: 23.5, minZ: -2.6, maxZ: 2.8 },
  camera: { height: 5.2, dist: 15.6, fov: 38, lookY: 2.6, minX: -17.5, maxX: 17.5 },
  leafType: 'maple',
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

  // 顶部纯几何菱形星标饰带（彻底零文字/零横线伪文字）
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
  drawMiniDiamond(w * 0.5, 56, 8, 13, '#fef08a');
  drawMiniDiamond(w * 0.5 - 28, 56, 5, 7.5, '#bae6fd');
  drawMiniDiamond(w * 0.5 + 28, 56, 5, 7.5, '#bae6fd');
  drawMiniDiamond(w * 0.5 - 52, 56, 3.5, 4.5, '#f0cc74');
  drawMiniDiamond(w * 0.5 + 52, 56, 3.5, 4.5, '#f0cc74');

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

  // 底部纯几何菱形星标饰带（零文字/零伪文字）
  g.fillStyle = 'rgba(15, 23, 42, 0.72)';
  g.fillRect(42, h - 78, w - 84, 34);
  g.strokeStyle = '#e6be63';
  g.lineWidth = 1.6;
  g.strokeRect(42, h - 78, w - 84, 34);
  drawMiniDiamond(w * 0.5, h - 61, 9, 10, '#fef9c3');
  drawMiniDiamond(w * 0.5 - 32, h - 61, 5.5, 6, '#bae6fd');
  drawMiniDiamond(w * 0.5 + 32, h - 61, 5.5, 6, '#bae6fd');
  drawMiniDiamond(w * 0.5 - 58, h - 61, 4, 4.5, '#f0cc74');
  drawMiniDiamond(w * 0.5 + 58, h - 61, 4, 4.5, '#f0cc74');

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

/**
 * 专属贴图 14：欧式星辰祭广场精砌石板 PBR 三通道（漫反射 + Sobel 切线法线 + 颗粒哑光粗糙度）
 * - 深陷灰缝 AO（#465164 + 块缘倒角暗影咬合）
 * - 单块石板 ±10% 独立明暗与冷暖矿物微差（杜绝机械平铺）
 * - 干爽粗粝颗粒粗糙度严格锁定 [0.72, 0.92]（石面 0.72–0.88 / 块肩 0.86–0.92 / 灰缝 0.92–0.96），零塑料油光！
 */
function createPlazaFlagstonePbrTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, normalMap: null, roughnessMap: null };
  }
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  const hc = document.createElement('canvas');
  hc.width = sz; hc.height = sz;
  const hg = hc.getContext('2d');
  const rc = document.createElement('canvas');
  rc.width = sz; rc.height = sz;
  const rg = rc.getContext('2d');
  if (!g || !hg || !rg) return { map: null, normalMap: null, roughnessMap: null };

  const rng = makeRng(512091);
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));

  // 1. 深陷灰蓝水泥灰缝基底（深度 AO + 低高度 + 粉哑粗糙度 0.95）
  g.fillStyle = '#445063';
  g.fillRect(0, 0, sz, sz);
  hg.fillStyle = 'rgb(24,24,24)';
  hg.fillRect(0, 0, sz, sz);
  rg.fillStyle = 'rgb(242,242,242)';
  rg.fillRect(0, 0, sz, sz);

  // 2. 八道错缝欧式广场厚石板行（每行 4–6 块不等宽石块，四边无缝循环）
  const rows = 8;
  const rowH = sz / rows;
  const rowLayouts = [
    [0.19, 0.23, 0.17, 0.22, 0.19],
    [0.14, 0.24, 0.21, 0.18, 0.23],
    [0.22, 0.18, 0.24, 0.16, 0.20],
    [0.17, 0.21, 0.19, 0.25, 0.18],
    [0.24, 0.16, 0.22, 0.19, 0.19],
    [0.18, 0.23, 0.16, 0.21, 0.22],
    [0.21, 0.19, 0.23, 0.17, 0.20],
    [0.16, 0.22, 0.20, 0.24, 0.18],
  ];
  const rowOffsets = [0, 0.34, 0.62, 0.16, 0.51, 0.78, 0.27, 0.69];
  const paletteBase = [
    [194, 204, 219],
    [186, 196, 212],
    [201, 209, 222],
    [182, 191, 206],
    [197, 202, 214],
  ];

  for (let row = 0; row < rows; row++) {
    const y0 = row * rowH;
    const widths = rowLayouts[row];
    let cursor = rowOffsets[row] * sz;
    for (let col = 0; col < widths.length; col++) {
      const bw = widths[col] * sz;
      const joint = 2.8 + rng() * 0.7;
      // 单石板 ±10% 独立明暗微差 + 柔和矿物冷暖漂移
      const baseRgb = paletteBase[Math.floor(rng() * paletteBase.length)];
      const toneMul = 0.90 + rng() * 0.20;
      const coolShift = (rng() - 0.5) * 10;
      const sr = clampByte(baseRgb[0] * toneMul + coolShift * 0.4);
      const sg = clampByte(baseRgb[1] * toneMul + coolShift * 0.15);
      const sb = clampByte(baseRgb[2] * toneMul - coolShift * 0.45);

      const hCrown = clampByte(198 + (rng() - 0.5) * 26);
      const hBevel = clampByte(122 + (rng() - 0.5) * 18);
      // 严格干爽粗粝哑光粗糙度区间：块肩 0.87–0.92 (222–235)，块面 0.78–0.86 (199–219)，踏磨中心 0.72–0.77 (184–196)
      const rFaceVal = clampByte(199 + rng() * 20);
      const rShoulderVal = clampByte(Math.min(235, rFaceVal + 18));
      const rCenterVal = clampByte(Math.max(184, rFaceVal - 15));

      const bxRaw = cursor % sz;
      const offsets = [0, -sz, sz];
      for (let oi = 0; oi < offsets.length; oi++) {
        const bx = bxRaw + offsets[oi];
        if (bx + bw < -4 || bx > sz + 4) continue;

        const ix = bx + joint;
        const iy = y0 + joint;
        const iw = Math.max(8, bw - joint * 2);
        const ih = Math.max(8, rowH - joint * 2);

        // 深缝边缘过渡 AO 暗唇
        g.fillStyle = `rgb(${clampByte(sr * 0.74)},${clampByte(sg * 0.75)},${clampByte(sb * 0.78)})`;
        g.fillRect(ix - 0.8, iy - 0.8, iw + 1.6, ih + 1.6);
        hg.fillStyle = `rgb(${hBevel},${hBevel},${hBevel})`;
        hg.fillRect(ix - 0.8, iy - 0.8, iw + 1.6, ih + 1.6);
        rg.fillStyle = `rgb(${rShoulderVal},${rShoulderVal},${rShoulderVal})`;
        rg.fillRect(ix - 0.8, iy - 0.8, iw + 1.6, ih + 1.6);

        // 石块主体面 + 微斜向自然矿物渐变
        const faceGrad = g.createLinearGradient(ix, iy, ix + iw, iy + ih);
        faceGrad.addColorStop(0.0, `rgb(${clampByte(sr * 1.04)},${clampByte(sg * 1.04)},${clampByte(sb * 1.03)})`);
        faceGrad.addColorStop(0.55, `rgb(${sr},${sg},${sb})`);
        faceGrad.addColorStop(1.0, `rgb(${clampByte(sr * 0.93)},${clampByte(sg * 0.94)},${clampByte(sb * 0.95)})`);
        g.fillStyle = faceGrad;
        g.fillRect(ix + 1.8, iy + 1.8, iw - 3.6, ih - 3.6);

        // 左上微光倒角刃 & 右下深缝微影
        g.fillStyle = 'rgba(242,248,255,0.20)';
        g.fillRect(ix + 1.8, iy + 1.8, iw - 3.6, 2.0);
        g.fillRect(ix + 1.8, iy + 1.8, 2.0, ih - 3.6);
        g.fillStyle = 'rgba(34,46,68,0.24)';
        g.fillRect(ix + 1.8, iy + ih - 3.8, iw - 3.6, 2.0);
        g.fillRect(ix + iw - 3.8, iy + 1.8, 2.0, ih - 3.6);

        // 高度场：平滑倒角肩 + 鼓面石顶
        hg.fillStyle = `rgb(${hCrown},${hCrown},${hCrown})`;
        hg.fillRect(ix + 2.4, iy + 2.4, iw - 4.8, ih - 4.8);
        const hDome = hg.createRadialGradient(
          ix + iw * 0.48, iy + ih * 0.46, 2,
          ix + iw * 0.50, iy + ih * 0.50, Math.max(iw, ih) * 0.56
        );
        hDome.addColorStop(0.0, `rgba(${clampByte(hCrown + 14)},${clampByte(hCrown + 14)},${clampByte(hCrown + 14)},0.65)`);
        hDome.addColorStop(1.0, 'rgba(128,128,128,0)');
        hg.fillStyle = hDome;
        hg.fillRect(ix + 2.0, iy + 2.0, iw - 4.0, ih - 4.0);

        // 粗糙度场：颗粒哑光主体 + 轻度踏磨中心（严格 >= 0.72）
        rg.fillStyle = `rgb(${rFaceVal},${rFaceVal},${rFaceVal})`;
        rg.fillRect(ix + 2.2, iy + 2.2, iw - 4.4, ih - 4.4);
        const rWorn = rg.createRadialGradient(
          ix + iw * 0.5, iy + ih * 0.5, 2,
          ix + iw * 0.5, iy + ih * 0.5, Math.max(iw, ih) * 0.48
        );
        rWorn.addColorStop(0.0, `rgba(${rCenterVal},${rCenterVal},${rCenterVal},0.58)`);
        rWorn.addColorStop(1.0, `rgba(${rFaceVal},${rFaceVal},${rFaceVal},0)`);
        rg.fillStyle = rWorn;
        rg.fillRect(ix + 2.2, iy + 2.2, iw - 4.4, ih - 4.4);
      }
      cursor += bw;
    }
  }

  // 3. 2600 处微细花岗岩矿物晶体、凿痕凹点与哑光粗粒微差（三通道同步无缝环绕）
  for (let i = 0; i < 2600; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    const sw = 1.2 + rng() * 3.4;
    const sh = 1.1 + rng() * 2.8;
    const kind = rng();
    const isPit = kind < 0.28;
    const isQuartz = kind > 0.74;
    const colStyle = isPit
      ? 'rgba(56,68,88,0.22)'
      : isQuartz
        ? 'rgba(236,244,255,0.18)'
        : 'rgba(130,144,166,0.14)';
    const hVal = isPit
      ? clampByte(96 + rng() * 44)
      : isQuartz
        ? clampByte(220 + rng() * 28)
        : clampByte(168 + rng() * 38);
    // 颗粒微孔粗糙 0.88–0.94 (224–240)，矿物晶粒 0.72–0.78 (184–199)
    const rVal = isPit
      ? clampByte(224 + rng() * 16)
      : isQuartz
        ? clampByte(184 + rng() * 15)
        : clampByte(198 + rng() * 28);
    for (const ox of [0, -sz, sz]) {
      const px = sx + ox;
      if (px < -5 || px > sz + 5) continue;
      g.fillStyle = colStyle;
      g.fillRect(px, sy, sw, sh);
      hg.fillStyle = `rgba(${hVal},${hVal},${hVal},0.42)`;
      hg.fillRect(px, sy, sw, sh);
      rg.fillStyle = `rgba(${rVal},${rVal},${rVal},0.46)`;
      rg.fillRect(px, sy, sw, sh);
    }
  }

  // 4. Sobel 高度场转切线空间法线（深灰缝立体咬合 + 颗粒石面折光）
  const nc = document.createElement('canvas');
  nc.width = sz; nc.height = sz;
  const ng = nc.getContext('2d');
  if (ng && typeof hg.getImageData === 'function' && typeof ng.createImageData === 'function') {
    const hImg = hg.getImageData(0, 0, sz, sz).data;
    const nImg = ng.createImageData(sz, sz);
    const dst = nImg.data;
    const str = 2.85;
    for (let y = 0; y < sz; y++) {
      const ym = ((y - 1 + sz) % sz) * sz;
      const y0 = y * sz;
      const yp = ((y + 1) % sz) * sz;
      for (let x = 0; x < sz; x++) {
        const xm = (x - 1 + sz) % sz;
        const xp = (x + 1) % sz;
        const tl = hImg[(ym + xm) * 4] / 255;
        const t = hImg[(ym + x) * 4] / 255;
        const tr = hImg[(ym + xp) * 4] / 255;
        const l = hImg[(y0 + xm) * 4] / 255;
        const r = hImg[(y0 + xp) * 4] / 255;
        const bl = hImg[(yp + xm) * 4] / 255;
        const b = hImg[(yp + x) * 4] / 255;
        const br = hImg[(yp + xp) * 4] / 255;
        const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
        const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
        const nx = -dx * str, ny = dy * str, nz = 1.0;
        const inv = 1 / Math.hypot(nx, ny, nz);
        const p = (y0 + x) * 4;
        dst[p] = clampByte((nx * inv * 0.5 + 0.5) * 255);
        dst[p + 1] = clampByte((ny * inv * 0.5 + 0.5) * 255);
        dst[p + 2] = clampByte((nz * inv * 0.5 + 0.5) * 255);
        dst[p + 3] = 255;
      }
    }
    ng.putImageData(nImg, 0, 0);
  } else if (ng) {
    ng.fillStyle = '#8080ff';
    ng.fillRect(0, 0, sz, sz);
  }

  return {
    map: finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 18, ry: 8, anisotropy: 8, srgb: true }),
    normalMap: finalizeCanvasTex(THREE, tracker, nc, { repeat: true, rx: 18, ry: 8, anisotropy: 8, srgb: false }),
    roughnessMap: finalizeCanvasTex(THREE, tracker, rc, { repeat: true, rx: 18, ry: 8, anisotropy: 8, srgb: false }),
  };
}

/**
 * 专属贴图 15：广场礼阶与石台切凿条石 PBR 三通道（用于喷泉圆阶、飞舟礼台四阶石梯、入口缘石与树池底阶）
 * - 长条精凿石板深灰缝 AO + 单块 ±10% 明暗微差 + 踏步前沿微磨 vs 粗凿颗粒哑光（dry roughness 0.72–0.92）
 */
function createPlazaStepStonePbrTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, normalMap: null, roughnessMap: null };
  }
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const hc = document.createElement('canvas');
  hc.width = w; hc.height = h;
  const hg = hc.getContext('2d');
  const rc = document.createElement('canvas');
  rc.width = w; rc.height = h;
  const rg = rc.getContext('2d');
  if (!g || !hg || !rg) return { map: null, normalMap: null, roughnessMap: null };

  const rng = makeRng(256733);
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));

  g.fillStyle = '#4c586c';
  g.fillRect(0, 0, w, h);
  hg.fillStyle = 'rgb(28,28,28)';
  hg.fillRect(0, 0, w, h);
  rg.fillStyle = 'rgb(240,240,240)';
  rg.fillRect(0, 0, w, h);

  const courses = 4;
  const ch = h / courses;
  const slabSplits = [
    [0.28, 0.36, 0.36],
    [0.34, 0.26, 0.40],
    [0.25, 0.38, 0.37],
    [0.37, 0.31, 0.32],
  ];
  const courseOff = [0.0, 0.48, 0.22, 0.67];
  for (let row = 0; row < courses; row++) {
    const y0 = row * ch;
    let cx = courseOff[row] * w;
    for (let col = 0; col < slabSplits[row].length; col++) {
      const bw = slabSplits[row][col] * w;
      const joint = 2.6;
      const toneMul = 0.90 + rng() * 0.20;
      const tint = (rng() - 0.5) * 8;
      const sr = clampByte(209 * toneMul + tint * 0.35);
      const sg = clampByte(218 * toneMul + tint * 0.15);
      const sb = clampByte(230 * toneMul - tint * 0.35);
      const hTop = clampByte(204 + (rng() - 0.5) * 20);
      const rBody = clampByte(196 + rng() * 24); // 0.77–0.86
      const rEdge = clampByte(Math.min(235, rBody + 16)); // 0.84–0.92
      const rTread = clampByte(Math.max(184, rBody - 12)); // 0.72–0.77

      const bxRaw = cx % w;
      for (const ox of [0, -w, w]) {
        const bx = bxRaw + ox;
        if (bx + bw < -4 || bx > w + 4) continue;
        const ix = bx + joint;
        const iy = y0 + joint;
        const iw = Math.max(12, bw - joint * 2);
        const ih = Math.max(12, ch - joint * 2);

        // 深缝 AO 倒角肩
        g.fillStyle = `rgb(${clampByte(sr * 0.76)},${clampByte(sg * 0.77)},${clampByte(sb * 0.80)})`;
        g.fillRect(ix - 0.8, iy - 0.8, iw + 1.6, ih + 1.6);
        hg.fillStyle = 'rgb(126,126,126)';
        hg.fillRect(ix - 0.8, iy - 0.8, iw + 1.6, ih + 1.6);
        rg.fillStyle = `rgb(${rEdge},${rEdge},${rEdge})`;
        rg.fillRect(ix - 0.8, iy - 0.8, iw + 1.6, ih + 1.6);

        // 切凿踏步石主面（上沿微亮倒角、底沿自然接触暗带）
        const gr = g.createLinearGradient(0, iy, 0, iy + ih);
        gr.addColorStop(0.0, `rgb(${clampByte(sr * 1.05)},${clampByte(sg * 1.04)},${clampByte(sb * 1.03)})`);
        gr.addColorStop(0.22, `rgb(${sr},${sg},${sb})`);
        gr.addColorStop(0.84, `rgb(${clampByte(sr * 0.94)},${clampByte(sg * 0.95)},${clampByte(sb * 0.96)})`);
        gr.addColorStop(1.0, `rgb(${clampByte(sr * 0.83)},${clampByte(sg * 0.85)},${clampByte(sb * 0.88)})`);
        g.fillStyle = gr;
        g.fillRect(ix + 1.6, iy + 1.6, iw - 3.2, ih - 3.2);

        hg.fillStyle = `rgb(${hTop},${hTop},${hTop})`;
        hg.fillRect(ix + 2.2, iy + 2.2, iw - 4.4, ih - 4.4);

        const rgGrad = rg.createLinearGradient(0, iy, 0, iy + ih);
        rgGrad.addColorStop(0.0, `rgb(${rTread},${rTread},${rTread})`);
        rgGrad.addColorStop(0.32, `rgb(${rBody},${rBody},${rBody})`);
        rgGrad.addColorStop(1.0, `rgb(${rEdge},${rEdge},${rEdge})`);
        rg.fillStyle = rgGrad;
        rg.fillRect(ix + 2.0, iy + 2.0, iw - 4.0, ih - 4.0);
      }
      cx += bw;
    }
  }

  for (let i = 0; i < 1400; i++) {
    const sx = rng() * w;
    const sy = rng() * h;
    const sw = 1.2 + rng() * 3.2;
    const sh = 1.0 + rng() * 2.2;
    const isPit = rng() < 0.30;
    const colStyle = isPit ? 'rgba(62,74,94,0.18)' : 'rgba(244,249,255,0.15)';
    const hv = isPit ? clampByte(108 + rng() * 42) : clampByte(210 + rng() * 30);
    const rv = isPit ? clampByte(222 + rng() * 16) : clampByte(186 + rng() * 24);
    for (const ox of [0, -w, w]) {
      const px = sx + ox;
      if (px < -4 || px > w + 4) continue;
      g.fillStyle = colStyle;
      g.fillRect(px, sy, sw, sh);
      hg.fillStyle = `rgba(${hv},${hv},${hv},0.38)`;
      hg.fillRect(px, sy, sw, sh);
      rg.fillStyle = `rgba(${rv},${rv},${rv},0.44)`;
      rg.fillRect(px, sy, sw, sh);
    }
  }

  const nc = document.createElement('canvas');
  nc.width = w; nc.height = h;
  const ng = nc.getContext('2d');
  if (ng && typeof hg.getImageData === 'function' && typeof ng.createImageData === 'function') {
    const hImg = hg.getImageData(0, 0, w, h).data;
    const nImg = ng.createImageData(w, h);
    const dst = nImg.data;
    const str = 2.55;
    for (let y = 0; y < h; y++) {
      const ym = ((y - 1 + h) % h) * w;
      const y0 = y * w;
      const yp = ((y + 1) % h) * w;
      for (let x = 0; x < w; x++) {
        const xm = (x - 1 + w) % w;
        const xp = (x + 1) % w;
        const tl = hImg[(ym + xm) * 4] / 255;
        const t = hImg[(ym + x) * 4] / 255;
        const tr = hImg[(ym + xp) * 4] / 255;
        const l = hImg[(y0 + xm) * 4] / 255;
        const r = hImg[(y0 + xp) * 4] / 255;
        const bl = hImg[(yp + xm) * 4] / 255;
        const b = hImg[(yp + x) * 4] / 255;
        const br = hImg[(yp + xp) * 4] / 255;
        const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
        const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
        const nx = -dx * str, ny = dy * str, nz = 1.0;
        const inv = 1 / Math.hypot(nx, ny, nz);
        const p = (y0 + x) * 4;
        dst[p] = clampByte((nx * inv * 0.5 + 0.5) * 255);
        dst[p + 1] = clampByte((ny * inv * 0.5 + 0.5) * 255);
        dst[p + 2] = clampByte((nz * inv * 0.5 + 0.5) * 255);
        dst[p + 3] = 255;
      }
    }
    ng.putImageData(nImg, 0, 0);
  } else if (ng) {
    ng.fillStyle = '#8080ff';
    ng.fillRect(0, 0, w, h);
  }

  return {
    map: finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 3, ry: 1.5, anisotropy: 8, srgb: true }),
    normalMap: finalizeCanvasTex(THREE, tracker, nc, { repeat: true, rx: 3, ry: 1.5, anisotropy: 8, srgb: false }),
    roughnessMap: finalizeCanvasTex(THREE, tracker, rc, { repeat: true, rx: 3, ry: 1.5, anisotropy: 8, srgb: false }),
  };
}

/**
 * 广场干湿石缘对比着色器（严格保持主广场干爽颗粒哑光 0.72–0.92，仅在喷泉水雾外圈与南北石墙滴水缘呈现自然微润暗湿边缘）
 */
function applyPlazaDampMarginShader(mat, {
  fountainX = 0.4,
  fountainZ = -4.2,
  fountainInnerR = 4.25,
  fountainOuterR = 5.75,
  northWallZ = -9.15,
  southCurbZ = 3.55,
  dampDarken = 0.80,
  dampRoughness = 0.44,
  cacheTag = 'sfp_plaza_damp',
} = {}) {
  if (!mat || !mat.isMaterial) return mat;
  const prevOnBeforeCompile = typeof mat.onBeforeCompile === 'function' ? mat.onBeforeCompile : null;
  const prevCacheKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey : null;
  const uniforms = {
    uDampFountainXZ: { value: [fountainX, fountainZ] },
    uDampFountainR: { value: [fountainInnerR, fountainOuterR] },
    uDampNorthZ: { value: northWallZ },
    uDampSouthZ: { value: southCurbZ },
    uDampDarken: { value: dampDarken },
    uDampRoughness: { value: dampRoughness },
  };
  mat.customProgramCacheKey = () => {
    const base = prevCacheKey ? String(prevCacheKey.call(mat) || '') : (mat.type || 'mat');
    return `${base}_${cacheTag}_v1`;
  };
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevOnBeforeCompile) prevOnBeforeCompile.call(mat, shader, renderer);
    if (shader.fragmentShader.includes('/* SFP_PLAZA_DAMP_MARGIN */')) return;
    shader.uniforms.uDampFountainXZ = uniforms.uDampFountainXZ;
    shader.uniforms.uDampFountainR = uniforms.uDampFountainR;
    shader.uniforms.uDampNorthZ = uniforms.uDampNorthZ;
    shader.uniforms.uDampSouthZ = uniforms.uDampSouthZ;
    shader.uniforms.uDampDarken = uniforms.uDampDarken;
    shader.uniforms.uDampRoughness = uniforms.uDampRoughness;

    if (shader.vertexShader.includes('#include <common>') && shader.vertexShader.includes('#include <project_vertex>')) {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPlazaDampPos;\n')
        .replace(
          '#include <project_vertex>',
          /* glsl */ `
          {
            vec4 dampWorldP = modelMatrix * vec4( transformed, 1.0 );
            vPlazaDampPos = dampWorldP.xyz;
          }
          #include <project_vertex>
          `
        );
    }

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      /* glsl */ `
      #include <common>
      /* SFP_PLAZA_DAMP_MARGIN */
      varying vec3 vPlazaDampPos;
      uniform vec2 uDampFountainXZ;
      uniform vec2 uDampFountainR;
      uniform float uDampNorthZ;
      uniform float uDampSouthZ;
      uniform float uDampDarken;
      uniform float uDampRoughness;
      float sfpDampHash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float sfpDampNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(sfpDampHash(i), sfpDampHash(i + vec2(1.0, 0.0)), u.x),
          mix(sfpDampHash(i + vec2(0.0, 1.0)), sfpDampHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      `
    );

    if (shader.fragmentShader.includes('#include <color_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        float wPlazaDampMask = 0.0;
        {
          float dn = sfpDampNoise(vPlazaDampPos.xz * 0.95) * 0.65 + sfpDampNoise(vPlazaDampPos.xz * 2.35 + vec2(3.7, -5.1)) * 0.35;
          float nBreak = (dn - 0.5) * 0.65;
          float fDist = length(vPlazaDampPos.xz - uDampFountainXZ) + nBreak;
          float fountainMist = (1.0 - smoothstep(uDampFountainR.x, uDampFountainR.y, fDist)) * 0.85;
          float northDrip = (1.0 - smoothstep(0.0, 1.15, (vPlazaDampPos.z - uDampNorthZ) + nBreak * 0.55)) * 0.62;
          float southDrip = smoothstep(uDampSouthZ - 0.55, uDampSouthZ + 0.65, vPlazaDampPos.z + nBreak * 0.45) * 0.52;
          wPlazaDampMask = clamp(max(fountainMist, max(northDrip, southDrip)), 0.0, 0.86);
          diffuseColor.rgb *= mix(1.0, uDampDarken, wPlazaDampMask);
        }
        `
      );
    }

    if (shader.fragmentShader.includes('#include <roughnessmap_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, min(roughnessFactor, uDampRoughness), wPlazaDampMask * 0.78);
        `
      );
    }
  };
  mat.needsUpdate = true;
  return mat;
}

/**
 * 精密机械浑天仪构件工坊：倒角渐开线齿轮、刻齿刻度度环、3D 多面体测地星笼
 * 对标单件精雕机械浑天仪：复古黄铜 #C2A054 与发蓝精钢 #232D3F 交替层次，全程零 NaN、零 GC、tracker 全量释放
 */
function buildBeveledGearGeo(THREE, tracker, {
  outerR = 0.36,
  rootR = 0.28,
  boreR = 0.08,
  teeth = 18,
  thickness = 0.05,
  bevel = 0.008,
} = {}) {
  const n = Math.max(6, Math.round(teeth));
  const oR = Math.max(0.012, Number(outerR) || 0.36);
  const rR = Math.max(0.008, Math.min(oR * 0.94, Number(rootR) || oR * 0.78));
  const bR = Math.max(0, Math.min(rR * 0.84, Number(boreR) || 0));
  const bev = Math.max(0.001, Math.min(thickness * 0.35, Number(bevel) || 0.006));
  const step = (Math.PI * 2) / n;
  const shape = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const a0 = i * step;
    const p0a = a0 + step * 0.06;
    const p1a = a0 + step * 0.22;
    const p2a = a0 + step * 0.46;
    const p3a = a0 + step * 0.62;
    if (i === 0) shape.moveTo(Math.cos(p0a) * rR, Math.sin(p0a) * rR);
    else shape.lineTo(Math.cos(p0a) * rR, Math.sin(p0a) * rR);
    shape.lineTo(Math.cos(p1a) * oR, Math.sin(p1a) * oR);
    shape.lineTo(Math.cos(p2a) * oR, Math.sin(p2a) * oR);
    shape.lineTo(Math.cos(p3a) * rR, Math.sin(p3a) * rR);
  }
  shape.closePath();
  if (bR > 0.002) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, bR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const extrudeDepth = Math.max(0.003, thickness - bev * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 2,
    curveSegments: 24,
  });
  geo.translate(0, 0, -extrudeDepth * 0.5);
  return tracker.geo(geo);
}

function buildNotchedDegreeRing(THREE, tracker, {
  radius = 1.48,
  bandWidth = 0.10,
  thickness = 0.062,
  bevel = 0.010,
  teethCount = 48,
  toothHeight = 0.056,
  toothWidth = 0.032,
  majorEvery = 4,
  ringMat,
  accentMat,
  studMat = null,
  withTrunnions = true,
  trunnionAxis = 'y',
  name = 'armillary_notched_ring',
} = {}) {
  const g = new THREE.Group();
  g.name = name;
  const rOut = radius + bandWidth * 0.5;
  const rIn = Math.max(0.015, radius - bandWidth * 0.5);
  const bev = Math.max(0.001, Math.min(thickness * 0.34, bandWidth * 0.22, bevel));

  // 1. 倒角平截面环身（ExtrudeGeometry 精准方肩倒角，彻底替代素圆管！）
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, rOut, 0, Math.PI * 2, false);
  const innerHole = new THREE.Path();
  innerHole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
  ringShape.holes.push(innerHole);
  const depth = Math.max(0.004, thickness - bev * 2);
  const ringGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 2,
    curveSegments: 48,
  });
  ringGeo.translate(0, 0, -depth * 0.5);
  const ringMesh = new THREE.Mesh(tracker.geo(ringGeo), ringMat);
  g.add(ringMesh);

  // 2. 异色精钢/黄铜内外阶梯镶边压线
  const innerLip = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(rIn + bev * 0.55, Math.max(0.003, thickness * 0.18), 8, 48)),
    accentMat
  );
  const outerLip = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(rOut - bev * 0.45, Math.max(0.0025, thickness * 0.12), 6, 48)),
    accentMat
  );
  g.add(innerLip, outerLip);

  // 3. 外缘径向精雕度尺刻齿（单次 InstancedMesh 高效合批，每 majorEvery 齿加高为方位刻度齿）
  const nTeeth = Math.max(8, Math.round(teethCount));
  const toothGeo = tracker.geo(new THREE.BoxGeometry(toothHeight, toothWidth, Math.max(0.006, thickness * 0.72)));
  const toothInst = new THREE.InstancedMesh(toothGeo, ringMat, nTeeth);
  const majorCount = Math.floor(nTeeth / Math.max(1, majorEvery));
  const studInst = majorCount > 0 && (studMat || accentMat)
    ? new THREE.InstancedMesh(
        tracker.geo(new THREE.OctahedronGeometry(Math.max(0.006, bandWidth * 0.34), 0)),
        studMat || accentMat,
        majorCount
      )
    : null;
  const td = new THREE.Object3D();
  let sIdx = 0;
  for (let i = 0; i < nTeeth; i++) {
    const a = (i / nTeeth) * Math.PI * 2;
    const isMajor = i % Math.max(1, majorEvery) === 0;
    const sx = isMajor ? 1.48 : 1.0;
    const sy = isMajor ? 1.28 : 1.0;
    const sz = isMajor ? 1.15 : 1.0;
    const rPos = rOut + (toothHeight * sx) * 0.42;
    td.position.set(Math.cos(a) * rPos, Math.sin(a) * rPos, 0);
    td.rotation.set(0, 0, a);
    td.scale.set(sx, sy, sz);
    td.updateMatrix();
    toothInst.setMatrixAt(i, td.matrix);
    if (isMajor && studInst && sIdx < majorCount) {
      td.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      td.rotation.set(0, 0, a);
      td.scale.set(1, 1, 1.35);
      td.updateMatrix();
      studInst.setMatrixAt(sIdx++, td.matrix);
    }
  }
  toothInst.instanceMatrix.needsUpdate = true;
  g.add(toothInst);
  if (studInst) {
    studInst.instanceMatrix.needsUpdate = true;
    g.add(studInst);
  }

  // 4. 对向机械耳轴套（Trunnion Pivot Collars，与邻环形成真实机械支枢咬合）
  if (withTrunnions) {
    const trunnionR = Math.max(0.008, thickness * 0.44);
    const trunnionLen = Math.max(0.018, bandWidth * 1.45);
    const trGeo = tracker.geo(new THREE.CylinderGeometry(trunnionR, trunnionR * 1.15, trunnionLen, 8));
    const nutGeo = tracker.geo(new THREE.CylinderGeometry(trunnionR * 1.45, trunnionR * 1.45, trunnionLen * 0.34, 6));
    [-1, 1].forEach((sgn) => {
      const tr = new THREE.Mesh(trGeo, accentMat);
      const nut = new THREE.Mesh(nutGeo, ringMat);
      if (trunnionAxis === 'x') {
        tr.rotation.z = Math.PI * 0.5;
        nut.rotation.z = Math.PI * 0.5;
        tr.position.set(sgn * (radius + bandWidth * 0.2), 0, 0);
        nut.position.set(sgn * (rOut + trunnionLen * 0.25), 0, 0);
      } else {
        tr.position.set(0, sgn * (radius + bandWidth * 0.2), 0);
        nut.position.set(0, sgn * (rOut + trunnionLen * 0.25), 0);
      }
      g.add(tr, nut);
    });
  }

  return g;
}

function buildGeodesicStarCage(THREE, tracker, {
  radius = 0.48,
  detail = 1,
  strutRadius = 0.014,
  cageMat,
  nodeMat,
  orbitWireMat = null,
  orbMat = null,
  orbitSpecs = [],
  name = 'armillary_geodesic_cage',
} = {}) {
  const g = new THREE.Group();
  g.name = name;
  const tmpGeo = new THREE.IcosahedronGeometry(radius, detail);
  const posAttr = tmpGeo.attributes.position;
  const indexAttr = tmpGeo.index;

  const vertMap = new Map();
  const uniqueVerts = [];
  const edgeMap = new Map();
  const uniqueEdges = [];

  const getVertIdx = (vx, vy, vz) => {
    const key = `${Math.round(vx * 1000)},${Math.round(vy * 1000)},${Math.round(vz * 1000)}`;
    if (vertMap.has(key)) return vertMap.get(key);
    const id = uniqueVerts.length;
    vertMap.set(key, id);
    uniqueVerts.push(new THREE.Vector3(vx, vy, vz));
    return id;
  };
  const addEdge = (aId, bId) => {
    if (aId === bId) return;
    const lo = aId < bId ? aId : bId;
    const hi = aId < bId ? bId : aId;
    const ek = `${lo}_${hi}`;
    if (!edgeMap.has(ek)) {
      edgeMap.set(ek, true);
      uniqueEdges.push([lo, hi]);
    }
  };

  if (indexAttr) {
    for (let i = 0; i < indexAttr.count; i += 3) {
      const i0 = indexAttr.getX(i);
      const i1 = indexAttr.getX(i + 1);
      const i2 = indexAttr.getX(i + 2);
      const v0 = getVertIdx(posAttr.getX(i0), posAttr.getY(i0), posAttr.getZ(i0));
      const v1 = getVertIdx(posAttr.getX(i1), posAttr.getY(i1), posAttr.getZ(i1));
      const v2 = getVertIdx(posAttr.getX(i2), posAttr.getY(i2), posAttr.getZ(i2));
      addEdge(v0, v1);
      addEdge(v1, v2);
      addEdge(v2, v0);
    }
  } else {
    for (let i = 0; i < posAttr.count; i += 3) {
      const v0 = getVertIdx(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
      const v1 = getVertIdx(posAttr.getX(i + 1), posAttr.getY(i + 1), posAttr.getZ(i + 1));
      const v2 = getVertIdx(posAttr.getX(i + 2), posAttr.getY(i + 2), posAttr.getZ(i + 2));
      addEdge(v0, v1);
      addEdge(v1, v2);
      addEdge(v2, v0);
    }
  }
  tmpGeo.dispose();

  // 实心六棱精钢测地晶笼支柱（InstancedMesh 单 DrawCall，真实立体切面与高光）
  if (uniqueEdges.length > 0) {
    const strutGeo = tracker.geo(new THREE.CylinderGeometry(strutRadius, strutRadius, 1.0, 6));
    const strutInst = new THREE.InstancedMesh(strutGeo, cageMat, uniqueEdges.length);
    const up = new THREE.Vector3(0, 1, 0);
    const xAxis = new THREE.Vector3(1, 0, 0);
    const mid = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const mat4 = new THREE.Matrix4();
    const scl = new THREE.Vector3();

    for (let i = 0; i < uniqueEdges.length; i++) {
      const a = uniqueVerts[uniqueEdges[i][0]];
      const b = uniqueVerts[uniqueEdges[i][1]];
      dir.subVectors(b, a);
      const len = dir.length();
      if (len < 1e-5) continue;
      dir.divideScalar(len);
      mid.addVectors(a, b).multiplyScalar(0.5);
      if (dir.y < -0.9999) quat.setFromAxisAngle(xAxis, Math.PI);
      else quat.setFromUnitVectors(up, dir);
      scl.set(1, len, 1);
      mat4.compose(mid, quat, scl);
      strutInst.setMatrixAt(i, mat4);
    }
    strutInst.instanceMatrix.needsUpdate = true;
    g.add(strutInst);
  }

  // 测地笼顶点黄铜铆接星珠
  if (uniqueVerts.length > 0 && nodeMat) {
    const nodeGeo = tracker.geo(new THREE.OctahedronGeometry(strutRadius * 1.85, 0));
    const nodeInst = new THREE.InstancedMesh(nodeGeo, nodeMat, uniqueVerts.length);
    const nd = new THREE.Object3D();
    for (let i = 0; i < uniqueVerts.length; i++) {
      nd.position.copy(uniqueVerts[i]);
      nd.rotation.set(0, 0, 0);
      nd.scale.setScalar(1);
      nd.updateMatrix();
      nodeInst.setMatrixAt(i, nd.matrix);
    }
    nodeInst.instanceMatrix.needsUpdate = true;
    g.add(nodeInst);
  }

  // 纤细黄铜星轨丝环与公转微型黄铜行星球
  const orbitRings = [];
  if (orbitWireMat && Array.isArray(orbitSpecs)) {
    for (let i = 0; i < orbitSpecs.length; i++) {
      const os = orbitSpecs[i];
      const og = new THREE.Group();
      og.rotation.set(os.rx || 0, os.ry || 0, os.rz || 0);
      const wire = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(os.r, os.tube || Math.max(0.003, strutRadius * 0.55), 8, 44)),
        orbitWireMat
      );
      og.add(wire);
      if (os.orbR && (orbMat || nodeMat)) {
        const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(os.orbR, 12, 10)), orbMat || nodeMat);
        const ang = os.orbPhase || 0;
        orb.position.set(Math.cos(ang) * os.r, Math.sin(ang) * os.r, 0);
        og.add(orb);
      }
      g.add(og);
      orbitRings.push({ grp: og, speed: os.speed || 0.7 });
    }
  }
  g.userData.orbitRings = orbitRings;
  return g;
}

/* ============================================================================
 * 场景构建主入口
 * ============================================================================ */
export function buildScene(THREE, ctx) {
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
  const plazaPavingPbr = createPlazaFlagstonePbrTextures(THREE, tracker);
  const plazaStepPbr = createPlazaStepStonePbrTextures(THREE, tracker);
  const cobbleSrc = safeTex(() => worldTex?.wetCobble?.()) || {};
  const cobbleMapFallback = cloneTexSafe(THREE, tracker, cobbleSrc?.map, 16, 6, true);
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

  // 复用共享基础材质（全量安全 PBR 法线增强；石材去塑料高光；非自发光材质显式 emissiveIntensity: 0 避免审计误报）
  const whiteMarbleMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xe6eef9,
    map: porcelainStoneTex,
    roughness: 0.68,
    metalness: 0.04,
    emissiveIntensity: 0,
  }, 'marble', 3, 1.5, { normalStrength: 0.58 })));
  wetSurfaces.push({ mat: whiteMarbleMat, dryRough: 0.68, wetRough: 0.24, dryMetal: 0.04, wetMetal: 0.16 });

  const carvedMarbleMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xf1f6fd,
    roughness: 0.64,
    metalness: 0.04,
    emissiveIntensity: 0,
  }, 'marble', 2, 2, { normalStrength: 0.48 })));
  wetSurfaces.push({ mat: carvedMarbleMat, dryRough: 0.64, wetRough: 0.22, dryMetal: 0.04, wetMetal: 0.16 });

  // 广场礼阶与切凿条石专属 PBR 材质（深灰缝 AO + 单石 ±10% 微差 + 干爽颗粒哑光 roughness 0.72–0.92，严禁塑料油光）
  const plazaStepStoneMatParams = {
    color: 0xe6eef8,
    map: plazaStepPbr.map || porcelainStoneTex,
    roughness: plazaStepPbr.roughnessMap ? 1.0 : 0.84,
    metalness: 0.02,
    emissiveIntensity: 0,
  };
  if (plazaStepPbr.normalMap) {
    plazaStepStoneMatParams.normalMap = plazaStepPbr.normalMap;
    plazaStepStoneMatParams.normalScale = new THREE.Vector2(0.88, 0.88);
  }
  if (plazaStepPbr.roughnessMap) {
    plazaStepStoneMatParams.roughnessMap = plazaStepPbr.roughnessMap;
  } else {
    attachPbr(THREE, tracker, worldTex, plazaStepStoneMatParams, 'ashlar', 3, 1.5, { normalStrength: 0.78 });
  }
  const plazaStepStoneMat = tracker.mat(new THREE.MeshStandardMaterial(plazaStepStoneMatParams));
  wetSurfaces.push({
    mat: plazaStepStoneMat,
    dryRough: plazaStepPbr.roughnessMap ? 1.0 : 0.84,
    wetRough: 0.18,
    dryMetal: 0.02,
    wetMetal: 0.28,
    dryCol: new THREE.Color(0xe6eef8),
    wetCol: new THREE.Color(0x7a8ca6),
  });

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

  // 精密机械浑天仪专属双金材：提亮复古黄铜与发蓝精钢（含柔和暖金/蓝钢微金属自发光边光，告别夜色黑色剪影！）
  const antiqueBrassMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xd8b45e,
    roughness: 0.30,
    metalness: 0.72,
    emissive: new THREE.Color(0x6b4c18),
    emissiveIntensity: 0.28,
  }, 'marble', 2, 2, { normalStrength: 0.18, useRoughness: false })));
  const bluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x3b5075,
    roughness: 0.34,
    metalness: 0.68,
    emissive: new THREE.Color(0x1f355c),
    emissiveIntensity: 0.24,
  }, 'ashlar', 2, 2, { normalStrength: 0.26, useRoughness: false })));
  const burnishedGoldAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xedd07e,
    roughness: 0.24,
    metalness: 0.76,
    emissive: new THREE.Color(0x7c5a1d),
    emissiveIntensity: 0.30,
  }));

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

  // 1.1 广场主地面（深灰缝 AO + 单石 ±10% 明暗微差 + 干爽颗粒哑光 roughnessMap 0.72–0.92 对比微润边缘，严禁晴夜塑料油光！）
  const groundMatParams = {
    color: 0xd6e0ee,
    map: plazaPavingPbr.map || cobbleMapFallback,
    roughness: plazaPavingPbr.roughnessMap ? 1.0 : 0.86,
    metalness: 0.02,
    emissiveIntensity: 0,
  };
  if (plazaPavingPbr.normalMap) {
    groundMatParams.normalMap = plazaPavingPbr.normalMap;
    groundMatParams.normalScale = new THREE.Vector2(0.96, 0.96);
  }
  if (plazaPavingPbr.roughnessMap) {
    groundMatParams.roughnessMap = plazaPavingPbr.roughnessMap;
  } else {
    attachPbr(THREE, tracker, worldTex, groundMatParams, 'cobble', 16, 6, { normalStrength: 0.92, useRoughness: true });
  }
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial(groundMatParams));
  applyPlazaDampMarginShader(groundMat, {
    fountainX: 0.4,
    fountainZ: -4.2,
    fountainInnerR: 4.30,
    fountainOuterR: 5.75,
    northWallZ: -9.15,
    southCurbZ: 3.55,
    dampDarken: 0.80,
    dampRoughness: 0.44,
    cacheTag: 'sfp_ground_damp',
  });
  wetSurfaces.push({
    mat: groundMat,
    dryRough: plazaPavingPbr.roughnessMap ? 1.0 : 0.86,
    wetRough: 0.14,
    dryMetal: 0.02,
    wetMetal: 0.34,
    dryCol: new THREE.Color(0xd6e0ee),
    wetCol: new THREE.Color(0x5e708a),
  });

  const ground = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(66, 28)), groundMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.set(0, 0, -2.5);
  ground.receiveShadow = true;
  group.add(ground);

  // 雨天专属地面湿润反光覆层（y=0.024 高于星盘 0.018 覆盖全广场石砖与星盘；深蓝靛镜面 + 暖金灯映；晴夜 weather === 'clear' 严格关闭零积水！）
  let rainOnlyWetOverlay = null;
  if (typeof H.createWetGroundSheenOverlay === 'function') {
    rainOnlyWetOverlay = H.createWetGroundSheenOverlay(tracker, {
      width: 58,
      depth: 16,
      y: 0.024,
      centerX: 0,
      centerZ: -1.4,
      baseWetness: 0.0,
      alwaysWet: false,
      waterfront: false,
      lampPositions: [-11.45, -7.85, -3.66, 4.46, 9.35, 9.55],
      lampColor: 0xffd078,
      seed: 41,
      opacity: 0.86,
    });
    if (rainOnlyWetOverlay) {
      if (typeof rainOnlyWetOverlay.setWetness === 'function') rainOnlyWetOverlay.setWetness(0);
      rainOnlyWetOverlay.visible = false;
      if (rainOnlyWetOverlay.mesh) {
        rainOnlyWetOverlay.mesh.visible = false;
        rainOnlyWetOverlay.mesh.renderOrder = 2;
      }
      const origWetUpdate = rainOnlyWetOverlay.update;
      const gatedWetUpdate = (elapsed, env) => {
        const e = env || {};
        const wStr = String(e.weather || 'clear').toLowerCase();
        const rInt = typeof e.rainIntensity === 'number' ? e.rainIntensity : 0;
        const pLvl = Number.isFinite(e.puddleLevel) ? e.puddleLevel : 0;
        const shouldWet = wStr !== 'clear' && (rInt >= 0.05 || pLvl >= 0.05);
        rainOnlyWetOverlay.userData.wetGroundOverlayActive = shouldWet;
        group.userData.wetGroundOverlay = shouldWet;
        if (!shouldWet) {
          if (typeof rainOnlyWetOverlay.setWetness === 'function') rainOnlyWetOverlay.setWetness(0);
          rainOnlyWetOverlay.visible = false;
          if (rainOnlyWetOverlay.mesh) rainOnlyWetOverlay.mesh.visible = false;
          return;
        }
        const targetWet = Math.min(0.95, Math.max(0.72, rInt * 1.18, pLvl));
        if (typeof rainOnlyWetOverlay.setWetness === 'function') rainOnlyWetOverlay.setWetness(targetWet);
        rainOnlyWetOverlay.visible = true;
        if (typeof origWetUpdate === 'function') origWetUpdate(elapsed, e);
        const wetUniforms = rainOnlyWetOverlay.mesh && rainOnlyWetOverlay.mesh.material && rainOnlyWetOverlay.mesh.material.uniforms;
        if (wetUniforms) {
          if (wetUniforms.uSkyZenith && wetUniforms.uSkyZenith.value) wetUniforms.uSkyZenith.value.setHex(0x06102c);
          if (wetUniforms.uSkyTint && wetUniforms.uSkyTint.value) wetUniforms.uSkyTint.value.setHex(0x132c62);
          if (wetUniforms.uLampColor && wetUniforms.uLampColor.value) wetUniforms.uLampColor.value.setHex(0xffd078);
        }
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

  // 1.2 中央巨型十二星座镀金星盘广场嵌饰（1024×1024 超清 + 16x 各向异性采样 + 亚光精磨大理石防塑料反光；雨夜转为深蓝靛高镜面对比）
  const zodiacMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: zodiacTex,
    transparent: true,
    roughness: 0.76,
    metalness: 0.08,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.14,
  }));
  wetSurfaces.push({
    mat: zodiacMat,
    dryRough: 0.76,
    wetRough: 0.08,
    dryMetal: 0.08,
    wetMetal: 0.44,
    dryCol: new THREE.Color(0xffffff),
    wetCol: new THREE.Color(0x6e88b8),
  });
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

  // 1.3 东西入口通衢外段切凿条石镶边（接入精砌条石 PBR，严格退守东西城门入口外段）
  const northApproachCurbGeo = tracker.geo(new THREE.BoxGeometry(5.6, 0.07, 0.30));
  const southApproachCurbGeo = tracker.geo(new THREE.BoxGeometry(11.0, 0.07, 0.30));
  [
    { x: -22.0, z: -2.95, geo: northApproachCurbGeo },
    { x: 22.2,  z: -2.95, geo: northApproachCurbGeo },
    { x: -19.2, z: 3.25,  geo: southApproachCurbGeo },
    { x: 19.3,  z: 3.25,  geo: southApproachCurbGeo },
  ].forEach((cb) => {
    const curb = new THREE.Mesh(cb.geo, plazaStepStoneMat);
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
  // 西拱坊：王都皇家纹章主旗 (1:1 零拉伸) | 东拱坊：阿斯拉星穹主旗 (2:3 零拉伸)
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

  // 广场边缘多树种高挑行道树（严格锁死 4 处已验零穿模坐标，5.7–5.9m 自然高树 + 银白桦 / 绯红枫 / 冰紫树 / 鎏金白桦交替韵律！）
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
  const treeFallenLeafGeo = tracker.geo(new THREE.CircleGeometry(0.048, 5));
  treeFallenLeafGeo.rotateX(-Math.PI * 0.5);
  const treeSpecs = [
    { x: -26.80, z: -5.60, style: 'silverBirch', scale: 0.86, seed: 11, name: 'west_silver_birch',     ry: Math.PI, leafCol: 0xeadf98, isBirch: true },
    { x: -9.85,  z: -7.25, style: 'silverBirch', scale: 0.86, seed: 17, name: 'mid_left_silver_birch', ry: 0.45,    leafCol: 0xeadf98, isBirch: true },
    { x: -7.20,  z: -5.35, style: 'mapleRed',    scale: 0.94, seed: 23, name: 'left_red_maple',        ry: 0,       leafCol: 0xe85a3e, polishMaple: true },
    { x: 7.40,   z: -5.45, style: 'iceViolet',   scale: 0.94, seed: 37, name: 'right_ice_violet',      ry: 0,       leafCol: 0xbba4f8, polishViolet: true },
    { x: 10.35,  z: -7.15, style: 'birchGold',   scale: 0.85, seed: 43, name: 'mid_right_gold_birch',  ry: -0.60,   leafCol: 0xf2c444, isBirch: true },
    { x: 26.80,  z: -5.55, style: 'birchGold',   scale: 0.82, seed: 51, name: 'east_gold_birch',       ry: 0,       leafCol: 0xf2c444, isBirch: true },
  ];
  const treeTmpMat4 = new THREE.Matrix4();
  const treeTmpPos = new THREE.Vector3();
  const treeTmpQuat = new THREE.Quaternion();
  const treeTmpScl = new THREE.Vector3();
  const treeTmpCol = new THREE.Color();
  const mapleWarmTop = new THREE.Color(0xf47a4a);
  const mapleRichRuby = new THREE.Color(0xcc4c56);
  const mapleBacklitCoral = new THREE.Color(0xe05848);
  const violetSoftLift = new THREE.Color(0xa694f0);

  treeSpecs.forEach((td, tidx) => {
    const planter = new THREE.Group();
    planter.name = `tree_planter_${td.name}`;
    planter.position.set(td.x, 0, td.z);
    const pStep0 = new THREE.Mesh(treePlanterStep0Geo, plazaStepStoneMat);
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
    // 树池土面点缀与树种匹配的细碎落叶（严格约束在 r <= 0.55 树池内缘零溢出）
    const pLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: td.leafCol,
      roughness: 0.84,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }));
    const pLeafInst = new THREE.InstancedMesh(treeFallenLeafGeo, pLeafMat, 10);
    const ld = new THREE.Object3D();
    for (let li = 0; li < 10; li++) {
      const la = (li / 10) * Math.PI * 2 + td.seed * 0.41;
      const lr = 0.28 + ((li * 37 + td.seed) % 10) * 0.027;
      ld.position.set(Math.cos(la) * lr, 0.466 + (li % 2) * 0.002, Math.sin(la) * lr);
      ld.rotation.set(0, la * 1.7, 0);
      ld.scale.set(0.85 + (li % 3) * 0.18, 1, 0.72 + (li % 2) * 0.24);
      ld.updateMatrix();
      pLeafInst.setMatrixAt(li, ld.matrix);
    }
    pLeafInst.instanceMatrix.needsUpdate = true;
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
    planter.add(pStep0, pStep1, pWall, pBlueBand, pCoping, pGoldTop, pGoldBot, pSoil, pLeafInst);
    group.add(planter);

    const tr = H.createStylizedTree(tracker, { style: td.style, scale: td.scale, seed: td.seed, inPlanter: true });
    tr.group.name = `tree_canopy_${td.name}`;
    tr.group.userData.treeIndex = tidx;
    if (td.ry) tr.group.rotation.y = td.ry;
    tr.group.position.set(td.x, 0.32, td.z);

    // 树皮与树冠精修（独立遍历，不污染共享纹理）
    tr.group.traverse((node) => {
      if (td.isBirch && node.isMesh && !node.isInstancedMesh && node.material && node.material.map) {
        // 银白黑纹白桦树干夜色轻度月光提亮（经 emissiveMap 完整保留黑色横纹皮孔高对比！）
        node.material.emissive = new THREE.Color(0xcbd8ec);
        node.material.emissiveMap = node.material.map;
        node.material.emissiveIntensity = 0.16;
        node.material.needsUpdate = true;
      }
      if (node.isInstancedMesh && node.instanceColor) {
        if (td.polishMaple) {
          // 1) 柔化红枫顶层枯绿/暗部，转向通透绯红珊瑚暖橙；2) 微收低垂叶簇确保与路灯灯顶留出清晰安全间距
          for (let ci = 0; ci < node.count; ci++) {
            node.getMatrixAt(ci, treeTmpMat4);
            treeTmpMat4.decompose(treeTmpPos, treeTmpQuat, treeTmpScl);
            if (treeTmpPos.y < 3.05) {
              const lift = (3.05 - treeTmpPos.y) * 0.56;
              treeTmpPos.y += lift;
              treeTmpPos.x *= 0.85;
              treeTmpPos.z *= 0.85;
              treeTmpScl.multiplyScalar(0.86);
              treeTmpMat4.compose(treeTmpPos, treeTmpQuat, treeTmpScl);
              node.setMatrixAt(ci, treeTmpMat4);
            }
            node.getColorAt(ci, treeTmpCol);
            const luma = treeTmpCol.r * 0.299 + treeTmpCol.g * 0.587 + treeTmpCol.b * 0.114;
            if (treeTmpPos.y > 4.2 || treeTmpCol.g > treeTmpCol.r * 0.68) {
              treeTmpCol.lerp(mapleWarmTop, 0.42);
            }
            if (treeTmpPos.y < 4.15 || luma < 0.28) {
              const lowerLift = treeTmpPos.y < 3.65 ? 0.50 : 0.32;
              treeTmpCol.lerp(treeTmpPos.y < 3.75 ? mapleBacklitCoral : mapleRichRuby, lowerLift);
            }
            node.setColorAt(ci, treeTmpCol);
          }
          node.instanceMatrix.needsUpdate = true;
          node.instanceColor.needsUpdate = true;
          if (node.material) {
            node.material.emissive = new THREE.Color(0x5a1e1c);
            node.material.emissiveIntensity = 0.26;
          }
        } else if (td.polishViolet) {
          // 提亮冰紫树冠下部与内层死黑阴影，保持梦幻清透的冰紫夜色过渡
          for (let ci = 0; ci < node.count; ci++) {
            node.getMatrixAt(ci, treeTmpMat4);
            treeTmpMat4.decompose(treeTmpPos, treeTmpQuat, treeTmpScl);
            node.getColorAt(ci, treeTmpCol);
            const luma = treeTmpCol.r * 0.299 + treeTmpCol.g * 0.587 + treeTmpCol.b * 0.114;
            if (treeTmpPos.y < 3.75 || luma < 0.26) {
              const liftW = treeTmpPos.y < 3.35 ? 0.56 : 0.36;
              treeTmpCol.lerp(violetSoftLift, liftW);
              node.setColorAt(ci, treeTmpCol);
            }
          }
          node.instanceColor.needsUpdate = true;
          if (node.material) {
            node.material.emissive = new THREE.Color(0x3b2f72);
            node.material.emissiveIntensity = 0.24;
          }
        } else if (td.isBirch && node.material) {
          node.material.emissive = new THREE.Color(0x2e2a18);
          node.material.emissiveIntensity = 0.14;
        }
      }
    });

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

  // 极远景阿斯拉双尖塔、王都旧钟楼与皇宫天际线剪影（z: -28 ~ -36）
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
    { x: 11.5, w: 4.0, h: 21, z: -30, spire: 7.5, cyan: true }, // 阿斯拉西塔
    { x: 17.5, w: 4.0, h: 22.5, z: -30, spire: 8.0, cyan: true }, // 阿斯拉东塔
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

  // 2.1 雕花铁艺灯柱与节日彩杆（广场主视野 4 盏双头铁艺路灯配通透暖琥珀金 #FFD078 体积光锥与双层清晰暖金石砖光池！）
  const lampSpecs = [
    { x: -14.70, z: -2.55, h: 4.95, doubleHead: false, color: 0xffd078, heroCone: false }, // 西段蜜糖屋与占星帐间独立位
    { x: -11.45, z: -2.65, h: 4.95, doubleHead: true,  color: 0xffd078, heroCone: true  }, // 广场西中双头铁艺暖金路灯（配暖金体积光锥与光池）
    { x: -3.66,  z: -7.55, h: 5.15, doubleHead: true,  color: 0xffd078, heroCone: true  }, // 中央日晷喷泉西北双头暖金路灯（配暖金体积光锥与光池）
    { x: 4.46,   z: -7.55, h: 5.15, doubleHead: true,  color: 0xffd078, heroCone: true  }, // 中央日晷喷泉东北双头暖金路灯（配暖金体积光锥与光池）
    { x: 21.05,  z: -7.55, h: 4.85, doubleHead: false, color: 0xffd078, heroCone: false }, // 东侧飞舟码头东北后院独立位
    { x: -18.95, z: 2.90,  h: 4.50, doubleHead: false, color: 0xffd078, heroCone: false }, // 南西外侧通衢独立位
    { x: -12.95, z: 3.00,  h: 4.50, doubleHead: false, color: 0x93c5fd, heroCone: false }, // 南中西独立位
    { x: 9.55,   z: 3.00,  h: 4.50, doubleHead: true,  color: 0xffd078, heroCone: true  }, // 广场东前双头铁艺暖金路灯（配暖金体积光锥与光池）
    { x: 17.00,  z: 2.95,  h: 4.50, doubleHead: false, color: 0x93c5fd, heroCone: false }, // 南东独立位
    { x: 19.50,  z: 2.95,  h: 4.50, doubleHead: false, color: 0xffd078, heroCone: false }, // 南东外侧通衢独立位
  ];
  const lampPlinth0Geo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.32, 0.13, 8));
  const lampPlinth1Geo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.27, 0.14, 8));
  const lampPlinthRingGeo = tracker.geo(new THREE.TorusGeometry(0.25, 0.016, 6, 16));
  const lampCrownRingGeo = tracker.geo(new THREE.TorusGeometry(0.145, 0.016, 6, 16));
  const lampPoolGeo = tracker.geo(new THREE.CircleGeometry(2.55, 28));
  lampPoolGeo.rotateX(-Math.PI * 0.5);
  const lampInnerPoolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
  lampInnerPoolGeo.rotateX(-Math.PI * 0.5);

  function createStreetLampConeMat(colHex) {
    return tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: {
        uColor: { value: new THREE.Color(colHex) },
        uOpacity: { value: 0.18 },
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
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          if (uOpacity <= 0.002) discard;
          float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
          float edgeSoft = pow(smoothstep(0.08, 0.90, ndv), 1.55);
          float topFade = smoothstep(1.0, 0.82, vUv.y);
          float botFade = smoothstep(0.0, 0.34, vUv.y);
          float vGrad = mix(0.42, 1.22, pow(vUv.y, 0.72));
          float alpha = edgeSoft * topFade * botFade * vGrad * uOpacity;
          if (alpha < 0.002) discard;
          // 线性空间高纯度暖琥珀金 #FFD078 渐变（严压蓝通道，告别叠加蓝色夜墙后的灰白雾气！）
          vec3 amberBot = uColor * vec3(1.26, 0.88, 0.16);
          vec3 goldTop  = uColor * vec3(1.52, 1.12, 0.26);
          vec3 col = mix(amberBot, goldTop, pow(vUv.y, 0.85));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
  }

  const lampVolumeEntries = [];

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

    // 4 盏主广场双头铁艺路灯挂载通透暖琥珀金 #FFD078 体积光锥与双层清晰地面暖金石砖光池；其余路灯配轻柔地面光池
    let coneMat = null;
    let innerPoolMat = null;
    if (ls.heroCone) {
      const coneH = Math.max(2.6, ls.h - 0.12);
      coneMat = createStreetLampConeMat(ls.color);
      const coneMesh = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.56, 2.28, coneH, 24, 1, true)),
        coneMat
      );
      coneMesh.name = `street_lamp_vol_cone_${idx}`;
      coneMesh.position.set(ls.x, coneH * 0.5 + 0.04, ls.z);
      coneMesh.renderOrder = 4;
      group.add(coneMesh);

      innerPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowDiscTex,
        color: 0xffd078,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const innerPoolMesh = new THREE.Mesh(lampInnerPoolGeo, innerPoolMat);
      innerPoolMesh.position.set(ls.x, 0.026, ls.z);
      innerPoolMesh.renderOrder = 3;
      group.add(innerPoolMesh);
    }
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: ls.heroCone ? 0xffc14d : ls.color,
      transparent: true,
      opacity: ls.heroCone ? 0.34 : 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const poolMesh = new THREE.Mesh(lampPoolGeo, poolMat);
    poolMesh.position.set(ls.x, 0.025, ls.z);
    poolMesh.scale.setScalar(ls.heroCone ? 1.18 : 0.80);
    poolMesh.renderOrder = 3;
    group.add(poolMesh);
    lampVolumeEntries.push({ coneMat, poolMat, innerPoolMat, heroCone: !!ls.heroCone, phase: idx * 1.17 });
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

  // 占星圆桌桌面器物（水晶球座/双烛台/微型浑天仪）微小柔和接触 AO
  const astroTopAoGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  astroTopAoGeo.rotateX(-Math.PI * 0.5);
  function addAstroTablePropAo(x, z, w, d, opacity) {
    const aoMesh = new THREE.Mesh(astroTopAoGeo, tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0b0f22,
      alphaMap: softContactAoTex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })));
    aoMesh.scale.set(w, 1, d);
    aoMesh.position.set(x, 0.823, z);
    aoMesh.renderOrder = 2;
    astroTable.add(aoMesh);
  }
  addAstroTablePropAo(0, 0, 0.52, 0.52, 0.34);
  addAstroTablePropAo(-0.46, -0.18, 0.20, 0.20, 0.30);
  addAstroTablePropAo(0.46, -0.18, 0.20, 0.20, 0.30);
  addAstroTablePropAo(0.50, 0.16, 0.34, 0.34, 0.34);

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

  // 精密机械桌侧微型浑天仪（复古黄铜 #C2A054 & 发蓝精钢 #232D3F 交替刻齿度环 + 啮合倒角齿轮底座 + 3D 测地星笼，稳坐桌台 y = 0.82）
  const miniAstrolabeStand = new THREE.Group();
  miniAstrolabeStand.name = 'mini_astrolabe_orrery';
  miniAstrolabeStand.position.set(0.50, 0.82, 0.16);
  astroTable.add(miniAstrolabeStand);

  const miniBasePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.126, 0.136, 0.016, 20)), antiqueBrassMat);
  miniBasePlinth.position.y = 0.008;
  const miniBaseSteelRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.114, 0.120, 0.012, 20)), bluedSteelMat);
  miniBaseSteelRim.position.y = 0.020;
  const miniAstrolabeBaseGear = new THREE.Mesh(
    buildBeveledGearGeo(THREE, tracker, { outerR: 0.102, rootR: 0.084, boreR: 0.022, teeth: 18, thickness: 0.014, bevel: 0.0025 }),
    antiqueBrassMat
  );
  miniAstrolabeBaseGear.rotation.x = Math.PI * 0.5;
  miniAstrolabeBaseGear.position.y = 0.034;
  const miniAstrolabePinionGear = new THREE.Mesh(
    buildBeveledGearGeo(THREE, tracker, { outerR: 0.042, rootR: 0.032, boreR: 0.010, teeth: 9, thickness: 0.013, bevel: 0.002 }),
    bluedSteelMat
  );
  miniAstrolabePinionGear.rotation.x = Math.PI * 0.5;
  miniAstrolabePinionGear.position.set(0.092, 0.034, 0.046);
  const miniPinionPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.026, 8)), burnishedGoldAccentMat);
  miniPinionPin.position.set(0.092, 0.034, 0.046);

  const miniAxleStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.022, 0.056, 12)), bluedSteelMat);
  miniAxleStem.position.y = 0.056;
  const miniGearCollar = new THREE.Mesh(
    buildBeveledGearGeo(THREE, tracker, { outerR: 0.036, rootR: 0.028, boreR: 0.013, teeth: 12, thickness: 0.012, bevel: 0.002 }),
    antiqueBrassMat
  );
  miniGearCollar.rotation.x = Math.PI * 0.5;
  miniGearCollar.position.y = 0.068;
  // 发蓝精钢托架弧臂稳托球心 y = 0.215
  const miniYokeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.148, 0.215, 0),
    new THREE.Vector3(-0.116, 0.105, 0),
    new THREE.Vector3(0, 0.068, 0),
    new THREE.Vector3(0.116, 0.105, 0),
    new THREE.Vector3(0.148, 0.215, 0),
  ]);
  const miniYoke = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(miniYokeCurve, 20, 0.0075, 8, false)), bluedSteelMat);
  miniAstrolabeStand.add(miniBasePlinth, miniBaseSteelRim, miniAstrolabeBaseGear, miniAstrolabePinionGear, miniPinionPin, miniAxleStem, miniGearCollar, miniYoke);

  const miniAstrolabe = new THREE.Group();
  miniAstrolabe.position.set(0, 0.215, 0);
  miniAstrolabe.rotation.set(0.32, 0.5, 0);
  miniAstrolabeStand.add(miniAstrolabe);

  const miniOuterRing = buildNotchedDegreeRing(THREE, tracker, {
    radius: 0.128, bandWidth: 0.016, thickness: 0.010, bevel: 0.002,
    teethCount: 24, toothHeight: 0.009, toothWidth: 0.005, majorEvery: 3,
    ringMat: antiqueBrassMat, accentMat: bluedSteelMat, studMat: burnishedGoldAccentMat,
    withTrunnions: true, trunnionAxis: 'y', name: 'mini_astrolabe_outer_brass',
  });
  const miniAstrolabeMidRing = buildNotchedDegreeRing(THREE, tracker, {
    radius: 0.100, bandWidth: 0.014, thickness: 0.009, bevel: 0.002,
    teethCount: 18, toothHeight: 0.008, toothWidth: 0.0045, majorEvery: 3,
    ringMat: bluedSteelMat, accentMat: antiqueBrassMat, studMat: burnishedGoldAccentMat,
    withTrunnions: true, trunnionAxis: 'x', name: 'mini_astrolabe_mid_steel',
  });
  miniAstrolabeMidRing.rotation.x = 0.62;
  const miniInnerRing = buildNotchedDegreeRing(THREE, tracker, {
    radius: 0.074, bandWidth: 0.011, thickness: 0.007, bevel: 0.0015,
    teethCount: 12, toothHeight: 0.006, toothWidth: 0.004, majorEvery: 3,
    ringMat: antiqueBrassMat, accentMat: bluedSteelMat, studMat: null,
    withTrunnions: false, name: 'mini_astrolabe_inner_brass',
  });
  miniInnerRing.rotation.y = 0.78;
  const miniStarCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.65,
    roughness: 0.24,
    metalness: 0.18,
  }));
  const miniStarCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 12, 10)), miniStarCoreMat);
  const miniGeodesicCage = buildGeodesicStarCage(THREE, tracker, {
    radius: 0.044, detail: 0, strutRadius: 0.0024,
    cageMat: bluedSteelMat, nodeMat: burnishedGoldAccentMat,
    orbitWireMat: burnishedGoldAccentMat, orbMat: antiqueBrassMat,
    orbitSpecs: [{ r: 0.058, tube: 0.0016, rx: 0.72, ry: 0.35, orbR: 0.008, orbPhase: 0.9, speed: 1.15 }],
    name: 'mini_astrolabe_geodesic_cage',
  });
  miniAstrolabe.add(miniOuterRing, miniAstrolabeMidRing, miniInnerRing, miniStarCore, miniGeodesicCage);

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
  const deskFootShadowGeo = tracker.geo(new THREE.PlaneGeometry(0.46, 0.46));
  deskFootShadowGeo.rotateX(-Math.PI * 0.5);
  const deskFootShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x050914,
    alphaMap: softContactAoTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const deskUnderShadowGeo = tracker.geo(new THREE.PlaneGeometry(2.55, 1.38));
  deskUnderShadowGeo.rotateX(-Math.PI * 0.5);
  const deskUnderShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x050914,
    alphaMap: softContactAoTex,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const deskUnderShadow = new THREE.Mesh(deskUnderShadowGeo, deskUnderShadowMat);
  deskUnderShadow.position.set(0, 0.026, 0);
  deskUnderShadow.renderOrder = 3;
  lanternDeskGroup.add(deskUnderShadow);
  [[-1.02, -0.42], [1.02, -0.42], [-1.02, 0.42], [1.02, 0.42]].forEach(([lx, lz], legIdx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.036, 0.78, 10)), darkWoodMat);
    leg.position.set(lx, 0.39, lz);
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.060, 0.06, 10)), brassMat);
    foot.name = `lantern_desk_foot_${legIdx}`;
    foot.position.set(lx, 0.03, lz);
    const footShadow = new THREE.Mesh(deskFootShadowGeo, deskFootShadowMat);
    footShadow.name = `lantern_desk_foot_shadow_${legIdx}`;
    footShadow.position.set(lx, 0.027, lz);
    footShadow.renderOrder = 4;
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

  // 左后星象祈愿桌桌面器物（灯笼/典籍宣纸叠/竹箍/雕凹墨盒砚台/笔山/签碟/浆糊罐）微小柔和接触 AO，消除白桌布漂浮感
  const deskPropAoGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  deskPropAoGeo.rotateX(-Math.PI * 0.5);
  function addDeskPropAo(x, z, w, d, opacity, rotY = 0) {
    const aoMesh = new THREE.Mesh(deskPropAoGeo, tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x101c34,
      alphaMap: softContactAoTex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })));
    aoMesh.scale.set(w, 1, d);
    aoMesh.position.set(x, 0.8705, z);
    if (rotY) aoMesh.rotation.y = rotY;
    aoMesh.renderOrder = 2;
    lanternDeskGroup.add(aoMesh);
  }
  addDeskPropAo(0.0,   0.0,   0.52, 0.44, 0.24);        // 中央示范星灯下方柔和投影 AO
  addDeskPropAo(-0.75, 0.11,  0.54, 0.40, 0.34, 0.04);  // 左侧宣纸典籍叠接触 AO
  addDeskPropAo(-0.46, -0.20, 0.40, 0.38, 0.22);        // 左后竹箍圈接触 AO
  addDeskPropAo(0.40,  0.22,  0.34, 0.42, 0.38, -0.14); // 右侧石砚墨盒接触 AO
  addDeskPropAo(0.62,  0.26,  0.24, 0.14, 0.30, 0.32);  // 右侧雪瓷笔山接触 AO
  addDeskPropAo(0.80,  -0.18, 0.28, 0.28, 0.30);        // 右后金箔签碟接触 AO
  addDeskPropAo(0.74,  0.06,  0.22, 0.22, 0.36);        // 右侧浆糊罐接触 AO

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

  // 喷泉礼阶专属切凿条石 PBR（深灰缝 AO + 单石 ±10% 微差 + 颗粒哑光 0.72–0.92 对比池畔水雾微润边缘）
  const fountainStepStoneMat = tracker.mat(plazaStepStoneMat.clone());
  applyPlazaDampMarginShader(fountainStepStoneMat, {
    fountainX: FOUNTAIN_X,
    fountainZ: FOUNTAIN_Z,
    fountainInnerR: 3.55,
    fountainOuterR: 4.45,
    northWallZ: -20.0,
    southCurbZ: 20.0,
    dampDarken: 0.82,
    dampRoughness: 0.42,
    cacheTag: 'sfp_fountain_steps_damp',
  });
  wetSurfaces.push({
    mat: fountainStepStoneMat,
    dryRough: plazaStepPbr.roughnessMap ? 1.0 : 0.84,
    wetRough: 0.18,
    dryMetal: 0.02,
    wetMetal: 0.28,
    dryCol: new THREE.Color(0xe6eef8),
    wetCol: new THREE.Color(0x7a8ca6),
  });

  // 32 段圆润阶梯切凿石基座 + 香槟金踏步压边 + LatheGeometry 空心斜切内沿水池池壁（挂接物理湿岸水痕着色器）
  const stepTier0 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.32, 4.52, 0.16, 32)), fountainStepStoneMat);
  stepTier0.position.y = 0.08;
  stepTier0.receiveShadow = true;
  const stepTier0Gold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(4.32, 0.024, 8, 56)), brassMat);
  stepTier0Gold.rotation.x = Math.PI * 0.5;
  stepTier0Gold.position.y = 0.165;
  const stepBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(3.88, 4.12, 0.24, 32)), fountainStepStoneMat);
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

  // 雨夜喷泉水面清晰白色同心圆雨滴涟漪覆层（晴夜严格隐藏，雨天渐显）
  const fountainRainRippleMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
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
      varying vec2 vUv;
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      void main() {
        if (uOpacity <= 0.004) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 0.98 || r < 0.28) discard;
        float edgeMask = smoothstep(0.98, 0.78, r) * smoothstep(0.28, 0.42, r);
        float rings = 0.0;
        for (int i = 0; i < 8; i++) {
          float fi = float(i);
          float ang = fi * 0.7854 + hash21(vec2(fi, 2.3)) * 0.5;
          float rad = 0.42 + hash21(vec2(fi * 3.1, 7.7)) * 0.44;
          vec2 c = vec2(cos(ang), sin(ang)) * rad;
          float cyc = fract(uTime * (0.72 + 0.25 * hash21(vec2(fi, 9.1))) + hash21(vec2(4.2, fi * 5.7)));
          float d = length(p - c);
          float r1 = cyc * 0.26;
          float r2 = max(0.0, (cyc - 0.16) * 0.26);
          rings += smoothstep(0.022, 0.004, abs(d - r1)) * (1.0 - cyc) * smoothstep(0.02, 0.12, cyc);
          rings += smoothstep(0.018, 0.004, abs(d - r2)) * (1.0 - cyc) * 0.65 * smoothstep(0.16, 0.28, cyc);
        }
        float alpha = clamp(rings * edgeMask * uOpacity, 0.0, 0.80);
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(vec3(0.92, 0.97, 1.0), alpha);
      }
    `,
  }));
  const fountainRainRippleDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(3.04, 36)),
    fountainRainRippleMat
  );
  fountainRainRippleDisc.rotation.x = -Math.PI * 0.5;
  fountainRainRippleDisc.position.set(0, FOUNTAIN_MAIN_WATER_Y + 0.016, 0);
  fountainRainRippleDisc.renderOrder = 4;
  fountainRainRippleDisc.visible = false;
  fountainGroup.add(fountainRainRippleDisc);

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
        float flowB = 0.5 + 0.5 * sin(t * 48.0 - uTime * 16.0 - vUv.y * 6.283);
        float ribbon = 0.5 + 0.5 * sin(vUv.y * 18.85 + t * 14.0 - uTime * 8.5);
        float streak = mix(0.48, 1.0, flowA * 0.50 + flowB * 0.30 + ribbon * 0.20);
        float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        // 柔化边缘羽化与尾段雾化，消除管状生硬感
        float edgeSoft = pow(smoothstep(0.08, 0.72, ndv), 1.45);
        float headFade = smoothstep(0.0, 0.08, t);
        float tailDisperse = smoothstep(1.0, 0.62, t);
        float foamMix = smoothstep(0.32, 0.96, t) * 0.72 + flowA * 0.24;
        vec3 col = mix(uCoreCol, uFoamCol, clamp(foamMix, 0.0, 1.0));
        col *= (0.90 + uResonance * 0.15);
        float alpha = clamp((0.18 + 0.34 * streak) * edgeSoft * headFade * (0.34 + 0.66 * tailDisperse), 0.0, 0.48);
        if (alpha < 0.008) discard;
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
      buildTaperedWaterArcGeo(upperJetCurve, 36, 12, 0.013, 0.025, 0.042),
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
      buildTaperedWaterArcGeo(rimJetCurve, 32, 12, 0.011, 0.021, 0.034),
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

  // 精密机械浑天仪摇篮与啮合齿轮套座（复古黄铜 #C2A054 与发蓝精钢 #232D3F 交替层次；球心 y = 5.05，全程净空 >= 0.12m 零穿模！）
  const cradleStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.19, 0.35, 0.34, 24)), bluedSteelMat);
  cradleStem.position.y = 2.96;
  const cradleBaseFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.46, 0.06, 24)), antiqueBrassMat);
  cradleBaseFlange.position.y = 2.92;
  // 底座大型倒角黄铜主驱动齿轮 + 发蓝精钢轮毂套 + 6 枚六角铆钉
  const cradleMainGear = new THREE.Group();
  cradleMainGear.name = 'fountain_cradle_main_gear';
  cradleMainGear.position.y = 3.09;
  const mainGearMesh = new THREE.Mesh(
    buildBeveledGearGeo(THREE, tracker, { outerR: 0.45, rootR: 0.37, boreR: 0.15, teeth: 24, thickness: 0.064, bevel: 0.010 }),
    antiqueBrassMat
  );
  mainGearMesh.rotation.x = Math.PI * 0.5;
  const mainGearHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.23, 0.088, 20)), bluedSteelMat);
  const mainGearRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.016, 8, 28)), burnishedGoldAccentMat);
  mainGearRim.rotation.x = Math.PI * 0.5;
  mainGearRim.position.y = 0.034;
  cradleMainGear.add(mainGearMesh, mainGearHub, mainGearRim);
  const gearBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.028, 6));
  for (let b = 0; b < 6; b++) {
    const ba = (b / 6) * Math.PI * 2;
    const bolt = new THREE.Mesh(gearBoltGeo, burnishedGoldAccentMat);
    bolt.position.set(Math.cos(ba) * 0.29, 0.040, Math.sin(ba) * 0.29);
    cradleMainGear.add(bolt);
  }
  // 东西双侧啮合倒角行星齿轮（避让 45° 四支摇篮弧臂，与主齿轮反向啮合转动！）
  const cradlePinionGears = [];
  const pinionGeo = buildBeveledGearGeo(THREE, tracker, { outerR: 0.21, rootR: 0.158, boreR: 0.050, teeth: 12, thickness: 0.052, bevel: 0.008 });
  const pinionAxleGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.058, 0.14, 12));
  const pinionCapGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.024, 6));
  [-0.60, 0.60].forEach((px, pIdx) => {
    const pg = new THREE.Group();
    pg.position.set(px, 3.09, 0);
    const pm = new THREE.Mesh(pinionGeo, pIdx === 0 ? antiqueBrassMat : bluedSteelMat);
    pm.rotation.x = Math.PI * 0.5;
    const pCap = new THREE.Mesh(pinionCapGeo, pIdx === 0 ? bluedSteelMat : burnishedGoldAccentMat);
    pCap.position.y = 0.036;
    pg.add(pm, pCap);
    const pAxle = new THREE.Mesh(pinionAxleGeo, bluedSteelMat);
    pAxle.position.set(px, 3.01, 0);
    fountainGroup.add(pg, pAxle);
    cradlePinionGears.push(pg);
  });

  // 中心发蓝精钢底枢轴柱 + 上部倒角发蓝精钢齿轮套环 + 黄铜止推轴承座（精准承托外环南极 y = 3.51，零悬浮）
  const cradlePivotPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.098, 0.44, 16)), bluedSteelMat);
  cradlePivotPost.position.y = 3.30;
  const cradleUpperGearCollar = new THREE.Mesh(
    buildBeveledGearGeo(THREE, tracker, { outerR: 0.23, rootR: 0.176, boreR: 0.068, teeth: 16, thickness: 0.046, bevel: 0.007 }),
    bluedSteelMat
  );
  cradleUpperGearCollar.rotation.x = Math.PI * 0.5;
  cradleUpperGearCollar.position.y = 3.44;
  const cradlePivotBearing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.026, 10, 24)), antiqueBrassMat);
  cradlePivotBearing.rotation.x = Math.PI * 0.5;
  cradlePivotBearing.position.y = 3.51;

  // 静态水平发蓝精钢-复古黄铜双材刻齿赤道外护圈（r = 1.75 @ y = 4.92，内缘 1.704 > 外环扫掠最大半径 1.575，全程净空 >= 0.129m！）
  const cradleEquatorialRing = buildNotchedDegreeRing(THREE, tracker, {
    radius: 1.75, bandWidth: 0.092, thickness: 0.052, bevel: 0.008,
    teethCount: 36, toothHeight: 0.036, toothWidth: 0.026, majorEvery: 3,
    ringMat: bluedSteelMat, accentMat: antiqueBrassMat, studMat: burnishedGoldAccentMat,
    withTrunnions: false, name: 'fountain_cradle_horizon_ring',
  });
  cradleEquatorialRing.rotation.x = Math.PI * 0.5;
  cradleEquatorialRing.position.y = 4.92;
  fountainGroup.add(
    pedBase, centerPedestal, pedBronzeBand, bowlUpper, bowlUpperWater.mesh, bowlGoldLip,
    cradleStem, cradleBaseFlange, cradleMainGear, cradlePivotPost, cradleUpperGearCollar, cradlePivotBearing, cradleEquatorialRing
  );
  const armFinialGeo = tracker.geo(new THREE.SphereGeometry(0.072, 12, 10));
  const armSleeveGeo = tracker.geo(new THREE.TorusGeometry(0.048, 0.016, 8, 16));
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.20, 3.04, sa * 0.20),
      new THREE.Vector3(ca * 0.85, 3.22, sa * 0.85),
      new THREE.Vector3(ca * 1.48, 3.68, sa * 1.48),
      new THREE.Vector3(ca * 1.76, 4.38, sa * 1.76),
      new THREE.Vector3(ca * 1.75, 4.92, sa * 1.75),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 24, 0.036, 10, false)), bluedSteelMat);
    const armCollarMid = new THREE.Mesh(armSleeveGeo, antiqueBrassMat);
    armCollarMid.position.set(ca * 1.48, 3.68, sa * 1.48);
    armCollarMid.rotation.y = -a;
    const armTip = new THREE.Mesh(armFinialGeo, antiqueBrassMat);
    armTip.position.set(ca * 1.75, 4.98, sa * 1.75);
    fountainGroup.add(armMesh, armCollarMid, armTip);
  }

  // 喷泉冠顶精密机械浑天仪（球心 y = 5.05；复古黄铜 #C2A054 与发蓝精钢 #232D3F 四层交替倒角刻齿度环 + 齿轮轴套 + 3D 测地星笼！）
  const armillaryGroup = new THREE.Group();
  armillaryGroup.name = 'fountain_precision_armillary';
  armillaryGroup.position.y = 5.05;
  fountainGroup.add(armillaryGroup);

  const studMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const armRingOuter = buildNotchedDegreeRing(THREE, tracker, {
    radius: 1.46, bandWidth: 0.10, thickness: 0.066, bevel: 0.010,
    teethCount: 48, toothHeight: 0.048, toothWidth: 0.030, majorEvery: 4,
    ringMat: antiqueBrassMat, accentMat: bluedSteelMat, studMat,
    withTrunnions: true, trunnionAxis: 'y', name: 'armillary_outer_brass_ring',
  });
  const armRingMid = buildNotchedDegreeRing(THREE, tracker, {
    radius: 1.19, bandWidth: 0.094, thickness: 0.058, bevel: 0.009,
    teethCount: 36, toothHeight: 0.044, toothWidth: 0.028, majorEvery: 3,
    ringMat: bluedSteelMat, accentMat: antiqueBrassMat, studMat: burnishedGoldAccentMat,
    withTrunnions: true, trunnionAxis: 'x', name: 'armillary_mid_steel_ring',
  });
  armRingMid.rotation.x = Math.PI * 0.38;
  const armRingInner = buildNotchedDegreeRing(THREE, tracker, {
    radius: 0.93, bandWidth: 0.082, thickness: 0.050, bevel: 0.008,
    teethCount: 24, toothHeight: 0.038, toothWidth: 0.024, majorEvery: 3,
    ringMat: antiqueBrassMat, accentMat: bluedSteelMat, studMat: burnishedGoldAccentMat,
    withTrunnions: true, trunnionAxis: 'y', name: 'armillary_inner_brass_ring',
  });
  armRingInner.rotation.y = Math.PI * 0.42;
  const armRingSubInner = buildNotchedDegreeRing(THREE, tracker, {
    radius: 0.72, bandWidth: 0.056, thickness: 0.036, bevel: 0.006,
    teethCount: 18, toothHeight: 0.026, toothWidth: 0.018, majorEvery: 3,
    ringMat: bluedSteelMat, accentMat: antiqueBrassMat, studMat: null,
    withTrunnions: false, name: 'armillary_subinner_steel_ring',
  });
  armRingSubInner.rotation.set(0.55, 0.28, 0.35);

  const gnomonPivot = new THREE.Group();
  gnomonPivot.rotation.z = 0.42;
  const gnomonRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 2.70, 12)), bluedSteelMat);
  const gnomonGearCollarGeo = buildBeveledGearGeo(THREE, tracker, { outerR: 0.125, rootR: 0.095, boreR: 0.030, teeth: 12, thickness: 0.030, bevel: 0.005 });
  [-0.78, 0.78].forEach((gy) => {
    const gc = new THREE.Mesh(gnomonGearCollarGeo, antiqueBrassMat);
    gc.rotation.x = Math.PI * 0.5;
    gc.position.y = gy;
    gnomonPivot.add(gc);
  });
  const gnomonArrow = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.086, 0.26, 8)), antiqueBrassMat);
  gnomonArrow.position.y = 1.44;
  const gnomonOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.076, 12, 10)), bluedSteelMat);
  gnomonOrb.position.y = -1.36;
  const gnomonOrbBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.078, 0.014, 6, 18)), antiqueBrassMat);
  gnomonOrbBand.rotation.x = Math.PI * 0.5;
  gnomonOrbBand.position.y = -1.36;
  gnomonPivot.add(gnomonRod, gnomonArrow, gnomonOrb, gnomonOrbBand);
  armillaryGroup.add(armRingOuter, armRingMid, armRingInner, armRingSubInner, gnomonPivot);

  // 浑天仪中心星核：香槟金柔辉晶簇（emissiveIntensity 严控 0.52–0.64 绝不过曝白斑！）+ 3D 立体发蓝精钢测地星笼
  const sundialCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xf6c96b),
    emissiveIntensity: 0.58,
    roughness: 0.12,
    metalness: 0.14,
    clearcoat: 1.0,
    flatShading: true,
  }));
  const sundialCore = new THREE.Group();
  const coreHeart = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.28, 0)), sundialCoreMat);
  coreHeart.scale.set(0.95, 1.32, 0.95);
  sundialCore.add(coreHeart);
  const shardGeo = tracker.geo(new THREE.CylinderGeometry(0.0, 0.095, 0.38, 6));
  const shardSpecs = [
    { pos: [0.14, 0.10, 0.09], rot: [0.35, 0.2, -0.58], s: 0.86 },
    { pos: [-0.15, 0.07, 0.08], rot: [0.28, -0.3, 0.62], s: 0.82 },
    { pos: [0.04, 0.09, -0.16], rot: [-0.62, 0.1, -0.18], s: 0.84 },
    { pos: [-0.09, -0.14, -0.09], rot: [2.55, 0.4, 0.35], s: 0.74 },
    { pos: [0.11, -0.13, 0.11], rot: [-2.45, -0.2, -0.45], s: 0.72 },
  ];
  shardSpecs.forEach((sh) => {
    const m = new THREE.Mesh(shardGeo, sundialCoreMat);
    m.position.set(...sh.pos);
    m.rotation.set(...sh.rot);
    m.scale.setScalar(sh.s);
    sundialCore.add(m);
  });
  const sundialGeodesicCage = buildGeodesicStarCage(THREE, tracker, {
    radius: 0.47,
    detail: 1,
    strutRadius: 0.013,
    cageMat: bluedSteelMat,
    nodeMat: burnishedGoldAccentMat,
    orbitWireMat: burnishedGoldAccentMat,
    orbMat: antiqueBrassMat,
    orbitSpecs: [
      { r: 0.58, tube: 0.008, rx: 0.58, ry: 0.25, rz: 0.12, orbR: 0.056, orbPhase: 0.7, speed: 0.95 },
      { r: 0.65, tube: 0.007, rx: -0.64, ry: 0.42, rz: -0.30, orbR: 0.044, orbPhase: 3.4, speed: -0.72 },
    ],
    name: 'fountain_geodesic_star_cage',
  });
  sundialCore.add(sundialGeodesicCage);
  armillaryGroup.add(sundialCore);

  const sundialHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffdf96,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sundialHalo = new THREE.Sprite(sundialHaloMat);
  sundialHalo.scale.set(2.45, 2.45, 1);
  armillaryGroup.add(sundialHalo);

  // 喷泉 240 颗抛物线水珠、落水飞沫与细碎水花星芒（80 沿弧流珠 + 96 落水跃沫 + 64 晶莹水花星芒，单 DrawCall）
  const jetCount = 240;
  const jetPos = new Float32Array(jetCount * 3);
  const jetCol = new Float32Array(jetCount * 3);
  for (let i = 0; i < jetCount; i++) {
    const isGlint = i >= 176;
    if (isGlint && i % 3 === 0) {
      jetCol[i * 3] = 1.0; jetCol[i * 3 + 1] = 0.94; jetCol[i * 3 + 2] = 0.76; // 暖香槟水花星芒
    } else {
      jetCol[i * 3] = 0.90; jetCol[i * 3 + 1] = 0.97; jetCol[i * 3 + 2] = 1.0;  // 冰白晶莹水沫
    }
  }
  const jetGeo = tracker.geo(new THREE.BufferGeometry());
  jetGeo.setAttribute('position', new THREE.BufferAttribute(jetPos, 3));
  jetGeo.setAttribute('color', new THREE.BufferAttribute(jetCol, 3));
  const jetMat = tracker.mat(new THREE.PointsMaterial({
    map: sparkTex || waterSplashTex,
    vertexColors: true,
    size: 0.18,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const jetPoints = new THREE.Points(jetGeo, jetMat);
  jetPoints.renderOrder = 4;
  fountainGroup.add(jetPoints);

  // [PointLight #4] 中央魔导日晷喷泉水池苍蓝主光（聚焦下层星河池面与上碗水雾）
  const fountainLight = new THREE.PointLight(0x60a5fa, 2.6, 15, 1.55);
  fountainLight.position.set(0.4, 3.25, -3.2);
  group.add(fountainLight);

  // [PointLight #8] 浑天仪面向相机的轻柔近距暖金补光（短距 5.6m 仅照亮星仪 200+ 齿轮与黄铜/蓝钢双色环，告别墨黑剪影！）
  const armillaryFillLight = new THREE.PointLight(0xffd27a, 3.5, 5.6, 1.68);
  armillaryFillLight.position.set(FOUNTAIN_X + 0.18, 5.45, FOUNTAIN_Z + 1.95);
  group.add(armillaryFillLight);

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

  // 多阶切凿条石登舟礼台 + 蓝金星纹铜饰腰带 + 两侧大理石宝瓶护栏（深灰缝 AO + 单石 ±10% 微差 + 颗粒哑光 0.72–0.92）
  const tier0 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.70, 0.16, 5.05)), plazaStepStoneMat);
  tier0.position.y = 0.08;
  tier0.receiveShadow = true;
  const tier1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.40, 0.46, 4.60)), plazaStepStoneMat);
  tier1.position.y = 0.39;
  tier1.receiveShadow = true;
  const tier1Cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.62, 0.10, 4.82)), plazaStepStoneMat);
  tier1Cornice.position.y = 0.65;
  const tier2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.96, 0.48, 3.88)), plazaStepStoneMat);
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

  // 平台正前方四阶均布切凿条石礼梯（配香槟金踏步压边与两侧条石梯帮，最南缘 -6.00 + 2.82 = -3.18 严避行走区）
  for (let s = 0; s < 4; s++) {
    const sw = 2.50 - s * 0.12;
    const sy = 0.14 + s * 0.28;
    const sz = 2.62 - s * 0.32;
    const stp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw, 0.28, 0.38)), plazaStepStoneMat);
    stp.position.set(0, sy, sz);
    stp.receiveShadow = true;
    const nosing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw + 0.02, 0.026, 0.04)), brassMat);
    nosing.position.set(0, sy + 0.138, sz + 0.185);
    dockGroup.add(stp, nosing);
  }
  [-1.32, 1.32].forEach((cx) => {
    const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.56, 1.24)), plazaStepStoneMat);
    cheek.position.set(cx, 0.28, 2.20);
    cheek.receiveShadow = true;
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

  // ----- 精巧华丽「浮空魔导飞舟」（微调高度与斜泊角度令主视图右缘构图更优雅，漫游东行全舰优雅入画！） -----
  const AIRSHIP_BASE_X = 17.35;
  const AIRSHIP_BASE_Y = 4.25;
  const AIRSHIP_BASE_Z = -5.85;
  const airshipGroup = new THREE.Group();
  airshipGroup.name = 'star_festival_magic_airship';
  airshipGroup.position.set(AIRSHIP_BASE_X, AIRSHIP_BASE_Y, AIRSHIP_BASE_Z);
  airshipGroup.rotation.y = 0.56;
  airshipGroup.scale.setScalar(0.66);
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

  // 船艉飘扬的阿斯拉冰蓝星辰三角旌旗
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

  // 向下投射的浮空魔导能量光锥（随舰高精准衔接登舟礼台顶面 y≈1.15，绝不刺穿礼台与地面！）
  const levitationCone = H.createVolumetricShaft(tracker, {
    topR: 0.46,
    botR: 1.85,
    height: 3.15,
    color: 0x38bdf8,
    opacity: 0.18,
  });
  levitationCone.mesh.position.set(0, -1.58, 0);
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
    '你在金箔纸灯上轻落银毫：「愿姐姐、爱丽丝与家人都平安顺遂，日子像今晚一样暖融融。」天灯摇曳升入星海。',
    '暖橙灯火托起祈愿天灯缓缓旋升：「愿明天也能睡到自然醒，喝到不苦的热红茶与焦糖布丁。」',
    '微风拂过灯穗，祈愿天灯越过王都尖塔：「愿在阿斯拉度过的每个春夏秋冬，都有并肩同行的挚友。」',
    '笔尖墨香未散，天灯已汇入璀璨星河：「愿北境的风雪轻一点，所有珍视之人都平安归来。」',
  ];

  const tarotFortunes = [
    '【冰霜星冠 · 悠闲大吉】魔力澄澈如霜镜，今晚适合慢步夜市，连甜品摊老板都会多送一颗糖栗。',
    '【双星并耀 · 姊妹同心】远方维斯特利亚的思念与你同频，羁绊如同永不熄灭的星穹双灯。',
    '【浮空之翼 · 奇遇降临】小心东边那艘魔导飞舟——说不定下一秒就会掀起王都最响亮的烟花！',
    '【北极铃兰 · 静夜安澜】冷冽清香守护心神，即便风雪将至，你的脚步依旧从容优雅。',
    '【霜雪茶会 · 甜点满盈】近期口福爆棚！建议立刻去蜜糖屋买两串蜂蜜苹果糖带给姐姐和爱丽丝。',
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
    mesh.position.set(x, Math.max(0.027, getFloorSurfaceY(x, z) + 0.010), z);
    mesh.renderOrder = 4;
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
    const puddleLvl = Number.isFinite(safeEnv.puddleLevel) ? safeEnv.puddleLevel : 0;
    const isWetWeather = weatherStr !== 'clear' && (rawRain >= 0.05 || puddleLvl >= 0.05);
    const rain = weatherStr === 'clear' ? 0 : rawRain;
    const wetAmount = isWetWeather ? Math.min(1, Math.max(rawRain * 1.38, puddleLvl, 0.78)) : 0;
    const fog = safeEnv.fogDensity || 0;
    const wind = safeEnv.windStrength || 0.22;
    const night = safeEnv.nightFactor || 0;
    const dusk = safeEnv.duskFactor || 0;
    const flash = safeEnv.lightningFlash || 0;
    const festGlow = 0.42 + dusk * 0.52 + night * 0.85;
    const hasPlayer = Number.isFinite(safeEnv.playerX) && Number.isFinite(safeEnv.playerZ);
    const playerX = hasPlayer ? safeEnv.playerX : spawns.default[0];
    const playerZ = hasPlayer ? safeEnv.playerZ : spawns.default[1];

    // 同步希尔维亚双靴接触 AO 阴影贴紧脚底地表（>= 0.027 严防被雨湿反光覆层遮盖）
    playerBootShadow.position.set(playerX, Math.max(0.027, getFloorSurfaceY(playerX, playerZ) + 0.010), playerZ);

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

    // 1. PBR 雨天石板与建筑湿润变深 + 镜面反光响应（晴夜保持干爽石板，窗格与星盘严格压制防过曝）
    for (let i = 0; i < wetSurfaces.length; i++) {
      const ws = wetSurfaces[i];
      ws.mat.roughness = ws.dryRough + (ws.wetRough - ws.dryRough) * wetAmount;
      ws.mat.metalness = ws.dryMetal + (ws.wetMetal - ws.dryMetal) * wetAmount;
      if (ws.dryCol && ws.wetCol && ws.mat.color) {
        ws.mat.color.copy(ws.dryCol).lerp(ws.wetCol, wetAmount);
      }
    }
    zodiacMat.emissiveIntensity = Math.min(0.75, (0.08 + festGlow * 0.20 + fountainResonance * 0.30) * (1 - wetAmount * 0.24));
    warmWinMat.emissiveIntensity = Math.min(1.05, 0.36 + festGlow * 0.38 + flash * 0.25);
    coolWinMat.emissiveIntensity = Math.min(1.00, 0.32 + festGlow * 0.35 + flash * 0.28);

    // 2. 更新 9 处地面交互/传送光符（玩家近距渐显，远离自动隐匿）、铁艺路灯体积光锥/光池与风曳树木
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
    const nightVis = Math.min(1, dusk * 0.65 + night);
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
      const lv = lampVolumeEntries[i];
      if (lv) {
        const breath = 0.90 + 0.10 * Math.sin(elapsed * 3.8 + lv.phase);
        if (lv.coneMat) {
          // 通透暖琥珀金 #FFD078 单面体积光锥（夜间 0.16–0.23，告别双面叠灰雾气）
          const op = THREE.MathUtils.clamp(
            (0.035 + nightVis * 0.155 + rain * 0.030 + fog * 0.020) * breath,
            0.025,
            0.23
          );
          lv.coneMat.uniforms.uOpacity.value = op;
        }
        const poolBase = lv.heroCone ? 0.34 : 0.13;
        lv.poolMat.opacity = Math.min(
          lv.heroCone ? 0.46 : 0.20,
          (poolBase * (0.28 + nightVis * 0.72) + wetAmount * 0.10) * breath
        );
        if (lv.innerPoolMat) {
          lv.innerPoolMat.opacity = Math.min(
            0.38,
            (0.26 * (0.28 + nightVis * 0.72) + wetAmount * 0.09) * breath
          );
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
    miniAstrolabeMidRing.rotation.z = -elapsed * 1.15;
    miniAstrolabeBaseGear.rotation.z = elapsed * 0.55;
    miniAstrolabePinionGear.rotation.z = -elapsed * 1.10;
    const miniOrbits = miniGeodesicCage.userData.orbitRings;
    if (miniOrbits) {
      for (let oi = 0; oi < miniOrbits.length; oi++) miniOrbits[oi].grp.rotation.z += dt * miniOrbits[oi].speed;
    }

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
    armRingSubInner.rotation.y -= safeDt * 0.92 * spinMul;
    cradleMainGear.rotation.y += safeDt * 0.36 * spinMul;
    for (let gi = 0; gi < cradlePinionGears.length; gi++) {
      cradlePinionGears[gi].rotation.y -= safeDt * 0.72 * spinMul;
    }
    const cageOrbits = sundialGeodesicCage.userData.orbitRings;
    if (cageOrbits) {
      for (let oi = 0; oi < cageOrbits.length; oi++) {
        cageOrbits[oi].grp.rotation.z += safeDt * cageOrbits[oi].speed * spinMul;
      }
    }
    sundialCore.rotation.y = elapsed * (1.2 + fountainResonance * 4.5);
    sundialCore.position.y = Math.sin(elapsed * 2.4) * 0.09;
    // 中心星核香槟金柔辉严格锁定 0.52–0.64 区间（交互谐振柔和提亮至 <=0.82，绝不过曝白斑！）
    sundialCoreMat.emissiveIntensity = Math.min(0.82, 0.52 + festGlow * 0.092 + Math.sin(elapsed * 2.8) * 0.02 + fountainResonance * 0.20);
    sundialHaloMat.opacity = Math.min(0.46, 0.18 + festGlow * 0.11 + fountainResonance * 0.14);
    const shs = 2.45 + fountainResonance * 1.15 + Math.sin(elapsed * 3.1) * 0.16;
    sundialHalo.scale.set(shs, shs, 1);
    fountainLight.intensity = Math.min(4.2, 1.65 + festGlow * 1.15 + fountainResonance * 1.05);
    armillaryFillLight.intensity = Math.min(4.6, 2.55 + festGlow * 1.10 + fountainResonance * 0.90);
    // 同步喷泉水面雨滴白色同心圆涟漪（晴夜严格隐藏）
    const fountainRainOn = isWetWeather && rain >= 0.05;
    fountainRainRippleDisc.visible = fountainRainOn;
    if (fountainRainOn) {
      fountainRainRippleMat.uniforms.uTime.value = elapsed;
      fountainRainRippleMat.uniforms.uOpacity.value = Math.min(0.76, 0.36 + rain * 0.42);
    } else {
      fountainRainRippleMat.uniforms.uOpacity.value = 0;
    }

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

    // 240 颗水柱流珠、落水跃沫与细碎水花星芒（80 沿弧流珠 + 96 落水点跃沫 + 64 晶莹星芒水雾）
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
      // 落水点 6 颗细碎飞沫跃珠
      const landR = isUpper ? 2.46 : 1.62;
      const lx = ca * landR;
      const lz = sa * landR;
      for (let s = 0; s < 6; s++) {
        const idx = (80 + j * 6 + s) * 3;
        const cyc = ((elapsed * (1.75 + (s % 2) * 0.35) + j * 0.23 + s * 0.17) % 1.0);
        const sprayAng = ang + (s - 2.5) * 1.12 + j * 0.7;
        const sprayR = (0.04 + cyc * 0.28) * (isUpper ? 1.0 : 0.85);
        jArr[idx] = lx + Math.cos(sprayAng) * sprayR;
        jArr[idx + 1] = FOUNTAIN_MAIN_WATER_Y + 0.03 + Math.sin(cyc * Math.PI) * (0.30 + fountainResonance * 0.14);
        jArr[idx + 2] = lz + Math.sin(sprayAng) * sprayR;
      }
    }
    // 64 颗悬浮于水弧与上碗沿周边的细碎水花星芒微粒
    for (let g = 0; g < 64; g++) {
      const idx = (176 + g) * 3;
      const cyc = ((elapsed * (0.58 + (g % 5) * 0.11) + g * 0.137) % 1.0);
      const a = g * 2.39996 + elapsed * 0.22;
      const isBowlRing = g < 24;
      const rad = isBowlRing ? (1.12 + cyc * 0.42) : (1.55 + (g % 8) * 0.14 + Math.sin(cyc * Math.PI) * 0.18);
      const yBase = isBowlRing ? (FOUNTAIN_UPPER_WATER_Y + 0.06) : (FOUNTAIN_MAIN_WATER_Y + 0.18);
      jArr[idx] = Math.cos(a) * rad;
      jArr[idx + 1] = yBase + cyc * (isBowlRing ? 0.56 : 0.92) + Math.sin(elapsed * 4.5 + g) * 0.04;
      jArr[idx + 2] = Math.sin(a) * rad;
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
