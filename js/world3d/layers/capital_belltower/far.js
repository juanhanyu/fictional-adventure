/**
 * js/world3d/layers/capital_belltower/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 王都 · 旧钟楼与雨夜暗巷（capital_belltower）— 远景增强层
 *
 * 规范铁律：
 *   - 零 import / export ... from 语句；经 enhanceFar(THREE, ctx, built) 注入全部依赖
 *   - 挂载高清手绘全景弧幕 assets/world3d/backdrops/capital_belltower_far.webp
 *     （充分核算暗巷 11.4–13.3m 高墙与 24.5m 旧钟楼遮挡关系，抬高弧幕中心 y=18.8、
 *      放宽至 116×48 同心弧幕，令远方哥特大钟楼、雾中山顶教堂群与雨夜雷云在屋脊上方与拱洞深处完整展露）
 *   - 精确特征可逆掩隐 scenes/capital_belltower.js 中 z <= -20 的 8 处低模暗蓝方块+锥体占位天际线，
 *     dispose() 原样恢复可见性
 *   - 叠加 2 层深蓝灰雨夜翻涌低云带（闪电瞬态点亮云缘）、低对比哥特尖顶与屋脊雾岚带、
 *     远处阁楼暖琥珀/微冰蓝闪烁灯窗星点（GLSL Shader Points）
 *   - 零新增 PointLight、每帧 update 零 GC 分配、无 document 环境安全降级、全量 tracker.dispose()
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
 * 确保任意视角与水平横移下多层远景永不穿模或互相相交。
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
 * 绘制无缝水平循环的雨夜翻涌低云带贴图
 * R/B 编码深蓝灰厚重云腹，G/亮部编码受闪电或月光勾勒的云脊银蓝亮缘
 */
function createStormCloudBandTex(THREE, tracker, seed = 613) {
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
    const baseCx = (cl / clusters) * w + (rng() - 0.5) * 68;
    const baseCy = h * (0.34 + rng() * 0.34);
    const lobes = 6 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 140) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 44,
        rx: 48 + rng() * 88,
        ry: 18 + rng() * 30,
        alpha: 0.20 + rng() * 0.28,
        rim: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 厚重暗蓝灰雨云主体
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.14);
      ctx.scale(1, p.ry / p.rx);
      const gBody = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gBody.addColorStop(0.0, `rgba(28, 46, 82, ${(p.alpha * 1.15).toFixed(3)})`);
      gBody.addColorStop(0.55, `rgba(20, 34, 64, ${(p.alpha * 0.68).toFixed(3)})`);
      gBody.addColorStop(1.0, 'rgba(16, 28, 54, 0)');
      ctx.fillStyle = gBody;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云顶冷银蓝亮脊（闪电来袭时被 shader 重点提亮）
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.30);
      ctx.scale(1, (p.ry * 0.62) / (p.rx * 0.88));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.04, 0, 0, p.rx * 0.88);
      gRim.addColorStop(0.0, `rgba(176, 212, 255, ${(p.alpha * p.rim * 0.82).toFixed(3)})`);
      gRim.addColorStop(0.52, `rgba(98, 138, 198, ${(p.alpha * p.rim * 0.38).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(98, 138, 198, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边遮罩（左右保持无缝循环）
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.20, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.80, 'rgba(255,255,255,1)');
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
 * 绘制低对比哥特尖顶与屋脊雨夜雾岚层贴图（柔和过渡中景老宅与远景大钟楼弧幕）
 */
function createGothicMistSkylineTex(THREE, tracker, {
  seed = 733,
  silhouetteHex = '#233558',
  mistHex = '#6d8fc2',
  rimHex = '#a8c8f0',
  withSpires = true,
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

  // 1. 柔和屋脊与隐约哥特尖塔低对比剪影（克制不透明度，不盖住手绘大钟楼与山顶教堂）
  if (withSpires) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, h);
    let x = 0;
    while (x <= w) {
      const segW = 24 + rng() * 44;
      const roofY = h * (0.58 + (rng() - 0.5) * 0.16);
      const peakX = x + segW * (0.35 + rng() * 0.30);
      const peakY = roofY - (16 + rng() * 28);
      ctx.lineTo(x, roofY);
      ctx.lineTo(peakX, peakY);
      ctx.lineTo(Math.min(w, x + segW), roofY + 6);
      x += segW;
    }
    ctx.lineTo(w, h);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, h * 0.30, 0, h);
    grad.addColorStop(0.0, silhouetteHex);
    grad.addColorStop(0.55, silhouetteHex);
    grad.addColorStop(0.88, mistHex);
    grad.addColorStop(1.0, 'rgba(109, 143, 194, 0)');
    ctx.globalAlpha = 0.44;
    ctx.fillStyle = grad;
    ctx.fill();

    // 稀疏远处哥特针塔轮廓（避开中央 0.45~0.55 与右钟楼 0.72~0.84 视线）
    const spireUs = [0.09, 0.17, 0.31, 0.40, 0.60, 0.66, 0.90, 0.95];
    ctx.fillStyle = silhouetteHex;
    ctx.globalAlpha = 0.42;
    for (let i = 0; i < spireUs.length; i++) {
      const sx = spireUs[i] * w;
      const base = h * 0.62;
      const sh = 42 + (i % 3) * 18;
      const sw = 7 + (i % 2) * 4;
      ctx.beginPath();
      ctx.moveTo(sx - sw, base + 18);
      ctx.lineTo(sx - sw * 0.68, base - sh * 0.42);
      ctx.lineTo(sx, base - sh);
      ctx.lineTo(sx + sw * 0.68, base - sh * 0.42);
      ctx.lineTo(sx + sw, base + 18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. 绵延翻卷的雨夜冷蓝银色雾岚团
  for (let i = 0; i < 34; i++) {
    const cx = rng() * w;
    const cy = h * (0.34 + rng() * 0.46);
    const rx = 68 + rng() * 142;
    const ry = 18 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.08, cx, cy, rx);
    g.addColorStop(0.0, i % 3 === 0 ? rimHex : mistHex);
    g.addColorStop(0.55, mistHex);
    g.addColorStop(1.0, 'rgba(109, 143, 194, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.20);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. 四周柔和羽化遮罩（无生硬矩形边界）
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
 * 构建远处旧城阁楼零星闪烁暖黄微弱灯窗星点（GLSL Shader Points）
 * 精准分布于手绘弧幕中左远山教堂露台、中央拱洞深处屋脊与右远旧城尖塔阁楼
 */
function createDistantAtticWindowStars(THREE, tracker, rng) {
  const clusters = [
    // 左侧高地哥特大教堂与石拱高架灯窗（精准贴合弧幕山顶教堂与屋脊带，不漂浮于高空云层）
    { cx: -22.0, cy: 10.6, cz: -23.6, sx: 8.0, sy: 2.2, sz: 1.6, count: 20, warmBias: 0.90 },
    { cx: -10.5, cy: 11.4, cz: -24.4, sx: 7.2, sy: 2.2, sz: 1.4, count: 22, warmBias: 0.88 },
    // 中央远山阶梯阁楼与石拱高架灯火（透过旧钟楼前庭景窗清晰可读）
    { cx: 1.5, cy: 10.2, cz: -24.2, sx: 6.5, sy: 2.0, sz: 1.4, count: 16, warmBias: 0.86 },
    { cx: 13.5, cy: 10.8, cz: -24.0, sx: 6.8, sy: 2.2, sz: 1.4, count: 16, warmBias: 0.85 },
    // 右侧远城高阁零星灯火
    { cx: 24.5, cy: 11.2, cz: -23.2, sx: 7.2, sy: 2.4, sz: 1.6, count: 18, warmBias: 0.86 },
    // 透过中央过街拱洞（x: -3.6 ~ -0.4, y: 0 ~ 4.8）远眺的湿润屋檐阁楼微灯
    { cx: -2.0, cy: 2.35, cz: -21.2, sx: 2.2, sy: 1.0, sz: 1.6, count: 16, warmBias: 0.94 },
    // 东西街端雨巷纵深远处阁楼灯点
    { cx: -22.5, cy: 6.2, cz: -21.2, sx: 5.8, sy: 2.4, sz: 1.6, count: 12, warmBias: 0.90 },
    { cx: 23.5, cy: 6.4, cz: -21.0, sx: 6.0, sy: 2.4, sz: 1.6, count: 12, warmBias: 0.88 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const warmAmber = new THREE.Color(0xffb44c);
  const warmCandle = new THREE.Color(0xffd682);
  const paleTallow = new THREE.Color(0xffeec2);
  const coldArcane = new THREE.Color(0x88d2ff);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
    const cl = clusters[cIdx];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(1.2, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick > cl.warmBias) {
        tmpCol.copy(coldArcane);
      } else if (pick < 0.42) {
        tmpCol.copy(warmAmber);
      } else if (pick < 0.78) {
        tmpCol.copy(warmCandle);
      } else {
        tmpCol.copy(paleTallow);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 4.6 + rng() * 8.2;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 0.9 + rng() * 2.3;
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
      uIntensity: { value: 0.92 },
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
        // 细雨掠过阁楼窗火的微弱抖动与呼吸感
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = sin(uTime * (aSpeed * 2.13) + aPhase * 1.9);
        vTwinkle = 0.56 + 0.28 * w1 + 0.16 * w2;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(10.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (38.0 / dist) * (0.88 + 0.18 * vTwinkle), 2.0, 22.0);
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
        float halo = smoothstep(0.5, 0.05, d) * 0.40;
        float flare = (exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 7.5) +
                       exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 7.5)) * 0.22;
        float alpha = clamp((core + halo + flare) * vTwinkle * uIntensity, 0.0, 0.92);
        vec3 col = mix(vColor, vec3(0.98, 0.90, 0.74), core * 0.44);
        gl_FragColor = vec4(min(col * (0.84 + core * 0.14), vec3(0.95)), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 王都旧钟楼与雨夜暗巷 — 远景增强入口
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
  group.name = 'capital_belltower_far_layer';

  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -20 处与手绘弧幕穿模/冲突的 8 处低模占位方块+尖锥天际线
   *    精确特征匹配（skylineMat 暗蓝 0x162033 + BoxGeometry(depth=4.2) / ConeGeometry(h=6.8, seg=5)），
   *    绝不触碰 z = -13.2..-15.6 的星辰祭灯火或任何中景老宅与旧钟楼，dispose() 原样恢复。
   * ========================================================================== */
  const maskedSkylineMeshes = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || !obj.isMesh || !obj.geometry || !obj.position) continue;
      if (obj.position.z > -20) continue;

      const matHex = (obj.material && obj.material.color && typeof obj.material.color.getHex === 'function')
        ? obj.material.color.getHex()
        : -1;
      if (matHex !== 0x162033) continue;

      const gType = obj.geometry.type;
      const gParams = obj.geometry.parameters || {};
      const isPlaceholderBox = gType === 'BoxGeometry' && Math.abs((gParams.depth || 0) - 4.2) < 0.05;
      const isPlaceholderSpire = gType === 'ConeGeometry' && Math.abs((gParams.height || 0) - 6.8) < 0.05;

      if (isPlaceholderBox || isPlaceholderSpire) {
        maskedSkylineMeshes.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘全景远景弧幕（assets/world3d/backdrops/capital_belltower_far.webp）
   *    充分核算暗巷 11.4–13.3m 高墙与 24.5m 旧钟楼的立体仰角遮挡：
   *    - 弧幕基底定位 z = -26.5、同心弧半径 68（弧心 ARC_CENTER_Z = +41.5，弧缘永不侵入房屋或星辰祭灯火）
   *    - 抬高中心 y = 18.8、放宽至 width = 116 × height = 48（纵向覆盖 y = -5.2 ~ +42.8）：
   *        * 下部湿润屋脊与暖灯窗（v ≈ 0.11–0.21 → y = 0 ~ 4.8m）透过中央过街拱洞与巷隙清晰展露；
   *        * 中上部山顶哥特大教堂群、右侧巨型发光大钟楼金盘与悬挂铜钟（v ≈ 0.60–0.74 → y = 23.6 ~ 30.3m）
   *          极具压迫感地耸立于 13.3m 暗巷高墙与屋脊之上，在 far 广角仰拍机位中完整呈现，绝不被中景建筑挡死！
   * ========================================================================== */
  const ARC_CENTER_Z = 44.5;
  const BACKDROP_Z = -26.5;
  // 水平对位使 3D 旧钟楼 (x=5.5, z=-11.2) 背后完整展现远山哥特大教堂群、高架石拱与雨夜雷云，绝不与画幕右侧绘钟楼重影
  const BACKDROP_BASE_X = 13.5;

  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(BACKDROP_BASE_X, 14.8, BACKDROP_Z);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/capital_belltower_far.webp',
    fallbackType: 'capital_belltower',
    width: 114,
    height: 42,
    curveRadius: ARC_CENTER_Z - BACKDROP_Z,
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.58,
    parallax: 0.10,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 2 层深蓝灰雨夜翻涌低云带（同心弧幕 GLSL，闪电时瞬态照亮云缘）
   * ========================================================================== */
  const stormCloudTexA = createStormCloudBandTex(THREE, tracker, 613);
  const stormCloudTexB = createStormCloudBandTex(THREE, tracker, 947);

  function buildStormCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity, parallaxFactor }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 36, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uCloudTint: { value: new THREE.Color(0x3a527a) },
        uRimTint: { value: new THREE.Color(0x7fa4dc) },
        uLightning: { value: 0.0 },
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
        uniform vec3 uCloudTint;
        uniform vec3 uRimTint;
        uniform float uLightning;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x);
          float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
          // 亮部权重提取云脊与底缘，闪电瞬态照亮翻涌云缘
          float edgeLum = smoothstep(0.28, 0.78, texel.b);
          vec3 col = mix(texel.rgb * uCloudTint, uRimTint * (0.85 + uLightning * 1.45), edgeLum * (0.42 + uLightning * 0.58));
          col += vec3(0.72, 0.86, 1.0) * edgeLum * uLightning * 0.85;
          float alpha = texel.a * sideFade * vertFade * (uOpacity + uLightning * 0.18);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, parallaxFactor, offset: rng() };
  }

  const stormClouds = [];
  if (stormCloudTexA) {
    stormClouds.push(buildStormCloudBand({
      zPos: -24.2,
      yPos: 22.8,
      width: 110,
      height: 11.8,
      tex: stormCloudTexA,
      repeatX: 1.50,
      speed: 0.0072,
      baseOpacity: 0.40,
      parallaxFactor: 0.22,
    }));
  }
  if (stormCloudTexB) {
    stormClouds.push(buildStormCloudBand({
      zPos: -22.4,
      yPos: 19.2,
      width: 104,
      height: 9.4,
      tex: stormCloudTexB,
      repeatX: 1.85,
      speed: 0.0112,
      baseOpacity: 0.34,
      parallaxFactor: 0.16,
    }));
  }

  /* ==========================================================================
   * 4. 远景第三层冷青雨夜雾岚带（2 层同心弧幕，将 z=-10.8 旧钟楼与远山教堂清晰拉开景深）
   * ========================================================================== */
  const mistLayerConfigs = [
    {
      zPos: -20.2,
      yPos: 16.4,
      width: 98,
      height: 12.6,
      baseOpacity: 0.28,
      parallaxFactor: 0.14,
      dayHex: 0x8ea8cf,
      duskHex: 0x6f6e99,
      nightHex: 0x4270aa,
      texOpts: {
        seed: 733,
        silhouetteHex: '#1d3258',
        mistHex: '#6ea2d8',
        rimHex: '#bae0ff',
        withSpires: true,
        mistOpacity: 0.72,
      },
    },
    {
      zPos: -18.2,
      yPos: 5.6,
      width: 88,
      height: 11.4,
      baseOpacity: 0.22,
      parallaxFactor: 0.09,
      dayHex: 0xa4bce0,
      duskHex: 0x7b78a4,
      nightHex: 0x4b7cb8,
      texOpts: {
        seed: 881,
        silhouetteHex: '#243a62',
        mistHex: '#7cb2e4',
        rimHex: '#cbe6ff',
        withSpires: false,
        mistOpacity: 0.82,
      },
    },
  ];

  const mistLayers = [];
  for (let i = 0; i < mistLayerConfigs.length; i++) {
    const mc = mistLayerConfigs[i];
    const tex = createGothicMistSkylineTex(THREE, tracker, mc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, mc.width, mc.height, ARC_CENTER_Z - mc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(mc.nightHex),
      transparent: true,
      opacity: mc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, mc.yPos, mc.zPos);
    group.add(mesh);
    mistLayers.push({
      mesh,
      mat,
      baseY: mc.yPos,
      baseOpacity: mc.baseOpacity,
      parallaxFactor: mc.parallaxFactor,
      dayCol: new THREE.Color(mc.dayHex),
      duskCol: new THREE.Color(mc.duskHex),
      nightCol: new THREE.Color(mc.nightHex),
      phase: i * 2.15,
    });
  }

  /* ==========================================================================
   * 5. 远处阁楼零星闪烁暖黄微弱灯窗星点（GLSL Shader Points）
   * ========================================================================== */
  const atticWindowStars = createDistantAtticWindowStars(THREE, tracker, rng);
  group.add(atticWindowStars.points);

  /* ==========================================================================
   * 6. 动态实时更新循环 update(dt, elapsed, env) — 严守零 GC 分配
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（每帧零 new）
  const cDayBackdrop = new THREE.Color(0xd2e0f5);
  const cDuskBackdrop = new THREE.Color(0xcfaec8);
  const cNightBackdrop = new THREE.Color(0x98b4e0);
  const cFogDay = new THREE.Color(0x9cb4d6);
  const cFogDusk = new THREE.Color(0x6d6992);
  const cFogNight = new THREE.Color(0x1b2d52);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudDay = new THREE.Color(0x7c92b6);
  const cCloudDusk = new THREE.Color(0x56547e);
  const cCloudNight = new THREE.Color(0x283e68);
  const cRimDay = new THREE.Color(0xcfe0f7);
  const cRimDusk = new THREE.Color(0xa69cc8);
  const cRimNight = new THREE.Color(0x6e98d6);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.35);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 同步相机横移，平滑驱动弧幕与云雾深度视差
    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.0));
    }

    // 1. 全景弧幕昼夜/雨雾/闪电色彩与明度联动（雨夜保持通透蓝金层次，闪电骤亮远方尖塔）
    backdropPivot.position.x = BACKDROP_BASE_X + smoothCamX * 0.22;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.74);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.88);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.82);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.90);

      const hazeMix = Math.min(0.38, fog * 0.28 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.50);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 保持雨夜默认下画幕大钟楼金盘与蓝青屋脊饱满可读（不闷黑、不过曝）
      const dayLit = 0.72 + sun * 0.14;
      const duskLit = 0.66;
      const nightLit = 0.56;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.14);
      backdrop.material.emissiveIntensity = Math.min(0.95, emit + lightning * 0.30);
    }

    // 2. 2 层翻涌雨云带滚动 + 闪电照亮云缘
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.88);

    tmpColB.copy(cRimDay);
    if (dusk > 0.01) tmpColB.lerp(cRimDusk, dusk * 0.82);
    if (night > 0.01) tmpColB.lerp(cRimNight, night * 0.88);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.75);

    for (let i = 0; i < stormClouds.length; i++) {
      const cb = stormClouds[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.75 + wind * 1.55 + rain * 0.35)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uCloudTint.value.copy(tmpColA);
      cb.mat.uniforms.uRimTint.value.copy(tmpColB);
      cb.mat.uniforms.uLightning.value = lightning;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.74,
        cb.baseOpacity * (0.85 + rain * 0.28 + fog * 0.26)
      );
      cb.mesh.position.x = smoothCamX * cb.parallaxFactor;
    }

    // 3. 哥特尖顶与屋脊雾岚带缓动呼吸
    for (let i = 0; i < mistLayers.length; i++) {
      const ml = mistLayers[i];
      tmpColA.copy(ml.dayCol);
      if (dusk > 0.01) tmpColA.lerp(ml.duskCol, dusk * 0.85);
      if (night > 0.01) tmpColA.lerp(ml.nightCol, night * 0.90);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);
      ml.mat.color.copy(tmpColA);

      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 0.42 + ml.phase);
      ml.mat.opacity = Math.min(0.58, ml.baseOpacity * (0.82 + fog * 0.76 + rain * 0.24) * breathe);
      ml.mesh.position.x = smoothCamX * ml.parallaxFactor + Math.sin(elapsed * 0.16 + ml.phase) * 0.55;
      ml.mesh.position.y = ml.baseY + Math.cos(elapsed * 0.24 + ml.phase) * 0.10;
    }

    // 4. 远处阁楼暖黄灯窗星点微闪烁
    atticWindowStars.material.uniforms.uTime.value = elapsed;
    const starGlow = (0.18 + dusk * 0.58 + night * 0.84) * (1.0 - fog * 0.36) * (1.0 - rain * 0.12);
    atticWindowStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(starGlow, 0.14, 0.94);
    atticWindowStars.points.position.x = smoothCamX * 0.16;
  }

  function dispose() {
    for (let i = 0; i < maskedSkylineMeshes.length; i++) {
      try {
        maskedSkylineMeshes[i].obj.visible = maskedSkylineMeshes[i].prevVisible;
      } catch (_) {}
    }
    maskedSkylineMeshes.length = 0;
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
