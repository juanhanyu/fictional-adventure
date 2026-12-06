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
 *  3. 深窖中远景实景视差层（z = -6.8 ~ -10.0）：暗青石廊地坪、深顶石盖、
 *     纵深剪影石墩拱肋与微光寒雾酒桶轮廓（完整留空视野展现 cellar_far.webp 吊灯与深廊）；
 *  4. 自定义 GLSL 深窖远廊轻薄寒雾幕 + 拱口/气窗轻盈体积光尘（H.createSunbeamDustMotes），
 *     全层 0 新增 PointLight，零每帧 GC。
 */

const BACK_WALL_FRONT_Z = -5.80;
const REVEAL_BACK_Z = -6.92;
const REVEAL_DEPTH = BACK_WALL_FRONT_Z - REVEAL_BACK_Z; // 1.12m 厚石拱券纵深

// 严密对齐 cellar.js 6 根石墩 [-14.2, -8.8, -3.4, 2.0, 7.4, 12.6] 之间的五跨深窖拱廊洞口
// 旧后墙透气窗由本层可逆隐藏并迁移至实体西外墙高处，杜绝隔墙窗洞与 2 号拱框穿模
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
  // 1. 探测 cellar.js 后墙、踢脚石台、桶形拱顶后垂边、薄圆环与旧后墙透气窗，执行可逆五跨开拱
  // =========================================================================
  const found = {
    backWall: null,
    plinthBack: null,
    vaultCeiling: null,
    blindRings: [],
    backWallVent: null,
    backWallVentShaft: null,
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;

      // 优先探测旧后墙透气窗分组（已被深窖远廊取代，避免穿撞 2 号拱框与室外穿帮）
      if (obj.name === 'cellar_back_wall_vent') {
        found.backWallVent = obj;
        return;
      }
      if (!found.backWallVent && obj.isGroup && obj !== built.group) {
        obj.getWorldPosition(tmpWorld);
        if (
          Math.abs(tmpWorld.x - (-2.15)) < 0.22 &&
          Math.abs(tmpWorld.y - 5.72) < 0.22 &&
          Math.abs(tmpWorld.z - (-5.78)) < 0.22
        ) {
          found.backWallVent = obj;
          return;
        }
      }

      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      if (
        obj.name === 'cellar_back_wall_vent_shaft' ||
        (
          !found.backWallVentShaft &&
          obj.userData && obj.userData.isVolumetricShaft &&
          Math.abs(tmpWorld.x - (-2.15)) < 0.28 &&
          Math.abs(tmpWorld.z - (-3.35)) < 0.35
        )
      ) {
        found.backWallVentShaft = obj;
        return;
      }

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
    color: 0x5c687c,
    map: wetFloorSpec ? cloneRepeatTex(wetFloorSpec.map, 7, 1.6, true) : null,
    bumpMap: cloneRepeatTex(cobbleBump, 7, 1.6, false),
    bumpScale: 0.018,
    roughnessMap: wetFloorSpec
      ? cloneRepeatTex(wetFloorSpec.roughnessMap, 7, 1.6, false)
      : cloneRepeatTex(cobbleRough, 7, 1.6, false),
    roughness: 0.66,
    metalness: 0.05,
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

      // 拱顶楔形雕石拱心石（替代尖刺落栅短齿，完整留空五跨远景视野）
      const apexKeystone = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.32, 0.34, REVEAL_DEPTH + 0.08)),
        revealStoneMat
      );
      apexKeystone.position.set(bay.cx, bay.apexY + 0.02, revealCenterZ);

      group.add(jambL, jambR, capL, capR, soffitMesh, thresh, apexKeystone);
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

  // 1d. P0-2 修复：可逆隐藏被深窖远廊取代的旧后墙透气窗与光束，并在实体西外墙高处重建
  //     （x = -16.46, y = 5.38, z = 1.45，位于长廊暗阶门拱顶上方 1.56m，严避厨房门与全部拱框）
  let westVentGlowMat = null;
  let westVentShaft = null;
  if (found.backWallVent) hideTemporarily(found.backWallVent);
  if (found.backWallVentShaft) hideTemporarily(found.backWallVentShaft);

  if (found.backWall) {
    const westVentGroup = new THREE.Group();
    westVentGroup.name = 'cellar_west_wall_vent';
    westVentGroup.position.set(-16.46, 5.38, 1.45);
    westVentGroup.rotation.y = Math.PI * 0.5;

    const ventOuterShape = new THREE.Shape();
    ventOuterShape.moveTo(-0.78, -0.36);
    ventOuterShape.lineTo(0.78, -0.36);
    ventOuterShape.lineTo(0.78, 0.04);
    ventOuterShape.absarc(0, 0.04, 0.78, 0, Math.PI, false);
    ventOuterShape.closePath();

    const ventHole = new THREE.Path();
    ventHole.moveTo(-0.56, -0.22);
    ventHole.lineTo(0.56, -0.22);
    ventHole.lineTo(0.56, 0.04);
    ventHole.absarc(0, 0.04, 0.56, 0, Math.PI, false);
    ventHole.closePath();
    ventOuterShape.holes.push(ventHole);

    const westSurroundGeo = tracker.geo(new THREE.ExtrudeGeometry(ventOuterShape, {
      depth: 0.30,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.032,
      bevelSegments: 2,
      curveSegments: 16,
    }));
    westSurroundGeo.translate(0, 0, -0.30);
    const westSurround = new THREE.Mesh(westSurroundGeo, revealStoneMat);

    const westSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.13, 0.40)), revealStoneMat);
    westSill.position.set(0, -0.38, -0.08);

    const westCavityMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1c2536,
      roughness: 0.94,
      metalness: 0.04,
      side: THREE.BackSide,
    }));
    const westCavity = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.86, 0.44)), westCavityMat);
    westCavity.position.set(0, 0.12, -0.24);

    const westOpenShape = new THREE.Shape();
    westOpenShape.moveTo(-0.57, -0.23);
    westOpenShape.lineTo(0.57, -0.23);
    westOpenShape.lineTo(0.57, 0.04);
    westOpenShape.absarc(0, 0.04, 0.57, 0, Math.PI, false);
    westOpenShape.closePath();
    const westBackGeo = tracker.geo(new THREE.ShapeGeometry(westOpenShape, 16));
    westVentGlowMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uOpacity: { value: 0.36 },
        uTint: { value: new THREE.Color(0x88b4e8) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vPos;
        void main() {
          vPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform vec3 uTint;
        varying vec2 vPos;
        void main() {
          float nx = vPos.x / 0.57;
          float ny = (vPos.y + 0.23) / 0.84;
          float center = 1.0 - smoothstep(0.14, 1.08, length(vec2(nx * 0.84, (ny - 0.52) * 1.15)));
          float skyGrad = smoothstep(0.0, 0.95, ny);
          vec3 deepNight = vec3(0.09, 0.15, 0.27);
          vec3 col = mix(deepNight, uTint, 0.35 + 0.62 * center * skyGrad);
          float alpha = clamp((0.45 + 0.55 * center) * uOpacity, 0.0, 0.88);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const westBack = new THREE.Mesh(westBackGeo, westVentGlowMat);
    westBack.position.set(0, 0, -0.38);

    const grilleZ = -0.14;
    [-0.28, 0, 0.28].forEach((gx) => {
      const topY = 0.04 + Math.sqrt(Math.max(0.01, 0.55 * 0.55 - gx * gx));
      const barH = topY + 0.23;
      const vBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, barH, 6)), deepIronMat);
      vBar.position.set(gx, -0.23 + barH * 0.5, grilleZ);
      const boss = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.040, 0.040, 0.040)), deepIronMat);
      boss.position.set(gx, 0.06, grilleZ);
      westVentGroup.add(vBar, boss);
    });
    const westTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.030, 0.030)), deepIronMat);
    westTransom.position.set(0, 0.06, grilleZ);
    const westArchBar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.52, 0.015, 6, 18, Math.PI)), deepIronMat);
    westArchBar.position.set(0, 0.04, grilleZ);

    westVentGroup.add(westSurround, westSill, westCavity, westBack, westTransom, westArchBar);
    group.add(westVentGroup);

    if (typeof H.createVolumetricShaft === 'function') {
      westVentShaft = H.createVolumetricShaft(tracker, {
        topR: 0.34,
        botR: 1.25,
        height: 6.4,
        color: 0x9ec5f8,
        opacity: 0.052,
      });
      westVentShaft.mesh.position.set(-14.1, 3.05, 1.45);
      westVentShaft.mesh.rotation.set(0, 0, 0.72);
      group.add(westVentShaft.mesh);
    }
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

  // 3c. 远廊中轴保持通透，完整呈现 cellar_far.webp 的纵深拱廊与远景魔晶吊灯，不叠加白色八面体遮挡件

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
      uMistColor: { value: new THREE.Color(0x365278) },
      uHighlightColor: { value: new THREE.Color(0x5b8bc0) },
      uOpacity: { value: 0.10 },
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
        float w1 = sin(vUv.x * 11.0 - uTime * 0.22) * cos(vUv.y * 4.5 + uTime * 0.14);
        float w2 = sin(vUv.x * 19.0 + uTime * 0.30 - vUv.y * 6.0);
        float swirl = 0.55 + 0.25 * w1 + 0.20 * w2;
        float lowBand = smoothstep(0.42, 0.03, vUv.y);
        float edgeX = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
        float rightGlow = smoothstep(0.45, 0.92, vUv.x) * (0.4 + 0.6 * smoothstep(0.45, 0.10, vUv.y));
        vec3 col = mix(uMistColor, uHighlightColor, rightGlow * 0.45);
        col += vec3(0.55, 0.72, 0.92) * uLightning * 0.32;
        float alpha = lowBand * edgeX * swirl * uOpacity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.18));
      }
    `,
  }));

  const depthMistPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(38, 4.2)), depthMistMat);
  depthMistPlane.position.set(0, 1.65, -10.15);
  group.add(depthMistPlane);

  // 远廊拱口轻盈浮尘（克制尺寸与透明度，杜绝遮挡远景石拱与酒桶）
  const moteDensity = isSoftware ? 0.55 : 0.85;
  const moteSpecs = [
    { x: -0.68, y: 2.6, z: -7.3, w: 3.2, h: 3.8, d: 2.2, count: 28, colors: [0x93c5fd, 0xdbeafe, 0xf5deb3], seed: 611 },
    { x: 4.70, y: 2.7, z: -7.4, w: 3.4, h: 4.0, d: 2.2, count: 32, colors: [0x7dd3fc, 0xbae6fd, 0xe2e8f0], seed: 641 },
    { x: 10.00, y: 2.6, z: -7.3, w: 3.2, h: 3.8, d: 2.2, count: 28, colors: [0x7dd3fc, 0x93c5fd, 0xe0f2fe], seed: 677 },
    { x: -13.8, y: 3.45, z: 1.45, w: 2.2, h: 3.2, d: 1.8, count: 22, colors: [0xcbd5e1, 0xbae6fd, 0xfef3c7], seed: 701 },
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
      size: 12,
      opacity: 0.36,
      speed: 0.18,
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

    // 5b. 深窖远廊薄寒雾幕色彩与流速更新
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.65);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    depthMistMat.uniforms.uTime.value = elapsed;
    depthMistMat.uniforms.uMistColor.value.copy(tmpCol);
    depthMistMat.uniforms.uOpacity.value = 0.08 + fog * 0.07 + night * 0.03;
    depthMistMat.uniforms.uLightning.value = lightning;

    // 5c. 西外墙透气窗冷月辉光与柔和月光束昼夜联动
    if (westVentGlowMat) {
      westVentGlowMat.uniforms.uOpacity.value = Math.min(0.84, 0.30 + sun * 0.20 + lightning * 0.45);
      westVentGlowMat.uniforms.uTint.value.setHex(dusk > 0.4 ? 0xe0b484 : 0x88b4e8);
    }
    if (westVentShaft && typeof westVentShaft.setState === 'function') {
      const ventOp = 0.040 + sun * 0.032 + night * 0.028 + lightning * 0.16;
      westVentShaft.setState(dusk > 0.4 ? 0xf2c088 : 0x9ec5f8, ventOp, elapsed);
    }

    // 5d. 远廊轻盈体积浮尘更新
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
