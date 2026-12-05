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

/** 阶段2·自定义 Canvas 纹理 1：春夜星露草甸地面纹理 */
function createStarDewGrassTexture(THREE, tracker) {
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  const rng = makeRng(31091);

  // 夜草底色渐变
  const bg = ctx.createLinearGradient(0, 0, 0, sz);
  bg.addColorStop(0, '#183446');
  bg.addColorStop(0.5, '#1d4148');
  bg.addColorStop(1, '#162f3e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 柔和苔藓与浅青色草斑
  for (let i = 0; i < 90; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 24 + rng() * 52;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const tone = rng() > 0.5 ? 'rgba(46, 108, 96, 0.22)' : 'rgba(28, 60, 96, 0.24)';
    g.addColorStop(0, tone);
    g.addColorStop(1, 'rgba(20, 45, 55, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 细密春草丝笔触
  for (let i = 0; i < 2400; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const h = 5 + rng() * 11;
    const lean = (rng() - 0.5) * 6;
    ctx.strokeStyle = rng() > 0.35
      ? `rgba(${42 + Math.floor(rng() * 34)}, ${105 + Math.floor(rng() * 48)}, ${92 + Math.floor(rng() * 38)}, 0.45)`
      : `rgba(${88 + Math.floor(rng() * 45)}, ${158 + Math.floor(rng() * 55)}, ${146 + Math.floor(rng() * 48)}, 0.32)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + lean, y - h);
    ctx.stroke();
  }

  // 星露微光草尖与零星小碎花点
  for (let i = 0; i < 160; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 1.2 + rng() * 2.2;
    const pick = rng();
    ctx.fillStyle = pick > 0.72
      ? 'rgba(254, 240, 138, 0.52)'
      : pick > 0.36
        ? 'rgba(186, 230, 253, 0.48)'
        : 'rgba(167, 243, 208, 0.5)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 4);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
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
 * 灵魂主角 · 程序化 3D 蓬松「萤尾羊」构建器
 * ============================================================================ */
function createGlowSheep(THREE, tracker, worldTex, {
  scale = 1.0,
  isLeader = false,
  tailHue = 0xbef264,
  coreHue = 0xfef08a,
  woolTint = 0xf8f6f0,
  seed = 1,
} = {}) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // 共享材质（每只羊追踪独立荧光强度，便于领头羊/奔跑时单独呼吸提亮）
  const woolMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: woolTint,
    emissive: new THREE.Color(isLeader ? 0x3b4d66 : 0x26344a),
    emissiveIntensity: isLeader ? 0.34 : 0.24,
    roughness: 0.86,
    metalness: 0.02,
  }));
  const faceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe9d7c6,
    emissive: new THREE.Color(0x2c221b),
    emissiveIntensity: 0.16,
    roughness: 0.72,
  }));
  const hoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a2820,
    roughness: 0.78,
  }));
  const eyeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0f141e,
    roughness: 0.12,
    metalness: 0.2,
  }));
  const glintMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const blushMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf9a8d4,
    transparent: true,
    opacity: 0.45,
  }));

  // 1. 蓬松多球簇羊毛身躯（云朵轮廓，可爱软糯！）
  const woolGeo = tracker.geo(new THREE.SphereGeometry(0.32, 12, 10));
  const puffSpecs = [
    [0.0, 0.56, 0.0, 1.38, 1.12, 1.08],
    [0.24, 0.6, 0.06, 0.96, 0.92, 0.95],
    [-0.24, 0.59, -0.04, 1.02, 0.96, 0.96],
    [0.08, 0.72, -0.05, 0.94, 0.76, 0.9],
    [-0.12, 0.7, 0.08, 0.88, 0.74, 0.88],
    [0.18, 0.52, -0.16, 0.78, 0.76, 0.76],
    [-0.18, 0.52, 0.16, 0.78, 0.76, 0.76],
    [0.34, 0.58, 0.0, 0.72, 0.72, 0.74],
    [-0.36, 0.62, 0.0, 0.76, 0.74, 0.74],
  ];
  for (let i = 0; i < puffSpecs.length; i++) {
    const [px, py, pz, sx, sy, sz] = puffSpecs[i];
    const puff = new THREE.Mesh(woolGeo, woolMat);
    puff.position.set(px, py, pz);
    puff.scale.set(sx, sy, sz);
    puff.castShadow = true;
    bodyPivot.add(puff);
  }

  // 2. 独立头颈组（支持好奇偏头、低头吃草、仰望星空）
  const headPivot = new THREE.Group();
  headPivot.position.set(0.46, 0.68, 0);
  bodyPivot.add(headPivot);

  const headMesh = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 12, 10)), faceMat);
  headMesh.scale.set(1.18, 0.96, 0.92);
  headMesh.position.set(0.11, 0.02, 0);
  headPivot.add(headMesh);

  // 头顶蓬松卷毛刘海
  const forelock = new THREE.Mesh(woolGeo, woolMat);
  forelock.position.set(0.06, 0.17, 0);
  forelock.scale.set(0.56, 0.42, 0.56);
  headPivot.add(forelock);

  // 一对柔美舒展、带暖粉内耳廓的可晃动垂耳
  const earGeo = tracker.geo(new THREE.SphereGeometry(0.118, 10, 8));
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

  // 乌黑豆眼 + 白色星眸高光 + 淡粉腮红
  const eyeGeo = tracker.geo(new THREE.SphereGeometry(0.038, 8, 8));
  const glintGeo = tracker.geo(new THREE.SphereGeometry(0.014, 6, 6));
  const blushGeo = tracker.geo(new THREE.CircleGeometry(0.036, 10));
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0.28, 0.06, side * 0.115);
    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(0.312, 0.075, side * 0.125);
    const blush = new THREE.Mesh(blushGeo, blushMat);
    blush.position.set(0.27, -0.015, side * 0.135);
    blush.rotation.y = side > 0 ? 0.5 : Math.PI - 0.5;
    headPivot.add(eye, glint, blush);
  });

  // 粉嫩小鼻尖
  const nose = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.032, 8, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xec9ca8, roughness: 0.45 }))
  );
  nose.position.set(0.35, -0.02, 0);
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

    // 清晰醒目的立体天蓝双翼蝴蝶结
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

    // 两条迎夜风轻盈飘扬的天蓝发光长飘带（远近清晰可辨！）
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

    // 悬垂小铜铃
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

  // 3. 四条可迈步摆动的深棕小蹄腿
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.036, 0.36, 7));
  legGeo.translate(0, -0.18, 0);
  const legCoords = [
    [0.24, 0.36, 0.15, 0],
    [0.24, 0.36, -0.15, Math.PI],
    [-0.24, 0.36, 0.15, Math.PI],
    [-0.24, 0.36, -0.15, 0],
  ];
  const legs = legCoords.map(([lx, ly, lz, phase]) => {
    const leg = new THREE.Mesh(legGeo, hoofMat);
    leg.position.set(lx, ly, lz);
    bodyPivot.add(leg);
    return { mesh: leg, phase };
  });

  // 4. 标志性核心·柔和淡金/翡翠渐变「萤尾绒球」+ 细腻光晕（告别纯白过曝炸Bloom）
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.46, 0.62, 0);
  bodyPivot.add(tailPivot);

  const tailStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.058, 0.18, 7)), woolMat);
  tailStem.rotation.z = Math.PI * 0.4;
  tailStem.position.set(-0.08, 0.03, 0);
  tailPivot.add(tailStem);

  const tailCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(coreHue === 0xffffff ? 0xfde68a : coreHue),
    emissiveIntensity: 0.92,
    roughness: 0.32,
  }));
  const tailCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 10)), tailCoreMat);
  tailCore.position.set(-0.18, 0.07, 0);
  tailPivot.add(tailCore);

  const tailAuraMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: tailHue,
    emissive: new THREE.Color(tailHue),
    emissiveIntensity: 0.95,
    transparent: true,
    opacity: 0.56,
    roughness: 0.35,
  }));
  const tailAura = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.175, 12, 10)), tailAuraMat);
  tailAura.position.copy(tailCore.position);
  tailPivot.add(tailAura);

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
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

  // 为领头羊附带一盏贴地柔光点光源，温润照亮周围夜草与同伴绒毛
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

  // 1. 夯实石砌八角基座 + 深埋入暗岩石坡台的地下基岩裙脚（彻底杜绝坡面浮空缝隙！）与弧顶厚木门
  const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.stoneWall('dark'),
    color: 0x7b8ea4,
    roughness: 0.9,
    metalness: 0.04,
  }));
  const anchorSkirtMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.stoneWall('dark'),
    color: 0x3b4d5c,
    roughness: 0.94,
    metalness: 0.03,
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
    roughness: 0.8,
  }));
  const door = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 1.55, 0.22)), timberDarkMat);
  door.position.set(0, 0.85, 2.52);
  g.add(door);

  // 2. 向上渐收的木骨灰泥风车塔身
  const plasterTex = worldTex.halfTimberWall('#e2d7c2', '#3d2a1f');
  const towerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plasterTex,
    color: 0xd9d2c4,
    roughness: 0.78,
  }));
  const tower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.62, 2.38, 6.2, 10)), towerMat);
  tower.position.y = 5.35;
  tower.castShadow = true;
  g.add(tower);

  // 环绕木挑台走廊与矮木栏
  const deck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.65, 2.5, 0.24, 12)), timberDarkMat);
  deck.position.y = 2.45;
  g.add(deck);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.65, 0.09)), timberDarkMat);
    post.position.set(Math.cos(a) * 2.52, 2.86, Math.sin(a) * 2.52);
    g.add(post);
  }
  const railRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.52, 0.055, 6, 20)), timberDarkMat);
  railRing.rotation.x = Math.PI * 0.5;
  railRing.position.y = 3.16;
  g.add(railRing);

  // 3. 温暖微光格子小木窗（3 扇，随昼夜调整亮度）
  const winTex = worldTex.windowPanes(true);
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
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.12, 0.24)), timberDarkMat);
    sill.position.set(wx, wy - 0.55, wz + 0.05);
    sill.rotation.y = ry;
    g.add(pane, sill);
  });

  const warmLight = new THREE.PointLight(0xffcb74, 2.8, 16, 1.6);
  warmLight.position.set(0, 4.7, 3.1);
  g.add(warmLight);

  // 4. 陡峭蓝灰板岩锥顶 + 铜质尖塔饰
  const roofMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.slateRoof('#22385e'),
    color: 0xb9cce8,
    roughness: 0.68,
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
  const { H, worldTex, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = makeRng(20260301);

  // 动态刷新对象集合
  const trees = [];
  const lanterns = [];
  const starFlowers = [];
  const microMarkers = [];
  const windRibbons = [];

  // 预分配复用对象（update 内零 GC 垃圾分配）
  const tmpVecA = new THREE.Vector3();
  const tmpVecB = new THREE.Vector3();
  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  /* --------------------------------------------------------------------------
   * 阶段 1 · 精制：春夜可行走主舞台、碎石步径、星尘浅溪、木拱小桥与权威出口
   * -------------------------------------------------------------------------- */
  // 1.1 可行走柔和星露草坡主地面（精确止步于南溪岸 z = -2.85 并缓坡沉入溪底，彻底杜绝与星尘浅溪 Z-fighting 蓝白斑马横条纹！）
  const grassTex = createStarDewGrassTexture(THREE, tracker);
  const walkGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: grassTex,
    color: 0xcbe8df,
    roughness: 0.9,
    metalness: 0.04,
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

  // 1.2 蜿蜒青白石板碎步径（连通四大出口、木桥头、牧笛桩、迎风石台）
  const cobbleStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.wetCobble().map,
    color: 0xbfd0e3,
    roughness: 0.72,
    metalness: 0.08,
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
      void main() {
        float h = clamp(vWorldPos.y / 6.2, 0.0, 1.0);
        float zFade = clamp((-vWorldPos.z - 7.0) / 22.0, 0.0, 1.0);
        // 昼/暮/夜草坡配色自然插值
        vec3 dayLow = vec3(0.22, 0.46, 0.34);
        vec3 dayHigh = vec3(0.32, 0.58, 0.44);
        vec3 duskLow = vec3(0.22, 0.25, 0.32);
        vec3 duskHigh = vec3(0.48, 0.34, 0.38);
        vec3 nightLow = vec3(0.06, 0.14, 0.22);
        vec3 nightHigh = vec3(0.11, 0.22, 0.36);

        vec3 baseLow = mix(dayLow, nightLow, uNight);
        vec3 baseHigh = mix(dayHigh, nightHigh, uNight);
        baseLow = mix(baseLow, duskLow, uDusk * 0.7);
        baseHigh = mix(baseHigh, duskHigh, uDusk * 0.7);
        vec3 col = mix(baseLow, baseHigh, h);

        // 随风游走的银翠草浪微光纹
        float wave = sin(vWorldPos.x * 0.55 - uTime * (1.2 + uWind * 2.4) + vWorldPos.z * 0.35)
                   * cos(vWorldPos.z * 0.7 + uTime * 0.8);
        col += vec3(0.14, 0.36, 0.32) * max(0.0, wave) * (0.22 + uWind * 0.32 + uStarBoost * 0.35);

        // 坡脊月光轮廓 Rim Glow（在风车下方山脊丘顶柔和收束，避免亮蓝泛白冲淡山丘实心接地感）
        float dMill = length((vWorldPos.xz - vec2(10.0, -13.6)) * vec2(0.11, 0.14));
        float millDarken = exp(-dMill * dMill * 1.35);
        float rim = pow(1.0 - max(0.0, vNormalW.y), 1.8) * smoothstep(0.08, 0.85, h) * (1.0 - millDarken * 0.65);
        vec3 rimCol = mix(vec3(0.85, 0.92, 1.0), vec3(0.55, 0.82, 1.0), uNight);
        col += rimCol * rim * (0.38 + uNight * 0.35 + uStarBoost * 0.45);
        // 风车山丘坡面压沉为厚重深青绿暗岩色调，与丘顶石坡台浑然一体
        vec3 millCrestCol = mix(vec3(0.10, 0.24, 0.22), vec3(0.035, 0.095, 0.125), uNight);
        col = mix(col, millCrestCol, millDarken * 0.62);

        // 远坡星雾融入（保护风车山脊丘顶保持深色实心不被远雾洗淡）
        vec3 mistCol = mix(vec3(0.75, 0.85, 0.95), vec3(0.09, 0.15, 0.29), uNight);
        col = mix(col, mistCol, zFade * 0.44 * (1.0 - millDarken * 0.55));
        col += vec3(0.55, 0.72, 1.0) * uFlash * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const rollingHills = new THREE.Mesh(hillGeo, hillMat);
  rollingHills.position.set(0, 0, -19.75);
  group.add(rollingHills);

  // 1.6 远景连绵暗靛山脉剪影（z = -35）
  const mountainShape = new THREE.Shape();
  mountainShape.moveTo(-48, -1);
  const mPeaks = [
    [-42, 6.2], [-33, 9.8], [-24, 6.8], [-15, 11.4], [-5, 7.6],
    [4, 10.6], [14, 12.8], [24, 8.4], [34, 11.2], [44, 6.5],
  ];
  mPeaks.forEach(([mx, my]) => mountainShape.lineTo(mx, my));
  mountainShape.lineTo(48, -1);
  mountainShape.closePath();
  const mountainMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x101c3a,
    transparent: true,
    opacity: 0.92,
  }));
  const farMountains = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(mountainShape)), mountainMat);
  farMountains.position.set(0, 1.2, -35.5);
  group.add(farMountains);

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

  // 2.5 叙事道具群：牧羊人旧长椅、低矮乡村木篱笆、出口特色路牌/竹灯
  const bench = H.createWoodenBench(tracker, { scale: 1.0 });
  bench.position.set(-5.0, 0, -2.05);
  bench.rotation.y = 0.16;
  group.add(bench);

  // 长椅旁叠放的温暖羊绒披肩布卷与一盏暖光提灯
  const shawlMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.92 }));
  const shawlRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 10)), shawlMat);
  shawlRoll.rotation.z = Math.PI * 0.5;
  shawlRoll.rotation.y = 0.3;
  shawlRoll.position.set(-4.5, 0.57, -2.05);
  group.add(shawlRoll);

  // 溪岸低矮乡村木篱笆（仅高 0.72m，营造欧洲田园牧场意境且绝不遮挡视角）
  const fenceWoodMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3e2a, roughness: 0.84 }));
  const fenceSpans = [
    [-2.8, 2.2], [8.2, 13.8],
  ];
  fenceSpans.forEach(([x0, x1]) => {
    const segs = 4;
    for (let i = 0; i <= segs; i++) {
      const fx = x0 + ((x1 - x0) * i) / segs;
      // 立柱深扎入南岸斜坡至 y = -0.22，顶高维持 0.74 不变，彻底消除柱脚悬浮感
      const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.96, 0.1)), fenceWoodMat);
      post.position.set(fx, 0.26, -2.75);
      group.add(post);
    }
    const len = x1 - x0;
    [0.28, 0.58].forEach((ry) => {
      const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.065, 0.055)), fenceWoodMat);
      rail.position.set((x0 + x1) * 0.5, ry, -2.75);
      group.add(rail);
    });
  });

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

  // 4.4 创意亮点 ② 装置：山脊迎风圆石台 + 多层逆旋 GLSL 风之托举光环 + 体积风柱 + 螺旋星瓣（x: 5.5, z: -0.6）
  const ridgePlatform = new THREE.Group();
  ridgePlatform.position.set(5.5, 0, -0.6);

  const windStoneTex = createWindSigilStoneTexture(THREE, tracker);
  const daisBase = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(1.62, 1.85, 0.22, 24)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7b8ea8, roughness: 0.78 }))
  );
  daisBase.position.y = 0.11;
  daisBase.receiveShadow = true;
  const daisTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: windStoneTex,
    emissiveMap: windStoneTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.25,
    roughness: 0.45,
  }));
  const daisTop = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(1.56, 28)),
    daisTopMat
  );
  daisTop.rotation.x = -Math.PI * 0.5;
  daisTop.position.y = 0.225;
  ridgePlatform.add(daisBase, daisTop);

  // 迎风石台边缘 3 根飘扬青白丝带标杆
  const ribbonMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  }));
  for (let i = 0; i < 3; i++) {
    const ang = -Math.PI * 0.8 + i * (Math.PI * 0.3);
    const px = Math.cos(ang) * 1.55;
    const pz = Math.sin(ang) * 1.55;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.035, 1.25, 6)), fenceWoodMat);
    pole.position.set(px, 0.72, pz);
    const rib = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.68, 0.12, 6, 1)), ribbonMat);
    rib.position.set(px + 0.34, 1.25, pz);
    ridgePlatform.add(pole, rib);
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

    // 远景山峦随昼/暮/夜平滑变色，并响应闪电与风铃轻晃
    tmpColA.setHex(0x4b6896);
    tmpColB.setHex(0x101c3a);
    tmpColA.lerp(tmpColB, nightF);
    if (duskF > 0.01) {
      tmpColB.setHex(0x3a2a4c);
      tmpColA.lerp(tmpColB, duskF * 0.72);
    }
    if (flash > 0.01) {
      tmpColB.setHex(0x9ec5fe);
      tmpColA.lerp(tmpColB, flash * 0.4);
    }
    mountainMat.color.copy(tmpColA);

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
})(window);
