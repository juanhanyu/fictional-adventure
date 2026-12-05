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

export const SCENE_META = {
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

/** 贴图①：中央广场八角星辉大理石镶嵌地砖纹章 */
function createMarketMedallionTex(THREE, tracker) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, sz, sz);

  // 象牙大理石外圈底盘
  const baseGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 244);
  baseGrad.addColorStop(0, '#f4f7fc');
  baseGrad.addColorStop(0.55, '#dce5f2');
  baseGrad.addColorStop(0.84, '#b8c7dc');
  baseGrad.addColorStop(1, '#7a8ca6');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 244, 0, Math.PI * 2);
  ctx.fill();

  // 皇家深蓝青金石同心镶嵌环
  ctx.strokeStyle = '#1e3a6e';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 236, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 212, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 148, 0, Math.PI * 2);
  ctx.stroke();

  // 八角星轨射线与菱形大理石拼花
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const aNext = ((i + 0.5) / 8) * Math.PI * 2;
    const aPrev = ((i - 0.5) / 8) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? '#274c8f' : '#4a6da8';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(aPrev) * 74, cy + Math.sin(aPrev) * 74);
    ctx.lineTo(cx + Math.cos(a) * 204, cy + Math.sin(a) * 204);
    ctx.lineTo(cx + Math.cos(aNext) * 74, cy + Math.sin(aNext) * 74);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e6c56f';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 方位小星点
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 224, cy + Math.sin(a) * 224, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 次级金辉八芒星
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    ctx.fillStyle = '#e4c26c';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a - 0.14) * 56, cy + Math.sin(a - 0.14) * 56);
    ctx.lineTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
    ctx.lineTo(cx + Math.cos(a + 0.14) * 56, cy + Math.sin(a + 0.14) * 56);
    ctx.closePath();
    ctx.fill();
  }

  // 中心星辉徽盘
  const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
  coreGrad.addColorStop(0, '#fffbeb');
  coreGrad.addColorStop(0.55, '#bae6fd');
  coreGrad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5d07a';
  ctx.lineWidth = 5;
  ctx.stroke();

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/** 贴图②：王都皇家商会燕尾金蓝锦旗 */
function createGuildBannerTex(THREE, tracker, variant = 0) {
  const w = 256;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  // 燕尾旗轮廓路径
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(14, 10);
  ctx.lineTo(w - 14, 10);
  ctx.lineTo(w - 14, h - 18);
  ctx.lineTo(w * 0.5, h - 98);
  ctx.lineTo(14, h - 18);
  ctx.closePath();
  ctx.clip();

  // 织锦丝绒渐变底
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (variant === 0) {
    bg.addColorStop(0, '#162f6b');
    bg.addColorStop(0.55, '#1e428f');
    bg.addColorStop(1, '#0f214f');
  } else {
    bg.addColorStop(0, '#1a365d');
    bg.addColorStop(0.55, '#244b82');
    bg.addColorStop(1, '#122444');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 微妙织锦菱纹
  ctx.strokeStyle = 'rgba(245, 208, 122, 0.14)';
  ctx.lineWidth = 2;
  for (let y = 20; y < h; y += 36) {
    for (let x = 20; x < w; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, y - 14);
      ctx.lineTo(x + 14, y);
      ctx.lineTo(x, y + 14);
      ctx.lineTo(x - 14, y);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // 金色双滚边
  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 10;
  ctx.strokeRect(22, 18, w - 44, h - 42);
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 32, w - 72, h - 74);

  // 中央王都商会纹章（变体0：太阳星轮，变体1：魔导天平）
  const cx = w * 0.5;
  const cy = 205;
  ctx.strokeStyle = '#f8df90';
  ctx.fillStyle = '#f8df90';
  if (variant === 0) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - 0.16) * 24, cy + Math.sin(a - 0.16) * 24);
      ctx.lineTo(cx + Math.cos(a) * 74, cy + Math.sin(a) * 74);
      ctx.lineTo(cx + Math.cos(a + 0.16) * 24, cy + Math.sin(a + 0.16) * 24);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#162f6b';
    ctx.stroke();
  } else {
    // 商会公平天平 + 顶星
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 58);
    ctx.lineTo(cx, cy + 58);
    ctx.moveTo(cx - 56, cy - 32);
    ctx.lineTo(cx + 56, cy - 32);
    ctx.moveTo(cx - 32, cy + 58);
    ctx.lineTo(cx + 32, cy + 58);
    ctx.stroke();
    [-50, 50].forEach((ox) => {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy - 32);
      ctx.lineTo(cx + ox - 18, cy + 12);
      ctx.lineTo(cx + ox + 18, cy + 12);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + ox, cy + 12, 18, 0, Math.PI);
      ctx.fill();
    });
    ctx.beginPath();
    ctx.arc(cx, cy - 66, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // 下方月桂飘带装饰
  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy + 115, 42, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();

  ctx.restore();

  // 外缘金色描边
  ctx.strokeStyle = '#f3d47d';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(14, 10);
  ctx.lineTo(w - 14, 10);
  ctx.lineTo(w - 14, h - 18);
  ctx.lineTo(w * 0.5, h - 98);
  ctx.lineTo(14, h - 18);
  ctx.closePath();
  ctx.stroke();

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/** 贴图③：四大魔导商铺专属鎏金木刻牌匾 */
function createShopSignTex(THREE, tracker, { title, subtitle, bgHex, borderHex, accentHex }) {
  const w = 512;
  const h = 160;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, bgHex);
  g.addColorStop(1, '#120f14');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 外框鎏金雕花边
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 9;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // 四角菱花钉
  [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]].forEach(([x, y]) => {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // 牌匾主副文字
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff8dc';
  ctx.font = 'bold 42px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText(title, w * 0.5, 68);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(`✦  ${subtitle}  ✦`, w * 0.5, 118);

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

/** 贴图⑤：王都商会告示栏泛黄羊皮悬赏单与物价表 */
function createNoticeBoardTex(THREE, tracker) {
  const w = 512;
  const h = 384;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 深胡桃木板底纹
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 28) {
    ctx.fillStyle = y % 56 === 0 ? 'rgba(255,220,180,0.05)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(0, y, w, 26);
    ctx.fillStyle = '#22140c';
    ctx.fillRect(0, y + 26, w, 2);
  }

  // 错落钉贴的 5 张泛黄羊皮通告
  const papers = [
    { x: 26, y: 28, pw: 148, ph: 170, rot: -0.04, tint: '#f6e7c1', seal: '#b91c1c', head: '魔晶行情' },
    { x: 186, y: 22, pw: 150, ph: 188, rot: 0.03, tint: '#fbf0d4', seal: '#1d4ed8', head: '星辰祭令' },
    { x: 348, y: 34, pw: 136, ph: 162, rot: -0.02, tint: '#f3dfb2', seal: '#b45309', head: '学院特惠' },
    { x: 48, y: 214, pw: 196, ph: 142, rot: 0.02, tint: '#efe0be', seal: '#991b1b', head: '北境商队' },
    { x: 266, y: 218, pw: 204, ph: 138, rot: -0.03, tint: '#f8ebd0', seal: '#047857', head: '悬赏通告' },
  ];

  papers.forEach((p) => {
    ctx.save();
    ctx.translate(p.x + p.pw * 0.5, p.y + p.ph * 0.5);
    ctx.rotate(p.rot);
    // 纸张投影
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(-p.pw * 0.5 + 5, -p.ph * 0.5 + 6, p.pw, p.ph);
    // 羊皮底
    ctx.fillStyle = p.tint;
    ctx.fillRect(-p.pw * 0.5, -p.ph * 0.5, p.pw, p.ph);
    ctx.strokeStyle = '#bfa26f';
    ctx.lineWidth = 2;
    ctx.strokeRect(-p.pw * 0.5 + 4, -p.ph * 0.5 + 4, p.pw - 8, p.ph - 8);

    // 标题
    ctx.fillStyle = '#3c2514';
    ctx.font = 'bold 20px "Microsoft YaHei", serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.head, 0, -p.ph * 0.5 + 32);

    // 模拟细密书信行
    ctx.fillStyle = 'rgba(68,46,28,0.52)';
    for (let ly = -p.ph * 0.5 + 50; ly < p.ph * 0.5 - 28; ly += 14) {
      const lw = p.pw * (0.58 + ((ly * 17) % 24) * 0.01);
      ctx.fillRect(-lw * 0.5, ly, lw, 4);
    }

    // 顶部铜钉 + 右下红蓝火漆印章
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(0, -p.ph * 0.5 + 10, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.seal;
    ctx.beginPath();
    ctx.arc(p.pw * 0.5 - 22, p.ph * 0.5 - 20, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  });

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

export function buildScene(THREE, ctx) {
  const { worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_market';

  // 统一动画更新池
  const updaters = [];

  /* --------------------------------------------------------------------------
   * 【阶段一：精制】石板主广场、商廊台基、双层哥特拱廊、凯旋双拱门与远景天际线
   * -------------------------------------------------------------------------- */

  // 1.1 王都精砌石板主广场（全套 PBR 法线 + 粗糙度贴图，支持雨天湿度反光增强）
  const cobbleSrc = worldTex?.wetCobble?.() || {};
  const cobbleMap = cloneSharedTex(THREE, tracker, cobbleSrc?.map, 18, 7, true);
  const cobbleRough = cloneSharedTex(THREE, tracker, cobbleSrc?.roughnessMap, 18, 7, false);
  const plazaFloorMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xd9e1ec,
    map: cobbleMap,
    roughnessMap: cobbleRough,
    roughness: 0.76,
    metalness: 0.06,
  }, 'cobble', 18, 7, { normalStrength: 0.92, useRoughness: false })));
  const plazaFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(76, 28)), plazaFloorMat);
  plazaFloor.rotation.x = -Math.PI * 0.5;
  plazaFloor.position.set(0, 0, -2.5);
  plazaFloor.receiveShadow = true;
  group.add(plazaFloor);

  // 1.2 中央八角星辉大理石镶嵌纹章地砖（位于步行主道中央）
  const medallionTex = createMarketMedallionTex(THREE, tracker);
  const medallionMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: medallionTex,
    transparent: true,
    roughness: 0.44,
    metalness: 0.14,
  }, 'marble', 2, 2, { normalStrength: 0.35 })));
  const medallionDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(3.2, 48)), medallionMat);
  medallionDisc.rotation.x = -Math.PI * 0.5;
  medallionDisc.position.set(0, 0.014, 0.05);
  medallionDisc.receiveShadow = true;
  group.add(medallionDisc);

  // 1.3 东西主干道花岗岩镶边道牙与北侧商业抬高台基
  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xdce4f0,
    roughness: 0.62,
    metalness: 0.08,
  }, 'ashlar', 3, 1.5, { normalStrength: 0.55 })));
  const darkTrimMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x8a97ab,
    roughness: 0.72,
    metalness: 0.08,
  }, 'ashlar', 4, 2, { normalStrength: 0.78 })));

  // 南侧主道边缘镶石
  const southCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(56, 0.14, 0.45)), trimStoneMat);
  southCurb.position.set(0, 0.07, 3.25);
  southCurb.receiveShadow = true;
  group.add(southCurb);

  // 北侧商业走廊微微抬升石阶（左右翼，中央凯旋拱门处留空畅通）
  [-14.2, 14.2].forEach((cx) => {
    const plat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.6, 0.12, 7.2)), darkTrimMat);
    plat.position.set(cx, 0.06, -6.3);
    plat.receiveShadow = true;
    group.add(plat);

    const edge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.6, 0.14, 0.32)), trimStoneMat);
    edge.position.set(cx, 0.07, -2.72);
    edge.receiveShadow = true;
    group.add(edge);
  });

  // 1.4 共用高质量建筑 PBR 材质（使用安全克隆纹理与可选链法线/粗糙度贴图）
  const warmStoneMap = cloneSharedTex(THREE, tracker, worldTex?.stoneWall?.('warm'), 4, 2, true);
  const warmStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xf4ead9,
    map: warmStoneMap,
    roughness: 0.74,
    metalness: 0.05,
  }, 'ashlar', 4, 2, { normalStrength: 0.78 })));

  const porcelainStoneMap = cloneSharedTex(THREE, tracker, worldTex?.stoneWall?.('porcelain'), 3, 2, true);
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xedf2fa,
    map: porcelainStoneMap,
    roughness: 0.58,
    metalness: 0.08,
  }, 'marble', 3, 2, { normalStrength: 0.48 })));

  const rusticPlinthMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x9aa6b8,
    map: cloneSharedTex(THREE, tracker, worldTex?.stoneWall?.('dark'), 5, 1.2, true),
    roughness: 0.76,
    metalness: 0.08,
  }, 'ashlar', 5, 1.2, { normalStrength: 0.95 })));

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
  }, 'ashlar', 2, 2, { normalStrength: 0.26, useRoughness: false })));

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

  const shopWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(true),
    emissiveMap: worldTex?.windowPanes?.(true),
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 0.75,
    roughness: 0.18,
    metalness: 0.12,
  }));

  const coldWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(false),
    emissiveMap: worldTex?.windowPanes?.(false),
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.48,
    roughness: 0.16,
    metalness: 0.12,
  }));

  // 1.5 连绵双层哥特石拱廊 + 阿尔萨斯半木构精雕商楼（左翼 x: -23.2 ~ -4.8，右翼 x: +4.8 ~ +23.2）
  const bannerTex0 = createGuildBannerTex(THREE, tracker, 0);
  const bannerTex1 = createGuildBannerTex(THREE, tracker, 1);
  const hangingBanners = [];

  /** 建筑构件①：立体楔形石拱券 + 凸出雕花拱心石（用于商廊拱门与中央凯旋双拱门） */
  function buildStoneVoussoirArch({
    radius = 2.02,
    depth = 0.58,
    voussoirCount = 11,
    archThick = 0.34,
    mat = porcelainMat,
    keystoneMat = goldMat,
    withGoldInner = false,
  }) {
    const ag = new THREE.Group();
    const safeCnt = Math.max(5, voussoirCount | 1); // 保证奇数以便正中放置拱心石
    const midIdx = (safeCnt - 1) * 0.5;
    const step = Math.PI / safeCnt;
    const segW = Math.max(0.14, (radius * step) * 0.94);

    // 内侧退进石券肋圈（增强拱洞厚度与阴影纵深）
    const intrados = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius - archThick * 0.34, Math.max(0.08, archThick * 0.34), 10, 28, Math.PI)),
      mat
    );
    ag.add(intrados);

    if (withGoldInner) {
      const goldTrim = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(radius - archThick * 0.56, 0.055, 8, 28, Math.PI)),
        goldMat
      );
      goldTrim.position.z = depth * 0.36;
      ag.add(goldTrim);
    }

    // 逐块楔形立体拱券石（正中为大型凸雕拱心石）
    for (let k = 0; k < safeCnt; k++) {
      const ang = (k + 0.5) * step;
      const isKeystone = k === midIdx;
      const radOut = isKeystone ? archThick * 1.48 : archThick * (k % 2 === 0 ? 1.06 : 0.94);
      const blkW = isKeystone ? segW * 1.28 : segW;
      const blkD = isKeystone ? depth + 0.16 : depth + (k % 2 === 0 ? 0.05 : 0.0);
      const vGeo = tracker.geo(new THREE.BoxGeometry(blkW, radOut, blkD));
      const vMesh = new THREE.Mesh(vGeo, isKeystone ? mat : mat);
      const rMid = radius + (isKeystone ? archThick * 0.16 : 0);
      vMesh.position.set(Math.cos(ang) * rMid, Math.sin(ang) * rMid, isKeystone ? 0.05 : 0);
      vMesh.rotation.z = ang - Math.PI * 0.5;
      vMesh.castShadow = true;
      ag.add(vMesh);

      if (isKeystone) {
        // 拱心石正面鎏金纹章浮雕与斜切冠帽
        const keyCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(blkW * 1.18, 0.12, blkD + 0.06)), keystoneMat);
        keyCap.position.set(0, radius + radOut * 0.56 + 0.04, 0.06);
        const keyBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(Math.min(0.2, blkW * 0.34), 0)), keystoneMat);
        keyBoss.position.set(0, radius + archThick * 0.18, blkD * 0.5 + 0.06);
        keyBoss.scale.set(0.85, 1.18, 0.45);
        ag.add(keyCap, keyBoss);
      }
    }

    // 左右起拱石帽（Impost springer blocks）
    [-radius, radius].forEach((sx) => {
      const imp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(archThick * 1.35, 0.18, depth + 0.14)), mat);
      imp.position.set(sx, -0.06, 0.02);
      ag.add(imp);
    });

    return ag;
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

    // 4. 窗台橡木花槽与垂翠微花
    if (hasFlowerBox) {
      const fb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.86, 0.2, 0.22)), oakMat);
      fb.position.set(0, -height * 0.5 + 0.08, frameDepth + 0.14);
      const leafM = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x225a46, roughness: 0.82 }));
      const bloomM = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x1d4ed8, emissiveIntensity: 0.22, roughness: 0.55 }));
      const bush = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.78, 0.14, 0.16)), leafM);
      bush.position.set(0, -height * 0.5 + 0.22, frameDepth + 0.14);
      wg.add(fb, bush);
      for (let f = -2; f <= 2; f++) {
        const bl = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), bloomM);
        bl.position.set(f * (width * 0.16), -height * 0.5 + 0.31, frameDepth + 0.16);
        wg.add(bl);
      }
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

  function buildGothicArcadeWing(startX, bayCount, bayWidth) {
    const wing = new THREE.Group();
    const totalW = bayCount * bayWidth;
    const centerX = startX + totalW * 0.5;
    const isEastWing = startX > 0;

    // 一层退进式商铺背墙 + 连续厚重石材勒脚（Rusticated Stone Plinth）
    const lowerBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, 4.4, 0.6)), warmStoneMat);
    lowerBack.position.set(centerX, 2.28, -9.3);
    lowerBack.receiveShadow = true;
    const backPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.25, 0.88, 0.86)), rusticPlinthMat);
    backPlinth.position.set(centerX, 0.48, -9.24);
    backPlinth.receiveShadow = true;
    const backWaterTable = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.34, 0.12, 0.96)), porcelainMat);
    backWaterTable.position.set(centerX, 0.95, -9.22);
    wing.add(lowerBack, backPlinth, backWaterTable);

    // 二层宏伟阿尔萨斯半木构 + 石砌交替外立面（含微挑出托檐层次）
    const upperWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, 3.85, 2.65)), alsacePlasterMat);
    upperWall.position.set(centerX, 6.45, -8.25);
    upperWall.castShadow = true;
    upperWall.receiveShadow = true;
    wing.add(upperWall);

    // 商廊一层与二层雕花水平檐口线脚 + 半木构外露挑梁（Bressummer）
    const corniceMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.5, 0.32, 3.12)), porcelainMat);
    corniceMid.position.set(centerX, 4.5, -8.14);
    const bressummer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.42, 0.2, 0.26)), darkOakMat);
    bressummer.position.set(centerX, 4.74, -6.82);
    const upperGirt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.36, 0.16, 0.2)), darkOakMat);
    upperGirt.position.set(centerX, 8.22, -6.88);
    const corniceTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.72, 0.34, 3.36)), porcelainMat);
    corniceTop.position.set(centerX, 8.44, -8.12);
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.45, 0.08, 3.16)), goldMat);
    goldBand.position.set(centerX, 4.66, -8.14);
    wing.add(corniceMid, bressummer, upperGirt, corniceTop, goldBand);

    // 斜坡石板瓦屋顶（严格按 0.72 rad 坡角精密对接山墙封堵壁，零漏缝！）
    const roofPitch = 0.72;
    const halfRun = 2.02;
    const roofRise = halfRun * Math.tan(roofPitch);
    const slopeLen = Math.hypot(halfRun, roofRise) + 0.16;
    const eavesY = 8.56;
    const ridgeY = eavesY + roofRise;

    const slopeGeo = tracker.geo(new THREE.BoxGeometry(totalW + 0.78, 0.16, slopeLen));
    const frontSlope = new THREE.Mesh(slopeGeo, slateRoofMat);
    frontSlope.position.set(centerX, eavesY + roofRise * 0.5, -8.25 + halfRun * 0.5);
    frontSlope.rotation.x = roofPitch;
    frontSlope.castShadow = true;
    const backSlope = new THREE.Mesh(slopeGeo, slateRoofMat);
    backSlope.position.set(centerX, eavesY + roofRise * 0.5, -8.25 - halfRun * 0.5);
    backSlope.rotation.x = -roofPitch;
    wing.add(frontSlope, backSlope);

    // 外露屋檐椽头（沿前檐每 0.48m 排布倾斜木雕椽头 + 铜质排水檐沟）
    const rafterCount = Math.max(8, Math.floor(totalW / 0.48));
    const rafterGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.14, 0.76));
    const rafterInst = new THREE.InstancedMesh(rafterGeo, darkOakMat, rafterCount + 1);
    const rDummy = new THREE.Object3D();
    for (let r = 0; r <= rafterCount; r++) {
      const rx = startX - 0.12 + (r / rafterCount) * (totalW + 0.24);
      rDummy.position.set(rx, eavesY + 0.22, -8.25 + halfRun - 0.34);
      rDummy.rotation.set(roofPitch, 0, 0);
      rDummy.updateMatrix();
      rafterInst.setMatrixAt(r, rDummy.matrix);
    }
    rafterInst.instanceMatrix.needsUpdate = true;
    wing.add(rafterInst);

    // 檐口青铜排水槽（配挂钩）
    const gutter = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.085, 0.085, totalW + 0.76, 8, 1, true, 0, Math.PI)),
      copperGutterMat
    );
    gutter.rotation.z = Math.PI * 0.5;
    gutter.rotation.x = Math.PI;
    gutter.position.set(centerX, eavesY - 0.04, -8.25 + halfRun + 0.04);
    wing.add(gutter);

    // 商廊两翼两端【完整三角形山墙封堵壁】（配半木构斜撑与封檐板，严密封堵零透光）
    const endGableHalf = halfRun - 0.08;
    const endGableShape = new THREE.Shape();
    endGableShape.moveTo(-endGableHalf, 0);
    endGableShape.lineTo(endGableHalf, 0);
    endGableShape.lineTo(0, roofRise - 0.04);
    endGableShape.closePath();
    const endGableGeo = tracker.geo(new THREE.ExtrudeGeometry(endGableShape, { depth: 0.34, bevelEnabled: false }));
    [startX - 0.18, startX + totalW - 0.16].forEach((gx, idx) => {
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

      // 端墙转角交替石隅石（Quoins）
      for (let q = 0; q < 7; q++) {
        const qz = q % 2 === 0 ? 0.52 : 0.34;
        const quoin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.42, qz)), porcelainMat);
        quoin.position.set(idx === 0 ? startX - 0.06 : startX + totalW + 0.06, 4.92 + q * 0.48, -6.92);
        wing.add(quoin);
      }
    });

    // 屋脊金色装饰嵴线与两侧屋脊饰球
    const ridge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.82, 0.2, 0.22)), goldMat);
    ridge.position.set(centerX, ridgeY + 0.06, -8.25);
    wing.add(ridge);

    // 逐跨构建石材勒脚墩柱、立体石拱券+拱心石、半木构斜撑、深凹木格百叶窗、面街三角山墙与老虎窗
    for (let i = 0; i <= bayCount; i++) {
      const px = startX + i * bayWidth;

      // 厚重哥特方形石柱 + 阶梯石材勒脚 + 隅石装饰 + 雕花柱头
      const plinthLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.54, 0.92)), rusticPlinthMat);
      plinthLower.position.set(px, 0.28, -6.82);
      const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.16, 0.84)), porcelainMat);
      plinthCap.position.set(px, 0.62, -6.82);
      const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 3.55, 0.56)), porcelainMat);
      shaft.position.set(px, 2.46, -6.82);
      shaft.castShadow = true;
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.8, 0.32, 0.8)), porcelainMat);
      cap.position.set(px, 4.28, -6.82);
      // 半木构挑檐木雕斜托架（支撑二层出挑过梁）
      const corbelWood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.42, 0.36)), darkOakMat);
      corbelWood.position.set(px, 4.54, -6.58);
      corbelWood.rotation.x = 0.28;
      wing.add(plinthLower, plinthCap, shaft, cap, corbelWood);

      // 二层粗壮竖向半木构立柱 + 顶部木雕雀替斜撑
      const upperPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 3.68, 0.22)), darkOakMat);
      upperPost.position.set(px, 6.45, -6.86);
      wing.add(upperPost);

      // 屋檐顶冠石尖顶小塔
      const pinnacle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 1.25, 6)), porcelainMat);
      pinnacle.position.set(px, 9.22, -6.76);
      const fin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.085, 8, 8)), goldMat);
      fin.position.set(px, 9.92, -6.76);
      wing.add(pinnacle, fin);

      if (i < bayCount) {
        const bx = px + bayWidth * 0.5;

        // 一层【立体石拱券 + 凸雕拱心石】
        const arcadeArch = buildStoneVoussoirArch({
          radius: bayWidth * 0.43,
          depth: 0.54,
          voussoirCount: 11,
          archThick: 0.3,
          mat: porcelainMat,
          keystoneMat: goldMat,
          withGoldInner: true,
        });
        arcadeArch.position.set(bx, 2.74, -6.82);
        wing.add(arcadeArch);

        // 拱廊内退进式暖光木格橱窗
        const shopRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bayWidth * 0.66, 2.42, 0.18)), recessShadowMat);
        shopRecess.position.set(bx, 2.02, -9.04);
        const shopWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bayWidth * 0.6, 2.28)), shopWinMat);
        shopWin.position.set(bx, 2.02, -8.94);
        const shopFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bayWidth * 0.72, 0.22, 0.28)), darkOakMat);
        shopFrame.position.set(bx, 3.24, -8.9);
        const shopSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bayWidth * 0.7, 0.14, 0.3)), porcelainMat);
        shopSill.position.set(bx, 0.88, -8.9);
        // 橱窗十字木格棂
        for (let m = -1; m <= 1; m++) {
          const mv = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 2.26, 0.06)), darkOakMat);
          mv.position.set(bx + m * (bayWidth * 0.18), 2.02, -8.91);
          wing.add(mv);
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

        const balconyFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.16, 0.72)), porcelainMat);
        balconyFloor.position.set(bx, 4.92, -6.58);
        const balconyRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.12, 0.14)), porcelainMat);
        balconyRail.position.set(bx, 5.62, -6.28);
        wing.add(balconyFloor, balconyRail);

        // 阳台石栏杆立柱群（5 根雕花小瓶柱）
        for (let b = -2; b <= 2; b++) {
          const bal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.068, 0.62, 8)), porcelainMat);
          bal.position.set(bx + b * 0.48, 5.28, -6.28);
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

        // 悬垂王都金蓝皇家商会燕尾锦旗（悬挂在商廊每跨正中偏上）
        const bPivot = new THREE.Group();
        bPivot.position.set(bx, 4.54, -6.48);
        const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 6)), goldMat);
        pole.rotation.z = Math.PI * 0.5;
        bPivot.add(pole);

        const bTex = ((i + (isEastWing ? 1 : 0)) % 2 === 0) ? bannerTex0 : bannerTex1;
        const bMat = tracker.mat(new THREE.MeshStandardMaterial({
          map: bTex,
          transparent: true,
          alphaTest: 0.15,
          side: THREE.DoubleSide,
          roughness: 0.65,
          metalness: 0.12,
        }));
        const bCloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.06, 2.02, 4, 8)), bMat);
        bCloth.position.y = -1.04;
        bPivot.add(bCloth);
        wing.add(bPivot);
        hangingBanners.push({ pivot: bPivot, phase: bx * 0.45 });
      }
    }

    return wing;
  }

  group.add(buildGothicArcadeWing(-23.2, 4, 4.6));
  group.add(buildGothicArcadeWing(4.8, 4, 4.6));

  // 1.6 中央气宇轩昂的【王都凯旋双拱门】（x: 0, z: -6.65，立体双层石拱券 + 巨型拱心石 + 桶形拱肋）
  const triumphArch = new THREE.Group();
  triumphArch.position.set(0, 0, -6.65);

  // 左右主巨型墩柱（留出 4.4m 宽宏伟穿廊门洞，加装阶梯石材勒脚与交替石隅石）
  [-3.25, 3.25].forEach((px) => {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 7.6, 2.5)), porcelainMat);
    pier.position.set(px, 3.8, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    const baseLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.56, 2.94)), rusticPlinthMat);
    baseLower.position.set(px, 0.28, 0);
    const baseUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.4, 0.28, 2.76)), porcelainMat);
    baseUpper.position.set(px, 0.7, 0);
    triumphArch.add(pier, baseLower, baseUpper);

    // 巨墩转角交替石隅石
    [-1.08, 1.08].forEach((qx) => {
      for (let q = 0; q < 10; q++) {
        const bw = q % 2 === 0 ? 0.34 : 0.22;
        const quoin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.46, 0.34)), trimStoneMat);
        quoin.position.set(px + qx, 1.15 + q * 0.62, 1.16);
        triumphArch.add(quoin);
      }
    });

    // 每座巨墩前立一对科林斯式圆柱（含雕花柱础与鎏金柱头）
    [-0.68, 0.68].forEach((cx) => {
      const colBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.32, 0.34, 12)), porcelainMat);
      colBase.position.set(px + cx, 0.92, 1.34);
      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.2, 0.24, 5.55, 12)), porcelainMat);
      col.position.set(px + cx, 3.76, 1.34);
      const colCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.32, 0.58)), goldMat);
      colCap.position.set(px + cx, 6.62, 1.34);
      triumphArch.add(colBase, col, colCap);
    });

    // 墩柱深凹尖拱壁龛 + 立体拱券石框与彩窗
    const nicheBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 2.34, 0.2)), recessShadowMat);
    nicheBack.position.set(px, 3.85, 1.18);
    const nicheWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.86, 2.18)), coldWinMat);
    nicheWin.position.set(px, 3.85, 1.29);
    const nicheSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.16, 0.32)), porcelainMat);
    nicheSill.position.set(px, 2.68, 1.34);
    const nicheArch = buildStoneVoussoirArch({
      radius: 0.46,
      depth: 0.22,
      voussoirCount: 7,
      archThick: 0.14,
      mat: porcelainMat,
      keystoneMat: goldMat,
      withGoldInner: true,
    });
    nicheArch.position.set(px, 4.92, 1.3);
    triumphArch.add(nicheBack, nicheWin, nicheSill, nicheArch);
  });

  // 中央凯旋门【前后双层立体石拱券 + 巨型王都拱心石 + 穿廊桶形石拱肋】
  const archSpanTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.0, 2.65, 2.68)), porcelainMat);
  archSpanTop.position.set(0, 8.75, 0);
  archSpanTop.castShadow = true;

  const frontMainVoussoir = buildStoneVoussoirArch({
    radius: 2.32,
    depth: 0.62,
    voussoirCount: 15,
    archThick: 0.44,
    mat: porcelainMat,
    keystoneMat: goldMat,
    withGoldInner: true,
  });
  frontMainVoussoir.position.set(0, 5.18, 1.14);

  const rearMainVoussoir = buildStoneVoussoirArch({
    radius: 2.32,
    depth: 0.56,
    voussoirCount: 13,
    archThick: 0.38,
    mat: porcelainMat,
    keystoneMat: goldMat,
    withGoldInner: false,
  });
  rearMainVoussoir.position.set(0, 5.18, -1.1);

  // 穿廊内部 3 道石雕拱顶横肋（增加穿洞立体结构感）
  [-0.55, 0.0, 0.55].forEach((rz) => {
    const vaultRib = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(2.22, 0.14, 8, 28, Math.PI)),
      trimStoneMat
    );
    vaultRib.position.set(0, 5.18, rz);
    triumphArch.add(vaultRib);
  });

  const archCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.65, 0.45, 3.18)), porcelainMat);
  archCornice.position.set(0, 10.18, 0);
  // 檐口下方齿饰线脚（Dentil Moulding）
  for (let d = -10; d <= 10; d++) {
    const dentil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.18, 0.24)), trimStoneMat);
    dentil.position.set(d * 0.43, 9.88, 1.44);
    triumphArch.add(dentil);
  }
  triumphArch.add(archSpanTop, frontMainVoussoir, rearMainVoussoir, archCornice);

  // 拱门顶冠大型镀金太阳八芒星徽（带动态柔和星辉光晕）
  const sunCrestGroup = new THREE.Group();
  sunCrestGroup.position.set(0, 8.85, 1.46);
  const crestRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.82, 0.09, 10, 28)), goldMat);
  const crestCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xffcf5c),
    emissiveIntensity: 1.4,
    roughness: 0.18,
    metalness: 0.4,
  }));
  const crestCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 1)), crestCoreMat);
  sunCrestGroup.add(crestRing, crestCore);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ray = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, i % 2 === 0 ? 0.78 : 0.56, 4)), goldMat);
    ray.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0);
    ray.rotation.z = a - Math.PI * 0.5;
    sunCrestGroup.add(ray);
  }
  const crestHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.(),
    color: 0xffd670,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crestHalo = new THREE.Sprite(crestHaloMat);
  crestHalo.scale.set(3.2, 3.2, 1);
  sunCrestGroup.add(crestHalo);
  triumphArch.add(sunCrestGroup);

  // 凯旋门顶冠三座哥特蓝瓦尖顶塔（带石鼓座与鎏金脊线）
  [[-3.2, 11.45, 0.74, 2.35], [0, 12.15, 1.12, 3.45], [3.2, 11.45, 0.74, 2.35]].forEach(([tx, ty, r, h]) => {
    const drum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r * 0.88, r * 0.94, 0.42, 6)), porcelainMat);
    drum.position.set(tx, ty - h * 0.5 - 0.16, 0);
    const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(r, h, 6)), slateRoofMat);
    spire.position.set(tx, ty, 0);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 8, 8)), goldMat);
    finial.position.set(tx, ty + h * 0.5 + 0.12, 0);
    triumphArch.add(drum, spire, finial);
  });

  // 凯旋拱门主暖光 PointLight #1（严格预算内）
  const archLight = new THREE.PointLight(0xffd28a, 2.6, 17, 1.6);
  archLight.position.set(0, 5.1, 1.6);
  triumphArch.add(archLight);
  group.add(triumphArch);

  // 1.7 凯旋拱门后方穿廊透视：遥望星辰祭夜市暖金灯海与远方皇宫尖塔剪影
  const vistaLanternMats = [];
  for (let i = 0; i < 16; i++) {
    const vx = -3.8 + (i % 8) * 1.08 + (i >= 8 ? 0.35 : 0);
    const vy = 2.6 + Math.sin(i * 1.3) * 0.9 + (i >= 8 ? 1.5 : 0);
    const vz = -10.5 - (i >= 8 ? 4.4 : 1.4) - (i % 3) * 0.8;
    const lm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: i % 3 === 0 ? 0xf9a8d4 : 0xffd27d,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(lm);
    sp.position.set(vx, vy, vz);
    sp.scale.set(1.35, 1.35, 1);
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

  // 1.8 东西两端城门石坊与学院大道牌柱（界定市场边界并呼应左右出口）
  [-22.6, 22.6].forEach((gx) => {
    const isEast = gx > 0;
    const gatePost = new THREE.Group();
    gatePost.position.set(gx, 0, -2.5);
    const pCol = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 4.8, 0.88)), porcelainMat);
    pCol.position.y = 2.4;
    const pCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.68, 1.15, 4)), slateRoofMat);
    pCap.rotation.y = Math.PI * 0.25;
    pCap.position.y = 5.38;
    const emblem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), goldMat);
    emblem.position.y = 6.18;
    gatePost.add(pCol, pCap, emblem);

    // 侧面路标指示牌
    const signBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.42, 1.35)), isEast ? porcelainMat : oakMat);
    signBoard.position.set(isEast ? -0.46 : 0.46, 3.2, 0.55);
    gatePost.add(signBoard);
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
      const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.22, 0.24)), rusticPlinthMat);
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

    // 4. 顶部复古木刻鎏金招牌（带锻铁卷草支架）
    const signBacking = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.8, 0.12)), darkOakMat);
    signBacking.position.set(0, 3.88, 0.42);
    const signTopTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.1, 0.18)), goldMat);
    signTopTrim.position.set(0, 4.3, 0.42);
    [-1.12, 1.12].forEach((sx) => {
      const sPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.032, 0.56, 6)), darkIronMat);
      sPost.position.set(sx, 3.46, 0.42);
      sg.add(sPost);
    });
    const signFace = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(2.44, 0.7)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: new THREE.Color(0xfff1d0),
        emissiveIntensity: 0.32,
        roughness: 0.45,
      }))
    );
    signFace.position.set(0, 3.88, 0.49);
    sg.add(signBacking, signTopTrim, signFace);

    return { group: sg, awningMat };
  }

  const stallAwningMats = [];

  /* --------------------------------------------------------------------------
   * 摊位①：冰晶原矿鉴宝摊（左中 x: -11.5, z: -3.35）—— 创意亮点①载体
   * -------------------------------------------------------------------------- */
  const crystalStall = createStallFrame({
    width: 4.3,
    depth: 2.0,
    awningTex: createAwningStripeTex(THREE, tracker, '#1d4ed8', '#f1f5f9', '#60a5fa'),
    signTex: createShopSignTex(THREE, tracker, {
      title: '王都魔晶鉴宝行',
      subtitle: 'PURE CRYSTAL APPRAISAL',
      bgHex: '#0f274c',
      borderHex: '#7dd3fc',
      accentHex: '#bae6fd',
    }),
  });
  crystalStall.group.position.set(-11.5, 0.08, -3.35);
  stallAwningMats.push(crystalStall.awningMat);

  // 鉴宝台中央八角黄铜底座与可悬浮鉴定的主冰晶原矿簇
  const appraisalPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.66, 0.18, 8)), bronzeMat);
  appraisalPedestal.position.set(0, 1.26, 0.2);
  const velvetPad = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.46, 0.48, 0.06, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.88 }))
  );
  velvetPad.position.set(0, 1.38, 0.2);
  crystalStall.group.add(appraisalPedestal, velvetPad);

  // 悬浮冰晶主簇（由微交互触发悬浮自转 + 绽放七彩棱光！）
  const mainCrystal = H.createCrystalCluster(tracker, {
    scale: 0.62,
    color: 0x93c5fd,
    emissive: 0x0ea5e9,
  });
  const crystalBaseY = 1.42;
  mainCrystal.group.position.set(0, crystalBaseY, 0.2);
  crystalStall.group.add(mainCrystal.group);

  // 环绕原矿的精密黄铜魔导校准双环（常驻缓转，鉴定时高速星轨旋舞）
  const gimbalGroup = new THREE.Group();
  gimbalGroup.position.set(0, crystalBaseY + 0.56, 0.2);
  const gimbalOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.018, 8, 32)), goldMat);
  gimbalOuter.rotation.x = 0.52;
  const gimbalInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.014, 8, 28)), goldMat);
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

  // 鉴宝台左翼：紫晶与冰蓝原矿展示盘 + 黄铜双盘天平
  const amethystCluster = H.createCrystalCluster(tracker, { scale: 0.34, color: 0xc4b5fd, emissive: 0x7c3aed });
  amethystCluster.group.position.set(-1.38, 1.2, 0.25);
  const aquaCluster = H.createCrystalCluster(tracker, { scale: 0.3, color: 0x67e8f9, emissive: 0x0891b2 });
  aquaCluster.group.position.set(-1.68, 1.2, -0.08);
  crystalStall.group.add(amethystCluster.group, aquaCluster.group);

  // 精致黄铜天平
  const scaleGroup = new THREE.Group();
  scaleGroup.position.set(-0.92, 1.18, 0.35);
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

  // 鉴宝台右翼：黄铜聚焦棱镜支架 + 3 尊透明水晶钟罩样本瓶 + 铁箍橡木碎晶桶
  const prismStand = new THREE.Group();
  prismStand.position.set(1.25, 1.18, 0.22);
  const standFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.15, 0.08, 12)), bronzeMat);
  standFoot.position.y = 0.04;
  const standStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.075, 0.6, 10)), bronzeMat);
  standStem.position.y = 0.32;
  const lensCradle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.022, 8, 22)), goldMat);
  lensCradle.position.y = 0.74;
  const focusLens = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.22, 0)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.85,
    }))
  );
  focusLens.position.y = 0.74;
  prismStand.add(standFoot, standStem, lensCradle, focusLens);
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
    { x: 1.68, z: -0.04, col: 0x7dd3fc, em: 0x0284c7 },
    { x: 0.82, z: -0.22, col: 0xd8b4fe, em: 0x7c3aed },
    { x: -1.68, z: 0.38, col: 0xfde68a, em: 0xd97706 },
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

  const oreBarrel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.32, 0.78, 14)), darkOakMat);
  oreBarrel.position.set(2.55, 0.42, 0.25);
  [0.2, 0.62].forEach((hy) => {
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.02, 6, 16)), darkIronMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.set(2.55, hy, 0.25);
    crystalStall.group.add(hoop);
  });
  const barrelCrystal = H.createCrystalCluster(tracker, { scale: 0.36, color: 0x7dd3fc, emissive: 0x0284c7 });
  barrelCrystal.group.position.set(2.55, 0.82, 0.25);
  crystalStall.group.add(oreBarrel, barrelCrystal.group);

  // 鉴宝台冷蓝动态聚光 PointLight #2（严格预算内）
  const crystalLight = new THREE.PointLight(0x38bdf8, 1.4, 10, 1.7);
  crystalLight.position.set(0, 2.75, 0.7);
  crystalStall.group.add(crystalLight);

  group.add(crystalStall.group);

  /* --------------------------------------------------------------------------
   * 摊位②：炼金药剂霓虹调和铺（右中 x: 11.2, z: -3.35）—— 创意亮点②载体
   * -------------------------------------------------------------------------- */
  const alchemyStall = createStallFrame({
    width: 4.3,
    depth: 2.0,
    awningTex: createAwningStripeTex(THREE, tracker, '#7f1d3a', '#f7e4b4', '#f59e0b'),
    signTex: createShopSignTex(THREE, tracker, {
      title: '星露炼金坊',
      subtitle: 'STARDEW ALCHEMY STUDIO',
      bgHex: '#3b0f26',
      borderHex: '#f59e0b',
      accentHex: '#e9d5ff',
    }),
    woodMat: darkOakMat,
  });
  alchemyStall.group.position.set(11.2, 0.08, -3.35);
  stallAwningMats.push(alchemyStall.awningMat);

  // 后侧【精雕三层炼金药水架 + 24 支多廓形 LatheGeometry 水晶药剂瓶】（零方块/球积木！）
  const potionPalette = [0xf43f5e, 0x38bdf8, 0x10b981, 0xa855f7, 0xf59e0b, 0xec4899, 0x22d3ee];
  const shelfPotionMats = [];
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb48a5a, roughness: 0.88 }));
  const labelPaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7e7c0, roughness: 0.85 }));

  // 雕花深橡木药水展架两侧雕花立柱、背板与顶部弧形眉饰
  [-1.94, 1.94].forEach((sx) => {
    const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 1.62, 0.56)), darkOakMat);
    cheek.position.set(sx, 1.92, -0.72);
    const finKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 8, 8)), goldMat);
    finKnob.position.set(sx, 2.76, -0.72);
    alchemyStall.group.add(cheek, finKnob);
  });
  const rackCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.08, 0.12, 0.58)), darkOakMat);
  rackCrown.position.set(0, 2.74, -0.72);
  const rackBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.86, 1.56, 0.06)), darkOakMat);
  rackBack.position.set(0, 1.92, -0.96);
  alchemyStall.group.add(rackCrown, rackBack);

  // 3 种精致 LatheGeometry 水晶药剂瓶廓形（泪滴魔瓶 / 双耳细颈安瓿 / 宽肩菱形炼金烧瓶）
  const bottleGeos = [
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, 0.0), new THREE.Vector2(0.075, 0.01), new THREE.Vector2(0.108, 0.07),
      new THREE.Vector2(0.104, 0.145), new THREE.Vector2(0.062, 0.21), new THREE.Vector2(0.032, 0.26),
      new THREE.Vector2(0.03, 0.32), new THREE.Vector2(0.048, 0.345), new THREE.Vector2(0.032, 0.355),
    ], 12)),
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, 0.0), new THREE.Vector2(0.064, 0.01), new THREE.Vector2(0.052, 0.05),
      new THREE.Vector2(0.098, 0.13), new THREE.Vector2(0.088, 0.21), new THREE.Vector2(0.036, 0.255),
      new THREE.Vector2(0.034, 0.31), new THREE.Vector2(0.052, 0.33), new THREE.Vector2(0.034, 0.34),
    ], 10)),
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, 0.0), new THREE.Vector2(0.088, 0.015), new THREE.Vector2(0.115, 0.095),
      new THREE.Vector2(0.082, 0.18), new THREE.Vector2(0.034, 0.235), new THREE.Vector2(0.034, 0.295),
      new THREE.Vector2(0.05, 0.315), new THREE.Vector2(0.032, 0.325),
    ], 8)),
  ];
  const neckRingGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.009, 6, 12));
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.025, 0.055, 8));

  for (let tier = 0; tier < 3; tier++) {
    const sy = 1.38 + tier * 0.44;
    const sz = -0.58 - tier * 0.12;
    const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.86, 0.06, 0.36)), oakMat);
    plank.position.set(0, sy, sz);
    // 每层前方细黄铜防滑护栏杆与支撑柱
    const guardRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 3.82, 6)), goldMat);
    guardRod.rotation.z = Math.PI * 0.5;
    guardRod.position.set(0, sy + 0.1, sz + 0.16);
    alchemyStall.group.add(plank, guardRod);

    for (let b = 0; b < 8; b++) {
      const bx = -1.62 + b * 0.46;
      const colHex = potionPalette[(b + tier * 3) % potionPalette.length];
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
      const bMesh = new THREE.Mesh(bottleGeos[(b + tier) % bottleGeos.length], pm);
      bMesh.position.set(bx, sy + 0.03, sz + 0.01);
      const collar = new THREE.Mesh(neckRingGeo, goldMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(bx, sy + 0.28, sz + 0.01);
      const label = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.094, 0.094, 0.055, 8, 1, true, -0.7, 1.4)), labelPaperMat);
      label.position.set(bx, sy + 0.15, sz + 0.02);
      const cork = new THREE.Mesh(corkGeo, corkMat);
      cork.position.set(bx, sy + 0.38, sz + 0.01);
      alchemyStall.group.add(bMesh, collar, label, cork);
      shelfPotionMats.push({ mat: pm, phase: b * 0.55 + tier * 1.1 });
    }
  }

  // 右侧黄铜螺旋长颈蒸馏器 + 冷却铜蛇管 + 小型药臼
  const alembicGroup = new THREE.Group();
  alembicGroup.position.set(1.52, 1.2, 0.25);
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

  group.add(alchemyStall.group);

  /* --------------------------------------------------------------------------
   * 摊位③：精灵织锦与魔纹布匹摊（西侧 x: -17.2, z: -3.45）
   * -------------------------------------------------------------------------- */
  const silkStall = createStallFrame({
    width: 3.9,
    depth: 1.9,
    awningTex: createAwningStripeTex(THREE, tracker, '#0f766e', '#fef3c7', '#fbbf24'),
    signTex: createShopSignTex(THREE, tracker, {
      title: '月织精灵锦缎',
      subtitle: 'ELVEN SILK & TAPESTRY',
      bgHex: '#0d3b38',
      borderHex: '#fcd34d',
      accentHex: '#a7f3d0',
    }),
  });
  silkStall.group.position.set(-17.2, 0.08, -3.45);
  stallAwningMats.push(silkStall.awningMat);

  // 9 卷彩色丝绸布卷斜立陈列（绯红、星蓝、月白、鎏金、松石绿、薰衣草紫）
  const silkColors = [0xdc2626, 0x2563eb, 0xf1f5f9, 0xeab308, 0x0d9488, 0x8b5cf6, 0xf43f5e, 0x38bdf8, 0xfde68a];
  const boltGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.92, 12));
  const tieGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.018, 6, 16));
  silkColors.forEach((hex, idx) => {
    const bm = tracker.mat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.42, metalness: 0.14 }));
    const bolt = new THREE.Mesh(boltGeo, bm);
    const col = idx % 5;
    const row = Math.floor(idx / 5);
    bolt.position.set(-1.35 + col * 0.32, 1.56 + row * 0.2, 0.18 - row * 0.25);
    bolt.rotation.x = 0.22;
    bolt.rotation.z = (idx % 3 - 1) * 0.08;
    const ribbon = new THREE.Mesh(tieGeo, goldMat);
    ribbon.rotation.x = Math.PI * 0.5;
    bolt.add(ribbon);
    silkStall.group.add(bolt);
  });

  // 主打【冰蓝精灵织锦挂毯】（带星光波纹微交互演出！）
  const tapestryTex = createElvenTapestryTex(THREE, tracker);
  const tapestryMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tapestryTex,
    emissiveMap: tapestryTex,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.22,
    roughness: 0.48,
    metalness: 0.18,
    side: THREE.DoubleSide,
  }));
  const tapestryPivot = new THREE.Group();
  tapestryPivot.position.set(1.02, 2.74, 0.22);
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

  // 旁侧精编圆腹丝线筐（LatheGeometry 编织木筐 + 五彩丝线轴）与柜台垂坠锦缎桌旗
  const basketPts = [
    new THREE.Vector2(0.01, 0.0), new THREE.Vector2(0.24, 0.02), new THREE.Vector2(0.32, 0.22),
    new THREE.Vector2(0.34, 0.42), new THREE.Vector2(0.31, 0.48), new THREE.Vector2(0.28, 0.46),
  ];
  const yarnBasket = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basketPts, 14)), oakMat);
  yarnBasket.position.set(-2.22, 0.06, 0.36);
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.325, 0.026, 6, 16)), darkOakMat);
  basketRim.rotation.x = Math.PI * 0.5;
  basketRim.position.set(-2.22, 0.53, 0.36);
  silkStall.group.add(yarnBasket, basketRim);
  [0x38bdf8, 0xfbbf24, 0xf43f5e, 0xe0f2fe].forEach((sc, si) => {
    const skein = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.115, 10, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: sc, roughness: 0.72 }))
    );
    skein.scale.set(1.1, 0.82, 1.1);
    const sa = (si / 4) * Math.PI * 2;
    skein.position.set(-2.22 + Math.cos(sa) * 0.12, 0.54 + (si % 2) * 0.06, 0.36 + Math.sin(sa) * 0.12);
    silkStall.group.add(skein);
  });

  // 垂坠在柜台前缘的丝绸样布垂幔（零积木感！）
  const drapeGeo = tracker.geo(new THREE.PlaneGeometry(0.76, 0.88, 6, 8));
  const dPos = drapeGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const x = dPos.getX(i);
    const y = dPos.getY(i);
    dPos.setZ(i, Math.sin(x * 16.0) * 0.028 * (0.5 - y));
  }
  drapeGeo.computeVertexNormals();
  const silkDrape = new THREE.Mesh(
    drapeGeo,
    tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
      color: 0x1d4ed8,
      roughness: 0.45,
      metalness: 0.15,
      side: THREE.DoubleSide,
    }, 'tapestry', 1, 1, { normalStrength: 0.4 })))
  );
  silkDrape.position.set(-0.22, 0.76, 1.04);
  silkStall.group.add(silkDrape);
  group.add(silkStall.group);

  /* --------------------------------------------------------------------------
   * 摊位④：魔法卷轴与羽毛笔书铺 + 王都商会雕花告示栏（东侧 x: 17.5 & 15.0）
   * -------------------------------------------------------------------------- */
  const scrollStall = createStallFrame({
    width: 3.9,
    depth: 1.9,
    awningTex: createAwningStripeTex(THREE, tracker, '#92400e', '#fef3c7', '#fbbf24'),
    signTex: createShopSignTex(THREE, tracker, {
      title: '星羽卷轴书铺',
      subtitle: 'ARCANE SCROLLS & QUILLS',
      bgHex: '#3f2210',
      borderHex: '#f59e0b',
      accentHex: '#fde68a',
    }),
  });
  scrollStall.group.position.set(18.2, 0.08, -3.45);
  stallAwningMats.push(scrollStall.awningMat);

  // 后置精致橡木书架（使用引擎 H.createBookshelf）
  const shopBookshelf = H.createBookshelf(tracker, { width: 2.35, height: 2.5, depth: 0.45 });
  shopBookshelf.position.set(-0.45, 0.06, -0.68);
  scrollStall.group.add(shopBookshelf);

  // 柜台精雕铜卷轴筒、木轴羊皮卷、斜格羊皮卷陈列架、弧页古书与水晶墨水瓶
  const scrollPaperMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xf7e7c0,
    roughness: 0.8,
  }, 'plaster', 1, 1, { normalStrength: 0.25 })));
  const sealRedMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.38, metalness: 0.12 }));

  /** 构造一支精雕木轴羊皮卷（含车木卷轴手柄、鎏金端珠、火漆封蜡与丝带） */
  function createCraftScroll(len = 0.56, r = 0.038) {
    const scg = new THREE.Group();
    const paper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r, r, len, 10)), scrollPaperMat);
    const roller = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r * 0.42, r * 0.42, len + 0.14, 8)), darkOakMat);
    const knobTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(r * 0.72, 8, 6)), goldMat);
    knobTop.position.y = (len + 0.14) * 0.5;
    const knobBot = knobTop.clone();
    knobBot.position.y = -(len + 0.14) * 0.5;
    const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.045, 10)), sealRedMat);
    const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 10)), sealRedMat);
    waxSeal.rotation.x = Math.PI * 0.5;
    waxSeal.position.z = r + 0.006;
    scg.add(paper, roller, knobTop, knobBot, band, waxSeal);
    return scg;
  }

  [-1.08, 0.98].forEach((tx) => {
    const tub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.18, 0.44, 12)), bronzeMat);
    tub.position.set(tx, 1.4, 0.18);
    const tubRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.022, 6, 16)), goldMat);
    tubRim.rotation.x = Math.PI * 0.5;
    tubRim.position.set(tx, 1.62, 0.18);
    scrollStall.group.add(tub, tubRim);
    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2;
      const scr = createCraftScroll(0.56, 0.036);
      scr.position.set(tx + Math.cos(ang) * 0.095, 1.62, 0.18 + Math.sin(ang) * 0.095);
      scr.rotation.z = Math.cos(ang) * 0.18;
      scr.rotation.x = Math.sin(ang) * 0.12;
      scrollStall.group.add(scr);
    }
  });

  // 东侧柜台后斜格橡木羊皮卷陈列架（3×3 菱格木框 + 横卧木轴羊皮卷）
  const scrollRack = new THREE.Group();
  scrollRack.position.set(1.22, 1.18, -0.58);
  const srFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 1.02, 0.42)), darkOakMat);
  srFrame.position.y = 0.51;
  scrollRack.add(srFrame);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const hScroll = createCraftScroll(0.46, 0.042);
      hScroll.rotation.x = Math.PI * 0.5;
      hScroll.position.set(-0.32 + col * 0.32, 0.22 + row * 0.3, 0.14);
      scrollRack.add(hScroll);
    }
  }
  scrollStall.group.add(scrollRack);

  // 摊开的双弧页精装魔导古书 + 雕花水晶墨水瓶 + 弧羽天鹅鹅毛笔
  const grimoireGroup = new THREE.Group();
  grimoireGroup.position.set(-0.08, 1.2, 0.3);
  const coverBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.028, 0.46)), darkOakMat);
  const spineBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 8)), goldMat);
  spineBar.rotation.x = Math.PI * 0.5;
  spineBar.position.y = 0.015;
  grimoireGroup.add(coverBoard, spineBar);
  [-1, 1].forEach((side) => {
    const pageGeo = tracker.geo(new THREE.PlaneGeometry(0.31, 0.42, 6, 2));
    pageGeo.rotateX(-Math.PI * 0.5);
    const pArr = pageGeo.attributes.position;
    for (let pi = 0; pi < pArr.count; pi++) {
      const u = (pArr.getX(pi) + 0.155) / 0.31;
      const arch = Math.sin(u * Math.PI) * 0.045;
      pArr.setY(pi, 0.024 + arch);
    }
    pageGeo.computeVertexNormals();
    const page = new THREE.Mesh(pageGeo, scrollPaperMat);
    page.position.set(side * 0.16, 0, 0);
    grimoireGroup.add(page);
  });
  const bookmark = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.025, 0.01, 0.52)), sealRedMat);
  bookmark.position.set(0.04, 0.035, 0.06);
  grimoireGroup.add(bookmark);

  // 雕花多面水晶墨水瓶（LatheGeometry）
  const inkwellPts = [
    new THREE.Vector2(0.004, 0.0), new THREE.Vector2(0.072, 0.01), new THREE.Vector2(0.082, 0.065),
    new THREE.Vector2(0.044, 0.105), new THREE.Vector2(0.042, 0.135), new THREE.Vector2(0.056, 0.145),
  ];
  const inkwell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(inkwellPts, 8)), clearGlassMat);
  inkwell.position.set(0.46, 1.18, 0.34);
  const inkCore = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.056, 0.062, 0.06, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.25 }))
  );
  inkCore.position.set(0.46, 1.215, 0.34);
  const inkCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.01, 6, 12)), goldMat);
  inkCollar.rotation.x = Math.PI * 0.5;
  inkCollar.position.set(0.46, 1.31, 0.34);
  const quillCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, 1.28, 0.34),
    new THREE.Vector3(0.51, 1.46, 0.34),
    new THREE.Vector3(0.61, 1.66, 0.33),
  ]);
  const quillStem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(quillCurve, 8, 0.009, 5, false)), goldMat);
  const quillFeather = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.065, 0.38, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xbae6fd, emissiveIntensity: 0.25, roughness: 0.45 }))
  );
  quillFeather.scale.set(1.0, 1.0, 0.28);
  quillFeather.position.set(0.56, 1.56, 0.335);
  quillFeather.rotation.z = -0.42;
  scrollStall.group.add(grimoireGroup, inkwell, inkCore, inkCollar, quillStem, quillFeather);
  group.add(scrollStall.group);

  // 王都商会雕花木告示栏（x: 14.9, z: -2.95，面向大道）
  const noticeBoard = new THREE.Group();
  noticeBoard.position.set(14.9, 0.08, -2.95);
  [-0.96, 0.96].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 2.75, 0.16)), darkOakMat);
    post.position.set(px, 1.38, 0);
    post.castShadow = true;
    noticeBoard.add(post);
  });
  const boardFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 1.42, 0.14)), darkOakMat);
  boardFrame.position.set(0, 1.72, 0);
  const boardTex = createNoticeBoardTex(THREE, tracker);
  const boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: boardTex,
    emissiveMap: boardTex,
    emissive: new THREE.Color(0xffdf99),
    emissiveIntensity: 0.14,
    roughness: 0.72,
  }));
  const boardFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.82, 1.28)), boardFaceMat);
  boardFace.position.set(0, 1.72, 0.08);

  // 告示栏蓝瓦小雨檐 + 可亮起的金色王都商会徽印
  const boardRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.55, 0.62, 4)), slateRoofMat);
  boardRoof.rotation.y = Math.PI * 0.25;
  boardRoof.scale.set(1.05, 1.0, 0.52);
  boardRoof.position.set(0, 2.76, 0);

  const guildSealMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.85,
  }));
  const guildSeal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), guildSealMat);
  guildSeal.position.set(0, 2.52, 0.22);

  const sealHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfde047,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sealHalo = new THREE.Sprite(sealHaloMat);
  sealHalo.position.set(0, 2.52, 0.26);
  sealHalo.scale.set(1.5, 1.5, 1);

  const noticeBell = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.18, 10)), goldMat);
  noticeBell.position.set(1.12, 2.32, 0.06);

  noticeBoard.add(boardFrame, boardFace, boardRoof, guildSeal, sealHalo, noticeBell);
  group.add(noticeBoard);

  /* --------------------------------------------------------------------------
   * 中央八角形魔导星辉喷泉（黄金不对称构图 x: -4.6, z: -3.15）
   * -------------------------------------------------------------------------- */
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(-4.6, 0, -3.15);

  // 八角白石雕花水池外壁 + 鎏金镶边
  const poolBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.55, 1.72, 0.22, 8)), porcelainMat);
  poolBase.position.y = 0.11;
  poolBase.receiveShadow = true;
  const poolWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.48, 1.54, 0.58, 8, 1, true)), porcelainMat);
  poolWall.position.y = 0.5;
  const poolRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.48, 0.13, 8, 8)), porcelainMat);
  poolRim.rotation.x = Math.PI * 0.5;
  poolRim.rotation.z = Math.PI / 8;
  poolRim.position.y = 0.78;
  const poolGoldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.54, 0.032, 6, 8)), goldMat);
  poolGoldBand.rotation.x = Math.PI * 0.5;
  poolGoldBand.rotation.z = Math.PI / 8;
  poolGoldBand.position.y = 0.54;
  fountainGroup.add(poolBase, poolWall, poolRim, poolGoldBand);

  // 喷泉池自定义 GLSL 星辉水体 Shader（动态涟漪 + 星尘闪烁 + 抛币扩涟冲击波！）
  const fountainWaterMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uRain: { value: 0 },
      uWishAge: { value: 99.0 },
      uNight: { value: 0 },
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
      uniform float uWishAge;
      uniform float uNight;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);

        vec3 deep = vec3(0.05, 0.32, 0.62);
        vec3 shallow = vec3(0.22, 0.76, 0.96);
        vec3 col = mix(shallow, deep, smoothstep(0.12, 0.95, r));

        // 持续同心水波与星芒微光
        float wave = 0.5 + 0.5 * sin(r * 22.0 - uTime * 3.8 + sin(a * 4.0 + uTime));
        col += vec3(0.45, 0.85, 1.0) * wave * 0.16;

        // 星尘闪光
        float spark = pow(max(0.0, sin(p.x * 26.0 + uTime * 2.1) * cos(p.y * 26.0 - uTime * 1.9)), 8.0);
        col += vec3(0.85, 0.95, 1.0) * spark * (0.45 + uNight * 0.6);

        // 雨点落波
        if (uRain > 0.05) {
          float rw = smoothstep(0.06, 0.0, abs(fract(r * 4.0 - uTime * 1.4) - 0.5));
          col += vec3(0.75, 0.92, 1.0) * rw * uRain * 0.28;
        }

        // 抛币许愿触发的金色星辉扩涟冲击波！
        if (uWishAge < 3.2) {
          float rad1 = uWishAge * 0.55;
          float rad2 = max(0.0, (uWishAge - 0.25) * 0.52);
          float ring1 = smoothstep(0.09, 0.0, abs(r - rad1)) * (1.0 - uWishAge / 3.2);
          float ring2 = smoothstep(0.07, 0.0, abs(r - rad2)) * (1.0 - uWishAge / 3.2);
          col += vec3(1.0, 0.88, 0.35) * ring1 * 1.25;
          col += vec3(0.55, 0.94, 1.0) * ring2 * 0.95;
        }

        float edgeAlpha = smoothstep(1.0, 0.92, r);
        gl_FragColor = vec4(col, edgeAlpha * 0.9);
      }
    `,
  }));
  const poolWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.42, 32)), fountainWaterMat);
  poolWater.rotation.x = -Math.PI * 0.5;
  poolWater.position.y = 0.68;
  fountainGroup.add(poolWater);

  // 池心双层雪瓷莲瓣水盘 + 魔导天使星仪雕像
  const fColumn = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.38, 1.65, 12)), porcelainMat);
  fColumn.position.y = 1.15;
  const lowerBowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.84, 0.32, 0.26, 12)), porcelainMat);
  lowerBowl.position.y = 1.72;
  const upperColumn = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.22, 0.95, 10)), porcelainMat);
  upperColumn.position.y = 2.25;
  const statueTorso = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 0.95, 10)), porcelainMat);
  statueTorso.position.y = 2.86;
  const statueHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 12, 10)), porcelainMat);
  statueHead.position.y = 3.42;

  // 雕像双翼
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.62, 0.08)), porcelainMat);
    wing.position.set(side * 0.34, 3.04, -0.1);
    wing.rotation.z = side * -0.45;
    wing.rotation.y = side * -0.32;
    fountainGroup.add(wing);
  });

  // 雕像手中旋转的黄铜魔导星仪双环 + 悬浮冰晶星核
  const astrolabeGroup = new THREE.Group();
  astrolabeGroup.position.set(0, 3.82, 0);
  const astroRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.026, 8, 28)), goldMat);
  const astroRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.022, 8, 24)), goldMat);
  astroRingB.rotation.x = Math.PI * 0.45;
  const astroCore = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.14, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }))
  );
  astrolabeGroup.add(astroRingA, astroRingB, astroCore);
  fountainGroup.add(fColumn, lowerBowl, upperColumn, statueTorso, statueHead, astrolabeGroup);

  // 8 道动态晶莹抛物线水柱
  const waterJetMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const waterJets = [];
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2;
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      const rad = 0.25 + t * 0.92;
      const py = 1.78 + Math.sin(t * Math.PI) * 0.32 - t * 1.1;
      pts.push(new THREE.Vector3(Math.cos(a) * rad, py, Math.sin(a) * rad));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 12, 0.026, 6, false)), waterJetMat);
    fountainGroup.add(tube);
    waterJets.push(tube);
  }

  // 抛币许愿专属 3D 金币 + 升腾好运星环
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
  const wishStarRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.62, 24)), wishStarRingMat);
  wishStarRing.rotation.x = -Math.PI * 0.5;
  wishStarRing.position.y = 0.72;
  fountainGroup.add(wishStarRing);

  const wishStarRing2Mat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const wishStarRing2 = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.32, 0.44, 24)), wishStarRing2Mat);
  wishStarRing2.rotation.x = -Math.PI * 0.5;
  wishStarRing2.position.y = 0.74;
  fountainGroup.add(wishStarRing2);

  // 金币落水激起的 12 颗星辉水花微粒
  const splashDropGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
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
  const fountainLight = new THREE.PointLight(0x67e8f9, 1.55, 11, 1.6);
  fountainLight.position.set(0, 1.95, 0.45);
  fountainGroup.add(fountainLight);
  group.add(fountainGroup);

  /* --------------------------------------------------------------------------
   * 东侧对称休憩角（红枫树 + 木长椅 + 花坛）与全街复古铁艺双头路灯群
   * -------------------------------------------------------------------------- */
  const plazaMaple = H.createStylizedTree(tracker, { style: 'mapleRed', scale: 0.92, seed: 7 });
  plazaMaple.group.position.set(6.2, 0.08, -3.65);
  group.add(plazaMaple.group);
  updaters.push((dt, elapsed, env) => plazaMaple.update(elapsed, env));

  // 花坛石框围合红枫
  const planter = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.15, 1.25, 0.44, 8)), porcelainMat);
  planter.position.set(6.2, 0.24, -3.65);
  const planterSoil = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(1.02, 1.02, 0.06, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.95 }))
  );
  planterSoil.position.set(6.2, 0.46, -3.65);
  group.add(planter, planterSoil);

  // 复古铁艺木长椅（两张分置广场休憩点）
  const benchEast = H.createWoodenBench(tracker, { scale: 0.96 });
  benchEast.position.set(3.55, 0.06, -2.95);
  benchEast.rotation.y = -0.18;
  const benchWest = H.createWoodenBench(tracker, { scale: 0.96 });
  benchWest.position.set(-7.65, 0.06, -2.98);
  benchWest.rotation.y = 0.14;
  group.add(benchEast, benchWest);

  // 6 座复古铁艺双头路灯：严格仅 2 座启用 PointLight（#5 与 #6），其余 4 座靠自发光与 glowDisc 零负担呈现！
  const lampSpecs = [
    { x: -14.45, z: -2.62, withLight: true },
    { x: -7.1, z: 3.15, withLight: false },
    { x: -2.65, z: -4.4, withLight: false },
    { x: 2.65, z: -4.4, withLight: false },
    { x: 7.4, z: 3.15, withLight: false },
    { x: 8.15, z: -2.62, withLight: true },
  ];
  lampSpecs.forEach(({ x, z, withLight }) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 4.15,
      doubleHead: true,
      color: 0xffcf7d,
      withLight,
    });
    lamp.group.position.set(x, 0, z);
    group.add(lamp.group);
    updaters.push((dt, elapsed, env) => lamp.update(elapsed, env));
  });

  /* --------------------------------------------------------------------------
   * 前景层次道具群（z: +3.85 ~ +4.95，增加电影纵深且绝不遮挡人物主视野）
   * -------------------------------------------------------------------------- */
  const fgGroup = new THREE.Group();

  // 左前景：装满红苹果与晶石样本的橡木货箱堆
  const cratePositions = [
    [-13.8, 0.36, 4.1, 0.78, 0.72, 0.78, 0.14],
    [-12.9, 0.28, 4.35, 0.62, 0.56, 0.62, -0.22],
    [-13.45, 0.94, 4.12, 0.54, 0.48, 0.54, 0.32],
  ];
  cratePositions.forEach(([x, y, z, w, h, d, ry]) => {
    const box = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), oakMat);
    box.position.set(x, y, z);
    box.rotation.y = ry;
    box.castShadow = true;
    fgGroup.add(box);
  });
  const appleMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36 }));
  for (let a = 0; a < 7; a++) {
    const ap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.085, 8, 8)), appleMat);
    ap.position.set(-12.9 + Math.cos(a * 1.1) * 0.17, 0.62 + (a % 2) * 0.06, 4.35 + Math.sin(a * 1.1) * 0.17);
    fgGroup.add(ap);
  }

  // 右前景：绑着王都蓝绸带的复古八辐双轮运货手推车
  const cart = new THREE.Group();
  cart.position.set(12.6, 0, 4.25);
  cart.rotation.y = -0.26;
  const cartBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.48, 1.02)), oakMat);
  cartBed.position.y = 0.62;
  const cartHandleL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 1.25, 6)), darkOakMat);
  cartHandleL.rotation.z = Math.PI * 0.5;
  cartHandleL.position.set(-1.32, 0.56, 0.34);
  const cartHandleR = cartHandleL.clone();
  cartHandleR.position.z = -0.34;
  [-0.56, 0.56].forEach((wz) => {
    const wg = new THREE.Group();
    wg.position.set(0.18, 0.38, wz);
    const wheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.05, 8, 18)), darkOakMat);
    const ironRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.405, 0.014, 6, 18)), darkIronMat);
    const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 10)), bronzeMat);
    hub.rotation.x = Math.PI * 0.5;
    wg.add(wheel, ironRim, hub);
    for (let sp = 0; sp < 4; sp++) {
      const spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 6)), oakMat);
      spoke.rotation.z = (sp / 4) * Math.PI;
      wg.add(spoke);
    }
    cart.add(wg);
  });
  const blueRibbon = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.86, 0.08, 0.62)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 }))
  );
  blueRibbon.position.set(0.15, 0.96, 0);
  const cartCrate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.52, 0.58)), darkOakMat);
  cartCrate.position.set(0.15, 1.05, 0);
  cart.add(cartBed, cartHandleL, cartHandleR, cartCrate, blueRibbon);
  fgGroup.add(cart);

  // 街角雕花石花盆（四组插满蓝绣球与绯红秋花）
  [-18.8, -3.2, 3.6, 18.6].forEach((fx, idx) => {
    const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.32, 0.62, 8)), porcelainMat);
    pot.position.set(fx, 0.31, 4.05);
    const bush = new THREE.Mesh(
      tracker.geo(new THREE.IcosahedronGeometry(0.44, 1)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: idx % 2 === 0 ? 0x2563eb : 0xe11d48,
        roughness: 0.78,
        flatShading: true,
      }))
    );
    bush.position.set(fx, 0.84, 4.05);
    fgGroup.add(pot, bush);
  });

  group.add(fgGroup);

  /* --------------------------------------------------------------------------
   * 【阶段三：高质量化】高空三道悬链线暖色魔导吊灯串 + 丁达尔体积光束
   * -------------------------------------------------------------------------- */
  const garlandGroup = new THREE.Group();
  const garlandBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xffb84d),
    emissiveIntensity: 1.45,
    roughness: 0.14,
  }));
  const garlandHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffcf78,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const wireMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.7 }));

  const garlandStrings = [];
  const stringSpecs = [
    { x0: -20.5, x1: -4.2, z: -4.4, yTop: 6.45, sag: 1.05, bulbs: 12 },
    { x0: 4.2, x1: 20.5, z: -4.4, yTop: 6.45, sag: 1.05, bulbs: 12 },
    { x0: -14.5, x1: 14.5, z: -1.1, yTop: 7.45, sag: 1.25, bulbs: 12 },
  ];

  const bulbGeo = tracker.geo(new THREE.SphereGeometry(0.11, 10, 8));
  stringSpecs.forEach((sp, sIdx) => {
    const sg = new THREE.Group();
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const x = THREE.MathUtils.lerp(sp.x0, sp.x1, t);
      const y = sp.yTop - Math.sin(t * Math.PI) * sp.sag;
      pts.push(new THREE.Vector3(x, y, sp.z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const wire = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 24, 0.018, 5, false)), wireMat);
    sg.add(wire);

    for (let b = 1; b <= sp.bulbs; b++) {
      const t = b / (sp.bulbs + 1);
      const p = curve.getPoint(t);
      const bulb = new THREE.Mesh(bulbGeo, garlandBulbMat);
      bulb.position.set(p.x, p.y - 0.14, p.z);
      const halo = new THREE.Sprite(garlandHaloMat);
      halo.position.set(p.x, p.y - 0.14, p.z);
      halo.scale.set(1.25, 1.25, 1);
      sg.add(bulb, halo);
    }
    garlandGroup.add(sg);
    garlandStrings.push({ group: sg, baseZ: sp.z, phase: sIdx * 1.8 });
  });
  group.add(garlandGroup);

  // 3 道穿廊与广场斜射丁达尔体积光柱（随昼夜平滑切换晨金/暮橙/星蓝）
  const marketShafts = [];
  [
    { x: -10.5, y: 5.5, z: -2.2, rz: -0.26, col: 0xfff0d4 },
    { x: 0.0, y: 6.2, z: -3.2, rz: -0.18, col: 0xffe4b8 },
    { x: 10.8, y: 5.5, z: -2.2, rz: -0.24, col: 0xfff0d4 },
  ].forEach((cfg) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: 0.85,
      botR: 2.8,
      height: 12.5,
      color: cfg.col,
      opacity: 0.16,
    });
    sh.mesh.position.set(cfg.x, cfg.y, cfg.z);
    sh.mesh.rotation.set(0.32, 0, cfg.rz);
    group.add(sh.mesh);
    marketShafts.push(sh);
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

  /* --------------------------------------------------------------------------
   * 【阶段四：创意化】5 大高质感微交互与 2 项核心创意亮点 + 地面提示符
   * -------------------------------------------------------------------------- */
  const interactionMarkers = [];
  function placeInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    m.group.position.set(x, 0, z);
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
    // ④ 星辉喷泉抛币
    wishTimer: 99,
    wishCount: 0,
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
      desc: '紫蓝霓虹气泡螺旋升空、香气沁凉甜美——这可是圣阿斯拉贵族千金间最抢手的冰系增幅秘药！',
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
    '【圣阿斯拉 · 开学特惠】凭圣阿斯拉魔法大学徽章，在东侧《星羽卷轴书铺》选购羊皮卷轴与鹅毛笔一律九折。',
    '【北境商队 · 旅途见闻】昨夜抵都的澄岚镇商队带来霜枫蜜酒，听说澄岚溪街的草叶小船与肉饼摊依旧热气腾腾。',
  ];

  const fountainWishes = [
    '金币划出清脆金弧落入星辉池心，涟漪化作星芒——愿维斯特利亚家的人永远平安自在。',
    '星仪天使顶端的黄铜星环为你轻快旋舞，池水泛起柔和金光：今日的好运与悠闲都已落袋！',
    '水花与金币清音交融，碧蓝水波层层漾开——希望接下来在圣阿斯拉的每一天，都能偷得浮生半日闲。',
    '一枚金币沉入星辉池底，映出一抹淡蓝倒影：无论风雪或晴昼，都要按自己的步调好好生活呀。',
  ];

  const silkComments = [
    '指尖轻拂冰蓝精灵织锦，丝缎漾起一泓月华星光——这般冷清又雅致的色调，最衬银发千金不过了。',
    '织锦上的银线雪花随着微风泛起柔波，摸起来凉滑如初雪，拿来裁成披肩定会引来全学院侧目。',
    '精灵工匠以月露浸染的星纹布匹流光溢彩，希尔维亚暗自记下了价格——等攒够零花钱再悄悄来买。',
  ];

  // 布置 5 个微交互地面光符
  placeInteractMarker(-11.5, -1.15, 0x38bdf8);
  placeInteractMarker(11.2, -1.15, 0xc084fc);
  placeInteractMarker(14.9, -1.25, 0xfbbf24);
  placeInteractMarker(-4.6, -1.05, 0x67e8f9);
  placeInteractMarker(-17.0, -1.15, 0x5eead4);

  const interactables = [
    {
      id: 'crystal_appraisal',
      label: '鉴定冰晶原矿纯度',
      prompt: '按 [E] 注入冰水魔力 · 鉴定魔晶原矿纯度',
      x: -11.5,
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
        triggerAtmospherePulse({ color: tier.color, intensity: 7.2, x: -11.5, y: 3.5, z: -2.2 });
        notify(`✦ 魔晶纯度鉴定：${tier.title} — ${tier.desc}`, 4600);
      },
    },
    {
      id: 'alchemy_mixer',
      label: '调和霓虹炼金药剂',
      prompt: '按 [E] 倾倒红蓝魔药 · 启动霓虹星云调和架',
      x: 11.2,
      z: -1.15,
      radius: 2.3,
      onInteract() {
        const rec = alchemyRecipes[animState.alchemyCount % alchemyRecipes.length];
        animState.alchemyCount++;
        animState.alchemyTimer = 5.2;
        brewMat.color.setHex(rec.color);
        brewMat.emissive.setHex(rec.color);
        playSfx('magic');
        triggerAtmospherePulse({ color: rec.color, intensity: 7.0, x: 11.2, y: 3.5, z: -2.2 });
        notify(`✦ 炼金调和成功：${rec.name} — ${rec.desc}`, 4600);
      },
    },
    {
      id: 'guild_notice_board',
      label: '查阅王都商会告示栏',
      prompt: '按 [E] 翻阅王都商会物价表与奇闻通告',
      x: 14.9,
      z: -1.25,
      radius: 2.2,
      onInteract() {
        const text = noticeBulletins[animState.noticeCount % noticeBulletins.length];
        animState.noticeCount++;
        animState.noticeTimer = 3.2;
        playSfx('paper');
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 4.5, x: 14.9, y: 2.8, z: -2.4 });
        notify(text, 4800);
      },
    },
    {
      id: 'fountain_wish',
      label: '星辉喷泉抛币许愿',
      prompt: '按 [E] 抛出金币 · 向星辉喷泉许愿',
      x: -4.6,
      z: -1.05,
      radius: 2.25,
      onInteract() {
        const wish = fountainWishes[animState.wishCount % fountainWishes.length];
        animState.wishCount++;
        animState.wishTimer = 0.0;
        playSfx('water');
        playSfx('chime');
        triggerAtmospherePulse({ color: 0xfde047, intensity: 5.5, x: -4.6, y: 2.6, z: -2.8 });
        notify(`✦ 星辉喷泉祈愿：${wish}`, 4400);
      },
    },
    {
      id: 'elven_tapestry',
      label: '挑选精灵织锦丝绸',
      prompt: '按 [E] 轻触精灵织锦挂毯 · 赏鉴冰蓝星缎',
      x: -17.0,
      z: -1.15,
      radius: 2.2,
      onInteract() {
        const line = silkComments[animState.silkCount % silkComments.length];
        animState.silkCount++;
        animState.silkTimer = 3.4;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0x67e8f9, intensity: 4.8, x: -17.0, y: 2.8, z: -2.5 });
        notify(`✦ 月织精灵锦缎：${line}`, 4200);
      },
    },
  ];

  // 可选 NPC 彩蛋：学院熟人诺艾尔
  const npcs = [
    {
      spriteId: 'noelle',
      name: '诺艾尔',
      x: 5.4,
      z: 0.75,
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

    // 1. 更新树木、路灯与所有地面光符
    for (let i = 0; i < updaters.length; i++) updaters[i](dt, elapsed, env);
    for (let i = 0; i < portalMarkers.length; i++) portalMarkers[i].update(elapsed);
    for (let i = 0; i < interactionMarkers.length; i++) interactionMarkers[i].update(elapsed);

    // 2. 雨天 PBR 湿度反光响应（石板广场、星辉地砖、屋顶与篷布随雨量光滑反光）
    plazaFloorMat.roughness = THREE.MathUtils.lerp(0.76, 0.16, rain);
    plazaFloorMat.metalness = THREE.MathUtils.lerp(0.06, 0.30, rain);
    medallionMat.roughness = THREE.MathUtils.lerp(0.44, 0.12, rain);
    medallionMat.metalness = THREE.MathUtils.lerp(0.14, 0.36, rain);
    slateRoofMat.roughness = THREE.MathUtils.lerp(0.52, 0.20, rain);
    for (let i = 0; i < stallAwningMats.length; i++) {
      stallAwningMats[i].roughness = THREE.MathUtils.lerp(0.72, 0.36, rain);
    }

    // 3. 商廊暖光橱窗、远景皇宫灯点、凯旋拱门主光与高空 36 盏吊灯串昼夜响应
    shopWinMat.emissiveIntensity = 0.42 + dusk * 0.85 + night * 1.15 + flash * 0.6;
    coldWinMat.emissiveIntensity = 0.35 + dusk * 0.45 + night * 0.85 + flash * 0.9;
    archLight.intensity = (1.1 + dusk * 1.8 + night * 2.4) * (0.95 + 0.05 * Math.sin(elapsed * 4.5));
    crestCoreMat.emissiveIntensity = 0.85 + dusk * 0.8 + night * 1.1;
    crestHaloMat.opacity = 0.24 + eveningLevel * 0.45;
    sunCrestGroup.rotation.z = Math.sin(elapsed * 0.6) * 0.08;

    const castleWinOp = Math.min(0.95, 0.12 + dusk * 0.55 + night * 0.85);
    for (let i = 0; i < castleGlowMats.length; i++) {
      castleGlowMats[i].opacity = castleWinOp * (0.88 + 0.12 * Math.sin(elapsed * 2.4 + i));
    }

    // 凯旋门后方星辰祭夜市方向远景灯海微浮
    for (let i = 0; i < vistaLanternMats.length; i++) {
      const vl = vistaLanternMats[i];
      vl.sp.position.y = vl.baseY + Math.sin(elapsed * 1.4 + vl.phase) * 0.14;
      vl.mat.opacity = (0.3 + dusk * 0.45 + night * 0.65) * (0.82 + 0.18 * Math.sin(elapsed * 3.1 + vl.phase));
    }

    // 高空悬链线暖色吊灯串随风柔摆并随暮色璀璨点亮
    garlandBulbMat.emissiveIntensity = 0.55 + dusk * 1.35 + night * 2.15;
    garlandHaloMat.opacity = Math.min(0.88, 0.16 + dusk * 0.45 + night * 0.65);
    for (let i = 0; i < garlandStrings.length; i++) {
      const gs = garlandStrings[i];
      gs.group.rotation.x = Math.sin(elapsed * (1.3 + wind * 1.8) + gs.phase) * (0.014 + wind * 0.032);
    }

    // 商廊 8 面王都金蓝锦旗迎风柔和起伏
    for (let i = 0; i < hangingBanners.length; i++) {
      const hb = hangingBanners[i];
      hb.pivot.rotation.x = 0.04 + Math.sin(elapsed * (2.1 + wind * 3.4) + hb.phase) * (0.06 + wind * 0.16);
      hb.pivot.rotation.z = Math.cos(elapsed * (1.5 + wind * 2.2) + hb.phase) * (0.02 + wind * 0.05);
    }

    // 丁达尔体积光束昼夜换色
    const shaftCol = dusk > 0.45 ? 0xffb67a : night > 0.5 ? 0x818cf8 : 0xfff0d4;
    const shaftOp = Math.max(0.05, (0.12 + sun * 0.11 + dusk * 0.13 + night * 0.06 + flash * 0.22) * (1 - rain * 0.45));
    for (let i = 0; i < marketShafts.length; i++) {
      marketShafts[i].setState(shaftCol, shaftOp, elapsed);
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

    // 7. 星辉喷泉实时动画 + 抛币许愿物理抛物线金币 & 金色好运星环
    fountainWaterMat.uniforms.uTime.value = elapsed;
    fountainWaterMat.uniforms.uRain.value = rain;
    fountainWaterMat.uniforms.uNight.value = night;
    const wishExtraSpin = animState.wishTimer < 3.6 ? 3.4 : 0;
    astroRingA.rotation.y += dt * (0.85 + wishExtraSpin);
    astroRingB.rotation.z -= dt * (1.1 + wishExtraSpin * 1.2);
    astroCore.rotation.y = elapsed * 1.8;
    waterJetMat.opacity = 0.48 + 0.16 * Math.sin(elapsed * 6.5) + eveningLevel * 0.15;

    if (animState.wishTimer < 4.0) {
      animState.wishTimer += dt;
      const t = animState.wishTimer;
      // 0 ~ 0.78s：金币沿抛物线翻转落入喷泉水心
      if (t < 0.78) {
        const p = t / 0.78;
        wishCoin.visible = true;
        wishCoin.position.set(0, 1.35 + Math.sin(p * Math.PI) * 1.85 - p * 0.68, THREE.MathUtils.lerp(1.95, 0.0, p));
        wishCoin.rotation.x = t * 18.0;
        wishCoin.rotation.z = t * 9.0;
        fountainWaterMat.uniforms.uWishAge.value = 99.0;
        wishStarRingMat.opacity = 0;
        wishStarRing2Mat.opacity = 0;
        splashDropMat.opacity = 0;
        for (let d = 0; d < splashDrops.length; d++) splashDrops[d].mesh.visible = false;
      } else {
        // 0.78s 后落水激起 Shader 冲击波 + 双重升腾好运星环 + 12颗星辉水花跃起
        wishCoin.visible = false;
        const splashAge = t - 0.78;
        fountainWaterMat.uniforms.uWishAge.value = splashAge;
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
              Math.sin(sd.angle) * rad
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
      fountainWaterMat.uniforms.uWishAge.value = 99.0;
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
