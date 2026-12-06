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
   * 【R2】前景电影级高山雾凇雪松垂枝与车床冰棱框景（z > 3.15，严守外角，零薄荷绿积木芽、零挡车石！）
   * ========================================================================== */

  // 12 段车床旋削自然融冰冰棱（上粗下尖带天然水波冰环，告别 6 边圆锥）
  const icicleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, -0.02),
    new THREE.Vector2(0.048, -0.14),
    new THREE.Vector2(0.052, -0.26),
    new THREE.Vector2(0.036, -0.44),
    new THREE.Vector2(0.039, -0.56),
    new THREE.Vector2(0.022, -0.78),
    new THREE.Vector2(0.009, -0.94),
    new THREE.Vector2(0.002, -1.0),
  ];
  const icicleGeo = tracker.geo(new THREE.LatheGeometry(icicleProfile, 12));
  const dropGeo = tracker.geo(new THREE.SphereGeometry(0.032, 8, 6));
  const dropHaloGeo = tracker.geo(new THREE.PlaneGeometry(0.22, 0.22));

  function createTaperedBranchGeo(curve, segs, rStart, rEnd) {
    const radialSegs = 8;
    const frames = curve.computeFrenetFrames(segs, false);
    const positions = [];
    const uvs = [];
    const indices = [];
    const p = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      curve.getPointAt(t, p);
      const rad = rStart + (rEnd - rStart) * Math.pow(t, 0.85);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      for (let j = 0; j <= radialSegs; j++) {
        const a = (j / radialSegs) * Math.PI * 2;
        v.copy(p).addScaledVector(N, Math.cos(a) * rad).addScaledVector(B, Math.sin(a) * rad);
        positions.push(v.x, v.y, v.z);
        uvs.push(j / radialSegs, t);
      }
    }
    const stride = radialSegs + 1;
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function addThawingCornerBough({
    rootX,
    rootY,
    rootZ,
    dirSign, // +1 左向内探入；-1 右向内探入
    reach = 2.55,
    seedBase = 101,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    // 渐变收细的苍劲覆霜雪松主枝
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.34, 0.22),
      new THREE.Vector3(dirSign * reach * 0.36, 0.06, 0.06),
      new THREE.Vector3(dirSign * reach * 0.72, -0.22, -0.14),
      new THREE.Vector3(dirSign * reach, -0.44, -0.26),
    ]);
    const mainBranch = new THREE.Mesh(
      createTaperedBranchGeo(mainCurve, 14, 0.092, 0.022),
      frostBarkMat
    );
    pivot.add(mainBranch);

    // 渐变收细次级覆雪松杈
    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.34, 0.04, 0.04),
      new THREE.Vector3(dirSign * reach * 0.64, -0.38, -0.20),
      new THREE.Vector3(dirSign * reach * 0.88, -0.62, -0.32),
    ]);
    const subBranch = new THREE.Mesh(
      createTaperedBranchGeo(subCurve, 10, 0.048, 0.014),
      frostBarkMat
    );
    pivot.add(subBranch);

    // 枝底垂挂的 5 根车床精雕晶莹融冰冰棱 + 滴落微闪水珠
    const icicleCount = 5;
    for (let i = 0; i < icicleCount; i++) {
      const t = 0.24 + (i / (icicleCount - 1)) * 0.70;
      const pt = mainCurve.getPoint(t);
      const icLen = 0.38 + ((i * 37 + seedBase) % 5) * 0.13;
      const ic = new THREE.Mesh(icicleGeo, meltingIcicleMat);
      ic.position.set(pt.x, pt.y - 0.02, pt.z);
      ic.scale.set(0.85 + (i % 2) * 0.22, icLen, 0.85 + (i % 2) * 0.22);
      pivot.add(ic);

      if (i % 2 === 1) {
        const dMesh = new THREE.Mesh(dropGeo, dropletMat);
        dMesh.scale.set(0.82, 1.42, 0.82);
        dMesh.position.set(pt.x, pt.y - icLen - 0.05, pt.z);
        pivot.add(dMesh);

        const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
          map: glowDiscTex,
          color: 0xe6f4ff,
          transparent: true,
          opacity: 0.42,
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
          speed: 0.32 + (i % 3) * 0.08,
        });
      }
    }

    // 统一雾凇银白与冷青高山雪松针叶簇（彻底删除薄荷绿八面体玩具芽与热带常春藤！）
    const silverPineCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 2.15,
      height: 1.24,
      depth: 1.18,
      layers: 8,
      color: 0xf0f8ff,
      swayAmp: 0.046,
      seed: seedBase + 1,
      withShadow: false,
    });
    silverPineCanopy.position.set(dirSign * reach * 0.70, -0.14, -0.14);
    pivot.add(silverPineCanopy);
    foliageAnimators.push(silverPineCanopy);

    const alpineFrostBough = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 1.48,
      height: 0.92,
      depth: 0.86,
      layers: 6,
      color: 0xc2def7,
      swayAmp: 0.050,
      seed: seedBase + 3,
      withShadow: false,
    });
    alpineFrostBough.position.set(dirSign * reach * 0.44, -0.28, -0.24);
    pivot.add(alpineFrostBough);
    foliageAnimators.push(alpineFrostBough);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上/右上角高山雾凇雪松与车床冰棱框景（外移抬高，绝不侵入中央视线）
  addThawingCornerBough({ rootX: -8.35, rootY: 6.38, rootZ: fgEdgeZ + 2.55, dirSign: 1, reach: 2.55, seedBase: 101 });
  addThawingCornerBough({ rootX: 8.35, rootY: 6.38, rootZ: fgEdgeZ + 2.55, dirSign: -1, reach: 2.55, seedBase: 201 });

  // 东西两端漫游延续角枝
  addThawingCornerBough({ rootX: -19.8, rootY: 6.10, rootZ: fgEdgeZ + 2.10, dirSign: 1, reach: 2.45, seedBase: 301 });
  addThawingCornerBough({ rootX: 19.8, rootY: 6.10, rootZ: fgEdgeZ + 2.10, dirSign: -1, reach: 2.45, seedBase: 401 });

  // 前景外翼雪岩旁低调霜白高山冬花簇（已彻底删除水泥挡车石 fgCurbSpots 与违和薄荷绿灌木！）
  const fgBloomSpots = [
    { x: -13.65, z: fgEdgeZ + 1.05, style: 'frostBloom', color: 0xf4faff, w: 1.18, h: 0.44, seed: 511 },
    { x: -7.45,  z: fgEdgeZ + 1.12, style: 'frostBloom', color: 0xeef7ff, w: 1.05, h: 0.40, seed: 512 },
    { x: 7.35,   z: fgEdgeZ + 1.10, style: 'frostBloom', color: 0xf4faff, w: 1.12, h: 0.42, seed: 514 },
    { x: 13.75,  z: fgEdgeZ + 0.96, style: 'frostBloom', color: 0xecf6ff, w: 1.16, h: 0.44, seed: 516 },
  ];
  for (let i = 0; i < fgBloomSpots.length; i++) {
    const fb = fgBloomSpots[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: fb.style,
      width: fb.w,
      height: fb.h,
      depth: 0.76,
      layers: 5,
      color: fb.color,
      swayAmp: 0.032,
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
    { x: -3.55, z: -5.45, hScale: 1.08, hasCapRing: true },
    { x: 1.85,  z: -5.65, hScale: 0.86, hasCapRing: true },
    { x: 5.25,  z: -5.25, hScale: 1.04, hasCapRing: true },
  ];

  // 有机风化断续错缝低矮残石栏（替代笔直方盒条 lowWallSegs，自然断缺让远湖透入！）
  const makeMasonryStoneGeo = (bw, bh, bd) => {
    const sh = new THREE.Shape();
    sh.moveTo(-bw * 0.5, -bh * 0.5);
    sh.lineTo(bw * 0.5, -bh * 0.5);
    sh.lineTo(bw * 0.5, bh * 0.5);
    sh.lineTo(-bw * 0.5, bh * 0.5);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.08, bd - 0.04),
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 1,
    }));
    g.translate(0, 0, -(bd - 0.04) * 0.5);
    return g;
  };
  const parapetBlockGeo = makeMasonryStoneGeo(0.68, 0.26, 0.50);
  const parapetCapGeo = makeMasonryStoneGeo(0.76, 0.11, 0.58);

  const organicParapetArcs = [
    { startX: -3.15, endX: -1.10, zBase: -5.45, curveZ: -0.22, seed: 11 },
    { startX: 0.35,  endX: 1.65,  zBase: -5.58, curveZ: -0.14, seed: 29 },
    { startX: 2.85,  endX: 4.85,  zBase: -5.32, curveZ: 0.18,  seed: 47 },
  ];
  for (let a = 0; a < organicParapetArcs.length; a++) {
    const seg = organicParapetArcs[a];
    const span = seg.endX - seg.startX;
    const count = Math.max(2, Math.round(span / 0.72));
    for (let k = 0; k < count; k++) {
      const t = count === 1 ? 0.5 : k / (count - 1);
      const bx = seg.startX + t * span;
      const bz = seg.zBase + Math.sin(t * Math.PI) * seg.curveZ;
      const yaw = (t - 0.5) * -0.18 + ((k * 7 + seg.seed) % 5 - 2) * 0.024;
      const tiltZ = ((k * 3 + seg.seed) % 5 - 2) * 0.018;

      const bLow = new THREE.Mesh(parapetBlockGeo, ashlarStoneMat);
      bLow.position.set(bx, 0.13, bz);
      bLow.rotation.set(0.015, yaw, tiltZ);
      bLow.receiveShadow = true;
      group.add(bLow);

      // 第二层交错残石与自然缺失压顶（打破直尺轮廓）
      if ((k + seg.seed) % 3 !== 0) {
        const bMid = new THREE.Mesh(parapetBlockGeo, (k % 2 === 0) ? snowMarbleMat : ashlarStoneMat);
        bMid.position.set(bx + 0.06, 0.37, bz - 0.02);
        bMid.rotation.set(-0.015, yaw + 0.04, -tiltZ * 0.8);
        bMid.scale.set(0.92, 0.86, 0.96);
        bMid.receiveShadow = true;
        group.add(bMid);

        if ((k + seg.seed) % 2 === 0) {
          const cap = new THREE.Mesh(parapetCapGeo, snowMarbleMat);
          cap.position.set(bx + 0.05, 0.52, bz - 0.01);
          cap.rotation.set(0.02, yaw + 0.02, tiltZ * 1.1);
          cap.receiveShadow = true;
          group.add(cap);
        }
      }
    }
    const midX = (seg.startX + seg.endX) * 0.5;
    const shDecal = H.createContactShadowDecal(tracker, { w: span + 0.75, d: 1.05, opacity: 0.34, shape: 'rect' });
    shDecal.position.set(midX, 0.012, seg.zBase);
    group.add(shDecal);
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
    }

    pg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.38 }));
    group.add(pg);
  }

  // 4. 外翼素雅银白与浅天蓝丝绸安魂仪典垂旗（彻底删除中景撞模的 4 面内侧垂旗！）
  const bannerSpecs = [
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

  const poolGlintGeo = tracker.geo(new THREE.CircleGeometry(1.0, 24));
  poolGlintGeo.rotateX(-Math.PI * 0.5);

  // 自然羽化融雪薄冰岸线着色器（彻底删除白色曼妥思圆石 poolRimStoneGeo！）
  const poolCrustPlaneGeo = tracker.geo(new THREE.PlaneGeometry(2.6, 2.6, 1, 1));
  poolCrustPlaneGeo.rotateX(-Math.PI * 0.5);

  function createSnowCrustRimMesh(seed) {
    const crustMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      uniforms: {
        uSeed: { value: seed * 0.37 },
        uCrustCol: { value: new THREE.Color(0xe6f3ff) },
        uIceCol: { value: new THREE.Color(0xaed8fb) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uSeed;
        uniform vec3 uCrustCol;
        uniform vec3 uIceCol;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.4;
          float ang = atan(p.y, p.x);
          float organic = 1.0 + 0.14 * cos(2.0 * ang + uSeed) + 0.09 * sin(3.0 * ang - uSeed * 1.3) + 0.05 * cos(5.0 * ang + uSeed * 2.1);
          float r = length(p) / organic;
          // 紧贴冰镜水岸羽化的柔和薄雪冰壳边环（内沿清晰柔入水镜，外沿无缝融进雪原）
          float ring = smoothstep(0.66, 0.88, r) * (1.0 - smoothstep(0.92, 1.18, r));
          float frostNoise = 0.68 + 0.32 * sin(ang * 9.0 + r * 14.0 + uSeed) * cos(ang * 5.0 - uSeed);
          float alpha = clamp(ring * frostNoise * 0.58, 0.0, 0.62);
          if (alpha < 0.005) discard;
          vec3 col = mix(uIceCol, uCrustCol, smoothstep(0.76, 1.02, r));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const m = new THREE.Mesh(poolCrustPlaneGeo, crustMat);
    m.renderOrder = 2;
    return m;
  }

  const mirrorPoolSpecs = [
    // ① 中央安魂圣池（位于诺曼底裂口与索尔希里奥多之间，hero / near / props 三机位核心镜面！）
    { x: 1.85, z: 0.72, rx: 2.02, rz: 1.06, col: 0xbce3ff, baseOp: 0.80, alwaysRipple: true, seed: 109 },
    // ② 西侧初晴天光反射池（位于默认出生点与风神圣拱前）
    { x: -4.65, z: -0.55, rx: 1.65, rz: 0.88, col: 0xb4dcfb, baseOp: 0.76, alwaysRipple: true, seed: 211 },
    // ③ 圣剑融雪镜池（索尔希里奥多东南侧）
    { x: 7.45, z: 1.12, rx: 1.72, rz: 0.90, col: 0xc8e7ff, baseOp: 0.78, alwaysRipple: true, seed: 317 },
    // ④ 东侧追忆静池（老霁崩口铁剑与古龙冰丘之间）
    { x: 12.15, z: -0.35, rx: 1.60, rz: 0.86, col: 0xb2d8f8, baseOp: 0.74, alwaysRipple: false, seed: 421 },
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
    // 将默认深泥湿边调柔为通透冷蓝融冰岸边，融入雪瓷冰原
    if (puddle.children && puddle.children[0] && puddle.children[0].material) {
      puddle.children[0].material.color.setHex(0x8bb6de);
      puddle.children[0].material.opacity = 0.18;
    }
    puddle.position.set(mp.x, 0, mp.z);
    group.add(puddle);

    // 柔和羽化融雪薄冰岸壳（零鹅卵石硬边）
    const crustRim = createSnowCrustRimMesh(mp.seed);
    crustRim.scale.set(mp.rx * 1.04, 1, mp.rz * 1.04);
    crustRim.position.set(mp.x, 0.036, mp.z);
    group.add(crustRim);

    // 池面柔和银蓝/暖金天光倒影泛光贴片
    const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: i === 0 || i === 2 ? 0xedf6ff : 0xdbf0ff,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glintMesh = new THREE.Mesh(poolGlintGeo, glintMat);
    glintMesh.scale.set(mp.rx * 0.90, 1, mp.rz * 0.84);
    glintMesh.position.set(mp.x, 0.039, mp.z);
    group.add(glintMesh);
    mirrorGlints.push({ mat: glintMat, phase: i * 1.6, baseOp: i === 0 ? 0.25 : 0.20 });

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

  // 全场景既有地标底部接触阴影贴花（彻底去悬浮）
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
  addShadow(-2.15, -2.15, 2.15, 1.48, 0.40, 'oval'); // 诺曼底垂坠披风与骑士盔
  addShadow(4.8, -1.1, 4.10, 3.60, 0.36, 'oval');    // 索尔希里奥多自然雪丘祭台
  addShadow(9.2, -5.2, 8.60, 6.40, 0.42, 'oval');    // 古龙叙拉古蜕壳冰丘
  addShadow(-6.2, -3.7, 3.85, 2.95, 0.42, 'rect');   // 风神古碑星仪台阶
  addShadow(14.2, -1.1, 2.25, 1.85, 0.36, 'oval');   // 老霁崩口铁剑雪堆
  addShadow(14.95, -1.55, 1.45, 1.45, 0.38, 'oval'); // 右侧断晶柱
  // (b) 赫兰守军残垣、重盾、弩架与引火盆
  addShadow(-10.1, -2.35, 6.20, 1.85, 0.42, 'rect');
  addShadow(-9.65, -0.72, 1.38, 1.38, 0.42, 'oval'); // 火油引火盆
  addShadow(-10.65, -1.90, 1.25, 1.85, 0.36, 'rect'); // 左弩架
  addShadow(-8.52, -1.90, 1.25, 1.85, 0.36, 'rect');  // 右弩架
  // (c) 最左侧矿道木拱立柱
  addShadow(-18.85, -1.10, 1.25, 2.15, 0.42, 'rect');
  addShadow(-16.15, -1.85, 1.25, 2.15, 0.42, 'rect');
  // (d) 6 组前景有机覆雪冰川岩（对齐 fgRockSpots，中央视野完全洁净！）
  [
    [-18.8, 3.65, 3.4, 2.3],
    [-12.8, 4.15, 2.9, 1.9],
    [-6.65, 4.35, 2.6, 1.8],
    [6.55,  4.38, 2.7, 1.8],
    [12.85, 4.12, 3.1, 2.0],
    [18.75, 3.58, 3.5, 2.4],
  ].forEach(([fx, fz, fw, fd]) => addShadow(fx, fz, fw, fd, 0.34, 'oval'));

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
