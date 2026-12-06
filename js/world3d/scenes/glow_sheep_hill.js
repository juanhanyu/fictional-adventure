/**
 * glow_sheep_hill.js
 * 《转生千金～到了异世界就要悠闲地生活》 · HD-2D 3D 场景模块
 * 番外 · 萤尾羊星河山丘（卷三第 3.1 章《萤尾羊》春夜繁星原野）
 *
 * 五阶段打磨：精制 → 再精细化 → 高质量化 → 创意化 → 检查（含 V3 终极视觉精修：风车下方厚实深青绿/暗岩山脊丘顶石坡台与接地阴影彻底消除浮空感、消除横穿屏幕斜拉黑线并改为风车旁短柱精准锚定、顶部星空全面改用 glowDisc 柔边圆星禁用硬矩形色块、栅栏后溪岸石群扎实沉入草坡）
 * 创意亮点：
 *   ① 星河牧羊·萤尾羊星座奔跑（8 只程序化蓬松萤尾羊沿双环星座轨跃动并拖曳银河光带）
 *   ② 乘风飞翔·风之托举流光（多层逆旋 GLSL 风纹光环 + 冲天青金体积风柱 + 螺旋星瓣升腾）
 */

export const SCENE_META = {
  id: 'glow_sheep_hill',
  walkBounds: { minX: -18.5, maxX: 18.5, minZ: -2.6, maxZ: 2.8 },
  camera: { height: 5.2, dist: 15.8, fov: 40, lookY: 2.65, minX: -12.5, maxX: 12.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['星河牧羊·萤尾羊星座奔跑', '乘风飞翔·风之托举流光'],
};

/* ============================================================================
 * 确定性伪随机工具 & 程序化 Canvas 纹理构建器（仅注册至场景 tracker）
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

/** 安全克隆共享贴图并设置 Repeat（严禁将未克隆的共享贴图注册进 tracker.tex） */
function cloneTexRepeatSafe(THREE, tracker, srcTex, rx, ry) {
  if (!srcTex || typeof srcTex.clone !== 'function') return null;
  const t = srcTex.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return tracker.tex(t);
}

/** 阶段2·自定义 Canvas PBR 纹理 1：春夜星露草甸地面漫反射 + Sobel 法线 */
function createStarDewGrassTexture(THREE, tracker, worldTex) {
  if (typeof document === 'undefined' || !document.createElement) return { map: null, normalMap: null };
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  const rng = makeRng(31091);

  // 夜草底色渐变（吉卜力通透夜翠靛青基调）
  const bg = ctx.createLinearGradient(0, 0, 0, sz);
  bg.addColorStop(0, '#163445');
  bg.addColorStop(0.5, '#1d444b');
  bg.addColorStop(1, '#142e3d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 柔和三叶草苔藓与浅青色草斑层次
  for (let i = 0; i < 120; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 20 + rng() * 54;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const pick = rng();
    const tone = pick > 0.62
      ? 'rgba(48, 118, 102, 0.24)'
      : pick > 0.28
        ? 'rgba(26, 62, 98, 0.26)'
        : 'rgba(66, 138, 112, 0.18)';
    g.addColorStop(0, tone);
    g.addColorStop(1, 'rgba(20, 45, 55, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 双层细密吉卜力手绘春草丝笔触（深影草茎 + 月光银翠草尖）
  for (let i = 0; i < 3200; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const h = 5 + rng() * 13;
    const lean = (rng() - 0.42) * 7;
    const pick = rng();
    ctx.strokeStyle = pick > 0.42
      ? `rgba(${38 + Math.floor(rng() * 34)}, ${104 + Math.floor(rng() * 52)}, ${90 + Math.floor(rng() * 40)}, 0.48)`
      : pick > 0.14
        ? `rgba(${86 + Math.floor(rng() * 48)}, ${162 + Math.floor(rng() * 56)}, ${148 + Math.floor(rng() * 50)}, 0.36)`
        : `rgba(18, 42, 48, 0.42)`;
    ctx.lineWidth = 1.15 + rng() * 0.65;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * 0.4, y - h * 0.55, x + lean, y - h);
    ctx.stroke();
  }

  // 星露微光草尖与零星小碎花点
  for (let i = 0; i < 210; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 1.1 + rng() * 2.2;
    const pick = rng();
    ctx.fillStyle = pick > 0.72
      ? 'rgba(254, 240, 138, 0.54)'
      : pick > 0.36
        ? 'rgba(186, 230, 253, 0.52)'
        : 'rgba(167, 243, 208, 0.52)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = tracker.tex(new THREE.CanvasTexture(c));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 4);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const rawNorm = typeof worldTex?.createNormalFromCanvas === 'function'
    ? worldTex.createNormalFromCanvas(c, 2.2, { repeat: true, rx: 9, ry: 4 })
    : null;
  const normalMap = rawNorm ? cloneTexRepeatSafe(THREE, tracker, rawNorm, 9, 4) : null;
  return { map, normalMap };
}

/** 精雕 PBR 纹理：萤尾羊蓬松卷曲羊毛绒（密集柔和螺旋绒团漫反射 + Sobel 立体法线） */
function createFluffyWoolPBR(THREE, tracker, worldTex) {
  if (typeof document === 'undefined' || !document.createElement) return { map: null, normalMap: null };
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  const rng = makeRng(88421);

  ctx.fillStyle = '#e7e1d5';
  ctx.fillRect(0, 0, sz, sz);

  // 3 层无接缝环绕卷曲羊毛绒簇（无缝平铺，打造蓬松软糯手感）
  for (let i = 0; i < 240; i++) {
    const cx = rng() * sz;
    const cy = rng() * sz;
    const r = 10 + rng() * 15;
    for (const ox of [-sz, 0, sz]) {
      for (const oy of [-sz, 0, sz]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -r || px > sz + r || py < -r || py > sz + r) continue;
        const rg = ctx.createRadialGradient(px - r * 0.24, py - r * 0.24, r * 0.12, px, py, r);
        rg.addColorStop(0.0, 'rgba(255, 253, 248, 0.92)');
        rg.addColorStop(0.62, 'rgba(240, 234, 222, 0.85)');
        rg.addColorStop(0.92, 'rgba(196, 188, 176, 0.72)');
        rg.addColorStop(1.0, 'rgba(180, 172, 162, 0.0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();

        // 精细羊毛卷曲弧丝高光
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, r * 0.56, rng() * Math.PI, rng() * Math.PI + 2.2);
        ctx.stroke();
      }
    }
  }

  const map = tracker.tex(new THREE.CanvasTexture(c));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const rawNorm = typeof worldTex?.createNormalFromCanvas === 'function'
    ? worldTex.createNormalFromCanvas(c, 3.0, { repeat: true, rx: 3, ry: 2 })
    : null;
  const normalMap = rawNorm ? cloneTexRepeatSafe(THREE, tracker, rawNorm, 3, 2) : null;
  return { map, normalMap };
}

/** 精雕 PBR 纹理：风化阿尔卑斯牧场原木（银褐沧桑裂纹 + 淡青地衣斑） */
function createWeatheredPastureWoodPBR(THREE, tracker, worldTex) {
  if (typeof document === 'undefined' || !document.createElement) return { map: null, normalMap: null };
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  const rng = makeRng(44903);

  const bg = ctx.createLinearGradient(0, 0, sz, 0);
  bg.addColorStop(0, '#5a4637');
  bg.addColorStop(0.5, '#6d5746');
  bg.addColorStop(1, '#534033');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 140; i++) {
    const x = rng() * sz;
    const w = 1 + rng() * 3.5;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(30,20,14,0.32)' : 'rgba(182,174,162,0.16)';
    ctx.fillRect(x, 0, w, sz);
  }
  // 微量山谷青苔地衣斑点
  for (let i = 0; i < 18; i++) {
    const gx = rng() * sz;
    const gy = sz * (0.55 + rng() * 0.45);
    const gr = 6 + rng() * 14;
    const mg = ctx.createRadialGradient(gx, gy, 1, gx, gy, gr);
    mg.addColorStop(0, 'rgba(72, 126, 98, 0.34)');
    mg.addColorStop(1, 'rgba(72, 126, 98, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = tracker.tex(new THREE.CanvasTexture(c));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const rawNorm = typeof worldTex?.createNormalFromCanvas === 'function'
    ? worldTex.createNormalFromCanvas(c, 2.5, { repeat: true, rx: 2, ry: 2 })
    : null;
  const normalMap = rawNorm
    ? cloneTexRepeatSafe(THREE, tracker, rawNorm, 2, 2)
    : cloneTexRepeatSafe(THREE, tracker, worldTex?.normals?.walnut, 2, 2);
  return { map, normalMap };
}

/** 构造一体雕塑云朵羊毛躯干几何体（高频球谐蓬松绒浪，彻底消除粗陋球团拼接缝！） */
function createSculptedFleeceBodyGeo(THREE, tracker) {
  const geo = tracker.geo(new THREE.SphereGeometry(0.45, 30, 22));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / 0.45;
    const uy = pos.getY(i) / 0.45;
    const uz = pos.getZ(i) / 0.45;
    const theta = Math.atan2(uz, ux);
    const phi = Math.acos(Math.max(-1, Math.min(1, uy)));
    // 柔润多频卷毛蓬松起伏（云朵绵羊自然绒波，无生硬球体接缝）
    const billow =
      Math.sin(theta * 5.0 + phi * 3.0) * 0.048 +
      Math.cos(theta * 8.0 - phi * 6.0) * 0.032 +
      Math.sin(phi * 9.0 + ux * 4.5) * 0.022;
    const r = 1.0 + billow * (0.55 + 0.45 * Math.sin(phi));
    // 饱满可爱的梨形绵羊躯干比例（胸腹圆润、臀部丰腴、腹部略收贴合四足）
    const rx = ux * 0.56 * r;
    const bellyTuck = uy < -0.2 ? 0.86 : 1.0;
    const rumpBoost = ux < 0 ? 1.0 + (-ux) * 0.09 : 1.0;
    const ry = uy * 0.41 * r * bellyTuck * rumpBoost;
    const rz = uz * 0.40 * r * rumpBoost;
    pos.setXYZ(i, rx, ry, rz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造蓬松雕琢绒毛小簇（用于颈圈绒毛、额前卷毛刘海与发光尾基绒球） */
function createSculptedFleecePuffGeo(THREE, tracker, radius = 0.22, detail = 16) {
  const geo = tracker.geo(new THREE.SphereGeometry(radius, detail, Math.max(10, detail - 4)));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / radius;
    const uy = pos.getY(i) / radius;
    const uz = pos.getZ(i) / radius;
    const wave =
      Math.sin(ux * 6.5 + uy * 5.0) * 0.08 +
      Math.cos(uz * 7.0 - ux * 4.5) * 0.06;
    const s = 1.0 + wave;
    pos.setXYZ(i, ux * radius * s, uy * radius * s, uz * radius * s);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 阶段2·自定义 Canvas 纹理 2：牧羊星座铜盘铭文纹理（漫反射 + 仅星轨发光掩码，杜绝整盘泛白过曝） */
function createConstellationPlaqueTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return { map: null, emissiveMap: null };
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  const ec = document.createElement('canvas');
  ec.width = sz;
  ec.height = sz;
  const ectx = ec.getContext('2d');
  const cx = 128;
  const cy = 128;

  // 漫反射：深邃皇家夜靛底盘 + 鎏金刻度圈 + 8字星轨
  const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 124);
  bg.addColorStop(0, '#18325a');
  bg.addColorStop(0.68, '#0f2140');
  bg.addColorStop(1, '#081226');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  // 发光掩码：纯黑背景，仅金线星轨与8星微亮
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, sz, sz);

  ctx.strokeStyle = '#d8b35e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 116, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(147, 197, 253, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.stroke();

  // 刻度细线
  ctx.strokeStyle = 'rgba(216, 179, 94, 0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 96, cy + Math.sin(a) * 96);
    ctx.lineTo(cx + Math.cos(a) * 109, cy + Math.sin(a) * 109);
    ctx.stroke();
  }

  // 绘制 8 字星轨双环星座线（漫反射与发光掩码同步）
  const drawOrbit = (g2d, strokeCol, lw) => {
    g2d.strokeStyle = strokeCol;
    g2d.lineWidth = lw;
    g2d.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const px = cx + Math.sin(a) * 74;
      const py = cy + Math.sin(a * 2) * 33;
      if (i === 0) g2d.moveTo(px, py);
      else g2d.lineTo(px, py);
    }
    g2d.stroke();
  };
  drawOrbit(ctx, '#f0ce74', 2.4);
  drawOrbit(ectx, '#9c8340', 2.0);

  // 8 颗星座主星代表 8 只萤尾羊
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = cx + Math.sin(a) * 74;
    const sy = cy + Math.sin(a * 2) * 33;
    const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, 9);
    sg.addColorStop(0, '#fffbeb');
    sg.addColorStop(0.45, '#fde68a');
    sg.addColorStop(1, 'rgba(134, 239, 172, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, 9, 0, Math.PI * 2);
    ctx.fill();

    const eg = ectx.createRadialGradient(sx, sy, 1, sx, sy, 8);
    eg.addColorStop(0, '#ffe89c');
    eg.addColorStop(0.55, '#86c89e');
    eg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ectx.fillStyle = eg;
    ectx.beginPath();
    ectx.arc(sx, sy, 8, 0, Math.PI * 2);
    ectx.fill();
  }

  const map = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const emissiveMap = tracker.tex(new THREE.CanvasTexture(ec));
  if ('SRGBColorSpace' in THREE) emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.needsUpdate = true;
  return { map, emissiveMap };
}

/** 风车亚麻风帆编织拼接 CanvasTexture（暖米白麻布纹理 + 车缝格线 + 皇家蓝金边饰） */
function createWindmillSailTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const rng = makeRng(66317);

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#efe5cf');
  bg.addColorStop(0.5, '#e6d9bf');
  bg.addColorStop(1, '#d8c8aa');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 细密亚麻布经纬织纹
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(130, 108, 78, 0.08)' : 'rgba(255, 250, 238, 0.07)';
    ctx.fillRect(0, y, w, 1.5);
  }
  for (let x = 0; x < w; x += 4) {
    ctx.fillStyle = 'rgba(120, 98, 72, 0.06)';
    ctx.fillRect(x, 0, 1.5, h);
  }

  // 柔和风蚀折影
  for (let i = 0; i < 24; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const r = 18 + rng() * 38;
    const g = ctx.createRadialGradient(px, py, 2, px, py, r);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(255, 250, 235, 0.14)' : 'rgba(128, 106, 80, 0.10)');
    g.addColorStop(1, 'rgba(200, 185, 160, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 帆布分格缝线与醒目优雅皇家蓝金织边（降 emissive 后织纹清晰精致）
  ctx.strokeStyle = 'rgba(72, 52, 34, 0.48)';
  ctx.lineWidth = 3.5;
  for (let k = 1; k < 5; k++) {
    const sy = (k / 5) * h;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(w, sy);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 0);
  ctx.lineTo(w * 0.5, h);
  ctx.stroke();

  // 帆梢与外沿北境皇家蓝金双道装饰织带
  ctx.fillStyle = '#1d4ea6';
  ctx.fillRect(0, 18, w, 30);
  ctx.fillRect(w - 26, 0, 14, h);
  ctx.fillStyle = '#e5c064';
  ctx.fillRect(0, 14, w, 5);
  ctx.fillRect(0, 48, w, 5);
  ctx.fillRect(w - 30, 0, 4, h);
  ctx.fillRect(w - 12, 0, 4, h);

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** 自然花岗岩碎晶贴图（暖青灰矿物颗粒 + 节理，供溪岸石、风车岩块、干砌矮石墙复用） */
function createGraniteRockTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeRng(77241);
  ctx.fillStyle = '#7a7e80';
  ctx.fillRect(0, 0, sz, sz);
  for (let i = 0; i < 48; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 14 + rng() * 34;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(154,152,146,0.24)' : 'rgba(58,62,66,0.26)');
    g.addColorStop(1, 'rgba(116,118,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 1800; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const s = 1.0 + rng() * 2.2;
    const pick = rng();
    ctx.fillStyle = pick > 0.66
      ? 'rgba(186,184,178,0.36)'
      : pick > 0.30
        ? 'rgba(46,50,54,0.38)'
        : 'rgba(128,122,108,0.32)';
    ctx.fillRect(x, y, s, s);
  }
  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** 岩石世界法线 Y 向原生青苔混合（支持 InstancedMesh，彻底告别光滑绿半球瓜皮帽！） */
function applyWorldNormalMoss(THREE, mat, keySuffix = 'rock', strength = 0.54) {
  mat.customProgramCacheKey = () => 'w3d_gsh_world_moss_' + keySuffix;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vMossWorldN;
        varying vec3 vMossWorldP;
        `
      )
      .replace(
        '#include <worldpos_vertex>',
        /* glsl */ `
        #include <worldpos_vertex>
        vec3 mObjN = objectNormal;
        #ifdef USE_INSTANCING
          mObjN = mat3(instanceMatrix) * mObjN;
          vec4 mWp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        #else
          vec4 mWp = modelMatrix * vec4(transformed, 1.0);
        #endif
        vMossWorldN = normalize(mat3(modelMatrix) * mObjN);
        vMossWorldP = mWp.xyz;
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vMossWorldN;
        varying vec3 vMossWorldP;
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        float mNoise = sin(vMossWorldP.x * 4.6 + vMossWorldP.z * 3.8) * 0.5
                     + cos(vMossWorldP.x * 10.8 - vMossWorldP.z * 9.2) * 0.35
                     + sin(vMossWorldP.y * 7.5 + vMossWorldP.x * 6.2) * 0.15;
        float mMask = smoothstep(0.48, 0.84, vMossWorldN.y + mNoise * 0.24);
        vec3 natMoss = mix(vec3(0.11, 0.23, 0.17), vec3(0.18, 0.31, 0.22), mNoise * 0.5 + 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, natMoss, mMask * ${strength.toFixed(2)});
        `
      );
  };
}

/** 阶段2·自定义 Canvas 纹理 3：迎风圆石台风神羽翼纹章 */
function createWindSigilStoneTexture(THREE, tracker) {
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;

  const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 250);
  g.addColorStop(0, '#cfdbe8');
  g.addColorStop(0.65, '#9cb0c9');
  g.addColorStop(1, '#687b94');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  // 刻痕同心圆与风翼符纹
  ctx.strokeStyle = 'rgba(224, 247, 255, 0.78)';
  ctx.lineWidth = 5;
  [222, 168, 92].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
    ctx.quadraticCurveTo(
      cx + Math.cos(a + 0.35) * 145,
      cy + Math.sin(a + 0.35) * 145,
      cx + Math.cos(a + 0.14) * 214,
      cy + Math.sin(a + 0.14) * 214
    );
    ctx.stroke();
  }

  // 中央风之星徽
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? 48 : 20;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** 阶段2·自定义 Canvas 纹理 4：北境木路牌手绘指引木纹 */
function createSignpostTexture(THREE, tracker, labelTop, labelBot) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4e3524';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#2d1c12';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 120);
  for (let y = 18; y < 120; y += 22) {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.16)';
    ctx.fillRect(8, y, 240, 2);
  }
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 26px serif';
  ctx.textAlign = 'center';
  ctx.fillText(labelTop, 128, 52);
  ctx.fillStyle = '#bae6fd';
  ctx.font = '20px serif';
  ctx.fillText(labelBot, 128, 92);
  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** V3 精修·自定义 Canvas 纹理 5：柔边暗色接地接触阴影盘（锁定风车与石坡台落地实感） */
function createContactShadowTexture(THREE, tracker) {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  g.addColorStop(0, 'rgba(3, 8, 16, 0.92)');
  g.addColorStop(0.45, 'rgba(5, 13, 24, 0.72)');
  g.addColorStop(0.76, 'rgba(7, 18, 30, 0.28)');
  g.addColorStop(1, 'rgba(7, 18, 30, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* ============================================================================
 * 灵魂主角 · 程序化 3D 一体雕塑绒毛「萤尾羊」构建器（零球团生硬拼缝 + 卷毛 PBR 法线 + 月光天鹅绒 Sheen）
 * ============================================================================ */
function createGlowSheep(THREE, tracker, worldTex, {
  scale = 1.0,
  isLeader = false,
  tailHue = 0xbef264,
  coreHue = 0xfef08a,
  woolTint = 0xf8f6f0,
  seed = 1,
  sharedWool = null,
} = {}) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const woolPbr = sharedWool?.pbr || createFluffyWoolPBR(THREE, tracker, worldTex);
  const fleeceBodyGeo = sharedWool?.bodyGeo || createSculptedFleeceBodyGeo(THREE, tracker);
  const fleecePuffGeo = sharedWool?.puffGeo || createSculptedFleecePuffGeo(THREE, tracker, 0.2, 16);

  // 高质感蓬松卷毛材质（MeshPhysicalMaterial 天鹅绒月光丝绒边缘 Sheen + 卷毛 PBR 法线！）
  const woolMatOpts = {
    color: woolTint,
    emissive: new THREE.Color(isLeader ? 0x3b4d66 : 0x26344a),
    emissiveIntensity: isLeader ? 0.32 : 0.22,
    roughness: 0.9,
    metalness: 0.0,
    ...(woolPbr?.map ? { map: woolPbr.map } : {}),
    ...(woolPbr?.normalMap ? { normalMap: woolPbr.normalMap, normalScale: new THREE.Vector2(0.88, 0.88) } : {}),
  };
  const woolMat = tracker.mat(
    typeof THREE.MeshPhysicalMaterial === 'function'
      ? new THREE.MeshPhysicalMaterial({
          ...woolMatOpts,
          sheen: 0.92,
          sheenRoughness: 0.68,
          sheenColor: new THREE.Color(isLeader ? 0xdbeafe : 0xcffafe),
        })
      : new THREE.MeshStandardMaterial(woolMatOpts)
  );
  const faceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xebd9c8,
    emissive: new THREE.Color(0x2c221b),
    emissiveIntensity: 0.16,
    roughness: 0.68,
  }));
  const hoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x36241c,
    roughness: 0.64,
    metalness: 0.08,
  }));
  const eyeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0d1320,
    roughness: 0.1,
    metalness: 0.25,
  }));
  const glintMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const blushMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf9a8d4,
    transparent: true,
    opacity: 0.45,
  }));

  // 1. 一体雕塑云朵羊毛身躯（单块连续平滑球谐蓬松绒体 + 柔和胸襟绒领，彻底告别粗糙圆球拼贴！）
  const mainFleeceBody = new THREE.Mesh(fleeceBodyGeo, woolMat);
  mainFleeceBody.position.set(-0.02, 0.62, 0);
  mainFleeceBody.castShadow = true;
  mainFleeceBody.receiveShadow = true;
  bodyPivot.add(mainFleeceBody);

  // 柔软融合的丰满胸口绒领与肩背过渡蓬毛（同样使用雕塑绒浪体，无缝融入躯干）
  const chestRuff = new THREE.Mesh(fleecePuffGeo, woolMat);
  chestRuff.position.set(0.34, 0.66, 0);
  chestRuff.scale.set(1.18, 1.08, 1.24);
  chestRuff.castShadow = true;
  const rumpFluff = new THREE.Mesh(fleecePuffGeo, woolMat);
  rumpFluff.position.set(-0.42, 0.64, 0);
  rumpFluff.scale.set(1.05, 1.04, 1.18);
  bodyPivot.add(chestRuff, rumpFluff);

  // 2. 独立头颈组（支持好奇偏头、低头吃草、仰望星空）
  const headPivot = new THREE.Group();
  headPivot.position.set(0.47, 0.72, 0);
  bodyPivot.add(headPivot);

  const headMesh = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.215, 16, 14)), faceMat);
  headMesh.scale.set(1.22, 0.96, 0.92);
  headMesh.position.set(0.11, 0.02, 0);
  headPivot.add(headMesh);

  // 柔和微翘小吻部与腮帮绒毛过渡
  const muzzle = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.115, 12, 10)), faceMat);
  muzzle.scale.set(1.05, 0.78, 0.88);
  muzzle.position.set(0.28, -0.025, 0);
  headPivot.add(muzzle);

  // 头顶雕塑蓬松卷毛刘海冠（非硬球体）
  const forelock = new THREE.Mesh(fleecePuffGeo, woolMat);
  forelock.position.set(0.06, 0.19, 0);
  forelock.scale.set(0.95, 0.68, 0.98);
  const cheekL = new THREE.Mesh(fleecePuffGeo, woolMat);
  cheekL.position.set(-0.02, -0.02, 0.14);
  cheekL.scale.set(0.54, 0.56, 0.45);
  const cheekR = cheekL.clone();
  cheekR.position.z = -0.14;
  headPivot.add(forelock, cheekL, cheekR);

  // 一对柔美舒展、带暖粉绒感内耳廓的可晃动垂耳
  const earGeo = tracker.geo(new THREE.SphereGeometry(0.118, 12, 10));
  const innerEarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4b6c2,
    emissive: 0x5c2b36,
    emissiveIntensity: 0.14,
    roughness: 0.65,
  }));
  const earL = new THREE.Group();
  earL.position.set(0.02, 0.05, 0.22);
  earL.rotation.set(0.42, 0.12, -0.45);
  const earOuterL = new THREE.Mesh(earGeo, faceMat);
  earOuterL.scale.set(0.64, 1.48, 0.42);
  const earInnerL = new THREE.Mesh(earGeo, innerEarMat);
  earInnerL.scale.set(0.42, 1.12, 0.2);
  earInnerL.position.set(0.04, -0.02, 0.028);
  earL.add(earOuterL, earInnerL);

  const earR = new THREE.Group();
  earR.position.set(0.02, 0.05, -0.22);
  earR.rotation.set(-0.42, -0.12, -0.45);
  const earOuterR = new THREE.Mesh(earGeo, faceMat);
  earOuterR.scale.set(0.64, 1.48, 0.42);
  const earInnerR = new THREE.Mesh(earGeo, innerEarMat);
  earInnerR.scale.set(0.42, 1.12, 0.2);
  earInnerR.position.set(0.04, -0.02, -0.028);
  earR.add(earOuterR, earInnerR);
  headPivot.add(earL, earR);

  // 乌黑豆眼 + 双星眸高光 + 淡粉腮红
  const eyeGeo = tracker.geo(new THREE.SphereGeometry(0.039, 10, 10));
  const glintGeo = tracker.geo(new THREE.SphereGeometry(0.015, 6, 6));
  const subGlintGeo = tracker.geo(new THREE.SphereGeometry(0.008, 6, 6));
  const blushGeo = tracker.geo(new THREE.CircleGeometry(0.038, 10));
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0.28, 0.06, side * 0.115);
    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(0.312, 0.076, side * 0.125);
    const subGlint = new THREE.Mesh(subGlintGeo, glintMat);
    subGlint.position.set(0.305, 0.046, side * 0.128);
    const blush = new THREE.Mesh(blushGeo, blushMat);
    blush.position.set(0.27, -0.018, side * 0.138);
    blush.rotation.y = side > 0 ? 0.5 : Math.PI - 0.5;
    headPivot.add(eye, glint, subGlint, blush);
  });

  // 粉嫩小鼻尖
  const nose = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.032, 8, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xec9ca8, roughness: 0.42 }))
  );
  nose.position.set(0.365, -0.015, 0);
  headPivot.add(nose);

  // 领头羊专属：放宽避耳颈环 + 贴合肩背自然垂落的宽扁柔和丝绸带（贴羊毛外 2–3cm，绝不向天拱成蓝铁丝！）+ 黄铜小牧羊铃
  let bellPivot = null;
  let ribbonTailL = null;
  let ribbonTailR = null;
  if (isLeader) {
    const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c96eb,
      emissive: new THREE.Color(0x1d4099),
      emissiveIntensity: 0.14,
      roughness: 0.46,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }));
    // 颈环放宽并置于颈根胸前外圈，彻底避开左右羊耳 (0.02, 0.05, ±0.22)
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.268, 0.024, 8, 24)), ribbonMat);
    collar.position.set(-0.075, -0.045, 0);
    collar.rotation.set(0, Math.PI * 0.5, -0.34);
    headPivot.add(collar);

    // 小巧精致项后双瓣丝绸蝴蝶结（柔贴项背，不突兀拱起）
    const bowLoopGeo = tracker.geo(new THREE.TorusGeometry(0.058, 0.017, 7, 16));
    const bowL = new THREE.Mesh(bowLoopGeo, ribbonMat);
    bowL.scale.set(1.28, 0.65, 0.48);
    bowL.position.set(-0.085, 0.165, 0.072);
    bowL.rotation.set(0.28, 0.42, 0.18);
    const bowR = new THREE.Mesh(bowLoopGeo, ribbonMat);
    bowR.scale.set(1.28, 0.65, 0.48);
    bowR.position.set(-0.085, 0.165, -0.072);
    bowR.rotation.set(-0.28, -0.42, 0.18);
    const bowKnot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 10, 8)), ribbonMat);
    bowKnot.position.set(-0.08, 0.160, 0);
    headPivot.add(bowL, bowR, bowKnot);

    // 自定义宽扁柔和丝绸带几何（顺肩背自然垂落于羊毛外约 2–3cm，带精致燕尾收口，绝不拱成蓝铁丝！）
    const buildSoftSilkRibbonGeo = (sideSign, lenScale = 1.0) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.11 * lenScale, -0.02, sideSign * 0.16),
        new THREE.Vector3(-0.26 * lenScale, -0.085, sideSign * 0.28),
        new THREE.Vector3(-0.42 * lenScale, -0.175, sideSign * 0.34),
      ]);
      const segs = 14;
      const halfW = 0.036;
      const pos = [];
      const uvs = [];
      const idx = [];
      const pt = new THREE.Vector3();
      const tan = new THREE.Vector3();
      const up = new THREE.Vector3(0, 1, 0);
      const binorm = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        curve.getPoint(u, pt);
        curve.getTangent(u, tan).normalize();
        binorm.crossVectors(tan, up).normalize();
        if (binorm.lengthSq() < 0.01) binorm.set(0, 0, sideSign);
        const w = halfW * (0.72 + Math.sin(u * Math.PI * 0.85) * 0.42);
        const flutter = Math.sin(u * Math.PI * 2.0) * 0.008;
        // 丝带扁平顺贴肩背表面外倾
        const ax = pt.x + binorm.x * w * 0.35;
        const ay = pt.y + w * 0.82 + flutter;
        const az = pt.z + binorm.z * w * 0.48;
        const bx = pt.x - binorm.x * w * 0.35;
        const by = pt.y - w * 0.82 + flutter;
        const bz = pt.z - binorm.z * w * 0.48;
        pos.push(ax, ay, az, bx, by, bz);
        uvs.push(u, 0, u, 1);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return tracker.geo(geo);
    };

    ribbonTailL = new THREE.Mesh(buildSoftSilkRibbonGeo(1, 1.05), ribbonMat);
    ribbonTailL.position.set(-0.08, 0.155, 0.035);
    ribbonTailR = new THREE.Mesh(buildSoftSilkRibbonGeo(-1, 0.88), ribbonMat);
    ribbonTailR.position.set(-0.08, 0.155, -0.035);
    headPivot.add(ribbonTailL, ribbonTailR);

    // 精致车床黄铜牧羊颈铃（悬垂于颈环前下方）
    bellPivot = new THREE.Group();
    bellPivot.position.set(0.06, -0.24, 0);
    const bellMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5cd68,
      emissive: new THREE.Color(0x9a6518),
      emissiveIntensity: 0.22,
      roughness: 0.24,
      metalness: 0.88,
    }));
    const bellRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.022, 0.006, 6, 12)), bellMat);
    bellRing.position.y = -0.006;
    const bellProfile = [
      new THREE.Vector2(0.004, 0.0),
      new THREE.Vector2(0.032, -0.010),
      new THREE.Vector2(0.044, -0.036),
      new THREE.Vector2(0.056, -0.072),
      new THREE.Vector2(0.068, -0.095),
      new THREE.Vector2(0.062, -0.100),
      new THREE.Vector2(0.050, -0.078),
    ];
    const bellBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellProfile, 14)), bellMat);
    bellBody.position.y = -0.012;
    const bellClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 8)), bellMat);
    bellClapper.position.y = -0.106;
    bellPivot.add(bellRing, bellBody, bellClapper);
    headPivot.add(bellPivot);
  }

  // 3. 四条上粗下细暖米灰棕锥腿 + 蓬松羊毛裤脚 + 深棕小圆蹄（彻底告别 PVC 圆柱管腿！）
  const legMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2ab96,
    emissive: new THREE.Color(0x221a14),
    emissiveIntensity: 0.08,
    roughness: 0.84,
    metalness: 0.02,
  }));
  const upperLegGeo = tracker.geo(new THREE.CylinderGeometry(0.066, 0.044, 0.17, 10));
  upperLegGeo.translate(0, -0.085, 0);
  const lowerLegGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.031, 0.19, 10));
  lowerLegGeo.translate(0, -0.255, 0);
  const hoofTipGeo = tracker.geo(new THREE.CylinderGeometry(0.033, 0.042, 0.068, 10));
  hoofTipGeo.translate(0, -0.356, 0);
  const legCoords = [
    [0.25, 0.39, 0.16, 0],
    [0.25, 0.39, -0.16, Math.PI],
    [-0.25, 0.39, 0.16, Math.PI],
    [-0.25, 0.39, -0.16, 0],
  ];
  const legs = legCoords.map(([lx, ly, lz, phase]) => {
    const legGrp = new THREE.Group();
    legGrp.position.set(lx, ly, lz);
    const cuff = new THREE.Mesh(fleecePuffGeo, woolMat);
    cuff.scale.set(0.56, 0.52, 0.54);
    cuff.position.y = -0.02;
    const thigh = new THREE.Mesh(upperLegGeo, legMat);
    const shin = new THREE.Mesh(lowerLegGeo, legMat);
    const hoof = new THREE.Mesh(hoofTipGeo, hoofMat);
    legGrp.add(cuff, thigh, shin, hoof);
    bodyPivot.add(legGrp);
    return { mesh: legGrp, phase };
  });

  // 4. 标志性核心·毛茸茸萤火提灯绒尾（收敛四层叠爆至翡翠青→暖蜜金柔和渐变绒球，彻底告别死白乒乓球！）
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.54, 0.64, 0);
  bodyPivot.add(tailPivot);

  const tailWoolPlume = new THREE.Mesh(fleecePuffGeo, woolMat);
  tailWoolPlume.scale.set(0.58, 0.44, 0.50);
  tailWoolPlume.position.set(-0.07, 0.02, 0);
  tailPivot.add(tailWoolPlume);

  const tailGradCol = new THREE.Color(tailHue).lerp(new THREE.Color(0xfce7a2), 0.42);
  const tailEmitCol = new THREE.Color(tailHue).lerp(new THREE.Color(0xf5c85c), 0.46);
  const tailCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: tailGradCol,
    emissive: tailEmitCol,
    emissiveIntensity: 0.42,
    roughness: 0.72,
    metalness: 0.0,
    ...(woolPbr?.map ? { map: woolPbr.map } : {}),
    ...(woolPbr?.normalMap ? { normalMap: woolPbr.normalMap, normalScale: new THREE.Vector2(0.72, 0.72) } : {}),
  }));
  const tailCore = new THREE.Mesh(fleecePuffGeo, tailCoreMat);
  tailCore.scale.set(0.66, 0.62, 0.66);
  tailCore.position.set(-0.18, 0.055, 0);
  tailPivot.add(tailCore);

  // 柔羽化法线衰减提灯柔膜（温润翡翠→蜜金柔和过渡，绝不过曝死白）
  const tailAuraMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCoreCol: { value: new THREE.Color(coreHue === 0xffffff ? 0xf6d57a : coreHue) },
      uOuterCol: { value: new THREE.Color(tailHue) },
      uIntensity: { value: 0.34 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormV;
      varying vec3 vViewV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormV = normalize(normalMatrix * normal);
        vViewV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCoreCol;
      uniform vec3 uOuterCol;
      uniform float uIntensity;
      varying vec3 vNormV;
      varying vec3 vViewV;
      void main() {
        float ndv = clamp(abs(dot(normalize(vNormV), normalize(vViewV))), 0.0, 1.0);
        float soft = pow(ndv, 2.55);
        vec3 col = mix(uOuterCol, uCoreCol, pow(ndv, 1.9) * 0.58);
        float alpha = soft * clamp(uIntensity * 0.42, 0.0, 0.46);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const tailAura = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 16, 12)), tailAuraMat);
  tailAura.position.copy(tailCore.position);
  tailPivot.add(tailAura);

  // 双层收敛光晕精灵（innerHalo 严格 <= 0.15，呈现毛茸茸萤火提灯而非白乒乓球！）
  const innerHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: tailEmitCol,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const innerHaloSprite = new THREE.Sprite(innerHaloMat);
  innerHaloSprite.position.copy(tailCore.position);
  innerHaloSprite.scale.set(isLeader ? 0.52 : 0.44, isLeader ? 0.52 : 0.44, 1);
  tailPivot.add(innerHaloSprite);

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: tailHue,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.position.copy(tailCore.position);
  haloSprite.scale.set(isLeader ? 1.05 : 0.86, isLeader ? 1.05 : 0.86, 1);
  tailPivot.add(haloSprite);

  let tailLight = null;
  if (isLeader) {
    tailLight = new THREE.PointLight(0xd9f99d, 1.45, 7.2, 1.8);
    tailLight.position.set(-0.22, 0.22, 0);
    tailPivot.add(tailLight);
  }

  root.scale.setScalar(scale);

  return {
    root,
    bodyPivot,
    headPivot,
    earL,
    earR,
    bellPivot,
    ribbonTailL,
    ribbonTailR,
    legs,
    tailPivot,
    tailCore,
    tailCoreMat,
    tailAuraMat,
    innerHaloMat,
    innerHaloSprite,
    haloMat,
    haloSprite,
    tailLight,
    isLeader,
    scale,
    seed,
  };
}

/* ============================================================================
 * 山脊古老木风车构建器（石基座 + 木骨灰泥塔 + 暖光窗 + 四叶星辉风帆）
 * ============================================================================ */
function resolveCarvedStoneSuite(THREE, tracker, worldTex, raw, fallbackKind = 'plaster', rx = 1.5, ry = 1.5) {
  const diffuseRaw = raw?.isTexture ? raw : (raw?.map || null);
  const fbPbr = worldTex?.pbrMaps?.(fallbackKind) || null;
  const normRaw = raw?.userData?.normalMap || raw?.normalMap || diffuseRaw?.userData?.normalMap || fbPbr?.normalMap || worldTex?.normals?.[fallbackKind] || null;
  const roughRaw = raw?.userData?.roughnessMap || raw?.roughnessMap || diffuseRaw?.userData?.roughnessMap || fbPbr?.roughnessMap || worldTex?.roughness?.[fallbackKind] || null;
  return {
    map: diffuseRaw ? cloneTexRepeatSafe(THREE, tracker, diffuseRaw, rx, ry) : null,
    normalMap: normRaw ? cloneTexRepeatSafe(THREE, tracker, normRaw, rx, ry) : null,
    roughnessMap: roughRaw ? cloneTexRepeatSafe(THREE, tracker, roughRaw, rx, ry) : null,
  };
}

function createRidgeWindmill(THREE, tracker, worldTex) {
  const g = new THREE.Group();
  const millStoneSuite = resolveCarvedStoneSuite(THREE, tracker, worldTex, worldTex?.carvedLimestone?.(), 'plaster', 2.5, 1.5);
  const millWalnutN = cloneTexRepeatSafe(THREE, tracker, worldTex?.normals?.walnut, 2, 2);
  const millPlasterN = cloneTexRepeatSafe(THREE, tracker, worldTex?.normals?.plaster, 3, 2);

  // 1. 风化暖灰青石八角基座 + 地下锚固裙脚（rotation.y = Math.PI 将圆柱 UV 接缝转至背面）
  const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(millStoneSuite.map ? { map: millStoneSuite.map } : {}),
    color: 0x8f9aa3,
    roughness: 0.86,
    metalness: 0.04,
    ...(millStoneSuite.normalMap ? { normalMap: millStoneSuite.normalMap, normalScale: new THREE.Vector2(0.72, 0.72) } : {}),
    ...(millStoneSuite.roughnessMap ? { roughnessMap: millStoneSuite.roughnessMap } : {}),
  }));
  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(millStoneSuite.map ? { map: millStoneSuite.map } : {}),
    color: 0xb2bcc4,
    roughness: 0.80,
    metalness: 0.04,
    ...(millStoneSuite.normalMap ? { normalMap: millStoneSuite.normalMap, normalScale: new THREE.Vector2(0.62, 0.62) } : {}),
  }));
  const anchorSkirtMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(millStoneSuite.map ? { map: millStoneSuite.map } : {}),
    color: 0x677078,
    roughness: 0.92,
    metalness: 0.03,
    ...(millStoneSuite.normalMap ? { normalMap: millStoneSuite.normalMap, normalScale: new THREE.Vector2(0.65, 0.65) } : {}),
  }));
  const anchorSkirt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.88, 3.65, 2.8, 10)), anchorSkirtMat);
  anchorSkirt.position.y = -1.32;
  anchorSkirt.rotation.y = Math.PI;
  anchorSkirt.receiveShadow = true;
  g.add(anchorSkirt);

  const basePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.55, 2.92, 2.35, 10)), stoneMat);
  basePlinth.position.y = 1.18;
  basePlinth.rotation.y = Math.PI;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  g.add(basePlinth);

  const timberDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x523625,
    roughness: 0.76,
    ...(millWalnutN ? { normalMap: millWalnutN, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
  }));
  const timberFrameMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x62432f,
    roughness: 0.72,
    ...(millWalnutN ? { normalMap: millWalnutN, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
  }));
  const ironStrapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x222936,
    roughness: 0.42,
    metalness: 0.84,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0ba62,
    roughness: 0.28,
    metalness: 0.84,
  }));

  // 温暖格子窗材质（提前声明供门廊拱顶气窗与塔身侧窗共用）
  const winTex = worldTex?.windowPanes?.(true) || null;
  const winMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: winTex,
    emissiveMap: winTex,
    emissive: new THREE.Color(0xffd27a),
    emissiveIntensity: 1.55,
    roughness: 0.25,
  }));

  // 立体外凸石门廊（doorwayGroup.position.z = 2.82 >= 2.76，配石门廊凸箱，100% 解放深凹橡木门、合页与气窗，彻底消灭穿模猫眼！）
  const doorwayGroup = new THREE.Group();
  doorwayGroup.position.set(0, 0, 2.82);

  // 立体石门廊凸箱（向后锚入石台座，向外承托拱券与橡木门）
  const porchBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 2.18, 0.82)), stoneMat);
  porchBox.position.set(0, 1.09, -0.38);
  porchBox.receiveShadow = true;
  doorwayGroup.add(porchBox);

  const porchRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.82, 0.14, 0.92)), stoneTrimMat);
  porchRoof.position.set(0, 2.22, -0.34);
  doorwayGroup.add(porchRoof);

  const archOuterShape = new THREE.Shape();
  archOuterShape.moveTo(-0.76, 0);
  archOuterShape.lineTo(-0.76, 1.32);
  archOuterShape.absarc(0, 1.32, 0.76, Math.PI, 0, true);
  archOuterShape.lineTo(0.76, 0);
  archOuterShape.lineTo(0.50, 0);
  archOuterShape.lineTo(0.50, 1.30);
  archOuterShape.absarc(0, 1.30, 0.50, 0, Math.PI, false);
  archOuterShape.lineTo(-0.50, 0);
  archOuterShape.closePath();
  const doorArchSurround = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(archOuterShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 2,
    })),
    stoneTrimMat
  );
  doorArchSurround.position.z = -0.02;
  doorwayGroup.add(doorArchSurround);

  // 拱顶楔形拱心石与门前石踏步
  const keystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.34, 0.44)), stoneTrimMat);
  keystone.position.set(0, 2.02, 0.16);
  const doorStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.80, 0.16, 0.66)), stoneTrimMat);
  doorStep.position.set(0, 0.08, 0.34);
  doorwayGroup.add(keystone, doorStep);

  // 深凹拱顶厚橡木板门（完全位于石台座外侧、凹嵌在石拱券内，零穿模！）
  const doorLeafShape = new THREE.Shape();
  doorLeafShape.moveTo(-0.52, 0);
  doorLeafShape.lineTo(-0.52, 1.30);
  doorLeafShape.absarc(0, 1.30, 0.52, Math.PI, 0, true);
  doorLeafShape.lineTo(0.52, 0);
  doorLeafShape.closePath();
  const doorLeaf = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(doorLeafShape, { depth: 0.12, bevelEnabled: false })),
    timberDarkMat
  );
  doorLeaf.position.z = 0.04;
  doorwayGroup.add(doorLeaf);

  // 锻铁长合页条、黄铜门环与清晰外露的门廊拱顶暖光气窗
  [0.52, 1.10].forEach((hy) => {
    const hinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.075, 0.035)), ironStrapMat);
    hinge.position.set(-0.18, hy, 0.175);
    doorwayGroup.add(hinge);
  });
  const doorRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.078, 0.018, 6, 14)), brassMat);
  doorRing.position.set(0.26, 0.84, 0.195);
  const transomGlow = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.36, 14, 0, Math.PI)), winMat);
  transomGlow.position.set(0, 1.34, 0.172);
  doorwayGroup.add(doorRing, transomGlow);
  g.add(doorwayGroup);

  // 2. 向上渐收的木骨灰泥风车塔身（rotation.y = Math.PI 隐藏正面 UV 接缝）
  const plasterTex = worldTex?.halfTimberWall?.('#e2d7c2', '#473124') || null;
  const towerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plasterTex,
    color: 0xe0d8c8,
    roughness: 0.78,
    ...(millPlasterN ? { normalMap: millPlasterN, normalScale: new THREE.Vector2(0.7, 0.7) } : {}),
  }));
  const tower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.58, 2.36, 5.7, 10)), towerMat);
  tower.position.y = 5.10;
  tower.rotation.y = Math.PI;
  tower.castShadow = true;
  g.add(tower);

  // 环绕木挑台走廊、精准角度外露斜撑托木（零穿墙！）与矮木栏
  const deck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.65, 2.5, 0.24, 12)), timberDarkMat);
  deck.position.y = 2.45;
  g.add(deck);
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.65, 0.09));
  const strutGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.62, 0.10));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const radGrp = new THREE.Group();
    radGrp.rotation.y = -a;
    const post = new THREE.Mesh(postGeo, timberDarkMat);
    post.position.set(2.52, 2.86, 0);
    // 挑台斜撑下抵石台壁 (r=2.18, y=1.94)、上撑挑台外底缘 (r=2.52, y=2.34)，精准零穿墙
    const strut = new THREE.Mesh(strutGeo, timberDarkMat);
    strut.position.set(2.35, 2.14, 0);
    strut.rotation.z = -0.68;
    radGrp.add(post, strut);
    g.add(radGrp);
  }
  const railRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.52, 0.055, 6, 20)), timberDarkMat);
  railRing.rotation.x = Math.PI * 0.5;
  railRing.position.y = 3.16;
  g.add(railRing);

  // 3. 温暖微光格子小木窗（侧翼错位布局，避开风帆旋转平面零切窗）
  const winSpecs = [
    [-1.58, 4.35, 1.44, -0.82],
    [1.58, 4.35, 1.44, 0.82],
    [-1.62, 5.75, 0.94, -1.04],
  ];
  winSpecs.forEach(([wx, wy, wz, ry]) => {
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.72, 0.94)), winMat);
    pane.position.set(wx, wy, wz);
    pane.rotation.y = ry;
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.90, 0.12, 0.24)), timberDarkMat);
    sill.position.set(wx, wy - 0.50, wz);
    sill.rotation.y = ry;
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.11, 0.22)), timberDarkMat);
    lintel.position.set(wx, wy + 0.49, wz);
    lintel.rotation.y = ry;
    g.add(pane, sill, lintel);
  });

  const warmLight = new THREE.PointLight(0xffcb74, 2.6, 15, 1.6);
  warmLight.position.set(0, 4.4, 3.2);
  g.add(warmLight);

  // 4. 陡峭蓝灰板岩锥顶 + 精致黄铜尖塔饰（rotation.y = Math.PI 消缝）
  const millSlateTex = worldTex?.slateRoof?.('#22385e') || null;
  const millSlateNorm = cloneTexRepeatSafe(THREE, tracker, millSlateTex?.userData?.normalMap || worldTex?.normals?.plaster, 3, 2);
  const roofMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: millSlateTex,
    color: 0xb9cce8,
    roughness: 0.66,
    ...(millSlateNorm ? { normalMap: millSlateNorm, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
  }));
  const roof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.98, 2.65, 10)), roofMat);
  roof.position.y = 9.18;
  roof.rotation.y = Math.PI;
  roof.castShadow = true;
  g.add(roof);

  const spire = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.085, 0.96, 6)), brassMat);
  spire.position.y = 10.68;
  const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.15, 10, 10)), brassMat);
  orb.position.y = 10.42;
  g.add(spire, orb);

  // 5. 四叶镂空木格栅 + 外侧 68% 柔皱微鼓亚麻帆布风帆（木格前置/双面露出，告别黑框雪糕棒帆！）
  const rotorPivot = new THREE.Group();
  rotorPivot.position.set(0, 7.05, 2.02);
  rotorPivot.rotation.z = 0.22; // 初始微偏转角避开侧窗切线
  g.add(rotorPivot);

  const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.36, 0.72, 10)), timberDarkMat);
  hub.rotation.x = Math.PI * 0.5;
  rotorPivot.add(hub);
  const hubBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.036, 6, 16)), ironStrapMat);
  hubBand.position.z = 0.24;
  rotorPivot.add(hubBand);
  const hubCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 10, 10)), brassMat);
  hubCap.position.z = 0.36;
  rotorPivot.add(hubCap);

  const sailTex = createWindmillSailTexture(THREE, tracker);
  const sailMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(sailTex ? { map: sailTex } : {}),
    color: 0xf4ebd9,
    emissive: new THREE.Color(0x4a4236),
    emissiveIntensity: 0.06,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const tipGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.62,
  }));
  const tipAnchors = [];

  // 亚麻帆布仅覆外侧 68% 宽度（0.59m），内侧 32% 露出镂空透光木格骨架，帆面柔皱微鼓
  const sailClothGeo = tracker.geo((() => {
    const gCloth = new THREE.PlaneGeometry(0.59, 2.64, 6, 12);
    const cp = gCloth.attributes.position;
    for (let v = 0; v < cp.count; v++) {
      const lx = cp.getX(v);
      const ly = cp.getY(v);
      const u = (lx + 0.295) / 0.59;
      const wv = (ly + 1.32) / 2.64;
      const billow = Math.sin(u * Math.PI) * 0.055;
      const ripple = Math.sin(wv * Math.PI * 5.0) * Math.sin(u * Math.PI) * 0.014;
      cp.setZ(v, -(billow + ripple));
    }
    cp.needsUpdate = true;
    gCloth.computeVertexNormals();
    return gCloth;
  })());

  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) * 0.5 + Math.PI * 0.25;

    // 1) 主承重暖栗木臂
    const spar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.115, 3.52, 0.11)), timberFrameMat);
    spar.position.set(0, 1.84, 0.18);
    arm.add(spar);

    // 2) 四边轻巧木框 + 前置双面外露木格栅（z = +0.035 清晰可见于帆布之前！）
    const frameGrp = new THREE.Group();
    frameGrp.position.set(0.06, 2.18, 0.20);
    frameGrp.rotation.y = 0.14;
    arm.add(frameGrp);

    const outerRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 2.74, 0.068)), timberFrameMat);
    outerRim.position.set(0.92, 0, 0.015);
    const innerRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 2.74, 0.068)), timberFrameMat);
    innerRim.position.set(0.04, 0, 0.015);
    const topCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.064, 0.072)), timberFrameMat);
    topCap.position.set(0.48, 1.35, 0.015);
    const botCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.064, 0.072)), timberFrameMat);
    botCap.position.set(0.48, -1.35, 0.015);
    // 2 道纵肋（内侧 32% 镂空格栅界肋 x = 0.31 + 帆布中肋 x = 0.61，均位于 z = +0.035 前置外露）
    const latticeDivRib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.040, 2.68, 0.048)), timberFrameMat);
    latticeDivRib.position.set(0.31, 0, 0.035);
    const midRib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.034, 2.68, 0.042)), timberFrameMat);
    midRib.position.set(0.61, 0, 0.035);
    frameGrp.add(outerRim, innerRim, topCap, botCap, latticeDivRib, midRib);

    // 5 道前置横格栅（z = +0.035 贯穿镂空内区与帆布正面，彻底告别黑框实心雪糕棒！）
    for (let k = 0; k < 5; k++) {
      const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.038, 0.044)), timberFrameMat);
      bar.position.set(0.48, -0.96 + k * 0.48, 0.035);
      frameGrp.add(bar);
    }

    // 外侧 68% 柔皱微鼓亚麻帆布（贴附于格栅后侧 z = 0.008，内侧 32% 完全透光露出木格骨架！）
    const sail = new THREE.Mesh(sailClothGeo, sailMat);
    sail.position.set(0.605, 0, 0.008);
    frameGrp.add(sail);

    // 帆梢精致黄铜收口饰与柔和微光珠
    const tipCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.048, 0.076)), brassMat);
    tipCap.position.set(0.48, 1.39, 0.015);
    const tipGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.056, 0)), tipGlowMat);
    tipGem.position.set(0.92, 1.43, 0.045);
    frameGrp.add(tipCap, tipGem);

    const anchor = new THREE.Object3D();
    anchor.position.set(0.92, 1.43, 0.06);
    frameGrp.add(anchor);
    tipAnchors.push(anchor);

    rotorPivot.add(arm);
  }

  return {
    group: g,
    rotorPivot,
    tipAnchors,
    winMat,
    sailMat,
    tipGlowMat,
    warmLight,
  };
}

/* ============================================================================
 * 主场景构建入口
 * ============================================================================ */
export function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = makeRng(20260301);

  // 安全读取木/石/锻铁 PBR 通道（全链路可选链，零污染共享源贴图）
  const carvedLimestoneSuite = resolveCarvedStoneSuite(THREE, tracker, worldTex, worldTex?.carvedLimestone?.(), 'plaster', 1.5, 1.5);
  const pbrPlaster = worldTex?.pbrMaps?.('plaster') || {
    normalMap: worldTex?.normals?.plaster || null,
    roughnessMap: worldTex?.roughness?.plaster || null,
  };
  const pbrCobble = worldTex?.pbrMaps?.('cobble') || {
    normalMap: worldTex?.normals?.cobble || null,
    roughnessMap: worldTex?.roughness?.cobble || null,
  };
  const pbrWalnut = worldTex?.pbrMaps?.('walnut') || {
    normalMap: worldTex?.normals?.walnut || null,
    roughnessMap: worldTex?.roughness?.walnut || null,
  };
  const pbrIron = worldTex?.pbrMaps?.('iron') || {
    normalMap: worldTex?.normals?.iron || null,
    roughnessMap: worldTex?.roughness?.iron || null,
  };
  const libStone = texLib?.courtyardStone || null;
  const libBark = texLib?.darkBark || null;

  function pbrChannels(pbrSrc, rx, ry, nx = 0.9, ny = 0.9, fallbackN = null, fallbackR = null) {
    const out = {};
    const nMap = cloneTexRepeatSafe(THREE, tracker, pbrSrc?.normalMap || fallbackN, rx, ry);
    const rMap = cloneTexRepeatSafe(THREE, tracker, pbrSrc?.roughnessMap || fallbackR, rx, ry);
    if (nMap) {
      out.normalMap = nMap;
      out.normalScale = new THREE.Vector2(nx, ny);
    }
    if (rMap) out.roughnessMap = rMap;
    return out;
  }

  // 8 只萤尾羊共享的一体雕塑云朵绒毛资产（单次生成，极高细节且极低显存开销）
  const sharedWoolAssets = {
    pbr: createFluffyWoolPBR(THREE, tracker, worldTex),
    bodyGeo: createSculptedFleeceBodyGeo(THREE, tracker),
    puffGeo: createSculptedFleecePuffGeo(THREE, tracker, 0.2, 16),
  };

  // 动态刷新对象集合
  const trees = [];
  const lanterns = [];
  const starFlowers = [];
  const microMarkers = [];
  const windRibbons = [];
  const armillaryRings = [];

  // 预分配复用对象（update 内零 GC 垃圾分配）
  const tmpVecA = new THREE.Vector3();
  const tmpVecB = new THREE.Vector3();
  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpDummy = new THREE.Object3D();

  /* --------------------------------------------------------------------------
   * 阶段 1 · 精制：春夜可行走主舞台、碎石步径、星尘浅溪、木拱小桥与权威出口
   * -------------------------------------------------------------------------- */
  // 1.1 可行走柔和星露草坡主地面（挂草坡微法线，精确止步南溪岸 z = -2.85 无 Z-fighting）
  const grassPbr = createStarDewGrassTexture(THREE, tracker, worldTex);
  const walkGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: grassPbr.map,
    color: 0xd0ece2,
    roughness: 0.88,
    metalness: 0.04,
    ...(grassPbr.normalMap ? { normalMap: grassPbr.normalMap, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
  }));
  const walkGeo = tracker.geo(new THREE.PlaneGeometry(52, 10.6, 28, 12));
  walkGeo.rotateX(-Math.PI * 0.5);
  const wgPos = walkGeo.attributes.position;
  for (let i = 0; i < wgPos.count; i++) {
    const wz = wgPos.getZ(i) + 2.3; // 世界 z: -3.0 .. +7.6
    if (wz < -2.65) {
      // 南岸平滑下斜至溪床下方，保证与溪水彻底分层无穿插
      const t = Math.min(1, (-2.65 - wz) / 0.35);
      wgPos.setY(i, -0.58 * t);
    }
  }
  walkGeo.computeVertexNormals();
  const walkGround = new THREE.Mesh(walkGeo, walkGroundMat);
  walkGround.position.set(0, 0, 2.3);
  walkGround.receiveShadow = true;
  group.add(walkGround);

  // 深蓝静谧星尘浅溪河床（承托溪水不露底空）
  const streamBed = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(52, 6.2)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x07142b, roughness: 0.95 }))
  );
  streamBed.rotation.x = -Math.PI * 0.5;
  streamBed.position.set(0, -0.54, -5.1);
  group.add(streamBed);

  // 1.2 蜿蜒青白石板碎步径（挂鹅卵石 PBR 法线，连通四大出口、木桥头、牧笛桩、观星石台）
  const cobbleStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.wetCobble?.()?.map || null,
    color: 0xc2d3e6,
    roughness: 0.7,
    metalness: 0.08,
    ...pbrChannels(pbrCobble, 1, 1, 0.85, 0.85, libStone?.normalMap, libStone?.roughnessMap),
  }));
  const stepStoneGeo = tracker.geo(new THREE.CylinderGeometry(0.48, 0.54, 0.06, 9));
  const pathPoints = [];
  for (let i = 0; i <= 34; i++) {
    const t = i / 34;
    const px = -17.6 + t * 35.2;
    const pz = Math.sin(t * Math.PI * 2.25 + 0.5) * 0.95 + (t < 0.25 ? 0.55 : 0);
    pathPoints.push([px, pz]);
  }
  // 支线路径：指向霁馆竹径、北林豁口、木桥头与风车绞盘
  const branchPoints = [
    [-15.2, -1.6], [-14.4, -0.7], [-13.6, 0.1],
    [-11.8, -2.2], [-11.4, -1.3], [-10.8, -0.4],
    [-6.2, -2.3], [-6.2, -1.5], [-6.2, -0.7],
    [11.2, -1.4], [10.6, -0.6],
  ];
  const allSteps = pathPoints.concat(branchPoints);
  allSteps.forEach(([sx, sz], idx) => {
    const st = new THREE.Mesh(stepStoneGeo, cobbleStoneMat);
    const scX = 0.78 + ((idx * 17) % 7) * 0.08;
    const scZ = 0.62 + ((idx * 13) % 5) * 0.08;
    st.position.set(sx, 0.02, sz);
    st.scale.set(scX, 1, scZ);
    st.rotation.y = (idx * 1.17) % (Math.PI * 2);
    st.receiveShadow = true;
    group.add(st);
  });

  // 1.3 深邃静谧星尘浅溪（中后坡横向穿行 z ≈ -5.1，关闭刺眼水银月光竖带，彻底去水银斑马纹！）
  const starStream = H.createWaterPlane(tracker, {
    width: 48,
    depth: 4.5,
    deepColor: 0x071530,
    shallowColor: 0x153a6c,
    moonPath: false,
  });
  starStream.mesh.position.set(0, -0.22, -5.1);
  group.add(starStream.mesh);

  // 溪岸自然花岗岩丛（世界法线 Y 向原生青苔混合 + 高细分柔面 + 压低半埋入岸草芦苇中，彻底删除光滑绿半球“瓜皮帽”！）
  const graniteTex = createGraniteRockTexture(THREE, tracker);
  const bankRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(graniteTex ? { map: graniteTex } : {}),
    color: 0x82888e,
    roughness: 0.90,
    metalness: 0.03,
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
  }));
  applyWorldNormalMoss(THREE, bankRockMat, 'bank_rock', 0.56);

  // 高细分柔和折面天然花岗岩几何
  const sculptedBankRockGeo = tracker.geo((() => {
    const gRock = new THREE.IcosahedronGeometry(0.32, 3);
    const rp = gRock.attributes.position;
    for (let v = 0; v < rp.count; v++) {
      const vx = rp.getX(v);
      const vy = rp.getY(v);
      const vz = rp.getZ(v);
      const n = 1.0
        + Math.sin(vx * 8.2 + vz * 6.8) * 0.11
        + Math.cos(vy * 7.6 - vx * 5.8) * 0.08
        + Math.sin(vz * 12.0 + vy * 9.0) * 0.035;
      rp.setXYZ(v, vx * n, vy * (vy < 0 ? 0.56 : 0.78) * n, vz * n);
    }
    rp.needsUpdate = true;
    gRock.computeVertexNormals();
    return gRock;
  })());

  // 18 组低矮半埋岸岩丛（北岸压低融入岸草芦苇，告别孤立黑陨石）
  const bankClusterSpecs = [
    // 北岸坚实草坡脚（压低半埋于芦苇草丛中）
    { x: -18.2, z: -7.95, north: true }, { x: -14.1, z: -7.98, north: true },
    { x: -10.5, z: -7.88, north: true }, { x: -3.1, z: -7.92, north: true },
    { x: 0.8, z: -7.96, north: true },   { x: 4.9, z: -7.92, north: true },
    { x: 8.6, z: -8.02, north: true },   { x: 12.2, z: -7.95, north: true },
    { x: 16.4, z: -8.00, north: true },
    // 南岸扎实草缘
    { x: -17.4, z: -2.56, north: false }, { x: -13.2, z: -2.58, north: false },
    { x: -8.7, z: -2.54, north: false },  { x: -3.5, z: -2.56, north: false },
    { x: -0.4, z: -2.58, north: false },  { x: 5.2, z: -2.56, north: false },
    { x: 9.8, z: -2.58, north: false },   { x: 14.5, z: -2.56, north: false },
    { x: 18.0, z: -2.54, north: false },
  ];
  const bankRockInstances = [];
  const bankRockPalette = [0x82888c, 0x767d82, 0x8e8d87, 0x7c8284, 0x868a8c];
  bankClusterSpecs.forEach((cl, cIdx) => {
    const subCount = 2 + (cIdx % 3);
    const gyCenter = cl.north ? getHillHeight(cl.x, cl.z) : 0;
    const sh = H.createContactShadowDecal(tracker, {
      width: 1.32 + (cIdx % 2) * 0.30,
      depth: 0.96,
      opacity: 0.34,
      y: gyCenter + 0.015,
      color: 0x091322,
    });
    sh.position.set(cl.x, gyCenter + 0.015, cl.z);
    group.add(sh);

    for (let s = 0; s < subCount; s++) {
      const ang = (s / subCount) * Math.PI * 2 + cIdx * 0.9;
      const dist = s === 0 ? 0 : (0.28 + rng() * 0.34);
      const px = cl.x + Math.cos(ang) * dist * 1.25;
      const pz = cl.north
        ? Math.min(-7.68, cl.z + Math.sin(ang) * dist * 0.50)
        : Math.max(-2.64, Math.min(-2.46, cl.z + Math.sin(ang) * dist * 0.22));
      const gy = cl.north ? getHillHeight(px, pz) : 0;
      const mainMul = s === 0 ? 1.05 : (0.58 + rng() * 0.36);
      const sx = mainMul * (0.95 + rng() * 0.52);
      // 北岸岩块显著压低深嵌入草土与芦苇中，零突兀黑陨石
      const sy = mainMul * (cl.north ? (0.34 + rng() * 0.18) : (0.42 + rng() * 0.22));
      const sz = mainMul * (0.82 + rng() * 0.45);
      const py = gy - 0.14 - rng() * 0.05 + sy * 0.10;
      bankRockInstances.push({
        x: px, y: py, z: pz,
        rx: (rng() - 0.5) * 0.22,
        ry: rng() * Math.PI * 2,
        rz: (rng() - 0.5) * 0.18,
        sx, sy, sz,
        hex: bankRockPalette[(cIdx + s) % bankRockPalette.length],
      });
    }
  });
  if (bankRockInstances.length > 0) {
    const bankRockInst = new THREE.InstancedMesh(sculptedBankRockGeo, bankRockMat, bankRockInstances.length);
    for (let i = 0; i < bankRockInstances.length; i++) {
      const b = bankRockInstances[i];
      tmpDummy.position.set(b.x, b.y, b.z);
      tmpDummy.rotation.set(b.rx, b.ry, b.rz);
      tmpDummy.scale.set(b.sx, b.sy, b.sz);
      tmpDummy.updateMatrix();
      bankRockInst.setMatrixAt(i, tmpDummy.matrix);
      tmpColA.setHex(b.hex);
      bankRockInst.setColorAt(i, tmpColA);
    }
    bankRockInst.instanceMatrix.needsUpdate = true;
    if (bankRockInst.instanceColor) bankRockInst.instanceColor.needsUpdate = true;
    bankRockInst.receiveShadow = true;
    group.add(bankRockInst);
  }

  // 1.3b 星溪南北两岸蜿蜒岸草芦苇丛（密植半掩岸岩，彻底打破僵硬直线岸缘！）
  const reedClumpGeo = tracker.geo((() => {
    const pos = [];
    const idx = [];
    const blades = 7;
    for (let b = 0; b < blades; b++) {
      const a = (b / blades) * Math.PI * 2 + 0.31;
      const ca = Math.cos(a), sa = Math.sin(a);
      const px = -sa * 0.024, pz = ca * 0.024;
      const ox = ca * 0.055, oz = sa * 0.055;
      const h = 0.34 + (b % 3) * 0.15 + (b === 0 ? 0.14 : 0);
      const midLean = 0.045 + (b % 2) * 0.03;
      const tipLean = 0.14 + (b % 3) * 0.055;
      const base = b * 5;
      pos.push(ox - px, 0, oz - pz);
      pos.push(ox + px, 0, oz + pz);
      pos.push(ox + ca * midLean - px * 0.55, h * 0.54, oz + sa * midLean - pz * 0.55);
      pos.push(ox + ca * midLean + px * 0.55, h * 0.54, oz + sa * midLean + pz * 0.55);
      pos.push(ox + ca * tipLean, h, oz + sa * tipLean);
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  })());
  const reedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b846d,
    emissive: new THREE.Color(0x0d2b24),
    emissiveIntensity: 0.18,
    roughness: 0.80,
    side: THREE.DoubleSide,
  }));
  const reedInstances = [];
  const reedPalette = [0x2f7662, 0x3f8c74, 0x4b967c, 0x2a695c, 0x579e82];
  for (let side = 0; side < 2; side++) {
    const isNorth = side === 1;
    const count = 88;
    for (let i = 0; i < count; i++) {
      const u = (i + rng() * 0.7) / count;
      const rx = -19.2 + u * 38.4;
      // 严避跨溪木桥桥台与踏步通道
      if (Math.abs(rx + 6.2) < 2.25) continue;
      // 蜿蜒曲线打破笔直岸线
      const meander = Math.sin(rx * 0.48 + side * 1.9) * 0.22 + Math.cos(rx * 1.12 - side) * 0.10;
      const rz = isNorth
        ? (-7.46 + meander - rng() * 0.55)
        : (-2.56 + meander * 0.55 - rng() * 0.16);
      const ry = isNorth ? (getHillHeight(rx, rz) - 0.06) : -0.04;
      const scXZ = 0.82 + rng() * 0.68;
      const scY = (isNorth ? 0.92 : 0.72) + rng() * 0.56;
      reedInstances.push({
        x: rx, y: ry, z: rz,
        sx: scXZ, sy: scY, sz: scXZ,
        rotY: rng() * Math.PI * 2,
        hex: reedPalette[(i + side * 2) % reedPalette.length],
      });
    }
  }
  if (reedInstances.length > 0) {
    const bankReedInst = new THREE.InstancedMesh(reedClumpGeo, reedMat, reedInstances.length);
    for (let i = 0; i < reedInstances.length; i++) {
      const rd = reedInstances[i];
      tmpDummy.position.set(rd.x, rd.y, rd.z);
      tmpDummy.rotation.set(0, rd.rotY, 0);
      tmpDummy.scale.set(rd.sx, rd.sy, rd.sz);
      tmpDummy.updateMatrix();
      bankReedInst.setMatrixAt(i, tmpDummy.matrix);
      tmpColA.setHex(rd.hex);
      bankReedInst.setColorAt(i, tmpColA);
    }
    bankReedInst.instanceMatrix.needsUpdate = true;
    if (bankReedInst.instanceColor) bankReedInst.instanceColor.needsUpdate = true;
    group.add(bankReedInst);
  }

  // 1.4 跨溪温暖原木拱桥（位于 x = -6.2，南北横跨星尘浅溪）
  const timberBridge = H.createArchedBridge(tracker, {
    length: 5.8,
    width: 2.35,
    archHeight: 0.88,
    style: 'timber',
  });
  timberBridge.rotation.y = Math.PI * 0.5;
  timberBridge.position.set(-6.2, -0.05, -5.1);
  group.add(timberBridge);

  // 1.4b 欧式田园雕刻石灰岩基座 + 锻铁卷草提灯柱（彻底替换日式石灯笼 tōrō，并错开桥头防穿插！）
  const pastoralStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    color: 0xc2d0e0,
    roughness: 0.78,
    metalness: 0.04,
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
  }));
  const pastoralIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x202836,
    roughness: 0.42,
    metalness: 0.84,
    ...pbrChannels(pbrIron, 1, 1, 0.55, 0.55),
  }));
  const pastoralBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2be68,
    roughness: 0.28,
    metalness: 0.86,
  }));
  const pastoralPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.22, 0.48, 8));
  const pastoralCapGeo = tracker.geo(new THREE.CylinderGeometry(0.19, 0.16, 0.08, 8));
  const pastoralHoodGeo = tracker.geo(new THREE.ConeGeometry(0.20, 0.22, 6));
  const pastoralFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));
  const pastoralGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.135, 0.095, 0.30, 6));
  const pastoralWickGeo = tracker.geo(new THREE.SphereGeometry(0.036, 8, 8));

  function createPastoralLanternPost({ height = 1.75, color = 0xffd27d, withLight = false, facing = 0 } = {}) {
    const lg = new THREE.Group();
    const h = Math.max(1.5, height);
    const glowCol = new THREE.Color(color);

    // 雕刻石灰岩八角基墩 + 压顶线脚
    const plinth = new THREE.Mesh(pastoralPlinthGeo, pastoralStoneMat);
    plinth.position.y = 0.24;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const cap = new THREE.Mesh(pastoralCapGeo, pastoralStoneMat);
    cap.position.y = 0.50;
    lg.add(plinth, cap);

    // 锻铁细长灯柱与黄铜装饰环
    const shaftH = h - 0.54;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.052, shaftH, 8)), pastoralIronMat);
    shaft.position.y = 0.52 + shaftH * 0.5;
    shaft.castShadow = true;
    const collarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.012, 6, 14)), pastoralBrassMat);
    collarRing.rotation.x = Math.PI * 0.5;
    collarRing.position.y = 0.58;
    const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.048, 0.011, 6, 14)), pastoralBrassMat);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.y = h - 0.14;
    lg.add(shaft, collarRing, neckRing);

    // 优雅锻铁 S 形弯臂（挂挑六角玻璃风灯）
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, h - 0.20, 0),
      new THREE.Vector3(0.08, h + 0.06, 0),
      new THREE.Vector3(0.24, h + 0.12, 0),
      new THREE.Vector3(0.32, h + 0.02, 0),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.018, 6, false)), pastoralIronMat);
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, h - 0.44, 0),
      new THREE.Vector3(0.14, h - 0.30, 0),
      new THREE.Vector3(0.18, h - 0.10, 0),
      new THREE.Vector3(0.10, h - 0.04, 0),
    ]);
    const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 10, 0.011, 5, false)), pastoralIronMat);
    lg.add(armMesh, scrollMesh);

    // 悬吊六角欧式田园风灯笼
    const head = new THREE.Group();
    head.position.set(0.32, h - 0.14, 0);
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff6dc,
      emissive: glowCol.clone(),
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.84,
      roughness: 0.18,
    }));
    const glass = new THREE.Mesh(pastoralGlassGeo, glassMat);
    const hood = new THREE.Mesh(pastoralHoodGeo, pastoralIronMat);
    hood.position.y = 0.22;
    const finial = new THREE.Mesh(pastoralFinialGeo, pastoralBrassMat);
    finial.position.y = 0.35;
    const bottomRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.04, 0.07, 6)), pastoralIronMat);
    bottomRim.position.y = -0.18;
    const wick = new THREE.Mesh(pastoralWickGeo, tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8d6 })));
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || null,
      color: glowCol,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.35, 1.35, 1);
    head.add(glass, hood, finial, bottomRim, wick, halo);
    lg.add(head);

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(color, 2.2, 13, 1.7);
      light.position.set(0.32, h - 0.10, 0.18);
      lg.add(light);
    }

    lg.rotation.y = facing;

    return {
      group: lg,
      update(elapsed, env) {
        const e = env || {};
        const flicker = 0.94 + 0.06 * Math.sin(elapsed * 6.4 + lg.position.x * 1.3);
        const level = 0.34 + (e.duskFactor || 0) * 0.65 + (e.nightFactor ?? 1.0) * 0.95;
        glassMat.emissiveIntensity = level * 1.55 * flicker;
        haloMat.opacity = Math.min(0.68, level * 0.38 * flicker);
        if (light) light.intensity = level * 2.15 * flicker;
      },
    };
  }

  const lanternCoords = [
    [-18.4, 0.85, 1.85, 0xffd27d, true, 0.15],
    [-8.05, -2.28, 1.75, 0xffd27d, true, 0.25],
    [-4.35, -2.28, 1.75, 0xffd27d, false, Math.PI - 0.25],
    [-8.05, -7.88, 1.70, 0xffd27d, false, 0.35],
    [15.75, -2.25, 1.80, 0xffd27d, false, Math.PI - 0.30],
  ];
  lanternCoords.forEach(([lx, lz, lh, col, withL, facing]) => {
    const sl = createPastoralLanternPost({ height: lh, color: col, withLight: withL, facing });
    const ly = lz < -7.2 ? (getHillHeight(lx, lz) - 0.08) : 0;
    sl.group.position.set(lx, ly, lz);
    group.add(sl.group);
    lanterns.push(sl);
  });

  // 1.5 阶段3提前搭建·共享山坡高度函数 & 自定义 GLSL 起伏丘陵中景坡面（确保风车与中远景树木100%稳固入坡绝不浮空！）
  function getHillHeight(hx, wz) {
    if (wz > -7.2) {
      // 北溪岸平滑沉入溪床，与星尘浅溪零穿插零 Z-fighting
      const bankT = Math.min(1, (wz - (-7.2)) / 0.7);
      return -0.02 - bankT * 0.56;
    }
    const distBack = Math.max(0, -7.2 - wz);
    const baseSlope = Math.pow(distBack / 21.0, 1.12) * 4.4;
    const undulate =
      Math.sin(hx * 0.14 + 0.6) * 0.85 * Math.min(1, distBack / 6.5) +
      Math.cos(hx * 0.08 - wz * 0.12) * 0.62 * Math.min(1, distBack / 9.5);
    // 右后方风车山脊柔缓星光草丘（中心 x = 10.0, wz = -13.6，圆润平缓自然承托风车石台）
    const dWind = Math.hypot((hx - 10.0) * 0.16, (wz + 13.6) * 0.21);
    const windmillMound = Math.exp(-dWind * dWind * 0.48) * 0.96;
    return Math.max(0.02, baseSlope + undulate + windmillMound);
  }

  const hillGeo = tracker.geo(new THREE.PlaneGeometry(82, 26.5, 96, 36));
  hillGeo.rotateX(-Math.PI * 0.5);
  const hillPos = hillGeo.attributes.position;
  for (let i = 0; i < hillPos.count; i++) {
    const hx = hillPos.getX(i);
    const hz = hillPos.getZ(i); // 本地范围 [-13.25, 13.25]，世界 z = hz - 19.75 -> [-33.0, -6.5]
    const wz = hz - 19.75;
    hillPos.setY(i, getHillHeight(hx, wz));
  }
  hillGeo.computeVertexNormals();

  const hillMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.3 },
      uNight: { value: 1.0 },
      uDusk: { value: 0.0 },
      uFlash: { value: 0.0 },
      uStarBoost: { value: 0.0 },
      uGrassTex: { value: grassPbr.map },
      uHasGrassTex: { value: grassPbr.map ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uWind;
      uniform float uNight;
      uniform float uDusk;
      uniform float uFlash;
      uniform float uStarBoost;
      uniform sampler2D uGrassTex;
      uniform float uHasGrassTex;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2d(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        float h = clamp(vWorldPos.y / 5.8, 0.0, 1.0);
        float zFade = clamp((-vWorldPos.z - 7.0) / 24.0, 0.0, 1.0);

        // 吉卜力星夜草坡三段层次色带（溪畔深苔 -> 中坡星翠牧草 -> 坡脊银青绒草）
        vec3 dayLow = vec3(0.20, 0.45, 0.32);
        vec3 dayMid = vec3(0.28, 0.56, 0.40);
        vec3 dayHigh = vec3(0.38, 0.64, 0.46);
        vec3 duskLow = vec3(0.18, 0.22, 0.31);
        vec3 duskMid = vec3(0.34, 0.30, 0.38);
        vec3 duskHigh = vec3(0.52, 0.38, 0.42);
        vec3 nightLow = vec3(0.065, 0.165, 0.225);
        vec3 nightMid = vec3(0.095, 0.235, 0.305);
        vec3 nightHigh = vec3(0.145, 0.295, 0.405);

        vec3 cLow = mix(mix(dayLow, nightLow, uNight), duskLow, uDusk * 0.7);
        vec3 cMid = mix(mix(dayMid, nightMid, uNight), duskMid, uDusk * 0.7);
        vec3 cHigh = mix(mix(dayHigh, nightHigh, uNight), duskHigh, uDusk * 0.7);

        vec3 col = mix(cLow, cMid, smoothstep(0.0, 0.48, h));
        col = mix(col, cHigh, smoothstep(0.42, 0.96, h));

        // 高频手绘星露草纹细节与多尺度笔触层次（彻底告别塑料光滑斜坡！）
        if (uHasGrassTex > 0.5) {
          vec3 texA = texture2D(uGrassTex, vWorldPos.xz * 0.23).rgb;
          vec3 texB = texture2D(uGrassTex, vWorldPos.xz * 0.54 + vec2(0.37, 0.61)).rgb;
          float lumDetail = dot(texA * 0.62 + texB * 0.38, vec3(0.299, 0.587, 0.114));
          float strokeFactor = mix(0.66, 1.44, clamp(lumDetail * 1.65, 0.0, 1.0));
          col *= mix(1.0, strokeFactor, 1.0 - zFade * 0.48);
          col = mix(col, col * (0.72 + texA * 1.15), 0.36 * (1.0 - zFade * 0.45));
        }

        // 手绘风向草丝微笔触 + 多尺度有机植被色斑
        float fbmA = noise2d(vWorldPos.xz * 0.32);
        float fbmB = noise2d(vWorldPos.xz * 0.95 + vec2(4.2, -2.7));
        float bladeStroke = noise2d(vec2(vWorldPos.x * 3.8 + vWorldPos.z * 0.9, vWorldPos.z * 7.2));
        float meadowPatch = smoothstep(0.24, 0.78, fbmA * 0.65 + fbmB * 0.35);
        col = mix(col * vec3(0.80, 0.94, 0.92), col * vec3(1.08, 1.24, 1.04), meadowPatch);
        col *= mix(0.84, 1.18, bladeStroke) * (1.0 - zFade * 0.25) + zFade * 0.25;

        // 双尺度吉卜力随风游走银翠草浪（宏大风浪 + 细密草茎涟漪）
        float waveMacro = sin(vWorldPos.x * 0.44 - uTime * (1.1 + uWind * 2.1) + vWorldPos.z * 0.32)
                        * cos(vWorldPos.z * 0.58 + uTime * 0.68);
        float waveMicro = sin(vWorldPos.x * 2.4 - uTime * (2.2 + uWind * 3.2) + vWorldPos.z * 1.65) * 0.5 + 0.5;
        float grassRipple = max(0.0, waveMacro) * (0.62 + 0.38 * waveMicro);
        col += vec3(0.13, 0.36, 0.31) * grassRipple * (0.24 + uWind * 0.30 + uStarBoost * 0.32) * (1.0 - zFade * 0.45);

        // 坡面细腻星露微光点（克制微粒，绝无大马赛克块）
        vec2 dewGrid = vWorldPos.xz * 7.5;
        vec2 cell = floor(dewGrid);
        vec2 f = fract(dewGrid) - 0.5;
        float starSeed = hash21(cell);
        if (starSeed > 0.905 && zFade < 0.70) {
          vec2 jit = (vec2(hash21(cell + 1.3), hash21(cell + 7.9)) - 0.5) * 0.55;
          float dotGlow = smoothstep(0.12, 0.015, length(f - jit));
          float tw = 0.5 + 0.5 * sin(uTime * 2.6 + starSeed * 64.0);
          vec3 dewCol = starSeed > 0.96 ? vec3(0.96, 0.90, 0.60) : vec3(0.64, 0.88, 0.98);
          col += dewCol * dotGlow * tw * (0.20 + uNight * 0.28 + uStarBoost * 0.30) * (1.0 - zFade);
        }

        // 坡脊月光轮廓微光
        float rim = pow(1.0 - max(0.0, vNormalW.y), 1.9) * smoothstep(0.10, 0.86, h);
        vec3 rimCol = mix(vec3(0.82, 0.90, 0.98), vec3(0.46, 0.74, 0.96), uNight);
        col += rimCol * rim * (0.24 + uNight * 0.22 + uStarBoost * 0.30);

        // 降低远坡泛灰比例至 0.42，避免北坡大面积发白泛灰！
        vec3 valleyMistNight = vec3(0.16, 0.29, 0.50);
        vec3 valleyMistDusk = vec3(0.42, 0.38, 0.54);
        vec3 valleyMistDay = vec3(0.70, 0.82, 0.94);
        vec3 mistCol = mix(mix(valleyMistDay, valleyMistNight, uNight), valleyMistDusk, uDusk * 0.72);
        col = mix(col, mistCol, smoothstep(0.38, 0.98, zFade) * 0.42);
        col += vec3(0.55, 0.72, 1.0) * uFlash * 0.40;

        float backEdgeAlpha = smoothstep(-33.0, -27.2, vWorldPos.z);
        if (backEdgeAlpha < 0.01) discard;
        gl_FragColor = vec4(col, backEdgeAlpha);
      }
    `,
  }));
  const rollingHills = new THREE.Mesh(hillGeo, hillMat);
  rollingHills.position.set(0, 0, -19.75);
  rollingHills.renderOrder = 0;
  group.add(rollingHills);

  // 1.5b 彻底删除 50+ 坨扁半球黑绿“牛粪饼”（hillsideMoundInst），改用真正带叶片层次的 H.createLayeredFoliageCluster 低矮星夜灌木与立体草簇！
  const hillsideFoliage = [];
  const hillShrubSpecs = [
    { x: -16.2, z: -9.8, variant: 'bush', style: 'oak', w: 1.55, h: 0.64, d: 1.15, color: 0x3f7b6b, seed: 501 },
    { x: -12.4, z: -11.2, variant: 'flowerbed', style: 'birch', w: 1.45, h: 0.52, d: 1.05, color: 0x4b8775, seed: 502 },
    { x: -8.6, z: -9.4, variant: 'bush', style: 'oak', w: 1.38, h: 0.58, d: 0.98, color: 0x3b7668, seed: 503 },
    { x: -5.2, z: -12.8, variant: 'bush', style: 'birch', w: 1.52, h: 0.62, d: 1.10, color: 0x458070, seed: 504 },
    { x: -2.2, z: -10.2, variant: 'flowerbed', style: 'oak', w: 1.32, h: 0.46, d: 0.92, color: 0x4b8977, seed: 505 },
    { x: 1.4, z: -9.8, variant: 'bush', style: 'oak', w: 1.44, h: 0.56, d: 1.02, color: 0x3e786a, seed: 506 },
    { x: 3.4, z: -13.6, variant: 'bush', style: 'birch', w: 1.56, h: 0.66, d: 1.12, color: 0x468272, seed: 507 },
    { x: 6.2, z: -9.8, variant: 'flowerbed', style: 'oak', w: 1.36, h: 0.48, d: 0.96, color: 0x4d8a78, seed: 508 },
    { x: 13.6, z: -10.2, variant: 'bush', style: 'oak', w: 1.48, h: 0.58, d: 1.06, color: 0x3f7a6c, seed: 509 },
    { x: 16.4, z: -11.4, variant: 'bush', style: 'birch', w: 1.58, h: 0.64, d: 1.14, color: 0x478473, seed: 510 },
    { x: -0.6, z: -15.4, variant: 'bush', style: 'oak', w: 1.72, h: 0.68, d: 1.24, color: 0x3a7266, seed: 511 },
    { x: 5.6, z: -16.8, variant: 'bush', style: 'birch', w: 1.65, h: 0.64, d: 1.18, color: 0x427b6d, seed: 512 },
  ];
  hillShrubSpecs.forEach((hs) => {
    const gy = getHillHeight(hs.x, hs.z) - 0.08;
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: hs.variant,
      style: hs.style,
      width: hs.w,
      height: hs.h,
      depth: hs.d,
      layers: 5,
      color: hs.color,
      swayAmp: 0.04,
      seed: hs.seed,
      withShadow: true,
    });
    cl.position.set(hs.x, gy, hs.z);
    group.add(cl);
    hillsideFoliage.push(cl);
  });

  // 北坡前中段立体草簇点缀（复用微弯草叶几何，打破纯平面坡面感）
  const hillTuftList = [];
  for (let i = 0; i < 136; i++) {
    const tx = (rng() - 0.5) * 36.0;
    const tz = -8.2 - Math.pow(rng(), 0.85) * 11.2;
    if (Math.hypot(tx - 10.0, tz + 13.6) < 3.4) continue;
    const ty = getHillHeight(tx, tz) - 0.04;
    hillTuftList.push({
      x: tx, y: ty, z: tz,
      sx: 0.95 + rng() * 0.85,
      sy: 0.62 + rng() * 0.52,
      sz: 0.95 + rng() * 0.85,
      rotY: rng() * Math.PI * 2,
      hex: reedPalette[i % reedPalette.length],
    });
  }
  if (hillTuftList.length > 0) {
    const hillTuftInst = new THREE.InstancedMesh(reedClumpGeo, reedMat, hillTuftList.length);
    for (let i = 0; i < hillTuftList.length; i++) {
      const ht = hillTuftList[i];
      tmpDummy.position.set(ht.x, ht.y, ht.z);
      tmpDummy.rotation.set(0, ht.rotY, 0);
      tmpDummy.scale.set(ht.sx, ht.sy, ht.sz);
      tmpDummy.updateMatrix();
      hillTuftInst.setMatrixAt(i, tmpDummy.matrix);
      tmpColA.setHex(ht.hex);
      hillTuftInst.setColorAt(i, tmpColA);
    }
    hillTuftInst.instanceMatrix.needsUpdate = true;
    if (hillTuftInst.instanceColor) hillTuftInst.instanceColor.needsUpdate = true;
    group.add(hillTuftInst);
  }

  // 1.6 彻底替换棱角尖锥远山：三重连绵起伏、柔和大气透视阿尔卑斯星夜山脉剪影（GLSL 冰月雪脊 + 谷雾渐隐）
  const alpineMountainLayers = [];
  const alpineTierSpecs = [
    // 第 3 层（最远高海拔冰川雪山：淡靛星雾大气透视，柔美宽缓鞍部）
    {
      z: -40.2,
      yBase: 2.2,
      width: 112,
      height: 12.6,
      curveR: 88,
      baseAlpha: 0.58,
      seed: 1.7,
      freqA: 1.65,
      freqB: 3.4,
      amp: 0.52,
      nightLow: 0x162952,
      nightHigh: 0x2c4a82,
      rimHex: 0xcbe8ff,
      duskLow: 0x392b52,
      duskHigh: 0x6f5580,
      dayLow: 0x6b8ec2,
      dayHigh: 0xa4c6eb,
    },
    // 第 2 层（中远景连绵阿尔卑斯群峰：柔光银蓝山脊线 + 谷底星雾）
    {
      z: -36.8,
      yBase: 1.4,
      width: 102,
      height: 10.2,
      curveR: 84,
      baseAlpha: 0.72,
      seed: 4.3,
      freqA: 2.05,
      freqB: 4.3,
      amp: 0.46,
      nightLow: 0x102144,
      nightHigh: 0x223c6e,
      rimHex: 0x9fd0ff,
      duskLow: 0x2c2242,
      duskHigh: 0x55406b,
      dayLow: 0x4f74a8,
      dayHigh: 0x7fa4d4,
    },
    // 第 1 层（近远景暗松林麓绵延山肩：深邃冷蓝过渡至星夜草坡）
    {
      z: -33.6,
      yBase: 0.6,
      width: 94,
      height: 7.8,
      curveR: 80,
      baseAlpha: 0.84,
      seed: 7.9,
      freqA: 2.55,
      freqB: 5.6,
      amp: 0.40,
      nightLow: 0x0b1834,
      nightHigh: 0x182f58,
      rimHex: 0x7ab4f0,
      duskLow: 0x201a34,
      duskHigh: 0x3d3054,
      dayLow: 0x385c84,
      dayHigh: 0x5a80a8,
    },
  ];

  alpineTierSpecs.forEach((tier, tIdx) => {
    const geo = tracker.geo(new THREE.PlaneGeometry(tier.width, tier.height, 96, 8));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const theta = Math.max(-1.05, Math.min(1.05, vx / tier.curveR));
      pos.setX(i, Math.sin(theta) * tier.curveR);
      pos.setZ(i, (1 - Math.cos(theta)) * tier.curveR);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uNight: { value: 1.0 },
        uDusk: { value: 0.0 },
        uFlash: { value: 0.0 },
        uStarBoost: { value: 0.0 },
        uBaseAlpha: { value: tier.baseAlpha },
        uSeed: { value: tier.seed },
        uFreqA: { value: tier.freqA },
        uFreqB: { value: tier.freqB },
        uAmp: { value: tier.amp },
        uNightLow: { value: new THREE.Color(tier.nightLow) },
        uNightHigh: { value: new THREE.Color(tier.nightHigh) },
        uDuskLow: { value: new THREE.Color(tier.duskLow) },
        uDuskHigh: { value: new THREE.Color(tier.duskHigh) },
        uDayLow: { value: new THREE.Color(tier.dayLow) },
        uDayHigh: { value: new THREE.Color(tier.dayHigh) },
        uRimCol: { value: new THREE.Color(tier.rimHex) },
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
        uniform float uNight;
        uniform float uDusk;
        uniform float uFlash;
        uniform float uStarBoost;
        uniform float uBaseAlpha;
        uniform float uSeed;
        uniform float uFreqA;
        uniform float uFreqB;
        uniform float uAmp;
        uniform vec3 uNightLow;
        uniform vec3 uNightHigh;
        uniform vec3 uDuskLow;
        uniform vec3 uDuskHigh;
        uniform vec3 uDayLow;
        uniform vec3 uDayHigh;
        uniform vec3 uRimCol;
        varying vec2 vUv;

        // 柔和连绵阿尔卑斯山脊曲线（多层高斯宽峰 + 舒缓余弦鞍部，零棱角尖锥！）
        float ridgeProfile(float u) {
          float s = uSeed;
          float base = 0.28 + 0.14 * sin(u * 6.28318 * uFreqA + s)
                     + 0.08 * cos(u * 6.28318 * uFreqB + s * 1.7)
                     + 0.035 * sin(u * 6.28318 * (uFreqB * 1.9) + s * 2.3);
          // 两侧优雅升起、中央略舒展让出漫天星河的阿尔卑斯山谷轮廓
          float p1 = exp(-pow((u - 0.16) / 0.13, 2.0)) * 0.34;
          float p2 = exp(-pow((u - 0.36) / 0.16, 2.0)) * 0.22;
          float p3 = exp(-pow((u - 0.67) / 0.15, 2.0)) * 0.30;
          float p4 = exp(-pow((u - 0.86) / 0.13, 2.0)) * 0.36;
          return clamp(0.18 + (base + p1 + p2 + p3 + p4) * uAmp * 1.35, 0.12, 0.90);
        }

        void main() {
          float ridgeY = ridgeProfile(vUv.x);
          // 柔边抗锯齿山脊天际轮廓
          float mask = 1.0 - smoothstep(ridgeY - 0.018, ridgeY + 0.014, vUv.y);
          if (mask < 0.004) discard;

          float relH = clamp(vUv.y / max(0.05, ridgeY), 0.0, 1.0);
          vec3 colLow = mix(mix(uDayLow, uNightLow, uNight), uDuskLow, uDusk * 0.72);
          vec3 colHigh = mix(mix(uDayHigh, uNightHigh, uNight), uDuskHigh, uDusk * 0.72);
          vec3 col = mix(colLow, colHigh, smoothstep(0.12, 0.95, relH));

          // 山腹柔和冰川阴阳面起伏肌理
          float slopeShade = sin(vUv.x * 28.0 + vUv.y * 9.0 + uSeed) * 0.5 + 0.5;
          col += vec3(0.06, 0.10, 0.16) * slopeShade * smoothstep(0.35, 0.92, relH);

          // 月光积雪山脊银蓝流光勾边
          float snowRim = smoothstep(ridgeY - 0.085, ridgeY - 0.008, vUv.y) * mask;
          col = mix(col, uRimCol, snowRim * (0.34 + uNight * 0.22 + uStarBoost * 0.26));

          // 谷底柔和飘荡星雾大气透视
          float mistDrift = 0.5 + 0.5 * sin(vUv.x * 11.0 + uTime * 0.09 + uSeed);
          float valleyMist = (1.0 - smoothstep(0.0, 0.42, relH)) * (0.55 + 0.45 * mistDrift);
          vec3 mistCol = mix(vec3(0.76, 0.87, 0.98), vec3(0.16, 0.28, 0.52), uNight);
          col = mix(col, mistCol, valleyMist * 0.46);
          col += vec3(0.58, 0.76, 1.0) * uFlash * 0.42;

          // 左右边缘与底边柔化，彻底无硬框
          float edgeX = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
          float edgeBot = smoothstep(0.0, 0.14, vUv.y);
          float alpha = mask * edgeX * edgeBot * uBaseAlpha;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    }));

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, tier.yBase + tier.height * 0.36, tier.z);
    mesh.renderOrder = -3 + tIdx;
    group.add(mesh);
    alpineMountainLayers.push({ mesh, mat });
  });

  // 1.7 权威出口与对应出生点（严格错开左侧 3 出口，全部落在 walkBounds 内）
  const positionOverrides = {
    chenglan_town: { x: -17.2, z: 1.4, spawnX: -15.3, spawnZ: 1.5, radius: 2.0, color: 0x34d399 },
    jikan: { x: -15.2, z: -1.6, spawnX: -13.6, spawnZ: -0.9, radius: 1.9, color: 0x93c5fd },
    northforest: { x: -11.8, z: -2.2, spawnX: -11.4, spawnZ: -0.8, radius: 1.9, color: 0x6ee7b7 },
    northwind_tavern: { x: 17.0, z: 0.2, spawnX: 15.1, spawnZ: 0.4, radius: 2.1, color: 0xfde68a },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  // 黄金默认出生点：面向星河草坡与领头萤尾羊
  spawns.default = [-1.2, 1.45];

  /* --------------------------------------------------------------------------
   * 阶段 2 · 再精细化：山脊木风车、野花萤光草甸、叙事道具、出口路标与白桦树冠
   * -------------------------------------------------------------------------- */
  // 2.1 山脊古老木风车塔 + 明朗星光草丘石灰岩挡土圆台（彻底消除黑煤球暗块与右上 HUD 裁切！）
  const windmill = createRidgeWindmill(THREE, tracker, worldTex);
  const windmillX = 10.0;
  const windmillZ = -13.6;
  const hillCrestY = getHillHeight(windmillX, windmillZ);
  const plateauTopY = hillCrestY - 0.12;
  const windmillBaseY = plateauTopY - 0.12;
  windmill.group.position.set(windmillX, windmillBaseY, windmillZ);
  windmill.group.scale.setScalar(0.52);
  windmill.group.rotation.y = -0.24;
  group.add(windmill.group);

  // 清爽雕石护坡圆台（明朗月光青灰石灰岩 + 扶壁石垛 + 柔边接地阴影，完美融入连绵星光草坡）
  const windmillTerraceGroup = new THREE.Group();
  windmillTerraceGroup.position.set(windmillX, 0, windmillZ);
  group.add(windmillTerraceGroup);

  const terraceStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.62, 0.62) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    color: 0x8ea4bc,
    roughness: 0.84,
    metalness: 0.04,
  }));
  const terraceCopingMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    color: 0xb6c8dc,
    roughness: 0.76,
    metalness: 0.04,
  }));

  // 砌石挡土护坡圆台（深插星光草丘内部，紧托 scale 0.52 风车石座）
  const upperTerrace = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.15, 2.88, 1.85, 16)),
    terraceStoneMat
  );
  upperTerrace.position.set(0, plateauTopY - 0.92, 0);
  upperTerrace.receiveShadow = true;
  windmillTerraceGroup.add(upperTerrace);

  // 顶沿雕刻石灰岩压顶缘石圈
  const terraceRimRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.14, 0.14, 8, 28)),
    terraceCopingMat
  );
  terraceRimRing.rotation.x = Math.PI * 0.5;
  terraceRimRing.position.set(0, plateauTopY - 0.04, 0);
  terraceRimRing.scale.set(1.02, 1.02, 0.65);
  windmillTerraceGroup.add(terraceRimRing);

  // 8 座环绕挡土台的小石扶壁与脚部苔藓暖岩（扎根草丘，毫无黑煤团感）
  const buttressGeo = tracker.geo(new THREE.BoxGeometry(0.32, 1.18, 0.42));
  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2 + 0.2;
    const bt = new THREE.Mesh(buttressGeo, terraceStoneMat);
    bt.position.set(Math.cos(ba) * 2.28, plateauTopY - 0.62, Math.sin(ba) * 2.28);
    bt.rotation.y = -ba + Math.PI * 0.5;
    bt.rotation.x = 0.18;
    windmillTerraceGroup.add(bt);
  }

  // 柔边接地接触阴影盘（适度柔和，严防发黑）
  const contactShadowTex = createContactShadowTexture(THREE, tracker);
  const contactShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  }));
  const plinthShadowDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.2, 4.2)), contactShadowMat);
  plinthShadowDisc.rotation.x = -Math.PI * 0.5;
  plinthShadowDisc.position.set(0, plateauTopY + 0.02, 0.06);
  windmillTerraceGroup.add(plinthShadowDisc);

  // 风车旁短锚木柱与就近制动短缆索
  const millAnchorWoodMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4d3525, roughness: 0.86 }));
  const millAnchorRopeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x856d54, roughness: 0.90 }));
  const millAnchorPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.12, 1.05, 8)), millAnchorWoodMat);
  millAnchorPost.position.set(-1.72, plateauTopY + 0.28, 0.96);
  millAnchorPost.rotation.z = 0.08;
  const millAnchorCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.028, 6, 12)), millAnchorRopeMat);
  millAnchorCollar.rotation.x = Math.PI * 0.5;
  millAnchorCollar.position.set(-1.74, plateauTopY + 0.56, 0.96);
  const millShortRopeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.05, plateauTopY + 1.12, 0.72),
    new THREE.Vector3(-1.42, plateauTopY + 0.72, 0.85),
    new THREE.Vector3(-1.74, plateauTopY + 0.56, 0.96),
  ]);
  const millShortRope = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(millShortRopeCurve, 12, 0.022, 6, false)),
    millAnchorRopeMat
  );
  windmillTerraceGroup.add(millAnchorPost, millAnchorCollar, millShortRope);

  // 2.2 风动野花草甸（避开石板步径、迎风圆石台 r<3.15、野营热茶小景 r<2.05、观象台、长椅、羊群与主角前景走廊）
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -19.5,
    maxX: 19.5,
    minZ: -2.58,
    maxZ: 3.15,
    count: 540,
    grassColor: 0x2a665a,
    flowerColors: [0xdbeafe, 0xc7d2fe, 0xfef08a, 0xa7f3d0, 0xf0f9ff],
    glowStrength: 0.55,
    excludePath: (x, z) => {
      // 迎风圆石台大范围净空，杜绝野草吞没石台
      if (Math.hypot(x - 5.5, z + 0.6) < 3.15) return true;
      // 野营铁壶暖灯与热茶小景完整净空（P1-2）
      if (Math.hypot(x - 2.75, z + 2.02) < 2.05) return true;
      // 东观星台（relocated obsGroup）净空
      if (Math.hypot(x - 8.85, z + 1.68) < 1.95) return true;
      // 西岸观星雕刻石长椅净空
      if (Math.hypot(x + 9.85, z + 1.92) < 1.65) return true;
      // 牧笛木桩 & 木桥南口净空
      if (Math.hypot(x + 3.2, z - 0.4) < 1.25) return true;
      if (Math.abs(x + 6.2) < 1.9 && z < -0.6) return true;
      // 主角脚前与领头羊及近景羊群视线走廊全净空
      if (x > -4.0 && x < 4.2 && z > -0.25 && z < 3.6) return true;
      if (Math.hypot(x + 1.7, z + 0.9) < 1.25) return true;
      if (Math.hypot(x - 2.3, z + 0.4) < 1.15) return true;
      // 蜿蜒青白石板主步径净空
      if (Math.abs(z - Math.sin((x + 17.6) / 35.2 * Math.PI * 2.25 + 0.5) * 0.95) < 0.92) return true;
      return false;
    },
  });
  // 压低近景草高至 <= 0.34m（bladeH = 0.64m => sy <= 0.52），彻底避免高草吞没萤尾羊与景深小景！
  if (meadow && meadow.mesh && meadow.mesh.count > 0) {
    const mPos = new THREE.Vector3();
    const mQuat = new THREE.Quaternion();
    const mScale = new THREE.Vector3();
    const mMat = new THREE.Matrix4();
    for (let i = 0; i < meadow.mesh.count; i++) {
      meadow.mesh.getMatrixAt(i, mMat);
      mMat.decompose(mPos, mQuat, mScale);
      const isNearCam = mPos.z > 0.45;
      const maxSy = isNearCam ? 0.48 : 0.62; // 近景 <= 0.31m，中景 <= 0.40m
      const minSy = isNearCam ? 0.32 : 0.42;
      mScale.y = THREE.MathUtils.clamp(mScale.y * 0.56, minSy, maxSy);
      mScale.x = Math.min(mScale.x, 0.92);
      mScale.z = Math.min(mScale.z, 0.92);
      mMat.compose(mPos, mQuat, mScale);
      meadow.mesh.setMatrixAt(i, mMat);
    }
    meadow.mesh.instanceMatrix.needsUpdate = true;
  }
  group.add(meadow.group);

  // 2.3 自发光「萤光蒲公英 / 星铃花灯球」（34 株，由 near.js 可逆精修替换，保留 3 子节点结构确保 100% 兼容）
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x36846c, roughness: 0.78 }));
  const flowerBulbGeo = tracker.geo(new THREE.IcosahedronGeometry(0.11, 1));
  const flowerStemGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.024, 0.54, 5));
  flowerStemGeo.translate(0, 0.27, 0);
  const flowerCols = [0xd9f99d, 0xbae6fd, 0xfef08a, 0xddd6fe];

  for (let i = 0; i < 34; i++) {
    const fg = new THREE.Group();
    const isFrontRim = i < 6;
    const fx = isFrontRim
      ? (-16.5 + i * 6.6 + (rng() - 0.5) * 1.2)
      : (-18.2 + rng() * 36.4);
    const fz = isFrontRim
      ? (3.05 + rng() * 0.48)
      : (rng() > 0.3 ? (-2.55 - rng() * 0.24) : (2.25 + rng() * 0.62));
    if (Math.hypot(fx - 5.5, fz + 0.6) < 3.1) continue;
    if (Math.hypot(fx - 2.75, fz + 2.02) < 1.95) continue;
    if (Math.hypot(fx - 8.85, fz + 1.68) < 1.75) continue;
    if (Math.hypot(fx + 9.85, fz + 1.92) < 1.55) continue;
    if (fx > -3.8 && fx < 3.4 && fz > 0.1) continue;

    const sc = isFrontRim ? (0.58 + rng() * 0.18) : (0.78 + rng() * 0.42);
    const stem = new THREE.Mesh(flowerStemGeo, stemMat);
    const colHex = flowerCols[i % flowerCols.length];
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: colHex,
      emissive: new THREE.Color(colHex),
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.92,
      roughness: 0.30,
    }));
    const bulb = new THREE.Mesh(flowerBulbGeo, bulbMat);
    bulb.position.y = 0.56;
    const glowSp = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: colHex,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    glowSp.position.y = 0.56;
    glowSp.scale.set(0.46, 0.46, 1);

    fg.add(stem, bulb, glowSp);
    fg.position.set(fx, 0, fz);
    fg.scale.setScalar(sc);
    group.add(fg);
    starFlowers.push({ group: fg, bulbMat, phase: rng() * Math.PI * 2, baseX: fx });
  }

  // 2.4 山丘林冠剪影（所有阔叶树执行冠层收紧与主枝承托校准，杜绝任何脱离枝干悬浮的叶球！）
  function anchorBroadleafTreeCanopy(tr, style, sc) {
    if (!tr || !tr.group || style === 'snowPine' || style === 'pine' || style === 'cedar' || style === 'cypress') return;
    const barkMesh = tr.group.children.find((c) => c && c.isMesh && !c.isInstancedMesh);
    const canopyGrp = tr.group.children.find((c) => c && c.isGroup);
    if (!barkMesh || !canopyGrp) return;
    const leafInst = canopyGrp.children.find((c) => c && c.isInstancedMesh);
    if (!leafInst) return;

    if (!barkMesh.geometry.boundingBox) barkMesh.geometry.computeBoundingBox();
    const bb = barkMesh.geometry.boundingBox;
    if (!bb) return;

    // 1) 补充 3 根自然向上延伸的冠顶主干分叉枝，让树冠顶心实实在在长在木枝之上
    const cx = (bb.min.x + bb.max.x) * 0.5;
    const cz = (bb.min.z + bb.max.z) * 0.5;
    const forkY = bb.min.y + (bb.max.y - bb.min.y) * 0.56;
    const crownTopY = bb.max.y + 0.52 * sc;
    for (let k = 0; k < 3; k++) {
      const ka = (k / 3) * Math.PI * 2 + 0.55;
      const spread = (0.48 + k * 0.14) * sc;
      const leaderCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx * 0.7, forkY, cz * 0.7),
        new THREE.Vector3(cx + Math.cos(ka) * spread * 0.65, forkY + (crownTopY - forkY) * 0.55, cz + Math.sin(ka) * spread * 0.65),
        new THREE.Vector3(cx + Math.cos(ka) * spread, crownTopY - k * 0.14 * sc, cz + Math.sin(ka) * spread),
      ]);
      const leaderMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(leaderCurve, 7, 0.048 * sc, 5, false)),
        barkMesh.material
      );
      tr.group.add(leaderMesh);
    }

    // 2) 将所有离枝干包络过远或漂浮在冠顶上方的离散叶簇拉回枝梢内部，零断层悬浮叶团！
    const padXZ = 0.62 * sc;
    const minLeafY = bb.min.y + (bb.max.y - bb.min.y) * 0.44;
    const maxLeafY = crownTopY + 0.55 * sc;
    const lMat = new THREE.Matrix4();
    const lPos = new THREE.Vector3();
    const lQuat = new THREE.Quaternion();
    const lScale = new THREE.Vector3();
    const coreX = cx;
    const coreY = (forkY + crownTopY) * 0.52;
    const coreZ = cz;

    for (let i = 0; i < leafInst.count; i++) {
      leafInst.getMatrixAt(i, lMat);
      lMat.decompose(lPos, lQuat, lScale);
      // 向枝冠包络核心轻度收拢，保证每一片叶簇紧密附着枝干
      lPos.x = THREE.MathUtils.lerp(lPos.x, coreX, 0.16);
      lPos.z = THREE.MathUtils.lerp(lPos.z, coreZ, 0.16);
      lPos.x = THREE.MathUtils.clamp(lPos.x, bb.min.x - padXZ, bb.max.x + padXZ);
      lPos.z = THREE.MathUtils.clamp(lPos.z, bb.min.z - padXZ, bb.max.z + padXZ);
      if (lPos.y > maxLeafY) {
        lPos.y = THREE.MathUtils.lerp(coreY + 0.35 * sc, maxLeafY, 0.72);
      } else if (lPos.y < minLeafY) {
        lPos.y = minLeafY + 0.15 * sc;
      } else {
        lPos.y = THREE.MathUtils.lerp(lPos.y, coreY, 0.14);
      }
      lMat.compose(lPos, lQuat, lScale);
      leafInst.setMatrixAt(i, lMat);
    }
    leafInst.instanceMatrix.needsUpdate = true;
  }

  const treeSpecs = [
    ['snowPine', -16.8, -8.8, 0.95, 11],
    ['snowPine', -13.6, -9.4, 1.12, 12],
    ['snowPine', -10.4, -8.8, 1.05, 13],
    ['birch', -15.5, -11.4, 0.92, 21],
    ['birch', -4.8, -10.4, 0.88, 22],
    ['mapleBlue', 4.1, -11.2, 0.92, 31],
    ['birch', 15.8, -9.4, 1.02, 24],
    ['mapleBlue', 18.6, -8.6, 0.90, 33],
    ['birch', -19.2, -2.2, 0.86, 25],
    ['birch', 19.4, -2.2, 0.90, 26],
  ];
  treeSpecs.forEach(([style, tx, tz, sc, sd]) => {
    const tr = H.createStylizedTree(tracker, { style, scale: sc, seed: sd });
    anchorBroadleafTreeCanopy(tr, style, sc);
    const ty = tz < -7.2 ? (getHillHeight(tx, tz) - 0.44) : -0.06;
    tr.group.position.set(tx, ty, tz);
    group.add(tr.group);
    trees.push(tr);
  });

  // 2.5 精雕牧坡风物群：山顶雕刻石长椅（前坡观星石椅 + 北坡山顶弧形观景石椅）、干砌倒角苔藓矮石墙、风化牧场木栅栏
  const carvedLimestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    color: 0xc8d4e4,
    roughness: 0.72,
    metalness: 0.05,
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
  }));
  const dryStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    color: 0x9eb0c6,
    roughness: 0.84,
    metalness: 0.05,
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.68, 0.68) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
  }));
  const starMossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2d705c,
    emissive: new THREE.Color(0x0b2a26),
    emissiveIntensity: 0.25,
    roughness: 0.94,
    metalness: 0.01,
  }));
  const pastureWoodPbr = createWeatheredPastureWoodPBR(THREE, tracker, worldTex);
  const fenceWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: pastureWoodPbr.map,
    color: 0xa69482,
    roughness: 0.84,
    metalness: 0.03,
    ...(pastureWoodPbr.normalMap
      ? { normalMap: pastureWoodPbr.normalMap, normalScale: new THREE.Vector2(0.95, 0.95) }
      : pbrChannels(pbrWalnut, 2, 2, 0.9, 0.9, libBark?.normalMap, libBark?.roughnessMap)),
  }));
  const weatheredIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a313c,
    roughness: 0.46,
    metalness: 0.82,
    ...pbrChannels(pbrIron, 1, 1, 0.55, 0.55),
  }));

  // (a) 山顶雕刻石长椅构建器（卷草 S 形石雕脚腿 + 倒角模压厚石座面 + 镂空星风浮雕石靠背 + 苔藓底座）
  const benchLegShape = new THREE.Shape();
  benchLegShape.moveTo(-0.26, 0);
  benchLegShape.lineTo(0.26, 0);
  benchLegShape.lineTo(0.24, 0.09);
  benchLegShape.quadraticCurveTo(0.14, 0.16, 0.17, 0.30);
  benchLegShape.quadraticCurveTo(0.23, 0.40, 0.25, 0.46);
  benchLegShape.lineTo(-0.25, 0.46);
  benchLegShape.quadraticCurveTo(-0.23, 0.40, -0.17, 0.30);
  benchLegShape.quadraticCurveTo(-0.14, 0.16, -0.24, 0.09);
  benchLegShape.closePath();
  const benchLegGeo = tracker.geo(new THREE.ExtrudeGeometry(benchLegShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.02,
    bevelSegments: 2,
  }));
  benchLegGeo.translate(0, 0, -0.07);

  const benchSeatShape = new THREE.Shape();
  benchSeatShape.moveTo(-0.98, -0.29);
  benchSeatShape.lineTo(0.98, -0.29);
  benchSeatShape.lineTo(0.98, 0.29);
  benchSeatShape.lineTo(-0.98, 0.29);
  benchSeatShape.closePath();
  const benchSeatGeo = tracker.geo(new THREE.ExtrudeGeometry(benchSeatShape, {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  benchSeatGeo.rotateX(-Math.PI * 0.5);

  const benchCrestShape = new THREE.Shape();
  benchCrestShape.moveTo(-0.88, 0);
  benchCrestShape.lineTo(0.88, 0);
  benchCrestShape.lineTo(0.84, 0.34);
  benchCrestShape.quadraticCurveTo(0.45, 0.42, 0.0, 0.52);
  benchCrestShape.quadraticCurveTo(-0.45, 0.42, -0.84, 0.34);
  benchCrestShape.closePath();
  const benchCrestGeo = tracker.geo(new THREE.ExtrudeGeometry(benchCrestShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  benchCrestGeo.translate(0, 0, -0.0375);

  const benchBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    emissive: new THREE.Color(0x8a6420),
    emissiveIntensity: 0.2,
    roughness: 0.32,
    metalness: 0.85,
  }));

  function createCarvedStoneBench({ withBackrest = true, scale = 1.0 } = {}) {
    const bg = new THREE.Group();
    // 接地青石踏板基座
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.08, 0.86)), dryStoneMat);
    plinth.position.y = 0.03;
    plinth.receiveShadow = true;
    bg.add(plinth);
    // 左右卷草雕花石腿
    [-0.72, 0.72].forEach((lx) => {
      const leg = new THREE.Mesh(benchLegGeo, carvedLimestoneMat);
      leg.position.set(lx, 0.05, 0);
      leg.rotation.y = Math.PI * 0.5;
      leg.castShadow = true;
      bg.add(leg);
    });
    // 厚实倒角石座面 + 暖木坐垫嵌板
    const seat = new THREE.Mesh(benchSeatGeo, carvedLimestoneMat);
    seat.position.y = 0.50;
    seat.castShadow = true;
    seat.receiveShadow = true;
    const warmInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 0.03, 0.42)), fenceWoodMat);
    warmInlay.position.y = 0.605;
    bg.add(seat, warmInlay);

    if (withBackrest) {
      [-0.76, 0.76].forEach((sx) => {
        const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.54, 0.11)), carvedLimestoneMat);
        post.position.set(sx, 0.82, -0.24);
        const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 8, 8)), carvedLimestoneMat);
        cap.position.set(sx, 1.12, -0.24);
        bg.add(post, cap);
      });
      const crest = new THREE.Mesh(benchCrestGeo, carvedLimestoneMat);
      crest.position.set(0, 0.62, -0.24);
      // 靠背中央镶嵌黄铜星月徽章
      const starMedallion = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), benchBrassMat);
      starMedallion.scale.set(1.2, 1.2, 0.35);
      starMedallion.position.set(0, 0.90, -0.19);
      bg.add(crest, starMedallion);
    }

    // 椅脚缝隙星苔点缀
    [[-0.86, 0.07, 0.22], [0.84, 0.07, -0.18], [0.18, 0.06, -0.32]].forEach(([mx, my, mz]) => {
      const moss = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.11, 1)), starMossMat);
      moss.position.set(mx, my, mz);
      moss.scale.set(1.4, 0.45, 1.1);
      bg.add(moss);
    });

    bg.scale.setScalar(scale);
    return bg;
  }

  // 主观星雕刻石长椅（彻底解耦桥头四重穿插：移至西岸开阔草缘 x: -9.85, z: -1.92，距木桥口 > 3.6m！）
  const bench = createCarvedStoneBench({ withBackrest: true, scale: 1.0 });
  bench.position.set(-9.85, 0, -1.92);
  bench.rotation.y = 0.18;
  // 长椅上叠放的温暖羊绒披肩布卷（挂为长椅子节点，永不孤立悬浮）
  const shawlMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.92 }));
  const shawlRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 10)), shawlMat);
  shawlRoll.rotation.z = Math.PI * 0.5;
  shawlRoll.rotation.y = 0.14;
  shawlRoll.position.set(0.48, 0.72, 0.01);
  bench.add(shawlRoll);
  group.add(bench);

  // 北坡山顶观星台雕刻石长椅 + 深埋入坡梯形砌石观景台基（h = 0.76m 深扎斜坡内部 + 柔边接触阴影，彻底消除长椅悬空！）
  const hillBenchX = -0.8;
  const hillBenchZ = -10.8;
  const hillBenchY = getHillHeight(hillBenchX, hillBenchZ) + 0.04;
  const hillBenchPlinthGroup = new THREE.Group();
  hillBenchPlinthGroup.position.set(hillBenchX, hillBenchY, hillBenchZ);
  hillBenchPlinthGroup.rotation.y = 0.12;
  // 梯形挡土砌石观景底座（顶 2.68 × 1.28m，底宽放坡 3.16 × 1.72m，深 0.76m 牢牢锚入北坡泥土！）
  const trapPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.95, 1.18, 0.76, 4));
  trapPlinthGeo.rotateY(Math.PI * 0.25);
  const trapPlinth = new THREE.Mesh(trapPlinthGeo, dryStoneMat);
  trapPlinth.scale.set(2.02, 1.0, 0.98);
  trapPlinth.position.y = -0.38;
  trapPlinth.receiveShadow = true;
  // 台面雕刻青石压顶板
  const trapCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.11, 1.34)), carvedLimestoneMat);
  trapCoping.position.y = -0.02;
  trapCoping.receiveShadow = true;
  // 台面柔边接触阴影
  const hillBenchShadow = H.createContactShadowDecal(tracker, {
    width: 2.52,
    depth: 1.16,
    opacity: 0.42,
    y: 0.042,
    shape: 'rect',
    color: 0x091322,
  });
  hillBenchShadow.position.y = 0.042;
  // 观景石台前脚两枚苔藓护脚石（bankRockMat 已挂载 applyWorldNormalMoss 原生顶面青苔）
  [[-1.34, -0.34, 0.56], [1.32, -0.36, 0.54]].forEach(([rx, ry, rz]) => {
    const cornerStone = new THREE.Mesh(sculptedBankRockGeo, bankRockMat);
    cornerStone.position.set(rx, ry, rz);
    cornerStone.scale.set(1.25, 0.85, 1.1);
    hillBenchPlinthGroup.add(cornerStone);
  });
  hillBenchPlinthGroup.add(trapPlinth, trapCoping, hillBenchShadow);
  group.add(hillBenchPlinthGroup);

  const hillTopBench = createCarvedStoneBench({ withBackrest: true, scale: 0.96 });
  hillTopBench.position.set(hillBenchX, hillBenchY + 0.03, hillBenchZ);
  hillTopBench.rotation.y = 0.12;
  group.add(hillTopBench);

  // (b) 星夜草坡干砌矮石墙（错落倒角天然毛石块 + 三层错缝垒砌 + 平顶压石 + 绒润绿苔簇）
  const bevelStoneShape = new THREE.Shape();
  bevelStoneShape.moveTo(-0.44, -0.34);
  bevelStoneShape.lineTo(0.44, -0.36);
  bevelStoneShape.lineTo(0.50, -0.06);
  bevelStoneShape.lineTo(0.42, 0.36);
  bevelStoneShape.lineTo(-0.42, 0.38);
  bevelStoneShape.lineTo(-0.50, 0.04);
  bevelStoneShape.closePath();
  const chamferedStoneGeo = tracker.geo(new THREE.ExtrudeGeometry(bevelStoneShape, {
    depth: 0.52,
    bevelEnabled: true,
    bevelThickness: 0.075,
    bevelSize: 0.068,
    bevelSegments: 2,
  }));
  chamferedStoneGeo.center();

  const dryWallRuns = [
    // 北岸星坡牧场干砌石垣（三段自然起伏环绕北坡，留出跨溪桥拱与风车山路）
    { x0: -17.4, x1: -8.8, zBase: -7.55, curveAmp: 0.36, onHill: true },
    { x0: -3.6, x1: 6.2, zBase: -7.72, curveAmp: 0.48, onHill: true },
    { x0: 13.4, x1: 18.4, zBase: -7.85, curveAmp: 0.32, onHill: true },
    // 南草坡东西侧翼干砌低矮田园石垣（衔接风化木栅栏，严避出口、风铃木桩与石板步径）
    { x0: -14.8, x1: -9.4, zBase: -2.68, curveAmp: 0.14, onHill: false },
    { x0: 16.0, x1: 18.4, zBase: -2.68, curveAmp: 0.10, onHill: false },
  ];

  const wallStones = [];
  const wallMosses = [];
  const stonePalette = [0x92a4ba, 0x7e90a8, 0xa8b5c4, 0x8999a8, 0xb2b8be, 0x6f8298];

  dryWallRuns.forEach((run, rIdx) => {
    const len = run.x1 - run.x0;
    const cols = Math.max(4, Math.round(len / 0.62));
    for (let course = 0; course < 3; course++) {
      const isCoping = course === 2;
      const count = isCoping ? cols : cols + (course === 1 ? -1 : 0);
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5 + (course === 1 ? 0.45 : 0)) / cols;
        if (u < 0.02 || u > 0.98) continue;
        const sx = run.x0 + u * len + (rng() - 0.5) * 0.05;
        const sz = run.zBase - Math.sin(u * Math.PI) * run.curveAmp + (rng() - 0.5) * 0.08;
        const gy = run.onHill ? getHillHeight(sx, sz) : (sz < -2.65 ? -0.58 * Math.min(1, (-2.65 - sz) / 0.35) : 0);
        const bw = (len / cols) * (isCoping ? (0.92 + rng() * 0.16) : (0.86 + rng() * 0.24));
        const bh = isCoping ? (0.14 + rng() * 0.05) : (0.24 + rng() * 0.09);
        const bd = isCoping ? (0.56 + rng() * 0.1) : (0.48 + rng() * 0.14);
        const sy = gy - 0.08 + course * 0.23 + bh * 0.45;
        const ry = (rng() - 0.5) * 0.18;
        const rx = (rng() - 0.5) * 0.08;
        const rz = (rng() - 0.5) * 0.07;
        wallStones.push({
          x: sx,
          y: sy,
          z: sz,
          sx: bw,
          sy: bh * 1.25,
          sz: bd * 1.4,
          rx,
          ry,
          rz,
          hex: stonePalette[(i + course * 2 + rIdx) % stonePalette.length],
        });

        // 在石缝与压顶石角自然塞入绒润绿苔簇（约 55% 概率）
        if (rng() > 0.44) {
          wallMosses.push({
            x: sx + (rng() - 0.5) * bw * 0.45,
            y: sy + bh * (isCoping ? 0.52 : 0.44),
            z: sz + (rng() - 0.35) * bd * 0.42,
            sx: 0.14 + rng() * 0.2,
            sy: 0.045 + rng() * 0.045,
            sz: 0.12 + rng() * 0.16,
            ry: rng() * Math.PI * 2,
          });
        }
      }
    }
  });

  if (wallStones.length > 0) {
    const dryStoneInst = new THREE.InstancedMesh(chamferedStoneGeo, dryStoneMat, wallStones.length);
    for (let i = 0; i < wallStones.length; i++) {
      const st = wallStones[i];
      tmpDummy.position.set(st.x, st.y, st.z);
      tmpDummy.rotation.set(st.rx, st.ry, st.rz);
      tmpDummy.scale.set(st.sx, st.sy, st.sz);
      tmpDummy.updateMatrix();
      dryStoneInst.setMatrixAt(i, tmpDummy.matrix);
      tmpColA.setHex(st.hex);
      dryStoneInst.setColorAt(i, tmpColA);
    }
    dryStoneInst.instanceMatrix.needsUpdate = true;
    if (dryStoneInst.instanceColor) dryStoneInst.instanceColor.needsUpdate = true;
    dryStoneInst.receiveShadow = true;
    dryStoneInst.castShadow = true;
    group.add(dryStoneInst);
  }

  if (wallMosses.length > 0) {
    const mossPuffGeo = tracker.geo(new THREE.DodecahedronGeometry(0.55, 1));
    const mossInst = new THREE.InstancedMesh(mossPuffGeo, starMossMat, wallMosses.length);
    for (let i = 0; i < wallMosses.length; i++) {
      const m = wallMosses[i];
      tmpDummy.position.set(m.x, m.y, m.z);
      tmpDummy.rotation.set(0, m.ry, 0);
      tmpDummy.scale.set(m.sx, m.sy, m.sz);
      tmpDummy.updateMatrix();
      mossInst.setMatrixAt(i, tmpDummy.matrix);
    }
    mossInst.instanceMatrix.needsUpdate = true;
    group.add(mossInst);
  }

  // (c) 风化牧场木栅栏（倒角削木立柱 + 穹顶柱帽 + 裂木横档 + 对角斜撑 + 锻铁绑箍 + 北坡爬坡围栏）
  const postProfileGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.072, 1.06, 7));
  const postCapGeo = tracker.geo(new THREE.ConeGeometry(0.068, 0.085, 7));
  const splitRailGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.04, 1.0, 6));
  splitRailGeo.rotateZ(Math.PI * 0.5);

  function buildWeatheredPastureFence({ x0, x1, z0, z1, segs = 4, onHill = false }) {
    const fg = new THREE.Group();
    const postPts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const fx = x0 + (x1 - x0) * t;
      const fz = z0 + (z1 - z0) * t;
      const gy = onHill ? getHillHeight(fx, fz) : (fz < -2.65 ? -0.58 * Math.min(1, (-2.65 - fz) / 0.35) : 0);
      const leanZ = (rng() - 0.5) * 0.08;
      const leanX = (rng() - 0.5) * 0.07;

      const pGrp = new THREE.Group();
      pGrp.position.set(fx, gy, fz);
      pGrp.rotation.set(leanX, rng() * 0.4, leanZ);

      // 立柱深埋入土 -0.24m，顶高约 0.80m（低矮精致不挡视线！）
      const post = new THREE.Mesh(postProfileGeo, fenceWoodMat);
      post.position.y = 0.29;
      post.castShadow = true;
      const cap = new THREE.Mesh(postCapGeo, fenceWoodMat);
      cap.position.y = 0.86;
      // 锻铁箍圈与柱脚星苔
      const ironBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.012, 5, 10)), weatheredIronMat);
      ironBand.rotation.x = Math.PI * 0.5;
      ironBand.position.y = 0.66;
      const footMoss = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.1, 0)), starMossMat);
      footMoss.position.set(0.04, 0.03, 0.05);
      footMoss.scale.set(1.25, 0.45, 1.1);
      pGrp.add(post, cap, ironBand, footMoss);
      fg.add(pGrp);
      postPts.push({ x: fx, y: gy, z: fz });
    }

    // 逐跨连接自然略微风化起伏的双层裂木横档 + 端跨斜撑木
    for (let i = 0; i < segs; i++) {
      const a = postPts[i];
      const b = postPts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const spanLen = Math.max(0.2, Math.hypot(dx, dy, dz));
      const yaw = Math.atan2(-dz, dx);
      const pitch = Math.atan2(dy, Math.max(0.001, Math.hypot(dx, dz)));

      [0.34, 0.66].forEach((ry, rIdx) => {
        const rail = new THREE.Mesh(splitRailGeo, fenceWoodMat);
        rail.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + ry, (a.z + b.z) * 0.5);
        rail.scale.set(spanLen + 0.06, 0.92 + rIdx * 0.08, 1.15);
        rail.rotation.order = 'YXZ';
        rail.rotation.y = yaw;
        rail.rotation.z = pitch + (rng() - 0.5) * 0.025;
        fg.add(rail);
      });

      // 首尾端跨加设田园木栏对角防倾斜撑
      if (i === 0 || i === segs - 1) {
        const diagLen = Math.hypot(spanLen, 0.34);
        const diag = new THREE.Mesh(splitRailGeo, fenceWoodMat);
        diag.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + 0.5, (a.z + b.z) * 0.5);
        diag.scale.set(diagLen * 0.92, 0.72, 0.85);
        diag.rotation.order = 'YXZ';
        diag.rotation.y = yaw;
        diag.rotation.z = pitch + (i === 0 ? 0.24 : -0.24);
        fg.add(diag);
      }
    }

    group.add(fg);
    return fg;
  }

  // 南溪岸田园风化牧场木栅栏（与东侧风铃木桩保持 >= 2.0m 净空）
  buildWeatheredPastureFence({ x0: -2.8, x1: 2.2, z0: -2.75, z1: -2.75, segs: 4, onHill: false });
  buildWeatheredPastureFence({ x0: 8.2, x1: 11.35, z0: -2.75, z1: -2.75, segs: 3, onHill: false });
  // 北坡草丘远牧场蜿蜒风化木栅栏（沿坡面起伏，丰富中景吉卜力田园牧歌纵深！）
  buildWeatheredPastureFence({ x0: -11.4, x1: -5.4, z0: -10.4, z1: -10.9, segs: 4, onHill: true });
  buildWeatheredPastureFence({ x0: 2.0, x1: 6.6, z0: -10.2, z1: -10.6, segs: 3, onHill: true });

  // 霁馆竹灯小径标桩（x: -16.1, z: -2.5）
  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3f6e49, roughness: 0.65 }));
  const bambooPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.07, 1.95, 8)), bambooMat);
  bambooPost.position.set(-16.1, 0.97, -2.55);
  const bambooArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.04, 0.58, 6)), bambooMat);
  bambooArm.rotation.z = Math.PI * 0.5;
  bambooArm.position.set(-15.85, 1.82, -2.55);
  const paperLanternMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7e0,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 1.5,
    roughness: 0.4,
  }));
  const paperLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 8)), paperLanternMat);
  paperLantern.position.set(-15.62, 1.56, -2.55);
  group.add(bambooPost, bambooArm, paperLantern);

  // 2.6 风铃木标桩（移至东岸开阔坡缘 x: 13.45, z: -2.30，与所有提灯/栅栏/长椅/绞盘保持 >= 2.1m 净空，零穿插！）
  const chimePostGroup = new THREE.Group();
  chimePostGroup.position.set(13.45, 0, -2.30);
  const chimePost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.08, 2.05, 7)), fenceWoodMat);
  chimePost.position.y = 1.02;
  const chimeCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.07, 0.07)), fenceWoodMat);
  chimeCross.position.set(0.24, 1.92, 0);
  const chimeBellMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.86,
  }));
  const windChimes = [];
  for (let i = 0; i < 3; i++) {
    const chPivot = new THREE.Group();
    chPivot.position.set(-0.04 + i * 0.26, 1.88, 0);
    const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.044, 0.24 + i * 0.04, 8)), chimeBellMat);
    tube.position.y = -0.18;
    const tag = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.06, 0.22)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xbae6fd, side: THREE.DoubleSide, transparent: true, opacity: 0.82 }))
    );
    tag.position.y = -0.44;
    chPivot.add(tube, tag);
    chimePostGroup.add(chPivot);
    windChimes.push({ pivot: chPivot, phase: i * 1.45 });
  }
  group.add(chimePostGroup);

  // 右侧山脊北风堡迎风古路牌（x: 18.1, z: -1.4）
  const signGroup = new THREE.Group();
  signGroup.position.set(18.1, 0, -1.4);
  const signPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, 2.35, 7)), fenceWoodMat);
  signPost.position.y = 1.18;
  const signBoardTex = createSignpostTexture(THREE, tracker, '北风堡 →', '乘风向北');
  const signBoard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.18, 0.54, 0.08)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: signBoardTex, roughness: 0.72 }))
  );
  signBoard.position.set(-0.22, 1.88, 0);
  signBoard.rotation.y = -0.25;
  signGroup.add(signPost, signBoard);
  group.add(signGroup);

  /* --------------------------------------------------------------------------
   * 阶段 3 · 高质量化：双层极光星河织带天幕 Shader、漫天萤火与溪流漂浮星尘
   * -------------------------------------------------------------------------- */
  // 3.1 高空弯曲弧面·双层极光星河织带天幕（Custom GLSL Shader）
  const createMilkyWayRibbon = (radius, height, yPos, zPos, phaseOff, colA, colB, colC) => {
    const ribbonGeo = tracker.geo(new THREE.CylinderGeometry(radius, radius, height, 64, 12, true, Math.PI * 0.72, Math.PI * 0.56));
    const ribbonMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.72 },
        uBoost: { value: 0.0 },
        uPhase: { value: phaseOff },
        uColA: { value: new THREE.Color(colA) },
        uColB: { value: new THREE.Color(colB) },
        uColC: { value: new THREE.Color(colC) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.y += sin(uv.x * 12.566 + uTime * 0.28 + uPhase) * 0.95;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uOpacity;
        uniform float uBoost;
        uniform float uPhase;
        uniform vec3 uColA;
        uniform vec3 uColB;
        uniform vec3 uColC;
        varying vec2 vUv;
        void main() {
          float edgeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          float edgeY = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
          float w1 = sin(vUv.x * 18.0 + uTime * 0.32 + uPhase) * 0.5 + 0.5;
          float w2 = sin(vUv.x * 34.0 - uTime * 0.45 + vUv.y * 9.0 + uPhase) * 0.5 + 0.5;
          float band = exp(-pow((vUv.y - 0.5 + (w1 - 0.5) * 0.24) * 3.8, 2.0));
          float veil = (0.45 + 0.55 * w2) * band;
          // V3 精修：彻底禁用整格硬边长方形星块，仅保留丝滑无硬边极光云带（星辰由下方 worldTex.glowDisc() 柔边圆星粒子层承载）
          float shimmer = (0.5 + 0.5 * sin(vUv.x * 52.0 - uTime * 0.85 + vUv.y * 14.0)) * band * 0.18;
          vec3 col = mix(uColA, uColB, w1);
          col = mix(col, uColC, pow(w2, 2.0) * 0.55);
          col += vec3(0.85, 0.94, 1.0) * shimmer * (0.65 + uBoost * 0.5);
          float alpha = (veil * 0.54 + shimmer * 0.25) * edgeX * edgeY * uOpacity * (1.0 + uBoost * 0.65);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    }));
    const mesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    mesh.position.set(0, yPos, zPos);
    group.add(mesh);
    return { mesh, mat: ribbonMat };
  };

  const milkyWayMain = createMilkyWayRibbon(38, 12.5, 13.8, 12.0, 0.0, 0x6366f1, 0x38bdf8, 0xfef08a);
  const milkyWayUpper = createMilkyWayRibbon(44, 10.5, 17.2, 13.5, 2.1, 0xa855f7, 0x34d399, 0xe0f2fe);

  // 3.1a V3 精修：顶部星河柔边圆星粒子群（220 颗，统一赋予 worldTex.glowDisc() 圆形柔边光晕材质，彻底告别纯白硬矩形色块！）
  const skyStarCount = 220;
  const skyStarPos = new Float32Array(skyStarCount * 3);
  const skyStarCol = new Float32Array(skyStarCount * 3);
  const skyStarPalette = [0xffffff, 0xe0f2fe, 0xfef9c3, 0xc7d2fe, 0xa7f3d0];
  for (let i = 0; i < skyStarCount; i++) {
    const u = rng();
    const ang = Math.PI * (0.76 + u * 0.48);
    const rad = 32.5 + rng() * 10.5;
    const bandWave = Math.sin(u * Math.PI * 3.0) * 1.65;
    skyStarPos[i * 3] = Math.sin(ang) * rad;
    skyStarPos[i * 3 + 1] = 10.2 + rng() * 12.6 + bandWave;
    skyStarPos[i * 3 + 2] = 12.5 + Math.cos(ang) * rad;
    tmpColA.setHex(skyStarPalette[i % skyStarPalette.length]);
    const bright = 0.62 + rng() * 0.38;
    skyStarCol[i * 3] = tmpColA.r * bright;
    skyStarCol[i * 3 + 1] = tmpColA.g * bright;
    skyStarCol[i * 3 + 2] = tmpColA.b * bright;
  }
  const skyStarGeo = tracker.geo(new THREE.BufferGeometry());
  skyStarGeo.setAttribute('position', new THREE.BufferAttribute(skyStarPos, 3));
  skyStarGeo.setAttribute('color', new THREE.BufferAttribute(skyStarCol, 3));
  const skyStarMat = tracker.mat(new THREE.PointsMaterial({
    size: 0.58,
    map: worldTex.glowDisc(),
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const skyStarPoints = new THREE.Points(skyStarGeo, skyStarMat);
  group.add(skyStarPoints);

  // 3.1b 春夜划空流星系统（V3 精修：统一赋予 worldTex.glowDisc() 圆形柔边光晕贴图拉伸成柔边流光，禁用硬边矩形面片）
  const meteorGeo = tracker.geo(new THREE.PlaneGeometry(3.8, 0.44));
  const meteorHeadGeo = tracker.geo(new THREE.PlaneGeometry(0.75, 0.75));
  const meteors = [];
  for (let i = 0; i < 6; i++) {
    const mMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex.glowDisc(),
      color: i % 2 === 0 ? 0xfef9c3 : 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const mesh = new THREE.Mesh(meteorGeo, mMat);
    const head = new THREE.Mesh(meteorHeadGeo, mMat);
    head.position.set(-1.1, 0, 0.01);
    mesh.add(head);
    mesh.rotation.z = -0.36;
    mesh.position.set(0, -50, -28);
    group.add(mesh);
    meteors.push({
      mesh,
      mat: mMat,
      active: false,
      age: 0,
      life: 1.0,
      vx: -14,
      vy: -5.2,
      cooldown: 1.8 + i * 2.4,
    });
  }

  // 3.2 漫天春夜萤火虫粒子群（150 粒柔和闪烁游曳）
  const fireflyCount = 150;
  const ffPositions = new Float32Array(fireflyCount * 3);
  const ffColors = new Float32Array(fireflyCount * 3);
  const ffData = [];
  for (let i = 0; i < fireflyCount; i++) {
    const bx = (rng() - 0.5) * 40;
    const by = 0.45 + rng() * 5.8;
    const bz = -11.5 + rng() * 14.5;
    ffPositions[i * 3] = bx;
    ffPositions[i * 3 + 1] = by;
    ffPositions[i * 3 + 2] = bz;
    const cPick = rng() > 0.42 ? 0xbef264 : rng() > 0.5 ? 0xfef08a : 0x7dd3fc;
    tmpColA.setHex(cPick);
    ffColors[i * 3] = tmpColA.r;
    ffColors[i * 3 + 1] = tmpColA.g;
    ffColors[i * 3 + 2] = tmpColA.b;
    ffData.push({
      bx,
      by,
      bz,
      spd: 0.45 + rng() * 0.85,
      ampX: 0.45 + rng() * 1.15,
      ampY: 0.25 + rng() * 0.65,
      phase: rng() * Math.PI * 2,
    });
  }
  const ffGeo = tracker.geo(new THREE.BufferGeometry());
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
  ffGeo.setAttribute('color', new THREE.BufferAttribute(ffColors, 3));
  const ffMat = tracker.mat(new THREE.PointsMaterial({
    size: 0.42,
    map: worldTex.glowDisc(),
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const fireflyPoints = new THREE.Points(ffGeo, ffMat);
  group.add(fireflyPoints);

  // 3.3 星尘浅溪漂浮星尘光点（84 粒随溪流缓行闪烁）
  const streamStarCount = 84;
  const ssPos = new Float32Array(streamStarCount * 3);
  const ssSpeed = new Float32Array(streamStarCount);
  const ssPhase = new Float32Array(streamStarCount);
  for (let i = 0; i < streamStarCount; i++) {
    ssPos[i * 3] = (rng() - 0.5) * 44;
    ssPos[i * 3 + 1] = -0.17 + rng() * 0.05;
    ssPos[i * 3 + 2] = -5.1 + (rng() - 0.5) * 3.6;
    ssSpeed[i] = 0.45 + rng() * 0.75;
    ssPhase[i] = rng() * Math.PI * 2;
  }
  const ssGeo = tracker.geo(new THREE.BufferGeometry());
  ssGeo.setAttribute('position', new THREE.BufferAttribute(ssPos, 3));
  const ssMat = tracker.mat(new THREE.PointsMaterial({
    size: 0.34,
    color: 0xe0f2fe,
    map: worldTex.glowDisc(),
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const streamStars = new THREE.Points(ssGeo, ssMat);
  group.add(streamStars);

  /* --------------------------------------------------------------------------
   * 阶段 4 · 创意化：8 只 3D 萤尾羊 + 银河轨迹池 + 双震撼创意亮点 + 5 处微交互
   * -------------------------------------------------------------------------- */
  // 4.1 创建 8 只形态各异、灵动可爱的 3D 萤尾羊（全部采用柔和淡金/翡翠核心，杜绝纯白过曝！）
  const sheepConfigs = [
    // #0 领头萤尾羊（发光天蓝飘带 + 柔美羊耳 + 小铜铃，位于主舞台中央前景侧亲近玩家）
    { x: 0.65, z: 1.15, scale: 1.1, isLeader: true, tailHue: 0x86efac, coreHue: 0xfde68a, woolTint: 0xfbf9f3, orbitRing: 0, phase: 0.0 },
    { x: -1.7, z: -0.9, scale: 0.94, isLeader: false, tailHue: 0xbef264, coreHue: 0xfef08a, woolTint: 0xf8f6ef, orbitRing: 0, phase: 0.78 },
    { x: 2.3, z: -0.4, scale: 0.88, isLeader: false, tailHue: 0x6ee7b7, coreHue: 0xfde68a, woolTint: 0xf6f3ea, orbitRing: 0, phase: 1.57 },
    { x: -4.2, z: -1.1, scale: 0.96, isLeader: false, tailHue: 0xd9f99d, coreHue: 0xfef08a, woolTint: 0xfaf7f2, orbitRing: 0, phase: 2.36 },
    { x: 3.4, z: 1.35, scale: 0.84, isLeader: false, tailHue: 0xa7f3d0, coreHue: 0xfde68a, woolTint: 0xf9f6f0, orbitRing: 1, phase: 3.14 },
    { x: -6.9, z: 0.65, scale: 0.92, isLeader: false, tailHue: 0xfde047, coreHue: 0xfef3c7, woolTint: 0xf5f2e9, orbitRing: 1, phase: 3.92 },
    { x: 7.8, z: 0.95, scale: 0.86, isLeader: false, tailHue: 0x99f6e4, coreHue: 0xfef08a, woolTint: 0xfbf9f4, orbitRing: 1, phase: 4.71 },
    { x: -9.4, z: 0.55, scale: 0.9, isLeader: false, tailHue: 0xbef264, coreHue: 0xfde68a, woolTint: 0xf7f4ec, orbitRing: 1, phase: 5.5 },
  ];

  const sheepFlock = sheepConfigs.map((cfg, idx) => {
    const model = createGlowSheep(THREE, tracker, worldTex, {
      scale: cfg.scale,
      isLeader: cfg.isLeader,
      tailHue: cfg.tailHue,
      coreHue: cfg.coreHue,
      woolTint: cfg.woolTint,
      seed: idx + 1,
      sharedWool: sharedWoolAssets,
    });
    model.root.position.set(cfg.x, 0, cfg.z);
    group.add(model.root);
    return {
      model,
      homeX: cfg.x,
      homeZ: cfg.z,
      x: cfg.x,
      z: cfg.z,
      prevX: cfg.x,
      prevZ: cfg.z,
      facing: idx % 2 === 0 ? 0.25 : Math.PI - 0.3,
      wanderAngle: rng() * Math.PI * 2,
      wanderSpeed: 0.28 + rng() * 0.22,
      wanderRadius: cfg.isLeader ? 0.42 : (0.95 + rng() * 0.85),
      orbitPhase: cfg.phase,
      orbitRing: cfg.orbitRing,
      tailHue: cfg.tailHue,
      trailTimer: 0,
      hopTimer: 0,
      happyTimer: 0,
      greetTimer: 0,
    };
  });

  // 4.2 萤尾羊璀璨银河拖尾粒子带（自定义 GLSL Point Shader，环状复用池零分配）
  const trailCapacity = 280;
  const trailPos = new Float32Array(trailCapacity * 3);
  const trailCol = new Float32Array(trailCapacity * 3);
  const trailSize = new Float32Array(trailCapacity);
  const trailAlpha = new Float32Array(trailCapacity);
  const trailAge = new Float32Array(trailCapacity);
  const trailLife = new Float32Array(trailCapacity);
  const trailVy = new Float32Array(trailCapacity);
  for (let i = 0; i < trailCapacity; i++) {
    trailPos[i * 3 + 1] = -99;
    trailLife[i] = 0;
  }
  let trailCursor = 0;

  const trailGeo = tracker.geo(new THREE.BufferGeometry());
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute('aColor', new THREE.BufferAttribute(trailCol, 3));
  trailGeo.setAttribute('aSize', new THREE.BufferAttribute(trailSize, 1));
  trailGeo.setAttribute('aAlpha', new THREE.BufferAttribute(trailAlpha, 1));

  const trailMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = aColor;
        vAlpha = aAlpha;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (190.0 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 5.2);
        float star = max(0.0, 1.0 - abs(p.x) * 8.0) * max(0.0, 1.0 - abs(p.y) * 2.2)
                   + max(0.0, 1.0 - abs(p.y) * 8.0) * max(0.0, 1.0 - abs(p.x) * 2.2);
        float a = (core + star * 0.35) * vAlpha;
        gl_FragColor = vec4(vColor + vec3(0.25) * core, clamp(a, 0.0, 1.0));
      }
    `,
  }));
  const galaxyTrailPoints = new THREE.Points(trailGeo, trailMat);
  galaxyTrailPoints.frustumCulled = false;
  group.add(galaxyTrailPoints);

  function spawnTrailSpark(x, y, z, hex, size, life, vy = 0.22) {
    const idx = trailCursor;
    trailCursor = (trailCursor + 1) % trailCapacity;
    trailPos[idx * 3] = x;
    trailPos[idx * 3 + 1] = y;
    trailPos[idx * 3 + 2] = z;
    tmpColA.setHex(hex);
    trailCol[idx * 3] = tmpColA.r;
    trailCol[idx * 3 + 1] = tmpColA.g;
    trailCol[idx * 3 + 2] = tmpColA.b;
    trailSize[idx] = size;
    trailAlpha[idx] = 1.0;
    trailAge[idx] = 0;
    trailLife[idx] = life;
    trailVy[idx] = vy;
  }

  // 4.3 创意亮点 ① 装置：精雕牧笛木桩 + 3D 倒角黄铜星盘徽章（r=0.17）+ 托架雕花木牧笛与天蓝丝绳（x: -3.2, z: 0.4）
  const flutePostGroup = new THREE.Group();
  flutePostGroup.position.set(-3.2, 0, 0.4);

  // 雕石稳固桩基 + 八角风化橡木桩 + 阶梯木冠与铜顶珠
  const fluteStoneCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.175, 0.13, 8)), dryStoneMat);
  fluteStoneCollar.position.y = 0.065;
  const flutePost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.106, 1.24, 8)), fenceWoodMat);
  flutePost.position.y = 0.65;
  flutePost.castShadow = true;
  const fluteWoodCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.108, 0.075, 8)), fenceWoodMat);
  fluteWoodCap.position.y = 1.29;
  const fluteCapCrown = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.115, 0.09, 8)), fenceWoodMat);
  fluteCapCrown.position.y = 1.37;
  const fluteCapFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), benchBrassMat);
  fluteCapFinial.position.y = 1.44;
  flutePostGroup.add(fluteStoneCollar, flutePost, fluteWoodCap, fluteCapCrown, fluteCapFinial);

  // 精巧 3D 倒角黄铜星盘徽章（半径降至 0.168，深靛底 + 仅星轨掩码微光，彻底告别发白大棒棒糖！）
  const plaquePack = createConstellationPlaqueTexture(THREE, tracker);
  const flutePlaqueBacking = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.176, 0.184, 0.042, 24)),
    fenceWoodMat
  );
  flutePlaqueBacking.rotation.x = Math.PI * 0.5;
  flutePlaqueBacking.position.set(0, 1.04, 0.095);
  const fluteBezel = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.172, 0.020, 10, 28)),
    benchBrassMat
  );
  fluteBezel.position.set(0, 1.04, 0.115);
  const flutePlaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(plaquePack.map ? { map: plaquePack.map } : {}),
    ...(plaquePack.emissiveMap ? { emissiveMap: plaquePack.emissiveMap } : {}),
    color: 0xffffff,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 0.16,
    roughness: 0.44,
    metalness: 0.16,
  }));
  const flutePlaque = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.165, 24)),
    flutePlaqueMat
  );
  flutePlaque.position.set(0, 1.04, 0.118);
  flutePostGroup.add(flutePlaqueBacking, fluteBezel, flutePlaque);

  // 桩前双叉黄铜托架（稳稳承托横置雕花木牧笛）
  [-0.14, 0.14].forEach((hx) => {
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.024, 0.13)), benchBrassMat);
    arm.position.set(hx, 0.77, 0.13);
    const cradle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 12, Math.PI)), benchBrassMat);
    cradle.rotation.z = Math.PI;
    cradle.position.set(hx, 0.79, 0.185);
    flutePostGroup.add(arm, cradle);
  });

  // 可清晰辨认的手工雕花红棕木牧笛 + 6 音孔 + 黄铜笛箍 + 垂落皇家天蓝丝绳穗（零白棒过曝！）
  const fluteBody = new THREE.Group();
  fluteBody.position.set(0.02, 0.785, 0.185);
  fluteBody.rotation.z = -0.10;
  const fluteBodyMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8f5b34,
    emissive: new THREE.Color(0x5c3e1a),
    emissiveIntensity: 0.06,
    roughness: 0.52,
    metalness: 0.06,
  }));
  const fluteTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.025, 0.56, 12)), fluteBodyMat);
  fluteTube.rotation.z = Math.PI * 0.5;
  fluteBody.add(fluteTube);

  // 吹口、尾端与中段黄铜箍环
  [-0.25, -0.08, 0.25].forEach((fx, idx) => {
    const ferrule = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(idx === 2 ? 0.028 : 0.023, idx === 2 ? 0.026 : 0.023, 0.026, 12)),
      benchBrassMat
    );
    ferrule.rotation.z = Math.PI * 0.5;
    ferrule.position.x = fx;
    fluteBody.add(ferrule);
  });
  // 6 枚清晰暗色指孔 + 吹孔
  const holeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e130c, roughness: 0.9 }));
  const holeGeo = tracker.geo(new THREE.CylinderGeometry(0.0065, 0.0065, 0.008, 8));
  [-0.18, -0.02, 0.03, 0.08, 0.13, 0.18, 0.22].forEach((hx) => {
    const hole = new THREE.Mesh(holeGeo, holeMat);
    hole.position.set(hx, 0.020, 0.008);
    hole.rotation.x = 0.35;
    fluteBody.add(hole);
  });
  // 笛尾垂落的皇家天蓝丝绳与流苏穗
  const fluteCordMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.25,
    roughness: 0.42,
  }));
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, -0.01, 0),
    new THREE.Vector3(0.29, -0.10, 0.02),
    new THREE.Vector3(0.26, -0.21, 0.03),
    new THREE.Vector3(0.28, -0.28, 0.02),
  ]);
  const fluteCord = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cordCurve, 10, 0.007, 5, false)), fluteCordMat);
  const fluteTassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.085, 8)), fluteCordMat);
  fluteTassel.position.set(0.28, -0.32, 0.02);
  fluteBody.add(fluteCord, fluteTassel);

  flutePostGroup.add(fluteBody);
  group.add(flutePostGroup);

  // 星河牧羊激活时在草坡低空浮现的 8 字星座光轨线
  const orbitCurvePts = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    orbitCurvePts.push(new THREE.Vector3(Math.sin(a) * 8.4, 0.24, Math.sin(a * 2) * 1.65 - 0.15));
  }
  const orbitLineGeo = tracker.geo(new THREE.BufferGeometry().setFromPoints(orbitCurvePts));
  const orbitLineMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0xbef264,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
  }));
  const constellationOrbitLine = new THREE.Line(orbitLineGeo, orbitLineMat);
  group.add(constellationOrbitLine);

  // 4.4 创意亮点 ② 装置：精雕观星圆石台（双层倒角石砌台基 + 16 块环缘雕石 + 嵌铜星象子午环 + 旋转黄铜浑天仪 + 多层逆旋 GLSL 风之托举光环，x: 5.5, z: -0.6）
  const ridgePlatform = new THREE.Group();
  ridgePlatform.position.set(5.5, 0, -0.6);

  const windStoneTex = createWindSigilStoneTexture(THREE, tracker);
  const windStoneNormRaw = windStoneTex?.image && typeof worldTex?.createNormalFromCanvas === 'function'
    ? worldTex.createNormalFromCanvas(windStoneTex.image, 2.4, { repeat: false })
    : null;
  const windStoneNorm = windStoneNormRaw
    ? cloneTexRepeatSafe(THREE, tracker, windStoneNormRaw, 1, 1)
    : cloneTexRepeatSafe(THREE, tracker, carvedLimestoneSuite.normalMap || pbrPlaster?.normalMap, 2, 2);

  // 下层宽缘嵌入式青石踏步底座
  const daisApron = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(1.94, 2.06, 0.1, 24)),
    dryStoneMat
  );
  daisApron.position.y = 0.04;
  daisApron.receiveShadow = true;

  // 主体雕石鼓台（挂石砌 PBR 法线）
  const daisBase = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(1.64, 1.76, 0.24, 24)),
    carvedLimestoneMat
  );
  daisBase.position.y = 0.12;
  daisBase.receiveShadow = true;

  // 16 块环绕台缘的立体倒角雕石压顶块（彻底摆脱单一光滑圆柱体！）
  const daisCurbGeo = tracker.geo(new THREE.BoxGeometry(0.48, 0.14, 0.24));
  for (let c = 0; c < 16; c++) {
    const ca = (c / 16) * Math.PI * 2;
    const curb = new THREE.Mesh(daisCurbGeo, c % 2 === 0 ? carvedLimestoneMat : dryStoneMat);
    curb.position.set(Math.cos(ca) * 1.66, 0.19, Math.sin(ca) * 1.66);
    curb.rotation.y = -ca + Math.PI * 0.5;
    curb.receiveShadow = true;
    ridgePlatform.add(curb);
  }

  // 台面雕刻风神星盘石面（同步挂载漫反射 + 自发光 + 刻痕 Sobel 法线）
  const daisTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: windStoneTex,
    emissiveMap: windStoneTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.28,
    roughness: 0.42,
    metalness: 0.08,
    ...(windStoneNorm ? { normalMap: windStoneNorm, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
  }));
  const daisTop = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(1.56, 32)),
    daisTopMat
  );
  daisTop.rotation.x = -Math.PI * 0.5;
  daisTop.position.y = 0.245;

  // 嵌于观星石台台面的鎏金黄铜天球刻度圈与八方位星芒指针
  const brassMeridianOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.54, 0.026, 8, 36)), benchBrassMat);
  brassMeridianOuter.rotation.x = Math.PI * 0.5;
  brassMeridianOuter.position.y = 0.252;
  const brassMeridianInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.018, 8, 32)), benchBrassMat);
  brassMeridianInner.rotation.x = Math.PI * 0.5;
  brassMeridianInner.position.y = 0.252;
  ridgePlatform.add(daisApron, daisBase, daisTop, brassMeridianOuter, brassMeridianInner);

  for (let p = 0; p < 8; p++) {
    const pa = (p / 8) * Math.PI * 2;
    const ptr = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.22, 4)), benchBrassMat);
    ptr.position.set(Math.cos(pa) * 1.38, 0.256, Math.sin(pa) * 1.38);
    ptr.rotation.x = Math.PI * 0.5;
    ptr.rotation.z = pa - Math.PI * 0.5;
    ridgePlatform.add(ptr);
  }

  // 观星台东北缘精致矮石柱 + 缓慢旋转的黄铜观星浑天仪（紧贴外侧不挡玩家站立中央与夜空！）
  const astroPlinth = new THREE.Group();
  astroPlinth.position.set(1.36, 0.24, -0.84);
  const astroBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.19, 0.42, 8)), carvedLimestoneMat);
  astroBase.position.y = 0.21;
  const astroStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.042, 0.22, 8)), benchBrassMat);
  astroStem.position.y = 0.48;
  const armillaryPivot = new THREE.Group();
  armillaryPivot.position.y = 0.68;
  const armRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.2, 0.015, 8, 24)), benchBrassMat);
  const armRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.012, 8, 22)), benchBrassMat);
  armRingB.rotation.y = Math.PI * 0.5;
  const armRingC = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.01, 6, 18)), benchBrassMat);
  armRingC.rotation.x = 0.65;
  const armCoreStar = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.042, 0)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 1.35,
      roughness: 0.18,
    }))
  );
  armillaryPivot.add(armRingA, armRingB, armRingC, armCoreStar);
  astroPlinth.add(astroBase, astroStem, armillaryPivot);
  ridgePlatform.add(astroPlinth);
  armillaryRings.push({ pivot: armillaryPivot, ringA: armRingA, ringB: armRingB, ringC: armRingC });

  // 观星石台边缘 3 根雕花铜尖风向燕尾丝绸飘旗（锚点死锁杆头 x=0，GLSL 柔波舒展 + 皇家蓝银渐变，彻底告别僵硬白纸片道闸！）
  const swallowtailGeo = tracker.geo((() => {
    const segX = 16;
    const segY = 3;
    const len = 0.86;
    const hoistH = 0.18;
    const posArr = [];
    const uvArr = [];
    const idxArr = [];
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const x = u * len;
      // 优雅收窄燕尾轮廓，末端形成双叉柔尾
      const halfH = hoistH * 0.5 * (1.0 - u * 0.52);
      for (let iy = 0; iy <= segY; iy++) {
        const v = iy / segY;
        const centered = v * 2.0 - 1.0; // -1 .. +1
        // 末端中央内凹形成燕尾分叉（仅 u > 0.72 渐显）
        const notchFactor = Math.max(0, (u - 0.72) / 0.28);
        const notchPull = (1.0 - Math.abs(centered)) * notchFactor * 0.16;
        posArr.push(x - notchPull, centered * halfH, 0);
        uvArr.push(u, v);
      }
    }
    const stride = segY + 1;
    for (let ix = 0; ix < segX; ix++) {
      for (let iy = 0; iy < segY; iy++) {
        const a = ix * stride + iy;
        const b = (ix + 1) * stride + iy;
        const c = (ix + 1) * stride + (iy + 1);
        const d = ix * stride + (iy + 1);
        idxArr.push(a, b, c, a, c, d);
      }
    }
    const gFlag = new THREE.BufferGeometry();
    gFlag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posArr), 3));
    gFlag.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvArr), 2));
    gFlag.setIndex(idxArr);
    gFlag.computeVertexNormals();
    return gFlag;
  })());

  for (let i = 0; i < 3; i++) {
    const ang = -Math.PI * 0.82 + i * (Math.PI * 0.30);
    const px = Math.cos(ang) * 1.56;
    const pz = Math.sin(ang) * 1.56;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.034, 1.24, 8)), fenceWoodMat);
    pole.position.set(px, 0.74, pz);
    const poleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.008, 6, 12)), benchBrassMat);
    poleRing.rotation.x = Math.PI * 0.5;
    poleRing.position.set(px, 1.24, pz);
    const poleCap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), benchBrassMat);
    poleCap.position.set(px, 1.38, pz);

    const pennantMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uWind: { value: 0.35 },
        uUpdraft: { value: 0 },
        uPhase: { value: i * 1.85 },
        uColHoist: { value: new THREE.Color(0x1658eb) },
        uColMid: { value: new THREE.Color(0x60a5fa) },
        uColTip: { value: new THREE.Color(0xe0f2fe) },
        uColTrim: { value: new THREE.Color(0xe8c776) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uWind;
        uniform float uUpdraft;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          // 严格锁死旗杆端 x=0 零偏移，沿旗身柔和展开丝绸波浪
          float pin = uv.x * uv.x;
          float spd = 3.2 + uWind * 3.8 + uUpdraft * 3.5;
          float waveZ = sin(uv.x * 7.5 - uTime * spd + uPhase) * (0.065 + uWind * 0.075)
                      + cos(uv.x * 13.5 - uTime * (spd * 1.35) + uPhase * 1.4) * 0.022;
          float liftY = sin(uv.x * 5.2 - uTime * (spd * 0.7) + uPhase) * 0.032 + uUpdraft * 0.18 * uv.x;
          float droopY = -0.045 * (1.0 - min(1.0, uWind * 0.8 + uUpdraft)) * uv.x * uv.x;
          p.z += waveZ * pin;
          p.y += (liftY + droopY) * uv.x;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColHoist;
        uniform vec3 uColMid;
        uniform vec3 uColTip;
        uniform vec3 uColTrim;
        varying vec2 vUv;
        void main() {
          vec3 col = mix(uColHoist, uColMid, smoothstep(0.05, 0.58, vUv.x));
          col = mix(col, uColTip, smoothstep(0.55, 0.96, vUv.x));
          // 上下细腻香槟金滚边
          float edgeBorder = smoothstep(0.11, 0.02, vUv.y) + smoothstep(0.89, 0.98, vUv.y);
          col = mix(col, uColTrim, clamp(edgeBorder, 0.0, 1.0) * 0.75);
          // 轻盈丝绸半透明渐隐
          float alpha = mix(0.88, 0.62, vUv.x);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));

    const rib = new THREE.Mesh(swallowtailGeo, pennantMat);
    // 严格以旗杆中心为旋转锚点（x=0 紧扣铜环），绝不悬浮脱离！
    rib.position.set(px, 1.24, pz);
    rib.rotation.y = 0.25 + i * 0.14;
    ridgePlatform.add(pole, poleRing, poleCap, rib);
    windRibbons.push({ mesh: rib, mat: pennantMat, baseYaw: 0.25 + i * 0.14, phase: i * 1.85 });
  }

  // 自定义 GLSL 多层逆向旋转「风之托举流光阵」
  const makeWindRing = (radius, speed, colA, colB, yOff) => {
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPower: { value: 0.14 },
        uSpeed: { value: speed },
        uColA: { value: new THREE.Color(colA) },
        uColB: { value: new THREE.Color(colB) },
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
        uniform float uSpeed;
        uniform vec3 uColA;
        uniform vec3 uColB;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0 || r < 0.22) discard;
          float ang = atan(p.y, p.x);
          float swirl = sin(ang * 6.0 + uTime * uSpeed - r * 7.5) * 0.5 + 0.5;
          float outerRing = smoothstep(0.08, 0.0, abs(r - 0.86));
          float innerRing = smoothstep(0.06, 0.0, abs(r - 0.54));
          float arcs = smoothstep(0.38, 0.92, swirl) * smoothstep(0.24, 0.45, r) * smoothstep(1.0, 0.72, r);
          float alpha = (outerRing * 0.95 + innerRing * 0.75 + arcs * 0.65) * uPower;
          vec3 col = mix(uColA, uColB, swirl);
          gl_FragColor = vec4(col * (1.2 + uPower * 0.7), clamp(alpha, 0.0, 0.95));
        }
      `,
    }));
    const ringMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(radius * 2, radius * 2)), mat);
    ringMesh.rotation.x = -Math.PI * 0.5;
    ringMesh.position.y = yOff;
    ridgePlatform.add(ringMesh);
    return { mesh: ringMesh, mat };
  };

  const windRings = [
    makeWindRing(2.15, 2.8, 0x38bdf8, 0xe0f2fe, 0.28),
    makeWindRing(2.95, -2.1, 0x67e8f9, 0xfef08a, 0.62),
    makeWindRing(1.65, 4.2, 0x93c5fd, 0xffffff, 1.18),
  ];

  // 双层冲天青金体积风柱（使用 H.createVolumetricShaft）
  const updraftOuter = H.createVolumetricShaft(tracker, {
    topR: 2.35,
    botR: 1.55,
    height: 17.0,
    color: 0x7dd3fc,
    opacity: 0.0,
  });
  updraftOuter.mesh.position.y = 8.6;
  const updraftCore = H.createVolumetricShaft(tracker, {
    topR: 1.15,
    botR: 0.75,
    height: 18.5,
    color: 0xfef9c3,
    opacity: 0.0,
  });
  updraftCore.mesh.position.y = 9.3;
  ridgePlatform.add(updraftOuter.mesh, updraftCore.mesh);

  // 螺旋升腾荧光花瓣与星辉粒子（240 枚）
  const spiralCount = 240;
  const spPos = new Float32Array(spiralCount * 3);
  const spCol = new Float32Array(spiralCount * 3);
  const spMeta = [];
  for (let i = 0; i < spiralCount; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 0.6 + rng() * 2.1;
    const h = rng() * 14.0;
    spPos[i * 3] = Math.cos(ang) * rad;
    spPos[i * 3 + 1] = h;
    spPos[i * 3 + 2] = Math.sin(ang) * rad;
    const colHex = i % 3 === 0 ? 0xfef08a : i % 3 === 1 ? 0x7dd3fc : 0xfbcfe8;
    tmpColA.setHex(colHex);
    spCol[i * 3] = tmpColA.r;
    spCol[i * 3 + 1] = tmpColA.g;
    spCol[i * 3 + 2] = tmpColA.b;
    spMeta.push({ ang, rad, h, spd: 2.4 + rng() * 3.8, turn: (i % 2 === 0 ? 1 : -1) * (1.8 + rng() * 1.8) });
  }
  const spGeo = tracker.geo(new THREE.BufferGeometry());
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute('color', new THREE.BufferAttribute(spCol, 3));
  const spMat = tracker.mat(new THREE.PointsMaterial({
    size: 0.36,
    map: worldTex.glowDisc(),
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const updraftParticles = new THREE.Points(spGeo, spMat);
  ridgePlatform.add(updraftParticles);

  const updraftLight = new THREE.PointLight(0x7dd3fc, 0.4, 15, 1.5);
  updraftLight.position.set(0, 2.6, 0);
  ridgePlatform.add(updraftLight);
  group.add(ridgePlatform);

  // 4.5 微交互 ④ 装置：山脊风车牵引绞盘木桩 + 远连缆索 + 风翼星尘瀑布池（x: 11.2, z: -1.4）
  const winchGroup = new THREE.Group();
  winchGroup.position.set(11.2, 0, -1.4);
  const wFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 1.15, 0.14)), fenceWoodMat);
  wFrameL.position.set(-0.42, 0.58, 0);
  const wFrameR = wFrameL.clone();
  wFrameR.position.x = 0.42;
  const winchDrum = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.84, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8f6b47, roughness: 0.85 }))
  );
  winchDrum.rotation.z = Math.PI * 0.5;
  winchDrum.position.y = 0.82;
  const crankArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.42, 0.08)), fenceWoodMat);
  crankArm.position.set(0.52, 0.96, 0);
  winchGroup.add(wFrameL, wFrameR, winchDrum, crankArm);
  group.add(winchGroup);

  // V3 精修：彻底消除从风车斜拉向右下角横穿半个屏幕的细黑斜线！
  // 改为绞盘滚筒缠绕麻绳 + 紧贴绞盘旁的低矮短系缆锚柱（短绳仅在 0.85m 范围内自然垂弧系固，并由风脉石导槽传力）
  const winchRopeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7a624a, roughness: 0.92 }));
  const winchCoilGeo = tracker.geo(new THREE.TorusGeometry(0.195, 0.024, 6, 16));
  for (let c = -2; c <= 2; c++) {
    const coil = new THREE.Mesh(winchCoilGeo, winchRopeMat);
    coil.rotation.y = Math.PI * 0.5;
    coil.position.set(c * 0.09, 0.82, 0);
    winchGroup.add(coil);
  }
  const winchBollard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, 0.62, 8)), fenceWoodMat);
  winchBollard.position.set(0, 0.28, -0.82);
  const winchBollardRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.022, 6, 12)), winchRopeMat);
  winchBollardRing.rotation.x = Math.PI * 0.5;
  winchBollardRing.position.set(0, 0.44, -0.82);
  const winchStoneGuide = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.46, 0.12, 0.52)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4c5d72, roughness: 0.88 }))
  );
  winchStoneGuide.position.set(0, 0.04, -0.82);
  const shortWinchRopeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.82, -0.14),
    new THREE.Vector3(0, 0.52, -0.48),
    new THREE.Vector3(0, 0.44, -0.82),
  ]);
  const cableRope = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(shortWinchRopeCurve, 12, 0.024, 6, false)),
    winchRopeMat
  );
  winchGroup.add(winchBollard, winchBollardRing, winchStoneGuide, cableRope);

  // 风车叶尖喷洒星尘瀑布粒子池（180 粒）
  const millDustCap = 180;
  const mdPos = new Float32Array(millDustCap * 3);
  const mdVel = new Float32Array(millDustCap * 3);
  const mdLife = new Float32Array(millDustCap);
  for (let i = 0; i < millDustCap; i++) mdPos[i * 3 + 1] = -99;
  let mdCursor = 0;
  const mdGeo = tracker.geo(new THREE.BufferGeometry());
  mdGeo.setAttribute('position', new THREE.BufferAttribute(mdPos, 3));
  const mdMat = tracker.mat(new THREE.PointsMaterial({
    size: 0.48,
    color: 0xfef08a,
    map: worldTex.glowDisc(),
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const millDustPoints = new THREE.Points(mdGeo, mdMat);
  millDustPoints.frustumCulled = false;
  group.add(millDustPoints);

  function spawnMillSpark(wx, wy, wz, speedMult) {
    const idx = mdCursor;
    mdCursor = (mdCursor + 1) % millDustCap;
    mdPos[idx * 3] = wx;
    mdPos[idx * 3 + 1] = wy;
    mdPos[idx * 3 + 2] = wz;
    mdVel[idx * 3] = (-0.75 - rng() * 1.45) * speedMult;
    mdVel[idx * 3 + 1] = (-0.25 + (rng() - 0.5) * 0.9) * speedMult;
    mdVel[idx * 3 + 2] = (0.35 + rng() * 0.85) * speedMult;
    mdLife[idx] = 2.1 + rng() * 1.4;
  }

  // 4.6 微交互 ⑤ 装置：星尘浅溪西岸发光鹅卵石堆 + 可视化抛石飞轨（x: -8.2, z: -1.4）
  const pebblePileGroup = new THREE.Group();
  pebblePileGroup.position.set(-8.2, 0, -1.4);
  const glowPebbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 1.4,
    roughness: 0.22,
  }));
  for (let i = 0; i < 6; i++) {
    const gp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 8, 8)), glowPebbleMat);
    gp.scale.set(1.25, 0.55, 1.0);
    gp.position.set((i % 3 - 1) * 0.22, 0.06 + Math.floor(i / 3) * 0.09, (Math.floor(i / 3) - 0.5) * 0.2);
    pebblePileGroup.add(gp);
  }
  group.add(pebblePileGroup);

  // 飞行的发光鹅卵石动画实体
  const flyingPebble = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.12, 8, 8)), glowPebbleMat);
  flyingPebble.visible = false;
  group.add(flyingPebble);

  /* --------------------------------------------------------------------------
   * 交互状态机与 5 处微交互注册（全部配有 H.createFloorMarker 地面微交互光环）
   * -------------------------------------------------------------------------- */
  let galaxyHerdingTimer = 0;   // 创意亮点 ① 剩余秒数（12s）
  let windUpdraftTimer = 0;     // 创意亮点 ② 剩余秒数（11s）
  let windmillBoostTimer = 0;   // 风车加速剩余秒数（9s）
  let millSpinSpeed = 0.46;
  let millSparkAccum = 0;
  let petCount = 0;
  let pebbleFlight = { active: false, t: 0, targetX: -7.2, targetZ: -4.8 };

  const addMicroMarker = (x, z, color) => {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.65, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    microMarkers.push(mk);
  };

  addMicroMarker(-3.2, 0.4, 0xbef264);
  addMicroMarker(5.5, -0.6, 0x7dd3fc);
  addMicroMarker(0.65, 1.15, 0xfef08a);
  addMicroMarker(11.2, -1.4, 0xfde68a);
  addMicroMarker(-8.2, -1.4, 0x93c5fd);

  const leaderPetLines = [
    '你俯身轻轻揉了揉领头萤尾羊软乎乎的头顶，天蓝丝带下的小铜铃叮当作响，蓬松的暖意驱散了夜风微寒。',
    '「咩呜——♪」领头小羊欢快地原地转着圈蹦起，暖金萤尾轻轻蹭过你的裙角，溪面也随之荡起一圈星纹。',
    '希尔维亚轻笑低语：「如果以后能一直这样，吹着春夜的微风看萤尾羊在星海下奔跑，那可真是太悠闲了呢。」',
  ];

  const interactables = [
    {
      id: 'shepherd_flute',
      label: '吹响牧笛 · 星河牧羊',
      prompt: '按 [E] 吹响木牧笛 · 唤起萤尾羊星座奔跑',
      x: -3.2,
      z: 0.4,
      radius: 2.2,
      onInteract(actCtx) {
        galaxyHerdingTimer = 12.0;
        sheepFlock.forEach((sh) => {
          sh.hopTimer = 0.65;
        });
        actCtx.playSfx('magic');
        actCtx.playSfx('chime');
        actCtx.triggerAtmospherePulse({ color: 0x86efac, intensity: 6.8, x: -3.2, y: 3.6, z: 0.4 });
        actCtx.notify(
          '清越的牧笛声掠过星夜草坡！八只萤尾羊欢快跃起，沿着双环星轨奔跑，在草甸间绘出一道流动的翠金银河——',
          4600
        );
      },
    },
    {
      id: 'wind_updraft_ridge',
      label: '迎风石台 · 乘风飞翔',
      prompt: '按 [E] 展开风之托举流光 · 乘风飞跃星夜',
      x: 5.5,
      z: -0.6,
      radius: 2.2,
      onInteract(actCtx) {
        windUpdraftTimer = 11.0;
        actCtx.playSfx('wind');
        actCtx.playSfx('chime');
        actCtx.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 7.4, x: 5.5, y: 4.8, z: -0.6 });
        actCtx.notify(
          '温柔而磅礴的春夜气流自足底盘旋升腾！青银风纹光环层层展开，星瓣与风柱托起裙摆，仿佛下一瞬便能乘风飞入星海——',
          4800
        );
      },
    },
    {
      id: 'pet_leader_sheep',
      label: '轻抚领头萤尾羊',
      prompt: '按 [E] 俯身轻抚戴蓝丝带的领头萤尾羊',
      x: 0.65,
      z: 1.15,
      radius: 2.15,
      onInteract(actCtx) {
        const leader = sheepFlock[0];
        leader.happyTimer = 2.4;
        leader.hopTimer = 0.85;
        // 周围绽放暖金爱心星辉粒子
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(a), 3) * 0.045;
          const hy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.04;
          spawnTrailSpark(leader.x + hx, 1.35 + hy, leader.z, i % 2 === 0 ? 0xfef08a : 0xf9a8d4, 0.58, 1.85, 0.48);
        }
        starStream.triggerRipple(0.51, 0.44);
        actCtx.playSfx('chime');
        actCtx.playSfx('cat');
        actCtx.triggerAtmospherePulse({ color: 0xfef08a, intensity: 5.2, x: leader.x, y: 2.0, z: leader.z });
        const msg = leaderPetLines[petCount % leaderPetLines.length];
        petCount++;
        actCtx.notify(msg, 4400);
      },
    },
    {
      id: 'spin_ridge_windmill',
      label: '拉动风车绞盘 · 卷起星尘',
      prompt: '按 [E] 拉动绞盘 · 启动山脊古老木风车',
      x: 11.2,
      z: -1.4,
      radius: 2.1,
      onInteract(actCtx) {
        windmillBoostTimer = 9.0;
        actCtx.playSfx('wood');
        actCtx.playSfx('wind');
        actCtx.triggerAtmospherePulse({ color: 0xfde68a, intensity: 6.2, x: 9.5, y: 6.8, z: -8.5 });
        actCtx.notify(
          '咯吱作响的木绞盘松开风帆制动，山脊古老木风车迎着夜风加速转动，四叶帆翼向整座山谷洒下漫天璀璨星尘！',
          4400
        );
      },
    },
    {
      id: 'toss_star_pebble',
      label: '向星尘浅溪投石许愿',
      prompt: '按 [E] 拾起发光鹅卵石 · 投入星尘浅溪',
      x: -8.2,
      z: -1.4,
      radius: 2.0,
      onInteract(actCtx) {
        pebbleFlight.active = true;
        pebbleFlight.t = 0;
        pebbleFlight.targetX = -7.8 + (Math.random() - 0.5) * 2.6;
        pebbleFlight.targetZ = -4.6 + (Math.random() - 0.5) * 1.1;
        actCtx.playSfx('water');
        actCtx.playSfx('crystal');
        actCtx.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.8, x: -7.8, y: 1.4, z: -4.4 });
        actCtx.notify(
          '发光鹅卵石划出轻盈银弧坠入浅溪，水面顿时荡开层层倒映银河的星光涟漪。',
          3800
        );
      },
    },
  ];

  /* --------------------------------------------------------------------------
   * 实时动态更新循环（零 GC 分配、dt 防护、昼夜天气与双创意高潮全联动）
   * -------------------------------------------------------------------------- */
  function update(dt, elapsed, env) {
    const step = Math.min(Math.max(dt || 0.016, 0.0001), 0.06);
    const nightF = env.nightFactor ?? 1.0;
    const duskF = env.duskFactor ?? 0.0;
    const flash = env.lightningFlash || 0;
    const baseWind = env.windStrength || 0.25;
    const px = env.playerX ?? 0;
    const pz = env.playerZ ?? 0;

    // 交互计时器衰减
    if (galaxyHerdingTimer > 0) galaxyHerdingTimer = Math.max(0, galaxyHerdingTimer - step);
    if (windUpdraftTimer > 0) windUpdraftTimer = Math.max(0, windUpdraftTimer - step);
    if (windmillBoostTimer > 0) windmillBoostTimer = Math.max(0, windmillBoostTimer - step);

    const herdingFactor = Math.min(1, galaxyHerdingTimer / 1.4);
    const updraftFactor = Math.min(1, windUpdraftTimer / 1.2);
    const millBoostFactor = Math.min(1, windmillBoostTimer / 1.5);
    const totalWind = baseWind + millBoostFactor * 0.95 + updraftFactor * 1.1;

    // 1. 更新权威出口与 5 处微交互地面光环
    for (let i = 0; i < markers.length; i++) markers[i].update(elapsed);
    for (let i = 0; i < microMarkers.length; i++) microMarkers[i].update(elapsed + i * 0.6);

    // 2. 更新石灯、浅溪、野花草甸、树木与远坡丘陵 Shader
    for (let i = 0; i < lanterns.length; i++) lanterns[i].update(elapsed, env);
    starStream.update(elapsed, env);

    // 驱动草甸 GPU Gerstner 柔风浪（严禁整体倾斜 meadow.group 导致边沿草根浮空！）
    if (typeof meadow.update === 'function') meadow.update(elapsed, env);
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      if (typeof tr.update === 'function') tr.update(elapsed, env);
      const sway = 0.015 + totalWind * 0.036;
      tr.group.rotation.z = Math.sin(elapsed * (1.35 + totalWind * 1.8) + i * 1.7) * sway * 0.38;
    }

    // 萤光蒲公英随风摇曳与克制微光呼吸
    for (let i = 0; i < starFlowers.length; i++) {
      const sf = starFlowers[i];
      sf.group.rotation.z = Math.sin(elapsed * (2.2 + totalWind * 2.8) + sf.phase + sf.baseX * 0.25) * (0.06 + totalWind * 0.11);
      sf.bulbMat.emissiveIntensity = (0.28 + nightF * 0.18 + herdingFactor * 0.45) * (0.90 + 0.12 * Math.sin(elapsed * 3.1 + sf.phase));
    }

    hillMat.uniforms.uTime.value = elapsed;
    hillMat.uniforms.uWind.value = totalWind;
    hillMat.uniforms.uNight.value = nightF;
    hillMat.uniforms.uDusk.value = duskF;
    hillMat.uniforms.uFlash.value = flash;
    hillMat.uniforms.uStarBoost.value = Math.max(herdingFactor, updraftFactor * 0.8);

    // 三重连绵阿尔卑斯星夜山脉剪影同步大气透视、昼/暮/夜与星河增亮
    const mtnStarBoost = Math.max(herdingFactor, updraftFactor * 0.85);
    for (let i = 0; i < alpineMountainLayers.length; i++) {
      const mU = alpineMountainLayers[i].mat.uniforms;
      mU.uTime.value = elapsed;
      mU.uNight.value = nightF;
      mU.uDusk.value = duskF;
      mU.uFlash.value = flash;
      mU.uStarBoost.value = mtnStarBoost;
    }

    // 观星台黄铜浑天仪星环缓缓运转（起风或星河奔跑时加速流转）
    const astroRate = 0.45 + updraftFactor * 2.2 + herdingFactor * 1.2;
    for (let i = 0; i < armillaryRings.length; i++) {
      const ar = armillaryRings[i];
      ar.pivot.rotation.y += step * astroRate * 0.6;
      ar.ringA.rotation.x = Math.sin(elapsed * 0.7) * 0.35;
      ar.ringB.rotation.z += step * astroRate;
      ar.ringC.rotation.y -= step * astroRate * 1.35;
    }

    for (let i = 0; i < windChimes.length; i++) {
      const wc = windChimes[i];
      wc.pivot.rotation.z = Math.sin(elapsed * (2.6 + totalWind * 3.8) + wc.phase) * (0.12 + totalWind * 0.24);
      wc.pivot.rotation.x = Math.cos(elapsed * 2.1 + wc.phase) * (0.06 + totalWind * 0.12);
    }
    chimeBellMat.emissiveIntensity = 0.25 + nightF * 0.5 + (herdingFactor + updraftFactor) * 0.65;

    // 3. 双层极光星河织带天幕随昼夜与创意高潮动态呼吸
    const skyBoost = herdingFactor * 0.95 + updraftFactor * 0.85;
    const baseMilkyOp = Math.max(0.08, nightF * 0.78 + duskF * 0.36);
    milkyWayMain.mat.uniforms.uTime.value = elapsed;
    milkyWayMain.mat.uniforms.uOpacity.value = baseMilkyOp;
    milkyWayMain.mat.uniforms.uBoost.value = skyBoost;
    milkyWayUpper.mat.uniforms.uTime.value = elapsed * 1.18;
    milkyWayUpper.mat.uniforms.uOpacity.value = baseMilkyOp * 0.85;
    milkyWayUpper.mat.uniforms.uBoost.value = skyBoost;
    skyStarMat.opacity = Math.min(0.95, (0.06 + nightF * 0.78 + duskF * 0.34 + skyBoost * 0.25) * (0.9 + 0.1 * Math.sin(elapsed * 2.2)));

    // 3.1b 春夜流星划空（创意高潮期间频率倍增为星夜流星雨）
    const meteorRate = 1.0 + skyBoost * 4.5;
    for (let i = 0; i < meteors.length; i++) {
      const mt = meteors[i];
      if (!mt.active) {
        mt.cooldown -= step * meteorRate;
        if (mt.cooldown <= 0 && (nightF > 0.25 || duskF > 0.3 || skyBoost > 0.15)) {
          mt.active = true;
          mt.age = 0;
          mt.life = 0.75 + Math.random() * 0.55;
          mt.vx = -13.0 - Math.random() * 9.0;
          mt.vy = -4.2 - Math.random() * 3.4;
          mt.mesh.position.set(10 + Math.random() * 20, 13.5 + Math.random() * 8.5, -26 - Math.random() * 6);
        }
      } else {
        mt.age += step;
        const p = mt.age / mt.life;
        if (p >= 1.0) {
          mt.active = false;
          mt.mat.opacity = 0;
          mt.mesh.position.y = -50;
          mt.cooldown = 2.8 + Math.random() * 5.2;
        } else {
          mt.mesh.position.x += mt.vx * step;
          mt.mesh.position.y += mt.vy * step;
          mt.mat.opacity = Math.sin(p * Math.PI) * (0.45 + nightF * 0.55);
        }
      }
    }

    // 4. 漫天春夜萤火虫与溪面星尘流淌
    const ffAttr = ffGeo.attributes.position;
    for (let i = 0; i < fireflyCount; i++) {
      const fd = ffData[i];
      const windDrift = Math.sin(elapsed * 0.4 + fd.phase) * totalWind * 0.9;
      ffAttr.setXYZ(
        i,
        fd.bx + Math.sin(elapsed * fd.spd + fd.phase) * fd.ampX + windDrift,
        fd.by + Math.cos(elapsed * fd.spd * 1.3 + fd.phase) * fd.ampY + updraftFactor * 0.65,
        fd.bz + Math.sin(elapsed * fd.spd * 0.7 + fd.phase * 1.5) * 0.75
      );
    }
    ffAttr.needsUpdate = true;
    ffMat.opacity = Math.min(1.0, (0.28 + nightF * 0.68 + duskF * 0.25 + herdingFactor * 0.25));

    const ssAttr = ssGeo.attributes.position;
    for (let i = 0; i < streamStarCount; i++) {
      let sx = ssAttr.getX(i) - ssSpeed[i] * step * (1.0 + millBoostFactor * 0.8);
      if (sx < -22.5) sx = 22.5;
      ssAttr.setX(i, sx);
      ssAttr.setY(i, -0.17 + Math.sin(elapsed * 2.6 + ssPhase[i]) * 0.025);
    }
    ssAttr.needsUpdate = true;

    // 5. 山脊古老木风车旋转 + 绞盘摇动 + 叶尖星尘瀑布
    const targetMillSpeed = 0.46 + baseWind * 0.55 + millBoostFactor * 2.25 + updraftFactor * 0.6;
    millSpinSpeed += (targetMillSpeed - millSpinSpeed) * (1 - Math.exp(-step * 2.8));
    windmill.rotorPivot.rotation.z -= millSpinSpeed * step;
    winchDrum.rotation.x += millBoostFactor * 4.5 * step;
    crankArm.rotation.x = winchDrum.rotation.x;

    const winGlow = 0.45 + nightF * 1.35 + duskF * 0.75 + millBoostFactor * 0.5;
    windmill.winMat.emissiveIntensity = winGlow;
    windmill.warmLight.intensity = winGlow * 1.9;
    windmill.tipGlowMat.opacity = 0.45 + nightF * 0.4 + millBoostFactor * 0.35;

    // 叶尖按频率洒落旋转星尘
    windmill.group.updateMatrixWorld(true);
    millSparkAccum += step * (7 + millBoostFactor * 42);
    while (millSparkAccum >= 1.0) {
      millSparkAccum -= 1.0;
      const tip = windmill.tipAnchors[Math.floor(Math.random() * 4)];
      tip.getWorldPosition(tmpVecA);
      spawnMillSpark(tmpVecA.x, tmpVecA.y, tmpVecA.z, 1.0 + millBoostFactor * 1.6);
    }
    const mdAttr = mdGeo.attributes.position;
    for (let i = 0; i < millDustCap; i++) {
      if (mdLife[i] > 0) {
        mdLife[i] -= step;
        mdPos[i * 3] += mdVel[i * 3] * step;
        mdPos[i * 3 + 1] += mdVel[i * 3 + 1] * step;
        mdPos[i * 3 + 2] += mdVel[i * 3 + 2] * step;
        mdVel[i * 3 + 1] -= 0.16 * step;
        if (mdLife[i] <= 0) mdPos[i * 3 + 1] = -99;
      }
    }
    mdAttr.needsUpdate = true;

    // 6. 创意亮点 ① · 8 只 3D 萤尾羊行为（悠闲漫步 / 双环星座银河奔跑 / 靠近呼应 / 轻抚欢跃）
    orbitLineMat.opacity = herdingFactor * (0.36 + 0.14 * Math.sin(elapsed * 4.2));
    constellationOrbitLine.visible = orbitLineMat.opacity > 0.015;
    flutePlaqueMat.emissiveIntensity = 0.10 + nightF * 0.08 + herdingFactor * 0.72;
    fluteBodyMat.emissiveIntensity = 0.04 + herdingFactor * 0.48;
    fluteBody.rotation.z = -0.10 + Math.sin(elapsed * (herdingFactor > 0 ? 7.5 : 1.8)) * (0.015 + herdingFactor * 0.09);
    for (let i = 0; i < sheepFlock.length; i++) {
      const sh = sheepFlock[i];
      const m = sh.model;
      sh.prevX = sh.x;
      sh.prevZ = sh.z;

      if (sh.hopTimer > 0) sh.hopTimer = Math.max(0, sh.hopTimer - step);
      if (sh.happyTimer > 0) sh.happyTimer = Math.max(0, sh.happyTimer - step);

      let targetX = sh.homeX;
      let targetZ = sh.homeZ;
      let moveBlend = 2.6;

      if (galaxyHerdingTimer > 0) {
        // 双环星轨 / 8 字星座路径加速奔跑！
        sh.orbitPhase += step * (1.28 + (sh.orbitRing === 0 ? 0.12 : -0.06));
        const a = sh.orbitPhase;
        if (sh.orbitRing === 0) {
          targetX = Math.sin(a) * 8.4;
          targetZ = Math.sin(a * 2.0) * 1.65 - 0.15;
        } else {
          targetX = Math.sin(a + 0.45) * 10.6;
          targetZ = Math.cos(a) * 1.95 - 0.2;
        }
        moveBlend = 5.4;
      } else {
        // 平时温柔悠闲草坡漫步（领头羊留在靠近交互光环的温柔区）
        sh.wanderAngle += step * sh.wanderSpeed;
        targetX = sh.homeX + Math.cos(sh.wanderAngle) * sh.wanderRadius;
        targetZ = sh.homeZ + Math.sin(sh.wanderAngle * 0.72) * (sh.wanderRadius * 0.48);
      }

      sh.x += (targetX - sh.x) * (1 - Math.exp(-step * moveBlend));
      sh.z += (targetZ - sh.z) * (1 - Math.exp(-step * moveBlend));

      const vx = (sh.x - sh.prevX) / step;
      const vz = (sh.z - sh.prevZ) / step;
      const speed = Math.hypot(vx, vz);

      // 检测玩家是否靠近小羊，产生亲切呼应与偏头动作
      const distPlayer = Math.hypot(px - sh.x, pz - sh.z);
      const nearPlayer = distPlayer < 3.8;
      if (nearPlayer && sh.greetTimer <= 0 && !sh.isLeader) {
        sh.greetTimer = 3.2;
        sh.hopTimer = 0.45;
      }
      if (sh.greetTimer > 0) sh.greetTimer = Math.max(0, sh.greetTimer - step);

      // 朝向更新（领头羊被抚摸欢跃时优雅旋转一圈）
      if (sh.happyTimer > 0) {
        sh.facing += step * 5.2;
      } else if (nearPlayer && speed < 1.2) {
        const toPlayer = Math.atan2(-(pz - sh.z), px - sh.x);
        const diff = Math.atan2(Math.sin(toPlayer - sh.facing), Math.cos(toPlayer - sh.facing));
        sh.facing += diff * (1 - Math.exp(-step * 5.0));
      } else if (speed > 0.08) {
        const moveAng = Math.atan2(-vz, vx);
        const diff = Math.atan2(Math.sin(moveAng - sh.facing), Math.cos(moveAng - sh.facing));
        sh.facing += diff * (1 - Math.exp(-step * 7.5));
      }

      // 弹跳高度：奔跑小跃 + 主动欢跳 + 轻抚原地蹦起
      const runBounce = galaxyHerdingTimer > 0
        ? Math.abs(Math.sin(elapsed * 8.4 + i * 0.9)) * 0.48
        : Math.abs(Math.sin(elapsed * 4.5 + i)) * Math.min(0.12, speed * 0.08);
      const extraHop = sh.hopTimer > 0 ? Math.sin((sh.hopTimer / 0.85) * Math.PI) * 0.65 : 0;
      const happyJump = sh.happyTimer > 0 ? Math.abs(Math.sin(sh.happyTimer * 7.5)) * 0.55 : 0;

      m.root.position.set(sh.x, runBounce + extraHop + happyJump, sh.z);
      m.root.rotation.y = sh.facing;

      // 四足小蹄交替迈步动画
      const strideRate = galaxyHerdingTimer > 0 ? 15.0 : 6.2;
      const strideAmp = galaxyHerdingTimer > 0 ? 0.65 : Math.min(0.42, speed * 0.45);
      for (let k = 0; k < m.legs.length; k++) {
        m.legs[k].mesh.rotation.z = Math.sin(elapsed * strideRate + m.legs[k].phase + i) * strideAmp;
      }

      // 头部姿态：风柱升起时仰望星空，被抚摸或靠近时歪头摇耳
      const lookUp = updraftFactor * 0.34 + (sh.happyTimer > 0 ? 0.24 : 0);
      m.headPivot.rotation.z = lookUp + Math.sin(elapsed * 2.1 + i * 1.4) * 0.07;
      m.headPivot.rotation.x = nearPlayer ? Math.sin(elapsed * 4.5 + i) * 0.16 : 0;
      const earWag = Math.sin(elapsed * (galaxyHerdingTimer > 0 ? 14 : 4.2) + i) * (0.12 + herdingFactor * 0.2);
      m.earL.rotation.z = -0.45 + earWag;
      m.earR.rotation.z = -0.45 - earWag;
      if (m.ribbonTailL && m.ribbonTailR) {
        const ribSway = Math.sin(elapsed * (3.2 + totalWind * 3.8) + i) * (0.14 + totalWind * 0.18);
        m.ribbonTailL.rotation.y = ribSway;
        m.ribbonTailL.rotation.z = Math.cos(elapsed * 2.8) * 0.08 + totalWind * 0.12;
        m.ribbonTailR.rotation.y = -ribSway * 0.85;
        m.ribbonTailR.rotation.z = -Math.cos(elapsed * 2.8) * 0.08 + totalWind * 0.12;
      }
      if (m.bellPivot) {
        m.bellPivot.rotation.z = Math.sin(elapsed * (sh.happyTimer > 0 ? 18 : 6.5)) * (sh.happyTimer > 0 ? 0.55 : 0.16);
      }

      // 柔和淡金/翡翠发光萤尾脉动（羽化柔光，零煎蛋同心硬圈）
      const tailPulse = 0.90 + 0.12 * Math.sin(elapsed * 3.6 + i * 1.2);
      const tailGlow = (0.62 + nightF * 0.34 + herdingFactor * 0.85 + (sh.happyTimer > 0 ? 0.65 : 0)) * tailPulse;
      if (m.tailCoreMat) m.tailCoreMat.emissiveIntensity = tailGlow * 0.88;
      if (m.tailAuraMat && m.tailAuraMat.uniforms && m.tailAuraMat.uniforms.uIntensity) {
        m.tailAuraMat.uniforms.uIntensity.value = tailGlow;
      }
      if (m.innerHaloMat && m.innerHaloSprite) {
        m.innerHaloMat.opacity = Math.min(0.56, (0.24 + nightF * 0.16 + herdingFactor * 0.18) * tailPulse);
        const iSc = (m.isLeader ? 0.64 : 0.52) * (1.0 + herdingFactor * 0.24);
        m.innerHaloSprite.scale.set(iSc, iSc, 1);
      }
      m.haloMat.opacity = Math.min(0.62, (0.26 + nightF * 0.18 + herdingFactor * 0.20) * tailPulse);
      const haloSc = (m.isLeader ? 1.26 : 1.02) * (1.0 + herdingFactor * 0.34 + (sh.happyTimer > 0 ? 0.24 : 0));
      m.haloSprite.scale.set(haloSc, haloSc, 1);
      m.tailPivot.rotation.y = Math.sin(elapsed * (galaxyHerdingTimer > 0 ? 12 : 4.6) + i) * 0.28;
      if (m.tailLight) {
        m.tailLight.intensity = 1.20 + nightF * 0.58 + herdingFactor * 1.35 + (sh.happyTimer > 0 ? 1.0 : 0);
      }

      // 向银河拖尾缓冲池写入萤尾世界坐标（先刷新矩阵确保跃动零延迟）
      sh.trailTimer += step * (galaxyHerdingTimer > 0 ? 22.0 : (2.2 + speed * 4.5));
      if (sh.trailTimer >= 1.0) {
        sh.trailTimer -= 1.0;
        m.root.updateMatrixWorld(true);
        m.tailCore.getWorldPosition(tmpVecB);
        spawnTrailSpark(
          tmpVecB.x + (Math.random() - 0.5) * 0.12,
          tmpVecB.y + (Math.random() - 0.5) * 0.1,
          tmpVecB.z + (Math.random() - 0.5) * 0.12,
          sh.tailHue,
          galaxyHerdingTimer > 0 ? (0.48 + Math.random() * 0.34) : (0.28 + Math.random() * 0.16),
          galaxyHerdingTimer > 0 ? 2.45 : 1.25,
          galaxyHerdingTimer > 0 ? 0.36 : 0.16
        );
      }
    }

    // 刷新银河拖尾粒子池生命与漂浮
    const tPosAttr = trailGeo.attributes.position;
    const tColAttr = trailGeo.attributes.aColor;
    const tSizeAttr = trailGeo.attributes.aSize;
    const tAlphaAttr = trailGeo.attributes.aAlpha;
    for (let i = 0; i < trailCapacity; i++) {
      if (trailLife[i] > 0) {
        trailAge[i] += step;
        const prog = trailAge[i] / trailLife[i];
        if (prog >= 1.0) {
          trailLife[i] = 0;
          trailAlpha[i] = 0;
          trailPos[i * 3 + 1] = -99;
        } else {
          trailPos[i * 3 + 1] += trailVy[i] * step;
          trailPos[i * 3] += Math.sin(elapsed * 2.4 + i) * 0.14 * step;
          trailAlpha[i] = (1.0 - prog) * (1.0 - prog * 0.45);
        }
      }
    }
    tPosAttr.needsUpdate = true;
    tColAttr.needsUpdate = true;
    tSizeAttr.needsUpdate = true;
    tAlphaAttr.needsUpdate = true;

    // 7. 创意亮点 ② · 乘风飞翔风之托举光环、体积风柱与螺旋荧光星瓣
    const ringPower = 0.16 + updraftFactor * 0.92;
    daisTopMat.emissiveIntensity = 0.28 + nightF * 0.35 + updraftFactor * 1.85;
    for (let i = 0; i < windRings.length; i++) {
      const wr = windRings[i];
      wr.mat.uniforms.uTime.value = elapsed;
      wr.mat.uniforms.uPower.value = ringPower;
      wr.mesh.position.y = (0.28 + i * 0.38) + updraftFactor * (0.45 + i * 0.52) + Math.sin(elapsed * 3.2 + i) * 0.08 * updraftFactor;
      const rScale = 0.92 + updraftFactor * (0.34 + i * 0.14);
      wr.mesh.scale.set(rScale, rScale, 1);
    }
    for (let i = 0; i < windRibbons.length; i++) {
      const rb = windRibbons[i];
      if (rb.mat && rb.mat.uniforms) {
        rb.mat.uniforms.uTime.value = elapsed;
        rb.mat.uniforms.uWind.value = totalWind;
        rb.mat.uniforms.uUpdraft.value = updraftFactor;
      }
      rb.mesh.rotation.y = rb.baseYaw + Math.sin(elapsed * (1.4 + totalWind * 1.8) + rb.phase) * (0.14 + totalWind * 0.18);
    }

    updraftOuter.setState(0x7dd3fc, updraftFactor * 0.36, elapsed * 2.2);
    updraftCore.setState(0xfef9c3, updraftFactor * 0.28, elapsed * 3.0);
    updraftOuter.mesh.rotation.y = elapsed * 1.4;
    updraftCore.mesh.rotation.y = -elapsed * 2.2;
    updraftLight.intensity = 0.35 + updraftFactor * 5.8;

    spMat.opacity = updraftFactor * 0.94;
    if (updraftFactor > 0.01) {
      const spAttr = spGeo.attributes.position;
      for (let i = 0; i < spiralCount; i++) {
        const sm = spMeta[i];
        sm.h += sm.spd * step * (0.7 + updraftFactor * 1.3);
        sm.ang += sm.turn * step;
        if (sm.h > 14.5) sm.h -= 14.5;
        const radExp = sm.rad * (0.85 + (sm.h / 14.5) * 0.75);
        spAttr.setXYZ(i, Math.cos(sm.ang) * radExp, sm.h + 0.25, Math.sin(sm.ang) * radExp);
      }
      spAttr.needsUpdate = true;
    }

    // 8. 发光鹅卵石抛入浅溪动画
    if (pebbleFlight.active) {
      pebbleFlight.t += step * 1.55;
      const t = pebbleFlight.t;
      if (t >= 1.0) {
        pebbleFlight.active = false;
        flyingPebble.visible = false;
        const u = THREE.MathUtils.clamp((pebbleFlight.targetX + 24) / 48, 0.05, 0.95);
        const v = THREE.MathUtils.clamp((-2.7 - pebbleFlight.targetZ) / 4.8, 0.05, 0.95);
        starStream.triggerRipple(u, v);
        for (let k = 0; k < 14; k++) {
          const ang = (k / 14) * Math.PI * 2;
          spawnTrailSpark(
            pebbleFlight.targetX + Math.cos(ang) * 0.4,
            0.25,
            pebbleFlight.targetZ + Math.sin(ang) * 0.4,
            0xbae6fd,
            0.44,
            1.4,
            0.85
          );
        }
      } else {
        flyingPebble.visible = true;
        flyingPebble.position.set(
          THREE.MathUtils.lerp(-8.2, pebbleFlight.targetX, t),
          0.35 + Math.sin(t * Math.PI) * 2.15,
          THREE.MathUtils.lerp(-1.4, pebbleFlight.targetZ, t)
        );
      }
    }
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      tracker.dispose();
    },
  };
}
