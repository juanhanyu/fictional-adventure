/**
 * js/world3d/layers/ice_class/near.js
 * Squad S6 近景框景、中景建筑精修与接触阴影层 — 圣阿斯拉 · 冰系八座静室（ice_class）
 *
 * 零 import 规范：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 可逆精修替换：将 scenes/ice_class.js 中 16 枚硬圆锥吊灯烛焰替换为车制泪滴冰金晶焰+柔光晕，
 *    将 4 幅单面硬纸片挂旗替换为 3D 垂褶圣阿斯拉纹章旗（H.createDrapedFabricBanner），
 *    并隐藏高窗原粗直棂与圆环以免与斜角哥特窗肋穿模（dispose() 100% 复原）。
 * 2. R2 电影级前景冰晶棱柱与雪瓷石拱框景（z = 4.10 > walkBounds.maxZ + 0.5）：
 *    五跨连续斜角雪瓷哥特石拱（中央主跨净宽 10.4m，完整留空 hero/near/props/far 四机位视野）
 *    + 多面体凝霜冰棱柱群与银线框角，营造通透 HD-2D 移轴前景虚化。
 * 3. R3 中景静室立面解积木化：4 扇高窗斜角哥特窗框与四叶草窗肋、窗台滴水冰棱、中央玫瑰花窗石辐、
 *    PBR ashlar/marble 凹凸粗糙度护墙浮雕板与壁柱线脚、艾诺讲台雪瓷镶银雕花台沿。
 * 4. R4 清冽薄冰霜镜面（H.createWetPuddleMirror）、地毯银铜压条与全员静谧接触阴影扎根
 *    （八座研习台与座椅、艾诺讲台、寒晶棱镜、冰墙阵盘、测温柱、壁柱、窗根与霜晶底座全覆盖）。
 */

const BACK_WALL_Z = -11.6;
const WIN_XS = [-15.5, -9.5, 9.5, 15.5];
const PILASTER_XS = [-18.5, -12.6, -6.4, 6.4, 12.6, 18.5];
const SEAT_COORDS = [
  { x: -7.2, z: -4.6 },
  { x: -3.2, z: -4.6 },
  { x: 3.2, z: -4.6 },
  { x: 7.2, z: -4.6 },
  { x: -7.2, z: -7.4 },
  { x: -3.2, z: -7.4 },
  { x: 3.2, z: -7.4 },
  { x: 7.2, z: -7.4 },
];

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_class_layer_near';

  // dispose() 时 100% 无损恢复对 built.group 所做的任何可见性或挂载改动
  const restorers = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15,
    maxX: 15,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.10），同时完美契合穹顶拱高（y = 9.37m）
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.5, 4.1);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const safeTex = (fn) => { try { return fn(); } catch (_) { return null; } };
  const ashlarBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const ashlarRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);
  const marbleBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.marble);
  const marbleRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble);
  const glowTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  // =========================================================================
  // 共享雪瓷与冰银 PBR 材质库（全部由 tracker 统一释放）
  // =========================================================================
  const mats = {
    ashlarPorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6effa,
      bumpMap: ashlarBump,
      bumpScale: 0.03,
      roughnessMap: ashlarRough,
      roughness: 0.6,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd5e3f3,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.54,
      metalness: 0.08,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f6,
      bumpMap: cloneRepeatMap(ashlarBump, 16, 1),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(ashlarRough, 16, 1),
      roughness: 0.62,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      bumpMap: marbleBump,
      bumpScale: 0.022,
      roughnessMap: marbleRough,
      roughness: 0.24,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f6,
      bumpMap: marbleBump,
      bumpScale: 0.026,
      roughnessMap: marbleRough,
      roughness: 0.3,
      metalness: 0.08,
    })),
    frostSlate: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2a3f57,
      bumpMap: ashlarBump,
      bumpScale: 0.02,
      roughness: 0.5,
      metalness: 0.16,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1f,
      roughness: 0.44,
      metalness: 0.08,
    })),
    brushedSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2eeff,
      roughness: 0.18,
      metalness: 0.9,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4ca82,
      roughness: 0.26,
      metalness: 0.88,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7b6a52,
      roughness: 0.36,
      metalness: 0.82,
    })),
    crystalPrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xcff2ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.26,
      roughness: 0.05,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.82,
    })),
    crystalEdge: tracker.mat(new THREE.LineBasicMaterial({
      color: 0xf0f9ff,
      transparent: true,
      opacity: 0.72,
    })),
    icicleMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.18,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.76,
    })),
  };

  // 垂褶布料句柄（用于零 GC 轻风呼吸微摆）
  const swayingFabrics = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  // 便捷接触阴影构建器
  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.008, rotY = 0, color = 0x101c2e } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 0. 可逆精修替换：消除既有吊灯硬圆锥烛焰、单面纸片挂旗与粗直窗棂（dispose 100% 还原）
  // =========================================================================
  const chandelierFlames = [];
  const teardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.025),
    new THREE.Vector2(0.036, 0.065),
    new THREE.Vector2(0.02, 0.115),
    new THREE.Vector2(0.006, 0.155),
    new THREE.Vector2(0.002, 0.172),
  ], 10));
  const teardropMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff4cf,
    transparent: true,
    opacity: 0.94,
  }));
  const teardropCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f6ff,
    transparent: true,
    opacity: 0.85,
  }));

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    const coneFlamesToUpgrade = [];
    const flatBannerParents = new Set();
    const crudeWindowPieces = [];

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // a) 吊灯硬圆锥火焰：ConeGeometry(0.045, 0.14, 6) 位于 y ≈ 7.48, z ≈ -4.4
      if (
        gType === 'ConeGeometry' &&
        Math.abs((params.radius || 0) - 0.045) < 0.01 &&
        Math.abs((params.height || 0) - 0.14) < 0.02 &&
        tmpWorld.y > 6.5 &&
        tmpWorld.y < 8.5
      ) {
        coneFlamesToUpgrade.push(obj);
        return;
      }

      // b) 后墙 4 幅单面硬纸片挂旗：PlaneGeometry(1.12, 2.55) at z ≈ -11.12
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 1.12) < 0.06 &&
        Math.abs((params.height || 0) - 2.55) < 0.08 &&
        Math.abs(tmpWorld.z - (-11.12)) < 0.25 &&
        obj.parent &&
        obj.parent !== built.group
      ) {
        flatBannerParents.add(obj.parent);
        return;
      }

      // c) 高窗内部原粗直立中棂 BoxGeometry(0.08, 6.1, 0.14) 与粗圆环 TorusGeometry(1.326, 0.16)
      if (
        Math.abs(tmpWorld.z - (-11.35)) < 0.3 &&
        tmpWorld.y > 3.5 &&
        tmpWorld.y < 9.0
      ) {
        if (
          gType === 'BoxGeometry' &&
          Math.abs((params.width || 0) - 0.08) < 0.02 &&
          Math.abs((params.height || 0) - 6.1) < 0.1
        ) {
          crudeWindowPieces.push(obj);
        } else if (
          gType === 'TorusGeometry' &&
          Math.abs((params.radius || 0) - 1.326) < 0.08 &&
          Math.abs((params.tube || 0) - 0.16) < 0.04
        ) {
          crudeWindowPieces.push(obj);
        }
      }
    });

    // 替换 16 枚硬圆锥烛焰为车制柔光冰金泪滴焰 + 光晕精灵（挂载于原吊灯父节点以跟随优雅微晃，dispose 完整卸载）
    for (let i = 0; i < coneFlamesToUpgrade.length; i++) {
      const cone = coneFlamesToUpgrade[i];
      hideTemporarily(cone);
      const parent = cone.parent;
      if (!parent) continue;

      const wrap = new THREE.Group();
      wrap.position.set(cone.position.x, cone.position.y - 0.06, cone.position.z);

      const outerFlame = new THREE.Mesh(teardropGeo, teardropMat);
      const innerCore = new THREE.Mesh(teardropGeo, teardropCoreMat);
      innerCore.scale.set(0.55, 0.52, 0.55);
      innerCore.position.y = 0.015;

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffe9b6,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.08;
      halo.scale.set(0.52, 0.52, 1);

      const frostAuraMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const frostAura = new THREE.Sprite(frostAuraMat);
      frostAura.position.y = 0.08;
      frostAura.scale.set(0.86, 0.86, 1);

      wrap.add(outerFlame, innerCore, halo, frostAura);
      parent.add(wrap);
      restorers.push(() => { parent.remove(wrap); });
      chandelierFlames.push({ outerFlame, halo, haloMat, frostAuraMat, phase: i * 0.92 });
    }

    // 隐藏 4 幅单面纸片挂旗并在原位替换为 3D 垂褶圣阿斯拉纹章旗
    flatBannerParents.forEach((bp) => hideTemporarily(bp));

    // 隐藏将被斜角哥特窗框优雅替代的粗中棂与粗圆环
    for (let i = 0; i < crudeWindowPieces.length; i++) {
      hideTemporarily(crudeWindowPieces[i]);
    }
  }

  // =========================================================================
  // 1. R2 电影级前景冰晶棱柱与雪瓷石拱框景（z = frontArchZ = 4.10 > walkBounds.maxZ + 0.5）
  //    中央主跨净宽 10.4m（x ∈ [-5.20, +5.20]），精准留空中央通道与 hero/near/props/far 四机位视野，
  //    左右拱柱与凝霜冰棱柱群恰好落在 hero 画面外缘 8% 形成柔焦晶莹前景画框！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'ice_class_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -18.8, width: 4.16, fw: 0.48 },
    { x: -10.92, width: 10.4, fw: 0.52 },
    { x: 0.0, width: 10.4, fw: 0.52 },
    { x: 10.92, width: 10.4, fw: 0.52 },
    { x: 18.8, width: 4.16, fw: 0.48 },
  ];

  frontArchSpecs.forEach((spec) => {
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 9.15,
      frameWidth: spec.fw,
      depth: 0.52,
      springRatio: 0.66,
      color: 0xe6f0fa,
      accentColor: 0xd8ecff,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  });

  // 双联石柱接缝处雪瓷大理石线脚、银霜柱头、拱肩冰星饰徽与无缝穹顶檐口
  const coupledPierXs = [-16.38, -5.46, 5.46, 16.38];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 6.0, 0.72));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.84));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.26, 0.84));
  const seamSilverBandGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.065, 0.88));
  const spandrelStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.22, 0));

  coupledPierXs.forEach((px) => {
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 3.0, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.ashlarTrim);
    cap.position.set(px, 6.04, frontArchZ);
    const silverBand = new THREE.Mesh(seamSilverBandGeo, mats.brushedSilver);
    silverBand.position.set(px, 6.2, frontArchZ);
    const star = new THREE.Mesh(spandrelStarGeo, mats.crystalPrism);
    star.position.set(px, 8.28, frontArchZ + 0.36);
    star.scale.set(0.88, 1.42, 0.46);
    const starRim = new THREE.Mesh(spandrelStarGeo, mats.brushedSilver);
    starRim.position.set(px, 8.28, frontArchZ + 0.3);
    starRim.scale.set(1.12, 1.65, 0.25);
    fgGroup.add(shaft, base, cap, silverBand, star, starRim);
  });

  // 前景顶部连续雪瓷拱肩檐口横带（严丝合缝衔接 z = 4.10 处的 y = 9.37 穹顶弧面）
  const fgCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.2, 0.34, 0.76)), mats.ashlarFrieze);
  fgCornice.position.set(0, 9.22, frontArchZ);
  const fgSilverFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.4, 0.065, 0.82)), mats.brushedSilver);
  fgSilverFillet.position.set(0, 9.04, frontArchZ);
  fgGroup.add(fgCornice, fgSilverFillet);

  // 前景多面体凝霜冰晶棱柱簇 + 银线角框（精准落于中央与翼跨柱脚，绝不侵占 |x| < 4.78 中央通道）
  const fgCrystalClusters = [];
  const fgPrismPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.42, 0.52, 0.38, 8));
  const fgPrismRimGeo = tracker.geo(new THREE.TorusGeometry(0.43, 0.022, 8, 20));
  fgPrismRimGeo.rotateX(Math.PI * 0.5);

  function buildForegroundCrystalSpireGroup(inwardDir) {
    const cg = new THREE.Group();
    const plinth = new THREE.Mesh(fgPrismPlinthGeo, mats.marblePlinth);
    plinth.position.y = 0.19;
    const rim = new THREE.Mesh(fgPrismRimGeo, mats.brushedSilver);
    rim.position.y = 0.38;
    cg.add(plinth, rim);

    // 5 根错落有致的六角斜切冰晶棱柱（带锐利晶棱 EdgesGeometry 高光）
    const spireDefs = [
      { ox: 0.0, oz: 0.0, r: 0.15, h: 1.72, rx: 0.06, rz: -inwardDir * 0.09 },
      { ox: inwardDir * 0.19, oz: 0.08, r: 0.11, h: 1.24, rx: 0.14, rz: -inwardDir * 0.24 },
      { ox: -inwardDir * 0.15, oz: 0.14, r: 0.10, h: 1.08, rx: 0.18, rz: inwardDir * 0.14 },
      { ox: inwardDir * 0.14, oz: -0.14, r: 0.095, h: 0.96, rx: -0.14, rz: -inwardDir * 0.18 },
      { ox: inwardDir * 0.28, oz: 0.02, r: 0.075, h: 0.72, rx: 0.08, rz: -inwardDir * 0.36 },
    ];
    for (let i = 0; i < spireDefs.length; i++) {
      const sd = spireDefs[i];
      const sub = new THREE.Group();
      sub.position.set(sd.ox, 0.36, sd.oz);
      sub.rotation.set(sd.rx, i * 0.55, sd.rz);

      const shaftH = sd.h * 0.74;
      const tipH = sd.h * 0.26;
      const shaftGeo = tracker.geo(new THREE.CylinderGeometry(sd.r * 0.72, sd.r * 1.06, shaftH, 6));
      const tipGeo = tracker.geo(new THREE.ConeGeometry(sd.r * 0.72, tipH, 6));
      const shaft = new THREE.Mesh(shaftGeo, mats.crystalPrism);
      shaft.position.y = shaftH * 0.5;
      const tip = new THREE.Mesh(tipGeo, mats.crystalPrism);
      tip.position.y = shaftH + tipH * 0.5;

      const edges = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(shaftGeo)), mats.crystalEdge);
      edges.position.y = shaftH * 0.5;

      sub.add(shaft, tip, edges);
      cg.add(sub);
    }

    // 棱柱群柔和冷蓝晕光精灵
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(inwardDir * 0.08, 1.18, 0.08);
    halo.scale.set(1.65, 2.25, 1);
    cg.add(halo);
    fgCrystalClusters.push({ group: cg, haloMat, phase: inwardDir * 1.3 });

    return cg;
  }

  [
    { x: -5.14, dir: 1 },
    { x: 5.14, dir: -1 },
    { x: -16.06, dir: 1 },
    { x: 16.06, dir: -1 },
  ].forEach((cs) => {
    const spireCluster = buildForegroundCrystalSpireGroup(cs.dir);
    spireCluster.position.set(cs.x, 0, frontArchZ - 0.14);
    fgGroup.add(spireCluster);
    addContactShadow(cs.x, frontArchZ - 0.14, 1.28, 1.28, 0.42, { shape: 'oval', y: 0.008 });
  });

  // 前景拱肩上缘银线框角与悬垂六角冰晶吊坠（丰富中央拱门左右上角晶莹框景）
  const dropGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  dropGeo.scale(0.62, 1.85, 0.62);
  [-1, 1].forEach((side) => {
    const cornerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 5.06, 5.95, frontArchZ - 0.28),
      new THREE.Vector3(side * 4.76, 6.45, frontArchZ - 0.26),
      new THREE.Vector3(side * 4.18, 7.12, frontArchZ - 0.26),
      new THREE.Vector3(side * 3.25, 7.75, frontArchZ - 0.28),
    ]);
    const silverArc = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(cornerCurve, 18, 0.022, 8, false)),
      mats.brushedSilver
    );
    fgGroup.add(silverArc);

    [
      [side * 4.78, 6.18, 0.85],
      [side * 4.46, 6.62, 1.05],
      [side * 4.02, 7.04, 0.92],
    ].forEach(([dx, dy, sc]) => {
      const drop = new THREE.Mesh(dropGeo, mats.crystalPrism);
      drop.position.set(dx, dy, frontArchZ - 0.26);
      drop.scale.setScalar(sc);
      fgGroup.add(drop);
    });
  });

  // 前景侧跨冰蓝银边垂坠窄帷幕（严格位于中央拱柱外侧 |x| >= 6.08，绝不侵占中央视野）
  const fgCurtainConfigs = [
    { x: -17.05, w: 0.88, phase: 0.5 },
    { x: -6.12, w: 0.88, phase: 1.7 },
    { x: 6.12, w: 0.88, phase: 2.9 },
    { x: 17.05, w: 0.88, phase: 4.1 },
  ];
  const fgCurtainZ = frontArchZ - 0.48;
  fgCurtainConfigs.forEach((cc) => {
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 5.2,
      primaryColor: '#1a4594',
      accentColor: '#d8efff',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.12,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 3.05, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.55);
  });

  // =========================================================================
  // 2. R3 中景静室立面解积木化：哥特尖拱霜窗肋、玫瑰花窗石辐、护墙浮雕、壁柱与讲台雕花
  // =========================================================================
  const facadeGroup = new THREE.Group();
  facadeGroup.name = 'ice_class_near_midground_facade';
  group.add(facadeGroup);

  // 2a. 4 扇哥特霜花高窗增补斜角哥特尖拱窗框、四叶草石肋与冰晶滴水窗台
  const sillIcicleGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.22, 5));
  sillIcicleGeo.rotateX(Math.PI);

  WIN_XS.forEach((wx, wIdx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.52,
      height: 7.45,
      frameWidth: 0.22,
      depth: 0.22,
      springRatio: 0.78,
      color: 0xe6f0fa,
      accentColor: 0xd8ecff,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.9, -11.22);
    facadeGroup.add(winArch);

    // 多阶雕花雪瓷窗台托檐与银霜滴水线
    const sillUpper = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.32, 0.12, 0.52)),
      mats.marbleRelief
    );
    sillUpper.position.set(wx, 1.88, -11.2);
    const sillLower = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.16, 0.1, 0.42)),
      mats.ashlarTrim
    );
    sillLower.position.set(wx, 1.77, -11.24);
    const sillSilver = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.36, 0.032, 0.55)),
      mats.brushedSilver
    );
    sillSilver.position.set(wx, 1.95, -11.19);
    facadeGroup.add(sillUpper, sillLower, sillSilver);

    // 窗台下沿细密晶莹冰晶滴水线（7 枚错落微冰棱）
    for (let k = -3; k <= 3; k++) {
      const ic = new THREE.Mesh(sillIcicleGeo, mats.icicleMat);
      const lenSc = 0.62 + ((wIdx * 3 + Math.abs(k) * 2) % 4) * 0.22;
      ic.position.set(wx + k * 0.42, 1.72 - 0.09 * lenSc, -11.02);
      ic.scale.set(0.85, lenSc, 0.85);
      facadeGroup.add(ic);
    }
  });

  // 2b. 中央哥特冰蓝玫瑰花窗（x = 0, y = 7.65, z = -11.22）立体石环与 12 道冰银花窗辐肋
  const roseStoneGroup = new THREE.Group();
  roseStoneGroup.position.set(0, 7.65, -11.2);
  const roseOuterRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.04, 0.18, 12, 40)),
    mats.ashlarPorcelain
  );
  const roseInnerRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.12, 0.065, 10, 32)),
    mats.marbleRelief
  );
  const roseSilverFillet = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.94, 0.032, 8, 40)),
    mats.brushedSilver
  );
  roseSilverFillet.position.z = 0.1;
  const roseCenterBoss = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.24, 0)),
    mats.crystalPrism
  );
  roseCenterBoss.scale.set(1.0, 1.0, 0.55);
  roseCenterBoss.position.z = 0.06;
  roseStoneGroup.add(roseOuterRing, roseInnerRing, roseSilverFillet, roseCenterBoss);

  const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 1.88, 6));
  const foilGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.026, 6, 14));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sp = new THREE.Mesh(spokeGeo, mats.ashlarTrim);
    sp.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0.02);
    sp.rotation.z = a + Math.PI * 0.5;
    roseStoneGroup.add(sp);
    if (i % 2 === 0) {
      const foil = new THREE.Mesh(foilGeo, mats.brushedSilver);
      foil.position.set(Math.cos(a) * 1.54, Math.sin(a) * 1.54, 0.04);
      roseStoneGroup.add(foil);
    }
  }
  facadeGroup.add(roseStoneGroup);

  // 2c. 后墙 PBR marble/ashlar 护墙浮雕镶板、6 根壁柱精修线脚与上檐哥特石雕齿饰
  const dadoPanels = [
    { x: -21.2, w: 3.1, y: 1.24, h: 1.54 },
    { x: -15.5, w: 2.8, y: 1.04, h: 1.12 },
    { x: -12.6, w: 1.9, y: 1.24, h: 1.54 },
    { x: -9.5, w: 2.8, y: 1.04, h: 1.12 },
    { x: -5.0, w: 1.85, y: 1.24, h: 1.54 },
    { x: 5.0, w: 1.85, y: 1.24, h: 1.54 },
    { x: 9.5, w: 2.8, y: 1.04, h: 1.12 },
    { x: 12.6, w: 1.9, y: 1.24, h: 1.54 },
    { x: 15.5, w: 2.8, y: 1.04, h: 1.12 },
    { x: 21.2, w: 3.1, y: 1.24, h: 1.54 },
  ];
  const dadoStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));

  dadoPanels.forEach((dp) => {
    const outer = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dp.w, dp.h, 0.055)),
      mats.marblePlinth
    );
    outer.position.set(dp.x, dp.y, -11.55);
    const inner = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dp.w - 0.22, dp.h - 0.22, 0.072)),
      mats.marbleRelief
    );
    inner.position.set(dp.x, dp.y, -11.54);
    facadeGroup.add(outer, inner);

    const hx = (dp.w - 0.34) * 0.5;
    const hy = (dp.h - 0.34) * 0.5;
    [[-hx, hy], [hx, hy], [-hx, -hy], [hx, -hy]].forEach(([ox, oy]) => {
      const stud = new THREE.Mesh(dadoStudGeo, mats.brushedSilver);
      stud.position.set(dp.x + ox, dp.y + oy, -11.495);
      facadeGroup.add(stud);
    });
  });

  // 6 根后墙壁柱增补八角大理石柱脚台沿、两侧凹槽细石肋、冰银束环与石雕托架
  const pilBaseGeo = tracker.geo(new THREE.BoxGeometry(1.06, 0.16, 1.04));
  const pilRibGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.06, 7.1, 8));
  const pilSilverRingGeo = tracker.geo(new THREE.TorusGeometry(0.36, 0.026, 8, 16));
  pilSilverRingGeo.rotateX(Math.PI * 0.5);
  const pilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.96, 0.36, 0.98));

  PILASTER_XS.forEach((px) => {
    const baseCollar = new THREE.Mesh(pilBaseGeo, mats.marblePlinth);
    baseCollar.position.set(px, 0.08, -11.18);
    const ribL = new THREE.Mesh(pilRibGeo, mats.ashlarPorcelain);
    ribL.position.set(px - 0.26, 3.85, -11.08);
    const ribR = new THREE.Mesh(pilRibGeo, mats.ashlarPorcelain);
    ribR.position.set(px + 0.26, 3.85, -11.08);
    const midRing = new THREE.Mesh(pilSilverRingGeo, mats.brushedSilver);
    midRing.position.set(px, 2.38, -11.24);
    const topRing = new THREE.Mesh(pilSilverRingGeo, mats.brushedSilver);
    topRing.position.set(px, 7.42, -11.24);
    const corbel = new THREE.Mesh(pilCorbelGeo, mats.ashlarTrim);
    corbel.position.set(px, 7.82, -11.18);
    facadeGroup.add(baseCollar, ribL, ribR, midRing, topRing, corbel);
  });

  // 后墙顶檐下方连续哥特石雕齿饰（InstancedMesh 单批次高效渲染）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.2));
    const dentilXs = [];
    for (let dx = -24.8; dx <= 24.8; dx += 0.62) dentilXs.push(dx);
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 10.36, -11.28);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    const upperSilverLine = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(50.8, 0.045, 0.44)),
      mats.brushedSilver
    );
    upperSilverLine.position.set(0, 10.46, -11.34);
    facadeGroup.add(dentilInst, upperSilverLine);
  }

  // 2d. 魔导黑板（x = 0, y = 3.4, z = -11.32）雕花顶冠檐饰与四角霜银徽钉
  const boardCrown = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(7.92, 0.16, 0.28)),
    mats.walnutTrim
  );
  boardCrown.position.set(0, 5.22, -11.28);
  const boardSilverTrim = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(7.96, 0.04, 0.3)),
    mats.brushedSilver
  );
  boardSilverTrim.position.set(0, 5.14, -11.26);
  const boardCenterCrest = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.16, 0)),
    mats.crystalPrism
  );
  boardCenterCrest.scale.set(1.2, 0.85, 0.45);
  boardCenterCrest.position.set(0, 5.36, -11.22);
  facadeGroup.add(boardCrown, boardSilverTrim, boardCenterCrest);

  const boardStudGeo = tracker.geo(new THREE.CylinderGeometry(0.06, 0.068, 0.04, 8));
  boardStudGeo.rotateX(Math.PI * 0.5);
  [[-3.68, 5.02], [3.68, 5.02], [-3.68, 1.78], [3.68, 1.78]].forEach(([bx, by]) => {
    const st = new THREE.Mesh(boardStudGeo, mats.brushedSilver);
    st.position.set(bx, by, -11.22);
    facadeGroup.add(st);
  });

  // 2e. 艾诺讲台（x = -3.8, z = -3.2）雪瓷镶银雕花台沿与棱柱饰边精修
  const lecUpgrade = new THREE.Group();
  lecUpgrade.position.set(-3.8, 0, -3.2);

  // 两级雪瓷台阶包边与银霜压沿
  const lecStepTrim = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.78, 0.045, 1.3)),
    mats.marbleRelief
  );
  lecStepTrim.position.y = 0.162;
  const lecStepSilver = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.8, 0.02, 1.32)),
    mats.brushedSilver
  );
  lecStepSilver.position.y = 0.185;
  // 讲台正面雪瓷雕花框与四角银霜细柱
  const lecApronSlab = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.24, 0.12, 0.78)),
    mats.marblePlinth
  );
  lecApronSlab.position.y = 0.24;
  const lecUpperCollar = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.28, 0.1, 0.8)),
    mats.marbleRelief
  );
  lecUpperCollar.position.y = 1.12;
  const lecUpperSilver = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.3, 0.025, 0.82)),
    mats.brushedSilver
  );
  lecUpperSilver.position.y = 1.17;
  // 讲台正面中央六角冰晶纹章浮雕饰盘
  const lecCrestRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.16, 0.018, 8, 6)),
    mats.brushedSilver
  );
  lecCrestRing.position.set(0, 0.98, 0.44);
  const lecCrestGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.075, 0)),
    mats.crystalPrism
  );
  lecCrestGem.scale.set(0.9, 1.25, 0.45);
  lecCrestGem.position.set(0, 0.98, 0.45);
  lecUpgrade.add(lecStepTrim, lecStepSilver, lecApronSlab, lecUpperCollar, lecUpperSilver, lecCrestRing, lecCrestGem);

  // 讲台四角竖向雪瓷镶银细角柱
  const lecCornerGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.92, 8));
  [[-0.58, -0.35], [0.58, -0.35], [-0.58, 0.35], [0.58, 0.35]].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(lecCornerGeo, mats.marbleRelief);
    col.position.set(cx, 0.68, cz);
    lecUpgrade.add(col);
  });
  facadeGroup.add(lecUpgrade);

  // 2f. 左右侧廊屏风石墙（x = ±15.65）雪瓷护墙线条与基座托条（消除硬方块侧墙感）
  const sideButtressTrims = [
    { x: -15.4, z: -3.35, d: 1.34 },
    { x: -15.4, z: 2.95, d: 1.08 },
    { x: 15.4, z: -1.95, d: 2.08 },
    { x: 15.4, z: 2.45, d: 1.46 },
  ];
  sideButtressTrims.forEach((sb) => {
    const sideDir = sb.x < 0 ? 1 : -1;
    const panel = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.06, 2.2, sb.d - 0.24)),
      mats.marbleRelief
    );
    panel.position.set(sb.x + sideDir * 0.01, 1.45, sb.z);
    const plinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.18, 0.22, sb.d + 0.06)),
      mats.marblePlinth
    );
    plinth.position.set(sb.x + sideDir * 0.04, 0.11, sb.z);
    const capTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.22, 0.08, sb.d + 0.12)),
      mats.brushedSilver
    );
    capTrim.position.set(sb.x + sideDir * 0.04, 5.06, sb.z);
    facadeGroup.add(panel, plinth, capTrim);
  });

  // =========================================================================
  // 3. R6 圣阿斯拉冰蓝银霜纹章挂毯与垂褶锦旗（H.createDrapedFabricBanner, emblem: 'crystal'）
  //    ① 原位高精替换后墙 4 幅单面挂旗；② 补充东西侧廊实体石墙与前景外跨高处仪仗旗
  // =========================================================================
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'ice_class_near_frost_banners';
  group.add(tapestryGroup);

  const bannerSpecs = [
    // 后墙 4 幅高精替代挂旗（与原位 [-21.2, -5.0, 5.0, 21.2] 完全对齐）
    { x: -21.2, y: 6.02, z: -11.08, rotY: 0, style: 'banner', w: 1.24, h: 2.66, pleats: 3, fold: 0.075, phase: 0.3 },
    { x: -5.0, y: 6.02, z: -11.08, rotY: 0, style: 'banner', w: 1.22, h: 2.62, pleats: 3, fold: 0.075, phase: 1.4 },
    { x: 5.0, y: 6.02, z: -11.08, rotY: 0, style: 'banner', w: 1.22, h: 2.62, pleats: 3, fold: 0.075, phase: 2.5 },
    { x: 21.2, y: 6.02, z: -11.08, rotY: 0, style: 'banner', w: 1.24, h: 2.66, pleats: 3, fold: 0.075, phase: 3.6 },
    // 左右侧廊实墙挂毯（面向教室中央，完美避让左右 3 处侧门）
    { x: -15.26, y: 3.42, z: -3.35, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.06, h: 2.48, pleats: 4, fold: 0.065, phase: 0.9 },
    { x: 15.26, y: 3.42, z: -1.95, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.32, h: 2.58, pleats: 4, fold: 0.07, phase: 2.1 },
    // 前景外双联石柱高处仪仗冰霜旗
    { x: -16.38, y: 6.38, z: frontArchZ - 0.48, rotY: 0, style: 'banner', w: 0.74, h: 2.02, pleats: 3, fold: 0.058, phase: 1.1 },
    { x: 16.38, y: 6.38, z: frontArchZ - 0.48, rotY: 0, style: 'banner', w: 0.74, h: 2.02, pleats: 3, fold: 0.058, phase: 3.2 },
  ];

  bannerSpecs.forEach((bs) => {
    const b = H.createDrapedFabricBanner(tracker, {
      style: bs.style,
      width: bs.w,
      height: bs.h,
      primaryColor: '#1a4999',
      accentColor: '#d8efff',
      emblem: 'crystal',
      pleats: bs.pleats,
      foldDepth: bs.fold,
      swallowtail: bs.style === 'banner',
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    b.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) b.rotation.y = bs.rotY;
    tapestryGroup.add(b);
    registerFabric(b, bs.phase, bs.style === 'tapestry' ? 0.36 : 0.55);
  });

  // =========================================================================
  // 4. R4 清冽薄冰霜镜面（H.createWetPuddleMirror）+ 地毯银铜压条 + 全员接触阴影扎根
  // =========================================================================
  const frostMirrors = [];
  const mirrorSpecs = [
    // 四扇高窗落光区的薄霜冰镜反光面（严避长毯与座位腿）
    { x: -9.5, z: -9.35, rx: 1.65, rz: 1.05, op: 0.34, seed: 11 },
    { x: 9.5, z: -9.35, rx: 1.65, rz: 1.05, op: 0.34, seed: 23 },
    { x: -11.4, z: -5.8, rx: 1.45, rz: 0.95, op: 0.32, seed: 37 },
    { x: 11.4, z: -5.8, rx: 1.45, rz: 0.95, op: 0.32, seed: 49 },
    // 测温水晶柱四周的极寒凝霜镜面
    { x: 10.6, z: -3.0, rx: 1.55, rz: 1.25, op: 0.38, seed: 61 },
    // 前排步道外缘雪瓷砖上的细微霜华镜面（props / hero 镜头可赏柔和冷青倒影）
    { x: -6.1, z: 1.98, rx: 1.42, rz: 0.62, op: 0.3, seed: 73 },
    { x: 6.1, z: 1.98, rx: 1.42, rz: 0.62, op: 0.3, seed: 89 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const m = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: 0xbce6ff,
      opacity: ms.op,
      seed: ms.seed,
      ripples: false,
      alwaysRipple: false,
      y: 0.011,
    });
    m.position.set(ms.x, 0, ms.z);
    group.add(m);
    frostMirrors.push(m);
  }

  // 4b. 步行带长毯（z = 0.35, w = 26.5, d = 1.85）与中轴毯（x = 0, w = 2.5, d = 11.4）低矮银铜压条
  const rodGroup = new THREE.Group();
  rodGroup.name = 'ice_class_near_carpet_trim_rods';
  group.add(rodGroup);

  const walkRodXs = [-13.1, -9.6, -6.2, -2.8, 2.8, 6.2, 9.6, 13.1];
  const walkBarGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.94, 8));
  walkBarGeo.rotateX(Math.PI * 0.5);
  const walkBarInst = new THREE.InstancedMesh(walkBarGeo, mats.brushedSilver, walkRodXs.length);

  const finialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.024, 0.014),
    new THREE.Vector2(0.032, 0.036),
    new THREE.Vector2(0.016, 0.072),
    new THREE.Vector2(0.002, 0.092),
  ], 8));
  const clampGeo = tracker.geo(new THREE.BoxGeometry(0.085, 0.02, 0.1));

  const aisleRodZs = [-10.55, -8.2, -5.8, -1.65];
  const aisleBarGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 2.58, 8));
  aisleBarGeo.rotateZ(Math.PI * 0.5);
  const aisleBarInst = new THREE.InstancedMesh(aisleBarGeo, mats.brushedSilver, aisleRodZs.length);

  const totalEnds = (walkRodXs.length + aisleRodZs.length) * 2;
  const clampInst = new THREE.InstancedMesh(clampGeo, mats.antiqueBronze, totalEnds);
  const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, totalEnds);

  const dummy = new THREE.Object3D();
  let endIdx = 0;

  for (let i = 0; i < walkRodXs.length; i++) {
    const rx = walkRodXs[i];
    dummy.position.set(rx, 0.028, 0.35);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    walkBarInst.setMatrixAt(i, dummy.matrix);

    [-1, 1].forEach((side) => {
      const cz = 0.35 + side * 0.96;
      dummy.position.set(rx, 0.014, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      clampInst.setMatrixAt(endIdx, dummy.matrix);

      dummy.position.set(rx, 0.028, cz + side * 0.04);
      dummy.rotation.set(side * Math.PI * 0.5, 0, 0);
      dummy.updateMatrix();
      finialInst.setMatrixAt(endIdx, dummy.matrix);
      endIdx++;
    });
  }

  for (let i = 0; i < aisleRodZs.length; i++) {
    const rz = aisleRodZs[i];
    dummy.position.set(0, 0.029, rz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    aisleBarInst.setMatrixAt(i, dummy.matrix);

    [-1, 1].forEach((side) => {
      const cx = side * 1.28;
      dummy.position.set(cx, 0.014, rz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      clampInst.setMatrixAt(endIdx, dummy.matrix);

      dummy.position.set(cx + side * 0.04, 0.029, rz);
      dummy.rotation.set(0, 0, -side * Math.PI * 0.5);
      dummy.updateMatrix();
      finialInst.setMatrixAt(endIdx, dummy.matrix);
      endIdx++;
    });
  }

  walkBarInst.instanceMatrix.needsUpdate = true;
  aisleBarInst.instanceMatrix.needsUpdate = true;
  clampInst.instanceMatrix.needsUpdate = true;
  finialInst.instanceMatrix.needsUpdate = true;
  rodGroup.add(walkBarInst, aisleBarInst, clampInst, finialInst);

  // 4c. 全员接触阴影扎根（H.createContactShadowDecal）：彻底消除一切悬浮感！
  // ① 八座雪瓷研习台与八张配套座椅（主桌软影 + 座椅咬地影）
  SEAT_COORDS.forEach((seat) => {
    addContactShadow(seat.x, seat.z, 1.92, 1.18, 0.44, { shape: 'rect', y: 0.008 });
    addContactShadow(seat.x, seat.z - 0.58, 0.88, 0.88, 0.38, { shape: 'oval', y: 0.009 });
  });

  // ② 艾诺导师寒冰讲台（外层台阶软影 + 核心咬地影）
  addContactShadow(-3.8, -3.2, 2.22, 1.7, 0.48, { shape: 'rect', y: 0.008 });
  addContactShadow(-3.8, -3.2, 1.56, 1.08, 0.32, { shape: 'rect', y: 0.01 });

  // ③ 中央寒冰棱镜仪、共鸣门双柱、生根之冰演练阵盘、右侧测温水晶柱
  addContactShadow(0.0, -3.2, 2.32, 2.32, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(-1.92, -2.55, 0.96, 0.96, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(1.92, -2.55, 0.96, 0.96, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(5.4, -2.65, 4.58, 4.58, 0.34, { shape: 'oval', y: 0.007 });
  addContactShadow(10.6, -3.0, 1.72, 1.72, 0.44, { shape: 'oval', y: 0.009 });

  // ④ 6 根后墙壁柱与后墙根 / 窗下墙脚柔和连续影带
  PILASTER_XS.forEach((px) => {
    addContactShadow(px, -11.08, 1.44, 1.18, 0.44, { shape: 'rect', y: 0.008 });
  });
  for (let i = 0; i < 7; i++) {
    const segX = -19.5 + i * 6.5;
    addContactShadow(segX, -11.24, 6.8, 0.62, 0.3, { shape: 'rect', y: 0.007 });
  }

  // ⑤ 6 处墙角霜晶簇底座接触阴影
  [
    [-14.6, -10.2, 1.85],
    [14.6, -10.2, 1.9],
    [-14.8, 2.35, 1.28],
    [14.8, 2.25, 1.36],
    [-19.8, -9.8, 2.15],
    [19.8, -9.8, 2.15],
  ].forEach(([cx, cz, sz]) => {
    addContactShadow(cx, cz, sz, sz, 0.42, { shape: 'oval', y: 0.008 });
  });

  // ⑥ 左右两侧书架、4 处侧门与扶壁墙根、前景石柱与长毯两侧细微咬地影
  addContactShadow(-23.0, -6.2, 1.35, 3.25, 0.44, { shape: 'rect', y: 0.008 });
  addContactShadow(23.0, -6.2, 1.35, 3.25, 0.44, { shape: 'rect', y: 0.008 });
  addContactShadow(-15.25, 1.2, 0.92, 2.65, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(-15.25, -1.4, 0.92, 2.65, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(15.25, 0.4, 0.92, 2.75, 0.36, { shape: 'rect', y: 0.008 });
  [-21.4, -16.38, -5.46, 5.46, 16.38, 21.4].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.76, 1.24, 0.44, { shape: 'rect', y: 0.008 });
  });

  // 步行带长毯两侧柔和咬地影带
  for (let i = 0; i < 4; i++) {
    const sx = -9.9 + i * 6.6;
    addContactShadow(sx, -0.62, 6.8, 0.32, 0.24, { shape: 'rect', y: 0.007 });
    addContactShadow(sx, 1.32, 6.8, 0.32, 0.24, { shape: 'rect', y: 0.007 });
  }

  // =========================================================================
  // 5. 零 GC 帧更新：挂毯极轻呼吸、吊灯晶焰微颤、冰镜昼夜色调与前景冰棱柔光
  // =========================================================================
  const draftEnv = { windStrength: 0.18 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;

    // 5a. 垂褶布料轻柔呼吸（软渲染下隔帧交替更新顶点）
    const fn = swayingFabrics.length;
    if (fn > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < fn; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    // 5b. 吊灯车制泪滴冰金晶焰呼吸微颤
    const lampLevel = 0.72 + dusk * 0.36 + night * 0.52;
    for (let i = 0; i < chandelierFlames.length; i++) {
      const fl = chandelierFlames[i];
      const pulse = 0.9 + 0.12 * Math.sin(elapsed * 7.6 + fl.phase) + 0.04 * Math.cos(elapsed * 13.2 + fl.phase);
      fl.outerFlame.scale.set(0.95 + 0.06 * Math.cos(elapsed * 6.4 + fl.phase), pulse * lampLevel, 0.95 + 0.06 * Math.sin(elapsed * 5.8 + fl.phase));
      fl.haloMat.opacity = Math.min(0.88, 0.44 * lampLevel * pulse);
      const hs = 0.48 + 0.08 * pulse;
      fl.halo.scale.set(hs, hs, 1);
      fl.frostAuraMat.opacity = Math.min(0.45, (0.18 + night * 0.16) * pulse);
    }

    // 5c. 前景冰棱柱群柔和冷蓝折射呼吸
    const crysBase = 0.22 + night * 0.22 + dusk * 0.08;
    mats.crystalPrism.emissiveIntensity = crysBase + 0.05 * Math.sin(elapsed * 1.65);
    for (let i = 0; i < fgCrystalClusters.length; i++) {
      const fc = fgCrystalClusters[i];
      fc.haloMat.opacity = Math.min(0.55, (0.2 + night * 0.18) * (0.9 + 0.1 * Math.sin(elapsed * 1.9 + fc.phase)));
    }

    // 5d. 地坪薄冰霜镜随昼夜平滑调整冰青反光色温
    for (let i = 0; i < frostMirrors.length; i++) {
      frostMirrors[i].update(elapsed, e);
    }

    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
    chandelierFlames.length = 0;
    fgCrystalClusters.length = 0;
    frostMirrors.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
