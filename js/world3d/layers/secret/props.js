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
 * 绘制初代公爵应急秘藏界碑正面贴图（漫反射 + 自发光符文遮罩）
 * 严格遵循幽青石 + 冰蓝雪晶 + 黯金纹章协调色调
 */
function createCacheSteleTextures(THREE, tracker) {
  const w = 384;
  const h = 512;
  const cMap = makeSafeCanvas(w, h);
  const cEm = makeSafeCanvas(w, h);
  if (!cMap || !cEm) return { map: null, emissiveMap: null };

  const ctx = cMap.getContext('2d');
  const ectx = cEm.getContext('2d');
  if (!ctx || !ectx) return { map: null, emissiveMap: null };

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#2c3a52');
  bg.addColorStop(0.55, '#1e293d');
  bg.addColorStop(1, '#141c2b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // 石面风化细纹与潮痕
  let seed = 7319;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(186,230,253,0.045)' : 'rgba(6,10,20,0.12)';
    ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 2 + rnd() * 4);
  }

  // 双线黯金外框与哥特尖拱额线
  const drawFrame = (g, col, lw) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.strokeRect(20, 22, w - 40, h - 44);
    g.lineWidth = lw * 0.55;
    g.beginPath();
    g.moveTo(34, 128);
    g.quadraticCurveTo(w * 0.5, 32, w - 34, 128);
    g.lineTo(w - 34, h - 34);
    g.lineTo(34, h - 34);
    g.closePath();
    g.stroke();
  };
  drawFrame(ctx, '#c9a659', 5);
  drawFrame(ectx, '#38bdf8', 3);

  // 威斯特利亚初代六瓣雪花盾徽
  const drawCrest = (g, shieldCol, flakeCol) => {
    const cx = w * 0.5;
    const cy = 128;
    g.save();
    g.strokeStyle = shieldCol;
    g.lineWidth = 3.6;
    g.beginPath();
    g.moveTo(cx, 78);
    g.lineTo(cx + 42, 98);
    g.lineTo(cx + 36, 152);
    g.quadraticCurveTo(cx, 184, cx, 184);
    g.quadraticCurveTo(cx, 184, cx - 36, 152);
    g.lineTo(cx - 42, 98);
    g.closePath();
    g.stroke();

    g.strokeStyle = flakeCol;
    g.lineWidth = 2.8;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
      g.stroke();
      const mx = cx + Math.cos(a) * 17;
      const my = cy + Math.sin(a) * 17;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(mx, my);
        g.lineTo(mx + Math.cos(a + s * 0.58) * 9, my + Math.sin(a + s * 0.58) * 9);
        g.stroke();
      }
    }
    g.restore();
  };
  drawCrest(ctx, '#d9b86c', '#dbeafe');
  drawCrest(ectx, '#fde68a', '#7dd3fc');

  // 秘藏界碑古铭与补给清单暗记
  const lines = [
    'VESTERIA · DEPOT III',
    '暗 河 东 岸 · 秘 藏 界 碑',
    '干 粮 三 匣 · 银 币 百 枚',
    '防 潮 封 蜡 · 五 载 一 换',
    '若 逢 长 夜 · 乘 舟 顺 流',
    '西 渠 出 林 · 切 莫 回 首',
  ];
  const drawLines = (g, mainCol, accentCol) => {
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < lines.length; i++) {
      g.font = i === 0
        ? 'bold 17px Georgia, serif'
        : i === 1
          ? 'bold 20px "Microsoft YaHei", serif'
          : '17px "Microsoft YaHei", serif';
      g.fillStyle = i <= 1 ? accentCol : mainCol;
      g.fillText(lines[i], w * 0.5, 224 + i * 42);
    }
    g.restore();
  };
  drawLines(ctx, '#cbd5e1', '#e2c375');
  drawLines(ectx, '#7dd3fc', '#fde68a');

  const map = new THREE.CanvasTexture(cMap);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 4;
  emissiveMap.anisotropy = 4;
  map.needsUpdate = true;
  emissiveMap.needsUpdate = true;
  return {
    map: tracker.tex(map),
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

  const obsidianMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161f30,
    bumpMap: bumpAshlar,
    bumpScale: 0.018,
    roughness: 0.36,
    metalness: 0.42,
  }));
  const stoneSteleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a3852,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.66,
    metalness: 0.14,
  }));
  const agedBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9a659,
    bumpMap: bumpIron,
    bumpScale: 0.012,
    roughness: 0.34,
    metalness: 0.86,
  }));
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1c2535,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.44,
    metalness: 0.84,
  }));
  const wetOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x473123,
    map: darkOakMap,
    bumpMap: bumpWood,
    bumpScale: 0.016,
    roughnessMap: roughWood,
    roughness: 0.68,
    metalness: 0.06,
  }));
  const oarWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x62442e,
    bumpMap: bumpWood,
    bumpScale: 0.014,
    roughness: 0.64,
    metalness: 0.05,
  }));
  const wetRopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b6a4e,
    roughness: 0.90,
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
   * 【一】R5 英雄级物品景 #1：古族密文水晶灯台组 + 地下雕石水晶地灯 + 锻铁符文壁灯
   *   - 主交互灯台：西侧南缘 (-7.35, 2.34)，配双层青铜符文环与地面幽蓝晕光贴花
   *   - 装饰副灯台：西桥头北缘 (-4.82, -1.78)，呼应 hero / props 机位桥头构图
   *   - 东桥南岸低矮雕石水晶地灯 (5.75, 2.18) + 两壁挂锻铁符文壁灯（零户外路灯、零新增 PointLight）
   * ========================================================================== */
  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.39, 0.12),
    new THREE.Vector2(0.28, 0.24),
    new THREE.Vector2(0.32, 0.32),
    new THREE.Vector2(0.18, 0.56),
    new THREE.Vector2(0.14, 0.94),
    new THREE.Vector2(0.22, 1.06),
    new THREE.Vector2(0.15, 1.18),
    new THREE.Vector2(0.28, 1.32),
    new THREE.Vector2(0.24, 1.40),
    new THREE.Vector2(0.002, 1.42),
  ];
  const pedestalGeo = tracker.geo(new THREE.LatheGeometry(pedestalProfile, 8));
  const crystalCoreGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));
  const crystalShellGeo = tracker.geo(new THREE.OctahedronGeometry(0.28, 0));
  const outerRuneRingGeo = tracker.geo(new THREE.TorusGeometry(0.40, 0.016, 8, 28));
  const innerRuneRingGeo = tracker.geo(new THREE.TorusGeometry(0.31, 0.012, 6, 22));
  const glowPoolGeo = tracker.geo(new THREE.CircleGeometry(1.55, 24));
  glowPoolGeo.rotateX(-Math.PI * 0.5);

  function buildRuneCrystalPedestal(x, z, scale = 1.0, phase = 0) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.scale.setScalar(scale);

    // 接触阴影贴地去悬浮
    pg.add(H.createContactShadowDecal(tracker, { w: 1.32, d: 1.32, opacity: 0.52, color: 0x050b16 }));

    // 黑曜石八棱雕花灯座
    const baseMesh = new THREE.Mesh(pedestalGeo, obsidianMat);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    pg.add(baseMesh);

    // 底座四向古铜爪撑与腰部青铜箍环
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const claw = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.14, 0.08)), agedBronzeMat);
      claw.position.set(Math.cos(a) * 0.34, 0.08, Math.sin(a) * 0.34);
      claw.rotation.y = -a;
      pg.add(claw);
    }
    [0.32, 1.06, 1.34].forEach((ry, idx) => {
      const band = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(idx === 0 ? 0.32 : idx === 1 ? 0.225 : 0.285, 0.018, 6, 16)),
        agedBronzeMat
      );
      band.rotation.x = Math.PI * 0.5;
      band.position.y = ry;
      pg.add(band);
    });

    // 顶部四支护晶青铜曲爪
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const prong = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.022, 0.44, 6)), agedBronzeMat);
      prong.position.set(Math.cos(a) * 0.23, 1.56, Math.sin(a) * 0.23);
      prong.rotation.z = -Math.cos(a) * 0.22;
      prong.rotation.x = Math.sin(a) * 0.22;
      pg.add(prong);
    }

    // 悬浮幽蓝多面体魔晶芯 + 冰透外棱罩（靠自发光吃 Bloom，零新增 PointLight）
    const coreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0f7ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.85,
      roughness: 0.12,
      metalness: 0.10,
    }));
    const shellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.45,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.46,
    }));
    const crystalPivot = new THREE.Group();
    crystalPivot.position.y = 1.76;
    const core = new THREE.Mesh(crystalCoreGeo, coreMat);
    core.scale.set(0.76, 1.42, 0.76);
    const shell = new THREE.Mesh(crystalShellGeo, shellMat);
    shell.scale.set(0.84, 1.48, 0.84);
    crystalPivot.add(core, shell);
    pg.add(crystalPivot);

    // 双层倾斜古族青铜符文环
    const ringOuter = new THREE.Mesh(outerRuneRingGeo, agedBronzeMat);
    ringOuter.position.y = 1.76;
    ringOuter.rotation.set(0.95, 0.3, 0);
    const ringInner = new THREE.Mesh(innerRuneRingGeo, agedBronzeMat);
    ringInner.position.y = 1.76;
    ringInner.rotation.set(-0.85, -0.4, 0);
    pg.add(ringOuter, ringInner);

    // 魔晶柔和光晕精灵 + 地面冰蓝晕光贴花
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscShared,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.78;
    halo.scale.set(1.75, 1.75, 1);
    pg.add(halo);

    const floorPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscShared,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const floorPool = new THREE.Mesh(glowPoolGeo, floorPoolMat);
    floorPool.position.y = 0.015;
    pg.add(floorPool);

    group.add(pg);
    const entry = {
      group: pg,
      crystalPivot,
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

  // 主交互水晶灯台（西侧南缘）+ 西桥头北岸观河副灯台（装饰对称）
  buildRuneCrystalPedestal(-7.35, 2.34, 1.0, 0.0);
  buildRuneCrystalPedestal(-4.82, -1.78, 0.92, 2.1);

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
      emissiveIntensity: 1.55,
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
      opacity: 0.34,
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
      emissiveIntensity: 1.45,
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
      opacity: 0.30,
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

  buildStonePlinthLantern(5.75, 2.18, 0.4);
  buildWallRuneSconce(-12.02, 2.28, -3.08, 1.9);
  buildWallRuneSconce(11.45, 2.28, -3.08, 3.4);

  /* ==========================================================================
   * 【二】R5 英雄级物品景 #2：初代公爵应急秘藏与古纹章小界碑组
   *   位置：东段北墙下 x = +12.95, z = -2.28（介于原补给箱 9.8 与东铁栅 16.8 之间）
   * ========================================================================== */
  const cacheGroup = new THREE.Group();
  cacheGroup.name = 'secret_founder_cache_group';
  cacheGroup.position.set(12.95, 0, -2.28);
  group.add(cacheGroup);

  // 整组底部大接触阴影（彻底去悬浮）
  cacheGroup.add(H.createContactShadowDecal(tracker, { w: 2.85, d: 1.48, opacity: 0.52, shape: 'rect', color: 0x050b16 }));

  // 1. 定制 ExtrudeGeometry 斜角哥特尖顶密文界碑
  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.56, 0.0);
  steleShape.lineTo(0.56, 0.0);
  steleShape.lineTo(0.54, 1.38);
  steleShape.quadraticCurveTo(0.52, 1.72, 0.0, 2.02);
  steleShape.quadraticCurveTo(-0.52, 1.72, -0.54, 1.38);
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
  steleStone.position.set(-0.24, 0, -0.16);
  steleStone.castShadow = true;
  steleStone.receiveShadow = true;

  const stelePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.24, 0.56)), obsidianMat);
  stelePlinth.position.set(-0.24, 0.12, -0.14);
  const steleApexGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), agedBronzeMat);
  steleApexGem.position.set(-0.24, 2.34, -0.14);

  const cacheSteleTex = createCacheSteleTextures(THREE, tracker);
  const cacheSteleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cacheSteleTex.map,
    emissiveMap: cacheSteleTex.emissiveMap,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.32,
    roughness: 0.54,
    metalness: 0.16,
  }));
  const cacheSteleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.92, 1.24)), cacheSteleFaceMat);
  cacheSteleFace.position.set(-0.24, 1.04, 0.008);
  cacheGroup.add(stelePlinth, steleStone, steleApexGem, cacheSteleFace);

  // 2. 右侧铁箍双层深橡木秘藏补给箱 + 黄铜锁扣
  const crateLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.52, 0.62)), wetOakMat);
  crateLow.position.set(0.68, 0.26, 0.02);
  crateLow.rotation.y = -0.12;
  crateLow.castShadow = true;
  for (const bx of [-0.43, 0.43]) {
    const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.54, 0.65)), wroughtIronMat);
    band.position.set(0.68 + bx * Math.cos(-0.12), 0.26, 0.02 - bx * Math.sin(-0.12));
    band.rotation.y = -0.12;
    cacheGroup.add(band);
  }
  const crateLock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.16, 0.05)), agedBronzeMat);
  crateLock.position.set(0.64, 0.36, 0.34);
  crateLock.rotation.y = -0.12;

  const crateTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.32, 0.44)), wetOakMat);
  crateTop.position.set(0.84, 0.68, -0.06);
  crateTop.rotation.y = 0.22;
  cacheGroup.add(crateLow, crateLock, crateTop);

  // 3. 防水火漆密卷筒（3 卷捆扎横陈于低箱前缘）
  for (let s = 0; s < 3; s++) {
    const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.36, 10)), parchmentMat);
    scroll.rotation.z = Math.PI * 0.5;
    scroll.rotation.y = 0.28 + s * 0.06;
    scroll.position.set(0.48 + (s - 1) * 0.03, 0.555 + (s === 2 ? 0.055 : 0), 0.16 + (s === 1 ? 0.07 : 0));
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.016, 8)), sealWaxMat);
    wax.position.set(scroll.position.x, scroll.position.y + 0.036, scroll.position.z);
    cacheGroup.add(scroll, wax);
  }

  // 4. H.createDetailedBookstack 封蜡旧账簿与翻开的暗河水文手札（置石台右前）
  const ledgerBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.78,
    seed: 88,
    withShadow: true,
  });
  ledgerBooks.position.set(-0.88, 0.24, 0.08);
  ledgerBooks.rotation.y = 0.32;
  cacheGroup.add(ledgerBooks);

  /* ==========================================================================
   * 【三】R5 英雄级物品景 #3：暗河系舟石桩、盘卷湿缆、倚石双桨与应急防风油灯
   *   位置：东桥头北侧驳岸平台 x = +5.65, z = -1.75（黄金焦点，props/hero 同框）
   * ========================================================================== */
  const mooringGroup = new THREE.Group();
  mooringGroup.name = 'secret_river_mooring_group';
  mooringGroup.position.set(5.65, 0, -1.75);
  group.add(mooringGroup);

  mooringGroup.add(H.createContactShadowDecal(tracker, { w: 1.95, d: 1.42, opacity: 0.52, color: 0x050b16 }));

  // 1. 定制 LatheGeometry 风化玄石系船石桩 + 厚重锻铁大系缆环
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
  mooringGroup.add(bollard, ironCollar, mooringRingPivot);

  // 2. 沿石桩盘绕 3 圈并斜垂向暗河水面的湿麻缆绳（TubeGeometry + CatmullRomCurve3）
  const ropePts = [];
  for (let k = 0; k <= 24; k++) {
    const t = k / 24;
    const ang = t * Math.PI * 5.2;
    const r = 0.205 + Math.sin(t * Math.PI) * 0.015;
    ropePts.push(new THREE.Vector3(Math.cos(ang) * r, 0.34 + t * 0.28, Math.sin(ang) * r));
  }
  // 绳尾垂入暗河水面方向（-X 方向为暗河河槽）
  ropePts.push(
    new THREE.Vector3(-0.34, 0.36, -0.08),
    new THREE.Vector3(-0.56, 0.04, -0.18),
    new THREE.Vector3(-0.74, -0.45, -0.26),
    new THREE.Vector3(-0.88, -1.08, -0.32)
  );
  const ropeCurve = new THREE.CatmullRomCurve3(ropePts);
  const wetRopeMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ropeCurve, 44, 0.024, 7, false)), wetRopeMat);
  mooringGroup.add(wetRopeMesh);

  // 桩脚盘放的一圈备用湿缆卷
  for (let c = 0; c < 3; c++) {
    const coil = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20 + c * 0.042, 0.024, 7, 20)), wetRopeMat);
    coil.rotation.x = Math.PI * 0.5;
    coil.position.set(0.42, 0.03 + c * 0.016, 0.22);
    mooringGroup.add(coil);
  }

  // 3. 平卧于潮湿驳岸石面与缆卷旁的双支橡木铜箍暗河船桨（零悬空直立木桨！）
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

  function buildRestingOar(px, py, pz, yaw, pitch = 0, roll = 0) {
    const og = new THREE.Group();
    og.position.set(px, py, pz);
    og.rotation.set(pitch, yaw, roll);
    // 沿局部 +X 轴水平伸展的木桨身与渐变桨叶，平贴石面
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 1.52, 8)), oarWoodMat);
    shaft.rotation.z = -Math.PI * 0.5;
    shaft.position.x = 0.76;
    const blade = new THREE.Mesh(bladeGeo, oarWoodMat);
    blade.rotation.set(Math.PI * 0.5, 0, -Math.PI * 0.5);
    blade.position.set(1.06, 0, 0);
    const tipBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.028, 0.145)), agedBronzeMat);
    tipBand.position.set(1.63, 0, 0);
    const gripBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.030, 0.16, 8)), wroughtIronMat);
    gripBand.rotation.z = -Math.PI * 0.5;
    gripBand.position.x = 0.16;
    og.add(shaft, blade, tipBand, gripBand);
    return og;
  }
  // 两支木桨平放交叠在系缆桩东侧潮湿石板上（第二支桨柄轻压在第一支桨身与麻缆卷上，完全符合重力物理）
  mooringGroup.add(
    buildRestingOar(0.24, 0.030, -0.34, 0.24, 0.0, 0.0),
    buildRestingOar(0.18, 0.056, -0.10, -0.16, 0.0, -0.02)
  );

  // 4. 桩旁石面上搁置的小型黄铜防风应急油灯（自发光暖琥珀芯 + 柔和暖金地映，零 PointLight）
  const oilLampGroup = new THREE.Group();
  oilLampGroup.position.set(0.32, 0, 0.52);
  const lampBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.15, 0.11, 10)), agedBronzeMat);
  lampBase.position.y = 0.055;
  const lampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffbd59),
    emissiveIntensity: 1.75,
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
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const oilHalo = new THREE.Sprite(oilHaloMat);
  oilHalo.position.y = 0.24;
  oilHalo.scale.set(1.15, 1.15, 1);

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
   * 【四】R6 地面散落微细节：贴墙根冷青不规则碎岩片（无药丸状灰卵石）、冷青洞苔、清点纸页与冰晶碎屑
   * ========================================================================== */
  const scatterSpecs = [
    // 幽青冷苔斑（桥头与暗河石阶两侧）
    { x: -5.4,  z: 1.85,  opts: { type: 'moss', count: 14, radius: 1.45, scale: 0.75, color: 0x2a666b, seed: 411 } },
    { x: 5.9,   z: 1.65,  opts: { type: 'moss', count: 14, radius: 1.45, scale: 0.75, color: 0x2a666b, seed: 412 } },
    // 初代秘藏界碑与旧账簿旁散落的防潮清点羊皮纸页
    { x: 12.15, z: -1.68, opts: { type: 'papers', count: 5, radius: 0.85, scale: 0.84, color: 0x1e40af, y: 0.022, seed: 421 } },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, sc.opts);
    cl.position.set(sc.x, 0, sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  }

  // 紧贴南北石壁勒脚与排水槽的不规则尖角冷青岩屑（平底削角八面体 + flatShading，彻底取代药丸状鹅卵石）
  const chipGeo = tracker.geo(new THREE.OctahedronGeometry(0.075, 0));
  const cPos = chipGeo.attributes.position;
  for (let vi = 0; vi < cPos.count; vi++) {
    const vx = cPos.getX(vi);
    const vy = cPos.getY(vi);
    const vz = cPos.getZ(vi);
    cPos.setXYZ(
      vi,
      vx * (1.28 + 0.25 * Math.sin(vi * 2.7)),
      vy < 0 ? vy * 0.22 : vy * (0.48 + 0.16 * Math.cos(vi * 3.1)),
      vz * (0.92 + 0.22 * Math.cos(vi * 1.9))
    );
  }
  cPos.needsUpdate = true;
  chipGeo.computeVertexNormals();
  const chipMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x243247,
    bumpMap: bumpAshlar,
    bumpScale: 0.016,
    roughness: 0.72,
    metalness: 0.12,
    flatShading: true,
  }));
  const chipCount = 68;
  const chipInst = new THREE.InstancedMesh(chipGeo, chipMat, chipCount);
  let chipSeed = 4091;
  const chipRnd = () => { chipSeed = (chipSeed * 1664525 + 1013904223) >>> 0; return chipSeed / 4294967296; };
  const cDummy = new THREE.Object3D();
  const cCol = new THREE.Color();
  for (let i = 0; i < chipCount; i++) {
    const onLeft = i % 2 === 0;
    const onNorth = (i >> 1) % 2 === 0;
    const cx = onLeft ? (-16.8 + chipRnd() * 11.4) : (5.8 + chipRnd() * 11.2);
    // 严格收拢紧贴北墙根 (-2.88..-2.58) 或南缘路牙缝 (2.78..3.04)，绝不散落步行道中央
    const cz = onNorth ? (-2.88 + chipRnd() * 0.30) : (2.78 + chipRnd() * 0.26);
    const sc = 0.55 + chipRnd() * 0.92;
    cDummy.position.set(cx, 0.014, cz);
    cDummy.rotation.set((chipRnd() - 0.5) * 0.18, chipRnd() * Math.PI * 2, (chipRnd() - 0.5) * 0.18);
    cDummy.scale.set(sc * (0.8 + chipRnd() * 0.6), sc * (0.55 + chipRnd() * 0.45), sc * (0.7 + chipRnd() * 0.5));
    cDummy.updateMatrix();
    chipInst.setMatrixAt(i, cDummy.matrix);
    const shade = 0.72 + chipRnd() * 0.34;
    cCol.setRGB(shade * 0.88, shade * 0.94, shade * 1.06);
    chipInst.setColorAt(i, cCol);
  }
  chipInst.instanceMatrix.needsUpdate = true;
  if (chipInst.instanceColor) chipInst.instanceColor.needsUpdate = true;
  group.add(chipInst);

  // 定制 InstancedMesh 地面微光冰晶碎屑（点缀湿石缝与桥头边缘，呼应暗河荧光主题）
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  const shardMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.72,
    roughness: 0.16,
    metalness: 0.18,
  }));
  const shardSpots = [
    [-14.2, -2.02], [-13.6, -2.18], [-8.6, 2.22], [-6.2, 2.16], [-5.2, -2.14],
    [-4.7, 2.08], [5.3, -2.12], [6.4, 2.04], [8.8, -2.16], [11.6, 2.18], [14.4, -2.05], [15.1, 2.12],
  ];
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, shardSpots.length);
  const sDummy = new THREE.Object3D();
  for (let i = 0; i < shardSpots.length; i++) {
    const [sx, sz] = shardSpots[i];
    sDummy.position.set(sx, 0.04, sz);
    sDummy.rotation.set(0.3 + i * 0.4, i * 1.1, 0.25);
    const sc = 0.72 + (i % 3) * 0.34;
    sDummy.scale.set(sc * 0.7, sc * 1.45, sc * 0.7);
    sDummy.updateMatrix();
    shardInst.setMatrixAt(i, sDummy.matrix);
  }
  shardInst.instanceMatrix.needsUpdate = true;
  group.add(shardInst);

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

  function addPropMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.58, isPortal: false, opacity: 0.22 });
    mk.group.position.set(x, 0, z);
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
    interactMarkers.push({ mk, ring, gem, x, z, maxDist: 2.45, peakOp: 0.22 });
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
  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const e = env || {};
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

    // 3. 古族密文水晶灯台组呼吸律动与符文环旋转
    for (let i = 0; i < crystalPedestals.length; i++) {
      const cp = crystalPedestals[i];
      const boost = i === 0 ? fxState.lampPulse : fxState.lampPulse * 0.45;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 2.6 + cp.phase);
      const speedMult = 1.0 + boost * 2.8;

      cp.crystalPivot.position.y = 1.76 + Math.sin(elapsed * 2.1 + cp.phase) * 0.045;
      cp.crystalPivot.rotation.y = elapsed * 0.72 * speedMult + cp.phase;
      cp.ringOuter.rotation.y = elapsed * 0.48 * speedMult + cp.phase;
      cp.ringOuter.rotation.z = elapsed * 0.26 * speedMult;
      cp.ringInner.rotation.y = -elapsed * 0.66 * speedMult - cp.phase;

      cp.coreMat.emissiveIntensity = (1.65 + night * 0.28 + boost * 1.85) * breath;
      cp.shellMat.emissiveIntensity = (0.42 + boost * 0.72) * breath;
      cp.haloMat.opacity = Math.min(0.88, (0.42 + fog * 0.14 + boost * 0.36) * breath);
      cp.floorPoolMat.opacity = Math.min(0.55, (0.20 + night * 0.06 + boost * 0.26) * breath);
    }

    // 4. 地下雕石水晶地灯与锻铁壁挂符文提灯轻柔呼吸律动
    for (let i = 0; i < runeLanternUnits.length; i++) {
      const rl = runeLanternUnits[i];
      const fl = 0.90 + 0.10 * Math.sin(elapsed * 3.6 + rl.phase);
      rl.prism.rotation.y = elapsed * 0.65 + rl.phase;
      rl.prism.position.y = rl.baseY + Math.sin(elapsed * 2.2 + rl.phase) * 0.015;
      rl.prismMat.emissiveIntensity = (1.35 + night * 0.25 + fxState.lampPulse * 0.55) * fl;
      rl.haloMat.opacity = Math.min(0.46, (0.28 + fog * 0.08) * fl);
      rl.poolMat.opacity = (0.14 + night * 0.05 + fog * 0.04) * fl;
    }

    // 5. 暗河系舟铁环轻摆与应急防风油灯暖光微颤
    const oilFlk = 0.91 + 0.09 * Math.sin(elapsed * 7.8) + 0.04 * Math.cos(elapsed * 13.2);
    const mBoost = fxState.mooringPulse;
    mooringRingPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.03 + Math.sin(elapsed * 8.0) * 0.18 * mBoost;
    lampGlassMat.emissiveIntensity = (1.55 + mBoost * 1.35) * oilFlk;
    oilHaloMat.opacity = Math.min(0.82, (0.42 + mBoost * 0.34) * oilFlk);
    oilFloorMat.opacity = Math.min(0.52, (0.22 + mBoost * 0.22) * oilFlk);

    // 6. 初代公爵秘藏界碑微光与旧账簿铜书签微动
    const cBoost = fxState.cachePulse;
    cacheSteleFaceMat.emissiveIntensity = 0.28 + 0.08 * Math.sin(elapsed * 1.9) + cBoost * 1.65;
    ledgerBooks.update(elapsed);

    // 7. 地面冰晶碎屑微光脉冲 & 散落微细节 & 微交互地面光环（距离渐显，隐藏浮空菱晶）
    shardMat.emissiveIntensity = 0.58 + 0.22 * Math.sin(elapsed * 2.1) + fxState.lampPulse * 0.55;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }
    const pX = typeof e.playerX === 'number' ? e.playerX : null;
    const pZ = typeof e.playerZ === 'number' ? e.playerZ : null;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed);
      if (im.gem) im.gem.visible = false;
      if (!im.ring) continue;
      if (pX === null || pZ === null) {
        im.ring.visible = false;
        if (im.ring.material && im.ring.material.uniforms && im.ring.material.uniforms.uOpacity) {
          im.ring.material.uniforms.uOpacity.value = 0;
        }
        continue;
      }
      const dist = Math.hypot(pX - im.x, pZ - im.z);
      const t = THREE.MathUtils.clamp(1.0 - (dist - 0.90) / Math.max(0.5, im.maxDist - 0.90), 0, 1);
      const op = t * t * (3 - 2 * t) * im.peakOp;
      im.ring.visible = op > 0.004;
      if (im.ring.material && im.ring.material.uniforms && im.ring.material.uniforms.uOpacity) {
        im.ring.material.uniforms.uOpacity.value = op;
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
