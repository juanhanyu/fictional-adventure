/**
 * js/world3d/layers/market/far.js
 * 王都 · 中央魔导材料市场（market）— 远景全景与晨光大气增强层
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、共享 worldTex 零污染、每帧零 GC、全量 tracker 释放铁律：
 *   1. 可逆掩隐 scenes/market.js 中与手绘弧幕硬穿模的低模积木天际线塔群（skylineGroup，dispose 完整还原）；
 *   2. 挂载高清手绘全景弧幕 assets/world3d/backdrops/market_far.webp（抬高放宽同心弧幕 y=13.0, w=128, h=42，
 *      确保王都蓝金大穹顶、双钟塔与晨曦雪峰从商廊屋脊上方壮阔展露，且拱桥河景精准对齐凯旋门洞）；
 *   3. 2 层无缝高空晨光/日落流云带（GLSL Shader 同心弧幕，随风速与昼夜平滑漫游）；
 *   4. 2 层低对比王都穹顶与河谷晨岚层次弧幕（柔和衔接商街屋脊与远景宫殿，绝不遮挡主穹顶）；
 *   5. 远处皇宫、钟塔与石桥暖金窗火微闪星点（GLSL Points）+ 高空晨曦柔光微尘霞带。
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
 * 与全景弧幕共享同心弧心（ARC_CENTER_Z = zPos + radius）的弧面几何体，
 * 保证任意视角与相机横移下多层远景永不穿模或互相相交。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 2) {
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
 * 绘制无缝水平循环的高空晨光/暮霭流云贴图（RepeatWrapping 零接缝）
 */
function createSeamlessCloudBandTex(THREE, tracker, { seed = 521, airy = false } = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusterCount = airy ? 9 : 12;
  for (let cl = 0; cl < clusterCount; cl++) {
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 62;
    const baseCy = h * (airy ? (0.34 + rng() * 0.34) : (0.38 + rng() * 0.30));
    const lobes = airy ? (4 + Math.floor(rng() * 4)) : (6 + Math.floor(rng() * 5));
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 140) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * (airy ? 34 : 46),
        rx: (airy ? 56 : 44) + rng() * (airy ? 94 : 78),
        ry: (airy ? 13 : 18) + rng() * (airy ? 19 : 28),
        alpha: (airy ? 0.13 : 0.17) + rng() * (airy ? 0.18 : 0.24),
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

      // 雪瓷微暖受光云顶
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.18);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 251, 244, ${(p.alpha * 1.08).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(224, 236, 255, ${(p.alpha * 0.56).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(224, 236, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 晨曦/暮光杏金云腹镶边
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.34);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.92));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.92);
      gRim.addColorStop(0.0, `rgba(255, 224, 174, ${(p.alpha * p.warm * 0.78).toFixed(3)})`);
      gRim.addColorStop(0.62, `rgba(244, 198, 178, ${(p.alpha * p.warm * 0.34).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(244, 198, 178, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下边缘柔化（左右保持无缝拼接）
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
 * 绘制低对比王都穹顶、尖塔与运河晨雾大气弧幕贴图
 */
function createCapitalMistArcTex(THREE, tracker, {
  seed = 701,
  baseYRatio = 0.68,
  ridgeColor = '#6682b5',
  mistColor = '#d4e6fb',
  rimColor = '#fff4df',
  mistOpacity = 0.78,
  withDomeSilhouettes = true,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 柔和起伏的远岸丘陵与城墙基础线
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    const wave =
      Math.sin(u * Math.PI * 2.5 + seed * 0.4) * 0.14 +
      Math.sin(u * Math.PI * 6.0 + seed * 1.1) * 0.08 +
      Math.cos(u * Math.PI * 11.0 + seed * 1.7) * 0.04;
    ridgeYs[x] = h * (baseYRatio - wave * 0.22);
  }

  // 1. 低对比城廓丘陵大气底影
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) ctx.lineTo(x, ridgeYs[x]);
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.28, 0, h);
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.55, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(212, 230, 251, 0.0)');
  ctx.globalAlpha = withDomeSilhouettes ? 0.42 : 0.26;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 低对比远方王都穹顶与纤细哥特尖塔暗示（紧贴丘陵，绝不压盖主手绘大穹顶）
  if (withDomeSilhouettes) {
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.34;
    const domes = [
      { u: 0.18, r: 22, h: 18 },
      { u: 0.36, r: 18, h: 16 },
      { u: 0.62, r: 24, h: 20 },
      { u: 0.87, r: 20, h: 18 },
    ];
    for (let i = 0; i < domes.length; i++) {
      const dm = domes[i];
      const cx = dm.u * w;
      const by = ridgeYs[Math.min(w - 1, Math.floor(cx))] + 8;
      ctx.beginPath();
      ctx.arc(cx, by - dm.h * 0.45, dm.r, Math.PI, 0);
      ctx.lineTo(cx + dm.r, by + 18);
      ctx.lineTo(cx - dm.r, by + 18);
      ctx.closePath();
      ctx.fill();
      // 穹顶纤细塔刹
      ctx.fillRect(cx - 1.5, by - dm.h * 0.45 - dm.r - 12, 3, 14);
    }

    const spires = [0.12, 0.25, 0.44, 0.54, 0.70, 0.92];
    for (let i = 0; i < spires.length; i++) {
      const sx = spires[i] * w;
      const by = ridgeYs[Math.min(w - 1, Math.floor(sx))] + 6;
      const sh = 18 + (i % 3) * 9;
      const sw = 5 + (i % 2) * 3;
      ctx.beginPath();
      ctx.moveTo(sx - sw, by + 14);
      ctx.lineTo(sx - sw * 0.6, by - sh * 0.45);
      ctx.lineTo(sx, by - sh);
      ctx.lineTo(sx + sw * 0.6, by - sh * 0.45);
      ctx.lineTo(sx + sw, by + 14);
      ctx.closePath();
      ctx.fill();
    }

    // 淡金晨曦脊线微光
    ctx.beginPath();
    for (let x = 0; x < w; x += 3) {
      if (x === 0) ctx.moveTo(x, ridgeYs[x]);
      else ctx.lineTo(x, ridgeYs[x]);
    }
    ctx.strokeStyle = rimColor;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  ctx.restore();

  // 3. 轻柔流动的晨岚雾带（横向椭圆柔云）
  const mistCount = withDomeSilhouettes ? 26 : 34;
  for (let i = 0; i < mistCount; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (withDomeSilhouettes ? (0.02 + rng() * 0.28) : (-0.12 + rng() * 0.42));
    const rx = 74 + rng() * 160;
    const ry = 16 + rng() * 32;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(212, 230, 251, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.18);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 四周柔化遮罩（零生硬矩形边）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.12, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.88, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.18, 'rgba(255,255,255,1)');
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
 * 构建王都皇宫、双钟塔、石桥与运河商廊暖金窗火微闪星点（GLSL Points）
 * 精确映射 market_far.webp 的建筑地标布局
 */
function createCapitalWindowStars(THREE, tracker, rng) {
  const clusters = [
    // 左岸河畔商廊与阶梯城屋窗火（u: 0.06..0.34）
    { cx: -36.5, cy: 10.5, cz: -34.2, sx: 8.5, sy: 4.0, sz: 1.8, count: 24, warmBias: 0.92 },
    { cx: -21.5, cy: 13.8, cz: -38.8, sx: 7.2, sy: 3.6, sz: 1.8, count: 20, warmBias: 0.88 },
    // 中央双钟塔与河桥灯柱（u: 0.42..0.58，可透过凯旋门与屋脊间隙遥望）
    { cx: -1.8, cy: 20.5, cz: -41.4, sx: 5.5, sy: 4.2, sz: 1.6, count: 22, warmBias: 0.86 },
    { cx: 2.2, cy: 9.8, cz: -41.2, sx: 11.5, sy: 1.6, sz: 1.4, count: 20, warmBias: 0.94 },
    // 右上方王都皇宫大穹顶与环廊高窗（u: 0.64..0.88，高耸于右翼拱廊屋脊之上）
    { cx: 22.5, cy: 21.8, cz: -38.4, sx: 7.5, sy: 4.5, sz: 1.8, count: 28, warmBias: 0.84 },
    { cx: 32.8, cy: 23.6, cz: -35.6, sx: 6.8, sy: 4.8, sz: 1.8, count: 30, warmBias: 0.82 },
    // 右岸河畔商铺与低矮尖顶群
    { cx: 36.2, cy: 11.2, cz: -34.4, sx: 8.0, sy: 3.6, sz: 1.6, count: 22, warmBias: 0.90 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const warmGold = new THREE.Color(0xffda85);
  const warmAmber = new THREE.Color(0xffb454);
  const ivoryGlow = new THREE.Color(0xfff4d4);
  const arcaneBlue = new THREE.Color(0x9be2ff);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(2.2, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick > cl.warmBias) tmpCol.copy(arcaneBlue);
      else if (pick < 0.36) tmpCol.copy(warmAmber);
      else if (pick < 0.74) tmpCol.copy(warmGold);
      else tmpCol.copy(ivoryGlow);

      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.5 + rng() * 9.5;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 1.0 + rng() * 2.3;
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
      uIntensity: { value: 0.72 },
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
        float wA = sin(uTime * aSpeed + aPhase);
        float wB = sin(uTime * (aSpeed * 0.48) + aPhase * 1.63);
        vTwinkle = 0.64 + 0.25 * wA + 0.14 * wB;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(14.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist) * (0.9 + 0.16 * vTwinkle), 2.0, 26.0);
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
        float core = exp(-d * d * 28.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.42;
        float flare = (exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 6.5) +
                       exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 6.5)) * 0.26;
        float alpha = clamp((core + halo + flare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), core * 0.55);
        gl_FragColor = vec4(col * (0.95 + core * 0.42), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 构建高空晨光微尘霞带（GLSL Shader 同心弧幕，呼应左侧朝阳雪山与右侧王都穹顶天际线光晕）
 */
function createDawnHazeRibbon(THREE, tracker, arcCenterZ, zPos) {
  const geo = createConcentricArcGeo(THREE, tracker, 118, 22, arcCenterZ - zPos, 32, 2);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSunColor: { value: new THREE.Color(0xffdfa6) },
      uRimColor: { value: new THREE.Color(0x9ed8ff) },
      uStrength: { value: 0.34 },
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
      uniform vec3 uSunColor;
      uniform vec3 uRimColor;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float vertFade = smoothstep(0.0, 0.26, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        // 左侧朝阳晨光晕（克制柔光，避免中央拱门区过曝）
        vec2 sunPos = vec2(0.16, 0.56);
        vec2 dp = (vUv - sunPos) * vec2(2.9, 2.0);
        float sunGlow = exp(-dot(dp, dp) * 4.8);
        // 右侧穹顶大气折射柔和光带
        vec2 domePos = vec2(0.78, 0.62);
        vec2 dd = (vUv - domePos) * vec2(2.6, 2.1);
        float domeGlow = exp(-dot(dd, dd) * 5.6) * 0.36;
        // 中央拱门上方保护衰减（防止石桥与门洞天空死白烧穿）
        float centerProtect = 1.0 - 0.62 * exp(-pow((vUv.x - 0.50) * 6.5, 2.0));
        // 缓动横向晨曦尘雾微纹
        float shimmer = 0.84 + 0.16 * sin(vUv.x * 16.0 - uTime * 0.45 + vUv.y * 6.0);
        float horizonBand = exp(-pow((vUv.y - 0.42) * 3.8, 2.0)) * 0.28;

        vec3 col = uSunColor * (sunGlow * 0.82 + horizonBand * 0.52) + uRimColor * domeGlow;
        float alpha = sideFade * vertFade * centerProtect * shimmer * uStrength * clamp(sunGlow * 0.78 + domeGlow + horizonBand, 0.0, 0.85);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 18.8, zPos);
  return { mesh, material: mat };
}

/**
 * 构建高空清晨湛蓝→冰青大气滤色幕（柔和压稳拱门上方天空高光，找回湛蓝与暖金云霞层次）
 */
function createSkyAtmosphereVeil(THREE, tracker, arcCenterZ, zPos) {
  const geo = createConcentricArcGeo(THREE, tracker, 126, 22, arcCenterZ - zPos, 32, 2);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x2867b8) },
      uMidColor: { value: new THREE.Color(0x70b8e8) },
      uHorizonColor: { value: new THREE.Color(0xf6cf92) },
      uOpacity: { value: 0.24 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        // 下缘平滑淡出，不压盖桥面与河水；上段与中段强化湛蓝→冰青→淡金过渡
        float lowerFade = smoothstep(0.0, 0.34, vUv.y);
        float upperFade = smoothstep(1.0, 0.88, vUv.y);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.05, 0.48, vUv.y));
        col = mix(col, uTopColor, smoothstep(0.42, 0.95, vUv.y));
        float alpha = sideFade * lowerFade * upperFade * uOpacity;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 24.5, zPos);
  return { mesh, material: mat };
}

/**
 * 探测并可逆掩隐 scenes/market.js 中与手绘全景弧幕穿模的低模积木远景塔群（skylineGroup）
 * 精确特征：built.group 直接子 Group，内含多座 z <= -30 且高度 >= 18 的 BoxGeometry 塔体
 */
function maskLegacySkylineGroup(built) {
  const masked = [];
  if (!built || !built.group || !Array.isArray(built.group.children)) return masked;
  const children = built.group.children;
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (!child || !child.isGroup || !Array.isArray(child.children) || child.children.length < 10) {
      continue;
    }
    let farTallBoxCount = 0;
    let farConeCount = 0;
    for (let k = 0; k < child.children.length; k++) {
      const m = child.children[k];
      if (!m || !m.isMesh || !m.geometry || !m.position) continue;
      if (m.position.z <= -30) {
        if (m.geometry.type === 'BoxGeometry' && m.geometry.parameters && m.geometry.parameters.height >= 18) {
          farTallBoxCount++;
        } else if (m.geometry.type === 'ConeGeometry') {
          farConeCount++;
        }
      }
    }
    if (farTallBoxCount >= 3 && farConeCount >= 3) {
      masked.push({ obj: child, prevVisible: child.visible });
      child.visible = false;
    }
  }
  return masked;
}

/**
 * 王都中央魔导材料市场远景增强入口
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
  group.name = 'market_far_layer';

  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆掩隐原 scenes/market.js 中 z <= -33 的 7 座低模积木远景塔（dispose 恢复）
   * ========================================================================== */
  const maskedSkyline = maskLegacySkylineGroup(built);

  /* ==========================================================================
   * 2. 抬高放宽挂载高清手绘全景弧幕（assets/world3d/backdrops/market_far.webp）
   *    基准核算（已通过 4 机位 3D 视锥投影验证）：
   *    - z = -44.0, curveRadius = 88 → 同心弧心 ARC_CENTER_Z = +44.0
   *    - width = 128, height = 42, y = 13.0 → 覆盖 y ∈ [-8.0, +34.0]
   *    - 王都蓝金大穹顶（v≈0.58..0.96）落于 y = 16.4..32.3，壮阔越过商廊屋脊投影（19.2m）
   *      且完整留在 far 镜头 33.2m 顶边之内；石拱桥与河景（y = 2.5..12.2）正对凯旋拱门洞！
   * ========================================================================== */
  const ARC_CENTER_Z = 44.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 13.0, -44.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/market_far.webp',
    fallbackType: 'market',
    width: 128,
    height: 42,
    curveRadius: ARC_CENTER_Z - (-44.0),
    fog: false,
    opacity: 0.99,
    tint: 0xd0ddef,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.24,
    parallax: 0.11,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  if (backdrop.material) {
    backdrop.material.roughness = 1.0;
    backdrop.material.metalness = 0.0;
  }
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  // 高空清晨湛蓝→冰青→暖金滤色幕（稳住拱门上方天空层次，杜绝死白烧穿）
  const skyVeil = createSkyAtmosphereVeil(THREE, tracker, ARC_CENTER_Z, -41.8);
  group.add(skyVeil.mesh);

  /* ==========================================================================
   * 3. 2 层晨光/日落高空无缝流云带（GLSL Shader 同心弧幕，零接缝风动漫游）
   * ========================================================================== */
  const cloudTexA = createSeamlessCloudBandTex(THREE, tracker, { seed: 521, airy: false });
  const cloudTexB = createSeamlessCloudBandTex(THREE, tracker, { seed: 887, airy: true });

  function buildCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity, parallaxFactor }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 34, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xf8fbff) },
        uGlowTint: { value: new THREE.Color(0xffddb3) },
        uGlowMix: { value: 0.48 },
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
          float vertFade = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.80, vUv.y);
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
    return { mesh, mat, speed, baseOpacity, parallaxFactor, offset: rng() };
  }

  const cloudBands = [];
  if (cloudTexA) {
    cloudBands.push(buildCloudBand({
      zPos: -39.6,
      yPos: 28.0,
      width: 124,
      height: 13.8,
      tex: cloudTexA,
      repeatX: 1.55,
      speed: 0.0052,
      baseOpacity: 0.24,
      parallaxFactor: 0.22,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -37.2,
      yPos: 22.8,
      width: 118,
      height: 10.6,
      tex: cloudTexB,
      repeatX: 1.85,
      speed: 0.0082,
      baseOpacity: 0.17,
      parallaxFactor: 0.17,
    }));
  }

  /* ==========================================================================
   * 4. 2 层低对比王都穹顶与河谷雾岚层次弧幕（清透控曝，绝不泛白遮糊石桥）
   * ========================================================================== */
  const mistConfigs = [
    {
      zPos: -35.0,
      yPos: 12.2,
      width: 114,
      height: 15.0,
      baseOpacity: 0.11,
      parallaxFactor: 0.19,
      dayHex: 0xa8c8eb,
      duskHex: 0xc298b2,
      nightHex: 0x2c4274,
      texOpts: {
        seed: 701,
        baseYRatio: 0.66,
        ridgeColor: '#5a78ad',
        mistColor: '#bfd8f6',
        rimColor: '#fae8c8',
        mistOpacity: 0.56,
        withDomeSilhouettes: true,
      },
    },
    {
      zPos: -28.6,
      yPos: 5.2,
      width: 102,
      height: 9.6,
      baseOpacity: 0.08,
      parallaxFactor: 0.11,
      dayHex: 0xb8d4f2,
      duskHex: 0xc89d98,
      nightHex: 0x223664,
      texOpts: {
        seed: 947,
        baseYRatio: 0.64,
        ridgeColor: '#6b88b8',
        mistColor: '#cde2fa',
        rimColor: '#f7ebd4',
        mistOpacity: 0.58,
        withDomeSilhouettes: false,
      },
    },
  ];

  const mistArcs = [];
  for (let i = 0; i < mistConfigs.length; i++) {
    const mc = mistConfigs[i];
    const tex = createCapitalMistArcTex(THREE, tracker, mc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, mc.width, mc.height, ARC_CENTER_Z - mc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(mc.dayHex),
      transparent: true,
      opacity: mc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, mc.yPos, mc.zPos);
    group.add(mesh);
    mistArcs.push({
      mesh,
      mat,
      baseY: mc.yPos,
      baseOpacity: mc.baseOpacity,
      parallaxFactor: mc.parallaxFactor,
      dayCol: new THREE.Color(mc.dayHex),
      duskCol: new THREE.Color(mc.duskHex),
      nightCol: new THREE.Color(mc.nightHex),
      phase: i * 2.1,
    });
  }

  /* ==========================================================================
   * 5. 远处钟塔、王都皇宫与石桥暖金窗火微闪星点（GLSL Points）+ 高空晨光微尘霞带
   * ========================================================================== */
  const windowStars = createCapitalWindowStars(THREE, tracker, rng);
  group.add(windowStars.points);

  const dawnRibbon = createDawnHazeRibbon(THREE, tracker, ARC_CENTER_Z, -32.4);
  group.add(dawnRibbon.mesh);

  /* ==========================================================================
   * 6. 零 GC 实时动态更新循环 update(dt, elapsed, env)
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -16.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 16.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（热循环严格零 GC；精准压低高光增益彻底消除死白烧穿）
  const cDayBackdrop = new THREE.Color(0xc8d8eb);
  const cDuskBackdrop = new THREE.Color(0xe6c8ab);
  const cNightBackdrop = new THREE.Color(0x415e96);
  const cFogDay = new THREE.Color(0xc4d8f0);
  const cFogDusk = new THREE.Color(0xc48f8a);
  const cFogNight = new THREE.Color(0x1f3258);
  const cFlash = new THREE.Color(0xd8ecfc);

  const cCloudDay = new THREE.Color(0xdde8f6);
  const cCloudDusk = new THREE.Color(0xd6bfd9);
  const cCloudNight = new THREE.Color(0x45629a);
  const cCloudGlowDay = new THREE.Color(0xf6d5a4);
  const cCloudGlowDusk = new THREE.Color(0xf5a664);
  const cCloudGlowNight = new THREE.Color(0x6e98dc);

  const cRibbonSunDay = new THREE.Color(0xf5cc88);
  const cRibbonSunDusk = new THREE.Color(0xf29656);
  const cRibbonSunNight = new THREE.Color(0x4a6eb8);
  const cRibbonRimDay = new THREE.Color(0x88c8f4);
  const cRibbonRimDusk = new THREE.Color(0xe6a0c2);
  const cRibbonRimNight = new THREE.Color(0x6498e4);

  const cSkyTopDay = new THREE.Color(0x2867b8);
  const cSkyTopDusk = new THREE.Color(0x3a4f8c);
  const cSkyTopNight = new THREE.Color(0x132145);
  const cSkyMidDay = new THREE.Color(0x70b8e8);
  const cSkyMidDusk = new THREE.Color(0xc88da2);
  const cSkyMidNight = new THREE.Color(0x213a6e);
  const cSkyHorDay = new THREE.Color(0xf6cf92);
  const cSkyHorDusk = new THREE.Color(0xf2a266);
  const cSkyHorNight = new THREE.Color(0x2d487a);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength !== undefined ? e.windStrength : 0.32);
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

    // 1. 全景弧幕视差与控曝昼夜色彩联动（漫反射+自发光精准稳控，杜绝 RGB 255 烧穿）
    backdropPivot.position.x = smoothCamX * 0.26;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.72);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.86);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.85);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.90);

      const hazeMix = Math.min(0.32, fog * 0.26 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.38);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 白天极低自发光增益（约 0.22..0.30），保证天空湛蓝、石桥与水面高光颗粒清晰细腻
      const dayLit = 0.22 + sun * 0.07;
      let emit = THREE.MathUtils.lerp(dayLit, 0.34, dusk);
      emit = THREE.MathUtils.lerp(emit, 0.28, night);
      emit *= (1.0 - fog * 0.14);
      backdrop.material.emissiveIntensity = emit + lightning * 0.36;
    }

    // 1b. 高空湛蓝→冰青→暖金大气滤色幕联动
    const uVeil = skyVeil.material.uniforms;
    tmpColA.copy(cSkyTopDay);
    if (dusk > 0.01) tmpColA.lerp(cSkyTopDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cSkyTopNight, night * 0.88);
    uVeil.uTopColor.value.copy(tmpColA);

    tmpColA.copy(cSkyMidDay);
    if (dusk > 0.01) tmpColA.lerp(cSkyMidDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cSkyMidNight, night * 0.88);
    uVeil.uMidColor.value.copy(tmpColA);

    tmpColA.copy(cSkyHorDay);
    if (dusk > 0.01) tmpColA.lerp(cSkyHorDusk, dusk * 0.82);
    if (night > 0.01) tmpColA.lerp(cSkyHorNight, night * 0.88);
    uVeil.uHorizonColor.value.copy(tmpColA);
    uVeil.uOpacity.value = THREE.MathUtils.clamp((0.25 - night * 0.10 - fog * 0.08), 0.10, 0.30);
    skyVeil.mesh.position.x = smoothCamX * 0.24;

    // 2. 2 层高空晨光/日落无缝流云带
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.86);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.45);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.86);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.82);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.7 + wind * 1.4)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.38 + dusk * 0.46 + sun * 0.12 * (1 - night);
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.46,
        cb.baseOpacity * (0.84 + fog * 0.28 + rain * 0.18) * (1 - night * 0.28) + lightning * 0.14
      );
      cb.mesh.position.x = smoothCamX * cb.parallaxFactor;
    }

    // 3. 2 层王都穹顶与河谷雾岚层次弧幕（白天轻薄通透）
    for (let i = 0; i < mistArcs.length; i++) {
      const ma = mistArcs[i];
      tmpColA.copy(ma.dayCol);
      if (dusk > 0.01) tmpColA.lerp(ma.duskCol, dusk * 0.86);
      if (night > 0.01) tmpColA.lerp(ma.nightCol, night * 0.90);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.28);
      ma.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.35 + ma.phase);
      ma.mat.opacity = Math.min(0.32, ma.baseOpacity * (0.75 + fog * 0.85 + rain * 0.22) * breathe);
      ma.mesh.position.x = smoothCamX * ma.parallaxFactor + Math.sin(elapsed * 0.15 + ma.phase) * 0.42;
      ma.mesh.position.y = ma.baseY + Math.cos(elapsed * 0.22 + ma.phase) * 0.07;
    }

    // 4. 远处皇宫、钟塔与石桥暖金窗火微闪星点（白天极克制，黄昏入夜璀璨点亮）
    windowStars.material.uniforms.uTime.value = elapsed;
    const starGlow = (0.04 + dusk * 0.72 + night * 1.12) * (1.0 - fog * 0.38);
    windowStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(starGlow, 0.03, 1.32);
    windowStars.points.position.x = smoothCamX * 0.22;

    // 5. 高空晨光微尘霞带（控曝克制，仅左侧远山与高空边缘柔和润色）
    const uRib = dawnRibbon.material.uniforms;
    uRib.uTime.value = elapsed;
    tmpColA.copy(cRibbonSunDay);
    if (dusk > 0.01) tmpColA.lerp(cRibbonSunDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cRibbonSunNight, night * 0.88);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);
    uRib.uSunColor.value.copy(tmpColA);

    tmpColB.copy(cRibbonRimDay);
    if (dusk > 0.01) tmpColB.lerp(cRibbonRimDusk, dusk * 0.80);
    if (night > 0.01) tmpColB.lerp(cRibbonRimNight, night * 0.85);
    uRib.uRimColor.value.copy(tmpColB);

    uRib.uStrength.value = THREE.MathUtils.clamp(
      (0.12 + sun * 0.06 + dusk * 0.14 - night * 0.06) * (1.0 - rain * 0.40) + lightning * 0.18,
      0.05,
      0.34
    );
    dawnRibbon.mesh.position.x = smoothCamX * 0.18;
  }

  function dispose() {
    for (let i = 0; i < maskedSkyline.length; i++) {
      try {
        maskedSkyline[i].obj.visible = maskedSkyline[i].prevVisible;
      } catch (_) {}
    }
    maskedSkyline.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
