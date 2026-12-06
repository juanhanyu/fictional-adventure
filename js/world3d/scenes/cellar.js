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
export function buildScene(THREE, ctx) {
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
