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

      sizes[idx] = 5.5 + rng() * 9.5;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 1.0 + rng() * 2.2;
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
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = sin(uTime * (aSpeed * 0.43) + aPhase * 1.9);
        vTwinkle = 0.58 + 0.30 * w1 + 0.14 * w2;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(8.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / dist) * (0.9 + 0.16 * vTwinkle), 2.0, 24.0);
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
 * 暗河延伸荧光倒影波光带（GLSL Shader）
 * 位于 y = -1.158, z ∈ [-5.8, -22.8]，直接基于世界坐标 vWorldPos.z 在 z = -6..-11 区间与近河水体
 * 柔和互补交叉羽化，波频与深蓝冷调完全对齐 createWaterPlane，零硬边接缝、零塑料白斑。
 */
function createFarRiverExtensionBand(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(36.0, 17.0, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.32 },
      uAuroraBoost: { value: 0.0 },
      uWaterDeep: { value: new THREE.Color(0x05152e) },
      uWaterMid: { value: new THREE.Color(0x0c3d72) },
      uVeinGlow: { value: new THREE.Color(0x38bdf8) },
      uCrestGlow: { value: new THREE.Color(0x9dd8f8) },
      uOpacity: { value: 0.88 },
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
      uniform vec3 uWaterDeep;
      uniform vec3 uWaterMid;
      uniform vec3 uVeinGlow;
      uniform vec3 uCrestGlow;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        // 直接以世界 Z 坐标做精准互补交叉羽化（近河在 z=-6.2..-11.4 淡出，远河在 z=-5.8..-11.0 淡入）
        float frontFade = smoothstep(-5.8, -11.0, vWorldPos.z);
        float farFade = smoothstep(-22.8, -19.6, vWorldPos.z);
        float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

        // 与 createWaterPlane 保持一致的解析波纹频率与流速，确保交叉带波光自然连贯
        float spd = 0.72 + uWind * 0.55;
        vec2 wp = vWorldPos.xz;
        float w1 = sin(wp.x * 1.35 + wp.y * 0.55 + uTime * (1.55 * spd));
        float w2 = cos(wp.x * -0.78 + wp.y * 1.95 - uTime * (1.25 * spd));
        float w3 = sin(wp.x * 2.6 - wp.y * 2.2 + uTime * (1.9 * spd)) * 0.45;
        float ripple = 0.5 + 0.24 * w1 + 0.20 * w2 + 0.12 * w3;

        // 呼应 secret_far.webp 暗河水面的柔和冰蓝魔力水脉与洞深微光柱（避免过曝奶牛斑）
        float wx = wp.x + w1 * 0.28;
        float veinA = exp(-pow(sin(wx * 0.36 + wp.y * 0.24 + uTime * 0.18) * 3.4, 2.0));
        float veinB = exp(-pow(cos(wx * 0.24 - wp.y * 0.38 - uTime * 0.15) * 3.8, 2.0));
        float sluiceBeam = exp(-pow((wx - 3.6) * 0.20, 2.0)) * 0.58
                         + exp(-pow((wx + 0.6) * 0.16, 2.0)) * 0.46
                         + exp(-pow((wx + 7.8) * 0.20, 2.0)) * 0.34;

        float shimmer = smoothstep(0.58, 0.94, ripple) * sluiceBeam;
        float crystalVein = (veinA * 0.50 + veinB * 0.42) * (0.60 + 0.40 * ripple);

        float depthRatio = clamp((-vWorldPos.z - 6.0) / 16.0, 0.0, 1.0);
        vec3 col = mix(uWaterDeep, uWaterMid, 0.28 + 0.34 * depthRatio);
        col += uVeinGlow * (crystalVein * 0.36 + sluiceBeam * 0.16) * (1.0 + uAuroraBoost * 0.42);
        col += uCrestGlow * (shimmer * 0.38 + crystalVein * shimmer * 0.18);

        float alpha = frontFade * farFade * sideFade * clamp(uOpacity * (0.76 + crystalVein * 0.16 + shimmer * 0.12), 0.0, 0.94);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0.3, -1.158, -14.3);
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

  // 共用地下青岩 PBR 材质（使用 worldTex.bumps/roughness，严禁把共享纹理放入 tracker.tex）
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;

  const cavernStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a263b,
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    roughnessMap: ashlarRough,
    roughness: 0.78,
    metalness: 0.10,
  }));
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263752,
    bumpMap: ashlarBump,
    bumpScale: 0.026,
    roughness: 0.68,
    metalness: 0.12,
    side: THREE.DoubleSide,
  }));
  const vaultDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x111a2b,
    roughness: 0.88,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));
  const crystalAccentMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.58,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.86,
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
    // 复用原墙体材质（不交 tracker.mat 托管，防止提前销毁原场景材质）
    const frontL = buildPiercedBackWall(THREE, tracker, {
      minX: -22.6, maxX: -4.6, minY: -0.6, maxY: 8.2,
      openings: leftOpenings, zPos: -3.12, material: found.backWallL.material,
    });
    const backL = buildPiercedBackWall(THREE, tracker, {
      minX: -22.6, maxX: -4.6, minY: -0.6, maxY: 8.2,
      openings: leftOpenings, zPos: -4.28, material: cavernStoneMat,
    });
    backL.rotation.y = Math.PI;
    // 修正反转后 X 坐标方向
    backL.scale.x = -1;
    group.add(frontL, backL);
    addWindowReveals(leftOpenings);
  }

  if (found.backWallR) {
    hideTemporarily(found.backWallR);
    const frontR = buildPiercedBackWall(THREE, tracker, {
      minX: 5.1, maxX: 22.7, minY: -0.6, maxY: 8.2,
      openings: rightOpenings, zPos: -3.12, material: found.backWallR.material,
    });
    const backR = buildPiercedBackWall(THREE, tracker, {
      minX: 5.1, maxX: 22.7, minY: -0.6, maxY: 8.2,
      openings: rightOpenings, zPos: -4.28, material: cavernStoneMat,
    });
    backR.rotation.y = Math.PI;
    backR.scale.x = -1;
    group.add(frontR, backR);
    addWindowReveals(rightOpenings);
  }

  /* ==========================================================================
   * 3. 重建高挑两翼岩窟穹顶与大阔口暗河冰洞天穹（彻底释放 hero/far 仰视视廊）
   * ========================================================================== */
  // 东西两翼通道高悬拱顶天花（y = 6.35，与后壁顶 y = 8.2 严密咬合并精确衔接 secret.js 实心拱肋与钟乳石）
  const wingVaultGeo = tracker.geo(new THREE.CylinderGeometry(6.8, 6.8, 17.6, 18, 1, true, 0, Math.PI));
  wingVaultGeo.rotateZ(Math.PI * 0.5);
  const vaultWingL = new THREE.Mesh(wingVaultGeo, vaultDarkMat);
  vaultWingL.position.set(-13.9, 6.35, 0.35);
  vaultWingL.scale.set(1.0, 0.38, 0.78);
  const vaultWingR = new THREE.Mesh(wingVaultGeo, vaultDarkMat);
  vaultWingR.position.set(14.5, 6.35, 0.35);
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
   *    基准：z = -23.0, ARC_CENTER_Z = 22.0 => curveRadius = 45.0
   *    width = 50.0, height = 24.5, y = 5.4 => y ∈ [-6.85, +17.65]
   *    画面水岸线 (v≈0.24) 精准落于 y = -0.97，无缝延展原暗河水面 (y=-1.16)
   *    上部荧光冰晶穹顶直抵 y=+17.65，完整铺满 hero 与 far 仰视机位天际
   * ========================================================================== */
  const ARC_CENTER_Z = 22.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0.3, 5.4, -23.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/secret_far.webp',
    fallbackType: 'cave',
    width: 50.0,
    height: 24.5,
    curveRadius: ARC_CENTER_Z - (-23.0),
    fog: false,
    opacity: 1.0,
    tint: 0xdff2ff,
    edgeFade: false,
    emissiveMap: null,
    emissiveIntensity: 0.78,
    parallax: 0.13,
    segsX: 38,
    segsY: 6,
    depthWrite: true,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 5. 暗河延伸荧光倒影波带（GLSL Shader，z ∈ [-10.0, -22.6], y = -1.145）
   * ========================================================================== */
  const farRiverBand = createFarRiverExtensionBand(THREE, tracker);
  group.add(farRiverBand.mesh);

  /* ==========================================================================
   * 6. 双层幽蓝地下冷雾带（同心弧幕 GLSL，水平缓行，通透烘托空间纵深）
   * ========================================================================== */
  const mistTexA = createSubterraneanMistTex(THREE, tracker, 613, 'cyan');
  const mistTexB = createSubterraneanMistTex(THREE, tracker, 887, 'deep');

  function buildMistBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 28, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0x7dd3fc) },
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
          float vertFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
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
      height: 5.2,
      tex: mistTexA,
      repeatX: 1.45,
      speed: 0.006,
      baseOpacity: 0.26,
    }));
  }
  if (mistTexB) {
    mistBands.push(buildMistBand({
      zPos: -14.8,
      yPos: -0.15,
      width: 34.0,
      height: 3.8,
      tex: mistTexB,
      repeatX: 1.75,
      speed: -0.0085,
      baseOpacity: 0.22,
    }));
  }

  /* ==========================================================================
   * 7. 远景荧光冰晶星点与暗河纵深体积冷光尘（R7）
   * ========================================================================== */
  const densityScale = isSoftware ? 0.65 : 1.0;
  const crystalStars = createCavernCrystalStars(THREE, tracker, rng, densityScale);
  group.add(crystalStars.points);

  const farDustHandles = [];
  const farDustSpecs = [
    { x: 0.3, y: 2.6, z: -7.6, w: 9.8, h: 6.4, d: 4.8, count: 68, seed: 801 },
    { x: 0.3, y: 3.4, z: -13.8, w: 14.5, h: 7.2, d: 5.2, count: 76, seed: 809 },
  ];
  for (let i = 0; i < farDustSpecs.length; i++) {
    const ds = farDustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ds.count * densityScale),
      width: ds.w,
      height: ds.h,
      depth: ds.d,
      colors: [0x7dd3fc, 0xbae6fd, 0x38bdf8, 0xe0f7ff],
      size: 21,
      opacity: 0.56,
      speed: 0.24,
      seed: ds.seed,
    });
    dm.position.set(ds.x, ds.y, ds.z);
    group.add(dm);
    farDustHandles.push(dm);
  }

  // 远景洞口深处柔和幽蓝大气背光（零 PointLight，纯加色精灵烘托空间空气透视）
  const glowDiscShared = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const cavernBackGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscShared,
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const cavernBackGlow = new THREE.Sprite(cavernBackGlowMat);
  cavernBackGlow.position.set(2.4, 2.2, -18.2);
  cavernBackGlow.scale.set(18.0, 9.5, 1);
  group.add(cavernBackGlow);

  /* ==========================================================================
   * 8. 零每帧 GC 动态更新循环 update(dt, elapsed, env) 与无损释放 dispose()
   * ========================================================================== */
  const camMinX = Number.isFinite(camMeta.minX) ? camMeta.minX : -13.0;
  const camMaxX = Number.isFinite(camMeta.maxX) ? camMeta.maxX : 13.0;
  let smoothCamX = 0;
  let hasInitCam = false;

  const colDawnBackdrop = new THREE.Color(0xe6f5ff);
  const colDuskBackdrop = new THREE.Color(0xcce2ff);
  const colNightBackdrop = new THREE.Color(0xbce6ff);
  const colFlash = new THREE.Color(0xe8f9ff);

  const colMistBase = new THREE.Color(0x7dd3fc);
  const colMistAurora = new THREE.Color(0x99f6e4);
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

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength !== undefined ? e.windStrength : 0.30);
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

    // 1. 更新地下荧光冰晶大拱洞全景弧幕（始终保持幽蓝清透，不因地下夜晚过暗）
    backdropPivot.position.x = 0.3 + smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(colDawnBackdrop);
      if (dusk > 0.01) tmpColA.lerp(colDuskBackdrop, dusk * 0.55);
      if (night > 0.01) tmpColA.lerp(colNightBackdrop, night * 0.65);
      if (lightning > 0.01) tmpColA.lerp(colFlash, lightning * 0.42);
      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const pulse = 0.96 + 0.04 * Math.sin(elapsed * 1.45);
      const baseEmit = 0.72 + aurora * 0.24 - fog * 0.06 + lightning * 0.32;
      backdrop.material.emissiveIntensity = baseEmit * pulse;
    }

    // 2. 更新暗河延展镜面荧光波带
    const uRiv = farRiverBand.material.uniforms;
    uRiv.uTime.value = elapsed;
    uRiv.uWind.value = wind;
    uRiv.uAuroraBoost.value = aurora;
    uRiv.uOpacity.value = THREE.MathUtils.clamp(0.86 - fog * 0.14 + aurora * 0.08, 0.55, 0.94);

    // 3. 更新多层幽蓝冷雾带
    tmpColA.copy(colMistBase).lerp(colMistAurora, aurora * 0.55);
    for (let i = 0; i < mistBands.length; i++) {
      const mb = mistBands[i];
      mb.offset = (mb.offset + safeDt * mb.speed * (0.75 + wind * 0.95)) % 1.0;
      mb.mat.uniforms.uOffset.value = mb.offset;
      mb.mat.uniforms.uTint.value.copy(tmpColA);
      mb.mat.uniforms.uOpacity.value = THREE.MathUtils.clamp(
        mb.baseOpacity * (0.85 + fog * 0.55 + aurora * 0.32),
        0.10,
        0.52
      );
      mb.mesh.position.x = 0.3 + smoothCamX * (0.16 - i * 0.05);
    }

    // 4. 更新远景荧光冰晶星点、冰棱自发光与深洞大气背光
    crystalStars.material.uniforms.uTime.value = elapsed;
    crystalStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      0.78 + night * 0.18 + aurora * 0.36 + lightning * 0.25 - fog * 0.16,
      0.42,
      1.35
    );
    crystalAccentMat.emissiveIntensity = 0.52 + 0.16 * Math.sin(elapsed * 1.8) + aurora * 0.55;
    cavernBackGlowMat.opacity = THREE.MathUtils.clamp(
      (0.18 + aurora * 0.16 + fog * 0.06) * (0.92 + 0.08 * Math.sin(elapsed * 1.2)),
      0.10,
      0.42
    );

    // 5. 更新暗河纵深体积冷光尘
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
