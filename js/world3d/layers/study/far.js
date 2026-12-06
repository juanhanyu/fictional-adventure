/**
 * js/world3d/layers/study/far.js
 * 三层精修 · 远景层（R1 + R7）— 公爵府 · 三千册图书室（study）
 *
 * 核心层次：
 * 1. 无损探测 scenes/study.js 后墙（z=-5.55）与两扇公爵府极简菱格清透主窗（x=±5.35），
 *    实施可逆透窗开孔、深石窗洞内衬与清透半透明改造（opacity=0.46, depthWrite=false，零物理透射，dispose() 100% 原样复原）。
 * 2. 挂载户外雪原庭院微弧全景画幅 assets/world3d/backdrops/garden_far.webp 与自然黄昏晚霞渐层天幕于窗外远景（全弧严格 z < -8.6，零穿墙漏边）。
 * 3. 构建正对两扇主窗清晰可见的多分支立体阔叶庭院乔木（oak / birch / frost，零塑料锥体树）、雪石檐台栏杆与暮霞大气薄雾层。
 * 4. 沿两扇清透菱格主窗与右侧星月高窗门布置多层丁达尔金尘/雪白星尘粒子（H.createSunbeamDustMotes）及窗外飘雪微粒。
 * 5. 零新增 PointLight、零每帧 GC、零外部模块引入、全量 tracker 托管释放。
 */

const BACK_WALL_Z = -5.55;
const BACK_WALL_MIN_X = -18.0;
const BACK_WALL_WIDTH = 36.0;
const BACK_WALL_MIN_Y = 0.0;
const BACK_WALL_HEIGHT = 11.4;

// 与 scenes/study.js 中两扇维斯特利亚家族私堂尖拱彩窗 winL (-5.35) 和 winR (+5.35) 1:1 精确对齐
const STUDY_WINDOWS = [
  { id: 'winL', x: -5.35, y: 4.66, w: 2.4, h: 6.2, bottomY: 1.56, archSpringY: 6.9, archApexY: 8.77, theme: 'family_chapel', az: 0.12 },
  { id: 'winR', x: 5.35, y: 4.66, w: 2.4, h: 6.2, bottomY: 1.56, archSpringY: 6.9, archApexY: 8.77, theme: 'family_chapel', az: -0.12 },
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
        obj.name === 'study_gothic_window_pane' ||
        ((gType === 'ShapeGeometry' || gType === 'PlaneGeometry') &&
          obj.material &&
          obj.material.isMeshStandardMaterial &&
          (obj.material.emissiveMap || obj.material.map) &&
          Math.abs(tmpWorld.z - (-5.27)) < 0.25 &&
          Math.abs(Math.abs(tmpWorld.x) - 5.35) < 0.4 &&
          Math.abs(tmpWorld.y - 4.66) < 0.8)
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

    const revealDepth = 0.34;
    const revealCenterZ = BACK_WALL_Z + 0.12;
    const revealThick = 0.08;

    for (let i = 0; i < STUDY_WINDOWS.length; i++) {
      const ws = STUDY_WINDOWS[i];
      // 内缩 0.03m 严密藏于单层哥特石框后，任意斜角零漏缝且绝无水平黑切边
      const halfW = ws.w * 0.5 - 0.03;
      const x0 = ws.x - halfW;
      const x1 = ws.x + halfW;
      const y0 = ws.bottomY + 0.03;
      const ySpring = ws.archSpringY;
      const yApex = ws.archApexY - 0.03;

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, ySpring);
      hole.quadraticCurveTo(x0, ySpring + (yApex - ySpring) * 0.62, ws.x, yApex);
      hole.quadraticCurveTo(x1, ySpring + (yApex - ySpring) * 0.62, x1, ySpring);
      hole.lineTo(x1, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      // 仅保留干净的石砌深窗洞侧壁与窗台底衬（彻底删除与彩窗贴图打架的旧圆筒内衬、外石棂与三道水平横档！）
      const straightH = ySpring - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, straightH + 0.08, revealDepth));
      const sillGeo = tracker.geo(new THREE.BoxGeometry(halfW * 2 + 0.18, revealThick, revealDepth + 0.04));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.45, (y0 + ySpring) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.45, (y0 + ySpring) * 0.5, revealCenterZ);
      const botRev = new THREE.Mesh(sillGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.45, revealCenterZ + 0.02);

      group.add(leftRev, rightRev, botRev);
    }

    const piercedGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 22));
    remapWallUv(piercedGeo, BACK_WALL_MIN_X, BACK_WALL_WIDTH, BACK_WALL_MIN_Y, BACK_WALL_HEIGHT);
    // 复用原壁纸材质（绝不交给 tracker.mat 销毁）
    const piercedWall = new THREE.Mesh(piercedGeo, found.backWall.material);
    piercedWall.position.set(0, 0, BACK_WALL_Z);
    piercedWall.receiveShadow = true;
    group.add(piercedWall);
  }

  // 1b. 两扇维斯特利亚家族私堂彩窗保持宝石蓝紫饱和半透（transparent: true, opacity: 0.84, depthWrite: false，零物理透射），
  //     保留霜雪银百合与星冠彩璃丰富层次，同时透出柔和暮霞背光与庭院剪影，严防 #FFFFFF 过曝且 dispose() 100% 原样复原！
  const translucentPanes = [];
  const seenGlassMats = new Set();
  for (let i = 0; i < found.windowPanes.length; i++) {
    const pane = found.windowPanes[i];
    const mat = pane && pane.material;
    if (!mat || seenGlassMats.has(mat)) continue;
    seenGlassMats.add(mat);
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
      renderOrder: pane.renderOrder,
    };
    mat.transparent = true;
    mat.opacity = 0.84;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    pane.renderOrder = 2;
    translucentPanes.push(mat);
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
      pane.renderOrder = prev.renderOrder;
    });
  }

  // ===========================================================================
  // 2. 窗外户外微弧全景画幅（assets/world3d/backdrops/garden_far.webp）+ 自然黄昏晚霞渐层天幕
  //    彻底告别室内图书室底图误现窗外！
  //    几何校验：width=74, curveRadius=132 => thetaMax=0.2803 rad =>
  //    deltaZ = (1 - cos(0.2803))*132 = 5.15m；中心放 z=-17.6 =>
  //    最前弧端 z = -12.45 < BACK_WALL_Z - 6.9，且在树林区 x∈[-15,15] 处 z <= -16.75，零穿墙、零切树、零漏边！
  // ===========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/garden_far.webp',
    fallbackType: 'garden',
    width: 74,
    height: 26.0,
    curveRadius: 132,
    fog: true,
    opacity: 1.0,
    tint: 0xf4e8e0,
    edgeFade: false,
    emissiveIntensity: 0.44,
    parallax: 0.1,
    segsX: 36,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 5.9, -17.6);
  group.add(backdrop.group);

  // 2b. 窗外自然黄昏晚霞渐层天穹幕（z = -16.85，严格位于全林后缘之外，上段柔融暖杏橘霞/桃紫暮空，下段平滑渐透露出庭院林线与雪山）
  const extSunsetSkyMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color(0x253f7a) },
      uMidColor: { value: new THREE.Color(0xb67da6) },
      uHorizonColor: { value: new THREE.Color(0xf6b37a) },
      uOpacity: { value: 0.72 },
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
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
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
        // 下方留透远山与树林，中上空柔美铺展黄昏晚霞与舒卷暮云
        float skyMask = smoothstep(0.18, 0.62, vUv.y);
        float c1 = noise(vec2(vUv.x * 6.0 + uTime * 0.015, vUv.y * 3.4));
        float c2 = noise(vec2(vUv.x * 12.5 - uTime * 0.01, vUv.y * 6.2 + 1.9));
        float cloud = smoothstep(0.38, 0.78, c1 * 0.65 + c2 * 0.35);

        float midMix = smoothstep(0.24, 0.62, vUv.y);
        float topMix = smoothstep(0.56, 0.96, vUv.y);
        vec3 sky = mix(uHorizonColor, uMidColor, midMix);
        sky = mix(sky, uZenithColor, topMix);
        // 晚霞云层暖金镶边（克制防白爆）
        vec3 cloudCol = mix(uHorizonColor * 1.06, vec3(0.98, 0.86, 0.76), 0.35);
        sky = mix(sky, cloudCol, cloud * 0.34 * (1.0 - topMix * 0.65));
        if (uLightning > 0.01) {
          sky += vec3(0.75, 0.88, 1.0) * uLightning * 0.55;
        }
        gl_FragColor = vec4(sky, skyMask * uOpacity);
      }
    `,
  }));
  const extSunsetSkyPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(52.0, 16.5)), extSunsetSkyMat);
  extSunsetSkyPlane.position.set(0, 6.9, -16.85);
  group.add(extSunsetSkyPlane);

  // ===========================================================================
  // 3. 窗外 3D 庭院立体分枝乔木与积雪露台护栏视差层
  //    R8：适配 Option A 大体积树冠，全林中心后推至 z ∈ [-13.30, -12.25]，确保每棵树
  //    Box3.setFromObject(tree).max.z 均严格 <= outerGlassZ - 0.85 且完全退让于 2F 露台白色栏杆（z = -6.86）之后，
  //    零穿透栏杆与窗玻，同时正对两扇主窗（x=±5.35）可见丰茂立体分枝阔叶乔木并在窗上部留出 ~1/3 蓝天/晚霞！
  // ===========================================================================
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'study_exterior_courtyard_trees';
  group.add(exteriorGroup);

  const extStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd0ddef,
    roughness: 0.65,
    metalness: 0.05,
  }));
  const extSnowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f7ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.16,
    roughness: 0.56,
    metalness: 0.04,
  }));

  // 3a. 窗外石砌积雪外檐与细石护栏（位于两扇主窗外侧底部，z = -6.28）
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

  const extBalGeo = tracker.geo(new THREE.CylinderGeometry(0.04, 0.055, 0.58, 10));
  for (let bx = -9.2; bx <= 9.21; bx += 0.74) {
    const b = new THREE.Mesh(extBalGeo, extStoneMat);
    b.position.set(bx, ledgeY + 0.42, -6.78);
    exteriorGroup.add(b);
  }

  // 3b. 正对两扇主窗清晰可见的 3D 立体分枝庭院乔木（全部使用 H.createStylizedTree Option A 阔叶多分支骨架 oak/birch/frost，零塑料锥体树！）
  //     透视投影与安全净距校核（R8）：
  //     - 相机在 (0, 4.35, 15.8) 望过 x=±5.35 窗口（outerGlassZ=-5.265），z=-12.3 处窗口视域落在 x∈[±5.5, ±8.8], y∈[0.6, 10.3]
  //     - 全 8 棵树实时 Box3.setFromObject(tree).max.z <= -7.07（距窗玻 >=1.81m >> 0.85m，距 2F 白色栏杆后缘 z=-6.86 亦有 >=0.21m 净距；逐顶点真实树冠更退至 z <= -8.48！）
  const courtyardTrees = [
    // 左窗正对与错落景深立体分枝乔木（oak 优雅主枝斜入左窗 + birch 远景错落 + frost 外翼补全斜机位）
    { x: -10.85, y: 0.40, z: -12.50, scale: 1.00, far: false, swayPhase: 0.4, rotY: 0.35, style: 'frost' },
    { x:  -7.65, y: 0.45, z: -12.30, scale: 0.96, far: false, swayPhase: 1.2, rotY: 1.18, style: 'oak' },
    { x:  -5.15, y: 0.35, z: -13.15, scale: 0.94, far: true,  swayPhase: 2.1, rotY: 2.65, style: 'birch' },
    // 中央远景立体分枝乔木（斜视角 left/right 机位视差补全）
    { x:  -2.25, y: 0.35, z: -13.30, scale: 0.96, far: true,  swayPhase: 2.9, rotY: 0.92, style: 'oak' },
    { x:   2.25, y: 0.35, z: -13.30, scale: 0.96, far: true,  swayPhase: 3.7, rotY: 3.85, style: 'birch' },
    // 右窗正对与错落景深立体分枝乔木（birch 与左窗不对称呼应 + oak 错落 + frost 外翼补全）
    { x:   5.25, y: 0.35, z: -13.15, scale: 0.94, far: true,  swayPhase: 0.8, rotY: 1.95, style: 'oak' },
    { x:   7.55, y: 0.45, z: -12.25, scale: 0.96, far: false, swayPhase: 1.7, rotY: 4.15, style: 'birch' },
    { x:  10.80, y: 0.40, z: -12.55, scale: 1.00, far: false, swayPhase: 3.3, rotY: 0.62, style: 'frost' },
  ];

  const swayingTrees = [];
  const hasStylizedTree = typeof H.createStylizedTree === 'function';
  const hasLayeredFoliage = typeof H.createLayeredFoliageCluster === 'function';
  const fallbackTrunkMat = hasStylizedTree
    ? null
    : tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b3628, roughness: 0.88 }));

  for (let i = 0; i < courtyardTrees.length; i++) {
    const tc = courtyardTrees[i];
    if (hasStylizedTree) {
      const tree = H.createStylizedTree(tracker, {
        style: tc.style,
        scale: tc.scale,
        seed: 317 + i * 31,
      });
      const treeRoot = tree.group || tree;
      treeRoot.name = `study_exterior_tree_${i}_${tc.style}`;
      treeRoot.position.set(tc.x, tc.y, tc.z);
      treeRoot.rotation.y = tc.rotY;
      exteriorGroup.add(treeRoot);
      swayingTrees.push({
        group: treeRoot,
        update: typeof tree.update === 'function' ? tree.update : null,
        phase: tc.swayPhase,
        amp: tc.far ? 0.008 : 0.013,
      });
    } else if (hasLayeredFoliage) {
      const treeGroup = new THREE.Group();
      treeGroup.name = `study_exterior_tree_${i}_${tc.style}`;
      treeGroup.position.set(tc.x, tc.y, tc.z);
      treeGroup.rotation.y = tc.rotY;
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.18 * tc.scale, 1.6 * tc.scale, 0.08 * tc.scale),
        new THREE.Vector3(0.06 * tc.scale, 3.1 * tc.scale, -0.05 * tc.scale),
      ]);
      const trunk = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(trunkCurve, 10, 0.14 * tc.scale, 8, false)),
        fallbackTrunkMat
      );
      treeGroup.add(trunk);
      const canopy = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: 'oak',
        width: 3.1 * tc.scale,
        height: 2.8 * tc.scale,
        depth: 2.9 * tc.scale,
        layers: 9,
        color: tc.style === 'birch' ? 0xd9e8c8 : (tc.style === 'frost' ? 0xc2def4 : 0x9ec4a4),
        swayAmp: 0.016,
        withShadow: false,
        seed: 317 + i * 31,
      });
      canopy.position.y = 3.8 * tc.scale;
      treeGroup.add(canopy);
      exteriorGroup.add(treeGroup);
      swayingTrees.push({
        group: treeGroup,
        update: typeof canopy.update === 'function' ? canopy.update : null,
        phase: tc.swayPhase,
        amp: tc.far ? 0.008 : 0.013,
      });
    }
  }

  // 3c. 窗外暮霞薄雾大气过渡层（z = -6.08，轻盈柔化空气纵深，克制透明度绝不糊死窗外立体乔木）
  const extMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(0x3a4d82) },
      uBotColor: { value: new THREE.Color(0xf0b284) },
      uOpacity: { value: 0.16 },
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

  // 4a. 沿两扇清透菱格主窗斜射入室的柔和丁达尔暖金雪白书尘粒子（克制不透明度防窗面白爆，柔和延长落距至回廊栏杆与书柜边缘）
  for (let i = 0; i < STUDY_WINDOWS.length; i++) {
    const ws = STUDY_WINDOWS[i];
    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(48 * moteDensity),
      width: ws.w * 0.98,
      height: 6.0,
      depth: 2.3,
      colors: [0xfff5db, 0xffe4b0, 0xdbeafe, 0xe8f4ff],
      size: 16,
      opacity: 0.36,
      speed: 0.22,
      seed: 411 + i * 37,
    });
    // 严格沿后墙清透主窗（z≈-5.0, y≈7.2）斜向下射向二层回廊栏杆、书柜边缘与中景地面，彻底避让双水晶吊灯
    beamMotes.group.position.set(ws.x + Math.sin(ws.az) * 0.62, 3.12, -3.02);
    beamMotes.group.rotation.set(-0.42, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.36, kind: 'interior' });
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

  // 已移除旧版窗洞加法大白光斑精灵（windowGlows），防止与体积光叠加导致彩窗烧白

  // ===========================================================================
  // 5. 零 GC 预分配颜色 scratch 与实时帧更新
  // ===========================================================================
  const colSkyZenithDawn = new THREE.Color(0x5288d6);
  const colSkyZenithDusk = new THREE.Color(0x253f7a);
  const colSkyZenithNight = new THREE.Color(0x0a1636);

  const colSkyMidDawn = new THREE.Color(0xaed2f6);
  const colSkyMidDusk = new THREE.Color(0xb87ea8);
  const colSkyMidNight = new THREE.Color(0x1b3466);

  const colSkyHorDawn = new THREE.Color(0xffe6cc);
  const colSkyHorDusk = new THREE.Color(0xf6b37a);
  const colSkyHorNight = new THREE.Color(0x2f538c);

  const colMistTopDawn = new THREE.Color(0x5d8cd4);
  const colMistTopDusk = new THREE.Color(0x3b4d82);
  const colMistTopNight = new THREE.Color(0x0d1a3d);

  const colMistBotDawn = new THREE.Color(0xe6f2ff);
  const colMistBotDusk = new THREE.Color(0xf0b284);
  const colMistBotNight = new THREE.Color(0x2c5296);

  const colSnowIce = new THREE.Color(0xeaf6ff);
  const colSnowDusk = new THREE.Color(0xffdfc2);

  const tmpTop = new THREE.Color();
  const tmpMid = new THREE.Color();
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

    // 5a. 更新窗外户外全景画幅（精准跟随镜头 X 视差 + 昼夜调色）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      backdrop.material.emissiveIntensity =
        0.30 + sun * 0.16 + dusk * 0.14 + night * 0.10 + lightning * 0.35;
    }

    // 5a2. 更新窗外自然黄昏晚霞渐层天穹幕
    tmpTop.copy(colSkyZenithDawn);
    tmpMid.copy(colSkyMidDawn);
    tmpBot.copy(colSkyHorDawn);
    if (dusk > 0.01) {
      tmpTop.lerp(colSkyZenithDusk, dusk * 0.92);
      tmpMid.lerp(colSkyMidDusk, dusk * 0.92);
      tmpBot.lerp(colSkyHorDusk, dusk * 0.92);
    }
    if (night > 0.01) {
      tmpTop.lerp(colSkyZenithNight, night * 0.92);
      tmpMid.lerp(colSkyMidNight, night * 0.92);
      tmpBot.lerp(colSkyHorNight, night * 0.92);
    }
    extSunsetSkyMat.uniforms.uTime.value = elapsed;
    extSunsetSkyMat.uniforms.uZenithColor.value.copy(tmpTop);
    extSunsetSkyMat.uniforms.uMidColor.value.copy(tmpMid);
    extSunsetSkyMat.uniforms.uHorizonColor.value.copy(tmpBot);
    extSunsetSkyMat.uniforms.uOpacity.value = Math.min(0.84, 0.32 + dusk * 0.44 + night * 0.36);
    extSunsetSkyMat.uniforms.uLightning.value = lightning;

    // 5b. 窗外暮霞薄雾大气过渡层（克制透明度，保证立体分枝乔木清晰可见）
    tmpTop.copy(colMistTopDawn);
    tmpBot.copy(colMistBotDawn);
    if (dusk > 0.01) {
      tmpTop.lerp(colMistTopDusk, dusk * 0.88);
      tmpBot.lerp(colMistBotDusk, dusk * 0.85);
    }
    if (night > 0.01) {
      tmpTop.lerp(colMistTopNight, night * 0.92);
      tmpBot.lerp(colMistBotNight, night * 0.88);
    }
    extMistMat.uniforms.uTime.value = elapsed;
    extMistMat.uniforms.uTopColor.value.copy(tmpTop);
    extMistMat.uniforms.uBotColor.value.copy(tmpBot);
    extMistMat.uniforms.uOpacity.value = Math.min(0.32, 0.11 + fog * 0.18 + dusk * 0.06 + night * 0.08);
    extMistMat.uniforms.uLightning.value = lightning;

    // 5c. 窗外立体分枝庭院乔木随北境微风舒缓摇曳 + 实时树冠风动 Shader 更新
    const windMul = 0.65 + wind * 1.45;
    for (let i = 0; i < swayingTrees.length; i++) {
      const tc = swayingTrees[i];
      if (tc.update) {
        tc.update(elapsed + tc.phase, e);
      }
      tc.group.rotation.z = Math.sin(elapsed * 0.95 + tc.phase) * tc.amp * windMul;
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
