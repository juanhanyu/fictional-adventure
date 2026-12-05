/**
 * js/world3d/layers/chenglan_guild/near.js
 * 区域 8 · 澄岚镇冒险者公会大厅（chenglan_guild）前景框景、中景建筑解积木化与接触光影层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R2 + R3 + R4 + R7）：
 * 1. R2 电影级 HD-2D 前景框景（z = 5.85 > walkBounds.maxZ + 0.6，严避现有两张前景长桌与四机位中央视锥）：
 *    五跨厚重雕花深橡木锻铁镶金哥特拱廊（H.createExtrudedGothicArch）+ 石砌柱础斜撑托架 +
 *    左右高悬公会皇家蓝/琥珀金纹章长旗（H.createDrapedFabricBanner）+ 上缘木梁斜角框。
 * 2. R3 中景木梁立面、高窗、玛莎柜台后拱门与壁炉烟囱解积木化：
 *    结合 worldTex.bumps / roughness（ashlar / walnut / iron）打造厚重斜角石木拱框、锻铁铆钉饰带、
 *    高柱与二层木栏公会纹章垂旗及厚重高窗帷幕。
 * 3. R4 橡木地板微湿反光与全场景接触阴影扎根：
 *    3 处克制低透地板抛光/微湿酒水与雨雪鞋印薄镜（H.createWetPuddleMirror，严避出口与中心走道）；
 *    为 7 根主立柱、壁炉石台、委托公告板、玛莎柜台与档案架、吧台与酒桶、全部现有长桌长凳、衣帽架、
 *    武器架、补给箱堆、地毯边缘及前景拱柱脚下逐一铺设 H.createContactShadowDecal，彻底去悬浮。
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_guild_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16,
    maxX: 16,
    minZ: -2.4,
    maxZ: 2.8,
  };
  // 严格置于 walkBounds.maxZ + 0.6 (3.4) 之外，并清越前景长桌外沿 (z = 5.39)
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 3.05, 5.85);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const t = tex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 共享 PBR 凹凸与粗糙度贴图（严禁将 worldTex 原对象直接传给 tracker.tex）
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const oakPlankBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneRepeatMap(worldTex.woodPlanks('dark').map, 2, 4)
    : null;
  const stoneWallBase = worldTex && typeof worldTex.stoneWall === 'function'
    ? cloneRepeatMap(worldTex.stoneWall('warm'), 2, 2)
    : null;

  // =========================================================================
  // 共享 PBR 温润江南-北境公会材质库（全部托管于 tracker.mat）
  // =========================================================================
  const mats = {
    agedOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1d,
      map: oakPlankBase,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughnessMap: walnutRough,
      roughness: 0.70,
      metalness: 0.06,
    })),
    warmOakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b4528,
      bumpMap: walnutBump,
      bumpScale: 0.018,
      roughnessMap: walnutRough,
      roughness: 0.64,
      metalness: 0.06,
    })),
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa79c8e,
      map: stoneWallBase,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.84,
      metalness: 0.05,
    })),
    ashlarDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x897f73,
      bumpMap: ashlarBump,
      bumpScale: 0.038,
      roughnessMap: ashlarRough,
      roughness: 0.88,
      metalness: 0.05,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x22262f,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.42,
      metalness: 0.86,
    })),
    agedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8ad56,
      roughness: 0.28,
      metalness: 0.88,
    })),
  };

  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.009, rotY = 0, color = 0x160e08 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 电影级 HD-2D 前景框景：厚重雕花橡木拱廊 + 斜撑托架 + 皇家蓝琥珀金长旗
  //    中央主跨净宽 9.94m（内缘 x ∈ [-4.57, +5.37]，精准环绕默认镜头 camX=0.4）：
  //    hero 视角仅轻巧框定左右 8% 与顶角，near / props / far 四机位核心视锥 100% 畅通！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'chenglan_guild_near_foreground';
  group.add(fgGroup);

  const frontBays = [
    { x: -14.70, width: 4.92 },
    { x: -8.38, width: 6.04 },
    { x: 0.40, width: 9.94 }, // 中央大跨度通透视窗（左右极边缘成框，中央零遮挡）
    { x: 9.18, width: 6.04 },
    { x: 15.10, width: 4.12 },
  ];

  for (let i = 0; i < frontBays.length; i++) {
    const bay = frontBays[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: bay.width,
      height: 9.0,
      frameWidth: 0.54,
      depth: 0.56,
      springRatio: 0.68,
      color: 0x4b2f1d,
      accentColor: 0xd8ad56,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(bay.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 拱跨双联主柱加强：粗砌石础 + 橡木柱心 + 锻铁抱箍 + 45° 斜撑木托架 + 黄铜铆钉
  const fgPierXs = [-11.68, -4.85, 5.65, 12.48];
  const pierStoneBaseGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.72, 0.94));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.52, 0.24, 0.96));
  const pierIronStrapGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.14, 0.84));
  const pierBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));
  const kneeBraceGeo = tracker.geo(new THREE.BoxGeometry(0.24, 1.55, 0.34));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const plinth = new THREE.Mesh(pierStoneBaseGeo, mats.ashlarStone);
    plinth.position.set(px, 0.36, frontArchZ);
    const cap = new THREE.Mesh(pierCapGeo, mats.warmOakTrim);
    cap.position.set(px, 6.18, frontArchZ);
    const lowStrap = new THREE.Mesh(pierIronStrapGeo, mats.forgedIron);
    lowStrap.position.set(px, 1.38, frontArchZ);
    const midStrap = new THREE.Mesh(pierIronStrapGeo, mats.forgedIron);
    midStrap.position.set(px, 4.15, frontArchZ);
    const boss = new THREE.Mesh(pierBossGeo, mats.agedBrass);
    boss.position.set(px, 6.18, frontArchZ + 0.49);
    boss.scale.set(0.95, 1.3, 0.42);
    fgGroup.add(plinth, cap, lowStrap, midStrap, boss);

    // 面向大厅内侧的斜撑木托架（仅位于 y > 5.8 高处，绝不侵入中下视野）
    const isLeftMain = px === -4.85;
    const isRightMain = px === 5.65;
    if (isLeftMain || isRightMain) {
      const dir = isLeftMain ? 1 : -1;
      const brace = new THREE.Mesh(kneeBraceGeo, mats.agedOak);
      brace.position.set(px + dir * 0.62, 6.62, frontArchZ - 0.12);
      brace.rotation.z = -dir * 0.72;
      fgGroup.add(brace);
    }

    // 前景石柱脚接触阴影
    addContactShadow(px, frontArchZ, 1.96, 1.38, 0.46, { shape: 'rect', y: 0.009 });
  }

  // 上沿横向前景厚木梁（y = 9.25，衔接屋面斜坡并形成自然上缘框景）
  const fgTopBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(36.2, 0.78, 0.76)),
    mats.agedOak
  );
  fgTopBeam.position.set(0, 9.24, frontArchZ);
  const fgIronBand = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(36.3, 0.09, 0.82)),
    mats.forgedIron
  );
  fgIronBand.position.set(0, 8.88, frontArchZ);
  fgGroup.add(fgTopBeam, fgIronBand);

  // 左右前景柱侧高悬公会皇家蓝/琥珀金纹章长旗（仅贴合柱侧边缘，留空中央通道）
  const fgBannerSpecs = [
    { x: -11.12, y: 3.72, phase: 0.4 },
    { x: -4.28, y: 3.72, phase: 1.5 }, // hero 左前景皇家蓝琥珀金纹章长旗
    { x: 5.08, y: 3.72, phase: 2.7 },  // hero 右前景皇家蓝琥珀金纹章长旗
    { x: 11.92, y: 3.72, phase: 3.9 },
  ];
  for (let i = 0; i < fgBannerSpecs.length; i++) {
    const bs = fgBannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.78,
      height: 3.18,
      primaryColor: '#1b4798',
      accentColor: '#e2b659',
      emblem: 'crest',
      pleats: 3,
      foldDepth: 0.075,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    banner.position.set(bs.x, bs.y, frontArchZ - 0.50);
    fgGroup.add(banner);
    registerFabric(banner, bs.phase, 0.65);
  }

  // =========================================================================
  // 2. R3 中景木梁立面、高窗、玛莎柜台后拱门与壁炉烟囱解积木化
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'chenglan_guild_mid_architecture';
  group.add(midGroup);

  // 2a. 3 扇高拱窗增补斜角石木哥特拱框、阶梯石窗台与锻铁拱心石（wx = -12.9, -2.4, +7.9）
  const highWinXs = [-12.9, -2.4, 7.9];
  const winKeystoneGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.38, 0.28));
  for (let i = 0; i < highWinXs.length; i++) {
    const wx = highWinXs[i];
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.38,
      height: 3.96,
      frameWidth: 0.22,
      depth: 0.20,
      springRatio: 0.68,
      color: 0x6e513a,
      accentColor: 0xd8ad56,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 6.22, -5.78);
    midGroup.add(winArch);

    // 雕石挑檐窗台与底部双石托架
    const sillCorbelL = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.24, 0.34, 0.42)),
      mats.ashlarStone
    );
    sillCorbelL.position.set(wx - 1.15, 6.02, -5.80);
    const sillCorbelR = sillCorbelL.clone();
    sillCorbelR.position.x = wx + 1.15;
    const keystone = new THREE.Mesh(winKeystoneGeo, mats.forgedIron);
    keystone.position.set(wx, 10.12, -5.72);
    midGroup.add(sillCorbelL, sillCorbelR, keystone);

    // 高窗两侧厚重皇家蓝暖金束腰窗帷（H.createDrapedFabricBanner curtain）
    for (let side = -1; side <= 1; side += 2) {
      const drape = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 0.52,
        height: 2.86,
        primaryColor: '#1b3e7e',
        accentColor: '#d9a94e',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.08,
        tieBack: true,
        fringe: true,
        withRod: true,
        anchor: 'center',
      });
      drape.position.set(wx + side * 1.48, 7.66, -5.66);
      midGroup.add(drape);
      registerFabric(drape, i * 1.7 + (side > 0 ? 0.6 : 0), 0.36);
    }
  }

  // 2b. 玛莎柜台后档案壁龛：雕花深橡木镶金哥特拱门框（x = 4.8, z = -5.74）
  const counterBackArch = H.createExtrudedGothicArch(tracker, {
    width: 3.16,
    height: 4.52,
    frameWidth: 0.26,
    depth: 0.22,
    springRatio: 0.64,
    color: 0x523420,
    accentColor: 0xd8ad56,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  counterBackArch.position.set(4.8, 0, -5.74);
  midGroup.add(counterBackArch);

  // 2c. 粗石大壁炉烟囱立面解积木化（x = -6.4, z = -5.06）
  // 雕花橡木锻铁壁炉楣梁 + 烟囱斜角石框盲拱（烘托冰角鹿与双斧徽章）+ 锻铁铆钉竖带
  const mantelBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.62, 0.22, 0.44)),
    mats.agedOak
  );
  mantelBeam.position.set(-6.4, 2.66, -5.02);
  const mantelBrassLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.66, 0.045, 0.46)),
    mats.agedBrass
  );
  mantelBrassLine.position.set(-6.4, 2.54, -5.00);
  midGroup.add(mantelBeam, mantelBrassLine);

  // 烟囱胸墙石拱浮雕框（围绕冰角鹿勋牌 y = 2.74..5.18）
  const chimneyArch = H.createExtrudedGothicArch(tracker, {
    width: 2.12,
    height: 2.46,
    frameWidth: 0.20,
    depth: 0.14,
    springRatio: 0.58,
    color: 0x978d80,
    accentColor: 0xd8ad56,
    tracery: false,
    pillarBases: false,
    withShadow: false,
  });
  chimneyArch.position.set(-6.4, 2.74, -5.06);
  midGroup.add(chimneyArch);

  // 烟囱两侧粗石角隅隅石与直达屋顶的锻铁竖向束带
  const quoinGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.36, 0.24));
  const chimStrapGeo = tracker.geo(new THREE.BoxGeometry(0.11, 5.8, 0.06));
  const chimBandGeo = tracker.geo(new THREE.BoxGeometry(2.74, 0.12, 0.08));
  for (let side = -1; side <= 1; side += 2) {
    const strap = new THREE.Mesh(chimStrapGeo, mats.forgedIron);
    strap.position.set(-6.4 + side * 1.06, 8.2, -5.08);
    midGroup.add(strap);
    for (let q = 0; q < 8; q++) {
      const quoin = new THREE.Mesh(quoinGeo, q % 2 === 0 ? mats.ashlarStone : mats.ashlarDark);
      quoin.position.set(-6.4 + side * 1.28, 3.05 + q * 0.92, -5.12);
      midGroup.add(quoin);
    }
  }
  [5.35, 7.65, 9.65].forEach((by) => {
    const band = new THREE.Mesh(chimBandGeo, mats.forgedIron);
    band.position.set(-6.4, by, -5.09);
    midGroup.add(band);
  });

  // 2d. 后墙 7 根主立柱锻铁铆钉铁箍 + 下层石护墙壁柱浮雕（InstancedMesh 高效单批次）
  const trussXs = [-15.4, -10.4, -5.0, 0.2, 5.4, 10.4, 15.4];
  const dummy = new THREE.Object3D();

  const colStrapGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.13, 0.56));
  const colStrapInst = new THREE.InstancedMesh(colStrapGeo, mats.forgedIron, trussXs.length * 4);
  let csIdx = 0;
  const strapYs = [0.74, 2.82, 5.12, 9.45];
  for (let i = 0; i < trussXs.length; i++) {
    for (let j = 0; j < strapYs.length; j++) {
      dummy.position.set(trussXs[i], strapYs[j], -5.65);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      colStrapInst.setMatrixAt(csIdx++, dummy.matrix);
    }
  }
  colStrapInst.instanceMatrix.needsUpdate = true;
  midGroup.add(colStrapInst);

  // 后墙下段暖石浮雕饰带（打破大块平墙，严避档案架/壁炉/地图）
  const stonePilasterXs = [-16.6, -13.8, -11.9, -8.8, -3.7, -0.7, 2.4, 8.7, 13.9, 16.6];
  const dadoPilGeo = tracker.geo(new THREE.BoxGeometry(0.28, 2.66, 0.12));
  const dadoPilInst = new THREE.InstancedMesh(dadoPilGeo, mats.ashlarStone, stonePilasterXs.length);
  for (let i = 0; i < stonePilasterXs.length; i++) {
    dummy.position.set(stonePilasterXs[i], 1.33, -5.90);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dadoPilInst.setMatrixAt(i, dummy.matrix);
  }
  dadoPilInst.instanceMatrix.needsUpdate = true;
  midGroup.add(dadoPilInst);

  // 2e. 二层木栏前垂悬公会双剑盾徽垂旗（避开委托板/玛莎前台/北林地图，丰富挑空立面）
  const mezzBannerSpecs = [
    { x: -15.4, y: 4.35, z: -4.06, primary: '#1b4798', accent: '#e2b659', phase: 0.7 },
    { x: -10.4, y: 4.35, z: -4.06, primary: '#7c2029', accent: '#e2b659', phase: 1.8 },
    { x: 0.2, y: 4.35, z: -4.06, primary: '#1b4798', accent: '#e2b659', phase: 2.9 },
    { x: 8.6, y: 4.35, z: -4.06, primary: '#1b4798', accent: '#e2b659', phase: 4.0 },
    { x: 15.4, y: 4.35, z: -4.06, primary: '#7c2029', accent: '#e2b659', phase: 5.1 },
  ];
  for (let i = 0; i < mezzBannerSpecs.length; i++) {
    const mb = mezzBannerSpecs[i];
    const ban = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.66,
      height: 1.72,
      primaryColor: mb.primary,
      accentColor: mb.accent,
      emblem: 'crest',
      pleats: 3,
      foldDepth: 0.055,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    ban.position.set(mb.x, mb.y, mb.z);
    midGroup.add(ban);
    registerFabric(ban, mb.phase, 0.45);
  }

  // =========================================================================
  // 3. R4 橡木地板抛光/微湿酒水反光薄镜（3 处克制低透，严避出口与中心走道）
  // =========================================================================
  const wetMirrors = [];
  const mirrorSpecs = [
    // 正门内侧带进来的雨雪鞋印微湿冷窗反光（离地毯 z > 1.95，避开西出口与出生点）
    { x: -13.25, z: 2.26, rx: 0.92, rz: 0.48, color: 0x9ab9d8, opacity: 0.28, seed: 21 },
    // 大酒桶吧台前滴落的微湿麦酒暖琥珀反光（吧台脚下，避开敲钟交互点 -9.8,-1.8）
    { x: -10.15, z: -2.86, rx: 1.04, rz: 0.48, color: 0xbd894e, opacity: 0.30, seed: 37 },
    // 东侧休憩长桌旁打蜡抛光暖木反光（离地毯与主通道）
    { x: 5.55, z: 2.48, rx: 0.88, rz: 0.44, color: 0xc49a64, opacity: 0.25, seed: 53 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const m = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: ms.color,
      opacity: ms.opacity,
      seed: ms.seed,
      ripples: false,
      alwaysRipple: false,
      y: 0.011,
    });
    m.position.set(ms.x, 0, ms.z);
    group.add(m);
    wetMirrors.push(m);
  }

  // =========================================================================
  // 4. R4 全场景建筑与既有家具底部接触阴影扎根（H.createContactShadowDecal）
  // =========================================================================

  // 4a. 7 根后墙巨型原木立柱石础
  for (let i = 0; i < trussXs.length; i++) {
    addContactShadow(trussXs[i], -5.58, 1.24, 1.18, 0.44, { shape: 'rect' });
  }

  // 4b. 粗石大壁炉石台与柴火堆
  addContactShadow(-6.4, -4.92, 4.35, 2.08, 0.48, { shape: 'rect' });
  addContactShadow(-8.05, -5.18, 1.65, 1.05, 0.40, { shape: 'rect' });

  // 4c. 悬赏委托公告板（主体底座 + 左右立柱脚撑）
  addContactShadow(-2.2, -4.4, 4.52, 1.32, 0.44, { shape: 'rect' });
  addContactShadow(-4.15, -4.4, 0.82, 1.22, 0.38, { shape: 'oval', y: 0.011 });
  addContactShadow(-0.25, -4.4, 0.82, 1.22, 0.38, { shape: 'oval', y: 0.011 });

  // 4d. 玛莎弧形橡木前台（主柜 + 左右折翼）+ 后方分类档案书架
  addContactShadow(4.8, -4.2, 4.88, 1.68, 0.48, { shape: 'rect' });
  addContactShadow(2.52, -4.55, 1.48, 1.42, 0.42, { shape: 'rect', rotY: 0.45 });
  addContactShadow(7.08, -4.55, 1.48, 1.42, 0.42, { shape: 'rect', rotY: -0.45 });
  addContactShadow(4.8, -5.65, 3.25, 0.98, 0.44, { shape: 'rect' });

  // 4e. 大酒桶吧台柜体 + 三只巨型酒桶木架
  addContactShadow(-10.0, -3.85, 4.58, 1.48, 0.46, { shape: 'rect' });
  [-11.28, -10.0, -8.72].forEach((kx) => {
    addContactShadow(kx, -5.15, 1.24, 1.32, 0.44, { shape: 'rect' });
  });

  // 4f. 3 套既有粗木长桌与 6 条长条凳
  const existingTables = [
    { x: -6.3, z: -3.25, rotY: 0.04, scale: 0.92 },
    { x: -3.6, z: 4.35, rotY: -0.05, scale: 1.0 },
    { x: 6.4, z: 4.35, rotY: 0.06, scale: 1.0 },
  ];
  for (let i = 0; i < existingTables.length; i++) {
    const tc = existingTables[i];
    const s = tc.scale;
    const c = Math.cos(tc.rotY);
    const sn = Math.sin(tc.rotY);
    addContactShadow(tc.x, tc.z, 3.25 * s, 1.48 * s, 0.46, { shape: 'rect', rotY: tc.rotY });
    [-0.86 * s, 0.86 * s].forEach((dz) => {
      addContactShadow(tc.x + sn * dz, tc.z + c * dz, 2.85 * s, 0.62 * s, 0.36, {
        shape: 'rect',
        rotY: tc.rotY,
      });
    });
  }

  // 4g. 衣帽架、北林武器架、4 处补给木箱麻袋堆
  addContactShadow(-14.6, -3.55, 0.96, 0.96, 0.42, { shape: 'oval' });
  addContactShadow(14.85, -3.55, 2.48, 0.92, 0.44, { shape: 'rect', rotY: -0.35 });
  const existingSupplies = [
    { x: -13.0, z: -4.82, s: 1.0 },
    { x: 13.9, z: -4.92, s: 0.95 },
    { x: 14.5, z: 3.48, s: 0.85 },
    { x: -13.4, z: 3.68, s: 0.9 },
  ];
  for (let i = 0; i < existingSupplies.length; i++) {
    const sp = existingSupplies[i];
    addContactShadow(sp.x, sp.z, 2.1 * sp.s, 1.45 * sp.s, 0.44, { shape: 'oval' });
  }

  // 4h. 中央绯红迎宾长毯（x ∈ [-14.2, 14.2], z ∈ [-1.05, 1.95]）南北两侧柔和接地影带
  for (let i = 0; i < 5; i++) {
    const segX = -11.36 + i * 5.68;
    addContactShadow(segX, -1.12, 5.95, 0.36, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 2.02, 5.95, 0.36, 0.28, { shape: 'rect', y: 0.007 });
  }
  addContactShadow(-14.32, 0.45, 0.48, 3.16, 0.26, { shape: 'rect', y: 0.007 });
  addContactShadow(14.32, 0.45, 0.48, 3.16, 0.26, { shape: 'rect', y: 0.007 });

  // =========================================================================
  // 5. R7 零 GC 动态帧更新（室内气流轻拂公会垂旗与窗帷 + 湿润地板随昼夜微调）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;
    const n = swayingFabrics.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;

    for (let i = start; i < n; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }

    for (let i = 0; i < wetMirrors.length; i++) {
      wetMirrors[i].update(elapsed, env);
    }

    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    wetMirrors.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
