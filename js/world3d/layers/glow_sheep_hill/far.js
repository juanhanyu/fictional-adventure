/**
 * js/world3d/layers/glow_sheep_hill/far.js
 * 《转生千金～到了异世界就要悠闲地生活》 · HD-2D 3D 场景远景增强层
 * 番外 · 萤尾羊星河山丘（glow_sheep_hill）
 *
 * 架构与视觉规范：
 *   - 严禁任何 import 语句；全部 Three.js 与辅助能力经 enhanceFar(THREE, ctx, built) 注入
 *   - R1: 挂载高清全景手绘弧幕 assets/world3d/backdrops/glow_sheep_hill_far.webp（同心弧幕精确对齐星夜雪丘地平线与银河苍穹），
 *         保持明亮通透的日系奇幻星夜色温与高发光清透度，绝不灰暗发黑
 *   - R1: 探测并可逆掩隐原场景 z <= -33 处会遮挡弧幕的平面山体剪影 / 远景占位圆锥（dispose 100% 还原 prevVisible）
 *   - R1/R7: 双层冰蓝/翠青/靛紫流转极光帷幕波带 + 双层星夜雪丘柔雾远脊 + 漫山萤尾星点呼吸粒子（GLSL Points）
 *            + 星河溪流与远方冰湖倒影光带 + 高空星辉光尘（H.createSunbeamDustMotes）
 *   - 零新增 PointLight；严禁将共享 worldTex 贴图放进 tracker.tex()；update 热循环零每帧 GC 分配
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
 * 与原场景 glow_sheep_hill.js 保持一致的山坡高度近似函数，
 * 确保漫山萤尾微光点精准伏贴在起伏山丘草坡之上，不浮空、不陷地。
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
  const dWind = Math.hypot((hx - 10.0) * 0.17, (wz + 13.6) * 0.23);
  const windmillMound = Math.exp(-dWind * dWind * 0.58) * 1.52;
  return Math.max(0.02, baseSlope + undulate + windmillMound);
}

/**
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 保证在广角 far 镜头及水平横移视差下，多层远景永不相交穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 40, segsY = 4) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.52, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.18, Math.min(1.18, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制星夜雪丘远脊与冰雾过渡带 CanvasTexture（四周柔羽化，绝无硬边）
 */
function createSnowRidgeMistTex(THREE, tracker, {
  seed = 307,
  peaks = [],
  baseYRatio = 0.64,
  ridgeAmp = 0.24,
  ridgeColor = '#28467a',
  mistColor = '#8cc2f6',
  snowRimColor = '#e2f3ff',
  mistOpacity = 0.64,
  starGlowDots = true,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + seed * 0.41) * 0.22 +
      Math.sin(u * Math.PI * 6.5 + seed * 1.19) * 0.13 +
      Math.cos(u * Math.PI * 11.0 + seed * 2.03) * 0.05;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.6);
    }

    const y = h * (baseYRatio - Math.max(-0.16, Math.min(0.42, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.18, Math.min(h * 0.86, y));
  }

  // 1. 远脊主体柔化渐变（顶部呈星光蓝靛，底部自然溶入谷雾）
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.20, 0, h);
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.50, ridgeColor);
  bodyGrad.addColorStop(0.84, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(140, 194, 246, 0.0)');
  ctx.globalAlpha = 0.60;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 雪丘星月轮廓银蓝微光边（勾勒雪脊层次且通透不发黑）
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = snowRimColor;
  ctx.globalAlpha = 0.44;
  ctx.lineWidth = 4.0;
  ctx.stroke();

  // 3. 远坡坡腹散落的极微小萤尾微光晕暗示（点缀远山纵深）
  if (starGlowDots) {
    for (let i = 0; i < 42; i++) {
      const gx = (0.08 + rng() * 0.84) * w;
      const idx = Math.max(0, Math.min(w - 1, Math.floor(gx)));
      const gy = ridgeYs[idx] + 10 + rng() * Math.max(12, h - ridgeYs[idx] - 32);
      const gr = 3.5 + rng() * 6.0;
      const g = ctx.createRadialGradient(gx, gy, 0.5, gx, gy, gr);
      const isGold = rng() > 0.35;
      g.addColorStop(0.0, isGold ? 'rgba(254, 243, 199, 0.72)' : 'rgba(167, 243, 208, 0.68)');
      g.addColorStop(1.0, 'rgba(167, 243, 208, 0.0)');
      ctx.globalAlpha = 0.45 + rng() * 0.35;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. 绵柔冰蓝谷雾飘带
  for (let i = 0; i < 26; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.28);
    const rx = 74 + rng() * 145;
    const ry = 18 + rng() * 32;
    const mg = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    mg.addColorStop(0.0, mistColor);
    mg.addColorStop(0.55, mistColor);
    mg.addColorStop(1.0, 'rgba(140, 194, 246, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.18);
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. 四周柔边遮罩（destination-in，确保绝无矩形边缘）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.10, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.90, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.14, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.82, 'rgba(255,255,255,1)');
  maskY.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskY;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建极光丝带帷幕波带（Custom GLSL Concentric Arc）
 * 冰蓝 / 翡翠青 / 靛紫 / 淡金边缘柔和流转，完全不遮蔽手绘银河，反以轻盈透光叠加史诗纵深
 */
function createAuroraCurtainBand(THREE, tracker, {
  width,
  height,
  arcCenterZ,
  zPos,
  yPos,
  phase = 0,
  colLow = 0x6ee7b7,
  colMid = 0x7dd3fc,
  colHigh = 0x818cf8,
  colRim = 0xfef08a,
  baseOpacity = 0.42,
} = {}) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, arcCenterZ - zPos, 48, 8);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: baseOpacity },
      uPhase: { value: phase },
      uWind: { value: 0.35 },
      uFlash: { value: 0 },
      uColLow: { value: new THREE.Color(colLow) },
      uColMid: { value: new THREE.Color(colMid) },
      uColHigh: { value: new THREE.Color(colHigh) },
      uColRim: { value: new THREE.Color(colRim) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      uniform float uWind;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float swaySpd = 0.24 + uWind * 0.22;
        float wave = sin(uv.x * 9.4247 + uTime * swaySpd + uPhase) * 0.95
                   + cos(uv.x * 18.8495 - uTime * (swaySpd * 0.72) + uPhase * 1.6) * 0.42;
        p.y += wave * (0.35 + uv.y * 0.65);
        p.z += sin(uv.x * 12.5663 + uTime * 0.30 + uPhase) * 0.65 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uPhase;
      uniform float uWind;
      uniform float uFlash;
      uniform vec3 uColLow;
      uniform vec3 uColMid;
      uniform vec3 uColHigh;
      uniform vec3 uColRim;
      varying vec2 vUv;

      void main() {
        float edgeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float edgeY = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.74, vUv.y);

        float spd = 0.26 + uWind * 0.18;
        // 丝绸状垂挂极光褶皱（多谐波正弦平滑干涉，无锯齿块）
        float foldA = sin(vUv.x * 22.0 + uTime * spd + uPhase);
        float foldB = sin(vUv.x * 41.0 - uTime * (spd * 1.25) + vUv.y * 2.2 + uPhase * 1.7);
        float foldC = cos(vUv.x * 68.0 + uTime * (spd * 0.65) - vUv.y * 3.1 + uPhase * 0.8);
        float curtain = 0.50 + 0.28 * foldA + 0.15 * foldB + 0.09 * foldC;

        // 弯曲丝带中心高度起伏
        float ribbonCenter = 0.34 + 0.14 * sin(vUv.x * 6.2831 + uTime * 0.18 + uPhase)
                                  + 0.06 * cos(vUv.x * 12.566 - uTime * 0.22 + uPhase);
        float dy = vUv.y - ribbonCenter;
        // 下缘收紧明亮，向上柔和拖曳渐消
        float verticalProfile = dy < 0.0
          ? exp(-dy * dy * 42.0)
          : exp(-dy * dy * 7.8);

        float rays = pow(clamp(curtain, 0.0, 1.0), 1.45);
        float lowerRim = exp(-pow((vUv.y - (ribbonCenter - 0.03)) * 16.0, 2.0)) * (0.55 + 0.45 * rays);

        vec3 col = mix(uColLow, uColMid, smoothstep(0.18, 0.54, vUv.y));
        col = mix(col, uColHigh, smoothstep(0.48, 0.88, vUv.y));
        col = mix(col, uColRim, lowerRim * 0.32);
        col += vec3(0.76, 0.90, 1.0) * uFlash * 0.35;

        float alpha = (verticalProfile * (0.38 + 0.62 * rays) + lowerRim * 0.24) * edgeX * edgeY * uOpacity;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.82));
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, yPos, zPos);
  return { mesh, mat, baseOpacity, baseY: yPos, phase };
}

/**
 * 构建漫山萤尾微光粒子群（GLSL Shader Points，柔和呼吸，GPU 驱动零每帧 CPU 负担）
 * 呼应原著《萤尾羊》：「原野上转眼开满了会走路的灯，星星点点，一直铺到看不清的地方去」
 */
function createHillsideGlowFlockPoints(THREE, tracker, rng, isSoftware) {
  const count = isSoftware ? 160 : 240;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const drifts = new Float32Array(count);

  const palette = [
    new THREE.Color(0xd9f99d), // 萤尾柔青黄
    new THREE.Color(0xfef08a), // 暖星香槟金
    new THREE.Color(0xa7f3d0), // 翡翠星萤绿
    new THREE.Color(0xbae6fd), // 冰蓝星尘
    new THREE.Color(0xfde68a), // 蜜金微光
  ];

  for (let i = 0; i < count; i++) {
    // 70% 贴山丘草坡分布如漫山萤尾羊群灯火，30% 高漂如星河微萤
    const isHillFlock = i < Math.floor(count * 0.72);
    const hx = (rng() - 0.5) * 64.0;
    const hz = isHillFlock
      ? (-10.2 - Math.pow(rng(), 0.85) * 22.0)
      : (-14.5 - rng() * 21.0);
    const groundY = sampleHillHeight(hx, hz);
    const hy = isHillFlock
      ? (groundY + 0.34 + rng() * 0.95)
      : (groundY + 1.8 + rng() * 7.2);

    positions[i * 3] = hx;
    positions[i * 3 + 1] = hy;
    positions[i * 3 + 2] = hz;

    const col = palette[isHillFlock ? (i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2) : (i % palette.length)];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;

    sizes[i] = isHillFlock ? (6.8 + rng() * 8.6) : (4.8 + rng() * 7.2);
    phases[i] = rng() * Math.PI * 2;
    speeds[i] = 0.85 + rng() * 1.65;
    drifts[i] = isHillFlock ? (0.35 + rng() * 0.75) : (0.65 + rng() * 1.35);
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.95 },
      uWind: { value: 0.32 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aDrift;
      uniform float uTime;
      uniform float uWind;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vPulse;

      void main() {
        vColor = aColor;
        float t = uTime * aSpeed + aPhase;
        vPulse = 0.56 + 0.30 * sin(t) + 0.14 * sin(t * 0.53 + aPhase);

        vec3 p = position;
        p.x += sin(uTime * 0.48 + aPhase) * aDrift * (0.7 + uWind * 0.65);
        p.y += cos(uTime * 0.62 + aPhase * 1.4) * (aDrift * 0.28);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(10.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (38.0 / dist) * (0.86 + 0.22 * vPulse), 2.5, 28.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vPulse;

      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        // 温润圆心 + 柔和光晕 + 细微十字星芒
        float core = exp(-d * d * 30.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.48;
        float flare = (exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 7.5) +
                       exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 7.5)) * 0.22;
        float alpha = clamp((core + halo + flare) * vPulse * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), core * 0.52);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 构建星河与极光在水面上的动态倒影光带（GLSL Additive Shader）
 * 1) 贴合中景星尘浅溪（y = -0.202, z = -5.1）叠映极光丝带与银河微光，彻底告别单调暗水
 * 2) 远方西侧冰湖星河倒影光带（y = 4.68, z = -31.8，嵌入谷雾与远脊之间增添远景冰湖意象）
 */
function createStarReflectionBand(THREE, tracker, {
  width,
  depth,
  x,
  y,
  z,
  baseOpacity = 0.56,
  tiltX = 0,
} = {}) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.32 },
      uOpacity: { value: baseOpacity },
      uNight: { value: 1.0 },
      uAuroraA: { value: new THREE.Color(0x6ee7b7) },
      uAuroraB: { value: new THREE.Color(0x7dd3fc) },
      uStarGold: { value: new THREE.Color(0xfef08a) },
      uFlash: { value: 0.0 },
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
      uniform float uOpacity;
      uniform float uNight;
      uniform vec3 uAuroraA;
      uniform vec3 uAuroraB;
      uniform vec3 uStarGold;
      uniform float uFlash;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float edgeY = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.76, vUv.y);

        float spd = 0.75 + uWind * 1.1;
        float w1 = sin(vWorldPos.x * 0.42 + uTime * (0.95 * spd) + vWorldPos.z * 1.4);
        float w2 = cos(vWorldPos.x * 1.15 - uTime * (1.45 * spd) + vWorldPos.z * 2.8);
        float shimmer = 0.5 + 0.3 * w1 + 0.2 * w2;

        // 柔和横向银河与极光丝带倒影（随水波微漾）
        float bandCenter = 0.5 + sin(vUv.x * 6.2831 + uTime * 0.32) * 0.16;
        float auroraBand = exp(-pow((vUv.y - bandCenter) * 3.4, 2.0));
        float sparkles = pow(max(0.0, sin(vWorldPos.x * 3.4 + uTime * 2.1) * cos(vWorldPos.z * 5.2 - uTime * 1.7)), 6.0);

        vec3 col = mix(uAuroraB, uAuroraA, 0.5 + 0.5 * sin(vUv.x * 9.0 + uTime * 0.4));
        col = mix(col, uStarGold, sparkles * 0.65);
        col += vec3(0.75, 0.90, 1.0) * uFlash * 0.4;

        float alpha = (auroraBand * (0.34 + 0.44 * shimmer) + sparkles * 0.42)
                    * edgeX * edgeY * uOpacity * (0.45 + 0.55 * uNight);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  if (tiltX) mesh.rotation.x = tiltX;
  return { mesh, mat, baseOpacity };
}

/**
 * 萤尾羊星河山丘 · 远景增强主入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
export function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'glow_sheep_hill_far_layer';
  const rng = makeSeededRng(20260309);

  /* ==========================================================================
   * 1. 可逆掩隐原场景远处与手绘银河弧幕冲突的平面剪影山体 / 占位远山
   *    （严格仅掩隐 z <= -33 的平面 ShapeGeometry 剪影或大型远景圆锥，绝不动风车/草坡/羊群/交互）
   * ========================================================================== */
  const maskedFarMeshes = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || !obj.isMesh || !obj.geometry || !obj.position) continue;
      const gType = obj.geometry.type;
      const isFlatFarMountain = gType === 'ShapeGeometry' && obj.position.z <= -33.0;
      const isFarPlaceholderCone =
        gType === 'ConeGeometry' &&
        obj.position.z <= -32.0 &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radius >= 10;
      if (isFlatFarMountain || isFarPlaceholderCone) {
        maskedFarMeshes.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景银河极光雪丘弧幕（glow_sheep_hill_far.webp）
   *    几何校核：
   *      - 共享同心弧心 ARC_CENTER_Z = 42.5, z = -43.5 => curveRadius = 86.0
   *      - width = 118, height = 46, y = 12.6 => 覆盖 y ∈ [-10.4, +35.6]
   *      - 在 hero(fov=40°) 与 far(fov=52°, 仰拍) 双镜头下完整包覆天际与苍穹，零裁边零穿模
   *      - 保持清亮通透星夜色调与充足 emissiveIntensity，绝不灰暗发黑
   * ========================================================================== */
  const ARC_CENTER_Z = 42.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 12.6, -43.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/glow_sheep_hill_far.webp',
    fallbackType: 'night',
    width: 118,
    height: 46,
    curveRadius: ARC_CENTER_Z - (-43.5),
    fog: false,
    opacity: 0.99,
    tint: 0xf4faff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.94,
    parallax: 0.14,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 多层次明亮冰蓝 / 翡翠青 / 靛紫极光帷幕波带（2 层同心弧幕 GLSL）
   *    在银河全景前轻盈摇曳流转，强化极北星夜史诗氛围而不喧宾夺主
   * ========================================================================== */
  const auroraBands = [
    createAuroraCurtainBand(THREE, tracker, {
      width: 108,
      height: 17.5,
      arcCenterZ: ARC_CENTER_Z,
      zPos: -39.6,
      yPos: 19.2,
      phase: 0.4,
      colLow: 0x6ee7b7,
      colMid: 0x7dd3fc,
      colHigh: 0x818cf8,
      colRim: 0xfef08a,
      baseOpacity: 0.34,
    }),
    createAuroraCurtainBand(THREE, tracker, {
      width: 102,
      height: 13.8,
      arcCenterZ: ARC_CENTER_Z,
      zPos: -37.4,
      yPos: 14.8,
      phase: 2.35,
      colLow: 0x93c5fd,
      colMid: 0xa7f3d0,
      colHigh: 0xa5b4fc,
      colRim: 0xe0f2fe,
      baseOpacity: 0.28,
    }),
  ];
  for (let i = 0; i < auroraBands.length; i++) {
    group.add(auroraBands[i].mesh);
  }

  /* ==========================================================================
   * 4. 双层星夜雪丘远脊柔雾过渡层（z: -36.2 / -33.8 同心弧幕）
   *    柔和衔接中景 3D 起伏草坡（z = -33 止）与手绘雪丘银河全景，严格压低高度让出漫天银河
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -36.2,
      yPos: 4.9,
      width: 98,
      height: 11.4,
      baseOpacity: 0.34,
      parallaxFactor: 0.22,
      dayHex: 0xbcd8f8,
      duskHex: 0x9d94cc,
      nightHex: 0x5c84c8,
      texOpts: {
        seed: 409,
        baseYRatio: 0.62,
        ridgeAmp: 0.24,
        ridgeColor: '#365896',
        mistColor: '#98caf8',
        snowRimColor: '#e8f6ff',
        mistOpacity: 0.66,
        starGlowDots: true,
        peaks: [
          { u: 0.14, w: 0.14, h: 0.56 },
          { u: 0.36, w: 0.15, h: 0.28 },
          { u: 0.68, w: 0.15, h: 0.52 },
          { u: 0.88, w: 0.13, h: 0.46 },
        ],
      },
    },
    {
      zPos: -33.8,
      yPos: 3.6,
      width: 92,
      height: 8.6,
      baseOpacity: 0.28,
      parallaxFactor: 0.14,
      dayHex: 0xcce4fc,
      duskHex: 0xa99ad0,
      nightHex: 0x4c74b8,
      texOpts: {
        seed: 733,
        baseYRatio: 0.66,
        ridgeAmp: 0.19,
        ridgeColor: '#2c4c86',
        mistColor: '#8ec4f6',
        snowRimColor: '#dff3ff',
        mistOpacity: 0.74,
        starGlowDots: true,
        peaks: [
          { u: 0.20, w: 0.15, h: 0.40 },
          { u: 0.52, w: 0.18, h: 0.20 },
          { u: 0.82, w: 0.14, h: 0.44 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createSnowRidgeMistTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 36, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(rc.nightHex),
      transparent: true,
      opacity: rc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, rc.yPos, rc.zPos);
    group.add(mesh);
    mistRidges.push({
      mesh,
      mat,
      baseY: rc.yPos,
      baseOpacity: rc.baseOpacity,
      parallaxFactor: rc.parallaxFactor,
      dayCol: new THREE.Color(rc.dayHex),
      duskCol: new THREE.Color(rc.duskHex),
      nightCol: new THREE.Color(rc.nightHex),
      phase: i * 1.85,
    });
  }

  /* ==========================================================================
   * 5. 漫山萤尾微光粒子群（GLSL Points 柔和呼吸）与星河冰湖/浅溪倒影光带
   * ========================================================================== */
  const hillsideFlock = createHillsideGlowFlockPoints(THREE, tracker, rng, !!isSoftware);
  group.add(hillsideFlock.points);

  // (a) 中景星尘浅溪极光银河倒影叠层（精准贴合原溪水面 y = -0.202, z = -5.1）
  const streamAuroraRefl = createStarReflectionBand(THREE, tracker, {
    width: 46,
    depth: 4.1,
    x: 0,
    y: -0.202,
    z: -5.1,
    baseOpacity: 0.52,
  });
  group.add(streamAuroraRefl.mesh);

  // (b) 远方西侧谷地冰湖星河倒影光带（微倾贴合远谷视线，在 hero 与 far 镜头中闪烁湖面星辉）
  const farIceLakeRefl = createStarReflectionBand(THREE, tracker, {
    width: 34,
    depth: 6.5,
    x: -16.5,
    y: 4.85,
    z: -32.2,
    baseOpacity: 0.42,
    tiltX: 0.14,
  });
  group.add(farIceLakeRefl.mesh);

  // 6. 远坡高空星辉微尘（H.createSunbeamDustMotes，暖金与冰蓝轻柔流转）
  const skyDust = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 56 : 88,
    width: 34,
    height: 11,
    depth: 10,
    colors: [0xfef08a, 0xbae6fd, 0xa7f3d0, 0xe0f2fe],
    size: 22,
    opacity: 0.68,
    speed: 0.24,
    seed: 917,
  });
  skyDust.position.set(0, 7.6, -18.5);
  group.add(skyDust);

  /* ==========================================================================
   * 7. 实时动态更新 update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -12.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 12.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（全清亮通透日系奇幻色域，夜间绝不发黑）
  const cBackdropDay = new THREE.Color(0xf6fbff);
  const cBackdropDusk = new THREE.Color(0xffebd6);
  const cBackdropNight = new THREE.Color(0xdcecff);
  const cFogDay = new THREE.Color(0xdbeafe);
  const cFogDusk = new THREE.Color(0xc89cb2);
  const cFogNight = new THREE.Color(0x3a5c98);
  const cFlash = new THREE.Color(0xe0f2fe);

  const cAuroraDayA = new THREE.Color(0x93c5fd);
  const cAuroraNightA = new THREE.Color(0x6ee7b7);
  const cAuroraDuskA = new THREE.Color(0xfde68a);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor ?? 1.0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.32);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    // 同步相机横移，驱动全景弧幕与柔雾雪脊的细腻视差
    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-Math.min(0.1, Math.max(0, dt)) * 5.0));
    }

    // 1. 全景银河雪丘弧幕更新（保持清亮星夜发光，严防发黑）
    backdropPivot.position.x = smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cBackdropDay);
      if (dusk > 0.01) tmpColA.lerp(cBackdropDusk, dusk * 0.65);
      if (night > 0.01) tmpColA.lerp(cBackdropNight, night * 0.80);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.80);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.85);

      const hazeMix = Math.min(0.28, fog * 0.22 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 星夜场景在夜间反而保持最高银河清透自发光（0.94），晨/暮同样澄亮
      const dayLit = 0.82 + sun * 0.10;
      const duskLit = 0.88;
      const nightLit = 0.96;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.14);
      backdrop.material.emissiveIntensity = emit + lightning * 0.45;
    }

    // 2. 双层极光帷幕波带动态流转
    const auroraVis = THREE.MathUtils.clamp(0.14 + dusk * 0.45 + night * 0.92, 0.12, 1.05) * (1.0 - fog * 0.30);
    for (let i = 0; i < auroraBands.length; i++) {
      const ab = auroraBands[i];
      const u = ab.mat.uniforms;
      u.uTime.value = elapsed;
      u.uWind.value = wind;
      u.uFlash.value = lightning;
      u.uOpacity.value = ab.baseOpacity * auroraVis * (0.90 + 0.10 * Math.sin(elapsed * 0.55 + ab.phase));
      tmpColA.copy(cAuroraDayA);
      if (dusk > 0.01) tmpColA.lerp(cAuroraDuskA, dusk * 0.65);
      if (night > 0.01) tmpColA.lerp(cAuroraNightA, night * 0.88);
      u.uColLow.value.copy(tmpColA);
      ab.mesh.position.x = smoothCamX * (0.20 - i * 0.04);
      ab.mesh.position.y = ab.baseY + Math.sin(elapsed * 0.24 + ab.phase) * 0.28;
    }

    // 3. 双层雪丘远脊柔雾动态融合
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.82);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.86);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.35);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.36 + mr.phase);
      mr.mat.opacity = Math.min(0.56, mr.baseOpacity * (0.86 + fog * 0.55 + rain * 0.18) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.12 + mr.phase) * 0.38;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.20 + mr.phase) * 0.06;
    }

    // 4. 漫山萤尾微光粒子柔和呼吸
    const uFlock = hillsideFlock.material.uniforms;
    uFlock.uTime.value = elapsed;
    uFlock.uWind.value = wind;
    uFlock.uIntensity.value = THREE.MathUtils.clamp((0.26 + dusk * 0.58 + night * 0.96) * (1.0 - fog * 0.28), 0.18, 1.18);

    // 5. 星河与冰湖倒影光带微光波纹
    const reflBoost = THREE.MathUtils.clamp(0.32 + dusk * 0.45 + night * 0.85, 0.24, 1.15) * (1.0 - fog * 0.25);
    streamAuroraRefl.mat.uniforms.uTime.value = elapsed;
    streamAuroraRefl.mat.uniforms.uWind.value = wind;
    streamAuroraRefl.mat.uniforms.uNight.value = night;
    streamAuroraRefl.mat.uniforms.uFlash.value = lightning;
    streamAuroraRefl.mat.uniforms.uOpacity.value = streamAuroraRefl.baseOpacity * reflBoost;

    farIceLakeRefl.mat.uniforms.uTime.value = elapsed * 0.85;
    farIceLakeRefl.mat.uniforms.uWind.value = wind;
    farIceLakeRefl.mat.uniforms.uNight.value = night;
    farIceLakeRefl.mat.uniforms.uFlash.value = lightning;
    farIceLakeRefl.mat.uniforms.uOpacity.value = farIceLakeRefl.baseOpacity * reflBoost;

    // 6. 高空星辉微尘
    skyDust.update(dt, elapsed, e);
  }

  function dispose() {
    for (let i = 0; i < maskedFarMeshes.length; i++) {
      try {
        maskedFarMeshes[i].obj.visible = maskedFarMeshes[i].prevVisible;
      } catch (_) {}
    }
    maskedFarMeshes.length = 0;
    auroraBands.length = 0;
    mistRidges.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
