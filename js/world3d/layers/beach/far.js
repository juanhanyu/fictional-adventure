/**
 * js/world3d/layers/beach/far.js
 * 领地海崖 · 海滨别墅与月虹灯塔（beach）— R1/R7 远景全景与海天星辉增强层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、全资源 tracker 托管规范：
 *   1. 精确可逆掩隐 scenes/beach.js 中 z <= -50 的 4 座低模七面圆锥远海占位岛（dispose 完整还原，
 *      绝不触碰灯塔主体、海滨别墅露台、海蚀礁崖群、巡航孤帆、出口与交互）
 *   2. 挂载高清手绘全景弧幕 assets/world3d/backdrops/beach_far.webp（同心弧幕宽 186 × 高 68，
 *      中心抬升兼顾中景海滨别墅与灯塔剪影，地平海线自然衔接 3D 海面，绝不悬空或被中景墙体挡死）
 *   3. 叠加海面月虹星辉延伸波光带（GLSL Shader，金色与冰青月光海道随风浪与昼夜流动闪烁）
 *   4. 2 层高空无缝漫游海云带（GLSL 同心弧幕，晨/暮/夜/雾/闪电平滑响应）
 *   5. 2 层低对比远海礁岩与薄海雾弧层（柔和融合 3D 水岸与手绘海天交界）
 *   6. 夜空微闪烁星座与海际星辉光点（GLSL Points，含威斯特利亚星冠星群与海际灯火微芒）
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
 * 确保多层远景在任意横移视差与机位下绝不穿模或互相相交。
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
 * 绘制无缝水平循环的高空滨海云带贴图（供 GLSL 弧幕平滑漫游）
 */
function createCoastalCloudBandTex(THREE, tracker, seed = 613) {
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
    const baseCx = (cl / clusters) * w + (rng() - 0.5) * 66;
    const baseCy = h * (0.34 + rng() * 0.34);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 140) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 44,
        rx: 48 + rng() * 88,
        ry: 16 + rng() * 28,
        alpha: 0.14 + rng() * 0.22,
        rim: 0.32 + rng() * 0.62,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 云顶银白/雪瓷微光层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.22);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.06, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(246, 251, 255, ${(p.alpha * 1.05).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(196, 224, 252, ${(p.alpha * 0.56).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(196, 224, 252, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云底海面折射银金镶边
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.32);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(255, 232, 198, ${(p.alpha * p.rim * 0.66).toFixed(3)})`);
      gRim.addColorStop(0.60, `rgba(182, 212, 246, ${(p.alpha * p.rim * 0.30).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(182, 212, 246, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下边缘柔雾羽化（左右保持无缝循环）
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.24, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.76, 'rgba(255,255,255,1)');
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
 * 绘制低对比远海礁石轮廓与柔和海雾弧层贴图（平滑衔接 3D 海面与全景弧幕）
 */
function createSeaMistHorizonTex(THREE, tracker, {
  seed = 307,
  reefs = [],
  baseYRatio = 0.64,
  reefColor = '#446394',
  mistColor = '#a8ccf0',
  rimColor = '#d8eeff',
  mistOpacity = 0.68,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 低伏远海礁屿剪影轮廓（刻意避开中央海平线通道，只在左右外海点缀层次）
  const silhouetteYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev = Math.sin(u * Math.PI * 5.0 + seed * 0.4) * 0.035;
    for (let r = 0; r < reefs.length; r++) {
      const rf = reefs[r];
      const du = (u - rf.u) / rf.w;
      elev += rf.h * Math.exp(-du * du * 3.1);
    }
    const y = h * (baseYRatio - Math.max(-0.04, Math.min(0.42, elev)));
    silhouetteYs[x] = Math.max(h * 0.20, Math.min(h * 0.82, y));
  }

  // 1. 低对比远海岩岬剪影
  if (reefs.length > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x < w; x += 2) {
      ctx.lineTo(x, silhouetteYs[x]);
    }
    ctx.lineTo(w, silhouetteYs[w - 1]);
    ctx.lineTo(w, h);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(0, h * 0.24, 0, h * 0.92);
    bodyGrad.addColorStop(0.0, reefColor);
    bodyGrad.addColorStop(0.55, reefColor);
    bodyGrad.addColorStop(0.86, mistColor);
    bodyGrad.addColorStop(1.0, 'rgba(168, 204, 240, 0)');
    ctx.globalAlpha = 0.52;
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // 月光微亮海脊轮廓线
    ctx.beginPath();
    for (let x = 0; x < w; x += 3) {
      if (x === 0) ctx.moveTo(x, silhouetteYs[x]);
      else ctx.lineTo(x, silhouetteYs[x]);
    }
    ctx.strokeStyle = rimColor;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  // 2. 横向延展的柔和海平线薄雾带（隐去水面与远景弧幕接缝）
  for (let i = 0; i < 34; i++) {
    const cx = rng() * w;
    const cy = h * (0.48 + rng() * 0.34);
    const rx = 85 + rng() * 170;
    const ry = 18 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.12, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(168, 204, 240, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.16);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. 四周柔和羽化遮罩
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
 * 构建海面月虹星辉延伸波光带（GLSL Shader）
 * 铺展在 y = -3.23, z: -15.5 ~ -69.5，与 scenes/beach.js 银白月道互补：
 * 在广阔海面上织出金色与冰青交织的月虹碎光、远海波鳞与星辉海道。
 */
function createMoonbowSeaShimmerBand(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(114, 54, 12, 24));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.30 },
      uIntensity: { value: 0.78 },
      uGoldColor: { value: new THREE.Color(0xffe19c) },
      uCyanColor: { value: new THREE.Color(0x7dd3fc) },
      uIrisColor: { value: new THREE.Color(0xc4b5fd) },
      uFlash: { value: 0 },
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
      uniform float uIntensity;
      uniform vec3 uGoldColor;
      uniform vec3 uCyanColor;
      uniform vec3 uIrisColor;
      uniform float uFlash;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        // vUv.y: 0 远海平线(z=-69.5) -> 1 近海(z=-15.5)
        float distFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.80, vUv.y);
        float sideFade = smoothstep(0.0, 0.11, vUv.x) * smoothstep(1.0, 0.89, vUv.x);

        float spd = 0.85 + uWind * 1.35;
        float sway = sin(vWorldPos.z * 0.14 - uTime * (0.9 * spd)) * 1.4;

        // 两条交织的光道：中右主月虹海道（呼应 beach_far.webp 波光）+ 东侧灯塔映水金辉
        float dMain = abs(vWorldPos.x - 4.8 + sway) / mix(19.0, 9.5, 1.0 - vUv.y);
        float dTower = abs(vWorldPos.x - 16.5 - sway * 0.6) / mix(12.0, 6.5, 1.0 - vUv.y);
        float dWest = abs(vWorldPos.x + 15.5 + sway * 0.5) / 14.0;

        float mainEnv = exp(-dMain * dMain * 1.75);
        float towerEnv = exp(-dTower * dTower * 2.1) * 0.68;
        float westEnv = exp(-dWest * dWest * 2.4) * 0.34;
        float horizonGlow = exp(-pow((vUv.y - 0.16) * 4.6, 2.0)) * 0.52;

        // 多频海浪波鳞与横向破碎光带
        float w1 = sin(vWorldPos.z * 2.4 - uTime * (2.6 * spd) + sin(vWorldPos.x * 0.35 + uTime * 0.9) * 1.5);
        float w2 = cos(vWorldPos.z * 4.9 - uTime * (3.8 * spd) - vWorldPos.x * 0.52);
        float w3 = sin(vWorldPos.z * 8.6 + uTime * (4.4 * spd) + vWorldPos.x * 0.88);
        float crest = pow(clamp(0.5 + 0.28 * w1 + 0.15 * w2 + 0.10 * w3, 0.0, 1.0), 2.8);

        // 零星跳跃的碎金/冰青星辉高光微粒
        vec2 glintCell = floor(vec2(vWorldPos.x * 1.45, vWorldPos.z * 2.1 - uTime * (2.2 * spd)));
        float glint = step(0.84, hash21(glintCell)) * pow(max(0.0, w1 * 0.5 + 0.5), 1.8);

        // 冰青 + 暖金 + 淡紫月虹色带交错
        float rainbowWave = 0.5 + 0.5 * sin(vWorldPos.x * 0.14 + vWorldPos.z * 0.09 - uTime * 0.8);
        vec3 roadCol = mix(uCyanColor, uGoldColor, clamp(towerEnv * 0.9 + rainbowWave * 0.48, 0.0, 1.0));
        roadCol = mix(roadCol, uIrisColor, smoothstep(0.10, 0.45, 1.0 - vUv.y) * 0.28 * (1.0 - rainbowWave));
        roadCol += vec3(0.75, 0.88, 1.0) * uFlash * 0.45;

        float roadWeight = mainEnv + towerEnv + westEnv;
        float alpha = (roadWeight * (0.14 + crest * 0.72 + glint * 0.55) + horizonGlow * (0.35 + crest * 0.45))
          * distFade * sideFade * uIntensity;
        gl_FragColor = vec4(roadCol * (0.85 + glint * 0.65), clamp(alpha, 0.0, 0.78));
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -3.23, -42.5);
  return { mesh, material: mat };
}

/**
 * 构建夜空微闪烁星座与远海星芒光点层（GLSL Shader Points）
 * 包含高空星穹散星、中右天际「威斯特利亚星冠」星座亮星与远岸孤灯微点。
 */
function createConstellationStars(THREE, tracker, rng) {
  // 精选 12 颗「威斯特利亚星冠与海航南十字」特征亮星（弧面分布于海天之上）
  const constellationPts = [
    // 中右主星座（海崖灯塔斜上方夜空）
    { x: 6.5, y: 20.5, z: -63.0, size: 15.5, col: 0xfff5d6 },
    { x: 12.2, y: 23.8, z: -63.8, size: 17.5, col: 0xbae6fd },
    { x: 18.8, y: 21.4, z: -62.4, size: 14.5, col: 0xe0f2fe },
    { x: 24.4, y: 24.6, z: -60.5, size: 16.0, col: 0xfde68a },
    { x: 15.6, y: 17.2, z: -63.2, size: 13.5, col: 0x93c5fd },
    { x: 10.4, y: 14.8, z: -63.5, size: 12.5, col: 0xfef3c7 },
    // 中左星弧（海滨别墅上空夜空）
    { x: -18.5, y: 22.8, z: -62.0, size: 16.5, col: 0xe0f2fe },
    { x: -11.4, y: 25.4, z: -63.4, size: 15.0, col: 0xfde68a },
    { x: -4.2, y: 21.6, z: -64.0, size: 14.0, col: 0xbae6fd },
    { x: -9.6, y: 17.8, z: -63.6, size: 13.0, col: 0xc4b5fd },
    // 东西远海航标微星
    { x: -34.0, y: 19.5, z: -57.5, size: 14.5, col: 0xbae6fd },
    { x: 35.5, y: 19.8, z: -57.0, size: 15.0, col: 0xfff1cc },
  ];

  const scatterSkyCount = 188;
  const horizonGlimmerCount = 32;
  const total = constellationPts.length + scatterSkyCount + horizonGlimmerCount;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cIceWhite = new THREE.Color(0xf0f9ff);
  const cSapphire = new THREE.Color(0x93c5fd);
  const cGoldStar = new THREE.Color(0xffe7a8);
  const cLilacStar = new THREE.Color(0xd8b4fe);
  const tmpCol = new THREE.Color();

  let idx = 0;

  // 1. 特征星座亮星
  for (let i = 0; i < constellationPts.length; i++) {
    const pt = constellationPts[i];
    positions[idx * 3] = pt.x;
    positions[idx * 3 + 1] = pt.y;
    positions[idx * 3 + 2] = pt.z;
    tmpCol.setHex(pt.col);
    colors[idx * 3] = tmpCol.r;
    colors[idx * 3 + 1] = tmpCol.g;
    colors[idx * 3 + 2] = tmpCol.b;
    sizes[idx] = pt.size;
    phases[idx] = rng() * Math.PI * 2;
    speeds[idx] = 1.2 + rng() * 1.4;
    idx++;
  }

  // 2. 广域高空星辰散点（沿同心大弧铺陈，y: 9.5 ~ 37.5）
  for (let i = 0; i < scatterSkyCount; i++) {
    const theta = (rng() - 0.5) * 1.85;
    const rad = 112 + (rng() - 0.5) * 14;
    const px = Math.sin(theta) * rad;
    const pz = 52.0 - Math.cos(theta) * rad;
    const py = 9.2 + Math.pow(rng(), 0.85) * 28.5;

    positions[idx * 3] = px;
    positions[idx * 3 + 1] = py;
    positions[idx * 3 + 2] = pz;

    const pick = rng();
    if (pick < 0.48) tmpCol.copy(cIceWhite);
    else if (pick < 0.74) tmpCol.copy(cSapphire);
    else if (pick < 0.90) tmpCol.copy(cGoldStar);
    else tmpCol.copy(cLilacStar);

    colors[idx * 3] = tmpCol.r;
    colors[idx * 3 + 1] = tmpCol.g;
    colors[idx * 3 + 2] = tmpCol.b;
    sizes[idx] = 5.0 + rng() * 8.8;
    phases[idx] = rng() * Math.PI * 2;
    speeds[idx] = 1.0 + rng() * 2.6;
    idx++;
  }

  // 3. 远海弧岸零星渔灯与彼岸灯塔微芒（贴近海平线 y: -1.8 ~ +5.4）
  for (let i = 0; i < horizonGlimmerCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const px = side * (16.0 + rng() * 48.0);
    const py = -1.6 + rng() * 6.8;
    const pz = -62.5 + Math.abs(px) * 0.24 + (rng() - 0.5) * 3.0;

    positions[idx * 3] = px;
    positions[idx * 3 + 1] = py;
    positions[idx * 3 + 2] = pz;

    if (rng() < 0.75) tmpCol.copy(cGoldStar);
    else tmpCol.copy(cSapphire);
    colors[idx * 3] = tmpCol.r;
    colors[idx * 3 + 1] = tmpCol.g;
    colors[idx * 3 + 2] = tmpCol.b;
    sizes[idx] = 6.5 + rng() * 6.5;
    phases[idx] = rng() * Math.PI * 2;
    speeds[idx] = 1.6 + rng() * 2.2;
    idx++;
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
        float wA = sin(uTime * aSpeed + aPhase);
        float wB = cos(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vTwinkle = 0.58 + 0.28 * wA + 0.16 * wB;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(18.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (68.0 / dist) * (0.88 + 0.18 * vTwinkle), 2.0, 24.0);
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
        float core = exp(-d * d * 30.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.36;
        float crossFlare = (exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 6.0) +
                            exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 6.0)) * 0.34;
        float alpha = clamp((core + halo + crossFlare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.96), core * 0.62);
        gl_FragColor = vec4(col * (0.95 + core * 0.45), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 领地海崖远景增强层入口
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
  group.name = 'beach_far_layer';

  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆掩隐 scenes/beach.js 中 z <= -50 的 4 座低模七面圆锥远海占位岛
   *    （严格按几何参数精确匹配，绝不触碰灯塔主体、海滨别墅、海蚀礁崖群与孤帆）
   * ========================================================================== */
  const maskedFarIslands = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'ConeGeometry' &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radialSegments === 7 &&
        obj.position &&
        obj.position.z <= -50 &&
        obj.scale &&
        obj.scale.x >= 10
      ) {
        maskedFarIslands.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘全景弧幕（assets/world3d/backdrops/beach_far.webp）
   *    基准：z = -71.0, curveRadius = 132（共享同心弧心 ARC_CENTER_Z = +61.0）
   *    宽 186 × 高 68, y = -1.4：
   *      - 3D 海面后缘（y = -3.4, z = -70.2）衔接弧幕 v ≈ 0.47 处碧海波涛，零悬空零裂隙；
   *      - 画中海平线（v ≈ 0.575）落于 y ≈ +3.7（严低于主相机眼高 5.2，透视自然无上翘）；
   *      - 弧幕顶缘延伸至 y = +32.6，充分放宽抬升，在别墅与灯塔间与上方大气展露辽阔海天与云岚。
   * ========================================================================== */
  const ARC_CENTER_Z = 61.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, -1.4, -71.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/beach_far.webp',
    fallbackType: 'beach',
    width: 186,
    height: 68,
    curveRadius: ARC_CENTER_Z - (-71.0),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.62,
    parallax: 0.10,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 2 层高空无缝漫游海云带（GLSL 同心弧幕，随风速平滑漂移、昼夜/闪电联动）
   * ========================================================================== */
  const cloudTexHigh = createCoastalCloudBandTex(THREE, tracker, 613);
  const cloudTexLow = createCoastalCloudBandTex(THREE, tracker, 947);

  function buildCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 36, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xdcecff) },
        uGlowTint: { value: new THREE.Color(0x9bc5f8) },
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
  if (cloudTexHigh) {
    cloudBands.push(buildCloudBand({
      zPos: -64.8,
      yPos: 23.2,
      width: 170,
      height: 17.5,
      tex: cloudTexHigh,
      repeatX: 1.45,
      speed: 0.0052,
      baseOpacity: 0.38,
    }));
  }
  if (cloudTexLow) {
    cloudBands.push(buildCloudBand({
      zPos: -61.4,
      yPos: 14.2,
      width: 162,
      height: 12.2,
      tex: cloudTexLow,
      repeatX: 1.78,
      speed: 0.0084,
      baseOpacity: 0.30,
    }));
  }

  /* ==========================================================================
   * 4. 远海礁石轮廓与低对比海雾弧层（2 层同心薄雾，柔化 3D 水面与弧幕地平线）
   * ========================================================================== */
  const mistArcConfigs = [
    {
      zPos: -57.8,
      yPos: -0.6,
      width: 158,
      height: 12.5,
      baseOpacity: 0.30,
      parallaxFactor: 0.22,
      dayHex: 0xcbe4fc,
      duskHex: 0xb695b8,
      nightHex: 0x2d4a7c,
      texOpts: {
        seed: 307,
        baseYRatio: 0.62,
        reefColor: '#486694',
        mistColor: '#b8daf7',
        rimColor: '#e4f3ff',
        mistOpacity: 0.72,
        reefs: [
          { u: 0.14, w: 0.10, h: 0.24 },
          { u: 0.26, w: 0.08, h: 0.14 },
          { u: 0.78, w: 0.11, h: 0.22 },
          { u: 0.90, w: 0.09, h: 0.18 },
        ],
      },
    },
    {
      zPos: -49.5,
      yPos: -2.0,
      width: 144,
      height: 8.6,
      baseOpacity: 0.25,
      parallaxFactor: 0.14,
      dayHex: 0xd8ecff,
      duskHex: 0xb896aa,
      nightHex: 0x25406e,
      texOpts: {
        seed: 541,
        baseYRatio: 0.68,
        reefColor: '#3f5b86',
        mistColor: '#c2e2fc',
        rimColor: '#edf7ff',
        mistOpacity: 0.78,
        reefs: [
          { u: 0.10, w: 0.10, h: 0.14 },
          { u: 0.88, w: 0.10, h: 0.15 },
        ],
      },
    },
  ];

  const seaMistArcs = [];
  for (let i = 0; i < mistArcConfigs.length; i++) {
    const mc = mistArcConfigs[i];
    const tex = createSeaMistHorizonTex(THREE, tracker, mc.texOpts);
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
    seaMistArcs.push({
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
   * 5. 海面月虹星辉延伸波光带（GLSL Shader）与夜空星座闪烁光点（GLSL Points）
   * ========================================================================== */
  const moonbowSea = createMoonbowSeaShimmerBand(THREE, tracker);
  group.add(moonbowSea.mesh);

  const constellationStars = createConstellationStars(THREE, tracker, rng);
  group.add(constellationStars.points);

  /* ==========================================================================
   * 6. 动态更新循环 update(dt, elapsed, env) — 预分配颜色复用，每帧零 GC
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -16.8;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 16.8;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（热路径严格零 new THREE.Color）
  const cDayBackdrop = new THREE.Color(0xf7fbff);
  const cDuskBackdrop = new THREE.Color(0xffdfc4);
  const cNightBackdrop = new THREE.Color(0x688ec9);
  const cFogDay = new THREE.Color(0xdbe9fa);
  const cFogDusk = new THREE.Color(0xc48f94);
  const cFogNight = new THREE.Color(0x223b68);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudDay = new THREE.Color(0xf5faff);
  const cCloudDusk = new THREE.Color(0xdecce6);
  const cCloudNight = new THREE.Color(0x5a7db8);
  const cCloudGlowDay = new THREE.Color(0xfff5e0);
  const cCloudGlowDusk = new THREE.Color(0xffc088);
  const cCloudGlowNight = new THREE.Color(0x90c0f8);

  const cSeaGoldDay = new THREE.Color(0xfff1c4);
  const cSeaGoldDusk = new THREE.Color(0xffba7a);
  const cSeaGoldNight = new THREE.Color(0xffe19c);
  const cSeaCyanDay = new THREE.Color(0x9ee2ff);
  const cSeaCyanDusk = new THREE.Color(0xf9a8d4);
  const cSeaCyanNight = new THREE.Color(0x7dd3fc);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor !== undefined ? e.nightFactor : 0.85, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.30);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 同步横移视差
    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !safeDt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.0));
    }

    // 1. 全景弧幕色彩、自发光亮度与大气雾融
    backdropPivot.position.x = smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.74);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.82);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.84);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.88);

      const hazeMix = Math.min(0.40, fog * 0.32 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.48);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.72 + sun * 0.14;
      const duskLit = 0.68;
      const nightLit = 0.50;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.15);
      backdrop.material.emissiveIntensity = emit + lightning * 0.52;
    }

    // 2. 高空无缝漫游海云带更新
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.80);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.84);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.52);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.86);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.82);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.72 + wind * 1.55)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.28 + dusk * 0.52 + night * 0.26;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.68,
        cb.baseOpacity * (0.86 + fog * 0.34 + rain * 0.18) * (1.0 - night * 0.20) + lightning * 0.18
      );
      cb.mesh.position.x = smoothCamX * (0.22 - i * 0.04);
    }

    // 3. 远海礁石与海雾弧层更新
    for (let i = 0; i < seaMistArcs.length; i++) {
      const sm = seaMistArcs[i];
      tmpColA.copy(sm.dayCol);
      if (dusk > 0.01) tmpColA.lerp(sm.duskCol, dusk * 0.86);
      if (night > 0.01) tmpColA.lerp(sm.nightCol, night * 0.88);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.40);
      sm.mat.color.copy(tmpColA);

      const breathe = 0.93 + 0.07 * Math.sin(elapsed * 0.42 + sm.phase);
      sm.mat.opacity = Math.min(0.62, sm.baseOpacity * (0.84 + fog * 0.78 + rain * 0.22) * breathe);
      sm.mesh.position.x = smoothCamX * sm.parallaxFactor + Math.sin(elapsed * 0.16 + sm.phase) * 0.55;
      sm.mesh.position.y = sm.baseY + Math.cos(elapsed * 0.25 + sm.phase) * 0.09;
    }

    // 4. 海面月虹星辉波光带更新
    const uSea = moonbowSea.material.uniforms;
    uSea.uTime.value = elapsed;
    uSea.uWind.value = wind + rain * 0.45;
    uSea.uFlash.value = lightning;

    tmpColA.copy(cSeaGoldDay);
    if (dusk > 0.01) tmpColA.lerp(cSeaGoldDusk, dusk * 0.88);
    if (night > 0.01) tmpColA.lerp(cSeaGoldNight, night * 0.90);
    uSea.uGoldColor.value.copy(tmpColA);

    tmpColB.copy(cSeaCyanDay);
    if (dusk > 0.01) tmpColB.lerp(cSeaCyanDusk, dusk * 0.75);
    if (night > 0.01) tmpColB.lerp(cSeaCyanNight, night * 0.92);
    uSea.uCyanColor.value.copy(tmpColB);

    const seaGlow = (0.34 + sun * 0.36 + dusk * 0.44 + night * 0.62) * (1.0 - fog * 0.44);
    uSea.uIntensity.value = THREE.MathUtils.clamp(seaGlow + lightning * 0.28, 0.16, 0.96);

    // 5. 夜空微闪烁星座光点更新
    const uStar = constellationStars.material.uniforms;
    uStar.uTime.value = elapsed;
    const starVis = (0.04 + dusk * 0.56 + night * 1.05) * (1.0 - fog * 0.58 - rain * 0.25);
    uStar.uIntensity.value = THREE.MathUtils.clamp(starVis, 0.0, 1.25);
    constellationStars.points.position.x = smoothCamX * 0.16;
  }

  function dispose() {
    for (let i = 0; i < maskedFarIslands.length; i++) {
      try {
        maskedFarIslands[i].obj.visible = maskedFarIslands[i].prevVisible;
      } catch (_) {}
    }
    maskedFarIslands.length = 0;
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
