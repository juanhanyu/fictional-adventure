/**
 * js/world3d/layers/northforest/props.js
 * 澄岚北林 · 雪松魔兽幽林（northforest）— 英雄级核心道具、幽林生态与原著微交互层
 *
 * 严格遵循零 import、零新增 PointLight、零每帧 GC 铁律，经 ctx.H / ctx.worldTex / THREE 精修：
 *   - R5 定制招牌物 ①：发光蓝色魔光菌簇群（LatheGeometry 精细车削伞盖 + TubeGeometry 弯曲菌柄
 *                      + 自发光冰青脉冲 + glowDisc 地面魔光晕染，零新增 PointLight，并可逆替换原低模半球蘑菇）
 *   - R5 定制招牌物 ②：长满厚重青苔与积雪的空心巨松倒木小景（TubeGeometry/空心树干 + 手绘年轮断面纹理
 *                      + 积雪与苔藓层 + 寄生蓝魔菌 + 巡林猎人遗留铁皮提灯与旧皮囊）
 *   - R5 定制招牌物 ③：林间魔兽踪迹雪堆与澄岚公会警戒木桩（雕刻深陷爪印雪堆 + 断折寒冰碎刺
 *                      + 手绘「澄岚公会·北林高危·魔兽出没」警示牌 + 2 盏覆雪锻铁引路灯 withLight:false
 *                      + 油布包裹的巡林手记书堆 H.createDetailedBookstack）
 *   - R6 次级微细节与幽林生态：可逆替换原场景低模五棱锥灌木为高精耐寒冰蕨与雪覆灌丛
 *       （H.createLayeredFoliageCluster），并铺设 snow / moss / stones / leaves 地表散落群
 *   - R8 2 处原著轻小说口吻 [E] 微交互（坐标严避既有 4 出口与 4 交互点，间距 >= 2.2m，位于 walkBounds 内）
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

function sampleTerrainY(wx, wz) {
  const riverCx = 2.2 + Math.sin(wz * 0.13) * 0.65;
  const distRiver = Math.abs(wx - riverCx);
  let y = 0;
  if (distRiver < 4.5) {
    const t = Math.cos((distRiver / 4.5) * Math.PI * 0.5);
    y -= t * t * 0.74;
  }
  if (wz < -4.2) {
    const backH = Math.min(1, (-wz - 4.2) / 20);
    y += backH * backH * 2.6 + Math.sin(wx * 0.22 + wz * 0.18) * 0.28 * backH;
  } else if (wz > 3.6) {
    const fgT = Math.min(1, (wz - 3.6) / 10);
    y += fgT * 0.52 + Math.sin(wx * 0.35 + wz * 0.2) * 0.08 * fgT;
  }
  return y;
}

function sampleSurfaceY(wx, wz) {
  let y = sampleTerrainY(wx, wz);
  const onLeftTrail = wx >= -22.2 && wx <= -0.5 && wz >= -1.8 && wz <= 2.2;
  const onRightTrail = wx >= 5.1 && wx <= 23.6 && wz >= -1.6 && wz <= 2.2;
  if ((onLeftTrail || onRightTrail) && y < 0.011) y = 0.011;
  return y;
}

/** 断口雪松年轮截面 CanvasTexture（同心木轮 + 放射干裂 + 湿润树皮边 + 霜星） */
function createTreeRingTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(4117);

  ctx.fillStyle = '#261a12';
  ctx.fillRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;
  const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 118);
  bg.addColorStop(0.0, '#6e4a2f');
  bg.addColorStop(0.45, '#8c6240');
  bg.addColorStop(0.84, '#b88f64');
  bg.addColorStop(0.92, '#3a2618');
  bg.addColorStop(1.0, '#1e140e');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  // 年轮细圈
  for (let r = 10; r < 108; r += 5.5) {
    ctx.strokeStyle = r % 11 < 5.5 ? 'rgba(56, 34, 20, 0.56)' : 'rgba(84, 52, 30, 0.36)';
    ctx.lineWidth = 1.2 + rng() * 1.1;
    ctx.beginPath();
    for (let a = 0; a <= 48; a++) {
      const ang = (a / 48) * Math.PI * 2;
      const wob = Math.sin(ang * 3 + r * 0.2) * 2.4 + Math.cos(ang * 5) * 1.2;
      const px = cx + Math.cos(ang) * (r + wob);
      const py = cy + Math.sin(ang) * (r + wob);
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 放射状干裂纹与微霜苔斑
  ctx.strokeStyle = 'rgba(22, 14, 10, 0.72)';
  ctx.lineWidth = 2.2;
  for (let k = 0; k < 5; k++) {
    const ang = k * 1.24 + 0.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 8, cy + Math.sin(ang) * 8);
    ctx.lineTo(cx + Math.cos(ang) * (76 + rng() * 28), cy + Math.sin(ang) * (76 + rng() * 28));
    ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2;
    const rr = 82 + rng() * 34;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(42, 92, 72, 0.34)' : 'rgba(218, 238, 255, 0.32)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 4 + rng() * 8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 魔兽深陷爪印积雪土丘 CanvasTexture（白雪底 + 深青蓝冻雪兽爪沟壑） */
function createClawSnowMoundTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(7719);

  const bg = ctx.createRadialGradient(128, 128, 18, 128, 128, 130);
  bg.addColorStop(0, '#eef7ff');
  bg.addColorStop(0.65, '#d2e6f7');
  bg.addColorStop(1, '#9ab8d4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // 细雪肌理
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(120,164,205,0.16)';
    ctx.beginPath();
    ctx.arc(rng() * 256, rng() * 256, 2 + rng() * 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // 两枚深陷狼爪印与斜划爪沟
  function drawDeepPaw(px, py, rot, sc) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#335478';
    ctx.shadowColor = '#1e3a5f';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.ellipse(0, 14, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    const toes = [[-22, -10, -0.35], [-8, -22, -0.1], [8, -22, 0.1], [22, -10, 0.35]];
    for (let t = 0; t < toes.length; t++) {
      ctx.save();
      ctx.translate(toes[t][0], toes[t][1]);
      ctx.rotate(toes[t][2]);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#182b44';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(-3, -24);
      ctx.lineTo(3, -24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#335478';
      ctx.restore();
    }
    ctx.restore();
  }

  drawDeepPaw(104, 132, -0.35, 1.05);
  drawDeepPaw(162, 108, -0.22, 0.88);

  // 冻土冰裂细痕
  ctx.strokeStyle = 'rgba(56, 130, 196, 0.45)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(64, 152);
  ctx.quadraticCurveTo(126, 128, 198, 92);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

// 遵循全域零木牌警告牌规范：已移除 createGuildWarningSignTex，改由巡林旗帜标桩承接视觉地标

/** 细腻手绘发光魔光菌伞盖贴图（深午夜靛蓝菌顶 -> 幽紫中坡 -> 柔和微光冰青斑点薄边，彻底告别塑料图钉！） */
function createArcaneMushroomCapTex(THREE, tracker) {
  const w = 256;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  const ec = makeSafeCanvas(w, h);
  if (!c || !ec) return { map: null, emissiveMap: null };
  const ctx = c.getContext('2d');
  const ectx = ec.getContext('2d');
  if (!ctx || !ectx) return { map: null, emissiveMap: null };
  const rng = makeSeededRng(5521);

  // LatheGeometry UV：y = 0 对应 v = 1（底部/菌褶侧），y = h 对应 v = 0（伞顶中心）
  // 漫反射渐变：伞顶深午夜靛 -> 中坡暮蓝紫 -> 伞缘冰青微透 -> 内卷浅褶
  const capGrad = ctx.createLinearGradient(0, h, 0, 0);
  capGrad.addColorStop(0.00, '#141a38'); // v=0 伞顶中心：深午夜靛蓝
  capGrad.addColorStop(0.28, '#1e2c54'); // 中上坡：深邃钴靛
  capGrad.addColorStop(0.46, '#36648c'); // 中下坡：半透青蓝
  capGrad.addColorStop(0.58, '#9be0f4'); // 伞缘：柔和微光冰青薄边
  capGrad.addColorStop(0.68, '#5a88aa'); // 内折唇沿
  capGrad.addColorStop(1.00, '#365872'); // 伞底内侧
  ctx.fillStyle = capGrad;
  ctx.fillRect(0, 0, w, h);

  // 自发光遮罩：伞顶暗敛，仅伞缘与星点斑纹透出幽雅冷光
  const emGrad = ectx.createLinearGradient(0, h, 0, 0);
  emGrad.addColorStop(0.00, '#091020');
  emGrad.addColorStop(0.32, '#132642');
  emGrad.addColorStop(0.52, '#5cc6e8');
  emGrad.addColorStop(0.60, '#b8f0ff');
  emGrad.addColorStop(0.72, '#3a84a8');
  emGrad.addColorStop(1.00, '#1e425a');
  ectx.fillStyle = emGrad;
  ectx.fillRect(0, 0, w, h);

  // 放射状天然菌伞细沟纹（沿 u 均匀分布）
  for (let i = 0; i < 42; i++) {
    const x = (i / 42) * w + (rng() - 0.5) * 3;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(12, 18, 38, 0.26)' : 'rgba(165, 226, 248, 0.16)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, h * 0.96);
    ctx.lineTo(x + (rng() - 0.5) * 4, h * 0.34);
    ctx.stroke();

    ectx.strokeStyle = 'rgba(140, 224, 250, 0.18)';
    ectx.lineWidth = 1.2;
    ectx.beginPath();
    ectx.moveTo(x, h * 0.72);
    ectx.lineTo(x, h * 0.36);
    ectx.stroke();
  }

  // 伞面有机星雾微光斑点
  for (let i = 0; i < 48; i++) {
    const sx = rng() * w;
    const sy = h * (0.42 + rng() * 0.44);
    const r = 1.5 + rng() * 3.8;
    const sg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, r);
    sg.addColorStop(0, 'rgba(196, 240, 255, 0.52)');
    sg.addColorStop(1, 'rgba(196, 240, 255, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();

    ectx.fillStyle = 'rgba(155, 232, 255, 0.55)';
    ectx.beginPath();
    ectx.arc(sx, sy, r * 0.85, 0, Math.PI * 2);
    ectx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.needsUpdate = true;

  const emissiveMap = new THREE.CanvasTexture(ec);
  if ('SRGBColorSpace' in THREE) emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.needsUpdate = true;

  return { map: tracker.tex(map), emissiveMap: tracker.tex(emissiveMap) };
}

/** 精细放射菌褶贴图（取代纯白平圆片） */
function createMushroomGillTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const cx = 64;
  const cy = 64;
  const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 62);
  bg.addColorStop(0.0, '#1e3a52');
  bg.addColorStop(0.55, '#4b82a4');
  bg.addColorStop(0.90, '#9bd8ee');
  bg.addColorStop(1.0, '#2c546e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(16, 30, 46, 0.52)' : 'rgba(196, 240, 255, 0.36)';
    ctx.lineWidth = i % 2 === 0 ? 1.4 : 1.0;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8);
    ctx.lineTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** P1-1: 柔边羽化林地霜雪漂斑贴图（替代硬边棉花糖白半球，自然融入冻苔地表） */
function createFeatheredFrostDriftTex(THREE, tracker, seed = 911) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);
  ctx.clearRect(0, 0, 256, 256);

  for (let i = 0; i < 16; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = rng() * 44;
    const cx = 128 + Math.cos(ang) * dist;
    const cy = 128 + Math.sin(ang) * dist * 0.72;
    const rx = 44 + rng() * 58;
    const ry = rx * (0.62 + rng() * 0.25);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
    g.addColorStop(0.0, 'rgba(226, 240, 252, 0.30)');
    g.addColorStop(0.50, 'rgba(182, 210, 232, 0.14)');
    g.addColorStop(1.0, 'rgba(155, 188, 216, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < 180; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * 100;
    const fade = Math.max(0, 1 - d / 108);
    ctx.fillStyle = `rgba(234, 245, 255, ${(fade * (0.07 + rng() * 0.14)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.76, 1.5 + rng() * 4.0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** P2: 柔边羽化林地阴湿苔床贴图（彻底替代硬边深绿椭圆垫，自然过渡融入冷雪冻土） */
function createFeatheredMossBedTex(THREE, tracker, seed = 619) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);
  ctx.clearRect(0, 0, 256, 256);

  // 多重不规则偏心柔边暗寒苔晕，四周彻底羽化至 0 alpha
  for (let i = 0; i < 18; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = rng() * 34;
    const cx = 128 + Math.cos(ang) * dist;
    const cy = 128 + Math.sin(ang) * dist * 0.85;
    const rx = 34 + rng() * 44;
    const ry = rx * (0.68 + rng() * 0.28);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rng() * Math.PI);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 3, 0, 0, rx);
    g.addColorStop(0.0, 'rgba(28, 60, 52, 0.34)');
    g.addColorStop(0.48, 'rgba(34, 68, 58, 0.16)');
    g.addColorStop(1.0, 'rgba(34, 68, 58, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 细碎苔绒与微霜点缀（中心密、边缘稀疏渐隐）
  for (let i = 0; i < 160; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * 88;
    const fade = Math.max(0, 1 - d / 94);
    const frostPick = rng() > 0.78;
    ctx.fillStyle = frostPick
      ? `rgba(176, 206, 224, ${(fade * (0.08 + rng() * 0.12)).toFixed(3)})`
      : `rgba(22, 52, 44, ${(fade * (0.14 + rng() * 0.18)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.88, 1.2 + rng() * 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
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
  group.name = 'northforest_props_layer';

  const rng = makeSeededRng(20260918);

  // 安全延迟事件队列（零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共用 PBR 贴图引用（绝不送入 tracker.tex）
  const bumpBark = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughBark = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const bumpTapestry = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 共用材质
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f2219,
    bumpMap: bumpBark,
    bumpScale: 0.032,
    roughnessMap: roughBark,
    roughness: 0.90,
    metalness: 0.03,
  }));

  const hollowInnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x160f0b,
    roughness: 0.96,
    side: THREE.DoubleSide,
  }));

  const timberPostMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x422d1e,
    bumpMap: bumpBark,
    bumpScale: 0.022,
    roughnessMap: roughBark,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const mossPadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x22443c,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
    bumpMap: bumpBark,
    bumpScale: 0.022,
    roughness: 0.95,
    metalness: 0.02,
  }));

  const mossBedTex = createFeatheredMossBedTex(THREE, tracker, 619);
  const mossBedMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mossBedTex,
    color: 0xc8dcd6,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
    transparent: true,
    opacity: 0.74,
    roughness: 0.96,
    metalness: 0.01,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  const snowMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef7ff,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.45,
    clearcoatRoughness: 0.36,
  }));

  const iceShardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.42,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.82,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1c2536,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.42,
    metalness: 0.72,
  }));

  const wornLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3824,
    bumpMap: bumpTapestry,
    bumpScale: 0.014,
    roughness: 0.78,
    metalness: 0.06,
  }));

  const oilclothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4a48,
    bumpMap: bumpTapestry,
    bumpScale: 0.016,
    roughness: 0.66,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    roughness: 0.30,
    metalness: 0.86,
  }));

  const treeRingTex = createTreeRingTex(THREE, tracker);
  const treeRingMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: treeRingTex,
    bumpMap: bumpBark,
    bumpScale: 0.018,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const maskedOriginals = [];
  const mushroomAnimators = [];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  let rangerBookstack = null;

  /* ==========================================================================
   * 【零】可逆掩隐原场景低模五棱锥灌木（fernInst）与无柄半球蘑菇（shroomInst）
   *      并由下文高精车削发光蓝魔菌与多层耐寒冰蕨雪松灌丛全面替代（dispose 100% 恢复）
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || !obj.isInstancedMesh || !obj.geometry) continue;
      const params = obj.geometry.parameters || {};
      const isLowPolyConeFern = obj.geometry.type === 'ConeGeometry' && params.radius <= 0.35;
      const isStemlessCapShroom = obj.geometry.type === 'SphereGeometry' && params.radius <= 0.2;
      if (isLowPolyConeFern || isStemlessCapShroom) {
        maskedOriginals.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 【一】R5 定制招牌物 ①：发光蓝色魔光菌簇群（LatheGeometry 精细车削伞盖 + 弯曲菌柄）
   *      全程零新增 PointLight，以冰青自发光脉冲 + glowDisc 地面魔光晕染营造奇幻幽林
   * ========================================================================== */
  const capProfileA = [
    new THREE.Vector2(0.002, 0.145),
    new THREE.Vector2(0.055, 0.138),
    new THREE.Vector2(0.118, 0.105),
    new THREE.Vector2(0.165, 0.052),
    new THREE.Vector2(0.182, 0.012),
    new THREE.Vector2(0.160, 0.0),
    new THREE.Vector2(0.088, 0.024),
    new THREE.Vector2(0.022, 0.018),
  ];
  const capProfileB = [
    new THREE.Vector2(0.002, 0.165),
    new THREE.Vector2(0.042, 0.155),
    new THREE.Vector2(0.088, 0.102),
    new THREE.Vector2(0.128, 0.036),
    new THREE.Vector2(0.136, 0.004),
    new THREE.Vector2(0.095, 0.022),
    new THREE.Vector2(0.018, 0.018),
  ];
  const shroomCapGeoA = tracker.geo(new THREE.LatheGeometry(capProfileA, 16));
  const shroomCapGeoB = tracker.geo(new THREE.LatheGeometry(capProfileB, 14));
  const gillRingGeo = tracker.geo(new THREE.CircleGeometry(0.148, 14));
  gillRingGeo.rotateX(Math.PI * 0.5);
  const glowPoolGeo = tracker.geo(new THREE.CircleGeometry(1.0, 22));
  glowPoolGeo.rotateX(-Math.PI * 0.5);

  const shroomCapTex = createArcaneMushroomCapTex(THREE, tracker);
  const shroomGillTex = createMushroomGillTex(THREE, tracker);

  const stalkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ea9c4,
    emissive: new THREE.Color(0x164e63),
    emissiveIntensity: 0.18,
    roughness: 0.65,
    metalness: 0.02,
  }));

  function buildArcaneMushroomCluster({
    x,
    y,
    z,
    count = 6,
    scale = 1.0,
    spread = 0.52,
    tintHex = 0x38bdf8,
    capHex = 0xffffff,
    seed = 1,
    tag = 'wild',
    withGroundShadow = true,
  }) {
    const crng = makeSeededRng(seed * 313 + 7);
    const cg = new THREE.Group();
    const gy = typeof y === 'number' ? y : sampleSurfaceY(x, z);
    cg.position.set(x, gy, z);

    // P0-5: 细腻手绘渐变半透伞盖（深午夜靛中心 -> 柔光冰青边缘，roughness 0.56 零塑料反光！）
    const capMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: capHex,
      map: shroomCapTex.map,
      emissive: new THREE.Color(tintHex),
      emissiveMap: shroomCapTex.emissiveMap,
      emissiveIntensity: 0.54,
      roughness: 0.56,
      metalness: 0.02,
    }));

    const gillMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: shroomGillTex,
      color: 0xcdeefa,
      emissive: new THREE.Color(tintHex),
      emissiveIntensity: 0.28,
      roughness: 0.66,
      side: THREE.DoubleSide,
    }));

    // P2: 柔边羽化微苔裙 + 紧凑错落低矮立体小苔簇（彻底替代硬边深绿扁椭圆垫）
    if (withGroundShadow) {
      if (mossBedTex) {
        const mossBedGeo = tracker.geo(new THREE.PlaneGeometry(spread * 1.48, spread * 1.36));
        mossBedGeo.rotateX(-Math.PI * 0.5);
        const mossBed = new THREE.Mesh(mossBedGeo, mossBedMat);
        mossBed.position.y = 0.014;
        mossBed.rotation.y = crng() * Math.PI * 2;
        cg.add(mossBed);
      }
      const tuftCount = 5;
      for (let ti = 0; ti < tuftCount; ti++) {
        const ta = (ti / tuftCount) * Math.PI * 2 + crng() * 0.55;
        const td = ti === 0 ? 0.03 : (0.08 + crng() * spread * 0.38);
        const tr = spread * (ti === 0 ? 0.24 : 0.14 + crng() * 0.10);
        const tuft = new THREE.Mesh(
          tracker.geo(new THREE.DodecahedronGeometry(tr, 1)),
          mossPadMat
        );
        tuft.scale.set(0.95 + crng() * 0.38, 0.26 + crng() * 0.14, 0.86 + crng() * 0.36);
        tuft.position.set(Math.cos(ta) * td, tr * 0.12, Math.sin(ta) * td);
        tuft.rotation.set((crng() - 0.5) * 0.16, crng() * Math.PI * 2, (crng() - 0.5) * 0.16);
        cg.add(tuft);
      }
      cg.add(H.createContactShadowDecal(tracker, {
        width: spread * 1.72, depth: spread * 1.56, opacity: 0.34, y: 0.010, color: 0x0a1626,
      }));
    }

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + crng() * 0.6;
      const dist = i === 0 ? 0.04 : (0.14 + crng() * spread * 0.78);
      const bx = Math.cos(ang) * dist;
      const bz = Math.sin(ang) * dist;
      const sc = (i === 0 ? 1.15 : 0.60 + crng() * 0.62) * scale;
      const h = (0.24 + crng() * 0.34) * sc;
      const leanX = Math.cos(ang) * (0.065 + crng() * 0.085) * sc;
      const leanZ = Math.sin(ang) * (0.065 + crng() * 0.085) * sc;

      // P2: 4 点有机 S 形/柔弓弯曲菌柄（告别笔直斜杆，增强自然生长弧度）
      const bendSign = i % 2 === 0 ? 1 : -1;
      const perpX = -Math.sin(ang) * bendSign;
      const perpZ = Math.cos(ang) * bendSign;
      const archAmp = (0.032 + crng() * 0.038) * sc;
      const stalkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx * 0.92, -0.008, bz * 0.92),
        new THREE.Vector3(
          bx + leanX * 0.28 + perpX * archAmp * 0.85,
          h * 0.34,
          bz + leanZ * 0.28 + perpZ * archAmp * 0.85
        ),
        new THREE.Vector3(
          bx + leanX * 0.76 - perpX * archAmp * 0.42,
          h * 0.72,
          bz + leanZ * 0.76 - perpZ * archAmp * 0.42
        ),
        new THREE.Vector3(bx + leanX, h, bz + leanZ),
      ]);
      const stalk = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(stalkCurve, 10, 0.019 * sc, 6, false)),
        stalkMat
      );
      cg.add(stalk);

      // 车削精制伞盖 + 放射纹菌褶底面（顺应弯曲末端切线自然微倾）
      const capTiltX = (leanZ + perpZ * archAmp * 0.35) * 1.45;
      const capTiltZ = -(leanX + perpX * archAmp * 0.35) * 1.45;
      const cap = new THREE.Mesh(i % 2 === 0 ? shroomCapGeoA : shroomCapGeoB, capMat);
      cap.position.set(bx + leanX, h - 0.015 * sc, bz + leanZ);
      cap.scale.setScalar(sc);
      cap.rotation.set(capTiltX, crng() * Math.PI * 2, capTiltZ);
      cg.add(cap);

      const gill = new THREE.Mesh(gillRingGeo, gillMat);
      gill.position.set(bx + leanX, h - 0.004 * sc, bz + leanZ);
      gill.scale.setScalar(sc * (i % 2 === 0 ? 0.96 : 0.72));
      gill.rotation.set(capTiltX, 0, capTiltZ);
      cg.add(gill);
    }

    // 地面柔和冰青微光晕染（克制通透，非刺眼霓虹圆盘）
    const glowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: tintHex,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glowPool = new THREE.Mesh(glowPoolGeo, glowMat);
    glowPool.scale.setScalar(spread * 2.15 * scale);
    glowPool.position.y = 0.020;
    cg.add(glowPool);

    mushroomAnimators.push({
      capMat,
      glowMat,
      baseIntensity: 0.42,
      baseOpacity: 0.16,
      phase: seed * 1.17,
      tag,
    });
    return cg;
  }

  // 6 处林间古树盘根与溪岸蓝色魔光菌主集群（单源权威生成，避让东移至 (9.60,-2.55) 的石灯、西桥头与南移倒木）
  [
    { x: -4.55, z: -2.62, count: 7, scale: 1.04, spread: 0.54, capHex: 0x9ad8f4, seed: 11 },
    { x: -6.05, z: 2.85, count: 6, scale: 0.96, spread: 0.48, capHex: 0x9ad8f4, seed: 22, tag: 'log' },
    { x: 6.72, z: -2.36, count: 6, scale: 1.00, spread: 0.50, capHex: 0x9ad8f4, seed: 33 },
    { x: -8.45, z: -3.55, count: 7, scale: 1.02, spread: 0.56, capHex: 0x9ad8f4, seed: 44 },
    { x: -12.15, z: -2.55, count: 6, scale: 0.92, spread: 0.46, capHex: 0x9ad8f4, seed: 55 },
    { x: 11.85, z: -3.20, count: 6, scale: 1.00, spread: 0.50, tintHex: 0x38bdf8, capHex: 0x9eddf8, seed: 66 },
  ].forEach((ms) => {
    group.add(buildArcaneMushroomCluster(ms));
  });

  /* ==========================================================================
   * 【二】R5 定制招牌物 ②：长满厚重青苔与积雪的倒木小景（移至 x: -4.25, z: 3.45，彻底避开西桥头青石桥台、树根苔垫与雪堆爪痕！）
   *      深沟壑树皮凹凸空心巨松倒木 + 断口年轮截面 + 厚积雪苔藓层 + 寄生蓝魔菌 + 猎人铁皮提灯与精雕旧皮行囊
   * ========================================================================== */
  const logBaseY = sampleSurfaceY(-4.25, 3.45);
  const fallenLogGroup = new THREE.Group();
  fallenLogGroup.name = 'northforest_fallen_log_vignette';
  fallenLogGroup.position.set(-4.25, logBaseY, 3.45);
  fallenLogGroup.rotation.y = -0.18;
  group.add(fallenLogGroup);

  // 倒木整体落地接触阴影
  fallenLogGroup.add(H.createContactShadowDecal(tracker, {
    width: 3.15, depth: 1.55, opacity: 0.50, y: 0.012, shape: 'oval', color: 0x091322,
  }));

  // 1. 断裂空心巨松倒木主干（深槽凹凸树皮顶点置换 + 根端自然膨大 + 内壁空腔 + 右端年轮横截面 + 左端卷剥树皮裂茬）
  const logLen = 2.55;
  const logOuterGeo = tracker.geo(new THREE.CylinderGeometry(0.35, 0.42, logLen, 22, 14, true));
  const loPos = logOuterGeo.attributes.position;
  for (let i = 0; i < loPos.count; i++) {
    const vx = loPos.getX(i);
    const vy = loPos.getY(i);
    const vz = loPos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const rad = Math.hypot(vx, vz);
    if (rad < 1e-4) continue;
    const tAxis = (vy + logLen * 0.5) / logLen; // 0(根端) -> 1(断口)
    const rootFlare = Math.pow(Math.max(0, 1.0 - tAxis * 3.0), 2) * 0.068;
    const groove = Math.sin(ang * 9 + vy * 1.4) * 0.022 + Math.cos(ang * 15 - vy * 2.1) * 0.011;
    const knot = Math.exp(-Math.pow((vy + 0.32) * 3.2, 2) - Math.pow(Math.sin(ang - 1.1), 2) * 6.0) * 0.042;
    const newR = rad + rootFlare + groove + knot;
    const s = newR / rad;
    const bendZ = Math.sin(tAxis * Math.PI) * 0.045;
    loPos.setXYZ(i, vx * s, vy, vz * s + bendZ);
  }
  logOuterGeo.computeVertexNormals();
  const logOuter = new THREE.Mesh(logOuterGeo, barkMat);
  logOuter.rotation.z = Math.PI * 0.5;
  logOuter.position.set(0, 0.36, 0);
  logOuter.castShadow = true;
  logOuter.receiveShadow = true;
  fallenLogGroup.add(logOuter);

  const logHollow = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, logLen * 0.55, 12, 1, true)),
    hollowInnerMat
  );
  logHollow.rotation.z = Math.PI * 0.5;
  logHollow.position.set(-logLen * 0.23, 0.36, 0);
  fallenLogGroup.add(logHollow);

  // 东端锯切/断裂年轮截面圆盘
  const ringDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.36, 18)), treeRingMat);
  ringDisc.rotation.y = Math.PI * 0.5;
  ringDisc.position.set(logLen * 0.5, 0.36, 0);
  fallenLogGroup.add(ringDisc);

  // 西端有机树皮断裂茬（取代生硬圆锥刺：暗色空腔断口环 + 9 片参差卷剥树皮裂茬与内层心材残茬）
  const rimCollar = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.35, 0.068, 7, 14)),
    barkMat
  );
  rimCollar.rotation.y = Math.PI * 0.5;
  rimCollar.position.set(-logLen * 0.5 + 0.02, 0.36, 0);
  fallenLogGroup.add(rimCollar);

  const barkSlabShape = new THREE.Shape();
  barkSlabShape.moveTo(0, -0.085);
  barkSlabShape.lineTo(0.18, -0.055);
  barkSlabShape.lineTo(0.24, -0.01);
  barkSlabShape.lineTo(0.19, 0.048);
  barkSlabShape.lineTo(0.08, 0.072);
  barkSlabShape.lineTo(0, 0.082);
  barkSlabShape.closePath();
  const barkSlabGeo = tracker.geo(new THREE.ExtrudeGeometry(barkSlabShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  }));
  barkSlabGeo.translate(0, 0, -0.018);

  const splinterSpecs = [
    { ang: 0.12, lenS: 1.05, wS: 1.15, peel: 0.14, mat: barkMat },
    { ang: 0.78, lenS: 0.72, wS: 0.92, peel: -0.06, mat: timberPostMat },
    { ang: 1.48, lenS: 1.18, wS: 1.08, peel: 0.18, mat: barkMat },
    { ang: 2.18, lenS: 0.64, wS: 0.85, peel: 0.08, mat: barkMat },
    { ang: 2.86, lenS: 0.95, wS: 1.02, peel: -0.04, mat: timberPostMat },
    { ang: 3.56, lenS: 0.76, wS: 0.95, peel: 0.12, mat: barkMat },
    { ang: 4.24, lenS: 1.10, wS: 1.12, peel: 0.16, mat: barkMat },
    { ang: 4.96, lenS: 0.68, wS: 0.86, peel: -0.05, mat: timberPostMat },
    { ang: 5.62, lenS: 0.88, wS: 0.98, peel: 0.10, mat: barkMat },
  ];
  for (let sp = 0; sp < splinterSpecs.length; sp++) {
    const ss = splinterSpecs[sp];
    const radialR = ss.mat === timberPostMat ? 0.305 : 0.375;
    const flap = new THREE.Mesh(barkSlabGeo, ss.mat);
    flap.position.set(
      -logLen * 0.5 + 0.02,
      0.36 + Math.sin(ss.ang) * radialR,
      Math.cos(ss.ang) * radialR
    );
    // 令裂茬片顺树干向西(-X)自然伸出并贴环壁微翘剥离
    flap.rotation.order = 'XZY';
    flap.rotation.y = Math.PI;
    flap.rotation.x = ss.ang;
    flap.rotation.z = ss.peel;
    flap.scale.set(ss.lenS, ss.wS, 1.0);
    fallenLogGroup.add(flap);
  }

  // 一截从倒木斜伸出的折断枯松枝
  const stubBranchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.30, 0.50, -0.15),
    new THREE.Vector3(-0.54, 0.90, -0.40),
    new THREE.Vector3(-0.84, 1.16, -0.52),
  ]);
  fallenLogGroup.add(new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(stubBranchCurve, 10, 0.082, 7, false)),
    barkMat
  ));

  // 2. 倒木顶部厚重积雪毯 + 阴湿青苔厚垫
  const logSnowSpine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.04, 0.66, 0.02),
    new THREE.Vector3(-0.28, 0.70, -0.02),
    new THREE.Vector3(0.45, 0.66, 0.03),
    new THREE.Vector3(1.08, 0.62, -0.01),
  ]);
  const logSnowMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(logSnowSpine, 14, 0.21, 8, false)),
    snowMat
  );
  logSnowMesh.scale.set(1.0, 0.46, 1.12);
  logSnowMesh.position.y = 0.38;
  fallenLogGroup.add(logSnowMesh);

  [[-0.64, 0.48, 0.24, 0.48], [0.16, 0.46, -0.25, 0.45], [0.72, 0.42, 0.22, 0.42]].forEach(([mx, my, mz, r]) => {
    const pad = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(r, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      mossPadMat
    );
    pad.scale.set(1.35, 0.42, 0.95);
    pad.position.set(mx, my, mz);
    fallenLogGroup.add(pad);
  });

  // 倒木旁伴生耐寒霜蕨苔丛
  const logMossFern = H.createLayeredFoliageCluster(tracker, {
    variant: 'bush',
    style: 'snowPine',
    width: 1.35,
    height: 0.70,
    depth: 1.00,
    layers: 6,
    swayAmp: 0.042,
    seed: 611,
    withShadow: false,
  });
  logMossFern.position.set(-0.78, 0.0, -0.42);
  fallenLogGroup.add(logMossFern);
  foliageItems.push(logMossFern);

  // 3. 寄生在倒木树皮上的 7 朵发光蓝色魔光菌（与微交互①共振脉冲）
  const logShrooms = buildArcaneMushroomCluster({
    x: -0.12,
    y: 0.62,
    z: 0.08,
    count: 7,
    scale: 0.88,
    spread: 0.42,
    tintHex: 0x38bdf8,
    capHex: 0x9ad8f4,
    seed: 77,
    tag: 'log',
    withGroundShadow: false,
  });
  fallenLogGroup.add(logShrooms);

  // 4. 巡林猎人遗留的铁皮提灯与旧皮行囊（零 PointLight，fog: false 暖琥珀余烬与柔辉晕透雾反衬蓝菌）
  const tinLantern = new THREE.Group();
  tinLantern.position.set(0.76, 0.68, 0.04);
  tinLantern.rotation.y = -0.45;
  const tinBase = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.105, 0.0),
      new THREE.Vector2(0.112, 0.045),
      new THREE.Vector2(0.088, 0.075),
    ], 10)),
    forgedIronMat
  );
  const tinEmberMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4a83a,
    emissive: new THREE.Color(0xff9428),
    emissiveIntensity: 0.88,
    roughness: 0.18,
    clearcoat: 0.72,
    transparent: true,
    opacity: 0.86,
    fog: false,
  }));
  const tinGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.072, 0.16, 8)), tinEmberMat);
  tinGlass.position.y = 0.155;
  const tinHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.115, 0.095, 8)), forgedIronMat);
  tinHood.position.y = 0.27;
  const tinBail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.009, 6, 14, Math.PI)), forgedIronMat);
  tinBail.position.y = 0.25;
  tinBail.rotation.x = 0.42;
  tinLantern.add(tinBase, tinGlass, tinHood, tinBail);
  if (glowDiscTex) {
    const tinHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xff9a2e,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const tinHalo = new THREE.Sprite(tinHaloMat);
    tinHalo.position.set(0, 0.16, 0);
    tinHalo.scale.set(0.62, 0.62, 1);
    tinLantern.add(tinHalo);
  }
  fallenLogGroup.add(tinLantern);

  // 靠在倒木前侧的 3A 精雕旧皮行囊（倒角鞍囊包体 + 弧形皮盖 + 双皮束带与黄铜日字扣 + 绑带油布毛毯卷）
  const satchel = new THREE.Group();
  satchel.position.set(0.60, 0.0, 0.54);
  satchel.rotation.set(-0.22, -0.32, 0.08);
  const bagProfile = new THREE.Shape();
  bagProfile.moveTo(-0.20, 0.02);
  bagProfile.quadraticCurveTo(-0.23, 0.02, -0.23, 0.06);
  bagProfile.lineTo(-0.21, 0.29);
  bagProfile.quadraticCurveTo(-0.20, 0.34, -0.15, 0.34);
  bagProfile.lineTo(0.15, 0.34);
  bagProfile.quadraticCurveTo(0.20, 0.34, 0.21, 0.29);
  bagProfile.lineTo(0.23, 0.06);
  bagProfile.quadraticCurveTo(0.23, 0.02, 0.20, 0.02);
  bagProfile.closePath();
  const bagBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(bagProfile, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.024,
    bevelSegments: 3,
    curveSegments: 8,
  }));
  bagBodyGeo.translate(0, 0, -0.07);
  const bagBody = new THREE.Mesh(bagBodyGeo, wornLeatherMat);
  bagBody.castShadow = true;

  const flapProfile = new THREE.Shape();
  flapProfile.moveTo(-0.21, 0.0);
  flapProfile.lineTo(0.21, 0.0);
  flapProfile.lineTo(0.20, -0.14);
  flapProfile.quadraticCurveTo(0.14, -0.19, 0.0, -0.195);
  flapProfile.quadraticCurveTo(-0.14, -0.19, -0.20, -0.14);
  flapProfile.closePath();
  const flapGeo = tracker.geo(new THREE.ExtrudeGeometry(flapProfile, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 8,
  }));
  const bagFlap = new THREE.Mesh(flapGeo, wornLeatherMat);
  bagFlap.position.set(0, 0.345, 0.095);
  bagFlap.rotation.x = 0.08;
  satchel.add(bagBody, bagFlap);

  // 双垂皮扣带 + 黄铜日字扣环 + 侧边铜环
  const strapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2214,
    roughness: 0.74,
    metalness: 0.08,
  }));
  const strapGeo = tracker.geo(new THREE.BoxGeometry(0.034, 0.24, 0.016));
  const buckleRingGeo = tracker.geo(new THREE.TorusGeometry(0.022, 0.0055, 6, 12));
  [-0.11, 0.11].forEach((sx) => {
    const st = new THREE.Mesh(strapGeo, strapMat);
    st.position.set(sx, 0.23, 0.118);
    const bk = new THREE.Mesh(buckleRingGeo, brassMat);
    bk.scale.set(1.0, 0.82, 1.0);
    bk.position.set(sx, 0.18, 0.128);
    satchel.add(st, bk);
  });
  const sideDRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.005, 6, 12)), brassMat);
  sideDRing.rotation.y = Math.PI * 0.5;
  sideDRing.position.set(0.245, 0.26, 0.01);
  satchel.add(sideDRing);

  // 顶置油布毛毯卷（两端叠层卷边 + 双束紧皮带）
  const bedroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.074, 0.46, 14)), oilclothMat);
  bedroll.rotation.z = Math.PI * 0.5;
  bedroll.position.set(0, 0.405, -0.01);
  satchel.add(bedroll);
  [-0.12, 0.12].forEach((bx) => {
    const cinch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.076, 0.009, 6, 14)), strapMat);
    cinch.rotation.y = Math.PI * 0.5;
    cinch.position.set(bx, 0.405, -0.01);
    satchel.add(cinch);
  });
  satchel.add(H.createContactShadowDecal(tracker, { width: 0.74, depth: 0.58, opacity: 0.40, y: 0.012 }));
  fallenLogGroup.add(satchel);

  // 倒木交互触发时升腾的 24 颗微光蓝菌孢子（预分配 InstancedMesh，零每帧 GC）
  const logSporeCount = 24;
  const logSporeGeo = tracker.geo(new THREE.SphereGeometry(0.034, 6, 6));
  const logSporeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const logSporeInst = new THREE.InstancedMesh(logSporeGeo, logSporeMat, logSporeCount);
  const logSporeData = [];
  for (let i = 0; i < logSporeCount; i++) {
    logSporeData.push({
      ox: (rng() - 0.5) * 1.45,
      oz: (rng() - 0.5) * 0.85,
      ang: rng() * Math.PI * 2,
      spd: 0.55 + rng() * 0.85,
      phase: rng() * Math.PI * 2,
    });
  }
  logSporeInst.position.set(-4.25, logBaseY + 0.52, 3.45);
  logSporeInst.visible = false;
  group.add(logSporeInst);

  /* ==========================================================================
   * 【三】R5 定制招牌物 ③：林间魔兽踪迹雪堆 + 澄岚公会警戒木桩 + 2 盏覆雪引路灯 + 油布巡林手记
   * ========================================================================== */
  const clawSnowTex = createClawSnowMoundTex(THREE, tracker);
  const clawSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: clawSnowTex,
    roughness: 0.78,
    metalness: 0.02,
  }));
  const frostDriftTex = createFeatheredFrostDriftTex(THREE, tracker, 911);
  const frostDriftMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: frostDriftTex,
    color: 0xe2f0fc,
    transparent: true,
    opacity: 0.84,
    roughness: 0.88,
    metalness: 0.01,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  function buildMonsterTrackSnowMound(x, z, ry, seed) {
    const mrng = makeSeededRng(seed * 271);
    const gy = sampleSurfaceY(x, z);
    const mg = new THREE.Group();
    mg.position.set(x, gy, z);
    mg.rotation.y = ry;

    // 底层柔边羽化霜雪裙，令雪堆自然融入冻苔地表
    const apronGeo = tracker.geo(new THREE.PlaneGeometry(2.75, 2.15));
    apronGeo.rotateX(-Math.PI * 0.5);
    const apron = new THREE.Mesh(apronGeo, frostDriftMat);
    apron.position.y = 0.016;
    mg.add(apron);

    const moundGeo = tracker.geo(new THREE.SphereGeometry(0.84, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.50));
    moundGeo.scale(1.24, 0.24, 0.92);
    const mound = new THREE.Mesh(moundGeo, clawSnowMat);
    mound.receiveShadow = true;
    mg.add(mound);

    // 5 枚崩断斜插在雪堆中的寒冰碎刺（呼应寒霜魔狼领地争斗）
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2 + 0.4;
      const r = 0.22 + mrng() * 0.36;
      const shLen = 0.22 + mrng() * 0.28;
      const shard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052 + mrng() * 0.026, shLen, 5)), iceShardMat);
      shard.position.set(Math.cos(a) * r, 0.11 + shLen * 0.30, Math.sin(a) * r);
      shard.rotation.set((mrng() - 0.5) * 0.65, mrng() * Math.PI, (mrng() - 0.5) * 0.65);
      mg.add(shard);
    }

    mg.add(H.createContactShadowDecal(tracker, {
      width: 2.35, depth: 1.85, opacity: 0.40, y: 0.012, color: 0x0b1628,
    }));
    group.add(mg);
    return mg;
  }

  // 主魔兽爪痕雪堆（西移至 -4.70,1.60 避让西桥头石拱与倒木）+ 东侧警示桩旁伴生雪堆（东移至 10.65,2.15 彻底避让巡林桩与书堆）
  buildMonsterTrackSnowMound(-4.70, 1.60, -0.32, 81);
  buildMonsterTrackSnowMound(10.65, 2.15, 0.28, 82);

  // 澄岚公会「北林高危·魔兽出没」精雕巡林旗桩 + 根须木桩书堆（x: 8.35, z: 1.82）
  const guildPostY = sampleSurfaceY(8.35, 1.82);
  const guildPostGroup = new THREE.Group();
  guildPostGroup.name = 'northforest_guild_warning_post';
  guildPostGroup.position.set(8.35, guildPostY, 1.82);
  guildPostGroup.rotation.y = -0.26;
  group.add(guildPostGroup);

  guildPostGroup.add(H.createContactShadowDecal(tracker, {
    width: 2.25, depth: 1.38, opacity: 0.46, y: 0.012, shape: 'rect', color: 0x0a1424,
  }));

  // 遵循全域零警示木牌规范：精雕八棱倒角石础 + 榫卯八角木桩 + 双道锻铁铆钉箍 + 锻铁悬挑挂臂卷草托架 + 澄岚水镇官方挂旗（banner_chenglan_town）
  const postStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x627385,
    bumpMap: bumpBark,
    bumpScale: 0.024,
    roughnessMap: roughBark,
    roughness: 0.92,
    metalness: 0.03,
  }));
  const postPlinthGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.23, 0.12),
    new THREE.Vector2(0.18, 0.19),
    new THREE.Vector2(0.16, 0.30),
    new THREE.Vector2(0.115, 0.34),
    new THREE.Vector2(0.002, 0.34),
  ], 8));
  const postPlinth = new THREE.Mesh(postPlinthGeo, postStoneMat);
  postPlinth.castShadow = true;
  postPlinth.receiveShadow = true;

  const patrolPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.066, 0.094, 2.38, 8)), timberPostMat);
  patrolPost.position.set(0, 1.44, 0);
  patrolPost.castShadow = true;
  const patrolCollarLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.098, 0.102, 0.085, 8)), forgedIronMat);
  patrolCollarLow.position.set(0, 0.40, 0);
  const patrolCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.080, 0.084, 0.11, 8)), forgedIronMat);
  patrolCollar.position.set(0, 2.18, 0);
  const patrolCapRing = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.096, 0.03),
    new THREE.Vector2(0.072, 0.09),
    new THREE.Vector2(0.014, 0.24),
    new THREE.Vector2(0.002, 0.27),
  ], 8)), forgedIronMat);
  patrolCapRing.position.set(0, 2.60, 0);
  // 锻铁旗臂与卷草斜撑（承托挂旗横杆）
  const bannerArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.036, 0.20)), forgedIronMat);
  bannerArm.position.set(0, 2.275, 0.08);
  const scrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.98, 0.06),
    new THREE.Vector3(0, 2.12, 0.14),
    new THREE.Vector3(0, 2.26, 0.11),
  ]);
  const bannerScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 10, 0.011, 6, false)), forgedIronMat);
  guildPostGroup.add(postPlinth, patrolPost, patrolCollarLow, patrolCollar, patrolCapRing, bannerArm, bannerScroll);

  if (typeof H.createHeraldicBannerMesh === 'function') {
    const patrolBanner = H.createHeraldicBannerMesh(tracker, {
      textureKey: 'banner_chenglan_town',
      width: 0.56,
      height: 1.18,
      hemStyle: 'swallowtail',
      pleats: 2,
      foldDepth: 0.036,
      withRod: true,
      withFringe: true,
      withBrackets: false,
      goldColor: 0xd8b460,
      anchor: 'top',
    });
    patrolBanner.position.set(0, 2.26, 0.13);
    guildPostGroup.add(patrolBanner);
  }

  // 警示木桩右旁：根须外张沟壑杉木桩几 + 油布与巡林猎人手记小堆（H.createDetailedBookstack）
  const notesStump = new THREE.Group();
  notesStump.position.set(0.86, 0, -0.26);
  const stumpGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.49, 0.0),
    new THREE.Vector2(0.45, 0.11),
    new THREE.Vector2(0.39, 0.28),
    new THREE.Vector2(0.365, 0.48),
    new THREE.Vector2(0.355, 0.54),
  ], 18));
  const stPos = stumpGeo.attributes.position;
  for (let i = 0; i < stPos.count; i++) {
    const vx = stPos.getX(i);
    const vy = stPos.getY(i);
    const vz = stPos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const rad = Math.hypot(vx, vz);
    if (rad < 1e-4) continue;
    const rootT = Math.max(0, 1.0 - vy / 0.34);
    const flute = (Math.sin(ang * 5 + 0.4) * 0.048 + Math.cos(ang * 9 - 0.8) * 0.018) * (0.28 + rootT * 0.85);
    const s = (rad + flute) / rad;
    stPos.setXYZ(i, vx * s, vy, vz * s);
  }
  stumpGeo.computeVertexNormals();
  const stumpBody = new THREE.Mesh(stumpGeo, barkMat);
  stumpBody.castShadow = true;
  stumpBody.receiveShadow = true;
  const stumpTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.355, 18)), treeRingMat);
  stumpTop.rotation.x = -Math.PI * 0.5;
  stumpTop.position.y = 0.542;
  // 半掩树桩的防水油布（带自然褶皱波动）
  const tarpGeo = tracker.geo(new THREE.CylinderGeometry(0.378, 0.415, 0.24, 16, 4, true, 0, Math.PI * 1.18));
  const tpPos = tarpGeo.attributes.position;
  for (let i = 0; i < tpPos.count; i++) {
    const vx = tpPos.getX(i);
    const vy = tpPos.getY(i);
    const vz = tpPos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const fold = Math.sin(ang * 7.0) * 0.014 * (0.5 - vy / 0.24);
    const rad = Math.hypot(vx, vz);
    if (rad > 1e-4) {
      const s = (rad + fold) / rad;
      tpPos.setXYZ(i, vx * s, vy, vz * s);
    }
  }
  tarpGeo.computeVertexNormals();
  const tarp = new THREE.Mesh(tarpGeo, oilclothMat);
  tarp.position.y = 0.43;
  notesStump.add(stumpBody, stumpTop, tarp);
  notesStump.add(H.createContactShadowDecal(tracker, { width: 1.08, depth: 1.08, opacity: 0.42, y: 0.012 }));

  rangerBookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.76,
    seed: 53,
    withShadow: false,
  });
  rangerBookstack.position.set(-0.08, 0.545, 0.02);
  rangerBookstack.rotation.y = 0.35;
  notesStump.add(rangerBookstack);
  guildPostGroup.add(notesStump);

  // 已精简移除重复弯臂路灯（原 guideLanternSpecs (-6.02,1.66)/(10.35,1.58) 与主场景 5 座北欧石灯重叠挤占），保持东/西林径通透洁净

  /* ==========================================================================
   * 【四】R6 次级微细节与幽林生态（8 簇 3A 体积核心+拱弯球冠叶卡灌木，彻底避让石冢、桥柱与东移石灯）
   * ========================================================================== */
  const woodlandFoliageSpecs = [
    { x: -15.4, z: -2.95, variant: 'bush', style: 'snowPine', color: 0xb2c8d6, w: 1.80, h: 1.00, d: 1.30, seed: 801 },
    { x: -9.65, z: -3.65, variant: 'bush', style: 'snowPine', color: 0x94b2c8, w: 1.46, h: 0.70, d: 1.00, seed: 802 },
    { x: -5.4, z: -3.0, variant: 'bush', style: 'snowPine', color: 0xb0c6d4, w: 1.65, h: 0.96, d: 1.20, seed: 803 },
    { x: -7.68, z: 2.68, variant: 'bush', style: 'snowPine', color: 0x94b2c8, w: 1.32, h: 0.62, d: 0.86, seed: 804 },
    { x: -0.15, z: 3.05, variant: 'bush', style: 'snowPine', color: 0xb0c6d4, w: 1.52, h: 0.86, d: 1.10, seed: 805 },
    { x: 5.35, z: 3.25, variant: 'flowerbed', style: 'frostBloom', color: 0x94b2c8, w: 1.48, h: 0.70, d: 0.96, seed: 806 },
    { x: 11.35, z: -3.35, variant: 'bush', style: 'snowPine', color: 0xb0c6d4, w: 1.88, h: 1.06, d: 1.36, seed: 807 },
    { x: 14.8, z: 2.25, variant: 'flowerbed', style: 'frostBloom', color: 0x94b2c8, w: 1.65, h: 0.74, d: 1.05, seed: 808 },
  ];
  woodlandFoliageSpecs.forEach((fs) => {
    const gy = Math.max(0, sampleTerrainY(fs.x, fs.z));
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: fs.variant,
      style: fs.style,
      width: fs.w,
      height: fs.h,
      depth: fs.d,
      layers: 7,
      color: fs.color,
      swayAmp: 0.036,
      seed: fs.seed,
      withShadow: false,
    });
    cl.add(H.createContactShadowDecal(tracker, {
      width: fs.w * 1.04,
      depth: fs.d * 1.04,
      opacity: 0.50,
      y: 0.016,
      shape: 'oval',
      color: 0x071122,
    }));
    cl.rotation.y = ((fs.seed * 0.6180339887) % 1) * Math.PI * 2;
    cl.position.set(fs.x, gy - 0.02, fs.z);
    group.add(cl);
    foliageItems.push(cl);
  });

  // P1-1: 低矮柔边羽化贴地霜雪带（彻底取代硬边棉花糖雪球 scatterSpecs type:'snow'）
  const frostPatchGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0));
  frostPatchGeo.rotateX(-Math.PI * 0.5);
  const frostDriftZones = [
    { x: -10.4, z: -2.9, count: 14, width: 6.4, depth: 1.6, scale: 1.25, seed: 901 },
    { x: -4.2, z: 2.55, count: 14, width: 5.2, depth: 1.4, scale: 1.18, seed: 902 },
    { x: 8.6, z: 2.25, count: 14, width: 5.0, depth: 1.4, scale: 1.18, seed: 903 },
  ];
  frostDriftZones.forEach((fz) => {
    const drng = makeSeededRng(fz.seed * 733);
    const driftInst = new THREE.InstancedMesh(frostPatchGeo, frostDriftMat, fz.count);
    const tmpObj = new THREE.Object3D();
    for (let i = 0; i < fz.count; i++) {
      const lx = fz.x + (drng() - 0.5) * fz.width;
      const lz = fz.z + (drng() - 0.5) * fz.depth;
      const ly = Math.max(-0.02, sampleSurfaceY(lx, lz)) + 0.015 + (i % 4) * 0.0015;
      const sx = (0.85 + drng() * 0.95) * fz.scale;
      const sz = (0.62 + drng() * 0.72) * fz.scale;
      tmpObj.position.set(lx, ly, lz);
      tmpObj.rotation.set(0, drng() * Math.PI * 2, 0);
      tmpObj.scale.set(sx, 1, sz);
      tmpObj.updateMatrix();
      driftInst.setMatrixAt(i, tmpObj.matrix);
    }
    driftInst.instanceMatrix.needsUpdate = true;
    group.add(driftInst);
  });

  // 林间地面自然散落物：阴湿林苔、覆霜溪石、冷色调落针枯叶
  const scatterSpecs = [
    // 阴湿林苔（紧贴古树盘根、倒木周边与溪桥桥墩）
    { x: -3.4, z: -2.4, opts: { type: 'moss', count: 22, width: 4.4, depth: 1.6, scale: 0.95, color: 0x265644, seed: 911 } },
    { x: -2.9, z: 1.9, opts: { type: 'moss', count: 20, width: 4.2, depth: 1.5, scale: 0.92, color: 0x245242, seed: 912 } },
    { x: 7.4, z: -2.5, opts: { type: 'moss', count: 20, width: 4.4, depth: 1.6, scale: 0.94, color: 0x295a46, seed: 913 } },
    // 覆霜溪石与林径碎砾
    { x: -1.4, z: 1.85, opts: { type: 'stones', count: 24, width: 3.4, depth: 1.6, scale: 0.86, color: 0x6d8299, seed: 921 } },
    { x: 6.2, z: 1.65, opts: { type: 'stones', count: 24, width: 3.4, depth: 1.6, scale: 0.86, color: 0x6d8299, seed: 922 } },
    { x: -7.2, z: -3.2, opts: { type: 'stones', count: 22, width: 5.2, depth: 1.4, scale: 0.84, color: 0x64788d, seed: 923 } },
    // 冷冬风吹落叶与枯松针（压低暖度，自然融入寒林）
    { x: -6.2, z: 1.25, opts: { type: 'leaves', count: 20, width: 6.8, depth: 1.4, scale: 0.82, color: 0x8d8272, seed: 931 } },
    { x: 10.6, z: 1.10, opts: { type: 'leaves', count: 20, width: 6.4, depth: 1.4, scale: 0.82, color: 0x878074, seed: 932 } },
  ];
  scatterSpecs.forEach((sc) => {
    const gy = Math.max(-0.04, sampleSurfaceY(sc.x, sc.z));
    const cl = H.createGroundScatterCluster(tracker, sc.opts);
    cl.position.set(sc.x, gy, sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  });

  /* ==========================================================================
   * 【五】R8 原著剧情 [E] 微交互（2 处，坐标严避既有 4 出口与 4 交互点，间距 >= 2.66m）
   *   1. northforest_log_spores  @ (-2.85, 0.95) r = 1.85（距寒雾草(-1.6,-1.4)=2.66m）
   *   2. northforest_guild_notes @ ( 8.35, 0.78) r = 1.85（距狼踪(5.8,-1.2)=3.23m）
   * ========================================================================== */
  const fxState = {
    logBurstTimer: 0,
    logBurstTotal: 4.4,
    logDialogIdx: 0,

    notesBurstTimer: 0,
    notesBurstTotal: 4.0,
    notesDialogIdx: 0,
  };

  const logSporeLines = [
    '倒木背阴面长满了一簇簇幽蓝色的魔光菌，菌褶里渗着极淡的冰系魔素。这种菌类只会在寒霜魔兽常年歇脚、魔素淤积的腐木上成片冒出来。',
    '雪堆里的爪印很深，边缘还插着几片崩断的寒冰碎刺——像是魔狼领地争斗时蹭掉的。冰刺断口尚且锋利，融水还没把印子糊掉。',
    '倒木旁落着一盏早熄透的铁皮提灯和旧皮囊，扣带被霜雪冻得发硬。多半是哪位澄岚猎人撤离时来不及收拾，回头顺路交给公会前台吧。',
    '指尖离菌伞两寸就能感到一丝凉意。菌丝的荧光在雾里忽明忽暗，倒正好给夜间走这条雾径的人留了半截路标。',
  ];

  const guildNotesLines = [
    '木桩上的警示牌写着「北林高危·魔兽出没」，漆面被风雪剥得发白。油布底下压着几册巡林笔记，纸角虽然受潮，字迹倒还算工整。',
    '翻到最近一页的巡林记录：「霜月以来，溪桥以东狼踪渐稀，反倒是再往东去的萤光林隙夜间魔素格外温和，偶见萤尾羊群下坡饮水。」',
    '笔记夹页里画着一张简略的林间草图，在古松溪桥西岸标了个小圈，旁注写着「寒雾草多生于巨根背风处，切忌连根拔除」。',
    '把油布重新按原样折好压在木桩旁。提灯还亮着一点暖光，等下一班巡林的冒险者路过，大概也能借这点光喘口气。',
  ];

  // P0-5: 压隐裸露调试触发圈与浮空八面体钻石，改为「2.6m 近距柔显 + 飘浮寒霜微尘」
  function addPropMarker(x, z, color) {
    const gy = sampleSurfaceY(x, z);
    const mk = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false, opacity: 0.03 });
    mk.group.position.set(x, gy + 0.015, z);
    let ringUniform = null;
    if (mk.group && Array.isArray(mk.group.children)) {
      for (let i = 0; i < mk.group.children.length; i++) {
        const ch = mk.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          ch.visible = false;
        } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringUniform = ch.material.uniforms.uOpacity;
          ringUniform.value = 0.0;
        }
      }
    }
    group.add(mk.group);

    const motes = [];
    if (glowDiscTex) {
      const mMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      for (let k = 0; k < 5; k++) {
        const sp = new THREE.Sprite(mMat);
        const a = (k / 5) * Math.PI * 2 + x * 0.4;
        const rad = 0.20 + (k % 3) * 0.14;
        const sc = 0.10 + (k % 3) * 0.035;
        sp.scale.set(sc, sc, 1);
        sp.position.set(x + Math.cos(a) * rad, gy + 0.24 + (k / 5) * 0.65, z + Math.sin(a) * rad);
        group.add(sp);
        motes.push({ sprite: sp, baseX: x, baseY: gy, baseZ: z, ang: a, rad, phase: k * 1.25 + x * 0.2, speed: 0.48 + (k % 3) * 0.16 });
      }
    }
    interactMarkers.push({ mk, x, z, ringUniform, motes });
  }
  addPropMarker(-3.85, 1.45, 0x7dd3fc);
  addPropMarker(8.35, 0.78, 0xf6c978);

  const interactables = [
    {
      id: 'northforest_log_spores',
      label: '查验倒木魔光菌与雪堆兽痕',
      prompt: '按 [E] 俯身查验倒木上的蓝光魔菌与雪堆爪痕',
      x: -3.85,
      z: 1.45,
      radius: 1.85,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.logBurstTimer = fxState.logBurstTotal;
        logSporeInst.visible = true;
        playSfx('crystal');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({
          color: 0x38bdf8,
          intensity: 4.5,
          x: -4.10,
          y: 1.35,
          z: 3.10,
        });
        const msg = logSporeLines[fxState.logDialogIdx % logSporeLines.length];
        fxState.logDialogIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'northforest_guild_notes',
      label: '翻看公会警戒桩与巡林手记',
      prompt: '按 [E] 翻看油布包裹的澄岚公会北林巡林手记',
      x: 8.35,
      z: 0.78,
      radius: 1.85,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.notesBurstTimer = fxState.notesBurstTotal;
        playSfx('paper');
        scheduleEvent(0.26, () => playSfx('chime'));
        triggerAtmospherePulse({
          color: 0xfde68a,
          intensity: 3.9,
          x: 8.45,
          y: 1.55,
          z: 1.72,
        });
        const msg = guildNotesLines[fxState.notesDialogIdx % guildNotesLines.length];
        fxState.notesDialogIdx++;
        notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【六】实时动态更新循环 update(dt, elapsed, env)（全程零每帧 GC）与 dispose()
   * ========================================================================== */
  const dummy = new THREE.Object3D();
  const flutterEnv = { windStrength: 0.55 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.25;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor ?? 1.0;
    const fog = safeEnv.fogDensity ?? 0.85;

    // 1. 延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互共鸣强度衰减
    let logBoost = 0;
    if (fxState.logBurstTimer > 0) {
      fxState.logBurstTimer = Math.max(0, fxState.logBurstTimer - safeDt);
      const t = 1 - fxState.logBurstTimer / fxState.logBurstTotal;
      logBoost = Math.sin(t * Math.PI);
      logSporeMat.opacity = logBoost * 0.90;
      for (let i = 0; i < logSporeCount; i++) {
        const sd = logSporeData[i];
        const a = sd.ang + elapsed * 1.4;
        dummy.position.set(
          sd.ox + Math.cos(a) * (0.14 + t * 0.45),
          t * 1.95 * sd.spd,
          sd.oz + Math.sin(a) * (0.12 + t * 0.35)
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar((1 - t * 0.48) * (0.72 + 0.35 * Math.sin(elapsed * 5.2 + sd.phase)));
        dummy.updateMatrix();
        logSporeInst.setMatrixAt(i, dummy.matrix);
      }
      logSporeInst.instanceMatrix.needsUpdate = true;
      if (fxState.logBurstTimer <= 0) logSporeInst.visible = false;
    }

    let notesBoost = 0;
    if (fxState.notesBurstTimer > 0) {
      fxState.notesBurstTimer = Math.max(0, fxState.notesBurstTimer - safeDt);
      notesBoost = Math.sin((1 - fxState.notesBurstTimer / fxState.notesBurstTotal) * Math.PI);
    }

    // 3. 发光蓝色魔光菌柔和呼吸发光（日常保持 0.45..0.65 雅致幽光，零塑料过曝）
    const nightBoost = 0.84 + night * 0.16 + dusk * 0.08 + fog * 0.06;
    for (let i = 0; i < mushroomAnimators.length; i++) {
      const m = mushroomAnimators[i];
      const tagBoost = m.tag === 'log' ? logBoost : 0;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 1.85 + m.phase);
      m.capMat.emissiveIntensity = (m.baseIntensity * nightBoost + tagBoost * 0.72) * breath;
      m.glowMat.opacity = Math.min(0.42, (m.baseOpacity * (0.82 + night * 0.24) + tagBoost * 0.18) * breath);
    }

    // 4. 倒木铁皮提灯暖琥珀余烬与碎冰微光（严控 emissiveIntensity <= 1.02 防过曝烧白）
    tinEmberMat.emissiveIntensity = Math.min(1.02, 0.76 + 0.14 * Math.sin(elapsed * 3.6) + logBoost * 0.16);
    iceShardMat.emissiveIntensity = 0.28 + night * 0.24 + logBoost * 0.72 + Math.sin(elapsed * 2.4) * 0.08;

    // 5. 巡林手记书签微动、耐寒冰蕨与地面落叶林风呼吸（零每帧对象分配）
    if (rangerBookstack) rangerBookstack.update(elapsed);
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnv.windStrength = notesBoost > 0.05 || logBoost > 0.05 ? Math.max(wind, 0.58) : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    // 6. 微交互近距柔显指引标（远距地板环 <= 0.03，进入 2.6m 柔和显现）+ 飘浮寒霜微尘
    const hasPlayer = typeof safeEnv.playerX === 'number' && typeof safeEnv.playerZ === 'number';
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed);
      let prox = 0;
      if (hasPlayer) {
        const d = Math.hypot(safeEnv.playerX - im.x, safeEnv.playerZ - im.z);
        prox = Math.max(0, Math.min(1, 1 - (d - 0.85) / 1.75));
      }
      if (im.ringUniform) {
        im.ringUniform.value = 0.018 + prox * 0.20;
      }
      for (let k = 0; k < im.motes.length; k++) {
        const mt = im.motes[k];
        const a = mt.ang + elapsed * mt.speed;
        const hCycle = ((elapsed * 0.26 + mt.phase) % 1.0);
        mt.sprite.position.set(
          mt.baseX + Math.cos(a) * mt.rad,
          mt.baseY + 0.18 + hCycle * 0.72,
          mt.baseZ + Math.sin(a) * mt.rad
        );
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = 0; i < maskedOriginals.length; i++) {
      try {
        maskedOriginals[i].obj.visible = maskedOriginals[i].prevVisible;
      } catch (_) {}
    }
    maskedOriginals.length = 0;
    mushroomAnimators.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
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
