/**
 * js/world3d/layers/study/far.js
 * 三层精修 · 远景层（R1 + R7）— 公爵府 · 三千册图书室（study）
 *
 * 核心层次：
 * 1. 无损探测 scenes/study.js 后墙（z=-5.55）与双哥特彩绘花窗（x=±5.35），
 *    实施可逆透窗开孔、深石窗洞内衬与半透彩璃改造（dispose() 100% 原样复原）。
 * 2. 挂载微弧全景画幅 assets/world3d/backdrops/study_far.webp 于窗外远景（全弧严格 z < -8.8，零穿墙漏边）。
 * 3. 构建窗外北境银装雪松视差树林、雪石檐台栏杆、暮蓝薄雾过渡光幕与高空星穹层次。
 * 4. 沿双哥特彩窗与右侧星月高窗门布置多层丁达尔金尘/冰蓝星尘粒子（H.createSunbeamDustMotes）及窗外飘雪微粒。
 * 5. 零新增 PointLight、零每帧 GC、全量 tracker 托管释放。
 */

const BACK_WALL_Z = -5.55;
const BACK_WALL_MIN_X = -18.0;
const BACK_WALL_WIDTH = 36.0;
const BACK_WALL_MIN_Y = 0.0;
const BACK_WALL_HEIGHT = 11.4;

// 与 scenes/study.js 中 winL (-5.35) 和 winR (+5.35) 精确对齐
const STUDY_WINDOWS = [
  { id: 'winL', x: -5.35, y: 5.05, w: 2.5, h: 6.8, archSpringY: 8.38, archRadius: 1.21, theme: 'starry', az: 0.16 },
  { id: 'winR', x: 5.35, y: 5.05, w: 2.5, h: 6.8, archSpringY: 8.38, archRadius: 1.21, theme: 'cobalt', az: -0.16 },
];

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -10.5, maxX: 10.5 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'study_layer_far';

  // dispose() 时逆序完整恢复 built.group 原状
  const restorers = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => {
      mesh.visible = prevVisible;
    });
  }

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 安全克隆共享纹理，防止污染 worldTex 缓存
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  // ===========================================================================
  // 1. 探测 built.group 后墙与双哥特花窗，执行无损可逆透窗改造
  // ===========================================================================
  const found = {
    backWall: null,
    windowPanes: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - BACK_WALL_WIDTH) < 0.25 &&
        Math.abs((params.height || 0) - BACK_WALL_HEIGHT) < 0.25 &&
        Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.15
      ) {
        found.backWall = obj;
        return;
      }

      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 2.5) < 0.15 &&
        Math.abs((params.height || 0) - 6.8) < 0.15 &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpWorld.z - (-5.22)) < 0.2 &&
        Math.abs(Math.abs(tmpWorld.x) - 5.35) < 0.35
      ) {
        found.windowPanes.push(obj);
      }
    });
  }

  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcad6e8,
    bumpMap: cloneRepeatMap(ashlarBump, 2, 4),
    bumpScale: 0.025,
    roughnessMap: cloneRepeatMap(ashlarRough, 2, 4),
    roughness: 0.62,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const revealOakTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2316,
    bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.walnut : null,
    bumpScale: 0.018,
    roughness: 0.56,
    metalness: 0.08,
  }));
  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3be67,
    roughness: 0.28,
    metalness: 0.86,
  }));

  // 1a. 后墙精准开挖双哥特尖拱高窗孔（保留原壁纸材质与 1:1 连续 UV）
  if (found.backWall) {
    hideTemporarily(found.backWall);

    const wallShape = new THREE.Shape();
    wallShape.moveTo(BACK_WALL_MIN_X, BACK_WALL_MIN_Y);
    wallShape.lineTo(BACK_WALL_MIN_X + BACK_WALL_WIDTH, BACK_WALL_MIN_Y);
    wallShape.lineTo(BACK_WALL_MIN_X + BACK_WALL_WIDTH, BACK_WALL_MIN_Y + BACK_WALL_HEIGHT);
    wallShape.lineTo(BACK_WALL_MIN_X, BACK_WALL_MIN_Y + BACK_WALL_HEIGHT);
    wallShape.closePath();

    const revealDepth = 0.52;
    const revealCenterZ = BACK_WALL_Z + 0.08;
    const revealThick = 0.09;

    for (let i = 0; i < STUDY_WINDOWS.length; i++) {
      const ws = STUDY_WINDOWS[i];
      // 内缩 0.04m 藏于哥特石框后，任意斜角零漏缝
      const halfW = ws.w * 0.5 - 0.04;
      const x0 = ws.x - halfW;
      const x1 = ws.x + halfW;
      const y0 = ws.y - ws.h * 0.5 + 0.04;
      const ySpring = ws.archSpringY;
      const yApex = ySpring + 1.12;

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, ySpring);
      hole.quadraticCurveTo(x0, ySpring + 0.72, ws.x, yApex);
      hole.quadraticCurveTo(x1, ySpring + 0.72, x1, ySpring);
      hole.lineTo(x1, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      // 厚重石砌深窗洞侧壁与顶底衬板（消除单面薄纸感）
      const straightH = ySpring - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, straightH + 0.14, revealDepth));
      const sillGeo = tracker.geo(new THREE.BoxGeometry(halfW * 2 + 0.22, revealThick, revealDepth + 0.08));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.42, (y0 + ySpring) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.42, (y0 + ySpring) * 0.5, revealCenterZ);
      const botRev = new THREE.Mesh(sillGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.4, revealCenterZ + 0.02);

      // 深窗洞顶部圆拱内衬筒壁
      const archSoffitGeo = tracker.geo(
        new THREE.CylinderGeometry(halfW, halfW, revealDepth, 18, 1, true, -Math.PI * 0.5, Math.PI)
      );
      archSoffitGeo.rotateX(-Math.PI * 0.5);
      const archSoffit = new THREE.Mesh(archSoffitGeo, revealStoneMat);
      archSoffit.position.set(ws.x, ySpring, revealCenterZ);

      // 窗洞外侧第二层石棂与细金横档（前后双层窗格立体视差）
      const outerMullion = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.06, straightH + 1.02, 0.08)),
        revealStoneMat
      );
      outerMullion.position.set(ws.x, (y0 + yApex) * 0.5 - 0.04, BACK_WALL_Z - 0.16);

      const transomYs = [y0 + straightH * 0.34, y0 + straightH * 0.68, ySpring - 0.02];
      for (let t = 0; t < transomYs.length; t++) {
        const bar = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(halfW * 2.02, 0.055, 0.075)),
          t === 2 ? revealOakTrimMat : revealStoneMat
        );
        bar.position.set(ws.x, transomYs[t], BACK_WALL_Z - 0.15);
        const gilt = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(halfW * 2.04, 0.022, 0.082)),
          revealGoldMat
        );
        gilt.position.set(ws.x, transomYs[t] + 0.025, BACK_WALL_Z - 0.13);
        group.add(bar, gilt);
      }

      group.add(leftRev, rightRev, botRev, archSoffit, outerMullion);
    }

    const piercedGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 18));
    remapWallUv(piercedGeo, BACK_WALL_MIN_X, BACK_WALL_WIDTH, BACK_WALL_MIN_Y, BACK_WALL_HEIGHT);
    // 复用原壁纸材质（绝不交给 tracker.mat 销毁）
    const piercedWall = new THREE.Mesh(piercedGeo, found.backWall.material);
    piercedWall.position.set(0, 0, BACK_WALL_Z);
    piercedWall.receiveShadow = true;
    group.add(piercedWall);
  }

  // 1b. 将双哥特彩窗玻璃改为半透彩绘琉璃，留存星空/钴蓝花窗韵味同时清晰透视北境雪林与星穹远景
  const translucentPanes = [];
  for (let i = 0; i < found.windowPanes.length; i++) {
    const mat = found.windowPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.26;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    translucentPanes.push(mat);
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  // ===========================================================================
  // 2. 窗外微弧全景远景画幅（assets/world3d/backdrops/study_far.webp）
  //    几何校验：width=58, curveRadius=104 => thetaMax=0.2788 rad =>
  //    deltaZ = (1 - cos(0.2788))*104 = 4.02m；中心放 z=-13.2 =>
  //    最前弧端 z = -9.18 < BACK_WALL_Z - 3.6，零穿墙、零漏边，抬高构图直对双高窗！
  // ===========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/study_far.webp',
    fallbackType: 'night',
    width: 58,
    height: 19.8,
    curveRadius: 104,
    fog: true,
    opacity: 1.0,
    tint: 0xecf4ff,
    edgeFade: false,
    emissiveIntensity: 0.56,
    parallax: 0.1,
    segsX: 36,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 6.85, -13.2);
  group.add(backdrop.group);

  // ===========================================================================
  // 3. 窗外 3D 北境雪林视差层（石砌积雪外檐、层叠雪松剪影、暮蓝薄雾光幕与繁星）
  //    严格布置于 z ∈ [-11.4, -6.05]，留空高窗中上段令远景弧幕与雪林星穹清晰通透
  // ===========================================================================
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'study_exterior_winter_forest';
  group.add(exteriorGroup);

  const extStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd0ddef,
    roughness: 0.65,
    metalness: 0.05,
  }));
  const extSnowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f7ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.24,
    roughness: 0.52,
    metalness: 0.04,
  }));
  const cedarTrunkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x242029,
    roughness: 0.9,
  }));
  const cedarMidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26415c,
    emissive: new THREE.Color(0x1e3a5f),
    emissiveIntensity: 0.22,
    roughness: 0.84,
    flatShading: true,
  }));
  const cedarFarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a5b82,
    emissive: new THREE.Color(0x3b6ba5),
    emissiveIntensity: 0.28,
    roughness: 0.88,
    flatShading: true,
  }));

  // 3a. 窗外石砌积雪外檐与细石护栏（位于两扇彩窗外侧底部，z = -6.28）
  const ledgeY = 1.48;
  const extLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.0, 0.26, 1.45)), extStoneMat);
  extLedge.position.set(0, ledgeY, -6.28);
  const extLedgeSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(19.8, 0.12, 1.28)), extSnowCapMat);
  extLedgeSnow.position.set(0, ledgeY + 0.16, -6.26);
  exteriorGroup.add(extLedge, extLedgeSnow);

  const railBarExt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(19.2, 0.1, 0.16)), extStoneMat);
  railBarExt.position.set(0, ledgeY + 0.72, -6.78);
  const railSnowExt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(19.0, 0.06, 0.14)), extSnowCapMat);
  railSnowExt.position.set(0, ledgeY + 0.79, -6.78);
  exteriorGroup.add(railBarExt, railSnowExt);

  const extBalGeo = tracker.geo(new THREE.CylinderGeometry(0.04, 0.055, 0.58, 7));
  for (let bx = -9.2; bx <= 9.21; bx += 0.74) {
    const b = new THREE.Mesh(extBalGeo, extStoneMat);
    b.position.set(bx, ledgeY + 0.42, -6.78);
    exteriorGroup.add(b);
  }

  // 3b. 多层 3D 北境雪松剪影树阵（夹窗分布于中下视野，清晰留出高窗上拱处的远景弧幕与雪夜苍穹）
  const trunkGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.24, 1.0, 7));
  const boughGeo = tracker.geo(new THREE.ConeGeometry(1.0, 1.0, 7));
  const snowTierGeo = tracker.geo(new THREE.ConeGeometry(0.92, 0.44, 7));

  const snowCedars = [
    // 左窗外侧夹框与低坡雪松（不遮挡 x=-5.35 窗心上部）
    { x: -8.65, z: -8.1, h: 6.4, r: 1.38, far: false, swayPhase: 0.4 },
    { x: -7.1, z: -7.65, h: 5.2, r: 1.15, far: false, swayPhase: 1.2 },
    { x: -5.45, z: -9.85, h: 4.9, r: 1.25, far: true, swayPhase: 2.1 },
    { x: -3.75, z: -7.85, h: 5.4, r: 1.18, far: false, swayPhase: 2.9 },
    { x: -2.25, z: -9.6, h: 6.5, r: 1.42, far: true, swayPhase: 3.7 },
    // 中央远景低松过渡
    { x: 0.0, z: -10.35, h: 6.2, r: 1.48, far: true, swayPhase: 4.5 },
    // 右窗外侧夹框与低坡雪松（不遮挡 x=+5.35 窗心上部）
    { x: 2.35, z: -9.55, h: 6.4, r: 1.4, far: true, swayPhase: 0.8 },
    { x: 3.8, z: -7.8, h: 5.3, r: 1.16, far: false, swayPhase: 1.7 },
    { x: 5.4, z: -9.8, h: 4.8, r: 1.24, far: true, swayPhase: 2.5 },
    { x: 7.15, z: -7.6, h: 5.2, r: 1.14, far: false, swayPhase: 3.3 },
    { x: 8.75, z: -8.2, h: 6.5, r: 1.4, far: false, swayPhase: 4.1 },
  ];

  const swayingCedars = [];
  for (let i = 0; i < snowCedars.length; i++) {
    const sc = snowCedars[i];
    const treeGroup = new THREE.Group();
    treeGroup.position.set(sc.x, 0.85, sc.z);

    const trunkH = sc.h * 0.42;
    const trunk = new THREE.Mesh(trunkGeo, cedarTrunkMat);
    trunk.scale.set(1, trunkH, 1);
    trunk.position.y = trunkH * 0.5;
    treeGroup.add(trunk);

    const boughMat = sc.far ? cedarFarMat : cedarMidMat;
    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      const ratio = t / (tiers - 1);
      const tierY = sc.h * (0.28 + ratio * 0.64);
      const tierR = sc.r * (1.0 - ratio * 0.62);
      const tierH = sc.h * (0.28 - ratio * 0.025);

      const bough = new THREE.Mesh(boughGeo, boughMat);
      bough.position.y = tierY;
      bough.scale.set(tierR, tierH, tierR);
      bough.rotation.y = i * 0.7 + t * 0.45;
      treeGroup.add(bough);

      // 覆雪冠顶（柔和积雪反射月光与暮霞）
      const snowCap = new THREE.Mesh(snowTierGeo, extSnowCapMat);
      snowCap.position.y = tierY + tierH * 0.24;
      snowCap.scale.set(tierR * 0.88, tierH * 0.66, tierR * 0.88);
      snowCap.rotation.y = bough.rotation.y + 0.2;
      treeGroup.add(snowCap);
    }

    exteriorGroup.add(treeGroup);
    swayingCedars.push({ group: treeGroup, phase: sc.swayPhase, amp: sc.far ? 0.01 : 0.016 });
  }

  // 3c. 窗外暮蓝薄雾与星月天光大气过渡层（z = -6.08，柔化雪林与背景弧幕衔接）
  const extMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(0x1f3a72) },
      uBotColor: { value: new THREE.Color(0x9bc4f2) },
      uOpacity: { value: 0.22 },
      uLightning: { value: 0.0 },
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
      uniform vec3 uTopColor;
      uniform vec3 uBotColor;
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
        float drift1 = noise(vec2(vUv.x * 5.2 + uTime * 0.065, vUv.y * 2.4));
        float drift2 = noise(vec2(vUv.x * 10.5 - uTime * 0.04, vUv.y * 4.5 + 1.7));
        float mistWave = 0.62 + 0.38 * (drift1 * 0.65 + drift2 * 0.35);
        float lowBand = smoothstep(0.92, 0.14, vUv.y);
        vec3 col = mix(uBotColor, uTopColor, smoothstep(0.1, 0.9, vUv.y));
        float alpha = lowBand * mistWave * uOpacity;
        if (uLightning > 0.01) {
          col += vec3(0.84, 0.94, 1.0) * uLightning * 0.7;
          alpha = min(0.88, alpha + uLightning * 0.24);
        }
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const extMistPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(34.0, 11.2)), extMistMat);
  extMistPlane.position.set(0, 5.6, -6.08);
  exteriorGroup.add(extMistPlane);

  // ===========================================================================
  // 4. 体积光尘（H.createSunbeamDustMotes）、窗外飘雪星尘与窗框冷暖交辉晕光
  // ===========================================================================
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const moteHandles = [];

  // 4a. 沿双哥特花窗斜射入室的丁达尔金尘书香粒子
  for (let i = 0; i < STUDY_WINDOWS.length; i++) {
    const ws = STUDY_WINDOWS[i];
    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(62 * moteDensity),
      width: ws.w * 1.18,
      height: 6.4,
      depth: 3.1,
      colors: ws.theme === 'starry'
        ? [0xffe7a8, 0xfff5db, 0x93c5fd, 0xbae6fd]
        : [0xffe49e, 0xbae6fd, 0xe0f2fe, 0xfff7df],
      size: 22,
      opacity: 0.68,
      speed: 0.25,
      seed: 411 + i * 37,
    });
    beamMotes.group.position.set(ws.x + Math.sin(ws.az) * 1.65, 3.65, -2.55);
    beamMotes.group.rotation.set(0.46, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.68, kind: 'interior' });
  }

  // 4b. 右侧星月露台高窗门斜入室内的银蓝星尘光雾
  const balconyMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(44 * moteDensity),
    width: 3.2,
    height: 4.4,
    depth: 3.4,
    colors: [0xbae6fd, 0xe0f2fe, 0x93c5fd, 0xfff2cc],
    size: 20,
    opacity: 0.56,
    speed: 0.22,
    seed: 589,
  });
  balconyMotes.group.position.set(14.6, 2.75, 0.4);
  group.add(balconyMotes.group);
  moteHandles.push({ handle: balconyMotes, baseOpacity: 0.56, kind: 'balcony' });

  // 4c. 窗外银蓝星尘微光层（严格位于 z = -8.4，衬托雪林与繁星）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(92 * moteDensity),
    width: 24.0,
    height: 9.6,
    depth: 3.4,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff5cc, 0xc7d2fe],
    size: 26,
    opacity: 0.72,
    speed: 0.17,
    seed: 733,
  });
  extStarMotes.group.position.set(0, 5.7, -8.4);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.72, kind: 'exterior' });

  // 4d. 窗外持续轻盈飘落的北境细雪粒子（z ∈ [-10.4, -6.2]）
  const snowCount = Math.round(140 * moteDensity);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  let rngState = 27451;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = (nextRand() - 0.5) * 24.0;
    snowPos[i3 + 1] = 1.2 + nextRand() * 9.8;
    snowPos[i3 + 2] = -6.25 - nextRand() * 4.1;
    snowVel[i3] = -0.24 - nextRand() * 0.26;
    snowVel[i3 + 1] = -0.45 - nextRand() * 0.48;
    snowVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    snowPhase[i] = nextRand() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xeaf6ff,
    size: 0.31,
    transparent: true,
    opacity: 0.66,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  exteriorGroup.add(snowPoints);

  // 4e. 窗洞内口折射冷蓝/暮金柔辉精灵，强化室内暖炉与窗外雪夜的冷暖层次
  const windowGlows = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  for (let i = 0; i < STUDY_WINDOWS.length; i++) {
    const ws = STUDY_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: ws.theme === 'starry' ? 0xbae6fd : 0x93c5fd,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(ws.x, ws.y + 0.2, -5.36);
    sp.scale.set(ws.w * 2.1, ws.h * 1.22, 1);
    group.add(sp);
    windowGlows.push({ mat: spMat, phase: i * 1.9 });
  }

  // ===========================================================================
  // 5. 零 GC 预分配颜色 scratch 与实时帧更新
  // ===========================================================================
  const colMistTopDawn = new THREE.Color(0x4a7cc8);
  const colMistTopDusk = new THREE.Color(0x2b2d68);
  const colMistTopNight = new THREE.Color(0x0b1738);

  const colMistBotDawn = new THREE.Color(0xdbeafe);
  const colMistBotDusk = new THREE.Color(0x9a89cf);
  const colMistBotNight = new THREE.Color(0x2c5296);

  const colSnowIce = new THREE.Color(0xeaf6ff);
  const colSnowDusk = new THREE.Color(0xffdfc2);

  const colWinDawn = new THREE.Color(0xdbeafe);
  const colWinDusk = new THREE.Color(0xffcfa0);
  const colWinNight = new THREE.Color(0x7dd3fc);

  const tmpTop = new THREE.Color();
  const tmpBot = new THREE.Color();
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.26;
    const lightning = e.lightningFlash || 0;

    // 5a. 更新窗外微弧全景画幅（精准跟随镜头 X 视差 + 昼夜调色）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      backdrop.material.emissiveIntensity =
        0.42 + sun * 0.24 + dusk * 0.18 + night * 0.16 + lightning * 0.55;
    }

    // 5b. 窗外暮蓝薄雾大气过渡层
    tmpTop.copy(colMistTopDawn);
    tmpBot.copy(colMistBotDawn);
    if (dusk > 0.01) {
      tmpTop.lerp(colMistTopDusk, dusk * 0.85);
      tmpBot.lerp(colMistBotDusk, dusk * 0.72);
    }
    if (night > 0.01) {
      tmpTop.lerp(colMistTopNight, night * 0.92);
      tmpBot.lerp(colMistBotNight, night * 0.88);
    }
    extMistMat.uniforms.uTime.value = elapsed;
    extMistMat.uniforms.uTopColor.value.copy(tmpTop);
    extMistMat.uniforms.uBotColor.value.copy(tmpBot);
    extMistMat.uniforms.uOpacity.value = 0.16 + fog * 0.26 + dusk * 0.09 + night * 0.1;
    extMistMat.uniforms.uLightning.value = lightning;

    // 5c. 窗外雪松随北境微风舒缓摇曳
    const windMul = 0.65 + wind * 1.45;
    for (let i = 0; i < swayingCedars.length; i++) {
      const sc = swayingCedars[i];
      sc.group.rotation.z = Math.sin(elapsed * 0.95 + sc.phase) * sc.amp * windMul;
    }

    // 5d. 室内外体积光尘粒子群
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          uOp.value = Math.min(0.94, item.baseOpacity * (0.72 + night * 0.42 + dusk * 0.26 + sun * 0.12));
        } else if (item.kind === 'balcony') {
          uOp.value = Math.min(0.85, item.baseOpacity * (0.68 + night * 0.36 + dusk * 0.24));
        }
      }
    }

    // 5e. 窗外北境轻雪飘落（零 GC 原地更新）
    tmpCol.copy(colSnowIce);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.36);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.88, 0.52 + night * 0.22 + dusk * 0.14 + fog * 0.12);

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.7 + wind * 1.3;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.26) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.6 + ph) * 0.07) * safeDt;

      if (y < 1.1) y = 11.0;
      if (x < -12.2) x = 12.2;
      else if (x > 12.2) x = -12.2;
      if (z < -10.5) z = -6.25;
      else if (z > -6.2) z = -10.4;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 5f. 窗洞折射光晕随昼夜与闪电柔和律动
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.68);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.82);
    const glowBase = 0.22 + sun * 0.12 + dusk * 0.14 + night * 0.12 + lightning * 0.36;
    for (let i = 0; i < windowGlows.length; i++) {
      const wg = windowGlows[i];
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.72, glowBase * (0.9 + 0.1 * Math.sin(elapsed * 1.9 + wg.phase)));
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
