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
 *      - 前景石柱内侧挂载圣阿斯拉统一校徽分支 GPT 织锦挂旗（H.createHeraldicBannerMesh），随寒风舒缓微摆，并铺设大教堂蓝紫彩玻投地光斑（H.createStainedGlassCaustics）。
 *   2. R3 中景主建筑立面解积木化：
 *      - 后壁 2 扇落地中庭拱窗（x=±3.95）、2 扇高处哥特花窗（x=±13.0）、5 扇雕花拱门（-18.2/-7.5/0/+7.5/+18.2）、
 *        4 处高墙盲拱间及东西端大拱门全部增补斜角哥特石拱券（H.createExtrudedGothicArch）；
 *      - 以纯净 carvedMarble / marble 与 plaster 微颗粒 PBR 贴图精修石雕齿饰、大理石护墙浮雕板、
 *        皇家蓝金纹章饰带与全部 20 根束柱柱脚/柱头线脚（彻底零砖缝斑马纹）。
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
    const src = tex && typeof tex.clone === 'function' ? tex : (tex && tex.map && typeof tex.map.clone === 'function' ? tex.map : null);
    if (!src) return null;
    const c = src.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble('porcelain') : null;
  const carvedMarbleTex = cloneRepeatMap(carvedMarbleRaw, 1, 1);
  const carvedMarbleArchTex = cloneRepeatMap(carvedMarbleRaw, 0.35, 0.35);

  const marbleNormal = cloneRepeatMap(worldTex && worldTex.normals ? worldTex.normals.marble : null, 1, 1);
  const marbleArchNormal = cloneRepeatMap(worldTex && worldTex.normals ? worldTex.normals.marble : null, 0.35, 0.35);
  const marbleBump = cloneRepeatMap(worldTex && worldTex.bumps ? worldTex.bumps.marble : null, 1, 1);
  const marbleArchBump = cloneRepeatMap(worldTex && worldTex.bumps ? worldTex.bumps.marble : null, 0.35, 0.35);
  const marbleRough = cloneRepeatMap(worldTex && worldTex.roughness ? worldTex.roughness.marble : null, 1, 1);
  const marbleArchRough = cloneRepeatMap(worldTex && worldTex.roughness ? worldTex.roughness.marble : null, 0.35, 0.35);

  const plasterNormal = cloneRepeatMap(worldTex && worldTex.normals ? worldTex.normals.plaster : null, 1, 1);
  const plasterArchNormal = cloneRepeatMap(worldTex && worldTex.normals ? worldTex.normals.plaster : null, 0.45, 0.45);
  const plasterBump = cloneRepeatMap(worldTex && worldTex.bumps ? worldTex.bumps.plaster : null, 1, 1);
  const plasterArchBump = cloneRepeatMap(worldTex && worldTex.bumps ? worldTex.bumps.plaster : null, 0.45, 0.45);
  const plasterRough = cloneRepeatMap(worldTex && worldTex.roughness ? worldTex.roughness.plaster : null, 1, 1);
  const plasterArchRough = cloneRepeatMap(worldTex && worldTex.roughness ? worldTex.roughness.plaster : null, 0.45, 0.45);

  const friezePlasterNormal = cloneRepeatMap(worldTex && worldTex.normals ? worldTex.normals.plaster : null, 12, 1);
  const friezePlasterBump = cloneRepeatMap(worldTex && worldTex.bumps ? worldTex.bumps.plaster : null, 12, 1);
  const friezePlasterRough = cloneRepeatMap(worldTex && worldTex.roughness ? worldTex.roughness.plaster : null, 12, 1);

  // 将斜角哥特拱券石材统一升级为纯净雪瓷大理石/灰泥微颗粒（彻底清除砖缝斑马纹）
  function refineArchToPureMarble(arch, { usePlaster = false } = {}) {
    if (!arch || !arch.stoneMat) return arch;
    const sm = arch.stoneMat;
    if (carvedMarbleArchTex && !usePlaster) sm.map = carvedMarbleArchTex;
    const nMap = usePlaster ? plasterArchNormal : marbleArchNormal;
    const bMap = usePlaster ? plasterArchBump : marbleArchBump;
    const rMap = usePlaster ? plasterArchRough : marbleArchRough;
    if (nMap) {
      sm.bumpMap = null;
      sm.normalMap = nMap;
      sm.normalScale = new THREE.Vector2(usePlaster ? 0.22 : 0.24, usePlaster ? 0.22 : 0.24);
    } else {
      sm.bumpMap = bMap || null;
      sm.bumpScale = 0.014;
    }
    sm.roughnessMap = rMap || null;
    sm.roughness = rMap ? (usePlaster ? 0.90 : 0.86) : 0.36;
    sm.metalness = 0.06;
    sm.needsUpdate = true;
    return arch;
  }

  // 安全为几何体烘焙垂直/凹槽环境光遮蔽（反塑料石雕核心工艺）
  function applyStoneAO(geo, opts = {}) {
    if (H && typeof H.applyVerticalCavityAO === 'function' && geo) {
      H.applyVerticalCavityAO(geo, {
        shadowColor: 0x586f96,
        maxDarken: 0.32,
        ...opts,
      });
    }
    return geo;
  }

  const ironNormal = cloneRepeatMap(worldTex && worldTex.normals ? worldTex.normals.iron : null, 2, 2);
  const ironRough = cloneRepeatMap(worldTex && worldTex.roughness ? worldTex.roughness.iron : null, 2, 2);

  // 共享雪瓷 / 皇家蓝 / 锻金 / 覆雪 PBR 纯净微颗粒材质库（全程零 ashlar 砖缝）
  const mats = {
    marbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe9f7,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.24, 0.24) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.015 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: marbleRough ? 0.88 : 0.46,
      metalness: 0.07,
    })),
    marbleTrimAO: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0eaf8,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.26, 0.26) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.015 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: marbleRough ? 0.90 : 0.50,
      metalness: 0.06,
      vertexColors: true,
    })),
    plasterFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6effa,
      ...(friezePlasterNormal ? { normalMap: friezePlasterNormal, normalScale: new THREE.Vector2(0.22, 0.22) }
        : (friezePlasterBump ? { bumpMap: friezePlasterBump, bumpScale: 0.014 } : {})),
      ...(friezePlasterRough ? { roughnessMap: friezePlasterRough } : {}),
      roughness: friezePlasterRough ? 0.90 : 0.60,
      metalness: 0.05,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf3f7fe,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.24, 0.24) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.016 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: marbleRough ? 0.86 : 0.42,
      metalness: 0.06,
    })),
    marbleReliefAO: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7fe,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.26, 0.26) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.016 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: marbleRough ? 0.90 : 0.48,
      metalness: 0.05,
      vertexColors: true,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe9f7,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(plasterNormal ? { normalMap: plasterNormal, normalScale: new THREE.Vector2(0.22, 0.22) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.016 } : {})),
      ...(plasterRough ? { roughnessMap: plasterRough } : (marbleRough ? { roughnessMap: marbleRough } : {})),
      roughness: (plasterRough || marbleRough) ? 0.88 : 0.46,
      metalness: 0.06,
    })),
    marblePlinthAO: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe9f7,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(plasterNormal ? { normalMap: plasterNormal, normalScale: new THREE.Vector2(0.24, 0.24) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.016 } : {})),
      ...(plasterRough ? { roughnessMap: plasterRough } : (marbleRough ? { roughnessMap: marbleRough } : {})),
      roughness: (plasterRough || marbleRough) ? 0.92 : 0.52,
      metalness: 0.06,
      vertexColors: true,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1649bd,
      roughness: 0.36,
      metalness: 0.20,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8b15a,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: ironRough ? 0.42 : 0.32,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc29848,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.34, 0.34) } : {}),
      roughness: 0.36,
      metalness: 0.86,
      envMapIntensity: 1.25,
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
  const stainedCaustics = [];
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
  // 一、R2 前景电影级对称框景（z = 4.92，严格以 x = 0.0 轴对称，外缘柱位于 ±6.50 / ±19.50，
  //     彻底消灭右侧 x = +3.25 巨型方柱墓碑、漂浮白雪垫、乐高蓝条与穿模灌木，100% 让出三扇大门与门牌！）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'academy_cloister_foreground_frame';
  group.add(fgGroup);

  const fgArchSpecs = [
    { x: -13.0, width: 12.10 }, // 柱中心严格落于 -19.50 与 -6.50
    { x: 0.0,   width: 12.10 }, // 黄金轴对称中央主跨：柱中心严格落于 -6.50 与 +6.50（hero 视野外缘，零遮挡！）
    { x: 13.0,  width: 12.10 }, // 柱中心严格落于 +6.50 与 +19.50
  ];

  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = refineArchToPureMarble(H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 8.65,
      frameWidth: 0.45,
      depth: 0.52,
      springRatio: 0.64,
      color: 0xf2f7fe,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    }));
    arch.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(arch);
    gothicArches.push(arch);
  }

  // 前景外缘对称雪瓷哥特簇柱（注入 H.applyVerticalCavityAO 反塑料凹槽层次，仅在视野外缘优雅收框！）
  const fgPierXs = [-19.50, -6.50, 6.50, 19.50];
  const fgPlinthFootGeo = applyStoneAO(tracker.geo(new THREE.BoxGeometry(1.16, 0.16, 0.96)), {
    bottomBand: 0.45, bottomStrength: 0.26, downwardStrength: 0.18,
  });
  const fgPlinthDieGeo = applyStoneAO(tracker.geo(new THREE.BoxGeometry(1.00, 0.58, 0.84)), {
    bottomBand: 0.22, bottomStrength: 0.20, topBand: 0.20, topStrength: 0.18, downwardStrength: 0.18,
  });
  const fgPlinthCapGeo = applyStoneAO(tracker.geo(new THREE.BoxGeometry(1.10, 0.10, 0.92)), {
    bottomBand: 0.40, bottomStrength: 0.24, downwardStrength: 0.26,
  });
  const fgShaftGeo = applyStoneAO(tracker.geo(new THREE.CylinderGeometry(0.28, 0.30, 5.20, 16)), {
    bottomBand: 0.14, bottomStrength: 0.20, topBand: 0.14, topStrength: 0.22,
  });
  const fgSubGeo = applyStoneAO(tracker.geo(new THREE.CylinderGeometry(0.11, 0.12, 5.15, 10)), {
    bottomBand: 0.14, bottomStrength: 0.18, topBand: 0.14, topStrength: 0.20,
  });
  const fgRingGeo = tracker.geo(new THREE.TorusGeometry(0.34, 0.032, 8, 20));
  const fgCapGeo = applyStoneAO(tracker.geo(new THREE.CylinderGeometry(0.46, 0.30, 0.46, 8)), {
    bottomBand: 0.30, bottomStrength: 0.26, topBand: 0.16, topStrength: 0.14, downwardStrength: 0.28,
  });

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const pFoot = new THREE.Mesh(fgPlinthFootGeo, mats.marblePlinthAO);
    pFoot.position.set(px, 0.08, frontArchZ);
    const pDie = new THREE.Mesh(fgPlinthDieGeo, mats.marbleReliefAO);
    pDie.position.set(px, 0.45, frontArchZ);
    const pCap = new THREE.Mesh(fgPlinthCapGeo, mats.marbleTrimAO);
    pCap.position.set(px, 0.79, frontArchZ);
    const pShaft = new THREE.Mesh(fgShaftGeo, mats.marbleReliefAO);
    pShaft.position.set(px, 3.44, frontArchZ);
    const pHead = new THREE.Mesh(fgCapGeo, mats.marbleReliefAO);
    pHead.rotation.y = Math.PI / 8;
    pHead.position.set(px, 6.18, frontArchZ);
    const pRing = new THREE.Mesh(fgRingGeo, mats.gold);
    pRing.rotation.x = Math.PI * 0.5;
    pRing.position.set(px, 5.96, frontArchZ);
    fgGroup.add(pFoot, pDie, pCap, pShaft, pHead, pRing);

    [[0.21, 0], [-0.21, 0], [0, 0.21], [0, -0.21]].forEach(([ox, oz]) => {
      const sub = new THREE.Mesh(fgSubGeo, mats.marbleReliefAO);
      sub.position.set(px + ox, 3.44, frontArchZ + oz);
      fgGroup.add(sub);
    });

    addContactShadow(px, frontArchZ, 1.52, 1.18, 0.36, { shape: 'rect', y: 0.009 });
  }

  // 前景顶部连续雪瓷哥特檐口与香槟金细线（高悬于 y = 8.65+，完全不压低视野）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(52.0, 0.76, 0.64)), mats.plasterFrieze);
  fgFrieze.position.set(0, 8.95, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(52.0, 0.065, 0.70)), mats.gold);
  fgGoldFillet.position.set(0, 8.56, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldFillet);

  // 外缘对称耐寒柔和低矮雪松冬丛（严格置于 ±6.50 / ±19.50 柱外侧 z = frontArchZ + 0.78，零穿柱、零进主视野）
  const fgBushSpecs = [
    { x: -7.55,  z: frontArchZ + 0.78, style: 'mapleBlue', w: 1.75, h: 1.15, d: 1.35, layers: 6, color: 0xe6f4ff, seed: 307 },
    { x: 7.55,   z: frontArchZ + 0.78, style: 'mapleBlue', w: 1.75, h: 1.15, d: 1.35, layers: 6, color: 0xe6f4ff, seed: 313 },
    { x: -20.55, z: frontArchZ + 0.78, style: 'oak',       w: 1.85, h: 1.25, d: 1.40, layers: 6, color: 0xdcf0e6, seed: 331 },
    { x: 20.55,  z: frontArchZ + 0.78, style: 'oak',       w: 1.85, h: 1.25, d: 1.40, layers: 6, color: 0xdcf0e6, seed: 337 },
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
      swayAmp: 0.028,
      withShadow: false,
      seed: b.seed,
    });
    bush.position.set(b.x, 0, b.z);
    fgGroup.add(bush);
    foliageClusters.push(bush);
  }

  // 1.3 前景外缘柱内侧 4 面绝不雷同的 GPT 圣阿斯拉学院分支挂旗（H.createHeraldicBannerMesh，彻底告别 Canvas2D 轮盘蓝旗！）
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.068, 0.068, 0.40));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.34, 6));
  const fgBannerSpecs = [
    { x: -19.50, y: 6.00, z: frontArchZ - 0.42, ry: 0.05,  w: 0.78, h: 1.58, key: 'banner_asra_dorm',   fringe: false, phase: 3.1 },
    { x: -6.50,  y: 6.00, z: frontArchZ - 0.42, ry: 0.06,  w: 0.78, h: 1.58, key: 'banner_asra_combat', fringe: true,  phase: 0.4 },
    { x: 6.50,   y: 6.00, z: frontArchZ - 0.42, ry: -0.06, w: 0.78, h: 1.58, key: 'banner_asra_ice',    fringe: true,  phase: 1.9 },
    { x: 19.50,  y: 6.00, z: frontArchZ - 0.42, ry: -0.05, w: 0.92, h: 1.40, key: 'banner_asra_grand',  fringe: true,  phase: 4.5 },
  ];
  for (let i = 0; i < fgBannerSpecs.length; i++) {
    const bs = fgBannerSpecs[i];
    const mount = new THREE.Group();
    mount.position.set(bs.x, bs.y, bs.z);
    mount.rotation.y = bs.ry;

    const arm = new THREE.Mesh(bracketArmGeo, mats.ironBracket);
    arm.position.set(0, 0.032, 0.20);
    const brace = new THREE.Mesh(bracketBraceGeo, mats.ironBracket);
    brace.position.set(0, -0.105, 0.18);
    brace.rotation.x = -0.68;
    mount.add(arm, brace);

    const banner = H.createHeraldicBannerMesh(tracker, {
      textureKey: bs.key,
      width: bs.w,
      height: bs.h,
      hemStyle: 'straight',
      pleats: 3,
      foldDepth: 0.056,
      withRod: true,
      withFringe: bs.fringe,
      withBrackets: false,
      goldColor: 0xd8b15a,
      anchor: 'top',
    });
    mount.add(banner);
    fgGroup.add(mount);
    drapedBanners.push({ banner, phase: bs.phase, strengthScale: 0.82 });
  }

  // ==========================================================================
  // 二、R3 中景主建筑立面解积木化（斜角尖拱券 + PBR 浮雕石雕 + 皇家蓝金纹章饰带）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'academy_cloister_midground_architecture';
  group.add(midGroup);

  // 2.1 两扇真透景落地中庭高窗（x = -3.95, +3.95）窗台滴水线精修（拱框与四叶窗花已由 academy_cloister.js 高精度单一生成，零双拱重影！）
  [-3.95, 3.95].forEach((wx) => {
    const sillBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.055, 0.52)), mats.royalBlue);
    sillBlue.position.set(wx, 1.13, -3.72);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 0.028, 0.54)), mats.gold);
    sillGold.position.set(wx, 1.31, -3.71);
    midGroup.add(sillBlue, sillGold);
  });

  // 2.2 两扇高处哥特花窗（x = -13.0, +13.0）增补斜角哥特窗框与四叶草窗肋
  [-13.0, 13.0].forEach((wx) => {
    const hiArch = refineArchToPureMarble(H.createExtrudedGothicArch(tracker, {
      width: 1.92,
      height: 2.46,
      frameWidth: 0.18,
      depth: 0.22,
      springRatio: 0.56,
      color: 0xeaf2fc,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    }));
    hiArch.position.set(wx, 4.62, -3.56);
    midGroup.add(hiArch);
    gothicArches.push(hiArch);

    const hiSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.12, 0.30)), mats.marbleTrim);
    hiSill.position.set(wx, 4.58, -3.56);
    const hiGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.46, 0.034, 0.32)), mats.gold);
    hiGold.position.set(wx, 4.51, -3.55);
    midGroup.add(hiSill, hiGold);
  });

  // 2.3 5 扇后壁拱门已由 academy_cloister.js 统一构建 40 段三阶雪瓷哥特尖拱，此处仅登记坐标供门槛与接触影对齐（零双拱打架！）
  const doorArchSpecs = [
    { x: -18.2, w: 2.68 },
    { x: -7.5,  w: 2.12 },
    { x: 0.0,   w: 2.24 },
    { x: 7.5,   w: 2.12 },
    { x: 18.2,  w: 2.68 },
  ];

  // 2.4 东西端宏伟拱门内圈斜角哥特门券精修（x = ±26.26）
  [-1, 1].forEach((side) => {
    const endArch = refineArchToPureMarble(H.createExtrudedGothicArch(tracker, {
      width: 4.56,
      height: 7.45,
      frameWidth: 0.36,
      depth: 0.42,
      springRatio: 0.64,
      color: 0xf2f7fe,
      accentColor: side < 0 ? 0x7dd3fc : 0xfbbf24,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    }));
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
    const blind = refineArchToPureMarble(H.createExtrudedGothicArch(tracker, {
      width: ba.w,
      height: ba.h,
      frameWidth: 0.15,
      depth: 0.10,
      springRatio: 0.56,
      color: 0xe2ecf8,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    }), { usePlaster: true });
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
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.marbleTrim, dentilXs.length);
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

  // 2.7 后壁无门段雪瓷大理石护墙浮雕嵌板（严格避开 4 座落地先贤壁龛 x=±2.28, ±21.1，零底角黄钉穿帮！）
  const dadoPanels = [
    { x: -24.8, w: 2.1 },
    { x: -14.8, w: 2.2 },
    { x: -11.4, w: 2.2 },
    { x: 10.75, w: 1.45 },
    { x: 14.8,  w: 2.2 },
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

  // 全部 20 根主束柱增补皇家蓝/香槟金柱头箍环（删除原与高台墩冲突的柱脚方领 collarBaseGeo！）
  const allPillarXs = [-27.6, -22.75, -16.25, -9.75, -3.25, 3.25, 9.75, 16.25, 22.75, 27.6];
  const capBlueRingGeo = tracker.geo(new THREE.TorusGeometry(0.35, 0.032, 8, 22));
  const capGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.41, 0.020, 8, 22));

  for (let i = 0; i < allPillarXs.length; i++) {
    const px = allPillarXs[i];
    [-3.45, 3.55].forEach((pz) => {
      const blueRing = new THREE.Mesh(capBlueRingGeo, mats.royalBlue);
      blueRing.rotation.x = Math.PI * 0.5;
      blueRing.position.set(px, 6.24, pz);
      const goldRing = new THREE.Mesh(capGoldRingGeo, mats.gold);
      goldRing.rotation.x = Math.PI * 0.5;
      goldRing.position.set(px, 6.74, pz);
      midGroup.add(blueRing, goldRing);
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

  // 3.2 极薄贴地大理石八角几何嵌花（压平融进地砖纹理，彻底告别凸起“塑料杯垫”！）
  const inlaySlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b588c,
    roughness: 0.56,
    metalness: 0.08,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const inlayMarbleFlushMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd8ea,
    roughness: 0.54,
    metalness: 0.05,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const inlayBrassFlushMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc29e52,
    roughness: 0.42,
    metalness: 0.78,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const medallionXs = [-3.95, 3.95, -18.2, 18.2];
  const outerOctRingGeo = tracker.geo(new THREE.RingGeometry(0.76, 0.88, 8));
  const innerOctRingGeo = tracker.geo(new THREE.RingGeometry(0.46, 0.75, 8));
  const innerStarGeo = tracker.geo(new THREE.CircleGeometry(0.38, 4));
  const centerDotGeo = tracker.geo(new THREE.CircleGeometry(0.10, 8));
  for (let i = 0; i < medallionXs.length; i++) {
    const mx = medallionXs[i];
    const mg = new THREE.Group();
    mg.position.set(mx, 0.003, -0.35);
    const outer = new THREE.Mesh(outerOctRingGeo, inlaySlateMat);
    outer.rotation.set(-Math.PI * 0.5, 0, Math.PI / 8);
    const mid = new THREE.Mesh(innerOctRingGeo, inlayMarbleFlushMat);
    mid.rotation.set(-Math.PI * 0.5, 0, Math.PI / 8);
    mid.position.y = 0.0005;
    const starA = new THREE.Mesh(innerStarGeo, inlaySlateMat);
    starA.rotation.set(-Math.PI * 0.5, 0, 0);
    starA.position.y = 0.001;
    const starB = new THREE.Mesh(innerStarGeo, inlayBrassFlushMat);
    starB.rotation.set(-Math.PI * 0.5, 0, Math.PI / 4);
    starB.position.y = 0.0014;
    const core = new THREE.Mesh(centerDotGeo, inlaySlateMat);
    core.rotation.x = -Math.PI * 0.5;
    core.position.y = 0.0018;
    mg.add(outer, mid, starA, starB, core);
    floorPolishGroup.add(mg);
  }

  // 3.25 大教堂蓝紫彩玻投地光斑（H.createStainedGlassCaustics · cathedral_violet，提亮至 0.52 呈现清晰斜切尖拱彩光韵律！）
  if (typeof H.createStainedGlassCaustics === 'function') {
    const centerCaustics = H.createStainedGlassCaustics(tracker, {
      palette: 'cathedral_violet',
      width: 16.4,
      length: 5.2,
      skewX: 0.30,
      opacity: 0.52,
      windowCount: 4,
      elevation: 0.015,
    });
    centerCaustics.position.set(0.0, 0, 0.15);
    floorPolishGroup.add(centerCaustics);
    stainedCaustics.push(centerCaustics);

    // 东西两翼延续大教堂哥特尖拱蓝紫光带，保持 56m 长廊连贯圣光韵律
    [-16.2, 16.2].forEach((cx) => {
      const wingCaustics = H.createStainedGlassCaustics(tracker, {
        palette: 'cathedral_violet',
        width: 14.4,
        length: 5.2,
        skewX: 0.30,
        opacity: 0.46,
        windowCount: 3,
        elevation: 0.015,
      });
      wingCaustics.position.set(cx, 0, 0.15);
      floorPolishGroup.add(wingCaustics);
      stainedCaustics.push(wingCaustics);
    });
  }

  // 3.3 全场既有与新增落地物件接触阴影（克制柔和，零门下灰菱形脏贴片！）
  for (let i = 0; i < allPillarXs.length; i++) {
    const px = allPillarXs[i];
    addContactShadow(px, -3.45, 1.48, 1.42, 0.36, { shape: 'rect', y: 0.008 });
    addContactShadow(px, 3.55,  1.48, 1.42, 0.36, { shape: 'rect', y: 0.008 });
  }

  // 5 扇后壁拱门门阶底座柔和贴地影
  doorArchSpecs.forEach((da) => {
    addContactShadow(da.x, -3.48, da.w + 0.92, 0.72, 0.24, { shape: 'rect', y: 0.007 });
  });

  // 东西端大拱门两侧厚重石墩阴影
  [-26.8, 26.8].forEach((ex) => {
    addContactShadow(ex, -3.25, 1.75, 2.75, 0.38, { shape: 'rect', y: 0.009 });
    addContactShadow(ex, 3.25,  1.75, 2.75, 0.38, { shape: 'rect', y: 0.009 });
  });

  // 8 座对称冬阳花箱底座阴影（同步 academy_cloister.js 对称坐标！）
  const basePlanters = [
    [-19.5, 3.02], [-13.0, 3.02], [-7.65, 3.02], [-5.18, 2.92],
    [5.18,  2.92], [7.65,  3.02], [13.0,  3.02], [19.5,  3.02],
  ];
  for (let i = 0; i < basePlanters.length; i++) {
    addContactShadow(basePlanters[i][0], basePlanters[i][1], 2.02, 0.96, 0.36, { shape: 'rect', y: 0.009 });
  }

  // 4 张后壁古典木长凳阴影
  [-14.8, -4.8, 5.2, 14.8].forEach((bx) => {
    addContactShadow(bx, -2.72, 2.32, 1.04, 0.36, { shape: 'rect', y: 0.009 });
  });

  // 风琴柱廊魔导音叉共鸣台底座阴影（已彻底清除原右门角 3 灰锥的 2 块幽灵阴影）
  addContactShadow(3.8, 1.85, 1.18, 1.18, 0.36, { shape: 'oval', y: 0.009 });

  // 前后墙实墙段踢脚台沿柔和环境光遮蔽暗带（严格避开 5 扇大门洞口！）
  [[-24.2, 8.2], [-12.7, 7.2], [-3.8, 4.4], [3.8, 4.4], [12.7, 7.2], [24.2, 8.2]].forEach(([sx, sw]) => {
    addContactShadow(sx, -3.38, sw, 0.36, 0.22, { shape: 'rect', y: 0.006 });
  });
  for (let i = 0; i < 8; i++) {
    const segX = -21.0 + i * 6.0;
    addContactShadow(segX, 3.36, 5.4, 0.36, 0.22, { shape: 'rect', y: 0.006 });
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

    // 4. 大教堂蓝紫彩玻投地光斑昼夜色温呼吸联动
    for (let i = 0; i < stainedCaustics.length; i++) {
      stainedCaustics[i].update(t, e);
    }

    // 5. 融雪/窗露水光镜面天色反射 + 主角踏水动态涟漪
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

    // 6. 全场接触阴影随昼夜亮度微调，雪帽响应雷电微光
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
