/**
 * js/world3d/layers/flowerhouse/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 北极铃兰温室花坊（flowerhouse）— R3 近景框景与中景建筑精修层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 export function enhanceNear(THREE, ctx, built)
 * - 严格保留中央通道与 hero/near/props/far 四机位主体视野；严禁新增 PointLight（0 盏）
 * - 严守冬日雪瓷配色（冷白/冰蓝/冷翠/香槟淡金，零亮粉/零 rose）；零每帧 GC；无 DOM 安全回退
 * - 精修要点：
 *   1. 前景大柱外移至 x = ±8.50 彻底清出底角切边柱脚并释放左花艺台与右藤蔓长椅；24 边平滑科林斯凹面柱头；
 *      精雕雪瓷凹槽浮雕板 + 淡金藤蔓花环纹饰；内柱内壁配纤巧雪瓷鎏金温室壁灯（0 点光源，清晨 emissive<=0.18）；
 *      彻底移除悬空金杆幽灵白纱帘与顶部海带藤；
 *   2. 后墙全 10 跨统一唯一哥特雪瓷尖拱窗 + 彩璃拱眼；移除与基底重复的第二套穹顶细丝卷草；花圃矮墙仅保留非重叠雕花壁柱与鎏金花结；
 *   3. 实体投射阴影家具下方接触影压低至 <= 0.12 防叠死黑；喷泉与蒸汽阀接触阴影稳落于 3D 大理石基台/石阶。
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

  // 柔和轻透冷蓝灰 AO 接触阴影（彻底告别生硬黑灰圆饼！）
  function addContactShadow(x, z, w, d, opacity = 0.22, { shape = 'oval', y = 0.009, rotY = 0, color = 0x24384e } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // 纯冬日雪瓷冷白/冰蓝花瓣改色
  const coolPetalPalette = [0xf6fcff, 0xe8f5ff, 0xdbeafe, 0xeff6fc, 0xe0f2fe];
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
  // 共享 PBR 雪瓷铁艺、无缝大理石壁柱、香槟鎏金与壁灯磨砂琉璃材质
  // ===========================================================================
  const mats = {
    snowIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5eef8,
      roughness: 0.36,
      metalness: 0.24,
    })),
    snowIronTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcfddeb,
      roughness: 0.40,
      metalness: 0.22,
    })),
    seamlessPorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef4fb,
      roughness: 0.30,
      metalness: 0.08,
      clearcoat: 0.48,
      clearcoatRoughness: 0.24,
    })),
    fluteRecess: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd3e0ee,
      roughness: 0.44,
      metalness: 0.10,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2c882,
      roughness: 0.26,
      metalness: 0.86,
    })),
    softGoldRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcc588,
      roughness: 0.34,
      metalness: 0.72,
    })),
    royalGlassInlay: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1658eb,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.28,
      roughness: 0.12,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    })),
    sconceShade: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff8eb,
      emissive: new THREE.Color(0xffe0a4),
      emissiveIntensity: 0.14,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.72,
      transparent: true,
      opacity: 0.90,
      side: THREE.DoubleSide,
    })),
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4edf6,
      bumpMap: cloneRepeatMap(ashlarBump, 4, 1),
      bumpScale: 0.026,
      roughnessMap: cloneRepeatMap(ashlarRough, 4, 1),
      roughness: 0.60,
      metalness: 0.05,
    })),
    marbleCoping: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf4fb,
      bumpMap: cloneRepeatMap(marbleBump, 4, 1),
      bumpScale: 0.018,
      roughnessMap: cloneRepeatMap(marbleRough, 4, 1),
      roughness: 0.30,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e4f0,
      bumpMap: marbleBump,
      bumpScale: 0.020,
      roughnessMap: marbleRough,
      roughness: 0.38,
      metalness: 0.06,
    })),
    frostBell: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4fbff,
      emissive: new THREE.Color(0x88dafc),
      emissiveIntensity: 0.32,
      roughness: 0.16,
      clearcoat: 0.95,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })),
    vineStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b8458,
      roughness: 0.62,
    })),
  };

  const swayingFoliage = [];
  const scatterClusters = [];

  // ===========================================================================
  // 0. 4 座花拱门与右侧玻璃拱门立体垂坠铃兰细蔓点缀
  //    （坐标严格同步基底避开石沿的新位置；彻底移除旧版垂直矩形绿贴图屏风！）
  // ===========================================================================
  const arborPosSpecs = [
    { x: -11.45, z: -4.35, rotY: 0.05, seed: 31 },
    { x: -5.85,  z: -4.35, rotY: 0.04, seed: 47 },
    { x: 5.85,   z: -4.35, rotY: -0.04, seed: 63 },
    { x: 11.45,  z: -4.35, rotY: -0.05, seed: 79 },
  ];
  const arborBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.024, -0.018),
    new THREE.Vector2(0.044, -0.058),
    new THREE.Vector2(0.052, -0.088),
    new THREE.Vector2(0.044, -0.084),
  ], 12));

  // 精致 3D 微垂铃兰花穗挂件（挂于拱肩左右，自然轻盈绝不形成绿屏风）
  const garlandStemGeo = tracker.geo(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, -0.18, 0.04),
      new THREE.Vector3(0.02, -0.40, 0.08),
      new THREE.Vector3(-0.04, -0.60, 0.05),
    ]),
    10, 0.007, 5, false
  ));

  for (let i = 0; i < arborPosSpecs.length; i++) {
    const ap = arborPosSpecs[i];
    const ag = new THREE.Group();
    ag.position.set(ap.x, 0, ap.z);
    ag.rotation.y = ap.rotY;

    // 沿半圆拱线错落垂挂 8 串精致冰白铃兰小花铃（避开 x=5.85 拱顶中央风铃区）
    for (let b = 0; b < 8; b++) {
      const u = 0.12 + (b / 7) * 0.76;
      if (ap.x === 5.85 && u > 0.38 && u < 0.62) continue;
      const ang = Math.PI * u;
      const ax = Math.cos(ang) * 1.18;
      const ay = 3.58 + Math.sin(ang) * 1.18;

      const sprig = new THREE.Group();
      sprig.position.set(ax, ay, 0.22);
      sprig.rotation.y = (b % 2 === 0 ? 0.4 : -0.4);
      sprig.add(new THREE.Mesh(garlandStemGeo, mats.vineStem));

      for (let k = 0; k < 3; k++) {
        const bell = new THREE.Mesh(arborBellGeo, mats.frostBell);
        bell.position.set(0.03 - k * 0.02, -0.18 - k * 0.18, 0.05 + (k % 2) * 0.03);
        bell.scale.setScalar(1.0 - k * 0.14);
        sprig.add(bell);
      }
      ag.add(sprig);
    }

    group.add(ag);
  }

  // 右侧纪念林玻璃拱门：沿半圆拱顶轻缀立体微光铃兰垂穗（零矩形平面卡屏风）
  {
    const rdGroup = new THREE.Group();
    rdGroup.position.set(16.4, 0, 0.6);
    rdGroup.rotation.y = -Math.PI * 0.44;
    for (let b = 0; b < 7; b++) {
      const ang = Math.PI * (0.14 + (b / 6) * 0.72);
      const sprig = new THREE.Group();
      sprig.position.set(Math.cos(ang) * 1.66, 4.10 + Math.sin(ang) * 1.66, 0.20);
      sprig.add(new THREE.Mesh(garlandStemGeo, mats.vineStem));
      for (let k = 0; k < 2; k++) {
        const bell = new THREE.Mesh(arborBellGeo, mats.frostBell);
        bell.position.set(0.03, -0.22 - k * 0.20, 0.06);
        sprig.add(bell);
      }
      rdGroup.add(sprig);
    }
    group.add(rdGroup);
  }

  // ===========================================================================
  // 1. R4 电影级前景框景（z = frontArchZ = 4.36 > walkBounds.maxZ + 0.5）
  //    前景内柱外移至 x = ±8.50（彻底清出底角 30px 切边柱脚并解放左花艺台与右藤蔓长椅！）
  //    24 边平滑 LatheGeometry 科林斯凹面柱头 + 精雕雪瓷凹槽浮雕板与柔和淡金藤蔓花环
  //    + 内柱内壁精致雪瓷鎏金温室壁灯（0 点光源，清晨 emissiveIntensity <= 0.18）
  //    （已彻底移除悬空浴帘杆、穿模幽灵白纱帘及顶部无根海带藤！）
  // ===========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'flowerhouse_near_foreground_frame';
  group.add(fgGroup);

  const fgBaySpecs = [
    { x: -13.875, width: 10.0 },
    { x: 0.0,     width: 16.2 },
    { x: 13.875,  width: 10.0 },
  ];
  for (let i = 0; i < fgBaySpecs.length; i++) {
    const spec = fgBaySpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 8.45,
      frameWidth: 0.42,
      depth: 0.34,
      springRatio: 0.62,
      color: 0xe5eef8,
      accentColor: 0xe2c882,
      tracery: false,
      pillarBases: false,
      withShadow: false,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 无缝精雕前景大柱（内柱外移至 ±8.50 彻底清出画面底角切边柱脚，外柱 ±19.25）
  const fgPierXs = [-19.25, -8.50, 8.50, 19.25];
  const pierMainGeo = tracker.geo(new THREE.BoxGeometry(0.96, 5.18, 0.54));
  const pierFluteGeo = tracker.geo(new THREE.BoxGeometry(0.10, 4.35, 0.026));
  const pierGoldEdgeGeo = tracker.geo(new THREE.BoxGeometry(0.020, 4.40, 0.024));

  // 3 级倒角大理石阶梯柱座
  const baseStep1Geo = tracker.geo(new THREE.BoxGeometry(1.34, 0.14, 0.78));
  const baseStep2Geo = tracker.geo(new THREE.BoxGeometry(1.18, 0.14, 0.68));
  const baseStep3Geo = tracker.geo(new THREE.BoxGeometry(1.06, 0.12, 0.60));
  const baseGoldTrimGeo = tracker.geo(new THREE.BoxGeometry(1.10, 0.032, 0.63));

  // 24 边平滑 LatheGeometry 科林斯凹面柱头（彻底告别 8 边粗棱柱！）
  const capNeckGeo = tracker.geo(new THREE.BoxGeometry(1.04, 0.08, 0.58));
  const capGoldBand1Geo = tracker.geo(new THREE.BoxGeometry(1.08, 0.040, 0.62));
  const capBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.46, 0.00),
    new THREE.Vector2(0.49, 0.04),
    new THREE.Vector2(0.45, 0.11),
    new THREE.Vector2(0.47, 0.19),
    new THREE.Vector2(0.55, 0.28),
    new THREE.Vector2(0.66, 0.36),
    new THREE.Vector2(0.72, 0.40),
    new THREE.Vector2(0.68, 0.42),
  ], 24));
  const capGoldBand2Geo = tracker.geo(new THREE.BoxGeometry(1.24, 0.044, 0.70));
  const capAbacusLowerGeo = tracker.geo(new THREE.BoxGeometry(1.26, 0.11, 0.72));
  const capAbacusTopGeo = tracker.geo(new THREE.BoxGeometry(1.38, 0.12, 0.78));
  const capVoluteGeo = tracker.geo(new THREE.TorusGeometry(0.075, 0.018, 8, 16, Math.PI * 1.45));

  // 精雕雪瓷凹槽浮雕板（Recessed Fluted Panel）+ 柔和淡金藤蔓花环细饰（彻底取代蓝底黄十字牌！）
  const panelFrameRailVGeo = tracker.geo(new THREE.BoxGeometry(0.036, 1.38, 0.028));
  const panelFrameRailHGeo = tracker.geo(new THREE.BoxGeometry(0.44, 0.036, 0.028));
  const panelCavityGeo = tracker.geo(new THREE.BoxGeometry(0.36, 1.30, 0.014));
  const panelInnerFluteGeo = tracker.geo(new THREE.BoxGeometry(0.032, 1.12, 0.018));
  const wreathRingGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.009, 8, 24));
  const wreathLeafGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 6));
  wreathLeafGeo.scale(1.45, 0.55, 0.35);
  const wreathCenterGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 0.014, 14));
  wreathCenterGeo.rotateX(Math.PI * 0.5);

  // 纤巧雪瓷鎏金温室壁灯几何（装配于内柱内侧面，0 PointLight，清晨微暖克制不挡花拱门）
  const sconceBackplateGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.068, 0.016),
    new THREE.Vector2(0.042, 0.028),
    new THREE.Vector2(0.018, 0.034),
  ], 18));
  sconceBackplateGeo.rotateZ(-Math.PI * 0.5);
  const sconceArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.0, 0),
    new THREE.Vector3(0.10, -0.04, 0),
    new THREE.Vector3(0.19, 0.02, 0),
    new THREE.Vector3(0.21, 0.10, 0),
  ]);
  const sconceArmGeo = tracker.geo(new THREE.TubeGeometry(sconceArmCurve, 14, 0.010, 8, false));
  const sconceCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.048, 0.018),
    new THREE.Vector2(0.056, 0.032),
    new THREE.Vector2(0.044, 0.032),
  ], 16));
  const sconceShadeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.064, 0.055),
    new THREE.Vector2(0.072, 0.13),
    new THREE.Vector2(0.058, 0.19),
    new THREE.Vector2(0.066, 0.22),
  ], 18));

  const scrollCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.30, 0.24, 0),
    new THREE.Vector3(-0.54, 0.60, 0),
    new THREE.Vector3(-0.26, 0.84, 0),
    new THREE.Vector3(-0.08, 0.68, 0),
  ]);
  const scrollCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.30, 0.24, 0),
    new THREE.Vector3(0.54, 0.60, 0),
    new THREE.Vector3(0.26, 0.84, 0),
    new THREE.Vector3(0.08, 0.68, 0),
  ]);
  const fgScrollGeoL = tracker.geo(new THREE.TubeGeometry(scrollCurveL, 14, 0.026, 7, false));
  const fgScrollGeoR = tracker.geo(new THREE.TubeGeometry(scrollCurveR, 14, 0.026, 7, false));
  const bossGeo = tracker.geo(new THREE.SphereGeometry(0.048, 10, 8));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const pg = new THREE.Group();
    pg.position.set(px, 0, frontArchZ);

    // 无缝光滑雪瓷主柱体（完整覆盖两拱连接竖缝！）
    const mainShaft = new THREE.Mesh(pierMainGeo, mats.seamlessPorcelain);
    mainShaft.position.y = 2.75;
    mainShaft.castShadow = true;
    mainShaft.receiveShadow = true;
    pg.add(mainShaft);

    // 两侧竖槽线脚 + 中央精雕雪瓷凹槽浮雕板 + 淡金藤蔓花环细饰（正反面各一套）
    [-1, 1].forEach((faceZ) => {
      const zOff = faceZ * 0.273;
      [-0.34, 0.34].forEach((fx) => {
        const flute = new THREE.Mesh(pierFluteGeo, mats.fluteRecess);
        flute.position.set(fx, 2.72, zOff);
        pg.add(flute);
      });
      [-0.42, 0.42].forEach((gx) => {
        const gLine = new THREE.Mesh(pierGoldEdgeGeo, mats.softGoldRelief);
        gLine.position.set(gx, 2.72, zOff);
        pg.add(gLine);
      });

      // 中部精雕雪瓷凹槽浮雕框 + 3 条竖向浅凹槽 + 淡金圆花环浮雕（优雅建筑石雕，零涂鸦方块！）
      const panelY = 2.95;
      const cavity = new THREE.Mesh(panelCavityGeo, mats.fluteRecess);
      cavity.position.set(0, panelY, zOff + faceZ * 0.002);
      const rL = new THREE.Mesh(panelFrameRailVGeo, mats.marbleCoping);
      rL.position.set(-0.20, panelY, zOff + faceZ * 0.008);
      const rR = new THREE.Mesh(panelFrameRailVGeo, mats.marbleCoping);
      rR.position.set(0.20, panelY, zOff + faceZ * 0.008);
      const rT = new THREE.Mesh(panelFrameRailHGeo, mats.marbleCoping);
      rT.position.set(0, panelY + 0.67, zOff + faceZ * 0.008);
      const rB = new THREE.Mesh(panelFrameRailHGeo, mats.marbleCoping);
      rB.position.set(0, panelY - 0.67, zOff + faceZ * 0.008);
      pg.add(cavity, rL, rR, rT, rB);

      [-0.10, 0, 0.10].forEach((ix) => {
        const iFlute = new THREE.Mesh(panelInnerFluteGeo, mats.seamlessPorcelain);
        iFlute.position.set(ix, panelY, zOff + faceZ * 0.006);
        pg.add(iFlute);
      });

      const wreath = new THREE.Group();
      wreath.position.set(0, panelY + 0.16, zOff + faceZ * 0.016);
      wreath.add(new THREE.Mesh(wreathRingGeo, mats.softGoldRelief));
      for (let wl = 0; wl < 8; wl++) {
        const wa = (wl / 8) * Math.PI * 2;
        const leaf = new THREE.Mesh(wreathLeafGeo, mats.softGoldRelief);
        leaf.position.set(Math.cos(wa) * 0.118, Math.sin(wa) * 0.118, 0);
        leaf.rotation.z = wa + 0.55;
        wreath.add(leaf);
      }
      const centerRosette = new THREE.Mesh(wreathCenterGeo, mats.marbleCoping);
      centerRosette.position.z = faceZ * 0.002;
      wreath.add(centerRosette);
      pg.add(wreath);
    });

    // 3 级倒角大理石阶梯柱座
    const bs1 = new THREE.Mesh(baseStep1Geo, mats.marblePlinth);
    bs1.position.y = 0.07;
    const bs2 = new THREE.Mesh(baseStep2Geo, mats.marbleCoping);
    bs2.position.y = 0.21;
    const bs3 = new THREE.Mesh(baseStep3Geo, mats.seamlessPorcelain);
    bs3.position.y = 0.34;
    const bsGold = new THREE.Mesh(baseGoldTrimGeo, mats.champagneGold);
    bsGold.position.y = 0.41;
    pg.add(bs1, bs2, bs3, bsGold);

    // 24 边平滑科林斯凹面柱头 + 四角淡金卷涡饰
    const cNeck = new THREE.Mesh(capNeckGeo, mats.snowIronTrim);
    cNeck.position.y = 5.04;
    const cGold1 = new THREE.Mesh(capGoldBand1Geo, mats.champagneGold);
    cGold1.position.y = 5.10;
    const cBell = new THREE.Mesh(capBellGeo, mats.seamlessPorcelain);
    cBell.position.y = 5.11;
    cBell.scale.set(0.86, 1.0, 0.54);
    const cGold2 = new THREE.Mesh(capGoldBand2Geo, mats.champagneGold);
    cGold2.position.y = 5.53;
    const cAb1 = new THREE.Mesh(capAbacusLowerGeo, mats.snowIronTrim);
    cAb1.position.y = 5.60;
    const cAb2 = new THREE.Mesh(capAbacusTopGeo, mats.marbleCoping);
    cAb2.position.y = 5.71;
    pg.add(cNeck, cGold1, cBell, cGold2, cAb1, cAb2);

    [[-0.50, 0.26], [0.50, 0.26], [-0.50, -0.26], [0.50, -0.26]].forEach(([vx, vz]) => {
      const vol = new THREE.Mesh(capVoluteGeo, mats.softGoldRelief);
      vol.position.set(vx, 5.45, vz);
      vol.rotation.y = vx < 0 ? 0.35 : Math.PI - 0.35;
      pg.add(vol);
    });

    // 柱头左右雪白锻铁卷草撑架 + 淡金花结
    const scL = new THREE.Mesh(fgScrollGeoL, mats.snowIron);
    scL.position.set(-0.46, 5.60, 0);
    const scR = new THREE.Mesh(fgScrollGeoR, mats.snowIron);
    scR.position.set(0.46, 5.60, 0);
    const bossL = new THREE.Mesh(bossGeo, mats.champagneGold);
    bossL.position.set(-0.74, 6.30, 0.03);
    const bossR = new THREE.Mesh(bossGeo, mats.champagneGold);
    bossR.position.set(0.74, 6.30, 0.03);
    pg.add(scL, scR, bossL, bossR);

    // 仅在两根前景内柱（x = ±8.50）内侧壁面装配纤巧雪瓷鎏金温室壁灯（0 PointLight，清晨柔和克制绝不挡景）
    if (i === 1 || i === 2) {
      const inwardDir = px < 0 ? 1 : -1;
      const sconce = new THREE.Group();
      sconce.position.set(inwardDir * 0.48, 3.16, -0.06);
      if (inwardDir < 0) sconce.rotation.y = Math.PI;
      const backplate = new THREE.Mesh(sconceBackplateGeo, mats.champagneGold);
      const arm = new THREE.Mesh(sconceArmGeo, mats.champagneGold);
      const cup = new THREE.Mesh(sconceCupGeo, mats.champagneGold);
      cup.position.set(0.21, 0.095, 0);
      const shade = new THREE.Mesh(sconceShadeGeo, mats.sconceShade);
      shade.position.set(0.21, 0.12, 0);
      sconce.add(backplate, arm, cup, shade);
      pg.add(sconce);
    }

    fgGroup.add(pg);
  }

  // 前景檐口细雪瓷铁艺横梁与淡金细饰条
  const fgHeaderBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(40.2, 0.24, 0.44)), mats.snowIron);
  fgHeaderBeam.position.set(0, 8.48, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(40.4, 0.055, 0.48)), mats.champagneGold);
  fgGoldLine.position.set(0, 8.34, frontArchZ);
  fgGroup.add(fgHeaderBeam, fgGoldLine);

  // ===========================================================================
  // 2. R3 中景铁艺玻璃温室统一唯一架构（彻底消除后墙与花圃双套叠架 z-fighting！）
  // ===========================================================================
  const midArchGroup = new THREE.Group();
  midArchGroup.name = 'flowerhouse_near_midground_architecture';
  group.add(midArchGroup);

  // 2a. 后玻璃幕墙全 10 跨唯一哥特雪瓷尖拱窗 + 彩璃拱眼（基底冲突半圆拱与 2D 蕾丝条已清空）
  const rearBayXs = [-21.6, -16.8, -12.0, -7.2, -2.4, 2.4, 7.2, 12.0, 16.8, 21.6];
  const oculusDiscGeo = tracker.geo(new THREE.CircleGeometry(0.19, 20));
  const oculusRingGeo = tracker.geo(new THREE.TorusGeometry(0.195, 0.018, 6, 20));
  for (let i = 0; i < rearBayXs.length; i++) {
    const bx = rearBayXs[i];
    const rearArch = H.createExtrudedGothicArch(tracker, {
      width: 4.30,
      height: 4.38,
      frameWidth: 0.16,
      depth: 0.14,
      springRatio: 0.56,
      color: 0xe2ecf6,
      accentColor: 0xe2c882,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    rearArch.position.set(bx, 1.48, -11.00);
    midArchGroup.add(rearArch);

    const disc = new THREE.Mesh(oculusDiscGeo, mats.royalGlassInlay);
    disc.position.set(bx, 4.78, -10.96);
    const frame = new THREE.Mesh(oculusRingGeo, mats.champagneGold);
    frame.position.set(bx, 4.78, -10.95);
    midArchGroup.add(disc, frame);
  }

  // (已移除与基底 scrollBracketGeo 重叠的第二套细丝卷草撑架，统一由基底加粗实心锻铁卷草承担穹顶肋撑)

  // 2b. 花圃矮墙唯一非重叠欧式雪瓷雕花壁柱 + R9 P2-F3 柱间凹框浮雕石板与雕花柱基（告别平白水泥花坛墙！）
  const wingTiers = [
    { w: 10.6, h: 0.42, d: 2.35, z: -4.15, xOff: 8.6 },
    { w: 10.2, h: 0.86, d: 2.45, z: -6.55, xOff: 8.8 },
  ];
  const bedPilasterGeo0 = tracker.geo(new THREE.BoxGeometry(0.18, 0.34, 0.06));
  const bedPilasterGeo1 = tracker.geo(new THREE.BoxGeometry(0.18, 0.72, 0.06));
  const bedPilCapGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.042, 0.088));
  const bedPilBaseGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.056, 0.088));
  const bedDadoOut0 = tracker.geo(new THREE.BoxGeometry(1.56, 0.22, 0.022));
  const bedDadoIn0 = tracker.geo(new THREE.BoxGeometry(1.40, 0.14, 0.032));
  const bedDadoOut1 = tracker.geo(new THREE.BoxGeometry(1.56, 0.54, 0.022));
  const bedDadoIn1 = tracker.geo(new THREE.BoxGeometry(1.40, 0.40, 0.032));
  const pierReliefOuterGeo = tracker.geo(new THREE.BoxGeometry(0.38, 0.48, 0.016));
  const pierReliefInnerGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.38, 0.024));

  [-1, 1].forEach((side) => {
    for (let t = 0; t < wingTiers.length; t++) {
      const tr = wingTiers[t];
      const cx = side * tr.xOff;
      const frontZ = tr.z + tr.d * 0.5 + 0.026;
      const pilGeo = t === 0 ? bedPilasterGeo0 : bedPilasterGeo1;
      const dadoOutGeo = t === 0 ? bedDadoOut0 : bedDadoOut1;
      const dadoInGeo = t === 0 ? bedDadoIn0 : bedDadoIn1;
      for (let p = -2; p <= 2; p++) {
        const px = cx + p * 2.12;
        const pil = new THREE.Mesh(pilGeo, mats.marbleCoping);
        pil.position.set(px, tr.h * 0.5, frontZ);
        const cap = new THREE.Mesh(bedPilCapGeo, mats.seamlessPorcelain);
        cap.position.set(px, tr.h - 0.042, frontZ + 0.008);
        const pBase = new THREE.Mesh(bedPilBaseGeo, mats.seamlessPorcelain);
        pBase.position.set(px, 0.14, frontZ + 0.008);
        midArchGroup.add(pil, cap, pBase);
        if (p < 2) {
          const bayX = cx + (p + 0.5) * 2.12;
          const dOut = new THREE.Mesh(dadoOutGeo, mats.fluteRecess);
          dOut.position.set(bayX, tr.h * 0.52, frontZ - 0.012);
          const dIn = new THREE.Mesh(dadoInGeo, mats.seamlessPorcelain);
          dIn.position.set(bayX, tr.h * 0.52, frontZ - 0.006);
          midArchGroup.add(dOut, dIn);
        }
      }
    }

    // 4 座花圃转角石柱正面改为纯净同色系雪瓷双层浅浮雕框（彻底清理突兀暗褐色金属圆点！）
    const pierXs = [side * 3.25, side * 13.95];
    for (let k = 0; k < pierXs.length; k++) {
      const px = pierXs[k];
      const relOut = new THREE.Mesh(pierReliefOuterGeo, mats.fluteRecess);
      relOut.position.set(px, 0.50, -2.816);
      const relIn = new THREE.Mesh(pierReliefInnerGeo, mats.seamlessPorcelain);
      relIn.position.set(px, 0.50, -2.810);
      midArchGroup.add(relOut, relIn);
    }
  });

  // ===========================================================================
  // 3. R4 轻柔冷灰蓝单层接触阴影（实体 castShadow 家具下方严控 <= 0.12 防叠死黑）
  // ===========================================================================
  // 3a. 中央喷泉 3D 大理石基台外缘下方轻柔羽化 AO + 外移坐实石阶的复古青铜蒸汽阀组 (2.17, -1.56)
  addContactShadow(0.0, -3.2, 6.32, 6.32, 0.11, { shape: 'oval', y: 0.007 });
  addContactShadow(2.17, -1.56, 0.48, 0.48, 0.12, { shape: 'oval', y: 0.068 });

  // 3b. 左侧雪瓷花艺台（同步前移 z=-2.08）与右侧藤蔓长椅（均含实体 castShadow，贴花压至 0.11 防叠死黑）
  addContactShadow(-8.6, -2.08, 2.55, 1.24, 0.11, { shape: 'rect', y: 0.009 });
  addContactShadow(8.8, -2.0, 2.28, 1.00, 0.11, { shape: 'rect', y: 0.009, rotY: -0.12 });

  // 3c. 门廊雪瓷落地灯（R9 P0-F2：同步内移 ±14.32, -2.02 远离拱门！）与 4 座花圃转角石柱墩
  addContactShadow(-14.32, -2.02, 0.92, 0.92, 0.12, { shape: 'oval', y: 0.009 });
  addContactShadow(14.32, -2.02, 0.92, 0.92, 0.12, { shape: 'oval', y: 0.009 });
  [[-3.25, -3.15], [-13.95, -3.15], [3.25, -3.15], [13.95, -3.15]].forEach(([px, pz]) => {
    addContactShadow(px, pz, 0.96, 0.96, 0.11, { shape: 'rect', y: 0.009 });
  });

  // 3d. 4 座铁艺花架双足雪瓷法兰底座接地影（随拱门稳落于一层花坛安全内侧 y=0.506）
  for (let i = 0; i < arborPosSpecs.length; i++) {
    const ap = arborPosSpecs[i];
    const cosR = Math.cos(ap.rotY);
    const sinR = Math.sin(ap.rotY);
    [-1.15, 1.15].forEach((ox) => {
      const wx = ap.x + ox * cosR;
      const wz = ap.z - ox * sinR;
      addContactShadow(wx, wz, 0.50, 0.90, 0.09, { shape: 'rect', y: 0.506, rotY: ap.rotY });
    });
  }

  // 3e. 左右拱形玻璃门石阶、花圃矮墙脚轻柔 AO、与前景大柱底座轻柔接地影
  addContactShadow(-16.1, 0.6, 1.55, 3.65, 0.11, { shape: 'rect', y: 0.008 });
  addContactShadow(16.1, 0.6, 1.55, 3.65, 0.11, { shape: 'rect', y: 0.008 });
  addContactShadow(-8.6, -2.86, 10.6, 0.44, 0.10, { shape: 'rect', y: 0.007 });
  addContactShadow(8.6, -2.86, 10.6, 0.44, 0.10, { shape: 'rect', y: 0.007 });
  for (let i = 0; i < fgPierXs.length; i++) {
    addContactShadow(fgPierXs[i], frontArchZ, 1.56, 1.02, 0.11, { shape: 'rect', y: 0.009 });
  }

  // ===========================================================================
  // 4. P1-1 左右远角高低错落非对称「冷翡翠 / 冰霜蓝绿立体冰晶绣球温室灌木簇」
  //    彻底替代旧版高饱和荧光草绿、左右镜像复制粘贴的塑料馒头灌木球！
  //    严格锁定冷翡翠/冰霜蓝绿调（#2C6B5F ~ #478C80）+ 雪瓷白/冰蓝立体绣球花团，
  //    稳坐三层花坛土面 y=1.40 且安全退让白石挡墙（z <= -8.45），零穿模！
  // ===========================================================================
  function makeFrostHydrangeaLeafTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, sz, sz);

    function drawColdEmeraldLeaf(x, y, s, rot, colBase, colTip) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      const grad = ctx.createLinearGradient(0, s * 0.9, 0, -s * 0.9);
      grad.addColorStop(0.0, colBase);
      grad.addColorStop(0.72, colTip);
      grad.addColorStop(1.0, '#62a498');
      ctx.fillStyle = grad;
      ctx.beginPath();
      // 柔和锯齿卵圆绣球宽叶轮廓
      ctx.moveTo(0, s * 0.85);
      ctx.bezierCurveTo(s * 0.62, s * 0.68, s * 0.74, -s * 0.12, s * 0.34, -s * 0.62);
      ctx.quadraticCurveTo(s * 0.14, -s * 0.84, 0, -s * 0.96);
      ctx.quadraticCurveTo(-s * 0.14, -s * 0.84, -s * 0.34, -s * 0.62);
      ctx.bezierCurveTo(-s * 0.74, -s * 0.12, -s * 0.62, s * 0.68, 0, s * 0.85);
      ctx.closePath();
      ctx.fill();

      // 霜青羽状主叶脉与 4 对侧脉
      ctx.strokeStyle = 'rgba(156, 214, 208, 0.44)';
      ctx.lineWidth = Math.max(1.0, s * 0.048);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, s * 0.78);
      ctx.lineTo(0, -s * 0.82);
      const veins = [0.42, 0.10, -0.22, -0.50];
      for (let v = 0; v < veins.length; v++) {
        const vy = s * veins[v];
        const vw = s * (0.44 - v * 0.06);
        ctx.moveTo(0, vy);
        ctx.lineTo(vw, vy - s * 0.20);
        ctx.moveTo(0, vy);
        ctx.lineTo(-vw, vy - s * 0.20);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 冷褐灰木质分叉细枝
    ctx.strokeStyle = '#334d4a';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    const twigs = [[58, 176], [198, 176], [76, 98], [182, 98], [128, 48]];
    for (let i = 0; i < twigs.length; i++) {
      ctx.beginPath();
      ctx.moveTo(128, 244);
      ctx.quadraticCurveTo(128 + (twigs[i][0] - 128) * 0.45, 192, twigs[i][0], twigs[i][1]);
      ctx.stroke();
    }

    // 11 片冷翡翠/冰霜蓝绿（#2C6B5F ~ #478C80）错落绣球宽叶
    const leafSpecs = [
      [66,  180, 42, -0.92, '#24584e', '#2c6b5f'],
      [190, 180, 42,  0.92, '#24584e', '#2c6b5f'],
      [92,  148, 46, -0.48, '#2c6b5f', '#387d71'],
      [164, 148, 46,  0.48, '#2c6b5f', '#387d71'],
      [74,  100, 40, -0.72, '#327568', '#41877b'],
      [182, 100, 40,  0.72, '#327568', '#41877b'],
      [128, 134, 48,  0.04, '#2c6b5f', '#3b8074'],
      [102,  68, 36, -0.30, '#387d71', '#478c80'],
      [154,  68, 36,  0.30, '#387d71', '#478c80'],
      [128,  44, 34,  0.00, '#3e8477', '#4f968a'],
      [128, 198, 42, -0.06, '#22534a', '#2f7064'],
    ];
    for (let i = 0; i < leafSpecs.length; i++) {
      const [lx, ly, ls, lr, c1, c2] = leafSpecs[i];
      drawColdEmeraldLeaf(lx, ly, ls, lr, c1, c2);
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function createFrostHydrangeaClusterGeo() {
    // 7 朵 4 瓣立体冰晶绣球小花组成蓬松花序团（零低模十二面体球！）
    const petal = new THREE.PlaneGeometry(0.056, 0.064, 2, 2);
    const pp = petal.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i);
      const y = pp.getY(i);
      const t = Math.max(0, Math.min(1, (y + 0.032) / 0.064));
      const w = Math.sin(Math.pow(t, 0.60) * Math.PI);
      pp.setXYZ(i, x * w * 1.18, t * 0.064, Math.pow(t, 1.5) * 0.012 + Math.abs(x) * 0.16);
    }
    petal.computeVertexNormals();

    const florets = [
      [0.000, 0.056,  0.000,  0.00,  0.00,  0.00],
      [0.068, 0.024,  0.040,  0.36,  0.42, -0.44],
      [-0.064, 0.026, 0.044,  0.32, -0.48,  0.42],
      [0.042, 0.020, -0.064, -0.42,  0.26, -0.34],
      [-0.046, 0.022, -0.060, -0.38, -0.30,  0.36],
      [0.088, -0.014, -0.016, 0.12,  0.90, -0.68],
      [-0.086, -0.012, -0.012, 0.14, -0.92,  0.66],
    ];
    const srcPos = petal.attributes.position;
    const srcNorm = petal.attributes.normal;
    const srcIdx = petal.index;
    const vPerP = srcPos.count;
    const totalP = florets.length * 4;
    const outPos = new Float32Array(vPerP * totalP * 3);
    const outNorm = new Float32Array(vPerP * totalP * 3);
    const outCol = new Float32Array(vPerP * totalP * 3);
    const outIdx = [];
    const dummy = new THREE.Object3D();
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    const nMat = new THREE.Matrix3();
    const bloomTones = [
      [0.94, 0.98, 1.00],
      [0.80, 0.92, 1.00],
      [0.68, 0.85, 0.99],
      [0.88, 0.96, 1.00],
    ];

    let pCursor = 0;
    for (let fi = 0; fi < florets.length; fi++) {
      const [ox, oy, oz, rx, ry, rz] = florets[fi];
      const tone = bloomTones[fi % bloomTones.length];
      for (let p = 0; p < 4; p++) {
        const pa = (p / 4) * Math.PI * 2 + fi * 0.41;
        dummy.position.set(ox, oy, oz);
        dummy.rotation.set(rx, ry + pa, rz);
        dummy.rotateX(1.18);
        dummy.scale.setScalar(1.0);
        dummy.updateMatrix();
        nMat.getNormalMatrix(dummy.matrix);
        const vOff = pCursor * vPerP;
        for (let i = 0; i < vPerP; i++) {
          v.fromBufferAttribute(srcPos, i).applyMatrix4(dummy.matrix);
          outPos[(vOff + i) * 3]     = v.x;
          outPos[(vOff + i) * 3 + 1] = v.y;
          outPos[(vOff + i) * 3 + 2] = v.z;
          n.fromBufferAttribute(srcNorm, i).applyMatrix3(nMat).normalize();
          outNorm[(vOff + i) * 3]     = n.x;
          outNorm[(vOff + i) * 3 + 1] = n.y;
          outNorm[(vOff + i) * 3 + 2] = n.z;
          outCol[(vOff + i) * 3]     = tone[0];
          outCol[(vOff + i) * 3 + 1] = tone[1];
          outCol[(vOff + i) * 3 + 2] = tone[2];
        }
        for (let k = 0; k < srcIdx.count; k++) outIdx.push(srcIdx.getX(k) + vOff);
        pCursor++;
      }
    }
    petal.dispose();
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
    merged.setAttribute('color', new THREE.BufferAttribute(outCol, 3));
    merged.setIndex(outIdx);
    return tracker.geo(merged);
  }

  const frostLeafTex = makeFrostHydrangeaLeafTex();
  const frostLeafCardGeo = tracker.geo(new THREE.PlaneGeometry(0.54, 0.56, 3, 4));
  {
    const fp = frostLeafCardGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const fx = fp.getX(i);
      const fy = fp.getY(i);
      const t = Math.max(0, Math.min(1, (fy + 0.28) / 0.56));
      const archZ = Math.pow(t, 1.55) * 0.14 + (fx * fx) * 0.42;
      fp.setXYZ(i, fx, t * 0.56, archZ);
    }
    frostLeafCardGeo.computeVertexNormals();
  }
  const frostShrubLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: frostLeafTex ? 0xeaf8f5 : 0x36796c,
    ...(frostLeafTex ? { map: frostLeafTex, transparent: true, alphaTest: 0.22 } : {}),
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const frostShrubStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4d4d,
    roughness: 0.82,
    metalness: 0.04,
  }));
  const frostHydrangeaMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4fbff,
    emissive: new THREE.Color(0x7cc8fa),
    emissiveIntensity: 0.14,
    roughness: 0.26,
    metalness: 0.02,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
    vertexColors: true,
    side: THREE.DoubleSide,
  }));
  const frostHydClusterGeo = createFrostHydrangeaClusterGeo();

  function buildAsymmetricFrostShrubCluster(sideName, subClumps, seed) {
    let s = seed >>> 0;
    const rng = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const clusterGroup = new THREE.Group();
    clusterGroup.name = `corner_frost_shrub_${sideName}`;
    const leafColors = [0x2c6b5f, 0x34766a, 0x3e8275, 0x478c80];
    const tmpTint = new THREE.Color();
    const swayTargets = [];
    let maxH = 0;

    for (let ci = 0; ci < subClumps.length; ci++) {
      const sc = subClumps[ci];
      if (sc.h > maxH) maxH = sc.h;
      const clump = new THREE.Group();
      clump.position.set(sc.x, sc.y, sc.z);

      // 1. 曲折分叉冷调温室木质枝干
      const branchCount = isSoftware ? 5 : 7;
      for (let b = 0; b < branchCount; b++) {
        const ba = (b / branchCount) * Math.PI * 2 + rng() * 0.55;
        const reachR = sc.r * (0.42 + rng() * 0.34);
        const bh = sc.h * (0.58 + rng() * 0.34);
        const bCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ba) * 0.03, -0.02, Math.sin(ba) * 0.03),
          new THREE.Vector3(Math.cos(ba) * reachR * 0.52, bh * 0.52, Math.sin(ba) * reachR * 0.52),
          new THREE.Vector3(Math.cos(ba) * reachR, bh * 0.92, Math.sin(ba) * reachR),
        ]);
        const stem = new THREE.Mesh(
          tracker.geo(new THREE.TubeGeometry(bCurve, 10, 0.016, 6, false)),
          frostShrubStemMat
        );
        clump.add(stem);
      }

      // 2. 高低错落立体交叉冷翡翠叶冠（绝非圆馒头球！）
      const cardCount = isSoftware ? 18 : 26;
      const leafInst = new THREE.InstancedMesh(frostLeafCardGeo, frostShrubLeafMat, cardCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < cardCount; i++) {
        const tier = i < Math.floor(cardCount * 0.42) ? 0 : (i < Math.floor(cardCount * 0.78) ? 1 : 2);
        const a = i * 2.39996 + rng() * 0.48;
        const rad = sc.r * (tier === 0 ? (0.36 + rng() * 0.36) : tier === 1 ? (0.20 + rng() * 0.30) : (0.05 + rng() * 0.22));
        const ly = sc.h * (tier === 0 ? (0.06 + rng() * 0.24) : tier === 1 ? (0.32 + rng() * 0.28) : (0.56 + rng() * 0.26));
        const cardSc = (0.72 + rng() * 0.44) * (tier === 2 ? 0.84 : 1.0);
        dummy.position.set(Math.cos(a) * rad, ly, Math.sin(a) * rad * 0.82);
        dummy.rotation.order = 'YXZ';
        dummy.rotation.set(
          (tier === 0 ? 0.32 : tier === 1 ? 0.16 : -0.04) + (rng() - 0.5) * 0.22,
          -a + Math.PI * 0.5 + (rng() - 0.5) * 0.45,
          (rng() - 0.5) * 0.24
        );
        dummy.scale.set(cardSc * (0.92 + rng() * 0.20), cardSc * (0.88 + rng() * 0.24), cardSc);
        dummy.updateMatrix();
        leafInst.setMatrixAt(i, dummy.matrix);

        // 冷翡翠 ~ 冰霜蓝绿调柔和深浅明暗，彻底杜绝亮荧光黄绿！
        tmpTint.setHex(leafColors[(i + ci) % leafColors.length]);
        if (frostLeafTex) {
          // 贴图本身已是冷翡翠色，只叠温柔冷绿白系数避免过度压黑
          tmpTint.lerp(tmpColor.setHex(0xffffff), 0.72);
        }
        leafInst.setColorAt(i, tmpTint);
      }
      leafInst.instanceMatrix.needsUpdate = true;
      if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
      clump.add(leafInst);

      // 3. 立体多瓣冰晶绣球花球（高低参差嵌于冠层上部与侧枝）
      const bloomCount = isSoftware ? Math.max(5, Math.round(sc.blooms * 0.7)) : sc.blooms;
      const bloomInst = new THREE.InstancedMesh(frostHydClusterGeo, frostHydrangeaMat, bloomCount);
      for (let b = 0; b < bloomCount; b++) {
        const ba = b * 2.39996 + ci * 1.1 + rng() * 0.42;
        const frac = (b + 0.4) / bloomCount;
        const br = sc.r * (0.14 + Math.sqrt(frac) * 0.54);
        const by = sc.h * (0.38 + (1.0 - frac * 0.58) * 0.52) + (rng() - 0.5) * 0.10;
        dummy.position.set(Math.cos(ba) * br, by, Math.sin(ba) * br * 0.80);
        dummy.rotation.set(0.28 + (rng() - 0.5) * 0.36, -ba + Math.PI * 0.5, (rng() - 0.5) * 0.35);
        dummy.scale.setScalar((0.92 + rng() * 0.42) * sc.bloomScale);
        dummy.updateMatrix();
        bloomInst.setMatrixAt(b, dummy.matrix);
      }
      bloomInst.instanceMatrix.needsUpdate = true;
      clump.add(bloomInst);

      clusterGroup.add(clump);
      swayTargets.push({ clump, phase: ci * 1.35 + seed * 0.01 });
    }

    clusterGroup.userData = {
      isCornerFrostShrub: true,
      side: sideName,
      clumpCount: subClumps.length,
      maxHeight: maxH,
      clumpSignature: subClumps.map((c) => `${c.x.toFixed(2)},${c.h.toFixed(2)},${c.z.toFixed(2)}`).join('|'),
      palette: ['#2C6B5F', '#34766A', '#3E8275', '#478C80'],
    };

    const handle = {
      group: clusterGroup,
      sway(elapsed, strength) {
        for (let i = 0; i < swayTargets.length; i++) {
          const st = swayTargets[i];
          st.clump.rotation.z = Math.sin(elapsed * 1.25 + st.phase) * 0.016 * strength;
          st.clump.rotation.x = Math.cos(elapsed * 0.98 + st.phase) * 0.010 * strength;
        }
      },
    };
    return handle;
  }

  // 左右远角彻底非对称布局（R9 P0-F3：左角灌木微外移至 x∈[-13.42,-12.38]，彻底清零与 Tier 3 铃兰 (-11.55,-9.32) 穿模！）
  const leftCornerShrub = buildAsymmetricFrostShrubCluster('left', [
    { x: -12.88, y: 1.40, z: -9.62, r: 0.68, h: 1.46, blooms: 10, bloomScale: 1.08 },
    { x: -12.44, y: 1.40, z: -9.06, r: 0.44, h: 0.88, blooms: 7,  bloomScale: 0.92 },
    { x: -13.42, y: 1.40, z: -9.24, r: 0.54, h: 1.14, blooms: 8,  bloomScale: 0.98 },
  ], 443);
  const rightCornerShrub = buildAsymmetricFrostShrubCluster('right', [
    { x:  13.06, y: 1.40, z: -9.62, r: 0.76, h: 1.62, blooms: 12, bloomScale: 1.12 },
    { x:  11.78, y: 1.40, z: -9.38, r: 0.66, h: 1.24, blooms: 9,  bloomScale: 1.00 },
    { x:  12.48, y: 1.40, z: -8.94, r: 0.50, h: 0.78, blooms: 6,  bloomScale: 0.88 },
  ], 619);

  group.add(leftCornerShrub.group, rightCornerShrub.group);
  swayingFoliage.push(
    { handle: leftCornerShrub, phase: 0.35, scale: 0.55 },
    { handle: rightCornerShrub, phase: 1.42, scale: 0.58 }
  );

  // 仅在花圃前与外翼通道撒极少量精致雪白铃兰落瓣（彻底留净修剪台周围与水洼周围地面！）
  const scatterSpecs = [
    { type: 'petals', x: -7.8, z: -0.95, w: 2.8, d: 1.2, count: 9, scale: 0.62, color: 0xf4fbff, seed: 521 },
    { type: 'petals', x:  7.8, z: -0.95, w: 2.8, d: 1.2, count: 9, scale: 0.62, color: 0xeef8ff, seed: 523 },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const ss = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, {
      type: ss.type,
      count: isSoftware ? Math.max(5, Math.round(ss.count * 0.7)) : ss.count,
      width: ss.w,
      depth: ss.d,
      scale: ss.scale,
      color: ss.color,
      y: 0.015,
      seed: ss.seed,
    });
    recolorSnowPetals(cl, i * 3);
    cl.position.set(ss.x, 0, ss.z);
    group.add(cl);
    scatterClusters.push(cl);
  }

  // ===========================================================================
  // 5. 零 GC 实时帧更新（壁灯昼夜微光、绿植摇曳、落瓣微颤）
  // ===========================================================================
  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const nightF = e.nightFactor || 0;
    const duskF = e.duskFactor || 0;

    mats.royalGlassInlay.emissiveIntensity = 0.22 + duskF * 0.16 + nightF * 0.34 + 0.04 * Math.sin(elapsed * 1.8);
    mats.frostBell.emissiveIntensity = 0.26 + nightF * 0.42 + 0.06 * Math.sin(elapsed * 2.4);
    // 清晨严格 <= 0.18，黄昏与夜晚柔和点亮壁灯微暖光晕（0 PointLight）
    mats.sconceShade.emissiveIntensity = 0.14 + duskF * 0.28 + nightF * 0.52 + 0.02 * Math.sin(elapsed * 2.1);

    const windAmt = 0.55 + rawWind * 1.1;
    for (let i = 0; i < swayingFoliage.length; i++) {
      const f = swayingFoliage[i];
      f.handle.sway(elapsed + f.phase, windAmt * f.scale);
    }

    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try {
        restorers[i]();
      } catch (_) {}
    }
    restorers.length = 0;
    swayingFoliage.length = 0;
    scatterClusters.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
