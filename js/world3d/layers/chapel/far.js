/**
 * js/world3d/layers/chapel/far.js
 * 冰蓝彩窗小礼拜堂（chapel）远景与圣光透窗层
 *
 * 严格零外部模块引入约束：全部依赖从 (THREE, ctx, built) 获取，资源全由 H.createTracker() 托管。
 * 核心层次：
 * 1. 可逆探测并透窗改造后墙（backWall）与高墙横带（midStringcourse）：
 *    精准开凿中央巨型玫瑰彩窗圆洞 + 四扇哥特尖拱彩窗洞，并补筑厚石窗洞内衬与外层石棂，
 *    将 5 扇彩绘玻璃融合为半透晶璃，让窗外圣洁蓝银圣殿远景透洒入堂（dispose 100% 复原）。
 * 2. 窗外严守 z < backWallZ - 1.2 挂载微弧全景画幅 chapel_far.webp，精确对齐玫瑰彩窗地平线与视差。
 * 3. 双层远景冰蓝极光/云霞神光雾幕、窗外高空星光微尘、斜泻入殿的 5 道丁达尔圣尘光柱与彩窗圣晕。
 * 4. 实时响应昼夜（dawn/dusk/night）、雾效、雷电与相机视差，零额外 PointLight、零每帧 GC。
 */

const BACK_WALL_Z = -6.75;
const BACK_WALL_FRONT_Z = -6.35;

// 与 chapel.js 完全对齐的 3 扇完整钴蓝/冰晶尖拱彩窗（第 4 扇 x=+11.5 已封实为管风琴背龛，杜绝残窗透缝）与中央巨型玫瑰彩窗坐标
const LANCET_WINDOWS = [
  { x: -11.5, y: 5.05, w: 2.8, h: 7.4, theme: 'cobalt', az: 0.16 },
  { x: -5.8, y: 5.05, w: 2.8, h: 7.4, theme: 'frost', az: 0.14 },
  { x: 5.8, y: 5.05, w: 2.8, h: 7.4, theme: 'frost', az: 0.12 },
];

const ROSE_WINDOW = {
  x: 0.0,
  y: 6.95,
  radius: 2.74,
  holeRadius: 2.64,
};

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -10.5, maxX: 10.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chapel_layer_far';

  // 用于 dispose() 时 100% 无损恢复 chapel.js 原始网格可见性与材质状态
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // ---------------------------------------------------------------------------
  // 1. 探测 chapel.js 既有后墙、高墙水平石带、4 扇尖拱彩窗与中央玫瑰彩窗
  // ---------------------------------------------------------------------------
  const found = {
    backWall: null,
    midStringcourse: null,
    lancetPanes: [],
    roseDisc: null,
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpPos = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpPos);

      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 38) < 0.2 &&
        Math.abs((params.height || 0) - 11.05) < 0.2 &&
        Math.abs(tmpPos.z - BACK_WALL_Z) < 0.25
      ) {
        found.backWall = obj;
        return;
      }

      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 35.8) < 0.2 &&
        Math.abs((params.height || 0) - 0.24) < 0.06 &&
        Math.abs(tmpPos.y - 9.55) < 0.15 &&
        Math.abs(tmpPos.z - (-6.25)) < 0.2
      ) {
        found.midStringcourse = obj;
        return;
      }

      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 2.8) < 0.15 &&
        Math.abs((params.height || 0) - 7.4) < 0.15 &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpPos.z - (-6.18)) < 0.25
      ) {
        found.lancetPanes.push(obj);
        return;
      }

      if (
        gType === 'CircleGeometry' &&
        Math.abs((params.radius || 0) - ROSE_WINDOW.radius) < 0.15 &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpPos.x - ROSE_WINDOW.x) < 0.2 &&
        Math.abs(tmpPos.y - ROSE_WINDOW.y) < 0.25 &&
        Math.abs(tmpPos.z - (-6.18)) < 0.25
      ) {
        found.roseDisc = obj;
      }
    });
  }

  // 深石窗洞内衬共享纯净雪瓷大理石 PBR 材质（仅由 tracker 托管，绝不触碰 built 材质，杜绝砖缝感）
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf1fa,
    bumpMap: marbleBump,
    bumpScale: 0.014,
    roughnessMap: marbleRough,
    roughness: 0.44,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 1a. 可逆替换后墙：精准开凿中央玫瑰窗圆洞 + 4 扇高耸尖拱彩窗洞，并补全厚石窗洞内壁
  if (found.backWall) {
    hideTemporarily(found.backWall);

    const wallMinX = -19.0;
    const wallWidth = 38.0;
    const wallMinY = 0.0;
    const wallHeight = 11.05;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    wallShape.lineTo(wallMinX, wallMinY + wallHeight);
    wallShape.closePath();

    const revealDepth = 0.82;
    const revealCenterZ = BACK_WALL_Z;
    const revealThick = 0.09;

    // 4 扇哥特尖拱彩窗开孔（与 chapel.js 尖拱 ShapeGeometry 精确同形，内缩藏于石窗框内沿零漏缝）
    for (let i = 0; i < LANCET_WINDOWS.length; i++) {
      const lw = LANCET_WINDOWS[i];
      const hw = lw.w * 0.5 - 0.08; // 1.32 (glass pane is 2.88 wide -> +0.12m embedded each side)
      const yBot = 1.42;
      const ySpring = 7.68;
      const yApex = 9.82;
      const rise = yApex - ySpring;

      const hole = new THREE.Path();
      hole.moveTo(lw.x - hw, yBot);
      hole.lineTo(lw.x - hw, ySpring);
      hole.quadraticCurveTo(lw.x - hw, ySpring + rise * 0.62, lw.x, yApex);
      hole.quadraticCurveTo(lw.x + hw, ySpring + rise * 0.62, lw.x + hw, ySpring);
      hole.lineTo(lw.x + hw, yBot);
      hole.closePath();
      wallShape.holes.push(hole);

      // 厚墙左右窗洞内壁、窗台内衬与顶部哥特尖拱内衬壳（无中央遮挡横杆，完整衬托 GPT 彩璃）
      const sideH = ySpring - yBot;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, sideH + 0.06, revealDepth));
      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(lw.x - hw - revealThick * 0.44, (yBot + ySpring) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(lw.x + hw + revealThick * 0.44, (yBot + ySpring) * 0.5, revealCenterZ);

      const sillRev = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2 + 0.18, revealThick, revealDepth)),
        revealStoneMat
      );
      sillRev.position.set(lw.x, yBot - revealThick * 0.44, revealCenterZ);

      // 顶部尖拱石洞内衬（沿 Z 轴拉伸双曲线尖拱壳体，贴合墙厚）
      const soffitShape = new THREE.Shape();
      const pad = 0.09;
      soffitShape.moveTo(-hw - pad, ySpring);
      soffitShape.quadraticCurveTo(-hw - pad, ySpring + (rise + pad) * 0.62, 0, yApex + pad * 1.08);
      soffitShape.quadraticCurveTo(hw + pad, ySpring + (rise + pad) * 0.62, hw + pad, ySpring);
      soffitShape.lineTo(hw, ySpring);
      soffitShape.quadraticCurveTo(hw, ySpring + rise * 0.62, 0, yApex);
      soffitShape.quadraticCurveTo(-hw, ySpring + rise * 0.62, -hw, ySpring);
      soffitShape.closePath();
      const soffitGeo = tracker.geo(new THREE.ExtrudeGeometry(soffitShape, {
        depth: revealDepth,
        bevelEnabled: false,
        curveSegments: 20,
      }));
      soffitGeo.translate(0, 0, -revealDepth * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(lw.x, 0, revealCenterZ);

      group.add(leftRev, rightRev, sillRev, soffit);
    }

    // 中央巨型玫瑰彩窗圆形开孔（内缩藏于深凹大理石外框后，无后置粗辐条遮挡 GPT 彩璃）
    const roseHole = new THREE.Path();
    roseHole.absarc(ROSE_WINDOW.x, ROSE_WINDOW.y, ROSE_WINDOW.holeRadius, 0, Math.PI * 2, true);
    wallShape.holes.push(roseHole);

    const roseDrumGeo = tracker.geo(
      new THREE.CylinderGeometry(ROSE_WINDOW.holeRadius + 0.02, ROSE_WINDOW.holeRadius + 0.02, revealDepth, 40, 1, true)
    );
    roseDrumGeo.rotateX(Math.PI * 0.5);
    const roseDrum = new THREE.Mesh(roseDrumGeo, revealStoneMat);
    roseDrum.position.set(ROSE_WINDOW.x, ROSE_WINDOW.y, revealCenterZ);
    group.add(roseDrum);

    // 替换后墙正面网格（严格复用原材质，不放入 tracker.mat 避免误释放）
    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 24));
    remapWallUv(wallGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    const wallMesh = new THREE.Mesh(wallGeo, found.backWall.material);
    wallMesh.position.set(0, 0, BACK_WALL_FRONT_Z);
    wallMesh.receiveShadow = true;
    group.add(wallMesh);
  }

  // 1b. 彻底隐藏高墙水平石带 midStringcourse（消除左柱与左一彩窗拱顶间悬空白色碎块/短条，由高层拱肋承托檐口线）
  if (found.midStringcourse) {
    hideTemporarily(found.midStringcourse);
  }

  // 1c. 保持 chapel.js 彩绘玻璃与中央玫瑰窗 100% 饱满不透明，绝不覆写为半透以免背景弧幕错位玫瑰窗透底重影
  const translucentLancets = [];
  const roseGlassMat = null;

  // ---------------------------------------------------------------------------
  // 2. 窗外圣洁蓝银远景全景弧幕 chapel_far.webp（全弧严格 z < backWallZ - 1.2 = -7.95）
  // ---------------------------------------------------------------------------
  // 几何校验：width=58, curveRadius=110 => thetaMax=0.2636 rad =>
  // 弧端前凸 deltaZ = (1 - cos(0.2636)) * 110 = 3.80m；弧心放 z = -14.2 =>
  // 弧端最前处 z = -10.40 < -7.95（余量 2.45m），零穿墙、零漏边；
  // height=22 居 y=3.0（覆盖 y∈[-8.0, +14.0]），令画幅圣光玫瑰窗（v≈0.72 → y≈7.8）与 3D 玫瑰彩窗精准同轴！
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/chapel_far.webp',
    fallbackType: 'cathedral',
    width: 58,
    height: 22,
    curveRadius: 110,
    fog: true,
    opacity: 1.0,
    tint: 0xf4f9ff,
    edgeFade: false,
    emissiveIntensity: 0.78,
    parallax: 0.09,
    segsX: 36,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 3.0, -14.2);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 3. 窗外双层圣洁冰蓝极光/云霞微雾光幕 + 高空彩窗神光晕（均严格在 z < -7.95）
  // ---------------------------------------------------------------------------
  function createCelestialMistLayer({ zPos, width, height, baseOpacity, speed, freqX }) {
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0x93c5fd) },
        uColorB: { value: new THREE.Color(0xe0f2fe) },
        uOpacity: { value: baseOpacity },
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
        uniform vec3 uColorA;
        uniform vec3 uColorB;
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
          float n1 = noise(vec2(vUv.x * ${freqX.toFixed(1)} + uTime * ${speed.toFixed(3)}, vUv.y * 3.1));
          float n2 = noise(vec2(vUv.x * ${(freqX * 2.1).toFixed(1)} - uTime * ${(speed * 1.4).toFixed(3)}, vUv.y * 5.2 + 2.3));
          float veil = n1 * 0.62 + n2 * 0.38;
          // 柔和垂向云雾丝带与高空极光光缕
          float aurora = smoothstep(0.32, 0.88, vUv.y) * (0.5 + 0.5 * sin(vUv.x * 16.0 + veil * 4.2 + uTime * 0.45));
          float lowerMist = smoothstep(0.68, 0.06, vUv.y) * (0.55 + 0.45 * veil);
          float mask = clamp(lowerMist * 0.68 + aurora * 0.48, 0.0, 1.0);
          vec3 col = mix(uColorA, uColorB, clamp(aurora * 0.8 + veil * 0.35, 0.0, 1.0));
          col += vec3(0.86, 0.94, 1.0) * uLightning * 0.55;
          float alpha = mask * (uOpacity + uLightning * 0.16);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, height)), mat);
    mesh.position.set(0, 5.8, zPos);
    group.add(mesh);
    return { mesh, mat, baseOpacity };
  }

  const mistLayers = [
    createCelestialMistLayer({ zPos: -11.6, width: 48, height: 18, baseOpacity: 0.128, speed: 0.055, freqX: 4.5 }),
    createCelestialMistLayer({ zPos: -8.9, width: 42, height: 15, baseOpacity: 0.104, speed: -0.075, freqX: 6.2 }),
  ];

  // 高空圣洁冰蓝光晕精灵（位于玫瑰窗与 3 扇高窗外侧 z = -8.25，玫瑰正心径向光雾微降约 21%，令蓝紫宝石层次与左翼皇家蓝挂旗更饱满通透）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const celestialHalos = [];
  const haloSpecs = [
    { x: 0.0, y: 7.05, z: -8.25, sx: 11.5, sy: 10.2, op: 0.30, col: 0xc4c0ff, isRose: true },
    { x: -11.5, y: 5.5, z: -8.25, sx: 5.6, sy: 9.2, op: 0.145, col: 0xa5b4fc, isRose: false },
    { x: -5.8, y: 5.5, z: -8.25, sx: 6.4, sy: 9.8, op: 0.21, col: 0xb6d8ff, isRose: false },
    { x: 5.8, y: 5.5, z: -8.25, sx: 6.4, sy: 9.8, op: 0.21, col: 0xb6d8ff, isRose: false },
  ];
  for (let i = 0; i < haloSpecs.length; i++) {
    const hs = haloSpecs[i];
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: hs.col,
      transparent: true,
      opacity: hs.op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(hMat);
    sp.position.set(hs.x, hs.y, hs.z);
    sp.scale.set(hs.sx, hs.sy, 1);
    group.add(sp);
    celestialHalos.push({ mat: hMat, sprite: sp, baseOp: hs.op, sx: hs.sx, sy: hs.sy, isRose: hs.isRose, phase: i * 1.25 });
  }

  // ---------------------------------------------------------------------------
  // 4. R7 体积光尘：玫瑰窗与三扇家族礼拜堂高窗斜泻的蓝紫/冰银/柔金丁达尔圣尘柱 + 窗外远景星光微尘
  // ---------------------------------------------------------------------------
  const moteDensityScale = isSoftware ? 0.62 : 1.0;
  const moteGroups = [];

  // 4a. 蓝紫玫瑰彩窗斜泻入圣坛与中殿的圣洁蓝紫银金丁达尔光尘柱（R9 协同主光束收敛，保持白石柱与显供台清透立体）
  const roseMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(92 * moteDensityScale),
    width: 4.8,
    height: 9.0,
    depth: 4.0,
    colors: [0xc4b5fd, 0xb6dcff, 0xffe8b0, 0xa5b4fc, 0xf8f6ff],
    size: 26,
    opacity: 0.50,
    speed: 0.25,
    seed: 107,
  });
  roseMotes.group.position.set(0.0, 4.15, -2.35);
  roseMotes.group.rotation.set(0.52, 0, -0.04);
  group.add(roseMotes.group);
  moteGroups.push({ handle: roseMotes, baseOp: 0.50, kind: 'interior' });

  // 4b. 三扇维斯特利亚家族礼拜堂尖拱彩窗斜泻入堂的蓝紫/冰银/淡金体积光尘柱（R9 协同微收防泛白）
  for (let i = 0; i < LANCET_WINDOWS.length; i++) {
    const lw = LANCET_WINDOWS[i];
    const colors = lw.theme === 'frost'
      ? [0xbae6fd, 0xc7d2fe, 0xe8f4ff, 0xffedb8]
      : [0xa5b4fc, 0x93c5fd, 0xffebb0, 0xede9fe];
    const bm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(52 * moteDensityScale),
      width: 2.75,
      height: 7.8,
      depth: 3.1,
      colors,
      size: 22,
      opacity: 0.46,
      speed: 0.23,
      seed: 211 + i * 37,
    });
    bm.group.position.set(lw.x + Math.sin(lw.az) * 1.55, 3.65, -2.95);
    bm.group.rotation.set(0.50, 0, lw.az);
    group.add(bm.group);
    moteGroups.push({ handle: bm, baseOp: 0.46, kind: 'interior' });
  }

  // 4c. 窗外远景高空神圣星尘漂浮层（z = -9.9，透过玫瑰窗与四扇彩窗清晰可见）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(96 * moteDensityScale),
    width: 34,
    height: 11.5,
    depth: 3.2,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff5d6, 0xc7d2fe],
    size: 26,
    opacity: 0.70,
    speed: 0.17,
    seed: 409,
  });
  extStarMotes.group.position.set(0, 6.2, -9.9);
  group.add(extStarMotes.group);
  moteGroups.push({ handle: extStarMotes, baseOp: 0.70, kind: 'exterior' });

  // ---------------------------------------------------------------------------
  // 5. 零 GC 帧更新
  // ---------------------------------------------------------------------------
  const colMistDawnA = new THREE.Color(0x93c5fd);
  const colMistDawnB = new THREE.Color(0xf0f9ff);
  const colMistDuskA = new THREE.Color(0x96b4ec);
  const colMistDuskB = new THREE.Color(0xffe1c2);
  const colMistNightA = new THREE.Color(0x3b76c8);
  const colMistNightB = new THREE.Color(0x93c5fd);

  const colHaloIce = new THREE.Color(0xb8d4ff);
  const colHaloDusk = new THREE.Color(0xdfd0ff);
  const colHaloNight = new THREE.Color(0x88b4ff);

  const colBackdropEmDawn = new THREE.Color(0xdbeeff);
  const colBackdropEmDusk = new THREE.Color(0xe6e0f8);
  const colBackdropEmNight = new THREE.Color(0x7cb8ff);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const lightning = e.lightningFlash || 0;

    // 5a. 更新窗外圣洁远景弧幕与视差
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpColA.copy(colBackdropEmDawn);
      if (dusk > 0.01) tmpColA.lerp(colBackdropEmDusk, dusk * 0.55);
      if (night > 0.01) tmpColA.lerp(colBackdropEmNight, night * 0.72);
      backdrop.material.emissive.copy(tmpColA);
      backdrop.material.emissiveIntensity =
        0.68 + sun * 0.28 + dusk * 0.24 + night * 0.26 + lightning * 0.60;
    }

    // 5b. 彩窗半透融合度随昼夜微调（保持琉璃纹样与窗外蓝银圣殿全景清晰融合）
    const lancetOp = 0.30 + sun * 0.05 + dusk * 0.04 - night * 0.03;
    for (let i = 0; i < translucentLancets.length; i++) {
      translucentLancets[i].opacity = lancetOp;
    }
    if (roseGlassMat) {
      roseGlassMat.opacity = 0.36 + sun * 0.05 + dusk * 0.04 - night * 0.03;
    }

    // 5c. 窗外双层极光/云霞神光雾幕
    tmpColA.copy(colMistDawnA);
    tmpColB.copy(colMistDawnB);
    if (dusk > 0.01) {
      tmpColA.lerp(colMistDuskA, dusk * 0.65);
      tmpColB.lerp(colMistDuskB, dusk * 0.52);
    }
    if (night > 0.01) {
      tmpColA.lerp(colMistNightA, night * 0.78);
      tmpColB.lerp(colMistNightB, night * 0.70);
    }
    for (let i = 0; i < mistLayers.length; i++) {
      const ml = mistLayers[i];
      ml.mat.uniforms.uTime.value = elapsed;
      ml.mat.uniforms.uColorA.value.copy(tmpColA);
      ml.mat.uniforms.uColorB.value.copy(tmpColB);
      ml.mat.uniforms.uOpacity.value = ml.baseOpacity + fog * 0.16 + dusk * 0.05 + night * 0.08;
      ml.mat.uniforms.uLightning.value = lightning;
    }

    // 5d. 高空彩窗冰蓝神光晕柔和呼吸
    tmpColA.copy(colHaloIce);
    if (dusk > 0.01) tmpColA.lerp(colHaloDusk, dusk * 0.32);
    if (night > 0.01) tmpColA.lerp(colHaloNight, night * 0.55);
    const haloBoost = 0.78 + sun * 0.28 + dusk * 0.26 + night * 0.22 + lightning * 0.55;
    for (let i = 0; i < celestialHalos.length; i++) {
      const ch = celestialHalos[i];
      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 1.45 + ch.phase);
      ch.mat.color.copy(tmpColA);
      ch.mat.opacity = Math.min(0.82, ch.baseOp * haloBoost * breathe);
      const sc = 0.97 + 0.04 * Math.sin(elapsed * 1.1 + ch.phase);
      ch.sprite.scale.set(ch.sx * sc, ch.sy * sc, 1);
    }

    // 5e. 室内外体积光尘更新
    for (let i = 0; i < moteGroups.length; i++) {
      const mg = moteGroups[i];
      mg.handle.update(safeDt, elapsed, e);
      if (mg.kind === 'exterior' && mg.handle.material && mg.handle.material.uniforms && mg.handle.material.uniforms.uOpacity) {
        const extBoost = 0.76 + night * 0.36 + dusk * 0.24 + sun * 0.14;
        mg.handle.material.uniforms.uOpacity.value = Math.min(0.92, mg.baseOp * extBoost);
      }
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
