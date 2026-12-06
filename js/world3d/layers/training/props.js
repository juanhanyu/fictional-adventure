/**
 * js/world3d/layers/training/props.js
 * 公爵府 · 砂地练武场（training）— 英雄级核心道具景与原著轻小说微交互层（R5 / R6 / R7 / R8）
 *
 * 规范铁律：
 *   - 零 import 语句；统一通过 enhanceProps(THREE, ctx, built) 注入依赖
 *   - 零新增 PointLight（所有 H.createCarvedLanternPost 设 withLight: false，改用暖光晕地面贴花供 Bloom 呼吸）
 *   - Headless Node 兼容（makeSafeCanvas 判空）；update() 零每帧 GC；全资源由 tracker 统一释放
 *   - 三大英雄道具景 + 3 处原著轻小说质感 [E] 微交互（严避既有 4 交互、3 出口与贝阿特丽丝 NPC）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 定制手绘演武课表木牌 CanvasTexture（640×896 高清高对比度，anisotropy = 8，由 tracker.tex 管理释放） */
function createTrainingScheduleTex(THREE, tracker) {
  const W = 640;
  const H = 896;
  const c = makeSafeCanvas(W, H);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润象牙松木板底色 + 细腻木纹纤维
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f7ecd6');
  bg.addColorStop(0.55, '#eeddb9');
  bg.addColorStop(1, '#dfc89e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(116, 82, 46, 0.13)';
  ctx.lineWidth = 2.2;
  for (let y = 20; y < H; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(W * 0.5, y + ((y % 52 === 0) ? 5 : -5), W, y);
    ctx.stroke();
  }

  // 皇家蓝 + 淡金双道雕花边饰 + 四角铜铆钉
  ctx.strokeStyle = '#1449c8';
  ctx.lineWidth = 10;
  ctx.strokeRect(26, 26, W - 52, H - 52);
  ctx.strokeStyle = '#c59638';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  [[56, 56], [W - 56, 56], [56, H - 56], [W - 56, H - 56]].forEach(([rx, ry]) => {
    ctx.fillStyle = '#c59638';
    ctx.beginPath();
    ctx.arc(rx, ry, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(rx - 2, ry - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 顶部皇家蓝纹章头栏 + 六芒霜晶小徽
  ctx.fillStyle = '#123991';
  ctx.fillRect(46, 46, W - 92, 152);
  ctx.fillStyle = '#d4aa54';
  ctx.fillRect(46, 194, W - 92, 4);

  ctx.strokeStyle = '#f2d380';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(W * 0.5, 96, 26, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.5, 96);
    ctx.lineTo(W * 0.5 + Math.cos(a) * 32, 96 + Math.sin(a) * 32);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff8dc';
  ctx.font = 'bold 42px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('公爵府演武场 · 晨练课表', W * 0.5, 160);

  // 高对比手写墨迹条目
  const rows = [
    ['卯时初', '吐息稳步 · 砂地绕场三圈'],
    ['卯时末', '水冰凝箭 · 霜晶冰靶试射'],
    ['辰时中', '木剑架型 · 正手劈与收势'],
    ['午后', '歇脚饮水 · 雷纳德拆招答疑'],
  ];
  ctx.textAlign = 'left';
  rows.forEach(([time, desc], i) => {
    const y = 272 + i * 104;
    ctx.fillStyle = '#1543b5';
    ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", serif';
    ctx.fillText(time, 70, y);
    ctx.fillStyle = '#1d140d';
    ctx.font = 'bold 30px "Microsoft YaHei", "PingFang SC", serif';
    ctx.fillText(desc, 198, y);
    ctx.strokeStyle = 'rgba(116, 88, 56, 0.42)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(68, y + 44);
    ctx.lineTo(W - 68, y + 44);
    ctx.stroke();
  });

  // 底部雷纳德炭笔加注与姐姐红墨批注
  ctx.fillStyle = '#2b1e14';
  ctx.font = 'bold 28px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('雷纳德注：练完记得多喝水，', 72, 704);
  ctx.fillText('手臂发酸就收剑，别硬撑。', 72, 750);
  ctx.fillStyle = '#a81818';
  ctx.font = 'italic bold 26px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('— 姐姐补：热茶已备好，莫着凉', 174, 812);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 定制橡木树桩切面年轮贴图（同心年轮 + 放射干裂纹 + 树皮外缘） */
function createStumpRingTex(THREE, tracker) {
  const sz = 256;
  const cx = 128;
  const cy = 128;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#4a311e';
  ctx.fillRect(0, 0, sz, sz);

  const woodGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 114);
  woodGrad.addColorStop(0.0, '#966b43');
  woodGrad.addColorStop(0.45, '#be9263');
  woodGrad.addColorStop(0.84, '#d9b589');
  woodGrad.addColorStop(0.92, '#7d5636');
  woodGrad.addColorStop(1.0, '#3e2718');
  ctx.fillStyle = woodGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  for (let r = 10; r < 110; r += 7) {
    ctx.strokeStyle = r < 52 ? 'rgba(84, 52, 28, 0.36)' : 'rgba(116, 78, 44, 0.28)';
    ctx.lineWidth = (r % 14 === 0) ? 2.1 : 1.3;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const wobble = Math.sin(a * 3 + r * 0.12) * 2.2 + Math.cos(a * 5 - r * 0.08) * 1.4;
      const px = cx + Math.cos(a) * (r + wobble);
      const py = cy + Math.sin(a) * (r + wobble);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 放射干裂细纹
  ctx.strokeStyle = 'rgba(46, 28, 14, 0.52)';
  ctx.lineWidth = 2.0;
  [0.45, 2.35, 4.4].forEach((a) => {
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
    ctx.lineTo(cx + Math.cos(a + 0.06) * 96, cy + Math.sin(a + 0.06) * 96);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 定制深色湿润腐殖花土贴图（供中空石砌花箱内凹植土层使用） */
function createRichSoilTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#33241a';
  ctx.fillRect(0, 0, sz, sz);
  let s = 918273;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 1800; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 1 + rng() * 3.4;
    const pick = rng();
    ctx.fillStyle = pick < 0.45
      ? 'rgba(26, 17, 11, 0.65)'
      : pick < 0.85
        ? 'rgba(72, 52, 36, 0.55)'
        : 'rgba(136, 128, 118, 0.42)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 定制橡木板条纹桶身贴图（由 tracker.tex 管理释放） */
function createBarrelStaveTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#6f482b';
  ctx.fillRect(0, 0, 256, 256);
  const staves = 12;
  const sw = 256 / staves;
  for (let i = 0; i < staves; i++) {
    const shade = (i % 3 === 0) ? '#7a5031' : (i % 3 === 1 ? '#674226' : '#734a2c');
    ctx.fillStyle = shade;
    ctx.fillRect(i * sw + 1.5, 0, sw - 3, 256);
    ctx.fillStyle = 'rgba(28, 16, 8, 0.55)';
    ctx.fillRect(i * sw, 0, 2.2, 256);
    ctx.fillStyle = 'rgba(255, 226, 185, 0.08)';
    ctx.fillRect(i * sw + 4, 0, 3, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_props_layer';

  // 安全延迟事件队列（dispose 清空，零原生 timer 泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共用 PBR 漫反射、法线与粗糙度纹理引用（严禁把 worldTex 共享贴图塞进 tracker.tex）
  const bumpWood = (worldTex && worldTex.bumps && (worldTex.bumps.walnut || worldTex.bumps.wood)) || null;
  const normWood = (worldTex && worldTex.normals && (worldTex.normals.walnut || worldTex.normals.wood)) || null;
  const roughWood = (worldTex && worldTex.roughness && (worldTex.roughness.walnut || worldTex.roughness.wood)) || null;
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const normAshlar = (worldTex && worldTex.normals && worldTex.normals.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const bumpTapestry = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;

  const darkPlankSuite = (worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark') : null) || null;
  const warmPlankSuite = (worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('warm') : null) || null;
  const darkPlankMap = (darkPlankSuite && (darkPlankSuite.map || (darkPlankSuite.isTexture ? darkPlankSuite : null))) || null;
  const warmPlankMap = (warmPlankSuite && (warmPlankSuite.map || (warmPlankSuite.isTexture ? warmPlankSuite : null))) || null;
  const barkRaw = (worldTex && typeof worldTex.bark === 'function' ? worldTex.bark('ancient') : null) || null;
  const barkMap = (barkRaw && (barkRaw.isTexture ? barkRaw : barkRaw.map)) || darkPlankMap;
  const limestoneRaw = (worldTex && typeof worldTex.carvedLimestone === 'function' ? worldTex.carvedLimestone('porcelain') : null) || null;
  const limestoneMap = (limestoneRaw && (limestoneRaw.isTexture ? limestoneRaw : limestoneRaw.map)) || null;

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: darkPlankMap ? 0x9e7d64 : 0x4c311f,
    map: darkPlankMap,
    ...(normWood ? { normalMap: normWood, normalScale: new THREE.Vector2(0.55, 0.55) } : { bumpMap: bumpWood, bumpScale: 0.018 }),
    roughnessMap: (darkPlankSuite && darkPlankSuite.roughnessMap) || roughWood,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: warmPlankMap ? 0xc7a078 : 0x865c3a,
    map: warmPlankMap,
    ...(normWood ? { normalMap: normWood, normalScale: new THREE.Vector2(0.45, 0.45) } : { bumpMap: bumpWood, bumpScale: 0.014 }),
    roughnessMap: (warmPlankSuite && warmPlankSuite.roughnessMap) || roughWood,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const stumpBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: barkMap ? 0x9b826d : 0x503622,
    map: barkMap,
    ...(normWood ? { normalMap: normWood, normalScale: new THREE.Vector2(0.72, 0.72) } : { bumpMap: bumpWood, bumpScale: 0.032 }),
    roughness: 0.88,
    metalness: 0.02,
  }));

  const stumpRingTex = createStumpRingTex(THREE, tracker);
  const stumpTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4e8d6,
    map: stumpRingTex,
    ...(normWood ? { normalMap: normWood, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    roughness: 0.80,
    metalness: 0.02,
  }));

  const soilTex = createRichSoilTex(THREE, tracker);
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: soilTex,
    roughness: 0.96,
    metalness: 0.01,
  }));

  const barrelTex = createBarrelStaveTex(THREE, tracker);
  const barrelWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc29770,
    map: barrelTex,
    ...(normWood ? { normalMap: normWood, normalScale: new THREE.Vector2(0.42, 0.42) } : { bumpMap: bumpWood, bumpScale: 0.020 }),
    roughness: 0.74,
    metalness: 0.04,
  }));

  const bluestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa6b2c2,
    map: limestoneMap,
    ...(normAshlar ? { normalMap: normAshlar, normalScale: new THREE.Vector2(0.42, 0.42) } : { bumpMap: bumpAshlar, bumpScale: 0.024 }),
    roughnessMap: roughAshlar,
    roughness: 0.76,
    metalness: 0.06,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2634,
    bumpMap: bumpIron,
    bumpScale: 0.014,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.85,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2bf69,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const silverBladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2ecf8,
    roughness: 0.20,
    metalness: 0.90,
  }));

  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2e1b,
    roughness: 0.64,
    metalness: 0.12,
  }));

  const cloakTealMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1f4959,
    bumpMap: bumpTapestry,
    bumpScale: 0.014,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const ropeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb7996e,
    roughness: 0.92,
  }));

  const frostCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.75,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
  }));

  const barrelWaterMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7ec2eb,
    emissive: new THREE.Color(0x1e4e7a),
    emissiveIntensity: 0.18,
    roughness: 0.04,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.86,
  }));

  const rainWetMats = [walnutMat, honeyOakMat, barrelWoodMat, bluestoneMat];
  const baseRoughness = [0.72, 0.68, 0.74, 0.76];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];

  /* ==========================================================================
   * 【一】英雄景 ① · 浪人叔叔雷纳德歇脚角（x: -3.4, z: 3.32，全组件 >= 0.40m 清晰间距，零穿插）
   *   雕花青石凳 + 垂褶折叠深青旅者斗篷 + 车床皮水囊与盘绕背带 +
   *   严格靠在外侧石沿/桶箍上的皮剑鞘与练剑短杖 + 橡木饮水木桶 + 年轮老树桩木杯
   * ========================================================================== */
  const reynardCorner = new THREE.Group();
  reynardCorner.name = 'training_reynard_corner';
  reynardCorner.position.set(-3.4, 0, 3.32);
  group.add(reynardCorner);

  // 1. 定制 LatheGeometry 橡木板条铁箍饮水木桶（右移至 local x = +1.00，与石凳留足 0.60m 舒展间距）
  const barrelGroup = new THREE.Group();
  barrelGroup.position.set(1.00, 0, -0.04);
  const barrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.355, 0.42),
    new THREE.Vector2(0.34, 0.66),
    new THREE.Vector2(0.305, 0.82),
    new THREE.Vector2(0.275, 0.82),
    new THREE.Vector2(0.275, 0.70),
  ];
  const barrelBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(barrelProfile, 22)), barrelWoodMat);
  barrelBody.castShadow = true;
  barrelBody.receiveShadow = true;
  barrelGroup.add(barrelBody);

  // 3 道锻铁桶箍 + 桶耳铁环
  [[0.16, 0.325], [0.42, 0.358], [0.70, 0.332]].forEach(([hy, hr]) => {
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hr, 0.016, 8, 26)), forgedIronMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = hy;
    barrelGroup.add(hoop);
  });
  [-0.33, 0.33].forEach((ex) => {
    const ear = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.012, 6, 14)), forgedIronMat);
    ear.position.set(ex, 0.64, 0);
    ear.rotation.y = Math.PI * 0.5;
    barrelGroup.add(ear);
  });

  // 桶内清澈水面、两片漂浮红枫叶与互动涟漪环
  const waterDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.275, 22)), barrelWaterMat);
  waterDisc.rotation.x = -Math.PI * 0.5;
  waterDisc.position.y = 0.735;
  barrelGroup.add(waterDisc);

  const mapleTex = worldTex && typeof worldTex.leafSprite === 'function' ? worldTex.leafSprite('maple') : null;
  const floatingLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mapleTex,
    color: 0xe6654a,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.55,
    side: THREE.DoubleSide,
  }));
  const floatLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.095, 0.095));
  floatLeafGeo.rotateX(-Math.PI * 0.5);
  const barrelLeafA = new THREE.Mesh(floatLeafGeo, floatingLeafMat);
  barrelLeafA.position.set(0.09, 0.741, 0.06);
  const barrelLeafB = new THREE.Mesh(floatLeafGeo, floatingLeafMat);
  barrelLeafB.position.set(-0.07, 0.741, -0.09);
  barrelLeafB.scale.setScalar(0.84);
  barrelGroup.add(barrelLeafA, barrelLeafB);

  const barrelRippleMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const barrelRipple = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.08, 0.14, 24)), barrelRippleMat);
  barrelRipple.rotation.x = -Math.PI * 0.5;
  barrelRipple.position.y = 0.742;
  barrelGroup.add(barrelRipple);

  // 斜搭桶沿的长柄木水勺
  const ladleGroup = new THREE.Group();
  ladleGroup.position.set(-0.08, 0.83, 0.05);
  ladleGroup.rotation.set(0.12, 0.42, -0.26);
  const ladleBowl = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.068, 0.01),
      new THREE.Vector2(0.082, 0.065),
      new THREE.Vector2(0.072, 0.072),
    ], 14)),
    honeyOakMat
  );
  ladleBowl.position.set(0.14, -0.05, 0);
  const ladleHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.46, 8)), honeyOakMat);
  ladleHandle.rotation.z = Math.PI * 0.5;
  ladleHandle.position.set(-0.08, 0.01, 0);
  ladleGroup.add(ladleBowl, ladleHandle);
  barrelGroup.add(ladleGroup);

  // 桶旁雕琢树皮根脚年轮老树桩 + 带耳柄车床橡木水杯
  const stumpGroup = new THREE.Group();
  stumpGroup.position.set(0.60, 0, 0.18);
  const stumpProfile = [
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.215, 0.07),
    new THREE.Vector2(0.195, 0.18),
    new THREE.Vector2(0.188, 0.31),
    new THREE.Vector2(0.182, 0.345),
  ];
  const stumpBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stumpProfile, 16)), stumpBarkMat);
  stumpBody.castShadow = true;
  stumpBody.receiveShadow = true;
  const stumpCap = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.182, 18)), stumpTopMat);
  stumpCap.rotation.x = -Math.PI * 0.5;
  stumpCap.position.y = 0.347;
  // 车床橡木小杯 + 弯曲杯耳
  const mugProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.056, 0.052),
    new THREE.Vector2(0.052, 0.105),
    new THREE.Vector2(0.044, 0.105),
    new THREE.Vector2(0.044, 0.020),
  ];
  const mugMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(mugProfile, 14)), honeyOakMat);
  mugMesh.position.set(-0.02, 0.348, 0.01);
  const mugHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.007, 6, 12, Math.PI)), honeyOakMat);
  mugHandle.rotation.z = -Math.PI * 0.5;
  mugHandle.position.set(0.032, 0.40, 0.01);
  stumpGroup.add(stumpBody, stumpCap, mugMesh, mugHandle);
  barrelGroup.add(stumpGroup);

  barrelGroup.add(H.createContactShadowDecal(tracker, { width: 1.48, depth: 1.06, opacity: 0.42 }));
  reynardCorner.add(barrelGroup);

  // 2. 严格倚靠在木桶外侧铁箍上的雷纳德练剑短杖（精确向量定向：底脚吃实地面，杖身紧贴桶外箍零穿模）
  const staffGroup = new THREE.Group();
  const staffBot = new THREE.Vector3(0.48, 0.02, 0.14);
  const staffTouch = new THREE.Vector3(0.65, 0.70, 0.02);
  const staffDir = staffTouch.clone().sub(staffBot).normalize();
  const staffLen = 1.16;
  staffGroup.position.copy(staffBot).addScaledVector(staffDir, staffLen * 0.5);
  staffGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), staffDir);
  const staffShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, staffLen, 10)), walnutMat);
  const staffGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.029, 0.030, 0.28, 10)), leatherMat);
  staffGrip.position.y = -0.26;
  const staffGuard = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.045, 0.012, 6, 14)), brassMat);
  staffGuard.rotation.x = Math.PI * 0.5;
  staffGuard.position.y = -0.10;
  const staffCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 8, 8)), brassMat);
  staffCap.position.y = staffLen * 0.5;
  staffGroup.add(staffShaft, staffGrip, staffGuard, staffCap);

  // 严格倚靠在青石凳右侧外沿的皮质短刃剑鞘（底端着地、鞘身斜靠石凳外立面，与短杖自然 V 型分离）
  const scabbard = new THREE.Group();
  const scabBot = new THREE.Vector3(0.24, 0.02, 0.10);
  const scabTouch = new THREE.Vector3(0.06, 0.46, 0.07);
  const scabDir = scabTouch.clone().sub(scabBot).normalize();
  const scabLen = 0.84;
  scabbard.position.copy(scabBot).addScaledVector(scabDir, scabLen * 0.5);
  scabbard.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), scabDir);
  const scBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, scabLen, 0.028)), leatherMat);
  const scChape = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.064, 0.10, 0.036)), brassMat);
  scChape.position.y = -scabLen * 0.46;
  const scLocket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.066, 0.09, 0.036)), brassMat);
  scLocket.position.y = scabLen * 0.44;
  const scRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.022, 0.006, 6, 12)), brassMat);
  scRing.position.set(0.036, scabLen * 0.34, 0);
  scabbard.add(scBody, scChape, scLocket, scRing);
  reynardCorner.add(staffGroup, scabbard);

  // 3. 雕花青石歇脚长凳 + 垂褶折叠深青旅者斗篷 + 车床皮水囊与盘绕革带
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-0.68, 0, 0.06);
  benchGroup.rotation.y = 0.08;
  const seatSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.11, 0.48)), bluestoneMat);
  seatSlab.position.y = 0.46;
  seatSlab.castShadow = true;
  seatSlab.receiveShadow = true;
  const seatBevel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.035, 0.42)), bluestoneMat);
  seatBevel.position.y = 0.39;
  benchGroup.add(seatBevel);
  [-0.50, 0.50].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.42, 0.38)), bluestoneMat);
    leg.position.set(lx, 0.21, 0);
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.08, 0.44)), bluestoneMat);
    foot.position.set(lx, 0.04, 0);
    benchGroup.add(leg, foot);
  });

  // 雕琢曲折垂挂的深青旅者羊毛斗篷（圆角折叠厚垫 + 前沿自然垂坠折角 + 黄铜披风扣环）
  const cloakGroup = new THREE.Group();
  cloakGroup.position.set(-0.28, 0.515, 0.01);
  cloakGroup.rotation.y = -0.10;
  function makeRoundedRectShape(w, d, r) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + r, -hd);
    sh.lineTo(hw - r, -hd);
    sh.quadraticCurveTo(hw, -hd, hw, -hd + r);
    sh.lineTo(hw, hd - r);
    sh.quadraticCurveTo(hw, hd, hw - r, hd);
    sh.lineTo(-hw + r, hd);
    sh.quadraticCurveTo(-hw, hd, -hw, hd - r);
    sh.lineTo(-hw, -hd + r);
    sh.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    return sh;
  }
  const cloakBaseGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(0.50, 0.35, 0.07), {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.018,
    bevelSegments: 3,
  }));
  cloakBaseGeo.rotateX(Math.PI * 0.5);
  const cloakBase = new THREE.Mesh(cloakBaseGeo, cloakTealMat);
  cloakBase.position.y = 0.055;
  cloakBase.castShadow = true;

  const cloakTopGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(0.43, 0.28, 0.06), {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.015,
    bevelSegments: 3,
  }));
  cloakTopGeo.rotateX(Math.PI * 0.5);
  const cloakFold = new THREE.Mesh(cloakTopGeo, cloakTealMat);
  cloakFold.position.set(0.01, 0.115, -0.015);
  cloakFold.rotation.y = 0.09;

  // 自然垂挂在石凳前缘外的弯曲斗篷角褶
  const drapeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 0.07, 0.14),
    new THREE.Vector3(-0.02, 0.04, 0.23),
    new THREE.Vector3(0.01, -0.06, 0.255),
    new THREE.Vector3(0.02, -0.17, 0.245),
  ]);
  const cloakDrape = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(drapeCurve, 10, 0.046, 8, false)), cloakTealMat);
  cloakDrape.scale.set(2.4, 1.0, 0.42);
  const cloakClasp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 8, 16)), brassMat);
  cloakClasp.rotation.x = Math.PI * 0.5;
  cloakClasp.position.set(0.12, 0.132, 0.05);
  const cloakPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.075, 6)), brassMat);
  cloakPin.rotation.z = Math.PI * 0.5;
  cloakPin.position.set(0.12, 0.134, 0.05);
  cloakGroup.add(cloakBase, cloakFold, cloakDrape, cloakClasp, cloakPin);

  // 车床旋削旅者圆扁皮水囊 + 铜颈塞 + 盘绕皮肩带
  const canteenGroup = new THREE.Group();
  canteenGroup.position.set(0.36, 0.515, 0.04);
  canteenGroup.rotation.y = -0.25;
  const flaskProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.048, 0.005),
    new THREE.Vector2(0.088, 0.045),
    new THREE.Vector2(0.096, 0.095),
    new THREE.Vector2(0.082, 0.145),
    new THREE.Vector2(0.036, 0.175),
    new THREE.Vector2(0.020, 0.190),
    new THREE.Vector2(0.022, 0.212),
  ];
  const flaskBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(flaskProfile, 16)), leatherMat);
  flaskBody.scale.set(1.0, 1.0, 0.54);
  flaskBody.rotation.z = -1.28;
  flaskBody.rotation.x = 0.22;
  flaskBody.position.set(-0.06, 0.052, 0);
  const flaskCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.026, 0.032, 10)), brassMat);
  flaskCollar.rotation.z = -1.28;
  flaskCollar.position.set(0.132, 0.096, 0.012);
  const flaskCork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.014, 0.028, 8)), honeyOakMat);
  flaskCork.rotation.z = -1.28;
  flaskCork.position.set(0.156, 0.104, 0.014);
  // 盘绕在石凳上的皮质肩带
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 0.04, -0.05),
    new THREE.Vector3(-0.14, 0.014, -0.10),
    new THREE.Vector3(-0.05, 0.012, -0.17),
    new THREE.Vector3(0.12, 0.014, -0.13),
    new THREE.Vector3(0.17, 0.028, -0.03),
    new THREE.Vector3(0.09, 0.06, 0.04),
  ]);
  const flaskStrap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurve, 18, 0.009, 6, false)), leatherMat);
  canteenGroup.add(flaskBody, flaskCollar, flaskCork, flaskStrap);

  benchGroup.add(
    seatSlab, cloakGroup, canteenGroup,
    H.createContactShadowDecal(tracker, { width: 1.68, depth: 0.78, opacity: 0.44, shape: 'rect' })
  );
  reynardCorner.add(benchGroup);

  /* ==========================================================================
   * 【二】英雄景 ② · 演武课表木牌、精雕槽托 A 型剑架与剑术魔导笔记箱
   *   前景右翼（x: 1.8, z: 3.28，三组件严格 >= 0.38m 间距，剑刃居中绝不穿刺笔记，移除贝阿特丽丝身后 northRack）
   * ========================================================================== */
  function buildFineSword(isFrostSilver = false, len = 1.12) {
    const sw = new THREE.Group();
    const bladeMat = isFrostSilver ? silverBladeMat : honeyOakMat;
    // 严格以 x = 0 居中（总跨度 [-0.50*len, +0.50*len]），锥形尖刃 + 立体剑脊
    const bladeLen = len * 0.68;
    const tipLen = bladeLen * 0.22;
    const shaftLen = bladeLen - tipLen;
    const bladeStartX = -len * 0.18;

    // 梯形收尖剑身（挤压多边形，近护手宽、近剑尖收窄）
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, -0.028);
    bladeShape.lineTo(shaftLen, -0.018);
    bladeShape.lineTo(bladeLen, 0);
    bladeShape.lineTo(shaftLen, 0.018);
    bladeShape.lineTo(0, 0.028);
    bladeShape.closePath();
    const bladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.010,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 1,
    }));
    bladeGeo.translate(bladeStartX, 0, -0.005);
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.castShadow = true;

    // 剑脊加强棱 / 冰霜血槽
    const ridge = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(shaftLen * 0.88, 0.012, 0.022)),
      isFrostSilver ? frostCrystalMat : walnutMat
    );
    ridge.position.x = bladeStartX + shaftLen * 0.45;

    // 弧翼锻铁/黄铜护手 + 两端护手珠
    const guardMat = isFrostSilver ? brassMat : forgedIronMat;
    const guardCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.075, 0.044)), guardMat);
    guardCore.position.x = bladeStartX - 0.012;
    [-1, 1].forEach((s) => {
      const wing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.095, 0.030)), guardMat);
      wing.position.set(bladeStartX - 0.004, s * 0.078, 0);
      wing.rotation.z = -s * 0.22;
      const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 8, 8)), brassMat);
      knob.position.set(bladeStartX + 0.008, s * 0.125, 0);
      sw.add(wing, knob);
    });

    // 棱纹缠革剑柄 + 多面配重球
    const gripLen = len * 0.24;
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, gripLen, 8)), leatherMat);
    grip.rotation.z = Math.PI * 0.5;
    grip.position.x = bladeStartX - 0.028 - gripLen * 0.5;
    for (let r = 0; r < 3; r++) {
      const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.021, 0.005, 6, 10)), brassMat);
      band.rotation.y = Math.PI * 0.5;
      band.position.x = bladeStartX - 0.06 - r * (gripLen * 0.28);
      sw.add(band);
    }
    const pommel = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.032, 1)),
      isFrostSilver ? frostCrystalMat : brassMat
    );
    pommel.position.x = bladeStartX - 0.038 - gripLen;
    sw.add(blade, ridge, guardCore, grip, pommel);
    return sw;
  }

  const scheduleCorner = new THREE.Group();
  scheduleCorner.name = 'training_schedule_corner';
  scheduleCorner.position.set(1.8, 0, 3.28);
  group.add(scheduleCorner);

  // 1. 人字手绘演武课表木牌架（local x = -1.18 -> 世界 [0.28, 0.96]，高 1.02m）
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-1.18, 0, -0.02);
  boardGroup.rotation.y = 0.18;
  const scheduleTex = createTrainingScheduleTex(THREE, tracker);
  const scheduleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: scheduleTex,
    roughness: 0.64,
    metalness: 0.04,
  }));

  const frontLeaf = new THREE.Group();
  frontLeaf.position.set(0, 0.96, 0);
  frontLeaf.rotation.x = -0.18;
  const boardBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.86, 0.045)), walnutMat);
  boardBox.position.y = -0.36;
  boardBox.castShadow = true;
  const boardPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.54, 0.76)), scheduleFaceMat);
  boardPlane.position.set(0, -0.36, 0.025);
  [-0.27, 0.27].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 1.02, 0.045)), walnutMat);
    leg.position.set(lx, -0.49, 0);
    frontLeaf.add(leg);
  });
  frontLeaf.add(boardBox, boardPlane);

  const backLeaf = new THREE.Group();
  backLeaf.position.set(0, 0.96, 0);
  backLeaf.rotation.x = 0.22;
  [-0.27, 0.27].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 1.02, 0.045)), walnutMat);
    leg.position.set(lx, -0.49, 0);
    backLeaf.add(leg);
  });
  const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.04, 0.032)), walnutMat);
  brace.position.set(0, -0.62, 0);
  backLeaf.add(brace);

  boardGroup.add(
    frontLeaf, backLeaf,
    H.createContactShadowDecal(tracker, { width: 0.82, depth: 0.72, opacity: 0.42, shape: 'rect' })
  );
  scheduleCorner.add(boardGroup);

  // 2. 低矮精雕槽托 A 型硬木试炼剑架（local x = +0.20 -> 世界 [1.34, 2.66]，距木牌 0.38m、距笔记箱 0.38m）
  const lowRack = new THREE.Group();
  lowRack.position.set(0.20, 0, 0.08);
  lowRack.rotation.y = -0.10;
  [-0.54, 0.54].forEach((rx) => {
    const legF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.98, 0.07)), walnutMat);
    legF.position.set(rx, 0.47, 0.14);
    legF.rotation.x = -0.22;
    const legB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.98, 0.07)), walnutMat);
    legB.position.set(rx, 0.47, -0.14);
    legB.rotation.x = 0.22;
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.07, 0.54)), walnutMat);
    foot.position.set(rx, 0.035, 0);
    lowRack.add(legF, legB, foot);
  });
  [0.36, 0.68, 0.92].forEach((ry) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.065, 0.08)), honeyOakMat);
    bar.position.set(0, ry, 0);
    lowRack.add(bar);
  });

  // 雕槽 U 型托剑木托架（精准承托两柄练习剑，告别悬空粘贴）
  [-0.32, 0.32].forEach((cx) => {
    [0.44, 0.74].forEach((cy, rowIdx) => {
      const cz = rowIdx === 0 ? 0.11 : 0.09;
      const baseHook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.042, 0.14)), walnutMat);
      baseHook.position.set(cx, cy - 0.025, cz - 0.04);
      const frontLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.058, 0.030)), honeyOakMat);
      frontLip.position.set(cx, cy, cz + 0.032);
      const ironClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.072, 0.022, 0.038)), forgedIronMat);
      ironClamp.position.set(cx, cy - 0.036, cz - 0.04);
      lowRack.add(baseHook, frontLip, ironClamp);
    });
  });

  const rackWoodSword = buildFineSword(false, 1.12);
  rackWoodSword.position.set(0.0, 0.47, 0.105);
  const rackFrostRapier = buildFineSword(true, 1.08);
  rackFrostRapier.position.set(0.0, 0.77, 0.085);
  // 搭在顶横杠上的练剑皮护腕
  const bracer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.062, 0.16, 10)), leatherMat);
  bracer.rotation.z = Math.PI * 0.5;
  bracer.position.set(-0.34, 0.96, 0.02);
  lowRack.add(
    rackWoodSword, rackFrostRapier, bracer,
    H.createContactShadowDecal(tracker, { width: 1.46, depth: 0.76, opacity: 0.42, shape: 'rect' })
  );
  scheduleCorner.add(lowRack);

  // 3. 剑术与水冰魔导笔记木箱 + H.createDetailedBookstack（local x = +1.64 -> 世界 [3.04, 3.84]，零剑穿书/零灌木埋书）
  const notesCrate = new THREE.Group();
  notesCrate.position.set(1.64, 0, 0.02);
  notesCrate.rotation.y = -0.18;
  const crateBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.44, 0.50)), walnutMat);
  crateBox.position.y = 0.22;
  crateBox.castShadow = true;
  const crateLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.045, 0.56)), honeyOakMat);
  crateLid.position.y = 0.455;
  const crateIron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.032, 0.52)), forgedIronMat);
  crateIron.position.y = 0.10;
  notesCrate.add(
    crateBox, crateLid, crateIron,
    H.createContactShadowDecal(tracker, { width: 0.94, depth: 0.76, opacity: 0.40, shape: 'rect' })
  );
  scheduleCorner.add(notesCrate);

  const studyBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.76,
    seed: 23,
    withShadow: true,
  });
  studyBooks.position.set(1.62, 0.48, 0.02);
  studyBooks.rotation.y = -0.16;
  scheduleCorner.add(studyBooks);

  /* ==========================================================================
   * 【三】英雄景 ③ · 覆满冰霜斩痕的草绳演武靶桩（x: 12.6, z: -2.85，交互 @ 12.6, -1.45）
   * ========================================================================== */
  const frostStakeGroup = new THREE.Group();
  frostStakeGroup.name = 'training_frost_stake_hero';
  frostStakeGroup.position.set(12.6, 0, -2.85);
  group.add(frostStakeGroup);

  // 老橡木重型靶桩主体 + 斜撑铁座
  const stakePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.56, 0.18, 10)), bluestoneMat);
  stakePlinth.position.y = 0.09;
  const stakeTrunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 1.92, 12)), walnutMat);
  stakeTrunk.position.y = 1.02;
  stakeTrunk.castShadow = true;
  const stakeTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 12)), honeyOakMat);
  stakeTop.position.y = 1.99;
  frostStakeGroup.add(stakePlinth, stakeTrunk, stakeTop);

  // 7 圈密绕演武粗草绳
  for (let r = 0; r < 7; r++) {
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.268, 0.032, 8, 20)), ropeMat);
    ring.rotation.x = Math.PI * 0.5 + (r % 2 === 0 ? 0.04 : -0.04);
    ring.position.y = 0.86 + r * 0.085;
    frostStakeGroup.add(ring);
  }
  // 上下包铁铆钉箍
  [0.52, 1.72].forEach((by) => {
    const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.265, 0.265, 0.075, 12)), forgedIronMat);
    band.position.y = by;
    frostStakeGroup.add(band);
  });

  // 3 道半透明发光冰晶斩痕棱片（交互时冰芒闪耀）
  const stakeFrostCrystals = [];
  const stakeSlashSpecs = [
    { x: 0.02, y: 1.36, z: 0.26, rz: 0.52, sx: 0.58 },
    { x: -0.04, y: 1.14, z: 0.27, rz: -0.44, sx: 0.64 },
    { x: 0.05, y: 0.94, z: 0.26, rz: 0.28, sx: 0.48 },
  ];
  const slashCrystalGeo = tracker.geo(new THREE.BoxGeometry(1.0, 0.042, 0.065));
  const stakeFrostMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc8f0ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.85,
    roughness: 0.08,
    metalness: 0.14,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  stakeSlashSpecs.forEach((ss) => {
    const sl = new THREE.Mesh(slashCrystalGeo, stakeFrostMat);
    sl.position.set(ss.x, ss.y, ss.z);
    sl.rotation.z = ss.rz;
    sl.scale.set(ss.sx, 1.0, 1.0);
    frostStakeGroup.add(sl);
    stakeFrostCrystals.push(sl);
  });
  // 靶桩顶缘凝结的细小冰棱簇
  const crownFrost = H.createCrystalCluster(tracker, { scale: 0.34, color: 0xbae6fd, emissive: 0x0ea5e9 });
  crownFrost.group.position.set(0.08, 1.92, 0.06);
  frostStakeGroup.add(crownFrost.group);

  // 桩脚定制 InstancedMesh 刨落木屑与细冰碴
  const chipGeo = tracker.geo(new THREE.BoxGeometry(0.085, 0.024, 0.038));
  const chipInst = new THREE.InstancedMesh(chipGeo, honeyOakMat, 18);
  const iceBitGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  const iceBitInst = new THREE.InstancedMesh(iceBitGeo, stakeFrostMat, 12);
  const tmpDummy = new THREE.Object3D();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.3;
    const r = 0.44 + (i % 4) * 0.16;
    tmpDummy.position.set(Math.cos(a) * r, 0.018, Math.sin(a) * r);
    tmpDummy.rotation.set(0.15, a * 2.1, -0.1);
    tmpDummy.scale.setScalar(0.75 + (i % 3) * 0.32);
    tmpDummy.updateMatrix();
    chipInst.setMatrixAt(i, tmpDummy.matrix);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.8;
    const r = 0.38 + (i % 3) * 0.18;
    tmpDummy.position.set(Math.cos(a) * r, 0.032, Math.sin(a) * r);
    tmpDummy.rotation.set(a, a * 1.4, 0.4);
    tmpDummy.scale.set(0.8, 1.3, 0.8);
    tmpDummy.updateMatrix();
    iceBitInst.setMatrixAt(i, tmpDummy.matrix);
  }
  chipInst.instanceMatrix.needsUpdate = true;
  iceBitInst.instanceMatrix.needsUpdate = true;
  frostStakeGroup.add(
    chipInst, iceBitInst,
    H.createContactShadowDecal(tracker, { width: 1.56, depth: 1.56, opacity: 0.46 })
  );

  /* ==========================================================================
   * 【四】4 盏车床雕花铸铁演武灯柱（外移至最外侧画框边缘 |x| >= 11.6，100% 释放兵器架与靶场视野！）
   * ========================================================================== */
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const lanternSpecs = [
    { x: -11.6, z: 4.25, style: 'curved', height: 2.85, ry: -0.18, tag: 'reynard' },
    { x: 11.8,  z: 4.25, style: 'curved', height: 2.85, ry: Math.PI + 0.18, tag: 'schedule' },
    { x: 13.85, z: -3.35, style: 'standing', height: 3.10, ry: 0.0, tag: 'stake' },
    { x: -14.8, z: 3.85, style: 'standing', height: 3.10, ry: 0.0, tag: 'west' },
  ];
  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.25, 22));
  poolGeo.rotateX(-Math.PI * 0.5);

  lanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffcb70,
      ironColor: 0x1c2432,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 0.96,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffcf78,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.55 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.55 : 0;
    pool.position.set(spec.x + ox, 0.015, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.4, tag: spec.tag });
  });

  /* ==========================================================================
   * 【五】R6 中空四边石砌雪兰花箱（严格与石凳/笔记箱留足 >= 0.44m 间距，内凹深色花土）+ 散落微细节
   * ========================================================================== */
  const planterWallFBGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.31, 0.07));
  const planterWallLRGeo = tracker.geo(new THREE.BoxGeometry(0.07, 0.31, 0.34));
  const planterRimFBGeo = tracker.geo(new THREE.BoxGeometry(0.94, 0.055, 0.095));
  const planterRimLRGeo = tracker.geo(new THREE.BoxGeometry(0.095, 0.055, 0.34));
  const planterSoilGeo = tracker.geo(new THREE.BoxGeometry(0.74, 0.08, 0.32));

  [
    { x: -5.68, z: 3.75, style: 'frostBloom', seed: 81 },
    { x: 4.78,  z: 3.72, style: 'ivy',        seed: 93 },
  ].forEach((pb) => {
    const pg = new THREE.Group();
    pg.position.set(pb.x, 0, pb.z);

    // 真正中空四边硬木围壁 + 四边倒角青石压顶框（绝无实心石盖穿叶）
    const wFront = new THREE.Mesh(planterWallFBGeo, walnutMat);
    wFront.position.set(0, 0.155, 0.20);
    wFront.castShadow = true;
    const wBack = new THREE.Mesh(planterWallFBGeo, walnutMat);
    wBack.position.set(0, 0.155, -0.20);
    const wLeft = new THREE.Mesh(planterWallLRGeo, walnutMat);
    wLeft.position.set(-0.405, 0.155, 0);
    const wRight = new THREE.Mesh(planterWallLRGeo, walnutMat);
    wRight.position.set(0.405, 0.155, 0);

    const rFront = new THREE.Mesh(planterRimFBGeo, bluestoneMat);
    rFront.position.set(0, 0.315, 0.205);
    const rBack = new THREE.Mesh(planterRimFBGeo, bluestoneMat);
    rBack.position.set(0, 0.315, -0.205);
    const rLeft = new THREE.Mesh(planterRimLRGeo, bluestoneMat);
    rLeft.position.set(-0.422, 0.315, 0);
    const rRight = new THREE.Mesh(planterRimLRGeo, bluestoneMat);
    rRight.position.set(0.422, 0.315, 0);

    // 内凹深色腐殖花土床（低于石框 0.06m）
    const soilBed = new THREE.Mesh(planterSoilGeo, soilMat);
    soilBed.position.set(0, 0.235, 0);
    soilBed.receiveShadow = true;

    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: pb.style,
      width: 0.72,
      height: 0.54,
      depth: 0.36,
      layers: 6,
      seed: pb.seed,
      swayAmp: 0.040,
      withShadow: false,
    });
    bush.position.y = 0.26;

    pg.add(
      wFront, wBack, wLeft, wRight,
      rFront, rBack, rLeft, rRight,
      soilBed, bush,
      H.createContactShadowDecal(tracker, { width: 1.12, depth: 0.68, opacity: 0.38, shape: 'rect' })
    );
    group.add(pg);
    foliageItems.push(bush);
  });

  const scatterSpecs = [
    // 飞扬红枫秋叶：砂场南北缘、长椅区与兵器架周遭
    { x: -10.8, z: -1.4, opts: { type: 'leaves', count: 22, width: 5.2, depth: 2.4, scale: 0.92, seed: 201 } },
    { x: -1.2,  z: 2.6,  opts: { type: 'leaves', count: 24, width: 9.6, depth: 1.6, scale: 0.88, seed: 202 } },
    { x: 9.4,   z: -2.2, opts: { type: 'leaves', count: 20, width: 6.4, depth: 2.2, scale: 0.90, seed: 203 } },
    // 细碎青石子：沿砂场南北青石地边自然过渡
    { x: -7.5,  z: -5.15, opts: { type: 'pebbles', count: 28, width: 14.0, depth: 0.55, scale: 0.78, color: 0x7a889c, seed: 301 } },
    { x: 7.5,   z: -5.15, opts: { type: 'pebbles', count: 28, width: 14.0, depth: 0.55, scale: 0.78, color: 0x7a889c, seed: 302 } },
    { x: 0.0,   z: 4.55,  opts: { type: 'pebbles', count: 32, width: 22.0, depth: 0.48, scale: 0.76, color: 0x748296, seed: 303 } },
    // 风吹羊皮剑术草稿页：紧邻新课表笔记木箱与雷纳德石凳前
    { x: 3.30,  z: 2.74,  opts: { type: 'papers', count: 5, radius: 0.72, scale: 0.82, color: 0x1658eb, y: 0.022, seed: 401 } },
    { x: -4.08, z: 2.74,  opts: { type: 'papers', count: 4, radius: 0.68, scale: 0.78, color: 0x8b4513, y: 0.020, seed: 402 } },
  ];
  scatterSpecs.forEach((sc) => {
    const cl = H.createGroundScatterCluster(tracker, sc.opts);
    cl.position.set(sc.x, 0, sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  });

  /* ==========================================================================
   * 【六】R8 3 处原著轻小说质感 [E] 微交互（严避既有 4 交互 / 3 出口 / NPC）
   *   1. training_reynard_barrel @ (-3.4, 2.15)  r=1.65
   *   2. training_schedule_rack  @ (1.8, 2.15)   r=1.65
   *   3. training_frost_stake    @ (12.6, -1.45) r=1.65
   * ========================================================================== */
  const fxState = {
    reynardTimer: 0,
    reynardTotal: 3.6,
    reynardIdx: 0,

    scheduleTimer: 0,
    scheduleTotal: 3.6,
    scheduleIdx: 0,

    stakeTimer: 0,
    stakeTotal: 3.8,
    stakeIdx: 0,
  };

  const reynardBarrelLines = [
    '橡木桶里盛着清早刚汲来的山泉水，水面浮着两片刚落下的红枫叶。桶沿搭着那柄雷纳德叔叔削的桦木水勺——他总说练剑练到手抖的时候，舀起一口凉水才最解乏。',
    '斜倚在石凳旁的硬木短杖握把已经磨得泛出温润包浆。小时候连木剑都举不稳，叔叔便把短杖裁短半截，手把手教我站稳步子。',
    '折叠好的深青旅者斗篷上还带着淡淡的松脂与草木气息。雷纳德叔叔行遍大陆，每次回公爵府住不了几旬又要启程，唯独留下的这只水桶总被下人们打理得干干净净。',
    '舀起一勺清水轻抿一口，晨风掠过额角的细汗，凉丝丝的。……嗯，歇够了，待会儿再把叔叔教的收势练上十遍吧。',
  ];

  const scheduleRackLines = [
    '木牌上的晨练课表字迹龙飞凤舞，唯独最后一行被炭笔划掉又重写成「手臂发酸就收剑，别硬撑」。角落还有贝阿特丽丝用红墨添的一句「热茶已备好，莫着凉」。',
    '翻开木箱上压着铜书签的旧笔记，页边画着歪歪扭扭的水球与冰晶轨迹草图，旁边批着雷纳德的短评：「准头不错，就是别把园丁刚修好的木桩冻裂了」。',
    '低架上横着一柄缀霜银细剑，剑格处还凝着昨日试剑留下的薄凉水气。比起华丽繁复的礼仪配剑，果然还是这种顺手轻便的形制更合心意。',
    '微风吹得摊开的笔记纸角哗哗作响，铜书签在晨光里晃出细碎金点。真希望公爵府这般悠闲安稳的晨练时光，能一直延续下去。',
  ];

  const frostStakeLines = [
    '粗麻草绳密密缠绕着老橡木桩，桩身正面斜着刻了三道笔直的冰蓝斩痕，刃口深处还凝着尚未融化的薄霜，摸上去冰凉沁指。',
    '雷纳德叔叔曾打趣说，这根老木桩挨了侍卫们十年木剑都纹丝不动，结果差点被七岁时的希尔维亚一记冻霜横斩冻脆半边。',
    '桩脚散落着新刨下的木屑与细小冰碴。仔细看去，最深那道剑痕收势干脆利落——比起去年冬天，剑风里的滞涩感已经少了很多。',
    '指尖轻触冰晶斩痕，残余的水冰魔力微微共鸣，在晨光下折射出清澈的冰蓝微芒。看来今天魔力状态相当顺畅。',
  ];

  function applyMarkerProximity(marker, px, pz) {
    const gx = marker.group.position.x;
    const gz = marker.group.position.z;
    const dist = Math.hypot(px - gx, pz - gz);
    const ring = marker.group.children[0];
    const gem = marker.group.children[1];
    const ringT = THREE.MathUtils.clamp((2.38 - dist) / 1.05, 0, 1);
    const ringSmooth = ringT * ringT * (3 - 2 * ringT);
    if (ring) {
      ring.visible = ringSmooth > 0.01;
      if (ring.material && ring.material.uniforms && ring.material.uniforms.uOpacity) {
        ring.material.uniforms.uOpacity.value *= ringSmooth;
      }
    }
    if (gem) {
      const gemT = dist <= 2.38 ? THREE.MathUtils.clamp((2.38 - dist) / 0.95, 0, 1) : 0;
      const gemSmooth = gemT * gemT * (3 - 2 * gemT);
      gem.visible = gemSmooth > 0.01;
      if (gem.material && typeof gem.material.opacity === 'number') {
        gem.material.opacity *= gemSmooth;
      }
    }
  }

  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, 0, z);
    // 默认远距隐藏光环与悬浮八面体，靠近时平滑浮现
    applyMarkerProximity(m, 0, 0.5);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropMarker(-3.4, 2.15, 0x7dd3fc);
  addPropMarker(1.8, 2.15, 0xe6c572);
  addPropMarker(12.6, -1.45, 0x93c5fd);

  const interactables = [
    {
      id: 'training_reynard_barrel',
      label: '雷纳德叔叔的饮水木桶与练剑短杖',
      prompt: '按 [E] 查看饮水木桶与雷纳德的练剑短杖',
      x: -3.4,
      z: 2.15,
      radius: 1.65,
      onInteract(api) {
        fxState.reynardTimer = fxState.reynardTotal;
        if (api && typeof api.playSfx === 'function') api.playSfx('water');
        scheduleEvent(0.22, () => {
          if (api && typeof api.playSfx === 'function') api.playSfx('wood');
        });
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: -2.65, y: 1.15, z: 3.15 });
        }
        const msg = reynardBarrelLines[fxState.reynardIdx % reynardBarrelLines.length];
        fxState.reynardIdx += 1;
        if (api && typeof api.notify === 'function') api.notify(msg, 4600);
      },
    },
    {
      id: 'training_schedule_rack',
      label: '石凳旁的演武课表与剑术笔记',
      prompt: '按 [E] 翻看演武课表木牌与剑术魔导笔记',
      x: 1.8,
      z: 2.15,
      radius: 1.65,
      onInteract(api) {
        fxState.scheduleTimer = fxState.scheduleTotal;
        if (api && typeof api.playSfx === 'function') api.playSfx('paper');
        scheduleEvent(0.24, () => {
          if (api && typeof api.playSfx === 'function') api.playSfx('chime');
        });
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.5, x: 1.8, y: 1.25, z: 3.22 });
        }
        const msg = scheduleRackLines[fxState.scheduleIdx % scheduleRackLines.length];
        fxState.scheduleIdx += 1;
        if (api && typeof api.notify === 'function') api.notify(msg, 4600);
      },
    },
    {
      id: 'training_frost_stake',
      label: '覆满霜痕的演武靶桩',
      prompt: '按 [E] 轻触覆满冰霜斩痕的演武靶桩',
      x: 12.6,
      z: -1.45,
      radius: 1.65,
      onInteract(api) {
        fxState.stakeTimer = fxState.stakeTotal;
        if (api && typeof api.playSfx === 'function') api.playSfx('crystal');
        scheduleEvent(0.20, () => {
          if (api && typeof api.playSfx === 'function') api.playSfx('wind');
        });
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x5fd4ff, intensity: 4.4, x: 12.6, y: 1.45, z: -2.85 });
        }
        const msg = frostStakeLines[fxState.stakeIdx % frostStakeLines.length];
        fxState.stakeIdx += 1;
        if (api && typeof api.notify === 'function') api.notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【七】零每帧 GC 动态更新循环 update(dt, elapsed, env) 与资源释放 dispose()
   * ========================================================================== */
  const reusableFlutterEnv = { windStrength: 0.35 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 驱动延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= dt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互反馈衰减
    let reynardBoost = 0;
    if (fxState.reynardTimer > 0) {
      fxState.reynardTimer = Math.max(0, fxState.reynardTimer - dt);
      reynardBoost = Math.sin((1 - fxState.reynardTimer / fxState.reynardTotal) * Math.PI);
    }
    let scheduleBoost = 0;
    if (fxState.scheduleTimer > 0) {
      fxState.scheduleTimer = Math.max(0, fxState.scheduleTimer - dt);
      scheduleBoost = Math.sin((1 - fxState.scheduleTimer / fxState.scheduleTotal) * Math.PI);
    }
    let stakeBoost = 0;
    if (fxState.stakeTimer > 0) {
      fxState.stakeTimer = Math.max(0, fxState.stakeTimer - dt);
      stakeBoost = Math.sin((1 - fxState.stakeTimer / fxState.stakeTotal) * Math.PI);
    }

    // 3. 雨天露天木面/青石湿润反光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.46, rain);
    }

    // 4. 饮水木桶清澈水面微澜、两片红枫叶轻浮旋转与木勺轻晃
    const rippleCycle = (elapsed * (0.85 + reynardBoost * 1.1)) % 1.0;
    const showRipple = reynardBoost > 0.04 || rain > 0.12;
    barrelRipple.scale.setScalar(0.35 + rippleCycle * 1.45);
    barrelRippleMat.opacity = showRipple
      ? Math.sin(rippleCycle * Math.PI) * (0.18 + reynardBoost * 0.56 + rain * 0.25)
      : 0.0;
    barrelLeafA.position.x = 0.09 + Math.sin(elapsed * 0.9) * (0.015 + reynardBoost * 0.025);
    barrelLeafA.position.z = 0.06 + Math.cos(elapsed * 0.75) * (0.014 + reynardBoost * 0.022);
    barrelLeafA.rotation.y = elapsed * (0.28 + reynardBoost * 0.8);
    barrelLeafB.position.x = -0.07 + Math.cos(elapsed * 0.82) * (0.014 + reynardBoost * 0.022);
    barrelLeafB.position.z = -0.09 + Math.sin(elapsed * 0.70) * (0.015 + reynardBoost * 0.024);
    barrelLeafB.rotation.y = -elapsed * (0.24 + reynardBoost * 0.7) + 1.2;
    ladleGroup.rotation.z = -0.26 + Math.sin(elapsed * 2.4) * (0.015 + reynardBoost * 0.06);

    // 5. 冰霜靶桩斩痕棱片微光共鸣 + 顶冠霜晶轻呼
    const stakeGlow = 0.72 + night * 0.42 + stakeBoost * 1.55 + Math.sin(elapsed * 3.1) * 0.12;
    stakeFrostMat.emissiveIntensity = stakeGlow;
    crownFrost.mat.emissiveIntensity = 0.55 + night * 0.35 + stakeBoost * 1.25;
    for (let i = 0; i < stakeFrostCrystals.length; i++) {
      const sl = stakeFrostCrystals[i];
      sl.scale.y = 1.0 + stakeBoost * 0.22 * Math.sin(elapsed * 8.0 + i);
    }

    // 6. 4 盏车床雕花铸铁演武灯柱烛芯呼吸 + 地面暖光晕贴花
    const nightWarm = 0.28 + dusk * 0.68 + night * 1.06;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'reynard' ? reynardBoost
        : cl.tag === 'schedule' ? scheduleBoost
          : cl.tag === 'stake' ? stakeBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.89 + 0.11 * Math.sin(elapsed * 4.5 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.56,
        (0.09 + nightWarm * 0.16 + rain * 0.10 + tagBoost * 0.20) * breath
      );
    }

    // 7. 笔记书签、场边花箱与散落落叶/羊皮纸随风微颤（预分配复用 env，零 GC）
    studyBooks.update(elapsed);
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    reusableFlutterEnv.windStrength = (scheduleBoost > 0.05 || reynardBoost > 0.05)
      ? Math.max(wind, 0.58)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, reusableFlutterEnv);
    }

    // 8. 微交互地面光环近距渐显更新（远距 > 2.6m 彻底隐藏悬浮八面体与发光环）
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : 0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 0.5;
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
      applyMarkerProximity(interactMarkers[i], px, pz);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    stakeFrostCrystals.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}
