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

/** 阶段2·自定义 Canvas 纹理 2：牧羊星座铜盘铭文纹理（牧笛木桩纹章） */
function createConstellationPlaqueTexture(THREE, tracker) {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  const cx = 128;
  const cy = 128;

  const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 124);
  bg.addColorStop(0, '#1e3a5f');
  bg.addColorStop(0.7, '#11223d');
  bg.addColorStop(1, '#091124');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#e8c776';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 116, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.stroke();

  // 绘制 8 字星轨双环星座线
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const px = cx + Math.sin(a) * 76;
    const py = cy + Math.sin(a * 2) * 34;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // 8 颗星座主星代表 8 只萤尾羊
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = cx + Math.sin(a) * 76;
    const sy = cy + Math.sin(a * 2) * 34;
    const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, 11);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(0.45, '#bbf7d0');
    sg.addColorStop(1, 'rgba(134, 239, 172, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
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

  // 领头羊专属：清晰可见的发光天蓝丝带颈环 + 立体大蝴蝶结 + 飘逸双飘带 + 鎏金小铜铃
  let bellPivot = null;
  let ribbonTailL = null;
  let ribbonTailR = null;
  if (isLeader) {
    const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.78,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }));
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.046, 8, 20)), ribbonMat);
    collar.position.set(-0.04, -0.02, 0);
    collar.rotation.y = Math.PI * 0.5;
    headPivot.add(collar);

    const bowGeo = tracker.geo(new THREE.ConeGeometry(0.11, 0.24, 6));
    const bowL = new THREE.Mesh(bowGeo, ribbonMat);
    bowL.position.set(-0.05, 0.18, 0.12);
    bowL.rotation.set(0.45, 0.15, -0.95);
    const bowR = new THREE.Mesh(bowGeo, ribbonMat);
    bowR.position.set(-0.05, 0.18, -0.12);
    bowR.rotation.set(-0.45, -0.15, -0.95);
    const bowKnot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.058, 8, 8)), ribbonMat);
    bowKnot.position.set(-0.04, 0.15, 0);
    headPivot.add(bowL, bowR, bowKnot);

    const tailShapeL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.22, 0.06, 0.14),
      new THREE.Vector3(-0.48, -0.02, 0.22),
      new THREE.Vector3(-0.72, -0.1, 0.16),
    ]);
    const tailShapeR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.2, 0.04, -0.14),
      new THREE.Vector3(-0.44, -0.06, -0.22),
      new THREE.Vector3(-0.66, -0.14, -0.15),
    ]);
    ribbonTailL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailShapeL, 12, 0.028, 6, false)), ribbonMat);
    ribbonTailL.scale.set(1, 0.45, 1.55);
    ribbonTailL.position.set(-0.06, 0.15, 0.06);
    ribbonTailR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailShapeR, 12, 0.028, 6, false)), ribbonMat);
    ribbonTailR.scale.set(1, 0.45, 1.55);
    ribbonTailR.position.set(-0.06, 0.15, -0.06);
    headPivot.add(ribbonTailL, ribbonTailR);

    bellPivot = new THREE.Group();
    bellPivot.position.set(0.06, -0.19, 0);
    const bellMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfcd34d,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.48,
      roughness: 0.24,
      metalness: 0.85,
    }));
    const bell = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.072, 10, 10)), bellMat);
    bell.position.y = -0.05;
    bellPivot.add(bell);
    headPivot.add(bellPivot);
  }

  // 3. 四条带蓬松羊毛裤脚与圆润深棕小蹄的可摆动小腿
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.045, 0.036, 0.34, 8));
  legGeo.translate(0, -0.17, 0);
  const hoofTipGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.044, 0.065, 8));
  hoofTipGeo.translate(0, -0.35, 0);
  const legCoords = [
    [0.25, 0.38, 0.16, 0],
    [0.25, 0.38, -0.16, Math.PI],
    [-0.25, 0.38, 0.16, Math.PI],
    [-0.25, 0.38, -0.16, 0],
  ];
  const legs = legCoords.map(([lx, ly, lz, phase]) => {
    const legGrp = new THREE.Group();
    legGrp.position.set(lx, ly, lz);
    const cuff = new THREE.Mesh(fleecePuffGeo, woolMat);
    cuff.scale.set(0.42, 0.44, 0.42);
    cuff.position.y = -0.03;
    const shin = new THREE.Mesh(legGeo, faceMat);
    const hoof = new THREE.Mesh(hoofTipGeo, hoofMat);
    legGrp.add(cuff, shin, hoof);
    bodyPivot.add(legGrp);
    return { mesh: legGrp, phase };
  });

  // 4. 标志性核心·蓬松绒尾过渡 + 柔和淡金/翡翠渐变「萤尾绒球」+ 细腻光晕
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.54, 0.64, 0);
  bodyPivot.add(tailPivot);

  const tailWoolPlume = new THREE.Mesh(fleecePuffGeo, woolMat);
  tailWoolPlume.scale.set(0.56, 0.42, 0.48);
  tailWoolPlume.position.set(-0.07, 0.02, 0);
  tailPivot.add(tailWoolPlume);

  const tailCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(coreHue === 0xffffff ? 0xfde68a : coreHue),
    emissiveIntensity: 0.92,
    roughness: 0.32,
  }));
  const tailCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 12, 10)), tailCoreMat);
  tailCore.position.set(-0.2, 0.065, 0);
  tailPivot.add(tailCore);

  const tailAuraMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: tailHue,
    emissive: new THREE.Color(tailHue),
    emissiveIntensity: 0.95,
    transparent: true,
    opacity: 0.56,
    roughness: 0.35,
  }));
  const tailAura = new THREE.Mesh(fleecePuffGeo, tailAuraMat);
  tailAura.scale.set(0.92, 0.86, 0.92);
  tailAura.position.copy(tailCore.position);
  tailPivot.add(tailAura);

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: tailHue,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.position.copy(tailCore.position);
  haloSprite.scale.set(isLeader ? 1.18 : 0.96, isLeader ? 1.18 : 0.96, 1);
  tailPivot.add(haloSprite);

  let tailLight = null;
  if (isLeader) {
    tailLight = new THREE.PointLight(0xd9f99d, 1.55, 7.2, 1.8);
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
    tailAuraMat,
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
function createRidgeWindmill(THREE, tracker, worldTex) {
  const g = new THREE.Group();
  const millAshlarN = cloneTexRepeatSafe(THREE, tracker, worldTex?.normals?.ashlar, 3, 2);
  const millAshlarR = cloneTexRepeatSafe(THREE, tracker, worldTex?.roughness?.ashlar, 3, 2);
  const millWalnutN = cloneTexRepeatSafe(THREE, tracker, worldTex?.normals?.walnut, 2, 2);
  const millPlasterN = cloneTexRepeatSafe(THREE, tracker, worldTex?.normals?.plaster, 3, 2);

  // 1. 夯实石砌八角基座 + 深埋入暗岩石坡台的地下基岩裙脚（挂石材 PBR 法线！）与弧顶厚木门
  const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.stoneWall?.('dark') || null,
    color: 0x7b8ea4,
    roughness: 0.88,
    metalness: 0.04,
    ...(millAshlarN ? { normalMap: millAshlarN, normalScale: new THREE.Vector2(0.95, 0.95) } : {}),
    ...(millAshlarR ? { roughnessMap: millAshlarR } : {}),
  }));
  const anchorSkirtMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.stoneWall?.('dark') || null,
    color: 0x3b4d5c,
    roughness: 0.94,
    metalness: 0.03,
    ...(millAshlarN ? { normalMap: millAshlarN, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
  }));
  const anchorSkirt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.96, 3.95, 3.6, 10)), anchorSkirtMat);
  anchorSkirt.position.y = -1.7;
  anchorSkirt.receiveShadow = true;
  g.add(anchorSkirt);

  const basePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.55, 2.95, 2.35, 10)), stoneMat);
  basePlinth.position.y = 1.18;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  g.add(basePlinth);

  const timberDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b261b,
    roughness: 0.78,
    ...(millWalnutN ? { normalMap: millWalnutN, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
  }));
  const door = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 1.55, 0.22)), timberDarkMat);
  door.position.set(0, 0.85, 2.52);
  g.add(door);

  // 2. 向上渐收的木骨灰泥风车塔身（挂抹灰 PBR 法线）
  const plasterTex = worldTex?.halfTimberWall?.('#e2d7c2', '#3d2a1f') || null;
  const towerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plasterTex,
    color: 0xd9d2c4,
    roughness: 0.78,
    ...(millPlasterN ? { normalMap: millPlasterN, normalScale: new THREE.Vector2(0.7, 0.7) } : {}),
  }));
  const tower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.62, 2.38, 6.2, 10)), towerMat);
  tower.position.y = 5.35;
  tower.castShadow = true;
  g.add(tower);

  // 环绕木挑台走廊、外露斜撑托木与矮木栏
  const deck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.65, 2.5, 0.24, 12)), timberDarkMat);
  deck.position.y = 2.45;
  g.add(deck);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.65, 0.09)), timberDarkMat);
    post.position.set(Math.cos(a) * 2.52, 2.86, Math.sin(a) * 2.52);
    const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.56, 0.11)), timberDarkMat);
    strut.position.set(Math.cos(a) * 2.42, 2.15, Math.sin(a) * 2.42);
    strut.rotation.y = -a;
    strut.rotation.z = 0.52;
    g.add(post, strut);
  }
  const railRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.52, 0.055, 6, 20)), timberDarkMat);
  railRing.rotation.x = Math.PI * 0.5;
  railRing.position.y = 3.16;
  g.add(railRing);

  // 3. 温暖微光格子小木窗（3 扇，配立体窗框与石窗台）
  const winTex = worldTex?.windowPanes?.(true) || null;
  const winMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: winTex,
    emissiveMap: winTex,
    emissive: new THREE.Color(0xffd27a),
    emissiveIntensity: 1.55,
    roughness: 0.25,
  }));
  const winSpecs = [
    [0, 4.35, 2.08, 0],
    [-1.48, 5.75, 1.38, -0.78],
    [1.48, 5.75, 1.38, 0.78],
  ];
  winSpecs.forEach(([wx, wy, wz, ry]) => {
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.76, 1.04)), winMat);
    pane.position.set(wx, wy, wz);
    pane.rotation.y = ry;
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.12, 0.26)), timberDarkMat);
    sill.position.set(wx, wy - 0.55, wz + 0.05);
    sill.rotation.y = ry;
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.11, 0.24)), timberDarkMat);
    lintel.position.set(wx, wy + 0.54, wz + 0.05);
    lintel.rotation.y = ry;
    g.add(pane, sill, lintel);
  });

  const warmLight = new THREE.PointLight(0xffcb74, 2.8, 16, 1.6);
  warmLight.position.set(0, 4.7, 3.1);
  g.add(warmLight);

  // 4. 陡峭蓝灰板岩锥顶（挂石板法线） + 铜质尖塔饰
  const roofMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.slateRoof?.('#22385e') || null,
    color: 0xb9cce8,
    roughness: 0.66,
    ...(millAshlarN ? { normalMap: millAshlarN, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
  }));
  const roof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.05, 3.05, 10)), roofMat);
  roof.position.y = 9.88;
  roof.castShadow = true;
  g.add(roof);

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    roughness: 0.3,
    metalness: 0.82,
  }));
  const spire = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.1, 1.3, 6)), brassMat);
  spire.position.y = 11.75;
  const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.18, 10, 10)), brassMat);
  orb.position.y = 11.45;
  g.add(spire, orb);

  // 5. 四叶精致木格帆布风车翼片（含叶尖星辉边条）
  const rotorPivot = new THREE.Group();
  rotorPivot.position.set(0, 7.65, 1.98);
  g.add(rotorPivot);

  const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.36, 0.72, 10)), timberDarkMat);
  hub.rotation.x = Math.PI * 0.5;
  rotorPivot.add(hub);
  const hubCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.3, 10, 10)), brassMat);
  hubCap.position.z = 0.36;
  rotorPivot.add(hubCap);

  const sailMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4ebd8,
    emissive: new THREE.Color(0x526b94),
    emissiveIntensity: 0.36,
    roughness: 0.74,
    side: THREE.DoubleSide,
  }));
  const tipGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.85,
  }));
  const tipAnchors = [];

  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) * 0.5 + 0.32;

    // 主木轴臂
    const spar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 4.45, 0.14)), timberDarkMat);
    spar.position.set(0, 2.32, 0.18);
    arm.add(spar);

    // 侧帆布翼与木格横档
    const sail = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.92, 3.45)), sailMat);
    sail.position.set(0.56, 2.65, 0.22);
    sail.rotation.y = 0.18;
    arm.add(sail);

    for (let k = 0; k < 6; k++) {
      const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.06, 0.07)), timberDarkMat);
      bar.position.set(0.52, 1.15 + k * 0.62, 0.2);
      arm.add(bar);
    }

    // 叶尖星辉条与粒子采样锚点
    const tipStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.12, 0.08)), tipGlowMat);
    tipStrip.position.set(0.55, 4.42, 0.24);
    arm.add(tipStrip);

    const anchor = new THREE.Object3D();
    anchor.position.set(0.55, 4.42, 0.26);
    arm.add(anchor);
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
  const pbrAshlar = worldTex?.pbrMaps?.('ashlar') || {
    normalMap: worldTex?.normals?.ashlar || null,
    roughnessMap: worldTex?.roughness?.ashlar || null,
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

  // 1.3 倒映银河的星尘浅溪（中后坡横向穿行 z ≈ -5.1，精准下沉至 y = -0.22 低于两岸陆地，彻底消除交界斑马条纹）
  const starStream = H.createWaterPlane(tracker, {
    width: 48,
    depth: 4.5,
    deepColor: 0x0b1c3e,
    shallowColor: 0x1d4e89,
    moonPath: true,
  });
  starStream.mesh.position.set(0, -0.22, -5.1);
  group.add(starStream.mesh);

  // 溪岸鹅卵石镶边（V3 精修：紧贴草坡/岸坡真实高度并向下沉入坡土 0.11~0.16m，彻底消除栅栏后石头悬浮感）
  const pebbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c6d84,
    roughness: 0.84,
  }));
  const pebbleGeo = tracker.geo(new THREE.DodecahedronGeometry(0.28, 1));
  for (let i = 0; i < 64; i++) {
    const px = -21 + (i / 63) * 42 + (rng() - 0.5) * 0.6;
    const isNearBank = i % 2 === 0;
    // 近岸石贴近栅栏后的南岸坡肩（z ∈ [-2.84, -2.58]），远岸石贴实北岸坡脚（z ∈ [-7.75, -7.30]）
    const pz = isNearBank
      ? (-2.71 + (rng() - 0.5) * 0.26)
      : (-7.52 + (rng() - 0.5) * 0.44);
    if (isNearBank && Math.abs(px + 6.2) < 1.65) continue; // 给木拱桥留出桥头通道
    const rock = new THREE.Mesh(pebbleGeo, pebbleMat);
    const scX = 0.9 + rng() * 1.3;
    const scY = 0.52 + rng() * 0.34;
    const scZ = 0.78 + rng() * 0.98;
    let baseGroundY = 0;
    if (isNearBank) {
      baseGroundY = pz < -2.65 ? -0.58 * Math.min(1, (-2.65 - pz) / 0.35) : 0.0;
    } else {
      baseGroundY = getHillHeight(px, pz);
    }
    // 让石块下半截稳稳嵌入草坡/泥土之中，杜绝任何悬空缝隙
    rock.position.set(px, baseGroundY - 0.06 - rng() * 0.04, pz);
    rock.scale.set(scX, scY, scZ);
    rock.rotation.y = rng() * Math.PI * 2;
    rock.receiveShadow = true;
    group.add(rock);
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

  // 桥头与坡径古朴石灯
  const lanternCoords = [
    [-18.4, 0.85, 1.55, 0xffd27d, true],
    [-7.75, -2.55, 1.5, 0xffd27d, true],
    [-4.65, -2.55, 1.5, 0xbae6fd, false],
    [-7.65, -7.65, 1.45, 0xffd27d, false],
    [13.4, -2.6, 1.55, 0xffd27d, false],
  ];
  lanternCoords.forEach(([lx, lz, lh, col, withL]) => {
    const sl = H.createStoneLantern(tracker, { height: lh, color: col, withLight: withL });
    sl.group.position.set(lx, 0, lz);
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
    // 右后方风车山脊宽厚高台（中心 x = 10.0, wz = -13.6），让风车石坡台稳稳嵌实
    const dWind = Math.hypot((hx - 10.0) * 0.17, (wz + 13.6) * 0.23);
    const windmillMound = Math.exp(-dWind * dWind * 0.58) * 1.52;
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
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.3 },
      uNight: { value: 1.0 },
      uDusk: { value: 0.0 },
      uFlash: { value: 0.0 },
      uStarBoost: { value: 0.0 },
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
      varying vec3 vWorldPos;
      varying vec3 vNormalW;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        float h = clamp(vWorldPos.y / 6.2, 0.0, 1.0);
        float zFade = clamp((-vWorldPos.z - 7.0) / 23.0, 0.0, 1.0);

        // 吉卜力星夜草坡三段层次色带（溪畔深苔 -> 中坡星翠牧草 -> 坡脊银青绒草）
        vec3 dayLow = vec3(0.20, 0.45, 0.32);
        vec3 dayMid = vec3(0.28, 0.56, 0.40);
        vec3 dayHigh = vec3(0.38, 0.64, 0.46);
        vec3 duskLow = vec3(0.18, 0.22, 0.31);
        vec3 duskMid = vec3(0.34, 0.30, 0.38);
        vec3 duskHigh = vec3(0.52, 0.38, 0.42);
        vec3 nightLow = vec3(0.055, 0.14, 0.21);
        vec3 nightMid = vec3(0.085, 0.20, 0.29);
        vec3 nightHigh = vec3(0.13, 0.26, 0.39);

        vec3 cLow = mix(mix(dayLow, nightLow, uNight), duskLow, uDusk * 0.7);
        vec3 cMid = mix(mix(dayMid, nightMid, uNight), duskMid, uDusk * 0.7);
        vec3 cHigh = mix(mix(dayHigh, nightHigh, uNight), duskHigh, uDusk * 0.7);

        vec3 col = mix(cLow, cMid, smoothstep(0.0, 0.48, h));
        col = mix(col, cHigh, smoothstep(0.42, 0.96, h));

        // 牧坡有机三叶草/紫苏苔原斑块层次（打破单一平滑渐变）
        float patchA = sin(vWorldPos.x * 0.22 + vWorldPos.z * 0.18) * cos(vWorldPos.x * 0.13 - vWorldPos.z * 0.27);
        float patchB = sin(vWorldPos.x * 0.68 - vWorldPos.z * 0.52) * 0.5 + 0.5;
        col = mix(col, col * vec3(0.84, 1.12, 0.98), smoothstep(0.1, 0.85, patchA * 0.5 + 0.5) * 0.42);
        col += vec3(0.025, 0.065, 0.055) * patchB * (1.0 - zFade * 0.6);

        // 双尺度吉卜力随风游走银翠草浪（宏大风浪 + 细密草茎涟漪）
        float waveMacro = sin(vWorldPos.x * 0.44 - uTime * (1.1 + uWind * 2.1) + vWorldPos.z * 0.32)
                        * cos(vWorldPos.z * 0.58 + uTime * 0.68);
        float waveMicro = sin(vWorldPos.x * 2.1 - uTime * (2.2 + uWind * 3.2) + vWorldPos.z * 1.45) * 0.5 + 0.5;
        float grassRipple = max(0.0, waveMacro) * (0.65 + 0.35 * waveMicro);
        col += vec3(0.14, 0.38, 0.34) * grassRipple * (0.24 + uWind * 0.32 + uStarBoost * 0.36) * (1.0 - zFade * 0.45);

        // 坡面星露微光野花点阵（细密星辰感草露点缀）
        vec2 cell = floor(vWorldPos.xz * 2.1);
        float starSeed = hash21(cell);
        if (starSeed > 0.935 && zFade < 0.72) {
          float tw = 0.5 + 0.5 * sin(uTime * 2.6 + starSeed * 64.0);
          vec3 dewCol = starSeed > 0.97 ? vec3(0.98, 0.93, 0.62) : vec3(0.68, 0.92, 1.0);
          col += dewCol * tw * (0.14 + uNight * 0.22 + uStarBoost * 0.28) * (1.0 - zFade);
        }

        // 坡脊月光轮廓 Rim Glow（在风车下方山脊丘顶柔和收束，保护实心接地感）
        float dMill = length((vWorldPos.xz - vec2(10.0, -13.6)) * vec2(0.11, 0.14));
        float millDarken = exp(-dMill * dMill * 1.35);
        float rim = pow(1.0 - max(0.0, vNormalW.y), 1.8) * smoothstep(0.08, 0.85, h) * (1.0 - millDarken * 0.65);
        vec3 rimCol = mix(vec3(0.85, 0.92, 1.0), vec3(0.55, 0.82, 1.0), uNight);
        col += rimCol * rim * (0.36 + uNight * 0.34 + uStarBoost * 0.42);
        vec3 millCrestCol = mix(vec3(0.10, 0.24, 0.22), vec3(0.035, 0.095, 0.125), uNight);
        col = mix(col, millCrestCol, millDarken * 0.62);

        // 远坡星雾柔和融入大气透视
        vec3 mistCol = mix(vec3(0.75, 0.85, 0.95), vec3(0.09, 0.16, 0.31), uNight);
        col = mix(col, mistCol, zFade * 0.48 * (1.0 - millDarken * 0.55));
        col += vec3(0.55, 0.72, 1.0) * uFlash * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const rollingHills = new THREE.Mesh(hillGeo, hillMat);
  rollingHills.position.set(0, 0, -19.75);
  group.add(rollingHills);

  // 1.5b 立体草坡微层次：中景起伏北坡 3D 弧叶星露草丛簇（InstancedMesh 220 簇，精准贴合 getHillHeight）
  const tussockBladeGeo = tracker.geo((() => {
    const g = new THREE.ConeGeometry(0.16, 0.44, 5, 1, true);
    g.translate(0, 0.2, 0);
    return g;
  })());
  const tussockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a695c,
    emissive: new THREE.Color(0x0b2530),
    emissiveIntensity: 0.28,
    roughness: 0.88,
    side: THREE.DoubleSide,
  }));
  const tussockCount = 220;
  const hillsideTussockInst = new THREE.InstancedMesh(tussockBladeGeo, tussockMat, tussockCount);
  const tussockPalette = [0x265d52, 0x327564, 0x204d4b, 0x3b8470, 0x295668];
  for (let i = 0; i < tussockCount; i++) {
    const tx = -22 + rng() * 44;
    const tz = -7.65 - rng() * 11.5;
    const ty = getHillHeight(tx, tz) - 0.05;
    const scW = 0.75 + rng() * 1.15;
    const scH = 0.65 + rng() * 0.95;
    tmpDummy.position.set(tx, ty, tz);
    tmpDummy.rotation.set((rng() - 0.5) * 0.18, rng() * Math.PI * 2, (rng() - 0.5) * 0.22);
    tmpDummy.scale.set(scW, scH, scW);
    tmpDummy.updateMatrix();
    hillsideTussockInst.setMatrixAt(i, tmpDummy.matrix);
    tmpColA.setHex(tussockPalette[i % tussockPalette.length]);
    hillsideTussockInst.setColorAt(i, tmpColA);
  }
  hillsideTussockInst.instanceMatrix.needsUpdate = true;
  if (hillsideTussockInst.instanceColor) hillsideTussockInst.instanceColor.needsUpdate = true;
  group.add(hillsideTussockInst);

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
  // 2.1 山脊古老木风车塔 + V3 精修「宽大厚实深青绿/暗岩山脊丘顶石坡台」+ 接地接触阴影 + 风车旁短柱锚定拉索
  const windmill = createRidgeWindmill(THREE, tracker, worldTex);
  const windmillX = 10.0;
  const windmillZ = -13.6;
  const hillCrestY = getHillHeight(windmillX, windmillZ);
  const plateauTopY = hillCrestY - 0.18; // 稳居山脊实心丘顶，兼顾 1080p 镜头下风车全叶完整不裁切
  const windmillBaseY = plateauTopY - 0.14; // 风车基座深嵌石坡台顶面，杜绝任何缝隙
  windmill.group.position.set(windmillX, windmillBaseY, windmillZ);
  windmill.group.scale.setScalar(0.66);
  windmill.group.rotation.y = -0.24;
  group.add(windmill.group);

  // V3 精修：宽大厚实的深青绿/暗岩山脊丘顶石坡台（自然顺延至下方深色远坡并带接地阴影，彻底消除风车浮空感）
  const windmillRidgePlateau = new THREE.Group();
  windmillRidgePlateau.position.set(windmillX, 0, windmillZ);
  group.add(windmillRidgePlateau);

  const darkRidgeTurfMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0d282e,
    emissive: new THREE.Color(0x041218),
    emissiveIntensity: 0.25,
    roughness: 0.95,
    metalness: 0.02,
  }));
  const darkRidgeSlopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x091d26,
    emissive: new THREE.Color(0x030c14),
    emissiveIntensity: 0.2,
    roughness: 0.96,
    metalness: 0.02,
  }));
  const darkBasaltMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.stoneWall('dark'),
    color: 0x2d3d4e,
    roughness: 0.92,
    metalness: 0.05,
  }));
  const darkRockTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2c3b,
    roughness: 0.92,
    metalness: 0.06,
  }));

  // (a) 顶层暗岩砌石护坡圆台（紧托风车八角基座，深插下方山脊内部）
  const upperTerrace = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.68, 3.85, 1.55, 14)),
    darkBasaltMat
  );
  upperTerrace.position.set(0, plateauTopY - 0.77, 0);
  upperTerrace.receiveShadow = true;
  windmillRidgePlateau.add(upperTerrace);

  // 顶层石台外沿一圈厚重暗岩缘石挡墙
  const terraceRimRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.62, 0.22, 8, 22)),
    darkRockTrimMat
  );
  terraceRimRing.rotation.x = Math.PI * 0.5;
  terraceRimRing.position.set(0, plateauTopY - 0.08, 0);
  terraceRimRing.scale.set(1.04, 1.04, 0.72);
  windmillRidgePlateau.add(terraceRimRing);

  // (b) 中下层宽厚深青绿山脊主丘体（宽 14.8m × 深 10.6m，一路扎实顺延没入下方深色远坡 y < -1.0）
  const mainHillDome = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(3.45, 7.6, plateauTopY + 1.15, 18)),
    darkRidgeTurfMat
  );
  mainHillDome.position.set(0.15, (plateauTopY - 1.15) * 0.5 - 0.36, 0.25);
  mainHillDome.scale.set(1.18, 1.0, 0.88);
  mainHillDome.receiveShadow = true;
  windmillRidgePlateau.add(mainHillDome);

  // (c) 向左右及前下方自然斜落顺延的深青绿/暗岩山肩（将丘顶与下方暗色远坡浑然咬合为实心大山脊）
  const ridgeShoulderSpecs = [
    // [x, y, z, rx, ry, rz, sx, sy, sz, isRock]
    [-3.4, plateauTopY - 1.48, 1.45, 0.08, 0.25, 0.16, 4.6, 1.85, 3.3, false],
    [3.8, plateauTopY - 1.55, 1.25, 0.06, -0.32, -0.18, 4.8, 1.95, 3.5, false],
    [-0.6, plateauTopY - 1.72, 2.85, 0.16, 0.12, 0.04, 5.4, 1.62, 3.2, false],
    [1.8, plateauTopY - 1.95, 3.45, 0.18, -0.22, -0.08, 4.5, 1.45, 2.8, false],
    [-5.8, plateauTopY - 2.15, 2.35, 0.12, 0.38, 0.12, 4.2, 1.4, 2.7, false],
    [6.1, plateauTopY - 2.18, 2.05, 0.10, -0.4, -0.14, 4.4, 1.42, 2.9, false],
    // 嵌在坡台前沿与侧翼的层状暗玄武岩露头巨石
    [-2.55, plateauTopY - 0.62, 1.75, 0.12, 0.42, 0.18, 1.55, 0.95, 1.25, true],
    [2.45, plateauTopY - 0.68, 1.62, 0.08, -0.55, -0.14, 1.65, 1.02, 1.32, true],
    [0.25, plateauTopY - 0.85, 2.55, 0.14, 0.22, -0.08, 1.85, 0.92, 1.28, true],
    [-1.42, plateauTopY - 1.15, 2.85, 0.1, 0.78, 0.12, 1.48, 0.82, 1.18, true],
    [3.55, plateauTopY - 1.24, 2.28, 0.06, -0.92, -0.16, 1.58, 0.86, 1.22, true],
    [-3.75, plateauTopY - 1.35, 2.18, 0.15, 1.12, 0.2, 1.52, 0.84, 1.25, true],
  ];
  const shoulderTurfGeo = tracker.geo(new THREE.SphereGeometry(1.0, 14, 10));
  const shoulderRockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.82, 1));
  ridgeShoulderSpecs.forEach(([sx, sy, sz, rx, ry, rz, scx, scy, scz, isRock]) => {
    const mesh = new THREE.Mesh(
      isRock ? shoulderRockGeo : shoulderTurfGeo,
      isRock ? darkRockTrimMat : darkRidgeSlopeMat
    );
    mesh.position.set(sx, sy, sz);
    mesh.rotation.set(rx, ry, rz);
    mesh.scale.set(scx, scy, scz);
    mesh.receiveShadow = true;
    windmillRidgePlateau.add(mesh);
  });

  // (d) 柔边暗色接地接触阴影盘（贴合风车八角基座底部与石坡台外脚，锁死厚重实心落地感！）
  const contactShadowTex = createContactShadowTexture(THREE, tracker);
  const contactShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  }));
  const plinthShadowDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 5.6)), contactShadowMat);
  plinthShadowDisc.rotation.x = -Math.PI * 0.5;
  plinthShadowDisc.position.set(0, plateauTopY + 0.025, 0.08);
  windmillRidgePlateau.add(plinthShadowDisc);

  const footShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  }));
  const terraceFootShadow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(11.8, 7.6)), footShadowMat);
  terraceFootShadow.rotation.x = -Math.PI * 0.5;
  terraceFootShadow.position.set(0.1, plateauTopY - 1.15, 1.45);
  windmillRidgePlateau.add(terraceFootShadow);

  // (e) V3 精修：风车旁短锚木柱与精准就近锚定的制动短缆索（绝不拉穿半个屏幕！）
  const millAnchorWoodMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3f2a1d, roughness: 0.88 }));
  const millAnchorRopeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6e5945, roughness: 0.92 }));
  const millAnchorPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.16, 1.35, 8)), millAnchorWoodMat);
  millAnchorPost.position.set(-2.12, plateauTopY + 0.36, 1.18);
  millAnchorPost.rotation.z = 0.09;
  const millAnchorCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.036, 6, 12)), millAnchorRopeMat);
  millAnchorCollar.rotation.x = Math.PI * 0.5;
  millAnchorCollar.position.set(-2.14, plateauTopY + 0.72, 1.18);
  const millShortRopeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.32, plateauTopY + 1.45, 0.92),
    new THREE.Vector3(-1.74, plateauTopY + 0.88, 1.06),
    new THREE.Vector3(-2.14, plateauTopY + 0.72, 1.18),
  ]);
  const millShortRope = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(millShortRopeCurve, 12, 0.026, 6, false)),
    millAnchorRopeMat
  );
  windmillRidgePlateau.add(millAnchorPost, millAnchorCollar, millShortRope);

  // 2.2 风动野花草甸（避开石板步径、迎风圆石台、以及主角与领头羊前景视线走廊）
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -19.5,
    maxX: 19.5,
    minZ: -2.6,
    maxZ: 3.3,
    count: 640,
    grassColor: 0x265d52,
    flowerColors: [0xe0f2fe, 0xc4b5fd, 0xfef08a, 0xa7f3d0, 0xffffff],
    excludePath: (x, z) => {
      if (Math.hypot(x - 5.5, z + 0.6) < 2.2) return true;
      // 清理主角脚前与领头萤尾羊周围的前景视线走廊草丛
      if (x > -3.4 && x < 2.6 && z > 0.2 && z < 3.6) return true;
      if (Math.abs(z - Math.sin((x + 17.6) / 35.2 * Math.PI * 2.25 + 0.5) * 0.95) < 0.78) return true;
      return false;
    },
  });
  group.add(meadow.group);

  // 2.3 自发光「萤光蒲公英 / 星铃花灯球」（34 株，前景避开主角脚前走廊并保持低矮绝不遮挡镜头！）
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2e6f56, roughness: 0.82 }));
  const flowerBulbGeo = tracker.geo(new THREE.IcosahedronGeometry(0.12, 1));
  const flowerStemGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.022, 0.58, 5));
  flowerStemGeo.translate(0, 0.29, 0);
  const flowerCols = [0xd9f99d, 0xbae6fd, 0xfef08a, 0xddd6fe];

  for (let i = 0; i < 34; i++) {
    const fg = new THREE.Group();
    const isFrontRim = i < 6;
    const fx = isFrontRim
      ? (-16.5 + i * 6.6 + (rng() - 0.5) * 1.2)
      : (-18.2 + rng() * 36.4);
    const fz = isFrontRim
      ? (3.05 + rng() * 0.55)
      : (rng() > 0.3 ? (-2.55 - rng() * 0.32) : (2.25 + rng() * 0.65));
    if (Math.hypot(fx - 5.5, fz + 0.6) < 2.3) continue;
    if (fx > -3.4 && fx < 2.6 && fz > 0.4) continue;

    const sc = isFrontRim ? (0.62 + rng() * 0.22) : (0.85 + rng() * 0.5);
    const stem = new THREE.Mesh(flowerStemGeo, stemMat);
    const colHex = flowerCols[i % flowerCols.length];
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(colHex),
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.88,
      roughness: 0.2,
    }));
    const bulb = new THREE.Mesh(flowerBulbGeo, bulbMat);
    bulb.position.y = 0.6;
    const glowSp = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: colHex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    glowSp.position.y = 0.6;
    glowSp.scale.set(0.74, 0.74, 1);

    fg.add(stem, bulb, glowSp);
    fg.position.set(fx, 0, fz);
    fg.scale.setScalar(sc);
    group.add(fg);
    starFlowers.push({ group: fg, bulbMat, phase: rng() * Math.PI * 2, baseX: fx });
  }

  // 2.4 山丘林冠剪影（所有北岸坡树严格调用 getHillHeight(tx, tz) - 0.42 深植坡面，绝无任何树干悬空！）
  const treeSpecs = [
    ['snowPine', -16.8, -8.8, 0.95, 11],
    ['snowPine', -13.6, -9.4, 1.12, 12],
    ['snowPine', -10.4, -8.8, 1.05, 13],
    ['birch', -15.5, -11.4, 0.92, 21],
    ['birch', -3.2, -9.4, 0.96, 22],
    ['mapleBlue', 2.4, -10.6, 1.02, 31],
    ['birch', 15.8, -9.4, 1.08, 24],
    ['mapleBlue', 18.6, -8.6, 0.92, 33],
    ['birch', -19.2, -2.2, 0.86, 25],
    ['birch', 19.4, -2.2, 0.9, 26],
  ];
  treeSpecs.forEach(([style, tx, tz, sc, sd]) => {
    const tr = H.createStylizedTree(tracker, { style, scale: sc, seed: sd });
    const ty = tz < -7.2 ? (getHillHeight(tx, tz) - 0.42) : -0.06;
    tr.group.position.set(tx, ty, tz);
    group.add(tr.group);
    trees.push(tr);
  });

  // 2.5 精雕牧坡风物群：山顶雕刻石长椅（前坡观星石椅 + 北坡山顶弧形观景石椅）、干砌倒角苔藓矮石墙、风化牧场木栅栏
  const carvedLimestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeatSafe(THREE, tracker, worldTex?.stoneWall?.('warm'), 2, 1),
    color: 0xc8d4e4,
    roughness: 0.72,
    metalness: 0.05,
    ...pbrChannels(pbrAshlar, 2, 1, 0.95, 0.95, libStone?.normalMap, libStone?.roughnessMap),
  }));
  const dryStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeatSafe(THREE, tracker, worldTex?.stoneWall?.('dark'), 1, 1),
    color: 0x9eb0c6,
    roughness: 0.84,
    metalness: 0.05,
    ...pbrChannels(pbrAshlar, 1.2, 1.2, 1.15, 1.15, libStone?.normalMap, libStone?.roughnessMap),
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

  // 主观星雕刻石长椅（x: -5.0, z: -2.05，保留温暖羊绒披肩卷）
  const bench = createCarvedStoneBench({ withBackrest: true, scale: 1.0 });
  bench.position.set(-5.0, 0, -2.05);
  bench.rotation.y = 0.16;
  group.add(bench);

  // 长椅上叠放的温暖羊绒披肩布卷
  const shawlMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.92 }));
  const shawlRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 10)), shawlMat);
  shawlRoll.rotation.z = Math.PI * 0.5;
  shawlRoll.rotation.y = 0.3;
  shawlRoll.position.set(-4.52, 0.72, -2.04);
  group.add(shawlRoll);

  // 北坡山顶观星台雕刻石长椅（坐落中景北丘坡顶 x=-0.8, z=-10.8，面朝漫天星河与风车谷！）
  const hillBenchY = getHillHeight(-0.8, -10.8) - 0.06;
  const hillTopBench = createCarvedStoneBench({ withBackrest: true, scale: 0.96 });
  hillTopBench.position.set(-0.8, hillBenchY, -10.8);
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
    // 南草坡东西侧翼干砌低矮田园石垣（衔接风化木栅栏，严避出口与石板步径）
    { x0: -14.8, x1: -9.4, zBase: -2.68, curveAmp: 0.14, onHill: false },
    { x0: 14.2, x1: 18.0, zBase: -2.68, curveAmp: 0.12, onHill: false },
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

  // 南溪岸田园风化牧场木栅栏（保留原坐标段并全面精雕）
  buildWeatheredPastureFence({ x0: -2.8, x1: 2.2, z0: -2.75, z1: -2.75, segs: 4, onHill: false });
  buildWeatheredPastureFence({ x0: 8.2, x1: 13.8, z0: -2.75, z1: -2.75, segs: 4, onHill: false });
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

  // 2.6 风铃木标桩（移至长椅左侧 x: -4.8, z: -2.35，彻底远离主角头顶，杜绝头顶出现 3 条竖线遮挡！）
  const chimePostGroup = new THREE.Group();
  chimePostGroup.position.set(-4.8, 0, -2.35);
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

  // 4.3 创意亮点 ① 装置：牧笛木桩 + 星座铜盘 + 空中星座连线（x: -3.2, z: 0.4）
  const flutePostGroup = new THREE.Group();
  flutePostGroup.position.set(-3.2, 0, 0.4);
  const flutePost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 1.38, 8)), fenceWoodMat);
  flutePost.position.y = 0.69;
  const flutePlaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createConstellationPlaqueTexture(THREE, tracker),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.38,
    roughness: 0.35,
  }));
  const flutePlaque = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.28, 24)),
    flutePlaqueMat
  );
  flutePlaque.position.set(0, 1.15, 0.13);
  // 悬垂白玉木牧笛
  const fluteBodyMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0x86efac),
    emissiveIntensity: 0.35,
    roughness: 0.3,
  }));
  const fluteBody = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.028, 0.024, 0.54, 8)),
    fluteBodyMat
  );
  fluteBody.position.set(0.16, 1.02, 0.04);
  fluteBody.rotation.z = -0.42;
  flutePostGroup.add(flutePost, flutePlaque, fluteBody);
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
    : cloneTexRepeatSafe(THREE, tracker, pbrAshlar?.normalMap, 2, 2);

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

  // 观星石台边缘 3 根雕花铜尖风向丝带标杆
  const ribbonMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  }));
  for (let i = 0; i < 3; i++) {
    const ang = -Math.PI * 0.8 + i * (Math.PI * 0.3);
    const px = Math.cos(ang) * 1.56;
    const pz = Math.sin(ang) * 1.56;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.038, 1.25, 8)), fenceWoodMat);
    pole.position.set(px, 0.74, pz);
    const poleCap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), benchBrassMat);
    poleCap.position.set(px, 1.38, pz);
    const rib = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.68, 0.12, 6, 1)), ribbonMat);
    rib.position.set(px + 0.34, 1.27, pz);
    ridgePlatform.add(pole, poleCap, rib);
    windRibbons.push({ mesh: rib, phase: i * 1.7 });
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

    // 构造叠加阵风后的环境微风摆动
    meadow.group.rotation.z = Math.sin(elapsed * (2.1 + totalWind * 2.4)) * (0.02 + totalWind * 0.055) * 0.42;
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      const sway = 0.02 + totalWind * 0.05;
      tr.group.rotation.z = Math.sin(elapsed * (1.35 + totalWind * 1.8) + i * 1.7) * sway * 0.45;
    }

    // 萤光蒲公英随风摇曳与呼吸亮度
    for (let i = 0; i < starFlowers.length; i++) {
      const sf = starFlowers[i];
      sf.group.rotation.z = Math.sin(elapsed * (2.2 + totalWind * 2.8) + sf.phase + sf.baseX * 0.25) * (0.08 + totalWind * 0.14);
      sf.bulbMat.emissiveIntensity = (0.75 + nightF * 1.15 + herdingFactor * 0.9) * (0.88 + 0.18 * Math.sin(elapsed * 3.1 + sf.phase));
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
    flutePlaqueMat.emissiveIntensity = 0.35 + nightF * 0.45 + herdingFactor * 1.45;
    fluteBodyMat.emissiveIntensity = 0.25 + nightF * 0.35 + herdingFactor * 1.35;
    fluteBody.rotation.z = -0.42 + Math.sin(elapsed * (herdingFactor > 0 ? 8.0 : 2.0)) * (0.04 + herdingFactor * 0.14);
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

      // 柔和淡金/翡翠发光萤尾脉动 & 银河拖尾粒子喷射（收敛常态辉光杜绝纯白过曝！）
      const tailPulse = 0.88 + 0.16 * Math.sin(elapsed * 3.6 + i * 1.2);
      const tailGlow = (0.72 + nightF * 0.46 + herdingFactor * 1.15 + (sh.happyTimer > 0 ? 0.85 : 0)) * tailPulse;
      m.tailAuraMat.emissiveIntensity = tailGlow;
      m.haloMat.opacity = Math.min(0.76, (0.32 + nightF * 0.2 + herdingFactor * 0.24) * tailPulse);
      const haloSc = (m.isLeader ? 1.16 : 0.94) * (1.0 + herdingFactor * 0.36 + (sh.happyTimer > 0 ? 0.28 : 0));
      m.haloSprite.scale.set(haloSc, haloSc, 1);
      m.tailPivot.rotation.y = Math.sin(elapsed * (galaxyHerdingTimer > 0 ? 12 : 4.6) + i) * 0.28;
      if (m.tailLight) {
        m.tailLight.intensity = 1.25 + nightF * 0.65 + herdingFactor * 1.45 + (sh.happyTimer > 0 ? 1.1 : 0);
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
      rb.mesh.rotation.y = Math.sin(elapsed * (3.5 + totalWind * 4.5) + rb.phase) * (0.24 + totalWind * 0.35);
      rb.mesh.rotation.z = updraftFactor * 0.55 + Math.cos(elapsed * 5.0 + rb.phase) * 0.12;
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
 *   - R1: 探测并可逆掩隐原场景 z <= -33 处会遮挡弧幕的平面山体剪影 / 远景占位圆锥（dispose 100% 还原 prevVisible）
 *   - R1/R7: 双层冰蓝/翠青/靛紫流转极光帷幕波带 + 双层星夜雪丘柔雾远脊 + 漫山萤尾星点呼吸粒子（GLSL Points）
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
  const dWind = Math.hypot((hx - 10.0) * 0.17, (wz + 13.6) * 0.23);
  const windmillMound = Math.exp(-dWind * dWind * 0.58) * 1.52;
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

    sizes[i] = isHillFlock ? (6.8 + rng() * 8.6) : (4.8 + rng() * 7.2);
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
      uIntensity: { value: 0.95 },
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
        gl_PointSize = clamp(aSize * uPixelRatio * (38.0 / dist) * (0.86 + 0.22 * vPulse), 2.5, 28.0);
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
  baseOpacity = 0.56,
  tiltX = 0,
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
      uAuroraA: { value: new THREE.Color(0x6ee7b7) },
      uAuroraB: { value: new THREE.Color(0x7dd3fc) },
      uStarGold: { value: new THREE.Color(0xfef08a) },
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
        float edgeY = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.76, vUv.y);

        float spd = 0.75 + uWind * 1.1;
        float w1 = sin(vWorldPos.x * 0.42 + uTime * (0.95 * spd) + vWorldPos.z * 1.4);
        float w2 = cos(vWorldPos.x * 1.15 - uTime * (1.45 * spd) + vWorldPos.z * 2.8);
        float shimmer = 0.5 + 0.3 * w1 + 0.2 * w2;

        // 柔和横向银河与极光丝带倒影（随水波微漾）
        float bandCenter = 0.5 + sin(vUv.x * 6.2831 + uTime * 0.32) * 0.16;
        float auroraBand = exp(-pow((vUv.y - bandCenter) * 3.4, 2.0));
        float sparkles = pow(max(0.0, sin(vWorldPos.x * 3.4 + uTime * 2.1) * cos(vWorldPos.z * 5.2 - uTime * 1.7)), 6.0);

        vec3 col = mix(uAuroraB, uAuroraA, 0.5 + 0.5 * sin(vUv.x * 9.0 + uTime * 0.4));
        col = mix(col, uStarGold, sparkles * 0.65);
        col += vec3(0.75, 0.90, 1.0) * uFlash * 0.4;

        float alpha = (auroraBand * (0.34 + 0.44 * shimmer) + sparkles * 0.42)
                    * edgeX * edgeY * uOpacity * (0.45 + 0.55 * uNight);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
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
   * 1. 可逆掩隐原场景远处与手绘银河弧幕冲突的平面剪影山体 / 占位远山
   *    （严格仅掩隐 z <= -33 的平面 ShapeGeometry 剪影或大型远景圆锥，绝不动风车/草坡/羊群/交互）
   * ========================================================================== */
  const maskedFarMeshes = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || !obj.isMesh || !obj.geometry || !obj.position) continue;
      const gType = obj.geometry.type;
      const isFlatFarMountain = gType === 'ShapeGeometry' && obj.position.z <= -33.0;
      const isFarPlaceholderCone =
        gType === 'ConeGeometry' &&
        obj.position.z <= -32.0 &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radius >= 10;
      if (isFlatFarMountain || isFarPlaceholderCone) {
        maskedFarMeshes.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景银河极光雪丘弧幕（glow_sheep_hill_far.webp）
   *    几何校核：
   *      - 共享同心弧心 ARC_CENTER_Z = 42.5, z = -43.5 => curveRadius = 86.0
   *      - width = 118, height = 46, y = 12.6 => 覆盖 y ∈ [-10.4, +35.6]
   *      - 在 hero(fov=40°) 与 far(fov=52°, 仰拍) 双镜头下完整包覆天际与苍穹，零裁边零穿模
   *      - 保持清亮通透星夜色调与充足 emissiveIntensity，绝不灰暗发黑
   * ========================================================================== */
  const ARC_CENTER_Z = 42.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 12.6, -43.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/glow_sheep_hill_far.webp',
    fallbackType: 'night',
    width: 118,
    height: 46,
    curveRadius: ARC_CENTER_Z - (-43.5),
    fog: false,
    opacity: 0.99,
    tint: 0xf4faff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.94,
    parallax: 0.14,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 多层次明亮冰蓝 / 翡翠青 / 靛紫极光帷幕波带（2 层同心弧幕 GLSL）
   *    在银河全景前轻盈摇曳流转，强化极北星夜史诗氛围而不喧宾夺主
   * ========================================================================== */
  const auroraBands = [
    createAuroraCurtainBand(THREE, tracker, {
      width: 108,
      height: 17.5,
      arcCenterZ: ARC_CENTER_Z,
      zPos: -39.6,
      yPos: 19.2,
      phase: 0.4,
      colLow: 0x6ee7b7,
      colMid: 0x7dd3fc,
      colHigh: 0x818cf8,
      colRim: 0xfef08a,
      baseOpacity: 0.34,
    }),
    createAuroraCurtainBand(THREE, tracker, {
      width: 102,
      height: 13.8,
      arcCenterZ: ARC_CENTER_Z,
      zPos: -37.4,
      yPos: 14.8,
      phase: 2.35,
      colLow: 0x93c5fd,
      colMid: 0xa7f3d0,
      colHigh: 0xa5b4fc,
      colRim: 0xe0f2fe,
      baseOpacity: 0.28,
    }),
  ];
  for (let i = 0; i < auroraBands.length; i++) {
    group.add(auroraBands[i].mesh);
  }

  /* ==========================================================================
   * 4. 双层星夜雪丘远脊柔雾过渡层（z: -36.2 / -33.8 同心弧幕）
   *    柔和衔接中景 3D 起伏草坡（z = -33 止）与手绘雪丘银河全景，严格压低高度让出漫天银河
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -36.2,
      yPos: 4.9,
      width: 98,
      height: 11.4,
      baseOpacity: 0.34,
      parallaxFactor: 0.22,
      dayHex: 0xbcd8f8,
      duskHex: 0x9d94cc,
      nightHex: 0x5c84c8,
      texOpts: {
        seed: 409,
        baseYRatio: 0.62,
        ridgeAmp: 0.24,
        ridgeColor: '#365896',
        mistColor: '#98caf8',
        snowRimColor: '#e8f6ff',
        mistOpacity: 0.66,
        starGlowDots: true,
        peaks: [
          { u: 0.14, w: 0.14, h: 0.56 },
          { u: 0.36, w: 0.15, h: 0.28 },
          { u: 0.68, w: 0.15, h: 0.52 },
          { u: 0.88, w: 0.13, h: 0.46 },
        ],
      },
    },
    {
      zPos: -33.8,
      yPos: 3.6,
      width: 92,
      height: 8.6,
      baseOpacity: 0.28,
      parallaxFactor: 0.14,
      dayHex: 0xcce4fc,
      duskHex: 0xa99ad0,
      nightHex: 0x4c74b8,
      texOpts: {
        seed: 733,
        baseYRatio: 0.66,
        ridgeAmp: 0.19,
        ridgeColor: '#2c4c86',
        mistColor: '#8ec4f6',
        snowRimColor: '#dff3ff',
        mistOpacity: 0.74,
        starGlowDots: true,
        peaks: [
          { u: 0.20, w: 0.15, h: 0.40 },
          { u: 0.52, w: 0.18, h: 0.20 },
          { u: 0.82, w: 0.14, h: 0.44 },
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

  /* ==========================================================================
   * 5. 漫山萤尾微光粒子群（GLSL Points 柔和呼吸）与星河冰湖/浅溪倒影光带
   * ========================================================================== */
  const hillsideFlock = createHillsideGlowFlockPoints(THREE, tracker, rng, !!isSoftware);
  group.add(hillsideFlock.points);

  // (a) 中景星尘浅溪极光银河倒影叠层（精准贴合原溪水面 y = -0.202, z = -5.1）
  const streamAuroraRefl = createStarReflectionBand(THREE, tracker, {
    width: 46,
    depth: 4.1,
    x: 0,
    y: -0.202,
    z: -5.1,
    baseOpacity: 0.52,
  });
  group.add(streamAuroraRefl.mesh);

  // (b) 远方西侧谷地冰湖星河倒影光带（微倾贴合远谷视线，在 hero 与 far 镜头中闪烁湖面星辉）
  const farIceLakeRefl = createStarReflectionBand(THREE, tracker, {
    width: 34,
    depth: 6.5,
    x: -16.5,
    y: 4.85,
    z: -32.2,
    baseOpacity: 0.42,
    tiltX: 0.14,
  });
  group.add(farIceLakeRefl.mesh);

  // 6. 远坡高空星辉微尘（H.createSunbeamDustMotes，暖金与冰蓝轻柔流转）
  const skyDust = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 56 : 88,
    width: 34,
    height: 11,
    depth: 10,
    colors: [0xfef08a, 0xbae6fd, 0xa7f3d0, 0xe0f2fe],
    size: 22,
    opacity: 0.68,
    speed: 0.24,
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

    // 3. 双层雪丘远脊柔雾动态融合
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.82);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.86);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.35);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.36 + mr.phase);
      mr.mat.opacity = Math.min(0.56, mr.baseOpacity * (0.86 + fog * 0.55 + rain * 0.18) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.12 + mr.phase) * 0.38;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.20 + mr.phase) * 0.06;
    }

    // 4. 漫山萤尾微光粒子柔和呼吸
    const uFlock = hillsideFlock.material.uniforms;
    uFlock.uTime.value = elapsed;
    uFlock.uWind.value = wind;
    uFlock.uIntensity.value = THREE.MathUtils.clamp((0.26 + dusk * 0.58 + night * 0.96) * (1.0 - fog * 0.28), 0.18, 1.18);

    // 5. 星河与冰湖倒影光带微光波纹
    const reflBoost = THREE.MathUtils.clamp(0.32 + dusk * 0.45 + night * 0.85, 0.24, 1.15) * (1.0 - fog * 0.25);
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
 *   - R4: 4 处高反光星河融雪水洼（H.createWetPuddleMirror + 星光倒影微闪 + 主角踏水涟漪）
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
  const dWind = Math.hypot((hx - 10.0) * 0.17, (wz + 13.6) * 0.23);
  const windmillMound = Math.exp(-dWind * dWind * 0.58) * 1.52;
  return Math.max(0.02, baseSlope + undulate + windmillMound);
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

  // 精制材质（全由 tracker.mat 管理）
  const frostStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd9eb,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.74,
    metalness: 0.06,
  }));

  const weatheredRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7388a3,
    bumpMap: bumpAshlar,
    bumpScale: 0.032,
    roughnessMap: roughAshlar,
    roughness: 0.84,
    metalness: 0.05,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    emissive: new THREE.Color(0x284776),
    emissiveIntensity: 0.16,
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.36,
    clearcoatRoughness: 0.38,
  }));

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

  const runeGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 1.25,
    roughness: 0.22,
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

  // 构建精致弯茎五瓣星光花与柔边叶基（共享几何，极低开销）
  if (starFlowerSites.length > 0) {
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.03, 0.20, 0.01),
      new THREE.Vector3(0.08, 0.42, 0.02),
      new THREE.Vector3(0.11, 0.56, 0.0),
    ]);
    const curvedStemGeo = tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.012, 5, false));
    const leafBladeGeo = tracker.geo(new THREE.ConeGeometry(0.065, 0.30, 4));
    leafBladeGeo.scale(1.0, 1.0, 0.25);
    leafBladeGeo.translate(0, 0.14, 0);

    // 柔润花瓣片几何（5 片向外微绽组成星铃花冠，告别低模圆球）
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.quadraticCurveTo(0.055, 0.06, 0.025, 0.15);
    petalShape.quadraticCurveTo(0, 0.175, -0.025, 0.15);
    petalShape.quadraticCurveTo(-0.055, 0.06, 0, 0);
    const petalGeo = tracker.geo(new THREE.ShapeGeometry(petalShape, 6));
    const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.026, 6, 6));

    const stemLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2f7062,
      emissive: new THREE.Color(0x0c2e2c),
      emissiveIntensity: 0.22,
      roughness: 0.78,
    }));

    // 4 种协调明亮日系星花色系（冰蓝 / 萤青 / 香槟金 / 银薰紫）
    const petalPalette = [0xbae6fd, 0xd9f99d, 0xfef08a, 0xc7d2fe];
    const petalMats = petalPalette.map((hex) => tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fcff,
      emissive: new THREE.Color(hex),
      emissiveIntensity: 1.05,
      roughness: 0.24,
      side: THREE.DoubleSide,
    })));
    const stamenMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 1.55,
      roughness: 0.2,
    }));
    const spriteMats = petalPalette.map((hex) => tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: hex,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));

    for (let i = 0; i < starFlowerSites.length; i++) {
      const site = starFlowerSites[i];
      // 前景区域保持低矮优雅，严防遮挡镜头
      const isFront = site.z > 2.6;
      const sc = isFront ? Math.min(0.76, site.scale * 0.92) : Math.min(1.18, site.scale * 0.96);
      const palIdx = i % petalPalette.length;

      const fg = new THREE.Group();
      fg.position.set(site.x, site.y, site.z);
      fg.rotation.y = (i * 2.17) % (Math.PI * 2);
      fg.scale.setScalar(sc);

      // 3 片辐射展露的星草基叶
      for (let l = 0; l < 3; l++) {
        const la = (l / 3) * Math.PI * 2 + 0.4;
        const lf = new THREE.Mesh(leafBladeGeo, stemLeafMat);
        lf.rotation.set(0.45, la, 0.25);
        fg.add(lf);
      }

      // 主弯花茎与五瓣星花冠
      const stem = new THREE.Mesh(curvedStemGeo, stemLeafMat);
      fg.add(stem);

      const blossom = new THREE.Group();
      blossom.position.set(0.11, 0.56, 0.0);
      blossom.rotation.z = -0.32;
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pt = new THREE.Mesh(petalGeo, petalMats[palIdx]);
        pt.rotation.y = pa;
        pt.rotation.x = 0.82;
        blossom.add(pt);
      }
      const core = new THREE.Mesh(stamenGeo, stamenMat);
      core.position.y = 0.02;
      blossom.add(core);
      fg.add(blossom);

      // 次生细小花蕾茎增加自然丛生感
      const subStem = new THREE.Mesh(curvedStemGeo, stemLeafMat);
      subStem.scale.set(0.68, 0.68, 0.68);
      subStem.rotation.y = 2.4;
      fg.add(subStem);
      const subBud = new THREE.Mesh(stamenGeo, petalMats[palIdx]);
      subBud.position.set(-0.055, 0.38, -0.05);
      subBud.scale.setScalar(1.35);
      fg.add(subBud);

      const halo = new THREE.Sprite(spriteMats[palIdx]);
      halo.position.set(0.11, 0.58, 0);
      halo.scale.set(0.62, 0.62, 1);
      fg.add(halo);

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
   * 【R2】电影级前景框景（严格 z >= fgMinZ = 3.35，零遮挡中央步行区及四机位）
   *   1) 下沿分段北境雪覆矮石栏（呼应阿蓿家的低矮石栅栏，中央 x ∈ [-3.2, +3.4] 留空护 props 视野）
   *   2) 左右前景风动星光草丛与冰蓝霜花簇（H.createLayeredFoliageCluster）
   *   3) 左右上角自然斜探风蚀北境寒松枝桠与银蓝霜花垂藤（hero/near/props/far 均 0 遮挡）
   * ========================================================================== */

  // 2.1 分段北境雪覆矮石栏（InstancedMesh 合批砌石 + 雪冠压顶，高度严格 <= 0.54m）
  const curbSpans = [
    { x0: -15.6, x1: -6.2, z: fgMinZ + 0.52 },
    { x0: -5.4, x1: -3.55, z: fgMinZ + 0.48 },
    { x0: 3.75, x1: 5.65, z: fgMinZ + 0.48 },
    { x0: 6.45, x1: 15.8, z: fgMinZ + 0.52 },
  ];
  const curbBlocks = [];
  const snowCaps = [];
  let curbSeed = 71;
  const nextRand = () => {
    curbSeed = (curbSeed * 1664525 + 1013904223) >>> 0;
    return curbSeed / 4294967296;
  };

  for (let s = 0; s < curbSpans.length; s++) {
    const sp = curbSpans[s];
    const len = sp.x1 - sp.x0;
    const count = Math.max(3, Math.round(len / 0.62));
    const step = len / count;

    // 整段矮石栏贴地接触阴影
    const sh = H.createContactShadowDecal(tracker, {
      w: len + 0.55,
      d: 0.96,
      opacity: 0.40,
      y: 0.011,
      shape: 'rect',
    });
    sh.position.set((sp.x0 + sp.x1) * 0.5, 0.011, sp.z);
    group.add(sh);

    for (let i = 0; i < count; i++) {
      const bx = sp.x0 + (i + 0.5) * step;
      const bz = sp.z + (nextRand() - 0.5) * 0.14;
      const bw = step * (0.86 + nextRand() * 0.18);
      const bh = 0.24 + nextRand() * 0.14;
      const bd = 0.40 + nextRand() * 0.12;
      const ry = (nextRand() - 0.5) * 0.12;
      curbBlocks.push({ x: bx, y: bh * 0.5 - 0.02, z: bz, sx: bw, sy: bh, sz: bd, ry });

      // 上层错缝垒石（两端略高，自然风化轮廓，顶高 <= 0.52m）
      if (i % 2 === 0 || i === 0 || i === count - 1) {
        const uh = 0.14 + nextRand() * 0.08;
        curbBlocks.push({
          x: bx + (nextRand() - 0.5) * 0.06,
          y: bh + uh * 0.45 - 0.03,
          z: bz + (nextRand() - 0.5) * 0.05,
          sx: bw * 0.82,
          sy: uh,
          sz: bd * 0.84,
          ry: ry * 0.7,
        });
        snowCaps.push({
          x: bx,
          y: bh + uh - 0.02,
          z: bz,
          sx: bw * 0.76,
          sy: 0.065,
          sz: bd * 0.78,
          ry,
        });
      } else {
        snowCaps.push({
          x: bx,
          y: bh - 0.01,
          z: bz,
          sx: bw * 0.74,
          sy: 0.055,
          sz: bd * 0.76,
          ry,
        });
      }
    }
  }

  if (curbBlocks.length > 0) {
    const stoneInst = new THREE.InstancedMesh(
      tracker.geo(new THREE.BoxGeometry(1, 1, 1)),
      weatheredRockMat,
      curbBlocks.length
    );
    for (let i = 0; i < curbBlocks.length; i++) {
      const b = curbBlocks[i];
      tmpObj.position.set(b.x, b.y, b.z);
      tmpObj.rotation.set(0, b.ry, 0);
      tmpObj.scale.set(b.sx, b.sy, b.sz);
      tmpObj.updateMatrix();
      stoneInst.setMatrixAt(i, tmpObj.matrix);
    }
    stoneInst.instanceMatrix.needsUpdate = true;
    stoneInst.receiveShadow = true;
    group.add(stoneInst);
  }

  if (snowCaps.length > 0) {
    const capGeo = tracker.geo(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55));
    const capInst = new THREE.InstancedMesh(capGeo, snowCapMat, snowCaps.length);
    for (let i = 0; i < snowCaps.length; i++) {
      const c = snowCaps[i];
      tmpObj.position.set(c.x, c.y, c.z);
      tmpObj.rotation.set(0, c.ry, 0);
      tmpObj.scale.set(c.sx, c.sy * 2.0, c.sz);
      tmpObj.updateMatrix();
      capInst.setMatrixAt(i, tmpObj.matrix);
    }
    capInst.instanceMatrix.needsUpdate = true;
    group.add(capInst);
  }

  // 2.2 前景左右双翼风动星光草丛与银蓝霜花簇（严格让出 near/props 相机锥与中心视野）
  const fgFoliageSpecs = [
    // 左翼近景虚化星花与霜草丛
    { x: -4.55, z: fgMinZ + 0.68, variant: 'flowerbed', style: 'frostBloom', w: 1.55, h: 0.68, d: 1.05, layers: 6, color: 0xdff4ff, seed: 301 },
    { x: -6.45, z: fgMinZ + 1.25, variant: 'bush', style: 'frostBloom', w: 2.05, h: 1.02, d: 1.35, layers: 7, color: 0xcceaff, seed: 302 },
    { x: -8.55, z: fgMinZ + 1.65, variant: 'bush', style: 'wisteria', w: 2.15, h: 1.18, d: 1.40, layers: 7, color: 0xd8ecff, seed: 303 },
    { x: -13.4, z: fgMinZ + 0.95, variant: 'flowerbed', style: 'frostBloom', w: 2.0, h: 0.84, d: 1.25, layers: 6, color: 0xd8f3ff, seed: 304 },
    // 右翼近景虚化星花与霜草丛
    { x: 4.75, z: fgMinZ + 0.70, variant: 'flowerbed', style: 'frostBloom', w: 1.55, h: 0.68, d: 1.05, layers: 6, color: 0xdff4ff, seed: 305 },
    { x: 6.75, z: fgMinZ + 1.28, variant: 'bush', style: 'frostBloom', w: 2.08, h: 1.04, d: 1.35, layers: 7, color: 0xcceaff, seed: 306 },
    { x: 8.85, z: fgMinZ + 1.68, variant: 'bush', style: 'wisteria', w: 2.15, h: 1.18, d: 1.40, layers: 7, color: 0xd8ecff, seed: 307 },
    { x: 13.6, z: fgMinZ + 0.98, variant: 'flowerbed', style: 'frostBloom', w: 2.0, h: 0.84, d: 1.25, layers: 6, color: 0xd8f3ff, seed: 308 },
  ];

  for (let i = 0; i < fgFoliageSpecs.length; i++) {
    const f = fgFoliageSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: f.variant,
      style: f.style,
      width: f.w,
      height: f.h,
      depth: f.d,
      layers: isSoftware ? Math.max(4, f.layers - 2) : f.layers,
      color: f.color,
      swayAmp: 0.055,
      seed: f.seed,
      withShadow: true,
    });
    cluster.position.set(f.x, -0.02, f.z);
    group.add(cluster);
    foliageAnimators.push(cluster);
  }

  // 2.3 左右上角风蚀北境寒松斜探枝桠与银蓝霜花垂藤（严守 4 机位 0 遮挡包络线）
  function addPineOverhangCorner({ rootX, rootY, rootZ, dirSign, reach, seedBase }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.36, 0.22),
      new THREE.Vector3(dirSign * reach * 0.38, 0.08, 0.04),
      new THREE.Vector3(dirSign * reach * 0.74, -0.24, -0.16),
      new THREE.Vector3(dirSign * reach, -0.46, -0.32),
    ]);
    const mainBough = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 12, 0.085, 7, false)),
      pineBarkMat
    );
    pivot.add(mainBough);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.30, 0.06, 0.02),
      new THREE.Vector3(dirSign * reach * 0.62, -0.52, -0.32),
      new THREE.Vector3(dirSign * reach * 0.84, -0.82, -0.46),
    ]);
    const subBough = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.048, 6, false)),
      pineBarkMat
    );
    pivot.add(subBough);

    // 寒松雪针叶簇
    const pineCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.75,
      height: 1.72,
      depth: 1.55,
      layers: isSoftware ? 6 : 8,
      color: 0xe6f4ff,
      swayAmp: 0.052,
      seed: seedBase + 1,
      withShadow: false,
    });
    pineCanopy.position.set(dirSign * reach * 0.78, -0.22, -0.18);
    pivot.add(pineCanopy);
    foliageAnimators.push(pineCanopy);

    // 银蓝星花嫩簇点缀枝梢
    const frostCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 1.95,
      height: 1.28,
      depth: 1.22,
      layers: isSoftware ? 5 : 6,
      color: 0xd8f0ff,
      swayAmp: 0.06,
      seed: seedBase + 2,
      withShadow: false,
    });
    frostCanopy.position.set(dirSign * reach * 0.44, -0.62, -0.38);
    pivot.add(frostCanopy);
    foliageAnimators.push(frostCanopy);

    // 垂落银蓝霜花藤（wisteria 调冰蓝色）
    const frostVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'wisteria',
      width: 1.38,
      height: 2.05,
      depth: 0.44,
      layers: isSoftware ? 4 : 5,
      color: 0xc2e6ff,
      swayAmp: 0.072,
      seed: seedBase + 3,
      withShadow: false,
    });
    frostVine.position.set(dirSign * reach * 0.86, -0.24, -0.30);
    pivot.add(frostVine);
    foliageAnimators.push(frostVine);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上与右上角斜探寒松枝（tip 停于 x = ±5.80, y = 5.88，4 机位零遮挡且轻拂画角）
  addPineOverhangCorner({ rootX: -8.65, rootY: 6.38, rootZ: fgMinZ + 2.30, dirSign: 1, reach: 2.85, seedBase: 411 });
  addPineOverhangCorner({ rootX: 8.65, rootY: 6.38, rootZ: fgMinZ + 2.30, dirSign: -1, reach: 2.85, seedBase: 511 });
  // 漫游东西端延续前景框景
  addPineOverhangCorner({ rootX: -19.4, rootY: 6.10, rootZ: fgMinZ + 2.05, dirSign: 1, reach: 2.65, seedBase: 611 });
  addPineOverhangCorner({ rootX: 19.4, rootY: 6.10, rootZ: fgMinZ + 2.05, dirSign: -1, reach: 2.65, seedBase: 711 });

  /* ==========================================================================
   * 【R3】中景建筑与石构去积木化（严格分布于主中轴之外，100% 释放中央银河视野）
   * ========================================================================== */

  // 3.1 跨溪木拱桥（x = -6.2, z = -5.1）南北石砌桥台与北岸风化哥特星拱门
  const bridgePierGeo = tracker.geo(new THREE.BoxGeometry(2.72, 0.84, 0.92));
  const bridgeCapGeo = tracker.geo(new THREE.BoxGeometry(2.88, 0.14, 1.06));
  [
    { x: -6.2, y: -0.32, z: -2.42 },
    { x: -6.2, y: -0.32, z: -7.78 },
  ].forEach((bp) => {
    const pg = new THREE.Group();
    pg.position.set(bp.x, bp.y, bp.z);
    const body = new THREE.Mesh(bridgePierGeo, weatheredRockMat);
    const cap = new THREE.Mesh(bridgeCapGeo, frostStoneMat);
    cap.position.y = 0.44;
    const snow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.05, 0.92)), snowCapMat);
    snow.position.y = 0.525;
    pg.add(body, cap, snow);
    group.add(pg);
  });

  // 北岸木桥出口处风化哥特星拱门（x = -6.2, z = -8.12，完全位于主中轴左侧，引导视线登星丘）
  const bridgeGateY = sampleHillHeight(-6.2, -8.12) - 0.14;
  const bridgeGothicArch = H.createExtrudedGothicArch(tracker, {
    width: 2.48,
    height: 3.55,
    frameWidth: 0.28,
    depth: 0.36,
    springRatio: 0.60,
    color: 0xd4e2f2,
    accentColor: 0xe8c776,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  bridgeGothicArch.position.set(-6.2, bridgeGateY, -8.12);
  group.add(bridgeGothicArch);
  if (typeof bridgeGothicArch.update === 'function') archAnimators.push(bridgeGothicArch);

  // 3.2 西北坡风化星仪古石框（x = -13.2, z = -8.65，坐落雪松林隙，标志通往北林古道）
  const westShrineY = sampleHillHeight(-13.2, -8.65) - 0.16;
  const westStarArch = H.createExtrudedGothicArch(tracker, {
    width: 1.36,
    height: 2.42,
    frameWidth: 0.20,
    depth: 0.28,
    springRatio: 0.62,
    color: 0xcbd9eb,
    accentColor: 0xe8c776,
    tracery: true,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  westStarArch.position.set(-13.2, westShrineY, -8.65);
  westStarArch.rotation.y = 0.28;
  group.add(westStarArch);
  if (typeof westStarArch.update === 'function') archAnimators.push(westStarArch);

  // 3.3 山脊风车（10.0, plateauTopY, -13.6, scale 0.66, rotY -0.24）门套哥特石拱去方块化
  const millCrestY = sampleHillHeight(10.0, -13.6);
  const millBaseY = millCrestY - 0.32;
  const millDoorArch = H.createExtrudedGothicArch(tracker, {
    width: 0.78,
    height: 1.24,
    frameWidth: 0.13,
    depth: 0.18,
    springRatio: 0.58,
    color: 0xc2d3e6,
    accentColor: 0xe8c776,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  // 原风车木门局部坐标 (0, 0.85, 2.52) × 0.66 = (0, 0.56, 1.66)，旋转 ry = -0.24 精准贴合正立面
  const doorOffsetZ = 1.68;
  millDoorArch.position.set(
    10.0 - Math.sin(0.24) * doorOffsetZ,
    millBaseY + 0.04,
    -13.6 + Math.cos(0.24) * doorOffsetZ
  );
  millDoorArch.rotation.y = -0.24;
  group.add(millDoorArch);
  if (typeof millDoorArch.update === 'function') archAnimators.push(millDoorArch);

  // 3.4 迎风圆石台（5.5, 0, -0.6）北弧低矮冰霜雕石压顶与 4 根符文界桩（高度 <= 0.62m，零挡天空）
  const daisTrimGroup = new THREE.Group();
  daisTrimGroup.position.set(5.5, 0, -0.6);
  const daisArcRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.78, 0.095, 8, 28, Math.PI * 1.16)),
    frostStoneMat
  );
  daisArcRing.rotation.x = Math.PI * 0.5;
  daisArcRing.rotation.z = -Math.PI * 0.08;
  daisArcRing.position.y = 0.22;
  daisTrimGroup.add(daisArcRing);

  const bollardBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.145, 0.52, 6));
  const bollardCapGeo = tracker.geo(new THREE.ConeGeometry(0.135, 0.12, 6));
  const bollardRuneGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));
  [-2.62, -2.02, -1.12, -0.52].forEach((ang) => {
    const bx = Math.cos(ang) * 1.88;
    const bz = Math.sin(ang) * 1.88;
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const body = new THREE.Mesh(bollardBodyGeo, frostStoneMat);
    body.position.y = 0.26;
    const cap = new THREE.Mesh(bollardCapGeo, snowCapMat);
    cap.position.y = 0.58;
    const rune = new THREE.Mesh(bollardRuneGeo, runeGlowMat);
    rune.position.set(0, 0.36, 0.12);
    bg.rotation.y = -ang + Math.PI * 0.5;
    bg.add(body, cap, rune);
    daisTrimGroup.add(bg);
  });
  group.add(daisTrimGroup);

  // 3.5 风动北境蓝银纹章帷旗（H.createDrapedFabricBanner，4 面分布于风车台、桥门与北风堡径）
  const bannerPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.052, 3.35, 8));
  const bannerBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.19, 0.24, 8));
  const bannerTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));

  const bannerSpecs = [
    // 山脊风车石坡台左右翼蓝银纹章旗
    { x: 7.45, y: sampleHillHeight(7.45, -12.45) - 0.14, z: -12.45, ry: -0.18, w: 0.74, h: 2.05, p: '#1658eb', a: '#e8c776', emblem: 'crystal' },
    { x: 12.55, y: sampleHillHeight(12.55, -12.75) - 0.14, z: -12.75, ry: -0.30, w: 0.74, h: 2.05, p: '#1e40af', a: '#e8c776', emblem: 'crest' },
    // 跨溪木桥北岸星拱门左侧迎风旗
    { x: -8.08, y: sampleHillHeight(-8.08, -7.88) - 0.14, z: -7.88, ry: 0.16, w: 0.64, h: 1.82, p: '#1658eb', a: '#bae6fd', emblem: 'crystal' },
    // 东侧北风堡方向古路牌旁迎风旗（坐落坡缘 z = -2.25，绝不挡行道）
    { x: 17.55, y: 0, z: -2.25, ry: -0.26, w: 0.62, h: 1.78, p: '#1d4ed8', a: '#fde68a', emblem: 'fleur' },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(bs.x, bs.y, bs.z);
    pg.rotation.y = bs.ry;

    const pole = new THREE.Mesh(bannerPoleGeo, ironMat);
    pole.position.y = 1.66;
    const base = new THREE.Mesh(bannerBaseGeo, frostStoneMat);
    base.position.y = 0.12;
    const tip = new THREE.Mesh(bannerTipGeo, goldMat);
    tip.position.y = 3.40;
    pg.add(pole, base, tip);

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
    banner.position.set(0, 3.12, 0.10);
    pg.add(banner);
    group.add(pg);
    bannerAnimators.push({ banner, phase: i * 1.35 });
  }

  /* ==========================================================================
   * 【R4】地坪星河融雪水镜扎根（4 处高反光有机积水镜面 + 全面接触阴影去悬浮）
   * ========================================================================== */

  // 4.1 4 处避开出口、石板路、石台与核心小景的高反光星镜水洼
  const puddleSpecs = [
    // 中央星河水镜（介于观象架 -1.25 与野营铁壶 +2.75 之间，hero 与 props 镜头皆清澈映星！）
    { x: 0.78, z: -1.78, rx: 1.18, rz: 0.58, col: 0x7dd3fc, baseOp: 0.74, seed: 19 },
    // 东溪岸极光水镜（介于迎风石台 5.5 与绞盘 11.2 之间）
    { x: 8.45, z: -1.72, rx: 1.42, rz: 0.68, col: 0x93c5fd, baseOp: 0.72, seed: 31 },
    // 西草甸星露水洼（澄岚出口东侧）
    { x: -10.15, z: 1.52, rx: 1.38, rz: 0.72, col: 0xa5b4fc, baseOp: 0.68, seed: 47 },
    // 东草甸融雪水洼（迎风石台东南侧）
    { x: 9.15, z: 1.56, rx: 1.48, rz: 0.74, col: 0xbae6fd, baseOp: 0.70, seed: 61 },
  ];

  const glintGeo = tracker.geo(new THREE.CircleGeometry(0.55, 16));
  glintGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: ps.baseOp,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.024,
    });
    puddle.position.set(ps.x, 0, ps.z);
    group.add(puddle);

    // 水洼中央星辉反光微晕（令星夜水镜呈现倒映银河的柔光）
    const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: ps.col,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(ps.x, 0.029, ps.z);
    glint.scale.set(ps.rx * 1.45, 1, ps.rz * 1.45);
    group.add(glint);

    puddleEntries.push({
      puddle,
      glintMat,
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
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0b1526,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const gY = 0.011;
  // 4 盏南岸古朴石灯笼
  [[-18.4, 0.85], [-7.75, -2.55], [-4.65, -2.55], [13.4, -2.6]].forEach(([lx, lz]) => {
    addShadow(lx, gY, lz, 1.24, 1.24, 0.42, 'oval');
  });
  // 牧羊人旧长椅 & 风铃木标桩 & 霁馆竹灯标桩 & 北风堡路牌
  addShadow(-5.0, gY, -2.05, 2.45, 1.15, 0.42, 'rect');
  addShadow(-4.8, gY, -2.35, 0.96, 0.96, 0.38, 'oval');
  addShadow(-16.1, gY, -2.55, 0.92, 0.92, 0.38, 'oval');
  addShadow(18.1, gY, -1.4, 1.05, 1.05, 0.38, 'oval');
  addShadow(17.55, gY, -2.25, 0.92, 0.92, 0.38, 'oval');
  // 牧笛木桩 & 迎风圆石台 & 风车绞盘 & 发光鹅卵石堆
  addShadow(-3.2, gY, 0.4, 1.15, 1.15, 0.40, 'oval');
  addShadow(5.5, gY, -0.6, 4.25, 4.25, 0.44, 'oval');
  addShadow(11.2, gY, -1.4, 1.55, 1.35, 0.42, 'rect');
  addShadow(-8.2, gY, -1.4, 1.18, 1.05, 0.38, 'oval');
  // 溪岸两段乡村木篱笆条状接触阴影
  addShadow(-0.3, gY, -2.62, 5.4, 0.65, 0.34, 'rect');
  addShadow(11.0, gY, -2.62, 6.0, 0.65, 0.34, 'rect');

  /* ==========================================================================
   * 【R7】中近景漫山萤尾与星溪光尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    // 星尘浅溪上方暖青/香槟金光尘
    {
      x: 0.0, y: 2.35, z: -4.6, rz: -0.10,
      opts: { count: isSoftware ? 46 : 76, width: 16.0, height: 4.4, depth: 4.2, colors: [0xd9f99d, 0xfef08a, 0x7dd3fc, 0xe0f2fe], size: 21, opacity: 0.72, speed: 0.30, seed: 801 },
    },
    // 迎风圆石台与东草坡轻盈风尘
    {
      x: 5.5, y: 2.85, z: -1.1, rz: 0.14,
      opts: { count: isSoftware ? 36 : 56, width: 6.4, height: 4.8, depth: 3.8, colors: [0x7dd3fc, 0xe0f2fe, 0xfef08a, 0xa7f3d0], size: 20, opacity: 0.68, speed: 0.34, seed: 802 },
    },
    // 跨溪木桥与西草坡萤尾星尘
    {
      x: -6.2, y: 2.45, z: -2.9, rz: -0.14,
      opts: { count: isSoftware ? 36 : 56, width: 7.2, height: 4.4, depth: 4.0, colors: [0xd9f99d, 0xbae6fd, 0xfde68a, 0xc7d2fe], size: 20, opacity: 0.68, speed: 0.28, seed: 803 },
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

    // 1. 迎风石台符文界桩随夜色与雷电柔和呼吸
    runeGlowMat.emissiveIntensity = 0.65 + dusk * 0.45 + night * 0.95 + lightning * 0.85
      + Math.sin(elapsed * 2.2) * 0.14;

    // 2. 前景风动星光草丛、银蓝霜花藤与寒松斜探枝桠柔和摇曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.014 + wind * 0.032;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.1 + wind * 1.35) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.82 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 精雕五瓣星光花簇随风轻摆与星夜呼吸
    const flowerSway = 0.06 + wind * 0.12;
    const flowerGlow = 0.52 + dusk * 0.45 + night * 0.72;
    for (let i = 0; i < refinedFlowers.length; i++) {
      const rf = refinedFlowers[i];
      rf.group.rotation.z = Math.sin(elapsed * (2.0 + wind * 2.4) + rf.phase + rf.baseX * 0.22) * flowerSway;
    }
    if (refinedFlowers.petalMats) {
      for (let i = 0; i < refinedFlowers.petalMats.length; i++) {
        const pulse = 0.88 + 0.14 * Math.sin(elapsed * 2.6 + i * 1.4);
        refinedFlowers.petalMats[i].emissiveIntensity = flowerGlow * pulse;
        refinedFlowers.spriteMats[i].opacity = Math.min(0.65, (0.18 + night * 0.26 + dusk * 0.12) * pulse);
      }
    }

    // 4. 北境蓝银纹章帷旗迎风舒展
    const bannerStrength = 0.48 + wind * 1.55;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 5. 4 处星河融雪水镜联动雨涟漪、星辉反光与主角踏水涟漪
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
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.70 + rain * 0.36 + night * 0.12));
      }
      pe.glintMat.opacity = Math.min(
        0.58,
        (0.16 + night * 0.24 + dusk * 0.10 + lightning * 0.18) * (0.86 + 0.14 * Math.sin(elapsed * 2.4 + pe.phase))
      );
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
 * 手绘「萤尾羊迁徙星图」观测板 CanvasTexture（安全兜底 typeof document !== 'undefined'，由 tracker.tex 管理）
 */
function createSheepMigrationChartTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 1. 深邃星夜靛蓝羊皮纸星图底色（通透明亮星蓝，不发暗灰）
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0.0, '#132752');
  bg.addColorStop(0.52, '#1a366b');
  bg.addColorStop(1.0, '#122449');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 柔和银河斜带晕染
  ctx.save();
  ctx.translate(192, 224);
  ctx.rotate(-0.42);
  const mw = ctx.createRadialGradient(0, 0, 12, 0, 0, 195);
  mw.addColorStop(0.0, 'rgba(186, 230, 253, 0.32)');
  mw.addColorStop(0.45, 'rgba(110, 231, 183, 0.16)');
  mw.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
  ctx.scale(1.35, 0.45);
  ctx.fillStyle = mw;
  ctx.beginPath();
  ctx.arc(0, 0, 195, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. 香槟金双线装饰框与星图经纬环
  ctx.strokeStyle = '#e8c776';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 356, 484);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, 336, 464);

  const cx = 192;
  const cy = 236;
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.34)';
  ctx.lineWidth = 1.4;
  [126, 94, 58].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
    ctx.lineTo(cx + Math.cos(a) * 130, cy + Math.sin(a) * 130);
    ctx.stroke();
  }

  // 3. 萤尾羊 8 字迁徙星轨与 8 颗萤光主星节点
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const px = cx + Math.sin(a) * 102;
    const py = cy + Math.sin(a * 2) * 44;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = cx + Math.sin(a) * 102;
    const sy = cy + Math.sin(a * 2) * 44;
    const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, 11);
    sg.addColorStop(0.0, '#ffffff');
    sg.addColorStop(0.42, i === 0 ? '#7dd3fc' : '#d9f99d');
    sg.addColorStop(1.0, 'rgba(167, 243, 208, 0.0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. 顶部手写星图标题与底部风向注记
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 24px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('萤尾羊迁徙星图', 192, 58);

  ctx.fillStyle = '#93c5fd';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText('— SPRING NIGHT CELESTIAL FIELD LOG —', 192, 84);

  // 底部淡米色羊皮纸折角批注贴条（呼应原著阿蓿扣圈门彩蛋）
  ctx.save();
  ctx.translate(192, 426);
  ctx.rotate(-0.025);
  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(-138, -42, 276, 84);
  ctx.strokeStyle = '#d4b46c';
  ctx.lineWidth = 2;
  ctx.strokeRect(-138, -42, 276, 84);

  // 简易可爱小羊头墨水速写
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(-100, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(-106, -2, 2.2, 0, Math.PI * 2);
  ctx.arc(-94, -2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#86efac';
  ctx.beginPath();
  ctx.arc(-78, 8, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 15px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('夜游观测备忘 · 澄岚北坡', -64, -14);
  ctx.fillStyle = '#475569';
  ctx.font = '13px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('• 梦中贪食者尾光倍增', -64, 8);
  ctx.fillStyle = '#1658eb';
  ctx.fillText('• 注：圈门务必反复推三下', -64, 28);
  ctx.restore();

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
    color: 0x262c38,
    bumpMap: ironBump,
    bumpScale: 0.020,
    roughness: 0.56,
    metalness: 0.72,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe5c16b,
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
    color: 0xeef3fa,
    roughness: 0.86,
    metalness: 0.02,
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

  /* ==========================================================================
   * 【R5 视觉焦点 ①】野营铁壶暖灯与热茶小景（x: +2.75, z: -2.02, rotY: -0.24）
   *   避开主步径、领头羊(0.65,1.15)与迎风石台(5.5,-0.6)，与中央水洼错开 1.97m
   * ========================================================================== */
  const campGroup = new THREE.Group();
  campGroup.name = 'glow_sheep_camp_kettle_vignette';
  campGroup.position.set(2.75, 0, -2.02);
  campGroup.rotation.y = -0.24;
  group.add(campGroup);

  // 整体营地接地接触阴影
  campGroup.add(H.createContactShadowDecal(tracker, { w: 2.55, d: 1.95, opacity: 0.44 }));

  // 1.1 石砌炭火灶环 + 柔化多瓣暖橙余烬炉火（严禁硬圆锥火焰、严禁 PointLight！）
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(0.08, 0, 0.04);
  campGroup.add(hearthGroup);

  // 焦炭灰床底座
  const ashBed = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.05, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x262124, roughness: 0.96 }))
  );
  ashBed.position.y = 0.025;
  hearthGroup.add(ashBed);

  // 10 颗圆润溪岸玄武岩围石（自然错落环抱火灶）
  const rockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.115, 1));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.12;
    const r = 0.44 + (i % 2) * 0.035;
    const st = new THREE.Mesh(rockGeo, hearthStoneMat);
    st.position.set(Math.cos(a) * r, 0.075, Math.sin(a) * r);
    st.scale.set(1.22, 0.72 + (i % 3) * 0.10, 0.96);
    st.rotation.y = a + 0.4;
    hearthGroup.add(st);
  }

  // 交叉炭木与温润余烬块
  const emberLogMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2419,
    emissive: new THREE.Color(0xc2410c),
    emissiveIntensity: 0.85,
    roughness: 0.86,
  }));
  const logGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.052, 0.56, 8));
  for (let i = 0; i < 4; i++) {
    const lg = new THREE.Mesh(logGeo, emberLogMat);
    const a = (i / 4) * Math.PI + 0.35;
    lg.position.set(Math.cos(a) * 0.04, 0.09 + (i % 2) * 0.03, Math.sin(a) * 0.04);
    lg.rotation.set(Math.PI * 0.44, a, 0.16 * (i % 2 === 0 ? 1 : -1));
    hearthGroup.add(lg);
  }

  const coalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: new THREE.Color(0xff7a1a),
    emissiveIntensity: 1.75,
    roughness: 0.38,
  }));
  const coalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.068, 0));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const cr = i === 0 ? 0.02 : (0.12 + (i % 2) * 0.07);
    const coal = new THREE.Mesh(coalGeo, coalMat);
    coal.position.set(Math.cos(a) * cr, 0.07, Math.sin(a) * cr);
    coal.scale.set(1.15, 0.62, 0.95);
    hearthGroup.add(coal);
  }

  // 柔化多瓣发光炉火（交叉柔边暖橙/蜜金花瓣火舌 + 暖金光晕碟片，彻底告别生硬圆锥）
  const flamePetalMats = [0xff8c2b, 0xffb84d, 0xffe494].map((hex, idx) => tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: hex,
    transparent: true,
    opacity: 0.72 - idx * 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  const hearthFlames = [];
  for (let i = 0; i < 5; i++) {
    const mat = flamePetalMats[i % flamePetalMats.length];
    const sp = new THREE.Sprite(mat);
    const ox = (i - 2) * 0.055;
    const oz = ((i % 2) - 0.5) * 0.07;
    const baseY = 0.20 + (i % 3) * 0.05;
    sp.position.set(ox, baseY, oz);
    sp.scale.set(0.28 - (i % 2) * 0.04, 0.42 + (i % 3) * 0.08, 1);
    hearthGroup.add(sp);
    hearthFlames.push({ sprite: sp, baseX: ox, baseY, phase: i * 1.45, idx: i });
  }

  // 炉火地面暖橙反光池（零 PointLight 开销）
  const hearthPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffa84c,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthPool = new THREE.Mesh(poolGeo, hearthPoolMat);
  hearthPool.position.set(0, 0.018, 0);
  hearthPool.scale.set(1.38, 1, 1.38);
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

  // 1.3 营地右侧车床雕花提灯柱（H.createCarvedLanternPost，严格 withLight: false 守预算！）
  const campLantern = H.createCarvedLanternPost(tracker, {
    height: 2.32,
    style: 'curved',
    color: 0xffc86b,
    ironColor: 0x1e2636,
    goldTrim: true,
    withLight: false,
    withShadow: true,
    scale: 0.96,
  });
  campLantern.position.set(0.92, 0, -0.14);
  campLantern.rotation.y = Math.PI - 0.32;
  campGroup.add(campLantern);

  const campLanternPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffcf7a,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const campLanternPool = new THREE.Mesh(poolGeo, campLanternPoolMat);
  campLanternPool.position.set(0.54, 0.015, 0.04);
  campGroup.add(campLanternPool);
  carvedLanterns.push({ post: campLantern, poolMat: campLanternPoolMat, phase: 0.4, tag: 'camp' });

  // 1.4 营地左侧木茶箱矮几 + 雪瓷双人热茶具（H.createTeaServiceSet）+ 裹毡观测旧书堆（H.createDetailedBookstack）
  const teaCrateGroup = new THREE.Group();
  teaCrateGroup.position.set(-0.82, 0, 0.20);
  teaCrateGroup.rotation.y = 0.22;
  const crateBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.42, 0.56)), walnutMat);
  crateBase.position.y = 0.21;
  crateBase.castShadow = true;
  crateBase.receiveShadow = true;
  const crateTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.045, 0.62)), cedarMat);
  crateTop.position.y = 0.44;
  const crateStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.032, 0.58)), brassMat);
  crateStrap.position.y = 0.12;
  teaCrateGroup.add(
    crateBase,
    crateTop,
    crateStrap,
    H.createContactShadowDecal(tracker, { w: 1.04, d: 0.84, opacity: 0.42, shape: 'rect' })
  );
  campGroup.add(teaCrateGroup);

  const campTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.82,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  campTeaSet.position.set(-0.82, 0.464, 0.20);
  campTeaSet.rotation.y = 0.28;
  campGroup.add(campTeaSet);

  // 裹毛毡旅行木墩 + 翻开的观测笔记本堆
  const journalMatGroup = new THREE.Group();
  journalMatGroup.position.set(-0.76, 0, -0.34);
  journalMatGroup.rotation.y = -0.18;
  const stump = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.32, 0.30, 12)), walnutMat);
  stump.position.y = 0.15;
  const feltBlanket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.33, 0.035, 14)), feltBlueMat);
  feltBlanket.position.y = 0.31;
  const blanketTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.322, 0.008, 6, 18)), brassMat);
  blanketTrim.rotation.x = Math.PI * 0.5;
  blanketTrim.position.y = 0.315;
  journalMatGroup.add(
    stump,
    feltBlanket,
    blanketTrim,
    H.createContactShadowDecal(tracker, { w: 0.82, d: 0.82, opacity: 0.38 })
  );
  campGroup.add(journalMatGroup);

  const campBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.72,
    seed: 29,
    withShadow: true,
  });
  campBooks.position.set(-0.78, 0.33, -0.34);
  campBooks.rotation.y = -0.10;
  campGroup.add(campBooks);

  // 火堆旁卷起的北境乳白羊毛毡垫（坐歇看星细节）
  const rolledMat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.095, 0.54, 12)), feltCreamMat);
  rolledMat.rotation.z = Math.PI * 0.5;
  rolledMat.rotation.y = 0.42;
  rolledMat.position.set(0.62, 0.095, 0.44);
  const matTieL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.010, 6, 14)), brassMat);
  matTieL.position.set(0.46, 0.095, 0.50);
  matTieL.rotation.y = Math.PI * 0.5 + 0.42;
  const matTieR = matTieL.clone();
  matTieR.position.set(0.76, 0.095, 0.38);
  campGroup.add(rolledMat, matTieL, matTieR);

  /* ==========================================================================
   * 【R5 视觉焦点 ②】星河观象木架与手绘星图画框（x: -1.25, z: -2.08, rotY: +0.20）
   *   紧凑低矮（顶高 1.72m，严守中轴星空视野 0 遮挡），正对 hero 与 props 双机位
   * ========================================================================== */
  const obsGroup = new THREE.Group();
  obsGroup.name = 'glow_sheep_observatory_vignette';
  obsGroup.position.set(-1.25, 0, -2.08);
  obsGroup.rotation.y = 0.20;
  group.add(obsGroup);

  obsGroup.add(H.createContactShadowDecal(tracker, { w: 2.55, d: 1.38, opacity: 0.44, shape: 'rect' }));

  // 2.1 胡桃木观象双展画架（左挂极光星夜油画，右嵌手绘「萤尾羊迁徙星图」观测板）
  const easelGroup = new THREE.Group();
  obsGroup.add(easelGroup);

  [-0.96, 0.96].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.16, 0.28)), porcelainMat);
    plinth.position.set(px, 0.08, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 1.56, 0.10)), walnutMat);
    post.position.set(px, 0.88, 0);
    post.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), brassMat);
    cap.position.set(px, 1.70, 0);
    // 后斜撑稳固展架
    const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 1.05, 0.065)), walnutMat);
    strut.position.set(px, 0.46, -0.26);
    strut.rotation.x = 0.48;
    easelGroup.add(plinth, post, cap, strut);
  });

  const backBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 1.02, 0.075)), walnutMat);
  backBoard.position.set(0, 1.06, 0);
  backBoard.castShadow = true;
  const trayLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.02, 0.065, 0.20)), cedarMat);
  trayLedge.position.set(0, 0.52, 0.06);
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 0.085, 0.18)), walnutMat);
  topRail.position.set(0, 1.62, 0);
  const topBrassStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.025, 0.19)), brassMat);
  topBrassStrip.position.set(0, 1.67, 0);
  easelGroup.add(backBoard, trayLedge, topRail, topBrassStrip);

  // 左侧：H.createOrnateFramePainting 定制极光星河风景油画（带暖金画廊顶灯条，withPointLight: false）
  const auroraPainting = H.createOrnateFramePainting(tracker, {
    width: 1.02,
    height: 0.80,
    frameWidth: 0.072,
    subject: 'starry',
    seed: 17,
    frameColor: 0xe2be68,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  auroraPainting.position.set(-0.36, 1.06, 0.05);
  easelGroup.add(auroraPainting);

  // 右侧：CanvasTexture 手绘「萤尾羊迁徙星图」观测板
  const chartTex = createSheepMigrationChartTex(THREE, tracker);
  const chartFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.84, 0.04)), brassMat);
  chartFrame.position.set(0.54, 1.06, 0.052);
  const chartPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.60, 0.78)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: chartTex,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.16,
      roughness: 0.56,
      metalness: 0.04,
    }))
  );
  chartPlane.position.set(0.54, 1.06, 0.076);
  easelGroup.add(chartFrame, chartPlane);

  // 2.2 观象木架右侧：黄铜三脚架折射望远镜（微微仰望银河）
  const scopeGroup = new THREE.Group();
  scopeGroup.position.set(1.16, 0, 0.16);
  scopeGroup.rotation.y = -0.35;
  obsGroup.add(scopeGroup);

  scopeGroup.add(H.createContactShadowDecal(tracker, { w: 0.82, d: 0.82, opacity: 0.36 }));

  const tripLegGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.022, 1.12, 7));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const leg = new THREE.Mesh(tripLegGeo, walnutMat);
    leg.position.set(Math.cos(a) * 0.18, 0.52, Math.sin(a) * 0.18);
    leg.lookAt(0, 1.04, 0);
    leg.rotateX(Math.PI * 0.5);
    scopeGroup.add(leg);
  }
  const mountHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.064, 0.12, 10)), brassMat);
  mountHub.position.y = 1.04;
  scopeGroup.add(mountHub);

  // 仰望星空的黄铜折射望远镜镜筒（LatheGeometry 阶梯铜筒 + 冰蓝物镜 + 寻星镜）
  const scopeHead = new THREE.Group();
  scopeHead.position.set(0, 1.12, 0);
  scopeHead.rotation.x = 0.44; // 优雅仰望星夜银河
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

  scopeHead.add(scopeTube, leatherGrip, frontLens, finderTube);

  // 2.3 观象架左侧：矮木仪架 + 旋转黄铜星盘仪与阿蓿小铜铃 + 暖光雕花提灯柱（withLight: false）
  const astrolabeStand = new THREE.Group();
  astrolabeStand.position.set(-1.14, 0, 0.18);
  obsGroup.add(astrolabeStand);

  const standCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.20, 0.68, 8)), walnutMat);
  standCol.position.y = 0.34;
  const standTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.05, 14)), cedarMat);
  standTop.position.y = 0.70;
  astrolabeStand.add(
    standCol,
    standTop,
    H.createContactShadowDecal(tracker, { w: 0.68, d: 0.68, opacity: 0.36 })
  );

  // 旋转三环黄铜星盘仪
  const astrolabePivot = new THREE.Group();
  astrolabePivot.position.set(0, 0.96, 0);
  const astBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.10, 0.08, 10)), brassMat);
  astBase.position.y = -0.20;
  const astroRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.010, 8, 24)), brassMat);
  const astroRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.009, 8, 22)), copperMat);
  astroRingB.rotation.y = Math.PI * 0.5;
  const astroRingC = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.008, 8, 20)), brassMat);
  astroRingC.rotation.x = Math.PI * 0.35;
  const astroStarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 1.45,
    roughness: 0.18,
  }));
  const astroCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), astroStarMat);
  astrolabePivot.add(astBase, astroRingA, astroRingB, astroRingC, astroCore);
  astrolabeStand.add(astrolabePivot);

  // 仪架台边放着一只铜色牧羊小手铃（呼应原著阿蓿的铜铃铛）
  const handBell = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.068, 10)), brassMat);
  handBell.position.set(0.14, 0.755, 0.10);
  const bellHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.010, 0.065, 6)), walnutMat);
  bellHandle.position.set(0.14, 0.815, 0.10);
  astrolabeStand.add(handBell, bellHandle);

  // 观象架外侧车床雕花提灯柱（withLight: false 守预算）
  const obsLantern = H.createCarvedLanternPost(tracker, {
    height: 2.26,
    style: 'curved',
    color: 0xffd27d,
    ironColor: 0x1e2636,
    goldTrim: true,
    withLight: false,
    withShadow: true,
    scale: 0.94,
  });
  obsLantern.position.set(-1.38, 0, -0.22);
  obsLantern.rotation.y = 0.38;
  obsGroup.add(obsLantern);

  const obsLanternPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffd78a,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const obsLanternPool = new THREE.Mesh(poolGeo, obsLanternPoolMat);
  obsLanternPool.position.set(-0.92, 0.015, 0.02);
  obsGroup.add(obsLanternPool);
  carvedLanterns.push({ post: obsLantern, poolMat: obsLanternPoolMat, phase: 2.1, tag: 'chart' });

  /* ==========================================================================
   * 【R6】次级微细节与风动生机
   *   1) 星光草丛与冰蓝花簇（H.createLayeredFoliageCluster）点缀营地、观象架、长椅与桥头
   *   2) 3 面风动北境毛毡营地小旗（H.createDrapedFabricBanner，低矮不挡视野）
   *   3) 自然地表散落微细节（H.createGroundScatterCluster：星蓝落瓣/碎雪砾/观测草图/枯叶苔藓）
   * ========================================================================== */

  // 6.1 柔和星光草丛与冰蓝花簇
  const midFoliageSpecs = [
    { x: 3.92, z: -2.28, variant: 'flowerbed', style: 'frostBloom', w: 1.25, h: 0.56, d: 0.85, layers: 5, color: 0xdff4ff, seed: 121 },
    { x: -2.55, z: -2.35, variant: 'flowerbed', style: 'wisteria', w: 1.18, h: 0.54, d: 0.78, layers: 5, color: 0xd8ecff, seed: 122 },
    { x: -5.95, z: -2.26, variant: 'flowerbed', style: 'frostBloom', w: 1.15, h: 0.52, d: 0.72, layers: 5, color: 0xd8f3ff, seed: 123 },
    { x: -7.55, z: -2.22, variant: 'bush', style: 'frostBloom', w: 1.32, h: 0.68, d: 0.92, layers: 5, color: 0xd0edff, seed: 124 },
    { x: 13.85, z: -2.28, variant: 'bush', style: 'frostBloom', w: 1.48, h: 0.76, d: 1.02, layers: 6, color: 0xd8f2ff, seed: 125 },
  ];
  for (let i = 0; i < midFoliageSpecs.length; i++) {
    const mf = midFoliageSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: mf.variant,
      style: mf.style,
      width: mf.w,
      height: mf.h,
      depth: mf.d,
      layers: isSoftware ? Math.max(4, mf.layers - 1) : mf.layers,
      color: mf.color,
      swayAmp: 0.048,
      seed: mf.seed,
      withShadow: true,
    });
    cluster.position.set(mf.x, 0, mf.z);
    group.add(cluster);
    foliageItems.push(cluster);
  }

  // 6.2 3 面低矮风动北境毛毡营地小旗（高 1.48m，点缀营地、观象架与东坡边界）
  const stakeGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, 1.48, 7));
  const stakeFinialGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  [
    { x: 4.02, z: -2.18, ry: -0.25, p: '#1658eb', a: '#fde68a', emblem: 'crystal' },
    { x: -2.68, z: -2.22, ry: 0.24, p: '#1e40af', a: '#bae6fd', emblem: 'fleur' },
    { x: 13.72, z: -2.02, ry: -0.32, p: '#2563eb', a: '#fde68a', emblem: 'crest' },
  ].forEach((ps, idx) => {
    const sg = new THREE.Group();
    sg.position.set(ps.x, 0, ps.z);
    sg.rotation.y = ps.ry;
    const pole = new THREE.Mesh(stakeGeo, walnutMat);
    pole.position.y = 0.74;
    const finial = new THREE.Mesh(stakeFinialGeo, brassMat);
    finial.position.y = 1.50;
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.40,
      height: 0.86,
      primaryColor: ps.p,
      accentColor: ps.a,
      emblem: ps.emblem,
      swallowtail: true,
      fringe: false,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(0, 1.38, 0.06);
    sg.add(
      pole,
      finial,
      banner,
      H.createContactShadowDecal(tracker, { w: 0.56, d: 0.56, opacity: 0.34 })
    );
    group.add(sg);
    pennantBanners.push({ banner, phase: idx * 1.45 });
  });

  // 6.3 自然地表散落微细节（星蓝落瓣 / 碎雪砾 / 观测草图羊皮纸 / 霜草苔藓与枯枝叶）
  const scatterSpecs = [
    // 星蓝落瓣散落于营地、观象架与长椅周围
    { x: 2.65, z: -1.48, opts: { type: 'petals', count: 22, width: 3.4, depth: 1.6, scale: 0.96, color: 0xdbeafe, seed: 211 } },
    { x: -1.35, z: -1.52, opts: { type: 'petals', count: 20, width: 3.2, depth: 1.5, scale: 0.96, color: 0xe0f2fe, seed: 212 } },
    { x: -5.15, z: -1.58, opts: { type: 'petals', count: 18, radius: 1.75, scale: 0.92, color: 0xc7d2fe, seed: 213 } },
    // 观测草图羊皮纸页（轻落于观象架干燥草缘）
    { x: -0.68, z: -1.62, opts: { type: 'papers', count: 5, radius: 0.78, scale: 0.84, color: 0x1658eb, y: 0.025, seed: 221 } },
    // 溪岸与矮石栏边碎雪砾与鹅卵石
    { x: 0.4, z: -2.46, opts: { type: 'pebbles', count: 26, width: 12.0, depth: 0.44, scale: 0.78, color: 0x8ea4be, seed: 231 } },
    { x: 9.8, z: -2.44, opts: { type: 'pebbles', count: 22, width: 9.2, depth: 0.44, scale: 0.76, color: 0x8ea4be, seed: 232 } },
    { x: -9.5, z: 3.32, opts: { type: 'snow', count: 10, width: 7.5, depth: 0.75, scale: 0.48, color: 0xeaf4ff, seed: 241 } },
    { x: 9.8, z: 3.32, opts: { type: 'snow', count: 10, width: 7.5, depth: 0.75, scale: 0.48, color: 0xeaf4ff, seed: 242 } },
    // 枯松枝落叶与草甸苔藓点缀
    { x: 5.4, z: 2.05, opts: { type: 'leaves', count: 18, width: 6.8, depth: 1.05, scale: 0.82, color: 0xa5c8e8, seed: 251 } },
    { x: -6.4, z: 2.10, opts: { type: 'moss', count: 14, width: 6.2, depth: 0.95, scale: 0.85, color: 0x2d6a5e, seed: 261 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  /* ==========================================================================
   * 【R8】新增 2 处原著第三卷《萤尾羊》轻小说细腻口吻 [E] 微交互
   *   1. glow_camp_kettle @ (2.75, -1.26)  r=1.45 （距领头羊 3.20m、距迎风石台 2.83m）
   *   2. glow_star_chart  @ (-1.15, -1.32) r=1.45 （距牧笛木桩 2.68m、距领头羊 3.06m）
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
    '画框里的夜色笔触很软，银蓝草坡顺着风势起伏。回想刚才伏在羊背上冲上坡顶的那阵风——耳边什么多余的念头都没留下，只剩铃铛声和笑声。',
    '铜星盘在指尖轻轻转过半圈，小铃铛随之低低一响。数羊的任务虽然只给了可怜的一点经验，但今夜这片星海，大概够我记很久了。',
  ];

  function addPropMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interactMarkers.push(mk);
  }
  addPropMarker(2.75, -1.26, 0xffcf7a);
  addPropMarker(-1.15, -1.32, 0x93c5fd);

  const interactables = [
    {
      id: 'glow_camp_kettle',
      label: '拨旺铁壶炭火 · 斟一杯星夜热茶',
      prompt: '按 [E] 掀开野营铸铁壶 · 倒一杯温热的春夜红茶',
      x: 2.75,
      z: -1.26,
      radius: 1.45,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.campBurstTimer = fxState.campBurstTotal;
        playSfx('water');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xffcf7a, intensity: 4.2, x: 2.75, y: 1.25, z: -2.02 });

        const msg = campKettleLines[fxState.campLineIdx % campKettleLines.length];
        fxState.campLineIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'glow_star_chart',
      label: '端详萤尾羊星图 · 借望远镜仰望银河',
      prompt: '按 [E] 细看手绘萤尾羊星图 · 调整黄铜望远镜',
      x: -1.15,
      z: -1.32,
      radius: 1.45,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.chartBurstTimer = fxState.chartBurstTotal;
        playSfx('paper');
        scheduleEvent(0.26, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.0, x: -1.25, y: 1.75, z: -2.08 });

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
  let astrolabeClock = 0;
  // 预分配复用 env 对象，杜绝 update 热循环中 Object.assign 产生每帧垃圾
  const flutterEnv = { windStrength: 0.35 };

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

    // 4. 野营炉火柔化多瓣余烬呼吸 + 铸铁壶轻摆 + 单调时钟飘渺白气
    const hearthLevel = 0.72 + dusk * 0.35 + night * 0.65 + campBoost * 0.85;
    const hearthPulse = 0.90 + 0.10 * Math.sin(elapsed * 6.4) + 0.04 * Math.cos(elapsed * 13.2);
    coalMat.emissiveIntensity = hearthLevel * 1.45 * hearthPulse;
    emberLogMat.emissiveIntensity = hearthLevel * 0.68 * hearthPulse;
    hearthPoolMat.opacity = Math.min(0.68, (0.24 + hearthLevel * 0.18 + rain * 0.08) * hearthPulse);

    for (let i = 0; i < hearthFlames.length; i++) {
      const hf = hearthFlames[i];
      const sway = Math.sin(elapsed * 7.8 + hf.phase) * 0.026;
      const lift = Math.sin(elapsed * 9.6 + hf.phase * 1.4) * 0.035;
      hf.sprite.position.x = hf.baseX + sway + wind * 0.03;
      hf.sprite.position.y = hf.baseY + lift + campBoost * 0.05;
      const sy = (0.38 + (hf.idx % 3) * 0.08) * (0.88 + 0.20 * Math.sin(elapsed * 8.4 + hf.phase)) * (1.0 + campBoost * 0.35);
      hf.sprite.scale.set(0.24 + campBoost * 0.06, sy, 1);
    }
    for (let i = 0; i < flamePetalMats.length; i++) {
      flamePetalMats[i].opacity = Math.min(0.92, (0.52 + night * 0.24 + campBoost * 0.24 - i * 0.06) * hearthPulse);
    }

    // 铁壶随微风和煮沸微颤
    kettlePivot.rotation.z = Math.sin(elapsed * (1.6 + wind * 1.8)) * (0.018 + wind * 0.025);
    kettlePivot.rotation.x = Math.cos(elapsed * 1.3) * 0.012;

    steamClock += safeDt * (1.0 + campBoost * 1.15);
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

    // 5. 茶具热气（复用单调 steamClock）、旧书书签微动、星夜画框顶灯与星盘仪旋转
    campTeaSet.update(steamClock);
    campBooks.update(elapsed);
    auroraPainting.update(elapsed, safeEnv);
    if (auroraPainting.lampMat && chartBoost > 0.02) {
      auroraPainting.lampMat.emissiveIntensity += chartBoost * 1.45;
    }

    astrolabeClock += safeDt * (1.0 + chartBoost * 3.4);
    astroRingA.rotation.y = astrolabeClock * 0.55;
    astroRingB.rotation.x = astrolabeClock * 0.82;
    astroRingC.rotation.z = -astrolabeClock * 1.05;
    astroStarMat.emissiveIntensity = (0.95 + night * 0.65 + chartBoost * 1.15) * (0.90 + 0.10 * Math.sin(elapsed * 3.8));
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

    // 7. 花簇、风动毛毡营地小旗、地表落瓣/纸页与交互地标更新
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const penStrength = 0.45 + wind * 1.5;
    for (let i = 0; i < pennantBanners.length; i++) {
      pennantBanners[i].banner.sway(elapsed + pennantBanners[i].phase, penStrength);
    }

    flutterEnv.windStrength = (campBoost > 0.05 || chartBoost > 0.05) ? Math.max(wind, 0.58) : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    carvedLanterns.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    pennantBanners.length = 0;
    interactMarkers.length = 0;
    hearthFlames.length = 0;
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
