/**
 * js/world3d/layers/wind_god_altar/far.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 远景增强层
 *
 * 规范与艺术定位：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载高清手绘全景远景 assets/world3d/backdrops/wind_god_altar_far.webp（同心弧幕精确对齐 lookY: 5.35 高空宏大视野）
 *   - 可逆掩隐与全景弧幕硬冲突的昏暗低模雷云筒壁（stormWall）、低模浮空残岛/碎石与几何占位山峰（dispose() 100% 复原）
 *   - 叠加多层明亮通透的翻涌万丈云海与祭坛后缘 z=-22..-8 银蓝云雾衔接待（GLSL Shader 涡流涌动）、高空风暴眼冰青香槟金星环辉光与星芒微粒，严守手绘雪峰与风暴眼核心视野完全通透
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
      uShadowCol: { value: new THREE.Color(0x0a1630) },
      uMidCol: { value: new THREE.Color(0x18325e) },
      uCrestCol: { value: new THREE.Color(0x6c9cc8) },
      uRimGoldCol: { value: new THREE.Color(0x48bce6) },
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
 * 深靛雷暴夜空暗云与冷银月辉雪峰轮廓罩层（同心弧面 GLSL Shader）
 * 专为 night + storm 打造：彻底遮蔽原手绘晴空烈日，呈现墨蓝/深靛雷暴夜空、翻涌暗云、
 * 闪电云隙冷青暗闪与冷银月光/冰青轮廓光雪峰，与前景风暴夜照明浑然一体！
 */
function createNightStormSkyOverlay(THREE, tracker, arcCenterZ) {
  const zPos = -41.4;
  const geo = createConcentricArcGeo(THREE, tracker, 126, 54, arcCenterZ - zPos, 44, 8);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uNight: { value: 1.0 },
      uStorm: { value: 1.0 },
      uFlash: { value: 0.0 },
      uSkyTopCol: { value: new THREE.Color(0x060f24) },
      uSkyMidCol: { value: new THREE.Color(0x0f2144) },
      uCloudDarkCol: { value: new THREE.Color(0x0a1733) },
      uMoonRimCol: { value: new THREE.Color(0x7fb4e2) },
      uIceRimCol: { value: new THREE.Color(0x4ce8ff) },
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
      uniform float uFlowPhase;
      uniform float uNight;
      uniform float uStorm;
      uniform float uFlash;
      uniform vec3 uSkyTopCol;
      uniform vec3 uSkyMidCol;
      uniform vec3 uCloudDarkCol;
      uniform vec3 uMoonRimCol;
      uniform vec3 uIceRimCol;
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
        float nightStorm = clamp(uNight * 0.92 + uStorm * 0.35 * (0.35 + 0.65 * uNight), 0.0, 1.0);
        if (nightStorm < 0.01) discard;

        vec2 uv = vUv;
        // 顺暴风向左（-X）翻涌的厚重墨蓝雷暴积雨云
        vec2 q = vec2(uv.x * 5.2 + uFlowPhase * 0.14, uv.y * 3.1);
        float n1 = fbm(q);
        float n2 = fbm(q * 2.1 + vec2(uFlowPhase * 0.22, -uTime * 0.04) + vec2(n1 * 0.95, -n1 * 0.55));
        float stormCloud = smoothstep(0.24, 0.84, n1 * 0.55 + n2 * 0.45);

        // 垂直分区：高空深靛墨蓝雷暴穹顶 -> 中段雪峰冷银月辉透视带 -> 底部深蓝暗云海
        float upperSky = smoothstep(0.54, 0.92, uv.y);
        float lowerSea = 1.0 - smoothstep(0.18, 0.46, uv.y);
        float mountainBand = smoothstep(0.36, 0.48, uv.y) * (1.0 - smoothstep(0.54, 0.72, uv.y));

        // 精准覆盖原图左侧白昼烈日区 (uv ~ 0.25, 0.48)，彻底消灭夜暴下的太阳光斑穿帮！
        vec2 sunDiff = (uv - vec2(0.25, 0.48)) * vec2(1.0, 2.2);
        float sunCover = exp(-dot(sunDiff, sunDiff) * 26.0);

        // 顶部正中风暴眼漩涡中心与外围气旋云环（彻底遮盖原手绘暖黄霞云，避免夜暴下混出偏脏土黄/棕褐云环！）
        vec2 eyeVec = (uv - vec2(0.51, 0.79)) * vec2(1.18, 2.08);
        float eyeR = length(eyeVec);
        float eyeAng = atan(eyeVec.y, eyeVec.x);
        float eyeCore = exp(-eyeR * eyeR * 20.0);
        float eyeRingBand = smoothstep(0.16, 0.36, eyeR) * (1.0 - smoothstep(0.56, 0.96, eyeR));
        float eyeSwirl = 0.5 + 0.5 * sin(eyeAng * 4.0 + eyeR * 12.0 - uFlowPhase * 0.85 + n1 * 2.8);
        float eyeBandCloud = smoothstep(0.28, 0.86, n2 * 0.58 + eyeSwirl * 0.42) * eyeRingBand;

        // 深靛墨蓝雷暴夜空底色 + 翻涌暗云
        vec3 col = mix(uSkyMidCol, uSkyTopCol, upperSky);
        col = mix(col, uCloudDarkCol, stormCloud * (0.60 + 0.28 * uStorm));

        // 漩涡外围云环校色为纯净冷银蓝 / 冰晶青（绝无土黄/棕褐偏色！）
        vec3 pureSilverBlue = vec3(0.56, 0.78, 0.96);
        col = mix(col, pureSilverBlue * 0.56 + uSkyMidCol * 0.44, eyeBandCloud * 0.74);

        // 冷银月光与冰青轮廓光沿雪峰带与风暴眼漩涡云环轻柔勾勒
        float ridgeRim = mountainBand * smoothstep(0.46, 0.88, n2) * (0.42 + 0.28 * uNight);
        float eyeRim = eyeBandCloud * smoothstep(0.44, 0.90, eyeSwirl * 0.65 + n1 * 0.35) * 0.52;
        col += uMoonRimCol * (ridgeRim * 0.48 + eyeRim * 0.62);
        col += uIceRimCol * (eyeRim * 0.46 + ridgeRim * 0.24 + eyeCore * 0.14);

        // 雷暴闪电瞬间云缝冰青暗闪
        float boltCell = smoothstep(0.58, 0.90, n2) * (upperSky + 0.35 * mountainBand);
        col += vec3(0.42, 0.82, 1.0) * uFlash * boltCell * 0.68;

        // 分区透明度：高空、漩涡外围云环与烈日区厚重校色覆盖，雪峰带半透明留出冷银雪峰轮廓
        float baseAlpha = 0.72 * upperSky + 0.54 * lowerSea + 0.28 * mountainBand;
        baseAlpha = mix(baseAlpha, 0.90, clamp(sunCover * 1.15, 0.0, 1.0));
        baseAlpha = mix(baseAlpha, 0.92, clamp(eyeRingBand * 0.88, 0.0, 0.92));
        baseAlpha += stormCloud * (0.20 + 0.12 * uStorm) * (1.0 - eyeCore * 0.45);
        baseAlpha -= eyeCore * 0.12;

        float edgeFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x);
        float alpha = clamp(baseAlpha * edgeFade * nightStorm, 0.0, 0.95);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 7.2, zPos);
  mesh.renderOrder = -1;
  return { mesh, mat };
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
   * 1. 可逆掩隐与全景弧幕硬冲突的昏暗低模雷云筒壁（stormWall）、全部 5 座外围低模浮空残岛、
   *    全部低模悬浮碎岩块（skyBoulderSpecs）与几何占位远峰（atmosphericPeaks），
   *    让高清手绘雪峰与万丈云海 100% 澄明呈现，dispose() 100% 完整还原
   * ========================================================================== */
  const maskedFarObjs = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;

      const taggedFar = !!(obj.userData && obj.userData.farMaskTarget);

      const isDarkStormWall =
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'CylinderGeometry' &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radiusTop >= 35;

      const isRuinedFarIsland =
        obj.isGroup &&
        obj.position &&
        obj.position.z <= -20.5 &&
        Array.isArray(obj.children) &&
        obj.children.length >= 6;

      const isFarSkyBoulder =
        obj.isGroup &&
        obj.position &&
        obj.position.z <= -18.0 &&
        Array.isArray(obj.children) &&
        obj.children.some((c) => c && c.isMesh && c.geometry && (
          c.geometry.type === 'DodecahedronGeometry' ||
          c.geometry.type === 'IcosahedronGeometry'
        ));

      const isGeometricFarPeaks =
        obj.isGroup &&
        Array.isArray(obj.children) &&
        obj.children.length === 6 &&
        obj.children.every((c) => c && c.isMesh && c.renderOrder === -2);

      if (taggedFar || isDarkStormWall || isRuinedFarIsland || isFarSkyBoulder || isGeometricFarPeaks) {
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
    tint: 0x1a315a,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.22,
    parallax: 0.10,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  // 同心弧面「深靛雷暴夜空暗云与冷银月辉雪峰轮廓罩层」（彻底修复 night + storm 晴空穿帮！）
  const nightStormOverlay = createNightStormSkyOverlay(THREE, tracker, ARC_CENTER_Z);
  group.add(nightStormOverlay.mesh);

  /* ==========================================================================
   * 3. 翻涌万丈云海远景弧带 + 祭坛边缘 z = -22..-8 无缝银蓝云雾衔接待（GLSL Shader 涡流涌动）
   *    明亮通透银白/冰青/香槟暖霞配色，将浮空祭坛边缘丝滑融进 wind_god_altar_far.webp 手绘云海，
   *    绝不挡死风暴眼核心与左右手绘雪峰！
   * ========================================================================== */
  const cloudBands = [
    // 远景云海地平线涌动弧带
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -38.8,
      yPos: -0.6,
      width: 118,
      height: 15.5,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.10,
      scaleX: 5.2,
      scaleY: 2.4,
      swirlAmp: 0.44,
      baseOpacity: 0.48,
      crestBias: 0.48,
      isUpperCirrus: false,
      parallax: 0.22,
    }),
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -31.8,
      yPos: -2.0,
      width: 102,
      height: 11.4,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.15,
      scaleX: 6.2,
      scaleY: 2.7,
      swirlAmp: 0.48,
      baseOpacity: 0.44,
      crestBias: 0.50,
      isUpperCirrus: false,
      parallax: 0.15,
    }),
    // 祭坛外缘至远景过渡区（z = -21.5 / -15.4 / -9.8）三层银蓝翻涌云雾带，彻底消除海天/悬崖暗缝
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -21.5,
      yPos: -1.75,
      width: 86,
      height: 8.4,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.17,
      scaleX: 6.8,
      scaleY: 2.8,
      swirlAmp: 0.46,
      baseOpacity: 0.48,
      crestBias: 0.46,
      isUpperCirrus: false,
      parallax: 0.11,
    }),
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -15.4,
      yPos: -2.25,
      width: 74,
      height: 6.8,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.20,
      scaleX: 7.4,
      scaleY: 3.0,
      swirlAmp: 0.42,
      baseOpacity: 0.44,
      crestBias: 0.48,
      isUpperCirrus: false,
      parallax: 0.08,
    }),
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -9.8,
      yPos: -2.65,
      width: 60,
      height: 5.2,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.23,
      scaleX: 8.0,
      scaleY: 3.2,
      swirlAmp: 0.36,
      baseOpacity: 0.38,
      crestBias: 0.52,
      isUpperCirrus: false,
      parallax: 0.05,
    }),
    // 高空风暴眼外缘卷云弧带（正中保持完全澄明）
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -36.8,
      yPos: 19.2,
      width: 114,
      height: 10.6,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.13,
      scaleX: 4.8,
      scaleY: 2.2,
      swirlAmp: 0.36,
      baseOpacity: 0.30,
      crestBias: 0.56,
      isUpperCirrus: true,
      parallax: 0.19,
    }),
  ];
  for (let i = 0; i < cloudBands.length; i++) {
    group.add(cloudBands[i].mesh);
  }

  /* ==========================================================================
   * 4. 高空风暴眼星环辉光 & 苍穹星芒粒子（已彻底移除旧 6 边圆锥残塔，让手绘雪峰壮阔无遮）
   * ========================================================================== */
  const stormHalo = createStormEyeStarHalo(THREE, tracker);
  group.add(stormHalo.mesh);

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

  // 昼夜与风暴分层调色板（night + storm 严格呈现深靛墨蓝雷暴夜空与纯净冷银蓝/冰晶青云环，杜绝土黄棕褐！）
  const cDayBackdrop = new THREE.Color(0xf6fbff);
  const cDuskBackdrop = new THREE.Color(0xffecd4);
  const cNightBackdrop = new THREE.Color(0x1d3f7a);
  const cNightStormBackdrop = new THREE.Color(0x0d224b);
  const cFogDay = new THREE.Color(0xdff1ff);
  const cFogDusk = new THREE.Color(0xdfb8b4);
  const cFogNight = new THREE.Color(0x163060);
  const cFlash = new THREE.Color(0x88d4f8);

  const cCloudShadDay = new THREE.Color(0x6398d4);
  const cCloudShadDusk = new THREE.Color(0x6a5c9a);
  const cCloudShadNight = new THREE.Color(0x091632);
  const cCloudShadStorm = new THREE.Color(0x061026);

  const cCloudMidDay = new THREE.Color(0xbce4fc);
  const cCloudMidDusk = new THREE.Color(0xd2bce8);
  const cCloudMidNight = new THREE.Color(0x173566);
  const cCloudMidStorm = new THREE.Color(0x102750);

  const cCloudCrestDay = new THREE.Color(0xf4faff);
  const cCloudCrestDusk = new THREE.Color(0xfff1dc);
  const cCloudCrestNight = new THREE.Color(0x7eb6e6);
  const cCloudCrestStorm = new THREE.Color(0x68a4dc);

  const cCloudGoldDay = new THREE.Color(0xffe9b5);
  const cCloudGoldDusk = new THREE.Color(0xffcd8a);
  const cCloudGoldNight = new THREE.Color(0x52d6ff);

  const cHaloRingDay = new THREE.Color(0xf4d58d);
  const cHaloRingNight = new THREE.Color(0xaad8ff);
  const cHaloCyanNight = new THREE.Color(0x5ce1ff);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpColC = new THREE.Color();
  const tmpColD = new THREE.Color();
  let overlayFlowPhase = 0;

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
    const storm = THREE.MathUtils.clamp(rain * 0.65 + fog * 0.35 + Math.max(0, wind - 0.55) * 0.55, 0, 1);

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

    // 1. 全景弧幕视差与真实昼夜/风暴融色（night + storm 彻底压暗告别晴空白昼灯箱！）
    backdropPivot.position.x = smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.76);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.94);
      if (storm > 0.01) tmpColA.lerp(cNightStormBackdrop, storm * (0.35 + 0.55 * night));

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.80);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.92);

      const hazeMix = Math.min(0.42, fog * 0.26 + rain * 0.16);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.22);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.72 + sun * 0.06;
      const duskLit = 0.64;
      const nightLit = THREE.MathUtils.lerp(0.28, 0.18, storm);
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - storm * (1.0 - night) * 0.24);
      backdrop.material.emissiveIntensity = Math.min(0.82, emit + lightning * 0.20);
    }

    // 1b. 更新深靛雷暴夜空暗云与冷银月辉雪峰轮廓罩层
    overlayFlowPhase += safeDt * 0.18 * (0.65 + wind * 1.1);
    const ou = nightStormOverlay.mat.uniforms;
    ou.uTime.value = elapsed;
    ou.uFlowPhase.value = overlayFlowPhase;
    ou.uNight.value = night;
    ou.uStorm.value = storm;
    ou.uFlash.value = lightning;
    nightStormOverlay.mesh.position.x = smoothCamX * 0.22;
    nightStormOverlay.mesh.visible = (night > 0.02 || storm > 0.15);

    // 2. 六层万丈云海与高空卷云弧带动态涌动（统一向左顺风翻涌 + 夜暴墨蓝深暗配色）
    tmpColA.copy(cCloudShadDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudShadDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cCloudShadNight, night * 0.94);
    if (storm > 0.01) tmpColA.lerp(cCloudShadStorm, storm * (0.35 + 0.55 * night));

    tmpColB.copy(cCloudMidDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudMidDusk, dusk * 0.85);
    if (night > 0.01) tmpColB.lerp(cCloudMidNight, night * 0.94);
    if (storm > 0.01) tmpColB.lerp(cCloudMidStorm, storm * (0.35 + 0.55 * night));

    tmpColC.copy(cCloudCrestDay);
    if (dusk > 0.01) tmpColC.lerp(cCloudCrestDusk, dusk * 0.82);
    if (night > 0.01) tmpColC.lerp(cCloudCrestNight, night * 0.94);
    if (storm > 0.01) tmpColC.lerp(cCloudCrestStorm, storm * (0.30 + 0.55 * night));

    tmpColD.copy(cCloudGoldDay);
    if (dusk > 0.01) tmpColD.lerp(cCloudGoldDusk, dusk * 0.85);
    if (night > 0.01) tmpColD.lerp(cCloudGoldNight, night * 0.96);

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
        cb.baseOpacity * (0.94 + fog * 0.25 + rain * 0.16 + night * 0.12) + lightning * 0.10,
        0.20,
        0.82
      );
      cb.mesh.position.x = smoothCamX * cb.parallax;
      cb.mesh.position.y = cb.baseY + Math.sin(elapsed * 0.35 + i * 1.7) * 0.16;
    }

    // 3. 高空风暴眼星环辉光呼吸脉动 + 夜暴纯净冷银蓝/冰晶青校色（彻底杜绝漩涡外环偏土黄棕褐！）
    stormHalo.mat.uniforms.uTime.value = elapsed;
    stormHalo.mat.uniforms.uFlash.value = lightning;
    stormHalo.mat.uniforms.uCyanCol.value.copy(cHaloCyanNight);
    stormHalo.mat.uniforms.uGoldCol.value.copy(cHaloRingDay).lerp(cHaloRingNight, Math.min(1.0, night * 0.95 + storm * 0.35));
    stormHalo.mat.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.32 + dusk * 0.10 + night * 0.14 + lightning * 0.16) * (0.94 + 0.06 * Math.sin(elapsed * 1.4)),
      0.22,
      0.56
    );
    stormHalo.mesh.position.x = smoothCamX * 0.16;
    stormHalo.mesh.rotation.z = elapsed * 0.045;

    // 4. 苍穹星芒闪烁
    stormStars.material.uniforms.uTime.value = elapsed;
    stormStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.30 + dusk * 0.22 + night * 0.42 + lightning * 0.14) * (1.0 - fog * 0.32),
      0.20,
      0.78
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
