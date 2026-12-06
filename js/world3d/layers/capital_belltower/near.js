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

function makeSafeCanvasLocal(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 512x512 立体常春藤掌状叶簇 CanvasTexture（深湿墨绿+微润冷月叶缘+清晰叶脉，告别扁平锯齿色块）
 */
function createRichIvyClusterTex(THREE, tracker, variantSeed = 1) {
  const sz = 512;
  const c = makeSafeCanvasLocal(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, sz, sz);
  const rng = makeSeededRng(91003 + variantSeed * 7919);

  // 先绘内部微曲细蔓枝干连接各叶片
  ctx.lineCap = 'round';
  for (let s = 0; s < 4; s++) {
    const sx = 128 + s * 84 + (rng() - 0.5) * 32;
    ctx.strokeStyle = 'rgba(26, 38, 28, 0.88)';
    ctx.lineWidth = 4.5 + rng() * 2.5;
    ctx.beginPath();
    ctx.moveTo(sx, 26 + rng() * 30);
    ctx.bezierCurveTo(
      sx + (rng() - 0.5) * 90, 175,
      sx + (rng() - 0.5) * 95, 330,
      sx + (rng() - 0.5) * 70, 476
    );
    ctx.stroke();
  }

  // 绘制经典 3~5 裂掌状常春藤叶片（外冷月润边 + 深湿叶面 + 淡青叶脉）
  function drawIvyLeaf(cx, cy, radius, angle, toneMix) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.beginPath();
    ctx.moveTo(0, radius * 0.42);
    ctx.bezierCurveTo(-radius * 0.48, radius * 0.48, -radius * 0.92, radius * 0.14, -radius * 0.78, -radius * 0.16);
    ctx.quadraticCurveTo(-radius * 0.42, -radius * 0.10, -radius * 0.46, -radius * 0.58);
    ctx.quadraticCurveTo(-radius * 0.18, -radius * 0.44, 0, -radius * 1.04);
    ctx.quadraticCurveTo(radius * 0.18, -radius * 0.44, radius * 0.46, -radius * 0.58);
    ctx.quadraticCurveTo(radius * 0.42, -radius * 0.10, radius * 0.78, -radius * 0.16);
    ctx.bezierCurveTo(radius * 0.92, radius * 0.14, radius * 0.48, radius * 0.48, 0, radius * 0.42);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, -radius, 0, radius * 0.55);
    if (toneMix < 0.35) {
      grad.addColorStop(0, '#36684f');
      grad.addColorStop(0.55, '#214533');
      grad.addColorStop(1, '#12281d');
    } else if (toneMix < 0.72) {
      grad.addColorStop(0, '#447a61');
      grad.addColorStop(0.50, '#27503b');
      grad.addColorStop(1, '#152e22');
    } else {
      grad.addColorStop(0, '#588c79');
      grad.addColorStop(0.45, '#2d5b45');
      grad.addColorStop(1, '#183427');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // 雨夜微润冷月叶缘轮廓
    ctx.strokeStyle = 'rgba(136, 186, 206, 0.34)';
    ctx.lineWidth = Math.max(1.2, radius * 0.045);
    ctx.stroke();

    // 淡青主脉与侧脉
    ctx.strokeStyle = 'rgba(128, 178, 152, 0.42)';
    ctx.lineWidth = Math.max(1.0, radius * 0.042);
    ctx.beginPath();
    ctx.moveTo(0, radius * 0.36);
    ctx.lineTo(0, -radius * 0.82);
    ctx.moveTo(0, radius * 0.08);
    ctx.lineTo(-radius * 0.56, -radius * 0.14);
    ctx.moveTo(0, radius * 0.08);
    ctx.lineTo(radius * 0.56, -radius * 0.14);
    ctx.moveTo(0, -radius * 0.18);
    ctx.lineTo(-radius * 0.34, -radius * 0.48);
    ctx.moveTo(0, -radius * 0.18);
    ctx.lineTo(radius * 0.34, -radius * 0.48);
    ctx.stroke();

    ctx.restore();
  }

  // 分三层叠画 34 枚自然错落大小叶片，顶部丰茂、底部顺势收尖垂落
  for (let i = 0; i < 34; i++) {
    const tY = rng();
    const spreadX = (1.0 - tY * 0.44) * 188;
    const lx = 256 + (rng() - 0.5) * 2.0 * spreadX;
    const ly = 54 + tY * 408;
    const lr = (30 + rng() * 34) * (1.08 - tY * 0.34);
    const la = (rng() - 0.5) * 1.45 + (lx < 256 ? -0.22 : 0.22);
    drawIvyLeaf(lx, ly, lr, la, rng());
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建带 3D 曲折藤蔓主干 + 多层曲面立体叶簇的写实墙面垂藤（roughness >= 0.85，配合微润冷月边缘）
 */
function createSculptedWallIvyCluster(THREE, tracker, sharedAssets, {
  width = 1.30,
  height = 2.60,
  depth = 0.30,
  seed = 301,
  swayAmp = 0.032,
} = {}) {
  const rng = makeSeededRng(seed * 4871 + 17);
  const root = new THREE.Group();
  root.name = `sculpted_wall_ivy_${seed}`;

  const swayGroup = new THREE.Group();
  root.add(swayGroup);

  // 1. 3~5 条 3D 曲折木质攀援主蔓与侧须（CatmullRomCurve3 + TubeGeometry）
  const vineCount = width > 1.0 ? 4 : 3;
  for (let v = 0; v < vineCount; v++) {
    const fracX = vineCount === 1 ? 0 : ((v / (vineCount - 1)) - 0.5) * width * 0.82;
    const lenRatio = 0.68 + rng() * 0.34;
    const vHeight = height * lenRatio;
    const pts = [];
    const segs = 6;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const px = fracX + Math.sin(t * Math.PI * 2.1 + v * 1.7 + seed) * (0.09 + t * 0.07) + (rng() - 0.5) * 0.04;
      const py = height * 0.48 - t * vHeight;
      const pz = 0.005 + Math.sin(t * Math.PI) * depth * 0.42 + (rng() - 0.5) * 0.02;
      pts.push(new THREE.Vector3(px, py, pz));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = tracker.geo(new THREE.TubeGeometry(curve, 14, 0.015 + rng() * 0.008, 6, false));
    const tubeMesh = new THREE.Mesh(tubeGeo, sharedAssets.stemMat);
    swayGroup.add(tubeMesh);
  }

  // 2. 三层景深错落的 3D 弧形叶簇卡群（背影深层 + 中层主团 + 外缘微润层，立体饱满零锯齿）
  const cardCount = Math.max(14, Math.min(26, Math.round((width * height) * 6.8)));
  for (let i = 0; i < cardCount; i++) {
    const tY = Math.pow(rng(), 0.86); // 上檐密实、向下渐次自然悬垂
    const halfSpanX = width * 0.52 * (1.0 - tY * 0.34);
    const cx = (rng() - 0.5) * 2.0 * halfSpanX;
    const cy = height * 0.44 - tY * height * 0.90;
    const tier = i % 3; // 0: 贴墙深影, 1: 中层主体, 2: 外层微润受光
    const cz = 0.035 + tier * (depth * 0.34) + rng() * 0.05;

    const cardScale = (0.34 + rng() * 0.30) * (1.06 - tY * 0.30) * Math.min(1.15, Math.max(0.72, width * 0.82));
    const mat = tier === 0
      ? sharedAssets.leafMatDeep
      : (tier === 1 ? sharedAssets.leafMatMid : sharedAssets.leafMatRim);
    const card = new THREE.Mesh(sharedAssets.curvedLeafGeo, mat);
    card.position.set(cx, cy, cz);
    card.scale.set(cardScale * (0.90 + rng() * 0.25), cardScale * (0.95 + rng() * 0.35), cardScale);
    card.rotation.set(
      0.16 + rng() * 0.34,
      (rng() - 0.5) * 0.95,
      (rng() - 0.5) * 0.72
    );
    swayGroup.add(card);
  }

  const phase = (seed % 97) * 0.37;
  root.update = function updateIvy(elapsed, env) {
    const w = env && typeof env.windStrength === 'number' ? env.windStrength : 0.38;
    const amp = swayAmp * (0.55 + w * 0.85);
    swayGroup.rotation.z = Math.sin(elapsed * 1.45 + phase) * amp;
    swayGroup.rotation.x = Math.cos(elapsed * 1.12 + phase * 1.3) * amp * 0.45;
  };
  return root;
}

/**
 * 超柔和指数衰减煤气灯体积雾晕光瀑（屏幕对齐柔边 Billboard Shader，零 ConeGeometry 硬边轮廓！）
 */
function createSoftGasLampPlume(THREE, tracker, {
  width = 2.6,
  height = 3.0,
  color = 0xeb9b38,
  coreColor = 0xffd27e,
  opacity = 0.10,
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

        // 1. 灯芯周围紧凑暖琥珀柔光核（严格控能防止叠加触发 Bloom 烧白）
        float coreHalo = exp(-(dx * dx * 6.2 + dyBulb * dyBulb * 7.0)) * 0.42;
        float midHalo = exp(-(dx * dx * 2.2 + dyBulb * dyBulb * 2.6)) * 0.28;

        // 2. 向下柔和散射的雨雾指数光瀑（宽度随高度缓慢羽化，边缘严格归零）
        float tDown = clamp((0.80 - vUv.y) / 0.80, 0.0, 1.0);
        float spread = mix(0.24, 0.56, pow(tDown, 0.72));
        float horizGauss = exp(-pow(dx / spread, 2.0) * 2.9);
        float vertExp = exp(-tDown * (2.60 - uMist * 0.50))
          * smoothstep(0.0, 0.24, vUv.y)
          * smoothstep(1.0, 0.84, vUv.y);
        float mistPlume = horizGauss * vertExp * (0.34 + uMist * 0.26);

        // 3. 四周绝对安全羽化（彻底杜绝任何矩形或三角轮廓线）
        float edgeSafety = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x)
          * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.88, vUv.y);

        float shimmer = 0.94 + 0.06 * sin(uTime * 3.4 + uSeed + vUv.y * 4.5);
        float energy = (coreHalo + midHalo + mistPlume) * edgeSafety * shimmer;
        float alpha = clamp(energy * uOpacity, 0.0, 0.16);
        if (alpha < 0.003) discard;

        vec3 col = mix(uColor, uCoreColor, clamp(coreHalo * 0.65, 0.0, 0.68));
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
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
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
      uPlayerPos: { value: new THREE.Vector2(-1.6, 0.9) },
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
      uniform vec2 uPlayerPos;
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

        vec3 skyGlint = vec3(0.055, 0.10, 0.19) * fresnel * innerCore * (0.65 + uLightning * 1.1);
        vec3 lampSheen = uLampColor * colBand * shimmer * innerCore * fresnel * nightWeight * 0.26;

        // 3. 严格避让主角双靴与默认出生位（-1.6, 0.9）且压低涟漪亮度 < 0.20，绝不出现高亮实心蓝白圈
        float playerDist = length(vWorldPos.xz - uPlayerPos);
        float spawnDist = length(vWorldPos.xz - vec2(-1.6, 0.9));
        float rippleClear = smoothstep(1.05, 1.85, min(playerDist, spawnDist));

        float ripple = 0.0;
        if (uRain > 0.08 && innerCore > 0.05 && rippleClear > 0.01) {
          vec2 cellUv = vWorldPos.xz * 1.75;
          vec2 cid = floor(cellUv);
          vec2 f = fract(cellUv) - 0.5;
          float h = hash21(cid + uSeed);
          if (h > 0.54) {
            float ph = fract(uTime * (0.90 + uRain * 0.45) + h * 6.283);
            float r = length(f);
            ripple = smoothstep(0.020, 0.0, abs(r - ph * 0.34)) * pow(1.0 - ph, 2.0) * uRain * innerCore * 0.10 * rippleClear;
          }
        }

        // 主角踏水微涟漪（仅在离开脚底后柔和外扩且严格压低透明度）
        float dtStep = uTime - uStepTime;
        if (dtStep >= 0.0 && dtStep < 1.6 && innerCore > 0.04) {
          float sDist = length(vUv - uStepCenter);
          float sRing = smoothstep(0.026, 0.0, abs(sDist - dtStep * 0.26)) * (1.0 - dtStep / 1.6);
          ripple += sRing * innerCore * 0.14 * rippleClear;
        }

        vec3 rippleTint = mix(vec3(0.32, 0.48, 0.68), uLampColor, 0.36) * clamp(ripple, 0.0, 0.15);
        vec3 col = darkMirror + skyGlint + lampSheen + rippleTint;
        float alpha = clamp(outerMask * uOpacity * (0.76 + uRain * 0.24), 0.0, 0.58);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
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
  const glowDiscTex = worldTex?.glowDisc?.() || null;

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

  // 共享立体墙面垂藤贴图、3D 弧形叶簇几何体与三层材质（roughness >= 0.85 + 微润冷月边缘）
  const ivyTexA = createRichIvyClusterTex(THREE, tracker, 1);
  const ivyTexB = createRichIvyClusterTex(THREE, tracker, 2);
  const curvedLeafGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0, 3, 3));
  {
    const pos = curvedLeafGeo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const lx = pos.getX(k);
      const ly = pos.getY(k);
      // 柔和拱起立体弧面，彻底摆脱平面贴片硬折感
      const bulge = (0.14 - (lx * lx * 0.24 + ly * ly * 0.16));
      pos.setZ(k, bulge);
    }
    curvedLeafGeo.computeVertexNormals();
  }
  const sharedIvyAssets = {
    curvedLeafGeo,
    stemMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x243326,
      roughness: 0.90,
      metalness: 0.02,
    })),
    leafMatDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b705b,
      map: ivyTexA,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.90,
      metalness: 0.02,
    })),
    leafMatMid: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x628c74,
      map: ivyTexB || ivyTexA,
      alphaTest: 0.34,
      side: THREE.DoubleSide,
      roughness: 0.87,
      metalness: 0.03,
      emissive: new THREE.Color(0x0b1922),
      emissiveIntensity: 0.12,
    })),
    leafMatRim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7aa494,
      map: ivyTexA,
      alphaTest: 0.34,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0.04,
      emissive: new THREE.Color(0x122938),
      emissiveIntensity: 0.16,
    })),
  };

  // 9 处墙面垂藤按每栋老宅窗框与墙角精确净空逐一落于实心窗间墙墩/扶壁正面，零盖窗、零悬边、零浮空！
  const wallIvyConfigs = [
    // 1 号与 2 号老宅实心窗间墙墩（upperBody 前表面精确在 z = -3.84）
    { x: -15.75, y: 6.10, z: -3.84, w: 0.78, h: 2.60, d: 0.28, seed: 301 },
    { x: -8.88,  y: 6.15, z: -3.84, w: 0.84, h: 2.60, d: 0.28, seed: 302 },
    // 3 号跨街过街楼二楼左右外角窄实墙（archUpper 前表面 z = -3.52，收窄至 w=0.56 严避两侧尖拱窗与墙边）
    { x: -4.84,  y: 8.35, z: -3.52, w: 0.56, h: 2.08, d: 0.24, seed: 303 },
    { x: 0.84,   y: 8.35, z: -3.52, w: 0.56, h: 2.08, d: 0.24, seed: 304 },
    // 守钟人矮附墙（annexWall 前表面精确在 z = -3.40）
    { x: 3.36,   y: 2.38, z: -3.40, w: 0.68, h: 0.84, d: 0.22, seed: 305 },
    // 真实 3D 旧钟楼底层左右前扶壁（b1 中心 3.36/7.64、宽 0.68、前表面 z = -8.72，幅宽 0.60 严落扶壁面内）
    { x: 3.36,   y: 3.05, z: -8.72, w: 0.60, h: 2.35, d: 0.24, seed: 306 },
    { x: 7.64,   y: 3.05, z: -8.72, w: 0.60, h: 2.35, d: 0.24, seed: 307 },
    // 4 号宅中轴宽实墙墩（10.28~11.96，z=-3.94）与 5 号宅左中实墙墩（避排水管 15.55 与中窗 16.24，高于阳台，z=-3.74）
    { x: 11.12,  y: 6.05, z: -3.94, w: 0.96, h: 2.65, d: 0.28, seed: 308 },
    { x: 15.88,  y: 6.20, z: -3.74, w: 0.54, h: 2.50, d: 0.24, seed: 309 },
  ];
  for (let i = 0; i < wallIvyConfigs.length; i++) {
    const ic = wallIvyConfigs[i];
    const vine = createSculptedWallIvyCluster(THREE, tracker, sharedIvyAssets, {
      width: ic.w,
      height: ic.h,
      depth: ic.d,
      swayAmp: 0.032,
      seed: ic.seed,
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

    const ivyShoulder = createSculptedWallIvyCluster(THREE, tracker, sharedIvyAssets, {
      width: 1.32,
      height: 2.15,
      depth: 0.34,
      swayAmp: 0.044,
      seed: seedBase + 1,
    });
    // 静态审计 P0 修复：前移 10cm 至局部 z = -0.22 严密紧贴拱肩石面（arch depth=0.44 -> 背面精确在 -0.22）
    ivyShoulder.position.set(innerSign * 1.0, 5.15, -0.22);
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
   * 【三】中景实体墙面精修：1/2/4/5 号老宅均已自带石隅石与双阶扶壁，移除此前与东石门柱/魔药店招/西移书报亭
   *       形成穿模的冗余外挂石壁柱（彻底消除三体石柱与店招穿插），保留滴水檐与王都纹章挂旗！
   * ========================================================================== */
  const pilasterSpecs = [];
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

    pg.add(base, shaft, belt);
    group.add(pg);
  }

  // 沿实体老宅底层出挑锻铁斜檐滴水条（同步 4/5 号老宅修正宽度，严防悬空越界）
  [
    { x: -16.8, z: -3.68, len: 5.8, y: 3.42 },
    { x: 11.12, z: -3.78, len: 3.85, y: 3.42 },
    { x: 16.80, z: -3.58, len: 6.0, y: 3.45 },
  ].forEach((eave) => {
    const strip = new THREE.Mesh(dripBandGeo, forgedIronMat);
    strip.position.set(eave.x, eave.y, eave.z);
    strip.scale.set(eave.len, 1, 1);
    strip.rotation.x = 0.24;
    group.add(strip);
  });

  // 王都钟楼挂旗接 banner_royal_capital（全员净空校核：钟楼双旗下移至 y=5.36 彻底脱离 btBelt2 5.74~6.02 与表盘外圈；
  // 2 号宅挂旗归位左中实墙墩 -11.12 零越墙角；5 号宅挂旗居中二三层无窗腰带 5.50~6.38 零遮窗！）
  const bannerConfigs = [
    // 3 号过街楼拱洞两侧石墩（紧贴前实墙 z = -3.50，支架伸入墙内 7cm 零浮空）
    { x: -4.35, y: 4.52, z: -3.43, ry: 0, w: 0.90, h: 0.92, key: 'crest_royal_capital',  fringe: true },
    { x: 0.35,  y: 4.52, z: -3.43, ry: 0, w: 0.90, h: 0.92, key: 'crest_royal_capital',  fringe: true },
    // 真实 3D 旧钟楼中段正面实墙双旗（顶缘 5.36 距 btBelt2 底 5.74 净空 0.38m，底缘 4.20 高于 btBelt1 3.58）
    { x: 4.32,  y: 5.36, z: -9.25, ry: 0, w: 0.60, h: 1.16, key: 'banner_royal_capital', fringe: true },
    { x: 6.68,  y: 5.36, z: -9.25, ry: 0, w: 0.60, h: 1.16, key: 'banner_royal_capital', fringe: true },
    // 西段 2 号宅宽实墙墩（x=-11.12 零悬边零盖窗）与东段 5 号宅无窗腰带挂旗（y=6.38, h=0.88 -> 5.50~6.38 零遮窗）
    { x: -11.12, y: 6.25, z: -3.76, ry: 0, w: 0.78, h: 1.24, key: 'banner_royal_capital', fringe: true },
    { x: 18.96,  y: 6.38, z: -3.66, ry: 0, w: 0.84, h: 0.88, key: 'crest_royal_capital',  fringe: true },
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
    { x: -11.4, z: 0.95,  rx: 1.55, rz: 0.78, lampCol: 0xefa64a, baseOp: 0.42, seed: 1.3 },
    { x: -2.15, z: -0.58, rx: 1.48, rz: 0.72, lampCol: 0xeba44c, baseOp: 0.40, seed: 2.7 },
    { x: 2.45,  z: -0.25, rx: 1.52, rz: 0.76, lampCol: 0xefa64a, baseOp: 0.42, seed: 4.1 },
    { x: 6.20,  z: 0.35,  rx: 1.58, rz: 0.78, lampCol: 0x7cb8ea, baseOp: 0.40, seed: 5.5 },
    { x: -8.65, z: 1.55,  rx: 1.32, rz: 0.66, lampCol: 0xefa64a, baseOp: 0.38, seed: 6.9 },
    { x: 15.40, z: 0.25,  rx: 1.45, rz: 0.72, lampCol: 0xefa84e, baseOp: 0.40, seed: 8.3 },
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
    patch.mesh.position.set(wc.x, 0.020, wc.z);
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
  addShadow(11.12, -3.68, 4.55, 1.40, 0.48, 'rect'); // 4 号老宅墙根
  addShadow(16.80, -3.55, 6.90, 1.45, 0.48, 'rect'); // 5 号老宅墙根

  // 街景固定物件接触阴影：方案 C 双轮书车(-14.15,-1.72)、贴墙瓦斯闸箱(-15.72,-3.56)、木长椅(-6.10,-2.50)与四只铁脚、邮筒、防撞柱、排水管
  addShadow(-14.15, -1.72, 3.25, 1.75, 0.50, 'rect'); // 方案 C 卷轴双轮书车
  addShadow(-15.72, -3.56, 0.72, 0.56, 0.46, 'rect'); // 贴墙铸铁黄铜瓦斯总闸箱
  addShadow(-6.10,  -2.50, 2.18, 0.96, 0.46, 'rect'); // 避雨木长椅整体底影
  // 木长椅四只锻铁脚精确贴地暗影，杜绝虚浮悬空感
  [[-6.94, -2.74], [-5.26, -2.74], [-6.94, -2.26], [-5.26, -2.26]].forEach(([bx, bz]) => {
    addShadow(bx, bz, 0.34, 0.34, 0.56, 'oval', 0.011);
  });
  addShadow(2.18,   -3.25, 0.62, 0.62, 0.46, 'oval', 0.180); // 维多利亚暗红铸铁邮筒（贴合北路缘顶面 y=0.172）
  addShadow(-3.78,  -3.18, 0.62, 0.62, 0.44, 'oval'); // 过街拱洞左防撞柱
  addShadow(-0.22,  -3.18, 0.62, 0.62, 0.44, 'oval'); // 过街拱洞右防撞柱
  addShadow(15.46,  -3.38, 1.05, 0.90, 0.44, 'oval'); // 东侧排水铜管底弯

  // 6 盏现行铁艺瓦斯路灯底座接触阴影（与 scenes/capital_belltower.js 100% 同步）
  [
    [-18.2, -2.56], [-11.05, -2.54], [-7.80, -2.54],
    [3.78, -2.48],  [10.60, -2.56],  [15.80, -2.54],
  ].forEach(([lx, lz]) => addShadow(lx, lz, 1.04, 1.04, 0.48, 'oval'));

  // 东西两端街口门墩、侧翼前景矮石围栏（黑猫石阶与布垫接触影已由主场景贴合内置，此处不再叠加浮空阴影）
  addShadow(-19.8, -2.9, 1.48, 1.48, 0.48, 'rect');
  addShadow(-19.8, 2.9,  1.48, 1.48, 0.48, 'rect');
  addShadow(19.7,  -2.6, 1.38, 1.38, 0.48, 'rect');
  addShadow(19.7,  2.6,  1.38, 1.38, 0.48, 'rect');
  [-16.8, -12.6, 12.6, 16.8].forEach((fx) => addShadow(fx, 3.68, 3.65, 0.88, 0.46, 'rect'));

  /* ==========================================================================
   * 【五】6 盏瓦斯路灯唯一柔和单层雾晕光瀑（可逆隐藏原场景内置光晕 Sprite，严防多层叠加烧白！）
   * ========================================================================== */
  const maskedGasLampHalos = [];
  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.traverse((obj) => {
      if (obj && obj.isSprite && obj.userData && obj.userData.isGasLampInnerHalo) {
        maskedGasLampHalos.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    });
  }

  const gasLampLightSites = [
    { x: -18.2,  z: -2.56, h: 3.48 },
    { x: -11.05, z: -2.54, h: 3.62 },
    { x: -7.80,  z: -2.54, h: 3.68 },
    { x: 3.78,   z: -2.48, h: 3.62 },
    { x: 10.60,  z: -2.56, h: 3.66 },
    { x: 15.80,  z: -2.54, h: 3.62 },
  ];
  for (let i = 0; i < gasLampLightSites.length; i++) {
    const ls = gasLampLightSites[i];
    const plume = createSoftGasLampPlume(THREE, tracker, {
      width: 2.6,
      height: 3.0,
      color: 0xea9a36,
      coreColor: 0xffd27e,
      opacity: 0.10,
    });
    plume.mat.uniforms.uSeed.value = i * 1.47;
    // 灯芯对应 vUv.y = 0.80 -> 平面中心低于灯芯 height * 0.30 = 0.90m
    plume.mesh.position.set(ls.x, ls.h - 0.78, ls.z + 0.14);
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
      opts: { count: 68, width: 8.4, height: 5.0, depth: 4.2, colors: [0xcbe8ff, 0x93c5fd, 0xffcc74, 0xffd68a], size: 18, opacity: 0.56, speed: 0.26, seed: 702 },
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

    // 2. 6 盏瓦斯路灯唯一柔和单层雾晕光瀑呼吸（严格控能 <= 0.12 防止叠加触发 Bloom 烧白）
    const nightBoost = Math.min(1.18, 0.28 + dusk * 0.50 + night * 0.78 + fog * 0.20);
    for (let i = 0; i < lampPlumeEntries.length; i++) {
      const lp = lampPlumeEntries[i];
      const pulse = 0.92 + 0.08 * Math.sin(elapsed * 2.9 + lp.phase);
      lp.mat.uniforms.uTime.value = elapsed;
      lp.mat.uniforms.uMist.value = Math.min(1.0, 0.32 + fog * 0.65 + rain * 0.20);
      lp.mat.uniforms.uOpacity.value = Math.min(0.12, (0.06 + fog * 0.036 + rain * 0.014) * nightBoost * pulse);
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

    // 5. 6 处暗调高光湿青石微凹积水反射斑与主角踏水涟漪联动（同步 uPlayerPos 严格避让双靴脚下）
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const curPx = px !== null ? px : -1.6;
    const curPz = pz !== null ? pz : 0.9;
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
      if (u.uPlayerPos) u.uPlayerPos.value.set(curPx, curPz);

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
    for (let i = 0; i < maskedGasLampHalos.length; i++) {
      try {
        maskedGasLampHalos[i].obj.visible = maskedGasLampHalos[i].prevVisible;
      } catch (_) {}
    }
    maskedGasLampHalos.length = 0;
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
