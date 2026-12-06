/**
 * js/world3d/layers/jikan/far.js
 * 澄岚镇 · 霁馆剑道庭院（jikan）远景层精修（R1 / R7 / R9 / R10）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 *   1. 无损可逆隐藏 jikan.js 粗糙 4 面棱锥远山占位与单调平面天幕（dispose() 100% 复原），
 *      于庭院围墙外侧安全深度（z = -20.8，曲线端点 z = -14.74 < 围墙 -14.1）挂载微弧全景画幅
 *      assets/world3d/backdrops/jikan_far.webp（fallbackType: 'manor'），地平线精准衔接围墙压顶瓦与后廊飞檐。
 *   2. 围墙外侧修竹轻摇剪影群（InstancedMesh 竹竿竹节 + 多层摇曳竹叶团），左右构图框景并在中央与侧隙
 *      留出舒展视窗，让雪庭远檐与澄岚寒山全景清雅露头。
 *   3. 远檐清雪薄雾弧带（自定义 GLSL 水平大气雾带，随昼夜在雪瓷冷蓝/暮紫淡金/寒夜靛蓝间丝滑流转）。
 *   4. 高空微雪星尘微粒与窗外柔光星辉（零每帧 GC，随风轻摆、随昼夜/闪电联动明暗）。
 */

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -11.0, maxX: 11.0 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'jikan_layer_far';

  // 100% 可逆复原队列（dispose 时恢复 jikan.js 原有构件可见性）
  const restorers = [];
  function hideReversibly(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      obj.visible = prevVisible;
    });
  }

  // 确定性伪随机生成器（避免 Math.random 带来帧间或次间差异）
  let rngState = 8032026;
  function rand() {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  }

  // ---------------------------------------------------------------------------
  // 1. 探测并可逆隐藏 jikan.js 粗糙低模远山棱锥（ConeGeometry 4 面）与原平直天幕
  //    严禁改动围墙、雪地、松梅主干、建筑或任何交互/出口构件
  // ---------------------------------------------------------------------------
  let replacedCones = 0;
  let replacedSkyPlanes = 0;

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // (a) 4 座低模 4 棱锥远山剪影（z ≈ -15.8 ~ -16.2，radialSegments === 4）
      if (
        gType === 'ConeGeometry' &&
        params.radialSegments === 4 &&
        tmpWorld.z < -14.8 &&
        tmpWorld.y > 2.5 &&
        obj.material &&
        obj.material.isMeshBasicMaterial
      ) {
        hideReversibly(obj);
        replacedCones++;
        return;
      }

      // (b) 位于 z = -17.4 的平直 GLSL 幕墙（88 x 28），让位于后方更宏阔的微弧全景画幅
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 88) < 1.0 &&
        Math.abs((params.height || 0) - 28) < 1.0 &&
        tmpWorld.z < -16.5 &&
        obj.material &&
        obj.material.isShaderMaterial
      ) {
        hideReversibly(obj);
        replacedSkyPlanes++;
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 远景全景微弧画幅：assets/world3d/backdrops/jikan_far.webp
  //    几何安全校核：width=78, height=18.5, curveRadius=118 => thetaMax = 39/118 = 0.330 rad
  //    弧端前凸 deltaZ = (1 - cos(0.330)) * 118 = 6.38m；
  //    中心置于 z = -21.2 => 弧端最前处 z = -14.82 < 庭院矮墙背侧(-14.31)，
  //    严格零穿墙、零漏边；下调中心至 y = 4.1（覆盖 y ∈ [-5.15, 13.35]），
  //    让雪山主峰、绯紫霞云、远桥与雪城精准铺满 y ∈ [1.2, 4.8] 后廊观景窗，
  //    同时彻底移除挡景的灰蓝远屋方盒剪影！
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/jikan_far.webp',
    fallbackType: 'manor',
    width: 78,
    height: 18.5,
    curveRadius: 118,
    fog: false,
    opacity: 1.0,
    tint: 0xdbe8f6,
    edgeFade: false,
    emissiveIntensity: 0.30,
    parallax: 0.09,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 4.1, -21.2);
  group.add(backdrop.group);

  // 顶部微弧霞空无缝延伸幕（覆盖 y ∈ [12.4, 24.4]，防止 far 广角抬仰在画幅顶缘 y=13.35 上方漏黑底）
  const upperCurtainGeo = tracker.geo(new THREE.PlaneGeometry(92, 12.0, 32, 2));
  const ucPos = upperCurtainGeo.attributes.position;
  for (let i = 0; i < ucPos.count; i++) {
    const vx = ucPos.getX(i);
    const theta = Math.max(-1.22, Math.min(1.22, vx / 118));
    ucPos.setX(i, Math.sin(theta) * 118);
    ucPos.setZ(i, (1 - Math.cos(theta)) * 118);
  }
  ucPos.needsUpdate = true;
  upperCurtainGeo.computeVertexNormals();

  const upperCurtainMat = tracker.mat(new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: {
      uBotCol: { value: new THREE.Color(0x524672) },
      uTopCol: { value: new THREE.Color(0x1c2c52) },
      uFlash: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBotCol;
      uniform vec3 uTopCol;
      uniform float uFlash;
      varying vec2 vUv;
      void main() {
        vec3 col = mix(uBotCol, uTopCol, smoothstep(0.0, 0.85, vUv.y));
        col += vec3(0.65, 0.80, 1.0) * uFlash * 0.40;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const upperSkyCurtain = new THREE.Mesh(upperCurtainGeo, upperCurtainMat);
  upperSkyCurtain.position.set(0, 18.4, -21.55);
  group.add(upperSkyCurtain);

  // 顶部天穹封口补片（衔接延伸幕顶缘，严防极限俯仰透黑）
  const skyCanopyMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x1c2c52,
    side: THREE.DoubleSide,
  }));
  const upperSkyBand = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(96, 22)),
    skyCanopyMat
  );
  upperSkyBand.rotation.x = Math.PI * 0.5;
  upperSkyBand.position.set(0, 22.8, -14.5);
  group.add(upperSkyBand);

  // ---------------------------------------------------------------------------
  // 4. 院外两侧疏竹框景层（严格退居极左右外侧 |x| >= 12.2，中央及中侧远景 100% 澄澈零竖杆！）
  //    每株竹采用更纤细雅致的墨青竹竿，并从低中腰至梢头铺设 3 层手绘竹叶团，杜绝光秃工地竖杆感。
  // ---------------------------------------------------------------------------
  const bambooCaneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x355c4e,
    emissive: new THREE.Color(0x162d2a),
    emissiveIntensity: 0.14,
    roughness: 0.68,
    metalness: 0.03,
  }));

  function createBambooLeafTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const g = cv.getContext('2d');
    if (!g) return null;

    g.clearRect(0, 0, 256, 256);
    // 手绘水墨青竹叶簇（带微霜雪白高光）
    const fronds = [
      { cx: 128, cy: 138, ang: -1.12, len: 96, w: 15, col: '#245247' },
      { cx: 128, cy: 132, ang: -0.68, len: 108, w: 16, col: '#2f6859' },
      { cx: 128, cy: 128, ang: -0.22, len: 112, w: 17, col: '#367564' },
      { cx: 128, cy: 130, ang: 0.28, len: 106, w: 16, col: '#2c6356' },
      { cx: 128, cy: 136, ang: 0.78, len: 94, w: 15, col: '#214b42' },
      { cx: 128, cy: 144, ang: 1.24, len: 82, w: 14, col: '#1c403a' },
      { cx: 112, cy: 108, ang: -0.92, len: 80, w: 13, col: '#428473' },
      { cx: 144, cy: 108, ang: 0.92, len: 80, w: 13, col: '#3c7a6b' },
      { cx: 128, cy: 96, ang: -0.38, len: 86, w: 13, col: '#529483' },
      { cx: 128, cy: 96, ang: 0.42, len: 84, w: 13, col: '#4c8c7d' },
    ];
    for (let i = 0; i < fronds.length; i++) {
      const f = fronds[i];
      g.save();
      g.translate(f.cx, f.cy);
      g.rotate(f.ang);
      g.fillStyle = f.col;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(-f.w, -f.len * 0.45, 0, -f.len);
      g.quadraticCurveTo(f.w, -f.len * 0.45, 0, 0);
      g.closePath();
      g.fill();

      // 叶脊冷雪微霜高光
      g.strokeStyle = 'rgba(222, 242, 255, 0.38)';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(0, -6);
      g.lineTo(0, -f.len * 0.82);
      g.stroke();
      g.restore();
    }

    const tex = new THREE.CanvasTexture(cv);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const bambooLeafTex = createBambooLeafTex();
  const bambooLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bambooLeafTex,
    color: 0xd8eee9,
    emissive: new THREE.Color(0x1f3d42),
    emissiveIntensity: 0.16,
    vertexColors: true,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.80,
    metalness: 0.02,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(bambooLeafMat, {
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.36,
      doubleSideSphericalNormal: true,
      sssColor: 0xbcece0,
      sssStrength: 0.30,
      cacheTag: 'jikan_far_bamboo',
    });
  }

  // 纤细车削带节竹竿（直径减细 38%，告别粗直工地竖杆感）
  const caneProfile = [new THREE.Vector2(0.046, 0.0)];
  for (let k = 1; k <= 4; k++) {
    const t = k / 5;
    const r = 0.046 - t * 0.015;
    caneProfile.push(new THREE.Vector2(r, t - 0.015));
    caneProfile.push(new THREE.Vector2(r * 1.20, t));
    caneProfile.push(new THREE.Vector2(r * 0.96, t + 0.015));
  }
  caneProfile.push(new THREE.Vector2(0.026, 1.0));
  const caneSculptGeo = tracker.geo(new THREE.LatheGeometry(caneProfile, 7));
  // 远竹叶卡升级为轻拱弯曲曲面 + 球面法线（配合 injectGrazingFadeFoliageShader 消除侧视纸片刃边与黑切）
  const leafCardGeo = (() => {
    const g = new THREE.PlaneGeometry(1.75, 1.60, 3, 3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (1.75 * 0.5);
      const v = p.getY(i) / (1.60 * 0.5);
      const r2 = Math.min(1.45, u * u + v * v);
      p.setZ(i, (1.0 - r2 * 0.72) * 0.16 + (1.0 - v * v) * 0.04);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(g, { x: 0, y: -0.10, z: -0.65 }, {
        upBias: 0.35,
        innerAO: 0.80,
        outerAO: 1.05,
        innerTint: [0.90, 0.98, 1.04],
        outerTint: [1.00, 1.02, 0.99],
      });
    } else {
      const colArr = new Float32Array(p.count * 3).fill(1.0);
      g.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    }
    return tracker.geo(g);
  })();

  // 竹丛严格分布于极左右外缘 |x| >= 12.6，释放中央 [-11.5, +11.5] 完整雪山暮空全景
  const bambooGroveSpecs = [
    { cx: -13.6, cz: -15.10, count: 3, hMin: 4.8, hMax: 6.8 },
    { cx: 13.8, cz: -15.10, count: 3, hMin: 4.9, hMax: 7.0 },
    { cx: -17.6, cz: -15.35, count: 3, hMin: 5.4, hMax: 7.6 },
    { cx: 17.8, cz: -15.35, count: 3, hMin: 5.5, hMax: 7.8 },
  ];

  const bambooStalks = [];
  for (let gIdx = 0; gIdx < bambooGroveSpecs.length; gIdx++) {
    const spec = bambooGroveSpecs[gIdx];
    const nStalks = isSoftware ? Math.max(2, Math.round(spec.count * 0.75)) : spec.count;
    for (let s = 0; s < nStalks; s++) {
      const stalk = new THREE.Group();
      const ox = (rand() - 0.5) * 1.8;
      const oz = (rand() - 0.5) * 0.9;
      const h = spec.hMin + rand() * (spec.hMax - spec.hMin);
      const leanZ = (spec.cx < 0 ? -1 : 1) * (0.04 + rand() * 0.08);
      const leanX = (rand() - 0.5) * 0.06;

      stalk.position.set(spec.cx + ox, -0.25, spec.cz + oz);
      stalk.rotation.set(leanX, rand() * Math.PI * 2, leanZ);

      const cane = new THREE.Mesh(caneSculptGeo, bambooCaneMat);
      const radSc = 0.85 + rand() * 0.28;
      cane.scale.set(radSc, h, radSc);
      stalk.add(cane);

      // 从中腰至梢头 3 层饱满竹叶簇，彻底消除光秃竿体
      for (let lc = 0; lc < 3; lc++) {
        const card = new THREE.Mesh(leafCardGeo, bambooLeafMat);
        const ly = h * (0.42 + lc * 0.23);
        const sideDir = lc % 2 === 0 ? 1 : -1;
        card.position.set(sideDir * (0.24 + rand() * 0.20), ly, (rand() - 0.5) * 0.22);
        card.rotation.set((rand() - 0.5) * 0.22, lc * 1.15 + rand() * 0.5, sideDir * 0.22);
        const sc = 0.92 + rand() * 0.36;
        card.scale.set(sc, sc, 1);
        stalk.add(card);
      }

      group.add(stalk);
      bambooStalks.push({
        group: stalk,
        baseRz: leanZ,
        baseRx: leanX,
        phase: rand() * Math.PI * 2,
        speed: 1.05 + rand() * 0.65,
        amp: 0.022 + (h / 9.0) * 0.026,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 5. 远檐清雪薄雾弧带（GLSL 柔和空气透视薄雾层，位于 z = -15.6，柔化围墙与全景衔接）
  // ---------------------------------------------------------------------------
  const mistArcGeo = tracker.geo(new THREE.PlaneGeometry(66, 9.2, 32, 4));
  const mPos = mistArcGeo.attributes.position;
  for (let i = 0; i < mPos.count; i++) {
    const vx = mPos.getX(i);
    const theta = vx / 118;
    mPos.setX(i, Math.sin(theta) * 118);
    mPos.setZ(i, (1 - Math.cos(theta)) * 118);
  }
  mPos.needsUpdate = true;
  mistArcGeo.computeVertexNormals();

  const snowMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xcce4ff) },
      uWarmHorizon: { value: new THREE.Color(0xf3cba8) },
      uWarmMix: { value: 0.35 },
      uOpacity: { value: 0.22 },
      uFlash: { value: 0.0 },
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
      uniform vec3 uWarmHorizon;
      uniform float uWarmMix;
      uniform float uOpacity;
      uniform float uFlash;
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
        float n1 = noise(vec2(vUv.x * 6.5 + uTime * 0.045, vUv.y * 2.6));
        float n2 = noise(vec2(vUv.x * 13.0 - uTime * 0.03, vUv.y * 5.0 + 1.7));
        float veil = n1 * 0.68 + n2 * 0.32;
        float vMask = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.28, vUv.y);
        float hMask = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        vec3 col = mix(uMistColor, uWarmHorizon, uWarmMix * smoothstep(0.65, 0.15, vUv.y));
        col += vec3(0.75, 0.88, 1.0) * uFlash * 0.45;
        float alpha = vMask * hMask * (0.48 + 0.52 * veil) * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const snowMistArc = new THREE.Mesh(mistArcGeo, snowMistMat);
  snowMistArc.position.set(0, 3.6, -16.9);
  group.add(snowMistArc);

  // ---------------------------------------------------------------------------
  // 6. 高空微雪星尘微粒与远庭清辉光尘（零每帧 GC）
  // ---------------------------------------------------------------------------
  const densityScale = isSoftware ? 0.65 : 1.0;

  // 6a. 院外高空柔和飘落微雪粒子（z = -14.6 ~ -18.8，与院内近雪构成双层立体雪深）
  const farSnowCount = Math.round(145 * densityScale);
  const snowPositions = new Float32Array(farSnowCount * 3);
  const snowVel = new Float32Array(farSnowCount * 3);
  const snowPhase = new Float32Array(farSnowCount);

  for (let i = 0; i < farSnowCount; i++) {
    const i3 = i * 3;
    snowPositions[i3] = (rand() - 0.5) * 44;
    snowPositions[i3 + 1] = 1.6 + rand() * 11.4;
    snowPositions[i3 + 2] = -14.6 - rand() * 4.2;
    snowVel[i3] = -0.18 - rand() * 0.24;
    snowVel[i3 + 1] = -0.34 - rand() * 0.44;
    snowVel[i3 + 2] = (rand() - 0.5) * 0.06;
    snowPhase[i] = rand() * Math.PI * 2;
  }

  const farSnowGeo = tracker.geo(new THREE.BufferGeometry());
  farSnowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const farSnowMat = tracker.mat(new THREE.PointsMaterial({
    map: glowTex,
    color: 0xeaf5ff,
    size: 0.32,
    transparent: true,
    opacity: 0.64,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const farSnowPoints = new THREE.Points(farSnowGeo, farSnowMat);
  group.add(farSnowPoints);

  // 6b. 院外梅梢与远竹缝隙的柔美雪瓷星尘微粒（H.createSunbeamDustMotes）
  const farStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(92 * densityScale),
    width: 38,
    height: 8.8,
    depth: 3.4,
    colors: [0xe0f2fe, 0x93c5fd, 0xfff3d1, 0xc7d2fe],
    size: 22,
    opacity: 0.58,
    speed: 0.20,
    seed: 809,
  });
  farStarMotes.group.position.set(0, 5.8, -14.8);
  group.add(farStarMotes.group);

  // ---------------------------------------------------------------------------
  // 7. 零 GC 预分配颜色 scratch 与实时帧更新 update(dt, elapsed, env)
  // ---------------------------------------------------------------------------
  const colSkyDawn = new THREE.Color(0x5282c2);
  const colSkyDusk = new THREE.Color(0x222c56);
  const colSkyNight = new THREE.Color(0x0b1530);

  const colMistDawn = new THREE.Color(0xd2e8ff);
  const colMistDusk = new THREE.Color(0xa6b2df);
  const colMistNight = new THREE.Color(0x3a609e);

  const colWarmDawn = new THREE.Color(0xfff0d6);
  const colWarmDusk = new THREE.Color(0xf6b992);
  const colWarmNight = new THREE.Color(0x6b93cf);

  const colSnowIce = new THREE.Color(0xeaf5ff);
  const colSnowDusk = new THREE.Color(0xffe7d4);
  const colSnowNight = new THREE.Color(0xbce0ff);

  const colBackdropEmDawn = new THREE.Color(0xf0f7ff);
  const colBackdropEmDusk = new THREE.Color(0xdccae8);
  const colBackdropEmNight = new THREE.Color(0x7ca2dc);

  const colSkyCloudDawn = new THREE.Color(0x92b8e2);
  const colSkyCloudDusk = new THREE.Color(0x5c4674);
  const colSkyCloudNight = new THREE.Color(0x182a52);

  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.26;
    const fogD = e.fogDensity || 0;
    const flash = e.lightningFlash || 0;

    // 7a. 全景微弧画幅随镜头 X 平滑视差 + 昼夜雪瓷/暮韵/夜蓝色彩响应
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -11.0, camMeta.maxX ?? 11.0);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpCol.copy(colBackdropEmDawn);
      if (dusk > 0.01) tmpCol.lerp(colBackdropEmDusk, dusk * 0.65);
      if (night > 0.01) tmpCol.lerp(colBackdropEmNight, night * 0.78);
      backdrop.material.emissive.copy(tmpCol);
      // 温和控曝，清晰保留 jikan_far.webp 雪山主峰与绯紫霞云层次，绝不过曝发白
      backdrop.material.emissiveIntensity =
        0.26 + sun * 0.16 + dusk * 0.14 + night * 0.12 + flash * 0.28;
    }

    // 7b. 顶部天穹延伸幕与封口补片联动昼夜
    tmpCol.copy(colSkyDawn);
    if (dusk > 0.01) tmpCol.lerp(colSkyDusk, dusk);
    if (night > 0.01) tmpCol.lerp(colSkyNight, night);
    skyCanopyMat.color.copy(tmpCol);
    upperCurtainMat.uniforms.uTopCol.value.copy(tmpCol);

    tmpCol.copy(colSkyCloudDawn);
    if (dusk > 0.01) tmpCol.lerp(colSkyCloudDusk, dusk);
    if (night > 0.01) tmpCol.lerp(colSkyCloudNight, night);
    upperCurtainMat.uniforms.uBotCol.value.copy(tmpCol);
    upperCurtainMat.uniforms.uFlash.value = flash;

    // 7c. 院外修竹随风优雅轻摆
    const windScale = 0.65 + wind * 1.65;
    for (let i = 0; i < bambooStalks.length; i++) {
      const b = bambooStalks[i];
      b.group.rotation.z = b.baseRz + Math.sin(elapsed * b.speed + b.phase) * b.amp * windScale;
      b.group.rotation.x = b.baseRx + Math.cos(elapsed * (b.speed * 0.78) + b.phase) * b.amp * 0.45 * windScale;
    }

    // 7d. 远檐清雪薄雾弧带动态流转（轻盈清透，不雾白远山）
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    snowMistMat.uniforms.uMistColor.value.copy(tmpCol);

    tmpCol.copy(colWarmDawn);
    if (dusk > 0.01) tmpCol.lerp(colWarmDusk, dusk * 0.85);
    if (night > 0.01) tmpCol.lerp(colWarmNight, night * 0.85);
    snowMistMat.uniforms.uWarmHorizon.value.copy(tmpCol);
    snowMistMat.uniforms.uWarmMix.value = 0.22 + dusk * 0.58 + sun * 0.15;
    snowMistMat.uniforms.uOpacity.value = Math.min(0.18, 0.06 + fogD * 0.10 + dusk * 0.03 + night * 0.03);
    snowMistMat.uniforms.uTime.value = elapsed;
    snowMistMat.uniforms.uFlash.value = flash;

    // 7e. 高空微雪微粒与远景星尘更新（零 GC）
    tmpCol.copy(colSnowIce);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.42);
    if (night > 0.01) tmpCol.lerp(colSnowNight, night * 0.45);
    farSnowMat.color.copy(tmpCol);
    farSnowMat.opacity = Math.min(0.86, 0.48 + night * 0.20 + dusk * 0.14 + fogD * 0.12);

    const posAttr = farSnowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.45;
    for (let i = 0; i < farSnowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.85 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.6 + ph) * 0.05) * safeDt;

      if (y < 1.4) y = 13.0;
      if (x < -22.5) x = 22.5;
      else if (x > 22.5) x = -22.5;
      if (z < -18.9) z = -14.6;
      else if (z > -14.55) z = -18.8;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    farStarMotes.update(safeDt, elapsed, e);
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    bambooStalks.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
    stats: {
      replacedCones,
      replacedSkyPlanes,
      bambooStalkCount: bambooStalks.length,
    },
  };
}
