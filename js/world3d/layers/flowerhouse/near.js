/**
 * js/world3d/layers/flowerhouse/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 北极铃兰温室花坊（flowerhouse）— R2 / R3 / R4 / R6 近景框景与中景建筑精修层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 export function enhanceNear(THREE, ctx, built)
 * - 严格保留中央通道与 hero/near/props/far 四机位主体视野；严禁新增 PointLight（0 盏）
 * - 严守冬日雪瓷配色：所有枝叶花卉仅用 ivy / frostBloom / wisteria / snowPine，零亮粉/零 rose
 * - 可逆隐藏基底 4 座花架与右侧玻璃门上低模占位球块，原位替换为高精分层枝叶（dispose 100% 复原）
 */

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'flowerhouse_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16,
    maxX: 16,
    minZ: -2.5,
    maxZ: 2.8,
  };
  // 严格置于 walkBounds.maxZ + 0.5 之外，贴近铺装前缘并完整留空中央视野
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 1.56, 4.36);

  const restorers = [];
  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      obj.visible = prevVisible;
    });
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

  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x121d2d } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // 安全改写散落花瓣实例色为纯冬日雪瓷冷白/冰蓝色系（杜绝任何粉色瓣）
  const coolPetalPalette = [0xf8fdff, 0xeaf6ff, 0xdbeafe, 0xf1f5fb, 0xe0f2fe];
  const tmpColor = new THREE.Color();
  function recolorSnowPetals(cluster, seedOffset = 0) {
    if (!cluster || !cluster.mesh || !cluster.mesh.isInstancedMesh) return;
    const inst = cluster.mesh;
    const cnt = inst.count || 0;
    for (let i = 0; i < cnt; i++) {
      tmpColor.setHex(coolPetalPalette[(i + seedOffset) % coolPetalPalette.length]);
      inst.setColorAt(i, tmpColor);
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }

  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;

  // ===========================================================================
  // 共享 PBR 雪瓷铁艺、灰石浮雕、抛光大理石与皇家蓝彩璃材质（全归 tracker 托管）
  // ===========================================================================
  const mats = {
    snowIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f8fd,
      roughness: 0.30,
      metalness: 0.28,
    })),
    snowIronTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6eff8,
      roughness: 0.36,
      metalness: 0.24,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6d08e,
      roughness: 0.24,
      metalness: 0.88,
    })),
    royalGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1658eb,
      emissive: new THREE.Color(0x2563eb),
      emissiveIntensity: 0.38,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
    })),
    iceGlassPane: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.14,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    })),
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf3fa,
      bumpMap: cloneRepeatMap(ashlarBump, 4, 1),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(ashlarRough, 4, 1),
      roughness: 0.62,
      metalness: 0.05,
    })),
    ashlarWide: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe7eff8,
      bumpMap: cloneRepeatMap(ashlarBump, 10, 1.2),
      bumpScale: 0.036,
      roughnessMap: cloneRepeatMap(ashlarRough, 10, 1.2),
      roughness: 0.66,
      metalness: 0.05,
    })),
    marbleCoping: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7fbff,
      bumpMap: cloneRepeatMap(marbleBump, 4, 1),
      bumpScale: 0.020,
      roughnessMap: cloneRepeatMap(marbleRough, 4, 1),
      roughness: 0.28,
      metalness: 0.07,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe9f4,
      bumpMap: marbleBump,
      bumpScale: 0.024,
      roughnessMap: marbleRough,
      roughness: 0.36,
      metalness: 0.06,
    })),
    frostBell: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4fbff,
      emissive: new THREE.Color(0x9be2ff),
      emissiveIntensity: 0.55,
      roughness: 0.14,
      clearcoat: 1.0,
    })),
  };

  const swayingFoliage = [];
  const swayingFabrics = [];
  const puddleMirrors = [];
  const scatterClusters = [];

  // ===========================================================================
  // 0. 可逆隐藏基底 4 座花架与右侧玻璃门上的低模球块占位（保留铁艺支架、风铃与门扇本体）
  //    原位以高精多面片 ivy / frostBloom / wisteria 分层枝叶替代，dispose() 100% 复原
  // ===========================================================================
  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.traverse((obj) => {
      if (!obj || !obj.isInstancedMesh || !obj.geometry || !obj.parent) return;
      const gType = obj.geometry.type;
      const pPos = obj.parent.position;
      if (!pPos) return;

      // 4 座花架位于 z ∈ [-3.6, -3.2], x ∈ {-12.2, -5.1, 4.8, 12.2}
      const onArbor =
        Math.abs(pPos.z - (-3.4)) < 0.35 &&
        (Math.abs(Math.abs(pPos.x) - 12.2) < 0.3 ||
          Math.abs(pPos.x - (-5.1)) < 0.3 ||
          Math.abs(pPos.x - 4.8) < 0.3);

      // 右侧玻璃门位于 x ≈ 16.4, z ≈ 0.6
      const onRightDoor = Math.abs(pPos.x - 16.4) < 0.35 && Math.abs(pPos.z - 0.6) < 0.35;

      if (
        (onArbor || onRightDoor) &&
        (gType === 'IcosahedronGeometry' ||
          gType === 'DodecahedronGeometry' ||
          gType === 'SphereGeometry')
      ) {
        hideTemporarily(obj);
      }
    });
  }

  // 在 4 座铁艺花架拱顶与立柱上精装冷翠常春藤 + 莹白北极铃兰花蔓 + 淡冰紫藤（零亮粉！）
  const arborPosSpecs = [
    { x: -12.2, z: -3.5, rotY: 0.18, seed: 31 },
    { x: -5.1,  z: -3.4, rotY: 0.08, seed: 47 },
    { x: 4.8,   z: -3.3, rotY: -0.06, seed: 63 },
    { x: 12.2,  z: -3.5, rotY: -0.18, seed: 79 },
  ];
  const arborBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.032, -0.025),
    new THREE.Vector2(0.056, -0.085),
    new THREE.Vector2(0.068, -0.125),
    new THREE.Vector2(0.055, -0.118),
  ], 8));

  for (let i = 0; i < arborPosSpecs.length; i++) {
    const ap = arborPosSpecs[i];
    const ag = new THREE.Group();
    ag.position.set(ap.x, 0, ap.z);
    ag.rotation.y = ap.rotY;

    // 拱肩左右冷翠常春藤垂蔓
    [-1, 1].forEach((side) => {
      const sideIvy = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'ivy',
        width: 0.95,
        height: 2.45,
        depth: 0.56,
        layers: 5,
        color: 0xdff4ea,
        swayAmp: 0.036,
        withShadow: false,
        seed: ap.seed + (side > 0 ? 5 : 1),
      });
      sideIvy.position.set(side * 1.12, 4.05, 0.05);
      ag.add(sideIvy);
      swayingFoliage.push({ handle: sideIvy, phase: i * 1.1 + side * 0.5, scale: 0.72 });

      // 拱肩上方莹白北极铃兰霜花簇
      const shoulderBloom = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: 'frostBloom',
        width: 1.05,
        height: 0.85,
        depth: 0.72,
        layers: 5,
        color: 0xeef8ff,
        swayAmp: 0.022,
        withShadow: false,
        seed: ap.seed + (side > 0 ? 13 : 9),
      });
      shoulderBloom.position.set(side * 0.88, 3.82, 0.06);
      ag.add(shoulderBloom);
      swayingFoliage.push({ handle: shoulderBloom, phase: i * 0.9 + side, scale: 0.55 });
    });

    // 拱顶中央冷白花冠 + 淡冰紫藤垂穗（避让 x=4.8 拱顶风铃中心下方）
    const crownBloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: 1.55,
      height: 0.92,
      depth: 0.74,
      layers: 6,
      color: 0xf4fbff,
      swayAmp: 0.022,
      withShadow: false,
      seed: ap.seed + 21,
    });
    crownBloom.position.set(0, 4.55, 0.02);
    ag.add(crownBloom);
    swayingFoliage.push({ handle: crownBloom, phase: i * 1.4, scale: 0.6 });

    const crownWisteria = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'wisteria',
      width: 1.35,
      height: ap.x === 4.8 ? 0.85 : 1.35,
      depth: 0.45,
      layers: 4,
      color: 0xe6f2ff,
      swayAmp: 0.032,
      withShadow: false,
      seed: ap.seed + 29,
    });
    crownWisteria.position.set(0, 4.78, -0.18);
    ag.add(crownWisteria);
    swayingFoliage.push({ handle: crownWisteria, phase: i * 1.7 + 0.4, scale: 0.78 });

    // 6 枚微光冰白铃兰小花铃点缀拱肩
    for (let b = 0; b < 6; b++) {
      const ang = Math.PI * (0.14 + (b / 5) * 0.72);
      const bell = new THREE.Mesh(arborBellGeo, mats.frostBell);
      bell.position.set(Math.cos(ang) * 1.18, 3.6 + Math.sin(ang) * 1.18, 0.24);
      ag.add(bell);
    }

    group.add(ag);
  }

  // 右侧纪念林玻璃拱门：以高精冷翠常春藤 + 雪白霜花替代低模球块
  {
    const rdGroup = new THREE.Group();
    rdGroup.position.set(16.4, 0, 0.6);
    rdGroup.rotation.y = -Math.PI * 0.44;

    const rdTopBloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: 2.35,
      height: 1.15,
      depth: 0.68,
      layers: 6,
      color: 0xeef8ff,
      swayAmp: 0.022,
      withShadow: false,
      seed: 191,
    });
    rdTopBloom.position.set(0, 5.25, 0.14);
    rdGroup.add(rdTopBloom);
    swayingFoliage.push({ handle: rdTopBloom, phase: 2.2, scale: 0.55 });

    [-1, 1].forEach((side) => {
      const rdVine = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'ivy',
        width: 0.85,
        height: 3.15,
        depth: 0.46,
        layers: 5,
        color: 0xdff4ea,
        swayAmp: 0.032,
        withShadow: false,
        seed: side > 0 ? 197 : 193,
      });
      rdVine.position.set(side * 1.62, 4.35, 0.16);
      rdGroup.add(rdVine);
      swayingFoliage.push({ handle: rdVine, phase: side > 0 ? 3.1 : 1.3, scale: 0.68 });
    });

    group.add(rdGroup);
  }

  // ===========================================================================
  // 1. R2 电影级前景框景（z = frontArchZ = 4.36 > walkBounds.maxZ + 0.5）
  //    3 跨雪白铁艺玻璃尖拱框 + 淡金卷花节点 + 皇家蓝彩璃菱饰 + 左右垂蔓常春藤/铃兰花蔓
  //    中央净跨宽 11.4m（内缘 ±5.70m），100% 留空中央通道与 hero/near/props/far 四机位！
  // ===========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'flowerhouse_near_foreground_frame';
  group.add(fgGroup);

  const fgBaySpecs = [
    { x: -12.28, width: 11.4 },
    { x: 0.0,    width: 11.4 },
    { x: 12.28,  width: 11.4 },
  ];
  for (let i = 0; i < fgBaySpecs.length; i++) {
    const spec = fgBaySpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 8.45,
      frameWidth: 0.44,
      depth: 0.36,
      springRatio: 0.62,
      color: 0xf4f8fd,
      accentColor: 0xe6d08e,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 前景双联雪白铁艺柱节点：雕花柱座、皇家蓝菱形彩璃镶嵌、淡金卷草花结与上檐玻璃收边
  const fgPierXs = [-18.42, -6.14, 6.14, 18.42];
  const pierShaftGeo = tracker.geo(new THREE.BoxGeometry(0.16, 5.2, 0.52));
  const pierBaseGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.24, 0.64));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.22, 0.64));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(1.22, 0.065, 0.68));
  const jewelGeo = tracker.geo(new THREE.OctahedronGeometry(0.17, 0));
  const scrollCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.32, 0.24, 0),
    new THREE.Vector3(-0.56, 0.62, 0),
    new THREE.Vector3(-0.28, 0.88, 0),
    new THREE.Vector3(-0.08, 0.72, 0),
  ]);
  const scrollCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.32, 0.24, 0),
    new THREE.Vector3(0.56, 0.62, 0),
    new THREE.Vector3(0.28, 0.88, 0),
    new THREE.Vector3(0.08, 0.72, 0),
  ]);
  const fgScrollGeoL = tracker.geo(new THREE.TubeGeometry(scrollCurveL, 14, 0.026, 7, false));
  const fgScrollGeoR = tracker.geo(new THREE.TubeGeometry(scrollCurveR, 14, 0.026, 7, false));
  const bossGeo = tracker.geo(new THREE.SphereGeometry(0.055, 8, 8));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const shaft = new THREE.Mesh(pierShaftGeo, mats.snowIron);
    shaft.position.set(px, 2.6, frontArchZ);
    const base = new THREE.Mesh(pierBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(pierCapGeo, mats.snowIronTrim);
    cap.position.set(px, 5.26, frontArchZ);
    const goldBand = new THREE.Mesh(pierGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 5.40, frontArchZ);

    // 柱身皇家蓝宝石彩璃菱饰（呼应 flowerhouse_far.webp 与全站雪瓷皇家蓝视觉）
    const jewelMid = new THREE.Mesh(jewelGeo, mats.royalGlass);
    jewelMid.position.set(px, 3.35, frontArchZ + 0.26);
    jewelMid.scale.set(0.68, 1.55, 0.35);
    const jewelTop = new THREE.Mesh(jewelGeo, mats.royalGlass);
    jewelTop.position.set(px, 7.25, frontArchZ + 0.24);
    jewelTop.scale.set(0.82, 1.45, 0.38);

    // 柱头左右铁艺卷草撑架 + 淡金花结
    const scL = new THREE.Mesh(fgScrollGeoL, mats.snowIron);
    scL.position.set(px - 0.38, 5.36, frontArchZ);
    const scR = new THREE.Mesh(fgScrollGeoR, mats.snowIron);
    scR.position.set(px + 0.38, 5.36, frontArchZ);
    const bossL = new THREE.Mesh(bossGeo, mats.champagneGold);
    bossL.position.set(px - 0.66, 6.08, frontArchZ + 0.03);
    const bossR = new THREE.Mesh(bossGeo, mats.champagneGold);
    bossR.position.set(px + 0.66, 6.08, frontArchZ + 0.03);

    fgGroup.add(shaft, base, cap, goldBand, jewelMid, jewelTop, scL, scR, bossL, bossR);
  }

  // 前景檐口细雪白铁艺横梁与淡金细饰条（衔接穹顶前缘，绝不形成厚重石墙压顶）
  const fgHeaderBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.4, 0.24, 0.44)), mats.snowIron);
  fgHeaderBeam.position.set(0, 8.48, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.5, 0.055, 0.48)), mats.champagneGold);
  fgGoldLine.position.set(0, 8.34, frontArchZ);
  fgGroup.add(fgHeaderBeam, fgGoldLine);

  // R2 前景左右上沿垂落常春藤与冷白北极铃兰花蔓（留空中央 x∈[-4.55, 4.55] 视野）
  const fgVineConfigs = [
    // hero 视野左上角与右上角电影框景垂蔓
    { x: -5.55, y: 6.72, z: frontArchZ - 0.34, style: 'ivy',        w: 1.55, h: 2.35, color: 0xdff5ea, seed: 301, phase: 0.4 },
    { x: -4.92, y: 7.12, z: frontArchZ - 0.42, style: 'frostBloom', w: 1.18, h: 1.65, color: 0xf4fbff, seed: 307, phase: 1.1 },
    { x:  5.55, y: 6.72, z: frontArchZ - 0.34, style: 'ivy',        w: 1.55, h: 2.35, color: 0xdff5ea, seed: 311, phase: 1.8 },
    { x:  4.92, y: 7.12, z: frontArchZ - 0.42, style: 'frostBloom', w: 1.18, h: 1.65, color: 0xf4fbff, seed: 317, phase: 2.5 },
    // 两侧拱柱顶部轻柔垂落淡冰紫藤（极浅雪白淡冰色调）
    { x: -6.68, y: 6.85, z: frontArchZ - 0.34, style: 'wisteria',   w: 1.35, h: 2.15, color: 0xeaf2ff, seed: 323, phase: 3.1 },
    { x:  6.68, y: 6.85, z: frontArchZ - 0.34, style: 'wisteria',   w: 1.35, h: 2.15, color: 0xeaf2ff, seed: 331, phase: 3.9 },
    // 东西翼拱跨外缘垂蔓（漫游至左右通道时亦享前景移轴层次）
    { x: -17.55, y: 6.80, z: frontArchZ - 0.34, style: 'ivy',       w: 1.65, h: 2.45, color: 0xdff5ea, seed: 337, phase: 4.5 },
    { x: -12.28, y: 8.15, z: frontArchZ - 0.32, style: 'frostBloom',w: 1.45, h: 1.35, color: 0xf4fbff, seed: 347, phase: 5.1 },
    { x:  17.55, y: 6.80, z: frontArchZ - 0.34, style: 'ivy',       w: 1.65, h: 2.45, color: 0xdff5ea, seed: 353, phase: 5.7 },
    { x:  12.28, y: 8.15, z: frontArchZ - 0.32, style: 'frostBloom',w: 1.45, h: 1.35, color: 0xf4fbff, seed: 359, phase: 6.2 },
  ];
  for (let i = 0; i < fgVineConfigs.length; i++) {
    const vc = fgVineConfigs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vc.style,
      width: vc.w,
      height: vc.h,
      depth: 0.44,
      layers: isSoftware ? 4 : 5,
      color: vc.color,
      swayAmp: 0.032,
      withShadow: false,
      seed: vc.seed,
    });
    vine.position.set(vc.x, vc.y, vc.z);
    fgGroup.add(vine);
    swayingFoliage.push({ handle: vine, phase: vc.phase, scale: 0.78 });
  }

  // R6 拱廊轻透冰白花纹遮阳纱帘（H.createDrapedFabricBanner style: 'curtain'，束腰贴柱零遮挡）
  const curtainConfigs = [
    { x: -17.80, w: 0.86, side: -1, phase: 0.5 },
    { x: -6.72,  w: 0.86, side: 1,  phase: 1.4 },
    { x: -5.54,  w: 0.84, side: -1, phase: 2.3 },
    { x:  5.54,  w: 0.84, side: 1,  phase: 3.2 },
    { x:  6.72,  w: 0.86, side: -1, phase: 4.1 },
    { x:  17.80, w: 0.86, side: 1,  phase: 5.0 },
  ];
  const curtainTieGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 16));
  const curtainZ = frontArchZ - 0.38; // z = 3.98，紧贴前景铁艺柱内缘
  for (let i = 0; i < curtainConfigs.length; i++) {
    const cc = curtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 5.05,
      primaryColor: '#edf5fe',
      accentColor: '#dfc88c',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.11,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    // 调轻透遮阳薄纱质感，让光线柔和透出
    if (curtain.clothMesh && curtain.clothMesh.material) {
      curtain.clothMesh.material.transparent = true;
      curtain.clothMesh.material.opacity = 0.78;
      curtain.clothMesh.material.roughness = 0.72;
      curtain.clothMesh.material.needsUpdate = true;
    }
    curtain.position.set(cc.x, 2.82, curtainZ);
    fgGroup.add(curtain);
    swayingFabrics.push({ handle: curtain, phase: cc.phase, draftScale: 0.65 });

    const tie = new THREE.Mesh(curtainTieGeo, mats.champagneGold);
    tie.rotation.x = Math.PI * 0.5;
    tie.scale.set(1.15, 0.55, 1.0);
    tie.position.set(cc.x, 2.22, curtainZ + 0.03);
    fgGroup.add(tie);
  }

  // ===========================================================================
  // 2. R3 中景铁艺玻璃温室解积木化 + PBR ashlar / marble 雕花石砌花圃矮墙
  // ===========================================================================
  const midArchGroup = new THREE.Group();
  midArchGroup.name = 'flowerhouse_near_midground_architecture';
  group.add(midArchGroup);

  // 2a. 后玻璃幕墙 8 跨雪白斜角哥特玻璃尖拱与四叶草窗肋（立于后矮墙压顶 y=1.48, z=-10.95）
  //     彻底消除圆柱立杆+平板玻璃的简陋感，并完全透出后方冬林全景！
  const rearBayXs = [-16.8, -12.0, -7.2, -2.4, 2.4, 7.2, 12.0, 16.8];
  const oculusGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 0));
  for (let i = 0; i < rearBayXs.length; i++) {
    const bx = rearBayXs[i];
    const rearArch = H.createExtrudedGothicArch(tracker, {
      width: 4.30,
      height: 4.38,
      frameWidth: 0.16,
      depth: 0.14,
      springRatio: 0.56,
      color: 0xf4f8fd,
      accentColor: 0xe3ce92,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    rearArch.position.set(bx, 1.48, -11.00);
    midArchGroup.add(rearArch);

    // 四叶草拱眼镶嵌细小皇家蓝彩璃晶核（通透灵动，致敬 flowerhouse_far.webp）
    const gem = new THREE.Mesh(oculusGemGeo, mats.royalGlass);
    gem.position.set(bx, 4.78, -10.96);
    gem.scale.set(0.95, 1.25, 0.32);
    midArchGroup.add(gem);
  }

  // 2b. 玻璃穹顶弧肋下方铁艺卷草撑架与淡金花结（破除纯圆柱弧管单调感）
  const vaultScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.34, 0.36),
    new THREE.Vector3(0, -0.52, 0.86),
    new THREE.Vector3(0, -0.22, 1.05),
    new THREE.Vector3(0, -0.06, 0.78),
  ]);
  const vaultScrollGeo = tracker.geo(new THREE.TubeGeometry(vaultScrollCurve, 14, 0.032, 7, false));
  const vaultRibXs = [-14.4, -9.6, -4.8, 0, 4.8, 9.6, 14.4];
  for (let i = 0; i < vaultRibXs.length; i++) {
    const rx = vaultRibXs[i];
    const scrollA = new THREE.Mesh(vaultScrollGeo, mats.snowIron);
    scrollA.position.set(rx, 8.22, -9.62);
    const scrollB = new THREE.Mesh(vaultScrollGeo, mats.snowIron);
    scrollB.position.set(rx, 10.42, -6.92);
    const rosette = new THREE.Mesh(bossGeo, mats.champagneGold);
    rosette.position.set(rx, 7.95, -8.82);
    rosette.scale.setScalar(1.35);
    midArchGroup.add(scrollA, scrollB, rosette);
  }

  // 2c. PBR ashlar / marble 石砌花圃矮墙与雕花花床压顶石沿（覆盖三阶花圃与后矮墙大平板）
  const wingTiers = [
    { w: 10.6, h: 0.42, d: 2.35, z: -4.15, xOff: 8.6 },
    { w: 10.2, h: 0.86, d: 2.45, z: -6.55, xOff: 8.8 },
    { w: 9.8,  h: 1.32, d: 2.25, z: -9.05, xOff: 9.0 },
  ];
  const bedPilasterGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.44, 0.14));
  const bedMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));

  [-1, 1].forEach((side) => {
    for (let t = 0; t < wingTiers.length; t++) {
      const tr = wingTiers[t];
      const cx = side * tr.xOff;
      const frontZ = tr.z + tr.d * 0.5;

      // PBR ashlar 雕石立面浮雕饰板（精准贴合原石墙前缘 +0.025m，杜绝穿模与 z-fighting）
      const faceSlab = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(tr.w + 0.04, Math.max(0.24, tr.h - 0.06), 0.05)),
        mats.ashlarRelief
      );
      faceSlab.position.set(cx, tr.h * 0.5, frontZ + 0.022);
      faceSlab.receiveShadow = true;

      // 抛光大理石斜角压顶滴水檐口
      const lipCoping = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(tr.w + 0.28, 0.085, 0.18)),
        mats.marbleCoping
      );
      lipCoping.position.set(cx, tr.h + 0.068, frontZ + 0.08);
      const lipBead = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(tr.w + 0.22, 0.036, 0.12)),
        mats.marblePlinth
      );
      lipBead.position.set(cx, tr.h + 0.015, frontZ + 0.075);

      midArchGroup.add(faceSlab, lipCoping, lipBead);

      // 第一阶花圃额外增补接地大理石踢脚线、等距雕花石壁柱与淡金徽钉
      if (t === 0) {
        const plinthBand = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(tr.w + 0.24, 0.10, 0.14)),
          mats.marblePlinth
        );
        plinthBand.position.set(cx, 0.05, frontZ + 0.06);
        midArchGroup.add(plinthBand);

        for (let p = -2; p <= 2; p++) {
          const px = cx + p * 2.12;
          const pil = new THREE.Mesh(bedPilasterGeo, mats.marbleCoping);
          pil.position.set(px, 0.22, frontZ + 0.06);
          const med = new THREE.Mesh(bedMedallionGeo, mats.champagneGold);
          med.position.set(px, 0.24, frontZ + 0.135);
          med.scale.set(1.0, 1.0, 0.4);
          midArchGroup.add(pil, med);
        }
      }
    }

    // 4 座花圃转角雕花石柱 urn pier 精修：大理石柱脚套环 + 淡金纹章贴饰
    const pierXs = [side * 3.25, side * 13.95];
    for (let k = 0; k < pierXs.length; k++) {
      const px = pierXs[k];
      const baseCollar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.76, 0.14, 0.76)),
        mats.marblePlinth
      );
      baseCollar.position.set(px, 0.07, -3.15);
      const capCollar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.76, 0.10, 0.76)),
        mats.marbleCoping
      );
      capCollar.position.set(px, 0.94, -3.15);
      const reliefPanel = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.46, 0.56, 0.66)),
        mats.ashlarRelief
      );
      reliefPanel.position.set(px, 0.50, -3.15);
      const crestGem = new THREE.Mesh(bedMedallionGeo, mats.champagneGold);
      crestGem.position.set(px, 0.52, -2.81);
      crestGem.scale.set(1.3, 1.5, 0.45);
      midArchGroup.add(baseCollar, capCollar, reliefPanel, crestGem);
    }
  });

  // 喷泉正后方半圆花圃与后墙矮墙 PBR ashlar/marble 压顶精修
  {
    const rearBedSlab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(8.7, 0.88, 0.06)),
      mats.ashlarRelief
    );
    rearBedSlab.position.set(0, 0.46, -8.13);
    const rearBedLip = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(8.92, 0.09, 0.20)),
      mats.marbleCoping
    );
    rearBedLip.position.set(0, 1.00, -8.06);
    const rearWallFace = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(48.0, 1.24, 0.06)),
      mats.ashlarWide
    );
    rearWallFace.position.set(0, 0.68, -11.18);
    const rearWallLip = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(48.4, 0.12, 0.24)),
      mats.marbleCoping
    );
    rearWallLip.position.set(0, 1.44, -11.14);
    midArchGroup.add(rearBedSlab, rearBedLip, rearWallFace, rearWallLip);
  }

  // 前缘步行道大理石修边路沿（升级 walkwayBorderL 质感）
  const frontCurbCap = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(34.2, 0.045, 0.30)),
    mats.marbleCoping
  );
  frontCurbCap.position.set(0, 0.088, 3.05);
  midArchGroup.add(frontCurbCap);

  // ===========================================================================
  // 3. R4 湿润石径水镜（H.createWetPuddleMirror，带水雾落滴涟漪）与全员接触阴影扎根
  // ===========================================================================
  const puddleSpecs = [
    // 喷泉周边与浇花青石小径水膜反光洼镜（严格避开 inlayRingOuter 半径 2.88m）
    { x: -1.68, z: -0.58, rx: 1.04, rz: 0.60, color: 0xacd6f6, op: 0.66, seed: 41 },
    { x:  1.58, z: -0.44, rx: 0.96, rz: 0.56, color: 0xb4dcf8, op: 0.64, seed: 53 },
    { x: -0.14, z: -0.04, rx: 0.88, rz: 0.50, color: 0xbde0fa, op: 0.60, seed: 67 },
    { x: -7.25, z: -0.78, rx: 0.86, rz: 0.48, color: 0xaad4f4, op: 0.58, seed: 79 },
    { x:  6.55, z: -0.82, rx: 0.82, rz: 0.46, color: 0xb0d8f6, op: 0.56, seed: 89 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.op,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: true,
      y: 0.012,
    });
    puddle.position.set(ps.x, 0, ps.z);
    group.add(puddle);
    puddleMirrors.push(puddle);
  }

  // 全员精准接触阴影扎根（彻底消除悬浮感！）
  // 3a. 中央雾化喷泉底座（外层大柔影 + 内层深咬地核心影）与黄铜喷雾阀门立座
  addContactShadow(0.0, -3.2, 5.95, 5.95, 0.46, { shape: 'oval', y: 0.008 });
  addContactShadow(0.0, -3.2, 5.15, 5.15, 0.30, { shape: 'oval', y: 0.010 });
  addContactShadow(0.68, -1.72, 0.68, 0.68, 0.44, { shape: 'oval', y: 0.010 });

  // 3b. 左侧园艺工作台（桌面整体软影 + 四腿核心阴影）与右侧白色藤蔓长椅
  addContactShadow(-8.6, -2.2, 2.95, 1.48, 0.45, { shape: 'rect', y: 0.009 });
  [[-9.68, -2.62], [-7.52, -2.62], [-9.68, -1.78], [-7.52, -1.78]].forEach(([lx, lz]) => {
    addContactShadow(lx, lz, 0.42, 0.42, 0.34, { shape: 'oval', y: 0.011 });
  });
  addContactShadow(8.8, -2.0, 2.68, 1.18, 0.44, { shape: 'rect', y: 0.009, rotY: -0.12 });

  // 3c. 黄铜温湿度计底座、2 盏维多利亚铁艺落地灯、4 座花圃转角石柱墩
  addContactShadow(-2.45, -2.65, 0.72, 0.72, 0.42, { shape: 'oval', y: 0.010 });
  addContactShadow(-13.2, -2.9, 1.28, 1.28, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(13.2, -2.9, 1.28, 1.28, 0.44, { shape: 'oval', y: 0.009 });
  [[-3.25, -3.15], [-13.95, -3.15], [3.25, -3.15], [13.95, -3.15]].forEach(([px, pz]) => {
    addContactShadow(px, pz, 1.08, 1.08, 0.44, { shape: 'rect', y: 0.009 });
  });

  // 3d. 4 座铁艺花架双足接地影
  for (let i = 0; i < arborPosSpecs.length; i++) {
    const ap = arborPosSpecs[i];
    const cosR = Math.cos(ap.rotY);
    const sinR = Math.sin(ap.rotY);
    [-1.15, 1.15].forEach((ox) => {
      const wx = ap.x + ox * cosR;
      const wz = ap.z - ox * sinR;
      addContactShadow(wx, wz, 0.62, 0.92, 0.40, { shape: 'rect', y: 0.009, rotY: ap.rotY });
    });
  }

  // 3e. 左右拱形玻璃门石阶 + 花圃矮墙根部 / 前石路沿 / 侧墙脚连续 AO 影带
  addContactShadow(-16.1, 0.6, 1.65, 3.85, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(16.1, 0.6, 1.65, 3.85, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(-8.6, -2.86, 10.9, 0.58, 0.32, { shape: 'rect', y: 0.007 });
  addContactShadow(8.6, -2.86, 10.9, 0.58, 0.32, { shape: 'rect', y: 0.007 });
  for (let i = 0; i < 6; i++) {
    const sx = -14.0 + i * 5.6;
    addContactShadow(sx, 2.86, 5.9, 0.40, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(sx, 3.24, 5.9, 0.42, 0.28, { shape: 'rect', y: 0.007 });
  }
  for (let i = 0; i < fgPierXs.length; i++) {
    addContactShadow(fgPierXs[i], frontArchZ, 1.68, 1.16, 0.44, { shape: 'rect', y: 0.009 });
  }

  // ===========================================================================
  // 4. R6 环绕花坛分层冷光绿植（严守冬日雪瓷配色，零亮粉！）与石径落瓣/青苔/鹅卵石
  // ===========================================================================
  const terraceFoliageSpecs = [
    // 第一阶花圃边缘簇拥（让出全部 46 株互动北极铃兰主体，仅丰富台沿过渡层次）
    { x: -13.2, y: 0.46, z: -3.28, variant: 'flowerbed', style: 'frostBloom', w: 1.55, h: 0.78, d: 1.15, color: 0xeef8ff, seed: 401 },
    { x: -6.0,  y: 0.46, z: -3.18, variant: 'flowerbed', style: 'ivy',        w: 1.65, h: 0.62, d: 1.05, color: 0xdff5ea, seed: 407 },
    { x:  6.2,  y: 0.46, z: -3.18, variant: 'flowerbed', style: 'ivy',        w: 1.65, h: 0.62, d: 1.05, color: 0xdff5ea, seed: 413 },
    { x:  13.2, y: 0.46, z: -3.28, variant: 'flowerbed', style: 'frostBloom', w: 1.55, h: 0.78, d: 1.15, color: 0xeef8ff, seed: 419 },
    // 第二阶后缘霜松与冷翠灌木层
    { x: -12.6, y: 0.90, z: -6.95, variant: 'bush',      style: 'snowPine',   w: 1.85, h: 1.18, d: 1.35, color: 0xe6f4fb, seed: 421 },
    { x: -4.1,  y: 0.90, z: -7.05, variant: 'bush',      style: 'frostBloom', w: 1.55, h: 1.02, d: 1.20, color: 0xf0f9ff, seed: 431 },
    { x:  4.2,  y: 0.90, z: -7.05, variant: 'bush',      style: 'frostBloom', w: 1.55, h: 1.02, d: 1.20, color: 0xf0f9ff, seed: 433 },
    { x:  12.6, y: 0.90, z: -6.95, variant: 'bush',      style: 'snowPine',   w: 1.85, h: 1.18, d: 1.35, color: 0xe6f4fb, seed: 439 },
    // 第三阶高台与喷泉正后方半圆圃（柔和衬托后玻璃幕墙与冬林远景）
    { x: -10.8, y: 1.36, z: -9.55, variant: 'bush',      style: 'snowPine',   w: 2.15, h: 1.48, d: 1.45, color: 0xe2f2fb, seed: 443 },
    { x: -3.4,  y: 1.02, z: -9.65, variant: 'flowerbed', style: 'wisteria',   w: 1.85, h: 1.12, d: 1.25, color: 0xeaf2ff, seed: 449 },
    { x:  3.4,  y: 1.02, z: -9.65, variant: 'flowerbed', style: 'wisteria',   w: 1.85, h: 1.12, d: 1.25, color: 0xeaf2ff, seed: 457 },
    { x:  10.8, y: 1.36, z: -9.55, variant: 'bush',      style: 'snowPine',   w: 2.15, h: 1.48, d: 1.45, color: 0xe2f2fb, seed: 461 },
  ];
  for (let i = 0; i < terraceFoliageSpecs.length; i++) {
    const tf = terraceFoliageSpecs[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: tf.variant,
      style: tf.style,
      width: tf.w,
      height: tf.h,
      depth: tf.d,
      layers: isSoftware ? 4 : 6,
      color: tf.color,
      swayAmp: 0.024,
      withShadow: false,
      seed: tf.seed,
    });
    cl.position.set(tf.x, tf.y, tf.z);
    group.add(cl);
    swayingFoliage.push({ handle: cl, phase: i * 0.72, scale: 0.55 });
  }

  // 石径散落雪白铃兰落瓣（显式冷白改色，零粉色）、细碎青苔与湿润鹅卵石
  const scatterSpecs = [
    // 雪白铃兰落瓣
    { type: 'petals', x: -3.2,  z: -0.65, w: 3.4, d: 1.9, count: 18, scale: 0.72, color: 0xf4fbff, seed: 501 },
    { type: 'petals', x:  2.8,  z:  0.15, w: 3.6, d: 2.1, count: 18, scale: 0.72, color: 0xf4fbff, seed: 509 },
    { type: 'petals', x: -8.2,  z:  0.35, w: 3.2, d: 1.8, count: 14, scale: 0.70, color: 0xeef8ff, seed: 521 },
    { type: 'petals', x:  8.4,  z:  0.25, w: 3.2, d: 1.8, count: 14, scale: 0.70, color: 0xeef8ff, seed: 523 },
    // 细碎青苔（紧贴花圃墙脚、喷泉外沿与前路沿）
    { type: 'moss',   x: -5.4,  z: -2.62, w: 4.8, d: 0.55, count: 16, scale: 0.56, color: 0x2e6b4a, seed: 541 },
    { type: 'moss',   x:  5.4,  z: -2.62, w: 4.8, d: 0.55, count: 16, scale: 0.56, color: 0x2e6b4a, seed: 547 },
    { type: 'moss',   x:  0.0,  z:  2.78, w: 8.6, d: 0.42, count: 18, scale: 0.48, color: 0x2d6647, seed: 557 },
    // 湿润青灰鹅卵石（点缀水镜边缘与石路沿）
    { type: 'pebbles', x: -1.8, z: -0.68, w: 2.6, d: 1.4, count: 14, scale: 0.52, color: 0xa4b8cc, seed: 563 },
    { type: 'pebbles', x:  1.7, z: -0.52, w: 2.6, d: 1.4, count: 14, scale: 0.52, color: 0xa4b8cc, seed: 569 },
    { type: 'pebbles', x: -11.5,z:  2.66, w: 4.2, d: 0.55, count: 14, scale: 0.48, color: 0xa0b4c8, seed: 571 },
    { type: 'pebbles', x:  11.5,z:  2.66, w: 4.2, d: 0.55, count: 14, scale: 0.48, color: 0xa0b4c8, seed: 577 },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const ss = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, {
      type: ss.type,
      count: isSoftware ? Math.max(6, Math.round(ss.count * 0.65)) : ss.count,
      width: ss.w,
      depth: ss.d,
      scale: ss.scale,
      color: ss.color,
      y: ss.type === 'petals' ? 0.015 : 0.010,
      seed: ss.seed,
    });
    if (ss.type === 'petals') {
      recolorSnowPetals(cl, i * 3);
    }
    cl.position.set(ss.x, 0, ss.z);
    group.add(cl);
    scatterClusters.push(cl);
  }

  // ===========================================================================
  // 5. 零 GC 实时帧更新（水镜涟漪、垂蔓呼吸摇曳、遮阳纱帘轻拂、落瓣微颤）
  // ===========================================================================
  const draftEnv = { windStrength: 0.24 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.24;
    const nightF = e.nightFactor || 0;
    const duskF = e.duskFactor || 0;

    // 皇家蓝彩璃菱饰微光随昼夜柔和呼吸
    mats.royalGlass.emissiveIntensity = 0.34 + duskF * 0.18 + nightF * 0.36 + 0.05 * Math.sin(elapsed * 1.8);
    mats.frostBell.emissiveIntensity = 0.48 + nightF * 0.45 + 0.08 * Math.sin(elapsed * 2.4);

    // 5a. 水镜反光与喷泉水雾落滴涟漪
    for (let i = 0; i < puddleMirrors.length; i++) {
      puddleMirrors[i].update(elapsed, e);
    }

    // 5b. 垂蔓与分层冷光枝叶轻柔摇曳
    const windAmt = 0.55 + rawWind * 1.15;
    for (let i = 0; i < swayingFoliage.length; i++) {
      const f = swayingFoliage[i];
      f.handle.sway(elapsed + f.phase, windAmt * f.scale);
    }

    // 5c. 遮阳纱帘舒缓微摆（软渲染隔帧分批，首帧全量同步）
    const fCount = swayingFabrics.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < fCount; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = (0.14 + rawWind * 0.32) * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }

    // 5d. 地面落瓣微颤
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }

    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try {
        restorers[i]();
      } catch (_) {}
    }
    restorers.length = 0;
    swayingFoliage.length = 0;
    swayingFabrics.length = 0;
    puddleMirrors.length = 0;
    scatterClusters.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
