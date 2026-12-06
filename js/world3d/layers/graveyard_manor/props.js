/**
 * js/world3d/layers/graveyard_manor/props.js
 * 白昼里的夜 · 西林引水渠与公爵墓园（graveyard_manor）— 英雄级细致物品景与原著悬疑微交互层
 *
 * 严格遵循零 import、零新增 PointLight、update 零每帧 GC、无 DOM 安全退化铁律：
 *   - R5 英雄景 1（x: 6.65, z: -1.92）：精雕白色雪瓷大理石家族纪念碑（斜角 ExtrudeGeometry + 手绘威斯特利亚碑铭冰晶浮雕）
 *                                      + 一对 LatheGeometry 雕花白石花瓮 + 麻绳系扎百合与风铃草鲜花束 + 三支微颤白蜡烛
 *   - R5 英雄景 2（x: -14.85, z: -0.78）：守墓铸铁提灯柱（withLight:false）+ 青石案墩 + 贴地古铜提灯 + 潮湿墓园名册簿
 *                                       + 沾泥暗红漆封残函 + 漆黑寒鸦羽
 *   - R5 英雄景 3（x: -4.74, z: -2.18 & x: 2.95, z: -1.65）：古引水渠 LatheGeometry 雕花水位石标（水渍刻度）
 *                                       + 精雕苔石弧腿长椅 + 微颤守墓铜提灯与翻开巡夜名册 + 铸铁灯柱
 *   - R6 次级微细节：冷杉矮灌丛、暗青垂藤、散落冷白百合花瓣（严禁亮粉）、湿枯叶、深青苔藓、风化碎石与残页
 *   - R8 3 处原著悬疑静谧质感 [E] 微交互（严格避开既有 4 交互 / 3 出口 / 罗文 NPC）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 1. 白色雪瓷大理石家族纪念碑高清碑铭与雪花百合冰晶浮雕 CanvasTexture */
function createMemorialInscriptionTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 576);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 0, 576);
  bg.addColorStop(0, '#eef3fa');
  bg.addColorStop(0.60, '#dce5f2');
  bg.addColorStop(1, '#b8c6d8');
  g.fillStyle = bg;
  g.fillRect(0, 0, 384, 576);

  // 细腻大理石冷灰脉纹与底部微湿苔迹
  for (let i = 0; i < 420; i++) {
    const px = Math.abs((Math.sin(i * 19.7) * 8191) % 1) * 384;
    const py = Math.abs((Math.cos(i * 43.1) * 6133) % 1) * 576;
    g.fillStyle = py > 460 ? 'rgba(54, 82, 76, 0.14)' : 'rgba(100, 118, 144, 0.08)';
    g.fillRect(px, py, 3 + (i % 5), 2 + (i % 4));
  }

  // 尖拱内框浮雕双线
  g.strokeStyle = '#6c7e98';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(32, 540);
  g.lineTo(32, 165);
  g.quadraticCurveTo(32, 54, 192, 28);
  g.quadraticCurveTo(352, 54, 352, 165);
  g.lineTo(352, 540);
  g.closePath();
  g.stroke();

  g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(44, 528);
  g.lineTo(44, 172);
  g.quadraticCurveTo(44, 70, 192, 46);
  g.quadraticCurveTo(340, 70, 340, 172);
  g.lineTo(340, 528);
  g.closePath();
  g.stroke();

  // 威斯特利亚六瓣冰晶雪花百合浮雕徽记
  const cx = 192;
  const cy = 148;
  g.strokeStyle = '#506480';
  g.lineWidth = 3;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48);
    g.stroke();
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28, 10, 4.5, a, 0, Math.PI * 2);
    g.fillStyle = 'rgba(240, 248, 255, 0.85)';
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.arc(cx, cy, 10, 0, Math.PI * 2);
  g.fillStyle = '#dbeafe';
  g.fill();
  g.stroke();

  // 拉丁与西幻手刻铭文
  g.fillStyle = '#334155';
  g.textAlign = 'center';
  g.font = 'bold 26px Georgia, serif';
  g.fillText('VESTERIA', 192, 254);
  g.font = 'italic 17px Georgia, serif';
  g.fillText('SUB LUNA ARGENTEA', 192, 286);

  g.strokeStyle = '#7c8ea8';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(84, 310);
  g.lineTo(300, 310);
  g.stroke();

  g.font = '16px Georgia, serif';
  g.fillStyle = '#3e4f68';
  const lines = [
    'IN MEMORIAM SILENTII',
    'LILIA ALBA IN NEBULA',
    'QUI UMBRAM OBSERVAT',
    'NON OBLIVISCITUR',
  ];
  for (let i = 0; i < lines.length; i++) {
    g.fillText(lines[i], 192, 354 + i * 36);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 2. 沾泥暗红漆封残函 CanvasTexture */
function createMuddyLetterTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 320);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 256, 320);
  bg.addColorStop(0, '#e9dfc9');
  bg.addColorStop(1, '#cfc0a2');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 320);

  // 潮湿水渍与冷褐泥点
  const stain = g.createRadialGradient(196, 245, 8, 196, 245, 78);
  stain.addColorStop(0, 'rgba(62, 50, 40, 0.65)');
  stain.addColorStop(0.65, 'rgba(84, 72, 58, 0.28)');
  stain.addColorStop(1, 'rgba(84, 72, 58, 0)');
  g.fillStyle = stain;
  g.fillRect(0, 0, 256, 320);

  g.strokeStyle = 'rgba(71, 85, 105, 0.45)';
  g.lineWidth = 2;
  g.strokeRect(14, 14, 228, 292);

  g.fillStyle = '#293548';
  g.font = 'italic 16px Georgia, serif';
  const rows = [
    'West Aqueduct Log —',
    'Rain ceased at XI.',
    'Gate latch unbroken,',
    'yet boots left no',
    'clay upon the verge...',
  ];
  for (let i = 0; i < rows.length; i++) {
    g.fillText(rows[i], 26, 62 + i * 32);
  }
  // 细手写涂改线
  g.strokeStyle = 'rgba(41, 53, 72, 0.55)';
  g.beginPath();
  g.moveTo(26, 194);
  g.lineTo(168, 192);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3. 漆黑寒鸦羽冷蓝光泽羽片 CanvasTexture */
function createCrowFeatherTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 256);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;
  g.clearRect(0, 0, 128, 256);

  // 羽片廓形（墨黑偏冷靛金属光泽）
  const grad = g.createLinearGradient(24, 12, 104, 236);
  grad.addColorStop(0.0, '#101624');
  grad.addColorStop(0.45, '#1d2b45');
  grad.addColorStop(0.82, '#0d111a');
  grad.addColorStop(1.0, '#1c2436');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(64, 14);
  g.quadraticCurveTo(106, 64, 94, 176);
  g.quadraticCurveTo(80, 212, 64, 224);
  g.quadraticCurveTo(46, 212, 34, 174);
  g.quadraticCurveTo(22, 68, 64, 14);
  g.closePath();
  g.fill();

  // 细密羽枝纹理与羽轴
  g.strokeStyle = 'rgba(148, 184, 232, 0.22)';
  g.lineWidth = 1.2;
  for (let y = 32; y < 210; y += 9) {
    g.beginPath();
    g.moveTo(64, y);
    g.lineTo(92, y - 10);
    g.moveTo(64, y);
    g.lineTo(36, y - 10);
    g.stroke();
  }
  g.strokeStyle = '#94a3b8';
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(64, 20);
  g.lineTo(64, 248);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 4. 古引水渠石雕水位标尺 CanvasTexture（清晰阴刻罗马数字水位标 + 青苔高水位渍） */
function createWaterGaugeTex(THREE, tracker) {
  const c = makeSafeCanvas(192, 512);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  // 上部风化石灰岩 -> 下部潮湿青苔水渍渐变
  const bg = g.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0.0, '#b8c4d4');
  bg.addColorStop(0.52, '#8d9cb0');
  bg.addColorStop(0.74, '#4c6564');
  bg.addColorStop(1.0, '#24383c');
  g.fillStyle = bg;
  g.fillRect(0, 0, 192, 512);

  // 凹槽外框与明暗斜面高光
  g.strokeStyle = '#243244';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 176, 496);
  g.strokeStyle = 'rgba(236, 245, 255, 0.55)';
  g.lineWidth = 2;
  g.strokeRect(16, 16, 160, 480);

  // 顶部威斯特利亚冰菱水纹徽记
  g.strokeStyle = '#1e293b';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(96, 30);
  g.lineTo(118, 56);
  g.lineTo(96, 82);
  g.lineTo(74, 56);
  g.closePath();
  g.stroke();

  // 清晰高对比阴刻罗马数字水位刻度（IV -> I）
  const marks = ['IV', 'III', 'II', 'I'];
  g.font = 'bold 30px Georgia, serif';
  g.textAlign = 'right';
  for (let i = 0; i < marks.length; i++) {
    const y = 136 + i * 92;
    g.strokeStyle = 'rgba(241, 248, 255, 0.55)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(22, y + 1.5);
    g.lineTo(96, y + 1.5);
    g.stroke();
    g.strokeStyle = '#0f172a';
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(22, y);
    g.lineTo(96, y);
    g.stroke();

    // 细半刻度
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(22, y + 46);
    g.lineTo(66, y + 46);
    g.stroke();

    g.fillStyle = 'rgba(240, 247, 255, 0.65)';
    g.fillText(marks[i], 169, y + 11.5);
    g.fillStyle = '#0f172a';
    g.fillText(marks[i], 167, y + 10);
  }

  // 明显湿润高水位横渍线
  g.fillStyle = 'rgba(18, 38, 48, 0.52)';
  g.fillRect(14, 342, 164, 16);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 4B. 提灯玻璃暖琥珀/月蓝径向烛芯柔光贴图（防止玻璃块裁剪为纯白 #FFFFFF） */
function createPropsLanternGlassTex(THREE, tracker, warm = true) {
  const c = makeSafeCanvas(128, 192);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;
  const rad = g.createRadialGradient(64, 102, 8, 64, 96, 88);
  if (warm) {
    rad.addColorStop(0.0, '#fff0be');
    rad.addColorStop(0.32, '#eba848');
    rad.addColorStop(0.72, '#a35618');
    rad.addColorStop(1.0, '#4d260b');
  } else {
    rad.addColorStop(0.0, '#e4f5ff');
    rad.addColorStop(0.34, '#84c0f0');
    rad.addColorStop(0.72, '#3a689c');
    rad.addColorStop(1.0, '#1c304c');
  }
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 192);
  g.strokeStyle = 'rgba(20, 24, 34, 0.68)';
  g.lineWidth = 4;
  g.strokeRect(2, 2, 124, 188);
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 96);
  g.lineTo(128, 96);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 倒角风化石灰岩条块辅助（用于精雕线索石墩与嵌壁水标框，彻底告别 3-box Minecraft 堆叠） */
function createChamferedPlinthBlock(THREE, tracker, w, h, d, bevel = 0.024) {
  const bv = Math.min(bevel, w * 0.2, h * 0.24, d * 0.24);
  const hw = Math.max(0.012, w * 0.5 - bv);
  const hh = Math.max(0.012, h * 0.5 - bv);
  const innerD = Math.max(0.012, d - bv * 2);
  const sh = new THREE.Shape();
  sh.moveTo(-hw, -hh);
  sh.lineTo(hw, -hh);
  sh.lineTo(hw, hh);
  sh.lineTo(-hw, hh);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: innerD,
    bevelEnabled: true,
    bevelThickness: bv,
    bevelSize: bv,
    bevelSegments: 2,
    curveSegments: 2,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 5. 翻开的守墓巡夜名册簿内页 CanvasTexture */
function createNightLedgerTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 256);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  g.fillStyle = '#ebe1cc';
  g.fillRect(0, 0, 384, 256);
  // 中缝折影
  const crease = g.createLinearGradient(178, 0, 206, 0);
  crease.addColorStop(0, 'rgba(30,41,59,0)');
  crease.addColorStop(0.5, 'rgba(30,41,59,0.28)');
  crease.addColorStop(1, 'rgba(30,41,59,0)');
  g.fillStyle = crease;
  g.fillRect(178, 0, 28, 256);

  // 左页表格与巡夜时刻
  g.strokeStyle = 'rgba(71, 85, 105, 0.42)';
  g.lineWidth = 1.5;
  for (let y = 44; y <= 212; y += 28) {
    g.beginPath();
    g.moveTo(20, y);
    g.lineTo(174, y);
    g.moveTo(210, y);
    g.lineTo(364, y);
    g.stroke();
  }
  g.fillStyle = '#253247';
  g.font = 'bold 14px Georgia, serif';
  g.fillText('VIGIL LEDGER', 34, 34);
  g.fillText('AQUEDUCT MARK', 220, 34);

  g.font = '13px Georgia, serif';
  g.fillText('21:00  Gate Sealed', 24, 66);
  g.fillText('22:00  Heavy Fog', 24, 94);
  g.fillText('23:00  [  — — —  ]', 24, 122);
  g.fillText('00:15  Crow Alarm', 24, 150);

  g.fillText('Mark II+  Steady', 214, 66);
  g.fillText('Rain eased 23:10', 214, 94);
  g.fillStyle = '#7f1d1d';
  g.fillText('Note: Cold wax', 214, 150);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 构造精致古铜手提守墓提灯（零 PointLight，返回 flame/glassMat 供微颤呼吸） */
function buildHandCopperLantern(THREE, tracker, copperMat, ironMat, glowColor = 0xffcf78) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.115, 0.0),
      new THREE.Vector2(0.105, 0.045),
      new THREE.Vector2(0.085, 0.075),
      new THREE.Vector2(0.095, 0.09),
    ], 10)),
    copperMat
  );
  const glassTex = createPropsLanternGlassTex(THREE, tracker, true);
  const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: glassTex,
    color: 0xf4d29a,
    emissive: new THREE.Color(glowColor),
    emissiveMap: glassTex,
    emissiveIntensity: 0.92,
    roughness: 0.22,
    clearcoat: 0.65,
    transparent: true,
    opacity: 0.86,
  }));
  const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.072, 0.20, 6)), glassMat);
  glass.position.y = 0.185;
  const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.125, 0.11, 6)), copperMat);
  hood.position.y = 0.335;
  const bail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.078, 0.009, 6, 14, Math.PI)), ironMat);
  bail.position.y = 0.37;

  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff0b2 }));
  const flame = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.022, 0.024),
      new THREE.Vector2(0.016, 0.056),
      new THREE.Vector2(0.002, 0.092),
    ], 8)),
    flameMat
  );
  flame.position.y = 0.135;

  // 4 根铜角棱
  const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.22, 5));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, copperMat);
    rib.position.set(Math.cos(a) * 0.084, 0.185, Math.sin(a) * 0.084);
    g.add(rib);
  }
  g.add(base, glass, hood, bail, flame);
  return { group: g, flame, glassMat };
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'graveyard_manor_props_layer';

  // 安全延迟事件队列（update 驱动，dispose 清空）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 贴图（严禁塞入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const snowMarbleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xecf2fa,
    bumpMap: bumpAshlar,
    bumpScale: 0.012,
    roughnessMap: roughAshlar,
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7a899e,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.78,
    metalness: 0.06,
  }));

  const mossStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c7072,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x181f2c,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.40,
    metalness: 0.86,
  }));

  const agedCopperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8b6746,
    roughness: 0.42,
    metalness: 0.78,
  }));

  const silverAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb9cce2,
    roughness: 0.32,
    metalness: 0.76,
  }));

  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfaf5e6, roughness: 0.56 }));
  const lilyPetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.24,
    roughness: 0.38,
    side: THREE.DoubleSide,
  }));
  const bluebellMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.22,
    roughness: 0.44,
    side: THREE.DoubleSide,
  }));
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x264d42, roughness: 0.76 }));
  const twineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb59c76, roughness: 0.88 }));
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8c1d2c, roughness: 0.36, metalness: 0.10 }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const carvedLanterns = [];
  const handLanterns = [];
  const candleFlames = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.32, 22));
  poolGeo.rotateX(-Math.PI * 0.5);

  /* ==========================================================================
   * 【一】R5 英雄级物品景 1：精雕白色大理石家族纪念碑与鲜花束祭台
   *       位置：(6.65, 0, -1.92) — 墓园西前庭开阔石坪，避开主碑交互(9.8,-1.4)与所有古碑
   * ========================================================================== */
  const memorialGroup = new THREE.Group();
  memorialGroup.name = 'graveyard_white_memorial';
  memorialGroup.position.set(6.65, 0, -1.92);
  memorialGroup.rotation.y = -0.06;
  group.add(memorialGroup);

  memorialGroup.add(H.createContactShadowDecal(tracker, { w: 2.95, d: 1.72, opacity: 0.48, shape: 'rect' }));

  // 两级带倒角白色雪瓷大理石祭坛基座
  const baseTier1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.36, 0.20, 1.24)), weatheredStoneMat);
  baseTier1.position.y = 0.10;
  baseTier1.receiveShadow = true;
  const baseTier2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.22, 0.88)), snowMarbleMat);
  baseTier2.position.set(0, 0.31, -0.08);
  baseTier2.castShadow = true;
  baseTier2.receiveShadow = true;
  memorialGroup.add(baseTier1, baseTier2);

  // 多部件斜角 ExtrudeGeometry 哥特白色大理石碑身
  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.58, 0);
  steleShape.lineTo(-0.58, 1.32);
  steleShape.quadraticCurveTo(-0.58, 1.88, 0, 2.12);
  steleShape.quadraticCurveTo(0.58, 1.88, 0.58, 1.32);
  steleShape.lineTo(0.58, 0);
  steleShape.closePath();

  const steleGeo = tracker.geo(new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 22,
  }));
  steleGeo.translate(0, 0, -0.13);
  const steleBody = new THREE.Mesh(steleGeo, snowMarbleMat);
  steleBody.position.set(0, 0.42, -0.14);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;
  memorialGroup.add(steleBody);

  // 碑面高清威斯特利亚碑铭与冰晶浮雕纹理面板
  const memorialTex = createMemorialInscriptionTex(THREE, tracker);
  const steleFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.96, 1.48)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: memorialTex, roughness: 0.56, metalness: 0.04 }))
  );
  steleFace.position.set(0, 1.24, 0.036);
  memorialGroup.add(steleFace);

  // 顶部冰晶菱十字饰件
  const crossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.48, 0.08)), snowMarbleMat);
  crossV.position.set(0, 2.74, -0.14);
  const crossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.075, 0.08)), snowMarbleMat);
  crossH.position.set(0, 2.82, -0.14);
  const crossGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), silverAccentMat);
  crossGem.position.set(0, 2.82, -0.09);
  memorialGroup.add(crossV, crossH, crossGem);

  // 一对 LatheGeometry 雕花白色大理石高脚花瓮（立于碑侧）
  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.14, 0.06),
    new THREE.Vector2(0.07, 0.14),
    new THREE.Vector2(0.095, 0.24),
    new THREE.Vector2(0.185, 0.36),
    new THREE.Vector2(0.20, 0.48),
    new THREE.Vector2(0.155, 0.54),
    new THREE.Vector2(0.21, 0.60),
    new THREE.Vector2(0.17, 0.61),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 16));
  const urnBandGeo = tracker.geo(new THREE.TorusGeometry(0.195, 0.012, 6, 18));
  [-0.96, 0.96].forEach((ux, uIdx) => {
    const ug = new THREE.Group();
    ug.position.set(ux, 0.20, 0.08);
    const urnMesh = new THREE.Mesh(urnGeo, snowMarbleMat);
    urnMesh.castShadow = true;
    const band = new THREE.Mesh(urnBandGeo, silverAccentMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.44;
    const urnBloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.52,
      height: 0.44,
      depth: 0.52,
      layers: 5,
      color: 0xe6f2ff,
      swayAmp: 0.036,
      seed: 105 + uIdx * 11,
      withShadow: false,
    });
    urnBloom.position.y = 0.56;
    ug.add(urnMesh, band, urnBloom);
    foliageItems.push(urnBloom);
    memorialGroup.add(ug);
  });

  // 碑前石案上麻绳系扎的洁白百合与风铃草鲜花束（多瓣精雕）
  const bouquet = new THREE.Group();
  bouquet.position.set(0.02, 0.22, 0.36);
  const twineKnot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.014, 6, 14)), twineMat);
  twineKnot.rotation.x = Math.PI * 0.42;
  twineKnot.position.set(0, 0.08, 0.09);
  bouquet.add(twineKnot);

  const lilyOffsets = [
    [-0.14, 0.20, -0.05, 0.22, -0.35],
    [0.0, 0.25, -0.08, 0.14, 0.04],
    [0.14, 0.20, -0.04, 0.24, 0.38],
    [-0.07, 0.16, 0.04, 0.34, -0.22],
    [0.08, 0.17, 0.04, 0.32, 0.26],
  ];
  const petalGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.115, 5));
  lilyOffsets.forEach(([lx, ly, lz, rx, rz], idx) => {
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.011, 0.32, 5)), stemMat);
    stem.position.set(lx * 0.65, ly - 0.10, lz + 0.05);
    stem.rotation.set(rx + 0.45, 0, rz * 0.5);
    bouquet.add(stem);

    const head = new THREE.Group();
    head.position.set(lx, ly, lz);
    head.rotation.set(rx, idx * 0.6, rz);
    const isBluebell = idx >= 3;
    const mat = isBluebell ? bluebellMat : lilyPetalMat;
    const pCount = isBluebell ? 4 : 6;
    for (let p = 0; p < pCount; p++) {
      const a = (p / pCount) * Math.PI * 2;
      const pet = new THREE.Mesh(petalGeo, mat);
      pet.position.set(Math.cos(a) * 0.032, 0.02, Math.sin(a) * 0.032);
      pet.rotation.set(Math.sin(a) * 0.65, a, -Math.cos(a) * 0.65);
      if (isBluebell) pet.scale.setScalar(0.76);
      head.add(pet);
    }
    bouquet.add(head);
  });
  memorialGroup.add(bouquet);

  // 三支微颤白蜡烛（零 PointLight，配暖白自发光焰心与贴地柔光晕）
  const flameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.020, 0.022),
    new THREE.Vector2(0.015, 0.058),
    new THREE.Vector2(0.002, 0.095),
  ], 8));
  const cFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  [[-0.48, 0.24, 0.38], [-0.36, 0.16, 0.44], [0.46, 0.20, 0.40]].forEach(([cx, ch, cz], idx) => {
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, ch, 8)), waxMat);
    wax.position.set(cx, 0.20 + ch * 0.5, cz);
    const fl = new THREE.Mesh(flameGeo, cFlameMat);
    fl.position.set(cx, 0.20 + ch + 0.01, cz);
    memorialGroup.add(wax, fl);
    candleFlames.push({ mesh: fl, baseScale: 1.0, phase: idx * 1.9, tag: 'memorial' });
  });

  const memorialPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const memorialPool = new THREE.Mesh(poolGeo, memorialPoolMat);
  memorialPool.position.set(0, 0.016, 0.46);
  memorialGroup.add(memorialPool);

  /* ==========================================================================
   * 【二】R5 英雄级物品景 2：守墓铸铁提灯与血案推理线索角
   *       位置：(-14.85, 0, -0.78) — 默认出生点左前方黄金位置，离时钟交互(-11.8,0.8) 3.43m
   * ========================================================================== */
  const clueGroup = new THREE.Group();
  clueGroup.name = 'graveyard_clue_corner';
  clueGroup.position.set(-14.85, 0, -0.78);
  group.add(clueGroup);

  // 1. 车床雕花守墓铸铁弯臂提灯柱（withLight: false，零新增 PointLight）
  const clueLanternPost = H.createCarvedLanternPost(tracker, {
    height: 2.68,
    style: 'curved',
    color: 0xffcf7a,
    ironColor: 0x161c26,
    goldTrim: false,
    withLight: false,
    withShadow: true,
    scale: 1.0,
  });
  clueLanternPost.position.set(-0.62, 0, -0.22);
  clueLanternPost.rotation.y = -0.35;
  clueGroup.add(clueLanternPost);

  const cluePoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffcf7a,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const cluePool = new THREE.Mesh(poolGeo, cluePoolMat);
  cluePool.position.set(-0.08, 0.015, 0.05);
  clueGroup.add(cluePool);
  carvedLanterns.push({ post: clueLanternPost, poolMat: cluePoolMat, phase: 0.5, tag: 'clue' });

  // 为灯柱玻璃罩注入暖琥珀/月蓝径向芯光纹理，避免纯白裁剪过曝
  const sharedWarmGlassTex = createPropsLanternGlassTex(THREE, tracker, true);
  const sharedCoolGlassTex = createPropsLanternGlassTex(THREE, tracker, false);
  function softenLanternPostGlass(postObj, isWarm = true) {
    if (!postObj || typeof postObj.traverse !== 'function') return;
    const gTex = isWarm ? sharedWarmGlassTex : sharedCoolGlassTex;
    postObj.traverse((ch) => {
      if (!ch || !ch.isMesh || !ch.material || !ch.material.transparent) return;
      if (ch.material.isMeshStandardMaterial && ch.material.emissiveIntensity > 0.5) {
        if (gTex) {
          ch.material.map = gTex;
          ch.material.emissiveMap = gTex;
        }
        ch.material.color.setHex(isWarm ? 0xf6cf94 : 0xc8e4ff);
        ch.material.emissiveIntensity = 0.88;
        ch.material.needsUpdate = true;
      }
    });
  }
  softenLanternPostGlass(clueLanternPost, true);

  // 2. 精雕倒角石灰岩层砌方墩案几（五级线脚底座 + 阴槽雕板墩身 + 悬挑倒角檐板，顶面精确齐平 y=0.750）
  const plinthGroup = new THREE.Group();
  plinthGroup.position.set(0.24, 0, 0.08);
  plinthGroup.rotation.y = 0.22;
  plinthGroup.add(H.createContactShadowDecal(tracker, { w: 1.28, d: 1.06, opacity: 0.46, shape: 'rect' }));

  const plinthFooting = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 1.04, 0.11, 0.86, 0.022), mossStoneMat);
  plinthFooting.position.y = 0.055;
  plinthFooting.receiveShadow = true;

  const plinthMolding = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.92, 0.09, 0.74, 0.020), weatheredStoneMat);
  plinthMolding.position.y = 0.155;
  plinthMolding.receiveShadow = true;

  const plinthShaft = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.78, 0.36, 0.62, 0.022), weatheredStoneMat);
  plinthShaft.position.y = 0.38;
  plinthShaft.castShadow = true;
  plinthShaft.receiveShadow = true;

  // 四面内嵌阴槽雕板（赋予真实欧式石墩浮雕光影层次）
  const sideRecessFB = createChamferedPlinthBlock(THREE, tracker, 0.52, 0.22, 0.035, 0.008);
  const sideRecessLR = createChamferedPlinthBlock(THREE, tracker, 0.035, 0.22, 0.38, 0.008);
  [-0.305, 0.305].forEach((rz) => {
    const pan = new THREE.Mesh(sideRecessFB, mossStoneMat);
    pan.position.set(0, 0.38, rz);
    plinthGroup.add(pan);
  });
  [-0.385, 0.385].forEach((rx) => {
    const pan = new THREE.Mesh(sideRecessLR, mossStoneMat);
    pan.position.set(rx, 0.38, 0);
    plinthGroup.add(pan);
  });

  const plinthNeck = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.88, 0.06, 0.72, 0.015), mossStoneMat);
  plinthNeck.position.y = 0.59;

  const plinthCap = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 1.02, 0.12, 0.84, 0.024), snowMarbleMat);
  plinthCap.position.y = 0.69;
  plinthCap.castShadow = true;
  plinthCap.receiveShadow = true;

  plinthGroup.add(plinthFooting, plinthMolding, plinthShaft, plinthNeck, plinthCap);

  // 墩上潮湿墓园名册簿与旧书堆（H.createDetailedBookstack）
  const clueBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.72,
    seed: 29,
    withShadow: false,
  });
  clueBooks.position.set(-0.22, 0.752, -0.06);
  clueBooks.rotation.y = 0.18;
  plinthGroup.add(clueBooks);

  // 墩上贴地古铜守墓提灯
  const clueCopperLantern = buildHandCopperLantern(THREE, tracker, agedCopperMat, ironMat, 0xffcc70);
  clueCopperLantern.group.position.set(0.28, 0.752, -0.18);
  clueCopperLantern.group.rotation.y = -0.4;
  plinthGroup.add(clueCopperLantern.group);
  handLanterns.push({ ...clueCopperLantern, phase: 1.2, tag: 'clue' });

  // 墩前沾泥的暗红漆封残函（带立体朱红火漆印）
  const letterGeo = tracker.geo(new THREE.PlaneGeometry(0.26, 0.34, 4, 4));
  letterGeo.rotateX(-Math.PI * 0.5);
  const lPos = letterGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const px = lPos.getX(i);
    const pz = lPos.getZ(i);
    lPos.setY(i, (px * px + pz * pz) * 0.32);
  }
  lPos.needsUpdate = true;
  letterGeo.computeVertexNormals();
  const muddyLetterTex = createMuddyLetterTex(THREE, tracker);
  const letterMesh = new THREE.Mesh(
    letterGeo,
    tracker.mat(new THREE.MeshStandardMaterial({ map: muddyLetterTex, roughness: 0.82, side: THREE.DoubleSide }))
  );
  letterMesh.position.set(0.20, 0.758, 0.18);
  letterMesh.rotation.y = -0.32;
  const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.012, 10)), waxSealMat);
  waxSeal.position.set(0.23, 0.768, 0.24);
  plinthGroup.add(letterMesh, waxSeal);

  // 压在残函一角的遗落漆黑寒鸦羽（微拱弯折羽片）
  const featherTex = createCrowFeatherTex(THREE, tracker);
  const featherGeo = tracker.geo(new THREE.PlaneGeometry(0.14, 0.32, 2, 6));
  featherGeo.rotateX(-Math.PI * 0.5);
  const fPos = featherGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const pz = fPos.getZ(i);
    fPos.setY(i, Math.sin((pz + 0.16) / 0.32 * Math.PI) * 0.018);
  }
  fPos.needsUpdate = true;
  featherGeo.computeVertexNormals();
  const crowFeather = new THREE.Mesh(
    featherGeo,
    tracker.mat(new THREE.MeshStandardMaterial({
      map: featherTex,
      transparent: true,
      alphaTest: 0.25,
      roughness: 0.42,
      metalness: 0.24,
      side: THREE.DoubleSide,
    }))
  );
  crowFeather.position.set(0.12, 0.772, 0.14);
  crowFeather.rotation.y = 0.65;
  plinthGroup.add(crowFeather);

  clueGroup.add(plinthGroup);

  /* ==========================================================================
   * 【三】R5 英雄级物品景 3：古引水渠石雕水标 + 苔石弧腿长椅与守墓提灯名册角
   * ========================================================================== */

  // 3A. 嵌壁式古引水渠石雕水位标尺（平整嵌入东渠内侧石壁 (-5.00, -0.62, -3.55) 面向西岸与开场机位，远离桥栏！）
  const gaugeGroup = new THREE.Group();
  gaugeGroup.name = 'graveyard_aqueduct_water_gauge';
  gaugeGroup.position.set(-5.00, -0.62, -3.55);
  group.add(gaugeGroup);

  // 嵌壁石框背板 + 左右倒角附壁壁柱 + 衔入压顶石的石质门楣与锻铁卡箍
  const gaugeBack = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.10, 1.38, 0.52, 0.016), mossStoneMat);
  gaugeBack.position.set(0.02, 0.69, 0);
  const gaugePilasterGeo = createChamferedPlinthBlock(THREE, tracker, 0.13, 1.34, 0.09, 0.014);
  [-0.23, 0.23].forEach((pz) => {
    const pil = new THREE.Mesh(gaugePilasterGeo, weatheredStoneMat);
    pil.position.set(-0.02, 0.68, pz);
    gaugeGroup.add(pil);
  });
  const gaugeLintel = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.18, 0.12, 0.62, 0.02), snowMarbleMat);
  gaugeLintel.position.set(-0.02, 1.40, 0);
  const gaugeCorbel = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.16, 0.10, 0.56, 0.018), mossStoneMat);
  gaugeCorbel.position.set(-0.02, 0.04, 0);
  const ironClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.036, 0.54)), ironMat);
  ironClamp.position.set(-0.035, 1.24, 0);

  const gaugeTex = createWaterGaugeTex(THREE, tracker);
  const gaugeFaceMat = tracker.mat(new THREE.MeshStandardMaterial({ map: gaugeTex, roughness: 0.72, metalness: 0.05 }));
  const gaugeFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.36, 1.22)), gaugeFaceMat);
  gaugeFace.rotation.y = -Math.PI * 0.5;
  gaugeFace.position.set(-0.042, 0.69, 0);
  gaugeGroup.add(gaugeBack, gaugeLintel, gaugeCorbel, ironClamp, gaugeFace);

  // 水位石标旁东岸弯臂守墓灯柱（(-3.88, 0, -2.18)，唯一欧式街灯，与墓园石灯零碰撞）
  const gaugeLantern = H.createCarvedLanternPost(tracker, {
    height: 2.75,
    style: 'curved',
    color: 0xaad4ff,
    ironColor: 0x161c26,
    goldTrim: false,
    withLight: false,
    withShadow: true,
    scale: 1.0,
  });
  gaugeLantern.position.set(-3.88, 0, -2.18);
  gaugeLantern.rotation.y = Math.PI;
  softenLanternPostGlass(gaugeLantern, false);
  group.add(gaugeLantern);

  const gaugePoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const gaugePool = new THREE.Mesh(poolGeo, gaugePoolMat);
  gaugePool.position.set(-4.22, 0.016, -2.18);
  group.add(gaugePool);
  carvedLanterns.push({ post: gaugeLantern, poolMat: gaugePoolMat, phase: 2.4, tag: 'keeper' });

  // 3B. 精雕苔石弧腿长椅 + 微颤守墓古铜提灯与翻开巡夜名册（(2.95, 0, -1.65)）
  const benchCorner = new THREE.Group();
  benchCorner.name = 'graveyard_moss_bench_corner';
  benchCorner.position.set(2.95, 0, -1.65);
  benchCorner.rotation.y = 0.08;
  group.add(benchCorner);

  benchCorner.add(H.createContactShadowDecal(tracker, { w: 2.38, d: 1.12, opacity: 0.46, shape: 'rect' }));

  // 定制 ExtrudeGeometry 哥特涡卷雕花苔石椅腿（左右对称）
  const legShape = new THREE.Shape();
  legShape.moveTo(-0.26, 0);
  legShape.lineTo(0.26, 0);
  legShape.lineTo(0.22, 0.12);
  legShape.quadraticCurveTo(0.14, 0.26, 0.24, 0.44);
  legShape.lineTo(-0.24, 0.44);
  legShape.quadraticCurveTo(-0.14, 0.26, -0.22, 0.12);
  legShape.closePath();

  const legGeo = tracker.geo(new THREE.ExtrudeGeometry(legShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  legGeo.translate(0, 0, -0.07);
  legGeo.rotateY(Math.PI * 0.5);
  [-0.72, 0.72].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, mossStoneMat);
    leg.position.set(lx, 0, 0);
    leg.castShadow = true;
    benchCorner.add(leg);
  });

  // 倒角风化白石座板 + 雕花边饰
  const seatSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.12, 0.58)), snowMarbleMat);
  seatSlab.position.set(0, 0.50, 0);
  seatSlab.castShadow = true;
  seatSlab.receiveShadow = true;
  const seatMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.05, 0.50)), weatheredStoneMat);
  seatMold.position.set(0, 0.42, 0);
  benchCorner.add(seatSlab, seatMold);

  // 长椅左端：微颤守墓古铜提灯 + 翻开的潮湿守墓巡夜名册簿
  const keeperCopperLantern = buildHandCopperLantern(THREE, tracker, agedCopperMat, ironMat, 0xffd280);
  keeperCopperLantern.group.position.set(-0.62, 0.562, 0.04);
  keeperCopperLantern.group.rotation.y = 0.35;
  benchCorner.add(keeperCopperLantern.group);
  handLanterns.push({ ...keeperCopperLantern, phase: 3.1, tag: 'keeper' });

  const ledgerCover = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.46, 0.022, 0.32)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d2d44, roughness: 0.68 }))
  );
  ledgerCover.position.set(-0.08, 0.572, 0.02);
  ledgerCover.rotation.y = -0.14;
  const ledgerTex = createNightLedgerTex(THREE, tracker);
  const ledgerPages = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.43, 0.29)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: ledgerTex, roughness: 0.80 }))
  );
  ledgerPages.rotation.x = -Math.PI * 0.5;
  ledgerPages.rotation.z = 0.14;
  ledgerPages.position.set(-0.08, 0.586, 0.02);
  benchCorner.add(ledgerCover, ledgerPages);

  // 长椅右侧配 1 盏立式守墓铸铁提灯柱（withLight: false）
  const keeperLanternPost = H.createCarvedLanternPost(tracker, {
    height: 2.92,
    style: 'standing',
    color: 0xffd282,
    ironColor: 0x161c26,
    goldTrim: false,
    withLight: false,
    withShadow: true,
    scale: 1.0,
  });
  keeperLanternPost.position.set(3.98, 0, -2.02);
  softenLanternPostGlass(keeperLanternPost, true);
  group.add(keeperLanternPost);

  const keeperPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffd282,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const keeperPool = new THREE.Mesh(poolGeo, keeperPoolMat);
  keeperPool.position.set(3.45, 0.015, -1.78);
  group.add(keeperPool);
  carvedLanterns.push({ post: keeperLanternPost, poolMat: keeperPoolMat, phase: 4.2, tag: 'keeper' });

  /* ==========================================================================
   * 【四】R6 次级微细节：冷杉矮灌丛、暗青垂藤、散落冷白百合瓣、湿枯叶、苔藓与碎石
   * ========================================================================== */
  [
    { x: 5.15, z: -2.05, variant: 'bush', style: 'snowPine', w: 1.15, h: 0.88, d: 0.95, col: 0x5c7c8c, seed: 501 },
    { x: 8.15, z: -2.25, variant: 'bush', style: 'ivy', w: 1.18, h: 0.82, d: 0.96, col: 0x4b6b68, seed: 502 },
    { x: 1.92, z: -2.05, variant: 'bush', style: 'snowPine', w: 1.08, h: 0.85, d: 0.88, col: 0x567686, seed: 503 },
    { x: -15.85, z: -0.92, variant: 'bush', style: 'ivy', w: 1.25, h: 0.90, d: 1.02, col: 0x486464, seed: 504 },
    { x: 12.65, z: -2.35, variant: 'flowerbed', style: 'frostBloom', w: 1.10, h: 0.56, d: 0.68, col: 0xe2f0ff, seed: 505 },
  ].forEach((fg) => {
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: fg.variant,
      style: fg.style,
      width: fg.w,
      height: fg.h,
      depth: fg.d,
      layers: 6,
      color: fg.col,
      swayAmp: 0.04,
      seed: fg.seed,
      withShadow: true,
    });
    cl.position.set(fg.x, 0, fg.z);
    group.add(cl);
    foliageItems.push(cl);
  });

  // 地面自然散落：冷白花瓣（严格重写实例色为纯白/冰蓝，绝无亮粉）、湿褐枯叶、青苔、碎石、线索残页
  const coldPetalHexes = [0xf8fafc, 0xe8f3ff, 0xdbeafe, 0xcbd5e1];
  const tmpColor = new THREE.Color();

  const scatterSpecs = [
    { x: 6.65, z: -1.15, recolorColdPetals: true, opts: { type: 'petals', count: 26, radius: 1.9, scale: 0.96, seed: 601 } },
    { x: 13.75, z: -1.35, recolorColdPetals: true, opts: { type: 'petals', count: 22, radius: 1.8, scale: 0.92, seed: 602 } },
    { x: -14.2, z: 0.35, opts: { type: 'leaves', count: 24, width: 5.8, depth: 2.2, scale: 0.86, color: 0x6b5a4e, seed: 603 } },
    { x: 3.4, z: -0.95, opts: { type: 'leaves', count: 20, width: 5.2, depth: 1.8, scale: 0.84, color: 0x625348, seed: 604 } },
    { x: 9.8, z: -2.25, opts: { type: 'moss', count: 18, width: 6.8, depth: 1.8, scale: 0.88, color: 0x2a4e46, seed: 605 } },
    { x: -4.2, z: -1.65, opts: { type: 'moss', count: 14, width: 2.2, depth: 2.6, scale: 0.82, color: 0x264840, seed: 606 } },
    { x: -15.5, z: 2.25, opts: { type: 'pebbles', count: 26, width: 7.4, depth: 0.8, scale: 0.82, color: 0x5c697d, seed: 607 } },
    { x: 5.8, z: 2.35, opts: { type: 'pebbles', count: 32, width: 16.0, depth: 0.75, scale: 0.78, color: 0x637185, seed: 608 } },
    { x: -14.55, z: -0.22, dampPapers: true, opts: { type: 'papers', count: 5, radius: 0.95, scale: 0.80, color: 0x475569, y: 0.024, seed: 609 } },
  ];

  const dampPaperHexes = [0x8c8575, 0x7e7869, 0x948c7a, 0x767063, 0x867f70];
  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    if (sc.recolorColdPetals && cluster.mesh && cluster.mesh.instanceColor) {
      for (let i = 0; i < cluster.mesh.count; i++) {
        tmpColor.setHex(coldPetalHexes[i % coldPetalHexes.length]);
        cluster.mesh.setColorAt(i, tmpColor);
      }
      cluster.mesh.instanceColor.needsUpdate = true;
    }
    if (sc.dampPapers && cluster.mesh) {
      if (cluster.mesh.material) {
        cluster.mesh.material.color.setHex(0x8c8575);
        cluster.mesh.material.roughness = 0.94;
        cluster.mesh.material.needsUpdate = true;
      }
      if (cluster.mesh.instanceColor) {
        for (let i = 0; i < cluster.mesh.count; i++) {
          tmpColor.setHex(dampPaperHexes[i % dampPaperHexes.length]);
          cluster.mesh.setColorAt(i, tmpColor);
        }
        cluster.mesh.instanceColor.needsUpdate = true;
      }
    }
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  /* ==========================================================================
   * 【五】R8 3 处原著悬疑静谧质感 [E] 微交互（零 AI 模板腔，严格避开既有交互/出口/NPC）
   *   1. graveyard_lily_memorial      @ (6.65, -0.92)  r = 1.75
   *   2. graveyard_crow_feather_clue  @ (-14.65, 0.12) r = 1.75
   *   3. graveyard_keeper_lantern     @ (2.95, -0.78)  r = 1.70
   * ========================================================================== */
  const fxState = {
    memorialTimer: 0,
    memorialTotal: 4.0,
    memorialIdx: 0,

    clueTimer: 0,
    clueTotal: 4.2,
    clueIdx: 0,

    keeperTimer: 0,
    keeperTotal: 4.0,
    keeperIdx: 0,
  };

  const memorialLines = [
    '碑前那束白百合的茎口还渗着清水，麻绳系法是公爵府花房惯用的双扣。……奇怪，今夜并未安排祭扫，是谁赶在大雾起前走过这里？',
    '三支白蜡的蜡泪顺着雪瓷石案凝出半寸长，烛芯余温未散。碑铭刻着威斯特利亚家的旧训：「守夜者不眠于暗影」。',
    '冷风拂过风铃草花瓣，石瓮边缘沾着一点极细的河沙——与西林引水渠岸边新砌的垫石同出一处。',
  ];

  const clueLines = [
    '石墩上的残函火漆已经裂开，边缘溅着几粒偏白的石灰湿泥。可西林道的泥土分明发黑，这封信是在别处落过地，才被人顺手丢在渠边的。',
    '压在残函一角的寒鸦尾羽根部整齐平滑，像是惊飞时擦过利刃削断的。昨夜林间若是单纯的野兽袭人，可不会留下这么利落的切口。',
    '潮湿名册簿的铜书签停在雨停前的那一页，字迹被夜露洇开了半寸。你轻轻合上书角——有些答案，不必急着在侍卫眼皮底下说破。',
  ];

  const keeperLines = [
    '苔石长椅上的守墓提灯还剩半截灯油，铜罩发凉，火苗却被刻意拨得很小，恰好只够照清脚下两步石板。',
    '翻开防潮皮面的巡夜名册：二十二时记着「大雾封渠」，零时一刻记着「寒鸦惊起」，中间整整七十五分钟留着一片刺眼的空白。',
    '借着微光望向引水渠东壁的水位石标，水渍高过刻度「II」半掌——昨夜雨势停得比镇上人以为的更早，留给某人从容行事的时间也更长。',
  ];

  function addInteractMarker(x, z, color, tag) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.60, isPortal: false });
    mk.group.position.set(x, 0, z);
    let ringMesh = null;
    if (mk && mk.group && Array.isArray(mk.group.children)) {
      for (let i = 0; i < mk.group.children.length; i++) {
        const ch = mk.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          ch.visible = false;
        } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMesh = ch;
        }
      }
      mk.group.visible = false;
    }
    group.add(mk.group);
    interactMarkers.push({ mk, x, z, tag, ringMesh });
  }
  addInteractMarker(6.65, -0.92, 0xe0f2fe, 'memorial');
  addInteractMarker(-14.65, 0.12, 0x93c5fd, 'clue');
  addInteractMarker(2.95, -0.78, 0xfde68a, 'keeper');

  const interactables = [
    {
      id: 'graveyard_lily_memorial',
      label: '白色石碑前的百合花束',
      prompt: '按 [E] 俯身端详白石碑前的百合花束与未燃尽的白蜡',
      x: 6.65,
      z: -0.92,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.memorialTimer = fxState.memorialTotal;
        if (typeof playSfx === 'function') playSfx('chime');
        scheduleEvent(0.24, () => {
          if (typeof playSfx === 'function') playSfx('crystal');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xe0f2fe, intensity: 3.4, x: 6.65, y: 1.8, z: -1.92 });
        }
        const msg = memorialLines[fxState.memorialIdx % memorialLines.length];
        fxState.memorialIdx++;
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
    {
      id: 'graveyard_crow_feather_clue',
      label: '引水渠墩旁的寒鸦羽与湿泥线索',
      prompt: '按 [E] 检视石墩上的沾泥漆封残函与漆黑寒鸦羽',
      x: -14.65,
      z: 0.12,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.clueTimer = fxState.clueTotal;
        if (typeof playSfx === 'function') playSfx('paper');
        scheduleEvent(0.26, () => {
          if (typeof playSfx === 'function') playSfx('crystal');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.8, x: -14.65, y: 1.5, z: -0.78 });
        }
        const msg = clueLines[fxState.clueIdx % clueLines.length];
        fxState.clueIdx++;
        if (typeof notify === 'function') notify(msg, 5000);
      },
    },
    {
      id: 'graveyard_keeper_lantern',
      label: '微颤的守墓提灯与巡夜名册',
      prompt: '按 [E] 借守墓提灯微光 · 翻阅潮湿的墓园巡夜名册',
      x: 2.95,
      z: -0.78,
      radius: 1.70,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.keeperTimer = fxState.keeperTotal;
        if (typeof playSfx === 'function') playSfx('paper');
        scheduleEvent(0.22, () => {
          if (typeof playSfx === 'function') playSfx('bell');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.6, x: 2.95, y: 1.6, z: -1.65 });
        }
        const msg = keeperLines[fxState.keeperIdx % keeperLines.length];
        fxState.keeperIdx++;
        if (typeof notify === 'function') notify(msg, 4900);
      },
    },
  ];

  /* ==========================================================================
   * 【六】每帧动态更新 update(dt, elapsed, env)（零每帧 GC）与完整释放 dispose()
   * ========================================================================== */
  const flutterEnvScratch = { windStrength: 0.3 };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const safeEnv = env || {};
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 驱动延迟音效事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 三处微交互高亮衰减
    let memorialBoost = 0;
    if (fxState.memorialTimer > 0) {
      fxState.memorialTimer = Math.max(0, fxState.memorialTimer - safeDt);
      memorialBoost = Math.sin((1 - fxState.memorialTimer / fxState.memorialTotal) * Math.PI);
    }
    let clueBoost = 0;
    if (fxState.clueTimer > 0) {
      fxState.clueTimer = Math.max(0, fxState.clueTimer - safeDt);
      clueBoost = Math.sin((1 - fxState.clueTimer / fxState.clueTotal) * Math.PI);
    }
    let keeperBoost = 0;
    if (fxState.keeperTimer > 0) {
      fxState.keeperTimer = Math.max(0, fxState.keeperTimer - safeDt);
      keeperBoost = Math.sin((1 - fxState.keeperTimer / fxState.keeperTotal) * Math.PI);
    }

    // 3. 守墓铸铁灯柱与地面反光光晕呼吸
    const nightWarm = 0.32 + dusk * 0.65 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const boost = cl.tag === 'clue' ? clueBoost : cl.tag === 'keeper' ? keeperBoost : 0;
      cl.post.setForcedOn(boost > 0.10);
      cl.post.update(elapsed, safeEnv);
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + cl.phase);
      cl.poolMat.opacity = Math.min(0.56, (0.10 + nightWarm * 0.15 + rain * 0.12 + boost * 0.22) * breath);
    }

    // 4. 古铜手提守墓提灯与纪念碑白蜡烛火摇曳（柔琥珀芯光，杜绝过曝纯白）
    for (let i = 0; i < handLanterns.length; i++) {
      const hl = handLanterns[i];
      const boost = hl.tag === 'clue' ? clueBoost : keeperBoost;
      const flick = 0.92 + 0.08 * Math.sin(elapsed * 7.8 + hl.phase) + 0.04 * Math.cos(elapsed * 13.5 + hl.phase);
      hl.flame.scale.set(0.94 + 0.06 * flick, (0.86 + 0.24 * flick) * (1.0 + boost * 0.35), 0.94 + 0.06 * flick);
      hl.glassMat.emissiveIntensity = Math.min(1.22, (0.58 + nightWarm * 0.42 + boost * 0.45) * flick);
    }

    for (let i = 0; i < candleFlames.length; i++) {
      const cf = candleFlames[i];
      const fl = 0.88 + 0.18 * Math.sin(elapsed * 9.2 + cf.phase) + 0.06 * Math.sin(elapsed * 15.1 + cf.phase);
      cf.mesh.scale.set(0.95, fl * (1.0 + memorialBoost * 0.35), 0.95);
    }
    memorialPoolMat.opacity = Math.min(
      0.52,
      (0.14 + nightWarm * 0.12 + memorialBoost * 0.24) * (0.92 + 0.08 * Math.sin(elapsed * 5.2))
    );

    // 5. 名册书签微动、灌丛与花束微风轻摆、散落叶片呼吸（零每帧对象分配）
    clueBooks.update(elapsed);
    bouquet.rotation.y = Math.sin(elapsed * 1.15) * (0.015 + wind * 0.02 + memorialBoost * 0.04);
    crowFeather.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.2)) * (0.015 + wind * 0.04 + clueBoost * 0.06);

    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }

    flutterEnvScratch.windStrength = (memorialBoost > 0.05 || clueBoost > 0.05 || keeperBoost > 0.05)
      ? Math.max(wind, 0.52)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnvScratch);
    }

    // 6. 微交互地面引导标近距渐隐（待机干净无调试圈与浮空八面体，靠近或触发时柔和显影）
    const pX = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -13.5;
    const pZ = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 0.8;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const activeBoost = im.tag === 'memorial' ? memorialBoost : im.tag === 'clue' ? clueBoost : keeperBoost;
      const dist = Math.hypot(pX - im.x, pZ - im.z);
      const prox = THREE.MathUtils.clamp(1.0 - (dist - 0.45) / 0.70, 0, 1);
      const vis = Math.max(prox, activeBoost);
      im.mk.group.visible = vis > 0.02;
      if (im.mk.group.visible) {
        im.mk.update(elapsed);
        if (im.ringMesh) im.ringMesh.material.uniforms.uOpacity.value *= vis * 0.75;
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    handLanterns.length = 0;
    candleFlames.length = 0;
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
