(function(global){
'use strict';
/**
 * cellar.js
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 场景模块
 * 场景：公爵府 · 拱窟地下酒窖（cellar）
 *
 * 5 阶段精雕架构：
 *  1. 精制：深邃哥特桶形石拱窟、潮湿反光石板地面与三处实体出口建筑（厨房石阶、长廊暗阶、秘道暗砖墙）
 *  2. 再精细化：6 座鼓肚百年橡木巨桶（带铁箍铆钉/黄铜龙头/滴酒盆）、3 座满载琉璃酒瓶储酒格架、初代公爵碑文石柱与酿酒储藏道具
 *  3. 高质量化：5+1 支摇曳铸铁壁挂火把、自定义 GLSL 贴地流动寒雾与反光水洼 Shader、丁达尔体积光束与冰晶微尘/火星/水汽三套粒子系统
 *  4. 创意化：第三排 5 块松动暗砖真实凹陷滑移密道机关 + 初代公爵湿气烘干铭文逐段显影解码 + 叩桶听声滴酒彩蛋 + 点燃深处火把驱散寒雾 + 查阅酒窖陈酿账簿
 *  5. 检查：全资源 tracker 闭环释放，0 泄漏，严格对齐 world-engine.js 与 world-map-registry.js
 */

const SCENE_META = {
  id: 'cellar',
  name: '公爵府 · 拱窟地下酒窖',
  subtitle: '阴凉石拱、百年橡木酒桶与第三排松动砖墙',
  isInterior: true,
  defaultTime: 'night',
  defaultWeather: 'fog',
  leafType: 'crystal',
  walkBounds: { minX: -15.5, maxX: 15.5, minZ: -2.2, maxZ: 2.6 },
  camera: { height: 4.6, dist: 14.2, fov: 36, lookY: 2.0, minX: -10.5, maxX: 10.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['第三排松动暗砖墙真实滑移机关', '初代公爵湿气烘干碑文解码'],
};

/* ============================================================================
 * 本地工具：确定性伪随机 & 无污染平铺贴图复制 & 程序化高清 Canvas 贴图
 * ============================================================================ */
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTiledCopy(THREE, tracker, baseTex, rx = 1, ry = 1, srgb = true) {
  if (!baseTex) return null;
  let t = null;
  if (baseTex.image) {
    t = new THREE.CanvasTexture(baseTex.image);
  } else if (typeof baseTex.clone === 'function') {
    t = baseTex.clone();
  }
  if (!t) return null;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (srgb && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return tracker.tex(t);
}

function safePbrMaps(THREE, tracker, worldTex, kind, rx = 1, ry = 1) {
  try {
    const pack = worldTex?.pbrMaps?.(kind);
    const rawNormal = pack?.normalMap ?? worldTex?.normals?.[kind] ?? null;
    const rawBump = pack?.bumpMap ?? worldTex?.bumps?.[kind] ?? null;
    const rawRough = pack?.roughnessMap ?? worldTex?.roughness?.[kind] ?? null;
    const tile = (tex) => {
      if (!tex) return null;
      return (rx !== 1 || ry !== 1) ? makeTiledCopy(THREE, tracker, tex, rx, ry, false) : tex;
    };
    return {
      normalMap: tile(rawNormal),
      bumpMap: tile(rawBump),
      roughnessMap: tile(rawRough),
    };
  } catch (_) {
    return { normalMap: null, bumpMap: null, roughnessMap: null };
  }
}

/** 百年橡木桶身木板拼缝与酒渍贴图 */
function createBarrelStaveTexture(THREE, tracker) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = makeRng(88421);

  ctx.fillStyle = '#3d2415';
  ctx.fillRect(0, 0, 512, 512);

  const staves = 18;
  const sw = 512 / staves;
  for (let i = 0; i < staves; i++) {
    const x = i * sw;
    const tone = (rng() - 0.5) * 26;
    const r = Math.min(255, Math.max(20, 96 + tone));
    const g = Math.min(255, Math.max(14, 58 + tone * 0.72));
    const b = Math.min(255, Math.max(10, 34 + tone * 0.52));
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    ctx.fillRect(x + 1, 0, sw - 2, 512);

    for (let k = 0; k < 24; k++) {
      ctx.fillStyle = `rgba(22, 10, 4, ${0.06 + rng() * 0.1})`;
      ctx.fillRect(x + 2 + rng() * (sw - 5), 0, 1.4, 512);
    }
    ctx.fillStyle = 'rgba(18, 8, 3, 0.75)';
    ctx.fillRect(x, 0, 1.6, 512);
  }

  // 铁箍陈年锈迹与酒窖湿气暗带
  [78, 178, 334, 434].forEach((hy) => {
    const grad = ctx.createLinearGradient(0, hy - 18, 0, hy + 18);
    grad.addColorStop(0, 'rgba(18,12,8,0)');
    grad.addColorStop(0.5, 'rgba(18,10,6,0.52)');
    grad.addColorStop(1, 'rgba(18,12,8,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, hy - 18, 512, 36);
  });

  // 轻微暗红酒液渗痕
  for (let i = 0; i < 6; i++) {
    const sx = rng() * 512;
    const grad = ctx.createRadialGradient(sx, 256 + (rng() - 0.5) * 140, 4, sx, 256, 36 + rng() * 38);
    grad.addColorStop(0, 'rgba(92, 16, 28, 0.28)');
    grad.addColorStop(1, 'rgba(92, 16, 28, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 百年酒桶前盖：木板拼缝 + 维斯特利亚年份烙印 */
function createBarrelHeadTexture(THREE, tracker) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = makeRng(51923);

  ctx.fillStyle = '#4e2f1c';
  ctx.fillRect(0, 0, 512, 512);
  const planks = 7;
  const pw = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const d = (rng() - 0.5) * 20;
    ctx.fillStyle = `rgb(${(92 + d) | 0},${(56 + d * 0.7) | 0},${(32 + d * 0.5) | 0})`;
    ctx.fillRect(i * pw + 1.5, 0, pw - 3, 512);
    ctx.fillStyle = 'rgba(20,10,5,0.65)';
    ctx.fillRect(i * pw, 0, 2, 512);
  }

  // 外圈阴影与维斯特利亚雪莲年份焦灼烙印
  const rg = ctx.createRadialGradient(256, 256, 120, 256, 256, 252);
  rg.addColorStop(0, 'rgba(0,0,0,0)');
  rg.addColorStop(0.82, 'rgba(18,8,4,0.22)');
  rg.addColorStop(1, 'rgba(10,4,2,0.72)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(28, 14, 7, 0.72)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(256, 256, 164, 0, Math.PI * 2);
  ctx.stroke();

  // 六瓣冰莲简徽
  ctx.save();
  ctx.translate(256, 212);
  ctx.strokeStyle = 'rgba(34, 16, 8, 0.76)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.quadraticCurveTo(16, -34, 0, -56);
    ctx.quadraticCurveTo(-16, -34, 0, -10);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(28, 14, 6, 0.8)';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('VESTERIA', 256, 314);
  ctx.font = '22px Georgia, serif';
  ctx.fillText('RESERVE · 1184', 256, 350);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 初代公爵封印碑文：高分辨率冰蓝鎏金古篆与雪莲徽记 CanvasTexture */
function createSteleInscriptionTexture(THREE, tracker) {
  const w = 512;
  const h = 768;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  // 鎏金冰蓝外框
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.strokeStyle = '#f3d078';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  // 四角符文结
  const corners = [
    [48, 48], [w - 48, 48], [48, h - 48], [w - 48, h - 48],
  ];
  corners.forEach(([cx, cy]) => {
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 顶部初代公爵冰晶雪莲纹章
  ctx.save();
  ctx.translate(w * 0.5, 132);
  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 68);
  halo.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
  halo.addColorStop(0.55, 'rgba(56, 189, 248, 0.35)');
  halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(44, -24);
  ctx.lineTo(36, 26);
  ctx.lineTo(0, 56);
  ctx.lineTo(-36, 26);
  ctx.lineTo(-44, -24);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(13, -24, 0, -40);
    ctx.quadraticCurveTo(-13, -24, 0, -6);
    ctx.stroke();
  }
  ctx.restore();

  // 分隔魔导符文带
  const drawRuneDivider = (y) => {
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(w - 64, y);
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    for (let x = 96; x <= w - 96; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y - 7);
      ctx.lineTo(x + 7, y);
      ctx.lineTo(x, y + 7);
      ctx.lineTo(x - 7, y);
      ctx.closePath();
      ctx.fill();
    }
  };
  drawRuneDivider(218);

  // 古篆与封印遗训文本
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 28px "Microsoft YaHei", "SimSun", serif';
  ctx.fillText('初代维斯特利亚公爵 · 秘训', w * 0.5, 276);

  ctx.fillStyle = '#bae6fd';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('✦  SIGILLUM  GLACIEI  VESTERIA  ✦', w * 0.5, 316);

  const lines = [
    '霜花映雪之时，家门若临劫火，',
    '切勿恋守高堂，速入拱窟地窖。',
    '右壁纹章之下，第三排松动青砖，',
    '逐一内推错移，冰纹自开生门。',
    '循暗河渡石桥，直通北境雪径。',
  ];
  ctx.font = 'bold 25px "Microsoft YaHei", "SimSun", serif';
  lines.forEach((line, idx) => {
    const ly = 382 + idx * 54;
    ctx.fillStyle = idx === 2 || idx === 3 ? '#fef08a' : '#e0f2fe';
    ctx.fillText(line, w * 0.5, ly);
  });

  drawRuneDivider(648);

  ctx.fillStyle = '#93c5fd';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('“唯冰霜之裔，可见暗砖寒芒”', w * 0.5, 696);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 右壁暗砖墙上方：银蓝「初代维斯特利亚公爵纹章（盾牌与冰晶雪莲）」浮雕贴图 */
function createDukeCrestTexture(THREE, tracker) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');

  // 深青灰浮雕石底
  const bg = ctx.createRadialGradient(cx, cy, 24, cx, cy, 246);
  bg.addColorStop(0, '#334155');
  bg.addColorStop(0.72, '#1e293b');
  bg.addColorStop(1, '#0f172a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  // 银蓝浮雕圆框与符文刻度
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 206, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.strokeStyle = i % 3 === 0 ? '#bae6fd' : '#64748b';
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 190, cy + Math.sin(a) * 190);
    ctx.lineTo(cx + Math.cos(a) * 214, cy + Math.sin(a) * 214);
    ctx.stroke();
  }

  // 贵族骑士盾牌浮雕
  const sg = ctx.createLinearGradient(cx, 108, cx, 404);
  sg.addColorStop(0, '#64748b');
  sg.addColorStop(0.45, '#334155');
  sg.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(cx, 102);
  ctx.lineTo(cx + 126, 146);
  ctx.quadraticCurveTo(cx + 122, 296, cx, 404);
  ctx.quadraticCurveTo(cx - 122, 296, cx - 126, 146);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 9;
  ctx.stroke();

  // 冰晶雪莲中心
  ctx.save();
  ctx.translate(cx, 248);
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 95);
  glow.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
  glow.addColorStop(0.5, 'rgba(56, 189, 248, 0.45)');
  glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 95, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.fillStyle = i % 2 === 0 ? '#bae6fd' : '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(22, -52, 0, -96);
    ctx.quadraticCurveTo(-22, -52, 0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f0f9ff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 拱角微尘蛛网贴图 */
function createCobwebTexture(THREE, tracker) {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  ctx.strokeStyle = 'rgba(215, 228, 245, 0.34)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i <= 7; i++) {
    const a = (i / 7) * (Math.PI * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * sz, Math.sin(a) * sz);
    ctx.stroke();
  }
  for (let r = 34; r < sz; r += 34) {
    ctx.beginPath();
    for (let i = 0; i <= 7; i++) {
      const a = (i / 7) * (Math.PI * 0.5);
      const sag = i > 0 && i < 7 ? r * 0.92 : r;
      const x = Math.cos(a) * sag;
      const y = Math.sin(a) * sag;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/* ============================================================================
 * 主构建函数
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  const rng = makeRng(20260405);

  // ==========================================================================
  // 阶段 1 【精制】：深邃地下哥特石拱窟骨架 + 潮湿石板地 + 三处出口实体建筑
  // ==========================================================================

  // 1.1 共享基础材质（全壁挂高精石材/锻铁/橡木安全 PBR 法线与粗糙度贴图）
  const wetFloorSpec = worldTex?.wetCobble?.() || {};
  const floorMap = makeTiledCopy(THREE, tracker, wetFloorSpec.map, 11, 4, true);
  const floorRough = makeTiledCopy(THREE, tracker, wetFloorSpec.roughnessMap, 11, 4, false);
  const cobblePbr = safePbrMaps(THREE, tracker, worldTex, 'cobble', 11, 4);
  const wallPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 8, 2.2);
  const archPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 2.2, 3.0);
  const sideWallPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 3.2, 2.2);
  const trimPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 1.6, 1.6);
  const vaultPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 8, 3);
  const walnutPbr = safePbrMaps(THREE, tracker, worldTex, 'walnut', 2, 2);
  const ironPbr = safePbrMaps(THREE, tracker, worldTex, 'iron', 2, 2);

  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa9be,
    map: floorMap,
    normalMap: cobblePbr.normalMap,
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughnessMap: floorRough || cobblePbr.roughnessMap,
    roughness: 0.42,
    metalness: 0.16,
  }));

  const darkStoneBase = worldTex?.stoneWall?.('dark') || null;
  const wallStoneTex = makeTiledCopy(THREE, tracker, darkStoneBase, 8, 2.2, true);
  const archStoneTex = makeTiledCopy(THREE, tracker, darkStoneBase, 1.5, 3.0, true);
  const sideWallTex = makeTiledCopy(THREE, tracker, darkStoneBase, 3.2, 2.2, true);

  const wallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b8698,
    map: wallStoneTex,
    normalMap: wallPbr.normalMap,
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: wallPbr.roughnessMap,
    roughness: 0.86,
    metalness: 0.06,
  }));
  const archStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x677285,
    map: archStoneTex,
    normalMap: archPbr.normalMap,
    normalScale: new THREE.Vector2(0.98, 0.98),
    roughnessMap: archPbr.roughnessMap,
    roughness: 0.80,
    metalness: 0.08,
  }));
  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8793a8,
    normalMap: trimPbr.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: trimPbr.roughnessMap,
    roughness: 0.72,
    metalness: 0.09,
  }));
  const sideWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f7b8e,
    map: sideWallTex,
    normalMap: sideWallPbr.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: sideWallPbr.roughnessMap,
    roughness: 0.88,
    metalness: 0.06,
  }));

  const darkWoodTex = makeTiledCopy(THREE, tracker, worldTex?.woodPlanks?.('dark')?.map, 2, 2, true);
  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c573c,
    map: darkWoodTex,
    normalMap: walnutPbr.normalMap,
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughnessMap: walnutPbr.roughnessMap,
    roughness: 0.76,
    metalness: 0.05,
  }));
  const agedOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x553623,
    normalMap: walnutPbr.normalMap,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: walnutPbr.roughnessMap,
    roughness: 0.80,
    metalness: 0.04,
  }));
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x222731,
    normalMap: ironPbr.normalMap,
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughnessMap: ironPbr.roughnessMap,
    roughness: 0.42,
    metalness: 0.86,
  }));
  const rustyIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2c26,
    normalMap: ironPbr.normalMap,
    normalScale: new THREE.Vector2(0.70, 0.70),
    roughnessMap: ironPbr.roughnessMap,
    roughness: 0.60,
    metalness: 0.74,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9ad57,
    bumpMap: ironPbr.bumpMap,
    bumpScale: 0.008,
    roughnessMap: ironPbr.roughnessMap,
    roughness: 0.26,
    metalness: 0.88,
  }));
  const mossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c4738,
    roughness: 0.94,
    metalness: 0.02,
  }));

  // 1.2 潮湿青石地面与排水铁栅
  const floorMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(38, 13.6)), floorMat);
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, 0, -0.4);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // 嵌入式铸铁排水篦子（两处，贴平地面不影响行走）
  [-7.2, 7.6].forEach((gx, idx) => {
    const gz = idx === 0 ? 0.95 : 1.15;
    const grateG = new THREE.Group();
    const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.024, 0.62)), wroughtIronMat);
    grateG.add(frame);
    const pit = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.8, 0.5)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0x050912 }))
    );
    pit.rotation.x = -Math.PI * 0.5;
    pit.position.y = 0.013;
    grateG.add(pit);
    for (let b = -3; b <= 3; b++) {
      const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.028, 0.52)), wroughtIronMat);
      bar.position.set(b * 0.11, 0.008, 0);
      grateG.add(bar);
    }
    grateG.position.set(gx, 0.004, gz);
    root.add(grateG);
  });

  // 1.3 后壁、侧壁与深邃桶形石拱穹顶
  const backWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 8.6, 0.8)), wallMat);
  backWall.position.set(0, 4.3, -6.2);
  backWall.receiveShadow = true;
  root.add(backWall);

  // 后墙踢脚石台与潮湿苔藓边缘
  const plinthBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.0, 0.62, 0.42)), trimStoneMat);
  plinthBack.position.set(0, 0.31, -5.65);
  root.add(plinthBack);

  const leftWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.8, 8.6, 12.2)), sideWallMat);
  leftWall.position.set(-16.9, 4.3, -0.4);
  root.add(leftWall);

  const rightWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.8, 8.6, 12.2)), sideWallMat);
  rightWall.position.set(16.7, 4.3, -0.4);
  root.add(rightWall);

  // 地下桶形拱顶壳体（挂高精石材 PBR 法线，沿 X 轴延展，兼容 far 层无损探测）
  const vaultGeo = tracker.geo(new THREE.CylinderGeometry(6.35, 6.35, 36.2, 28, 1, true, 0, Math.PI));
  const vaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b5568,
    map: makeTiledCopy(THREE, tracker, darkStoneBase, 8, 3, true),
    normalMap: vaultPbr.normalMap,
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: vaultPbr.roughnessMap,
    roughness: 0.90,
    metalness: 0.05,
    side: THREE.BackSide,
  }));
  const vaultCeiling = new THREE.Mesh(vaultGeo, vaultMat);
  vaultCeiling.rotation.set(0, 0, Math.PI * 0.5);
  vaultCeiling.scale.set(0.62, 1.0, 1.0);
  vaultCeiling.position.set(0, 4.55, -0.75);
  root.add(vaultCeiling);

  // ==========================================================================
  // 真正立体横纵石拱肋（TubeGeometry 主脊肋 + 双纵桁肋 + 横向拱肋 + 四分交叉肋 + 石拱券块）
  // ==========================================================================
  const ridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-16.2, 8.38, -0.75),
    new THREE.Vector3(-5.0, 8.38, -0.75),
    new THREE.Vector3(5.0, 8.38, -0.75),
    new THREE.Vector3(16.0, 8.38, -0.75),
  ]);
  const spineBeam = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(ridgeCurve, 36, 0.24, 8, false)),
    archStoneMat
  );
  root.add(spineBeam);

  // 两条辅纵石肋（划分出真实中世纪石砌穹顶藻井纵格）
  [
    { y: 7.42, z: -3.55 },
    { y: 7.64, z: 1.72 },
  ].forEach((lr) => {
    const lCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-16.2, lr.y, lr.z),
      new THREE.Vector3(0.0, lr.y, lr.z),
      new THREE.Vector3(16.0, lr.y, lr.z),
    ]);
    const lRib = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(lCurve, 28, 0.155, 8, false)),
      archStoneMat
    );
    root.add(lRib);
  });

  // 连续 6 道中世纪复合石柱墩 + 立体横向 TubeGeometry 拱肋 & 楔形石拱券块 + 跨间交叉肋拱 + 拱心花结
  const archXs = [-14.2, -8.8, -3.4, 2.0, 7.4, 12.6];
  const cobwebTex = createCobwebTexture(THREE, tracker);
  const cobwebMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: cobwebTex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  // 复合中世纪石墩构件（车削八角基座 + 主墩 + 三附壁半柱 + 雕花喇叭起券柱头）
  const pierPlinthProfile = [
    new THREE.Vector2(0.84, 0.0),
    new THREE.Vector2(0.84, 0.22),
    new THREE.Vector2(0.76, 0.34),
    new THREE.Vector2(0.68, 0.52),
    new THREE.Vector2(0.58, 0.62),
  ];
  const pierPlinthGeo = tracker.geo(new THREE.LatheGeometry(pierPlinthProfile, 8));
  const pierCapProfile = [
    new THREE.Vector2(0.52, 0.0),
    new THREE.Vector2(0.58, 0.14),
    new THREE.Vector2(0.74, 0.34),
    new THREE.Vector2(0.82, 0.46),
  ];
  const pierCapLatheGeo = tracker.geo(new THREE.LatheGeometry(pierCapProfile, 8));
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.96, 4.12, 1.04));
  const pierShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.175, 4.05, 10));
  const pierBeltGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.18, 1.24));
  const pierAbacusGeo = tracker.geo(new THREE.BoxGeometry(1.34, 0.24, 1.38));

  // 横向拱肋 3D 连续平滑曲线（TubeGeometry）
  const transPts = [];
  for (let s = 0; s <= 12; s++) {
    const t = s / 12;
    const angle = Math.PI * (0.04 + t * 0.72);
    transPts.push(new THREE.Vector3(0, 4.6 + Math.sin(angle) * 3.8, -0.75 - Math.cos(angle) * 5.05));
  }
  const transRibCurve = new THREE.CatmullRomCurve3(transPts);
  const transRibTubeGeo = tracker.geo(new THREE.TubeGeometry(transRibCurve, 30, 0.27, 8, false));
  const transMoldTubeGeo = tracker.geo(new THREE.TubeGeometry(transRibCurve, 26, 0.13, 6, false));
  const voussoirGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.36, 0.52));
  const keystoneBossGeo = tracker.geo(new THREE.CylinderGeometry(0.46, 0.38, 0.32, 8));

  archXs.forEach((ax, idx) => {
    // 1. 复合石柱墩（基座 + 主墩 + 三附壁石半柱 + 中腰线脚 + 车削柱头 + 冠石）
    const pPlinth = new THREE.Mesh(pierPlinthGeo, trimStoneMat);
    pPlinth.position.set(ax, 0, -5.32);
    pPlinth.rotation.y = Math.PI / 8;

    const pier = new THREE.Mesh(pierGeo, archStoneMat);
    pier.position.set(ax, 2.54, -5.35);
    pier.castShadow = true;
    pier.receiveShadow = true;

    const shaftC = new THREE.Mesh(pierShaftGeo, trimStoneMat);
    shaftC.position.set(ax, 2.54, -4.80);
    const shaftL = new THREE.Mesh(pierShaftGeo, archStoneMat);
    shaftL.position.set(ax - 0.46, 2.54, -5.02);
    const shaftR = new THREE.Mesh(pierShaftGeo, archStoneMat);
    shaftR.position.set(ax + 0.46, 2.54, -5.02);

    const belt = new THREE.Mesh(pierBeltGeo, trimStoneMat);
    belt.position.set(ax, 2.45, -5.32);
    const pCapBell = new THREE.Mesh(pierCapLatheGeo, trimStoneMat);
    pCapBell.position.set(ax, 4.38, -5.30);
    pCapBell.rotation.y = Math.PI / 8;
    const pAbacus = new THREE.Mesh(pierAbacusGeo, trimStoneMat);
    pAbacus.position.set(ax, 4.86, -5.30);
    root.add(pPlinth, pier, shaftC, shaftL, shaftR, belt, pCapBell, pAbacus);

    // 2. 真正立体横向石拱肋（主 TubeGeometry + 腹线子肋 + 13 块交替起伏楔形石拱券块）
    const mainRib = new THREE.Mesh(transRibTubeGeo, archStoneMat);
    mainRib.position.x = ax;
    const subRib = new THREE.Mesh(transMoldTubeGeo, trimStoneMat);
    subRib.position.set(ax, -0.18, 0);
    root.add(mainRib, subRib);

    const voussoirCount = 13;
    for (let s = 0; s < voussoirCount; s++) {
      const t = s / (voussoirCount - 1);
      const angle = Math.PI * (0.04 + t * 0.72);
      const rz = -0.75 - Math.cos(angle) * 5.05;
      const ry = 4.6 + Math.sin(angle) * 3.8;
      const vBlock = new THREE.Mesh(voussoirGeo, s % 2 === 0 ? archStoneMat : trimStoneMat);
      const bump = s % 2 === 0 ? 1.05 : 0.94;
      vBlock.scale.set(bump, bump, 1.0);
      vBlock.position.set(ax, ry + 0.08, rz);
      vBlock.rotation.x = angle - Math.PI * 0.5;
      root.add(vBlock);
    }

    // 雕花八角拱心锁石
    const key = new THREE.Mesh(keystoneBossGeo, trimStoneMat);
    key.position.set(ax, 8.32, -0.75);
    key.rotation.y = Math.PI / 8;
    root.add(key);

    // 拱墩底部的阴湿青苔斑（保留 0x2c4738 供 near 层无损换簇）
    const moss = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.16, 0.38)), mossMat);
    moss.position.set(ax, 0.09, -4.64);
    root.add(moss);

    // 3. 跨间四分交叉石拱肋（Quadripartite Cross-Vault Ribs）+ 拱心雕花圆石 + 蛛网 + 后壁盲拱环
    if (idx < archXs.length - 1) {
      const nextAx = archXs[idx + 1];
      const midX = (ax + nextAx) * 0.5;

      const diagA = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ax, 4.86, -5.22),
        new THREE.Vector3(ax + (nextAx - ax) * 0.28, 7.22, -3.25),
        new THREE.Vector3(midX, 8.34, -0.75),
        new THREE.Vector3(nextAx - (nextAx - ax) * 0.22, 7.65, 1.65),
        new THREE.Vector3(nextAx, 6.82, 3.22),
      ]);
      const diagB = new THREE.CatmullRomCurve3([
        new THREE.Vector3(nextAx, 4.86, -5.22),
        new THREE.Vector3(nextAx - (nextAx - ax) * 0.28, 7.22, -3.25),
        new THREE.Vector3(midX, 8.34, -0.75),
        new THREE.Vector3(ax + (nextAx - ax) * 0.22, 7.65, 1.65),
        new THREE.Vector3(ax, 6.82, 3.22),
      ]);
      const ribDiagA = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(diagA, 24, 0.165, 7, false)), archStoneMat);
      const ribDiagB = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(diagB, 24, 0.165, 7, false)), archStoneMat);
      const midBoss = new THREE.Mesh(keystoneBossGeo, trimStoneMat);
      midBoss.scale.setScalar(0.88);
      midBoss.position.set(midX, 8.30, -0.75);
      root.add(ribDiagA, ribDiagB, midBoss);

      const web = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.4, 1.4)), cobwebMat);
      web.position.set(ax + 1.15, 5.25, -5.58);
      root.add(web);

      // 后壁浅凹哥特拱盲窗框（保留 radius 1.85 at y=3.85, z=-5.72 兼容 far 层探测）
      const archRing = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(1.85, 0.18, 8, 18, Math.PI)),
        trimStoneMat
      );
      archRing.position.set(midX, 3.85, -5.72);
      root.add(archRing);
    }
  });

  // 共享中世纪拱门石券砌块构造器（高精石材 PBR 法线放射状楔石 + 突出拱心石 + 起券石座）
  function addStoneArchVoussoirs(parent, {
    radius = 0.85,
    count = 11,
    blockW = 0.26,
    blockH = 0.22,
    depth = 0.44,
    cx = 0,
    cy = 2.8,
    cz = 0,
    rotY = 0,
  }) {
    const ag = new THREE.Group();
    ag.position.set(cx, cy, cz);
    ag.rotation.y = rotY;
    const vGeo = tracker.geo(new THREE.BoxGeometry(blockW, blockH, depth));
    for (let i = 0; i < count; i++) {
      const a = (i / (count - 1)) * Math.PI;
      const isKey = i === Math.floor(count * 0.5);
      const alt = i % 2 === 0;
      const stone = new THREE.Mesh(vGeo, (isKey || alt) ? trimStoneMat : archStoneMat);
      const rRad = radius + (isKey ? 0.05 : 0);
      stone.position.set(Math.cos(a) * rRad, Math.sin(a) * rRad, isKey ? 0.03 : 0);
      stone.rotation.z = a - Math.PI * 0.5;
      if (isKey) stone.scale.set(1.22, 1.38, 1.18);
      else if (alt) stone.scale.set(1.06, 1.10, 1.05);
      ag.add(stone);
    }
    // 两侧起券石帽座
    [-radius, radius].forEach((ix) => {
      const impost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(blockW * 1.45, 0.16, depth * 1.14)), trimStoneMat);
      impost.position.set(ix, -0.06, 0);
      ag.add(impost);
    });
    parent.add(ag);
    return ag;
  }

  // 后墙高处铁栅透气小气窗（透入极细微的一缕冷月/雷电微光）
  const ventGroup = new THREE.Group();
  ventGroup.position.set(-2.2, 5.55, -5.76);
  const ventGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.42 }));
  const ventBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.5, 0.62)), ventGlowMat);
  ventGroup.add(ventBack);
  const ventFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.78, 0.24)), trimStoneMat);
  ventFrame.position.z = -0.14;
  ventGroup.add(ventFrame);
  for (let i = -3; i <= 3; i++) {
    const vBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.64, 6)), wroughtIronMat);
    vBar.position.set(i * 0.2, 0, 0.05);
    ventGroup.add(vBar);
  }
  root.add(ventGroup);

  const ventShaft = H.createVolumetricShaft(tracker, {
    topR: 0.48,
    botR: 1.55,
    height: 8.6,
    color: 0x93c5fd,
    opacity: 0.1,
  });
  ventShaft.mesh.position.set(-2.2, 2.1, -3.1);
  ventShaft.mesh.rotation.set(0.56, 0, 0.06);
  root.add(ventShaft.mesh);

  // 1.4 权威出口生成（严格对齐 world-map-registry.js）
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    {
      kitchen: { x: -14.2, z: -1.0, spawnX: -12.3, spawnZ: -0.7, color: 0xfbbf24 },
      hallway: { x: -14.2, z: 1.4, spawnX: -12.3, spawnZ: 1.4, color: 0x93c5fd },
      secret: { x: 14.0, z: 0.2, spawnX: 12.1, spawnZ: 0.4, color: 0x38bdf8 },
    },
    SCENE_META.walkBounds
  );

  // 1.5 出口实体建筑 A：左侧厨房潮湿石阶 + 顶部微透暖黄灶火木门
  const kitchenExit = new THREE.Group();
  kitchenExit.position.set(-14.6, 0, -1.45);
  const stepMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8995a8,
    map: makeTiledCopy(THREE, tracker, wetFloorSpec.map, 1.2, 0.6, true),
    roughness: 0.56,
    metalness: 0.12,
  }));
  for (let i = 0; i < 8; i++) {
    const tread = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.28 + i * 0.28, 1.85)), stepMat);
    tread.position.set(-i * 0.28, (0.28 + i * 0.28) * 0.5, 0);
    tread.receiveShadow = true;
    kitchenExit.add(tread);
  }
  // 石阶护墙与锻铁扶手
  const stairWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 1.35, 0.22)), archStoneMat);
  stairWall.position.set(-1.05, 1.15, 0.98);
  stairWall.rotation.z = -0.68;
  kitchenExit.add(stairWall);

  const railBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.95, 8)), wroughtIronMat);
  railBar.position.set(-0.98, 2.02, 0.98);
  railBar.rotation.z = Math.PI * 0.5 - 0.72;
  kitchenExit.add(railBar);

  // 顶部微开的厨房地窖厚橡木门与高精石材拱券门框 + 暖黄灶火光幕
  const kitchenDoorFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 2.8, 2.05)), trimStoneMat);
  kitchenDoorFrame.position.set(-1.98, 3.55, 0);
  kitchenExit.add(kitchenDoorFrame);
  addStoneArchVoussoirs(kitchenExit, {
    radius: 0.96,
    count: 11,
    blockW: 0.24,
    blockH: 0.24,
    depth: 0.42,
    cx: -1.86,
    cy: 4.72,
    cz: 0,
    rotY: Math.PI * 0.5,
  });

  const kitchenGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffc66e }));
  const kitchenGlowPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.56, 2.45)), kitchenGlowMat);
  kitchenGlowPane.rotation.y = Math.PI * 0.5;
  kitchenGlowPane.position.set(-1.81, 3.48, 0);
  kitchenExit.add(kitchenGlowPane);

  const kitchenDoorLeaf = new THREE.Group();
  kitchenDoorLeaf.position.set(-1.76, 3.48, -0.76);
  kitchenDoorLeaf.rotation.y = -0.52;
  const kWood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.42, 1.48)), darkWoodMat);
  kWood.position.z = 0.74;
  kitchenDoorLeaf.add(kWood);
  [-0.78, 0, 0.78].forEach((hy) => {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.17, 0.1, 1.38)), wroughtIronMat);
    strap.position.set(0, hy, 0.72);
    kitchenDoorLeaf.add(strap);
  });
  const kRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.08, 0.02, 8, 14)), brassMat);
  kRing.rotation.y = Math.PI * 0.5;
  kRing.position.set(0.09, -0.05, 1.24);
  kitchenDoorLeaf.add(kRing);
  kitchenExit.add(kitchenDoorLeaf);

  const kitchenLight = new THREE.PointLight(0xffad4d, 3.6, 13.5, 1.5);
  kitchenLight.position.set(-0.9, 3.8, 0.25);
  kitchenExit.add(kitchenLight);

  const kitchenShaft = H.createVolumetricShaft(tracker, {
    topR: 0.55,
    botR: 1.95,
    height: 6.4,
    color: 0xffd082,
    opacity: 0.22,
  });
  kitchenShaft.mesh.position.set(-0.25, 2.15, 0.1);
  kitchenShaft.mesh.rotation.set(0.06, 0, -0.78);
  kitchenExit.add(kitchenShaft.mesh);

  // 厨房阶梯旁的倒挂风干香草束与蒜辫（增添贵族庄园生活烟火气）
  const herbMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b5e36, roughness: 0.9 }));
  const garlicMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe9e2cf, roughness: 0.78 }));
  [-0.55, -0.25].forEach((hz, hi) => {
    const bundle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.42, 7)), herbMat);
    bundle.rotation.x = Math.PI;
    bundle.position.set(-1.35 + hi * 0.25, 3.95, 1.05 + hz * 0.2);
    kitchenExit.add(bundle);
  });
  for (let gi = 0; gi < 4; gi++) {
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 8, 8)), garlicMat);
    bulb.position.set(-0.85, 3.95 - gi * 0.11, 1.04);
    kitchenExit.add(bulb);
  }
  root.add(kitchenExit);

  // 1.6 出口实体建筑 B：左侧偏前隐蔽铁艺暗阶小门（高精 PBR 拱门石券，通往公爵府长廊）
  const hallwayExit = new THREE.Group();
  hallwayExit.position.set(-16.1, 0, 1.45);
  const hwFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 3.05, 1.72)), trimStoneMat);
  hwFrame.position.set(0, 1.52, 0);
  hallwayExit.add(hwFrame);
  addStoneArchVoussoirs(hallwayExit, {
    radius: 0.80,
    count: 11,
    blockW: 0.22,
    blockH: 0.22,
    depth: 0.46,
    cx: 0.14,
    cy: 2.86,
    cz: 0,
    rotY: Math.PI * 0.5,
  });

  const hwBackMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.82,
    roughness: 0.3,
  }));
  const hwBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.32, 2.68)), hwBackMat);
  hwBack.rotation.y = Math.PI * 0.5;
  hwBack.position.set(0.22, 1.48, 0);
  hallwayExit.add(hwBack);

  // 复古铁艺栏门栅条与黄铜门环
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 2.65, 6)), wroughtIronMat);
    bar.position.set(0.28, 1.48, i * 0.18);
    hallwayExit.add(bar);
  }
  [0.65, 1.55, 2.45].forEach((ry) => {
    const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.06, 1.32)), wroughtIronMat);
    hBar.position.set(0.28, ry, 0);
    hallwayExit.add(hBar);
  });
  const hwStep1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.16, 1.6)), stepMat);
  hwStep1.position.set(0.45, 0.08, 0);
  const hwStep2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.34, 1.46)), stepMat);
  hwStep2.position.set(0.34, 0.17, 0);
  hallwayExit.add(hwStep1, hwStep2);

  const hallwayLight = new THREE.PointLight(0x9ec5ff, 2.1, 9.5, 1.6);
  hallwayLight.position.set(0.95, 2.45, 0);
  hallwayExit.add(hallwayLight);
  root.add(hallwayExit);

  // ==========================================================================
  // 阶段 2 【再精细化】：百年橡木巨桶双排阵 + 琉璃藏酒格架 + 初代公爵石碑 + 第三排松动暗砖墙
  // ==========================================================================

  // 2.1 6 座巨型卧式百年橡木酒桶（高精弧腹 LatheGeometry + 6 道宽扁锻铁箍圈铆钉 + 木质斜撑酒架 + 精雕黄铜龙头）
  const staveTex = createBarrelStaveTexture(THREE, tracker);
  const headTex = createBarrelHeadTexture(THREE, tracker);
  const barrelHullMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: staveTex,
    normalMap: walnutPbr.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: walnutPbr.roughnessMap,
    roughness: 0.70,
    metalness: 0.06,
  }));
  const barrelHeadMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: headTex,
    normalMap: walnutPbr.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: walnutPbr.roughnessMap,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const winePoolMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x4c0519,
    emissive: 0x3b0712,
    emissiveIntensity: 0.25,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
  }));

  // 预构建高精 20 段弧腹桶身 LatheGeometry（含两端真实斜削收口桶唇 Chime Rim）
  function barrelRadiusAtZ(zUnit) {
    const t = Math.max(0, Math.min(1, (zUnit + 1.04) / 2.08));
    return 0.665 + Math.pow(Math.sin(t * Math.PI), 0.85) * 0.195;
  }
  const stavePoints = [
    new THREE.Vector2(0.61, -0.95),
    new THREE.Vector2(0.61, -1.04),
  ];
  const bellySteps = 18;
  for (let i = 0; i <= bellySteps; i++) {
    const t = i / bellySteps;
    const y = (t - 0.5) * 2.08;
    const r = barrelRadiusAtZ(y);
    stavePoints.push(new THREE.Vector2(r, y));
  }
  stavePoints.push(new THREE.Vector2(0.61, 1.04), new THREE.Vector2(0.61, 0.95));

  const barrelHullGeo = tracker.geo(new THREE.LatheGeometry(stavePoints, 28));
  barrelHullGeo.rotateX(Math.PI * 0.5); // 卧式沿 Z 轴朝向镜头
  const barrelHeadGeo = tracker.geo(new THREE.CircleGeometry(0.63, 28));
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.020, 6, 6));

  // 预构建 6 道宽扁锻铁箍圈锥面环几何体（精准贴合弧腹斜率）
  const hoopSpecs = [
    { z: -0.93, w: 0.085 },
    { z: -0.56, w: 0.072 },
    { z: -0.22, w: 0.070 },
    { z: 0.22, w: 0.070 },
    { z: 0.56, w: 0.072 },
    { z: 0.93, w: 0.085 },
  ].map((hs) => {
    const rBack = barrelRadiusAtZ(hs.z - hs.w * 0.5) + 0.012;
    const rFront = barrelRadiusAtZ(hs.z + hs.w * 0.5) + 0.012;
    const geo = tracker.geo(new THREE.CylinderGeometry(rFront, rBack, hs.w, 28, 1, true));
    geo.rotateX(Math.PI * 0.5);
    return { ...hs, geo, rMid: (rBack + rFront) * 0.5 };
  });

  // 精雕黄铜龙头：车削锥栓 + 法兰盘 + S 弯流酒管（TubeGeometry）+ 雕花 T 形旋阀
  const spigotConeProfile = [
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.068, 0.024),
    new THREE.Vector2(0.044, 0.036),
    new THREE.Vector2(0.036, 0.14),
    new THREE.Vector2(0.046, 0.16),
    new THREE.Vector2(0.034, 0.19),
  ];
  const spigotBaseGeo = tracker.geo(new THREE.LatheGeometry(spigotConeProfile, 14));
  spigotBaseGeo.rotateX(Math.PI * 0.5);
  const spigotBendCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0.15),
    new THREE.Vector3(0, -0.005, 0.24),
    new THREE.Vector3(0, -0.045, 0.29),
    new THREE.Vector3(0, -0.125, 0.295),
  ]);
  const spigotSpoutGeo = tracker.geo(new THREE.TubeGeometry(spigotBendCurve, 14, 0.023, 10, false));

  function createGiantWineBarrel({ scale = 1.0, withBasin = true, interactiveRef = false } = {}) {
    const g = new THREE.Group();
    const barrelBody = new THREE.Group();
    barrelBody.position.y = 1.08 * scale;
    g.add(barrelBody);

    // 高精弧腹百年橡木桶身
    const hull = new THREE.Mesh(barrelHullGeo, barrelHullMat);
    hull.scale.setScalar(scale);
    hull.castShadow = true;
    hull.receiveShadow = true;
    barrelBody.add(hull);

    // 内凹端盖与顶部注酒木栓
    const frontHead = new THREE.Mesh(barrelHeadGeo, barrelHeadMat);
    frontHead.scale.setScalar(scale);
    frontHead.position.z = 0.945 * scale;
    const backHead = new THREE.Mesh(barrelHeadGeo, barrelHeadMat);
    backHead.scale.setScalar(scale);
    backHead.rotation.y = Math.PI;
    backHead.position.z = -0.945 * scale;
    const bung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065 * scale, 0.055 * scale, 0.06 * scale, 10)), agedOakMat);
    bung.position.set(0, 0.875 * scale, 0);
    barrelBody.add(frontHead, backHead, bung);

    // 6 道宽扁锻铁箍圈 + 搭接铁片 + 锤锻铆钉
    hoopSpecs.forEach((hs) => {
      const hoop = new THREE.Mesh(hs.geo, rustyIronMat);
      hoop.scale.setScalar(scale);
      hoop.position.z = hs.z * scale;
      barrelBody.add(hoop);
      const lapPlate = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.11 * scale, 0.026 * scale, (hs.w + 0.014) * scale)),
        wroughtIronMat
      );
      lapPlate.position.set(0, (hs.rMid + 0.01) * scale, hs.z * scale);
      barrelBody.add(lapPlate);

      for (let r = 0; r < 10; r++) {
        const a = (r / 10) * Math.PI * 2;
        const rv = new THREE.Mesh(rivetGeo, wroughtIronMat);
        rv.scale.setScalar(scale);
        rv.position.set(Math.cos(a) * (hs.rMid + 0.012) * scale, Math.sin(a) * (hs.rMid + 0.012) * scale, hs.z * scale);
        barrelBody.add(rv);
      }
    });

    // 精雕黄铜酒栓龙头（带法兰护盘、S 弯酒嘴与旋阀手柄）
    const spigotG = new THREE.Group();
    spigotG.position.set(0, -0.34 * scale, 0.95 * scale);
    const escutcheon = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088 * scale, 0.095 * scale, 0.02 * scale, 14)), brassMat);
    escutcheon.rotation.x = Math.PI * 0.5;
    const baseCone = new THREE.Mesh(spigotBaseGeo, brassMat);
    baseCone.scale.setScalar(scale);
    const curvedSpout = new THREE.Mesh(spigotSpoutGeo, brassMat);
    curvedSpout.scale.setScalar(scale);
    const valveStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024 * scale, 0.028 * scale, 0.14 * scale, 10)), brassMat);
    valveStem.position.set(0, 0.068 * scale, 0.175 * scale);
    const handleBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014 * scale, 0.014 * scale, 0.22 * scale, 8)), brassMat);
    handleBar.rotation.z = Math.PI * 0.5;
    handleBar.position.set(0, 0.135 * scale, 0.175 * scale);
    [-0.11 * scale, 0.11 * scale].forEach((kx) => {
      const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024 * scale, 8, 8)), brassMat);
      knob.position.set(kx, 0.135 * scale, 0.175 * scale);
      spigotG.add(knob);
    });
    spigotG.add(escutcheon, baseCone, curvedSpout, valveStem, handleBar);
    barrelBody.add(spigotG);

    // 重型木质斜撑酒架底座（纵向双大梁 + 弧形托鞍 + 45° 斜撑木方 + 锻铁加固角码）
    [-0.60 * scale, 0.60 * scale].forEach((cz) => {
      const sleeper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66 * scale, 0.24 * scale, 0.26 * scale)), agedOakMat);
      sleeper.position.set(0, 0.12 * scale, cz);
      g.add(sleeper);
      [-0.64 * scale, 0.64 * scale].forEach((wx) => {
        const chock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30 * scale, 0.42 * scale, 0.24 * scale)), darkWoodMat);
        chock.position.set(wx, 0.36 * scale, cz);
        chock.rotation.z = wx < 0 ? -0.44 : 0.44;
        // 45° 木质斜撑（Mortise-and-tenon Knee Brace）与锻铁角码
        const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14 * scale, 0.48 * scale, 0.16 * scale)), agedOakMat);
        brace.position.set(wx * 0.72, 0.26 * scale, cz);
        brace.rotation.z = wx < 0 ? 0.68 : -0.68;
        const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18 * scale, 0.14 * scale, 0.28 * scale)), wroughtIronMat);
        bracket.position.set(wx * 1.06, 0.18 * scale, cz);
        g.add(chock, brace, bracket);
      });
    });
    // 前后纵连稳固横木
    [-0.68 * scale, 0.68 * scale].forEach((sx) => {
      const runner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18 * scale, 0.16 * scale, 1.56 * scale)), agedOakMat);
      runner.position.set(sx, 0.08 * scale, 0);
      g.add(runner);
    });

    // 滴酒木盆与宝石红酒涟漪
    let rippleMat = null;
    let rippleMesh = null;
    let dropMesh = null;
    if (withBasin) {
      const basinG = new THREE.Group();
      basinG.position.set(0, 0, 1.24 * scale);
      const tub = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.32 * scale, 0.25 * scale, 0.24 * scale, 16, 1, true)),
        darkWoodMat
      );
      tub.position.y = 0.12 * scale;
      const tubBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.25 * scale, 0.25 * scale, 0.04 * scale, 16)), agedOakMat);
      tubBot.position.y = 0.02 * scale;
      const tubBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29 * scale, 0.015 * scale, 6, 18)), rustyIronMat);
      tubBand.rotation.x = Math.PI * 0.5;
      tubBand.position.y = 0.14 * scale;
      const liquid = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.28 * scale, 16)), winePoolMat);
      liquid.rotation.x = -Math.PI * 0.5;
      liquid.position.y = 0.19 * scale;
      basinG.add(tub, tubBot, tubBand, liquid);

      if (interactiveRef) {
        rippleMat = tracker.mat(new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        }));
        rippleMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.04, 0.09, 20)), rippleMat);
        rippleMesh.rotation.x = -Math.PI * 0.5;
        rippleMesh.position.y = 0.205 * scale;
        basinG.add(rippleMesh);

        dropMesh = new THREE.Mesh(
          tracker.geo(new THREE.SphereGeometry(0.036, 10, 10)),
          tracker.mat(new THREE.MeshStandardMaterial({
            color: 0xe11d48,
            emissive: 0xbe123c,
            emissiveIntensity: 1.4,
            roughness: 0.1,
          }))
        );
        dropMesh.visible = false;
        dropMesh.position.set(0, 0.62 * scale, 0);
        basinG.add(dropMesh);
      }
      g.add(basinG);
    }

    return { group: g, barrelBody, spigotG, rippleMat, rippleMesh, dropMesh };
  }

  // 部署双排共 6 座巨型橡木桶（下排 4 座 + 上排叠放 2 座）
  const barrelSpecs = [
    { x: -10.7, y: 0, z: -4.05, ry: 0.12, s: 1.0, basin: true, inter: false },
    { x: -8.1, y: 0, z: -4.12, ry: 0.04, s: 0.96, basin: true, inter: false },
    { x: -4.8, y: 0, z: -3.55, ry: 0.0, s: 1.08, basin: true, inter: true }, // 核心可轻叩巨桶
    { x: -2.05, y: 0, z: -4.08, ry: -0.08, s: 0.98, basin: true, inter: false },
    { x: -9.4, y: 1.78, z: -4.25, ry: 0.06, s: 0.88, basin: false, inter: false },
    { x: -3.4, y: 1.84, z: -4.18, ry: -0.03, s: 0.9, basin: false, inter: false },
  ];

  let heroBarrel = null;
  barrelSpecs.forEach((bs) => {
    const b = createGiantWineBarrel({ scale: bs.s, withBasin: bs.basin, interactiveRef: bs.inter });
    b.group.position.set(bs.x, bs.y, bs.z);
    b.group.rotation.y = bs.ry;
    root.add(b.group);
    if (bs.inter) heroBarrel = b;
  });

  // 重型双层木质斜撑叠桶龙门架（立柱 + 横承梁 + 45° 交叉斜撑木方 + 锻铁加固箍板）
  [
    { gx: -9.4, gz: -4.22, topY: 1.80 },
    { gx: -3.4, gz: -4.16, topY: 1.86 },
  ].forEach(({ gx, gz, topY }) => {
    const frameG = new THREE.Group();
    frameG.position.set(gx, 0, gz);
    // 前后两条重型主托梁
    [-0.52, 0.52].forEach((dz) => {
      const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.45, 0.18, 0.22)), agedOakMat);
      beam.position.set(0, topY, dz);
      frameG.add(beam);
      // 两侧承重立柱 + 45° 斜撑木臂 + 铁夹板
      [-1.58, 1.58].forEach((px) => {
        const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, topY, 0.20)), agedOakMat);
        post.position.set(px, topY * 0.5, dz);
        const knee = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.88, 0.16)), darkWoodMat);
        knee.position.set(px + (px < 0 ? 0.34 : -0.34), topY - 0.36, dz);
        knee.rotation.z = px < 0 ? -0.78 : 0.78;
        const ironTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.22, 0.25)), wroughtIronMat);
        ironTie.position.set(px, topY - 0.04, dz);
        frameG.add(post, knee, ironTie);
      });
    });
    // 两侧前后向斜撑稳固拉杆
    [-1.58, 1.58].forEach((px) => {
      const sideCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 1.48, 0.14)), darkWoodMat);
      sideCross.position.set(px, topY * 0.52, 0);
      sideCross.rotation.x = 0.62;
      frameG.add(sideCross);
    });
    root.add(frameG);
  });

  // 两侧立式弧腹苹果白兰地橡木桶（LatheGeometry + 4 道宽扁锻铁箍）
  const kegPts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const y = t * 1.12;
    const r = 0.38 + Math.sin(t * Math.PI) * 0.085;
    kegPts.push(new THREE.Vector2(r, y));
  }
  const uprightKegGeo = tracker.geo(new THREE.LatheGeometry(kegPts, 20));
  [[-12.5, -3.15], [8.6, -4.05]].forEach(([kx, kz]) => {
    const keg = new THREE.Mesh(uprightKegGeo, barrelHullMat);
    keg.position.set(kx, 0, kz);
    const kTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.37, 20)), barrelHeadMat);
    kTop.rotation.x = -Math.PI * 0.5;
    kTop.position.set(kx, 1.07, kz);
    root.add(keg, kTop);
    [0.14, 0.40, 0.72, 0.98].forEach((hy) => {
      const t = hy / 1.12;
      const rad = 0.385 + Math.sin(t * Math.PI) * 0.085;
      const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad, rad, 0.052, 20, 1, true)), rustyIronMat);
      band.position.set(kx, hy, kz);
      root.add(band);
    });
  });

  // 2.2 3 座高大深木储酒格架 + 90+ 只琉璃陈酿酒瓶（翡翠绿 / 宝石红 / 琥珀金 / 冰晶蓝）
  const bottleMats = [
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x059669, emissive: 0x064e3b, emissiveIntensity: 0.24, roughness: 0.08, metalness: 0.08, clearcoat: 1.0 })), // 翡翠绿
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0xbe123c, emissive: 0x7f1d1d, emissiveIntensity: 0.28, roughness: 0.08, metalness: 0.08, clearcoat: 1.0 })), // 宝石红
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0xd97706, emissive: 0x78350f, emissiveIntensity: 0.26, roughness: 0.1, metalness: 0.08, clearcoat: 1.0 })),  // 琥珀金
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.42, roughness: 0.06, metalness: 0.12, clearcoat: 1.0 })), // 冰晶蓝
  ];
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a44e, roughness: 0.35, metalness: 0.55 }));
  const bottleBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.072, 0.074, 0.36, 10));
  bottleBodyGeo.rotateX(Math.PI * 0.5);
  const bottleNeckGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.048, 0.14, 8));
  bottleNeckGeo.rotateX(Math.PI * 0.5);
  const bottleCorkGeo = tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 8));
  bottleCorkGeo.rotateX(Math.PI * 0.5);

  const rackBottleGroups = [];
  function createWineRack({ x, z, cols = 4, rows = 6, cellW = 0.46, cellH = 0.48 }) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const totalW = cols * cellW + 0.18;
    const totalH = rows * cellH + 0.42;
    const depth = 0.62;

    // 外框与背板、顶冠檐线
    const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, totalH, 0.08)), agedOakMat);
    back.position.set(0, totalH * 0.5, -depth * 0.5);
    const crown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.22, 0.18, depth + 0.16)), darkWoodMat);
    crown.position.set(0, totalH + 0.06, 0.04);
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.12, 0.24, depth + 0.08)), agedOakMat);
    base.position.set(0, 0.12, 0.02);
    g.add(back, crown, base);

    for (let c = 0; c <= cols; c++) {
      const vx = -totalW * 0.5 + 0.09 + c * cellW;
      const vPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, totalH - 0.2, depth)), darkWoodMat);
      vPost.position.set(vx, totalH * 0.5 + 0.05, 0);
      g.add(vPost);
    }
    for (let r = 0; r <= rows; r++) {
      const hy = 0.24 + r * cellH;
      const hPlank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW - 0.12, 0.05, depth)), darkWoodMat);
      hPlank.position.set(0, hy, 0);
      g.add(hPlank);
    }

    // 在每个格子里卧放 1~2 只不同琉璃色泽的百年陈酿酒瓶
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (rng() < 0.12) continue; // 留出几格自然空位
        const cx = -totalW * 0.5 + 0.09 + (c + 0.5) * cellW;
        const cy = 0.24 + r * cellH + 0.11;
        const pair = rng() > 0.35 ? [-0.1, 0.1] : [0];
        pair.forEach((ox) => {
          const matIdx = Math.floor(rng() * bottleMats.length);
          const bMat = bottleMats[matIdx];
          const bG = new THREE.Group();
          const body = new THREE.Mesh(bottleBodyGeo, bMat);
          const neck = new THREE.Mesh(bottleNeckGeo, bMat);
          neck.position.z = 0.24;
          const cork = new THREE.Mesh(bottleCorkGeo, waxSealMat);
          cork.position.z = 0.31;
          bG.add(body, neck, cork);
          bG.position.set(cx + ox, cy, 0.06);
          g.add(bG);
        });
      }
    }
    root.add(g);
    rackBottleGroups.push(g);
  }

  // 3 座高大储酒格架（穿插在酒桶阵与深处火把之间）+ 1 座右侧珍藏架
  createWineRack({ x: -12.45, z: -5.05, cols: 4, rows: 6 });
  createWineRack({ x: -6.45, z: -5.05, cols: 4, rows: 6 });
  createWineRack({ x: 0.45, z: -5.05, cols: 5, rows: 7 });
  createWineRack({ x: 7.45, z: -4.95, cols: 4, rows: 5 });

  // 2.3 酒窖品酒木台、陈酿账簿、酒杯蜡烛与杂物细部（丰富中后景与前景景深）
  const ledgerStand = new THREE.Group();
  ledgerStand.position.set(-8.8, 0, -2.65);
  const standTable = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.92, 0.72)), darkWoodMat);
  standTable.position.y = 0.46;
  const standTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.34, 0.08, 0.86)), agedOakMat);
  standTop.position.y = 0.94;
  ledgerStand.add(standTable, standTop);

  // 摊开的皮面陈酿账簿
  const bookCover = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.56, 0.05, 0.38)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x451a1a, roughness: 0.82 }))
  );
  bookCover.position.set(-0.14, 1.01, 0.02);
  bookCover.rotation.y = 0.14;
  const bookPage = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.5, 0.04, 0.34)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf2e4c4, roughness: 0.9 }))
  );
  bookPage.position.set(-0.14, 1.035, 0.02);
  bookPage.rotation.y = 0.14;
  // 水晶醒酒器 + 宝石红酒杯 + 矮烛台
  const decanter = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 12, 10)), bottleMats[1]);
  decanter.position.set(0.32, 1.08, -0.06);
  const decNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.055, 0.18, 10)), bottleMats[1]);
  decNeck.position.set(0.32, 1.24, -0.06);
  const candleStick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.042, 0.22, 8)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 })));
  candleStick.position.set(0.44, 1.09, 0.2);
  const ledgerFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.12, 6)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf78 })));
  ledgerFlame.position.set(0.44, 1.25, 0.2);
  ledgerStand.add(bookCover, bookPage, decanter, decNeck, candleStick, ledgerFlame);
  root.add(ledgerStand);

  // 储藏木箱、陶土酒坛与前景极低装饰（z = 3.9..4.6, y < 0.75，绝不挡镜头）
  const crateSpecs = [
    [-11.8, 0.36, -2.8, 0.72, 0.72, 0.72, 0.2],
    [9.4, 0.38, -3.55, 0.82, 0.76, 0.74, -0.18],
    [10.25, 0.32, -3.75, 0.64, 0.64, 0.64, 0.28],
    [-13.4, 0.24, 3.85, 0.58, 0.48, 0.52, 0.35],
    [11.4, 0.22, 4.05, 0.56, 0.44, 0.5, -0.28],
  ];
  crateSpecs.forEach(([cx, cy, cz, w, h, d, ry]) => {
    const crate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), darkWoodMat);
    crate.position.set(cx, cy, cz);
    crate.rotation.y = ry;
    root.add(crate);
  });
  // 前景边角横倒的零散绿琉璃酒瓶（营造 HD-2D 景深）
  [[-6.6, 3.9, 0.8], [4.2, 4.15, -0.5], [4.55, 4.08, 0.2]].forEach(([bx, bz, ry], idx) => {
    const b = new THREE.Mesh(bottleBodyGeo, bottleMats[idx % 2]);
    b.position.set(bx, 0.075, bz);
    b.rotation.y = ry;
    root.add(b);
  });

  // 2.4 初代公爵封印碑文石柱（x = 3.8, z = -3.2）+ 凝结湿气霜膜 + 自定义发光渐显铭文 Shader
  const steleGroup = new THREE.Group();
  steleGroup.position.set(3.8, 0, -3.2);

  const steleStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c677a,
    map: makeTiledCopy(THREE, tracker, darkStoneBase, 1.0, 2.0, true),
    roughness: 0.86,
    metalness: 0.08,
  }));
  const stelePlinth1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.28, 1.32)), trimStoneMat);
  stelePlinth1.position.y = 0.14;
  const stelePlinth2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.24, 1.04)), trimStoneMat);
  stelePlinth2.position.y = 0.4;
  const steleBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 3.35, 0.72)), steleStoneMat);
  steleBody.position.y = 2.18;
  steleBody.castShadow = true;
  const steleCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.26, 0.94)), trimStoneMat);
  steleCap.position.y = 3.92;
  const steleApex = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.92, 0.72, 4)), trimStoneMat);
  steleApex.rotation.y = Math.PI * 0.25;
  steleApex.position.y = 4.4;
  steleGroup.add(stelePlinth1, stelePlinth2, steleBody, steleCap, steleApex);

  // 石碑底座苔痕
  [-0.75, 0.72, 0.1].forEach((mx, i) => {
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.18, 0.34)), mossMat);
    m.position.set(mx, 0.28 + (i === 2 ? 0.2 : 0), 0.48);
    steleGroup.add(m);
  });

  // 发光初代公爵鎏金冰蓝铭文（ShaderMaterial：支持逐段自上而下热烤显影）
  const steleTex = createSteleInscriptionTexture(THREE, tracker);
  const steleRuneMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMap: { value: steleTex },
      uReveal: { value: 0.04 },
      uTime: { value: 0 },
      uProximity: { value: 0 },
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
      uniform float uReveal;
      uniform float uTime;
      uniform float uProximity;
      varying vec2 vUv;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        if (tex.a < 0.02) discard;
        // 自上而下显影前锋 (vUv.y = 1.0 在顶部 -> 0.0 在底部)
        float topDown = 1.0 - vUv.y;
        float revealMask = 1.0 - smoothstep(uReveal - 0.12, uReveal + 0.06, topDown);
        // 刚刚被烘烤显影出的边缘呈现暖橙鎏金余温，随即转为初代公爵冰晶幽蓝
        float edgeGlow = exp(-pow((topDown - uReveal) * 14.0, 2.0)) * step(0.06, uReveal) * step(uReveal, 0.98);
        float pulse = 0.85 + 0.15 * sin(uTime * 2.8 - vUv.y * 8.0) + uProximity * 0.25;
        vec3 baseCol = tex.rgb * (1.15 + uReveal * 0.75) * pulse;
        vec3 warmFront = vec3(1.0, 0.68, 0.28) * edgeGlow * 1.8;
        float alpha = tex.a * (0.08 + 0.92 * revealMask);
        gl_FragColor = vec4(baseCol + warmFront, clamp(alpha, 0.0, 1.0));
      }
    `,
  }));
  const steleRuneMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.24, 2.68)), steleRuneMat);
  steleRuneMesh.position.set(0, 2.22, 0.372);
  steleGroup.add(steleRuneMesh);

  // 碑面百年潮湿水汽霜膜（烘烤后逐渐蒸腾消散）
  const steleFrostMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: 0.76 },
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
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float w1 = sin(vUv.x * 11.0 + uTime * 0.55) * cos(vUv.y * 9.0 - uTime * 0.42);
        float w2 = sin((vUv.x + vUv.y) * 18.0 - uTime * 0.75);
        float frost = 0.55 + 0.25 * w1 + 0.2 * w2;
        float edge = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x))
                   * smoothstep(0.0, 0.1, vUv.y) * (1.0 - smoothstep(0.9, 1.0, vUv.y));
        vec3 col = mix(vec3(0.72, 0.84, 0.96), vec3(0.92, 0.97, 1.0), frost);
        gl_FragColor = vec4(col, clamp(frost * edge * uOpacity, 0.0, 0.92));
      }
    `,
  }));
  const steleFrostMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.34, 2.86)), steleFrostMat);
  steleFrostMesh.position.set(0, 2.22, 0.39);
  steleGroup.add(steleFrostMesh);

  const steleRuneLight = new THREE.PointLight(0x38bdf8, 0.35, 8.0, 1.6);
  steleRuneLight.position.set(0, 2.35, 1.25);
  steleGroup.add(steleRuneLight);
  root.add(steleGroup);

  // 2.5 核心秘境奇观 · 右侧「第三排松动暗砖墙」（实心 3D 砌块 + 第三排 5 块独立可动暗砖 + 公爵纹章 + 冰蓝密道光门）
  const secretWallGroup = new THREE.Group();
  secretWallGroup.position.set(13.8, 0, -1.25);
  secretWallGroup.rotation.y = -0.58; // 面向地窖中轴与镜头，完整展现浮雕纹章与砖块滑移动画

  const brickWallBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.1, 5.6, 0.55)), wallMat);
  brickWallBase.position.set(0, 2.8, -0.95);
  secretWallGroup.add(brickWallBase);

  // 暗墙两侧厚重青灰石柱框、凹凸隅石、高精 PBR 拱门石券与门楣
  const swPillarL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 5.2, 0.82)), archStoneMat);
  swPillarL.position.set(-1.95, 2.6, 0);
  const swPillarR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 5.2, 0.82)), archStoneMat);
  swPillarR.position.set(1.95, 2.6, 0);
  const swLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.2, 1.95, 0.84)), archStoneMat);
  swLintel.position.set(0, 4.22, 0);
  secretWallGroup.add(swPillarL, swPillarR, swLintel);

  // 暗门石拱券楔石（围绕公爵纹章上方拱券轮廓，挂全量高精石材 PBR 法线）
  addStoneArchVoussoirs(secretWallGroup, {
    radius: 1.56,
    count: 13,
    blockW: 0.34,
    blockH: 0.32,
    depth: 0.94,
    cx: 0,
    cy: 3.16,
    cz: 0.06,
    rotY: 0,
  });
  [-1.95, 1.95].forEach((px) => {
    for (let q = 0; q < 7; q++) {
      const qStone = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(q % 2 === 0 ? 1.34 : 1.28, 0.34, 0.90)),
        q % 2 === 0 ? trimStoneMat : archStoneMat
      );
      qStone.position.set(px, 0.26 + q * 0.44, 0.03);
      secretWallGroup.add(qStone);
    }
  });

  // 墙面浮雕：银蓝「初代维斯特利亚公爵纹章（盾牌与冰晶雪莲）」（石质底盘 + 正向平贴圆面确保盾徽100%端正）
  const crestTex = createDukeCrestTexture(THREE, tracker);
  const crestMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: crestTex,
    emissiveMap: crestTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.35,
    roughness: 0.42,
    metalness: 0.48,
  }));
  const crestBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.78, 0.85, 0.14, 32)), trimStoneMat);
  crestBase.rotation.x = Math.PI * 0.5;
  crestBase.position.set(0, 4.18, 0.44);
  const crestFace = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.76, 32)), crestMat);
  crestFace.position.set(0, 4.18, 0.515);
  const crestRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.8, 0.06, 10, 32)), trimStoneMat);
  crestRim.position.set(0, 4.18, 0.49);
  secretWallGroup.add(crestBase, crestFace, crestRim);

  // 门洞背后幽蓝鎏金魔导秘道光门（暗砖退开后轰然显露）
  const portalGlowMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uOpen: { value: 0 },
      uProximity: { value: 0 },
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
      uniform float uOpen;
      uniform float uProximity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float dist = length(p * vec2(1.0, 0.72));
        float swirl = sin(vUv.y * 18.0 - uTime * 2.6 + sin(vUv.x * 12.0) * 1.4) * 0.5 + 0.5;
        float runeRing = (1.0 - smoothstep(0.0, 0.025, abs(dist - 0.34))) * (0.65 + 0.35 * sin(atan(p.y, p.x) * 12.0 + uTime * 2.2));
        vec3 deepIce = vec3(0.05, 0.24, 0.48);
        vec3 brightCyan = vec3(0.32, 0.82, 1.0);
        vec3 goldTrim = vec3(0.98, 0.85, 0.48);
        vec3 col = mix(deepIce, brightCyan, (1.0 - smoothstep(0.06, 0.55, dist)) * (0.65 + 0.35 * swirl));
        col += goldTrim * runeRing * (0.4 + 0.9 * uOpen);
        float glowBoost = 0.45 + uOpen * 1.15 + uProximity * 0.32;
        gl_FragColor = vec4(col * glowBoost, clamp(0.75 + uOpen * 0.25, 0.0, 1.0));
      }
    `,
  }));
  const portalBackPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.55, 3.2)), portalGlowMat);
  portalBackPane.position.set(0, 1.62, -0.58);
  secretWallGroup.add(portalBackPane);

  // 秘道门洞内侧冰晶簇（门开时晶光四溢）
  const innerCrystalL = H.createCrystalCluster(tracker, { scale: 0.58, color: 0x7dd3fc, emissive: 0x0284c7 });
  innerCrystalL.group.position.set(-1.05, 0.02, -0.45);
  const innerCrystalR = H.createCrystalCluster(tracker, { scale: 0.54, color: 0xbae6fd, emissive: 0x0369a1 });
  innerCrystalR.group.position.set(1.06, 0.02, -0.45);
  secretWallGroup.add(innerCrystalL.group, innerCrystalR.group);

  // 秘道光门体积冷蓝光束（开启时强盛射出）
  const secretShaft = H.createVolumetricShaft(tracker, {
    topR: 0.62,
    botR: 1.85,
    height: 6.2,
    color: 0x38bdf8,
    opacity: 0.04,
  });
  secretShaft.mesh.position.set(0, 1.55, 2.35);
  secretShaft.mesh.rotation.set(Math.PI * 0.48, 0, 0);
  secretWallGroup.add(secretShaft.mesh);

  const secretPortalLight = new THREE.PointLight(0x38bdf8, 0.9, 12.5, 1.5);
  secretPortalLight.position.set(0, 1.85, 0.75);
  secretWallGroup.add(secretPortalLight);

  // 砌块实体：6 排真实 3D 石砖（其中第 3 排的 5 块暗砖独立建模、带蓝金暗纹，可凹陷并错位滑移；
  // 其余各排分为上下暗门石砌扇，随第 3 排机关解锁联动错开让出完整密道口！）
  const regularBrickMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x67758a,
    map: makeTiledCopy(THREE, tracker, darkStoneBase, 0.55, 0.35, true),
    roughness: 0.84,
    metalness: 0.09,
  }));
  const looseBrickMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x72849e,
    map: makeTiledCopy(THREE, tracker, darkStoneBase, 0.45, 0.32, true),
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.14,
    roughness: 0.72,
    metalness: 0.16,
  }));
  const brickRuneEdgeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const brickInlayMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const lowerDoorLeaf = new THREE.Group();
  const upperDoorLeaf = new THREE.Group();
  secretWallGroup.add(lowerDoorLeaf, upperDoorLeaf);

  const looseBricks = [];
  const rowCount = 6;
  const rowH = 0.52;
  const openW = 2.66;
  for (let r = 0; r < rowCount; r++) {
    const by = 0.28 + r * rowH;
    const isRow3 = r === 2; // 第三排：5 块独立松动暗砖！
    const cols = isRow3 ? 5 : 4;
    const bw = openW / cols;
    const stagger = (!isRow3 && r % 2 === 1) ? bw * 0.14 : 0;

    for (let c = 0; c < cols; c++) {
      const bx = -openW * 0.5 + (c + 0.5) * bw + (c === 0 || c === cols - 1 ? 0 : stagger * 0.25);
      if (isRow3) {
        const bGroup = new THREE.Group();
        const block = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(bw - 0.045, rowH - 0.05, 0.42)),
          looseBrickMat
        );
        bGroup.add(block);

        // 暗砖四周蓝金魔导暗纹条（机关启动时强烈亮起）
        const seamGlow = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(bw - 0.02, rowH - 0.02, 0.38)),
          brickRuneEdgeMat
        );
        seamGlow.position.z = -0.025;
        bGroup.add(seamGlow);

        // 砖面细微鎏金雪莲刻线
        const inlay = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(bw * 0.48, 0.032, 0.03)),
          brickInlayMat
        );
        inlay.position.set(0, 0, 0.215);
        bGroup.add(inlay);

        const slideDir = c < 2 ? -1 : 1;
        const slideMag = c < 2 ? (1.35 - c * 0.18) : (1.15 + (c - 2) * 0.18);
        bGroup.position.set(bx, by, 0.14);
        secretWallGroup.add(bGroup);
        looseBricks.push({
          group: bGroup,
          baseX: bx,
          baseY: by,
          baseZ: 0.14,
          slideDir,
          slideMag,
          delay: Math.abs(c - 2) * 0.09,
        });
      } else {
        const block = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(bw - 0.035, rowH - 0.035, 0.38)),
          regularBrickMat
        );
        block.position.set(bx, by, 0.1);
        if (r < 2) lowerDoorLeaf.add(block);
        else upperDoorLeaf.add(block);
      }
    }
  }
  root.add(secretWallGroup);

  // ==========================================================================
  // 阶段 3 【高质量化】：壁挂火把阵列 + GLSL 流动寒雾 & 湿润水洼 + 三重自定义粒子系统
  // ==========================================================================

  // 3.1 精雕哥特锻铁壁挂火把壁灯构造器（盾形背板 + S卷草铁臂 + 锻铁灯笼火盆，5 主火把 + 1 石碑火把）
  const shieldPlateShape = new THREE.Shape();
  shieldPlateShape.moveTo(0, 0.32);
  shieldPlateShape.quadraticCurveTo(0.13, 0.28, 0.13, 0.14);
  shieldPlateShape.lineTo(0.11, -0.14);
  shieldPlateShape.quadraticCurveTo(0.08, -0.28, 0, -0.36);
  shieldPlateShape.quadraticCurveTo(-0.08, -0.28, -0.11, -0.14);
  shieldPlateShape.lineTo(-0.13, 0.14);
  shieldPlateShape.quadraticCurveTo(-0.13, 0.28, 0, 0.32);
  shieldPlateShape.closePath();
  const torchPlateGeo = tracker.geo(new THREE.ExtrudeGeometry(shieldPlateShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  torchPlateGeo.translate(0, 0, -0.025);

  const torchArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.06, 0.02),
    new THREE.Vector3(0, -0.12, 0.15),
    new THREE.Vector3(0, -0.02, 0.27),
    new THREE.Vector3(0, 0.08, 0.35),
  ]);
  const torchArmGeo = tracker.geo(new THREE.TubeGeometry(torchArmCurve, 14, 0.024, 8, false));

  const torchScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.26, 0.03),
    new THREE.Vector3(0, -0.24, 0.14),
    new THREE.Vector3(0, -0.15, 0.20),
    new THREE.Vector3(0, -0.05, 0.24),
  ]);
  const torchScrollGeo = tracker.geo(new THREE.TubeGeometry(torchScrollCurve, 12, 0.015, 6, false));

  const brazierCupProfile = [
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.072, 0.045),
    new THREE.Vector2(0.145, 0.105),
    new THREE.Vector2(0.165, 0.145),
    new THREE.Vector2(0.145, 0.165),
  ];
  const brazierCupGeo = tracker.geo(new THREE.LatheGeometry(brazierCupProfile, 10));
  const cageBarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.09, 0.08, 0),
    new THREE.Vector3(0.145, 0.19, 0),
    new THREE.Vector3(0.125, 0.30, 0),
  ]);
  const cageBarGeo = tracker.geo(new THREE.TubeGeometry(cageBarCurve, 8, 0.011, 6, false));
  const sconceRivetGeo = tracker.geo(new THREE.SphereGeometry(0.016, 6, 6));

  const torches = [];
  function createWallTorch({ x, y, z, lit = true, isDeep = false, isSteleTorch = false }) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // 盾形锻铁壁挂背板 + 4 枚铆钉 + S 形卷草悬臂 + 下撑涡卷铁件
    const wallPlate = new THREE.Mesh(torchPlateGeo, wroughtIronMat);
    [[-0.08, 0.18], [0.08, 0.18], [-0.07, -0.15], [0.07, -0.15]].forEach(([rx, ry]) => {
      const rv = new THREE.Mesh(sconceRivetGeo, brassMat);
      rv.position.set(rx, ry, 0.036);
      g.add(rv);
    });
    const arm = new THREE.Mesh(torchArmGeo, wroughtIronMat);
    const scrollBrace = new THREE.Mesh(torchScrollGeo, wroughtIronMat);

    // 八角锻铁接灰承盘 + 6 根护焰锻铁笼条 + 上箍环
    const cup = new THREE.Mesh(brazierCupGeo, wroughtIronMat);
    cup.position.set(0, 0.03, 0.35);
    const topRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.015, 6, 14)), wroughtIronMat);
    topRing.rotation.x = Math.PI * 0.5;
    topRing.position.set(0, 0.31, 0.35);
    for (let c = 0; c < 6; c++) {
      const bar = new THREE.Mesh(cageBarGeo, wroughtIronMat);
      bar.position.set(0, 0.04, 0.35);
      bar.rotation.y = (c / 6) * Math.PI * 2;
      g.add(bar);
    }

    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.036, 0.64, 8)), agedOakMat);
    shaft.position.set(0, -0.14, 0.33);
    shaft.rotation.x = 0.14;
    const shaftBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.012, 6, 12)), brassMat);
    shaftBand.rotation.x = Math.PI * 0.5 + 0.14;
    shaftBand.position.set(0, -0.02, 0.34);

    const coal = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.095, 8, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x3b1a0c,
        emissive: 0xff5a1f,
        emissiveIntensity: lit ? 1.8 : 0.25,
        roughness: 0.85,
      }))
    );
    coal.position.set(0, 0.2, 0.35);
    g.add(wallPlate, arm, scrollBrace, cup, topRing, shaft, shaftBand, coal);

    // 三层跳动火舌（保留色号 0xff4500/0xff9800/0xfff0a0 兼容 props 层叠加辉晕）
    const flameColors = [0xff4500, 0xff9800, 0xfff0a0];
    const flames = flameColors.map((col, idx) => {
      const fm = tracker.mat(new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.9 - idx * 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const cone = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.14 - idx * 0.035, 0.46 - idx * 0.1, 7)),
        fm
      );
      cone.position.set(0, 0.42 - idx * 0.04, 0.35);
      g.add(cone);
      return cone;
    });

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || null,
      color: 0xff9f43,
      transparent: true,
      opacity: lit ? 0.72 : 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.42, 0.36);
    halo.scale.set(2.3, 2.3, 1);
    g.add(halo);

    const light = new THREE.PointLight(0xff9238, lit ? 3.2 : 0.18, 13.5, 1.55);
    light.position.set(0, 0.48, 0.65);
    g.add(light);

    root.add(g);
    const tObj = {
      group: g,
      flames,
      haloMat,
      coalMat: coal.material,
      light,
      isDeep,
      isSteleTorch,
      targetPower: lit ? 1.0 : 0.06,
      power: lit ? 1.0 : 0.06,
      phase: x * 1.37 + z * 0.81,
      worldPos: new THREE.Vector3(x, y + 0.45, z + 0.35),
    };
    torches.push(tObj);
    return tObj;
  }

  // 5 支拱墩壁挂火把（其中深处 2 支初始为熄灭/微弱待燃状态）
  createWallTorch({ x: -14.2, y: 3.05, z: -4.82, lit: true });
  createWallTorch({ x: -8.8, y: 3.05, z: -4.82, lit: true });
  const deepTorchA = createWallTorch({ x: -0.6, y: 3.05, z: -4.82, lit: false, isDeep: true });
  const deepTorchB = createWallTorch({ x: 7.4, y: 3.05, z: -4.82, lit: false, isDeep: true });
  createWallTorch({ x: 11.4, y: 3.05, z: -4.72, lit: true });

  // 石碑旁可拨旺的石柱火把（初始微弱，拨旺后烘干石碑湿气）
  const steleTorch = createWallTorch({ x: 2.86, y: 2.38, z: -3.12, lit: false, isSteleTorch: true });
  steleTorch.power = 0.24;
  steleTorch.targetPower = 0.24;

  // 3.2 湿润石板低洼反光水洼（自定义 GLSL 动态波光 Shader）
  const puddleMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWarmBoost: { value: 0.45 },
      uSecretBoost: { value: 0.2 },
      uRain: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uWarmBoost;
      uniform float uSecretBoost;
      uniform float uRain;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float wobble = 0.14 * sin(atan(p.y, p.x) * 3.0 + vWorld.x) + 0.08 * cos(atan(p.y, p.x) * 5.0 - vWorld.z);
        float d = length(p) + wobble;
        float mask = 1.0 - smoothstep(0.68, 0.98, d);
        if (mask < 0.01) discard;

        float shimmer = 0.5 + 0.5 * sin(vWorld.x * 5.2 + uTime * 2.1) * cos(vWorld.z * 6.4 - uTime * 1.6);
        float dripRing = 1.0 - smoothstep(0.0, 0.06, abs(length(p) - fract(uTime * (0.32 + uRain * 0.55) + vWorld.x * 0.27) * 0.85));
        float rightMix = smoothstep(4.0, 13.5, vWorld.x);
        vec3 baseWater = vec3(0.08, 0.13, 0.22);
        vec3 warmRefl = vec3(1.0, 0.64, 0.26) * (0.22 + 0.35 * uWarmBoost) * (1.0 - rightMix * 0.65);
        vec3 iceRefl = vec3(0.28, 0.78, 1.0) * (0.18 + 0.65 * uSecretBoost) * rightMix;
        vec3 col = baseWater + (warmRefl + iceRefl) * (0.45 + 0.55 * shimmer) + vec3(0.75, 0.9, 1.0) * dripRing * (0.14 + uRain * 0.26);
        gl_FragColor = vec4(col, mask * 0.64);
      }
    `,
  }));

  const puddleSpecs = [
    [-11.2, 0.18, 2.2, 1.35],
    [-5.0, -0.35, 2.6, 1.45],
    [-1.2, 1.05, 2.3, 1.3],
    [2.6, 0.35, 2.5, 1.4],
    [6.8, -0.55, 2.2, 1.25],
    [10.2, 0.82, 2.1, 1.2],
    [12.7, -0.15, 2.3, 1.4],
  ];
  const puddleGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  puddleGeo.rotateX(-Math.PI * 0.5);
  puddleSpecs.forEach(([px, pz, sx, sz]) => {
    const pm = new THREE.Mesh(puddleGeo, puddleMat);
    pm.position.set(px, 0.015, pz);
    pm.scale.set(sx, 1, sz);
    root.add(pm);
  });

  // 3.3 多层贴地低温白雾（自定义 GLSL 流动寒雾带 + 柔光贴地雾片）
  const groundMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uDensity: { value: 0.76 },
      uColorCool: { value: new THREE.Color(0x9fc8ec) },
      uColorWarm: { value: new THREE.Color(0xd8c9b8) },
      uWarmth: { value: 0.15 },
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
      uniform float uDensity;
      uniform vec3 uColorCool;
      uniform vec3 uColorWarm;
      uniform float uWarmth;
      varying vec2 vUv;
      void main() {
        float n1 = sin(vUv.x * 16.0 - uTime * 0.38) * cos(vUv.y * 8.0 + uTime * 0.22);
        float n2 = sin(vUv.x * 29.0 + uTime * 0.55 + vUv.y * 11.0);
        float n3 = cos(vUv.x * 9.0 - uTime * 0.19 - vUv.y * 14.0);
        float cloud = clamp(0.48 + 0.24 * n1 + 0.16 * n2 + 0.14 * n3, 0.0, 1.0);
        float edge = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x))
                   * smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.78, 1.0, vUv.y));
        vec3 col = mix(uColorCool, uColorWarm, uWarmth * 0.45);
        gl_FragColor = vec4(col, cloud * edge * uDensity * 0.34);
      }
    `,
  }));

  const mistLayers = [];
  [0.14, 0.34, 0.58].forEach((my, idx) => {
    const plane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(34, 8.2)), groundMistMat);
    plane.rotation.x = -Math.PI * 0.5;
    plane.position.set(0, my, -0.6 + idx * 0.35);
    root.add(plane);
    mistLayers.push(plane);
  });

  // 柔和低温漂浮雾团精灵
  const mistSprites = [];
  const mistSpriteMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xaad4f5,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  }));
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(mistSpriteMat);
    const bx = -14 + i * 2.15;
    const bz = -2.2 + (i % 4) * 1.25;
    sp.position.set(bx, 0.42 + (i % 3) * 0.18, bz);
    sp.scale.set(4.8 + (i % 3) * 1.1, 1.25, 1);
    root.add(sp);
    mistSprites.push({ sp, baseX: bx, speed: 0.35 + (i % 4) * 0.12, phase: i * 1.1 });
  }

  // 3.4 自定义粒子系统 A：悬飘冰晶微尘（130 粒，右侧秘道暗墙附近更密集璀璨）
  const frostCount = 130;
  const frostPositions = new Float32Array(frostCount * 3);
  const frostSeeds = new Float32Array(frostCount * 3);
  for (let i = 0; i < frostCount; i++) {
    const nearSecret = i >= 90;
    const x = nearSecret ? (9.5 + rng() * 5.6) : (-14.5 + rng() * 29.0);
    const y = 0.25 + rng() * 5.2;
    const z = nearSecret ? (-2.8 + rng() * 4.2) : (-4.6 + rng() * 7.4);
    frostPositions[i * 3] = x;
    frostPositions[i * 3 + 1] = y;
    frostPositions[i * 3 + 2] = z;
    frostSeeds[i * 3] = rng() * Math.PI * 2;
    frostSeeds[i * 3 + 1] = 0.22 + rng() * 0.45;
    frostSeeds[i * 3 + 2] = nearSecret ? 1 : 0;
  }
  const frostGeo = tracker.geo(new THREE.BufferGeometry());
  frostGeo.setAttribute('position', new THREE.BufferAttribute(frostPositions, 3));
  const frostMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('crystal'),
    color: 0xbae6fd,
    size: 0.26,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const frostPoints = new THREE.Points(frostGeo, frostMat);
  root.add(frostPoints);

  // 3.5 自定义粒子系统 B：火把飞溅炽热火星（96 粒）
  const emberCount = 96;
  const emberPos = new Float32Array(emberCount * 3);
  const emberLife = new Float32Array(emberCount);
  const emberTorchIdx = new Uint8Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberTorchIdx[i] = i % torches.length;
    emberLife[i] = rng();
    const tp = torches[emberTorchIdx[i]].worldPos;
    emberPos[i * 3] = tp.x;
    emberPos[i * 3 + 1] = tp.y + emberLife[i] * 1.4;
    emberPos[i * 3 + 2] = tp.z;
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('ember'),
    color: 0xffb35c,
    size: 0.22,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  root.add(emberPoints);

  // 3.6 自定义粒子系统 C：机关爆发粒子池（石碑蒸腾白汽 & 暗砖寒霜喷涌）
  const burstCount = 72;
  const burstPos = new Float32Array(burstCount * 3);
  const burstVel = new Float32Array(burstCount * 3);
  const burstAge = new Float32Array(burstCount);
  const burstMax = new Float32Array(burstCount);
  for (let i = 0; i < burstCount; i++) {
    burstPos[i * 3 + 1] = -99;
    burstAge[i] = 99;
    burstMax[i] = 1;
  }
  const burstGeo = tracker.geo(new THREE.BufferGeometry());
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    size: 0.42,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  root.add(burstPoints);

  let burstCursor = 0;
  function spawnBurst({ x, y, z, colorHex, count = 28, spread = 1.1, speedY = 1.6, dirX = 0, dirZ = 0.6 }) {
    burstMat.color.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const idx = (burstCursor++) % burstCount;
      burstPos[idx * 3] = x + (Math.random() - 0.5) * spread;
      burstPos[idx * 3 + 1] = y + (Math.random() - 0.5) * spread * 0.8;
      burstPos[idx * 3 + 2] = z + (Math.random() - 0.5) * spread * 0.5;
      burstVel[idx * 3] = dirX + (Math.random() - 0.5) * 1.4;
      burstVel[idx * 3 + 1] = speedY * (0.45 + Math.random() * 0.85);
      burstVel[idx * 3 + 2] = dirZ + (Math.random() - 0.5) * 1.2;
      burstAge[idx] = 0;
      burstMax[idx] = 1.1 + Math.random() * 1.2;
    }
    burstGeo.attributes.position.needsUpdate = true;
  }

  // ==========================================================================
  // 阶段 4 【创意化】：5 项高表现力微交互 + 2 项震撼独家机关奇观
  // ==========================================================================
  let disposed = false;
  const pendingTimers = new Set();
  function scheduleSafe(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      if (!disposed) fn();
    }, ms);
    pendingTimers.add(id);
  }

  const state = {
    secretOpen: false,
    secretProgress: 0,       // 0 = 密闭，1 = 第三排 5 砖退入错位滑开 + 密道光门显露
    steleDecoded: false,
    steleReveal: 0.04,       // 0.04 -> 1.0 逐段发光显影
    steleFrost: 0.78,        // 0.78 -> 0.0 水汽蒸腾消散
    deepTorchesLit: false,
    fogClearFactor: 0,       // 0 = 寒雾浓重，1 = 火把驱散寒雾
    barrelKnockIdx: 0,
    barrelShake: 0,
    wineDropT: -1,           // 0..1 下落宝石红酒珠
    wineRippleT: -1,         // 0..1 木盆涟漪扩散
    ambientDripCooldown: 4.5,
    ledgerReadIdx: 0,
  };

  const interMarkers = [];
  function addInterMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    mk.group.position.set(x, 0, z);
    root.add(mk.group);
    interMarkers.push(mk);
    return mk;
  }

  addInterMarker(11.4, -0.4, 0x38bdf8); // 创意亮点①：第三排松动暗砖墙
  addInterMarker(3.8, -1.5, 0x7dd3fc);  // 创意亮点②：初代公爵碑文石柱
  addInterMarker(-4.8, -1.4, 0xf59e0b); // 微交互③：轻叩百年橡木酒桶
  addInterMarker(-0.6, -1.6, 0xff8c38); // 微交互④：点亮石窟深处火把
  addInterMarker(-8.8, -1.5, 0xfde68a); // 微交互⑤：查阅酒窖陈酿账簿

  const barrelDiscoveries = [
    '笃、笃——沉实闷响！酒栓缓缓滴落一滴「百年冰霜浆果酒」，木盆里荡开宝石红的微光涟漪，冷甜果香扑鼻。',
    '叩、叩——桶腹偏高处竟传出回音！这只巨桶藏着双层夹腔，里面隐约有金属盒轻碰的声响……先记在心里吧。',
    '轻敲黄铜龙头，渗出一缕醇厚焦糖香——这是老管家阿尔弗雷德偷偷留给夫人的「秘藏苹果白兰地」！',
  ];

  const ledgerEntries = [
    '《维斯特利亚地窖酿造录 · 1184》：“冰霜浆果陈酿十二桶，须置阴凉拱窟北侧；切勿靠近右壁潮湿青砖。”',
    '泛黄夹页上留着父亲的笔迹：“酒窖湿气日重，靠近石碑的火把常被寒风吹熄……若非要紧事，不必告知女儿们。”',
    '账簿末页夹着一片早已风干的北极铃兰标本，旁边轻描着一行小字：“第三排，由左数起，逐砖内按。”',
  ];

  const interactables = [
    // 创意亮点①：第三排松动暗砖墙真实滑移机关
    {
      id: 'secret_brick_wall',
      label: '推动第三排松动暗砖',
      prompt: '按 [E] 推动第三排松动暗砖 · 启动秘道机关',
      x: 11.4,
      z: -0.4,
      radius: 2.25,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.secretOpen = !state.secretOpen;
        if (state.secretOpen) {
          this.prompt = '按 [E] 复位闭合第三排暗砖 · 隐匿秘道';
          playSfx('thunder');
          scheduleSafe(() => playSfx('crystal'), 180);
          triggerAtmospherePulse({ color: 0x38bdf8, intensity: 7.0, x: 13.0, y: 2.0, z: 0.0 });
          spawnBurst({ x: 13.3, y: 1.65, z: -0.8, colorHex: 0x7dd3fc, count: 44, spread: 1.6, speedY: 1.4, dirX: -1.6, dirZ: 1.4 });
          notify('五块第三排暗砖齐齐内陷并错位滑开！蓝金魔导暗纹苏醒，幽蓝冰雾涌出——直通地下秘道的生路赫然显现！', 4600);
        } else {
          this.prompt = '按 [E] 推动第三排松动暗砖 · 启动秘道机关';
          playSfx('door');
          scheduleSafe(() => playSfx('wood'), 160);
          triggerAtmospherePulse({ color: 0x60a5fa, intensity: 3.2, x: 13.0, y: 2.0, z: 0.0 });
          notify('沉闷的石料摩擦声响起，五块暗砖严丝合缝地滑回原位，秘道微光再度隐匿于青灰砖壁之后。', 3600);
        }
      },
    },
    // 创意亮点②：初代公爵封印碑文湿气烘干解码
    {
      id: 'duke_stele_decode',
      label: '拨旺石柱火把 · 烘干碑文',
      prompt: '按 [E] 拨旺石柱火把 · 烘干初代公爵石碑湿气',
      x: 3.8,
      z: -1.5,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        if (!state.steleDecoded) {
          state.steleDecoded = true;
          steleTorch.targetPower = 1.45;
          this.prompt = '按 [E] 细读初代公爵冰蓝鎏金秘训';
          playSfx('fire');
          scheduleSafe(() => playSfx('magic'), 260);
          triggerAtmospherePulse({ color: 0xff9b42, intensity: 4.8, x: 3.2, y: 2.6, z: -2.4 });
          spawnBurst({ x: 3.8, y: 2.1, z: -2.72, colorHex: 0xe2f1ff, count: 36, spread: 1.1, speedY: 1.9, dirX: 0, dirZ: 0.4 });
          notify('火把骤然腾起暖焰，石碑表面百年湿气化作白汽蒸腾！冰蓝鎏金古篆逐段显影：「右壁第三排松动青砖之后，乃维斯特利亚危难时的生路！」', 5200);
        } else {
          playSfx('crystal');
          triggerAtmospherePulse({ color: 0x38bdf8, intensity: 4.2, x: 3.8, y: 2.4, z: -2.6 });
          notify('希尔维亚指尖轻抚温热的石碑：「初代公爵竟在百年前便为族人留了退路……右壁纹章下的第三排青砖，一定要记住。」', 4400);
        }
      },
    },
    // 微交互③：轻叩百年橡木酒桶 · 辨听空实回声
    {
      id: 'oak_barrel_tap',
      label: '轻叩百年橡木酒桶',
      prompt: '按 [E] 轻叩百年橡木酒桶 · 辨听空实回声',
      x: -4.8,
      z: -1.4,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.barrelShake = 1.0;
        state.wineDropT = 0.0;
        const msg = barrelDiscoveries[state.barrelKnockIdx % barrelDiscoveries.length];
        state.barrelKnockIdx += 1;
        playSfx('wood');
        scheduleSafe(() => playSfx('water'), 220);
        triggerAtmospherePulse({ color: 0xf43f5e, intensity: 2.8, x: -4.8, y: 1.1, z: -2.2 });
        notify(msg, 4400);
      },
    },
    // 微交互④：点亮石窟深处壁挂火把 · 驱散寒雾
    {
      id: 'deep_cellar_torches',
      label: '点亮石窟深处壁挂火把',
      prompt: '按 [E] 点亮石窟深处壁挂火把 · 驱散地窖寒雾',
      x: -0.6,
      z: -1.6,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.deepTorchesLit = !state.deepTorchesLit;
        if (state.deepTorchesLit) {
          deepTorchA.targetPower = 1.35;
          deepTorchB.targetPower = 1.3;
          this.prompt = '按 [E] 拨暗深处壁挂火把 · 令寒雾回拢';
          playSfx('fire');
          triggerAtmospherePulse({ color: 0xff8c38, intensity: 5.5, x: -0.6, y: 3.0, z: -2.0 });
          spawnBurst({ x: -0.6, y: 3.3, z: -4.4, colorHex: 0xffa73b, count: 32, spread: 0.7, speedY: 2.2, dirX: 0, dirZ: 0.6 });
          notify('两支沉寂已久的深窟火把轰然燃起！炽热暖光驱退贴地寒雾，背后珍藏格架上的翡翠、红宝与冰晶酒瓶霎时流光溢彩！', 4600);
        } else {
          deepTorchA.targetPower = 0.06;
          deepTorchB.targetPower = 0.06;
          this.prompt = '按 [E] 点亮石窟深处壁挂火把 · 驱散地窖寒雾';
          playSfx('wind');
          notify('你轻轻压低了深处火把的火势，石窟再度沉回清冷静谧，白色寒雾缓缓漫回青石地面。', 3400);
        }
      },
    },
    // 微交互⑤：查阅酒窖品酒账簿
    {
      id: 'cellar_ledger_book',
      label: '翻阅酒窖陈酿账簿',
      prompt: '按 [E] 翻阅酒窖品酒账簿 · 查阅维斯特利亚陈酿录',
      x: -8.8,
      z: -1.5,
      radius: 2.05,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const entry = ledgerEntries[state.ledgerReadIdx % ledgerEntries.length];
        state.ledgerReadIdx += 1;
        playSfx('paper');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 2.4, x: -8.8, y: 1.5, z: -2.2 });
        notify(entry, 4500);
      },
    },
  ];

  // ==========================================================================
  // 阶段 5 【动态呼吸与检查闭环】：全场景逐帧驱动 + 玩家靠近自动呼应 + 完整清理
  // ==========================================================================
  function update(dt, elapsed, env) {
    const clampDt = Math.min(dt || 0.016, 0.08);
    const px = env.playerX !== undefined ? env.playerX : 0;
    const pz = env.playerZ !== undefined ? env.playerZ : 0.6;

    // 1. 出口与微交互地面光环旋转闪烁
    for (let i = 0; i < markers.length; i++) markers[i].update(elapsed);
    for (let i = 0; i < interMarkers.length; i++) interMarkers[i].update(elapsed + i * 0.65);

    // 2. 玩家靠近自动呼应系数
    const distSecret = Math.hypot(px - 12.6, pz + 0.3);
    const proxSecret = THREE.MathUtils.clamp(1.0 - distSecret / 5.2, 0, 1);
    const distStele = Math.hypot(px - 3.8, pz + 2.0);
    const proxStele = THREE.MathUtils.clamp(1.0 - distStele / 4.8, 0, 1);

    // 3. 创意亮点①：第三排 5 块松动暗砖真实向内凹陷 + 错位滑移 + 密道石门开启
    const targetSecret = state.secretOpen ? 1.0 : 0.0;
    state.secretProgress += (targetSecret - state.secretProgress) * (1 - Math.exp(-clampDt * 2.5));
    const sp = state.secretProgress;

    for (let i = 0; i < looseBricks.length; i++) {
      const lb = looseBricks[i];
      const localT = THREE.MathUtils.clamp((sp - lb.delay) / (1.0 - lb.delay), 0, 1);
      // 前段 0..0.42：向内凹陷并伴随细微石振；后段 0.32..1.0：错位横移让出暗道
      const pushT = THREE.MathUtils.smoothstep(localT, 0.0, 0.45);
      const slideT = THREE.MathUtils.smoothstep(localT, 0.32, 1.0);
      const rumble = localT > 0.02 && localT < 0.96 ? Math.sin(elapsed * 42 + i * 2.3) * 0.012 : 0;
      lb.group.position.set(
        lb.baseX + lb.slideDir * lb.slideMag * slideT + rumble,
        lb.baseY + (i % 2 === 0 ? 0.04 : -0.04) * slideT,
        lb.baseZ - 0.36 * pushT
      );
    }

    // 上下暗门石扇随第三排解锁联动滑移隐藏
    const leafT = THREE.MathUtils.smoothstep(sp, 0.34, 1.0);
    lowerDoorLeaf.position.set(-2.35 * leafT, 0, -0.24 * leafT);
    upperDoorLeaf.position.set(2.35 * leafT, 0, -0.24 * leafT);

    // 蓝金暗纹、纹章与冰蓝密道光门动态发光
    looseBrickMat.emissiveIntensity = 0.14 + proxSecret * 0.38 + sp * 0.95 + Math.sin(elapsed * 3.4) * 0.06;
    brickRuneEdgeMat.opacity = Math.min(1.0, 0.28 + proxSecret * 0.35 + sp * 0.65);
    brickInlayMat.opacity = Math.min(1.0, 0.42 + proxSecret * 0.3 + sp * 0.55 + Math.sin(elapsed * 4.0) * 0.08);
    crestMat.emissiveIntensity = 0.32 + proxSecret * 0.42 + sp * 0.85 + Math.sin(elapsed * 2.4) * 0.08;
    portalGlowMat.uniforms.uTime.value = elapsed;
    portalGlowMat.uniforms.uOpen.value = sp;
    portalGlowMat.uniforms.uProximity.value = proxSecret;
    secretPortalLight.intensity = 0.85 + proxSecret * 0.85 + sp * 4.4 + Math.sin(elapsed * 4.2) * 0.25;
    secretShaft.setState(0x38bdf8, 0.03 + proxSecret * 0.04 + sp * 0.28, elapsed);

    // 4. 创意亮点②：初代公爵碑文湿气蒸腾消散 + 冰蓝鎏金古篆逐段显影
    const targetReveal = state.steleDecoded ? 1.0 : 0.04;
    const targetFrost = state.steleDecoded ? 0.0 : 0.78;
    state.steleReveal += (targetReveal - state.steleReveal) * (1 - Math.exp(-clampDt * 0.95));
    state.steleFrost += (targetFrost - state.steleFrost) * (1 - Math.exp(-clampDt * 1.15));

    steleRuneMat.uniforms.uReveal.value = state.steleReveal;
    steleRuneMat.uniforms.uTime.value = elapsed;
    steleRuneMat.uniforms.uProximity.value = proxStele;
    steleFrostMat.uniforms.uOpacity.value = state.steleFrost;
    steleFrostMat.uniforms.uTime.value = elapsed;
    steleFrostMesh.visible = state.steleFrost > 0.015;
    steleRuneLight.intensity = 0.28 + state.steleReveal * 2.25 + proxStele * 0.45 + Math.sin(elapsed * 2.9) * 0.15;

    // 烘烤期间持续飘升细微白汽
    if (state.steleDecoded && state.steleFrost > 0.08 && Math.random() < clampDt * 12) {
      spawnBurst({ x: 3.8, y: 1.6 + Math.random() * 1.5, z: -2.75, colorHex: 0xdbeafe, count: 2, spread: 0.9, speedY: 1.1, dirX: 0, dirZ: 0.2 });
    }

    // 5. 5+1 支壁挂火把跳动火舌与真实点光源 + 驱散寒雾联动
    const targetClear = state.deepTorchesLit ? 1.0 : 0.0;
    state.fogClearFactor += (targetClear - state.fogClearFactor) * (1 - Math.exp(-clampDt * 1.6));

    // 深处火把点亮后，藏酒格架的琉璃酒瓶光泽显著增强！
    const glintBoost = 0.24 + state.fogClearFactor * 0.42;
    bottleMats[0].emissiveIntensity = glintBoost;
    bottleMats[1].emissiveIntensity = glintBoost + 0.05;
    bottleMats[2].emissiveIntensity = glintBoost + 0.03;
    bottleMats[3].emissiveIntensity = glintBoost + 0.22;

    for (let i = 0; i < torches.length; i++) {
      const t = torches[i];
      t.power += (t.targetPower - t.power) * (1 - Math.exp(-clampDt * 3.5));
      const flicker = 0.88 + 0.12 * Math.sin(elapsed * 11.4 + t.phase) + 0.06 * Math.cos(elapsed * 17.8 + t.phase * 1.7);
      const eff = t.power * flicker;
      t.light.intensity = 3.25 * eff;
      t.haloMat.opacity = Math.min(0.92, 0.72 * eff);
      t.coalMat.emissiveIntensity = 0.22 + 2.1 * eff;
      for (let f = 0; f < t.flames.length; f++) {
        const fl = t.flames[f];
        fl.visible = t.power > 0.09;
        if (fl.visible) {
          const sx = (0.78 + 0.24 * Math.sin(elapsed * 13.0 + t.phase + f * 1.9)) * Math.min(1.35, t.power);
          const sy = (0.72 + 0.38 * Math.sin(elapsed * 15.6 + t.phase + f * 2.4)) * Math.min(1.45, t.power);
          fl.scale.set(sx, sy, sx);
        }
      }
    }
    ledgerFlame.scale.y = 0.85 + 0.25 * Math.sin(elapsed * 12.2);

    // 6. 百年橡木酒桶轻叩震颤 + 宝石红酒滴落 + 木盆微光涟漪
    if (heroBarrel) {
      if (state.barrelShake > 0.005) {
        state.barrelShake = Math.max(0, state.barrelShake - clampDt * 2.6);
        heroBarrel.barrelBody.rotation.z = Math.sin(elapsed * 48) * 0.032 * state.barrelShake;
        heroBarrel.spigotG.rotation.z = Math.sin(elapsed * 32) * 0.12 * state.barrelShake;
      } else {
        heroBarrel.barrelBody.rotation.z = 0;
        heroBarrel.spigotG.rotation.z = 0;
      }

      // 玩家靠近酒桶时也会偶发一滴自然滴酒
      state.ambientDripCooldown -= clampDt;
      if (state.ambientDripCooldown <= 0 && state.wineDropT < 0) {
        const nearBarrel = Math.hypot(px + 4.8, pz + 1.8) < 4.8;
        state.ambientDripCooldown = nearBarrel ? 3.2 : 6.5;
        state.wineDropT = 0;
      }

      if (state.wineDropT >= 0 && heroBarrel.dropMesh) {
        state.wineDropT += clampDt * 2.8;
        if (state.wineDropT >= 1.0) {
          heroBarrel.dropMesh.visible = false;
          state.wineDropT = -1;
          state.wineRippleT = 0;
        } else {
          heroBarrel.dropMesh.visible = true;
          const dropY = 0.68 - state.wineDropT * state.wineDropT * 0.48;
          heroBarrel.dropMesh.position.y = dropY;
        }
      }

      if (state.wineRippleT >= 0 && heroBarrel.rippleMesh && heroBarrel.rippleMat) {
        state.wineRippleT += clampDt * 1.45;
        if (state.wineRippleT >= 1.0) {
          heroBarrel.rippleMat.opacity = 0;
          state.wineRippleT = -1;
        } else {
          const sc = 0.6 + state.wineRippleT * 2.8;
          heroBarrel.rippleMesh.scale.setScalar(sc);
          heroBarrel.rippleMat.opacity = (1.0 - state.wineRippleT) * 0.82;
        }
      }
    }

    // 7. 昼夜 & 天气联动（灶火厨房光、长廊冷暖光、透气窗雷电闪、水洼雨润与低温寒雾）
    const kitchenWarm = 0.85 + env.sunFactor * 0.35 + env.duskFactor * 0.45 + Math.sin(elapsed * 6.8) * 0.08;
    kitchenLight.intensity = 3.2 * kitchenWarm;
    kitchenShaft.setState(env.nightFactor > 0.5 ? 0xffb862 : 0xffe0a3, 0.16 + 0.09 * kitchenWarm, elapsed);

    const hwColor = env.duskFactor > 0.45 ? 0xffcba0 : env.nightFactor > 0.5 ? 0x93c5fd : 0xe2ecff;
    hallwayLight.color.setHex(hwColor);
    hallwayLight.intensity = 1.7 + env.sunFactor * 0.65 + env.lightningFlash * 2.4;
    hwBackMat.emissive.setHex(hwColor);

    const ventOp = 0.08 + env.sunFactor * 0.08 + env.nightFactor * 0.07 + env.lightningFlash * 0.45;
    ventGlowMat.opacity = Math.min(1.0, 0.32 + env.sunFactor * 0.3 + env.lightningFlash * 0.85);
    ventShaft.setState(env.duskFactor > 0.4 ? 0xffca8a : 0x93c5fd, ventOp, elapsed);

    // 湿润水洼与贴地低温白雾（随 env.fogDensity 增强，随火把点亮明显淡化后退！）
    puddleMat.uniforms.uTime.value = elapsed;
    puddleMat.uniforms.uWarmBoost.value = 0.42 + state.fogClearFactor * 0.58;
    puddleMat.uniforms.uSecretBoost.value = 0.18 + sp * 0.82 + proxSecret * 0.25;
    puddleMat.uniforms.uRain.value = env.rainIntensity || 0;

    const weatherFogFactor = 0.62 + (env.fogDensity || 0) * 0.55;
    const mistDensity = Math.max(0.16, weatherFogFactor * (1.0 - state.fogClearFactor * 0.72));
    groundMistMat.uniforms.uTime.value = elapsed;
    groundMistMat.uniforms.uDensity.value = mistDensity;
    groundMistMat.uniforms.uWarmth.value = state.fogClearFactor;
    mistSpriteMat.opacity = Math.max(0.04, 0.24 * mistDensity);

    for (let i = 0; i < mistSprites.length; i++) {
      const m = mistSprites[i];
      m.sp.position.x = ((m.baseX + elapsed * m.speed + 16) % 32) - 16;
      m.sp.position.y = 0.38 + Math.sin(elapsed * 0.9 + m.phase) * 0.09 - state.fogClearFactor * 0.12;
    }

    // 8. 粒子更新：冰晶微尘 + 火把火星 + 机关水汽/寒霜爆发
    const fArr = frostGeo.attributes.position.array;
    const windDrift = 0.18 + (env.windStrength || 0.2) * 0.35;
    for (let i = 0; i < frostCount; i++) {
      const ph = frostSeeds[i * 3];
      const spd = frostSeeds[i * 3 + 1];
      const isNearSec = frostSeeds[i * 3 + 2] > 0.5;
      const boost = isNearSec ? (1.0 + sp * 1.4 + proxSecret * 0.7) : 1.0;
      fArr[i * 3] += Math.sin(elapsed * 0.65 + ph) * clampDt * windDrift * boost;
      fArr[i * 3 + 1] += Math.cos(elapsed * 0.85 + ph * 1.3) * clampDt * spd * 0.55 * boost;
      if (fArr[i * 3 + 1] < 0.2) fArr[i * 3 + 1] = 4.9;
      if (fArr[i * 3 + 1] > 5.4) fArr[i * 3 + 1] = 0.35;
    }
    frostGeo.attributes.position.needsUpdate = true;
    frostMat.opacity = 0.46 + sp * 0.26 + (1.0 - state.fogClearFactor) * 0.16;

    const eArr = emberGeo.attributes.position.array;
    for (let i = 0; i < emberCount; i++) {
      const t = torches[emberTorchIdx[i]];
      emberLife[i] += clampDt * (0.55 + t.power * 0.65);
      if (emberLife[i] >= 1.0) {
        emberLife[i] = 0;
      }
      if (t.power < 0.12) {
        eArr[i * 3 + 1] = -99;
      } else {
        const lt = emberLife[i];
        eArr[i * 3] = t.worldPos.x + Math.sin(elapsed * 4.5 + i * 2.1) * (0.14 + lt * 0.22);
        eArr[i * 3 + 1] = t.worldPos.y + lt * (1.25 + t.power * 0.55);
        eArr[i * 3 + 2] = t.worldPos.z + Math.cos(elapsed * 3.8 + i * 1.7) * 0.16;
      }
    }
    emberGeo.attributes.position.needsUpdate = true;

    const bArr = burstGeo.attributes.position.array;
    let burstDirty = false;
    for (let i = 0; i < burstCount; i++) {
      if (burstAge[i] < burstMax[i]) {
        burstAge[i] += clampDt;
        bArr[i * 3] += burstVel[i * 3] * clampDt;
        bArr[i * 3 + 1] += burstVel[i * 3 + 1] * clampDt;
        bArr[i * 3 + 2] += burstVel[i * 3 + 2] * clampDt;
        burstVel[i * 3 + 1] *= 0.985;
        if (burstAge[i] >= burstMax[i]) bArr[i * 3 + 1] = -99;
        burstDirty = true;
      }
    }
    if (burstDirty) burstGeo.attributes.position.needsUpdate = true;
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      disposed = true;
      for (const id of pendingTimers) clearTimeout(id);
      pendingTimers.clear();
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["cellar"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["cellar"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/cellar/far.js
 * R1 / R7 远景与深窖纵深层 — 公爵府 · 拱窟地下酒窖（cellar）
 *
 * 严格零外部模块引入约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 *  1. 无损探测 cellar.js 既有后墙、踢脚台、后壁薄圆环与桶形穹顶后垂裙边，
 *     替换为精确五跨尖拱透视廊壁与 1.14m 厚石砌深拱券内衬（dispose 100% 复原）；
 *  2. 挂载曲面全景画幅 assets/world3d/backdrops/cellar_far.webp（严置于 z = -13.0，零穿墙），
 *     精准对齐地平线与五跨石拱构图，拉出幽深石拱酒廊与冷蓝幽光的空气透视；
 *  3. 深窖中远景实景视差层（z = -6.8 ~ -10.0）：湿润暗青石廊地坪、深顶石盖、
 *     纵深剪影石墩拱肋、幽蓝悬垂魔晶灯串与微光寒雾酒桶轮廓；
 *  4. 自定义 GLSL 深窖贴地寒雾幕 + 拱口/气窗体积冰蓝光尘（H.createSunbeamDustMotes），
 *     全层 0 新增 PointLight，零每帧 GC。
 */

const BACK_WALL_FRONT_Z = -5.80;
const REVEAL_BACK_Z = -6.92;
const REVEAL_DEPTH = BACK_WALL_FRONT_Z - REVEAL_BACK_Z; // 1.12m 厚石拱券纵深

// 严密对齐 cellar.js 6 根石墩 [-14.2, -8.8, -3.4, 2.0, 7.4, 12.6] 之间的五跨深窖拱廊洞口
// 其中 Bay 2（cx = -0.68）拱肩高度经三角校核严格低于高气窗 ventGroup（x∈[-3.06,-1.34], y>=5.16）
const GALLERY_BAYS = [
  { id: 'bay0', cx: -11.50, halfW: 1.66, springY: 3.55, apexY: 5.42 },
  { id: 'bay1', cx: -6.10, halfW: 1.66, springY: 3.55, apexY: 5.42 },
  { id: 'bay2', cx: -0.68, halfW: 1.60, springY: 3.40, apexY: 5.28 },
  { id: 'bay3', cx: 4.70, halfW: 1.70, springY: 3.60, apexY: 5.55 },
  { id: 'bay4', cx: 10.00, halfW: 1.64, springY: 3.55, apexY: 5.44 },
];

const ARCH_PIER_XS = [-14.2, -8.8, -3.4, 2.0, 7.4, 12.6];

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const camMeta = (sceneMeta && sceneMeta.camera) || { minX: -10.5, maxX: 10.5 };
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'cellar_layer_far';

  // 记录全部对 built.group 的可逆改动，于 dispose() 100% 无损复原
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  function cloneRepeatTex(tex, rx, ry, srgb = false) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    if (srgb && 'SRGBColorSpace' in THREE) c.colorSpace = THREE.SRGBColorSpace;
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  // =========================================================================
  // 1. 探测 cellar.js 后墙、踢脚石台、桶形拱顶后垂边与薄圆环，执行可逆五跨开拱
  // =========================================================================
  const found = {
    backWall: null,
    plinthBack: null,
    vaultCeiling: null,
    blindRings: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      if (gType === 'BoxGeometry') {
        if (
          Math.abs((p.width || 0) - 36.4) < 0.25 &&
          Math.abs((p.height || 0) - 8.6) < 0.25 &&
          Math.abs(tmpWorld.z - (-6.2)) < 0.25
        ) {
          found.backWall = obj;
          return;
        }
        if (
          Math.abs((p.width || 0) - 36.0) < 0.25 &&
          Math.abs((p.height || 0) - 0.62) < 0.12 &&
          Math.abs(tmpWorld.z - (-5.65)) < 0.2
        ) {
          found.plinthBack = obj;
          return;
        }
      }

      if (
        gType === 'CylinderGeometry' &&
        Math.abs((p.radiusTop || 0) - 6.35) < 0.2 &&
        Math.abs((p.height || 0) - 36.2) < 0.4
      ) {
        found.vaultCeiling = obj;
        return;
      }

      if (
        gType === 'TorusGeometry' &&
        Math.abs((p.radius || 0) - 1.85) < 0.12 &&
        Math.abs(tmpWorld.y - 3.85) < 0.2 &&
        Math.abs(tmpWorld.z - (-5.72)) < 0.2
      ) {
        found.blindRings.push(obj);
      }
    });
  }

  // PBR 微浮雕共享材质（仅限合法 worldTex PBR 键，全部纳入 tracker）
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const cobbleBump = worldTex && worldTex.bumps ? worldTex.bumps.cobble : null;
  const cobbleRough = worldTex && worldTex.roughness ? worldTex.roughness.cobble : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x586478,
    bumpMap: cloneRepeatTex(ashlarBump, 1.8, 2.6, false),
    bumpScale: 0.036,
    roughnessMap: cloneRepeatTex(ashlarRough, 1.8, 2.6, false),
    roughness: 0.84,
    metalness: 0.07,
    side: THREE.DoubleSide,
  }));

  const deepPierMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b485e,
    bumpMap: ashlarBump,
    bumpScale: 0.028,
    roughnessMap: ashlarRough,
    roughness: 0.88,
    metalness: 0.06,
  }));

  const deepVaultCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263144,
    roughness: 0.94,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  const deepIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    bumpMap: ironBump,
    bumpScale: 0.015,
    roughnessMap: ironRough,
    roughness: 0.46,
    metalness: 0.84,
  }));

  const wetFloorSpec = worldTex && typeof worldTex.wetCobble === 'function' ? worldTex.wetCobble() : null;
  const deepFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x62748e,
    map: wetFloorSpec ? cloneRepeatTex(wetFloorSpec.map, 11, 2.4, true) : null,
    bumpMap: cloneRepeatTex(cobbleBump, 11, 2.4, false),
    bumpScale: 0.022,
    roughnessMap: wetFloorSpec
      ? cloneRepeatTex(wetFloorSpec.roughnessMap, 11, 2.4, false)
      : cloneRepeatTex(cobbleRough, 11, 2.4, false),
    roughness: 0.36,
    metalness: 0.18,
  }));

  // 采样单段二次贝塞尔尖拱曲线（供开孔轮廓与厚石拱券顶内衬共用，严丝合缝）
  function samplePointedArch(bay, halfSteps = 8) {
    const pts = [];
    const rise = bay.apexY - bay.springY;
    const ctrlY = bay.springY + rise * 0.62;
    for (let i = 0; i <= halfSteps; i++) {
      const t = i / halfSteps;
      const omt = 1 - t;
      const x = omt * omt * (bay.cx - bay.halfW) + 2 * omt * t * (bay.cx - bay.halfW) + t * t * bay.cx;
      const y = omt * omt * bay.springY + 2 * omt * t * ctrlY + t * t * bay.apexY;
      pts.push([x, y]);
    }
    for (let i = 1; i <= halfSteps; i++) {
      const t = i / halfSteps;
      const omt = 1 - t;
      const x = omt * omt * bay.cx + 2 * omt * t * (bay.cx + bay.halfW) + t * t * (bay.cx + bay.halfW);
      const y = omt * omt * bay.apexY + 2 * omt * t * ctrlY + t * t * bay.springY;
      pts.push([x, y]);
    }
    return pts;
  }

  function buildArchSoffitGeo(bay, zFront, zBack) {
    const curvePts = samplePointedArch(bay, 8);
    const segs = curvePts.length - 1;
    const positions = new Float32Array((segs + 1) * 2 * 3);
    const uvs = new Float32Array((segs + 1) * 2 * 2);
    const indices = [];

    for (let i = 0; i <= segs; i++) {
      const [px, py] = curvePts[i];
      const u = i / segs;
      const vIdx = i * 2;
      positions[vIdx * 3] = px;
      positions[vIdx * 3 + 1] = py;
      positions[vIdx * 3 + 2] = zFront;
      uvs[vIdx * 2] = u * 2.4;
      uvs[vIdx * 2 + 1] = 0;

      positions[(vIdx + 1) * 3] = px;
      positions[(vIdx + 1) * 3 + 1] = py;
      positions[(vIdx + 1) * 3 + 2] = zBack;
      uvs[(vIdx + 1) * 2] = u * 2.4;
      uvs[(vIdx + 1) * 2 + 1] = 1;

      if (i < segs) {
        const a = vIdx;
        const b = vIdx + 1;
        const c = vIdx + 2;
        const d = vIdx + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // 1a. 精准五跨尖拱透视后墙（单一非自交外轮廓，严格 1:1 复原原石墙 UV）
  if (found.backWall) {
    hideTemporarily(found.backWall);
    for (let i = 0; i < found.blindRings.length; i++) {
      hideTemporarily(found.blindRings[i]);
    }

    const wallMinX = -18.2;
    const wallMaxX = 18.2;
    const wallWidth = wallMaxX - wallMinX;
    const wallHeight = 8.6;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, 0);
    for (let i = 0; i < GALLERY_BAYS.length; i++) {
      const bay = GALLERY_BAYS[i];
      const rise = bay.apexY - bay.springY;
      const ctrlY = bay.springY + rise * 0.62;
      wallShape.lineTo(bay.cx - bay.halfW, 0);
      wallShape.lineTo(bay.cx - bay.halfW, bay.springY);
      wallShape.quadraticCurveTo(bay.cx - bay.halfW, ctrlY, bay.cx, bay.apexY);
      wallShape.quadraticCurveTo(bay.cx + bay.halfW, ctrlY, bay.cx + bay.halfW, bay.springY);
      wallShape.lineTo(bay.cx + bay.halfW, 0);
    }
    wallShape.lineTo(wallMaxX, 0);
    wallShape.lineTo(wallMaxX, wallHeight);
    wallShape.lineTo(wallMinX, wallHeight);
    wallShape.closePath();

    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 16));
    const pos = wallGeo.attributes.position;
    const uv = wallGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - wallMinX) / wallWidth, pos.getY(i) / wallHeight);
    }
    uv.needsUpdate = true;

    // 复用原后墙材质（绝不交给 tracker 销毁）
    const frontFace = new THREE.Mesh(wallGeo, found.backWall.material);
    frontFace.position.set(0, 0, BACK_WALL_FRONT_Z);
    frontFace.receiveShadow = true;
    group.add(frontFace);

    // 背面实体暗石封背，杜绝斜视漏边
    const backFace = new THREE.Mesh(wallGeo, deepPierMat);
    backFace.position.set(0, 0, REVEAL_BACK_Z);
    group.add(backFace);

    // 为全部五跨拱门构建 1.12m 厚石砌侧壁、弧形拱券内衬、阶石门槛与拱顶短铁栅齿
    const revealCenterZ = (BACK_WALL_FRONT_Z + REVEAL_BACK_Z) * 0.5;
    const jambThick = 0.14;
    const capGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.18, REVEAL_DEPTH + 0.08));

    for (let i = 0; i < GALLERY_BAYS.length; i++) {
      const bay = GALLERY_BAYS[i];
      const jambGeo = tracker.geo(new THREE.BoxGeometry(jambThick, bay.springY + 0.04, REVEAL_DEPTH));

      const jambL = new THREE.Mesh(jambGeo, revealStoneMat);
      jambL.position.set(bay.cx - bay.halfW - jambThick * 0.45, bay.springY * 0.5, revealCenterZ);
      const jambR = new THREE.Mesh(jambGeo, revealStoneMat);
      jambR.position.set(bay.cx + bay.halfW + jambThick * 0.45, bay.springY * 0.5, revealCenterZ);

      const capL = new THREE.Mesh(capGeo, revealStoneMat);
      capL.position.set(bay.cx - bay.halfW - 0.02, bay.springY - 0.04, revealCenterZ);
      const capR = new THREE.Mesh(capGeo, revealStoneMat);
      capR.position.set(bay.cx + bay.halfW + 0.02, bay.springY - 0.04, revealCenterZ);

      const soffitMesh = new THREE.Mesh(buildArchSoffitGeo(bay, BACK_WALL_FRONT_Z + 0.02, REVEAL_BACK_Z - 0.02), revealStoneMat);

      // 拱门底沿磨损青石门槛石条
      const thresh = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(bay.halfW * 2 + 0.18, 0.075, REVEAL_DEPTH + 0.16)),
        revealStoneMat
      );
      thresh.position.set(bay.cx, 0.035, revealCenterZ);
      thresh.receiveShadow = true;

      // 拱顶悬垂锻铁落栅短齿（强化城堡酒窖建筑韵味，同时完整留空 90% 远景视野）
      const portcullisBar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(bay.halfW * 1.48, 0.06, 0.06)),
        deepIronMat
      );
      portcullisBar.position.set(bay.cx, bay.apexY - 0.72, revealCenterZ + 0.05);

      group.add(jambL, jambR, capL, capR, soffitMesh, thresh, portcullisBar);

      for (let s = -2; s <= 2; s++) {
        const sx = bay.cx + s * (bay.halfW * 0.3);
        const spikeH = 0.52 - Math.abs(s) * 0.09;
        const spike = new THREE.Mesh(
          tracker.geo(new THREE.CylinderGeometry(0.018, 0.008, spikeH, 6)),
          deepIronMat
        );
        spike.position.set(sx, bay.apexY - 0.72 - spikeH * 0.32, revealCenterZ + 0.05);
        group.add(spike);
      }
    }
  }

  // 1b. 分段还原后墙踢脚石台（严密避开五跨拱洞通道）
  if (found.plinthBack) {
    hideTemporarily(found.plinthBack);
    const plinthSpans = [
      [-18.0, GALLERY_BAYS[0].cx - GALLERY_BAYS[0].halfW],
      [GALLERY_BAYS[0].cx + GALLERY_BAYS[0].halfW, GALLERY_BAYS[1].cx - GALLERY_BAYS[1].halfW],
      [GALLERY_BAYS[1].cx + GALLERY_BAYS[1].halfW, GALLERY_BAYS[2].cx - GALLERY_BAYS[2].halfW],
      [GALLERY_BAYS[2].cx + GALLERY_BAYS[2].halfW, GALLERY_BAYS[3].cx - GALLERY_BAYS[3].halfW],
      [GALLERY_BAYS[3].cx + GALLERY_BAYS[3].halfW, GALLERY_BAYS[4].cx - GALLERY_BAYS[4].halfW],
      [GALLERY_BAYS[4].cx + GALLERY_BAYS[4].halfW, 18.0],
    ];
    for (let i = 0; i < plinthSpans.length; i++) {
      const [x0, x1] = plinthSpans[i];
      const sw = x1 - x0;
      if (sw <= 0.1) continue;
      const seg = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(sw, 0.62, 0.42)),
        found.plinthBack.material
      );
      seg.position.set((x0 + x1) * 0.5, 0.31, -5.65);
      group.add(seg);
    }
  }

  // 1c. 可逆裁短桶形石拱顶后垂裙边（止于 z = -6.05, y = 6.72，严密封顶且绝不遮挡五跨深窖远景！）
  if (found.vaultCeiling) {
    hideTemporarily(found.vaultCeiling);
    const trimmedVaultGeo = tracker.geo(
      new THREE.CylinderGeometry(6.35, 6.35, 36.2, 24, 1, true, 0, 2.56)
    );
    const trimmedVault = new THREE.Mesh(trimmedVaultGeo, found.vaultCeiling.material);
    trimmedVault.rotation.copy(found.vaultCeiling.rotation);
    trimmedVault.scale.copy(found.vaultCeiling.scale);
    trimmedVault.position.copy(found.vaultCeiling.position);
    group.add(trimmedVault);
  }

  // =========================================================================
  // 2. 深窖远景曲面全景画幅（assets/world3d/backdrops/cellar_far.webp）
  //    几何校核：width=44, curveRadius=78 => thetaMax=0.282 rad =>
  //    弧端前凸 deltaZ = (1 - cos(0.282)) * 78 = 3.08m；中心放 z = -13.2 =>
  //    弧端最前处 z = -10.12，严密退于 z = -9.6 剪影石墩之后，全幅零穿墙、零漏边。
  // =========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/cellar_far.webp',
    fallbackType: 'crypt',
    width: 44,
    height: 10.8,
    curveRadius: 78,
    fog: true,
    opacity: 1.0,
    tint: 0xecf4ff,
    edgeFade: false,
    emissiveIntensity: 0.78,
    parallax: 0.085,
    segsX: 36,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 3.35, -13.2);
  group.add(backdrop.group);

  // =========================================================================
  // 3. 中远景 3D 纵深酒廊构件（z = -6.9 ~ -9.9，赋予横移漫游真实立体视差）
  // =========================================================================
  const deepGalleryGroup = new THREE.Group();
  deepGalleryGroup.name = 'cellar_deep_gallery_parallax';
  group.add(deepGalleryGroup);

  // 3a. 延展湿润暗青石廊地坪 + 深顶暗石封盖（杜绝透过拱洞见空）
  const deepFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(40, 7.6)), deepFloorMat);
  deepFloor.rotation.x = -Math.PI * 0.5;
  deepFloor.position.set(0, -0.012, -9.85);
  deepFloor.receiveShadow = true;
  deepGalleryGroup.add(deepFloor);

  const deepCeiling = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(40, 7.6)), deepVaultCapMat);
  deepCeiling.rotation.x = Math.PI * 0.5;
  deepCeiling.position.set(0, 6.72, -9.85);
  deepGalleryGroup.add(deepCeiling);

  // 3b. 6 根纵深剪影石柱（严密对准主石墩 X 轴，绝不遮挡五跨拱洞中心视野）+ 横向暗拱肋
  const farPierGeo = tracker.geo(new THREE.BoxGeometry(0.92, 6.65, 0.92));
  const farPierPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.48, 1.24));
  const farPierCapGeo = tracker.geo(new THREE.BoxGeometry(1.2, 0.28, 1.2));
  const farVaultBeamGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.54, 3.2));

  for (let i = 0; i < ARCH_PIER_XS.length; i++) {
    const px = ARCH_PIER_XS[i];
    const fp = new THREE.Mesh(farPierGeo, deepPierMat);
    fp.position.set(px, 3.32, -9.55);
    const fBase = new THREE.Mesh(farPierPlinthGeo, deepPierMat);
    fBase.position.set(px, 0.24, -9.55);
    const fCap = new THREE.Mesh(farPierCapGeo, deepPierMat);
    fCap.position.set(px, 4.15, -9.55);
    const fBeam = new THREE.Mesh(farVaultBeamGeo, deepPierMat);
    fBeam.position.set(px, 5.95, -8.25);
    deepGalleryGroup.add(fp, fBase, fCap, fBeam);
  }

  // 3c. 远廊五盏悬垂冰蓝魔晶吊灯（0 PointLight，自发光晶核 + 冰青光晕，精准呼应 cellar_far.webp）
  const crystalCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f6ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 2.3,
    roughness: 0.14,
    metalness: 0.1,
  }));
  const chainGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 2.35, 6));
  const capConeGeo = tracker.geo(new THREE.ConeGeometry(0.18, 0.22, 6));
  const crystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.17, 0));
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const hangingLanterns = [];
  for (let i = 0; i < GALLERY_BAYS.length; i++) {
    const bay = GALLERY_BAYS[i];
    const lg = new THREE.Group();
    const ly = 4.22 + (i % 2) * 0.16;
    const lz = -8.45 - (i % 2) * 0.35;
    lg.position.set(bay.cx, ly, lz);

    const chain = new THREE.Mesh(chainGeo, deepIronMat);
    chain.position.y = 1.48;
    const hood = new THREE.Mesh(capConeGeo, deepIronMat);
    hood.position.y = 0.28;
    const botFinial = new THREE.Mesh(capConeGeo, deepIronMat);
    botFinial.rotation.x = Math.PI;
    botFinial.scale.set(0.55, 0.75, 0.55);
    botFinial.position.y = -0.34;

    const crystal = new THREE.Mesh(crystalGeo, crystalCoreMat);
    crystal.scale.set(0.88, 1.55, 0.88);
    crystal.position.y = -0.02;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: i <= 1 ? 0x93d5ff : 0x38bdf8,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.02;
    halo.scale.set(2.35, 2.35, 1);

    // 地面冷蓝微光倒影精灵（贴平远廊湿石板，增强纵深倒影连贯感）
    const reflMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const refl = new THREE.Sprite(reflMat);
    refl.position.set(bay.cx, 0.08, lz);
    refl.scale.set(2.8, 0.65, 1);
    deepGalleryGroup.add(refl);

    lg.add(chain, hood, botFinial, crystal, halo);
    deepGalleryGroup.add(lg);
    hangingLanterns.push({
      group: lg,
      crystal,
      haloMat,
      reflMat,
      phase: i * 1.42 + 0.5,
    });
  }

  // 3d. 左翼远廊深处隐约可见的陈酿巨桶剪影（位于 Bay 0/1 偏侧 z = -8.7，衔接左侧酒桶阵与画幅）
  const farBarrelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a281d,
    roughness: 0.86,
    metalness: 0.05,
  }));
  const farBarrelGeo = tracker.geo(new THREE.CylinderGeometry(0.84, 0.84, 1.65, 16));
  farBarrelGeo.rotateX(Math.PI * 0.5);
  const farHoopGeo = tracker.geo(new THREE.TorusGeometry(0.86, 0.032, 6, 18));

  [
    { x: -12.35, y: 1.05, z: -8.65, s: 1.05 },
    { x: -6.85, y: 1.02, z: -8.85, s: 0.98 },
  ].forEach((fb) => {
    const bg = new THREE.Group();
    bg.position.set(fb.x, fb.y, fb.z);
    bg.scale.setScalar(fb.s);
    bg.add(new THREE.Mesh(farBarrelGeo, farBarrelMat));
    [-0.55, 0.55].forEach((hz) => {
      const h = new THREE.Mesh(farHoopGeo, deepIronMat);
      h.position.z = hz;
      bg.add(h);
    });
    deepGalleryGroup.add(bg);
  });

  // =========================================================================
  // 4. 深窖寒雾过渡光幕（ShaderMaterial）与幽蓝地窖体积浮尘（H.createSunbeamDustMotes）
  // =========================================================================
  const depthMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0x4b7cb8) },
      uHighlightColor: { value: new THREE.Color(0x7dd3fc) },
      uOpacity: { value: 0.24 },
      uLightning: { value: 0 },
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
      uniform vec3 uMistColor;
      uniform vec3 uHighlightColor;
      uniform float uOpacity;
      uniform float uLightning;
      varying vec2 vUv;

      void main() {
        float w1 = sin(vUv.x * 13.0 - uTime * 0.24) * cos(vUv.y * 5.0 + uTime * 0.16);
        float w2 = sin(vUv.x * 23.0 + uTime * 0.34 - vUv.y * 7.0);
        float swirl = 0.55 + 0.25 * w1 + 0.20 * w2;
        // 底部浓郁衔接湿石板，上方通透确保清晰可见 cellar_far.webp 石拱与冰蓝吊灯
        float lowBand = smoothstep(0.68, 0.04, vUv.y);
        float edgeX = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
        float rightGlow = smoothstep(0.45, 0.92, vUv.x) * (0.4 + 0.6 * smoothstep(0.65, 0.12, vUv.y));
        vec3 col = mix(uMistColor, uHighlightColor, rightGlow * 0.55);
        col += vec3(0.75, 0.88, 1.0) * uLightning * 0.45;
        float alpha = lowBand * edgeX * swirl * uOpacity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.56));
      }
    `,
  }));

  const depthMistPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(38, 6.4)), depthMistMat);
  depthMistPlane.position.set(0, 2.75, -10.05);
  group.add(depthMistPlane);

  // 幽蓝地窖体积浮尘：分布在主要透视拱口与高气窗光柱下方
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const moteSpecs = [
    { x: -0.68, y: 2.6, z: -7.1, w: 3.4, h: 4.2, d: 2.4, count: 44, colors: [0x7dd3fc, 0xbae6fd, 0xffe4a8], seed: 611 },
    { x: 4.70, y: 2.7, z: -7.2, w: 3.8, h: 4.5, d: 2.6, count: 52, colors: [0x38bdf8, 0x7dd3fc, 0xe0f2fe], seed: 641 },
    { x: 10.00, y: 2.6, z: -7.1, w: 3.4, h: 4.3, d: 2.4, count: 44, colors: [0x38bdf8, 0x93c5fd, 0xe0f2fe], seed: 677 },
    { x: -2.20, y: 3.1, z: -3.55, w: 2.2, h: 4.4, d: 2.2, count: 34, colors: [0xbae6fd, 0xe0f2fe, 0x93c5fd], seed: 701 },
  ];
  const moteHandles = [];
  for (let i = 0; i < moteSpecs.length; i++) {
    const ms = moteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ms.count * moteDensity),
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: ms.colors,
      size: 20,
      opacity: 0.62,
      speed: 0.22,
      seed: ms.seed,
    });
    dm.group.position.set(ms.x, ms.y, ms.z);
    group.add(dm.group);
    moteHandles.push(dm);
  }

  // =========================================================================
  // 5. 零 GC 实时帧更新（响应昼夜、大雾、闪电、微风与相机 X 视差）
  // =========================================================================
  const colTintDawn = new THREE.Color(0xf2f7ff);
  const colTintDusk = new THREE.Color(0xf6e6dc);
  const colTintNight = new THREE.Color(0xdbeaff);
  const colMistDawn = new THREE.Color(0x6b95c9);
  const colMistDusk = new THREE.Color(0x5b6fa6);
  const colMistNight = new THREE.Color(0x3a649e);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.22;
    const lightning = e.lightningFlash || 0;

    // 5a. 曲面远景画幅平滑视差与清晰冷暖辉度补偿（大雾夜晚依然清晰深邃）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpCol.copy(colTintDawn);
      if (dusk > 0.01) tmpCol.lerp(colTintDusk, dusk * 0.55);
      if (night > 0.01) tmpCol.lerp(colTintNight, night * 0.72);
      backdrop.material.color.copy(tmpCol);
      backdrop.material.emissiveIntensity =
        0.74 + sun * 0.14 + dusk * 0.12 + night * 0.16 + lightning * 0.36;
    }

    // 5b. 远廊悬垂冰蓝魔晶灯微摆与呼吸辉光
    const lanternBreathBase = 0.82 + night * 0.24 + dusk * 0.14 + fog * 0.12;
    crystalCoreMat.emissiveIntensity = 2.0 + night * 0.55 + Math.sin(elapsed * 2.2) * 0.18;
    for (let i = 0; i < hangingLanterns.length; i++) {
      const hl = hangingLanterns[i];
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 2.6 + hl.phase);
      hl.group.rotation.z = Math.sin(elapsed * 0.85 + hl.phase) * (0.018 + wind * 0.025);
      hl.crystal.rotation.y = elapsed * 0.45 + hl.phase;
      hl.haloMat.opacity = Math.min(0.86, 0.52 * lanternBreathBase * pulse);
      hl.reflMat.opacity = Math.min(0.40, 0.20 * lanternBreathBase * pulse);
    }

    // 5c. 深窖贴地寒雾幕色彩与流速更新
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.65);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    depthMistMat.uniforms.uTime.value = elapsed;
    depthMistMat.uniforms.uMistColor.value.copy(tmpCol);
    depthMistMat.uniforms.uOpacity.value = 0.18 + fog * 0.16 + night * 0.06;
    depthMistMat.uniforms.uLightning.value = lightning;

    // 5d. 幽蓝地窖体积浮尘更新
    for (let i = 0; i < moteHandles.length; i++) {
      moteHandles[i].update(safeDt, elapsed, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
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
 * js/world3d/layers/cellar/near.js
 * R2 / R3 / R4 近景框景、中景拱窟建筑解积木化与水镜接地阴影层 — 公爵府 · 拱窟地下酒窖（cellar）
 *
 * 严格零外部模块引入约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 *  1. R2 前景电影级框景（严格 z = 4.18 > walkBounds.maxZ + 0.5）：
 *     三跨粗犷厚重哥特石砌酒窖拱廊（H.createExtrudedGothicArch）+ 锻铁铆钉抱箍 + 悬链 +
 *     陈旧深蓝纹章防潮布幔（H.createDrapedFabricBanner），中央净空 10.6m 确保四机位零遮挡；
 *  2. R3 中景拱窟立面解积木化：
 *     - 后壁五跨透视拱门增补斜角哥特石拱框（H.createExtrudedGothicArch）；
 *     - PBR ashlar / cobble / iron / walnut 微浮雕材质精修 6 根石墩、拱肩托石、拱顶雕花锁石、
 *       锻铁抱箍、右侧孤悬火把支撑石柱、4 座巨桶石托座及公爵石碑低矮石桩铁链护栏；
 *     - 可逆隐藏原场景粗糙方块青苔，替换为自然暗绿湿苔簇（零荧光色）；
 *  3. R4 地坪水镜与全量接触阴影：
 *     - 4 处高光泽潮湿反光水镜（H.createWetPuddleMirror），倒映冰蓝与暖焰双色光晕；
 *     - 为全部石墩、橡木巨桶、滴酒盆、储酒架、碑文石柱、账簿台、木箱、暗砖墙及前景石柱全铺接触阴影。
 */

const ARCH_PIER_XS = [-14.2, -8.8, -3.4, 2.0, 7.4, 12.6];

const BACK_ARCH_BAYS = [
  { x: -11.50, w: 3.32, h: 5.50 },
  { x: -6.10, w: 3.32, h: 5.50 },
  { x: -0.68, w: 3.20, h: 5.36 },
  { x: 4.70, w: 3.40, h: 5.62 },
  { x: 10.00, w: 3.28, h: 5.52 },
];

function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'cellar_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15.5,
    maxX: 15.5,
    minZ: -2.2,
    maxZ: 2.6,
  };
  // 严守 z > walkBounds.maxZ + 0.5（3.10），且稳稳落于 cellar.js z<=6.4 的青石地坪之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.58, 4.18);

  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  // 严格仅取合法 PBR 纹理键：ashlar / cobble / iron / walnut
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const cobbleBump = worldTex && worldTex.bumps ? worldTex.bumps.cobble : null;
  const cobbleRough = worldTex && worldTex.roughness ? worldTex.roughness.cobble : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;

  // =========================================================================
  // 共享冷峻地窖 PBR 材质库（全部托管于 tracker）
  // =========================================================================
  const mats = {
    ashlarDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x647185,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.80,
      metalness: 0.07,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7a889e,
      bumpMap: ashlarBump,
      bumpScale: 0.032,
      roughnessMap: ashlarRough,
      roughness: 0.72,
      metalness: 0.09,
    })),
    ashlarSpandrel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x586478,
      bumpMap: cloneRepeatMap(ashlarBump, 14, 1.4),
      bumpScale: 0.036,
      roughnessMap: cloneRepeatMap(ashlarRough, 14, 1.4),
      roughness: 0.82,
      metalness: 0.07,
    })),
    cobbleCradle: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5b677a,
      bumpMap: cobbleBump,
      bumpScale: 0.034,
      roughnessMap: cobbleRough,
      roughness: 0.76,
      metalness: 0.08,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x222833,
      bumpMap: ironBump,
      bumpScale: 0.02,
      roughnessMap: ironRough,
      roughness: 0.42,
      metalness: 0.86,
    })),
    pewterAccent: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8e9eb4,
      bumpMap: ironBump,
      bumpScale: 0.014,
      roughness: 0.36,
      metalness: 0.78,
    })),
    agedWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x583823,
      bumpMap: walnutBump,
      bumpScale: 0.024,
      roughnessMap: walnutRough,
      roughness: 0.74,
      metalness: 0.05,
    })),
  };

  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.46, { shape = 'oval', y = 0.009, rotY = 0, color = 0x0b1220 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 0. 可逆隐藏原场景粗糙低模青苔方块（石墩脚与石碑台处），改由自然湿苔簇替换
  // =========================================================================
  const hiddenMossCoords = [];
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry || !obj.material) return;
      if (obj.geometry.type !== 'BoxGeometry') return;
      const col = obj.material.color;
      if (!col) return;
      // 精准识别 cellar.js 中 mossMat (0x2c4738) 的方块苔藓占位块
      if (col.getHex() === 0x2c4738) {
        obj.getWorldPosition(tmpW);
        hiddenMossCoords.push({ x: tmpW.x, y: tmpW.y, z: tmpW.z });
        hideTemporarily(obj);
      }
    });
  }

  if (hiddenMossCoords.length > 0) {
    for (let i = 0; i < hiddenMossCoords.length; i++) {
      const mc = hiddenMossCoords[i];
      const isStele = Math.abs(mc.x - 3.8) < 1.3 && mc.z > -3.5;
      const patch = H.createGroundScatterCluster(tracker, {
        type: 'moss',
        count: isStele ? 7 : 10,
        width: isStele ? 0.62 : 1.25,
        depth: isStele ? 0.36 : 0.48,
        scale: isStele ? 0.68 : 0.82,
        color: 0x2b4536,
        y: isStele ? Math.max(0.02, mc.y - 0.07) : 0.008,
        seed: 401 + i * 19,
      });
      patch.position.set(mc.x, 0, mc.z);
      group.add(patch);
    }
  }

  // =========================================================================
  // 1. R2 前景电影级框景：三跨粗犷哥特石砌酒窖拱廊 + 锻铁铆钉 + 悬链 + 防潮旧布幔
  //    中央跨宽 10.6m（内缘 ±5.30m），严格留空 hero / near / props / far 四机位主视野！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'cellar_near_foreground_arcade';
  group.add(fgGroup);

  const frontBays = [
    { x: -11.76, width: 10.6 },
    { x: 0.0, width: 10.6 },
    { x: 11.76, width: 10.6 },
  ];

  for (let i = 0; i < frontBays.length; i++) {
    const fb = frontBays[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: fb.width,
      height: 7.45,
      frameWidth: 0.58,
      depth: 0.58,
      springRatio: 0.58,
      color: 0x5c677a,
      accentColor: 0x8e9fb6,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(fb.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 前景顶部连续石砌拱肩横梁与檐口，无缝衔接桶形石拱天花（高仰角亦无悬空）
  const fgSpandrel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.2, 1.15, 0.72)), mats.ashlarSpandrel);
  fgSpandrel.position.set(0, 8.0, frontArchZ);
  const fgCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.22, 0.86)), mats.ashlarTrim);
  fgCornice.position.set(0, 7.36, frontArchZ);
  const fgIronBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.09, 0.90)), mats.forgedIron);
  fgIronBand.position.set(0, 7.22, frontArchZ);
  fgGroup.add(fgSpandrel, fgCornice, fgIronBand);

  // 双联前景石柱接缝加固：暗灰切角石芯 + 锻铁抱箍铆钉 + 悬垂铁链
  const coupledPierXs = [-5.88, 5.88];
  const seamCoreGeo = tracker.geo(new THREE.BoxGeometry(0.24, 4.42, 0.78));
  const strapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.12, 0.86));
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.032, 7, 7));
  const ringHookGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.024, 8, 16));
  const capBlockGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.30, 0.88));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const core = new THREE.Mesh(seamCoreGeo, mats.ashlarDark);
    core.position.set(px, 2.21, frontArchZ);
    const cap = new THREE.Mesh(capBlockGeo, mats.ashlarTrim);
    cap.position.set(px, 4.46, frontArchZ);
    fgGroup.add(core, cap);

    // 三道锻铁抱箍与圆头铆钉
    [1.05, 2.55, 4.18].forEach((sy) => {
      const strap = new THREE.Mesh(strapGeo, mats.forgedIron);
      strap.position.set(px, sy, frontArchZ);
      fgGroup.add(strap);
      for (let r = -2; r <= 2; r++) {
        const rvF = new THREE.Mesh(rivetGeo, mats.pewterAccent);
        rvF.position.set(px + r * 0.28, sy, frontArchZ + 0.44);
        const rvB = new THREE.Mesh(rivetGeo, mats.pewterAccent);
        rvB.position.set(px + r * 0.28, sy, frontArchZ - 0.44);
        fgGroup.add(rvF, rvB);
      }
    });

    // 柱身铸铁挂环 + 拱肩垂挂弧形铁链（增强中世纪古窖纵深剪影）
    const hook = new THREE.Mesh(ringHookGeo, mats.forgedIron);
    hook.position.set(px, 3.12, frontArchZ - 0.45);
    fgGroup.add(hook);

    const sideSign = px < 0 ? 1 : -1;
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px + sideSign * 0.54, 6.28, frontArchZ - 0.36),
      new THREE.Vector3(px + sideSign * 1.15, 5.72, frontArchZ - 0.38),
      new THREE.Vector3(px + sideSign * 1.88, 6.08, frontArchZ - 0.36),
    ]);
    const chainMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(chainCurve, 16, 0.022, 6, false)),
      mats.forgedIron
    );
    fgGroup.add(chainMesh);
  }

  // 前景陈旧深蓝纹章防潮布幔（贴靠左右前景石柱内缘，净空 x∈[-4.68,+4.68] 丝毫不遮四机位）
  const fgDrapeZ = frontArchZ - 0.52;
  const fgDrapeSpecs = [
    { x: -5.06, w: 0.76, h: 4.55, phase: 0.6 },
    { x: 5.06, w: 0.76, h: 4.55, phase: 2.3 },
    { x: -6.70, w: 0.72, h: 4.45, phase: 3.8 },
    { x: 6.70, w: 0.72, h: 4.45, phase: 5.1 },
  ];
  const tieIronGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 16));
  for (let i = 0; i < fgDrapeSpecs.length; i++) {
    const ds = fgDrapeSpecs[i];
    const drape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: ds.w,
      height: ds.h,
      primaryColor: '#162b4f',
      accentColor: '#98adc7',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.12,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    drape.position.set(ds.x, 2.52, fgDrapeZ);
    fgGroup.add(drape);
    registerFabric(drape, ds.phase, 0.65);

    const tie = new THREE.Mesh(tieIronGeo, mats.pewterAccent);
    tie.rotation.x = Math.PI * 0.5;
    tie.scale.set(1.15, 0.55, 1.0);
    tie.position.set(ds.x, 1.98, fgDrapeZ + 0.02);
    fgGroup.add(tie);
  }

  // =========================================================================
  // 2. R3 中景地下拱窟建筑解积木化：五跨斜角石拱 + 粗石墩线脚/托石 + 桶座石台 + 石碑铁链护栏
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'cellar_near_midground_architecture';
  group.add(midGroup);

  // 2a. 后墙五跨透视拱口精雕斜角哥特石拱（彻底取代原平薄圆环与方块砖墙）
  for (let i = 0; i < BACK_ARCH_BAYS.length; i++) {
    const bb = BACK_ARCH_BAYS[i];
    const bayArch = H.createExtrudedGothicArch(tracker, {
      width: bb.w,
      height: bb.h,
      frameWidth: 0.28,
      depth: 0.32,
      springRatio: 0.64,
      color: 0x677489,
      accentColor: 0x9ab0ca,
      tracery: false,
      pillarBases: true,
      withShadow: false,
    });
    bayArch.position.set(bb.x, 0, -5.68);
    midGroup.add(bayArch);
  }

  // 2b. 6 根主石墩解积木化：切角柱脚护边、双侧半圆石肋、锻铁箍带铆钉、阶梯石托架与穹顶拱心锁石环
  const pierSideRibGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 4.15, 8));
  const pierBandGeo = tracker.geo(new THREE.BoxGeometry(1.06, 0.11, 1.18));
  const corbelTier1Geo = tracker.geo(new THREE.BoxGeometry(1.12, 0.24, 1.38));
  const corbelTier2Geo = tracker.geo(new THREE.BoxGeometry(1.28, 0.22, 1.54));
  const vaultBossRingGeo = tracker.geo(new THREE.TorusGeometry(0.42, 0.08, 8, 16));
  const tieRodGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 5.2, 6));
  tieRodGeo.rotateZ(Math.PI * 0.5);

  for (let i = 0; i < ARCH_PIER_XS.length; i++) {
    const ax = ARCH_PIER_XS[i];
    // 两侧立柱半圆壁肋（破除纯方箱轮廓）
    [-0.46, 0.46].forEach((ox) => {
      const rib = new THREE.Mesh(pierSideRibGeo, mats.ashlarTrim);
      rib.position.set(ax + ox, 2.52, -4.84);
      midGroup.add(rib);
    });

    // 锻铁加固箍带与铆钉（避开 y=3.05 壁挂火把背板）
    [1.58, 3.92].forEach((by) => {
      const band = new THREE.Mesh(pierBandGeo, mats.forgedIron);
      band.position.set(ax, by, -5.35);
      midGroup.add(band);
      [-0.32, 0, 0.32].forEach((rx) => {
        const rv = new THREE.Mesh(rivetGeo, mats.pewterAccent);
        rv.position.set(ax + rx, by, -4.75);
        midGroup.add(rv);
      });
    });

    // 拱肩二阶切角托石（支撑桶形石拱肋起拱点）
    const c1 = new THREE.Mesh(corbelTier1Geo, mats.ashlarDark);
    c1.position.set(ax, 4.44, -5.28);
    const c2 = new THREE.Mesh(corbelTier2Geo, mats.ashlarTrim);
    c2.position.set(ax, 4.78, -5.22);
    midGroup.add(c1, c2);

    // 穹顶中脊雕花锁石铁环（z = -0.75, y = 8.05）
    const boss = new THREE.Mesh(vaultBossRingGeo, mats.forgedIron);
    boss.rotation.x = Math.PI * 0.5;
    boss.position.set(ax, 8.02, -0.75);
    midGroup.add(boss);

    // 拱间高处锻铁抗拉系杆（串联六道拱肋，强化古堡石窟力学质感）
    if (i < ARCH_PIER_XS.length - 1) {
      const midX = (ax + ARCH_PIER_XS[i + 1]) * 0.5;
      const rod = new THREE.Mesh(tieRodGeo, mats.forgedIron);
      rod.position.set(midX, 5.92, -4.65);
      midGroup.add(rod);
    }
  }

  // 2c. 补建右侧孤悬火把 (11.4, 3.05, -4.72) 后方的粗石+锻铁支撑壁柱，彻底根除火把悬空
  const torchPierG = new THREE.Group();
  torchPierG.position.set(11.4, 0, -4.92);
  const tpBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.34, 0.56)), mats.cobbleCradle);
  tpBase.position.y = 0.17;
  const tpShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 3.25, 0.38)), mats.ashlarDark);
  tpShaft.position.y = 1.95;
  const tpCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.22, 0.50)), mats.ashlarTrim);
  tpCap.position.y = 3.62;
  const tpBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.09, 0.44)), mats.forgedIron);
  tpBand.position.y = 1.65;
  torchPierG.add(tpBase, tpShaft, tpCap, tpBand);
  midGroup.add(torchPierG);

  // 2d. 4 座下排百年橡木巨桶石砌托座与铁艺锚固抱角（消除木枕直落石板单薄感）
  const lowerBarrels = [
    { x: -10.7, z: -4.05, ry: 0.12, s: 1.0 },
    { x: -8.1, z: -4.12, ry: 0.04, s: 0.96 },
    { x: -4.8, z: -3.55, ry: 0.0, s: 1.08 },
    { x: -2.05, z: -4.08, ry: -0.08, s: 0.98 },
  ];
  const cradleSlabGeo = tracker.geo(new THREE.BoxGeometry(1.76, 0.12, 1.64));
  const cradleIronGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.18, 0.32));

  for (let i = 0; i < lowerBarrels.length; i++) {
    const lb = lowerBarrels[i];
    const cg = new THREE.Group();
    cg.position.set(lb.x, 0, lb.z);
    cg.rotation.y = lb.ry;
    cg.scale.setScalar(lb.s);

    const slab = new THREE.Mesh(cradleSlabGeo, mats.cobbleCradle);
    slab.position.y = 0.055;
    slab.receiveShadow = true;
    cg.add(slab);

    [[-0.78, -0.58], [0.78, -0.58], [-0.78, 0.58], [0.78, 0.58]].forEach(([ix, iz]) => {
      const bracket = new THREE.Mesh(cradleIronGeo, mats.forgedIron);
      bracket.position.set(ix, 0.12, iz);
      cg.add(bracket);
    });
    midGroup.add(cg);
  }

  // 上层叠桶木梁增设胡桃木 PBR 托梁倒角与锻铁箍头
  [-9.4, -3.4].forEach((gx) => {
    const capL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.32, 0.12, 0.28)), mats.agedWalnut);
    capL.position.set(gx, 1.62, -3.72);
    const capR = capL.clone();
    capR.position.z = -4.68;
    const strapL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.24, 1.24)), mats.forgedIron);
    strapL.position.set(gx - 1.48, 1.70, -4.20);
    const strapR = strapL.clone();
    strapR.position.x = gx + 1.48;
    midGroup.add(capL, capR, strapL, strapR);
  });

  // 2e. 初代公爵石碑前低矮雕花石桩与锻铁垂链护栏（x=3.8, z=-2.36，庄严框景且绝不挡碑文与 [E]）
  const bollardProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.17, 0.0),
    new THREE.Vector2(0.16, 0.10),
    new THREE.Vector2(0.11, 0.18),
    new THREE.Vector2(0.095, 0.56),
    new THREE.Vector2(0.135, 0.64),
    new THREE.Vector2(0.09, 0.72),
    new THREE.Vector2(0.002, 0.76),
  ];
  const bollardGeo = tracker.geo(new THREE.LatheGeometry(bollardProfile, 10));
  [2.52, 5.08].forEach((bx) => {
    const bol = new THREE.Mesh(bollardGeo, mats.ashlarTrim);
    bol.position.set(bx, 0, -2.38);
    bol.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.018, 6, 14)), mats.forgedIron);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(bx, 0.58, -2.38);
    midGroup.add(bol, collar);
    addContactShadow(bx, -2.38, 0.58, 0.58, 0.44);
  });
  const steleChainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.58, 0.58, -2.38),
    new THREE.Vector3(3.18, 0.44, -2.36),
    new THREE.Vector3(3.80, 0.39, -2.35),
    new THREE.Vector3(4.42, 0.44, -2.36),
    new THREE.Vector3(5.02, 0.58, -2.38),
  ]);
  const steleChain = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(steleChainCurve, 18, 0.018, 6, false)),
    mats.forgedIron
  );
  midGroup.add(steleChain);

  // =========================================================================
  // 3. R4 潮湿石板高光反光水镜（H.createWetPuddleMirror）
  //    布局于滴酒桶区、中央冷暖光交汇主道、石碑冷光区与厨房暗阶排水口
  // =========================================================================
  const puddleSpecs = [
    { x: -4.80, z: -1.65, rx: 1.32, rz: 0.76, color: 0x90b4dc, alwaysRipple: true, seed: 11 },
    { x: -0.35, z: 0.48, rx: 1.82, rz: 0.90, color: 0x7cb0e6, alwaysRipple: true, seed: 23 },
    { x: 4.35, z: -0.35, rx: 1.52, rz: 0.82, color: 0x6baee8, alwaysRipple: true, seed: 37 },
    { x: -11.80, z: 0.35, rx: 1.40, rz: 0.78, color: 0x9ab4d2, alwaysRipple: false, seed: 53 },
  ];
  const wetPuddles = [];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const pm = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: 0.76,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: ps.alwaysRipple,
      y: 0.019,
    });
    pm.position.set(ps.x, 0, ps.z);
    group.add(pm);
    wetPuddles.push(pm);
  }

  // =========================================================================
  // 4. R4 全景接地接触阴影贴片（H.createContactShadowDecal）：全量覆盖，零悬浮感
  // =========================================================================

  // 4a. 全部 6 根后壁主石墩 + 新增右侧火把石柱底部
  for (let i = 0; i < ARCH_PIER_XS.length; i++) {
    addContactShadow(ARCH_PIER_XS[i], -5.32, 1.95, 1.92, 0.52, { shape: 'rect', y: 0.009 });
  }
  addContactShadow(11.4, -4.92, 1.05, 0.95, 0.48, { shape: 'rect', y: 0.009 });

  // 4b. 4 座下排百年橡木巨桶石托座 + 各座前端滴酒木盆
  for (let i = 0; i < lowerBarrels.length; i++) {
    const lb = lowerBarrels[i];
    addContactShadow(lb.x, lb.z, 2.25 * lb.s, 2.15 * lb.s, 0.52, { shape: 'rect', y: 0.009, rotY: lb.ry });
    const tubX = lb.x + Math.sin(lb.ry) * 1.24 * lb.s;
    const tubZ = lb.z + Math.cos(lb.ry) * 1.24 * lb.s;
    addContactShadow(tubX, tubZ, 0.88 * lb.s, 0.88 * lb.s, 0.44, { shape: 'oval', y: 0.01 });
  }

  // 4c. 2 座立式苹果白兰地小木桶
  addContactShadow(-12.5, -3.15, 1.22, 1.22, 0.48);
  addContactShadow(8.6, -4.05, 1.22, 1.22, 0.48);

  // 4d. 4 座高大储酒格架底部
  [
    { x: -12.45, z: -5.05, w: 2.55 },
    { x: -6.45, z: -5.05, w: 2.55 },
    { x: 0.45, z: -5.05, w: 2.98 },
    { x: 7.45, z: -4.95, w: 2.55 },
  ].forEach((rk) => {
    addContactShadow(rk.x, rk.z, rk.w, 1.15, 0.50, { shape: 'rect', y: 0.009 });
  });

  // 4e. 既有品酒账簿台 + 5 座储藏木箱
  addContactShadow(-8.8, -2.65, 1.78, 1.28, 0.50, { shape: 'rect', y: 0.009 });
  [
    [-11.8, -2.8, 1.15, 1.15, 0.2],
    [9.4, -3.55, 1.28, 1.18, -0.18],
    [10.25, -3.75, 1.05, 1.05, 0.28],
    [-13.4, 3.85, 0.96, 0.88, 0.35],
    [11.4, 4.05, 0.94, 0.86, -0.28],
  ].forEach(([cx, cz, cw, cd, ry]) => {
    addContactShadow(cx, cz, cw, cd, 0.46, { shape: 'rect', y: 0.009, rotY: ry });
  });

  // 4f. 初代公爵封印碑文石柱（外方软影 + 内核咬地影）
  addContactShadow(3.8, -3.2, 2.75, 1.85, 0.54, { shape: 'rect', y: 0.009 });
  addContactShadow(3.8, -3.2, 1.85, 1.18, 0.36, { shape: 'oval', y: 0.011 });

  // 4g. 第三排松动暗砖墙石柱基底 + 厨房石阶基部 + 长廊暗阶小门基部
  addContactShadow(13.8, -1.25, 5.4, 1.65, 0.50, { shape: 'rect', y: 0.009, rotY: -0.58 });
  addContactShadow(-14.8, -1.45, 2.95, 2.45, 0.46, { shape: 'rect', y: 0.009 });
  addContactShadow(-15.6, 1.45, 1.45, 2.15, 0.46, { shape: 'rect', y: 0.009 });

  // 4h. 前景双联石柱加强接触阴影 + 东西侧墙根柔和阴角带
  [-17.06, -5.88, 5.88, 17.06].forEach((px) => {
    addContactShadow(px, frontArchZ, 2.05, 1.38, 0.50, { shape: 'rect', y: 0.009 });
  });
  addContactShadow(-16.2, -0.4, 1.15, 11.4, 0.32, { shape: 'rect', y: 0.007 });
  addContactShadow(16.0, -0.4, 1.15, 11.4, 0.32, { shape: 'rect', y: 0.007 });

  // =========================================================================
  // 5. 零 GC 帧更新：地下微风布幔轻摆 + 水镜冷暖涟漪呼吸
  // =========================================================================
  const draftEnv = { windStrength: 0.20 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;

    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < swayingFabrics.length; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }

    for (let i = 0; i < wetPuddles.length; i++) {
      wetPuddles[i].update(elapsed + i * 0.55, e);
    }
    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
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
 * js/world3d/layers/cellar/props.js
 * R5 / R6 / R7 / R8 英雄级细致物品景、次级微细节、柔和火把替换与原著微交互层 — 公爵府 · 拱窟地下酒窖（cellar）
 *
 * 严格零外部模块引入约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心内容：
 *  1. 可逆隐藏 cellar.js 6 支壁挂火把与账簿蜡烛的硬边圆锥几何焰（保留原火把点光与点亮逻辑），
 *     在原位叠放自定义 GLSL 柔羽动态火舌与暖金辉晕，并实时同步深窟火把/石碑火把的明暗切换；
 *  2. 4 盏冰蓝魔导地窖提灯柱阵（H.createCarvedLanternPost + 悬浮冰晶魔核），
 *     全三层合计仅新增 2 盏 PointLight（isSoftware 严格为 0），与暖火把构成冷暖光影对撞；
 *  3. 英雄级品酒验货台（LatheGeometry 宝石红/琥珀金/冰霜白三款蜡封琉璃酒瓶、水晶醒酒器、
 *     银质品酒杯、铜制取酒虹吸管、火漆印章与软木塞篮）+ 中景橡木试酒小桶台；
 *  4. 老管家私藏年份账簿与试酒手记台（H.createDetailedBookstack + 铜烛台 + 斑驳庄园葡萄园旧画
 *     H.createOrnateFramePainting）；
 *  5. 潮湿幽苔、年份铜牌、防潮垂旗、碎石与软木塞散落细节 + 冰蓝/暖金体积光尘；
 *  6. 2 处原著感 [E] 微交互（避开全部既有 5 处交互与 3 处出口，间距均 >= 3.26m）。
 */

const ICE_WINE_NOTES = [
  '凑近蓝蜡封口的琉璃酒瓶，泛黄标签上写着公爵亲笔的年份——正是我出生的那一年。冰酒在魔导提灯下透出淡青微光，瓶身凝着一层细凉霜雾。',
  '取过一旁铜制虹吸管轻嗅残留酒香，是北境晚霜冰葡萄的清冽甜意。阿尔弗雷德总说这批冰酒要留到成年礼才肯启封，真想早些尝一口呀。',
  '橡木塞篮底压着张旧酒单，把冰酒、黑醋栗红酿与苹果白兰地的封存日期记得一清二楚——父亲大概也常在夜深时独自下窖小酌半杯吧。',
];

const BUTLER_NOTES = [
  '翻开桌面摊开的皮面巡检簿，阿尔弗雷德的工整小字记着每月潮气读数：“东壁石缝每逢雪夜渗寒，须添置两盏魔晶提灯防木桶受潮。”',
  '手记夹页里有一张领地旧葡萄园的褪色草图，旁边标注着三批运往北风堡的耐寒酒桶编号——原来公爵府的地下酒窖，也连着北境的补给线。',
  '末页折角处用淡灰铅笔补记了一行：“东侧纹章石壁前勿堆木箱，保持走道通畅。”字迹刻意放轻，仿佛早料到有朝一日会派上用场。',
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'cellar_layer_props';

  const restorers = [];
  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // =========================================================================
  // 0. 审图纠偏：可逆隐藏 cellar.js 硬边圆锥火把焰与账簿烛焰，叠放柔和多层火光辉晕
  //    通过 material.visible = false 隐藏，不与 cellar.js 的 fl.visible 帧更新冲突，
  //    并实时读取同组 PointLight.intensity 驱动柔羽火舌强度，dispose() 100% 还原。
  // =========================================================================
  const torchFlameBindings = [];
  let ledgerCandlePos = null;

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const seenTorchGroups = new Set();
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry || !obj.material) return;
      if (obj.geometry.type !== 'ConeGeometry') return;
      const p = obj.geometry.parameters || {};
      const colHex = obj.material.color ? obj.material.color.getHex() : -1;

      // 识别 6 支壁挂火把的三层硬边圆锥焰（0xff4500 / 0xff9800 / 0xfff0a0）
      if (colHex === 0xff4500 || colHex === 0xff9800 || colHex === 0xfff0a0) {
        const prevMatVis = obj.material.visible;
        obj.material.visible = false;
        restorers.push(() => { obj.material.visible = prevMatVis; });

        const parentG = obj.parent;
        if (parentG && !seenTorchGroups.has(parentG)) {
          seenTorchGroups.add(parentG);
          let siblingLight = null;
          for (let i = 0; i < parentG.children.length; i++) {
            if (parentG.children[i] && parentG.children[i].isPointLight) {
              siblingLight = parentG.children[i];
              break;
            }
          }
          obj.getWorldPosition(tmpWorld);
          torchFlameBindings.push({
            pos: tmpWorld.clone(),
            light: siblingLight,
            phase: tmpWorld.x * 1.43 + tmpWorld.z * 0.77,
          });
        }
        return;
      }

      // 识别既有账簿台蜡烛硬边圆锥焰（0xffdf78，r≈0.038）
      if (colHex === 0xffdf78 && Math.abs((p.radius || 0) - 0.038) < 0.012) {
        const prevMatVis = obj.material.visible;
        obj.material.visible = false;
        restorers.push(() => { obj.material.visible = prevMatVis; });
        obj.getWorldPosition(tmpWorld);
        ledgerCandlePos = tmpWorld.clone();
      }
    });
  }

  // 自定义 GLSL 柔和羽化动态火舌材质构造器（彻底消除生硬三角几何边）
  const softFlameGeo = tracker.geo(new THREE.PlaneGeometry(0.46, 0.74));
  const softFlameEntries = [];

  for (let i = 0; i < torchFlameBindings.length; i++) {
    const tb = torchFlameBindings[i];
    const flameMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPower: { value: 1.0 },
        uPhase: { value: tb.phase },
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
        uniform float uPhase;
        varying vec2 vUv;

        void main() {
          if (uPower < 0.03) discard;
          vec2 p = vUv;
          float sway = sin(uTime * 6.8 + uPhase + p.y * 5.2) * 0.11 * p.y
                     + cos(uTime * 11.4 + uPhase * 1.7 - p.y * 7.5) * 0.05 * p.y;
          float dx = (p.x - 0.5 + sway) * 2.0;
          float dy = p.y;
          // 柔和上尖下圆的水滴火舌轮廓
          float widthAtY = mix(0.68, 0.04, pow(clamp(dy, 0.0, 1.0), 0.78)) * (0.9 + 0.1 * sin(uTime * 9.0 + uPhase));
          float radial = abs(dx) / max(0.05, widthAtY);
          float vEnv = smoothstep(0.0, 0.18, dy) * smoothstep(1.0, 0.24, dy);
          float body = smoothstep(1.08, 0.08, radial) * vEnv;
          float core = smoothstep(0.58, 0.0, radial) * smoothstep(0.04, 0.24, dy) * smoothstep(0.72, 0.18, dy);

          vec3 outerCol = vec3(0.98, 0.34, 0.06);
          vec3 midCol = vec3(1.0, 0.68, 0.18);
          vec3 innerCol = vec3(1.0, 0.96, 0.76);
          vec3 col = mix(outerCol, midCol, smoothstep(0.15, 0.75, body));
          col = mix(col, innerCol, core);
          float alpha = clamp((body * 0.78 + core * 0.48) * min(1.35, uPower), 0.0, 0.96);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));

    const fg = new THREE.Group();
    fg.position.set(tb.pos.x, tb.pos.y + 0.06, tb.pos.z);

    const planeA = new THREE.Mesh(softFlameGeo, flameMat);
    const planeB = new THREE.Mesh(softFlameGeo, flameMat);
    planeB.rotation.y = Math.PI * 0.42;
    planeB.scale.set(0.88, 0.92, 1);

    const warmHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffa64d,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const warmHalo = new THREE.Sprite(warmHaloMat);
    warmHalo.position.y = -0.02;
    warmHalo.scale.set(1.55, 1.75, 1);

    fg.add(planeA, planeB, warmHalo);
    group.add(fg);
    softFlameEntries.push({
      group: fg,
      mat: flameMat,
      haloMat: warmHaloMat,
      halo: warmHalo,
      light: tb.light,
      phase: tb.phase,
    });
  }

  // 账簿台细蜡烛柔和车制水滴火苗与小辉晕
  const teardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.018, 0.018),
    new THREE.Vector2(0.015, 0.048),
    new THREE.Vector2(0.006, 0.078),
    new THREE.Vector2(0.002, 0.095),
  ], 10));
  const softCandleFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff1ba }));

  function createSoftCandleFlame(posVec, phaseOffset = 0) {
    const cg = new THREE.Group();
    cg.position.copy(posVec);
    const wickFlame = new THREE.Mesh(teardropGeo, softCandleFlameMat);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffcb74,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.048;
    halo.scale.set(0.55, 0.62, 1);
    cg.add(wickFlame, halo);
    updaters.push((dt, elapsed) => {
      const f = 0.90 + 0.14 * Math.sin(elapsed * 9.5 + phaseOffset) + 0.06 * Math.cos(elapsed * 15.2 + phaseOffset);
      wickFlame.scale.set(0.95, f, 0.95);
      haloMat.opacity = 0.40 * f;
    });
    return cg;
  }

  if (ledgerCandlePos) {
    ledgerCandlePos.y -= 0.05;
    group.add(createSoftCandleFlame(ledgerCandlePos, 1.1));
  }

  // =========================================================================
  // 共享精工材质库与 Canvas2D 贴图（全部做 typeof document 无 DOM 防护）
  // =========================================================================
  function makePlaqueTex(title, subtitle, { bgHex = '#241b14', borderHex = '#c9a35a', textHex = '#f5e7c8' } = {}) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 84;
    const g = c.getContext('2d');
    if (!g) return null;

    g.fillStyle = bgHex;
    g.fillRect(0, 0, 256, 84);
    g.strokeStyle = borderHex;
    g.lineWidth = 4;
    g.strokeRect(5, 5, 246, 74);
    g.lineWidth = 1.4;
    g.strokeRect(11, 11, 234, 62);
    g.fillStyle = textHex;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 20px "Microsoft YaHei", Georgia, serif';
    g.fillText(title, 128, subtitle ? 32 : 42);
    if (subtitle) {
      g.fillStyle = borderHex;
      g.font = '13px Georgia, serif';
      g.fillText(subtitle, 128, 57);
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeWineLabelTex(yearText, nameText, accentHex = '#1e4fa8') {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    if (!g) return null;

    g.fillStyle = '#efe2c3';
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = accentHex;
    g.lineWidth = 5;
    g.strokeRect(6, 6, 244, 116);
    g.fillStyle = '#2d1e12';
    g.textAlign = 'center';
    g.font = 'bold 34px Georgia, serif';
    g.fillText(yearText, 128, 52);
    g.fillStyle = accentHex;
    g.font = 'bold 20px "Microsoft YaHei", Georgia, serif';
    g.fillText(nameText, 128, 94);

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;

  const mats = {
    darkOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x563622,
      map: darkWoodMap || null,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughnessMap: walnutRough,
      roughness: 0.70,
      metalness: 0.06,
    })),
    oakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3f2617,
      bumpMap: walnutBump,
      bumpScale: 0.018,
      roughness: 0.62,
      metalness: 0.08,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x202632,
      bumpMap: ironBump,
      bumpScale: 0.016,
      roughness: 0.40,
      metalness: 0.86,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd1a44e,
      roughness: 0.28,
      metalness: 0.88,
    })),
    copper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc97b46,
      roughness: 0.26,
      metalness: 0.90,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe6f4,
      roughness: 0.16,
      metalness: 0.94,
    })),
    cork: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb68b5d,
      roughness: 0.90,
      metalness: 0.02,
    })),
    parchment: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeadcc0,
      roughness: 0.88,
      metalness: 0.02,
    })),
    waxIceBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.34,
      metalness: 0.12,
    })),
    waxCrimson: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f1d2e,
      roughness: 0.34,
      metalness: 0.10,
    })),
    waxGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8a948,
      roughness: 0.30,
      metalness: 0.38,
    })),
    glassIceWine: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.42,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.90,
    })),
    glassRuby: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9f1239,
      emissive: new THREE.Color(0x5b0a20),
      emissiveIntensity: 0.30,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
    })),
    glassAmber: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      emissive: new THREE.Color(0x6e3208),
      emissiveIntensity: 0.32,
      roughness: 0.09,
      metalness: 0.08,
      clearcoat: 1.0,
    })),
    crystalClear: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f2ff,
      roughness: 0.05,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.72,
    })),
    iceCrystalCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0f7ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 2.5,
      roughness: 0.10,
      metalness: 0.12,
    })),
    candleWax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4ead2,
      roughness: 0.60,
    })),
  };

  // =========================================================================
  // 1. R5-① 冰蓝魔导地窖提灯柱阵（H.createCarvedLanternPost × 4 + 悬浮魔晶核）
  //    全三层 PointLight 严格总预算：!isSoftware 时为 2，isSoftware 时为 0！
  // =========================================================================
  const lanternSpecs = [
    { x: -10.10, z: 2.84, h: 2.34, style: 'standing', ry: 0, withLight: false },
    { x: -2.75, z: 2.86, h: 2.40, style: 'standing', ry: 0, withLight: !isSoftware },   // PointLight #1/2
    { x: 5.95, z: -2.55, h: 2.52, style: 'standing', ry: 0, withLight: !isSoftware },   // PointLight #2/2
    { x: 9.45, z: 2.84, h: 2.36, style: 'standing', ry: 0, withLight: false },
  ];

  const magicCrystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.115, 0));
  const magicLanternPosts = [];

  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.h,
      style: ls.style,
      color: 0x5cc8ff,
      ironColor: 0x1d2432,
      goldTrim: false,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.94,
    });
    post.position.set(ls.x, 0, ls.z);
    if (ls.ry) post.rotation.y = ls.ry;

    // 笼心增设悬浮冰蓝菱形魔晶核与柔青魔导光环，强化冷暖光效辨识度
    const crystal = new THREE.Mesh(magicCrystalGeo, mats.iceCrystalCore);
    crystal.scale.set(0.86, 1.52, 0.86);
    crystal.position.set(0, ls.h + 0.34, 0);
    post.add(crystal);

    const auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const aura = new THREE.Sprite(auraMat);
    aura.position.set(0, ls.h + 0.34, 0);
    aura.scale.set(2.35, 2.35, 1);
    post.add(aura);

    // 提灯底座银蓝魔导铭环
    const baseRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.26, 0.018, 6, 16)),
      mats.silver
    );
    baseRing.rotation.x = Math.PI * 0.5;
    baseRing.position.y = 0.08;
    post.add(baseRing);

    group.add(post);
    magicLanternPosts.push({
      post,
      crystal,
      auraMat,
      baseY: ls.h + 0.34,
      phase: i * 1.35 + 0.4,
    });
  }

  // =========================================================================
  // 2. R5-② 英雄级品酒验货台与定制 LatheGeometry 密藏琉璃酒瓶组
  //    ① 前景英雄品酒验货台 (-1.15, 0, 2.94)（严于 walkBounds.maxZ = 2.6 外侧，[E] #1）
  //    ② 中景试酒橡木小桶台 (1.15, 0, -2.68)（严于 walkBounds.minZ = -2.2 外侧，props/near/hero 焦点）
  // =========================================================================

  // 共享 LatheGeometry 精致器物几何体
  const wineBottleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.060, 0.025),
    new THREE.Vector2(0.062, 0.185),
    new THREE.Vector2(0.052, 0.232),
    new THREE.Vector2(0.024, 0.275),
    new THREE.Vector2(0.022, 0.345),
    new THREE.Vector2(0.028, 0.358),
    new THREE.Vector2(0.024, 0.372),
    new THREE.Vector2(0.002, 0.372),
  ], 18));

  const waxCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.026, 0.320),
    new THREE.Vector2(0.028, 0.346),
    new THREE.Vector2(0.031, 0.362),
    new THREE.Vector2(0.027, 0.378),
    new THREE.Vector2(0.002, 0.380),
  ], 14));

  const labelCylGeo = tracker.geo(new THREE.CylinderGeometry(0.0635, 0.0635, 0.105, 16, 1, true, -Math.PI * 0.42, Math.PI * 0.84));

  const decanterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.118, 0.055),
    new THREE.Vector2(0.104, 0.125),
    new THREE.Vector2(0.045, 0.185),
    new THREE.Vector2(0.028, 0.255),
    new THREE.Vector2(0.038, 0.278),
    new THREE.Vector2(0.028, 0.282),
  ], 20));

  const gobletGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.036, 0.012),
    new THREE.Vector2(0.010, 0.025),
    new THREE.Vector2(0.008, 0.092),
    new THREE.Vector2(0.038, 0.122),
    new THREE.Vector2(0.046, 0.168),
    new THREE.Vector2(0.042, 0.195),
    new THREE.Vector2(0.037, 0.195),
    new THREE.Vector2(0.038, 0.130),
    new THREE.Vector2(0.002, 0.108),
  ], 16));

  const labelMats = {
    ice: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeWineLabelTex('1198', '极北霜露冰酒', '#1658eb'),
      color: 0xffffff,
      roughness: 0.78,
    })),
    ruby: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeWineLabelTex('1184', '公爵红酿', '#8f1d2e'),
      color: 0xffffff,
      roughness: 0.80,
    })),
    amber: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeWineLabelTex('1191', '琥珀白兰地', '#9a4d12'),
      color: 0xffffff,
      roughness: 0.80,
    })),
  };

  function createVintageBottle({ kind = 'ice', scale = 1.0 } = {}) {
    const bg = new THREE.Group();
    const glassMat = kind === 'ice' ? mats.glassIceWine : kind === 'ruby' ? mats.glassRuby : mats.glassAmber;
    const waxMat = kind === 'ice' ? mats.waxIceBlue : kind === 'ruby' ? mats.waxGold : mats.waxCrimson;
    const lblMat = labelMats[kind] || labelMats.ice;

    const body = new THREE.Mesh(wineBottleGeo, glassMat);
    body.castShadow = true;
    const wax = new THREE.Mesh(waxCapGeo, waxMat);
    const label = new THREE.Mesh(labelCylGeo, lblMat);
    label.position.y = 0.125;
    bg.add(body, wax, label);
    bg.add(H.createContactShadowDecal(tracker, { w: 0.17, d: 0.17, opacity: 0.38, y: 0.004 }));

    if (scale !== 1.0) bg.scale.setScalar(scale);
    return bg;
  }

  function createSilverGoblet({ wineColor = 0x7c1129, scale = 1.0 } = {}) {
    const gg = new THREE.Group();
    gg.add(new THREE.Mesh(gobletGeo, mats.silver));
    const liq = new THREE.Mesh(
      tracker.geo(new THREE.CircleGeometry(0.038, 14)),
      tracker.mat(new THREE.MeshPhysicalMaterial({
        color: wineColor,
        roughness: 0.08,
        clearcoat: 1.0,
      }))
    );
    liq.rotation.x = -Math.PI * 0.5;
    liq.position.y = 0.162;
    gg.add(liq, H.createContactShadowDecal(tracker, { w: 0.12, d: 0.12, opacity: 0.34, y: 0.004 }));
    if (scale !== 1.0) gg.scale.setScalar(scale);
    return gg;
  }

  function createCellarOakTable({ width = 1.68, depth = 0.66, height = 0.86 } = {}) {
    const tg = new THREE.Group();
    const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, 0.075, depth)), mats.darkOak);
    top.position.y = height - 0.0375;
    top.castShadow = true;
    top.receiveShadow = true;
    const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.14, 0.11, depth - 0.12)), mats.oakTrim);
    apron.position.y = height - 0.125;
    const shelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.22, 0.045, depth - 0.18)), mats.oakTrim);
    shelf.position.y = 0.24;
    tg.add(top, apron, shelf);

    const legH = height - 0.075;
    const legGeo = tracker.geo(new THREE.BoxGeometry(0.085, legH, 0.085));
    const cornerIronGeo = tracker.geo(new THREE.BoxGeometry(0.105, 0.085, 0.105));
    const lx = width * 0.5 - 0.11;
    const lz = depth * 0.5 - 0.10;
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(legGeo, mats.darkOak);
      leg.position.set(x, legH * 0.5, z);
      leg.castShadow = true;
      const cap = new THREE.Mesh(cornerIronGeo, mats.wroughtIron);
      cap.position.set(x, height - 0.038, z);
      const shoe = new THREE.Mesh(cornerIronGeo, mats.wroughtIron);
      shoe.position.set(x, 0.042, z);
      tg.add(leg, cap, shoe);
    });

    tg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.36,
      d: depth + 0.36,
      opacity: 0.48,
      shape: 'rect',
      y: 0.009,
    }));
    return { group: tg, surfaceY: height };
  }

  // 2A. 英雄级品酒验货台（位于 -1.15, 0, 2.94，hero/props/near 黄金视角 + [E] #1）
  const tastingTable = createCellarOakTable({ width: 1.68, depth: 0.66, height: 0.86 });
  tastingTable.group.position.set(-1.15, 0, 2.94);
  const tY = tastingTable.surfaceY;

  // 三款百年陈酿蜡封琉璃酒瓶组（宝石红 / 琥珀金 / 希尔维亚生辰冰霜白冰酒）
  const iceBottleHero = createVintageBottle({ kind: 'ice', scale: 1.15 });
  iceBottleHero.position.set(-0.32, tY, -0.02);
  iceBottleHero.rotation.y = 0.25;
  const rubyBottle = createVintageBottle({ kind: 'ruby', scale: 1.06 });
  rubyBottle.position.set(-0.56, tY, -0.09);
  rubyBottle.rotation.y = -0.18;
  const amberBottle = createVintageBottle({ kind: 'amber', scale: 1.04 });
  amberBottle.position.set(-0.46, tY, 0.12);
  amberBottle.rotation.y = 0.52;
  tastingTable.group.add(iceBottleHero, rubyBottle, amberBottle);

  // 水晶醒酒器（带宝石红酒液内芯与水晶多面塞）
  const decanterG = new THREE.Group();
  decanterG.position.set(0.06, tY, -0.08);
  decanterG.add(new THREE.Mesh(decanterGeo, mats.crystalClear));
  const decLiquid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.088, 14, 10)), mats.glassRuby);
  decLiquid.scale.set(1.0, 0.62, 1.0);
  decLiquid.position.y = 0.068;
  const decStopper = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), mats.crystalClear);
  decStopper.position.y = 0.295;
  decanterG.add(decLiquid, decStopper, H.createContactShadowDecal(tracker, { w: 0.24, d: 0.24, opacity: 0.36, y: 0.004 }));
  tastingTable.group.add(decanterG);

  // 两只银质品酒高脚杯（冰酒清浅冰青 + 红酿宝石红）
  const gobletIce = createSilverGoblet({ wineColor: 0xbae6fd, scale: 1.02 });
  gobletIce.position.set(-0.08, tY, 0.15);
  const gobletRuby = createSilverGoblet({ wineColor: 0x7c1129, scale: 1.02 });
  gobletRuby.position.set(0.18, tY, 0.14);
  tastingTable.group.add(gobletIce, gobletRuby);

  // 铜制取酒虹吸管 + 黄铜试酒碟
  const siphonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, tY + 0.014, 0.22),
    new THREE.Vector3(0.06, tY + 0.022, 0.24),
    new THREE.Vector3(0.32, tY + 0.035, 0.16),
    new THREE.Vector3(0.42, tY + 0.085, 0.11),
  ]);
  const siphon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(siphonCurve, 18, 0.010, 8, false)), mats.copper);
  const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.062, 0.016, 16)), mats.antiqueBrass);
  saucer.position.set(0.36, tY + 0.008, -0.10);
  tastingTable.group.add(siphon, saucer);

  // 密封火漆印章 + 红色火漆棒 + 滴落火漆印记
  const stampHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.012, 0.075, 10)), mats.oakTrim);
  stampHandle.position.set(0.35, tY + 0.052, -0.09);
  const stampHead = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.024, 0.022, 12)), mats.antiqueBrass);
  stampHead.position.set(0.35, tY + 0.014, -0.09);
  const waxStick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.018, 0.018)), mats.waxCrimson);
  waxStick.position.set(0.46, tY + 0.009, 0.01);
  waxStick.rotation.y = 0.35;
  const waxDrop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.032, 0.006, 12)), mats.waxIceBlue);
  waxDrop.position.set(0.42, tY + 0.003, -0.16);
  tastingTable.group.add(stampHandle, stampHead, waxStick, waxDrop);

  // 橡木软木塞篮（内盛多枚软木塞）+ 下层搁板平放备酿瓶
  const basketG = new THREE.Group();
  basketG.position.set(0.62, tY, -0.02);
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.115, 0.115, 14, 1, true)), mats.oakTrim);
  basketRim.position.y = 0.058;
  const basketBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.115, 0.018, 14)), mats.darkOak);
  basketBot.position.y = 0.009;
  const basketHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.142, 0.008, 6, 16)), mats.wroughtIron);
  basketHoop.rotation.x = Math.PI * 0.5;
  basketHoop.position.y = 0.112;
  basketG.add(basketRim, basketBot, basketHoop);
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.015, 0.044, 8));
  for (let c = 0; c < 9; c++) {
    const ang = (c / 9) * Math.PI * 2;
    const rad = c === 0 ? 0 : 0.048 + (c % 2) * 0.032;
    const ck = new THREE.Mesh(corkGeo, mats.cork);
    ck.position.set(Math.cos(ang) * rad, 0.052 + (c % 3) * 0.016, Math.sin(ang) * rad);
    ck.rotation.set(0.4 + c * 0.5, ang, 0.8 + c * 0.3);
    basketG.add(ck);
  }
  basketG.add(H.createContactShadowDecal(tracker, { w: 0.30, d: 0.30, opacity: 0.36, y: 0.004 }));
  tastingTable.group.add(basketG);

  // 桌面下层搁板卧放 4 瓶备酿琉璃酒瓶
  [-0.42, -0.14, 0.14, 0.42].forEach((bx, bi) => {
    const sb = createVintageBottle({ kind: bi % 2 === 0 ? 'ruby' : 'amber', scale: 0.92 });
    sb.rotation.x = Math.PI * 0.5;
    sb.position.set(bx, 0.318, -0.14);
    tastingTable.group.add(sb);
  });

  // 查验冰酒互动时的冰蓝霜光辉晕
  const iceWineAuraMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceWineAura = new THREE.Sprite(iceWineAuraMat);
  iceWineAura.position.set(-0.32, tY + 0.24, -0.02);
  iceWineAura.scale.set(0.95, 1.15, 1);
  tastingTable.group.add(iceWineAura);
  group.add(tastingTable.group);

  // 2B. 中景立式橡木试酒小桶台（位于 1.15, 0, -2.68，props/near/hero 焦点摆件，不占 walkBounds）
  const caskStand = new THREE.Group();
  caskStand.position.set(1.15, 0, -2.68);
  const caskProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.38, 0.44),
    new THREE.Vector2(0.33, 0.88),
    new THREE.Vector2(0.002, 0.88),
  ];
  const caskBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(caskProfile, 18)), mats.darkOak);
  caskBody.castShadow = true;
  caskBody.receiveShadow = true;
  const caskTopTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.40, 0.045, 20)), mats.oakTrim);
  caskTopTray.position.y = 0.90;
  caskStand.add(caskBody, caskTopTray);
  [0.14, 0.44, 0.74].forEach((hy, hi) => {
    const r = hi === 1 ? 0.385 : 0.348;
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, 0.016, 6, 20)), mats.wroughtIron);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = hy;
    caskStand.add(hoop);
  });
  const standBottle = createVintageBottle({ kind: 'ice', scale: 1.04 });
  standBottle.position.set(-0.14, 0.922, -0.06);
  const standGoblet = createSilverGoblet({ wineColor: 0xbae6fd, scale: 0.96 });
  standGoblet.position.set(0.12, 0.922, 0.08);
  const standBooks = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.48,
    seed: 19,
    withShadow: true,
  });
  standBooks.position.set(0.05, 0.922, -0.14);
  caskStand.add(standBottle, standGoblet, standBooks);
  caskStand.add(H.createContactShadowDecal(tracker, { w: 1.08, d: 1.08, opacity: 0.48, y: 0.009 }));
  group.add(caskStand);
  updaters.push((dt, elapsed) => { standBooks.update(elapsed); });

  // =========================================================================
  // 3. R5-③ 老管家私藏年份账簿与试酒手记台（7.05, 0, -2.58，[E] #2）
  //    含 H.createDetailedBookstack + 铜烛台 + 斑驳庄园葡萄园旧画 H.createOrnateFramePainting
  // =========================================================================
  const butlerDesk = createCellarOakTable({ width: 1.48, depth: 0.68, height: 0.88 });
  butlerDesk.group.position.set(7.05, 0, -2.58);
  const dY = butlerDesk.surfaceY;

  const butlerBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.66,
    seed: 27,
    withShadow: true,
  });
  butlerBooks.position.set(-0.22, dY, 0.02);
  butlerDesk.group.add(butlerBooks);
  updaters.push((dt, elapsed) => { butlerBooks.update(elapsed); });

  // 车制黄铜矮烛台 + 柔软水滴烛焰（0 PointLight）
  const brassHolderGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.056, 0.018),
    new THREE.Vector2(0.018, 0.048),
    new THREE.Vector2(0.024, 0.115),
    new THREE.Vector2(0.045, 0.132),
    new THREE.Vector2(0.032, 0.142),
  ], 14));
  const holder = new THREE.Mesh(brassHolderGeo, mats.antiqueBrass);
  holder.position.set(0.44, dY, -0.06);
  const dCandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.16, 10)), mats.candleWax);
  dCandle.position.set(0.44, dY + 0.21, -0.06);
  const dFlame = createSoftCandleFlame(new THREE.Vector3(0.44, dY + 0.29, -0.06), 3.4);
  butlerDesk.group.add(holder, dCandle, dFlame);

  // 墨水瓶、鹅毛笔与蓝带束卷地窖平面图
  const inkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 0.055, 8)), mats.wroughtIron);
  inkwell.position.set(0.32, dY + 0.028, 0.15);
  const quill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.014, 0.24, 6)), mats.parchment);
  quill.position.set(0.36, dY + 0.13, 0.14);
  quill.rotation.z = -0.38;
  const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 10)), mats.parchment);
  scroll.rotation.z = Math.PI * 0.5;
  scroll.rotation.y = -0.28;
  scroll.position.set(0.48, dY + 0.028, 0.16);
  const scrollBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.006, 6, 14)), mats.waxIceBlue);
  scrollBand.rotation.y = Math.PI * 0.5 - 0.28;
  scrollBand.position.set(0.48, dY + 0.028, 0.16);
  butlerDesk.group.add(inkwell, quill, scroll, scrollBand);

  // 互动暖烛翻页辉晕精灵
  const butlerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd78a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const butlerGlow = new THREE.Sprite(butlerGlowMat);
  butlerGlow.position.set(0.08, dY + 0.32, 0.04);
  butlerGlow.scale.set(1.25, 1.05, 1);
  butlerDesk.group.add(butlerGlow);
  group.add(butlerDesk.group);

  // 斑驳庄园葡萄园旧画 + 暗橡木画架（位于 8.15, 0, -2.92，斜向呼应管家手记台，0 PointLight）
  const paintingEasel = new THREE.Group();
  paintingEasel.position.set(8.15, 0, -2.92);
  paintingEasel.rotation.y = -0.44;
  paintingEasel.add(H.createContactShadowDecal(tracker, { w: 1.38, d: 1.18, opacity: 0.46, y: 0.009 }));

  const easelFront = new THREE.Group();
  easelFront.rotation.x = -0.10;
  [-0.36, 0.36].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 2.18, 0.06)), mats.darkOak);
    leg.position.set(lx * 0.72, 1.09, 0);
    leg.rotation.z = lx > 0 ? 0.13 : -0.13;
    easelFront.add(leg);
  });
  const eLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.068, 0.16)), mats.oakTrim);
  eLedge.position.set(0, 0.92, 0.07);
  const eBackLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 2.08, 0.055)), mats.darkOak);
  eBackLeg.position.set(0, 1.02, -0.32);
  eBackLeg.rotation.x = 0.28;
  paintingEasel.add(eBackLeg);

  const vineyardPainting = H.createOrnateFramePainting(tracker, {
    width: 1.16,
    height: 0.96,
    frameWidth: 0.095,
    subject: 'estate',
    seed: 14,
    frameColor: 0xb5914b,
    withLightBar: true,
    withPointLight: false,
  });
  vineyardPainting.position.set(0, 1.48, 0.055);
  easelFront.add(eLedge, vineyardPainting);
  paintingEasel.add(easelFront);
  group.add(paintingEasel);

  // =========================================================================
  // 4. R6 次级微细节：潮湿石缝幽苔、年份铜牌、防潮垂旗与散落碎石/软木塞
  // =========================================================================

  // 4a. 石缝潮湿暗绿幽苔簇（克制暗苔色调 0x365240，绝无荧光粉或刺眼亮绿）
  const mossClumpSpots = [
    { x: -13.55, z: -4.65, w: 0.72, h: 0.34, seed: 31 },
    { x: -8.15, z: -4.68, w: 0.68, h: 0.30, seed: 47 },
    { x: -2.85, z: -4.62, w: 0.64, h: 0.28, seed: 59 },
    { x: 2.55, z: -4.65, w: 0.70, h: 0.32, seed: 73 },
    { x: 12.15, z: -4.65, w: 0.66, h: 0.30, seed: 89 },
  ];
  const mossClusters = [];
  for (let i = 0; i < mossClumpSpots.length; i++) {
    const ms = mossClumpSpots[i];
    const tuft = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: ms.w,
      height: ms.h,
      depth: 0.44,
      layers: 5,
      color: 0x365240,
      swayAmp: 0.012,
      withShadow: true,
      seed: ms.seed,
    });
    tuft.position.set(ms.x, 0, ms.z);
    group.add(tuft);
    mossClusters.push(tuft);
  }

  // 4b. 无火把石墩悬挂的陈旧深蓝防潮纹章狭旗（x = -3.4, 2.0, 12.6，零遮挡壁挂火把）
  const pierBanners = [];
  [
    { x: -3.4, y: 3.16, z: -4.72, phase: 0.5 },
    { x: 2.0, y: 3.16, z: -4.72, phase: 1.9 },
    { x: 12.6, y: 3.16, z: -4.72, phase: 3.4 },
  ].forEach((bs) => {
    const bn = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.58,
      height: 1.62,
      primaryColor: '#172e54',
      accentColor: '#b79b64',
      emblem: 'crystal',
      pleats: 3,
      foldDepth: 0.055,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    bn.position.set(bs.x, bs.y, bs.z);
    group.add(bn);
    pierBanners.push({ handle: bn, phase: bs.phase });
  });

  // 4c. 巨型橡木桶上方年份铜牌（3 处：1184 霜果陈酿 / 1191 琥珀白兰地 / 1198 生辰冰酒）
  const plaqueGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.25, 0.032));
  const plaqueFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.72, 0.22));
  [
    { x: -10.7, y: 2.06, z: -3.22, title: '1184 · 霜果陈酿', sub: 'Vesteria Reserve' },
    { x: -4.8, y: 2.26, z: -2.62, title: '1191 · 琥珀白兰地', sub: 'Cellar Vault IV' },
    { x: -2.05, y: 2.02, z: -3.22, title: '1198 · 生辰冰酒', sub: 'Frost Vintage' },
  ].forEach((pq) => {
    const pg = new THREE.Group();
    pg.position.set(pq.x, pq.y, pq.z);
    pg.add(new THREE.Mesh(plaqueGeo, mats.antiqueBrass));
    const tex = makePlaqueTex(pq.title, pq.sub);
    const face = new THREE.Mesh(
      plaqueFaceGeo,
      tracker.mat(new THREE.MeshStandardMaterial({
        map: tex,
        color: tex ? 0xffffff : 0x3b2b1a,
        roughness: 0.36,
        metalness: 0.42,
      }))
    );
    face.position.z = 0.018;
    pg.add(face);
    group.add(pg);
  });

  // 4d. 地坪潮湿碎石块（H.createGroundScatterCluster）与散落软木塞单批次实例化群
  const pebbleZones = [
    { x: -13.2, z: -0.6, w: 2.2, d: 2.4, count: 14, seed: 101 },
    { x: -5.4, z: -2.2, w: 2.6, d: 1.2, count: 12, seed: 113 },
    { x: 4.1, z: -2.2, w: 2.4, d: 1.2, count: 12, seed: 127 },
    { x: 11.8, z: -1.1, w: 2.2, d: 2.2, count: 16, seed: 139 },
  ];
  for (let i = 0; i < pebbleZones.length; i++) {
    const pz = pebbleZones[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'pebbles',
      count: pz.count,
      width: pz.w,
      depth: pz.d,
      scale: 0.62,
      color: 0x627084,
      y: 0.012,
      seed: pz.seed,
    });
    pc.position.set(pz.x, 0, pz.z);
    group.add(pc);
  }

  // 品酒台与核心橡木桶旁散落软木塞与细木屑（单次 DrawCall InstancedMesh）
  {
    const scatterCorks = new THREE.InstancedMesh(corkGeo, mats.cork, 18);
    const dummy = new THREE.Object3D();
    const spots = [
      [-1.85, 2.55], [-1.52, 2.48], [-0.72, 2.52], [-0.44, 2.62], [-1.05, 3.34],
      [-5.35, -2.05], [-4.42, -2.18], [-4.95, -2.42], [-4.25, -2.55],
      [0.82, -2.24], [1.46, -2.35], [1.28, -2.18],
      [6.55, -2.15], [7.42, -2.18], [-8.25, -2.12], [-9.22, -2.24],
      [-2.18, 2.56], [-0.28, 2.44],
    ];
    for (let i = 0; i < spots.length; i++) {
      dummy.position.set(spots[i][0], 0.016, spots[i][1]);
      dummy.rotation.set(Math.PI * 0.5, i * 1.17, (i % 3) * 0.4);
      const sc = 0.85 + (i % 4) * 0.14;
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      scatterCorks.setMatrixAt(i, dummy.matrix);
    }
    scatterCorks.instanceMatrix.needsUpdate = true;
    group.add(scatterCorks);
  }

  // =========================================================================
  // 5. R7 魔灯冰晶浮尘与暖光呼吸光粒（H.createSunbeamDustMotes）
  // =========================================================================
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const dustSpecs = [
    { x: -2.75, y: 1.95, z: 2.35, w: 3.0, h: 3.4, d: 2.4, count: 38, colors: [0x7dd3fc, 0xbae6fd, 0xe0f2fe], seed: 809 },
    { x: 5.95, y: 2.05, z: -2.05, w: 3.2, h: 3.6, d: 2.6, count: 42, colors: [0x38bdf8, 0x7dd3fc, 0xe0f2fe], seed: 827 },
    { x: 0.10, y: 1.55, z: 0.85, w: 4.4, h: 2.8, d: 3.2, count: 36, colors: [0xffe4a8, 0xbae6fd, 0xf8fafc], seed: 853 },
  ];
  const dustMotes = [];
  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ds.count * moteDensity),
      width: ds.w,
      height: ds.h,
      depth: ds.d,
      colors: ds.colors,
      size: 19,
      opacity: 0.64,
      speed: 0.24,
      seed: ds.seed,
    });
    dm.group.position.set(ds.x, ds.y, ds.z);
    group.add(dm.group);
    dustMotes.push(dm);
  }

  // =========================================================================
  // 6. R8 新增 2 处原著感 [E] 微交互（严避既有 5 处交互与 3 处出口）
  // =========================================================================
  const state = {
    iceWineIdx: 0,
    iceWinePulse: 0,
    butlerIdx: 0,
    butlerPulse: 0,
  };

  const interactDefs = [
    {
      id: 'vintage_ice_wine_tasting',
      label: '查验蜡封密藏冰霜葡萄酒瓶',
      prompt: '按 [E] 查验蜡封密藏冰霜葡萄酒瓶',
      x: -1.15,
      z: 1.88,
      radius: 1.55,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = ICE_WINE_NOTES[state.iceWineIdx % ICE_WINE_NOTES.length];
        state.iceWineIdx += 1;
        state.iceWinePulse = 1.0;
        if (api && typeof api.playSfx === 'function') api.playSfx('crystal');
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: -1.15, y: 1.25, z: 2.94 });
        }
        if (api && typeof api.notify === 'function') api.notify(msg, 4800);
      },
    },
    {
      id: 'butler_cellar_notes',
      label: '核对老管家的地下密窖巡检手记',
      prompt: '按 [E] 核对老管家的地下密窖巡检手记',
      x: 7.05,
      z: -1.25,
      radius: 1.55,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = BUTLER_NOTES[state.butlerIdx % BUTLER_NOTES.length];
        state.butlerIdx += 1;
        state.butlerPulse = 1.0;
        if (api && typeof api.playSfx === 'function') api.playSfx('paper');
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffd68a, intensity: 4.0, x: 7.05, y: 1.35, z: -2.55 });
        }
        if (api && typeof api.notify === 'function') api.notify(msg, 4800);
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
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
  // 7. 零 GC 实时帧更新
  // =========================================================================
  const cellarEnv = {
    sunFactor: 0.0,
    duskFactor: 0.25,
    nightFactor: 0.85,
    fogDensity: 0.45,
    windStrength: 0.18,
  };
  const draftEnv = { windStrength: 0.16 };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || cellarEnv;

    // 地下古窖提灯与画灯保底亮度（即便白昼依然维持幽深冷蓝魔光对比）
    cellarEnv.sunFactor = e.sunFactor || 0;
    cellarEnv.duskFactor = Math.max(e.duskFactor || 0, 0.35);
    cellarEnv.nightFactor = Math.max(e.nightFactor || 0, 0.65);
    cellarEnv.fogDensity = e.fogDensity || 0;
    cellarEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.18;

    // 7a. 柔羽火把焰实时同步 cellar.js 火把点光强弱（含点亮深窟火把与烘干石碑联动）
    for (let i = 0; i < softFlameEntries.length; i++) {
      const sf = softFlameEntries[i];
      const power = sf.light ? THREE.MathUtils.clamp(sf.light.intensity / 3.25, 0, 1.45) : 0.9;
      sf.group.visible = power > 0.04;
      if (sf.group.visible) {
        sf.mat.uniforms.uTime.value = elapsed;
        sf.mat.uniforms.uPower.value = power;
        const pulse = 0.90 + 0.10 * Math.sin(elapsed * 8.6 + sf.phase);
        sf.haloMat.opacity = Math.min(0.65, 0.38 * power * pulse);
        const hs = 1.25 + 0.35 * power * pulse;
        sf.halo.scale.set(hs, hs * 1.12, 1);
      }
    }

    // 7b. 冰蓝魔导提灯柱与悬浮魔晶核脉动
    for (let i = 0; i < magicLanternPosts.length; i++) {
      const ml = magicLanternPosts[i];
      ml.post.update(elapsed + ml.phase, cellarEnv);
      ml.crystal.position.y = ml.baseY + Math.sin(elapsed * 2.1 + ml.phase) * 0.028;
      ml.crystal.rotation.y = elapsed * 0.65 + ml.phase;
      const breath = 0.86 + 0.14 * Math.sin(elapsed * 3.0 + ml.phase);
      ml.auraMat.opacity = Math.min(0.84, 0.50 * breath);
    }

    // 7c. 葡萄园旧画暖光灯条与石缝幽苔、防潮垂旗微摆
    vineyardPainting.update(elapsed, cellarEnv);
    draftEnv.windStrength = 0.12 + cellarEnv.windStrength * 0.35;
    for (let i = 0; i < pierBanners.length; i++) {
      pierBanners[i].handle.update(elapsed + pierBanners[i].phase, draftEnv);
    }
    for (let i = 0; i < mossClusters.length; i++) {
      mossClusters[i].sway(elapsed + i * 0.7, 0.25);
    }

    // 7d. 体积光尘、子组件动画与新增交互地标更新
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }

    // 7e. 两处新增 [E] 互动柔光脉动衰减
    if (state.iceWinePulse > 0.001) {
      state.iceWinePulse = Math.max(0, state.iceWinePulse - safeDt * 0.72);
      const p = Math.sin(state.iceWinePulse * Math.PI);
      iceWineAuraMat.opacity = 0.16 + p * 0.56;
      const sc = 0.95 + p * 0.62;
      iceWineAura.scale.set(sc, sc * 1.18, 1);
      mats.glassIceWine.emissiveIntensity = 0.42 + p * 0.95;
    } else {
      iceWineAuraMat.opacity = 0.16 + 0.05 * Math.sin(elapsed * 2.4);
      mats.glassIceWine.emissiveIntensity = 0.42;
    }

    if (state.butlerPulse > 0.001) {
      state.butlerPulse = Math.max(0, state.butlerPulse - safeDt * 0.72);
      const p = Math.sin(state.butlerPulse * Math.PI);
      butlerGlowMat.opacity = p * 0.48;
      const sc = 1.15 + (1.0 - state.butlerPulse) * 0.42;
      butlerGlow.scale.set(sc, sc * 0.85, 1);
    } else if (butlerGlowMat.opacity > 0) {
      butlerGlowMat.opacity = 0;
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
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
