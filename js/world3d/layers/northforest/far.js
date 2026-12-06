/**
 * js/world3d/layers/northforest/far.js
 * 澄岚北林 · 雪松魔兽幽林（northforest）— 远景增强层
 *
 * 规范约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - R1: 挂载手绘全景弧幕 assets/world3d/backdrops/northforest_far.webp（fallbackType: 'forest'），
 *         共享同心弧心精确对齐林地地平线、月夜雪岭与明月，带水平视差与寒夜月雾联动
 *   - R1: 精确识别并可逆掩隐 northforest.js 中 z <= -25 的无贴图/顶点色多层纯色雪岭山脊（createAlpineRidgeGeo@z=-31.8/-36.5）
 *         及旧版超远低模圆锥山/圆锥松带（绝不触碰林地地面、羽叶松林带 silPines、中景古松、遗迹、溪桥、石灯、爪痕碑、出口与交互；dispose 100% 恢复）
 *   - R1/R7: 3 层深幽冰蓝/暮靛雪松林海松梢寒雾同心弧带 + 2 层无缝漂移冰雾流云 GLSL
 *            + 林海深处微弱游移的冰蓝魔素萤火/星尘点阵（GLSL Shader，零每帧 GC）
 *   - 零新增 PointLight，全部自建几何/材质/纹理经 H.createTracker() 完整释放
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
 * 确保多层远景在任意视角与水平横移下永不穿模或互相相交。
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
 * 绘制深幽冰蓝 / 暮靛雪松林海与松梢寒雾天际弧带贴图
 * 包含连绵起伏雪峰轮廓、尖耸针叶雪松树冠剪影、覆霜树梢边缘光与林谷寒雾
 */
function createSnowPineHorizonTex(THREE, tracker, {
  seed = 131,
  peaks = [],
  baseYRatio = 0.60,
  ridgeAmp = 0.28,
  bodyColor = '#1c3354',
  canopyColor = '#12263e',
  mistColor = '#7cb3de',
  rimColor = '#cce6ff',
  eastGladeHint = false,
  pineDensity = 110,
  mistOpacity = 0.72,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 计算连绵林海山脊高度轮廓 y(x)（东侧 u > 0.78 缓降留出萤尾羊秘境林隙）
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + seed * 0.41) * 0.22 +
      Math.sin(u * Math.PI * 7.0 + seed * 1.19) * 0.13 +
      Math.cos(u * Math.PI * 15.0 + seed * 2.17) * 0.05;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.6);
    }

    // P0-4: 在 hero 视线主轴与界碑轴线（u ≈ 0.28..0.56）缓降留出开阔 V 形雪峰冷月视窗，令手绘雪峰与明月壮美展露
    const vistaDist = Math.abs(u - 0.42);
    if (vistaDist < 0.16) {
      const dipV = 1.0 - vistaDist / 0.16;
      elev -= dipV * dipV * 0.42;
    }

    // 右侧略微下沉形成通往萤尾羊山丘的秘境豁口
    if (u > 0.72) {
      const dip = (u - 0.72) / 0.28;
      elev -= dip * dip * 0.24;
    }

    const y = h * (baseYRatio - Math.max(-0.24, Math.min(0.46, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.16, Math.min(h * 0.88, y));
  }

  // 2. 远山雪岭与深林基底剪影
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.16, 0, h);
  bodyGrad.addColorStop(0.0, bodyColor);
  bodyGrad.addColorStop(0.50, canopyColor);
  bodyGrad.addColorStop(0.84, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(110, 168, 214, 0.0)');
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 3. 密集针叶雪松树梢锯齿剪影 + 月光覆霜顶缘
  for (let i = 0; i < pineDensity; i++) {
    const u = (i + rng() * 0.85) / pineDensity;
    const px = Math.floor(u * (w - 1));
    const base = ridgeYs[px] + 8;
    const vistaScale = Math.abs(u - 0.42) < 0.15 ? 0.40 : 1.0;
    const gladeScale = (u > 0.76 && u < 0.90) ? 0.56 : vistaScale;
    const treeH = (22 + rng() * 34) * gladeScale;
    const treeW = (7 + rng() * 11) * gladeScale;

    // 多层阶梯松冠剪影
    ctx.fillStyle = canopyColor;
    ctx.globalAlpha = 0.58 + rng() * 0.24;
    for (let tier = 0; tier < 3; tier++) {
      const ty = base - tier * (treeH * 0.28);
      const tw = treeW * (1.0 - tier * 0.22);
      const th = treeH * (0.50 - tier * 0.06);
      ctx.beginPath();
      ctx.moveTo(px - tw, ty);
      ctx.lineTo(px, ty - th);
      ctx.lineTo(px + tw, ty);
      ctx.closePath();
      ctx.fill();
    }

    // 雪松尖顶月白薄霜高光
    ctx.fillStyle = rimColor;
    ctx.globalAlpha = 0.24 + rng() * 0.16;
    ctx.beginPath();
    ctx.moveTo(px - treeW * 0.42, base - treeH * 0.62);
    ctx.lineTo(px, base - treeH * 0.96);
    ctx.lineTo(px + treeW * 0.36, base - treeH * 0.66);
    ctx.closePath();
    ctx.fill();
  }

  // 4. 远山雪脊冷蓝月晕轮廓线
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x] - 4);
    else ctx.lineTo(x, ridgeYs[x] - 4);
  }
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.26;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // 可选东侧萤光林隙微绿月霭过渡（呼应东行通往萤尾羊山丘）
  if (eastGladeHint) {
    const gx = w * 0.84;
    const gy = h * 0.58;
    const eg = ctx.createRadialGradient(gx, gy, 10, gx, gy, 155);
    eg.addColorStop(0.0, 'rgba(110, 231, 183, 0.34)');
    eg.addColorStop(0.55, 'rgba(94, 212, 198, 0.14)');
    eg.addColorStop(1.0, 'rgba(94, 212, 198, 0.0)');
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(gx, gy, 155, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. 缠绕松梢与山谷底部的冰蓝色柔雾团
  for (let i = 0; i < 32; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.02 + rng() * 0.34);
    const rx = 68 + rng() * 145;
    const ry = 18 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.12, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(124, 179, 222, 0.0)');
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

  // 6. 四周柔边羽化遮罩（杜绝任何硬矩形切边）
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
  maskY.addColorStop(0.80, 'rgba(255,255,255,1)');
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
 * 绘制无缝水平循环的寒夜月雾流云贴图（冷月银白顶缘 + 冰蓝霜霭腹层）
 */
function createFrostMistCloudTex(THREE, tracker, seed = 613) {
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
    const baseCx = (cl / clusters) * w + (rng() - 0.5) * 56;
    const baseCy = h * (0.36 + rng() * 0.34);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 40,
        rx: 46 + rng() * 88,
        ry: 14 + rng() * 24,
        alpha: 0.14 + rng() * 0.22,
        frost: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 月白冷银上雾层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.16);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(226, 242, 255, ${(p.alpha * 1.05).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(156, 204, 242, ${(p.alpha * 0.54).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(156, 204, 242, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 幽青寒雾下晕层
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.32);
      ctx.scale(1, (p.ry * 0.68) / (p.rx * 0.92));
      const gBot = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.92);
      gBot.addColorStop(0.0, `rgba(116, 186, 232, ${(p.alpha * p.frost * 0.66).toFixed(3)})`);
      gBot.addColorStop(0.6, `rgba(74, 130, 186, ${(p.alpha * p.frost * 0.28).toFixed(3)})`);
      gBot.addColorStop(1.0, 'rgba(74, 130, 186, 0)');
      ctx.fillStyle = gBot;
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
 * 构建林海深处微弱游移的冰蓝魔素萤火 / 星尘点阵（纯 GPU Shader 驱动，零每帧 GC）
 */
function createDeepForestManaFireflies(THREE, tracker, rng) {
  const clusters = [
    // 西北幽深雪松林海：冰蓝与冷青魔素星点
    { cx: -26.5, cy: 4.8, cz: -30.2, sx: 8.0, sy: 3.4, sz: 3.5, count: 24, emeraldBias: 0.08 },
    { cx: -14.2, cy: 4.2, cz: -27.4, sx: 7.5, sy: 3.0, sz: 3.2, count: 24, emeraldBias: 0.12 },
    // 中央溪谷远林雾带：冰青与月白霜尘
    { cx: -2.5, cy: 3.8, cz: -26.2, sx: 7.2, sy: 2.8, sz: 3.0, count: 26, emeraldBias: 0.18 },
    { cx: 8.6, cy: 4.1, cz: -27.5, sx: 7.0, sy: 3.0, sz: 3.2, count: 24, emeraldBias: 0.34 },
    // 东侧萤尾羊林隙方向：渐增翠绿与青白秘境萤火
    { cx: 19.5, cy: 4.6, cz: -26.8, sx: 7.8, sy: 3.2, sz: 3.4, count: 30, emeraldBias: 0.72 },
    { cx: 29.0, cy: 5.4, cz: -29.2, sx: 6.8, sy: 3.4, sz: 3.2, count: 20, emeraldBias: 0.80 },
    // 远山雪梢下方微霜星芒（严避月亮盘面高度带，绝不让星点遮挡明月！）
    { cx: 0.0, cy: 5.0, cz: -33.2, sx: 28.0, sy: 1.4, sz: 2.0, count: 24, emeraldBias: 0.15 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);
  const drifts = new Float32Array(total);

  const manaCyan = new THREE.Color(0x38bdf8);
  const frostBlue = new THREE.Color(0x7dd3fc);
  const moonSilver = new THREE.Color(0xe0f2fe);
  const gladeMint = new THREE.Color(0x6ee7b7);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
    const cl = clusters[cIdx];
    for (let k = 0; k < cl.count; k++) {
      const px = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      let py = Math.max(1.0, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      const pz = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;
      // 严禁任何萤火/星点落入明月盘面高度带（y >= 6.4 全部压回林冠雾带，杜绝星点遮月）
      if (py > 6.35 || (px > -18.5 && px < 12.5 && py > 5.75)) {
        py = 1.4 + rng() * 4.1;
      }
      positions[idx * 3] = px;
      positions[idx * 3 + 1] = py;
      positions[idx * 3 + 2] = pz;

      const pick = rng();
      if (pick < cl.emeraldBias) {
        tmpCol.copy(gladeMint);
      } else if (pick < cl.emeraldBias + 0.36) {
        tmpCol.copy(manaCyan);
      } else if (pick < cl.emeraldBias + 0.72) {
        tmpCol.copy(frostBlue);
      } else {
        tmpCol.copy(moonSilver);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.0 + rng() * 9.0;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 0.55 + rng() * 1.45;
      drifts[idx] = 0.28 + rng() * 0.78;
      idx++;
    }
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
      uIntensity: { value: 0.92 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aDrift;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vec3 p = position;
        p.x += sin(uTime * aSpeed * 0.55 + aPhase) * aDrift * 1.35;
        p.y += cos(uTime * aSpeed * 0.72 + aPhase * 1.37) * aDrift * 0.62;
        p.z += sin(uTime * aSpeed * 0.42 + aPhase * 0.83) * aDrift * 0.55;

        float pulseA = sin(uTime * (aSpeed * 1.45) + aPhase);
        float pulseB = sin(uTime * (aSpeed * 0.61) + aPhase * 2.1);
        vTwinkle = 0.46 + 0.36 * pulseA + 0.22 * pulseB;

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        float dist = max(12.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (42.0 / dist) * (0.85 + 0.22 * vTwinkle), 2.0, 24.0);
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
        float core = exp(-d * d * 30.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.46;
        float alpha = clamp((core + halo) * max(0.08, vTwinkle) * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(0.92, 0.98, 1.0), core * 0.52);
        gl_FragColor = vec4(col * (0.95 + core * 0.45), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 澄岚北林远景增强入口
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
  group.name = 'northforest_far_layer';

  const rng = makeSeededRng(20260805);

  /* ==========================================================================
   * 1. 可逆掩隐原场景远山挡板（dispose() 100% 恢复）：
   *    - 精准命中 z <= -25 的无贴图/顶点色多层纯色雪岭山脊（northforest.js createAlpineRidgeGeo:
   *      z=-31.8 width=112 & z=-36.5 width=122）
   *    - 兼容旧版 z <= -30 低模圆锥山/雪顶及旧版低模圆锥松带 InstancedMesh
   *    - 绝不触碰林地地面(z=-6, 带 map)、羽叶松林带 silPines(InstancedMesh 带 map)、
   *      林间雾面(ShaderMaterial)、中景古松、哥特遗迹、溪桥、石灯、爪痕碑、出口与交互
   * ========================================================================== */
  function hasDiffuseColorMap(material) {
    if (!material) return false;
    if (Array.isArray(material)) {
      for (let i = 0; i < material.length; i++) {
        if (material[i] && material[i].map) return true;
      }
      return false;
    }
    return !!material.map;
  }

  function isTransparentOrShaderMat(material) {
    if (!material) return false;
    if (Array.isArray(material)) {
      for (let i = 0; i < material.length; i++) {
        const m = material[i];
        if (m && (m.isShaderMaterial || m.transparent)) return true;
      }
      return false;
    }
    return !!(material.isShaderMaterial || material.transparent);
  }

  function getMeshWorldSpanX(obj) {
    const geo = obj && obj.geometry;
    if (!geo) return 0;
    if (!geo.boundingBox && typeof geo.computeBoundingBox === 'function') {
      geo.computeBoundingBox();
    }
    const sx = (obj.scale && Number.isFinite(obj.scale.x)) ? Math.abs(obj.scale.x) : 1;
    if (geo.boundingBox) {
      return (geo.boundingBox.max.x - geo.boundingBox.min.x) * sx;
    }
    if (geo.parameters && typeof geo.parameters.width === 'number') {
      return geo.parameters.width * sx;
    }
    return 0;
  }

  function getMeshWorldCenterZ(obj, parentZ) {
    const localZ = (obj && obj.position && Number.isFinite(obj.position.z)) ? obj.position.z : 0;
    const geo = obj && obj.geometry;
    let bbCenterZ = 0;
    if (geo) {
      if (!geo.boundingBox && typeof geo.computeBoundingBox === 'function') {
        geo.computeBoundingBox();
      }
      if (geo.boundingBox) {
        const sz = (obj.scale && Number.isFinite(obj.scale.z)) ? obj.scale.z : 1;
        bbCenterZ = ((geo.boundingBox.min.z + geo.boundingBox.max.z) * 0.5) * sz;
      }
    }
    return parentZ + localZ + bbCenterZ;
  }

  function isFarPureColorRidgeWall(obj, worldZ) {
    if (!obj || !obj.isMesh || obj.isInstancedMesh || !obj.geometry) return false;
    const gType = obj.geometry.type || '';
    if (gType !== 'PlaneGeometry' && gType !== 'ExtrudeGeometry' && gType !== 'BufferGeometry') return false;
    if (worldZ > -25) return false;
    if (hasDiffuseColorMap(obj.material) || isTransparentOrShaderMat(obj.material)) return false;
    return getMeshWorldSpanX(obj) > 20;
  }

  const maskedFarCones = [];
  function scanAndMaskFarBlockers(container, parentZ = 0, depth = 0) {
    if (!container || !Array.isArray(container.children) || depth > 2) return;
    const children = container.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || obj === group) continue;
      if (obj.isMesh) {
        const worldZ = getMeshWorldCenterZ(obj, parentZ);
        const isFarMountainCone =
          !obj.isInstancedMesh &&
          obj.geometry &&
          obj.geometry.type === 'ConeGeometry' &&
          worldZ <= -30;
        const isFarSilhouettePineCones =
          obj.isInstancedMesh &&
          obj.geometry &&
          obj.geometry.type === 'ConeGeometry' &&
          obj.geometry.parameters &&
          obj.geometry.parameters.height >= 8;
        if (isFarMountainCone || isFarSilhouettePineCones || isFarPureColorRidgeWall(obj, worldZ)) {
          maskedFarCones.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        }
      } else if (obj.isGroup && depth < 2 && obj.name !== 'northforest_far_layer') {
        if (Math.abs(obj.position.x) < 0.01 && Math.abs(obj.position.y) < 0.01 && Math.abs(obj.position.z) < 0.01) {
          scanAndMaskFarBlockers(obj, parentZ + (obj.position.z || 0), depth + 1);
        }
      }
    }
  }
  if (built && built.group) {
    scanAndMaskFarBlockers(built.group, 0, 0);
  }

  /* ==========================================================================
   * 2. 高清手绘雪松林海与远山冰雾全景弧幕（northforest_far.webp · 1600x900 = 16:9）
   *    严格守恒原图物理宽高比 (width / height) === (16/9) * (spanU / spanV)（误差 < 0.1%）：
   *      - u ∈ [0.22, 1.00]（spanU = 0.78），v ∈ [0.34, 1.00]（spanV = 0.66，裁去地平线下不可见林底）；
   *      - width = 45.2, height = 21.5 -> meshAR = 2.1023 vs physAR = 2.1010（彻底根治 4:1 UFO 压扁月！）；
   *      - pivot 抬升至 y = +1.8m、基准 x = -8.8 + smoothCamX * 0.60（叠加 mesh parallax 0.12 = 0.72 远景视差），
   *        令正圆明月（屏幕宽高比 ~0.97）完整悬于 V 豁口上方偏右、顶缘留空不切顶、绵延雪峰清晰浮出 V 谷之上。
   * ========================================================================== */
  const ARC_CENTER_Z = 18.8;
  const BACKDROP_BASE_X = -8.8;
  const BACKDROP_BASE_Y = 1.8;
  const BACKDROP_U_MIN = 0.22;
  const BACKDROP_U_SPAN = 0.78;
  const BACKDROP_V_MIN = 0.34;
  const BACKDROP_V_SPAN = 0.66;
  const BACKDROP_HEIGHT = 21.5;
  const BACKDROP_WIDTH = 45.2;

  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(BACKDROP_BASE_X, BACKDROP_BASE_Y, -40.2);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/northforest_far.webp',
    fallbackType: 'forest',
    width: BACKDROP_WIDTH,
    height: BACKDROP_HEIGHT,
    curveRadius: ARC_CENTER_Z - (-40.2),
    fog: false,
    opacity: 0.98,
    tint: 0xd8e8f8,
    edgeFade: false,
    emissiveMap: null,
    emissiveIntensity: 0.44,
    parallax: 0.12,
    segsX: 40,
    segsY: 6,
    depthWrite: false,
  });

  // 同步重映射弧幕 UV 至 u ∈ [0.22, 1.00]、v ∈ [0.34, 1.00]（严格守恒 16:9 正圆明月比例）
  if (backdrop && backdrop.mesh && backdrop.mesh.geometry && backdrop.mesh.geometry.attributes.uv) {
    const uvAttr = backdrop.mesh.geometry.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      const rawU = uvAttr.getX(i);
      const rawV = uvAttr.getY(i);
      uvAttr.setXY(
        i,
        BACKDROP_U_MIN + rawU * BACKDROP_U_SPAN,
        BACKDROP_V_MIN + rawV * BACKDROP_V_SPAN
      );
    }
    uvAttr.needsUpdate = true;
  }
  const maskCanvas = makeSafeCanvas(512, 256);
  if (maskCanvas && backdrop && backdrop.material) {
    const mctx = maskCanvas.getContext('2d');
    if (mctx) {
      const mw = maskCanvas.width;
      const mh = maskCanvas.height;
      mctx.fillStyle = '#ffffff';
      mctx.fillRect(0, 0, mw, mh);

      const uL0 = BACKDROP_U_MIN * mw;
      const uL1 = (BACKDROP_U_MIN + 0.08) * mw;
      const uR0 = (BACKDROP_U_MIN + BACKDROP_U_SPAN - 0.08) * mw;
      const uR1 = (BACKDROP_U_MIN + BACKDROP_U_SPAN) * mw;

      // 裁切区间外涂黑 + 左右 8% 平滑渐隐融入夜雾穹顶
      mctx.fillStyle = '#000000';
      mctx.fillRect(0, 0, uL0, mh);
      if (uR1 < mw) mctx.fillRect(uR1, 0, mw - uR1, mh);

      const lg = mctx.createLinearGradient(uL0, 0, uL1, 0);
      lg.addColorStop(0, '#000000');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      mctx.fillStyle = lg;
      mctx.fillRect(uL0, 0, uL1 - uL0, mh);

      const rg = mctx.createLinearGradient(uR1, 0, uR0, 0);
      rg.addColorStop(0, '#000000');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      mctx.fillStyle = rg;
      mctx.fillRect(uR0, 0, uR1 - uR0, mh);

      // 顶部仅最上 2.4%（位于月亮顶缘 v=0.972 之上）柔融夜空，100% 保护完整正圆明月不褪色
      const topFadeH = mh * 0.024;
      const tg = mctx.createLinearGradient(0, 0, 0, topFadeH);
      tg.addColorStop(0, '#000000');
      tg.addColorStop(1, 'rgba(0,0,0,0)');
      mctx.fillStyle = tg;
      mctx.fillRect(0, 0, mw, topFadeH);

      // 底部裁切区外涂黑 + 7% 柔融雾谷（Three.js v=0 对应 Canvas y=mh）
      const vBotY = (1.0 - BACKDROP_V_MIN) * mh;
      const vBotFadeTop = (1.0 - (BACKDROP_V_MIN + 0.07)) * mh;
      mctx.fillStyle = '#000000';
      mctx.fillRect(0, vBotY, mw, mh - vBotY);
      const bg = mctx.createLinearGradient(0, vBotY, 0, vBotFadeTop);
      bg.addColorStop(0, '#000000');
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      mctx.fillStyle = bg;
      mctx.fillRect(0, vBotFadeTop, mw, vBotY - vBotFadeTop);

      const maskTex = new THREE.CanvasTexture(maskCanvas);
      maskTex.needsUpdate = true;
      backdrop.material.alphaMap = tracker.tex(maskTex);
      backdrop.material.transparent = true;
      backdrop.material.depthWrite = false;
      backdrop.material.needsUpdate = true;
    }
  }

  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 2 层无缝漂移冰雾流云（克制通透度，烘托冷月氛围而不遮挡远山雪松主体）
   * ========================================================================== */
  const cloudTexA = createFrostMistCloudTex(THREE, tracker, 613);
  const cloudTexB = createFrostMistCloudTex(THREE, tracker, 1087);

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
        uTint: { value: new THREE.Color(0x9bc4e8) },
        uGlowTint: { value: new THREE.Color(0x7cc8f2) },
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

  const cloudBands = [];
  if (cloudTexA) {
    cloudBands.push(buildMistCloudBand({
      zPos: -37.6,
      yPos: 16.4,
      width: 94,
      height: 8.6,
      tex: cloudTexA,
      repeatX: 1.55,
      speed: 0.0048,
      baseOpacity: 0.18,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildMistCloudBand({
      zPos: -33.9,
      yPos: 4.8,
      width: 88,
      height: 4.6,
      tex: cloudTexB,
      repeatX: 1.85,
      speed: 0.0076,
      baseOpacity: 0.16,
    }));
  }

  /* ==========================================================================
   * 4. 3 层深幽冰蓝 / 暮靛林海松梢寒雾同心弧带（克制通透度，柔化 z=-32 林地后沿同时保持远山清晰）
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -35.6,
      yPos: 2.6,
      width: 90,
      height: 10.2,
      baseOpacity: 0.18,
      parallaxFactor: 0.24,
      dayHex: 0xa4c8e8,
      duskHex: 0x767ba8,
      nightHex: 0x2c4876,
      texOpts: {
        seed: 211,
        baseYRatio: 0.58,
        ridgeAmp: 0.28,
        bodyColor: '#29446e',
        canopyColor: '#1a3152',
        mistColor: '#98c4e8',
        rimColor: '#dceeff',
        eastGladeHint: false,
        pineDensity: 96,
        mistOpacity: 0.56,
        peaks: [
          { u: 0.14, w: 0.12, h: 0.64 },
          { u: 0.38, w: 0.14, h: 0.48 },
          { u: 0.64, w: 0.13, h: 0.58 },
        ],
      },
    },
    {
      zPos: -31.8,
      yPos: 1.7,
      width: 84,
      height: 8.2,
      baseOpacity: 0.16,
      parallaxFactor: 0.16,
      dayHex: 0x82b0d8,
      duskHex: 0x5c6294,
      nightHex: 0x213a62,
      texOpts: {
        seed: 487,
        baseYRatio: 0.62,
        ridgeAmp: 0.24,
        bodyColor: '#1b3556',
        canopyColor: '#11263d',
        mistColor: '#76add8',
        rimColor: '#bae0ff',
        eastGladeHint: true,
        pineDensity: 118,
        mistOpacity: 0.60,
        peaks: [
          { u: 0.22, w: 0.13, h: 0.50 },
          { u: 0.54, w: 0.14, h: 0.40 },
          { u: 0.72, w: 0.11, h: 0.28 },
        ],
      },
    },
    {
      zPos: -28.0,
      yPos: 0.9,
      width: 78,
      height: 6.2,
      baseOpacity: 0.15,
      parallaxFactor: 0.09,
      dayHex: 0x9ac6e4,
      duskHex: 0x676d9a,
      nightHex: 0x1b3354,
      texOpts: {
        seed: 769,
        baseYRatio: 0.66,
        ridgeAmp: 0.18,
        bodyColor: '#142a40',
        canopyColor: '#0c1f30',
        mistColor: '#66a0ce',
        rimColor: '#a8dcff',
        eastGladeHint: true,
        pineDensity: 132,
        mistOpacity: 0.64,
        peaks: [
          { u: 0.16, w: 0.14, h: 0.34 },
          { u: 0.48, w: 0.15, h: 0.26 },
          { u: 0.68, w: 0.12, h: 0.24 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createSnowPineHorizonTex(THREE, tracker, rc.texOpts);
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
      phase: i * 1.85,
    });
  }

  /* ==========================================================================
   * 5. 林海深处微弱游移的冰蓝魔素萤火与霜尘点阵（GLSL Shader，零每帧 GC）
   * ========================================================================== */
  const manaFireflies = createDeepForestManaFireflies(THREE, tracker, rng);
  group.add(manaFireflies.points);

  /* ==========================================================================
   * 6. 动态实时更新循环 update(dt, elapsed, env)（零堆分配）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（热循环零 GC；降饱和雾灰蓝消除电光蓝天空割裂感）
  const cDayBackdrop = new THREE.Color(0xe2f0fc);
  const cDuskBackdrop = new THREE.Color(0xbcb2cf);
  const cNightBackdrop = new THREE.Color(0x7c97b8);
  const cFogDay = new THREE.Color(0xc4dcf2);
  const cFogDusk = new THREE.Color(0x7c7298);
  const cFogNight = new THREE.Color(0x2a4262);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudDay = new THREE.Color(0xeaf5ff);
  const cCloudDusk = new THREE.Color(0xb8b2d8);
  const cCloudNight = new THREE.Color(0x4a76aa);
  const cCloudGlowDay = new THREE.Color(0xdaf0ff);
  const cCloudGlowDusk = new THREE.Color(0xd8b2c4);
  const cCloudGlowNight = new THREE.Color(0x7cc8f4);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor ?? 1.0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity ?? 0.85, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.25);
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
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-dt * 5.2));
    }

    // 1. 全景弧幕远景视差对齐（pivot 0.60 + mesh 0.12 = 0.72 真实远山视差，全机位稳护正圆明月与雪峰）
    backdropPivot.position.x = BACKDROP_BASE_X + smoothCamX * 0.60;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.68);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.84);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.80);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.88);

      const hazeMix = Math.min(0.36, fog * 0.28 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.62 + sun * 0.14;
      const duskLit = 0.50;
      const nightLit = 0.42;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.10);
      backdrop.material.emissiveIntensity = emit + lightning * 0.42;
    }

    // 2. 漂移冰雾流云更新
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.76);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.84);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.52);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.82);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.86);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.72 + wind * 1.5)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.32 + night * 0.34 + dusk * 0.22;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.74,
        cb.baseOpacity * (0.86 + fog * 0.38 + rain * 0.14) + lightning * 0.16
      );
      cb.mesh.position.x = smoothCamX * (0.22 - i * 0.05);
    }

    // 3. 3 层雪松林海与松梢寒雾同心弧带更新
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.86);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.90);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.35);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.36 + mr.phase);
      mr.mat.opacity = Math.min(0.66, mr.baseOpacity * (0.86 + fog * 0.62 + rain * 0.16) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.13 + mr.phase) * 0.42;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.21 + mr.phase) * 0.07;
    }

    // 4. 林海深处游移冰蓝魔素萤火点阵
    manaFireflies.material.uniforms.uTime.value = elapsed;
    const manaGlow = (0.28 + dusk * 0.56 + night * 0.86) * (0.82 + (1.0 - fog) * 0.26);
    manaFireflies.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(manaGlow, 0.20, 1.25);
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
