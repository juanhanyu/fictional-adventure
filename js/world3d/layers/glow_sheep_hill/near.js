/**
 * js/world3d/layers/glow_sheep_hill/near.js
 * 《转生千金～到了异世界就要悠闲地生活》 · HD-2D 3D 场景前景与中景精修层
 * 番外 · 萤尾羊星河山丘（glow_sheep_hill）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染共享 worldTex、不遮挡中央星空主轴与四机位铁律：
 *   - R2: 电影级前景框景（严格 z >= walkBounds.maxZ + 0.55 = 3.35）：
 *         左右双翼风动星光草丛、银蓝霜花藤与风蚀北境寒松斜探枝桠（H.createLayeredFoliageCluster + 弯木枝），
 *         下沿分段雪覆北境矮石栏（避开中央 props 镜头视野），吃足 HD-2D 移轴景深虚化
 *   - R3: 中景去积木化（严格分布于主中轴 x ∈ [-5.2, +5.2] 之外，绝不遮挡银河主视野）：
 *         跨溪木拱桥南北石墩台与北岸风化哥特星拱门（H.createExtrudedGothicArch）、
 *         迎风圆石台冰霜雕石压顶与低矮符文界桩、山脊风车哥特拱门套与北境蓝银纹章帷旗（H.createDrapedFabricBanner）、
 *         西坡风化星仪古碑框
 *   - R4: 4 处柔和 2D FBM 冰融/星光镜洼（纯 2D 各向同性星云镜影 + 主角踏水涟漪，彻底消除夜晚条形码琥珀路灯切片纹）
 *         与原场景既有石灯/长椅/风铃桩/牧笛桩/石台/绞盘/木篱笆/路牌全面铺设 H.createContactShadowDecal
 *   - R6 审图纠偏：可逆隐藏原场景 34 株低模二十面体棒状星花占位（dispose 100% 复原），
 *         原位替换为精致弯茎五瓣星光蓝/淡金花簇与柔光露珠
 *   - R7: 浅溪、迎风石台与木桥区 3 组星辉萤光微尘（H.createSunbeamDustMotes），update 热循环零 GC 分配
 */

function sampleHillHeight(hx, wz) {
  if (wz > -7.2) {
    const bankT = Math.min(1, (wz - (-7.2)) / 0.7);
    return -0.02 - bankT * 0.56;
  }
  const distBack = Math.max(0, -7.2 - wz);
  const baseSlope = Math.pow(distBack / 21.0, 1.12) * 4.4;
  const undulate =
    Math.sin(hx * 0.14 + 0.6) * 0.85 * Math.min(1, distBack / 6.5) +
    Math.cos(hx * 0.08 - wz * 0.12) * 0.62 * Math.min(1, distBack / 9.5);
  const dWind = Math.hypot((hx - 10.0) * 0.16, (wz + 13.6) * 0.21);
  const windmillMound = Math.exp(-dWind * dWind * 0.48) * 0.96;
  return Math.max(0.02, baseSlope + undulate + windmillMound);
}

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 程序化自然花岗岩碎晶贴图（柔和暖青灰矿物颗粒 + 细微节理，供岩石与桥石共享）
 */
function createGraniteSpeckleTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  let s = 918273;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  ctx.fillStyle = '#757d84';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 48; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const r = 12 + rnd() * 34;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? 'rgba(148,154,158,0.22)' : 'rgba(64,70,76,0.24)');
    g.addColorStop(1, 'rgba(110,118,124,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 1900; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const sz = 1 + rnd() * 2.2;
    const pick = rnd();
    ctx.fillStyle = pick > 0.68
      ? 'rgba(182, 186, 188, 0.36)'
      : pick > 0.32
        ? 'rgba(48, 54, 60, 0.38)'
        : 'rgba(128, 124, 114, 0.30)';
    ctx.fillRect(x, y, sz, sz);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 为标准岩石材质注入世界法线 Y 向原生青苔混合（支持 InstancedMesh，彻底告别塑料绿半球瓜皮帽！）
 */
function applyWorldNormalMossShader(THREE, mat) {
  mat.customProgramCacheKey = () => 'w3d_granite_world_moss_near_v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vRockWorldNorm;
        varying vec3 vRockWorldPos;
        `
      )
      .replace(
        '#include <worldpos_vertex>',
        /* glsl */ `
        #include <worldpos_vertex>
        vec3 rockN = objectNormal;
        #ifdef USE_INSTANCING
          rockN = mat3(instanceMatrix) * rockN;
          vec4 rockWp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        #else
          vec4 rockWp = modelMatrix * vec4(transformed, 1.0);
        #endif
        vRockWorldNorm = normalize(mat3(modelMatrix) * rockN);
        vRockWorldPos = rockWp.xyz;
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vRockWorldNorm;
        varying vec3 vRockWorldPos;
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        float mossNoise = sin(vRockWorldPos.x * 4.8 + vRockWorldPos.z * 3.7) * 0.5
                        + cos(vRockWorldPos.x * 11.2 - vRockWorldPos.z * 9.4) * 0.35
                        + sin(vRockWorldPos.y * 8.0 + vRockWorldPos.x * 6.5) * 0.15;
        float mossMask = smoothstep(0.46, 0.84, vRockWorldNorm.y + mossNoise * 0.24);
        vec3 natMossCol = mix(vec3(0.11, 0.24, 0.18), vec3(0.18, 0.32, 0.23), mossNoise * 0.5 + 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, natMossCol, mossMask * 0.58);
        `
      );
  };
}

function makePuddleRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 柔和 2D FBM 冰融/星光镜洼（纯 2D 各向同性涟漪与云星镜影 + 霜露柔边 + 主角踏水/雨滴同心涟漪）
 * 彻底消除传统城市湿水洼在夜晚产生的周期性条形码琥珀路灯切片纹！
 */
function createStarlightMirrorPuddle(THREE, tracker, {
  radiusX = 1.25,
  radiusZ = 0.60,
  color = 0x326fa6,
  opacity = 0.56,
  seed = 19,
  y = 0.022,
} = {}) {
  const g = new THREE.Group();
  const rng = makePuddleRng(seed * 613 + 29);

  // 有机谐波扰动无硬边轮廓（36 段二次贝塞尔平滑闭合）
  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const p3 = rng() * Math.PI * 2;
  const contourPts = [];
  const segs = 36;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const mod = 1.0
      + 0.18 * Math.cos(2 * a + p1)
      + 0.12 * Math.sin(3 * a + p2)
      + 0.07 * Math.cos(5 * a + p3);
    contourPts.push(new THREE.Vector2(Math.cos(a) * radiusX * mod, Math.sin(a) * radiusZ * mod));
  }

  const shape = new THREE.Shape();
  const lastPt = contourPts[contourPts.length - 1];
  shape.moveTo((lastPt.x + contourPts[0].x) * 0.5, (lastPt.y + contourPts[0].y) * 0.5);
  for (let i = 0; i < contourPts.length; i++) {
    const curr = contourPts[i];
    const next = contourPts[(i + 1) % contourPts.length];
    shape.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  shape.closePath();

  const puddleGeo = tracker.geo(new THREE.ShapeGeometry(shape, 16));
  puddleGeo.computeBoundingBox();
  const bb = puddleGeo.boundingBox;
  const spanX = Math.max(0.01, bb.max.x - bb.min.x);
  const spanY = Math.max(0.01, bb.max.y - bb.min.y);
  const uvAttr = puddleGeo.attributes.uv;
  const posAttr = puddleGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    uvAttr.setXY(i, (posAttr.getX(i) - bb.min.x) / spanX, (posAttr.getY(i) - bb.min.y) / spanY);
  }
  uvAttr.needsUpdate = true;
  puddleGeo.rotateX(-Math.PI * 0.5);

  const uniforms = {
    uTime: { value: 0 },
    uOpacity: { value: opacity },
    uRain: { value: 0 },
    uNight: { value: 1.0 },
    uDusk: { value: 0.0 },
    uSeed: { value: (seed % 97) * 0.37 },
    uTint: { value: new THREE.Color(color) },
    uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uRippleAge: { value: 9.0 },
  };

  const puddleMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uRain;
      uniform float uNight;
      uniform float uDusk;
      uniform float uSeed;
      uniform vec3 uTint;
      uniform vec2 uRippleCenter;
      uniform float uRippleAge;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm2d(vec2 p) {
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        float v = 0.0;
        float amp = 0.52;
        for (int i = 0; i < 3; i++) {
          v += amp * vnoise(p);
          p = rot * p * 2.12 + vec2(3.7, 1.9);
          amp *= 0.48;
        }
        return v;
      }

      void main() {
        vec2 cUv = vUv - vec2(0.5);
        float radialD = length(cUv * 2.0);

        // 纯 2D FBM 有机扰动平滑二次羽化岸缘（彻底零硬切圈、零条形码）
        float shoreNoise = fbm2d(vUv * 5.0 + uSeed) * 0.24;
        float shoreMask = 1.0 - smoothstep(0.26, 0.96, radialD + shoreNoise - 0.08);
        shoreMask = shoreMask * shoreMask;
        if (shoreMask <= 0.004) discard;

        vec2 wp = vWorldPos.xz;
        float t = uTime * 0.42;

        // 双尺度各向同性 2D FBM 缓动水面涟漪（无任何 1D 水平/垂直周期条纹）
        float nA = fbm2d(wp * 2.1 + vec2(t * 0.34, -t * 0.26) + uSeed);
        float nB = fbm2d(wp * 4.0 + vec2(-t * 0.38, t * 0.29) - uSeed * 1.3);
        float rippleMod = (nA * 0.62 + nB * 0.38) - 0.5;

        // 主角踏水同心星光涟漪
        float stepWave = 0.0;
        if (uRippleAge < 1.35) {
          float rd = length(vUv - uRippleCenter);
          float front = uRippleAge * 0.42;
          float ring = exp(-pow((rd - front) * 24.0, 2.0)) * (1.0 - uRippleAge / 1.35);
          stepWave = ring * 0.52;
        }

        // 降雨细密 2D 圆环雨滴涟漪
        float rainRing = 0.0;
        if (uRain > 0.04) {
          vec2 rCell = wp * 2.35;
          vec2 rId = floor(rCell);
          vec2 rG = fract(rCell) - 0.5;
          float rPh = fract(uTime * 1.45 + hash21(rId + uSeed));
          float rEnv = smoothstep(0.0, 0.14, rPh) * (1.0 - rPh);
          rainRing = smoothstep(0.048, 0.0, abs(length(rG) - rPh * 0.38)) * rEnv * uRain * 0.42;
        }

        // 柔和菲涅尔星夜暗镜反射：深幽夜蓝水底 -> 掠射角映出星河冰青天光与柔云倒影
        vec3 viewV = normalize(cameraPosition - vWorldPos);
        float fresnel = 0.16 + 0.84 * pow(1.0 - clamp(viewV.y, 0.0, 1.0), 2.7);

        vec3 deepWater = mix(vec3(0.048, 0.105, 0.165), vec3(0.026, 0.058, 0.115), uNight);
        vec3 nightSky = mix(vec3(0.28, 0.52, 0.78), uTint, 0.45);
        vec3 daySky = mix(vec3(0.56, 0.74, 0.88), uTint, 0.30);
        vec3 duskSky = vec3(0.46, 0.44, 0.62);
        vec3 skyRefl = mix(mix(daySky, nightSky, uNight), duskSky, uDusk * 0.52);

        // 柔和 2D FBM 星云/月影团块倒影（绝无条形码或城市琥珀路灯切片）
        float cloudPatch = smoothstep(0.26, 0.82, fbm2d(wp * 0.92 + vec2(rippleMod * 0.48, rippleMod * 0.36)));
        vec3 col = mix(deepWater, skyRefl, clamp(fresnel * (0.40 + cloudPatch * 0.48), 0.0, 0.80));

        // 极克制的星夜倒影星尘微点（随波轻微晃动，仅夜/暮隐约可见，防过曝）
        vec2 starGrid = (wp + vec2(rippleMod * 0.12, -rippleMod * 0.10)) * 5.2;
        vec2 sCell = floor(starGrid);
        vec2 sF = fract(starGrid) - 0.5;
        float sSeed = hash21(sCell + uSeed * 3.1);
        if (sSeed > 0.915) {
          vec2 sJit = (vec2(hash21(sCell + 2.3), hash21(sCell + 8.7)) - 0.5) * 0.52;
          float sDot = smoothstep(0.11, 0.015, length(sF - sJit));
          float sTwinkle = 0.55 + 0.45 * sin(uTime * 2.4 + sSeed * 52.0);
          vec3 sCol = sSeed > 0.965 ? vec3(0.92, 0.86, 0.64) : vec3(0.68, 0.88, 0.98);
          float sVis = clamp(uNight * 0.85 + uDusk * 0.30, 0.0, 1.0) * (1.0 - uRain * 0.55);
          col += sCol * sDot * sTwinkle * sVis * 0.28 * shoreMask;
        }

        // 冰融微霜柔边过渡（极轻柔浅冰青，贴合岸缘）
        float frostEdge = smoothstep(0.56, 0.86, radialD + shoreNoise - 0.08) * shoreMask;
        col = mix(col, vec3(0.64, 0.82, 0.94), frostEdge * 0.18);
        col += vec3(0.66, 0.86, 0.98) * (stepWave + rainRing);

        float rainGloss = 1.0 + uRain * 0.22;
        float alpha = clamp(shoreMask * uOpacity * (0.68 + fresnel * 0.32) * rainGloss, 0.0, 0.78);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const puddleMesh = new THREE.Mesh(puddleGeo, puddleMat);
  puddleMesh.position.y = y;
  puddleMesh.renderOrder = 2;
  g.add(puddleMesh);

  let lastElapsed = 0;
  function triggerRipple(localX = 0, localZ = 0) {
    uniforms.uRippleCenter.value.set(
      THREE.MathUtils.clamp(0.5 + localX / Math.max(0.5, radiusX * 2), 0.15, 0.85),
      THREE.MathUtils.clamp(0.5 + localZ / Math.max(0.5, radiusZ * 2), 0.15, 0.85)
    );
    uniforms.uRippleAge.value = 0.0;
  }

  function update(elapsed = 0, env = null) {
    const dtStep = Math.max(0, Math.min(0.1, elapsed - lastElapsed));
    lastElapsed = elapsed;
    uniforms.uTime.value = elapsed;
    if (uniforms.uRippleAge.value < 2.0) {
      uniforms.uRippleAge.value += dtStep;
    }
    if (env) {
      uniforms.uRain.value = typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
      uniforms.uNight.value = env.nightFactor ?? 1.0;
      uniforms.uDusk.value = env.duskFactor ?? 0.0;
    }
  }

  g.mesh = puddleMesh;
  g.material = puddleMat;
  g.uniforms = uniforms;
  g.triggerRipple = triggerRipple;
  g.update = update;
  return g;
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'glow_sheep_hill_near_layer';

  const walkBounds =
    (sceneMeta && sceneMeta.walkBounds) ||
    (meta && meta.walkBounds) ||
    { minX: -18.5, maxX: 18.5, minZ: -2.6, maxZ: 2.8 };
  const fgMinZ = walkBounds.maxZ + 0.55; // 3.35m，前景框景严格置于此线以外

  // 共享 PBR 凹凸与粗糙度贴图引用（严禁放入 tracker.tex！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const graniteTex = createGraniteSpeckleTex(THREE, tracker);

  // 精制材质（全由 tracker.mat 管理）：深暖青石 + 原生花岗岩青苔岩
  const warmBridgeStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x626b73,
    map: graniteTex,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughnessMap: roughAshlar,
    roughness: 0.86,
    metalness: 0.04,
  }));

  const weatheredRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x82898e,
    map: graniteTex,
    bumpMap: bumpAshlar,
    bumpScale: 0.036,
    roughnessMap: roughAshlar,
    roughness: 0.90,
    metalness: 0.03,
  }));
  applyWorldNormalMossShader(THREE, weatheredRockMat);

  const rockGrassBladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x35646f,
    vertexColors: true,
    emissive: new THREE.Color(0x163540),
    emissiveIntensity: 0.26,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.22,
    side: THREE.DoubleSide,
  }));
  rockGrassBladeMat.customProgramCacheKey = () => 'w3d_gsh_near_sky_tuft_v1';
  rockGrassBladeMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTuftSkyNormV;\n')
      .replace(
        '#include <defaultnormal_vertex>',
        '#include <defaultnormal_vertex>\nvTuftSkyNormV = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));\n'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTuftSkyNormV;\n')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, vTuftSkyNormV, 0.84));\n'
      );
  };

  const pineBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x382820,
    bumpMap: bumpWood,
    bumpScale: 0.026,
    roughness: 0.88,
    metalness: 0.02,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x202a3c,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const archAnimators = [];
  const refinedFlowers = [];
  const replacedPlaceholders = [];

  const tmpObj = new THREE.Object3D();

  /* ==========================================================================
   * 【R6 审图纠偏】可逆隐藏原场景 34 株低模二十面体棒状星花占位，原位替换为精雕五瓣星光蓝/金花簇
   * ========================================================================== */
  const starFlowerSites = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const ch = built.group.children;
    for (let i = 0; i < ch.length; i++) {
      const obj = ch[i];
      if (
        obj &&
        obj.isGroup &&
        obj.children &&
        obj.children.length === 3 &&
        obj.children[0] &&
        obj.children[0].isMesh &&
        obj.children[0].geometry &&
        obj.children[0].geometry.type === 'CylinderGeometry' &&
        obj.children[1] &&
        obj.children[1].isMesh &&
        obj.children[1].geometry &&
        obj.children[1].geometry.type === 'IcosahedronGeometry' &&
        obj.children[2] &&
        obj.children[2].isSprite
      ) {
        replacedPlaceholders.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
        const hex = obj.children[1].material && obj.children[1].material.emissive
          ? obj.children[1].material.emissive.getHex()
          : 0xbae6fd;
        starFlowerSites.push({
          x: obj.position.x,
          y: obj.position.y,
          z: obj.position.z,
          scale: obj.scale.x || 1.0,
          colHex: hex,
        });
      }
    }
  }

  // 构建低矮成簇春夜野花丛（每丛 3-5 枝不同高矮微弯细茎 + 舒展星形小花 + 明快翠绿草叶衬底，严滤木桥与溪水，彻底告别塑料棉签！）
  if (starFlowerSites.length > 0) {
    // 3 种不同高矮弧度的纤细弯曲花茎（半径 0.008m，极度轻盈自然）
    const stemHeights = [0.22, 0.29, 0.35];
    const stemTips = [
      new THREE.Vector3(0.055, 0.22, 0.01),
      new THREE.Vector3(0.075, 0.29, -0.015),
      new THREE.Vector3(0.092, 0.35, 0.018),
    ];
    const curvedStemGeos = stemHeights.map((sh, idx) => {
      const tip = stemTips[idx];
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(tip.x * 0.28, sh * 0.38, tip.z * 0.3),
        new THREE.Vector3(tip.x * 0.72, sh * 0.75, tip.z * 0.7),
        tip.clone(),
      ]);
      return tracker.geo(new THREE.TubeGeometry(curve, 7, 0.0085, 5, false));
    });

    // 柔弯尖细翠绿草叶（微弯自然垂弧，告别僵硬直圆锥）
    const grassBladeGeo = tracker.geo((() => {
      const gLeaf = new THREE.PlaneGeometry(0.048, 0.22, 1, 4);
      gLeaf.translate(0, 0.11, 0);
      const lp = gLeaf.attributes.position;
      for (let v = 0; v < lp.count; v++) {
        const y = lp.getY(v);
        const t = Math.max(0, Math.min(1, y / 0.22));
        // 顶部收尖为草叶尖端，同时向外温柔弯曲
        const taper = 1.0 - t * 0.88;
        lp.setX(v, lp.getX(v) * taper);
        lp.setZ(v, t * t * 0.095);
      }
      lp.needsUpdate = true;
      gLeaf.computeVertexNormals();
      return gLeaf;
    })());

    // 舒展五瓣星形小花瓣几何
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.quadraticCurveTo(0.028, 0.026, 0.016, 0.074);
    petalShape.quadraticCurveTo(0, 0.094, -0.016, 0.074);
    petalShape.quadraticCurveTo(-0.028, 0.026, 0, 0);
    const petalGeo = tracker.geo(new THREE.ShapeGeometry(petalShape, 5));
    const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.015, 6, 6));

    const stemLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3d9472,
      emissive: new THREE.Color(0x103828),
      emissiveIntensity: 0.18,
      roughness: 0.74,
      side: THREE.DoubleSide,
    }));

    // 4 种柔和春夜星花色系（冰蓝 / 嫩青 / 暖金 / 柔薰紫 — 低饱和细腻柔光绝不发白过曝）
    const petalBasePalette = [0x82cbf8, 0xa2e5be, 0xf6d884, 0xb4bdf4];
    const petalEmissivePalette = [0x38bdf8, 0x6ee7b7, 0xf2c249, 0x818cf8];
    const petalMats = petalBasePalette.map((baseHex, idx) => tracker.mat(new THREE.MeshStandardMaterial({
      color: baseHex,
      emissive: new THREE.Color(petalEmissivePalette[idx]),
      emissiveIntensity: 0.28,
      roughness: 0.38,
      side: THREE.DoubleSide,
    })));
    const stamenMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xf5c84c),
      emissiveIntensity: 0.42,
      roughness: 0.30,
    }));
    const spriteMats = petalEmissivePalette.map((hex) => tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: hex,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));

    for (let i = 0; i < starFlowerSites.length; i++) {
      const site = starFlowerSites[i];
      // 双重严格排斥：绝对禁止木桥桥面/台阶/桥墩、星溪水体、篝火半径 1.30m/茶桌半径 1.25m 与石板主步径内长花！
      if (Math.abs(site.x + 6.2) < 2.4 && site.z < -1.2) continue;
      if (site.z < -2.62 && site.z > -7.8) continue;
      if (Math.hypot(site.x - 2.26, site.z + 1.24) < 1.30) continue;
      if (Math.hypot(site.x - 0.78, site.z + 1.29) < 1.25) continue;
      const pathZ = Math.sin(((site.x + 17.6) / 35.2) * Math.PI * 2.25 + 0.5) * 0.95 + (site.x < -8.8 ? 0.55 : 0);
      if (Math.abs(site.z - pathZ) < 0.90) continue;

      const isFront = site.z > 2.55;
      const sc = isFront ? Math.min(0.84, site.scale * 0.92) : Math.min(1.04, site.scale * 0.94);
      const palIdx = i % petalBasePalette.length;

      const fg = new THREE.Group();
      fg.position.set(site.x, site.y, site.z);
      fg.rotation.y = (i * 2.17) % (Math.PI * 2);
      fg.scale.setScalar(sc);

      // 7 片明快翠绿弧弯草叶簇衬底，扎根地面饱满立体
      for (let l = 0; l < 7; l++) {
        const la = (l / 7) * Math.PI * 2 + (i % 3) * 0.25;
        const lr = 0.03 + (l % 2) * 0.045;
        const lf = new THREE.Mesh(grassBladeGeo, stemLeafMat);
        lf.position.set(Math.cos(la) * lr, -0.01, Math.sin(la) * lr);
        lf.rotation.set(0.28 + (l % 3) * 0.14, la, (l % 2 === 0 ? 0.12 : -0.12));
        const lSc = 0.78 + (l % 3) * 0.18;
        lf.scale.set(lSc, lSc, lSc);
        fg.add(lf);
      }

      // 每丛 3-5 枝错落微弯细茎 + 舒展星形小花
      const branchCount = 3 + (i % 3); // 3, 4, or 5 枝
      for (let b = 0; b < branchCount; b++) {
        const bAng = (b / branchCount) * Math.PI * 2 + i * 0.7;
        const bRad = b === 0 ? 0.015 : (0.045 + (b % 2) * 0.04);
        const variantIdx = (b + i) % curvedStemGeos.length;
        const bPivot = new THREE.Group();
        bPivot.position.set(Math.cos(bAng) * bRad, 0, Math.sin(bAng) * bRad);
        bPivot.rotation.y = bAng;
        const bSc = 0.84 + ((b * 7 + i) % 4) * 0.09;
        bPivot.scale.setScalar(bSc);

        const stem = new THREE.Mesh(curvedStemGeos[variantIdx], stemLeafMat);
        bPivot.add(stem);

        const tip = stemTips[variantIdx];
        const blossom = new THREE.Group();
        blossom.position.copy(tip);
        blossom.rotation.set(0.16, 0, -0.34);
        const subPal = (palIdx + (b === branchCount - 1 ? 1 : 0)) % petalBasePalette.length;
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          const pt = new THREE.Mesh(petalGeo, petalMats[subPal]);
          pt.rotation.y = pa;
          pt.rotation.x = 1.02; // 舒展外绽呈星形小花
          blossom.add(pt);
        }
        const core = new THREE.Mesh(stamenGeo, stamenMat);
        core.position.y = 0.012;
        blossom.add(core);
        bPivot.add(blossom);

        if (b === 0) {
          const halo = new THREE.Sprite(spriteMats[palIdx]);
          halo.position.set(tip.x, tip.y + 0.02, tip.z);
          halo.scale.set(0.24, 0.24, 1);
          bPivot.add(halo);
        }
        fg.add(bPivot);
      }

      group.add(fg);
      refinedFlowers.push({
        group: fg,
        baseX: site.x,
        phase: i * 0.93,
      });
    }

    // 保存共享材质以便 update 同步昼夜呼吸
    refinedFlowers.petalMats = petalMats;
    refinedFlowers.spriteMats = spriteMats;
  }

  /* ==========================================================================
   * 【R2】春夜电影级前景框景（严格 z >= fgMinZ = 3.35，彻底清除冬雪白球与蓝乐高方块！）
   *   1) 有机雕塑风化苔藓原野石丛（平滑索引雕塑岩 + 春苔绒垫，中央 x ∈ [-4.6, +4.6] 全留空）
   *   2) 外翼低矮柔和春夜野花与草蕨簇（柔绿春色，零荧光蓝塑料片！）
   *   3) 轻盈外撤的画角斜探枝桠（严格让出左上标题卡与右上风车/天气 HUD）
   * ========================================================================== */

  // 2.1 高细分有机雕塑自然花岗岩丛（原生世界法线 Y 向青苔 + 立体草叶扎根，彻底删除亮绿半球“瓜皮帽”！）
  const sculptedBorderStoneGeo = tracker.geo((() => {
    const gStone = new THREE.IcosahedronGeometry(0.46, 3);
    const sp = gStone.attributes.position;
    for (let v = 0; v < sp.count; v++) {
      const vx = sp.getX(v);
      const vy = sp.getY(v);
      const vz = sp.getZ(v);
      const n = 1.0
        + Math.sin(vx * 6.8 + vz * 5.6) * 0.11
        + Math.cos(vy * 7.8 - vx * 5.4) * 0.08
        + Math.sin(vz * 11.4 + vy * 9.2) * 0.035;
      const flatBot = vy < 0 ? 0.52 : 0.74;
      sp.setXYZ(v, vx * 1.15 * n, vy * flatBot * n, vz * 0.92 * n);
    }
    sp.needsUpdate = true;
    gStone.computeVertexNormals();
    return gStone;
  })());

  // 岩石基脚立体弧弯小草簇几何（P0-2：朝上顶点法线 (0,1,0) 正常接月光 + 柔弯叶形，彻底告别死黑剪纸三角！）
  const rockFootTuftGeo = tracker.geo((() => {
    const pos = [];
    const norm = [];
    const col = [];
    const idx = [];
    const blades = 7;
    for (let b = 0; b < blades; b++) {
      const a = (b / blades) * Math.PI * 2 + 0.25 + (b % 2) * 0.18;
      const ca = Math.cos(a), sa = Math.sin(a);
      const px = -sa * 0.020, pz = ca * 0.020;
      const ox = ca * 0.032, oz = sa * 0.032;
      const h = 0.16 + (b % 3) * 0.055;
      const midLean = 0.045 + (b % 2) * 0.022;
      const tipLean = 0.12 + (b % 3) * 0.038;
      const base = b * 5;
      pos.push(ox - px, 0, oz - pz);
      pos.push(ox + px, 0, oz + pz);
      pos.push(ox + ca * midLean - px * 0.56, h * 0.52, oz + sa * midLean - pz * 0.56);
      pos.push(ox + ca * midLean + px * 0.56, h * 0.52, oz + sa * midLean + pz * 0.56);
      pos.push(ox + ca * tipLean, h * 0.96, oz + sa * tipLean);
      const nx = ca * 0.10, ny = 0.995, nz = sa * 0.10;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      for (let v = 0; v < 5; v++) {
        norm.push(nx / nLen, ny / nLen, nz / nLen);
      }
      const shade = [0.78, 0.78, 0.94, 0.94, 1.08];
      for (let v = 0; v < 5; v++) {
        col.push(shade[v] * 0.95, shade[v] * 1.02, shade[v] * 1.04);
      }
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  })());

  const outcropAnchors = [
    { x: -14.8, z: fgMinZ + 0.58, count: 4 },
    { x: -10.8, z: fgMinZ + 0.64, count: 3 },
    { x: -7.6, z: fgMinZ + 0.56, count: 4 },
    { x: -5.3, z: fgMinZ + 0.52, count: 3 },
    { x: 5.5, z: fgMinZ + 0.52, count: 3 },
    { x: 7.9, z: fgMinZ + 0.58, count: 4 },
    { x: 11.2, z: fgMinZ + 0.62, count: 3 },
    { x: 14.9, z: fgMinZ + 0.58, count: 4 },
  ];
  let curbSeed = 71;
  const nextRand = () => {
    curbSeed = (curbSeed * 1664525 + 1013904223) >>> 0;
    return curbSeed / 4294967296;
  };
  const borderStones = [];
  const borderGrassTufts = [];
  const borderStonePalette = [0x82878b, 0x747a7f, 0x8f8e88, 0x798084];

  for (let a = 0; a < outcropAnchors.length; a++) {
    const an = outcropAnchors[a];
    const sh = H.createContactShadowDecal(tracker, {
      w: 2.05,
      d: 1.15,
      opacity: 0.34,
      y: 0.011,
      shape: 'oval',
      color: 0x091322,
    });
    sh.position.set(an.x, 0.011, an.z);
    group.add(sh);

    for (let k = 0; k < an.count; k++) {
      const ang = (k / an.count) * Math.PI * 2 + a * 0.8;
      const dist = k === 0 ? 0 : (0.36 + nextRand() * 0.44);
      const bx = an.x + Math.cos(ang) * dist * 1.35;
      const bz = an.z + Math.sin(ang) * dist * 0.42;
      const scBase = k === 0 ? (0.84 + nextRand() * 0.22) : (0.48 + nextRand() * 0.32);
      const sx = scBase * (1.05 + nextRand() * 0.32);
      const sy = scBase * (0.40 + nextRand() * 0.20);
      const sz = scBase * (0.85 + nextRand() * 0.30);
      const ry = nextRand() * Math.PI * 2;
      borderStones.push({
        x: bx, y: sy * 0.22 - 0.05, z: bz,
        sx, sy, sz, ry,
        hex: borderStonePalette[(a + k) % borderStonePalette.length],
      });
      // 在岩石基脚边缘扎入 2 簇立体草叶，自然融地
      for (let gIdx = 0; gIdx < 2; gIdx++) {
        const ga = nextRand() * Math.PI * 2;
        borderGrassTufts.push({
          x: bx + Math.cos(ga) * (0.28 * sx),
          y: -0.01,
          z: bz + Math.sin(ga) * (0.24 * sz),
          sc: 0.85 + nextRand() * 0.55,
          ry: nextRand() * Math.PI * 2,
        });
      }
    }
  }

  if (borderStones.length > 0) {
    const stoneInst = new THREE.InstancedMesh(sculptedBorderStoneGeo, weatheredRockMat, borderStones.length);
    const tmpCol = new THREE.Color();
    for (let i = 0; i < borderStones.length; i++) {
      const b = borderStones[i];
      tmpObj.position.set(b.x, b.y, b.z);
      tmpObj.rotation.set(0, b.ry, 0);
      tmpObj.scale.set(b.sx, b.sy, b.sz);
      tmpObj.updateMatrix();
      stoneInst.setMatrixAt(i, tmpObj.matrix);
      tmpCol.setHex(b.hex);
      stoneInst.setColorAt(i, tmpCol);
    }
    stoneInst.instanceMatrix.needsUpdate = true;
    if (stoneInst.instanceColor) stoneInst.instanceColor.needsUpdate = true;
    stoneInst.receiveShadow = true;
    group.add(stoneInst);
  }

  if (borderGrassTufts.length > 0) {
    const tuftInst = new THREE.InstancedMesh(rockFootTuftGeo, rockGrassBladeMat, borderGrassTufts.length);
    for (let i = 0; i < borderGrassTufts.length; i++) {
      const t = borderGrassTufts[i];
      tmpObj.position.set(t.x, t.y, t.z);
      tmpObj.rotation.set(0, t.ry, 0);
      tmpObj.scale.setScalar(t.sc);
      tmpObj.updateMatrix();
      tuftInst.setMatrixAt(i, tmpObj.matrix);
    }
    tuftInst.instanceMatrix.needsUpdate = true;
    group.add(tuftInst);
  }

  // 2.2 前景远两翼低矮柔绿春夜野花丛（彻底清除荧光蓝塑料灌木片，避让石丛零穿模，严格让出中央通道！）
  const fgFoliageSpecs = [
    { x: -6.45, z: fgMinZ + 0.92, variant: 'flowerbed', style: 'oak', w: 1.25, h: 0.38, d: 0.82, layers: 4, color: 0x528b78, seed: 301 },
    { x: -9.35, z: fgMinZ + 1.08, variant: 'flowerbed', style: 'birch', w: 1.42, h: 0.44, d: 0.90, layers: 5, color: 0x609682, seed: 302 },
    { x: -13.1, z: fgMinZ + 0.98, variant: 'flowerbed', style: 'oak', w: 1.48, h: 0.46, d: 0.92, layers: 5, color: 0x4f8474, seed: 304 },
    { x: 6.65, z: fgMinZ + 0.92, variant: 'flowerbed', style: 'oak', w: 1.25, h: 0.38, d: 0.82, layers: 4, color: 0x528b78, seed: 305 },
    { x: 9.55, z: fgMinZ + 1.08, variant: 'flowerbed', style: 'birch', w: 1.42, h: 0.44, d: 0.90, layers: 5, color: 0x609682, seed: 306 },
    { x: 13.3, z: fgMinZ + 0.98, variant: 'flowerbed', style: 'oak', w: 1.48, h: 0.46, d: 0.92, layers: 5, color: 0x4f8474, seed: 308 },
  ];

  for (let i = 0; i < fgFoliageSpecs.length; i++) {
    const f = fgFoliageSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: f.variant,
      style: f.style,
      width: f.w,
      height: f.h,
      depth: f.d,
      layers: isSoftware ? Math.max(3, f.layers - 1) : f.layers,
      color: f.color,
      swayAmp: 0.042,
      seed: f.seed,
      withShadow: true,
    });
    cluster.position.set(f.x, -0.02, f.z);
    group.add(cluster);
    foliageAnimators.push(cluster);
  }

  // 2.3 轻盈退后的画角斜探春松细枝（P1-5：外推并提亮，绝不压迫左上标题卡与右上风车/天气 HUD！）
  function addPineOverhangCorner({ rootX, rootY, rootZ, dirSign, reach, seedBase }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.28, 0.16),
      new THREE.Vector3(dirSign * reach * 0.42, 0.06, 0.02),
      new THREE.Vector3(dirSign * reach * 0.78, -0.14, -0.10),
      new THREE.Vector3(dirSign * reach, -0.26, -0.18),
    ]);
    const mainBough = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 10, 0.052, 6, false)),
      pineBarkMat
    );
    pivot.add(mainBough);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.36, 0.04, 0.0),
      new THREE.Vector3(dirSign * reach * 0.68, -0.28, -0.18),
      new THREE.Vector3(dirSign * reach * 0.88, -0.42, -0.26),
    ]);
    const subBough = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 8, 0.030, 5, false)),
      pineBarkMat
    );
    pivot.add(subBough);

    // 轻透青银嫩松针簇（体量收束轻盈，画角点睛不压景）
    const pineCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 1.78,
      height: 1.02,
      depth: 1.05,
      layers: isSoftware ? 4 : 5,
      color: 0x8ebcb4,
      swayAmp: 0.045,
      seed: seedBase + 1,
      withShadow: false,
    });
    pineCanopy.position.set(dirSign * reach * 0.72, -0.10, -0.10);
    pivot.add(pineCanopy);
    foliageAnimators.push(pineCanopy);

    // 纤细垂落藤丝（短巧轻柔）
    const softVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.88,
      height: 1.05,
      depth: 0.32,
      layers: isSoftware ? 3 : 4,
      color: 0x7cb8a4,
      swayAmp: 0.055,
      seed: seedBase + 3,
      withShadow: false,
    });
    softVine.position.set(dirSign * reach * 0.82, -0.14, -0.16);
    pivot.add(softVine);
    foliageAnimators.push(softVine);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上与右上极角轻拂细枝（外移至 rootX ±10.45, rootY 7.35, reach 1.90，100% 净空标题卡与风车/HUD）
  addPineOverhangCorner({ rootX: -10.45, rootY: 7.35, rootZ: fgMinZ + 1.85, dirSign: 1, reach: 1.90, seedBase: 411 });
  addPineOverhangCorner({ rootX: 10.45, rootY: 7.35, rootZ: fgMinZ + 1.85, dirSign: -1, reach: 1.90, seedBase: 511 });
  // 漫游东西端延续轻盈框景
  addPineOverhangCorner({ rootX: -20.8, rootY: 7.05, rootZ: fgMinZ + 1.80, dirSign: 1, reach: 1.85, seedBase: 611 });
  addPineOverhangCorner({ rootX: 20.8, rootY: 7.05, rootZ: fgMinZ + 1.80, dirSign: -1, reach: 1.85, seedBase: 711 });

  /* ==========================================================================
   * 【R3】中景精雕石构与北境纹章帷旗
   *   - 彻底移除泡沫塑料哥特拱门（bridgeGothicArch / westStarArch）、平面贴纸风车门套（millDoorArch）
   *     与冗余铅笔雪顶界桩（daisTrimGroup）
   *   - 保留干净石砌桥台 + 桥北低矮苔藓田园石界柱 + 外移 1.5m 防剪影贴边的山脊纹章旗
   * ========================================================================== */

  // 3.1 P0-4：跨溪木拱桥（x = -6.2, z = -5.1）倒角凿面阶梯砌石桥台（废除生硬裸方块盒子，配转角隅石、倒角盖石与岸脚苔岩！）
  const bridgeCapShape = new THREE.Shape();
  bridgeCapShape.moveTo(-1.26, -0.39);
  bridgeCapShape.lineTo(1.26, -0.39);
  bridgeCapShape.lineTo(1.26, 0.39);
  bridgeCapShape.lineTo(-1.26, 0.39);
  bridgeCapShape.closePath();
  const bridgeCapGeo = tracker.geo(new THREE.ExtrudeGeometry(bridgeCapShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  bridgeCapGeo.rotateX(-Math.PI * 0.5);

  const bridgeBlockGeo = tracker.geo((() => {
    const g = new THREE.BoxGeometry(0.64, 0.28, 0.42, 3, 2, 2);
    const gp = g.attributes.position;
    for (let v = 0; v < gp.count; v++) {
      let vx = gp.getX(v), vy = gp.getY(v), vz = gp.getZ(v);
      const soft = Math.max(0, (Math.abs(vx) / 0.32) * (Math.abs(vy) / 0.14) + (Math.abs(vy) / 0.14) * (Math.abs(vz) / 0.21) - 1.25) * 0.08;
      vx *= (1 - soft);
      vy *= (1 - soft);
      vz *= (1 - soft);
      gp.setXYZ(v, vx, vy, vz);
    }
    gp.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })());
  [
    { x: -6.2, y: -0.44, z: -2.56 },
    { x: -6.2, y: -0.44, z: -7.74 },
  ].forEach((bp, bpIdx) => {
    const pg = new THREE.Group();
    pg.name = `bridge_masonry_abutment_${bpIdx}`;
    pg.position.set(bp.x, bp.y, bp.z);
    // 3 层错缝倒角砌石墩体（彻底告别裸 BoxGeometry！）
    for (let row = 0; row < 3; row++) {
      const cols = row === 1 ? 3 : 4;
      for (let c = 0; c < cols; c++) {
        const bx = (c - (cols - 1) * 0.5) * (row === 1 ? 0.74 : 0.58);
        const st = new THREE.Mesh(bridgeBlockGeo, (row + c) % 2 === 0 ? weatheredRockMat : warmBridgeStoneMat);
        st.position.set(bx, -0.22 + row * 0.24, (c % 2 === 0 ? 0.02 : -0.02));
        st.scale.set(row === 1 ? 1.12 : 0.94, 0.92, 1.56);
        st.receiveShadow = true;
        pg.add(st);
      }
    }
    const cap = new THREE.Mesh(bridgeCapGeo, warmBridgeStoneMat);
    cap.position.y = 0.38;
    cap.receiveShadow = true;
    // 桥台两角半埋苔岩与弧弯小草簇自然融地
    [-1.24, 1.24].forEach((mx, sideIdx) => {
      const rock = new THREE.Mesh(sculptedBorderStoneGeo, weatheredRockMat);
      rock.position.set(mx, 0.12, 0.16);
      rock.scale.set(0.68, 0.52, 0.62);
      rock.rotation.y = sideIdx * 1.9 + bpIdx;
      const tuft = new THREE.Mesh(rockFootTuftGeo, rockGrassBladeMat);
      tuft.position.set(mx * 0.94, 0.36, 0.24);
      tuft.scale.setScalar(1.22);
      pg.add(rock, tuft);
    });
    pg.add(cap);
    group.add(pg);
  });

  // 3.3 风动北境蓝银纹章帷旗（风车左右翼外移 >= 1.5m 彻底消除剪影切线贴边，深暖青石旗座沉稳自然！）
  const bannerPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.046, 2.78, 8));
  const bannerBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.13, 0.18, 0.22, 8));
  const bannerTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.078, 0));
  const bannerCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.050, 0.068, 8));
  const bannerBracketGeo = tracker.geo(new THREE.BoxGeometry(0.052, 0.040, 0.122));
  const bannerSaddleGeo = tracker.geo(new THREE.TorusGeometry(0.035, 0.009, 6, 12));

  const bannerSpecs = [
    // 山脊风车石坡台左右翼蓝银纹章旗（外移至 x = 5.95 / 14.05，与风车扇叶零剪影相切！）
    { x: 5.95, y: sampleHillHeight(5.95, -12.35) - 0.14, z: -12.35, ry: -0.18, w: 0.66, h: 1.72, p: '#1658eb', a: '#e8c776', emblem: 'crystal' },
    { x: 14.05, y: sampleHillHeight(14.05, -12.75) - 0.14, z: -12.75, ry: -0.30, w: 0.66, h: 1.72, p: '#1e40af', a: '#e8c776', emblem: 'crest' },
    // 跨溪木桥北岸西侧坡缘迎风旗（远离界柱与北岸提灯）
    { x: -9.05, y: sampleHillHeight(-9.05, -8.12) - 0.14, z: -8.12, ry: 0.16, w: 0.58, h: 1.56, p: '#1658eb', a: '#bae6fd', emblem: 'crystal' },
    // 东侧北风堡方向古路牌旁迎风旗（坐落坡缘 z = -2.25，绝不挡行道）
    { x: 17.55, y: 0, z: -2.25, ry: -0.26, w: 0.58, h: 1.56, p: '#1d4ed8', a: '#fde68a', emblem: 'fleur' },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(bs.x, bs.y, bs.z);
    pg.rotation.y = bs.ry;

    const pole = new THREE.Mesh(bannerPoleGeo, ironMat);
    pole.position.y = 1.38;
    const base = new THREE.Mesh(bannerBaseGeo, warmBridgeStoneMat);
    base.position.y = 0.11;
    const tip = new THREE.Mesh(bannerTipGeo, goldMat);
    tip.position.y = 2.83;
    // 锻铁抱箍 + 水平挑杆 + 横杆托环：将旗杆（z=0）与旗顶横杆（y=2.61, z=0.10）刚性锚接（零浮空）
    const collar = new THREE.Mesh(bannerCollarGeo, ironMat);
    collar.position.set(0, 2.61, 0);
    const bracket = new THREE.Mesh(bannerBracketGeo, ironMat);
    bracket.position.set(0, 2.61, 0.048);
    const saddle = new THREE.Mesh(bannerSaddleGeo, goldMat);
    saddle.rotation.y = Math.PI * 0.5;
    saddle.position.set(0, 2.61, 0.10);
    pg.add(pole, base, tip, collar, bracket, saddle);

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(0, 2.58, 0.10);
    pg.add(banner);
    group.add(pg);
    bannerAnimators.push({
      banner,
      phase: i * 1.95 + 0.4,
      speedMult: 0.86 + (i % 3) * 0.14,
      ampMult: 0.88 + ((i + 1) % 3) * 0.12,
    });
  }

  /* ==========================================================================
   * 【R4】地坪星河融雪水镜扎根（4 处高反光有机积水镜面 + 全面接触阴影去悬浮）
   * ========================================================================== */

  // 4.1 4 处雨天湿态 2D FBM 星光镜洼（默认晴夜严格 visible = false 彻底杜绝油斑，仅雨天 rainIntensity >= 0.05 淡入！）
  const puddleSpecs = [
    // 中央星河水镜（避让前移后的野营矮茶桌与篝火区）
    { x: -1.45, z: -1.85, rx: 1.12, rz: 0.52, col: 0x2c6399, baseOp: 0.58, seed: 19 },
    // 东溪岸极光水镜
    { x: 14.35, z: -1.62, rx: 1.18, rz: 0.54, col: 0x326fa6, baseOp: 0.56, seed: 31 },
    // 西草甸星露水洼
    { x: -10.15, z: 1.52, rx: 1.30, rz: 0.66, col: 0x34629c, baseOp: 0.54, seed: 47 },
    // 东草甸星露水洼
    { x: 9.15, z: 1.56, rx: 1.36, rz: 0.68, col: 0x2d6996, baseOp: 0.56, seed: 61 },
  ];

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = createStarlightMirrorPuddle(THREE, tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: 0,
      seed: ps.seed,
      y: 0.022,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.visible = false;
    if (puddle.uniforms && puddle.uniforms.uOpacity) {
      puddle.uniforms.uOpacity.value = 0;
    }
    group.add(puddle);

    puddleEntries.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOp: ps.baseOp,
      phase: i * 1.6,
      lastStepRipple: -10,
    });
  }

  // 4.2 原场景既有全部立柱、石灯、长椅、石台、绞盘、木篱笆与路牌的接地接触阴影
  function addShadow(x, y, z, w, d, opacity, shape = 'oval', rotY = 0) {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0b1526,
    });
    sh.position.set(x, y, z);
    if (rotY) sh.rotation.y = rotY;
    group.add(sh);
  }

  const gY = 0.011;
  // 4 盏南岸欧式锻铁石灰岩提灯柱（与 glow_sheep_hill.js 同步）
  [[-18.4, 0.85], [-8.05, -2.28], [-4.35, -2.28], [15.75, -2.25]].forEach(([lx, lz]) => {
    addShadow(lx, gY, lz, 1.18, 1.18, 0.40, 'oval');
  });
  // 西岸观星雕刻石长椅（与长椅 rotY=0.18 精确对齐柔和外圈 AO）& 东坡风铃木标桩 & 霁馆竹灯标桩 & 北风堡路牌
  addShadow(-9.85, gY, -1.92, 2.85, 1.48, 0.28, 'oval', 0.18);
  addShadow(13.45, gY, -2.30, 0.96, 0.96, 0.38, 'oval');
  addShadow(-16.1, gY, -2.55, 0.92, 0.92, 0.38, 'oval');
  addShadow(18.1, gY, -1.4, 1.05, 1.05, 0.38, 'oval');
  addShadow(17.55, gY, -2.25, 0.92, 0.92, 0.38, 'oval');
  // 牧笛木桩 & 迎风圆石台 & 风车绞盘 & 发光鹅卵石堆
  addShadow(-3.2, gY, 0.4, 1.15, 1.15, 0.40, 'oval');
  addShadow(5.5, gY, -0.6, 4.25, 4.25, 0.44, 'oval');
  addShadow(11.2, gY, -1.4, 1.55, 1.35, 0.42, 'rect');
  addShadow(-8.2, gY, -1.4, 1.18, 1.05, 0.38, 'oval');
  // 溪岸两段乡村木篱笆条状接触阴影（与裁剪后东段栅栏精确对齐）
  addShadow(-0.3, gY, -2.62, 5.4, 0.65, 0.34, 'rect');
  addShadow(9.78, gY, -2.62, 3.6, 0.65, 0.34, 'rect');

  /* ==========================================================================
   * 【R7】中近景漫山萤尾与星溪光尘（收细尺寸至 8.5-9.5，彻底告别肥皂泡！）
   * ========================================================================== */
  const dustConfigs = [
    // 星尘浅溪上方细腻暖青/香槟金微尘
    {
      x: 0.0, y: 2.35, z: -4.6, rz: -0.10,
      opts: { count: isSoftware ? 42 : 68, width: 16.0, height: 4.4, depth: 4.2, colors: [0xd9f99d, 0xfef08a, 0x7dd3fc, 0xe0f2fe], size: 9.5, opacity: 0.46, speed: 0.28, seed: 801 },
    },
    // 迎风圆石台与东草坡轻盈微尘
    {
      x: 5.5, y: 2.85, z: -1.1, rz: 0.14,
      opts: { count: isSoftware ? 32 : 52, width: 6.4, height: 4.8, depth: 3.8, colors: [0x7dd3fc, 0xe0f2fe, 0xfef08a, 0xa7f3d0], size: 8.5, opacity: 0.42, speed: 0.32, seed: 802 },
    },
    // 跨溪木桥与西草坡萤尾星尘
    {
      x: -6.2, y: 2.45, z: -2.9, rz: -0.14,
      opts: { count: isSoftware ? 32 : 52, width: 7.2, height: 4.4, depth: 4.0, colors: [0xd9f99d, 0xbae6fd, 0xfde68a, 0xc7d2fe], size: 9.0, opacity: 0.42, speed: 0.26, seed: 803 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【动态更新循环】update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor ?? 1.0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景风动春草簇、藤丝与画角斜探细枝柔和摇曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.026;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.1 + wind * 1.35) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.82 + bs.seed) * boughAmp * 0.42;
    }

    // 2. 低矮成簇野花丛随风轻摆与柔和微光呼吸（绝不过曝发白）
    const flowerSway = 0.045 + wind * 0.095;
    const flowerGlow = 0.22 + dusk * 0.06 + night * 0.12;
    for (let i = 0; i < refinedFlowers.length; i++) {
      const rf = refinedFlowers[i];
      rf.group.rotation.z = Math.sin(elapsed * (2.0 + wind * 2.4) + rf.phase + rf.baseX * 0.22) * flowerSway;
    }
    if (refinedFlowers.petalMats) {
      for (let i = 0; i < refinedFlowers.petalMats.length; i++) {
        const pulse = 0.92 + 0.08 * Math.sin(elapsed * 2.4 + i * 1.4);
        refinedFlowers.petalMats[i].emissiveIntensity = THREE.MathUtils.clamp(flowerGlow * pulse, 0.20, 0.36);
        refinedFlowers.spriteMats[i].opacity = Math.min(0.14, (0.06 + night * 0.06 + dusk * 0.02) * pulse);
      }
    }

    // 4. 北境蓝银纹章帷旗迎风舒展（独立相位、风速与褶幅，避免同步复制感）
    const bannerStrength = 0.48 + wind * 1.55;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed * (ba.speedMult || 1.0) + ba.phase, bannerStrength * (ba.ampMult || 1.0));
    }

    // 5. 4 处 2D FBM 星光镜洼天气门控：晴夜（rainIntensity < 0.05）严格 visible = false，仅雨天平滑淡入并联动踏水涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    const weatherStr = String(safeEnv.weather || '').toLowerCase();
    const isWet = weatherStr !== 'clear' && rain >= 0.05;
    const wetBlend = isWet ? Math.min(1, (rain - 0.04) / 0.46) : 0;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = isWet;
      if (!isWet) {
        if (pe.puddle.uniforms && pe.puddle.uniforms.uOpacity) {
          pe.puddle.uniforms.uOpacity.value = 0;
        } else if (pe.puddle.material) {
          pe.puddle.material.opacity = 0;
        }
        continue;
      }
      pe.puddle.update(elapsed, safeEnv);
      const targetOp = Math.min(0.62, pe.baseOp * (0.82 + rain * 0.28 + night * 0.14) * wetBlend);
      if (pe.puddle.uniforms && pe.puddle.uniforms.uOpacity) {
        pe.puddle.uniforms.uOpacity.value = targetOp;
      } else if (pe.puddle.material) {
        pe.puddle.material.opacity = targetOp;
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 6. 中近景星辉光尘与哥特石拱更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    for (let i = 0; i < archAnimators.length; i++) {
      archAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < replacedPlaceholders.length; i++) {
      try {
        replacedPlaceholders[i].obj.visible = replacedPlaceholders[i].prevVisible;
      } catch (_) {}
    }
    replacedPlaceholders.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    archAnimators.length = 0;
    refinedFlowers.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
