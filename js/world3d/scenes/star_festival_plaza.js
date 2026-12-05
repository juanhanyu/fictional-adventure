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
