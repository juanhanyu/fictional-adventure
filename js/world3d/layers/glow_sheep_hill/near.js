/**
 * js/world3d/layers/glow_sheep_hill/near.js
 * 《转生千金～到了异世界就要悠闲地生活》 · HD-2D 3D 场景前景与中景精修层
 * 番外 · 萤尾羊星河山丘（glow_sheep_hill）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染共享 worldTex、不遮挡中央星空主轴与四机位铁律：
 *   - R2: 电影级前景框景（严格 z >= walkBounds.maxZ + 0.55 = 3.35）：
 *         左右双翼风动星光草丛、银蓝霜花藤与风蚀北境寒松斜探枝桠（H.createLayeredFoliageCluster + 弯木枝），
 *         下沿分段雪覆北境矮石栏（避开中央 props 镜头视野），吃足 HD-2D 移轴景深虚化
 *   - R3: 中景去积木化（严格分布于主中轴 x ∈ [-5.2, +5.2] 之外，绝不遮挡银河主视野）：
 *         跨溪木拱桥南北石墩台与北岸风化哥特星拱门（H.createExtrudedGothicArch）、
 *         迎风圆石台冰霜雕石压顶与低矮符文界桩、山脊风车哥特拱门套与北境蓝银纹章帷旗（H.createDrapedFabricBanner）、
 *         西坡风化星仪古碑框
 *   - R4: 4 处高反光星河融雪水洼（H.createWetPuddleMirror + 星光倒影微闪 + 主角踏水涟漪）
 *         与原场景既有石灯/长椅/风铃桩/牧笛桩/石台/绞盘/木篱笆/路牌全面铺设 H.createContactShadowDecal
 *   - R6 审图纠偏：可逆隐藏原场景 34 株低模二十面体棒状星花占位（dispose 100% 复原），
 *         原位替换为精致弯茎五瓣星光蓝/淡金花簇与柔光露珠
 *   - R7: 浅溪、迎风石台与木桥区 3 组星辉萤光微尘（H.createSunbeamDustMotes），update 热循环零 GC 分配
 */

function sampleHillHeight(hx, wz) {
  if (wz > -7.2) {
    const bankT = Math.min(1, (wz - (-7.2)) / 0.7);
    return -0.02 - bankT * 0.56;
  }
  const distBack = Math.max(0, -7.2 - wz);
  const baseSlope = Math.pow(distBack / 21.0, 1.12) * 4.4;
  const undulate =
    Math.sin(hx * 0.14 + 0.6) * 0.85 * Math.min(1, distBack / 6.5) +
    Math.cos(hx * 0.08 - wz * 0.12) * 0.62 * Math.min(1, distBack / 9.5);
  const dWind = Math.hypot((hx - 10.0) * 0.17, (wz + 13.6) * 0.23);
  const windmillMound = Math.exp(-dWind * dWind * 0.58) * 1.52;
  return Math.max(0.02, baseSlope + undulate + windmillMound);
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'glow_sheep_hill_near_layer';

  const walkBounds =
    (sceneMeta && sceneMeta.walkBounds) ||
    (meta && meta.walkBounds) ||
    { minX: -18.5, maxX: 18.5, minZ: -2.6, maxZ: 2.8 };
  const fgMinZ = walkBounds.maxZ + 0.55; // 3.35m，前景框景严格置于此线以外

  // 共享 PBR 凹凸与粗糙度贴图引用（严禁放入 tracker.tex！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 精制材质（全由 tracker.mat 管理）
  const frostStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd9eb,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.74,
    metalness: 0.06,
  }));

  const weatheredRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7388a3,
    bumpMap: bumpAshlar,
    bumpScale: 0.032,
    roughnessMap: roughAshlar,
    roughness: 0.84,
    metalness: 0.05,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    emissive: new THREE.Color(0x284776),
    emissiveIntensity: 0.16,
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.36,
    clearcoatRoughness: 0.38,
  }));

  const pineBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x382820,
    bumpMap: bumpWood,
    bumpScale: 0.026,
    roughness: 0.88,
    metalness: 0.02,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x202a3c,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const runeGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 1.25,
    roughness: 0.22,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const archAnimators = [];
  const refinedFlowers = [];
  const replacedPlaceholders = [];

  const tmpObj = new THREE.Object3D();

  /* ==========================================================================
   * 【R6 审图纠偏】可逆隐藏原场景 34 株低模二十面体棒状星花占位，原位替换为精雕五瓣星光蓝/金花簇
   * ========================================================================== */
  const starFlowerSites = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const ch = built.group.children;
    for (let i = 0; i < ch.length; i++) {
      const obj = ch[i];
      if (
        obj &&
        obj.isGroup &&
        obj.children &&
        obj.children.length === 3 &&
        obj.children[0] &&
        obj.children[0].isMesh &&
        obj.children[0].geometry &&
        obj.children[0].geometry.type === 'CylinderGeometry' &&
        obj.children[1] &&
        obj.children[1].isMesh &&
        obj.children[1].geometry &&
        obj.children[1].geometry.type === 'IcosahedronGeometry' &&
        obj.children[2] &&
        obj.children[2].isSprite
      ) {
        replacedPlaceholders.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
        const hex = obj.children[1].material && obj.children[1].material.emissive
          ? obj.children[1].material.emissive.getHex()
          : 0xbae6fd;
        starFlowerSites.push({
          x: obj.position.x,
          y: obj.position.y,
          z: obj.position.z,
          scale: obj.scale.x || 1.0,
          colHex: hex,
        });
      }
    }
  }

  // 构建精致弯茎五瓣星光花与柔边叶基（共享几何，极低开销）
  if (starFlowerSites.length > 0) {
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.03, 0.20, 0.01),
      new THREE.Vector3(0.08, 0.42, 0.02),
      new THREE.Vector3(0.11, 0.56, 0.0),
    ]);
    const curvedStemGeo = tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.012, 5, false));
    const leafBladeGeo = tracker.geo(new THREE.ConeGeometry(0.065, 0.30, 4));
    leafBladeGeo.scale(1.0, 1.0, 0.25);
    leafBladeGeo.translate(0, 0.14, 0);

    // 柔润花瓣片几何（5 片向外微绽组成星铃花冠，告别低模圆球）
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.quadraticCurveTo(0.055, 0.06, 0.025, 0.15);
    petalShape.quadraticCurveTo(0, 0.175, -0.025, 0.15);
    petalShape.quadraticCurveTo(-0.055, 0.06, 0, 0);
    const petalGeo = tracker.geo(new THREE.ShapeGeometry(petalShape, 6));
    const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.026, 6, 6));

    const stemLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2f7062,
      emissive: new THREE.Color(0x0c2e2c),
      emissiveIntensity: 0.22,
      roughness: 0.78,
    }));

    // 4 种协调明亮日系星花色系（冰蓝 / 萤青 / 香槟金 / 银薰紫）
    const petalPalette = [0xbae6fd, 0xd9f99d, 0xfef08a, 0xc7d2fe];
    const petalMats = petalPalette.map((hex) => tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fcff,
      emissive: new THREE.Color(hex),
      emissiveIntensity: 1.05,
      roughness: 0.24,
      side: THREE.DoubleSide,
    })));
    const stamenMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 1.55,
      roughness: 0.2,
    }));
    const spriteMats = petalPalette.map((hex) => tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: hex,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));

    for (let i = 0; i < starFlowerSites.length; i++) {
      const site = starFlowerSites[i];
      // 前景区域保持低矮优雅，严防遮挡镜头
      const isFront = site.z > 2.6;
      const sc = isFront ? Math.min(0.76, site.scale * 0.92) : Math.min(1.18, site.scale * 0.96);
      const palIdx = i % petalPalette.length;

      const fg = new THREE.Group();
      fg.position.set(site.x, site.y, site.z);
      fg.rotation.y = (i * 2.17) % (Math.PI * 2);
      fg.scale.setScalar(sc);

      // 3 片辐射展露的星草基叶
      for (let l = 0; l < 3; l++) {
        const la = (l / 3) * Math.PI * 2 + 0.4;
        const lf = new THREE.Mesh(leafBladeGeo, stemLeafMat);
        lf.rotation.set(0.45, la, 0.25);
        fg.add(lf);
      }

      // 主弯花茎与五瓣星花冠
      const stem = new THREE.Mesh(curvedStemGeo, stemLeafMat);
      fg.add(stem);

      const blossom = new THREE.Group();
      blossom.position.set(0.11, 0.56, 0.0);
      blossom.rotation.z = -0.32;
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pt = new THREE.Mesh(petalGeo, petalMats[palIdx]);
        pt.rotation.y = pa;
        pt.rotation.x = 0.82;
        blossom.add(pt);
      }
      const core = new THREE.Mesh(stamenGeo, stamenMat);
      core.position.y = 0.02;
      blossom.add(core);
      fg.add(blossom);

      // 次生细小花蕾茎增加自然丛生感
      const subStem = new THREE.Mesh(curvedStemGeo, stemLeafMat);
      subStem.scale.set(0.68, 0.68, 0.68);
      subStem.rotation.y = 2.4;
      fg.add(subStem);
      const subBud = new THREE.Mesh(stamenGeo, petalMats[palIdx]);
      subBud.position.set(-0.055, 0.38, -0.05);
      subBud.scale.setScalar(1.35);
      fg.add(subBud);

      const halo = new THREE.Sprite(spriteMats[palIdx]);
      halo.position.set(0.11, 0.58, 0);
      halo.scale.set(0.62, 0.62, 1);
      fg.add(halo);

      group.add(fg);
      refinedFlowers.push({
        group: fg,
        baseX: site.x,
        phase: i * 0.93,
      });
    }

    // 保存共享材质以便 update 同步昼夜呼吸
    refinedFlowers.petalMats = petalMats;
    refinedFlowers.spriteMats = spriteMats;
  }

  /* ==========================================================================
   * 【R2】电影级前景框景（严格 z >= fgMinZ = 3.35，零遮挡中央步行区及四机位）
   *   1) 下沿分段北境雪覆矮石栏（呼应阿蓿家的低矮石栅栏，中央 x ∈ [-3.2, +3.4] 留空护 props 视野）
   *   2) 左右前景风动星光草丛与冰蓝霜花簇（H.createLayeredFoliageCluster）
   *   3) 左右上角自然斜探风蚀北境寒松枝桠与银蓝霜花垂藤（hero/near/props/far 均 0 遮挡）
   * ========================================================================== */

  // 2.1 分段北境雪覆矮石栏（InstancedMesh 合批砌石 + 雪冠压顶，高度严格 <= 0.54m）
  const curbSpans = [
    { x0: -15.6, x1: -6.2, z: fgMinZ + 0.52 },
    { x0: -5.4, x1: -3.55, z: fgMinZ + 0.48 },
    { x0: 3.75, x1: 5.65, z: fgMinZ + 0.48 },
    { x0: 6.45, x1: 15.8, z: fgMinZ + 0.52 },
  ];
  const curbBlocks = [];
  const snowCaps = [];
  let curbSeed = 71;
  const nextRand = () => {
    curbSeed = (curbSeed * 1664525 + 1013904223) >>> 0;
    return curbSeed / 4294967296;
  };

  for (let s = 0; s < curbSpans.length; s++) {
    const sp = curbSpans[s];
    const len = sp.x1 - sp.x0;
    const count = Math.max(3, Math.round(len / 0.62));
    const step = len / count;

    // 整段矮石栏贴地接触阴影
    const sh = H.createContactShadowDecal(tracker, {
      w: len + 0.55,
      d: 0.96,
      opacity: 0.40,
      y: 0.011,
      shape: 'rect',
    });
    sh.position.set((sp.x0 + sp.x1) * 0.5, 0.011, sp.z);
    group.add(sh);

    for (let i = 0; i < count; i++) {
      const bx = sp.x0 + (i + 0.5) * step;
      const bz = sp.z + (nextRand() - 0.5) * 0.14;
      const bw = step * (0.86 + nextRand() * 0.18);
      const bh = 0.24 + nextRand() * 0.14;
      const bd = 0.40 + nextRand() * 0.12;
      const ry = (nextRand() - 0.5) * 0.12;
      curbBlocks.push({ x: bx, y: bh * 0.5 - 0.02, z: bz, sx: bw, sy: bh, sz: bd, ry });

      // 上层错缝垒石（两端略高，自然风化轮廓，顶高 <= 0.52m）
      if (i % 2 === 0 || i === 0 || i === count - 1) {
        const uh = 0.14 + nextRand() * 0.08;
        curbBlocks.push({
          x: bx + (nextRand() - 0.5) * 0.06,
          y: bh + uh * 0.45 - 0.03,
          z: bz + (nextRand() - 0.5) * 0.05,
          sx: bw * 0.82,
          sy: uh,
          sz: bd * 0.84,
          ry: ry * 0.7,
        });
        snowCaps.push({
          x: bx,
          y: bh + uh - 0.02,
          z: bz,
          sx: bw * 0.76,
          sy: 0.065,
          sz: bd * 0.78,
          ry,
        });
      } else {
        snowCaps.push({
          x: bx,
          y: bh - 0.01,
          z: bz,
          sx: bw * 0.74,
          sy: 0.055,
          sz: bd * 0.76,
          ry,
        });
      }
    }
  }

  if (curbBlocks.length > 0) {
    const stoneInst = new THREE.InstancedMesh(
      tracker.geo(new THREE.BoxGeometry(1, 1, 1)),
      weatheredRockMat,
      curbBlocks.length
    );
    for (let i = 0; i < curbBlocks.length; i++) {
      const b = curbBlocks[i];
      tmpObj.position.set(b.x, b.y, b.z);
      tmpObj.rotation.set(0, b.ry, 0);
      tmpObj.scale.set(b.sx, b.sy, b.sz);
      tmpObj.updateMatrix();
      stoneInst.setMatrixAt(i, tmpObj.matrix);
    }
    stoneInst.instanceMatrix.needsUpdate = true;
    stoneInst.receiveShadow = true;
    group.add(stoneInst);
  }

  if (snowCaps.length > 0) {
    const capGeo = tracker.geo(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55));
    const capInst = new THREE.InstancedMesh(capGeo, snowCapMat, snowCaps.length);
    for (let i = 0; i < snowCaps.length; i++) {
      const c = snowCaps[i];
      tmpObj.position.set(c.x, c.y, c.z);
      tmpObj.rotation.set(0, c.ry, 0);
      tmpObj.scale.set(c.sx, c.sy * 2.0, c.sz);
      tmpObj.updateMatrix();
      capInst.setMatrixAt(i, tmpObj.matrix);
    }
    capInst.instanceMatrix.needsUpdate = true;
    group.add(capInst);
  }

  // 2.2 前景左右双翼风动星光草丛与银蓝霜花簇（严格让出 near/props 相机锥与中心视野）
  const fgFoliageSpecs = [
    // 左翼近景虚化星花与霜草丛
    { x: -4.55, z: fgMinZ + 0.68, variant: 'flowerbed', style: 'frostBloom', w: 1.55, h: 0.68, d: 1.05, layers: 6, color: 0xdff4ff, seed: 301 },
    { x: -6.45, z: fgMinZ + 1.25, variant: 'bush', style: 'frostBloom', w: 2.05, h: 1.02, d: 1.35, layers: 7, color: 0xcceaff, seed: 302 },
    { x: -8.55, z: fgMinZ + 1.65, variant: 'bush', style: 'wisteria', w: 2.15, h: 1.18, d: 1.40, layers: 7, color: 0xd8ecff, seed: 303 },
    { x: -13.4, z: fgMinZ + 0.95, variant: 'flowerbed', style: 'frostBloom', w: 2.0, h: 0.84, d: 1.25, layers: 6, color: 0xd8f3ff, seed: 304 },
    // 右翼近景虚化星花与霜草丛
    { x: 4.75, z: fgMinZ + 0.70, variant: 'flowerbed', style: 'frostBloom', w: 1.55, h: 0.68, d: 1.05, layers: 6, color: 0xdff4ff, seed: 305 },
    { x: 6.75, z: fgMinZ + 1.28, variant: 'bush', style: 'frostBloom', w: 2.08, h: 1.04, d: 1.35, layers: 7, color: 0xcceaff, seed: 306 },
    { x: 8.85, z: fgMinZ + 1.68, variant: 'bush', style: 'wisteria', w: 2.15, h: 1.18, d: 1.40, layers: 7, color: 0xd8ecff, seed: 307 },
    { x: 13.6, z: fgMinZ + 0.98, variant: 'flowerbed', style: 'frostBloom', w: 2.0, h: 0.84, d: 1.25, layers: 6, color: 0xd8f3ff, seed: 308 },
  ];

  for (let i = 0; i < fgFoliageSpecs.length; i++) {
    const f = fgFoliageSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: f.variant,
      style: f.style,
      width: f.w,
      height: f.h,
      depth: f.d,
      layers: isSoftware ? Math.max(4, f.layers - 2) : f.layers,
      color: f.color,
      swayAmp: 0.055,
      seed: f.seed,
      withShadow: true,
    });
    cluster.position.set(f.x, -0.02, f.z);
    group.add(cluster);
    foliageAnimators.push(cluster);
  }

  // 2.3 左右上角风蚀北境寒松斜探枝桠与银蓝霜花垂藤（严守 4 机位 0 遮挡包络线）
  function addPineOverhangCorner({ rootX, rootY, rootZ, dirSign, reach, seedBase }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.36, 0.22),
      new THREE.Vector3(dirSign * reach * 0.38, 0.08, 0.04),
      new THREE.Vector3(dirSign * reach * 0.74, -0.24, -0.16),
      new THREE.Vector3(dirSign * reach, -0.46, -0.32),
    ]);
    const mainBough = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 12, 0.085, 7, false)),
      pineBarkMat
    );
    pivot.add(mainBough);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.30, 0.06, 0.02),
      new THREE.Vector3(dirSign * reach * 0.62, -0.52, -0.32),
      new THREE.Vector3(dirSign * reach * 0.84, -0.82, -0.46),
    ]);
    const subBough = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.048, 6, false)),
      pineBarkMat
    );
    pivot.add(subBough);

    // 寒松雪针叶簇
    const pineCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.75,
      height: 1.72,
      depth: 1.55,
      layers: isSoftware ? 6 : 8,
      color: 0xe6f4ff,
      swayAmp: 0.052,
      seed: seedBase + 1,
      withShadow: false,
    });
    pineCanopy.position.set(dirSign * reach * 0.78, -0.22, -0.18);
    pivot.add(pineCanopy);
    foliageAnimators.push(pineCanopy);

    // 银蓝星花嫩簇点缀枝梢
    const frostCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 1.95,
      height: 1.28,
      depth: 1.22,
      layers: isSoftware ? 5 : 6,
      color: 0xd8f0ff,
      swayAmp: 0.06,
      seed: seedBase + 2,
      withShadow: false,
    });
    frostCanopy.position.set(dirSign * reach * 0.44, -0.62, -0.38);
    pivot.add(frostCanopy);
    foliageAnimators.push(frostCanopy);

    // 垂落银蓝霜花藤（wisteria 调冰蓝色）
    const frostVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'wisteria',
      width: 1.38,
      height: 2.05,
      depth: 0.44,
      layers: isSoftware ? 4 : 5,
      color: 0xc2e6ff,
      swayAmp: 0.072,
      seed: seedBase + 3,
      withShadow: false,
    });
    frostVine.position.set(dirSign * reach * 0.86, -0.24, -0.30);
    pivot.add(frostVine);
    foliageAnimators.push(frostVine);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上与右上角斜探寒松枝（tip 停于 x = ±5.80, y = 5.88，4 机位零遮挡且轻拂画角）
  addPineOverhangCorner({ rootX: -8.65, rootY: 6.38, rootZ: fgMinZ + 2.30, dirSign: 1, reach: 2.85, seedBase: 411 });
  addPineOverhangCorner({ rootX: 8.65, rootY: 6.38, rootZ: fgMinZ + 2.30, dirSign: -1, reach: 2.85, seedBase: 511 });
  // 漫游东西端延续前景框景
  addPineOverhangCorner({ rootX: -19.4, rootY: 6.10, rootZ: fgMinZ + 2.05, dirSign: 1, reach: 2.65, seedBase: 611 });
  addPineOverhangCorner({ rootX: 19.4, rootY: 6.10, rootZ: fgMinZ + 2.05, dirSign: -1, reach: 2.65, seedBase: 711 });

  /* ==========================================================================
   * 【R3】中景建筑与石构去积木化（严格分布于主中轴之外，100% 释放中央银河视野）
   * ========================================================================== */

  // 3.1 跨溪木拱桥（x = -6.2, z = -5.1）南北石砌桥台与北岸风化哥特星拱门
  const bridgePierGeo = tracker.geo(new THREE.BoxGeometry(2.72, 0.84, 0.92));
  const bridgeCapGeo = tracker.geo(new THREE.BoxGeometry(2.88, 0.14, 1.06));
  [
    { x: -6.2, y: -0.32, z: -2.42 },
    { x: -6.2, y: -0.32, z: -7.78 },
  ].forEach((bp) => {
    const pg = new THREE.Group();
    pg.position.set(bp.x, bp.y, bp.z);
    const body = new THREE.Mesh(bridgePierGeo, weatheredRockMat);
    const cap = new THREE.Mesh(bridgeCapGeo, frostStoneMat);
    cap.position.y = 0.44;
    const snow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.05, 0.92)), snowCapMat);
    snow.position.y = 0.525;
    pg.add(body, cap, snow);
    group.add(pg);
  });

  // 北岸木桥出口处风化哥特星拱门（x = -6.2, z = -8.12，完全位于主中轴左侧，引导视线登星丘）
  const bridgeGateY = sampleHillHeight(-6.2, -8.12) - 0.14;
  const bridgeGothicArch = H.createExtrudedGothicArch(tracker, {
    width: 2.48,
    height: 3.55,
    frameWidth: 0.28,
    depth: 0.36,
    springRatio: 0.60,
    color: 0xd4e2f2,
    accentColor: 0xe8c776,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  bridgeGothicArch.position.set(-6.2, bridgeGateY, -8.12);
  group.add(bridgeGothicArch);
  if (typeof bridgeGothicArch.update === 'function') archAnimators.push(bridgeGothicArch);

  // 3.2 西北坡风化星仪古石框（x = -13.2, z = -8.65，坐落雪松林隙，标志通往北林古道）
  const westShrineY = sampleHillHeight(-13.2, -8.65) - 0.16;
  const westStarArch = H.createExtrudedGothicArch(tracker, {
    width: 1.36,
    height: 2.42,
    frameWidth: 0.20,
    depth: 0.28,
    springRatio: 0.62,
    color: 0xcbd9eb,
    accentColor: 0xe8c776,
    tracery: true,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  westStarArch.position.set(-13.2, westShrineY, -8.65);
  westStarArch.rotation.y = 0.28;
  group.add(westStarArch);
  if (typeof westStarArch.update === 'function') archAnimators.push(westStarArch);

  // 3.3 山脊风车（10.0, plateauTopY, -13.6, scale 0.66, rotY -0.24）门套哥特石拱去方块化
  const millCrestY = sampleHillHeight(10.0, -13.6);
  const millBaseY = millCrestY - 0.32;
  const millDoorArch = H.createExtrudedGothicArch(tracker, {
    width: 0.78,
    height: 1.24,
    frameWidth: 0.13,
    depth: 0.18,
    springRatio: 0.58,
    color: 0xc2d3e6,
    accentColor: 0xe8c776,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  // 原风车木门局部坐标 (0, 0.85, 2.52) × 0.66 = (0, 0.56, 1.66)，旋转 ry = -0.24 精准贴合正立面
  const doorOffsetZ = 1.68;
  millDoorArch.position.set(
    10.0 - Math.sin(0.24) * doorOffsetZ,
    millBaseY + 0.04,
    -13.6 + Math.cos(0.24) * doorOffsetZ
  );
  millDoorArch.rotation.y = -0.24;
  group.add(millDoorArch);
  if (typeof millDoorArch.update === 'function') archAnimators.push(millDoorArch);

  // 3.4 迎风圆石台（5.5, 0, -0.6）北弧低矮冰霜雕石压顶与 4 根符文界桩（高度 <= 0.62m，零挡天空）
  const daisTrimGroup = new THREE.Group();
  daisTrimGroup.position.set(5.5, 0, -0.6);
  const daisArcRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.78, 0.095, 8, 28, Math.PI * 1.16)),
    frostStoneMat
  );
  daisArcRing.rotation.x = Math.PI * 0.5;
  daisArcRing.rotation.z = -Math.PI * 0.08;
  daisArcRing.position.y = 0.22;
  daisTrimGroup.add(daisArcRing);

  const bollardBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.145, 0.52, 6));
  const bollardCapGeo = tracker.geo(new THREE.ConeGeometry(0.135, 0.12, 6));
  const bollardRuneGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));
  [-2.62, -2.02, -1.12, -0.52].forEach((ang) => {
    const bx = Math.cos(ang) * 1.88;
    const bz = Math.sin(ang) * 1.88;
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const body = new THREE.Mesh(bollardBodyGeo, frostStoneMat);
    body.position.y = 0.26;
    const cap = new THREE.Mesh(bollardCapGeo, snowCapMat);
    cap.position.y = 0.58;
    const rune = new THREE.Mesh(bollardRuneGeo, runeGlowMat);
    rune.position.set(0, 0.36, 0.12);
    bg.rotation.y = -ang + Math.PI * 0.5;
    bg.add(body, cap, rune);
    daisTrimGroup.add(bg);
  });
  group.add(daisTrimGroup);

  // 3.5 风动北境蓝银纹章帷旗（H.createDrapedFabricBanner，4 面分布于风车台、桥门与北风堡径）
  const bannerPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.052, 3.35, 8));
  const bannerBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.19, 0.24, 8));
  const bannerTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));

  const bannerSpecs = [
    // 山脊风车石坡台左右翼蓝银纹章旗
    { x: 7.45, y: sampleHillHeight(7.45, -12.45) - 0.14, z: -12.45, ry: -0.18, w: 0.74, h: 2.05, p: '#1658eb', a: '#e8c776', emblem: 'crystal' },
    { x: 12.55, y: sampleHillHeight(12.55, -12.75) - 0.14, z: -12.75, ry: -0.30, w: 0.74, h: 2.05, p: '#1e40af', a: '#e8c776', emblem: 'crest' },
    // 跨溪木桥北岸星拱门左侧迎风旗
    { x: -8.08, y: sampleHillHeight(-8.08, -7.88) - 0.14, z: -7.88, ry: 0.16, w: 0.64, h: 1.82, p: '#1658eb', a: '#bae6fd', emblem: 'crystal' },
    // 东侧北风堡方向古路牌旁迎风旗（坐落坡缘 z = -2.25，绝不挡行道）
    { x: 17.55, y: 0, z: -2.25, ry: -0.26, w: 0.62, h: 1.78, p: '#1d4ed8', a: '#fde68a', emblem: 'fleur' },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(bs.x, bs.y, bs.z);
    pg.rotation.y = bs.ry;

    const pole = new THREE.Mesh(bannerPoleGeo, ironMat);
    pole.position.y = 1.66;
    const base = new THREE.Mesh(bannerBaseGeo, frostStoneMat);
    base.position.y = 0.12;
    const tip = new THREE.Mesh(bannerTipGeo, goldMat);
    tip.position.y = 3.40;
    pg.add(pole, base, tip);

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
    banner.position.set(0, 3.12, 0.10);
    pg.add(banner);
    group.add(pg);
    bannerAnimators.push({ banner, phase: i * 1.35 });
  }

  /* ==========================================================================
   * 【R4】地坪星河融雪水镜扎根（4 处高反光有机积水镜面 + 全面接触阴影去悬浮）
   * ========================================================================== */

  // 4.1 4 处避开出口、石板路、石台与核心小景的高反光星镜水洼
  const puddleSpecs = [
    // 中央星河水镜（介于观象架 -1.25 与野营铁壶 +2.75 之间，hero 与 props 镜头皆清澈映星！）
    { x: 0.78, z: -1.78, rx: 1.18, rz: 0.58, col: 0x7dd3fc, baseOp: 0.74, seed: 19 },
    // 东溪岸极光水镜（介于迎风石台 5.5 与绞盘 11.2 之间）
    { x: 8.45, z: -1.72, rx: 1.42, rz: 0.68, col: 0x93c5fd, baseOp: 0.72, seed: 31 },
    // 西草甸星露水洼（澄岚出口东侧）
    { x: -10.15, z: 1.52, rx: 1.38, rz: 0.72, col: 0xa5b4fc, baseOp: 0.68, seed: 47 },
    // 东草甸融雪水洼（迎风石台东南侧）
    { x: 9.15, z: 1.56, rx: 1.48, rz: 0.74, col: 0xbae6fd, baseOp: 0.70, seed: 61 },
  ];

  const glintGeo = tracker.geo(new THREE.CircleGeometry(0.55, 16));
  glintGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: ps.baseOp,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.024,
    });
    puddle.position.set(ps.x, 0, ps.z);
    group.add(puddle);

    // 水洼中央星辉反光微晕（令星夜水镜呈现倒映银河的柔光）
    const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: ps.col,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(ps.x, 0.029, ps.z);
    glint.scale.set(ps.rx * 1.45, 1, ps.rz * 1.45);
    group.add(glint);

    puddleEntries.push({
      puddle,
      glintMat,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOp: ps.baseOp,
      phase: i * 1.6,
      lastStepRipple: -10,
    });
  }

  // 4.2 原场景既有全部立柱、石灯、长椅、石台、绞盘、木篱笆与路牌的接地接触阴影
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0b1526,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const gY = 0.011;
  // 4 盏南岸古朴石灯笼
  [[-18.4, 0.85], [-7.75, -2.55], [-4.65, -2.55], [13.4, -2.6]].forEach(([lx, lz]) => {
    addShadow(lx, gY, lz, 1.24, 1.24, 0.42, 'oval');
  });
  // 牧羊人旧长椅 & 风铃木标桩 & 霁馆竹灯标桩 & 北风堡路牌
  addShadow(-5.0, gY, -2.05, 2.45, 1.15, 0.42, 'rect');
  addShadow(-4.8, gY, -2.35, 0.96, 0.96, 0.38, 'oval');
  addShadow(-16.1, gY, -2.55, 0.92, 0.92, 0.38, 'oval');
  addShadow(18.1, gY, -1.4, 1.05, 1.05, 0.38, 'oval');
  addShadow(17.55, gY, -2.25, 0.92, 0.92, 0.38, 'oval');
  // 牧笛木桩 & 迎风圆石台 & 风车绞盘 & 发光鹅卵石堆
  addShadow(-3.2, gY, 0.4, 1.15, 1.15, 0.40, 'oval');
  addShadow(5.5, gY, -0.6, 4.25, 4.25, 0.44, 'oval');
  addShadow(11.2, gY, -1.4, 1.55, 1.35, 0.42, 'rect');
  addShadow(-8.2, gY, -1.4, 1.18, 1.05, 0.38, 'oval');
  // 溪岸两段乡村木篱笆条状接触阴影
  addShadow(-0.3, gY, -2.62, 5.4, 0.65, 0.34, 'rect');
  addShadow(11.0, gY, -2.62, 6.0, 0.65, 0.34, 'rect');

  /* ==========================================================================
   * 【R7】中近景漫山萤尾与星溪光尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    // 星尘浅溪上方暖青/香槟金光尘
    {
      x: 0.0, y: 2.35, z: -4.6, rz: -0.10,
      opts: { count: isSoftware ? 46 : 76, width: 16.0, height: 4.4, depth: 4.2, colors: [0xd9f99d, 0xfef08a, 0x7dd3fc, 0xe0f2fe], size: 21, opacity: 0.72, speed: 0.30, seed: 801 },
    },
    // 迎风圆石台与东草坡轻盈风尘
    {
      x: 5.5, y: 2.85, z: -1.1, rz: 0.14,
      opts: { count: isSoftware ? 36 : 56, width: 6.4, height: 4.8, depth: 3.8, colors: [0x7dd3fc, 0xe0f2fe, 0xfef08a, 0xa7f3d0], size: 20, opacity: 0.68, speed: 0.34, seed: 802 },
    },
    // 跨溪木桥与西草坡萤尾星尘
    {
      x: -6.2, y: 2.45, z: -2.9, rz: -0.14,
      opts: { count: isSoftware ? 36 : 56, width: 7.2, height: 4.4, depth: 4.0, colors: [0xd9f99d, 0xbae6fd, 0xfde68a, 0xc7d2fe], size: 20, opacity: 0.68, speed: 0.28, seed: 803 },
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
   * 【动态更新循环】update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor ?? 1.0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 迎风石台符文界桩随夜色与雷电柔和呼吸
    runeGlowMat.emissiveIntensity = 0.65 + dusk * 0.45 + night * 0.95 + lightning * 0.85
      + Math.sin(elapsed * 2.2) * 0.14;

    // 2. 前景风动星光草丛、银蓝霜花藤与寒松斜探枝桠柔和摇曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.014 + wind * 0.032;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.1 + wind * 1.35) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.82 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 精雕五瓣星光花簇随风轻摆与星夜呼吸
    const flowerSway = 0.06 + wind * 0.12;
    const flowerGlow = 0.52 + dusk * 0.45 + night * 0.72;
    for (let i = 0; i < refinedFlowers.length; i++) {
      const rf = refinedFlowers[i];
      rf.group.rotation.z = Math.sin(elapsed * (2.0 + wind * 2.4) + rf.phase + rf.baseX * 0.22) * flowerSway;
    }
    if (refinedFlowers.petalMats) {
      for (let i = 0; i < refinedFlowers.petalMats.length; i++) {
        const pulse = 0.88 + 0.14 * Math.sin(elapsed * 2.6 + i * 1.4);
        refinedFlowers.petalMats[i].emissiveIntensity = flowerGlow * pulse;
        refinedFlowers.spriteMats[i].opacity = Math.min(0.65, (0.18 + night * 0.26 + dusk * 0.12) * pulse);
      }
    }

    // 4. 北境蓝银纹章帷旗迎风舒展
    const bannerStrength = 0.48 + wind * 1.55;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 5. 4 处星河融雪水镜联动雨涟漪、星辉反光与主角踏水涟漪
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
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.70 + rain * 0.36 + night * 0.12));
      }
      pe.glintMat.opacity = Math.min(
        0.58,
        (0.16 + night * 0.24 + dusk * 0.10 + lightning * 0.18) * (0.86 + 0.14 * Math.sin(elapsed * 2.4 + pe.phase))
      );
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 6. 中近景星辉光尘与哥特石拱更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    for (let i = 0; i < archAnimators.length; i++) {
      archAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < replacedPlaceholders.length; i++) {
      try {
        replacedPlaceholders[i].obj.visible = replacedPlaceholders[i].prevVisible;
      } catch (_) {}
    }
    replacedPlaceholders.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    archAnimators.length = 0;
    refinedFlowers.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
