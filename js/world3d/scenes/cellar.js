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

export const SCENE_META = {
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
export function buildScene(THREE, ctx) {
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
