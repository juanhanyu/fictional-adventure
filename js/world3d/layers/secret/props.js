/**
 * js/world3d/layers/secret/props.js
 * 公爵府 · 地下秘道与暗河（secret）— 英雄级细致物品景与原著微交互层
 *
 * 严格约束：
 *   - 零 import、零新增 PointLight、纯 LF、headless Node 安全、全部资源经 H.createTracker() 托管
 *   - R5 三大英雄级物品景：
 *     1) 古族密文水晶灯台组（定制 LatheGeometry 黑曜青铜雕花座 + 多面幽蓝魔晶芯 + 双层反向符文环 + 低矮雕石水晶地灯 + 壁挂锻铁符文壁灯）
 *     2) 初代公爵应急秘藏与古纹章小界碑（定制 ExtrudeGeometry 斜角密文碑 + 高清手绘家徽/清点铭文 CanvasTexture + 铁箍木箱 + 防水火漆密卷 + H.createDetailedBookstack 封蜡旧账簿）
 *     3) 暗河系舟石桩与湿绳桨具（定制 LatheGeometry 系船石桩 + 铁环 + TubeGeometry 盘卷湿缆 + 平卧石面双桨 + 小型黄铜应急防风油灯）
 *   - R6 地面散落微细节（墙根不规则冷青碎岩片 + 幽青洞苔 + 散落清点纸页 + 冰晶碎屑）
 *   - R8 3 处原著轻小说质感 [E] 微交互（严避 secret.js 既有 4 处交互与 2 处出口，地标距离渐显无浮空菱晶）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 程序化生成：高精细柔和羽化石缝潮湿微苔 Decal 贴图（256x256，多频有机噪声 + 细腻苔粒 + 边缘柔隐）
 * 彻底替代低模纯绿扁平塑料椭圆饼，无缝贴合暗青灰精雕青石砖地坪
 */
function createStoneSeamMossDecalTex(THREE, tracker, seed = 411) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, sz, sz);
  let s = (seed * 2654435761) >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // 1. 不规则多叶潮湿暗斑底晕（极低饱和冷青灰绿，模拟石缝沁水润痕）
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  for (let l = 0; l < 9; l++) {
    const ang = rnd() * Math.PI * 2;
    const dist = rnd() * sz * 0.16;
    const lx = cx + Math.cos(ang) * dist;
    const ly = cy + Math.sin(ang) * dist;
    const rad = sz * (0.14 + rnd() * 0.18);
    const g = ctx.createRadialGradient(lx, ly, rad * 0.06, lx, ly, rad);
    g.addColorStop(0.0, 'rgba(38, 66, 70, 0.34)');
    g.addColorStop(0.52, 'rgba(30, 52, 60, 0.18)');
    g.addColorStop(1.0, 'rgba(22, 38, 48, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. 沿模拟石砖十字砌缝分布的细碎青苔绒粒（拒绝整片绿饼）
  const seamAng = (rnd() - 0.5) * 0.55;
  const cs = Math.cos(seamAng);
  const sn = Math.sin(seamAng);
  for (let i = 0; i < 420; i++) {
    const onCross = i % 3 === 0;
    const u = (rnd() - 0.5) * sz * 0.72;
    const v = (rnd() - 0.5) * sz * (onCross ? 0.16 : 0.12) + (rnd() - 0.5) * sz * 0.08;
    const px = cx + (onCross ? (v * cs - u * sn) : (u * cs - v * sn));
    const py = cy + (onCross ? (v * sn + u * cs) : (u * sn + v * cs));
    const dNorm = Math.hypot(px - cx, py - cy) / (sz * 0.46);
    if (dNorm >= 1.0) continue;
    const falloff = Math.pow(1.0 - dNorm, 1.55);
    const r = 0.8 + rnd() * 2.6;
    const pick = rnd();
    const a = (0.14 + rnd() * 0.28) * falloff;
    ctx.fillStyle = pick < 0.55
      ? `rgba(42, 74, 76, ${a.toFixed(3)})`
      : (pick < 0.85 ? `rgba(56, 94, 92, ${a.toFixed(3)})` : `rgba(28, 48, 58, ${a.toFixed(3)})`);
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. 柔和径向羽化遮罩（保证外沿 100% 透明，零硬切矩形边）
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(cx, cy, sz * 0.08, cx, cy, sz * 0.48);
  mask.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  mask.addColorStop(0.55, 'rgba(255,255,255,0.72)');
  mask.addColorStop(0.84, 'rgba(255,255,255,0.22)');
  mask.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, sz, sz);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制初代公爵应急秘藏界碑正面贴图（1024x1365 高清冷灰凿石浮雕 + 凹凸图 + 微发光冰蓝嵌金铭文）
 * 严格遵循冷灰雕石 + 冰蓝雪晶 + 香槟金纹章协调色调
 */
function createCacheSteleTextures(THREE, tracker, helpers = null) {
  const w = 1024;
  const h = 1365;
  const cMap = makeSafeCanvas(w, h);
  const cBump = makeSafeCanvas(w, h);
  const cEm = makeSafeCanvas(w, h);
  if (!cMap || !cBump || !cEm) return { map: null, bumpMap: null, emissiveMap: null };

  const ctx = cMap.getContext('2d');
  const bctx = cBump.getContext('2d');
  const ectx = cEm.getContext('2d');
  if (!ctx || !bctx || !ectx) return { map: null, bumpMap: null, emissiveMap: null };

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#627690');
  bg.addColorStop(0.55, '#4b5e78');
  bg.addColorStop(1, '#37475e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#848484';
  bctx.fillRect(0, 0, w, h);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // 冷灰凿石肌理颗粒与风化潮痕
  let seed = 7319;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 3200; i++) {
    const px = rnd() * w;
    const py = rnd() * h;
    const rw = 2 + rnd() * 9;
    const rh = 2 + rnd() * 6;
    const hi = rnd() > 0.48;
    ctx.fillStyle = hi ? 'rgba(220,235,250,0.06)' : 'rgba(16,24,38,0.09)';
    ctx.fillRect(px, py, rw, rh);
    bctx.fillStyle = hi ? 'rgba(162,162,162,0.22)' : 'rgba(84,84,84,0.22)';
    bctx.fillRect(px, py, rw, rh);
  }

  // 双线香槟金外框与哥特尖拱额线（带石刻凹槽阴影与凹凸法线）
  const drawFrame = (g, col, lw) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.strokeRect(48, 54, w - 96, h - 108);
    g.lineWidth = lw * 0.6;
    g.beginPath();
    g.moveTo(84, 326);
    g.quadraticCurveTo(w * 0.5, 76, w - 84, 326);
    g.lineTo(w - 84, h - 84);
    g.lineTo(84, h - 84);
    g.closePath();
    g.stroke();
  };
  drawFrame(bctx, '#282828', 11);
  drawFrame(ctx, '#dfc178', 10);
  drawFrame(ectx, '#56bdf2', 6);

  // 维斯特利亚初代六瓣雪花盾徽
  const drawCrest = (g, shieldCol, flakeCol, lwScale = 1) => {
    const cx = w * 0.5;
    const cy = 336;
    g.save();
    g.strokeStyle = shieldCol;
    g.lineWidth = 8.5 * lwScale;
    g.beginPath();
    g.moveTo(cx, 204);
    g.lineTo(cx + 110, 256);
    g.lineTo(cx + 94, 400);
    g.quadraticCurveTo(cx, 484, cx, 484);
    g.quadraticCurveTo(cx, 484, cx - 94, 400);
    g.lineTo(cx - 110, 256);
    g.closePath();
    g.stroke();

    g.strokeStyle = flakeCol;
    g.lineWidth = 6.5 * lwScale;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 74, cy + Math.sin(a) * 74);
      g.stroke();
      const mx = cx + Math.cos(a) * 45;
      const my = cy + Math.sin(a) * 45;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(mx, my);
        g.lineTo(mx + Math.cos(a + s * 0.58) * 24, my + Math.sin(a + s * 0.58) * 24);
        g.stroke();
      }
    }
    g.restore();
  };
  drawCrest(bctx, '#262626', '#262626', 1.2);
  drawCrest(ctx, '#e4c882', '#e4effc', 1.0);
  drawCrest(ectx, '#f4d68c', '#82d8fc', 0.8);

  // 秘藏界碑提瓦特/枫丹风纯矢量古碑花体铭文（凹凸/漫反射/微发光三通道同 seed 同步渲染，零中英文/数字）
  if (typeof helpers?.drawFantasyScript === 'function') {
    const cacheLines = [
      { y: 604, size: 34, maxW: 700, accent: true, seed: 4109, density: 0.72, flourish: true },
      { y: 712, size: 40, maxW: 740, accent: true, seed: 4177, density: 0.76, flourish: true },
      { y: 822, size: 35, maxW: 720, accent: false, seed: 4243, density: 0.80, flourish: false },
      { y: 932, size: 35, maxW: 720, accent: false, seed: 4327, density: 0.78, flourish: false },
      { y: 1042, size: 35, maxW: 720, accent: false, seed: 4391, density: 0.82, flourish: false },
      { y: 1154, size: 36, maxW: 680, accent: true, seed: 4463, density: 0.70, flourish: true },
    ];
    for (let i = 0; i < cacheLines.length; i++) {
      const ln = cacheLines[i];
      const lw = Math.max(3.2, ln.size * 0.115);
      helpers.drawFantasyScript(bctx, w * 0.5, ln.y, ln.maxW, {
        size: ln.size,
        color: '#242424',
        accentColor: '#242424',
        align: 'center',
        seed: ln.seed,
        density: ln.density,
        weight: lw + 1.4,
        withFlourish: ln.flourish,
      });
      helpers.drawFantasyScript(ctx, w * 0.5 + 2.6, ln.y + 3.0, ln.maxW, {
        size: ln.size,
        color: 'rgba(12, 20, 34, 0.76)',
        accentColor: 'rgba(12, 20, 34, 0.76)',
        align: 'center',
        seed: ln.seed,
        density: ln.density,
        weight: lw + 1.0,
        withFlourish: ln.flourish,
      });
      helpers.drawFantasyScript(ctx, w * 0.5, ln.y, ln.maxW, {
        size: ln.size,
        color: ln.accent ? '#ecd28c' : '#dbeaf9',
        accentColor: ln.accent ? '#f5df9c' : '#a8dbfc',
        align: 'center',
        seed: ln.seed,
        density: ln.density,
        weight: lw,
        withFlourish: ln.flourish,
      });
      helpers.drawFantasyScript(ectx, w * 0.5, ln.y, ln.maxW, {
        size: ln.size,
        color: ln.accent ? '#f5d98e' : '#7dd3fc',
        accentColor: ln.accent ? '#fce6a8' : '#bae6fd',
        align: 'center',
        seed: ln.seed,
        density: ln.density,
        weight: Math.max(2.6, ln.size * 0.095),
        withFlourish: ln.flourish,
        glowColor: ln.accent ? '#f5d98e' : '#7dd3fc',
      });
    }
  } else {
    ctx.strokeStyle = '#ecd28c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(186, 650);
    ctx.quadraticCurveTo(w * 0.5, 558, w - 186, 650);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(cMap);
  const bumpMap = new THREE.CanvasTexture(cBump);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 4;
  bumpMap.anisotropy = 4;
  emissiveMap.anisotropy = 4;
  map.needsUpdate = true;
  bumpMap.needsUpdate = true;
  emissiveMap.needsUpdate = true;
  return {
    map: tracker.tex(map),
    bumpMap: tracker.tex(bumpMap),
    emissiveMap: tracker.tex(emissiveMap),
  };
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {}, interactables: [] };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'secret_layer_props';

  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  function cloneTexRepeat(srcTex, rx, ry) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 共用 PBR 纹理（严禁将未克隆共享 worldTex 放入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscShared = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;
  const darkOakMap = (worldTex && typeof worldTex.woodPlanks === 'function')
    ? cloneTexRepeat(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;

  // 平滑一体黑曜青金石柱材质（彻底移除造成灯柱中段双色硬截断的矩形砖缝 bumpAshlar！）
  const obsidianMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26354d,
    emissive: new THREE.Color(0x0a1628),
    emissiveIntensity: 0.14,
    roughness: 0.42,
    metalness: 0.36,
  }));
  const stoneSteleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b5f7a,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    emissive: new THREE.Color(0x0b182c),
    emissiveIntensity: 0.14,
    roughness: 0.82,
    metalness: 0.06,
  }));
  const agedBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfc178,
    bumpMap: bumpIron,
    bumpScale: 0.008,
    roughness: 0.28,
    metalness: 0.86,
  }));
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x253042,
    bumpMap: bumpIron,
    bumpScale: 0.014,
    roughnessMap: roughIron,
    roughness: 0.46,
    metalness: 0.80,
  }));
  const wetOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x523928,
    map: darkOakMap,
    bumpMap: bumpWood,
    bumpScale: 0.016,
    roughnessMap: roughWood,
    roughness: 0.68,
    metalness: 0.06,
  }));
  const oarWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6a4b34,
    bumpMap: bumpWood,
    bumpScale: 0.014,
    roughness: 0.64,
    metalness: 0.05,
  }));
  const wetRopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x877456,
    roughness: 0.88,
    metalness: 0.02,
  }));
  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xefe3c8,
    roughness: 0.78,
    metalness: 0.02,
  }));
  const sealWaxMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8f222c,
    roughness: 0.36,
    metalness: 0.12,
  }));

  const runeLanternUnits = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const crystalPedestals = [];

  /* ==========================================================================
   * 【一】R5 英雄级物品景 #1：古族密文蓝晶魔导灯台组 + 地下雕石水晶地灯 + 锻铁符文壁灯
   *   - R3 P0-1 外科精修（严格同心分层 + 垂直/径向双重零穿模保证）：
   *     1) 水晶与浑天仪球心 Y 抬高 +0.18m 至 2.10m；莲萼王冠小尖刺最高尖端 <= 1.564m（碗口上沿 1.520m）；
   *     2) 最外圈星环外半径收敛至 0.394m（0.380 + 0.014），任意 3D 旋转姿态下最低点 = 1.706m，
   *        距王冠尖刺垂直净空 >= 0.142m（副灯台 0.92x 亦 >= 0.131m > 0.11m），距碗口上沿净空 >= 0.186m！
   *     3) 4 根弯曲金色爪柱外展拱抱：在星环垂直高度带 [1.706, 2.494] 内，爪柱内包络半径全程 >= 0.440m，
   *        与最外环外径 0.394m 保持 >= 0.046m 径向净空（3D 球面净空 >= 0.080m），彻底杜绝任何穿模！
   * ========================================================================== */
  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.40, 0.10),
    new THREE.Vector2(0.32, 0.22),
    new THREE.Vector2(0.28, 0.32),
    new THREE.Vector2(0.20, 0.48),
    new THREE.Vector2(0.165, 0.76),
    new THREE.Vector2(0.158, 1.02),
    new THREE.Vector2(0.195, 1.14),
    new THREE.Vector2(0.165, 1.24),
    new THREE.Vector2(0.235, 1.36),
    new THREE.Vector2(0.265, 1.44),
    new THREE.Vector2(0.225, 1.48),
    new THREE.Vector2(0.002, 1.46),
  ];
  const pedestalGeo = tracker.geo(new THREE.LatheGeometry(pedestalProfile, 16));
  // 顶部一体雕花香槟金莲萼托碗几何（16 边平滑衔接柱顶，碗口上沿 y = 1.520m）
  const lotusCupProfile = [
    new THREE.Vector2(0.16, 1.28),
    new THREE.Vector2(0.22, 1.35),
    new THREE.Vector2(0.275, 1.43),
    new THREE.Vector2(0.305, 1.50),
    new THREE.Vector2(0.265, 1.52),
    new THREE.Vector2(0.18, 1.46),
    new THREE.Vector2(0.002, 1.44),
  ];
  const lotusCupGeo = tracker.geo(new THREE.LatheGeometry(lotusCupProfile, 16));

  // R3 三层同心球壳严格数学分层常量（零穿模、充足净空）
  const CRYSTAL_CENTER_Y = 2.10;       // 抬高 +0.18m（原 1.92m）
  const CRYSTAL_BOB_AMP = 0.022;
  const CRYSTAL_CORE_R = 0.115;
  const CRYSTAL_SHELL_R = 0.160;
  const CRYSTAL_SHELL_SY = 1.25;
  const CRYSTAL_MAX_OUTER_R = CRYSTAL_SHELL_R * CRYSTAL_SHELL_SY; // 0.200m（含呼吸 <= 0.222m）
  const INNER_RING_R = 0.285;
  const INNER_RING_TUBE = 0.011;       // 内净 0.274m，外径 0.296m
  const MERIDIAN_RING_R = 0.335;
  const MERIDIAN_RING_TUBE = 0.011;    // 内净 0.324m，外径 0.346m
  const OUTER_RING_R = 0.380;
  const OUTER_RING_TUBE = 0.014;       // 内净 0.366m，最外包络 0.394m -> 最低点 1.706m
  const CLAW_TUBE_R = 0.015;           // 弯爪杆体半径

  const crystalCoreGeo = tracker.geo(new THREE.OctahedronGeometry(CRYSTAL_CORE_R, 0));
  const crystalShellGeo = tracker.geo(new THREE.OctahedronGeometry(CRYSTAL_SHELL_R, 0));
  const outerRuneRingGeo = tracker.geo(new THREE.TorusGeometry(OUTER_RING_R, OUTER_RING_TUBE, 10, 36));
  const innerRuneRingGeo = tracker.geo(new THREE.TorusGeometry(INNER_RING_R, INNER_RING_TUBE, 10, 32));
  const meridianArcGeo = tracker.geo(new THREE.TorusGeometry(MERIDIAN_RING_R, MERIDIAN_RING_TUBE, 8, 28, Math.PI * 1.38));
  const glowPoolGeo = tracker.geo(new THREE.CircleGeometry(1.35, 24));
  glowPoolGeo.rotateX(-Math.PI * 0.5);

  function buildRuneCrystalPedestal(x, z, scale = 1.0, phase = 0, y = 0) {
    const pg = new THREE.Group();
    pg.name = 'secret_rune_crystal_pedestal';
    pg.position.set(x, y, z);
    pg.scale.setScalar(scale);
    pg.userData.isCrystalPedestal = true;
    pg.userData.baseY = y;
    pg.userData.crystalCenterY = CRYSTAL_CENTER_Y;
    pg.userData.crystalOuterRadius = CRYSTAL_MAX_OUTER_R;
    pg.userData.innerRingInnerRadius = INNER_RING_R - INNER_RING_TUBE;
    pg.userData.outerRingInnerRadius = OUTER_RING_R - OUTER_RING_TUBE;
    pg.userData.outerRingOuterRadius = OUTER_RING_R + OUTER_RING_TUBE;
    pg.userData.meridianInnerRadius = MERIDIAN_RING_R - MERIDIAN_RING_TUBE;
    pg.userData.meridianOuterRadius = MERIDIAN_RING_R + MERIDIAN_RING_TUBE;
    pg.userData.cupRimY = 1.52;
    pg.userData.crownTipMaxY = 1.564;

    // 紧实贴地接触阴影
    pg.add(H.createContactShadowDecal(tracker, { w: 1.12, d: 1.12, opacity: 0.48, color: 0x050b16 }));

    // 平滑 16 边黑曜青金石柱身 + 8 条一体竖向精雕棱肋（无横缝双色截断）
    const baseMesh = new THREE.Mesh(pedestalGeo, obsidianMat);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    pg.add(baseMesh);

    const fluteGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.020, 0.88, 6));
    for (let f = 0; f < 8; f++) {
      const fa = (f / 8) * Math.PI * 2;
      const flute = new THREE.Mesh(fluteGeo, obsidianMat);
      flute.position.set(Math.cos(fa) * 0.168, 0.78, Math.sin(fa) * 0.168);
      pg.add(flute);
    }

    // 底座四向香槟金雕花卷爪脚撑 + 上中下四道无缝香槟金束腰环
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const claw = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.13, 0.075)), agedBronzeMat);
      claw.position.set(Math.cos(a) * 0.34, 0.07, Math.sin(a) * 0.34);
      claw.rotation.y = -a;
      pg.add(claw);
    }
    [
      [0.32, 0.285, 0.018],
      [0.78, 0.184, 0.015],
      [1.14, 0.205, 0.018],
      [1.36, 0.246, 0.018],
    ].forEach(([ry, rr, rt]) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rr, rt, 8, 24)), agedBronzeMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.y = ry;
      pg.add(band);
    });

    // 一体雕花香槟金莲萼托碗 + 8 瓣精致低矮莲瓣王冠（最高尖端 <= 1.564m，距外环底弧 1.706m 净空 >= 0.142m！）
    const lotusCup = new THREE.Mesh(lotusCupGeo, agedBronzeMat);
    pg.add(lotusCup);
    const petalGeo = tracker.geo(new THREE.ConeGeometry(0.044, 0.125, 4));
    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(petalGeo, agedBronzeMat);
      petal.position.set(Math.cos(pa) * 0.272, 1.485, Math.sin(pa) * 0.272);
      petal.rotation.set(Math.sin(pa) * 0.48, -pa, -Math.cos(pa) * 0.48);
      pg.add(petal);
    }

    // 4 支优雅外扩弯曲金色爪柱：严格在全部浑天仪圆环（外径 0.394m）之外径向分层避让！
    // 在外环垂直高度带 y ∈ [1.706, 2.494] 内，爪柱内包络半径 >= 0.440m（径向净空 >= 0.046m，3D 球面净空 >= 0.080m）
    let minClawInnerRInRingBand = Infinity;
    let minClaw3DClearance = Infinity;
    const armillaryMaxR = OUTER_RING_R + OUTER_RING_TUBE; // 0.394m
    const ringMinY = CRYSTAL_CENTER_Y - armillaryMaxR;    // 1.706m
    const ringMaxY = CRYSTAL_CENTER_Y + armillaryMaxR;    // 2.494m

    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const clawCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.275, 1.46, sa * 0.275),
        new THREE.Vector3(ca * 0.455, 1.67, sa * 0.455),
        new THREE.Vector3(ca * 0.502, 1.92, sa * 0.502),
        new THREE.Vector3(ca * 0.492, 2.18, sa * 0.492),
        new THREE.Vector3(ca * 0.458, 2.38, sa * 0.458),
      ]);
      if (k === 0) {
        for (let si = 0; si <= 64; si++) {
          const pt = clawCurve.getPoint(si / 64);
          const horizR = Math.hypot(pt.x, pt.z) - CLAW_TUBE_R;
          if (pt.y >= ringMinY && pt.y <= ringMaxY) {
            minClawInnerRInRingBand = Math.min(minClawInnerRInRingBand, horizR);
          }
          const d3 = Math.hypot(pt.x, pt.y - CRYSTAL_CENTER_Y, pt.z) - CLAW_TUBE_R - armillaryMaxR;
          minClaw3DClearance = Math.min(minClaw3DClearance, d3);
        }
      }
      const prong = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(clawCurve, 18, CLAW_TUBE_R, 8, false)), agedBronzeMat);
      const tipGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.024, 0)), agedBronzeMat);
      tipGem.position.set(ca * 0.458, 2.404, sa * 0.458);
      pg.add(prong, tipGem);
    }
    pg.userData.clawMinInnerRadiusInRingBand = Number(minClawInnerRInRingBand.toFixed(4));
    pg.userData.clawMinRadialClearance = Number((minClawInnerRInRingBand - armillaryMaxR).toFixed(4));
    pg.userData.clawMin3DSphericalClearance = Number(minClaw3DClearance.toFixed(4));
    pg.userData.verticalClearanceToCrown = Number((ringMinY - 1.564).toFixed(4));
    pg.userData.verticalClearanceToCup = Number((ringMinY - 1.520).toFixed(4));

    // 中层香槟金经线护弓（外径 0.346m，严格位于内环 0.296m 与外环 0.366m 之间，绝不触碰弯爪！）
    const meridianArc = new THREE.Mesh(meridianArcGeo, agedBronzeMat);
    meridianArc.position.y = CRYSTAL_CENTER_Y;
    meridianArc.rotation.set(0, Math.PI * 0.25, -Math.PI * 0.19);
    pg.add(meridianArc);

    // 悬浮幽蓝多面体魔晶芯 + 冰透外棱罩（缩小外径至 0.200m，严控自发光 <= 1.25 防过曝，零刺穿！）
    const coreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdaf5ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.02,
      roughness: 0.14,
      metalness: 0.10,
    }));
    const shellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x67d2fc,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.36,
      roughness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }));
    const crystalPivot = new THREE.Group();
    crystalPivot.position.y = CRYSTAL_CENTER_Y;
    const core = new THREE.Mesh(crystalCoreGeo, coreMat);
    core.scale.set(0.76, 1.24, 0.76);
    const shell = new THREE.Mesh(crystalShellGeo, shellMat);
    shell.scale.set(0.78, CRYSTAL_SHELL_SY, 0.78);
    crystalPivot.add(core, shell);
    pg.add(crystalPivot);

    // 双层浑天仪香槟金古族星环（内净 0.274m / 0.366m，最外径 0.394m 严格内收于 4 根弯爪 0.440m 之内！）
    const ringOuter = new THREE.Mesh(outerRuneRingGeo, agedBronzeMat);
    ringOuter.position.y = CRYSTAL_CENTER_Y;
    ringOuter.rotation.set(0.95, 0.3, 0);
    const ringInner = new THREE.Mesh(innerRuneRingGeo, agedBronzeMat);
    ringInner.position.y = CRYSTAL_CENTER_Y;
    ringInner.rotation.set(-0.85, -0.4, 0);
    pg.add(ringOuter, ringInner);

    // 克制柔和光晕精灵（杜绝大白光球）+ 极淡地面微光斑（不显圆环）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscShared,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = CRYSTAL_CENTER_Y;
    halo.scale.set(0.86, 0.86, 1);
    pg.add(halo);

    const floorPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscShared,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.10,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const floorPool = new THREE.Mesh(glowPoolGeo, floorPoolMat);
    floorPool.position.y = 0.012;
    pg.add(floorPool);

    group.add(pg);
    const entry = {
      group: pg,
      crystalPivot,
      crystalCenterY: CRYSTAL_CENTER_Y,
      coreMat,
      shellMat,
      ringOuter,
      ringInner,
      haloMat,
      floorPoolMat,
      phase,
    };
    crystalPedestals.push(entry);
    return entry;
  }

  // 主交互水晶灯台（西侧南缘 y=0.00）+ 右侧观河副灯台（严坐于升级后一体无缝 y=0.200 砖台正中 (-5.18, 0.20, -1.94)，保留 90/100 标杆浑天仪零改动！）
  buildRuneCrystalPedestal(-7.35, 2.34, 1.0, 0.0, 0.0);
  buildRuneCrystalPedestal(-5.18, -1.94, 0.92, 2.1, 0.20);

  // 1) 东桥南侧低矮凿石哥特水晶地灯（替代违和户外维多利亚公园路灯，总高 1.32m，厚重接地）
  function buildStonePlinthLantern(x, z, phase = 0) {
    const lg = new THREE.Group();
    lg.position.set(x, 0, z);
    lg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.52, color: 0x050b16 }));

    const plinthProf = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.34, 0.0),
      new THREE.Vector2(0.32, 0.14),
      new THREE.Vector2(0.24, 0.24),
      new THREE.Vector2(0.21, 0.62),
      new THREE.Vector2(0.28, 0.72),
      new THREE.Vector2(0.26, 0.78),
      new THREE.Vector2(0.002, 0.80),
    ];
    const plinth = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(plinthProf, 8)), stoneSteleMat);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    lg.add(plinth);

    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.02, 6, 16)), agedBronzeMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.74;
    lg.add(collar);

    // 4 根锻铁哥特护笼角柱 + 尖顶青铜灯冠
    const strutGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.42, 6));
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const st = new THREE.Mesh(strutGeo, wroughtIronMat);
      st.position.set(Math.cos(a) * 0.16, 0.99, Math.sin(a) * 0.16);
      lg.add(st);
    }
    const roof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.25, 0.20, 4)), wroughtIronMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.y = 1.24;
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), agedBronzeMat);
    finial.position.y = 1.38;
    lg.add(roof, finial);

    const prismMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdff7ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.15,
      roughness: 0.14,
      metalness: 0.10,
    }));
    const prism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), prismMat);
    prism.scale.set(0.82, 1.45, 0.82);
    prism.position.y = 0.98;
    lg.add(prism);

    const sHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscShared,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.30,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sHalo = new THREE.Sprite(sHaloMat);
    sHalo.position.y = 0.98;
    sHalo.scale.set(0.92, 0.92, 1);
    lg.add(sHalo);

    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscShared,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(glowPoolGeo, pMat);
    pool.position.y = 0.015;
    pool.scale.setScalar(0.74);
    lg.add(pool);

    group.add(lg);
    runeLanternUnits.push({ prism, prismMat, haloMat: sHaloMat, poolMat: pMat, phase, baseY: 0.98 });
  }

  // 2) 北侧实心石墙锻铁壁挂符文提灯（紧贴 z = -3.08 实心砖壁，避开窗洞、垂幔与石碑）
  function buildWallRuneSconce(x, y, z, phase = 0) {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);

    // 盾形锻铁铆钉背板
    const plate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.56, 0.06)), wroughtIronMat);
    const tipTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.18, 4)), wroughtIronMat);
    tipTop.rotation.y = Math.PI * 0.25;
    tipTop.position.y = 0.36;
    const tipBot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.16, 4)), wroughtIronMat);
    tipBot.rotation.set(Math.PI, Math.PI * 0.25, 0);
    tipBot.position.y = -0.35;
    sg.add(plate, tipTop, tipBot);

    [[-0.09, 0.20], [0.09, 0.20], [-0.09, -0.20], [0.09, -0.20]].forEach(([rx, ry]) => {
      const bolt = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 6, 5)), agedBronzeMat);
      bolt.position.set(rx, ry, 0.036);
      sg.add(bolt);
    });

    // 锻铁卷草弯臂 + 悬挂六角符文灯笼
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.14, 0.02),
      new THREE.Vector3(0, 0.04, 0.18),
      new THREE.Vector3(0, 0.18, 0.32),
      new THREE.Vector3(0, 0.16, 0.42),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.022, 6, false)), wroughtIronMat);
    const scroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.014, 6, 14, Math.PI * 1.4)), wroughtIronMat);
    scroll.rotation.y = Math.PI * 0.5;
    scroll.position.set(0, -0.02, 0.18);
    sg.add(arm, scroll);

    const cageY = -0.06;
    const cageZ = 0.42;
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.14, 6)), wroughtIronMat);
    cap.position.set(0, cageY + 0.18, cageZ);
    const botCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.06, 0.08, 6)), wroughtIronMat);
    botCup.position.set(0, cageY - 0.16, cageZ);
    const bronzeBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.012, 6, 12)), agedBronzeMat);
    bronzeBand.rotation.x = Math.PI * 0.5;
    bronzeBand.position.set(0, cageY + 0.10, cageZ);
    sg.add(cap, botCup, bronzeBand);

    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 5)), wroughtIronMat);
      bar.position.set(Math.cos(a) * 0.11, cageY, cageZ + Math.sin(a) * 0.11);
      sg.add(bar);
    }

    const prismMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdff7ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.12,
      roughness: 0.14,
      metalness: 0.10,
    }));
    const prism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.082, 0)), prismMat);
    prism.scale.set(0.8, 1.38, 0.8);
    prism.position.set(0, cageY, cageZ);
    sg.add(prism);

    const sHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscShared,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sHalo = new THREE.Sprite(sHaloMat);
    sHalo.position.set(0, cageY, cageZ);
    sHalo.scale.set(0.84, 0.84, 1);
    sg.add(sHalo);

    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscShared,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(glowPoolGeo, pMat);
    pool.position.set(x, 0.014, z + 0.52);
    pool.scale.setScalar(0.68);
    group.add(sg, pool);

    runeLanternUnits.push({ prism, prismMat, haloMat: sHaloMat, poolMat: pMat, phase, baseY: cageY });
  }

  // 东桥南石座地灯移至平石板 (6.72, 2.18) 避离 bankCapRS；东壁符文提灯左移至 (10.65, 2.28, -3.08) 彻底避离水晶簇！
  buildStonePlinthLantern(6.72, 2.18, 0.4);
  buildWallRuneSconce(-12.74, 2.02, -3.08, 1.9);
  buildWallRuneSconce(10.65, 2.28, -3.08, 3.4);

  /* ==========================================================================
   * 【二】R5 英雄级物品景 #2：初代公爵应急秘藏与古纹章小界碑组
   *   界碑移入 13.5 柱左开间 (世界 x=12.31, z=-2.34)，3A 精雕包铁双层木箱前置至柱前 (世界 x=13.53, z=-1.92)，彻底清零穿入 13.5 扶壁柱！
   * ========================================================================== */
  const cacheGroup = new THREE.Group();
  cacheGroup.name = 'secret_founder_cache_group';
  cacheGroup.position.set(12.95, 0, -2.28);
  group.add(cacheGroup);

  // 分离式双区域接触阴影（严密贴合界碑基座与前置补给箱，零悬空零穿柱）
  const steleShadow = H.createContactShadowDecal(tracker, { w: 1.24, d: 0.96, opacity: 0.52, shape: 'rect', color: 0x050b16 });
  steleShadow.position.set(-0.64, 0.008, -0.02);
  const crateShadow = H.createContactShadowDecal(tracker, { w: 1.12, d: 0.80, opacity: 0.50, shape: 'rect', color: 0x050b16 });
  crateShadow.position.set(0.58, 0.008, 0.36);
  cacheGroup.add(steleShadow, crateShadow);

  // 1. 定制 ExtrudeGeometry 斜角哥特尖顶密文界碑（局部 x=-0.64 -> 世界 x=12.31, 宽 1.14 严格 ∈ [11.74, 12.88] 两侧皆净空！）
  const cacheSteleSub = new THREE.Group();
  cacheSteleSub.name = 'secret_cache_stele_sub';
  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.50, 0.0);
  steleShape.lineTo(0.50, 0.0);
  steleShape.lineTo(0.48, 1.38);
  steleShape.quadraticCurveTo(0.46, 1.72, 0.0, 2.00);
  steleShape.quadraticCurveTo(-0.46, 1.72, -0.48, 1.38);
  steleShape.closePath();

  const steleExtrudeGeo = tracker.geo(new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  steleExtrudeGeo.translate(0, 0.22, -0.12);
  const steleStone = new THREE.Mesh(steleExtrudeGeo, stoneSteleMat);
  steleStone.position.set(-0.64, 0, -0.14);
  steleStone.castShadow = true;
  steleStone.receiveShadow = true;

  // 石碑前缘托台（总宽 1.14 -> 世界 x ∈ [11.74, 12.88] < 12.91，完整承托翻开旧账簿零悬空零穿柱）
  const stelePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.24, 0.80)), obsidianMat);
  stelePlinth.position.set(-0.64, 0.12, 0.02);
  const steleApexGroup = new THREE.Group();
  steleApexGroup.position.set(-0.64, 2.20, -0.12);
  const steleApexSaddle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.145, 0.16, 8)), stoneSteleMat);
  steleApexSaddle.position.y = 0.02;
  const steleApexRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.015, 8, 16)), agedBronzeMat);
  steleApexRing.rotation.x = Math.PI * 0.5;
  steleApexRing.position.y = 0.10;
  const steleApexGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x22a6e0),
    emissiveIntensity: 0.52,
    roughness: 0.26,
    metalness: 0.08,
  }));
  const steleApexGem = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.068, 0)), steleApexGemMat);
  steleApexGem.scale.set(0.92, 1.25, 0.92);
  steleApexGem.position.y = 0.16;
  steleApexGroup.add(steleApexSaddle, steleApexRing, steleApexGem);

  const cacheSteleTex = createCacheSteleTextures(THREE, tracker, H);
  const cacheSteleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cacheSteleTex.map,
    ...(cacheSteleTex.bumpMap ? { bumpMap: cacheSteleTex.bumpMap, bumpScale: 0.024 } : {}),
    emissiveMap: cacheSteleTex.emissiveMap,
    emissive: new THREE.Color(0x9ce0ff),
    emissiveIntensity: 0.38,
    roughness: 0.64,
    metalness: 0.10,
  }));
  const cacheSteleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.78, 1.16)), cacheSteleFaceMat);
  cacheSteleFace.position.set(-0.64, 0.98, 0.026);
  cacheSteleSub.add(stelePlinth, steleStone, steleApexGroup, cacheSteleFace);
  cacheGroup.add(cacheSteleSub);

  // 2. 重铸 3A 拼板包铁铆钉双层秘藏补给箱（前移至 13.5 柱前 local (0.58, 0, 0.36) -> 世界 z ∈ [-2.19, -1.65] > -2.41，零穿柱零方块！）
  const cacheRivetGeo = tracker.geo(new THREE.SphereGeometry(0.0095, 6, 5));
  function buildDetailedSupplyCrate(w, h, d, { hasLock = true, hasHandles = true } = {}) {
    const cg = new THREE.Group();
    // 4 只倒角垫脚 + 箱芯
    const fH = 0.028;
    const bodyH = h - fH - 0.042;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const ft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, fH, 0.095)), wetOakMat);
      ft.position.set(sx * (w * 0.5 - 0.065), fH * 0.5, sz * (d * 0.5 - 0.065));
      cg.add(ft);
    });
    const core = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.02, bodyH, d - 0.02)), wetOakMat);
    core.position.y = fH + bodyH * 0.5;
    core.castShadow = true;
    core.receiveShadow = true;
    cg.add(core);
    // 水平拼板木条 + 四角边框立柱
    const slatH = (bodyH - 0.05) / 3;
    for (let si = 0; si < 3; si++) {
      const sy = fH + 0.025 + slatH * (si + 0.5);
      const sMat = si === 1 ? oarWoodMat : wetOakMat;
      [-d * 0.5, d * 0.5].forEach((sz) => {
        const sFB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.09, slatH * 0.86, 0.018)), sMat);
        sFB.position.set(0, sy, sz);
        cg.add(sFB);
      });
      [-w * 0.5, w * 0.5].forEach((sx) => {
        const sLR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, slatH * 0.86, d - 0.09)), sMat);
        sLR.position.set(sx, sy, 0);
        cg.add(sLR);
      });
    }
    // 倒角实木箱盖（ExtrudeGeometry）
    const lidSh = new THREE.Shape();
    const lw = (w + 0.04) * 0.5;
    const ld = (d + 0.04) * 0.5;
    const lr = 0.022;
    lidSh.moveTo(-lw + lr, -ld);
    lidSh.lineTo(lw - lr, -ld);
    lidSh.quadraticCurveTo(lw, -ld, lw, -ld + lr);
    lidSh.lineTo(lw, ld - lr);
    lidSh.quadraticCurveTo(lw, ld, lw - lr, ld);
    lidSh.lineTo(-lw + lr, ld);
    lidSh.quadraticCurveTo(-lw, ld, -lw, ld - lr);
    lidSh.lineTo(-lw, -ld + lr);
    lidSh.quadraticCurveTo(-lw, -ld, -lw + lr, -ld);
    const lidGeo = tracker.geo(new THREE.ExtrudeGeometry(lidSh, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }));
    lidGeo.rotateX(Math.PI * 0.5);
    const lid = new THREE.Mesh(lidGeo, oarWoodMat);
    lid.position.y = h - 0.008;
    lid.castShadow = true;
    lid.receiveShadow = true;
    cg.add(lid);
    // 两道锻铁竖箍 + 四角铁角码与青铜铆钉
    [-w * 0.36, w * 0.36].forEach((bx) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, h - fH + 0.008, d + 0.048)), wroughtIronMat);
      band.position.set(bx, fH + (h - fH) * 0.5, 0);
      cg.add(band);
      [fH + 0.08, h - 0.08].forEach((ry) => {
        const rv = new THREE.Mesh(cacheRivetGeo, agedBronzeMat);
        rv.position.set(bx, ry, d * 0.5 + 0.028);
        cg.add(rv);
      });
    });
    if (hasLock) {
      const lPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.13, 0.022)), wroughtIronMat);
      lPlate.position.set(0, h - 0.12, d * 0.5 + 0.022);
      const lHasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.095, 0.022)), agedBronzeMat);
      lHasp.position.set(0, h - 0.095, d * 0.5 + 0.034);
      const lLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018, 0.0055, 6, 12)), agedBronzeMat);
      lLoop.position.set(0, h - 0.15, d * 0.5 + 0.038);
      cg.add(lPlate, lHasp, lLoop);
    }
    if (hasHandles) {
      [-1, 1].forEach((sx) => {
        const hm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.048, 0.095)), wroughtIronMat);
        hm.position.set(sx * (w * 0.5 + 0.016), fH + bodyH * 0.56, 0);
        const hr = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.0085, 6, 14)), agedBronzeMat);
        hr.rotation.y = Math.PI * 0.5;
        hr.position.set(sx * (w * 0.5 + 0.026), fH + bodyH * 0.44, 0);
        cg.add(hm, hr);
      });
    }
    return cg;
  }

  const crateLow = buildDetailedSupplyCrate(0.86, 0.50, 0.54, { hasLock: true, hasHandles: true });
  crateLow.name = 'secret_cache_crate_low';
  crateLow.position.set(0.58, 0, 0.36);
  crateLow.rotation.y = -0.10;
  const crateTop = buildDetailedSupplyCrate(0.54, 0.30, 0.38, { hasLock: true, hasHandles: false });
  crateTop.name = 'secret_cache_crate_top';
  crateTop.position.set(0.72, 0.50, 0.30);
  crateTop.rotation.y = 0.18;
  cacheGroup.add(crateLow, crateTop);

  // 3. 防水火漆密卷筒（3 卷捆扎横陈于低箱左前顶面，零碰上层小箱）
  for (let s = 0; s < 3; s++) {
    const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 10)), parchmentMat);
    scroll.rotation.z = Math.PI * 0.5;
    scroll.rotation.y = 0.24 + s * 0.06;
    scroll.position.set(0.30 + (s - 1) * 0.025, 0.535 + (s === 2 ? 0.050 : 0), 0.48 + (s === 1 ? 0.06 : 0));
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 8)), sealWaxMat);
    wax.position.set(scroll.position.x, scroll.position.y + 0.034, scroll.position.z);
    cacheGroup.add(scroll, wax);
  }

  // 4. H.createDetailedBookstack 封蜡旧账簿与翻开的暗河水文手札（稳落界碑左前托台，零悬空零穿碑）
  const ledgerBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.64,
    seed: 88,
    withShadow: true,
  });
  ledgerBooks.position.set(-0.84, 0.24, 0.18);
  ledgerBooks.rotation.y = 0.08;
  cacheGroup.add(ledgerBooks);

  /* ==========================================================================
   * 【三】R5 英雄级物品景 #3：暗河系舟石桩、盘卷湿缆、平卧双桨与应急防风油灯
   *   - 系舟石桩东移至 (5.72, 0.19, -2.02) 彻底避离码头倒角压顶石 (maxX=5.40)，湿缆拱越压顶石入水零穿石！
   * ========================================================================== */
  const mooringGroup = new THREE.Group();
  mooringGroup.name = 'secret_river_mooring_group';
  mooringGroup.position.set(0, 0, 0);
  group.add(mooringGroup);

  // 1. 定制 LatheGeometry 风化玄石系船石桩 + 厚重锻铁大系缆环（坐实于 (5.72, 0.19, -2.02)，距压顶石东沿 +6cm 净距！）
  const bollardGroup = new THREE.Group();
  bollardGroup.name = 'secret_river_mooring_bollard';
  bollardGroup.position.set(5.72, 0.19, -2.02);
  bollardGroup.add(H.createContactShadowDecal(tracker, { w: 0.78, d: 0.78, opacity: 0.48, y: 0.008, color: 0x050b16 }));

  const bollardProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.18, 0.28),
    new THREE.Vector2(0.16, 0.62),
    new THREE.Vector2(0.21, 0.72),
    new THREE.Vector2(0.22, 0.80),
    new THREE.Vector2(0.16, 0.88),
    new THREE.Vector2(0.002, 0.90),
  ];
  const bollard = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bollardProfile, 12)), stoneSteleMat);
  bollard.castShadow = true;
  const ironCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.024, 8, 18)), wroughtIronMat);
  ironCollar.rotation.x = Math.PI * 0.5;
  ironCollar.position.y = 0.52;
  const mooringRingPivot = new THREE.Group();
  mooringRingPivot.position.set(-0.19, 0.52, 0.04);
  const mooringRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.022, 8, 16)), wroughtIronMat);
  mooringRing.position.set(-0.07, -0.05, 0);
  mooringRing.rotation.y = Math.PI * 0.42;
  mooringRingPivot.add(mooringRing);
  bollardGroup.add(bollard, ironCollar, mooringRingPivot);

  // 2. 沿石桩盘绕 3 圈并平滑跨过压顶石顶面 (y_local = 0.085) 垂入暗河水面的湿麻缆绳（零穿石！）
  const ropePts = [];
  for (let k = 0; k <= 24; k++) {
    const t = k / 24;
    const ang = t * Math.PI * 5.2;
    const r = 0.205 + Math.sin(t * Math.PI) * 0.015;
    ropePts.push(new THREE.Vector3(Math.cos(ang) * r, 0.34 + t * 0.28, Math.sin(ang) * r));
  }
  ropePts.push(
    new THREE.Vector3(-0.34, 0.28, -0.04),
    new THREE.Vector3(-0.64, 0.13, -0.10),
    new THREE.Vector3(-0.98, 0.02, -0.16),
    new THREE.Vector3(-1.14, -0.62, -0.22),
    new THREE.Vector3(-1.22, -1.35, -0.28)
  );
  const ropeCurve = new THREE.CatmullRomCurve3(ropePts);
  const wetRopeMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ropeCurve, 46, 0.024, 7, false)), wetRopeMat);
  bollardGroup.add(wetRopeMesh);
  mooringGroup.add(bollardGroup);

  // 东侧步道平坦石板上的备用湿缆卷（世界 (6.42, 0.00, -1.24)，完全避离 bankCapRN）
  const coilShadow = H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.44, y: 0.008, color: 0x050b16 });
  coilShadow.position.set(6.42, 0.008, -1.24);
  mooringGroup.add(coilShadow);
  for (let c = 0; c < 3; c++) {
    const coil = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18 + c * 0.038, 0.022, 7, 20)), wetRopeMat);
    coil.rotation.x = Math.PI * 0.5;
    coil.position.set(6.42, 0.024 + c * 0.015, -1.24);
    mooringGroup.add(coil);
  }

  // 3. 平卧于系缆桩东侧平坦石板步道的双支精雕橡木船桨（新增车床手柄球头 + 缠革防滑套 + 铜铆钉护圈！）
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.028, 0.0);
  bladeShape.lineTo(0.028, 0.0);
  bladeShape.quadraticCurveTo(0.095, 0.18, 0.088, 0.48);
  bladeShape.quadraticCurveTo(0.08, 0.58, 0.0, 0.60);
  bladeShape.quadraticCurveTo(-0.08, 0.58, -0.088, 0.48);
  bladeShape.quadraticCurveTo(-0.095, 0.18, -0.028, 0.0);
  bladeShape.closePath();
  const bladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  }));
  bladeGeo.translate(0, 0, -0.011);
  const oarPommelGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.018),
    new THREE.Vector2(0.016, 0.085),
    new THREE.Vector2(0.024, 0.145),
    new THREE.Vector2(0.026, 0.160),
  ], 12));
  oarPommelGeo.rotateZ(-Math.PI * 0.5);

  function buildRestingOar(px, py, pz, yaw, pitch = 0, roll = 0) {
    const og = new THREE.Group();
    og.position.set(px, py, pz);
    og.rotation.set(pitch, yaw, roll);
    const pommel = new THREE.Mesh(oarPommelGeo, oarWoodMat);
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.021, 0.025, 1.40, 10)), oarWoodMat);
    shaft.rotation.z = -Math.PI * 0.5;
    shaft.position.x = 0.84;
    const blade = new THREE.Mesh(bladeGeo, oarWoodMat);
    blade.rotation.set(Math.PI * 0.5, 0, -Math.PI * 0.5);
    blade.position.set(1.06, 0, 0);
    const tipBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.028, 0.145)), agedBronzeMat);
    tipBand.position.set(1.63, 0, 0);
    const leatherCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.029, 0.030, 0.18, 10)), wroughtIronMat);
    leatherCollar.rotation.z = -Math.PI * 0.5;
    leatherCollar.position.x = 0.44;
    [0.35, 0.53].forEach((rx) => {
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.031, 0.006, 6, 12)), agedBronzeMat);
      ring.rotation.y = Math.PI * 0.5;
      ring.position.x = rx;
      og.add(ring);
    });
    og.add(pommel, shaft, blade, tipBand, leatherCollar);
    return og;
  }
  const oarShadow = H.createContactShadowDecal(tracker, { w: 1.82, d: 0.72, opacity: 0.44, y: 0.008, shape: 'rect', color: 0x050b16 });
  oarShadow.position.set(7.08, 0.008, -1.78);
  mooringGroup.add(
    oarShadow,
    buildRestingOar(6.24, 0.026, -1.96, -0.06, 0.0, 0.0),
    buildRestingOar(6.28, 0.026, -1.70, -0.09, 0.0, 0.0)
  );

  // 4. 桥头平坦石板上搁置的小型黄铜防风应急油灯（世界 (5.82, 0.00, -1.28)，远离 bankCapRN 南沿 -1.65，自发光暖琥珀芯零 PointLight）
  const oilLampGroup = new THREE.Group();
  oilLampGroup.position.set(5.82, 0, -1.28);
  const lampBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.15, 0.11, 10)), agedBronzeMat);
  lampBase.position.y = 0.055;
  const lampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffbd59),
    emissiveIntensity: 1.18,
    roughness: 0.15,
    transparent: true,
    opacity: 0.90,
  }));
  const lampGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 0.22, 8)), lampGlassMat);
  lampGlass.position.y = 0.22;
  const lampCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.11, 8)), agedBronzeMat);
  lampCap.position.y = 0.37;
  const lampHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.012, 6, 14, Math.PI)), agedBronzeMat);
  lampHandle.position.y = 0.42;

  const oilHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscShared,
    color: 0xffcf78,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const oilHalo = new THREE.Sprite(oilHaloMat);
  oilHalo.position.y = 0.24;
  oilHalo.scale.set(0.95, 0.95, 1);

  const oilFloorMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscShared,
    color: 0xffc66d,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const oilFloor = new THREE.Mesh(glowPoolGeo, oilFloorMat);
  oilFloor.position.y = 0.016;
  oilFloor.scale.setScalar(0.68);
  oilLampGroup.add(lampBase, lampGlass, lampCap, lampHandle, oilHalo, oilFloor);
  mooringGroup.add(oilLampGroup);

  /* ==========================================================================
   * 【四】R6 地面散落微细节：彻底清除低模绿圆饼苔藓，换用高精细柔和羽化石缝微苔 Decal + 墙根冷青碎岩 + 清点纸页
   * ========================================================================== */
  const scatterSpecs = [
    // 初代秘藏界碑与旧账簿旁散落的防潮清点羊皮纸页（收拢至界碑前平石板，零压箱底）
    { x: 12.28, z: -1.52, opts: { type: 'papers', count: 5, radius: 0.52, scale: 0.80, color: 0x1e40af, y: 0.022, seed: 421 } },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, sc.opts);
    cl.position.set(sc.x, 0, sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  }

  // R3 P0-2c：紧贴桥头路缘石缝的低对比柔和羽化潮湿微苔 Decal（退离希尔维亚脚前主通道，还原精雕青石砖质感）
  const seamMossTexA = createStoneSeamMossDecalTex(THREE, tracker, 411);
  const seamMossTexB = createStoneSeamMossDecalTex(THREE, tracker, 419);
  if (seamMossTexA && seamMossTexB) {
    const seamMossSpecs = [
      { x: -4.95, z: 2.46, w: 1.35, d: 0.92, rotY: 0.22, tex: seamMossTexA, opacity: 0.34 },
      { x: -5.35, z: -2.28, w: 1.25, d: 0.88, rotY: -0.35, tex: seamMossTexB, opacity: 0.32 },
      { x: 5.55,  z: 2.42, w: 1.35, d: 0.92, rotY: -0.18, tex: seamMossTexA, opacity: 0.34 },
      { x: 6.10,  z: -2.25, w: 1.28, d: 0.86, rotY: 0.40, tex: seamMossTexB, opacity: 0.30 },
    ];
    for (let i = 0; i < seamMossSpecs.length; i++) {
      const sm = seamMossSpecs[i];
      const smGeo = tracker.geo(new THREE.PlaneGeometry(sm.w, sm.d));
      smGeo.rotateX(-Math.PI * 0.5);
      const smMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: sm.tex,
        transparent: true,
        opacity: sm.opacity,
        roughness: 0.90,
        metalness: 0.02,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }));
      const smMesh = new THREE.Mesh(smGeo, smMat);
      smMesh.name = 'secret_stone_seam_moss_decal';
      smMesh.position.set(sm.x, 0.006, sm.z);
      smMesh.rotation.y = sm.rotY;
      smMesh.receiveShadow = true;
      group.add(smMesh);
    }
  }

  // 紧贴南北石壁勒脚与排水槽的克制冷青岩屑（严格贴靠极墙根，彻底删除穿出石砖的青白菱形残片 shardInst！）
  const chipGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  const cPos = chipGeo.attributes.position;
  for (let vi = 0; vi < cPos.count; vi++) {
    const vx = cPos.getX(vi);
    const vy = cPos.getY(vi);
    const vz = cPos.getZ(vi);
    cPos.setXYZ(
      vi,
      vx * (1.22 + 0.20 * Math.sin(vi * 2.7)),
      vy < 0 ? vy * 0.20 : vy * (0.42 + 0.14 * Math.cos(vi * 3.1)),
      vz * (0.90 + 0.18 * Math.cos(vi * 1.9))
    );
  }
  cPos.needsUpdate = true;
  chipGeo.computeVertexNormals();
  const chipMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c3c54,
    bumpMap: bumpAshlar,
    bumpScale: 0.014,
    roughness: 0.76,
    metalness: 0.08,
    flatShading: true,
  }));
  const chipCount = 44;
  const chipInst = new THREE.InstancedMesh(chipGeo, chipMat, chipCount);
  let chipSeed = 4091;
  const chipRnd = () => { chipSeed = (chipSeed * 1664525 + 1013904223) >>> 0; return chipSeed / 4294967296; };
  const cDummy = new THREE.Object3D();
  const cCol = new THREE.Color();
  for (let i = 0; i < chipCount; i++) {
    const onLeft = i % 2 === 0;
    const onNorth = (i >> 1) % 2 === 0;
    const cx = onLeft ? (-16.8 + chipRnd() * 11.4) : (5.8 + chipRnd() * 11.2);
    // 严格收拢紧贴北墙根 (-2.94..-2.74) 或南路缘外侧 (2.82..3.04)，绝不散落石砖通行区
    const cz = onNorth ? (-2.94 + chipRnd() * 0.20) : (2.82 + chipRnd() * 0.22);
    const sc = 0.50 + chipRnd() * 0.70;
    cDummy.position.set(cx, 0.012, cz);
    cDummy.rotation.set((chipRnd() - 0.5) * 0.16, chipRnd() * Math.PI * 2, (chipRnd() - 0.5) * 0.16);
    cDummy.scale.set(sc * (0.8 + chipRnd() * 0.5), sc * (0.48 + chipRnd() * 0.35), sc * (0.7 + chipRnd() * 0.45));
    cDummy.updateMatrix();
    chipInst.setMatrixAt(i, cDummy.matrix);
    const shade = 0.72 + chipRnd() * 0.32;
    cCol.setRGB(shade * 0.88, shade * 0.94, shade * 1.06);
    chipInst.setColorAt(i, cCol);
  }
  chipInst.instanceMatrix.needsUpdate = true;
  if (chipInst.instanceColor) chipInst.instanceColor.needsUpdate = true;
  group.add(chipInst);

  /* ==========================================================================
   * 【五】R8 新增 3 处原著轻小说质感 [E] 微交互（严避原场景 4 交互与 2 出口）
   *   1. secret_rune_crystal_lamp  @ (-7.35,  1.95) r=1.60（距原火把交互 2.72m）
   *   2. secret_river_mooring_oar  @ ( 5.85, -0.95) r=1.65（距原声呐 5.76m / 补给箱 3.95m）
   *   3. secret_founder_cache_stele @ (12.95, -1.25) r=1.65（距原补给箱 3.15m / 东门 4.11m）
   * ========================================================================== */
  const fxState = {
    lampPulse: 0,
    lampIdx: 0,
    mooringPulse: 0,
    mooringIdx: 0,
    cachePulse: 0,
    cacheIdx: 0,
  };

  const lampLines = [
    '黑曜石灯座内侧刻着一圈极细的防潮导魔阵，指尖刚送进一丝魔力，顶端的蓝晶便应声亮了起来。看来只有维斯特利亚直系的冰魔力能唤醒它。',
    '青铜符文环缓缓转了半圈，石壁缝里浮出一枚极淡的雪花箭头，正指着暗河东岸。……初代公爵修这条秘道时，大概真吃过摸黑撞墙的亏。',
    '冷蓝的晶光映在潮湿的石砖上，连水汽都跟着静了下来。比起大厅里晃眼的水晶吊灯，这盏藏在地下百年的灯台反而让人莫名踏实。',
  ];

  const mooringLines = [
    '系船铁环内侧磨得发亮，缠在石桩上的麻绳还带着淡淡的新松脂味。父亲每隔几年都会悄悄下来换缆绳吧，难怪他总说酒窖里湿气重、要亲自巡查。',
    '倚在石墩上的两支橡木桨裹着防滑旧鹿皮，旁边还留着一盏灌满灯油的小风灯。万一哪天夜里真得弃府而走，提上灯就能顺着暗河撑舟离岸。',
    '往暗河深处望去，冰晶映出的水脉一路向西林延伸。若真走水路，大概能神不知鬼不觉绕出利维莫尔领的岗哨。……但愿这双桨永远只用来积灰。',
  ];

  const cacheLines = [
    '翻开防水皮面旧账簿，最末一页的墨迹居然还不算陈旧：「霜月补换干粮三匣、无记名银币百枚、备用防风火折六枚。」字迹端方冷峻，是父亲亲手登的册。',
    '小界碑上的雪花盾徽被水汽浸出了斑驳的铜绿，底下的防水火漆密卷封口完好。表面上悠闲安稳的公爵府，地底竟把百年后的退路都算得滴水不漏。',
    '合上账簿时，铜书签在石台上轻轻碰出一声清响。希尔维亚默记下箱中补给的位置，微微抿唇——既然留了后手，那更得把前路走得漂漂亮亮才行。',
  ];

  // 全部道具区 [E] 交互 FloorMarker 默认态 100% 隐藏（完整保留 3 个 [E] 交互功能，彻底消除灯座旁青蓝圆环）
  function addPropMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.58, isPortal: false, opacity: 0.0 });
    mk.group.position.set(x, 0, z);
    mk.group.visible = false;
    const ring = mk.group.children[0] || null;
    const gem = mk.group.children[1] || null;
    if (gem) gem.visible = false;
    if (ring) {
      ring.visible = false;
      if (ring.material && ring.material.uniforms && ring.material.uniforms.uOpacity) {
        ring.material.uniforms.uOpacity.value = 0;
      }
    }
    group.add(mk.group);
    interactMarkers.push({ mk, ring, gem });
  }
  addPropMarker(-7.35, 1.95, 0x38bdf8);
  addPropMarker(5.85, -0.95, 0xf5c872);
  addPropMarker(12.95, -1.25, 0x93c5fd);

  const interactables = [
    {
      id: 'secret_rune_crystal_lamp',
      label: '古族密文水晶灯台',
      prompt: '按 [E] 触碰古族密文水晶灯台 · 探察导魔符文',
      x: -7.35,
      z: 1.95,
      radius: 1.60,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.lampPulse = 1.0;
        playSfx('crystal');
        scheduleEvent(0.22, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0x67e8f9, intensity: 4.2, x: -7.35, y: 1.9, z: 2.34 });
        const msg = lampLines[fxState.lampIdx % lampLines.length];
        fxState.lampIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'secret_river_mooring_oar',
      label: '暗河系舟石桩与旧桨',
      prompt: '按 [E] 查看暗河系舟石桩 · 轻触湿缆与应急风灯',
      x: 5.85,
      z: -0.95,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.mooringPulse = 1.0;
        playSfx('water');
        scheduleEvent(0.20, () => playSfx('wood'));
        triggerAtmospherePulse({ color: 0xffd27d, intensity: 3.6, x: 5.95, y: 1.1, z: -1.35 });
        const msg = mooringLines[fxState.mooringIdx % mooringLines.length];
        fxState.mooringIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'secret_founder_cache_stele',
      label: '初代公爵秘藏界碑与旧账簿',
      prompt: '按 [E] 翻阅秘藏界碑旁的封蜡旧账簿 · 清点应急密藏',
      x: 12.95,
      z: -1.25,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.cachePulse = 1.0;
        playSfx('paper');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: 12.95, y: 1.5, z: -2.15 });
        const msg = cacheLines[fxState.cacheIdx % cacheLines.length];
        fxState.cacheIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【六】零每帧 GC 动态更新 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  const EMPTY_ENV = Object.freeze({});

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const e = env || EMPTY_ENV;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互脉冲衰减
    fxState.lampPulse = Math.max(0, fxState.lampPulse - safeDt * 0.28);
    fxState.mooringPulse = Math.max(0, fxState.mooringPulse - safeDt * 0.28);
    fxState.cachePulse = Math.max(0, fxState.cachePulse - safeDt * 0.28);

    // 3. 古族密文水晶灯台组呼吸律动与符文环旋转（严控 emissiveIntensity <= 1.25、halo <= 0.28、floorPool <= 0.14）
    for (let i = 0; i < crystalPedestals.length; i++) {
      const cp = crystalPedestals[i];
      const boost = i === 0 ? fxState.lampPulse : fxState.lampPulse * 0.45;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 2.6 + cp.phase);
      const speedMult = 1.0 + boost * 2.8;

      cp.crystalPivot.position.y = cp.crystalCenterY + Math.sin(elapsed * 2.1 + cp.phase) * CRYSTAL_BOB_AMP;
      cp.crystalPivot.rotation.y = elapsed * 0.72 * speedMult + cp.phase;
      cp.ringOuter.rotation.y = elapsed * 0.48 * speedMult + cp.phase;
      cp.ringOuter.rotation.z = elapsed * 0.26 * speedMult;
      cp.ringInner.rotation.y = -elapsed * 0.66 * speedMult - cp.phase;

      cp.coreMat.emissiveIntensity = Math.min(1.25, (0.94 + night * 0.10 + boost * 0.24) * breath);
      cp.shellMat.emissiveIntensity = Math.min(0.70, (0.34 + boost * 0.28) * breath);
      cp.haloMat.opacity = Math.min(0.28, (0.18 + fog * 0.04 + boost * 0.08) * breath);
      cp.floorPoolMat.opacity = Math.min(0.16, (0.08 + night * 0.02 + boost * 0.06) * breath);
    }

    // 4. 地下雕石水晶地灯与锻铁壁挂符文提灯轻柔呼吸律动（严控 emissiveIntensity <= 1.25、halo <= 0.30）
    for (let i = 0; i < runeLanternUnits.length; i++) {
      const rl = runeLanternUnits[i];
      const fl = 0.90 + 0.10 * Math.sin(elapsed * 3.6 + rl.phase);
      rl.prism.rotation.y = elapsed * 0.65 + rl.phase;
      rl.prism.position.y = rl.baseY + Math.sin(elapsed * 2.2 + rl.phase) * 0.015;
      rl.prismMat.emissiveIntensity = Math.min(1.25, (0.98 + night * 0.12 + fxState.lampPulse * 0.18) * fl);
      rl.haloMat.opacity = Math.min(0.30, (0.20 + fog * 0.05) * fl);
      rl.poolMat.opacity = Math.min(0.14, (0.09 + night * 0.03 + fog * 0.02) * fl);
    }

    // 5. 暗河系舟铁环轻摆与应急防风油灯暖光微颤（严控 emissiveIntensity <= 1.25、halo <= 0.32）
    const oilFlk = 0.91 + 0.09 * Math.sin(elapsed * 7.8) + 0.04 * Math.cos(elapsed * 13.2);
    const mBoost = fxState.mooringPulse;
    mooringRingPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.03 + Math.sin(elapsed * 8.0) * 0.18 * mBoost;
    lampGlassMat.emissiveIntensity = Math.min(1.25, (1.02 + mBoost * 0.22) * oilFlk);
    oilHaloMat.opacity = Math.min(0.32, (0.22 + mBoost * 0.10) * oilFlk);
    oilFloorMat.opacity = Math.min(0.16, (0.10 + mBoost * 0.06) * oilFlk);

    // 6. 初代公爵秘藏界碑微光与旧账簿铜书签微动
    const cBoost = fxState.cachePulse;
    cacheSteleFaceMat.emissiveIntensity = Math.min(1.25, 0.36 + 0.06 * Math.sin(elapsed * 1.9) + cBoost * 0.85);
    ledgerBooks.update(elapsed);

    // 7. 散落微细节更新 & 强制保持全部道具区 FloorMarker 隐形
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.group.visible = false;
      if (im.gem) im.gem.visible = false;
      if (im.ring) {
        im.ring.visible = false;
        if (im.ring.material && im.ring.material.uniforms && im.ring.material.uniforms.uOpacity) {
          im.ring.material.uniforms.uOpacity.value = 0;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    runeLanternUnits.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    crystalPedestals.length = 0;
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
