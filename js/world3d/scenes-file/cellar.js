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
  leafType: 'ember',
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
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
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
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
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

/** 初代公爵封印碑文：高分辨率古银鎏金冰蓝古篆与雪莲徽记 CanvasTexture */
function createSteleInscriptionTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const w = 512;
  const h = 768;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);

  // 雕石双线古银鎏金外框
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4.5;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  // 四角符文结
  const corners = [
    [48, 48], [w - 48, 48], [48, h - 48], [w - 48, h - 48],
  ];
  corners.forEach(([cx, cy]) => {
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f3d078';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // 顶部初代公爵冰晶雪莲纹章（利落锐利刻线，摒弃模糊光斑）
  ctx.save();
  ctx.translate(w * 0.5, 132);
  const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
  halo.addColorStop(0, 'rgba(186, 230, 253, 0.36)');
  halo.addColorStop(0.65, 'rgba(56, 189, 248, 0.12)');
  halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#f3d078';
  ctx.lineWidth = 3.2;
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


/** 中世纪古堡宽幅风化石板地坪贴图（低对比灰浆缝、温润磨损石面，杜绝卫生间黑缝瓷砖感） */
function createCellarFlagstoneTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeRng(44719);

  // 低对比风化灰浆底色（非生硬纯黑）
  ctx.fillStyle = '#3f4754';
  ctx.fillRect(0, 0, sz, sz);

  const rows = 5;
  const rowH = sz / rows;
  const grout = 4.5;
  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    const cols = r % 2 === 0 ? 4 : 3;
    const offset = (r % 2) * (sz / cols) * 0.45;
    // 均匀略错峰分割大石板宽度
    const widths = [];
    let sum = 0;
    for (let col = 0; col < cols; col++) {
      const w = 0.82 + rng() * 0.36;
      widths.push(w);
      sum += w;
    }
    let curX = -offset;
    for (let pass = 0; pass < 2; pass++) {
      let x = curX + pass * sz;
      for (let col = 0; col < cols; col++) {
        const sw = (widths[col] / sum) * sz;
        if (x + sw >= -4 && x <= sz + 4) {
          const v = (rng() - 0.5) * 18;
          const warm = (rng() - 0.45) * 10;
          const cr = Math.min(138, Math.max(76, 98 + v + warm));
          const cg = Math.min(144, Math.max(82, 105 + v + warm * 0.45));
          const cb = Math.min(158, Math.max(92, 118 + v - warm * 0.35));
          const rx = x + grout * 0.5;
          const ry = y0 + grout * 0.5;
          const rw = Math.max(8, sw - grout);
          const rh = Math.max(8, rowH - grout);

          ctx.fillStyle = `rgb(${cr | 0},${cg | 0},${cb | 0})`;
          ctx.fillRect(rx, ry, rw, rh);

          // 柔和石板磨损微斜边
          ctx.fillStyle = 'rgba(210, 220, 234, 0.08)';
          ctx.fillRect(rx, ry, rw, 3);
          ctx.fillRect(rx, ry, 3, rh);
          ctx.fillStyle = 'rgba(28, 34, 44, 0.14)';
          ctx.fillRect(rx, ry + rh - 3, rw, 3);
          ctx.fillRect(rx + rw - 3, ry, 3, rh);

          // 轻微陈年石纹斑驳与细微矿物颗粒
          for (let s = 0; s < 14; s++) {
            const sx = rx + rng() * rw;
            const sy = ry + rng() * rh;
            const sr = 6 + rng() * 18;
            const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, sr);
            const dark = rng() > 0.45;
            sg.addColorStop(0, dark ? 'rgba(38, 44, 54, 0.10)' : 'rgba(170, 178, 190, 0.08)');
            sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = sg;
            ctx.fillRect(rx, ry, rw, rh);
          }
        }
        x += sw;
      }
    }
  }

  // 整体极淡尘土与石粉磨砂肌理，进一步融合缝隙对比
  for (let i = 0; i < 650; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(185,192,204,0.06)' : 'rgba(34,40,48,0.07)';
    ctx.fillRect(px, py, 2 + rng() * 3, 2 + rng() * 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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

  // 1.1 共享基础材质（中世纪宽幅石板地坪 + 全壁挂高精石材/锻铁/橡木安全 PBR 法线与粗糙度贴图）
  const flagstoneBase = createCellarFlagstoneTexture(THREE, tracker);
  const wetFloorSpec = worldTex?.wetCobble?.() || {};
  const floorMap = makeTiledCopy(THREE, tracker, flagstoneBase || wetFloorSpec.map, 7.0, 2.5, true);
  const cobblePbr = safePbrMaps(THREE, tracker, worldTex, 'cobble', 7.0, 2.5);
  const wallPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 8, 2.2);
  const archPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 2.2, 3.0);
  const sideWallPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 3.2, 2.2);
  const trimPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 1.6, 1.6);
  const vaultPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 8, 3);
  const walnutPbr = safePbrMaps(THREE, tracker, worldTex, 'walnut', 2, 2);
  const ironPbr = safePbrMaps(THREE, tracker, worldTex, 'iron', 2, 2);

  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb6c0ce,
    map: floorMap,
    normalMap: cobblePbr.normalMap,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: cobblePbr.roughnessMap,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const darkStoneBase = worldTex?.stoneWall?.('dark') || null;
  const wallStoneTex = makeTiledCopy(THREE, tracker, darkStoneBase, 8, 2.2, true);
  const archStoneTex = makeTiledCopy(THREE, tracker, darkStoneBase, 1.5, 3.0, true);
  const trimStoneTex = makeTiledCopy(THREE, tracker, darkStoneBase, 1.4, 1.4, true);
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
    color: 0x6b7689,
    map: archStoneTex,
    normalMap: archPbr.normalMap,
    normalScale: new THREE.Vector2(0.92, 0.92),
    roughnessMap: archPbr.roughnessMap,
    roughness: 0.82,
    metalness: 0.07,
  }));
  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8490a3,
    map: trimStoneTex,
    normalMap: trimPbr.normalMap,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughnessMap: trimPbr.roughnessMap,
    roughness: 0.76,
    metalness: 0.07,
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

  // 地下桶形拱顶壳体（柔暖火把漫反射提亮穹顶雕石层次，告别死黑顶盖，兼容 far 层无损探测）
  const vaultGeo = tracker.geo(new THREE.CylinderGeometry(6.35, 6.35, 36.2, 28, 1, true, 0, Math.PI));
  const vaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x646e80,
    map: makeTiledCopy(THREE, tracker, darkStoneBase, 8, 3, true),
    normalMap: vaultPbr.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: vaultPbr.roughnessMap,
    emissive: new THREE.Color(0x2f231a),
    emissiveIntensity: 0.30,
    roughness: 0.86,
    metalness: 0.05,
    side: THREE.BackSide,
  }));
  const vaultRibMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x768092,
    map: archStoneTex,
    normalMap: archPbr.normalMap,
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: archPbr.roughnessMap,
    emissive: new THREE.Color(0x3c2c1d),
    emissiveIntensity: 0.34,
    roughness: 0.80,
    metalness: 0.07,
  }));
  const vaultTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8b95a8,
    map: trimStoneTex,
    normalMap: trimPbr.normalMap,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughnessMap: trimPbr.roughnessMap,
    emissive: new THREE.Color(0x423020),
    emissiveIntensity: 0.36,
    roughness: 0.74,
    metalness: 0.07,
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
    vaultRibMat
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
      vaultRibMat
    );
    root.add(lRib);
  });

  // 连续 6 道中世纪一体化精雕石柱墩 + 立体横向 TubeGeometry 拱肋 & 楔形石拱券块 + 跨间交叉肋拱 + 拱心花结
  const archXs = [-14.2, -8.8, -3.4, 2.0, 7.4, 12.6];

  // 一体化石柱墩构件（车削八角基座 + 实心主墩 + 50% 内嵌转角附壁石半柱 + 平整正面壁龛 + 车削起券柱头）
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
  const pierGeo = tracker.geo(new THREE.BoxGeometry(1.00, 4.12, 1.04));
  const pierFrontPanelGeo = tracker.geo(new THREE.BoxGeometry(0.48, 4.02, 0.06));
  const pierCornerRollGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.155, 4.06, 12));
  const pierBeltGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.15, 1.14));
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
    // 1. 一体化雕刻石墩（转角圆柱半嵌入主墩核心 50%，彻底消除竹笼黑缝；正面平整贴装壁挂火把）
    const pPlinth = new THREE.Mesh(pierPlinthGeo, trimStoneMat);
    pPlinth.position.set(ax, 0, -5.32);
    pPlinth.rotation.y = Math.PI / 8;

    const pier = new THREE.Mesh(pierGeo, archStoneMat);
    pier.position.set(ax, 2.54, -5.35);
    pier.castShadow = true;
    pier.receiveShadow = true;

    const frontPanel = new THREE.Mesh(pierFrontPanelGeo, trimStoneMat);
    frontPanel.position.set(ax, 2.54, -4.84);
    const shaftL = new THREE.Mesh(pierCornerRollGeo, archStoneMat);
    shaftL.position.set(ax - 0.44, 2.54, -4.89);
    const shaftR = new THREE.Mesh(pierCornerRollGeo, archStoneMat);
    shaftR.position.set(ax + 0.44, 2.54, -4.89);

    const belt = new THREE.Mesh(pierBeltGeo, trimStoneMat);
    belt.position.set(ax, 2.40, -5.33);
    const pCapBell = new THREE.Mesh(pierCapLatheGeo, trimStoneMat);
    pCapBell.position.set(ax, 4.38, -5.30);
    pCapBell.rotation.y = Math.PI / 8;
    const pAbacus = new THREE.Mesh(pierAbacusGeo, trimStoneMat);
    pAbacus.position.set(ax, 4.86, -5.30);
    root.add(pPlinth, pier, frontPanel, shaftL, shaftR, belt, pCapBell, pAbacus);

    // 2. 真正立体横向石拱肋（柔暖上射漫反射材质，清晰呈现石砌拱券与楔形拱块）
    const mainRib = new THREE.Mesh(transRibTubeGeo, vaultRibMat);
    mainRib.position.x = ax;
    const subRib = new THREE.Mesh(transMoldTubeGeo, vaultTrimMat);
    subRib.position.set(ax, -0.18, 0);
    root.add(mainRib, subRib);

    const voussoirCount = 13;
    for (let s = 0; s < voussoirCount; s++) {
      const t = s / (voussoirCount - 1);
      const angle = Math.PI * (0.04 + t * 0.72);
      const rz = -0.75 - Math.cos(angle) * 5.05;
      const ry = 4.6 + Math.sin(angle) * 3.8;
      const vBlock = new THREE.Mesh(voussoirGeo, s % 2 === 0 ? vaultRibMat : vaultTrimMat);
      const bump = s % 2 === 0 ? 1.05 : 0.94;
      vBlock.scale.set(bump, bump, 1.0);
      vBlock.position.set(ax, ry + 0.08, rz);
      vBlock.rotation.x = angle - Math.PI * 0.5;
      root.add(vBlock);
    }

    // 雕花八角拱心锁石
    const key = new THREE.Mesh(keystoneBossGeo, vaultTrimMat);
    key.position.set(ax, 8.32, -0.75);
    key.rotation.y = Math.PI / 8;
    root.add(key);

    // 拱墩底部的阴湿青苔斑（保留 0x2c4738 供 near 层无损换簇）
    const moss = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.16, 0.38)), mossMat);
    moss.position.set(ax, 0.09, -4.64);
    root.add(moss);

    // 3. 跨间四分交叉石拱肋（Quadripartite Cross-Vault Ribs）+ 拱心雕花圆石 + 后壁盲拱环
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
      const ribDiagA = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(diagA, 24, 0.165, 7, false)), vaultRibMat);
      const ribDiagB = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(diagB, 24, 0.165, 7, false)), vaultRibMat);
      const midBoss = new THREE.Mesh(keystoneBossGeo, vaultTrimMat);
      midBoss.scale.setScalar(0.88);
      midBoss.position.set(midX, 8.30, -0.75);
      root.add(ribDiagA, ribDiagB, midBoss);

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

  // 后墙高处内凹石砌拱形地窖透气窗（深石窗洞 + 柔羽冷月辉光 + 十字锻铁护栅，告别平面条形码贴纸）
  const ventGroup = new THREE.Group();
  ventGroup.position.set(-2.15, 5.72, -5.78);

  // 外石拱框（带倒角的外轮廓 + 拱形内开洞）
  const ventOuterShape = new THREE.Shape();
  ventOuterShape.moveTo(-0.84, -0.40);
  ventOuterShape.lineTo(0.84, -0.40);
  ventOuterShape.lineTo(0.84, 0.04);
  ventOuterShape.absarc(0, 0.04, 0.84, 0, Math.PI, false);
  ventOuterShape.closePath();

  const ventHole = new THREE.Path();
  ventHole.moveTo(-0.62, -0.24);
  ventHole.lineTo(0.62, -0.24);
  ventHole.lineTo(0.62, 0.04);
  ventHole.absarc(0, 0.04, 0.62, 0, Math.PI, false);
  ventHole.closePath();
  ventOuterShape.holes.push(ventHole);

  const ventSurroundGeo = tracker.geo(new THREE.ExtrudeGeometry(ventOuterShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  ventSurroundGeo.translate(0, 0, -0.34);
  const ventSurround = new THREE.Mesh(ventSurroundGeo, trimStoneMat);

  // 厚重外挑风化石窗台
  const ventSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.14, 0.44)), trimStoneMat);
  ventSill.position.set(0, -0.42, -0.10);

  // 内凹石窗洞阴影内衬（纵深 0.48m）
  const ventCavityMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2636,
    roughness: 0.94,
    metalness: 0.04,
    side: THREE.BackSide,
  }));
  const ventCavity = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.92, 0.48)), ventCavityMat);
  ventCavity.position.set(0, 0.14, -0.26);

  // 拱形柔羽月光窗背（自定义平滑渐变着色器，绝无硬边纯色块）
  const ventOpenShape = new THREE.Shape();
  ventOpenShape.moveTo(-0.63, -0.25);
  ventOpenShape.lineTo(0.63, -0.25);
  ventOpenShape.lineTo(0.63, 0.04);
  ventOpenShape.absarc(0, 0.04, 0.63, 0, Math.PI, false);
  ventOpenShape.closePath();
  const ventBackGeo = tracker.geo(new THREE.ShapeGeometry(ventOpenShape, 16));
  const ventGlowMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: 0.38 },
      uTint: { value: new THREE.Color(0x88b4e8) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uTint;
      varying vec2 vPos;
      void main() {
        float nx = vPos.x / 0.63;
        float ny = (vPos.y + 0.25) / 0.92;
        float center = 1.0 - smoothstep(0.15, 1.08, length(vec2(nx * 0.82, (ny - 0.52) * 1.15)));
        float skyGrad = smoothstep(0.0, 0.95, ny);
        vec3 deepNight = vec3(0.09, 0.15, 0.27);
        vec3 col = mix(deepNight, uTint, 0.35 + 0.65 * center * skyGrad);
        float alpha = clamp((0.45 + 0.55 * center) * uOpacity, 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const ventBack = new THREE.Mesh(ventBackGeo, ventGlowMat);
  ventBack.position.set(0, 0, -0.42);

  // 内凹十字锻铁护栅（3 根竖铁条 + 1 根横档 + 顶部弧形锻铁拱条 + 锻铁扣节）
  const ventGrilleZ = -0.16;
  [-0.32, 0, 0.32].forEach((gx) => {
    const topY = 0.04 + Math.sqrt(Math.max(0.01, 0.61 * 0.61 - gx * gx));
    const barH = topY + 0.25;
    const vBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, barH, 6)), wroughtIronMat);
    vBar.position.set(gx, -0.25 + barH * 0.5, ventGrilleZ);
    ventGroup.add(vBar);
    const boss = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.044, 0.044)), wroughtIronMat);
    boss.position.set(gx, 0.06, ventGrilleZ);
    ventGroup.add(boss);
  });
  const hTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.032, 0.032)), wroughtIronMat);
  hTransom.position.set(0, 0.06, ventGrilleZ);
  const archBar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.016, 6, 18, Math.PI)), wroughtIronMat);
  archBar.position.set(0, 0.04, ventGrilleZ);

  ventGroup.add(ventSurround, ventSill, ventCavity, ventBack, hTransom, archBar);
  root.add(ventGroup);

  const ventShaft = H.createVolumetricShaft(tracker, {
    topR: 0.40,
    botR: 1.42,
    height: 7.4,
    color: 0x9ec5f8,
    opacity: 0.065,
  });
  ventShaft.mesh.position.set(-2.15, 2.35, -3.35);
  ventShaft.mesh.rotation.set(0.54, 0, 0.05);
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
    color: 0x9aa4b4,
    map: makeTiledCopy(THREE, tracker, flagstoneBase || wetFloorSpec.map, 1.1, 0.55, true),
    roughness: 0.68,
    metalness: 0.05,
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

  // 2.2 4 座高大深木储酒格架 + 典雅古玻璃 LatheGeometry 陈酿酒瓶（InstancedMesh 批处理，按年份分层陈列，严避全部石墩与火把！）
  const bottleMats = [
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x1b3324, emissive: 0x0a1810, emissiveIntensity: 0.02, roughness: 0.09, metalness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.05 })), // 深橄榄古绿玻璃
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x3a141c, emissive: 0x1a070b, emissiveIntensity: 0.025, roughness: 0.09, metalness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.05 })), // 烟熏勃艮第暗红
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x4d2c12, emissive: 0x241206, emissiveIntensity: 0.02, roughness: 0.10, metalness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.06 })), // 陈酿暗琥珀玻璃
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x274c66, emissive: 0x102434, emissiveIntensity: 0.03, roughness: 0.08, metalness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04 })), // 暗岩冰蓝玻璃
  ];
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8e6b32, roughness: 0.42, metalness: 0.35 }));

  // 纤细波尔多酒瓶轮廓（LatheGeometry，直立版供木箱使用，卧式版供酒架 InstancedMesh 使用）
  const wineBottleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.045, 0.018),
    new THREE.Vector2(0.046, 0.215),
    new THREE.Vector2(0.038, 0.258),
    new THREE.Vector2(0.017, 0.295),
    new THREE.Vector2(0.0155, 0.365),
    new THREE.Vector2(0.020, 0.376),
    new THREE.Vector2(0.017, 0.388),
    new THREE.Vector2(0.002, 0.388),
  ];
  const uprightBottleGeo = tracker.geo(new THREE.LatheGeometry(wineBottleProfile, 14));
  const uprightSealGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.032, 10));
  const rackBottleGeo = tracker.geo(new THREE.LatheGeometry(wineBottleProfile, 14));
  rackBottleGeo.translate(0, -0.17, 0);
  rackBottleGeo.rotateX(Math.PI * 0.5);
  const rackSealGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.030, 8));
  rackSealGeo.rotateX(Math.PI * 0.5);
  rackSealGeo.translate(0, 0, 0.212);

  const bottleBuckets = [[], [], [], []];
  const sealMatrices = [];
  const instDummy = new THREE.Object3D();

  const rackBottleGroups = [];
  function createWineRack({ x, z, cols = 4, rows = 5, cellW = 0.44, cellH = 0.46 }) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const totalW = cols * cellW + 0.18;
    const totalH = rows * cellH + 0.42;
    const depth = 0.56;

    // 外框与背板、顶冠檐线
    const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, totalH, 0.07)), agedOakMat);
    back.position.set(0, totalH * 0.5, -depth * 0.5);
    const crown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.18, 0.16, depth + 0.12)), darkWoodMat);
    crown.position.set(0, totalH + 0.05, 0.03);
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.10, 0.22, depth + 0.06)), agedOakMat);
    base.position.set(0, 0.11, 0.02);
    g.add(back, crown, base);

    for (let c = 0; c <= cols; c++) {
      const vx = -totalW * 0.5 + 0.09 + c * cellW;
      const vPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, totalH - 0.18, depth)), darkWoodMat);
      vPost.position.set(vx, totalH * 0.5 + 0.04, 0);
      g.add(vPost);
    }
    for (let r = 0; r <= rows; r++) {
      const hy = 0.22 + r * cellH;
      const hPlank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW - 0.10, 0.044, depth)), darkWoodMat);
      hPlank.position.set(0, hy, 0);
      g.add(hPlank);
    }

    // 按年份分层整洁卧放古玻璃酒瓶（每层同色系，零彩虹蜡笔杂乱感）
    for (let r = 0; r < rows; r++) {
      const matIdx = r % bottleMats.length;
      for (let c = 0; c < cols; c++) {
        if (rng() < 0.12) continue;
        const cx = -totalW * 0.5 + 0.09 + (c + 0.5) * cellW;
        const cy = 0.22 + r * cellH + 0.070;
        const pair = rng() > 0.25 ? [-0.088, 0.088] : [0];
        pair.forEach((ox) => {
          const zOff = 0.04 + (rng() - 0.5) * 0.025;
          instDummy.position.set(x + cx + ox, cy, z + zOff);
          instDummy.rotation.set(0, (rng() - 0.5) * 0.03, rng() * Math.PI * 2);
          instDummy.scale.setScalar(1.0);
          instDummy.updateMatrix();
          const m = instDummy.matrix.clone();
          bottleBuckets[matIdx].push(m);
          sealMatrices.push(m);
        });
      }
    }
    root.add(g);
    rackBottleGroups.push(g);
  }

  // 4 座储酒格架严格避让 6 根石墩 [-14.2, -8.8, -3.4, 2.0, 7.4, 12.6]、壁挂火把与橡木巨桶（零穿模！）
  createWineRack({ x: -12.65, z: -5.18, cols: 3, rows: 5, cellW: 0.42, cellH: 0.44 });
  createWineRack({ x: -6.30, z: -5.20, cols: 3, rows: 5, cellW: 0.42, cellH: 0.44 });
  createWineRack({ x: 0.15, z: -5.22, cols: 4, rows: 5, cellW: 0.44, cellH: 0.46 });
  createWineRack({ x: 9.75, z: -5.20, cols: 4, rows: 5, cellW: 0.44, cellH: 0.46 });

  // 单批次实例化全部酒架古玻璃酒瓶与蜡封（仅 5 个 DrawCall）
  bottleBuckets.forEach((matsArr, idx) => {
    if (matsArr.length === 0) return;
    const im = new THREE.InstancedMesh(rackBottleGeo, bottleMats[idx], matsArr.length);
    for (let i = 0; i < matsArr.length; i++) im.setMatrixAt(i, matsArr[i]);
    im.instanceMatrix.needsUpdate = true;
    root.add(im);
  });
  if (sealMatrices.length > 0) {
    const sealIm = new THREE.InstancedMesh(rackSealGeo, waxSealMat, sealMatrices.length);
    for (let i = 0; i < sealMatrices.length; i++) sealIm.setMatrixAt(i, sealMatrices[i]);
    sealIm.instanceMatrix.needsUpdate = true;
    root.add(sealIm);
  }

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
  // 车削烟熏红玻璃醒酒瓶 + 矮烛台
  const ledgerDecanterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.085, 0.0),
    new THREE.Vector2(0.105, 0.06),
    new THREE.Vector2(0.090, 0.13),
    new THREE.Vector2(0.032, 0.19),
    new THREE.Vector2(0.028, 0.27),
    new THREE.Vector2(0.038, 0.29),
    new THREE.Vector2(0.028, 0.295),
  ], 16));
  const decanter = new THREE.Mesh(ledgerDecanterGeo, bottleMats[1]);
  decanter.position.set(0.32, 0.98, -0.06);
  const candleStick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.042, 0.22, 8)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 })));
  candleStick.position.set(0.44, 1.09, 0.2);
  const ledgerFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.12, 6)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf78 })));
  ledgerFlame.position.set(0.44, 1.25, 0.2);
  ledgerStand.add(bookCover, bookPage, decanter, candleStick, ledgerFlame);
  root.add(ledgerStand);

  // 储藏木箱与精装六格木箱陈酿（彻底删除前景地面无颈粉笔圆柱，改以敞口实木酒箱收纳全型 LatheGeometry 古玻璃瓶）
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

  // 敞口分格实木酒箱（内嵌 6 支完整带颈蜡封 LatheGeometry 古玻璃酒瓶，贴地安置于东侧木箱旁）
  const wineCrateG = new THREE.Group();
  wineCrateG.position.set(8.95, 0, -2.98);
  wineCrateG.rotation.y = 0.26;
  const wcBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.03, 0.34)), agedOakMat);
  wcBot.position.y = 0.015;
  const wcSideF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.24, 0.028)), darkWoodMat);
  wcSideF.position.set(0, 0.135, 0.156);
  const wcSideB = wcSideF.clone();
  wcSideB.position.z = -0.156;
  const wcSideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.24, 0.32)), darkWoodMat);
  wcSideL.position.set(-0.216, 0.135, 0);
  const wcSideR = wcSideL.clone();
  wcSideR.position.x = 0.216;
  wineCrateG.add(wcBot, wcSideF, wcSideB, wcSideL, wcSideR);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const bm = bottleMats[(row * 2 + col) % 3];
      const wb = new THREE.Mesh(uprightBottleGeo, bm);
      wb.position.set(-0.125 + col * 0.125, 0.03, -0.068 + row * 0.136);
      const ws = new THREE.Mesh(uprightSealGeo, waxSealMat);
      ws.position.set(-0.125 + col * 0.125, 0.402, -0.068 + row * 0.136);
      wineCrateG.add(wb, ws);
    }
  }
  root.add(wineCrateG);

  // 2.4 初代公爵封印碑文石柱（x = 3.8, z = -3.2）+ 统一风化石灰岩雕框与阶梯石山花 + 轻薄有机水汽凝露
  const steleGroup = new THREE.Group();
  steleGroup.position.set(3.8, 0, -3.2);

  const steleStonePbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 1.2, 2.2);
  const steleStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x677284,
    map: makeTiledCopy(THREE, tracker, darkStoneBase, 1.1, 2.1, true),
    normalMap: steleStonePbr.normalMap,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughnessMap: steleStonePbr.roughnessMap,
    roughness: 0.84,
    metalness: 0.06,
  }));
  const steleTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x768295,
    map: makeTiledCopy(THREE, tracker, darkStoneBase, 1.3, 1.3, true),
    normalMap: steleStonePbr.normalMap,
    normalScale: new THREE.Vector2(0.76, 0.76),
    roughnessMap: steleStonePbr.roughnessMap,
    roughness: 0.78,
    metalness: 0.07,
  }));
  const steleNicheMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4454,
    map: makeTiledCopy(THREE, tracker, darkStoneBase, 0.9, 1.8, true),
    normalMap: steleStonePbr.normalMap,
    normalScale: new THREE.Vector2(0.60, 0.60),
    roughnessMap: steleStonePbr.roughnessMap,
    roughness: 0.88,
    metalness: 0.05,
  }));

  // 阶梯切角石基座（统一风化石灰岩材质）
  const stelePlinth1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.26, 1.30)), steleTrimMat);
  stelePlinth1.position.y = 0.13;
  const stelePlinth1Lip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.02, 0.06, 1.20)), steleStoneMat);
  stelePlinth1Lip.position.y = 0.29;
  const stelePlinth2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.24, 1.02)), steleTrimMat);
  stelePlinth2.position.y = 0.44;
  const steleBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 3.30, 0.72)), steleStoneMat);
  steleBody.position.y = 2.21;
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;

  // 正面内凹碑文石龛 + 四周倒角精雕石灰岩边线与双侧壁柱
  const steleNiche = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 2.74, 0.06)), steleNicheMat);
  steleNiche.position.set(0, 2.22, 0.345);
  const steleBorderSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 0.14, 0.82)), steleTrimMat);
  steleBorderSill.position.set(0, 0.74, 0.02);
  const steleBorderFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 0.16, 0.82)), steleTrimMat);
  steleBorderFrieze.position.set(0, 3.68, 0.02);
  [-0.69, 0.69].forEach((px) => {
    const pilaster = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 2.86, 0.14)), steleTrimMat);
    pilaster.position.set(px, 2.21, 0.36);
    const pFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.10, 0.18)), steleStoneMat);
    pFoot.position.set(px, 0.86, 0.36);
    const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.21, 0.12, 0.18)), steleStoneMat);
    pCap.position.set(px, 3.55, 0.36);
    steleGroup.add(pilaster, pFoot, pCap);
  });

  // 左侧雕石火把安装凸座（确保 steleTorch 盾形背板 100% 紧贴石碑左壁，零悬空）
  const torchMountBoss = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.72, 0.36)), steleTrimMat);
  torchMountBoss.position.set(-0.74, 2.42, 0.04);

  // 阶梯石檐与精雕倒角石砌山花（完全取代生硬灰色金字塔 ConeGeometry）
  const steleCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.18, 0.94)), steleTrimMat);
  steleCap.position.y = 3.86;
  const steleCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.90, 0.14, 1.04)), steleStoneMat);
  steleCornice.position.y = 4.02;

  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-0.86, 0);
  pedimentShape.lineTo(0.86, 0);
  pedimentShape.lineTo(0.86, 0.08);
  pedimentShape.lineTo(0.46, 0.34);
  pedimentShape.lineTo(0.20, 0.44);
  pedimentShape.lineTo(0.20, 0.56);
  pedimentShape.lineTo(-0.20, 0.56);
  pedimentShape.lineTo(-0.20, 0.44);
  pedimentShape.lineTo(-0.46, 0.34);
  pedimentShape.lineTo(-0.86, 0.08);
  pedimentShape.closePath();
  const pedimentGeo = tracker.geo(new THREE.ExtrudeGeometry(pedimentShape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
  }));
  pedimentGeo.translate(0, 0, -0.36);
  const stelePediment = new THREE.Mesh(pedimentGeo, steleTrimMat);
  stelePediment.position.set(0, 4.08, 0);

  const steleFinialBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.12, 0.32)), steleStoneMat);
  steleFinialBase.position.set(0, 4.68, 0);
  const steleFinialCrest = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.18)), steleTrimMat);
  steleFinialCrest.rotation.y = Math.PI * 0.25;
  steleFinialCrest.position.set(0, 4.80, 0);

  steleGroup.add(
    stelePlinth1, stelePlinth1Lip, stelePlinth2, steleBody, steleNiche,
    steleBorderSill, steleBorderFrieze, torchMountBoss,
    steleCap, steleCornice, stelePediment, steleFinialBase, steleFinialCrest
  );

  // 石碑底座苔痕（保留 0x2c4738 供 near 层无损换簇）
  [-0.75, 0.72, 0.1].forEach((mx, i) => {
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.18, 0.34)), mossMat);
    m.position.set(mx, 0.28 + (i === 2 ? 0.2 : 0), 0.48);
    steleGroup.add(m);
  });

  // 初代公爵古银鎏金碑文（烘干前呈清晰可辨的古银阴刻浮雕，烘干后自上而下绽放清透鎏金冰蓝光辉）
  const steleTex = createSteleInscriptionTexture(THREE, tracker);
  const steleRuneMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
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
        if (tex.a < 0.04) discard;
        // 自上而下显影前锋 (vUv.y = 1.0 在顶部 -> 0.0 在底部)
        float topDown = 1.0 - vUv.y;
        float revealMask = 1.0 - smoothstep(uReveal - 0.12, uReveal + 0.06, topDown);
        float edgeGlow = exp(-pow((topDown - uReveal) * 14.0, 2.0)) * step(0.06, uReveal) * step(uReveal, 0.98);
        float pulse = 0.90 + 0.10 * sin(uTime * 2.4 - vUv.y * 6.0) + uProximity * 0.18;
        // 烘干前呈现古银微雕石刻质感；烘干后显出清亮鎏金与冰蓝铭文
        vec3 engravedStone = mix(vec3(0.62, 0.67, 0.74), tex.rgb * 0.78, 0.45);
        vec3 litRune = tex.rgb * (1.12 + uReveal * 0.48) * pulse;
        vec3 baseCol = mix(engravedStone, litRune, revealMask);
        vec3 warmFront = vec3(1.0, 0.68, 0.28) * edgeGlow * 1.4;
        float alpha = tex.a * (0.42 + 0.58 * revealMask);
        gl_FragColor = vec4(baseCol + warmFront, clamp(alpha, 0.0, 1.0));
      }
    `,
  }));
  const steleRuneMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.16, 2.62)), steleRuneMat);
  steleRuneMesh.position.set(0, 2.22, 0.378);
  steleGroup.add(steleRuneMesh);

  // 碑面轻薄有机水汽凝露（纯程序化值噪声云雾，彻底删除斜斑马纹，初始 uOpacity <= 0.28 隐约透出古银碑文）
  const steleFrostMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: 0.24 },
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
        float amp = 0.5;
        for (int i = 0; i < 3; i++) {
          v += amp * vnoise(p);
          p = p * 2.04 + vec2(17.1, 31.7);
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv * vec2(3.6, 5.2);
        float n1 = fbm(uv + vec2(uTime * 0.03, -uTime * 0.02));
        float n2 = fbm(uv * 1.8 - vec2(uTime * 0.02, uTime * 0.04));
        float mist = smoothstep(0.22, 0.85, n1 * 0.62 + n2 * 0.38);
        float edge = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x))
                   * smoothstep(0.0, 0.10, vUv.y) * (1.0 - smoothstep(0.90, 1.0, vUv.y));
        vec3 col = mix(vec3(0.72, 0.80, 0.90), vec3(0.88, 0.93, 0.98), mist);
        gl_FragColor = vec4(col, clamp(mist * edge * uOpacity, 0.0, 0.28));
      }
    `,
  }));
  const steleFrostMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.20, 2.68)), steleFrostMat);
  steleFrostMesh.position.set(0, 2.22, 0.386);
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

  // 墙面精雕石框浮雕铭牌：维斯特利亚家族官方 GPT 主徽（直绑 crest_vesteria_master，严嵌拱腹内零穿模、克制暖冷双韵零过曝）
  const masterCrestTex = typeof worldTex?.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('crest_vesteria_master')
    : worldTex?.artTexture?.('crest_vesteria_master');
  const crestMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: masterCrestTex || null,
    ...(masterCrestTex?.userData?.normalMap ? { normalMap: masterCrestTex.userData.normalMap, normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
    ...(masterCrestTex?.userData?.roughnessMap ? { roughnessMap: masterCrestTex.userData.roughnessMap } : {}),
    emissiveMap: masterCrestTex || null,
    emissive: new THREE.Color(0x9bc4e8),
    emissiveIntensity: 0.10,
    color: 0xf2ece0,
    roughness: 0.48,
    metalness: 0.18,
  }));
  const masterPlaqueG = new THREE.Group();
  masterPlaqueG.position.set(0, 3.86, 0.45);
  const crestStoneBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 1.06, 0.10)), trimStoneMat);
  const crestStoneBevel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.96, 0.12)), archStoneMat);
  const crestBrassFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.90, 0.90, 0.13)), brassMat);
  const crestFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.84, 0.84)), crestMat);
  crestFace.position.z = 0.068;
  masterPlaqueG.add(crestStoneBack, crestStoneBevel, crestBrassFillet, crestFace);
  const plaqueRivetGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 8));
  [[-0.47, 0.47], [0.47, 0.47], [-0.47, -0.47], [0.47, -0.47]].forEach(([rx, ry]) => {
    const rv = new THREE.Mesh(plaqueRivetGeo, brassMat);
    rv.position.set(rx, ry, 0.056);
    masterPlaqueG.add(rv);
  });
  secretWallGroup.add(masterPlaqueG);

  // 拱墩酒窖典藏木框纹章铭牌（双处：中轴石墩 x=2.0 与东侧石墩 x=7.4 火把正下方，直绑 crest_vesteria_study，受火把柔暖照亮零额外光源、零过曝）
  const studyCrestTex = typeof worldTex?.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('crest_vesteria_study')
    : worldTex?.artTexture?.('crest_vesteria_study');
  const studyPlaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: studyCrestTex || null,
    ...(studyCrestTex?.userData?.normalMap ? { normalMap: studyCrestTex.userData.normalMap, normalScale: new THREE.Vector2(0.40, 0.40) } : {}),
    ...(studyCrestTex?.userData?.roughnessMap ? { roughnessMap: studyCrestTex.userData.roughnessMap } : {}),
    emissiveMap: studyCrestTex || null,
    emissive: new THREE.Color(0x523920),
    emissiveIntensity: 0.08,
    color: 0xf4ead8,
    roughness: 0.52,
    metalness: 0.12,
  }));
  const woodFrameGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.72, 0.06));
  const woodInnerGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.64, 0.072));
  const woodBrassGeo = tracker.geo(new THREE.BoxGeometry(0.60, 0.60, 0.078));
  const studyFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.55, 0.55));
  const studyRivetGeo = tracker.geo(new THREE.SphereGeometry(0.015, 6, 6));
  [2.0, 7.4].forEach((px) => {
    const spG = new THREE.Group();
    spG.position.set(px, 1.72, -4.78);
    const outerWood = new THREE.Mesh(woodFrameGeo, agedOakMat);
    const innerWood = new THREE.Mesh(woodInnerGeo, darkWoodMat);
    const brassTrim = new THREE.Mesh(woodBrassGeo, brassMat);
    const face = new THREE.Mesh(studyFaceGeo, studyPlaqueMat);
    face.position.z = 0.042;
    spG.add(outerWood, innerWood, brassTrim, face);
    [[-0.31, 0.31], [0.31, 0.31], [-0.31, -0.31], [0.31, -0.31]].forEach(([rx, ry]) => {
      const rv = new THREE.Mesh(studyRivetGeo, brassMat);
      rv.position.set(rx, ry, 0.034);
      spG.add(rv);
    });
    root.add(spG);
  });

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

  const charcoalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x171311,
    roughness: 0.96,
    metalness: 0.05,
  }));
  const charcoalBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.105, 0.075, 0.048, 8));
  const charcoalChunkGeo = tracker.geo(new THREE.DodecahedronGeometry(0.032, 0));
  const emberBedGeo = tracker.geo(new THREE.CircleGeometry(0.084, 10));
  emberBedGeo.rotateX(-Math.PI * 0.5);

  const torches = [];
  function createWallTorch({ x, y, z, rotY = 0, lit = true, isDeep = false, isSteleTorch = false }) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (rotY) g.rotation.y = rotY;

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

    // 内凹暗炭床 + 错落焦黑炭块 + 缝隙暗红余烬（严禁突出亮橙乒乓球）
    const coalBase = new THREE.Mesh(charcoalBaseGeo, charcoalMat);
    coalBase.position.set(0, 0.112, 0.35);
    const emberBedMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x260a04,
      emissive: 0xd9380a,
      emissiveIntensity: lit ? 0.85 : 0.10,
      roughness: 0.92,
      metalness: 0.04,
    }));
    const emberBed = new THREE.Mesh(emberBedGeo, emberBedMat);
    emberBed.position.set(0, 0.138, 0.35);
    g.add(wallPlate, arm, scrollBrace, cup, topRing, shaft, shaftBand, coalBase, emberBed);

    const chunkOffsets = [
      [-0.042, 0.142, 0.33, 1.15, 0.72, 0.92],
      [0.045, 0.146, 0.37, 0.95, 0.82, 1.10],
      [0.008, 0.152, 0.315, 1.05, 0.68, 0.85],
      [-0.028, 0.148, 0.388, 0.88, 0.76, 1.02],
      [0.034, 0.140, 0.328, 0.82, 0.65, 0.94],
      [-0.005, 0.156, 0.362, 0.76, 0.70, 0.78],
    ];
    chunkOffsets.forEach(([cx, cy, cz, sx, sy, sz], ci) => {
      const ch = new THREE.Mesh(charcoalChunkGeo, charcoalMat);
      ch.position.set(cx, cy, cz);
      ch.scale.set(sx, sy, sz);
      ch.rotation.set(ci * 0.9, ci * 1.4, ci * 0.6);
      g.add(ch);
    });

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
      opacity: lit ? 0.56 : 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.42, 0.36);
    halo.scale.set(1.95, 1.95, 1);
    g.add(halo);

    const light = new THREE.PointLight(0xff9238, lit ? 3.2 : 0.18, 13.5, 1.55);
    light.position.set(0, 0.48, 0.65);
    g.add(light);

    root.add(g);
    const tObj = {
      group: g,
      flames,
      haloMat,
      coalMat: emberBedMat,
      light,
      isDeep,
      isSteleTorch,
      targetPower: lit ? 1.0 : 0.06,
      power: lit ? 1.0 : 0.06,
      phase: x * 1.37 + z * 0.81,
      worldPos: new THREE.Vector3(x + Math.sin(rotY) * 0.35, y + 0.45, z + Math.cos(rotY) * 0.35),
    };
    torches.push(tObj);
    return tObj;
  }

  // 5 支拱墩壁挂火把（全部严丝合缝安装于真实石墩正面 archXs，与所有酒架、叠桶零穿模！）
  createWallTorch({ x: -14.2, y: 3.18, z: -4.83, lit: true });
  createWallTorch({ x: -8.8, y: 3.56, z: -4.83, lit: true });
  const deepTorchA = createWallTorch({ x: 2.0, y: 3.18, z: -4.83, lit: false, isDeep: true });
  const deepTorchB = createWallTorch({ x: 7.4, y: 3.18, z: -4.83, lit: false, isDeep: true });
  createWallTorch({ x: 12.6, y: 3.18, z: -4.83, lit: true });

  // 石碑旁可拨旺的石柱火把（背板紧贴石碑左石面 x = 3.05, rotY = -PI/2，零悬空！）
  const steleTorch = createWallTorch({ x: 3.05, y: 2.42, z: -3.16, rotY: -Math.PI * 0.5, lit: false, isSteleTorch: true });
  steleTorch.power = 0.24;
  steleTorch.targetPower = 0.24;

  // 3.2 克制暗湿石板微光水痕（自定义有机噪点湿痕 Shader，opacity <= 0.26，无紫蓝牙膏条纹与室内雨涟漪）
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

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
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

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float n = vnoise(vWorld.xz * 1.45) * 0.55 + vnoise(vWorld.xz * 3.1 + 4.2) * 0.45;
        float d = length(p) + (n - 0.5) * 0.46;
        float mask = (1.0 - smoothstep(0.45, 0.96, d)) * smoothstep(0.22, 0.78, n);
        if (mask < 0.01) discard;

        float rightMix = smoothstep(5.0, 13.5, vWorld.x);
        vec3 wetDark = vec3(0.04, 0.06, 0.09);
        vec3 warmSheen = vec3(0.42, 0.28, 0.14) * (0.20 + 0.24 * uWarmBoost) * (1.0 - rightMix * 0.65);
        vec3 coolSheen = vec3(0.14, 0.30, 0.44) * (0.14 + 0.32 * uSecretBoost) * rightMix;
        float microGlint = 0.85 + 0.15 * sin(uTime * 0.9 + vWorld.x * 1.3 + vWorld.z * 1.1);
        vec3 col = wetDark + (warmSheen + coolSheen) * microGlint;
        float alpha = clamp(mask * (0.22 + uRain * 0.04), 0.0, 0.26);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const puddleSpecs = [
    [-7.2, 0.95, 1.65, 1.05],
    [-4.8, -1.78, 1.55, 0.92],
    [7.6, 1.15, 1.60, 1.02],
    [10.2, -0.55, 1.65, 0.98],
  ];
  const puddleGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  puddleGeo.rotateX(-Math.PI * 0.5);
  puddleSpecs.forEach(([px, pz, sx, sz]) => {
    const pm = new THREE.Mesh(puddleGeo, puddleMat);
    pm.position.set(px, 0.012, pz);
    pm.scale.set(sx, 1, sz);
    root.add(pm);
  });

  // 3.3 克制轻薄远廊贴地寒雾（推至后拱后方 z <= -6.15，透明度严格 <= 0.08，绝不泛白遮挡酒桶与人物腿部）
  const groundMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uDensity: { value: 0.42 },
      uColorCool: { value: new THREE.Color(0x4a6688) },
      uColorWarm: { value: new THREE.Color(0x695d52) },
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
        float n1 = sin(vUv.x * 12.0 - uTime * 0.28) * cos(vUv.y * 6.0 + uTime * 0.18);
        float n2 = sin(vUv.x * 21.0 + uTime * 0.36 + vUv.y * 8.0);
        float cloud = clamp(0.45 + 0.28 * n1 + 0.18 * n2, 0.0, 1.0);
        float edge = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x))
                   * smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
        vec3 col = mix(uColorCool, uColorWarm, uWarmth * 0.45);
        gl_FragColor = vec4(col, clamp(cloud * edge * uDensity * 0.085, 0.0, 0.095));
      }
    `,
  }));

  const mistLayers = [];
  const rearMistPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(34, 3.6)), groundMistMat);
  rearMistPlane.rotation.x = -Math.PI * 0.5;
  rearMistPlane.position.set(0, 0.22, -6.25);
  root.add(rearMistPlane);
  mistLayers.push(rearMistPlane);

  // 后拱深处轻盈暗蓝低雾团（严推于后拱后方 z ∈ [-7.2, -6.3]，绝不侵入前中景酒桶区）
  const mistSprites = [];
  const mistSpriteMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x6286b0,
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
  }));
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(mistSpriteMat);
    const bx = -12.5 + i * 5.0;
    const bz = -6.45 - (i % 2) * 0.65;
    sp.position.set(bx, 0.34 + (i % 2) * 0.12, bz);
    sp.scale.set(3.8, 0.95, 1);
    root.add(sp);
    mistSprites.push({ sp, baseX: bx, speed: 0.24 + (i % 3) * 0.08, phase: i * 1.3 });
  }

  // 3.4 自定义粒子系统 A：细小柔和地窖漂浮尘埃（glowDisc, size <= 0.08，彻底告别室内雪花星）
  const frostCount = 110;
  const frostPositions = new Float32Array(frostCount * 3);
  const frostSeeds = new Float32Array(frostCount * 3);
  for (let i = 0; i < frostCount; i++) {
    const nearSecret = i >= 80;
    const x = nearSecret ? (9.5 + rng() * 5.4) : (-14.2 + rng() * 28.4);
    const y = 0.45 + rng() * 4.8;
    const z = nearSecret ? (-2.8 + rng() * 3.8) : (-4.6 + rng() * 7.0);
    frostPositions[i * 3] = x;
    frostPositions[i * 3 + 1] = y;
    frostPositions[i * 3 + 2] = z;
    frostSeeds[i * 3] = rng() * Math.PI * 2;
    frostSeeds[i * 3 + 1] = 0.16 + rng() * 0.32;
    frostSeeds[i * 3 + 2] = nearSecret ? 1 : 0;
  }
  const frostGeo = tracker.geo(new THREE.BufferGeometry());
  frostGeo.setAttribute('position', new THREE.BufferAttribute(frostPositions, 3));
  const frostMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xe6dcc8,
    size: 0.065,
    transparent: true,
    opacity: 0.34,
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
    steleFrost: 0.24,        // 0.24 -> 0.0 水汽蒸腾消散（初始 <= 0.28 隐约透出古银铭文）
    deepTorchesLit: false,
    fogClearFactor: 0,       // 0 = 寒雾轻笼，1 = 火把驱散寒雾
    barrelKnockIdx: 0,
    barrelShake: 0,
    wineDropT: -1,           // 0..1 下落宝石红酒珠
    wineRippleT: -1,         // 0..1 木盆涟漪扩散
    ambientDripCooldown: 4.5,
    ledgerReadIdx: 0,
  };

  // 彻底隐藏悬浮八面体标记，地面星环严格近距（<= 2.6m）柔和渐显
  function setupProximityMarker(mk) {
    let ringMesh = null;
    if (mk && mk.group && mk.group.children) {
      for (let c = 0; c < mk.group.children.length; c++) {
        const ch = mk.group.children[c];
        if (!ch || !ch.geometry) continue;
        if (ch.geometry.type === 'OctahedronGeometry') {
          ch.visible = false;
        } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMesh = ch;
          ch.visible = false;
          ch.material.uniforms.uOpacity.value = 0;
        }
      }
    }
    return {
      mk,
      ringMesh,
      x: mk && mk.group ? mk.group.position.x : 0,
      z: mk && mk.group ? mk.group.position.z : 0,
    };
  }

  const portalMarkerEntries = markers.map((mk) => setupProximityMarker(mk));
  const interMarkers = [];
  function addInterMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    mk.group.position.set(x, 0, z);
    root.add(mk.group);
    const entry = setupProximityMarker(mk);
    interMarkers.push(entry);
    return entry;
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
          triggerAtmospherePulse({ color: 0xff8c38, intensity: 5.5, x: 2.0, y: 3.1, z: -2.6 });
          spawnBurst({ x: 2.0, y: 3.45, z: -4.45, colorHex: 0xffa73b, count: 32, spread: 0.7, speedY: 2.2, dirX: 0, dirZ: 0.6 });
          notify('两支沉寂已久的深窟火把轰然燃起！炽热暖光驱退贴地寒雾，背后珍藏格架上的古玻璃陈酿霎时流光溢彩！', 4600);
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

    // 1. 出口与微交互地面光环：玩家 > 2.6m 完全隐身，贴近 <= 2.6m 柔和渐显
    const updateProxEntry = (entry, phase) => {
      const dist = Math.hypot(px - entry.x, pz - entry.z);
      if (dist > 2.6) {
        if (entry.ringMesh) {
          entry.ringMesh.visible = false;
          entry.ringMesh.material.uniforms.uOpacity.value = 0;
        }
      } else {
        entry.mk.update(elapsed + phase);
        if (entry.ringMesh) {
          const fade = THREE.MathUtils.smoothstep(2.6 - dist, 0.0, 1.3);
          entry.ringMesh.visible = fade > 0.01;
          entry.ringMesh.material.uniforms.uOpacity.value *= fade;
        }
      }
    };
    for (let i = 0; i < portalMarkerEntries.length; i++) updateProxEntry(portalMarkerEntries[i], 0);
    for (let i = 0; i < interMarkers.length; i++) updateProxEntry(interMarkers[i], i * 0.65);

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
    crestMat.emissiveIntensity = 0.10 + proxSecret * 0.14 + sp * 0.24 + Math.sin(elapsed * 2.4) * 0.03;
    portalGlowMat.uniforms.uTime.value = elapsed;
    portalGlowMat.uniforms.uOpen.value = sp;
    portalGlowMat.uniforms.uProximity.value = proxSecret;
    secretPortalLight.intensity = 0.85 + proxSecret * 0.85 + sp * 4.4 + Math.sin(elapsed * 4.2) * 0.25;
    secretShaft.setState(0x38bdf8, 0.03 + proxSecret * 0.04 + sp * 0.28, elapsed);

    // 4. 创意亮点②：初代公爵碑文湿气蒸腾消散 + 古银鎏金冰蓝铭文逐段显影
    const targetReveal = state.steleDecoded ? 1.0 : 0.04;
    const targetFrost = state.steleDecoded ? 0.0 : 0.24;
    state.steleReveal += (targetReveal - state.steleReveal) * (1 - Math.exp(-clampDt * 0.95));
    state.steleFrost += (targetFrost - state.steleFrost) * (1 - Math.exp(-clampDt * 1.15));

    steleRuneMat.uniforms.uReveal.value = state.steleReveal;
    steleRuneMat.uniforms.uTime.value = elapsed;
    steleRuneMat.uniforms.uProximity.value = proxStele;
    steleFrostMat.uniforms.uOpacity.value = state.steleFrost;
    steleFrostMat.uniforms.uTime.value = elapsed;
    steleFrostMesh.visible = state.steleFrost > 0.012;
    steleRuneLight.intensity = 0.28 + state.steleReveal * 2.15 + proxStele * 0.42 + Math.sin(elapsed * 2.9) * 0.14;

    // 烘烤期间持续飘升细微白汽
    if (state.steleDecoded && state.steleFrost > 0.04 && Math.random() < clampDt * 12) {
      spawnBurst({ x: 3.8, y: 1.6 + Math.random() * 1.5, z: -2.75, colorHex: 0xdbeafe, count: 2, spread: 0.9, speedY: 1.1, dirX: 0, dirZ: 0.2 });
    }

    // 5. 5+1 支壁挂火把跳动火舌与真实点光源 + 驱散寒雾与穹顶暖漫反射联动
    const targetClear = state.deepTorchesLit ? 1.0 : 0.0;
    state.fogClearFactor += (targetClear - state.fogClearFactor) * (1 - Math.exp(-clampDt * 1.6));

    vaultRibMat.emissiveIntensity = 0.34 + state.fogClearFactor * 0.12;
    vaultTrimMat.emissiveIntensity = 0.36 + state.fogClearFactor * 0.12;

    // 古玻璃瓶身依靠清漆高光反射火把暖光，自发光严格 <= 0.04（杜绝霓虹蜡笔瓶）
    const glintBoost = 0.018 + state.fogClearFactor * 0.016;
    bottleMats[0].emissiveIntensity = glintBoost;
    bottleMats[1].emissiveIntensity = glintBoost + 0.003;
    bottleMats[2].emissiveIntensity = glintBoost + 0.002;
    bottleMats[3].emissiveIntensity = Math.min(0.04, glintBoost + 0.005);

    for (let i = 0; i < torches.length; i++) {
      const t = torches[i];
      t.power += (t.targetPower - t.power) * (1 - Math.exp(-clampDt * 3.5));
      const flicker = 0.88 + 0.12 * Math.sin(elapsed * 11.4 + t.phase) + 0.06 * Math.cos(elapsed * 17.8 + t.phase * 1.7);
      const eff = t.power * flicker;
      t.light.intensity = 3.25 * eff;
      t.haloMat.opacity = Math.min(0.76, 0.56 * eff);
      t.coalMat.emissiveIntensity = 0.08 + 0.95 * eff;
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

    const ventOp = 0.045 + env.sunFactor * 0.04 + env.nightFactor * 0.035 + env.lightningFlash * 0.22;
    ventGlowMat.uniforms.uOpacity.value = Math.min(0.90, 0.32 + env.sunFactor * 0.22 + env.lightningFlash * 0.55);
    ventGlowMat.uniforms.uTint.value.setHex(env.duskFactor > 0.4 ? 0xe0b484 : 0x88b4e8);
    ventShaft.setState(env.duskFactor > 0.4 ? 0xf2c088 : 0x9ec5f8, ventOp, elapsed);

    // 暗湿石面微光与远廊薄雾（透明度严格 <= 0.08，火把点亮后更清澈）
    puddleMat.uniforms.uTime.value = elapsed;
    puddleMat.uniforms.uWarmBoost.value = 0.42 + state.fogClearFactor * 0.58;
    puddleMat.uniforms.uSecretBoost.value = 0.18 + sp * 0.82 + proxSecret * 0.25;
    puddleMat.uniforms.uRain.value = env.rainIntensity || 0;

    const weatherFogFactor = 0.48 + (env.fogDensity || 0) * 0.36;
    const mistDensity = Math.max(0.12, weatherFogFactor * (1.0 - state.fogClearFactor * 0.68));
    groundMistMat.uniforms.uTime.value = elapsed;
    groundMistMat.uniforms.uDensity.value = mistDensity;
    groundMistMat.uniforms.uWarmth.value = state.fogClearFactor;
    mistSpriteMat.opacity = Math.min(0.08, Math.max(0.02, 0.075 * mistDensity));

    for (let i = 0; i < mistSprites.length; i++) {
      const m = mistSprites[i];
      m.sp.position.x = ((m.baseX + elapsed * m.speed + 16) % 32) - 16;
      m.sp.position.y = 0.34 + Math.sin(elapsed * 0.8 + m.phase) * 0.06 - state.fogClearFactor * 0.08;
    }

    // 8. 粒子更新：柔和漂浮微尘 + 火把火星 + 机关水汽/寒霜爆发
    const fArr = frostGeo.attributes.position.array;
    const windDrift = 0.12 + (env.windStrength || 0.2) * 0.22;
    for (let i = 0; i < frostCount; i++) {
      const ph = frostSeeds[i * 3];
      const spd = frostSeeds[i * 3 + 1];
      const isNearSec = frostSeeds[i * 3 + 2] > 0.5;
      const boost = isNearSec ? (1.0 + sp * 1.1 + proxSecret * 0.45) : 1.0;
      fArr[i * 3] += Math.sin(elapsed * 0.55 + ph) * clampDt * windDrift * boost;
      fArr[i * 3 + 1] += Math.cos(elapsed * 0.72 + ph * 1.3) * clampDt * spd * 0.42 * boost;
      if (fArr[i * 3 + 1] < 0.3) fArr[i * 3 + 1] = 4.9;
      if (fArr[i * 3 + 1] > 5.2) fArr[i * 3 + 1] = 0.45;
    }
    frostGeo.attributes.position.needsUpdate = true;
    frostMat.opacity = Math.min(0.42, 0.28 + sp * 0.10 + (1.0 - state.fogClearFactor) * 0.05);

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
 *  3. 深窖中远景实景视差层（z = -6.8 ~ -10.0）：暗青石廊地坪、深顶石盖、
 *     纵深剪影石墩拱肋与微光寒雾酒桶轮廓（完整留空视野展现 cellar_far.webp 吊灯与深廊）；
 *  4. 自定义 GLSL 深窖远廊轻薄寒雾幕 + 拱口/气窗轻盈体积光尘（H.createSunbeamDustMotes），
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
    color: 0x5c687c,
    map: wetFloorSpec ? cloneRepeatTex(wetFloorSpec.map, 7, 1.6, true) : null,
    bumpMap: cloneRepeatTex(cobbleBump, 7, 1.6, false),
    bumpScale: 0.018,
    roughnessMap: wetFloorSpec
      ? cloneRepeatTex(wetFloorSpec.roughnessMap, 7, 1.6, false)
      : cloneRepeatTex(cobbleRough, 7, 1.6, false),
    roughness: 0.66,
    metalness: 0.05,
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

      // 拱顶楔形雕石拱心石（替代尖刺落栅短齿，完整留空五跨远景视野）
      const apexKeystone = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.32, 0.34, REVEAL_DEPTH + 0.08)),
        revealStoneMat
      );
      apexKeystone.position.set(bay.cx, bay.apexY + 0.02, revealCenterZ);

      group.add(jambL, jambR, capL, capR, soffitMesh, thresh, apexKeystone);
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

  // 3c. 远廊中轴保持通透，完整呈现 cellar_far.webp 的纵深拱廊与远景魔晶吊灯，不叠加白色八面体遮挡件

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
      uMistColor: { value: new THREE.Color(0x365278) },
      uHighlightColor: { value: new THREE.Color(0x5b8bc0) },
      uOpacity: { value: 0.10 },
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
        float w1 = sin(vUv.x * 11.0 - uTime * 0.22) * cos(vUv.y * 4.5 + uTime * 0.14);
        float w2 = sin(vUv.x * 19.0 + uTime * 0.30 - vUv.y * 6.0);
        float swirl = 0.55 + 0.25 * w1 + 0.20 * w2;
        float lowBand = smoothstep(0.42, 0.03, vUv.y);
        float edgeX = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
        float rightGlow = smoothstep(0.45, 0.92, vUv.x) * (0.4 + 0.6 * smoothstep(0.45, 0.10, vUv.y));
        vec3 col = mix(uMistColor, uHighlightColor, rightGlow * 0.45);
        col += vec3(0.55, 0.72, 0.92) * uLightning * 0.32;
        float alpha = lowBand * edgeX * swirl * uOpacity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.18));
      }
    `,
  }));

  const depthMistPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(38, 4.2)), depthMistMat);
  depthMistPlane.position.set(0, 1.65, -10.15);
  group.add(depthMistPlane);

  // 远廊拱口轻盈浮尘（克制尺寸与透明度，杜绝遮挡远景石拱与酒桶）
  const moteDensity = isSoftware ? 0.55 : 0.85;
  const moteSpecs = [
    { x: -0.68, y: 2.6, z: -7.3, w: 3.2, h: 3.8, d: 2.2, count: 28, colors: [0x93c5fd, 0xdbeafe, 0xf5deb3], seed: 611 },
    { x: 4.70, y: 2.7, z: -7.4, w: 3.4, h: 4.0, d: 2.2, count: 32, colors: [0x7dd3fc, 0xbae6fd, 0xe2e8f0], seed: 641 },
    { x: 10.00, y: 2.6, z: -7.3, w: 3.2, h: 3.8, d: 2.2, count: 28, colors: [0x7dd3fc, 0x93c5fd, 0xe0f2fe], seed: 677 },
    { x: -2.15, y: 3.4, z: -4.25, w: 1.9, h: 3.8, d: 1.8, count: 24, colors: [0xcbd5e1, 0xbae6fd, 0xfef3c7], seed: 701 },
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
      size: 12,
      opacity: 0.36,
      speed: 0.18,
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

    // 5b. 深窖远廊薄寒雾幕色彩与流速更新
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.65);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    depthMistMat.uniforms.uTime.value = elapsed;
    depthMistMat.uniforms.uMistColor.value.copy(tmpCol);
    depthMistMat.uniforms.uOpacity.value = 0.08 + fog * 0.07 + night * 0.03;
    depthMistMat.uniforms.uLightning.value = lightning;

    // 5c. 远廊轻盈体积浮尘更新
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
 *     三跨粗犷厚重哥特石砌酒窖拱廊（H.createExtrudedGothicArch）+ 精工锻铁箍带与细铆钉 + 悬链，
 *     中央净空 10.6m 确保四机位零遮挡，摒弃僵硬黑帘与悬浮拉环；
 *  2. R3 中景拱窟立面精雕：
 *     - 后壁五跨透视拱门增补斜角哥特石拱框（H.createExtrudedGothicArch）；
 *     - 与主场景一体化石墩无缝协作（零叠撞壁肋/箍带），保留穹顶锁石铁环、高空抗拉系杆、
 *       4 座巨桶石托座及公爵石碑低矮石桩铁链护栏；
 *     - 可逆隐藏原场景粗糙方块青苔，替换为自然暗绿湿苔簇（零荧光色）；
 *  3. R4 全量接触阴影：
 *     - 摒弃重复水镜贴片（由 scenes/cellar.js 统一渲染柔和暗湿石面光泽）；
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
      color: 0x353e4c,
      bumpMap: ironBump,
      bumpScale: 0.014,
      roughness: 0.44,
      metalness: 0.80,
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

  // 双联前景石柱接缝加固：切角石芯 + 克制纤细中世纪锻铁抱箍与小六角铆钉 + 轻盈悬链
  const coupledPierXs = [-5.88, 5.88];
  const seamCoreGeo = tracker.geo(new THREE.BoxGeometry(0.24, 4.42, 0.76));
  const strapGeo = tracker.geo(new THREE.BoxGeometry(1.34, 0.058, 0.82));
  const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.017, 0.016, 6));
  rivetGeo.rotateX(Math.PI * 0.5);
  const ringHookGeo = tracker.geo(new THREE.TorusGeometry(0.082, 0.016, 8, 16));
  const capBlockGeo = tracker.geo(new THREE.BoxGeometry(1.44, 0.28, 0.86));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const core = new THREE.Mesh(seamCoreGeo, mats.ashlarDark);
    core.position.set(px, 2.21, frontArchZ);
    const cap = new THREE.Mesh(capBlockGeo, mats.ashlarTrim);
    cap.position.set(px, 4.46, frontArchZ);
    fgGroup.add(core, cap);

    // 两道克制比例的锻铁抱箍与小六角锤锻铆钉
    [1.32, 3.68].forEach((sy) => {
      const strap = new THREE.Mesh(strapGeo, mats.forgedIron);
      strap.position.set(px, sy, frontArchZ);
      fgGroup.add(strap);
      [-0.46, -0.16, 0.16, 0.46].forEach((rx) => {
        const rvF = new THREE.Mesh(rivetGeo, mats.pewterAccent);
        rvF.position.set(px + rx, sy, frontArchZ + 0.415);
        const rvB = new THREE.Mesh(rivetGeo, mats.pewterAccent);
        rvB.position.set(px + rx, sy, frontArchZ - 0.415);
        fgGroup.add(rvF, rvB);
      });
    });

    // 柱身小铸铁挂环 + 拱肩轻盈垂挂弧形铁链
    const hook = new THREE.Mesh(ringHookGeo, mats.forgedIron);
    hook.position.set(px, 3.05, frontArchZ - 0.43);
    fgGroup.add(hook);

    const sideSign = px < 0 ? 1 : -1;
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px + sideSign * 0.54, 6.28, frontArchZ - 0.36),
      new THREE.Vector3(px + sideSign * 1.15, 5.78, frontArchZ - 0.38),
      new THREE.Vector3(px + sideSign * 1.88, 6.10, frontArchZ - 0.36),
    ]);
    const chainMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(chainCurve, 16, 0.015, 6, false)),
      mats.forgedIron
    );
    fgGroup.add(chainMesh);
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

  // 2b. 穹顶中脊雕花锁石铁环与拱间高空抗拉系杆（主石墩由 scenes/cellar.js 一体化精雕，零重复叠撞件）
  const vaultBossRingGeo = tracker.geo(new THREE.TorusGeometry(0.38, 0.065, 8, 16));
  const tieRodGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 5.2, 6));
  tieRodGeo.rotateZ(Math.PI * 0.5);

  for (let i = 0; i < ARCH_PIER_XS.length; i++) {
    const ax = ARCH_PIER_XS[i];

    // 穹顶中脊雕花锁石铁环（z = -0.75, y = 8.02）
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
  // 3. R4 全景接地接触阴影贴片（H.createContactShadowDecal）：全量覆盖，零悬浮感
  //    （地坪潮湿光泽已统一交由 scenes/cellar.js 轻薄暗石湿痕渲染，零双层水镜）
  // =========================================================================

  // 3a. 全部 6 根后壁主石墩底部
  for (let i = 0; i < ARCH_PIER_XS.length; i++) {
    addContactShadow(ARCH_PIER_XS[i], -5.32, 1.95, 1.92, 0.52, { shape: 'rect', y: 0.009 });
  }

  // 3b. 4 座下排百年橡木巨桶石托座 + 各座前端滴酒木盆
  for (let i = 0; i < lowerBarrels.length; i++) {
    const lb = lowerBarrels[i];
    addContactShadow(lb.x, lb.z, 2.25 * lb.s, 2.15 * lb.s, 0.52, { shape: 'rect', y: 0.009, rotY: lb.ry });
    const tubX = lb.x + Math.sin(lb.ry) * 1.24 * lb.s;
    const tubZ = lb.z + Math.cos(lb.ry) * 1.24 * lb.s;
    addContactShadow(tubX, tubZ, 0.88 * lb.s, 0.88 * lb.s, 0.44, { shape: 'oval', y: 0.01 });
  }

  // 3c. 2 座立式苹果白兰地小木桶
  addContactShadow(-12.5, -3.15, 1.22, 1.22, 0.48);
  addContactShadow(8.6, -4.05, 1.22, 1.22, 0.48);

  // 3d. 4 座高大储酒格架底部（严密对齐无穿模新布局）
  [
    { x: -12.65, z: -5.18, w: 1.75 },
    { x: -6.30, z: -5.20, w: 1.75 },
    { x: 0.15, z: -5.22, w: 2.24 },
    { x: 9.75, z: -5.20, w: 2.24 },
  ].forEach((rk) => {
    addContactShadow(rk.x, rk.z, rk.w, 1.05, 0.50, { shape: 'rect', y: 0.009 });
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
  // 4. 零 GC 帧更新（纯静态精雕建筑与阴影层，保持轻量稳定）
  // =========================================================================
  function update() {}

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
 *  2. 地下拱窟专属锻铁壁灯托架（贴合石墩零阻挡巨桶）+ 品酒台精工黄铜防风灯，
 *     全三层合计仅新增 2 盏 PointLight（isSoftware 严格为 0），营造温暖沉静的酒窖氛围；
 *  3. 英雄级品酒验货台（车削 LatheGeometry 宝瓶桌腿 + 斜角木台面 + 写实半透琉璃酒瓶、水晶醒酒器、
 *     银质品酒杯、铜制取酒虹吸管、火漆印章与软木塞篮）+ 中景橡木试酒小桶台；
 *  4. 老管家私藏年份账簿与试酒手记台（H.createDetailedBookstack + 铜烛台）；
 *  5. 潮湿幽苔、锻铁支架锚固的年份铜牌、碎石与软木塞散落细节 + 细微浮尘；
 *  6. 2 处原著感 [E] 微交互（隐藏悬浮八面体标记，地面星环严格 2.6m 距渐显）。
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
      color: 0x6ea8c8,
      emissive: new THREE.Color(0x16425b),
      emissiveIntensity: 0.08,
      roughness: 0.06,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.84,
    })),
    glassRuby: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x4e1020,
      emissive: new THREE.Color(0x28060e),
      emissiveIntensity: 0.04,
      roughness: 0.07,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.88,
    })),
    glassAmber: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x6e3b12,
      emissive: new THREE.Color(0x301706),
      emissiveIntensity: 0.04,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.86,
    })),
    crystalClear: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdfeaf5,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.56,
    })),
    lanternAmberGlass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffdf9e,
      emissive: new THREE.Color(0xff9b38),
      emissiveIntensity: 1.25,
      roughness: 0.24,
      metalness: 0.05,
      transparent: true,
      opacity: 0.86,
    })),
    candleWax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4ead2,
      roughness: 0.60,
    })),
  };

  // =========================================================================
  // 1. R5-① 地下拱窟专属锻铁壁灯托架（完全取代违和室外路灯柱，100% 释放橡木巨桶视野）
  //    全三层 PointLight 严格总预算：!isSoftware 时为 2（1 盏石墩壁灯 + 1 盏桌面黄铜防风灯），isSoftware 为 0！
  // =========================================================================
  const sconceBracketCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.14, 0.02),
    new THREE.Vector3(0, 0.19, 0.16),
    new THREE.Vector3(0, 0.17, 0.34),
    new THREE.Vector3(0, 0.10, 0.42),
  ]);
  const sconceScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.18, 0.03),
    new THREE.Vector3(0, -0.14, 0.14),
    new THREE.Vector3(0, 0.02, 0.24),
    new THREE.Vector3(0, 0.15, 0.30),
  ]);
  const sconceArmGeo = tracker.geo(new THREE.TubeGeometry(sconceBracketCurve, 14, 0.018, 7, false));
  const sconceScrollGeo = tracker.geo(new THREE.TubeGeometry(sconceScrollCurve, 12, 0.013, 6, false));
  const sconceBackGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.48, 0.04));
  const sconceRoofGeo = tracker.geo(new THREE.ConeGeometry(0.17, 0.15, 6));
  const sconceBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.07, 0.08, 6));
  const sconceGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.125, 0.095, 0.28, 6));
  const sconceStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.30, 5));

  const wallSconces = [];
  function createPierWallSconce({ x, y, z, rotY = 0, withLight = false, phase = 0 }) {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;

    const plate = new THREE.Mesh(sconceBackGeo, mats.wroughtIron);
    const arm = new THREE.Mesh(sconceArmGeo, mats.wroughtIron);
    const scroll = new THREE.Mesh(sconceScrollGeo, mats.wroughtIron);
    sg.add(plate, arm, scroll);

    // 悬吊式六角锻铁笼灯（精准呼应 cellar_far.webp 拱柱暖黄壁灯美学）
    const lanternG = new THREE.Group();
    lanternG.position.set(0, -0.08, 0.42);
    const hook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.008, 6, 12)), mats.wroughtIron);
    hook.position.y = 0.18;
    const roof = new THREE.Mesh(sconceRoofGeo, mats.wroughtIron);
    roof.position.y = 0.10;
    const glass = new THREE.Mesh(sconceGlassGeo, mats.lanternAmberGlass);
    glass.position.y = -0.10;
    const base = new THREE.Mesh(sconceBaseGeo, mats.wroughtIron);
    base.position.y = -0.27;
    lanternG.add(hook, roof, glass, base);

    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const strut = new THREE.Mesh(sconceStrutGeo, mats.wroughtIron);
      strut.position.set(Math.cos(a) * 0.122, -0.10, Math.sin(a) * 0.122);
      lanternG.add(strut);
    }

    const glowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffb35c,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glow = new THREE.Sprite(glowMat);
    glow.position.y = -0.10;
    glow.scale.set(0.76, 0.82, 1);
    lanternG.add(glow);

    let ptLight = null;
    if (withLight) {
      ptLight = new THREE.PointLight(0xffb45c, 1.85, 10.5, 1.65);
      ptLight.position.set(0, -0.10, 0.12);
      lanternG.add(ptLight);
    }

    sg.add(lanternG);
    group.add(sg);
    wallSconces.push({ lanternG, glowMat, ptLight, phase });
  }

  // 壁灯 #1：安置于中左石墩 Pier 2 上段正面（高过叠桶顶沿，零遮挡巨桶，PointLight #1/2）
  createPierWallSconce({ x: -3.4, y: 4.04, z: -4.83, rotY: 0, withLight: !isSoftware, phase: 0.4 });
  // 壁灯 #2：安置于东侧石墩 Pier 4 左侧石面，斜映初代公爵石碑与管家手记台（0 PointLight）
  createPierWallSconce({ x: 6.90, y: 2.90, z: -5.22, rotY: -Math.PI * 0.5, withLight: false, phase: 2.1 });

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

  // 精工车削宝瓶形实木桌腿（LatheGeometry）与斜角边木桌面
  function buildTurnedLegGeo(legH) {
    const pts = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.044, 0.0),
      new THREE.Vector2(0.046, 0.05),
      new THREE.Vector2(0.032, 0.085),
      new THREE.Vector2(0.028, legH * 0.24),
      new THREE.Vector2(0.042, legH * 0.30),
      new THREE.Vector2(0.030, legH * 0.36),
      new THREE.Vector2(0.035, legH * 0.48),
      new THREE.Vector2(0.054, legH * 0.64),
      new THREE.Vector2(0.048, legH * 0.76),
      new THREE.Vector2(0.034, legH * 0.83),
      new THREE.Vector2(0.048, legH * 0.88),
      new THREE.Vector2(0.048, legH),
      new THREE.Vector2(0.002, legH),
    ];
    return tracker.geo(new THREE.LatheGeometry(pts, 14));
  }

  function createCellarOakTable({ width = 1.68, depth = 0.66, height = 0.86 } = {}) {
    const tg = new THREE.Group();

    // 斜角收边厚橡木桌面（上沿倒角盖板 + 实木芯板 + 下缩线脚裙边）
    const topUpper = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.04, 0.032, depth - 0.04)),
      mats.darkOak
    );
    topUpper.position.y = height - 0.016;
    topUpper.castShadow = true;
    topUpper.receiveShadow = true;

    const topMain = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width, 0.038, depth)),
      mats.darkOak
    );
    topMain.position.y = height - 0.046;
    topMain.castShadow = true;
    topMain.receiveShadow = true;

    const topBevelUnder = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.06, 0.024, depth - 0.06)),
      mats.oakTrim
    );
    topBevelUnder.position.y = height - 0.075;

    const apron = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.18, 0.095, depth - 0.16)),
      mats.oakTrim
    );
    apron.position.y = height - 0.132;

    const shelf = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.24, 0.036, depth - 0.20)),
      mats.oakTrim
    );
    shelf.position.y = 0.23;

    // 底部纵横木拉撑
    const railLongGeo = tracker.geo(new THREE.BoxGeometry(width - 0.24, 0.038, 0.038));
    const railShortGeo = tracker.geo(new THREE.BoxGeometry(0.038, 0.038, depth - 0.22));
    const lx = width * 0.5 - 0.12;
    const lz = depth * 0.5 - 0.11;
    [-lz, lz].forEach((rz) => {
      const rL = new THREE.Mesh(railLongGeo, mats.darkOak);
      rL.position.set(0, 0.21, rz);
      tg.add(rL);
    });
    [-lx, lx].forEach((rx) => {
      const rS = new THREE.Mesh(railShortGeo, mats.darkOak);
      rS.position.set(rx, 0.21, 0);
      tg.add(rS);
    });

    tg.add(topUpper, topMain, topBevelUnder, apron, shelf);

    const legH = height - 0.082;
    const turnedLegGeo = buildTurnedLegGeo(legH);
    const ferruleGeo = tracker.geo(new THREE.CylinderGeometry(0.047, 0.048, 0.055, 12));
    const cornerBraceGeo = tracker.geo(new THREE.BoxGeometry(0.088, 0.042, 0.088));
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(turnedLegGeo, mats.darkOak);
      leg.position.set(x, 0, z);
      leg.castShadow = true;
      const shoe = new THREE.Mesh(ferruleGeo, mats.wroughtIron);
      shoe.position.set(x, 0.028, z);
      const brace = new THREE.Mesh(cornerBraceGeo, mats.wroughtIron);
      brace.position.set(x, height - 0.048, z);
      tg.add(leg, shoe, brace);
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

  // 2A. 英雄级品酒验货台（略微左移至 -2.85, 0, 2.96 留出中央主角宽敞呼吸空间 + [E] #1）
  const tastingTable = createCellarOakTable({ width: 1.68, depth: 0.66, height: 0.86 });
  tastingTable.group.position.set(-2.85, 0, 2.96);
  tastingTable.group.rotation.y = 0.08;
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

  // 橡木软木塞篮（内盛多枚软木塞）+ 右后角精工黄铜桌面防风油灯（PointLight #2/2）
  const basketG = new THREE.Group();
  basketG.position.set(0.58, tY, 0.13);
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.108, 0.105, 14, 1, true)), mats.oakTrim);
  basketRim.position.y = 0.052;
  const basketBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.108, 0.108, 0.018, 14)), mats.darkOak);
  basketBot.position.y = 0.009;
  const basketHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.008, 6, 16)), mats.wroughtIron);
  basketHoop.rotation.x = Math.PI * 0.5;
  basketHoop.position.y = 0.102;
  basketG.add(basketRim, basketBot, basketHoop);
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.015, 0.044, 8));
  for (let c = 0; c < 9; c++) {
    const ang = (c / 9) * Math.PI * 2;
    const rad = c === 0 ? 0 : 0.044 + (c % 2) * 0.028;
    const ck = new THREE.Mesh(corkGeo, mats.cork);
    ck.position.set(Math.cos(ang) * rad, 0.048 + (c % 3) * 0.015, Math.sin(ang) * rad);
    ck.rotation.set(0.4 + c * 0.5, ang, 0.8 + c * 0.3);
    basketG.add(ck);
  }
  basketG.add(H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.36, y: 0.004 }));
  tastingTable.group.add(basketG);

  // 精工暖光黄铜桌面防风油灯（替代室外路灯，温润照亮品酒台瓶身与酒杯，PointLight #2/2）
  const tableLampG = new THREE.Group();
  tableLampG.position.set(0.62, tY, -0.14);
  const lampBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.086, 0.0),
    new THREE.Vector2(0.092, 0.022),
    new THREE.Vector2(0.074, 0.056),
    new THREE.Vector2(0.082, 0.088),
    new THREE.Vector2(0.062, 0.112),
    new THREE.Vector2(0.054, 0.124),
  ], 16));
  const lampChimneyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.048, 0.120),
    new THREE.Vector2(0.072, 0.185),
    new THREE.Vector2(0.064, 0.270),
    new THREE.Vector2(0.046, 0.335),
    new THREE.Vector2(0.050, 0.352),
  ], 16));
  const lampCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.068, 0.348),
    new THREE.Vector2(0.052, 0.382),
    new THREE.Vector2(0.028, 0.402),
    new THREE.Vector2(0.002, 0.412),
  ], 14));
  const lampBase = new THREE.Mesh(lampBaseGeo, mats.antiqueBrass);
  const lampChimney = new THREE.Mesh(lampChimneyGeo, mats.crystalClear);
  const lampCap = new THREE.Mesh(lampCapGeo, mats.antiqueBrass);
  const lampRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.006, 6, 12)), mats.antiqueBrass);
  lampRing.position.y = 0.432;
  tableLampG.add(lampBase, lampChimney, lampCap, lampRing);

  const guardRodGeo = tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.245, 5));
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rod = new THREE.Mesh(guardRodGeo, mats.antiqueBrass);
    rod.position.set(Math.cos(a) * 0.076, 0.232, Math.sin(a) * 0.076);
    tableLampG.add(rod);
  }
  const lampFlame = createSoftCandleFlame(new THREE.Vector3(0, 0.155, 0), 2.3);
  tableLampG.add(lampFlame);
  tableLampG.add(H.createContactShadowDecal(tracker, { w: 0.24, d: 0.24, opacity: 0.38, y: 0.004 }));

  let tableLampLight = null;
  if (!isSoftware) {
    tableLampLight = new THREE.PointLight(0xffbd6b, 1.48, 7.0, 1.75);
    tableLampLight.position.set(0, 0.24, 0.04);
    tableLampG.add(tableLampLight);
  }
  tastingTable.group.add(tableLampG);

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

  // 4b. 巨型橡木桶年份铜牌（3 处：通过实心锻铁支架与马鞍抱箍牢牢铆接于桶前铁箍顶沿，零悬浮！）
  const plaqueGeo = tracker.geo(new THREE.BoxGeometry(0.74, 0.23, 0.030));
  const plaqueFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.70, 0.20));
  const bracketPostGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.22, 0.032));
  const bracketFootGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.036, 0.14));
  const bracketRivetGeo = tracker.geo(new THREE.SphereGeometry(0.012, 6, 6));
  [
    { x: -10.59, y: 1.95, z: -3.13, ry: 0.12, title: '1184 · 霜果陈酿', sub: 'Vesteria Reserve' },
    { x: -4.80, y: 2.09, z: -2.55, ry: 0.0, title: '1191 · 琥珀白兰地', sub: 'Cellar Vault IV' },
    { x: -2.12, y: 1.91, z: -3.17, ry: -0.08, title: '1198 · 生辰冰酒', sub: 'Frost Vintage' },
  ].forEach((pq) => {
    const pg = new THREE.Group();
    pg.position.set(pq.x, pq.y, pq.z);
    pg.rotation.y = pq.ry;

    // 铜牌本体与铭文面板
    const frame = new THREE.Mesh(plaqueGeo, mats.antiqueBrass);
    pg.add(frame);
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
    face.position.z = 0.017;
    pg.add(face);

    // 两侧锻铁支脚、抱箍卡座与黄铜铆钉（直接向下铆接至橡木桶前铁箍）
    [-0.24, 0.24].forEach((bx) => {
      const post = new THREE.Mesh(bracketPostGeo, mats.wroughtIron);
      post.position.set(bx, -0.14, -0.022);
      const foot = new THREE.Mesh(bracketFootGeo, mats.wroughtIron);
      foot.position.set(bx, -0.235, -0.068);
      const rvTop = new THREE.Mesh(bracketRivetGeo, mats.antiqueBrass);
      rvTop.position.set(bx, -0.05, 0.016);
      const rvBot = new THREE.Mesh(bracketRivetGeo, mats.antiqueBrass);
      rvBot.position.set(bx, -0.215, -0.04);
      pg.add(post, foot, rvTop, rvBot);
    });
    // 背部横连锻铁筋条
    const crossBar = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.56, 0.032, 0.022)),
      mats.wroughtIron
    );
    crossBar.position.set(0, -0.14, -0.026);
    pg.add(crossBar);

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
      [-3.55, 2.55], [-3.22, 2.48], [-2.42, 2.52], [-2.14, 2.62], [-2.75, 3.36],
      [-5.35, -2.05], [-4.42, -2.18], [-4.95, -2.42], [-4.25, -2.55],
      [0.82, -2.24], [1.46, -2.35], [1.28, -2.18],
      [6.55, -2.15], [7.42, -2.18], [-8.25, -2.12], [-9.22, -2.24],
      [-3.88, 2.56], [-1.98, 2.44],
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
  // 5. R7 地窖柔和微尘（细微暖光/灰尘光粒，彻底告别刺眼大雪花光斑）
  // =========================================================================
  const moteDensity = isSoftware ? 0.55 : 0.85;
  const dustSpecs = [
    { x: -2.85, y: 1.75, z: 2.35, w: 2.6, h: 2.6, d: 2.0, count: 24, colors: [0xffe4b5, 0xf5deb3, 0xe2e8f0], seed: 809 },
    { x: 5.85, y: 2.15, z: -2.45, w: 3.0, h: 3.2, d: 2.2, count: 26, colors: [0xf5deb3, 0xcbd5e1, 0xbae6fd], seed: 827 },
    { x: 0.10, y: 1.65, z: 0.45, w: 4.0, h: 2.4, d: 2.8, count: 24, colors: [0xffe4b5, 0xe2e8f0, 0xf8fafc], seed: 853 },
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
      size: 11,
      opacity: 0.34,
      speed: 0.18,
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
      x: -2.85,
      z: 1.92,
      radius: 1.55,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = ICE_WINE_NOTES[state.iceWineIdx % ICE_WINE_NOTES.length];
        state.iceWineIdx += 1;
        state.iceWinePulse = 1.0;
        if (api && typeof api.playSfx === 'function') api.playSfx('crystal');
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: -2.85, y: 1.25, z: 2.96 });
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

  // 隐藏所有悬浮八面体标记，地面星环仅在玩家靠近 <= 2.6m 时柔和渐显
  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    let ringMesh = null;
    for (let c = 0; c < mk.group.children.length; c++) {
      const ch = mk.group.children[c];
      if (!ch || !ch.geometry) continue;
      if (ch.geometry.type === 'OctahedronGeometry') {
        ch.visible = false;
      } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ringMesh = ch;
        ch.visible = false;
        ch.material.uniforms.uOpacity.value = 0;
      }
    }
    group.add(mk.group);
    interactMarkers.push({ mk, ringMesh, x: d.x, z: d.z });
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

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || cellarEnv;
    const px = typeof e.playerX === 'number' ? e.playerX : 0;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : 0.6;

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

    // 7b. 石墩锻铁壁灯与桌面黄铜防风油灯微光呼吸
    for (let i = 0; i < wallSconces.length; i++) {
      const ws = wallSconces[i];
      const flicker = 0.92 + 0.08 * Math.sin(elapsed * 6.4 + ws.phase) + 0.04 * Math.cos(elapsed * 11.2 + ws.phase);
      ws.lanternG.rotation.z = Math.sin(elapsed * 0.9 + ws.phase) * 0.014;
      ws.glowMat.opacity = 0.25 * flicker;
      if (ws.ptLight) ws.ptLight.intensity = 1.85 * flicker;
    }
    if (tableLampLight) {
      const lf = 0.92 + 0.08 * Math.sin(elapsed * 8.4 + 1.7);
      tableLampLight.intensity = 1.48 * lf;
    }

    // 7c. 石缝幽苔微摆
    for (let i = 0; i < mossClusters.length; i++) {
      mossClusters[i].sway(elapsed + i * 0.7, 0.25);
    }

    // 7d. 体积光尘、子组件动画与近距渐显地面星环更新（玩家 > 2.6m 完全隐藏）
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = Math.hypot(px - im.x, pz - im.z);
      if (dist > 2.6) {
        if (im.ringMesh) {
          im.ringMesh.visible = false;
          im.ringMesh.material.uniforms.uOpacity.value = 0;
        }
      } else {
        im.mk.update(elapsed + i * 0.9);
        if (im.ringMesh) {
          const fade = THREE.MathUtils.smoothstep(2.6 - dist, 0.0, 1.3);
          im.ringMesh.visible = fade > 0.01;
          im.ringMesh.material.uniforms.uOpacity.value *= fade;
        }
      }
    }

    // 7e. 两处新增 [E] 互动柔光脉动衰减
    if (state.iceWinePulse > 0.001) {
      state.iceWinePulse = Math.max(0, state.iceWinePulse - safeDt * 0.72);
      const p = Math.sin(state.iceWinePulse * Math.PI);
      iceWineAuraMat.opacity = 0.12 + p * 0.45;
      const sc = 0.85 + p * 0.52;
      iceWineAura.scale.set(sc, sc * 1.15, 1);
      mats.glassIceWine.emissiveIntensity = 0.08 + p * 0.48;
    } else {
      iceWineAuraMat.opacity = 0.10 + 0.03 * Math.sin(elapsed * 2.4);
      mats.glassIceWine.emissiveIntensity = 0.08;
    }

    if (state.butlerPulse > 0.001) {
      state.butlerPulse = Math.max(0, state.butlerPulse - safeDt * 0.72);
      const p = Math.sin(state.butlerPulse * Math.PI);
      butlerGlowMat.opacity = p * 0.42;
      const sc = 1.10 + (1.0 - state.butlerPulse) * 0.36;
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
