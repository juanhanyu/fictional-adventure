/**
 * js/world3d/layers/northwind_tavern/far.js
 * 北风堡炉火酒馆（northwind_tavern）— 远景与实景透窗精修层（R1 + R7）
 *
 * 核心职责：
 * 1. 无损可逆透窗改造：探测原场景双暴雪窗玻璃（含可推开的左窗扇），共享原 uniforms
 *    引用并切换为高通透冰晶霜边透窗 Shader，使添柴动态融霜/闪电/风速 100% 联动且清晰透出窗外深景；
 *    同时临时隐藏原单色远景背景面与简陋四棱锥山脊，dispose() 100% 原样复原。
 * 2. 窗外暴雪堡垒夜色深景（全弧严格 z < backZ - 1.2）：挂载 northwind_tavern_far.webp
 *    全景画幅（fallbackType: 'night'）+ 立体粗石北风堡城垛与瞭望塔剪影 + 14 处暖琥珀远灯闪烁星点
 *    + 起伏雪峰轮廓 + 寒蓝雪雾极光光幕。
 * 3. 双窗厚石木深窗洞内衬、外窗台积雪与锻铁防雪窗栅 + 双层窗外狂舞斜飞暴雪粒子 + 窗内冷暖光尘。
 * 4. 严格零 import、零新增 PointLight、绝不托管 worldTex 共享贴图、update 热循环零每帧 GC。
 */

const BACK_WALL_Z = -3.85;

const TAVERN_WINDOWS = [
  { id: 'left', x: -6.8, y: 3.1, w: 2.9, h: 3.3, az: -0.14 },
  { id: 'right', x: 9.8, y: 3.1, w: 2.9, h: 3.3, az: 0.14 },
];

/**
 * 透窗升级版动态融霜暴雪玻璃着色器：
 * 直接复用原场景 ShaderMaterial.uniforms 对象，保证添柴融霜、炉火暖反光、风雪速度、
 * 闪电与昼夜变化 100% 同步；中心视野高通透，仅保留窗角冰晶羽毛霜花、斜飞雪丝与炉火暖映。
 */
function createClearerFrostedWindowMat(THREE, tracker, sharedUniforms) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: sharedUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      uniform float uFrostMelt;
      uniform float uHearthGlow;
      uniform float uWind;
      uniform float uLightning;
      uniform float uNightFactor;
      uniform float uDuskFactor;
      uniform float uSunFactor;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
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
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = p * 2.08 + vec2(13.7, 7.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;

        // 1. 轻透玻璃底色（让后方 3D 城垛、雪松、暴雪粒子与全景夜色清晰透出）
        vec3 coldTint = mix(vec3(0.24, 0.44, 0.72), vec3(0.55, 0.78, 0.96), uSunFactor * 0.6 + uDuskFactor * 0.25);
        coldTint += vec3(0.75, 0.90, 1.0) * uLightning * 0.65;

        // 2. 贴玻璃表面疾掠的二层细雪划痕
        float snowTotal = 0.0;
        float spd = 1.6 + uWind * 2.5;
        for (int layer = 0; layer < 2; layer++) {
          float fl = float(layer) + 1.0;
          vec2 suv = uv * vec2(11.0 + fl * 6.0, 7.0 + fl * 4.0);
          suv.x += uTime * spd * (1.2 + fl * 0.5) + uv.y * (2.4 + uWind * 1.6) + uSeed * 3.1;
          suv.y += uTime * (1.0 + fl * 0.4);
          vec2 cell = floor(suv);
          vec2 gv = fract(suv) - 0.5;
          float rnd = hash21(cell + fl * 19.3);
          vec2 offs = vec2(rnd - 0.5, fract(rnd * 37.1) - 0.5) * 0.52;
          vec2 d = gv - offs;
          float streak = exp(-(d.x * d.x * 18.0 + d.y * d.y * 92.0));
          snowTotal += streak * (0.35 + 0.65 * step(0.46, rnd)) / fl;
        }

        // 3. 窗角与窗框边缘向中心退让的冰晶羽毛状霜花（添柴火旺时进一步化开）
        vec2 edgeD = min(uv, 1.0 - uv);
        float borderDist = min(edgeD.x, edgeD.y);
        float cornerDist = length((uv - vec2(0.5)) * vec2(1.06, 1.0));
        float crystalNoise = fbm(uv * 11.5 + vec2(uSeed * 4.0, 1.7));
        float feather = fbm(uv * 25.0 + vec2(crystalNoise * 2.1));
        float melt = clamp(uFrostMelt, 0.0, 1.0);
        float edgeBand = mix(0.24, 0.11, melt);
        float edgeFrost = smoothstep(edgeBand, 0.0, borderDist - feather * 0.065);
        float cornerFrost = smoothstep(mix(0.44, 0.64, melt), mix(0.76, 0.88, melt), cornerDist + crystalNoise * 0.14);
        float frost = clamp(edgeFrost * 0.92 + cornerFrost * 0.78, 0.0, 1.0);
        frost *= smoothstep(0.24, 0.78, crystalNoise * 0.6 + feather * 0.55);

        // 4. 室内壁炉暖橙柔映（主要落在玻璃下半与霜花结晶边缘，形成冷暖对比）
        float flick = 0.92 + 0.08 * sin(uTime * 6.8 + uv.x * 4.5);
        vec3 warmRefl = vec3(1.0, 0.66, 0.28) * uHearthGlow * (0.28 + 0.72 * (1.0 - uv.y)) * flick;
        vec3 iceCol = mix(vec3(0.74, 0.90, 1.0), vec3(0.95, 0.98, 1.0), feather) + warmRefl * 0.42;

        // 中心玻璃晶莹通透（仅留极微冷蓝折光与斜角玻璃高光），让窗外全景壮阔清晰呈现
        float sheen = exp(-pow((uv.x - uv.y * 0.55 - 0.18) * 7.5, 2.0)) * 0.14;
        vec3 col = mix(coldTint * 0.72 + warmRefl * 0.52, iceCol, frost);
        col += vec3(0.90, 0.97, 1.0) * (snowTotal * 0.46 + sheen);

        // 中心区 alpha 仅 0.08~0.14，窗角厚霜处 0.62~0.78，确保窗外暴雪堡垒深景通透壮阔
        float centerBase = mix(0.14, 0.08, melt);
        float alpha = clamp(centerBase + frost * 0.56 + snowTotal * 0.20 + sheen * 0.40, 0.08, 0.80);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** 窗外极北寒蓝雪雾 + 柔脉极光过渡光幕（位于 z = -9.6，清亮通透绝不发灰闷黑） */
function createBlizzardMistAuroraMat(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.9 },
      uNightFactor: { value: 1.0 },
      uDuskFactor: { value: 0.0 },
      uSunFactor: { value: 0.0 },
      uFogDensity: { value: 0.35 },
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
      uniform float uWind;
      uniform float uNightFactor;
      uniform float uDuskFactor;
      uniform float uSunFactor;
      uniform float uFogDensity;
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
        vec2 uv = vUv;
        float spd = 0.16 + uWind * 0.32;
        float drift1 = noise(vec2(uv.x * 5.2 + uTime * spd, uv.y * 3.1 - uTime * 0.05));
        float drift2 = noise(vec2(uv.x * 11.5 + uTime * spd * 1.65 + 4.3, uv.y * 5.4));
        float mist = (drift1 * 0.62 + drift2 * 0.38);

        // 仅在窗外底缘轻绕清冷雪雾，中上视野留白给壮阔暴雪堡垒全景图
        float lowFog = smoothstep(0.62, 0.06, uv.y) * (0.45 + 0.55 * mist);

        // 高空清冽冰青极光幕帘
        float wave = sin(uv.x * 6.5 + uTime * 0.35) * 0.05 + cos(uv.x * 11.0 - uTime * 0.24) * 0.025;
        float auroraBand = exp(-pow((uv.y - 0.72 + wave) * 6.5, 2.0));
        float auroraCurtain = auroraBand * (0.55 + 0.45 * noise(vec2(uv.x * 16.0 - uTime * 0.18, uv.y * 4.0)));

        vec3 nightMist = vec3(0.46, 0.72, 0.98);
        vec3 duskMist = vec3(0.72, 0.60, 0.80);
        vec3 dawnMist = vec3(0.80, 0.92, 1.0);
        vec3 mistCol = nightMist * max(0.25, uNightFactor) + duskMist * uDuskFactor + dawnMist * uSunFactor;
        mistCol /= max(0.35, max(0.25, uNightFactor) + uDuskFactor + uSunFactor);

        vec3 auroraCol = mix(vec3(0.28, 0.84, 0.96), vec3(0.52, 0.72, 1.0), uv.x);
        float auroraVis = auroraCurtain * (0.24 + 0.34 * uNightFactor);

        vec3 col = mistCol * (0.88 + 0.12 * mist) + auroraCol * auroraVis;
        col += vec3(0.84, 0.94, 1.0) * uLightning * 0.65;

        float alpha = clamp(
          lowFog * (0.14 + uFogDensity * 0.16 + uWind * 0.07) + auroraVis * 0.26 + uLightning * 0.16,
          0.0,
          0.56
        );
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -7.5, maxX: 7.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'northwind_tavern_layer_far';

  // 记录全部可逆改造，dispose() 100% 复原原场景状态
  const restorers = [];
  const frostUniformRefs = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }

  // =========================================================================
  // 1. 探测原场景窗玻璃与简陋旧远景（无损可逆改造）
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    const replacedMatMap = new Map();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 1a. 临时隐藏原纯色远景背景平面 (42x18 / 38x16 at z < -12)
      if (
        obj.name === 'northwind_base_ext_backdrop' ||
        (
          gType === 'PlaneGeometry' &&
          (params.width || 0) >= 36 && (params.width || 0) <= 46 &&
          (params.height || 0) >= 15 && (params.height || 0) <= 21 &&
          tmpWorld.z < -12.0
        )
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1b. 临时隐藏原窗外连续山脊网格 (42x12 at z ≈ -12.2) 与旧版四棱锥山脊，避免遮挡 northwind_tavern_far.webp
      if (
        obj.name === 'northwind_base_ext_ridge' ||
        (
          gType === 'PlaneGeometry' &&
          (params.width || 0) >= 38 && (params.width || 0) <= 46 &&
          (params.height || 0) >= 10 && (params.height || 0) <= 14 &&
          tmpWorld.z < -9.5
        ) ||
        (
          gType === 'ConeGeometry' &&
          (params.radialSegments || 0) === 4 &&
          tmpWorld.z < -10.0
        )
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1b2. 临时隐藏原窗外基础雪坡面 (36x9 at z ≈ -7.8)，交由 far.js 统一管理窗外远景地平线
      if (
        obj.name === 'northwind_base_ext_snow_slope' ||
        (
          gType === 'PlaneGeometry' &&
          (params.width || 0) >= 32 && (params.width || 0) <= 40 &&
          (params.height || 0) >= 7 && (params.height || 0) <= 11 &&
          tmpWorld.z < -6.0
        )
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1c. 对两扇暴雪窗（含左窗活动扇）执行透窗 Shader 升级，保留原 uniforms 100% 联动
      const mat = obj.material;
      if (
        mat &&
        mat.isShaderMaterial &&
        mat.uniforms &&
        mat.uniforms.uFrostMelt &&
        mat.uniforms.uHearthGlow
      ) {
        let upgraded = replacedMatMap.get(mat);
        if (!upgraded) {
          upgraded = createClearerFrostedWindowMat(THREE, tracker, mat.uniforms);
          replacedMatMap.set(mat, upgraded);
          frostUniformRefs.push(mat.uniforms);
        }
        const origMat = mat;
        obj.material = upgraded;
        restorers.push(() => { obj.material = origMat; });
      }
    });
  }

  // =========================================================================
  // 2. 双窗深石木窗洞内衬与外沿积雪窗台（零铁栅遮挡中心全景视野）
  // =========================================================================
  const ashlarBump = (worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null) || null;
  const ashlarRough = (worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null) || null;
  const ironBump = (worldTex && worldTex.bumps ? worldTex.bumps.iron : null) || null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x848f9e,
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    roughnessMap: ashlarRough,
    roughness: 0.84,
    metalness: 0.05,
  }));
  const snowLedgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0x528bc0),
    emissiveIntensity: 0.16,
    roughness: 0.72,
    metalness: 0.02,
  }));
  const icicleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4eeff,
    emissive: new THREE.Color(0x6fb8e8),
    emissiveIntensity: 0.18,
    roughness: 0.22,
    metalness: 0.08,
    transparent: true,
    opacity: 0.76,
  }));
  const outerGrilleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c3542,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughness: 0.44,
    metalness: 0.78,
  }));

  /** 构建风吹形成的自然非对称结霜雪檐几何（彻底替换对称棉花球 SphereGeometry！） */
  function buildAsymmetricSnowCorniceGeo(spanW, isLeftWin) {
    const geo = new THREE.BoxGeometry(spanW, 0.12, 0.26, 28, 4, 4);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cCrest = new THREE.Color(0xf7fbff);
    const cShade = new THREE.Color(0xcce4f8);
    const cTmp = new THREE.Color();
    const seedPhase = isLeftWin ? 0.65 : 2.85;
    for (let vi = 0; vi < pos.count; vi++) {
      const vx = pos.getX(vi);
      const vy = pos.getY(vi);
      const vz = pos.getZ(vi);
      const u = Math.max(0, Math.min(1, (vx / spanW) + 0.5)); // 严格钳位 [0, 1] 防 Float32 精度越界导致 Math.pow NaN
      // 非对称风积雪轮廓：迎风角厚实堆叠，背风侧自然滑落低伏，叠加不规则风蚀波脊
      const windPile = isLeftWin
        ? (0.35 + 1.15 * Math.pow(Math.max(0, 1.0 - u), 1.55) + 0.48 * Math.exp(-Math.pow((u - 0.76) / 0.14, 2)))
        : (0.28 + 1.08 * Math.pow(u, 1.48) + 0.42 * Math.exp(-Math.pow((u - 0.22) / 0.16, 2)));
      const edgeTaper = Math.max(0, Math.sin(u * Math.PI));
      const ripple = 0.16 * Math.sin(u * Math.PI * 5.2 + seedPhase) + 0.09 * Math.cos(u * Math.PI * 9.5 - seedPhase);
      const topHeight = Math.max(0.012, (0.045 + 0.075 * windPile + ripple * 0.035) * (0.25 + 0.75 * Math.pow(edgeTaper, 0.45)));
      const zFrac = (vz / 0.26) + 0.5; // 0 back .. 1 front
      const yNorm = (vy / 0.12) + 0.5; // 0 bottom .. 1 top
      const shapedY = yNorm > 0.5
        ? (-0.06 + topHeight * (0.65 + 0.35 * Math.sin(zFrac * Math.PI)))
        : (-0.06 + (yNorm * 0.04) - (zFrac > 0.7 ? 0.015 * Math.sin(u * Math.PI * 7.0 + seedPhase) : 0));
      const overhangZ = vz + (yNorm > 0.5 ? 0.032 * windPile * (zFrac - 0.4) : 0);
      pos.setXYZ(vi, vx, shapedY, overhangZ);

      const shadeF = Math.max(0, Math.min(1, yNorm * 0.72 + (1.0 - zFrac) * 0.18 + 0.12));
      cTmp.copy(cShade).lerp(cCrest, shadeF);
      cols[vi * 3] = cTmp.r;
      cols[vi * 3 + 1] = cTmp.g;
      cols[vi * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  for (let i = 0; i < TAVERN_WINDOWS.length; i++) {
    const win = TAVERN_WINDOWS[i];
    const wg = new THREE.Group();
    wg.position.set(win.x, win.y, BACK_WALL_Z);

    // 外墙深石窗套四壁（严格阶梯错开 X/Y/Z，与自身转角及基础场景室内石窗龛零共面 Z-fighting！）
    const sideDepth = 0.22;
    const sideZ = -0.54;
    const headDepth = 0.24;
    const headZ = -0.53;
    const sideGeo = tracker.geo(new THREE.BoxGeometry(0.16, win.h - 0.02, sideDepth));
    const topBotGeo = tracker.geo(new THREE.BoxGeometry(win.w + 0.36, 0.14, headDepth));

    const rLeft = new THREE.Mesh(sideGeo, revealStoneMat);
    rLeft.position.set(-win.w * 0.5 - 0.07, 0, sideZ);
    const rRight = new THREE.Mesh(sideGeo, revealStoneMat);
    rRight.position.set(win.w * 0.5 + 0.07, 0, sideZ);
    const rTop = new THREE.Mesh(topBotGeo, revealStoneMat);
    rTop.position.set(0, win.h * 0.5 + 0.07, headZ);
    const rBot = new THREE.Mesh(topBotGeo, revealStoneMat);
    rBot.position.set(0, -win.h * 0.5 - 0.07, headZ);

    // 外挑阶梯石窗台 + 自然非对称结霜雪檐 + 零星参差细冰凌（彻底告别 4 坨对称棉花球！）
    const outerSill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(win.w + 0.44, 0.14, 0.34)),
      revealStoneMat
    );
    outerSill.position.set(0, -win.h * 0.5 - 0.215, -0.57);

    const snowCornice = new THREE.Mesh(
      buildAsymmetricSnowCorniceGeo(win.w * 0.96, i === 0),
      snowLedgeMat
    );
    snowCornice.position.set(0, -win.h * 0.5 + 0.02, -0.54);

    // 窗台外沿非对称参差晶莹小冰凌
    const icicleSpecs = i === 0
      ? [[-1.18, 0.16], [-0.94, 0.22], [-0.62, 0.12], [0.46, 0.14], [0.92, 0.19]]
      : [[-0.86, 0.14], [-0.34, 0.11], [0.58, 0.18], [0.88, 0.24], [1.14, 0.15]];
    for (let k = 0; k < icicleSpecs.length; k++) {
      const [ix, ilen] = icicleSpecs[k];
      const icicle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.018, ilen, 5)), icicleMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(ix, -win.h * 0.5 - 0.28 - ilen * 0.45, -0.70);
      wg.add(icicle);
    }

    // 外窗框四角锻铁角铁卷饰（严格贴边，中央视野 100% 通透）
    const cornerGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.055, 0.055));
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
      const cBar = new THREE.Mesh(cornerGeo, outerGrilleMat);
      cBar.position.set(sx * (win.w * 0.5 - 0.12), sy * (win.h * 0.5 - 0.08), -0.44);
      wg.add(cBar);
    });

    wg.add(rLeft, rRight, rTop, rBot, outerSill, snowCornice);
    group.add(wg);
  }

  // =========================================================================
  // 3. 窗外暴雪堡垒夜色全景画幅（严格 z < BACK_WALL_Z - 1.2 = -5.05）
  //    width=54, curveRadius=92 => thetaMax=0.2935 => deltaZ=(1-cos)*92=3.93m
  //    中心 z = -15.6 => 弧端最前处 z = -11.67 << -5.05，完整包覆且明亮壮阔！
  // =========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/northwind_tavern_far.webp',
    fallbackType: 'night',
    width: 54,
    height: 21,
    curveRadius: 92,
    fog: false,
    opacity: 1.0,
    tint: 0xeaf4ff,
    edgeFade: false,
    emissiveIntensity: 0.72,
    parallax: 0.09,
    segsX: 36,
    segsY: 4,
    depthWrite: true,
  });
  const bdRoot = backdrop.group || backdrop;
  bdRoot.position.set(0, 5.5, -15.6);
  group.add(bdRoot);

  // =========================================================================
  // 4. 窗外低矮北风堡城垛地平线、两侧翼哨塔与 12 处暖琥珀远灯星点
  //    城垛压低至 y <= 1.78（绝不挡住双窗中上部 northwind_tavern_far.webp 史诗深景！）
  // =========================================================================
  const fortressGroup = new THREE.Group();
  fortressGroup.name = 'northwind_exterior_fortress_far';
  group.add(fortressGroup);

  const fortStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b5478,
    emissive: new THREE.Color(0x1f365c),
    emissiveIntensity: 0.42,
    bumpMap: ashlarBump,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.08,
  }));
  const fortRoofSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2f0ff,
    emissive: new THREE.Color(0x5288c4),
    emissiveIntensity: 0.32,
    roughness: 0.62,
    flatShading: true,
  }));
  const snowGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ac0e6,
    emissive: new THREE.Color(0x3a6496),
    emissiveIntensity: 0.34,
    roughness: 0.78,
  }));
  const lampCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdc88 }));

  // 4a. 窗外雪坡地平线（严格限定 z ∈ [-15.2, -5.2]，稳托窗外雪松，不遮窗中景、绝不穿墙）
  const extSnowSlope = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(46, 10, 16, 4)),
    snowGroundMat
  );
  extSnowSlope.rotation.x = -Math.PI * 0.5 + 0.04;
  extSnowSlope.position.set(0, 0.14, -10.2);
  fortressGroup.add(extSnowSlope);

  // 4b. 低矮北风堡石砌城垛 + 两侧远翼瞭望塔 + 12 处暖琥珀远灯闪烁星点
  const distantLampSprites = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  function addDistantLantern(x, y, z, scale = 1.0, phase = 0) {
    const core = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.11 * scale, 0)),
      lampCoreMat
    );
    core.position.set(x, y, z);
    fortressGroup.add(core);

    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffc668,
      transparent: true,
      opacity: 0.74,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(x, y, z + 0.14);
    sp.scale.set(1.55 * scale, 1.55 * scale, 1);
    fortressGroup.add(sp);
    distantLampSprites.push({ mat: spMat, sprite: sp, baseScale: 1.55 * scale, phase });
  }

  function buildBattlementSpan(xCenter, spanW, wallY, zPos, merlons) {
    const wall = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, wallY, 0.72)),
      fortStoneMat
    );
    wall.position.set(xCenter, wallY * 0.5, zPos);
    fortressGroup.add(wall);

    const coping = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.2, 0.14, 0.84)),
      fortRoofSnowMat
    );
    coping.position.set(xCenter, wallY + 0.06, zPos);
    fortressGroup.add(coping);

    const merlonGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.42, 0.76));
    const snowCapGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.10, 0.80));
    for (let m = 0; m < merlons; m++) {
      const t = merlons > 1 ? (m / (merlons - 1)) - 0.5 : 0;
      const mx = xCenter + t * (spanW - 0.85);
      const mer = new THREE.Mesh(merlonGeo, fortStoneMat);
      mer.position.set(mx, wallY + 0.26, zPos);
      const sc = new THREE.Mesh(snowCapGeo, fortRoofSnowMat);
      sc.position.set(mx, wallY + 0.50, zPos);
      fortressGroup.add(mer, sc);
    }
  }

  function buildWatchtower(tx, tz, towerH, radius, seedIdx) {
    const body = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(radius * 0.92, radius * 1.08, towerH, 8)),
      fortStoneMat
    );
    body.position.set(tx, towerH * 0.5, tz);
    const crown = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(radius * 1.12, radius * 0.96, 0.46, 8)),
      fortStoneMat
    );
    crown.position.set(tx, towerH + 0.16, tz);
    const roof = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(radius * 1.32, 1.95, 8)),
      fortRoofSnowMat
    );
    roof.position.set(tx, towerH + 1.32, tz);
    const spire = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.03, 0.05, 0.85, 6)),
      outerGrilleMat
    );
    spire.position.set(tx, towerH + 2.65, tz);
    fortressGroup.add(body, crown, roof, spire);

    addDistantLantern(tx, towerH - 0.55, tz + radius * 0.96, 1.18, seedIdx * 1.9);
    addDistantLantern(tx, towerH * 0.52, tz + radius * 1.0, 0.88, seedIdx * 2.7 + 0.8);
  }

  // 左右窗外低矮石垛（高仅 1.35m + 垛口 0.5m = 1.85m，完美托底而不遮挡全景图！）
  buildBattlementSpan(-8.2, 11.2, 1.32, -11.3, 8);
  buildBattlementSpan(10.6, 11.6, 1.36, -11.3, 8);

  // 两座侧翼哨塔退让至视野边缘，框景而不遮挡窗口中心史诗全景
  buildWatchtower(-12.6, -11.4, 4.35, 0.98, 1);
  buildWatchtower(14.2, -11.4, 4.55, 1.02, 2);

  // 城垛沿线守夜暖橙烽火/提灯星点（在暴雪蓝夜里遥相呼应室内炉火）
  addDistantLantern(-9.4, 2.05, -10.85, 0.94, 0.4);
  addDistantLantern(-7.2, 1.95, -10.85, 1.02, 1.6);
  addDistantLantern(-5.1, 2.02, -10.85, 0.86, 2.8);
  addDistantLantern(7.8, 2.02, -10.85, 0.88, 0.9);
  addDistantLantern(9.8, 1.98, -10.85, 1.04, 2.2);
  addDistantLantern(12.0, 2.06, -10.85, 0.92, 3.5);
  addDistantLantern(-8.2, 3.15, -12.8, 0.72, 4.1);
  addDistantLantern(10.8, 3.25, -12.8, 0.74, 5.2);

  // =========================================================================
  // 5. 窗外寒蓝雪雾与极光幕帘（z = -9.6）+ 窗外两层斜飞暴雪粒子 + 窗内冷暖光尘
  // =========================================================================
  const mistAuroraMat = createBlizzardMistAuroraMat(THREE, tracker);
  const mistAuroraMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(46, 13.5)),
    mistAuroraMat
  );
  mistAuroraMesh.position.set(0, 5.2, -9.6);
  group.add(mistAuroraMesh);

  // 5a. 窗外双层斜飞狂舞暴雪粒子（严格位于 z < BACK_WALL_Z - 0.45，零穿入室内）
  const snowScale = isSoftware ? 0.62 : 1.0;
  let rngState = 88421;
  const rand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };

  function createBlizzardLayer({ count, zMin, zMax, size, speedX, speedY, opacity, color }) {
    const n = Math.max(24, Math.round(count * snowScale));
    const pos = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    const phase = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const inLeft = (i & 1) === 0;
      pos[i3] = inLeft ? (-14.5 + rand() * 12.5) : (3.5 + rand() * 12.5);
      pos[i3 + 1] = 0.3 + rand() * 8.2;
      pos[i3 + 2] = zMin + rand() * (zMax - zMin);
      vel[i3] = speedX * (0.72 + rand() * 0.65);
      vel[i3 + 1] = speedY * (0.68 + rand() * 0.65);
      vel[i3 + 2] = (rand() - 0.5) * 0.16;
      phase[i] = rand() * Math.PI * 2;
    }

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const snowTex = worldTex && typeof worldTex.leafSprite === 'function'
      ? worldTex.leafSprite('snow')
      : glowTex;
    const mat = tracker.mat(new THREE.PointsMaterial({
      map: snowTex,
      color,
      size,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const points = new THREE.Points(geo, mat);
    group.add(points);
    return { geo, mat, vel, phase, count: n, zMin, zMax, baseOp: opacity };
  }

  const blizzardNear = createBlizzardLayer({
    count: 170,
    zMin: -6.4,
    zMax: -4.45,
    size: 0.30,
    speedX: -3.2,
    speedY: -2.15,
    opacity: 0.78,
    color: 0xeef8ff,
  });
  const blizzardFar = createBlizzardLayer({
    count: 210,
    zMin: -10.5,
    zMax: -6.6,
    size: 0.22,
    speedX: -2.1,
    speedY: -1.45,
    opacity: 0.60,
    color: 0xc8e8ff,
  });

  // 5b. 窗外冷蓝逆光晕精灵 & 窗内冷暖交界光尘束（H.createSunbeamDustMotes）
  const winBackglows = [];
  const winMotes = [];
  for (let i = 0; i < TAVERN_WINDOWS.length; i++) {
    const win = TAVERN_WINDOWS[i];

    const bgMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x8ad8ff,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const bgSp = new THREE.Sprite(bgMat);
    bgSp.position.set(win.x, win.y + 0.1, BACK_WALL_Z - 0.72);
    bgSp.scale.set(5.4, 4.8, 1);
    group.add(bgSp);
    winBackglows.push({ mat: bgMat, phase: i * 1.9 });

    const mote = H.createSunbeamDustMotes(tracker, {
      count: Math.round((i === 0 ? 30 : 22) * snowScale),
      width: i === 0 ? 2.5 : 1.9,
      height: i === 0 ? 3.0 : 2.5,
      depth: i === 0 ? 1.8 : 1.4,
      colors: [0xbae6fd, 0xe0f2fe, 0x93c5fd, 0xf0f9ff],
      size: 7.2,
      opacity: 0.30,
      speed: 0.24,
      seed: 910 + i * 37,
    });
    if (i === 0) {
      mote.position.set(win.x + 0.28, 2.32, -2.35);
      mote.rotation.set(-0.42, 0, -win.az);
    } else {
      // 右窗光尘随右窗柔化丁达尔光束顺风向右侧楼梯通道收束，严避吧台区域！
      mote.position.set(win.x + 0.50, 2.62, -2.62);
      mote.rotation.set(-0.36, 0, 0.16);
    }
    group.add(mote);
    winMotes.push(mote);
  }

  // =========================================================================
  // 6. 零 GC 预分配颜色 scratch 与实时帧更新
  // =========================================================================
  const colSnowNight = new THREE.Color(0xe6f4ff);
  const colSnowDusk = new THREE.Color(0xffe4cc);
  const colSnowDawn = new THREE.Color(0xf6fbff);
  const colWinCold = new THREE.Color(0x8ad8ff);
  const colWinDusk = new THREE.Color(0xb4c2ff);
  const colWinDawn = new THREE.Color(0xc8ecff);
  const colLampWarm = new THREE.Color(0xffc25c);
  const colLampBright = new THREE.Color(0xffe8a8);
  const colBackdropBrightNight = new THREE.Color(0xc4e0ff);
  const tmpCol = new THREE.Color();

  function stepBlizzard(layer, dt, elapsed, gust) {
    const attr = layer.geo.attributes.position;
    const arr = attr.array;
    const n = layer.count;
    const vel = layer.vel;
    const phase = layer.phase;
    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const ph = phase[i];
      let x = arr[i3] + (vel[i3] * gust + Math.sin(elapsed * 2.2 + ph) * 0.45) * dt;
      let y = arr[i3 + 1] + (vel[i3 + 1] * (0.8 + gust * 0.35)) * dt;
      let z = arr[i3 + 2] + (vel[i3 + 2] + Math.cos(elapsed * 1.4 + ph) * 0.14) * dt;

      if (y < 0.2) y = 8.4;
      if (x < -15.5) x = 16.0;
      else if (x > 16.2) x = -15.0;
      if (z < layer.zMin) z = layer.zMax;
      else if (z > layer.zMax) z = layer.zMin;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    attr.needsUpdate = true;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor !== undefined ? e.nightFactor : (sun < 0.2 && dusk < 0.2 ? 1.0 : 0.0);
    const wind = e.windStrength !== undefined ? e.windStrength : 0.85;
    const fogDensity = e.fogDensity !== undefined ? e.fogDensity : 0.35;
    const lightning = e.lightningFlash || 0;

    // 6a. 窗外全景夜色画幅（保持明亮通透清冽冰蓝夜色，绝不压黑！）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -7.5, camMeta.maxX ?? 7.5);
    backdrop.update(elapsed, e, camX);
    if (backdrop.material) {
      if (night > 0.15) {
        backdrop.material.color.lerp(colBackdropBrightNight, 0.52);
      }
      backdrop.material.emissiveIntensity = Math.min(
        1.22,
        0.64 + sun * 0.24 + dusk * 0.18 + night * 0.20 + lightning * 0.55
      );
    }

    // 6b. 寒蓝雪雾与极光幕帘
    mistAuroraMat.uniforms.uTime.value = elapsed;
    mistAuroraMat.uniforms.uWind.value = wind;
    mistAuroraMat.uniforms.uNightFactor.value = night;
    mistAuroraMat.uniforms.uDuskFactor.value = dusk;
    mistAuroraMat.uniforms.uSunFactor.value = sun;
    mistAuroraMat.uniforms.uFogDensity.value = fogDensity;
    mistAuroraMat.uniforms.uLightning.value = lightning;

    // 6c. 远方北风堡城垛与哨塔暖灯星点闪烁
    const lampBase = 0.42 + dusk * 0.32 + night * 0.48;
    for (let i = 0; i < distantLampSprites.length; i++) {
      const ls = distantLampSprites[i];
      const flick = 0.78 + 0.22 * Math.sin(elapsed * (3.6 + (i % 3) * 1.1) + ls.phase)
        * Math.cos(elapsed * 2.1 + ls.phase * 1.7);
      const gustDim = 1.0 - wind * 0.14 * Math.abs(Math.sin(elapsed * 5.2 + ls.phase));
      ls.mat.opacity = Math.min(0.95, lampBase * flick * gustDim);
      tmpCol.copy(colLampWarm).lerp(colLampBright, Math.max(0, flick - 0.78) * 3.0);
      ls.mat.color.copy(tmpCol);
      const sc = ls.baseScale * (0.92 + 0.14 * flick);
      ls.sprite.scale.set(sc, sc, 1);
    }

    // 6d. 两层窗外暴雪狂舞粒子
    const gust = 0.75 + wind * 1.45;
    tmpCol.copy(colSnowNight);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.42);
    if (sun > 0.01) tmpCol.lerp(colSnowDawn, sun * 0.55);
    blizzardNear.mat.color.copy(tmpCol);
    blizzardFar.mat.color.copy(tmpCol);
    blizzardNear.mat.opacity = Math.min(0.94, blizzardNear.baseOp * (0.72 + wind * 0.35 + lightning * 0.25));
    blizzardFar.mat.opacity = Math.min(0.84, blizzardFar.baseOp * (0.72 + wind * 0.32 + lightning * 0.22));
    stepBlizzard(blizzardNear, safeDt, elapsed, gust);
    stepBlizzard(blizzardFar, safeDt, elapsed, gust * 0.85);

    // 6e. 窗外寒蓝逆光晕与窗内交界光尘
    let hearthMelt = 0.2;
    if (frostUniformRefs.length > 0 && frostUniformRefs[0].uFrostMelt) {
      hearthMelt = frostUniformRefs[0].uFrostMelt.value || 0.2;
    }
    tmpCol.copy(colWinCold);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.45);
    if (sun > 0.01) tmpCol.lerp(colWinDawn, sun * 0.55);
    const glowOp = 0.22 + night * 0.12 + dusk * 0.08 + sun * 0.14 + lightning * 0.34 + hearthMelt * 0.06;
    for (let i = 0; i < winBackglows.length; i++) {
      const wg = winBackglows[i];
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.75, glowOp * (0.9 + 0.1 * Math.sin(elapsed * 2.4 + wg.phase)));
    }
    for (let i = 0; i < winMotes.length; i++) {
      winMotes[i].update(safeDt, elapsed, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    frostUniformRefs.length = 0;
    distantLampSprites.length = 0;
    winBackglows.length = 0;
    winMotes.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
