/**
 * js/world3d/layers/requiem_basin/near.js
 * 终章 · 安魂之地（requiem_basin）— 前景框景、中景圣所立面解积木化与安魂冰镜水池层（R2 + R3 + R4 + R7）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染 worldTex 共享贴图、
 * 绝不遮挡 walkBounds 中央视野与 hero/near/props/far 四机位及远谷破冰霞光全景主视野！
 *
 * 核心分层内容：
 *   - R2 前景电影级融雪冰棱与初春新生嫩枝框景（z > walkBounds.maxZ + 0.55 = 3.15，左右角自然探入，下沿低矮石沿花丛）
 *   - R3 中景哥特白石圣拱、低矮大理石碑廊压顶与破损雕柱、素雅银白/天蓝丝绸仪典垂旗（中央 y > 2.25m 全开放让远谷壮阔入画）
 *   - R4 4 处高透银蓝安魂冰镜水池（联动主角脚步与融水涟漪）+ 全场景既有地标与新增器物底部接触阴影贴花彻底去悬浮
 *   - R7 漫谷升腾的暖金/雪瓷白/冰青破冰光尘与融冰水滴微闪（update 热循环零每帧 GC）
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'requiem_basin_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds)
    || (meta && meta.walkBounds)
    || { minX: -18.5, maxX: 18.5, minZ: -2.5, maxZ: 2.6 };
  const fgEdgeZ = walkBounds.maxZ + 0.55; // 3.15

  // 引用共享 PBR 凹凸与粗糙度贴图（严禁放进 tracker.tex()！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpMarble = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const roughMarble = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const bumpWalnut = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const glowDiscTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 明亮通透的雪瓷白石、冰晶、香槟金与早春嫩枝材质（带柔和天光自发光保底，绝不灰暗发黑）
  const snowMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f6ff,
    emissive: new THREE.Color(0x28436c),
    emissiveIntensity: 0.24,
    bumpMap: bumpMarble,
    bumpScale: 0.018,
    roughnessMap: roughMarble,
    roughness: 0.42,
    metalness: 0.06,
  }));

  const ashlarStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdde8f6,
    emissive: new THREE.Color(0x223b62),
    emissiveIntensity: 0.22,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.62,
    metalness: 0.08,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0d27f,
    emissive: new THREE.Color(0x6e5218),
    emissiveIntensity: 0.22,
    roughness: 0.26,
    metalness: 0.86,
  }));

  const frostSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x627a9c,
    emissive: new THREE.Color(0x1e3a5f),
    emissiveIntensity: 0.20,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughness: 0.36,
    metalness: 0.80,
  }));

  const frostBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c535a,
    emissive: new THREE.Color(0x1f2d42),
    emissiveIntensity: 0.22,
    bumpMap: bumpWalnut,
    bumpScale: 0.022,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const springTwigMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f8d72,
    emissive: new THREE.Color(0x1e4030),
    emissiveIntensity: 0.24,
    roughness: 0.66,
    metalness: 0.04,
  }));

  const springBudMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbbf7d0,
    emissive: new THREE.Color(0x34d399),
    emissiveIntensity: 0.30,
    roughness: 0.42,
    metalness: 0.04,
  }));

  const whitePetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fdff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.28,
    roughness: 0.36,
    metalness: 0.04,
  }));

  const meltingIcicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.30,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.82,
  }));

  const dropletMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf0faff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const mirrorGlints = [];
  const fallingDroplets = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

  /* ==========================================================================
   * 【R2】前景电影级融雪冰棱与新生嫩枝框景（z > 3.15，严守外角与下沿，零遮挡 4 机位）
   * ========================================================================== */

  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.052, 1.0, 6));
  icicleGeo.rotateX(Math.PI); // 尖端朝下自然垂挂
  icicleGeo.translate(0, -0.5, 0);

  const budGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  const dropGeo = tracker.geo(new THREE.SphereGeometry(0.036, 7, 6));
  const dropHaloGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.24));

  function addThawingCornerBough({
    rootX,
    rootY,
    rootZ,
    dirSign, // +1 左向内探入；-1 右向内探入
    reach = 2.85,
    seedBase = 101,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    // 主覆霜嫩枝（自画框外上角自然弯垂探入）
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.36, 0.22),
      new THREE.Vector3(dirSign * reach * 0.36, 0.04, 0.05),
      new THREE.Vector3(dirSign * reach * 0.72, -0.26, -0.14),
      new THREE.Vector3(dirSign * reach, -0.52, -0.28),
    ]);
    const mainBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.072, 7, false)),
      frostBarkMat
    );
    pivot.add(mainBranch);

    // 破冰吐芽的初青次级嫩枝
    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.34, 0.02, 0.04),
      new THREE.Vector3(dirSign * reach * 0.64, -0.48, -0.22),
      new THREE.Vector3(dirSign * reach * 0.90, -0.78, -0.34),
    ]);
    const subBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.040, 6, false)),
      springTwigMat
    );
    pivot.add(subBranch);

    // 枝底垂挂的 6 根晶莹半融冰棱 + 融冰滴落水珠微闪
    const icicleCount = 6;
    for (let i = 0; i < icicleCount; i++) {
      const t = 0.22 + (i / (icicleCount - 1)) * 0.74;
      const pt = mainCurve.getPoint(t);
      const icLen = 0.42 + ((i * 37 + seedBase) % 5) * 0.14;
      const ic = new THREE.Mesh(icicleGeo, meltingIcicleMat);
      ic.position.set(pt.x, pt.y - 0.03, pt.z);
      ic.scale.set(0.85 + (i % 2) * 0.24, icLen, 0.85 + (i % 2) * 0.24);
      pivot.add(ic);

      // 每隔一根冰棱垂落一颗周期微闪融冰水滴
      if (i % 2 === 1) {
        const dMesh = new THREE.Mesh(dropGeo, dropletMat);
        dMesh.scale.set(0.85, 1.45, 0.85);
        dMesh.position.set(pt.x, pt.y - icLen - 0.06, pt.z);
        pivot.add(dMesh);

        const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
          map: glowDiscTex,
          color: 0xfff5d6,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const glint = new THREE.Mesh(dropHaloGeo, glintMat);
        glint.position.set(pt.x, pt.y - icLen, pt.z + 0.04);
        pivot.add(glint);

        fallingDroplets.push({
          mesh: dMesh,
          glintMat,
          startX: pt.x,
          startY: pt.y - icLen - 0.04,
          startZ: pt.z,
          phase: (seedBase * 0.19 + i * 0.71) % 1.0,
          speed: 0.34 + (i % 3) * 0.08,
        });
      }
    }

    // 破冰抽芽的初青新芽与洁白冬花小蕾（点缀嫩枝末端）
    for (let b = 0; b < 7; b++) {
      const t = 0.28 + (b / 6) * 0.68;
      const pt = b % 2 === 0 ? mainCurve.getPoint(t) : subCurve.getPoint(t);
      const isFlower = b % 3 === 0;
      const bud = new THREE.Mesh(budGeo, isFlower ? whitePetalMat : springBudMat);
      bud.position.set(pt.x + dirSign * 0.06, pt.y + 0.09, pt.z + (b % 2 === 0 ? 0.06 : -0.05));
      bud.scale.set(0.9, 1.45, 0.75);
      bud.rotation.set(0.2, b * 0.9, -dirSign * 0.45);
      pivot.add(bud);
    }

    // 多层手绘雪白冬花簇（frostBloom 纯白雪晶色调）+ 垂挂初青新芽嫩藤
    const whiteCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 2.25,
      height: 1.38,
      depth: 1.28,
      layers: 8,
      color: 0xf6fbff,
      swayAmp: 0.052,
      seed: seedBase + 1,
      withShadow: false,
    });
    whiteCanopy.position.set(dirSign * reach * 0.76, -0.18, -0.16);
    pivot.add(whiteCanopy);
    foliageAnimators.push(whiteCanopy);

    const springVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.32,
      height: 1.62,
      depth: 0.42,
      layers: 5,
      color: 0xcffce0,
      swayAmp: 0.062,
      seed: seedBase + 2,
      withShadow: false,
    });
    springVine.position.set(dirSign * reach * 0.86, -0.22, -0.26);
    pivot.add(springVine);
    foliageAnimators.push(springVine);

    const frostVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'frostBloom',
      width: 1.12,
      height: 1.42,
      depth: 0.36,
      layers: 4,
      color: 0xf4fbff,
      swayAmp: 0.058,
      seed: seedBase + 3,
      withShadow: false,
    });
    frostVine.position.set(dirSign * reach * 0.50, -0.42, -0.30);
    pivot.add(frostVine);
    foliageAnimators.push(frostVine);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上/右上角融雪冰棱与早春嫩枝框景（z = 5.65，严格位于 |x| >= 4.95，零遮挡 4 机位！）
  addThawingCornerBough({ rootX: -7.85, rootY: 6.22, rootZ: fgEdgeZ + 2.50, dirSign: 1, reach: 2.85, seedBase: 101 });
  addThawingCornerBough({ rootX: 7.85, rootY: 6.22, rootZ: fgEdgeZ + 2.50, dirSign: -1, reach: 2.85, seedBase: 201 });

  // 东西两端漫游延续角枝（行至矿道或老霁铁剑时保持电影级前景框景）
  addThawingCornerBough({ rootX: -19.6, rootY: 5.95, rootZ: fgEdgeZ + 2.05, dirSign: 1, reach: 2.65, seedBase: 301 });
  addThawingCornerBough({ rootX: 19.6, rootY: 5.95, rootZ: fgEdgeZ + 2.05, dirSign: -1, reach: 2.65, seedBase: 401 });

  // 下沿低矮融雪白石沿与霜白早春花丛（z ∈ [3.55, 4.75]，总高 <= 0.65m 吃足移轴景深虚化，绝不挡视线）
  const curbBodyGeo = tracker.geo(new THREE.BoxGeometry(2.15, 0.28, 0.54));
  const curbCapGeo = tracker.geo(new THREE.BoxGeometry(2.28, 0.09, 0.64));
  const fgCurbSpots = [
    { x: -8.65, z: fgEdgeZ + 0.72, ry: 0.14 },
    { x: -1.15, z: fgEdgeZ + 0.96, ry: -0.06 },
    { x: 7.55, z: fgEdgeZ + 0.88, ry: -0.12 },
    { x: 15.65, z: fgEdgeZ + 0.68, ry: 0.16 },
  ];
  for (let i = 0; i < fgCurbSpots.length; i++) {
    const cs = fgCurbSpots[i];
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);
    cg.rotation.y = cs.ry;

    const body = new THREE.Mesh(curbBodyGeo, ashlarStoneMat);
    body.position.y = 0.14;
    body.receiveShadow = true;
    const cap = new THREE.Mesh(curbCapGeo, snowMarbleMat);
    cap.position.y = 0.30;
    cap.receiveShadow = true;

    // 石沿上斜伏的两片融冰晶缘
    const iceLip = new THREE.Mesh(icicleGeo, meltingIcicleMat);
    iceLip.position.set(0.65, 0.29, 0.24);
    iceLip.rotation.z = 0.32;
    iceLip.scale.set(0.9, 0.34, 0.9);

    cg.add(
      body,
      cap,
      iceLip,
      H.createContactShadowDecal(tracker, { w: 2.55, d: 0.92, opacity: 0.38, shape: 'rect' })
    );
    group.add(cg);
  }

  // 下沿霜白冬花与嫩绿早春新芽丛（低矮贴地，柔和衔接前景浮冰台）
  const fgBloomSpots = [
    { x: -6.65, z: fgEdgeZ + 1.05, style: 'frostBloom', color: 0xf8fdff, w: 1.38, h: 0.56, seed: 511 },
    { x: -5.75, z: fgEdgeZ + 0.88, style: 'ivy', color: 0xcffce0, w: 0.92, h: 0.44, seed: 512 },
    { x: -1.65, z: fgEdgeZ + 1.15, style: 'frostBloom', color: 0xf4fbff, w: 1.18, h: 0.50, seed: 513 },
    { x: 5.55, z: fgEdgeZ + 1.08, style: 'frostBloom', color: 0xf8fdff, w: 1.36, h: 0.56, seed: 514 },
    { x: 6.42, z: fgEdgeZ + 0.90, style: 'ivy', color: 0xd1fae5, w: 0.96, h: 0.44, seed: 515 },
    { x: 14.35, z: fgEdgeZ + 0.86, style: 'frostBloom', color: 0xf6fbff, w: 1.24, h: 0.52, seed: 516 },
  ];
  for (let i = 0; i < fgBloomSpots.length; i++) {
    const fb = fgBloomSpots[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: fb.style,
      width: fb.w,
      height: fb.h,
      depth: 0.84,
      layers: 6,
      color: fb.color,
      swayAmp: 0.036,
      seed: fb.seed,
      withShadow: false,
    });
    cluster.position.set(fb.x, -0.02, fb.z);
    group.add(cluster);
    foliageAnimators.push(cluster);
  }

  /* ==========================================================================
   * 【R3】中景安魂石碑、环池石沿与圣所遗柱立面解积木化
   * 重点：中央雪谷主视野（x ∈ [-4.5, +6.5], y > 2.25m）100% 开放，
   * 绝不挡死远谷破冰霞光全景；左右两翼设优雅通透雪瓷白石哥特圣拱与垂旗！
   * ========================================================================== */

  // 1. 两侧通透雪瓷白石哥特圣拱（无实心堵墙，透过尖拱框出远处雪峰与霞光！）
  const sanctuaryArches = [
    // (a) 左翼风神星仪台后方：雪瓷哥特圣所尖拱门廊（透空无遮挡，托举风神星仪）
    {
      x: -6.2, y: 0.0, z: -4.55, ry: 0.04,
      plinthW: 4.15, plinthD: 1.15,
      opts: {
        width: 3.10, height: 4.85, frameWidth: 0.28, depth: 0.42,
        springRatio: 0.62, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0xecf4ff, accentColor: 0xefd07c, withShadow: true,
      },
    },
    // (b) 右翼老霁断晶柱后方：风蚀安魂白石哥特遗拱
    {
      x: 14.55, y: 0.0, z: -3.45, ry: -0.18,
      plinthW: 3.50, plinthD: 1.05,
      opts: {
        width: 2.55, height: 4.25, frameWidth: 0.24, depth: 0.36,
        springRatio: 0.60, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0xe8f2fc, accentColor: 0xecc974, withShadow: true,
      },
    },
    // (c) 最左侧东矿道坑口外围：霜石哥特入口拱领（精修矿口木架边界）
    {
      x: -17.32, y: 0.0, z: -0.92, ry: 0.32,
      plinthW: 4.10, plinthD: 0.95,
      opts: {
        width: 3.25, height: 3.92, frameWidth: 0.26, depth: 0.34,
        springRatio: 0.66, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0xd9e6f6, accentColor: 0xe2c374, withShadow: false,
      },
    },
  ];

  for (let i = 0; i < sanctuaryArches.length; i++) {
    const sa = sanctuaryArches[i];
    const ag = new THREE.Group();
    ag.position.set(sa.x, sa.y, sa.z);
    if (sa.ry) ag.rotation.y = sa.ry;

    // 阶梯状 PBR 大理石线脚压顶基座
    const stepLow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sa.plinthW + 0.34, 0.16, sa.plinthD + 0.26)),
      ashlarStoneMat
    );
    stepLow.position.y = 0.08;
    stepLow.receiveShadow = true;

    const stepTop = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sa.plinthW, 0.14, sa.plinthD)),
      snowMarbleMat
    );
    stepTop.position.y = 0.22;
    stepTop.receiveShadow = true;

    const archObj = H.createExtrudedGothicArch(tracker, sa.opts);
    archObj.position.y = 0.24;
    if (archObj.stoneMat) {
      archObj.stoneMat.emissive = new THREE.Color(0x263f66);
      archObj.stoneMat.emissiveIntensity = 0.24;
    }
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);

    ag.add(
      stepLow,
      stepTop,
      archObj,
      H.createContactShadowDecal(tracker, { w: sa.plinthW + 0.9, d: sa.plinthD + 0.9, opacity: 0.42, shape: 'rect' })
    );
    group.add(ag);
  }

  // 2. 中央圣所低矮精雕大理石矮栏压顶与风蚀柱廊遗柱（高度严格 <= 2.15m，绝不挡中央雪谷霞光！）
  const flutedColProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.30, 0.14),
    new THREE.Vector2(0.22, 0.26),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.165, 1.48),
    new THREE.Vector2(0.22, 1.58),
    new THREE.Vector2(0.26, 1.68),
    new THREE.Vector2(0.18, 1.72),
    new THREE.Vector2(0.002, 1.74),
  ];
  const flutedColGeo = tracker.geo(new THREE.LatheGeometry(flutedColProfile, 12));
  const colGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.205, 0.018, 8, 18));

  const ruinedColonnade = [
    { x: -3.25, z: -4.95, hScale: 1.18, hasCapRing: true },
    { x: 1.55, z: -5.15, hScale: 0.92, hasCapRing: true },
    { x: 4.95, z: -4.85, hScale: 1.15, hasCapRing: true },
    { x: 6.45, z: -4.35, hScale: 0.84, hasCapRing: false },
  ];

  // 连接遗柱的低矮台阶石沿（高 0.48m，优雅勾勒安魂圣所弧形后沿）
  const lowWallSegs = [
    { x: -0.85, z: -5.12, w: 4.55, ry: -0.04 },
    { x: 3.25, z: -5.02, w: 3.30, ry: 0.09 },
  ];
  for (let i = 0; i < lowWallSegs.length; i++) {
    const ws = lowWallSegs[i];
    const wg = new THREE.Group();
    wg.position.set(ws.x, 0, ws.z);
    wg.rotation.y = ws.ry;

    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ws.w, 0.38, 0.56)), ashlarStoneMat);
    base.position.y = 0.19;
    base.receiveShadow = true;
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ws.w + 0.18, 0.12, 0.70)), snowMarbleMat);
    coping.position.y = 0.44;
    coping.receiveShadow = true;
    const goldInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ws.w - 0.14, 0.032, 0.58)), champagneGoldMat);
    goldInlay.position.y = 0.36;

    wg.add(
      base,
      coping,
      goldInlay,
      H.createContactShadowDecal(tracker, { w: ws.w + 0.65, d: 1.18, opacity: 0.38, shape: 'rect' })
    );
    group.add(wg);
  }

  for (let i = 0; i < ruinedColonnade.length; i++) {
    const rc = ruinedColonnade[i];
    const pg = new THREE.Group();
    pg.position.set(rc.x, 0, rc.z);

    const col = new THREE.Mesh(flutedColGeo, snowMarbleMat);
    col.scale.set(1, rc.hScale, 1);
    col.castShadow = true;
    col.receiveShadow = true;
    pg.add(col);

    if (rc.hasCapRing) {
      const ring = new THREE.Mesh(colGoldRingGeo, champagneGoldMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 1.56 * rc.hScale;
      pg.add(ring);

      const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), meltingIcicleMat);
      finial.scale.set(0.85, 1.55, 0.85);
      finial.position.y = 1.88 * rc.hScale;
      pg.add(finial);
    }

    pg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.40 }));
    group.add(pg);
  }

  // 3. 赫兰守军残垣顶部 PBR 白石压顶线脚与精雕角柱（解积木化，不触碰铁盾/弩架/引火盆）
  const ruinCopings = [
    { x: -11.2, y: 1.52, z: -2.35, w: 2.46, d: 0.68, ry: 0.08 },
    { x: -8.95, y: 1.18, z: -2.50, w: 2.06, d: 0.64, ry: -0.14 },
    { x: -7.70, y: 0.86, z: -2.25, w: 1.24, d: 0.60, ry: 0.22 },
  ];
  for (let i = 0; i < ruinCopings.length; i++) {
    const c = ruinCopings[i];
    const slab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(c.w, 0.11, c.d)), snowMarbleMat);
    slab.position.set(c.x, c.y, c.z);
    slab.rotation.y = c.ry;
    slab.receiveShadow = true;
    group.add(slab);
  }

  // 4. 素雅银白与浅天蓝丝绸安魂仪典垂旗（H.createDrapedFabricBanner，柔和微风轻摆）
  const bannerSpecs = [
    // 左翼风神圣拱双侧银白/浅天蓝安魂仪典垂旗
    { x: -7.95, y: 3.65, z: -4.25, ry: 0.12, w: 0.72, h: 2.18, p: '#dcecff', a: '#e8c876', emblem: 'crystal' },
    { x: -4.45, y: 3.65, z: -4.25, ry: -0.08, w: 0.72, h: 2.18, p: '#93c5fd', a: '#f0d484', emblem: 'crystal' },
    // 中央低矮纪念柱廊间一对低垂素雅丝绸仪式旗（顶部 y = 1.98，绝不遮挡远谷）
    { x: -3.25, y: 1.96, z: -4.68, ry: 0.06, w: 0.52, h: 1.48, p: '#e8f3ff', a: '#e8c876', emblem: 'fleur' },
    { x: 4.95, y: 1.92, z: -4.58, ry: -0.10, w: 0.52, h: 1.48, p: '#bfdbfe', a: '#f0d484', emblem: 'crystal' },
    // 赫兰残垣西侧独立寒铁旗杆垂旗（纪念守军）
    { x: -12.35, y: 3.25, z: -2.25, ry: 0.24, w: 0.64, h: 1.88, p: '#7db4f0', a: '#f3d88c', emblem: 'crest', withPole: true },
    // 右翼老霁圣拱侧翼素白仪典垂旗
    { x: 15.95, y: 3.12, z: -3.12, ry: -0.22, w: 0.64, h: 1.86, p: '#e4f0ff', a: '#e8c876', emblem: 'crystal' },
  ];

  const poleGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.044, 3.55, 8));
  const poleBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.18, 0.24, 8));
  const poleTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.082, 0));

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    if (bs.withPole) {
      const pg = new THREE.Group();
      pg.position.set(bs.x, 0, bs.z);
      const pole = new THREE.Mesh(poleGeo, frostSteelMat);
      pole.position.y = 1.78;
      const base = new THREE.Mesh(poleBaseGeo, snowMarbleMat);
      base.position.y = 0.12;
      const tip = new THREE.Mesh(poleTipGeo, champagneGoldMat);
      tip.position.y = 3.62;
      pg.add(pole, base, tip, H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.36 }));
      group.add(pg);
    }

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
    banner.position.set(bs.x, bs.y, bs.withPole ? bs.z + 0.12 : bs.z);
    if (bs.ry) banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 0.92 });
  }

  /* ==========================================================================
   * 【R4】静谧安魂冰镜水池（4 处，高透银蓝倒影+细密水纹+脚步涟漪）与全场景接触阴影
   * ========================================================================== */

  const poolRimStoneGeo = tracker.geo(new THREE.DodecahedronGeometry(0.18, 0));
  const poolGlintGeo = tracker.geo(new THREE.CircleGeometry(1.0, 24));
  poolGlintGeo.rotateX(-Math.PI * 0.5);

  const mirrorPoolSpecs = [
    // ① 中央安魂圣池（位于诺曼底裂口与索尔希里奥多之间，hero / near / props 三机位核心镜面！）
    { x: 1.85, z: 0.72, rx: 2.02, rz: 1.06, col: 0xbce3ff, baseOp: 0.82, alwaysRipple: true, seed: 109 },
    // ② 西侧初晴天光反射池（位于默认出生点与风神圣拱前，映照白石画碑与雪峰）
    { x: -4.65, z: -0.55, rx: 1.65, rz: 0.88, col: 0xb4dcfb, baseOp: 0.78, alwaysRipple: true, seed: 211 },
    // ③ 圣剑融雪镜池（索尔希里奥多东南侧，承接白金剑光倒影）
    { x: 7.45, z: 1.12, rx: 1.72, rz: 0.90, col: 0xc8e7ff, baseOp: 0.80, alwaysRipple: true, seed: 317 },
    // ④ 东侧追忆静池（老霁崩口铁剑与古龙冰丘之间）
    { x: 12.15, z: -0.35, rx: 1.60, rz: 0.86, col: 0xb2d8f8, baseOp: 0.76, alwaysRipple: false, seed: 421 },
  ];

  for (let i = 0; i < mirrorPoolSpecs.length; i++) {
    const mp = mirrorPoolSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: mp.rx,
      radiusZ: mp.rz,
      color: mp.col,
      opacity: mp.baseOp,
      seed: mp.seed,
      ripples: true,
      alwaysRipple: mp.alwaysRipple,
      y: 0.034, // 精确高于 leyWeb (0.028)，零 Z-fighting
    });
    puddle.position.set(mp.x, 0, mp.z);
    group.add(puddle);

    // 池面柔和银蓝/暖金天光倒影泛光贴片（确保暗景下水镜依然晶莹通透）
    const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: i === 0 || i === 2 ? 0xfff3d4 : 0xdbf0ff,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glintMesh = new THREE.Mesh(poolGlintGeo, glintMat);
    glintMesh.scale.set(mp.rx * 0.92, 1, mp.rz * 0.86);
    glintMesh.position.set(mp.x, 0.039, mp.z);
    group.add(glintMesh);
    mirrorGlints.push({ mat: glintMat, phase: i * 1.6, baseOp: i === 0 ? 0.28 : 0.22 });

    // 水池北缘半环状低矮白石与融冰晶石镶边（不阻走路、不挡镜面）
    const rimCount = 7;
    for (let k = 0; k < rimCount; k++) {
      const ang = Math.PI * 1.12 + (k / (rimCount - 1)) * Math.PI * 0.76;
      const sx = mp.x + Math.cos(ang) * (mp.rx * 1.02);
      const sz = mp.z + Math.sin(ang) * (mp.rz * 1.02);
      const stone = new THREE.Mesh(poolRimStoneGeo, k % 2 === 0 ? snowMarbleMat : meltingIcicleMat);
      stone.position.set(sx, 0.055, sz);
      stone.scale.set(1.15 + (k % 3) * 0.22, 0.42, 0.85 + (k % 2) * 0.24);
      stone.rotation.set(0.12, ang, (k - 3) * 0.08);
      group.add(stone);
    }

    puddleEntries.push({
      puddle,
      x: mp.x,
      z: mp.z,
      rx: mp.rx,
      rz: mp.rz,
      baseOp: mp.baseOp,
      lastStepRipple: -10,
    });
  }

  // 全场景既有纪念石碑、冰晶柱、圣剑基座、古龙冰丘、残垣弩阵、矿口与前景浮冰接触阴影贴花（彻底去悬浮）
  function addShadow(x, z, w, d, opacity, shape = 'oval', y = 0.012) {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0d182b,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // (a) 核心地标底部接触阴影
  addShadow(-2.15, -2.15, 2.25, 1.55, 0.44, 'oval'); // 诺曼底半覆冰披风与铁盔丘
  addShadow(4.8, -1.1, 5.10, 4.40, 0.42, 'oval');    // 索尔希里奥多圣剑结晶雪台
  addShadow(9.2, -5.2, 8.80, 6.60, 0.44, 'oval');    // 古龙叙拉古蜕壳冰丘
  addShadow(-6.2, -3.7, 3.85, 2.95, 0.44, 'rect');   // 风神古碑星仪台阶
  addShadow(14.2, -1.1, 2.35, 1.95, 0.40, 'oval');   // 老霁崩口铁剑雪堆
  addShadow(14.95, -1.55, 1.55, 1.55, 0.42, 'oval'); // 右侧断晶柱
  // (b) 赫兰守军残垣、重盾、弩架与引火盆
  addShadow(-10.1, -2.35, 6.20, 1.85, 0.44, 'rect');
  addShadow(-9.65, -0.72, 1.38, 1.38, 0.44, 'oval'); // 火油引火盆
  addShadow(-10.65, -1.90, 1.25, 1.85, 0.38, 'rect'); // 左弩架
  addShadow(-8.52, -1.90, 1.25, 1.85, 0.38, 'rect');  // 右弩架
  // (c) 最左侧矿道木拱立柱
  addShadow(-18.85, -1.10, 1.25, 2.15, 0.44, 'rect');
  addShadow(-16.15, -1.85, 1.25, 2.15, 0.44, 'rect');
  // (d) 既有 6 组前景浮冰台
  [
    [-19.2, 3.6, 3.8, 2.5],
    [-13.5, 4.1, 3.1, 2.1],
    [-4.8, 4.3, 3.2, 2.0],
    [3.2, 4.4, 3.1, 2.0],
    [12.4, 4.1, 3.4, 2.2],
    [19.0, 3.5, 3.8, 2.5],
  ].forEach(([fx, fz, fw, fd]) => addShadow(fx, fz, fw, fd, 0.38, 'oval'));

  /* ==========================================================================
   * 【R7】漫谷飘散的暖金破冰光尘与冰青晨雾粒子（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustSpecs = [
    // 中央安魂冰镜水池与诺曼底裂口上空：暖金破冰光尘主光区
    {
      x: 1.2, y: 2.95, z: -0.65, rz: -0.14,
      opts: {
        count: 96, width: 10.6, height: 5.4, depth: 5.2,
        colors: [0xfde68a, 0xfff8e1, 0xf8fbff, 0xbae6fd],
        size: 22, opacity: 0.78, speed: 0.30, seed: 911,
      },
    },
    // 西侧风神圣拱与初晴镜池：银蓝晨光微尘
    {
      x: -5.8, y: 3.10, z: -1.85, rz: -0.18,
      opts: {
        count: 64, width: 7.4, height: 5.0, depth: 4.4,
        colors: [0xbae6fd, 0xf8fbff, 0xfde68a, 0x93c5fd],
        size: 20, opacity: 0.72, speed: 0.28, seed: 912,
      },
    },
    // 东侧索尔希里奥多圣剑与古龙融冰区：白金暖曦光尘
    {
      x: 8.2, y: 3.25, z: -1.45, rz: 0.14,
      opts: {
        count: 76, width: 9.2, height: 5.4, depth: 4.8,
        colors: [0xfde68a, 0xfffbeb, 0xbae6fd, 0xe0f2fe],
        size: 22, opacity: 0.76, speed: 0.32, seed: 913,
      },
    },
  ];

  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, ds.opts);
    dm.position.set(ds.x, ds.y, ds.z);
    if (ds.rz) dm.rotation.z = ds.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 动态实时更新循环 update(dt, elapsed, env)（零每帧对象分配）与完整释放
   * ========================================================================== */
  const cPoolDay = new THREE.Color(0xc8e7ff);
  const cPoolDusk = new THREE.Color(0xf8dcb8);
  const cPoolNight = new THREE.Color(0x96ccf8);
  const tmpPoolCol = new THREE.Color();

  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const sun = safeEnv.sunFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 融雪冰棱与早春嫩枝微风轻摆 + 融冰滴落水珠微闪
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.026;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.05 + wind * 1.15) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.78 + bs.seed) * boughAmp * 0.4;
    }

    for (let i = 0; i < fallingDroplets.length; i++) {
      const fd = fallingDroplets[i];
      const cyc = (elapsed * fd.speed + fd.phase) % 1.0;
      if (cyc < 0.38) {
        // 冰尖凝结水珠蓄光微颤
        const swell = cyc / 0.38;
        fd.mesh.position.set(fd.startX, fd.startY - swell * 0.05, fd.startZ);
        fd.mesh.scale.set(0.55 + swell * 0.55, 0.75 + swell * 0.95, 0.55 + swell * 0.55);
        fd.glintMat.opacity = 0.22 + swell * 0.52;
      } else {
        // 轻盈滴落微闪
        const fall = (cyc - 0.38) / 0.62;
        fd.mesh.position.set(fd.startX, fd.startY - 0.05 - fall * fall * 2.15, fd.startZ);
        const fade = Math.max(0.01, 1.0 - fall);
        fd.mesh.scale.set(0.75 * fade, 1.65 * fade, 0.75 * fade);
        fd.glintMat.opacity = 0.14 * fade;
      }
    }

    // 2. 素雅银白/天蓝安魂仪典垂旗随风舒展
    const bannerStrength = 0.42 + wind * 1.35;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 3. 4 处静谧安魂冰镜水池：明亮银蓝倒影保底 + 脚步静谧涟漪 + 镜面天光微漾
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    tmpPoolCol.copy(cPoolDay);
    if (dusk > 0.01) tmpPoolCol.lerp(cPoolDusk, dusk * 0.42);
    if (night > 0.01) tmpPoolCol.lerp(cPoolNight, night * 0.55);

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        // 覆盖为更清澈明亮的银蓝冰镜色调，避免夜雪下发暗
        pe.puddle.material.color.copy(tmpPoolCol);
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.86 + rain * 0.22 + sun * 0.10));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.44) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 1.05) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    for (let i = 0; i < mirrorGlints.length; i++) {
      const mg = mirrorGlints[i];
      mg.mat.opacity = Math.min(
        0.52,
        mg.baseOp * (0.85 + 0.18 * Math.sin(elapsed * 1.4 + mg.phase) + sun * 0.22 + dusk * 0.18 + lightning * 0.45)
      );
    }

    // 4. 破冰光尘粒子与哥特拱光感同步
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    mirrorGlints.length = 0;
    fallingDroplets.length = 0;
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
