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

// 精确对齐 kitchen.js & near.js 三扇哥特拱高窗（-11.1 / 1.8 / 8.2），三层几何 100% 统一为优雅真哥特尖拱
const KITCHEN_WINDOWS = [
  { id: 'left', x: -11.1, y: 5.05, w: 2.86, h: 2.48, y0: 3.88, arched: true, springY: 5.49, apexY: 6.36, az: -0.22, theme: 'frost' },
  { id: 'center', x: 1.8, y: 5.22, w: 3.28, h: 2.50, y0: 4.02, arched: true, springY: 5.50, apexY: 6.52, az: -0.1, theme: 'contrast' },
  { id: 'right', x: 8.2, y: 5.05, w: 2.86, h: 2.48, y0: 3.88, arched: true, springY: 5.49, apexY: 6.36, az: -0.18, theme: 'frost' },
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
        obj.name === 'kitchen_high_window_pane' ||
        (
          gType === 'PlaneGeometry' &&
          Math.abs((params.width || 0) - 2.8) < 0.12 &&
          Math.abs((params.height || 0) - 2.35) < 0.12 &&
          Math.abs(tmpWorld.y - 5.05) < 0.15 &&
          Math.abs(tmpWorld.z - (-5.87)) < 0.2
        )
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

  const revealLeadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c5462,
    bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.iron : null,
    bumpScale: 0.012,
    roughnessMap: worldTex && worldTex.roughness ? worldTex.roughness.iron : null,
    roughness: 0.54,
    metalness: 0.42,
  }));

  const centerGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.06,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.06,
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

    const revealDepth = 0.54;
    const revealCenterZ = -6.172;
    const revealThick = 0.09;

    for (let i = 0; i < KITCHEN_WINDOWS.length; i++) {
      const ws = KITCHEN_WINDOWS[i];
      const pad = 0.02;
      const x0 = ws.x - ws.w * 0.5 + pad;
      const x1 = ws.x + ws.w * 0.5 - pad;
      const y0 = ws.y0 ?? (ws.arched ? 4.02 : (ws.y - ws.h * 0.5 + pad));
      const y1 = ws.arched ? ws.springY : (ws.y + ws.h * 0.5 - pad);

      const hole = new THREE.Path();
      const apexY = ws.apexY;
      const rise = apexY - y1;
      hole.moveTo(x0, y0);
      hole.lineTo(x0, y1);
      hole.quadraticCurveTo(x0, y1 + rise * 0.62, ws.x, apexY);
      hole.quadraticCurveTo(x1, y1 + rise * 0.62, x1, y1);
      hole.lineTo(x1, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      // 一体挤出连续平滑 U 形薄壁哥特尖拱窗洞内衬（100% 复用孔洞二次贝塞尔方程，根治锯齿白砖穿窗）
      const openW = x1 - x0;
      const sideH = y1 - y0;
      const halfW = openW * 0.5;
      const inHW = halfW + 0.004;
      const inRise = rise + 0.004;
      const outHW = inHW + revealThick;
      const outRise = inRise + revealThick;

      const archLinerShape = new THREE.Shape();
      archLinerShape.moveTo(-outHW, 0);
      archLinerShape.lineTo(-outHW, sideH);
      archLinerShape.quadraticCurveTo(-outHW, sideH + outRise * 0.62, 0, sideH + outRise);
      archLinerShape.quadraticCurveTo(outHW, sideH + outRise * 0.62, outHW, sideH);
      archLinerShape.lineTo(outHW, 0);
      archLinerShape.lineTo(inHW, 0);
      archLinerShape.lineTo(inHW, sideH);
      archLinerShape.quadraticCurveTo(inHW, sideH + inRise * 0.62, 0, sideH + inRise);
      archLinerShape.quadraticCurveTo(-inHW, sideH + inRise * 0.62, -inHW, sideH);
      archLinerShape.lineTo(-inHW, 0);
      archLinerShape.closePath();

      const archLinerGeo = tracker.geo(new THREE.ExtrudeGeometry(archLinerShape, {
        depth: revealDepth,
        bevelEnabled: false,
        curveSegments: 20,
      }));
      archLinerGeo.translate(0, 0, -revealDepth * 0.5);
      const archLinerMesh = new THREE.Mesh(archLinerGeo, revealStoneMat);
      archLinerMesh.position.set(ws.x, y0, revealCenterZ);

      const sillGeo = tracker.geo(new THREE.BoxGeometry(outHW * 2, revealThick, revealDepth));
      const botRev = new THREE.Mesh(sillGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.5, revealCenterZ);
      group.add(archLinerMesh, botRev);

      // 拱窗清透冰蓝玻璃（与尖拱轮廓严密匹配）
      const gShape = new THREE.Shape();
      gShape.moveTo(-halfW, 0);
      gShape.lineTo(-halfW, sideH);
      gShape.quadraticCurveTo(-halfW, sideH + rise * 0.62, 0, sideH + rise);
      gShape.quadraticCurveTo(halfW, sideH + rise * 0.62, halfW, sideH);
      gShape.lineTo(halfW, 0);
      gShape.closePath();
      const gMesh = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(gShape, 20)), centerGlassMat);
      gMesh.position.set(ws.x, y0, BACK_WALL_FRONT_Z - 0.05);
      group.add(gMesh);

      // 下段竖向纤细铅条（严格止于起拱横梁 y1 下方，零侵入上段四叶草玫瑰花格）+ 双道纤细水平铅条
      [-halfW * 0.48, halfW * 0.48].forEach((ox) => {
        const vBar = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(0.028, sideH, 0.04)),
          revealLeadMat
        );
        vBar.position.set(ws.x + ox, y0 + sideH * 0.5, BACK_WALL_FRONT_Z - 0.08);
        group.add(vBar);
      });
      [sideH * 0.34, sideH * 0.68].forEach((oy) => {
        const hBar = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(openW, 0.028, 0.04)),
          revealLeadMat
        );
        hBar.position.set(ws.x, y0 + oy, BACK_WALL_FRONT_Z - 0.08);
        group.add(hBar);
      });
    }

    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 20));
    remapWallUv(wallGeo, BACK_WALL_MIN_X, BACK_WALL_WIDTH, UPPER_WALL_MIN_Y, UPPER_WALL_HEIGHT);
    const frontWallMesh = new THREE.Mesh(wallGeo, found.upperWall.material);
    frontWallMesh.position.set(0, 0, BACK_WALL_FRONT_Z);
    frontWallMesh.receiveShadow = true;
    group.add(frontWallMesh);
  }

  // 1b. 可逆隐藏 kitchen.js 原始高窗玻璃背板（由上方三扇统一拱形清透霜蓝玻璃接管，dispose() 100% 复原）
  const paneMats = [];
  for (let i = 0; i < found.windowPanes.length; i++) {
    hideTemporarily(found.windowPanes[i]);
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外全景弧幕（assets/world3d/backdrops/kitchen_far.webp，fog:false 保持高清清晰透出！）
  //    彻底删除窗外平涂灰绿折纸三角山与浮空八面体柱，让真实精绘远景清晰呈现。
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/kitchen_far.webp',
    fallbackType: 'manor',
    width: 52,
    height: 15.6,
    curveRadius: 86,
    fog: false,
    opacity: 1.0,
    tint: 0xf4f8ff,
    edgeFade: false,
    emissiveIntensity: 0.82,
    parallax: 0.09,
    segsX: 38,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 5.55, -12.4);
  group.add(backdrop.group);

  // 2b. 窗外低矮覆雪石栏露台（严格压低至 y <= 3.92，仅在窗底边缘营造景深视差，零遮挡高清远景！）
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
    emissiveIntensity: 0.12,
    roughness: 0.56,
  }));

  const courtyardWall = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(34, 1.12, 0.52)),
    extStoneMat
  );
  courtyardWall.position.set(0, 3.22, -7.85);
  const courtyardSnow = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(34.2, 0.14, 0.60)),
    extSnowCapMat
  );
  courtyardSnow.position.set(0, 3.84, -7.85);
  extGroup.add(courtyardWall, courtyardSnow);
  const extLampHalos = [];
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
      ? [0xbae6fd, 0xffe8b4, 0x93c5fd]
      : [0xbae6fd, 0xe0f2fe, 0xfff3d4];

    // 纤细光尘粒子，中央高窗粒子束上移避开菜单黑板视域（彻底消除白点“头皮屑”！）
    const isCenter = ws.id === 'center';
    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((isCenter ? 24 : 20) * moteDensity),
      width: ws.w * 0.92,
      height: isCenter ? 2.4 : 3.6,
      depth: 2.2,
      colors,
      size: isCenter ? 8.5 : 9.0,
      opacity: isCenter ? 0.26 : 0.28,
      speed: 0.22,
      seed: 601 + i * 37,
    });
    beamMotes.group.position.set(
      ws.x + Math.sin(ws.az) * 0.85,
      isCenter ? ws.y - 0.35 : ws.y - 1.25,
      -4.15
    );
    beamMotes.group.rotation.set(0.42, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: isCenter ? 0.26 : 0.28, isExterior: false });

    // 高窗窗洞极克制冷蓝边缘柔晕（绝不洗白窗外实景！）
    const glowMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.06,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glowSp = new THREE.Sprite(glowMat);
    glowSp.position.set(ws.x, ws.y, -5.82);
    glowSp.scale.set(ws.w * 1.15, ws.h * 1.05, 1);
    group.add(glowSp);
    windowGlowSprites.push({ mat: glowMat, baseOp: 0.06, phase: i * 1.45 });
  }

  // 中央新增哥特拱窗克制丁达尔斜射光束（清透柔和无硬边，不压死远景）
  const centerShaft = H.createVolumetricShaft(tracker, {
    topR: 1.08,
    botR: 2.35,
    height: 10.2,
    color: 0xcbe8ff,
    opacity: 0.075,
    readabilityBoost: 0.64,
    streakIntensity: 0.52,
  });
  centerShaft.mesh.position.set(1.52, 2.25, -2.15);
  centerShaft.mesh.rotation.set(0.54, 0, -0.1);
  centerShaft.mesh.userData = centerShaft.mesh.userData || {};
  centerShaft.mesh.userData.isVolumetricShaft = true;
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
      backdrop.material.emissiveIntensity = 0.72 + sun * 0.18 + dusk * 0.12 + night * 0.08 + lightning * 0.35;
    }

    // 4b. 中央哥特高窗极清透玻璃与克制丁达尔斜射光束（杜绝灯箱过曝）
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.68);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.82);

    centerGlassMat.emissive.copy(tmpCol);
    centerGlassMat.emissiveIntensity = 0.05 + sun * 0.07 + dusk * 0.06 + night * 0.06 + lightning * 0.35;

    const shaftOp = (0.06 + sun * 0.06 + dusk * 0.06 + night * 0.04 + lightning * 0.14) * (1 - fogD * 0.3);
    centerShaft.setState(tmpCol.getHex(), shaftOp, elapsed);

    for (let i = 0; i < paneMats.length; i++) {
      paneMats[i].opacity = 0.04 + fogD * 0.04 + lightning * 0.06;
    }

    // 4c. 窗外极轻薄雾光幕（绝不糊死 kitchen_far.webp）
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.86);
    exteriorMistMat.uniforms.uTime.value = elapsed;
    exteriorMistMat.uniforms.uMistColor.value.copy(tmpCol);
    exteriorMistMat.uniforms.uMistOpacity.value = 0.035 + fogD * 0.11 + dusk * 0.03 + night * 0.04;
    exteriorMistMat.uniforms.uLightning.value = lightning;

    const extLampLevel = 0.36 + dusk * 0.44 + night * 0.56;
    for (let i = 0; i < extLampHalos.length; i++) {
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 5.0 + i * 1.7);
      extLampHalos[i].opacity = Math.min(0.88, extLampLevel * flk);
    }

    // 4d. 克制窗洞边缘柔晕与光尘
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.65);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.8);
    const glowFactor = 0.65 + sun * 0.25 + dusk * 0.22 + night * 0.18 + lightning * 0.45;
    for (let i = 0; i < windowGlowSprites.length; i++) {
      const wg = windowGlowSprites[i];
      const pulse = 0.92 + 0.08 * Math.sin(elapsed * 2.0 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.18, wg.baseOp * glowFactor * pulse);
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
