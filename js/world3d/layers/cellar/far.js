/**
 * js/world3d/layers/cellar/far.js
 * R1 / R7 远景与深窖纵深层 — 公爵府 · 拱窟地下酒窖（cellar）
 *
 * 严格零外部模块引入约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 *  1. 无损探测 cellar.js 既有后墙、踢脚台、后壁薄圆环与桶形穹顶后垂裙边，
 *     替换为精确五跨尖拱透视廊壁与 1.14m 厚石砌深拱券内衬（dispose 100% 复原）；
 *  2. 挂载曲面全景画幅 assets/world3d/backdrops/cellar_far.webp（严置于 z = -13.0，零穿墙），
 *     精准对齐地平线与五跨石拱构图，拉出幽深石拱酒廊与冷蓝幽光的空气透视；
 *  3. 深窖中远景实景视差层（z = -6.8 ~ -10.0）：湿润暗青石廊地坪、深顶石盖、
 *     纵深剪影石墩拱肋、幽蓝悬垂魔晶灯串与微光寒雾酒桶轮廓；
 *  4. 自定义 GLSL 深窖贴地寒雾幕 + 拱口/气窗体积冰蓝光尘（H.createSunbeamDustMotes），
 *     全层 0 新增 PointLight，零每帧 GC。
 */

const BACK_WALL_FRONT_Z = -5.80;
const REVEAL_BACK_Z = -6.92;
const REVEAL_DEPTH = BACK_WALL_FRONT_Z - REVEAL_BACK_Z; // 1.12m 厚石拱券纵深

// 严密对齐 cellar.js 6 根石墩 [-14.2, -8.8, -3.4, 2.0, 7.4, 12.6] 之间的五跨深窖拱廊洞口
// 其中 Bay 2（cx = -0.68）拱肩高度经三角校核严格低于高气窗 ventGroup（x∈[-3.06,-1.34], y>=5.16）
const GALLERY_BAYS = [
  { id: 'bay0', cx: -11.50, halfW: 1.66, springY: 3.55, apexY: 5.42 },
  { id: 'bay1', cx: -6.10, halfW: 1.66, springY: 3.55, apexY: 5.42 },
  { id: 'bay2', cx: -0.68, halfW: 1.60, springY: 3.40, apexY: 5.28 },
  { id: 'bay3', cx: 4.70, halfW: 1.70, springY: 3.60, apexY: 5.55 },
  { id: 'bay4', cx: 10.00, halfW: 1.64, springY: 3.55, apexY: 5.44 },
];

const ARCH_PIER_XS = [-14.2, -8.8, -3.4, 2.0, 7.4, 12.6];

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const camMeta = (sceneMeta && sceneMeta.camera) || { minX: -10.5, maxX: 10.5 };
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'cellar_layer_far';

  // 记录全部对 built.group 的可逆改动，于 dispose() 100% 无损复原
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  function cloneRepeatTex(tex, rx, ry, srgb = false) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    if (srgb && 'SRGBColorSpace' in THREE) c.colorSpace = THREE.SRGBColorSpace;
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  // =========================================================================
  // 1. 探测 cellar.js 后墙、踢脚石台、桶形拱顶后垂边与薄圆环，执行可逆五跨开拱
  // =========================================================================
  const found = {
    backWall: null,
    plinthBack: null,
    vaultCeiling: null,
    blindRings: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      if (gType === 'BoxGeometry') {
        if (
          Math.abs((p.width || 0) - 36.4) < 0.25 &&
          Math.abs((p.height || 0) - 8.6) < 0.25 &&
          Math.abs(tmpWorld.z - (-6.2)) < 0.25
        ) {
          found.backWall = obj;
          return;
        }
        if (
          Math.abs((p.width || 0) - 36.0) < 0.25 &&
          Math.abs((p.height || 0) - 0.62) < 0.12 &&
          Math.abs(tmpWorld.z - (-5.65)) < 0.2
        ) {
          found.plinthBack = obj;
          return;
        }
      }

      if (
        gType === 'CylinderGeometry' &&
        Math.abs((p.radiusTop || 0) - 6.35) < 0.2 &&
        Math.abs((p.height || 0) - 36.2) < 0.4
      ) {
        found.vaultCeiling = obj;
        return;
      }

      if (
        gType === 'TorusGeometry' &&
        Math.abs((p.radius || 0) - 1.85) < 0.12 &&
        Math.abs(tmpWorld.y - 3.85) < 0.2 &&
        Math.abs(tmpWorld.z - (-5.72)) < 0.2
      ) {
        found.blindRings.push(obj);
      }
    });
  }

  // PBR 微浮雕共享材质（仅限合法 worldTex PBR 键，全部纳入 tracker）
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const cobbleBump = worldTex && worldTex.bumps ? worldTex.bumps.cobble : null;
  const cobbleRough = worldTex && worldTex.roughness ? worldTex.roughness.cobble : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x586478,
    bumpMap: cloneRepeatTex(ashlarBump, 1.8, 2.6, false),
    bumpScale: 0.036,
    roughnessMap: cloneRepeatTex(ashlarRough, 1.8, 2.6, false),
    roughness: 0.84,
    metalness: 0.07,
    side: THREE.DoubleSide,
  }));

  const deepPierMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b485e,
    bumpMap: ashlarBump,
    bumpScale: 0.028,
    roughnessMap: ashlarRough,
    roughness: 0.88,
    metalness: 0.06,
  }));

  const deepVaultCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263144,
    roughness: 0.94,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  const deepIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    bumpMap: ironBump,
    bumpScale: 0.015,
    roughnessMap: ironRough,
    roughness: 0.46,
    metalness: 0.84,
  }));

  const wetFloorSpec = worldTex && typeof worldTex.wetCobble === 'function' ? worldTex.wetCobble() : null;
  const deepFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x62748e,
    map: wetFloorSpec ? cloneRepeatTex(wetFloorSpec.map, 11, 2.4, true) : null,
    bumpMap: cloneRepeatTex(cobbleBump, 11, 2.4, false),
    bumpScale: 0.022,
    roughnessMap: wetFloorSpec
      ? cloneRepeatTex(wetFloorSpec.roughnessMap, 11, 2.4, false)
      : cloneRepeatTex(cobbleRough, 11, 2.4, false),
    roughness: 0.36,
    metalness: 0.18,
  }));

  // 采样单段二次贝塞尔尖拱曲线（供开孔轮廓与厚石拱券顶内衬共用，严丝合缝）
  function samplePointedArch(bay, halfSteps = 8) {
    const pts = [];
    const rise = bay.apexY - bay.springY;
    const ctrlY = bay.springY + rise * 0.62;
    for (let i = 0; i <= halfSteps; i++) {
      const t = i / halfSteps;
      const omt = 1 - t;
      const x = omt * omt * (bay.cx - bay.halfW) + 2 * omt * t * (bay.cx - bay.halfW) + t * t * bay.cx;
      const y = omt * omt * bay.springY + 2 * omt * t * ctrlY + t * t * bay.apexY;
      pts.push([x, y]);
    }
    for (let i = 1; i <= halfSteps; i++) {
      const t = i / halfSteps;
      const omt = 1 - t;
      const x = omt * omt * bay.cx + 2 * omt * t * (bay.cx + bay.halfW) + t * t * (bay.cx + bay.halfW);
      const y = omt * omt * bay.apexY + 2 * omt * t * ctrlY + t * t * bay.springY;
      pts.push([x, y]);
    }
    return pts;
  }

  function buildArchSoffitGeo(bay, zFront, zBack) {
    const curvePts = samplePointedArch(bay, 8);
    const segs = curvePts.length - 1;
    const positions = new Float32Array((segs + 1) * 2 * 3);
    const uvs = new Float32Array((segs + 1) * 2 * 2);
    const indices = [];

    for (let i = 0; i <= segs; i++) {
      const [px, py] = curvePts[i];
      const u = i / segs;
      const vIdx = i * 2;
      positions[vIdx * 3] = px;
      positions[vIdx * 3 + 1] = py;
      positions[vIdx * 3 + 2] = zFront;
      uvs[vIdx * 2] = u * 2.4;
      uvs[vIdx * 2 + 1] = 0;

      positions[(vIdx + 1) * 3] = px;
      positions[(vIdx + 1) * 3 + 1] = py;
      positions[(vIdx + 1) * 3 + 2] = zBack;
      uvs[(vIdx + 1) * 2] = u * 2.4;
      uvs[(vIdx + 1) * 2 + 1] = 1;

      if (i < segs) {
        const a = vIdx;
        const b = vIdx + 1;
        const c = vIdx + 2;
        const d = vIdx + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // 1a. 精准五跨尖拱透视后墙（单一非自交外轮廓，严格 1:1 复原原石墙 UV）
  if (found.backWall) {
    hideTemporarily(found.backWall);
    for (let i = 0; i < found.blindRings.length; i++) {
      hideTemporarily(found.blindRings[i]);
    }

    const wallMinX = -18.2;
    const wallMaxX = 18.2;
    const wallWidth = wallMaxX - wallMinX;
    const wallHeight = 8.6;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, 0);
    for (let i = 0; i < GALLERY_BAYS.length; i++) {
      const bay = GALLERY_BAYS[i];
      const rise = bay.apexY - bay.springY;
      const ctrlY = bay.springY + rise * 0.62;
      wallShape.lineTo(bay.cx - bay.halfW, 0);
      wallShape.lineTo(bay.cx - bay.halfW, bay.springY);
      wallShape.quadraticCurveTo(bay.cx - bay.halfW, ctrlY, bay.cx, bay.apexY);
      wallShape.quadraticCurveTo(bay.cx + bay.halfW, ctrlY, bay.cx + bay.halfW, bay.springY);
      wallShape.lineTo(bay.cx + bay.halfW, 0);
    }
    wallShape.lineTo(wallMaxX, 0);
    wallShape.lineTo(wallMaxX, wallHeight);
    wallShape.lineTo(wallMinX, wallHeight);
    wallShape.closePath();

    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 16));
    const pos = wallGeo.attributes.position;
    const uv = wallGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - wallMinX) / wallWidth, pos.getY(i) / wallHeight);
    }
    uv.needsUpdate = true;

    // 复用原后墙材质（绝不交给 tracker 销毁）
    const frontFace = new THREE.Mesh(wallGeo, found.backWall.material);
    frontFace.position.set(0, 0, BACK_WALL_FRONT_Z);
    frontFace.receiveShadow = true;
    group.add(frontFace);

    // 背面实体暗石封背，杜绝斜视漏边
    const backFace = new THREE.Mesh(wallGeo, deepPierMat);
    backFace.position.set(0, 0, REVEAL_BACK_Z);
    group.add(backFace);

    // 为全部五跨拱门构建 1.12m 厚石砌侧壁、弧形拱券内衬、阶石门槛与拱顶短铁栅齿
    const revealCenterZ = (BACK_WALL_FRONT_Z + REVEAL_BACK_Z) * 0.5;
    const jambThick = 0.14;
    const capGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.18, REVEAL_DEPTH + 0.08));

    for (let i = 0; i < GALLERY_BAYS.length; i++) {
      const bay = GALLERY_BAYS[i];
      const jambGeo = tracker.geo(new THREE.BoxGeometry(jambThick, bay.springY + 0.04, REVEAL_DEPTH));

      const jambL = new THREE.Mesh(jambGeo, revealStoneMat);
      jambL.position.set(bay.cx - bay.halfW - jambThick * 0.45, bay.springY * 0.5, revealCenterZ);
      const jambR = new THREE.Mesh(jambGeo, revealStoneMat);
      jambR.position.set(bay.cx + bay.halfW + jambThick * 0.45, bay.springY * 0.5, revealCenterZ);

      const capL = new THREE.Mesh(capGeo, revealStoneMat);
      capL.position.set(bay.cx - bay.halfW - 0.02, bay.springY - 0.04, revealCenterZ);
      const capR = new THREE.Mesh(capGeo, revealStoneMat);
      capR.position.set(bay.cx + bay.halfW + 0.02, bay.springY - 0.04, revealCenterZ);

      const soffitMesh = new THREE.Mesh(buildArchSoffitGeo(bay, BACK_WALL_FRONT_Z + 0.02, REVEAL_BACK_Z - 0.02), revealStoneMat);

      // 拱门底沿磨损青石门槛石条
      const thresh = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(bay.halfW * 2 + 0.18, 0.075, REVEAL_DEPTH + 0.16)),
        revealStoneMat
      );
      thresh.position.set(bay.cx, 0.035, revealCenterZ);
      thresh.receiveShadow = true;

      // 拱顶悬垂锻铁落栅短齿（强化城堡酒窖建筑韵味，同时完整留空 90% 远景视野）
      const portcullisBar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(bay.halfW * 1.48, 0.06, 0.06)),
        deepIronMat
      );
      portcullisBar.position.set(bay.cx, bay.apexY - 0.72, revealCenterZ + 0.05);

      group.add(jambL, jambR, capL, capR, soffitMesh, thresh, portcullisBar);

      for (let s = -2; s <= 2; s++) {
        const sx = bay.cx + s * (bay.halfW * 0.3);
        const spikeH = 0.52 - Math.abs(s) * 0.09;
        const spike = new THREE.Mesh(
          tracker.geo(new THREE.CylinderGeometry(0.018, 0.008, spikeH, 6)),
          deepIronMat
        );
        spike.position.set(sx, bay.apexY - 0.72 - spikeH * 0.32, revealCenterZ + 0.05);
        group.add(spike);
      }
    }
  }

  // 1b. 分段还原后墙踢脚石台（严密避开五跨拱洞通道）
  if (found.plinthBack) {
    hideTemporarily(found.plinthBack);
    const plinthSpans = [
      [-18.0, GALLERY_BAYS[0].cx - GALLERY_BAYS[0].halfW],
      [GALLERY_BAYS[0].cx + GALLERY_BAYS[0].halfW, GALLERY_BAYS[1].cx - GALLERY_BAYS[1].halfW],
      [GALLERY_BAYS[1].cx + GALLERY_BAYS[1].halfW, GALLERY_BAYS[2].cx - GALLERY_BAYS[2].halfW],
      [GALLERY_BAYS[2].cx + GALLERY_BAYS[2].halfW, GALLERY_BAYS[3].cx - GALLERY_BAYS[3].halfW],
      [GALLERY_BAYS[3].cx + GALLERY_BAYS[3].halfW, GALLERY_BAYS[4].cx - GALLERY_BAYS[4].halfW],
      [GALLERY_BAYS[4].cx + GALLERY_BAYS[4].halfW, 18.0],
    ];
    for (let i = 0; i < plinthSpans.length; i++) {
      const [x0, x1] = plinthSpans[i];
      const sw = x1 - x0;
      if (sw <= 0.1) continue;
      const seg = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(sw, 0.62, 0.42)),
        found.plinthBack.material
      );
      seg.position.set((x0 + x1) * 0.5, 0.31, -5.65);
      group.add(seg);
    }
  }

  // 1c. 可逆裁短桶形石拱顶后垂裙边（止于 z = -6.05, y = 6.72，严密封顶且绝不遮挡五跨深窖远景！）
  if (found.vaultCeiling) {
    hideTemporarily(found.vaultCeiling);
    const trimmedVaultGeo = tracker.geo(
      new THREE.CylinderGeometry(6.35, 6.35, 36.2, 24, 1, true, 0, 2.56)
    );
    const trimmedVault = new THREE.Mesh(trimmedVaultGeo, found.vaultCeiling.material);
    trimmedVault.rotation.copy(found.vaultCeiling.rotation);
    trimmedVault.scale.copy(found.vaultCeiling.scale);
    trimmedVault.position.copy(found.vaultCeiling.position);
    group.add(trimmedVault);
  }

  // =========================================================================
  // 2. 深窖远景曲面全景画幅（assets/world3d/backdrops/cellar_far.webp）
  //    几何校核：width=44, curveRadius=78 => thetaMax=0.282 rad =>
  //    弧端前凸 deltaZ = (1 - cos(0.282)) * 78 = 3.08m；中心放 z = -13.2 =>
  //    弧端最前处 z = -10.12，严密退于 z = -9.6 剪影石墩之后，全幅零穿墙、零漏边。
  // =========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/cellar_far.webp',
    fallbackType: 'crypt',
    width: 44,
    height: 10.8,
    curveRadius: 78,
    fog: true,
    opacity: 1.0,
    tint: 0xecf4ff,
    edgeFade: false,
    emissiveIntensity: 0.78,
    parallax: 0.085,
    segsX: 36,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 3.35, -13.2);
  group.add(backdrop.group);

  // =========================================================================
  // 3. 中远景 3D 纵深酒廊构件（z = -6.9 ~ -9.9，赋予横移漫游真实立体视差）
  // =========================================================================
  const deepGalleryGroup = new THREE.Group();
  deepGalleryGroup.name = 'cellar_deep_gallery_parallax';
  group.add(deepGalleryGroup);

  // 3a. 延展湿润暗青石廊地坪 + 深顶暗石封盖（杜绝透过拱洞见空）
  const deepFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(40, 7.6)), deepFloorMat);
  deepFloor.rotation.x = -Math.PI * 0.5;
  deepFloor.position.set(0, -0.012, -9.85);
  deepFloor.receiveShadow = true;
  deepGalleryGroup.add(deepFloor);

  const deepCeiling = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(40, 7.6)), deepVaultCapMat);
  deepCeiling.rotation.x = Math.PI * 0.5;
  deepCeiling.position.set(0, 6.72, -9.85);
  deepGalleryGroup.add(deepCeiling);

  // 3b. 6 根纵深剪影石柱（严密对准主石墩 X 轴，绝不遮挡五跨拱洞中心视野）+ 横向暗拱肋
  const farPierGeo = tracker.geo(new THREE.BoxGeometry(0.92, 6.65, 0.92));
  const farPierPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.48, 1.24));
  const farPierCapGeo = tracker.geo(new THREE.BoxGeometry(1.2, 0.28, 1.2));
  const farVaultBeamGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.54, 3.2));

  for (let i = 0; i < ARCH_PIER_XS.length; i++) {
    const px = ARCH_PIER_XS[i];
    const fp = new THREE.Mesh(farPierGeo, deepPierMat);
    fp.position.set(px, 3.32, -9.55);
    const fBase = new THREE.Mesh(farPierPlinthGeo, deepPierMat);
    fBase.position.set(px, 0.24, -9.55);
    const fCap = new THREE.Mesh(farPierCapGeo, deepPierMat);
    fCap.position.set(px, 4.15, -9.55);
    const fBeam = new THREE.Mesh(farVaultBeamGeo, deepPierMat);
    fBeam.position.set(px, 5.95, -8.25);
    deepGalleryGroup.add(fp, fBase, fCap, fBeam);
  }

  // 3c. 远廊五盏悬垂冰蓝魔晶吊灯（0 PointLight，自发光晶核 + 冰青光晕，精准呼应 cellar_far.webp）
  const crystalCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f6ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 2.3,
    roughness: 0.14,
    metalness: 0.1,
  }));
  const chainGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 2.35, 6));
  const capConeGeo = tracker.geo(new THREE.ConeGeometry(0.18, 0.22, 6));
  const crystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.17, 0));
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const hangingLanterns = [];
  for (let i = 0; i < GALLERY_BAYS.length; i++) {
    const bay = GALLERY_BAYS[i];
    const lg = new THREE.Group();
    const ly = 4.22 + (i % 2) * 0.16;
    const lz = -8.45 - (i % 2) * 0.35;
    lg.position.set(bay.cx, ly, lz);

    const chain = new THREE.Mesh(chainGeo, deepIronMat);
    chain.position.y = 1.48;
    const hood = new THREE.Mesh(capConeGeo, deepIronMat);
    hood.position.y = 0.28;
    const botFinial = new THREE.Mesh(capConeGeo, deepIronMat);
    botFinial.rotation.x = Math.PI;
    botFinial.scale.set(0.55, 0.75, 0.55);
    botFinial.position.y = -0.34;

    const crystal = new THREE.Mesh(crystalGeo, crystalCoreMat);
    crystal.scale.set(0.88, 1.55, 0.88);
    crystal.position.y = -0.02;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: i <= 1 ? 0x93d5ff : 0x38bdf8,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.02;
    halo.scale.set(2.35, 2.35, 1);

    // 地面冷蓝微光倒影精灵（贴平远廊湿石板，增强纵深倒影连贯感）
    const reflMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const refl = new THREE.Sprite(reflMat);
    refl.position.set(bay.cx, 0.08, lz);
    refl.scale.set(2.8, 0.65, 1);
    deepGalleryGroup.add(refl);

    lg.add(chain, hood, botFinial, crystal, halo);
    deepGalleryGroup.add(lg);
    hangingLanterns.push({
      group: lg,
      crystal,
      haloMat,
      reflMat,
      phase: i * 1.42 + 0.5,
    });
  }

  // 3d. 左翼远廊深处隐约可见的陈酿巨桶剪影（位于 Bay 0/1 偏侧 z = -8.7，衔接左侧酒桶阵与画幅）
  const farBarrelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a281d,
    roughness: 0.86,
    metalness: 0.05,
  }));
  const farBarrelGeo = tracker.geo(new THREE.CylinderGeometry(0.84, 0.84, 1.65, 16));
  farBarrelGeo.rotateX(Math.PI * 0.5);
  const farHoopGeo = tracker.geo(new THREE.TorusGeometry(0.86, 0.032, 6, 18));

  [
    { x: -12.35, y: 1.05, z: -8.65, s: 1.05 },
    { x: -6.85, y: 1.02, z: -8.85, s: 0.98 },
  ].forEach((fb) => {
    const bg = new THREE.Group();
    bg.position.set(fb.x, fb.y, fb.z);
    bg.scale.setScalar(fb.s);
    bg.add(new THREE.Mesh(farBarrelGeo, farBarrelMat));
    [-0.55, 0.55].forEach((hz) => {
      const h = new THREE.Mesh(farHoopGeo, deepIronMat);
      h.position.z = hz;
      bg.add(h);
    });
    deepGalleryGroup.add(bg);
  });

  // =========================================================================
  // 4. 深窖寒雾过渡光幕（ShaderMaterial）与幽蓝地窖体积浮尘（H.createSunbeamDustMotes）
  // =========================================================================
  const depthMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0x4b7cb8) },
      uHighlightColor: { value: new THREE.Color(0x7dd3fc) },
      uOpacity: { value: 0.24 },
      uLightning: { value: 0 },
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
      uniform vec3 uMistColor;
      uniform vec3 uHighlightColor;
      uniform float uOpacity;
      uniform float uLightning;
      varying vec2 vUv;

      void main() {
        float w1 = sin(vUv.x * 13.0 - uTime * 0.24) * cos(vUv.y * 5.0 + uTime * 0.16);
        float w2 = sin(vUv.x * 23.0 + uTime * 0.34 - vUv.y * 7.0);
        float swirl = 0.55 + 0.25 * w1 + 0.20 * w2;
        // 底部浓郁衔接湿石板，上方通透确保清晰可见 cellar_far.webp 石拱与冰蓝吊灯
        float lowBand = smoothstep(0.68, 0.04, vUv.y);
        float edgeX = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
        float rightGlow = smoothstep(0.45, 0.92, vUv.x) * (0.4 + 0.6 * smoothstep(0.65, 0.12, vUv.y));
        vec3 col = mix(uMistColor, uHighlightColor, rightGlow * 0.55);
        col += vec3(0.75, 0.88, 1.0) * uLightning * 0.45;
        float alpha = lowBand * edgeX * swirl * uOpacity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.56));
      }
    `,
  }));

  const depthMistPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(38, 6.4)), depthMistMat);
  depthMistPlane.position.set(0, 2.75, -10.05);
  group.add(depthMistPlane);

  // 幽蓝地窖体积浮尘：分布在主要透视拱口与高气窗光柱下方
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const moteSpecs = [
    { x: -0.68, y: 2.6, z: -7.1, w: 3.4, h: 4.2, d: 2.4, count: 44, colors: [0x7dd3fc, 0xbae6fd, 0xffe4a8], seed: 611 },
    { x: 4.70, y: 2.7, z: -7.2, w: 3.8, h: 4.5, d: 2.6, count: 52, colors: [0x38bdf8, 0x7dd3fc, 0xe0f2fe], seed: 641 },
    { x: 10.00, y: 2.6, z: -7.1, w: 3.4, h: 4.3, d: 2.4, count: 44, colors: [0x38bdf8, 0x93c5fd, 0xe0f2fe], seed: 677 },
    { x: -2.20, y: 3.1, z: -3.55, w: 2.2, h: 4.4, d: 2.2, count: 34, colors: [0xbae6fd, 0xe0f2fe, 0x93c5fd], seed: 701 },
  ];
  const moteHandles = [];
  for (let i = 0; i < moteSpecs.length; i++) {
    const ms = moteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ms.count * moteDensity),
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: ms.colors,
      size: 20,
      opacity: 0.62,
      speed: 0.22,
      seed: ms.seed,
    });
    dm.group.position.set(ms.x, ms.y, ms.z);
    group.add(dm.group);
    moteHandles.push(dm);
  }

  // =========================================================================
  // 5. 零 GC 实时帧更新（响应昼夜、大雾、闪电、微风与相机 X 视差）
  // =========================================================================
  const colTintDawn = new THREE.Color(0xf2f7ff);
  const colTintDusk = new THREE.Color(0xf6e6dc);
  const colTintNight = new THREE.Color(0xdbeaff);
  const colMistDawn = new THREE.Color(0x6b95c9);
  const colMistDusk = new THREE.Color(0x5b6fa6);
  const colMistNight = new THREE.Color(0x3a649e);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.22;
    const lightning = e.lightningFlash || 0;

    // 5a. 曲面远景画幅平滑视差与清晰冷暖辉度补偿（大雾夜晚依然清晰深邃）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpCol.copy(colTintDawn);
      if (dusk > 0.01) tmpCol.lerp(colTintDusk, dusk * 0.55);
      if (night > 0.01) tmpCol.lerp(colTintNight, night * 0.72);
      backdrop.material.color.copy(tmpCol);
      backdrop.material.emissiveIntensity =
        0.74 + sun * 0.14 + dusk * 0.12 + night * 0.16 + lightning * 0.36;
    }

    // 5b. 远廊悬垂冰蓝魔晶灯微摆与呼吸辉光
    const lanternBreathBase = 0.82 + night * 0.24 + dusk * 0.14 + fog * 0.12;
    crystalCoreMat.emissiveIntensity = 2.0 + night * 0.55 + Math.sin(elapsed * 2.2) * 0.18;
    for (let i = 0; i < hangingLanterns.length; i++) {
      const hl = hangingLanterns[i];
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 2.6 + hl.phase);
      hl.group.rotation.z = Math.sin(elapsed * 0.85 + hl.phase) * (0.018 + wind * 0.025);
      hl.crystal.rotation.y = elapsed * 0.45 + hl.phase;
      hl.haloMat.opacity = Math.min(0.86, 0.52 * lanternBreathBase * pulse);
      hl.reflMat.opacity = Math.min(0.40, 0.20 * lanternBreathBase * pulse);
    }

    // 5c. 深窖贴地寒雾幕色彩与流速更新
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.65);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    depthMistMat.uniforms.uTime.value = elapsed;
    depthMistMat.uniforms.uMistColor.value.copy(tmpCol);
    depthMistMat.uniforms.uOpacity.value = 0.18 + fog * 0.16 + night * 0.06;
    depthMistMat.uniforms.uLightning.value = lightning;

    // 5d. 幽蓝地窖体积浮尘更新
    for (let i = 0; i < moteHandles.length; i++) {
      moteHandles[i].update(safeDt, elapsed, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
