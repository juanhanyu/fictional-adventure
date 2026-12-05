/**
 * js/world3d/layers/kitchen/far.js
 * 暖炉大厨房（kitchen）远景层精修
 *
 * 职责与层次：
 * 1. 可逆探测 kitchen.js 后墙上段（upperWall）与两扇高窗发光背板，精准开孔保留原材质 1:1 UV，
 *    并在中段壁柱间增开中央哥特透视大高窗，将原高窗转为清透霜蓝玻璃，dispose() 时 100% 复原。
 * 2. 于后墙外侧挂载微弧全景画幅 assets/world3d/backdrops/kitchen_far.webp（全弧严格 z < -7.6），
 *    呈现窗外清冽北境晨雪/星夜庭院尖塔与厨内砖炉暖金火光的迷人冷暖光对比。
 * 3. 构建窗外覆雪石栏露台、冬青冷杉剪影、远庭暖灯、冷调雪雾 GLSL 光幕及漂雪粒子，
 *    并沿三扇高窗斜射入厨房铺设多层冰蓝/暖金体积光尘（H.createSunbeamDustMotes）。
 */

const BACK_WALL_FRONT_Z = -5.9;
const BACK_WALL_CENTER_Z = -6.15;
const BACK_WALL_MIN_X = -17.2;
const BACK_WALL_WIDTH = 34.4;
const UPPER_WALL_MIN_Y = 3.55;
const UPPER_WALL_HEIGHT = 4.8;

// 精确对齐 kitchen.js 左右高窗（-11.1, 8.2）+ 中央壁柱间新增哥特景深拱窗（1.8）
const KITCHEN_WINDOWS = [
  { id: 'left', x: -11.1, y: 5.05, w: 2.8, h: 2.35, arched: false, az: -0.22, theme: 'frost' },
  { id: 'center', x: 1.8, y: 5.22, w: 3.24, h: 2.44, arched: true, springY: 5.45, apexY: 6.5, az: -0.1, theme: 'contrast' },
  { id: 'right', x: 8.2, y: 5.05, w: 2.8, h: 2.35, arched: false, az: -0.18, theme: 'frost' },
];

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -10.5, maxX: 10.5 };
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'kitchen_layer_far';

  const restorers = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------
  // 1. 探测 kitchen.js 既有后墙上段与高窗背板，执行无损可逆实景透窗开孔
  // ---------------------------------------------------------------------------
  const found = {
    upperWall: null,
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
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - BACK_WALL_WIDTH) < 0.2 &&
        Math.abs((params.height || 0) - UPPER_WALL_HEIGHT) < 0.15 &&
        Math.abs(tmpWorld.y - 5.95) < 0.15 &&
        Math.abs(tmpWorld.z - BACK_WALL_CENTER_Z) < 0.25
      ) {
        found.upperWall = obj;
        return;
      }

      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 2.8) < 0.12 &&
        Math.abs((params.height || 0) - 2.35) < 0.12 &&
        Math.abs(tmpWorld.y - 5.05) < 0.15 &&
        Math.abs(tmpWorld.z - (-5.87)) < 0.2
      ) {
        found.windowPanes.push(obj);
      }
    });
  }

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9d2c5,
    bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null,
    bumpScale: 0.024,
    roughnessMap: worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null,
    roughness: 0.68,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }));

  const revealOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x452b1a,
    bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.walnut : null,
    bumpScale: 0.018,
    roughnessMap: worldTex && worldTex.roughness ? worldTex.roughness.walnut : null,
    roughness: 0.68,
    metalness: 0.06,
  }));

  const centerGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.22,
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  }));

  // 1a. 重建带 3 扇精准透窗孔洞的后墙上段（沿用原 upperWall 材质，严禁交 tracker 销毁）
  if (found.upperWall) {
    hideTemporarily(found.upperWall);

    const wallShape = new THREE.Shape();
    wallShape.moveTo(BACK_WALL_MIN_X, UPPER_WALL_MIN_Y);
    wallShape.lineTo(BACK_WALL_MIN_X + BACK_WALL_WIDTH, UPPER_WALL_MIN_Y);
    wallShape.lineTo(BACK_WALL_MIN_X + BACK_WALL_WIDTH, UPPER_WALL_MIN_Y + UPPER_WALL_HEIGHT);
    wallShape.lineTo(BACK_WALL_MIN_X, UPPER_WALL_MIN_Y + UPPER_WALL_HEIGHT);
    wallShape.closePath();

    const revealDepth = 0.56;
    const revealCenterZ = BACK_WALL_CENTER_Z;
    const revealThick = 0.085;

    for (let i = 0; i < KITCHEN_WINDOWS.length; i++) {
      const ws = KITCHEN_WINDOWS[i];
      const pad = 0.04;
      const x0 = ws.x - ws.w * 0.5 + pad;
      const x1 = ws.x + ws.w * 0.5 - pad;
      const y0 = ws.arched ? 4.02 : (ws.y - ws.h * 0.5 + pad);
      const y1 = ws.arched ? ws.springY : (ws.y + ws.h * 0.5 - pad);

      const hole = new THREE.Path();
      if (ws.arched) {
        const apexY = ws.apexY;
        const rise = apexY - y1;
        hole.moveTo(x0, y0);
        hole.lineTo(x0, y1);
        hole.quadraticCurveTo(x0, y1 + rise * 0.62, ws.x, apexY);
        hole.quadraticCurveTo(x1, y1 + rise * 0.62, x1, y1);
        hole.lineTo(x1, y0);
        hole.closePath();
      } else {
        hole.moveTo(x0, y0);
        hole.lineTo(x0, y1);
        hole.lineTo(x1, y1);
        hole.lineTo(x1, y0);
        hole.closePath();
      }
      wallShape.holes.push(hole);

      // 厚实石砌深窗洞内衬，杜绝侧视薄纸感
      const openW = x1 - x0;
      const sideH = y1 - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, sideH + 0.06, revealDepth));
      const sillGeo = tracker.geo(new THREE.BoxGeometry(openW + 0.16, revealThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.45, (y0 + y1) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.45, (y0 + y1) * 0.5, revealCenterZ);
      const botRev = new THREE.Mesh(sillGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.42, revealCenterZ);
      group.add(leftRev, rightRev, botRev);

      if (!ws.arched) {
        const topRev = new THREE.Mesh(sillGeo, revealStoneMat);
        topRev.position.set(ws.x, y1 + revealThick * 0.42, revealCenterZ);
        // 外侧双层细窗棂增加前后立体视差
        const outerV = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(0.055, sideH, 0.06)),
          revealOakMat
        );
        outerV.position.set(ws.x, (y0 + y1) * 0.5, BACK_WALL_CENTER_Z - 0.18);
        const outerH = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(openW, 0.055, 0.06)),
          revealOakMat
        );
        outerH.position.set(ws.x, y0 + sideH * 0.54, BACK_WALL_CENTER_Z - 0.18);
        group.add(topRev, outerV, outerH);
      } else {
        // 中央哥特尖拱窗内衬斜肋 + 外层细木窗格 + 清透冷蓝玻璃薄膜
        const archSteps = 8;
        const halfW = openW * 0.5;
        const rise = ws.apexY - y1;
        for (let s = 0; s < archSteps; s++) {
          const t0 = s / archSteps;
          const t1 = (s + 1) / archSteps;
          const tm = (t0 + t1) * 0.5;
          for (const side of [-1, 1]) {
            const px = ws.x + side * halfW * (1 - tm * tm);
            const py = y1 + rise * (2 * tm - tm * tm) * 0.98;
            const seg = new THREE.Mesh(
              tracker.geo(new THREE.BoxGeometry(0.28, 0.09, revealDepth)),
              revealStoneMat
            );
            seg.position.set(px, py + 0.03, revealCenterZ);
            seg.rotation.z = side * (0.35 + tm * 0.65);
            group.add(seg);
          }
        }

        // 中央拱窗清透冰蓝玻璃（与尖拱轮廓严密匹配）
        const gShape = new THREE.Shape();
        gShape.moveTo(-halfW, 0);
        gShape.lineTo(-halfW, sideH);
        gShape.quadraticCurveTo(-halfW, sideH + rise * 0.62, 0, sideH + rise);
        gShape.quadraticCurveTo(halfW, sideH + rise * 0.62, halfW, sideH);
        gShape.lineTo(halfW, 0);
        gShape.closePath();
        const gMesh = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(gShape, 18)), centerGlassMat);
        gMesh.position.set(ws.x, y0, BACK_WALL_FRONT_Z - 0.05);
        group.add(gMesh);

        // 中央窗细铅条方格
        [-halfW * 0.45, halfW * 0.45].forEach((ox) => {
          const vBar = new THREE.Mesh(
            tracker.geo(new THREE.BoxGeometry(0.048, sideH + rise * 0.56, 0.06)),
            revealOakMat
          );
          vBar.position.set(ws.x + ox, y0 + (sideH + rise * 0.56) * 0.5, BACK_WALL_FRONT_Z - 0.08);
          group.add(vBar);
        });
        [0.48, 1.05].forEach((oy) => {
          const hBar = new THREE.Mesh(
            tracker.geo(new THREE.BoxGeometry(openW, 0.048, 0.06)),
            revealOakMat
          );
          hBar.position.set(ws.x, y0 + oy, BACK_WALL_FRONT_Z - 0.08);
          group.add(hBar);
        });
      }
    }

    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 16));
    remapWallUv(wallGeo, BACK_WALL_MIN_X, BACK_WALL_WIDTH, UPPER_WALL_MIN_Y, UPPER_WALL_HEIGHT);
    const frontWallMesh = new THREE.Mesh(wallGeo, found.upperWall.material);
    frontWallMesh.position.set(0, 0, BACK_WALL_FRONT_Z);
    frontWallMesh.receiveShadow = true;
    group.add(frontWallMesh);
  }

  // 1b. 将左右原高窗不透明背板改为清透霜蓝玻璃，既保留昼夜光感又透出窗外雪景全景
  const paneMats = [];
  for (let i = 0; i < found.windowPanes.length; i++) {
    const mat = found.windowPanes[i].material;
    if (!mat) continue;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
      roughness: mat.roughness,
    };
    mat.transparent = true;
    mat.opacity = 0.14;
    mat.depthWrite = false;
    mat.roughness = 0.1;
    mat.needsUpdate = true;
    paneMats.push(mat);
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.roughness = prev.roughness;
      mat.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外全景弧幕（assets/world3d/backdrops/kitchen_far.webp）
  //    几何校核：width=58, curveRadius=86 => thetaMax=0.3372 rad =>
  //    弧端前凸 (1 - cos(0.3372)) * 86 = 4.84m；中心 z=-13.2 =>
  //    弧端最前处 z = -8.36 < -6.40 - 1.2 (-7.60)，绝对零穿墙、零漏边。
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/kitchen_far.webp',
    fallbackType: 'manor',
    width: 58,
    height: 16.2,
    curveRadius: 86,
    fog: true,
    opacity: 1.0,
    tint: 0xeaf4ff,
    edgeFade: false,
    emissiveIntensity: 0.64,
    parallax: 0.1,
    segsX: 38,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 6.15, -13.2);
  group.add(backdrop.group);

  // 2b. 窗外立体中远景庭院层（z = -7.6 ~ -10.8，赋予左右走动清晰 HD-2D 真实视差）
  const extGroup = new THREE.Group();
  extGroup.name = 'kitchen_exterior_winter_courtyard';

  const extStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd9ee,
    roughness: 0.64,
    metalness: 0.05,
  }));
  const extSnowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f7ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.18,
    roughness: 0.52,
  }));
  const extPineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1c3a4f,
    emissive: new THREE.Color(0x1e3a5f),
    emissiveIntensity: 0.16,
    roughness: 0.86,
    flatShading: true,
  }));
  const extLampCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe4a0 }));

  // 窗外覆雪公爵府庭院矮墙与栏柱（y <= 4.35，从窗底斜望具景深又不挡远方雪塔全景）
  const courtyardWall = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(34, 1.25, 0.55)),
    extStoneMat
  );
  courtyardWall.position.set(0, 3.35, -7.85);
  const courtyardSnow = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(34.2, 0.16, 0.64)),
    extSnowCapMat
  );
  courtyardSnow.position.set(0, 4.02, -7.85);
  extGroup.add(courtyardWall, courtyardSnow);

  // 窗外冷杉雪松与庭院暖灯（错落布置于三扇高窗外缘，增添视差而不遮挡远景雪塔全景）
  const extLampHalos = [];
  const pineSpots = [
    { x: -13.8, z: -9.8, s: 0.92 },
    { x: -8.6, z: -10.4, s: 0.85 },
    { x: -0.7, z: -10.1, s: 0.88 },
    { x: 4.3, z: -10.4, s: 0.94 },
    { x: 5.9, z: -9.9, s: 0.84 },
    { x: 10.8, z: -10.3, s: 0.92 },
  ];
  const pineConeGeo = tracker.geo(new THREE.ConeGeometry(0.72, 3.1, 7));
  const pineTopSnowGeo = tracker.geo(new THREE.ConeGeometry(0.48, 1.35, 7));
  for (let i = 0; i < pineSpots.length; i++) {
    const ps = pineSpots[i];
    const pine = new THREE.Mesh(pineConeGeo, extPineMat);
    pine.position.set(ps.x, 4.45 * ps.s, ps.z);
    pine.scale.setScalar(ps.s);
    const snowCap = new THREE.Mesh(pineTopSnowGeo, extSnowCapMat);
    snowCap.position.set(ps.x, 5.25 * ps.s, ps.z + 0.06);
    snowCap.scale.setScalar(ps.s);
    extGroup.add(pine, snowCap);
  }

  const extLampXs = [-11.8, 0.5, 3.1, 8.9];
  const lampPostGeo = tracker.geo(new THREE.CylinderGeometry(0.08, 0.12, 1.45, 7));
  const lampOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 1));
  for (let i = 0; i < extLampXs.length; i++) {
    const lx = extLampXs[i];
    const post = new THREE.Mesh(lampPostGeo, extStoneMat);
    post.position.set(lx, 4.35, -7.85);
    const orb = new THREE.Mesh(lampOrbGeo, extLampCoreMat);
    orb.position.set(lx, 5.15, -7.85);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
      color: 0xffd78a,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(lx, 5.16, -7.78);
    halo.scale.set(1.65, 1.65, 1);
    extLampHalos.push(haloMat);
    extGroup.add(post, orb, halo);
  }
  group.add(extGroup);

  // 2c. 窗外冷色薄雾层次 GLSL 光幕（z = -7.15，强化清冽冷蓝与室内暖炉金火对比）
  const exteriorMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0x9ecbff) },
      uMistOpacity: { value: 0.22 },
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
      uniform float uMistOpacity;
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
        float drift1 = noise(vec2(vUv.x * 5.2 + uTime * 0.08, vUv.y * 2.6));
        float drift2 = noise(vec2(vUv.x * 9.5 - uTime * 0.05, vUv.y * 4.4 + 1.7));
        float mist = (drift1 * 0.65 + drift2 * 0.35);
        float band = smoothstep(0.96, 0.14, vUv.y) * smoothstep(0.02, 0.25, vUv.y);
        vec3 col = uMistColor + vec3(0.78, 0.90, 1.0) * uLightning * 0.65;
        float alpha = clamp((0.45 + 0.55 * mist) * band * uMistOpacity + uLightning * 0.2, 0.0, 0.85);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const exteriorMistMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(38, 9.5)),
    exteriorMistMat
  );
  exteriorMistMesh.position.set(0, 5.4, -7.15);
  group.add(exteriorMistMesh);

  // ---------------------------------------------------------------------------
  // 3. 体积光尘（H.createSunbeamDustMotes）、窗外微飘晨雪与冷暖折射光晕
  // ---------------------------------------------------------------------------
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const moteHandles = [];
  const windowGlowSprites = [];

  for (let i = 0; i < KITCHEN_WINDOWS.length; i++) {
    const ws = KITCHEN_WINDOWS[i];
    const colors = ws.theme === 'contrast'
      ? [0xbae6fd, 0xe0f2fe, 0xffe4a8, 0x93c5fd]
      : [0xbae6fd, 0xe0f2fe, 0x7dd3fc, 0xfff3d4];

    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((ws.arched ? 62 : 42) * moteDensity),
      width: ws.w * 1.12,
      height: 4.8,
      depth: 2.8,
      colors,
      size: ws.arched ? 22 : 19,
      opacity: ws.arched ? 0.68 : 0.58,
      speed: 0.26,
      seed: 601 + i * 37,
    });
    beamMotes.group.position.set(
      ws.x + Math.sin(ws.az) * 1.15,
      ws.y - 1.55,
      -3.75
    );
    beamMotes.group.rotation.set(0.46, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: ws.arched ? 0.68 : 0.58, isExterior: false });

    // 高窗窗洞内口冷蓝晨光晕精灵
    const glowMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
      color: 0xbae6fd,
      transparent: true,
      opacity: ws.arched ? 0.34 : 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glowSp = new THREE.Sprite(glowMat);
    glowSp.position.set(ws.x, ws.y, -5.82);
    glowSp.scale.set(ws.w * 2.05, ws.h * 1.48, 1);
    group.add(glowSp);
    windowGlowSprites.push({ mat: glowMat, baseOp: ws.arched ? 0.34 : 0.26, phase: i * 1.45 });
  }

  // 中央新增哥特拱窗专属冷暖斜射丁达尔光束（与原两扇高窗光束浑然一体）
  const centerShaft = H.createVolumetricShaft(tracker, {
    topR: 1.18,
    botR: 2.75,
    height: 10.6,
    color: 0xcbe8ff,
    opacity: 0.19,
  });
  centerShaft.mesh.position.set(1.52, 2.15, -2.05);
  centerShaft.mesh.rotation.set(0.56, 0, -0.1);
  group.add(centerShaft.mesh);

  // 窗外轻盈飘落晨雪/星尘粒子（z = -7.0 ~ -10.8，零每帧 GC）
  const snowCount = Math.round(135 * moteDensity);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  let rngState = 27941;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = (nextRand() - 0.5) * 34;
    snowPos[i3 + 1] = 2.8 + nextRand() * 6.4;
    snowPos[i3 + 2] = -7.0 - nextRand() * 3.8;
    snowVel[i3] = -0.24 - nextRand() * 0.28;
    snowVel[i3 + 1] = -0.38 - nextRand() * 0.46;
    snowVel[i3 + 2] = (nextRand() - 0.5) * 0.06;
    snowPhase[i] = nextRand() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xe6f4ff,
    size: 0.28,
    transparent: true,
    opacity: 0.64,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // ---------------------------------------------------------------------------
  // 4. 零 GC 预分配色彩与实时帧更新
  // ---------------------------------------------------------------------------
  const colMistDawn = new THREE.Color(0xaed8ff);
  const colMistDusk = new THREE.Color(0x9b8ad4);
  const colMistNight = new THREE.Color(0x3a6cc2);

  const colWinDawn = new THREE.Color(0xc7e6ff);
  const colWinDusk = new THREE.Color(0xffcfa2);
  const colWinNight = new THREE.Color(0x78b8ff);

  const colSnowIce = new THREE.Color(0xe6f4ff);
  const colSnowDusk = new THREE.Color(0xffe4cc);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fogD = e.fogDensity || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;

    // 4a. 窗外弧幕视差与昼夜色调联动
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);
    if (backdrop.material) {
      backdrop.material.emissiveIntensity = 0.48 + sun * 0.22 + dusk * 0.16 + night * 0.18 + lightning * 0.6;
    }

    // 4b. 中央哥特高窗冷暖玻璃与丁达尔斜射光束
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.68);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.82);

    centerGlassMat.emissive.copy(tmpCol);
    centerGlassMat.emissiveIntensity = 0.2 + sun * 0.24 + dusk * 0.22 + night * 0.28 + lightning * 1.1;

    const shaftOp = (0.14 + sun * 0.13 + dusk * 0.12 + night * 0.09 + lightning * 0.24) * (1 - fogD * 0.3);
    centerShaft.setState(tmpCol.getHex(), shaftOp, elapsed);

    for (let i = 0; i < paneMats.length; i++) {
      paneMats[i].opacity = 0.14 + fogD * 0.07 + lightning * 0.1;
    }

    // 4c. 窗外冷蓝薄雾光幕与庭院远灯
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.86);
    exteriorMistMat.uniforms.uTime.value = elapsed;
    exteriorMistMat.uniforms.uMistColor.value.copy(tmpCol);
    exteriorMistMat.uniforms.uMistOpacity.value = 0.11 + fogD * 0.24 + dusk * 0.06 + night * 0.08;
    exteriorMistMat.uniforms.uLightning.value = lightning;

    const extLampLevel = 0.36 + dusk * 0.44 + night * 0.56;
    for (let i = 0; i < extLampHalos.length; i++) {
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 5.0 + i * 1.7);
      extLampHalos[i].opacity = Math.min(0.88, extLampLevel * flk);
    }

    // 4d. 窗洞折射光晕与光尘
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.65);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.8);
    const glowFactor = 0.72 + sun * 0.35 + dusk * 0.32 + night * 0.26 + lightning * 0.65;
    for (let i = 0; i < windowGlowSprites.length; i++) {
      const wg = windowGlowSprites[i];
      const pulse = 0.9 + 0.1 * Math.sin(elapsed * 2.0 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.72, wg.baseOp * glowFactor * pulse);
    }

    for (let i = 0; i < moteHandles.length; i++) {
      moteHandles[i].handle.update(safeDt, elapsed, e);
    }

    // 4e. 窗外轻雪星尘漂落
    tmpCol.copy(colSnowIce);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.36);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.86, 0.52 + night * 0.22 + fogD * 0.18);

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.4;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.24) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.6 + ph) * 0.06) * safeDt;

      if (y < 2.6) y = 9.2;
      if (x < -17.2) x = 17.2;
      else if (x > 17.2) x = -17.2;
      if (z < -10.9) z = -7.0;
      else if (z > -6.95) z = -10.8;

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
