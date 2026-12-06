/**
 * js/world3d/layers/study/near.js
 * 三层精修 · 近景框景与中景建筑精修层（R2 + R3 + R4 + R7）— 公爵府 · 三千册图书室（study）
 *
 * 核心层次：
 * 1. R2 前景电影级框景（严格 z = 4.25 > walkBounds.maxZ + 0.5，中央 11m 净空确保 4 机位零遮挡）：
 *    三跨橡木与雕花石材哥特拱廊（H.createExtrudedGothicArch）+ 深皇家蓝金流苏丝绒帷幕
 *    （H.createDrapedFabricBanner）+ 顶部雕花檐口横梁，吃足 HD-2D 移轴景深虚化。
 * 2. R3 中景建筑立面解积木化（仅用合法 PBR 键 walnut / ashlar / marble）：
 *    - 为双哥特彩绘花窗与中央纹章挂毯神龛加装斜角哥特窗肋/尖拱（H.createExtrudedGothicArch）；
 *    - 精修二楼木回廊雕花护栏面板、曲线牛腿托架、穹顶拱梁托饰与书架顶冠线脚；
 *    - 为西侧石壁炉增建雪瓷大理石哥特壁炉拱框、齿饰线脚与黄铜护火栏；
 *    - 为东西两侧实体出口门廊补充斜角哥特拱套。
 * 3. R4 地坪与扎根接触光影：
 *    - 长毯黄铜压毯杆、书案/中央地毯铜压角与星盘圆毯外缘黄铜刻度嵌环；
 *    - 为全部书架、立柱、书案、天球仪、阅览台、壁炉、盆栽、烛台、书堆与前景拱柱铺设 H.createContactShadowDecal。
 * 4. 零新增 PointLight、零每帧 GC、全量 tracker 托管释放。
 */

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'study_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16.0,
    maxX: 16.0,
    minZ: -2.2,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5），稳坐于 z<=8.05 地板之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.65, 4.25);

  // 安全克隆共享 PBR 贴图，绝不污染 worldTex 共享缓存
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const walnutWoodRaw = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark') : null;
  const walnutWoodTex = walnutWoodRaw && walnutWoodRaw.map ? walnutWoodRaw.map : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  // ===========================================================================
  // 共享 PBR 微浮雕材质库（全由 tracker 统一托管释放）
  // ===========================================================================
  const mats = {
    carvedWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x563520,
      ...(walnutWoodTex ? { map: cloneRepeatMap(walnutWoodTex, 2, 4) } : {}),
      bumpMap: cloneRepeatMap(walnutBump, 2, 4) || walnutBump,
      bumpScale: 0.03,
      roughnessMap: cloneRepeatMap(walnutRough, 2, 4) || walnutRough,
      roughness: 0.48,
      metalness: 0.06,
    })),
    warmWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6f462a,
      ...(walnutWoodTex ? { map: cloneRepeatMap(walnutWoodTex, 2, 3) } : {}),
      bumpMap: cloneRepeatMap(walnutBump, 2, 3) || walnutBump,
      bumpScale: 0.025,
      roughnessMap: cloneRepeatMap(walnutRough, 2, 3) || walnutRough,
      roughness: 0.44,
      metalness: 0.06,
    })),
    recessWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2e1b,
      ...(walnutWoodTex ? { map: cloneRepeatMap(walnutWoodTex, 2, 3) } : {}),
      bumpMap: cloneRepeatMap(walnutBump, 2, 3) || walnutBump,
      bumpScale: 0.026,
      roughnessMap: cloneRepeatMap(walnutRough, 2, 3) || walnutRough,
      roughness: 0.52,
      metalness: 0.05,
    })),
    friezeWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b2214,
      ...(walnutWoodTex ? { map: cloneRepeatMap(walnutWoodTex, 12, 1) } : {}),
      bumpMap: cloneRepeatMap(walnutBump, 14, 1),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(walnutRough, 14, 1),
      roughness: 0.54,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4dfee,
      bumpMap: ashlarBump,
      bumpScale: 0.034,
      roughnessMap: ashlarRough,
      roughness: 0.58,
      metalness: 0.07,
    })),
    snowMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf3fb,
      bumpMap: marbleBump,
      bumpScale: 0.024,
      roughnessMap: marbleRough,
      roughness: 0.3,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe5f2,
      bumpMap: marbleBump,
      bumpScale: 0.028,
      roughnessMap: marbleRough,
      roughness: 0.38,
      metalness: 0.06,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcb45c,
      roughness: 0.26,
      metalness: 0.88,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f6934,
      roughness: 0.36,
      metalness: 0.84,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedd288,
      roughness: 0.22,
      metalness: 0.9,
    })),
  };

  // 垂坠织物动画队列
  const swayingFabrics = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  // 接触阴影快捷放置器
  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101828 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // ===========================================================================
  // 1. R2 前景电影级框景：外推至 ±9.05m 的三跨纤雅哥特簇柱门廊 + 挑檐暗槽落地丝绒帷幕
  //    中央主跨净宽 17.58m（内缘 ±8.79m），完整释放西侧雕花石壁炉、茶歇角与东翼烛台视野！
  // ===========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'study_near_foreground_portal';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -12.95, width: 7.28 },
    { x: 0.0, width: 17.58 },
    { x: 12.95, width: 7.28 },
  ];

  // 为前景拱门覆上温润深胡桃木纹 PBR 材质（替换默认光滑石材贴图）
  const applyWalnutGrainToArch = (archObj) => {
    if (!archObj) return;
    archObj.traverse((child) => {
      if (child.isMesh && child.material && child.material === archObj.stoneMat) {
        child.material = mats.carvedWalnut;
      }
    });
  };

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 9.25,
      frameWidth: 0.26,
      depth: 0.48,
      springRatio: 0.64,
      color: 0x563520,
      accentColor: 0xe5c16b,
      tracery: false,
      pillarBases: false,
      withShadow: true,
    });
    applyWalnutGrainToArch(arch);
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 外推纤雅哥特簇柱（±9.05，宽度收细至 0.52m，阶梯斜角雪瓷柱础 + 附柱簇 + 完整柱脚木饰线框）
  const coupledPierXs = [-9.05, 9.05];
  const pierCoreGeo = tracker.geo(new THREE.BoxGeometry(0.52, 5.44, 0.54));
  const pierColonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 5.38, 10));
  const pierBaseMarbleLowGeo = tracker.geo(new THREE.BoxGeometry(0.86, 0.14, 0.82));
  const pierBaseChamferGeo = tracker.geo(new THREE.CylinderGeometry(0.49, 0.59, 0.10, 4));
  const pierBaseMarbleTopGeo = tracker.geo(new THREE.BoxGeometry(0.70, 0.10, 0.68));
  const pierBaseWalnutGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.18, 0.60));
  const pierBaseGoldGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.04, 0.64));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.22, 0.72));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(0.82, 0.055, 0.76));
  const pierCrestGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  const pierChamferBeadGeo = tracker.geo(new THREE.BoxGeometry(0.022, 5.28, 0.022));
  const pierPanelStileGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 1.88, 8));
  const pierPanelFootGeo = tracker.geo(new THREE.BoxGeometry(0.048, 0.05, 0.036));
  const pierPanelMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.046, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const pg = new THREE.Group();
    pg.position.set(px, 0, frontArchZ);

    const core = new THREE.Mesh(pierCoreGeo, mats.carvedWalnut);
    core.position.y = 3.24;
    core.castShadow = true;
    core.receiveShadow = true;

    // 阶梯斜角线脚雪瓷大理石柱础（底台 + 45° 倒角斜坡 + 顶阶 + 胡桃木过渡座 + 鎏金束腰）
    const baseMarbleLow = new THREE.Mesh(pierBaseMarbleLowGeo, mats.marblePlinth);
    baseMarbleLow.position.y = 0.07;
    const baseChamfer = new THREE.Mesh(pierBaseChamferGeo, mats.snowMarble);
    baseChamfer.rotation.y = Math.PI * 0.25;
    baseChamfer.scale.set(1.02, 1.0, 0.98);
    baseChamfer.position.y = 0.19;
    const baseMarbleTop = new THREE.Mesh(pierBaseMarbleTopGeo, mats.snowMarble);
    baseMarbleTop.position.y = 0.29;
    const baseWalnut = new THREE.Mesh(pierBaseWalnutGeo, mats.warmWalnut);
    baseWalnut.position.y = 0.43;
    const baseGold = new THREE.Mesh(pierBaseGoldGeo, mats.gildedBrass);
    baseGold.position.y = 0.54;

    // 顶部雕花檐口柱头与鎏金星纹徽记
    const cap = new THREE.Mesh(pierCapGeo, mats.warmWalnut);
    cap.position.y = 5.96;
    const goldBand = new THREE.Mesh(pierGoldGeo, mats.champagneGold);
    goldBand.position.y = 6.10;
    const capSubGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.04, 0.66)), mats.gildedBrass);
    capSubGold.position.y = 5.80;
    const crest = new THREE.Mesh(pierCrestGeo, mats.champagneGold);
    crest.position.set(0, 7.65, 0.30);
    crest.scale.set(0.85, 1.32, 0.45);
    pg.add(core, baseMarbleLow, baseChamfer, baseMarbleTop, baseWalnut, baseGold, cap, goldBand, capSubGold, crest);

    // 四角哥特木雕附柱簇 + 细金倒角棱条
    [[-0.25, 0.25], [0.25, 0.25], [-0.25, -0.25], [0.25, -0.25]].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(pierColonnetteGeo, mats.warmWalnut);
      col.position.set(cx, 3.24, cz);
      const bead = new THREE.Mesh(pierChamferBeadGeo, mats.gildedBrass);
      bead.position.set(cx * 1.12, 3.24, cz * 1.12);
      pg.add(col, bead);
    });

    // 正面（+Z）与内拱侧（±X）暖胡桃木双层凹凸框 + 完整带柱脚雕花木饰线（零孤立悬空半圆）
    [
      { cy: 1.88, h: 2.02 },
      { cy: 4.44, h: 2.04 },
    ].forEach((panel) => {
      const fTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, panel.h, 0.04)), mats.warmWalnut);
      fTrim.position.set(0, panel.cy, 0.28);
      const fGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, panel.h - 0.12, 0.046)), mats.gildedBrass);
      fGold.position.set(0, panel.cy, 0.285);
      const fRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, panel.h - 0.20, 0.036)), mats.recessWalnut);
      fRecess.position.set(0, panel.cy, 0.292);
      // 完整左右带柱脚垂向木饰柱 + 中央菱形鎏金雕花纽
      const med = new THREE.Mesh(pierPanelMedallionGeo, mats.gildedBrass);
      med.scale.set(0.85, 1.35, 0.35);
      med.position.set(0, panel.cy, 0.312);
      pg.add(fTrim, fGold, fRecess, med);
      [-0.105, 0.105].forEach((sx) => {
        const stile = new THREE.Mesh(pierPanelStileGeo, mats.warmWalnut);
        stile.scale.set(1, (panel.h - 0.26) / 1.88, 1);
        stile.position.set(sx, panel.cy, 0.308);
        const foot = new THREE.Mesh(pierPanelFootGeo, mats.warmWalnut);
        foot.position.set(sx, panel.cy - panel.h * 0.5 + 0.125, 0.308);
        const capMini = new THREE.Mesh(pierPanelFootGeo, mats.gildedBrass);
        capMini.position.set(sx, panel.cy + panel.h * 0.5 - 0.125, 0.308);
        pg.add(stile, foot, capMini);
      });

      const innerSign = px < 0 ? 1 : -1;
      const sTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.038, panel.h, 0.36)), mats.warmWalnut);
      sTrim.position.set(innerSign * 0.272, panel.cy, 0);
      const sGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, panel.h - 0.14, 0.28)), mats.gildedBrass);
      sGold.position.set(innerSign * 0.278, panel.cy, 0);
      const sRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, panel.h - 0.22, 0.22)), mats.recessWalnut);
      sRecess.position.set(innerSign * 0.284, panel.cy, 0);
      pg.add(sTrim, sGold, sRecess);
    });

    // 中腰横向鎏金分格饰带
    const midBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.12, 0.64)), mats.warmWalnut);
    midBand.position.y = 3.16;
    const midGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.036, 0.68)), mats.champagneGold);
    midGold.position.y = 3.16;
    pg.add(midBand, midGold);

    fgGroup.add(pg);
  }

  // 前景顶部连续雕花橡木檐口横梁与挑檐隐藏挂帘暗槽，严丝合缝衔接到 y=10.1 穹顶天花
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.8, 0.86, 0.68)), mats.friezeWalnut);
  fgFrieze.position.set(0, 9.65, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.9, 0.068, 0.74)), mats.champagneGold);
  fgGoldFillet.position.set(0, 9.22, frontArchZ);
  const fgCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.0, 0.18, 0.8)), mats.carvedWalnut);
  fgCrown.position.set(0, 10.04, frontArchZ);
  // 挑檐内侧隐藏挂帘暗槽挡板（令落地长帘自檐底暗槽自然垂落，零凌空杆与零悬空矛尖）
  const fgPelmetValance = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 0.22, 0.16)), mats.carvedWalnut);
  fgPelmetValance.position.set(0, 9.16, frontArchZ - 0.34);
  const fgPelmetGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 0.034, 0.18)), mats.gildedBrass);
  fgPelmetGold.position.set(0, 9.05, frontArchZ - 0.34);
  fgGroup.add(fgFrieze, fgGoldFillet, fgCrown, fgPelmetValance, fgPelmetGold);

  // 前景深皇家蓝金流苏落地长帷幕（由挑檐暗槽隐藏悬挂，withRod: false，底摆流苏顺垂轻触地板 y=0.01）
  const fgCurtainZ = frontArchZ - 0.44;
  const fgCurtains = [
    { x: -16.15, w: 0.78, side: -1, phase: 0.4 },
    { x: -9.68, w: 0.74, side: 1, phase: 1.2 },
    { x: -8.42, w: 0.72, side: -1, phase: 2.1 }, // 外推至 ±8.42，完整让出壁炉、茶歇角与东翼烛台
    { x: 8.42, w: 0.72, side: 1, phase: 3.0 },
    { x: 9.68, w: 0.74, side: -1, phase: 3.8 },
    { x: 16.15, w: 0.78, side: 1, phase: 4.6 },
  ];

  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.195, 0.017, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.20, 8));

  for (let i = 0; i < fgCurtains.length; i++) {
    const cc = fgCurtains[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 9.02,
      primaryColor: '#122f78',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.11,
      tieBack: true,
      fringe: true,
      withRod: false,
      anchor: 'center',
    });
    // 顶部 y = 4.66 + 4.51 = 9.17 精准收入挑檐暗槽；底摆 y = 0.15 + 0.145m 金流苏顺垂轻触地板 y = 0.005
    curtain.position.set(cc.x, 4.66, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.48);

    // 每幅前景落地长帘底部柔和接触阴影
    addContactShadow(cc.x, fgCurtainZ, cc.w * 1.14, 0.56, 0.44, { shape: 'oval', y: 0.01 });

    // 紧贴束腰收褶处（downT = 0.62 -> y = 9.17 - 0.62 * 9.02 = 3.58）的鎏金编织束带环
    const tieY = 3.58;
    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.06, 0.46, 1.0);
    tieRing.position.set(cc.x, tieY, fgCurtainZ + 0.045);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.21, tieY, fgCurtainZ + 0.075);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.21, tieY - 0.16, fgCurtainZ + 0.075);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  }

  // ===========================================================================
  // 2. R3 中景建筑立面解积木化：书阁尖拱、回廊雕花、壁炉雪瓷线脚
  //    （已彻底移除旧版双彩窗重复窗框 2a，由 study.js 单层哥特彩窗统一负责，零双层穿模！）
  // ===========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'study_near_midground_architecture';
  group.add(midGroup);

  // 2b. 中央维斯特利亚纹章挂毯神龛雕花胡桃木尖拱龛框（应用真实木纹柔化纵深衔接）
  const shrineArch = H.createExtrudedGothicArch(tracker, {
    width: 1.56,
    height: 4.24,
    frameWidth: 0.16,
    depth: 0.24,
    springRatio: 0.72,
    color: 0x3b2214,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  applyWalnutGrainToArch(shrineArch);
  shrineArch.position.set(0, 0.34, -5.18);
  midGroup.add(shrineArch);

  // 2c. 书墙上下层 15 组橡木书阁顶冠雕花线脚 + 鎏金藏书区铭牌（彻底打破方块书架边缘）
  const lowerShelfXs = [-14.75, -8.35, -2.3, 2.3, 8.35, 11.55, 14.75];
  const upperShelfXs = [-14.75, -11.55, -8.35, -2.3, 2.3, 8.35, 11.55, 14.75];
  const crownGeo = tracker.geo(new THREE.BoxGeometry(2.96, 0.14, 0.88));
  const crownGoldGeo = tracker.geo(new THREE.BoxGeometry(2.98, 0.038, 0.92));
  const shelfPlinthGeo = tracker.geo(new THREE.BoxGeometry(2.94, 0.14, 0.86));
  const shelfPlaqueGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.11, 0.04));

  for (let i = 0; i < lowerShelfXs.length; i++) {
    const sx = lowerShelfXs[i];
    const crown = new THREE.Mesh(crownGeo, mats.carvedWalnut);
    crown.position.set(sx, 4.44, -4.98);
    const gold = new THREE.Mesh(crownGoldGeo, mats.gildedBrass);
    gold.position.set(sx, 4.37, -4.97);
    const plinth = new THREE.Mesh(shelfPlinthGeo, mats.carvedWalnut);
    plinth.position.set(sx, 0.07, -4.98);
    const plaque = new THREE.Mesh(shelfPlaqueGeo, mats.champagneGold);
    plaque.position.set(sx, 4.44, -4.53);
    midGroup.add(crown, gold, plinth, plaque);
  }
  for (let i = 0; i < upperShelfXs.length; i++) {
    const sx = upperShelfXs[i];
    const crown = new THREE.Mesh(crownGeo, mats.carvedWalnut);
    crown.position.set(sx, 9.18, -4.98);
    const gold = new THREE.Mesh(crownGoldGeo, mats.gildedBrass);
    gold.position.set(sx, 9.1, -4.97);
    const plaque = new THREE.Mesh(shelfPlaqueGeo, mats.champagneGold);
    plaque.position.set(sx, 9.18, -4.53);
    midGroup.add(crown, gold, plaque);
  }

  // 2d. 二楼橡木回廊雕花精修：曲线卷草承托牛腿（ExtrudeGeometry）+ 护栏鎏金花饰 + 壁柱雪瓷柱础
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0, 0);
  corbelShape.lineTo(0.82, 0);
  corbelShape.lineTo(0.82, -0.14);
  corbelShape.quadraticCurveTo(0.42, -0.22, 0.24, -0.58);
  corbelShape.quadraticCurveTo(0.14, -0.78, 0, -0.86);
  corbelShape.closePath();
  const scrollCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  // 将 2D +X 朝向 +Z（从后墙向前探出托住二楼回廊）
  scrollCorbelGeo.rotateY(-Math.PI * 0.5);
  scrollCorbelGeo.translate(0.08, 0, 0);

  const pilasterXs = [-16.3, -13.15, -9.95, -6.78, -3.9, -0.82, 0.82, 3.9, 6.78, 9.95, 13.15, 16.3];
  const pilBaseGeo = tracker.geo(new THREE.BoxGeometry(0.5, 0.26, 0.58));
  const pilFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 4.2, 8));
  const railRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));

  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    // 雕花曲线承托牛腿（替换生硬斜块视觉）
    const scroll = new THREE.Mesh(scrollCorbelGeo, mats.warmWalnut);
    scroll.position.set(px, 4.48, -4.64);
    // 壁柱底层雪瓷大理石柱础 + 双道竖向半圆木肋
    const pBase = new THREE.Mesh(pilBaseGeo, mats.marblePlinth);
    pBase.position.set(px, 0.13, -4.74);
    const ribL = new THREE.Mesh(pilFluteGeo, mats.warmWalnut);
    ribL.position.set(px - 0.11, 2.38, -4.56);
    const ribR = new THREE.Mesh(pilFluteGeo, mats.warmWalnut);
    ribR.position.set(px + 0.11, 2.38, -4.56);
    // 二楼栏杆立柱鎏金菱徽
    const ros = new THREE.Mesh(railRosetteGeo, mats.champagneGold);
    ros.position.set(px, 5.2, -3.45);
    ros.scale.set(0.85, 1.25, 0.45);
    midGroup.add(scroll, pBase, ribL, ribR, ros);
  }

  // 二楼回廊檐口下沿连续木雕齿饰（InstancedMesh 高性能微浮雕，避开双花窗前栈桥）
  {
    const dentilXs = [];
    for (let dx = -16.1; dx <= 16.1; dx += 0.52) {
      if (Math.abs(Math.abs(dx) - 5.35) < 1.55) continue;
      dentilXs.push(dx);
    }
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.13, 0.15));
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.warmWalnut, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 4.42, -3.54);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 穹顶 8 道承重横梁与上檐过渡处补建曲弧雕花拱托（严格对齐壁柱，100% 避开双彩窗 ±5.35 与中央大挂钟 x=0！）
  const beamXs = [-13.15, -9.95, -6.78, -3.9, 3.9, 6.78, 9.95, 13.15];
  const archBracketGeo = tracker.geo(new THREE.TorusGeometry(0.75, 0.09, 8, 16, Math.PI * 0.5));
  for (let i = 0; i < beamXs.length; i++) {
    const bx = beamXs[i];
    const bBack = new THREE.Mesh(archBracketGeo, mats.carvedWalnut);
    bBack.rotation.y = Math.PI * 0.5;
    bBack.rotation.z = Math.PI;
    bBack.position.set(bx, 9.55, -4.95);
    const bGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.056, 0.24)), mats.champagneGold);
    bGold.position.set(bx, 9.44, -4.1);
    midGroup.add(bBack, bGold);
  }

  // 2e. 西侧雕花雪瓷石壁炉（x = -11.55, z = -4.82）雪瓷大理石线脚与黄铜护火栏精修
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(-11.55, 0, -4.82);
  midGroup.add(hearthGroup);

  // 炉口斜角雪瓷哥特拱套（高度严丝合缝贴齐实际黑色炉口，完整露出上方古典壁炉楣板与家徽浮雕）
  const hearthArch = H.createExtrudedGothicArch(tracker, {
    width: 1.48,
    height: 1.54,
    frameWidth: 0.18,
    depth: 0.20,
    springRatio: 0.66,
    color: 0xf1f5fc,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  hearthArch.position.set(0, 0.04, 0.42);
  hearthGroup.add(hearthArch);

  // 雪瓷大理石炉台底板 + 原壁炉顶台金线镶边（移除重叠 mantelMold 防双层过曝）
  const hearthSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.15, 0.08, 1.38)), mats.snowMarble);
  hearthSlab.position.set(0, 0.04, 0.28);
  hearthSlab.receiveShadow = true;
  const mantelGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.00, 0.026, 1.16)), mats.champagneGold);
  mantelGold.position.set(0, 2.228, 0.11);
  hearthGroup.add(hearthSlab, mantelGold);

  // 炉楣下齿饰雪瓷雕块
  for (let dx = -1.26; dx <= 1.27; dx += 0.28) {
    const dent = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.1, 0.12)), mats.ashlarTrim);
    dent.position.set(dx, 2.02, 0.52);
    hearthGroup.add(dent);
  }

  // 精致低矮黄铜护火围栏（优雅曲线栏杆与球顶柱）
  const fenderBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 2.25, 10)), mats.gildedBrass);
  fenderBar.rotation.z = Math.PI * 0.5;
  fenderBar.position.set(0, 0.26, 0.78);
  const fenderLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.3, 0.04, 0.06)), mats.antiqueBronze);
  fenderLow.position.set(0, 0.1, 0.78);
  hearthGroup.add(fenderBar, fenderLow);
  [-1.12, -0.56, 0.0, 0.56, 1.12].forEach((fx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.24, 8)), mats.gildedBrass);
    post.position.set(fx, 0.2, 0.78);
    const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.04, 8, 8)), mats.champagneGold);
    orb.position.set(fx, 0.34, 0.78);
    hearthGroup.add(post, orb);
  });

  // 2f. 东西两侧实体出口门廊补充斜角哥特拱套（提升东西端墙立体建筑感）
  const westDoorArch = H.createExtrudedGothicArch(tracker, {
    width: 3.16,
    height: 6.15,
    frameWidth: 0.28,
    depth: 0.32,
    springRatio: 0.76,
    color: 0x3b2214,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  westDoorArch.position.set(-16.72, 0, 0.4);
  westDoorArch.rotation.y = Math.PI * 0.5;
  midGroup.add(westDoorArch);

  const eastDoorArch = H.createExtrudedGothicArch(tracker, {
    width: 3.22,
    height: 6.35,
    frameWidth: 0.28,
    depth: 0.32,
    springRatio: 0.76,
    color: 0xe3ebf6,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  eastDoorArch.position.set(16.72, 0, 0.4);
  eastDoorArch.rotation.y = -Math.PI * 0.5;
  midGroup.add(eastDoorArch);

  // ===========================================================================
  // 3. R4 地坪修边：长毯黄铜压杆、地毯铜压角与星盘圆毯外缘铜环
  // ===========================================================================
  const trimGroup = new THREE.Group();
  trimGroup.name = 'study_near_floor_brass_trim';
  group.add(trimGroup);

  // 3a. 横向通行皇家长毯（x∈[-14.5,+14.5], z∈[+0.22,+1.62]）仅保留两翼极远端画外收边黄铜压毯杆
  const rodXs = [-14.48, 14.48];
  const rodGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 1.48, 10));
  rodGeo.rotateX(Math.PI * 0.5);
  const rodInst = new THREE.InstancedMesh(rodGeo, mats.gildedBrass, rodXs.length);
  const clampGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.02, 0.09));
  const clampInst = new THREE.InstancedMesh(clampGeo, mats.antiqueBronze, rodXs.length * 2);
  const finialGeo = tracker.geo(new THREE.SphereGeometry(0.025, 8, 8));
  const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, rodXs.length * 2);
  const dummy = new THREE.Object3D();

  let endIdx = 0;
  for (let i = 0; i < rodXs.length; i++) {
    const rx = rodXs[i];
    dummy.position.set(rx, 0.026, 0.92);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rodInst.setMatrixAt(i, dummy.matrix);

    [0.18, 1.66].forEach((ez) => {
      dummy.position.set(rx, 0.013, ez);
      dummy.updateMatrix();
      clampInst.setMatrixAt(endIdx, dummy.matrix);

      dummy.position.set(rx, 0.026, ez + (ez < 0.9 ? -0.045 : 0.045));
      dummy.updateMatrix();
      finialInst.setMatrixAt(endIdx, dummy.matrix);
      endIdx++;
    });
  }
  rodInst.instanceMatrix.needsUpdate = true;
  clampInst.instanceMatrix.needsUpdate = true;
  finialInst.instanceMatrix.needsUpdate = true;
  trimGroup.add(rodInst, clampInst, finialInst);

  // 3b. 公爵书案地毯与中央阅览台毯四角鎏金铜压角（与零重叠地毯边界 1:1 精确对齐）
  const cornerPlateGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.014, 0.24));
  const rectCarpets = [
    { cx: -6.4, cz: -2.55, hw: 2.54, hd: 1.84 },
    { cx: 0.0, cz: -2.4, hw: 1.84, hd: 1.74 },
  ];
  for (let c = 0; c < rectCarpets.length; c++) {
    const rc = rectCarpets[c];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const cp = new THREE.Mesh(cornerPlateGeo, mats.gildedBrass);
      cp.position.set(rc.cx + sx * rc.hw, 0.022, rc.cz + sz * rc.hd);
      trimGroup.add(cp);
    });
  }

  // 3c. 天球仪星盘圆毯外缘低矮黄铜星环修边（r = 2.25, z = -2.55，与长毯严格留出 0.52m 木地板净缝）
  const armRugRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.25, 0.022, 8, 56)), mats.gildedBrass);
  armRugRim.rotation.x = Math.PI * 0.5;
  armRugRim.position.set(6.2, 0.022, -2.55);
  trimGroup.add(armRugRim);

  // ===========================================================================
  // 4. R4 全面接触阴影贴片（H.createContactShadowDecal）：彻底消除全部悬浮感
  // ===========================================================================

  // 4a. 全部 7 组下层橡木书架 + 双花窗矮柜 + 12 根后墙壁柱
  for (let i = 0; i < lowerShelfXs.length; i++) {
    addContactShadow(lowerShelfXs[i], -4.64, 3.12, 1.18, 0.44, { shape: 'rect', y: 0.009 });
  }
  [-5.35, 5.35].forEach((wx) => {
    addContactShadow(wx, -4.66, 2.95, 1.12, 0.4, { shape: 'rect', y: 0.009 });
  });
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], -4.52, 0.86, 0.92, 0.42, { shape: 'rect', y: 0.01 });
  }

  // 4b. 核心家具补强贴地接触阴影：收束后的中央胡桃木阅览台、公爵书案、高背扶手椅、巴洛克天球仪、西侧壁炉、茶几与窗侧落地长帘
  addContactShadow(0.0, -2.85, 2.24, 2.24, 0.56, { shape: 'oval', y: 0.02 });
  addContactShadow(-6.4, -2.65, 3.92, 1.98, 0.56, { shape: 'rect', y: 0.021 });
  addContactShadow(-6.4, -3.55, 1.46, 1.34, 0.52, { shape: 'oval', y: 0.021 });
  addContactShadow(6.2, -2.65, 2.52, 2.52, 0.56, { shape: 'oval', y: 0.022 });
  addContactShadow(-11.55, -4.48, 3.45, 1.62, 0.52, { shape: 'rect', y: 0.011 });
  addContactShadow(-11.55, -2.75, 1.24, 1.24, 0.48, { shape: 'oval', y: 0.011 });

  // 双哥特彩窗四幅落地皇家蓝长帘底摆软影
  [-6.97, -3.73, 3.73, 6.97].forEach((cx) => {
    addContactShadow(cx, -4.58, 0.96, 0.56, 0.44, { shape: 'oval', y: 0.011 });
  });

  // 4c. 原有 4 盆落地绿植、8 堆典雅古籍书摞、2 座落地多头烛台、2 张前景木凳与东西门阶
  [
    [-15.3, -3.5, 1.32],
    [-9.62, -3.75, 1.15],
    [10.95, -3.75, 1.15],
    [15.2, -3.5, 1.32],
  ].forEach(([px, pz, sz]) => {
    addContactShadow(px, pz, sz, sz, 0.5, { shape: 'oval', y: 0.011 });
  });

  [
    [-13.6, -2.9], [-8.6, -3.4], [-3.7, -3.45], [3.8, -3.45],
    [9.75, -3.55], [12.4, -3.2], [-12.2, 3.85], [12.2, 3.85],
  ].forEach(([bx, bz]) => {
    addContactShadow(bx, bz, 0.96, 0.9, 0.5, { shape: 'oval', y: 0.011 });
  });

  [[-13.4, -2.5], [11.6, -2.65]].forEach(([cx, cz]) => {
    addContactShadow(cx, cz, 1.04, 1.04, 0.5, { shape: 'oval', y: 0.011 });
  });

  [-10.94, 10.94].forEach((fx) => {
    addContactShadow(fx, 4.15, 1.92, 1.02, 0.48, { shape: 'rect', y: 0.011, rotY: fx < 0 ? 2.8 : -2.8 });
  });

  addContactShadow(-16.45, 0.4, 1.25, 3.55, 0.44, { shape: 'rect', y: 0.011 });
  addContactShadow(16.45, 0.4, 1.25, 3.55, 0.44, { shape: 'rect', y: 0.011 });

  // 4d. 前景外推哥特簇柱接触阴影 + 长毯两侧与后墙踢脚线柔和咬地影带
  [-16.82, -9.05, 9.05, 16.82].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.16, 1.06, 0.54, { shape: 'rect', y: 0.011 });
  });

  for (let i = 0; i < 5; i++) {
    const segX = -11.6 + i * 5.8;
    addContactShadow(segX, 0.16, 6.1, 0.32, 0.30, { shape: 'rect', y: 0.008 });
    addContactShadow(segX, 1.68, 6.1, 0.32, 0.30, { shape: 'rect', y: 0.008 });
    addContactShadow(segX, -5.18, 6.4, 0.42, 0.3, { shape: 'rect', y: 0.008 });
  }

  // 4e. 希尔维亚双靴底扎实贴地接触阴影（紧收双靴核心压实 0x04050a + 柔和短半影，实时贴合出生点与行走坐标）
  const playerFootShadowGroup = new THREE.Group();
  playerFootShadowGroup.name = 'study_player_contact_shadow';
  const pfCore = H.createContactShadowDecal(tracker, {
    w: 0.56,
    d: 0.26,
    opacity: 0.76,
    y: 0.028,
    shape: 'oval',
    color: 0x04050a,
  });
  pfCore.renderOrder = 3;
  const pfSoft = H.createContactShadowDecal(tracker, {
    w: 0.96,
    d: 0.48,
    opacity: 0.34,
    y: 0.026,
    shape: 'oval',
    color: 0x090c16,
  });
  pfSoft.renderOrder = 3;
  playerFootShadowGroup.add(pfSoft, pfCore);
  playerFootShadowGroup.position.set(-0.90, 0, 1.35);
  group.add(playerFootShadowGroup);

  // ===========================================================================
  // 5. 零 GC 实时帧更新：室内气流轻拂前景丝绒帷幕 + 同步希尔维亚双脚接触阴影
  // ===========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    if (env) {
      const px = typeof env.playerX === 'number' ? env.playerX : -0.90;
      const pz = typeof env.playerZ === 'number' ? env.playerZ : 1.35;
      playerFootShadowGroup.position.x = px;
      playerFootShadowGroup.position.z = pz;
    }

    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.34;
    const n = swayingFabrics.length;
    if (n === 0) return;

    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < n; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }
    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
