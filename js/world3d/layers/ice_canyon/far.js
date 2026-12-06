/**
 * js/world3d/layers/ice_canyon/far.js
 * 赫兰防线 · 冰封峡谷（ice_canyon）— 远景增强层
 *
 * 严格规范：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 参数注入依赖
 *   - 挂载 GPT 高清手绘全景远景 assets/world3d/backdrops/ice_canyon_far.webp（fallbackType: 'snow'）
 *   - 可逆掩隐原场景 z <= -25 处与全景弧幕硬穿模的 7 座低模 7 面远山（dispose() 100% 复原）
 *   - 保留中央峡谷裂口与风崖天阶豁口通透直望百丈透亮冰川绝壁与极寒蓝天
 *   - 3 层透亮冰川寒雾山脊（中央 U 型峡口让出主绝壁）+ 2 层高空掠雪冰晶云带
 *   - 极寒日光冰晶折射微闪粒子层 + 天隙高空冰青香槟金体积光柱（零新增 PointLight）
 *   - 坚持明亮通透日系奇幻色彩（剔透冰蓝 + 香槟金日光折射），绝不灰暗发黑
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
 * 构建共享弧心 Z_center = zPos + radius 的同心圆柱弧面，
 * 确保多层冰川山脊、云带与全景弧幕在任意横移下永不相交穿模。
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
 * 绘制刀削状透亮冰川寒雾山脊贴图：
 * 在中央峡谷裂口（u ≈ 0.50）主动下沉成 U 型谷口，
 * 既托起两侧冰川纵深，又让弧幕中百丈透亮冰川绝壁与极寒蓝天壮阔铺陈。
 */
function createGlacierMistRidgeTex(THREE, tracker, {
  seed = 109,
  peaks = [],
  canyonNotchDepth = 0.26,
  baseYRatio = 0.62,
  ridgeAmp = 0.30,
  iceTopColor = '#d8f1ff',
  iceBodyColor = '#5b93c8',
  mistColor = '#c8e9ff',
  rimColor = '#fff7e0',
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

  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    // 锐利折面冰脊谐波（比柔和丘陵更具极北冰川棱角）
    const sawA = Math.abs(((u * 5.0 + seed * 0.17) % 1.0) - 0.5) * 2.0;
    const sawB = Math.abs(((u * 11.0 + seed * 0.41) % 1.0) - 0.5) * 2.0;
    let elev = (sawA - 0.48) * 0.26 + (sawB - 0.5) * 0.13 + Math.sin(u * Math.PI * 6.0 + seed) * 0.08;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 3.1);
    }

    // 中央峡谷裂口加宽 U 型降脊：完整释放全景冰川绝壁与极光天穹主视野
    const notchDu = (u - 0.50) / 0.23;
    elev -= (canyonNotchDepth + 0.08) * Math.exp(-notchDu * notchDu * 2.1);

    const y = h * (baseYRatio - Math.max(-0.26, Math.min(0.46, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.12, Math.min(h * 0.88, y));
  }

  // 1. 透亮蓝白冰川体量渐变
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.14, 0, h);
  bodyGrad.addColorStop(0.0, iceTopColor);
  bodyGrad.addColorStop(0.32, iceBodyColor);
  bodyGrad.addColorStop(0.76, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(200, 233, 255, 0.0)');
  ctx.globalAlpha = 0.58;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 斜向冰川冰层折光纹（内部剔透冰面层次）
  ctx.clip();
  for (let i = 0; i < 36; i++) {
    const sx = rng() * w;
    const sy = h * (0.18 + rng() * 0.55);
    const sw = 32 + rng() * 90;
    const sh = 12 + rng() * 34;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.42 + (rng() - 0.5) * 0.35);
    ctx.fillStyle = rng() > 0.38
      ? `rgba(240, 251, 255, ${(0.12 + rng() * 0.18).toFixed(3)})`
      : `rgba(52, 114, 178, ${(0.10 + rng() * 0.16).toFixed(3)})`;
    ctx.fillRect(-sw * 0.5, -sh * 0.5, sw, sh);
    ctx.restore();
  }
  ctx.restore();

  // 3. 日光折射香槟金-雪白冰脊亮边
  ctx.save();
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 3.8;
  ctx.stroke();
  ctx.restore();

  // 4. 冰谷底缘飘散寒雾带
  for (let i = 0; i < 30; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.06 + rng() * 0.32);
    const rx = 74 + rng() * 140;
    const ry = 16 + rng() * 32;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.12, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(200, 233, 255, 0.0)');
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

  // 5. 四周柔边遮罩（杜绝矩形硬边）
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
  maskY.addColorStop(0.12, 'rgba(255,255,255,1)');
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
 * 绘制高空掠雪冰晶卷云带贴图（水平无缝 RepeatWrapping，斜掠风雪丝缕感）
 */
function createIceCloudBandTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const streaks = [];
  const clusters = 12;
  for (let cl = 0; cl < clusters; cl++) {
    const baseX = (cl / clusters) * w + (rng() - 0.5) * 62;
    const baseY = h * (0.28 + rng() * 0.44);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      streaks.push({
        cx: ((baseX + (rng() - 0.5) * 145) % w + w) % w,
        cy: baseY + (rng() - 0.5) * 38,
        rx: 58 + rng() * 105,
        ry: 11 + rng() * 20,
        alpha: 0.14 + rng() * 0.22,
        goldBias: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < streaks.length; i++) {
    const p = streaks[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 极寒冰晶雪白主羽流
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.14);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.06, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(244, 252, 255, ${(p.alpha * 1.12).toFixed(3)})`);
      gTop.addColorStop(0.52, `rgba(188, 228, 255, ${(p.alpha * 0.58).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(188, 228, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 日光穿透冰云底缘的香槟金镶边
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.36);
      ctx.scale(1, (p.ry * 0.62) / (p.rx * 0.88));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.88);
      gRim.addColorStop(0.0, `rgba(255, 238, 198, ${(p.alpha * p.goldBias * 0.68).toFixed(3)})`);
      gRim.addColorStop(0.58, `rgba(206, 236, 255, ${(p.alpha * p.goldBias * 0.28).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(206, 236, 255, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔和羽化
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
 * 构建冰崖极寒日光折射微闪粒子层（钻石尘 + 冰川崖壁星芒闪辉，GLSL Points）
 */
function createGlacierPrismSparkles(THREE, tracker, rng) {
  const zones = [
    // 左侧百丈冰川绝壁折光带
    { cx: -21.0, cy: 11.5, cz: -23.0, sx: 8.5, sy: 6.5, sz: 4.5, count: 38, goldRatio: 0.28 },
    // 中央峡谷裂口高空极寒钻石尘带
    { cx: 0.2,   cy: 13.8, cz: -26.5, sx: 10.0, sy: 7.2, sz: 5.0, count: 54, goldRatio: 0.36 },
    // 右侧冰川断崖折光带
    { cx: 21.5,  cy: 11.8, cz: -23.5, sx: 8.5, sy: 6.5, sz: 4.5, count: 38, goldRatio: 0.28 },
    // 远景冰川峰顶高空星芒折射
    { cx: -9.5,  cy: 19.2, cz: -30.5, sx: 9.0, sy: 4.0, sz: 3.5, count: 24, goldRatio: 0.42 },
    { cx: 10.5,  cy: 19.4, cz: -30.5, sx: 9.0, sy: 4.0, sz: 3.5, count: 24, goldRatio: 0.42 },
  ];

  let total = 0;
  for (let i = 0; i < zones.length; i++) total += zones[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const iceWhite = new THREE.Color(0xf0faff);
  const iceCyan = new THREE.Color(0x8be6ff);
  const skyBlue = new THREE.Color(0xbae6fd);
  const champagneGold = new THREE.Color(0xffe9ab);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let zIdx = 0; zIdx < zones.length; zIdx++) {
    const zn = zones[zIdx];
    for (let k = 0; k < zn.count; k++) {
      positions[idx * 3] = zn.cx + (rng() - 0.5) * 2.0 * zn.sx;
      positions[idx * 3 + 1] = Math.max(2.5, zn.cy + (rng() - 0.5) * 2.0 * zn.sy);
      positions[idx * 3 + 2] = zn.cz + (rng() - 0.5) * 2.0 * zn.sz;

      const pick = rng();
      if (pick < zn.goldRatio) {
        tmpCol.copy(champagneGold);
      } else if (pick < 0.62) {
        tmpCol.copy(iceCyan);
      } else if (pick < 0.84) {
        tmpCol.copy(skyBlue);
      } else {
        tmpCol.copy(iceWhite);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 3.8 + rng() * 5.6;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 1.4 + rng() * 3.1;
      idx++;
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  // P1-6：显式开启 depthTest: true 且严格限制点径 <= 13.5px，绝不穿透遮挡战旗或印出硕大十字贴片！
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.85 },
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
      varying float vGlint;
      void main() {
        vColor = aColor;
        float w1 = 0.5 + 0.5 * sin(uTime * aSpeed + aPhase);
        float w2 = 0.5 + 0.5 * cos(uTime * (aSpeed * 0.63) + aPhase * 1.9);
        vGlint = 0.35 + 0.65 * pow(w1 * 0.65 + w2 * 0.35, 2.2);
        vec3 p = position;
        p.x += sin(uTime * 0.45 + aPhase) * 0.38;
        p.y += cos(uTime * 0.35 + aPhase * 1.3) * 0.22;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        float dist = max(14.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / dist) * (0.82 + 0.24 * vGlint), 1.8, 13.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vGlint;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        // 细腻冰晶微芒 + 柔晕（克制十字星芒强度，呈现轻盈钻石尘感）
        float core = exp(-d * d * 42.0);
        float halo = smoothstep(0.48, 0.04, d) * 0.30;
        float crossFlare = (exp(-abs(p.x) * 34.0) * exp(-abs(p.y) * 7.5) +
                            exp(-abs(p.y) * 34.0) * exp(-abs(p.x) * 7.5)) * 0.20;
        float alpha = clamp((core + halo + crossFlare) * vGlint * uIntensity, 0.0, 0.92);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.96), core * 0.65);
        gl_FragColor = vec4(col * (1.02 + core * 0.35), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 冰封峡谷远景增强入口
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
  group.name = 'ice_canyon_far_layer';

  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -25 处与全景弧幕硬穿模的 7 座低模 7 面远山（farPeakSpecs）
   *    严禁触碰中景 11 座主冰川断崖、极光天幕、出口、交互与艾诺 NPC；dispose() 100% 复原。
   * ========================================================================== */
  const maskedFarPeaks = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'CylinderGeometry' &&
        obj.position &&
        obj.position.z <= -25
      ) {
        maskedFarPeaks.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景弧幕（assets/world3d/backdrops/ice_canyon_far.webp）
   *    基准：同心弧心 ARC_CENTER_Z = +20.0，弧幕中心 z = -42.0, y = 6.6
   *    width = 112, height = 43 → 百丈透亮冰川绝壁与极寒蓝天在中央裂口壮阔铺陈，
   *    顶缘柔雾渐隐入极光天穹，底部顺畅衔接到峡谷覆雪高坡。
   * ========================================================================== */
  const ARC_CENTER_Z = 20.0;
  const backdropPivot = new THREE.Group();
  // P1-6：略微抬高并加高全景弧幕，让手绘 ice_canyon_far.webp 冰川绝壁与极光天际线在敞开的中上视窗鲜明绽放
  backdropPivot.position.set(0, 8.0, -42.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/ice_canyon_far.webp',
    fallbackType: 'snow',
    width: 114,
    height: 45,
    curveRadius: ARC_CENTER_Z - (-42.0),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.84,
    parallax: 0.12,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 高空掠雪冰晶云带（2 层同心弧幕 GLSL，水平无缝掠雪，极寒明透折射日光）
   * ========================================================================== */
  const cloudTexA = createIceCloudBandTex(THREE, tracker, 613);
  const cloudTexB = createIceCloudBandTex(THREE, tracker, 947);

  function buildIceCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xf0f9ff) },
        uGlowTint: { value: new THREE.Color(0xffe7ba) },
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
          float sideFade = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x);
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
    cloudBands.push(buildIceCloudBand({
      zPos: -38.4,
      yPos: 24.4,
      width: 102,
      height: 10.6,
      tex: cloudTexA,
      repeatX: 1.55,
      speed: 0.0115,
      baseOpacity: 0.34,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildIceCloudBand({
      zPos: -36.6,
      yPos: 20.0,
      width: 96,
      height: 7.4,
      tex: cloudTexB,
      repeatX: 1.90,
      speed: 0.0175,
      baseOpacity: 0.24,
    }));
  }

  /* ==========================================================================
   * 4. 多层次透亮冰川寒雾山脊（z = -35.2 / -30.8 / -26.4 同心弧幕）
   *    中央峡谷加宽 U 型裂口彻底避让主绝壁与极光，两翼轻薄寒雾强化空间层次
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -35.2,
      yPos: 5.0,
      width: 98,
      height: 13.6,
      baseOpacity: 0.24,
      parallaxFactor: 0.24,
      dayHex: 0xd8f1ff,
      duskHex: 0xcbe4fa,
      nightHex: 0x4f78b4,
      texOpts: {
        seed: 211,
        canyonNotchDepth: 0.38,
        baseYRatio: 0.56,
        ridgeAmp: 0.32,
        iceTopColor: '#eaf8ff',
        iceBodyColor: '#69a6da',
        mistColor: '#d0edff',
        rimColor: '#fff6dc',
        mistOpacity: 0.64,
        peaks: [
          { u: 0.14, w: 0.13, h: 0.78 },
          { u: 0.28, w: 0.10, h: 0.48 },
          { u: 0.73, w: 0.10, h: 0.52 },
          { u: 0.87, w: 0.13, h: 0.76 },
        ],
      },
    },
    {
      zPos: -30.8,
      yPos: 3.2,
      width: 90,
      height: 10.2,
      baseOpacity: 0.20,
      parallaxFactor: 0.16,
      dayHex: 0xbce6ff,
      duskHex: 0xb2d5f5,
      nightHex: 0x3f659e,
      texOpts: {
        seed: 443,
        canyonNotchDepth: 0.34,
        baseYRatio: 0.60,
        ridgeAmp: 0.26,
        iceTopColor: '#dff5ff',
        iceBodyColor: '#4c88c4',
        mistColor: '#bde5ff',
        rimColor: '#ffefd0',
        mistOpacity: 0.68,
        peaks: [
          { u: 0.17, w: 0.12, h: 0.60 },
          { u: 0.30, w: 0.08, h: 0.34 },
          { u: 0.71, w: 0.09, h: 0.38 },
          { u: 0.84, w: 0.12, h: 0.64 },
        ],
      },
    },
    {
      zPos: -26.4,
      yPos: 1.7,
      width: 84,
      height: 7.0,
      baseOpacity: 0.16,
      parallaxFactor: 0.09,
      dayHex: 0xe2f5ff,
      duskHex: 0xcde3f8,
      nightHex: 0x345588,
      texOpts: {
        seed: 787,
        canyonNotchDepth: 0.22,
        baseYRatio: 0.64,
        ridgeAmp: 0.18,
        iceTopColor: '#effaff',
        iceBodyColor: '#6ca4d8',
        mistColor: '#d9f2ff',
        rimColor: '#fff9e8',
        mistOpacity: 0.84,
        peaks: [
          { u: 0.15, w: 0.14, h: 0.36 },
          { u: 0.84, w: 0.14, h: 0.38 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createGlacierMistRidgeTex(THREE, tracker, rc.texOpts);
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
      phase: i * 1.85,
    });
  }

  /* ==========================================================================
   * 5. 冰崖极寒日光折射微闪粒子层 & 远空峡谷天隙体积光柱（零新增 PointLight）
   * ========================================================================== */
  const prismSparkles = createGlacierPrismSparkles(THREE, tracker, rng);
  group.add(prismSparkles.points);

  const farShafts = [];
  const shaftSpecs = [
    { x: -1.8, y: 14.2, z: -21.5, rz: -0.26, rx: 0.18, topR: 1.5, botR: 4.8, height: 24, op: 0.16 },
    { x: 2.6,  y: 15.0, z: -23.0, rz: -0.22, rx: 0.16, topR: 1.3, botR: 4.2, height: 25, op: 0.14 },
  ];
  for (let i = 0; i < shaftSpecs.length; i++) {
    const ss = shaftSpecs[i];
    const sh = H.createVolumetricShaft(tracker, {
      topR: ss.topR,
      botR: ss.botR,
      height: ss.height,
      color: 0xdaf4ff,
      opacity: ss.op,
    });
    sh.mesh.position.set(ss.x, ss.y, ss.z);
    sh.mesh.rotation.set(ss.rx, 0, ss.rz);
    group.add(sh.mesh);
    farShafts.push({ shaft: sh, baseOp: ss.op, phase: i * 2.1 });
  }

  /* ==========================================================================
   * 6. 实时动态主循环 update(dt, elapsed, env) — 热循环零每帧 GC
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -12.0;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 12.0;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配明亮通透冰川调色板（严防黄昏/暴雪发灰发黑）
  const cDayBackdrop = new THREE.Color(0xf6fcff);
  const cDuskBackdrop = new THREE.Color(0xedf5ff);
  const cDuskGoldRim = new THREE.Color(0xffe7cf);
  const cNightBackdrop = new THREE.Color(0x6d98d6);
  const cFogDay = new THREE.Color(0xdcf0ff);
  const cFogDusk = new THREE.Color(0xcde2f8);
  const cFogNight = new THREE.Color(0x3a5d94);
  const cFlash = new THREE.Color(0xe6f7ff);

  const cCloudDay = new THREE.Color(0xf4fbff);
  const cCloudDusk = new THREE.Color(0xe4effc);
  const cCloudNight = new THREE.Color(0x6c96d0);
  const cCloudGlowDay = new THREE.Color(0xfff5d8);
  const cCloudGlowDusk = new THREE.Color(0xffd7a3);
  const cCloudGlowNight = new THREE.Color(0x9be2ff);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0.15, e.windStrength ?? 0.85);
    const snow = THREE.MathUtils.clamp(e.snowIntensity || e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !safeDt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.2));
    }

    // 1. 全景冰川绝壁弧幕：明亮清透冰蓝 + 香槟金天光折射
    backdropPivot.position.x = smoothCamX * 0.28;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) {
        tmpColB.copy(cDuskBackdrop).lerp(cDuskGoldRim, 0.36);
        tmpColA.lerp(tmpColB, dusk * 0.72);
      }
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.76);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.82);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.85);

      const hazeMix = Math.min(0.28, fog * 0.22 + snow * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.45);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 保持清晰明亮的冰川反照率，让 ice_canyon_far.webp 冰崖与极光层次通透鲜活
      const dayLit = 0.84 + sun * 0.14;
      const duskLit = 0.82;
      const nightLit = 0.56;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.08);
      backdrop.material.emissiveIntensity = emit + lightning * 0.48;
    }

    // 2. 高空掠雪冰晶云带
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.72);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.78);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.55);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.78);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.82);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.75 + wind * 1.35)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.30 + dusk * 0.46 + sun * 0.16;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.72,
        cb.baseOpacity * (0.88 + fog * 0.28 + snow * 0.18) * (1 - night * 0.18) + lightning * 0.20
      );
      cb.mesh.position.x = smoothCamX * (0.24 - i * 0.04);
    }

    // 3. 三层透亮冰川寒雾山脊
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.82);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.84);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.42 + mr.phase);
      mr.mat.opacity = Math.min(0.56, mr.baseOpacity * (0.86 + fog * 0.58 + snow * 0.18) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.16 + mr.phase) * 0.42;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.24 + mr.phase) * 0.07;
    }

    // 4. 冰崖极寒日光折射微闪粒子层
    prismSparkles.material.uniforms.uTime.value = elapsed;
    const sparklePower = (0.72 + sun * 0.38 + dusk * 0.26 + night * 0.24 + lightning * 0.55) * (1.0 - fog * 0.25);
    prismSparkles.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(sparklePower, 0.42, 1.38);

    // 5. 远空峡谷天隙冰青-香槟金体积光柱
    const shaftCol = dusk > 0.42 ? 0xffe4b8 : night > 0.48 ? 0x8be2ff : 0xe4f7ff;
    const shaftFactor = 0.72 + sun * 0.45 + dusk * 0.36 + night * 0.22 + lightning * 0.55;
    for (let i = 0; i < farShafts.length; i++) {
      const fs = farShafts[i];
      const shimmer = 0.88 + 0.12 * Math.sin(elapsed * 0.85 + fs.phase);
      fs.shaft.setState(shaftCol, Math.min(0.32, fs.baseOp * shaftFactor * shimmer), elapsed);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedFarPeaks.length; i++) {
      try {
        maskedFarPeaks[i].obj.visible = maskedFarPeaks[i].prevVisible;
      } catch (_) {}
    }
    maskedFarPeaks.length = 0;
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
