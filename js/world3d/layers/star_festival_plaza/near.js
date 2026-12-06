/**
 * js/world3d/layers/star_festival_plaza/near.js
 * 王都 · 星辰祭夜市广场（star_festival_plaza）— 前景框景、中景建筑精修与湿石倒影层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、tracker 全量释放契约：
 *   1. 清剿前景 6 座花箱中的低模塑料绿块与多面体球（按精确特征可逆隐藏，dispose 完整恢复），
 *      原位换为细腻多层 H.createLayeredFoliageCluster（frostBloom / wisteria / rose）手绘花丛与垂藤
 *   2. R2 电影级前景框景（z > walkBounds.maxZ，留空中央视野与 hero/near/props/far 4 机位）：
 *      左右对称前景星辰祭花拱翼（白石淡金哥特尖拱 + 紫藤/冰花/蔷薇花簇 + 皇家蓝镶金三角彩旗串 + 低垂星灯笼）
 *   3. R3 中景拱廊与立面解积木化：东西节庆门坊哥特券、广场北缘星辰祭三连礼仪拱廊、中景排屋凹窗尖拱套、
 *      10 面皇家蓝与星金八芒星纹章长幅挂旗（H.createDrapedFabricBanner，微风柔摆）
 *   4. R4 湿石星光倒影浅水镜（5 处 H.createWetPuddleMirror + 主角踏水星漪）+ 全员接触阴影贴花（去悬浮）
 *   5. R7 广场中景漂浮上升的祈愿星火与暖金星辉光尘（4 组 H.createSunbeamDustMotes）
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'star_festival_plaza_near_layer';

  const walkBounds = (meta && meta.walkBounds) || { minX: -23.5, maxX: 23.5, minZ: -2.6, maxZ: 2.8 };
  const fgBaseZ = walkBounds.maxZ + 0.85; // 3.65

  // 共享 worldTex PBR 程序化贴图（仅引用，严禁放入 tracker.tex；无 document 环境安全兜底）
  const hasDom = typeof document !== 'undefined' && typeof document.createElement === 'function';
  function safeTex(fn) {
    if (!hasDom) return null;
    try { return fn() || null; } catch (_) { return null; }
  }
  const bumpAshlar = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const roughAshlar = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);
  const bumpIron = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const roughIron = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const bumpWood = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);
  const glowDiscTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xecf3fc,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.58,
    metalness: 0.08,
  }));

  const plinthStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaab9d0,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughnessMap: roughAshlar,
    roughness: 0.88,
    metalness: 0.03,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b2333,
    bumpMap: bumpIron,
    bumpScale: 0.015,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.86,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeac76e,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38251c,
    bumpMap: bumpWood,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.03,
  }));

  // 皇家蓝镶金三角彩旗材质组
  const pennantBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    emissive: new THREE.Color(0x0d2d7a),
    emissiveIntensity: 0.22,
    roughness: 0.62,
    metalness: 0.10,
    side: THREE.DoubleSide,
  }));
  const pennantGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0cf7b,
    emissive: new THREE.Color(0xb88628),
    emissiveIntensity: 0.26,
    roughness: 0.42,
    metalness: 0.55,
    side: THREE.DoubleSide,
  }));
  const pennantIceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbe8ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.24,
    roughness: 0.54,
    metalness: 0.14,
    side: THREE.DoubleSide,
  }));

  // 前景低垂星灯笼材质（纯自发光 + 柔光晕，严格零 PointLight，灯笼玻璃 <= 0.85 防过曝）
  const fgLanternWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffbe52),
    emissiveIntensity: 0.78,
    roughness: 0.24,
    metalness: 0.04,
  }));
  const fgLanternIceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf7ff,
    emissive: new THREE.Color(0x6fd0ff),
    emissiveIntensity: 0.76,
    roughness: 0.20,
    metalness: 0.08,
  }));

  // 动态收集器
  const maskedLowPolyNodes = [];
  const foliageAnimators = [];
  const planterVineSwayers = [];
  const boughSwayers = [];
  const pennantSwingers = [];
  const hangingLanterns = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

  /* ==========================================================================
   * 【零】清剿原场景前景 6 座雪瓷大理石花槽中的低模兜底绿块与 Dodecahedron 花球
   *      （严格可逆隐藏，保留雪瓷雕花石槽底座与微起伏颗粒营养土，原位升级饱满前中后三层花灌 + 自然翻越盆沿的高分段垂花枝蔓）
   * ========================================================================== */
  const replacedBoxSites = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isGroup &&
        obj.position &&
        ((obj.userData && obj.userData.isFgPlanter) ||
          (obj.position.z >= 3.95 && obj.position.z <= 4.45 && Array.isArray(obj.children) && obj.children.length >= 6))
      ) {
        let matchedLowPoly = 0;
        for (let k = 0; k < obj.children.length; k++) {
          const ch = obj.children[k];
          if (!ch || !ch.isMesh || !ch.geometry) continue;
          const gType = ch.geometry.type;
          const isGreenSlab = gType === 'BoxGeometry' && ch.position && ch.position.y > 0.55 && !(ch.name && ch.name.includes('soil'));
          const isPolyBall = gType === 'DodecahedronGeometry' || gType === 'IcosahedronGeometry' || gType === 'SphereGeometry';
          if (isGreenSlab || isPolyBall) {
            maskedLowPolyNodes.push({ obj: ch, prevVisible: ch.visible });
            ch.visible = false;
            matchedLowPoly++;
          }
        }
        if (matchedLowPoly > 0) {
          replacedBoxSites.push({ x: obj.position.x, z: obj.position.z });
        }
      }
    }
  }

  // 在 6 座雪瓷花槽原位植入饱满前中后三层花灌与自然翻过盆沿垂落的高分段垂花枝蔓（零隔空花带、零穿正面大理石立面！）
  const boxFallbackSites = replacedBoxSites.length > 0
    ? replacedBoxSites
    : [
        { x: -17.5, z: 4.05 }, { x: -11.2, z: 4.25 }, { x: -4.05, z: 4.30 },
        { x: 4.85, z: 4.30 }, { x: 11.4, z: 4.05 }, { x: 18.2, z: 4.25 },
      ];
  const boxStyles = ['frostBloom', 'wisteria', 'rose', 'frostBloom', 'rose', 'wisteria'];
  const vineStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2d5a3c,
    roughness: 0.78,
    metalness: 0.02,
  }));
  const vineLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b7a52,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const vineBlossomMats = [
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 0.28, roughness: 0.44 })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdcc4ff, emissive: new THREE.Color(0x9333ea), emissiveIntensity: 0.24, roughness: 0.46 })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffd1e2, emissive: new THREE.Color(0xe11d48), emissiveIntensity: 0.24, roughness: 0.46 })),
  ];
  const vineLeafGeo = tracker.geo(new THREE.SphereGeometry(0.042, 7, 5));
  vineLeafGeo.scale(1.25, 0.28, 0.72);
  const vinePetalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.036, 0));

  for (let i = 0; i < boxFallbackSites.length; i++) {
    const site = boxFallbackSites[i];
    const fbGroup = new THREE.Group();
    fbGroup.name = `fg_planter_flora_${i}`;
    fbGroup.position.set(site.x, 0, site.z);
    const primaryStyle = boxStyles[i % boxStyles.length];
    const accentStyle = boxStyles[(i + 1) % boxStyles.length];

    // 1) 后排饱满高冠花灌（压实后半盆腔）
    const backCrown = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: primaryStyle,
      width: 1.46,
      height: 0.68,
      depth: 0.34,
      layers: 8,
      swayAmp: 0.038,
      seed: 710 + i * 19,
      withShadow: false,
    });
    backCrown.position.set(0, 0.51, -0.10);
    fbGroup.add(backCrown);
    foliageAnimators.push(backCrown);

    // 2) 中排主花丛（宽幅撑满盆腔左右壁，彻底覆盖土壤接缝）
    const midFlowers = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: accentStyle,
      width: 1.54,
      height: 0.54,
      depth: 0.42,
      layers: 9,
      swayAmp: 0.040,
      seed: 730 + i * 21,
      withShadow: false,
    });
    midFlowers.position.set(0, 0.50, 0.03);
    fbGroup.add(midFlowers);
    foliageAnimators.push(midFlowers);

    // 3) 前排左右双团饱满低矮漫沿花枕（自然贴住营养土前缘并轻溢盆沿）
    [-0.38, 0.38].forEach((ox, sideIdx) => {
      const frontPillow = H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: sideIdx === 0 ? primaryStyle : accentStyle,
        width: 0.76,
        height: 0.38,
        depth: 0.30,
        layers: 6,
        swayAmp: 0.035,
        seed: 760 + i * 29 + sideIdx * 11,
        withShadow: false,
      });
      frontPillow.position.set(ox, 0.50, 0.14);
      fbGroup.add(frontPillow);
      foliageAnimators.push(frontPillow);
    });

    // 4) 5 支高分段自然翻越倒角压顶沿垂落的垂花枝蔓（起于盆内营养土 z=0.17, y=0.55 → 翻越倒角压顶 z=0.41, y=0.58 → 贴石面外侧 z=0.43..0.46 垂落，零穿墙、零隔空！）
    const blossomMat = vineBlossomMats[i % vineBlossomMats.length];
    const stemXs = [-0.56, -0.28, 0.02, 0.30, 0.55];
    for (let s = 0; s < stemXs.length; s++) {
      const sx = stemXs[s];
      const dropLen = 0.26 + ((i + s) % 3) * 0.075;
      const swayOff = ((s % 2 === 0 ? 1 : -1) * 0.062);
      const vPivot = new THREE.Group();
      vPivot.name = 'fg_planter_trailing_vine';
      vPivot.position.set(sx, 0.55, 0.17);
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 0.0, 0.0),                         // 扎根营养土 (z = 0.17, y = 0.55)
        new THREE.Vector3(swayOff * 0.3, 0.052, 0.145),           // 跃上倒角压顶石沿 (z = 0.315, y = 0.602)
        new THREE.Vector3(swayOff * 0.6, 0.028, 0.250),           // 翻过外沿倒角 lip (z = 0.420, y = 0.578 > 0.542!)
        new THREE.Vector3(swayOff * 0.9, -dropLen * 0.45, 0.275), // 柔顺垂落大理石立面外侧 (z = 0.445)
        new THREE.Vector3(swayOff * 0.5, -dropLen, 0.290),        // 梢端微翘 (z = 0.460)
      ]);
      const stemMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(stemCurve, 16, 0.011, 6, false)),
        vineStemMat
      );
      vPivot.add(stemMesh);

      // 沿枝蔓排布 6 对细腻叶片与 4 簇垂花朵
      for (let tIdx = 1; tIdx <= 6; tIdx++) {
        const u = tIdx / 6.3;
        const pt = stemCurve.getPoint(u);
        for (const side of [-1, 1]) {
          const lf = new THREE.Mesh(vineLeafGeo, vineLeafMat);
          lf.position.set(pt.x + side * 0.026, pt.y, pt.z + 0.012);
          lf.rotation.set(0.32, side * 0.48, side * -0.35);
          vPivot.add(lf);
        }
        if (tIdx >= 2 && tIdx <= 5) {
          const fl = new THREE.Mesh(vinePetalGeo, blossomMat);
          fl.position.set(pt.x + ((tIdx % 2 === 0) ? 0.020 : -0.020), pt.y - 0.012, pt.z + 0.024);
          fl.scale.setScalar(0.84 + (tIdx === 3 ? 0.30 : 0));
          vPivot.add(fl);
        }
      }
      fbGroup.add(vPivot);
      planterVineSwayers.push({ pivot: vPivot, phase: i * 1.15 + s * 0.85 });
    }

    // 雪瓷花槽底部贴地接触阴影
    fbGroup.add(H.createContactShadowDecal(tracker, { width: 1.92, depth: 0.98, opacity: 0.40, shape: 'rect' }));
    group.add(fbGroup);
  }

  /* ==========================================================================
   * 【一】R2 电影级前景框景（z > walkBounds.maxZ，严格留空中央广场视野与 4 机位）
   *      左右对称星辰祭花拱翼 + 皇家蓝镶金三角彩旗串 + 低垂定制星灯笼 + 角落紫藤探枝
   * ========================================================================== */

  // 共享定制 LatheGeometry 前景垂吊星灯几何体
  const lanternProfile = [
    new THREE.Vector2(0.002, -0.26),
    new THREE.Vector2(0.06, -0.23),
    new THREE.Vector2(0.14, -0.14),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.15, 0.14),
    new THREE.Vector2(0.08, 0.22),
    new THREE.Vector2(0.002, 0.24),
  ];
  const fgLanternBodyGeo = tracker.geo(new THREE.LatheGeometry(lanternProfile, 8));
  const fgLanternCapGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.125, 0.055, 8));
  const fgLanternTasselGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.022, 0.22, 6));
  const fgLanternCordGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.58, 5));

  // 三角彩旗几何体（顶边挂绳、尖角朝下）
  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(-0.15, 0);
  pennantShape.lineTo(0.15, 0);
  pennantShape.lineTo(0, -0.34);
  pennantShape.closePath();
  const pennantGeo = tracker.geo(new THREE.ShapeGeometry(pennantShape));
  const pennantTrimGeo = tracker.geo(new THREE.BoxGeometry(0.30, 0.024, 0.012));

  function buildHangingStarLantern(useIce, phase, cordLen = 0.58) {
    const safeCordLen = Math.max(0.32, Number(cordLen) || 0.58);
    const lg = new THREE.Group();
    const mountRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.008, 6, 12)), goldMat);
    mountRing.position.y = -0.015;
    const cord = new THREE.Mesh(fgLanternCordGeo, ironMat);
    cord.scale.y = safeCordLen / 0.58;
    cord.position.y = -safeCordLen * 0.5;
    const topCap = new THREE.Mesh(fgLanternCapGeo, goldMat);
    topCap.position.y = -safeCordLen;
    const body = new THREE.Mesh(fgLanternBodyGeo, useIce ? fgLanternIceMat : fgLanternWarmMat);
    body.position.y = -safeCordLen - 0.24;
    const botCap = new THREE.Mesh(fgLanternCapGeo, goldMat);
    botCap.scale.setScalar(0.82);
    botCap.position.y = -safeCordLen - 0.49;
    const tassel = new THREE.Mesh(fgLanternTasselGeo, goldMat);
    tassel.position.y = -safeCordLen - 0.63;

    // 柔光光晕（吃移轴虚化 bokeh，绝不使用 PointLight，严格 <= 0.55）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: useIce ? 0x7dd3fc : 0xffcb66,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -safeCordLen - 0.24;
    halo.scale.set(1.55, 1.55, 1);

    lg.add(mountRing, cord, topCap, body, botCap, tassel, halo);
    hangingLanterns.push({ grp: lg, haloMat, halo, phase, useIce });
    return lg;
  }

  function addForegroundFlowerArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.45,
      height = 6.35,
      frameWidth = 0.40,
      depth = 0.48,
      seedBase = 100,
      isLeft = true,
      withBunting = true,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, 0, z);
    wing.rotation.y = rotY;

    // 1. 雪瓷白石淡金哥特尖拱主体
    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.58,
      color: 0xeaf2fc,
      accentColor: 0xeac76e,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wing.add(arch);

    // 实心白石柱础墩台（稳扎路面下探 -0.22，零悬空）
    const spanW = width + frameWidth * 2 + 0.44;
    const plinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.48, depth + 0.46)),
      plinthStoneMat
    );
    plinth.position.set(0, -0.08, 0);
    plinth.receiveShadow = true;
    const plinthCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.14, 0.14, depth + 0.58)),
      porcelainMat
    );
    plinthCap.position.set(0, 0.22, 0);
    wing.add(plinth, plinthCap);
    wing.add(H.createContactShadowDecal(tracker, { width: spanW + 0.55, depth: depth + 0.92, opacity: 0.42, shape: 'rect' }));

    // 拱角底部低矮铸铁星纹护栏（高度 0.80m，点缀底角景深虚化）
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.055, 0.07)), ironMat);
    railTop.position.set(0, 0.88, 0);
    const railMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.036, 0.05)), goldMat);
    railMid.position.set(0, 0.72, 0);
    wing.add(railTop, railMid);

    // 2. 缠绕拱肩的紫藤 / 冰晶花 / 蔷薇花簇（H.createLayeredFoliageCluster）
    const innerSign = isLeft ? 1 : -1;
    const crownVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'wisteria',
      width: 2.15,
      height: 2.25,
      depth: 0.45,
      layers: 6,
      swayAmp: 0.068,
      seed: seedBase + 1,
      withShadow: false,
    });
    crownVine.position.set(innerSign * 0.42, height * 0.86, depth * 0.34);
    wing.add(crownVine);
    foliageAnimators.push(crownVine);

    const shoulderBloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: isLeft ? 'frostBloom' : 'rose',
      width: 2.05,
      height: 1.48,
      depth: 1.25,
      layers: 7,
      swayAmp: 0.052,
      seed: seedBase + 2,
      withShadow: false,
    });
    shoulderBloom.position.set(innerSign * (width * 0.44), height * 0.74, depth * 0.25);
    wing.add(shoulderBloom);
    foliageAnimators.push(shoulderBloom);

    const baseBush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: isLeft ? 'rose' : 'frostBloom',
      width: 1.52,
      height: 0.96,
      depth: 1.08,
      layers: 6,
      swayAmp: 0.040,
      seed: seedBase + 3,
      withShadow: false,
    });
    baseBush.position.set(innerSign * (width * 0.32), 0.22, depth * 0.46);
    wing.add(baseBush);
    foliageAnimators.push(baseBush);

    // 3. 皇家蓝镶金三角彩旗串（横跨拱顶并略向内弧垂）
    if (withBunting) {
      const p0 = new THREE.Vector3(-width * 0.56, height * 0.78, depth * 0.42);
      const p1 = new THREE.Vector3(0, height * 0.68, depth * 0.54);
      const p2 = new THREE.Vector3(width * 0.56, height * 0.78, depth * 0.42);
      const buntingCurve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
      const rope = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(buntingCurve, 16, 0.015, 5, false)),
        goldMat
      );
      wing.add(rope);

      const flagCount = 7;
      for (let f = 0; f < flagCount; f++) {
        const t = (f + 0.5) / flagCount;
        const pt = buntingCurve.getPoint(t);
        const pg = new THREE.Group();
        pg.position.copy(pt);
        const fMat = f % 3 === 0 ? pennantBlueMat : (f % 3 === 1 ? pennantGoldMat : pennantIceMat);
        const tri = new THREE.Mesh(pennantGeo, fMat);
        const trim = new THREE.Mesh(pennantTrimGeo, goldMat);
        trim.position.y = -0.012;
        pg.add(tri, trim);
        wing.add(pg);
        pennantSwingers.push({ grp: pg, phase: seedBase * 0.13 + f * 0.65 });
      }
    }

    // 4. 静态审计 P0 修复：8 盏翼拱吊灯按 createExtrudedGothicArch 拱腹解析方程精确延长挂绳顶至拱腹石面（z=0 正中拱腹，彻底消除 27-71cm 悬空！）
    const archInnerHalfW = Math.max(0.45, width * 0.5);
    const archFw = Math.max(0.14, frameWidth);
    const archSpringY = Math.max(0.5, height * 0.58);
    const archOuterApexY = Math.max(archSpringY + 0.6, height);
    const archInnerApexY = Math.max(archSpringY + 0.35, archOuterApexY - archFw * 1.15);
    const archInnerRise = archInnerApexY - archSpringY;
    const evalArchIntradosY = (lx) => {
      const ratio = Math.min(1, Math.abs(lx) / archInnerHalfW);
      const t = Math.sqrt(Math.max(0, 1 - ratio));
      return archSpringY + archInnerRise * (1.24 * t - 0.24 * t * t);
    };

    const lanAX = innerSign * (width * 0.24);
    const lanATopY = evalArchIntradosY(lanAX) + 0.025;
    const lanACordLen = Math.max(0.58, lanATopY - height * 0.80 + 0.58);
    const lanA = buildHangingStarLantern(false, seedBase * 0.21, lanACordLen);
    lanA.position.set(lanAX, lanATopY, 0);
    wing.add(lanA);

    const lanBX = -innerSign * (width * 0.20);
    const lanBTopY = evalArchIntradosY(lanBX) + 0.025;
    const lanBCordLen = Math.max(0.58, (lanBTopY - height * 0.75) / 0.82 + 0.58);
    const lanB = buildHangingStarLantern(true, seedBase * 0.21 + 1.9, lanBCordLen);
    lanB.scale.setScalar(0.82);
    lanB.position.set(lanBX, lanBTopY, 0);
    wing.add(lanB);

    group.add(wing);
    return wing;
  }

  // 主画面外缘优雅收纤的左右前景星辰祭花拱翼（外推至 x = -9.6 / +10.4，充分敞开占星帐篷与浮空飞舟视野！）
  addForegroundFlowerArchWing(-9.60, fgBaseZ + 2.25, 0.38, {
    width: 2.05, height: 5.85, frameWidth: 0.30, depth: 0.40, seedBase: 101, isLeft: true, withBunting: true,
  });
  addForegroundFlowerArchWing(10.40, fgBaseZ + 2.25, -0.38, {
    width: 2.05, height: 5.85, frameWidth: 0.30, depth: 0.40, seedBase: 201, isLeft: false, withBunting: true,
  });

  // 东西远端收边花拱翼（漫游至西蜜糖屋或东飞舟台时延续画框景深）
  addForegroundFlowerArchWing(-23.6, fgBaseZ + 2.00, 0.44, {
    width: 2.10, height: 5.85, frameWidth: 0.32, depth: 0.40, seedBase: 301, isLeft: true, withBunting: true,
  });
  addForegroundFlowerArchWing(23.8, fgBaseZ + 2.00, -0.44, {
    width: 2.10, height: 5.85, frameWidth: 0.32, depth: 0.40, seedBase: 401, isLeft: false, withBunting: true,
  });

  // 左右上极角柔化探入的紫藤花枝与垂吊小星灯（轻盈勾勒顶角画框，零穿柱、零遮挡飞舟）
  function addCornerStarVineBough({ rootX, rootY, rootZ, dirSign, seedBase }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const reach = 2.35;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.28, 0.20),
      new THREE.Vector3(dirSign * reach * 0.38, 0.06, 0.02),
      new THREE.Vector3(dirSign * reach * 0.74, -0.18, -0.14),
      new THREE.Vector3(dirSign * reach, -0.34, -0.24),
    ]);
    const branch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, 12, 0.058, 7, false)),
      darkBarkMat
    );
    pivot.add(branch);

    const canopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: dirSign > 0 ? 'wisteria' : 'frostBloom',
      width: 1.85,
      height: 1.22,
      depth: 1.08,
      layers: 7,
      swayAmp: 0.052,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopy.position.set(dirSign * reach * 0.76, -0.18, -0.14);
    pivot.add(canopy);
    foliageAnimators.push(canopy);

    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: dirSign > 0 ? 'wisteria' : 'rose',
      width: 1.15,
      height: 1.65,
      depth: 0.36,
      layers: 5,
      swayAmp: 0.064,
      seed: seedBase + 2,
      withShadow: false,
    });
    vine.position.set(dirSign * reach * 0.84, -0.16, -0.22);
    pivot.add(vine);
    foliageAnimators.push(vine);

    const tipLantern = buildHangingStarLantern(dirSign < 0, seedBase * 0.33);
    tipLantern.scale.setScalar(0.70);
    tipLantern.position.set(dirSign * reach * 0.90, -0.30, -0.24);
    pivot.add(tipLantern);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  addCornerStarVineBough({ rootX: -10.45, rootY: 6.95, rootZ: fgBaseZ + 3.10, dirSign: 1, seedBase: 511 });
  addCornerStarVineBough({ rootX: 11.25,  rootY: 6.95, rootZ: fgBaseZ + 3.10, dirSign: -1, seedBase: 611 });

  /* ==========================================================================
   * 【二】R3 中景广场门坊与北排立面精修（彻底删除切穿北墙盲拱与栏杆的 3 座冗余北拱及拱顶宝石！）
   *      1. 东西双侧节庆石拱门坊唯一单套白石淡金哥特尖拱券（原场景素白管拱已清除，零双拱互插）
   *      2. 中景排屋一楼中央窗 6 座倒角哥特尖拱套 + 补齐窗楣滴水檐（Drip-Mold Cornice）与双侧雕石托块（Corbels）
   *      3. 10 面皇家蓝与星金八芒星长幅纹章挂旗（东翼仪杆精准移至飞舟高台后角 12.15 / 19.45，距树冠/糖果亭 >= 3.3m！）
   * ========================================================================== */
  const facadeArches = [
    // (a) 西侧与东侧节庆石拱门坊唯一内嵌哥特尖拱（外拱顶精准承托顶横幅下沿，零双拱穿模）
    {
      name: 'gate_gothic_arch_west',
      x: -22.82, y: 0.02, z: 0.1, ry: Math.PI * 0.5, isWindowArch: false,
      opts: { width: 4.68, height: 4.42, frameWidth: 0.34, depth: 0.54, springRatio: 0.66, tracery: false, pillarBases: true, withShadow: false, color: 0xecf3fc, accentColor: 0xeac76e },
    },
    {
      name: 'gate_gothic_arch_east',
      x: 22.82, y: 0.02, z: 0.1, ry: -Math.PI * 0.5, isWindowArch: false,
      opts: { width: 4.68, height: 4.42, frameWidth: 0.34, depth: 0.54, springRatio: 0.66, tracery: false, pillarBases: true, withShadow: false, color: 0xecf3fc, accentColor: 0xeac76e },
    },
    // (b) 中景王都排屋一楼中央凹窗哥特尖拱套（严格止于二楼腰线下沿之下，补齐倒角窗楣滴水檐 + 左右雕石托块）
    {
      name: 'facade_window_arch_0',
      x: -17.5, y: 1.42, z: -10.52, ry: 0, isWindowArch: true,
      opts: { width: 1.54, height: 1.96, frameWidth: 0.17, depth: 0.22, springRatio: 0.62, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      name: 'facade_window_arch_1',
      x: -11.2, y: 1.42, z: -10.92, ry: 0, isWindowArch: true,
      opts: { width: 1.54, height: 2.38, frameWidth: 0.18, depth: 0.24, springRatio: 0.64, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      name: 'facade_window_arch_2',
      x: -4.8, y: 1.42, z: -11.32, ry: 0, isWindowArch: true,
      opts: { width: 1.58, height: 2.32, frameWidth: 0.17, depth: 0.22, springRatio: 0.64, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      name: 'facade_window_arch_3',
      x: 5.8, y: 1.42, z: -11.12, ry: 0, isWindowArch: true,
      opts: { width: 1.56, height: 2.28, frameWidth: 0.17, depth: 0.22, springRatio: 0.64, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      name: 'facade_window_arch_4',
      x: 12.2, y: 1.42, z: -11.52, ry: 0, isWindowArch: true,
      opts: { width: 1.58, height: 2.32, frameWidth: 0.17, depth: 0.22, springRatio: 0.64, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      name: 'facade_window_arch_5',
      x: 18.8, y: 1.42, z: -10.32, ry: 0, isWindowArch: true,
      opts: { width: 1.58, height: 2.46, frameWidth: 0.18, depth: 0.24, springRatio: 0.64, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
  ];

  // 窗楣倒角滴水檐（Drip-Mold Hood Cornice）+ 成对雕石托块（Corbels）共享几何
  const dripMoldTopGeo = tracker.geo(new THREE.BoxGeometry(2.16, 0.085, 0.32));
  const dripMoldUnderGeo = tracker.geo(new THREE.BoxGeometry(2.02, 0.055, 0.26));
  const dripMoldGoldGeo = tracker.geo(new THREE.BoxGeometry(2.06, 0.022, 0.28));
  const corbelUpperGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.14, 0.26));
  const corbelLowerGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.12, 0.18));
  const sillLedgerGeo = tracker.geo(new THREE.BoxGeometry(2.08, 0.10, 0.28));

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.name = fa.name;
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;

    if (fa.isWindowArch) {
      const h = fa.opts.height;
      const halfSpan = fa.opts.width * 0.5 + fa.opts.frameWidth;
      const springY = h * fa.opts.springRatio;
      // 顶部倒角滴水檐（止于二楼腰线之下，零穿腰线！）
      const dripTop = new THREE.Mesh(dripMoldTopGeo, porcelainMat);
      dripTop.position.set(0, h + 0.085, 0.08);
      const dripUnder = new THREE.Mesh(dripMoldUnderGeo, plinthStoneMat);
      dripUnder.position.set(0, h + 0.018, 0.06);
      const dripGold = new THREE.Mesh(dripMoldGoldGeo, goldMat);
      dripGold.position.set(0, h + 0.052, 0.09);
      // 底部承托窗台石沿
      const sillLedger = new THREE.Mesh(sillLedgerGeo, porcelainMat);
      sillLedger.position.set(0, -0.02, 0.06);
      archObj.add(dripTop, dripUnder, dripGold, sillLedger);

      // 左右起拱点与底部成对阶梯雕石托块（Corbels）
      for (const side of [-1, 1]) {
        const springCorbelTop = new THREE.Mesh(corbelUpperGeo, porcelainMat);
        springCorbelTop.position.set(side * (halfSpan + 0.04), springY - 0.04, 0.08);
        const springCorbelBot = new THREE.Mesh(corbelLowerGeo, plinthStoneMat);
        springCorbelBot.position.set(side * (halfSpan + 0.03), springY - 0.16, 0.05);
        const baseCorbelTop = new THREE.Mesh(corbelUpperGeo, porcelainMat);
        baseCorbelTop.position.set(side * (halfSpan - 0.04), -0.12, 0.07);
        const baseCorbelBot = new THREE.Mesh(corbelLowerGeo, plinthStoneMat);
        baseCorbelBot.position.set(side * (halfSpan - 0.04), -0.24, 0.04);
        archObj.add(springCorbelTop, springCorbelBot, baseCorbelTop, baseCorbelBot);
      }
    }

    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // 高悬王都皇家纹章与阿斯拉星穹织锦挂旗（10 面；东侧仪杆精准移至飞舟高台后方 12.15 / 19.45，距右冰紫树与东金桦树冠均 >= 3.3m！）
  const bannerConfigs = [
    // 北西礼堂 (x=-4.8, frontZ=-11.30) 与北东礼堂 (x=+5.8, frontZ=-11.10) 外实墙柱位贴墙挂靠
    { x: -7.25, y: 6.42, z: -11.20, ry: 0, w: 0.80, h: 0.82, key: 'crest_royal_capital', fringe: true },
    { x: -2.35, y: 6.42, z: -11.20, ry: 0, w: 0.92, h: 1.46, key: 'banner_asra_grand',   fringe: true },
    { x: 3.35,  y: 6.42, z: -11.00, ry: 0, w: 0.92, h: 1.46, key: 'banner_asra_grand',   fringe: true },
    { x: 8.25,  y: 6.42, z: -11.00, ry: 0, w: 0.80, h: 0.82, key: 'crest_royal_capital', fringe: true },
    // 西侧与东侧节庆石拱门坊内面双旗
    { x: -22.25, y: 5.45, z: -2.55, ry: Math.PI * 0.5,  w: 0.96, h: 0.98, key: 'crest_royal_capital', fringe: true },
    { x: -22.25, y: 5.45, z: 2.75,  ry: Math.PI * 0.5,  w: 0.90, h: 1.36, key: 'banner_asra_grand',   fringe: true },
    { x: 22.25,  y: 5.45, z: -2.55, ry: -Math.PI * 0.5, w: 0.90, h: 1.36, key: 'banner_asra_grand',   fringe: true },
    { x: 22.25,  y: 5.45, z: 2.75,  ry: -Math.PI * 0.5, w: 0.96, h: 0.98, key: 'crest_royal_capital', fringe: true },
    // 东侧飞舟登舟高台后角仪柱双旗（12.65 / 20.45 紧靠北缘护墙前缘，距高台/右蓝霜树冠/糖果亭/东樱树均充裕净空！）
    { x: 12.65, y: 5.15, z: -8.86, ry: 0, w: 1.02, h: 1.04, key: 'crest_royal_capital', fringe: true },
    { x: 20.45, y: 5.15, z: -8.86, ry: 0, w: 0.96, h: 1.44, key: 'banner_asra_grand',   fringe: true },
  ];

  // 为飞舟高台后角双旗补立精雕雪瓷八角基座 + 锻铁鎏金仪杆（杜绝悬空挂旗）
  const bannerPolePlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.22, 0.26, 8));
  const bannerPoleCollarGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.016, 6, 14));
  const bannerPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.05, 0.068, 5.45, 8));
  const bannerPoleFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  [12.65, 20.45].forEach((px, pIdx) => {
    const pg = new THREE.Group();
    pg.name = `near_banner_pole_${pIdx}`;
    pg.position.set(px, 0, -8.98);
    const pBase = new THREE.Mesh(bannerPolePlinthGeo, porcelainMat);
    pBase.position.y = 0.13;
    const pCollar = new THREE.Mesh(bannerPoleCollarGeo, goldMat);
    pCollar.rotation.x = Math.PI * 0.5;
    pCollar.position.y = 0.27;
    const pole = new THREE.Mesh(bannerPoleGeo, ironMat);
    pole.position.y = 2.725;
    const fin = new THREE.Mesh(bannerPoleFinialGeo, goldMat);
    fin.position.y = 5.54;
    pg.add(pBase, pCollar, pole, fin);
    group.add(pg);
    const sh = H.createContactShadowDecal(tracker, { width: 0.78, depth: 0.78, opacity: 0.36 });
    sh.position.set(px, 0.011, -8.98);
    group.add(sh);
  });

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    const b = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bc.key,
          width: bc.w,
          height: bc.h,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.055,
          withRod: true,
          withFringe: bc.fringe,
          withBrackets: true,
          goldColor: 0xeac76e,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bc.w,
          height: bc.h,
          primaryColor: '#1658eb',
          accentColor: '#f0cf7b',
          emblem: 'crystal',
          swallowtail: false,
          fringe: bc.fringe,
          withRod: true,
          anchor: 'top',
        });
    if (b.clothMat && b.artTex) {
      b.clothMat.emissiveMap = b.artTex;
      b.clothMat.emissive = new THREE.Color(0xffe7c2);
      b.clothMat.emissiveIntensity = 0.14;
    }
    b.name = `near_heraldic_banner_${i}`;
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 0.92 });
  }

  /* ==========================================================================
   * 【三】R4 广场雨夜多叶有机水洼倒影 + 白色同心雨滴涟漪（6 处，严格晴夜 clear 零积水！）+ 全员接触阴影贴花
   * ========================================================================== */

  // 生成有机柔边多叶羽化 alphaMap（保留多叶不规则轮廓同时边缘平滑融入湿石砖，零硬边玻璃框）
  let puddleFeatherAlpha = null;
  if (hasDom) {
    const pc = document.createElement('canvas');
    pc.width = 128; pc.height = 128;
    const pg = pc.getContext('2d');
    if (pg) {
      pg.fillStyle = '#000000';
      pg.fillRect(0, 0, 128, 128);
      // 叠加 4 团柔边多叶径向羽化晕，构成自然有机水洼边界
      const lobes = [
        { cx: 64, cy: 64, r: 52, a: 1.0 },
        { cx: 44, cy: 56, r: 34, a: 0.88 },
        { cx: 84, cy: 68, r: 34, a: 0.86 },
        { cx: 60, cy: 48, r: 30, a: 0.80 },
      ];
      pg.globalCompositeOperation = 'lighter';
      for (let l = 0; l < lobes.length; l++) {
        const lb = lobes[l];
        const gr = pg.createRadialGradient(lb.cx, lb.cy, lb.r * 0.18, lb.cx, lb.cy, lb.r);
        gr.addColorStop(0.0, `rgba(255,255,255,${lb.a})`);
        gr.addColorStop(0.58, `rgba(232,232,232,${(lb.a * 0.86).toFixed(2)})`);
        gr.addColorStop(0.84, `rgba(110,110,110,${(lb.a * 0.48).toFixed(2)})`);
        gr.addColorStop(1.0, 'rgba(0,0,0,0)');
        pg.fillStyle = gr;
        pg.beginPath();
        pg.arc(lb.cx, lb.cy, lb.r, 0, Math.PI * 2);
        pg.fill();
      }
      pg.globalCompositeOperation = 'source-over';
      const tex = new THREE.CanvasTexture(pc);
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      puddleFeatherAlpha = tracker.tex(tex);
    }
  }

  // 共享雨滴同心圆白纹涟漪 GLSL 着色器工厂（仅雨夜/积水天气显示，晴夜严格 visible = false）
  function createPuddleRainRippleMat(seedVal) {
    return tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      uniforms: {
        uTime: { value: 0 },
        uRain: { value: 0 },
        uOpacity: { value: 0 },
        uSeed: { value: seedVal },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uRain;
        uniform float uOpacity;
        uniform float uSeed;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          if (uOpacity <= 0.004) discard;
          vec2 p = (vUv - 0.5) * 2.0;
          float radial = length(p);
          float edgeMask = smoothstep(0.96, 0.42, radial);
          if (edgeMask <= 0.004) discard;

          float rings = 0.0;
          // 5 处错峰扩散的清晰白色同心圆雨滴涟漪
          for (int i = 0; i < 5; i++) {
            float fi = float(i);
            vec2 cOff = vec2(
              hash21(vec2(uSeed + fi * 3.17, 1.73)) - 0.5,
              hash21(vec2(uSeed + fi * 5.41, 8.29)) - 0.5
            ) * 1.08;
            float spd = 0.62 + 0.28 * hash21(vec2(fi, uSeed));
            float cyc = fract(uTime * spd + hash21(vec2(uSeed * 1.9, fi * 7.3)));
            float d = length(p - cOff);
            float r1 = cyc * 0.48;
            float r2 = max(0.0, (cyc - 0.14) * 0.48);
            float band1 = smoothstep(0.024, 0.004, abs(d - r1)) * (1.0 - cyc) * smoothstep(0.02, 0.12, cyc);
            float band2 = smoothstep(0.018, 0.004, abs(d - r2)) * (1.0 - cyc) * 0.62 * smoothstep(0.14, 0.26, cyc);
            rings += (band1 + band2);
          }

          float alpha = clamp(rings * edgeMask * uOpacity * (0.44 + 0.56 * clamp(uRain, 0.0, 1.0)), 0.0, 0.62);
          if (alpha < 0.008) discard;
          vec3 col = mix(vec3(0.72, 0.88, 1.0), vec3(1.0, 0.91, 0.70), clamp(rings * 0.38, 0.0, 0.42));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
  }

  // 6 处广场雨夜深沉蓝靛镜面有机多叶水洼（分布于主 1080p 前中景并避开希尔维亚立足点，y=0.026 位于星盘 0.018 与湿层 0.024 之上；晴夜严格 visible = false！）
  const puddleConfigs = [
    { x: -4.45, z: 1.55,  rx: 1.88, rz: 0.98, col: 0x0b1a40, starCol: 0xffd078, baseOp: 0.60, seed: 47, onZodiac: true  },
    { x: 4.55,  z: 1.45,  rx: 1.94, rz: 1.00, col: 0x0c1d46, starCol: 0xffd47e, baseOp: 0.62, seed: 61, onZodiac: true  },
    { x: -2.55, z: -0.35, rx: 1.68, rz: 0.86, col: 0x091638, starCol: 0xffd078, baseOp: 0.56, seed: 53, onZodiac: true  },
    { x: 3.15,  z: -0.45, rx: 1.74, rz: 0.88, col: 0x0b1b42, starCol: 0x8ed2ff, baseOp: 0.58, seed: 67, onZodiac: true  },
    { x: -7.85, z: 0.55,  rx: 1.76, rz: 0.92, col: 0x0d1d44, starCol: 0xffd078, baseOp: 0.62, seed: 73, onZodiac: false },
    { x: 8.65,  z: 0.85,  rx: 1.78, rz: 0.92, col: 0x0c1b42, starCol: 0xffd682, baseOp: 0.62, seed: 89, onZodiac: false },
  ];

  const sheenGeo = tracker.geo(new THREE.CircleGeometry(1.0, 24));
  sheenGeo.rotateX(-Math.PI * 0.5);
  const rippleDiscGeo = tracker.geo(new THREE.PlaneGeometry(2.0, 2.0));
  rippleDiscGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      lampColor: 0xffd078,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.026,
    });
    let dampRimMat = null;
    if (puddleFeatherAlpha && puddle.material) {
      puddle.material.alphaMap = puddleFeatherAlpha;
      puddle.material.roughness = 0.038;
      puddle.material.metalness = 0.48;
      puddle.material.clearcoat = 1.0;
      puddle.material.clearcoatRoughness = 0.025;
      puddle.material.needsUpdate = true;
    }
    if (puddle.mesh) puddle.mesh.renderOrder = 3;
    // 定位并柔化外围湿石暗边（默认晴天透明隐藏，雨天同步淡入呈现浸湿变深石砖缘）
    for (let c = 0; c < puddle.children.length; c++) {
      const ch = puddle.children[c];
      if (ch && ch.isMesh && ch.material && ch.material !== puddle.material && ch.position && ch.position.y < 0.025) {
        dampRimMat = ch.material;
        if (puddleFeatherAlpha) {
          dampRimMat.alphaMap = puddleFeatherAlpha;
          dampRimMat.needsUpdate = true;
        }
        dampRimMat.opacity = 0;
        break;
      }
    }
    puddle.position.set(pc.x, 0, pc.z);
    puddle.visible = false;
    if (puddle.material) puddle.material.opacity = 0;
    group.add(puddle);

    // 水洼表面清晰白色同心圆雨滴涟漪覆层（晴夜严格隐藏）
    const rippleMat = createPuddleRainRippleMat(pc.seed * 0.37 + i * 2.13);
    const rippleMesh = new THREE.Mesh(rippleDiscGeo, rippleMat);
    rippleMesh.scale.set(pc.rx * 0.96, 1, pc.rz * 0.96);
    rippleMesh.position.set(pc.x, 0.0285, pc.z);
    rippleMesh.renderOrder = 4;
    rippleMesh.visible = false;
    group.add(rippleMesh);

    // 水镜星灯柔光倒影微晕（随水洼严格联动雨天显隐，晴天绝对零残留光斑）
    const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: pc.starCol,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glint = new THREE.Mesh(sheenGeo, glintMat);
    glint.scale.set(pc.rx * 0.78, 1, pc.rz * 0.72);
    glint.position.set(pc.x, 0.029, pc.z);
    glint.renderOrder = 4;
    glint.visible = false;
    group.add(glint);

    puddleEntries.push({
      puddle,
      dampRimMat,
      rippleMesh,
      rippleMat,
      glint,
      glintMat,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      onZodiac: !!pc.onZodiac,
      phase: i * 1.37,
      lastStepRipple: -10,
    });
  }

  // 全员贴地接触阴影贴花（覆盖广场全部既有建筑、摊位、灯柱、喷泉、飞舟台、礼柱与树木）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval', rotY = 0) {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0b1324,
    });
    sh.position.set(x, y, z);
    if (rotY) sh.rotation.y = rotY;
    group.add(sh);
  }

  const floorY = 0.011;
  // 东西节庆石拱门坊 4 座大石柱
  [[-22.8, -2.7], [-22.8, 2.9], [22.8, -2.7], [22.8, 2.9]].forEach(([ax, az]) => {
    addShadow(ax, floorY, az, 1.75, 1.85, 0.44, 'rect');
  });
  // 10 盏既有铁艺灯柱（与精修后独立安全点位精确对齐）
  [
    [-14.70, -2.55], [-11.45, -2.65], [-3.66, -7.55], [4.46, -7.55], [21.05, -7.55],
    [-18.95, 2.90], [-12.95, 3.00], [9.55, 3.00], [17.00, 2.95], [19.50, 2.95],
  ].forEach(([lx, lz]) => addShadow(lx, floorY, lz, 1.12, 1.12, 0.38, 'oval'));
  // 东西远翼铁艺承缆拱架 4 座石墩
  [[-20.10, -3.05], [-20.10, 3.35], [20.80, -3.05], [20.80, 3.35]].forEach(([gx, gz]) => {
    addShadow(gx, floorY, gz, 0.92, 0.92, 0.36, 'rect');
  });
  // 6 棵广场高挑行道树八角雪瓷树池（含新增 2 棵主视野银白黑纹白桦树 + 精修红枫/冰紫坐标）
  [
    [-26.80, -5.60], [-9.85, -7.25], [-7.20, -5.35],
    [7.40, -5.45], [10.35, -7.15], [26.80, -5.55],
  ].forEach(([tx, tz]) => {
    addShadow(tx, floorY, tz, 2.24, 2.14, 0.42, 'oval');
  });
  // 西侧《星夜蜜糖屋》摊体与木桶
  addShadow(-17.45, floorY, -4.32, 4.95, 2.65, 0.44, 'rect');
  addShadow(-15.59, floorY, -4.87, 0.88, 0.88, 0.36, 'oval');
  // 紫蓝星空占星帐篷与占星圆桌（同步至 -12.85, -6.05）
  addShadow(-12.85, floorY, -6.05, 4.55, 4.55, 0.42, 'oval');
  addShadow(-12.85, floorY, -5.09, 2.15, 2.15, 0.40, 'oval');
  // 祈愿天灯制作桌（同步至 -5.45, -2.95, ry = 0.28，抬至 0.025 高于星盘 0.018 与湿层 0.024）
  addShadow(-5.45, 0.025, -2.95, 2.68, 1.44, 0.42, 'rect', 0.28);
  // 中央日晷喷泉圆润大基座外圈
  addShadow(0.4, floorY, -4.2, 8.95, 8.95, 0.38, 'oval');
  // 东侧飞舟登舟高台（同步至 16.65, -6.00；控台坐落于 tier2 顶面，已清除多余地面影）
  addShadow(16.65, floorY, -6.00, 7.50, 5.65, 0.42, 'rect');
  // 东侧礼宾红毯 8 根黄铜礼柱（抬至 0.025 高于红毯 0.022）
  for (let i = 0; i < 4; i++) {
    const sx = 14.2 + i * 2.55;
    addShadow(sx, 0.025, -2.48, 0.46, 0.46, 0.34, 'oval');
    addShadow(sx, 0.025, -0.12, 0.46, 0.46, 0.34, 'oval');
  }
  // 东西前景分段白石矮护栏底部接触阴影（精准匹配 z = 4.30 分段护栏）
  addShadow(-20.28, floorY, 4.30, 2.75, 0.68, 0.34, 'rect');
  addShadow(-14.72, floorY, 4.30, 2.75, 0.68, 0.34, 'rect');
  addShadow(15.32, floorY, 4.30, 2.95, 0.68, 0.34, 'rect');
  addShadow(20.78, floorY, 4.30, 2.35, 0.68, 0.34, 'rect');

  /* ==========================================================================
   * 【四】R7 广场中高空细腻星辉光尘（H.createSunbeamDustMotes，尺寸缩小 ~45% 并降透抬高，严禁糊挡塔罗桌与甜品摊！）
   * ========================================================================== */
  const dustConfigs = [
    // 中央星盘与日晷喷泉高空（香槟金 + 冰蓝星辉）
    {
      x: 0.4, y: 3.95, z: -3.25, rz: 0.08,
      opts: { count: 76, width: 10.2, height: 5.2, depth: 4.8, colors: [0xffe9a8, 0xfff8e2, 0x7dd3fc, 0xbae6fd], size: 12, opacity: 0.44, speed: 0.32, seed: 801 },
    },
    // 西夜市占星帐篷与祈愿桌上空（暖金 + 淡紫星辉，避开前景低空）
    {
      x: -10.8, y: 3.85, z: -3.45, rz: -0.10,
      opts: { count: 56, width: 10.6, height: 4.6, depth: 4.2, colors: [0xffd888, 0xffe9b8, 0xc4b5fd, 0xfecdd3], size: 11, opacity: 0.40, speed: 0.30, seed: 802 },
    },
    // 中东星糖甜点摊上空（香槟金 + 冰青星露，避开甜品柜台）
    {
      x: 7.2, y: 3.75, z: -3.15, rz: 0.12,
      opts: { count: 52, width: 6.8, height: 4.4, depth: 4.0, colors: [0xffe9a8, 0xbae6fd, 0x7dd3fc, 0xfef08a], size: 11, opacity: 0.40, speed: 0.28, seed: 803 },
    },
    // 东侧浮空魔导飞舟蓝晶光场周边（星辉冰蓝 + 鎏金星屑）
    {
      x: 15.0, y: 4.25, z: -4.25, rz: -0.12,
      opts: { count: 64, width: 9.2, height: 5.4, depth: 4.6, colors: [0x7dd3fc, 0xe0f2fe, 0xffe9a8, 0x93c5fd], size: 12, opacity: 0.45, speed: 0.34, seed: 804 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】逐帧实时更新 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;
  const deepZodiacPuddleCol = new THREE.Color(0x071333);
  const deepOuterPuddleCol = new THREE.Color(0x0a183b);

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.30;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;
    const festGlow = 0.48 + dusk * 0.56 + night * 0.92;

    // 1. 前景低垂星灯笼随风轻摆与烛火呼吸（零 PointLight，灯笼玻璃 <= 0.85，光晕 <= 0.55）
    fgLanternWarmMat.emissiveIntensity = Math.min(0.85, 0.48 + festGlow * 0.20 + lightning * 0.12 + Math.sin(elapsed * 3.1) * 0.05);
    fgLanternIceMat.emissiveIntensity = Math.min(0.85, 0.45 + festGlow * 0.20 + lightning * 0.12 + Math.cos(elapsed * 2.7) * 0.05);

    const lanAmp = 0.045 + wind * 0.11;
    for (let i = 0; i < hangingLanterns.length; i++) {
      const hl = hangingLanterns[i];
      hl.grp.rotation.z = Math.sin(elapsed * (1.7 + wind * 1.8) + hl.phase) * lanAmp;
      hl.grp.rotation.x = Math.cos(elapsed * 1.25 + hl.phase) * lanAmp * 0.55;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + hl.phase);
      hl.haloMat.opacity = Math.min(0.55, (0.20 + festGlow * 0.18 + lightning * 0.10) * breath);
      const sc = 1.45 + 0.18 * breath;
      hl.halo.scale.set(sc, sc, 1);
    }

    // 2. 皇家蓝镶金三角彩旗串随微风波动
    const flagAmp = 0.08 + wind * 0.24;
    for (let i = 0; i < pennantSwingers.length; i++) {
      const ps = pennantSwingers[i];
      ps.grp.rotation.x = Math.sin(elapsed * (2.6 + wind * 3.0) + ps.phase) * flagAmp;
      ps.grp.rotation.z = Math.cos(elapsed * 1.9 + ps.phase) * flagAmp * 0.42;
    }

    // 3. 花箱三层花灌、翻沿垂花枝蔓、拱肩紫藤/冰花与高角花枝随风轻曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const vineAmp = 0.020 + wind * 0.042;
    for (let i = 0; i < planterVineSwayers.length; i++) {
      const pv = planterVineSwayers[i];
      pv.pivot.rotation.z = Math.sin(elapsed * (1.85 + wind * 1.9) + pv.phase) * vineAmp;
      pv.pivot.rotation.x = Math.cos(elapsed * 1.35 + pv.phase) * vineAmp * 0.55;
    }
    const boughAmp = 0.015 + wind * 0.032;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.15 + wind * 1.35) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.85 + bs.seed) * boughAmp * 0.42;
    }

    // 4. 10 面皇家蓝星金纹章长幅挂旗随风拂动
    const bannerStrength = 0.46 + wind * 1.45;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 5. 6 处深蓝靛镜面水洼天气门控：晴夜 clear 绝对零积水！雨夜压深漫反射发灰、凸显深靛镜面与细锐星漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    const weatherStr = String(safeEnv.weather || '').toLowerCase();
    const puddleLvl = Number.isFinite(safeEnv.puddleLevel) ? safeEnv.puddleLevel : 0;
    // 严格门控：晴夜 clear 绝对零积水！仅 rain_leaves / puddle / drizzle / storm 等雨湿天气显影
    const isWet = weatherStr !== 'clear' && (rain >= 0.05 || puddleLvl >= 0.05);
    const wetBlend = isWet ? Math.min(1, Math.max((rain - 0.03) / 0.40, puddleLvl)) : 0;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = isWet;
      pe.rippleMesh.visible = isWet;
      pe.glint.visible = isWet;
      if (!isWet) {
        if (pe.puddle.material) pe.puddle.material.opacity = 0;
        if (pe.dampRimMat) pe.dampRimMat.opacity = 0;
        pe.rippleMat.uniforms.uOpacity.value = 0;
        pe.glintMat.opacity = 0;
        continue;
      }
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.color.copy(pe.onZodiac ? deepZodiacPuddleCol : deepOuterPuddleCol);
        pe.puddle.material.roughness = 0.038;
        pe.puddle.material.metalness = 0.48;
        pe.puddle.material.opacity = Math.min(0.66, pe.baseOp * (0.80 + rain * 0.22 + night * 0.08) * wetBlend);
      }
      if (pe.dampRimMat) {
        pe.dampRimMat.opacity = Math.min(0.42, (0.26 + rain * 0.14) * wetBlend);
      }
      pe.rippleMat.uniforms.uTime.value = elapsed;
      pe.rippleMat.uniforms.uRain.value = Math.max(rain, puddleLvl * 0.65);
      pe.rippleMat.uniforms.uOpacity.value = Math.min(0.56, (0.36 + rain * 0.24) * wetBlend);

      const shimmer = 0.84 + 0.16 * Math.sin(elapsed * 2.5 + pe.phase);
      pe.glintMat.opacity = Math.min(0.22, (0.09 + festGlow * 0.08 + rain * 0.06) * shimmer * wetBlend);

      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 6. 中景漂浮上升的祈愿星火与暖金星辉光尘
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }

    // 7. 哥特拱券更新
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedLowPolyNodes.length; i++) {
      try {
        maskedLowPolyNodes[i].obj.visible = maskedLowPolyNodes[i].prevVisible;
      } catch (_) {}
    }
    maskedLowPolyNodes.length = 0;
    foliageAnimators.length = 0;
    planterVineSwayers.length = 0;
    boughSwayers.length = 0;
    pennantSwingers.length = 0;
    hangingLanterns.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
