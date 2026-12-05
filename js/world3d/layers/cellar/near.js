/**
 * js/world3d/layers/cellar/near.js
 * R2 / R3 / R4 近景框景、中景拱窟建筑解积木化与水镜接地阴影层 — 公爵府 · 拱窟地下酒窖（cellar）
 *
 * 严格零外部模块引入约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 *  1. R2 前景电影级框景（严格 z = 4.18 > walkBounds.maxZ + 0.5）：
 *     三跨粗犷厚重哥特石砌酒窖拱廊（H.createExtrudedGothicArch）+ 锻铁铆钉抱箍 + 悬链 +
 *     陈旧深蓝纹章防潮布幔（H.createDrapedFabricBanner），中央净空 10.6m 确保四机位零遮挡；
 *  2. R3 中景拱窟立面解积木化：
 *     - 后壁五跨透视拱门增补斜角哥特石拱框（H.createExtrudedGothicArch）；
 *     - PBR ashlar / cobble / iron / walnut 微浮雕材质精修 6 根石墩、拱肩托石、拱顶雕花锁石、
 *       锻铁抱箍、右侧孤悬火把支撑石柱、4 座巨桶石托座及公爵石碑低矮石桩铁链护栏；
 *     - 可逆隐藏原场景粗糙方块青苔，替换为自然暗绿湿苔簇（零荧光色）；
 *  3. R4 地坪水镜与全量接触阴影：
 *     - 4 处高光泽潮湿反光水镜（H.createWetPuddleMirror），倒映冰蓝与暖焰双色光晕；
 *     - 为全部石墩、橡木巨桶、滴酒盆、储酒架、碑文石柱、账簿台、木箱、暗砖墙及前景石柱全铺接触阴影。
 */

const ARCH_PIER_XS = [-14.2, -8.8, -3.4, 2.0, 7.4, 12.6];

const BACK_ARCH_BAYS = [
  { x: -11.50, w: 3.32, h: 5.50 },
  { x: -6.10, w: 3.32, h: 5.50 },
  { x: -0.68, w: 3.20, h: 5.36 },
  { x: 4.70, w: 3.40, h: 5.62 },
  { x: 10.00, w: 3.28, h: 5.52 },
];

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'cellar_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15.5,
    maxX: 15.5,
    minZ: -2.2,
    maxZ: 2.6,
  };
  // 严守 z > walkBounds.maxZ + 0.5（3.10），且稳稳落于 cellar.js z<=6.4 的青石地坪之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.58, 4.18);

  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  // 严格仅取合法 PBR 纹理键：ashlar / cobble / iron / walnut
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const cobbleBump = worldTex && worldTex.bumps ? worldTex.bumps.cobble : null;
  const cobbleRough = worldTex && worldTex.roughness ? worldTex.roughness.cobble : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;

  // =========================================================================
  // 共享冷峻地窖 PBR 材质库（全部托管于 tracker）
  // =========================================================================
  const mats = {
    ashlarDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x647185,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.80,
      metalness: 0.07,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7a889e,
      bumpMap: ashlarBump,
      bumpScale: 0.032,
      roughnessMap: ashlarRough,
      roughness: 0.72,
      metalness: 0.09,
    })),
    ashlarSpandrel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x586478,
      bumpMap: cloneRepeatMap(ashlarBump, 14, 1.4),
      bumpScale: 0.036,
      roughnessMap: cloneRepeatMap(ashlarRough, 14, 1.4),
      roughness: 0.82,
      metalness: 0.07,
    })),
    cobbleCradle: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5b677a,
      bumpMap: cobbleBump,
      bumpScale: 0.034,
      roughnessMap: cobbleRough,
      roughness: 0.76,
      metalness: 0.08,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x222833,
      bumpMap: ironBump,
      bumpScale: 0.02,
      roughnessMap: ironRough,
      roughness: 0.42,
      metalness: 0.86,
    })),
    pewterAccent: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8e9eb4,
      bumpMap: ironBump,
      bumpScale: 0.014,
      roughness: 0.36,
      metalness: 0.78,
    })),
    agedWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x583823,
      bumpMap: walnutBump,
      bumpScale: 0.024,
      roughnessMap: walnutRough,
      roughness: 0.74,
      metalness: 0.05,
    })),
  };

  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.46, { shape = 'oval', y = 0.009, rotY = 0, color = 0x0b1220 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 0. 可逆隐藏原场景粗糙低模青苔方块（石墩脚与石碑台处），改由自然湿苔簇替换
  // =========================================================================
  const hiddenMossCoords = [];
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry || !obj.material) return;
      if (obj.geometry.type !== 'BoxGeometry') return;
      const col = obj.material.color;
      if (!col) return;
      // 精准识别 cellar.js 中 mossMat (0x2c4738) 的方块苔藓占位块
      if (col.getHex() === 0x2c4738) {
        obj.getWorldPosition(tmpW);
        hiddenMossCoords.push({ x: tmpW.x, y: tmpW.y, z: tmpW.z });
        hideTemporarily(obj);
      }
    });
  }

  if (hiddenMossCoords.length > 0) {
    for (let i = 0; i < hiddenMossCoords.length; i++) {
      const mc = hiddenMossCoords[i];
      const isStele = Math.abs(mc.x - 3.8) < 1.3 && mc.z > -3.5;
      const patch = H.createGroundScatterCluster(tracker, {
        type: 'moss',
        count: isStele ? 7 : 10,
        width: isStele ? 0.62 : 1.25,
        depth: isStele ? 0.36 : 0.48,
        scale: isStele ? 0.68 : 0.82,
        color: 0x2b4536,
        y: isStele ? Math.max(0.02, mc.y - 0.07) : 0.008,
        seed: 401 + i * 19,
      });
      patch.position.set(mc.x, 0, mc.z);
      group.add(patch);
    }
  }

  // =========================================================================
  // 1. R2 前景电影级框景：三跨粗犷哥特石砌酒窖拱廊 + 锻铁铆钉 + 悬链 + 防潮旧布幔
  //    中央跨宽 10.6m（内缘 ±5.30m），严格留空 hero / near / props / far 四机位主视野！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'cellar_near_foreground_arcade';
  group.add(fgGroup);

  const frontBays = [
    { x: -11.76, width: 10.6 },
    { x: 0.0, width: 10.6 },
    { x: 11.76, width: 10.6 },
  ];

  for (let i = 0; i < frontBays.length; i++) {
    const fb = frontBays[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: fb.width,
      height: 7.45,
      frameWidth: 0.58,
      depth: 0.58,
      springRatio: 0.58,
      color: 0x5c677a,
      accentColor: 0x8e9fb6,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(fb.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 前景顶部连续石砌拱肩横梁与檐口，无缝衔接桶形石拱天花（高仰角亦无悬空）
  const fgSpandrel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.2, 1.15, 0.72)), mats.ashlarSpandrel);
  fgSpandrel.position.set(0, 8.0, frontArchZ);
  const fgCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.22, 0.86)), mats.ashlarTrim);
  fgCornice.position.set(0, 7.36, frontArchZ);
  const fgIronBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.09, 0.90)), mats.forgedIron);
  fgIronBand.position.set(0, 7.22, frontArchZ);
  fgGroup.add(fgSpandrel, fgCornice, fgIronBand);

  // 双联前景石柱接缝加固：暗灰切角石芯 + 锻铁抱箍铆钉 + 悬垂铁链
  const coupledPierXs = [-5.88, 5.88];
  const seamCoreGeo = tracker.geo(new THREE.BoxGeometry(0.24, 4.42, 0.78));
  const strapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.12, 0.86));
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.032, 7, 7));
  const ringHookGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.024, 8, 16));
  const capBlockGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.30, 0.88));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const core = new THREE.Mesh(seamCoreGeo, mats.ashlarDark);
    core.position.set(px, 2.21, frontArchZ);
    const cap = new THREE.Mesh(capBlockGeo, mats.ashlarTrim);
    cap.position.set(px, 4.46, frontArchZ);
    fgGroup.add(core, cap);

    // 三道锻铁抱箍与圆头铆钉
    [1.05, 2.55, 4.18].forEach((sy) => {
      const strap = new THREE.Mesh(strapGeo, mats.forgedIron);
      strap.position.set(px, sy, frontArchZ);
      fgGroup.add(strap);
      for (let r = -2; r <= 2; r++) {
        const rvF = new THREE.Mesh(rivetGeo, mats.pewterAccent);
        rvF.position.set(px + r * 0.28, sy, frontArchZ + 0.44);
        const rvB = new THREE.Mesh(rivetGeo, mats.pewterAccent);
        rvB.position.set(px + r * 0.28, sy, frontArchZ - 0.44);
        fgGroup.add(rvF, rvB);
      }
    });

    // 柱身铸铁挂环 + 拱肩垂挂弧形铁链（增强中世纪古窖纵深剪影）
    const hook = new THREE.Mesh(ringHookGeo, mats.forgedIron);
    hook.position.set(px, 3.12, frontArchZ - 0.45);
    fgGroup.add(hook);

    const sideSign = px < 0 ? 1 : -1;
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px + sideSign * 0.54, 6.28, frontArchZ - 0.36),
      new THREE.Vector3(px + sideSign * 1.15, 5.72, frontArchZ - 0.38),
      new THREE.Vector3(px + sideSign * 1.88, 6.08, frontArchZ - 0.36),
    ]);
    const chainMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(chainCurve, 16, 0.022, 6, false)),
      mats.forgedIron
    );
    fgGroup.add(chainMesh);
  }

  // 前景陈旧深蓝纹章防潮布幔（贴靠左右前景石柱内缘，净空 x∈[-4.68,+4.68] 丝毫不遮四机位）
  const fgDrapeZ = frontArchZ - 0.52;
  const fgDrapeSpecs = [
    { x: -5.06, w: 0.76, h: 4.55, phase: 0.6 },
    { x: 5.06, w: 0.76, h: 4.55, phase: 2.3 },
    { x: -6.70, w: 0.72, h: 4.45, phase: 3.8 },
    { x: 6.70, w: 0.72, h: 4.45, phase: 5.1 },
  ];
  const tieIronGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 16));
  for (let i = 0; i < fgDrapeSpecs.length; i++) {
    const ds = fgDrapeSpecs[i];
    const drape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: ds.w,
      height: ds.h,
      primaryColor: '#162b4f',
      accentColor: '#98adc7',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.12,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    drape.position.set(ds.x, 2.52, fgDrapeZ);
    fgGroup.add(drape);
    registerFabric(drape, ds.phase, 0.65);

    const tie = new THREE.Mesh(tieIronGeo, mats.pewterAccent);
    tie.rotation.x = Math.PI * 0.5;
    tie.scale.set(1.15, 0.55, 1.0);
    tie.position.set(ds.x, 1.98, fgDrapeZ + 0.02);
    fgGroup.add(tie);
  }

  // =========================================================================
  // 2. R3 中景地下拱窟建筑解积木化：五跨斜角石拱 + 粗石墩线脚/托石 + 桶座石台 + 石碑铁链护栏
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'cellar_near_midground_architecture';
  group.add(midGroup);

  // 2a. 后墙五跨透视拱口精雕斜角哥特石拱（彻底取代原平薄圆环与方块砖墙）
  for (let i = 0; i < BACK_ARCH_BAYS.length; i++) {
    const bb = BACK_ARCH_BAYS[i];
    const bayArch = H.createExtrudedGothicArch(tracker, {
      width: bb.w,
      height: bb.h,
      frameWidth: 0.28,
      depth: 0.32,
      springRatio: 0.64,
      color: 0x677489,
      accentColor: 0x9ab0ca,
      tracery: false,
      pillarBases: true,
      withShadow: false,
    });
    bayArch.position.set(bb.x, 0, -5.68);
    midGroup.add(bayArch);
  }

  // 2b. 6 根主石墩解积木化：切角柱脚护边、双侧半圆石肋、锻铁箍带铆钉、阶梯石托架与穹顶拱心锁石环
  const pierSideRibGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 4.15, 8));
  const pierBandGeo = tracker.geo(new THREE.BoxGeometry(1.06, 0.11, 1.18));
  const corbelTier1Geo = tracker.geo(new THREE.BoxGeometry(1.12, 0.24, 1.38));
  const corbelTier2Geo = tracker.geo(new THREE.BoxGeometry(1.28, 0.22, 1.54));
  const vaultBossRingGeo = tracker.geo(new THREE.TorusGeometry(0.42, 0.08, 8, 16));
  const tieRodGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 5.2, 6));
  tieRodGeo.rotateZ(Math.PI * 0.5);

  for (let i = 0; i < ARCH_PIER_XS.length; i++) {
    const ax = ARCH_PIER_XS[i];
    // 两侧立柱半圆壁肋（破除纯方箱轮廓）
    [-0.46, 0.46].forEach((ox) => {
      const rib = new THREE.Mesh(pierSideRibGeo, mats.ashlarTrim);
      rib.position.set(ax + ox, 2.52, -4.84);
      midGroup.add(rib);
    });

    // 锻铁加固箍带与铆钉（避开 y=3.05 壁挂火把背板）
    [1.58, 3.92].forEach((by) => {
      const band = new THREE.Mesh(pierBandGeo, mats.forgedIron);
      band.position.set(ax, by, -5.35);
      midGroup.add(band);
      [-0.32, 0, 0.32].forEach((rx) => {
        const rv = new THREE.Mesh(rivetGeo, mats.pewterAccent);
        rv.position.set(ax + rx, by, -4.75);
        midGroup.add(rv);
      });
    });

    // 拱肩二阶切角托石（支撑桶形石拱肋起拱点）
    const c1 = new THREE.Mesh(corbelTier1Geo, mats.ashlarDark);
    c1.position.set(ax, 4.44, -5.28);
    const c2 = new THREE.Mesh(corbelTier2Geo, mats.ashlarTrim);
    c2.position.set(ax, 4.78, -5.22);
    midGroup.add(c1, c2);

    // 穹顶中脊雕花锁石铁环（z = -0.75, y = 8.05）
    const boss = new THREE.Mesh(vaultBossRingGeo, mats.forgedIron);
    boss.rotation.x = Math.PI * 0.5;
    boss.position.set(ax, 8.02, -0.75);
    midGroup.add(boss);

    // 拱间高处锻铁抗拉系杆（串联六道拱肋，强化古堡石窟力学质感）
    if (i < ARCH_PIER_XS.length - 1) {
      const midX = (ax + ARCH_PIER_XS[i + 1]) * 0.5;
      const rod = new THREE.Mesh(tieRodGeo, mats.forgedIron);
      rod.position.set(midX, 5.92, -4.65);
      midGroup.add(rod);
    }
  }

  // 2c. 补建右侧孤悬火把 (11.4, 3.05, -4.72) 后方的粗石+锻铁支撑壁柱，彻底根除火把悬空
  const torchPierG = new THREE.Group();
  torchPierG.position.set(11.4, 0, -4.92);
  const tpBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.34, 0.56)), mats.cobbleCradle);
  tpBase.position.y = 0.17;
  const tpShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 3.25, 0.38)), mats.ashlarDark);
  tpShaft.position.y = 1.95;
  const tpCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.22, 0.50)), mats.ashlarTrim);
  tpCap.position.y = 3.62;
  const tpBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.09, 0.44)), mats.forgedIron);
  tpBand.position.y = 1.65;
  torchPierG.add(tpBase, tpShaft, tpCap, tpBand);
  midGroup.add(torchPierG);

  // 2d. 4 座下排百年橡木巨桶石砌托座与铁艺锚固抱角（消除木枕直落石板单薄感）
  const lowerBarrels = [
    { x: -10.7, z: -4.05, ry: 0.12, s: 1.0 },
    { x: -8.1, z: -4.12, ry: 0.04, s: 0.96 },
    { x: -4.8, z: -3.55, ry: 0.0, s: 1.08 },
    { x: -2.05, z: -4.08, ry: -0.08, s: 0.98 },
  ];
  const cradleSlabGeo = tracker.geo(new THREE.BoxGeometry(1.76, 0.12, 1.64));
  const cradleIronGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.18, 0.32));

  for (let i = 0; i < lowerBarrels.length; i++) {
    const lb = lowerBarrels[i];
    const cg = new THREE.Group();
    cg.position.set(lb.x, 0, lb.z);
    cg.rotation.y = lb.ry;
    cg.scale.setScalar(lb.s);

    const slab = new THREE.Mesh(cradleSlabGeo, mats.cobbleCradle);
    slab.position.y = 0.055;
    slab.receiveShadow = true;
    cg.add(slab);

    [[-0.78, -0.58], [0.78, -0.58], [-0.78, 0.58], [0.78, 0.58]].forEach(([ix, iz]) => {
      const bracket = new THREE.Mesh(cradleIronGeo, mats.forgedIron);
      bracket.position.set(ix, 0.12, iz);
      cg.add(bracket);
    });
    midGroup.add(cg);
  }

  // 上层叠桶木梁增设胡桃木 PBR 托梁倒角与锻铁箍头
  [-9.4, -3.4].forEach((gx) => {
    const capL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.32, 0.12, 0.28)), mats.agedWalnut);
    capL.position.set(gx, 1.62, -3.72);
    const capR = capL.clone();
    capR.position.z = -4.68;
    const strapL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.24, 1.24)), mats.forgedIron);
    strapL.position.set(gx - 1.48, 1.70, -4.20);
    const strapR = strapL.clone();
    strapR.position.x = gx + 1.48;
    midGroup.add(capL, capR, strapL, strapR);
  });

  // 2e. 初代公爵石碑前低矮雕花石桩与锻铁垂链护栏（x=3.8, z=-2.36，庄严框景且绝不挡碑文与 [E]）
  const bollardProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.17, 0.0),
    new THREE.Vector2(0.16, 0.10),
    new THREE.Vector2(0.11, 0.18),
    new THREE.Vector2(0.095, 0.56),
    new THREE.Vector2(0.135, 0.64),
    new THREE.Vector2(0.09, 0.72),
    new THREE.Vector2(0.002, 0.76),
  ];
  const bollardGeo = tracker.geo(new THREE.LatheGeometry(bollardProfile, 10));
  [2.52, 5.08].forEach((bx) => {
    const bol = new THREE.Mesh(bollardGeo, mats.ashlarTrim);
    bol.position.set(bx, 0, -2.38);
    bol.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.018, 6, 14)), mats.forgedIron);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(bx, 0.58, -2.38);
    midGroup.add(bol, collar);
    addContactShadow(bx, -2.38, 0.58, 0.58, 0.44);
  });
  const steleChainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.58, 0.58, -2.38),
    new THREE.Vector3(3.18, 0.44, -2.36),
    new THREE.Vector3(3.80, 0.39, -2.35),
    new THREE.Vector3(4.42, 0.44, -2.36),
    new THREE.Vector3(5.02, 0.58, -2.38),
  ]);
  const steleChain = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(steleChainCurve, 18, 0.018, 6, false)),
    mats.forgedIron
  );
  midGroup.add(steleChain);

  // =========================================================================
  // 3. R4 潮湿石板高光反光水镜（H.createWetPuddleMirror）
  //    布局于滴酒桶区、中央冷暖光交汇主道、石碑冷光区与厨房暗阶排水口
  // =========================================================================
  const puddleSpecs = [
    { x: -4.80, z: -1.65, rx: 1.32, rz: 0.76, color: 0x90b4dc, alwaysRipple: true, seed: 11 },
    { x: -0.35, z: 0.48, rx: 1.82, rz: 0.90, color: 0x7cb0e6, alwaysRipple: true, seed: 23 },
    { x: 4.35, z: -0.35, rx: 1.52, rz: 0.82, color: 0x6baee8, alwaysRipple: true, seed: 37 },
    { x: -11.80, z: 0.35, rx: 1.40, rz: 0.78, color: 0x9ab4d2, alwaysRipple: false, seed: 53 },
  ];
  const wetPuddles = [];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const pm = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: 0.76,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: ps.alwaysRipple,
      y: 0.019,
    });
    pm.position.set(ps.x, 0, ps.z);
    group.add(pm);
    wetPuddles.push(pm);
  }

  // =========================================================================
  // 4. R4 全景接地接触阴影贴片（H.createContactShadowDecal）：全量覆盖，零悬浮感
  // =========================================================================

  // 4a. 全部 6 根后壁主石墩 + 新增右侧火把石柱底部
  for (let i = 0; i < ARCH_PIER_XS.length; i++) {
    addContactShadow(ARCH_PIER_XS[i], -5.32, 1.95, 1.92, 0.52, { shape: 'rect', y: 0.009 });
  }
  addContactShadow(11.4, -4.92, 1.05, 0.95, 0.48, { shape: 'rect', y: 0.009 });

  // 4b. 4 座下排百年橡木巨桶石托座 + 各座前端滴酒木盆
  for (let i = 0; i < lowerBarrels.length; i++) {
    const lb = lowerBarrels[i];
    addContactShadow(lb.x, lb.z, 2.25 * lb.s, 2.15 * lb.s, 0.52, { shape: 'rect', y: 0.009, rotY: lb.ry });
    const tubX = lb.x + Math.sin(lb.ry) * 1.24 * lb.s;
    const tubZ = lb.z + Math.cos(lb.ry) * 1.24 * lb.s;
    addContactShadow(tubX, tubZ, 0.88 * lb.s, 0.88 * lb.s, 0.44, { shape: 'oval', y: 0.01 });
  }

  // 4c. 2 座立式苹果白兰地小木桶
  addContactShadow(-12.5, -3.15, 1.22, 1.22, 0.48);
  addContactShadow(8.6, -4.05, 1.22, 1.22, 0.48);

  // 4d. 4 座高大储酒格架底部
  [
    { x: -12.45, z: -5.05, w: 2.55 },
    { x: -6.45, z: -5.05, w: 2.55 },
    { x: 0.45, z: -5.05, w: 2.98 },
    { x: 7.45, z: -4.95, w: 2.55 },
  ].forEach((rk) => {
    addContactShadow(rk.x, rk.z, rk.w, 1.15, 0.50, { shape: 'rect', y: 0.009 });
  });

  // 4e. 既有品酒账簿台 + 5 座储藏木箱
  addContactShadow(-8.8, -2.65, 1.78, 1.28, 0.50, { shape: 'rect', y: 0.009 });
  [
    [-11.8, -2.8, 1.15, 1.15, 0.2],
    [9.4, -3.55, 1.28, 1.18, -0.18],
    [10.25, -3.75, 1.05, 1.05, 0.28],
    [-13.4, 3.85, 0.96, 0.88, 0.35],
    [11.4, 4.05, 0.94, 0.86, -0.28],
  ].forEach(([cx, cz, cw, cd, ry]) => {
    addContactShadow(cx, cz, cw, cd, 0.46, { shape: 'rect', y: 0.009, rotY: ry });
  });

  // 4f. 初代公爵封印碑文石柱（外方软影 + 内核咬地影）
  addContactShadow(3.8, -3.2, 2.75, 1.85, 0.54, { shape: 'rect', y: 0.009 });
  addContactShadow(3.8, -3.2, 1.85, 1.18, 0.36, { shape: 'oval', y: 0.011 });

  // 4g. 第三排松动暗砖墙石柱基底 + 厨房石阶基部 + 长廊暗阶小门基部
  addContactShadow(13.8, -1.25, 5.4, 1.65, 0.50, { shape: 'rect', y: 0.009, rotY: -0.58 });
  addContactShadow(-14.8, -1.45, 2.95, 2.45, 0.46, { shape: 'rect', y: 0.009 });
  addContactShadow(-15.6, 1.45, 1.45, 2.15, 0.46, { shape: 'rect', y: 0.009 });

  // 4h. 前景双联石柱加强接触阴影 + 东西侧墙根柔和阴角带
  [-17.06, -5.88, 5.88, 17.06].forEach((px) => {
    addContactShadow(px, frontArchZ, 2.05, 1.38, 0.50, { shape: 'rect', y: 0.009 });
  });
  addContactShadow(-16.2, -0.4, 1.15, 11.4, 0.32, { shape: 'rect', y: 0.007 });
  addContactShadow(16.0, -0.4, 1.15, 11.4, 0.32, { shape: 'rect', y: 0.007 });

  // =========================================================================
  // 5. 零 GC 帧更新：地下微风布幔轻摆 + 水镜冷暖涟漪呼吸
  // =========================================================================
  const draftEnv = { windStrength: 0.20 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;

    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < swayingFabrics.length; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }

    for (let i = 0; i < wetPuddles.length; i++) {
      wetPuddles[i].update(elapsed + i * 0.55, e);
    }
    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
