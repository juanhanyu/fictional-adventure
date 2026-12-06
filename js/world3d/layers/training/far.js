/**
 * js/world3d/layers/training/far.js
 * 公爵府 · 砂地练武场（training）— 远景增强层（R1 / R7）
 *
 * 视觉主题：城墙旗帜苍松远景 — 雪瓷公爵府主堡侧翼、白石箭垛拱廊城墙、苍松林海与远方雪峰。
 * 规范铁律：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载高清手绘全景远景 assets/world3d/backdrops/training_far.webp（同心弧幕精确对齐地平线并确保高城塔/雪峰在树冠与矮墙上方壮阔呈现）
 *   - 可逆掩隐原场景 z <= -20 处与手绘弧幕硬穿模的低模积木主堡占位（manorSilhouette），dispose() 100% 复原
 *   - 叠加同心弧面苍松远岭与城堞雾岚层、实例化轻量摇曳城墙蓝白小旗剪影、高空无缝晨岚云带与远景微光雪岚点
 *   - 零新增 PointLight；update() 零每帧 GC；全资源由 H.createTracker() 托管释放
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
 * 确保多层远景在任意横向漫游与视角下绝不穿模或互相相交。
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
 * 绘制覆霜苍松远岭与城堞谷雾贴图（柔和四边羽化，零硬边，色系协调冷绿/雪瓷蓝/霜灰）
 */
function createPineMistRidgeTex(THREE, tracker, {
  seed = 211,
  baseYRatio = 0.62,
  ridgeAmp = 0.24,
  pineColor = '#3a5768',
  mistColor = '#d2e5f8',
  rimColor = '#eef6ff',
  mistOpacity = 0.70,
  drawPines = true,
  drawBattlements = false,
  peaks = [],
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 连续起伏山岭基线
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + seed * 0.41) * 0.22 +
      Math.sin(u * Math.PI * 7.0 + seed * 1.19) * 0.12 +
      Math.cos(u * Math.PI * 11.0 + seed * 2.13) * 0.05;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.6);
    }
    const y = h * (baseYRatio - Math.max(-0.16, Math.min(0.42, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.18, Math.min(h * 0.86, y));
  }

  // 1. 低对比冷青远岭主体（底部柔和淡入谷雾）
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
  bodyGrad.addColorStop(0.0, pineColor);
  bodyGrad.addColorStop(0.50, pineColor);
  bodyGrad.addColorStop(0.84, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(210, 229, 248, 0.0)');
  ctx.globalAlpha = 0.56;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 山脊霜光轮廓线
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // 3. 覆霜苍松针叶树冠锯齿剪影（融入山岭，绝不生硬）
  if (drawPines) {
    ctx.fillStyle = pineColor;
    ctx.globalAlpha = 0.52;
    for (let x = 22; x < w - 22; x += 9 + Math.floor(rng() * 11)) {
      const baseY = ridgeYs[x] + 5;
      const th = 14 + rng() * 24;
      const tw = 5 + rng() * 6;
      // 三层松冠剪影
      for (let tier = 0; tier < 3; tier++) {
        const ty = baseY - tier * (th * 0.28);
        const wCur = tw * (1.0 - tier * 0.24);
        const hCur = th * (0.48 - tier * 0.08);
        ctx.beginPath();
        ctx.moveTo(x - wCur, ty);
        ctx.lineTo(x, ty - hCur);
        ctx.lineTo(x + wCur, ty);
        ctx.closePath();
        ctx.fill();
      }
      // 树尖微雪高亮
      ctx.fillStyle = rimColor;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.35, baseY - th * 0.66);
      ctx.lineTo(x, baseY - th * 0.96);
      ctx.lineTo(x + tw * 0.35, baseY - th * 0.66);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pineColor;
      ctx.globalAlpha = 0.52;
    }
  }

  // 4. 可选远城堞与低矮箭垛轮廓（融入近远雾带，烘托城墙层次）
  if (drawBattlements) {
    ctx.fillStyle = pineColor;
    ctx.globalAlpha = 0.32;
    const wallTop = h * 0.54;
    ctx.fillRect(w * 0.14, wallTop, w * 0.72, h * 0.34);
    for (let x = Math.floor(w * 0.15); x < w * 0.85; x += 22) {
      ctx.fillRect(x, wallTop - 9, 12, 10);
    }
  }
  ctx.restore();

  // 5. 横向飘逸的晨岚谷雾柔云
  for (let i = 0; i < 30; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.36);
    const rx = 68 + rng() * 150;
    const ry = 16 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(210, 229, 248, 0.0)');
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

  // 6. 四周平滑柔边遮罩（零生硬矩形边界）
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
 * 绘制无缝水平循环的高空晨岚卷云贴图（RepeatWrapping 零接缝）
 */
function createSeamlessCloudBandTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusters = 10;
  for (let cl = 0; cl < clusters; cl++) {
    const baseCx = (cl / clusters) * w + (rng() - 0.5) * 64;
    const baseCy = h * (0.34 + rng() * 0.34);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 40,
        rx: 44 + rng() * 82,
        ry: 14 + rng() * 24,
        alpha: 0.16 + rng() * 0.24,
        warm: 0.30 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 云顶清亮雪白层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.16);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 253, 248, ${(p.alpha * 1.08).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(222, 238, 255, ${(p.alpha * 0.58).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(222, 238, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云底晨曦微金受光边
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.28);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(255, 232, 192, ${(p.alpha * p.warm * 0.68).toFixed(3)})`);
      gRim.addColorStop(0.60, `rgba(218, 204, 212, ${(p.alpha * p.warm * 0.28).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(218, 204, 212, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边遮罩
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
 * 绘制柔和的水平山谷晨雾贴图（衔接 3D 霜雪草坡与手绘雪堡地平线，四边羽化零硬边）
 */
function createValleyGroundMistTex(THREE, tracker, seed = 883) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 底层柔和雪白-冰青雾基带
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0.0, 'rgba(224, 238, 252, 0.0)');
  baseGrad.addColorStop(0.32, 'rgba(232, 243, 255, 0.34)');
  baseGrad.addColorStop(0.68, 'rgba(238, 244, 252, 0.56)');
  baseGrad.addColorStop(1.0, 'rgba(228, 238, 248, 0.0)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // 飘渺拉长的谷雾云絮
  for (let i = 0; i < 36; i++) {
    const cx = rng() * w;
    const cy = h * (0.28 + rng() * 0.48);
    const rx = 86 + rng() * 170;
    const ry = 22 + rng() * 44;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx);
    const warmTint = rng() > 0.65 ? '248, 244, 236' : '226, 240, 255';
    g.addColorStop(0.0, `rgba(${warmTint}, ${(0.22 + rng() * 0.22).toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${warmTint}, ${(0.09 + rng() * 0.12).toFixed(3)})`);
    g.addColorStop(1.0, `rgba(${warmTint}, 0.0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 四周柔边羽化遮罩（绝对零矩形边界）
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
  maskY.addColorStop(0.22, 'rgba(255,255,255,1)');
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
 * 构建北墙外低矮覆雪雪松灌木篱墙（z = -7.6 .. -13.6，无缝衔接雪地与 training_far.webp 远景雪松）
 * 严格压低高度（1.05m ~ 1.85m）并错落留空中央，绝不遮挡手绘白石拱廊与远山雪峰
 */
function createSnowCedarHedgerows(THREE, H, tracker) {
  const container = new THREE.Group();
  container.name = 'training_far_cedar_hedgerows';
  const animators = [];
  if (typeof H.createLayeredFoliageCluster !== 'function') {
    return { container, animators };
  }

  const hedgeSpecs = [
    // 左翼覆雪雪松低矮篱墙（与手绘堡翼雪松无缝呼应）
    { x: -20.5, z: -7.8,  w: 3.4, h: 1.75, d: 1.9, seed: 801 },
    { x: -16.8, z: -8.6,  w: 3.6, h: 1.65, d: 2.0, seed: 807 },
    { x: -12.6, z: -9.8,  w: 3.8, h: 1.52, d: 2.1, seed: 813 },
    { x: -8.8,  z: -11.4, w: 3.4, h: 1.38, d: 1.9, seed: 819 },
    // 中段贴地极低矮雪松丛（高度 <= 1.15m，绝不挡手绘拱门，仅柔化草地-雪地地平线）
    { x: -4.2,  z: -12.6, w: 3.2, h: 1.12, d: 1.7, seed: 825 },
    { x: 0.6,   z: -13.4, w: 3.4, h: 1.08, d: 1.7, seed: 831 },
    { x: 5.2,   z: -12.4, w: 3.2, h: 1.14, d: 1.7, seed: 837 },
    // 右翼覆雪雪松篱墙
    { x: 9.6,   z: -11.0, w: 3.6, h: 1.44, d: 2.0, seed: 843 },
    { x: 13.8,  z: -9.5,  w: 3.8, h: 1.62, d: 2.0, seed: 849 },
    { x: 18.0,  z: -8.4,  w: 3.6, h: 1.78, d: 1.9, seed: 855 },
    { x: 22.0,  z: -7.6,  w: 3.4, h: 1.82, d: 1.9, seed: 861 },
  ];

  for (let i = 0; i < hedgeSpecs.length; i++) {
    const hs = hedgeSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: hs.w,
      height: hs.h,
      depth: hs.d,
      layers: 6,
      swayAmp: 0.032,
      seed: hs.seed,
      withShadow: false,
    });
    cluster.position.set(hs.x, -0.04, hs.z);
    container.add(cluster);
    animators.push(cluster);
  }

  return { container, animators };
}

/**
 * 构建远景苍松雪峰晨曦微光浮尘层（零每帧 GC，烘托清晨凛冽通透的北境庄园空气感）
 */
function createDistantFrostShimmer(THREE, tracker, rng) {
  const count = 88;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const cIce = new THREE.Color(0xdaf0ff);
  const cGold = new THREE.Color(0xffe8b6);
  const cWhite = new THREE.Color(0xf8fbff);
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rng() - 0.5) * 66;
    positions[i * 3 + 1] = 2.4 + rng() * 11.2;
    positions[i * 3 + 2] = -21.5 - rng() * 11.5;

    const pick = rng();
    if (pick < 0.48) tmp.copy(cIce);
    else if (pick < 0.80) tmp.copy(cGold);
    else tmp.copy(cWhite);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;

    sizes[i] = 4.5 + rng() * 8.0;
    phases[i] = rng() * Math.PI * 2;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.58 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = aColor;
        vec3 p = position;
        p.x += sin(uTime * 0.28 + aPhase) * 0.95;
        p.y += cos(uTime * 0.36 + aPhase * 1.4) * 0.42;
        vAlpha = 0.42 + 0.58 * sin(uTime * 1.6 + aPhase * 2.3);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(12.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (38.0 / dist), 2.0, 22.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 24.0);
        float halo = smoothstep(0.5, 0.05, d) * 0.42;
        gl_FragColor = vec4(vColor, clamp((core + halo) * vAlpha * uIntensity, 0.0, 0.92));
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 砂地练武场远景增强入口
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
  group.name = 'training_far_layer';

  const rng = makeSeededRng(20260612);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -20 处与手绘弧幕硬穿模的低模积木公爵府占位（manorSilhouette）
   *    精确匹配其坐标与组特征，绝不触碰墙外红蓝枫林、野花草带、矮墙、出口与交互；
   *    dispose() 中 100% 恢复 prevVisible。
   * ========================================================================== */
  const maskedOriginals = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isGroup &&
        obj.position &&
        obj.position.z <= -20 &&
        Math.abs(obj.position.x - (-4.5)) < 1.2
      ) {
        maskedOriginals.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘全景弧幕挂载（assets/world3d/backdrops/training_far.webp）
   *    精密投影计算（camera: height=5.0, dist=14.8, lookY=2.2, fov=36）：
   *      z = -37.5, curveRadius = 56（同心弧心 ARC_CENTER_Z = +18.5）
   *      width = 78, height = 24.4, y = 7.15 →
   *        - 城墙地平线 (v≈0.21) 精确贴合 y ≈ +0.07m，无缝融于远端草地与矮墙后方；
   *        - 白石箭垛拱廊城墙 (v≈0.21..0.52) 稳立于 y = 0.07..7.6m；
   *        - 飘扬蓝白旗帜、苍松林海与远方雪峰主巅 (v≈0.54..0.72) 壮阔呈现于 y = 8.1..12.5m，
   *          清晰越过练武场后矮墙与中景树冠，在 1080p 主镜头黄金上三分之一一览无遗！
   * ========================================================================== */
  const ARC_CENTER_Z = 18.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 7.15, -37.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/training_far.webp',
    fallbackType: 'manor',
    width: 78,
    height: 24.4,
    curveRadius: ARC_CENTER_Z - (-37.5),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.68,
    parallax: 0.08,
    segsX: 40,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 高空无缝晨岚云带（2 层同心弧幕 GLSL，水平漫游，昼夜/风力/雨雾联动）
   * ========================================================================== */
  const cloudTexA = createSeamlessCloudBandTex(THREE, tracker, 613);
  const cloudTexB = createSeamlessCloudBandTex(THREE, tracker, 947);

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
        uTint: { value: new THREE.Color(0xf6faff) },
        uGlowTint: { value: new THREE.Color(0xffe2b8) },
        uGlowMix: { value: 0.36 },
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
          float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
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
      zPos: -34.6,
      yPos: 14.4,
      width: 78,
      height: 8.6,
      tex: cloudTexA,
      repeatX: 1.6,
      speed: 0.0052,
      baseOpacity: 0.38,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -32.8,
      yPos: 11.2,
      width: 74,
      height: 6.4,
      tex: cloudTexB,
      repeatX: 1.9,
      speed: 0.0082,
      baseOpacity: 0.28,
    }));
  }

  /* ==========================================================================
   * 4. 同心弧面苍松远岭与晨岚柔雾带（柔和通透，衬托手绘雪峰与白石拱廊而不遮挡主体）
   * ========================================================================== */
  const ridgeConfigs = [
    {
      // 远层苍松林岭与山谷晨雾（克制通透，增强与弧幕之间的纵深视差）
      zPos: -30.4,
      yPos: 2.15,
      width: 74,
      height: 7.4,
      baseOpacity: 0.16,
      parallaxFactor: 0.24,
      dayHex: 0xd6e8fb,
      duskHex: 0xc2a8be,
      nightHex: 0x365082,
      texOpts: {
        seed: 419,
        baseYRatio: 0.68,
        ridgeAmp: 0.20,
        pineColor: '#4c6d7e',
        mistColor: '#ddeeff',
        rimColor: '#f4f9ff',
        mistOpacity: 0.72,
        drawPines: true,
        drawBattlements: false,
        peaks: [
          { u: 0.14, w: 0.12, h: 0.34 },
          { u: 0.48, w: 0.16, h: 0.16 },
          { u: 0.78, w: 0.14, h: 0.36 },
        ],
      },
    },
    {
      // 近远层纯晨岚雪雾带（衔接雪地与远景城墙基线，零伪城堞遮挡）
      zPos: -24.4,
      yPos: 0.95,
      width: 68,
      height: 4.4,
      baseOpacity: 0.22,
      parallaxFactor: 0.12,
      dayHex: 0xe6f1fc,
      duskHex: 0xd4b6b8,
      nightHex: 0x2f4876,
      texOpts: {
        seed: 751,
        baseYRatio: 0.78,
        ridgeAmp: 0.10,
        pineColor: '#8aa8bd',
        mistColor: '#e8f3ff',
        rimColor: '#f8fbff',
        mistOpacity: 0.88,
        drawPines: false,
        drawBattlements: false,
        peaks: [],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createPineMistRidgeTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(rc.dayHex),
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
   * 5. 北墙外低矮覆雪雪松篱墙 + z = -8.5..-16.5 山谷贴地晨雾带
   *    彻底消除 3D 草地与手绘雪景弧幕之间的硬断层，同时去除悬浮脱节的 3D 城墙小旗
   * ========================================================================== */
  const hedgerows = createSnowCedarHedgerows(THREE, H, tracker);
  group.add(hedgerows.container);

  const valleyMistTexA = createValleyGroundMistTex(THREE, tracker, 883);
  const valleyMistTexB = createValleyGroundMistTex(THREE, tracker, 1217);
  const valleyMists = [];
  const valleyMistSpecs = [
    { zPos: -10.8, yPos: 0.92, width: 56, height: 2.9, baseOpacity: 0.28, tex: valleyMistTexA, phase: 0.4, parallax: 0.04 },
    { zPos: -15.8, yPos: 1.25, width: 64, height: 3.8, baseOpacity: 0.34, tex: valleyMistTexB, phase: 2.3, parallax: 0.08 },
  ];
  for (let i = 0; i < valleyMistSpecs.length; i++) {
    const vm = valleyMistSpecs[i];
    if (!vm.tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, vm.width, vm.height, ARC_CENTER_Z - vm.zPos, 28, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: vm.tex,
      color: new THREE.Color(0xeaf4ff),
      transparent: true,
      opacity: vm.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, vm.yPos, vm.zPos);
    group.add(mesh);
    valleyMists.push({
      mesh,
      mat,
      baseY: vm.yPos,
      baseOpacity: vm.baseOpacity,
      parallax: vm.parallax,
      phase: vm.phase,
    });
  }

  /* ==========================================================================
   * 6. 远景晨岚微光雪尘粒子层
   * ========================================================================== */
  const frostShimmer = createDistantFrostShimmer(THREE, tracker, rng);
  group.add(frostShimmer.points);

  /* ==========================================================================
   * 7. 动态实时更新循环 update(dt, elapsed, env) — 严守零每帧 GC
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || (meta && meta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -13.0;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 13.0;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（零每帧分配）
  const cDayBackdrop = new THREE.Color(0xf8fbff);
  const cDuskBackdrop = new THREE.Color(0xffe7cf);
  const cNightBackdrop = new THREE.Color(0x4a6aa4);
  const cFogDay = new THREE.Color(0xdeebf9);
  const cFogDusk = new THREE.Color(0xca9c94);
  const cFogNight = new THREE.Color(0x223660);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudDay = new THREE.Color(0xf6fbff);
  const cCloudDusk = new THREE.Color(0xe4cfe0);
  const cCloudNight = new THREE.Color(0x4c6ba2);
  const cCloudGlowDay = new THREE.Color(0xfff4dc);
  const cCloudGlowDusk = new THREE.Color(0xffc288);
  const cCloudGlowNight = new THREE.Color(0x7ba4e6);

  const cMistDay = new THREE.Color(0xeaf4ff);
  const cMistDusk = new THREE.Color(0xead2c8);
  const cMistNight = new THREE.Color(0x3a5488);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor !== undefined ? e.sunFactor : (1 - night * 0.85), 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength !== undefined ? e.windStrength : 0.36);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    // 同步相机横移以驱动远景弧幕与多层次雾岭视差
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

    // 1. 全景弧幕色彩、自发光与横向视差更新
    backdropPivot.position.x = smoothCamX * 0.44;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.72);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.84);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.82);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.88);

      const hazeMix = Math.min(0.42, fog * 0.34 + rain * 0.10);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.44);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.68 + sun * 0.14;
      const duskLit = 0.62;
      const nightLit = 0.34;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.16);
      backdrop.material.emissiveIntensity = emit + lightning * 0.46;
    }

    // 2. 高空无缝晨岚云带漫游与昼夜染色
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.86);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.50);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.84);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.80);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.72 + wind * 1.45)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.28 + dusk * 0.48 + (1 - night) * 0.12;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.70,
        cb.baseOpacity * (0.86 + fog * 0.34 + rain * 0.20) * (1 - night * 0.24) + lightning * 0.16
      );
      cb.mesh.position.x = smoothCamX * (0.34 - i * 0.06);
    }

    // 3. 同心弧面苍松远岭与城堞雾岚呼吸视差
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.86);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.88);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.34);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.40 + mr.phase);
      mr.mat.opacity = Math.min(0.58, mr.baseOpacity * (0.88 + fog * 0.72 + rain * 0.24) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.15 + mr.phase) * 0.42;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.24 + mr.phase) * 0.06;
    }

    // 4. 北墙外覆雪雪松篱墙轻摆与山谷贴地晨雾漂移
    for (let i = 0; i < hedgerows.animators.length; i++) {
      hedgerows.animators[i].update(elapsed, e);
    }
    tmpColA.copy(cMistDay);
    if (dusk > 0.01) tmpColA.lerp(cMistDusk, dusk * 0.82);
    if (night > 0.01) tmpColA.lerp(cMistNight, night * 0.88);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.36);
    for (let i = 0; i < valleyMists.length; i++) {
      const vm = valleyMists[i];
      vm.mat.color.copy(tmpColA);
      const drift = Math.sin(elapsed * (0.18 + wind * 0.16) + vm.phase) * 0.65;
      vm.mesh.position.x = smoothCamX * vm.parallax + drift;
      vm.mesh.position.y = vm.baseY + Math.cos(elapsed * 0.26 + vm.phase) * 0.05;
      vm.mat.opacity = Math.min(0.62, vm.baseOpacity * (0.90 + fog * 0.65 + rain * 0.22) * (1.0 - night * 0.18));
    }

    // 5. 远景晨岚微光粒子更新
    frostShimmer.material.uniforms.uTime.value = elapsed;
    const shimmerVis = (0.48 + sun * 0.32 + dusk * 0.22 - night * 0.18) * (1.0 - fog * 0.35);
    frostShimmer.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(shimmerVis, 0.14, 0.88);
  }

  function dispose() {
    for (let i = 0; i < maskedOriginals.length; i++) {
      try {
        maskedOriginals[i].obj.visible = maskedOriginals[i].prevVisible;
      } catch (_) {}
    }
    maskedOriginals.length = 0;
    hedgerows.animators.length = 0;
    valleyMists.length = 0;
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
