/**
 * js/world3d/layers/secret/far.js
 * 公爵府 · 地下秘道与暗河（secret）— 远景增强层
 *
 * 严格约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载高清手绘地下冰晶拱洞暗河全景 assets/world3d/backdrops/secret_far.webp
 *   - 精准可逆掩隐原场景阻塞暗河视廊的封堵几何（vaultRoof / cavernBack / cavernWall / 矮圆管拱 / 实心后壁），
 *     重建高挑拱顶、喇叭口冰岩洞壁与 4 扇哥特观河透景拱窗（dispose() 100% 复原原场景一切改动）
 *   - 叠加多层幽蓝地下冷雾带、暗河延展星辉倒影波带、远处荧光冰晶星点与体积冷光尘
 *   - 零新增 PointLight；全部新建几何/材质/纹理交由 H.createTracker() 统一释放
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 确保多层远景冷雾在任意相机横移下永不相交穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 32, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.22, Math.min(1.22, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 重映射 ShapeGeometry 平面 UV 至 [0..1]，使开孔后墙与原墙体贴图 1:1 无缝衔接
 */
function remapPlanarUv(geo, minX, width, minY, height) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
  }
  uv.needsUpdate = true;
}

/**
 * 绘制无缝水平循环的地下幽蓝冷雾薄纱贴图（低对比度柔和羽化，不遮蔽主体拱桥）
 */
function createSubterraneanMistTex(THREE, tracker, seed = 613, tone = 'cyan') {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusters = 12;
  for (let cl = 0; cl < clusters; cl++) {
    const cx0 = (cl / clusters) * w + (rng() - 0.5) * 60;
    const cy0 = h * (0.42 + rng() * 0.32);
    const lobes = 4 + Math.floor(rng() * 4);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((cx0 + (rng() - 0.5) * 140) % w + w) % w,
        cy: cy0 + (rng() - 0.5) * 46,
        rx: 56 + rng() * 98,
        ry: 20 + rng() * 34,
        alpha: 0.14 + rng() * 0.22,
      });
    }
  }

  const colA = tone === 'deep' ? '92, 168, 232' : '152, 224, 255';
  const colB = tone === 'deep' ? '34, 88, 164' : '64, 164, 235';

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;
      ctx.save();
      ctx.translate(ox, p.cy);
      ctx.scale(1, p.ry / p.rx);
      const grad = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      grad.addColorStop(0.0, `rgba(${colA}, ${(p.alpha * 1.0).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${colB}, ${(p.alpha * 0.48).toFixed(3)})`);
      grad.addColorStop(1.0, `rgba(${colB}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边遮罩（左右保持无缝循环）
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.24, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.76, 'rgba(255,255,255,1)');
  vMask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 暗河远景荧光冰晶星点与圣殿水闸微辉层（GLSL Shader Points）
 * 严格遵循幽蓝冰晶 + 淡金微辉协调色系，零突兀杂色
 */
function createCavernCrystalStars(THREE, tracker, rng, densityScale = 1.0) {
  const clusters = [
    // 左远景冰岩魔晶崖（呼应 secret_far.webp 左侧发光晶崖）
    { cx: -11.5, cy: 1.8, cz: -18.6, sx: 4.2, sy: 2.2, sz: 2.4, count: 24, warmBias: 0.08 },
    { cx: -6.8,  cy: 6.4, cz: -19.2, sx: 3.6, sy: 2.6, sz: 2.0, count: 22, warmBias: 0.05 },
    // 中远景高架大石桥与钟乳冰穹
    { cx: 0.4,   cy: 7.4, cz: -20.2, sx: 6.2, sy: 2.4, sz: 1.8, count: 28, warmBias: 0.06 },
    // 远方圣殿水闸瀑布与暖金拱窗微光
    { cx: 5.2,   cy: 2.8, cz: -20.6, sx: 3.4, sy: 2.2, sz: 1.5, count: 24, warmBias: 0.34 },
    // 右远景冰晶岩岸与拱洞壁
    { cx: 11.4,  cy: 2.0, cz: -18.4, sx: 4.0, sy: 2.4, sz: 2.2, count: 22, warmBias: 0.08 },
    // 暗河低空冷辉反光微点
    { cx: 0.3,   cy: -0.35, cz: -16.8, sx: 8.6, sy: 0.65, sz: 4.0, count: 26, warmBias: 0.05 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) {
    total += Math.max(6, Math.round(clusters[i].count * densityScale));
  }

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const colIceCyan = new THREE.Color(0x7dd3fc);
  const colArcaneBlue = new THREE.Color(0x38bdf8);
  const colSnowWhite = new THREE.Color(0xe0f7ff);
  const colWarmGold = new THREE.Color(0xfde68a);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    const cnt = Math.max(6, Math.round(cl.count * densityScale));
    for (let k = 0; k < cnt; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = cl.cy + (rng() - 0.5) * 2.0 * cl.sy;
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick < cl.warmBias) {
        tmpCol.copy(colWarmGold);
      } else if (pick < 0.48) {
        tmpCol.copy(colIceCyan);
      } else if (pick < 0.80) {
        tmpCol.copy(colArcaneBlue);
      } else {
        tmpCol.copy(colSnowWhite);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 2.6 + rng() * 3.4;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 1.0 + rng() * 2.0;
      idx++;
    }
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
      uIntensity: { value: 0.50 },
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
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = sin(uTime * (aSpeed * 0.43) + aPhase * 1.9);
        vTwinkle = 0.58 + 0.28 * w1 + 0.14 * w2;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(8.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (26.0 / dist) * (0.9 + 0.14 * vTwinkle), 1.5, 10.5);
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
        float core = exp(-d * d * 28.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.46;
        float crossFlare = (exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 6.8) +
                            exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 6.8)) * 0.24;
        float alpha = clamp((core + halo + crossFlare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(0.92, 0.98, 1.0), core * 0.55);
        gl_FragColor = vec4(col * (0.95 + core * 0.38), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 暗河延伸清澈冰蓝倒影波光带（GLSL Shader）
 * 与 secret.js 全新 3A 清澈冰蓝/青翠暗河无缝色域对接，叠加远景 6 处冰晶簇/岩岸水线柔和接触波纹，
 * 并平稳融入深靛蓝夜雾，彻底杜绝黑塑料瓦楞板与接缝色差。
 */
function createFarRiverExtensionBand(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(36.0, 17.6, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.26 },
      uAuroraBoost: { value: 0.0 },
      uFogAmount: { value: 0.48 },
      uWaterDeep: { value: new THREE.Color(0x07264a) },
      uWaterMid: { value: new THREE.Color(0x136084) },
      uWaterShallow: { value: new THREE.Color(0x1b7c96) },
      uSkyRefl: { value: new THREE.Color(0x214474) },
      uVeinGlow: { value: new THREE.Color(0x46c2f0) },
      uCrestGlow: { value: new THREE.Color(0x8fd6f8) },
      uNightFog: { value: new THREE.Color(0x111f3a) },
      uOpacity: { value: 0.90 },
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
      uniform float uWind;
      uniform float uAuroraBoost;
      uniform float uFogAmount;
      uniform vec3 uWaterDeep;
      uniform vec3 uWaterMid;
      uniform vec3 uWaterShallow;
      uniform vec3 uSkyRefl;
      uniform vec3 uVeinGlow;
      uniform vec3 uCrestGlow;
      uniform vec3 uNightFog;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      // 远景水晶簇/岩崖水线处柔和同心接触波纹
      float crystalShoreRipple(vec2 wp, vec2 center, float baseR, float t, float phase) {
        float d = length(wp - center) - baseR;
        if (d < -0.15 || d > 2.4) return 0.0;
        float env = exp(-max(0.0, d) * 1.45) * smoothstep(-0.12, 0.14, d) * (1.0 - smoothstep(1.8, 2.4, d));
        float wave = 0.5 + 0.5 * sin(d * 6.4 - t * 1.75 + phase);
        float collar = exp(-max(0.0, d) * 6.2) * smoothstep(-0.08, 0.06, d);
        return collar * 0.42 + pow(wave, 2.4) * env * 0.34;
      }

      void main() {
        float frontFade = smoothstep(-5.4, -9.6, vWorldPos.z);
        float farFade = smoothstep(-22.8, -19.4, vWorldPos.z);
        float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

        // 柔和双斜向慢流微澜（彻底去除平行瓦楞横条纹）
        float spd = 0.55 + uWind * 0.35;
        vec2 wp = vWorldPos.xz;
        float tFlow = uTime * spd;
        float p1 = wp.x * 0.52 + wp.y * 0.64 - tFlow * 0.85;
        float p2 = wp.x * -0.68 + wp.y * 0.78 - tFlow * 0.68;
        float p3 = wp.x * 1.12 - wp.y * 0.94 + tFlow * 0.92;
        float ripple = 0.5 + 0.22 * sin(p1) + 0.18 * cos(p2) + 0.10 * sin(p3);

        vec2 slope = vec2(
          cos(p1) * 0.52 + sin(p2) * 0.68 + cos(p3) * 0.55,
          cos(p1) * 0.64 - sin(p2) * 0.78 - cos(p3) * 0.48
        ) * 0.06;
        vec3 N = normalize(vec3(slope.x, 1.0, slope.y));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = clamp(0.03 + 0.97 * pow(1.0 - ndotv, 4.4), 0.03, 0.52);

        // 6 处远景冰晶簇/岩岸水线接触波纹（左/右冰晶崖 + 远桥墩基座）
        float shoreRip = 0.0;
        shoreRip += crystalShoreRipple(wp, vec2(-10.8, -14.8), 1.35, uTime, 0.0);
        shoreRip += crystalShoreRipple(wp, vec2(-6.8,  -17.6), 1.15, uTime, 1.4);
        shoreRip += crystalShoreRipple(wp, vec2( 7.2,  -17.2), 1.20, uTime, 2.6);
        shoreRip += crystalShoreRipple(wp, vec2(11.2,  -14.6), 1.35, uTime, 3.8);
        shoreRip += crystalShoreRipple(wp, vec2(-4.4,  -11.2), 0.85, uTime, 4.9);
        shoreRip += crystalShoreRipple(wp, vec2( 4.9,  -11.0), 0.85, uTime, 5.7);
        shoreRip = clamp(shoreRip, 0.0, 0.78);

        // 冰青浅岸向深邃冰蓝中泓过渡 + 柔和暗河荧光水脉
        float bankEdge = 1.0 - smoothstep(0.0, 0.34, min(vUv.x, 1.0 - vUv.x));
        float wx = wp.x + sin(p1) * 0.32;
        float veinA = exp(-pow(sin(wx * 0.28 + wp.y * 0.18 - uTime * 0.16) * 2.8, 2.0));
        float veinB = exp(-pow(cos(wx * 0.22 - wp.y * 0.30 + uTime * 0.14) * 3.1, 2.0));
        float crystalVein = (veinA * 0.45 + veinB * 0.38) * (0.68 + 0.32 * ripple);
        float sluiceBeam = exp(-pow((wx - 3.6) * 0.18, 2.0)) * 0.32
                         + exp(-pow((wx + 0.3) * 0.16, 2.0)) * 0.36;

        float depthRatio = clamp((-vWorldPos.z - 6.0) / 16.0, 0.0, 1.0);
        vec3 baseWater = mix(uWaterDeep, uWaterMid, 0.34 + 0.36 * depthRatio);
        baseWater = mix(baseWater, uWaterShallow, bankEdge * 0.58);
        vec3 envRefl = uSkyRefl * (0.72 + 0.28 * ripple);
        vec3 col = mix(baseWater, envRefl, fresnel * 0.58);
        col += uVeinGlow * (crystalVein * 0.16 + sluiceBeam * 0.075) * (1.0 + uAuroraBoost * 0.36);
        col += uCrestGlow * (shoreRip * 0.36 + smoothstep(0.62, 0.94, ripple) * sluiceBeam * 0.16);

        // 远端自然融入深靛蓝 night + fog 夜雾渐变
        float farFogT = smoothstep(-8.5, -22.5, vWorldPos.z) * clamp(0.42 + uFogAmount * 0.44, 0.25, 0.78);
        col = mix(col, uNightFog, farFogT);

        float alpha = frontFade * farFade * sideFade * clamp(uOpacity * (0.84 + shoreRip * 0.10), 0.0, 0.94);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'secret_far_river_extension';
  mesh.position.set(0.3, -1.21, -14.0);
  mesh.renderOrder = 1;
  return { mesh, material: mat };
}

/**
 * 构建带哥特尖拱观河透窗的后壁 ShapeGeometry（无缝复用原石墙材质）
 */
function buildPiercedBackWall(THREE, tracker, { minX, maxX, minY, maxY, openings, zPos, material }) {
  const shape = new THREE.Shape();
  shape.moveTo(minX, minY);
  shape.lineTo(maxX, minY);
  shape.lineTo(maxX, maxY);
  shape.lineTo(minX, maxY);
  shape.closePath();

  for (let i = 0; i < openings.length; i++) {
    const op = openings[i];
    const hw = op.w * 0.5;
    const x0 = op.cx - hw;
    const x1 = op.cx + hw;
    const y0 = op.yBot;
    const springY = op.ySpring;
    const apexY = op.yTop;
    const rise = apexY - springY;

    const hole = new THREE.Path();
    hole.moveTo(x0, y0);
    hole.lineTo(x0, springY);
    hole.quadraticCurveTo(x0, springY + rise * 0.62, op.cx, apexY);
    hole.quadraticCurveTo(x1, springY + rise * 0.62, x1, springY);
    hole.lineTo(x1, y0);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geo = tracker.geo(new THREE.ShapeGeometry(shape, 18));
  remapPlanarUv(geo, minX, maxX - minX, minY, maxY - minY);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(0, 0, zPos);
  mesh.receiveShadow = true;
  return mesh;
}

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -13.0, maxX: 13.0 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'secret_layer_far';

  const rng = makeSeededRng(20261205);
  const restorers = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  /* ==========================================================================
   * 1. 探测 secret.js 既有封堵后壁/黑筒穹顶/暗河死端墙，执行无损可逆视廊解放
   * ========================================================================== */
  const found = {
    backWallL: null,
    backWallR: null,
    vaultRoof: null,
    cavernBack: null,
    cavernWallL: null,
    cavernWallR: null,
    caveArches: [],
    centerRibs: [],
    torchLights: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpPos = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;
      if (obj.isPointLight) {
        obj.getWorldPosition(tmpPos);
        if (Math.abs(tmpPos.y - 3.15) < 0.35 && tmpPos.z < -1.5) {
          found.torchLights.push(obj);
        }
        return;
      }
      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpPos);

      // (a) 原场景误旋转成垂直阻挡幕墙的 vaultRoof（CylinderGeometry r=7.2, h=44.5, BackSide）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs((p.radiusTop || 0) - 7.2) < 0.2 &&
        Math.abs((p.height || 0) - 44.5) < 0.5 &&
        obj.material && obj.material.side === THREE.BackSide
      ) {
        found.vaultRoof = obj;
        return;
      }

      // (b) 暗河水洞漆黑封死端壁 cavernBack（12.2 × 9.2 × 1.2 @ z=-12.1）
      if (
        gType === 'BoxGeometry' &&
        Math.abs((p.width || 0) - 12.2) < 0.2 &&
        Math.abs((p.height || 0) - 9.2) < 0.2 &&
        tmpPos.z < -10.5
      ) {
        found.cavernBack = obj;
        return;
      }

      // (c) 暗河水洞夹窄视野的直角侧壁 cavernWallL / cavernWallR（1.2 × 9.2 × 9.2 @ z=-7.8）
      if (
        gType === 'BoxGeometry' &&
        Math.abs((p.width || 0) - 1.2) < 0.15 &&
        Math.abs((p.height || 0) - 9.2) < 0.2 &&
        Math.abs((p.depth || 0) - 9.2) < 0.2 &&
        tmpPos.z < -6.0
      ) {
        if (tmpPos.x < 0) found.cavernWallL = obj;
        else found.cavernWallR = obj;
        return;
      }

      // (d) 暗河水洞 3 道偏矮圆管拱 caveArch（TorusGeometry tube≈0.46 @ z=-4.2/-7.4/-10.4）
      if (
        gType === 'TorusGeometry' &&
        Math.abs((p.tube || 0) - 0.46) < 0.06 &&
        tmpPos.z < -3.6 && tmpPos.z > -11.5
      ) {
        found.caveArches.push(obj);
        return;
      }

      // (d2) 横劈暗河正中画面 x=0.0 的悬浮中跨拱肋 rib + 锁心石 keystone（保留其余 8 道实心拱肋）
      if (
        Math.abs(tmpPos.x) < 0.25 &&
        Math.abs(tmpPos.z - 0.2) < 0.35 &&
        (
          (gType === 'TorusGeometry' && Math.abs((p.radius || 0) - 4.45) < 0.15) ||
          (gType === 'BoxGeometry' && Math.abs((p.width || 0) - 0.62) < 0.1 && tmpPos.y > 6.8)
        )
      ) {
        found.centerRibs.push(obj);
        return;
      }

      // (e) 左右主石壁 backWallL (18.0×8.8×1.2) 与 backWallR (17.6×8.8×1.2) @ z=-3.7
      if (
        gType === 'BoxGeometry' &&
        Math.abs((p.height || 0) - 8.8) < 0.15 &&
        Math.abs((p.depth || 0) - 1.2) < 0.15 &&
        Math.abs(tmpPos.z - (-3.7)) < 0.2
      ) {
        if (Math.abs((p.width || 0) - 18.0) < 0.2 && tmpPos.x < 0) {
          found.backWallL = obj;
        } else if (Math.abs((p.width || 0) - 17.6) < 0.2 && tmpPos.x > 0) {
          found.backWallR = obj;
        }
      }
    });
  }

  hideTemporarily(found.vaultRoof);
  hideTemporarily(found.cavernBack);
  hideTemporarily(found.cavernWallL);
  hideTemporarily(found.cavernWallR);
  for (let i = 0; i < found.caveArches.length; i++) {
    hideTemporarily(found.caveArches[i]);
  }
  for (let i = 0; i < found.centerRibs.length; i++) {
    hideTemporarily(found.centerRibs[i]);
  }

  // 共用地下青岩 PBR 材质（使用 worldTex.bumps/roughness 与程序化克隆石砖贴图，严禁把未克隆共享纹理放入 tracker.tex）
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const darkStoneRaw = (worldTex && typeof worldTex.stoneWall === 'function') ? worldTex.stoneWall('dark') : null;
  const cloneFarStoneTex = (src, rx, ry) => {
    if (!src || typeof src.clone !== 'function') return null;
    const t = src.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  };
  const farStoneMap = cloneFarStoneTex(darkStoneRaw, 2.5, 2.5);
  const farCorniceMap = cloneFarStoneTex(darkStoneRaw, 6.0, 0.8);

  const cavernStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4d68,
    ...(farStoneMap ? { map: farStoneMap } : {}),
    bumpMap: ashlarBump,
    bumpScale: 0.036,
    emissive: new THREE.Color(0x091426),
    emissiveIntensity: 0.12,
    roughness: 0.86,
    metalness: 0.05,
  }));
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x485d7c,
    ...(farStoneMap ? { map: farStoneMap } : {}),
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    emissive: new THREE.Color(0x0b182d),
    emissiveIntensity: 0.12,
    roughness: 0.84,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const corniceStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x526786,
    ...(farCorniceMap ? { map: farCorniceMap } : {}),
    bumpMap: ashlarBump,
    bumpScale: 0.034,
    emissive: new THREE.Color(0x0b182e),
    emissiveIntensity: 0.12,
    roughness: 0.84,
    metalness: 0.06,
  }));
  const vaultDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a2740,
    roughness: 0.88,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }));
  const crystalAccentMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x67c8f8,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.44,
    roughness: 0.18,
    metalness: 0.10,
    clearcoat: 0.85,
  }));

  /* ==========================================================================
   * 2. 左右主石壁精准开凿 4 扇哥特观河透景拱窗 + 深石窗洞内衬
   *    避开 -10.4 石碑跨、+9.8 补给箱跨、9 根扶壁柱与全部壁炬，零悬空零穿帮
   * ========================================================================== */
  const leftOpenings = [
    { cx: -15.75, w: 2.36, yBot: 1.55, ySpring: 4.35, yTop: 5.75 },
    { cx: -6.75,  w: 2.36, yBot: 1.35, ySpring: 4.45, yTop: 5.88 },
  ];
  const rightOpenings = [
    { cx: 6.75,   w: 2.36, yBot: 1.35, ySpring: 4.45, yTop: 5.88 },
    { cx: 15.75,  w: 2.36, yBot: 1.55, ySpring: 4.35, yTop: 5.75 },
  ];

  function addWindowReveals(openings) {
    const revDepth = 1.05;
    const revZ = -3.72;
    const revThick = 0.12;
    for (let i = 0; i < openings.length; i++) {
      const op = openings[i];
      const hw = op.w * 0.5;
      const sideH = op.ySpring - op.yBot + 0.12;

      const sideGeo = tracker.geo(new THREE.BoxGeometry(revThick, sideH, revDepth));
      const jL = new THREE.Mesh(sideGeo, revealStoneMat);
      jL.position.set(op.cx - hw - revThick * 0.4, (op.yBot + op.ySpring) * 0.5, revZ);
      const jR = new THREE.Mesh(sideGeo, revealStoneMat);
      jR.position.set(op.cx + hw + revThick * 0.4, (op.yBot + op.ySpring) * 0.5, revZ);

      // 厚石窗台 + 低矮古石透景护栏（赋予真实堡垒石墙厚度）
      const sill = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(op.w + 0.42, 0.22, revDepth + 0.24)),
        revealStoneMat
      );
      sill.position.set(op.cx, op.yBot - 0.08, revZ + 0.06);

      // 拱顶深石筒壁（面向洞内形成厚重石拱腹）
      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(hw, hw, revDepth, 16, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(op.cx, op.ySpring, revZ);
      soffit.scale.set(1.0, (op.yTop - op.ySpring) / Math.max(0.2, hw), 1.0);

      // 窗洞深处纤细古青铜哥特窗棂（2 根细棂 + 拱肩弧线，94% 透光赏景率，告别牢房铁栅感）
      const mullionMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x6b6048,
        roughness: 0.42,
        metalness: 0.72,
      }));
      const mullionGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.019, op.ySpring - op.yBot + 0.36, 6));
      for (const mx of [-hw * 0.38, hw * 0.38]) {
        const bar = new THREE.Mesh(mullionGeo, mullionMat);
        bar.position.set(op.cx + mx, (op.yBot + op.ySpring) * 0.5 + 0.14, revZ - 0.22);
        group.add(bar);
      }

      group.add(jL, jR, sill, soffit);
    }
  }

  if (found.backWallL) {
    hideTemporarily(found.backWallL);
    // R3 P1-1 断墙精确收口：左墙右端严格对齐右侧方柱 (x=-4.5, 外沿 -4.92) 与河口主拱左柱交界处 (-4.86)，彻底消除单薄黑纸板断边！
    const frontL = buildPiercedBackWall(THREE, tracker, {
      minX: -22.6, maxX: -4.86, minY: -0.6, maxY: 8.2,
      openings: leftOpenings, zPos: -3.12, material: found.backWallL.material,
    });
    const backL = buildPiercedBackWall(THREE, tracker, {
      minX: -22.6, maxX: -4.86, minY: -0.6, maxY: 8.2,
      openings: leftOpenings, zPos: -4.28, material: cavernStoneMat,
    });
    backL.rotation.y = Math.PI;
    // 修正反转后 X 坐标方向
    backL.scale.x = -1;
    // 实心石砌端面封板（严密封闭 frontL/backL z∈[-4.28,-3.12] 夹层）+ 接续 x=-4.5 方柱直抵顶檐的厚重哥特转角壁墩
    const endCapL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 8.95, 1.32)), cavernStoneMat);
    endCapL.position.set(-4.86, 3.85, -3.70);
    const upperPierL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 3.05, 1.18)), corniceStoneMat);
    upperPierL.position.set(-4.62, 6.95, -3.28);
    // 左墙顶部连续厚重哥特石质顶檐与下方承托线脚（彻底封死墙顶纸片边缘）
    const corniceL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(18.0, 0.44, 1.62)), corniceStoneMat);
    corniceL.position.set(-13.68, 8.24, -3.56);
    const friezeL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.9, 0.24, 1.42)), cavernStoneMat);
    friezeL.position.set(-13.68, 7.92, -3.58);
    // 河口左肩哥特肋拱石梁 + 暗色洞窟岩壁斜过渡块（平滑衔接主拱与岩洞深处）
    const haunchL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 3.60, 2.45)), cavernStoneMat);
    haunchL.position.set(-5.32, 7.65, -4.65);
    haunchL.rotation.set(0.12, -0.22, -0.26);
    const ribBeamL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.85, 0.42, 0.62)), corniceStoneMat);
    ribBeamL.position.set(-4.48, 8.38, -3.46);
    ribBeamL.rotation.z = 0.42;
    group.add(frontL, backL, endCapL, upperPierL, corniceL, friezeL, haunchL, ribBeamL);
    addWindowReveals(leftOpenings);
  }

  if (found.backWallR) {
    hideTemporarily(found.backWallR);
    // 右墙左端精准收口至 +5.46，严密嵌入河口大拱右柱外沿并补全实心封板、贯通壁墩、石质顶檐与洞壁过渡
    const frontR = buildPiercedBackWall(THREE, tracker, {
      minX: 5.46, maxX: 22.7, minY: -0.6, maxY: 8.2,
      openings: rightOpenings, zPos: -3.12, material: found.backWallR.material,
    });
    const backR = buildPiercedBackWall(THREE, tracker, {
      minX: 5.46, maxX: 22.7, minY: -0.6, maxY: 8.2,
      openings: rightOpenings, zPos: -4.28, material: cavernStoneMat,
    });
    backR.rotation.y = Math.PI;
    backR.scale.x = -1;
    const endCapR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 8.95, 1.32)), cavernStoneMat);
    endCapR.position.set(5.46, 3.85, -3.70);
    const upperPierR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 3.05, 1.18)), corniceStoneMat);
    upperPierR.position.set(5.22, 6.95, -3.28);
    const corniceR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.5, 0.44, 1.62)), corniceStoneMat);
    corniceR.position.set(14.08, 8.24, -3.56);
    const friezeR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.4, 0.24, 1.42)), cavernStoneMat);
    friezeR.position.set(14.08, 7.92, -3.58);
    const haunchR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 3.60, 2.45)), cavernStoneMat);
    haunchR.position.set(5.92, 7.65, -4.65);
    haunchR.rotation.set(0.12, 0.22, 0.26);
    const ribBeamR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.85, 0.42, 0.62)), corniceStoneMat);
    ribBeamR.position.set(5.08, 8.38, -3.46);
    ribBeamR.rotation.z = -0.42;
    group.add(frontR, backR, endCapR, upperPierR, corniceR, friezeR, haunchR, ribBeamR);
    addWindowReveals(rightOpenings);
  }

  /* ==========================================================================
   * 3. 重建高挑两翼岩窟穹顶与大阔口暗河冰洞天穹（彻底释放 hero/far 仰视视廊）
   * ========================================================================== */
  // 东西两翼通道高悬拱顶天花（严密咬合顶檐右端 -4.78 与左端 +5.38，杜绝墙顶悬空露缝）
  const wingVaultGeo = tracker.geo(new THREE.CylinderGeometry(6.8, 6.8, 18.0, 18, 1, true, 0, Math.PI));
  wingVaultGeo.rotateZ(Math.PI * 0.5);
  const vaultWingL = new THREE.Mesh(wingVaultGeo, vaultDarkMat);
  vaultWingL.position.set(-13.78, 6.35, 0.35);
  vaultWingL.scale.set(1.0, 0.38, 0.78);
  const vaultWingR = new THREE.Mesh(wingVaultGeo, vaultDarkMat);
  vaultWingR.position.set(14.38, 6.35, 0.35);
  vaultWingR.scale.set(1.0, 0.38, 0.78);
  // 中央暗河上空高挑天穹（顶高达 y = 13.8，给 far 机位留出壮阔无阻的荧光冰穹视野）
  const centerDomeGeo = tracker.geo(new THREE.CylinderGeometry(7.2, 7.2, 11.4, 18, 1, true, 0, Math.PI));
  centerDomeGeo.rotateZ(Math.PI * 0.5);
  const centerDome = new THREE.Mesh(centerDomeGeo, vaultDarkMat);
  centerDome.position.set(0.3, 11.2, 0.35);
  centerDome.scale.set(1.0, 0.36, 0.82);
  group.add(vaultWingL, vaultWingR, centerDome);

  // 暗河深处外张式多面冰岩洞壁（大幅外推至 |x| >= 19.2，使 4 扇观河哥特窗尽览 secret_far.webp 幽蓝冰窟纵深！）
  const wingWallGeo = tracker.geo(new THREE.BoxGeometry(1.4, 14.8, 13.2));
  const cavernFlankL = new THREE.Mesh(wingWallGeo, cavernStoneMat);
  cavernFlankL.position.set(-19.2, 4.8, -12.8);
  cavernFlankL.rotation.y = -0.34;
  const cavernFlankR = new THREE.Mesh(wingWallGeo, cavernStoneMat);
  cavernFlankR.position.set(19.8, 4.8, -12.8);
  cavernFlankR.rotation.y = 0.34;
  group.add(cavernFlankL, cavernFlankR);

  // 沿外张岩壁底部与实心拱缘点缀车床雕刻冰晶簇（严格根植于实体岩壁，零平底圆锥悬空！）
  const farIcicleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.08, 0.42),
    new THREE.Vector2(0.18, 1.05),
    new THREE.Vector2(0.28, 1.72),
    new THREE.Vector2(0.42, 2.25),
    new THREE.Vector2(0.002, 2.38),
  ];
  const farIcicleGeo = tracker.geo(new THREE.LatheGeometry(farIcicleProfile, 7));
  farIcicleGeo.translate(0, -2.25, 0);
  const farIcicleSpecs = [
    // 严格根植于远端外张冰岩洞壁脚（|x| >= 17.8，向上生长）
    [-18.0, -1.25, -13.2, 1.35, -1.15],
    [-17.4, -1.25, -16.4, 1.25, -1.05],
    [18.6,  -1.25, -13.0, 1.32, -1.12],
    [18.0,  -1.25, -16.2, 1.22, -1.02],
  ];
  const farIcicleInst = new THREE.InstancedMesh(farIcicleGeo, crystalAccentMat, farIcicleSpecs.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < farIcicleSpecs.length; i++) {
    const [ix, iy, iz, sr, sh] = farIcicleSpecs[i];
    dummy.position.set(ix, iy, iz);
    dummy.rotation.set(sh < 0 ? Math.PI : 0, i * 0.9, (i % 2 === 0 ? 1 : -1) * 0.14);
    dummy.scale.set(sr, Math.abs(sh), sr);
    dummy.updateMatrix();
    farIcicleInst.setMatrixAt(i, dummy.matrix);
  }
  farIcicleInst.instanceMatrix.needsUpdate = true;
  group.add(farIcicleInst);

  /* ==========================================================================
   * 4. 高清手绘全景弧幕（assets/world3d/backdrops/secret_far.webp）
   *    专属夜雾曝光融合 Shader：
   *    - 整体压入地下幽冷夜调并柔和压缩纯白高光，保持蓝晶脉络通透
   *    - 定向压低右半 2D 远景冰川神殿与大水闸的正午过曝亮度（smoothstep(0.42, 0.80, vUv.x)）
   *    - 深度融入深靛蓝 night + fog 空间夜雾渐变（#101d38），与前景暗窟统一为单一三维空间
   * ========================================================================== */
  const ARC_CENTER_Z = 22.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0.3, 5.4, -23.0);

  const backdropTex = (worldTex && typeof worldTex.loadBackdropTexture === 'function')
    ? worldTex.loadBackdropTexture('assets/world3d/backdrops/secret_far.webp', 'cave')
    : null;
  const backdropGeo = createConcentricArcGeo(THREE, tracker, 50.0, 24.5, ARC_CENTER_Z - (-23.0), 38, 6);
  const backdropMat = tracker.mat(new THREE.ShaderMaterial({
    depthWrite: true,
    transparent: false,
    fog: false,
    uniforms: {
      uMap: { value: backdropTex },
      uHasMap: { value: backdropTex ? 1.0 : 0.0 },
      uExposure: { value: 0.48 },
      uRightDim: { value: 0.44 },
      uNightTint: { value: new THREE.Color(0x7caae0) },
      uFogColor: { value: new THREE.Color(0x111f3c) },
      uFogStrength: { value: 0.46 },
      uAurora: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform float uExposure;
      uniform float uRightDim;
      uniform vec3 uNightTint;
      uniform vec3 uFogColor;
      uniform float uFogStrength;
      uniform float uAurora;
      varying vec2 vUv;

      void main() {
        vec3 src = uHasMap > 0.5
          ? texture2D(uMap, vUv).rgb
          : mix(vec3(0.06, 0.14, 0.28), vec3(0.14, 0.28, 0.48), smoothstep(0.1, 0.9, vUv.y));

        // 1. 柔和肩压缩纯白正午高光，保留冰蓝魔晶饱和色度
        float luma = dot(src, vec3(0.2126, 0.7152, 0.0722));
        float hiCompress = luma > 0.52 ? (0.52 + 0.26 * (1.0 - exp(-(luma - 0.52) * 2.4))) / max(luma, 1e-4) : 1.0;
        vec3 col = src * hiCompress;

        // 2. 定向压低右半 2D 远景冰川神殿与瀑布区域的正午过亮曝光
        float rightMask = smoothstep(0.38, 0.78, vUv.x) * smoothstep(0.14, 0.42, vUv.y) * smoothstep(0.96, 0.68, vUv.y);
        float templeCore = exp(-pow((vUv.x - 0.74) * 3.8, 2.0) - pow((vUv.y - 0.44) * 3.4, 2.0));
        float rightAtten = 1.0 - clamp(rightMask * uRightDim + templeCore * 0.22, 0.0, 0.64);

        // 保留魔晶冰蓝脉络高色度，同时压暗白石正午反光
        float cyanBias = clamp((col.b - col.r) * 1.4, 0.0, 1.0);
        vec3 nightGraded = col * mix(uNightTint, vec3(0.82, 0.96, 1.05), cyanBias * 0.55) * uExposure * rightAtten;
        nightGraded *= (1.0 + uAurora * (0.14 + cyanBias * 0.26));

        // 3. 深靛蓝 night + fog 空间夜雾渐变融合（水岸低雾 + 远景高空深穹雾气 + 右半神殿轻纱雾）
        float shoreMist = exp(-pow((vUv.y - 0.25) * 7.2, 2.0)) * 0.46;
        float domeFog = smoothstep(0.56, 1.0, vUv.y) * 0.36;
        float rightFog = smoothstep(0.42, 0.85, vUv.x) * 0.28;
        float fogMix = clamp((0.20 + shoreMist + domeFog + rightFog) * uFogStrength, 0.14, 0.76);
        vec3 finalCol = mix(nightGraded, uFogColor, fogMix);

        gl_FragColor = vec4(finalCol, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  const backdrop = new THREE.Mesh(backdropGeo, backdropMat);
  backdrop.name = 'secret_far_night_fog_backdrop';
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 5. 暗河延伸荧光倒影波带（GLSL Shader，z ∈ [-5.2, -22.8], y = -1.21, renderOrder = 1）
   * ========================================================================== */
  const farRiverBand = createFarRiverExtensionBand(THREE, tracker);
  group.add(farRiverBand.mesh);

  /* ==========================================================================
   * 6. 轻薄深靛蓝地下冷雾带（低透明克制，绝不发白发糊）
   * ========================================================================== */
  const mistTexA = createSubterraneanMistTex(THREE, tracker, 613, 'deep');
  const mistTexB = createSubterraneanMistTex(THREE, tracker, 887, 'deep');

  function buildMistBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 28, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0x28497a) },
        uOpacity: { value: baseOpacity },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uOffset;
        uniform float uRepeatX;
        uniform vec3 uTint;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec4 texel = texture2D(uMap, vec2(vUv.x * uRepeatX + uOffset, vUv.y));
          float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          float vertFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.76, vUv.y);
          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(texel.rgb * uTint, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0.3, yPos, zPos);
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, offset: rng() };
  }

  const mistBands = [];
  if (mistTexA) {
    mistBands.push(buildMistBand({
      zPos: -19.2,
      yPos: 0.45,
      width: 42.0,
      height: 5.0,
      tex: mistTexA,
      repeatX: 1.45,
      speed: 0.005,
      baseOpacity: 0.15,
    }));
  }
  if (mistTexB) {
    mistBands.push(buildMistBand({
      zPos: -14.8,
      yPos: -0.18,
      width: 34.0,
      height: 3.4,
      tex: mistTexB,
      repeatX: 1.75,
      speed: -0.007,
      baseOpacity: 0.12,
    }));
  }

  /* ==========================================================================
   * 7. 远景细密冰晶星点与暗河纵深微光尘（缩小光尘尺寸、弃用廉价大白雾球）
   * ========================================================================== */
  const densityScale = isSoftware ? 0.65 : 1.0;
  const crystalStars = createCavernCrystalStars(THREE, tracker, rng, densityScale * 0.75);
  group.add(crystalStars.points);

  const farDustHandles = [];
  const farDustSpecs = [
    { x: 0.3, y: 2.6, z: -7.6, w: 9.8, h: 6.0, d: 4.8, count: 40, seed: 801 },
    { x: 0.3, y: 3.4, z: -13.8, w: 14.5, h: 6.8, d: 5.2, count: 44, seed: 809 },
  ];
  for (let i = 0; i < farDustSpecs.length; i++) {
    const ds = farDustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ds.count * densityScale),
      width: ds.w,
      height: ds.h,
      depth: ds.d,
      colors: [0x7dd3fc, 0xbae6fd, 0x38bdf8],
      size: 9.5,
      opacity: 0.34,
      speed: 0.22,
      seed: ds.seed,
    });
    dm.position.set(ds.x, ds.y, ds.z);
    group.add(dm);
    farDustHandles.push(dm);
  }

  /* ==========================================================================
   * 8. 零每帧 GC 动态更新循环 update(dt, elapsed, env) 与无损释放 dispose()
   * ========================================================================== */
  const camMinX = Number.isFinite(camMeta.minX) ? camMeta.minX : -13.0;
  const camMaxX = Number.isFinite(camMeta.maxX) ? camMeta.maxX : 13.0;
  let smoothCamX = 0;
  let hasInitCam = false;

  const colDawnBackdrop = new THREE.Color(0x9bc4ec);
  const colDuskBackdrop = new THREE.Color(0x7c9ed4);
  const colNightBackdrop = new THREE.Color(0x72a2de);
  const colFlash = new THREE.Color(0xcce8ff);

  const colMistBase = new THREE.Color(0x284a7c);
  const colMistAurora = new THREE.Color(0x3a7ca5);
  const tmpColA = new THREE.Color();

  function sampleTorchAuroraLevel() {
    if (!found.torchLights.length) return 0;
    let sum = 0;
    for (let i = 0; i < found.torchLights.length; i++) {
      sum += found.torchLights[i].intensity || 0;
    }
    const avg = sum / found.torchLights.length;
    return THREE.MathUtils.clamp((avg - 0.65) / 2.6, 0, 1);
  }

  const EMPTY_ENV = Object.freeze({});

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const e = env || EMPTY_ENV;
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor !== undefined ? e.nightFactor : 0.85, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity !== undefined ? e.fogDensity : 0.48, 0, 1);
    const wind = Math.max(0, e.windStrength !== undefined ? e.windStrength : 0.28);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const aurora = sampleTorchAuroraLevel();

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

    // 1. 更新地下冰穹全景弧幕（严压右半神殿正午曝光 + 深靛蓝夜雾融合）
    backdropPivot.position.x = 0.3 + smoothCamX * 0.22;
    backdrop.position.x = THREE.MathUtils.clamp(smoothCamX * 0.12, -4.5, 4.5);
    tmpColA.copy(colDawnBackdrop);
    if (dusk > 0.01) tmpColA.lerp(colDuskBackdrop, dusk * 0.55);
    if (night > 0.01) tmpColA.lerp(colNightBackdrop, night * 0.80);
    if (lightning > 0.01) tmpColA.lerp(colFlash, lightning * 0.35);
    backdropMat.uniforms.uNightTint.value.copy(tmpColA);
    const pulse = 0.97 + 0.03 * Math.sin(elapsed * 1.35);
    backdropMat.uniforms.uExposure.value = THREE.MathUtils.clamp((0.52 - night * 0.08 + aurora * 0.09 + lightning * 0.16) * pulse, 0.36, 0.72);
    backdropMat.uniforms.uRightDim.value = THREE.MathUtils.clamp(0.40 + night * 0.08, 0.34, 0.52);
    backdropMat.uniforms.uFogStrength.value = THREE.MathUtils.clamp(0.44 + fog * 0.42 + night * 0.14 - aurora * 0.06, 0.35, 0.88);
    backdropMat.uniforms.uAurora.value = aurora;

    // 2. 更新暗河延展清澈冰蓝倒影波带（含远景水晶水线接触波纹）
    const uRiv = farRiverBand.material.uniforms;
    uRiv.uTime.value = elapsed;
    uRiv.uWind.value = wind;
    uRiv.uAuroraBoost.value = aurora;
    uRiv.uFogAmount.value = fog;
    uRiv.uOpacity.value = THREE.MathUtils.clamp(0.88 - fog * 0.08 + aurora * 0.06, 0.65, 0.94);

    // 3. 更新轻薄深靛蓝冷雾带
    tmpColA.copy(colMistBase).lerp(colMistAurora, aurora * 0.45);
    for (let i = 0; i < mistBands.length; i++) {
      const mb = mistBands[i];
      mb.offset = (mb.offset + safeDt * mb.speed * (0.75 + wind * 0.95)) % 1.0;
      mb.mat.uniforms.uOffset.value = mb.offset;
      mb.mat.uniforms.uTint.value.copy(tmpColA);
      mb.mat.uniforms.uOpacity.value = THREE.MathUtils.clamp(
        mb.baseOpacity * (0.80 + fog * 0.48 + aurora * 0.22),
        0.06,
        0.26
      );
      mb.mesh.position.x = 0.3 + smoothCamX * (0.16 - i * 0.05);
    }

    // 4. 更新远景细密星点与冰晶自发光
    crystalStars.material.uniforms.uTime.value = elapsed;
    crystalStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      0.46 + night * 0.10 + aurora * 0.24 + lightning * 0.18 - fog * 0.10,
      0.28,
      0.86
    );
    crystalAccentMat.emissiveIntensity = 0.38 + 0.12 * Math.sin(elapsed * 1.8) + aurora * 0.38;

    // 5. 更新暗河纵深微光尘
    for (let i = 0; i < farDustHandles.length; i++) {
      farDustHandles[i].update(safeDt, elapsed, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
