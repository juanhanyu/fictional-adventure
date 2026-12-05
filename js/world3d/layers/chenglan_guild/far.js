/**
 * js/world3d/layers/chenglan_guild/far.js
 * 区域 8 · 澄岚镇冒险者公会大厅（chenglan_guild）远景与透窗深景层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R1 + R7）：
 * 1. 无损可逆高窗透景改造：隐藏被实心后墙遮挡的 backUpper 盒体，替换为带 3 扇精确半圆拱窗洞的
 *    同 UV 半木白灰墙面 + 0.48m 深石木窗洞内衬、拱券筒壁与双层外窗格，并将假窗面转为清透半透窗璃
 *    （dispose() 100% 恢复原后墙可见性与原窗璃材质属性）。
 * 2. 窗外全景微弧画幅 assets/world3d/backdrops/chenglan_guild_far.webp（严守全弧 z < -10.2，
 *    远离后墙 z = -6.38 绝不穿墙），联动澄岚江南水巷温润粉墙黛瓦与远山晨暮光影。
 * 3. 窗外中远景 3D 澄岚水巷飞檐黛瓦、暖灯河街木阁与苍翠冷松剪影（z ∈ [-9.6, -7.6]），赋予横移真实视差。
 * 4. 沿 3 扇高拱窗斜射入厅的丁达尔微尘光束（H.createSunbeamDustMotes）、高窗冷暖折射晕光与窗外轻盈飘尘
 *    （零新增 PointLight，零每帧 GC）。
 */

const BACK_WALL_FRONT_Z = -5.98;
const BACK_WALL_CENTER_Z = -6.18;

// 与 chenglan_guild.js 3 扇高拱格子窗完全对齐（wx: -12.9, -2.4, +7.9; y: 7.65）
const HIGH_ARCH_WINDOWS = [
  { x: -12.9, y: 7.65, halfW: 1.13, bottomY: 6.31, springY: 8.99, az: -0.14, shiftX: 1.05 },
  { x: -2.4, y: 7.65, halfW: 1.13, bottomY: 6.31, springY: 8.99, az: -0.05, shiftX: 0.38 },
  { x: 7.9, y: 7.65, halfW: 1.13, bottomY: 6.31, springY: 8.99, az: 0.12, shiftX: -0.85 },
];

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -10.8, maxX: 10.8 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_guild_layer_far';

  // dispose() 100% 恢复 chenglan_guild.js 原墙体可见性与原窗璃材质
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // ---------------------------------------------------------------------------
  // 1. 探测后墙上段 backUpper 与 3 扇高拱窗玻璃，执行无损可逆开孔与半透琉璃化
  // ---------------------------------------------------------------------------
  const found = {
    backUpper: null,
    windowMats: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    const seenMats = new Set();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 定位后墙上段 half-timber 白灰墙 BoxGeometry(36.4, 8.2, 0.4) @ (0, 6.85, -6.18)
      if (
        !found.backUpper &&
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 36.4) < 0.2 &&
        Math.abs((params.height || 0) - 8.2) < 0.2 &&
        Math.abs(tmpWorld.y - 6.85) < 0.2 &&
        Math.abs(tmpWorld.z - BACK_WALL_CENTER_Z) < 0.2
      ) {
        found.backUpper = obj;
        return;
      }

      // 定位 3 扇高拱窗的矩形主窗面与半圆拱玻璃面（共享每窗的 paneMat）
      if (
        (gType === 'PlaneGeometry' || gType === 'CircleGeometry') &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        tmpWorld.y > 6.5 &&
        Math.abs(tmpWorld.z - (-5.92)) < 0.28
      ) {
        if (!seenMats.has(obj.material)) {
          seenMats.add(obj.material);
          found.windowMats.push(obj.material);
        }
      }
    });
  }

  // PBR 窗洞内衬石木材质（共享 bumps/roughness 不入 tracker.tex）
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const plasterBump = worldTex && worldTex.bumps ? worldTex.bumps.plaster : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;

  const revealPlasterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9cbb5,
    bumpMap: plasterBump || ashlarBump,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.03,
    side: THREE.DoubleSide,
  }));
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9c9286,
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    roughnessMap: ashlarRough,
    roughness: 0.84,
    metalness: 0.05,
  }));
  const outerTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2517,
    bumpMap: walnutBump,
    bumpScale: 0.018,
    roughness: 0.72,
    metalness: 0.06,
  }));
  const outerIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.44,
    metalness: 0.82,
  }));
  const glassSheenMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0xffe6ba),
    emissiveIntensity: 0.08,
    roughness: 0.12,
    metalness: 0.04,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
  }));

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 1a. 重建带 3 扇精确半圆拱窗洞的 backUpper 墙面（1:1 保留半木白灰墙材质与 UV）
  if (found.backUpper) {
    hideTemporarily(found.backUpper);

    const wallMinX = -18.2;
    const wallWidth = 36.4;
    const wallMinY = 2.75;
    const wallHeight = 8.2;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    wallShape.lineTo(wallMinX, wallMinY + wallHeight);
    wallShape.closePath();

    const revealDepth = 0.50;
    const revealCenterZ = BACK_WALL_CENTER_Z - 0.01;
    const revealThick = 0.10;

    for (let i = 0; i < HIGH_ARCH_WINDOWS.length; i++) {
      const ws = HIGH_ARCH_WINDOWS[i];
      const hw = ws.halfW;
      const hole = new THREE.Path();
      hole.moveTo(ws.x - hw, ws.bottomY);
      hole.lineTo(ws.x - hw, ws.springY);
      hole.absarc(ws.x, ws.springY, hw, Math.PI, 0, true);
      hole.lineTo(ws.x + hw, ws.bottomY);
      hole.closePath();
      wallShape.holes.push(hole);

      // 厚实 0.50m 深石木窗洞内衬（两侧竖壁 + 底部石窗台板 + 上方半圆拱券筒壁）
      const rectH = ws.springY - ws.bottomY;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, rectH + 0.06, revealDepth));
      const leftRev = new THREE.Mesh(sideGeo, revealPlasterMat);
      leftRev.position.set(ws.x - hw - revealThick * 0.45, ws.bottomY + rectH * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealPlasterMat);
      rightRev.position.set(ws.x + hw + revealThick * 0.45, ws.bottomY + rectH * 0.5, revealCenterZ);

      const botRev = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2 + 0.26, 0.12, revealDepth + 0.12)),
        revealStoneMat
      );
      botRev.position.set(ws.x, ws.bottomY - 0.05, revealCenterZ + 0.02);

      // 半圆拱券内衬筒壁（rotateX(-PI/2) 使弧顶精确朝向 +Y）
      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(hw + 0.015, hw + 0.015, revealDepth, 24, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealPlasterMat);
      soffit.position.set(ws.x, ws.springY, revealCenterZ);

      // 外深层橡木与锻铁十字/放射扇窗棂（位于 z = -6.30，营造深窗洞前后视差层次）
      const outerZ = BACK_WALL_CENTER_Z - 0.14;
      const mullionV = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.065, rectH + hw, 0.07)),
        outerTimberMat
      );
      mullionV.position.set(ws.x, ws.bottomY + (rectH + hw) * 0.5, outerZ);

      const transomTop = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.02, 0.075, 0.085)),
        outerTimberMat
      );
      transomTop.position.set(ws.x, ws.springY, outerZ);

      const transomMid = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.0, 0.055, 0.065)),
        outerTimberMat
      );
      transomMid.position.set(ws.x, ws.bottomY + rectH * 0.52, outerZ);

      // 拱顶三道铁艺放射细棂
      const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.032, hw * 0.96, 0.045));
      for (let s = -1; s <= 1; s++) {
        if (s === 0) continue;
        const ang = s * 0.62;
        const spoke = new THREE.Mesh(spokeGeo, outerIronMat);
        spoke.position.set(ws.x + Math.sin(ang) * hw * 0.48, ws.springY + Math.cos(ang) * hw * 0.48, outerZ);
        spoke.rotation.z = -ang;
        group.add(spoke);
      }

      // 极清透外层温润玻璃反光薄片（绝不遮挡窗外水巷远景）
      const sheen = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(hw * 1.96, rectH + hw * 0.92)),
        glassSheenMat
      );
      sheen.position.set(ws.x, ws.bottomY + (rectH + hw * 0.92) * 0.5, BACK_WALL_CENTER_Z - 0.06);

      group.add(leftRev, rightRev, botRev, soffit, mullionV, transomTop, transomMid, sheen);
    }

    const cutoutGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 20));
    remapWallUv(cutoutGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    // 复用原 backUpper.material（绝不交由 tracker.mat 托管，防止 dispose 损坏原场景材质）
    const cutoutMesh = new THREE.Mesh(cutoutGeo, found.backUpper.material);
    cutoutMesh.position.set(0, 0, BACK_WALL_FRONT_Z);
    group.add(cutoutMesh);
  }

  // 1b. 将原 3 扇不透明窗玻璃转为清透半透窗璃，完整透出窗外澄岚水巷远景与晨暮光影
  for (let i = 0; i < found.windowMats.length; i++) {
    const mat = found.windowMats[i];
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
      roughness: mat.roughness,
    };
    mat.transparent = true;
    mat.opacity = 0.22;
    mat.depthWrite = false;
    mat.roughness = 0.14;
    mat.needsUpdate = true;
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.roughness = prev.roughness;
      mat.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外全景微弧画幅（chenglan_guild_far.webp）
  //    几何校核：width=64, curveRadius=112 => thetaMax=0.2857 rad =>
  //    弧端前凸 deltaZ = (1 - cos(0.2857)) * 112 = 4.54m；中心放 z = -14.8 =>
  //    全幅最前端 z = -10.26 < backWallOut(-6.38) - 3.88m，绝不穿墙、零漏边！
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/chenglan_guild_far.webp',
    fallbackType: 'manor',
    width: 64,
    height: 22,
    curveRadius: 112,
    fog: true,
    opacity: 1.0,
    tint: 0xfff8ed,
    edgeFade: false,
    emissiveIntensity: 0.62,
    parallax: 0.12,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 9.1, -14.8);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 3. 窗外澄岚水巷 3D 中远景层次（z ∈ [-9.6, -7.6]，严格置于后墙外侧）
  //    透过 3 扇高拱窗清晰可见粉墙黛瓦飞檐、暖灯河街木阁与苍翠松柳剪影，与水巷远景无缝融合
  // ---------------------------------------------------------------------------
  const exteriorTownGroup = new THREE.Group();
  exteriorTownGroup.name = 'chenglan_exterior_water_alley';
  group.add(exteriorTownGroup);

  const extPlasterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8dfd0,
    roughness: 0.84,
    metalness: 0.02,
  }));
  const extSlateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x314054,
    roughness: 0.72,
    metalness: 0.14,
  }));
  const extTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c3322,
    roughness: 0.78,
  }));
  const extPineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c4b42,
    emissive: new THREE.Color(0x162b26),
    emissiveIntensity: 0.16,
    roughness: 0.88,
    flatShading: true,
  }));
  const extWinGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffd78a,
  }));

  // 沿 3 扇高拱窗外侧布置错落黛瓦飞檐民居屋顶（屋脊 y ∈ [6.6, 7.6]，仅占窗下 1/3，绝不遮挡壮阔远景天际）
  const roofHouseSpecs = [
    { x: -14.1, z: -8.3, w: 3.4, wallH: 6.4, roofH: 1.35, rotY: 0.08, lantern: true },
    { x: -11.4, z: -8.9, w: 3.2, wallH: 6.7, roofH: 1.25, rotY: -0.06, lantern: false },
    { x: -3.6, z: -8.4, w: 3.6, wallH: 6.5, roofH: 1.32, rotY: 0.05, lantern: true },
    { x: -0.9, z: -9.1, w: 3.4, wallH: 6.85, roofH: 1.4, rotY: -0.08, lantern: true },
    { x: 6.5, z: -8.5, w: 3.5, wallH: 6.45, roofH: 1.3, rotY: 0.07, lantern: true },
    { x: 9.4, z: -8.9, w: 3.4, wallH: 6.75, roofH: 1.38, rotY: -0.05, lantern: false },
  ];

  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const extLanternHalos = [];
  const lanternBulbGeo = tracker.geo(new THREE.SphereGeometry(0.11, 8, 8));

  for (let i = 0; i < roofHouseSpecs.length; i++) {
    const hs = roofHouseSpecs[i];
    const hg = new THREE.Group();
    hg.position.set(hs.x, 0, hs.z);
    hg.rotation.y = hs.rotY;

    // 江南白灰墙体 + 马头墙/黛瓦双坡屋面 + 木屋脊
    const body = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(hs.w, hs.wallH, 2.2)),
      extPlasterMat
    );
    body.position.y = hs.wallH * 0.5;

    const eaveBand = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(hs.w + 0.36, 0.16, 2.55)),
      extTimberMat
    );
    eaveBand.position.y = hs.wallH;

    const roof = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(hs.w * 0.64, hs.roofH, 4)),
      extSlateRoofMat
    );
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(1.18, 1.0, 0.72);
    roof.position.y = hs.wallH + hs.roofH * 0.5 + 0.04;

    const ridge = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(hs.w * 0.78, 0.12, 0.14)),
      extSlateRoofMat
    );
    ridge.position.y = hs.wallH + hs.roofH + 0.04;

    // 屋檐下微暖木格窗
    const smallWin = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.54, 0.62)),
      extWinGlowMat
    );
    smallWin.position.set(0.32 * (i % 2 === 0 ? 1 : -1), hs.wallH - 0.55, 1.12);

    hg.add(body, eaveBand, roof, ridge, smallWin);

    if (hs.lantern) {
      const lx = hs.w * 0.36 * (i % 2 === 0 ? -1 : 1);
      const ly = hs.wallH - 0.14;
      const bulb = new THREE.Mesh(lanternBulbGeo, extWinGlowMat);
      bulb.position.set(lx, ly, 1.24);
      hg.add(bulb);

      if (glowDiscTex) {
        const hMat = tracker.mat(new THREE.SpriteMaterial({
          map: glowDiscTex,
          color: 0xffd280,
          transparent: true,
          opacity: 0.48,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const halo = new THREE.Sprite(hMat);
        halo.position.set(lx, ly, 1.3);
        halo.scale.set(1.55, 1.55, 1);
        hg.add(halo);
        extLanternHalos.push({ mat: hMat, phase: i * 1.45 });
      }
    }

    exteriorTownGroup.add(hg);
  }

  // 屋脊间隙点缀温润苍翠的澄岚岸柳与北境青松冠影（z = -9.4 ~ -9.8）
  const extTreeCrownGeo = tracker.geo(new THREE.DodecahedronGeometry(0.92, 1));
  const extPineConeGeo = tracker.geo(new THREE.ConeGeometry(0.82, 2.4, 7));
  const treeSpots = [
    { x: -12.8, y: 6.75, z: -9.55, pine: false, s: 1.05 },
    { x: -2.25, y: 6.85, z: -9.65, pine: true, s: 1.0 },
    { x: 7.95, y: 6.75, z: -9.55, pine: false, s: 1.08 },
    { x: 11.2, y: 7.1, z: -9.7, pine: true, s: 1.12 },
  ];
  for (let i = 0; i < treeSpots.length; i++) {
    const ts = treeSpots[i];
    const m = new THREE.Mesh(ts.pine ? extPineConeGeo : extTreeCrownGeo, extPineMat);
    m.position.set(ts.x, ts.y, ts.z);
    m.scale.set(1.25 * ts.s, 0.92 * ts.s, 0.85 * ts.s);
    exteriorTownGroup.add(m);
  }

  // 3b. 窗外澄岚水巷晨雾/晚霞大气微润光幕（位于 z = -6.88，严格在后墙外侧）
  const extMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xffe7c2) },
      uOpacity: { value: 0.16 },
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
      uniform float uOpacity;
      uniform float uLightning;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float n = noise(vec2(vUv.x * 5.2 + uTime * 0.07, vUv.y * 2.6));
        float band = smoothstep(0.95, 0.08, vUv.y) * (0.62 + 0.38 * n);
        vec3 col = uMistColor + vec3(0.75, 0.88, 1.0) * uLightning * 0.6;
        float a = clamp(band * uOpacity + uLightning * 0.18, 0.0, 0.85);
        gl_FragColor = vec4(col, a);
      }
    `,
  }));
  const extMistPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(38, 8.8)),
    extMistMat
  );
  extMistPlane.position.set(0, 7.6, -6.88);
  group.add(extMistPlane);

  // ---------------------------------------------------------------------------
  // 4. R1 + R7：高窗斜射丁达尔尘雾光束、拱顶高空微尘与冷暖折射晕光（零 PointLight）
  // ---------------------------------------------------------------------------
  const moteDensity = isSoftware ? 0.68 : 1.0;
  const moteHandles = [];

  for (let i = 0; i < HIGH_ARCH_WINDOWS.length; i++) {
    const ws = HIGH_ARCH_WINDOWS[i];
    const shaftMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((i === 1 ? 58 : 44) * moteDensity),
      width: 2.55,
      height: 5.8,
      depth: 3.1,
      colors: [0xffe7b3, 0xfff6dc, 0xffd28a, 0xcbe8ff],
      size: i === 1 ? 23 : 20,
      opacity: 0.68,
      speed: 0.25,
      seed: 811 + i * 37,
    });
    shaftMotes.group.position.set(ws.x + ws.shiftX * 0.55, ws.y - 2.45, -2.55);
    shaftMotes.group.rotation.set(0.52, 0, ws.az);
    group.add(shaftMotes.group);
    moteHandles.push({ handle: shaftMotes, baseOpacity: 0.68, kind: 'beam' });
  }

  // 挑高木梁大厅上空漂浮的暖金空气微尘（提升挑高空间体积感，绝不挡镜头）
  const hallLoftMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(78 * moteDensity),
    width: 24.0,
    height: 4.8,
    depth: 6.2,
    colors: [0xffe6b0, 0xfff5db, 0xffca7a, 0xd8ecff],
    size: 19,
    opacity: 0.52,
    speed: 0.18,
    seed: 941,
  });
  hallLoftMotes.group.position.set(0, 5.8, -1.1);
  group.add(hallLoftMotes.group);
  moteHandles.push({ handle: hallLoftMotes, baseOpacity: 0.52, kind: 'loft' });

  // 高窗内口温润冷暖折射晕光 + 深景木梁拱顶环境柔光精灵
  const winGlowSprites = [];
  const loftGlowSprites = [];
  if (glowDiscTex) {
    for (let i = 0; i < HIGH_ARCH_WINDOWS.length; i++) {
      const ws = HIGH_ARCH_WINDOWS[i];
      const spMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xffe8bf,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(ws.x, ws.y + 0.35, -5.80);
      sp.scale.set(4.8, 5.2, 1);
      group.add(sp);
      winGlowSprites.push({ mat: spMat, phase: i * 1.6 });
    }

    const loftSpecs = [
      { x: -6.4, y: 9.2, z: -1.8, sx: 10.0, sy: 6.4, col: 0xffd596 },
      { x: 6.2, y: 9.2, z: -1.8, sx: 10.0, sy: 6.4, col: 0xffe2b4 },
    ];
    for (let i = 0; i < loftSpecs.length; i++) {
      const ls = loftSpecs[i];
      const lm = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: ls.col,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(lm);
      sp.position.set(ls.x, ls.y, ls.z);
      sp.scale.set(ls.sx, ls.sy, 1);
      group.add(sp);
      loftGlowSprites.push({ mat: lm, phase: i * 2.2 });
    }
  }

  // 窗外澄岚水巷轻盈漂浮光尘/花絮（严格位于 z ∈ [-9.4, -7.1]，零每帧 GC）
  const extCount = Math.round(110 * moteDensity);
  const extPos = new Float32Array(extCount * 3);
  const extVel = new Float32Array(extCount * 3);
  const extPhase = new Float32Array(extCount);
  let rngState = 27451;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < extCount; i++) {
    const i3 = i * 3;
    extPos[i3] = (nextRand() - 0.5) * 34;
    extPos[i3 + 1] = 5.4 + nextRand() * 6.0;
    extPos[i3 + 2] = -7.1 - nextRand() * 2.4;
    extVel[i3] = 0.18 + nextRand() * 0.24;
    extVel[i3 + 1] = -0.14 - nextRand() * 0.22;
    extVel[i3 + 2] = (nextRand() - 0.5) * 0.06;
    extPhase[i] = nextRand() * Math.PI * 2;
  }
  const extPointsGeo = tracker.geo(new THREE.BufferGeometry());
  extPointsGeo.setAttribute('position', new THREE.BufferAttribute(extPos, 3));
  const extPointsMat = tracker.mat(new THREE.PointsMaterial({
    map: glowDiscTex || null,
    color: 0xfff1d6,
    size: 0.28,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const extPoints = new THREE.Points(extPointsGeo, extPointsMat);
  group.add(extPoints);

  // ---------------------------------------------------------------------------
  // 5. 零 GC 预分配颜色 scratch 与动态帧更新
  // ---------------------------------------------------------------------------
  const colDawnMist = new THREE.Color(0xffe9c8);
  const colDuskMist = new THREE.Color(0xf6b888);
  const colNightMist = new THREE.Color(0x567ab8);

  const colWinDawn = new THREE.Color(0xfff0cc);
  const colWinDusk = new THREE.Color(0xffbd7a);
  const colWinNight = new THREE.Color(0x8ec8f8);

  const colFlurryDay = new THREE.Color(0xfff4dd);
  const colFlurryNight = new THREE.Color(0xcce8ff);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;

    // 5a. 更新窗外全景微弧画幅（平滑响应镜头 X 视差与昼夜冷暖）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.8, camMeta.maxX ?? 10.8);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      backdrop.material.emissiveIntensity =
        0.52 + sun * 0.26 + dusk * 0.20 + night * 0.14 + lightning * 0.52;
    }

    // 5b. 保持半透高窗清透度（夜晚略增冰蓝琉璃柔光，白昼透出明朗澄岚水巷）
    const glassOp = 0.20 + night * 0.08 + dusk * 0.04;
    for (let i = 0; i < found.windowMats.length; i++) {
      found.windowMats[i].opacity = glassOp;
    }

    // 5c. 窗外水巷薄雾与河岸暖灯呼吸
    tmpCol.copy(colDawnMist);
    if (dusk > 0.01) tmpCol.lerp(colDuskMist, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colNightMist, night * 0.84);
    extMistMat.uniforms.uTime.value = elapsed;
    extMistMat.uniforms.uMistColor.value.copy(tmpCol);
    extMistMat.uniforms.uOpacity.value = 0.12 + (e.fogDensity || 0) * 0.22 + dusk * 0.06 + night * 0.07;
    extMistMat.uniforms.uLightning.value = lightning;

    const lanternLvl = 0.34 + dusk * 0.42 + night * 0.54;
    for (let i = 0; i < extLanternHalos.length; i++) {
      const lh = extLanternHalos[i];
      lh.mat.opacity = Math.min(0.86, lanternLvl * (0.91 + 0.09 * Math.sin(elapsed * 4.8 + lh.phase)));
    }

    // 5d. 高窗体积光尘与高空漂浮微尘
    for (let i = 0; i < moteHandles.length; i++) {
      moteHandles[i].handle.update(safeDt, elapsed, e);
    }

    // 5e. 窗外轻盈飘尘（零每帧 GC）
    tmpCol.copy(colFlurryDay).lerp(colFlurryNight, night * 0.75);
    extPointsMat.color.copy(tmpCol);
    extPointsMat.opacity = 0.46 + sun * 0.18 + dusk * 0.12 + night * 0.10;
    const posAttr = extPointsGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.7 + wind * 1.25;
    for (let i = 0; i < extCount; i++) {
      const i3 = i * 3;
      const ph = extPhase[i];
      let x = arr[i3] + (extVel[i3] * gust + Math.sin(elapsed * 0.85 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + (extVel[i3 + 1] + Math.cos(elapsed * 0.7 + ph) * 0.08) * safeDt;
      let z = arr[i3 + 2] + extVel[i3 + 2] * safeDt;
      if (x > 17.2) x = -17.2;
      else if (x < -17.2) x = 17.2;
      if (y < 5.3) y = 11.4;
      else if (y > 11.5) y = 5.4;
      if (z < -9.55) z = -7.1;
      else if (z > -7.05) z = -9.5;
      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 5f. 高窗冷暖折射晕光与木梁拱顶余光呼吸
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.76);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.80);
    const winGlowBase = 0.20 + sun * 0.12 + dusk * 0.14 + night * 0.10 + lightning * 0.32;
    for (let i = 0; i < winGlowSprites.length; i++) {
      const wg = winGlowSprites[i];
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.68, winGlowBase * (0.91 + 0.09 * Math.sin(elapsed * 2.0 + wg.phase)));
    }
    for (let i = 0; i < loftGlowSprites.length; i++) {
      const lg = loftGlowSprites[i];
      lg.mat.opacity = (0.14 + dusk * 0.08 + night * 0.12) * (0.90 + 0.10 * Math.sin(elapsed * 1.4 + lg.phase));
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
