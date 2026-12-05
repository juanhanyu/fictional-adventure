/**
 * js/world3d/layers/northforest/near.js
 * 澄岚北林 · 雪松魔兽幽林（northforest）— 前景框景、中景建筑精修与林地融雪镜面层
 *
 * 严格遵循零 import、零新增 PointLight、零每帧 GC、不遮挡中央林径与四机位视锥铁律：
 *   - R2 电影级 HD-2D 前景框景（z >= walkBounds.maxZ + 0.6，严守画面极左右边角与上角）：
 *       * 盘根错节的苍老古松树干、裸露树根与斜探覆雪松枝（TubeGeometry + snowPine 多层松针冠）
 *       * 上方左右角垂挂晶莹棱柱冰凌簇（LatheGeometry 折射冷蓝清漆 MeshPhysicalMaterial + 月光微闪）
 *   - R3 中景林桥、古碑、石灯解积木化与可逆替换粗糙占位：
 *       * 寒霜爪痕碑后侧及古根溪桥东西桥头风化符文苍石拱架（H.createExtrudedGothicArch + PBR 粗石）
 *       * 古石界柱与风折树桠挂设澄岚公会警示巡林布条/褪色绳旗（H.createDrapedFabricBanner）
 *       * 可逆掩隐原场景 2 处低模十二面体前景黑灌与 5 座石灯粗糙方块芯，原位替换为高精雪松灌木与柔光暖灯芯
 *   - R4 林径 4 处有机融雪冰水倒影洼（H.createWetPuddleMirror，含主角踏水冰涟漪）
 *       + 古松、溪桥、石灯、爪痕碑、路标等全量接触阴影（H.createContactShadowDecal）
 *   - R7 穿林月色与寒雾冰青/银白双色微尘（H.createSunbeamDustMotes）与松枝风摆
 */

function sampleTerrainY(wx, wz) {
  const gx = wx;
  const gz = wz + 6;
  const riverCx = 2.2 + Math.sin(gz * 0.13) * 0.65;
  const distRiver = Math.abs(gx - riverCx);
  let y = 0;
  if (distRiver < 4.5) {
    const t = Math.cos((distRiver / 4.5) * Math.PI * 0.5);
    y -= t * t * 0.74;
  }
  if (gz < -4.2) {
    const backH = Math.min(1, (-gz - 4.2) / 20);
    y += backH * backH * 2.6 + Math.sin(gx * 0.22 + gz * 0.18) * 0.28 * backH;
  } else if (gz > 4.2) {
    y += Math.min(0.6, (gz - 4.2) * 0.08) + Math.sin(gx * 0.35) * 0.1;
  }
  return y;
}

function sampleSurfaceY(wx, wz) {
  let y = sampleTerrainY(wx, wz);
  const onLeftTrail = wx >= -21.95 && wx <= -0.45 && wz >= -1.65 && wz <= 1.95;
  const onRightTrail = wx >= 5.25 && wx <= 23.75 && wz >= -1.4 && wz <= 2.0;
  if ((onLeftTrail || onRightTrail) && y < 0.02) y = 0.02;
  return y;
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'northforest_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -20, maxX: 20, minZ: -2.4, maxZ: 2.8,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.65; // 3.45

  // 共用 PBR 贴图引用（绝不传入 tracker.tex，所有权归 worldTex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpCobble = (worldTex && worldTex.bumps && worldTex.bumps.cobble) || null;
  const bumpBark = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughBark = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 核心共用材质
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a1f18,
    bumpMap: bumpBark,
    bumpScale: 0.032,
    roughnessMap: roughBark,
    roughness: 0.90,
    metalness: 0.03,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b5c6e,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughnessMap: roughAshlar,
    roughness: 0.84,
    metalness: 0.06,
  }));

  const mossStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f4d46,
    bumpMap: bumpCobble,
    bumpScale: 0.028,
    roughness: 0.92,
    metalness: 0.02,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeaf4ff,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.46,
    clearcoatRoughness: 0.36,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2533,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.42,
    metalness: 0.84,
  }));

  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.36,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.80,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const lanternUpdaters = [];
  const maskedOriginals = [];

  /* ==========================================================================
   * 【零】可逆掩隐原场景低模粗糙占位（2 处前景十二面体黑灌 & 5 座石灯硬块芯）
   *      并在原位替换为高精雪松矮灌与精致暖琥珀锻铁石灯火室，dispose() 100% 还原
   * ========================================================================== */
  const stoneLanternCoords = [
    { x: -14.8, z: -2.6, h: 1.75, col: 0xf59e0b },
    { x: -8.9, z: -2.8, h: 1.62, col: 0xffc86b },
    { x: -3.2, z: -2.3, h: 1.68, col: 0xffcf7a },
    { x: 7.4, z: -2.6, h: 1.72, col: 0x93d5ff },
    { x: 15.6, z: -2.5, h: 1.78, col: 0x6ee7b7 },
  ];

  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;

      // (a) 2 处前景低模十二面体黑灌（z >= 6.0）
      if (
        obj.isMesh &&
        !obj.isInstancedMesh &&
        obj.geometry &&
        obj.geometry.type === 'DodecahedronGeometry' &&
        obj.position &&
        obj.position.z >= 6.0
      ) {
        maskedOriginals.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
        const fy = sampleTerrainY(obj.position.x, obj.position.z);
        const rep = H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: 'snowPine',
          width: 2.35,
          height: 1.35,
          depth: 1.65,
          layers: 7,
          swayAmp: 0.042,
          seed: 910 + i,
          withShadow: false,
        });
        rep.position.set(obj.position.x, Math.max(0, fy) - 0.05, obj.position.z);
        group.add(rep);
        foliageAnimators.push(rep);
        continue;
      }

      // (b) 5 座石灯笼内部的生硬发光方块芯（BoxGeometry 0.28×0.34×0.28）替换为雕花暖灯微焰室
      if (obj.isGroup && obj.position && Array.isArray(obj.children) && obj.children.length >= 6) {
        for (let k = 0; k < stoneLanternCoords.length; k++) {
          const sl = stoneLanternCoords[k];
          if (Math.hypot(obj.position.x - sl.x, obj.position.z - sl.z) < 0.25) {
            for (let c = 0; c < obj.children.length; c++) {
              const ch = obj.children[c];
              if (
                ch &&
                ch.isMesh &&
                ch.geometry &&
                ch.geometry.type === 'BoxGeometry' &&
                ch.geometry.parameters &&
                Math.abs(ch.geometry.parameters.width - 0.28) < 0.04
              ) {
                maskedOriginals.push({ obj: ch, prevVisible: ch.visible });
                ch.visible = false;
              }
            }
            break;
          }
        }
      }
    }
  }

  /* ==========================================================================
   * 【一】R2 电影级 HD-2D 前景框景（z >= walkBounds.maxZ + 0.65，严守画面极边缘与上角）
   *       严格留空中央林径与 hero/near/props/far 四机位中心视锥！
   * ========================================================================== */

  // 预构造车削有机晶莹棱柱冰凌几何（带自然融水波节，告别生硬光锥）
  const icicleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.016, 0.16),
    new THREE.Vector2(0.030, 0.34),
    new THREE.Vector2(0.025, 0.44),
    new THREE.Vector2(0.046, 0.66),
    new THREE.Vector2(0.042, 0.78),
    new THREE.Vector2(0.064, 0.94),
    new THREE.Vector2(0.072, 1.0),
    new THREE.Vector2(0.002, 1.0),
  ];
  const sharedIcicleGeo = tracker.geo(new THREE.LatheGeometry(icicleProfile, 6));
  sharedIcicleGeo.translate(0, -1.0, 0); // 顶缘锚于 y = 0 便于直接自树枝下垂

  function addHangingIcicleCluster(parent, startX, startY, startZ, dirSign, span, count, seedOffset) {
    const cluster = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const ix = startX + dirSign * (t * span);
      const iy = startY - t * 0.24 - Math.sin(t * Math.PI) * 0.06;
      const iz = startZ + Math.sin(i * 1.9 + seedOffset) * 0.16;
      const len = 0.40 + ((i * 37 + seedOffset * 13) % 10) * 0.078;
      const thick = 0.72 + ((i * 19 + seedOffset) % 5) * 0.12;
      const ic = new THREE.Mesh(sharedIcicleGeo, icicleMat);
      ic.position.set(ix, iy, iz);
      ic.scale.set(thick, len, thick);
      ic.rotation.y = i * 0.85;
      cluster.add(ic);
    }
    parent.add(cluster);
  }

  function addForegroundAncientPine({ x, z, dirSign, height = 6.5, reach = 2.65, seedBase = 100 }) {
    const gy = Math.max(0, sampleTerrainY(x, z));
    const rootG = new THREE.Group();
    rootG.position.set(x, gy - 0.12, z);

    // 1. 盘曲苍老古松主干（TubeGeometry 弯干，绝非直圆柱）
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(dirSign * 0.14, height * 0.32, -0.06),
      new THREE.Vector3(-dirSign * 0.06, height * 0.66, -0.14),
      new THREE.Vector3(dirSign * 0.20, height, -0.22),
    ]);
    const trunkMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(trunkCurve, 18, 0.42, 9, false)),
      barkMat
    );
    rootG.add(trunkMesh);

    // 2. 3 条盘根错节裸露古树根 + 覆雪苔颈（贴地扎根）
    for (let r = 0; r < 3; r++) {
      const ang = (dirSign > 0 ? -0.6 : Math.PI - 0.6) + r * 0.82;
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * 0.28, 1.05, Math.sin(ang) * 0.28),
        new THREE.Vector3(Math.cos(ang + 0.16) * 0.92, 0.40, Math.sin(ang + 0.16) * 0.92),
        new THREE.Vector3(Math.cos(ang - 0.08) * 1.65, 0.02, Math.sin(ang - 0.08) * 1.65),
      ]);
      const rMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(rCurve, 12, 0.14, 7, false)),
        barkMat
      );
      rootG.add(rMesh);
    }

    // 树基苔藓与积雪垫
    const snowCollar = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.74, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      snowCapMat
    );
    snowCollar.scale.set(1.35, 0.34, 1.15);
    snowCollar.position.set(dirSign * 0.25, 0.02, -0.18);
    rootG.add(snowCollar);

    // 3. 斜探入镜的覆雪松枝枢轴（含松针冠、覆雪脊、垂挂苔丝与晶莹冰凌簇）
    const boughPivot = new THREE.Group();
    boughPivot.position.set(dirSign * 0.16, height * 0.78, -0.18);

    const mainBranchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.28, 0.10),
      new THREE.Vector3(dirSign * reach * 0.38, 0.12, -0.05),
      new THREE.Vector3(dirSign * reach * 0.76, -0.18, -0.22),
      new THREE.Vector3(dirSign * reach, -0.36, -0.34),
    ]);
    boughPivot.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainBranchCurve, 14, 0.10, 7, false)),
      barkMat
    ));

    // 枝脊厚积雪带
    const snowBranchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * 0.12, 0.38, 0.08),
      new THREE.Vector3(dirSign * reach * 0.42, 0.22, -0.06),
      new THREE.Vector3(dirSign * reach * 0.78, -0.08, -0.22),
      new THREE.Vector3(dirSign * reach * 0.96, -0.25, -0.32),
    ]);
    boughPivot.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(snowBranchCurve, 12, 0.072, 6, false)),
      snowCapMat
    ));

    // 多层手绘雪松松针冠簇（snowPine）
    const pineCanopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.65,
      height: 1.65,
      depth: 1.55,
      layers: 8,
      swayAmp: 0.048,
      seed: seedBase + 1,
      withShadow: false,
    });
    pineCanopyA.position.set(dirSign * reach * 0.74, -0.04, -0.20);
    boughPivot.add(pineCanopyA);
    foliageAnimators.push(pineCanopyA);

    const pineCanopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.05,
      height: 1.38,
      depth: 1.32,
      layers: 6,
      swayAmp: 0.052,
      seed: seedBase + 2,
      withShadow: false,
    });
    pineCanopyB.position.set(dirSign * reach * 0.34, 0.36, -0.06);
    boughPivot.add(pineCanopyB);
    foliageAnimators.push(pineCanopyB);

    // 垂挂冷绿覆霜松萝藤蔓
    const frostMossVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.15,
      height: 1.55,
      depth: 0.40,
      layers: 4,
      color: 0xaad4e6,
      swayAmp: 0.06,
      seed: seedBase + 3,
      withShadow: false,
    });
    frostMossVine.position.set(dirSign * reach * 0.62, -0.18, -0.26);
    boughPivot.add(frostMossVine);
    foliageAnimators.push(frostMossVine);

    // 枝腹垂挂晶莹棱柱冰凌簇（7–8 根长短错落，在画框上角形成移轴虚化晶芒）
    addHangingIcicleCluster(
      boughPivot,
      dirSign * reach * 0.24,
      0.06,
      -0.10,
      dirSign,
      reach * 0.72,
      8,
      seedBase
    );

    rootG.add(boughPivot);
    group.add(rootG);
    boughSwayers.push({ pivot: boughPivot, seed: seedBase * 0.61, dirSign });

    // 古松根底接触阴影
    const sh = H.createContactShadowDecal(tracker, {
      width: 3.1, depth: 2.5, opacity: 0.46, y: gy + 0.014, shape: 'oval', color: 0x0b1524,
    });
    sh.position.set(x, gy + 0.014, z);
    group.add(sh);
  }

  // 主镜左右极缘前景框景古松（|x| >= 6.6, z = 5.5：hero/near/props/far 中央视锥 100% 通透）
  addForegroundAncientPine({ x: -6.65, z: fgEdgeZ + 2.05, dirSign: 1, height: 6.55, reach: 2.45, seedBase: 110 });
  addForegroundAncientPine({ x: 6.85, z: fgEdgeZ + 2.05, dirSign: -1, height: 6.55, reach: 2.45, seedBase: 210 });

  // 东西两端漫游框景古松（x = ±19.4，主角于西林出发或东赴萤尾羊林隙时延续电影级画框）
  addForegroundAncientPine({ x: -19.4, z: fgEdgeZ + 1.75, dirSign: 1, height: 6.25, reach: 2.30, seedBase: 310 });
  addForegroundAncientPine({ x: 19.4, z: fgEdgeZ + 1.75, dirSign: -1, height: 6.25, reach: 2.30, seedBase: 410 });

  // 前景底角低矮覆雪雪松矮灌（高度 < 0.92m，柔化画面底角）
  [
    { x: -5.65, z: fgEdgeZ + 1.25, style: 'snowPine', seed: 511 },
    { x: 5.85, z: fgEdgeZ + 1.25, style: 'frostBloom', seed: 512 },
  ].forEach((fb) => {
    const gy = Math.max(0, sampleTerrainY(fb.x, fb.z));
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: fb.style,
      width: 1.52,
      height: 0.90,
      depth: 1.15,
      layers: 6,
      swayAmp: 0.04,
      seed: fb.seed,
      withShadow: false,
    });
    bush.position.set(fb.x, gy - 0.06, fb.z);
    group.add(bush);
    foliageAnimators.push(bush);
  });

  /* ==========================================================================
   * 【二】R3 中景林桥、古碑、石灯解积木化 + 澄岚公会警示巡林布条
   * ========================================================================== */

  // 1. 寒霜爪痕碑后方风化符文苍石界拱 + 古根溪桥东西桥头古石界门（H.createExtrudedGothicArch）
  function addWeatheredForestArch({ x, z, ry, width, height, frameWidth, depth, accentColor, withPlinthDeep = true }) {
    const gy = Math.max(0, sampleSurfaceY(x, z));
    const ag = new THREE.Group();
    ag.position.set(x, gy - 0.04, z);
    ag.rotation.y = ry;

    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.60,
      color: 0x4f6174,
      accentColor,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    ag.add(arch);

    // 拱顶覆霜积雪帽与苔藓残块（打破新砌石拱感，融入古老雪松林）
    const capSnow = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.46, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      snowCapMat
    );
    capSnow.scale.set(1.55, 0.34, 0.85);
    capSnow.position.set(0, height - 0.05, 0);
    ag.add(capSnow);

    // 双侧夯实地基石墩（向下延伸至 -0.34，适应坡地起伏杜绝任何悬空）
    const halfSpan = width * 0.5 + frameWidth * 0.5;
    for (const side of [-1, 1]) {
      if (withPlinthDeep) {
        const subPlinth = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(frameWidth + 0.32, 0.44, depth + 0.34)),
          weatheredStoneMat
        );
        subPlinth.position.set(side * halfSpan, -0.18, 0);
        subPlinth.receiveShadow = true;
        ag.add(subPlinth);
      }
      const mossLump = new THREE.Mesh(
        tracker.geo(new THREE.DodecahedronGeometry(0.26, 1)),
        mossStoneMat
      );
      mossLump.scale.set(1.2, 0.52, 1.1);
      mossLump.position.set(side * (halfSpan + 0.24), 0.08, 0.14);
      ag.add(mossLump);
    }

    group.add(ag);
  }

  // (a) 寒霜爪痕碑护卫苍石古拱（紧邻碑背 -6.8, -4.62）
  addWeatheredForestArch({
    x: -6.8, z: -4.62, ry: 0,
    width: 2.86, height: 5.10, frameWidth: 0.34, depth: 0.44,
    accentColor: 0x7dd3fc,
  });
  // (b) 古根溪桥西桥头风化苍石界门（沿 X 方向跨桥口，绝不遮挡正面视线）
  addWeatheredForestArch({
    x: -2.25, z: 0.15, ry: Math.PI * 0.5,
    width: 3.45, height: 4.38, frameWidth: 0.28, depth: 0.38,
    accentColor: 0x93c5fd,
  });
  // (c) 古根溪桥东桥头风化苍石界门
  addWeatheredForestArch({
    x: 6.55, z: 0.15, ry: Math.PI * 0.5,
    width: 3.45, height: 4.38, frameWidth: 0.28, depth: 0.38,
    accentColor: 0x93c5fd,
  });

  // 2. 5 座古旧石灯笼精致化（八角粗石底座环 + 锻铁灯窗格 + 柔和暖琥珀/冰青微焰，零新增 PointLight）
  const collarGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.42, 0.10),
    new THREE.Vector2(0.35, 0.18),
    new THREE.Vector2(0.32, 0.24),
  ], 8));
  const chamberGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.125, 0.30, 6));
  const mullionGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.33, 5));
  const flameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.032, 0.04),
    new THREE.Vector2(0.024, 0.095),
    new THREE.Vector2(0.009, 0.145),
    new THREE.Vector2(0.002, 0.175),
  ], 8));

  for (let i = 0; i < stoneLanternCoords.length; i++) {
    const sl = stoneLanternCoords[i];
    const gy = Math.max(0, sampleTerrainY(sl.x, sl.z));
    const lg = new THREE.Group();
    lg.position.set(sl.x, gy, sl.z);

    // 粗石八角雕花柱础 + 青苔包边
    const collar = new THREE.Mesh(collarGeo, weatheredStoneMat);
    collar.rotation.y = Math.PI / 8;
    lg.add(collar);

    // 精致六角霜璃灯室 + 锻铁竖楞 + 柔和呼吸暖焰
    const chY = sl.h * 0.82;
    const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff6e0,
      emissive: new THREE.Color(sl.col),
      emissiveIntensity: 1.55,
      roughness: 0.16,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.78,
    }));
    const glass = new THREE.Mesh(chamberGlassGeo, glassMat);
    glass.position.y = chY;
    lg.add(glass);

    for (let m = 0; m < 6; m++) {
      const a = (m / 6) * Math.PI * 2;
      const mul = new THREE.Mesh(mullionGeo, forgedIronMat);
      mul.position.set(Math.cos(a) * 0.148, chY, Math.sin(a) * 0.148);
      lg.add(mul);
    }

    const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff2c6 }));
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = chY - 0.07;
    lg.add(flame);

    // 柔和地面微光池（零额外 PointLight）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: sl.col,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const poolGeo = tracker.geo(new THREE.CircleGeometry(1.18, 20));
    poolGeo.rotateX(-Math.PI * 0.5);
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.y = 0.018;
    lg.add(pool);

    group.add(lg);
    lanternUpdaters.push({ glassMat, flame, poolMat, phase: i * 1.37 });
  }

  // 3. 澄岚公会警示巡林布条与褪色绳旗（H.createDrapedFabricBanner）
  const bannerSpecs = [
    // 爪痕古碑拱架两侧：深靛冻银猎人警戒旗
    { x: -8.38, y: 3.72, z: -4.38, ry: 0.06, w: 0.56, h: 1.76, p: '#1e3f6e', a: '#93c5fd', emblem: 'crystal', fringe: false },
    { x: -5.22, y: 3.72, z: -4.38, ry: -0.06, w: 0.56, h: 1.76, p: '#1e3f6e', a: '#93c5fd', emblem: 'crystal', fringe: false },
    // 古根溪桥西/东石界门外柱：风化赤褐澄岚公会高危警示布条
    { x: -2.25, y: 3.25, z: -1.66, ry: 0.28, w: 0.48, h: 1.52, p: '#7f2432', a: '#d9b56c', emblem: 'crest', fringe: true },
    { x: 6.55, y: 3.25, z: -1.66, ry: -0.28, w: 0.48, h: 1.52, p: '#7f2432', a: '#d9b56c', emblem: 'crest', fringe: true },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: true,
      fringe: bs.fringe,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(bs.x, bs.y, bs.z);
    b.rotation.y = bs.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 1.12 });
  }

  // 2 处风折古松树桠独立巡林警示木杆 + 褪色猎人绳旗（西林道口 & 东林道口）
  const snagPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.065, 3.05, 7));
  const snagArmGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, 0.72, 6));
  [
    { x: -12.85, z: -3.05, ry: 0.14, p: '#8c2d38', a: '#e2be68', emblem: 'crest' },
    { x: 12.65, z: -3.02, ry: -0.16, p: '#1f4e5f', a: '#a7f3d0', emblem: 'crystal' },
  ].forEach((sp, idx) => {
    const gy = Math.max(0, sampleTerrainY(sp.x, sp.z));
    const pg = new THREE.Group();
    pg.position.set(sp.x, gy, sp.z);
    pg.rotation.y = sp.ry;

    const pole = new THREE.Mesh(snagPoleGeo, barkMat);
    pole.position.y = 1.50;
    pole.rotation.z = idx === 0 ? 0.05 : -0.05;
    const arm = new THREE.Mesh(snagArmGeo, barkMat);
    arm.rotation.z = Math.PI * 0.5;
    arm.position.set(0.28, 2.74, 0.04);
    pg.add(pole, arm);

    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.44,
      height: 1.32,
      primaryColor: sp.p,
      accentColor: sp.a,
      emblem: sp.emblem,
      swallowtail: true,
      fringe: false,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(0.32, 2.70, 0.06);
    pg.add(b);
    pg.add(H.createContactShadowDecal(tracker, { width: 0.96, depth: 0.96, opacity: 0.40 }));
    group.add(pg);
    bannerAnimators.push({ banner: b, phase: 4.5 + idx * 1.4 });
  });

  /* ==========================================================================
   * 【三】R4 冻林 4 处有机融雪冰水倒影洼（H.createWetPuddleMirror）
   *       严格避开 4 处出口、全部交互点与溪谷深槽；精确贴合林道平洼，带主角踏水冰涟漪
   * ========================================================================== */
  const puddleConfigs = [
    { x: -4.45, z: -0.35, rx: 1.44, rz: 0.74, col: 0x6baae0, baseOp: 0.74, seed: 17 },
    { x: -12.60, z: -1.96, rx: 1.24, rz: 0.58, col: 0x629ed4, baseOp: 0.70, seed: 29 },
    { x: 8.65, z: -1.94, rx: 1.34, rz: 0.62, col: 0x6eaee4, baseOp: 0.72, seed: 43 },
    { x: 13.45, z: -0.35, rx: 1.42, rz: 0.74, col: 0x68c4b8, baseOp: 0.72, seed: 61 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const py = sampleSurfaceY(pc.x, pc.z);
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.022,
    });
    puddle.position.set(pc.x, py, pc.z);
    group.add(puddle);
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

  /* ==========================================================================
   * 【四】R4 既有全部核心地标接触阴影扎根（古松、溪桥墩、石灯、爪痕碑、石墩、路标）
   * ========================================================================== */
  function addGroundedShadow(x, z, w, d, opacity = 0.44, shape = 'oval') {
    const gy = Math.max(-0.08, sampleSurfaceY(x, z));
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y: gy + 0.012,
      shape,
      color: 0x0a1424,
    });
    sh.position.set(x, gy + 0.012, z);
    group.add(sh);
  }

  // 4 棵盘根古松巨树
  [[-9.4, -4.8], [-2.4, -4.4], [11.4, -4.5], [-16.8, -4.8]].forEach(([tx, tz]) => {
    addGroundedShadow(tx, tz, 4.9, 4.3, 0.46, 'oval');
  });
  // 中景临道雪松
  [[-14.2, -5.8], [-3.1, -6.4], [8.8, -7.2], [13.8, -6.6], [16.2, -4.4], [22.4, -5.2]].forEach(([tx, tz]) => {
    addGroundedShadow(tx, tz, 3.2, 2.8, 0.40, 'oval');
  });
  // 寒霜爪痕界碑 & 护卫拱柱
  addGroundedShadow(-6.8, -4.2, 3.4, 2.2, 0.50, 'rect');
  addGroundedShadow(-6.8, -4.62, 3.9, 1.4, 0.42, 'rect');
  // 5 座古旧石灯笼
  stoneLanternCoords.forEach((sl) => addGroundedShadow(sl.x, sl.z, 1.52, 1.52, 0.44, 'oval'));
  // 侦察石墩、公会挂灯、发光寒雾草与既有溪岸倒木
  addGroundedShadow(-10.8, -2.35, 2.15, 2.15, 0.46, 'oval');
  addGroundedShadow(-16.6, -3.1, 1.35, 1.35, 0.42, 'oval');
  addGroundedShadow(-1.6, -2.9, 1.65, 1.45, 0.36, 'oval');
  // 溪桥东西苍石界门双柱
  [[-2.25, -1.72], [-2.25, 2.02], [6.55, -1.72], [6.55, 2.02]].forEach(([px, pz]) => {
    addGroundedShadow(px, pz, 1.35, 1.35, 0.44, 'rect');
  });
  // 4 处林道出口路标桩
  [[-20.0, 2.1], [-20.0, -0.45], [-18.6, -2.95], [17.9, -2.55]].forEach(([sx, sz]) => {
    addGroundedShadow(sx, sz, 1.25, 1.25, 0.38, 'oval');
  });

  /* ==========================================================================
   * 【五】R7 穿林月色与寒雾冰青/银白双色浮尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    {
      x: -10.8, y: 3.1, z: -1.8, rz: -0.20,
      opts: { count: 52, width: 6.4, height: 5.0, depth: 4.2, colors: [0xbae6fd, 0xe0f2fe, 0x38bdf8, 0xf8fafc], size: 20, opacity: 0.68, speed: 0.28, seed: 701 },
    },
    {
      x: -6.5, y: 3.5, z: -3.4, rz: -0.18,
      opts: { count: 56, width: 6.2, height: 5.4, depth: 4.0, colors: [0x7dd3fc, 0xe0f2fe, 0x6ee7b7, 0xf8fafc], size: 21, opacity: 0.72, speed: 0.30, seed: 702 },
    },
    {
      x: 2.2, y: 3.3, z: -1.2, rz: -0.16,
      opts: { count: 72, width: 8.6, height: 5.4, depth: 4.8, colors: [0xbae6fd, 0x38bdf8, 0xe0f2fe, 0xffe9a8], size: 21, opacity: 0.74, speed: 0.32, seed: 703 },
    },
    {
      x: 16.4, y: 3.2, z: -1.2, rz: -0.14,
      opts: { count: 64, width: 7.8, height: 5.2, depth: 4.4, colors: [0x6ee7b7, 0xa7f3d0, 0xbae6fd, 0xfef9c3], size: 21, opacity: 0.72, speed: 0.32, seed: 704 },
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
   * 【六】实时更新循环 update(dt, elapsed, env)（零堆分配）与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.25;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const fog = typeof safeEnv.fogDensity === 'number' ? safeEnv.fogDensity : 0.85;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor ?? 1.0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 垂挂晶莹冰凌随月光与寒雾魔光微微闪耀
    icicleMat.emissiveIntensity = 0.22 + night * 0.24 + lightning * 0.85
      + Math.sin(elapsed * 2.15) * 0.08 + Math.cos(elapsed * 3.9) * 0.04;

    // 2. 前景松枝、多层雪松松针冠与垂挂松萝随林风轻摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.028;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.05 + wind * 1.25) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.78 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 澄岚公会警示巡林布条与褪色绳旗风动
    const bannerStr = 0.45 + wind * 1.55;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStr);
    }

    // 4. 5 座精修石灯笼柔和微焰呼吸与暖光池
    const lampLv = 0.36 + dusk * 0.65 + night * 1.0 + fog * 0.32;
    for (let i = 0; i < lanternUpdaters.length; i++) {
      const lu = lanternUpdaters[i];
      const breath = 0.90 + 0.07 * Math.sin(elapsed * 5.2 + lu.phase) + 0.03 * Math.sin(elapsed * 11.4);
      lu.glassMat.emissiveIntensity = lampLv * 1.55 * breath;
      lu.flame.scale.set(
        0.92 + 0.08 * Math.cos(elapsed * 6.8 + lu.phase),
        (0.88 + 0.18 * Math.sin(elapsed * 8.2 + lu.phase)) * Math.max(0.6, lampLv * 0.7),
        0.92 + 0.08 * Math.sin(elapsed * 6.2 + lu.phase)
      );
      lu.poolMat.opacity = Math.min(0.46, 0.14 + lampLv * 0.14 * breath);
    }

    // 5. 4 处融雪冰水倒影洼：联动雨雾与主角踏水冰涟漪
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
        pe.puddle.material.opacity = Math.min(0.90, pe.baseOp * (0.72 + rain * 0.36 + fog * 0.10));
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

    // 6. 穿林月色寒雾双色浮尘
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedOriginals.length; i++) {
      try {
        maskedOriginals[i].obj.visible = maskedOriginals[i].prevVisible;
      } catch (_) {}
    }
    maskedOriginals.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    lanternUpdaters.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
