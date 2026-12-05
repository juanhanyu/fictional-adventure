/**
 * js/world3d/layers/graveyard_manor/far.js
 * 白昼里的夜 · 西林引水渠与公爵墓园（graveyard_manor）— 远景增强层
 *
 * 规范约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - R1: 挂载手绘全景弧幕 assets/world3d/backdrops/graveyard_manor_far.webp（银月高架古引水渠与薄雾墓林）
 *         精准校准地平线与仰角，使满银月、双层石拱高架引水渠与大理石墓殿在树冠与石碑上方壮阔呈现
 *   - R1: 可逆掩隐原场景 z <= -28 处与弧幕硬穿模的低模圆锥远山与粗糙尖塔占位（绝不触碰静止日蚀盘/中景建筑/出口/交互，dispose 100% 复原）
 *   - R1/R7: 同心弧面银蓝幽雾林岭 + 远处连绵古引水渠石拱剪影 + 慢速漂移苍蓝月雾云带 + 远方水渠银月反光细带 + 远空银蓝幽雾微尘与月光斜柱
 *   - 零新增 PointLight；update() 零每帧 GC；无 DOM 时 makeSafeCanvas 优雅退化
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
 * 确保多层远景在任意视角与相机横移下永不穿模或互相相交。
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
 * 绘制银蓝幽雾墓林山脊与连绵石拱引水渠剪影贴图（四周柔边羽化，绝无硬矩形边）
 */
function createAqueductMistRidgeTex(THREE, tracker, {
  seed = 203,
  baseYRatio = 0.60,
  ridgeAmp = 0.24,
  ridgeColor = '#2a3d66',
  mistColor = '#8fb6e8',
  rimColor = '#d4e8ff',
  mistOpacity = 0.78,
  drawAqueduct = false,
  drawCypressAndObelisks = false,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 连续起伏的远山林岭轮廓 y(x)（中央略低让出全景高架渠与银月视野，两侧抬升包裹墓林）
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 2.5 + seed * 0.41) * 0.22 +
      Math.sin(u * Math.PI * 6.5 + seed * 1.19) * 0.12 +
      Math.cos(u * Math.PI * 13.0 + seed * 2.31) * 0.05;
    // 左右翼林岭略高，中左河谷微陷以呼应引水渠峡谷地形
    const valleyDip = -0.32 * Math.exp(-Math.pow((u - 0.36) / 0.18, 2));
    const rightHill = 0.42 * Math.exp(-Math.pow((u - 0.80) / 0.20, 2));
    const leftHill = 0.30 * Math.exp(-Math.pow((u - 0.14) / 0.16, 2));
    elev += valleyDip + rightHill + leftHill;

    const y = h * (baseYRatio - Math.max(-0.22, Math.min(0.44, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.18, Math.min(h * 0.84, y));
  }

  // 山岭主剪影体
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.18, 0, h);
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.50, ridgeColor);
  bodyGrad.addColorStop(0.84, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(143, 182, 232, 0.0)');
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 银月空气散射山脊微光轮廓边
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.30;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // 2. 可选：远处连绵石拱古引水渠低对比剪影（横贯左侧至中谷，呼应西林引水渠上游延伸）
  if (drawAqueduct) {
    ctx.save();
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.54;
    const deckStartX = w * 0.08;
    const deckEndX = w * 0.62;
    const spanCount = 9;
    const spanW = (deckEndX - deckStartX) / spanCount;

    // 倾斜递远的渡槽顶梁
    ctx.beginPath();
    ctx.moveTo(deckStartX, h * 0.42);
    ctx.lineTo(deckEndX, h * 0.54);
    ctx.lineTo(deckEndX, h * 0.59);
    ctx.lineTo(deckStartX, h * 0.49);
    ctx.closePath();
    ctx.fill();

    // 连绵桥墩与石拱券
    for (let i = 0; i <= spanCount; i++) {
      const t = i / spanCount;
      const px = deckStartX + t * (deckEndX - deckStartX);
      const topY = h * (0.48 + t * 0.10);
      const pierW = (11 - t * 4.2);
      ctx.fillRect(px - pierW * 0.5, topY, pierW, h - topY);

      if (i < spanCount) {
        const nextTopY = h * (0.48 + ((i + 1) / spanCount) * 0.10);
        const midX = px + spanW * 0.5;
        const archR = spanW * 0.40;
        const archY = (topY + nextTopY) * 0.5 + archR * 0.25;
        ctx.beginPath();
        ctx.moveTo(px + pierW * 0.4, topY);
        ctx.lineTo(px + spanW - pierW * 0.4, nextTopY);
        ctx.lineTo(px + spanW - pierW * 0.4, archY + archR * 0.72);
        ctx.arc(midX, archY + archR * 0.72, archR, 0, Math.PI, true);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 渡槽顶部极淡银月边缘高光
    ctx.strokeStyle = rimColor;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(deckStartX, h * 0.42);
    ctx.lineTo(deckEndX, h * 0.54);
    ctx.stroke();
    ctx.restore();
  }

  // 3. 可选：远方尖柏林与墓园方尖碑微剪影（右侧与谷缘点缀，冷冽克制）
  if (drawCypressAndObelisks) {
    ctx.save();
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.58;
    const spireCoords = [
      { u: 0.11, h: 30, w: 6, kind: 'cypress' },
      { u: 0.16, h: 38, w: 7, kind: 'cypress' },
      { u: 0.22, h: 26, w: 5, kind: 'cypress' },
      { u: 0.56, h: 24, w: 5, kind: 'cypress' },
      { u: 0.64, h: 34, w: 6, kind: 'cypress' },
      { u: 0.71, h: 42, w: 6, kind: 'obelisk' },
      { u: 0.77, h: 36, w: 7, kind: 'cypress' },
      { u: 0.84, h: 46, w: 7, kind: 'obelisk' },
      { u: 0.90, h: 32, w: 6, kind: 'cypress' },
    ];
    for (let i = 0; i < spireCoords.length; i++) {
      const sc = spireCoords[i];
      const sx = Math.floor(sc.u * w);
      const base = ridgeYs[Math.min(w - 1, sx)] + 10;
      ctx.beginPath();
      if (sc.kind === 'obelisk') {
        ctx.moveTo(sx - sc.w * 0.7, base + 14);
        ctx.lineTo(sx - sc.w * 0.45, base - sc.h * 0.75);
        ctx.lineTo(sx, base - sc.h);
        ctx.lineTo(sx + sc.w * 0.45, base - sc.h * 0.75);
        ctx.lineTo(sx + sc.w * 0.7, base + 14);
      } else {
        ctx.moveTo(sx - sc.w, base + 14);
        ctx.quadraticCurveTo(sx - sc.w * 0.85, base - sc.h * 0.48, sx, base - sc.h);
        ctx.quadraticCurveTo(sx + sc.w * 0.85, base - sc.h * 0.48, sx + sc.w, base + 14);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();

  // 4. 绵软飘散的苍蓝谷底柔雾带（多层横向椭圆软雾）
  for (let i = 0; i < 32; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.34);
    const rx = 74 + rng() * 148;
    const ry = 18 + rng() * 32;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.52, mistColor);
    g.addColorStop(1.0, 'rgba(143, 182, 232, 0.0)');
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

  // 5. 四周柔边遮罩（destination-in 确保绝无生硬矩形边）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.11, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.89, 'rgba(255,255,255,1)');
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
 * 绘制无缝水平循环的苍蓝月雾云带贴图（供高空月雾与低空谷雾漫游使用）
 */
function createSeamlessMoonMistTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusterCount = 12;
  for (let cl = 0; cl < clusterCount; cl++) {
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 60;
    const baseCy = h * (0.34 + rng() * 0.36);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 40,
        rx: 46 + rng() * 84,
        ry: 14 + rng() * 24,
        alpha: 0.14 + rng() * 0.22,
        silver: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 冷蓝幽雾主体层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.15);
      ctx.scale(1, p.ry / p.rx);
      const gMain = ctx.createRadialGradient(0, 0, p.rx * 0.06, 0, 0, p.rx);
      gMain.addColorStop(0.0, `rgba(218, 236, 255, ${(p.alpha * 1.0).toFixed(3)})`);
      gMain.addColorStop(0.55, `rgba(130, 172, 224, ${(p.alpha * 0.56).toFixed(3)})`);
      gMain.addColorStop(1.0, 'rgba(130, 172, 224, 0)');
      ctx.fillStyle = gMain;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 银月受光底缘细镶边
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.28);
      ctx.scale(1, (p.ry * 0.65) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.04, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(232, 244, 255, ${(p.alpha * p.silver * 0.68).toFixed(3)})`);
      gRim.addColorStop(0.58, `rgba(165, 200, 245, ${(p.alpha * p.silver * 0.26).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(165, 200, 245, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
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
 * 构建远方水渠银月反光细带（GLSL Shader）
 * 沿西林引水渠上游（x = -8.0, z: -13.2 ~ -34.2, y = -0.525）向谷底延伸，
 * 在涵洞拱门背后映出冷冽起伏的银月水光，无缝衔接远景高架古引水渠。
 */
function createFarAqueductSilverBand(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(7.2, 21.0, 1, 1));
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
      uWind: { value: 0.3 },
      uMoonStrength: { value: 0.92 },
      uWaterDeep: { value: new THREE.Color(0x07182c) },
      uMoonReflect: { value: new THREE.Color(0xcde6ff) },
      uMistTint: { value: new THREE.Color(0x6d98cf) },
      uOpacity: { value: 0.82 },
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
      uniform float uMoonStrength;
      uniform vec3 uWaterDeep;
      uniform vec3 uMoonReflect;
      uniform vec3 uMistTint;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        float distFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float sideFade = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);

        float spd = 0.72 + uWind * 1.1;
        float flow = vWorldPos.z * 2.4 - uTime * (2.6 * spd);
        float rippleA = sin(flow + sin(vWorldPos.x * 1.1) * 1.2);
        float rippleB = cos(vWorldPos.z * 4.8 - uTime * (3.4 * spd) + vWorldPos.x * 1.6);
        float wave = 0.5 + 0.3 * rippleA + 0.2 * rippleB;

        // 渠心纤细蜿蜒的银月反光丝带
        float cx = (vUv.x - 0.5) + rippleA * 0.035;
        float silverRibbon = exp(-cx * cx * 26.0) * smoothstep(0.44, 0.94, wave);
        float microGlint = exp(-cx * cx * 62.0) * smoothstep(0.70, 0.98, 0.5 + 0.5 * sin(vWorldPos.z * 6.2 - uTime * 3.8));
        float mistBand = exp(-pow((vUv.y - 0.28) * 3.2, 2.0));

        vec3 col = mix(uWaterDeep, uMistTint, 0.25 + 0.38 * (1.0 - vUv.y));
        col += uMoonReflect * (silverRibbon * 0.88 + microGlint * 0.65) * uMoonStrength;
        col += uMistTint * mistBand * 0.24;

        float alpha = distFade * sideFade * clamp(uOpacity * (0.50 + silverRibbon * 0.42 + mistBand * 0.16), 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(-8.0, -0.525, -23.7);
  return { mesh, material: mat };
}

/**
 * 构建远空与谷雾上方的苍蓝幽雾微尘/月光星尘（GLSL Points，零每帧 GC）
 */
function createDistantMoonSporeMotes(THREE, tracker, rng) {
  const clusters = [
    // 左远方高架引水渠拱下冷雾灵尘
    { cx: -22.0, cy: 5.5, cz: -31.0, sx: 9.0, sy: 4.5, sz: 2.8, count: 28 },
    // 中央引水渠上游峡谷与月光斜射带
    { cx: -4.5, cy: 6.2, cz: -32.2, sx: 10.5, sy: 5.0, sz: 2.6, count: 32 },
    // 右远方大理石墓林与方尖碑冷月雾光
    { cx: 16.5, cy: 6.4, cz: -31.4, sx: 11.0, sy: 4.8, sz: 2.8, count: 30 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cSilver = new THREE.Color(0xe6f2ff);
  const cIce = new THREE.Color(0x93c5fd);
  const cPaleCyan = new THREE.Color(0xbae6fd);
  const cMoonViolet = new THREE.Color(0xc7d2fe);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(1.2, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick < 0.35) tmpCol.copy(cSilver);
      else if (pick < 0.65) tmpCol.copy(cIce);
      else if (pick < 0.88) tmpCol.copy(cPaleCyan);
      else tmpCol.copy(cMoonViolet);

      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.0 + rng() * 8.5;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 0.75 + rng() * 1.45;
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
        vec3 p = position;
        p.x += sin(uTime * 0.28 + aPhase) * 0.65;
        p.y += cos(uTime * 0.34 + aPhase * 1.3) * 0.38;
        vTwinkle = 0.50 + 0.36 * sin(uTime * aSpeed + aPhase) + 0.14 * cos(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(14.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist), 2.0, 22.0);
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
        float core = exp(-d * d * 24.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.48;
        float alpha = clamp((core + halo) * vTwinkle * uIntensity, 0.0, 0.92);
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 公爵墓园与西林引水渠远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
export function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'graveyard_manor_far_layer';

  const rng = makeSeededRng(20260505);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -28 处与高清弧幕硬穿模的低模占位物
   *    - 9 座 5 边形 ConeGeometry 远山（radius >= 8, z <= -32）
   *    - 1 座 (-2.5, 0, -29) 处双构件粗糙尖塔占位组（Box + Cone）
   *    绝不触碰静止日蚀盘 (9.8, 12.2, -20.5) 及任何中景建筑、出口、交互！
   * ========================================================================== */
  const maskedFarObjects = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;

      const isLowPolyMountain =
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'ConeGeometry' &&
        obj.position &&
        obj.position.z <= -28 &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radius >= 8;

      const isLowPolySpireGroup =
        obj.isGroup &&
        obj.position &&
        Math.abs(obj.position.x - (-2.5)) < 0.8 &&
        Math.abs(obj.position.z - (-29.0)) < 1.2 &&
        Array.isArray(obj.children) &&
        obj.children.length === 2;

      if (isLowPolyMountain || isLowPolySpireGroup) {
        maskedFarObjects.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘全景弧幕（assets/world3d/backdrops/graveyard_manor_far.webp · 1600x900）
   *    同心弧心 ARC_CENTER_Z = 20.0，弧幕坐落 z = -41.0, curveRadius = 61.0
   *    height = 29.2, y = -0.1 → yBot = -14.7, yTop = +14.5：
   *      - 满银月（图 v ≈ 0.88）精确悬于 y ≈ +11.0m（稳稳高于一切树冠与主碑，且 hero 1080p 顶缘 y≈13.1m 内完整展现整轮银月）
   *      - 双层石拱高架古引水渠（v ≈ 0.45..0.82）横贯 y ≈ -1.5m..+9.2m，从涵洞与树隙后壮阔腾起
   *      - 右侧大理石墓园神殿与方尖碑（v ≈ 0.50..0.84）巍然耸立于雾林之上
   * ========================================================================== */
  const ARC_CENTER_Z = 20.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 0.35, -41.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/graveyard_manor_far.webp',
    fallbackType: 'night',
    width: 88,
    height: 28.6,
    curveRadius: ARC_CENTER_Z - (-41.0),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.74,
    parallax: 0.14,
    segsX: 40,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 慢速漂移苍蓝月雾云带（2 层同心弧幕 GLSL，高空薄云 + 谷顶冷雾带）
   * ========================================================================== */
  const mistTexA = createSeamlessMoonMistTex(THREE, tracker, 613);
  const mistTexB = createSeamlessMoonMistTex(THREE, tracker, 947);

  function buildMistCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0x9bc0ee) },
        uGlowTint: { value: new THREE.Color(0xe0f2fe) },
        uGlowMix: { value: 0.42 },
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
    return { mesh, mat, speed, baseOpacity, offset: rng() };
  }

  const mistBands = [];
  if (mistTexA) {
    // 高空银月薄云（轻盈掠过银月边缘，不遮盖圆月主体）
    mistBands.push(buildMistCloudBand({
      zPos: -36.8,
      yPos: 12.6,
      width: 84,
      height: 7.4,
      tex: mistTexA,
      repeatX: 1.65,
      speed: 0.0042,
      baseOpacity: 0.26,
    }));
  }
  if (mistTexB) {
    // 中低空苍蓝月雾带（萦绕在高架引水渠下部拱洞与墓林腰际，增强空气纵深）
    mistBands.push(buildMistCloudBand({
      zPos: -32.4,
      yPos: 2.35,
      width: 80,
      height: 6.4,
      tex: mistTexB,
      repeatX: 1.90,
      speed: 0.0068,
      baseOpacity: 0.34,
    }));
  }

  /* ==========================================================================
   * 4. 同心弧面银蓝幽雾林岭 & 远处连绵石拱引水渠剪影（z: -34.8 / -29.2）
   *    克制低透明度，使远景弧幕的银月与宏伟双层引水渠始终清朗壮阔
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -34.8,
      yPos: 1.45,
      width: 82,
      height: 9.2,
      baseOpacity: 0.25,
      parallaxFactor: 0.28,
      dayHex: 0x9bbce6,
      duskHex: 0x7c86b8,
      nightHex: 0x3b588e,
      texOpts: {
        seed: 211,
        baseYRatio: 0.62,
        ridgeAmp: 0.22,
        ridgeColor: '#2c416b',
        mistColor: '#8fb8ea',
        rimColor: '#dceeff',
        mistOpacity: 0.76,
        drawAqueduct: true,
        drawCypressAndObelisks: false,
      },
    },
    {
      zPos: -29.2,
      yPos: 0.55,
      width: 76,
      height: 6.8,
      baseOpacity: 0.24,
      parallaxFactor: 0.16,
      dayHex: 0x8eb0dc,
      duskHex: 0x6f7aa8,
      nightHex: 0x2c4574,
      texOpts: {
        seed: 547,
        baseYRatio: 0.65,
        ridgeAmp: 0.20,
        ridgeColor: '#1f3254',
        mistColor: '#7ea8dc',
        rimColor: '#cce6ff',
        mistOpacity: 0.84,
        drawAqueduct: false,
        drawCypressAndObelisks: true,
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createAqueductMistRidgeTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 32, 2);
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
      phase: i * 2.1,
    });
  }

  /* ==========================================================================
   * 5. 远方水渠银月反光细带 + 远景银月斜射柔雾光柱 + 远空幽雾灵尘
   * ========================================================================== */
  const farSilverCanal = createFarAqueductSilverBand(THREE, tracker);
  group.add(farSilverCanal.mesh);

  const farMoonMotes = createDistantMoonSporeMotes(THREE, tracker, rng);
  group.add(farMoonMotes.points);

  // 2 道自银月方向斜穿高架引水渠拱隙的极柔和银蓝月光柱（远距 z=-27，零喧宾夺主）
  const farMoonShaftA = H.createVolumetricShaft(tracker, {
    topR: 1.4,
    botR: 4.8,
    height: 19.5,
    color: 0xbfe2ff,
    opacity: 0.11,
  });
  farMoonShaftA.mesh.position.set(-1.5, 6.4, -27.5);
  farMoonShaftA.mesh.rotation.set(0.08, 0, -0.44);
  group.add(farMoonShaftA.mesh);

  const farMoonShaftB = H.createVolumetricShaft(tracker, {
    topR: 1.1,
    botR: 3.8,
    height: 17.5,
    color: 0x93c5fd,
    opacity: 0.09,
  });
  farMoonShaftB.mesh.position.set(5.2, 6.2, -26.2);
  farMoonShaftB.mesh.rotation.set(0.08, 0, -0.34);
  group.add(farMoonShaftB.mesh);

  /* ==========================================================================
   * 6. 动态更新循环 update(dt, elapsed, env)（零每帧 GC，四档气候平滑响应）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || (meta && meta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（零 GC）
  const cDayBackdrop = new THREE.Color(0xeaf4ff);
  const cDuskBackdrop = new THREE.Color(0xd5d2f2);
  const cNightBackdrop = new THREE.Color(0xd8e8ff); // 保持「白昼里的夜」冷冽高辨识度银月全景
  const cFogDay = new THREE.Color(0xc5daf2);
  const cFogDusk = new THREE.Color(0x8892be);
  const cFogNight = new THREE.Color(0x283f6c);
  const cFlash = new THREE.Color(0xe0f2fe);

  const cMistDay = new THREE.Color(0xd8ebff);
  const cMistDusk = new THREE.Color(0xa6b0da);
  const cMistNight = new THREE.Color(0x7ca4da);
  const cMistGlowDay = new THREE.Color(0xf0f8ff);
  const cMistGlowDusk = new THREE.Color(0xd4d8f8);
  const cMistGlowNight = new THREE.Color(0xcce6ff);

  const cWaterDeepDay = new THREE.Color(0x12325a);
  const cWaterDeepDusk = new THREE.Color(0x0c2142);
  const cWaterDeepNight = new THREE.Color(0x07152a);
  const cWaterMistDay = new THREE.Color(0x82b2e6);
  const cWaterMistDusk = new THREE.Color(0x6b84be);
  const cWaterMistNight = new THREE.Color(0x5282be);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.28);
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

    // 1. 全景弧幕视差跟踪与气候融合（确保夜雾中银月与高架古引水渠依然清晰壮阔）
    backdropPivot.position.x = smoothCamX * 0.44;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.65);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.85);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.78);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.86);

      // 克制雾融上限，防止 graveyard_manor 默认 fog 档把高架引水渠与银月糊没
      const hazeMix = Math.min(0.24, fog * 0.18 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.76 + sun * 0.12;
      const duskLit = 0.72;
      const nightLit = 0.78; // 银月全景夜景专属提亮，保证 1080p 壮阔可见
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.08);
      backdrop.material.emissiveIntensity = emit + lightning * 0.44;
    }

    // 2. 慢速漂移苍蓝月雾云带
    tmpColA.copy(cMistDay);
    if (dusk > 0.01) tmpColA.lerp(cMistDusk, dusk * 0.75);
    if (night > 0.01) tmpColA.lerp(cMistNight, night * 0.82);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.48);

    tmpColB.copy(cMistGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cMistGlowDusk, dusk * 0.75);
    if (night > 0.01) tmpColB.lerp(cMistGlowNight, night * 0.84);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < mistBands.length; i++) {
      const mb = mistBands[i];
      mb.offset = (mb.offset + safeDt * mb.speed * (0.65 + wind * 1.4)) % 1.0;
      mb.mat.uniforms.uOffset.value = mb.offset;
      mb.mat.uniforms.uTint.value.copy(tmpColA);
      mb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      mb.mat.uniforms.uGlowMix.value = 0.34 + night * 0.28 + dusk * 0.16;
      mb.mat.uniforms.uOpacity.value = Math.min(
        0.58,
        mb.baseOpacity * (0.85 + fog * 0.45 + rain * 0.16) + lightning * 0.14
      );
      mb.mesh.position.x = smoothCamX * (0.34 - i * 0.08);
    }

    // 3. 同心银蓝幽雾林岭与引水渠剪影呼吸视差
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.80);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.88);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.32);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.34 + mr.phase);
      mr.mat.opacity = Math.min(0.46, mr.baseOpacity * (0.86 + fog * 0.56 + rain * 0.16) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.12 + mr.phase) * 0.38;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.19 + mr.phase) * 0.06;
    }

    // 4. 远方水渠银月反光细带
    const uCan = farSilverCanal.material.uniforms;
    uCan.uTime.value = elapsed;
    uCan.uWind.value = wind;
    uCan.uMoonStrength.value = THREE.MathUtils.clamp(0.48 + dusk * 0.36 + night * 0.62 + lightning * 0.45, 0.35, 1.35);

    tmpColA.copy(cWaterDeepDay);
    if (dusk > 0.01) tmpColA.lerp(cWaterDeepDusk, dusk * 0.80);
    if (night > 0.01) tmpColA.lerp(cWaterDeepNight, night * 0.88);
    uCan.uWaterDeep.value.copy(tmpColA);

    tmpColB.copy(cWaterMistDay);
    if (dusk > 0.01) tmpColB.lerp(cWaterMistDusk, dusk * 0.78);
    if (night > 0.01) tmpColB.lerp(cWaterMistNight, night * 0.86);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.55);
    uCan.uMistTint.value.copy(tmpColB);
    uCan.uOpacity.value = THREE.MathUtils.clamp(0.84 - fog * 0.16, 0.50, 0.90);

    // 5. 远空苍蓝幽雾灵尘 & 斜射银月柔光柱
    farMoonMotes.material.uniforms.uTime.value = elapsed;
    farMoonMotes.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.42 + dusk * 0.28 + night * 0.56 + fog * 0.22) * (1.0 - rain * 0.25),
      0.22,
      1.05
    );

    const shaftCol = dusk > 0.45 ? 0xc7d2fe : (night > 0.35 ? 0xbfe2ff : 0xdbeafe);
    const shaftOpA = (0.07 + night * 0.07 + fog * 0.05 + lightning * 0.12) * (0.92 + 0.08 * Math.sin(elapsed * 0.45));
    const shaftOpB = (0.055 + night * 0.055 + fog * 0.04 + lightning * 0.10) * (0.92 + 0.08 * Math.cos(elapsed * 0.38));
    farMoonShaftA.setState(shaftCol, shaftOpA, elapsed);
    farMoonShaftB.setState(shaftCol, shaftOpB, elapsed);
  }

  function dispose() {
    for (let i = 0; i < maskedFarObjects.length; i++) {
      try {
        maskedFarObjects[i].obj.visible = maskedFarObjects[i].prevVisible;
      } catch (_) {}
    }
    maskedFarObjects.length = 0;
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
