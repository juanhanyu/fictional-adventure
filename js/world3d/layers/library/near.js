/**
 * js/world3d/layers/library/near.js
 * 圣阿斯拉 · 星穹藏书图书馆（library）近景框景、中景立面解积木化与地坪扎根层
 *
 * 严格零外部模块引入：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R2 + R3 + R4 + R6 垂旗 + 实机纠偏）：
 * 1. R2 电影级前景宽跨胡桃木凹槽壁柱拱框（z = 4.55 > walkBounds.maxZ + 0.5）：
 *    - 5 跨高挑斜角哥特胡桃木拱框（H.createExtrudedGothicArch），中央主跨扩宽至 ±9.80m（净宽 19.08m、高 11.4m），
 *      彻底敞开右翼禁书展柜、推书车与螺旋铁梯视野；
 *    - 4 组精雕凹槽胡桃木壁柱 + 护墙线脚面板 + 无缝大理石阶梯台座 + 深蓝/酒红金边帷幕与贴合丝绸流苏束带。
 * 2. R3 中景书塔立面解积木化：
 *    - 4 扇三层哥特高窗增补斜角尖拱石框与四叶草窗肋，玫瑰窗增补 12 瓣辐射石肋与星芒铜钉；
 *    - 二、三层挑出回廊增设胡桃木齿饰檐口与 7 根巨柱 PBR marble/plaster 整石线脚；
 *    - 沿一、二层通天书墙增设连续黄铜滑轨圆管、墙托支架与 3 架滑动书梯铸铁滚轮盒；
 *    - 垂挂 8 面圣阿斯拉学院四系学派长垂挂旗（H.createDrapedFabricBanner），均由锻铁壁托/拱肋抱箍与双黄铜吊链实体悬挂；
 *    - 可逆替换纪念林花木小门上 8 颗粗糙二十面体绿球为高精垂挂常春藤（H.createLayeredFoliageCluster, ivy）。
 * 3. R4 全员接触阴影扎根：
 *    - 为全部书架、螺旋铁梯、阅读长桌与阅览椅、双人据点桌、目录仪、展柜、借阅台、天球仪、巨柱、食堂门廊与前景壁柱精铺接触阴影。
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'library_layer_near';

  const restorers = [];
  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -22,
    maxX: 22,
    minZ: -2.8,
    maxZ: 3.0,
  };
  // 严格位于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.5），且在 props(7.11)/near(9.48) 机位前留足纵深
  const frontArchZ = Math.max((walkBounds.maxZ || 3.0) + 1.55, 4.55);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  function safeTex(fn) {
    try { return fn() || null; } catch (_) { return null; }
  }

  const plasterNormal = safeTex(() => worldTex && worldTex.normals && worldTex.normals.plaster);
  const plasterBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.plaster);
  const plasterRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.plaster);
  const marbleNormal = safeTex(() => worldTex && worldTex.normals && worldTex.normals.marble);
  const marbleBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.marble);
  const marbleRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble);
  const walnutNormal = safeTex(() => worldTex && worldTex.normals && worldTex.normals.walnut);
  const walnutBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.walnut);
  const walnutRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.walnut);
  const ironBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const ironRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const darkWoodMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && worldTex.woodPlanks('dark').map);

  function makeStoneSurface(kind = 'plaster', rx = 1, ry = 1, ns = 0.32, bumpScale = 0.018) {
    const isMarble = kind === 'marble';
    const baseN = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const baseB = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const baseR = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    const tiled = rx !== 1 || ry !== 1;
    const nMap = baseN ? (tiled ? cloneRepeatMap(baseN, rx, ry) : baseN) : null;
    const bMap = !nMap && baseB ? (tiled ? cloneRepeatMap(baseB, rx, ry) : baseB) : null;
    const rMap = baseR ? (tiled ? cloneRepeatMap(baseR, rx, ry) : baseR) : null;
    const out = {};
    if (nMap) {
      out.normalMap = nMap;
      out.normalScale = new THREE.Vector2(ns, ns);
    } else if (bMap) {
      out.bumpMap = bMap;
      out.bumpScale = bumpScale;
    }
    if (rMap) out.roughnessMap = rMap;
    return out;
  }

  function refineArchMaterial(arch, kind = 'plaster') {
    if (!arch || !arch.stoneMat) return arch;
    const sm = arch.stoneMat;
    if (kind === 'walnut') {
      if (walnutNormal) {
        sm.normalMap = walnutNormal;
        sm.normalScale = new THREE.Vector2(0.36, 0.36);
        sm.bumpMap = null;
        sm.bumpScale = 0;
      } else {
        sm.normalMap = null;
        sm.bumpMap = walnutBump || null;
        sm.bumpScale = 0.022;
      }
      sm.roughnessMap = walnutRough || null;
      sm.roughness = 0.56;
      sm.metalness = 0.08;
      sm.needsUpdate = true;
      return arch;
    }
    const isMarble = kind === 'marble';
    const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    if (nMap) {
      sm.normalMap = nMap;
      sm.normalScale = new THREE.Vector2(isMarble ? 0.26 : 0.32, isMarble ? 0.26 : 0.32);
      sm.bumpMap = null;
      sm.bumpScale = 0;
    } else {
      sm.normalMap = null;
      sm.bumpMap = bMap || null;
      sm.bumpScale = 0.016;
    }
    sm.roughnessMap = rMap || null;
    sm.roughness = isMarble ? 0.64 : 0.74;
    sm.needsUpdate = true;
    return arch;
  }

  // =========================================================================
  // 共享 PBR 纯净整石、雪瓷大理石与雕花胡桃木材质库（全由 tracker 统一释放）
  // =========================================================================
  const mats = {
    walnutCarved: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x52321e,
      map: cloneRepeatMap(darkWoodMap, 2, 4),
      bumpMap: walnutBump,
      bumpScale: 0.026,
      roughnessMap: walnutRough,
      roughness: 0.52,
      metalness: 0.08,
    })),
    walnutDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x382113,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughnessMap: walnutRough,
      roughness: 0.56,
      metalness: 0.08,
    })),
    carvedStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbeb3a2,
      ...makeStoneSurface('plaster', 1, 4, 0.34, 0.018),
      roughness: 0.78,
      metalness: 0.05,
    })),
    carvedWarmTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb5a996,
      ...makeStoneSurface('plaster', 1, 1, 0.36, 0.020),
      roughness: 0.76,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd2c9b8,
      ...makeStoneSurface('marble', 1, 1, 0.28, 0.016),
      roughness: 0.44,
      metalness: 0.06,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4ac54,
      roughness: 0.28,
      metalness: 0.88,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3c679,
      roughness: 0.25,
      metalness: 0.9,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7c5b2d,
      roughness: 0.38,
      metalness: 0.84,
    })),
    castIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x202736,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.44,
      metalness: 0.86,
    })),
    silkCordGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc9a353,
      roughness: 0.72,
      metalness: 0.22,
    })),
  };

  const swayingFabrics = [];
  const swayingFoliage = [];

  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101522 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 电影级前景宽跨胡桃木凹槽壁柱拱框（中央主跨扩宽至 ±9.8，彻底敞开右翼禁书展柜/推书车/螺旋梯视野）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'library_near_foreground_pilaster_arcade';
  group.add(fgGroup);

  // 5 跨高挑斜角胡桃木哥特拱框：中央主跨净宽 19.08m（柱心 ±9.80m），拱顶高 11.4m，优雅框边不挡主体
  const frontArchSpecs = [
    { x: -23.4, width: 5.48 },
    { x: -15.1, width: 10.08 },
    { x: 0.0, width: 19.08 },
    { x: 15.1, width: 10.08 },
    { x: 23.4, width: 5.48 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = refineArchMaterial(H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 11.4,
      frameWidth: 0.52,
      depth: 0.62,
      springRatio: 0.68,
      color: 0x563520,
      accentColor: 0xdeb860,
      tracery: false,
      pillarBases: false,
      withShadow: false,
    }), 'walnut');
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 前景顶部轻巧镂空雕花胡桃木金线眉梁（置于 y = 11.54，不封顶墙，保证仰视星穹穹顶通透）
  const fgTopBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(54.0, 0.34, 0.72)),
    mats.walnutCarved
  );
  fgTopBeam.position.set(0, 11.54, frontArchZ);
  const fgGoldLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(54.1, 0.075, 0.78)),
    mats.champagneGold
  );
  fgGoldLine.position.set(0, 11.36, frontArchZ);
  fgGroup.add(fgTopBeam, fgGoldLine);

  // 4 组精雕凹槽胡桃木壁柱 + 护墙线脚面板（无缝包裹拱脚入台座，彻底消灭积木假书与穿模黑缝）
  const coupledPierXs = [-20.4, -9.8, 9.8, 20.4];
  const pierSubPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.30, 0.16, 0.90));
  const pierUpperPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.30, 0.80));
  const pierPlinthCollarGeo = tracker.geo(new THREE.BoxGeometry(1.20, 0.055, 0.84));
  const pierDadoBodyGeo = tracker.geo(new THREE.BoxGeometry(1.06, 1.72, 0.74));
  const pierDadoFrameGeo = tracker.geo(new THREE.BoxGeometry(0.84, 1.38, 0.78));
  const pierDadoInsetGeo = tracker.geo(new THREE.BoxGeometry(0.68, 1.22, 0.805));
  const pierDadoRailGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.12, 0.84));
  const pierShaftCoreGeo = tracker.geo(new THREE.BoxGeometry(1.02, 5.28, 0.72));
  const pierFluteColGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.056, 5.18, 10));
  const pierAstragalGeo = tracker.geo(new THREE.BoxGeometry(1.14, 0.08, 0.82));
  const pierCapTier1Geo = tracker.geo(new THREE.BoxGeometry(1.18, 0.16, 0.84));
  const pierCapTier2Geo = tracker.geo(new THREE.BoxGeometry(1.30, 0.22, 0.90));
  const pierGoldFilletGeo = tracker.geo(new THREE.BoxGeometry(1.32, 0.055, 0.93));
  const pierRosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16));
  pierRosetteGeo.rotateX(Math.PI * 0.5);
  const cornerStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));

  const dummy = new THREE.Object3D();

  for (let p = 0; p < coupledPierXs.length; p++) {
    const px = coupledPierXs[p];

    // 阶梯大理石基座无缝严实包裹拱柱底端（零黑缝穿模）
    const subPlinth = new THREE.Mesh(pierSubPlinthGeo, mats.marblePlinth);
    subPlinth.position.set(px, 0.08, frontArchZ);
    const upperPlinth = new THREE.Mesh(pierUpperPlinthGeo, mats.marblePlinth);
    upperPlinth.position.set(px, 0.31, frontArchZ);
    const plinthCollar = new THREE.Mesh(pierPlinthCollarGeo, mats.antiqueGold);
    plinthCollar.position.set(px, 0.48, frontArchZ);

    // 下段雕花胡桃木护墙线脚面板（Wainscoting Dado）
    const dadoBody = new THREE.Mesh(pierDadoBodyGeo, mats.walnutCarved);
    dadoBody.position.set(px, 1.36, frontArchZ);
    const dadoFrame = new THREE.Mesh(pierDadoFrameGeo, mats.antiqueBronze);
    dadoFrame.position.set(px, 1.36, frontArchZ);
    const dadoInset = new THREE.Mesh(pierDadoInsetGeo, mats.walnutDeep);
    dadoInset.position.set(px, 1.36, frontArchZ);
    const dadoRail = new THREE.Mesh(pierDadoRailGeo, mats.walnutCarved);
    dadoRail.position.set(px, 2.24, frontArchZ);

    // 中上段竖向细槽壁柱（4 根半圆柱附壁线脚 × 前后双面）
    const shaftCore = new THREE.Mesh(pierShaftCoreGeo, mats.walnutCarved);
    shaftCore.position.set(px, 4.92, frontArchZ);
    const midBand = new THREE.Mesh(pierAstragalGeo, mats.champagneGold);
    midBand.position.set(px, 4.92, frontArchZ);
    const rosF = new THREE.Mesh(pierRosetteGeo, mats.antiqueGold);
    rosF.position.set(px, 4.92, frontArchZ + 0.41);
    const rosB = new THREE.Mesh(pierRosetteGeo, mats.antiqueGold);
    rosB.position.set(px, 4.92, frontArchZ - 0.41);

    for (const fz of [-0.36, 0.36]) {
      for (const fx of [-0.36, -0.12, 0.12, 0.36]) {
        const flute = new THREE.Mesh(pierFluteColGeo, mats.walnutDeep);
        flute.position.set(px + fx, 4.92, frontArchZ + fz);
        fgGroup.add(flute);
      }
    }

    // 精雕阶梯柱头无缝承托拱券起券线
    const cap1 = new THREE.Mesh(pierCapTier1Geo, mats.walnutDeep);
    cap1.position.set(px, 7.62, frontArchZ);
    const cap2 = new THREE.Mesh(pierCapTier2Geo, mats.walnutCarved);
    cap2.position.set(px, 7.80, frontArchZ);
    const capGold = new THREE.Mesh(pierGoldFilletGeo, mats.champagneGold);
    capGold.position.set(px, 7.93, frontArchZ);

    // 拱肩复古暗金星饰
    const starF = new THREE.Mesh(cornerStarGeo, mats.champagneGold);
    starF.position.set(px, 9.68, frontArchZ + 0.40);
    starF.scale.set(0.82, 1.32, 0.32);
    const starB = new THREE.Mesh(cornerStarGeo, mats.antiqueGold);
    starB.position.set(px, 9.68, frontArchZ - 0.40);
    starB.scale.set(0.82, 1.32, 0.32);

    fgGroup.add(
      subPlinth, upperPlinth, plinthCollar,
      dadoBody, dadoFrame, dadoInset, dadoRail,
      shaftCore, midBand, rosF, rosB,
      cap1, cap2, capGold, starF, starB
    );
  }

  // 前景柔和垂褶天鹅绒帷幕（紧贴外移后的 ±9.8 / ±20.4 壁柱内侧，配贴合束腰丝绸流苏束带，彻底删除悬浮铜呼啦圈）
  const fgCurtainZ = frontArchZ - 0.50;
  const fgCurtainConfigs = [
    { x: -21.14, pierX: -20.4, primary: '#681a2c', side: 1, phase: 0.3 },
    { x: -19.66, pierX: -20.4, primary: '#15337a', side: -1, phase: 1.0 },
    { x: -10.54, pierX: -9.8, primary: '#681a2c', side: 1, phase: 1.8 },
    { x: -9.04, pierX: -9.8, primary: '#15337a', side: -1, phase: 2.5 },
    { x: 9.04, pierX: 9.8, primary: '#15337a', side: 1, phase: 3.2 },
    { x: 10.54, pierX: 9.8, primary: '#681a2c', side: -1, phase: 3.9 },
    { x: 19.66, pierX: 20.4, primary: '#15337a', side: 1, phase: 4.6 },
    { x: 21.14, pierX: 20.4, primary: '#681a2c', side: -1, phase: 5.3 },
  ];
  const hookRosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.062, 0.05, 12));
  hookRosetteGeo.rotateZ(Math.PI * 0.5);
  const tasselBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.038, 0.02),
    new THREE.Vector2(0.032, 0.12),
    new THREE.Vector2(0.018, 0.17),
    new THREE.Vector2(0.026, 0.21),
    new THREE.Vector2(0.012, 0.24),
  ], 10));
  const tasselCordGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6));

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.92,
      height: 7.22,
      primaryColor: cc.primary,
      accentColor: '#e2be68',
      emblem: 'none',
      pleats: 7,
      foldDepth: 0.11,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 3.66, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.55);

    // 贴合束腰的丝绸双股束带：紧绕收腰褶皱并实体锚定于壁柱黄铜挂钩（零悬空呼啦圈）
    const waistY = 2.78;
    const hookX = cc.pierX - cc.side * 0.52;
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hookX, waistY + 0.05, fgCurtainZ + 0.04),
      new THREE.Vector3(cc.x - cc.side * 0.24, waistY - 0.04, fgCurtainZ + 0.14),
      new THREE.Vector3(cc.x, waistY - 0.07, fgCurtainZ + 0.17),
      new THREE.Vector3(cc.x + cc.side * 0.28, waistY - 0.02, fgCurtainZ + 0.11),
      new THREE.Vector3(cc.x + cc.side * 0.22, waistY + 0.02, fgCurtainZ - 0.08),
      new THREE.Vector3(hookX, waistY + 0.04, fgCurtainZ - 0.06),
    ]);
    const silkCord = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(cordCurve, 20, 0.017, 8, false)),
      mats.silkCordGold
    );
    const hookRosette = new THREE.Mesh(hookRosetteGeo, mats.antiqueGold);
    hookRosette.position.set(hookX, waistY + 0.05, fgCurtainZ + 0.02);

    const hangX = cc.x - cc.side * 0.27;
    const cordDrop1 = new THREE.Mesh(tasselCordGeo, mats.silkCordGold);
    cordDrop1.position.set(hangX, waistY - 0.14, fgCurtainZ + 0.13);
    const tassel1 = new THREE.Mesh(tasselBellGeo, mats.silkCordGold);
    tassel1.position.set(hangX, waistY - 0.44, fgCurtainZ + 0.13);
    const cordDrop2 = new THREE.Mesh(tasselCordGeo, mats.silkCordGold);
    cordDrop2.position.set(hangX + cc.side * 0.05, waistY - 0.20, fgCurtainZ + 0.11);
    const tassel2 = new THREE.Mesh(tasselBellGeo, mats.antiqueGold);
    tassel2.scale.setScalar(0.86);
    tassel2.position.set(hangX + cc.side * 0.05, waistY - 0.48, fgCurtainZ + 0.11);

    fgGroup.add(silkCord, hookRosette, cordDrop1, tassel1, cordDrop2, tassel2);
  }

  // 主跨与中跨拱肩高处斜垂金边帷幔（贴合扩宽后的拱肩，绝不挡中央视野与高窗）
  [-15.1, 0.0, 15.1].forEach((bayX, bi) => {
    const halfOff = bi === 1 ? 8.15 : 3.95;
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 1.65,
        height: 0.74,
        primaryColor: bi === 1 ? '#15337a' : '#681a2c',
        accentColor: '#e2be68',
        emblem: 'none',
        pleats: 5,
        foldDepth: 0.07,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(bayX + side * halfOff, 9.18, frontArchZ - 0.46);
      swag.rotation.z = side * 0.38;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.5 + (side > 0 ? 0.6 : 0), 0.28);
    });
  });

  // =========================================================================
  // 2. R3 中景书塔立面解积木化：高窗尖拱肋 / 玫瑰窗辐射肋 / 回廊齿饰 / 滚轮书梯滑轨 / 束柱线脚
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'library_near_midground_architecture';
  group.add(midGroup);

  // 2a. 4 扇三层哥特高窗增补真 3D 斜角尖拱石框、四叶草窗肋与雕花石窗台
  const highWinXs = [-17.6, -10.3, 10.3, 17.6];
  for (let i = 0; i < highWinXs.length; i++) {
    const wx = highWinXs[i];
    const wArch = refineArchMaterial(H.createExtrudedGothicArch(tracker, {
      width: 2.38,
      height: 5.48,
      frameWidth: 0.2,
      depth: 0.22,
      springRatio: 0.76,
      color: 0xd9cfc0,
      accentColor: 0xe3bd64,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    }), 'plaster');
    wArch.position.set(wx, 9.84, -13.74);
    const sill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.15, 0.14, 0.44)),
      mats.marblePlinth
    );
    sill.position.set(wx, 9.74, -13.72);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.22, 0.04, 0.48)),
      mats.champagneGold
    );
    sillGold.position.set(wx, 9.66, -13.7);
    midGroup.add(wArch, sill, sillGold);
  }

  // 2b. 中央大玫瑰窗增补 12 瓣辐射纯净整石饰肋、镀金星芒外冠与 worldTex.roseWindow('gold') 清晰对接
  {
    const roseDecor = new THREE.Group();
    roseDecor.position.set(0, 12.1, -13.8);
    const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.08, 2.86, 0.16));
    const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, mats.carvedWarmTrim);
      spoke.position.set(Math.cos(a) * 1.48, Math.sin(a) * 1.48, 0);
      spoke.rotation.z = a - Math.PI * 0.5;
      const stud = new THREE.Mesh(studGeo, mats.champagneGold);
      stud.position.set(Math.cos(a) * 3.12, Math.sin(a) * 3.12, 0.1);
      roseDecor.add(spoke, stud);
    }
    const innerGoldRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(1.12, 0.06, 8, 32)),
      mats.champagneGold
    );
    innerGoldRing.position.z = 0.08;
    const outerGoldRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(3.26, 0.07, 8, 44)),
      mats.antiqueGold
    );
    outerGoldRing.position.z = 0.06;
    roseDecor.add(innerGoldRing, outerGoldRing);

    const roseTex = safeTex(() => worldTex && typeof worldTex.roseWindow === 'function' && worldTex.roseWindow('stained_rose_cathedral_violet'));
    if (roseTex) {
      const rUd = roseTex.userData || {};
      let baseRoseDisc = null;
      if (built && built.group) {
        built.group.updateMatrixWorld(true);
        const tmpR = new THREE.Vector3();
        built.group.traverse((obj) => {
          if (baseRoseDisc || !obj || !obj.isMesh || !obj.geometry) return;
          if (obj.geometry.type !== 'CircleGeometry') return;
          obj.getWorldPosition(tmpR);
          if (Math.abs(tmpR.x) < 0.4 && Math.abs(tmpR.y - 12.1) < 0.45 && Math.abs(tmpR.z - (-13.95)) < 0.35) {
            baseRoseDisc = obj;
          }
        });
      }
      if (baseRoseDisc && baseRoseDisc.material) {
        const rm = baseRoseDisc.material;
        const prev = {
          map: rm.map,
          emissiveMap: rm.emissiveMap,
          normalMap: rm.normalMap,
          roughnessMap: rm.roughnessMap,
        };
        rm.map = roseTex;
        rm.emissiveMap = rUd.emissiveMap || roseTex;
        if (rUd.normalMap) rm.normalMap = rUd.normalMap;
        if (rUd.roughnessMap) rm.roughnessMap = rUd.roughnessMap;
        rm.needsUpdate = true;
        restorers.push(() => {
          rm.map = prev.map;
          rm.emissiveMap = prev.emissiveMap;
          rm.normalMap = prev.normalMap;
          rm.roughnessMap = prev.roughnessMap;
          rm.needsUpdate = true;
        });
      } else {
        const rosePaneMat = tracker.mat(new THREE.MeshStandardMaterial({
          map: roseTex,
          emissiveMap: rUd.emissiveMap || roseTex,
          ...(rUd.normalMap ? { normalMap: rUd.normalMap, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
          ...(rUd.roughnessMap ? { roughnessMap: rUd.roughnessMap } : {}),
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
          roughness: 0.16,
          metalness: 0.06,
          side: THREE.DoubleSide,
        }));
        const rosePane = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.92, 48)), rosePaneMat);
        rosePane.position.z = -0.18;
        roseDecor.add(rosePane);
      }
    }

    midGroup.add(roseDecor);
  }

  // 2c. 二、三层挑出回廊檐口木齿饰（已清除穿模护栏菱形与浮空断开拱眉）
  {
    const tierYs = [4.95, 9.75];
    const dentilCoords = [];

    for (let t = 0; t < tierYs.length; t++) {
      const ty = tierYs[t];
      for (let dx = -22.8; dx <= 22.8; dx += 0.56) {
        if (dx > 14.5 && dx < 19.2) continue; // 避让螺旋铁梯穿透开口
        dentilCoords.push([dx, ty - 0.25, -10.52]);
      }
    }

    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.18));
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.walnutCarved, dentilCoords.length);
    for (let i = 0; i < dentilCoords.length; i++) {
      const [x, y, z] = dentilCoords[i];
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 2d. 7 根后墙巨型束柱 PBR marble 底座台沿、两侧垂直石肋与雕花托座牛腿
  const pillarXs = [-21.8, -14.8, -7.8, 0, 7.8, 14.8, 21.8];
  const pPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.56, 0.24, 1.56));
  const pRibGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.1, 15.2, 8));
  const pShieldGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  const pCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.42, 0.92));

  for (let i = 0; i < pillarXs.length; i++) {
    const px = pillarXs[i];
    const plinth = new THREE.Mesh(pPlinthGeo, mats.marblePlinth);
    plinth.position.set(px, 0.12, -13.2);
    const ribL = new THREE.Mesh(pRibGeo, mats.carvedStone);
    ribL.position.set(px - 0.42, 8.1, -12.88);
    const ribR = new THREE.Mesh(pRibGeo, mats.carvedStone);
    ribR.position.set(px + 0.42, 8.1, -12.88);
    const corb1 = new THREE.Mesh(pCorbelGeo, mats.carvedWarmTrim);
    corb1.position.set(px, 4.72, -12.82);
    const corb2 = new THREE.Mesh(pCorbelGeo, mats.carvedWarmTrim);
    corb2.position.set(px, 9.52, -12.82);
    const shield = new THREE.Mesh(pShieldGeo, mats.champagneGold);
    shield.position.set(px, 5.05, -12.56);
    shield.scale.set(0.82, 1.32, 0.35);
    midGroup.add(plinth, ribL, ribR, corb1, corb2, shield);
  }

  // 2e. 3 架滑动书梯的连续黄铜滑轨圆管、墙托支架与铸铁滚轮盒细节
  {
    const railSegs = [
      // 一层连续黄铜滑轨（避开食堂口 x=-6.1 区间与螺旋梯 x=17.6 区间）
      { x0: -21.6, x1: -7.6, y: 4.42 },
      { x0: -4.8, x1: 14.5, y: 4.42 },
      // 二层连续黄铜滑轨（避开二层中央双联大拱窗 x∈[-4.6, 4.6] 与螺旋梯口）
      { x0: -21.6, x1: -4.8, y: 9.38 },
      { x0: 4.8, x1: 14.5, y: 9.38 },
    ];
    const bracketGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.14, 0.42));
    for (let i = 0; i < railSegs.length; i++) {
      const seg = railSegs[i];
      const len = seg.x1 - seg.x0;
      const cx = (seg.x0 + seg.x1) * 0.5;
      const barGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, len, 10));
      barGeo.rotateZ(Math.PI * 0.5);
      const bar = new THREE.Mesh(barGeo, mats.champagneGold);
      bar.position.set(cx, seg.y, -13.06);
      midGroup.add(bar);

      for (let bx = seg.x0 + 0.6; bx <= seg.x1 - 0.5; bx += 2.6) {
        const br = new THREE.Mesh(bracketGeo, mats.castIron);
        br.position.set(bx, seg.y, -13.26);
        midGroup.add(br);
      }
    }

    // 3 架书梯顶部铸铁双滑轮盒与底脚防滑滚轮组（对齐 library.js 845–847 行）
    const ladderSpecs = [
      { x: -11.4, y: 0, z: -12.85 },
      { x: 4.6, y: 0, z: -12.85 },
      { x: -4.8, y: 5.1, z: -12.85 },
    ];
    const rollerBoxGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.16, 0.16));
    const wheelGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12));
    wheelGeo.rotateZ(Math.PI * 0.5);
    const footPadGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.056, 0.07, 10));

    for (let i = 0; i < ladderSpecs.length; i++) {
      const ls = ladderSpecs[i];
      for (const ox of [-0.24, 0.24]) {
        const rBox = new THREE.Mesh(rollerBoxGeo, mats.castIron);
        rBox.position.set(ls.x + ox, ls.y + 4.35, ls.z - 0.24);
        const rWheel = new THREE.Mesh(wheelGeo, mats.champagneGold);
        rWheel.position.set(ls.x + ox, ls.y + 4.4, ls.z - 0.24);
        const fPad = new THREE.Mesh(footPadGeo, mats.antiqueBronze);
        fPad.position.set(ls.x + ox, ls.y + 0.04, ls.z + 0.36);
        midGroup.add(rBox, rWheel, fPad);
      }
    }
  }

  // =========================================================================
  // 3. R6 馆藏圣阿斯拉 GPT 纹章长垂挂旗（8 面绝不重样，严格遵循 2:3 / 1:2 比例零拉伸 + 实体锻铁壁托双铜链）
  // =========================================================================
  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  const bannerSpecs = [
    // 二层回廊外沿 4 面不重样院系长旗：横杆顶缘 topY=9.16 贴近三层底梁（y=9.52），锻铁壁托 + 双铜链实体垂挂
    { x: -14.8, topY: 9.16, z: -10.42, rotY: 0, beamY: 9.52, mountType: 'rearBeam', key: 'banner_asra_water',  w: 1.18, h: 2.36, hem: 'swallowtail', fringe: true,  phase: 0.4 },
    { x: -7.8,  topY: 9.16, z: -10.42, rotY: 0, beamY: 9.52, mountType: 'rearBeam', key: 'banner_asra_grand',  w: 1.40, h: 2.10, hem: 'straight',    fringe: true,  phase: 1.3 },
    { x: 7.8,   topY: 9.16, z: -10.42, rotY: 0, beamY: 9.52, mountType: 'rearBeam', key: 'banner_asra_ice',    w: 1.18, h: 2.36, hem: 'pointed',     fringe: true,  phase: 2.2 },
    { x: 14.8,  topY: 9.16, z: -10.42, rotY: 0, beamY: 9.52, mountType: 'rearBeam', key: 'banner_asra_dorm',   w: 1.18, h: 2.36, hem: 'straight',    fringe: false, phase: 3.1 },
    // 三层回廊外沿 2 面高悬星穹长旗：通过锻铁拱肋抱箍 + 双股黄铜悬链锚定于头顶 ±7.8 哥特主石肋（y ≈ 14.32）
    { x: -7.8,  topY: 13.72, z: -10.42, rotY: 0, beamY: 14.32, mountType: 'vaultRib', key: 'banner_asra_combat', w: 1.14, h: 2.28, hem: 'pointed',     fringe: true,  phase: 3.9 },
    { x: 7.8,   topY: 13.72, z: -10.42, rotY: 0, beamY: 14.32, mountType: 'vaultRib', key: 'banner_asra_water',  w: 1.14, h: 2.28, hem: 'swallowtail', fringe: true,  phase: 4.7 },
    // 左右挑空侧翼回廊各 1 面馆藏徽旗：锻铁侧壁托 + 双铜链锚于三层侧翼底梁（y=9.52）
    { x: -20.52, topY: 9.16, z: -2.6, rotY: Math.PI * 0.5,  beamY: 9.52, mountType: 'sideBeam', key: 'banner_asra_ice',   w: 1.18, h: 2.36, hem: 'pointed',  fringe: true, phase: 1.9 },
    { x: 20.52,  topY: 9.16, z: -2.6, rotY: -Math.PI * 0.5, beamY: 9.52, mountType: 'sideBeam', key: 'banner_asra_grand', w: 1.38, h: 2.08, hem: 'straight', fringe: true, phase: 2.8 },
  ];

  const bannerArmGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.065, 0.34));
  const bannerPlateGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.22, 0.045));
  const bannerCollarGeo = tracker.geo(new THREE.TorusGeometry(0.045, 0.011, 6, 12));
  const vaultClampGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.09, 0.14));
  const vaultSaddleGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.036, 8, 16));
  vaultSaddleGeo.rotateY(Math.PI * 0.5);

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.key,
          width: bs.w,
          height: bs.h,
          hemStyle: bs.hem,
          pleats: 3,
          foldDepth: 0.064,
          withRod: true,
          withFringe: bs.fringe,
          withBrackets: false,
          goldColor: 0xdab45c,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: '#1646a8',
          accentColor: '#e6c46d',
          emblem: 'crest',
          pleats: 3,
          foldDepth: 0.064,
          swallowtail: bs.hem === 'swallowtail',
          tieBack: false,
          fringe: bs.fringe,
          withRod: true,
          anchor: 'top',
        });
    banner.position.set(bs.x, bs.topY, bs.z);
    if (bs.rotY) banner.rotation.y = bs.rotY;
    midGroup.add(banner);
    registerFabric(banner, bs.phase, 0.56);

    // 实体悬挂五金组（随旗帜朝向与宽度精确锚定于顶部横杆与上梁之间）
    const rig = new THREE.Group();
    rig.position.set(bs.x, 0, bs.z);
    if (bs.rotY) rig.rotation.y = bs.rotY;

    const rodY = bs.topY + 0.032;
    const chainLen = Math.max(0.12, bs.beamY - rodY);
    const chainGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, chainLen, 6));
    const linkRingGeo = tracker.geo(new THREE.TorusGeometry(0.022, 0.007, 5, 10));
    const hookHalfSpan = Math.min(0.56, bs.w * 0.42);

    for (const ox of [-hookHalfSpan, hookHalfSpan]) {
      const chain = new THREE.Mesh(chainGeo, mats.champagneGold);
      chain.position.set(ox, rodY + chainLen * 0.5, 0);
      const collar = new THREE.Mesh(bannerCollarGeo, mats.antiqueGold);
      collar.rotation.y = Math.PI * 0.5;
      collar.position.set(ox, rodY, 0);
      rig.add(chain, collar);

      const links = Math.max(2, Math.floor(chainLen / 0.14));
      for (let li = 1; li < links; li++) {
        const lr = new THREE.Mesh(linkRingGeo, mats.antiqueGold);
        lr.position.set(ox, rodY + (li / links) * chainLen, 0);
        if (li % 2 === 1) lr.rotation.y = Math.PI * 0.5;
        rig.add(lr);
      }

      if (bs.mountType === 'rearBeam' || bs.mountType === 'sideBeam') {
        const arm = new THREE.Mesh(bannerArmGeo, mats.castIron);
        arm.position.set(ox, bs.beamY, -0.14);
        const plate = new THREE.Mesh(bannerPlateGeo, mats.castIron);
        plate.position.set(ox, bs.beamY + 0.06, -0.29);
        rig.add(arm, plate);
      }
    }

    if (bs.mountType === 'vaultRib') {
      const crossBar = new THREE.Mesh(vaultClampGeo, mats.castIron);
      crossBar.position.set(0, bs.beamY, 0);
      const saddle = new THREE.Mesh(vaultSaddleGeo, mats.castIron);
      saddle.position.set(0, bs.beamY + 0.04, 0);
      rig.add(crossBar, saddle);
    }

    midGroup.add(rig);
  }

  // =========================================================================
  // 3b. 实机纠偏：可逆隐藏纪念林花木小门上 8 颗粗糙二十面体绿球，替换为高精常春藤垂蔓
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      if (obj.geometry.type !== 'IcosahedronGeometry') return;
      const p = obj.geometry.parameters || {};
      if (Math.abs((p.radius || 0) - 0.15) > 0.03) return;
      obj.getWorldPosition(tmpW);
      if (tmpW.x > 21.8 && tmpW.y > 3.0 && tmpW.y < 4.5 && tmpW.z > 0.0 && tmpW.z < 2.8) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => {
          obj.visible = prev;
        });
      }
    });
  }

  // 纪念林花木小门拱顶原位高精常春藤垂蔓与微霜花饰（ivy + frostBloom 冬日雪瓷色调）
  const memVineConfigs = [
    { x: 23.02, y: 4.28, z: 0.72, rotY: -Math.PI * 0.5, style: 'ivy', w: 1.15, h: 1.65, seed: 81 },
    { x: 23.02, y: 4.28, z: 2.08, rotY: -Math.PI * 0.5, style: 'ivy', w: 1.15, h: 1.65, seed: 89 },
    { x: 22.98, y: 4.38, z: 1.4, rotY: -Math.PI * 0.5, style: 'frostBloom', w: 1.32, h: 0.85, seed: 97 },
  ];
  for (let i = 0; i < memVineConfigs.length; i++) {
    const vc = memVineConfigs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vc.style,
      width: vc.w,
      height: vc.h,
      depth: 0.34,
      layers: 5,
      swayAmp: 0.028,
      withShadow: false,
      seed: vc.seed,
    });
    vine.position.set(vc.x, vc.y, vc.z);
    vine.rotation.y = vc.rotY;
    midGroup.add(vine);
    swayingFoliage.push(vine);
  }

  // =========================================================================
  // 4. R4 全员接触阴影扎根（已彻底移除室内泥水坑微镜片与平地楼梯压毯铜杆）
  // =========================================================================

  // 后墙 7 根巨柱底座
  for (let i = 0; i < pillarXs.length; i++) {
    addContactShadow(pillarXs[i], -13.15, 2.05, 1.85, 0.46, { shape: 'rect', y: 0.009 });
  }

  // 第 1 层全部后墙通天书架底座（已移除与中央巨柱穿模的 x = 0.0 书架）
  const tier0ShelfXs = [-20.4, -17.6, -13.1, -10.3, -3.3, 3.3, 6.1, 10.3, 13.1, 20.4];
  for (let i = 0; i < tier0ShelfXs.length; i++) {
    addContactShadow(tier0ShelfXs[i], -13.45, 3.05, 1.25, 0.44, { shape: 'rect', y: 0.009 });
  }

  // 第 1 层左右侧墙通天书架底座
  [-9.8, -6.8, -4.1].forEach((sz) => {
    addContactShadow(-22.8, sz, 1.25, 3.05, 0.44, { shape: 'rect', y: 0.009 });
    addContactShadow(22.8, sz, 1.25, 3.05, 0.44, { shape: 'rect', y: 0.009 });
  });

  // 中后景 5 座独立双面书架底座
  [
    [-16.2, -7.8],
    [-16.2, -5.0],
    [11.4, -8.2],
    [-1.6, -9.8],
    [2.6, -9.8],
  ].forEach(([sx, sz]) => {
    addContactShadow(sx, sz, 3.22, 1.38, 0.48, { shape: 'rect', y: 0.009 });
  });

  // 2 架落地滑动书梯底脚阴影
  addContactShadow(-11.4, -12.55, 0.96, 0.72, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(4.6, -12.55, 0.96, 0.72, 0.36, { shape: 'oval', y: 0.009 });

  // 铸铁螺旋楼梯圆石基座与入口迎宾石阶阴影（双层叠加强化厚重扎根感）
  addContactShadow(16.8, -4.2, 5.75, 5.75, 0.48, { shape: 'oval', y: 0.009 });
  addContactShadow(16.8, -4.2, 4.95, 4.95, 0.32, { shape: 'oval', y: 0.011 });
  addContactShadow(16.8, -1.95, 2.32, 1.48, 0.42, { shape: 'rect', y: 0.009 });

  // 3 张既有阅读长桌 + 全部阅览椅接触阴影
  const readingTables = [
    { x: -12.6, z: -6.8, w: 3.9, d: 1.22, chairs: [-1.25, 0, 1.25], bothSides: true },
    { x: 4.2, z: -6.6, w: 4.3, d: 1.25, chairs: [-1.25, 0, 1.25], bothSides: true },
    { x: -3.6, z: -2.25, w: 2.95, d: 0.88, chairs: [-0.85, 0.85], bothSides: false },
  ];
  for (let i = 0; i < readingTables.length; i++) {
    const rt = readingTables[i];
    addContactShadow(rt.x, rt.z, rt.w + 0.56, rt.d + 0.56, 0.48, { shape: 'rect', y: 0.009 });
    const zSides = rt.bothSides ? [-rt.d * 0.68, rt.d * 0.68] : [-rt.d * 0.68];
    for (let c = 0; c < rt.chairs.length; c++) {
      for (let s = 0; s < zSides.length; s++) {
        addContactShadow(rt.x + rt.chairs[c], rt.z + zSides[s], 0.74, 0.72, 0.36, { shape: 'oval', y: 0.009 });
      }
    }
  }

  // 双人据点桌（-11.5, -2.6）+ 背后转角书架 + 室内黄铜落地阅读灯 + 2 把双人椅
  addContactShadow(-11.5, -2.6, 2.68, 1.62, 0.48, { shape: 'rect', y: 0.009 });
  addContactShadow(-11.5, -3.88, 2.98, 1.12, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-12.92, -3.22, 0.58, 0.58, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(-12.08, -1.94, 0.76, 0.74, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-10.92, -1.94, 0.76, 0.74, 0.38, { shape: 'oval', y: 0.009 });

  // 中央目录仪、禁书展柜、借阅钟登记台、2 座落地天球仪与重建后的食堂哥特石拱门廊
  addContactShadow(0.0, -2.85, 2.52, 2.52, 0.48, { shape: 'oval', y: 0.009 });
  addContactShadow(7.8, -2.8, 2.24, 1.72, 0.48, { shape: 'rect', y: 0.009 });
  addContactShadow(13.6, -2.65, 1.52, 1.52, 0.46, { shape: 'oval', y: 0.009 });
  addContactShadow(-3.6, -4.2, 1.05, 1.05, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(4.6, -3.9, 1.05, 1.05, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(-6.8, -6.72, 3.65, 1.65, 0.48, { shape: 'rect', y: 0.009 });

  // 前景 5 跨宽拱廊凹槽壁柱与端柱底座增强接地阴影
  [-26.4, -20.4, -9.8, 9.8, 20.4, 26.4].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.78, 1.38, 0.48, { shape: 'rect', y: 0.009 });
  });

  // 中央主长毯两侧柔和咬地影带（提升星蓝地毯贴地立体厚重感）
  for (let i = 0; i < 8; i++) {
    const segX = -19.6 + i * 5.6;
    addContactShadow(segX, -1.42, 5.9, 0.36, 0.3, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 1.92, 5.9, 0.36, 0.3, { shape: 'rect', y: 0.007 });
  }

  // 4b. 大教堂蓝紫彩玻玫瑰窗与哥特高窗投地光斑（H.createStainedGlassCaustics · cathedral_violet，elevation: 0.018）
  const stainedCaustics = [];
  if (typeof H.createStainedGlassCaustics === 'function') {
    const causticDefs = [
      { x: 0.0,   z: -0.25, w: 11.4, l: 6.4, skewX: 0.20, opacity: 0.56, winCount: 2, hasRose: true },
      { x: -13.4, z: -0.55, w: 10.2, l: 5.8, skewX: 0.26, opacity: 0.48, winCount: 2, hasRose: false },
      { x: 12.6,  z: -0.55, w: 10.2, l: 5.8, skewX: -0.26, opacity: 0.48, winCount: 2, hasRose: false },
    ];
    for (let i = 0; i < causticDefs.length; i++) {
      const cd = causticDefs[i];
      const pool = H.createStainedGlassCaustics(tracker, {
        palette: 'cathedral_violet',
        width: cd.w,
        length: cd.l,
        skewX: cd.skewX,
        opacity: cd.opacity,
        windowCount: cd.winCount,
        hasRoseCenter: cd.hasRose,
        elevation: 0.018,
      });
      pool.position.set(cd.x, 0, cd.z);
      group.add(pool);
      stainedCaustics.push(pool);
    }
  }

  // =========================================================================
  // 5. 实时帧更新（零每帧 GC）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.34;

    const fnCount = swayingFabrics.length;
    if (fnCount > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < fnCount; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    for (let i = 0; i < swayingFoliage.length; i++) {
      swayingFoliage[i].sway(elapsed, 0.35 + rawWind * 0.55);
    }

    for (let i = 0; i < stainedCaustics.length; i++) {
      stainedCaustics[i].update(elapsed, env);
    }

    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
    swayingFoliage.length = 0;
    stainedCaustics.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
