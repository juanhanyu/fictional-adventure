/**
 * js/world3d/layers/requiem_basin/far.js
 * 终章 · 安魂之地（requiem_basin）— 远景全景精修层（R1 + R7 · R2 极北风暴永夜调光）
 *
 * 主题意象：极北风暴永夜深蓝黑云、幽蓝极光雪谷全景与冷银月辉层峦（拔出圣剑 swordSplit>0 后破冰绽放暖金晨曦）。
 * 规范约束：
 *   - 零 import 语句；通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载手绘全景弧幕 assets/world3d/backdrops/requiem_basin_far.webp（fallbackType: 'snow'），永夜深度冷蓝滤色彻底压制白天粉紫感
 *   - 可逆掩隐挡在弧幕前方的非 Cone 纯色远山墙（innerAlpineRidge / outerAlpineRidge）及旧版圆锥远山，
 *     保留并监听极北风暴黑云 stormCloudMesh 的 uSplit 响应圣剑破晓演出
 *     （dispose() 100% 完整复原，绝不误伤安魂石坛、残柱、石碑、圣剑、地脉军枪、低位矿晶与可走冰原地面）
 *   - 零新增 PointLight；绝不将共享 worldTex 贴图塞入 tracker.tex()；update 热循环零每帧 GC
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
 * 确保多层雪谷山脊、晨曦光幕与高空云带在任意相机横移下永不穿模。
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
 * 绘制明亮通透的银蓝 / 暖金初晴雪谷柔雾山脊贴图（中央豁口自然留白托举远谷晨曦全景）
 */
function createSnowValleyRidgeTex(THREE, tracker, {
  seed = 901,
  peaks = [],
  baseYRatio = 0.64,
  ridgeAmp = 0.24,
  valleyDipU = 0.54,
  valleyDipDepth = 0.22,
  ridgeColor = '#7ea6d8',
  snowCrestColor = '#f4f9ff',
  goldRimColor = '#fde68a',
  mistColor = '#d6e9fc',
  mistOpacity = 0.72,
  goldRimAlpha = 0.42,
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
      Math.sin(u * Math.PI * 3.0 + seed * 0.29) * 0.22 +
      Math.sin(u * Math.PI * 7.0 + seed * 0.87) * 0.12 +
      Math.cos(u * Math.PI * 15.0 + seed * 1.63) * 0.05;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.6);
    }

    // 中央雪谷天然低矮山口豁口，让主视野远景破冰霞光壮阔舒展
    const dipDu = (u - valleyDipU) / 0.22;
    elev -= valleyDipDepth * Math.exp(-dipDu * dipDu * 2.4);

    const y = h * (baseYRatio - Math.max(-0.22, Math.min(0.46, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.14, Math.min(h * 0.88, y));
  }

  // 1. 山体雪雾渐变填充（上部银蓝覆雪，下部轻盈化入晨雾）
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
  bodyGrad.addColorStop(0.0, snowCrestColor);
  bodyGrad.addColorStop(0.24, ridgeColor);
  bodyGrad.addColorStop(0.72, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(214, 233, 252, 0.0)');
  ctx.globalAlpha = 0.60;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 向阳雪脊银白高光带 + 破冰暖金晨光镶边
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x] + 1.5);
    else ctx.lineTo(x, ridgeYs[x] + 1.5);
  }
  ctx.strokeStyle = snowCrestColor;
  ctx.globalAlpha = 0.54;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  const rimGrad = ctx.createLinearGradient(0, 0, w, 0);
  rimGrad.addColorStop(0.0, 'rgba(214, 238, 255, 0.25)');
  rimGrad.addColorStop(0.38, goldRimColor);
  rimGrad.addColorStop(0.62, '#fff4cc');
  rimGrad.addColorStop(1.0, 'rgba(214, 238, 255, 0.25)');
  ctx.strokeStyle = rimGrad;
  ctx.globalAlpha = goldRimAlpha;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.restore();

  // 3. 谷底漂浮的柔软银蓝融雪晨雾团
  for (let i = 0; i < 30; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.30);
    const rx = 74 + rng() * 155;
    const ry = 16 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(214, 233, 252, 0.0)');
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

  // 4. 四周柔和羽化遮罩（零矩形硬边）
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
 * 绘制无缝水平循环的初晴高空暖金透光云带贴图
 */
function createDawnCloudBandTex(THREE, tracker, seed = 937) {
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
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 52;
    const baseCy = h * (0.34 + rng() * 0.34);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 38,
        rx: 46 + rng() * 84,
        ry: 14 + rng() * 24,
        alpha: 0.16 + rng() * 0.24,
        warm: 0.45 + rng() * 0.55,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 雪白冰蓝透光云顶
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.18);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 253, 248, ${(p.alpha * 1.1).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(218, 238, 255, ${(p.alpha * 0.62).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(218, 238, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 受光云腹（中性雪银冷灰基底，交由着色器 uGlowTint 精确区分永夜幽蓝极光与破晓暖金，杜绝永夜透出粉橘！）
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.30);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.94));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.94);
      gRim.addColorStop(0.0, `rgba(218, 236, 255, ${(p.alpha * p.warm * 0.85).toFixed(3)})`);
      gRim.addColorStop(0.58, `rgba(176, 208, 242, ${(p.alpha * p.warm * 0.40).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(176, 208, 242, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.94, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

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
 * 构建远谷天际极光/破晓光幕（默认夜雪为清透银蓝极光微芒，昼/黄昏或拔出圣剑 swordSplit>0 时绽放暖金晨曦！）
 */
function createDawnHorizonVeil(THREE, tracker, arcCenterZ) {
  const zPos = -36.6;
  const geo = createConcentricArcGeo(THREE, tracker, 96, 22, arcCenterZ - zPos, 36, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.18 },
      uWarmMix: { value: 0.05 },
      uSwordSplit: { value: 0 },
      uWarmCol: { value: new THREE.Color(0xfde68a) },
      uSilverCol: { value: new THREE.Color(0x9ad4fc) },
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
      uniform float uIntensity;
      uniform float uWarmMix;
      uniform float uSwordSplit;
      uniform vec3 uWarmCol;
      uniform vec3 uSilverCol;
      varying vec2 vUv;
      void main() {
        // 偏右雪谷山口核心（u≈0.61，对齐远谷山口；永夜呈现幽蓝极光垂幕丝波，破晓/拔剑呈暖金霞光）
        float cx = 0.61 + sin(uTime * 0.14) * 0.015;
        float dx = (vUv.x - cx) * 2.1;
        float dy = (vUv.y - 0.34) * 2.3;
        float sunGlow = exp(-(dx * dx * 1.4 + dy * dy * 2.8));

        // 永夜幽蓝极光竖向光幔折皱 + 斜射光束
        float auroraWave = 0.52 + 0.48 * sin(vUv.x * 22.0 + sin(vUv.x * 7.0 + uTime * 0.25) * 1.8 - uTime * 0.36);
        float auroraCurtain = auroraWave * smoothstep(0.18, 0.56, vUv.y) * smoothstep(0.98, 0.44, vUv.y);
        float angle = (vUv.x - cx) * 9.0 + (vUv.y - 0.25) * 2.2;
        float rays = 0.62 + 0.38 * sin(angle * 3.0 + uTime * 0.28) * cos(angle * 1.7 - uTime * 0.20);
        float horizonBand = exp(-pow((vUv.y - 0.26) * 4.2, 2.0));

        float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float vertFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.72, vUv.y);

        float warmT = clamp((sunGlow * 0.85 + 0.15) * uWarmMix + uSwordSplit * 0.60, 0.0, 1.0);
        vec3 col = mix(uSilverCol, uWarmCol, warmT);
        col += vec3(0.08, 0.36, 0.58) * auroraCurtain * (1.0 - warmT) * 0.55;
        col += vec3(1.0, 0.96, 0.84) * sunGlow * uSwordSplit * 0.58;

        float nightAurora = auroraCurtain * 0.72 * (1.0 - uWarmMix);
        float strength = (sunGlow * (0.30 + 0.68 * uWarmMix) * (0.68 + rays * 0.32) + horizonBand * 0.24 + nightAurora) * (1.0 + uSwordSplit * 0.82);
        float alpha = clamp(strength * sideFade * vertFade * uIntensity, 0.0, 0.78);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 8.2, zPos);
  mesh.renderOrder = -8;
  return { mesh, material: mat };
}

/**
 * 构建同心下缘大气雾融合幕（将冻土冰原后沿无缝化入远方冰湖雪谷全景与 scene.fog 雾色）
 */
function createHorizonFogVeil(THREE, tracker, arcCenterZ) {
  const zPos = -36.9;
  const geo = createConcentricArcGeo(THREE, tracker, 100, 14.5, arcCenterZ - zPos, 36, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uFogColor: { value: new THREE.Color(0x162748) },
      uWarmColor: { value: new THREE.Color(0xdcc28c) },
      uOpacity: { value: 0.42 },
      uWarmMix: { value: 0.03 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uFogColor;
      uniform vec3 uWarmColor;
      uniform float uOpacity;
      uniform float uWarmMix;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        float bottomRise = smoothstep(0.0, 0.14, vUv.y);
        float vertical = exp(-pow(max(0.0, vUv.y - 0.14) * 2.45, 1.6)) * bottomRise;
        float sunZone = exp(-pow((vUv.x - 0.61) / 0.24, 2.0));
        vec3 col = mix(uFogColor, uWarmColor, sunZone * uWarmMix * (0.35 + 0.65 * vUv.y));
        float alpha = clamp(vertical * sideFade * uOpacity, 0.0, 0.72);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 1.4, zPos);
  mesh.renderOrder = -9;
  return { mesh, material: mat };
}

/**
 * 构建前推羽化高山雪雾地平线过渡带（跨越 z = -17..-25, y = -0.2..3.6，彻底消弭地面后沿桌边感，
 * 将前景雪原无缝融接进 requiem_basin_far.webp 明亮冰湖近岸！）
 */
function createForwardAlpineMistBand(THREE, tracker, {
  arcCenterZ,
  zPos = -18.8,
  yPos = 1.65,
  width = 76,
  height = 4.2,
  baseOpacity = 0.56,
  seed = 1.7,
  renderOrder = -4,
} = {}) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, arcCenterZ - zPos, 40, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0x162748) },
      uCrestColor: { value: new THREE.Color(0x28436e) },
      uWarmColor: { value: new THREE.Color(0xead6a8) },
      uWarmMix: { value: 0.02 },
      uOpacity: { value: baseOpacity },
      uSeed: { value: seed },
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
      uniform vec3 uMistColor;
      uniform vec3 uCrestColor;
      uniform vec3 uWarmColor;
      uniform float uWarmMix;
      uniform float uOpacity;
      uniform float uSeed;
      varying vec2 vUv;

      void main() {
        float drift1 = sin(vUv.x * 13.0 + uTime * 0.16 + uSeed) * 0.5 + 0.5;
        float drift2 = cos(vUv.x * 27.0 - uTime * 0.22 + uSeed * 2.1) * 0.5 + 0.5;
        float wisp = 0.72 + 0.28 * (drift1 * 0.62 + drift2 * 0.38);

        // 底部平滑起雾遮蔽接缝，中部浓润羽化，上部轻柔散入冰湖与雪峰视野
        float botFeather = smoothstep(0.0, 0.24, vUv.y);
        float topFeather = exp(-pow(max(0.0, vUv.y - 0.28) * 2.35, 1.75));
        float sideFeather = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

        // 中央冰湖豁口处略减高雾，让湖面清澈倒影自然呼吸
        float centerDip = 1.0 - 0.20 * exp(-pow((vUv.x - 0.52) / 0.24, 2.0)) * smoothstep(0.32, 0.85, vUv.y);
        float sunZone = exp(-pow((vUv.x - 0.60) / 0.26, 2.0));

        vec3 col = mix(uMistColor, uCrestColor, smoothstep(0.10, 0.72, vUv.y) * 0.62 + drift1 * 0.18);
        col = mix(col, uWarmColor, sunZone * uWarmMix * (0.45 + 0.55 * vUv.y));

        float alpha = clamp(botFeather * topFeather * sideFeather * centerDip * wisp * uOpacity, 0.0, 0.78);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, yPos, zPos);
  mesh.renderOrder = renderOrder;
  return { mesh, material: mat, baseOpacity };
}

/**
 * 构建雕塑起伏低矮冰川雪堤脊（跨越 z = -15..-23，以有机三维雪丘折线彻底打破平直地平线边缘！）
 */
function createUndulatingSnowBerm(THREE, tracker, {
  width = 68,
  depth = 5.4,
  zCenter = -17.6,
  maxWingHeight = 2.4,
  centerHeight = 0.55,
  seed = 19,
  uSegs = 72,
  vSegs = 10,
} = {}) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const count = cols * rows;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 front snow skirt .. 0.48 crest .. 1.0 back slope into lake mist
    const profile = v <= 0.48
      ? Math.pow(v / 0.48, 1.05)
      : Math.pow(1.0 - (v - 0.48) / 0.52, 1.35);

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const x = (u - 0.5) * width;
      const edgeTaper = Math.sin(u * Math.PI);
      const wingFactor = Math.min(1, Math.pow(Math.abs(u - 0.52) / 0.38, 1.65));

      const waveZ =
        Math.sin(u * Math.PI * 5.0 + seed) * 1.35 +
        Math.cos(u * Math.PI * 11.0 - seed * 0.7) * 0.62;
      const z = zCenter + (v - 0.5) * depth + waveZ * Math.sin(v * Math.PI);

      const ridgeNoise =
        0.55 +
        0.26 * Math.sin(u * Math.PI * 7.0 + seed * 1.1) +
        0.16 * Math.cos(u * Math.PI * 15.0 - seed * 0.6) +
        0.08 * Math.sin(u * Math.PI * 29.0 + seed * 2.0);
      const targetH = (centerHeight + (maxWingHeight - centerHeight) * wingFactor) * Math.max(0.28, ridgeNoise) * Math.pow(edgeTaper, 0.35);
      const y = -0.18 + targetH * profile;

      const idx = iv * cols + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;

      // 雪堤顶点着色：永夜深蓝冰影底 → 冷银月光雪脊（压低过亮白底）
      const crest = Math.max(0, Math.min(1, profile * 0.90 + (1.0 - v) * 0.12));
      colors[idx * 3] = 0.34 + crest * 0.42;
      colors[idx * 3 + 1] = 0.48 + crest * 0.36;
      colors[idx * 3 + 2] = 0.68 + crest * 0.24;
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: 0x5c7ca4,
    emissive: new THREE.Color(0x0b1933),
    emissiveIntensity: 0.16,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return { mesh, material: mat };
}

/**
 * 构建远谷破冰霞光天际微粒（GLSL Shader Points：升腾的暖金、雪瓷白与冰青钻石星尘）
 */
function createFarHorizonMotes(THREE, tracker, rng) {
  const total = 180;
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cGold = new THREE.Color(0xd8c996);
  const cPearl = new THREE.Color(0xdceeff);
  const cIce = new THREE.Color(0x68c4f4);
  const cAuroraCyan = new THREE.Color(0x38a3e8);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < total; i++) {
    // 沿整片雪谷宽阔地平线与山口高空自然分布（中央山口密度略高）
    const centered = i < 72;
    const x = centered
      ? (3.0 + (rng() - 0.5) * 28.0)
      : ((rng() - 0.5) * 68.0);
    const y = 1.6 + rng() * 14.5;
    const z = -23.5 - rng() * 10.5;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const pick = rng();
    if (pick < 0.44) tmpCol.copy(cIce);
    else if (pick < 0.72) tmpCol.copy(cAuroraCyan);
    else if (pick < 0.90) tmpCol.copy(cPearl);
    else tmpCol.copy(cGold);

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;

    sizes[i] = 6.5 + rng() * 11.5;
    phases[i] = rng() * Math.PI * 2;
    speeds[i] = 0.85 + rng() * 1.9;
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
        vec3 p = position;
        // 缓慢向上轻盈飘升并循环，如初晴雪谷融冰光尘
        float rise = mod(uTime * (0.28 + aSpeed * 0.14) + aPhase * 2.1, 13.5);
        p.y = 1.6 + mod(position.y - 1.6 + rise, 14.5);
        p.x += sin(uTime * 0.42 + aPhase) * 0.65;

        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = cos(uTime * (aSpeed * 0.53) + aPhase * 1.7);
        vTwinkle = 0.56 + 0.30 * w1 + 0.14 * w2;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(12.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (40.0 / dist) * (0.9 + 0.16 * vTwinkle), 2.0, 26.0);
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
        float flare = (exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 7.0) +
                       exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 7.0)) * 0.24;
        float alpha = clamp((core + halo + flare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), core * 0.52);
        gl_FragColor = vec4(col * (0.95 + core * 0.38), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 安魂之地远景增强入口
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
  group.name = 'requiem_basin_far_layer';
  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆清理遮挡全景弧幕的非 Cone 纯色远山墙与暗炭云板（dispose 100% 复原）
   *    - 精准掩隐 innerAlpineRidge / outerAlpineRidge（vertexColors BufferGeometry 环盆地远山墙）
   *      及兼容旧版双圆锥远山，彻底释放初晴冰湖与破晓雪谷全景视野
   *    - 仅掩隐失去山体依托的高位/中央悬空崖壁魔晶簇，保留全部贴地低位魔晶、两翼岩壁、
   *      安魂石坛、7 根残缺凹槽断柱、4 座浮雕石碑、锻铁风灯、圣剑、军枪与可走冰原地面
   *    - 可逆掩隐暗灰压顶的旧风暴云板，同时读取其 uSplit 联动圣剑拔剑破晓爆发！
   * ========================================================================== */
  const restoredVisibility = [];
  const restoredScales = [];
  const seenHidden = new Set();
  const hideObj = (obj) => {
    if (!obj || seenHidden.has(obj)) return;
    seenHidden.add(obj);
    restoredVisibility.push({ obj, prevVisible: obj.visible });
    obj.visible = false;
  };
  let stormSplitUniform = null;

  if (built && built.group && Array.isArray(built.group.children)) {
    try {
      built.group.updateMatrixWorld(true);
    } catch (_) {}

    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;

      // 先捕获极北风暴黑云 stormCloudMesh 的 uSplit（保留黑云实体不隐藏，确保永夜深蓝黑云史诗氛围！）
      if (
        obj.isMesh &&
        obj.material &&
        obj.material.uniforms &&
        obj.material.uniforms.uSplit &&
        ((obj.userData && obj.userData.isStormCloud) || (obj.position && obj.position.y > 8.5 && obj.position.z < -15.0))
      ) {
        stormSplitUniform = obj.material.uniforms.uSplit;
        continue;
      }

      if (obj.userData && obj.userData.keepInFarLayer) continue;

      // (a0) 精准识别非 Cone 纯色远山墙 innerAlpineRidge / outerAlpineRidge
      //      严格避开可走雪原地面 ground（已标 keepInFarLayer 且无 vertexColors）与所有中近景地标 Group
      if (
        obj.isMesh &&
        !obj.isPoints &&
        !obj.isInstancedMesh &&
        obj.material &&
        obj.material.vertexColors &&
        obj.geometry &&
        (obj.geometry.type === 'BufferGeometry' || obj.geometry.type === 'PlaneGeometry')
      ) {
        if (!obj.geometry.boundingBox && typeof obj.geometry.computeBoundingBox === 'function') {
          try { obj.geometry.computeBoundingBox(); } catch (_) {}
        }
        const bb = obj.geometry.boundingBox;
        const isAlpineWall = bb
          ? (bb.min.z <= -8.0 && (bb.max.x - bb.min.x) >= 30.0 && (bb.max.y - bb.min.y) >= 6.0)
          : !!(obj.geometry.attributes && obj.geometry.attributes.color);
        if (isAlpineWall) {
          hideObj(obj);
          continue;
        }
      }

      // (a1) 兼容旧版 addCliffPeak 创建的双圆锥雪山 Group（y === -0.4, 2 个 ConeGeometry 子件）
      if (
        obj.isGroup &&
        obj.position &&
        Math.abs(obj.position.y - (-0.4)) < 0.05 &&
        Array.isArray(obj.children) &&
        obj.children.length === 2 &&
        obj.children[0] &&
        obj.children[0].geometry &&
        obj.children[0].geometry.type === 'ConeGeometry'
      ) {
        const radius = obj.children[0].geometry.parameters
          ? obj.children[0].geometry.parameters.radius
          : 0;
        if (obj.position.z <= -17.5 && radius >= 8.5) {
          hideObj(obj);
          continue;
        }
        if (obj.position.z <= -12.5 && Math.abs(obj.position.x) <= 9.5 && radius >= 5.5) {
          restoredScales.push({ obj, prevY: obj.scale.y });
          obj.scale.y = obj.scale.y * 0.28;
          continue;
        }
      }

      // (b) 彻底可逆隐藏所有依赖远山崖壁的悬空/孤立魔晶簇（含显式 isCliffDependent 标记与旧版兼容匹配）
      //     所有接地低位晶簇（y === 0 且稳嵌覆雪岩座）与地面地标 100% 保留
      if (obj.userData && obj.userData.isCliffDependent) {
        hideObj(obj);
        continue;
      }
      if (
        obj.isGroup &&
        obj.position &&
        obj.position.z <= -6.0 &&
        obj.position.y >= 1.5 &&
        Array.isArray(obj.children) &&
        obj.children.length >= 2 &&
        obj.children[0] &&
        obj.children[0].geometry &&
        (obj.children[0].geometry.type === 'CylinderGeometry' || obj.children[0].geometry.type === 'BufferGeometry')
      ) {
        hideObj(obj);
        continue;
      }

      // (c) 旧版 stormCloudMesh 兼容捕获：仅监听 uSplit 联动拔剑破晓，绝不隐藏风暴黑云！
      if (
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'PlaneGeometry' &&
        obj.position &&
        Math.abs(obj.position.z - (-17.5)) < 0.25 &&
        obj.position.y > 8.5 &&
        obj.material &&
        obj.material.uniforms &&
        obj.material.uniforms.uSplit
      ) {
        stormSplitUniform = obj.material.uniforms.uSplit;
      }
    }
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景远景弧幕（assets/world3d/backdrops/requiem_basin_far.webp）
   *    共享同心弧心 ARC_CENTER_Z = 20.0；z = -39.0, curveRadius = 59.0
   *    y = 4.4, height = 31 → 覆盖 y ∈ [-11.1, +19.9]：
   *    永夜下通过深冷靛蓝滤色压制原画日出粉紫亮色，仅保留雪峰与冰湖轮廓；拔剑破晓渐燃为暖金天光！
   * ========================================================================== */
  const ARC_CENTER_Z = 20.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 4.4, -39.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/requiem_basin_far.webp',
    fallbackType: 'snow',
    width: 104,
    height: 31,
    curveRadius: ARC_CENTER_Z - (-39.0),
    fog: false,
    opacity: 0.99,
    tint: 0x162b4d,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.28,
    parallax: 0.11,
    segsX: 40,
    segsY: 6,
    depthWrite: false,
  });
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -12;
  }
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 2.5 同心下缘大气雾融合幕（将盆地冻土边缘柔和融入远谷冰湖与 scene.fog 雾色）
   * ========================================================================== */
  const horizonFogVeil = createHorizonFogVeil(THREE, tracker, ARC_CENTER_Z);
  group.add(horizonFogVeil.mesh);

  /* ==========================================================================
   * 3. 远谷破冰霞光天际光幕（银蓝 + 暖金晨曦，联动圣剑拔剑破晓）
   * ========================================================================== */
  const dawnVeil = createDawnHorizonVeil(THREE, tracker, ARC_CENTER_Z);
  group.add(dawnVeil.mesh);

  /* ==========================================================================
   * 4. 初晴高空暖金透光云带（2 层同心弧幕 GLSL，水平无缝漫游）
   * ========================================================================== */
  const cloudTexA = createDawnCloudBandTex(THREE, tracker, 937);
  const cloudTexB = createDawnCloudBandTex(THREE, tracker, 1453);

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
        uTint: { value: new THREE.Color(0xf6fbff) },
        uGlowTint: { value: new THREE.Color(0xfde68a) },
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
    mesh.renderOrder = -7;
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, offset: rng() };
  }

  const cloudBands = [];
  if (cloudTexA) {
    cloudBands.push(buildCloudBand({
      zPos: -35.6,
      yPos: 17.6,
      width: 96,
      height: 11.2,
      tex: cloudTexA,
      repeatX: 1.50,
      speed: 0.0048,
      baseOpacity: 0.46,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -33.8,
      yPos: 13.2,
      width: 92,
      height: 8.6,
      tex: cloudTexB,
      repeatX: 1.80,
      speed: 0.0074,
      baseOpacity: 0.36,
    }));
  }

  /* ==========================================================================
   * 5. 三层柔和银蓝 / 暖金晨曦雪谷柔雾山脊（同心弧幕 z: -32.2 / -28.0 / -24.2）
   *    中央山口豁口刻意留低，令远方雪谷与霞光层层递进、轻盈通透
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -32.2,
      yPos: 2.2,
      width: 92,
      height: 10.0,
      baseOpacity: 0.28,
      parallaxFactor: 0.22,
      dayHex: 0xd8ecff,
      duskHex: 0x9aa4c2,
      nightHex: 0x1a2e52,
      texOpts: {
        seed: 901,
        baseYRatio: 0.62,
        ridgeAmp: 0.28,
        valleyDipU: 0.56,
        valleyDipDepth: 0.34,
        ridgeColor: '#4c72a4',
        snowCrestColor: '#c4def8',
        goldRimColor: '#a4cff6',
        mistColor: '#7ea6d4',
        mistOpacity: 0.64,
        goldRimAlpha: 0.22,
        peaks: [
          { u: 0.14, w: 0.14, h: 0.68 },
          { u: 0.32, w: 0.12, h: 0.44 },
          { u: 0.74, w: 0.13, h: 0.58 },
          { u: 0.89, w: 0.12, h: 0.66 },
        ],
      },
    },
    {
      zPos: -28.0,
      yPos: 1.3,
      width: 86,
      height: 7.4,
      baseOpacity: 0.24,
      parallaxFactor: 0.15,
      dayHex: 0xc2e0fb,
      duskHex: 0x8692b6,
      nightHex: 0x142646,
      texOpts: {
        seed: 1123,
        baseYRatio: 0.66,
        ridgeAmp: 0.22,
        valleyDipU: 0.55,
        valleyDipDepth: 0.30,
        ridgeColor: '#3f6294',
        snowCrestColor: '#b4d2f2',
        goldRimColor: '#90c2f2',
        mistColor: '#6b94c4',
        mistOpacity: 0.70,
        goldRimAlpha: 0.18,
        peaks: [
          { u: 0.18, w: 0.14, h: 0.52 },
          { u: 0.80, w: 0.14, h: 0.56 },
        ],
      },
    },
    {
      zPos: -24.2,
      yPos: 0.5,
      width: 80,
      height: 5.2,
      baseOpacity: 0.26,
      parallaxFactor: 0.08,
      dayHex: 0xe4f2ff,
      duskHex: 0x9aa8c4,
      nightHex: 0x1c3258,
      texOpts: {
        seed: 1367,
        baseYRatio: 0.72,
        ridgeAmp: 0.14,
        valleyDipU: 0.54,
        valleyDipDepth: 0.22,
        ridgeColor: '#5278aa',
        snowCrestColor: '#c8e0f8',
        goldRimColor: '#a2ccf2',
        mistColor: '#82aad6',
        mistOpacity: 0.78,
        goldRimAlpha: 0.16,
        peaks: [
          { u: 0.12, w: 0.15, h: 0.30 },
          { u: 0.86, w: 0.14, h: 0.32 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createSnowValleyRidgeTex(THREE, tracker, rc.texOpts);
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
    mesh.renderOrder = -6;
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
   * 5.5 雕塑起伏低矮冰川雪堤脊（z = -15..-23）+ 前推羽化高山雪雾过渡带（z = -17..-25, y = -0.2..3.6）
   *     彻底消除 z = -24.5 平直桌边截断，无缝衔接近景雪原与 requiem_basin_far.webp 明亮冰湖岸线！
   * ========================================================================== */
  const snowBermFront = createUndulatingSnowBerm(THREE, tracker, {
    width: 68,
    depth: 5.2,
    zCenter: -16.8,
    maxWingHeight: 2.35,
    centerHeight: 0.42,
    seed: 19,
  });
  const snowBermBack = createUndulatingSnowBerm(THREE, tracker, {
    width: 74,
    depth: 5.8,
    zCenter: -21.2,
    maxWingHeight: 3.10,
    centerHeight: 0.68,
    seed: 53,
  });
  group.add(snowBermFront.mesh, snowBermBack.mesh);

  const forwardMistBack = createForwardAlpineMistBand(THREE, tracker, {
    arcCenterZ: ARC_CENTER_Z,
    zPos: -23.4,
    yPos: 1.75,
    width: 82,
    height: 4.5,
    baseOpacity: 0.58,
    seed: 1.7,
    renderOrder: -4,
  });
  const forwardMistFront = createForwardAlpineMistBand(THREE, tracker, {
    arcCenterZ: ARC_CENTER_Z,
    zPos: -18.2,
    yPos: 1.55,
    width: 74,
    height: 3.9,
    baseOpacity: 0.44,
    seed: 4.3,
    renderOrder: -3,
  });
  group.add(forwardMistBack.mesh, forwardMistFront.mesh);

  /* ==========================================================================
   * 6. 远谷极光与破冰星尘微粒
   * ========================================================================== */
  const horizonMotes = createFarHorizonMotes(THREE, tracker, rng);
  horizonMotes.points.renderOrder = -2;
  group.add(horizonMotes.points);

  /* ==========================================================================
   * 7. 实时帧更新（零 GC 预分配色值；夜雪呈现月辉银蓝极光，破晓或拔剑 swordSplit>0 才绽放暖金朝阳！）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -12.0;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 12.0;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 极北风暴永夜深蓝黑云 + 幽蓝极光 + 冷银月光 ↔ 破晓暖金四时统一调色板（彻底压制永夜粉紫白天感！）
  const cDayBackdrop = new THREE.Color(0xe6f2ff);
  const cDuskBackdrop = new THREE.Color(0xc4b0c8);
  const cNightBackdrop = new THREE.Color(0x0b1c3c); // 极低红通道滤除底图日出粉紫，呈现纯粹极北永夜深蓝冰谷！
  const cSolarBackdrop = new THREE.Color(0xfff6dc);

  const cFogDay = new THREE.Color(0xd2e6fa);
  const cFogDusk = new THREE.Color(0x7c6a84);
  const cFogNight = new THREE.Color(0x162748); // 与前景 groundHorizonUniforms cMistNight 1:1 严丝合缝！
  const cFogCrestNight = new THREE.Color(0x28436e);
  const cFogCrestDay = new THREE.Color(0xeef6ff);
  const cFlash = new THREE.Color(0x9bc8f4);

  const cCloudDay = new THREE.Color(0xeef6ff);
  const cCloudDusk = new THREE.Color(0xb6a4bc);
  const cCloudNight = new THREE.Color(0x14223d); // 极北风暴黑蓝压顶云层
  const cCloudGlowDay = new THREE.Color(0xfff4cc);
  const cCloudGlowDusk = new THREE.Color(0xe8bd8c);
  const cCloudGlowNight = new THREE.Color(0x274d7e); // 幽蓝极光映亮风暴云腹

  const cVeilWarmDay = new THREE.Color(0xfde68a);
  const cVeilWarmNight = new THREE.Color(0xdcc28c);
  const cVeilSilverDay = new THREE.Color(0x9ad4fc);
  const cVeilSilverNight = new THREE.Color(0x34b6f4); // 幽蓝极光主色

  const cBermDay = new THREE.Color(0xdceaf8);
  const cBermNight = new THREE.Color(0x3a5680);
  const cBermEmisNight = new THREE.Color(0x0b1933);
  const cBermEmisSolar = new THREE.Color(0x5c4c34);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpColC = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.35);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const swordSplit = stormSplitUniform ? THREE.MathUtils.clamp(stormSplitUniform.value || 0, 0, 1) : 0;

    // 暖金朝阳仅在白昼/黄昏或拔剑破晓（swordSplit > 0）时绽放，默认极北风暴永夜保持深蓝黑云+幽蓝极光！
    const goldenDawnActive = THREE.MathUtils.clamp(
      sun * 0.85 + dusk * 0.65 + swordSplit * 1.15 - night * (0.95 - swordSplit * 0.95),
      0,
      1
    );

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

    // 1. 全景弧幕与前景永夜深蓝雪原统一明度/色温（压制底图白天粉紫，拔剑破晓后渐燃暖金！）
    backdropPivot.position.x = smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, null, smoothCamX);
    }

    tmpColB.copy(cFogDay);
    if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.78);
    if (night > 0.01) tmpColB.lerp(cFogNight, night * (0.96 - swordSplit * 0.48));
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.28);

    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.70);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * (0.96 - swordSplit * 0.68));
      if (swordSplit > 0.01) tmpColA.lerp(cSolarBackdrop, swordSplit * 0.56);

      const hazeMix = Math.min(0.42, 0.14 + fog * 0.22 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.26);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayEmit = 0.80 + sun * 0.14;
      const duskEmit = 0.62;
      const nightEmit = 0.26 + swordSplit * 0.54;
      let emit = THREE.MathUtils.lerp(dayEmit, duskEmit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightEmit, night);
      emit *= (1.0 - fog * 0.10);
      backdrop.material.emissiveIntensity = emit + lightning * 0.22;
    }

    // 1.5 同心下缘雾幕 + 前推雪雾过渡带 + 雕塑低矮冰川雪堤协同融合
    const uFogVeil = horizonFogVeil.material.uniforms;
    uFogVeil.uFogColor.value.copy(tmpColB);
    uFogVeil.uOpacity.value = THREE.MathUtils.clamp(
      0.34 + fog * 0.28 + rain * 0.08 - swordSplit * 0.06,
      0.24,
      0.68
    );
    uFogVeil.uWarmMix.value = THREE.MathUtils.clamp(
      0.01 + goldenDawnActive * 0.46,
      0.0,
      0.52
    );
    horizonFogVeil.mesh.position.x = smoothCamX * 0.20;

    tmpColC.copy(cFogCrestDay).lerp(cFogCrestNight, night * (0.94 - swordSplit * 0.55));
    const fmBackU = forwardMistBack.material.uniforms;
    fmBackU.uTime.value = elapsed;
    fmBackU.uMistColor.value.copy(tmpColB);
    fmBackU.uCrestColor.value.copy(tmpColC);
    fmBackU.uWarmMix.value = goldenDawnActive * 0.42;
    fmBackU.uOpacity.value = THREE.MathUtils.clamp(forwardMistBack.baseOpacity * (0.92 + fog * 0.24), 0.38, 0.74);
    forwardMistBack.mesh.position.x = smoothCamX * 0.12;

    const fmFrontU = forwardMistFront.material.uniforms;
    fmFrontU.uTime.value = elapsed;
    fmFrontU.uMistColor.value.copy(tmpColB);
    fmFrontU.uCrestColor.value.copy(tmpColC);
    fmFrontU.uWarmMix.value = goldenDawnActive * 0.36;
    fmFrontU.uOpacity.value = THREE.MathUtils.clamp(forwardMistFront.baseOpacity * (0.88 + fog * 0.24), 0.30, 0.62);
    forwardMistFront.mesh.position.x = smoothCamX * 0.06;

    // 雕塑雪堤色泽同步极北永夜高反差与拔剑暖光
    tmpColA.copy(cBermDay).lerp(cBermNight, night * (0.92 - swordSplit * 0.52));
    tmpColC.copy(cBermEmisNight).lerp(cBermEmisSolar, goldenDawnActive * 0.65);
    snowBermFront.material.color.copy(tmpColA);
    snowBermFront.material.emissive.copy(tmpColC);
    snowBermFront.material.emissiveIntensity = 0.16 + swordSplit * 0.26 + lightning * 0.14;
    snowBermBack.material.color.copy(tmpColA);
    snowBermBack.material.emissive.copy(tmpColC);
    snowBermBack.material.emissiveIntensity = 0.18 + swordSplit * 0.24 + lightning * 0.14;

    // 2. 远谷天际幽蓝极光/破晓光幕（永夜幽蓝极光垂幕，破晓/拔剑后绽放暖金朝阳！）
    const uVeil = dawnVeil.material.uniforms;
    uVeil.uTime.value = elapsed;
    uVeil.uSwordSplit.value = swordSplit;
    uVeil.uWarmMix.value = goldenDawnActive * 0.94;
    tmpColA.copy(cVeilWarmDay).lerp(cVeilWarmNight, night * 0.55);
    uVeil.uWarmCol.value.copy(tmpColA);
    tmpColB.copy(cVeilSilverDay).lerp(cVeilSilverNight, night * 0.88);
    uVeil.uSilverCol.value.copy(tmpColB);
    uVeil.uIntensity.value = THREE.MathUtils.clamp(
      0.24 + goldenDawnActive * 0.36 + swordSplit * 0.28 + lightning * 0.16 - fog * 0.04,
      0.16,
      0.78
    );
    dawnVeil.mesh.position.x = smoothCamX * 0.22;

    // 3. 高空风暴云带（永夜深蓝黑云 + 极光冷蓝底边，破晓/拔剑暖金受光）
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.72);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * (0.95 - swordSplit * 0.50));
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.34);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.74);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * (0.96 - swordSplit * 0.68));

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.65 + wind * 1.35)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.28 + goldenDawnActive * 0.38 + swordSplit * 0.22;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.68,
        cb.baseOpacity * (0.95 + fog * 0.22 + swordSplit * 0.14) + lightning * 0.10
      );
      cb.mesh.position.x = smoothCamX * (0.20 - i * 0.04);
    }

    // 4. 三层深蓝极夜雪谷柔雾山脊
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.74);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * (0.95 - swordSplit * 0.52));
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.24);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.34 + mr.phase);
      mr.mat.opacity = Math.min(0.52, mr.baseOpacity * (0.92 + fog * 0.45) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.13 + mr.phase) * 0.38;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.20 + mr.phase) * 0.06;
    }

    // 5. 远谷天际微粒
    horizonMotes.material.uniforms.uTime.value = elapsed;
    const moteIntensity = (0.34 + goldenDawnActive * 0.36 + swordSplit * 0.45) * (1.0 - fog * 0.20);
    horizonMotes.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(moteIntensity, 0.22, 1.20);
    horizonMotes.points.position.x = smoothCamX * 0.12;
  }

  function dispose() {
    for (let i = 0; i < restoredVisibility.length; i++) {
      try {
        restoredVisibility[i].obj.visible = restoredVisibility[i].prevVisible;
      } catch (_) {}
    }
    restoredVisibility.length = 0;

    for (let i = 0; i < restoredScales.length; i++) {
      try {
        restoredScales[i].obj.scale.y = restoredScales[i].prevY;
      } catch (_) {}
    }
    restoredScales.length = 0;
    stormSplitUniform = null;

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
