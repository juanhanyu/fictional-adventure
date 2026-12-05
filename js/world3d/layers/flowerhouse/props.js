/**
 * js/world3d/layers/flowerhouse/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 北极铃兰温室花坊（flowerhouse）— R5 / R6 / R7 / R8 英雄物品景、动态呼吸感与原著微交互层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 export function enhanceProps(THREE, ctx, built)
 * - 全部几何/材质/贴图归 H.createTracker() 托管并于 dispose() 彻底释放
 * - 严格预算控制：新增 PointLight <= 2（且 isSoftware 时为 0）
 * - 严守冬日雪瓷配色（冷白/冰蓝/冷翠/香槟淡金，零亮粉/零 rose）；零每帧 GC；无 DOM 安全回退
 */

const BELLFLOWER_PEDESTAL_NOTES = [
  '凑近玉瓷花台轻嗅，北极铃兰的香气极淡，像是初冬晨雪落在冷泉边，清凉温润却不刺骨；每朵垂落的小花铃边缘，都凝着一圈细密的冰晶纹。',
  '仔细看去，这几株从赫兰移栽来的铃兰叶面覆着一层近乎透明的薄冰膜——收口处特意顺着叶脉收薄半寸，既透进晨光，又稳稳锁住花心寒气。',
  '指尖刚悬在花穗旁，几串莹白小铃便顺着暖流轻晃，细碎的冷白露光沿着玉瓷台沿滑落。冬日午后若能常来温室里发会儿呆，倒真不错。',
];

const AINO_TABLE_NOTES = [
  '紫铜长嘴洒水壶的壶口还挂着半滴冷水，旁边的铁艺花剪擦得雪亮。翻开摊在亚麻布上的园艺手札，字迹瘦硬克制，只短短记着“北窗风急，冰膜减薄二分”。',
  '玻璃罩里留着一枝刚修剪下来的北极铃兰标本，底座压着一张折得方正的小纸条：“新芽怕闷，午后开半扇天窗”。平时话那样少的艾诺，记起花期倒细心得很。',
  '白瓷花茶壶还留着一丝余温，壶里泡着晒干的白花与薄荷叶。趁艾诺去冰系教室前还没回来，悄悄替台角那盆新抽嫩叶的铃兰补了一缕恒温薄霜。',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'flowerhouse_layer_props';

  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // ===========================================================================
  // 程序化精工纹理（均含无 DOM 安全回退）
  // ===========================================================================
  function makeBellflowerPorcelainTex() {
    const c = makeSafeCanvas(256, 256);
    if (!c) return null;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f9fcff');
    bg.addColorStop(0.45, '#eef5fc');
    bg.addColorStop(0.85, '#e2edf9');
    bg.addColorStop(1.0, '#d6e5f5');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 皇家蓝细纹带与香槟淡金边线
    g.fillStyle = '#1658eb';
    g.fillRect(0, 14, 256, 7);
    g.fillRect(0, 232, 256, 8);
    g.fillStyle = '#e4cc86';
    g.fillRect(0, 22, 256, 3);
    g.fillRect(0, 227, 256, 3);

    // 环绕瓶腹的铃兰枝叶与冰晶菱饰
    g.strokeStyle = 'rgba(22, 88, 235, 0.72)';
    g.lineWidth = 2.0;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 128;
      g.beginPath();
      g.moveTo(cx - 12, cy + 46);
      g.quadraticCurveTo(cx - 14, cy - 8, cx + 12, cy - 36);
      g.stroke();

      for (let b = 0; b < 3; b++) {
        const bx = cx - 4 + b * 8;
        const by = cy + 6 - b * 18;
        g.fillStyle = 'rgba(224, 242, 254, 0.92)';
        g.beginPath();
        g.arc(bx, by, 5.5, Math.PI, 0);
        g.lineTo(bx + 6, by + 7);
        g.lineTo(bx - 6, by + 7);
        g.closePath();
        g.fill();
        g.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeAinoLinenRunnerTex() {
    const c = makeSafeCanvas(256, 128);
    if (!c) return null;
    const g = c.getContext('2d');
    if (!g) return null;

    g.fillStyle = '#f6f8fc';
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = 'rgba(148, 178, 210, 0.24)';
    g.lineWidth = 1;
    for (let x = 0; x < 256; x += 6) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke();
    }
    for (let y = 0; y < 128; y += 6) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
    }
    g.strokeStyle = '#6ba7df';
    g.lineWidth = 3;
    g.strokeRect(8, 8, 240, 112);
    g.strokeStyle = '#d9c48a';
    g.lineWidth = 1.5;
    g.strokeRect(14, 14, 228, 100);

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const warmWoodTex =
    worldTex && typeof worldTex.woodPlanks === 'function'
      ? worldTex.woodPlanks('warm').map
      : null;

  // ===========================================================================
  // 共享精工材质库（严守雪瓷冰白 + 皇家蓝 + 淡金 + 暖铜器物层次）
  // ===========================================================================
  const mats = {
    porcelainGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeBellflowerPorcelainTex(),
      roughness: 0.13,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf5f9fe,
      roughness: 0.18,
      metalness: 0.05,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    })),
    ivoryWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6eef6,
      roughness: 0.42,
      metalness: 0.10,
    })),
    warmAshWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9b7454,
      map: warmWoodTex,
      roughness: 0.52,
      metalness: 0.06,
    })),
    walnutBase: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b3120,
      roughness: 0.46,
      metalness: 0.08,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4c77c,
      roughness: 0.24,
      metalness: 0.88,
    })),
    burnishedCopper: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc97b52,
      roughness: 0.24,
      metalness: 0.88,
      clearcoat: 0.62,
      clearcoatRoughness: 0.16,
    })),
    forgedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe5f0,
      roughness: 0.22,
      metalness: 0.92,
    })),
    darkGripIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x324052,
      roughness: 0.44,
      metalness: 0.72,
    })),
    terracotta: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb97154,
      roughness: 0.78,
      metalness: 0.04,
    })),
    dampSoil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x263428,
      roughness: 0.94,
    })),
    linenRunner: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: makeAinoLinenRunnerTex(),
      roughness: 0.82,
    })),
    clocheGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeaf7ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.14,
      roughness: 0.06,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: THREE.DoubleSide,
    })),
    bellLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x246b49,
      roughness: 0.46,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    bellStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3f9664,
      roughness: 0.50,
    })),
    heroBellMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7fdff,
      emissive: new THREE.Color(0x9be4ff),
      emissiveIntensity: 0.62,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      side: THREE.DoubleSide,
    })),
    dewBeadMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.85,
      roughness: 0.05,
      clearcoat: 1.0,
    })),
    stamenMat: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xe6faff,
    })),
    satinRibbon: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8cc8f5,
      roughness: 0.34,
      metalness: 0.16,
    })),
  };

  // ===========================================================================
  // 共享精细铃兰叶片与花铃几何（供英雄花台、玻璃罩标本、剪下花枝复用）
  // ===========================================================================
  const bellCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.022, -0.010),
    new THREE.Vector2(0.048, -0.036),
    new THREE.Vector2(0.062, -0.074),
    new THREE.Vector2(0.076, -0.106),
    new THREE.Vector2(0.086, -0.124),
    new THREE.Vector2(0.070, -0.118),
  ], 12));

  const dewGeo = tracker.geo(new THREE.SphereGeometry(0.013, 8, 8));
  const stamenGeo = tracker.geo(new THREE.OctahedronGeometry(0.018, 0));

  const lanceLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.18, 0.68, 3, 7));
  {
    const lp = lanceLeafGeo.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const x = lp.getX(i);
      const y = lp.getY(i);
      const t = Math.max(0, Math.min(1, (y + 0.34) / 0.68));
      const wProf = Math.sin(Math.pow(t, 0.72) * Math.PI);
      const nx = x * wProf * 1.12;
      const archZ = Math.pow(t, 1.8) * 0.32 + Math.abs(nx) * 0.14;
      const ny = t * 0.64 - Math.pow(t, 2.7) * 0.11;
      lp.setXYZ(i, nx, ny, archZ);
    }
    lanceLeafGeo.computeVertexNormals();
  }

  function buildExtrudedOctagonGeo(radius, thickness, bevel = 0.014) {
    const sh = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    sh.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  function buildRoundedRectGeo(w, d, r, thickness, bevel = 0.014) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const rad = Math.min(r, hw * 0.45, hd * 0.45);
    const sh = new THREE.Shape();
    sh.moveTo(-hw + rad, -hd);
    sh.lineTo(hw - rad, -hd);
    sh.quadraticCurveTo(hw, -hd, hw, -hd + rad);
    sh.lineTo(hw, hd - rad);
    sh.quadraticCurveTo(hw, hd, hw - rad, hd);
    sh.lineTo(-hw + rad, hd);
    sh.quadraticCurveTo(-hw, hd, -hw, hd - rad);
    sh.lineTo(-hw, -hd + rad);
    sh.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
    sh.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 16,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  // ===========================================================================
  // 1. R5 英雄级核心道具 A：「成簇微光北极铃兰玉瓷花台」（位于 x=2.45, z=1.82）
  //    在 hero / near / props 镜头黄金构图区完整呈现，底座接触阴影清晰扎根！
  // ===========================================================================
  const bellflowerPedestal = new THREE.Group();
  bellflowerPedestal.name = 'hero_arctic_bellflower_pedestal';
  bellflowerPedestal.position.set(2.45, 0, 1.82);

  // 落地接触阴影
  bellflowerPedestal.add(H.createContactShadowDecal(tracker, {
    w: 1.38,
    d: 1.38,
    opacity: 0.45,
    y: 0.009,
  }));

  // 八角斜角雪瓷大理石底座 + 车制曲线雪瓷高脚花台柱 + 淡金束腰环
  const plinthBot = new THREE.Mesh(buildExtrudedOctagonGeo(0.42, 0.07, 0.014), mats.snowMarble);
  plinthBot.position.y = 0.084;
  plinthBot.castShadow = true;
  plinthBot.receiveShadow = true;

  const plinthMid = new THREE.Mesh(buildExtrudedOctagonGeo(0.34, 0.055, 0.012), mats.snowMarble);
  plinthMid.position.y = 0.145;

  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.14),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.22, 0.18),
    new THREE.Vector2(0.14, 0.25),
    new THREE.Vector2(0.115, 0.42),
    new THREE.Vector2(0.145, 0.48),
    new THREE.Vector2(0.112, 0.54),
    new THREE.Vector2(0.132, 0.72),
    new THREE.Vector2(0.22, 0.82),
    new THREE.Vector2(0.32, 0.90),
    new THREE.Vector2(0.36, 0.96),
    new THREE.Vector2(0.33, 0.97),
    new THREE.Vector2(0.26, 0.92),
    new THREE.Vector2(0.002, 0.90),
  ];
  const pedestalCol = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(pedestalProfile, 24)),
    mats.porcelainGlaze
  );
  pedestalCol.castShadow = true;
  pedestalCol.receiveShadow = true;

  const pedSoil = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.27, 0.24, 0.06, 16)),
    mats.dampSoil
  );
  pedSoil.position.y = 0.91;

  // 三道香槟金包边套环
  [
    { y: 0.18, r: 0.224 },
    { y: 0.48, r: 0.148 },
    { y: 0.96, r: 0.356 },
  ].forEach((rg) => {
    const ring = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(rg.r, 0.009, 8, 28)),
      mats.champagneGold
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = rg.y;
    bellflowerPedestal.add(ring);
  });

  bellflowerPedestal.add(plinthBot, plinthMid, pedestalCol, pedSoil);

  // 台顶成簇微光北极铃兰（7 根弧弯翠茎 × 4–5 朵垂落玉铃 + 冰蓝露珠高光 + 8 片舒展宽翠叶 + 冷白霜花基底）
  const heroBouquetPivot = new THREE.Group();
  heroBouquetPivot.position.set(0, 0.93, 0);
  bellflowerPedestal.add(heroBouquetPivot);

  const pedFoliageBase = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 0.68,
    height: 0.36,
    depth: 0.68,
    layers: 6,
    color: 0xeef8ff,
    swayAmp: 0.018,
    withShadow: false,
    seed: 701,
  });
  pedFoliageBase.position.y = -0.02;
  heroBouquetPivot.add(pedFoliageBase);

  // 8 片宽大弧弯北极铃兰绿叶
  for (let l = 0; l < 8; l++) {
    const ang = (l / 8) * Math.PI * 2 + 0.15;
    const lf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
    lf.position.set(Math.cos(ang) * 0.08, 0, Math.sin(ang) * 0.08);
    lf.rotation.set(0.18 + (l % 2) * 0.10, ang, 0);
    lf.scale.setScalar(0.84 + (l % 3) * 0.10);
    heroBouquetPivot.add(lf);
  }

  // 7 支弧弯花茎 + 垂铃 + 冰蓝露珠（每支独立微晃，层次如画）
  const heroStemPivots = [];
  const stemCurveA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.03, 0.34, 0.07),
    new THREE.Vector3(0.07, 0.62, 0.22),
    new THREE.Vector3(0.11, 0.67, 0.44),
  ]);
  const heroStemGeo = tracker.geo(new THREE.TubeGeometry(stemCurveA, 14, 0.011, 6, false));
  const bellTs = [0.44, 0.58, 0.72, 0.86, 0.98];
  const bellPts = bellTs.map((t) => stemCurveA.getPoint(t));

  for (let s = 0; s < 7; s++) {
    const sp = new THREE.Group();
    const isCenter = s === 0;
    const ang = isCenter ? 0.35 : ((s - 1) / 6) * Math.PI * 2 + 0.22;
    const rad = isCenter ? 0.0 : 0.11;
    sp.position.set(Math.cos(ang) * rad, 0.0, Math.sin(ang) * rad);
    sp.rotation.y = ang;
    sp.rotation.x = isCenter ? 0.06 : 0.18 + (s % 2) * 0.08;
    const sc = isCenter ? 1.14 : 0.88 + (s % 3) * 0.09;
    sp.scale.setScalar(sc);

    sp.add(new THREE.Mesh(heroStemGeo, mats.bellStem));
    const countBells = isCenter ? 5 : 4;
    for (let b = 0; b < countBells; b++) {
      const pt = bellPts[b + (5 - countBells)];
      const bScale = 0.78 + (countBells - 1 - b) * 0.065;
      const bell = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
      bell.position.set(pt.x, pt.y - 0.008, pt.z);
      bell.rotation.z = -0.14 - b * 0.03;
      bell.scale.setScalar(bScale);

      const stamen = new THREE.Mesh(stamenGeo, mats.stamenMat);
      stamen.position.set(pt.x + 0.012, pt.y - 0.086 * bScale, pt.z);

      const dew = new THREE.Mesh(dewGeo, mats.dewBeadMat);
      dew.position.set(pt.x + 0.038 * bScale, pt.y - 0.122 * bScale, pt.z + 0.025 * bScale);
      sp.add(bell, stamen, dew);
    }

    heroBouquetPivot.add(sp);
    heroStemPivots.push({
      pivot: sp,
      baseRx: sp.rotation.x,
      phase: s * 0.92,
    });
  }

  // 轻嗅花台触发的冷白冰光晕环与微粒
  const pedHaloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0xbaf2ff,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pedHalo = new THREE.Sprite(pedHaloMat);
  pedHalo.position.set(0, 1.48, 0);
  pedHalo.scale.set(1.55, 1.55, 1);
  bellflowerPedestal.add(pedHalo);

  group.add(bellflowerPedestal);

  // ===========================================================================
  // 2. R5 英雄级核心道具 B：「艾诺的园艺修剪工作台」（位于 x=-2.35, z=2.28）
  //    含：紫铜长嘴洒水壶 + 精工铁艺花剪 + 玻璃罩铃兰标本 + 素陶育苗盆
  //       + 艾诺的园艺手札(createDetailedBookstack) + 花坊白瓷花茶组(createTeaServiceSet)
  // ===========================================================================
  const ainoTable = new THREE.Group();
  ainoTable.name = 'hero_aino_pruning_table';
  ainoTable.position.set(-2.35, 0, 2.28);
  ainoTable.rotation.y = 0.16;

  // 落地接触阴影（完整包覆台底与桌腿）
  ainoTable.add(H.createContactShadowDecal(tracker, {
    w: 2.32,
    d: 1.12,
    opacity: 0.46,
    shape: 'rect',
    y: 0.009,
  }));

  const tableW = 1.94;
  const tableD = 0.76;
  const tableH = 0.80;

  // 2a. 倒角圆角木框台面 + 嵌入雪瓷大理石工作台板 + 雕花裙边 + 车削细腿 + 底层置物搁板
  const topFrame = new THREE.Mesh(buildRoundedRectGeo(tableW, tableD, 0.10, 0.044, 0.014), mats.warmAshWood);
  topFrame.position.y = tableH - 0.014;
  topFrame.castShadow = true;
  topFrame.receiveShadow = true;

  const topMarble = new THREE.Mesh(buildRoundedRectGeo(tableW - 0.10, tableD - 0.10, 0.08, 0.014, 0.004), mats.snowMarble);
  topMarble.position.y = tableH + 0.001;
  topMarble.receiveShadow = true;

  const apron = new THREE.Mesh(buildRoundedRectGeo(tableW - 0.14, tableD - 0.14, 0.07, 0.088, 0.008), mats.ivoryWood);
  apron.position.y = tableH - 0.062;

  const lowerShelf = new THREE.Mesh(buildRoundedRectGeo(tableW - 0.24, tableD - 0.22, 0.06, 0.026, 0.006), mats.warmAshWood);
  lowerShelf.position.y = 0.23;

  // 车制雕花桌腿与淡金套环
  const tableLegProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.038, 0.045),
    new THREE.Vector2(0.025, 0.09),
    new THREE.Vector2(0.030, 0.22),
    new THREE.Vector2(0.040, 0.26),
    new THREE.Vector2(0.028, 0.30),
    new THREE.Vector2(0.035, 0.58),
    new THREE.Vector2(0.046, 0.66),
    new THREE.Vector2(0.038, 0.74),
  ];
  const tableLegGeo = tracker.geo(new THREE.LatheGeometry(tableLegProfile, 12));
  const collarRingGeo = tracker.geo(new THREE.TorusGeometry(0.041, 0.006, 6, 14));
  collarRingGeo.rotateX(Math.PI * 0.5);

  [[-0.82, -0.26], [0.82, -0.26], [-0.82, 0.26], [0.82, 0.26]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tableLegGeo, mats.ivoryWood);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const cBot = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cBot.position.set(lx, 0.05, lz);
    const cTop = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cTop.position.set(lx, 0.66, lz);
    ainoTable.add(leg, cBot, cTop);
  });

  // 亚麻绣边桌旗铺在台面中央
  const runnerTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.008, tableD + 0.02)), mats.linenRunner);
  runnerTop.position.set(-0.04, tableH + 0.006, 0);
  const runnerDrop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.12, 0.16)), mats.linenRunner);
  runnerDrop.position.set(-0.04, tableH - 0.075, -(tableD * 0.5 + 0.012));
  runnerDrop.rotation.y = Math.PI;
  const runnerDropF = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.12, 0.16)), mats.linenRunner);
  runnerDropF.position.set(-0.04, tableH - 0.075, tableD * 0.5 + 0.012);

  ainoTable.add(topFrame, topMarble, apron, lowerShelf, runnerTop, runnerDrop, runnerDropF);

  const surfaceY = tableH + 0.010;

  // 2b. 车制紫铜长嘴洒水壶（左前角 x=-0.74, z=0.02，壶嘴朝右前3/4舒展，与玻璃罩严格零穿模）
  const copperCan = new THREE.Group();
  copperCan.position.set(-0.74, surfaceY, 0.02);
  copperCan.rotation.y = -0.58;

  const canBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.128, 0.03),
    new THREE.Vector2(0.122, 0.16),
    new THREE.Vector2(0.105, 0.25),
    new THREE.Vector2(0.088, 0.275),
    new THREE.Vector2(0.095, 0.285),
    new THREE.Vector2(0.078, 0.285),
  ], 20));
  const canBodyMesh = new THREE.Mesh(canBodyGeo, mats.burnishedCopper);
  canBodyMesh.castShadow = true;

  const canRimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.006, 8, 22)), mats.champagneGold);
  canRimRing.rotation.x = Math.PI * 0.5;
  canRimRing.position.y = 0.282;

  const canSpoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.095, 0.055, 0),
    new THREE.Vector3(0.21, 0.115, 0),
    new THREE.Vector3(0.32, 0.215, 0),
    new THREE.Vector3(0.41, 0.295, 0),
  ]);
  const canSpoutMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(canSpoutCurve, 16, 0.014, 8, false)),
    mats.burnishedCopper
  );
  const canRose = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.052, 12)), mats.champagneGold);
  canRose.position.set(0.425, 0.308, 0);
  canRose.rotation.z = -0.92;

  const canHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.075, 0.27, 0),
    new THREE.Vector3(-0.18, 0.31, 0),
    new THREE.Vector3(-0.22, 0.18, 0),
    new THREE.Vector3(-0.18, 0.06, 0),
    new THREE.Vector3(-0.11, 0.04, 0),
  ]);
  const canHandleMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(canHandleCurve, 18, 0.011, 8, false)),
    mats.burnishedCopper
  );
  const topArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.275, 0),
    new THREE.Vector3(0.0, 0.385, 0),
    new THREE.Vector3(0.085, 0.275, 0),
  ]);
  const canTopHandle = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(topArchCurve, 14, 0.009, 8, false)),
    mats.champagneGold
  );

  copperCan.add(
    canBodyMesh,
    canRimRing,
    canSpoutMesh,
    canRose,
    canHandleMesh,
    canTopHandle,
    H.createContactShadowDecal(tracker, { w: 0.30, d: 0.30, opacity: 0.34, y: 0.003 })
  );
  ainoTable.add(copperCan);

  // 2c. 精工铁艺园艺修剪花剪（双弧刃 ExtrudeGeometry + 黄铜铆钉 + 环形锻铁剪柄 + 新剪下的铃兰花枝）
  const shearsGroup = new THREE.Group();
  shearsGroup.position.set(-0.24, surfaceY + 0.005, 0.16);
  shearsGroup.rotation.y = -0.45;

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.08, 0.022, 0.15, 0.004);
  bladeShape.quadraticCurveTo(0.07, -0.014, 0, -0.012);
  bladeShape.closePath();
  const bladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.007,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
  }));
  bladeGeo.rotateX(Math.PI * 0.5);

  const bladeA = new THREE.Mesh(bladeGeo, mats.forgedSteel);
  bladeA.position.y = 0.010;
  bladeA.rotation.y = 0.22;
  const bladeB = new THREE.Mesh(bladeGeo, mats.forgedSteel);
  bladeB.position.y = 0.003;
  bladeB.rotation.y = -0.22;
  bladeB.scale.z = -1;

  const pivotBolt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.022, 10)), mats.champagneGold);
  pivotBolt.position.y = 0.008;

  const gripLoopGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.007, 6, 16));
  gripLoopGeo.rotateX(Math.PI * 0.5);
  const gripA = new THREE.Mesh(gripLoopGeo, mats.darkGripIron);
  gripA.position.set(-0.078, 0.008, 0.032);
  gripA.scale.set(1.45, 1.0, 0.78);
  const gripB = new THREE.Mesh(gripLoopGeo, mats.darkGripIron);
  gripB.position.set(-0.078, 0.008, -0.032);
  gripB.scale.set(1.45, 1.0, 0.78);

  shearsGroup.add(bladeA, bladeB, pivotBolt, gripA, gripB);
  ainoTable.add(shearsGroup);

  // 台面旁剪下待整理的一枝北极铃兰 + 银蓝丝带卷
  const clippedSprig = new THREE.Group();
  clippedSprig.position.set(-0.20, surfaceY + 0.016, -0.04);
  clippedSprig.rotation.set(Math.PI * 0.48, 0.55, 0.1);
  clippedSprig.scale.setScalar(0.38);
  clippedSprig.add(new THREE.Mesh(heroStemGeo, mats.bellStem));
  for (let b = 0; b < 3; b++) {
    const pt = bellPts[b + 2];
    const bl = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
    bl.position.set(pt.x, pt.y, pt.z);
    clippedSprig.add(bl);
  }
  const twineSpool = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.068, 12)), mats.satinRibbon);
  twineSpool.position.set(-0.68, surfaceY + 0.034, -0.22);
  ainoTable.add(clippedSprig, twineSpool);

  // 2d. 玻璃罩北极铃兰标本（胡桃木底盘 + LatheGeometry 吹制水晶玻璃罩 + 内部发光铃兰枝）
  const clocheGroup = new THREE.Group();
  clocheGroup.position.set(-0.44, surfaceY, -0.14);

  const clocheBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.138, 0.032, 20)), mats.walnutBase);
  clocheBase.position.y = 0.016;
  const clocheRimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.122, 0.005, 6, 22)), mats.champagneGold);
  clocheRimGold.rotation.x = Math.PI * 0.5;
  clocheRimGold.position.y = 0.032;

  const clocheDomeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.112, 0.03),
    new THREE.Vector2(0.112, 0.24),
    new THREE.Vector2(0.104, 0.295),
    new THREE.Vector2(0.082, 0.34),
    new THREE.Vector2(0.042, 0.365),
    new THREE.Vector2(0.012, 0.376),
    new THREE.Vector2(0.022, 0.398),
    new THREE.Vector2(0.002, 0.415),
  ], 22));
  const clocheDome = new THREE.Mesh(clocheDomeGeo, mats.clocheGlass);
  clocheDome.renderOrder = 5;

  // 玻璃罩内保存的北极铃兰标本
  const specStem = new THREE.Group();
  specStem.position.set(-0.02, 0.032, -0.02);
  specStem.scale.setScalar(0.38);
  specStem.add(new THREE.Mesh(heroStemGeo, mats.bellStem));
  for (let b = 0; b < 4; b++) {
    const pt = bellPts[b + 1];
    const bl = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
    bl.position.set(pt.x, pt.y, pt.z);
    specStem.add(bl);
  }
  const specLeaf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
  specLeaf.position.set(0.01, 0.032, 0.01);
  specLeaf.scale.setScalar(0.34);
  specLeaf.rotation.y = 2.1;

  clocheGroup.add(
    clocheBase,
    clocheRimGold,
    specStem,
    specLeaf,
    clocheDome,
    H.createContactShadowDecal(tracker, { w: 0.30, d: 0.30, opacity: 0.34, y: 0.003 })
  );
  ainoTable.add(clocheGroup);

  // 2e. 艾诺的园艺手札与花期记录册（H.createDetailedBookstack）
  const ainoLedger = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.50,
    seed: 29,
    withShadow: true,
  });
  ainoLedger.position.set(0.06, surfaceY, 0.04);
  ainoLedger.rotation.y = -0.12;
  ainoTable.add(ainoLedger);

  // 2f. 花坊白瓷花茶组（H.createTeaServiceSet，带细缕温润花茶热气）
  const conservatoryTea = H.createTeaServiceSet(tracker, {
    scale: 0.48,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf8fcff,
    goldColor: 0xdce6f4,
    accentBlue: 0x1658eb,
  });
  conservatoryTea.position.set(0.68, surfaceY, -0.02);
  ainoTable.add(conservatoryTea);

  // 2g. 底层搁板上的 4 只素陶小育苗盆与新抽北极铃兰幼苗
  const seedlingPotGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.088, 0.14),
    new THREE.Vector2(0.098, 0.148),
    new THREE.Vector2(0.098, 0.172),
    new THREE.Vector2(0.084, 0.172),
    new THREE.Vector2(0.076, 0.135),
  ], 14));
  const seedlingSpecs = [
    { x: -0.54, z: 0.04, sc: 1.0 },
    { x: -0.32, z: -0.06, sc: 0.88 },
    { x:  0.28, z: 0.06, sc: 0.96 },
    { x:  0.52, z: -0.04, sc: 1.05 },
  ];
  for (let i = 0; i < seedlingSpecs.length; i++) {
    const sp = seedlingSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0.244, sp.z);
    pg.scale.setScalar(sp.sc);
    pg.add(new THREE.Mesh(seedlingPotGeo, mats.terracotta));
    const pSoil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.080, 0.072, 0.02, 12)), mats.dampSoil);
    pSoil.position.y = 0.145;
    pg.add(pSoil);
    // 2 片嫩绿铃兰幼叶
    for (let l = 0; l < 2; l++) {
      const sl = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
      sl.position.y = 0.15;
      sl.rotation.set(0.22, l * Math.PI + i * 0.7, 0);
      sl.scale.setScalar(0.26);
      pg.add(sl);
    }
    ainoTable.add(pg);
  }

  // 查看艾诺工作台交互触发时的暖金微光晕
  const ledgerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ledgerGlow = new THREE.Sprite(ledgerGlowMat);
  ledgerGlow.position.set(0.12, surfaceY + 0.34, 0.02);
  ledgerGlow.scale.set(1.42, 1.18, 1);
  ainoTable.add(ledgerGlow);

  group.add(ainoTable);
  updaters.push((dt, elapsed) => {
    conservatoryTea.update(elapsed);
    ainoLedger.update(elapsed);
  });

  // ===========================================================================
  // 3. R5 / R6 雪白铁艺挂灯柱（PointLight 严格 <= 2 且 isSoftware=false）、
  //    翼部白瓷铃兰盆栽与穹顶 4 盏悬垂水晶花篮（呼应 flowerhouse_far.webp）
  // ===========================================================================
  const lanternPosts = [];
  const lanternSpecs = [
    { x: -6.35, z: 2.38, rotY: 0.32, withLight: !isSoftware },
    { x:  6.35, z: 2.38, rotY: Math.PI - 0.32, withLight: !isSoftware },
  ];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: 2.95,
      style: 'curved',
      color: 0xffe4a8,
      ironColor: 0xf0f5fb,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    post.rotation.y = ls.rotY;
    group.add(post);
    lanternPosts.push(post);
  }

  // 东西外翼对称白瓷铃兰花钵（丰富走向左右传送门时的前缘节奏，严守冷白雪瓷配色）
  const wingUrnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.18, 0.06),
    new THREE.Vector2(0.13, 0.16),
    new THREE.Vector2(0.26, 0.34),
    new THREE.Vector2(0.32, 0.50),
    new THREE.Vector2(0.29, 0.53),
    new THREE.Vector2(0.24, 0.46),
  ], 18));

  [-11.4, 11.4].forEach((wx, wi) => {
    const ug = new THREE.Group();
    ug.position.set(wx, 0, 2.34);
    ug.add(
      new THREE.Mesh(wingUrnGeo, mats.porcelainGlaze),
      H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.42, y: 0.009 })
    );
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.305, 0.010, 8, 22)), mats.champagneGold);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.51;
    ug.add(rim);

    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.86,
      height: 0.62,
      depth: 0.86,
      layers: 6,
      color: 0xf0f9ff,
      swayAmp: 0.022,
      withShadow: false,
      seed: 811 + wi * 17,
    });
    bloom.position.y = 0.48;
    ug.add(bloom);
    group.add(ug);
    updaters.push((dt, elapsed) => {
      bloom.sway(elapsed + wi * 1.5, 0.45);
    });
  });

  // 4 盏悬垂水晶玻璃花篮（精准锚固于既有高空纵梁 y=10.45, z=-6.95，致敬 flowerhouse_far.webp，零悬空零遮挡）
  const basketBowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.04),
    new THREE.Vector2(0.46, 0.16),
    new THREE.Vector2(0.56, 0.34),
    new THREE.Vector2(0.52, 0.36),
    new THREE.Vector2(0.42, 0.18),
  ], 18));
  const chainGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 3.25, 6));
  const hangerChainGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.92, 5));
  const basketRimGeo = tracker.geo(new THREE.TorusGeometry(0.54, 0.018, 8, 22));
  basketRimGeo.rotateX(Math.PI * 0.5);

  const basketXs = [-10.5, -4.2, 4.2, 10.5];
  const hangingBaskets = [];
  for (let i = 0; i < basketXs.length; i++) {
    const bx = basketXs[i];
    const pivot = new THREE.Group();
    pivot.position.set(bx, 10.45, -6.95);

    const topChain = new THREE.Mesh(chainGeo, mats.champagneGold);
    topChain.position.y = -1.62;
    pivot.add(topChain);

    const basketBody = new THREE.Group();
    basketBody.position.y = -3.38;
    basketBody.add(new THREE.Mesh(basketBowlGeo, mats.clocheGlass));
    const bRim = new THREE.Mesh(basketRimGeo, mats.champagneGold);
    bRim.position.y = 0.35;
    basketBody.add(bRim);

    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2;
      const hc = new THREE.Mesh(hangerChainGeo, mats.champagneGold);
      hc.position.set(Math.cos(a) * 0.28, 0.72, Math.sin(a) * 0.28);
      hc.rotation.z = Math.cos(a) * 0.52;
      hc.rotation.x = -Math.sin(a) * 0.52;
      basketBody.add(hc);
    }

    // 篮内莹白北极铃兰簇 + 下垂冷翠常春藤（零亮粉！）
    const bCrown = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: 1.25,
      height: 0.78,
      depth: 1.15,
      layers: isSoftware ? 4 : 5,
      color: 0xf4fbff,
      swayAmp: 0.022,
      withShadow: false,
      seed: 853 + i * 19,
    });
    bCrown.position.y = 0.34;
    const bVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: i % 2 === 0 ? 'ivy' : 'wisteria',
      width: 1.05,
      height: 1.18,
      depth: 0.85,
      layers: 4,
      color: i % 2 === 0 ? 0xe0f4ea : 0xeaf2ff,
      swayAmp: 0.032,
      withShadow: false,
      seed: 881 + i * 23,
    });
    bVine.position.y = 0.30;
    basketBody.add(bCrown, bVine);

    pivot.add(basketBody);
    group.add(pivot);
    hangingBaskets.push({ pivot, crown: bCrown, vine: bVine, phase: i * 1.45 });
  }

  // ===========================================================================
  // 4. R7 穿透玻璃穹顶的冰白 × 暖晨金水雾光粒 + 雾化喷泉上升水雾薄纱（零每帧 GC）
  // ===========================================================================
  const sunbeamMotes = [];
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const beamConfigs = [
    { x: -5.8, y: 3.65, z: -1.65, w: 4.6, h: 5.2, d: 3.8, count: 54, rz: 0.18, seed: 911 },
    { x:  0.2, y: 3.85, z: -1.45, w: 5.2, h: 5.4, d: 4.2, count: 64, rz: 0.14, seed: 937 },
    { x:  6.0, y: 3.65, z: -1.65, w: 4.6, h: 5.2, d: 3.8, count: 54, rz: 0.18, seed: 967 },
  ];
  for (let i = 0; i < beamConfigs.length; i++) {
    const bc = beamConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(bc.count * moteDensity),
      width: bc.w,
      height: bc.h,
      depth: bc.d,
      colors: [0xf4fbff, 0xbae6fd, 0xfff3c4, 0xdbeafe],
      size: 21,
      opacity: 0.68,
      speed: 0.25,
      seed: bc.seed,
    });
    dm.position.set(bc.x, bc.y, bc.z);
    dm.rotation.set(0.28, 0, bc.rz);
    group.add(dm);
    sunbeamMotes.push(dm);
  }

  // 雾化喷泉周围轻盈上升的水雾薄纱精灵（零每帧分配）
  const mistVeils = [];
  if (glowTex) {
    const veilCount = isSoftware ? 10 : 18;
    for (let i = 0; i < veilCount; i++) {
      const vMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: i % 2 === 0 ? 0xe6f8ff : 0xf2fbff,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(vMat);
      const ang = (i / veilCount) * Math.PI * 2;
      const rad = 0.85 + (i % 4) * 0.48;
      sp.position.set(Math.cos(ang) * rad, 0.75, -3.2 + Math.sin(ang) * rad * 0.78);
      sp.scale.set(1.4, 1.1, 1);
      sp.renderOrder = 4;
      group.add(sp);
      mistVeils.push({
        sp,
        mat: vMat,
        ang,
        rad,
        phase: (i / veilCount) + (i % 3) * 0.17,
        speed: 0.16 + (i % 5) * 0.025,
        baseScale: 1.15 + (i % 4) * 0.34,
      });
    }
  }

  // ===========================================================================
  // 5. R8 新增 2 处原著感 [E] 微交互（克制轻小说质感，严格避开既有 5 交互与 2 出口 >= 1.8m）
  // ===========================================================================
  const state = {
    pedestalIdx: 0,
    pedestalPulse: 0,
    ainoIdx: 0,
    ainoPulse: 0,
  };

  const interactDefs = [
    {
      id: 'arctic_bellflower_pedestal',
      label: '轻嗅玉瓷台上的北极铃兰',
      prompt: '按 [E] 轻嗅成簇发光的北极铃兰花台',
      x: 2.45,
      z: 0.72,
      radius: 1.65,
      markerColor: 0xbae6fd,
      onInteract(api) {
        const msg = BELLFLOWER_PEDESTAL_NOTES[state.pedestalIdx % BELLFLOWER_PEDESTAL_NOTES.length];
        state.pedestalIdx++;
        state.pedestalPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xbaf2ff, intensity: 4.4, x: 2.45, y: 1.45, z: 1.82 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'aino_pruning_table',
      label: '查看艾诺的修剪工作台',
      prompt: '按 [E] 查看艾诺留在木台上的铜水壶与修剪笔记',
      x: -2.25,
      z: 1.15,
      radius: 1.65,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = AINO_TABLE_NOTES[state.ainoIdx % AINO_TABLE_NOTES.length];
        state.ainoIdx++;
        state.ainoPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 3.8, x: -2.35, y: 1.25, z: 2.28 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push(mk);
    return {
      id: d.id,
      label: d.label,
      prompt: d.prompt,
      x: d.x,
      z: d.z,
      radius: d.radius,
      onInteract: d.onInteract,
    };
  });

  // ===========================================================================
  // 6. 零 GC 实时帧更新
  // ===========================================================================
  const lanternEnv = {
    sunFactor: 0.8,
    duskFactor: 0.28,
    nightFactor: 0.0,
    fogDensity: 0.0,
    windStrength: 0.22,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || lanternEnv;
    const windS = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const nightF = e.nightFactor || 0;
    const duskF = e.duskFactor || 0;

    // 6a. 挂灯柱柔和暖光呼吸（日间保底淡暖灯芯，黄昏与夜晚渐亮）
    lanternEnv.sunFactor = e.sunFactor || 0;
    lanternEnv.duskFactor = Math.max(duskF, 0.28);
    lanternEnv.nightFactor = nightF;
    lanternEnv.fogDensity = e.fogDensity || 0;
    lanternEnv.windStrength = windS;
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.9, lanternEnv);
    }

    // 6b. 英雄铃兰花台花茎微颤与冷白冰光脉动
    if (state.pedestalPulse > 0.001) {
      state.pedestalPulse = Math.max(0, state.pedestalPulse - safeDt * 0.62);
    }
    const pedWave = Math.sin(state.pedestalPulse * Math.PI);
    const swayAmt = 0.022 + windS * 0.028 + pedWave * 0.065;
    for (let i = 0; i < heroStemPivots.length; i++) {
      const hs = heroStemPivots[i];
      hs.pivot.rotation.x = hs.baseRx + Math.sin(elapsed * 1.65 + hs.phase) * swayAmt;
      hs.pivot.rotation.z = Math.cos(elapsed * 1.35 + hs.phase) * swayAmt * 0.72;
    }
    pedFoliageBase.sway(elapsed, 0.42 + pedWave * 0.65);

    const bellShimmer = 0.90 + 0.10 * Math.sin(elapsed * 2.5);
    mats.heroBellMat.emissiveIntensity = (0.56 + nightF * 0.52 + duskF * 0.16 + pedWave * 1.25) * bellShimmer;
    pedHaloMat.opacity = Math.min(0.76, (0.16 + nightF * 0.22 + pedWave * 0.44) * bellShimmer);
    const haloSc = 1.48 + pedWave * 0.58;
    pedHalo.scale.set(haloSc, haloSc, 1);

    // 6c. 艾诺工作台交互暖金微光与玻璃罩冷霜呼吸
    if (state.ainoPulse > 0.001) {
      state.ainoPulse = Math.max(0, state.ainoPulse - safeDt * 0.72);
      const aWave = Math.sin(state.ainoPulse * Math.PI);
      ledgerGlowMat.opacity = aWave * 0.46;
      const lSc = 1.28 + (1.0 - state.ainoPulse) * 0.42;
      ledgerGlow.scale.set(lSc, lSc * 0.85, 1);
    } else if (ledgerGlowMat.opacity > 0) {
      ledgerGlowMat.opacity = 0;
    }
    mats.clocheGlass.emissiveIntensity = 0.12 + nightF * 0.24 + 0.04 * Math.sin(elapsed * 1.9);

    // 6d. 高空悬垂水晶花篮舒缓摇摆
    const basketAmp = 0.016 + windS * 0.026;
    for (let i = 0; i < hangingBaskets.length; i++) {
      const hb = hangingBaskets[i];
      hb.pivot.rotation.z = Math.sin(elapsed * 0.92 + hb.phase) * basketAmp;
      hb.pivot.rotation.x = Math.cos(elapsed * 0.74 + hb.phase) * basketAmp * 0.55;
      hb.crown.sway(elapsed + hb.phase, 0.48);
      hb.vine.sway(elapsed + hb.phase, 0.62);
    }

    // 6e. 穿透穹顶的水雾光粒与雾化喷泉上升水雾薄纱
    for (let i = 0; i < sunbeamMotes.length; i++) {
      sunbeamMotes[i].update(safeDt, elapsed, e);
    }
    const veilAlphaBase = 0.14 + (e.sunFactor || 0) * 0.06 + nightF * 0.08 + (e.fogDensity || 0) * 0.10;
    for (let i = 0; i < mistVeils.length; i++) {
      const mv = mistVeils[i];
      const cyc = (elapsed * mv.speed + mv.phase) % 1.0;
      const spread = mv.rad * (0.78 + cyc * 0.58);
      const a = mv.ang + elapsed * 0.14;
      mv.sp.position.set(
        Math.cos(a) * spread,
        0.58 + cyc * 2.35,
        -3.2 + Math.sin(a) * spread * 0.78
      );
      const sc = mv.baseScale * (0.68 + cyc * 0.95);
      mv.sp.scale.set(sc, sc * 0.76, 1);
      mv.mat.opacity = Math.sin(cyc * Math.PI) * veilAlphaBase;
    }

    // 6f. 茶具热气、手札书签、外翼花钵与 2 处新增 [E] 地标更新
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.95);
    }
  }

  function dispose() {
    updaters.length = 0;
    lanternPosts.length = 0;
    heroStemPivots.length = 0;
    hangingBaskets.length = 0;
    sunbeamMotes.length = 0;
    mistVeils.length = 0;
    interactMarkers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
