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
  //    （彻底移除旧版垂直矩形绿贴图屏风！完全配合基底全新 3D 螺旋缠绕花藤与立体白玫瑰绣球顶冠）
  // ===========================================================================
  const arborPosSpecs = [
    { x: -12.2, z: -3.5, rotY: 0.18, seed: 31 },
    { x: -5.1,  z: -3.4, rotY: 0.08, seed: 47 },
    { x: 4.8,   z: -3.3, rotY: -0.06, seed: 63 },
    { x: 12.2,  z: -3.5, rotY: -0.18, seed: 79 },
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

    // 沿半圆拱线错落垂挂 8 串精致冰白铃兰小花铃（避开 x=4.8 拱顶中央风铃区）
    for (let b = 0; b < 8; b++) {
      const u = 0.12 + (b / 7) * 0.76;
      if (ap.x === 4.8 && u > 0.38 && u < 0.62) continue;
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

  // 2b. 花圃矮墙唯一非重叠欧式雕花壁柱与鎏金花结（基底已移除重复普通壁柱，零双层面板打架！）
  const wingTiers = [
    { w: 10.6, h: 0.42, d: 2.35, z: -4.15, xOff: 8.6 },
    { w: 10.2, h: 0.86, d: 2.45, z: -6.55, xOff: 8.8 },
  ];
  const bedPilasterGeo0 = tracker.geo(new THREE.BoxGeometry(0.18, 0.34, 0.08));
  const bedPilasterGeo1 = tracker.geo(new THREE.BoxGeometry(0.18, 0.72, 0.08));
  const bedMedallionGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.018, 12));
  bedMedallionGeo.rotateX(Math.PI * 0.5);

  [-1, 1].forEach((side) => {
    for (let t = 0; t < wingTiers.length; t++) {
      const tr = wingTiers[t];
      const cx = side * tr.xOff;
      const frontZ = tr.z + tr.d * 0.5 + 0.032;
      const pilGeo = t === 0 ? bedPilasterGeo0 : bedPilasterGeo1;
      for (let p = -2; p <= 2; p++) {
        const px = cx + p * 2.12;
        const pil = new THREE.Mesh(pilGeo, mats.marbleCoping);
        pil.position.set(px, tr.h * 0.5, frontZ);
        const med = new THREE.Mesh(bedMedallionGeo, mats.champagneGold);
        med.position.set(px, tr.h * 0.54, frontZ + 0.046);
        midArchGroup.add(pil, med);
      }
    }

    // 4 座花圃转角石柱正面仅镶嵌淡金纹章花结（零重复石盒叠加！）
    const pierXs = [side * 3.25, side * 13.95];
    for (let k = 0; k < pierXs.length; k++) {
      const px = pierXs[k];
      const crestDisc = new THREE.Mesh(bedMedallionGeo, mats.champagneGold);
      crestDisc.position.set(px, 0.52, -2.80);
      crestDisc.scale.set(1.45, 1.45, 1.0);
      midArchGroup.add(crestDisc);
    }
  });

  // ===========================================================================
  // 3. R4 轻柔冷灰蓝单层接触阴影（实体 castShadow 家具下方严控 <= 0.12 防叠死黑）
  // ===========================================================================
  // 3a. 中央喷泉 3D 大理石基台外缘下方轻柔羽化 AO + 外移坐实石阶的复古青铜蒸汽阀组 (2.17, -1.56)
  addContactShadow(0.0, -3.2, 6.32, 6.32, 0.11, { shape: 'oval', y: 0.007 });
  addContactShadow(2.17, -1.56, 0.48, 0.48, 0.12, { shape: 'oval', y: 0.068 });

  // 3b. 左侧雪瓷花艺台与右侧藤蔓长椅（均含实体 castShadow，贴花压至 0.11 防叠死黑）
  addContactShadow(-8.6, -2.2, 2.55, 1.24, 0.11, { shape: 'rect', y: 0.009 });
  addContactShadow(8.8, -2.0, 2.48, 1.08, 0.11, { shape: 'rect', y: 0.009, rotY: -0.12 });

  // 3c. 门廊雪瓷落地灯 (±14.8, -1.75) 与 4 座花圃转角石柱墩
  addContactShadow(-14.8, -1.75, 0.98, 0.98, 0.12, { shape: 'oval', y: 0.009 });
  addContactShadow(14.8, -1.75, 0.98, 0.98, 0.12, { shape: 'oval', y: 0.009 });
  [[-3.25, -3.15], [-13.95, -3.15], [3.25, -3.15], [13.95, -3.15]].forEach(([px, pz]) => {
    addContactShadow(px, pz, 0.96, 0.96, 0.11, { shape: 'rect', y: 0.009 });
  });

  // 3d. 4 座铁艺花架双足接地影
  for (let i = 0; i < arborPosSpecs.length; i++) {
    const ap = arborPosSpecs[i];
    const cosR = Math.cos(ap.rotY);
    const sinR = Math.sin(ap.rotY);
    [-1.15, 1.15].forEach((ox) => {
      const wx = ap.x + ox * cosR;
      const wz = ap.z - ox * sinR;
      addContactShadow(wx, wz, 0.54, 0.80, 0.12, { shape: 'rect', y: 0.009, rotY: ap.rotY });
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
  // 4. R6 远后角柔和绿植过渡（零挡铃兰，对齐三层花圃新土面 y=1.40）与极稀疏精致雪白落瓣
  // ===========================================================================
  const terraceFoliageSpecs = [
    { x: -12.6, y: 1.40, z: -9.55, variant: 'bush', style: 'snowPine', w: 1.85, h: 1.28, d: 1.25, color: 0xe2f2fb, seed: 443 },
    { x:  12.6, y: 1.40, z: -9.55, variant: 'bush', style: 'snowPine', w: 1.85, h: 1.28, d: 1.25, color: 0xe2f2fb, seed: 461 },
  ];
  for (let i = 0; i < terraceFoliageSpecs.length; i++) {
    const tf = terraceFoliageSpecs[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: tf.variant,
      style: tf.style,
      width: tf.w,
      height: tf.h,
      depth: tf.d,
      layers: isSoftware ? 4 : 5,
      color: tf.color,
      swayAmp: 0.020,
      withShadow: false,
      seed: tf.seed,
    });
    cl.position.set(tf.x, tf.y, tf.z);
    group.add(cl);
    swayingFoliage.push({ handle: cl, phase: i * 0.72, scale: 0.55 });
  }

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
