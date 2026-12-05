/**
 * js/world3d/layers/wind_god_altar/far.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 远景增强层
 *
 * 规范与艺术定位：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载高清手绘全景远景 assets/world3d/backdrops/wind_god_altar_far.webp（同心弧幕精确对齐 lookY: 5.35 高空宏大视野）
 *   - 可逆掩隐与全景弧幕硬冲突的昏暗低模雷云筒壁（stormWall）与风暴眼中心占位远岛（dispose() 100% 复原）
 *   - 叠加 3 层明亮通透的翻涌万丈云海与高空卷云弧带（GLSL Shader 涡流涌动）、高空风暴眼冰青香槟金星环辉光、
 *     以及左右外翼远天浮空神殿遗迹剪影与星芒微粒，严守风暴眼核心视野完全通透
 *   - 坚持明亮通透日系奇幻色彩（通透冰青 #7dd3fc + 灿烂香槟金 #e8c776 + 云海银白暖霞），夜晚默认态亦澄明壮阔
 *   - 全部新建几何/材质/纹理交由 H.createTracker() 统一释放，绝不污染共享 worldTex 纹理
 */

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 确保任意相机横移与仰角下永不相互穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 40, segsY = 4) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.20, Math.min(1.20, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 翻涌万丈云海 / 高空风暴卷云同心弧带（自定义 GLSL 气旋涌动 Shader）
 * 以纯程序化 fbm 涡流绘出云海银白暖霞与通透冰青气流，零 Canvas 依赖，Node/浏览器零报错。
 */
function createCloudSeaArcBand(THREE, tracker, {
  zPos,
  yPos,
  width,
  height,
  arcCenterZ,
  speed = 0.085,
  scaleX = 5.4,
  scaleY = 2.6,
  swirlAmp = 0.42,
  baseOpacity = 0.56,
  crestBias = 0.52,
  isUpperCirrus = false,
  parallax = 0.20,
}) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, arcCenterZ - zPos, 44, 6);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uScale: { value: new THREE.Vector2(scaleX, scaleY) },
      uSwirlAmp: { value: swirlAmp },
      uCrestBias: { value: crestBias },
      uUpperMode: { value: isUpperCirrus ? 1.0 : 0.0 },
      uOpacity: { value: baseOpacity },
      uFlash: { value: 0 },
      uShadowCol: { value: new THREE.Color(0x3a649e) },
      uMidCol: { value: new THREE.Color(0x9bd6f8) },
      uCrestCol: { value: new THREE.Color(0xf6fbff) },
      uRimGoldCol: { value: new THREE.Color(0xf8e0a4) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowPhase;
      uniform float uUpperMode;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float billow = sin(uv.x * 12.566 + uFlowPhase * 0.65) * 0.48
                     + cos(uv.x * 25.132 - uTime * 0.45) * 0.22;
        p.y += billow * (1.0 - abs(uv.x - 0.5) * 1.4) * (uUpperMode > 0.5 ? 0.35 : 0.65);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowPhase;
      uniform vec2 uScale;
      uniform float uSwirlAmp;
      uniform float uCrestBias;
      uniform float uUpperMode;
      uniform float uOpacity;
      uniform float uFlash;
      uniform vec3 uShadowCol;
      uniform vec3 uMidCol;
      uniform vec3 uCrestCol;
      uniform vec3 uRimGoldCol;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.53);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float centerX = uv.x - 0.5;
        // 向风暴眼外缘微微卷曲的气旋涌动
        float curl = sin(uv.x * 9.424 + uFlowPhase * 0.42) * uSwirlAmp;
        vec2 q = vec2(uv.x * uScale.x + uFlowPhase * 0.22, uv.y * uScale.y + curl * 0.25);

        float n1 = fbm(q);
        float n2 = fbm(q * 1.95 - vec2(uFlowPhase * 0.34, uTime * 0.06) + vec2(n1 * 1.15, -n1 * 0.65));
        float density = smoothstep(0.26, 0.84, n1 * 0.56 + n2 * 0.44);

        // 上缘云冠受光与香槟暖霞镶边
        float heightLit = clamp(uv.y * 0.82 + (n2 - 0.42) * 0.55, 0.0, 1.0);
        vec3 col = mix(uShadowCol, uMidCol, smoothstep(0.12, 0.72, heightLit));
        float crest = smoothstep(uCrestBias, 0.94, density * 0.62 + heightLit * 0.56);
        col = mix(col, uCrestCol, crest * 0.82);

        // 香槟金与冰青高空卷风边光
        float rimGlow = smoothstep(0.54, 0.92, n2) * smoothstep(0.32, 0.88, uv.y);
        col += uRimGoldCol * rimGlow * 0.36;
        col += vec3(0.55, 0.94, 1.0) * uFlash * (0.24 + crest * 0.45);

        // 高空卷云模式在中央留出清澈风暴眼天窗，绝不遮挡全景核心
        float eyeClear = uUpperMode > 0.5
          ? (0.34 + 0.66 * smoothstep(0.06, 0.34, abs(centerX)))
          : (0.76 + 0.24 * smoothstep(0.08, 0.38, abs(centerX)));

        float sideFade = smoothstep(0.0, 0.13, uv.x) * smoothstep(1.0, 0.87, uv.x);
        float vertFade = uUpperMode > 0.5
          ? smoothstep(0.0, 0.28, uv.y) * smoothstep(1.0, 0.72, uv.y)
          : smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.58, uv.y);

        float alpha = clamp(density * sideFade * vertFade * eyeClear * uOpacity, 0.0, 0.84);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, yPos, zPos);
  return { mesh, mat, speed, baseOpacity, baseY: yPos, parallax, phase: 0 };
}

/**
 * 高空风暴眼星环辉光（Additive GLSL：外环冰青气旋 + 内环香槟金星轨，中心通透不遮背景）
 */
function createStormEyeStarHalo(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(52, 34, 1, 1));
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.58 },
      uFlash: { value: 0 },
      uCyanCol: { value: new THREE.Color(0x7dd3fc) },
      uGoldCol: { value: new THREE.Color(0xf4d58d) },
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
      uniform float uIntensity;
      uniform float uFlash;
      uniform vec3 uCyanCol;
      uniform vec3 uGoldCol;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);

        // 主风暴眼发光气旋环（中心 r < 0.34 保持完全澄明）
        float outerRing = exp(-pow((r - 0.68) * 7.2, 2.0));
        float innerGoldRing = exp(-pow((r - 0.48) * 14.5, 2.0));
        float fineTrack = exp(-pow((r - 0.58) * 26.0, 2.0)) * (0.55 + 0.45 * sin(a * 16.0 - uTime * 1.4));

        // 螺旋疾风流光弧
        float spiral = 0.5 + 0.5 * sin(a * 5.0 + r * 11.0 - uTime * 0.95);
        float ribbon = smoothstep(0.38, 0.88, spiral) * outerRing;

        // 12 枚高空星环节点微芒
        float nodes = pow(max(0.0, cos(a * 6.0 - uTime * 0.25)), 16.0)
                    * exp(-pow((r - 0.58) * 16.0, 2.0));

        vec3 col = uCyanCol * (outerRing * 0.42 + ribbon * 0.72 + fineTrack * 0.38)
                 + uGoldCol * (innerGoldRing * 0.68 + nodes * 1.15);
        col += vec3(0.82, 0.96, 1.0) * uFlash * (outerRing + innerGoldRing) * 0.45;

        float edgeFade = 1.0 - smoothstep(0.76, 1.0, r);
        float alpha = clamp(
          (outerRing * 0.36 + ribbon * 0.42 + innerGoldRing * 0.52 + fineTrack * 0.24 + nodes * 0.55)
          * edgeFade * uIntensity,
          0.0,
          0.90
        );
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 15.8, -26.5);
  mesh.rotation.x = Math.PI * 0.36;
  return { mesh, mat };
}

/**
 * 远天浮空遗迹剪影（严格分布在左右远翼 |x| >= 22，绝不侵入中央风暴眼构图）
 * 使用低对比大气透视冰蓝/淡紫剪影与 InstancedMesh 合批渲染。
 */
function createFarFloatingRuinSilhouettes(THREE, tracker) {
  const g = new THREE.Group();

  const spireSpecs = [
    // 左远翼云海浮空古塔与断拱剪影
    { x: -39.5, y: 8.6, z: -34.2, sx: 1.85, sy: 6.4, sz: 1.5, rz: 0.08 },
    { x: -35.8, y: 10.2, z: -35.6, sx: 1.35, sy: 8.2, sz: 1.3, rz: -0.05 },
    { x: -31.2, y: 7.4, z: -33.0, sx: 1.60, sy: 5.2, sz: 1.4, rz: 0.11 },
    { x: -26.4, y: 12.6, z: -36.4, sx: 1.18, sy: 6.6, sz: 1.1, rz: -0.07 },
    // 右远翼云海浮空古塔与断拱剪影
    { x: 26.8, y: 12.4, z: -36.2, sx: 1.22, sy: 6.8, sz: 1.1, rz: 0.06 },
    { x: 31.6, y: 7.8, z: -33.2, sx: 1.55, sy: 5.4, sz: 1.4, rz: -0.09 },
    { x: 36.2, y: 10.5, z: -35.4, sx: 1.40, sy: 8.4, sz: 1.3, rz: 0.05 },
    { x: 40.0, y: 8.8, z: -34.0, sx: 1.80, sy: 6.2, sz: 1.5, rz: -0.08 },
  ];

  // 倒锥浮岩底座 + 哥特断塔剪影合批
  const rockGeo = tracker.geo(new THREE.ConeGeometry(1.0, 1.0, 6));
  rockGeo.rotateX(Math.PI);
  const spireGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.56, 1.0, 6));
  spireGeo.translate(0, 0.5, 0);

  const silMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x6286ba,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    fog: false,
  }));

  const rockInst = new THREE.InstancedMesh(rockGeo, silMat, spireSpecs.length);
  const spireInst = new THREE.InstancedMesh(spireGeo, silMat, spireSpecs.length);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < spireSpecs.length; i++) {
    const s = spireSpecs[i];
    dummy.position.set(s.x, s.y - s.sy * 0.24, s.z);
    dummy.rotation.set(0, i * 0.7, s.rz);
    dummy.scale.set(s.sx * 1.35, s.sy * 0.52, s.sz * 1.2);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(s.x, s.y - 0.15, s.z);
    dummy.rotation.set(0, i * 0.5, s.rz);
    dummy.scale.set(s.sx * 0.75, s.sy, s.sz * 0.75);
    dummy.updateMatrix();
    spireInst.setMatrixAt(i, dummy.matrix);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  spireInst.instanceMatrix.needsUpdate = true;
  g.add(rockInst, spireInst);

  return { group: g, material: silMat };
}

/**
 * 苍穹风暴眼远天星芒与浮空遗迹微光粒子（GLSL Points，冰青 + 香槟金闪烁）
 */
function createCelestialStormStars(THREE, tracker, rng) {
  const total = 156;
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cIce = new THREE.Color(0x9ee8ff);
  const cAqua = new THREE.Color(0x67f5e8);
  const cGold = new THREE.Color(0xf7dc92);
  const cPearl = new THREE.Color(0xf4faff);
  const tmp = new THREE.Color();

  for (let i = 0; i < total; i++) {
    if (i < 72) {
      // 环绕高空风暴眼星环的璀璨星点
      const ang = (i / 72) * Math.PI * 2 + (rng() - 0.5) * 0.18;
      const radX = 12.5 + rng() * 19.0;
      const radY = 5.5 + rng() * 9.5;
      positions[i * 3] = Math.cos(ang) * radX;
      positions[i * 3 + 1] = 15.2 + Math.sin(ang) * radY;
      positions[i * 3 + 2] = -28.0 - rng() * 9.0;
    } else {
      // 远天苍穹与左右浮空遗迹周边的星辉微芒
      const side = i % 2 === 0 ? -1 : 1;
      positions[i * 3] = side * (16.0 + rng() * 28.0);
      positions[i * 3 + 1] = 4.5 + rng() * 18.5;
      positions[i * 3 + 2] = -29.0 - rng() * 10.5;
    }

    const pick = rng();
    if (pick < 0.36) tmp.copy(cIce);
    else if (pick < 0.64) tmp.copy(cGold);
    else if (pick < 0.84) tmp.copy(cAqua);
    else tmp.copy(cPearl);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;

    sizes[i] = 5.0 + rng() * 9.5;
    phases[i] = rng() * Math.PI * 2;
    speeds[i] = 0.9 + rng() * 2.2;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.88 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.56 + 0.30 * sin(uTime * aSpeed + aPhase) + 0.14 * cos(uTime * aSpeed * 0.53 + aPhase * 1.9);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(14.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist) * (0.88 + 0.18 * vTwinkle), 2.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 26.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.40;
        float crossFlare = (exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 6.0) +
                            exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 6.0)) * 0.32;
        float alpha = clamp((core + halo + crossFlare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.95), core * 0.55);
        gl_FragColor = vec4(col * (1.0 + core * 0.35), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 云巅风神古祭坛远景增强入口
 * @param {object} THREE
 * @param {object} ctx
 * @param {object} built
 */
export function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'wind_god_altar_far_layer';

  const rng = makeSeededRng(20260904);

  /* ==========================================================================
   * 1. 可逆掩隐与全景弧幕硬冲突的昏暗低模雷云筒壁（stormWall）及中央占位远岛
   *    - stormWall 为 radius=39 暗蓝半圆柱（z=-41），会严密遮盖并压黑 wind_god_altar_far.webp
   *    - 中央极远端 (-1.2, 4.6, -33.2) 低模残岛恰挡风暴眼中心；隐藏后保留左右 4 座立体浮空断柱岛提供纵深视差
   *    - 绝不触碰中景、出口或交互，dispose() 100% 完整还原
   * ========================================================================== */
  const maskedFarObjs = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;

      const isDarkStormWall =
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'CylinderGeometry' &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radiusTop >= 35;

      const isCenterFarPlaceholderIsland =
        obj.isGroup &&
        obj.position &&
        obj.position.z <= -32 &&
        Math.abs(obj.position.x) <= 4.0;

      if (isDarkStormWall || isCenterFarPlaceholderIsland) {
        maskedFarObjs.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景远景弧幕（wind_god_altar_far.webp）
   *    精准匹配 camera { height: 5.5, dist: 17.6, fov: 44, lookY: 5.35 } 与 far 广角仰视：
   *    z = -43.5, curveRadius = 64（共享同心弧心 ARC_CENTER_Z = +20.5）
   *    width = 128, height = 54, y = 7.2 → 下沿深入 y=-19.8 无穿帮，
   *    万丈云海地平线恰落于祭坛后缘 y≈1.5..3.5，风暴眼壮阔苍穹全景在 lookY=5.35 主视野中宏大铺陈！
   * ========================================================================== */
  const ARC_CENTER_Z = 20.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 7.2, -43.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/wind_god_altar_far.webp',
    fallbackType: 'storm',
    width: 128,
    height: 54,
    curveRadius: ARC_CENTER_Z - (-43.5),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.84,
    parallax: 0.10,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 三层翻涌滚动的万丈云海与高空卷云同心弧带（GLSL Shader 涡流涌动）
   *    明亮通透银白/冰青/香槟暖霞配色，衔接脚下云海平面与全景地平线，绝不挡死风暴眼中心
   * ========================================================================== */
  const cloudBands = [
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -38.8,
      yPos: -0.6,
      width: 118,
      height: 16.5,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.10,
      scaleX: 5.2,
      scaleY: 2.4,
      swirlAmp: 0.44,
      baseOpacity: 0.54,
      crestBias: 0.50,
      isUpperCirrus: false,
      parallax: 0.22,
    }),
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -32.2,
      yPos: -2.1,
      width: 102,
      height: 11.8,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.155,
      scaleX: 6.4,
      scaleY: 2.8,
      swirlAmp: 0.52,
      baseOpacity: 0.44,
      crestBias: 0.54,
      isUpperCirrus: false,
      parallax: 0.15,
    }),
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -36.8,
      yPos: 19.2,
      width: 114,
      height: 11.2,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.13,
      scaleX: 4.8,
      scaleY: 2.2,
      swirlAmp: 0.36,
      baseOpacity: 0.34,
      crestBias: 0.56,
      isUpperCirrus: true,
      parallax: 0.19,
    }),
  ];
  for (let i = 0; i < cloudBands.length; i++) {
    group.add(cloudBands[i].mesh);
  }

  /* ==========================================================================
   * 4. 高空风暴眼星环辉光 & 左右外翼远天浮空遗迹剪影 & 苍穹星芒粒子
   * ========================================================================== */
  const stormHalo = createStormEyeStarHalo(THREE, tracker);
  group.add(stormHalo.mesh);

  const farRuins = createFarFloatingRuinSilhouettes(THREE, tracker);
  group.add(farRuins.group);

  const stormStars = createCelestialStormStars(THREE, tracker, rng);
  group.add(stormStars.points);

  /* ==========================================================================
   * 5. 动态实时更新循环 update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -10.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 10.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 明亮通透日系奇幻调色板（确保默认夜晚/暴风下依然澄明绚丽，绝不灰暗发黑）
  const cDayBackdrop = new THREE.Color(0xfafdff);
  const cDuskBackdrop = new THREE.Color(0xfff0dc);
  const cNightBackdrop = new THREE.Color(0xa6cff8);
  const cFogDay = new THREE.Color(0xdff1ff);
  const cFogDusk = new THREE.Color(0xdfb8b4);
  const cFogNight = new THREE.Color(0x527ab5);
  const cFlash = new THREE.Color(0xe6f8ff);

  const cCloudShadDay = new THREE.Color(0x6398d4);
  const cCloudShadDusk = new THREE.Color(0x6a5c9a);
  const cCloudShadNight = new THREE.Color(0x2d538e);

  const cCloudMidDay = new THREE.Color(0xbce4fc);
  const cCloudMidDusk = new THREE.Color(0xd2bce8);
  const cCloudMidNight = new THREE.Color(0x6fb7e8);

  const cCloudCrestDay = new THREE.Color(0xf8fcff);
  const cCloudCrestDusk = new THREE.Color(0xfff1dc);
  const cCloudCrestNight = new THREE.Color(0xe4f5ff);

  const cCloudGoldDay = new THREE.Color(0xffe9b5);
  const cCloudGoldDusk = new THREE.Color(0xffcd8a);
  const cCloudGoldNight = new THREE.Color(0xf3d78e);

  const cRuinDay = new THREE.Color(0x7ca2d4);
  const cRuinDusk = new THREE.Color(0x746aa4);
  const cRuinNight = new THREE.Color(0x4b70a8);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpColC = new THREE.Color();
  const tmpColD = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor ?? 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0.25, e.windStrength ?? 0.78);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !safeDt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.0));
    }

    // 1. 全景弧幕视差与明亮通透昼夜融色（夜晚仍保持 0.76 高澄明度）
    backdropPivot.position.x = smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.68);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.72);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.80);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.82);

      const hazeMix = Math.min(0.28, fog * 0.22 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.36);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.86 + sun * 0.10;
      const duskLit = 0.84;
      const nightLit = 0.76;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.10);
      backdrop.material.emissiveIntensity = emit + lightning * 0.42;
    }

    // 2. 三层万丈云海与高空卷云弧带动态涌动
    tmpColA.copy(cCloudShadDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudShadDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cCloudShadNight, night * 0.85);

    tmpColB.copy(cCloudMidDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudMidDusk, dusk * 0.85);
    if (night > 0.01) tmpColB.lerp(cCloudMidNight, night * 0.85);

    tmpColC.copy(cCloudCrestDay);
    if (dusk > 0.01) tmpColC.lerp(cCloudCrestDusk, dusk * 0.82);
    if (night > 0.01) tmpColC.lerp(cCloudCrestNight, night * 0.78);

    tmpColD.copy(cCloudGoldDay);
    if (dusk > 0.01) tmpColD.lerp(cCloudGoldDusk, dusk * 0.85);
    if (night > 0.01) tmpColD.lerp(cCloudGoldNight, night * 0.82);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.phase += safeDt * cb.speed * (0.65 + wind * 1.15);
      const u = cb.mat.uniforms;
      u.uTime.value = elapsed;
      u.uFlowPhase.value = cb.phase;
      u.uFlash.value = lightning;
      u.uShadowCol.value.copy(tmpColA);
      u.uMidCol.value.copy(tmpColB);
      u.uCrestCol.value.copy(tmpColC);
      u.uRimGoldCol.value.copy(tmpColD);
      u.uOpacity.value = THREE.MathUtils.clamp(
        cb.baseOpacity * (0.90 + fog * 0.25 + rain * 0.12) + lightning * 0.14,
        0.18,
        0.74
      );
      cb.mesh.position.x = smoothCamX * cb.parallax;
      cb.mesh.position.y = cb.baseY + Math.sin(elapsed * 0.35 + i * 1.7) * 0.16;
    }

    // 3. 高空风暴眼星环辉光呼吸脉动
    stormHalo.mat.uniforms.uTime.value = elapsed;
    stormHalo.mat.uniforms.uFlash.value = lightning;
    stormHalo.mat.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.46 + dusk * 0.18 + night * 0.24 + lightning * 0.36) * (0.94 + 0.06 * Math.sin(elapsed * 1.4)),
      0.30,
      0.95
    );
    stormHalo.mesh.position.x = smoothCamX * 0.16;
    stormHalo.mesh.rotation.z = elapsed * 0.045;

    // 4. 远天浮空遗迹剪影轻缓浮沉 + 苍穹星芒闪烁
    tmpColA.copy(cRuinDay);
    if (dusk > 0.01) tmpColA.lerp(cRuinDusk, dusk * 0.82);
    if (night > 0.01) tmpColA.lerp(cRuinNight, night * 0.85);
    farRuins.material.color.copy(tmpColA);
    farRuins.material.opacity = THREE.MathUtils.clamp(0.38 - fog * 0.12 + night * 0.08, 0.18, 0.50);
    farRuins.group.position.x = smoothCamX * 0.18;
    farRuins.group.position.y = Math.sin(elapsed * 0.42) * 0.22;

    stormStars.material.uniforms.uTime.value = elapsed;
    stormStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.42 + dusk * 0.36 + night * 0.52 + lightning * 0.28) * (1.0 - fog * 0.28),
      0.28,
      1.25
    );
  }

  function dispose() {
    for (let i = 0; i < maskedFarObjs.length; i++) {
      try {
        maskedFarObjs[i].obj.visible = maskedFarObjs[i].prevVisible;
      } catch (_) {}
    }
    maskedFarObjs.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
