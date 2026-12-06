/**
 * js/world3d/layers/chenglan_town/far.js
 * 澄岚镇 · 草叶船溪街（chenglan_town）— 远景增强层（R1 + R7）
 *
 * 规范约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载高清手绘全景弧幕 assets/world3d/backdrops/chenglan_town_far.webp（fallbackType: 'town'），
 *     精准对齐澄岚水面与青石街地平线，让澄岚溪街桥巷全景在两岸屋脊与柳冠之间清晰、明朗展现
 *   - 精准按几何特征可逆掩隐原场景 z <= -24 处的 48 座低模 6 边圆锥占位远山（绝不触碰中景建筑/桥/出口/交互，dispose 100% 还原）
 *   - 温润青黛水汽薄岚山影同心弧带（克制透明，绝不遮暗全景主体）+ 暮色柔光云带 + 远岸溪桥万家暖黄灯火星点（GLSL）
 *     + 远溪延伸与两岸水波灯影反射光带（与主澄岚溪无缝衔接）+ 高空暮色水汽微光尘
 *   - 零新增 PointLight，零共享 worldTex 入 tracker.tex，热循环零 GC，dispose() 100% 清理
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
 * 构建与全景弧幕共享弧心（ARC_CENTER_Z = zPos + radius）的同心圆柱弧面，
 * 确保多层远景在任意机位与左右漫游横移下零穿模、零相交。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.24, Math.min(1.24, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制温润江南西幻青黛水汽薄岚山影贴图
 * 保持下半部山岚柔润、上半部通透，绝不遮暗澄岚全景桥巷与屋脊主体
 */
function createQingdaiMistRidgeTex(THREE, tracker, {
  seed = 211,
  peaks = [],
  baseYRatio = 0.68,
  ridgeAmp = 0.24,
  ridgeColor = '#466474',
  mistColor = '#b8d3d4',
  rimColor = '#f4d9b8',
  mistOpacity = 0.56,
  eaveHints = false,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 温婉连绵青黛山影轮廓（中央谷地略收低，给澄岚溪街远景全景留足开阔露头）
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 2.6 + seed * 0.31) * 0.20 +
      Math.sin(u * Math.PI * 6.2 + seed * 1.07) * 0.12 +
      Math.cos(u * Math.PI * 11.0 + seed * 1.91) * 0.05;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.6);
    }

    // 中央河谷微凹，保障画幅中轴桥巷与远塔明朗露头
    const centerValley = Math.exp(-Math.pow((u - 0.50) / 0.22, 2.0));
    elev -= centerValley * 0.16;

    const y = h * (baseYRatio - Math.max(-0.18, Math.min(0.42, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.22, Math.min(h * 0.88, y));
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.24, 0, h);
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.46, ridgeColor);
  bodyGrad.addColorStop(0.82, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(184, 211, 212, 0.0)');
  ctx.globalAlpha = 0.52;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 暮色暖杏山脊散射柔边
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // 3. 可选极两侧淡墨青瓦飞檐与拱桥远影（仅在左右侧翼点缀，绝不干扰中轴）
  if (eaveHints) {
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.44;
    const flankSites = [0.14, 0.21, 0.27, 0.74, 0.81, 0.88];
    for (let i = 0; i < flankSites.length; i++) {
      const sx = Math.floor(flankSites[i] * w);
      const base = ridgeYs[Math.min(w - 1, sx)] + 10;
      const rw = 16 + (i % 3) * 6;
      const rh = 11 + (i % 2) * 5;
      // 柔和双坡黛瓦屋脊剪影
      ctx.beginPath();
      ctx.moveTo(sx - rw, base + 12);
      ctx.lineTo(sx - rw * 1.12, base);
      ctx.lineTo(sx, base - rh);
      ctx.lineTo(sx + rw * 1.12, base);
      ctx.lineTo(sx + rw, base + 12);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. 绵软清溪谷底薄岚（低饱和水汽柔云，透光透气）
  for (let i = 0; i < 22; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.08 + rng() * 0.26);
    const rx = 68 + rng() * 135;
    const ry = 16 + rng() * 28;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(184, 211, 212, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.12 + rng() * 0.15);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. 四周柔边羽化遮罩（零生硬矩形边）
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
  maskY.addColorStop(0.18, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.84, 'rgba(255,255,255,1)');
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
 * 绘制无缝水平循环的暮色温润晚霞柔云带贴图
 */
function createDuskCloudBandTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusterCount = 10;
  for (let cl = 0; cl < clusterCount; cl++) {
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 64;
    const baseCy = h * (0.38 + rng() * 0.30);
    const lobes = 5 + Math.floor(rng() * 4);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 38,
        rx: 46 + rng() * 82,
        ry: 15 + rng() * 24,
        alpha: 0.14 + rng() * 0.22,
        warm: 0.42 + rng() * 0.58,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 云顶米白柔光层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.16);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 249, 238, ${(p.alpha * 1.02).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(232, 236, 244, ${(p.alpha * 0.52).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(232, 236, 244, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云腹暮金暖杏镶边层
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.30);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.92));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.92);
      gRim.addColorStop(0.0, `rgba(255, 214, 158, ${(p.alpha * p.warm * 0.78).toFixed(3)})`);
      gRim.addColorStop(0.6, `rgba(238, 178, 148, ${(p.alpha * p.warm * 0.34).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(238, 178, 148, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.22, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.78, 'rgba(255,255,255,1)');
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
 * 构建远岸溪桥与万家屋檐暖黄灯火星点（GLSL Shader Points）
 * 严格走暖黄/琥珀/蜜杏色系 + 极少柔碧萤点，拒绝刺眼冷霓虹
 */
function createDistantLanternStars(THREE, tracker, rng) {
  const clusters = [
    // 西远岸错落屋檐与溪桥灯火
    { cx: -25.5, cy: 3.4, cz: -30.2, sx: 6.8, sy: 2.2, sz: 2.0, count: 22, jadeBias: 0.08 },
    { cx: -14.8, cy: 4.2, cz: -31.0, sx: 5.8, sy: 2.6, sz: 1.8, count: 22, jadeBias: 0.06 },
    // 中远岸溪街石桥与古塔轮廓窗灯（透出肉饼摊、公会与古樟间隙）
    { cx: -3.2,  cy: 3.0, cz: -29.4, sx: 5.6, sy: 1.8, sz: 1.8, count: 18, jadeBias: 0.10 },
    { cx: 5.8,   cy: 3.6, cz: -29.8, sx: 6.4, sy: 2.3, sz: 2.0, count: 24, jadeBias: 0.10 },
    // 东远岸山麓民居与萤尾羊坡道远灯
    { cx: 16.4,  cy: 3.9, cz: -30.2, sx: 6.2, sy: 2.4, sz: 1.9, count: 22, jadeBias: 0.16 },
    { cx: 26.8,  cy: 4.4, cz: -28.8, sx: 5.8, sy: 2.5, sz: 2.0, count: 18, jadeBias: 0.18 },
    // 近远岸水巷倒影灯檐（衔接中景民居后方巷道）
    { cx: -16.5, cy: 1.8, cz: -24.4, sx: 7.5, sy: 1.1, sz: 1.2, count: 12, jadeBias: 0.05 },
    { cx: 14.5,  cy: 1.9, cz: -24.6, sx: 8.2, sy: 1.1, sz: 1.2, count: 14, jadeBias: 0.12 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const warmGold = new THREE.Color(0xffd078);
  const warmAmber = new THREE.Color(0xffaa4c);
  const softApricot = new THREE.Color(0xffe9b8);
  const softFireflyJade = new THREE.Color(0xa6e8c8);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
    const cl = clusters[cIdx];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(0.75, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick < cl.jadeBias) {
        tmpCol.copy(softFireflyJade);
      } else if (pick < 0.42) {
        tmpCol.copy(warmAmber);
      } else if (pick < 0.78) {
        tmpCol.copy(warmGold);
      } else {
        tmpCol.copy(softApricot);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.2 + rng() * 8.4;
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
      uIntensity: { value: 0.78 },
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
        float waveA = sin(uTime * aSpeed + aPhase);
        float waveB = sin(uTime * (aSpeed * 0.43) + aPhase * 1.9);
        vTwinkle = 0.66 + 0.22 * waveA + 0.12 * waveB;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(12.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (40.0 / dist) * (0.92 + 0.14 * vTwinkle), 2.0, 22.0);
        gl_Position = projectionMatrix * mvPosition;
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
        // 温润暖黄灯笼芯与柔圆晕光（无尖锐机械十字刺光）
        float core = exp(-d * d * 24.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.44;
        float alpha = clamp((core + halo) * vTwinkle * uIntensity, 0.0, 0.95);
        vec3 col = mix(vColor, vec3(1.0, 0.96, 0.86), core * 0.50);
        gl_FragColor = vec4(col * (0.92 + core * 0.34), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 构建远溪延伸水波灯影反射光带（GLSL Shader）
 * 包含：① 镇后远溪曲水反射带（z: -16.5 ~ -33.5，穿透街巷屋隙衔接远景全景溪岸）
 *       ② 主清溪东西极远端延伸水面光带（x: -44..-24 与 +24..+44，z = 6.3, y = -0.415，消除主溪水平边界）
 */
function createFarCreekReflections(THREE, tracker) {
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
      uWarmStrength: { value: 0.92 },
      uWaterDeep: { value: new THREE.Color(0x062d30) },
      uSkyReflect: { value: new THREE.Color(0x224b58) },
      uWarmGlow: { value: new THREE.Color(0xff9638) },
      uJadeGlow: { value: new THREE.Color(0x168074) },
      uOpacity: { value: 0.72 },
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
      uniform float uWarmStrength;
      uniform vec3 uWaterDeep;
      uniform vec3 uSkyReflect;
      uniform vec3 uWarmGlow;
      uniform vec3 uJadeGlow;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        float distFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

        float spd = 0.62 + uWind * 1.1;
        // 低频 X/Z 交叉涡动相位扰动，彻底打散远溪机械平行横纹
        float warpX = sin(vWorldPos.x * 0.23 + vWorldPos.z * 0.31 + uTime * 0.24) * 1.45
                    + cos(vWorldPos.x * 0.11 - vWorldPos.z * 0.19 - uTime * 0.18) * 1.15;
        float warpZ = cos(vWorldPos.x * 0.29 - vWorldPos.z * 0.27 + uTime * 0.21) * 1.35
                    + sin(vWorldPos.x * 0.17 + vWorldPos.z * 0.14 - uTime * 0.15) * 1.10;
        float px = vWorldPos.x + warpX * 0.62;
        float pz = vWorldPos.z + warpZ * 0.54;

        float rippleA = sin(pz * 2.35 + px * 0.68 + uTime * (1.45 * spd) + sin(px * 0.46 - pz * 0.38 - uTime * 0.52) * 1.55);
        float rippleB = cos(pz * 3.85 - px * 1.12 - uTime * (1.95 * spd) + sin(px * 0.82 + pz * 0.54 + uTime * 0.44) * 1.25);
        float crossPatch = 0.5 + 0.5 * sin(px * 0.34 - pz * 0.41 + uTime * 0.32) * cos(px * 0.51 + pz * 0.33 - uTime * 0.27);
        float wave = clamp(0.48 + 0.26 * rippleA + 0.18 * rippleB + (crossPatch - 0.5) * 0.24, 0.0, 1.0);

        // 沿远岸溪桥与民居分布的暖黄灯影倒影带
        float wx = vWorldPos.x + rippleA * 0.26 + warpX * 0.16;
        float colRefl = 0.0;
        colRefl += exp(-pow((wx + 21.0) * 0.22, 2.0)) * 0.82;
        colRefl += exp(-pow((wx + 8.5)  * 0.26, 2.0)) * 0.92;
        colRefl += exp(-pow((wx - 2.2)  * 0.24, 2.0)) * 0.96;
        colRefl += exp(-pow((wx - 11.4) * 0.26, 2.0)) * 0.88;
        colRefl += exp(-pow((wx - 22.0) * 0.22, 2.0)) * 0.80;

        float shimmerLine = smoothstep(0.52, 0.94, wave) * colRefl;
        float horizonBand = exp(-pow((vUv.y - 0.36 + warpZ * 0.025) * 3.6, 2.0));
        float jadeGlint = smoothstep(0.64, 0.95, 0.5 + 0.5 * sin(px * 1.28 - uTime * 1.5 + pz * 2.15 + warpX * 0.4)) * horizonBand;

        vec3 col = mix(uWaterDeep, uSkyReflect, 0.28 + 0.38 * (1.0 - vUv.y));
        col += uWarmGlow * (shimmerLine * 0.92 + horizonBand * colRefl * 0.24) * uWarmStrength;
        col += uJadeGlow * jadeGlint * (0.24 + (1.0 - uWarmStrength) * 0.22);

        float alpha = distFade * sideFade * clamp(uOpacity * (0.52 + shimmerLine * 0.36 + horizonBand * 0.16), 0.0, 0.90);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const farBandGeo = tracker.geo(new THREE.PlaneGeometry(94, 21, 1, 1));
  farBandGeo.rotateX(-Math.PI * 0.5);
  const farBand = new THREE.Mesh(farBandGeo, mat);
  farBand.position.set(0, -0.43, -24.5);

  // 主清溪东西极远端延伸水波反射光带（与主清溪 y = -0.42, z = 6.3 顺滑衔接）
  const wingGeo = tracker.geo(new THREE.PlaneGeometry(24, 6.5, 1, 1));
  wingGeo.rotateX(-Math.PI * 0.5);
  const westWing = new THREE.Mesh(wingGeo, mat);
  westWing.position.set(-34.0, -0.405, 6.3);
  const eastWing = new THREE.Mesh(wingGeo, mat);
  eastWing.position.set(34.0, -0.405, 6.3);

  const grp = new THREE.Group();
  grp.add(farBand, westWing, eastWing);
  return { group: grp, material: mat };
}

/**
 * 澄岚镇远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
export function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_town_far_layer';

  const rng = makeSeededRng(20260802);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -24 处的 48 座低模 6 边圆锥占位远山
   *    （严格按几何特征精确匹配，绝不触碰中景民居/木桥/出口/交互，dispose 100% 恢复）
   * ========================================================================== */
  const maskedFarCones = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || !obj.isMesh || !obj.geometry) continue;
      const isOldFarCone =
        obj.geometry.type === 'ConeGeometry' &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radius >= 9 &&
        obj.position &&
        obj.position.z <= -24;
      const isFarMountainBand =
        (obj.userData && obj.userData.isFarMountainPlaceholder) ||
        (obj.geometry.type === 'PlaneGeometry' &&
          obj.geometry.parameters &&
          obj.geometry.parameters.width >= 100 &&
          obj.position &&
          obj.position.z <= -24);
      if (isOldFarCone || isFarMountainBand) {
        maskedFarCones.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘全景弧幕（assets/world3d/backdrops/chenglan_town_far.webp）
   *    基准：z = -39.5, curveRadius = 60（共享同心弧心 ARC_CENTER_Z = +20.5）
   *    y = 3.6, height = 36 → 地平水岸线（v ≈ 0.395）对齐澄岚水面与石街，
   *    澄岚溪街桥巷、远岸飞檐与苍翠暮山在两岸屋脊与柳冠之间清晰、明朗展现
   * ========================================================================== */
  const ARC_CENTER_Z = 20.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 6.1, -39.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/chenglan_town_far.webp',
    fallbackType: 'town',
    width: 102,
    height: 36,
    curveRadius: ARC_CENTER_Z - (-39.5),
    fog: false,
    opacity: 0.99,
    tint: 0xfff8ee,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.78,
    parallax: 0.12,
    segsX: 40,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 暮色高空柔光云带（2 层同心弧幕 GLSL，高悬于天际绝不遮蔽远景桥巷）
   * ========================================================================== */
  const cloudTexA = createDuskCloudBandTex(THREE, tracker, 613);
  const cloudTexB = createDuskCloudBandTex(THREE, tracker, 947);

  function buildCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xfff6ea) },
        uGlowTint: { value: new THREE.Color(0xffc98e) },
        uGlowMix: { value: 0.52 },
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
        uniform vec3 uGlowTint;
        uniform float uGlowMix;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float vertFade = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
          vec3 col = mix(texel.rgb * uTint, texel.rgb * uGlowTint, (1.0 - vUv.y) * uGlowMix);
          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, offset: rng() };
  }

  const cloudBands = [];
  if (cloudTexA) {
    cloudBands.push(buildCloudBand({
      zPos: -36.4,
      yPos: 18.8,
      width: 96,
      height: 10.6,
      tex: cloudTexA,
      repeatX: 1.5,
      speed: 0.0052,
      baseOpacity: 0.34,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -34.8,
      yPos: 14.8,
      width: 90,
      height: 8.2,
      tex: cloudTexB,
      repeatX: 1.8,
      speed: 0.0078,
      baseOpacity: 0.26,
    }));
  }

  /* ==========================================================================
   * 4. 温润青黛水汽薄岚山影同心弧带（2 层低位轻透薄雾，克制透明绝不遮暗全景主体！）
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -35.8,
      yPos: 1.85,
      width: 92,
      height: 5.6,
      baseOpacity: 0.10,
      parallaxFactor: 0.20,
      dayHex: 0xc2dce2,
      duskHex: 0xb8a6b2,
      nightHex: 0x2c4260,
      texOpts: {
        seed: 419,
        baseYRatio: 0.72,
        ridgeAmp: 0.18,
        ridgeColor: '#4e6f82',
        mistColor: '#cbe0e4',
        rimColor: '#f8d8b2',
        mistOpacity: 0.42,
        eaveHints: false,
        peaks: [
          { u: 0.12, w: 0.11, h: 0.44 },
          { u: 0.88, w: 0.11, h: 0.42 },
        ],
      },
    },
    {
      zPos: -31.5,
      yPos: 1.15,
      width: 84,
      height: 4.2,
      baseOpacity: 0.07,
      parallaxFactor: 0.12,
      dayHex: 0xd0e4e6,
      duskHex: 0xc4aba4,
      nightHex: 0x243852,
      texOpts: {
        seed: 733,
        baseYRatio: 0.78,
        ridgeAmp: 0.12,
        ridgeColor: '#567484',
        mistColor: '#d8e8ea',
        rimColor: '#fce0bc',
        mistOpacity: 0.46,
        eaveHints: false,
        peaks: [
          { u: 0.14, w: 0.12, h: 0.28 },
          { u: 0.86, w: 0.12, h: 0.28 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createQingdaiMistRidgeTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(rc.duskHex),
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
      phase: i * 2.1,
    });
  }

  /* ==========================================================================
   * 5. 远岸溪桥万家暖黄灯火星点（GLSL Shader）+ 远溪延伸水波灯影反射光带
   * ========================================================================== */
  const lanternStars = createDistantLanternStars(THREE, tracker, rng);
  group.add(lanternStars.points);

  const farCreek = createFarCreekReflections(THREE, tracker);
  group.add(farCreek.group);

  // 远巷暮色水汽微光尘（温暖杏金低透明柔晕，告别死白星点）
  const farMistMotes = H.createSunbeamDustMotes(tracker, {
    count: 48,
    width: 34.0,
    height: 7.0,
    depth: 8.5,
    colors: [0xf0be72, 0xe4a454, 0xf2cf8a, 0x9ecdb8],
    size: 9,
    opacity: 0.26,
    speed: 0.22,
    seed: 801,
  });
  farMistMotes.position.set(0, 5.4, -15.8);
  group.add(farMistMotes);

  /* ==========================================================================
   * 6. 实时动态循环 update(dt, elapsed, env)（零每帧 GC）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（杜绝 update 热路径创建新对象）
  const cDayBackdrop = new THREE.Color(0xfffaf2);
  const cDuskBackdrop = new THREE.Color(0xfff0dc);
  const cNightBackdrop = new THREE.Color(0x526b96);
  const cFogDay = new THREE.Color(0xdce9e6);
  const cFogDusk = new THREE.Color(0xd4a48c);
  const cFogNight = new THREE.Color(0x233858);
  const cFlash = new THREE.Color(0xe6f2ff);

  const cCloudDay = new THREE.Color(0xfffaf2);
  const cCloudDusk = new THREE.Color(0xf2d9c6);
  const cCloudNight = new THREE.Color(0x506a94);
  const cCloudGlowDay = new THREE.Color(0xfff1d6);
  const cCloudGlowDusk = new THREE.Color(0xffbe7c);
  const cCloudGlowNight = new THREE.Color(0x7ea2d4);

  const cWaterDeepDay = new THREE.Color(0x094446);
  const cWaterDeepDusk = new THREE.Color(0x062d30);
  const cWaterDeepNight = new THREE.Color(0x031a22);
  const cSkyReflDay = new THREE.Color(0x2c6674);
  const cSkyReflDusk = new THREE.Color(0x224b58);
  const cSkyReflNight = new THREE.Color(0x122b3a);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.30);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-dt * 5.0));
    }

    // 1. 澄岚全景弧幕同步视差与明朗温润昼夜色彩（严保清晰通透、绝不发灰偏暗）
    backdropPivot.position.x = smoothCamX * 0.26;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.72);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.82);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.82);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.88);

      const hazeMix = Math.min(0.34, fog * 0.28 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.78 + sun * 0.10;
      const duskLit = 0.76;
      const nightLit = 0.38;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.12);
      backdrop.material.emissiveIntensity = emit + lightning * 0.45;
    }

    // 2. 暮色柔光云带缓行
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.84);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.50);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.86);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.80);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.68 + wind * 1.35)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.30 + dusk * 0.54 + (1 - night) * 0.10;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.58,
        cb.baseOpacity * (0.88 + fog * 0.26 + rain * 0.16) * (1 - night * 0.26) + lightning * 0.16
      );
      cb.mesh.position.x = smoothCamX * (0.22 - i * 0.04);
    }

    // 3. 青黛水汽薄岚山影（克制透明，烘托空气透视而不遮暗全景桥巷）
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.84);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.88);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.34);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.36 + mr.phase);
      mr.mat.opacity = Math.min(0.42, mr.baseOpacity * (0.86 + fog * 0.62 + rain * 0.18) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.14 + mr.phase) * 0.40;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.20 + mr.phase) * 0.06;
    }

    // 4. 远岸溪桥暖黄灯火星点闪烁
    lanternStars.material.uniforms.uTime.value = elapsed;
    const starGlow = (0.22 + dusk * 0.72 + night * 0.98) * (1.0 - fog * 0.38);
    lanternStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(starGlow, 0.14, 1.22);

    // 5. 远溪延伸水波与灯影反射带
    const uCreek = farCreek.material.uniforms;
    uCreek.uTime.value = elapsed;
    uCreek.uWind.value = wind;
    uCreek.uWarmStrength.value = THREE.MathUtils.clamp(0.28 + dusk * 0.66 + night * 0.88, 0.20, 1.18);

    tmpColA.copy(cWaterDeepDay);
    if (dusk > 0.01) tmpColA.lerp(cWaterDeepDusk, dusk * 0.84);
    if (night > 0.01) tmpColA.lerp(cWaterDeepNight, night * 0.90);
    uCreek.uWaterDeep.value.copy(tmpColA);

    tmpColB.copy(cSkyReflDay);
    if (dusk > 0.01) tmpColB.lerp(cSkyReflDusk, dusk * 0.84);
    if (night > 0.01) tmpColB.lerp(cSkyReflNight, night * 0.90);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.58);
    uCreek.uSkyReflect.value.copy(tmpColB);
    uCreek.uOpacity.value = THREE.MathUtils.clamp(0.78 - fog * 0.20, 0.42, 0.86);

    // 6. 远巷暮色微光尘
    farMistMotes.update(safeDt, elapsed, e);
  }

  function dispose() {
    for (let i = 0; i < maskedFarCones.length; i++) {
      try {
        maskedFarCones[i].obj.visible = maskedFarCones[i].prevVisible;
      } catch (_) {}
    }
    maskedFarCones.length = 0;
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
