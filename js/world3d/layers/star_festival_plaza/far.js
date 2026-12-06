/**
 * js/world3d/layers/star_festival_plaza/far.js
 * 王都 · 星辰祭夜市广场（star_festival_plaza）— 远景增强层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、tracker 全量释放契约：
 *   1. 可逆掩隐原场景 z <= -29 处与星灯大圣堂全景弧幕硬穿模的 6 座低模深蓝方块天际线塔（dispose 完整复原）
 *   2. 抬高放宽挂载高清手绘全景弧幕 assets/world3d/backdrops/star_festival_plaza_far.webp
 *      （width=114, height=36, yPos=7.2, 同心弧心 Z_center=+21.5，确保大圣堂玫瑰花窗、尖塔群与银河浮灯从屋脊上方壮阔展露）
 *   3. 2 层星穹银河薄云带（同心弧幕 GLSL Shader，水平无缝缓移，昼夜/风雾/闪电联动）
 *   4. 漫天缓缓升腾的远空祈愿星灯海（GLSL Shader Points，暖琥珀金 + 雪瓷冰青双色柔光灯晕，循环缓升摇曳）
 *   5. 远处大圣堂玫瑰窗格与王都阶梯城郭节庆暖星点（GLSL Shader Points，呼吸微闪烁）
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
 * 确保多层星云与背景在相机横移和广角仰视下永不穿模或互相相交。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 40, segsY = 2) {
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
 * 绘制无缝水平循环的星穹银河薄云带贴图（深靛蓝微云 + 冰青星尘流 + 暖金灯映底缘）
 */
function createMilkyWayCloudBandTex(THREE, tracker, seed = 701, galaxyBias = 0.6) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 绵软飘逸的夜空星云与银河薄雾带（越界镜像保证 RepeatWrapping 零接缝）
  const clusterCount = 12;
  const puffs = [];
  for (let cl = 0; cl < clusterCount; cl++) {
    const u = cl / clusterCount;
    const baseCx = u * w + (rng() - 0.5) * 60;
    // 轻微斜向波浪银河走向，呼应原画左斜上方的银河光带
    const baseCy = h * (0.48 + Math.sin(u * Math.PI * 2.0 + seed * 0.13) * 0.16 + (rng() - 0.5) * 0.12);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 140) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 48,
        rx: 48 + rng() * 88,
        ry: 16 + rng() * 30,
        alpha: 0.14 + rng() * 0.20,
        iceTint: rng() < galaxyBias,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 星云主雾体（冰蓝银白 / 幽紫靛蓝）
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.12);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.06, 0, 0, p.rx);
      if (p.iceTint) {
        gTop.addColorStop(0.0, `rgba(218, 240, 255, ${(p.alpha * 1.05).toFixed(3)})`);
        gTop.addColorStop(0.45, `rgba(116, 174, 248, ${(p.alpha * 0.62).toFixed(3)})`);
        gTop.addColorStop(1.0, 'rgba(72, 118, 214, 0)');
      } else {
        gTop.addColorStop(0.0, `rgba(202, 216, 255, ${(p.alpha * 0.92).toFixed(3)})`);
        gTop.addColorStop(0.50, `rgba(118, 134, 224, ${(p.alpha * 0.52).toFixed(3)})`);
        gTop.addColorStop(1.0, 'rgba(64, 82, 168, 0)');
      }
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 下缘承接城郭灯海的柔和香槟金映晕
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.36);
      ctx.scale(1, (p.ry * 0.62) / (p.rx * 0.88));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.04, 0, 0, p.rx * 0.88);
      gRim.addColorStop(0.0, `rgba(255, 228, 174, ${(p.alpha * 0.55).toFixed(3)})`);
      gRim.addColorStop(0.55, `rgba(214, 184, 216, ${(p.alpha * 0.24).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(180, 160, 210, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 2. 银河薄云中的微细星尘粒（沿云带轻洒）
  for (let s = 0; s < 160; s++) {
    const sx = rng() * w;
    const u = sx / w;
    const bandY = h * (0.48 + Math.sin(u * Math.PI * 2.0 + seed * 0.13) * 0.16);
    const sy = bandY + (rng() - 0.5) * h * 0.44;
    if (sy < 18 || sy > h - 18) continue;
    const sr = 0.8 + rng() * 1.9;
    ctx.fillStyle = rng() > 0.32
      ? `rgba(224, 244, 255, ${(0.35 + rng() * 0.55).toFixed(3)})`
      : `rgba(254, 240, 184, ${(0.35 + rng() * 0.50).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. 上下柔边遮罩（左右保持无缝循环）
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
 * 构建漫天缓缓升腾的远空祈愿星灯海（GLSL Shader Points）
 * - 暖琥珀金 + 雪瓷冰青双色柔光灯晕，纯 GPU 循环缓升摇曳（零每帧 CPU 遍历与 GC）
 * - 分布在 z: -36.5 ~ -18.5、x: -50 ~ +50、y: 3.0 ~ 31.5 的宽广夜空弧带
 */
function createRisingSkyLanternSea(THREE, tracker, rng, count = 240) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  const kinds = new Float32Array(count); // 0 = 暖琥珀星灯, 1 = 雪瓷冰青祈愿星芒

  const warmAmber = new THREE.Color(0xffb84d);
  const warmGold = new THREE.Color(0xffd778);
  const champGlow = new THREE.Color(0xfff0b8);
  const iceCyan = new THREE.Color(0x88dcff);
  const snowPorcelain = new THREE.Color(0xdcf4ff);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < count; i++) {
    // 略微沿弧幕曲率排布，避免两侧冲进中景建筑
    const u = (rng() - 0.5) * 2.0; // -1..1
    const baseX = u * 48.0;
    const baseZ = -20.0 - rng() * 15.8 + (u * u) * 3.8;
    const baseY = rng(); // 归一化初始高度 0..1，由着色器映射至 [yMin, yMax]

    positions[i * 3] = baseX;
    positions[i * 3 + 1] = baseY;
    positions[i * 3 + 2] = baseZ;

    const isIce = rng() > 0.72;
    kinds[i] = isIce ? 1.0 : 0.0;
    if (isIce) {
      tmpCol.copy(rng() > 0.42 ? iceCyan : snowPorcelain);
    } else {
      const r = rng();
      if (r < 0.36) tmpCol.copy(warmAmber);
      else if (r < 0.78) tmpCol.copy(warmGold);
      else tmpCol.copy(champGlow);
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;

    // 远近结合尺寸（大灯笼暖晕 + 细密星芒）
    sizes[i] = isIce ? (7.5 + rng() * 9.5) : (10.5 + rng() * 15.5);
    speeds[i] = 0.014 + rng() * 0.022;
    phases[i] = rng() * Math.PI * 2;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.32 },
      uIntensity: { value: 1.0 },
      uYMin: { value: 4.8 },
      uYMax: { value: 31.8 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aSpeed;
      attribute float aPhase;
      attribute float aKind;
      uniform float uTime;
      uniform float uWind;
      uniform float uYMin;
      uniform float uYMax;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;
      varying float vFlicker;

      void main() {
        float t = fract(position.y + uTime * aSpeed);
        float wy = mix(uYMin, uYMax, t);
        float swayX = sin(uTime * (0.65 + aSpeed * 14.0) + aPhase) * (0.75 + uWind * 0.95)
                    + (t - 0.5) * uWind * 2.8;
        float swayZ = cos(uTime * 0.48 + aPhase * 1.3) * 0.45;
        vec3 worldP = vec3(position.x + swayX, wy, position.z + swayZ);

        // 底部自城郭屋脊后柔和升起、顶缘融于星穹淡出
        float envFade = smoothstep(0.0, 0.14, t) * smoothstep(1.0, 0.82, t);
        vFlicker = 0.78 + 0.16 * sin(uTime * (2.2 + aSpeed * 45.0) + aPhase)
                        + 0.08 * sin(uTime * 5.7 + aPhase * 2.1);
        vColor = aColor;
        vAlpha = envFade;
        vKind = aKind;

        vec4 mvPos = modelViewMatrix * vec4(worldP, 1.0);
        float dist = max(14.0, -mvPos.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (42.0 / dist) * (0.88 + 0.16 * vFlicker), 2.5, 34.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;
      varying float vFlicker;

      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;

        // 暖灯模式：微竖椭圆纸灯体 + 柔和暖金晕圈；冰青星芒模式：菱形星芯 + 十字柔芒
        vec2 lanternP = vec2(p.x * 1.28, p.y * 0.92);
        float ld = length(lanternP);
        float lanternBody = smoothstep(0.24, 0.06, ld) * 0.88;
        float lanternCore = exp(-dot(p - vec2(0.0, -0.04), p - vec2(0.0, -0.04)) * 34.0);
        float softHalo = smoothstep(0.50, 0.04, d) * 0.48;
        float crossStar = (exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 5.8) +
                           exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 5.8)) * 0.42;

        float lum = mix(
          lanternBody * 0.75 + lanternCore * 0.85 + softHalo,
          lanternCore * 0.95 + softHalo * 0.78 + crossStar,
          vKind
        );
        float alpha = clamp(lum * vAlpha * vFlicker * uIntensity, 0.0, 1.0);
        if (alpha < 0.006) discard;

        vec3 hotCore = mix(vec3(1.0, 0.96, 0.82), vec3(0.92, 0.98, 1.0), vKind);
        vec3 col = mix(vColor, hotCore, clamp(lanternCore * 0.68, 0.0, 0.85));
        gl_FragColor = vec4(col * (0.95 + lanternCore * 0.45), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 构建远处大圣堂窗格、圣堂主塔星冠与王都阶梯城郭节庆暖星点（GLSL Shader Points）
 * 精确贴合 star_festival_plaza_far.webp 的建筑群与玫瑰花窗位置，营造活体呼吸感。
 */
function createCathedralAndCityStars(THREE, tracker, rng) {
  const clusters = [
    // 右上方星灯大圣堂玫瑰花窗与群塔圣光（对齐抬高后 y=9.4 弧幕的玫瑰窗与尖塔位置）
    { cx: 19.5, cy: 10.6, cz: -34.6, sx: 8.5, sy: 2.6, sz: 1.6, count: 34, iceBias: 0.52 },
    { cx: 21.8, cy: 15.6, cz: -35.2, sx: 4.2, sy: 1.8, sz: 1.2, count: 14, iceBias: 0.72 },
    // 中右高架桥拱与大圣堂基座灯火
    { cx: 11.5, cy: 7.4,  cz: -34.2, sx: 9.2, sy: 1.8, sz: 1.8, count: 24, iceBias: 0.28 },
    // 中央远岸山城阶梯灯火
    { cx: -3.5, cy: 6.2,  cz: -34.8, sx: 11.5, sy: 1.6, sz: 1.8, count: 26, iceBias: 0.22 },
    // 左侧山麓穹顶钟楼与远岸街屋灯火
    { cx: -22.5, cy: 6.4, cz: -33.2, sx: 10.5, sy: 2.0, sz: 2.0, count: 24, iceBias: 0.24 },
    // 左上银河星轨璀璨闪烁主星
    { cx: -16.0, cy: 14.8, cz: -35.6, sx: 15.0, sy: 3.6, sz: 1.5, count: 32, iceBias: 0.80 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const warmGold = new THREE.Color(0xffd77e);
  const warmAmber = new THREE.Color(0xffb556);
  const ivoryGlow = new THREE.Color(0xfff4d6);
  const starIce = new THREE.Color(0x9ce2ff);
  const royalSky = new THREE.Color(0x7cc4ff);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
    const cl = clusters[cIdx];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(2.2, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick < cl.iceBias) {
        tmpCol.copy(rng() > 0.45 ? starIce : royalSky);
      } else if (pick < 0.72) {
        tmpCol.copy(warmGold);
      } else if (pick < 0.88) {
        tmpCol.copy(warmAmber);
      } else {
        tmpCol.copy(ivoryGlow);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      // 远景大圣堂尖塔星点略微收敛尺寸，避免雪白尖顶泛光粘连
      const isSpireCluster = cIdx === 0 || cIdx === 1;
      sizes[idx] = isSpireCluster ? (4.0 + rng() * 6.8) : (5.0 + rng() * 9.0);
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 1.2 + rng() * 2.6;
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
      uIntensity: { value: 0.76 },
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
        float wB = sin(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vTwinkle = 0.58 + 0.28 * wA + 0.16 * wB;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float dist = max(14.0, -mvPos.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist) * (0.86 + 0.20 * vTwinkle), 2.0, 26.0);
        gl_Position = projectionMatrix * mvPos;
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
        float flare = (exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 6.0) +
                       exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 6.0)) * 0.34;
        float alpha = clamp((core + halo + flare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.98, 0.94), core * 0.55);
        gl_FragColor = vec4(col * (0.95 + core * 0.42), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 王都星辰祭夜市广场远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
export function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'star_festival_plaza_far_layer';

  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -29 处与星灯大圣堂弧幕硬穿模的 6 座低模深蓝方块天际线塔
   *    （严格按 Group + 位置 z ∈ [-36, -29] + 塔体结构特征匹配，绝不触碰中景排屋/浮灯/烟花）
   * ========================================================================== */
  const maskedFarTowers = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isGroup &&
        obj.position &&
        obj.position.z <= -29.0 &&
        obj.position.z >= -36.5 &&
        Array.isArray(obj.children) &&
        obj.children.length >= 4
      ) {
        const firstChild = obj.children[0];
        if (
          firstChild &&
          firstChild.isMesh &&
          firstChild.geometry &&
          firstChild.geometry.type === 'BoxGeometry' &&
          firstChild.geometry.parameters &&
          firstChild.geometry.parameters.height >= 10
        ) {
          maskedFarTowers.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        }
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘全景弧幕（assets/world3d/backdrops/star_festival_plaza_far.webp）
   *    - 抬升至 backdropPivot.y = 9.4、height = 18.4（世界高度 y ∈ [0.2, 18.6]）
   *    - UV 纵向裁切采样 v ∈ [0.47, 1.0]，彻底剔除原画下方 2D 前景帐篷/广场，
   *      仅保留哥特大圣堂尖塔群、玫瑰花窗、远岸灯火与星穹银河
   *    - 配合定制纵横柔边 alphaMap（y < 4.5 渐隐）+ 蓝紫暮夜大气薄雾弧带，
   *      让 3D 天球仪背后只剩清朗大圣堂尖塔与浩瀚星空！
   * ========================================================================== */
  const ARC_CENTER_Z = 21.5;
  const BACKDROP_V_MIN = 0.47;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 9.4, -40.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/star_festival_plaza_far.webp',
    fallbackType: 'star_festival_plaza',
    width: 114,
    height: 18.4,
    curveRadius: ARC_CENTER_Z - (-40.5),
    fog: false,
    opacity: 0.99,
    tint: 0xc6dbf2,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.56,
    parallax: 0.11,
    segsX: 44,
    segsY: 10,
    depthWrite: false,
  });

  // 重映射弧幕几何体纵向 UV 至 [0.47, 1.0]，杜绝 2D 前景帐篷进入 3D 天球仪视野
  if (backdrop.mesh && backdrop.mesh.geometry && backdrop.mesh.geometry.attributes && backdrop.mesh.geometry.attributes.uv) {
    const uvAttr = backdrop.mesh.geometry.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      const origV = uvAttr.getY(i);
      uvAttr.setY(i, BACKDROP_V_MIN + origV * (1.0 - BACKDROP_V_MIN));
    }
    uvAttr.needsUpdate = true;
  }

  // 定制高柔边 alphaMap（匹配 v ∈ [0.47, 1.0]，在 y < 4.5 即 v < 0.59 处柔和淡出）
  const fadeCanvas = makeSafeCanvas(256, 256);
  if (fadeCanvas && backdrop.material) {
    const fg = fadeCanvas.getContext('2d');
    if (fg) {
      fg.fillStyle = '#000000';
      fg.fillRect(0, 0, 256, 256);
      // 纵向渐变（canvas y = (1 - v) * 256）
      const vG = fg.createLinearGradient(0, 0, 0, 256);
      vG.addColorStop(0.00, '#000000'); // v = 1.00 顶边淡入 3D 星空穹顶
      vG.addColorStop(0.05, '#ffffff'); // v = 0.95
      vG.addColorStop(0.35, '#ffffff'); // v = 0.65 (world y ≈ 6.4)
      vG.addColorStop(0.41, '#b8b8b8'); // v = 0.59 (world y ≈ 4.4)
      vG.addColorStop(0.47, '#262626'); // v = 0.53 (world y ≈ 2.2)
      vG.addColorStop(0.52, '#000000'); // v = 0.48 (world y ≈ 0.5)
      vG.addColorStop(1.00, '#000000');
      fg.fillStyle = vG;
      fg.fillRect(0, 0, 256, 256);

      // 左右边缘柔和淡出
      fg.globalCompositeOperation = 'multiply';
      const hG = fg.createLinearGradient(0, 0, 256, 0);
      hG.addColorStop(0.00, '#000000');
      hG.addColorStop(0.08, '#ffffff');
      hG.addColorStop(0.92, '#ffffff');
      hG.addColorStop(1.00, '#000000');
      fg.fillStyle = hG;
      fg.fillRect(0, 0, 256, 256);
      fg.globalCompositeOperation = 'source-over';

      const customAlphaTex = new THREE.CanvasTexture(fadeCanvas);
      customAlphaTex.wrapS = THREE.ClampToEdgeWrapping;
      customAlphaTex.wrapT = THREE.ClampToEdgeWrapping;
      customAlphaTex.needsUpdate = true;
      backdrop.material.alphaMap = tracker.tex(customAlphaTex);
      backdrop.material.transparent = true;
      backdrop.material.needsUpdate = true;
    }
  }
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  // 2.5 下缘蓝紫大气柔和雾带（z = -39.4, y ∈ [-0.4, 6.4]，无缝衔接远景大圣堂底缘与 3D 天球仪背景）
  const lowerMistGeo = createConcentricArcGeo(THREE, tracker, 112, 6.8, ARC_CENTER_Z - (-39.4), 36, 2);
  const lowerMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    fog: false,
    uniforms: {
      uColorLow: { value: new THREE.Color(0x142048) },
      uColorHigh: { value: new THREE.Color(0x28356e) },
      uOpacity: { value: 0.62 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorLow;
      uniform vec3 uColorHigh;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        // 底部稳固覆盖远地平线、y > 4.5（vUv.y > 0.72）平滑消散露出大圣堂与远城灯火
        float topFade = smoothstep(1.0, 0.42, vUv.y);
        float botFade = smoothstep(0.0, 0.18, vUv.y);
        vec3 col = mix(uColorLow, uColorHigh, smoothstep(0.15, 0.85, vUv.y));
        float alpha = sideFade * topFade * botFade * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const lowerMistMesh = new THREE.Mesh(lowerMistGeo, lowerMistMat);
  lowerMistMesh.position.set(0, 3.0, -39.4);
  group.add(lowerMistMesh);

  /* ==========================================================================
   * 3. 2 层星穹银河薄云带（同心弧幕 GLSL Shader，水平无缝缓移，零穿模）
   * ========================================================================== */
  const cloudTexA = createMilkyWayCloudBandTex(THREE, tracker, 701, 0.68);
  const cloudTexB = createMilkyWayCloudBandTex(THREE, tracker, 1307, 0.45);

  function buildGalaxyCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 36, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xc8e0ff) },
        uGlowTint: { value: new THREE.Color(0xffe1a6) },
        uGlowMix: { value: 0.38 },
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
          float sideFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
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
    cloudBands.push(buildGalaxyCloudBand({
      zPos: -37.6,
      yPos: 21.8,
      width: 108,
      height: 12.8,
      tex: cloudTexA,
      repeatX: 1.45,
      speed: 0.0042,
      baseOpacity: 0.36,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildGalaxyCloudBand({
      zPos: -35.8,
      yPos: 15.6,
      width: 102,
      height: 9.6,
      tex: cloudTexB,
      repeatX: 1.75,
      speed: 0.0068,
      baseOpacity: 0.28,
    }));
  }

  /* ==========================================================================
   * 4. 漫天缓缓升腾的远空祈愿星灯海（暖琥珀金 + 雪瓷冰青双色柔光灯晕）
   * ========================================================================== */
  const lanternSea = createRisingSkyLanternSea(THREE, tracker, rng, isSoftware ? 160 : 240);
  group.add(lanternSea.points);

  /* ==========================================================================
   * 5. 远处大圣堂窗格与王都城郭节庆暖星点
   * ========================================================================== */
  const cathedralStars = createCathedralAndCityStars(THREE, tracker, rng);
  group.add(cathedralStars.points);

  /* ==========================================================================
   * 6. 逐帧实时更新 update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -17.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 17.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色彩（热循环零 new Color）
  const cDayBackdrop = new THREE.Color(0xd0e2fa);
  const cDuskBackdrop = new THREE.Color(0xf4decb);
  const cNightBackdrop = new THREE.Color(0xb4cbe8); // 将远景中轴纯白城堡尖顶压暗 ~15% 转为月光冰蓝灰白，让前方香槟金星核剪影更突出
  const cFogDay = new THREE.Color(0xc8dcf8);
  const cFogDusk = new THREE.Color(0x9b7fa6);
  const cFogNight = new THREE.Color(0x1b2e5a);
  const cFlash = new THREE.Color(0xe0f2fe);

  const cCloudDay = new THREE.Color(0xdcebff);
  const cCloudDusk = new THREE.Color(0xc8b6e6);
  const cCloudNight = new THREE.Color(0x9ac4ff);
  const cCloudGlowDay = new THREE.Color(0xfff0d4);
  const cCloudGlowDusk = new THREE.Color(0xffbd86);
  const cCloudGlowNight = new THREE.Color(0xffd78a);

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

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 同步相机横移，赋予星灯大圣堂弧幕自然远景视差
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

    // 1. 主手绘全景弧幕色彩与自发光（保留星辰祭夜晚大圣堂的璀璨高光，平滑适应昼昏夜雨雾）
    backdropPivot.position.x = smoothCamX * 0.25;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.78);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.92);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.85);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.90);

      const hazeMix = Math.min(0.40, fog * 0.32 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 远景中轴纯白城堡尖顶再压暗 ~15% 转为月光冰蓝灰白，烘托前方香槟金星核与天球仪剪影
      const dayEmit = 0.52 + sun * 0.06;
      const duskEmit = 0.60;
      const nightEmit = 0.56;
      let emit = THREE.MathUtils.lerp(dayEmit, duskEmit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightEmit, night);
      emit *= (1.0 - fog * 0.16);
      backdrop.material.emissiveIntensity = Math.min(0.88, emit + lightning * 0.22);
    }

    // 1.5 下缘蓝紫大气柔和雾带随昼夜/雾雨平滑联动
    lowerMistMesh.position.x = smoothCamX * 0.24;
    tmpColA.setHex(0x6e8ac2);
    if (dusk > 0.01) tmpColA.lerp(cFogDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cFogNight, night * 0.94);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.32);
    lowerMistMat.uniforms.uColorLow.value.copy(tmpColA);
    tmpColB.setHex(0x88a2d6);
    if (dusk > 0.01) tmpColB.lerp(cCloudDusk, dusk * 0.82);
    if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.72);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.36);
    lowerMistMat.uniforms.uColorHigh.value.copy(tmpColB);
    lowerMistMat.uniforms.uOpacity.value = Math.min(0.84, 0.56 + night * 0.14 + fog * 0.18 + rain * 0.08);

    // 2. 2 层星穹银河薄云带缓行联动
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.90);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.50);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.85);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.88);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.65 + wind * 1.4)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.32 + dusk * 0.44 + night * 0.28;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.64,
        cb.baseOpacity * (0.85 + fog * 0.28 + rain * 0.14 + night * 0.18) + lightning * 0.16
      );
      cb.mesh.position.x = smoothCamX * (0.22 - i * 0.04);
    }

    // 3. 漫天升腾的远空祈愿星灯海（昼弱、昏暖、夜炽，受雾气与闪电自然影响）
    const uLantern = lanternSea.material.uniforms;
    uLantern.uTime.value = elapsed;
    uLantern.uWind.value = wind;
    const lanternBright = (0.34 + dusk * 0.62 + night * 0.88) * (1.0 - fog * 0.34) * (1.0 - rain * 0.18);
    uLantern.uIntensity.value = THREE.MathUtils.clamp(lanternBright + lightning * 0.18, 0.20, 1.35);
    lanternSea.points.position.x = smoothCamX * 0.14;

    // 4. 远处大圣堂玫瑰窗格与王都城郭节庆暖星点（配合月光冰蓝尖顶收敛泛光，凸显前景香槟金星核）
    const uStars = cathedralStars.material.uniforms;
    uStars.uTime.value = elapsed;
    const starBright = (0.22 + dusk * 0.52 + night * 0.66) * (1.0 - fog * 0.40);
    uStars.uIntensity.value = THREE.MathUtils.clamp(starBright + lightning * 0.18, 0.14, 0.98);
    cathedralStars.points.position.x = smoothCamX * 0.20;
  }

  function dispose() {
    for (let i = 0; i < maskedFarTowers.length; i++) {
      try {
        maskedFarTowers[i].obj.visible = maskedFarTowers[i].prevVisible;
      } catch (_) {}
    }
    maskedFarTowers.length = 0;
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
