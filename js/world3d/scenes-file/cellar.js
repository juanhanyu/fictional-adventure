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
  leafType: null, // 局部火把已有精细 emberPoints，严禁全屏前景漂浮巨大糊状火星粒子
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

/** 百年酒桶前盖：木板拼缝 + 六瓣冰莲与提瓦特风焦灼花体印文 */
function createBarrelHeadTexture(THREE, tracker, helpers = null) {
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

  // 下半部提瓦特风焦灼花体烙印 + 几何双弧收尾（零中英文/数字）
  if (typeof helpers?.drawFantasyScript === 'function') {
    helpers.drawFantasyScript(ctx, 256, 306, 246, {
      size: 26,
      color: 'rgba(26, 12, 5, 0.84)',
      accentColor: 'rgba(26, 12, 5, 0.84)',
      align: 'center',
      seed: 51931,
      density: 0.74,
      weight: 3.1,
      withFlourish: true,
    });
    helpers.drawFantasyScript(ctx, 256, 344, 198, {
      size: 16,
      color: 'rgba(34, 16, 7, 0.78)',
      accentColor: 'rgba(34, 16, 7, 0.78)',
      align: 'center',
      seed: 51977,
      density: 0.68,
      weight: 2.1,
      withFlourish: false,
    });
  } else {
    ctx.strokeStyle = 'rgba(28, 14, 6, 0.78)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(148, 304);
    ctx.quadraticCurveTo(256, 332, 364, 304);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(28, 14, 6, 0.62)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(174, 368);
  ctx.quadraticCurveTo(256, 386, 338, 368);
  ctx.stroke();
  ctx.fillStyle = 'rgba(28, 14, 6, 0.78)';
  [222, 256, 290].forEach((dx, di) => {
    const r = di === 1 ? 6 : 4;
    const dy = di === 1 ? 378 : 373;
    ctx.beginPath();
    ctx.moveTo(dx, dy - r);
    ctx.lineTo(dx + r, dy);
    ctx.lineTo(dx, dy + r);
    ctx.lineTo(dx - r, dy);
    ctx.closePath();
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 初代公爵石碑专属冷青灰玄武岩/风化花岗岩高精 PBR 贴图组（杜绝死黑双乘吃光，清晰呈现石粒与凿纹） */
function createSteleBasaltTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, bumpMap: null, roughnessMap: null };
  }
  const sz = 512;
  const colC = document.createElement('canvas');
  colC.width = sz; colC.height = sz;
  const ctx = colC.getContext('2d');

  const bumpC = document.createElement('canvas');
  bumpC.width = sz; bumpC.height = sz;
  const bCtx = bumpC.getContext('2d');

  const roughC = document.createElement('canvas');
  roughC.width = sz; roughC.height = sz;
  const rCtx = roughC.getContext('2d');

  if (!ctx || !bCtx || !rCtx) return { map: null, bumpMap: null, roughnessMap: null };
  const rng = makeRng(62041);

  // 中性偏亮冷灰玄武岩调制底图（高均值避免二次拉黑 material.color，让 0x465264 原汁原味受光！）
  ctx.fillStyle = '#dde3ec';
  ctx.fillRect(0, 0, sz, sz);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, sz, sz);
  rCtx.fillStyle = '#b0b0b0';
  rCtx.fillRect(0, 0, sz, sz);

  // 大尺度风化花岗岩云斑与矿物色块
  for (let i = 0; i < 64; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 24 + rng() * 56;
    const dark = rng() > 0.48;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, dark ? 'rgba(148, 160, 178, 0.24)' : 'rgba(245, 249, 255, 0.20)');
    g.addColorStop(1, 'rgba(200, 210, 224, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sz, sz);

    const bg = bCtx.createRadialGradient(x, y, 2, x, y, r);
    bg.addColorStop(0, dark ? 'rgba(84, 84, 84, 0.26)' : 'rgba(176, 176, 176, 0.26)');
    bg.addColorStop(1, 'rgba(128, 128, 128, 0)');
    bCtx.fillStyle = bg;
    bCtx.fillRect(0, 0, sz, sz);

    const rg = rCtx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, dark ? 'rgba(218, 218, 218, 0.30)' : 'rgba(128, 128, 128, 0.26)');
    rg.addColorStop(1, 'rgba(176, 176, 176, 0)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(0, 0, sz, sz);
  }

  // 水平规整石工细凿纹与微细横向砌石接缝
  const courses = 6;
  for (let c = 1; c < courses; c++) {
    const sy = Math.round((c / courses) * sz);
    ctx.fillStyle = 'rgba(110, 122, 138, 0.30)';
    ctx.fillRect(0, sy - 1, sz, 2.2);
    ctx.fillStyle = 'rgba(246, 250, 255, 0.16)';
    ctx.fillRect(0, sy + 1.5, sz, 1.5);
    bCtx.fillStyle = 'rgba(42, 42, 42, 0.55)';
    bCtx.fillRect(0, sy - 1.5, sz, 3.0);
    rCtx.fillStyle = 'rgba(235, 235, 235, 0.55)';
    rCtx.fillRect(0, sy - 1.5, sz, 3.0);
  }

  // 细密玄武岩石英/长石晶粒与凿点肌理（强化微颗粒凹凸与粗糙度对比，2× 特写亦清晰立体不光滑）
  for (let i = 0; i < 2200; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const w = 1.0 + rng() * 2.6;
    const h = 0.9 + rng() * 2.2;
    const roll = rng();
    if (roll < 0.42) {
      // 深暗风化微孔（低凹 bump + 高哑光粗糙度）
      ctx.fillStyle = 'rgba(116, 128, 148, 0.25)';
      bCtx.fillStyle = 'rgba(42, 42, 42, 0.44)';
      rCtx.fillStyle = 'rgba(242, 242, 242, 0.42)';
    } else if (roll < 0.78) {
      // 凸起玄武岩石粒棱点（高凸 bump + 中高粗糙度）
      ctx.fillStyle = 'rgba(248, 252, 255, 0.24)';
      bCtx.fillStyle = 'rgba(216, 216, 216, 0.42)';
      rCtx.fillStyle = 'rgba(148, 148, 148, 0.34)';
    } else {
      // 细微玄武岩云母/石英亮晶粒（强凹凸 + 低粗糙度微星点反光，拉大粗糙度对比度）
      ctx.fillStyle = 'rgba(236, 244, 255, 0.32)';
      bCtx.fillStyle = 'rgba(232, 232, 232, 0.46)';
      rCtx.fillStyle = 'rgba(66, 66, 66, 0.48)';
    }
    ctx.fillRect(px, py, w, h);
    bCtx.fillRect(px, py, w, h);
    rCtx.fillRect(px, py, w, h);
  }

  // 极淡岁月风化细裂纹
  ctx.strokeStyle = 'rgba(112, 124, 142, 0.24)';
  bCtx.strokeStyle = 'rgba(54, 54, 54, 0.48)';
  ctx.lineWidth = 1.3;
  bCtx.lineWidth = 1.8;
  for (let v = 0; v < 5; v++) {
    let vx = rng() * sz;
    let vy = rng() * sz;
    ctx.beginPath();
    bCtx.beginPath();
    ctx.moveTo(vx, vy);
    bCtx.moveTo(vx, vy);
    for (let s = 0; s < 6; s++) {
      vx += (rng() - 0.5) * 34;
      vy += 12 + rng() * 26;
      ctx.lineTo(vx, vy);
      bCtx.lineTo(vx, vy);
    }
    ctx.stroke();
    bCtx.stroke();
  }

  const mapTex = new THREE.CanvasTexture(colC);
  mapTex.wrapS = THREE.RepeatWrapping;
  mapTex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = 4;
  mapTex.needsUpdate = true;

  const bumpTex = new THREE.CanvasTexture(bumpC);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.anisotropy = 4;
  bumpTex.needsUpdate = true;

  const roughTex = new THREE.CanvasTexture(roughC);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.anisotropy = 4;
  roughTex.needsUpdate = true;

  return {
    map: tracker.tex(mapTex),
    bumpMap: tracker.tex(bumpTex),
    roughnessMap: tracker.tex(roughTex),
  };
}

/** 初代公爵封印碑文：暗石阴刻凹槽浮雕 + 提瓦特古体古金/冰银篆纹（零中英文/数字） */
function createSteleInscriptionTexture(THREE, tracker, helpers = null) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const w = 512;
  const h = 768;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);

  // 阴刻辅助函数：先绘左上暗石刻槽阴影，再偏移绘右下受光微雕棱线，呈现真实凹刻浮雕感
  const strokeCarved = (drawPath, lineW, mainCol) => {
    ctx.save();
    ctx.translate(-1.6, -1.6);
    ctx.strokeStyle = 'rgba(10, 14, 22, 0.85)';
    ctx.lineWidth = lineW + 1.4;
    drawPath();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(1.2, 1.2);
    ctx.strokeStyle = mainCol;
    ctx.lineWidth = lineW;
    drawPath();
    ctx.stroke();
    ctx.restore();
  };

  // 内凹精细暗金刻槽内框线（实体 3D 倒角石框在外部，内部仅留细腻阴刻装饰细线）
  strokeCarved(() => {
    ctx.beginPath();
    ctx.rect(28, 28, w - 56, h - 56);
  }, 2.4, 'rgba(182, 152, 92, 0.72)');
  strokeCarved(() => {
    ctx.beginPath();
    ctx.rect(40, 40, w - 80, h - 80);
  }, 1.4, 'rgba(130, 158, 186, 0.56)');

  // 四角阴刻小菱花结
  const corners = [
    [52, 52], [w - 52, 52], [52, h - 52], [w - 52, h - 52],
  ];
  corners.forEach(([cx, cy]) => {
    strokeCarved(() => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 11);
      ctx.lineTo(cx + 11, cy);
      ctx.lineTo(cx, cy + 11);
      ctx.lineTo(cx - 11, cy);
      ctx.closePath();
    }, 1.8, 'rgba(196, 164, 98, 0.72)');
  });

  // 顶部初代公爵阴刻六瓣冰莲盾徽（克制锐利石雕凹刻线，严禁发亮大光斑）
  ctx.save();
  ctx.translate(w * 0.5, 134);
  strokeCarved(() => {
    ctx.beginPath();
    ctx.moveTo(0, -54);
    ctx.lineTo(42, -22);
    ctx.lineTo(34, 24);
    ctx.lineTo(0, 54);
    ctx.lineTo(-34, 24);
    ctx.lineTo(-42, -22);
    ctx.closePath();
  }, 2.8, 'rgba(206, 174, 104, 0.82)');

  strokeCarved(() => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const rx = (x, y) => x * ca - y * sa;
      const ry = (x, y) => x * sa + y * ca;
      ctx.moveTo(rx(0, -6), ry(0, -6));
      ctx.quadraticCurveTo(rx(12, -23), ry(12, -23), rx(0, -38), ry(0, -38));
      ctx.quadraticCurveTo(rx(-12, -23), ry(-12, -23), rx(0, -6), ry(0, -6));
    }
  }, 2.4, 'rgba(164, 198, 224, 0.78)');
  ctx.restore();

  // 分隔阴刻符文带
  const drawRuneDivider = (y) => {
    strokeCarved(() => {
      ctx.beginPath();
      ctx.moveTo(68, y);
      ctx.lineTo(w - 68, y);
    }, 1.8, 'rgba(136, 174, 206, 0.65)');
    for (let x = 104; x <= w - 104; x += 62) {
      ctx.fillStyle = 'rgba(12, 16, 24, 0.85)';
      ctx.beginPath();
      ctx.moveTo(x - 1, y - 7);
      ctx.lineTo(x + 5, y - 1);
      ctx.lineTo(x - 1, y + 5);
      ctx.lineTo(x - 7, y - 1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(204, 170, 98, 0.78)';
      ctx.beginPath();
      ctx.moveTo(x, y - 5.5);
      ctx.lineTo(x + 5.5, y);
      ctx.lineTo(x, y + 5.5);
      ctx.lineTo(x - 5.5, y);
      ctx.closePath();
      ctx.fill();
    }
  };
  drawRuneDivider(218);

  // 中段：提瓦特/枫丹风纯矢量异世界花体阴刻秘训（左上暗石槽阴影 + 右下受光香槟金/冰蓝微光棱线）
  if (typeof helpers?.drawFantasyScript === 'function') {
    const drawCarvedFantasyLine = (cy, maxW, { size, mainCol, accentCol, seed, density = 0.78, withFlourish = false }) => {
      helpers.drawFantasyScript(ctx, w * 0.5 - 1.6, cy - 1.6, maxW, {
        size,
        color: 'rgba(10, 14, 22, 0.90)',
        accentColor: 'rgba(10, 14, 22, 0.90)',
        align: 'center',
        seed,
        density,
        weight: Math.max(1.8, size * 0.125),
        withFlourish,
      });
      helpers.drawFantasyScript(ctx, w * 0.5 + 0.8, cy + 0.8, maxW, {
        size,
        color: mainCol,
        accentColor: accentCol || mainCol,
        align: 'center',
        seed,
        density,
        weight: Math.max(1.4, size * 0.105),
        withFlourish,
      });
    };

    // 顶部主副古篆标题（香槟金 + 冰蓝，附星芒饰线）
    drawCarvedFantasyLine(272, 372, {
      size: 25,
      mainCol: 'rgba(218, 186, 116, 0.90)',
      accentCol: 'rgba(232, 202, 132, 0.92)',
      seed: 6101,
      density: 0.74,
      withFlourish: true,
    });
    drawCarvedFantasyLine(316, 344, {
      size: 16,
      mainCol: 'rgba(154, 194, 226, 0.84)',
      accentCol: 'rgba(206, 174, 104, 0.86)',
      seed: 6133,
      density: 0.76,
      withFlourish: true,
    });

    // 5 排秘训铭文（第 3、4 排香槟金点亮呼应第三排 5 块暗砖）
    for (let row = 0; row < 5; row++) {
      const ly = 378 + row * 52;
      const isHighlight = row === 2 || row === 3;
      drawCarvedFantasyLine(ly, 368, {
        size: isHighlight ? 22 : 20,
        mainCol: isHighlight ? 'rgba(224, 194, 120, 0.92)' : 'rgba(176, 206, 230, 0.84)',
        accentCol: isHighlight ? 'rgba(242, 214, 146, 0.92)' : 'rgba(198, 174, 112, 0.82)',
        seed: 6200 + row * 67,
        density: isHighlight ? 0.84 : (0.72 + (row % 2) * 0.10),
        withFlourish: false,
      });
    }

    drawRuneDivider(648);
    // 底部居中收尾异世界铭句
    drawCarvedFantasyLine(696, 332, {
      size: 18,
      mainCol: 'rgba(158, 194, 224, 0.84)',
      accentCol: 'rgba(214, 182, 112, 0.86)',
      seed: 6599,
      density: 0.70,
      withFlourish: true,
    });
  } else {
    // 无 helper 回退：纯几何古纹章阴刻星霜符纹
    strokeCarved(() => {
      ctx.beginPath();
      ctx.moveTo(96, 304);
      ctx.quadraticCurveTo(w * 0.5, 236, w - 96, 304);
      ctx.moveTo(126, 314);
      ctx.quadraticCurveTo(w * 0.5, 258, w - 126, 314);
    }, 2.4, 'rgba(214, 182, 112, 0.86)');
    drawRuneDivider(648);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}


/** 中世纪古堡地下酒窖粗糙潮湿石板 PBR 套件（1024×1024 错缝宽石板 + 单砖 ±10.5% 哈希明暗色相 Anti-Tiling + 深陷湿灰浆缝 AO + 粗糙潮湿颗粒粗糙度与 Sobel 切线法线，100% 周期无缝） */
function createCellarFlagstoneTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, normalMap: null, roughnessMap: null };
  }
  const sz = 1024;
  const diffC = document.createElement('canvas');
  diffC.width = sz; diffC.height = sz;
  const roughC = document.createElement('canvas');
  roughC.width = sz; roughC.height = sz;
  const normC = document.createElement('canvas');
  normC.width = sz; normC.height = sz;
  const ctx = diffC.getContext('2d');
  const rctx = roughC.getContext('2d');
  const nctx = normC.getContext('2d');
  if (!ctx || !rctx || !nctx) return { map: null, normalMap: null, roughnessMap: null };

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

  const nMacro = makePeriodicNoise(8, 44719);
  const nMid = makePeriodicNoise(32, 44771);
  const nFine = makePeriodicNoise(128, 44839);
  const nDamp = makePeriodicNoise(8, 44909);

  // 6 排中世纪错缝大石板布局（总高严格 1024px，每排错位无缝卷绕，彻底消除接缝色差）
  const rowBounds = [0, 174, 338, 514, 682, 856, 1024];
  const rows = rowBounds.length - 1;
  const rowOfY = new Uint8Array(sz);
  const distYOfY = new Float32Array(sz);
  const yNormOfY = new Float32Array(sz);
  for (let r = 0; r < rows; r++) {
    const y0 = rowBounds[r];
    const y1 = rowBounds[r + 1];
    const rh = y1 - y0;
    const halfH = rh * 0.5;
    for (let y = y0; y < y1; y++) {
      const ly = y - y0;
      rowOfY[y] = r;
      distYOfY[y] = ly < halfH ? ly : (rh - 1 - ly);
      yNormOfY[y] = (ly - halfH) / halfH;
    }
  }

  const rowSpecs = new Array(rows);
  const rng = makeRng(44719);
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 5 : 4;
    const rawW = [];
    let sumW = 0;
    for (let c = 0; c < cols; c++) {
      const w = 0.78 + rng() * 0.44;
      rawW.push(w);
      sumW += w;
    }
    const bounds = [0];
    let acc = 0;
    for (let c = 0; c < cols; c++) {
      acc += (rawW[c] / sumW) * sz;
      bounds.push(c === cols - 1 ? sz : Math.round(acc));
    }
    const offset = Math.round(((r * 0.43 + rng() * 0.14) % 1.0) * sz);
    const colOfSX = new Uint8Array(sz);
    const distXOfSX = new Float32Array(sz);
    const xNormOfSX = new Float32Array(sz);
    const bricks = new Array(cols);

    for (let c = 0; c < cols; c++) {
      const x0 = bounds[c];
      const x1 = bounds[c + 1];
      const bw = Math.max(16, x1 - x0);
      const halfW = bw * 0.5;
      for (let sx = x0; sx < x1; sx++) {
        const lx = sx - x0;
        colOfSX[sx] = c;
        distXOfSX[sx] = lx < halfW ? lx : (bw - 1 - lx);
        xNormOfSX[sx] = (lx - halfW) / halfW;
      }

      // 单砖确定性哈希：±10.5% 亮度偏移 + 冷青灰/陈年暖岩微色相偏移 + 微高差与粗糙度微差
      const hLum = hash2i(c, r, 45007);
      const hTemp = hash2i(c, r, 45053);
      const hElev = hash2i(c, r, 45119);
      const hRough = hash2i(c, r, 45179);
      const hTiltX = hash2i(c, r, 45233) - 0.5;
      const hTiltY = hash2i(c, r, 45263) - 0.5;

      const lumMul = 1.0 + (hLum - 0.5) * 0.21;
      const warm = (hTemp - 0.5) * 18.0;
      bricks[c] = {
        r: clampVal(100 * lumMul + warm * 0.85, 68, 140),
        g: clampVal(107 * lumMul + warm * 0.42, 74, 146),
        b: clampVal(120 * lumMul - warm * 0.40, 84, 158),
        elev: 0.74 + (hElev - 0.5) * 0.11,
        roughBase: 0.76 + (hRough - 0.5) * 0.12,
        tiltX: hTiltX * 11.0,
        tiltY: hTiltY * 11.0,
      };
    }
    rowSpecs[r] = { offset, colOfSX, distXOfSX, xNormOfSX, bricks };
  }

  const diffImg = ctx.createImageData(sz, sz);
  const roughImg = rctx.createImageData(sz, sz);
  const dDst = diffImg.data;
  const rDst = roughImg.data;
  const heightField = new Float32Array(sz * sz);
  const invSz = 1 / sz;
  const groutHalf = 3.4;
  const bevelW = 10.5;

  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const r = rowOfY[y];
    const distY = distYOfY[y];
    const yn = yNormOfY[y];
    const spec = rowSpecs[r];
    const rowOff = y * sz;

    for (let x = 0; x < sz; x++) {
      const u = x * invSz;
      const sx = (x + spec.offset) & 1023;
      const col = spec.colOfSX[sx];
      const brick = spec.bricks[col];
      const distX = spec.distXOfSX[sx];
      const xn = spec.xNormOfSX[sx];

      const mac = nMacro(u, v);
      const mid = nMid(u, v);
      const fin = nFine(u, v);
      const dampN = nDamp(u, v);
      const spk = hash2i(x, y, 45317);

      // 手工古堡石板不规则磨损砖缘 + 偶发风化崩角缺口
      const rawEdge = distX < distY ? distX : distY;
      const chip = (mid > 0.72 && fin < 0.30) ? (mid - 0.72) * 9.5 : 0.0;
      const edgeWobble = (mid - 0.5) * 3.8 + (fin - 0.5) * 2.0 - chip;
      const dEdge = rawEdge - groutHalf + edgeWobble;
      const slabMask = smooth(-0.9, 0.9, dEdge);

      // 深陷潮湿灰浆砖缝（极哑光 0.93~0.98 + 深缝 AO + 细砂/微苔斑点）
      const gDepth = smooth(-groutHalf, 0.3, dEdge);
      const gShade = 0.68 + gDepth * 0.24;
      const gGrit = (fin - 0.5) * 18.0 + (spk - 0.5) * 14.0;
      const mossBit = (dampN > 0.64 && mid > 0.56) ? (dampN - 0.64) * 18.0 : 0.0;
      const mr = clampVal(40 * gShade + gGrit - mossBit * 0.25, 18, 72);
      const mg = clampVal(47 * gShade + gGrit + mossBit * 0.55, 22, 82);
      const mb = clampVal(58 * gShade + gGrit - mossBit * 0.15, 28, 94);
      const mH = 0.05 + gDepth * 0.10 + (fin - 0.5) * 0.05;
      const mRough = clampVal(0.955 + (fin - 0.5) * 0.04 + (spk - 0.5) * 0.02, 0.93, 0.98);

      // 石板表面：宽磨损倒角 + 深缝接触 AO + 粗粝矿物微孔 + 酒窖潮气局部微润
      const bevelT = smooth(0.0, bevelW, dEdge);
      const seamAO = 0.68 + 0.32 * smooth(0.0, 14.5, dEdge);
      const rimGlow = Math.sin(bevelT * Math.PI) * 9.5 * (0.55 + 0.45 * fin);
      const pit = spk < 0.095 ? -1.0 : (spk > 0.94 ? 0.6 : 0.0);
      const dampFactor = smooth(0.55, 0.88, dampN * 0.68 + mid * 0.32);
      const dampDark = 1.0 - dampFactor * 0.12;
      const grainCol = (mac - 0.5) * 16.0 + (mid - 0.5) * 13.0 + (fin - 0.5) * 14.0 + pit * 15.0;
      const tiltCol = xn * brick.tiltX + yn * brick.tiltY;

      const sr = (brick.r + grainCol + tiltCol + rimGlow) * seamAO * dampDark;
      const sg = (brick.g + grainCol + tiltCol + rimGlow) * seamAO * dampDark;
      const sb = (brick.b + grainCol * 0.95 + tiltCol + rimGlow) * seamAO * (1.0 - dampFactor * 0.08);

      const sH = brick.elev
        - (1.0 - bevelT) * 0.38
        + (mid - 0.5) * 0.09
        + (fin - 0.5) * 0.065
        + pit * 0.11;

      const rad = Math.hypot(xn, yn);
      const sRough = clampVal(
        brick.roughBase
        + (1.0 - bevelT) * 0.12
        + (rad - 0.60) * 0.06
        + (mid - 0.5) * 0.10
        + (fin - 0.5) * 0.11
        + (pit < 0 ? 0.14 : (pit > 0 ? -0.05 : 0))
        - dampFactor * 0.15 * bevelT,
        0.58,
        0.92
      );

      const fr = mr + (sr - mr) * slabMask;
      const fg = mg + (sg - mg) * slabMask;
      const fb = mb + (sb - mb) * slabMask;
      const fH = mH + (sH - mH) * slabMask;
      const fRough = mRough + (sRough - mRough) * slabMask;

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

  // 直接从连续 Float32Array 高度场构建 OpenGL 切线空间 Sobel 法线贴图（砖缝与漫反射 100% 像素对齐）
  const normImg = nctx.createImageData(sz, sz);
  const nDst = normImg.data;
  const nScale = 3.2 * 0.25;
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

  const map = new THREE.CanvasTexture(diffC);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normC);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.anisotropy = 4;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 4;
  roughnessMap.needsUpdate = true;

  const trackedMap = tracker.tex(map);
  const trackedNorm = tracker.tex(normalMap);
  const trackedRough = tracker.tex(roughnessMap);
  trackedMap.userData = Object.assign(trackedMap.userData || {}, {
    normalMap: trackedNorm,
    roughnessMap: trackedRough,
  });

  return { map: trackedMap, normalMap: trackedNorm, roughnessMap: trackedRough };
}

/** 地面柔和半透低粗糙度湿润小水渍（有机不规则羽化 alphaMap + 微波凹凸，零硬黑边） */
function createWetStainTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { alphaMap: null, bumpMap: null };
  }
  const sz = 256;
  const aC = document.createElement('canvas');
  aC.width = sz;
  aC.height = sz;
  const aCtx = aC.getContext('2d');

  const bC = document.createElement('canvas');
  bC.width = sz;
  bC.height = sz;
  const bCtx = bC.getContext('2d');
  if (!aCtx || !bCtx) return { alphaMap: null, bumpMap: null };

  // alphaMap 采样绿色通道，纯黑底保证外缘 100% 透明羽化无硬边
  aCtx.fillStyle = '#000000';
  aCtx.fillRect(0, 0, sz, sz);
  const lobes = [
    [128, 128, 86, 62, 0.85],
    [92, 114, 56, 44, 0.65],
    [164, 138, 52, 40, 0.62],
    [136, 98, 48, 36, 0.52],
    [106, 152, 46, 34, 0.48],
  ];
  aCtx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < lobes.length; i++) {
    const [lx, ly, rx, ry, peak] = lobes[i];
    aCtx.save();
    aCtx.translate(lx, ly);
    aCtx.scale(rx, ry);
    const rg = aCtx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    const p0 = Math.round(peak * 175);
    const p1 = Math.round(peak * 105);
    const p2 = Math.round(peak * 28);
    rg.addColorStop(0.0, `rgb(${p0},${p0},${p0})`);
    rg.addColorStop(0.45, `rgb(${p1},${p1},${p1})`);
    rg.addColorStop(0.78, `rgb(${p2},${p2},${p2})`);
    rg.addColorStop(1.0, 'rgb(0,0,0)');
    aCtx.fillStyle = rg;
    aCtx.beginPath();
    aCtx.arc(0, 0, 1.0, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.restore();
  }
  aCtx.globalCompositeOperation = 'source-over';

  // 柔和微涟漪水纹 bumpMap
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, sz, sz);
  const rng = makeRng(73319);
  for (let i = 0; i < 40; i++) {
    const x = 32 + rng() * 192;
    const y = 32 + rng() * 192;
    const r = 10 + rng() * 24;
    const g = bCtx.createRadialGradient(x, y, 1, x, y, r);
    const hi = i % 2 === 0;
    g.addColorStop(0, hi ? 'rgba(170,170,170,0.22)' : 'rgba(90,90,90,0.22)');
    g.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = g;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const alphaTex = new THREE.CanvasTexture(aC);
  alphaTex.needsUpdate = true;
  const bumpTex = new THREE.CanvasTexture(bC);
  bumpTex.needsUpdate = true;
  return { alphaMap: tracker.tex(alphaTex), bumpMap: tracker.tex(bumpTex) };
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

  // 1.1 共享基础材质（中世纪粗糙潮湿宽石板 PBR 套件：漫反射/法线/粗糙度 100% 砖缝像素对齐）
  const flagstoneSuite = createCellarFlagstoneTexture(THREE, tracker) || {};
  const flagstoneBase = flagstoneSuite.map || null;
  const wetFloorSpec = worldTex?.wetCobble?.() || {};
  const floorMap = makeTiledCopy(THREE, tracker, flagstoneBase || wetFloorSpec.map, 7.0, 2.5, true);
  const cobblePbr = safePbrMaps(THREE, tracker, worldTex, 'cobble', 7.0, 2.5);
  const floorNorm = flagstoneSuite.normalMap
    ? makeTiledCopy(THREE, tracker, flagstoneSuite.normalMap, 7.0, 2.5, false)
    : cobblePbr.normalMap;
  const floorRough = flagstoneSuite.roughnessMap
    ? makeTiledCopy(THREE, tracker, flagstoneSuite.roughnessMap, 7.0, 2.5, false)
    : cobblePbr.roughnessMap;
  const wallPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 8, 2.2);
  const archPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 2.2, 3.0);
  const sideWallPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 3.2, 2.2);
  const trimPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 1.6, 1.6);
  const vaultPbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 8, 3);
  const walnutPbr = safePbrMaps(THREE, tracker, worldTex, 'walnut', 2, 2);
  const ironPbr = safePbrMaps(THREE, tracker, worldTex, 'iron', 2, 2);

  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbac4d2,
    map: floorMap,
    normalMap: floorNorm,
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: floorRough,
    roughness: floorRough ? 1.0 : 0.78,
    metalness: 0.04,
    envMapIntensity: 0.72,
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
    pier.name = `cellar_mid_pier_${idx}`;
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

    // 拱墩底部的阴湿青苔斑（贴靠墩脚前沿 z = -4.16 避开柱基石台，保留 0x2c4738 供 near 层无损换簇）
    const moss = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.16, 0.34)), mossMat);
    moss.position.set(ax, 0.09, -4.16);
    root.add(moss);

    // 3. 跨间四分交叉石拱肋（Quadripartite Cross-Vault Ribs）+ 拱心雕花圆石（已彻底删除旧半圆 archRing，杜绝与后墙哥特尖拱双层互插！）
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

  // 后墙高处内凹石砌拱形地窖透气窗（抬升至 y = 6.08 彻底脱离后墙尖拱顶缘，零双拱互插！）
  const ventGroup = new THREE.Group();
  ventGroup.name = 'cellar_back_wall_vent';
  ventGroup.position.set(-2.15, 6.08, -5.78);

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
  ventShaft.mesh.name = 'cellar_back_wall_vent_shaft';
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

  // 1.5 出口实体建筑 A：左侧厨房潮湿石阶 + 顶部微透暖黄灶火木门（零门匾零文字）
  const kitchenExit = new THREE.Group();
  kitchenExit.position.set(-14.6, 0, -1.45);
  const stepNorm = flagstoneSuite.normalMap
    ? makeTiledCopy(THREE, tracker, flagstoneSuite.normalMap, 1.1, 0.55, false)
    : null;
  const stepRough = flagstoneSuite.roughnessMap
    ? makeTiledCopy(THREE, tracker, flagstoneSuite.roughnessMap, 1.1, 0.55, false)
    : null;
  const stepMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa2acb9,
    map: makeTiledCopy(THREE, tracker, flagstoneBase || wetFloorSpec.map, 1.1, 0.55, true),
    ...(stepNorm ? { normalMap: stepNorm, normalScale: new THREE.Vector2(0.76, 0.76) } : {}),
    ...(stepRough ? { roughnessMap: stepRough } : {}),
    roughness: stepRough ? 1.0 : 0.78,
    metalness: 0.04,
    envMapIntensity: 0.68,
  }));
  for (let i = 0; i < 8; i++) {
    const stepH = 0.28 + i * 0.28;
    const tread = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, stepH, 1.85)), stepMat);
    tread.position.set(-i * 0.28, stepH * 0.5, 0);
    tread.receiveShadow = true;
    // 3A 倒角石踏步前唇（Bullnose Stone Nosing）强化阶梯轮廓与光影折边
    const nosing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.048, 1.89)), trimStoneMat);
    nosing.position.set(-i * 0.28 + 0.20, stepH - 0.022, 0);
    nosing.receiveShadow = true;
    kitchenExit.add(tread, nosing);
  }
  // 实心贴地石阶挡墙（直角梯形 ExtrudeGeometry 底部 y=0 严密落底直抵西墙 -1.90，零悬空）与带立柱/墙锚的锻铁扶手
  const stairWallShape = new THREE.Shape();
  stairWallShape.moveTo(0.21, 0);
  stairWallShape.lineTo(0.21, 1.04);
  stairWallShape.lineTo(0.05, 1.04);
  stairWallShape.lineTo(-1.75, 3.00);
  stairWallShape.lineTo(-1.92, 3.00);
  stairWallShape.lineTo(-1.92, 0);
  stairWallShape.closePath();
  const stairWallGeo = tracker.geo(new THREE.ExtrudeGeometry(stairWallShape, {
    depth: 0.24,
    bevelEnabled: false,
  }));
  stairWallGeo.translate(0, 0, -0.12);
  const stairWall = new THREE.Mesh(stairWallGeo, archStoneMat);
  stairWall.position.set(0, 0, 1.02);
  stairWall.receiveShadow = true;
  kitchenExit.add(stairWall);

  // 挡墙斜顶压顶石条与梯脚石墩帽
  const copingStart = new THREE.Vector3(0.05, 1.06, 1.02);
  const copingEnd = new THREE.Vector3(-1.75, 3.02, 1.02);
  const copingDir = new THREE.Vector3().subVectors(copingEnd, copingStart);
  const stairCoping = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.28, copingDir.length() + 0.04, 0.28)),
    trimStoneMat
  );
  stairCoping.position.copy(copingStart).add(copingEnd).multiplyScalar(0.5);
  stairCoping.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), copingDir.clone().normalize());
  const footCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.08, 0.30)), trimStoneMat);
  footCap.position.set(0.13, 1.06, 1.02);
  kitchenExit.add(stairCoping, footCap);

  // 锻铁扶手（精准平行石阶斜率，上端经壁装法兰锚入西墙 -1.90，下设 4 根垂直锻铁立柱稳固落入实心挡墙）
  const railP0 = new THREE.Vector3(0.14, 1.42, 1.02);
  const railP1 = new THREE.Vector3(-1.90, 3.38, 1.02);
  const railDir = new THREE.Vector3().subVectors(railP1, railP0);
  const railBar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, railDir.length(), 8)),
    wroughtIronMat
  );
  railBar.position.copy(railP0).add(railP1).multiplyScalar(0.5);
  railBar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), railDir.clone().normalize());
  const railWallAnchor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.16, 0.16)), wroughtIronMat);
  railWallAnchor.position.set(-1.89, 3.38, 1.02);
  const railFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 8, 8)), brassMat);
  railFinial.position.copy(railP0);
  kitchenExit.add(railBar, railWallAnchor, railFinial);

  const evalStairWallTopY = (x) => {
    if (x >= 0.05) return 1.04;
    if (x <= -1.75) return 3.00;
    return 1.04 + ((0.05 - x) / 1.80) * 1.96;
  };
  const railBaseGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.04, 0.09));
  const railScrollGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.011, 6, 14));
  const railPosts = [0.12, -0.52, -1.16, -1.80];
  railPosts.forEach((bx, pi) => {
    const t = (railP0.x - bx) / (railP0.x - railP1.x);
    const topY = railP0.y + (railP1.y - railP0.y) * t;
    const botY = evalStairWallTopY(bx);
    const postH = Math.max(0.20, topY - botY + 0.06);
    const post = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, postH, 8)),
      wroughtIronMat
    );
    post.position.set(bx, (topY + botY) * 0.5 - 0.015, 1.02);
    const baseFlange = new THREE.Mesh(railBaseGeo, wroughtIronMat);
    baseFlange.position.set(bx, botY + 0.02, 1.02);
    const collarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.008, 6, 10)), brassMat);
    collarRing.rotation.x = Math.PI * 0.5;
    collarRing.position.set(bx, topY - 0.05, 1.02);
    kitchenExit.add(post, baseFlange, collarRing);

    // 锻铁立柱间增补中世纪细栏杆与锻铁卷草圆环，精致度升级
    if (pi < railPosts.length - 1) {
      const mx = (bx + railPosts[pi + 1]) * 0.5;
      const mt = (railP0.x - mx) / (railP0.x - railP1.x);
      const mTopY = railP0.y + (railP1.y - railP0.y) * mt;
      const mBotY = evalStairWallTopY(mx);
      const midPost = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, Math.max(0.18, mTopY - mBotY), 6)),
        wroughtIronMat
      );
      midPost.position.set(mx, (mTopY + mBotY) * 0.5, 1.02);
      const scroll = new THREE.Mesh(railScrollGeo, wroughtIronMat);
      scroll.position.set(mx, (mTopY + mBotY) * 0.52, 1.02);
      kitchenExit.add(midPost, scroll);
    }
  });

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

  // 暖黄灶火柔光渐变光幕（自定义柔和径向衰减 Shader，四周压暗贴合石门洞，杜绝过曝纯黄亮板）
  const kitchenGlowMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uWarm: { value: 1.0 },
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
      uniform float uWarm;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - vec2(0.54, 0.44);
        float dist = length(p * vec2(1.18, 0.92));
        float radial = 1.0 - smoothstep(0.08, 0.88, dist);
        float edgeMask = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x))
                       * smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.86, 1.0, vUv.y));
        float hearthPulse = 0.92 + 0.08 * sin(uTime * 4.8 + vUv.y * 3.5) + 0.04 * cos(uTime * 8.2);
        float verticalWarm = smoothstep(0.05, 0.72, 1.0 - abs(vUv.y - 0.46));
        vec3 shadowRoom = vec3(0.16, 0.09, 0.05);
        vec3 warmAmber = vec3(0.76, 0.44, 0.16);
        vec3 softCore = vec3(0.95, 0.72, 0.36);
        float glow = clamp((radial * 0.72 + verticalWarm * 0.28) * edgeMask * hearthPulse * (0.72 + 0.22 * uWarm), 0.0, 1.0);
        vec3 col = mix(shadowRoom, warmAmber, smoothstep(0.04, 0.62, glow));
        col = mix(col, softCore, smoothstep(0.52, 0.96, glow) * 0.68);
        gl_FragColor = vec4(col, 0.96);
      }
    `,
  }));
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

  // 厨房阶梯旁退贴西墙(-1.90)的实木挂梁、锻铁托架、吊钩垂绳与倒挂风干香草束/蒜辫（100% 锚墙零浮空！）
  const herbMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b5e36, roughness: 0.9 }));
  const garlicMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe9e2cf, roughness: 0.78 }));
  const twineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9c7b4c, roughness: 0.92 }));
  const herbBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.13, 0.86)), darkWoodMat);
  herbBeam.position.set(-1.83, 4.28, 1.47); // 背面 -1.90 紧贴西墙，避开北侧厨房门扉与南侧长廊门拱
  kitchenExit.add(herbBeam);
  [1.14, 1.80].forEach((bz) => {
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.18, 0.07)), wroughtIronMat);
    corbel.position.set(-1.84, 4.16, bz);
    kitchenExit.add(corbel);
  });
  const herbHookGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.007, 6, 10));
  [1.24, 1.50].forEach((hz) => {
    const hook = new THREE.Mesh(herbHookGeo, wroughtIronMat);
    hook.position.set(-1.78, 4.205, hz);
    const cord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6)), twineMat);
    cord.position.set(-1.78, 4.09, hz);
    const bundle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.42, 7)), herbMat);
    bundle.rotation.x = Math.PI;
    bundle.position.set(-1.78, 3.78, hz);
    kitchenExit.add(hook, cord, bundle);
  });
  const garlicHook = new THREE.Mesh(herbHookGeo, wroughtIronMat);
  garlicHook.position.set(-1.78, 4.205, 1.74);
  const garlicBraid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.009, 0.56, 6)), twineMat);
  garlicBraid.position.set(-1.78, 3.92, 1.74);
  kitchenExit.add(garlicHook, garlicBraid);
  for (let gi = 0; gi < 4; gi++) {
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 8, 8)), garlicMat);
    bulb.position.set(-1.78, 4.02 - gi * 0.11, 1.74);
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
  const headTex = createBarrelHeadTexture(THREE, tracker, H);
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
  // P1-1 根治：自定义 fog:false 深勃艮第镜面陈酿红酒着色器
  // 100% 免疫 HemisphereLight 冷蓝泛白与 scene.fog 灰雾洗色；径向深酒红渐变 #0b0003(弯月外缘)->#22030a(主体)->#3e0814(微暖酒心)
  // 叠以极淡柔化的暗红金同心水波微反光与克制深红宝石 Fresnel，彻底根除芋泥灰紫盘与生硬橘色塑料圈！
  const winePoolMat = tracker.mat(new THREE.ShaderMaterial({
    name: 'cellar_basin_burgundy_wine_shader',
    fog: false,
    transparent: false,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        vec2 dir = p / max(r, 1e-4);

        // 线性 HDR 空间的纯正深勃艮第陈酿红酒景深径向渐变（经 ACES + sRGB 后严格呈 #0b0003 -> #22030a -> #3e0814）
        vec3 colEdge = vec3(0.0042, 0.0002, 0.0009);
        vec3 colBody = vec3(0.0210, 0.0011, 0.0033);
        vec3 colCore = vec3(0.0520, 0.0034, 0.0080);

        float tCore = 1.0 - smoothstep(0.0, 0.54, r);
        float tEdge = smoothstep(0.56, 0.98, r);
        vec3 baseWine = mix(colBody, colCore, tCore * 0.85);
        baseWine = mix(baseWine, colEdge, tEdge);

        // 柔和细微暗红金同心水波微反光（中心 r < 0.07 与外缘 r > 0.86 平滑衰减至 0，绝无实心橘环）
        float phase = r * 22.0 - uTime * 1.15;
        float wave = 0.5 + 0.5 * sin(phase);
        float crest = pow(wave, 3.0);
        float radialEnv = smoothstep(0.07, 0.26, r) * (1.0 - smoothstep(0.54, 0.88, r));

        // 迎向火把方向柔和偏侧受光，呈现真实酒液液面弧光层次
        vec2 torchDir2D = normalize(vec2(0.42, 0.90));
        float sideGlow = 0.36 + 0.64 * clamp(dot(dir, torchDir2D) * 0.5 + 0.5, 0.0, 1.0);

        // 微扰动法线与极克制深红宝石 Fresnel / 暖暗红镜面丝光
        float slope = cos(phase) * radialEnv * 0.068;
        vec3 N = normalize(vec3(-dir.x * slope, 1.0, -dir.y * slope));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 4.2);

        vec3 L = normalize(vec3(0.30, 0.84, 0.46));
        vec3 H = normalize(L + V);
        float spec = pow(clamp(dot(N, H), 0.0, 1.0), 44.0) * (0.24 + 0.76 * crest * radialEnv);

        // 贴盆壁毛细弯月面（meniscus）极细一丝暗宝石红光泽
        float meniscus = smoothstep(0.84, 0.93, r) * (1.0 - smoothstep(0.95, 1.0, r)) * sideGlow;

        vec3 rippleTint = vec3(0.145, 0.022, 0.017);
        vec3 fresnelTint = vec3(0.095, 0.014, 0.020);
        vec3 specTint = vec3(0.190, 0.040, 0.028);

        vec3 col = baseWine;
        col += rippleTint * crest * radialEnv * sideGlow * 0.48;
        col += fresnelTint * fresnel * 0.46;
        col += specTint * spec * 0.42;
        col += vec3(0.072, 0.012, 0.016) * meniscus * 0.42;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  winePoolMat.userData = {
    isBurgundyWinePool: true,
    palette: ['#0b0003', '#22030a', '#3e0814'],
    fogImmune: true,
  };

  // 24 段实心厚壁车削接水盆几何体（完整厚度深色橡木盆壁、圆润倒角盆唇、斜收内壁与实心内底，杜绝单面背面剔除与穿壁锯齿）
  // 盆外高 H = 0.250，盆口内径 R_innerTop = 0.300，液面高 y = 0.1875（恰好下沉盆口 25.0%），该处内壁半径 0.266，液面半径 0.263（= 0.8767 * R_innerTop）
  const basinTubProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.252, 0.024),
    new THREE.Vector2(0.328, 0.238),
    new THREE.Vector2(0.330, 0.250),
    new THREE.Vector2(0.318, 0.256),
    new THREE.Vector2(0.302, 0.253),
    new THREE.Vector2(0.300, 0.246),
    new THREE.Vector2(0.266, 0.1875),
    new THREE.Vector2(0.214, 0.044),
    new THREE.Vector2(0.195, 0.038),
    new THREE.Vector2(0.002, 0.038),
  ];
  const basinTubGeo = tracker.geo(new THREE.LatheGeometry(basinTubProfile, 24));
  const basinRimTrimGeo = tracker.geo(new THREE.TorusGeometry(0.315, 0.011, 8, 24));
  basinRimTrimGeo.rotateX(Math.PI * 0.5);
  const basinUpperBandGeo = tracker.geo(new THREE.CylinderGeometry(0.318, 0.309, 0.026, 24, 1, true));
  const basinLowerBandGeo = tracker.geo(new THREE.CylinderGeometry(0.278, 0.269, 0.024, 24, 1, true));
  const basinLiquidGeo = tracker.geo(new THREE.CircleGeometry(0.263, 28));
  basinLiquidGeo.rotateX(-Math.PI * 0.5);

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

  // 精雕黄铜酒栓龙头（按真实酿酒桶比例收精至 0.58× 纤雅尺度：车削法兰 + 锥形铜阀 + 细腻 S 弯酒嘴 + 精巧 T 形键把，彻底消灭巨化金十字！）
  const spigotConeProfile = [
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.044, 0.016),
    new THREE.Vector2(0.028, 0.024),
    new THREE.Vector2(0.022, 0.088),
    new THREE.Vector2(0.030, 0.102),
    new THREE.Vector2(0.022, 0.120),
  ];
  const spigotBaseGeo = tracker.geo(new THREE.LatheGeometry(spigotConeProfile, 14));
  spigotBaseGeo.rotateX(Math.PI * 0.5);
  const spigotBendCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0.095),
    new THREE.Vector3(0, -0.004, 0.148),
    new THREE.Vector3(0, -0.028, 0.180),
    new THREE.Vector3(0, -0.078, 0.184),
  ]);
  const spigotSpoutGeo = tracker.geo(new THREE.TubeGeometry(spigotBendCurve, 14, 0.014, 10, false));

  // 真实弧形凹槽橡木桶托鞍（ExtrudeGeometry 精准贴合巨桶底部弧面曲线，彻底取代粗糙歪斜木块！）
  function makeCurvedBarrelSaddleGeo(halfW, baseH, cradleR, depth, centerY) {
    const sh = new THREE.Shape();
    sh.moveTo(-halfW, 0);
    sh.lineTo(halfW, 0);
    const arcHalfX = Math.min(halfW - 0.04, cradleR * 0.86);
    const edgeY = Math.max(baseH + 0.10, centerY - Math.sqrt(Math.max(0.01, cradleR * cradleR - arcHalfX * arcHalfX)));
    sh.lineTo(halfW, edgeY);
    sh.lineTo(arcHalfX, edgeY);
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = arcHalfX - u * arcHalfX * 2.0;
      const y = centerY - Math.sqrt(Math.max(0.01, cradleR * cradleR - x * x));
      sh.lineTo(x, Math.max(0.06, y));
    }
    sh.lineTo(-halfW, edgeY);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    g.translate(0, 0, -depth * 0.5);
    return tracker.geo(g);
  }
  const lowerSaddleGeo = makeCurvedBarrelSaddleGeo(0.80, 0.16, 0.80, 0.22, 1.08);
  const upperSaddleGeo = makeCurvedBarrelSaddleGeo(0.64, 0.08, 0.62, 0.18, 0.685);

  function createGiantWineBarrel({ scale = 1.0, withBasin = true, withCradle = true, interactiveRef = false } = {}) {
    const g = new THREE.Group();
    const barrelBody = new THREE.Group();
    // 上排叠桶传 withCradle=false：仅保留纯桶体，中心精准落于 y = 0.875 * scale（桶底贴合 y = 0 承托面），彻底根绝双木架重影！
    barrelBody.position.y = withCradle ? 1.08 * scale : 0.875 * scale;
    g.add(barrelBody);

    // 高精弧腹百年橡木桶身
    const hull = new THREE.Mesh(barrelHullGeo, barrelHullMat);
    hull.scale.setScalar(scale);
    hull.castShadow = true;
    hull.receiveShadow = true;
    barrelBody.add(hull);

    // 内凹端盖与顶部注酒木栓（增配黄铜栓圈）
    const frontHead = new THREE.Mesh(barrelHeadGeo, barrelHeadMat);
    frontHead.scale.setScalar(scale);
    frontHead.position.z = 0.945 * scale;
    const backHead = new THREE.Mesh(barrelHeadGeo, barrelHeadMat);
    backHead.scale.setScalar(scale);
    backHead.rotation.y = Math.PI;
    backHead.position.z = -0.945 * scale;
    const bung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.060 * scale, 0.050 * scale, 0.055 * scale, 10)), agedOakMat);
    bung.position.set(0, 0.875 * scale, 0);
    const bungRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068 * scale, 0.010 * scale, 6, 14)), brassMat);
    bungRing.rotation.x = Math.PI * 0.5;
    bungRing.position.set(0, 0.865 * scale, 0);
    barrelBody.add(frontHead, backHead, bung, bungRing);

    // 6 道宽扁锻铁/古铜箍圈 + 搭接铁片 + 锤锻铆钉
    hoopSpecs.forEach((hs, hi) => {
      const hoop = new THREE.Mesh(hs.geo, hi === 0 || hi === hoopSpecs.length - 1 ? wroughtIronMat : rustyIronMat);
      hoop.scale.setScalar(scale);
      hoop.position.z = hs.z * scale;
      barrelBody.add(hoop);
      const lapPlate = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.10 * scale, 0.022 * scale, (hs.w + 0.014) * scale)),
        brassMat
      );
      lapPlate.position.set(0, (hs.rMid + 0.010) * scale, hs.z * scale);
      barrelBody.add(lapPlate);

      for (let r = 0; r < 12; r++) {
        const a = (r / 12) * Math.PI * 2;
        const rv = new THREE.Mesh(rivetGeo, r % 3 === 0 ? brassMat : wroughtIronMat);
        rv.scale.setScalar(scale * 0.85);
        rv.position.set(Math.cos(a) * (hs.rMid + 0.012) * scale, Math.sin(a) * (hs.rMid + 0.012) * scale, hs.z * scale);
        barrelBody.add(rv);
      }
    });

    // 精雕黄铜酒栓龙头（真实紧凑比例：木栓套环 + 铜法兰 + 锥形栓体 + 细腻 S 弯嘴 + 精致 T 形旋阀）
    const spigotG = new THREE.Group();
    spigotG.position.set(0, -0.32 * scale, 0.945 * scale);
    const bungBoss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.066 * scale, 0.072 * scale, 0.024 * scale, 14)), darkWoodMat);
    bungBoss.rotation.x = Math.PI * 0.5;
    const escutcheon = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052 * scale, 0.056 * scale, 0.014 * scale, 14)), brassMat);
    escutcheon.rotation.x = Math.PI * 0.5;
    escutcheon.position.z = 0.014 * scale;
    const baseCone = new THREE.Mesh(spigotBaseGeo, brassMat);
    baseCone.scale.setScalar(scale);
    const curvedSpout = new THREE.Mesh(spigotSpoutGeo, brassMat);
    curvedSpout.scale.setScalar(scale);
    const valveStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015 * scale, 0.018 * scale, 0.088 * scale, 10)), brassMat);
    valveStem.position.set(0, 0.044 * scale, 0.110 * scale);
    const handleBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009 * scale, 0.009 * scale, 0.130 * scale, 8)), brassMat);
    handleBar.rotation.z = Math.PI * 0.5;
    handleBar.position.set(0, 0.086 * scale, 0.110 * scale);
    [-0.066 * scale, 0.066 * scale].forEach((kx) => {
      const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014 * scale, 8, 8)), brassMat);
      knob.position.set(kx, 0.086 * scale, 0.110 * scale);
      spigotG.add(knob);
    });
    spigotG.add(bungBoss, escutcheon, baseCone, curvedSpout, valveStem, handleBar);
    barrelBody.add(spigotG);

    // 仅下排地面巨桶装配弧形凹槽重型橡木托鞍 + 纵向大梁 + 锻铁角码铆钉（上排叠桶 withCradle=false 严禁叠加第二套木架！）
    if (withCradle) {
      [-0.58 * scale, 0.58 * scale].forEach((cz) => {
        const saddle = new THREE.Mesh(lowerSaddleGeo, agedOakMat);
        saddle.scale.setScalar(scale);
        saddle.position.set(0, 0.012 * scale, cz);
        saddle.castShadow = true;
        saddle.receiveShadow = true;
        g.add(saddle);
        [-0.78 * scale, 0.78 * scale].forEach((wx) => {
          const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14 * scale, 0.16 * scale, 0.25 * scale)), wroughtIronMat);
          bracket.position.set(wx, 0.10 * scale, cz);
          const brRivet = new THREE.Mesh(rivetGeo, brassMat);
          brRivet.scale.setScalar(scale * 0.75);
          brRivet.position.set(wx, 0.12 * scale, cz + 0.13 * scale);
          g.add(bracket, brRivet);
        });
      });
      // 前后纵连稳固枕木
      [-0.64 * scale, 0.64 * scale].forEach((sx) => {
        const runner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16 * scale, 0.14 * scale, 1.44 * scale)), darkWoodMat);
        runner.position.set(sx, 0.07 * scale, 0);
        g.add(runner);
      });
    }

    // 厚壁实木锻铁箍接水盆与深琥珀陈酿酒液（随紧凑龙头微收至 z = 1.13 * scale 精准承接酒嘴滴落！）
    let rippleMat = null;
    let rippleMesh = null;
    let dropMesh = null;
    if (withBasin) {
      const basinG = new THREE.Group();
      basinG.name = 'cellar_barrel_drip_basin';
      basinG.position.set(0, 0, 1.13 * scale);

      const tub = new THREE.Mesh(basinTubGeo, agedOakMat);
      tub.scale.setScalar(scale);
      tub.castShadow = true;
      tub.receiveShadow = true;

      const rimIron = new THREE.Mesh(basinRimTrimGeo, wroughtIronMat);
      rimIron.scale.setScalar(scale);
      rimIron.position.y = 0.252 * scale;

      const upperBand = new THREE.Mesh(basinUpperBandGeo, rustyIronMat);
      upperBand.scale.setScalar(scale);
      upperBand.position.y = 0.198 * scale;

      const lowerBand = new THREE.Mesh(basinLowerBandGeo, rustyIronMat);
      lowerBand.scale.setScalar(scale);
      lowerBand.position.y = 0.082 * scale;

      const liquid = new THREE.Mesh(basinLiquidGeo, winePoolMat);
      liquid.name = 'cellar_basin_liquid';
      liquid.scale.setScalar(scale);
      liquid.position.y = 0.1875 * scale;
      liquid.userData = {
        basinTopY: 0.250 * scale,
        basinInnerTopRadius: 0.300 * scale,
        basinInnerRadiusAtLiquid: 0.266 * scale,
        liquidRadius: 0.263 * scale,
        liquidY: 0.1875 * scale,
      };
      basinG.add(tub, rimIron, upperBand, lowerBand, liquid);

      if (interactiveRef) {
        rippleMat = tracker.mat(new THREE.ShaderMaterial({
          fog: false,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          uniforms: {
            uProgress: { value: 0.0 },
            uOpacity: { value: 0.0 },
          },
          vertexShader: /* glsl */ `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: /* glsl */ `
            uniform float uProgress;
            uniform float uOpacity;
            varying vec2 vUv;
            void main() {
              if (uOpacity < 0.004) discard;
              float r = length((vUv - 0.5) * 2.0);
              float ringR = mix(0.10, 0.86, uProgress);
              float band = exp(-pow((r - ringR) * 11.5, 2.0));
              float band2 = exp(-pow((r - max(0.06, ringR - 0.16)) * 13.0, 2.0)) * 0.45;
              float edgeMask = 1.0 - smoothstep(0.84, 1.0, r);
              float alpha = clamp((band + band2) * edgeMask * uOpacity, 0.0, 0.52);
              vec3 col = vec3(0.38, 0.09, 0.065);
              gl_FragColor = vec4(col, alpha);
            }
          `,
        }));
        const rippleGeo = tracker.geo(new THREE.CircleGeometry(0.258, 28));
        rippleGeo.rotateX(-Math.PI * 0.5);
        rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
        rippleMesh.name = 'cellar_basin_drip_ripple';
        rippleMesh.scale.setScalar(scale);
        rippleMesh.position.y = 0.1905 * scale;
        basinG.add(rippleMesh);

        dropMesh = new THREE.Mesh(
          tracker.geo(new THREE.SphereGeometry(0.030, 10, 10)),
          tracker.mat(new THREE.MeshStandardMaterial({
            color: 0x9f1239,
            emissive: 0x6b0d24,
            emissiveIntensity: 0.85,
            roughness: 0.12,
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

  // 部署双排共 6 座巨型橡木桶（下排 4 座按 1.65m 主角比例精调至 0.82~0.86 并前移至 z≈-3.20，100% 脱离石墩基座 Z=-4.22 与后排酒架 Z=-4.66；
  // 上排 2 座传 withCradle=false 彻底消灭双木架重影，精准落座于一体化弧形凹槽重型托架 y=1.98m 之上！）
  const barrelSpecs = [
    { x: -10.82, y: 0, z: -3.22, ry: 0.08, s: 0.84, basin: true, withCradle: true, inter: false },
    { x: -7.12, y: 0, z: -3.20, ry: 0.02, s: 0.82, basin: true, withCradle: true, inter: false },
    { x: -4.96, y: 0, z: -3.18, ry: 0.0, s: 0.86, basin: true, withCradle: true, inter: true }, // 核心可轻叩巨桶
    { x: -1.72, y: 0, z: -3.22, ry: -0.04, s: 0.82, basin: true, withCradle: true, inter: false },
    { x: -6.06, y: 1.98, z: -3.20, ry: 0.0, s: 0.78, basin: false, withCradle: false, inter: false },
    { x: -3.34, y: 1.98, z: -3.20, ry: 0.0, s: 0.78, basin: false, withCradle: false, inter: false },
  ];

  let heroBarrel = null;
  barrelSpecs.forEach((bs) => {
    const b = createGiantWineBarrel({ scale: bs.s, withBasin: bs.basin, withCradle: bs.withCradle, interactiveRef: bs.inter });
    b.group.position.set(bs.x, bs.y, bs.z);
    b.group.rotation.y = bs.ry;
    root.add(b.group);
    if (bs.inter) heroBarrel = b;
  });

  // 一体化重型交叉斜撑橡木高架（单层唯一结构 + 顶面弧形凹槽橡木托鞍精准咬合上排桶腹，立柱 100% 严收于下排桶间净空内零穿桶/零穿墩！）
  [
    { gx: -6.06, gz: -3.20, beamTopY: 1.96, spanW: 1.28, postHalfX: 0.16 },
    { gx: -3.34, gz: -3.20, beamTopY: 1.96, spanW: 1.28, postHalfX: 0.44 },
  ].forEach(({ gx, gz, beamTopY, spanW, postHalfX }) => {
    const frameG = new THREE.Group();
    frameG.name = 'cellar_upper_barrel_trestle';
    frameG.position.set(gx, 0, gz);
    const beamH = 0.12;
    const beamCenterY = beamTopY - beamH * 0.5;
    const postH = beamTopY - beamH;

    // 底部贴地连接枕木（严格落于下排两桶中缝净空内，绝不越界碰桶！）
    const baseTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(postHalfX * 2 + 0.18, 0.09, 1.18)), agedOakMat);
    baseTie.position.set(0, 0.045, 0);
    baseTie.receiveShadow = true;
    frameG.add(baseTie);

    // 前后双主托梁 + 一体化弧形凹槽橡木托鞍（无缝抱托 y=1.98 上排酒桶弧腹！）+ 锻铁包角铁箍
    [-0.46, 0.46].forEach((dz) => {
      const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW, beamH, 0.20)), agedOakMat);
      beam.position.set(0, beamCenterY, dz);
      beam.castShadow = true;
      frameG.add(beam);

      const saddle = new THREE.Mesh(upperSaddleGeo, darkWoodMat);
      saddle.position.set(0, beamTopY - 0.01, dz);
      saddle.castShadow = true;
      frameG.add(saddle);

      [-postHalfX, postHalfX].forEach((px) => {
        const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, postH, 0.15)), agedOakMat);
        post.position.set(px, postH * 0.5, dz);
        post.castShadow = true;
        const ironTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.15, 0.22)), wroughtIronMat);
        ironTie.position.set(px, beamCenterY - 0.01, dz);
        const footShoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.17, 0.06, 0.18)), wroughtIronMat);
        footShoe.position.set(px, 0.08, dz);
        frameG.add(post, ironTie, footShoe);
      });
    });

    // 中部前后向 X 形稳固交叉木撑 + 中腰横系梁（严收于立柱净空内）
    [-postHalfX, postHalfX].forEach((px) => {
      const sideCrossA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 1.18, 0.09)), darkWoodMat);
      sideCrossA.position.set(px, postH * 0.48, 0);
      sideCrossA.rotation.x = 0.56;
      const sideCrossB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 1.18, 0.09)), darkWoodMat);
      sideCrossB.position.set(px, postH * 0.48, 0);
      sideCrossB.rotation.x = -0.56;
      frameG.add(sideCrossA, sideCrossB);
    });
    const midTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(postHalfX * 2 + 0.10, 0.11, 0.13)), darkWoodMat);
    midTie.position.set(0, postH * 0.52, 0);
    frameG.add(midTie);

    root.add(frameG);
  });

  // 两侧立式弧腹苹果白兰地橡木桶（移至 -12.75,-2.95 与 8.42,-3.55，彻底脱离石墩基座、木箱与巨桶零穿模！）
  const kegPts = [new THREE.Vector2(0.002, 0.0), new THREE.Vector2(0.375, 0.0)];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const y = t * 1.12;
    const r = 0.38 + Math.sin(t * Math.PI) * 0.085;
    kegPts.push(new THREE.Vector2(r, y));
  }
  kegPts.push(
    new THREE.Vector2(0.368, 1.132),
    new THREE.Vector2(0.352, 1.126),
    new THREE.Vector2(0.348, 1.074),
    new THREE.Vector2(0.002, 1.074)
  );
  const uprightKegGeo = tracker.geo(new THREE.LatheGeometry(kegPts, 24));
  const uprightKegHeadGeo = tracker.geo(new THREE.CircleGeometry(0.348, 24));
  uprightKegHeadGeo.rotateX(-Math.PI * 0.5);
  [[-12.75, -2.95], [8.42, -3.55]].forEach(([kx, kz]) => {
    const kegG = new THREE.Group();
    kegG.position.set(kx, 0, kz);
    const keg = new THREE.Mesh(uprightKegGeo, barrelHullMat);
    keg.castShadow = true;
    keg.receiveShadow = true;
    const kTop = new THREE.Mesh(uprightKegHeadGeo, barrelHeadMat);
    kTop.position.set(0, 1.078, 0);
    kegG.add(keg, kTop);
    [0.14, 0.40, 0.72, 0.98].forEach((hy) => {
      const t = hy / 1.12;
      const rad = 0.385 + Math.sin(t * Math.PI) * 0.085;
      const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad, rad, 0.052, 22, 1, true)), rustyIronMat);
      band.position.set(0, hy, 0);
      kegG.add(band);
    });
    root.add(kegG);
  });

  // 2.2 4 座 3A 精雕深木储酒格架 + 写实 750ml 比例古玻璃 LatheGeometry 陈酿酒瓶（阶梯线脚顶冠 + 锻铁角码铆钉 + 卧瓶托条 + 顶格交叉木隔板！）
  const bottleMats = [
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x163d26, emissive: 0x091d11, emissiveIntensity: 0.025, roughness: 0.09, metalness: 0.05, clearcoat: 0.85, clearcoatRoughness: 0.07, envMapIntensity: 0.55 })),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x4b1520, emissive: 0x20070c, emissiveIntensity: 0.028, roughness: 0.09, metalness: 0.05, clearcoat: 0.85, clearcoatRoughness: 0.07, envMapIntensity: 0.55 })),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x6f3c13, emissive: 0x2e1605, emissiveIntensity: 0.032, roughness: 0.10, metalness: 0.05, clearcoat: 0.85, clearcoatRoughness: 0.08, envMapIntensity: 0.55 })),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x244963, emissive: 0x0e202e, emissiveIntensity: 0.025, roughness: 0.09, metalness: 0.06, clearcoat: 0.85, clearcoatRoughness: 0.06, envMapIntensity: 0.55 })),
  ];
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8e6b32, roughness: 0.42, metalness: 0.35 }));

  // 真实 750ml 波尔多酒瓶轮廓（高 0.315m × 腹径 0.078m，与 1.65m 主角严密成比例！）
  const wineBottleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.039, 0.016),
    new THREE.Vector2(0.039, 0.175),
    new THREE.Vector2(0.032, 0.212),
    new THREE.Vector2(0.0145, 0.242),
    new THREE.Vector2(0.0135, 0.296),
    new THREE.Vector2(0.017, 0.306),
    new THREE.Vector2(0.0145, 0.315),
    new THREE.Vector2(0.002, 0.315),
  ];
  const uprightBottleGeo = tracker.geo(new THREE.LatheGeometry(wineBottleProfile, 14));
  const uprightSealGeo = tracker.geo(new THREE.CylinderGeometry(0.0155, 0.0155, 0.026, 10));
  const rackBottleGeo = tracker.geo(new THREE.LatheGeometry(wineBottleProfile, 14));
  rackBottleGeo.translate(0, -0.145, 0);
  rackBottleGeo.rotateX(Math.PI * 0.5);
  const rackSealGeo = tracker.geo(new THREE.CylinderGeometry(0.0155, 0.0155, 0.024, 8));
  rackSealGeo.rotateX(Math.PI * 0.5);
  rackSealGeo.translate(0, 0, 0.168);

  const bottleBuckets = [[], [], [], []];
  const sealMatrices = [];
  const instDummy = new THREE.Object3D();

  const rackBottleGroups = [];
  function createWineRack({ x, z, cols = 4, rows = 5, cellW = 0.42, cellH = 0.44 }) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const totalW = cols * cellW + 0.18;
    const totalH = rows * cellH + 0.42;
    const depth = 0.54;

    // 阶梯线脚顶冠 + 底座踢脚线 + 背板 + 四角锻铁 L 型角码铆钉
    const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, totalH, 0.06)), agedOakMat);
    back.position.set(0, totalH * 0.5, -depth * 0.5);
    const crownSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.08, 0.08, depth + 0.06)), agedOakMat);
    crownSub.position.set(0, totalH - 0.01, 0.015);
    const crown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.18, 0.12, depth + 0.12)), darkWoodMat);
    crown.position.set(0, totalH + 0.07, 0.03);
    const crownIronTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.10, 0.024, 0.03)), wroughtIronMat);
    crownIronTrim.position.set(0, totalH - 0.04, depth * 0.5 + 0.03);
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.10, 0.22, depth + 0.06)), agedOakMat);
    base.position.set(0, 0.11, 0.02);
    const basePlinthTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW + 0.14, 0.055, depth + 0.09)), darkWoodMat);
    basePlinthTrim.position.set(0, 0.028, 0.025);
    g.add(back, crownSub, crown, crownIronTrim, base, basePlinthTrim);

    // 四角锻铁包角铁件与黄铜铆钉
    const rackCornerGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.11, 0.025));
    [[-1, 0.28], [1, 0.28], [-1, totalH - 0.10], [1, totalH - 0.10]].forEach(([sx, sy]) => {
      const strap = new THREE.Mesh(rackCornerGeo, wroughtIronMat);
      strap.position.set(sx * (totalW * 0.5 - 0.04), sy, depth * 0.5 + 0.008);
      const rv = new THREE.Mesh(rivetGeo, brassMat);
      rv.scale.setScalar(0.60);
      rv.position.set(sx * (totalW * 0.5 - 0.04), sy, depth * 0.5 + 0.024);
      g.add(strap, rv);
    });

    for (let c = 0; c <= cols; c++) {
      const vx = -totalW * 0.5 + 0.09 + c * cellW;
      const vPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, totalH - 0.18, depth)), darkWoodMat);
      vPost.position.set(vx, totalH * 0.5 + 0.04, 0);
      g.add(vPost);
    }
    const cradleRailGeo = tracker.geo(new THREE.BoxGeometry(totalW - 0.18, 0.024, 0.026));
    for (let r = 0; r <= rows; r++) {
      const hy = 0.22 + r * cellH;
      const hPlank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW - 0.10, 0.042, depth)), darkWoodMat);
      hPlank.position.set(0, hy, 0);
      g.add(hPlank);
      // 每层托架前后双防滚槽木托条（酒瓶稳卡于双槽木条之上，彻底告别空中悬瓶！）
      if (r < rows) {
        const railF = new THREE.Mesh(cradleRailGeo, agedOakMat);
        railF.position.set(0, hy + 0.032, 0.11);
        const railB = new THREE.Mesh(cradleRailGeo, agedOakMat);
        railB.position.set(0, hy + 0.032, -0.09);
        g.add(railF, railB);
      }
    }

    // 顶层格架增设中世纪菱形 X 交叉酒架木格（Diamond Bin Dividers），提升酒窖 3A 层次细节！
    const xLen = Math.hypot(cellW - 0.06, cellH - 0.06);
    const xAngle = Math.atan2(cellH - 0.06, cellW - 0.06);
    const diagBarGeo = tracker.geo(new THREE.BoxGeometry(xLen, 0.024, depth * 0.72));
    for (let c = 0; c < cols; c++) {
      const cx = -totalW * 0.5 + 0.09 + (c + 0.5) * cellW;
      const topCy = 0.22 + (rows - 1 + 0.5) * cellH;
      const d1 = new THREE.Mesh(diagBarGeo, agedOakMat);
      d1.position.set(cx, topCy, -0.02);
      d1.rotation.z = xAngle;
      const d2 = new THREE.Mesh(diagBarGeo, agedOakMat);
      d2.position.set(cx, topCy, -0.02);
      d2.rotation.z = -xAngle;
      g.add(d1, d2);
    }

    const pickRackBottleMatIdx = (rowBias) => {
      const u = rng();
      if (u < 0.34) return 2;
      if (u < 0.64) return 0;
      if (u < 0.84) return 1;
      return rowBias === 3 && rng() < 0.5 ? 2 : 3;
    };
    for (let r = 0; r < rows - 1; r++) {
      const rowMainIdx = pickRackBottleMatIdx(r);
      for (let c = 0; c < cols; c++) {
        if (rng() < 0.18) continue;
        const cx = -totalW * 0.5 + 0.09 + (c + 0.5) * cellW;
        // 精准贴合双槽托条顶面（hy + 0.044 + r_bottle 0.038 = hy + 0.082）
        const cy = 0.22 + r * cellH + 0.082;
        const layoutRoll = rng();
        const pair = layoutRoll > 0.34
          ? [-0.082 + (rng() - 0.5) * 0.012, 0.082 + (rng() - 0.5) * 0.012]
          : [layoutRoll > 0.17 ? -0.050 : 0.050];
        const cellIdx = rng() < 0.55 ? rowMainIdx : pickRackBottleMatIdx(r);
        pair.forEach((ox) => {
          const matIdx = rng() < 0.68 ? cellIdx : pickRackBottleMatIdx(r);
          const zOff = 0.028 + (rng() - 0.5) * 0.042;
          const scXZ = 0.94 + rng() * 0.10;
          const scLen = 0.95 + rng() * 0.10;
          instDummy.position.set(x + cx + ox, cy + (scXZ - 1.0) * 0.030, z + zOff);
          instDummy.rotation.set(
            (rng() - 0.5) * 0.035,
            (rng() - 0.5) * 0.080,
            rng() * Math.PI * 2
          );
          instDummy.scale.set(scXZ, scXZ, scLen);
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

  // 4 座精雕储酒格架居中对准拱跨中央 [-11.50, -6.10, -0.70, +10.00] 且前移至 z = -4.94（Z[-5.21,-4.67]），
  // 100% 脱离全部 6 根石墩基座、后墙尖拱框 (-5.33) 与前排橡木巨桶 (-4.14)，彻底零穿模！
  createWineRack({ x: -11.50, z: -4.94, cols: 4, rows: 5, cellW: 0.42, cellH: 0.44 });
  createWineRack({ x: -6.10, z: -4.94, cols: 4, rows: 5, cellW: 0.42, cellH: 0.44 });
  createWineRack({ x: -0.70, z: -4.94, cols: 4, rows: 5, cellW: 0.42, cellH: 0.44 });
  createWineRack({ x: 10.00, z: -4.94, cols: 4, rows: 5, cellW: 0.42, cellH: 0.44 });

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
  ledgerStand.name = 'cellar_ledger_stand';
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

  // 储藏木箱与精装六格木箱陈酿（全量拉开净距，彻底消灭木箱间互插、立桶互插及前景拱柱吞箱！）
  const crateSpecs = [
    [-12.75, 0.34, -1.76, 0.68, 0.68, 0.68, 0.18],
    [9.65, 0.36, -3.50, 0.78, 0.72, 0.72, -0.14],
    [10.74, 0.31, -3.62, 0.62, 0.62, 0.62, 0.22],
    [-13.35, 0.24, 2.86, 0.58, 0.48, 0.52, 0.32],
    [11.35, 0.22, 2.90, 0.56, 0.44, 0.50, -0.26],
  ];
  crateSpecs.forEach(([cx, cy, cz, w, h, d, ry], idx) => {
    const crate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), darkWoodMat);
    crate.name = `cellar_raw_crate_${idx}`;
    crate.position.set(cx, cy, cz);
    crate.rotation.y = ry;
    root.add(crate);
  });

  // 敞口分格实木酒箱（内嵌 6 支写实 0.315m 蜡封 LatheGeometry 古玻璃酒瓶，移至 9.02, -2.48 彻底脱离木箱 1 与东立桶！）
  const wineCrateG = new THREE.Group();
  wineCrateG.position.set(9.02, 0, -2.48);
  wineCrateG.rotation.y = 0.24;
  const wcBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.03, 0.32)), agedOakMat);
  wcBot.position.y = 0.015;
  const wcSideF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.21, 0.026)), darkWoodMat);
  wcSideF.position.set(0, 0.12, 0.146);
  const wcSideB = wcSideF.clone();
  wcSideB.position.z = -0.146;
  const wcSideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.21, 0.30)), darkWoodMat);
  wcSideL.position.set(-0.207, 0.12, 0);
  const wcSideR = wcSideL.clone();
  wcSideR.position.x = 0.207;
  wineCrateG.add(wcBot, wcSideF, wcSideB, wcSideL, wcSideR);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const bm = bottleMats[(row * 2 + col) % 3];
      const wb = new THREE.Mesh(uprightBottleGeo, bm);
      wb.position.set(-0.115 + col * 0.115, 0.03, -0.062 + row * 0.124);
      const ws = new THREE.Mesh(uprightSealGeo, waxSealMat);
      ws.position.set(-0.115 + col * 0.115, 0.332, -0.062 + row * 0.124);
      wineCrateG.add(wb, ws);
    }
  }
  root.add(wineCrateG);

  // 2.4 P0-2 重构：初代公爵封印碑文石柱（x = 3.8, z = -3.2）
  //     冷青灰玄武岩/风化花岗岩高精 PBR 材质 + 多层斜面倒角檐口/哥特尖拱/鎏金纹章顶冠 +
  //     0.17m 真实实体内凹石框与香槟金镶边 + 暗石阴刻微光浮雕碑文 + 一体化左侧实体附壁火炬石墩
  const steleGroup = new THREE.Group();
  steleGroup.name = 'cellar_duke_stele';
  steleGroup.position.set(3.8, 0, -3.2);

  const steleBasaltTex = createSteleBasaltTextures(THREE, tracker);
  const steleStonePbr = safePbrMaps(THREE, tracker, worldTex, 'ashlar', 1.2, 2.2);
  const steleStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x465264,
    map: steleBasaltTex.map,
    bumpMap: steleBasaltTex.bumpMap || steleStonePbr.bumpMap,
    bumpScale: 0.032,
    roughnessMap: steleBasaltTex.roughnessMap || steleStonePbr.roughnessMap,
    roughness: 0.68,
    metalness: 0.08,
    envMapIntensity: 0.78,
  }));
  const steleTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x526074,
    map: steleBasaltTex.map,
    bumpMap: steleBasaltTex.bumpMap || steleStonePbr.bumpMap,
    bumpScale: 0.028,
    roughnessMap: steleBasaltTex.roughnessMap || steleStonePbr.roughnessMap,
    roughness: 0.64,
    metalness: 0.09,
    envMapIntensity: 0.86,
  }));
  const steleNicheMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x354050,
    map: steleBasaltTex.map,
    bumpMap: steleBasaltTex.bumpMap || steleStonePbr.bumpMap,
    bumpScale: 0.024,
    roughnessMap: steleBasaltTex.roughnessMap || steleStonePbr.roughnessMap,
    roughness: 0.74,
    metalness: 0.06,
    envMapIntensity: 0.62,
  }));
  const steleGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9b86c,
    bumpMap: ironPbr.bumpMap,
    bumpScale: 0.008,
    roughnessMap: ironPbr.roughnessMap,
    emissive: new THREE.Color(0x3a2a10),
    emissiveIntensity: 0.10,
    roughness: 0.30,
    metalness: 0.86,
    envMapIntensity: 0.92,
  }));
  const steleIceGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x1d70a8),
    emissiveIntensity: 0.42,
    roughness: 0.18,
    metalness: 0.25,
    envMapIntensity: 0.90,
  }));

  // 辅助：构造带斜面倒角的梯形建筑横截面 ExtrudeGeometry
  function makeBeveledTrapezoidGeo(botW, topW, h, depth, bevel = 0.026) {
    const sh = new THREE.Shape();
    sh.moveTo(-botW * 0.5, 0);
    sh.lineTo(botW * 0.5, 0);
    sh.lineTo(topW * 0.5, h);
    sh.lineTo(-topW * 0.5, h);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    });
    g.translate(0, 0, -depth * 0.5);
    return tracker.geo(g);
  }

  // 1) 双层斜面倒角梯形石基座 + 四角青铜护角（彻底告别裸直角方块）
  const stelePlinth1 = new THREE.Mesh(makeBeveledTrapezoidGeo(2.34, 2.18, 0.24, 1.12, 0.024), steleTrimMat);
  stelePlinth1.position.set(0, 0.012, 0);
  stelePlinth1.castShadow = true;
  stelePlinth1.receiveShadow = true;

  const stelePlinth2 = new THREE.Mesh(makeBeveledTrapezoidGeo(2.02, 1.84, 0.21, 0.90, 0.022), steleStoneMat);
  stelePlinth2.position.set(0, 0.265, 0);
  stelePlinth2.castShadow = true;
  stelePlinth2.receiveShadow = true;

  const plinthGoldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.90, 0.028, 0.96)), steleGoldMat);
  plinthGoldBand.position.set(0, 0.48, 0);

  // 2) 主碑身背石体 + 深度内凹暗玄武岩碑心 + 0.17m 真实纵深实体倒角石框 + 香槟金金属内镶边
  const steleCoreBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 3.22, 0.56)), steleStoneMat);
  steleCoreBack.name = 'cellar_stele_body';
  steleCoreBack.position.set(0, 2.09, -0.08);
  steleCoreBack.castShadow = true;
  steleCoreBack.receiveShadow = true;

  const steleNicheBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.20, 2.60, 0.04)), steleNicheMat);
  steleNicheBack.name = 'cellar_stele_recess_back';
  steleNicheBack.position.set(0, 2.12, 0.205);
  steleNicheBack.receiveShadow = true;

  // 实体四周内凹石框（ExtrudeGeometry 带外框内洞与 45° 斜面倒角，真实纵深 0.169m）
  const frameOuterShape = new THREE.Shape();
  frameOuterShape.moveTo(-0.80, -1.46);
  frameOuterShape.lineTo(0.80, -1.46);
  frameOuterShape.lineTo(0.80, 1.46);
  frameOuterShape.lineTo(-0.80, 1.46);
  frameOuterShape.closePath();
  const frameHolePath = new THREE.Path();
  frameHolePath.moveTo(-0.58, -1.27);
  frameHolePath.lineTo(0.58, -1.27);
  frameHolePath.lineTo(0.58, 1.27);
  frameHolePath.lineTo(-0.58, 1.27);
  frameHolePath.closePath();
  frameOuterShape.holes.push(frameHolePath);

  const steleRecessFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameOuterShape, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  const steleRecessFrame = new THREE.Mesh(steleRecessFrameGeo, steleTrimMat);
  steleRecessFrame.name = 'cellar_stele_recess_frame';
  steleRecessFrame.position.set(0, 2.12, 0.20);
  steleRecessFrame.castShadow = true;
  steleRecessFrame.receiveShadow = true;

  // 香槟金斜角内镶边金属框 + 四角鎏金莲花铆钉
  const goldTrimShape = new THREE.Shape();
  goldTrimShape.moveTo(-0.604, -1.294);
  goldTrimShape.lineTo(0.604, -1.294);
  goldTrimShape.lineTo(0.604, 1.294);
  goldTrimShape.lineTo(-0.604, 1.294);
  goldTrimShape.closePath();
  const goldTrimHole = new THREE.Path();
  goldTrimHole.moveTo(-0.574, -1.264);
  goldTrimHole.lineTo(0.574, -1.264);
  goldTrimHole.lineTo(0.574, 1.264);
  goldTrimHole.lineTo(-0.574, 1.264);
  goldTrimHole.closePath();
  goldTrimShape.holes.push(goldTrimHole);
  const steleGoldInlayFrame = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(goldTrimShape, {
      depth: 0.052,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
    })),
    steleGoldMat
  );
  steleGoldInlayFrame.name = 'cellar_stele_gold_inlay_frame';
  steleGoldInlayFrame.position.set(0, 2.12, 0.318);

  const steleCornerBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));
  [[-0.68, 0.78], [0.68, 0.78], [-0.68, 3.46], [0.68, 3.46]].forEach(([bx, by]) => {
    const boss = new THREE.Mesh(steleCornerBossGeo, steleGoldMat);
    boss.position.set(bx, by, 0.398);
    boss.scale.set(1.0, 1.0, 0.55);
    steleGroup.add(boss);
  });

  // 左右附壁雕花石半柱 + 底部斜坡滴水窗台 + 顶部浮雕过梁
  const steleSill = new THREE.Mesh(makeBeveledTrapezoidGeo(1.72, 1.60, 0.14, 0.86, 0.020), steleTrimMat);
  steleSill.position.set(0, 0.54, 0.04);
  const steleFrieze = new THREE.Mesh(makeBeveledTrapezoidGeo(1.62, 1.74, 0.15, 0.88, 0.020), steleTrimMat);
  steleFrieze.position.set(0, 3.55, 0.04);

  const pilasterShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.092, 0.098, 2.74, 12));
  const pilasterRingGeo = tracker.geo(new THREE.TorusGeometry(0.104, 0.016, 6, 14));
  pilasterRingGeo.rotateX(Math.PI * 0.5);
  [-0.73, 0.73].forEach((px) => {
    const shaft = new THREE.Mesh(pilasterShaftGeo, steleTrimMat);
    shaft.position.set(px, 2.12, 0.34);
    shaft.castShadow = true;
    const pFoot = new THREE.Mesh(makeBeveledTrapezoidGeo(0.24, 0.20, 0.12, 0.22, 0.014), steleStoneMat);
    pFoot.position.set(px, 0.68, 0.33);
    const pCap = new THREE.Mesh(makeBeveledTrapezoidGeo(0.20, 0.25, 0.14, 0.22, 0.014), steleStoneMat);
    pCap.position.set(px, 3.43, 0.33);
    const pGoldRing = new THREE.Mesh(pilasterRingGeo, steleGoldMat);
    pGoldRing.position.set(px, 3.41, 0.34);
    steleGroup.add(shaft, pFoot, pCap, pGoldRing);
  });

  // 3) 一体化左侧实体附壁火炬石墩（与石碑及石基座实心咬合，正面锚固 steleTorch，彻底根除拱洞悬空火把！）
  const steleTorchPier = new THREE.Group();
  steleTorchPier.name = 'cellar_stele_torch_pier';
  const torchPierShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 3.12, 0.56)), steleStoneMat);
  torchPierShaft.name = 'cellar_stele_torch_pier_shaft';
  torchPierShaft.position.set(-0.89, 1.84, 0.0);
  torchPierShaft.castShadow = true;
  torchPierShaft.receiveShadow = true;
  const torchPierFrontTrim = new THREE.Mesh(makeBeveledTrapezoidGeo(0.32, 0.30, 2.94, 0.06, 0.016), steleTrimMat);
  torchPierFrontTrim.position.set(-0.89, 0.36, 0.26);
  const torchPierCap = new THREE.Mesh(makeBeveledTrapezoidGeo(0.36, 0.44, 0.18, 0.62, 0.020), steleTrimMat);
  torchPierCap.position.set(-0.89, 3.38, 0.0);
  const torchPierBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.042, 0.60)), steleGoldMat);
  torchPierBand.position.set(-0.89, 3.34, 0.0);
  steleTorchPier.add(torchPierShaft, torchPierFrontTrim, torchPierCap, torchPierBand);

  // 右侧对称矮石翼肩（平衡左右纪念碑轮廓，零擦碰护栏矮柱）
  const rightWingShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 1.84, 0.52)), steleStoneMat);
  rightWingShaft.position.set(0.89, 1.20, -0.02);
  rightWingShaft.castShadow = true;
  rightWingShaft.receiveShadow = true;
  const rightWingCap = new THREE.Mesh(makeBeveledTrapezoidGeo(0.36, 0.24, 0.22, 0.56, 0.018), steleTrimMat);
  rightWingCap.position.set(0.89, 2.12, -0.02);
  const rightWingBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.036, 0.55)), steleGoldMat);
  rightWingBand.position.set(0.89, 2.09, -0.02);

  // 4) 彻底重构石碑顶冠（16+ 精雕子件：多层斜面倒角檐口 + 梯形切角檐顶 + 哥特尖拱额饰 + 鎏金公爵纹章浮雕顶饰）
  //    P2-2 强化：专属高频玄武岩微颗粒材质（bumpScale 0.044/0.046 + 高对比粗糙度），破除 2× 放大下顶冠块面略光滑感
  const crownBasaltMap = makeTiledCopy(THREE, tracker, steleBasaltTex.map, 2.2, 2.2, true);
  const crownBasaltBump = makeTiledCopy(THREE, tracker, steleBasaltTex.bumpMap || steleStonePbr.bumpMap, 2.2, 2.2, false);
  const crownBasaltRough = makeTiledCopy(THREE, tracker, steleBasaltTex.roughnessMap || steleStonePbr.roughnessMap, 2.2, 2.2, false);
  const steleCrownTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    name: 'cellar_stele_crown_trim_mat',
    color: 0x526074,
    map: crownBasaltMap,
    bumpMap: crownBasaltBump,
    bumpScale: 0.044,
    roughnessMap: crownBasaltRough,
    roughness: 0.78,
    metalness: 0.08,
    envMapIntensity: 0.80,
  }));
  const steleCrownStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    name: 'cellar_stele_crown_stone_mat',
    color: 0x465264,
    map: crownBasaltMap,
    bumpMap: crownBasaltBump,
    bumpScale: 0.046,
    roughnessMap: crownBasaltRough,
    roughness: 0.80,
    metalness: 0.07,
    envMapIntensity: 0.74,
  }));

  const steleCrownGroup = new THREE.Group();
  steleCrownGroup.name = 'cellar_stele_crown';

  // 第 1 层：阶梯外挑斜面倒角下檐口
  const crownLowerMold = new THREE.Mesh(makeBeveledTrapezoidGeo(1.78, 1.98, 0.14, 0.90, 0.022), steleCrownTrimMat);
  crownLowerMold.position.set(0, 3.70, 0.02);
  crownLowerMold.castShadow = true;

  // 第 2 层：香槟金檐口线脚压条
  const crownGoldFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.038, 0.98)), steleGoldMat);
  crownGoldFrieze.position.set(0, 3.855, 0.02);

  // 第 3 层：宽大外挑斜面倒角主檐口（下窄上宽斜挑承光面）
  const crownUpperCornice = new THREE.Mesh(makeBeveledTrapezoidGeo(1.94, 2.22, 0.18, 1.02, 0.026), steleCrownTrimMat);
  crownUpperCornice.position.set(0, 3.88, 0.02);
  crownUpperCornice.castShadow = true;

  // 第 4 层：梯形切角斜坡檐顶
  const crownPitchedRoof = new THREE.Mesh(makeBeveledTrapezoidGeo(2.14, 1.62, 0.22, 0.92, 0.024), steleCrownStoneMat);
  crownPitchedRoof.position.set(0, 4.07, 0.01);
  crownPitchedRoof.castShadow = true;

  // 第 5 层：哥特尖拱额饰（ExtrudeGeometry 中空尖拱斜面倒角石框 + 深玄武岩内凹楣心）
  const gothicOuterShape = new THREE.Shape();
  gothicOuterShape.moveTo(-0.78, 0);
  gothicOuterShape.lineTo(0.78, 0);
  gothicOuterShape.lineTo(0.78, 0.12);
  gothicOuterShape.quadraticCurveTo(0.62, 0.62, 0.0, 0.98);
  gothicOuterShape.quadraticCurveTo(-0.62, 0.62, -0.78, 0.12);
  gothicOuterShape.closePath();

  const gothicInnerHole = new THREE.Path();
  gothicInnerHole.moveTo(-0.52, 0.10);
  gothicInnerHole.lineTo(0.52, 0.10);
  gothicInnerHole.quadraticCurveTo(0.40, 0.46, 0.0, 0.72);
  gothicInnerHole.quadraticCurveTo(-0.40, 0.46, -0.52, 0.10);
  gothicInnerHole.closePath();
  gothicOuterShape.holes.push(gothicInnerHole);

  const gothicArchGeo = tracker.geo(new THREE.ExtrudeGeometry(gothicOuterShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  gothicArchGeo.translate(0, 0, -0.24);
  const crownGothicArch = new THREE.Mesh(gothicArchGeo, steleCrownTrimMat);
  crownGothicArch.position.set(0, 4.26, 0.02);
  crownGothicArch.castShadow = true;

  // 哥特尖拱内凹深玄武岩楣心背板
  const tympanumShape = new THREE.Shape();
  tympanumShape.moveTo(-0.56, 0.06);
  tympanumShape.lineTo(0.56, 0.06);
  tympanumShape.quadraticCurveTo(0.44, 0.48, 0.0, 0.76);
  tympanumShape.quadraticCurveTo(-0.44, 0.48, -0.56, 0.06);
  tympanumShape.closePath();
  const tympanumGeo = tracker.geo(new THREE.ExtrudeGeometry(tympanumShape, {
    depth: 0.30,
    bevelEnabled: false,
    curveSegments: 14,
  }));
  tympanumGeo.translate(0, 0, -0.22);
  const crownTympanum = new THREE.Mesh(tympanumGeo, steleNicheMat);
  crownTympanum.position.set(0, 4.26, 0.0);

  // 左右两侧卷草护肩石涡卷（Acroteria Scrolls）
  const scrollShape = new THREE.Shape();
  scrollShape.moveTo(0, 0);
  scrollShape.lineTo(0.28, 0);
  scrollShape.quadraticCurveTo(0.32, 0.16, 0.18, 0.24);
  scrollShape.quadraticCurveTo(0.08, 0.28, 0.0, 0.42);
  scrollShape.closePath();
  const scrollGeo = tracker.geo(new THREE.ExtrudeGeometry(scrollShape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  scrollGeo.translate(0, 0, -0.16);
  const crownScrollR = new THREE.Mesh(scrollGeo, steleCrownTrimMat);
  crownScrollR.position.set(0.70, 4.26, 0.02);
  const crownScrollL = new THREE.Mesh(scrollGeo, steleCrownTrimMat);
  crownScrollL.scale.x = -1;
  crownScrollL.position.set(-0.70, 4.26, 0.02);

  // 哥特尖拱双斜脊雕石卷叶脊饰（6 枚对称 Crockets）
  const crocketGeo = tracker.geo(new THREE.ConeGeometry(0.062, 0.16, 5));
  [0.28, 0.56, 0.80].forEach((u) => {
    const cx = (1 - u) * 0.72 + 0.04;
    const cy = 4.26 + 0.16 + u * 0.72;
    [-1, 1].forEach((side) => {
      const cr = new THREE.Mesh(crocketGeo, steleCrownTrimMat);
      cr.position.set(side * cx, cy, 0.04);
      cr.rotation.z = -side * 0.72;
      steleCrownGroup.add(cr);
    });
  });

  // 第 6 层：尖拱楣心立体鎏金公爵六角纹章浮雕盾徽 + 冰晶蓝核心宝石
  const shieldCrestShape = new THREE.Shape();
  shieldCrestShape.moveTo(0, 0.22);
  shieldCrestShape.lineTo(0.18, 0.11);
  shieldCrestShape.lineTo(0.15, -0.10);
  shieldCrestShape.lineTo(0, -0.22);
  shieldCrestShape.lineTo(-0.15, -0.10);
  shieldCrestShape.lineTo(-0.18, 0.11);
  shieldCrestShape.closePath();
  const shieldCrestGeo = tracker.geo(new THREE.ExtrudeGeometry(shieldCrestShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  }));
  const crownGoldShield = new THREE.Mesh(shieldCrestGeo, steleGoldMat);
  crownGoldShield.position.set(0, 4.62, 0.10);

  const crownShieldGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), steleIceGemMat);
  crownShieldGem.scale.set(0.85, 1.15, 0.55);
  crownShieldGem.position.set(0, 4.62, 0.17);

  // 第 7 层：顶冠尖端鎏金公爵冰莲皇冠顶饰（车削底座 + 6 瓣立体莲花冠 + 冰晶十字尖顶，零方块积木！）
  const finialBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.125, 0.05),
    new THREE.Vector2(0.075, 0.11),
    new THREE.Vector2(0.105, 0.16),
    new THREE.Vector2(0.055, 0.22),
    new THREE.Vector2(0.002, 0.24),
  ];
  const crownFinialBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(finialBaseProfile, 12)), steleGoldMat);
  crownFinialBase.position.set(0, 5.20, 0.02);

  const petalGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.18, 4));
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, steleGoldMat);
    petal.position.set(Math.cos(a) * 0.075, 5.42, 0.02 + Math.sin(a) * 0.075);
    petal.rotation.set(Math.sin(a) * 0.42, -a, -Math.cos(a) * 0.42);
    steleCrownGroup.add(petal);
  }
  const crownFinialSpire = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), steleGoldMat);
  crownFinialSpire.scale.set(0.65, 1.85, 0.65);
  crownFinialSpire.position.set(0, 5.56, 0.02);

  steleCrownGroup.add(
    crownLowerMold, crownGoldFrieze, crownUpperCornice, crownPitchedRoof,
    crownGothicArch, crownTympanum, crownScrollL, crownScrollR,
    crownGoldShield, crownShieldGem, crownFinialBase, crownFinialSpire
  );

  steleGroup.add(
    stelePlinth1, stelePlinth2, plinthGoldBand,
    steleCoreBack, steleNicheBack, steleRecessFrame, steleGoldInlayFrame,
    steleSill, steleFrieze, steleTorchPier, rightWingShaft, rightWingCap, rightWingBand,
    steleCrownGroup
  );

  // 石碑底座苔痕（保留 0x2c4738 供 near 层无损替换为湿润青灰石垫 + 柔和深苔绿立体苔藓簇）
  [-0.78, 0.76, 0.08].forEach((mx, i) => {
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.18, 0.34)), mossMat);
    m.position.set(mx, 0.28 + (i === 2 ? 0.2 : 0), 0.52);
    steleGroup.add(m);
  });

  // 初代公爵暗石阴刻碑文（真正深嵌于内凹石框 z = 0.232，压低面板底色发光消除电子屏幕/贴纸感）
  const steleTex = createSteleInscriptionTexture(THREE, tracker, H);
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
        if (tex.a < 0.06) discard;
        // 自上而下显影前锋 (vUv.y = 1.0 在顶部 -> 0.0 在底部)
        float topDown = 1.0 - vUv.y;
        float revealMask = 1.0 - smoothstep(uReveal - 0.12, uReveal + 0.06, topDown);
        float edgeGlow = exp(-pow((topDown - uReveal) * 14.0, 2.0)) * step(0.06, uReveal) * step(uReveal, 0.98);
        float pulse = 0.92 + 0.08 * sin(uTime * 2.4 - vUv.y * 6.0) + uProximity * 0.14;
        // 内凹石槽四边真实暗角阴影，让阴刻文字彻底嵌合玄武岩面、告别发光平面贴纸感
        float recessAo = smoothstep(0.0, 0.11, vUv.x) * (1.0 - smoothstep(0.89, 1.0, vUv.x))
                       * smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
        float stoneShade = 0.56 + 0.44 * recessAo;
        // 烘干前呈现沉稳暗石阴刻微浮雕；烘干后绽放克制鎏金与冰晶微光（不烧白）
        vec3 engravedStone = tex.rgb * vec3(0.46, 0.50, 0.56) * stoneShade;
        vec3 litRune = tex.rgb * (0.86 + uReveal * 0.34) * pulse * (0.72 + 0.28 * recessAo);
        vec3 baseCol = mix(engravedStone, litRune, revealMask);
        vec3 warmFront = vec3(0.96, 0.62, 0.24) * edgeGlow * 1.1;
        float alpha = tex.a * (0.58 + 0.36 * revealMask) * (0.68 + 0.32 * recessAo);
        gl_FragColor = vec4(baseCol + warmFront, clamp(alpha, 0.0, 0.94));
      }
    `,
  }));
  const steleRuneMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.13, 2.50)), steleRuneMat);
  steleRuneMesh.name = 'cellar_stele_inscription';
  steleRuneMesh.position.set(0, 2.12, 0.232);
  steleGroup.add(steleRuneMesh);

  // 碑槽内极轻薄冷暗水汽凝露（彻底消除灰白屏幕/贴纸感，随烘干平滑消散）
  const steleFrostMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: 0.10 },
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
        float mist = smoothstep(0.30, 0.88, n1 * 0.62 + n2 * 0.38);
        float edge = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x))
                   * smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.84, 1.0, vUv.y));
        vec3 col = mix(vec3(0.32, 0.40, 0.50), vec3(0.48, 0.58, 0.68), mist);
        gl_FragColor = vec4(col, clamp(mist * edge * uOpacity, 0.0, 0.12));
      }
    `,
  }));
  const steleFrostMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.14, 2.52)), steleFrostMat);
  steleFrostMesh.position.set(0, 2.12, 0.240);
  steleGroup.add(steleFrostMesh);

  // 斜上方柔和暖金轮廓补光 + 碑前清冷冰蓝微光（控光防石碑左框过曝，勾勒玄武岩棱角层次！）
  const steleKeyLight = new THREE.PointLight(0xffe1b2, 1.85, 8.8, 1.48);
  steleKeyLight.name = 'cellar_stele_key_light';
  steleKeyLight.position.set(-0.68, 4.98, 1.65);
  steleGroup.add(steleKeyLight);

  const steleRuneLight = new THREE.PointLight(0x7dd3fc, 0.72, 7.8, 1.55);
  steleRuneLight.name = 'cellar_stele_rune_light';
  steleRuneLight.position.set(0, 2.25, 1.25);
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
  const woodFrameGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.56, 0.056));
  const woodInnerGeo = tracker.geo(new THREE.BoxGeometry(0.49, 0.49, 0.068));
  const woodBrassGeo = tracker.geo(new THREE.BoxGeometry(0.45, 0.45, 0.074));
  const studyFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.41, 0.41));
  const studyRivetGeo = tracker.geo(new THREE.SphereGeometry(0.013, 6, 6));
  [2.0, 7.4].forEach((px) => {
    const spG = new THREE.Group();
    spG.position.set(px, 1.72, -4.77);
    const outerWood = new THREE.Mesh(woodFrameGeo, agedOakMat);
    const innerWood = new THREE.Mesh(woodInnerGeo, darkWoodMat);
    const brassTrim = new THREE.Mesh(woodBrassGeo, brassMat);
    const face = new THREE.Mesh(studyFaceGeo, studyPlaqueMat);
    face.position.z = 0.040;
    spG.add(outerWood, innerWood, brassTrim, face);
    [[-0.24, 0.24], [0.24, 0.24], [-0.24, -0.24], [0.24, -0.24]].forEach(([rx, ry]) => {
      const rv = new THREE.Mesh(studyRivetGeo, brassMat);
      rv.position.set(rx, ry, 0.032);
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

  // 秘道门洞内侧冰晶簇（抬升基点至 y = 0.08 确保全部倾角晶柱底面 y >= 0.000 零埋地！）
  const innerCrystalL = H.createCrystalCluster(tracker, { scale: 0.58, color: 0x7dd3fc, emissive: 0x0284c7 });
  innerCrystalL.group.position.set(-1.05, 0.08, -0.45);
  const innerCrystalR = H.createCrystalCluster(tracker, { scale: 0.54, color: 0xbae6fd, emissive: 0x0369a1 });
  innerCrystalR.group.position.set(1.06, 0.08, -0.45);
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

  // 3.1 P0-1 & P1-3 精雕哥特锻铁壁挂火把构造器
  //     深入实体石柱/石墩 >= 0.22m 实心锚固钢梁 + 粗壮双弧锻铁壁挂支架 + 厚壁温润深琥珀接油滴蜡盆 + 暖炭火笼
  const shieldPlateShape = new THREE.Shape();
  shieldPlateShape.moveTo(0, 0.34);
  shieldPlateShape.quadraticCurveTo(0.145, 0.29, 0.145, 0.14);
  shieldPlateShape.lineTo(0.125, -0.18);
  shieldPlateShape.quadraticCurveTo(0.09, -0.32, 0, -0.40);
  shieldPlateShape.quadraticCurveTo(-0.09, -0.32, -0.125, -0.18);
  shieldPlateShape.lineTo(-0.145, 0.14);
  shieldPlateShape.quadraticCurveTo(-0.145, 0.29, 0, 0.34);
  shieldPlateShape.closePath();
  const torchPlateGeo = tracker.geo(new THREE.ExtrudeGeometry(shieldPlateShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  torchPlateGeo.translate(0, 0, -0.03);

  // 实心锚固钢梁：从背板向内深入石柱/石碑实体至少 0.22m（绝对杜绝任何悬空！）
  const torchAnchorBeamGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.26, 0.24));

  // 粗壮精雕弯弧壁挂支架主臂（紧凑悬挑至 z = 0.28）+ 下撑厚涡卷承托臂（直托木柄底套与接油盆，消除木柄悬垂）
  const torchArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.04, -0.02),
    new THREE.Vector3(0, -0.08, 0.11),
    new THREE.Vector3(0, -0.02, 0.21),
    new THREE.Vector3(0, 0.035, 0.28),
  ]);
  const torchArmGeo = tracker.geo(new THREE.TubeGeometry(torchArmCurve, 14, 0.032, 8, false));

  const torchScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.30, -0.02),
    new THREE.Vector3(0, -0.33, 0.10),
    new THREE.Vector3(0, -0.30, 0.21),
    new THREE.Vector3(0, -0.25, 0.28),
  ]);
  const torchScrollGeo = tracker.geo(new THREE.TubeGeometry(torchScrollCurve, 12, 0.024, 8, false));

  const torchDiagStrutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.24, 0.04),
    new THREE.Vector3(0, -0.15, 0.17),
    new THREE.Vector3(0, -0.06, 0.28),
  ]);
  const torchDiagStrutGeo = tracker.geo(new THREE.TubeGeometry(torchDiagStrutCurve, 10, 0.019, 6, false));

  // P1-3：火把托碗下方厚壁温润深琥珀接油/滴蜡盆（完整厚壁圆润折沿 + 内凹承油槽）
  const dripBasinProfile = [
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.088, 0.008),
    new THREE.Vector2(0.142, 0.038),
    new THREE.Vector2(0.158, 0.068),
    new THREE.Vector2(0.154, 0.082),
    new THREE.Vector2(0.136, 0.084),
    new THREE.Vector2(0.128, 0.072),
    new THREE.Vector2(0.112, 0.036),
    new THREE.Vector2(0.068, 0.024),
    new THREE.Vector2(0.048, 0.024),
  ];
  const dripBasinGeo = tracker.geo(new THREE.LatheGeometry(dripBasinProfile, 16));
  const dripWaxPoolGeo = tracker.geo(new THREE.CircleGeometry(0.122, 16));
  dripWaxPoolGeo.rotateX(-Math.PI * 0.5);
  const dripTearGeo = tracker.geo(new THREE.SphereGeometry(0.014, 8, 8));

  const brazierCupProfile = [
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.072, 0.042),
    new THREE.Vector2(0.138, 0.102),
    new THREE.Vector2(0.158, 0.140),
    new THREE.Vector2(0.138, 0.160),
  ];
  const brazierCupGeo = tracker.geo(new THREE.LatheGeometry(brazierCupProfile, 12));
  const cageBarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.09, 0.08, 0),
    new THREE.Vector3(0.142, 0.19, 0),
    new THREE.Vector3(0.122, 0.30, 0),
  ]);
  const cageBarGeo = tracker.geo(new THREE.TubeGeometry(cageBarCurve, 8, 0.012, 6, false));
  const sconceRivetGeo = tracker.geo(new THREE.SphereGeometry(0.017, 6, 6));

  const charcoalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x171311,
    roughness: 0.96,
    metalness: 0.05,
  }));
  const charcoalBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.102, 0.074, 0.048, 8));
  const charcoalChunkGeo = tracker.geo(new THREE.DodecahedronGeometry(0.031, 0));
  const emberBedGeo = tracker.geo(new THREE.CircleGeometry(0.082, 10));
  emberBedGeo.rotateX(-Math.PI * 0.5);

  const torches = [];
  function createWallTorch({
    x,
    y,
    z,
    rotY = 0,
    lit = true,
    initialPower,
    isDeep = false,
    isSteleTorch = false,
    name = '',
    anchorTarget = '',
  }) {
    const startPower = typeof initialPower === 'number' ? initialPower : (lit ? 1.0 : 0.06);
    const cupZ = 0.28;
    const g = new THREE.Group();
    if (name) g.name = name;
    g.position.set(x, y, z);
    if (rotY) g.rotation.y = rotY;
    g.userData = {
      isWallTorch: true,
      anchorTarget,
      embedDepth: 0.22,
    };

    // 深入石柱/石墩内部的实心锚固钢梁 + 盾形锻铁壁挂背板 + 4 枚香槟金铆钉 + 粗壮双弧支架臂
    const anchorBeam = new THREE.Mesh(torchAnchorBeamGeo, wroughtIronMat);
    anchorBeam.name = `${name || 'torch'}_anchor_beam`;
    anchorBeam.position.set(0, -0.06, -0.11);
    const wallPlate = new THREE.Mesh(torchPlateGeo, wroughtIronMat);
    [[-0.088, 0.19], [0.088, 0.19], [-0.075, -0.19], [0.075, -0.19]].forEach(([rx, ry]) => {
      const rv = new THREE.Mesh(sconceRivetGeo, brassMat);
      rv.position.set(rx, ry, 0.038);
      g.add(rv);
    });
    const arm = new THREE.Mesh(torchArmGeo, wroughtIronMat);
    const scrollBrace = new THREE.Mesh(torchScrollGeo, wroughtIronMat);
    const diagStrut = new THREE.Mesh(torchDiagStrutGeo, wroughtIronMat);
    const armCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.011, 6, 12)), brassMat);
    armCollar.position.set(0, -0.05, 0.14);

    // P1-3：托碗下方厚壁温润深琥珀接油/滴蜡盆（边缘受上方火光微亮，不再全黑糊进铁架！）
    const amberDripMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b2f0e,
      emissive: new THREE.Color(0xc25410),
      emissiveIntensity: 0.08 + 0.32 * Math.min(1.1, startPower),
      roughness: 0.24,
      metalness: 0.06,
      envMapIntensity: 0.32,
    }));
    const amberWaxPoolMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8a3e14,
      emissive: new THREE.Color(0xd96b18),
      emissiveIntensity: 0.12 + 0.36 * Math.min(1.1, startPower),
      roughness: 0.18,
      metalness: 0.04,
      envMapIntensity: 0.24,
    }));
    const dripBasin = new THREE.Mesh(dripBasinGeo, amberDripMat);
    dripBasin.name = `${name || 'torch'}_amber_drip_basin`;
    dripBasin.position.set(0, -0.052, cupZ);
    const dripWaxPool = new THREE.Mesh(dripWaxPoolGeo, amberWaxPoolMat);
    dripWaxPool.position.set(0, 0.008, cupZ);
    const dripRimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.146, 0.009, 6, 16)), brassMat);
    dripRimRing.rotation.x = Math.PI * 0.5;
    dripRimRing.position.set(0, 0.024, cupZ);
    // 沿琥珀盆唇凝固的 2 颗微小滴蜡泪
    [[0.12, 0.004, cupZ + 0.085, 0.9, 1.5, 0.9], [-0.095, -0.002, cupZ + 0.115, 0.8, 1.8, 0.8]].forEach(([tx, ty, tz, sx, sy, sz]) => {
      const tear = new THREE.Mesh(dripTearGeo, amberWaxPoolMat);
      tear.position.set(tx, ty, tz);
      tear.scale.set(sx, sy, sz);
      g.add(tear);
    });

    // 八角锻铁承灰火碗 + 6 根护焰锻铁笼条 + 上箍环
    const cup = new THREE.Mesh(brazierCupGeo, wroughtIronMat);
    cup.position.set(0, 0.03, cupZ);
    const topRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.130, 0.015, 6, 14)), wroughtIronMat);
    topRing.rotation.x = Math.PI * 0.5;
    topRing.position.set(0, 0.31, cupZ);
    for (let c = 0; c < 6; c++) {
      const bar = new THREE.Mesh(cageBarGeo, wroughtIronMat);
      bar.position.set(0, 0.04, cupZ);
      bar.rotation.y = (c / 6) * Math.PI * 2;
      g.add(bar);
    }

    // 紧实短柄与下弧支架直接咬合的底托锻铁帽（绝不悬空垂挂长木棍）
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.036, 0.34, 10)), agedOakMat);
    shaft.position.set(0, -0.14, cupZ);
    const shaftBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.048, 0.012, 6, 12)), brassMat);
    shaftBand.rotation.x = Math.PI * 0.5;
    shaftBand.position.set(0, -0.055, cupZ);
    const shaftCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.095, 8)), wroughtIronMat);
    shaftCap.rotation.x = Math.PI;
    shaftCap.position.set(0, -0.34, cupZ);
    const shaftLowerSocket = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.013, 6, 12)), wroughtIronMat);
    shaftLowerSocket.rotation.x = Math.PI * 0.5;
    shaftLowerSocket.position.set(0, -0.255, cupZ);

    // 内凹暗炭床 + 错落焦黑炭块 + 缝隙暗红余烬（严禁突出亮橙乒乓球）
    const coalBase = new THREE.Mesh(charcoalBaseGeo, charcoalMat);
    coalBase.position.set(0, 0.112, cupZ);
    const emberBedMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x260a04,
      emissive: 0xd9380a,
      emissiveIntensity: Math.min(1.05, 0.08 + 0.72 * startPower),
      roughness: 0.92,
      metalness: 0.04,
    }));
    const emberBed = new THREE.Mesh(emberBedGeo, emberBedMat);
    emberBed.position.set(0, 0.138, cupZ);
    g.add(
      anchorBeam, wallPlate, arm, scrollBrace, diagStrut, armCollar,
      dripBasin, dripWaxPool, dripRimRing,
      cup, topRing, shaft, shaftBand, shaftCap, shaftLowerSocket, coalBase, emberBed
    );

    const chunkOffsets = [
      [-0.042, 0.142, cupZ - 0.02, 1.15, 0.72, 0.92],
      [0.045, 0.146, cupZ + 0.02, 0.95, 0.82, 1.10],
      [0.008, 0.152, cupZ - 0.035, 1.05, 0.68, 0.85],
      [-0.028, 0.148, cupZ + 0.038, 0.88, 0.76, 1.02],
      [0.034, 0.140, cupZ - 0.022, 0.82, 0.65, 0.94],
      [-0.005, 0.156, cupZ + 0.012, 0.76, 0.70, 0.78],
    ];
    chunkOffsets.forEach(([cx, cy, cz, sx, sy, sz], ci) => {
      const ch = new THREE.Mesh(charcoalChunkGeo, charcoalMat);
      ch.position.set(cx, cy, cz);
      ch.scale.set(sx, sy, sz);
      ch.rotation.set(ci * 0.9, ci * 1.4, ci * 0.6);
      g.add(ch);
    });

    // 三层跳动火舌（保留色号 0xff4500/0xff9800/0xfff0a0 兼容 props 层自动探测叠加柔羽暖焰）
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
      cone.position.set(0, 0.42 - idx * 0.04, cupZ);
      g.add(cone);
      return cone;
    });

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || null,
      color: 0xff9f43,
      transparent: true,
      opacity: Math.min(0.68, 0.52 * startPower),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.name = 'cellar_torch_base_halo';
    halo.position.set(0, 0.42, cupZ + 0.01);
    halo.scale.set(1.95, 1.95, 1);
    g.add(halo);

    const light = new THREE.PointLight(0xff9238, 3.25 * startPower, 13.5, 1.55);
    light.position.set(0, 0.48, cupZ + 0.30);
    g.add(light);

    root.add(g);
    const tObj = {
      group: g,
      flames,
      haloMat,
      coalMat: emberBedMat,
      amberDripMat,
      amberWaxPoolMat,
      light,
      isDeep,
      isSteleTorch,
      targetPower: startPower,
      power: startPower,
      phase: x * 1.37 + z * 0.81,
      worldPos: new THREE.Vector3(x + Math.sin(rotY) * cupZ, y + 0.45, z + Math.cos(rotY) * cupZ),
    };
    torches.push(tObj);
    return tObj;
  }

  // 5 支拱墩壁挂火把（全部齐平于 y = 3.18 锚入平直石墩中段，彻底消灭柱 1 火焰穿插柱头！）
  createWallTorch({ x: -14.2, y: 3.18, z: -4.83, lit: true, initialPower: 1.0, name: 'cellar_torch_pier_0', anchorTarget: 'cellar_mid_pier_0' });
  createWallTorch({ x: -8.8, y: 3.18, z: -4.83, lit: true, initialPower: 1.0, name: 'cellar_torch_pier_1', anchorTarget: 'cellar_mid_pier_1' });
  const deepTorchA = createWallTorch({ x: 2.0, y: 3.18, z: -4.83, lit: true, initialPower: 0.90, isDeep: true, name: 'cellar_torch_pier_3', anchorTarget: 'cellar_mid_pier_3' });
  const deepTorchB = createWallTorch({ x: 7.4, y: 3.18, z: -4.83, lit: true, initialPower: 0.88, isDeep: true, name: 'cellar_torch_pier_4', anchorTarget: 'cellar_mid_pier_4' });
  createWallTorch({ x: 12.6, y: 3.18, z: -4.83, lit: true, initialPower: 1.0, name: 'cellar_torch_pier_5', anchorTarget: 'cellar_mid_pier_5' });

  // P0-1 修复：石碑仪式火把牢固正面锚定于初代公爵石碑一体化左侧实体附壁火炬石墩正面（z = -2.92，深入石墩 0.22m，柔和控光防左石框过曝！）
  const steleTorch = createWallTorch({
    x: 2.91,
    y: 2.52,
    z: -2.92,
    rotY: 0,
    lit: true,
    initialPower: 0.60,
    isSteleTorch: true,
    name: 'cellar_torch_stele',
    anchorTarget: 'cellar_stele_torch_pier_shaft',
  });

  // 3.2 柔和半透低粗糙度 PBR 湿润小水渍（有机羽化 alphaMap + 细腻微涟漪 bumpMap，彻底根除无反光死黑圆饼与硬黑边）
  const wetStainTex = createWetStainTextures(THREE, tracker);
  const puddleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x2a405a,
    alphaMap: wetStainTex.alphaMap,
    bumpMap: wetStainTex.bumpMap,
    bumpScale: 0.008,
    roughness: 0.08,
    metalness: 0.14,
    clearcoat: 0.88,
    clearcoatRoughness: 0.06,
    envMapIntensity: 0.72,
    transparent: true,
    opacity: wetStainTex.alphaMap ? 0.34 : 0.16,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));

  const puddleSpecs = [
    [-7.2, 0.95, 1.48, 0.94, 0.22],
    [-4.8, -1.72, 1.38, 0.82, -0.35],
    [7.6, 1.15, 1.45, 0.92, 0.41],
    [10.2, -0.55, 1.48, 0.88, -0.18],
  ];
  const puddleGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  puddleGeo.rotateX(-Math.PI * 0.5);
  puddleSpecs.forEach(([px, pz, sx, sz, ry]) => {
    const pm = new THREE.Mesh(puddleGeo, puddleMat);
    pm.position.set(px, 0.011, pz);
    pm.rotation.y = ry;
    pm.scale.set(sx, 1, sz);
    pm.renderOrder = 2;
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
    size: 0.052,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const frostPoints = new THREE.Points(frostGeo, frostMat);
  root.add(frostPoints);

  // 3.5 自定义粒子系统 B：火把飞溅细碎火星（96 粒，收敛尺寸至 0.075 严防前景过大糊状光斑）
  const emberCount = 96;
  const emberPos = new Float32Array(emberCount * 3);
  const emberLife = new Float32Array(emberCount);
  const emberTorchIdx = new Uint8Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberTorchIdx[i] = i % torches.length;
    emberLife[i] = rng();
    const tp = torches[emberTorchIdx[i]].worldPos;
    emberPos[i * 3] = tp.x;
    emberPos[i * 3 + 1] = tp.y + emberLife[i] * 1.1;
    emberPos[i * 3 + 2] = tp.z;
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('ember'),
    color: 0xffb35c,
    size: 0.075,
    transparent: true,
    opacity: 0.78,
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
    size: 0.24,
    transparent: true,
    opacity: 0.78,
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
    steleFrost: 0.10,        // 0.10 -> 0.0 水汽轻薄消散（消除灰白屏幕感）
    deepTorchesLit: false,
    fogClearFactor: 0,       // 0 = 寒雾轻笼，1 = 火把炽盛驱散寒雾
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
  addInterMarker(-4.8, -1.4, 0xd4b072); // 微交互③：轻叩百年橡木酒桶
  addInterMarker(-0.6, -1.6, 0xc8b48a); // 微交互④：点亮石窟深处火把（低饱和香槟淡光，杜绝刺眼泛黄脚环）
  addInterMarker(-8.8, -1.5, 0xd8c392); // 微交互⑤：查阅酒窖陈酿账簿

  const barrelDiscoveries = [
    '笃、笃——沉实闷响！酒栓缓缓滴落一滴「百年冰霜浆果酒」，木盆里荡开宝石红的微光涟漪，冷甜果香扑鼻。',
    '叩、叩——桶腹偏高处竟传出回音！这只巨桶藏着双层夹腔，里面隐约有金属盒轻碰的声响……先记在心里吧。',
    '轻敲黄铜龙头，渗出一缕醇厚焦糖香——这是公爵府老管家偷偷留给夫人的「秘藏苹果白兰地」！',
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
          deepTorchA.targetPower = 0.56;
          deepTorchB.targetPower = 0.54;
          this.prompt = '按 [E] 拨旺石窟深处壁挂火把 · 驱散地窖寒雾';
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

    // 1. 出口与微交互地面光环：收紧显示距（传送门 2.2m，交互星环 1.85m）并柔化亮度，杜绝出生点立足处泛黄细脚环干扰
    const updateProxEntry = (entry, phase, maxDist, opScale) => {
      const dist = Math.hypot(px - entry.x, pz - entry.z);
      if (dist > maxDist) {
        if (entry.ringMesh) {
          entry.ringMesh.visible = false;
          entry.ringMesh.material.uniforms.uOpacity.value = 0;
        }
      } else {
        entry.mk.update(elapsed + phase);
        if (entry.ringMesh) {
          const fade = THREE.MathUtils.smoothstep(maxDist - dist, 0.0, 1.0);
          entry.ringMesh.visible = fade > 0.01;
          entry.ringMesh.material.uniforms.uOpacity.value *= fade * opScale;
        }
      }
    };
    for (let i = 0; i < portalMarkerEntries.length; i++) updateProxEntry(portalMarkerEntries[i], 0, 2.2, 0.72);
    for (let i = 0; i < interMarkers.length; i++) updateProxEntry(interMarkers[i], i * 0.65, 1.85, 0.45);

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
    const targetFrost = state.steleDecoded ? 0.0 : 0.10;
    state.steleReveal += (targetReveal - state.steleReveal) * (1 - Math.exp(-clampDt * 0.95));
    state.steleFrost += (targetFrost - state.steleFrost) * (1 - Math.exp(-clampDt * 1.15));

    steleRuneMat.uniforms.uReveal.value = state.steleReveal;
    steleRuneMat.uniforms.uTime.value = elapsed;
    steleRuneMat.uniforms.uProximity.value = proxStele;
    steleFrostMat.uniforms.uOpacity.value = state.steleFrost;
    steleFrostMat.uniforms.uTime.value = elapsed;
    steleFrostMesh.visible = state.steleFrost > 0.012;
    steleRuneLight.intensity = 0.68 + state.steleReveal * 1.75 + proxStele * 0.36 + Math.sin(elapsed * 2.9) * 0.12;
    steleKeyLight.intensity = 2.15 + state.steleReveal * 0.45 + Math.sin(elapsed * 2.1) * 0.08;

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
      t.haloMat.opacity = Math.min(0.68, 0.52 * eff);
      t.coalMat.emissiveIntensity = Math.min(1.05, 0.08 + 0.72 * eff);
      if (t.amberDripMat) {
        t.amberDripMat.emissiveIntensity = Math.min(0.46, 0.08 + 0.32 * eff);
      }
      if (t.amberWaxPoolMat) {
        t.amberWaxPoolMat.emissiveIntensity = Math.min(0.56, 0.12 + 0.36 * eff);
      }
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

    // 6. 百年橡木酒桶轻叩震颤 + 宝石红酒滴落 + 接酒木盆柔羽同心波纹
    winePoolMat.uniforms.uTime.value = elapsed;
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
          const dropY = 0.64 - state.wineDropT * state.wineDropT * 0.44;
          heroBarrel.dropMesh.position.y = dropY;
        }
      }

      if (state.wineRippleT >= 0 && heroBarrel.rippleMat && heroBarrel.rippleMat.uniforms) {
        state.wineRippleT += clampDt * 1.35;
        if (state.wineRippleT >= 1.0) {
          heroBarrel.rippleMat.uniforms.uOpacity.value = 0.0;
          heroBarrel.rippleMat.uniforms.uProgress.value = 0.0;
          state.wineRippleT = -1;
        } else {
          heroBarrel.rippleMat.uniforms.uProgress.value = state.wineRippleT;
          const fade = Math.sin(state.wineRippleT * Math.PI) * (1.0 - state.wineRippleT * 0.45);
          heroBarrel.rippleMat.uniforms.uOpacity.value = fade * 0.46;
        }
      }
    }

    // 7. 昼夜 & 天气联动（灶火厨房光、长廊冷暖光、透气窗雷电闪、水洼雨润与低温寒雾）
    const kitchenWarm = 0.85 + env.sunFactor * 0.35 + env.duskFactor * 0.45 + Math.sin(elapsed * 6.8) * 0.08;
    kitchenLight.intensity = 3.2 * kitchenWarm;
    kitchenGlowMat.uniforms.uTime.value = elapsed;
    kitchenGlowMat.uniforms.uWarm.value = kitchenWarm;
    kitchenShaft.setState(env.nightFactor > 0.5 ? 0xffb862 : 0xffe0a3, 0.16 + 0.09 * kitchenWarm, elapsed);

    const hwColor = env.duskFactor > 0.45 ? 0xffcba0 : env.nightFactor > 0.5 ? 0x93c5fd : 0xe2ecff;
    hallwayLight.color.setHex(hwColor);
    hallwayLight.intensity = 1.7 + env.sunFactor * 0.65 + env.lightningFlash * 2.4;
    hwBackMat.emissive.setHex(hwColor);

    const ventOp = 0.045 + env.sunFactor * 0.04 + env.nightFactor * 0.035 + env.lightningFlash * 0.22;
    ventGlowMat.uniforms.uOpacity.value = Math.min(0.90, 0.32 + env.sunFactor * 0.22 + env.lightningFlash * 0.55);
    ventGlowMat.uniforms.uTint.value.setHex(env.duskFactor > 0.4 ? 0xe0b484 : 0x88b4e8);
    ventShaft.setState(env.duskFactor > 0.4 ? 0xf2c088 : 0x9ec5f8, ventOp, elapsed);

    // 柔和半透低粗糙度湿润小水渍随雨势与火把暖光轻度响应（零硬黑边）
    const basePuddleOp = wetStainTex.alphaMap ? 0.32 : 0.14;
    puddleMat.opacity = Math.min(0.42, basePuddleOp + (env.rainIntensity || 0) * 0.06 + state.fogClearFactor * 0.03);
    puddleMat.envMapIntensity = 0.68 + state.fogClearFactor * 0.16 + sp * 0.12;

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
        eArr[i * 3] = t.worldPos.x + Math.sin(elapsed * 4.5 + i * 2.1) * (0.08 + lt * 0.14);
        eArr[i * 3 + 1] = t.worldPos.y + lt * (0.95 + t.power * 0.42);
        eArr[i * 3 + 2] = t.worldPos.z + Math.cos(elapsed * 3.8 + i * 1.7) * 0.11;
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

// 严密对齐 cellar.js 6 根石墩与 near.js 收窄后的五跨深窖尖拱（halfW 同步收窄 0.12m，100% 避让石墩基座零互插！）
const GALLERY_BAYS = [
  { id: 'bay0', cx: -11.50, halfW: 1.54, springY: 3.55, apexY: 5.42 },
  { id: 'bay1', cx: -6.10, halfW: 1.54, springY: 3.55, apexY: 5.42 },
  { id: 'bay2', cx: -0.68, halfW: 1.48, springY: 3.40, apexY: 5.28 },
  { id: 'bay3', cx: 4.70, halfW: 1.58, springY: 3.60, apexY: 5.55 },
  { id: 'bay4', cx: 10.00, halfW: 1.52, springY: 3.55, apexY: 5.44 },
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
  // 1. 探测 cellar.js 后墙、踢脚石台、桶形拱顶后垂边、薄圆环与旧后墙透气窗，执行可逆五跨开拱
  // =========================================================================
  const found = {
    backWall: null,
    plinthBack: null,
    vaultCeiling: null,
    blindRings: [],
    backWallVent: null,
    backWallVentShaft: null,
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;

      // 优先探测旧后墙透气窗分组（已被深窖远廊取代，避免穿撞 2 号拱框与室外穿帮）
      if (obj.name === 'cellar_back_wall_vent') {
        found.backWallVent = obj;
        return;
      }
      if (!found.backWallVent && obj.isGroup && obj !== built.group) {
        obj.getWorldPosition(tmpWorld);
        if (
          Math.abs(tmpWorld.x - (-2.15)) < 0.22 &&
          Math.abs(tmpWorld.y - 5.72) < 0.22 &&
          Math.abs(tmpWorld.z - (-5.78)) < 0.22
        ) {
          found.backWallVent = obj;
          return;
        }
      }

      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      if (
        obj.name === 'cellar_back_wall_vent_shaft' ||
        (
          !found.backWallVentShaft &&
          obj.userData && obj.userData.isVolumetricShaft &&
          Math.abs(tmpWorld.x - (-2.15)) < 0.28 &&
          Math.abs(tmpWorld.z - (-3.35)) < 0.35
        )
      ) {
        found.backWallVentShaft = obj;
        return;
      }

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

  // 1d. P0-2 修复：可逆隐藏被深窖远廊取代的旧后墙透气窗与光束，并在实体西外墙高处重建
  //     （x = -16.46, y = 5.38, z = 1.45，位于长廊暗阶门拱顶上方 1.56m，严避厨房门与全部拱框）
  let westVentGlowMat = null;
  let westVentShaft = null;
  if (found.backWallVent) hideTemporarily(found.backWallVent);
  if (found.backWallVentShaft) hideTemporarily(found.backWallVentShaft);

  if (found.backWall) {
    const westVentGroup = new THREE.Group();
    westVentGroup.name = 'cellar_west_wall_vent';
    westVentGroup.position.set(-16.46, 5.38, 1.45);
    westVentGroup.rotation.y = Math.PI * 0.5;

    const ventOuterShape = new THREE.Shape();
    ventOuterShape.moveTo(-0.78, -0.36);
    ventOuterShape.lineTo(0.78, -0.36);
    ventOuterShape.lineTo(0.78, 0.04);
    ventOuterShape.absarc(0, 0.04, 0.78, 0, Math.PI, false);
    ventOuterShape.closePath();

    const ventHole = new THREE.Path();
    ventHole.moveTo(-0.56, -0.22);
    ventHole.lineTo(0.56, -0.22);
    ventHole.lineTo(0.56, 0.04);
    ventHole.absarc(0, 0.04, 0.56, 0, Math.PI, false);
    ventHole.closePath();
    ventOuterShape.holes.push(ventHole);

    const westSurroundGeo = tracker.geo(new THREE.ExtrudeGeometry(ventOuterShape, {
      depth: 0.30,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.032,
      bevelSegments: 2,
      curveSegments: 16,
    }));
    westSurroundGeo.translate(0, 0, -0.30);
    const westSurround = new THREE.Mesh(westSurroundGeo, revealStoneMat);

    const westSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.13, 0.40)), revealStoneMat);
    westSill.position.set(0, -0.38, -0.08);

    const westCavityMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1c2536,
      roughness: 0.94,
      metalness: 0.04,
      side: THREE.BackSide,
    }));
    const westCavity = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.86, 0.44)), westCavityMat);
    westCavity.position.set(0, 0.12, -0.24);

    const westOpenShape = new THREE.Shape();
    westOpenShape.moveTo(-0.57, -0.23);
    westOpenShape.lineTo(0.57, -0.23);
    westOpenShape.lineTo(0.57, 0.04);
    westOpenShape.absarc(0, 0.04, 0.57, 0, Math.PI, false);
    westOpenShape.closePath();
    const westBackGeo = tracker.geo(new THREE.ShapeGeometry(westOpenShape, 16));
    westVentGlowMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uOpacity: { value: 0.36 },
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
          float nx = vPos.x / 0.57;
          float ny = (vPos.y + 0.23) / 0.84;
          float center = 1.0 - smoothstep(0.14, 1.08, length(vec2(nx * 0.84, (ny - 0.52) * 1.15)));
          float skyGrad = smoothstep(0.0, 0.95, ny);
          vec3 deepNight = vec3(0.09, 0.15, 0.27);
          vec3 col = mix(deepNight, uTint, 0.35 + 0.62 * center * skyGrad);
          float alpha = clamp((0.45 + 0.55 * center) * uOpacity, 0.0, 0.88);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const westBack = new THREE.Mesh(westBackGeo, westVentGlowMat);
    westBack.position.set(0, 0, -0.38);

    const grilleZ = -0.14;
    [-0.28, 0, 0.28].forEach((gx) => {
      const topY = 0.04 + Math.sqrt(Math.max(0.01, 0.55 * 0.55 - gx * gx));
      const barH = topY + 0.23;
      const vBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, barH, 6)), deepIronMat);
      vBar.position.set(gx, -0.23 + barH * 0.5, grilleZ);
      const boss = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.040, 0.040, 0.040)), deepIronMat);
      boss.position.set(gx, 0.06, grilleZ);
      westVentGroup.add(vBar, boss);
    });
    const westTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.030, 0.030)), deepIronMat);
    westTransom.position.set(0, 0.06, grilleZ);
    const westArchBar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.52, 0.015, 6, 18, Math.PI)), deepIronMat);
    westArchBar.position.set(0, 0.04, grilleZ);

    westVentGroup.add(westSurround, westSill, westCavity, westBack, westTransom, westArchBar);
    group.add(westVentGroup);

    if (typeof H.createVolumetricShaft === 'function') {
      westVentShaft = H.createVolumetricShaft(tracker, {
        topR: 0.34,
        botR: 1.25,
        height: 6.4,
        color: 0x9ec5f8,
        opacity: 0.052,
      });
      westVentShaft.mesh.position.set(-14.1, 3.05, 1.45);
      westVentShaft.mesh.rotation.set(0, 0, 0.72);
      group.add(westVentShaft.mesh);
    }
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
    { x: -13.8, y: 3.45, z: 1.45, w: 2.2, h: 3.2, d: 1.8, count: 22, colors: [0xcbd5e1, 0xbae6fd, 0xfef3c7], seed: 701 },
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

    // 5c. 西外墙透气窗冷月辉光与柔和月光束昼夜联动
    if (westVentGlowMat) {
      westVentGlowMat.uniforms.uOpacity.value = Math.min(0.84, 0.30 + sun * 0.20 + lightning * 0.45);
      westVentGlowMat.uniforms.uTint.value.setHex(dusk > 0.4 ? 0xe0b484 : 0x88b4e8);
    }
    if (westVentShaft && typeof westVentShaft.setState === 'function') {
      const ventOp = 0.040 + sun * 0.032 + night * 0.028 + lightning * 0.16;
      westVentShaft.setState(dusk > 0.4 ? 0xf2c088 : 0x9ec5f8, ventOp, elapsed);
    }

    // 5d. 远廊轻盈体积浮尘更新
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

// 五跨后墙哥特石拱框跨宽统一收窄 0.24m（与 far.js GALLERY_BAYS 严密同轴），彻底避开左右石墩基座零互插！
const BACK_ARCH_BAYS = [
  { x: -11.50, w: 3.08, h: 5.50 },
  { x: -6.10, w: 3.08, h: 5.50 },
  { x: -0.68, w: 2.96, h: 5.36 },
  { x: 4.70, w: 3.16, h: 5.62 },
  { x: 10.00, w: 3.04, h: 5.52 },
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
  // 程序化做旧石材、主角双靴双层接触阴影贴图与 3D 悬链线锻铁链构造器（无 DOM 兜底安全）
  // =========================================================================
  function createWeatheredBollardStoneTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');
    if (!g) return null;

    // 底部湿暗青灰 -> 中上段风化青灰石质（融入秘训石碑与青石砖，杜绝白石膏塑料感）
    const grad = g.createLinearGradient(0, sz, 0, 0);
    grad.addColorStop(0.0, '#2a3342');
    grad.addColorStop(0.28, '#3d495b');
    grad.addColorStop(0.70, '#4f5d72');
    grad.addColorStop(1.0, '#5a687e');
    g.fillStyle = grad;
    g.fillRect(0, 0, sz, sz);

    // 8 道环绕竖向古典凹槽柱饰线明暗
    const flutes = 8;
    const fw = sz / flutes;
    for (let i = 0; i < flutes; i++) {
      const fx = i * fw;
      const fg = g.createLinearGradient(fx, 0, fx + fw, 0);
      fg.addColorStop(0.0, 'rgba(18, 24, 34, 0.36)');
      fg.addColorStop(0.22, 'rgba(140, 158, 182, 0.14)');
      fg.addColorStop(0.55, 'rgba(30, 38, 52, 0.18)');
      fg.addColorStop(0.85, 'rgba(130, 148, 172, 0.10)');
      fg.addColorStop(1.0, 'rgba(16, 22, 32, 0.38)');
      g.fillStyle = fg;
      g.fillRect(fx, 44, fw, sz - 92);
    }

    // 细密风化凿点、矿物颗粒与微弱青苔浸润
    let seed = 42817;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 420; i++) {
      const px = rand() * sz;
      const py = rand() * sz;
      const r = 1.2 + rand() * 4.5;
      const dark = rand() > 0.38;
      g.fillStyle = dark
        ? `rgba(18, 24, 34, ${(0.08 + rand() * 0.14).toFixed(3)})`
        : `rgba(155, 168, 186, ${(0.05 + rand() * 0.08).toFixed(3)})`;
      g.fillRect(px, py, r, r * 0.8);
    }
    // 底部轻度潮湿苔痕
    for (let i = 0; i < 18; i++) {
      const mx = rand() * sz;
      const my = sz * (0.72 + rand() * 0.26);
      const mr = 8 + rand() * 18;
      const mg = g.createRadialGradient(mx, my, 1, mx, my, mr);
      mg.addColorStop(0.0, 'rgba(38, 62, 50, 0.32)');
      mg.addColorStop(1.0, 'rgba(38, 62, 50, 0.0)');
      g.fillStyle = mg;
      g.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function createOuterFootShadowTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 256;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, w, h);

    g.save();
    g.translate(w * 0.5, h * 0.5);
    g.scale(w * 0.46, h * 0.45);
    const rg = g.createRadialGradient(0, 0, 0.04, 0, 0, 1.0);
    rg.addColorStop(0.0, 'rgba(4, 10, 20, 0.92)');
    rg.addColorStop(0.36, 'rgba(5, 12, 24, 0.62)');
    rg.addColorStop(0.72, 'rgba(6, 14, 28, 0.20)');
    rg.addColorStop(1.0, 'rgba(6, 14, 28, 0.0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(0, 0, 1.0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function createTwinBootCoreShadowTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 256;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, w, h);

    const drawBootSpot = (cx, cy, rx, ry, rot, a0, a1) => {
      g.save();
      g.translate(cx, cy);
      if (rot) g.rotate(rot);
      g.scale(rx, ry);
      const rg = g.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
      rg.addColorStop(0.0, `rgba(3, 8, 16, ${a0})`);
      rg.addColorStop(0.52, `rgba(4, 10, 20, ${a1})`);
      rg.addColorStop(0.84, `rgba(5, 12, 24, ${(a1 * 0.24).toFixed(3)})`);
      rg.addColorStop(1.0, 'rgba(5, 12, 24, 0.0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(0, 0, 1.0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };

    // 双靴间裙摆下连贯暗影底座（消除双点割裂）
    drawBootSpot(127, 65, 92, 34, 0, 0.56, 0.24);
    // 左靴底紧实高浓度深青黑核心接触影（对应 width=1.38m -> x≈-0.285m -> u≈0.293 -> cx=75）
    drawBootSpot(75, 64, 42, 23, -0.06, 0.96, 0.58);
    // 右靴底紧实高浓度深青黑核心接触影（对应 x≈+0.265m -> u≈0.692 -> cx=177）
    drawBootSpot(177, 64, 42, 23, 0.06, 0.96, 0.58);
    // 足跟后缘补深（压住湿润青石砖蓝白反光缝）
    drawBootSpot(126, 61, 48, 20, 0, 0.64, 0.26);

    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 共享 3D 锻铁椭圆环扣几何体（局部 X 为链条切线主轴，配合交替绕 X 旋转 90° 呈现真实咬合铁链）
  const chainLinkUnitGeo = tracker.geo(new THREE.TorusGeometry(0.034, 0.0092, 8, 16));
  chainLinkUnitGeo.scale(1.38, 0.84, 1.0);

  /**
   * 构造物理重力悬链线（catenary curve）+ 交替旋转 90° 的 3D 锻铁环扣链节 InstancedMesh
   */
  function buildCatenaryIronChain(pStart, pEnd, {
    sag = 0.26,
    linkCount = 32,
    linkScale = 1.0,
    zBow = 0.02,
    mat,
  } = {}) {
    const a = 1.65;
    const coshA = Math.cosh(a);
    const evalCat = (u, target) => {
      const s = 2 * u - 1;
      const catFactor = 1.0 - (Math.cosh(a * s) - 1.0) / (coshA - 1.0);
      const x = pStart.x + (pEnd.x - pStart.x) * u;
      const y = pStart.y + (pEnd.y - pStart.y) * u - sag * catFactor;
      const z = pStart.z + (pEnd.z - pStart.z) * u + zBow * Math.sin(u * Math.PI);
      return target.set(x, y, z);
    };

    // 预采样 128 段弧长表，确保每个环扣沿悬链线严格等距咬合
    const samples = 128;
    const pts = [];
    const cumLen = new Float32Array(samples + 1);
    let totalLen = 0;
    for (let i = 0; i <= samples; i++) {
      const p = evalCat(i / samples, new THREE.Vector3());
      pts.push(p);
      if (i > 0) totalLen += p.distanceTo(pts[i - 1]);
      cumLen[i] = totalLen;
    }

    const sampleAtDist = (dist, out) => {
      const clamped = Math.max(0, Math.min(totalLen, dist));
      let lo = 0;
      let hi = samples;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (cumLen[mid] <= clamped) lo = mid;
        else hi = mid;
      }
      const span = Math.max(1e-6, cumLen[hi] - cumLen[lo]);
      const t = (clamped - cumLen[lo]) / span;
      return out.lerpVectors(pts[lo], pts[hi], t);
    };

    const count = Math.max(4, linkCount);
    const inst = new THREE.InstancedMesh(chainLinkUnitGeo, mat, count);
    inst.castShadow = true;

    const pCur = new THREE.Vector3();
    const pPrev = new THREE.Vector3();
    const pNext = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const upRef = new THREE.Vector3(0, 1, 0);
    const normal = new THREE.Vector3();
    const binormal = new THREE.Vector3();
    const basisMat = new THREE.Matrix4();
    const twistQuat = new THREE.Quaternion();
    const baseQuat = new THREE.Quaternion();
    const scaleVec = new THREE.Vector3(linkScale, linkScale, linkScale);
    const localX = new THREE.Vector3(1, 0, 0);
    const instMat = new THREE.Matrix4();
    const stepD = totalLen / count;

    for (let i = 0; i < count; i++) {
      const dMid = (i + 0.5) * stepD;
      sampleAtDist(dMid, pCur);
      sampleAtDist(Math.max(0, dMid - stepD * 0.45), pPrev);
      sampleAtDist(Math.min(totalLen, dMid + stepD * 0.45), pNext);
      tangent.subVectors(pNext, pPrev);
      if (tangent.lengthSq() < 1e-8) tangent.set(1, 0, 0);
      else tangent.normalize();

      // 构建无翻折正交基：X = tangent, Y = normal, Z = binormal
      if (Math.abs(tangent.dot(upRef)) > 0.96) {
        binormal.crossVectors(tangent, new THREE.Vector3(0, 0, 1)).normalize();
      } else {
        binormal.crossVectors(tangent, upRef).normalize();
      }
      normal.crossVectors(binormal, tangent).normalize();
      basisMat.makeBasis(tangent, normal, binormal);
      baseQuat.setFromRotationMatrix(basisMat);

      // 奇偶链节严格交替绕切线轴旋转 90°（外加微小 0.14 rad 透视倾斜让两向环面都受光）
      const twistAngle = (i % 2 === 0 ? 0.14 : Math.PI * 0.5 + 0.14);
      twistQuat.setFromAxisAngle(localX, twistAngle);
      baseQuat.multiply(twistQuat);

      instMat.compose(pCur, baseQuat, scaleVec);
      inst.setMatrixAt(i, instMat);
    }
    inst.instanceMatrix.needsUpdate = true;
    return inst;
  }

  // =========================================================================
  // 共享冷峻地窖 PBR 材质库（全部托管于 tracker）
  // =========================================================================
  const bollardStoneTex = createWeatheredBollardStoneTex();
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
    bollardWeatheredStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: bollardStoneTex ? 0x9aa6b8 : 0x4d596c,
      map: bollardStoneTex,
      bumpMap: ashlarBump,
      bumpScale: 0.044,
      roughnessMap: ashlarRough,
      roughness: 0.88,
      metalness: 0.05,
    })),
    bollardBaseStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3f4a5c,
      bumpMap: ashlarBump,
      bumpScale: 0.042,
      roughnessMap: ashlarRough,
      roughness: 0.90,
      metalness: 0.05,
    })),
    chainIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2c3442,
      bumpMap: ironBump,
      bumpScale: 0.022,
      roughnessMap: ironRough,
      roughness: 0.36,
      metalness: 0.88,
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
  // 0. P1-2 修复：可逆隐藏原场景粗糙低模青苔方块，替换为带明确立体厚度(0.044~0.062m)、
  //    边缘圆润斜倒角、光滑微凸顶面的深冷青灰湿润垫石（0x3e4b5d~0x4d5b6e, roughness 0.26~0.30）
  //    + 石块边缘高低错落的小型细碎立体苔簇，彻底告别扁平硬边暗绿剪纸贴片！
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
    // 构造圆润斜倒角、光滑微凸顶面的真立体湿润青灰垫石几何体（底面严格 y = 0 贴地，顶高 totalH ∈ [0.048, 0.058]）
    function makeWetBeveledPadStoneGeo(verts2D, totalH, domeLift = 0.008) {
      const sh = new THREE.Shape();
      const n = verts2D.length;
      const mid = (a, b) => [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
      const start = mid(verts2D[n - 1], verts2D[0]);
      sh.moveTo(start[0], start[1]);
      for (let k = 0; k < n; k++) {
        const cur = verts2D[k];
        const nxt = verts2D[(k + 1) % n];
        const m = mid(cur, nxt);
        sh.quadraticCurveTo(cur[0], cur[1], m[0], m[1]);
      }
      sh.closePath();

      const bt = Math.min(0.013, totalH * 0.28);
      const bs = 0.017;
      const bodyH = Math.max(0.014, totalH - bt * 2.0);
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth: bodyH,
        bevelEnabled: true,
        bevelThickness: bt,
        bevelSize: bs,
        bevelSegments: 3,
        curveSegments: 10,
      });
      // 将挤出范围从 [-bt, bodyH + bt] 平移到 [0, totalH]，再旋转至 Y 朝上
      geo.translate(0, 0, bt);
      geo.rotateX(-Math.PI * 0.5);

      // 计算水平半径并施加平滑柔和的微凸顶面枕形曲线（底面锁死 y = 0 贴地零悬浮）
      let maxR = 0.05;
      const pos = geo.attributes.position;
      for (let vi = 0; vi < pos.count; vi++) {
        const rr = Math.hypot(pos.getX(vi), pos.getZ(vi));
        if (rr > maxR) maxR = rr;
      }
      for (let vi = 0; vi < pos.count; vi++) {
        const vx = pos.getX(vi);
        const vy = pos.getY(vi);
        const vz = pos.getZ(vi);
        if (vy <= 0.0015) {
          pos.setY(vi, 0);
        } else if (vy > totalH * 0.55) {
          const topWeight = Math.min(1, Math.max(0, (vy - totalH * 0.55) / (totalH * 0.45)));
          const rNorm = Math.min(1, Math.hypot(vx, vz) / maxR);
          const pillow = Math.pow(Math.cos(rNorm * Math.PI * 0.5), 1.45) * domeLift * topWeight;
          pos.setY(vi, vy + pillow);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return tracker.geo(geo);
    }

    // 构造石缝边缘高低错落的小型细碎立体苔簇绒球（高度与半径饱满立体，绝非扁平贴片）
    function makeFineMossTuftGeo(rx, ry, rz, seed) {
      const geo = new THREE.IcosahedronGeometry(1.0, 2);
      const pos = geo.attributes.position;
      const s = (seed * 9301 + 49297) >>> 0;
      const hash = (x, y, z) => {
        const qx = Math.round(x * 100);
        const qy = Math.round(y * 100);
        const qz = Math.round(z * 100);
        let h = (Math.imul(qx, 374761393) ^ Math.imul(qy, 668265263) ^ Math.imul(qz, 2147483647) ^ s) >>> 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
        return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
      };
      for (let vi = 0; vi < pos.count; vi++) {
        const vx = pos.getX(vi);
        const vy = pos.getY(vi);
        const vz = pos.getZ(vi);
        const n = 0.84 + hash(vx, vy, vz) * 0.30;
        const nx = vx * rx * n;
        const nz = vz * rz * n;
        const ny = vy >= 0 ? vy * ry * n : vy * ry * 0.16;
        pos.setXYZ(vi, nx, ny, nz);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return tracker.geo(geo);
    }

    // 3 款天然圆角斜倒角湿润青灰垫石变体（基础厚度 0.048~0.052m + 微凸枕面 0.008~0.009m -> 缩放后实测世界高严格落于 0.044~0.061m）
    const wetPadStoneGeos = [
      makeWetBeveledPadStoneGeo([
        [-0.17, -0.11], [0.02, -0.14], [0.18, -0.09],
        [0.19, 0.07], [0.05, 0.13], [-0.15, 0.10],
      ], 0.052, 0.009),
      makeWetBeveledPadStoneGeo([
        [-0.14, -0.12], [0.08, -0.13], [0.16, -0.02],
        [0.12, 0.11], [-0.07, 0.13], [-0.17, 0.03],
      ], 0.050, 0.008),
      makeWetBeveledPadStoneGeo([
        [-0.15, -0.09], [0.04, -0.11], [0.15, -0.05],
        [0.13, 0.08], [-0.03, 0.11], [-0.16, 0.05],
      ], 0.049, 0.008),
    ];

    const fineMossGeos = [
      makeFineMossTuftGeo(0.048, 0.052, 0.042, 733),
      makeFineMossTuftGeo(0.034, 0.044, 0.032, 919),
    ];

    // 深冷青灰湿润石材三色阶（与周边青灰石砖色相一致、绝不发暗绿！roughness 0.26~0.30 带潮湿石面柔和反光）
    const wetPadStoneMats = [
      tracker.mat(new THREE.MeshStandardMaterial({
        name: 'cellar_wet_pad_stone_mat_deep',
        color: 0x3e4b5d,
        bumpMap: cobbleBump,
        bumpScale: 0.014,
        roughness: 0.28,
        metalness: 0.06,
        envMapIntensity: 0.72,
      })),
      tracker.mat(new THREE.MeshStandardMaterial({
        name: 'cellar_wet_pad_stone_mat_mid',
        color: 0x465468,
        bumpMap: cobbleBump,
        bumpScale: 0.012,
        roughness: 0.26,
        metalness: 0.06,
        envMapIntensity: 0.76,
      })),
      tracker.mat(new THREE.MeshStandardMaterial({
        name: 'cellar_wet_pad_stone_mat_cool',
        color: 0x4d5b6e,
        bumpMap: cobbleBump,
        bumpScale: 0.014,
        roughness: 0.30,
        metalness: 0.05,
        envMapIntensity: 0.68,
      })),
    ];

    const mossDeepMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x365242,
      bumpMap: cobbleBump,
      bumpScale: 0.018,
      roughness: 0.89,
      metalness: 0.02,
      envMapIntensity: 0.34,
    }));
    const mossHighlightMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4a6c54,
      bumpMap: cobbleBump,
      bumpScale: 0.016,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.36,
    }));

    let steleClusterIdx = 0;
    const steleSlotXs = [3.14, 3.80, 4.46];
    for (let i = 0; i < hiddenMossCoords.length; i++) {
      const mc = hiddenMossCoords[i];
      const isStele = Math.abs(mc.x - 3.8) < 1.3 && mc.z > -3.5;
      const clusterG = new THREE.Group();
      clusterG.name = `cellar_wet_stone_moss_cluster_${i}`;
      // 石碑底座垫石均匀排布于 [3.14, 3.80, 4.46] / z = -2.54，100% 远离左右护柱 (2.42/5.18) 且三簇互不擦边；石墩垫石齐平于 z = -4.12 避让石墩基座！
      const cx = isStele ? steleSlotXs[steleClusterIdx++ % steleSlotXs.length] : mc.x;
      const cz = isStele ? -2.54 : Math.max(mc.z, -4.12);
      clusterG.position.set(cx, 0, cz);

      let seed = (401 + i * 37) >>> 0;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      // 规整错落放置 2~4 块带明确立体厚度与圆润倒角的湿润青灰垫石（彼此留缝、绝不乱叠成扁片）
      const stoneSlots = isStele
        ? [
          { x: -0.12, z: 0.02, sx: 0.80, sy: 0.88, sz: 0.80, ry: 0.24 },
          { x: 0.12, z: -0.02, sx: 0.74, sy: 0.84, sz: 0.74, ry: -0.42 },
        ]
        : [
          { x: -0.44, z: 0.04, sx: 0.96, sy: 0.96, sz: 0.92, ry: 0.18 },
          { x: -0.08, z: -0.05, sx: 1.06, sy: 1.02, sz: 1.00, ry: -0.26 },
          { x: 0.28, z: 0.06, sx: 0.92, sy: 0.92, sz: 0.88, ry: 0.44 },
          { x: 0.56, z: -0.03, sx: 0.78, sy: 0.88, sz: 0.80, ry: -0.58 },
        ];

      for (let s = 0; s < stoneSlots.length; s++) {
        const slot = stoneSlots[s];
        const geoIdx = (i + s) % wetPadStoneGeos.length;
        const matIdx = (i + s * 2) % wetPadStoneMats.length;
        const st = new THREE.Mesh(wetPadStoneGeos[geoIdx], wetPadStoneMats[matIdx]);
        st.name = `cellar_wet_pad_stone_${i}_${s}`;
        const jx = (rand() - 0.5) * 0.05;
        const jz = (rand() - 0.5) * 0.04;
        const scX = slot.sx * (0.94 + rand() * 0.12);
        const scY = slot.sy * (0.94 + rand() * 0.14);
        const scZ = slot.sz * (0.94 + rand() * 0.12);
        const sx = slot.x + jx;
        const sz = slot.z + jz;
        st.position.set(sx, 0.0, sz);
        st.rotation.y = slot.ry + (rand() - 0.5) * 0.28;
        st.scale.set(scX, scY, scZ);
        st.castShadow = true;
        st.receiveShadow = true;
        clusterG.add(st);

        // 在每块湿润垫石的边缘/石缝夹角处，错落衔接 2~3 粒高低起伏的小型细碎立体苔簇（绝不盖死石面！）
        const edgeTufts = isStele ? 2 : (s % 2 === 0 ? 3 : 2);
        for (let m = 0; m < edgeTufts; m++) {
          const useFine = m === edgeTufts - 1;
          const ang = slot.ry + (m / edgeTufts) * Math.PI * 2 + (rand() - 0.5) * 0.75;
          const edgeR = (0.145 + rand() * 0.045) * Math.max(scX, scZ);
          const puff = new THREE.Mesh(
            useFine ? fineMossGeos[1] : fineMossGeos[0],
            useFine ? mossHighlightMat : mossDeepMat
          );
          puff.name = `cellar_stone_edge_moss_${i}_${s}_${m}`;
          const mSc = (useFine ? 0.68 : 0.82) + rand() * 0.36;
          puff.position.set(
            sx + Math.cos(ang) * edgeR,
            0.006 + (useFine ? 0.010 : 0.004),
            sz + Math.sin(ang) * edgeR * 0.82
          );
          puff.rotation.set((rand() - 0.5) * 0.16, rand() * Math.PI * 2, (rand() - 0.5) * 0.16);
          puff.scale.set(mSc * (0.88 + rand() * 0.24), mSc * (0.85 + rand() * 0.45), mSc * (0.88 + rand() * 0.24));
          puff.receiveShadow = true;
          clusterG.add(puff);
        }
      }

      // 极柔和低浓度贴地微 AO（opacity = 0.16，衬托立体垫石厚度，绝无死黑硬边）
      const softAo = H.createContactShadowDecal(tracker, {
        w: isStele ? 0.74 : 1.38,
        d: isStele ? 0.38 : 0.44,
        opacity: 0.16,
        shape: 'oval',
        y: 0.006,
        color: 0x0e1624,
      });
      clusterG.add(softAo);
      group.add(clusterG);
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
    arch.position.set(fb.x, 0.05, frontArchZ);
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

    // 柱身小铸铁挂环 + 贴实拱背实心石环的锻铁锚板与垂挂弧形铁链（零悬空、零离拱）
    const hook = new THREE.Mesh(ringHookGeo, mats.forgedIron);
    hook.position.set(px, 3.05, frontArchZ - 0.43);
    fgGroup.add(hook);

    const sideSign = px < 0 ? 1 : -1;
    const chainPStart = new THREE.Vector3(px + sideSign * 0.46, 5.05, frontArchZ - 0.31);
    const chainPEnd = new THREE.Vector3(px + sideSign * 1.88, 6.02, frontArchZ - 0.31);
    const anchorPlateGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.08));
    const anchorEyeGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.013, 6, 12));
    [chainPStart, chainPEnd].forEach((ap) => {
      const aPlate = new THREE.Mesh(anchorPlateGeo, mats.forgedIron);
      aPlate.position.set(ap.x, ap.y, frontArchZ - 0.28);
      const aEye = new THREE.Mesh(anchorEyeGeo, mats.forgedIron);
      aEye.rotation.y = Math.PI * 0.5;
      aEye.position.set(ap.x, ap.y, frontArchZ - 0.315);
      fgGroup.add(aPlate, aEye);
    });
    const fgChain = buildCatenaryIronChain(
      chainPStart,
      chainPEnd,
      { sag: 0.34, linkCount: 22, linkScale: 0.96, zBow: -0.02, mat: mats.chainIron }
    );
    fgGroup.add(fgChain);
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
    bayArch.position.set(bb.x, 0.05, -5.68);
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

  // 2d. 4 座下排百年橡木巨桶石砌托座与铁艺锚固抱角（与 scenes/cellar.js 新坐标/比例 0.82~0.86 严格 1:1 同步，零穿柱零穿架！）
  const lowerBarrels = [
    { x: -10.82, z: -3.22, ry: 0.08, s: 0.84 },
    { x: -7.12, z: -3.20, ry: 0.02, s: 0.82 },
    { x: -4.96, z: -3.18, ry: 0.0, s: 0.86 },
    { x: -1.72, z: -3.22, ry: -0.04, s: 0.82 },
  ];
  const cradleSlabGeo = tracker.geo(new THREE.BoxGeometry(1.70, 0.10, 1.56));
  const cradleIronGeo = tracker.geo(new THREE.BoxGeometry(0.13, 0.16, 0.28));

  for (let i = 0; i < lowerBarrels.length; i++) {
    const lb = lowerBarrels[i];
    const cg = new THREE.Group();
    cg.position.set(lb.x, 0, lb.z);
    cg.rotation.y = lb.ry;
    cg.scale.setScalar(lb.s);

    const slab = new THREE.Mesh(cradleSlabGeo, mats.cobbleCradle);
    slab.position.y = 0.050;
    slab.receiveShadow = true;
    cg.add(slab);

    [[-0.76, -0.56], [0.76, -0.56], [-0.76, 0.56], [0.76, 0.56]].forEach(([ix, iz]) => {
      const bracket = new THREE.Mesh(cradleIronGeo, mats.forgedIron);
      bracket.position.set(ix, 0.10, iz);
      cg.add(bracket);
    });
    midGroup.add(cg);
  }

  // P0 修复：彻底删除 near.js 重复上层木托梁与斜楔木块（由 scenes/cellar.js 一体化弧形凹槽橡木高架唯一承托，杜绝双木架重影！），仅保留柔和接地阴影
  [
    { gx: -6.06, gz: -3.20, w: 0.56, d: 1.32 },
    { gx: -3.34, gz: -3.20, w: 1.12, d: 1.32 },
  ].forEach(({ gx, gz, w, d }) => {
    addContactShadow(gx, gz, w, d, 0.40, { shape: 'rect', y: 0.009 });
  });

  // 2e. P1-1 修复：初代公爵石碑前深青灰做旧风化石材护柱（带柱饰线、八角石座、锻铁耳扣）
  //     + 真实物理重力下垂悬链线（catenary curve）& 交替旋转 90° 的 3D 锻铁 TorusGeometry 环扣链节
  const bollardPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.165, 0.195, 0.13, 8));
  const bollardProfile = [
    new THREE.Vector2(0.002, 0.11),
    new THREE.Vector2(0.158, 0.11),
    new THREE.Vector2(0.152, 0.16),
    new THREE.Vector2(0.122, 0.20),
    new THREE.Vector2(0.132, 0.23),
    new THREE.Vector2(0.112, 0.26),
    new THREE.Vector2(0.104, 0.52),
    new THREE.Vector2(0.124, 0.55),
    new THREE.Vector2(0.108, 0.58),
    new THREE.Vector2(0.140, 0.63),
    new THREE.Vector2(0.136, 0.67),
    new THREE.Vector2(0.098, 0.72),
    new THREE.Vector2(0.056, 0.76),
    new THREE.Vector2(0.002, 0.78),
  ];
  const bollardGeo = tracker.geo(new THREE.LatheGeometry(bollardProfile, 16));
  const bollardFluteRibGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.25, 0.020));
  const bollardCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.116, 0.116, 0.042, 16));
  const bollardEyeletGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.009, 8, 14));
  const bollardMoldingRingGeo = tracker.geo(new THREE.TorusGeometry(0.128, 0.012, 6, 16));
  bollardMoldingRingGeo.rotateX(Math.PI * 0.5);

  [2.42, 5.18].forEach((bx) => {
    const bolG = new THREE.Group();
    bolG.name = bx < 3.8 ? 'cellar_stele_bollard_left' : 'cellar_stele_bollard_right';
    bolG.position.set(bx, 0, -2.36);

    // 深青灰八角切角石座 + 做旧风化石柱本体
    const plinth = new THREE.Mesh(bollardPlinthGeo, mats.bollardBaseStone);
    plinth.position.y = 0.065;
    plinth.rotation.y = Math.PI / 8;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const bol = new THREE.Mesh(bollardGeo, mats.bollardWeatheredStone);
    bol.castShadow = true;
    bol.receiveShadow = true;

    // 环绕柱身 8 道立体浮雕石棱饰线 + 上下石环线脚
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(bollardFluteRibGeo, mats.bollardBaseStone);
      rib.position.set(Math.cos(a) * 0.108, 0.39, Math.sin(a) * 0.108);
      rib.rotation.y = -a;
      bolG.add(rib);
    }
    const lowerRing = new THREE.Mesh(bollardMoldingRingGeo, mats.bollardBaseStone);
    lowerRing.position.y = 0.22;
    const upperRing = new THREE.Mesh(bollardMoldingRingGeo, mats.bollardBaseStone);
    upperRing.position.y = 0.635;

    // 锻铁箍环 + 面向中轴的实心锻铁 U 形挂环耳扣
    const collar = new THREE.Mesh(bollardCollarGeo, mats.chainIron);
    collar.position.y = 0.565;
    const innerDir = bx < 3.8 ? 1 : -1;
    const eyelet = new THREE.Mesh(bollardEyeletGeo, mats.chainIron);
    eyelet.position.set(innerDir * 0.125, 0.565, 0);
    eyelet.rotation.y = Math.PI * 0.5;

    bolG.add(plinth, bol, lowerRing, upperRing, collar, eyelet);
    midGroup.add(bolG);
    // P1-2：护栏矮柱底部采用柔和径向渐隐低浓度 AO（杜绝硬黑椭圆饼）
    addContactShadow(bx, -2.36, 0.44, 0.44, 0.24, { shape: 'oval', y: 0.008, color: 0x111a2a });
  });

  // 物理重力悬链线（catenary curve，垂深 sag = 0.27m，最低点 y ≈ 0.295m）+ 36 节交替旋转 90° 锻铁环扣链
  const steleChain = buildCatenaryIronChain(
    new THREE.Vector3(2.555, 0.565, -2.36),
    new THREE.Vector3(5.045, 0.565, -2.36),
    { sag: 0.27, linkCount: 36, linkScale: 1.0, zBow: 0.025, mat: mats.chainIron }
  );
  steleChain.name = 'cellar_stele_catenary_chain';
  midGroup.add(steleChain);

  // =========================================================================
  // 3. R4 全景接地接触阴影贴片（H.createContactShadowDecal）：全量覆盖，零悬浮感
  //    （地坪潮湿光泽已统一交由 scenes/cellar.js 轻薄暗石湿痕渲染，零双层水镜）
  // =========================================================================

  // 3a. 全部 6 根后壁主石墩底部（柔化浓度避免与苔簇叠加发黑）
  for (let i = 0; i < ARCH_PIER_XS.length; i++) {
    addContactShadow(ARCH_PIER_XS[i], -5.32, 1.92, 1.88, 0.40, { shape: 'rect', y: 0.008, color: 0x0f1828 });
  }

  // 3b. 4 座下排百年橡木巨桶石托座 + 各座前端滴酒木盆（同步新坐标与紧凑 1.13*s 滴盆距离）
  for (let i = 0; i < lowerBarrels.length; i++) {
    const lb = lowerBarrels[i];
    addContactShadow(lb.x, lb.z, 2.15 * lb.s, 2.05 * lb.s, 0.46, { shape: 'rect', y: 0.009, rotY: lb.ry });
    const tubX = lb.x + Math.sin(lb.ry) * 1.13 * lb.s;
    const tubZ = lb.z + Math.cos(lb.ry) * 1.13 * lb.s;
    addContactShadow(tubX, tubZ, 0.70 * lb.s, 0.70 * lb.s, 0.34, { shape: 'oval', y: 0.010 });
  }

  // 3c. 2 座立式苹果白兰地小木桶（同步无穿模新位）
  addContactShadow(-12.75, -2.95, 0.94, 0.94, 0.36);
  addContactShadow(8.42, -3.55, 0.94, 0.94, 0.36);

  // 3d. 4 座高大储酒格架底部（严密对齐居中无穿模新布局）
  [
    { x: -11.50, z: -4.94, w: 2.06 },
    { x: -6.10, z: -4.94, w: 2.06 },
    { x: -0.70, z: -4.94, w: 2.06 },
    { x: 10.00, z: -4.94, w: 2.06 },
  ].forEach((rk) => {
    addContactShadow(rk.x, rk.z, rk.w, 0.96, 0.48, { shape: 'rect', y: 0.009 });
  });

  // 4e. 既有品酒账簿台 + 5 座储藏木箱（全量同步无穿模新坐标）
  addContactShadow(-8.98, -2.56, 1.62, 1.08, 0.50, { shape: 'rect', y: 0.009 });
  [
    [-12.75, -1.76, 1.08, 1.08, 0.18],
    [9.65, -3.50, 1.20, 1.12, -0.14],
    [10.74, -3.62, 0.98, 0.98, 0.22],
    [-13.35, 2.86, 0.96, 0.88, 0.32],
    [11.35, 2.90, 0.94, 0.86, -0.26],
  ].forEach(([cx, cz, cw, cd, ry]) => {
    addContactShadow(cx, cz, cw, cd, 0.46, { shape: 'rect', y: 0.009, rotY: ry });
  });

  // 4f. 初代公爵封印碑文石柱（单层矩形柔和贴地影，严密匹配重构后的梯形斜角石基座）
  addContactShadow(3.8, -3.2, 2.76, 1.56, 0.42, { shape: 'rect', y: 0.008, color: 0x0f1828 });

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
  // 4i. P0-3 修复：主角希尔维亚双靴贴地双层接触阴影（紧贴地面 y + 0.004，彻底根除 2D 漂浮感）
  //     - 外层柔和扩散漫射影（y = 0.004, opacity = 0.30）
  //     - 内层紧贴左右靴底轮廓的高浓度深青黑核心接触影（y = 0.006, opacity = 0.72）
  //     压住湿润青石砖泛亮蓝高光，每帧零 GC 同步 env.playerX / env.playerZ
  // =========================================================================
  const playerBootShadowGroup = new THREE.Group();
  playerBootShadowGroup.name = 'cellar_player_dual_boot_shadow';
  const defaultSpawn = (built && built.spawns && built.spawns.default) || [0, 0.5];
  playerBootShadowGroup.position.set(defaultSpawn[0] || 0, 0, defaultSpawn[1] !== undefined ? defaultSpawn[1] : 0.5);

  const outerFootTex = createOuterFootShadowTex();
  const outerFootGeo = tracker.geo(new THREE.PlaneGeometry(1.64, 0.80));
  outerFootGeo.rotateX(-Math.PI * 0.5);
  const outerFootMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(outerFootTex ? { map: outerFootTex } : {}),
    color: outerFootTex ? 0xffffff : 0x050b16,
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const outerFootMesh = new THREE.Mesh(outerFootGeo, outerFootMat);
  outerFootMesh.name = 'cellar_player_shadow_outer';
  outerFootMesh.position.set(0, 0.004, -0.04);
  outerFootMesh.renderOrder = 4;

  const twinBootCoreTex = createTwinBootCoreShadowTex();
  const twinBootCoreGeo = tracker.geo(new THREE.PlaneGeometry(1.38, 0.56));
  twinBootCoreGeo.rotateX(-Math.PI * 0.5);
  const twinBootCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(twinBootCoreTex ? { map: twinBootCoreTex } : {}),
    color: twinBootCoreTex ? 0xffffff : 0x030810,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }));
  const twinBootCoreMesh = new THREE.Mesh(twinBootCoreGeo, twinBootCoreMat);
  twinBootCoreMesh.name = 'cellar_player_shadow_core';
  twinBootCoreMesh.position.set(0, 0.006, -0.045);
  twinBootCoreMesh.renderOrder = 5;

  playerBootShadowGroup.add(outerFootMesh, twinBootCoreMesh);
  group.add(playerBootShadowGroup);

  // =========================================================================
  // 4. 零 GC 帧更新（实时同步主角双靴贴地双层接触阴影）
  // =========================================================================
  function update(dt, elapsed, env) {
    const e = env || {};
    if (typeof e.playerX === 'number' && typeof e.playerZ === 'number') {
      playerBootShadowGroup.position.x = e.playerX;
      playerBootShadowGroup.position.z = e.playerZ;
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
  '取过一旁铜制虹吸管轻嗅残留酒香，是北境晚霜冰葡萄的清冽甜意。老管家总说这批冰酒要留到成年礼才肯启封，真想早些尝一口呀。',
  '橡木塞篮底压着张旧酒单，把冰酒、黑醋栗红酿与苹果白兰地的封存日期记得一清二楚——父亲大概也常在夜深时独自下窖小酌半杯吧。',
];

const BUTLER_NOTES = [
  '翻开桌面摊开的皮面巡检簿，老管家的工整小字记着每月潮气读数：“东壁石缝每逢雪夜渗寒，须添置两盏魔晶提灯防木桶受潮。”',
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

  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  // =========================================================================
  // 0. 审图纠偏：
  //    (a) P1-2：可逆隐藏 cellar.js 6 支壁挂火把硬边圆锥焰 + 原火把 halo Sprite，
  //        杜绝双层 AdditiveBlending 过曝，仅保留单层收敛 warmHalo（0.30..0.44）；
  //    (b) P1-1：可逆隐藏原简陋方块 ledgerStand 及 5 座裸方块木箱，原位替换为
  //        车削桌腿账簿台与带板条/铁箍角件/酒瓶的精雕木条箱，dispose() 100% 复原。
  // =========================================================================
  const RAW_CRATE_SPECS = [
    { x: -12.75, y: 0.34, z: -1.76, w: 0.68, h: 0.68, d: 0.68, ry: 0.18, variant: 'sealed_ice', code: 'LOT-I · 1184' },
    { x: 9.65, y: 0.36, z: -3.50, w: 0.78, h: 0.72, d: 0.72, ry: -0.14, variant: 'open_bottles_large', code: 'RESERVE · VI' },
    { x: 10.74, y: 0.31, z: -3.62, w: 0.62, h: 0.62, d: 0.62, ry: 0.22, variant: 'branded_amber', code: 'BRANDY · 1191' },
    { x: -13.35, y: 0.24, z: 2.86, w: 0.58, h: 0.48, d: 0.52, ry: 0.32, variant: 'fg_open_left', code: 'VESTERIA · IV' },
    { x: 11.35, y: 0.22, z: 2.90, w: 0.56, h: 0.44, d: 0.50, ry: -0.26, variant: 'fg_open_right', code: 'FROST · 1198' },
  ];

  const torchFlameBindings = [];
  let ledgerCandlePos = null;
  let hiddenOldLedger = false;
  const hiddenCrateSet = new Set();

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const seenTorchGroups = new Set();
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;

      // 优先探测并可逆隐藏旧简陋账簿台 ledgerStand
      if (!hiddenOldLedger) {
        if (obj.name === 'cellar_ledger_stand') {
          hideTemporarily(obj);
          hiddenOldLedger = true;
          return;
        }
        if (obj.isGroup && obj !== built.group) {
          obj.getWorldPosition(tmpWorld);
          if (Math.abs(tmpWorld.x - (-8.8)) < 0.12 && Math.abs(tmpWorld.z - (-2.65)) < 0.12 && Math.abs(tmpWorld.y) < 0.12) {
            hideTemporarily(obj);
            hiddenOldLedger = true;
            return;
          }
        }
      }

      if (!obj.isMesh || !obj.geometry || !obj.material) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};

      // 探测并可逆隐藏 5 座裸方块木箱
      if (gType === 'BoxGeometry') {
        if (obj.name && obj.name.startsWith('cellar_raw_crate_')) {
          if (!hiddenCrateSet.has(obj)) {
            hiddenCrateSet.add(obj);
            hideTemporarily(obj);
          }
          return;
        }
        obj.getWorldPosition(tmpWorld);
        for (let ci = 0; ci < RAW_CRATE_SPECS.length; ci++) {
          const cs = RAW_CRATE_SPECS[ci];
          if (
            Math.abs(tmpWorld.x - cs.x) < 0.08 &&
            Math.abs(tmpWorld.y - cs.y) < 0.08 &&
            Math.abs(tmpWorld.z - cs.z) < 0.08 &&
            Math.abs((p.width || 0) - cs.w) < 0.06 &&
            Math.abs((p.height || 0) - cs.h) < 0.06
          ) {
            if (!hiddenCrateSet.has(obj)) {
              hiddenCrateSet.add(obj);
              hideTemporarily(obj);
            }
            return;
          }
        }
      }

      if (gType !== 'ConeGeometry') return;
      const colHex = obj.material.color ? obj.material.color.getHex() : -1;

      // 识别 6 支壁挂火把的三层硬边圆锥焰（0xff4500 / 0xff9800 / 0xfff0a0）并同步隐藏原火把 halo Sprite
      if (colHex === 0xff4500 || colHex === 0xff9800 || colHex === 0xfff0a0) {
        const prevMatVis = obj.material.visible;
        obj.material.visible = false;
        restorers.push(() => { obj.material.visible = prevMatVis; });

        const parentG = obj.parent;
        if (parentG && !seenTorchGroups.has(parentG)) {
          seenTorchGroups.add(parentG);
          let siblingLight = null;
          for (let i = 0; i < parentG.children.length; i++) {
            const ch = parentG.children[i];
            if (!ch) continue;
            if (ch.isPointLight && !siblingLight) {
              siblingLight = ch;
            }
            // P1-2：同步可逆隐藏 cellar.js 原火把 halo Sprite，彻底消除双层光晕叠加过曝
            if (ch.isSprite || ch.name === 'cellar_torch_base_halo') {
              hideTemporarily(ch);
              if (ch.material) {
                const prevHaloMatVis = ch.material.visible;
                ch.material.visible = false;
                restorers.push(() => { ch.material.visible = prevHaloMatVis; });
              }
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

      // 兜底：若未能整体隐藏旧 ledgerStand，再单独隐藏其旧蜡烛硬边圆锥焰
      if (!hiddenOldLedger && colHex === 0xffdf78 && Math.abs((p.radius || 0) - 0.038) < 0.012) {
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

          vec3 outerCol = vec3(0.96, 0.33, 0.06);
          vec3 midCol = vec3(0.98, 0.65, 0.18);
          vec3 innerCol = vec3(1.0, 0.90, 0.66);
          vec3 col = mix(outerCol, midCol, smoothstep(0.15, 0.75, body));
          col = mix(col, innerCol, core * 0.78);
          float alpha = clamp((body * 0.62 + core * 0.34) * min(1.10, uPower), 0.0, 0.80);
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
      color: 0xff9d42,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const warmHalo = new THREE.Sprite(warmHaloMat);
    warmHalo.position.y = -0.02;
    warmHalo.scale.set(1.26, 1.40, 1);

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
  const softCandleFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf2cf84 }));

  function createSoftCandleFlame(posVec, phaseOffset = 0) {
    const cg = new THREE.Group();
    cg.position.copy(posVec);
    const wickFlame = new THREE.Mesh(teardropGeo, softCandleFlameMat);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf5b95e,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.048;
    halo.scale.set(0.50, 0.56, 1);
    cg.add(wickFlame, halo);
    updaters.push((dt, elapsed) => {
      const f = 0.90 + 0.14 * Math.sin(elapsed * 9.5 + phaseOffset) + 0.06 * Math.cos(elapsed * 15.2 + phaseOffset);
      wickFlame.scale.set(0.95, f, 0.95);
      haloMat.opacity = 0.30 * f;
    });
    return cg;
  }

  if (!hiddenOldLedger && ledgerCandlePos) {
    ledgerCandlePos.y -= 0.05;
    group.add(createSoftCandleFlame(ledgerCandlePos, 1.1));
  }

  // =========================================================================
  // 共享精工材质库与 Canvas2D 贴图（全部做 typeof document 无 DOM 防护；零文字零牌匾）
  // =========================================================================
  function makeWineLabelTex(accentHex = '#1e4fa8', motif = 'frost') {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    if (!g) return null;

    // 温润羊皮纸酒标底色与双层鎏金/主题色花纹框
    g.fillStyle = '#efe2c3';
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = accentHex;
    g.lineWidth = 5;
    g.strokeRect(6, 6, 244, 116);
    g.strokeStyle = '#c89e48';
    g.lineWidth = 2;
    g.strokeRect(14, 14, 228, 100);

    // 四角鎏金珠点饰花
    g.fillStyle = '#c89e48';
    [[22, 22], [234, 22], [22, 106], [234, 106]].forEach(([cx, cy]) => {
      g.beginPath();
      g.arc(cx, cy, 4.2, 0, Math.PI * 2);
      g.fill();
    });

    // 居中纯几何鎏金盾徽与对称枝蔓横线（零文字零数字）
    g.strokeStyle = accentHex;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(32, 64);
    g.lineTo(84, 64);
    g.moveTo(172, 64);
    g.lineTo(224, 64);
    g.stroke();

    g.strokeStyle = '#c89e48';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(42, 54);
    g.lineTo(78, 54);
    g.moveTo(42, 74);
    g.lineTo(78, 74);
    g.moveTo(178, 54);
    g.lineTo(214, 54);
    g.moveTo(178, 74);
    g.lineTo(214, 74);
    g.stroke();

    // 中央精致迷你盾徽 + 上下枫丹风异世界花体酒庄饰纹（零中英文/数字）
    g.save();
    g.translate(128, 52);
    g.fillStyle = accentHex;
    g.beginPath();
    g.moveTo(0, -24);
    g.lineTo(20, -10);
    g.lineTo(16, 13);
    g.lineTo(0, 24);
    g.lineTo(-16, 13);
    g.lineTo(-20, -10);
    g.closePath();
    g.fill();
    g.strokeStyle = '#e5c16b';
    g.lineWidth = 2.2;
    g.stroke();

    // 盾徽内纯几何纹章（冰晶六芒星 / 菱形冠饰 / 双环徽记）
    g.strokeStyle = '#f8ecd0';
    g.fillStyle = '#f8ecd0';
    g.lineWidth = 1.8;
    if (motif === 'frost') {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
        g.stroke();
      }
      g.beginPath();
      g.arc(0, 0, 3.6, 0, Math.PI * 2);
      g.fill();
    } else if (motif === 'ruby') {
      g.beginPath();
      g.moveTo(0, -12);
      g.lineTo(10, 0);
      g.lineTo(0, 12);
      g.lineTo(-10, 0);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.arc(0, 0, 4.2, 0, Math.PI * 2);
      g.fill();
    } else {
      g.beginPath();
      g.arc(0, 0, 10, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(0, -8);
      g.lineTo(6, 0);
      g.lineTo(0, 8);
      g.lineTo(-6, 0);
      g.closePath();
      g.fill();
    }
    g.restore();

    if (typeof H?.drawFantasyScript === 'function') {
      const seedBase = motif === 'frost' ? 7301 : motif === 'ruby' ? 7411 : 7523;
      H.drawFantasyScript(g, 128, 94, 196, {
        size: 15,
        color: '#2d1e12',
        accentColor: '#c89e48',
        align: 'center',
        seed: seedBase,
        density: 0.72,
        weight: 1.8,
        withFlourish: true,
      });
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const cobbleBump = worldTex && worldTex.bumps ? worldTex.bumps.cobble : null;
  const cobbleRough = worldTex && worldTex.roughness ? worldTex.roughness.cobble : null;
  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;

  /** P1-3：立式小酒桶加厚圆木桌板高清拼板木纹 + 拼缝凹槽 bumpMap + roughnessMap（零塑料飞盘感） */
  function createCaskTabletopTextures() {
    if (typeof document === 'undefined' || !document.createElement) {
      return { map: null, bumpMap: null, roughnessMap: null };
    }
    const sz = 512;
    const colC = document.createElement('canvas');
    colC.width = sz; colC.height = sz;
    const g = colC.getContext('2d');

    const bumpC = document.createElement('canvas');
    bumpC.width = sz; bumpC.height = sz;
    const bg = bumpC.getContext('2d');

    const roughC = document.createElement('canvas');
    roughC.width = sz; roughC.height = sz;
    const rg = roughC.getContext('2d');
    if (!g || !bg || !rg) return { map: null, bumpMap: null, roughnessMap: null };

    let s = 91453;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    g.fillStyle = '#472a18';
    g.fillRect(0, 0, sz, sz);
    bg.fillStyle = '#8a8a8a';
    bg.fillRect(0, 0, sz, sz);
    rg.fillStyle = '#b4b4b4';
    rg.fillRect(0, 0, sz, sz);

    // 7 条拼接厚橡木桌板 + 木纹纤维 + 深色拼板槽缝 + 边缘微斜高光
    const planks = 7;
    const pw = sz / planks;
    for (let i = 0; i < planks; i++) {
      const x = i * pw;
      const d = (rand() - 0.5) * 26;
      const r = Math.min(148, Math.max(54, 96 + d));
      const gr = Math.min(102, Math.max(32, 60 + d * 0.68));
      const b = Math.min(68, Math.max(18, 36 + d * 0.45));
      g.fillStyle = `rgb(${r | 0},${gr | 0},${b | 0})`;
      g.fillRect(x + 2, 0, pw - 4, sz);

      const roughTone = (165 + (rand() - 0.5) * 32) | 0;
      rg.fillStyle = `rgb(${roughTone},${roughTone},${roughTone})`;
      rg.fillRect(x + 2, 0, pw - 4, sz);

      // 细腻顺纹木纤维与弧形年轮暗带
      for (let k = 0; k < 34; k++) {
        const fx = x + 3 + rand() * (pw - 6);
        const alpha = 0.06 + rand() * 0.12;
        g.fillStyle = rand() > 0.35 ? `rgba(28, 13, 6, ${alpha.toFixed(3)})` : `rgba(168, 120, 74, ${(alpha * 0.55).toFixed(3)})`;
        g.fillRect(fx, 0, 1.0 + rand() * 1.6, sz);
        bg.fillStyle = rand() > 0.5 ? 'rgba(155,155,155,0.22)' : 'rgba(95,95,95,0.22)';
        bg.fillRect(fx, 0, 1.4, sz);
      }

      // 木板拼缝凹槽（深暗缝隙 + 两侧微倒角亮线 + 对应深凹 bump & 高粗糙度）
      if (i > 0) {
        g.fillStyle = 'rgba(16, 7, 3, 0.86)';
        g.fillRect(x - 1.8, 0, 3.6, sz);
        g.fillStyle = 'rgba(176, 128, 80, 0.18)';
        g.fillRect(x + 1.8, 0, 1.6, sz);
        bg.fillStyle = '#1c1c1c';
        bg.fillRect(x - 2.0, 0, 4.0, sz);
        rg.fillStyle = '#f0f0f0';
        rg.fillRect(x - 2.5, 0, 5.0, sz);
      }
    }

    // 外圈岁月包浆压暗与细微倒角高光环（让圆形桌板边缘立体厚重）
    const edgeAo = g.createRadialGradient(256, 256, 150, 256, 256, 256);
    edgeAo.addColorStop(0.0, 'rgba(0,0,0,0)');
    edgeAo.addColorStop(0.78, 'rgba(20, 9, 4, 0.16)');
    edgeAo.addColorStop(0.93, 'rgba(145, 102, 60, 0.12)');
    edgeAo.addColorStop(1.0, 'rgba(12, 5, 2, 0.58)');
    g.fillStyle = edgeAo;
    g.fillRect(0, 0, sz, sz);

    // 淡雅古铜酒渍印圈（真实酒窖试酒台故事感）
    g.strokeStyle = 'rgba(72, 16, 22, 0.24)';
    g.lineWidth = 4.5;
    g.beginPath();
    g.arc(320, 315, 34, 0, Math.PI * 2);
    g.stroke();

    const mapTex = new THREE.CanvasTexture(colC);
    if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.anisotropy = 4;
    mapTex.needsUpdate = true;

    const bumpTex = new THREE.CanvasTexture(bumpC);
    bumpTex.anisotropy = 4;
    bumpTex.needsUpdate = true;

    const roughTex = new THREE.CanvasTexture(roughC);
    roughTex.anisotropy = 4;
    roughTex.needsUpdate = true;

    return {
      map: tracker.tex(mapTex),
      bumpMap: tracker.tex(bumpTex),
      roughnessMap: tracker.tex(roughTex),
    };
  }

  /** 立式试酒小木桶桶身竖拼橡木板贴图 */
  function createCaskStaveTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const g = c.getContext('2d');
    if (!g) return null;
    let s = 33817;
    const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

    g.fillStyle = '#3f2414';
    g.fillRect(0, 0, sz, sz);
    const staves = 14;
    const sw = sz / staves;
    for (let i = 0; i < staves; i++) {
      const x = i * sw;
      const d = (rand() - 0.5) * 24;
      g.fillStyle = `rgb(${(88 + d) | 0},${(53 + d * 0.7) | 0},${(31 + d * 0.5) | 0})`;
      g.fillRect(x + 1, 0, sw - 2, sz);
      for (let k = 0; k < 10; k++) {
        g.fillStyle = `rgba(20, 9, 4, ${(0.07 + rand() * 0.1).toFixed(3)})`;
        g.fillRect(x + 2 + rand() * (sw - 4), 0, 1.2, sz);
      }
      g.fillStyle = 'rgba(14, 6, 3, 0.78)';
      g.fillRect(x, 0, 1.6, sz);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const caskTopTexPack = createCaskTabletopTextures();
  const caskStaveTex = createCaskStaveTex();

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
      color: 0x966d46,
      roughness: 0.91,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })),
    agedFloorCork: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x765134,
      roughness: 0.93,
      metalness: 0.02,
      envMapIntensity: 0.34,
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
    // P2：压低壁挂灯笼灯芯最中心自发光峰值（<= 1.15 防极小区域死白，保留温润琥珀暖光）
    lanternAmberGlass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2be74,
      emissive: new THREE.Color(0xe8882c),
      emissiveIntensity: 0.92,
      roughness: 0.28,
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
  const sconceArmGeo = tracker.geo(new THREE.TubeGeometry(sconceBracketCurve, 14, 0.022, 7, false));
  const sconceScrollGeo = tracker.geo(new THREE.TubeGeometry(sconceScrollCurve, 12, 0.016, 6, false));
  const sconceBackGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.48, 0.04));
  const sconceAnchorBeamGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.22, 0.22));
  const sconceRoofGeo = tracker.geo(new THREE.ConeGeometry(0.17, 0.15, 6));
  const sconceBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.07, 0.08, 6));
  const sconceGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.125, 0.095, 0.28, 6));
  const sconceStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.30, 5));

  const wallSconces = [];
  function createPierWallSconce({ x, y, z, rotY = 0, withLight = false, phase = 0, name = '' }) {
    const sg = new THREE.Group();
    if (name) sg.name = name;
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;

    const anchorBeam = new THREE.Mesh(sconceAnchorBeamGeo, mats.wroughtIron);
    anchorBeam.position.set(0, 0, -0.10);
    const plate = new THREE.Mesh(sconceBackGeo, mats.wroughtIron);
    const arm = new THREE.Mesh(sconceArmGeo, mats.wroughtIron);
    const scroll = new THREE.Mesh(sconceScrollGeo, mats.wroughtIron);
    sg.add(anchorBeam, plate, arm, scroll);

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
      color: 0xf5a650,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glow = new THREE.Sprite(glowMat);
    glow.position.y = -0.10;
    glow.scale.set(0.68, 0.74, 1);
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

  // 壁灯 #1：降至 y=3.55 稳固锚入中左石墩 Pier 2 平直柱身（100% 低于柱头 4.38 彻底零穿模，PointLight #1/2）
  createPierWallSconce({ x: -3.4, y: 3.55, z: -4.83, rotY: 0, withLight: !isSoftware, phase: 0.4, name: 'cellar_pier_sconce_2' });
  // 壁灯 #2：前移至 z=-5.04 稳固锚入东侧石墩 Pier 4 左侧平直石面（彻底脱离后墙尖拱框零穿模，0 PointLight）
  createPierWallSconce({ x: 6.91, y: 2.90, z: -5.04, rotY: -Math.PI * 0.5, withLight: false, phase: 2.1, name: 'cellar_pier_sconce_4' });

  // =========================================================================
  // 2. R5-② 英雄级品酒验货台与真实 750ml 尺度定制 LatheGeometry 密藏琉璃酒瓶组
  //    ① 前景英雄品酒验货台 (-2.85, 0, 2.96)（严于 walkBounds.maxZ = 2.6 外侧，[E] #1）
  //    ② 中景试酒橡木小桶台 (1.15, 0, -2.68)（严于 walkBounds.minZ = -2.2 外侧，props/near/hero 焦点）
  // =========================================================================

  // 共享 LatheGeometry 精致器物几何体（严格对照 1.65m 主角校准：750ml 波尔多瓶 0.312m × Ø8.0cm，杜绝巨化瓶罐！）
  const wineBottleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.039, 0.018),
    new THREE.Vector2(0.040, 0.168),
    new THREE.Vector2(0.033, 0.205),
    new THREE.Vector2(0.0155, 0.236),
    new THREE.Vector2(0.014, 0.292),
    new THREE.Vector2(0.018, 0.302),
    new THREE.Vector2(0.0155, 0.312),
    new THREE.Vector2(0.002, 0.312),
  ], 18));

  const waxCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.0165, 0.270),
    new THREE.Vector2(0.018, 0.292),
    new THREE.Vector2(0.020, 0.305),
    new THREE.Vector2(0.0175, 0.317),
    new THREE.Vector2(0.002, 0.318),
  ], 14));

  const labelCylGeo = tracker.geo(new THREE.CylinderGeometry(0.0412, 0.0412, 0.088, 16, 1, true, -Math.PI * 0.42, Math.PI * 0.84));

  const decanterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.094, 0.046),
    new THREE.Vector2(0.084, 0.106),
    new THREE.Vector2(0.038, 0.158),
    new THREE.Vector2(0.023, 0.220),
    new THREE.Vector2(0.031, 0.240),
    new THREE.Vector2(0.023, 0.245),
  ], 20));

  const gobletGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.029, 0.010),
    new THREE.Vector2(0.008, 0.022),
    new THREE.Vector2(0.0065, 0.082),
    new THREE.Vector2(0.030, 0.108),
    new THREE.Vector2(0.036, 0.148),
    new THREE.Vector2(0.033, 0.172),
    new THREE.Vector2(0.029, 0.172),
    new THREE.Vector2(0.030, 0.116),
    new THREE.Vector2(0.002, 0.096),
  ], 16));

  const labelMats = {
    ice: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeWineLabelTex('#1658eb', 'frost'),
      color: 0xffffff,
      roughness: 0.78,
    })),
    ruby: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeWineLabelTex('#8f1d2e', 'ruby'),
      color: 0xffffff,
      roughness: 0.80,
    })),
    amber: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeWineLabelTex('#9a4d12', 'amber'),
      color: 0xffffff,
      roughness: 0.80,
    })),
  };

  function createVintageBottle({ kind = 'ice', scale = 1.0, withShadow = true } = {}) {
    const bg = new THREE.Group();
    const glassMat = kind === 'ice' ? mats.glassIceWine : kind === 'ruby' ? mats.glassRuby : mats.glassAmber;
    const waxMat = kind === 'ice' ? mats.waxIceBlue : kind === 'ruby' ? mats.waxGold : mats.waxCrimson;
    const lblMat = labelMats[kind] || labelMats.ice;

    const body = new THREE.Mesh(wineBottleGeo, glassMat);
    body.castShadow = true;
    const wax = new THREE.Mesh(waxCapGeo, waxMat);
    const label = new THREE.Mesh(labelCylGeo, lblMat);
    label.position.y = 0.105;
    bg.add(body, wax, label);
    if (withShadow) {
      bg.add(H.createContactShadowDecal(tracker, { w: 0.12, d: 0.12, opacity: 0.34, y: 0.004 }));
    }

    if (scale !== 1.0) bg.scale.setScalar(scale);
    return bg;
  }

  function createSilverGoblet({ wineColor = 0x7c1129, scale = 1.0 } = {}) {
    const gg = new THREE.Group();
    gg.add(new THREE.Mesh(gobletGeo, mats.silver));
    const liq = new THREE.Mesh(
      tracker.geo(new THREE.CircleGeometry(0.031, 14)),
      tracker.mat(new THREE.MeshPhysicalMaterial({
        color: wineColor,
        roughness: 0.08,
        clearcoat: 1.0,
      }))
    );
    liq.rotation.x = -Math.PI * 0.5;
    liq.position.y = 0.144;
    gg.add(liq, H.createContactShadowDecal(tracker, { w: 0.10, d: 0.10, opacity: 0.34, y: 0.004 }));
    if (scale !== 1.0) gg.scale.setScalar(scale);
    return gg;
  }

  // 精工车削宝瓶形实木桌腿（LatheGeometry）与 3A 圆角斜倒角厚橡木桌面 + 哥特腿腋托架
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

  const tableKneeArchGeo = tracker.geo(new THREE.TorusGeometry(0.082, 0.015, 6, 10, Math.PI * 0.5));
  const tableBoltGeo = tracker.geo(new THREE.SphereGeometry(0.011, 6, 6));

  function createCellarOakTable({ width = 1.68, depth = 0.66, height = 0.86 } = {}) {
    const tg = new THREE.Group();

    // 3A 圆角斜倒角一整块厚橡木桌板（ExtrudeGeometry 真实倒角边缘，彻底替代三叠硬边木盒！）
    const hw = width * 0.5 - 0.016;
    const hd = depth * 0.5 - 0.016;
    const cr = 0.042;
    const topShape = new THREE.Shape();
    topShape.moveTo(-hw + cr, -hd);
    topShape.lineTo(hw - cr, -hd);
    topShape.quadraticCurveTo(hw, -hd, hw, -hd + cr);
    topShape.lineTo(hw, hd - cr);
    topShape.quadraticCurveTo(hw, hd, hw - cr, hd);
    topShape.lineTo(-hw + cr, hd);
    topShape.quadraticCurveTo(-hw, hd, -hw, hd - cr);
    topShape.lineTo(-hw, -hd + cr);
    topShape.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);
    topShape.closePath();

    const topSlabGeo = tracker.geo(new THREE.ExtrudeGeometry(topShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.016,
      bevelSegments: 3,
      curveSegments: 8,
    }));
    topSlabGeo.rotateX(Math.PI * 0.5);
    const topSlab = new THREE.Mesh(topSlabGeo, mats.darkOak);
    topSlab.position.y = height - 0.014; // 顶面精确 y = height
    topSlab.castShadow = true;
    topSlab.receiveShadow = true;

    const topBevelUnder = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.08, 0.022, depth - 0.08)),
      mats.oakTrim
    );
    topBevelUnder.position.y = height - 0.074;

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

    tg.add(topSlab, topBevelUnder, apron, shelf);

    const legH = height - 0.082;
    const turnedLegGeo = buildTurnedLegGeo(legH);
    const ferruleGeo = tracker.geo(new THREE.CylinderGeometry(0.047, 0.048, 0.055, 12));
    const cornerBraceGeo = tracker.geo(new THREE.BoxGeometry(0.092, 0.044, 0.092));
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(turnedLegGeo, mats.darkOak);
      leg.position.set(x, 0, z);
      leg.castShadow = true;
      const shoe = new THREE.Mesh(ferruleGeo, mats.wroughtIron);
      shoe.position.set(x, 0.028, z);
      const brace = new THREE.Mesh(cornerBraceGeo, mats.wroughtIron);
      brace.position.set(x, height - 0.050, z);
      const bolt = new THREE.Mesh(tableBoltGeo, mats.antiqueBrass);
      bolt.position.set(x, height - 0.050, z + (z > 0 ? 0.048 : -0.048));
      const knee = new THREE.Mesh(tableKneeArchGeo, mats.darkOak);
      knee.position.set(x + (x < 0 ? 0.072 : -0.072), height - 0.24, z);
      knee.rotation.z = x < 0 ? Math.PI * 0.5 : 0;
      tg.add(leg, shoe, brace, bolt, knee);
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

  // 三款百年陈酿蜡封琉璃酒瓶组（写实 750ml 比例，彻底消除巨化感！）
  const iceBottleHero = createVintageBottle({ kind: 'ice', scale: 1.04 });
  iceBottleHero.position.set(-0.32, tY, -0.02);
  iceBottleHero.rotation.y = 0.25;
  const rubyBottle = createVintageBottle({ kind: 'ruby', scale: 1.00 });
  rubyBottle.position.set(-0.54, tY, -0.09);
  rubyBottle.rotation.y = -0.18;
  const amberBottle = createVintageBottle({ kind: 'amber', scale: 0.98 });
  amberBottle.position.set(-0.45, tY, 0.11);
  amberBottle.rotation.y = 0.52;
  tastingTable.group.add(iceBottleHero, rubyBottle, amberBottle);

  // 水晶醒酒器（带宝石红酒液内芯与水晶多面塞，同步精修 0.245m 比例）
  const decanterG = new THREE.Group();
  decanterG.position.set(0.06, tY, -0.08);
  decanterG.add(new THREE.Mesh(decanterGeo, mats.crystalClear));
  const decLiquid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.072, 14, 10)), mats.glassRuby);
  decLiquid.scale.set(1.0, 0.62, 1.0);
  decLiquid.position.y = 0.056;
  const decStopper = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), mats.crystalClear);
  decStopper.position.y = 0.256;
  decanterG.add(decLiquid, decStopper, H.createContactShadowDecal(tracker, { w: 0.20, d: 0.20, opacity: 0.36, y: 0.004 }));
  tastingTable.group.add(decanterG);

  // 两只银质品酒高脚杯（冰酒清浅冰青 + 红酿宝石红，与其余桌面道具严守 >= 0.08m 净距）
  const gobletIce = createSilverGoblet({ wineColor: 0xbae6fd, scale: 1.02 });
  gobletIce.name = 'cellar_tasting_goblet_ice';
  gobletIce.position.set(-0.08, tY, 0.15);
  const gobletRuby = createSilverGoblet({ wineColor: 0x7c1129, scale: 1.02 });
  gobletRuby.name = 'cellar_tasting_goblet_ruby';
  gobletRuby.position.set(0.18, tY, 0.14);
  tastingTable.group.add(gobletIce, gobletRuby);

  // P1-4 修复：彻底清理原擦穿高脚杯底的红棕色悬翘细弯管 siphon；
  // 在黄铜试酒碟后方（距两只高脚杯底水平净距均 > 0.30m）规整平放银质品酒勺
  const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.062, 0.016, 16)), mats.antiqueBrass);
  saucer.position.set(0.36, tY + 0.008, -0.10);
  const tastingSpoonG = new THREE.Group();
  tastingSpoonG.name = 'cellar_tasting_spoon';
  tastingSpoonG.position.set(0.32, tY + 0.007, -0.22);
  tastingSpoonG.rotation.y = 0.14;
  const spoonHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0042, 0.0052, 0.125, 8)), mats.silver);
  spoonHandle.rotation.z = Math.PI * 0.5;
  spoonHandle.position.x = -0.02;
  const spoonBowl = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 8, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48)), mats.silver);
  spoonBowl.scale.set(1.25, 0.45, 0.92);
  spoonBowl.position.set(0.055, 0.004, 0);
  tastingSpoonG.add(spoonHandle, spoonBowl);
  tastingTable.group.add(saucer, tastingSpoonG);

  // P2-1 清理归位：密封火漆印章与圆润蓝蜡印记规整收纳于黄铜试酒碟内，彻底清除黑碗左下方孤立细小红蜡条
  const stampHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.012, 0.075, 10)), mats.oakTrim);
  stampHandle.position.set(0.35, tY + 0.052, -0.09);
  const stampHead = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.024, 0.022, 12)), mats.antiqueBrass);
  stampHead.position.set(0.35, tY + 0.018, -0.09);
  const waxDrop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.006, 12)), mats.waxIceBlue);
  waxDrop.position.set(0.39, tY + 0.018, -0.12);
  tastingTable.group.add(stampHandle, stampHead, waxDrop);

  // P1-4 修复：橡木软木塞篮（黑碗）左前移至 (0.42, tY, 0.165) 与右后角黄铜防风油灯 (0.68, tY, -0.155)
  // 拉开 Box3 实测水平净距 >= 0.10m（远超 0.08m 门槛，杜绝擦边与阴影重叠！）
  const basketG = new THREE.Group();
  basketG.name = 'cellar_tasting_cork_basket';
  basketG.position.set(0.42, tY, 0.165);
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.118, 0.096, 0.100, 16, 1, true)), mats.darkOak);
  basketRim.position.y = 0.050;
  const basketBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.096, 0.096, 0.018, 16)), mats.darkOak);
  basketBot.position.y = 0.009;
  const basketHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.116, 0.007, 6, 18)), mats.wroughtIron);
  basketHoop.rotation.x = Math.PI * 0.5;
  basketHoop.position.y = 0.098;
  basketG.add(basketRim, basketBot, basketHoop);
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.015, 0.044, 8));
  for (let c = 0; c < 9; c++) {
    const ang = (c / 9) * Math.PI * 2;
    const rad = c === 0 ? 0 : 0.038 + (c % 2) * 0.024;
    const ck = new THREE.Mesh(corkGeo, mats.cork);
    ck.position.set(Math.cos(ang) * rad, 0.046 + (c % 3) * 0.014, Math.sin(ang) * rad);
    ck.rotation.set(0.4 + c * 0.5, ang, 0.8 + c * 0.3);
    basketG.add(ck);
  }
  const basketShadow = H.createContactShadowDecal(tracker, { w: 0.24, d: 0.24, opacity: 0.34, y: 0.004 });
  basketShadow.name = 'cellar_tasting_cork_basket_shadow';
  basketG.add(basketShadow);
  tastingTable.group.add(basketG);

  // 精工暖光黄铜桌面防风油灯（右后角 0.68, tY, -0.155，与黑碗拉开充足净距，PointLight #2/2）
  const tableLampG = new THREE.Group();
  tableLampG.name = 'cellar_tasting_brass_lamp';
  tableLampG.position.set(0.68, tY, -0.155);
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
  const lampShadow = H.createContactShadowDecal(tracker, { w: 0.20, d: 0.20, opacity: 0.36, y: 0.004 });
  lampShadow.name = 'cellar_tasting_brass_lamp_shadow';
  tableLampG.add(lampShadow);

  let tableLampLight = null;
  if (!isSoftware) {
    tableLampLight = new THREE.PointLight(0xffbd6b, 1.48, 7.0, 1.75);
    tableLampLight.position.set(0, 0.24, 0.04);
    tableLampG.add(tableLampLight);
  }
  tastingTable.group.add(tableLampG);

  // P2-1 修复：品酒桌下层隔板 4 支卧放酒瓶底部增补双深橡木防滚横档托架 + 瓶间木卡挡块（底贴搁板 y=0.248、顶托瓶腹 y=0.261 零悬空）
  const bottleCradleG = new THREE.Group();
  bottleCradleG.name = 'cellar_tasting_bottle_cradle_group';
  const cradleRailGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.016, 0.024));
  const cradleChockGeo = tracker.geo(new THREE.BoxGeometry(0.044, 0.026, 0.028));
  [
    { name: 'cellar_tasting_bottle_cradle_rail_back', z: -0.105 },
    { name: 'cellar_tasting_bottle_cradle_rail_front', z: 0.015 },
  ].forEach((railSpec) => {
    const rail = new THREE.Mesh(cradleRailGeo, mats.darkOak);
    rail.name = railSpec.name;
    rail.position.set(0, 0.256, railSpec.z);
    rail.castShadow = true;
    rail.receiveShadow = true;
    bottleCradleG.add(rail);

    [-0.54, -0.28, 0.0, 0.28, 0.54].forEach((cx) => {
      const chock = new THREE.Mesh(cradleChockGeo, mats.oakTrim);
      chock.position.set(cx, 0.261, railSpec.z);
      chock.receiveShadow = true;
      bottleCradleG.add(chock);
    });
  });
  tastingTable.group.add(bottleCradleG);

  // 桌面下层搁板卧放 4 瓶备酿琉璃酒瓶（同步 0.040m 真实瓶径精准落座于 y=0.256 木托架槽内零悬浮零穿模！）
  [-0.42, -0.14, 0.14, 0.42].forEach((bx, bi) => {
    const sb = createVintageBottle({ kind: bi % 2 === 0 ? 'ruby' : 'amber', scale: 0.94, withShadow: false });
    sb.rotation.x = Math.PI * 0.5;
    sb.position.set(bx, 0.296, -0.13);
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

  // 2B. P0-1 & P1-3 修复：中景立式橡木试酒小桶台（1.15, 0, -2.68）
  //     - 加厚斜切倒角圆木拼板桌板（木板拼缝纹理 + bumpMap + roughnessMap + 锻铁外沿包箍与铜铆钉）
  //     - 黄金三角无穿模桌面陈设：高脚杯与书本水平净距 >= 0.09m，杯座/书本/酒瓶 100% 稳落于平顶 R=0.448m 内零悬空
  const caskStand = new THREE.Group();
  caskStand.name = 'cellar_upright_cask_stand';
  caskStand.position.set(1.15, 0, -2.68);

  const caskStaveMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: caskStaveTex ? 0xb59f8c : 0x563622,
    map: caskStaveTex || darkWoodMap || null,
    bumpMap: walnutBump,
    bumpScale: 0.028,
    roughnessMap: walnutRough,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const caskTopFlatMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: caskTopTexPack.map ? 0xc2aa92 : 0x563622,
    map: caskTopTexPack.map || darkWoodMap || null,
    bumpMap: caskTopTexPack.bumpMap || walnutBump,
    bumpScale: 0.032,
    roughnessMap: caskTopTexPack.roughnessMap || walnutRough,
    roughness: 0.74,
    metalness: 0.04,
  }));

  function caskRadiusAtY(y) {
    const t = Math.max(0, Math.min(1, y / 0.88));
    return 0.32 + Math.sin(t * Math.PI) * 0.068;
  }
  const caskProfile = [new THREE.Vector2(0.002, 0.0), new THREE.Vector2(0.32, 0.0)];
  for (let s = 0; s <= 12; s++) {
    const y = (s / 12) * 0.88;
    caskProfile.push(new THREE.Vector2(caskRadiusAtY(y), y));
  }
  caskProfile.push(new THREE.Vector2(0.002, 0.88));
  const caskBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(caskProfile, 24)), caskStaveMat);
  caskBody.castShadow = true;
  caskBody.receiveShadow = true;

  // 加厚斜切倒角实木圆桌板（总厚 0.072m：下嵌木衬圈 + 斜坡承托 + 实木侧沿 + 上沿 45° 斜切倒角至平顶 R = 0.448m, y = 0.934）
  const caskTopY = 0.934;
  const caskTopFlatR = 0.448;
  const caskBevelRimProfile = [
    new THREE.Vector2(0.338, 0.862),
    new THREE.Vector2(0.352, 0.862),
    new THREE.Vector2(0.356, 0.878),
    new THREE.Vector2(0.454, 0.896),
    new THREE.Vector2(0.464, 0.902),
    new THREE.Vector2(0.464, 0.922),
    new THREE.Vector2(0.448, caskTopY),
    new THREE.Vector2(0.420, caskTopY - 0.001),
    new THREE.Vector2(0.420, 0.878),
    new THREE.Vector2(0.338, 0.878),
  ];
  const caskTopRim = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(caskBevelRimProfile, 32)), mats.darkOak);
  caskTopRim.name = 'cellar_cask_beveled_rim';
  caskTopRim.castShadow = true;
  caskTopRim.receiveShadow = true;

  // 独立平面 UV 圆形拼板顶盖（完美展现 7 块橡木拼缝与凹凸法线，杜绝极点拉丝与塑料飞盘感）
  const caskTopFlatGeo = tracker.geo(new THREE.CircleGeometry(caskTopFlatR, 32));
  caskTopFlatGeo.rotateX(-Math.PI * 0.5);
  const caskTopFlat = new THREE.Mesh(caskTopFlatGeo, caskTopFlatMat);
  caskTopFlat.name = 'cellar_cask_tabletop_surface';
  caskTopFlat.position.y = caskTopY;
  caskTopFlat.receiveShadow = true;
  caskTopFlat.userData = { flatRadius: caskTopFlatR, topY: caskTopY };

  // 圆木桌板外侧沿窄锻铁包边箍带 + 8 枚黄铜小铆钉
  const topIronBand = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.466, 0.466, 0.022, 32, 1, true)),
    mats.wroughtIron
  );
  topIronBand.position.y = 0.912;
  const topRivetGeo = tracker.geo(new THREE.SphereGeometry(0.0075, 6, 6));
  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const rv = new THREE.Mesh(topRivetGeo, mats.antiqueBrass);
    rv.position.set(Math.cos(a) * 0.468, 0.912, Math.sin(a) * 0.468);
    caskStand.add(rv);
  }
  caskStand.add(caskBody, caskTopRim, caskTopFlat, topIronBand);

  // 4 道宽扁贴合桶腹斜率的锻铁箍圈（替代廉价圆管环）
  [0.12, 0.34, 0.58, 0.78].forEach((hy) => {
    const hw = 0.034;
    const rBot = caskRadiusAtY(hy - hw * 0.5) + 0.006;
    const rTop = caskRadiusAtY(hy + hw * 0.5) + 0.006;
    const hoop = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(rTop, rBot, hw, 24, 1, true)),
      mats.wroughtIron
    );
    hoop.position.y = hy;
    caskStand.add(hoop);
  });

  // 试酒橡木桶腹精巧黄铜酒栓龙头（强化真实酒窖桶台工艺细节）
  const caskTapG = new THREE.Group();
  caskTapG.position.set(0, 0.48, caskRadiusAtY(0.48) - 0.005);
  const caskTapFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.028, 0.012, 12)), mats.antiqueBrass);
  caskTapFlange.rotation.x = Math.PI * 0.5;
  const caskTapBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.068, 10)), mats.antiqueBrass);
  caskTapBody.rotation.x = Math.PI * 0.5;
  caskTapBody.position.z = 0.036;
  const caskTapSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.007, 0.036, 8)), mats.antiqueBrass);
  caskTapSpout.position.set(0, -0.018, 0.066);
  const caskTapKey = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.056, 8)), mats.antiqueBrass);
  caskTapKey.rotation.z = Math.PI * 0.5;
  caskTapKey.position.set(0, 0.028, 0.042);
  caskTapG.add(caskTapFlange, caskTapBody, caskTapSpout, caskTapKey);
  caskStand.add(caskTapG);

  // 桌面黄金三角无穿模摆件（高脚杯在右前，书本在左后，冰酒瓶在左前，全量落于平顶 R=0.448m 内）
  const standBottle = createVintageBottle({ kind: 'ice', scale: 0.96 });
  standBottle.name = 'cellar_cask_bottle';
  standBottle.position.set(-0.23, caskTopY, 0.13);
  standBottle.rotation.y = 0.28;

  const standGoblet = createSilverGoblet({ wineColor: 0xbae6fd, scale: 0.96 });
  standGoblet.name = 'cellar_cask_goblet';
  standGoblet.position.set(0.22, caskTopY, 0.14);

  const standBooks = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.40,
    seed: 19,
    withShadow: true,
  });
  standBooks.name = 'cellar_cask_books';
  standBooks.position.set(-0.08, caskTopY, -0.15);
  standBooks.rotation.y = 0.14;

  caskStand.add(standBottle, standGoblet, standBooks);
  caskStand.add(H.createContactShadowDecal(tracker, { w: 0.86, d: 0.86, opacity: 0.36, y: 0.009 }));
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
  // 3B. P1-1 修复：精雕车削桌腿陈酿账簿台（原位替换 cellar.js 简陋方块 ledgerStand）
  //     位于 (-8.98, 0, -2.56)，与桶 #2 滴酒盆零干涉，完美呼应 [E] #5 翻阅陈酿录
  // =========================================================================
  const craftedLedger = createCellarOakTable({ width: 1.24, depth: 0.68, height: 0.94 });
  craftedLedger.group.name = 'cellar_crafted_ledger_stand';
  craftedLedger.group.position.set(-8.98, 0, -2.56);
  const lY = craftedLedger.surfaceY;

  // 橡木微倾读经书托座 + 精雕摊开皮面陈酿账簿（带动态微摆书签）
  const lecternBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.035, 0.36)), mats.oakTrim);
  lecternBase.position.set(-0.18, lY + 0.018, 0.02);
  lecternBase.rotation.y = 0.12;
  const lecternSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.022, 0.34)), mats.darkOak);
  lecternSlope.position.set(-0.18, lY + 0.056, 0.00);
  lecternSlope.rotation.set(0.16, 0.12, 0);
  const lecternLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.028, 0.024)), mats.antiqueBrass);
  lecternLip.position.set(-0.16, lY + 0.044, 0.16);
  lecternLip.rotation.y = 0.12;
  craftedLedger.group.add(lecternBase, lecternSlope, lecternLip);

  const ledgerBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.58,
    seed: 41,
    withShadow: true,
  });
  ledgerBooks.position.set(-0.18, lY + 0.068, 0.01);
  ledgerBooks.rotation.y = 0.12;
  craftedLedger.group.add(ledgerBooks);
  updaters.push((dt, elapsed) => { ledgerBooks.update(elapsed); });

  // 烟熏红琉璃醒酒瓶 + 银质高脚品酒杯（同步精修 0.245m 醒酒瓶高度）
  const ledgerDecanterG = new THREE.Group();
  ledgerDecanterG.position.set(0.28, lY, -0.10);
  ledgerDecanterG.add(new THREE.Mesh(decanterGeo, mats.glassRuby));
  const ledgerStopper = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.024, 0)), mats.crystalClear);
  ledgerStopper.position.y = 0.255;
  ledgerDecanterG.add(ledgerStopper, H.createContactShadowDecal(tracker, { w: 0.20, d: 0.20, opacity: 0.34, y: 0.004 }));
  const ledgerGoblet = createSilverGoblet({ wineColor: 0x7c1129, scale: 0.96 });
  ledgerGoblet.position.set(0.22, lY, 0.14);
  craftedLedger.group.add(ledgerDecanterG, ledgerGoblet);

  // 车削黄铜矮烛台 + 白蜡烛 + 柔羽水滴烛焰（0 PointLight，防过曝）
  const lHolder = new THREE.Mesh(brassHolderGeo, mats.antiqueBrass);
  lHolder.position.set(0.45, lY, 0.12);
  const lCandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.021, 0.024, 0.15, 10)), mats.candleWax);
  lCandle.position.set(0.45, lY + 0.205, 0.12);
  const lFlame = createSoftCandleFlame(new THREE.Vector3(0.45, lY + 0.28, 0.12), 1.15);
  const lInkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, 0.048, 8)), mats.wroughtIron);
  lInkwell.position.set(0.44, lY + 0.024, -0.14);
  const lQuill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.012, 0.21, 6)), mats.parchment);
  lQuill.position.set(0.48, lY + 0.115, -0.15);
  lQuill.rotation.z = -0.35;
  craftedLedger.group.add(lHolder, lCandle, lFlame, lInkwell, lQuill);

  // 下层搁板双木防滚托条 + 卧放 3 瓶真实比例年份备酿琉璃酒瓶（稳卡托槽零悬浮！）
  [-0.08, 0.03].forEach((rz) => {
    const lRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.014, 0.022)), mats.darkOak);
    lRail.position.set(0, 0.255, rz);
    craftedLedger.group.add(lRail);
  });
  [-0.30, 0.0, 0.30].forEach((bx, bi) => {
    const sb = createVintageBottle({ kind: bi === 0 ? 'ice' : bi === 1 ? 'ruby' : 'amber', scale: 0.90, withShadow: false });
    sb.rotation.x = Math.PI * 0.5;
    sb.position.set(bx, 0.294, -0.12);
    craftedLedger.group.add(sb);
  });
  group.add(craftedLedger.group);

  // =========================================================================
  // 3C. P1-1 修复：5 座精雕实木板条储酒箱（原位替换 cellar.js 5 座裸方块木箱）
  //     含真实板条缝隙、四角加厚木柱、八角锻铁包角铁件、加固铁箍、提环与蜡封琉璃酒瓶
  // =========================================================================
  const crateStrawMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8b6f42,
    roughness: 0.94,
    metalness: 0.02,
  }));
  const crateInnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26170d,
    roughness: 0.88,
    metalness: 0.04,
  }));
  const crateRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.0085, 6, 14));
  const crateRivetGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 6));
  const strawStrandGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.008, 0.010));

  function createCraftedWineCrate(spec, idx) {
    const { w, h, d, variant, code } = spec;
    const isOpen = variant === 'open_bottles_large' || variant === 'fg_open_left' || variant === 'fg_open_right';
    const cg = new THREE.Group();
    cg.name = `cellar_crafted_crate_${idx}`;
    cg.position.set(spec.x, 0, spec.z);
    cg.rotation.y = spec.ry;

    const slatT = 0.022;
    const postS = 0.048;
    const footH = 0.024;
    const bodyH = h - footH;

    // 贴地双防潮橡木垫条
    const skidGeo = tracker.geo(new THREE.BoxGeometry(w - 0.04, footH, 0.065));
    [-d * 0.34, d * 0.34].forEach((sz) => {
      const skid = new THREE.Mesh(skidGeo, mats.oakTrim);
      skid.position.set(0, footH * 0.5, sz);
      cg.add(skid);
    });

    // 内缩深色木箱芯（封顶箱为完整内芯，敞口箱为空心底板+四内壁以容纳酒瓶）
    if (isOpen) {
      const innerBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.06, 0.028, d - 0.06)), crateInnerMat);
      innerBot.position.y = footH + 0.014;
      const wallFBGeo = tracker.geo(new THREE.BoxGeometry(w - 0.06, bodyH - 0.03, 0.018));
      const wallLRGeo = tracker.geo(new THREE.BoxGeometry(0.018, bodyH - 0.03, d - 0.08));
      [-1, 1].forEach((s) => {
        const wFB = new THREE.Mesh(wallFBGeo, crateInnerMat);
        wFB.position.set(0, footH + (bodyH - 0.03) * 0.5, s * (d * 0.5 - 0.032));
        const wLR = new THREE.Mesh(wallLRGeo, crateInnerMat);
        wLR.position.set(s * (w * 0.5 - 0.032), footH + (bodyH - 0.03) * 0.5, 0);
        cg.add(wFB, wLR);
      });
      cg.add(innerBot);
    } else {
      const core = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.052, bodyH - 0.024, d - 0.052)), crateInnerMat);
      core.position.y = footH + bodyH * 0.5;
      core.castShadow = true;
      core.receiveShadow = true;
      cg.add(core);
    }

    // 四角竖向加厚木立柱
    const postGeo = tracker.geo(new THREE.BoxGeometry(postS, bodyH, postS));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const post = new THREE.Mesh(postGeo, mats.oakTrim);
      post.position.set(sx * (w * 0.5 - postS * 0.5), footH + bodyH * 0.5, sz * (d * 0.5 - postS * 0.5));
      post.castShadow = true;
      cg.add(post);
    });

    // 四面水平橡木板条（带真实板缝凹凸立体感）
    const slatCount = bodyH >= 0.62 ? 4 : 3;
    const slatGap = 0.016;
    const slatH = (bodyH - slatGap * (slatCount + 1)) / slatCount;
    const slatFBGeo = tracker.geo(new THREE.BoxGeometry(w - 0.01, slatH, slatT));
    const slatLRGeo = tracker.geo(new THREE.BoxGeometry(slatT, slatH, d - 0.01));
    for (let si = 0; si < slatCount; si++) {
      const sy = footH + slatGap + slatH * 0.5 + si * (slatH + slatGap);
      [-1, 1].forEach((s) => {
        const sFB = new THREE.Mesh(slatFBGeo, si % 2 === 0 ? mats.darkOak : mats.oakTrim);
        sFB.position.set(0, sy, s * (d * 0.5 - slatT * 0.45));
        sFB.castShadow = true;
        sFB.receiveShadow = true;
        const sLR = new THREE.Mesh(slatLRGeo, si % 2 === 0 ? mats.darkOak : mats.oakTrim);
        sLR.position.set(s * (w * 0.5 - slatT * 0.45), sy, 0);
        sLR.castShadow = true;
        sLR.receiveShadow = true;
        cg.add(sFB, sLR);
      });
    }

    // 封顶箱增加顶部拼缝盖板木条
    if (!isOpen) {
      const lidPlanks = 3;
      const plankD = (d - 0.04) / lidPlanks;
      const lidGeo = tracker.geo(new THREE.BoxGeometry(w - 0.01, 0.024, plankD - 0.012));
      for (let li = 0; li < lidPlanks; li++) {
        const lz = -d * 0.5 + 0.02 + plankD * (li + 0.5);
        const lp = new THREE.Mesh(lidGeo, li === 1 ? mats.oakTrim : mats.darkOak);
        lp.position.set(0, h - 0.012, lz);
        lp.receiveShadow = true;
        cg.add(lp);
      }
    }

    // 八角锻铁 L 形包角加固铁件 + 锻铁铆钉 + 上下双道铁箍带
    const cornerArmXGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.044, 0.014));
    const cornerArmZGeo = tracker.geo(new THREE.BoxGeometry(0.014, 0.044, 0.10));
    const bandFBGeo = tracker.geo(new THREE.BoxGeometry(w + 0.012, 0.026, 0.010));
    const bandLRGeo = tracker.geo(new THREE.BoxGeometry(0.010, 0.026, d + 0.012));
    [footH + 0.045, h - 0.045].forEach((by) => {
      [-1, 1].forEach((s) => {
        const bFB = new THREE.Mesh(bandFBGeo, mats.wroughtIron);
        bFB.position.set(0, by, s * (d * 0.5 + 0.004));
        const bLR = new THREE.Mesh(bandLRGeo, mats.wroughtIron);
        bLR.position.set(s * (w * 0.5 + 0.004), by, 0);
        cg.add(bFB, bLR);
      });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
        const cX = new THREE.Mesh(cornerArmXGeo, mats.wroughtIron);
        cX.position.set(sx * (w * 0.5 - 0.042), by, sz * (d * 0.5 + 0.006));
        const cZ = new THREE.Mesh(cornerArmZGeo, mats.wroughtIron);
        cZ.position.set(sx * (w * 0.5 + 0.006), by, sz * (d * 0.5 - 0.042));
        const rv = new THREE.Mesh(crateRivetGeo, mats.antiqueBrass);
        rv.position.set(sx * (w * 0.5 - 0.028), by, sz * (d * 0.5 + 0.014));
        cg.add(cX, cZ, rv);
      });
    });

    // 两侧锻铁提手环（无字无货牌，保持原木箱洁净立面）
    [-1, 1].forEach((sx) => {
      const ring = new THREE.Mesh(crateRingGeo, mats.wroughtIron);
      ring.rotation.y = Math.PI * 0.5;
      ring.position.set(sx * (w * 0.5 + 0.016), footH + bodyH * 0.54, 0);
      cg.add(ring);
    });

    // 差异化叙事酒瓶与开箱细节
    if (variant === 'sealed_ice') {
      const topBottle = createVintageBottle({ kind: 'ice', scale: 0.94 });
      topBottle.position.set(-0.12, h, -0.04);
      topBottle.rotation.y = 0.42;
      const layBottle = createVintageBottle({ kind: 'ruby', scale: 0.92, withShadow: false });
      layBottle.rotation.set(Math.PI * 0.5, 0, -0.35);
      layBottle.position.set(0.14, h + 0.056, 0.08);
      cg.add(topBottle, layBottle);
    } else if (variant === 'open_bottles_large') {
      const trayY = h - 0.30;
      const tray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.09, 0.025, d - 0.09)), mats.oakTrim);
      tray.position.y = trayY;
      const divX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.09, 0.24, 0.016)), mats.oakTrim);
      divX.position.y = trayY + 0.13;
      const divZ1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.016, 0.24, d - 0.09)), mats.oakTrim);
      divZ1.position.set(-w * 0.16, trayY + 0.13, 0);
      const divZ2 = divZ1.clone();
      divZ2.position.x = w * 0.16;
      cg.add(tray, divX, divZ1, divZ2);

      const kinds = ['ruby', 'ice', 'amber', 'ice', 'ruby', 'amber'];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const b = createVintageBottle({ kind: kinds[r * 3 + c], scale: 0.96 });
          b.position.set((c - 1) * 0.22, trayY + 0.012, (r - 0.5) * 0.24);
          b.rotation.y = (r * 3 + c) * 0.7;
          cg.add(b);
        }
      }
      // 斜靠箱侧的掀开木盖板（精确三角落底 y=0 且上沿紧靠木箱外壁，零浮空零穿箱）
      const lidLen = w * 0.48;
      const lidThick = 0.026;
      const lidTilt = 1.24;
      const lidHalfL = lidLen * 0.5;
      const lidHalfT = lidThick * 0.5;
      const lidCenterY = lidHalfL * Math.sin(lidTilt) + lidHalfT * Math.cos(lidTilt);
      const lidCenterX = -w * 0.5 - slatT * 0.5 - (lidHalfL * Math.cos(lidTilt) + lidHalfT * Math.sin(lidTilt));
      const leanLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lidLen, lidThick, d * 0.90)), mats.darkOak);
      leanLid.position.set(lidCenterX, lidCenterY, 0.02);
      leanLid.rotation.z = lidTilt;
      cg.add(leanLid);
    } else if (variant === 'branded_amber') {
      const topBrandy = createVintageBottle({ kind: 'amber', scale: 0.96 });
      topBrandy.position.set(0.08, h, -0.06);
      const topGoblet = createSilverGoblet({ wineColor: 0x9a4d12, scale: 0.90 });
      topGoblet.position.set(-0.12, h, 0.10);
      cg.add(topBrandy, topGoblet);
      for (let k = 0; k < 4; k++) {
        const ck = new THREE.Mesh(corkGeo, mats.cork);
        ck.position.set(-0.16 + k * 0.06, h + 0.016, -0.14 + (k % 2) * 0.06);
        ck.rotation.set(Math.PI * 0.5, k * 0.9, 0.2);
        cg.add(ck);
      }
    } else if (variant === 'fg_open_left' || variant === 'fg_open_right') {
      const trayY = h - 0.28;
      const tray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.08, 0.022, d - 0.08)), mats.oakTrim);
      tray.position.y = trayY;
      const divX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.08, 0.21, 0.014)), mats.oakTrim);
      divX.position.y = trayY + 0.115;
      const divZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.21, d - 0.08)), mats.oakTrim);
      divZ.position.y = trayY + 0.115;
      cg.add(tray, divX, divZ);

      // 箱内防震稻草护垫丝条
      for (let st = 0; st < 8; st++) {
        const strand = new THREE.Mesh(strawStrandGeo, crateStrawMat);
        strand.position.set(((st % 4) - 1.5) * 0.09, trayY + 0.018 + (st % 2) * 0.01, (st < 4 ? -0.08 : 0.09));
        strand.rotation.set(0.08, st * 0.72, (st % 3 - 1) * 0.12);
        cg.add(strand);
      }

      if (variant === 'fg_open_left') {
        const spots = [
          [-0.12, -0.10, 'ice'],
          [0.12, -0.10, 'ruby'],
          [-0.12, 0.10, 'amber'],
          [0.12, 0.10, 'ice'],
        ];
        spots.forEach(([bx, bz, kind], bi) => {
          const b = createVintageBottle({ kind, scale: 0.92 });
          b.position.set(bx, trayY + 0.012, bz);
          b.rotation.y = bi * 0.85;
          cg.add(b);
        });
      } else {
        const b1 = createVintageBottle({ kind: 'ice', scale: 0.90 });
        b1.position.set(-0.11, trayY + 0.012, -0.09);
        const b2 = createVintageBottle({ kind: 'ruby', scale: 0.90 });
        b2.position.set(0.11, trayY + 0.012, -0.09);
        const b3 = createVintageBottle({ kind: 'amber', scale: 0.88 });
        b3.position.set(-0.04, trayY + 0.06, 0.09);
        b3.rotation.set(0.32, 0.4, -0.28);
        // 半搭箱沿的启开木条板
        const halfLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.96, 0.022, d * 0.34)), mats.darkOak);
        halfLid.position.set(0.04, h + 0.012, -d * 0.30);
        halfLid.rotation.y = 0.18;
        cg.add(b1, b2, b3, halfLid);
      }
    }

    return cg;
  }

  for (let ci = 0; ci < RAW_CRATE_SPECS.length; ci++) {
    group.add(createCraftedWineCrate(RAW_CRATE_SPECS[ci], ci));
  }

  // =========================================================================
  // 4. R6 次级微细节：潮湿石缝幽苔、年份铜牌、防潮垂旗与散落碎石/软木塞
  // =========================================================================

  // 4a. P1-2 协同：柱根石缝潮湿暗绿幽苔簇（前移至 z = -4.04 稳贴石墩基座前缘，100% 脱离柱基实体、储酒架与橡木巨桶零穿模！）
  const mossClumpSpots = [
    { x: -13.55, z: -4.04, w: 0.48, h: 0.24, seed: 31 },
    { x: -8.35, z: -4.04, w: 0.46, h: 0.23, seed: 47 },
    { x: -2.85, z: -4.04, w: 0.46, h: 0.22, seed: 59 },
    { x: 2.55, z: -4.04, w: 0.46, h: 0.23, seed: 73 },
    { x: 12.05, z: -4.04, w: 0.46, h: 0.24, seed: 89 },
  ];
  const mossClusters = [];
  for (let i = 0; i < mossClumpSpots.length; i++) {
    const ms = mossClumpSpots[i];
    const tuft = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: ms.w,
      height: ms.h,
      depth: 0.30,
      layers: 5,
      color: 0x628668,
      swayAmp: 0.012,
      withShadow: false,
      seed: ms.seed,
    });
    tuft.position.set(ms.x, 0, ms.z);
    group.add(tuft);
    mossClusters.push(tuft);

    const softMossAo = H.createContactShadowDecal(tracker, {
      w: ms.w * 1.05,
      d: 0.36,
      opacity: 0.14,
      shape: 'oval',
      y: 0.006,
      color: 0x111a2a,
    });
    softMossAo.position.set(ms.x, 0.006, ms.z);
    group.add(softMossAo);
  }

  // （已移除巨型橡木桶年份牌匾与专属锻铁支架，保持橡木桶本体与铁箍洁净造型）

  // 4d. P1-2 修复：随机顶点扰动棱角多面体粗岩碎石（彻底取代压扁光滑球体假石子）
  function buildAngularRockGeo(seed) {
    const raw = new THREE.IcosahedronGeometry(0.082, 0);
    const geo = raw.index ? raw.toNonIndexed() : raw;
    if (geo !== raw) raw.dispose();
    const pos = geo.attributes.position;
    const hash3 = (x, y, z, ch) => {
      const qx = Math.round(x * 1000);
      const qy = Math.round(y * 1000);
      const qz = Math.round(z * 1000);
      let h = (Math.imul(qx, 374761393) ^ Math.imul(qy, 668265263) ^ Math.imul(qz, 2147483647) ^ Math.imul(seed + ch * 97, 1274126177)) >>> 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const sx = 0.92 + hash3(1, 2, 3, 1) * 0.48;
    const sy = 0.52 + hash3(4, 5, 6, 2) * 0.30;
    const sz = 0.80 + hash3(7, 8, 9, 3) * 0.45;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      // 按共享顶点量化坐标施加一致扰动（保水密无裂缝）+ 强棱角切面偏移
      const rScale = 0.72 + hash3(vx, vy, vz, 0) * 0.58;
      const nx = vx * rScale * sx + (hash3(vx, vy, vz, 4) - 0.5) * 0.018;
      let ny = vy * rScale * sy + (hash3(vx, vy, vz, 5) - 0.5) * 0.014;
      const nz = vz * rScale * sz + (hash3(vx, vy, vz, 6) - 0.5) * 0.018;
      // 底部微平切自然嵌地，防止圆滚滚悬浮感
      if (ny < -0.022) ny = -0.022 + (ny + 0.022) * 0.25;
      pos.setXYZ(i, nx, ny, nz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const angularRockGeos = [
    buildAngularRockGeo(173),
    buildAngularRockGeo(389),
    buildAngularRockGeo(619),
  ];
  const angularRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    bumpMap: cobbleBump,
    bumpScale: 0.036,
    roughnessMap: cobbleRough,
    roughness: 0.93,
    metalness: 0.04,
    envMapIntensity: 0.42,
    flatShading: true,
  }));

  // P2：柔和径向渐隐小物件底影贴图（供全部碎石与地面散落软木塞单批次 InstancedMesh 加厚接地底影）
  function createSmallPropAoAlphaTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 128;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const g = c.getContext('2d');
    if (!g) return null;
    g.fillStyle = '#000000';
    g.fillRect(0, 0, sz, sz);
    const rg = g.createRadialGradient(sz * 0.5, sz * 0.5, 2, sz * 0.5, sz * 0.5, sz * 0.48);
    rg.addColorStop(0.0, 'rgb(236,236,236)');
    rg.addColorStop(0.45, 'rgb(138,138,138)');
    rg.addColorStop(0.78, 'rgb(34,34,34)');
    rg.addColorStop(1.0, 'rgb(0,0,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, sz, sz);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const smallPropAoGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  smallPropAoGeo.rotateX(-Math.PI * 0.5);
  const smallPropAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x09101c,
    alphaMap: createSmallPropAoAlphaTex(),
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  const pebbleZones = [
    { x: -13.2, z: -0.6, w: 2.2, d: 2.4, count: 14, seed: 101 },
    { x: -5.4, z: -2.2, w: 2.6, d: 1.2, count: 12, seed: 113 },
    { x: 4.1, z: -2.2, w: 2.4, d: 1.2, count: 12, seed: 127 },
    { x: 11.8, z: -1.1, w: 2.2, d: 2.2, count: 16, seed: 139 },
  ];
  // P2：压暗地面碎石明度，融入潮湿玄武岩地窖青石板
  const rockTonePalette = [0x323b49, 0x3d4757, 0x2b3340, 0x444f5f, 0x353f4d];
  const rockBuckets = [[], [], []];
  const rockColors = [[], [], []];
  const rockShadowMatrices = [];
  const rockDummy = new THREE.Object3D();
  const shadowDummy = new THREE.Object3D();
  const tmpRockCol = new THREE.Color();

  for (let zi = 0; zi < pebbleZones.length; zi++) {
    const pz = pebbleZones[zi];
    let rSeed = (pz.seed * 7919 + 104729) >>> 0;
    const zRand = () => {
      rSeed = (rSeed * 1664525 + 1013904223) >>> 0;
      return rSeed / 4294967296;
    };
    for (let k = 0; k < pz.count; k++) {
      const bIdx = k % angularRockGeos.length;
      const rx = pz.x + (zRand() - 0.5) * pz.w;
      const rz = pz.z + (zRand() - 0.5) * pz.d;
      const scBase = 0.42 + zRand() * 0.52;
      const scX = scBase * (0.78 + zRand() * 0.48);
      const scY = scBase * (0.68 + zRand() * 0.42);
      const scZ = scBase * (0.78 + zRand() * 0.46);
      const ry = zRand() * Math.PI * 2;
      rockDummy.position.set(rx, 0.015 * scY, rz);
      rockDummy.rotation.set(
        (zRand() - 0.5) * 0.35,
        ry,
        (zRand() - 0.5) * 0.35
      );
      rockDummy.scale.set(scX, scY, scZ);
      rockDummy.updateMatrix();
      rockBuckets[bIdx].push(rockDummy.matrix.clone());
      tmpRockCol.setHex(rockTonePalette[Math.floor(zRand() * rockTonePalette.length)]);
      rockColors[bIdx].push(tmpRockCol.clone());

      shadowDummy.position.set(rx, 0.005, rz);
      shadowDummy.rotation.set(0, ry, 0);
      shadowDummy.scale.set(scX * 0.24, 1, scZ * 0.22);
      shadowDummy.updateMatrix();
      rockShadowMatrices.push(shadowDummy.matrix.clone());
    }
  }
  for (let bi = 0; bi < angularRockGeos.length; bi++) {
    const matsList = rockBuckets[bi];
    if (matsList.length === 0) continue;
    const im = new THREE.InstancedMesh(angularRockGeos[bi], angularRockMat, matsList.length);
    im.name = `cellar_angular_rocks_${bi}`;
    im.receiveShadow = true;
    for (let i = 0; i < matsList.length; i++) {
      im.setMatrixAt(i, matsList[i]);
      im.setColorAt(i, rockColors[bi][i]);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    group.add(im);
  }
  if (rockShadowMatrices.length > 0) {
    const rockShadowIm = new THREE.InstancedMesh(smallPropAoGeo, smallPropAoMat, rockShadowMatrices.length);
    rockShadowIm.name = 'cellar_angular_rock_shadows';
    rockShadowIm.renderOrder = 1;
    for (let i = 0; i < rockShadowMatrices.length; i++) {
      rockShadowIm.setMatrixAt(i, rockShadowMatrices[i]);
    }
    rockShadowIm.instanceMatrix.needsUpdate = true;
    group.add(rockShadowIm);
  }

  // P2：品酒台与核心橡木桶旁散落浸酒暗软木塞 + 单批次柔和底影贴片（压暗明度且扎实接地）
  {
    const spots = [
      [-3.55, 2.55], [-3.22, 2.48], [-2.42, 2.52], [-2.14, 2.62], [-2.75, 3.36],
      [-5.35, -2.05], [-4.42, -2.18], [-4.95, -2.42], [-4.25, -2.55],
      [0.82, -2.24], [1.46, -2.35], [1.28, -2.18],
      [6.55, -2.15], [7.42, -2.18], [-8.25, -2.12], [-9.22, -2.24],
      [-3.88, 2.56], [-1.98, 2.44],
    ];
    const scatterCorks = new THREE.InstancedMesh(corkGeo, mats.agedFloorCork, spots.length);
    scatterCorks.name = 'cellar_floor_corks';
    const corkShadows = new THREE.InstancedMesh(smallPropAoGeo, smallPropAoMat, spots.length);
    corkShadows.name = 'cellar_floor_cork_shadows';
    corkShadows.renderOrder = 1;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < spots.length; i++) {
      const sc = 0.85 + (i % 4) * 0.14;
      const rotY = i * 1.17;
      dummy.position.set(spots[i][0], 0.015, spots[i][1]);
      dummy.rotation.set(Math.PI * 0.5, rotY, (i % 3) * 0.4);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      scatterCorks.setMatrixAt(i, dummy.matrix);

      shadowDummy.position.set(spots[i][0], 0.005, spots[i][1]);
      shadowDummy.rotation.set(0, rotY, 0);
      shadowDummy.scale.set(0.088 * sc, 1, 0.062 * sc);
      shadowDummy.updateMatrix();
      corkShadows.setMatrixAt(i, shadowDummy.matrix);
    }
    scatterCorks.instanceMatrix.needsUpdate = true;
    corkShadows.instanceMatrix.needsUpdate = true;
    group.add(scatterCorks, corkShadows);
  }

  // =========================================================================
  // 5. R7 地窖柔和微尘（P2 收敛颗粒尺寸，中央尘盒退后避让主角前景镜头）
  // =========================================================================
  const moteDensity = isSoftware ? 0.55 : 0.85;
  const dustSpecs = [
    { x: -2.85, y: 1.75, z: 2.05, w: 2.4, h: 2.4, d: 1.6, count: 20, colors: [0xffe4b5, 0xf5deb3, 0xe2e8f0], seed: 809 },
    { x: 5.85, y: 2.15, z: -2.55, w: 3.0, h: 3.0, d: 2.0, count: 24, colors: [0xf5deb3, 0xcbd5e1, 0xbae6fd], seed: 827 },
    { x: 0.10, y: 1.85, z: -0.95, w: 3.6, h: 2.4, d: 2.0, count: 20, colors: [0xe2e8f0, 0xcbd5e1, 0xf5deb3], seed: 853 },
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
      size: 7.5,
      opacity: 0.24,
      speed: 0.16,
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

    // 7a. 柔羽火把焰实时同步 cellar.js 火把点光强弱（P1-2：原火把 halo 已隐藏，warmHalo 收敛于 0.30..0.44 零过曝）
    for (let i = 0; i < softFlameEntries.length; i++) {
      const sf = softFlameEntries[i];
      const power = sf.light ? THREE.MathUtils.clamp(sf.light.intensity / 3.25, 0, 1.45) : 0.9;
      sf.group.visible = power > 0.04;
      if (sf.group.visible) {
        sf.mat.uniforms.uTime.value = elapsed;
        sf.mat.uniforms.uPower.value = power;
        const pulse = 0.92 + 0.08 * Math.sin(elapsed * 8.6 + sf.phase);
        const normP = THREE.MathUtils.clamp((power - 0.15) / 1.15, 0, 1);
        const baseOp = power < 0.25
          ? THREE.MathUtils.lerp(0.08, 0.30, power / 0.25)
          : THREE.MathUtils.lerp(0.30, 0.44, normP);
        sf.haloMat.opacity = THREE.MathUtils.clamp(baseOp * pulse, 0.0, 0.44);
        const hs = 1.12 + 0.24 * Math.min(1.15, power) * pulse;
        sf.halo.scale.set(hs, hs * 1.12, 1);
      }
    }

    // 7b. 石墩锻铁壁灯与桌面黄铜防风油灯微光呼吸（P2 收敛壁灯光晕防最中心死白）
    for (let i = 0; i < wallSconces.length; i++) {
      const ws = wallSconces[i];
      const flicker = 0.92 + 0.08 * Math.sin(elapsed * 6.4 + ws.phase) + 0.04 * Math.cos(elapsed * 11.2 + ws.phase);
      ws.lanternG.rotation.z = Math.sin(elapsed * 0.9 + ws.phase) * 0.014;
      ws.glowMat.opacity = 0.19 * flicker;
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
      if (dist > 1.85) {
        if (im.ringMesh) {
          im.ringMesh.visible = false;
          im.ringMesh.material.uniforms.uOpacity.value = 0;
        }
      } else {
        im.mk.update(elapsed + i * 0.9);
        if (im.ringMesh) {
          const fade = THREE.MathUtils.smoothstep(1.85 - dist, 0.0, 1.0);
          im.ringMesh.visible = fade > 0.01;
          im.ringMesh.material.uniforms.uOpacity.value *= fade * 0.45;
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
