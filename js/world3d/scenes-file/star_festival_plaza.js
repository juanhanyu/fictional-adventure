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

/** 安全挂装 PBR 法线/凹凸/粗糙度贴图（全可选链） */
function attachPbr(THREE, tracker, worldTex, params, kind = 'marble', rx = 1, ry = 1, {
  normalStrength = 0.72,
  bumpScale = 0.04,
  useRoughness = true,
} = {}) {
  const pbr = worldTex?.pbrMaps?.(kind);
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
  const w = 512, h = 128;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');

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

/** 专属贴图 1：皇家蓝白十二星座镀金星盘广场地砖（512×512） */
function createZodiacMosaicTexture(THREE, tracker) {
  const sz = 512, cx = 256, cy = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');

  // 外圈透明以便优雅嵌入广场石板
  g.clearRect(0, 0, sz, sz);

  // 外缘皇家深蓝大理石底盘
  const bg = g.createRadialGradient(cx, cy, 24, cx, cy, 246);
  bg.addColorStop(0, '#eef4ff');
  bg.addColorStop(0.28, '#dbeafe');
  bg.addColorStop(0.32, '#1e3a8a');
  bg.addColorStop(0.76, '#172554');
  bg.addColorStop(0.92, '#e2e8f0');
  bg.addColorStop(1, '#94a3b8');
  g.fillStyle = bg;
  g.beginPath();
  g.arc(cx, cy, 246, 0, Math.PI * 2);
  g.fill();

  // 十二宫放射镀金分隔与交替星蓝/雪瓷扇区
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2;
    const a1 = ((i + 1) / 12) * Math.PI * 2;
    g.fillStyle = i % 2 === 0 ? 'rgba(59,130,246,0.22)' : 'rgba(241,245,249,0.14)';
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, 224, a0, a1);
    g.closePath();
    g.fill();

    // 镀金分隔线
    g.strokeStyle = '#e8c468';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx + Math.cos(a0) * 86, cy + Math.sin(a0) * 86);
    g.lineTo(cx + Math.cos(a0) * 238, cy + Math.sin(a0) * 238);
    g.stroke();

    // 星座微星徽
    const am = (a0 + a1) * 0.5;
    const sx = cx + Math.cos(am) * 184;
    const sy = cy + Math.sin(am) * 184;
    g.fillStyle = '#fef08a';
    g.beginPath();
    g.arc(sx, sy, 5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(253,224,71,0.75)';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(sx - 11, sy); g.lineTo(sx + 11, sy);
    g.moveTo(sx, sy - 11); g.lineTo(sx, sy + 11);
    g.stroke();
  }

  // 多重同心镀金铜环与刻度齿
  [242, 224, 148, 86].forEach((r, idx) => {
    g.strokeStyle = idx % 2 === 0 ? '#f0c975' : '#cbd5e1';
    g.lineWidth = idx === 0 ? 7 : 4;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  });

  // 中心八角星辰罗盘
  g.fillStyle = '#f5d27d';
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? 82 : 28;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
  g.strokeStyle = '#1e3a8a';
  g.lineWidth = 3;
  g.stroke();

  return finalizeCanvasTex(THREE, tracker, c);
}

/** 专属贴图 2：《星夜蜜糖屋》蜂蜜苹果糖与烤栗子暖光灯箱招牌（512×192） */
function createSweetShopSignTexture(THREE, tracker) {
  const w = 512, h = 192;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');

  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#7c1d2c');
  bg.addColorStop(0.5, '#9f1239');
  bg.addColorStop(1, '#581122');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 鎏金外框与圆角装饰
  g.strokeStyle = '#fcd34d';
  g.lineWidth = 8;
  g.strokeRect(10, 10, w - 20, h - 20);
  g.strokeStyle = '#fef3c7';
  g.lineWidth = 2;
  g.strokeRect(20, 20, w - 40, h - 40);

  // 左侧晶莹苹果糖小徽章
  g.fillStyle = '#fb7185';
  g.beginPath(); g.arc(72, 92, 26, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff1f2';
  g.beginPath(); g.arc(64, 82, 7, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#fde68a';
  g.lineWidth = 5;
  g.beginPath(); g.moveTo(72, 118); g.lineTo(72, 152); g.stroke();

  // 右侧四芒金星装饰
  const drawStar = (sx, sy, r) => {
    g.fillStyle = '#fde68a';
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? r : r * 0.35;
      const x = sx + Math.cos(a) * rad, y = sy + Math.sin(a) * rad;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  };
  drawStar(440, 86, 22);
  drawStar(412, 128, 10);
  drawStar(464, 126, 9);

  // 中文鎏金招牌字样
  g.fillStyle = '#fffbeb';
  g.font = 'bold 48px "Microsoft YaHei", "Noto Serif SC", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('星夜蜜糖屋', w * 0.5, 78);

  g.fillStyle = '#fde68a';
  g.font = 'bold 24px "Microsoft YaHei", sans-serif';
  g.fillText('✦ 蜂蜜苹果糖 · 炭烤糖栗 ✦', w * 0.5, 134);

  return finalizeCanvasTex(THREE, tracker, c);
}

/** 专属贴图 3：紫蓝星空占星尖顶帐篷丝绒星纹帷幔（512×512） */
function createAstroTentTexture(THREE, tracker) {
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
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

/** 专属贴图 4：王都星辰祭门坊鎏金横幅（512×160） */
function createFestivalBannerTexture(THREE, tracker, titleText, subText) {
  const w = 512, h = 160;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');

  const bg = g.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(0.5, '#1e3a8a');
  bg.addColorStop(1, '#0f172a');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  g.strokeStyle = '#f5d07a';
  g.lineWidth = 7;
  g.strokeRect(8, 8, w - 16, h - 16);
  g.strokeStyle = '#93c5fd';
  g.lineWidth = 2;
  g.strokeRect(18, 18, w - 36, h - 36);

  // 两侧星徽
  [54, w - 54].forEach((sx) => {
    g.fillStyle = '#fde68a';
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 22 : 8;
      const x = sx + Math.cos(a) * r, y = h * 0.5 + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  });

  g.fillStyle = '#fef9c3';
  g.font = 'bold 42px "Microsoft YaHei", "Noto Serif SC", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(titleText, w * 0.5, 66);

  g.fillStyle = '#bae6fd';
  g.font = 'bold 20px Georgia, serif';
  g.fillText(subText, w * 0.5, 116);

  return finalizeCanvasTex(THREE, tracker, c);
}

/** 专属贴图 5：浮空魔导飞舟雪瓷深蓝镶金船体漆饰（512×256） */
function createAirshipHullTexture(THREE, tracker) {
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');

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
  const sz = 64, cx = 32, cy = 32;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(cx, cy, 1, cx, cy, 30);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.28, 'rgba(255,255,255,0.92)');
  rad.addColorStop(0.62, 'rgba(255,255,255,0.28)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, sz, sz);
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
   * 纹理克隆（独立 repeat + 安全可选链 PBR 法线/粗糙度，不污染共享 worldTex 缓存）与专属贴图生成
   * -------------------------------------------------------------------------- */
  const cobbleSrc = worldTex?.wetCobble?.() || {};
  const cobbleMap = cloneTexSafe(THREE, tracker, cobbleSrc?.map, 16, 6, true);
  const cobbleRough = cloneTexSafe(THREE, tracker, cobbleSrc?.roughnessMap, 16, 6, false);
  const carpetTex = cloneTexSafe(THREE, tracker, worldTex?.royalCarpet?.('#881337', '#f0c975'), 5.5, 1.15, true);
  const porcelainStoneTex = cloneTexSafe(THREE, tracker, worldTex?.stoneWall?.('porcelain'), 3, 1.5, true);
  const darkStoneTex = cloneTexSafe(THREE, tracker, worldTex?.stoneWall?.('dark'), 4, 2, true);
  const halfTimberTex = cloneTexSafe(THREE, tracker, worldTex?.halfTimberWall?.('#e7dfd0', '#38271f'), 2, 2, true);
  const slateTex = cloneTexSafe(THREE, tracker, worldTex?.slateRoof?.('#1d305c'), 3, 2, true);
  const warmWoodTex = cloneTexSafe(THREE, tracker, worldTex?.woodPlanks?.('warm')?.map, 2, 1, true);

  const zodiacTex = createZodiacMosaicTexture(THREE, tracker);
  const sweetSignTex = createSweetShopSignTexture(THREE, tracker);
  const astroTentTex = createAstroTentTexture(THREE, tracker);
  const westBannerTex = createFestivalBannerTexture(THREE, tracker, '王都 · 星辰祭夜市', 'ROYAL STAR FESTIVAL');
  const eastBannerTex = createFestivalBannerTexture(THREE, tracker, '圣阿斯拉 · 星穹礼道', 'SAINT ASRA ACADEMY');
  const airshipHullTex = createAirshipHullTexture(THREE, tracker);
  const sparkTex = createSparkSpriteTexture(THREE, tracker);
  const starBronzeTex = createStarBronzeReliefTexture(THREE, tracker);

  // 复用共享基础材质（全量安全 PBR 法线增强）
  const whiteMarbleMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xe6eef9,
    map: porcelainStoneTex,
    roughness: 0.52,
    metalness: 0.08,
  }, 'marble', 3, 1.5, { normalStrength: 0.55 })));
  wetSurfaces.push({ mat: whiteMarbleMat, dryRough: 0.52, wetRough: 0.18, dryMetal: 0.08, wetMetal: 0.24 });

  const carvedMarbleMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xf1f6fd,
    roughness: 0.44,
    metalness: 0.08,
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
  }, 'marble', 2, 2, { normalStrength: 0.22, useRoughness: false })));
  const darkIronMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1d2536,
    roughness: 0.4,
    metalness: 0.84,
  }, 'ashlar', 2, 2, { normalStrength: 0.48 })));
  const warmWoodMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x8f5b38,
    map: warmWoodTex,
    roughness: 0.72,
    metalness: 0.05,
  }, 'walnut', 2, 1, { normalStrength: 0.72 })));
  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x4b2e1e,
    roughness: 0.78,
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

  // 1.1 广场主地面（含全套 cobble PBR 法线与雨天反光响应）
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xcbd8ec,
    map: cobbleMap,
    roughnessMap: cobbleRough,
    roughness: 0.68,
    metalness: 0.12,
  }, 'cobble', 16, 6, { normalStrength: 0.95, useRoughness: false })));
  wetSurfaces.push({ mat: groundMat, dryRough: 0.68, wetRough: 0.16, dryMetal: 0.12, wetMetal: 0.36 });

  const ground = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(66, 28)), groundMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.set(0, 0, -2.5);
  ground.receiveShadow = true;
  group.add(ground);

  // 1.2 中央巨型十二星座镀金星盘广场嵌饰
  const zodiacMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: zodiacTex,
    transparent: true,
    roughness: 0.42,
    metalness: 0.25,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.16,
  }));
  wetSurfaces.push({ mat: zodiacMat, dryRough: 0.42, wetRough: 0.12, dryMetal: 0.25, wetMetal: 0.42 });
  const zodiacDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(5.6, 48)), zodiacMat);
  zodiacDisc.rotation.x = -Math.PI * 0.5;
  zodiacDisc.position.set(0.4, 0.018, -1.6);
  zodiacDisc.receiveShadow = true;
  group.add(zodiacDisc);

  // 星盘外缘镀金铜环立体嵌条
  const zodiacBrassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(5.55, 0.075, 10, 64)), brassMat);
  zodiacBrassRim.rotation.x = Math.PI * 0.5;
  zodiacBrassRim.position.set(0.4, 0.03, -1.6);
  group.add(zodiacBrassRim);

  // 1.3 东西通衢白石镶边与东侧通向学院大礼堂的绯红礼宾地毯
  const curbGeo = tracker.geo(new THREE.BoxGeometry(52, 0.08, 0.32));
  [-2.95, 3.25].forEach((cz) => {
    const curb = new THREE.Mesh(curbGeo, whiteMarbleMat);
    curb.position.set(0, 0.04, cz);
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

  // 1.4 东西双侧节庆哥特石拱门坊（隅石墩柱 + 立体石拱券 + 拱心石，精准视觉锚定 4 个权威出口）
  function buildFestivalArch(xPos, bannerTex, accentColor) {
    const arch = new THREE.Group();
    arch.position.set(xPos, 0, 0.1);
    const pillarGeo = tracker.geo(new THREE.BoxGeometry(0.92, 6.2, 1.0));
    const capGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.36, 1.32));
    const baseGeo = tracker.geo(new THREE.BoxGeometry(1.28, 0.62, 1.36));
    [-2.8, 2.8].forEach((pz) => {
      const p = new THREE.Mesh(pillarGeo, whiteMarbleMat);
      p.position.set(0, 3.1, pz);
      p.castShadow = true;
      const b = new THREE.Mesh(baseGeo, carvedMarbleMat);
      b.position.set(0, 0.31, pz);
      const bGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.09, 1.4)), brassMat);
      bGold.position.set(0, 0.66, pz);
      // 柱身交替石隅石
      for (let q = 0; q < 7; q++) {
        const qu = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(q % 2 === 0 ? 1.04 : 0.98, 0.42, 1.12)), carvedMarbleMat);
        qu.position.set(0, 1.15 + q * 0.72, pz);
        arch.add(qu);
      }
      const cap = new THREE.Mesh(capGeo, brassMat);
      cap.position.set(0, 6.3, pz);
      const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.28, 0)), tracker.mat(new THREE.MeshBasicMaterial({ color: accentColor })));
      finial.position.set(0, 6.86, pz);
      arch.add(p, b, bGold, cap, finial);
    });
    // 门坊顶梁、立体石拱券、鎏金拱心石与双面发光横幅
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.56, 6.7)), whiteMarbleMat);
    beam.position.set(0, 6.02, 0);
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.2, 7.1)), brassMat);
    topBar.position.set(0, 6.4, 0);
    const archCurve = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.38, 0.22, 8, 24, Math.PI)), carvedMarbleMat);
    archCurve.rotation.y = Math.PI * 0.5;
    archCurve.position.set(0, 3.55, 0);
    const archKey = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.58, 0.46)), brassMat);
    archKey.position.set(0, 5.95, 0);
    arch.add(beam, topBar, archCurve, archKey);

    const bMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: bannerTex,
      emissiveMap: bannerTex,
      emissive: new THREE.Color(0xfff5d6),
      emissiveIntensity: 0.65,
      roughness: 0.4,
      side: THREE.DoubleSide,
    }));
    const signBoard = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.8, 1.45)), bMat);
    signBoard.rotation.y = xPos < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    signBoard.position.set(xPos < 0 ? 0.4 : -0.4, 5.1, 0);
    arch.add(signBoard);
    group.add(arch);
  }
  buildFestivalArch(-22.8, westBannerTex, 0xfbbf24);
  buildFestivalArch(22.8, eastBannerTex, 0x38bdf8);

  // 1.5 【大理石宝瓶栏杆】（LatheGeometry 古典车制大理石宝瓶柱 + 多阶扶手线脚 + 蓝金星徽方墩）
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

  function buildMarbleVaseBalustrade(parent, { x0, x1, yBase = 0, z = 3.85, step = 0.52 }) {
    const len = Math.max(0.6, x1 - x0);
    const midX = (x0 + x1) * 0.5;
    // 多阶底座线脚 + 顶扶手线脚
    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.16, 0.34)), whiteMarbleMat);
    basePlinth.position.set(midX, yBase + 0.08, z);
    const baseBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.06, 0.28)), carvedMarbleMat);
    baseBead.position.set(midX, yBase + 0.18, z);
    const railUnder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.06, 0.24)), carvedMarbleMat);
    railUnder.position.set(midX, yBase + 0.86, z);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.08, 0.11, 0.34)), carvedMarbleMat);
    railTop.position.set(midX, yBase + 0.94, z);
    parent.add(basePlinth, baseBead, railUnder, railTop);

    // InstancedMesh 批量排布光滑车制大理石宝瓶柱
    const cnt = Math.max(2, Math.floor((len - 0.5) / step));
    const inst = new THREE.InstancedMesh(vaseBalusterGeo, carvedMarbleMat, cnt);
    const bDummy = new THREE.Object3D();
    for (let i = 0; i < cnt; i++) {
      const bx = (x0 + 0.32) + (cnt > 1 ? (i / (cnt - 1)) * (len - 0.64) : (len - 0.64) * 0.5);
      bDummy.position.set(bx, yBase + 0.19, z);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.setScalar(1);
      bDummy.updateMatrix();
      inst.setMatrixAt(i, bDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    parent.add(inst);

    // 两端雕花大理石望柱（带蓝金星徽与鎏金宝珠顶）
    [x0, x1].forEach((px) => {
      const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 1.04, 0.42)), whiteMarbleMat);
      pier.position.set(px, yBase + 0.52, z);
      const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.5, 0.12, 0.5)), carvedMarbleMat);
      pCap.position.set(px, yBase + 1.08, z);
      const pMedallion = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), brassMat);
      pMedallion.scale.set(0.9, 0.9, 0.35);
      pMedallion.position.set(px, yBase + 0.56, z + 0.22);
      const pFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.12, 10, 8)), brassMat);
      pFinial.position.set(px, yBase + 1.24, z);
      parent.add(pier, pCap, pMedallion, pFinial);
    });
  }

  const fgSections = [[-21.5, -13.5], [14.0, 21.8]];
  fgSections.forEach(([x0, x1]) => {
    buildMarbleVaseBalustrade(group, { x0, x1, yBase: 0, z: 3.85, step: 0.48 });
  });

  // 前景花箱与发光星花簇
  const flowerBoxPositions = [-17.5, -11.2, -2.5, 4.8, 11.4, 18.2];
  const flowerMatBlue = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.5,
  }));
  const flowerMatGold = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.55, roughness: 0.5,
  }));
  const bushLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x164e3f, roughness: 0.82 }));
  flowerBoxPositions.forEach((fx, idx) => {
    const fg = new THREE.Group();
    fg.position.set(fx, 0, idx % 2 === 0 ? 4.05 : 4.25);
    const box = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.55, 0.48, 0.62)), darkIronMat);
    box.position.y = 0.24;
    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.07, 0.68)), brassMat);
    trim.position.y = 0.48;
    const foliage = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.32, 0.46)), bushLeafMat);
    foliage.position.y = 0.58;
    fg.add(box, trim, foliage);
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

  // 广场边缘观赏树（远景两翼与中景侧翼，随风轻曳）
  [
    { x: -20.4, z: -6.8, style: 'mapleBlue', scale: 1.08, seed: 11 },
    { x: -5.6, z: -7.8, style: 'mapleRed', scale: 0.96, seed: 23 },
    { x: 6.4, z: -7.6, style: 'mapleBlue', scale: 1.05, seed: 37 },
    { x: 20.6, z: -6.8, style: 'cherry', scale: 1.02, seed: 51 },
  ].forEach((td) => {
    const tr = H.createStylizedTree(tracker, { style: td.style, scale: td.scale, seed: td.seed });
    tr.group.position.set(td.x, 0, td.z);
    group.add(tr.group);
    trees.push(tr);
  });

  // 1.6 广场北缘王都古石露台大理石宝瓶栏杆 + 四周精雕哥特商楼/礼堂立面（隅石/山花/深凹窗套/屋顶老虎窗）
  const darkStoneWallMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x9aa8bf,
    map: darkStoneTex,
    roughness: 0.72,
    metalness: 0.08,
  }, 'ashlar', 4, 2, { normalStrength: 0.85 })));
  wetSurfaces.push({ mat: darkStoneWallMat, dryRough: 0.72, wetRough: 0.24, dryMetal: 0.08, wetMetal: 0.22 });
  const northRetainingWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 1.45, 0.72)), darkStoneWallMat);
  northRetainingWall.position.set(0, 0.725, -9.5);
  northRetainingWall.receiveShadow = true;
  const northWallCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58.4, 0.18, 0.96)), carvedMarbleMat);
  northWallCoping.position.set(0, 1.54, -9.5);
  group.add(northRetainingWall, northWallCoping);
  // 北露台石墙上方全线加装大理石宝瓶栏杆（每 8m 一段）
  for (let wx = -24; wx < 24; wx += 8) {
    buildMarbleVaseBalustrade(group, { x0: wx, x1: wx + 8, yBase: 1.6, z: -9.5, step: 0.56 });
  }

  const warmWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(true),
    emissiveMap: worldTex?.windowPanes?.(true),
    emissive: new THREE.Color(0xffca68),
    emissiveIntensity: 1.35,
    roughness: 0.25,
  }));
  const coolWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(false),
    emissiveMap: worldTex?.windowPanes?.(false),
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 1.25,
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

  // 中远景王都哥特商楼与礼堂立面群（隅石 + 三角/阶梯哥特山花 + 深凹窗套 + 屋顶老虎窗，z: -11.5 ~ -13.4）
  const houseSpecs = [
    { x: -24.5, w: 6.2, h: 7.4, z: -11.5, cool: false, hall: false },
    { x: -17.5, w: 5.8, h: 6.8, z: -12.4, cool: false, hall: true },
    { x: -11.2, w: 5.6, h: 8.2, z: -12.8, cool: true, hall: false },
    { x: -4.8, w: 6.0, h: 7.2, z: -13.2, cool: false, hall: true },
    { x: 5.8, w: 5.8, h: 7.8, z: -13.0, cool: true, hall: true },
    { x: 12.2, w: 6.2, h: 7.0, z: -13.4, cool: false, hall: false },
    { x: 18.8, w: 6.0, h: 8.4, z: -12.2, cool: true, hall: true },
    { x: 25.0, w: 6.4, h: 7.5, z: -11.5, cool: false, hall: false },
  ];
  houseSpecs.forEach((hs) => {
    const hg = new THREE.Group();
    hg.position.set(hs.x, 0, hs.z);
    const depth = 3.8;
    const frontZ = depth * 0.5;

    // 底层石基 + 主体墙身 + 楼层腰线 + 出挑檐口
    const bodyMat = hs.hall ? whiteMarbleMat : cottageWallMat;
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w, hs.h, depth)), bodyMat);
    body.position.y = hs.h * 0.5;
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.28, 1.35, depth + 0.26)), darkStoneWallMat);
    plinth.position.y = 0.675;
    const belt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.22, 0.22, depth + 0.22)), carvedMarbleMat);
    belt.position.y = hs.h * 0.5;
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.5, 0.34, depth + 0.46)), carvedMarbleMat);
    cornice.position.y = hs.h + 0.08;
    hg.add(body, plinth, belt, cornice);

    // 两侧建筑转角【交替大理石隅石（Corner Quoins）】
    const qCnt = Math.max(6, Math.floor((hs.h - 1.4) / 0.72));
    [-1, 1].forEach((side) => {
      for (let q = 0; q < qCnt; q++) {
        const qw = q % 2 === 0 ? 0.42 : 0.26;
        const quoin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(qw, 0.48, 0.28)), carvedMarbleMat);
        quoin.position.set(side * (hs.w * 0.5 - qw * 0.28), 1.65 + q * 0.72, frontZ - 0.02);
        hg.add(quoin);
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

    // 面街中央【哥特山花（Triangular Pediment Gable + 雕花斜檐 + 玫瑰花纹圆窗）】
    const pedW = hs.w * 0.56;
    const pedH = 2.15;
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-pedW * 0.5, 0);
    pedShape.lineTo(pedW * 0.5, 0);
    pedShape.lineTo(0, pedH);
    pedShape.closePath();
    const pedMesh = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(pedShape, { depth: 1.55, bevelEnabled: false })),
      carvedMarbleMat
    );
    pedMesh.position.set(0, hs.h + 0.18, frontZ - 1.48);
    const pedPitch = Math.atan2(pedH, pedW * 0.5);
    const pedLen = Math.hypot(pedW * 0.56, pedH + 0.2);
    [-1, 1].forEach((side) => {
      const rake = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pedLen, 0.2, 0.34)), carvedMarbleMat);
      rake.position.set(side * pedW * 0.27, hs.h + 0.22 + pedH * 0.5, frontZ + 0.06);
      rake.rotation.z = side * -pedPitch;
      hg.add(rake);
    });
    const pedRose = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.065, 6, 16)), brassMat);
    pedRose.position.set(0, hs.h + 0.92, frontZ + 0.12);
    const pedRoseGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.32, 16)), hs.cool ? coolWinMat : warmWinMat);
    pedRoseGlass.position.set(0, hs.h + 0.92, frontZ + 0.1);
    const pedFin = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.65, 5)), brassMat);
    pedFin.position.set(0, hs.h + pedH + 0.55, frontZ + 0.08);
    hg.add(pedMesh, pedRose, pedRoseGlass, pedFin);

    // 屋顶两侧【双座哥特石板瓦老虎窗（Roof Dormers）】
    [-hs.w * 0.3, hs.w * 0.3].forEach((dx) => {
      const dm = new THREE.Group();
      dm.position.set(dx, hs.h + 0.55, frontZ * 0.62);
      const dBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 1.05, 0.96)), carvedMarbleMat);
      dBody.position.y = 0.52;
      const dRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.76, 0.88, 4)), roofMat);
      dRoof.rotation.y = Math.PI * 0.25;
      dRoof.position.y = 1.46;
      const dRec = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.68, 0.12)), recessShadowMat);
      dRec.position.set(0, 0.52, 0.46);
      const dGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.5, 0.6)), warmWinMat);
      dGlass.position.set(0, 0.52, 0.53);
      dm.add(dBody, dRoof, dRec, dGlass);
      hg.add(dm);
    });

    // 各层【深凹哥特石窗套（Recessed Molded Window Surrounds + 尖山花窗楣 + 十字窗棂）】
    const cols = 3, rows = 2;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const wx = (k - 1) * (hs.w * 0.29);
        const wy = 2.35 + r * 2.45;
        const wRec = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 1.48, 0.2)), recessShadowMat);
        wRec.position.set(wx, wy, frontZ + 0.02);
        const wMesh = new THREE.Mesh(
          tracker.geo(new THREE.PlaneGeometry(0.9, 1.32)),
          (hs.cool && (r + k) % 2 === 0) ? coolWinMat : warmWinMat
        );
        wMesh.position.set(wx, wy, frontZ + 0.13);
        const wJambL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 1.54, 0.24)), carvedMarbleMat);
        wJambL.position.set(wx - 0.52, wy, frontZ + 0.08);
        const wJambR = wJambL.clone();
        wJambR.position.x = wx + 0.52;
        const wSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.15, 0.34)), carvedMarbleMat);
        wSill.position.set(wx, wy - 0.78, frontZ + 0.14);
        const wLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.17, 0.3)), carvedMarbleMat);
        wLintel.position.set(wx, wy + 0.8, frontZ + 0.12);
        const wMullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 1.34, 0.06)), carvedMarbleMat);
        wMullion.position.set(wx, wy, frontZ + 0.16);
        const wTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.055, 0.06)), carvedMarbleMat);
        wTransom.position.set(wx, wy + 0.15, frontZ + 0.16);
        hg.add(wRec, wMesh, wJambL, wJambR, wSill, wLintel, wMullion, wTransom);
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

  // 2.1 雕花铁艺灯柱与节日彩杆（withLight: false，严格控制 PointLight <= 7）
  const lampCoords = [
    [-20.6, -3.3], [-12.6, -3.3], [-6.6, -3.3], [6.4, -3.3], [19.4, -3.3],
    [-19.2, 3.45], [-8.8, 3.45], [2.8, 3.45], [13.5, 3.45], [20.2, 3.45],
  ];
  lampCoords.forEach(([lx, lz], idx) => {
    const lp = H.createWroughtIronLamp(tracker, {
      height: lz < 0 ? 5.1 : 4.5,
      doubleHead: idx % 2 === 0,
      color: idx % 3 === 0 ? 0x93c5fd : 0xffcf78,
      withLight: false,
    });
    lp.group.position.set(lx, 0, lz);
    group.add(lp.group);
    lamps.push(lp);
  });

  // 2.2 头顶 156 盏纵横交错星辰祭花灯串（6 条抛物线缆绳 + 2 个 InstancedMesh 极致性能！）
  const cableSpecs = [
    { p0: [-22.4, 6.9, -4.6], p1: [-6.4, 7.3, 3.4], sag: 1.55, count: 26 },
    { p0: [-19.4, 7.1, 3.4], p1: [0.4, 7.8, -5.2], sag: 1.65, count: 26 },
    { p0: [-12.5, 7.0, -4.2], p1: [7.2, 7.2, 3.4], sag: 1.5, count: 26 },
    { p0: [-6.6, 7.4, 3.4], p1: [14.2, 7.8, -5.0], sag: 1.6, count: 26 },
    { p0: [0.4, 7.7, -5.2], p1: [21.0, 6.8, 3.4], sag: 1.55, count: 26 },
    { p0: [6.4, 7.2, 3.4], p1: [22.4, 7.0, -4.4], sag: 1.45, count: 26 },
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

  cableSpecs.forEach((cs, ci) => {
    const v0 = new THREE.Vector3(...cs.p0);
    const v1 = new THREE.Vector3(...cs.p1);
    const mid = v0.clone().lerp(v1, 0.5);
    mid.y -= cs.sag;
    const curve = new THREE.QuadraticBezierCurve3(v0, mid, v1);
    const tube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 26, 0.022, 4, false)), cableMat);
    group.add(tube);

    for (let i = 1; i <= cs.count; i++) {
      const t = i / (cs.count + 1);
      const pt = curve.getPoint(t);
      const baseCol = lanternPalette[(i + ci * 2) % lanternPalette.length];
      stringLanterns.push({
        ax: pt.x,
        ay: pt.y,
        az: pt.z,
        drop: 0.28 + (i % 3) * 0.14,
        phase: ci * 1.37 + i * 0.55,
        scale: 0.85 + (i % 4) * 0.09,
        baseCol,
      });
    }
  });

  const lanternCount = stringLanterns.length; // 156 盏！
  const lanternBodyGeo = tracker.geo(new THREE.SphereGeometry(0.18, 10, 8));
  lanternBodyGeo.scale(1.0, 1.38, 1.0);
  // MeshBasicMaterial 配合 setColorAt 既完美还原四色又不吃额外阴影开销，夜色下直达 Bloom！
  const lanternBodyMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const lanternBodyInst = new THREE.InstancedMesh(lanternBodyGeo, lanternBodyMat, lanternCount);
  group.add(lanternBodyInst);

  const lanternCapGeo = tracker.geo(new THREE.CylinderGeometry(0.12, 0.14, 0.06, 8));
  const lanternCapInst = new THREE.InstancedMesh(lanternCapGeo, brassMat, lanternCount * 2);
  group.add(lanternCapInst);

  // 为花灯天幕添加 10 枚柔和大型散射光晕 Sprite，营造星海霓虹氛围
  const canopyGlowMats = [];
  for (let i = 0; i < 10; i++) {
    const gx = -18 + i * 4.0;
    const gz = i % 2 === 0 ? -1.4 : 0.6;
    const gc = i % 3 === 0 ? 0x60a5fa : i % 3 === 1 ? 0xffcf70 : 0xc084fc;
    const gm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: gc,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(gm);
    sp.position.set(gx, 6.2 + (i % 2) * 0.45, gz);
    sp.scale.set(6.8, 4.2, 1);
    group.add(sp);
    canopyGlowMats.push(gm);
  }

  // 2.2b 【精细铁艺拱架 + 彩旗与星灯】（4 座跨广场雕花双弦锻铁拱架 + 鎏金星徽 + 悬垂彩旗串与星灯）
  const ironGantryX = [-17.2, -7.2, 6.8, 17.0];
  const gantryStarLanterns = [];
  const starLanternGlassMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const starLanternCyanMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x93c5fd }));

  function buildIronFestivalArch(xPos, idx) {
    const ag = new THREE.Group();
    ag.position.set(xPos, 0, 0);
    const zN = -3.48;
    const zS = 3.55;
    const postH = 4.65;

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
      for (let r = 0; r < 5; r++) {
        const scrollRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.016, 6, 12)), darkIronMat);
        scrollRing.rotation.y = Math.PI * 0.5;
        scrollRing.position.set(0, 1.35 + r * 0.8, pz);
        ag.add(scrollRing);
      }
      ag.add(base, collar);
    });

    // 跨街双弦锻铁弧拱（外弦 + 内弦 + 11 枚卷草铁环格栅）
    const outerPts = [];
    const innerPts = [];
    const spanZ = zS - zN;
    for (let k = 0; k <= 14; k++) {
      const t = k / 14;
      const z = zN + t * spanZ;
      const arcH = Math.sin(t * Math.PI);
      outerPts.push(new THREE.Vector3(0, postH + 0.58 + arcH * 2.15, z));
      innerPts.push(new THREE.Vector3(0, postH + 0.24 + arcH * 1.92, z));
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

    // 拱顶中央鎏金八芒星冠饰 + 3 盏精雕悬垂星灯（中心 + 两侧，零额外 PointLight）
    const apex = outerCurve.getPoint(0.5);
    const starCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.28, 0)), brassMat);
    starCrest.scale.set(0.55, 1.35, 1.35);
    starCrest.position.set(0, apex.y + 0.34, apex.z);
    const crestRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.024, 6, 18)), brassMat);
    crestRing.rotation.y = Math.PI * 0.5;
    crestRing.position.set(0, apex.y + 0.34, apex.z);
    ag.add(starCrest, crestRing);

    [0.24, 0.5, 0.76].forEach((ft, fi) => {
      const anchor = innerCurve.getPoint(ft);
      const slPivot = new THREE.Group();
      slPivot.position.set(0, anchor.y, anchor.z);
      const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 5)), darkIronMat);
      chain.position.y = -0.22;
      const starCore = new THREE.Mesh(
        tracker.geo(new THREE.OctahedronGeometry(0.2, 0)),
        (idx + fi) % 2 === 0 ? starLanternGlassMat : starLanternCyanMat
      );
      starCore.position.y = -0.54;
      const starCage = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.018, 6, 14)), brassMat);
      starCage.position.y = -0.54;
      const slHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: worldTex?.glowDisc?.(),
        color: (idx + fi) % 2 === 0 ? 0xffd570 : 0x7dd3fc,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      slHalo.position.y = -0.54;
      slHalo.scale.set(1.65, 1.65, 1);
      slPivot.add(chain, starCore, starCage, slHalo);
      ag.add(slPivot);
      gantryStarLanterns.push({ pivot: slPivot, phase: idx * 1.4 + fi * 0.9 });
    });

    group.add(ag);
  }
  ironGantryX.forEach((gx, idx) => buildIronFestivalArch(gx, idx));

  // 铁艺拱架之间悬垂的星辰祭皇家蓝/雪白/淡金/绯红三角彩旗串（InstancedMesh 极致性能！）
  const buntingSpans = [
    { x0: -22.5, x1: -17.2, z: -3.2, y: 5.55 },
    { x0: -17.2, x1: -7.2, z: -3.2, y: 5.65 },
    { x0: -7.2, x1: 6.8, z: -3.2, y: 5.85 },
    { x0: 6.8, x1: 17.0, z: -3.2, y: 5.65 },
    { x0: 17.0, x1: 22.5, z: -3.2, y: 5.55 },
    { x0: -17.2, x1: -7.2, z: 3.3, y: 5.45 },
    { x0: 6.8, x1: 17.0, z: 3.3, y: 5.45 },
  ];
  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(-0.18, 0);
  pennantShape.lineTo(0.18, 0);
  pennantShape.lineTo(0, -0.46);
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
    const p0 = new THREE.Vector3(bs.x0, bs.y, bs.z);
    const p1 = new THREE.Vector3(bs.x1, bs.y, bs.z);
    const mid = p0.clone().lerp(p1, 0.5);
    mid.y -= 0.72;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
    const rope = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 16, 0.014, 4, false)), darkIronMat);
    group.add(rope);
    const cnt = Math.max(6, Math.floor(Math.abs(bs.x1 - bs.x0) / 0.65));
    for (let k = 1; k <= cnt; k++) {
      const pt = curve.getPoint(k / (cnt + 1));
      pennantData.push({
        x: pt.x, y: pt.y, z: pt.z,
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
    pInitDummy.rotation.set(0, 0, 0);
    pInitDummy.updateMatrix();
    pennantInst.setMatrixAt(i, pInitDummy.matrix);
    pennantInst.setColorAt(i, pd.col);
  }
  pennantInst.instanceMatrix.needsUpdate = true;
  if (pennantInst.instanceColor) pennantInst.instanceColor.needsUpdate = true;
  group.add(pennantInst);

  // 2.3 【西段 x: -15.8, z: -3.5】《星夜蜜糖屋》蜂蜜苹果糖与烤栗子小吃摊
  const sweetStall = new THREE.Group();
  sweetStall.position.set(-15.8, 0, -3.5);
  group.add(sweetStall);

  // 木棚立柱与雕花柜台
  const stallPostGeo = tracker.geo(new THREE.BoxGeometry(0.16, 3.25, 0.16));
  [[-2.25, -1.1], [2.25, -1.1], [-2.25, 1.1], [2.25, 1.1]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(stallPostGeo, darkWoodMat);
    p.position.set(px, 1.625, pz);
    p.castShadow = true;
    sweetStall.add(p);
  });
  const counterBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.5, 1.05, 1.35)), warmWoodMat);
  counterBase.position.set(0, 0.525, 0.42);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  const counterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.78, 0.12, 1.56)), darkWoodMat);
  counterTop.position.set(0, 1.08, 0.44);
  const backPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.48, 2.5, 0.14)), darkWoodMat);
  backPanel.position.set(0, 1.25, -1.08);
  sweetStall.add(counterBase, counterTop, backPanel);

  // 红金条纹斜顶棚与垂边扇形流苏
  const awningStripeCount = 9;
  const stripeW = 4.95 / awningStripeCount;
  for (let i = 0; i < awningStripeCount; i++) {
    const sm = i % 2 === 0 ? crimsonFabricMat : tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }));
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stripeW + 0.01, 0.08, 2.95)), sm);
    slat.position.set(-2.475 + (i + 0.5) * stripeW, 3.34, 0.15);
    slat.rotation.x = 0.24;
    const flap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stripeW * 0.92, 0.32, 0.05)), sm);
    flap.position.set(-2.475 + (i + 0.5) * stripeW, 2.86, 1.56);
    sweetStall.add(slat, flap);
  }

  // 《星夜蜜糖屋》发光灯箱招牌
  const sweetSignMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: sweetSignTex,
    emissiveMap: sweetSignTex,
    emissive: new THREE.Color(0xffe7b8),
    emissiveIntensity: 0.85,
    roughness: 0.25,
  }));
  const sweetSignMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 1.15, 0.16)), sweetSignMat);
  sweetSignMesh.position.set(0, 3.92, 0.85);
  sweetStall.add(sweetSignMesh);

  // 晶莹红亮 3D 蜂蜜苹果糖展示架（15 根带 clearcoat 高光糖衣！）
  const appleCandyGroup = new THREE.Group();
  appleCandyGroup.position.set(-1.15, 1.14, 0.65);
  sweetStall.add(appleCandyGroup);

  const standBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.45, 0.22, 0.55)), darkWoodMat);
  standBlock.position.y = 0.11;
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
      const by = 0.2 + row * 0.08;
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

  // 右侧冒热气的铜锅烤栗子炉与街边木桶道具
  const stoveBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.52, 12)), darkIronMat);
  stoveBody.position.set(1.15, 1.4, 0.52);
  const copperWok = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.46, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)), brassMat);
  copperWok.position.set(1.15, 1.72, 0.52);
  const emberBed = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.38, 12)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0xff6b2b })));
  emberBed.rotation.x = -Math.PI * 0.5;
  emberBed.position.set(1.15, 1.66, 0.52);
  sweetStall.add(stoveBody, copperWok, emberBed);

  // 烤栗子上升热气 Sprite 群
  const steamSprites = [];
  for (let i = 0; i < 6; i++) {
    const stm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffe4c4,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(stm);
    sp.position.set(1.15 + (i % 3 - 1) * 0.12, 1.85 + i * 0.24, 0.52);
    sp.scale.set(0.65, 0.65, 1);
    sweetStall.add(sp);
    steamSprites.push({ sp, mat: stm, phase: i * 1.1 });
  }

  // 摊前两侧垂挂暖黄油纸灯笼 + 街边木桶果筐
  const stallLanternMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd570 }));
  [-2.05, 2.05].forEach((lx) => {
    const lan = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 10, 8)), stallLanternMat);
    lan.scale.set(1, 1.32, 1);
    lan.position.set(lx, 2.48, 1.38);
    sweetStall.add(lan);
  });
  const barrel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.28, 0.78, 10)), warmWoodMat);
  barrel.position.set(-2.65, 0.39, 0.85);
  const barrelHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.025, 6, 16)), darkIronMat);
  barrelHoop.rotation.x = Math.PI * 0.5;
  barrelHoop.position.set(-2.65, 0.56, 0.85);
  sweetStall.add(barrel, barrelHoop);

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
  const sweetLight = new THREE.PointLight(0xffaa4c, 3.2, 14, 1.65);
  sweetLight.position.set(-15.8, 2.85, -2.55);
  group.add(sweetLight);

  // 2.4 【西中 x: -9.5, z: -3.8】紫蓝星空占星帐篷与悬浮鎏金塔罗牌
  const astroGroup = new THREE.Group();
  astroGroup.position.set(-9.5, 0, -3.8);
  group.add(astroGroup);

  const tentMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: astroTentTex,
    roughness: 0.78,
    metalness: 0.12,
    side: THREE.DoubleSide,
  }));
  // 八棱锥高耸尖顶帷帐
  const tentRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.75, 3.2, 8, 1, true)), tentMat);
  tentRoof.position.y = 3.85;
  tentRoof.castShadow = true;
  const tentWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.55, 2.7, 2.35, 8, 1, true, Math.PI * 0.25, Math.PI * 1.5)), tentMat);
  tentWall.position.y = 1.175;
  astroGroup.add(tentRoof, tentWall);

  // 帐顶鎏金新月尖饰与两侧束起门帘立柱
  const crescentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.05, 8, 20, Math.PI * 1.45)), brassMat);
  crescentRing.position.set(0, 5.75, 0);
  crescentRing.rotation.z = 0.5;
  const tentPoleTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.06, 0.65, 8)), brassMat);
  tentPoleTop.position.y = 5.4;
  astroGroup.add(crescentRing, tentPoleTop);

  // 帐前垂挂微光星帘珠串
  const beadMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfde68a }));
  const beadGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  for (let i = 0; i < 9; i++) {
    const bx = -1.35 + i * 0.34;
    const dropCnt = 2 + (Math.abs(i - 4));
    for (let k = 0; k < dropCnt; k++) {
      const bd = new THREE.Mesh(beadGeo, beadMat);
      bd.position.set(bx, 2.3 - k * 0.19, 2.28);
      astroGroup.add(bd);
    }
  }

  // 占星圆桌 + 深紫天鹅绒桌布 + 发光水晶占卜球 + 三张悬浮鎏金塔罗牌
  const astroTable = new THREE.Group();
  astroTable.position.set(0, 0, 1.55);
  astroGroup.add(astroTable);

  const velvetMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b1d70, roughness: 0.85 }));
  const tableCloth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.84, 0.96, 0.94, 16)), velvetMat);
  tableCloth.position.y = 0.47;
  const clothGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.85, 0.025, 6, 24)), brassMat);
  clothGoldTrim.rotation.x = Math.PI * 0.5;
  clothGoldTrim.position.y = 0.94;
  const crystalPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.22, 0.18, 12)), brassMat);
  crystalPedestal.position.y = 1.03;
  astroTable.add(tableCloth, clothGoldTrim, crystalPedestal);

  const crystalBallMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc4b5fd,
    emissive: 0x6366f1,
    emissiveIntensity: 0.95,
    roughness: 0.06,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  const crystalBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.26, 20, 16)), crystalBallMat);
  crystalBall.position.y = 1.34;
  astroTable.add(crystalBall);

  const crystalHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crystalHalo = new THREE.Sprite(crystalHaloMat);
  crystalHalo.position.y = 1.34;
  crystalHalo.scale.set(1.65, 1.65, 1);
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
  tarotRing.position.y = 1.38;
  astroTable.add(tarotRing);

  // 三张悬浮微颤的鎏金塔罗星辰牌
  const tarotCards = [];
  const cardGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.38, 0.018));
  const cardColors = [0x1e3a8a, 0x4c1d95, 0x0f766e];
  for (let i = 0; i < 3; i++) {
    const cm = tracker.mat(new THREE.MeshStandardMaterial({
      color: cardColors[i],
      emissive: new THREE.Color(i === 1 ? 0x818cf8 : 0x38bdf8),
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.55,
    }));
    const card = new THREE.Mesh(cardGeo, cm);
    const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.40, 0.01)), brassMat);
    card.add(frame);
    astroTable.add(card);
    tarotCards.push({ mesh: card, mat: cm, idx: i });
  }

  // 黄铜桌侧星盘小道具
  const miniAstrolabe = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.018, 6, 18)), brassMat);
  miniAstrolabe.position.set(0.54, 1.12, 0.16);
  miniAstrolabe.rotation.set(0.4, 0.5, 0);
  astroTable.add(miniAstrolabe);

  // [PointLight #2] 占星帐篷秘紫星光
  const astroLight = new THREE.PointLight(0x9b8cff, 2.8, 12, 1.65);
  astroLight.position.set(-9.5, 2.75, -2.35);
  group.add(astroLight);

  // 2.5 【偏西中 x: -4.2, z: -2.4】祈愿天灯制作桌（含预热示范孔明灯）
  const lanternDeskGroup = new THREE.Group();
  lanternDeskGroup.position.set(-4.2, 0, -2.4);
  group.add(lanternDeskGroup);

  const deskTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.5, 0.1, 1.1)), warmWoodMat);
  deskTop.position.y = 0.88;
  deskTop.castShadow = true;
  const deskRunner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.9, 1.12)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })));
  deskRunner.rotation.x = -Math.PI * 0.5;
  deskRunner.position.y = 0.935;
  lanternDeskGroup.add(deskTop, deskRunner);
  [[-1.08, -0.44], [1.08, -0.44], [-1.08, 0.44], [1.08, 0.44]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.88, 0.1)), darkWoodMat);
    leg.position.set(lx, 0.44, lz);
    lanternDeskGroup.add(leg);
  });

  // 桌面上堆叠的未燃米白金箔祈愿天灯与毛笔墨砚
  const unlitPaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8e1, roughness: 0.82 }));
  [[-0.82, 0.12], [-0.54, -0.14], [0.82, 0.16]].forEach(([px, pz], idx) => {
    const ul = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.13, 0.34, 8)), unlitPaperMat);
    ul.position.set(px, 1.1 + idx * 0.01, pz);
    ul.rotation.z = idx === 1 ? 0.35 : 0;
    lanternDeskGroup.add(ul);
  });
  const inkstone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.05, 0.32)), darkIronMat);
  inkstone.position.set(0.42, 0.96, 0.25);
  const brush = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.36, 6)), darkWoodMat);
  brush.rotation.z = Math.PI * 0.5;
  brush.rotation.y = 0.4;
  brush.position.set(0.48, 0.99, 0.34);
  lanternDeskGroup.add(inkstone, brush);

  // 桌面上方悬停预热的示范天灯
  const demoLantern = new THREE.Group();
  demoLantern.position.set(0, 1.36, 0);
  const demoPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: new THREE.Color(0xffaa33),
    emissiveIntensity: 1.55,
    roughness: 0.45,
  }));
  const demoShell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.23, 0.15, 0.48, 8)), demoPaperMat);
  const demoRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.014, 6, 16)), brassMat);
  demoRim.rotation.x = Math.PI * 0.5;
  demoRim.position.y = -0.23;
  const demoGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffc04d,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const demoGlow = new THREE.Sprite(demoGlowMat);
  demoGlow.scale.set(1.5, 1.5, 1);
  demoLantern.add(demoShell, demoRim, demoGlow);
  lanternDeskGroup.add(demoLantern);

  // [PointLight #3] 天灯祈愿桌暖金主光
  const deskLight = new THREE.PointLight(0xffcb66, 2.9, 12, 1.65);
  deskLight.position.set(-4.2, 2.55, -1.6);
  group.add(deskLight);

  // 2.6 【中段 x: 0.4, z: -4.2】宏伟星辰祭魔导日晷喷泉（精雕多阶石线脚底座 + 蓝金星纹铜饰 + 三层反向旋转天球仪）
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0.4, 0, -4.2);
  group.add(fountainGroup);

  // 三阶白石线脚八角喷泉台基 + 蓝金星纹铜饰浮雕腰带 + 8 根角柱与铜星徽章
  const stepTier0 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.32, 4.52, 0.16, 8)), whiteMarbleMat);
  stepTier0.position.y = 0.08;
  stepTier0.receiveShadow = true;
  const stepBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(3.88, 4.12, 0.24, 8)), carvedMarbleMat);
  stepBase.position.y = 0.26;
  stepBase.receiveShadow = true;
  const stepGoldFillet = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.84, 0.036, 6, 8)), brassMat);
  stepGoldFillet.rotation.x = Math.PI * 0.5;
  stepGoldFillet.rotation.z = Math.PI / 8;
  stepGoldFillet.position.y = 0.39;
  const basinWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(3.42, 3.62, 0.68, 8)), whiteMarbleMat);
  basinWall.position.y = 0.72;
  basinWall.castShadow = true;
  // 喷泉外壁环绕【蓝金星纹铜饰浮雕带】
  const basinBronzeFrieze = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(3.54, 3.62, 0.34, 8, 1, true)),
    starBronzeMat
  );
  basinBronzeFrieze.position.y = 0.72;
  const basinRimLower = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.38, 0.11, 8, 8)), carvedMarbleMat);
  basinRimLower.rotation.x = Math.PI * 0.5;
  basinRimLower.rotation.z = Math.PI / 8;
  basinRimLower.position.y = 1.03;
  const basinRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.26, 0.14, 8, 8)), carvedMarbleMat);
  basinRim.rotation.x = Math.PI * 0.5;
  basinRim.rotation.z = Math.PI / 8;
  basinRim.position.y = 1.12;
  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.22, 0.048, 6, 32)), brassMat);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.position.y = 1.22;
  fountainGroup.add(stepTier0, stepBase, stepGoldFillet, basinWall, basinBronzeFrieze, basinRimLower, basinRim, rimGold);

  // 八角壁转角雕花大理石角柱 + 8 枚立体蓝金星纹铜饰徽章
  for (let i = 0; i < 8; i++) {
    const ca = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cornerPil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.78, 0.32)), carvedMarbleMat);
    cornerPil.position.set(Math.cos(ca) * 3.55, 0.74, Math.sin(ca) * 3.55);
    cornerPil.rotation.y = -ca;
    const pilFin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.09, 8, 8)), brassMat);
    pilFin.position.set(Math.cos(ca) * 3.55, 1.22, Math.sin(ca) * 3.55);
    fountainGroup.add(cornerPil, pilFin);

    // 每面正中嵌蓝釉金星铜饰圆盘
    const fa = (i / 8) * Math.PI * 2;
    const plaque = new THREE.Group();
    plaque.position.set(Math.cos(fa) * 3.42, 0.72, Math.sin(fa) * 3.42);
    plaque.rotation.y = Math.atan2(Math.cos(fa), Math.sin(fa));
    const discEnamel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12)), royalBlueEnamelMat);
    discEnamel.rotation.x = Math.PI * 0.5;
    const starBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.15, 0)), brassMat);
    starBoss.scale.set(1.0, 1.0, 0.38);
    starBoss.position.z = 0.04;
    const bronzeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.028, 6, 16)), brassMat);
    bronzeRim.position.z = 0.03;
    plaque.add(discEnamel, starBoss, bronzeRim);
    fountainGroup.add(plaque);
  }

  // 自定义 GLSL 发光星河蓝池水（支持雨滴涟漪 + 谐振蓝金冲击波）
  const fountainWaterMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uRain: { value: 0 },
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
      uniform float uRain;
      uniform float uResonance;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);
        vec3 deep = vec3(0.06, 0.17, 0.42);
        vec3 mid = vec3(0.16, 0.48, 0.92);
        vec3 gold = vec3(0.98, 0.85, 0.48);
        float ripples = sin(r * 26.0 - uTime * 3.8) * 0.5 + 0.5;
        float spiral = sin(a * 6.0 + r * 10.0 - uTime * 1.9) * 0.5 + 0.5;
        vec3 col = mix(deep, mid, 0.35 + ripples * 0.32 + (1.0 - r) * 0.35);
        col += vec3(0.55, 0.86, 1.0) * pow(spiral * ripples, 3.0) * 0.48;
        // 谐振时向外扩散的星河金蓝光波
        float wave = exp(-pow((r - fract(uTime * 0.85)) * 7.5, 2.0)) * uResonance;
        col += mix(vec3(0.45, 0.88, 1.0), gold, 0.55) * (wave * 1.15 + uResonance * 0.25);
        // 雨滴微涟漪
        if (uRain > 0.05) {
          vec2 g = fract(vUv * 9.0) - 0.5;
          float rr = length(g);
          float drop = smoothstep(0.04, 0.0, abs(rr - fract(uTime * 1.6 + floor(vUv.x * 9.0) * 0.37) * 0.42));
          col += vec3(0.8, 0.94, 1.0) * drop * uRain * 0.42;
        }
        gl_FragColor = vec4(col, 0.92);
      }
    `,
  }));
  const fountainWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(3.14, 32)), fountainWaterMat);
  fountainWater.rotation.x = -Math.PI * 0.5;
  fountainWater.position.y = 0.98;
  fountainGroup.add(fountainWater);

  // 中央多阶线脚雕花石柱 + 蓝金星纹铜环 + 巨型镀金黄铜三层天球仪魔导日晷
  const pedBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.95, 1.14, 0.46, 8)), carvedMarbleMat);
  pedBase.position.y = 0.96;
  const centerPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.82, 1.65, 8)), whiteMarbleMat);
  centerPedestal.position.y = 1.78;
  const pedBronzeBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.72, 0.78, 0.36, 8, 1, true)), starBronzeMat);
  pedBronzeBand.position.y = 1.72;
  const bowlUpper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.22, 0.52, 0.4, 12)), carvedMarbleMat);
  bowlUpper.position.y = 2.68;
  const bowlGoldLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.2, 0.045, 6, 24)), brassMat);
  bowlGoldLip.rotation.x = Math.PI * 0.5;
  bowlGoldLip.position.y = 2.88;
  fountainGroup.add(pedBase, centerPedestal, pedBronzeBand, bowlUpper, bowlGoldLip);

  const armillaryGroup = new THREE.Group();
  armillaryGroup.position.y = 4.35;
  fountainGroup.add(armillaryGroup);

  const armRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.52, 0.075, 10, 40)), brassMat);
  const armRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.22, 0.065, 10, 36)), brassMat);
  armRingMid.rotation.x = Math.PI * 0.38;
  const armRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.92, 0.055, 10, 32)), brassMat);
  armRingInner.rotation.y = Math.PI * 0.42;
  // 日晷斜轴指针
  const gnomonRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 3.65, 8)), brassMat);
  gnomonRod.rotation.z = 0.42;
  armillaryGroup.add(armRingOuter, armRingMid, armRingInner, gnomonRod);

  // 在外环点缀 12 颗微亮星座钉
  const studMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const studGeo = tracker.geo(new THREE.SphereGeometry(0.055, 6, 6));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(studGeo, studMat);
    st.position.set(Math.cos(a) * 1.52, Math.sin(a) * 1.52, 0);
    armRingOuter.add(st);
  }

  // 天球仪核心悬浮蓝金星核水晶 + 光晕
  const sundialCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
  }));
  const sundialCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), sundialCoreMat);
  armillaryGroup.add(sundialCore);

  const sundialHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sundialHalo = new THREE.Sprite(sundialHaloMat);
  sundialHalo.scale.set(3.4, 3.4, 1);
  armillaryGroup.add(sundialHalo);

  // 喷泉 64 颗抛物线水珠粒子（16 股 × 4 颗，Points 零开销）
  const jetCount = 64;
  const jetPos = new Float32Array(jetCount * 3);
  const jetGeo = tracker.geo(new THREE.BufferGeometry());
  jetGeo.setAttribute('position', new THREE.BufferAttribute(jetPos, 3));
  const jetMat = tracker.mat(new THREE.PointsMaterial({
    map: sparkTex,
    color: 0xbae6fd,
    size: 0.24,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const jetPoints = new THREE.Points(jetGeo, jetMat);
  fountainGroup.add(jetPoints);

  // [PointLight #4] 中央魔导日晷喷泉苍蓝主光
  const fountainLight = new THREE.PointLight(0x60a5fa, 3.6, 16, 1.55);
  fountainLight.position.set(0.4, 3.85, -3.2);
  group.add(fountainLight);

  // 2.7 【东段 x: 13.5, z: -4.6】多阶石线脚星祭登舟礼台 + 蓝金星纹铜饰 + 精巧华丽「浮空魔导飞舟」
  const dockGroup = new THREE.Group();
  dockGroup.position.set(13.5, 0, -4.6);
  group.add(dockGroup);

  // 多阶白石线脚登舟礼台 + 蓝金星纹铜饰腰带 + 两侧大理石宝瓶护栏
  const tier0 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.3, 0.16, 5.9)), carvedMarbleMat);
  tier0.position.y = 0.08;
  tier0.receiveShadow = true;
  const tier1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.8, 0.46, 5.4)), whiteMarbleMat);
  tier1.position.y = 0.39;
  tier1.receiveShadow = true;
  const tier1Cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.02, 0.1, 5.62)), carvedMarbleMat);
  tier1Cornice.position.y = 0.65;
  const tier2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.6, 0.48, 4.4)), whiteMarbleMat);
  tier2.position.y = 0.88;
  tier2.receiveShadow = true;
  const stageBronzeApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.68, 0.3, 4.48)), starBronzeMat);
  stageBronzeApron.position.y = 0.88;
  dockGroup.add(tier0, tier1, tier1Cornice, tier2, stageBronzeApron);

  // 舞台前缘两翼大理石宝瓶护栏（留空中央登舟礼阶）
  buildMarbleVaseBalustrade(dockGroup, { x0: -4.7, x1: -1.9, yBase: 1.1, z: 2.12, step: 0.46 });
  buildMarbleVaseBalustrade(dockGroup, { x0: 1.9, x1: 4.7, yBase: 1.1, z: 2.12, step: 0.46 });

  // 平台正前方三阶礼梯与两侧雕花石阶颊墙
  for (let s = 0; s < 3; s++) {
    const stp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.4 - s * 0.2, 0.24, 0.52)), carvedMarbleMat);
    stp.position.set(0, 0.12 + s * 0.26, 2.95 - s * 0.42);
    dockGroup.add(stp);
  }
  const deckGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.76, 0.09, 4.56)), brassMat);
  deckGoldTrim.position.y = 1.12;
  dockGroup.add(deckGoldTrim);

  // 6 根黄铜系泊柱 + 红蓝魔导航标灯
  const beaconMats = [];
  [[-4.4, 1.9], [4.4, 1.9], [-4.4, -1.9], [4.4, -1.9], [-2.0, 1.9], [2.0, 1.9]].forEach(([bx, bz], idx) => {
    const bollard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.15, 0.88, 10)), brassMat);
    bollard.position.set(bx, 1.54, bz);
    const bm = tracker.mat(new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0x38bdf8 : 0xf43f5e }));
    const lampTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.09, 8, 8)), bm);
    lampTop.position.set(bx, 2.04, bz);
    dockGroup.add(bollard, lampTop);
    beaconMats.push(bm);
  });

  // 高台前方黄铜魔导试启动控制台（玩家 [E] 交互实体！）
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(-0.7, 0, 3.35);
  dockGroup.add(consoleGroup);
  const conBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 1.12, 0.62)), darkIronMat);
  conBase.position.y = 0.56;
  const conPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.14, 0.58)), brassMat);
  conPanel.position.set(0, 1.15, 0.04);
  conPanel.rotation.x = 0.34;
  const conGaugeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const conGauge = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.16, 16)), conGaugeMat);
  conGauge.position.set(-0.2, 1.24, 0.08);
  conGauge.rotation.x = -Math.PI * 0.5 + 0.34;
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0.24, 1.18, 0.06);
  const leverArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6)), brassMat);
  leverArm.position.y = 0.2;
  const leverKnobMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
  const leverKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 10, 10)), leverKnobMat);
  leverKnob.position.y = 0.42;
  leverPivot.add(leverArm, leverKnob);
  leverPivot.rotation.x = -0.35;
  consoleGroup.add(conBase, conPanel, conGauge, leverPivot);

  // ----- 精巧华丽「浮空魔导飞舟」（总长 ~10.8m，悬停于高台之上） -----
  const airshipGroup = new THREE.Group();
  airshipGroup.position.set(13.5, 2.95, -4.6);
  group.add(airshipGroup);

  const hullMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: airshipHullTex,
    roughness: 0.34,
    metalness: 0.24,
  }));
  wetSurfaces.push({ mat: hullMat, dryRough: 0.34, wetRough: 0.14, dryMetal: 0.24, wetMetal: 0.38 });

  // 流线型主船体：船舯 + 收窄前艏 + 收窄后艉 + 底部镀金龙骨
  const hullMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 1.48, 2.38)), hullMat);
  hullMid.castShadow = true;
  airshipGroup.add(hullMid);

  const hullBow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 1.26, 2.85, 6)), hullMat);
  hullBow.rotation.z = Math.PI * 0.5;
  hullBow.scale.set(0.68, 1.0, 0.94);
  hullBow.position.set(-4.15, 0.12, 0);
  airshipGroup.add(hullBow);

  const hullStern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.45, 1.22, 2.35, 6)), hullMat);
  hullStern.rotation.z = -Math.PI * 0.5;
  hullStern.scale.set(0.68, 1.0, 0.92);
  hullStern.position.set(3.92, 0.16, 0);
  airshipGroup.add(hullStern);

  // 底部镀金龙骨与上翘船首冲角
  const keel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.2, 0.22, 0.32)), brassMat);
  keel.position.set(0, -0.82, 0);
  const bowsprit = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.12, 1.85, 8)), brassMat);
  bowsprit.rotation.z = Math.PI * 0.5 + 0.24;
  bowsprit.position.set(-5.85, 0.55, 0);
  airshipGroup.add(keel, bowsprit);

  // 船首雕花星翼船首像 + 冰蓝航行灯
  const figureheadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.3,
  }));
  [-0.36, 0.36].forEach((fz) => {
    const wing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.34, 0.08)), figureheadMat);
    wing.position.set(-5.05, 0.45, fz);
    wing.rotation.y = fz > 0 ? -0.45 : 0.45;
    wing.rotation.z = 0.25;
    airshipGroup.add(wing);
  });
  const bowLamp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 10, 10)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc })));
  bowLamp.position.set(-6.68, 0.76, 0);
  airshipGroup.add(bowLamp);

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
    color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, side: THREE.DoubleSide, roughness: 0.5,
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
    // 吊臂与引擎外壳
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

  // 两对优雅半透明发光魔导星翼帆
  const wingSailMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.72,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    roughness: 0.15,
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

  // 船腹硕大冰蓝浮空魔导晶核 + 两圈高速自转魔纹光环 + GLSL 浮空能量光锥
  const coreMount = new THREE.Group();
  coreMount.position.set(0, -1.25, 0);
  airshipGroup.add(coreMount);

  const airshipCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.9,
    roughness: 0.05,
    metalness: 0.1,
    clearcoat: 1.0,
  }));
  const airshipCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.62, 0)), airshipCoreMat);
  airshipCore.scale.set(1.15, 1.35, 1.15);
  coreMount.add(airshipCore);

  const runeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.82,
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
    map: worldTex.glowDisc(),
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(3.8, 3.8, 1);
  coreMount.add(coreHalo);

  // 向下投射的浮空魔导能量光锥（H.createVolumetricShaft 自定义 GLSL 着色器）
  const levitationCone = H.createVolumetricShaft(tracker, {
    topR: 0.52,
    botR: 2.35,
    height: 3.4,
    color: 0x38bdf8,
    opacity: 0.34,
  });
  levitationCone.mesh.position.set(0, -1.65, 0);
  coreMount.add(levitationCone.mesh);

  // [PointLight #5] 浮空魔导飞舟蓝晶魔核主光
  const airshipLight = new THREE.PointLight(0x38bdf8, 4.2, 18, 1.5);
  airshipLight.position.set(13.5, 2.3, -3.6);
  group.add(airshipLight);

  // [PointLight #6] 东侧学院礼宾红毯与星门暖金灯
  const eastArchLight = new THREE.PointLight(0xffc978, 3.0, 14, 1.6);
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
    map: worldTex.glowDisc(),
    color: 0xffb347,
    size: 2.8,
    transparent: true,
    opacity: 0.55,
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
      map: worldTex.glowDisc(),
      color: 0xffb74d,
      transparent: true,
      opacity: 0.85,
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

  // 4.1 权威 4 个场景出口（严格使用 H.buildPortalsFromMeta）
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
  portalMarkers.forEach((m) => dynamicMarkers.push(m));
  spawns.default = [0.4, 1.35];

  // 互动动画状态变量
  let wishCount = 0;
  let demoLanternFlash = 0;
  let sweetBounce = 0;
  let sweetSignBoost = 0;
  let tarotSpinTimer = 0;
  let tarotSelectedIdx = 1;
  let fountainResonance = 0;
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

  // 为 5 个微交互布置专属主题色地面光符
  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.82, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    dynamicMarkers.push(mk);
  }

  addInteractMarker(-4.2, -0.6, 0xfbbf24);
  addInteractMarker(12.8, -0.8, 0x38bdf8);
  addInteractMarker(-9.5, -1.1, 0xa78bfa);
  addInteractMarker(-15.8, -1.1, 0xfb7185);
  addInteractMarker(0.4, -1.2, 0x60a5fa);

  const interactables = [
    // 【创意亮点①】星辰祭祈愿天灯放飞
    {
      id: 'release_wish_lantern',
      label: '点燃并放飞祈愿天灯',
      prompt: '按 [E] 提笔许愿 · 放飞星辰祭祈愿天灯',
      x: -4.2,
      z: -0.6,
      radius: 2.15,
      onInteract() {
        launchWishLantern(-4.2, -1.4);
        demoLanternFlash = 1.0;
        playSfx('fire');
        scheduleIn(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 6.2, x: -4.2, y: 3.5, z: -1.3 });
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
      x: 12.8,
      z: -0.8,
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
        triggerAtmospherePulse({ color: 0x38bdf8, intensity: 7.2, x: 13.5, y: 4.5, z: -3.4 });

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
      x: -9.5,
      z: -1.1,
      radius: 2.15,
      onInteract() {
        tarotSpinTimer = 3.4;
        tarotSelectedIdx = tarotIdx % 3;
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0xa78bfa, intensity: 5.8, x: -9.5, y: 2.6, z: -2.2 });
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
      x: -15.8,
      z: -1.1,
      radius: 2.15,
      onInteract() {
        sweetBounce = 1.0;
        sweetSignBoost = 1.0;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0xfb7185, intensity: 5.0, x: -15.8, y: 2.5, z: -2.4 });
        // 迸发 18 颗甜蜜粉金星芒粒子
        for (let i = 0; i < sweetSparks.length; i++) {
          const sk = sweetSparks[i];
          const a = (i / sweetSparks.length) * Math.PI * 2 + Math.random() * 0.4;
          sk.sp.position.set(-15.8 + (Math.random() - 0.5) * 1.4, 1.45, -2.55);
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
        lanternWaveTime = sceneElapsed;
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

  /* ==========================================================================
   * 实时逐帧驱动 update(dt, elapsed, env)
   * ========================================================================== */
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const waveAccent = new THREE.Color(0x93c5fd);

  function update(dt, elapsed, env) {
    sceneElapsed = elapsed;
    const rain = env.rainIntensity || 0;
    const wind = env.windStrength || 0.22;
    const night = env.nightFactor || 0;
    const dusk = env.duskFactor || 0;
    const flash = env.lightningFlash || 0;
    const festGlow = 0.42 + dusk * 0.52 + night * 0.85;

    // 0. 推进纯帧内延时事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      if (elapsed >= scheduledEvents[i].at) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        fn();
      }
    }

    // 1. PBR 雨天石板与建筑湿度镜面反光响应
    for (let i = 0; i < wetSurfaces.length; i++) {
      const ws = wetSurfaces[i];
      ws.mat.roughness = ws.dryRough + (ws.wetRough - ws.dryRough) * rain;
      ws.mat.metalness = ws.dryMetal + (ws.wetMetal - ws.dryMetal) * rain;
    }
    zodiacMat.emissiveIntensity = 0.1 + festGlow * 0.28 + fountainResonance * 0.55;
    warmWinMat.emissiveIntensity = 0.5 + festGlow * 1.15 + flash * 0.8;
    coolWinMat.emissiveIntensity = 0.45 + festGlow * 1.05 + flash * 0.9;

    // 2. 更新地面交互/传送光符、铁艺路灯与风曳树木
    for (let i = 0; i < dynamicMarkers.length; i++) dynamicMarkers[i].update(elapsed);
    for (let i = 0; i < lamps.length; i++) lamps[i].update(elapsed, env);
    for (let i = 0; i < trees.length; i++) trees[i].update(elapsed, env);

    // 3. 更新头顶 156 盏纵横交错花灯串（风力摇曳 + 波浪呼吸 + 日晷谐振流光浪潮！）
    const waveAge = elapsed - lanternWaveTime;
    const waveActive = waveAge >= 0 && waveAge < 4.5;
    const waveRadius = waveAge * 12.5;
    const swayAmp = 0.06 + wind * 0.22;

    for (let i = 0; i < lanternCount; i++) {
      const l = stringLanterns[i];
      const swing = Math.sin(elapsed * (1.8 + wind * 2.4) + l.phase) * swayAmp;
      const swayX = Math.sin(swing) * l.drop;
      const lx = l.ax + swayX;
      const ly = l.ay - l.drop;
      const lz = l.az + Math.cos(elapsed * 1.5 + l.phase) * swayAmp * 0.14;

      dummy.position.set(lx, ly, lz);
      dummy.rotation.set(0, 0, swing * 1.3);
      dummy.scale.setScalar(l.scale);
      dummy.updateMatrix();
      lanternBodyInst.setMatrixAt(i, dummy.matrix);

      // 呼吸明灭 + 日晷谐振金蓝流光浪潮
      let bright = (0.58 + festGlow * 0.55) * (0.86 + 0.14 * Math.sin(elapsed * 2.4 + l.phase));
      tmpColor.copy(l.baseCol);
      if (waveActive) {
        const distFromCenter = Math.abs(l.ax - 0.4);
        const crest = Math.exp(-Math.pow((distFromCenter - waveRadius) * 0.34, 2));
        if (crest > 0.02) {
          tmpColor.lerp(waveAccent, crest * 0.55);
          bright += crest * 0.85;
        }
      }
      tmpColor.multiplyScalar(bright);
      lanternBodyInst.setColorAt(i, tmpColor);

      // 上下黄铜灯盖
      dummy.position.set(lx, ly + 0.25 * l.scale, lz);
      dummy.scale.setScalar(l.scale);
      dummy.updateMatrix();
      lanternCapInst.setMatrixAt(i * 2, dummy.matrix);

      dummy.position.set(lx, ly - 0.25 * l.scale, lz);
      dummy.updateMatrix();
      lanternCapInst.setMatrixAt(i * 2 + 1, dummy.matrix);
    }
    lanternBodyInst.instanceMatrix.needsUpdate = true;
    if (lanternBodyInst.instanceColor) lanternBodyInst.instanceColor.needsUpdate = true;
    lanternCapInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < canopyGlowMats.length; i++) {
      canopyGlowMats[i].opacity = (0.1 + festGlow * 0.18 + fountainResonance * 0.12) * (0.9 + 0.1 * Math.sin(elapsed * 1.9 + i));
    }

    // 4. 更新西侧小吃摊（烤栗热气、苹果糖弹跳、粉金甜蜜粒子与暖灯）
    if (sweetBounce > 0.001) sweetBounce = Math.max(0, sweetBounce - dt * 1.4);
    if (sweetSignBoost > 0.001) sweetSignBoost = Math.max(0, sweetSignBoost - dt * 0.9);
    sweetSignMat.emissiveIntensity = 0.6 + festGlow * 0.55 + sweetSignBoost * 0.95;
    sweetLight.intensity = (1.6 + festGlow * 2.1 + sweetSignBoost * 1.6) * (0.94 + 0.06 * Math.sin(elapsed * 7.8));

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
      st.mat.opacity = Math.sin(cyc * Math.PI) * (0.26 + sweetBounce * 0.18);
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

    // 5. 更新紫蓝星空占星帐篷（水晶球星辉 + 三张悬浮塔罗牌旋舞升腾）
    if (tarotSpinTimer > 0) tarotSpinTimer = Math.max(0, tarotSpinTimer - dt);
    const spinRatio = Math.min(1, tarotSpinTimer / 1.4);
    crystalBallMat.emissiveIntensity = 0.65 + festGlow * 0.6 + spinRatio * 1.5;
    crystalHaloMat.opacity = 0.38 + festGlow * 0.32 + spinRatio * 0.45;
    const hScale = 1.55 + Math.sin(elapsed * 2.8) * 0.12 + spinRatio * 0.9;
    crystalHalo.scale.set(hScale, hScale, 1);
    astroLight.intensity = 1.4 + festGlow * 1.85 + spinRatio * 2.2;
    miniAstrolabe.rotation.y = elapsed * 0.85;

    // 占星光环扩散
    if (tarotSpinTimer > 0.05) {
      const prog = 1 - (tarotSpinTimer / 3.4);
      const rs = 0.8 + prog * 2.8;
      tarotRing.scale.set(rs, rs, 1);
      tarotRingMat.opacity = Math.sin(prog * Math.PI) * 0.82;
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
      const cy = 1.24 + Math.sin(elapsed * 2.6 + i * 1.7) * 0.06 + spinRatio * (isChosen ? 0.82 : 0.42);
      tc.mesh.position.set(cx, cy, cz);
      tc.mesh.rotation.y = spinRatio > 0.02 ? elapsed * 5.2 + i : Math.sin(elapsed * 1.3 + i) * 0.28;
      tc.mesh.rotation.z = Math.sin(elapsed * 2.0 + i) * 0.08;
      tc.mat.emissiveIntensity = 0.35 + festGlow * 0.35 + (isChosen ? spinRatio * 1.6 : spinRatio * 0.7);
    }

    // 6. 更新祈愿天灯桌示范灯 & 玩家亲手放飞的 12 盏祈愿天灯池
    if (demoLanternFlash > 0) demoLanternFlash = Math.max(0, demoLanternFlash - dt * 1.1);
    demoLantern.position.y = 1.36 + Math.sin(elapsed * 2.3) * 0.06 + demoLanternFlash * 0.14;
    demoLantern.rotation.y = elapsed * 0.55;
    demoPaperMat.emissiveIntensity = 1.1 + festGlow * 0.75 + demoLanternFlash * 1.5;
    demoGlowMat.opacity = 0.45 + festGlow * 0.28 + demoLanternFlash * 0.35;
    deskLight.intensity = 1.5 + festGlow * 1.8 + demoLanternFlash * 1.9;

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
      wl.haloMat.opacity = fade * (0.68 + 0.18 * Math.sin(t * 6.0 + wl.phase));
      for (let k = 0; k < wl.trail.length; k++) {
        const tr = wl.trail[k];
        const cy = ((t * 1.5 + tr.off) % 1.0);
        tr.sp.position.set(
          Math.sin(t * 4.5 + tr.off * 3) * 0.12,
          -0.28 - cy * 0.85,
          Math.cos(t * 4.0 + tr.off * 2) * 0.12
        );
        tr.mat.opacity = (1 - cy) * fade * 0.78;
      }
    }

    // 7. 更新中央魔导日晷喷泉（三层天球仪旋转 + GLSL 星河波纹 + 16 股喷泉水柱）
    if (fountainResonance > 0) fountainResonance = Math.max(0, fountainResonance - dt * 0.34);
    const spinMul = 1.0 + fountainResonance * 6.5;
    armRingOuter.rotation.y += dt * 0.36 * spinMul;
    armRingMid.rotation.z -= dt * 0.54 * spinMul;
    armRingInner.rotation.x += dt * 0.76 * spinMul;
    sundialCore.rotation.y = elapsed * (1.2 + fountainResonance * 4.5);
    sundialCore.position.y = Math.sin(elapsed * 2.4) * 0.09;
    sundialCoreMat.emissiveIntensity = 1.0 + festGlow * 0.7 + fountainResonance * 2.2;
    sundialHaloMat.opacity = 0.48 + festGlow * 0.32 + fountainResonance * 0.42;
    const shs = 3.2 + fountainResonance * 2.2 + Math.sin(elapsed * 3.1) * 0.25;
    sundialHalo.scale.set(shs, shs, 1);
    fountainLight.intensity = 2.0 + festGlow * 2.2 + fountainResonance * 3.4;

    fountainWaterMat.uniforms.uTime.value = elapsed;
    fountainWaterMat.uniforms.uRain.value = rain;
    fountainWaterMat.uniforms.uResonance.value = fountainResonance;

    // 16 股喷泉水柱抛物线
    const jArr = jetGeo.attributes.position.array;
    const jetBoost = 1.0 + fountainResonance * 0.75;
    for (let j = 0; j < 16; j++) {
      const ang = (j / 16) * Math.PI * 2 + elapsed * 0.12;
      for (let p = 0; p < 4; p++) {
        const idx = (j * 4 + p) * 3;
        const t = ((elapsed * (0.95 + fountainResonance * 0.45) + p * 0.25 + (j % 3) * 0.11) % 1.0);
        const rad = 0.72 + t * 2.15;
        const y = 1.05 + Math.sin(t * Math.PI) * 1.48 * jetBoost;
        jArr[idx] = Math.cos(ang) * rad;
        jArr[idx + 1] = y;
        jArr[idx + 2] = Math.sin(ang) * rad;
      }
    }
    jetGeo.attributes.position.needsUpdate = true;

    // 8. 更新东侧浮空魔导飞舟（悬停呼吸 + 试启动跃升/螺旋桨飙速/彩蛋摇摆/能量光锥）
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

    const idleBob = Math.sin(elapsed * 1.55) * 0.16;
    airshipGroup.position.y = 2.95 + idleBob + smoothLaunch * 2.25;
    airshipGroup.position.x = 13.5 + Math.sin(elapsed * 0.9) * (0.08 + smoothLaunch * 0.45);
    const wobbleRoll = airshipWobble > 0 ? Math.sin(elapsed * 11.5) * 0.14 * airshipWobble : 0;
    airshipGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.025 - smoothLaunch * 0.075 + wobbleRoll * 0.5;
    airshipGroup.rotation.x = Math.cos(elapsed * 1.3) * 0.02 + smoothLaunch * 0.045 + wobbleRoll;

    // 3 组黄铜螺旋桨转速响应
    const propOmega = 2.8 + smoothLaunch * 32.0 + airshipWobble * 12.0;
    for (let i = 0; i < propellers.length; i++) {
      propellers[i].rotation.x += dt * propOmega * (i === 1 ? -1 : 1);
    }

    // 魔导星翼帆舒展与船腹晶核/双光环/能量光锥
    for (let i = 0; i < wingSails.length; i++) {
      const ws = wingSails[i];
      ws.grp.rotation.x = ws.side * (Math.sin(elapsed * 2.4) * 0.04 + smoothLaunch * 0.28);
    }
    wingSailMat.emissiveIntensity = 0.5 + festGlow * 0.35 + smoothLaunch * 1.4;
    airshipCore.rotation.y += dt * (1.2 + smoothLaunch * 6.2);
    coreRingA.rotation.z += dt * (1.5 + smoothLaunch * 7.5);
    coreRingB.rotation.z -= dt * (1.1 + smoothLaunch * 6.0);
    airshipCoreMat.emissiveIntensity = 1.4 + festGlow * 0.65 + smoothLaunch * 2.4;
    coreHaloMat.opacity = 0.55 + festGlow * 0.25 + smoothLaunch * 0.35;
    const chs = 3.5 + smoothLaunch * 2.8 + Math.sin(elapsed * 5.0) * 0.25;
    coreHalo.scale.set(chs, chs, 1);
    levitationCone.setState(
      smoothLaunch > 0.4 ? 0x7dd3fc : 0x38bdf8,
      0.22 + festGlow * 0.12 + smoothLaunch * 0.36,
      elapsed * (1 + smoothLaunch * 2.5)
    );
    airshipLight.position.y = airshipGroup.position.y - 0.85;
    airshipLight.intensity = 2.4 + festGlow * 2.1 + smoothLaunch * 4.2;

    // 控制台拉杆与航标灯反馈
    leverPivot.rotation.x += ((-0.35 + smoothLaunch * 0.82) - leverPivot.rotation.x) * Math.min(1, dt * 8);
    const beaconBlink = 0.5 + 0.5 * Math.sin(elapsed * (3.2 + smoothLaunch * 10));
    conGaugeMat.color.setHex(smoothLaunch > 0.2 ? 0x7dd3fc : 0x38bdf8);
    for (let i = 0; i < beaconMats.length; i++) {
      beaconMats[i].color.setHex(i % 2 === 0 ? (beaconBlink > 0.4 ? 0x38bdf8 : 0x1e3a8a) : (beaconBlink <= 0.4 ? 0xf43f5e : 0x7f1d1d));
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
      dummy.rotation.set(Math.sin(elapsed * (2.6 + wind * 3.8) + pd.phase) * (0.14 + wind * 0.26), 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pennantInst.setMatrixAt(i, dummy.matrix);
    }
    pennantInst.instanceMatrix.needsUpdate = true;
    eastArchLight.intensity = 1.6 + festGlow * 1.9;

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
    bgGlowMat.opacity = 0.25 + festGlow * 0.42;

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
      uYMin: { value: 3.4 },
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
    // 右上方星灯大圣堂玫瑰花窗与群塔圣光（精确锚定 hero 与 far 双机位黄金上三分之一）
    { cx: 19.5, cy: 14.6, cz: -34.6, sx: 8.5, sy: 3.2, sz: 1.6, count: 34, iceBias: 0.52 },
    { cx: 21.8, cy: 19.6, cz: -35.2, sx: 4.2, sy: 1.8, sz: 1.2, count: 14, iceBias: 0.72 },
    // 中右高架桥拱与大圣堂基座灯火
    { cx: 11.5, cy: 10.2, cz: -34.2, sx: 9.2, sy: 2.2, sz: 1.8, count: 24, iceBias: 0.28 },
    // 中央王都阶梯拱廊与暖窗屋海
    { cx: -3.5, cy: 7.8, cz: -34.8, sx: 11.5, sy: 2.3, sz: 1.8, count: 30, iceBias: 0.18 },
    // 左侧山麓穹顶钟楼与远岸街屋灯火
    { cx: -22.5, cy: 7.6, cz: -33.2, sx: 10.5, sy: 2.6, sz: 2.0, count: 28, iceBias: 0.22 },
    // 左上银河星轨璀璨闪烁主星
    { cx: -16.0, cy: 18.2, cz: -35.6, sx: 15.0, sy: 4.0, sz: 1.5, count: 32, iceBias: 0.80 },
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
   *    遵循 1080p 抬高放宽铁律 + R10 hero/far 双机位黄金三分实测校准：
   *    - z = -40.5, curveRadius = 62（同心弧心 Z_center = +21.5）
   *    - width = 114, height = 35, y = 6.2（范围 y: -11.3 ~ +23.7）
   *    - v=0.32 对齐地面 y=0；大圣堂蓝金玫瑰花窗（y≈13.5~16.2）在 hero 与 far 双机位均璀璨入画，
   *      尖塔群与银河浮灯稳居屋脊上方与豁口间壮阔展露
   * ========================================================================== */
  const ARC_CENTER_Z = 21.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 6.2, -40.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/star_festival_plaza_far.webp',
    fallbackType: 'star_festival_plaza',
    width: 114,
    height: 35,
    curveRadius: ARC_CENTER_Z - (-40.5),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.82,
    parallax: 0.11,
    segsX: 44,
    segsY: 8,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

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

      // 夜晚与黄昏高星辉通透，白天略微柔和避免违和
      const dayEmit = 0.66 + sun * 0.08;
      const duskEmit = 0.82;
      const nightEmit = 0.84;
      let emit = THREE.MathUtils.lerp(dayEmit, duskEmit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightEmit, night);
      emit *= (1.0 - fog * 0.16);
      backdrop.material.emissiveIntensity = emit + lightning * 0.45;
    }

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

  // 前景低垂星灯笼材质（纯自发光 + 柔光晕，严格零 PointLight）
  const fgLanternWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffbe52),
    emissiveIntensity: 1.55,
    roughness: 0.24,
    metalness: 0.04,
  }));
  const fgLanternIceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf7ff,
    emissive: new THREE.Color(0x6fd0ff),
    emissiveIntensity: 1.45,
    roughness: 0.20,
    metalness: 0.08,
  }));

  // 动态收集器
  const maskedLowPolyNodes = [];
  const foliageAnimators = [];
  const boughSwayers = [];
  const pennantSwingers = [];
  const hangingLanterns = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

  /* ==========================================================================
   * 【零】清剿原场景前景 6 座铁艺花箱中的低模塑料绿块与 Dodecahedron 花球
   *      （严格可逆隐藏，保留铸铁花箱底座与黄铜滚边，原位升级多层手绘花丛与垂藤）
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
        obj.position.z >= 3.95 &&
        obj.position.z <= 4.35 &&
        Array.isArray(obj.children) &&
        obj.children.length === 8
      ) {
        let matchedLowPoly = 0;
        for (let k = 0; k < obj.children.length; k++) {
          const ch = obj.children[k];
          if (!ch || !ch.isMesh || !ch.geometry) continue;
          const gType = ch.geometry.type;
          const isGreenSlab = gType === 'BoxGeometry' && ch.position && ch.position.y > 0.50;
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

  // 在被清理塑料绿块的 6 座花箱原位植入高精手绘多层花丛（frostBloom / wisteria / rose 交替）
  const boxFallbackSites = replacedBoxSites.length > 0
    ? replacedBoxSites
    : [
        { x: -17.5, z: 4.05 }, { x: -11.2, z: 4.25 }, { x: -2.5, z: 4.05 },
        { x: 4.8, z: 4.25 }, { x: 11.4, z: 4.05 }, { x: 18.2, z: 4.25 },
      ];
  const boxStyles = ['frostBloom', 'wisteria', 'rose', 'frostBloom', 'rose', 'wisteria'];
  const boxVineStyles = ['wisteria', 'ivy', 'wisteria', 'ivy', 'wisteria', 'ivy'];
  const starFloretGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));
  const floretWarmMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const floretIceMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xbae6fd }));

  for (let i = 0; i < boxFallbackSites.length; i++) {
    const site = boxFallbackSites[i];
    const fbGroup = new THREE.Group();
    fbGroup.position.set(site.x, 0, site.z);

    // 细腻多层主花丛
    const flowers = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: boxStyles[i % boxStyles.length],
      width: 1.56,
      height: 0.72,
      depth: 0.62,
      layers: 8,
      swayAmp: 0.042,
      seed: 710 + i * 19,
      withShadow: false,
    });
    flowers.position.set(0, 0.44, 0);
    fbGroup.add(flowers);
    foliageAnimators.push(flowers);

    // 垂落箱前的紫藤 / 常春藤花穗
    const drape = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: boxVineStyles[i % boxVineStyles.length],
      width: 1.32,
      height: 0.56,
      depth: 0.18,
      layers: 5,
      swayAmp: 0.052,
      seed: 750 + i * 23,
      withShadow: false,
    });
    drape.position.set(0, 0.50, 0.30);
    fbGroup.add(drape);
    foliageAnimators.push(drape);

    // 点缀 3 枚极精致的微发光星露花蕊（取代粗大低模球，营造星辰祭魔法质感）
    for (let k = 0; k < 3; k++) {
      const fl = new THREE.Mesh(starFloretGeo, (k + i) % 2 === 0 ? floretIceMat : floretWarmMat);
      fl.position.set(-0.42 + k * 0.42, 0.86 + (k % 2) * 0.10, (k % 2 - 0.5) * 0.16);
      fbGroup.add(fl);
    }

    // 铁艺花箱底部贴地接触阴影
    fbGroup.add(H.createContactShadowDecal(tracker, { width: 1.88, depth: 0.96, opacity: 0.40, shape: 'rect' }));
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

  function buildHangingStarLantern(useIce, phase) {
    const lg = new THREE.Group();
    const cord = new THREE.Mesh(fgLanternCordGeo, ironMat);
    cord.position.y = -0.29;
    const topCap = new THREE.Mesh(fgLanternCapGeo, goldMat);
    topCap.position.y = -0.58;
    const body = new THREE.Mesh(fgLanternBodyGeo, useIce ? fgLanternIceMat : fgLanternWarmMat);
    body.position.y = -0.82;
    const botCap = new THREE.Mesh(fgLanternCapGeo, goldMat);
    botCap.scale.setScalar(0.82);
    botCap.position.y = -1.07;
    const tassel = new THREE.Mesh(fgLanternTasselGeo, goldMat);
    tassel.position.y = -1.21;

    // 柔光光晕（吃移轴虚化 bokeh，绝不使用 PointLight）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: useIce ? 0x7dd3fc : 0xffcb66,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.82;
    halo.scale.set(1.55, 1.55, 1);

    lg.add(cord, topCap, body, botCap, tassel, halo);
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

    // 4. 拱顶内侧低垂暖金 / 冰青星灯笼（纯自发光，零 PointLight）
    const lanA = buildHangingStarLantern(false, seedBase * 0.21);
    lanA.position.set(innerSign * (width * 0.24), height * 0.80, depth * 0.30);
    wing.add(lanA);

    const lanB = buildHangingStarLantern(true, seedBase * 0.21 + 1.9);
    lanB.scale.setScalar(0.82);
    lanB.position.set(-innerSign * (width * 0.20), height * 0.75, depth * 0.22);
    wing.add(lanB);

    group.add(wing);
    return wing;
  }

  // 主画面左右对称前景星辰祭花拱翼（以 spawns.default.x = 0.4 为对称轴，严格留空 4 机位中央通廊！）
  addForegroundFlowerArchWing(-6.55, fgBaseZ + 2.40, 0.50, {
    width: 2.45, height: 6.35, frameWidth: 0.40, depth: 0.48, seedBase: 101, isLeft: true, withBunting: true,
  });
  addForegroundFlowerArchWing(7.35, fgBaseZ + 2.40, -0.50, {
    width: 2.45, height: 6.35, frameWidth: 0.40, depth: 0.48, seedBase: 201, isLeft: false, withBunting: true,
  });

  // 东西远端收边花拱翼（漫游至西蜜糖屋或东飞舟台时延续画框景深）
  addForegroundFlowerArchWing(-23.6, fgBaseZ + 2.00, 0.48, {
    width: 2.25, height: 6.05, frameWidth: 0.36, depth: 0.44, seedBase: 301, isLeft: true, withBunting: true,
  });
  addForegroundFlowerArchWing(23.8, fgBaseZ + 2.00, -0.48, {
    width: 2.25, height: 6.05, frameWidth: 0.36, depth: 0.44, seedBase: 401, isLeft: false, withBunting: true,
  });

  // 左右上极角自然探入的紫藤花枝与垂吊小星灯（自然吃足移轴顶角散景虚化）
  function addCornerStarVineBough({ rootX, rootY, rootZ, dirSign, seedBase }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const reach = 3.45;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.35, 0.25),
      new THREE.Vector3(dirSign * reach * 0.38, 0.08, 0.04),
      new THREE.Vector3(dirSign * reach * 0.74, -0.24, -0.18),
      new THREE.Vector3(dirSign * reach, -0.46, -0.32),
    ]);
    const branch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, 12, 0.075, 7, false)),
      darkBarkMat
    );
    pivot.add(branch);

    const canopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: dirSign > 0 ? 'wisteria' : 'frostBloom',
      width: 2.55,
      height: 1.65,
      depth: 1.42,
      layers: 8,
      swayAmp: 0.058,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopy.position.set(dirSign * reach * 0.78, -0.24, -0.18);
    pivot.add(canopy);
    foliageAnimators.push(canopy);

    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: dirSign > 0 ? 'wisteria' : 'rose',
      width: 1.55,
      height: 2.28,
      depth: 0.46,
      layers: 6,
      swayAmp: 0.072,
      seed: seedBase + 2,
      withShadow: false,
    });
    vine.position.set(dirSign * reach * 0.86, -0.20, -0.28);
    pivot.add(vine);
    foliageAnimators.push(vine);

    const tipLantern = buildHangingStarLantern(dirSign < 0, seedBase * 0.33);
    tipLantern.scale.setScalar(0.76);
    tipLantern.position.set(dirSign * reach * 0.92, -0.38, -0.30);
    pivot.add(tipLantern);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  addCornerStarVineBough({ rootX: -8.65, rootY: 6.65, rootZ: fgBaseZ + 3.25, dirSign: 1, seedBase: 511 });
  addCornerStarVineBough({ rootX: 9.45, rootY: 6.65, rootZ: fgBaseZ + 3.25, dirSign: -1, seedBase: 611 });

  /* ==========================================================================
   * 【二】R3 中景广场拱廊与圣堂立面解积木化
   *      1. 东西双侧节庆石拱门坊内嵌白石淡金哥特尖拱券
   *      2. 北缘中央星辰祭三连礼仪拱廊券框（优雅框景日晷喷泉与远方大圣堂）
   *      3. 中景排屋临广场立面 6 座凹窗哥特尖拱套
   *      4. 10 面皇家蓝与星金八芒星长幅纹章挂旗（H.createDrapedFabricBanner）
   * ========================================================================== */
  const facadeArches = [
    // (a) 西侧与东侧节庆石拱门坊内嵌哥特尖拱（外拱顶精准承托顶横幅下沿 y = 4.375，零穿模）
    {
      x: -22.82, y: 0.02, z: 0.1, ry: Math.PI * 0.5,
      opts: { width: 4.68, height: 4.42, frameWidth: 0.34, depth: 0.54, springRatio: 0.66, tracery: false, pillarBases: true, withShadow: false, color: 0xecf3fc, accentColor: 0xeac76e },
    },
    {
      x: 22.82, y: 0.02, z: 0.1, ry: -Math.PI * 0.5,
      opts: { width: 4.68, height: 4.42, frameWidth: 0.34, depth: 0.54, springRatio: 0.66, tracery: false, pillarBases: true, withShadow: false, color: 0xecf3fc, accentColor: 0xeac76e },
    },
    // (b) 广场北缘中央星辰祭圣堂礼仪三连拱廊（坐落于北缘石墙前方 z = -9.02，烘托中央日晷喷泉并框景大圣堂）
    {
      x: 0.4, y: 0.02, z: -9.02, ry: 0,
      opts: { width: 3.75, height: 5.75, frameWidth: 0.32, depth: 0.48, springRatio: 0.60, tracery: false, pillarBases: true, withShadow: true, color: 0xedf4fd, accentColor: 0xeac76e },
    },
    {
      x: -3.28, y: 0.02, z: -9.02, ry: 0,
      opts: { width: 2.55, height: 4.55, frameWidth: 0.28, depth: 0.42, springRatio: 0.62, tracery: false, pillarBases: true, withShadow: true, color: 0xe6eef9, accentColor: 0xeac76e },
    },
    {
      x: 4.08, y: 0.02, z: -9.02, ry: 0,
      opts: { width: 2.55, height: 4.55, frameWidth: 0.28, depth: 0.42, springRatio: 0.62, tracery: false, pillarBases: true, withShadow: true, color: 0xe6eef9, accentColor: 0xeac76e },
    },
    // (c) 中景王都排屋核心立面凹窗哥特尖拱套（紧贴各座排屋前壁 hs.z + 1.84，彻底解积木化）
    {
      x: -17.5, y: 1.55, z: -10.56, ry: 0,
      opts: { width: 1.58, height: 4.15, frameWidth: 0.18, depth: 0.24, springRatio: 0.66, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      x: -11.2, y: 1.65, z: -10.96, ry: 0,
      opts: { width: 1.56, height: 4.65, frameWidth: 0.19, depth: 0.26, springRatio: 0.68, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      x: -4.8, y: 1.55, z: -11.36, ry: 0,
      opts: { width: 1.64, height: 4.25, frameWidth: 0.18, depth: 0.24, springRatio: 0.66, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      x: 5.8, y: 1.60, z: -11.16, ry: 0,
      opts: { width: 1.60, height: 4.45, frameWidth: 0.18, depth: 0.24, springRatio: 0.68, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      x: 12.2, y: 1.55, z: -11.56, ry: 0,
      opts: { width: 1.62, height: 4.15, frameWidth: 0.18, depth: 0.24, springRatio: 0.66, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      x: 18.8, y: 1.65, z: -10.36, ry: 0,
      opts: { width: 1.64, height: 4.75, frameWidth: 0.19, depth: 0.26, springRatio: 0.68, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // 三连礼仪拱廊顶额星辉金冠饰件
  const crownSpireGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  const crownGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: new THREE.Color(0xffd268),
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.45,
  }));
  [
    { x: 0.4, y: 6.18, s: 1.15 },
    { x: -3.28, y: 4.92, s: 0.85 },
    { x: 4.08, y: 4.92, s: 0.85 },
  ].forEach((cr) => {
    const gem = new THREE.Mesh(crownSpireGeo, crownGlowMat);
    gem.position.set(cr.x, cr.y, -9.02);
    gem.scale.set(cr.s, cr.s * 1.45, cr.s);
    group.add(gem);
  });

  // 高悬皇家蓝与星金星辰祭长幅纹章挂旗（10 面，冰晶八芒星 + 皇家盾徽交替，微风摇曳）
  const bannerConfigs = [
    // 北缘三连礼仪拱廊四柱（中景焦点核心视觉锚）
    { x: -4.88, y: 4.82, z: -8.68, ry: 0, w: 0.82, h: 2.55, p: '#1658eb', a: '#f0cf7b', emblem: 'crystal', fringe: true },
    { x: -1.78, y: 5.55, z: -8.68, ry: 0, w: 0.90, h: 2.85, p: '#1e3a8a', a: '#f5d47e', emblem: 'crystal', fringe: true },
    { x: 2.58,  y: 5.55, z: -8.68, ry: 0, w: 0.90, h: 2.85, p: '#1e3a8a', a: '#f5d47e', emblem: 'crystal', fringe: true },
    { x: 5.68,  y: 4.82, z: -8.68, ry: 0, w: 0.82, h: 2.55, p: '#1658eb', a: '#f0cf7b', emblem: 'crystal', fringe: true },
    // 西侧与东侧节庆石拱门坊内面双旗
    { x: -22.25, y: 5.45, z: -2.55, ry: Math.PI * 0.5, w: 0.78, h: 2.45, p: '#1658eb', a: '#f0cf7b', emblem: 'crest', fringe: true },
    { x: -22.25, y: 5.45, z: 2.75,  ry: Math.PI * 0.5, w: 0.78, h: 2.45, p: '#1658eb', a: '#f0cf7b', emblem: 'crystal', fringe: true },
    { x: 22.25,  y: 5.45, z: -2.55, ry: -Math.PI * 0.5, w: 0.78, h: 2.45, p: '#1658eb', a: '#f0cf7b', emblem: 'crystal', fringe: true },
    { x: 22.25,  y: 5.45, z: 2.75,  ry: -Math.PI * 0.5, w: 0.78, h: 2.45, p: '#1658eb', a: '#f0cf7b', emblem: 'crest', fringe: true },
    // 东侧飞舟登舟高台后方仪柱双旗
    { x: 9.05,  y: 5.15, z: -7.12, ry: 0, w: 0.84, h: 2.65, p: '#1d4ed8', a: '#f0cf7b', emblem: 'crystal', fringe: true },
    { x: 17.95, y: 5.15, z: -7.12, ry: 0, w: 0.84, h: 2.65, p: '#1d4ed8', a: '#f0cf7b', emblem: 'crystal', fringe: true },
  ];

  // 为飞舟高台后方双旗补立细长雪瓷淡金仪杆（杜绝悬空挂旗）
  const bannerPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.05, 0.068, 5.45, 8));
  const bannerPoleFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  [9.05, 17.95].forEach((px) => {
    const pole = new THREE.Mesh(bannerPoleGeo, ironMat);
    pole.position.set(px, 2.725, -7.24);
    const fin = new THREE.Mesh(bannerPoleFinialGeo, goldMat);
    fin.position.set(px, 5.54, -7.24);
    group.add(pole, fin);
    const sh = H.createContactShadowDecal(tracker, { width: 0.78, depth: 0.78, opacity: 0.36 });
    sh.position.set(px, 0.011, -7.24);
    group.add(sh);
  });

  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bc.w,
      height: bc.h,
      primaryColor: bc.p,
      accentColor: bc.a,
      emblem: bc.emblem,
      swallowtail: true,
      fringe: bc.fringe,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 0.92 });
  }

  /* ==========================================================================
   * 【三】R4 广场湿石星光倒影浅水镜（5 处）+ 全员接触阴影贴花（去悬浮）
   * ========================================================================== */

  // 5 处澄澈蓝金星光浅水镜（y = 0.025 高于星盘 0.018 与地面 0.0，零 Z-fighting）
  const puddleConfigs = [
    { x: 0.45,   z: 2.16,  rx: 1.82, rz: 0.76, col: 0x8dc2fa, starCol: 0xffe094, baseOp: 0.76, seed: 31 },
    { x: -5.25,  z: 0.48,  rx: 1.66, rz: 0.90, col: 0x9bc4f6, starCol: 0xffd27a, baseOp: 0.72, seed: 47 },
    { x: 5.15,   z: 0.88,  rx: 1.72, rz: 0.92, col: 0x94c6f8, starCol: 0xffe29a, baseOp: 0.74, seed: 61 },
    { x: -12.25, z: -0.52, rx: 1.74, rz: 0.94, col: 0xa4b8f4, starCol: 0xc4b5fd, baseOp: 0.70, seed: 73 },
    { x: 9.85,   z: 1.24,  rx: 1.64, rz: 0.88, col: 0x86c8fa, starCol: 0x7dd3fc, baseOp: 0.74, seed: 89 },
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
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);

    // 水镜星灯柔光倒影微晕（暖金 / 冰蓝星光映水面，随灯海微微呼吸）
    const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: pc.starCol,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glint = new THREE.Mesh(sheenGeo, glintMat);
    glint.scale.set(pc.rx * 0.76, 1, pc.rz * 0.72);
    glint.position.set(pc.x, 0.028, pc.z);
    group.add(glint);

    puddleEntries.push({
      puddle,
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
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0b1324,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const floorY = 0.011;
  // 东西节庆石拱门坊 4 座大石柱
  [[-22.8, -2.7], [-22.8, 2.9], [22.8, -2.7], [22.8, 2.9]].forEach(([ax, az]) => {
    addShadow(ax, floorY, az, 1.75, 1.85, 0.44, 'rect');
  });
  // 10 盏既有铁艺灯柱
  [
    [-20.6, -3.3], [-12.6, -3.3], [-6.6, -3.3], [6.4, -3.3], [19.4, -3.3],
    [-19.2, 3.45], [-8.8, 3.45], [2.8, 3.45], [13.5, 3.45], [20.2, 3.45],
  ].forEach(([lx, lz]) => addShadow(lx, floorY, lz, 1.12, 1.12, 0.38, 'oval'));
  // 4 棵广场边缘观赏树
  [[-20.4, -6.8], [-5.6, -7.8], [6.4, -7.6], [20.6, -6.8]].forEach(([tx, tz]) => {
    addShadow(tx, floorY, tz, 2.85, 2.55, 0.38, 'oval');
  });
  // 西侧《星夜蜜糖屋》摊体与木桶
  addShadow(-15.8, floorY, -3.35, 5.45, 2.85, 0.44, 'rect');
  addShadow(-18.45, floorY, -2.65, 1.05, 1.05, 0.36, 'oval');
  // 紫蓝星空占星帐篷与占星圆桌
  addShadow(-9.5, floorY, -3.8, 5.85, 5.85, 0.42, 'oval');
  addShadow(-9.5, floorY, -2.25, 2.35, 2.35, 0.40, 'oval');
  // 祈愿天灯制作桌
  addShadow(-4.2, floorY, -2.4, 3.05, 1.65, 0.42, 'rect');
  // 中央日晷喷泉八角大基座外圈
  addShadow(0.4, floorY, -4.2, 8.95, 8.95, 0.38, 'oval');
  // 东侧飞舟登舟高台与黄铜试启动控制台
  addShadow(13.5, floorY, -4.6, 11.6, 6.2, 0.42, 'rect');
  addShadow(12.8, floorY, -1.25, 1.55, 1.25, 0.42, 'rect');
  // 东侧礼宾红毯 8 根黄铜礼柱（抬至 0.025 高于红毯 0.022）
  for (let i = 0; i < 4; i++) {
    const sx = 14.2 + i * 2.55;
    addShadow(sx, 0.025, -2.48, 0.46, 0.46, 0.34, 'oval');
    addShadow(sx, 0.025, -0.12, 0.46, 0.46, 0.34, 'oval');
  }
  // 东西前景白石矮护栏底部接触阴影
  addShadow(-17.5, floorY, 3.85, 8.4, 0.72, 0.34, 'rect');
  addShadow(17.9, floorY, 3.85, 8.2, 0.72, 0.34, 'rect');

  /* ==========================================================================
   * 【四】R7 广场中景漂浮上升的祈愿星火与暖金光尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    // 中央星盘与日晷喷泉上空（香槟金 + 冰蓝星辉）
    {
      x: 0.4, y: 3.45, z: -2.25, rz: 0.08,
      opts: { count: 96, width: 10.2, height: 6.4, depth: 5.8, colors: [0xffe9a8, 0xfff8e2, 0x7dd3fc, 0xbae6fd], size: 22, opacity: 0.76, speed: 0.36, seed: 801 },
    },
    // 西夜市蜜糖屋、占星帐篷与天灯桌上空（暖金 + 紫星辉）
    {
      x: -10.8, y: 3.15, z: -2.15, rz: -0.10,
      opts: { count: 72, width: 11.4, height: 5.4, depth: 4.8, colors: [0xffd888, 0xffe9b8, 0xc4b5fd, 0xfecdd3], size: 21, opacity: 0.72, speed: 0.34, seed: 802 },
    },
    // 中东星糖甜点摊与广场步廊上空（香槟金 + 冰青星露）
    {
      x: 6.2, y: 2.95, z: -1.65, rz: 0.12,
      opts: { count: 68, width: 7.2, height: 5.0, depth: 4.6, colors: [0xffe9a8, 0xbae6fd, 0x7dd3fc, 0xfef08a], size: 20, opacity: 0.74, speed: 0.32, seed: 803 },
    },
    // 东侧浮空魔导飞舟蓝晶光场周边（星辉冰蓝 + 鎏金星屑）
    {
      x: 14.2, y: 3.85, z: -3.25, rz: -0.12,
      opts: { count: 78, width: 9.6, height: 6.2, depth: 5.2, colors: [0x7dd3fc, 0xe0f2fe, 0xffe9a8, 0x93c5fd], size: 22, opacity: 0.78, speed: 0.38, seed: 804 },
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

    // 1. 前景低垂星灯笼随风轻摆与烛火呼吸（零 PointLight）
    fgLanternWarmMat.emissiveIntensity = 0.85 + festGlow * 0.95 + lightning * 0.55 + Math.sin(elapsed * 3.1) * 0.14;
    fgLanternIceMat.emissiveIntensity = 0.80 + festGlow * 0.88 + lightning * 0.65 + Math.cos(elapsed * 2.7) * 0.12;
    crownGlowMat.emissiveIntensity = 0.75 + festGlow * 0.85 + Math.sin(elapsed * 2.2) * 0.14;

    const lanAmp = 0.045 + wind * 0.11;
    for (let i = 0; i < hangingLanterns.length; i++) {
      const hl = hangingLanterns[i];
      hl.grp.rotation.z = Math.sin(elapsed * (1.7 + wind * 1.8) + hl.phase) * lanAmp;
      hl.grp.rotation.x = Math.cos(elapsed * 1.25 + hl.phase) * lanAmp * 0.55;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + hl.phase);
      hl.haloMat.opacity = Math.min(0.82, (0.28 + festGlow * 0.32 + lightning * 0.18) * breath);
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

    // 3. 花箱花丛、拱肩紫藤/冰花与高角花枝随风轻曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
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

    // 5. 5 处湿石星光倒影浅水镜：联动雨滴涟漪 + 暖金冰蓝倒影呼吸 + 主角踏水星漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.68 + rain * 0.42 + night * 0.10));
      }
      const shimmer = 0.84 + 0.16 * Math.sin(elapsed * 2.5 + pe.phase);
      pe.glintMat.opacity = Math.min(0.46, (0.14 + festGlow * 0.14 + rain * 0.12) * shimmer);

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

/** 《星辰祭限定甜点菜单》手绘粉笔黑板立牌 CanvasTexture */
function createStarDessertMenuTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 384);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, 384);
  bg.addColorStop(0, '#18243d');
  bg.addColorStop(1, '#10182b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 384);

  // 香槟金与冰蓝双线外框
  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, 232, 360);
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(21, 21, 214, 342);

  // 顶部粉笔八芒小星与星糖罐简笔
  const drawMiniStar = (cx, cy, r, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? r : r * 0.36;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawMiniStar(128, 56, 16, '#fde68a');
  drawMiniStar(84, 62, 7, '#7dd3fc');
  drawMiniStar(172, 62, 7, '#f9a8d4');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fffbeb';
  ctx.font = 'bold 23px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('星辰祭限定甜点', 128, 102);

  ctx.fillStyle = '#93c5fd';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText('— STARLIGHT SWEETS & TEA —', 128, 128);

  ctx.strokeStyle = 'rgba(232, 196, 104, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(36, 148);
  ctx.lineTo(220, 148);
  ctx.stroke();

  const items = [
    ['冰蓝薄荷星糖', '4 铜币'],
    ['热苹果红茶', '3 铜币'],
    ['星辰三层塔', '8 铜币'],
    ['肉桂糖渍派', '5 铜币'],
  ];
  ctx.font = '17px "Microsoft YaHei", "PingFang SC", serif';
  for (let i = 0; i < items.length; i++) {
    const y = 180 + i * 36;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText(items[i][0], 34, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(items[i][1], 222, y);
  }

  ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
  ctx.beginPath();
  ctx.moveTo(36, 318);
  ctx.lineTo(220, 318);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '13px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('※ 附赠星纸袋 · 趁热饮用更佳', 128, 344);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 《王都星辰祭节庆铭牌与烟花时程》高精画廊右侧铭牌 CanvasTexture */
function createFestivalPlaqueTex(THREE, tracker) {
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
  const cy = 74;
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

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef9c3';
  ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('王都 · 星辰祭百年记事', 192, 132);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 21px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('今夜仪程与夜市指南', 192, 192);

  ctx.strokeStyle = 'rgba(22, 88, 235, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 212);
  ctx.lineTo(338, 212);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = '15.5px "Microsoft YaHei", "PingFang SC", serif';
  const lines = [
    '• 戌时初刻：广场百灯同明，祈愿座开放领灯',
    '• 戌时三刻：魔导日晷星盘校时，水池星辉共鸣',
    '• 亥时正点：大圣堂钟鸣，王都礼花齐放夜空',
    '• 东台展演：圣阿斯拉魔导飞舟系留试航展示',
  ];
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], 36, 244 + i * 31);
  }

  // 右下角斜贴一张圣阿斯拉魔导工坊手写小便笺（原著飞舟桥段彩蛋）
  ctx.save();
  ctx.translate(206, 412);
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

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 16px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('工坊临时布告（请勿靠近系缆）', -118, -16);
  ctx.fillStyle = '#475569';
  ctx.font = '14px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('东台飞舟魔核已限流，请勿反复推杆。', -118, 12);
  ctx.fillStyle = '#9f1239';
  ctx.font = '13px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('—— 附注：去年碰歪的灯柱还没修完', -118, 34);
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
    color: 0xeef8ff,
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  }));

  const rainWetMats = [walnutOakMat, honeyOakMat, slateEaveMat];
  const baseRoughness = [0.72, 0.68, 0.54];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];

  /* ==========================================================================
   * 【一】英雄道具组 A：星辰祭限定甜点星糖摊（广场中东偏北 x = +5.65, z = -2.55）
   *      蓝白金条纹布艺低矮摊篷 + H.createTeaServiceSet + 3 只定制 LatheGeometry
   *      晶莹玻璃星糖罐（冰蓝/淡金/蔷薇多面体星糖）+ 手绘《星辰祭限定甜点菜单》立牌
   * ========================================================================== */
  const candyStallGroup = new THREE.Group();
  candyStallGroup.name = 'star_festival_starcandy_stall';
  candyStallGroup.position.set(5.65, 0, -2.55);
  candyStallGroup.rotation.y = -0.14;
  group.add(candyStallGroup);

  // 整座甜点摊贴地接触阴影
  candyStallGroup.add(H.createContactShadowDecal(tracker, { width: 2.65, depth: 1.48, opacity: 0.46, shape: 'rect' }));

  // 1. 雕花胡桃木与暖橡木甜点柜台（带皇家蓝前饰板与黄铜滚边）
  const counterBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 0.80, 0.92)), walnutOakMat);
  counterBase.position.set(0, 0.40, 0);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;

  const frontAccentPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 0.52, 0.04)), royalBlueMat);
  frontAccentPanel.position.set(0, 0.42, 0.46);
  const frontBrassBorder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.58, 0.024)), brassMat);
  frontBrassBorder.position.set(0, 0.42, 0.452);

  const counterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.26, 0.075, 1.06)), honeyOakMat);
  counterTop.position.set(0, 0.838, 0.02);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;

  const counterRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.28, 0.028, 1.08)), brassMat);
  counterRim.position.set(0, 0.805, 0.02);
  candyStallGroup.add(counterBase, frontBrassBorder, frontAccentPanel, counterTop, counterRim);

  // 2. 四根纤细锻铁雕花立柱 + 低矮蓝白金条纹布艺斜坡棚顶（总高 2.08m，绝不挡后景）
  const stallPoles = [
    [-1.02, -0.42, 2.06],
    [1.02, -0.42, 2.06],
    [-1.02, 0.42, 1.84],
    [1.02, 0.42, 1.84],
  ];
  for (let i = 0; i < stallPoles.length; i++) {
    const [px, pz, topY] = stallPoles[i];
    const h = topY - 0.84;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, h, 8)), forgedIronMat);
    pole.position.set(px, 0.84 + h * 0.5, pz);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 12)), brassMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(px, topY - 0.04, pz);
    candyStallGroup.add(pole, collar);
  }

  const starCanopyTex = createStarCanopyTex(THREE, tracker);
  const starCanopyMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: starCanopyTex,
    color: 0xffffff,
    roughness: 0.68,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const canopyRoof = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.38, 1.24)), starCanopyMat);
  canopyRoof.position.set(0, 1.98, 0.02);
  canopyRoof.rotation.x = -Math.PI * 0.41;
  canopyRoof.castShadow = true;
  candyStallGroup.add(canopyRoof);

  // 前垂波浪布艺帘（微风轻晃）
  const stallValancePivot = new THREE.Group();
  stallValancePivot.position.set(0, 1.80, 0.58);
  const stallValance = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.38, 0.22)), starCanopyMat);
  stallValance.position.y = -0.11;
  stallValancePivot.add(stallValance);
  candyStallGroup.add(stallValancePivot);

  // 摊篷前角垂挂两枚精致小暖星灯（纯自发光，零 PointLight）
  const miniStallBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7da,
    emissive: new THREE.Color(0xffca62),
    emissiveIntensity: 1.55,
    roughness: 0.18,
  }));
  const miniBulbGeo = tracker.geo(new THREE.OctahedronGeometry(0.075, 0));
  [-0.96, 0.96].forEach((bx) => {
    const wire = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 5)), brassMat);
    wire.position.set(bx, 1.72, 0.52);
    const bulb = new THREE.Mesh(miniBulbGeo, miniStallBulbMat);
    bulb.scale.set(0.95, 1.35, 0.95);
    bulb.position.set(bx, 1.58, 0.52);
    candyStallGroup.add(wire, bulb);
  });

  // 3. 热苹果红茶与三层星辰塔点心架（H.createTeaServiceSet，置台面左侧）
  const stallTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.94,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe8c468,
    accentBlue: 0x1658eb,
  });
  stallTeaSet.position.set(-0.48, 0.878, 0.04);
  stallTeaSet.rotation.y = 0.18;
  candyStallGroup.add(stallTeaSet);

  // 4. 3 只定制 LatheGeometry 晶莹玻璃星糖罐（冰蓝 / 淡金 / 蔷薇多面体星糖，微自发光）
  const jarProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.128, 0.03),
    new THREE.Vector2(0.135, 0.16),
    new THREE.Vector2(0.118, 0.23),
    new THREE.Vector2(0.082, 0.265),
    new THREE.Vector2(0.088, 0.295),
    new THREE.Vector2(0.078, 0.305),
  ];
  const jarGlassGeo = tracker.geo(new THREE.LatheGeometry(jarProfile, 18));
  const jarLidProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.094, 0.0),
    new THREE.Vector2(0.092, 0.025),
    new THREE.Vector2(0.042, 0.052),
    new THREE.Vector2(0.022, 0.074),
    new THREE.Vector2(0.002, 0.082),
  ];
  const jarLidGeo = tracker.geo(new THREE.LatheGeometry(jarLidProfile, 16));
  const candyPieceGeo = tracker.geo(new THREE.OctahedronGeometry(0.026, 0));

  const candyJarSpecs = [
    { x: 0.32, z: -0.06, sc: 1.06, col: 0x7dd3fc, em: 0x38bdf8, ribbon: 0x1658eb }, // 冰蓝薄荷星糖
    { x: 0.62, z: 0.08,  sc: 0.94, col: 0xfef08a, em: 0xf59e0b, ribbon: 0xe6c36c }, // 淡金蜂蜜星糖
    { x: 0.88, z: -0.10, sc: 0.88, col: 0xf9a8d4, em: 0xf472b6, ribbon: 0x9f1239 }, // 蔷薇莓果星糖
  ];
  const candyGlowMats = [];

  for (let j = 0; j < candyJarSpecs.length; j++) {
    const js = candyJarSpecs[j];
    const jg = new THREE.Group();
    jg.position.set(js.x, 0.878, js.z);
    jg.scale.setScalar(js.sc);

    // 底部极淡台面阴影与黄铜杯垫
    const coaster = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.132, 0.136, 0.012, 16)), brassMat);
    coaster.position.y = 0.006;
    jg.add(coaster);

    // 罐内多面体星糖堆（14 颗错落堆叠，微自发光）
    const cMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: js.col,
      emissive: new THREE.Color(js.em),
      emissiveIntensity: 0.62,
      roughness: 0.18,
      metalness: 0.12,
    }));
    candyGlowMats.push(cMat);

    for (let k = 0; k < 14; k++) {
      const layer = Math.floor(k / 5);
      const a = (k % 5) * (Math.PI * 2 / 5) + layer * 0.7;
      const rad = (k % 5 === 0 && layer > 0) ? 0.015 : (0.042 + (k % 3) * 0.018);
      const piece = new THREE.Mesh(candyPieceGeo, cMat);
      piece.position.set(Math.cos(a) * rad, 0.042 + layer * 0.056 + (k % 2) * 0.014, Math.sin(a) * rad);
      piece.rotation.set(k * 0.6, k * 1.1, k * 0.4);
      piece.scale.set(1.0, 0.82 + (k % 3) * 0.18, 1.0);
      jg.add(piece);
    }

    // 晶莹玻璃罐外壁 + 旋削黄铜顶盖 + 瓶颈缎带环
    const jarWall = new THREE.Mesh(jarGlassGeo, clearGlassMat);
    jarWall.position.y = 0.012;
    const jarLid = new THREE.Mesh(jarLidGeo, brassMat);
    jarLid.position.y = 0.305;
    const ribbon = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.086, 0.009, 6, 18)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: js.ribbon, roughness: 0.55 }))
    );
    ribbon.rotation.x = Math.PI * 0.5;
    ribbon.position.y = 0.272;
    jg.add(jarWall, jarLid, ribbon);

    candyStallGroup.add(jg);
  }

  // 5. 手绘《星辰祭限定甜点菜单》人字黑板立牌（摊前右侧）
  const menuBoardGroup = new THREE.Group();
  menuBoardGroup.position.set(6.95, 0, -2.18);
  menuBoardGroup.rotation.y = -0.36;
  const menuTex = createStarDessertMenuTex(THREE, tracker);
  const menuFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: menuTex,
    emissiveMap: menuTex,
    emissive: new THREE.Color(0xfff5db),
    emissiveIntensity: 0.32,
    roughness: 0.58,
    metalness: 0.05,
  }));

  const frontLeaf = new THREE.Group();
  frontLeaf.position.set(0, 0.88, 0);
  frontLeaf.rotation.x = -0.20;
  const fBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.84, 0.042)), walnutOakMat);
  fBox.position.y = -0.32;
  fBox.castShadow = true;
  const fPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.50, 0.74)), menuFaceMat);
  fPlane.position.set(0, -0.32, 0.023);
  [-0.25, 0.25].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.94, 0.04)), walnutOakMat);
    leg.position.set(lx, -0.45, 0);
    frontLeaf.add(leg);
  });
  frontLeaf.add(fBox, fPlane);

  const backLeaf = new THREE.Group();
  backLeaf.position.set(0, 0.88, 0);
  backLeaf.rotation.x = 0.22;
  [-0.25, 0.25].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.94, 0.04)), walnutOakMat);
    leg.position.set(lx, -0.45, 0);
    backLeaf.add(leg);
  });
  const backBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.036, 0.03)), walnutOakMat);
  backBrace.position.set(0, -0.58, 0);
  backLeaf.add(backBrace);

  menuBoardGroup.add(
    frontLeaf,
    backLeaf,
    H.createContactShadowDecal(tracker, { width: 0.78, depth: 0.70, opacity: 0.40, shape: 'rect' })
  );
  group.add(menuBoardGroup);

  /* ==========================================================================
   * 【二】英雄道具组 B：雪瓷雕花许愿灯座与近景升空祈愿浮灯群（广场中南偏西）
   *      - 定制 LatheGeometry 雕花雪瓷石座 @ (-2.25, +2.22)
   *      - 许愿签木案 @ (-1.48, +2.30)（H.createDetailedBookstack + 青瓷墨水瓶 + 羽毛笔）
   *      - 8 盏近景定制 LatheGeometry 多面星芒纸灯笼（暖琥珀烛芯微光，优雅缓升回环）
   * ========================================================================== */
  const wishPedestalGroup = new THREE.Group();
  wishPedestalGroup.name = 'star_festival_wish_pedestal';
  wishPedestalGroup.position.set(-2.25, 0, 2.22);
  wishPedestalGroup.rotation.y = 0.18;
  group.add(wishPedestalGroup);

  // 1. 定制 LatheGeometry 雕花雪瓷石座（古典多层线脚束腰 + 淡金八角星环）
  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.40, 0.09),
    new THREE.Vector2(0.32, 0.16),
    new THREE.Vector2(0.24, 0.24),
    new THREE.Vector2(0.18, 0.44),
    new THREE.Vector2(0.21, 0.56),
    new THREE.Vector2(0.28, 0.68),
    new THREE.Vector2(0.38, 0.76),
    new THREE.Vector2(0.36, 0.84),
    new THREE.Vector2(0.28, 0.86),
    new THREE.Vector2(0.22, 0.81),
    new THREE.Vector2(0.002, 0.80),
  ];
  const pedestalMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedestalProfile, 16)), porcelainMat);
  pedestalMesh.castShadow = true;
  pedestalMesh.receiveShadow = true;

  const pedBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.018, 8, 24)), brassMat);
  pedBaseRing.rotation.x = Math.PI * 0.5;
  pedBaseRing.position.y = 0.11;
  const pedWaistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.014, 8, 24)), royalBlueMat);
  pedWaistRing.rotation.x = Math.PI * 0.5;
  pedWaistRing.position.y = 0.52;
  const pedTopRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.016, 8, 24)), brassMat);
  pedTopRing.rotation.x = Math.PI * 0.5;
  pedTopRing.position.y = 0.82;

  // 顶部星盘暖金微光阵碟片（零 PointLight）
  const pedGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffd166,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pedGlowDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.32, 20)), pedGlowMat);
  pedGlowDisc.rotation.x = -Math.PI * 0.5;
  pedGlowDisc.position.y = 0.825;

  // 互动扩散星光脉冲环
  const wishPulseRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const wishPulseRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.36, 0.48, 32)), wishPulseRingMat);
  wishPulseRing.rotation.x = -Math.PI * 0.5;
  wishPulseRing.position.y = 0.88;

  wishPedestalGroup.add(
    pedestalMesh,
    pedBaseRing,
    pedWaistRing,
    pedTopRing,
    pedGlowDisc,
    wishPulseRing,
    H.createContactShadowDecal(tracker, { width: 1.18, depth: 1.18, opacity: 0.44 })
  );

  // 2. 紧邻石座的低矮许愿签木案（祈愿名录书堆 + 青瓷墨水瓶 + 羽毛笔 + 祈愿纸签）
  const slipTableGroup = new THREE.Group();
  slipTableGroup.position.set(-1.44, 0, 2.30);
  slipTableGroup.rotation.y = -0.14;
  group.add(slipTableGroup);

  const slipTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.06, 0.56)), honeyOakMat);
  slipTop.position.y = 0.65;
  slipTop.castShadow = true;
  slipTop.receiveShadow = true;
  const slipApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.09, 0.46)), walnutOakMat);
  slipApron.position.y = 0.58;
  [[-0.38, -0.20], [0.38, -0.20], [-0.38, 0.20], [0.38, 0.20]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.02, 0.62, 8)), walnutOakMat);
    leg.position.set(lx, 0.31, lz);
    slipTableGroup.add(leg);
  });
  slipTableGroup.add(
    slipTop,
    slipApron,
    H.createContactShadowDecal(tracker, { width: 1.12, depth: 0.78, opacity: 0.40, shape: 'rect' })
  );

  // 祈愿名录精装书堆（H.createDetailedBookstack）
  const wishBookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.72,
    seed: 29,
    withShadow: true,
  });
  wishBookstack.position.set(-0.14, 0.682, -0.02);
  wishBookstack.rotation.y = 0.12;
  slipTableGroup.add(wishBookstack);

  // 青瓷 LatheGeometry 墨水瓶 + 黄铜羽毛笔
  const inkProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.048, 0.042),
    new THREE.Vector2(0.022, 0.068),
    new THREE.Vector2(0.026, 0.088),
    new THREE.Vector2(0.018, 0.092),
  ];
  const inkBottle = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(inkProfile, 12)), royalBlueMat);
  inkBottle.position.set(0.28, 0.68, 0.06);
  const inkCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.004, 6, 12)), brassMat);
  inkCollar.rotation.x = Math.PI * 0.5;
  inkCollar.position.set(0.28, 0.758, 0.06);

  const quillGroup = new THREE.Group();
  quillGroup.position.set(0.28, 0.75, 0.06);
  quillGroup.rotation.set(0.22, 0.35, -0.32);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.006, 0.26, 6)), brassMat);
  quillShaft.position.y = 0.11;
  const quillPlume = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.18, 5)), porcelainMat);
  quillPlume.scale.set(0.42, 1.0, 1.35);
  quillPlume.position.y = 0.19;
  quillGroup.add(quillShaft, quillPlume);

  // 案面一叠金边祈愿纸签
  const slipPaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.84 }));
  for (let s = 0; s < 3; s++) {
    const slip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.006, 0.065)), slipPaperMat);
    slip.position.set(0.24 + s * 0.015, 0.684 + s * 0.006, -0.14 + s * 0.01);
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
    // index 0：许愿石座专属预热待飞灯（互动时从石座优雅跃升！）
    { x: -2.25, z: 2.22, yMin: 1.24, yMax: 11.8, isPedestalHero: true,  warm: true,  scale: 1.02, vy: 0.92 },
    // index 1..7：广场四周近中景优雅螺旋缓升回环星芒浮灯群
    { x: -7.8,  z: -3.2, yMin: 2.4,  yMax: 12.6, isPedestalHero: false, warm: true,  scale: 0.96, vy: 0.44 },
    { x: -3.4,  z: -4.8, yMin: 2.8,  yMax: 13.4, isPedestalHero: false, warm: true,  scale: 1.05, vy: 0.39 },
    { x: 3.6,   z: -4.4, yMin: 2.6,  yMax: 13.0, isPedestalHero: false, warm: false, scale: 0.94, vy: 0.42 },
    { x: 8.6,   z: -3.0, yMin: 2.5,  yMax: 12.8, isPedestalHero: false, warm: true,  scale: 0.98, vy: 0.46 },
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
      emissiveIntensity: 1.45,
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
      opacity: 0.62,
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
   * 【三】英雄道具组 C：星辰祭星穹画廊架（x = -6.38, z = -2.28）+ 4 盏车床雕花路灯
   *      + 雪瓷星花槽 + 广场地面星彩落瓣、金纸屑与鹅卵石散落
   * ========================================================================== */
  const galleryGroup = new THREE.Group();
  galleryGroup.name = 'star_festival_starry_gallery';
  galleryGroup.position.set(-6.38, 0, -2.28);
  galleryGroup.rotation.y = 0.12;
  group.add(galleryGroup);

  galleryGroup.add(H.createContactShadowDecal(tracker, { width: 2.42, depth: 1.18, opacity: 0.45, shape: 'rect' }));

  // 左右雕花橡木立柱 + 雪瓷柱础
  [-0.96, 0.96].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.22, 0.30)), porcelainMat);
    plinth.position.set(px, 0.11, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 2.22, 0.12)), walnutOakMat);
    post.position.set(px, 1.22, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.17, 0.045, 0.17)), brassMat);
    collar.position.set(px, 2.26, 0);
    galleryGroup.add(plinth, post, collar);
  });

  // 展板背墙与防雨双坡青灰小檐
  const galBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 1.28, 0.085)), walnutOakMat);
  galBack.position.set(0, 1.44, 0);
  galBack.castShadow = true;
  const galLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.075, 0.20)), honeyOakMat);
  galLedge.position.set(0, 0.76, 0.04);
  const galBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.10, 0.22)), walnutOakMat);
  galBeam.position.set(0, 2.16, 0);

  const eaveFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.32, 0.075, 0.52)), slateEaveMat);
  eaveFront.position.set(0, 2.38, 0.18);
  eaveFront.rotation.x = 0.46;
  const eaveBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.32, 0.075, 0.48)), slateEaveMat);
  eaveBack.position.set(0, 2.38, -0.16);
  eaveBack.rotation.x = -0.46;
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.065, 0.085)), brassMat);
  eaveRidge.position.set(0, 2.52, 0.01);
  const ridgeStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), brassMat);
  ridgeStar.position.set(0, 2.66, 0.01);
  galleryGroup.add(galBack, galLedge, galBeam, eaveFront, eaveBack, eaveRidge, ridgeStar);

  // 左侧主画框：H.createOrnateFramePainting(subject: 'starry', withPointLight: false)
  const starryPainting = H.createOrnateFramePainting(tracker, {
    width: 1.06,
    height: 0.90,
    frameWidth: 0.085,
    subject: 'starry',
    seed: 9,
    frameColor: 0xe2bc62,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  starryPainting.position.set(-0.34, 1.44, 0.055);
  galleryGroup.add(starryPainting);

  // 右侧展区：手绘《王都星辰祭节庆铭牌与烟花时程》
  const plaqueTex = createFestivalPlaqueTex(THREE, tracker);
  const plaqueFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.92, 0.04)), brassMat);
  plaqueFrame.position.set(0.55, 1.44, 0.06);
  const plaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.68,
    metalness: 0.04,
  }));
  const plaquePlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.62, 0.86)), plaqueMat);
  plaquePlane.position.set(0.55, 1.44, 0.083);
  galleryGroup.add(plaqueFrame, plaquePlane);

  // 画廊底前雪瓷星花槽（frostBloom）
  const galPlanter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.28, 0.34)), porcelainMat);
  galPlanter.position.set(0, 0.14, 0.24);
  const galPlanterTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.04, 0.40)), brassMat);
  galPlanterTrim.position.set(0, 0.29, 0.24);
  const galFlowers = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.28,
    height: 0.56,
    depth: 0.42,
    layers: 6,
    seed: 63,
    swayAmp: 0.042,
    withShadow: false,
  });
  galFlowers.position.set(0, 0.28, 0.24);
  galleryGroup.add(galPlanter, galPlanterTrim, galFlowers);
  foliageItems.push(galFlowers);

  // 0. 可逆水平微移挡在 props 视角正右中前方的前景铸铁路灯 (2.8, 0, 3.45) -> (6.25, 0, 3.45)
  //    彻底避开镜头正中央视线，同时完整保留 hero 视角的夜间暖金框景灯光氛围（dispose 100% 复原）
  const shiftedLampRestorers = [];
  const shiftedLampSet = new Set();
  const OCCLUDING_LAMP_SRC_X = 2.8;
  const OCCLUDING_LAMP_DST_X = 6.25;
  const OCCLUDING_LAMP_Z = 3.45;
  let nearShadowSynced = false;

  function shiftOccludingForegroundLamp() {
    if (built && built.group && Array.isArray(built.group.children)) {
      const kids = built.group.children;
      for (let i = 0; i < kids.length; i++) {
        const obj = kids[i];
        if (
          obj &&
          !shiftedLampSet.has(obj) &&
          obj.isGroup &&
          obj.position &&
          Math.abs(obj.position.x - OCCLUDING_LAMP_SRC_X) < 0.25 &&
          Math.abs(obj.position.z - OCCLUDING_LAMP_Z) < 0.25
        ) {
          const origX = obj.position.x;
          obj.position.x = OCCLUDING_LAMP_DST_X;
          shiftedLampSet.add(obj);
          shiftedLampRestorers.push(() => { obj.position.x = origX; });
        }
      }
    }
    // 同步平移 near 层挂于同坐标的灯座接触阴影，避免地面残留空影
    const rootScene = (built && built.group && built.group.parent) || group.parent || null;
    if (rootScene && typeof rootScene.getObjectByName === 'function') {
      const nearLayer = rootScene.getObjectByName('star_festival_plaza_near_layer');
      if (nearLayer && typeof nearLayer.traverse === 'function') {
        nearLayer.traverse((node) => {
          if (
            node &&
            node !== nearLayer &&
            !shiftedLampSet.has(node) &&
            node.position &&
            node.position.y < 0.08 &&
            Math.abs(node.position.x - OCCLUDING_LAMP_SRC_X) < 0.22 &&
            Math.abs(node.position.z - OCCLUDING_LAMP_Z) < 0.22
          ) {
            const origX = node.position.x;
            node.position.x = OCCLUDING_LAMP_DST_X;
            shiftedLampSet.add(node);
            shiftedLampRestorers.push(() => { node.position.x = origX; });
          }
        });
        nearShadowSynced = true;
      }
    }
  }
  shiftOccludingForegroundLamp();

  // 4 盏车床雕花节庆路灯（H.createCarvedLanternPost，严格 withLight: false，配地面暖金/冰蓝反光池）
  const carvedLanternSpecs = [
    { x: 4.46,  z: -2.56, style: 'curved',   height: 2.95, ry: 0.12,            color: 0xffcf78, tag: 'candy' },
    { x: -5.32, z: -2.52, style: 'curved',   height: 2.95, ry: Math.PI - 0.12,  color: 0xffd685, tag: 'gallery' },
    { x: -3.62, z: 2.62,  style: 'standing', height: 3.18, ry: 0.0,             color: 0xffd07a, tag: 'wish' },
    { x: 9.55,  z: 2.62,  style: 'standing', height: 3.22, ry: 0.0,             color: 0x93c5fd, tag: 'east' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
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
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: spec.color,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.60 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.60 : 0;
    pool.position.set(spec.x + ox, 0.014, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: i * 1.52, tag: spec.tag });
  }

  // 3 座定制 LatheGeometry 雪瓷星花槽（frostBloom / wisteria，独立接触阴影）
  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.22, 0.19),
    new THREE.Vector2(0.20, 0.36),
    new THREE.Vector2(0.24, 0.45),
    new THREE.Vector2(0.21, 0.46),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 16));
  const urnBandGeo = tracker.geo(new THREE.TorusGeometry(0.215, 0.012, 6, 18));

  function buildPorcelainStarUrn(x, z, style, seed) {
    const ug = new THREE.Group();
    ug.position.set(x, 0, z);
    const urn = new THREE.Mesh(urnGeo, porcelainMat);
    urn.castShadow = true;
    const band = new THREE.Mesh(urnBandGeo, royalBlueMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.26;
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.01, 6, 18)), brassMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.445;

    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style,
      width: 0.62,
      height: 0.52,
      depth: 0.62,
      layers: 6,
      seed,
      swayAmp: 0.05,
      withShadow: false,
    });
    bloom.position.y = 0.40;
    ug.add(
      urn,
      band,
      rim,
      bloom,
      H.createContactShadowDecal(tracker, { width: 0.64, depth: 0.64, opacity: 0.40 })
    );
    foliageItems.push(bloom);
    return ug;
  }

  group.add(buildPorcelainStarUrn(4.52, -2.08, 'frostBloom', 701));
  group.add(buildPorcelainStarUrn(-2.96, 2.34, 'wisteria', 709));
  group.add(buildPorcelainStarUrn(8.62, 2.38, 'frostBloom', 719));

  // 广场地面星彩落瓣、鹅卵石边、节庆手笺散落（H.createGroundScatterCluster）
  const scatterSpecs = [
    { x: 5.55,  z: -1.65, opts: { type: 'petals',  count: 26, width: 3.6, depth: 1.7, scale: 1.02, seed: 201 } },
    { x: -2.10, z: 1.85,  opts: { type: 'petals',  count: 24, radius: 2.1, scale: 1.0, seed: 202 } },
    { x: -6.30, z: -1.55, opts: { type: 'petals',  count: 20, width: 3.0, depth: 1.5, scale: 0.96, seed: 203 } },
    { x: -10.2, z: -2.76, opts: { type: 'pebbles', count: 24, width: 12.0, depth: 0.46, scale: 0.78, color: 0x738299, seed: 301 } },
    { x: 9.8,   z: -2.76, opts: { type: 'pebbles', count: 24, width: 11.0, depth: 0.46, scale: 0.78, color: 0x738299, seed: 302 } },
    { x: 0.4,   z: 3.02,  opts: { type: 'pebbles', count: 30, width: 22.0, depth: 0.42, scale: 0.75, color: 0x6c7c94, seed: 303 } },
    { x: -6.05, z: -1.68, opts: { type: 'papers',  count: 5,  radius: 0.95, scale: 0.86, color: 0x1658eb, y: 0.024, seed: 401 } },
    { x: -1.32, z: 1.88,  opts: { type: 'papers',  count: 4,  radius: 0.85, scale: 0.82, color: 0xd4a64a, y: 0.022, seed: 402 } },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // 广场地面细碎节庆金纸屑与星屑（单 DrawCall InstancedMesh，菱形星金/冰蓝/淡粉）
  const confettiCount = 96;
  const confettiGeo = tracker.geo(new THREE.PlaneGeometry(0.095, 0.095));
  confettiGeo.rotateX(-Math.PI * 0.5);
  const confettiMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0x554422),
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.72,
    side: THREE.DoubleSide,
  }));
  const confettiInst = new THREE.InstancedMesh(confettiGeo, confettiMat, confettiCount);
  const tmpDummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const confettiColors = [0xfde047, 0xf5d07a, 0x7dd3fc, 0xbae6fd, 0xf9a8d4, 0xfff8dc];
  for (let i = 0; i < confettiCount; i++) {
    const cx = -17.5 + rng() * 35.0;
    const cz = -2.2 + rng() * 4.8;
    const sc = 0.65 + rng() * 0.85;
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
    '羽毛笔尖还留着一点青蓝墨香。星灯越升越远，映在湿润的广场石板上像落了半条星河；等明天写信回威斯特利亚，把今晚的烟花也一并夹进信封里好了。',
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
    const m = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropInteractMarker(-2.25, 1.48, 0xfbbf24);
  addPropInteractMarker(5.35, -1.35, 0x7dd3fc);
  addPropInteractMarker(-6.60, -0.95, 0xe5c16b);

  const interactables = [
    {
      id: 'star_plaza_wish_pedestal',
      label: '在雪瓷许愿灯座放飞一盏星芒浮灯',
      prompt: '按 [E] 执笔落签 · 放飞雪瓷灯座的祈愿星灯',
      x: -2.25,
      z: 1.48,
      radius: 1.65,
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
          triggerAtmospherePulse({ color: 0xfbbf24, intensity: 5.4, x: -2.25, y: 2.2, z: 2.22 });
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
      x: 5.35,
      z: -1.35,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.candyBurstTimer = fxState.candyBurstTotal;
        if (typeof playSfx === 'function') {
          playSfx('chime');
          scheduleEvent(0.22, () => playSfx('crystal'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: 5.65, y: 1.8, z: -2.35 });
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
      x: -6.60,
      z: -0.95,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.galleryBurstTimer = fxState.galleryBurstTotal;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.25, () => playSfx('crystal'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xe5c16b, intensity: 4.0, x: -6.38, y: 2.1, z: -2.28 });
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
    if (!nearShadowSynced) {
      shiftOccludingForegroundLamp();
    }
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const rain = safeEnv.rainIntensity || 0;
    const wind = safeEnv.windStrength ?? 0.30;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const festGlow = 0.44 + dusk * 0.56 + night * 0.94;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 3 处交互动效包络衰减
    let wishBoost = 0;
    if (fxState.wishPulseTimer > 0) {
      fxState.wishPulseTimer = Math.max(0, fxState.wishPulseTimer - safeDt);
      const prog = 1 - fxState.wishPulseTimer / fxState.wishPulseTotal;
      wishBoost = Math.sin(prog * Math.PI);
      // 许愿座脉冲光环扩散
      const ringProg = Math.min(1, prog * 2.4);
      const ringScale = 0.8 + ringProg * 3.2;
      wishPulseRing.scale.set(ringScale, ringScale, 1);
      wishPulseRingMat.opacity = ringProg < 1 ? Math.sin(ringProg * Math.PI) * 0.82 : 0;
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

    // 4. 英雄道具组 A：星糖罐星辉脉动 + 热苹果红茶白气 + 摊篷波浪帘 + 暖星灯
    const candyEmissive = 0.50 + festGlow * 0.42 + candyBoost * 1.15;
    for (let i = 0; i < candyGlowMats.length; i++) {
      candyGlowMats[i].emissiveIntensity = candyEmissive * (0.90 + 0.10 * Math.sin(elapsed * 3.4 + i * 1.9));
    }
    miniStallBulbMat.emissiveIntensity = 1.0 + festGlow * 0.90 + candyBoost * 1.1 + Math.sin(elapsed * 4.2) * 0.12;
    menuFaceMat.emissiveIntensity = 0.22 + festGlow * 0.26 + candyBoost * 0.35;
    stallValancePivot.rotation.x = Math.sin(elapsed * (2.1 + wind * 2.6) + 0.7) * (0.04 + wind * 0.085);

    steamClock += safeDt * (1.0 + candyBoost * 1.15);
    stallTeaSet.update(steamClock);

    // 5. 英雄道具组 B：雪瓷许愿灯座光碟 + 祈愿名录 + 8 盏近景多面星芒纸灯笼优雅缓升回环
    pedGlowMat.opacity = Math.min(0.88, (0.30 + festGlow * 0.24 + wishBoost * 0.42) * (0.90 + 0.10 * Math.sin(elapsed * 3.2)));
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
          fl.paperMat.emissiveIntensity = (1.35 + festGlow * 0.85 + wishBoost * 1.2) * breath;
          fl.haloMat.opacity = (0.58 + wishBoost * 0.32) * fade * breath;
        } else {
          // 平时在雪瓷石座正上方轻颤预热待放
          fl.grp.position.set(fl.baseX, fl.yMin + Math.sin(elapsed * 2.2) * 0.065, fl.baseZ);
          fl.grp.rotation.y = elapsed * 0.48;
          fl.grp.rotation.z = Math.sin(elapsed * 1.6) * 0.035;
          fl.paperMat.opacity = 0.95;
          fl.paperMat.emissiveIntensity = (1.15 + festGlow * 0.72) * breath;
          fl.haloMat.opacity = Math.min(0.82, (0.42 + festGlow * 0.28) * breath);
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
        fl.paperMat.emissiveIntensity = (1.05 + festGlow * 0.75 + wishBoost * 0.95) * breath;
        fl.haloMat.opacity = Math.min(0.86, (0.38 + festGlow * 0.30 + wishBoost * 0.30) * envFade * breath);
      }

      const hSc = (1.52 + wishBoost * 0.42) * (0.94 + 0.08 * breath);
      fl.halo.scale.set(hSc, hSc, 1);
      fl.flame.scale.setScalar(0.92 + 0.16 * Math.sin(elapsed * 9.5 + fl.phase));
    }

    // 6. 英雄道具组 C：星夜画廊顶灯条 + 4 盏车床雕花路灯烛火呼吸与地面反光池
    starryPainting.update(elapsed, safeEnv);
    if (starryPainting.lampMat && galleryBoost > 0.02) {
      starryPainting.lampMat.emissiveIntensity += galleryBoost * 1.65;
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

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.5 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.62,
        (0.14 + festGlow * 0.18 + rain * 0.12 + tagBoost * 0.24) * breath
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

    // 8. 地面微交互星符脉冲
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    for (let i = shiftedLampRestorers.length - 1; i >= 0; i--) {
      try { shiftedLampRestorers[i](); } catch (_) {}
    }
    shiftedLampRestorers.length = 0;
    shiftedLampSet.clear();
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    floatingStarLanterns.length = 0;
    candyGlowMats.length = 0;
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
