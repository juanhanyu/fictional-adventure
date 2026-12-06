(function(global){
'use strict';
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

const SCENE_META = {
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
  map.repeat.set(12, 3);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const rawNorm = typeof worldTex?.createNormalFromCanvas === 'function'
    ? worldTex.createNormalFromCanvas(c, 2.2, { repeat: true, rx: 12, ry: 3 })
    : null;
  const normalMap = rawNorm ? cloneTexRepeatSafe(THREE, tracker, rawNorm, 12, 3) : null;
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

/** 轻量 2D 确定性周期噪声与 Sobel 法线（供青石板步径与星盘石台深缝粗糙度 PBR 使用，纯 TypedArray 零 DOM 依赖） */
function slateHash2i(ix, iy, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function slateTileNoise(u, v, px, py, seed) {
  const x = (((u % 1) + 1) % 1) * px;
  const y = (((v % 1) + 1) % 1) * py;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = (x0 + 1) % px;
  const y1 = (y0 + 1) % py;
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = slateHash2i(x0, y0, seed);
  const b = slateHash2i(x1, y0, seed);
  const c = slateHash2i(x0, y1, seed);
  const d = slateHash2i(x1, y1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}
function slateTileFbm(u, v, px, py, seed) {
  let sum = 0;
  let amp = 0.52;
  let norm = 0;
  for (let o = 0; o < 3; o++) {
    sum += slateTileNoise(u, v, px << o, py << o, seed + o * 73) * amp;
    norm += amp;
    amp *= 0.48;
  }
  return sum / norm;
}
function buildSlateNormalDataTex(THREE, tracker, heightBuf, w, h, strength = 4.6, repeat = true) {
  const data = new Uint8Array(w * h * 4);
  const wrap = (val, max) => (repeat ? ((val % max) + max) % max : Math.max(0, Math.min(max - 1, val)));
  for (let y = 0; y < h; y++) {
    const ym = wrap(y - 1, h);
    const yp = wrap(y + 1, h);
    for (let x = 0; x < w; x++) {
      const xm = wrap(x - 1, w);
      const xp = wrap(x + 1, w);
      const tl = heightBuf[ym * w + xm];
      const t = heightBuf[ym * w + x];
      const tr = heightBuf[ym * w + xp];
      const l = heightBuf[y * w + xm];
      const r = heightBuf[y * w + xp];
      const bl = heightBuf[yp * w + xm];
      const b = heightBuf[yp * w + x];
      const br = heightBuf[yp * w + xp];
      const gx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const gy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      let nx = -gx * strength;
      let ny = -gy * strength;
      let nz = 1.0;
      const inv = 1.0 / Math.max(1e-5, Math.hypot(nx, ny, nz));
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const idx = (y * w + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = tracker.tex(new THREE.DataTexture(data, w, h, THREE.RGBAFormat));
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** 高浮雕深砂浆缝月夜青石板步径 PBR 套件（roughness 严格校准 0.72~0.92，深陷石缝 AO + 劈裂页岩肌理 + 高对比 Sobel 法线） */
function createSlatePathPbrSet(THREE, tracker, {
  size = 512,
  cols = 3,
  rows = 3,
  seed = 5413,
  normalStrength = 4.6,
} = {}) {
  const w = size;
  const h = size;
  const diffData = new Uint8Array(w * h * 4);
  const roughData = new Uint8Array(w * h * 4);
  const heightBuf = new Float32Array(w * h);

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
    return t * t * (3 - 2 * t);
  };

  const rowSplits = [];
  for (let r = 0; r < rows; r++) {
    const splits = [];
    const baseShift = ((r * 0.41 + slateHash2i(r, 17, seed + 7) * 0.26) % 1.0);
    for (let c = 0; c < cols; c++) {
      const jitter = (slateHash2i(c, r, seed + 31) - 0.5) * (0.28 / cols);
      splits.push((baseShift + c / cols + jitter + 1.0) % 1.0);
    }
    splits.sort((a, b) => a - b);
    rowSplits.push(splits);
  }

  const totalSlabs = rows * cols;
  const slabLum = new Float32Array(totalSlabs);
  const slabCool = new Float32Array(totalSlabs);
  const slabElev = new Float32Array(totalSlabs);
  const slabTiltX = new Float32Array(totalSlabs);
  const slabTiltY = new Float32Array(totalSlabs);
  const slabWear = new Float32Array(totalSlabs);
  for (let i = 0; i < totalSlabs; i++) {
    slabLum[i] = 0.88 + slateHash2i(i, 11, seed + 101) * 0.25;
    slabCool[i] = (slateHash2i(i, 23, seed + 211) - 0.5) * 16.0;
    slabElev[i] = (slateHash2i(i, 37, seed + 307) - 0.5) * 0.12;
    slabTiltX[i] = (slateHash2i(i, 43, seed + 409) - 0.5) * 0.14;
    slabTiltY[i] = (slateHash2i(i, 59, seed + 521) - 0.5) * 0.14;
    slabWear[i] = slateHash2i(i, 71, seed + 613);
  }

  const baseHex = [132, 152, 174];
  const mortarHex = [32, 46, 56];

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const warpU = (slateTileNoise(u, v, 6, 6, seed + 701) - 0.5) * 0.016;
      const warpV = (slateTileNoise(u, v, 6, 6, seed + 769) - 0.5) * 0.016;
      const uw = ((u + warpU) % 1 + 1) % 1;
      const vw = ((v + warpV) % 1 + 1) % 1;

      const rowF = vw * rows;
      const rowIdx = Math.floor(rowF) % rows;
      const fy = rowF - Math.floor(rowF);
      const splits = rowSplits[rowIdx];

      let segIdx = cols - 1;
      let left = splits[cols - 1];
      let right = splits[0] + 1.0;
      const uwCheck = uw < splits[0] ? uw + 1.0 : uw;
      for (let c = 0; c < cols; c++) {
        const s0 = splits[c];
        const s1 = c + 1 < cols ? splits[c + 1] : splits[0] + 1.0;
        if (uwCheck >= s0 && uwCheck < s1) {
          segIdx = c;
          left = s0;
          right = s1;
          break;
        }
      }
      const spanW = Math.max(0.08, right - left);
      const fx = clamp01((uwCheck - left) / spanW);
      const bi = rowIdx * cols + segIdx;

      const distX = Math.min(fx, 1.0 - fx) * spanW * cols;
      const distY = Math.min(fy, 1.0 - fy);
      const cR = 0.075;
      const cxC = cR - distX;
      const cyC = cR - distY;
      const rawEdge = (cxC > 0 && cyC > 0) ? (cR - Math.hypot(cxC, cyC)) : Math.min(distX, distY);

      const chipN = slateTileNoise(u, v, 40, 40, seed + 823);
      const strataN = slateTileFbm(u * 1.4, v * 0.7, 10, 6, seed + 887);
      const medGrain = slateTileFbm(u, v, 18, 18, seed + 941);
      const microGrit = slateTileNoise(u, v, 64, 64, seed + 997);

      // 深凹石缝（groutHalf 0.044 + 崩缺扰动）与厚实倒角石面
      const groutHalf = 0.044 + (chipN - 0.5) * 0.022;
      const bevelW = 0.082;
      const slabMask = smoothstep(groutHalf, groutHalf + bevelW, rawEdge);
      const bevelCurve = Math.sqrt(slabMask);
      const creviceAO = smoothstep(groutHalf * 0.35, groutHalf + bevelW * 2.3, rawEdge);

      // 天然页岩层理台阶 + 风化麻点 + 微裂纹
      const ledge = Math.sin(strataN * Math.PI * 5.0) * 0.042;
      const pitRaw = slateTileNoise(u, v, 48, 48, seed + 1061);
      const pitDepth = pitRaw < 0.22 ? ((0.22 - pitRaw) / 0.22) : 0.0;
      const crackRaw = Math.abs(slateTileFbm(u + (strataN - 0.5) * 0.1, v + (medGrain - 0.5) * 0.08, 6, 6, seed + 1103) - 0.50);
      const crackDepth = crackRaw < 0.020 ? Math.pow(1.0 - crackRaw / 0.020, 1.35) * slabMask : 0.0;

      const tiltOff = (fx - 0.5) * slabTiltX[bi] + (fy - 0.5) * slabTiltY[bi];
      const slabH = 0.78 + slabElev[bi] + tiltOff + ledge + (medGrain - 0.5) * 0.09 + (microGrit - 0.5) * 0.045 - pitDepth * 0.16 - crackDepth * 0.30;
      const mortarH = 0.05 + medGrain * 0.06 + microGrit * 0.03;
      heightBuf[y * w + x] = clamp01(mortarH + (slabH - mortarH) * bevelCurve);

      // 漫反射：月夜冷青石色 + 倒角受光棱边 + 深嵌暗土/微苔石缝 AO
      const topRim = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.15, Math.min(fy, fx * spanW * cols))) * slabMask;
      const botRim = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.15, Math.min(1.0 - fy, (1.0 - fx) * spanW * cols))) * slabMask;
      const rimShift = topRim * 14.0 - botRim * 12.0;
      const weatherVar = (strataN - 0.5) * 20 + (medGrain - 0.5) * 16 + (microGrit - 0.5) * 10;
      const aoMul = (0.58 + creviceAO * 0.42) * (1.0 - crackDepth * 0.44);

      const sr = ((baseHex[0] * slabLum[bi] - slabCool[bi] * 0.45) + weatherVar - pitDepth * 24 + rimShift) * aoMul;
      const sg = ((baseHex[1] * slabLum[bi] + slabCool[bi] * 0.25) + weatherVar * 0.96 - pitDepth * 22 + rimShift) * aoMul;
      const sb = ((baseHex[2] * slabLum[bi] + slabCool[bi] * 0.70) + weatherVar * 0.92 - pitDepth * 18 + rimShift * 1.05) * aoMul;

      const mossHint = smoothstep(0.55, 0.85, strataN) * (1.0 - slabMask);
      const mr = mortarHex[0] + (medGrain - 0.5) * 14 - mossHint * 4;
      const mg = mortarHex[1] + (medGrain - 0.5) * 14 + mossHint * 14;
      const mb = mortarHex[2] + (medGrain - 0.5) * 14 + mossHint * 4;

      // 严格物理石板与深缝粗糙度 0.76~0.92：踏磨石心 0.76~0.82 | 劈裂页岩肌理 0.82~0.88 | 深嵌砂浆缝 0.90~0.92
      const centerWear = smoothstep(0.08, 0.26, rawEdge) * (0.45 + slabWear[bi] * 0.55);
      let stoneRough = 0.83
        - centerWear * 0.06
        + (1.0 - strataN) * 0.045
        + (medGrain - 0.5) * 0.07
        + (microGrit - 0.5) * 0.03
        + pitDepth * 0.085
        + crackDepth * 0.10
        + (1.0 - creviceAO) * 0.07;
      stoneRough = Math.max(0.76, Math.min(0.91, stoneRough));
      const mortarRough = Math.max(0.90, Math.min(0.92, 0.908 + (1.0 - medGrain) * 0.012));
      const finalRough = Math.max(0.76, Math.min(0.92, mortarRough + (stoneRough - mortarRough) * slabMask));
      const rByte = Math.round(finalRough * 255);

      const idx = (y * w + x) * 4;
      diffData[idx] = Math.max(0, Math.min(255, Math.round(mr + (sr - mr) * slabMask)));
      diffData[idx + 1] = Math.max(0, Math.min(255, Math.round(mg + (sg - mg) * slabMask)));
      diffData[idx + 2] = Math.max(0, Math.min(255, Math.round(mb + (sb - mb) * slabMask)));
      diffData[idx + 3] = 255;
      roughData[idx] = rByte;
      roughData[idx + 1] = rByte;
      roughData[idx + 2] = rByte;
      roughData[idx + 3] = 255;
    }
  }

  const map = tracker.tex(new THREE.DataTexture(diffData, w, h, THREE.RGBAFormat));
  const roughnessMap = tracker.tex(new THREE.DataTexture(roughData, w, h, THREE.RGBAFormat));
  const normalMap = buildSlateNormalDataTex(THREE, tracker, heightBuf, w, h, normalStrength, true);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  [map, roughnessMap, normalMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
  });
  return { map, normalMap, roughnessMap };
}

/** 观星圆石台放射青石扇板深缝法线与 0.72~0.92 粗糙度图（消除原 roughness:0.42 光滑塑料圆盘感） */
function createWindDaisSlatePbr(THREE, tracker) {
  const sz = 256;
  const half = sz * 0.5;
  const heightBuf = new Float32Array(sz * sz);
  const roughData = new Uint8Array(sz * sz * 4);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const ringJoints = [0.36, 0.66, 0.87];
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const dx = (x + 0.5 - half) / half;
      const dy = (y + 0.5 - half) / half;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx) + Math.PI;
      const u = x / sz;
      const v = y / sz;
      const grain = slateTileFbm(u, v, 14, 14, 6217);
      const micro = slateTileNoise(u, v, 56, 56, 6271);

      let distRing = 1.0;
      for (let i = 0; i < ringJoints.length; i++) {
        distRing = Math.min(distRing, Math.abs(r - ringJoints[i]));
      }
      const segs = r < 0.36 ? 8 : (r < 0.66 ? 12 : 16);
      const secF = (ang / (Math.PI * 2)) * segs;
      const secLocal = secF - Math.floor(secF);
      const distRad = Math.min(secLocal, 1.0 - secLocal) * (2.0 * Math.PI * Math.max(0.14, r) / segs);
      const rawEdge = Math.min(distRing, distRad);
      const slabMask = smoothstep(0.008, 0.022, rawEdge);
      const slabH = 0.78 + (grain - 0.5) * 0.11 + (micro - 0.5) * 0.05;
      const mortarH = 0.07 + grain * 0.06;
      heightBuf[y * sz + x] = clamp01(mortarH + (slabH - mortarH) * Math.sqrt(slabMask));

      const stoneR = Math.max(0.76, Math.min(0.90, 0.80 + (1.0 - grain) * 0.075 + (micro - 0.5) * 0.04));
      const mortarR = 0.915;
      const finalR = Math.max(0.76, Math.min(0.92, mortarR + (stoneR - mortarR) * slabMask));
      const rb = Math.round(finalR * 255);
      const idx = (y * sz + x) * 4;
      roughData[idx] = rb;
      roughData[idx + 1] = rb;
      roughData[idx + 2] = rb;
      roughData[idx + 3] = 255;
    }
  }
  const normalMap = buildSlateNormalDataTex(THREE, tracker, heightBuf, sz, sz, 4.2, false);
  const roughnessMap = tracker.tex(new THREE.DataTexture(roughData, sz, sz, THREE.RGBAFormat));
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = 8;
  roughnessMap.needsUpdate = true;
  return { normalMap, roughnessMap };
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

  // 高质感蓬松卷毛材质（MeshPhysicalMaterial 天鹅绒月光丝绒边缘 Sheen + 卷毛 PBR 法线，收敛自发光保留清晰卷毛立体绒纹！）
  const woolMatOpts = {
    color: woolTint,
    emissive: new THREE.Color(isLeader ? 0x26354a : 0x1d2b3e),
    emissiveIntensity: isLeader ? 0.16 : 0.12,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.28,
    ...(woolPbr?.map ? { map: woolPbr.map } : {}),
    ...(woolPbr?.normalMap ? { normalMap: woolPbr.normalMap, normalScale: new THREE.Vector2(0.96, 0.96) } : {}),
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

  // 4. 标志性核心·温润香槟金/暖萤黄内透绒尾（P0-1 严格控曝：静态 <= 0.45，动态峰值 <= 0.56，绝不烧白邻近羊毛纹理！）
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.54, 0.64, 0);
  bodyPivot.add(tailPivot);

  const tailWoolPlume = new THREE.Mesh(fleecePuffGeo, woolMat);
  tailWoolPlume.scale.set(0.58, 0.44, 0.50);
  tailWoolPlume.position.set(-0.07, 0.02, 0);
  tailPivot.add(tailWoolPlume);

  const tailGradCol = new THREE.Color(tailHue).lerp(new THREE.Color(0xeec978), 0.52);
  const tailEmitCol = new THREE.Color(tailHue).lerp(new THREE.Color(0xe2b454), 0.58);
  const tailCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: tailGradCol,
    emissive: tailEmitCol,
    emissiveIntensity: 0.32,
    roughness: 0.82,
    metalness: 0.0,
    envMapIntensity: 0.24,
    ...(woolPbr?.map ? { map: woolPbr.map } : {}),
    ...(woolPbr?.normalMap ? { normalMap: woolPbr.normalMap, normalScale: new THREE.Vector2(0.92, 0.92) } : {}),
  }));
  const tailCore = new THREE.Mesh(fleecePuffGeo, tailCoreMat);
  tailCore.name = 'glow_sheep_tail_core_' + seed;
  tailCore.scale.set(0.66, 0.62, 0.66);
  tailCore.position.set(-0.18, 0.055, 0);
  tailPivot.add(tailCore);

  // 轻薄法线衰减提灯内透柔膜（温润香槟金渐变，绝不过曝死白）
  const tailAuraMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCoreCol: { value: new THREE.Color(coreHue === 0xffffff ? 0xebd07a : coreHue).lerp(new THREE.Color(0xe5bf64), 0.45) },
      uOuterCol: { value: new THREE.Color(tailHue).lerp(new THREE.Color(0xd8b85c), 0.35) },
      uIntensity: { value: 0.20 },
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
        float soft = pow(ndv, 2.85);
        vec3 col = mix(uOuterCol, uCoreCol, pow(ndv, 2.0) * 0.50);
        float alpha = soft * clamp(uIntensity * 0.26, 0.0, 0.20);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const tailAura = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.205, 16, 12)), tailAuraMat);
  tailAura.position.copy(tailCore.position);
  tailPivot.add(tailAura);

  // 双层极克制柔晕精灵（全工况 halo <= 0.18，呈现温润内透绒球而非死白光球！）
  const innerHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: tailEmitCol,
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const innerHaloSprite = new THREE.Sprite(innerHaloMat);
  innerHaloSprite.name = 'glow_sheep_tail_inner_halo_' + seed;
  innerHaloSprite.position.copy(tailCore.position);
  innerHaloSprite.scale.set(isLeader ? 0.42 : 0.36, isLeader ? 0.42 : 0.36, 1);
  tailPivot.add(innerHaloSprite);

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: tailEmitCol,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.name = 'glow_sheep_tail_halo_' + seed;
  haloSprite.position.copy(tailCore.position);
  haloSprite.scale.set(isLeader ? 0.82 : 0.68, isLeader ? 0.82 : 0.68, 1);
  tailPivot.add(haloSprite);

  let tailLight = null;
  if (isLeader) {
    tailLight = new THREE.PointLight(0xf6d578, 0.42, 3.6, 2.0);
    tailLight.position.set(-0.36, 0.20, 0);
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
  const anchorSkirt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.88, 3.88, 3.4, 12)), anchorSkirtMat);
  anchorSkirt.position.y = -1.62;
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
    emissiveIntensity: 1.06,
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
function buildScene(THREE, ctx) {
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
  // 1.1 可行走柔和星露草坡主地面（挂等比例草坡微法线，低 envMap 高粗糙度杜绝高光发白，精确止步南溪岸无 Z-fighting）
  const grassPbr = createStarDewGrassTexture(THREE, tracker, worldTex);
  const walkGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: grassPbr.map,
    color: 0xa6c4c2,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.20,
    ...(grassPbr.normalMap ? { normalMap: grassPbr.normalMap, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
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
  walkGround.name = 'glow_sheep_walk_ground';
  walkGround.position.set(0, 0, 2.3);
  walkGround.receiveShadow = true;
  group.add(walkGround);

  // P0-2：显式挂载受控湿地面层（waterfront: false, baseWetness: 0；晴夜 weather === 'clear' 强制隐藏且 wetness=0，仅雨天启用）
  let controlledWetOverlay = null;
  let origWetOverlayUpdate = null;
  if (typeof H.createWetGroundSheenOverlay === 'function') {
    controlledWetOverlay = H.createWetGroundSheenOverlay(tracker, {
      width: 52,
      depth: 10.6,
      y: 0.018,
      centerX: 0,
      centerZ: 2.3,
      waterfront: false,
      alwaysWet: false,
      baseWetness: 0.0,
      opacity: 0.58,
      seed: 319,
    });
    if (controlledWetOverlay) {
      controlledWetOverlay.name = 'glow_sheep_hill_controlled_wet_overlay';
      controlledWetOverlay.userData = controlledWetOverlay.userData || {};
      controlledWetOverlay.userData.isWetGroundOverlay = true;
      controlledWetOverlay.userData.isWetGroundSheenOverlay = true;
      origWetOverlayUpdate = typeof controlledWetOverlay.update === 'function'
        ? controlledWetOverlay.update.bind(controlledWetOverlay)
        : null;
      // 由场景 update() 按天气严格门控，避免引擎绕过 clear-night 隐藏逻辑
      controlledWetOverlay.userData.update = null;
      if (typeof controlledWetOverlay.setWetness === 'function') controlledWetOverlay.setWetness(0);
      controlledWetOverlay.visible = false;
      if (controlledWetOverlay.mesh) controlledWetOverlay.mesh.visible = false;
      group.add(controlledWetOverlay);
    }
  } else {
    const wetGroundDisabledSentinel = new THREE.Group();
    wetGroundDisabledSentinel.name = 'glow_sheep_hill_controlled_wet_overlay';
    wetGroundDisabledSentinel.visible = false;
    wetGroundDisabledSentinel.userData = {
      isWetGroundOverlay: true,
      isWetGroundSheenOverlay: true,
      update: null,
    };
    group.add(wetGroundDisabledSentinel);
  }
  const wetOverlaySafeEnv = {};
  function syncWetGroundOverlay(elapsed, env) {
    if (!controlledWetOverlay) return;
    const e = env && typeof env === 'object' ? env : {};
    const weatherStr = String(e.weather || 'clear').toLowerCase();
    const rain = Number.isFinite(Number(e.rainIntensity)) ? Math.max(0, Number(e.rainIntensity)) : 0;
    const isClear = weatherStr === 'clear' || rain <= 0.02;
    if (isClear) {
      if (typeof controlledWetOverlay.setWetness === 'function') controlledWetOverlay.setWetness(0);
      controlledWetOverlay.visible = false;
      if (controlledWetOverlay.mesh) controlledWetOverlay.mesh.visible = false;
    } else if (origWetOverlayUpdate) {
      if (typeof controlledWetOverlay.setWetness === 'function') controlledWetOverlay.setWetness(null);
      Object.assign(wetOverlaySafeEnv, e, { waterfront: false, isWaterfront: false });
      origWetOverlayUpdate(elapsed, wetOverlaySafeEnv);
      const showWet = controlledWetOverlay.mesh ? Boolean(controlledWetOverlay.mesh.visible) : rain > 0.02;
      controlledWetOverlay.visible = showWet;
    }
  }

  // P1-1：主角希尔维亚高对比双层双靴 Contact Shadow（内核双椭圆 #0c1220, opacity 0.62, renderOrder=8, depthWrite=false + 柔和外影 0.26，0 出生点发光圈！）
  function createBootShadowRadialTex(stops) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
    for (let i = 0; i < stops.length; i++) {
      g.addColorStop(stops[i][0], `rgba(255,255,255,${stops[i][1]})`);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const sylviaBootCoreTex = createBootShadowRadialTex([
    [0.0, 1.0],
    [0.44, 0.88],
    [0.72, 0.42],
    [0.92, 0.08],
    [1.0, 0.0],
  ]);
  const sylviaBootOuterTex = createBootShadowRadialTex([
    [0.0, 0.92],
    [0.36, 0.64],
    [0.68, 0.24],
    [0.90, 0.05],
    [1.0, 0.0],
  ]);
  function makeSylviaShadowPlane(w, d, opacity, tex, renderOrder, name) {
    const geo = tracker.geo(new THREE.PlaneGeometry(w, d));
    geo.rotateX(-Math.PI * 0.5);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0c1220,
      ...(tex ? { alphaMap: tex } : {}),
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    }));
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.renderOrder = renderOrder;
    return m;
  }
  const playerContactShadow = new THREE.Group();
  playerContactShadow.name = 'glow_sheep_sylvia_boot_shadow';
  const sylviaOuterShadow = makeSylviaShadowPlane(1.18, 0.62, 0.26, sylviaBootOuterTex, 7, 'sylvia_boot_shadow_outer');
  sylviaOuterShadow.position.set(0, 0.0, -0.02);
  const sylviaBootLeft = makeSylviaShadowPlane(0.38, 0.23, 0.62, sylviaBootCoreTex, 8, 'sylvia_boot_shadow_left');
  sylviaBootLeft.position.set(-0.17, 0.002, -0.02);
  const sylviaBootRight = makeSylviaShadowPlane(0.38, 0.23, 0.62, sylviaBootCoreTex, 8, 'sylvia_boot_shadow_right');
  sylviaBootRight.position.set(0.17, 0.002, 0.01);
  playerContactShadow.add(sylviaOuterShadow, sylviaBootLeft, sylviaBootRight);
  playerContactShadow.position.set(-1.2, 0.026, 1.45);
  group.add(playerContactShadow);

  // 深蓝静谧星尘浅溪河床（承托溪水不露底空）
  const streamBed = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(52, 6.2)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x07142b, roughness: 0.95 }))
  );
  streamBed.rotation.x = -Math.PI * 0.5;
  streamBed.position.set(0, -0.54, -5.1);
  group.add(streamBed);

  // 1.2 蜿蜒青白石板碎步径（沉嵌入草皮顶面 y=0.016 不吞靴影，专属高浮雕深砂浆缝青石板 PBR：roughness 严格 0.72~0.92 + 深陷石缝 Sobel 法线）
  const slatePathPbr = createSlatePathPbrSet(THREE, tracker, { size: 512, cols: 3, rows: 3, seed: 5413, normalStrength: 4.6 });
  const cobbleStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: slatePathPbr.map,
    normalMap: slatePathPbr.normalMap,
    normalScale: new THREE.Vector2(1.28, 1.28),
    roughnessMap: slatePathPbr.roughnessMap,
    color: 0xdce6f2,
    roughness: 1.0,
    metalness: 0.02,
    envMapIntensity: 0.22,
  }));
  const stepStoneGeo = tracker.geo(new THREE.CylinderGeometry(0.48, 0.54, 0.048, 9));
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
    st.position.set(sx, -0.013, sz);
    st.scale.set(scX, 1, scZ);
    st.rotation.y = (idx * 1.17) % (Math.PI * 2);
    st.receiveShadow = true;
    group.add(st);
  });

  // 牧场 5 盏田园提灯柱坐标（共享给 3A 浅溪实时灯柱倒影与 1.4b 实体灯柱，保证 100% 坐标对齐）
  const lanternCoords = [
    [-18.4, 0.85, 1.85, 0xffd27d, true, 0.15],
    [-8.05, -2.28, 1.75, 0xffd27d, true, 0.25],
    [-4.35, -2.28, 1.75, 0xffd27d, false, Math.PI - 0.25],
    [-8.05, -7.88, 1.70, 0xffd27d, false, 0.35],
    [15.75, -2.25, 1.80, 0xffd27d, false, Math.PI - 0.30],
  ];

  // 18 组低矮半埋岸岩丛（北岸压低融入岸草芦苇，告别孤立黑陨石；共享给 3A 溪流绕石泡沫与 AO）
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

  // 溪流实时灯源（5 盏牧场田园灯头真实世界坐标 + 1 盏西岸霁馆竹灯，共 6 盏 <= MAX_LANTERNS 12）
  const streamLanterns = lanternCoords.map(([lx, lz, lh, col, withL, facing]) => {
    const ly = lz < -7.2 ? (getHillHeight(lx, lz) - 0.08) : 0;
    return {
      x: lx + Math.cos(facing) * 0.32,
      y: ly + lh - 0.42,
      z: lz - Math.sin(facing) * 0.32,
      color: col,
      intensity: withL ? 1.05 : 0.92,
    };
  });
  streamLanterns.push({ x: -15.62, y: 1.56, z: -2.55, color: 0xffd89c, intensity: 0.78 });
  const streamLanternBaseIntensities = streamLanterns.map((l) => l.intensity);

  // 溪流涉水障碍物（跨溪木拱桥 4 处桥桩 + 12 处南北岸涉水岩缘，共 16 枚 = MAX_OBSTACLES）
  const bridgePierObstacles = [
    { x: -7.15, z: -2.92, r: 0.42, kind: 0 },
    { x: -5.25, z: -2.92, r: 0.42, kind: 0 },
    { x: -7.15, z: -7.28, r: 0.42, kind: 0 },
    { x: -5.25, z: -7.28, r: 0.42, kind: 0 },
  ];
  const bankStoneObstacleIndices = [1, 2, 3, 4, 5, 7, 10, 11, 12, 13, 14, 15];
  const streamObstacles = bridgePierObstacles.concat(
    bankStoneObstacleIndices.map((idx) => {
      const cl = bankClusterSpecs[idx];
      return {
        x: cl.x,
        z: cl.north ? Math.max(-7.56, cl.z + 0.38) : Math.min(-2.68, cl.z - 0.12),
        r: cl.north ? 0.52 : 0.48,
        kind: 0,
      };
    })
  );

  // 1.3 大厂 3A 星尘浅溪（中后坡横向穿行 z ≈ -5.1，鹅卵石溪床折射 + RGB 焦散 + 岸浪泡沫 + 真实田园灯倒影 + 桥桩/岸石绕流 AO）
  const starStream = H.createWaterPlane(tracker, {
    preset: 'creek',
    width: 48,
    depth: 4.5,
    deepColor: 0x071530,
    shallowColor: 0x153a6c,
    bedStyle: 'pebble',
    banks: { near: true, far: true, left: false, right: false },
    flowDir: [1, 0],
    maxDepth: 1.15,
    moonPath: false,
    lanterns: streamLanterns,
    obstacles: streamObstacles,
  });
  starStream.mesh.position.set(0, -0.22, -5.1);
  group.add(starStream.mesh);

  // 溪岸自然花岗岩丛（世界法线 Y 向原生青苔混合 + 水线湿岸着暗光泽 + 高细分柔面 + 压低半埋入岸草芦苇中，彻底删除光滑绿半球“瓜皮帽”！）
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
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(bankRockMat, {
      waterY: -0.22,
      below: 0.28,
      above: 0.48,
      darken: 0.46,
      wetRoughness: 0.16,
      mossColor: 0x22403a,
      mossStrength: 0.24,
      cacheTag: 'gsh_bank_rock',
    });
  }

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

  // 1.3a-2 P0-2：溪岸不规则湿润鹅卵石/苔岩与柔和岸缘过渡带（严保 3A starStream 主体不变，彻底消除南北岸笔直刀切硬边！）
  const shoreCobbleInstances = [];
  const shoreCobblePalette = [0x6e7880, 0x7a838a, 0x626c74, 0x848988, 0x69767a];
  // 北岸蜿蜒水线湿润鹅卵石与低矮苔岩密布过渡带
  for (let i = 0; i < 84; i++) {
    const u = (i + rng() * 0.72) / 84;
    const cx = -20.0 + u * 40.0;
    if (Math.abs(cx + 6.2) < 1.65) continue;
    const bankZ = getNorthBankEdgeZ(cx);
    const cz = bankZ + (rng() - 0.35) * 0.52;
    const gy = getHillHeight(cx, cz);
    const isBoulder = (i % 5 === 0);
    const sx = (isBoulder ? 0.72 : 0.36) + rng() * (isBoulder ? 0.56 : 0.38);
    const sy = (isBoulder ? 0.28 : 0.16) + rng() * (isBoulder ? 0.22 : 0.14);
    const sz = (isBoulder ? 0.62 : 0.32) + rng() * (isBoulder ? 0.44 : 0.32);
    shoreCobbleInstances.push({
      x: cx,
      y: Math.max(-0.27, gy - 0.04) + sy * 0.08,
      z: cz,
      rx: (rng() - 0.5) * 0.28,
      ry: rng() * Math.PI * 2,
      rz: (rng() - 0.5) * 0.22,
      sx, sy, sz,
      hex: shoreCobblePalette[i % shoreCobblePalette.length],
    });
  }
  // 南岸蜿蜒湿润卵石过渡带
  for (let i = 0; i < 36; i++) {
    const u = (i + rng() * 0.75) / 36;
    const cx = -19.2 + u * 38.4;
    if (Math.abs(cx + 6.2) < 1.75) continue;
    const cz = -2.74 + Math.sin(cx * 0.52) * 0.12 + (rng() - 0.5) * 0.24;
    const sx = 0.34 + rng() * 0.44;
    const sy = 0.15 + rng() * 0.16;
    const sz = 0.30 + rng() * 0.36;
    shoreCobbleInstances.push({
      x: cx,
      y: -0.18 + (rng() - 0.3) * 0.10,
      z: cz,
      rx: (rng() - 0.5) * 0.22,
      ry: rng() * Math.PI * 2,
      rz: (rng() - 0.5) * 0.20,
      sx, sy, sz,
      hex: shoreCobblePalette[(i + 2) % shoreCobblePalette.length],
    });
  }
  if (shoreCobbleInstances.length > 0) {
    const shoreCobbleInst = new THREE.InstancedMesh(sculptedBankRockGeo, bankRockMat, shoreCobbleInstances.length);
    shoreCobbleInst.name = 'glow_sheep_shore_cobbles';
    for (let i = 0; i < shoreCobbleInstances.length; i++) {
      const c = shoreCobbleInstances[i];
      tmpDummy.position.set(c.x, c.y, c.z);
      tmpDummy.rotation.set(c.rx, c.ry, c.rz);
      tmpDummy.scale.set(c.sx, c.sy, c.sz);
      tmpDummy.updateMatrix();
      shoreCobbleInst.setMatrixAt(i, tmpDummy.matrix);
      tmpColA.setHex(c.hex);
      shoreCobbleInst.setColorAt(i, tmpColA);
    }
    shoreCobbleInst.instanceMatrix.needsUpdate = true;
    if (shoreCobbleInst.instanceColor) shoreCobbleInst.instanceColor.needsUpdate = true;
    shoreCobbleInst.receiveShadow = true;
    group.add(shoreCobbleInst);
  }

  // 北岸湿润苔土柔和岸缘过渡裙带（随蜿蜒岸线伏贴水陆交界，彻底柔化水岸硬切边）
  const shoreRibbonGeo = tracker.geo((() => {
    const segX = 88;
    const posArr = [];
    const uvArr = [];
    const idxArr = [];
    const halfSpanZ = 0.58;
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const wx = -22.0 + u * 44.0;
      const bz = getNorthBankEdgeZ(wx) + 0.08;
      for (let iz = 0; iz <= 2; iz++) {
        const v = iz / 2;
        const wz = bz + (v - 0.5) * 2.0 * halfSpanZ;
        const wy = Math.max(-0.205, getHillHeight(wx, wz) + 0.018);
        posArr.push(wx, wy, wz);
        uvArr.push(u * 12.0, v);
      }
    }
    for (let ix = 0; ix < segX; ix++) {
      for (let iz = 0; iz < 2; iz++) {
        const a = ix * 3 + iz;
        const b = (ix + 1) * 3 + iz;
        const c = (ix + 1) * 3 + iz + 1;
        const d = ix * 3 + iz + 1;
        idxArr.push(a, d, b, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    g.setIndex(idxArr);
    g.computeVertexNormals();
    return g;
  })());
  const shoreRibbonMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {},
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWp;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWp = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWp;
      void main() {
        // 桥洞下自然淡出
        float bridgeMask = smoothstep(1.15, 2.05, abs(vWp.x + 6.2));
        float wave = sin(vWp.x * 1.9) * 0.14 + cos(vWp.x * 4.3 + vWp.z * 2.2) * 0.09;
        float vSoft = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);
        float alpha = pow(max(0.0, vSoft + wave * 0.35), 1.65) * 0.44 * bridgeMask;
        if (alpha < 0.005) discard;
        vec3 wetBank = mix(vec3(0.032, 0.068, 0.088), vec3(0.055, 0.115, 0.112), smoothstep(0.0, 1.0, 1.0 - vUv.y));
        gl_FragColor = vec4(wetBank, alpha);
      }
    `,
  }));
  const northShoreRibbon = new THREE.Mesh(shoreRibbonGeo, shoreRibbonMat);
  northShoreRibbon.name = 'glow_sheep_north_shore_transition';
  northShoreRibbon.renderOrder = 1;
  group.add(northShoreRibbon);

  // 1.3b P0-2：星溪南北两岸月夜柔软草簇芦苇（顶点法线朝上 (0,1,0) 正常接月光 + 取消颜色双重相乘 + 冷青反照率 #2b4e5a~#3f6f76 + 底部柔和 AO，彻底告别死黑锯齿剪纸！）
  const reedClumpGeo = tracker.geo((() => {
    const pos = [];
    const norm = [];
    const col = [];
    const idx = [];
    const blades = 9;
    for (let b = 0; b < blades; b++) {
      const a = (b / blades) * Math.PI * 2 + (b % 2) * 0.24 + 0.19;
      const ca = Math.cos(a), sa = Math.sin(a);
      const wBase = 0.022 + (b % 3) * 0.005;
      const px = -sa * wBase, pz = ca * wBase;
      const ox = ca * (0.042 + (b % 3) * 0.018);
      const oz = sa * (0.042 + (b % 3) * 0.018);
      const h = 0.28 + (b % 4) * 0.09 + (b === 0 ? 0.08 : 0);
      const lean1 = 0.04 + (b % 3) * 0.024;
      const lean2 = 0.11 + (b % 3) * 0.042;
      const tipLean = 0.20 + (b % 4) * 0.055;
      const base = b * 7;
      // 柔和四段弧弯草叶（宽根渐细柔垂，绝非硬三角锯齿）
      pos.push(ox - px, 0.0, oz - pz);
      pos.push(ox + px, 0.0, oz + pz);
      pos.push(ox + ca * lean1 - px * 0.78, h * 0.36, oz + sa * lean1 - pz * 0.78);
      pos.push(ox + ca * lean1 + px * 0.78, h * 0.36, oz + sa * lean1 + pz * 0.78);
      pos.push(ox + ca * lean2 - px * 0.42, h * 0.74, oz + sa * lean2 - pz * 0.42);
      pos.push(ox + ca * lean2 + px * 0.42, h * 0.74, oz + sa * lean2 + pz * 0.42);
      pos.push(ox + ca * tipLean, h * 0.96, oz + sa * tipLean);

      // 显式朝上法线 (0, 1, 0) 为主，确保双面均匀承接头顶月光，彻底消灭背光纯黑剪纸！
      const nx = ca * 0.10, ny = 0.995, nz = sa * 0.10;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      for (let v = 0; v < 7; v++) {
        norm.push(nx / nLen, ny / nLen, nz / nLen);
      }
      // 柔和根部接地暗部 -> 叶片中段 -> 月光冷青叶尖渐变
      const shadeT = [0.76, 0.76, 0.90, 0.90, 1.02, 1.02, 1.12];
      for (let v = 0; v < 7; v++) {
        const s = shadeT[v];
        col.push(s * 0.94, s * 1.02, s * 1.04);
      }

      idx.push(
        base, base + 1, base + 2,
        base + 1, base + 3, base + 2,
        base + 2, base + 3, base + 4,
        base + 3, base + 5, base + 4,
        base + 4, base + 5, base + 6
      );
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  })());
  const reedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0x1b3c46),
    emissiveIntensity: 0.28,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.22,
    side: THREE.DoubleSide,
  }));
  reedMat.customProgramCacheKey = () => 'w3d_gsh_sky_normal_reed_v2';
  reedMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vReedSkyNormV;\n')
      .replace(
        '#include <defaultnormal_vertex>',
        '#include <defaultnormal_vertex>\nvReedSkyNormV = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));\n'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vReedSkyNormV;\n')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, vReedSkyNormV, 0.82));\n'
      );
  };
  const reedInstances = [];
  // 微冷青月夜草色 #2b4e5a ~ #3f6f76（配合 material.color=0xffffff 杜绝双重相乘发黑！）
  const reedPalette = [0x2b4e5a, 0x315964, 0x36626c, 0x3b6a72, 0x3f6f76];
  for (let side = 0; side < 2; side++) {
    const isNorth = side === 1;
    const count = 92;
    for (let i = 0; i < count; i++) {
      const u = (i + rng() * 0.72) / count;
      const rx = -19.2 + u * 38.4;
      // 严避跨溪木桥桥台与踏步通道
      if (Math.abs(rx + 6.2) < 2.25) continue;
      // 紧贴蜿蜒水岸曲线与护岸石堤前沿
      const bankZ = getNorthBankEdgeZ(rx);
      const meander = Math.sin(rx * 0.48 + side * 1.9) * 0.20 + Math.cos(rx * 1.12 - side) * 0.09;
      const rz = isNorth
        ? (bankZ - 0.14 - rng() * 0.62)
        : (-2.56 + meander * 0.48 - rng() * 0.16);
      // 严避野营篝火中心 1.30m 净空与矮茶桌 1.25m 净空，彻底根治水草穿刺篝火与围石圈
      if (!isNorth && (Math.hypot(rx - 2.26, rz + 1.24) < 1.30 || Math.hypot(rx - 0.78, rz + 1.29) < 1.25)) continue;
      const ry = isNorth ? (getHillHeight(rx, rz) - 0.04) : -0.03;
      const scX = 0.76 + rng() * 0.74;
      const scZ = 0.76 + rng() * 0.74;
      const scY = (isNorth ? 0.80 : 0.66) + rng() * 0.62;
      reedInstances.push({
        x: rx, y: ry, z: rz,
        sx: scX, sy: scY, sz: scZ,
        rotX: (rng() - 0.5) * 0.16,
        rotY: rng() * Math.PI * 2,
        rotZ: (rng() - 0.5) * 0.16,
        hex: reedPalette[(i + side * 2) % reedPalette.length],
      });
      // 为成簇岸草底部点缀柔和接触阴影 AO（每 4 簇铺设 1 枚，柔和融地）
      if (isNorth && i % 4 === 0) {
        const tuftAo = H.createContactShadowDecal(tracker, {
          width: 0.95 + rng() * 0.45,
          depth: 0.62 + rng() * 0.28,
          opacity: 0.26,
          y: ry + 0.022,
          color: 0x07111e,
        });
        tuftAo.position.set(rx, ry + 0.022, rz);
        group.add(tuftAo);
      }
    }
  }
  if (reedInstances.length > 0) {
    const bankReedInst = new THREE.InstancedMesh(reedClumpGeo, reedMat, reedInstances.length);
    bankReedInst.name = 'glow_sheep_bank_reeds';
    for (let i = 0; i < reedInstances.length; i++) {
      const rd = reedInstances[i];
      tmpDummy.position.set(rd.x, rd.y, rd.z);
      tmpDummy.rotation.set(rd.rotX, rd.rotY, rd.rotZ);
      tmpDummy.scale.set(rd.sx, rd.sy, rd.sz);
      tmpDummy.updateMatrix();
      bankReedInst.setMatrixAt(i, tmpDummy.matrix);
      tmpColA.setHex(rd.hex);
      bankReedInst.setColorAt(i, tmpColA);
    }
    bankReedInst.instanceMatrix.needsUpdate = true;
    if (bankReedInst.instanceColor) bankReedInst.instanceColor.needsUpdate = true;
    bankReedInst.receiveShadow = true;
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

  // 1.4b 欧式田园雕刻石灰岩基座 + 锻铁卷草提灯柱（P1-4：外晕半径与自发光收敛至与右侧锻铁路灯齐平！）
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

    // 优雅锻铁 S 形弯臂（挂挑六角玻璃风灯，末梢锻铁环精准扣接灯顶吊环，零切穿灯帽）
    const armEndY = h + 0.02;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, h - 0.20, 0),
      new THREE.Vector3(0.08, h + 0.06, 0),
      new THREE.Vector3(0.24, h + 0.12, 0),
      new THREE.Vector3(0.32, armEndY, 0),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.018, 6, false)), pastoralIronMat);
    const armEndRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.022, 0.009, 6, 12)), pastoralIronMat);
    armEndRing.position.set(0.32, armEndY - 0.01, 0);
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, h - 0.44, 0),
      new THREE.Vector3(0.08, h - 0.34, 0),
      new THREE.Vector3(0.10, h - 0.16, 0),
      new THREE.Vector3(0.04, h - 0.02, 0),
    ]);
    const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 10, 0.011, 5, false)), pastoralIronMat);
    lg.add(armMesh, armEndRing, scrollMesh);

    // 悬吊六角欧式田园风灯笼（降低灯头挂点至 S 臂末端环下，灯顶吊环精准挂接弯臂末梢环，零切穿灯帽）
    const head = new THREE.Group();
    head.position.set(0.32, h - 0.42, 0);
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: glowCol.clone(),
      emissiveIntensity: 0.56,
      transparent: true,
      opacity: 0.72,
      roughness: 0.18,
    }));
    const glass = new THREE.Mesh(pastoralGlassGeo, glassMat);
    const hood = new THREE.Mesh(pastoralHoodGeo, pastoralIronMat);
    hood.position.y = 0.22;
    const finial = new THREE.Mesh(pastoralFinialGeo, pastoralBrassMat);
    finial.position.y = 0.35;
    const hangRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.008, 6, 12)), pastoralIronMat);
    hangRing.rotation.y = Math.PI * 0.5;
    hangRing.position.y = 0.405;
    const bottomRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.04, 0.07, 6)), pastoralIronMat);
    bottomRim.position.y = -0.18;
    const wick = new THREE.Mesh(pastoralWickGeo, tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff2c2 })));
    const glowDiscTex = worldTex?.glowDisc?.() || null;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffc468,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.32, 1.32, 1);
    head.add(glass, hood, finial, hangRing, bottomRim, wick, halo);
    lg.add(head);

    // 柔和暖金地面光池（零额外 PointLight，投影于悬灯正下方草坡/石径）
    let poolMat = null;
    if (glowDiscTex) {
      const poolGeo = tracker.geo(new THREE.CircleGeometry(1.36, 22));
      poolGeo.rotateX(-Math.PI * 0.5);
      poolMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowDiscTex,
        color: 0xffc668,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      const poolMesh = new THREE.Mesh(poolGeo, poolMat);
      poolMesh.position.set(0.32, 0.018, 0);
      poolMesh.renderOrder = 2;
      lg.add(poolMesh);
    }

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(color, 1.45, 10.5, 1.85);
      light.position.set(0.32, h - 0.40, 0.18);
      lg.add(light);
    }

    lg.rotation.y = facing;

    return {
      group: lg,
      update(elapsed, env) {
        const e = env || {};
        const flicker = 0.94 + 0.06 * Math.sin(elapsed * 6.4 + lg.position.x * 1.3);
        const level = Math.min(1.12, 0.28 + (e.duskFactor || 0) * 0.44 + (e.nightFactor ?? 1.0) * 0.72);
        glassMat.emissiveIntensity = Math.min(0.68, level * 0.58 * flicker);
        haloMat.opacity = Math.min(0.30, level * 0.24 * flicker);
        if (poolMat) poolMat.opacity = Math.min(0.30, (0.10 + (e.duskFactor || 0) * 0.09 + (e.nightFactor ?? 1.0) * 0.14) * flicker);
        if (light) light.intensity = Math.min(1.52, level * 1.32 * flicker);
      },
    };
  }

  lanternCoords.forEach(([lx, lz, lh, col, withL, facing]) => {
    const sl = createPastoralLanternPost({ height: lh, color: col, withLight: withL, facing });
    const ly = lz < -7.2 ? (getHillHeight(lx, lz) - 0.08) : 0;
    sl.group.position.set(lx, ly, lz);
    group.add(sl.group);
    lanterns.push(sl);
  });

  // 1.5 阶段3提前搭建·共享山坡高度函数 & 真 PBR 起伏丘陵中景坡面（P0-2：消除晴夜发白与 75° 斜向亮条纹，与前景墨蓝月夜草坡融为一体！）
  function getNorthBankEdgeZ(hx) {
    return -7.04 + Math.sin(hx * 0.44 + 0.6) * 0.17 + Math.cos(hx * 0.98 - 0.4) * 0.09;
  }

  function getHillHeight(hx, wz) {
    const bankEdgeZ = getNorthBankEdgeZ(hx);
    if (wz > bankEdgeZ) {
      // 北溪岸沿有机曲线平滑沉入溪床，与星尘浅溪零穿插零笔直刀切边
      const bankT = Math.min(1, (wz - bankEdgeZ) / 0.66);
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
    // 紧邻岸线平滑起坡，保证 z <= -7.6 高度与 far.js/near.js 100% 同步
    const shoreEase = Math.min(1, Math.max(0, (bankEdgeZ - wz) / 0.48));
    return Math.max(0.02, (baseSlope + undulate + windmillMound) * shoreEase + 0.02 * (1 - shoreEase));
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

  // 等比例 18×6 草地 PBR 贴图（匹配 82×26.5m = 4.55m×4.42m/tile，彻底消除拉伸 UV！）
  const hillGrassMap = grassPbr.map ? cloneTexRepeatSafe(THREE, tracker, grassPbr.map, 18, 6) : null;
  const hillGrassNorm = grassPbr.normalMap ? cloneTexRepeatSafe(THREE, tracker, grassPbr.normalMap, 18, 6) : null;
  const hillUniforms = {
    uTime: { value: 0 },
    uWind: { value: 0.3 },
    uNight: { value: 1.0 },
    uDusk: { value: 0.0 },
    uFlash: { value: 0.0 },
    uStarBoost: { value: 0.0 },
  };
  const hillMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(hillGrassMap ? { map: hillGrassMap } : {}),
    ...(hillGrassNorm ? { normalMap: hillGrassNorm, normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
    color: 0x8eb0bc,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.18,
    transparent: true,
    depthWrite: true,
  }));
  hillMat.userData = hillMat.userData || {};
  hillMat.userData.uniforms = hillUniforms;
  hillMat.customProgramCacheKey = () => 'w3d_gsh_pbr_far_hillside_v2';
  hillMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = hillUniforms.uTime;
    shader.uniforms.uWind = hillUniforms.uWind;
    shader.uniforms.uNight = hillUniforms.uNight;
    shader.uniforms.uDusk = hillUniforms.uDusk;
    shader.uniforms.uFlash = hillUniforms.uFlash;
    shader.uniforms.uStarBoost = hillUniforms.uStarBoost;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vHillWorldPos;
        `
      )
      .replace(
        '#include <worldpos_vertex>',
        /* glsl */ `
        #include <worldpos_vertex>
        vHillWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uTime;
        uniform float uWind;
        uniform float uNight;
        uniform float uDusk;
        uniform float uFlash;
        uniform float uStarBoost;
        varying vec3 vHillWorldPos;

        float gshHillHash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float gshHillNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = gshHillHash(i);
          float b = gshHillHash(i + vec2(1.0, 0.0));
          float c = gshHillHash(i + vec2(0.0, 1.0));
          float d = gshHillHash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        // 各向同性旋转多尺度 FBM 草甸起伏色斑（零 75° 斜向拉丝与周期条纹，彻底融入前景墨蓝月夜草坡！）
        vec2 hp = vHillWorldPos.xz;
        mat2 isoRot = mat2(0.80, -0.60, 0.60, 0.80);
        float n1 = gshHillNoise(hp * 0.24);
        float n2 = gshHillNoise(isoRot * hp * 0.62 + vec2(3.7, -2.1));
        float n3 = gshHillNoise(isoRot * isoRot * hp * 1.45 + vec2(-5.2, 4.8));
        float meadowPatch = smoothstep(0.22, 0.80, n1 * 0.56 + n2 * 0.30 + n3 * 0.14);
        float hFrac = clamp(vHillWorldPos.y / 5.6, 0.0, 1.0);
        float zFade = clamp((-vHillWorldPos.z - 7.0) / 24.0, 0.0, 1.0);
        // 溪岸湿土微暗过渡 + 坡腹柔和墨蓝苔翠变化（绝不发青发白！）
        float shoreDamp = 1.0 - smoothstep(-0.24, 0.32, vHillWorldPos.y);
        vec3 deepInkTint = mix(vec3(0.76, 0.86, 0.90), vec3(0.92, 1.02, 0.98), meadowPatch);
        vec3 slopeGrad = mix(vec3(0.82, 0.90, 0.94), vec3(0.96, 1.02, 1.08), smoothstep(0.15, 0.95, hFrac));
        diffuseColor.rgb *= deepInkTint * slopeGrad * (1.0 - shoreDamp * 0.34);
        // 远坡后沿羽化消隐，与远景冷杉林带与雪山谷雾无缝溶合
        float backEdgeAlpha = smoothstep(-33.0, -27.2, vHillWorldPos.z);
        if (backEdgeAlpha < 0.01) discard;
        diffuseColor.a *= backEdgeAlpha;
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
        #include <emissivemap_fragment>
        // 极克制的星露微点与闪电响应（杜绝任何大面积发亮发白）
        vec2 dewGrid = vHillWorldPos.xz * 7.2;
        vec2 cell = floor(dewGrid);
        vec2 f = fract(dewGrid) - 0.5;
        float sSeed = gshHillHash(cell);
        float zFadeE = clamp((-vHillWorldPos.z - 7.0) / 24.0, 0.0, 1.0);
        if (sSeed > 0.925 && zFadeE < 0.68) {
          vec2 jit = (vec2(gshHillHash(cell + 1.3), gshHillHash(cell + 7.9)) - 0.5) * 0.52;
          float dGlow = smoothstep(0.11, 0.015, length(f - jit));
          float tw = 0.5 + 0.5 * sin(uTime * 2.4 + sSeed * 62.0);
          vec3 dCol = sSeed > 0.968 ? vec3(0.62, 0.56, 0.34) : vec3(0.32, 0.52, 0.64);
          totalEmissiveRadiance += dCol * dGlow * tw * (0.08 + uNight * 0.10 + uStarBoost * 0.16) * (1.0 - zFadeE);
        }
        totalEmissiveRadiance += vec3(0.18, 0.26, 0.38) * uFlash * 0.25;
        `
      );
  };
  const rollingHills = new THREE.Mesh(hillGeo, hillMat);
  rollingHills.name = 'glow_sheep_far_hillside';
  rollingHills.position.set(0, 0, -19.75);
  rollingHills.receiveShadow = true;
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

  // 北坡前中段立体草簇点缀（复用朝上法线月夜草叶几何，随机尺幅旋转差异，打破纯平面坡面感）
  const hillTuftList = [];
  for (let i = 0; i < 136; i++) {
    const tx = (rng() - 0.5) * 36.0;
    const tz = -8.2 - Math.pow(rng(), 0.85) * 11.2;
    if (Math.hypot(tx - 10.0, tz + 13.6) < 3.4) continue;
    const ty = getHillHeight(tx, tz) - 0.04;
    hillTuftList.push({
      x: tx, y: ty, z: tz,
      sx: 0.82 + rng() * 0.92,
      sy: 0.56 + rng() * 0.58,
      sz: 0.82 + rng() * 0.92,
      rotX: (rng() - 0.5) * 0.14,
      rotY: rng() * Math.PI * 2,
      rotZ: (rng() - 0.5) * 0.14,
      hex: reedPalette[i % reedPalette.length],
    });
  }
  if (hillTuftList.length > 0) {
    const hillTuftInst = new THREE.InstancedMesh(reedClumpGeo, reedMat, hillTuftList.length);
    hillTuftInst.name = 'glow_sheep_hill_tufts';
    for (let i = 0; i < hillTuftList.length; i++) {
      const ht = hillTuftList[i];
      tmpDummy.position.set(ht.x, ht.y, ht.z);
      tmpDummy.rotation.set(ht.rotX, ht.rotY, ht.rotZ);
      tmpDummy.scale.set(ht.sx, ht.sy, ht.sz);
      tmpDummy.updateMatrix();
      hillTuftInst.setMatrixAt(i, tmpDummy.matrix);
      tmpColA.setHex(ht.hex);
      hillTuftInst.setColorAt(i, tmpColA);
    }
    hillTuftInst.instanceMatrix.needsUpdate = true;
    if (hillTuftInst.instanceColor) hillTuftInst.instanceColor.needsUpdate = true;
    hillTuftInst.receiveShadow = true;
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
  function applyFloorMarkerProximity(mk, mx, mz, px, pz, isPortal) {
    if (!mk) return;
    const dist = Math.hypot(px - mx, pz - mz);
    const ringProx = isPortal
      ? THREE.MathUtils.clamp((3.8 - dist) / 1.8, 0, 1)
      : THREE.MathUtils.clamp((3.4 - dist) / 1.6, 0, 1);
    if (mk.ring && mk.ring.material && mk.ring.material.uniforms && mk.ring.material.uniforms.uOpacity) {
      mk.ring.material.uniforms.uOpacity.value = (isPortal ? 0.05 : 0.04) + ringProx * (isPortal ? 0.25 : 0.22);
    }
    if (mk.gem) {
      const gemProx = isPortal
        ? THREE.MathUtils.clamp((2.4 - dist) / 1.0, 0, 1)
        : THREE.MathUtils.clamp((2.1 - dist) / 0.9, 0, 1);
      mk.gem.visible = gemProx > 0.02;
      if (mk.gem.visible && mk.gem.material) {
        mk.gem.material.opacity = (isPortal ? 0.42 : 0.36) * gemProx;
      }
    }
  }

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
  const portalMarkerEntries = markers.map((mk, idx) => {
    const pt = portals[idx];
    const mx = pt ? pt.x : mk.group.position.x;
    const mz = pt ? pt.z : mk.group.position.z;
    if (mk.gem) mk.gem.visible = false;
    applyFloorMarkerProximity(mk, mx, mz, -1.2, 1.45, true);
    return { mk, x: mx, z: mz };
  });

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
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.94, 0.94) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    color: 0x8ea4bc,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.22,
  }));
  const terraceCopingMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.86, 0.86) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    color: 0xb6c8dc,
    roughness: 0.82,
    metalness: 0.02,
    envMapIntensity: 0.22,
  }));

  // 砌石挡土护坡圆台 + 向下深延 2.45m 实心圆形石砌挡土基台裙边（360° 全周稳稳扎入山坡土体，彻底消除左右陡坡悬空黑缝！）
  const retainingSkirtMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.78, 0.78) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    color: 0x6f8298,
    roughness: 0.90,
    metalness: 0.03,
  }));
  applyWorldNormalMoss(THREE, retainingSkirtMat, 'windmill_retaining_skirt', 0.46);

  const upperTerrace = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.24, 2.94, 1.85, 24)),
    terraceStoneMat
  );
  upperTerrace.name = 'windmill_upper_terrace';
  upperTerrace.position.set(0, plateauTopY - 0.92, 0);
  upperTerrace.receiveShadow = true;
  windmillTerraceGroup.add(upperTerrace);

  // 中腰过渡阶梯砌石腰带（紧贴上台外缘，衔接下方深埋圆形挡土裙边）
  const terraceStepBand = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.44, 2.66, 0.28, 24)),
    terraceCopingMat
  );
  terraceStepBand.name = 'windmill_terrace_step_band';
  terraceStepBand.position.set(0, plateauTopY - 0.44, 0);
  terraceStepBand.receiveShadow = true;
  windmillTerraceGroup.add(terraceStepBand);

  // 实心圆形石砌挡土基台裙边（从 plateauTopY - 0.36 向下延伸 2.45m 至 plateauTopY - 2.81 ≈ -0.36，360° 深入山坡土体 >1.7m 绝不悬空）
  const retainingSkirt = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.58, 3.72, 2.45, 24)),
    retainingSkirtMat
  );
  retainingSkirt.name = 'windmill_retaining_skirt';
  retainingSkirt.position.set(0, plateauTopY - 1.585, 0);
  retainingSkirt.receiveShadow = true;
  windmillTerraceGroup.add(retainingSkirt);

  // 顶沿雕刻石灰岩压顶缘石圈（与 upperTerrace 顶径 2.24 平齐咬合，彻底消除外挑底缝阴影）
  const terraceRimRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.18, 0.12, 8, 28)),
    terraceCopingMat
  );
  terraceRimRing.rotation.x = Math.PI * 0.5;
  terraceRimRing.position.set(0, plateauTopY - 0.03, 0);
  terraceRimRing.scale.set(1.01, 1.01, 0.65);
  windmillTerraceGroup.add(terraceRimRing);

  // 8 座环绕挡土台的放坡石扶壁（深延 2.25m、YXZ 径向外放贴合挡土裙边，360° 牢牢锚入山坡）
  const buttressGeo = tracker.geo(new THREE.BoxGeometry(0.34, 2.25, 0.46));
  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2 + 0.2;
    const bt = new THREE.Mesh(buttressGeo, terraceStoneMat);
    bt.position.set(Math.cos(ba) * 2.52, plateauTopY - 1.14, Math.sin(ba) * 2.52);
    bt.rotation.order = 'YXZ';
    bt.rotation.y = -ba + Math.PI * 0.5;
    bt.rotation.x = -0.20;
    bt.receiveShadow = true;
    windmillTerraceGroup.add(bt);
  }

  // 柔边接地接触阴影盘（台顶风车塔座 AO 严控于台顶半径内 + 柔和顺坡基础 AO 杜绝虚假黑缝！）
  const contactShadowTex = createContactShadowTexture(THREE, tracker);
  const contactShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const plinthShadowDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.6, 3.6)), contactShadowMat);
  plinthShadowDisc.name = 'windmill_plinth_top_ao';
  plinthShadowDisc.rotation.x = -Math.PI * 0.5;
  plinthShadowDisc.position.set(0, plateauTopY + 0.02, 0.04);
  windmillTerraceGroup.add(plinthShadowDisc);

  /** 顺坡贴地柔边接触 AO 构建器（按 getHillHeight 逐顶点贴合起伏草坡，零翘角零穿地！） */
  function createHillConformAO(cx, cz, width, depth, opacity = 0.44, yLift = 0.032, name = 'hill_contact_ao') {
    const segs = cz < -7.2 ? 8 : 2;
    const aoGeo = tracker.geo(new THREE.PlaneGeometry(width, depth, segs, segs));
    aoGeo.rotateX(-Math.PI * 0.5);
    const ap = aoGeo.attributes.position;
    for (let i = 0; i < ap.count; i++) {
      const wx = cx + ap.getX(i);
      const wz = cz + ap.getZ(i);
      const wy = wz < -7.2 ? getHillHeight(wx, wz) : 0.0;
      ap.setY(i, wy + yLift);
    }
    ap.needsUpdate = true;
    aoGeo.computeVertexNormals();
    const aoMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    const aoMesh = new THREE.Mesh(aoGeo, aoMat);
    aoMesh.name = name;
    aoMesh.position.set(cx, 0, cz);
    aoMesh.renderOrder = 2;
    group.add(aoMesh);
    return aoMesh;
  }

  // P1-4：风车圆形石座外周与草丘交界处的柔和接触 AO（克制透明避免误读为底缝）
  createHillConformAO(windmillX, windmillZ, 7.6, 7.2, 0.24, 0.036, 'windmill_terrace_base_ao');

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
      // 野营三脚架篝火（中心 2.26,-1.24 半径 >= 1.35m 全净空）、矮茶桌（0.78,-1.29）与营地提灯完整净空
      if (Math.hypot(x - 2.26, z + 1.24) < 1.35) return true;
      if (Math.hypot(x - 0.78, z + 1.29) < 1.25) return true;
      if (Math.hypot(x - 3.25, z + 1.62) < 0.85) return true;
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
    if (Math.hypot(fx - 2.26, fz + 1.24) < 1.35) continue;
    if (Math.hypot(fx - 0.78, fz + 1.29) < 1.25) continue;
    if (Math.hypot(fx - 3.25, fz + 1.62) < 0.85) continue;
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

  // 2.4 P0-3：全场 14 株树木全面原生接入 Option A v3 雕塑板根树（H.createStylizedTree）
  // 主视野 x∈[-8.5,+8.5] 增补银白黑纹白桦 + 星夜冰紫 + 秋红枫，与金桦/古橡/冷杉错落呼应，严格避让溪流/栅栏/羊群/风车！
  const treeSpecs = [
    ['oak', -16.8, -8.8, 1.04, 11],
    ['birchGold', -13.6, -9.4, 1.14, 12],
    ['birchGreen', -10.4, -8.8, 1.06, 13],
    ['spruce', -15.5, -11.4, 0.96, 21],
    ['birch', -8.25, -9.25, 1.04, 41],
    ['mapleRed', -7.95, -12.35, 1.02, 44],
    ['oak', -4.8, -10.4, 0.94, 22],
    ['birch', -1.45, -9.55, 1.06, 42],
    ['birchGold', 4.1, -11.2, 0.98, 31],
    ['iceViolet', 6.95, -11.55, 1.04, 43],
    ['birchGold', 15.8, -9.4, 1.04, 24],
    ['spruce', 18.6, -8.6, 0.94, 33],
    ['birchGreen', -19.2, -2.2, 0.90, 25],
    ['birchGreen', 19.4, -2.2, 0.92, 26],
  ];
  treeSpecs.forEach(([style, tx, tz, sc, sd], tIdx) => {
    const tr = H.createStylizedTree(tracker, {
      style,
      scale: sc,
      seed: sd,
      withCreepingRoots: true,
      withGroundMound: true,
    });
    // 适度嵌入斜坡 -0.10m（H.createStylizedTree 自带 belowGround=0.18*sc 锚裙，完整露出 5 瓣雕塑板根与根际苔草！）
    const ty = tz < -7.2 ? (getHillHeight(tx, tz) - 0.10) : -0.02;
    tr.group.name = `glow_sheep_stylized_tree_${tIdx}_${style}`;
    tr.group.userData = tr.group.userData || {};
    tr.group.userData.isStylizedTree = true;
    tr.group.userData.treeStyle = style;
    tr.group.position.set(tx, ty, tz);
    group.add(tr.group);
    trees.push(tr);

    // 树脚顺坡柔和接触阴影 AO（紧贴草坡，锁定板根扎根重量感）
    createHillConformAO(tx, tz, 2.75 * sc, 2.35 * sc, 0.44, 0.032, `glow_sheep_tree_ao_${tIdx}`);
  });
  // 北坡主视野白桦/红枫/冰紫根际落叶与溪石自然接地簇
  if (typeof H.createGroundScatterCluster === 'function') {
    [
      { x: -8.25, z: -9.25, type: 'leaves', color: 0xd8c274, count: 14, radius: 1.35, seed: 741 },
      { x: -1.45, z: -9.55, type: 'leaves', color: 0xd8c274, count: 14, radius: 1.35, seed: 742 },
      { x: 4.1,   z: -11.2, type: 'leaves', color: 0xe6bf58, count: 14, radius: 1.35, seed: 743 },
      { x: 6.95,  z: -11.55, type: 'petals', color: 0xc4b5fd, count: 14, radius: 1.35, seed: 744 },
      { x: -7.95, z: -12.35, type: 'leaves', color: 0xc84c36, count: 14, radius: 1.35, seed: 745 },
      { x: -1.45, z: -9.45, type: 'pebbles', color: 0x6c7c8e, count: 6, radius: 0.85, seed: 746 },
    ].forEach((rs) => {
      const gy = getHillHeight(rs.x, rs.z);
      const cl = H.createGroundScatterCluster(tracker, {
        type: rs.type,
        count: rs.count,
        radius: rs.radius,
        scale: 0.80,
        color: rs.color,
        seed: rs.seed,
        y: 0.022,
      });
      cl.position.set(rs.x, gy, rs.z);
      group.add(cl);
    });
  }

  // 2.5 精雕牧坡风物群：山顶雕刻石长椅（前坡观星石椅 + 北坡山顶弧形观景石椅）、自然凿面苔藓砌石护岸、风化牧场木栅栏
  const carvedLimestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    color: 0xc2cedc,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.24,
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
  }));
  // P0-4：自然砌石护岸材质（消除蓝色双乘裸箱感，采用风化花岗岩 + 凹凸法线 + 世界法线顶面青苔 + 水线湿岸渐变！）
  const dryStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(graniteTex ? { map: graniteTex } : (carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {})),
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.03,
    envMapIntensity: 0.22,
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(1.05, 1.05) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
  }));
  applyWorldNormalMoss(THREE, dryStoneMat, 'dry_wall_embankment', 0.62);
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(dryStoneMat, {
      waterY: -0.22,
      below: 0.24,
      above: 0.56,
      darken: 0.44,
      wetRoughness: 0.24,
      mossColor: 0x204238,
      mossStrength: 0.28,
      cacheTag: 'gsh_dry_wall',
    });
  }
  const benchPlinthStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    color: 0x8d9aa6,
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 0.22,
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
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
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.08, 0.86)), benchPlinthStoneMat);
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

  // 主观星雕刻石长椅（彻底解耦桥头四重穿插：移至西岸开阔草缘 x: -9.85, z: -1.92，配同角度接地接触 AO！）
  const bench = createCarvedStoneBench({ withBackrest: true, scale: 1.0 });
  bench.name = 'glow_sheep_west_stone_bench';
  bench.position.set(-9.85, 0, -1.92);
  bench.rotation.y = 0.18;
  // P1-4：左岸观星石椅紧密贴地接触 AO（跟随长椅旋转角度）
  const westBenchAo = H.createContactShadowDecal(tracker, {
    width: 2.75,
    depth: 1.38,
    opacity: 0.48,
    y: 0.014,
    shape: 'rect',
    color: 0x08101e,
  });
  westBenchAo.name = 'west_stone_bench_ao';
  bench.add(westBenchAo);
  // 长椅上叠放的温暖羊绒披肩布卷（压柔米灰针织质感，防夜色过亮泛白）
  const shawlMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc8c0b4, roughness: 0.94, envMapIntensity: 0.18 }));
  const shawlRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 10)), shawlMat);
  shawlRoll.rotation.z = Math.PI * 0.5;
  shawlRoll.rotation.y = 0.14;
  shawlRoll.position.set(0.48, 0.72, 0.01);
  bench.add(shawlRoll);
  group.add(bench);

  // 北坡山顶观星台雕刻石长椅 + 深埋入坡梯形砌石观景台基 + P1-4 顺坡底部接触 AO（彻底消除中景石椅悬浮感！）
  const hillBenchX = -0.8;
  const hillBenchZ = -10.8;
  const hillBenchY = getHillHeight(hillBenchX, hillBenchZ) + 0.04;
  const hillBenchPlinthGroup = new THREE.Group();
  hillBenchPlinthGroup.name = 'glow_sheep_hilltop_bench_plinth';
  hillBenchPlinthGroup.position.set(hillBenchX, hillBenchY, hillBenchZ);
  hillBenchPlinthGroup.rotation.y = 0.12;
  // 梯形挡土砌石观景底座（顶 2.68 × 1.28m，底宽放坡 3.16 × 1.72m，深 0.76m 牢牢锚入北坡泥土！）
  const trapPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.95, 1.18, 0.76, 4));
  trapPlinthGeo.rotateY(Math.PI * 0.25);
  const trapPlinth = new THREE.Mesh(trapPlinthGeo, benchPlinthStoneMat);
  trapPlinth.scale.set(2.02, 1.0, 0.98);
  trapPlinth.position.y = -0.38;
  trapPlinth.receiveShadow = true;
  // 台面雕刻青石压顶板
  const trapCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.11, 1.34)), carvedLimestoneMat);
  trapCoping.position.y = -0.02;
  trapCoping.receiveShadow = true;
  // 台面柔边接触阴影（石椅座与台面之间）
  const hillBenchShadow = H.createContactShadowDecal(tracker, {
    width: 2.52,
    depth: 1.16,
    opacity: 0.48,
    y: 0.042,
    shape: 'rect',
    color: 0x07101e,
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
  // P1-4：北坡石椅台基底部与草坡交界顺坡接触 AO
  createHillConformAO(hillBenchX, hillBenchZ, 4.1, 2.55, 0.46, 0.036, 'hilltop_bench_base_ao');

  const hillTopBench = createCarvedStoneBench({ withBackrest: true, scale: 0.96 });
  hillTopBench.name = 'glow_sheep_hilltop_stone_bench';
  hillTopBench.position.set(hillBenchX, hillBenchY + 0.03, hillBenchZ);
  hillTopBench.rotation.y = 0.12;
  group.add(hillTopBench);

  // (b) P0-4：溪北自然凿面砌石护岸（全面升级替代深蓝裸长方体拼盒：高低错落阶梯叠砌 + 手凿倒角折面石块 + 顶面青苔 + 湿岸凹凸法线 + 墙脚 AO！）
  const chamferedStoneGeo = tracker.geo((() => {
    const gBlock = new THREE.BoxGeometry(1.0, 0.72, 0.64, 4, 3, 3);
    const bp = gBlock.attributes.position;
    for (let v = 0; v < bp.count; v++) {
      let vx = bp.getX(v);
      let vy = bp.getY(v);
      let vz = bp.getZ(v);
      // 四角自然倒角收圆（削去生硬直角长方体棱线）
      const ax = Math.abs(vx) / 0.5;
      const ay = Math.abs(vy) / 0.36;
      const az = Math.abs(vz) / 0.32;
      const cornerSoft = Math.max(0, ax * ay + ay * az + ax * az - 1.35) * 0.095;
      vx *= (1.0 - cornerSoft);
      vy *= (1.0 - cornerSoft * 0.95);
      vz *= (1.0 - cornerSoft);
      // 天然凿面石块微起伏肌理
      const chisel =
        Math.sin(vx * 7.8 + vy * 6.4) * 0.034 +
        Math.cos(vz * 8.6 - vx * 5.2) * 0.028 +
        Math.sin(vy * 11.0 + vz * 7.5) * 0.018;
      bp.setXYZ(v, vx + Math.sign(vx || 1) * chisel * 0.55, vy + chisel * 0.65, vz + Math.sign(vz || 1) * chisel * 0.75);
    }
    bp.needsUpdate = true;
    gBlock.computeVertexNormals();
    return gBlock;
  })());

  const dryWallRuns = [
    // 北岸星坡自然阶梯砌石护岸（三段高低错落顺坡蜿蜒，留出跨溪桥拱与风车山路）
    { x0: -17.4, x1: -8.8, zBase: -7.58, curveAmp: 0.38, onHill: true },
    { x0: -3.6, x1: 6.2, zBase: -7.70, curveAmp: 0.50, onHill: true },
    { x0: 13.4, x1: 18.4, zBase: -7.82, curveAmp: 0.34, onHill: true },
    // 南草坡东西侧翼低矮砌石矮坎
    { x0: -14.8, x1: -9.4, zBase: -2.68, curveAmp: 0.14, onHill: false },
    { x0: 16.0, x1: 18.4, zBase: -2.68, curveAmp: 0.10, onHill: false },
  ];

  const wallStones = [];
  const wallMosses = [];
  // 风化花岗岩暖灰/苔灰自然色阶（彻底告别统一深蓝塑料长方体！）
  const stonePalette = [0x8b9094, 0x7b8186, 0x999790, 0x6f777c, 0x848b8c, 0x77807c];

  dryWallRuns.forEach((run, rIdx) => {
    const len = run.x1 - run.x0;
    const cols = Math.max(4, Math.round(len / 0.68));
    // 护岸底部顺坡接触 AO 暗带
    if (run.onHill) {
      createHillConformAO((run.x0 + run.x1) * 0.5, run.zBase - run.curveAmp * 0.45, len + 0.9, 1.35, 0.36, 0.028, `dry_wall_ao_${rIdx}`);
    }
    for (let i = 0; i < cols; i++) {
      const u = (i + 0.5) / cols;
      // 两端自然低矮收坡、中段高低错落起伏（1–3 层错层砌石，彻底打破直尺平顶砖盒！）
      const endTaper = Math.sin(u * Math.PI);
      const waveStep = 0.5 + 0.5 * Math.sin(u * Math.PI * 3.2 + rIdx * 1.7);
      const localCourses = endTaper < 0.22 ? 1 : (endTaper > 0.45 && waveStep > 0.34 ? 3 : 2);
      for (let course = 0; course < localCourses; course++) {
        const isTop = course === localCourses - 1;
        const staggerU = (i + 0.5 + (course % 2 === 1 ? 0.38 : 0)) / cols;
        if (staggerU < 0.02 || staggerU > 0.98) continue;
        const sx = run.x0 + staggerU * len + (rng() - 0.5) * 0.08;
        const sz = run.zBase - Math.sin(staggerU * Math.PI) * run.curveAmp + (rng() - 0.5) * 0.14 - course * 0.04;
        const gy = run.onHill ? getHillHeight(sx, sz) : (sz < -2.65 ? -0.58 * Math.min(1, (-2.65 - sz) / 0.35) : 0);
        const bw = (len / cols) * (isTop ? (0.84 + rng() * 0.28) : (0.78 + rng() * 0.34));
        const bh = isTop ? (0.16 + rng() * 0.10) : (0.24 + rng() * 0.11);
        const bd = isTop ? (0.50 + rng() * 0.16) : (0.54 + rng() * 0.18);
        const sy = gy - 0.10 + course * 0.21 + bh * 0.42;
        const ry = (rng() - 0.5) * 0.26;
        const rx = (rng() - 0.5) * 0.11;
        const rz = (rng() - 0.5) * 0.10;
        wallStones.push({
          x: sx,
          y: sy,
          z: sz,
          sx: bw,
          sy: bh * 1.32,
          sz: bd * 1.42,
          rx,
          ry,
          rz,
          hex: stonePalette[(i + course * 2 + rIdx) % stonePalette.length],
        });

        // 在石缝与压顶石角自然塞入绒润绿苔簇（约 60% 概率）
        if (rng() > 0.40) {
          wallMosses.push({
            x: sx + (rng() - 0.5) * bw * 0.42,
            y: sy + bh * (isTop ? 0.50 : 0.42),
            z: sz + (rng() - 0.35) * bd * 0.38,
            sx: 0.14 + rng() * 0.22,
            sy: 0.042 + rng() * 0.045,
            sz: 0.12 + rng() * 0.18,
            ry: rng() * Math.PI * 2,
          });
        }
      }
    }
  });

  if (wallStones.length > 0) {
    const dryStoneInst = new THREE.InstancedMesh(chamferedStoneGeo, dryStoneMat, wallStones.length);
    dryStoneInst.name = 'glow_sheep_natural_stone_embankment';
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

  // (c) 3A 精雕榫卯风化牧场木栅栏（八角砌石基础墩 + 倒角榫卯方立柱 ~1.05m 协调身高 + 凿木横档/穿榫木销 + 锻铁箍带 + 北坡避树爬坡围栏）
  const fenceStoneFootingGeo = tracker.geo(new THREE.CylinderGeometry(0.115, 0.148, 0.34, 8));
  const fenceMortarCapGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.122, 0.06, 8));
  const postProfileGeo = tracker.geo(new THREE.CylinderGeometry(0.058, 0.070, 1.18, 8));
  const postCapGeo = tracker.geo(new THREE.ConeGeometry(0.074, 0.095, 8));
  const postNeckRingGeo = tracker.geo(new THREE.TorusGeometry(0.062, 0.011, 6, 12));
  const splitRailGeo = tracker.geo(new THREE.BoxGeometry(1.0, 0.082, 0.062));
  const tenonPegGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.115, 6));
  tenonPegGeo.rotateX(Math.PI * 0.5);
  const railBracketGeo = tracker.geo(new THREE.BoxGeometry(0.065, 0.098, 0.088));

  function buildWeatheredPastureFence({ x0, x1, z0, z1, segs = 4, onHill = false }) {
    const fg = new THREE.Group();
    const postPts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const fx = x0 + (x1 - x0) * t;
      const fz = z0 + (z1 - z0) * t;
      const gy = onHill ? getHillHeight(fx, fz) : (fz < -2.68 ? -0.58 * Math.min(1, (-2.68 - fz) / 0.35) : 0);
      const leanZ = (rng() - 0.5) * 0.035;
      const leanX = (rng() - 0.5) * 0.030;

      const pGrp = new THREE.Group();
      pGrp.position.set(fx, gy, fz);

      // 深扎坡体的八角石基墩与抹灰台帽（彻底杜绝坡地浮空！）
      const footing = new THREE.Mesh(fenceStoneFootingGeo, dryStoneMat);
      footing.position.y = -0.08;
      footing.receiveShadow = true;
      const mortarCap = new THREE.Mesh(fenceMortarCapGeo, carvedLimestoneMat);
      mortarCap.position.y = 0.11;
      mortarCap.receiveShadow = true;
      pGrp.add(footing, mortarCap);

      // 立柱主体（可见顶高 ~1.05m，柱帽 ~1.10m，与 1.65m 希尔维亚腰胸比例精准协调！）
      const shaftGrp = new THREE.Group();
      shaftGrp.rotation.set(leanX, rng() * 0.25, leanZ);
      const post = new THREE.Mesh(postProfileGeo, fenceWoodMat);
      post.position.y = 0.46;
      post.castShadow = true;
      post.receiveShadow = true;
      const cap = new THREE.Mesh(postCapGeo, fenceWoodMat);
      cap.position.y = 1.095;
      cap.castShadow = true;
      // 锻铁颈箍与上下榫槽托箍
      const ironBand = new THREE.Mesh(postNeckRingGeo, weatheredIronMat);
      ironBand.rotation.x = Math.PI * 0.5;
      ironBand.position.y = 0.96;
      const footMoss = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.11, 0)), starMossMat);
      footMoss.position.set(0.06, 0.03, 0.06);
      footMoss.scale.set(1.25, 0.42, 1.1);
      shaftGrp.add(post, cap, ironBand);
      pGrp.add(shaftGrp, footMoss);
      fg.add(pGrp);
      postPts.push({ x: fx, y: gy, z: fz });
    }

    // 逐跨连接倒角榫卯双层横档（0.44m / 0.84m）+ 节点铁卡与穿榫木销 + 端跨斜撑
    for (let i = 0; i < segs; i++) {
      const a = postPts[i];
      const b = postPts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const spanLen = Math.max(0.2, Math.hypot(dx, dy, dz));
      const yaw = Math.atan2(-dz, dx);
      const pitch = Math.atan2(dy, Math.max(0.001, Math.hypot(dx, dz)));

      [0.44, 0.84].forEach((ry, rIdx) => {
        const rail = new THREE.Mesh(splitRailGeo, fenceWoodMat);
        rail.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + ry, (a.z + b.z) * 0.5);
        rail.scale.set(spanLen + 0.04, 0.96 + rIdx * 0.08, 1.0);
        rail.rotation.order = 'YXZ';
        rail.rotation.y = yaw;
        rail.rotation.z = pitch + (rng() - 0.5) * 0.015;
        rail.castShadow = true;
        rail.receiveShadow = true;
        fg.add(rail);

        // 两端榫卯锻铁抱卡与穿榫木销钉
        for (const endPt of [a, b]) {
          const brk = new THREE.Mesh(railBracketGeo, weatheredIronMat);
          brk.position.set(endPt.x, endPt.y + ry, endPt.z);
          brk.rotation.y = yaw;
          const peg = new THREE.Mesh(tenonPegGeo, benchBrassMat);
          peg.position.set(endPt.x, endPt.y + ry, endPt.z);
          peg.rotation.y = yaw;
          fg.add(brk, peg);
        }
      });

      // 首尾端跨加设田园木栏榫卯斜撑
      if (i === 0 || i === segs - 1) {
        const diagLen = Math.hypot(spanLen, 0.42);
        const diag = new THREE.Mesh(splitRailGeo, fenceWoodMat);
        diag.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + 0.64, (a.z + b.z) * 0.5);
        diag.scale.set(diagLen * 0.90, 0.72, 0.78);
        diag.rotation.order = 'YXZ';
        diag.rotation.y = yaw;
        diag.rotation.z = pitch + (i === 0 ? 0.24 : -0.24);
        fg.add(diag);
      }
    }

    group.add(fg);
    return fg;
  }

  // 南溪岸田园风化牧场木栅栏（稳落平坡边沿 z = -2.66 保证全高 1.05m 零陷坡，与东侧风铃木桩保持 >= 2.0m 净空）
  buildWeatheredPastureFence({ x0: -2.8, x1: 2.2, z0: -2.66, z1: -2.66, segs: 4, onHill: false });
  buildWeatheredPastureFence({ x0: 8.2, x1: 11.35, z0: -2.66, z1: -2.66, segs: 3, onHill: false });
  // 北坡草丘远牧场蜿蜒风化木栅栏（精确绕避 oak #4 (-4.8,-10.4) 与 birchGold #5 (4.1,-11.2) 树根区 >= 1.25m 零穿树，且保留桥北完整通道！）
  buildWeatheredPastureFence({ x0: -11.4, x1: -7.42, z0: -10.4, z1: -10.78, segs: 3, onHill: true });
  buildWeatheredPastureFence({ x0: -4.85, x1: -2.45, z0: -11.65, z1: -11.42, segs: 2, onHill: true });
  buildWeatheredPastureFence({ x0: 2.0, x1: 6.6, z0: -9.65, z1: -9.85, segs: 3, onHill: true });

  // 霁馆竹灯小径标桩（x: -16.1, z: -2.55 — 补齐竹节环、河卵石基座、榫卯斜撑与纸灯笼细竹骨架）
  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3f6e49, roughness: 0.65 }));
  const bambooNodeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c8c62, roughness: 0.58 }));
  const bambooFooting = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.20, 0.18, 8)), dryStoneMat);
  bambooFooting.position.set(-16.1, 0.06, -2.55);
  const bambooPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.068, 1.98, 10)), bambooMat);
  bambooPost.position.set(-16.1, 0.99, -2.55);
  bambooPost.castShadow = true;
  const bambooArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.60, 8)), bambooMat);
  bambooArm.rotation.z = Math.PI * 0.5;
  bambooArm.position.set(-15.84, 1.84, -2.55);
  const bambooBrace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 6)), bambooMat);
  bambooBrace.position.set(-15.96, 1.70, -2.55);
  bambooBrace.rotation.z = -Math.PI * 0.25;
  const bambooNodeGeo = tracker.geo(new THREE.TorusGeometry(0.064, 0.011, 6, 12));
  [0.42, 0.86, 1.32, 1.76].forEach((ny) => {
    const nd = new THREE.Mesh(bambooNodeGeo, bambooNodeMat);
    nd.rotation.x = Math.PI * 0.5;
    nd.position.set(-16.1, ny, -2.55);
    group.add(nd);
  });
  const paperLanternMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7e0,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.96,
    roughness: 0.4,
  }));
  const paperLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.135, 0.34, 12)), paperLanternMat);
  paperLantern.position.set(-15.60, 1.56, -2.55);
  // 补齐 0.06m 吊绳、上下竹箍压盖与 6 根精致弧形灯笼竹骨（零浮空）
  const paperLanternCapGeo = tracker.geo(new THREE.CylinderGeometry(0.146, 0.146, 0.024, 12));
  const paperLanternTopCap = new THREE.Mesh(paperLanternCapGeo, bambooMat);
  paperLanternTopCap.position.set(-15.60, 1.73, -2.55);
  const paperLanternBotCap = new THREE.Mesh(paperLanternCapGeo, bambooMat);
  paperLanternBotCap.position.set(-15.60, 1.39, -2.55);
  const paperLanternCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6)), fenceWoodMat);
  paperLanternCord.position.set(-15.60, 1.79, -2.55);
  const paperLanternRibGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 5));
  for (let r = 0; r < 6; r++) {
    const ra = (r / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(paperLanternRibGeo, bambooMat);
    rib.position.set(-15.60 + Math.cos(ra) * 0.140, 1.56, -2.55 + Math.sin(ra) * 0.140);
    group.add(rib);
  }
  group.add(bambooFooting, bambooPost, bambooArm, bambooBrace, paperLantern, paperLanternTopCap, paperLanternBotCap, paperLanternCord);

  // 2.6 风铃木标桩（移至东岸开阔坡缘 x: 13.45, z: -2.30，配石基座、榫卯曲撑、铜帽横梁与多面晶体风铃吊坠！）
  const chimePostGroup = new THREE.Group();
  chimePostGroup.position.set(13.45, 0, -2.30);
  const chimeFooting = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.21, 0.20, 8)), dryStoneMat);
  chimeFooting.position.y = 0.08;
  const chimePost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.078, 2.08, 8)), fenceWoodMat);
  chimePost.position.y = 1.04;
  chimePost.castShadow = true;
  const chimePostCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.086, 0.12, 8)), weatheredIronMat);
  chimePostCap.position.y = 2.14;
  const chimeCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.075, 0.075)), fenceWoodMat);
  chimeCross.position.set(0.26, 1.92, 0);
  const chimeKnee = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.048, 0.048)), fenceWoodMat);
  chimeKnee.position.set(0.16, 1.76, 0);
  chimeKnee.rotation.z = Math.PI * 0.25;
  const chimeCrossCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 8, 8)), benchBrassMat);
  chimeCrossCap.position.set(0.71, 1.92, 0);
  const chimeCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.074, 0.014, 6, 12)), weatheredIronMat);
  chimeCollar.rotation.x = Math.PI * 0.5;
  chimeCollar.position.y = 1.92;
  chimePostGroup.add(chimeFooting, chimePost, chimePostCap, chimeCross, chimeKnee, chimeCrossCap, chimeCollar);
  const chimeBellMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 0.42,
    roughness: 0.25,
    metalness: 0.86,
  }));
  const chimeCordMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6d4a8,
    roughness: 0.52,
    metalness: 0.25,
  }));
  const chimeCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbdeeff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.34,
    roughness: 0.12,
    metalness: 0.14,
    clearcoat: 0.95,
    transparent: true,
    opacity: 0.88,
  }));
  const chimeCordGeo = tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.42, 5));
  const chimeEyeletGeo = tracker.geo(new THREE.TorusGeometry(0.014, 0.004, 5, 10));
  const chimeDomeGeo = tracker.geo(new THREE.SphereGeometry(0.032, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const chimeCrystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));
  const windChimes = [];
  for (let i = 0; i < 3; i++) {
    const chPivot = new THREE.Group();
    chPivot.position.set(0.06 + i * 0.26, 1.88, 0);
    // 贯通横梁底 -> 钟穹顶 -> 风铃管 -> 切面水晶风捕坠（零管/坠浮空）
    const cord = new THREE.Mesh(chimeCordGeo, chimeCordMat);
    cord.position.y = -0.20;
    const eyelet = new THREE.Mesh(chimeEyeletGeo, chimeBellMat);
    eyelet.position.y = 0.006;
    const dome = new THREE.Mesh(chimeDomeGeo, chimeBellMat);
    dome.position.y = -0.06;
    const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.044, 0.24 + i * 0.04, 10)), chimeBellMat);
    tube.position.y = -0.18 - i * 0.02;
    const crystalCatcher = new THREE.Mesh(chimeCrystalGeo, chimeCrystalMat);
    crystalCatcher.scale.set(0.72, 1.65, 0.45);
    crystalCatcher.position.y = -0.45 - i * 0.02;
    chPivot.add(cord, eyelet, dome, tube, crystalCatcher);
    chimePostGroup.add(chPivot);
    windChimes.push({ pivot: chPivot, phase: i * 1.45 });
  }
  group.add(chimePostGroup);

  // 右侧山脊北风堡迎风引路石基木桩（x: 18.1, z: -1.4，石堆基座 + 铜箍冠饰 + 弧面风拂蓝金丝带，全域零路牌文字板）
  const wayMarkerGroup = new THREE.Group();
  wayMarkerGroup.position.set(18.1, 0, -1.4);
  const wayCairnBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.34, 0.28, 8)), dryStoneMat);
  wayCairnBase.position.y = 0.12;
  const wayCairnTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.22, 0.16, 8)), carvedLimestoneMat);
  wayCairnTop.position.y = 0.32;
  const wayPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.098, 2.28, 8)), fenceWoodMat);
  wayPost.position.y = 1.24;
  wayPost.castShadow = true;
  const wayCollarA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.014, 6, 14)), benchBrassMat);
  wayCollarA.rotation.x = Math.PI * 0.5;
  wayCollarA.position.y = 2.04;
  const wayCollarB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.086, 0.012, 6, 14)), benchBrassMat);
  wayCollarB.rotation.x = Math.PI * 0.5;
  wayCollarB.position.y = 1.84;
  const wayFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), benchBrassMat);
  wayFinial.scale.set(0.8, 1.45, 0.8);
  wayFinial.position.y = 2.46;
  const makeCurvedStreamerGeo = (len, w, droop) => {
    const g = tracker.geo(new THREE.PlaneGeometry(len, w, 10, 2));
    const p = g.attributes.position;
    for (let vi = 0; vi < p.count; vi++) {
      const lx = p.getX(vi) - len * 0.5; // 0 at right (post) -> -len at tip
      const u = Math.min(1, Math.max(0, -lx / len));
      const py = p.getY(vi) * (1.0 - u * 0.35) - u * u * droop + Math.sin(u * Math.PI * 2.2) * 0.026 * u;
      const pz = Math.sin(u * Math.PI * 1.8) * 0.055 * u;
      p.setXYZ(vi, lx, py, pz);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  };
  const streamerBlue = new THREE.Mesh(
    makeCurvedStreamerGeo(0.72, 0.14, 0.14),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x26549c, roughness: 0.78, side: THREE.DoubleSide }))
  );
  streamerBlue.position.set(-0.06, 2.04, 0.02);
  streamerBlue.rotation.y = -0.18;
  const streamerGold = new THREE.Mesh(
    makeCurvedStreamerGeo(0.56, 0.10, 0.12),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdfc072, roughness: 0.72, side: THREE.DoubleSide }))
  );
  streamerGold.position.set(-0.06, 1.84, 0.03);
  streamerGold.rotation.y = -0.12;
  wayMarkerGroup.add(wayCairnBase, wayCairnTop, wayPost, wayCollarA, wayCollarB, wayFinial, streamerBlue, streamerGold);
  group.add(wayMarkerGroup);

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
  // 4.1 创建 8 只形态各异、灵动可爱的 3D 萤尾羊（按 1.65m 希尔维亚精细校准肩高 ~0.75-0.85m，杜绝过曝与穿台！）
  const sheepConfigs = [
    // #0 领头萤尾羊（发光天蓝飘带 + 柔美羊耳 + 小铜铃，肩高 ~0.83m，位于主舞台中央前景侧亲近玩家）
    { x: 0.65, z: 1.15, scale: 0.88, isLeader: true, tailHue: 0x86efac, coreHue: 0xfde68a, woolTint: 0xfbf9f3, orbitRing: 0, phase: 0.0 },
    { x: -1.7, z: -0.9, scale: 0.82, isLeader: false, tailHue: 0xbef264, coreHue: 0xfef08a, woolTint: 0xf8f6ef, orbitRing: 0, phase: 0.78 },
    { x: 2.15, z: 0.65, scale: 0.79, isLeader: false, tailHue: 0x6ee7b7, coreHue: 0xfde68a, woolTint: 0xf6f3ea, orbitRing: 0, phase: 1.57 },
    { x: -4.2, z: -1.1, scale: 0.83, isLeader: false, tailHue: 0xd9f99d, coreHue: 0xfef08a, woolTint: 0xfaf7f2, orbitRing: 0, phase: 2.36 },
    { x: 3.15, z: 1.38, scale: 0.77, isLeader: false, tailHue: 0xa7f3d0, coreHue: 0xfde68a, woolTint: 0xf9f6f0, orbitRing: 1, phase: 3.14 },
    { x: -6.9, z: 0.65, scale: 0.81, isLeader: false, tailHue: 0xfde047, coreHue: 0xfef3c7, woolTint: 0xf5f2e9, orbitRing: 1, phase: 3.92 },
    { x: 8.05, z: 1.05, scale: 0.78, isLeader: false, tailHue: 0x99f6e4, coreHue: 0xfef08a, woolTint: 0xfbf9f4, orbitRing: 1, phase: 4.71 },
    { x: -9.4, z: 0.55, scale: 0.80, isLeader: false, tailHue: 0xbef264, coreHue: 0xfde68a, woolTint: 0xf7f4ec, orbitRing: 1, phase: 5.5 },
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
      // P1 穿模清零：#4/#6 游荡半径严格压至 0.65，#1/#2 避开茶桌与篝火，零侵入观星圆石台！
      wanderRadius: cfg.isLeader
        ? 0.42
        : (idx === 2 ? 0.52 : (idx === 4 || idx === 6 ? 0.65 : (idx === 1 ? 0.72 : (0.85 + rng() * 0.45)))),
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

  // 16 块环绕台缘的倒角梯形浮雕石压顶块（ExtrudeGeometry 真正石作线脚，彻底告别粗糙方盒！）
  const daisCurbShape = new THREE.Shape();
  daisCurbShape.moveTo(-0.24, -0.12);
  daisCurbShape.lineTo(0.24, -0.12);
  daisCurbShape.lineTo(0.20, 0.12);
  daisCurbShape.lineTo(-0.20, 0.12);
  daisCurbShape.closePath();
  const daisCurbGeo = tracker.geo(new THREE.ExtrudeGeometry(daisCurbShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  }));
  daisCurbGeo.rotateX(-Math.PI * 0.5);
  daisCurbGeo.translate(0, -0.055, 0);
  for (let c = 0; c < 16; c++) {
    const ca = (c / 16) * Math.PI * 2;
    const curb = new THREE.Mesh(daisCurbGeo, c % 2 === 0 ? carvedLimestoneMat : dryStoneMat);
    curb.position.set(Math.cos(ca) * 1.66, 0.20, Math.sin(ca) * 1.66);
    curb.rotation.y = -ca + Math.PI * 0.5;
    curb.receiveShadow = true;
    curb.castShadow = true;
    ridgePlatform.add(curb);
  }

  // 台面雕刻风神星盘石面（深嵌放射石缝法线 + 0.72~0.92 物理哑光石材粗糙度图，彻底告别光滑塑料圆盘！）
  const windDaisSlatePbr = createWindDaisSlatePbr(THREE, tracker);
  const daisTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: windStoneTex,
    emissiveMap: windStoneTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.28,
    roughness: 1.0,
    roughnessMap: windDaisSlatePbr.roughnessMap,
    metalness: 0.03,
    envMapIntensity: 0.24,
    normalMap: windDaisSlatePbr.normalMap || windStoneNorm || null,
    normalScale: new THREE.Vector2(1.18, 1.18),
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

  // 观星台东北缘精雕车床石柱底座 + 缓慢旋转的黄铜观星浑天仪（紧贴外侧不挡玩家站立中央与夜空！）
  const astroPlinth = new THREE.Group();
  astroPlinth.position.set(1.36, 0.24, -0.84);
  const astroBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.20, 0.07),
    new THREE.Vector2(0.15, 0.12),
    new THREE.Vector2(0.125, 0.34),
    new THREE.Vector2(0.165, 0.40),
    new THREE.Vector2(0.175, 0.45),
    new THREE.Vector2(0.002, 0.45),
  ];
  const astroBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(astroBaseProfile, 14)), carvedLimestoneMat);
  astroBase.castShadow = true;
  astroBase.receiveShadow = true;
  const astroCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.014, 6, 18)), benchBrassMat);
  astroCollar.rotation.x = Math.PI * 0.5;
  astroCollar.position.y = 0.44;
  const astroStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.044, 0.22, 10)), benchBrassMat);
  astroStem.position.y = 0.54;
  const armillaryPivot = new THREE.Group();
  armillaryPivot.position.y = 0.74;
  const armRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.015, 8, 28)), benchBrassMat);
  const armRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.012, 8, 24)), benchBrassMat);
  armRingB.rotation.y = Math.PI * 0.5;
  const armRingC = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.12, 0.01, 6, 20)), benchBrassMat);
  armRingC.rotation.x = 0.65;
  const armCoreStar = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.042, 0)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.84,
      roughness: 0.18,
    }))
  );
  armillaryPivot.add(armRingA, armRingB, armRingC, armCoreStar);
  astroPlinth.add(astroBase, astroCollar, astroStem, armillaryPivot);
  ridgePlatform.add(astroPlinth);
  armillaryRings.push({ pivot: armillaryPivot, ringA: armRingA, ringB: armRingB, ringC: armRingC });

  // P1-3：观星石台边缘 3 根差异化雕花风向燕尾丝绸飘旗（去复制粘贴：各自独立杆高、旗长微差、燕尾叉深、波浪相位与风动褶皱！）
  function buildSwallowtailFlagGeo(len, hoistH, notchDepth) {
    const segX = 18;
    const segY = 4;
    const posArr = [];
    const uvArr = [];
    const idxArr = [];
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const x = u * len;
      const halfH = hoistH * 0.5 * (1.0 - u * 0.50);
      for (let iy = 0; iy <= segY; iy++) {
        const v = iy / segY;
        const centered = v * 2.0 - 1.0;
        const notchFactor = Math.max(0, (u - 0.70) / 0.30);
        const notchPull = (1.0 - Math.abs(centered)) * notchFactor * notchDepth;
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
    return tracker.geo(gFlag);
  }

  const ridgeFlagSpecs = [
    {
      ang: -Math.PI * 0.84,
      poleH: 1.16,
      len: 0.74,
      hoistH: 0.165,
      notch: 0.12,
      phase: 0.35,
      freqA: 6.2,
      freqB: 11.4,
      foldAmp: 0.072,
      droop: 0.056,
      baseYaw: 0.10,
      yawSpeed: 1.32,
      colHoist: 0x1652d8,
      colMid: 0x4f95f2,
      colTip: 0xd4ecfc,
    },
    {
      ang: -Math.PI * 0.52,
      poleH: 1.36,
      len: 0.98,
      hoistH: 0.205,
      notch: 0.20,
      phase: 2.55,
      freqA: 8.1,
      freqB: 15.2,
      foldAmp: 0.094,
      droop: 0.042,
      baseYaw: 0.36,
      yawSpeed: 1.68,
      colHoist: 0x1c45b8,
      colMid: 0x64a8fa,
      colTip: 0xe2f4ff,
    },
    {
      ang: -Math.PI * 0.21,
      poleH: 1.24,
      len: 0.86,
      hoistH: 0.175,
      notch: 0.15,
      phase: 4.85,
      freqA: 7.0,
      freqB: 13.0,
      foldAmp: 0.082,
      droop: 0.064,
      baseYaw: -0.06,
      yawSpeed: 1.48,
      colHoist: 0x1f62e6,
      colMid: 0x589ff6,
      colTip: 0xcbe8fc,
    },
  ];

  for (let i = 0; i < ridgeFlagSpecs.length; i++) {
    const fs = ridgeFlagSpecs[i];
    const px = Math.cos(fs.ang) * 1.56;
    const pz = Math.sin(fs.ang) * 1.56;
    const poleTopY = 0.12 + fs.poleH;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.021, 0.033, fs.poleH, 8)), fenceWoodMat);
    pole.position.set(px, 0.12 + fs.poleH * 0.5, pz);
    const poleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.008, 6, 12)), benchBrassMat);
    poleRing.rotation.x = Math.PI * 0.5;
    poleRing.position.set(px, poleTopY - 0.12, pz);
    const poleCap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 0)), benchBrassMat);
    poleCap.position.set(px, poleTopY + 0.02, pz);

    const pennantGeo = buildSwallowtailFlagGeo(fs.len, fs.hoistH, fs.notch);
    const pennantMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uWind: { value: 0.35 },
        uUpdraft: { value: 0 },
        uPhase: { value: fs.phase },
        uFreqA: { value: fs.freqA },
        uFreqB: { value: fs.freqB },
        uFoldAmp: { value: fs.foldAmp },
        uDroop: { value: fs.droop },
        uColHoist: { value: new THREE.Color(fs.colHoist) },
        uColMid: { value: new THREE.Color(fs.colMid) },
        uColTip: { value: new THREE.Color(fs.colTip) },
        uColTrim: { value: new THREE.Color(0xe8c776) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uWind;
        uniform float uUpdraft;
        uniform float uPhase;
        uniform float uFreqA;
        uniform float uFreqB;
        uniform float uFoldAmp;
        uniform float uDroop;
        varying vec2 vUv;
        varying float vFold;
        void main() {
          vUv = uv;
          vec3 p = position;
          // 严格锁死旗杆端 x=0 零偏移，三面旗帜各自展开差异化丝绸风动波浪与斜向褶皱
          float pin = uv.x * uv.x;
          float spd = 3.0 + uWind * 3.8 + uUpdraft * 3.5;
          float primaryW = sin(uv.x * uFreqA - uTime * spd + uPhase + (uv.y - 0.5) * 1.15);
          float creaseW = cos(uv.x * uFreqB - uTime * (spd * 1.38) + uPhase * 1.65 - (uv.y - 0.5) * 2.1);
          float waveZ = primaryW * (uFoldAmp + uWind * 0.072) + creaseW * (uFoldAmp * 0.34);
          float liftY = sin(uv.x * (uFreqA * 0.72) - uTime * (spd * 0.74) + uPhase * 1.2) * 0.036 + uUpdraft * 0.18 * uv.x;
          float droopY = -uDroop * (1.0 - min(1.0, uWind * 0.78 + uUpdraft)) * uv.x * uv.x;
          p.z += waveZ * pin;
          p.y += (liftY + droopY) * uv.x;
          vFold = primaryW * 0.65 + creaseW * 0.35;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColHoist;
        uniform vec3 uColMid;
        uniform vec3 uColTip;
        uniform vec3 uColTrim;
        varying vec2 vUv;
        varying float vFold;
        void main() {
          vec3 col = mix(uColHoist, uColMid, smoothstep(0.05, 0.58, vUv.x));
          col = mix(col, uColTip, smoothstep(0.55, 0.96, vUv.x));
          // 风动丝绸褶皱明暗立体起伏
          float foldShade = 0.88 + 0.18 * vFold * smoothstep(0.08, 0.75, vUv.x);
          col *= foldShade;
          // 上下细腻香槟金滚边
          float edgeBorder = smoothstep(0.11, 0.02, vUv.y) + smoothstep(0.89, 0.98, vUv.y);
          col = mix(col, uColTrim, clamp(edgeBorder, 0.0, 1.0) * 0.75);
          float alpha = mix(0.88, 0.64, vUv.x);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));

    const rib = new THREE.Mesh(pennantGeo, pennantMat);
    rib.name = `ridge_blue_pennant_${i}`;
    rib.position.set(px, poleTopY - 0.12, pz);
    rib.rotation.y = fs.baseYaw;
    ridgePlatform.add(pole, poleRing, poleCap, rib);
    windRibbons.push({
      mesh: rib,
      mat: pennantMat,
      baseYaw: fs.baseYaw,
      phase: fs.phase,
      yawSpeed: fs.yawSpeed,
      len: fs.len,
    });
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

  // 4.5 微交互 ④ 装置：精雕榫卯 A 字架山脊风车牵引绞盘（石础底座 + 锻铁轴承座 + 棘轮齿轮 + 车床木柄曲摇把，x: 11.2, z: -1.4）
  const winchGroup = new THREE.Group();
  winchGroup.position.set(11.2, 0, -1.4);
  const winchFootGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.14, 0.72));
  const winchLegGeo = tracker.geo(new THREE.BoxGeometry(0.11, 1.04, 0.11));
  const winchPillowGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.14, 0.18));
  [-0.44, 0.44].forEach((wx) => {
    const foot = new THREE.Mesh(winchFootGeo, dryStoneMat);
    foot.position.set(wx, 0.06, 0);
    foot.receiveShadow = true;
    // A 字榫卯双斜腿 + 横撑梁
    const legF = new THREE.Mesh(winchLegGeo, fenceWoodMat);
    legF.position.set(wx, 0.54, 0.14);
    legF.rotation.x = -0.22;
    legF.castShadow = true;
    const legB = new THREE.Mesh(winchLegGeo, fenceWoodMat);
    legB.position.set(wx, 0.54, -0.14);
    legB.rotation.x = 0.22;
    legB.castShadow = true;
    const tieBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.09, 0.44)), fenceWoodMat);
    tieBar.position.set(wx, 0.36, 0);
    const pillow = new THREE.Mesh(winchPillowGeo, weatheredIronMat);
    pillow.position.set(wx, 0.92, 0);
    winchGroup.add(foot, legF, legB, tieBar, pillow);
  });
  // 下横连枋 + 锻铁主轴 + 法兰木滚筒 + 棘轮齿轮与止逆爪
  const winchTieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.09, 0.10)), fenceWoodMat);
  winchTieBeam.position.set(0, 0.36, 0.14);
  const winchAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 1.18, 10)), weatheredIronMat);
  winchAxle.rotation.z = Math.PI * 0.5;
  winchAxle.position.y = 0.92;
  const winchDrum = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.165, 0.165, 0.72, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8f6b47, roughness: 0.85 }))
  );
  winchDrum.rotation.z = Math.PI * 0.5;
  winchDrum.position.y = 0.92;
  winchDrum.castShadow = true;
  const drumFlangeGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.032, 16));
  drumFlangeGeo.rotateZ(Math.PI * 0.5);
  [-0.36, 0.36].forEach((fx) => {
    const fl = new THREE.Mesh(drumFlangeGeo, weatheredIronMat);
    fl.position.set(fx, 0.92, 0);
    winchGroup.add(fl);
  });
  // 左侧棘轮齿轮环与 8 齿
  const ratchetRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.022, 6, 16)), benchBrassMat);
  ratchetRim.rotation.y = Math.PI * 0.5;
  ratchetRim.position.set(-0.54, 0.92, 0);
  const toothGeo = tracker.geo(new THREE.BoxGeometry(0.024, 0.045, 0.036));
  for (let t = 0; t < 8; t++) {
    const ta = (t / 8) * Math.PI * 2;
    const th = new THREE.Mesh(toothGeo, weatheredIronMat);
    th.position.set(-0.54, 0.92 + Math.cos(ta) * 0.195, Math.sin(ta) * 0.195);
    th.rotation.x = ta;
    winchGroup.add(th);
  }
  // 右侧锻铁曲柄臂与车床木握柄
  const crankArm = new THREE.Group();
  crankArm.position.set(0.56, 0.92, 0);
  const crankBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.34, 0.056)), weatheredIronMat);
  crankBar.position.set(0, 0.14, 0);
  const crankHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.032, 0.22, 10)), fenceWoodMat);
  crankHandle.rotation.z = Math.PI * 0.5;
  crankHandle.position.set(0.12, 0.29, 0);
  const crankCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 8, 8)), benchBrassMat);
  crankCap.position.set(0.23, 0.29, 0);
  crankArm.add(crankBar, crankHandle, crankCap);
  winchGroup.add(winchTieBeam, winchAxle, winchDrum, ratchetRim, crankArm);
  group.add(winchGroup);

  // V3 精修：彻底消除从风车斜拉向右下角横穿半个屏幕的细黑斜线！
  // 改为绞盘滚筒缠绕麻绳 + 紧贴绞盘旁的低矮短系缆锚柱（短绳仅在 0.85m 范围内自然垂弧系固，并由风脉石导槽传力）
  const winchRopeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7a624a, roughness: 0.92 }));
  const winchCoilGeo = tracker.geo(new THREE.TorusGeometry(0.182, 0.022, 6, 16));
  for (let c = -2; c <= 2; c++) {
    const coil = new THREE.Mesh(winchCoilGeo, winchRopeMat);
    coil.rotation.y = Math.PI * 0.5;
    coil.position.set(c * 0.088, 0.92, 0);
    winchGroup.add(coil);
  }
  const winchBollard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, 0.62, 8)), fenceWoodMat);
  winchBollard.position.set(0, 0.28, -0.82);
  const winchBollardRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.022, 6, 12)), winchRopeMat);
  winchBollardRing.rotation.x = Math.PI * 0.5;
  winchBollardRing.position.set(0, 0.44, -0.82);
  const winchStoneGuide = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.46, 0.12, 0.52)),
    dryStoneMat
  );
  winchStoneGuide.position.set(0, 0.04, -0.82);
  const shortWinchRopeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.92, -0.14),
    new THREE.Vector3(0, 0.56, -0.48),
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

  // 4.6 P0-4：星尘浅溪西岸天然苔岩星纹河石堆 + 可视化抛石飞轨（x: -8.2, z: -1.4，彻底替换无纹理惨白扁平圆球斑块！）
  const pebblePileGroup = new THREE.Group();
  pebblePileGroup.name = 'glow_sheep_star_pebble_cairn';
  pebblePileGroup.position.set(-8.2, 0, -1.4);
  pebblePileGroup.add(H.createContactShadowDecal(tracker, {
    width: 0.92,
    depth: 0.84,
    opacity: 0.40,
    y: 0.012,
    color: 0x07101e,
  }));
  // 底部 3 块天然苔岩承托窝
  [
    [-0.18, 0.04, 0.10, 0.56, 0.34, 0.48, 0.4],
    [0.19, 0.038, 0.08, 0.52, 0.30, 0.44, 1.7],
    [0.02, 0.045, -0.17, 0.60, 0.36, 0.46, 2.9],
  ].forEach(([rx, ry, rz, sx, sy, sz, rot]) => {
    const cradleRock = new THREE.Mesh(sculptedBankRockGeo, bankRockMat);
    cradleRock.position.set(rx, ry, rz);
    cradleRock.scale.set(sx, sy, sz);
    cradleRock.rotation.y = rot;
    cradleRock.receiveShadow = true;
    pebblePileGroup.add(cradleRock);
  });
  // 5 枚有纹理雕刻切面蓝灰河石（带花岗岩纹理与克制微蓝星脉，绝不发白过曝！）
  const sculptedPebbleGeo = tracker.geo((() => {
    const gPeb = new THREE.DodecahedronGeometry(0.085, 2);
    const pp = gPeb.attributes.position;
    for (let v = 0; v < pp.count; v++) {
      const vx = pp.getX(v), vy = pp.getY(v), vz = pp.getZ(v);
      const n = 1.0 + Math.sin(vx * 18.0 + vz * 14.0) * 0.08 + Math.cos(vy * 20.0) * 0.06;
      pp.setXYZ(v, vx * 1.18 * n, vy * 0.62 * n, vz * 0.94 * n);
    }
    pp.needsUpdate = true;
    gPeb.computeVertexNormals();
    return gPeb;
  })());
  const glowPebbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(graniteTex ? { map: graniteTex } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.7, 0.7) } : {}),
    color: 0x5c7694,
    emissive: new THREE.Color(0x3b82f6),
    emissiveIntensity: 0.24,
    roughness: 0.72,
    metalness: 0.06,
    envMapIntensity: 0.24,
  }));
  [
    [-0.10, 0.075, 0.05, 1.05, 0.2],
    [0.09, 0.072, 0.06, 0.94, 1.4],
    [-0.02, 0.082, -0.07, 1.12, 2.5],
    [0.13, 0.065, -0.05, 0.84, 0.8],
    [0.01, 0.135, 0.01, 0.88, 1.9],
  ].forEach(([px, py, pz, sc, ry]) => {
    const gp = new THREE.Mesh(sculptedPebbleGeo, glowPebbleMat);
    gp.position.set(px, py, pz);
    gp.scale.setScalar(sc);
    gp.rotation.set(0.12, ry, -0.08);
    gp.receiveShadow = true;
    pebblePileGroup.add(gp);
  });
  group.add(pebblePileGroup);

  // 飞行的星纹鹅卵石动画实体（平时隐藏，交互投掷时划过浅溪）
  const flyingPebble = new THREE.Mesh(sculptedPebbleGeo, glowPebbleMat);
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
    const mk = H.createFloorMarker(tracker, { color, radius: 0.65, isPortal: false, opacity: 0.22, showIdleGem: false });
    mk.group.position.set(x, 0, z);
    if (mk.gem) mk.gem.visible = false;
    group.add(mk.group);
    applyFloorMarkerProximity(mk, x, z, -1.2, 1.45, false);
    microMarkers.push({ mk, x, z });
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
    const px = typeof env.playerX === 'number' ? env.playerX : -1.2;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : 1.45;

    // 交互计时器衰减
    if (galaxyHerdingTimer > 0) galaxyHerdingTimer = Math.max(0, galaxyHerdingTimer - step);
    if (windUpdraftTimer > 0) windUpdraftTimer = Math.max(0, windUpdraftTimer - step);
    if (windmillBoostTimer > 0) windmillBoostTimer = Math.max(0, windmillBoostTimer - step);

    const herdingFactor = Math.min(1, galaxyHerdingTimer / 1.4);
    const updraftFactor = Math.min(1, windUpdraftTimer / 1.2);
    const millBoostFactor = Math.min(1, windmillBoostTimer / 1.5);
    const totalWind = baseWind + millBoostFactor * 0.95 + updraftFactor * 1.1;

    // 0. 晴夜关闭湿地面层门控 & 主角希尔维亚双层双靴 Contact Shadow 实时跟脚
    syncWetGroundOverlay(elapsed, env);
    if (playerContactShadow) {
      playerContactShadow.position.set(px, 0.026, pz);
    }

    // 1. 更新权威出口与 5 处微交互地面光环（玩家近距渐显，与 props.js 一致）
    for (let i = 0; i < portalMarkerEntries.length; i++) {
      const pm = portalMarkerEntries[i];
      pm.mk.update(elapsed + i * 0.5);
      applyFloorMarkerProximity(pm.mk, pm.x, pm.z, px, pz, true);
    }
    for (let i = 0; i < microMarkers.length; i++) {
      const mm = microMarkers[i];
      mm.mk.update(elapsed + i * 0.6);
      applyFloorMarkerProximity(mm.mk, mm.x, mm.z, px, pz, false);
    }

    // 2. 更新石灯、浅溪（联动昼夜田园灯倒影强度）、野花草甸、树木、北坡灌木与远坡丘陵 PBR Shader
    for (let i = 0; i < lanterns.length; i++) lanterns[i].update(elapsed, env);
    const lPosUniform = starStream.uniforms && starStream.uniforms.uLanternPos && starStream.uniforms.uLanternPos.value;
    if (lPosUniform) {
      const lGain = Math.min(1.0, 0.12 + duskF * 0.58 + nightF * 0.88);
      for (let i = 0; i < streamLanternBaseIntensities.length && i < lPosUniform.length; i++) {
        lPosUniform[i].w = streamLanternBaseIntensities[i] * lGain;
      }
    }
    starStream.update(elapsed, env);

    // 驱动草甸 GPU Gerstner 柔风浪 & Option A v3 树木原生 GPU 叶冠摆动（严禁整体倾斜树根导致雕塑板根离地！）
    if (typeof meadow.update === 'function') meadow.update(elapsed, env);
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      if (typeof tr.update === 'function') tr.update(elapsed, env);
    }

    // 北坡 12 簇分层星夜灌木与草簇随山风/迎风气流轻摇
    const hillSwayStrength = 0.65 + totalWind * 1.45;
    for (let i = 0; i < hillsideFoliage.length; i++) {
      const hf = hillsideFoliage[i];
      if (typeof hf.sway === 'function') {
        hf.sway(elapsed + i * 0.45, hillSwayStrength);
      } else if (typeof hf.update === 'function') {
        hf.update(elapsed, env);
      }
    }

    // 萤光蒲公英随风摇曳与克制微光呼吸
    for (let i = 0; i < starFlowers.length; i++) {
      const sf = starFlowers[i];
      sf.group.rotation.z = Math.sin(elapsed * (2.2 + totalWind * 2.8) + sf.phase + sf.baseX * 0.25) * (0.06 + totalWind * 0.11);
      sf.bulbMat.emissiveIntensity = (0.28 + nightF * 0.18 + herdingFactor * 0.45) * (0.90 + 0.12 * Math.sin(elapsed * 3.1 + sf.phase));
    }

    hillUniforms.uTime.value = elapsed;
    hillUniforms.uWind.value = totalWind;
    hillUniforms.uNight.value = nightF;
    hillUniforms.uDusk.value = duskF;
    hillUniforms.uFlash.value = flash;
    hillUniforms.uStarBoost.value = Math.max(herdingFactor, updraftFactor * 0.8);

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
    chimeBellMat.emissiveIntensity = Math.min(1.24, 0.22 + nightF * 0.34 + (herdingFactor + updraftFactor) * 0.34);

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

    const winGlow = Math.min(1.24, 0.36 + nightF * 0.56 + duskF * 0.30 + millBoostFactor * 0.22);
    windmill.winMat.emissiveIntensity = winGlow;
    windmill.warmLight.intensity = (0.45 + nightF * 1.15 + duskF * 0.65 + millBoostFactor * 0.45) * 1.9;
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

      // P1 穿模清零：对观星圆石台 ridgePlatform (5.5,-0.6, minDist=2.55) 及营地/茶桌/牧笛桩/观星台/石长椅做零 GC 径向排斥推离
      {
        const dxDais = sh.x - 5.5;
        const dzDais = sh.z - (-0.6);
        const distDais = Math.hypot(dxDais, dzDais);
        if (distDais < 2.55) {
          const invD = distDais > 1e-4 ? (1.0 / distDais) : 1.0;
          const nx = distDais > 1e-4 ? dxDais * invD : 0.0;
          const nz = distDais > 1e-4 ? dzDais * invD : 1.0;
          sh.x = 5.5 + nx * 2.55;
          sh.z = -0.6 + nz * 2.55;
        }
        // 次级障碍径向推离（篝火、野餐茶桌、牧笛桩、东观星案台、西石长椅）
        const obsX0 = 2.26, obsZ0 = -1.24, r0 = 1.40;
        const d0 = Math.hypot(sh.x - obsX0, sh.z - obsZ0);
        if (d0 < r0 && d0 > 1e-4) {
          sh.x = obsX0 + ((sh.x - obsX0) / d0) * r0;
          sh.z = obsZ0 + ((sh.z - obsZ0) / d0) * r0;
        }
        const obsX1 = 0.78, obsZ1 = -1.29, r1 = 1.12;
        const d1 = Math.hypot(sh.x - obsX1, sh.z - obsZ1);
        if (d1 < r1 && d1 > 1e-4) {
          sh.x = obsX1 + ((sh.x - obsX1) / d1) * r1;
          sh.z = obsZ1 + ((sh.z - obsZ1) / d1) * r1;
        }
        const obsX2 = -3.2, obsZ2 = 0.4, r2 = 0.92;
        const d2 = Math.hypot(sh.x - obsX2, sh.z - obsZ2);
        if (d2 < r2 && d2 > 1e-4) {
          sh.x = obsX2 + ((sh.x - obsX2) / d2) * r2;
          sh.z = obsZ2 + ((sh.z - obsZ2) / d2) * r2;
        }
        const obsX3 = 8.85, obsZ3 = -1.72, r3 = 1.45;
        const d3 = Math.hypot(sh.x - obsX3, sh.z - obsZ3);
        if (d3 < r3 && d3 > 1e-4) {
          sh.x = obsX3 + ((sh.x - obsX3) / d3) * r3;
          sh.z = obsZ3 + ((sh.z - obsZ3) / d3) * r3;
        }
        const obsX4 = -9.85, obsZ4 = -1.92, r4 = 1.50;
        const d4 = Math.hypot(sh.x - obsX4, sh.z - obsZ4);
        if (d4 < r4 && d4 > 1e-4) {
          sh.x = obsX4 + ((sh.x - obsX4) / d4) * r4;
          sh.z = obsZ4 + ((sh.z - obsZ4) / d4) * r4;
        }
        // 严守草坡平岸边界，杜绝小羊踏入溪坡或栅栏
        if (sh.z < -2.18) sh.z = -2.18;
        if (sh.z > 2.28) sh.z = 2.28;
      }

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

      // P0-1：温润香槟金/柔和暖萤黄内透绒尾脉动（全工况尾芯 <= 0.56，外晕 <= 0.18，绝不烧白羊毛纹理！）
      const tailPulse = 0.92 + 0.08 * Math.sin(elapsed * 3.6 + i * 1.2);
      const tailGlow = Math.min(
        0.50,
        (0.18 + nightF * 0.10 + herdingFactor * 0.14 + (sh.happyTimer > 0 ? 0.08 : 0)) * tailPulse
      );
      const tailCoreGlow = Math.min(
        0.56,
        (0.24 + nightF * 0.11 + herdingFactor * 0.13 + (sh.happyTimer > 0 ? 0.08 : 0)) * tailPulse
      );
      if (m.tailCoreMat) m.tailCoreMat.emissiveIntensity = tailCoreGlow;
      if (m.tailAuraMat && m.tailAuraMat.uniforms && m.tailAuraMat.uniforms.uIntensity) {
        m.tailAuraMat.uniforms.uIntensity.value = tailGlow;
      }
      if (m.innerHaloMat && m.innerHaloSprite) {
        m.innerHaloMat.opacity = Math.min(0.13, (0.045 + nightF * 0.038 + herdingFactor * 0.035) * tailPulse);
        const iSc = (m.isLeader ? 0.44 : 0.36) * (1.0 + herdingFactor * 0.14);
        m.innerHaloSprite.scale.set(iSc, iSc, 1);
      }
      m.haloMat.opacity = Math.min(0.18, (0.065 + nightF * 0.052 + herdingFactor * 0.048) * tailPulse);
      const haloSc = (m.isLeader ? 0.84 : 0.68) * (1.0 + herdingFactor * 0.16 + (sh.happyTimer > 0 ? 0.10 : 0));
      m.haloSprite.scale.set(haloSc, haloSc, 1);
      m.tailPivot.rotation.y = Math.sin(elapsed * (galaxyHerdingTimer > 0 ? 12 : 4.6) + i) * 0.28;
      if (m.tailLight) {
        m.tailLight.intensity = Math.min(0.92, 0.30 + nightF * 0.22 + herdingFactor * 0.24 + (sh.happyTimer > 0 ? 0.14 : 0));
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
    daisTopMat.emissiveIntensity = Math.min(1.26, 0.24 + nightF * 0.26 + updraftFactor * 0.76);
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
      const ySpd = rb.yawSpeed || 1.4;
      rb.mesh.rotation.y = rb.baseYaw + Math.sin(elapsed * (ySpd + totalWind * 1.7) + rb.phase) * (0.14 + totalWind * 0.18);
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["glow_sheep_hill"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["glow_sheep_hill"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/glow_sheep_hill/far.js
 * 《转生千金～到了异世界就要悠闲地生活》 · HD-2D 3D 场景远景增强层
 * 番外 · 萤尾羊星河山丘（glow_sheep_hill）
 *
 * 架构与视觉规范：
 *   - 严禁任何 import 语句；全部 Three.js 与辅助能力经 enhanceFar(THREE, ctx, built) 注入
 *   - R1: 挂载高清全景手绘弧幕 assets/world3d/backdrops/glow_sheep_hill_far.webp（同心弧幕精确对齐星夜雪丘地平线与银河苍穹），
 *         保持明亮通透的日系奇幻星夜色温与高发光清透度，绝不灰暗发黑
 *   - R1: 探测并可逆掩隐原场景 z <= -30 处会遮挡弧幕的纯色/无贴图远山墙（含 GLSL 远山山脊层、平面剪影与占位圆锥，绝不误伤风车/草坡/羊群/星河带，dispose 100% 还原 prevVisible）
 *   - R1/R7: 双层冰蓝/翠青/靛紫流转极光帷幕波带 + 双层低谷星夜柔雾过渡脊 + 漫山萤尾星点呼吸粒子（GLSL Points）
 *            + 星河溪流与远方冰湖倒影光带 + 高空星辉光尘（H.createSunbeamDustMotes）
 *   - 零新增 PointLight；严禁将共享 worldTex 贴图放进 tracker.tex()；update 热循环零每帧 GC 分配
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
 * 与原场景 glow_sheep_hill.js 保持一致的山坡高度近似函数，
 * 确保漫山萤尾微光点精准伏贴在起伏山丘草坡之上，不浮空、不陷地。
 */
function sampleHillHeight(hx, wz) {
  if (wz > -7.2) {
    const bankT = Math.min(1, (wz - (-7.2)) / 0.7);
    return -0.02 - bankT * 0.56;
  }
  const distBack = Math.max(0, -7.2 - wz);
  const baseSlope = Math.pow(distBack / 21.0, 1.12) * 4.4;
  const undulate =
    Math.sin(hx * 0.14 + 0.6) * 0.85 * Math.min(1, distBack / 6.5) +
    Math.cos(hx * 0.08 - wz * 0.12) * 0.62 * Math.min(1, distBack / 9.5);
  const dWind = Math.hypot((hx - 10.0) * 0.16, (wz + 13.6) * 0.21);
  const windmillMound = Math.exp(-dWind * dWind * 0.48) * 0.96;
  return Math.max(0.02, baseSlope + undulate + windmillMound);
}

/**
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 保证在广角 far 镜头及水平横移视差下，多层远景永不相交穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 40, segsY = 4) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.52, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.18, Math.min(1.18, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制星夜雪丘远脊与冰雾过渡带 CanvasTexture（四周柔羽化，绝无硬边）
 */
function createSnowRidgeMistTex(THREE, tracker, {
  seed = 307,
  peaks = [],
  baseYRatio = 0.64,
  ridgeAmp = 0.24,
  ridgeColor = '#28467a',
  mistColor = '#8cc2f6',
  snowRimColor = '#e2f3ff',
  mistOpacity = 0.64,
  starGlowDots = true,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + seed * 0.41) * 0.22 +
      Math.sin(u * Math.PI * 6.5 + seed * 1.19) * 0.13 +
      Math.cos(u * Math.PI * 11.0 + seed * 2.03) * 0.05;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.6);
    }

    const y = h * (baseYRatio - Math.max(-0.16, Math.min(0.42, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.18, Math.min(h * 0.86, y));
  }

  // 1. 远脊主体柔化渐变（顶部呈星光蓝靛，底部自然溶入谷雾）
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.20, 0, h);
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.50, ridgeColor);
  bodyGrad.addColorStop(0.84, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(140, 194, 246, 0.0)');
  ctx.globalAlpha = 0.60;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 雪丘星月轮廓银蓝微光边（勾勒雪脊层次且通透不发黑）
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = snowRimColor;
  ctx.globalAlpha = 0.44;
  ctx.lineWidth = 4.0;
  ctx.stroke();

  // 3. 远坡坡腹散落的极微小萤尾微光晕暗示（点缀远山纵深）
  if (starGlowDots) {
    for (let i = 0; i < 42; i++) {
      const gx = (0.08 + rng() * 0.84) * w;
      const idx = Math.max(0, Math.min(w - 1, Math.floor(gx)));
      const gy = ridgeYs[idx] + 10 + rng() * Math.max(12, h - ridgeYs[idx] - 32);
      const gr = 3.5 + rng() * 6.0;
      const g = ctx.createRadialGradient(gx, gy, 0.5, gx, gy, gr);
      const isGold = rng() > 0.35;
      g.addColorStop(0.0, isGold ? 'rgba(254, 243, 199, 0.72)' : 'rgba(167, 243, 208, 0.68)');
      g.addColorStop(1.0, 'rgba(167, 243, 208, 0.0)');
      ctx.globalAlpha = 0.45 + rng() * 0.35;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. 绵柔冰蓝谷雾飘带
  for (let i = 0; i < 26; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.28);
    const rx = 74 + rng() * 145;
    const ry = 18 + rng() * 32;
    const mg = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    mg.addColorStop(0.0, mistColor);
    mg.addColorStop(0.55, mistColor);
    mg.addColorStop(1.0, 'rgba(140, 194, 246, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.18);
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. 四周柔边遮罩（destination-in，确保绝无矩形边缘）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.10, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.90, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.14, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.82, 'rgba(255,255,255,1)');
  maskY.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskY;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制低矮连绵的暗青冷杉远林剪影 CanvasTexture（柔融 3D 北坡脊顶与手绘雪山脚）
 */
function createDistantTreelineTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 192;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 底层连绵起伏暗青林坡底带
  const baseLine = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    const wave = Math.sin(u * Math.PI * 3.0 + 0.8) * 14
      + Math.cos(u * Math.PI * 7.0 + 1.4) * 7
      + Math.sin(u * Math.PI * 13.0) * 3;
    // 风车区域 u ≈ 0.61 略压低，保持风车塔身清爽剪影
    const millDip = Math.exp(-Math.pow((u - 0.61) / 0.08, 2)) * 18;
    baseLine[x] = h * 0.60 - wave + millDip;
  }

  // 先绘后排微淡冷青远林
  ctx.fillStyle = 'rgba(20, 48, 66, 0.72)';
  for (let i = 0; i < 210; i++) {
    const cx = (i / 209) * w + (rng() - 0.5) * 6;
    const idx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const by = baseLine[idx] + 8;
    const th = 22 + rng() * 34;
    const tw = 6 + rng() * 7;
    ctx.beginPath();
    ctx.moveTo(cx, by - th);
    ctx.lineTo(cx - tw, by + 24);
    ctx.lineTo(cx + tw, by + 24);
    ctx.closePath();
    ctx.fill();
  }

  // 再绘前排浓郁暗青冷杉针叶锯齿梢
  const treeGrad = ctx.createLinearGradient(0, h * 0.25, 0, h);
  treeGrad.addColorStop(0.0, '#163a4c');
  treeGrad.addColorStop(0.55, '#112f3f');
  treeGrad.addColorStop(1.0, '#0d2534');
  ctx.fillStyle = treeGrad;
  for (let i = 0; i < 260; i++) {
    const cx = (i / 259) * w + (rng() - 0.5) * 5;
    const idx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const by = baseLine[idx] + 12;
    const th = 18 + rng() * 30;
    const tw = 5.5 + rng() * 6.5;
    // 分层针叶锯齿轮廓（2-3 层小枝，避免硬三角）
    for (let tier = 0; tier < 3; tier++) {
      const ty = by - th + tier * (th * 0.28);
      const tSpan = tw * (0.55 + tier * 0.26);
      const tBot = ty + th * 0.44;
      ctx.beginPath();
      ctx.moveTo(cx, ty);
      ctx.lineTo(cx - tSpan, tBot);
      ctx.lineTo(cx + tSpan, tBot);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 底部林带自然闭合与四边柔化羽化（无硬底边/无左右硬切边）
  ctx.fillStyle = '#0e2838';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 4) {
    ctx.lineTo(x, baseLine[x] + 18);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.globalCompositeOperation = 'destination-in';
  const mx = ctx.createLinearGradient(0, 0, w, 0);
  mx.addColorStop(0.0, 'rgba(255,255,255,0)');
  mx.addColorStop(0.09, 'rgba(255,255,255,1)');
  mx.addColorStop(0.91, 'rgba(255,255,255,1)');
  mx.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = mx;
  ctx.fillRect(0, 0, w, h);

  const my = ctx.createLinearGradient(0, 0, 0, h);
  my.addColorStop(0.0, 'rgba(255,255,255,0)');
  my.addColorStop(0.18, 'rgba(255,255,255,1)');
  my.addColorStop(0.76, 'rgba(255,255,255,0.92)');
  my.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = my;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建极光丝带帷幕波带（Custom GLSL Concentric Arc）
 * 冰蓝 / 翡翠青 / 靛紫 / 淡金边缘柔和流转，完全不遮蔽手绘银河，反以轻盈透光叠加史诗纵深
 */
function createAuroraCurtainBand(THREE, tracker, {
  width,
  height,
  arcCenterZ,
  zPos,
  yPos,
  phase = 0,
  colLow = 0x6ee7b7,
  colMid = 0x7dd3fc,
  colHigh = 0x818cf8,
  colRim = 0xfef08a,
  baseOpacity = 0.42,
} = {}) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, arcCenterZ - zPos, 48, 8);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: baseOpacity },
      uPhase: { value: phase },
      uWind: { value: 0.35 },
      uFlash: { value: 0 },
      uColLow: { value: new THREE.Color(colLow) },
      uColMid: { value: new THREE.Color(colMid) },
      uColHigh: { value: new THREE.Color(colHigh) },
      uColRim: { value: new THREE.Color(colRim) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      uniform float uWind;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float swaySpd = 0.24 + uWind * 0.22;
        float wave = sin(uv.x * 9.4247 + uTime * swaySpd + uPhase) * 0.95
                   + cos(uv.x * 18.8495 - uTime * (swaySpd * 0.72) + uPhase * 1.6) * 0.42;
        p.y += wave * (0.35 + uv.y * 0.65);
        p.z += sin(uv.x * 12.5663 + uTime * 0.30 + uPhase) * 0.65 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uPhase;
      uniform float uWind;
      uniform float uFlash;
      uniform vec3 uColLow;
      uniform vec3 uColMid;
      uniform vec3 uColHigh;
      uniform vec3 uColRim;
      varying vec2 vUv;

      void main() {
        float edgeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float edgeY = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.74, vUv.y);

        float spd = 0.26 + uWind * 0.18;
        // 丝绸状垂挂极光褶皱（多谐波正弦平滑干涉，无锯齿块）
        float foldA = sin(vUv.x * 22.0 + uTime * spd + uPhase);
        float foldB = sin(vUv.x * 41.0 - uTime * (spd * 1.25) + vUv.y * 2.2 + uPhase * 1.7);
        float foldC = cos(vUv.x * 68.0 + uTime * (spd * 0.65) - vUv.y * 3.1 + uPhase * 0.8);
        float curtain = 0.50 + 0.28 * foldA + 0.15 * foldB + 0.09 * foldC;

        // 弯曲丝带中心高度起伏
        float ribbonCenter = 0.34 + 0.14 * sin(vUv.x * 6.2831 + uTime * 0.18 + uPhase)
                                  + 0.06 * cos(vUv.x * 12.566 - uTime * 0.22 + uPhase);
        float dy = vUv.y - ribbonCenter;
        // 下缘收紧明亮，向上柔和拖曳渐消
        float verticalProfile = dy < 0.0
          ? exp(-dy * dy * 42.0)
          : exp(-dy * dy * 7.8);

        float rays = pow(clamp(curtain, 0.0, 1.0), 1.45);
        float lowerRim = exp(-pow((vUv.y - (ribbonCenter - 0.03)) * 16.0, 2.0)) * (0.55 + 0.45 * rays);

        vec3 col = mix(uColLow, uColMid, smoothstep(0.18, 0.54, vUv.y));
        col = mix(col, uColHigh, smoothstep(0.48, 0.88, vUv.y));
        col = mix(col, uColRim, lowerRim * 0.32);
        col += vec3(0.76, 0.90, 1.0) * uFlash * 0.35;

        float alpha = (verticalProfile * (0.38 + 0.62 * rays) + lowerRim * 0.24) * edgeX * edgeY * uOpacity;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.82));
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, yPos, zPos);
  return { mesh, mat, baseOpacity, baseY: yPos, phase };
}

/**
 * 构建漫山萤尾微光粒子群（GLSL Shader Points，柔和呼吸，GPU 驱动零每帧 CPU 负担）
 * 呼应原著《萤尾羊》：「原野上转眼开满了会走路的灯，星星点点，一直铺到看不清的地方去」
 */
function createHillsideGlowFlockPoints(THREE, tracker, rng, isSoftware) {
  const count = isSoftware ? 160 : 240;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const drifts = new Float32Array(count);

  const palette = [
    new THREE.Color(0xd9f99d), // 萤尾柔青黄
    new THREE.Color(0xfef08a), // 暖星香槟金
    new THREE.Color(0xa7f3d0), // 翡翠星萤绿
    new THREE.Color(0xbae6fd), // 冰蓝星尘
    new THREE.Color(0xfde68a), // 蜜金微光
  ];

  for (let i = 0; i < count; i++) {
    // 70% 贴山丘草坡分布如漫山萤尾羊群灯火，30% 高漂如星河微萤
    const isHillFlock = i < Math.floor(count * 0.72);
    const hx = (rng() - 0.5) * 64.0;
    const hz = isHillFlock
      ? (-10.2 - Math.pow(rng(), 0.85) * 22.0)
      : (-14.5 - rng() * 21.0);
    const groundY = sampleHillHeight(hx, hz);
    const hy = isHillFlock
      ? (groundY + 0.34 + rng() * 0.95)
      : (groundY + 1.8 + rng() * 7.2);

    positions[i * 3] = hx;
    positions[i * 3 + 1] = hy;
    positions[i * 3 + 2] = hz;

    const col = palette[isHillFlock ? (i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2) : (i % palette.length)];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;

    sizes[i] = isHillFlock ? (3.2 + rng() * 3.8) : (2.4 + rng() * 3.2);
    phases[i] = rng() * Math.PI * 2;
    speeds[i] = 0.85 + rng() * 1.65;
    drifts[i] = isHillFlock ? (0.35 + rng() * 0.75) : (0.65 + rng() * 1.35);
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.78 },
      uWind: { value: 0.32 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aDrift;
      uniform float uTime;
      uniform float uWind;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vPulse;

      void main() {
        vColor = aColor;
        float t = uTime * aSpeed + aPhase;
        vPulse = 0.56 + 0.30 * sin(t) + 0.14 * sin(t * 0.53 + aPhase);

        vec3 p = position;
        p.x += sin(uTime * 0.48 + aPhase) * aDrift * (0.7 + uWind * 0.65);
        p.y += cos(uTime * 0.62 + aPhase * 1.4) * (aDrift * 0.28);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(10.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (32.0 / dist) * (0.86 + 0.22 * vPulse), 1.8, 11.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vPulse;

      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        // 温润圆心 + 柔和光晕 + 细微十字星芒
        float core = exp(-d * d * 30.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.48;
        float flare = (exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 7.5) +
                       exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 7.5)) * 0.22;
        float alpha = clamp((core + halo + flare) * vPulse * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), core * 0.52);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 构建星河与极光在水面上的动态倒影光带（GLSL Additive Shader）
 * 1) 贴合中景星尘浅溪（y = -0.202, z = -5.1）叠映极光丝带与银河微光，彻底告别单调暗水
 * 2) 远方西侧冰湖星河倒影光带（y = 4.68, z = -31.8，嵌入谷雾与远脊之间增添远景冰湖意象）
 */
function createStarReflectionBand(THREE, tracker, {
  width,
  depth,
  x,
  y,
  z,
  baseOpacity = 0.24,
  tiltX = 0,
  auroraA = 0x3b8a88,
  auroraB = 0x3463ad,
  starGold = 0xd8c37a,
} = {}) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.32 },
      uOpacity: { value: baseOpacity },
      uNight: { value: 1.0 },
      uAuroraA: { value: new THREE.Color(auroraA) },
      uAuroraB: { value: new THREE.Color(auroraB) },
      uStarGold: { value: new THREE.Color(starGold) },
      uFlash: { value: 0.0 },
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
      uniform float uWind;
      uniform float uOpacity;
      uniform float uNight;
      uniform vec3 uAuroraA;
      uniform vec3 uAuroraB;
      uniform vec3 uStarGold;
      uniform float uFlash;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float edgeY = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.72, vUv.y);

        float spd = 0.65 + uWind * 0.85;
        // 柔和打散水波纹，消除水银水平斑马条纹感
        float w1 = sin(vWorldPos.x * 0.36 + uTime * (0.85 * spd) + vWorldPos.z * 0.9);
        float w2 = cos(vWorldPos.x * 0.78 - uTime * (1.15 * spd) + vWorldPos.z * 1.45);
        float shimmer = 0.58 + 0.24 * w1 + 0.18 * w2;

        float bandCenter = 0.5 + sin(vUv.x * 5.0 + uTime * 0.26) * 0.14;
        float auroraBand = exp(-pow((vUv.y - bandCenter) * 2.4, 2.0));
        float sparkles = pow(max(0.0, sin(vWorldPos.x * 2.8 + uTime * 1.7) * cos(vWorldPos.z * 4.2 - uTime * 1.4)), 8.0);

        vec3 col = mix(uAuroraB, uAuroraA, 0.5 + 0.5 * sin(vUv.x * 7.5 + uTime * 0.32));
        col = mix(col, uStarGold, sparkles * 0.55);
        col += vec3(0.55, 0.72, 0.96) * uFlash * 0.32;

        float alpha = (auroraBand * (0.28 + 0.36 * shimmer) + sparkles * 0.28)
                    * edgeX * edgeY * uOpacity * (0.45 + 0.55 * uNight);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.58));
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  if (tiltX) mesh.rotation.x = tiltX;
  return { mesh, mat, baseOpacity };
}

/**
 * 萤尾羊星河山丘 · 远景增强主入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'glow_sheep_hill_far_layer';
  const rng = makeSeededRng(20260309);

  /* ==========================================================================
   * 1. 可逆掩隐原场景远处会遮挡手绘银河弧幕的纯色/无贴图远山脊墙与占位圆锥
   *    （严格按世界位置 z <= -30 + 无漫反射贴图 + 宽山脊包围盒尺寸过滤，
   *      精准清理 glow_sheep_hill.js 中 z = -33.6/-36.8/-40.2 三层 GLSL 远山与旧占位，
   *      100% 保留 rollingHills 草坡(z=-19.75)、风车山脊高台、星河弧带(z=+12/+13.5)、羊群与交互）
   * ========================================================================== */
  const maskedFarMeshes = [];
  const maskedSet = new Set();
  const hasDiffuseMap = (mat) => {
    if (!mat) return false;
    if (Array.isArray(mat)) {
      for (let i = 0; i < mat.length; i++) {
        if (mat[i] && mat[i].map) return true;
      }
      return false;
    }
    return Boolean(mat.map);
  };
  if (built && built.group && typeof built.group.traverse === 'function') {
    if (typeof built.group.updateMatrixWorld === 'function') {
      built.group.updateMatrixWorld(true);
    }
    const tmpWorldPos = new THREE.Vector3();
    const tmpBox = new THREE.Box3();
    const tmpSize = new THREE.Vector3();
    const tmpCenter = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || obj.isInstancedMesh || !obj.geometry || maskedSet.has(obj)) return;
      const gType = obj.geometry.type;
      obj.getWorldPosition(tmpWorldPos);

      const isFlatFarMountain = gType === 'ShapeGeometry' && tmpWorldPos.z <= -33.0;
      const isFarPlaceholderCone =
        gType === 'ConeGeometry' &&
        tmpWorldPos.z <= -32.0 &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radius >= 10;

      let isWideUnmappedFarRidge = false;
      if (
        !isFlatFarMountain &&
        !isFarPlaceholderCone &&
        (gType === 'PlaneGeometry' || gType === 'BufferGeometry') &&
        tmpWorldPos.z <= -30.0 &&
        !hasDiffuseMap(obj.material)
      ) {
        if (!obj.geometry.boundingBox && typeof obj.geometry.computeBoundingBox === 'function') {
          obj.geometry.computeBoundingBox();
        }
        if (obj.geometry.boundingBox) {
          tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
          tmpBox.getSize(tmpSize);
          tmpBox.getCenter(tmpCenter);
          if (
            tmpBox.min.z <= -30.0 &&
            tmpCenter.z <= -24.0 &&
            tmpSize.x >= 50.0 &&
            tmpSize.y >= 3.5
          ) {
            isWideUnmappedFarRidge = true;
          }
        }
      }

      if (isFlatFarMountain || isFarPlaceholderCone || isWideUnmappedFarRidge) {
        maskedSet.add(obj);
        maskedFarMeshes.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    });
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景银河极光雪丘弧幕（glow_sheep_hill_far.webp）
   *    几何校核：
   *      - 共享同心弧心 ARC_CENTER_Z = 42.5, z = -43.5 => curveRadius = 86.0
   *      - width = 118, height = 38, y = 7.6 => 覆盖 y ∈ [-11.4, +26.6]
   *      - rollingHills 后沿山脊（y ≈ 4.7）恰好落于 v ≈ 0.42 柔雾谷带，
   *        hero 镜头顶缘（y ≈ 16.5）直达 v ≈ 0.74，将雪峰群岭、翠紫极光与银河核心完整呈现在主视野内；
   *        上缘 edgeFade（v ≥ 0.82 → y ≥ 19.8）高于 hero 顶缘并在 far 仰拍中丝滑溶入 3D 星空穹顶
   * ========================================================================== */
  const ARC_CENTER_Z = 42.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 7.6, -43.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/glow_sheep_hill_far.webp',
    fallbackType: 'night',
    width: 118,
    height: 38,
    curveRadius: ARC_CENTER_Z - (-43.5),
    fog: false,
    opacity: 0.99,
    tint: 0xf6fbff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.96,
    parallax: 0.14,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdrop.renderOrder = -4;
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 柔和控曝极光帷幕波带（2 层同心弧幕 GLSL，baseOpacity 压柔至 0.12 / 0.08 彻底杜绝顶缘与右上 HUD 爆白！）
   * ========================================================================== */
  const auroraBands = [
    createAuroraCurtainBand(THREE, tracker, {
      width: 108,
      height: 16.5,
      arcCenterZ: ARC_CENTER_Z,
      zPos: -39.6,
      yPos: 17.4,
      phase: 0.4,
      colLow: 0x52c4a0,
      colMid: 0x5ba8e8,
      colHigh: 0x6f7ce6,
      colRim: 0xebd888,
      baseOpacity: 0.12,
    }),
    createAuroraCurtainBand(THREE, tracker, {
      width: 102,
      height: 13.0,
      arcCenterZ: ARC_CENTER_Z,
      zPos: -37.4,
      yPos: 13.4,
      phase: 2.35,
      colLow: 0x70a8e8,
      colMid: 0x78cdb0,
      colHigh: 0x8694e8,
      colRim: 0xc2e2fc,
      baseOpacity: 0.08,
    }),
  ];
  for (let i = 0; i < auroraBands.length; i++) {
    auroraBands[i].mesh.renderOrder = -3;
    group.add(auroraBands[i].mesh);
  }

  /* ==========================================================================
   * 4. 三层星夜谷雾柔化过渡带（z: -36.2 / -33.4 / -30.2 同心弧幕）
   *    平滑融合 3D 草坡后沿（z ∈ [-27.2, -33.0] 羽化消隐区）与极光雪山全景，彻底消除暗黑刀切地平线！
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -36.2,
      yPos: 4.5,
      width: 98,
      height: 9.4,
      baseOpacity: 0.24,
      parallaxFactor: 0.22,
      renderOrder: -2,
      dayHex: 0xc2dcf8,
      duskHex: 0xa49ad0,
      nightHex: 0x6f9ce0,
      texOpts: {
        seed: 409,
        baseYRatio: 0.68,
        ridgeAmp: 0.16,
        ridgeColor: '#3c62a6',
        mistColor: '#a8d4fc',
        snowRimColor: '#eaf6ff',
        mistOpacity: 0.78,
        starGlowDots: true,
        peaks: [
          { u: 0.14, w: 0.14, h: 0.42 },
          { u: 0.36, w: 0.15, h: 0.20 },
          { u: 0.68, w: 0.15, h: 0.38 },
          { u: 0.88, w: 0.13, h: 0.34 },
        ],
      },
    },
    {
      zPos: -33.4,
      yPos: 3.6,
      width: 92,
      height: 7.6,
      baseOpacity: 0.22,
      parallaxFactor: 0.14,
      renderOrder: -1,
      dayHex: 0xcce4fc,
      duskHex: 0xae9ed4,
      nightHex: 0x6692d8,
      texOpts: {
        seed: 733,
        baseYRatio: 0.66,
        ridgeAmp: 0.12,
        ridgeColor: '#355a9a',
        mistColor: '#9ed0fa',
        snowRimColor: '#e2f4ff',
        mistOpacity: 0.84,
        starGlowDots: true,
        peaks: [
          { u: 0.20, w: 0.15, h: 0.28 },
          { u: 0.52, w: 0.18, h: 0.14 },
          { u: 0.82, w: 0.14, h: 0.30 },
        ],
      },
    },
    // 前沿薄纱谷雾过渡带（微压不透明度防远坡泛灰）
    {
      zPos: -30.2,
      yPos: 4.1,
      width: 88,
      height: 6.4,
      baseOpacity: 0.16,
      parallaxFactor: 0.08,
      renderOrder: 1,
      dayHex: 0xc8dff4,
      duskHex: 0xa898c8,
      nightHex: 0x5c88c4,
      texOpts: {
        seed: 911,
        baseYRatio: 0.64,
        ridgeAmp: 0.05,
        ridgeColor: '#3a6298',
        mistColor: '#90c2ec',
        snowRimColor: '#d4ecff',
        mistOpacity: 0.72,
        starGlowDots: false,
        peaks: [
          { u: 0.25, w: 0.22, h: 0.12 },
          { u: 0.72, w: 0.22, h: 0.14 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createSnowRidgeMistTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 36, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(rc.nightHex),
      transparent: true,
      opacity: rc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, rc.yPos, rc.zPos);
    mesh.renderOrder = rc.renderOrder;
    group.add(mesh);
    mistRidges.push({
      mesh,
      mat,
      baseY: rc.yPos,
      baseOpacity: rc.baseOpacity,
      parallaxFactor: rc.parallaxFactor,
      dayCol: new THREE.Color(rc.dayHex),
      duskCol: new THREE.Color(rc.duskHex),
      nightCol: new THREE.Color(rc.nightHex),
      phase: i * 1.85,
    });
  }

  // 4b. 远脊低矮暗青冷杉远林弧带（坐落于 3D 北坡后脊与手绘雪山脚之间，丝滑衔接地平线消除灰雾生硬切边！）
  const treelineTex = createDistantTreelineTex(THREE, tracker, 613);
  if (treelineTex) {
    const tlGeo = createConcentricArcGeo(THREE, tracker, 86, 4.6, ARC_CENTER_Z - (-29.4), 36, 2);
    const tlMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: treelineTex,
      color: new THREE.Color(0x9fc2d8),
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      fog: false,
    }));
    const tlMesh = new THREE.Mesh(tlGeo, tlMat);
    tlMesh.position.set(0, 4.45, -29.4);
    tlMesh.renderOrder = 0;
    group.add(tlMesh);
    mistRidges.push({
      mesh: tlMesh,
      mat: tlMat,
      baseY: 4.45,
      baseOpacity: 0.78,
      parallaxFactor: 0.06,
      dayCol: new THREE.Color(0xc2dcd4),
      duskCol: new THREE.Color(0x8884a4),
      nightCol: new THREE.Color(0x8eb4cc),
      phase: 5.2,
      isTreeline: true,
    });
  }

  /* ==========================================================================
   * 5. 漫山萤尾微光粒子群（GLSL Points 柔和呼吸）与星河冰湖/浅溪倒影光带
   * ========================================================================== */
  const hillsideFlock = createHillsideGlowFlockPoints(THREE, tracker, rng, !!isSoftware);
  group.add(hillsideFlock.points);

  // (a) 中景星尘浅溪极光银河倒影叠层（压柔至 0.14 偏深邃星夜靛青，彻底告别水银斑马纹！）
  const streamAuroraRefl = createStarReflectionBand(THREE, tracker, {
    width: 46,
    depth: 4.1,
    x: 0,
    y: -0.202,
    z: -5.1,
    baseOpacity: 0.14,
    auroraA: 0x3b8a88,
    auroraB: 0x3463ad,
    starGold: 0xcbb670,
  });
  group.add(streamAuroraRefl.mesh);

  // (b) 远方西侧谷地冰湖星河倒影光带（微倾贴合远谷视线，柔和映照湖面星辉）
  const farIceLakeRefl = createStarReflectionBand(THREE, tracker, {
    width: 34,
    depth: 6.5,
    x: -16.5,
    y: 4.85,
    z: -32.2,
    baseOpacity: 0.18,
    tiltX: 0.14,
    auroraA: 0x4b999c,
    auroraB: 0x4578bd,
    starGold: 0xdcc67c,
  });
  group.add(farIceLakeRefl.mesh);

  // 6. 远坡高空星辉微尘（收细尺寸至 9.5 彻底告别肥皂泡！）
  const skyDust = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 48 : 76,
    width: 34,
    height: 11,
    depth: 10,
    colors: [0xfef08a, 0xbae6fd, 0xa7f3d0, 0xe0f2fe],
    size: 9.5,
    opacity: 0.46,
    speed: 0.22,
    seed: 917,
  });
  skyDust.position.set(0, 7.6, -18.5);
  group.add(skyDust);

  /* ==========================================================================
   * 7. 实时动态更新 update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -12.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 12.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（全清亮通透日系奇幻色域，夜间绝不发黑）
  const cBackdropDay = new THREE.Color(0xf6fbff);
  const cBackdropDusk = new THREE.Color(0xffebd6);
  const cBackdropNight = new THREE.Color(0xdcecff);
  const cFogDay = new THREE.Color(0xdbeafe);
  const cFogDusk = new THREE.Color(0xc89cb2);
  const cFogNight = new THREE.Color(0x3a5c98);
  const cFlash = new THREE.Color(0xe0f2fe);

  const cAuroraDayA = new THREE.Color(0x93c5fd);
  const cAuroraNightA = new THREE.Color(0x6ee7b7);
  const cAuroraDuskA = new THREE.Color(0xfde68a);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor ?? 1.0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.32);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    // 同步相机横移，驱动全景弧幕与柔雾雪脊的细腻视差
    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-Math.min(0.1, Math.max(0, dt)) * 5.0));
    }

    // 1. 全景银河雪丘弧幕更新（保持清亮星夜发光，严防发黑）
    backdropPivot.position.x = smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cBackdropDay);
      if (dusk > 0.01) tmpColA.lerp(cBackdropDusk, dusk * 0.65);
      if (night > 0.01) tmpColA.lerp(cBackdropNight, night * 0.80);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.80);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.85);

      const hazeMix = Math.min(0.28, fog * 0.22 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 星夜场景在夜间反而保持最高银河清透自发光（0.94），晨/暮同样澄亮
      const dayLit = 0.82 + sun * 0.10;
      const duskLit = 0.88;
      const nightLit = 0.96;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.14);
      backdrop.material.emissiveIntensity = emit + lightning * 0.45;
    }

    // 2. 双层极光帷幕波带动态流转
    const auroraVis = THREE.MathUtils.clamp(0.14 + dusk * 0.45 + night * 0.92, 0.12, 1.05) * (1.0 - fog * 0.30);
    for (let i = 0; i < auroraBands.length; i++) {
      const ab = auroraBands[i];
      const u = ab.mat.uniforms;
      u.uTime.value = elapsed;
      u.uWind.value = wind;
      u.uFlash.value = lightning;
      u.uOpacity.value = ab.baseOpacity * auroraVis * (0.90 + 0.10 * Math.sin(elapsed * 0.55 + ab.phase));
      tmpColA.copy(cAuroraDayA);
      if (dusk > 0.01) tmpColA.lerp(cAuroraDuskA, dusk * 0.65);
      if (night > 0.01) tmpColA.lerp(cAuroraNightA, night * 0.88);
      u.uColLow.value.copy(tmpColA);
      ab.mesh.position.x = smoothCamX * (0.20 - i * 0.04);
      ab.mesh.position.y = ab.baseY + Math.sin(elapsed * 0.24 + ab.phase) * 0.28;
    }

    // 3. 远脊柔雾与暗青冷杉远林动态融合
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.82);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.86);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.35);
      mr.mat.color.copy(tmpColA);

      if (mr.isTreeline) {
        mr.mat.opacity = mr.baseOpacity * (1.0 - fog * 0.22);
        mr.mesh.position.x = smoothCamX * mr.parallaxFactor;
        mr.mesh.position.y = mr.baseY;
      } else {
        const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.36 + mr.phase);
        mr.mat.opacity = Math.min(0.28, mr.baseOpacity * (0.86 + fog * 0.42 + rain * 0.14) * breathe);
        mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.12 + mr.phase) * 0.38;
        mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.20 + mr.phase) * 0.06;
      }
    }

    // 4. 漫山萤尾微光粒子柔和呼吸
    const uFlock = hillsideFlock.material.uniforms;
    uFlock.uTime.value = elapsed;
    uFlock.uWind.value = wind;
    uFlock.uIntensity.value = THREE.MathUtils.clamp((0.26 + dusk * 0.58 + night * 0.96) * (1.0 - fog * 0.28), 0.18, 1.18);

    // 5. 星河与冰湖倒影光带微光波纹（收敛亮度保深邃星夜水镜质感，零泛白过曝！）
    const reflBoost = THREE.MathUtils.clamp(0.32 + dusk * 0.36 + night * 0.62, 0.24, 0.96) * (1.0 - fog * 0.25);
    streamAuroraRefl.mat.uniforms.uTime.value = elapsed;
    streamAuroraRefl.mat.uniforms.uWind.value = wind;
    streamAuroraRefl.mat.uniforms.uNight.value = night;
    streamAuroraRefl.mat.uniforms.uFlash.value = lightning;
    streamAuroraRefl.mat.uniforms.uOpacity.value = streamAuroraRefl.baseOpacity * reflBoost;

    farIceLakeRefl.mat.uniforms.uTime.value = elapsed * 0.85;
    farIceLakeRefl.mat.uniforms.uWind.value = wind;
    farIceLakeRefl.mat.uniforms.uNight.value = night;
    farIceLakeRefl.mat.uniforms.uFlash.value = lightning;
    farIceLakeRefl.mat.uniforms.uOpacity.value = farIceLakeRefl.baseOpacity * reflBoost;

    // 6. 高空星辉微尘
    skyDust.update(dt, elapsed, e);
  }

  function dispose() {
    for (let i = 0; i < maskedFarMeshes.length; i++) {
      try {
        maskedFarMeshes[i].obj.visible = maskedFarMeshes[i].prevVisible;
      } catch (_) {}
    }
    maskedFarMeshes.length = 0;
    auroraBands.length = 0;
    mistRidges.length = 0;
    if (group.parent) group.parent.remove(group);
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
 * js/world3d/layers/glow_sheep_hill/near.js
 * 《转生千金～到了异世界就要悠闲地生活》 · HD-2D 3D 场景前景与中景精修层
 * 番外 · 萤尾羊星河山丘（glow_sheep_hill）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染共享 worldTex、不遮挡中央星空主轴与四机位铁律：
 *   - R2: 电影级前景框景（严格 z >= walkBounds.maxZ + 0.55 = 3.35）：
 *         左右双翼风动星光草丛、银蓝霜花藤与风蚀北境寒松斜探枝桠（H.createLayeredFoliageCluster + 弯木枝），
 *         下沿分段雪覆北境矮石栏（避开中央 props 镜头视野），吃足 HD-2D 移轴景深虚化
 *   - R3: 中景去积木化（严格分布于主中轴 x ∈ [-5.2, +5.2] 之外，绝不遮挡银河主视野）：
 *         跨溪木拱桥南北石墩台与北岸风化哥特星拱门（H.createExtrudedGothicArch）、
 *         迎风圆石台冰霜雕石压顶与低矮符文界桩、山脊风车哥特拱门套与北境蓝银纹章帷旗（H.createDrapedFabricBanner）、
 *         西坡风化星仪古碑框
 *   - R4: 4 处柔和 2D FBM 冰融/星光镜洼（纯 2D 各向同性星云镜影 + 主角踏水涟漪，彻底消除夜晚条形码琥珀路灯切片纹）
 *         与原场景既有石灯/长椅/风铃桩/牧笛桩/石台/绞盘/木篱笆/路牌全面铺设 H.createContactShadowDecal
 *   - R6 审图纠偏：可逆隐藏原场景 34 株低模二十面体棒状星花占位（dispose 100% 复原），
 *         原位替换为精致弯茎五瓣星光蓝/淡金花簇与柔光露珠
 *   - R7: 浅溪、迎风石台与木桥区 3 组星辉萤光微尘（H.createSunbeamDustMotes），update 热循环零 GC 分配
 */

function sampleHillHeight(hx, wz) {
  if (wz > -7.2) {
    const bankT = Math.min(1, (wz - (-7.2)) / 0.7);
    return -0.02 - bankT * 0.56;
  }
  const distBack = Math.max(0, -7.2 - wz);
  const baseSlope = Math.pow(distBack / 21.0, 1.12) * 4.4;
  const undulate =
    Math.sin(hx * 0.14 + 0.6) * 0.85 * Math.min(1, distBack / 6.5) +
    Math.cos(hx * 0.08 - wz * 0.12) * 0.62 * Math.min(1, distBack / 9.5);
  const dWind = Math.hypot((hx - 10.0) * 0.16, (wz + 13.6) * 0.21);
  const windmillMound = Math.exp(-dWind * dWind * 0.48) * 0.96;
  return Math.max(0.02, baseSlope + undulate + windmillMound);
}

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 程序化自然花岗岩碎晶贴图（柔和暖青灰矿物颗粒 + 细微节理，供岩石与桥石共享）
 */
function createGraniteSpeckleTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  let s = 918273;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  ctx.fillStyle = '#757d84';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 48; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const r = 12 + rnd() * 34;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? 'rgba(148,154,158,0.22)' : 'rgba(64,70,76,0.24)');
    g.addColorStop(1, 'rgba(110,118,124,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 1900; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const sz = 1 + rnd() * 2.2;
    const pick = rnd();
    ctx.fillStyle = pick > 0.68
      ? 'rgba(182, 186, 188, 0.36)'
      : pick > 0.32
        ? 'rgba(48, 54, 60, 0.38)'
        : 'rgba(128, 124, 114, 0.30)';
    ctx.fillRect(x, y, sz, sz);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 为标准岩石材质注入世界法线 Y 向原生青苔混合（支持 InstancedMesh，彻底告别塑料绿半球瓜皮帽！）
 */
function applyWorldNormalMossShader(THREE, mat) {
  mat.customProgramCacheKey = () => 'w3d_granite_world_moss_near_v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vRockWorldNorm;
        varying vec3 vRockWorldPos;
        `
      )
      .replace(
        '#include <worldpos_vertex>',
        /* glsl */ `
        #include <worldpos_vertex>
        vec3 rockN = objectNormal;
        #ifdef USE_INSTANCING
          rockN = mat3(instanceMatrix) * rockN;
          vec4 rockWp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        #else
          vec4 rockWp = modelMatrix * vec4(transformed, 1.0);
        #endif
        vRockWorldNorm = normalize(mat3(modelMatrix) * rockN);
        vRockWorldPos = rockWp.xyz;
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vRockWorldNorm;
        varying vec3 vRockWorldPos;
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        float mossNoise = sin(vRockWorldPos.x * 4.8 + vRockWorldPos.z * 3.7) * 0.5
                        + cos(vRockWorldPos.x * 11.2 - vRockWorldPos.z * 9.4) * 0.35
                        + sin(vRockWorldPos.y * 8.0 + vRockWorldPos.x * 6.5) * 0.15;
        float mossMask = smoothstep(0.46, 0.84, vRockWorldNorm.y + mossNoise * 0.24);
        vec3 natMossCol = mix(vec3(0.11, 0.24, 0.18), vec3(0.18, 0.32, 0.23), mossNoise * 0.5 + 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, natMossCol, mossMask * 0.58);
        `
      );
  };
}

function makePuddleRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 柔和 2D FBM 冰融/星光镜洼（纯 2D 各向同性涟漪与云星镜影 + 霜露柔边 + 主角踏水/雨滴同心涟漪）
 * 彻底消除传统城市湿水洼在夜晚产生的周期性条形码琥珀路灯切片纹！
 */
function createStarlightMirrorPuddle(THREE, tracker, {
  radiusX = 1.25,
  radiusZ = 0.60,
  color = 0x326fa6,
  opacity = 0.56,
  seed = 19,
  y = 0.022,
} = {}) {
  const g = new THREE.Group();
  const rng = makePuddleRng(seed * 613 + 29);

  // 有机谐波扰动无硬边轮廓（36 段二次贝塞尔平滑闭合）
  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const p3 = rng() * Math.PI * 2;
  const contourPts = [];
  const segs = 36;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const mod = 1.0
      + 0.18 * Math.cos(2 * a + p1)
      + 0.12 * Math.sin(3 * a + p2)
      + 0.07 * Math.cos(5 * a + p3);
    contourPts.push(new THREE.Vector2(Math.cos(a) * radiusX * mod, Math.sin(a) * radiusZ * mod));
  }

  const shape = new THREE.Shape();
  const lastPt = contourPts[contourPts.length - 1];
  shape.moveTo((lastPt.x + contourPts[0].x) * 0.5, (lastPt.y + contourPts[0].y) * 0.5);
  for (let i = 0; i < contourPts.length; i++) {
    const curr = contourPts[i];
    const next = contourPts[(i + 1) % contourPts.length];
    shape.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  shape.closePath();

  const puddleGeo = tracker.geo(new THREE.ShapeGeometry(shape, 16));
  puddleGeo.computeBoundingBox();
  const bb = puddleGeo.boundingBox;
  const spanX = Math.max(0.01, bb.max.x - bb.min.x);
  const spanY = Math.max(0.01, bb.max.y - bb.min.y);
  const uvAttr = puddleGeo.attributes.uv;
  const posAttr = puddleGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    uvAttr.setXY(i, (posAttr.getX(i) - bb.min.x) / spanX, (posAttr.getY(i) - bb.min.y) / spanY);
  }
  uvAttr.needsUpdate = true;
  puddleGeo.rotateX(-Math.PI * 0.5);

  const uniforms = {
    uTime: { value: 0 },
    uOpacity: { value: opacity },
    uRain: { value: 0 },
    uNight: { value: 1.0 },
    uDusk: { value: 0.0 },
    uSeed: { value: (seed % 97) * 0.37 },
    uTint: { value: new THREE.Color(color) },
    uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uRippleAge: { value: 9.0 },
  };

  const puddleMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms,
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
      uniform float uOpacity;
      uniform float uRain;
      uniform float uNight;
      uniform float uDusk;
      uniform float uSeed;
      uniform vec3 uTint;
      uniform vec2 uRippleCenter;
      uniform float uRippleAge;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm2d(vec2 p) {
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        float v = 0.0;
        float amp = 0.52;
        for (int i = 0; i < 3; i++) {
          v += amp * vnoise(p);
          p = rot * p * 2.12 + vec2(3.7, 1.9);
          amp *= 0.48;
        }
        return v;
      }

      void main() {
        vec2 cUv = vUv - vec2(0.5);
        float radialD = length(cUv * 2.0);

        // 纯 2D FBM 有机扰动平滑二次羽化岸缘（彻底零硬切圈、零条形码）
        float shoreNoise = fbm2d(vUv * 5.0 + uSeed) * 0.24;
        float shoreMask = 1.0 - smoothstep(0.26, 0.96, radialD + shoreNoise - 0.08);
        shoreMask = shoreMask * shoreMask;
        if (shoreMask <= 0.004) discard;

        vec2 wp = vWorldPos.xz;
        float t = uTime * 0.42;

        // 双尺度各向同性 2D FBM 缓动水面涟漪（无任何 1D 水平/垂直周期条纹）
        float nA = fbm2d(wp * 2.1 + vec2(t * 0.34, -t * 0.26) + uSeed);
        float nB = fbm2d(wp * 4.0 + vec2(-t * 0.38, t * 0.29) - uSeed * 1.3);
        float rippleMod = (nA * 0.62 + nB * 0.38) - 0.5;

        // 主角踏水同心星光涟漪
        float stepWave = 0.0;
        if (uRippleAge < 1.35) {
          float rd = length(vUv - uRippleCenter);
          float front = uRippleAge * 0.42;
          float ring = exp(-pow((rd - front) * 24.0, 2.0)) * (1.0 - uRippleAge / 1.35);
          stepWave = ring * 0.52;
        }

        // 降雨细密 2D 圆环雨滴涟漪
        float rainRing = 0.0;
        if (uRain > 0.04) {
          vec2 rCell = wp * 2.35;
          vec2 rId = floor(rCell);
          vec2 rG = fract(rCell) - 0.5;
          float rPh = fract(uTime * 1.45 + hash21(rId + uSeed));
          float rEnv = smoothstep(0.0, 0.14, rPh) * (1.0 - rPh);
          rainRing = smoothstep(0.048, 0.0, abs(length(rG) - rPh * 0.38)) * rEnv * uRain * 0.42;
        }

        // 柔和菲涅尔星夜暗镜反射：深幽夜蓝水底 -> 掠射角映出星河冰青天光与柔云倒影
        vec3 viewV = normalize(cameraPosition - vWorldPos);
        float fresnel = 0.16 + 0.84 * pow(1.0 - clamp(viewV.y, 0.0, 1.0), 2.7);

        vec3 deepWater = mix(vec3(0.048, 0.105, 0.165), vec3(0.026, 0.058, 0.115), uNight);
        vec3 nightSky = mix(vec3(0.28, 0.52, 0.78), uTint, 0.45);
        vec3 daySky = mix(vec3(0.56, 0.74, 0.88), uTint, 0.30);
        vec3 duskSky = vec3(0.46, 0.44, 0.62);
        vec3 skyRefl = mix(mix(daySky, nightSky, uNight), duskSky, uDusk * 0.52);

        // 柔和 2D FBM 星云/月影团块倒影（绝无条形码或城市琥珀路灯切片）
        float cloudPatch = smoothstep(0.26, 0.82, fbm2d(wp * 0.92 + vec2(rippleMod * 0.48, rippleMod * 0.36)));
        vec3 col = mix(deepWater, skyRefl, clamp(fresnel * (0.40 + cloudPatch * 0.48), 0.0, 0.80));

        // 极克制的星夜倒影星尘微点（随波轻微晃动，仅夜/暮隐约可见，防过曝）
        vec2 starGrid = (wp + vec2(rippleMod * 0.12, -rippleMod * 0.10)) * 5.2;
        vec2 sCell = floor(starGrid);
        vec2 sF = fract(starGrid) - 0.5;
        float sSeed = hash21(sCell + uSeed * 3.1);
        if (sSeed > 0.915) {
          vec2 sJit = (vec2(hash21(sCell + 2.3), hash21(sCell + 8.7)) - 0.5) * 0.52;
          float sDot = smoothstep(0.11, 0.015, length(sF - sJit));
          float sTwinkle = 0.55 + 0.45 * sin(uTime * 2.4 + sSeed * 52.0);
          vec3 sCol = sSeed > 0.965 ? vec3(0.92, 0.86, 0.64) : vec3(0.68, 0.88, 0.98);
          float sVis = clamp(uNight * 0.85 + uDusk * 0.30, 0.0, 1.0) * (1.0 - uRain * 0.55);
          col += sCol * sDot * sTwinkle * sVis * 0.28 * shoreMask;
        }

        // 冰融微霜柔边过渡（极轻柔浅冰青，贴合岸缘）
        float frostEdge = smoothstep(0.56, 0.86, radialD + shoreNoise - 0.08) * shoreMask;
        col = mix(col, vec3(0.64, 0.82, 0.94), frostEdge * 0.18);
        col += vec3(0.66, 0.86, 0.98) * (stepWave + rainRing);

        float rainGloss = 1.0 + uRain * 0.22;
        float alpha = clamp(shoreMask * uOpacity * (0.68 + fresnel * 0.32) * rainGloss, 0.0, 0.78);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const puddleMesh = new THREE.Mesh(puddleGeo, puddleMat);
  puddleMesh.position.y = y;
  puddleMesh.renderOrder = 2;
  g.add(puddleMesh);

  let lastElapsed = 0;
  function triggerRipple(localX = 0, localZ = 0) {
    uniforms.uRippleCenter.value.set(
      THREE.MathUtils.clamp(0.5 + localX / Math.max(0.5, radiusX * 2), 0.15, 0.85),
      THREE.MathUtils.clamp(0.5 + localZ / Math.max(0.5, radiusZ * 2), 0.15, 0.85)
    );
    uniforms.uRippleAge.value = 0.0;
  }

  function update(elapsed = 0, env = null) {
    const dtStep = Math.max(0, Math.min(0.1, elapsed - lastElapsed));
    lastElapsed = elapsed;
    uniforms.uTime.value = elapsed;
    if (uniforms.uRippleAge.value < 2.0) {
      uniforms.uRippleAge.value += dtStep;
    }
    if (env) {
      uniforms.uRain.value = typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
      uniforms.uNight.value = env.nightFactor ?? 1.0;
      uniforms.uDusk.value = env.duskFactor ?? 0.0;
    }
  }

  g.mesh = puddleMesh;
  g.material = puddleMat;
  g.uniforms = uniforms;
  g.triggerRipple = triggerRipple;
  g.update = update;
  return g;
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'glow_sheep_hill_near_layer';

  const walkBounds =
    (sceneMeta && sceneMeta.walkBounds) ||
    (meta && meta.walkBounds) ||
    { minX: -18.5, maxX: 18.5, minZ: -2.6, maxZ: 2.8 };
  const fgMinZ = walkBounds.maxZ + 0.55; // 3.35m，前景框景严格置于此线以外

  // 共享 PBR 凹凸与粗糙度贴图引用（严禁放入 tracker.tex！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const graniteTex = createGraniteSpeckleTex(THREE, tracker);

  // 精制材质（全由 tracker.mat 管理）：深暖青石 + 原生花岗岩青苔岩
  const warmBridgeStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x626b73,
    map: graniteTex,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughnessMap: roughAshlar,
    roughness: 0.86,
    metalness: 0.04,
  }));

  const weatheredRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x82898e,
    map: graniteTex,
    bumpMap: bumpAshlar,
    bumpScale: 0.036,
    roughnessMap: roughAshlar,
    roughness: 0.90,
    metalness: 0.03,
  }));
  applyWorldNormalMossShader(THREE, weatheredRockMat);

  const rockGrassBladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x35646f,
    vertexColors: true,
    emissive: new THREE.Color(0x163540),
    emissiveIntensity: 0.26,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.22,
    side: THREE.DoubleSide,
  }));
  rockGrassBladeMat.customProgramCacheKey = () => 'w3d_gsh_near_sky_tuft_v1';
  rockGrassBladeMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTuftSkyNormV;\n')
      .replace(
        '#include <defaultnormal_vertex>',
        '#include <defaultnormal_vertex>\nvTuftSkyNormV = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));\n'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTuftSkyNormV;\n')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, vTuftSkyNormV, 0.84));\n'
      );
  };

  const pineBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x382820,
    bumpMap: bumpWood,
    bumpScale: 0.026,
    roughness: 0.88,
    metalness: 0.02,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x202a3c,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const archAnimators = [];
  const refinedFlowers = [];
  const replacedPlaceholders = [];

  const tmpObj = new THREE.Object3D();

  /* ==========================================================================
   * 【R6 审图纠偏】可逆隐藏原场景 34 株低模二十面体棒状星花占位，原位替换为精雕五瓣星光蓝/金花簇
   * ========================================================================== */
  const starFlowerSites = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const ch = built.group.children;
    for (let i = 0; i < ch.length; i++) {
      const obj = ch[i];
      if (
        obj &&
        obj.isGroup &&
        obj.children &&
        obj.children.length === 3 &&
        obj.children[0] &&
        obj.children[0].isMesh &&
        obj.children[0].geometry &&
        obj.children[0].geometry.type === 'CylinderGeometry' &&
        obj.children[1] &&
        obj.children[1].isMesh &&
        obj.children[1].geometry &&
        obj.children[1].geometry.type === 'IcosahedronGeometry' &&
        obj.children[2] &&
        obj.children[2].isSprite
      ) {
        replacedPlaceholders.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
        const hex = obj.children[1].material && obj.children[1].material.emissive
          ? obj.children[1].material.emissive.getHex()
          : 0xbae6fd;
        starFlowerSites.push({
          x: obj.position.x,
          y: obj.position.y,
          z: obj.position.z,
          scale: obj.scale.x || 1.0,
          colHex: hex,
        });
      }
    }
  }

  // 构建低矮成簇春夜野花丛（每丛 3-5 枝不同高矮微弯细茎 + 舒展星形小花 + 明快翠绿草叶衬底，严滤木桥与溪水，彻底告别塑料棉签！）
  if (starFlowerSites.length > 0) {
    // 3 种不同高矮弧度的纤细弯曲花茎（半径 0.008m，极度轻盈自然）
    const stemHeights = [0.22, 0.29, 0.35];
    const stemTips = [
      new THREE.Vector3(0.055, 0.22, 0.01),
      new THREE.Vector3(0.075, 0.29, -0.015),
      new THREE.Vector3(0.092, 0.35, 0.018),
    ];
    const curvedStemGeos = stemHeights.map((sh, idx) => {
      const tip = stemTips[idx];
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(tip.x * 0.28, sh * 0.38, tip.z * 0.3),
        new THREE.Vector3(tip.x * 0.72, sh * 0.75, tip.z * 0.7),
        tip.clone(),
      ]);
      return tracker.geo(new THREE.TubeGeometry(curve, 7, 0.0085, 5, false));
    });

    // 柔弯尖细翠绿草叶（微弯自然垂弧，告别僵硬直圆锥）
    const grassBladeGeo = tracker.geo((() => {
      const gLeaf = new THREE.PlaneGeometry(0.048, 0.22, 1, 4);
      gLeaf.translate(0, 0.11, 0);
      const lp = gLeaf.attributes.position;
      for (let v = 0; v < lp.count; v++) {
        const y = lp.getY(v);
        const t = Math.max(0, Math.min(1, y / 0.22));
        // 顶部收尖为草叶尖端，同时向外温柔弯曲
        const taper = 1.0 - t * 0.88;
        lp.setX(v, lp.getX(v) * taper);
        lp.setZ(v, t * t * 0.095);
      }
      lp.needsUpdate = true;
      gLeaf.computeVertexNormals();
      return gLeaf;
    })());

    // 舒展五瓣星形小花瓣几何
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.quadraticCurveTo(0.028, 0.026, 0.016, 0.074);
    petalShape.quadraticCurveTo(0, 0.094, -0.016, 0.074);
    petalShape.quadraticCurveTo(-0.028, 0.026, 0, 0);
    const petalGeo = tracker.geo(new THREE.ShapeGeometry(petalShape, 5));
    const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.015, 6, 6));

    const stemLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3d9472,
      emissive: new THREE.Color(0x103828),
      emissiveIntensity: 0.18,
      roughness: 0.74,
      side: THREE.DoubleSide,
    }));

    // 4 种柔和春夜星花色系（冰蓝 / 嫩青 / 暖金 / 柔薰紫 — 低饱和细腻柔光绝不发白过曝）
    const petalBasePalette = [0x82cbf8, 0xa2e5be, 0xf6d884, 0xb4bdf4];
    const petalEmissivePalette = [0x38bdf8, 0x6ee7b7, 0xf2c249, 0x818cf8];
    const petalMats = petalBasePalette.map((baseHex, idx) => tracker.mat(new THREE.MeshStandardMaterial({
      color: baseHex,
      emissive: new THREE.Color(petalEmissivePalette[idx]),
      emissiveIntensity: 0.28,
      roughness: 0.38,
      side: THREE.DoubleSide,
    })));
    const stamenMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xf5c84c),
      emissiveIntensity: 0.42,
      roughness: 0.30,
    }));
    const spriteMats = petalEmissivePalette.map((hex) => tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: hex,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));

    for (let i = 0; i < starFlowerSites.length; i++) {
      const site = starFlowerSites[i];
      // 双重严格排斥：绝对禁止木桥桥面/台阶/桥墩、星溪水体、篝火半径 1.30m/茶桌半径 1.25m 与石板主步径内长花！
      if (Math.abs(site.x + 6.2) < 2.4 && site.z < -1.2) continue;
      if (site.z < -2.62 && site.z > -7.8) continue;
      if (Math.hypot(site.x - 2.26, site.z + 1.24) < 1.30) continue;
      if (Math.hypot(site.x - 0.78, site.z + 1.29) < 1.25) continue;
      const pathZ = Math.sin(((site.x + 17.6) / 35.2) * Math.PI * 2.25 + 0.5) * 0.95 + (site.x < -8.8 ? 0.55 : 0);
      if (Math.abs(site.z - pathZ) < 0.90) continue;

      const isFront = site.z > 2.55;
      const sc = isFront ? Math.min(0.84, site.scale * 0.92) : Math.min(1.04, site.scale * 0.94);
      const palIdx = i % petalBasePalette.length;

      const fg = new THREE.Group();
      fg.position.set(site.x, site.y, site.z);
      fg.rotation.y = (i * 2.17) % (Math.PI * 2);
      fg.scale.setScalar(sc);

      // 7 片明快翠绿弧弯草叶簇衬底，扎根地面饱满立体
      for (let l = 0; l < 7; l++) {
        const la = (l / 7) * Math.PI * 2 + (i % 3) * 0.25;
        const lr = 0.03 + (l % 2) * 0.045;
        const lf = new THREE.Mesh(grassBladeGeo, stemLeafMat);
        lf.position.set(Math.cos(la) * lr, -0.01, Math.sin(la) * lr);
        lf.rotation.set(0.28 + (l % 3) * 0.14, la, (l % 2 === 0 ? 0.12 : -0.12));
        const lSc = 0.78 + (l % 3) * 0.18;
        lf.scale.set(lSc, lSc, lSc);
        fg.add(lf);
      }

      // 每丛 3-5 枝错落微弯细茎 + 舒展星形小花
      const branchCount = 3 + (i % 3); // 3, 4, or 5 枝
      for (let b = 0; b < branchCount; b++) {
        const bAng = (b / branchCount) * Math.PI * 2 + i * 0.7;
        const bRad = b === 0 ? 0.015 : (0.045 + (b % 2) * 0.04);
        const variantIdx = (b + i) % curvedStemGeos.length;
        const bPivot = new THREE.Group();
        bPivot.position.set(Math.cos(bAng) * bRad, 0, Math.sin(bAng) * bRad);
        bPivot.rotation.y = bAng;
        const bSc = 0.84 + ((b * 7 + i) % 4) * 0.09;
        bPivot.scale.setScalar(bSc);

        const stem = new THREE.Mesh(curvedStemGeos[variantIdx], stemLeafMat);
        bPivot.add(stem);

        const tip = stemTips[variantIdx];
        const blossom = new THREE.Group();
        blossom.position.copy(tip);
        blossom.rotation.set(0.16, 0, -0.34);
        const subPal = (palIdx + (b === branchCount - 1 ? 1 : 0)) % petalBasePalette.length;
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          const pt = new THREE.Mesh(petalGeo, petalMats[subPal]);
          pt.rotation.y = pa;
          pt.rotation.x = 1.02; // 舒展外绽呈星形小花
          blossom.add(pt);
        }
        const core = new THREE.Mesh(stamenGeo, stamenMat);
        core.position.y = 0.012;
        blossom.add(core);
        bPivot.add(blossom);

        if (b === 0) {
          const halo = new THREE.Sprite(spriteMats[palIdx]);
          halo.position.set(tip.x, tip.y + 0.02, tip.z);
          halo.scale.set(0.24, 0.24, 1);
          bPivot.add(halo);
        }
        fg.add(bPivot);
      }

      group.add(fg);
      refinedFlowers.push({
        group: fg,
        baseX: site.x,
        phase: i * 0.93,
      });
    }

    // 保存共享材质以便 update 同步昼夜呼吸
    refinedFlowers.petalMats = petalMats;
    refinedFlowers.spriteMats = spriteMats;
  }

  /* ==========================================================================
   * 【R2】春夜电影级前景框景（严格 z >= fgMinZ = 3.35，彻底清除冬雪白球与蓝乐高方块！）
   *   1) 有机雕塑风化苔藓原野石丛（平滑索引雕塑岩 + 春苔绒垫，中央 x ∈ [-4.6, +4.6] 全留空）
   *   2) 外翼低矮柔和春夜野花与草蕨簇（柔绿春色，零荧光蓝塑料片！）
   *   3) 轻盈外撤的画角斜探枝桠（严格让出左上标题卡与右上风车/天气 HUD）
   * ========================================================================== */

  // 2.1 高细分有机雕塑自然花岗岩丛（原生世界法线 Y 向青苔 + 立体草叶扎根，彻底删除亮绿半球“瓜皮帽”！）
  const sculptedBorderStoneGeo = tracker.geo((() => {
    const gStone = new THREE.IcosahedronGeometry(0.46, 3);
    const sp = gStone.attributes.position;
    for (let v = 0; v < sp.count; v++) {
      const vx = sp.getX(v);
      const vy = sp.getY(v);
      const vz = sp.getZ(v);
      const n = 1.0
        + Math.sin(vx * 6.8 + vz * 5.6) * 0.11
        + Math.cos(vy * 7.8 - vx * 5.4) * 0.08
        + Math.sin(vz * 11.4 + vy * 9.2) * 0.035;
      const flatBot = vy < 0 ? 0.52 : 0.74;
      sp.setXYZ(v, vx * 1.15 * n, vy * flatBot * n, vz * 0.92 * n);
    }
    sp.needsUpdate = true;
    gStone.computeVertexNormals();
    return gStone;
  })());

  // 岩石基脚立体弧弯小草簇几何（P0-2：朝上顶点法线 (0,1,0) 正常接月光 + 柔弯叶形，彻底告别死黑剪纸三角！）
  const rockFootTuftGeo = tracker.geo((() => {
    const pos = [];
    const norm = [];
    const col = [];
    const idx = [];
    const blades = 7;
    for (let b = 0; b < blades; b++) {
      const a = (b / blades) * Math.PI * 2 + 0.25 + (b % 2) * 0.18;
      const ca = Math.cos(a), sa = Math.sin(a);
      const px = -sa * 0.020, pz = ca * 0.020;
      const ox = ca * 0.032, oz = sa * 0.032;
      const h = 0.16 + (b % 3) * 0.055;
      const midLean = 0.045 + (b % 2) * 0.022;
      const tipLean = 0.12 + (b % 3) * 0.038;
      const base = b * 5;
      pos.push(ox - px, 0, oz - pz);
      pos.push(ox + px, 0, oz + pz);
      pos.push(ox + ca * midLean - px * 0.56, h * 0.52, oz + sa * midLean - pz * 0.56);
      pos.push(ox + ca * midLean + px * 0.56, h * 0.52, oz + sa * midLean + pz * 0.56);
      pos.push(ox + ca * tipLean, h * 0.96, oz + sa * tipLean);
      const nx = ca * 0.10, ny = 0.995, nz = sa * 0.10;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      for (let v = 0; v < 5; v++) {
        norm.push(nx / nLen, ny / nLen, nz / nLen);
      }
      const shade = [0.78, 0.78, 0.94, 0.94, 1.08];
      for (let v = 0; v < 5; v++) {
        col.push(shade[v] * 0.95, shade[v] * 1.02, shade[v] * 1.04);
      }
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  })());

  const outcropAnchors = [
    { x: -14.8, z: fgMinZ + 0.58, count: 4 },
    { x: -10.8, z: fgMinZ + 0.64, count: 3 },
    { x: -7.6, z: fgMinZ + 0.56, count: 4 },
    { x: -5.3, z: fgMinZ + 0.52, count: 3 },
    { x: 5.5, z: fgMinZ + 0.52, count: 3 },
    { x: 7.9, z: fgMinZ + 0.58, count: 4 },
    { x: 11.2, z: fgMinZ + 0.62, count: 3 },
    { x: 14.9, z: fgMinZ + 0.58, count: 4 },
  ];
  let curbSeed = 71;
  const nextRand = () => {
    curbSeed = (curbSeed * 1664525 + 1013904223) >>> 0;
    return curbSeed / 4294967296;
  };
  const borderStones = [];
  const borderGrassTufts = [];
  const borderStonePalette = [0x82878b, 0x747a7f, 0x8f8e88, 0x798084];

  for (let a = 0; a < outcropAnchors.length; a++) {
    const an = outcropAnchors[a];
    const sh = H.createContactShadowDecal(tracker, {
      w: 2.05,
      d: 1.15,
      opacity: 0.34,
      y: 0.011,
      shape: 'oval',
      color: 0x091322,
    });
    sh.position.set(an.x, 0.011, an.z);
    group.add(sh);

    for (let k = 0; k < an.count; k++) {
      const ang = (k / an.count) * Math.PI * 2 + a * 0.8;
      const dist = k === 0 ? 0 : (0.36 + nextRand() * 0.44);
      const bx = an.x + Math.cos(ang) * dist * 1.35;
      const bz = an.z + Math.sin(ang) * dist * 0.42;
      const scBase = k === 0 ? (0.84 + nextRand() * 0.22) : (0.48 + nextRand() * 0.32);
      const sx = scBase * (1.05 + nextRand() * 0.32);
      const sy = scBase * (0.40 + nextRand() * 0.20);
      const sz = scBase * (0.85 + nextRand() * 0.30);
      const ry = nextRand() * Math.PI * 2;
      borderStones.push({
        x: bx, y: sy * 0.22 - 0.05, z: bz,
        sx, sy, sz, ry,
        hex: borderStonePalette[(a + k) % borderStonePalette.length],
      });
      // 在岩石基脚边缘扎入 2 簇立体草叶，自然融地
      for (let gIdx = 0; gIdx < 2; gIdx++) {
        const ga = nextRand() * Math.PI * 2;
        borderGrassTufts.push({
          x: bx + Math.cos(ga) * (0.28 * sx),
          y: -0.01,
          z: bz + Math.sin(ga) * (0.24 * sz),
          sc: 0.85 + nextRand() * 0.55,
          ry: nextRand() * Math.PI * 2,
        });
      }
    }
  }

  if (borderStones.length > 0) {
    const stoneInst = new THREE.InstancedMesh(sculptedBorderStoneGeo, weatheredRockMat, borderStones.length);
    const tmpCol = new THREE.Color();
    for (let i = 0; i < borderStones.length; i++) {
      const b = borderStones[i];
      tmpObj.position.set(b.x, b.y, b.z);
      tmpObj.rotation.set(0, b.ry, 0);
      tmpObj.scale.set(b.sx, b.sy, b.sz);
      tmpObj.updateMatrix();
      stoneInst.setMatrixAt(i, tmpObj.matrix);
      tmpCol.setHex(b.hex);
      stoneInst.setColorAt(i, tmpCol);
    }
    stoneInst.instanceMatrix.needsUpdate = true;
    if (stoneInst.instanceColor) stoneInst.instanceColor.needsUpdate = true;
    stoneInst.receiveShadow = true;
    group.add(stoneInst);
  }

  if (borderGrassTufts.length > 0) {
    const tuftInst = new THREE.InstancedMesh(rockFootTuftGeo, rockGrassBladeMat, borderGrassTufts.length);
    for (let i = 0; i < borderGrassTufts.length; i++) {
      const t = borderGrassTufts[i];
      tmpObj.position.set(t.x, t.y, t.z);
      tmpObj.rotation.set(0, t.ry, 0);
      tmpObj.scale.setScalar(t.sc);
      tmpObj.updateMatrix();
      tuftInst.setMatrixAt(i, tmpObj.matrix);
    }
    tuftInst.instanceMatrix.needsUpdate = true;
    group.add(tuftInst);
  }

  // 2.2 前景远两翼低矮柔绿春夜野花丛（彻底清除荧光蓝塑料灌木片，避让石丛零穿模，严格让出中央通道！）
  const fgFoliageSpecs = [
    { x: -6.45, z: fgMinZ + 0.92, variant: 'flowerbed', style: 'oak', w: 1.25, h: 0.38, d: 0.82, layers: 4, color: 0x528b78, seed: 301 },
    { x: -9.35, z: fgMinZ + 1.08, variant: 'flowerbed', style: 'birch', w: 1.42, h: 0.44, d: 0.90, layers: 5, color: 0x609682, seed: 302 },
    { x: -13.1, z: fgMinZ + 0.98, variant: 'flowerbed', style: 'oak', w: 1.48, h: 0.46, d: 0.92, layers: 5, color: 0x4f8474, seed: 304 },
    { x: 6.65, z: fgMinZ + 0.92, variant: 'flowerbed', style: 'oak', w: 1.25, h: 0.38, d: 0.82, layers: 4, color: 0x528b78, seed: 305 },
    { x: 9.55, z: fgMinZ + 1.08, variant: 'flowerbed', style: 'birch', w: 1.42, h: 0.44, d: 0.90, layers: 5, color: 0x609682, seed: 306 },
    { x: 13.3, z: fgMinZ + 0.98, variant: 'flowerbed', style: 'oak', w: 1.48, h: 0.46, d: 0.92, layers: 5, color: 0x4f8474, seed: 308 },
  ];

  for (let i = 0; i < fgFoliageSpecs.length; i++) {
    const f = fgFoliageSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: f.variant,
      style: f.style,
      width: f.w,
      height: f.h,
      depth: f.d,
      layers: isSoftware ? Math.max(3, f.layers - 1) : f.layers,
      color: f.color,
      swayAmp: 0.042,
      seed: f.seed,
      withShadow: true,
    });
    cluster.position.set(f.x, -0.02, f.z);
    group.add(cluster);
    foliageAnimators.push(cluster);
  }

  // 2.3 轻盈退后的画角斜探春松细枝（P1-5：外推并提亮，绝不压迫左上标题卡与右上风车/天气 HUD！）
  function addPineOverhangCorner({ rootX, rootY, rootZ, dirSign, reach, seedBase }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.28, 0.16),
      new THREE.Vector3(dirSign * reach * 0.42, 0.06, 0.02),
      new THREE.Vector3(dirSign * reach * 0.78, -0.14, -0.10),
      new THREE.Vector3(dirSign * reach, -0.26, -0.18),
    ]);
    const mainBough = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 10, 0.052, 6, false)),
      pineBarkMat
    );
    pivot.add(mainBough);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.36, 0.04, 0.0),
      new THREE.Vector3(dirSign * reach * 0.68, -0.28, -0.18),
      new THREE.Vector3(dirSign * reach * 0.88, -0.42, -0.26),
    ]);
    const subBough = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 8, 0.030, 5, false)),
      pineBarkMat
    );
    pivot.add(subBough);

    // 轻透青银嫩松针簇（体量收束轻盈，画角点睛不压景）
    const pineCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 1.78,
      height: 1.02,
      depth: 1.05,
      layers: isSoftware ? 4 : 5,
      color: 0x8ebcb4,
      swayAmp: 0.045,
      seed: seedBase + 1,
      withShadow: false,
    });
    pineCanopy.position.set(dirSign * reach * 0.72, -0.10, -0.10);
    pivot.add(pineCanopy);
    foliageAnimators.push(pineCanopy);

    // 纤细垂落藤丝（短巧轻柔）
    const softVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.88,
      height: 1.05,
      depth: 0.32,
      layers: isSoftware ? 3 : 4,
      color: 0x7cb8a4,
      swayAmp: 0.055,
      seed: seedBase + 3,
      withShadow: false,
    });
    softVine.position.set(dirSign * reach * 0.82, -0.14, -0.16);
    pivot.add(softVine);
    foliageAnimators.push(softVine);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上与右上极角轻拂细枝（外移至 rootX ±10.45, rootY 7.35, reach 1.90，100% 净空标题卡与风车/HUD）
  addPineOverhangCorner({ rootX: -10.45, rootY: 7.35, rootZ: fgMinZ + 1.85, dirSign: 1, reach: 1.90, seedBase: 411 });
  addPineOverhangCorner({ rootX: 10.45, rootY: 7.35, rootZ: fgMinZ + 1.85, dirSign: -1, reach: 1.90, seedBase: 511 });
  // 漫游东西端延续轻盈框景
  addPineOverhangCorner({ rootX: -20.8, rootY: 7.05, rootZ: fgMinZ + 1.80, dirSign: 1, reach: 1.85, seedBase: 611 });
  addPineOverhangCorner({ rootX: 20.8, rootY: 7.05, rootZ: fgMinZ + 1.80, dirSign: -1, reach: 1.85, seedBase: 711 });

  /* ==========================================================================
   * 【R3】中景精雕石构与北境纹章帷旗
   *   - 彻底移除泡沫塑料哥特拱门（bridgeGothicArch / westStarArch）、平面贴纸风车门套（millDoorArch）
   *     与冗余铅笔雪顶界桩（daisTrimGroup）
   *   - 保留干净石砌桥台 + 桥北低矮苔藓田园石界柱 + 外移 1.5m 防剪影贴边的山脊纹章旗
   * ========================================================================== */

  // 3.1 P0-4：跨溪木拱桥（x = -6.2, z = -5.1）倒角凿面阶梯砌石桥台（废除生硬裸方块盒子，配转角隅石、倒角盖石与岸脚苔岩！）
  const bridgeCapShape = new THREE.Shape();
  bridgeCapShape.moveTo(-1.26, -0.39);
  bridgeCapShape.lineTo(1.26, -0.39);
  bridgeCapShape.lineTo(1.26, 0.39);
  bridgeCapShape.lineTo(-1.26, 0.39);
  bridgeCapShape.closePath();
  const bridgeCapGeo = tracker.geo(new THREE.ExtrudeGeometry(bridgeCapShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  bridgeCapGeo.rotateX(-Math.PI * 0.5);

  const bridgeBlockGeo = tracker.geo((() => {
    const g = new THREE.BoxGeometry(0.64, 0.28, 0.42, 3, 2, 2);
    const gp = g.attributes.position;
    for (let v = 0; v < gp.count; v++) {
      let vx = gp.getX(v), vy = gp.getY(v), vz = gp.getZ(v);
      const soft = Math.max(0, (Math.abs(vx) / 0.32) * (Math.abs(vy) / 0.14) + (Math.abs(vy) / 0.14) * (Math.abs(vz) / 0.21) - 1.25) * 0.08;
      vx *= (1 - soft);
      vy *= (1 - soft);
      vz *= (1 - soft);
      gp.setXYZ(v, vx, vy, vz);
    }
    gp.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })());
  [
    { x: -6.2, y: -0.44, z: -2.56 },
    { x: -6.2, y: -0.44, z: -7.74 },
  ].forEach((bp, bpIdx) => {
    const pg = new THREE.Group();
    pg.name = `bridge_masonry_abutment_${bpIdx}`;
    pg.position.set(bp.x, bp.y, bp.z);
    // 3 层错缝倒角砌石墩体（彻底告别裸 BoxGeometry！）
    for (let row = 0; row < 3; row++) {
      const cols = row === 1 ? 3 : 4;
      for (let c = 0; c < cols; c++) {
        const bx = (c - (cols - 1) * 0.5) * (row === 1 ? 0.74 : 0.58);
        const st = new THREE.Mesh(bridgeBlockGeo, (row + c) % 2 === 0 ? weatheredRockMat : warmBridgeStoneMat);
        st.position.set(bx, -0.22 + row * 0.24, (c % 2 === 0 ? 0.02 : -0.02));
        st.scale.set(row === 1 ? 1.12 : 0.94, 0.92, 1.56);
        st.receiveShadow = true;
        pg.add(st);
      }
    }
    const cap = new THREE.Mesh(bridgeCapGeo, warmBridgeStoneMat);
    cap.position.y = 0.38;
    cap.receiveShadow = true;
    // 桥台两角半埋苔岩与弧弯小草簇自然融地
    [-1.24, 1.24].forEach((mx, sideIdx) => {
      const rock = new THREE.Mesh(sculptedBorderStoneGeo, weatheredRockMat);
      rock.position.set(mx, 0.12, 0.16);
      rock.scale.set(0.68, 0.52, 0.62);
      rock.rotation.y = sideIdx * 1.9 + bpIdx;
      const tuft = new THREE.Mesh(rockFootTuftGeo, rockGrassBladeMat);
      tuft.position.set(mx * 0.94, 0.36, 0.24);
      tuft.scale.setScalar(1.22);
      pg.add(rock, tuft);
    });
    pg.add(cap);
    group.add(pg);
  });

  // 3.3 风动北境蓝银纹章帷旗（风车左右翼外移 >= 1.5m 彻底消除剪影切线贴边，深暖青石旗座沉稳自然！）
  const bannerPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.046, 2.78, 8));
  const bannerBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.13, 0.18, 0.22, 8));
  const bannerTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.078, 0));
  const bannerCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.050, 0.068, 8));
  const bannerBracketGeo = tracker.geo(new THREE.BoxGeometry(0.052, 0.040, 0.122));
  const bannerSaddleGeo = tracker.geo(new THREE.TorusGeometry(0.035, 0.009, 6, 12));

  const bannerSpecs = [
    // 山脊风车石坡台左右翼蓝银纹章旗（外移至 x = 5.95 / 14.05，与风车扇叶零剪影相切！）
    { x: 5.95, y: sampleHillHeight(5.95, -12.35) - 0.14, z: -12.35, ry: -0.18, w: 0.66, h: 1.72, p: '#1658eb', a: '#e8c776', emblem: 'crystal' },
    { x: 14.05, y: sampleHillHeight(14.05, -12.75) - 0.14, z: -12.75, ry: -0.30, w: 0.66, h: 1.72, p: '#1e40af', a: '#e8c776', emblem: 'crest' },
    // 跨溪木桥北岸西侧坡缘迎风旗（远离界柱与北岸提灯）
    { x: -9.05, y: sampleHillHeight(-9.05, -8.12) - 0.14, z: -8.12, ry: 0.16, w: 0.58, h: 1.56, p: '#1658eb', a: '#bae6fd', emblem: 'crystal' },
    // 东侧北风堡方向古路牌旁迎风旗（坐落坡缘 z = -2.25，绝不挡行道）
    { x: 17.55, y: 0, z: -2.25, ry: -0.26, w: 0.58, h: 1.56, p: '#1d4ed8', a: '#fde68a', emblem: 'fleur' },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(bs.x, bs.y, bs.z);
    pg.rotation.y = bs.ry;

    const pole = new THREE.Mesh(bannerPoleGeo, ironMat);
    pole.position.y = 1.38;
    const base = new THREE.Mesh(bannerBaseGeo, warmBridgeStoneMat);
    base.position.y = 0.11;
    const tip = new THREE.Mesh(bannerTipGeo, goldMat);
    tip.position.y = 2.83;
    // 锻铁抱箍 + 水平挑杆 + 横杆托环：将旗杆（z=0）与旗顶横杆（y=2.61, z=0.10）刚性锚接（零浮空）
    const collar = new THREE.Mesh(bannerCollarGeo, ironMat);
    collar.position.set(0, 2.61, 0);
    const bracket = new THREE.Mesh(bannerBracketGeo, ironMat);
    bracket.position.set(0, 2.61, 0.048);
    const saddle = new THREE.Mesh(bannerSaddleGeo, goldMat);
    saddle.rotation.y = Math.PI * 0.5;
    saddle.position.set(0, 2.61, 0.10);
    pg.add(pole, base, tip, collar, bracket, saddle);

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(0, 2.58, 0.10);
    pg.add(banner);
    group.add(pg);
    bannerAnimators.push({
      banner,
      phase: i * 1.95 + 0.4,
      speedMult: 0.86 + (i % 3) * 0.14,
      ampMult: 0.88 + ((i + 1) % 3) * 0.12,
    });
  }

  /* ==========================================================================
   * 【R4】地坪星河融雪水镜扎根（4 处高反光有机积水镜面 + 全面接触阴影去悬浮）
   * ========================================================================== */

  // 4.1 4 处雨天湿态 2D FBM 星光镜洼（默认晴夜严格 visible = false 彻底杜绝油斑，仅雨天 rainIntensity >= 0.05 淡入！）
  const puddleSpecs = [
    // 中央星河水镜（避让前移后的野营矮茶桌与篝火区）
    { x: -1.45, z: -1.85, rx: 1.12, rz: 0.52, col: 0x2c6399, baseOp: 0.58, seed: 19 },
    // 东溪岸极光水镜
    { x: 14.35, z: -1.62, rx: 1.18, rz: 0.54, col: 0x326fa6, baseOp: 0.56, seed: 31 },
    // 西草甸星露水洼
    { x: -10.15, z: 1.52, rx: 1.30, rz: 0.66, col: 0x34629c, baseOp: 0.54, seed: 47 },
    // 东草甸星露水洼
    { x: 9.15, z: 1.56, rx: 1.36, rz: 0.68, col: 0x2d6996, baseOp: 0.56, seed: 61 },
  ];

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = createStarlightMirrorPuddle(THREE, tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: 0,
      seed: ps.seed,
      y: 0.022,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.visible = false;
    if (puddle.uniforms && puddle.uniforms.uOpacity) {
      puddle.uniforms.uOpacity.value = 0;
    }
    group.add(puddle);

    puddleEntries.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOp: ps.baseOp,
      phase: i * 1.6,
      lastStepRipple: -10,
    });
  }

  // 4.2 原场景既有全部立柱、石灯、长椅、石台、绞盘、木篱笆与路牌的接地接触阴影
  function addShadow(x, y, z, w, d, opacity, shape = 'oval', rotY = 0) {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0b1526,
    });
    sh.position.set(x, y, z);
    if (rotY) sh.rotation.y = rotY;
    group.add(sh);
  }

  const gY = 0.011;
  // 4 盏南岸欧式锻铁石灰岩提灯柱（与 glow_sheep_hill.js 同步）
  [[-18.4, 0.85], [-8.05, -2.28], [-4.35, -2.28], [15.75, -2.25]].forEach(([lx, lz]) => {
    addShadow(lx, gY, lz, 1.18, 1.18, 0.40, 'oval');
  });
  // 西岸观星雕刻石长椅（与长椅 rotY=0.18 精确对齐柔和外圈 AO）& 东坡风铃木标桩 & 霁馆竹灯标桩 & 北风堡路牌
  addShadow(-9.85, gY, -1.92, 2.85, 1.48, 0.28, 'oval', 0.18);
  addShadow(13.45, gY, -2.30, 0.96, 0.96, 0.38, 'oval');
  addShadow(-16.1, gY, -2.55, 0.92, 0.92, 0.38, 'oval');
  addShadow(18.1, gY, -1.4, 1.05, 1.05, 0.38, 'oval');
  addShadow(17.55, gY, -2.25, 0.92, 0.92, 0.38, 'oval');
  // 牧笛木桩 & 迎风圆石台 & 风车绞盘 & 发光鹅卵石堆
  addShadow(-3.2, gY, 0.4, 1.15, 1.15, 0.40, 'oval');
  addShadow(5.5, gY, -0.6, 4.25, 4.25, 0.44, 'oval');
  addShadow(11.2, gY, -1.4, 1.55, 1.35, 0.42, 'rect');
  addShadow(-8.2, gY, -1.4, 1.18, 1.05, 0.38, 'oval');
  // 溪岸两段乡村木篱笆条状接触阴影（与裁剪后东段栅栏精确对齐）
  addShadow(-0.3, gY, -2.62, 5.4, 0.65, 0.34, 'rect');
  addShadow(9.78, gY, -2.62, 3.6, 0.65, 0.34, 'rect');

  /* ==========================================================================
   * 【R7】中近景漫山萤尾与星溪光尘（收细尺寸至 8.5-9.5，彻底告别肥皂泡！）
   * ========================================================================== */
  const dustConfigs = [
    // 星尘浅溪上方细腻暖青/香槟金微尘
    {
      x: 0.0, y: 2.35, z: -4.6, rz: -0.10,
      opts: { count: isSoftware ? 42 : 68, width: 16.0, height: 4.4, depth: 4.2, colors: [0xd9f99d, 0xfef08a, 0x7dd3fc, 0xe0f2fe], size: 9.5, opacity: 0.46, speed: 0.28, seed: 801 },
    },
    // 迎风圆石台与东草坡轻盈微尘
    {
      x: 5.5, y: 2.85, z: -1.1, rz: 0.14,
      opts: { count: isSoftware ? 32 : 52, width: 6.4, height: 4.8, depth: 3.8, colors: [0x7dd3fc, 0xe0f2fe, 0xfef08a, 0xa7f3d0], size: 8.5, opacity: 0.42, speed: 0.32, seed: 802 },
    },
    // 跨溪木桥与西草坡萤尾星尘
    {
      x: -6.2, y: 2.45, z: -2.9, rz: -0.14,
      opts: { count: isSoftware ? 32 : 52, width: 7.2, height: 4.4, depth: 4.0, colors: [0xd9f99d, 0xbae6fd, 0xfde68a, 0xc7d2fe], size: 9.0, opacity: 0.42, speed: 0.26, seed: 803 },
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
   * 【动态更新循环】update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor ?? 1.0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景风动春草簇、藤丝与画角斜探细枝柔和摇曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.026;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.1 + wind * 1.35) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.82 + bs.seed) * boughAmp * 0.42;
    }

    // 2. 低矮成簇野花丛随风轻摆与柔和微光呼吸（绝不过曝发白）
    const flowerSway = 0.045 + wind * 0.095;
    const flowerGlow = 0.22 + dusk * 0.06 + night * 0.12;
    for (let i = 0; i < refinedFlowers.length; i++) {
      const rf = refinedFlowers[i];
      rf.group.rotation.z = Math.sin(elapsed * (2.0 + wind * 2.4) + rf.phase + rf.baseX * 0.22) * flowerSway;
    }
    if (refinedFlowers.petalMats) {
      for (let i = 0; i < refinedFlowers.petalMats.length; i++) {
        const pulse = 0.92 + 0.08 * Math.sin(elapsed * 2.4 + i * 1.4);
        refinedFlowers.petalMats[i].emissiveIntensity = THREE.MathUtils.clamp(flowerGlow * pulse, 0.20, 0.36);
        refinedFlowers.spriteMats[i].opacity = Math.min(0.14, (0.06 + night * 0.06 + dusk * 0.02) * pulse);
      }
    }

    // 4. 北境蓝银纹章帷旗迎风舒展（独立相位、风速与褶幅，避免同步复制感）
    const bannerStrength = 0.48 + wind * 1.55;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed * (ba.speedMult || 1.0) + ba.phase, bannerStrength * (ba.ampMult || 1.0));
    }

    // 5. 4 处 2D FBM 星光镜洼天气门控：晴夜（rainIntensity < 0.05）严格 visible = false，仅雨天平滑淡入并联动踏水涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    const weatherStr = String(safeEnv.weather || '').toLowerCase();
    const isWet = weatherStr !== 'clear' && rain >= 0.05;
    const wetBlend = isWet ? Math.min(1, (rain - 0.04) / 0.46) : 0;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = isWet;
      if (!isWet) {
        if (pe.puddle.uniforms && pe.puddle.uniforms.uOpacity) {
          pe.puddle.uniforms.uOpacity.value = 0;
        } else if (pe.puddle.material) {
          pe.puddle.material.opacity = 0;
        }
        continue;
      }
      pe.puddle.update(elapsed, safeEnv);
      const targetOp = Math.min(0.62, pe.baseOp * (0.82 + rain * 0.28 + night * 0.14) * wetBlend);
      if (pe.puddle.uniforms && pe.puddle.uniforms.uOpacity) {
        pe.puddle.uniforms.uOpacity.value = targetOp;
      } else if (pe.puddle.material) {
        pe.puddle.material.opacity = targetOp;
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 6. 中近景星辉光尘与哥特石拱更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    for (let i = 0; i < archAnimators.length; i++) {
      archAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < replacedPlaceholders.length; i++) {
      try {
        replacedPlaceholders[i].obj.visible = replacedPlaceholders[i].prevVisible;
      } catch (_) {}
    }
    replacedPlaceholders.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    archAnimators.length = 0;
    refinedFlowers.length = 0;
    if (group.parent) group.parent.remove(group);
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
 * js/world3d/layers/glow_sheep_hill/props.js
 * 《转生千金～到了异世界就要悠闲地生活》 · HD-2D 3D 场景细致物品景与微交互层
 * 番外 · 萤尾羊星河山丘（glow_sheep_hill）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight（withLight: false）、绝不误释共享 worldTex 铁律：
 *   - R5 视觉焦点 ①：野营铁壶暖灯与热茶小景（x: +2.75, z: -2.02）
 *       石砌炭火灶 + 柔化多瓣暖橙余烬炉火（无硬圆锥、零 PointLight）+ 三脚锻铁吊架 + LatheGeometry 铸铁茶壶与单调时钟白气
 *       + H.createCarvedLanternPost 车床雕花提灯柱（withLight: false）+ 暖琥珀地面光晕碟片
 *       + 矮木茶箱与雪瓷双人热茶具（H.createTeaServiceSet）+ 裹毡观测笔记本堆（H.createDetailedBookstack）
 *   - R5 视觉焦点 ②：星河观象木架与手绘星图画框（x: -1.25, z: -2.08，总高 <= 1.72m 严保中轴银河畅通）
 *       胡桃木观象展架 + H.createOrnateFramePainting 极光星夜油画 + CanvasTexture 手绘「萤尾羊迁徙星图」观测板
 *       + 车床黄铜望远镜三脚架 + 旋转黄铜星盘仪与阿蓿小铜铃 + 左侧暖光雕花灯柱（withLight: false）
 *   - R6 次级微细节与风动生机：星光草丛与冰蓝花簇（H.createLayeredFoliageCluster）、
 *       3 面风动北境毛毡营地小旗（H.createDrapedFabricBanner）、星蓝落瓣/碎雪砾/观测草图羊皮纸/枯叶苔藓（H.createGroundScatterCluster）
 *   - R7 体积光尘与动态呼吸：单调递增 steamClock、柔化余烬与灯芯呼吸闪烁、旋转星盘与风动毛毡旗，update 热循环零 GC 分配
 *   - R8 2 处原著第三卷《萤尾羊》克制细腻笔触 [E] 微交互（坐标严格在 walkBounds 内且与既有 4 出口/5 交互零重叠）：
 *       1. glow_camp_kettle @ (2.75, -1.26)  r=1.45
 *       2. glow_star_chart  @ (-1.15, -1.32) r=1.45
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 手绘「萤尾羊迁徙星图」复古暖米白羊皮纸观测图卷 CanvasTexture（安全兜底 typeof document !== 'undefined'，由 tracker.tex 管理）
 * 彻底摒弃黑屏白条与双圆怪脸，呈现温润制图师羊皮纸 + 深靛墨线等高线 + 八字星轨 + 古典罗盘玫瑰
 */
function createSheepMigrationChartTex(THREE, tracker, H) {
  const c = makeSafeCanvas(512, 384);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 1. 温润手绘暖米白羊皮纸底色（柔和纸张渐变 + 边缘做旧茶晕）
  const bg = ctx.createLinearGradient(0, 0, 512, 384);
  bg.addColorStop(0.0, '#f3e7ce');
  bg.addColorStop(0.48, '#f7eedb');
  bg.addColorStop(0.52, '#efe0c2');
  bg.addColorStop(1.0, '#ead8b5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 384);

  // 纸张边缘茶色暗角与微弱纤维纹
  const vig = ctx.createRadialGradient(256, 192, 110, 256, 192, 315);
  vig.addColorStop(0.0, 'rgba(255, 250, 238, 0.0)');
  vig.addColorStop(0.76, 'rgba(176, 142, 92, 0.12)');
  vig.addColorStop(1.0, 'rgba(128, 94, 54, 0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 512, 384);

  for (let y = 10; y < 376; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(138, 108, 72, 0.045)' : 'rgba(255, 252, 244, 0.05)';
    ctx.fillRect(10, y, 492, 1.5);
  }

  // 翻开手稿中央装订折痕阴影（双页观测图卷感）
  const crease = ctx.createLinearGradient(240, 0, 272, 0);
  crease.addColorStop(0.0, 'rgba(120, 88, 52, 0.0)');
  crease.addColorStop(0.45, 'rgba(102, 74, 42, 0.22)');
  crease.addColorStop(0.55, 'rgba(255, 250, 238, 0.16)');
  crease.addColorStop(1.0, 'rgba(120, 88, 52, 0.0)');
  ctx.fillStyle = crease;
  ctx.fillRect(240, 0, 32, 384);

  // 2. 古典深靛与古铜双线图框
  ctx.strokeStyle = '#334e70';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, 480, 352);
  ctx.strokeStyle = 'rgba(146, 106, 56, 0.62)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(24, 24, 464, 336);

  // 3. 左页：深靛墨线北境星河山丘等高线地形图与溪流曲带
  ctx.save();
  ctx.strokeStyle = 'rgba(30, 58, 95, 0.42)';
  ctx.lineWidth = 1.4;
  for (let k = 0; k < 5; k++) {
    const rx = 86 - k * 14;
    const ry = 54 - k * 9;
    ctx.beginPath();
    ctx.ellipse(134 + k * 4, 178 - k * 3, rx, ry, -0.22, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(30, 58, 95, 0.34)';
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.ellipse(98, 256, 52 - k * 14, 28 - k * 7, 0.18, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 蜿蜒浅溪双墨线（淡青水彩浅染）
  ctx.strokeStyle = 'rgba(56, 124, 168, 0.34)';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(34, 292);
  ctx.bezierCurveTo(106, 266, 168, 314, 236, 282);
  ctx.stroke();
  ctx.strokeStyle = '#1e3a5f';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(34, 292);
  ctx.bezierCurveTo(106, 266, 168, 314, 236, 282);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 4. 右页：深靛经纬天球星轨仪 + 赭红金八字萤尾羊迁徙星轨
  const rcx = 372;
  const rcy = 188;
  ctx.strokeStyle = 'rgba(30, 58, 95, 0.32)';
  ctx.lineWidth = 1.2;
  [92, 66, 38].forEach((r) => {
    ctx.beginPath();
    ctx.arc(rcx, rcy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(rcx + Math.cos(a) * 16, rcy + Math.sin(a) * 16);
    ctx.lineTo(rcx + Math.cos(a) * 96, rcy + Math.sin(a) * 96);
    ctx.stroke();
  }

  // 赭红古墨绘制八字迁徙星轨（清晰雅致）
  ctx.strokeStyle = '#9c3d28';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const px = rcx + Math.sin(a) * 76;
    const py = rcy + Math.sin(a * 2) * 34;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // 8 枚纤巧四角墨金星标
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = rcx + Math.sin(a) * 76;
    const sy = rcy + Math.sin(a * 2) * 34;
    ctx.fillStyle = i === 0 ? '#1d4ed8' : '#b47824';
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const ka = (k / 8) * Math.PI * 2;
      const rad = k % 2 === 0 ? 6.5 : 2.2;
      const x = sx + Math.cos(ka) * rad;
      const y = sy + Math.sin(ka) * rad;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 左下角精致古罗盘玫瑰
  const cmx = 76;
  const cmy = 322;
  ctx.strokeStyle = '#244166';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cmx, cmy, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#244166';
  ctx.beginPath();
  ctx.moveTo(cmx, cmy - 22);
  ctx.lineTo(cmx + 5, cmy);
  ctx.lineTo(cmx, cmy + 22);
  ctx.lineTo(cmx - 5, cmy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a66b28';
  ctx.beginPath();
  ctx.moveTo(cmx - 20, cmy);
  ctx.lineTo(cmx, cmy - 4);
  ctx.lineTo(cmx + 20, cmy);
  ctx.lineTo(cmx, cmy + 4);
  ctx.closePath();
  ctx.fill();

  // 5. 提瓦特/枫丹风纯矢量异世界花体星图页眉与观测手记（零汉字/英文字母）
  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 136, 56, 178, {
      size: 16, color: '#1e3554', accentColor: '#b47824', align: 'center', seed: 7101, density: 0.78, withFlourish: true,
    });
    H.drawFantasyScript(ctx, 372, 56, 178, {
      size: 16, color: '#1e3554', accentColor: '#b47824', align: 'center', seed: 7102, density: 0.78, withFlourish: true,
    });
    H.drawFantasyScript(ctx, 136, 80, 152, {
      size: 10, color: '#6c5338', accentColor: '#a66b28', align: 'center', seed: 7103, density: 0.74,
    });
    H.drawFantasyScript(ctx, 372, 80, 152, {
      size: 10, color: '#6c5338', accentColor: '#a66b28', align: 'center', seed: 7104, density: 0.74,
    });
    H.drawFantasyScript(ctx, 274, 306, 206, {
      size: 11, color: '#33465c', accentColor: '#244166', align: 'left', seed: 7105, density: 0.84,
    });
    H.drawFantasyScript(ctx, 274, 330, 192, {
      size: 11, color: '#8b3a24', accentColor: '#a66b28', align: 'left', seed: 7106, density: 0.80,
    });
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'glow_sheep_hill_layer_props';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全帧驱动延迟事件队列（dispose 时清空，零 setTimeout 泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享贴图引用（绝不将共享 worldTex 原贴图放入 tracker.tex()）
  const woodBump = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const woodRough = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const ironBump = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.4, 1.4)
    : null;

  // 精制材质库
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c3222,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const cedarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b5437,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.70,
    metalness: 0.04,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2532,
    bumpMap: ironBump,
    bumpScale: 0.016,
    roughnessMap: ironRough,
    roughness: 0.42,
    metalness: 0.84,
  }));

  const castIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x353b47,
    emissive: new THREE.Color(0x6e2e0c),
    emissiveIntensity: 0.28,
    bumpMap: ironBump,
    bumpScale: 0.020,
    roughness: 0.44,
    metalness: 0.72,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c570,
    emissive: new THREE.Color(0x5c3c12),
    emissiveIntensity: 0.14,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd48b48,
    roughness: 0.30,
    metalness: 0.85,
  }));

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fe,
    roughness: 0.20,
    metalness: 0.05,
    clearcoat: 0.82,
    clearcoatRoughness: 0.12,
  }));

  const hearthStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c6d82,
    bumpMap: ashlarBump,
    bumpScale: 0.026,
    roughness: 0.86,
    metalness: 0.04,
  }));

  const feltBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x234c9c,
    roughness: 0.88,
    metalness: 0.02,
  }));

  const feltCreamMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8cfd8,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.20,
  }));

  const lensGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));

  const rainWetMats = [walnutMat, cedarMat, hearthStoneMat];
  const baseRoughness = [0.72, 0.70, 0.86];

  const carvedLanterns = [];
  const foliageItems = [];
  const scatterClusters = [];
  const pennantBanners = [];
  const interactMarkers = [];

  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  // 可逆清理落在篝火（半径 1.25m）与矮茶桌（半径 1.20m）内的水草/草甸实例（dispose 时 100% 复原）
  const grassRestorers = [];
  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.updateMatrixWorld(true);
    const tmpM = new THREE.Matrix4();
    const tmpW = new THREE.Matrix4();
    const tmpP = new THREE.Vector3();
    const hideM = new THREE.Matrix4().compose(
      new THREE.Vector3(0, -12, 0),
      new THREE.Quaternion(),
      new THREE.Vector3(0, 0, 0)
    );
    built.group.traverse((obj) => {
      if (!obj || !obj.isInstancedMesh || !obj.count) return;
      const isTargetGrass =
        obj.name === 'glow_sheep_bank_reeds' ||
        (obj.parent && obj.parent.userData && obj.parent.userData.isWildflowerMeadow) ||
        (obj.userData && obj.userData.isWildflowerMeadow);
      if (!isTargetGrass) return;
      const saved = [];
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, tmpM);
        tmpW.multiplyMatrices(obj.matrixWorld, tmpM);
        tmpP.setFromMatrixPosition(tmpW);
        if (Math.hypot(tmpP.x - 2.26, tmpP.z + 1.24) < 1.25 || Math.hypot(tmpP.x - 0.78, tmpP.z + 1.29) < 1.20) {
          saved.push({ idx: i, mat: tmpM.clone() });
          obj.setMatrixAt(i, hideM);
        }
      }
      if (saved.length > 0) {
        obj.instanceMatrix.needsUpdate = true;
        grassRestorers.push(() => {
          for (let k = 0; k < saved.length; k++) obj.setMatrixAt(saved[k].idx, saved[k].mat);
          obj.instanceMatrix.needsUpdate = true;
        });
      }
    });
  }

  /* ==========================================================================
   * 【R5 视觉焦点 ①】野营铁壶暖灯与热茶小景（x: +2.26, z: -1.24, rotY: -0.08）
   *   整体迁至平坦干燥开阔草地：三脚架篝火与围石圈彻底远离水岸斜坡、水草与东侧圆石台；
   *   蓝白格子桌布矮茶桌（连同茶具/书本）前移至 (0.78, -1.29)，距河岸木栅栏留出 >= 1.09m 净空过道！
   * ========================================================================== */
  const campGroup = new THREE.Group();
  campGroup.name = 'glow_sheep_camp_kettle_vignette';
  campGroup.position.set(2.26, 0, -1.24);
  campGroup.rotation.y = -0.08;
  group.add(campGroup);

  // 整体营地接地接触阴影
  const campBaseAo = H.createContactShadowDecal(tracker, { w: 2.85, d: 1.75, opacity: 0.36 });
  campBaseAo.position.set(-0.45, 0.011, -0.04);
  campGroup.add(campBaseAo);

  // 1.1 石砌炭火灶环 + 柔化多瓣暖橙余烬炉火（坐落平坦开阔草地 2.26, -1.24，严禁硬圆锥火焰、严禁 PointLight！）
  const hearthGroup = new THREE.Group();
  hearthGroup.name = 'glow_sheep_camp_hearth';
  hearthGroup.position.set(0.0, 0, 0.0);
  campGroup.add(hearthGroup);

  // 焦炭灰床底座
  const ashBed = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.05, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2a1f1c,
      emissive: new THREE.Color(0x6b2208),
      emissiveIntensity: 0.36,
      roughness: 0.94,
    }))
  );
  ashBed.position.y = 0.025;
  hearthGroup.add(ashBed);

  // 10 颗圆润溪岸围石（正面偏低微敞方便看清暖橙柴火余烬）
  const rockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.115, 1));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.12;
    const r = 0.45 + (i % 2) * 0.032;
    const st = new THREE.Mesh(rockGeo, hearthStoneMat);
    const frontLow = Math.sin(a) > 0.35 ? 0.68 : 1.0;
    st.position.set(Math.cos(a) * r, 0.068 * frontLow, Math.sin(a) * r);
    st.scale.set(1.18, (0.68 + (i % 3) * 0.09) * frontLow, 0.94);
    st.rotation.y = a + 0.4;
    hearthGroup.add(st);
  }

  // 【P1-2 篝火分层】清晰显露深炭色交叉柴木骨架 + 暗红炽炭 + 多层尖状琥珀金-橘红火舌（彻底告别白糊光晕！）
  const emberLogMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x221510,
    emissive: new THREE.Color(0xb8380a),
    emissiveIntensity: 0.22,
    bumpMap: woodBump,
    bumpScale: 0.018,
    roughness: 0.90,
    metalness: 0.02,
    envMapIntensity: 0.18,
  }));
  const logGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.054, 0.62, 9));
  const hearthLogSpecs = [
    // 3 根底层交叉炭木 + 2 根微倾搭架柴木，在火焰下方清晰露出炭黑木纹骨架
    { x: 0.02, y: 0.088, z: 0.01, rx: Math.PI * 0.47, ry: 0.28, rz: 0.10, sx: 1.0, sy: 1.04 },
    { x: -0.02, y: 0.108, z: -0.02, rx: Math.PI * 0.46, ry: 1.38, rz: -0.14, sx: 0.96, sy: 1.00 },
    { x: 0.03, y: 0.122, z: 0.03, rx: Math.PI * 0.45, ry: 2.42, rz: 0.16, sx: 0.94, sy: 0.96 },
    { x: -0.05, y: 0.165, z: 0.04, rx: Math.PI * 0.34, ry: 0.85, rz: -0.22, sx: 0.84, sy: 0.88 },
    { x: 0.05, y: 0.170, z: -0.04, rx: Math.PI * 0.33, ry: -0.92, rz: 0.20, sx: 0.82, sy: 0.86 },
  ];
  for (let i = 0; i < hearthLogSpecs.length; i++) {
    const ls = hearthLogSpecs[i];
    const lg = new THREE.Mesh(logGeo, emberLogMat);
    lg.name = `hearth_charred_log_${i}`;
    lg.position.set(ls.x, ls.y, ls.z);
    lg.rotation.set(ls.rx, ls.ry, ls.rz);
    lg.scale.set(ls.sx, ls.sy, ls.sx);
    lg.castShadow = true;
    hearthGroup.add(lg);
  }

  const coalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b180a,
    emissive: new THREE.Color(0xe6530c),
    emissiveIntensity: 0.54,
    roughness: 0.56,
    metalness: 0.04,
  }));
  const coalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.068, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.18;
    const cr = i === 0 ? 0.02 : (0.11 + (i % 2) * 0.075);
    const coal = new THREE.Mesh(coalGeo, coalMat);
    coal.position.set(Math.cos(a) * cr, 0.068, Math.sin(a) * cr);
    coal.scale.set(1.16, 0.62, 0.94);
    hearthGroup.add(coal);
  }

  // 多层尖状雕塑火舌网格（NormalBlending 控曝防白糊，外橘红 → 中琥珀橙 → 内蜜金尖焰，3 圈交错立体）
  function buildPointedFlameTongueGeo(width, height, curveBow) {
    const geo = new THREE.PlaneGeometry(width, height, 4, 10);
    geo.translate(0, height * 0.5, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const v = THREE.MathUtils.clamp(y / height, 0, 1);
      // 底部饱满收束、中腹微鼓、上端拉出纤细尖状火舌轮廓
      const taper = Math.sin(Math.pow(v, 0.55) * Math.PI) * (1.0 - 0.52 * v * v);
      pos.setX(i, pos.getX(i) * Math.max(0.04, taper));
      // 柔和弧面鼓曲增强立体层次
      const bend = Math.sin(v * Math.PI) * curveBow;
      pos.setZ(i, pos.getZ(i) + bend);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  function createFlameTongueMat(baseHex, midHex, tipHex, phase, opacity) {
    return tracker.mat(new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: phase },
        uWind: { value: 0.32 },
        uBoost: { value: 0.0 },
        uOpacity: { value: opacity },
        uColorBase: { value: new THREE.Color(baseHex) },
        uColorMid: { value: new THREE.Color(midHex) },
        uColorTip: { value: new THREE.Color(tipHex) },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPhase;
        uniform float uWind;
        uniform float uBoost;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float h = clamp(uv.y, 0.0, 1.0);
          float tipFlex = h * h;
          float waveA = sin(uTime * 7.6 + uPhase + h * 5.2) * 0.032;
          float waveB = cos(uTime * 11.4 + uPhase * 1.7 + h * 7.8) * 0.014;
          p.x += (waveA + waveB + uWind * 0.045) * tipFlex;
          p.z += sin(uTime * 6.2 + uPhase * 1.3 + h * 4.4) * 0.022 * tipFlex;
          p.y *= (0.94 + 0.12 * sin(uTime * 8.4 + uPhase) + uBoost * 0.24);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uPhase;
        uniform float uOpacity;
        uniform vec3 uColorBase;
        uniform vec3 uColorMid;
        uniform vec3 uColorTip;
        varying vec2 vUv;
        void main() {
          float y = clamp(vUv.y, 0.0, 1.0);
          float sway = sin(uTime * 8.2 + uPhase + y * 6.5) * 0.09 * y;
          float x = (vUv.x - 0.5) * 2.0 + sway;
          // 锐利尖状火焰轮廓（带轻微双舌跃动锯齿）
          float lick = 0.08 * sin(y * 12.0 - uTime * 9.5 + uPhase) * smoothstep(0.25, 0.85, y);
          float halfW = (1.0 - pow(y, 1.18)) * sin(pow(y, 0.42) * 3.14159) + lick;
          float edge = 1.0 - smoothstep(max(0.02, halfW * 0.56), max(0.05, halfW * 1.04), abs(x));
          float bottomFade = smoothstep(0.0, 0.14, y);
          float topSharp = 1.0 - smoothstep(0.76, 1.0, y);
          float alpha = edge * bottomFade * topSharp * uOpacity;
          if (alpha < 0.02) discard;

          float core = 1.0 - smoothstep(0.0, max(0.08, halfW * 0.58), abs(x));
          vec3 col = mix(uColorBase, uColorMid, smoothstep(0.08, 0.58, y));
          col = mix(col, uColorTip, smoothstep(0.36, 0.88, y) * 0.65 + core * (1.0 - y * 0.55) * 0.45);
          // 严控上限杜绝过曝死白
          col = clamp(col, vec3(0.0), vec3(1.12, 0.84, 0.36));
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
    }));
  }

  const hearthFlameSpecs = [
    // 外层 4 瓣深橘红尖舌
    { tier: 'outer', x: -0.095, y: 0.14, z: 0.055, ry: 0.25, w: 0.16, h: 0.38, bow: 0.026, base: 0xbf2806, mid: 0xea580c, tip: 0xf59e24, phase: 0.2, op: 0.86 },
    { tier: 'outer', x: 0.098, y: 0.14, z: 0.042, ry: -0.45, w: 0.15, h: 0.36, bow: 0.024, base: 0xc22b08, mid: 0xef6110, tip: 0xf6a428, phase: 1.5, op: 0.85 },
    { tier: 'outer', x: 0.024, y: 0.15, z: -0.088, ry: 1.38, w: 0.17, h: 0.41, bow: 0.028, base: 0xb82406, mid: 0xe6530a, tip: 0xf59b22, phase: 2.8, op: 0.84 },
    { tier: 'outer', x: -0.032, y: 0.14, z: 0.094, ry: -1.18, w: 0.15, h: 0.35, bow: 0.022, base: 0xc42d08, mid: 0xee5f12, tip: 0xf6a32a, phase: 4.1, op: 0.84 },
    // 中层 3 瓣琥珀橙跃焰
    { tier: 'mid', x: -0.048, y: 0.16, z: 0.018, ry: 0.68, w: 0.14, h: 0.48, bow: 0.020, base: 0xe34c0b, mid: 0xf58418, tip: 0xf8c342, phase: 0.9, op: 0.88 },
    { tier: 'mid', x: 0.052, y: 0.16, z: -0.022, ry: -0.78, w: 0.135, h: 0.46, bow: 0.018, base: 0xe8530c, mid: 0xf68c1c, tip: 0xf9ca4c, phase: 2.3, op: 0.88 },
    { tier: 'mid', x: 0.004, y: 0.17, z: 0.044, ry: 2.12, w: 0.145, h: 0.50, bow: 0.022, base: 0xdf480a, mid: 0xf48216, tip: 0xf8c240, phase: 3.7, op: 0.87 },
    // 内芯 2 瓣纤细蜜金心火（温润琥珀金，严禁白糊！）
    { tier: 'inner', x: -0.014, y: 0.18, z: -0.008, ry: 0.18, w: 0.105, h: 0.39, bow: 0.012, base: 0xf27d16, mid: 0xf7b632, tip: 0xfde286, phase: 1.1, op: 0.86 },
    { tier: 'inner', x: 0.018, y: 0.18, z: 0.012, ry: 1.66, w: 0.098, h: 0.36, bow: 0.012, base: 0xf38218, mid: 0xf8bc38, tip: 0xfde690, phase: 3.2, op: 0.85 },
  ];
  const hearthFlames = [];
  for (let i = 0; i < hearthFlameSpecs.length; i++) {
    const fs = hearthFlameSpecs[i];
    const fGeo = buildPointedFlameTongueGeo(fs.w, fs.h, fs.bow);
    const fMat = createFlameTongueMat(fs.base, fs.mid, fs.tip, fs.phase, fs.op);
    const fMesh = new THREE.Mesh(fGeo, fMat);
    fMesh.name = `hearth_flame_tongue_${i}`;
    fMesh.position.set(fs.x, fs.y, fs.z);
    fMesh.rotation.y = fs.ry;
    fMesh.renderOrder = fs.tier === 'inner' ? 6 : (fs.tier === 'mid' ? 5 : 4);
    hearthGroup.add(fMesh);
    hearthFlames.push({ mesh: fMesh, mat: fMat, baseOp: fs.op, phase: fs.phase, tier: fs.tier });
  }

  // 极克制的低透明暖橙火心柔晕（<= 0.18，绝不遮挡炭木与尖火舌轮廓）
  const hearthHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xff8a24,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthHalo = new THREE.Sprite(hearthHaloMat);
  hearthHalo.name = 'hearth_soft_ambient_halo';
  hearthHalo.position.set(0, 0.28, 0);
  hearthHalo.scale.set(0.42, 0.38, 1);
  hearthGroup.add(hearthHalo);

  // 6 粒升腾琥珀火星微光
  const hearthSparks = [];
  for (let i = 0; i < 6; i++) {
    const spkMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: i % 2 === 0 ? 0xffb84a : 0xff7e22,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const spk = new THREE.Sprite(spkMat);
    spk.scale.set(0.034, 0.034, 1);
    hearthGroup.add(spk);
    hearthSparks.push({ sprite: spk, mat: spkMat, phase: i / 6, angle: i * 1.15 });
  }

  // 炉火地面暖橙反光池（零 PointLight 开销，克制通透烘托炭灶）
  const hearthPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xe87b22,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthPool = new THREE.Mesh(poolGeo, hearthPoolMat);
  hearthPool.position.set(0, 0.018, 0);
  hearthPool.scale.set(1.36, 1, 1.36);
  hearthGroup.add(hearthPool);

  // 1.2 三脚锻铁吊架 + LatheGeometry 铸铁茶壶与飘渺白气
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.024, 1.28, 8));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.52;
    const footR = 0.52;
    const leg = new THREE.Mesh(legGeo, forgedIronMat);
    leg.position.set(Math.cos(a) * footR * 0.5, 0.58, Math.sin(a) * footR * 0.5);
    leg.lookAt(0, 1.16, 0);
    leg.rotateX(Math.PI * 0.5);
    hearthGroup.add(leg);
  }
  const tripodRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.018, 8, 16)), brassMat);
  tripodRing.rotation.x = Math.PI * 0.5;
  tripodRing.position.y = 1.14;
  hearthGroup.add(tripodRing);

  // 悬链与可微摆铸铁茶壶体
  const kettlePivot = new THREE.Group();
  kettlePivot.position.set(0, 1.12, 0);
  hearthGroup.add(kettlePivot);

  const chainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.34, 6)), forgedIronMat);
  chainRod.position.y = -0.17;
  const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 12)), brassMat);
  hookRing.position.y = -0.35;
  kettlePivot.add(chainRod, hookRing);

  const kettleBodyGroup = new THREE.Group();
  kettleBodyGroup.position.y = -0.68;
  kettlePivot.add(kettleBodyGroup);

  const kettleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.168, 0.055),
    new THREE.Vector2(0.176, 0.115),
    new THREE.Vector2(0.148, 0.175),
    new THREE.Vector2(0.105, 0.212),
    new THREE.Vector2(0.112, 0.228),
    new THREE.Vector2(0.095, 0.232),
  ];
  const kettleMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(kettleProfile, 20)), castIronMat);
  kettleMesh.castShadow = true;
  const kettleLid = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.098, 0.228),
      new THREE.Vector2(0.078, 0.258),
      new THREE.Vector2(0.032, 0.274),
      new THREE.Vector2(0.002, 0.278),
    ], 16)),
    castIronMat
  );
  const lidKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), brassMat);
  lidKnob.position.y = 0.292;
  const kettleBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.007, 6, 22)), copperMat);
  kettleBand.rotation.x = Math.PI * 0.5;
  kettleBand.position.y = 0.115;

  // 铸铁鹅颈壶嘴与拱形铁提梁
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.135, 0.085, 0),
    new THREE.Vector3(0.215, 0.112, 0),
    new THREE.Vector3(0.252, 0.195, 0),
    new THREE.Vector3(0.282, 0.235, 0),
  ]);
  const kettleSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 12, 0.019, 8, false)), castIronMat);

  const bailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.125, 0.195, 0),
    new THREE.Vector3(-0.145, 0.305, 0),
    new THREE.Vector3(0.0, 0.345, 0),
    new THREE.Vector3(0.145, 0.305, 0),
    new THREE.Vector3(0.125, 0.195, 0),
  ]);
  const kettleBail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bailCurve, 16, 0.012, 6, false)), forgedIronMat);
  kettleBodyGroup.add(kettleMesh, kettleLid, lidKnob, kettleBand, kettleSpout, kettleBail);

  // 铸铁壶嘴飘渺白气精灵（6 缕，使用单调递增 steamClock 绝不倒流）
  const kettleSteamWisps = [];
  for (let i = 0; i < 6; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xf4faff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.position.set(0.28, 0.26, 0);
    kettleBodyGroup.add(sp);
    kettleSteamWisps.push({ sprite: sp, mat: sm, phase: i / 6 });
  }

  // 1.3 营地右侧偏后车床雕花提灯柱（让出炉火正面视野，严格 withLight: false 守预算！）
  const campLantern = H.createCarvedLanternPost(tracker, {
    height: 1.96,
    style: 'curved',
    color: 0xffc86b,
    ironColor: 0x1e2636,
    goldTrim: true,
    withLight: false,
    withShadow: true,
    scale: 0.88,
  });
  campLantern.position.set(0.96, 0, -0.46);
  campLantern.rotation.y = Math.PI - 0.34;
  campGroup.add(campLantern);

  const campLanternPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffcf7a,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const campLanternPool = new THREE.Mesh(poolGeo, campLanternPoolMat);
  campLanternPool.position.set(0.68, 0.015, -0.22);
  campGroup.add(campLanternPool);
  carvedLanterns.push({ post: campLantern, poolMat: campLanternPoolMat, phase: 0.4, tag: 'camp' });

  // 【P0-4 彻底废除实心积木箱】重构为四条雕刻斜撑木腿 + 倒角拼板桌面 + 垂边刺绣桌布的 3A 野餐矮茶几
  // 书本与双人雪瓷茶具均直接挂入桌面局部坐标系（y = 0.444），彻底杜绝与箱体或炉灶围石穿模！
  const warmCrateWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x623e27,
    emissive: new THREE.Color(0x4a2008),
    emissiveIntensity: 0.16,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.016,
    roughnessMap: woodRough,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.24,
  }));
  const warmCrateTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x916341,
    emissive: new THREE.Color(0x52260a),
    emissiveIntensity: 0.15,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.62,
    metalness: 0.04,
    envMapIntensity: 0.26,
  }));

  // 垂边桌布程序化纹理（雪瓷亚麻底 + 皇家蓝织边 + 香槟金绣纹，控曝不泛白）
  const runnerTex = tracker.tex((() => {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#d7e0ec';
      ctx.fillRect(0, 0, 256, 256);
      // 细腻亚麻织纹
      ctx.fillStyle = 'rgba(130, 148, 174, 0.16)';
      for (let i = 0; i < 256; i += 4) {
        ctx.fillRect(i, 0, 1, 256);
        ctx.fillRect(0, i, 256, 1);
      }
      // 两侧皇家蓝竖织边与香槟金细镶边
      ctx.fillStyle = '#1e429f';
      ctx.fillRect(10, 0, 14, 256);
      ctx.fillRect(232, 0, 14, 256);
      ctx.fillStyle = '#d6b25c';
      ctx.fillRect(26, 0, 4, 256);
      ctx.fillRect(226, 0, 4, 256);
      // 前后垂边皇室蓝+金纹下摆
      ctx.fillStyle = '#1e429f';
      ctx.fillRect(0, 12, 256, 16);
      ctx.fillRect(0, 228, 256, 16);
      ctx.fillStyle = '#d8b662';
      ctx.fillRect(0, 30, 256, 5);
      ctx.fillRect(0, 221, 256, 5);
      // 金色菱形星芒绣点
      ctx.fillStyle = '#e4c77b';
      for (let x = 44; x <= 212; x += 28) {
        for (const y of [20, 236]) {
          ctx.beginPath();
          ctx.moveTo(x, y - 5);
          ctx.lineTo(x + 5, y);
          ctx.lineTo(x, y + 5);
          ctx.lineTo(x - 5, y);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  })());
  const tableRunnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: runnerTex,
    emissive: new THREE.Color(0x3a200c),
    emissiveIntensity: 0.10,
    roughness: 0.90,
    metalness: 0.02,
    envMapIntensity: 0.22,
    side: THREE.DoubleSide,
  }));

  const picnicTableGroup = new THREE.Group();
  picnicTableGroup.name = 'glow_sheep_picnic_tea_table';
  // 沿前景草地方向前移 +0.64m（世界坐标约 0.78, 0, -1.29），四腿稳落平地且距河岸黑色木栅栏 z=-2.75 保持 >= 1.09m 净空过道
  picnicTableGroup.position.set(-1.48, 0, 0.06);
  picnicTableGroup.rotation.y = 0.12;
  const tableW = 1.12;
  const tableD = 0.70;
  const tableTopY = 0.440;
  picnicTableGroup.userData = {
    tableType: 'four_legged_picnic_table',
    legCount: 4,
    topY: tableTopY,
    width: tableW,
    depth: tableD,
  };
  campGroup.add(picnicTableGroup);

  // 1.4.1 四条车床雕刻斜撑木腿 + 底部铜套脚 + 斜拉木撑 + 横撑（下空通透，绝非实心箱！）
  const tableLegProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.019, 0.0),
    new THREE.Vector2(0.021, 0.045),
    new THREE.Vector2(0.018, 0.058),
    new THREE.Vector2(0.024, 0.24),
    new THREE.Vector2(0.030, 0.29),
    new THREE.Vector2(0.024, 0.32),
    new THREE.Vector2(0.028, 0.365),
    new THREE.Vector2(0.031, 0.412),
    new THREE.Vector2(0.002, 0.412),
  ];
  const tableLegGeo = tracker.geo(new THREE.LatheGeometry(tableLegProfile, 12));
  const footFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.0215, 0.020, 0.042, 10));
  const braceGeo = tracker.geo(new THREE.BoxGeometry(0.024, 0.028, 0.20));
  const legCorners = [
    { sx: -1, sz: -1, x: -0.43, z: -0.24 },
    { sx: 1, sz: -1, x: 0.43, z: -0.24 },
    { sx: -1, sz: 1, x: -0.43, z: 0.24 },
    { sx: 1, sz: 1, x: 0.43, z: 0.24 },
  ];
  for (let i = 0; i < legCorners.length; i++) {
    const lc = legCorners[i];
    const legWrap = new THREE.Group();
    legWrap.name = `picnic_table_leg_${i}`;
    // 脚尖外撇微斜支撑，底端严格贴地 y = 0
    legWrap.position.set(lc.x + lc.sx * 0.028, 0, lc.z + lc.sz * 0.022);
    legWrap.rotation.z = lc.sx * 0.075;
    legWrap.rotation.x = -lc.sz * 0.065;

    const legMesh = new THREE.Mesh(tableLegGeo, warmCrateWoodMat);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    const ferrule = new THREE.Mesh(footFerruleGeo, brassMat);
    ferrule.position.y = 0.021;
    legWrap.add(legMesh, ferrule);
    picnicTableGroup.add(legWrap);

    // 雕刻斜撑木托（连接腿身与桌面围裙梁）
    const braceX = new THREE.Mesh(braceGeo, warmCrateWoodMat);
    braceX.position.set(lc.x - lc.sx * 0.075, 0.325, lc.z);
    braceX.rotation.y = Math.PI * 0.5;
    braceX.rotation.x = -lc.sx * 0.64;
    braceX.castShadow = true;
    picnicTableGroup.add(braceX);

    // 独立桌腿接地微影
    const footAo = H.createContactShadowDecal(tracker, { w: 0.22, d: 0.22, opacity: 0.46, y: 0.012 });
    footAo.position.set(lc.x + lc.sx * 0.028, 0.012, lc.z + lc.sz * 0.022);
    picnicTableGroup.add(footAo);
  }

  // 左右侧拉横撑 + 中央纵向穿榫拉杆
  const sideStretcherGeo = tracker.geo(new THREE.BoxGeometry(0.026, 0.030, 0.50));
  for (const sx of [-1, 1]) {
    const st = new THREE.Mesh(sideStretcherGeo, warmCrateWoodMat);
    st.position.set(sx * 0.445, 0.135, 0);
    st.castShadow = true;
    picnicTableGroup.add(st);
  }
  const centerTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.89, 0.028, 0.032)), warmCrateWoodMat);
  centerTie.position.set(0, 0.135, 0);
  centerTie.castShadow = true;
  picnicTableGroup.add(centerTie);

  // 桌面下围裙框架（4 根镶边梁，中空通透）
  const apronLongGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.044, 0.028));
  const apronShortGeo = tracker.geo(new THREE.BoxGeometry(0.028, 0.044, 0.52));
  for (const sz of [-1, 1]) {
    const rail = new THREE.Mesh(apronLongGeo, warmCrateWoodMat);
    rail.position.set(0, 0.382, sz * 0.245);
    rail.castShadow = true;
    picnicTableGroup.add(rail);
  }
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(apronShortGeo, warmCrateWoodMat);
    rail.position.set(sx * 0.445, 0.382, 0);
    rail.castShadow = true;
    picnicTableGroup.add(rail);
  }

  // 1.4.2 四块倒角雪松拼板桌面（ExtrudeGeometry 真实倒角木沿，精准顶面 y = 0.440）
  const plankCount = 4;
  const plankGap = 0.008;
  const plankD = (tableD - plankGap * (plankCount - 1)) / plankCount; // ~0.169m
  const plankShape = new THREE.Shape();
  const pwHalf = tableW * 0.5 - 0.007;
  const pdHalf = plankD * 0.5 - 0.007;
  plankShape.moveTo(-pwHalf, -pdHalf);
  plankShape.lineTo(pwHalf, -pdHalf);
  plankShape.lineTo(pwHalf, pdHalf);
  plankShape.lineTo(-pwHalf, pdHalf);
  plankShape.closePath();
  const bevelPlankGeo = tracker.geo(new THREE.ExtrudeGeometry(plankShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 2,
  }));
  bevelPlankGeo.rotateX(-Math.PI * 0.5);
  // rotateX(-PI/2) 后局部 y ∈ [-0.007, +0.029]，顶面偏移 +0.029 → 置于 y = tableTopY - 0.029 即可精准平齐 0.440
  for (let p = 0; p < plankCount; p++) {
    const pz = -tableD * 0.5 + plankD * 0.5 + p * (plankD + plankGap);
    const plank = new THREE.Mesh(bevelPlankGeo, warmCrateTopMat);
    plank.name = `picnic_table_plank_${p}`;
    plank.position.set(0, tableTopY - 0.029, pz);
    plank.castShadow = true;
    plank.receiveShadow = true;
    picnicTableGroup.add(plank);
  }

  // 四角黄铜雕花护角扣件
  const claspGeo = tracker.geo(new THREE.BoxGeometry(0.056, 0.012, 0.056));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const clasp = new THREE.Mesh(claspGeo, brassMat);
      clasp.position.set(sx * (tableW * 0.5 - 0.032), tableTopY - 0.003, sz * (tableD * 0.5 - 0.032));
      picnicTableGroup.add(clasp);
    }
  }

  // 1.4.3 精致垂边刺绣亚麻桌旗（贴合顶面 y = 0.442 并在前后桌沿优雅下垂 11.5cm，带柔波折痕）
  const runnerGeo = (() => {
    const rW = 0.88;
    const flatHalfD = tableD * 0.5 + 0.004;
    const dropLen = 0.115;
    const segX = 16;
    const segZ = 24;
    const g = new THREE.PlaneGeometry(rW, (flatHalfD + dropLen) * 2, segX, segZ);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const s = pos.getY(i); // 沿纵向展开坐标 ∈ [-(flatHalfD+dropLen), +(flatHalfD+dropLen)]
      const absS = Math.abs(s);
      const sgn = s < 0 ? -1 : 1;
      let wy = tableTopY + 0.002;
      let wz = s;
      if (absS > flatHalfD) {
        const over = absS - flatHalfD;
        // 桌沿处柔和弧度过渡再自然垂坠并附带织物褶皱波
        const bend = Math.min(over, 0.024);
        const hang = Math.max(0, over - 0.024);
        const fold = Math.sin(x * 22.0 + sgn * 0.8) * 0.007 * (over / dropLen);
        const scallop = Math.cos(x * 16.0) * 0.006 * (over / dropLen);
        wz = sgn * (flatHalfD + Math.sin((bend / 0.024) * Math.PI * 0.5) * 0.012 + fold);
        wy = tableTopY + 0.002 - (1.0 - Math.cos((bend / 0.024) * Math.PI * 0.5)) * 0.012 - hang + scallop;
      }
      pos.setXYZ(i, x, wy, wz);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return tracker.geo(g);
  })();
  const tableRunner = new THREE.Mesh(runnerGeo, tableRunnerMat);
  tableRunner.name = 'picnic_table_draped_runner';
  tableRunner.castShadow = true;
  tableRunner.receiveShadow = true;
  picnicTableGroup.add(tableRunner);

  // 桌下柔和宽幅地面投影
  picnicTableGroup.add(H.createContactShadowDecal(tracker, { w: 1.32, d: 0.90, opacity: 0.30, shape: 'rect', y: 0.010 }));

  // 1.4.4 雪瓷双人热茶具精准坐落于右侧桌面（0 穿模、0 悬空、与书堆间距 >= 12cm）
  const campTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.72,
    includeStand: false,
    cups: 2,
    laceDoily: false,
    withSteam: true,
    porcelainColor: 0xf4f0e8,
    goldColor: 0xe3be68,
    accentBlue: 0x1658eb,
  });
  campTeaSet.name = 'glow_sheep_camp_tea_set';
  campTeaSet.position.set(0.34, tableTopY + 0.004, 0.01);
  campTeaSet.rotation.y = 0.06;
  picnicTableGroup.add(campTeaSet);

  // 1.4.5 翻开的星夜观测笔记本堆精准坐落于左侧桌面（openLayout: 'top', leaning: 0，彻底消除穿入桌箱/石块穿模！）
  const campBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.62,
    seed: 29,
    withShadow: false,
  });
  campBooks.name = 'glow_sheep_camp_books';
  campBooks.position.set(-0.26, tableTopY + 0.004, -0.01);
  campBooks.rotation.y = -0.12;
  picnicTableGroup.add(campBooks);
  const booksTopAo = H.createContactShadowDecal(tracker, { w: 0.38, d: 0.36, opacity: 0.28, y: tableTopY + 0.0032 });
  booksTopAo.position.set(-0.26, tableTopY + 0.0032, -0.01);
  picnicTableGroup.add(booksTopAo);

  // 火堆旁卷起的北境乳白羊毛毡垫（与篝火围石圈与东侧圆石台均保持清晰净空）
  const rolledMat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.088, 0.50, 12)), feltCreamMat);
  rolledMat.rotation.z = Math.PI * 0.5;
  rolledMat.rotation.y = 0.42;
  rolledMat.position.set(0.66, 0.088, 0.28);
  const matTieL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.091, 0.009, 6, 14)), brassMat);
  matTieL.position.set(0.52, 0.088, 0.34);
  matTieL.rotation.y = Math.PI * 0.5 + 0.42;
  const matTieR = matTieL.clone();
  matTieR.position.set(0.80, 0.088, 0.22);
  campGroup.add(rolledMat, matTieL, matTieR);

  /* ==========================================================================
   * 【R5 视觉焦点 ②】东坡腰高黄铜观星讲台、星盘仪与折射望远镜（迁至东景 x: +8.85, z: -1.72, rotY: -0.24）
   *   彻底清空主角身后中轴 x ∈ [-2.5, +1.5] 银河溪流主视野！摒弃 1.7m 高黑色展板墙，
   *   改雕为腰高（<= 1.12m）胡桃木黄铜倾斜星图讲台 + 旋转三环黄铜星盘仪 + 三脚折射望远镜
   * ========================================================================== */
  const obsGroup = new THREE.Group();
  obsGroup.name = 'glow_sheep_observatory_vignette';
  obsGroup.position.set(8.85, 0, -1.72);
  obsGroup.rotation.y = -0.24;
  group.add(obsGroup);

  obsGroup.add(H.createContactShadowDecal(tracker, { w: 2.35, d: 1.32, opacity: 0.40, shape: 'oval' }));

  // 2.1 胡桃木复古画架观星讲台（按 1.65m 希尔维亚精准校准至 ~0.88m 案台高度，lecternCapital 顶缘止于 0.72m，零穿板！）
  const lecternGroup = new THREE.Group();
  obsGroup.add(lecternGroup);

  // 双阶八角青石脚座 + 车床胡桃木立柱 + 黄铜装饰领环（顶缘严格止于 y = 0.72）
  const lecternPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.30, 0.11, 8)), hearthStoneMat);
  lecternPlinth.position.y = 0.055;
  lecternPlinth.receiveShadow = true;
  const lecternPlinthMid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.23, 0.06, 8)), cedarMat);
  lecternPlinthMid.position.y = 0.135;
  const lecternBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.013, 6, 16)), brassMat);
  lecternBaseRing.rotation.x = Math.PI * 0.5;
  lecternBaseRing.position.y = 0.168;
  const lecternShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.074, 0.115, 0.48, 12)), walnutMat);
  lecternShaft.position.y = 0.40;
  lecternShaft.castShadow = true;
  const lecternMidRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.014, 6, 16)), brassMat);
  lecternMidRing.rotation.x = Math.PI * 0.5;
  lecternMidRing.position.y = 0.44;
  const lecternCapital = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.082, 0.09, 10)), cedarMat);
  lecternCapital.position.y = 0.675; // 顶缘严格为 y = 0.72
  // 细巧黄铜转轴颈从柱顶 0.72 衔接至画架背面枢轴，绝不触碰前版面
  const lecternNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.040, 0.060, 0.15, 8)), brassMat);
  lecternNeck.position.set(0, 0.78, -0.04);
  lecternGroup.add(lecternPlinth, lecternPlinthMid, lecternBaseRing, lecternShaft, lecternMidRing, lecternCapital, lecternNeck);

  // 倾斜胡桃木复古画架与翻开暖米白羊皮纸观测图卷（deskPivot.y = 0.88，前端书挡 ~0.75m，中心 ~0.88m，零穿板！）
  const deskPivot = new THREE.Group();
  deskPivot.position.set(0, 0.88, 0.03);
  deskPivot.rotation.x = -0.52;
  lecternGroup.add(deskPivot);

  // 2 根对称黄铜卷草背撑严格挂入 deskPivot 背面（全程 z <= -0.055，物理零穿出前板！）
  [-0.24, 0.24].forEach((bx) => {
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx * 0.35, -0.18, -0.14),
      new THREE.Vector3(bx * 0.78, -0.08, -0.095),
      new THREE.Vector3(bx, 0.12, -0.055),
    ]);
    const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bCurve, 8, 0.012, 6, false)), brassMat);
    deskPivot.add(brace);
  });
  const backBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.045, 0.032)), walnutMat);
  backBar.position.set(0, 0.0, -0.052);
  deskPivot.add(backBar);

  // 温润胡桃木复古画架背板 + 雕花木框四边 + 底部横木书挡
  const deskBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.70, 0.048)), walnutMat);
  deskBoard.castShadow = true;
  const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.00, 0.044, 0.066)), cedarMat);
  frameTop.position.set(0, 0.34, 0.008);
  const frameBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.048, 0.105)), cedarMat);
  frameBot.position.set(0, -0.34, 0.032);
  const frameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.70, 0.066)), cedarMat);
  frameL.position.set(-0.48, 0, 0.008);
  const frameR = frameL.clone();
  frameR.position.x = 0.48;
  deskPivot.add(deskBoard, frameTop, frameBot, frameL, frameR);

  // 四角黄铜小护角
  [[-0.47, 0.33], [0.47, 0.33], [-0.47, -0.33], [0.47, -0.33]].forEach(([cx, cy]) => {
    const corner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.065, 0.072)), brassMat);
    corner.position.set(cx, cy, 0.01);
    deskPivot.add(corner);
  });

  // 翻开的暖米白羊皮纸观测图卷（略带自然拱曲与两侧细木卷轴，彻底告别电子黑屏！）
  const chartTex = createSheepMigrationChartTex(THREE, tracker, H);
  const chartGeo = tracker.geo((() => {
    const gMap = new THREE.PlaneGeometry(0.84, 0.58, 12, 4);
    const p = gMap.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i);
      const u = Math.abs(lx) / 0.42; // 0 在中缝，1 在外侧页边
      const arch = Math.sin(u * Math.PI) * 0.018;
      p.setZ(i, arch);
    }
    p.needsUpdate = true;
    gMap.computeVertexNormals();
    return gMap;
  })());
  const chartPlane = new THREE.Mesh(
    chartGeo,
    tracker.mat(new THREE.MeshStandardMaterial({
      map: chartTex,
      color: 0xfbf5e6,
      emissive: new THREE.Color(0xcab288),
      emissiveIntensity: 0.08,
      roughness: 0.78,
      metalness: 0.02,
    }))
  );
  chartPlane.position.set(0, 0.005, 0.032);
  deskPivot.add(chartPlane);

  // 左右精致卷轴木轴杆与铜端头
  [-0.43, 0.43].forEach((rx) => {
    const roller = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.60, 8)), cedarMat);
    roller.position.set(rx, 0.005, 0.036);
    const capT = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.021, 7, 7)), brassMat);
    capT.position.set(rx, 0.315, 0.036);
    const capB = capT.clone();
    capB.position.y = -0.305;
    deskPivot.add(roller, capT, capB);
  });

  // 讲台书挡右下角安放一只小巧铜牧羊手铃（精简移除冗余星盘台，保留原著阿蓿铜铃彩蛋）
  const handBell = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.030, 0.056, 10)), brassMat);
  handBell.position.set(0.36, -0.30, 0.056);
  handBell.rotation.x = 0.52;
  const bellHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.009, 0.052, 6)), walnutMat);
  bellHandle.position.set(0.36, -0.255, 0.082);
  bellHandle.rotation.x = 0.52;
  deskPivot.add(handBell, bellHandle);

  // 讲台顶缘小巧黄铜阅读灯条（无 PointLight，柔和暖光照亮羊皮纸图卷）
  const lecternLampMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 0.85,
    roughness: 0.22,
  }));
  const lampHood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.026, 0.38, 8)), brassMat);
  lampHood.rotation.z = Math.PI * 0.5;
  lampHood.position.set(0, 0.37, 0.095);
  const lampBulb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.32, 8)), lecternLampMat);
  lampBulb.rotation.z = Math.PI * 0.5;
  lampBulb.position.set(0, 0.355, 0.088);
  [-0.14, 0.14].forEach((lx) => {
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.09, 6)), brassMat);
    stem.rotation.x = Math.PI * 0.5;
    stem.position.set(lx, 0.37, 0.048);
    deskPivot.add(stem);
  });
  deskPivot.add(lampHood, lampBulb);

  // 2.2 观星讲台右侧：黄铜三脚架折射望远镜（微微仰望银河，左侧冗余 astrolabeStand 已清除减负！）
  const scopeGroup = new THREE.Group();
  scopeGroup.position.set(0.92, 0, 0.14);
  scopeGroup.rotation.y = -0.28;
  obsGroup.add(scopeGroup);

  scopeGroup.add(H.createContactShadowDecal(tracker, { w: 0.78, d: 0.78, opacity: 0.34 }));

  const tripLegGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.022, 1.08, 8));
  const tripFootGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.026, 0.055, 8));
  const spreaderStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const leg = new THREE.Mesh(tripLegGeo, walnutMat);
    leg.position.set(Math.cos(a) * 0.18, 0.50, Math.sin(a) * 0.18);
    leg.lookAt(0, 1.00, 0);
    leg.rotateX(Math.PI * 0.5);
    leg.castShadow = true;
    const foot = new THREE.Mesh(tripFootGeo, brassMat);
    foot.position.set(Math.cos(a) * 0.34, 0.028, Math.sin(a) * 0.34);
    const strut = new THREE.Mesh(spreaderStrutGeo, brassMat);
    strut.position.set(Math.cos(a) * 0.11, 0.42, Math.sin(a) * 0.11);
    strut.rotation.z = Math.PI * 0.5;
    strut.rotation.y = -a;
    scopeGroup.add(leg, foot, strut);
  }
  const spreaderRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.012, 6, 16)), brassMat);
  spreaderRing.rotation.x = Math.PI * 0.5;
  spreaderRing.position.y = 0.42;
  const mountHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.068, 0.12, 12)), brassMat);
  mountHub.position.y = 1.00;
  // 赤道仪 U 型黄铜托叉 + 刻度赤纬圆环
  const forkBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.026, 0.06)), brassMat);
  forkBase.position.y = 1.07;
  [-0.072, 0.072].forEach((fx) => {
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.12, 0.048)), brassMat);
    arm.position.set(fx, 1.12, 0);
    scopeGroup.add(arm);
  });
  const decCircle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.008, 6, 20)), copperMat);
  decCircle.rotation.y = Math.PI * 0.5;
  decCircle.position.set(-0.088, 1.16, 0);
  scopeGroup.add(spreaderRing, mountHub, forkBase, decCircle);

  // 仰望星空的黄铜折射望远镜镜筒（LatheGeometry 阶梯铜筒 + 冰蓝物镜 + 寻星镜 + 调焦铜轮）
  const scopeHead = new THREE.Group();
  scopeHead.position.set(0, 1.16, 0);
  scopeHead.rotation.x = 0.44;
  scopeGroup.add(scopeHead);

  const tubeProfile = [
    new THREE.Vector2(0.022, -0.36),
    new THREE.Vector2(0.028, -0.28),
    new THREE.Vector2(0.042, -0.22),
    new THREE.Vector2(0.048, 0.12),
    new THREE.Vector2(0.062, 0.16),
    new THREE.Vector2(0.066, 0.44),
    new THREE.Vector2(0.072, 0.46),
    new THREE.Vector2(0.056, 0.46),
  ];
  const scopeTubeGeo = tracker.geo(new THREE.LatheGeometry(tubeProfile, 16));
  scopeTubeGeo.rotateX(-Math.PI * 0.5);
  const scopeTube = new THREE.Mesh(scopeTubeGeo, brassMat);
  scopeTube.castShadow = true;

  const leatherGrip = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.050, 0.048, 0.24, 14)),
    walnutMat
  );
  leatherGrip.rotation.x = Math.PI * 0.5;
  leatherGrip.position.z = 0.02;

  const frontLens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.056, 16)), lensGlassMat);
  frontLens.position.z = -0.455;
  frontLens.rotation.y = Math.PI;

  const finderTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.018, 0.28, 8)), copperMat);
  finderTube.rotation.x = Math.PI * 0.5;
  finderTube.position.set(0.048, 0.065, -0.10);

  const focusAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.095, 6)), brassMat);
  focusAxle.rotation.z = Math.PI * 0.5;
  focusAxle.position.set(0, -0.028, 0.24);
  const focusWheelL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 12)), copperMat);
  focusWheelL.rotation.z = Math.PI * 0.5;
  focusWheelL.position.set(-0.048, -0.028, 0.24);
  const focusWheelR = focusWheelL.clone();
  focusWheelR.position.x = 0.048;

  scopeHead.add(scopeTube, leatherGrip, frontLens, finderTube, focusAxle, focusWheelL, focusWheelR);

  // 东观星讲台外侧精致雕花提灯柱（随讲台东迁至 x ≈ 10.1，严格 withLight: false！）
  const obsLantern = H.createCarvedLanternPost(tracker, {
    height: 2.02,
    style: 'curved',
    color: 0xffd27d,
    ironColor: 0x1e2636,
    goldTrim: true,
    withLight: false,
    withShadow: true,
    scale: 0.86,
  });
  obsLantern.position.set(1.26, 0, -0.28);
  obsLantern.rotation.y = Math.PI - 0.36;
  obsGroup.add(obsLantern);

  const obsLanternPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffd78a,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const obsLanternPool = new THREE.Mesh(poolGeo, obsLanternPoolMat);
  obsLanternPool.position.set(0.88, 0.015, -0.02);
  obsGroup.add(obsLanternPool);
  carvedLanterns.push({ post: obsLantern, poolMat: obsLanternPoolMat, phase: 2.1, tag: 'chart' });

  /* ==========================================================================
   * 【R6】次级微细节与风动生机
   *   1) 星光草丛与冰蓝花簇（H.createLayeredFoliageCluster）点缀营地、观象架、长椅与桥头
   *   2) 3 面风动北境毛毡营地小旗（H.createDrapedFabricBanner，低矮不挡视野）
   *   3) 自然地表散落微细节（H.createGroundScatterCluster：星蓝落瓣/碎雪砾/观测草图/枯叶苔藓）
   * ========================================================================== */

  // 6.1 柔和低矮春夜草丛与野花簇（退出中轴 x ∈ [-2.5, +1.5] 与木桥口，柔和青绿色绝无荧光蓝块！）
  const midFoliageSpecs = [
    { x: 4.18, z: -2.32, variant: 'flowerbed', style: 'oak', w: 1.05, h: 0.38, d: 0.72, layers: 4, color: 0x548c7a, seed: 121 },
    { x: 7.45, z: -2.28, variant: 'flowerbed', style: 'birch', w: 1.08, h: 0.40, d: 0.72, layers: 4, color: 0x629684, seed: 122 },
    { x: 10.35, z: -2.26, variant: 'flowerbed', style: 'oak', w: 1.05, h: 0.38, d: 0.70, layers: 4, color: 0x568d7b, seed: 123 },
    { x: -8.65, z: -2.32, variant: 'flowerbed', style: 'birch', w: 1.08, h: 0.42, d: 0.74, layers: 4, color: 0x5d9282, seed: 124 },
    { x: 14.85, z: -2.32, variant: 'flowerbed', style: 'oak', w: 1.15, h: 0.44, d: 0.78, layers: 4, color: 0x548a78, seed: 125 },
  ];
  for (let i = 0; i < midFoliageSpecs.length; i++) {
    const mf = midFoliageSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: mf.variant,
      style: mf.style,
      width: mf.w,
      height: mf.h,
      depth: mf.d,
      layers: isSoftware ? Math.max(3, mf.layers - 1) : mf.layers,
      color: mf.color,
      swayAmp: 0.044,
      seed: mf.seed,
      withShadow: true,
    });
    cluster.position.set(mf.x, 0, mf.z);
    group.add(cluster);
    foliageItems.push(cluster);
  }

  // 6.2 远东缘 1 面低矮风动北境毛毡小旗（拉开距东提灯与草丛间距 + 补齐石基座、铜箍与横挑连杆零浮空！）
  const stakeBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.078, 0.108, 0.14, 8));
  const stakeGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.034, 1.44, 8));
  const stakeFinialGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  const stakeBracketGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.012, 0.085, 6));
  stakeBracketGeo.rotateX(Math.PI * 0.5);
  [
    { x: 14.32, z: -2.08, ry: -0.32, p: '#2563eb', a: '#fde68a', emblem: 'crest' },
  ].forEach((ps, idx) => {
    const sg = new THREE.Group();
    sg.position.set(ps.x, 0, ps.z);
    sg.rotation.y = ps.ry;
    const baseStone = new THREE.Mesh(stakeBaseGeo, hearthStoneMat);
    baseStone.position.y = 0.06;
    const pole = new THREE.Mesh(stakeGeo, walnutMat);
    pole.position.y = 0.74;
    pole.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 12)), brassMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 1.34;
    const standOffArm = new THREE.Mesh(stakeBracketGeo, brassMat);
    standOffArm.position.set(0, 1.34, 0.036);
    const finial = new THREE.Mesh(stakeFinialGeo, brassMat);
    finial.position.y = 1.48;
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.36,
      height: 0.78,
      primaryColor: ps.p,
      accentColor: ps.a,
      emblem: ps.emblem,
      swallowtail: true,
      fringe: false,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(0, 1.34, 0.065);
    sg.add(
      baseStone,
      pole,
      collar,
      standOffArm,
      finial,
      banner,
      H.createContactShadowDecal(tracker, { w: 0.56, d: 0.56, opacity: 0.34 })
    );
    group.add(sg);
    pennantBanners.push({ banner, phase: idx * 1.45 });
  });

  // 6.3 自然春夜地表贴地散落微细节（彻底清除飘浮白菱形纸片/白瓣与草地黑硬币圆饼 moss，仅保留细腻溪岸卵石与贴地柔绿落叶）
  const scatterSpecs = [
    // 溪岸鹅卵石微砾
    { x: 0.4, z: -2.44, opts: { type: 'pebbles', count: 22, width: 11.0, depth: 0.36, scale: 0.72, color: 0x7a8a9c, seed: 231 } },
    { x: 9.8, z: -2.44, opts: { type: 'pebbles', count: 18, width: 8.4, depth: 0.36, scale: 0.70, color: 0x7a8a9c, seed: 232 } },
    // 贴地柔绿小叶点缀（绝不浮空吹起）
    { x: 5.4, z: 2.05, opts: { type: 'leaves', count: 14, width: 6.4, depth: 0.95, scale: 0.68, color: 0x5c9480, y: 0.008, seed: 251 } },
    { x: -7.8, z: 2.05, opts: { type: 'leaves', count: 14, width: 6.0, depth: 0.90, scale: 0.68, color: 0x5c9480, y: 0.008, seed: 252 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  /* ==========================================================================
   * 【R8】2 处原著第三卷《萤尾羊》轻小说细腻口吻 [E] 微交互（保留完整 ID 与钩子！）
   *   1. glow_camp_kettle @ (2.75, -1.26)  r=1.45 （距领头羊 3.20m、距迎风石台 2.83m）
   *   2. glow_star_chart  @ (8.85, -1.02)  r=1.35 （距迎风石台 3.38m、距风车绞盘 2.38m，零冲突！）
   * ========================================================================== */
  const fxState = {
    campBurstTimer: 0,
    campBurstTotal: 4.5,
    campLineIdx: 0,
    chartBurstTimer: 0,
    chartBurstTotal: 4.2,
    chartLineIdx: 0,
  };

  const campKettleLines = [
    '铸铁壶嘴里慢慢吐出一缕白气，壶身被炭火烘得微烫。刚才跟着羊群跑得太急，这会儿捧着热茶杯，才发觉指尖早就被夜露沾凉了。',
    '瓷盘边摆着两只杯子。霁岚总说夜里睡不着就坐在廊下等困意自己来，可真吹了半宿原野的风，她端起热茶时眼睛都眯成了一条缝。',
    '毡垫上的旧本子夹着几根晒干的苜蓿草——大概是阿蓿落下的。她说那只最瘦的萤尾羊一梦见好吃的，尾巴就会亮得像提灯，害得整圈羊都睡不着。',
    '炭火噼啪响了一声，茶面映出一点细碎的星光。不用算计明天的账，也不用摆出公爵家千金的架子，只守着一壶热茶看星星，好像也不坏。',
  ];

  const starChartLines = [
    '羊皮纸上密密麻麻描着山坡等高线，红墨水圈出一条弯弯曲曲的八字星轨。落款处画了只圆滚滚的羊头，旁边批注：「圈门务必反复推三下」。',
    '凑近黄铜目镜望过去，漫天星子几乎要从镜片里满出来。地平线尽头泛着淡青的极光，风从北风堡那边吹过来，带着一点雪融后的清气。',
    '星图讲台边夜露微凉，银蓝草坡顺着风势起伏。回想刚才伏在羊背上冲上坡顶的那阵风——耳边什么多余的念头都没留下，只剩铃铛声和笑声。',
    '铜星盘在指尖轻轻转过半圈，小铃铛随之低低一响。数羊的任务虽然只给了可怜的一点经验，但今夜这片星海，大概够我记很久了。',
  ];

  function addPropMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.58, isPortal: false, opacity: 0.22, showIdleGem: false });
    mk.group.position.set(x, 0, z);
    if (mk.gem) mk.gem.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x, z });
  }
  addPropMarker(2.26, -0.58, 0xffcf7a);
  addPropMarker(8.85, -1.02, 0x93c5fd);

  const interactables = [
    {
      id: 'glow_camp_kettle',
      label: '拨旺铁壶炭火 · 斟一杯星夜热茶',
      prompt: '按 [E] 掀开野营铸铁壶 · 倒一杯温热的春夜红茶',
      x: 2.26,
      z: -0.58,
      radius: 1.50,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.campBurstTimer = fxState.campBurstTotal;
        playSfx('water');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xffcf7a, intensity: 4.2, x: 2.26, y: 1.25, z: -1.24 });

        const msg = campKettleLines[fxState.campLineIdx % campKettleLines.length];
        fxState.campLineIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'glow_star_chart',
      label: '端详萤尾羊星图 · 借望远镜仰望银河',
      prompt: '按 [E] 细看手绘萤尾羊星图 · 调整黄铜望远镜',
      x: 8.85,
      z: -1.02,
      radius: 1.35,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.chartBurstTimer = fxState.chartBurstTotal;
        playSfx('paper');
        scheduleEvent(0.26, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.0, x: 8.85, y: 1.35, z: -1.72 });

        const msg = starChartLines[fxState.chartLineIdx % starChartLines.length];
        fxState.chartLineIdx++;
        notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【R7】每帧动态呼吸更新 — 单调递增 steamClock、零每帧 GC 分配
   * ========================================================================== */
  let steamClock = 0;
  // 贴地散落物严禁浮空吹起（避免出现空中硬边散落片）
  const flutterEnv = { windStrength: 0.0 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.1);
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor ?? 1.0;

    // 1. 安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 双焦点交互脉冲衰减
    let campBoost = 0;
    if (fxState.campBurstTimer > 0) {
      fxState.campBurstTimer = Math.max(0, fxState.campBurstTimer - safeDt);
      campBoost = Math.sin((1 - fxState.campBurstTimer / fxState.campBurstTotal) * Math.PI);
    }
    let chartBoost = 0;
    if (fxState.chartBurstTimer > 0) {
      fxState.chartBurstTimer = Math.max(0, fxState.chartBurstTimer - safeDt);
      chartBoost = Math.sin((1 - fxState.chartBurstTimer / fxState.chartBurstTotal) * Math.PI);
    }

    // 3. 雨天木材与石面轻微湿润反光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.46, rain);
    }

    // 4. 【P1-2】野营炉火尖状多层火舌跃动 + 炭木清晰层次 + 升腾火星 + 单调时钟飘渺白气
    const hearthLevel = 0.72 + dusk * 0.28 + night * 0.52 + campBoost * 0.65;
    const hearthPulse = 0.92 + 0.08 * Math.sin(elapsed * 6.4) + 0.03 * Math.cos(elapsed * 13.2);
    coalMat.emissiveIntensity = Math.min(0.86, (0.42 + hearthLevel * 0.22) * hearthPulse);
    emberLogMat.emissiveIntensity = Math.min(0.44, (0.16 + hearthLevel * 0.14) * hearthPulse);
    castIronMat.emissiveIntensity = (0.16 + hearthLevel * 0.10) * hearthPulse;
    warmCrateWoodMat.emissiveIntensity = (0.11 + hearthLevel * 0.06) * hearthPulse;
    warmCrateTopMat.emissiveIntensity = (0.10 + hearthLevel * 0.06) * hearthPulse;
    hearthPoolMat.opacity = Math.min(0.38, (0.16 + hearthLevel * 0.11 + rain * 0.04) * hearthPulse);
    hearthHaloMat.opacity = Math.min(0.18, (0.09 + hearthLevel * 0.04) * hearthPulse);

    for (let i = 0; i < hearthFlames.length; i++) {
      const hf = hearthFlames[i];
      const u = hf.mat.uniforms;
      u.uTime.value = elapsed;
      u.uWind.value = wind;
      u.uBoost.value = campBoost;
      u.uOpacity.value = Math.min(0.92, hf.baseOp * (0.90 + 0.10 * Math.sin(elapsed * 7.2 + hf.phase) + campBoost * 0.12));
    }

    // 铁壶随微风和煮沸微颤
    kettlePivot.rotation.z = Math.sin(elapsed * (1.6 + wind * 1.8)) * (0.018 + wind * 0.025);
    kettlePivot.rotation.x = Math.cos(elapsed * 1.3) * 0.012;

    steamClock += safeDt * (1.0 + campBoost * 1.15);
    for (let i = 0; i < hearthSparks.length; i++) {
      const hs = hearthSparks[i];
      const cy = (steamClock * 0.55 + hs.phase) % 1.0;
      const rad = 0.05 + cy * 0.11;
      hs.sprite.position.set(
        Math.cos(hs.angle + cy * 2.2) * rad + wind * cy * 0.12,
        0.22 + cy * 0.62,
        Math.sin(hs.angle + cy * 2.2) * rad
      );
      const sc = 0.022 + (1.0 - cy) * 0.020;
      hs.sprite.scale.set(sc, sc, 1);
      hs.mat.opacity = Math.sin(cy * Math.PI) * (0.58 + campBoost * 0.25);
    }
    for (let i = 0; i < kettleSteamWisps.length; i++) {
      const sw = kettleSteamWisps[i];
      const cycle = (steamClock * 0.42 + sw.phase) % 1.0;
      sw.sprite.position.x = 0.28 + Math.sin(steamClock * 2.2 + i * 1.7) * 0.045 + cycle * (0.06 + wind * 0.14);
      sw.sprite.position.y = 0.24 + cycle * 0.56;
      sw.sprite.position.z = Math.cos(steamClock * 1.8 + i) * 0.035;
      const wSc = 0.10 + cycle * 0.22;
      sw.sprite.scale.set(wSc, wSc * 1.35, 1);
      sw.mat.opacity = Math.sin(cycle * Math.PI) * (0.24 + campBoost * 0.18 + night * 0.06);
    }

    // 5. 茶具热气（复用单调 steamClock）、旧书书签微动、讲台阅读灯与望远镜微仰
    campTeaSet.update(steamClock);
    campBooks.update(elapsed);
    lecternLampMat.emissiveIntensity = Math.min(1.26, (0.66 + night * 0.32 + chartBoost * 0.30) * (0.94 + 0.06 * Math.sin(elapsed * 4.2)));
    scopeHead.rotation.x = 0.44 + Math.sin(elapsed * 0.7) * 0.025 + chartBoost * 0.08;

    // 6. 两盏车床雕花提灯柱烛芯呼吸 + 地面暖琥珀光晕池
    const nightWarm = 0.34 + dusk * 0.65 + night * 1.02;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'camp' ? campBoost : cl.tag === 'chart' ? chartBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.10);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.58,
        (0.12 + nightWarm * 0.16 + rain * 0.10 + tagBoost * 0.18) * breath
      );
    }

    // 7. 花簇、风动毛毡小旗、贴地散落物与近显远隐交互地标更新
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const penStrength = 0.45 + wind * 1.5;
    for (let i = 0; i < pennantBanners.length; i++) {
      pennantBanners[i].banner.sway(elapsed + pennantBanners[i].phase, penStrength);
    }

    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -1.2;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.45;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed + i * 0.7);
      const dist = Math.hypot(px - im.x, pz - im.z);
      const ringProx = THREE.MathUtils.clamp((3.4 - dist) / 1.6, 0, 1);
      if (im.mk.ring && im.mk.ring.material && im.mk.ring.material.uniforms && im.mk.ring.material.uniforms.uOpacity) {
        im.mk.ring.material.uniforms.uOpacity.value = 0.04 + ringProx * 0.22;
      }
      if (im.mk.gem) {
        const gemProx = THREE.MathUtils.clamp((2.1 - dist) / 0.9, 0, 1);
        im.mk.gem.visible = gemProx > 0.02;
        if (im.mk.gem.visible && im.mk.gem.material) {
          im.mk.gem.material.opacity = 0.36 * gemProx;
        }
      }
    }
  }

  function dispose() {
    for (let i = grassRestorers.length - 1; i >= 0; i--) {
      try { grassRestorers[i](); } catch (_) {}
    }
    grassRestorers.length = 0;
    scheduledEvents.length = 0;
    carvedLanterns.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    pennantBanners.length = 0;
    interactMarkers.length = 0;
    hearthFlames.length = 0;
    hearthSparks.length = 0;
    kettleSteamWisps.length = 0;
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
