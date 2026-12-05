/**
 * js/world3d/layers/garden/near.js
 * 公爵府 · 雪瓷玫瑰花园（garden）— 电影级前景框景、立面解积木化与露珠光影精修层
 *
 * 严格遵循零 import、零新增 PointLight、不挡中央步行区与 hero/near/props/far 四机位铁律：
 *   1. 可逆替换原场景粗糙低模占位物（dispose 100% 复原）：
 *      - 掩隐餐厅雨檐下 9 根倒挂硬边五棱绿圆锥常春藤，换上多层手绘垂蔓 H.createLayeredFoliageCluster('vine','ivy')
 *      - 掩隐紫藤架下 32 串倒挂六棱圆锥花穗，换上通透雪紫手绘垂藤簇 H.createLayeredFoliageCluster('vine','wisteria')
 *   2. 电影级前景框景（z > walkBounds.maxZ = 3.2，中央完全通透，四机位零遮挡）：
 *      - 左右对称巴洛克雪瓷石墩 + 铸铁霜梅白玫瑰拱架（主翼 ±6.85 + 东西收边 ±21.8）
 *      - 分段雕花白石/铸铁低栏（InstancedMesh 高效单批绘制，衔接原场景前景矮栏）
 *      - 左上/右上自然探入镜的手绘霜梅枝桠与垂坠白玫瑰藤（雪瓷冰白 + 墨绿 + 典雅酒红绯点缀，零刺眼荧光粉）
 *   3. 中景建筑与绿篱立面解积木化：
 *      - 小礼拜堂、起居室落地门、餐厅侧门、练武场石拱门、后景公爵府主宅叠加斜角哥特/巴洛克拱框（H.createExtrudedGothicArch）与 PBR 石雕腰线
 *      - 东侧长围墙加装压顶石檐与铸铁花格栅栏（InstancedMesh）
 *      - 左右对称绿篱方块花圃叠加手绘叶簇与霜白/绯红玫瑰花丛消解方块感
 *      - 礼拜堂与练武场拱门悬垂皇家蓝/淡金威斯特利亚褶皱旗帜（H.createDrapedFabricBanner）
 *   4. 地坪、露珠镜滩与全场接触阴影扎根：
 *      - 4 处有机轮廓露珠倒影镜滩（H.createWetPuddleMirror，联动雨势与主角踏水涟漪）
 *      - 喷泉圆台鎏金缘石与前景花坛雪瓷曲边修边
 *      - 喷泉、凉亭、紫藤架、长椅、路灯、石灯笼与 6 座门廊台阶全场 H.createContactShadowDecal 去悬浮
 *   5. 晨雪斜射冰金体积光尘（H.createSunbeamDustMotes）
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'garden_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds)
    || (meta && meta.walkBounds)
    || { minX: -22, maxX: 22, minZ: -2.6, maxZ: 3.2 };
  const fgEdgeZ = walkBounds.maxZ + 0.65; // 3.85

  // 共享 PBR 凹凸与粗糙度贴图（严禁将 worldTex 共享贴图塞进 tracker.tex；安全兜底兼容无 DOM 冷启动）
  function safeGetTex(fn) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    try { return fn() || null; } catch (_) { return null; }
  }
  const bumpAshlar = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const roughAshlar = safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);
  const bumpIron = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const roughIron = safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const bumpWood = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fc,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.56,
    metalness: 0.06,
  }));

  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6e2f2,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.66,
    metalness: 0.08,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6fbff,
    roughness: 0.68,
    metalness: 0.02,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.06,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1c2433,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.86,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c472,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const plumBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2922,
    bumpMap: bumpWood,
    bumpScale: 0.024,
    roughness: 0.86,
    metalness: 0.03,
  }));

  const sconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8e2,
    emissive: new THREE.Color(0xffcf78),
    emissiveIntensity: 1.4,
    roughness: 0.14,
  }));

  // 优雅雪白/酒红霜玫瑰点缀花簇材质（克制色调，杜绝刺眼荧光亮粉）
  const frostWhitePetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7faff,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.06,
    roughness: 0.52,
    side: THREE.DoubleSide,
  }));
  const burgundyRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbe183c,
    emissive: new THREE.Color(0x4a0b1a),
    emissiveIntensity: 0.10,
    roughness: 0.50,
    side: THREE.DoubleSide,
  }));

  const maskedLowPolyObjs = [];
  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

  /* ==========================================================================
   * 【零】可逆替换原场景粗糙圆锥占位物（严禁碰交互/出口/NPC，dispose 100% 还原）
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const rootChildren = built.group.children;
    for (let i = 0; i < rootChildren.length; i++) {
      const child = rootChildren[i];
      if (!child || !child.position) continue;

      // 1. 精准定位 diningDoor（x ≈ -13.6, z ≈ -3.45）下 9 根倒挂五棱硬圆锥常春藤
      if (
        Math.abs(child.position.x - (-13.6)) < 0.35 &&
        Math.abs(child.position.z - (-3.45)) < 0.35 &&
        Array.isArray(child.children)
      ) {
        for (let k = 0; k < child.children.length; k++) {
          const m = child.children[k];
          if (
            m &&
            m.isMesh &&
            m.geometry &&
            m.geometry.type === 'ConeGeometry' &&
            m.geometry.parameters &&
            m.geometry.parameters.radialSegments === 5 &&
            Math.abs((m.geometry.parameters.radius || 0) - 0.11) < 0.03
          ) {
            maskedLowPolyObjs.push({ obj: m, prevVisible: m.visible });
            m.visible = false;
          }
        }
      }

      // 2. 精准定位 wisteriaGroup（x ≈ -10.8, z ≈ -4.4）下 32 串倒挂六棱圆锥紫藤花穗
      if (
        Math.abs(child.position.x - (-10.8)) < 0.35 &&
        Math.abs(child.position.z - (-4.4)) < 0.35 &&
        Array.isArray(child.children)
      ) {
        for (let k = 0; k < child.children.length; k++) {
          const sub = child.children[k];
          if (sub && sub.isGroup && Array.isArray(sub.children) && sub.children.length === 1) {
            const raceme = sub.children[0];
            if (
              raceme &&
              raceme.isMesh &&
              raceme.geometry &&
              raceme.geometry.type === 'ConeGeometry' &&
              raceme.geometry.parameters &&
              raceme.geometry.parameters.radialSegments === 6 &&
              Math.abs((raceme.geometry.parameters.radius || 0) - 0.12) < 0.03
            ) {
              maskedLowPolyObjs.push({ obj: raceme, prevVisible: raceme.visible });
              raceme.visible = false;
            }
          }
        }
      }
    }
  }

  // 原位高精替换 A：餐厅玻璃雨檐下柔美手绘常春藤垂蔓
  const diningIvyVine = H.createLayeredFoliageCluster(tracker, {
    variant: 'vine',
    style: 'ivy',
    width: 2.48,
    height: 1.02,
    depth: 0.34,
    layers: 6,
    color: 0xdff4df,
    swayAmp: 0.048,
    seed: 701,
    withShadow: false,
  });
  diningIvyVine.position.set(-13.6, 3.56, -2.22);
  group.add(diningIvyVine);
  foliageAnimators.push(diningIvyVine);

  // 原位高精替换 B：紫藤架拱顶下 4 组通透手绘淡雪紫藤垂穗（柔和典雅紫蓝，绝不刺眼）
  const wisteriaVines = [
    { x: -11.75, y: 4.18, z: -4.15, w: 1.55, h: 1.75, seed: 711, col: 0xe6e0ff },
    { x: -10.80, y: 4.28, z: -3.75, w: 1.68, h: 1.92, seed: 713, col: 0xddd6fe },
    { x: -9.85,  y: 4.18, z: -4.20, w: 1.55, h: 1.72, seed: 719, col: 0xeae5ff },
    { x: -10.80, y: 4.24, z: -4.95, w: 1.95, h: 1.65, seed: 727, col: 0xd8d0fc },
  ];
  for (let i = 0; i < wisteriaVines.length; i++) {
    const wv = wisteriaVines[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'wisteria',
      width: wv.w,
      height: wv.h,
      depth: 0.48,
      layers: 6,
      color: wv.col,
      swayAmp: 0.062,
      seed: wv.seed,
      withShadow: false,
    });
    vine.position.set(wv.x, wv.y, wv.z);
    group.add(vine);
    foliageAnimators.push(vine);
  }

  /* ==========================================================================
   * 【一】R2 电影级前景框景（z > walkBounds.maxZ = 3.2，中央完全留白，四机位零遮挡）
   * ========================================================================== */
  const fgGroup = new THREE.Group();
  fgGroup.name = 'garden_foreground_frame';
  group.add(fgGroup);

  const snowPillowGeo = tracker.geo(new THREE.SphereGeometry(1.0, 10, 8));
  const smallRoseBudGeo = tracker.geo(new THREE.DodecahedronGeometry(0.085, 1));

  // 1. 左右对称巴洛克雪瓷石墩 + 霜梅白玫瑰攀援铸铁拱架
  function addBaroqueRoseArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.32,
      height = 6.05,
      frameWidth = 0.36,
      depth = 0.46,
      hasLantern = true,
      seed = 101,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, 0, z);
    wing.rotation.y = rotY;

    // 斜角精雕雪瓷石拱骨架（H.createExtrudedGothicArch）
    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.60,
      color: 0xeef4fc,
      accentColor: 0xe6c472,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wing.add(arch);

    // 巴洛克双层雪瓷雕花石墩底座（彻底扎根草地 + 接触阴影）
    const spanW = width + frameWidth * 2 + 0.56;
    const basePlinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.34, depth + 0.54)),
      stoneTrimMat
    );
    basePlinth.position.set(0, 0.17, 0);
    basePlinth.receiveShadow = true;

    const baseCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.14, 0.12, depth + 0.66)),
      porcelainMat
    );
    baseCap.position.set(0, 0.38, 0);
    baseCap.receiveShadow = true;

    // 石墩顶沿薄雪霜枕
    const capSnow = new THREE.Mesh(snowPillowGeo, snowCapMat);
    capSnow.scale.set(spanW * 0.44, 0.08, (depth + 0.45) * 0.42);
    capSnow.position.set(0, 0.46, 0.02);

    const wingShadow = H.createContactShadowDecal(tracker, {
      w: spanW + 0.9,
      d: depth + 1.25,
      opacity: 0.42,
      y: 0.012,
      shape: 'rect',
    });
    wing.add(basePlinth, baseCap, capSnow, wingShadow);

    // 内侧巴洛克锻铁花格拱架衬肋（增强花架通透质感）
    const innerArchIron = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(width * 0.49, 0.032, 8, 24, Math.PI)),
      ironMat
    );
    innerArchIron.position.set(0, height * 0.58, 0);
    wing.add(innerArchIron);

    // 拱架下部精致锻铁卷草矮栅（h = 0.86m，吃足底角移轴散景）
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.052, 0.068)), ironMat);
    railTop.position.set(0, 0.96, 0);
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.045, 0.06)), ironMat);
    railBot.position.set(0, 0.48, 0);
    wing.add(railTop, railBot);

    const scrollGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.018, 6, 14));
    const picketGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.48, 6));
    for (let i = 0; i < 5; i++) {
      const fx = -width * 0.38 + (i / 4) * width * 0.76;
      const pk = new THREE.Mesh(picketGeo, ironMat);
      pk.position.set(fx, 0.72, 0);
      wing.add(pk);
      if (i < 4) {
        const sc = new THREE.Mesh(scrollGeo, ironMat);
        sc.position.set(fx + (width * 0.76) / 8, 0.72, 0);
        wing.add(sc);
      }
    }

    // 攀援雪白/酒红霜玫瑰螺旋藤蔓（顺内侧柱身盘旋至拱肩）
    const innerSign = x < 0 ? 1 : -1;
    const jambX = innerSign * (width * 0.5 + frameWidth * 0.45);
    const vinePts = [];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const ang = t * Math.PI * 3.0;
      vinePts.push(new THREE.Vector3(
        jambX + Math.cos(ang) * 0.24,
        0.55 + t * (height * 0.72),
        Math.sin(ang) * 0.24
      ));
    }
    const vineMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vinePts), 16, 0.026, 6, false)),
      plumBarkMat
    );
    wing.add(vineMesh);

    // 沿着藤蔓点缀雪瓷白玫瑰与深绯红霜玫瑰花苞
    for (let k = 2; k <= 9; k += 2) {
      const pt = vinePts[k];
      const bud = new THREE.Mesh(smallRoseBudGeo, k % 4 === 0 ? burgundyRoseMat : frostWhitePetalMat);
      bud.position.set(pt.x, pt.y, pt.z + 0.06);
      bud.scale.set(1.25, 0.95, 1.15);
      wing.add(bud);
    }

    // 柱肩手绘白玫瑰/深绿叶簇
    const shoulderCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 1.55,
      height: 1.18,
      depth: 1.05,
      layers: 6,
      color: 0xf4f9ff,
      swayAmp: 0.042,
      seed: seed + 19,
      withShadow: false,
    });
    shoulderCluster.position.set(jambX - innerSign * 0.12, height * 0.64, 0.16);
    wing.add(shoulderCluster);
    foliageAnimators.push(shoulderCluster);

    // 内侧柱身巴洛克鎏金挂灯（零 PointLight，暖琥珀自发光供 Bloom 散景）
    if (hasLantern) {
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.045, 0.045)), ironMat);
      arm.position.set(jambX - innerSign * 0.30, 3.05, depth * 0.34);
      const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.15, 0.16, 6)), ironMat);
      hood.position.set(jambX - innerSign * 0.44, 3.02, depth * 0.34);
      const crystal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.085, 0.24, 6)), sconceGlowMat);
      crystal.position.set(jambX - innerSign * 0.44, 2.84, depth * 0.34);
      const goldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.014, 6, 12)), goldMat);
      goldTrim.rotation.x = Math.PI * 0.5;
      goldTrim.position.set(jambX - innerSign * 0.44, 2.94, depth * 0.34);
      wing.add(arm, hood, crystal, goldTrim);
    }

    fgGroup.add(wing);
    gothicArchAnimators.push(arch);
    return wing;
  }

  // 主画面左右对称前景巴洛克霜梅拱架（精准守在 16:9 外缘，离 props 相机与中央走道充裕留白）
  addBaroqueRoseArchWing(-6.85, fgEdgeZ + 1.60, 0.46, { width: 2.32, height: 6.05, seed: 101 });
  addBaroqueRoseArchWing(6.85, fgEdgeZ + 1.60, -0.46, { width: 2.32, height: 6.05, seed: 201 });

  // 东西远端漫游对称收边拱架
  addBaroqueRoseArchWing(-21.8, fgEdgeZ + 1.40, 0.42, { width: 2.25, height: 5.85, hasLantern: false, seed: 301 });
  addBaroqueRoseArchWing(21.8, fgEdgeZ + 1.40, -0.42, { width: 2.25, height: 5.85, hasLantern: false, seed: 401 });

  // 2. 分段雕花白石/铸铁前景低栏（InstancedMesh 合批，衔接既有 [-19.5..-10.5]/[10.5..19.5] 矮栏与石墩）
  const lowRailBays = [
    [-10.25, -8.05],
    [8.05, 10.25],
  ];
  const curbTransforms = [];
  const barTransforms = [];
  const picketTransforms = [];
  const finialTransforms = [];
  const scrollTransforms = [];
  const postTransforms = [];

  const fgRailZ = 5.15;
  for (let b = 0; b < lowRailBays.length; b++) {
    const [x0, x1] = lowRailBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    curbTransforms.push({ x: mid, y: 0.14, z: fgRailZ, sx: len + 0.16, sy: 0.28, sz: 0.30 });
    barTransforms.push({ x: mid, y: 0.78, z: fgRailZ, sx: len, sy: 0.05, sz: 0.065 });
    barTransforms.push({ x: mid, y: 0.34, z: fgRailZ, sx: len, sy: 0.04, sz: 0.055 });
    postTransforms.push({ x: x0, y: 0.46, z: fgRailZ });
    postTransforms.push({ x: x1, y: 0.46, z: fgRailZ });

    const pickets = Math.max(5, Math.round(len / 0.36));
    const step = (len - 0.22) / Math.max(1, pickets - 1);
    for (let i = 0; i < pickets; i++) {
      const px = x0 + 0.11 + i * step;
      picketTransforms.push({ x: px, y: 0.56, z: fgRailZ });
      finialTransforms.push({ x: px, y: 0.86, z: fgRailZ });
      if (i < pickets - 1) {
        scrollTransforms.push({ x: px + step * 0.5, y: 0.56, z: fgRailZ });
      }
    }
  }

  const tmpObj = new THREE.Object3D();
  function buildInstanced(targetGroup, geo, mat, list, applyFn) {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i]);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    targetGroup.add(inst);
    return inst;
  }

  buildInstanced(fgGroup, new THREE.BoxGeometry(1, 1, 1), porcelainMat, curbTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(1, 1, 1), ironMat, barTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(fgGroup, new THREE.CylinderGeometry(0.015, 0.017, 0.46, 6), ironMat, picketTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(fgGroup, new THREE.ConeGeometry(0.032, 0.11, 5), goldMat, finialTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(fgGroup, new THREE.TorusGeometry(0.11, 0.015, 6, 12), ironMat, scrollTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(0.32, 0.92, 0.32), stoneTrimMat, postTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 左上/右上自然探入镜的手绘霜梅枝桠与垂坠白玫瑰藤（严格遵循色系协调，绝无荧光亮粉！）
  function addFrostPlumBoughCorner({ rootX, rootY, rootZ, dirSign, seedBase, reach = 3.15 }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, 0.20),
      new THREE.Vector3(dirSign * reach * 0.38, 0.14, 0.04),
      new THREE.Vector3(dirSign * reach * 0.74, -0.18, -0.14),
      new THREE.Vector3(dirSign * reach, -0.36, -0.26),
    ]);
    const mainBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.085, 7, false)),
      plumBarkMat
    );
    pivot.add(mainBranch);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.34, 0.08, 0.02),
      new THREE.Vector3(dirSign * reach * 0.65, -0.52, -0.32),
      new THREE.Vector3(dirSign * reach * 0.88, -0.82, -0.44),
    ]);
    const subBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.052, 6, false)),
      plumBarkMat
    );
    pivot.add(subBranch);

    // 曲枝背脊点缀薄雪霜枕
    for (let i = 1; i <= 3; i++) {
      const p = mainCurve.getPoint(i / 4);
      const snowBit = new THREE.Mesh(snowPillowGeo, snowCapMat);
      snowBit.scale.set(0.24, 0.06, 0.13);
      snowBit.position.set(p.x, p.y + 0.075, p.z);
      pivot.add(snowBit);
    }

    // 主簇：雪瓷霜白花簇（frostBloom）
    const canopyFrost = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 2.65,
      height: 1.72,
      depth: 1.48,
      layers: 8,
      color: 0xf4f9ff,
      swayAmp: 0.052,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyFrost.position.set(dirSign * reach * 0.80, -0.18, -0.18);
    pivot.add(canopyFrost);
    foliageAnimators.push(canopyFrost);

    // 衬层：深翠常春藤衬叶 + 克制淡绯霜玫瑰（避免廉价荧光粉）
    const canopyIvy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'ivy',
      width: 2.15,
      height: 1.38,
      depth: 1.25,
      layers: 6,
      color: 0xd4ead8,
      swayAmp: 0.048,
      seed: seedBase + 2,
      withShadow: false,
    });
    canopyIvy.position.set(dirSign * reach * 0.44, -0.56, -0.34);
    pivot.add(canopyIvy);
    foliageAnimators.push(canopyIvy);

    const canopyRose = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'rose',
      width: 1.65,
      height: 1.18,
      depth: 1.05,
      layers: 6,
      color: 0xd8b8c0,
      swayAmp: 0.055,
      seed: seedBase + 3,
      withShadow: false,
    });
    canopyRose.position.set(dirSign * reach * 0.62, -0.34, -0.26);
    pivot.add(canopyRose);
    foliageAnimators.push(canopyRose);

    // 垂坠白玫瑰与冰霜花藤（vine，自枝头优雅垂挂于画框角）
    const vineFrost = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'frostBloom',
      width: 1.38,
      height: 2.05,
      depth: 0.44,
      layers: 5,
      color: 0xf6fbff,
      swayAmp: 0.066,
      seed: seedBase + 4,
      withShadow: false,
    });
    vineFrost.position.set(dirSign * reach * 0.88, -0.22, -0.28);
    pivot.add(vineFrost);
    foliageAnimators.push(vineFrost);

    const vineIvy = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.15,
      height: 1.78,
      depth: 0.36,
      layers: 4,
      color: 0xd8eedc,
      swayAmp: 0.060,
      seed: seedBase + 5,
      withShadow: false,
    });
    vineIvy.position.set(dirSign * reach * 0.52, -0.58, -0.40);
    pivot.add(vineIvy);
    foliageAnimators.push(vineIvy);

    fgGroup.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上角与右上角探入镜的霜梅白玫瑰枝（枝梢精准止于 x ≈ ±5.55，避开四机位与中轴视线）
  addFrostPlumBoughCorner({ rootX: -8.65, rootY: 6.30, rootZ: 6.10, dirSign: 1, seedBase: 111, reach: 3.05 });
  addFrostPlumBoughCorner({ rootX: 8.65, rootY: 6.30, rootZ: 6.10, dirSign: -1, seedBase: 211, reach: 3.05 });

  // 东西远端漫游探枝
  addFrostPlumBoughCorner({ rootX: -23.4, rootY: 6.05, rootZ: 5.75, dirSign: 1, seedBase: 311, reach: 2.85 });
  addFrostPlumBoughCorner({ rootX: 23.4, rootY: 6.05, rootZ: 5.75, dirSign: -1, seedBase: 411, reach: 2.85 });

  // 前景石墩脚部低矮霜白花灌丛与绯红玫瑰丛（高度 <= 0.94m，柔化石墩底部边界）
  [
    { x: -6.05, z: 5.15, style: 'frostBloom', col: 0xf4f9ff, seed: 511 },
    { x: 6.05, z: 5.15, style: 'rose', col: 0xdcb8c2, seed: 519 },
    { x: -7.75, z: 5.25, style: 'ivy', col: 0xd6ecd8, seed: 523 },
    { x: 7.75, z: 5.25, style: 'frostBloom', col: 0xf2f8ff, seed: 531 },
  ].forEach((fb) => {
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: fb.style,
      width: 1.38,
      height: 0.92,
      depth: 1.05,
      layers: 6,
      color: fb.col,
      swayAmp: 0.038,
      seed: fb.seed,
      withShadow: true,
    });
    bush.position.set(fb.x, 0, fb.z);
    fgGroup.add(bush);
    foliageAnimators.push(bush);
  });

  /* ==========================================================================
   * 【二】R3 中景主建筑与庭院立面解积木化（斜角哥特/巴洛克拱框 + PBR 线脚 + 垂旗 + 绿篱柔化）
   * ========================================================================== */
  const midGroup = new THREE.Group();
  midGroup.name = 'garden_midground_architecture';
  group.add(midGroup);

  // 1. 为北侧 5 座门廊/主宅立面叠加真实斜角哥特与巴洛克石拱框（H.createExtrudedGothicArch）
  const facadeArches = [
    // (a) 小礼拜堂 (x=-6.8, z=-4.35) 下方侧廊门洞斜角哥特拱套
    {
      x: -6.8, y: 0.18, z: -4.18, ry: 0,
      opts: { width: 2.02, height: 3.12, frameWidth: 0.24, depth: 0.34, springRatio: 0.64, tracery: false, pillarBases: true, color: 0xeef4fc, accentColor: 0xe6c472 },
    },
    // (b) 小礼拜堂上层钴蓝彩窗外重斜角哥特拱窗套
    {
      x: -6.8, y: 3.16, z: -4.22, ry: 0,
      opts: { width: 2.18, height: 4.55, frameWidth: 0.26, depth: 0.36, springRatio: 0.68, tracery: false, pillarBases: true, color: 0xeaf2fb, accentColor: 0xe6c472 },
    },
    // (c) 起居室挑高拱形落地窗门 (x=-17.4, z=-3.25) 巴洛克雪瓷拱门框
    {
      x: -17.4, y: 0.18, z: -3.14, ry: 0,
      opts: { width: 2.42, height: 4.88, frameWidth: 0.26, depth: 0.32, springRatio: 0.68, tracery: false, pillarBases: true, color: 0xeef4fc, accentColor: 0xe6c472 },
    },
    // (d) 餐厅玻璃配餐侧门 (x=-13.6, z=-3.45) 斜角石框
    {
      x: -13.6, y: 0.16, z: -3.36, ry: 0,
      opts: { width: 1.94, height: 3.48, frameWidth: 0.22, depth: 0.28, springRatio: 0.66, tracery: false, pillarBases: true, color: 0xeaf2fb, accentColor: 0xe6c472 },
    },
    // (e) 东侧练武场开阔石拱门 (x=15.6, z=-3.7) 外重精雕哥特尖拱大券
    {
      x: 15.6, y: 0.02, z: -3.62, ry: 0,
      opts: { width: 3.92, height: 5.95, frameWidth: 0.34, depth: 0.56, springRatio: 0.62, tracery: false, pillarBases: true, color: 0xeef4fc, accentColor: 0xe6c472 },
    },
    // (f) 后景公爵府主宅南立面 (mansionBg: x=-10.5, z=-13.5, 墙面 z=-11.4) 三组高挑巴洛克联拱窗框
    {
      x: -16.8, y: 4.2, z: -11.32, ry: 0,
      opts: { width: 3.2, height: 5.1, frameWidth: 0.32, depth: 0.36, springRatio: 0.66, tracery: true, pillarBases: false, color: 0xecf3fc, accentColor: 0xe6c472 },
    },
    {
      x: -10.5, y: 4.2, z: -11.32, ry: 0,
      opts: { width: 3.6, height: 5.5, frameWidth: 0.34, depth: 0.42, springRatio: 0.64, tracery: true, pillarBases: false, color: 0xf0f6ff, accentColor: 0xe6c472 },
    },
    {
      x: -4.2, y: 4.2, z: -11.32, ry: 0,
      opts: { width: 3.2, height: 5.1, frameWidth: 0.32, depth: 0.36, springRatio: 0.66, tracery: true, pillarBases: false, color: 0xecf3fc, accentColor: 0xe6c472 },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    midGroup.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // 2. 建筑立面石雕腰线、檐口与压顶（PBR ashlar 凹凸质感，消灭主宅与礼拜堂大平板方块感）
  const corniceSpecs = [
    // 后景公爵府主宅双道横向巴洛克腰线与顶檐
    { x: -10.5, y: 4.05, z: -11.30, w: 24.6, h: 0.36, d: 0.48, mat: porcelainMat },
    { x: -10.5, y: 10.35, z: -11.30, w: 24.8, h: 0.48, d: 0.64, mat: stoneTrimMat },
    { x: -10.5, y: 10.62, z: -11.30, w: 25.0, h: 0.14, d: 0.70, mat: goldMat },
    // 小礼拜堂腰线与顶檐
    { x: -6.8, y: 3.12, z: -4.24, w: 4.72, h: 0.24, d: 0.44, mat: stoneTrimMat },
    { x: -6.8, y: 7.52, z: -4.24, w: 4.86, h: 0.28, d: 0.56, mat: porcelainMat },
    // 起居室与餐厅顶檐腰线
    { x: -17.4, y: 6.12, z: -3.20, w: 4.18, h: 0.28, d: 0.46, mat: stoneTrimMat },
    { x: -13.6, y: 5.76, z: -3.40, w: 3.76, h: 0.24, d: 0.42, mat: stoneTrimMat },
    // 东侧长围墙压顶雪瓷檐石 (x: 1.5..25.5, z=-11.2, y=1.35)
    { x: 13.5, y: 1.42, z: -11.2, w: 24.4, h: 0.22, d: 0.78, mat: porcelainMat },
  ];
  for (let i = 0; i < corniceSpecs.length; i++) {
    const cs = corniceSpecs[i];
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cs.w, cs.h, cs.d)), cs.mat);
    m.position.set(cs.x, cs.y, cs.z);
    m.receiveShadow = true;
    midGroup.add(m);
  }

  // 东侧长围墙顶部巴洛克铸铁花格栅栏（InstancedMesh，打破纯白矮墙单调感）
  const wallPicketList = [];
  const wallTipList = [];
  const wallBarList = [
    { x: 13.5, y: 2.28, z: -11.2, sx: 23.6, sy: 0.06, sz: 0.07 },
    { x: 13.5, y: 1.72, z: -11.2, sx: 23.6, sy: 0.05, sz: 0.06 },
  ];
  for (let wx = 2.1; wx <= 24.8; wx += 0.45) {
    // 避开既有石柱位置 (2.5 + k*3.2)
    const mod = ((wx - 2.5) % 3.2 + 3.2) % 3.2;
    if (mod < 0.42 || mod > 2.78) continue;
    wallPicketList.push({ x: wx, y: 1.98, z: -11.2 });
    wallTipList.push({ x: wx, y: 2.52, z: -11.2 });
  }
  buildInstanced(midGroup, new THREE.BoxGeometry(1, 1, 1), ironMat, wallBarList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(midGroup, new THREE.CylinderGeometry(0.02, 0.022, 0.96, 6), ironMat, wallPicketList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(midGroup, new THREE.ConeGeometry(0.042, 0.14, 4), goldMat, wallTipList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 皇家蓝与淡金威斯特利亚庭院垂旗（H.createDrapedFabricBanner）
  const bannerSpecs = [
    // 小礼拜堂左右飞扶壁高挂皇家蓝八芒冰晶纹章垂旗
    { x: -8.85, y: 6.45, z: -3.55, ry: 0, w: 0.78, h: 2.35, p: '#1658eb', a: '#e6c472', emblem: 'crystal' },
    { x: -4.75, y: 6.45, z: -3.55, ry: 0, w: 0.78, h: 2.35, p: '#1658eb', a: '#e6c472', emblem: 'crystal' },
    // 东侧练武场拱门外侧对称皇家蓝鸢尾与盾徽挂幡（避开既有柱前内旗）
    { x: 13.05, y: 4.55, z: -3.35, ry: 0.12, w: 0.72, h: 2.15, p: '#1e40af', a: '#edd07c', emblem: 'crest' },
    { x: 18.15, y: 4.55, z: -3.35, ry: -0.12, w: 0.72, h: 2.15, p: '#1e40af', a: '#edd07c', emblem: 'fleur' },
    // 后景公爵府主宅中央檐下贵族长挂幡
    { x: -13.6, y: 9.25, z: -11.08, ry: 0, w: 0.95, h: 3.05, p: '#1658eb', a: '#e6c472', emblem: 'crest' },
    { x: -7.4,  y: 9.25, z: -11.08, ry: 0, w: 0.95, h: 3.05, p: '#1658eb', a: '#e6c472', emblem: 'crystal' },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.z);
    if (bs.ry) banner.rotation.y = bs.ry;
    midGroup.add(banner);
    bannerAnimators.push({ banner, phase: i * 1.1 });
  }

  // 4. 消解左右对称欧式绿篱方块花圃（±4.8, -5.0）积木感：叠加柔和手绘叶簇、霜白花簇与酒红玫瑰
  [-4.8, 4.8].forEach((hx, idx) => {
    const offsets = [
      { ox: -1.65, oy: 0.72, oz: -1.15, style: 'ivy', col: 0xd8eed8, w: 1.35, h: 0.95, d: 1.15 },
      { ox: 1.65,  oy: 0.72, oz: -1.15, style: 'ivy', col: 0xd8eed8, w: 1.35, h: 0.95, d: 1.15 },
      { ox: 0.0,   oy: 0.76, oz: -1.25, style: idx === 0 ? 'frostBloom' : 'rose', col: idx === 0 ? 0xf2f8ff : 0xdcb8c0, w: 1.72, h: 0.96, d: 1.02 },
      { ox: -1.78, oy: 0.64, oz: 0.05,  style: 'frostBloom', col: 0xf0f7ff, w: 1.05, h: 0.84, d: 1.42 },
      { ox: 1.78,  oy: 0.64, oz: 0.05,  style: 'rose', col: 0xdcb8c0, w: 1.05, h: 0.84, d: 1.42 },
    ];
    for (let k = 0; k < offsets.length; k++) {
      const o = offsets[k];
      const cl = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: o.style,
        width: o.w,
        height: o.h,
        depth: o.d,
        layers: 5,
        color: o.col,
        swayAmp: 0.032,
        seed: 810 + idx * 41 + k * 7,
        withShadow: false,
      });
      cl.position.set(hx + o.ox, o.oy, -5.0 + o.oz);
      midGroup.add(cl);
      foliageAnimators.push(cl);
    }
    // 绿篱圆圃雪瓷石环鎏金边箍
    const goldHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.26, 0.022, 6, 28)), goldMat);
    goldHalo.rotation.x = Math.PI * 0.5;
    goldHalo.position.set(hx, 0.24, -5.0);
    midGroup.add(goldHalo);
  });

  /* ==========================================================================
   * 【三】R4 地坪修边、4 处露珠倒影镜滩与全场接触阴影扎根
   * ========================================================================== */

  // 1. 4 处有机轮廓露珠镜滩（精确抬高于主石板顶 y=0.040 / 星芒圆台顶 y=0.055，零 Z-fighting）
  const puddleConfigs = [
    { x: 2.85,  z: -0.65, rx: 1.46, rz: 0.76, y: 0.059, col: 0x99caf7, baseOp: 0.68, seed: 17 },
    { x: -1.65, z: 1.35,  rx: 1.56, rz: 0.82, y: 0.049, col: 0x9ecdf8, baseOp: 0.72, seed: 31 },
    { x: 6.35,  z: 0.95,  rx: 1.58, rz: 0.80, y: 0.049, col: 0xa2cef7, baseOp: 0.66, seed: 47 },
    { x: -9.45, z: 0.45,  rx: 1.48, rz: 0.74, y: 0.049, col: 0xb0c6f4, baseOp: 0.64, seed: 61 },
  ];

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
      y: pc.y,
    });
    puddle.position.set(pc.x, 0, pc.z);
    midGroup.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 2. 喷泉星芒圆台外缘雪瓷鎏金饰环 & 前景泥土花坛雪瓷缘石修边
  const plazaTrimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(4.68, 0.085, 8, 48)), porcelainMat);
  plazaTrimRing.rotation.x = Math.PI * 0.5;
  plazaTrimRing.position.set(0, 0.068, -4.2);
  const plazaGoldInlay = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(4.56, 0.025, 6, 48)), goldMat);
  plazaGoldInlay.rotation.x = Math.PI * 0.5;
  plazaGoldInlay.position.set(0, 0.068, -4.2);
  midGroup.add(plazaTrimRing, plazaGoldInlay);

  // 前景花坛低矮弧形雪瓷缘石（包裹前景风铃草泥土花坛 (2.6, 4.38) 与 (-12.6, 3.82)）
  [
    { cx: 2.6, cz: 4.38, rx: 3.96, rz: 0.84, segs: 28 },
    { cx: 8.1, cz: 4.30, rx: 1.62, rz: 0.68, segs: 18 },
    { cx: -12.6, cz: 3.82, rx: 2.22, rz: 0.48, segs: 20 },
  ].forEach((ed) => {
    const rimMesh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.0, 0.075, 8, ed.segs)), porcelainMat);
    rimMesh.rotation.x = Math.PI * 0.5;
    rimMesh.scale.set(ed.rx, ed.rz, 1.0);
    rimMesh.position.set(ed.cx, 0.065, ed.cz);
    rimMesh.receiveShadow = true;
    midGroup.add(rimMesh);
  });

  // 3. 全场关键建筑、喷泉、凉亭、长椅、灯具与柱脚接触阴影贴花（彻底去悬浮）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0e192b,
    });
    sh.position.set(x, y, z);
    midGroup.add(sh);
  }

  // 喷泉八角大基座（置于星芒圆台顶 y=0.055 之上 -> 0.063）
  addShadow(0, 0.063, -4.2, 8.75, 8.75, 0.42, 'oval');
  // 月季圆顶凉亭双层石阶基座
  addShadow(8.6, 0.014, -4.4, 6.15, 6.15, 0.40, 'oval');
  // 紫藤架四铁柱与旧痕刻石基座
  [[-12.55, -5.55], [-9.05, -5.55], [-12.55, -3.25], [-9.05, -3.25]].forEach(([px, pz]) => {
    addShadow(px, 0.012, pz, 0.72, 0.72, 0.36, 'oval');
  });
  addShadow(-10.8, 0.014, -4.55, 1.68, 1.18, 0.44, 'rect');
  // 2 张公园长椅（压在主路缘石/草地衔接处）
  addShadow(-2.6, 0.046, -2.55, 2.38, 1.15, 0.38, 'rect');
  addShadow(3.4, 0.046, -2.55, 2.38, 1.15, 0.38, 'rect');
  // 5 盏既有铁艺路灯
  [[-16.2, 3.05], [-8.2, -2.45], [-5.6, 3.05], [10.6, 3.05], [18.4, -2.35]].forEach(([lx, lz]) => {
    addShadow(lx, 0.016, lz, 1.15, 1.15, 0.38, 'oval');
  });
  // 4 盏既有石灯笼 + 既有小铜浇花壶
  [[-12.6, -3.5], [-5.2, -3.4], [11.2, -3.6], [13.2, 3.4]].forEach(([lx, lz]) => {
    addShadow(lx, 0.014, lz, 1.12, 1.12, 0.38, 'oval');
  });
  addShadow(-7.45, 0.016, 3.15, 0.68, 0.68, 0.36, 'oval');
  // 左下半月雪瓷白石台面基缘阴影
  addShadow(-5.4, 0.012, 3.55, 5.2, 2.8, 0.32, 'oval');
  // 6 座建筑门廊台阶与柱脚
  addShadow(-21.95, 0.048, 0.2, 2.4, 5.4, 0.40, 'rect');    // 左侧公爵府正廊
  addShadow(-17.4, 0.046, -2.85, 3.4, 1.65, 0.38, 'rect');  // 起居室落地门
  addShadow(-13.6, 0.046, -3.05, 2.9, 1.45, 0.38, 'rect');  // 餐厅侧门
  addShadow(-6.8, 0.046, -3.65, 4.8, 2.15, 0.42, 'rect');   // 小礼拜堂
  addShadow(13.55, 0.046, -3.7, 1.65, 1.75, 0.42, 'rect');  // 练武场拱门左墩
  addShadow(17.65, 0.046, -3.7, 1.65, 1.75, 0.42, 'rect');  // 练武场拱门右墩
  addShadow(22.65, 0.046, -2.15, 1.9, 1.9, 0.42, 'rect');   // 东大门北柱
  addShadow(22.65, 0.046, 2.95, 1.9, 1.9, 0.42, 'rect');    // 东大门南柱
  // 左右正式绿篱迷宫花圃角花钵基座
  [[-6.6, -3.67], [-3.0, -3.67], [3.0, -3.67], [6.6, -3.67]].forEach(([ux, uz]) => {
    addShadow(ux, 0.014, uz, 1.05, 1.05, 0.36, 'rect');
  });

  /* ==========================================================================
   * 【四】R7 晨雪斜射冰金体积光尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    // 中央雪瓷喷泉与广场斜射冰金微尘
    {
      x: 0.0, y: 3.15, z: -1.65, rz: -0.22,
      opts: { count: 84, width: 9.4, height: 5.6, depth: 4.8, colors: [0xfff6d6, 0xe0f2fe, 0x93c5fd, 0xffe4a0], size: 21, opacity: 0.68, speed: 0.30, seed: 901 },
    },
    // 小礼拜堂钴蓝彩窗斜射圣光微尘
    {
      x: -6.8, y: 3.75, z: -2.45, rz: -0.24,
      opts: { count: 48, width: 3.6, height: 5.0, depth: 3.2, colors: [0x93c5fd, 0xe0f2fe, 0xffefbf], size: 19, opacity: 0.64, speed: 0.26, seed: 907 },
    },
    // 右侧月季圆顶凉亭与花径晨露微尘
    {
      x: 8.2, y: 2.95, z: -2.25, rz: -0.18,
      opts: { count: 58, width: 6.8, height: 4.6, depth: 4.0, colors: [0xfff2cc, 0xbae6fd, 0xfef3c7], size: 19, opacity: 0.64, speed: 0.28, seed: 919 },
    },
  ];
  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    midGroup.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env)（零 GC）与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);

    // 1. 前景挂灯暖光随昼夜雷电柔和呼吸
    sconceGlowMat.emissiveIntensity = 0.72 + dusk * 0.85 + night * 1.42 + lightning * 0.85
      + Math.sin(elapsed * 2.6) * 0.12;

    // 2. 前景霜梅枝桠、垂坠白玫瑰藤、替换紫藤/常春藤与绿篱叶簇风摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.013 + wind * 0.028;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.12 + wind * 1.30) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.82 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 皇家蓝/淡金庭院挂幡随风摇曳
    const bannerStrength = 0.42 + wind * 1.45;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 4 处露珠镜滩：联动雨势涟漪与主角踏水微涟漪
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
        pe.puddle.material.opacity = Math.min(0.90, pe.baseOp * (0.68 + rain * 0.45));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.42) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 晨雪斜射冰金微尘与哥特拱框
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedLowPolyObjs.length; i++) {
      try {
        maskedLowPolyObjs[i].obj.visible = maskedLowPolyObjs[i].prevVisible;
      } catch (_) {}
    }
    maskedLowPolyObjs.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
