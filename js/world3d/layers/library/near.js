/**
 * js/world3d/layers/library/near.js
 * 圣阿斯拉 · 星穹藏书图书馆（library）近景框景、中景立面解积木化与地坪扎根层
 *
 * 严格零外部模块引入：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R2 + R3 + R4 + R6 垂旗 + 实机纠偏）：
 * 1. R2 电影级前景雕花胡桃木书架拱框（z = 4.55 > walkBounds.maxZ + 0.5）：
 *    - 5 跨高挑斜角哥特胡桃木拱框（H.createExtrudedGothicArch），中央主跨净宽 12.2m、高 10.6m，
 *      顶部镂空不封死，确保 hero / near / props / far 四机位中央通道与星穹视野 100% 通透；
 *    - 4 组双联书架拱柱内嵌 6 层胡桃木隔层与烫金古籍书脊剪影 + 复古暗金八芒星角饰 + 深蓝/酒红金边帷幕。
 * 2. R3 中景书塔立面解积木化：
 *    - 4 扇三层哥特高窗增补斜角尖拱石框与四叶草窗肋，玫瑰窗增补 12 瓣辐射石肋与星芒铜钉；
 *    - 二、三层挑出回廊增设胡桃木齿饰檐口、跨间拱眉木雕、铸铁护栏菱形金饰与 7 根巨柱 PBR marble/ashlar 线脚；
 *    - 沿一、二层通天书墙增设连续黄铜滑轨圆管、墙托支架与 3 架滑动书梯铸铁滚轮盒；
 *    - 垂挂 8 面圣阿斯拉学院四系学派长垂挂旗（H.createDrapedFabricBanner）；
 *    - 可逆替换纪念林花木小门上 8 颗粗糙二十面体绿球为高精垂挂常春藤（H.createLayeredFoliageCluster, ivy）。
 * 3. R4 地坪微镜与全员接触阴影扎根：
 *    - 5 处克制低透明星穹反光抛光微镜片（H.createWetPuddleMirror）+ 中央主毯 11 组精雕金铜压毯杆；
 *    - 为全部书架、螺旋铁梯、阅读长桌与阅览椅、双人据点桌、目录仪、展柜、借阅台、天球仪、巨柱与前景拱柱精铺接触阴影。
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

  const ashlarBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const ashlarRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);
  const marbleBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.marble);
  const marbleRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble);
  const walnutBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.walnut);
  const walnutRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.walnut);
  const ironBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const ironRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const darkWoodMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && worldTex.woodPlanks('dark').map);

  // =========================================================================
  // 共享 PBR 微浮雕材质库（全由 tracker 统一释放）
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
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9cfc0,
      bumpMap: ashlarBump,
      bumpScale: 0.032,
      roughnessMap: ashlarRough,
      roughness: 0.68,
      metalness: 0.06,
    })),
    ashlarWarmTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcdc1ae,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.62,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6e0d5,
      bumpMap: marbleBump,
      bumpScale: 0.022,
      roughnessMap: marbleRough,
      roughness: 0.3,
      metalness: 0.08,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9b156,
      roughness: 0.27,
      metalness: 0.88,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xebd084,
      roughness: 0.23,
      metalness: 0.9,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x805e2e,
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
    bookSpineInst: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.64,
      metalness: 0.14,
    })),
  };

  const swayingFabrics = [];
  const swayingFoliage = [];
  const floorMirrors = [];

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
  // 1. R2 电影级前景雕花胡桃木书架拱框（z = 4.55，留空中央通道与四机位视野）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'library_near_foreground_bookcase_arcade';
  group.add(fgGroup);

  // 5 跨高挑斜角胡桃木哥特拱框：中央主跨宽 12.2m（内缘 ±6.10m），拱顶高 10.6m，不遮挡 hero/near/props/far
  const frontArchSpecs = [
    { x: -22.44, width: 5.4 },
    { x: -12.92, width: 11.4 },
    { x: 0.0, width: 12.2 },
    { x: 12.92, width: 11.4 },
    { x: 22.44, width: 5.4 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 10.6,
      frameWidth: 0.56,
      depth: 0.62,
      springRatio: 0.64,
      color: 0x5c3a23,
      accentColor: 0xe3bd64,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 前景顶部轻巧镂空雕花胡桃木金线眉梁（置于 y = 10.72，不封顶墙，保证 far 仰视星穹穹顶通透）
  const fgTopBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(51.6, 0.34, 0.72)),
    mats.walnutCarved
  );
  fgTopBeam.position.set(0, 10.74, frontArchZ);
  const fgGoldLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(51.7, 0.075, 0.78)),
    mats.champagneGold
  );
  fgGoldLine.position.set(0, 10.56, frontArchZ);
  fgGroup.add(fgTopBeam, fgGoldLine);

  // 4 组双联书架柱体：嵌入式胡桃木书架隔层剪影 + 烫金古籍书脊（InstancedMesh）+ 复古暗金角饰
  const coupledPierXs = [-19.18, -6.66, 6.66, 19.18];
  const pierPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.44, 0.92));
  const pierBackingGeo = tracker.geo(new THREE.BoxGeometry(1.18, 6.18, 0.76));
  const pierSideStileGeo = tracker.geo(new THREE.BoxGeometry(0.14, 6.24, 0.84));
  const pierShelfGeo = tracker.geo(new THREE.BoxGeometry(0.96, 0.065, 0.84));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.46, 0.28, 0.92));
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.5, 0.07, 0.96));
  const cornerStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  const scrollBracketGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.56, 0.86));

  // 为 4 组双联书架柱的 6 层隔板收集烫金古籍书脊实例（每柱 6 层 × 7 册 = 42 册，共 168 册单次渲染）
  const shelfYs = [0.76, 1.66, 2.56, 3.46, 4.36, 5.26];
  const booksPerShelf = 7;
  const totalFgBooks = coupledPierXs.length * shelfYs.length * booksPerShelf;
  const fgBookGeo = tracker.geo(new THREE.BoxGeometry(0.1, 0.62, 0.24));
  const fgBookInst = new THREE.InstancedMesh(fgBookGeo, mats.bookSpineInst, totalFgBooks);
  const fgBookPalette = [0x1c3a7a, 0x6b1b2b, 0x1b4b38, 0x4b286b, 0x6c3d1e, 0x264463, 0x80351c];
  const dummy = new THREE.Object3D();
  const instCol = new THREE.Color();
  let bIdx = 0;

  for (let p = 0; p < coupledPierXs.length; p++) {
    const px = coupledPierXs[p];

    const plinth = new THREE.Mesh(pierPlinthGeo, mats.marblePlinth);
    plinth.position.set(px, 0.22, frontArchZ);
    const backing = new THREE.Mesh(pierBackingGeo, mats.walnutDeep);
    backing.position.set(px, 3.53, frontArchZ);
    const stileL = new THREE.Mesh(pierSideStileGeo, mats.walnutCarved);
    stileL.position.set(px - 0.54, 3.56, frontArchZ);
    const stileR = new THREE.Mesh(pierSideStileGeo, mats.walnutCarved);
    stileR.position.set(px + 0.54, 3.56, frontArchZ);
    const cap = new THREE.Mesh(pierCapGeo, mats.walnutCarved);
    cap.position.set(px, 6.76, frontArchZ);
    const goldBand = new THREE.Mesh(pierGoldBandGeo, mats.champagneGold);
    goldBand.position.set(px, 6.92, frontArchZ);
    const upperCorbel = new THREE.Mesh(scrollBracketGeo, mats.walnutCarved);
    upperCorbel.position.set(px, 10.16, frontArchZ);

    // 前后双面拱肩复古暗金八芒星角饰
    const starF = new THREE.Mesh(cornerStarGeo, mats.champagneGold);
    starF.position.set(px, 8.92, frontArchZ + 0.42);
    starF.scale.set(0.85, 1.38, 0.35);
    const starB = new THREE.Mesh(cornerStarGeo, mats.antiqueGold);
    starB.position.set(px, 8.92, frontArchZ - 0.42);
    starB.scale.set(0.85, 1.38, 0.35);

    fgGroup.add(plinth, backing, stileL, stileR, cap, goldBand, upperCorbel, starF, starB);

    for (let s = 0; s < shelfYs.length; s++) {
      const sy = shelfYs[s];
      const board = new THREE.Mesh(pierShelfGeo, mats.walnutCarved);
      board.position.set(px, sy, frontArchZ);
      fgGroup.add(board);

      for (let k = 0; k < booksPerShelf; k++) {
        const seedVal = (p * 43 + s * 17 + k * 7) % 13;
        const bx = px - 0.39 + k * 0.13;
        const hScale = 0.72 + (seedVal % 5) * 0.095;
        const tilt = k === booksPerShelf - 1 && (s + p) % 2 === 0 ? -0.18 : 0;
        dummy.position.set(bx, sy + 0.035 + 0.31 * hScale, frontArchZ + 0.28);
        dummy.rotation.set(0, 0, tilt);
        dummy.scale.set(0.86 + (seedVal % 3) * 0.12, hScale, 1.0);
        dummy.updateMatrix();
        fgBookInst.setMatrixAt(bIdx, dummy.matrix);
        instCol.setHex(fgBookPalette[(p + s * 2 + k) % fgBookPalette.length]);
        fgBookInst.setColorAt(bIdx, instCol);
        bIdx++;
      }
    }
  }
  fgBookInst.instanceMatrix.needsUpdate = true;
  if (fgBookInst.instanceColor) fgBookInst.instanceColor.needsUpdate = true;
  fgGroup.add(fgBookInst);

  // 前景垂坠深皇家蓝 / 复古酒红金边天鹅绒帷幕（贴于拱柱内侧，留出中央 10.7m 纯净通道）
  const fgCurtainZ = frontArchZ - 0.52; // z = 4.03，紧靠书架拱柱内缘不穿模
  const fgCurtainConfigs = [
    { x: -19.96, primary: '#681a2c', side: 1, phase: 0.3 },
    { x: -18.4, primary: '#15337a', side: -1, phase: 1.0 },
    { x: -7.46, primary: '#681a2c', side: 1, phase: 1.8 },
    { x: -5.82, primary: '#15337a', side: -1, phase: 2.5 }, // hero 左主前景帷幕（内缘 -5.35）
    { x: 5.82, primary: '#15337a', side: 1, phase: 3.2 },   // hero 右主前景帷幕（内缘 +5.35）
    { x: 7.46, primary: '#681a2c', side: -1, phase: 3.9 },
    { x: 18.4, primary: '#15337a', side: 1, phase: 4.6 },
    { x: 19.96, primary: '#681a2c', side: -1, phase: 5.3 },
  ];
  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.025, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.046, 0.24, 8));

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.94,
      height: 6.18,
      primaryColor: cc.primary,
      accentColor: '#e6c46d',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.14,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 3.55, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.65);

    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.2, 0.58, 1.0);
    tieRing.position.set(cc.x, 2.56, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.antiqueGold);
    tieBoss.position.set(cc.x - cc.side * 0.34, 2.56, fgCurtainZ + 0.06);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.34, 2.36, fgCurtainZ + 0.06);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  }

  // 主跨与中跨拱肩高处斜垂金边帷幔（点缀上角，绝不挡中央视野与高窗）
  [-12.92, 0.0, 12.92].forEach((bayX, bi) => {
    const halfOff = bi === 1 ? 4.86 : 4.52;
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 1.72,
        height: 0.78,
        primaryColor: bi === 1 ? '#15337a' : '#681a2c',
        accentColor: '#e6c46d',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.08,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(bayX + side * halfOff, 8.42, frontArchZ - 0.48);
      swag.rotation.z = side * 0.42;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.5 + (side > 0 ? 0.6 : 0), 0.32);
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
    const wArch = H.createExtrudedGothicArch(tracker, {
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
    });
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

  // 2b. 中央大玫瑰窗增补 12 瓣辐射哥特石雕饰肋与镀金星芒外冠
  {
    const roseDecor = new THREE.Group();
    roseDecor.position.set(0, 12.1, -13.8);
    const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.08, 2.86, 0.16));
    const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, mats.ashlarWarmTrim);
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
    midGroup.add(roseDecor);
  }

  // 2c. 二、三层挑出回廊解积木化：InstancedMesh 雕花木齿饰檐口 + 护栏菱形金铁花节点 + 跨间木拱眉饰
  {
    const tierYs = [4.95, 9.75];
    const dentilCoords = [];
    const diamondCoords = [];

    for (let t = 0; t < tierYs.length; t++) {
      const ty = tierYs[t];
      for (let dx = -22.8; dx <= 22.8; dx += 0.56) {
        if (dx > 14.5 && dx < 19.2) continue; // 避让螺旋铁梯穿透开口
        dentilCoords.push([dx, ty - 0.25, -10.52]);
      }
      for (let bx = -22.4; bx <= 22.4; bx += 1.56) {
        if (bx > 14.4 && bx < 19.3) continue;
        diamondCoords.push([bx, ty + 0.56, -10.64]);
      }
      // 跨间哥特胡桃木雕花拱眉（连接 7 根后墙巨柱的 6 跨回廊底部，消灭直条楼板生硬感）
      const spans = [
        [-18.3, 6.4],
        [-11.3, 6.4],
        [-3.9, 7.1],
        [3.9, 7.1],
        [11.3, 6.4],
      ];
      for (let s = 0; s < spans.length; s++) {
        const [mx, sw] = spans[s];
        const brow = new THREE.Mesh(
          tracker.geo(new THREE.TorusGeometry(sw * 0.48, 0.095, 8, 20, Math.PI)),
          mats.walnutCarved
        );
        brow.position.set(mx, ty - 0.92, -10.68);
        brow.scale.set(1.0, 0.26, 1.0);
        const browGold = new THREE.Mesh(
          tracker.geo(new THREE.TorusGeometry(sw * 0.48, 0.032, 6, 20, Math.PI)),
          mats.antiqueGold
        );
        browGold.position.set(mx, ty - 0.88, -10.6);
        browGold.scale.set(1.0, 0.26, 1.0);
        midGroup.add(brow, browGold);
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

    const diaGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
    const diaInst = new THREE.InstancedMesh(diaGeo, mats.antiqueGold, diamondCoords.length);
    for (let i = 0; i < diamondCoords.length; i++) {
      const [x, y, z] = diamondCoords[i];
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.85, 1.25, 0.35);
      dummy.updateMatrix();
      diaInst.setMatrixAt(i, dummy.matrix);
    }
    diaInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst, diaInst);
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
    const ribL = new THREE.Mesh(pRibGeo, mats.ashlarStone);
    ribL.position.set(px - 0.42, 8.1, -12.88);
    const ribR = new THREE.Mesh(pRibGeo, mats.ashlarStone);
    ribR.position.set(px + 0.42, 8.1, -12.88);
    const corb1 = new THREE.Mesh(pCorbelGeo, mats.ashlarWarmTrim);
    corb1.position.set(px, 4.72, -12.82);
    const corb2 = new THREE.Mesh(pCorbelGeo, mats.ashlarWarmTrim);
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
  // 3. R6 馆藏学派长垂挂旗（8 面，圣阿斯拉四系学派冬日雪瓷典雅配色，零突兀亮粉）
  // =========================================================================
  const bannerSpecs = [
    // 二层回廊外沿 4 面学派长旗（对称错落于柱侧，避开吊灯与大拱窗）
    { x: -14.8, y: 7.45, z: -10.42, rotY: 0, primary: '#1646a8', accent: '#e6c46d', emblem: 'crystal', phase: 0.4 },
    { x: -7.8, y: 7.45, z: -10.42, rotY: 0, primary: '#6e1c2e', accent: '#e6c46d', emblem: 'crest', phase: 1.3 },
    { x: 7.8, y: 7.45, z: -10.42, rotY: 0, primary: '#2b216b', accent: '#d8eeff', emblem: 'star', phase: 2.2 },
    { x: 14.8, y: 7.45, z: -10.42, rotY: 0, primary: '#1a5240', accent: '#e6c46d', emblem: 'crest', phase: 3.1 },
    // 三层回廊外沿 2 面中央星穹长旗（护卫玫瑰窗两翼）
    { x: -7.8, y: 12.25, z: -10.42, rotY: 0, primary: '#1646a8', accent: '#d8eeff', emblem: 'star', phase: 3.9 },
    { x: 7.8, y: 12.25, z: -10.42, rotY: 0, primary: '#1646a8', accent: '#d8eeff', emblem: 'star', phase: 4.7 },
    // 左右挑空侧翼回廊各 1 面馆藏徽旗
    { x: -20.52, y: 7.45, z: -2.6, rotY: Math.PI * 0.5, primary: '#2b216b', accent: '#e6c46d', emblem: 'crystal', phase: 1.9 },
    { x: 20.52, y: 7.45, z: -2.6, rotY: -Math.PI * 0.5, primary: '#6e1c2e', accent: '#e6c46d', emblem: 'crest', phase: 2.8 },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.92,
      height: 2.88,
      primaryColor: bs.primary,
      accentColor: bs.accent,
      emblem: bs.emblem,
      pleats: 3,
      foldDepth: 0.07,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    banner.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) banner.rotation.y = bs.rotY;
    midGroup.add(banner);
    registerFabric(banner, bs.phase, 0.58);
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
  // 4. R4 地坪星穹反光微镜片 + 中央星蓝主毯金铜压条 + 全员接触阴影扎根
  // =========================================================================

  // 4a. 5 处克制低透明抛光星穹反光微镜片（位于主地毯 z∈[-1.35, 1.85] 外侧的打蜡橡木地坪）
  const mirrorSpecs = [
    { x: -9.2, z: -1.98, rx: 1.65, rz: 0.58, color: 0x89b3e4, opacity: 0.24, seed: 12 },
    { x: -1.55, z: 2.42, rx: 1.85, rz: 0.62, color: 0x99bce8, opacity: 0.26, seed: 27 },
    { x: 2.35, z: 2.38, rx: 1.95, rz: 0.64, color: 0xc8b58a, opacity: 0.25, seed: 41 },
    { x: 9.75, z: -1.96, rx: 1.58, rz: 0.56, color: 0x8db6e6, opacity: 0.24, seed: 59 },
    { x: 6.4, z: 2.45, rx: 1.62, rz: 0.56, color: 0x94b8e4, opacity: 0.22, seed: 73 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const mirror = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: ms.color,
      opacity: ms.opacity,
      ripples: false,
      alwaysRipple: false,
      y: 0.0105,
      seed: ms.seed,
    });
    mirror.position.set(ms.x, 0, ms.z);
    group.add(mirror);
    floorMirrors.push(mirror);
  }

  // 4b. 中央星蓝主地毯（x∈[-22.25, 22.25], z=0.25, 宽 3.2m）11 组精雕低矮金铜压毯杆与车制橡果尾饰
  {
    const rodGroup = new THREE.Group();
    rodGroup.name = 'library_near_carpet_brass_rods';
    const rodXs = [-21.0, -16.8, -12.6, -8.4, -4.2, 0.0, 4.2, 8.4, 12.6, 16.8, 21.0];
    const rodGeo = tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 3.36, 10));
    rodGeo.rotateX(Math.PI * 0.5);
    const rodInst = new THREE.InstancedMesh(rodGeo, mats.antiqueGold, rodXs.length);

    const clampBaseGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.024, 0.13));
    const clampEyeGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.009, 6, 12));
    const finialProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.026, 0.015),
      new THREE.Vector2(0.036, 0.04),
      new THREE.Vector2(0.028, 0.068),
      new THREE.Vector2(0.014, 0.094),
      new THREE.Vector2(0.002, 0.11),
    ];
    const finialGeo = tracker.geo(new THREE.LatheGeometry(finialProfile, 10));

    const clampBaseInst = new THREE.InstancedMesh(clampBaseGeo, mats.antiqueBronze, rodXs.length * 2);
    const clampEyeInst = new THREE.InstancedMesh(clampEyeGeo, mats.champagneGold, rodXs.length * 2);
    const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, rodXs.length * 2);

    const ends = [
      { zClamp: -1.42, zFin: -1.48, rotX: -Math.PI * 0.5 },
      { zClamp: 1.92, zFin: 1.98, rotX: Math.PI * 0.5 },
    ];
    let eIdx = 0;
    for (let i = 0; i < rodXs.length; i++) {
      const rx = rodXs[i];
      dummy.position.set(rx, 0.032, 0.25);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rodInst.setMatrixAt(i, dummy.matrix);

      for (let s = 0; s < ends.length; s++) {
        const es = ends[s];
        dummy.position.set(rx, 0.013, es.zClamp);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        clampBaseInst.setMatrixAt(eIdx, dummy.matrix);

        dummy.position.set(rx, 0.033, es.zClamp);
        dummy.updateMatrix();
        clampEyeInst.setMatrixAt(eIdx, dummy.matrix);

        dummy.position.set(rx, 0.032, es.zFin);
        dummy.rotation.set(es.rotX, 0, 0);
        dummy.updateMatrix();
        finialInst.setMatrixAt(eIdx, dummy.matrix);
        eIdx++;
      }
    }
    rodInst.instanceMatrix.needsUpdate = true;
    clampBaseInst.instanceMatrix.needsUpdate = true;
    clampEyeInst.instanceMatrix.needsUpdate = true;
    finialInst.instanceMatrix.needsUpdate = true;
    rodGroup.add(rodInst, clampBaseInst, clampEyeInst, finialInst);
    group.add(rodGroup);
  }

  // 4c. 全员接触阴影贴片（彻底消灭所有书架、桌椅、铁梯、立柱与地毯悬浮感）
  // 后墙 7 根巨柱底座
  for (let i = 0; i < pillarXs.length; i++) {
    addContactShadow(pillarXs[i], -13.15, 2.05, 1.85, 0.46, { shape: 'rect', y: 0.009 });
  }

  // 第 1 层全部后墙通天书架底座
  const tier0ShelfXs = [-20.4, -17.6, -13.1, -10.3, -3.3, 0.0, 3.3, 6.1, 10.3, 13.1, 20.4];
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

  // 双人据点桌（-11.5, -2.6）+ 背后转角书架 + 落地铜灯 + 2 把双人椅
  addContactShadow(-11.5, -2.6, 2.68, 1.62, 0.48, { shape: 'rect', y: 0.009 });
  addContactShadow(-11.5, -3.88, 2.98, 1.12, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-12.92, -3.22, 0.88, 0.88, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-12.08, -1.94, 0.76, 0.74, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-10.92, -1.94, 0.76, 0.74, 0.38, { shape: 'oval', y: 0.009 });

  // 中央目录仪、禁书展柜、借阅钟登记台、2 座落地天球仪与食堂拱门双柱
  addContactShadow(0.0, -2.85, 2.72, 2.72, 0.48, { shape: 'oval', y: 0.009 });
  addContactShadow(7.8, -2.8, 2.18, 1.68, 0.48, { shape: 'rect', y: 0.009 });
  addContactShadow(13.6, -2.65, 1.52, 1.52, 0.46, { shape: 'oval', y: 0.009 });
  addContactShadow(-3.6, -4.2, 1.05, 1.05, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(4.6, -3.9, 1.05, 1.05, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(-8.15, -5.2, 1.18, 1.46, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-5.45, -5.2, 1.18, 1.46, 0.44, { shape: 'rect', y: 0.009 });

  // 前景 5 跨拱廊双联书架柱与端柱底座增强接地阴影
  [-25.4, -19.18, -6.66, 6.66, 19.18, 25.4].forEach((px) => {
    addContactShadow(px, frontArchZ, 2.02, 1.48, 0.48, { shape: 'rect', y: 0.009 });
  });

  // 中央主长毯两侧柔和咬地影带（提升星蓝地毯贴地立体厚重感）
  for (let i = 0; i < 8; i++) {
    const segX = -19.6 + i * 5.6;
    addContactShadow(segX, -1.42, 5.9, 0.36, 0.3, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 1.92, 5.9, 0.36, 0.3, { shape: 'rect', y: 0.007 });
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

    for (let i = 0; i < floorMirrors.length; i++) {
      floorMirrors[i].update(elapsed, env);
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
    floorMirrors.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
