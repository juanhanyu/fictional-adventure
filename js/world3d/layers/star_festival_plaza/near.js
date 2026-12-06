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
    bumpScale: 0.026,
    roughness: 0.72,
    metalness: 0.08,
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

  // 前景低垂星灯笼材质（纯自发光 + 柔光晕，严格零 PointLight）
  const fgLanternWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffbe52),
    emissiveIntensity: 1.55,
    roughness: 0.24,
    metalness: 0.04,
  }));
  const fgLanternIceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf7ff,
    emissive: new THREE.Color(0x6fd0ff),
    emissiveIntensity: 1.45,
    roughness: 0.20,
    metalness: 0.08,
  }));

  // 动态收集器
  const maskedLowPolyNodes = [];
  const foliageAnimators = [];
  const boughSwayers = [];
  const pennantSwingers = [];
  const hangingLanterns = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

  /* ==========================================================================
   * 【零】清剿原场景前景 6 座雪瓷大理石花槽中的低模兜底绿块与 Dodecahedron 花球
   *      （严格可逆隐藏，保留雪瓷雕花石槽底座与蓝金镶板，原位升级多层手绘花丛与外沿垂藤）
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
          (obj.position.z >= 3.95 && obj.position.z <= 4.35 && Array.isArray(obj.children) && obj.children.length >= 6))
      ) {
        let matchedLowPoly = 0;
        for (let k = 0; k < obj.children.length; k++) {
          const ch = obj.children[k];
          if (!ch || !ch.isMesh || !ch.geometry) continue;
          const gType = ch.geometry.type;
          const isGreenSlab = gType === 'BoxGeometry' && ch.position && ch.position.y > 0.55;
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

  // 在 6 座雪瓷花槽原位植入高精手绘多层花丛（frostBloom / wisteria / rose 交替，彻底删除悬空八面体）
  const boxFallbackSites = replacedBoxSites.length > 0
    ? replacedBoxSites
    : [
        { x: -17.5, z: 4.05 }, { x: -11.2, z: 4.25 }, { x: -2.5, z: 4.05 },
        { x: 4.8, z: 4.25 }, { x: 11.4, z: 4.05 }, { x: 18.2, z: 4.25 },
      ];
  const boxStyles = ['frostBloom', 'wisteria', 'rose', 'frostBloom', 'rose', 'wisteria'];
  const boxVineStyles = ['wisteria', 'ivy', 'wisteria', 'ivy', 'wisteria', 'ivy'];

  for (let i = 0; i < boxFallbackSites.length; i++) {
    const site = boxFallbackSites[i];
    const fbGroup = new THREE.Group();
    fbGroup.position.set(site.x, 0, site.z);

    // 细腻多层主花丛（稳坐雪瓷花槽泥土表面 y = 0.52，零穿壁）
    const flowers = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: boxStyles[i % boxStyles.length],
      width: 1.48,
      height: 0.68,
      depth: 0.52,
      layers: 8,
      swayAmp: 0.042,
      seed: 710 + i * 19,
      withShadow: false,
    });
    flowers.position.set(0, 0.49, 0);
    fbGroup.add(flowers);
    foliageAnimators.push(flowers);

    // 垂落石槽外沿（z = 0.37 越过石槽 0.36 外缘垂悬，彻底杜绝花藤刺穿石壁！）
    const drape = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: boxVineStyles[i % boxVineStyles.length],
      width: 1.32,
      height: 0.52,
      depth: 0.14,
      layers: 5,
      swayAmp: 0.048,
      seed: 750 + i * 23,
      withShadow: false,
    });
    drape.position.set(0, 0.48, 0.37);
    fbGroup.add(drape);
    foliageAnimators.push(drape);

    // 雪瓷花槽底部贴地接触阴影
    fbGroup.add(H.createContactShadowDecal(tracker, { width: 1.92, depth: 0.98, opacity: 0.38, shape: 'rect' }));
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

  function buildHangingStarLantern(useIce, phase) {
    const lg = new THREE.Group();
    const cord = new THREE.Mesh(fgLanternCordGeo, ironMat);
    cord.position.y = -0.29;
    const topCap = new THREE.Mesh(fgLanternCapGeo, goldMat);
    topCap.position.y = -0.58;
    const body = new THREE.Mesh(fgLanternBodyGeo, useIce ? fgLanternIceMat : fgLanternWarmMat);
    body.position.y = -0.82;
    const botCap = new THREE.Mesh(fgLanternCapGeo, goldMat);
    botCap.scale.setScalar(0.82);
    botCap.position.y = -1.07;
    const tassel = new THREE.Mesh(fgLanternTasselGeo, goldMat);
    tassel.position.y = -1.21;

    // 柔光光晕（吃移轴虚化 bokeh，绝不使用 PointLight）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: useIce ? 0x7dd3fc : 0xffcb66,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.82;
    halo.scale.set(1.55, 1.55, 1);

    lg.add(cord, topCap, body, botCap, tassel, halo);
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

    // 4. 拱顶内侧低垂暖金 / 冰青星灯笼（纯自发光，零 PointLight）
    const lanA = buildHangingStarLantern(false, seedBase * 0.21);
    lanA.position.set(innerSign * (width * 0.24), height * 0.80, depth * 0.30);
    wing.add(lanA);

    const lanB = buildHangingStarLantern(true, seedBase * 0.21 + 1.9);
    lanB.scale.setScalar(0.82);
    lanB.position.set(-innerSign * (width * 0.20), height * 0.75, depth * 0.22);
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
   * 【二】R3 中景广场拱廊与圣堂立面解积木化
   *      1. 东西双侧节庆石拱门坊内嵌白石淡金哥特尖拱券
   *      2. 北缘中央星辰祭三连礼仪拱廊券框（优雅框景日晷喷泉与远方大圣堂）
   *      3. 中景排屋临广场立面 6 座凹窗哥特尖拱套
   *      4. 10 面皇家蓝与星金八芒星长幅纹章挂旗（H.createDrapedFabricBanner）
   * ========================================================================== */
  const facadeArches = [
    // (a) 西侧与东侧节庆石拱门坊内嵌哥特尖拱（外拱顶精准承托顶横幅下沿 y = 4.375，零穿模）
    {
      x: -22.82, y: 0.02, z: 0.1, ry: Math.PI * 0.5,
      opts: { width: 4.68, height: 4.42, frameWidth: 0.34, depth: 0.54, springRatio: 0.66, tracery: false, pillarBases: true, withShadow: false, color: 0xecf3fc, accentColor: 0xeac76e },
    },
    {
      x: 22.82, y: 0.02, z: 0.1, ry: -Math.PI * 0.5,
      opts: { width: 4.68, height: 4.42, frameWidth: 0.34, depth: 0.54, springRatio: 0.66, tracery: false, pillarBases: true, withShadow: false, color: 0xecf3fc, accentColor: 0xeac76e },
    },
    // (b) 广场北缘中央星辰祭圣堂礼仪三连拱廊（坐落于北缘石墙前方 z = -9.02，烘托中央日晷喷泉并框景大圣堂）
    {
      x: 0.4, y: 0.02, z: -9.02, ry: 0,
      opts: { width: 3.75, height: 5.75, frameWidth: 0.32, depth: 0.48, springRatio: 0.60, tracery: false, pillarBases: true, withShadow: true, color: 0xedf4fd, accentColor: 0xeac76e },
    },
    {
      x: -3.28, y: 0.02, z: -9.02, ry: 0,
      opts: { width: 2.55, height: 4.55, frameWidth: 0.28, depth: 0.42, springRatio: 0.62, tracery: false, pillarBases: true, withShadow: true, color: 0xe6eef9, accentColor: 0xeac76e },
    },
    {
      x: 4.08, y: 0.02, z: -9.02, ry: 0,
      opts: { width: 2.55, height: 4.55, frameWidth: 0.28, depth: 0.42, springRatio: 0.62, tracery: false, pillarBases: true, withShadow: true, color: 0xe6eef9, accentColor: 0xeac76e },
    },
    // (c) 中景王都排屋核心立面凹窗哥特尖拱套（紧贴各座排屋前壁 hs.z + 1.84，彻底解积木化）
    {
      x: -17.5, y: 1.55, z: -10.56, ry: 0,
      opts: { width: 1.58, height: 4.15, frameWidth: 0.18, depth: 0.24, springRatio: 0.66, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      x: -11.2, y: 1.65, z: -10.96, ry: 0,
      opts: { width: 1.56, height: 4.65, frameWidth: 0.19, depth: 0.26, springRatio: 0.68, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      x: -4.8, y: 1.55, z: -11.36, ry: 0,
      opts: { width: 1.64, height: 4.25, frameWidth: 0.18, depth: 0.24, springRatio: 0.66, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      x: 5.8, y: 1.60, z: -11.16, ry: 0,
      opts: { width: 1.60, height: 4.45, frameWidth: 0.18, depth: 0.24, springRatio: 0.68, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      x: 12.2, y: 1.55, z: -11.56, ry: 0,
      opts: { width: 1.62, height: 4.15, frameWidth: 0.18, depth: 0.24, springRatio: 0.66, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
    {
      x: 18.8, y: 1.65, z: -10.36, ry: 0,
      opts: { width: 1.64, height: 4.75, frameWidth: 0.19, depth: 0.26, springRatio: 0.68, tracery: true, pillarBases: false, color: 0xe5ecf6, accentColor: 0xeac76e },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // 三连礼仪拱廊顶额星辉金冠饰件
  const crownSpireGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  const crownGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: new THREE.Color(0xffd268),
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.45,
  }));
  [
    { x: 0.4, y: 6.18, s: 1.15 },
    { x: -3.28, y: 4.92, s: 0.85 },
    { x: 4.08, y: 4.92, s: 0.85 },
  ].forEach((cr) => {
    const gem = new THREE.Mesh(crownSpireGeo, crownGlowMat);
    gem.position.set(cr.x, cr.y, -9.02);
    gem.scale.set(cr.s, cr.s * 1.45, cr.s);
    group.add(gem);
  });

  // 高悬王都皇家纹章与圣阿斯拉星穹织锦挂旗（10 面，crest_royal_capital 1:1 + banner_asra_grand 2:3 交替，零拉伸）
  const bannerConfigs = [
    // 北缘三连礼仪拱廊四柱（中景焦点核心视觉锚）
    { x: -4.88, y: 4.82, z: -8.68, ry: 0, w: 1.04, h: 1.06, key: 'crest_royal_capital', fringe: true },
    { x: -1.78, y: 5.55, z: -8.68, ry: 0, w: 1.06, h: 1.60, key: 'banner_asra_grand',   fringe: true },
    { x: 2.58,  y: 5.55, z: -8.68, ry: 0, w: 1.06, h: 1.60, key: 'banner_asra_grand',   fringe: true },
    { x: 5.68,  y: 4.82, z: -8.68, ry: 0, w: 1.04, h: 1.06, key: 'crest_royal_capital', fringe: true },
    // 西侧与东侧节庆石拱门坊内面双旗
    { x: -22.25, y: 5.45, z: -2.55, ry: Math.PI * 0.5,  w: 0.96, h: 0.98, key: 'crest_royal_capital', fringe: true },
    { x: -22.25, y: 5.45, z: 2.75,  ry: Math.PI * 0.5,  w: 0.90, h: 1.36, key: 'banner_asra_grand',   fringe: true },
    { x: 22.25,  y: 5.45, z: -2.55, ry: -Math.PI * 0.5, w: 0.90, h: 1.36, key: 'banner_asra_grand',   fringe: true },
    { x: 22.25,  y: 5.45, z: 2.75,  ry: -Math.PI * 0.5, w: 0.96, h: 0.98, key: 'crest_royal_capital', fringe: true },
    // 东侧飞舟登舟高台后方仪柱双旗
    { x: 9.05,  y: 5.15, z: -7.12, ry: 0, w: 1.06, h: 1.08, key: 'crest_royal_capital', fringe: true },
    { x: 17.95, y: 5.15, z: -7.12, ry: 0, w: 0.98, h: 1.48, key: 'banner_asra_grand',   fringe: true },
  ];

  // 为飞舟高台后方双旗补立细长雪瓷淡金仪杆（杜绝悬空挂旗）
  const bannerPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.05, 0.068, 5.45, 8));
  const bannerPoleFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  [9.05, 17.95].forEach((px) => {
    const pole = new THREE.Mesh(bannerPoleGeo, ironMat);
    pole.position.set(px, 2.725, -7.24);
    const fin = new THREE.Mesh(bannerPoleFinialGeo, goldMat);
    fin.position.set(px, 5.54, -7.24);
    group.add(pole, fin);
    const sh = H.createContactShadowDecal(tracker, { width: 0.78, depth: 0.78, opacity: 0.36 });
    sh.position.set(px, 0.011, -7.24);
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
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 0.92 });
  }

  /* ==========================================================================
   * 【三】R4 外侧通衢湿石星光倒影浅水镜（4 处，彻底清除星盘与希尔维亚靴下水洼，柔边羽化零硬边）+ 全员接触阴影贴花
   * ========================================================================== */

  // 生成径向羽化水洼边缘 alphaMap（确保浅水镜四周自然渗入湿石板，绝无生硬玻璃板边框）
  let puddleFeatherAlpha = null;
  if (hasDom) {
    const pc = document.createElement('canvas');
    pc.width = 128; pc.height = 128;
    const pg = pc.getContext('2d');
    if (pg) {
      const gr = pg.createRadialGradient(64, 64, 14, 64, 64, 62);
      gr.addColorStop(0.0, '#ffffff');
      gr.addColorStop(0.55, '#dcdcdc');
      gr.addColorStop(0.80, '#666666');
      gr.addColorStop(1.0, '#000000');
      pg.fillStyle = gr;
      pg.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(pc);
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      puddleFeatherAlpha = tracker.tex(tex);
    }
  }

  // 4 处外侧通衢澄澈浅水镜（严格避开星盘铜环与希尔维亚立足点，柔边透明 baseOp: 0.42–0.48）
  const puddleConfigs = [
    { x: -7.85,  z: 0.55,  rx: 1.50, rz: 0.80, col: 0x9bc4f6, starCol: 0xffd27a, baseOp: 0.45, seed: 47 },
    { x: 8.85,   z: 1.35,  rx: 1.46, rz: 0.78, col: 0x94c6f8, starCol: 0xffe29a, baseOp: 0.46, seed: 61 },
    { x: -12.45, z: -0.45, rx: 1.66, rz: 0.88, col: 0xa4b8f4, starCol: 0xc4b5fd, baseOp: 0.42, seed: 73 },
    { x: 13.45,  z: 1.15,  rx: 1.58, rz: 0.84, col: 0x86c8fa, starCol: 0x7dd3fc, baseOp: 0.48, seed: 89 },
  ];

  const sheenGeo = tracker.geo(new THREE.CircleGeometry(1.0, 24));
  sheenGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.025,
    });
    if (puddleFeatherAlpha) {
      if (puddle.material) {
        puddle.material.alphaMap = puddleFeatherAlpha;
        puddle.material.needsUpdate = true;
      }
      // 同步柔化外围湿石暗边（消除外圈硬边）
      for (let c = 0; c < puddle.children.length; c++) {
        const ch = puddle.children[c];
        if (ch && ch.isMesh && ch.material && ch.material !== puddle.material && ch.position && ch.position.y < 0.024) {
          ch.material.alphaMap = puddleFeatherAlpha;
          ch.material.opacity = 0.12;
          ch.material.needsUpdate = true;
        }
      }
    }
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);

    // 水镜星灯柔光倒影微晕（克制通透，不泛白）
    const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: pc.starCol,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glint = new THREE.Mesh(sheenGeo, glintMat);
    glint.scale.set(pc.rx * 0.72, 1, pc.rz * 0.68);
    glint.position.set(pc.x, 0.028, pc.z);
    group.add(glint);

    puddleEntries.push({
      puddle,
      glintMat,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      phase: i * 1.37,
      lastStepRipple: -10,
    });
  }

  // 全员贴地接触阴影贴花（覆盖广场全部既有建筑、摊位、灯柱、喷泉、飞舟台、礼柱与树木）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0b1324,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const floorY = 0.011;
  // 东西节庆石拱门坊 4 座大石柱
  [[-22.8, -2.7], [-22.8, 2.9], [22.8, -2.7], [22.8, 2.9]].forEach(([ax, az]) => {
    addShadow(ax, floorY, az, 1.75, 1.85, 0.44, 'rect');
  });
  // 10 盏既有铁艺灯柱（与清空前景中央视锥后的 lampCoords 精确对齐）
  [
    [-20.6, -3.3], [-12.8, -3.4], [-5.2, -5.6], [5.6, -7.6], [19.4, -3.3],
    [-19.2, 3.45], [-12.2, 3.45], [9.8, 3.45], [15.4, 3.45], [20.2, 3.45],
  ].forEach(([lx, lz]) => addShadow(lx, floorY, lz, 1.12, 1.12, 0.38, 'oval'));
  // 4 棵广场边缘观赏树八角树池（红枫与冰蓝枫已外移 1.2m）
  [[-20.4, -6.8], [-6.8, -7.8], [7.6, -7.6], [20.6, -6.8]].forEach(([tx, tz]) => {
    addShadow(tx, floorY, tz, 2.75, 2.65, 0.40, 'oval');
  });
  // 西侧《星夜蜜糖屋》摊体与木桶
  addShadow(-15.8, floorY, -3.35, 5.45, 2.85, 0.44, 'rect');
  addShadow(-18.45, floorY, -2.65, 1.05, 1.05, 0.36, 'oval');
  // 紫蓝星空占星帐篷与占星圆桌
  addShadow(-9.5, floorY, -3.8, 5.85, 5.85, 0.42, 'oval');
  addShadow(-9.5, floorY, -2.25, 2.35, 2.35, 0.40, 'oval');
  // 祈愿天灯制作桌
  addShadow(-4.2, floorY, -2.4, 3.05, 1.65, 0.42, 'rect');
  // 中央日晷喷泉八角大基座外圈
  addShadow(0.4, floorY, -4.2, 8.95, 8.95, 0.38, 'oval');
  // 东侧飞舟登舟高台与黄铜试启动控制台
  addShadow(13.5, floorY, -4.6, 11.6, 6.2, 0.42, 'rect');
  addShadow(12.8, floorY, -1.25, 1.55, 1.25, 0.42, 'rect');
  // 东侧礼宾红毯 8 根黄铜礼柱（抬至 0.025 高于红毯 0.022）
  for (let i = 0; i < 4; i++) {
    const sx = 14.2 + i * 2.55;
    addShadow(sx, 0.025, -2.48, 0.46, 0.46, 0.34, 'oval');
    addShadow(sx, 0.025, -0.12, 0.46, 0.46, 0.34, 'oval');
  }
  // 东西前景白石矮护栏底部接触阴影
  addShadow(-17.5, floorY, 3.85, 8.4, 0.72, 0.34, 'rect');
  addShadow(17.9, floorY, 3.85, 8.2, 0.72, 0.34, 'rect');

  /* ==========================================================================
   * 【四】R7 广场中景漂浮上升的祈愿星火与暖金光尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    // 中央星盘与日晷喷泉上空（香槟金 + 冰蓝星辉）
    {
      x: 0.4, y: 3.45, z: -2.25, rz: 0.08,
      opts: { count: 96, width: 10.2, height: 6.4, depth: 5.8, colors: [0xffe9a8, 0xfff8e2, 0x7dd3fc, 0xbae6fd], size: 22, opacity: 0.76, speed: 0.36, seed: 801 },
    },
    // 西夜市蜜糖屋、占星帐篷与天灯桌上空（暖金 + 紫星辉）
    {
      x: -10.8, y: 3.15, z: -2.15, rz: -0.10,
      opts: { count: 72, width: 11.4, height: 5.4, depth: 4.8, colors: [0xffd888, 0xffe9b8, 0xc4b5fd, 0xfecdd3], size: 21, opacity: 0.72, speed: 0.34, seed: 802 },
    },
    // 中东星糖甜点摊与广场步廊上空（香槟金 + 冰青星露）
    {
      x: 6.2, y: 2.95, z: -1.65, rz: 0.12,
      opts: { count: 68, width: 7.2, height: 5.0, depth: 4.6, colors: [0xffe9a8, 0xbae6fd, 0x7dd3fc, 0xfef08a], size: 20, opacity: 0.74, speed: 0.32, seed: 803 },
    },
    // 东侧浮空魔导飞舟蓝晶光场周边（星辉冰蓝 + 鎏金星屑）
    {
      x: 14.2, y: 3.85, z: -3.25, rz: -0.12,
      opts: { count: 78, width: 9.6, height: 6.2, depth: 5.2, colors: [0x7dd3fc, 0xe0f2fe, 0xffe9a8, 0x93c5fd], size: 22, opacity: 0.78, speed: 0.38, seed: 804 },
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

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.30;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;
    const festGlow = 0.48 + dusk * 0.56 + night * 0.92;

    // 1. 前景低垂星灯笼随风轻摆与烛火呼吸（零 PointLight）
    fgLanternWarmMat.emissiveIntensity = 0.85 + festGlow * 0.95 + lightning * 0.55 + Math.sin(elapsed * 3.1) * 0.14;
    fgLanternIceMat.emissiveIntensity = 0.80 + festGlow * 0.88 + lightning * 0.65 + Math.cos(elapsed * 2.7) * 0.12;
    crownGlowMat.emissiveIntensity = 0.75 + festGlow * 0.85 + Math.sin(elapsed * 2.2) * 0.14;

    const lanAmp = 0.045 + wind * 0.11;
    for (let i = 0; i < hangingLanterns.length; i++) {
      const hl = hangingLanterns[i];
      hl.grp.rotation.z = Math.sin(elapsed * (1.7 + wind * 1.8) + hl.phase) * lanAmp;
      hl.grp.rotation.x = Math.cos(elapsed * 1.25 + hl.phase) * lanAmp * 0.55;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + hl.phase);
      hl.haloMat.opacity = Math.min(0.82, (0.28 + festGlow * 0.32 + lightning * 0.18) * breath);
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

    // 3. 花箱花丛、拱肩紫藤/冰花与高角花枝随风轻曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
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

    // 5. 5 处湿石星光倒影浅水镜：联动雨滴涟漪 + 暖金冰蓝倒影呼吸 + 主角踏水星漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.56, pe.baseOp * (0.82 + rain * 0.28 + night * 0.08));
      }
      // 保持外圈湿石暗边极柔不生硬
      for (let c = 0; c < pe.puddle.children.length; c++) {
        const ch = pe.puddle.children[c];
        if (ch && ch.isMesh && ch.material && ch.material !== pe.puddle.material && ch.position && ch.position.y < 0.024) {
          ch.material.opacity = 0.11 + rain * 0.08;
        }
      }
      const shimmer = 0.84 + 0.16 * Math.sin(elapsed * 2.5 + pe.phase);
      pe.glintMat.opacity = Math.min(0.28, (0.09 + festGlow * 0.10 + rain * 0.08) * shimmer);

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
