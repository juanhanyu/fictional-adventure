/**
 * js/world3d/layers/capital_belltower/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 王都 · 旧钟楼与雨夜暗巷（capital_belltower）— 前景框景、中景立面精修、暗镜湿洼与柔和气灯雾晕层
 *
 * 严格遵循零 import、零新增 PointLight、不遮挡步行区与主角/旧钟楼/书报亭视线、全量 tracker 释放铁律：
 *   1. 清剿低模绿球：精确特征可逆隐藏原场景残留扁平 Icosahedron 藤球，原位换装暗湿常春藤垂蔓，dispose() 完整还原；
 *   2. 东西街口哥特雨拱收边（严避主画面中央旧书报亭与旧钟楼，接入 ashlar_limestone PBR，杜绝黑拱切招牌）；
 *   3. 统一微风斜落细雨丝（THREE.LineSegments 渐变银蓝细丝，严格对齐主场景 14°–16.5° 左下斜落，零垂直粗白棒）；
 *   4. 中景立面精修：对齐最新建筑布局的 ashlar_limestone 扶壁石肋、滴水檐与深靛暗金旗帘（零前庭悬空构件）；
 *   5. 6 处暗调高光湿青石微凹积水反射斑（y = 0.012，模拟 roughness 0.08 深色湿洼镜面与羽化边缘，零牙膏椭圆/干砖橙环）；
 *   6. 6 盏瓦斯路灯超柔和指数衰减体积雾晕光瀑 Shader（彻底清除 ConeGeometry 硬边光锥）+ 5 处雨雾微尘。
 */

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function cloneTexLocal(THREE, tracker, srcTex, rx = 1, ry = 1, srgb = true) {
  if (!srcTex || typeof srcTex.clone !== 'function') return null;
  const t = srcTex.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (srgb && 'SRGBColorSpace' in THREE) {
    t.colorSpace = THREE.SRGBColorSpace;
  } else if (!srgb && 'NoColorSpace' in THREE) {
    t.colorSpace = THREE.NoColorSpace;
  }
  t.needsUpdate = true;
  return tracker.tex(t);
}

/**
 * 超柔和指数衰减煤气灯体积雾晕光瀑（屏幕对齐柔边 Billboard Shader，零 ConeGeometry 硬边轮廓！）
 */
function createSoftGasLampPlume(THREE, tracker, {
  width = 3.2,
  height = 3.6,
  color = 0xffc66e,
  coreColor = 0xfff0c8,
  opacity = 0.22,
} = {}) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, 1, 1));
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uOpacity: { value: opacity },
      uMist: { value: 0.45 },
      uTime: { value: 0 },
      uSeed: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mvCenter.xy += position.xy;
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uCoreColor;
      uniform float uOpacity;
      uniform float uMist;
      uniform float uTime;
      uniform float uSeed;
      varying vec2 vUv;

      void main() {
        // 灯泡位于 vUv = (0.5, 0.80)，向下自然发散为雨雾柔晕，绝无硬直斜边！
        float dx = (vUv.x - 0.5) * 2.0;
        float dyBulb = (vUv.y - 0.80) * 2.2;

        // 1. 灯芯周围紧凑暖白柔光核
        float coreHalo = exp(-(dx * dx * 5.6 + dyBulb * dyBulb * 6.4)) * 0.92;
        float midHalo = exp(-(dx * dx * 2.2 + dyBulb * dyBulb * 2.6)) * 0.46;

        // 2. 向下柔和散射的雨雾指数光瀑（宽度随高度缓慢羽化，边缘严格归零）
        float tDown = clamp((0.80 - vUv.y) / 0.80, 0.0, 1.0);
        float spread = mix(0.24, 0.58, pow(tDown, 0.72));
        float horizGauss = exp(-pow(dx / spread, 2.0) * 2.9);
        float vertExp = exp(-tDown * (2.55 - uMist * 0.55))
          * smoothstep(0.0, 0.24, vUv.y)
          * smoothstep(1.0, 0.84, vUv.y);
        float mistPlume = horizGauss * vertExp * (0.42 + uMist * 0.36);

        // 3. 四周绝对安全羽化（彻底杜绝任何矩形或三角轮廓线）
        float edgeSafety = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x)
          * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.88, vUv.y);

        float shimmer = 0.94 + 0.06 * sin(uTime * 3.4 + uSeed + vUv.y * 4.5);
        float energy = (coreHalo + midHalo + mistPlume) * edgeSafety * shimmer;
        float alpha = clamp(energy * uOpacity, 0.0, 0.48);
        if (alpha < 0.003) discard;

        vec3 col = mix(uColor, uCoreColor, clamp(coreHalo * 0.82, 0.0, 0.88));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return { mesh, mat };
}

/**
 * 暗调高光湿青石微凹积水反射斑（y = 0.012，模拟 roughness 0.08 暗水面与羽化边缘，零牙膏白斑！）
 */
function createDarkGlossWetPatch(THREE, tracker, {
  radiusX = 1.5,
  radiusZ = 0.78,
  lampColor = 0xffbe5c,
  seed = 1.0,
  baseOpacity = 0.44,
} = {}) {
  const geo = tracker.geo(new THREE.PlaneGeometry(radiusX * 2.2, radiusZ * 2.2, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uRain: { value: 0.52 },
      uNight: { value: 1.0 },
      uDusk: { value: 0.0 },
      uLightning: { value: 0.0 },
      uSeed: { value: seed },
      uLampColor: { value: new THREE.Color(lampColor) },
      uOpacity: { value: baseOpacity },
      uStepCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uStepTime: { value: -20.0 },
    },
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
      uniform float uRain;
      uniform float uNight;
      uniform float uDusk;
      uniform float uLightning;
      uniform float uSeed;
      uniform vec3 uLampColor;
      uniform float uOpacity;
      uniform vec2 uStepCenter;
      uniform float uStepTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float ang = atan(p.y, p.x);
        // 有机低洼积水边界（柔边多谐波扰动，绝非几何椭圆或灰白贴片！）
        float rMod = 0.78
          + 0.11 * sin(ang * 2.0 + uSeed * 1.3)
          + 0.07 * cos(ang * 3.0 - uSeed * 2.1)
          + 0.04 * sin(ang * 5.0 + uSeed * 0.7);
        float d = length(p) / rMod;
        float outerMask = 1.0 - smoothstep(0.32, 0.98, d);
        if (outerMask <= 0.004) discard;
        float innerCore = 1.0 - smoothstep(0.18, 0.72, d);

        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = 0.18 + 0.82 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.6);

        // 1. 深邃浸湿暗石镜底（模拟 roughness 0.08 真实积水吸光，绝不发乳白/青白！）
        vec3 darkMirror = mix(vec3(0.028, 0.042, 0.075), vec3(0.012, 0.022, 0.046), clamp(uNight, 0.0, 1.0));

        // 2. 克制冷蓝夜空掠射 + 纵向微扰暖灯丝倒影（仅限积水核心内）
        float waveX = sin(vWorldPos.z * 7.5 + uTime * 2.3 + uSeed) * 0.055 * (0.4 + uRain * 0.7);
        float colBand = exp(-pow((p.x + waveX) * 2.8, 2.0)) * exp(-p.y * p.y * 1.4);
        float shimmer = 0.74 + 0.26 * sin(vWorldPos.z * 14.0 - uTime * 3.2 + p.x * 5.0);
        float nightWeight = clamp(0.34 + uDusk * 0.62 + uNight * 0.88, 0.25, 1.15);

        vec3 skyGlint = vec3(0.06, 0.11, 0.22) * fresnel * innerCore * (0.65 + uLightning * 1.2);
        vec3 lampSheen = uLampColor * colBand * shimmer * innerCore * fresnel * nightWeight * 0.30;

        // 3. 严格限定在积水核心内部的细微雨滴涟漪（绝不溢出到干石板上！）
        float ripple = 0.0;
        if (uRain > 0.08 && innerCore > 0.05) {
          vec2 cellUv = vWorldPos.xz * 1.75;
          vec2 cid = floor(cellUv);
          vec2 f = fract(cellUv) - 0.5;
          float h = hash21(cid + uSeed);
          if (h > 0.52) {
            float ph = fract(uTime * (0.90 + uRain * 0.45) + h * 6.283);
            float r = length(f);
            ripple = smoothstep(0.022, 0.0, abs(r - ph * 0.34)) * pow(1.0 - ph, 1.8) * uRain * innerCore * 0.18;
          }
        }

        // 主角踏水微涟漪
        float dtStep = uTime - uStepTime;
        if (dtStep >= 0.0 && dtStep < 1.6 && innerCore > 0.04) {
          float sDist = length(vUv - uStepCenter);
          float sRing = smoothstep(0.030, 0.0, abs(sDist - dtStep * 0.26)) * (1.0 - dtStep / 1.6);
          ripple += sRing * innerCore * 0.28;
        }

        vec3 rippleTint = mix(vec3(0.42, 0.62, 0.86), uLampColor, 0.32) * ripple;
        vec3 col = darkMirror + skyGlint + lampSheen + rippleTint;
        float alpha = clamp(outerMask * uOpacity * (0.76 + uRain * 0.24), 0.0, 0.62);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  return { mesh, mat };
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'capital_belltower_near_layer';

  const rng = makeSeededRng(20261206);
  const walkBounds = (meta && meta.walkBounds) || { minX: -20, maxX: 20, minZ: -2.4, maxZ: 2.6 };
  const fgEdgeZ = walkBounds.maxZ + 2.35; // 4.95（仅用于东西远端街口收边，彻底避让主画面）

  // 接入真实 ashlar_limestone PBR 贴图与锻铁 PBR 贴图（严格克隆独立 repeat，绝不污染共享缓存）
  const ashlarPbr = worldTex && typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('ashlar') : null;
  const ashlarDiffuse = cloneTexLocal(THREE, tracker, worldTex && typeof worldTex.stoneWall === 'function' ? worldTex.stoneWall('dark') : null, 1.4, 2.8, true);
  const ashlarNormal = cloneTexLocal(THREE, tracker, (ashlarPbr && ashlarPbr.normalMap) || (worldTex && worldTex.normals && worldTex.normals.ashlar), 1.4, 2.8, false);
  const ashlarRough = cloneTexLocal(THREE, tracker, (ashlarPbr && ashlarPbr.roughnessMap) || (worldTex && worldTex.roughness && worldTex.roughness.ashlar), 1.4, 2.8, false);
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const wetBluestoneParams = {
    color: 0x62728b,
    map: ashlarDiffuse,
    roughnessMap: ashlarRough,
    roughness: 0.48,
    metalness: 0.08,
  };
  if (ashlarNormal) {
    wetBluestoneParams.normalMap = ashlarNormal;
    wetBluestoneParams.normalScale = new THREE.Vector2(0.76, 0.76);
  } else if (bumpAshlar) {
    wetBluestoneParams.bumpMap = bumpAshlar;
    wetBluestoneParams.bumpScale = 0.030;
  }
  const wetBluestoneMat = tracker.mat(new THREE.MeshStandardMaterial(wetBluestoneParams));

  const darkTrimStoneParams = {
    color: 0x6b7c96,
    map: ashlarDiffuse,
    roughnessMap: ashlarRough,
    roughness: 0.44,
    metalness: 0.10,
  };
  if (ashlarNormal) {
    darkTrimStoneParams.normalMap = ashlarNormal;
    darkTrimStoneParams.normalScale = new THREE.Vector2(0.68, 0.68);
  } else if (bumpAshlar) {
    darkTrimStoneParams.bumpMap = bumpAshlar;
    darkTrimStoneParams.bumpScale = 0.024;
  }
  const darkTrimStoneMat = tracker.mat(new THREE.MeshStandardMaterial(darkTrimStoneParams));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a212e,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.34,
    metalness: 0.86,
  }));

  const tarnishedBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc29e52,
    roughness: 0.32,
    metalness: 0.84,
  }));

  // 需随雨势动态调节雨水包浆粗糙度的石材列表
  const wetStoneEntries = [
    { mat: wetBluestoneMat, dryRough: 0.72, wetRough: 0.34 },
    { mat: darkTrimStoneMat, dryRough: 0.68, wetRough: 0.32 },
  ];

  const foliageAnimators = [];
  const bannerAnimators = [];
  const wetPatchEntries = [];
  const dustAnimators = [];
  const lampPlumeEntries = [];

  /* ==========================================================================
   * 【零】可逆掩隐原场景可能残留的低模 Icosahedron 绿球藤蔓，原位替换为精细暗湿常春藤垂蔓
   *       严格贴合现行建筑实体墙面（1/2 号宅、过街拱楼、守钟人低墙、x=5.5 旧钟楼、4/5 号宅），
   *       绝对不在旧钟楼前庭上空悬空漂浮！
   * ========================================================================== */
  const maskedLowPolyIvy = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isInstancedMesh &&
        obj.geometry &&
        obj.geometry.type === 'IcosahedronGeometry' &&
        obj.material &&
        obj.material.color &&
        typeof obj.material.color.getHex === 'function' &&
        obj.material.color.getHex() === 0x163829
      ) {
        maskedLowPolyIvy.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  const wallIvyConfigs = [
    // 1 号与 2 号老宅实墙边角
    { x: -13.90, y: 5.85, z: -3.72, w: 1.35, h: 2.80, d: 0.32, layers: 5, seed: 301 },
    { x: -6.95,  y: 5.45, z: -3.72, w: 1.38, h: 2.75, d: 0.32, layers: 5, seed: 302 },
    // 3 号跨街过街楼上檐左右角（避开招牌与窗洞）
    { x: -4.85,  y: 8.35, z: -3.44, w: 1.10, h: 2.10, d: 0.30, layers: 5, seed: 303 },
    { x: 0.85,   y: 8.35, z: -3.44, w: 1.10, h: 2.10, d: 0.30, layers: 5, seed: 304 },
    // 守钟人矮附墙（高 2.75m）顶缘低垂青藤，零遮挡旧钟楼
    { x: 1.98,   y: 1.92, z: -3.34, w: 1.05, h: 1.35, d: 0.28, layers: 4, seed: 305 },
    // 真实 3D 旧钟楼（x = 5.5, z = -11.2）底层左右扶壁青藤
    { x: 3.48,   y: 3.10, z: -9.02, w: 1.15, h: 2.55, d: 0.32, layers: 5, seed: 306 },
    { x: 7.52,   y: 3.10, z: -9.02, w: 1.15, h: 2.55, d: 0.32, layers: 5, seed: 307 },
    // 4 号与 5 号老宅实墙（x = 11.4, 16.8）
    { x: 9.48,   y: 5.80, z: -3.82, w: 1.32, h: 2.85, d: 0.32, layers: 5, seed: 308 },
    { x: 13.45,  y: 5.55, z: -3.66, w: 1.38, h: 2.70, d: 0.32, layers: 5, seed: 309 },
  ];
  for (let i = 0; i < wallIvyConfigs.length; i++) {
    const ic = wallIvyConfigs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: ic.w,
      height: ic.h,
      depth: ic.d,
      layers: ic.layers,
      color: 0x628c74,
      swayAmp: 0.034,
      seed: ic.seed,
      withShadow: false,
    });
    vine.position.set(ic.x, ic.y, ic.z);
    group.add(vine);
    foliageAnimators.push(vine);
  }

  /* ==========================================================================
   * 【一】东西远端街口哥特雨拱收边（仅置 x = ±19.2，彻底移除此前切割旧书报亭招牌的 x = ±6.85 前景黑拱！）
   *       且接入 ashlar_limestone PBR 石材与冷月蓝微润，永不发黑死板
   * ========================================================================== */
  function addOuterEntranceArchWing({ x, z, rotY, seedBase }) {
    const innerSign = x < 0 ? 1 : -1;
    const wing = new THREE.Group();
    wing.position.set(x, -0.08, z);
    wing.rotation.y = rotY;

    const arch = H.createExtrudedGothicArch(tracker, {
      width: 2.0,
      height: 5.8,
      frameWidth: 0.34,
      depth: 0.44,
      springRatio: 0.60,
      color: 0x63748e,
      accentColor: 0xc29e52,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    if (arch.stoneMat) {
      if (ashlarDiffuse) arch.stoneMat.map = ashlarDiffuse;
      if (ashlarNormal) {
        arch.stoneMat.normalMap = ashlarNormal;
        arch.stoneMat.normalScale = new THREE.Vector2(0.72, 0.72);
      }
      if (ashlarRough) arch.stoneMat.roughnessMap = ashlarRough;
      arch.stoneMat.emissive = new THREE.Color(0x14223a);
      arch.stoneMat.emissiveIntensity = 0.22;
      arch.stoneMat.needsUpdate = true;
      wetStoneEntries.push({ mat: arch.stoneMat, dryRough: 0.70, wetRough: 0.32 });
    }
    wing.add(arch);

    const plinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.05, 0.52, 0.84)),
      wetBluestoneMat
    );
    plinth.position.set(0, -0.16, 0);
    plinth.receiveShadow = true;
    wing.add(plinth);

    const eaveLen = 3.55;
    const eaveGroup = new THREE.Group();
    eaveGroup.position.set(innerSign * 0.34, 5.42, -0.16);
    eaveGroup.rotation.z = -innerSign * 0.08;
    const roofSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(eaveLen, 0.10, 0.80)), forgedIronMat);
    roofSlab.rotation.x = 0.26;
    roofSlab.position.set(0, 0.14, 0.06);
    const troughBottom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(eaveLen + 0.10, 0.06, 0.22)), forgedIronMat);
    troughBottom.position.set(0, -0.05, -0.32);
    const brassBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(eaveLen + 0.12, 0.032, 0.048)), tarnishedBrassMat);
    brassBead.position.set(0, 0.04, -0.42);
    eaveGroup.add(roofSlab, troughBottom, brassBead);
    wing.add(eaveGroup);

    const ivyShoulder = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.32,
      height: 2.15,
      depth: 0.38,
      layers: 5,
      color: 0x5c846c,
      swayAmp: 0.048,
      seed: seedBase + 1,
      withShadow: false,
    });
    ivyShoulder.position.set(innerSign * 1.0, 5.15, -0.32);
    wing.add(ivyShoulder);
    foliageAnimators.push(ivyShoulder);

    group.add(wing);
  }

  addOuterEntranceArchWing({ x: -19.2, z: fgEdgeZ, rotY: 0.46, seedBase: 130 });
  addOuterEntranceArchWing({ x: 19.2, z: fgEdgeZ, rotY: -0.46, seedBase: 140 });

  /* ==========================================================================
   * 【二】统一微风倾角（~14°–16.5°）极细半透明银蓝檐下雨丝（THREE.LineSegments 渐变 Shader）
   *       彻底删除原 144 根粗白垂直 CylinderGeometry 棒！与主场景及全局微风方向 100% 统一！
   * ========================================================================== */
  const rainCurtainCount = 96;
  const rainLinePos = new Float32Array(rainCurtainCount * 6);
  const rainLineGrad = new Float32Array(rainCurtainCount * 2);
  const rainThreads = [];

  for (let i = 0; i < rainCurtainCount; i++) {
    // 沿暗巷檐线与中远景均匀分布，绝不贴镜头前制造遮眼白棒
    const rx = -17.5 + (i / rainCurtainCount) * 35.0 + (rng() - 0.5) * 1.2;
    const rz = -3.1 + rng() * 5.6;
    const maxY = 5.4 + rng() * 4.2;
    rainThreads.push({
      x: rx,
      baseX: rx,
      y: rng() * maxY,
      z: rz,
      maxY,
      vy: 8.4 + rng() * 3.8,
      len: 0.56 + rng() * 0.42,
    });
    rainLineGrad[i * 2] = 0.0;     // 尾端柔化归零
    rainLineGrad[i * 2 + 1] = 1.0; // 下端轻盈微亮
  }

  const rainCurtainGeo = tracker.geo(new THREE.BufferGeometry());
  rainCurtainGeo.setAttribute('position', new THREE.BufferAttribute(rainLinePos, 3));
  rainCurtainGeo.setAttribute('aGrad', new THREE.BufferAttribute(rainLineGrad, 1));
  const rainThreadMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xc2dfff) },
      uOpacity: { value: 0.20 },
    },
    vertexShader: /* glsl */ `
      attribute float aGrad;
      varying float vGrad;
      void main() {
        vGrad = aGrad;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vGrad;
      void main() {
        float a = smoothstep(0.0, 0.85, vGrad) * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  }));
  const rainCurtainLines = new THREE.LineSegments(rainCurtainGeo, rainThreadMat);
  rainCurtainLines.frustumCulled = false;
  rainCurtainLines.renderOrder = 6;
  group.add(rainCurtainLines);

  /* ==========================================================================
   * 【三】中景实体墙面精修：对齐现行建筑转角的 ashlar_limestone 石扶壁、滴水檐与旧城区深靛暗金旗帘
   *       （零前庭 x ∈ [1.5, 9.0] 悬空构件，彻底守护旧钟楼清晰视野！）
   * ========================================================================== */
  const pilasterSpecs = [
    { x: -13.55, z: -3.76, h: 9.6,  w: 0.54, d: 0.42 }, // 1/2 号老宅分界墙角
    { x: -6.55,  z: -3.76, h: 10.1, w: 0.56, d: 0.44 }, // 2 号老宅东角
    { x: 9.12,   z: -3.88, h: 9.6,  w: 0.56, d: 0.44 }, // 4 号老宅西角（优雅框定钟楼前庭东缘）
    { x: 13.62,  z: -3.72, h: 9.8,  w: 0.56, d: 0.44 }, // 4/5 号老宅分界墙角
  ];
  const capGeo = tracker.geo(new THREE.ConeGeometry(0.44, 0.72, 4));
  const dripBandGeo = tracker.geo(new THREE.BoxGeometry(1.0, 0.14, 0.22));

  for (let i = 0; i < pilasterSpecs.length; i++) {
    const ps = pilasterSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, ps.z);

    const base = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ps.w + 0.18, 3.2, ps.d + 0.16)),
      wetBluestoneMat
    );
    base.position.y = 1.6;
    base.receiveShadow = true;

    const shaft = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ps.w, ps.h - 3.2, ps.d)),
      darkTrimStoneMat
    );
    shaft.position.y = 3.2 + (ps.h - 3.2) * 0.5;
    shaft.castShadow = true;

    const belt = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ps.w + 0.22, 0.22, ps.d + 0.22)),
      darkTrimStoneMat
    );
    belt.position.y = 3.25;

    const cap = new THREE.Mesh(capGeo, wetBluestoneMat);
    cap.rotation.y = Math.PI * 0.25;
    cap.scale.set(ps.w * 1.08, 1.0, ps.d * 1.08);
    cap.position.y = ps.h + 0.34;

    pg.add(base, shaft, belt, cap);
    group.add(pg);
  }

  // 沿实体老宅底层出挑锻铁斜檐滴水条（移除了悬空前庭段）
  [
    { x: -16.8, z: -3.68, len: 5.8, y: 3.42 },
    { x: 11.4,  z: -3.78, len: 4.2, y: 3.42 },
    { x: 16.8,  z: -3.58, len: 6.2, y: 3.45 },
  ].forEach((eave) => {
    const strip = new THREE.Mesh(dripBandGeo, forgedIronMat);
    strip.position.set(eave.x, eave.y, eave.z);
    strip.scale.set(eave.len, 1, 1);
    strip.rotation.x = 0.24;
    group.add(strip);
  });

  // 悬垂雨湿沉重的王都皇家纹章与圣阿斯拉织锦挂旗（H.createHeraldicBannerMesh：crest_royal_capital 1:1 + banner_asra_grand 2:3，零拉伸零穿石）
  const bannerConfigs = [
    // 3 号过街楼拱洞两侧石墩（王都皇家纹章 1:1，避让拱券与招牌）
    { x: -4.35, y: 4.52, z: -3.32, ry: 0, w: 0.94, h: 0.96, key: 'crest_royal_capital', fringe: true },
    { x: 0.35,  y: 4.52, z: -3.32, ry: 0, w: 0.94, h: 0.96, key: 'crest_royal_capital', fringe: true },
    // 真实 3D 旧钟楼中段扶壁左右圣阿斯拉织锦长旗（紧贴 z = -8.88 扶壁正面零穿模，2:3 黄金比例零拉伸）
    { x: 3.68,  y: 5.72, z: -8.88, ry: 0, w: 0.92, h: 1.38, key: 'banner_asra_grand',   fringe: true },
    { x: 7.32,  y: 5.72, z: -8.88, ry: 0, w: 0.92, h: 1.38, key: 'banner_asra_grand',   fringe: true },
    // 西段 2 号宅角与东段 5 号宅角交替挂旗
    { x: -13.15, y: 6.15, z: -3.66, ry: 0, w: 0.88, h: 1.32, key: 'banner_asra_grand',   fringe: true },
    { x: 19.22,  y: 6.20, z: -3.54, ry: 0, w: 0.92, h: 0.94, key: 'crest_royal_capital', fringe: true },
  ];

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    const b = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bc.key,
          width: bc.w,
          height: bc.h,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.052,
          withRod: true,
          withFringe: bc.fringe,
          withBrackets: true,
          goldColor: 0xc6a75e,
          tint: 0xdce4f4,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bc.w,
          height: bc.h,
          primaryColor: '#18274c',
          accentColor: '#bfa054',
          emblem: 'crest',
          swallowtail: false,
          fringe: bc.fringe,
          withRod: true,
          anchor: 'top',
        });
    if (b.clothMat && b.artTex) {
      b.clothMat.emissiveMap = b.artTex;
      b.clothMat.emissive = new THREE.Color(0xffe4be);
      b.clothMat.emissiveIntensity = 0.10;
    }
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 1.15 });
  }

  /* ==========================================================================
   * 【四】6 处暗调高光湿青石微凹积水反射斑（彻底告别乳白牙膏椭圆，严格齐平 y = 0.012）
   *       + 全员精确对齐新坐标的贴地接触阴影贴花
   * ========================================================================== */
  const wetPatchConfigs = [
    { x: -11.4, z: 0.95,  rx: 1.55, rz: 0.78, lampCol: 0xffbe5c, baseOp: 0.44, seed: 1.3 },
    { x: -2.15, z: -0.58, rx: 1.48, rz: 0.72, lampCol: 0xf4a8c8, baseOp: 0.42, seed: 2.7 },
    { x: 2.45,  z: -0.25, rx: 1.52, rz: 0.76, lampCol: 0xffbe5c, baseOp: 0.44, seed: 4.1 },
    { x: 6.20,  z: 0.35,  rx: 1.58, rz: 0.78, lampCol: 0x8cc8ff, baseOp: 0.42, seed: 5.5 },
    { x: -8.65, z: 1.55,  rx: 1.32, rz: 0.66, lampCol: 0xffbe5c, baseOp: 0.40, seed: 6.9 },
    { x: 15.40, z: 0.25,  rx: 1.45, rz: 0.72, lampCol: 0xffc062, baseOp: 0.42, seed: 8.3 },
  ];

  for (let i = 0; i < wetPatchConfigs.length; i++) {
    const wc = wetPatchConfigs[i];
    const patch = createDarkGlossWetPatch(THREE, tracker, {
      radiusX: wc.rx,
      radiusZ: wc.rz,
      lampColor: wc.lampCol,
      seed: wc.seed,
      baseOpacity: wc.baseOp,
    });
    patch.mesh.position.set(wc.x, 0.012, wc.z);
    group.add(patch.mesh);
    wetPatchEntries.push({
      patch,
      x: wc.x,
      z: wc.z,
      rx: wc.rx,
      rz: wc.rz,
      lastStepRipple: -10,
    });
  }

  // 全员深沉接触阴影贴花（精确对齐现行建筑、旧钟楼、6 盏路灯与黑猫青石墩坐标）
  function addShadow(x, z, w, d, opacity = 0.46, shape = 'oval', y = 0.009) {
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y,
      shape,
      color: 0x060a14,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 北侧实体建筑墙根与旧钟楼台基接触阴影
  addShadow(-16.8, -3.55, 6.8, 1.45, 0.48, 'rect'); // 1 号老宅墙根
  addShadow(-10.0, -3.55, 7.0, 1.45, 0.46, 'rect'); // 2 号老宅墙根
  addShadow(-4.35, -3.32, 2.25, 1.55, 0.50, 'rect'); // 3 号过街楼左墩
  addShadow(0.35,  -3.32, 2.25, 1.55, 0.50, 'rect'); // 3 号过街楼右墩
  addShadow(2.60,  -3.52, 2.65, 1.15, 0.48, 'rect'); // 守钟人附墙根部
  addShadow(6.45,  -3.52, 5.65, 0.85, 0.42, 'rect'); // 前庭矮石墙与栏杆根部
  addShadow(5.50,  -10.9, 5.40, 5.20, 0.54, 'rect'); // 真实 3D 旧钟楼塔基
  addShadow(11.4,  -3.68, 5.00, 1.45, 0.48, 'rect'); // 4 号老宅墙根
  addShadow(16.8,  -3.55, 7.20, 1.50, 0.48, 'rect'); // 5 号老宅墙根

  // 街景固定物件接触阴影：旧书报亭、木长椅、邮筒、防撞柱、铜排水管
  addShadow(-10.8, -2.95, 4.15, 2.05, 0.52, 'rect'); // 暮钟旧书报亭
  addShadow(-7.90, -2.55, 2.30, 1.06, 0.44, 'rect'); // 避雨木长椅
  addShadow(2.18,  -3.26, 0.96, 0.96, 0.46, 'oval'); // 维多利亚暗红铸铁邮筒
  addShadow(-3.78, -3.18, 0.62, 0.62, 0.42, 'oval'); // 过街拱洞左防撞柱
  addShadow(-0.22, -3.18, 0.62, 0.62, 0.42, 'oval'); // 过街拱洞右防撞柱
  addShadow(15.2,  -3.38, 1.15, 0.95, 0.44, 'oval'); // 东侧排水铜管底弯

  // 6 盏现行铁艺瓦斯路灯底座接触阴影（与 scenes/capital_belltower.js 100% 对齐）
  [
    [-18.2, -2.60], [-13.2, -2.60], [-7.8, -2.55],
    [1.85, -2.55],  [10.6, -2.60],  [15.8, -2.55],
  ].forEach(([lx, lz]) => addShadow(lx, lz, 1.08, 1.08, 0.46, 'oval'));

  // 东西两端街口门墩、侧翼前景矮石围栏与黑猫青石墩接触阴影
  addShadow(-19.8, -2.9, 1.48, 1.48, 0.48, 'rect');
  addShadow(-19.8, 2.9,  1.48, 1.48, 0.48, 'rect');
  addShadow(19.7,  -2.6, 1.38, 1.38, 0.48, 'rect');
  addShadow(19.7,  2.6,  1.38, 1.38, 0.48, 'rect');
  [-16.8, -12.6, 12.6, 16.8].forEach((fx) => addShadow(fx, 3.68, 3.65, 0.88, 0.46, 'rect'));
  addShadow(3.65, 2.92, 1.05, 0.92, 0.48, 'rect', 0.009); // 黑猫青石墩座接地阴影
  addShadow(3.65, 2.92, 0.56, 0.56, 0.42, 'oval', 0.258); // 黑猫墩顶贴身阴影

  /* ==========================================================================
   * 【五】6 盏瓦斯路灯超柔和指数衰减雾晕光瀑（彻底取代硬边 ConeGeometry！）+ 5 处雨雾微尘
   * ========================================================================== */
  const gasLampLightSites = [
    { x: -18.2, z: -2.60, h: 4.05 },
    { x: -13.2, z: -2.60, h: 4.25 },
    { x: -7.8,  z: -2.55, h: 4.30 },
    { x: 1.85,  z: -2.55, h: 4.25 },
    { x: 10.6,  z: -2.60, h: 4.30 },
    { x: 15.8,  z: -2.55, h: 4.25 },
  ];
  for (let i = 0; i < gasLampLightSites.length; i++) {
    const ls = gasLampLightSites[i];
    const plume = createSoftGasLampPlume(THREE, tracker, {
      width: 3.1,
      height: 3.5,
      color: 0xffc468,
      coreColor: 0xfff2cc,
      opacity: 0.22,
    });
    plume.mat.uniforms.uSeed.value = i * 1.47;
    // 灯芯对应 vUv.y = 0.80 -> 平面中心低于灯芯 height * 0.30 = 1.05m
    plume.mesh.position.set(ls.x, ls.h - 0.92, ls.z + 0.14);
    group.add(plume.mesh);
    lampPlumeEntries.push({ mat: plume.mat, phase: i * 1.42 });
  }

  // 5 处冷银雨雾 + 暖琥珀气灯光尘（H.createSunbeamDustMotes）
  const dustConfigs = [
    {
      x: -12.4, y: 2.55, z: -1.15, rz: -0.10,
      opts: { count: 56, width: 7.2, height: 4.6, depth: 3.8, colors: [0xffcc70, 0xffe8b0, 0x93c5fd, 0xcbe8ff], size: 17, opacity: 0.56, speed: 0.24, seed: 701 },
    },
    {
      x: -3.2, y: 2.75, z: -0.85, rz: -0.08,
      opts: { count: 68, width: 8.4, height: 5.0, depth: 4.2, colors: [0xcbe8ff, 0x93c5fd, 0xffcc74, 0xf8b4d9], size: 18, opacity: 0.58, speed: 0.26, seed: 702 },
    },
    {
      x: 3.6, y: 2.65, z: -1.05, rz: -0.06,
      opts: { count: 58, width: 7.4, height: 4.8, depth: 3.8, colors: [0xffcc70, 0xffe4a8, 0xbae6fd, 0x93c5fd], size: 17, opacity: 0.54, speed: 0.24, seed: 703 },
    },
    {
      x: 5.5, y: 4.85, z: -7.45, rz: 0.08,
      opts: { count: 72, width: 7.4, height: 6.2, depth: 4.2, colors: [0x93c5fd, 0xcbe8ff, 0x7dd3fc, 0xffe5a8], size: 19, opacity: 0.60, speed: 0.28, seed: 704 },
    },
    {
      x: 15.8, y: 2.75, z: -0.95, rz: 0.08,
      opts: { count: 52, width: 6.6, height: 4.8, depth: 3.6, colors: [0xcbe8ff, 0x93c5fd, 0xffca6e], size: 17, opacity: 0.54, speed: 0.26, seed: 705 },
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
   * 【六】动态更新循环 update(dt, elapsed, env) — 零 GC 分配
   * ========================================================================== */
  const cRainNormal = new THREE.Color(0xc2dfff);
  const cRainFlash = new THREE.Color(0xf0f9ff);
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.10);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.38;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0.42;
    const fog = typeof safeEnv.fogDensity === 'number' ? safeEnv.fogDensity : 0.25;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 湿青石与外口哥特石拱 PBR 雨水包浆粗糙度联动
    const wetMix = Math.min(1, 0.38 + rain * 0.62);
    for (let i = 0; i < wetStoneEntries.length; i++) {
      const ws = wetStoneEntries[i];
      ws.mat.roughness = THREE.MathUtils.lerp(ws.dryRough, ws.wetRough, wetMix);
    }

    // 2. 6 盏瓦斯路灯超柔和指数衰减雾晕光瀑呼吸
    const nightBoost = 0.32 + dusk * 0.66 + night * 1.05 + fog * 0.32;
    for (let i = 0; i < lampPlumeEntries.length; i++) {
      const lp = lampPlumeEntries[i];
      const pulse = 0.92 + 0.08 * Math.sin(elapsed * 2.9 + lp.phase);
      lp.mat.uniforms.uTime.value = elapsed;
      lp.mat.uniforms.uMist.value = Math.min(1.0, 0.32 + fog * 0.65 + rain * 0.20);
      lp.mat.uniforms.uOpacity.value = Math.min(0.30, (0.12 + fog * 0.09 + rain * 0.03) * nightBoost * pulse);
    }

    // 3. 统一微风斜落（14°–16.5°）极细银蓝雨丝更新
    const rainVisible = rain > 0.04;
    rainCurtainLines.visible = rainVisible;
    if (rainVisible) {
      const slantRad = (13.8 + Math.min(1, wind) * 2.8) * (Math.PI / 180);
      const tanSlant = Math.tan(slantRad);
      rainThreadMat.uniforms.uOpacity.value = Math.min(0.28, 0.12 + rain * 0.14 + lightning * 0.08);
      rainThreadMat.uniforms.uColor.value.copy(cRainNormal);
      if (lightning > 0.01) rainThreadMat.uniforms.uColor.value.lerp(cRainFlash, lightning * 0.70);

      const speedMult = 0.85 + rain * 0.45;
      const posArr = rainCurtainGeo.attributes.position.array;
      for (let i = 0; i < rainCurtainCount; i++) {
        const rt = rainThreads[i];
        const dy = rt.vy * speedMult * safeDt;
        rt.y -= dy;
        rt.x -= dy * tanSlant;
        if (rt.y < 0.06) {
          rt.y = rt.maxY;
          rt.x = rt.baseX + ((i * 73) % 19 - 9) * 0.14;
        }
        const dxLen = rt.len * tanSlant;
        const idx = i * 6;
        posArr[idx] = rt.x + dxLen;
        posArr[idx + 1] = rt.y + rt.len;
        posArr[idx + 2] = rt.z;
        posArr[idx + 3] = rt.x;
        posArr[idx + 4] = rt.y;
        posArr[idx + 5] = rt.z;
      }
      rainCurtainGeo.attributes.position.needsUpdate = true;
    }

    // 4. 暗湿常春藤垂蔓与旧城区沉重旗帘随夜风轻摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const heavyBannerStrength = 0.34 + wind * 1.15;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, heavyBannerStrength);
    }

    // 5. 6 处暗调高光湿青石微凹积水反射斑与主角踏水涟漪联动
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < wetPatchEntries.length; i++) {
      const wp = wetPatchEntries[i];
      const u = wp.patch.mat.uniforms;
      u.uTime.value = elapsed;
      u.uRain.value = Math.max(0.20, rain);
      u.uNight.value = night;
      u.uDusk.value = dusk;
      u.uLightning.value = lightning;

      if (playerMoved && (elapsed - wp.lastStepRipple) > 0.42) {
        const lx = (px - wp.x) / (wp.rx * 2.2);
        const lz = (pz - wp.z) / (wp.rz * 2.2);
        if (lx * lx + lz * lz < 0.16) {
          u.uStepCenter.value.set(0.5 + lx, 0.5 - lz);
          u.uStepTime.value = elapsed;
          wp.lastStepRipple = elapsed;
        }
      }
    }

    // 6. 冷银雨雾与暖琥珀气灯光尘更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedLowPolyIvy.length; i++) {
      try {
        maskedLowPolyIvy[i].obj.visible = maskedLowPolyIvy[i].prevVisible;
      } catch (_) {}
    }
    maskedLowPolyIvy.length = 0;
    wetStoneEntries.length = 0;
    foliageAnimators.length = 0;
    bannerAnimators.length = 0;
    wetPatchEntries.length = 0;
    dustAnimators.length = 0;
    lampPlumeEntries.length = 0;
    rainThreads.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
