/**
 * js/world3d/layers/academy_cloister/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 哥特教学回廊 (academy_cloister) — 前景框景、中景解积木化与地坪水镜阴影精修层（Near Layer）
 *
 * 严格零 import 铁律：全部依赖由 enhanceNear(THREE, ctx, built) 注入，支持 ESM 与 file:// 双轨加载。
 * 核心层次（R2 + R3 + R4 + R7）：
 *   1. R2 前景电影级框景（z = 4.92 > walkBounds.maxZ = 2.6，留空中央通道与四机位 100% 通透）：
 *      - 4 跨宽幅斜角雪瓷哥特石拱框（H.createExtrudedGothicArch，中央主跨居中 x=-3.25、净宽 12.44m，
 *        柱墩严格对齐基底前柱 -22.75 / -9.75 / +3.25 / +16.25，确保 hero/near/props/far 四机位零遮挡）；
 *      - 严守冬日雪瓷蓝金配色：拱角垂挂覆霜冷银常春藤（ivy）与霜花冰藤（frostBloom），外柱脚点缀雪松丛（snowPine），
 *        严禁任何亮粉 cherry 叶簇；
 *      - 前景石柱内侧挂载圣阿斯拉皇家蓝金学院垂旗（H.createDrapedFabricBanner），随寒风舒缓微摆。
 *   2. R3 中景主建筑立面解积木化：
 *      - 后壁 2 扇落地中庭拱窗（x=±3.95）、2 扇高处哥特花窗（x=±13.0）、5 扇雕花拱门（-18.2/-7.5/0/+7.5/+18.2）、
 *        4 处高墙盲拱间及东西端大拱门全部增补斜角哥特石拱券（H.createExtrudedGothicArch）；
 *      - 以 worldTex.bumps.ashlar / marble 与 roughness 贴图精修石雕齿饰、大理石护墙浮雕板、
 *        皇家蓝金纹章饰带与全部 20 根束柱柱脚/柱头线脚。
 *   3. R4 地坪压条、窗下融雪水镜与全场接触阴影：
 *      - 长廊中央皇家蓝金嵌石步行道两侧增设低矮鎏金压边条与 5 扇拱门雪瓷门槛踏板；
 *      - 窗下与西拱门内侧点缀 3 处清浅融雪/窗露水镜（H.createWetPuddleMirror，支持主角踏水涟漪）；
 *      - 全场 20 根束柱、5 扇门阶、东西端拱墩、8 座花箱、4 张木长凳、风琴共鸣台、冰晶簇与前景拱墩
 *        全部铺设 H.createContactShadowDecal，彻底消除悬浮感。
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_cloister_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -24,
    maxX: 24,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区与基底前栏杆(z=3.55)外侧（z = 4.92 > maxZ + 2.3），同时留出 props 镜头(z≈6.87)清晰通廊
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 2.32, 4.92);

  // 安全克隆共享 PBR 纹理以配置独立 repeat（绝不污染 worldTex 缓存实例）
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  // 共享雪瓷 / 皇家蓝 / 香槟金 / 覆雪 PBR 微浮雕材质库
  const mats = {
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf2fc,
      ...(ashlarBump ? { bumpMap: ashlarBump, bumpScale: 0.03 } : {}),
      ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
      roughness: 0.62,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4e1f2,
      ...(ashlarBump ? { bumpMap: ashlarBump, bumpScale: 0.036 } : {}),
      ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
      roughness: 0.58,
      metalness: 0.08,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0eaf7,
      ...(ashlarBump ? { bumpMap: cloneRepeatMap(ashlarBump, 20, 1), bumpScale: 0.032 } : {}),
      ...(ashlarRough ? { roughnessMap: cloneRepeatMap(ashlarRough, 20, 1) } : {}),
      roughness: 0.64,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7fe,
      ...(marbleBump ? { bumpMap: marbleBump, bumpScale: 0.022 } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.28,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe7f6,
      ...(marbleBump ? { bumpMap: marbleBump, bumpScale: 0.026 } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.36,
      metalness: 0.07,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1649bd,
      roughness: 0.36,
      metalness: 0.20,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.26,
      metalness: 0.88,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc29848,
      roughness: 0.34,
      metalness: 0.84,
    })),
    ironBracket: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2b42,
      roughness: 0.42,
      metalness: 0.80,
    })),
    snowCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.68,
      metalness: 0.02,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.05,
    })),
  };

  const foliageClusters = [];
  const gothicArches = [];
  const drapedBanners = [];
  const wetPuddles = [];
  const contactShadows = [];

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101c34 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, color, shape });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    contactShadows.push({ decal, baseOp: opacity });
    return decal;
  }

  // ==========================================================================
  // 一、R2 前景电影级框景（z = 4.92，中央通廊与四机位 100% 通透）
  //     主跨居中 x = -3.25（精准包裹默认出生点 -3.2 与 camX = 0 双视域，柱墩严格落于 -9.75 & +3.25）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'academy_cloister_foreground_frame';
  group.add(fgGroup);

  const fgArchSpecs = [
    { x: -16.25, width: 11.88 }, // 柱中心落于 -22.75 与 -9.75
    { x: -3.25,  width: 11.88 }, // 黄金中央主跨：柱中心落于 -9.75 与 +3.25，净宽 11.88m！
    { x: 9.75,   width: 11.88 }, // 柱中心落于 +3.25 与 +16.25
    { x: 21.55,  width: 9.48 },  // 柱中心落于 +16.25 与 +26.85
  ];

  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 8.45,
      frameWidth: 0.56,
      depth: 0.58,
      springRatio: 0.62,
      color: 0xecf4ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(arch);
    gothicArches.push(arch);
  }

  // 前景双联石墩接缝处雕花大理石线脚、皇家蓝腰带、香槟金菱徽与拱肩薄雪
  const fgPierXs = [-22.75, -9.75, 3.25, 16.25];
  const pierSeamGeo = tracker.geo(new THREE.BoxGeometry(0.24, 5.15, 0.76));
  const pierBaseGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 0.88));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.26, 0.88));
  const pierBlueGeo = tracker.geo(new THREE.BoxGeometry(1.44, 0.14, 0.90));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(1.54, 0.065, 0.92));
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));
  const snowPillowGeo = tracker.geo(new THREE.SphereGeometry(0.45, 10, 8));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const seam = new THREE.Mesh(pierSeamGeo, mats.marbleRelief);
    seam.position.set(px, 2.58, frontArchZ);
    const pBase = new THREE.Mesh(pierBaseGeo, mats.marblePlinth);
    pBase.position.set(px, 0.12, frontArchZ);
    const pCap = new THREE.Mesh(pierCapGeo, mats.ashlarTrim);
    pCap.position.set(px, 5.20, frontArchZ);
    const pBlue = new THREE.Mesh(pierBlueGeo, mats.royalBlue);
    pBlue.position.set(px, 4.92, frontArchZ);
    const pGold = new THREE.Mesh(pierGoldGeo, mats.gold);
    pGold.position.set(px, 5.36, frontArchZ);
    const pGem = new THREE.Mesh(gemGeo, mats.gold);
    pGem.position.set(px, 7.45, frontArchZ + 0.40);
    pGem.scale.set(0.82, 1.38, 0.42);
    // 柱头外沿轻覆冬日柔雪
    const snowCap = new THREE.Mesh(snowPillowGeo, mats.snowCap);
    snowCap.scale.set(1.15, 0.24, 0.72);
    snowCap.position.set(px, 5.44, frontArchZ + 0.16);
    fgGroup.add(seam, pBase, pCap, pBlue, pGold, pGem, snowCap);

    // 前景石墩底部接触阴影
    addContactShadow(px, frontArchZ, 1.88, 1.32, 0.42, { shape: 'rect', y: 0.009 });
  }

  // 前景顶部连续雪瓷哥特拱肩横梁与香槟金细线（严丝合缝承接屋檐，高仰角远景无悬空感）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.92, 0.72)), mats.ashlarFrieze);
  fgFrieze.position.set(1.8, 8.76, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.5, 0.075, 0.78)), mats.gold);
  fgGoldFillet.position.set(1.8, 8.30, frontArchZ);
  const fgBlueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.14, 0.74)), mats.royalBlue);
  fgBlueBand.position.set(1.8, 8.50, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldFillet, fgBlueBand);

  // 1.2 前景左右高拱角覆霜冷银常春藤（ivy）+ 冰霜花蔓（frostBloom）+ 外柱脚雪松丛（snowPine）
  //     严守圣阿斯拉冬雪瓷蓝金配色，绝不使用任何粉红 cherry 叶簇！
  const fgVineSpecs = [
    // 中央主跨左右拱角垂藤（外缘 x = -8.75 / +2.25，完整留空中央 -7.8..+1.3 主视野！）
    { x: -8.75, y: 7.45, z: frontArchZ - 0.12, style: 'ivy',        w: 1.55, h: 2.35, layers: 5, color: 0xd4eaf7, seed: 201 },
    { x: -8.25, y: 7.75, z: frontArchZ + 0.16, style: 'frostBloom', w: 1.35, h: 1.85, layers: 4, color: 0xecf6ff, seed: 207 },
    { x: 2.25,  y: 7.45, z: frontArchZ - 0.12, style: 'ivy',        w: 1.55, h: 2.35, layers: 5, color: 0xd4eaf7, seed: 211 },
    { x: 1.75,  y: 7.75, z: frontArchZ + 0.16, style: 'frostBloom', w: 1.35, h: 1.85, layers: 4, color: 0xecf6ff, seed: 223 },
    // 两侧相邻跨拱角对称垂藤
    { x: -10.75, y: 7.45, z: frontArchZ - 0.10, style: 'ivy',       w: 1.50, h: 2.20, layers: 5, color: 0xd8edf8, seed: 229 },
    { x: 4.25,   y: 7.45, z: frontArchZ - 0.10, style: 'ivy',       w: 1.50, h: 2.20, layers: 5, color: 0xd8edf8, seed: 233 },
    { x: 15.25,  y: 7.45, z: frontArchZ - 0.10, style: 'frostBloom', w: 1.45, h: 2.05, layers: 4, color: 0xebf5ff, seed: 239 },
    { x: -21.75, y: 7.45, z: frontArchZ - 0.10, style: 'frostBloom', w: 1.45, h: 2.05, layers: 4, color: 0xebf5ff, seed: 241 },
  ];
  for (let i = 0; i < fgVineSpecs.length; i++) {
    const v = fgVineSpecs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: v.style,
      width: v.w,
      height: v.h,
      depth: 0.45,
      layers: v.layers,
      color: v.color,
      swayAmp: 0.048,
      withShadow: false,
      seed: v.seed,
    });
    vine.position.set(v.x, v.y, v.z);
    fgGroup.add(vine);
    foliageClusters.push(vine);
  }

  // 外柱脚低矮耐寒雪松与霜花冬丛（紧贴前景外柱脚 z = 5.42，压稳底角景深且完全避开所有机位）
  const fgBushSpecs = [
    { x: -9.85,  z: frontArchZ + 0.50, style: 'snowPine',   w: 2.25, h: 1.45, d: 1.55, layers: 7, color: 0xf0f8ff, seed: 307 },
    { x: -8.65,  z: frontArchZ + 0.56, style: 'frostBloom', w: 1.35, h: 0.88, d: 1.15, layers: 5, color: 0xeef7ff, seed: 311 },
    { x: 3.35,   z: frontArchZ + 0.50, style: 'snowPine',   w: 2.25, h: 1.45, d: 1.55, layers: 7, color: 0xf0f8ff, seed: 313 },
    { x: 2.15,   z: frontArchZ + 0.56, style: 'frostBloom', w: 1.35, h: 0.88, d: 1.15, layers: 5, color: 0xeef7ff, seed: 317 },
    { x: 16.25,  z: frontArchZ + 0.50, style: 'snowPine',   w: 2.35, h: 1.55, d: 1.60, layers: 7, color: 0xf0f8ff, seed: 331 },
    { x: -22.75, z: frontArchZ + 0.50, style: 'snowPine',   w: 2.35, h: 1.55, d: 1.60, layers: 7, color: 0xf0f8ff, seed: 337 },
  ];
  for (let i = 0; i < fgBushSpecs.length; i++) {
    const b = fgBushSpecs[i];
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: b.style,
      width: b.w,
      height: b.h,
      depth: b.d,
      layers: b.layers,
      color: b.color,
      swayAmp: 0.032,
      withShadow: true,
      seed: b.seed,
    });
    bush.position.set(b.x, 0, b.z);
    fgGroup.add(bush);
    foliageClusters.push(bush);
  }

  // 1.3 前景石柱内侧圣阿斯拉皇家蓝金学院垂旗（H.createDrapedFabricBanner，铸铁斜撑托臂锚接）
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.075, 0.44));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.38, 6));
  const fgBannerSpecs = [
    { x: -9.75,  y: 6.42, z: frontArchZ - 0.44, ry: 0.06,  w: 0.78, h: 2.25, emblem: 'crystal', phase: 0.4 },
    { x: 3.25,   y: 6.42, z: frontArchZ - 0.44, ry: -0.06, w: 0.78, h: 2.25, emblem: 'crystal', phase: 1.9 },
    { x: -22.75, y: 6.42, z: frontArchZ - 0.44, ry: 0.05,  w: 0.76, h: 2.18, emblem: 'crest',   phase: 3.1 },
    { x: 16.25,  y: 6.42, z: frontArchZ - 0.44, ry: -0.05, w: 0.76, h: 2.18, emblem: 'crest',   phase: 4.5 },
  ];
  for (let i = 0; i < fgBannerSpecs.length; i++) {
    const bs = fgBannerSpecs[i];
    const mount = new THREE.Group();
    mount.position.set(bs.x, bs.y, bs.z);
    mount.rotation.y = bs.ry;

    const arm = new THREE.Mesh(bracketArmGeo, mats.ironBracket);
    arm.position.set(0, 0.03, 0.22);
    const brace = new THREE.Mesh(bracketBraceGeo, mats.ironBracket);
    brace.position.set(0, -0.12, 0.20);
    brace.rotation.x = -0.68;
    mount.add(arm, brace);

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: '#1658eb',
      accentColor: '#e5c16b',
      emblem: bs.emblem,
      pleats: 3,
      foldDepth: 0.072,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    mount.add(banner);
    fgGroup.add(mount);
    drapedBanners.push({ banner, phase: bs.phase, strengthScale: 0.85 });
  }

  // ==========================================================================
  // 二、R3 中景主建筑立面解积木化（斜角尖拱券 + PBR 浮雕石雕 + 皇家蓝金纹章饰带）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'academy_cloister_midground_architecture';
  group.add(midGroup);

  // 2.1 两扇真透景落地中庭高窗（x = -3.95, +3.95）增补真斜角尖拱窗券与四叶草花窗石肋
  [-3.95, 3.95].forEach((wx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.08,
      height: 5.96,
      frameWidth: 0.22,
      depth: 0.34,
      springRatio: 0.72,
      color: 0xecf4ff,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.24, -3.76);
    midGroup.add(winArch);
    gothicArches.push(winArch);

    // 雕花雪瓷窗台滴水线、皇家蓝嵌条与托座
    const sillMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.62, 0.14, 0.56)), mats.marbleRelief);
    sillMold.position.set(wx, 1.24, -3.72);
    const sillBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.50, 0.06, 0.52)), mats.royalBlue);
    sillBlue.position.set(wx, 1.13, -3.72);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.54, 0.032, 0.54)), mats.gold);
    sillGold.position.set(wx, 1.32, -3.71);
    midGroup.add(sillMold, sillBlue, sillGold);
  });

  // 2.2 两扇高处哥特花窗（x = -13.0, +13.0）增补斜角哥特窗框与四叶草窗肋
  [-13.0, 13.0].forEach((wx) => {
    const hiArch = H.createExtrudedGothicArch(tracker, {
      width: 1.92,
      height: 2.46,
      frameWidth: 0.18,
      depth: 0.22,
      springRatio: 0.56,
      color: 0xe4eefb,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    hiArch.position.set(wx, 4.62, -3.56);
    midGroup.add(hiArch);
    gothicArches.push(hiArch);

    const hiSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.12, 0.30)), mats.ashlarTrim);
    hiSill.position.set(wx, 4.58, -3.56);
    const hiGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.46, 0.034, 0.32)), mats.gold);
    hiGold.position.set(wx, 4.51, -3.55);
    midGroup.add(hiSill, hiGold);
  });

  // 2.3 5 扇后壁雕花实木拱门增补立体斜角哥特石拱券（精准贴合各门尺寸，丝毫不挡门楣纹章牌）
  const doorArchSpecs = [
    { x: -18.2, w: 2.92, h: 5.52, fw: 0.26, accent: 0xfde68a }, // 皇家星穹礼堂
    { x: -7.5,  w: 2.30, h: 4.86, fw: 0.22, accent: 0x93c5fd }, // 东区宿舍 312
    { x: 0.0,   w: 2.42, h: 4.98, fw: 0.24, accent: 0x60a5fa }, // 水系魔导教室
    { x: 7.5,   w: 2.30, h: 4.86, fw: 0.22, accent: 0xa5f3fc }, // 冰系八座静室
    { x: 18.2,  w: 2.92, h: 5.52, fw: 0.26, accent: 0xc4b5fd }, // 星穹藏书馆
  ];
  for (let i = 0; i < doorArchSpecs.length; i++) {
    const da = doorArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: da.w,
      height: da.h,
      frameWidth: da.fw,
      depth: 0.36,
      springRatio: 0.72,
      color: 0xe8f1fc,
      accentColor: da.accent,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    arch.position.set(da.x, 0.08, -3.56);
    midGroup.add(arch);
    gothicArches.push(arch);
  }

  // 2.4 东西端宏伟拱门内圈斜角哥特门券精修（x = ±26.26）
  [-1, 1].forEach((side) => {
    const endArch = H.createExtrudedGothicArch(tracker, {
      width: 4.56,
      height: 7.45,
      frameWidth: 0.36,
      depth: 0.42,
      springRatio: 0.64,
      color: 0xecf4ff,
      accentColor: side < 0 ? 0x7dd3fc : 0xfbbf24,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    endArch.position.set(side * 26.26, 0, 0);
    endArch.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    midGroup.add(endArch);
    gothicArches.push(endArch);
  });

  // 2.5 后壁高段空墙处浅浮雕哥特盲拱（消除平白墙板感，避开所有门楣与高窗）
  const blindArchSpecs = [
    { x: -24.8, y: 4.45, w: 2.45, h: 2.95 },
    { x: -11.4, y: 4.15, w: 2.55, h: 3.20 },
    { x: 10.75, y: 4.50, w: 1.75, h: 2.85 },
    { x: 24.8,  y: 4.45, w: 2.45, h: 2.95 },
  ];
  for (let i = 0; i < blindArchSpecs.length; i++) {
    const ba = blindArchSpecs[i];
    const blind = H.createExtrudedGothicArch(tracker, {
      width: ba.w,
      height: ba.h,
      frameWidth: 0.15,
      depth: 0.10,
      springRatio: 0.56,
      color: 0xd9e5f4,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    blind.position.set(ba.x, ba.y, -3.74);
    midGroup.add(blind);
  }

  // 2.6 后壁顶檐哥特石雕齿饰与皇家蓝金纹章饰带（InstancedMesh 单批次高效渲染）
  {
    const dentilXs = [];
    for (let dx = -25.8; dx <= 25.81; dx += 0.58) {
      dentilXs.push(dx);
    }
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.15, 0.16, 0.20));
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 7.50, -3.56);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);

    // 顶檐皇家蓝纹章饰带 + 香槟金菱形浮雕星点
    const blueFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(56.6, 0.18, 0.26)), mats.royalBlue);
    blueFrieze.position.set(0, 7.30, -3.65);
    midGroup.add(blueFrieze);

    const starXs = [];
    for (let sx = -24.5; sx <= 24.51; sx += 1.75) starXs.push(sx);
    const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
    const starInst = new THREE.InstancedMesh(starGeo, mats.gold, starXs.length);
    for (let i = 0; i < starXs.length; i++) {
      dummy.position.set(starXs[i], 7.30, -3.50);
      dummy.scale.set(1.0, 1.25, 0.45);
      dummy.updateMatrix();
      starInst.setMatrixAt(i, dummy.matrix);
    }
    starInst.instanceMatrix.needsUpdate = true;
    midGroup.add(starInst);
  }

  // 2.7 后壁无门段雪瓷大理石护墙浮雕嵌板 + 全部 20 根束柱柱础/柱头线脚精修
  const dadoPanels = [
    { x: -24.8, w: 2.1 },
    { x: -21.1, w: 1.55 },
    { x: -14.8, w: 2.2 },
    { x: -11.4, w: 2.2 },
    { x: -2.28, w: 1.05 },
    { x: 2.28,  w: 1.05 },
    { x: 10.75, w: 1.45 },
    { x: 14.8,  w: 2.2 },
    { x: 21.1,  w: 1.55 },
    { x: 24.8,  w: 2.1 },
  ];
  const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  for (let i = 0; i < dadoPanels.length; i++) {
    const dp = dadoPanels[i];
    const outer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w, 0.84, 0.05)), mats.marblePlinth);
    outer.position.set(dp.x, 0.62, -3.62);
    const inner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w - 0.16, 0.66, 0.06)), mats.marbleRelief);
    inner.position.set(dp.x, 0.62, -3.612);
    const inlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w - 0.34, 0.05, 0.066)), mats.royalBlue);
    inlay.position.set(dp.x, 0.62, -3.606);
    midGroup.add(outer, inner, inlay);

    const hx = (dp.w - 0.24) * 0.5;
    [[-hx, 0.26], [hx, 0.26], [-hx, -0.26], [hx, -0.26]].forEach(([ox, oy]) => {
      const stud = new THREE.Mesh(studGeo, mats.gold);
      stud.position.set(dp.x + ox, 0.62 + oy, -3.578);
      midGroup.add(stud);
    });
  }

  // 全部 20 根主束柱增补 PBR 雪瓷大理石八角柱础裙沿与皇家蓝柱头箍环
  const allPillarXs = [-27.6, -22.75, -16.25, -9.75, -3.25, 3.25, 9.75, 16.25, 22.75, 27.6];
  const collarBaseGeo = tracker.geo(new THREE.BoxGeometry(0.96, 0.14, 0.96));
  const capBlueRingGeo = tracker.geo(new THREE.TorusGeometry(0.35, 0.034, 6, 16));
  const capGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.41, 0.022, 6, 16));

  for (let i = 0; i < allPillarXs.length; i++) {
    const px = allPillarXs[i];
    [-3.45, 3.55].forEach((pz) => {
      const baseCollar = new THREE.Mesh(collarBaseGeo, mats.marblePlinth);
      baseCollar.position.set(px, 0.07, pz);
      const blueRing = new THREE.Mesh(capBlueRingGeo, mats.royalBlue);
      blueRing.rotation.x = Math.PI * 0.5;
      blueRing.position.set(px, 6.24, pz);
      const goldRing = new THREE.Mesh(capGoldRingGeo, mats.gold);
      goldRing.rotation.x = Math.PI * 0.5;
      goldRing.position.set(px, 6.74, pz);
      midGroup.add(baseCollar, blueRing, goldRing);
    });
  }

  // ==========================================================================
  // 三、R4 地坪压条精修、窗下融雪/窗露水镜（H.createWetPuddleMirror）与全场接触阴影
  // ==========================================================================
  const floorPolishGroup = new THREE.Group();
  floorPolishGroup.name = 'academy_cloister_floor_trim_and_puddles';
  group.add(floorPolishGroup);

  // 3.1 长廊中央皇家蓝金嵌石步行道两侧超低矮鎏金压边条与星纹铜扣（高度 <= 0.026m，绝对不绊脚挡路）
  const edgeRailGeo = tracker.geo(new THREE.BoxGeometry(49.6, 0.018, 0.055));
  const edgeBlueGeo = tracker.geo(new THREE.BoxGeometry(49.6, 0.014, 0.11));
  [-1.18, 1.38].forEach((rz) => {
    const goldStrip = new THREE.Mesh(edgeRailGeo, mats.antiqueBrass);
    goldStrip.position.set(0, 0.011, rz);
    const blueEdge = new THREE.Mesh(edgeBlueGeo, mats.royalBlue);
    blueEdge.position.set(0, 0.009, rz + (rz < 0 ? -0.06 : 0.06));
    floorPolishGroup.add(goldStrip, blueEdge);
  });

  // 沿压边条每隔 3.25m 点缀低矮黄铜菱钉锚座（InstancedMesh）
  {
    const rivetXs = [];
    for (let rx = -22.75; rx <= 22.76; rx += 3.25) rivetXs.push(rx);
    const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.068, 0.018, 8));
    const rivetInst = new THREE.InstancedMesh(rivetGeo, mats.gold, rivetXs.length * 2);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < rivetXs.length; i++) {
      for (const rz of [-1.18, 1.38]) {
        dummy.position.set(rivetXs[i], 0.015, rz);
        dummy.rotation.set(0, Math.PI / 8, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rivetInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    rivetInst.instanceMatrix.needsUpdate = true;
    floorPolishGroup.add(rivetInst);
  }

  // 5 扇后壁拱门门槛雪瓷精雕石阶压条
  doorArchSpecs.forEach((da) => {
    const brassNos = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(da.w + 0.66, 0.022, 0.06)),
      mats.gold
    );
    brassNos.position.set(da.x, 0.145, -3.08);
    floorPolishGroup.add(brassNos);
  });

  // 3.2 3 处清浅融雪/窗露水光镜面（H.createWetPuddleMirror，支持主角走过踏水涟漪）
  //     精准错开全部 7 处传送门与微交互印记，承接两扇高窗与西拱门冬雪反光！
  const puddleSpecs = [
    // ① 西端雪庭拱门内侧融雪镜面（承接门外冷蓝雪光）
    { x: -20.4, z: 0.25, rx: 1.24, rz: 0.74, ry: 0.18, color: 0x9ec9f6, opacity: 0.68, seed: 401 },
    // ② 西落地拱窗前窗露水光镜面（hero/props 黄金取景位，倒映尖拱窗与斜切暖光！）
    { x: -4.15, z: -0.35, rx: 1.12, rz: 0.64, ry: -0.16, color: 0xa4cff8, opacity: 0.66, seed: 419 },
    // ③ 东落地拱窗前窗露水光镜面（对称光影呼应）
    { x: 4.15,  z: -0.28, rx: 1.08, rz: 0.62, ry: 0.22, color: 0xa0cbf4, opacity: 0.65, seed: 431 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.014,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    floorPolishGroup.add(puddle);
    wetPuddles.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      cosR: Math.cos(-ps.ry),
      sinR: Math.sin(-ps.ry),
      lastStepTime: -10,
    });
  }

  // 3.3 全场既有与新增落地物件接触阴影（H.createContactShadowDecal）
  // 全部 20 根哥特束柱柱脚阴影
  for (let i = 0; i < allPillarXs.length; i++) {
    const px = allPillarXs[i];
    addContactShadow(px, -3.42, 1.38, 1.32, 0.44, { shape: 'rect', y: 0.009 });
    addContactShadow(px, 3.52,  1.38, 1.32, 0.42, { shape: 'rect', y: 0.009 });
  }

  // 5 扇后壁拱门门阶底座阴影
  doorArchSpecs.forEach((da) => {
    addContactShadow(da.x, -3.32, da.w + 1.15, 0.98, 0.38, { shape: 'rect', y: 0.008 });
  });

  // 东西端大拱门两侧厚重石墩阴影
  [-26.8, 26.8].forEach((ex) => {
    addContactShadow(ex, -3.25, 1.75, 2.75, 0.44, { shape: 'rect', y: 0.009 });
    addContactShadow(ex, 3.25,  1.75, 2.75, 0.44, { shape: 'rect', y: 0.009 });
  });

  // 8 座窗台雕花花箱底座阴影（含 x=-3.6, z=2.58 特写花箱）
  const basePlanters = [
    [-19.5, 3.05], [-13.0, 3.05], [-6.5, 3.05], [-3.6, 2.58],
    [6.5, 3.05], [13.0, 3.05], [19.5, 3.05], [24.5, 3.05],
  ];
  for (let i = 0; i < basePlanters.length; i++) {
    addContactShadow(basePlanters[i][0], basePlanters[i][1], 2.38, 1.08, 0.44, { shape: 'rect', y: 0.009 });
  }

  // 4 张后壁古典木长凳阴影
  [-14.8, -4.8, 5.2, 14.8].forEach((bx) => {
    addContactShadow(bx, -2.72, 2.32, 1.04, 0.42, { shape: 'rect', y: 0.009 });
  });

  // 风琴柱廊魔导音叉共鸣台底座阴影 & 冰系静室双侧冰晶棱簇阴影
  addContactShadow(3.8, 1.85, 1.32, 1.32, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(6.08, -3.40, 0.92, 0.92, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(8.92, -3.40, 0.92, 0.92, 0.36, { shape: 'oval', y: 0.009 });

  // 前后墙踢脚台沿连续柔和环境光遮蔽暗带（8 段拼接覆盖 54m 长廊）
  for (let i = 0; i < 8; i++) {
    const segX = -21.0 + i * 6.0;
    addContactShadow(segX, -3.26, 6.4, 0.44, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 3.34,  6.4, 0.42, 0.26, { shape: 'rect', y: 0.007 });
  }

  // ==========================================================================
  // 四、每帧动态联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;
  let frameTick = 0;

  function update(dt, elapsed, env = {}) {
    const t = elapsed || 0;
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const sunF = typeof e.sunFactor === 'number' ? e.sunFactor : 1.0;
    const flash = typeof e.lightningFlash === 'number' ? e.lightningFlash : 0.0;

    // 1. 前景覆霜常春藤、冰霜花蔓与雪松丛微风摇曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(t, e);
    }

    // 2. 哥特拱券更新（如含彩窗/材质响应）
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(t, e);
    }

    // 3. 前景皇家蓝金垂旗错相缓摆（软件渲染隔帧节流，首帧全量同步）
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    const bannerStrength = 0.36 + wind * 1.35;
    for (let i = start; i < drapedBanners.length; i += stride) {
      const item = drapedBanners[i];
      item.banner.sway(t + item.phase, bannerStrength * item.strengthScale);
    }
    frameTick++;

    // 4. 融雪/窗露水光镜面天色反射 + 主角踏水动态涟漪
    const hasPlayer = typeof e.playerX === 'number' && typeof e.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(e.playerX - lastPlayerX, e.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(t, e);
      if (playerMoved && t - wp.lastStepTime > 0.34) {
        const dx = e.playerX - wp.x;
        const dz = e.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.88) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = t;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = e.playerX;
      lastPlayerZ = e.playerZ;
    }

    // 5. 全场接触阴影随昼夜亮度微调，雪帽响应雷电微光
    const shadowScale = 0.74 + 0.26 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    mats.snowCap.emissiveIntensity = 0.05 + flash * 0.42;
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
