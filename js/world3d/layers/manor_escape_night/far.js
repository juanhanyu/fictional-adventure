/**
 * js/world3d/layers/manor_escape_night/far.js
 * 转折点 · 逃亡雪夜与火光庄园（manor_escape_night）— 远景精修层（R1 + R7）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、零每帧 GC 与 headless Node 安全退化铁律：
 *   1. 可逆掩隐原场景 backdropGroup 中 z <= -24 的非 Cone 远山墙（farAlpineRidge / midAlpineRidge）、
 *      低模圆锥山体、粗糙占位主堡方块与错位火幕，dispose() 时 100% 复原，绝不触碰庄园锻铁大门、
 *      可走雪地、中景雪松、出口、微交互、动态火光光源与前景火星。
 *   2. 挂载 GPT 高清手绘全景远景弧幕 assets/world3d/backdrops/manor_escape_night_far.webp，
 *      共享同心弧心（ARC_CENTER_Z = 21.2），精调弧幕高度对齐暴雪蓝夜、左侧冲天火光庄园与右上银月地平线；
 *      使用极细外缘柔化遮罩与同心大气雾融合幕，完整保留左翼火海、主殿灯火与右上满月壮阔可见度。
 *   3. 叠加同心多层远景纵深：轻柔火映谷雾层 + 谷底飘行暴雪雾带 + 被下层烈焰染成琥珀绯红的双层暴雪浓烟云带。
 *   4. 叠加对齐原画左翼火场的动态呼吸火光晕、公爵府远窗与火焰星点微闪、右上冷月光晕，
 *      以及 GPU 驱动的高空斜飞暖橙余烬与暴雪雪沫双色微粒流。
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
 * 构建与全景弧幕共享同心弧心（Z_center = zPos + radius）的弧面几何，
 * 确保各远景层次在任意横移与视角下永不相交穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 4) {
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
 * 极细四周柔边遮罩：仅在最外 5.5% 左右边缘与最顶 6.5% 天顶微羽化，
 * 确保左翼火场（u≈0.13..0.35）、滚滚烟柱与右上银月（u≈0.885, v≈0.90）100% 清晰可见。
 */
function createGentleVistaAlphaMask(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // 左右极窄柔边，平滑融进夜空
  const lg = ctx.createLinearGradient(0, 0, w * 0.055, 0);
  lg.addColorStop(0, '#000000');
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, w * 0.055, h);

  const rg = ctx.createLinearGradient(w, 0, w * 0.945, 0);
  rg.addColorStop(0, '#000000');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(w * 0.945, 0, w * 0.055, h);

  // 顶部极薄天际羽化（保留满月与浓烟顶部轮廓）
  const tg = ctx.createLinearGradient(0, 0, 0, h * 0.065);
  tg.addColorStop(0, '#000000');
  tg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, w, h * 0.065);

  // 底部极薄柔和消边，避免大俯角出现硬底边
  const bg = ctx.createLinearGradient(0, h, 0, h * 0.955);
  bg.addColorStop(0, '#000000');
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, h * 0.955, w, h * 0.045);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建下缘大气雾融合幕（将雪坡山脚平滑化入场景 FogExp2，并保留左翼微弱火光散射）
 */
function createHorizonFogVeil(THREE, tracker, { width, height, radius }) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, radius, 32, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uFogColor: { value: new THREE.Color(0x21355e) },
      uFireColor: { value: new THREE.Color(0xd95826) },
      uOpacity: { value: 0.30 },
      uFireGlow: { value: 0.18 },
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
      uniform vec3 uFireColor;
      uniform float uOpacity;
      uniform float uFireGlow;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        float bottomRise = smoothstep(0.0, 0.14, vUv.y);
        float vertical = exp(-pow(max(0.0, vUv.y - 0.10) * 2.55, 1.65)) * bottomRise;
        float fireZone = exp(-pow((vUv.x - 0.24) / 0.20, 2.0));
        vec3 col = mix(uFogColor, uFireColor, fireZone * uFireGlow * (0.4 + 0.6 * vUv.y));
        float alpha = clamp(vertical * sideFade * uOpacity, 0.0, 0.72);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -9;
  return { mesh, mat };
}

/**
 * 绘制火映浓烟远岭与雪谷柔雾贴图（左侧受火海映成暗橙红，右侧保冷月钴蓝雪松脊）
 */
function createFirelitSnowRidgeTex(THREE, tracker, seed = 317) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 连续山脊线（中央微微下凹，为公爵府主堡留出完整景窗）
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + 0.5) * 0.16 +
      Math.sin(u * Math.PI * 8.0 + 1.4) * 0.09 +
      Math.cos(u * Math.PI * 19.0) * 0.035;
    // 左右山岭微起，中间河谷下沉让出庄园台基
    const valleyDip = Math.exp(-Math.pow((u - 0.50) / 0.28, 2)) * 0.34;
    const leftSlope = Math.exp(-Math.pow((u - 0.14) / 0.16, 2)) * 0.28;
    const rightSlope = Math.exp(-Math.pow((u - 0.87) / 0.16, 2)) * 0.32;
    elev += leftSlope + rightSlope - valleyDip;
    const y = h * (0.58 - Math.max(-0.22, Math.min(0.38, elev * 0.48)));
    ridgeYs[x] = Math.max(h * 0.18, Math.min(h * 0.84, y));
  }

  // 1. 山体暗夜剪影 + 冷蓝/火橙左右双色渐变
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) ctx.lineTo(x, ridgeYs[x]);
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.20, 0, h);
  bodyGrad.addColorStop(0.0, 'rgba(18, 28, 52, 0.78)');
  bodyGrad.addColorStop(0.55, 'rgba(14, 24, 48, 0.62)');
  bodyGrad.addColorStop(0.86, 'rgba(42, 68, 114, 0.28)');
  bodyGrad.addColorStop(1.0, 'rgba(42, 68, 114, 0.0)');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 锯齿状远方寒松林冠剪影点缀
  ctx.fillStyle = 'rgba(12, 20, 38, 0.72)';
  for (let x = 24; x < w - 24; x += 9) {
    const u = x / w;
    if (u > 0.34 && u < 0.68 && rng() > 0.35) continue; // 中央保持通透
    const base = ridgeYs[x] + 4;
    const th = 10 + rng() * 18;
    const tw = 4 + rng() * 4;
    ctx.beginPath();
    ctx.moveTo(x - tw, base + 6);
    ctx.lineTo(x, base - th);
    ctx.lineTo(x + tw, base + 6);
    ctx.closePath();
    ctx.fill();
  }

  // 2. 山脊天际双色边缘光（左段琥珀火橙，右段冷月霜青）
  const rimGrad = ctx.createLinearGradient(0, 0, w, 0);
  rimGrad.addColorStop(0.0, 'rgba(255, 116, 46, 0.42)');
  rimGrad.addColorStop(0.24, 'rgba(255, 148, 68, 0.68)');
  rimGrad.addColorStop(0.45, 'rgba(235, 112, 62, 0.34)');
  rimGrad.addColorStop(0.65, 'rgba(147, 197, 253, 0.32)');
  rimGrad.addColorStop(1.0, 'rgba(186, 230, 253, 0.48)');
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();

  // 3. 谷底半透明霜雾团（左映暖橙、右泛冷蓝）
  for (let i = 0; i < 34; i++) {
    const cx = rng() * w;
    const u = cx / w;
    const idx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[idx] + h * (0.04 + rng() * 0.30);
    const rx = 68 + rng() * 140;
    const ry = 16 + rng() * 32;
    const fireMix = Math.exp(-Math.pow((u - 0.24) / 0.22, 2));
    const r = Math.round(92 + fireMix * 158);
    const gCol = Math.round(132 - fireMix * 36);
    const b = Math.round(196 - fireMix * 144);
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, `rgba(${r},${gCol},${b},${(0.24 + rng() * 0.18).toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${r},${gCol},${b},${(0.11 + rng() * 0.10).toFixed(3)})`);
    g.addColorStop(1.0, `rgba(${r},${gCol},${b},0)`);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 四周柔边消隐
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.09, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.91, 'rgba(255,255,255,1)');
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
 * 绘制无缝水平循环的暴雪浓烟云带贴图（供 GLSL 着色器按左右分区染红火与冷月）
 */
function createSeamlessStormSmokeTex(THREE, tracker, seed = 613) {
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
    const bx = (cl / clusters) * w + (rng() - 0.5) * 60;
    const by = h * (0.34 + rng() * 0.36);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((bx + (rng() - 0.5) * 130) % w + w) % w,
        cy: by + (rng() - 0.5) * 46,
        rx: 46 + rng() * 88,
        ry: 18 + rng() * 34,
        alpha: 0.16 + rng() * 0.24,
        underGlow: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 浓烟/暴雪云体主密度层（冷灰白灰度编码，便于着色器精细双色着色）
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.14);
      ctx.scale(1, p.ry / p.rx);
      const gBody = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gBody.addColorStop(0.0, `rgba(218, 226, 240, ${(p.alpha * 1.05).toFixed(3)})`);
      gBody.addColorStop(0.55, `rgba(148, 164, 194, ${(p.alpha * 0.58).toFixed(3)})`);
      gBody.addColorStop(1.0, 'rgba(148, 164, 194, 0)');
      ctx.fillStyle = gBody;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云底受火光/月光散射高亮腹缘
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.34);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.06, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(255, 242, 224, ${(p.alpha * p.underGlow * 0.78).toFixed(3)})`);
      gRim.addColorStop(0.62, `rgba(240, 214, 196, ${(p.alpha * p.underGlow * 0.30).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(240, 214, 196, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边消隐（左右保持无缝循环）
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
 * 构建对齐原画左翼冲天烈焰的动态呼吸火光晕 Shader（零额外光源）
 */
function createFirePulseGlowMesh(THREE, tracker, { width, height, radius, centerU = 0.24, centerV = 0.38 }) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, radius, 24, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.42 },
      uWind: { value: 0.65 },
      uCenter: { value: new THREE.Vector2(centerU, centerV) },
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
      uniform float uWind;
      uniform vec2 uCenter;
      varying vec2 vUv;

      void main() {
        vec2 d = vUv - uCenter;
        // 烈焰随北风微微向右上方倾斜拉长（收束径向扩散，避免与手绘火场叠加烧白）
        d.x -= max(0.0, d.y) * (0.28 + uWind * 0.16);
        float dist = length(vec2(d.x * 2.75, d.y * 1.72));
        float turb = sin(vUv.x * 16.0 - uTime * 3.1 + vUv.y * 9.0) * 0.14
                   + cos(vUv.y * 14.0 - uTime * 4.8) * 0.10;
        float glow = exp(-dist * dist * (4.8 - turb * 0.85));
        float flicker = 0.82 + 0.11 * sin(uTime * 5.7) + 0.07 * cos(uTime * 11.3 + vUv.x * 6.0);
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x)
                   * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.78, vUv.y);

        vec3 cCrimson = vec3(0.84, 0.16, 0.04);
        vec3 cAmber   = vec3(0.96, 0.42, 0.08);
        vec3 cGold    = vec3(0.98, 0.76, 0.32);

        vec3 col = mix(cCrimson, cAmber, smoothstep(0.14, 0.56, glow));
        col = mix(col, cGold, smoothstep(0.62, 0.96, glow));

        float alpha = clamp(glow * edge * flicker * uIntensity * 0.34, 0.0, 0.38);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -6;
  return { mesh, mat };
}

/**
 * 构建远处燃烧公爵府火焰跃动星点 + 未陷落主殿暖窗微光（GLSL Shader Points）
 */
function createDistantManorLightStars(THREE, tracker, rng, { baseX, zBase }) {
  const clusters = [
    // 左翼烈焰塔楼与火舌跳动光芯（对齐原画 u = 0.13..0.34）
    { cx: baseX - 24.5, cy: 6.1, cz: zBase + 3.2, sx: 6.0, sy: 4.4, sz: 1.6, count: 34, mode: 'fire' },
    { cx: baseX - 16.0, cy: 4.9, cz: zBase + 1.8, sx: 5.2, sy: 3.3, sz: 1.4, count: 28, mode: 'fire' },
    // 主殿正面暖窗与露台守夜灯火（对齐原画 u = 0.38..0.82）
    { cx: baseX - 3.5, cy: 3.7, cz: zBase + 0.6, sx: 7.6, sy: 2.0, sz: 1.0, count: 24, mode: 'window' },
    { cx: baseX + 10.5, cy: 4.1, cz: zBase + 1.2, sx: 8.4, sy: 2.3, sz: 1.2, count: 26, mode: 'window' },
    { cx: baseX + 24.0, cy: 3.4, cz: zBase + 3.4, sx: 6.2, sy: 1.8, sz: 1.4, count: 16, mode: 'window' },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cFireHot = new THREE.Color(0xffe082);
  const cFireOrg = new THREE.Color(0xff7824);
  const cFireRed = new THREE.Color(0xf43f1c);
  const cWinGold = new THREE.Color(0xffd584);
  const cWinIce = new THREE.Color(0x93c5fd);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2 * cl.sx;
      positions[idx * 3 + 1] = Math.max(1.2, cl.cy + (rng() - 0.5) * 2 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2 * cl.sz;

      const pick = rng();
      if (cl.mode === 'fire') {
        if (pick < 0.34) tmpCol.copy(cFireRed);
        else if (pick < 0.72) tmpCol.copy(cFireOrg);
        else tmpCol.copy(cFireHot);
        sizes[idx] = 4.8 + rng() * 7.2;
        speeds[idx] = 4.2 + rng() * 5.8;
      } else {
        tmpCol.copy(pick > 0.88 ? cWinIce : cWinGold);
        sizes[idx] = 3.6 + rng() * 5.0;
        speeds[idx] = 1.2 + rng() * 2.1;
      }

      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;
      phases[idx] = rng() * Math.PI * 2;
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
      uIntensity: { value: 0.56 },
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
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = cos(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vTwinkle = 0.58 + 0.30 * w1 + 0.14 * w2;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(14.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (44.0 / dist) * (0.88 + 0.22 * vTwinkle), 1.6, 16.0);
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
        float halo = smoothstep(0.5, 0.03, d) * 0.26;
        float alpha = clamp((core * 0.78 + halo) * vTwinkle * uIntensity, 0.0, 0.68);
        vec3 col = mix(vColor, vec3(1.0, 0.94, 0.80), core * 0.36);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = -4;
  return { points, material: mat };
}

/**
 * P1-2：绘制 3D 雪坡后缘与 2D 远景火海城堡之间的中景剪影寒松灌木过渡带 + 微暖低雾贴图
 * 中央大门方向自然下凹保持通透，左右错落剪影寒松与迎火暖琥珀薄雾完美软化坡缘断层硬线。
 */
function createMidgroundPineTransitionTex(THREE, tracker, seed = 889) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 底层极柔微暖低雾过渡带（左迎火侧柔和琥珀橙，右侧寒夜深靛蓝，彻底软化地平硬线）
  for (let i = 0; i < 28; i++) {
    const cx = rng() * w;
    const u = cx / w;
    const cy = h * (0.58 + rng() * 0.28);
    const rx = 74 + rng() * 135;
    const ry = 18 + rng() * 28;
    const fireWarm = Math.exp(-Math.pow((u - 0.34) / 0.26, 2));
    const r = Math.round(44 + fireWarm * 172);
    const g = Math.round(68 + fireWarm * 44);
    const b = Math.round(118 - fireWarm * 68);
    const fogGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    fogGrad.addColorStop(0.0, `rgba(${r},${g},${b},${(0.18 + rng() * 0.12).toFixed(3)})`);
    fogGrad.addColorStop(0.6, `rgba(${r},${g},${b},${(0.08 + rng() * 0.06).toFixed(3)})`);
    fogGrad.addColorStop(1.0, `rgba(${r},${g},${b},0)`);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = fogGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. 错落低矮寒松与覆雪灌木剪影带（中央 u ∈ [0.36, 0.62] 下凹留出通透主堡景窗）
  for (let x = 18; x < w - 18; x += 11) {
    const u = x / w;
    const gateNotch = Math.exp(-Math.pow((u - 0.49) / 0.16, 2));
    const maxH = h * (0.52 - gateNotch * 0.36);
    const th = maxH * (0.48 + rng() * 0.56);
    const tw = 9 + rng() * 14;
    const baseY = h * 0.88;
    const fireEdge = Math.exp(-Math.pow((u - 0.32) / 0.24, 2));

    // 多层锯齿针叶树冠暗剪影
    ctx.fillStyle = 'rgba(13, 21, 38, 0.84)';
    for (let tier = 0; tier < 3; tier++) {
      const tf = tier / 3;
      const ty = baseY - th * (0.30 + tf * 0.66);
      const tSpan = tw * (1.0 - tf * 0.42);
      const tBase = baseY - th * (tf * 0.48);
      ctx.beginPath();
      ctx.moveTo(x - tSpan, tBase);
      ctx.lineTo(x, ty);
      ctx.lineTo(x + tSpan, tBase);
      ctx.closePath();
      ctx.fill();
    }

    // 迎火侧极细暖琥珀反光微边 / 右侧冷月雪冠微光
    ctx.strokeStyle = fireEdge > 0.28
      ? `rgba(255, 148, 72, ${(0.24 + fireEdge * 0.34).toFixed(3)})`
      : 'rgba(186, 224, 255, 0.26)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - tw * 0.52, baseY - th * 0.46);
    ctx.lineTo(x, baseY - th);
    ctx.lineTo(x + tw * 0.42, baseY - th * 0.54);
    ctx.stroke();
  }

  // 四周羽化遮罩（零边界切线）
  ctx.globalCompositeOperation = 'destination-in';
  const mx = ctx.createLinearGradient(0, 0, w, 0);
  mx.addColorStop(0.0, 'rgba(255,255,255,0)');
  mx.addColorStop(0.08, 'rgba(255,255,255,1)');
  mx.addColorStop(0.92, 'rgba(255,255,255,1)');
  mx.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = mx;
  ctx.fillRect(0, 0, w, h);

  const my = ctx.createLinearGradient(0, 0, 0, h);
  my.addColorStop(0.0, 'rgba(255,255,255,0)');
  my.addColorStop(0.18, 'rgba(255,255,255,1)');
  my.addColorStop(0.76, 'rgba(255,255,255,1)');
  my.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = my;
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
 * 构建 GPU 驱动的高空斜飞细小暖橙火星余烬 + 细腻圆点微雪双色微粒流（P1-1：粒子尺寸缩至原 35%，零塑料星芒）
 */
function createFarEmberAndSnowStream(THREE, tracker, rng, count = 165) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count * 3); // x: phase, y: speed, z: kind (0=snow, 1=ember)

  const cEmberA = new THREE.Color(0xff5a1a);
  const cEmberB = new THREE.Color(0xff9c38);
  const cEmberC = new THREE.Color(0xffe082);
  const cSnowA = new THREE.Color(0xe0f2fe);
  const cSnowB = new THREE.Color(0x93c5fd);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const isEmber = i < Math.floor(count * 0.54);
    positions[i * 3] = (rng() - 0.5) * 84;
    positions[i * 3 + 1] = 1.5 + rng() * 24;
    positions[i * 3 + 2] = -33.5 + rng() * 14.0;

    if (isEmber) {
      const p = rng();
      tmpCol.copy(p < 0.35 ? cEmberA : p < 0.76 ? cEmberB : cEmberC);
      sizes[i] = 2.0 + rng() * 3.2;
    } else {
      tmpCol.copy(rng() > 0.4 ? cSnowA : cSnowB);
      sizes[i] = 1.5 + rng() * 2.3;
    }

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
    seeds[i * 3] = rng();
    seeds[i * 3 + 1] = 0.65 + rng() * 0.95;
    seeds[i * 3 + 2] = isEmber ? 1.0 : 0.0;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.72 },
      uEmberIntensity: { value: 0.68 },
      uSnowIntensity: { value: 0.56 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uWind;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        float phase = aSeed.x;
        float spd = aSeed.y;
        float kind = aSeed.z;
        vKind = kind;
        vColor = aColor;

        vec3 p = position;
        float w = 0.65 + uWind * 1.15;
        if (kind > 0.5) {
          // 火星余烬：自左翼火场向右上方随风斜飞
          float cycle = fract(phase + uTime * 0.065 * spd * w);
          p.x = mix(-36.0, 38.0, fract(phase * 1.37 + cycle * 0.85)) + sin(uTime * 1.9 + phase * 18.0) * 1.6;
          p.y = 2.0 + cycle * 22.5 + cos(uTime * 2.3 + phase * 12.0) * 0.9;
          vAlpha = sin(cycle * 3.14159) * (0.65 + 0.35 * sin(uTime * 9.5 + phase * 30.0));
        } else {
          // 细柔微雪：自右上方斜掠向左下方
          float cycle = fract(phase + uTime * 0.095 * spd * w);
          p.x = mix(42.0, -42.0, fract(phase * 1.71 + cycle * 0.72)) + sin(uTime * 1.4 + phase * 15.0) * 1.2;
          p.y = 26.0 - cycle * 24.5;
          vAlpha = sin(cycle * 3.14159) * 0.70;
        }

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(12.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / dist), 1.2, 7.6);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uEmberIntensity;
      uniform float uSnowIntensity;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        // 火星轻微斜拉丝，雪花纯细柔圆点（零星芒）
        vec2 shaped = vKind > 0.5 ? vec2(c.x * 0.85 + c.y * 0.52, (-c.x * 0.52 + c.y * 0.85) * 2.15) : c;
        float d = length(shaped);
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.06, d);
        float hot = exp(-d * d * 28.0);
        float mult = vKind > 0.5 ? uEmberIntensity : uSnowIntensity;
        float alpha = clamp((core * 0.58 + hot * 0.55) * vAlpha * mult, 0.0, 0.92);
        vec3 col = mix(vColor, vec3(1.0, 0.96, 0.88), hot * 0.40);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = -3;
  return { points, material: mat };
}

/**
 * 可逆掩隐原场景 backdropGroup 中 z <= -24 的非 Cone 纯色远山墙（farAlpineRidge / midAlpineRidge）、
 * 低模远山圆锥、粗糙占位主堡与错位火幕，释放高清手绘全景弧幕 manor_escape_night_far.webp 的壮阔视野。
 * 严格避开 z > -24 的一切近中景结构（庄园锻铁大门 z=-7.6、可走雪坡 groundMesh z=-3.0、松林与出口）。
 */
function maskClashingFarPlaceholders(THREE, built) {
  const masked = [];
  if (!built || !built.group || !Array.isArray(built.group.children)) return masked;

  try {
    built.group.updateMatrixWorld(true);
  } catch (_) {}

  const seen = new Set();
  const wp = new THREE.Vector3();
  const hideObj = (obj) => {
    if (!obj || seen.has(obj)) return;
    seen.add(obj);
    masked.push({ obj, prevVisible: obj.visible });
    obj.visible = false;
  };

  const isFarMountainMesh = (obj, zVal) => {
    if (!obj || !obj.isMesh || obj.isPoints || obj.isInstancedMesh) return false;
    if (zVal > -24) return false;
    const geoType = obj.geometry ? obj.geometry.type : '';
    const gw = obj.geometry && obj.geometry.parameters ? (obj.geometry.parameters.width || 0) : 0;
    const hasVertexCols = !!(obj.material && obj.material.vertexColors);
    if (hasVertexCols) return true;
    if (geoType === 'ConeGeometry') return true;
    if ((geoType === 'PlaneGeometry' || geoType === 'BufferGeometry') && (gw >= 60 || zVal <= -26)) {
      return true;
    }
    return false;
  };

  const rootChildren = built.group.children;
  for (let i = 0; i < rootChildren.length; i++) {
    const child = rootChildren[i];
    if (!child) continue;

    // 防御兜底：若远景非 Cone 纯色远山直接挂在根组且 worldZ <= -24，则精准可逆隐藏
    if (child.isMesh && !child.isPoints && !child.isInstancedMesh) {
      child.getWorldPosition(wp);
      if (wp.z <= -24 && child.material && child.material.vertexColors) {
        hideObj(child);
      }
      continue;
    }

    if (!child.isGroup || !Array.isArray(child.children)) continue;

    // 精确识别原场景远景 backdropGroup：含 z <= -24 的占位主堡组、远山圆锥或程序化远山墙（farAlpineRidge/midAlpineRidge）
    let looksLikeFarBackdropGroup = false;
    for (let j = 0; j < child.children.length; j++) {
      const sub = child.children[j];
      if (!sub || !sub.position) continue;
      sub.getWorldPosition(wp);
      if (sub.isGroup && wp.z <= -24) {
        looksLikeFarBackdropGroup = true;
        break;
      }
      if (isFarMountainMesh(sub, wp.z)) {
        looksLikeFarBackdropGroup = true;
        break;
      }
    }

    if (!looksLikeFarBackdropGroup) continue;

    for (let j = 0; j < child.children.length; j++) {
      const sub = child.children[j];
      if (!sub || !sub.position) continue;
      sub.getWorldPosition(wp);
      const isFarRidgeWall = isFarMountainMesh(sub, wp.z);
      const isFarFireSky = !!(
        sub.isMesh &&
        sub.geometry &&
        sub.geometry.type === 'PlaneGeometry' &&
        wp.z <= -33
      );
      const isFarManorGroup = !!(sub.isGroup && wp.z <= -24);
      if (isFarRidgeWall || isFarFireSky || isFarManorGroup) {
        hideObj(sub);
      }
    }
  }

  return masked;
}

/**
 * 逃亡雪夜与火光庄园 — 远景精修入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'manor_escape_night_far_layer';
  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆隐藏原场景非 Cone 远山墙（farAlpineRidge/midAlpineRidge）及占位主堡（dispose 100% 复原）
   * ========================================================================== */
  const maskedObjects = maskClashingFarPlaceholders(THREE, built);

  /* ==========================================================================
   * 2. 挂载 GPT 高清手绘全景远景弧幕（manor_escape_night_far.webp）
   *    P1-5：微调 BACKDROP_BASE_X = 13.8、BACKDROP_BASE_Y = 5.8、width = 108，
   *    配合中景左侧松林视野缺口，让熊熊燃烧的西翼塔楼、冲天火光天穹与灯火主殿
   *    在出生点（-4.2）与中心观望视角下同时壮阔穿透并高悬于锻铁庄园大门上方！
   * ========================================================================== */
  const ARC_CENTER_Z = 21.2;
  const BACKDROP_BASE_X = 13.8;
  const BACKDROP_BASE_Y = 5.8;
  const BACKDROP_Z = -40.8;

  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(BACKDROP_BASE_X, BACKDROP_BASE_Y, BACKDROP_Z);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/manor_escape_night_far.webp',
    fallbackType: 'night',
    width: 108,
    height: 36.8,
    curveRadius: ARC_CENTER_Z - BACKDROP_Z,
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: false,
    emissiveMap: null,
    emissiveIntensity: 0.84,
    parallax: 0.12,
    segsX: 44,
    segsY: 8,
    depthWrite: false,
  });

  // 应用极细四周羽化遮罩（绝不削弱左翼火场与右上满月）
  const gentleMask = createGentleVistaAlphaMask(THREE, tracker);
  if (gentleMask && backdrop.material) {
    backdrop.material.alphaMap = gentleMask;
    backdrop.material.transparent = true;
    backdrop.material.needsUpdate = true;
  }
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -12;
  }
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 2.5 同心下缘大气雾融合幕（将山脚雪松坡平滑融入 scene.fog 大气透视）
   * ========================================================================== */
  const horizonFogVeil = createHorizonFogVeil(THREE, tracker, {
    width: 100,
    height: 18.0,
    radius: ARC_CENTER_Z - (-38.2),
  });
  horizonFogVeil.mesh.position.set(BACKDROP_BASE_X * 0.6, 1.4, -38.2);
  group.add(horizonFogVeil.mesh);

  /* ==========================================================================
   * 3. 轻柔同心火映谷雾岭层（z = -34.2，低调不遮挡燃烧公爵府立面）
   * ========================================================================== */
  const ridgeTex = createFirelitSnowRidgeTex(THREE, tracker, 317);
  let firelitRidge = null;
  if (ridgeTex) {
    const ridgeGeo = createConcentricArcGeo(THREE, tracker, 94, 10.2, ARC_CENTER_Z - (-34.2), 34, 2);
    const ridgeMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: ridgeTex,
      color: new THREE.Color(0xc8daf4),
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      fog: false,
    }));
    const ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
    ridgeMesh.position.set(2.0, 0.75, -34.2);
    ridgeMesh.renderOrder = -8;
    group.add(ridgeMesh);
    firelitRidge = { mesh: ridgeMesh, mat: ridgeMat, baseX: 2.0, baseY: 0.75 };
  }

  /* ==========================================================================
   * 4. 被下层火光染成琥珀绯红的双层暴雪浓烟云带 + 谷底飘雪雾带（GLSL 无缝卷动）
   * ========================================================================== */
  const smokeTexA = createSeamlessStormSmokeTex(THREE, tracker, 613);
  const smokeTexB = createSeamlessStormSmokeTex(THREE, tracker, 947);
  const cloudBands = [];

  function buildFirelitCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity, fireBias, renderOrder }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: rng() },
        uRepeatX: { value: repeatX },
        uColdTint: { value: new THREE.Color(0x2d4e8a) },
        uFireTint: { value: new THREE.Color(0xff5b22) },
        uFireCore: { value: new THREE.Color(0xffb454) },
        uFireStrength: { value: fireBias },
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
        uniform vec3 uColdTint;
        uniform vec3 uFireTint;
        uniform vec3 uFireCore;
        uniform float uFireStrength;
        uniform float uOpacity;
        varying vec2 vUv;

        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x);
          float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.80, vUv.y);

          // 左侧火场（u≈0.14..0.48）下腹被火海染成琥珀绯红，右侧回归冷蓝月夜风暴云
          float fireZone = exp(-pow((vUv.x - 0.30) / 0.22, 2.0));
          float underLit = (1.0 - vUv.y * 0.72) * fireZone * uFireStrength;
          vec3 col = texel.rgb * uColdTint;
          col = mix(col, texel.rgb * uFireTint, clamp(underLit * 0.88, 0.0, 0.88));
          col += uFireCore * pow(clamp(underLit, 0.0, 1.0), 2.0) * texel.a * 0.26;

          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(8.2, yPos, zPos);
    mesh.renderOrder = renderOrder;
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, fireBias, baseX: 8.2, offset: rng() };
  }

  if (smokeTexA) {
    // 高空翻滚火映浓烟云带
    cloudBands.push(buildFirelitCloudBand({
      zPos: -36.8,
      yPos: 18.4,
      width: 96,
      height: 12.2,
      tex: smokeTexA,
      repeatX: 1.5,
      speed: -0.012,
      baseOpacity: 0.38,
      fireBias: 0.78,
      renderOrder: -7,
    }));
  }
  if (smokeTexB) {
    // 中高空绯红烟缕 + 右侧寒云带
    cloudBands.push(buildFirelitCloudBand({
      zPos: -35.2,
      yPos: 13.6,
      width: 92,
      height: 9.2,
      tex: smokeTexB,
      repeatX: 1.8,
      speed: -0.017,
      baseOpacity: 0.28,
      fireBias: 0.84,
      renderOrder: -6,
    }));
    // 谷底冷雾与火光微映飘带（严控不透明度 <= 0.12，绝不在近景糊白块）
    cloudBands.push(buildFirelitCloudBand({
      zPos: -28.6,
      yPos: 0.75,
      width: 84,
      height: 5.4,
      tex: smokeTexB,
      repeatX: 2.1,
      speed: 0.014,
      baseOpacity: 0.11,
      fireBias: 0.58,
      renderOrder: -5,
    }));
  }

  /* ==========================================================================
   * 4.5 P1-2：3D 雪坡后缘与 2D 远景火海城堡之间的中景剪影寒松灌木+微暖低雾过渡幕（z = -22.8）
   * ========================================================================== */
  const midPineTransTex = createMidgroundPineTransitionTex(THREE, tracker, 889);
  let midPineTransition = null;
  if (midPineTransTex) {
    const transGeo = createConcentricArcGeo(THREE, tracker, 68, 7.2, ARC_CENTER_Z - (-22.8), 32, 2);
    const transMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: midPineTransTex,
      color: 0xdbe6f6,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      fog: true,
    }));
    const transMesh = new THREE.Mesh(transGeo, transMat);
    transMesh.position.set(1.8, 1.65, -22.8);
    transMesh.renderOrder = -4;
    group.add(transMesh);
    midPineTransition = { mesh: transMesh, mat: transMat, baseX: 1.8 };
  }

  /* ==========================================================================
   * 5. 左翼冲天火光呼吸脉动晕 + 远方公爵府灯火/焰芯星点 + 右上银月微晕
   * ========================================================================== */
  const firePulseGlow = createFirePulseGlowMesh(THREE, tracker, {
    width: 96,
    height: 31,
    radius: ARC_CENTER_Z - (-36.0),
    centerU: 0.25,
    centerV: 0.44,
  });
  firePulseGlow.mesh.position.set(BACKDROP_BASE_X, 8.2, -36.0);
  group.add(firePulseGlow.mesh);

  const manorLightStars = createDistantManorLightStars(THREE, tracker, rng, {
    baseX: BACKDROP_BASE_X,
    zBase: -35.6,
  });
  group.add(manorLightStars.points);

  // 右上冷银满月柔和光环（使用共享 glowDisc，绝不传入 tracker.tex）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let moonHalo = null;
  if (glowTex) {
    const moonMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const moonSp = new THREE.Sprite(moonMat);
    moonSp.position.set(BACKDROP_BASE_X + 35.0, 20.2, -32.2);
    moonSp.scale.set(14.5, 14.5, 1);
    moonSp.renderOrder = -5;
    group.add(moonSp);
    moonHalo = { sprite: moonSp, mat: moonMat, baseX: BACKDROP_BASE_X + 35.0 };
  }

  /* ==========================================================================
   * 6. 高空随风斜飞细小火星余烬与柔和圆点微雪双色微粒流（P1-1）
   * ========================================================================== */
  const emberSnowStream = createFarEmberAndSnowStream(THREE, tracker, rng, 165);
  group.add(emberSnowStream.points);

  /* ==========================================================================
   * 7. 动态更新循环 update(dt, elapsed, env)（零每帧 GC，四档气候兼容）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || (meta && meta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色彩（热循环零 GC，严格对齐 world-atmosphere.js 四时雾色）
  const cNightTint = new THREE.Color(0xf6f9ff);
  const cDuskTint = new THREE.Color(0xffe6d2);
  const cDawnTint = new THREE.Color(0xdce8fa);
  const cFogNight = new THREE.Color(0x21355e);
  const cFogDusk = new THREE.Color(0xb87c74);
  const cFogDay = new THREE.Color(0xd8e8f8);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudColdNight = new THREE.Color(0x284982);
  const cCloudColdDusk = new THREE.Color(0x464b7c);
  const cCloudColdDawn = new THREE.Color(0x5d7eb2);
  const cCloudFireNight = new THREE.Color(0xff5a1f);
  const cCloudFireDusk = new THREE.Color(0xff7434);
  const cCloudFireDawn = new THREE.Color(0xd9683b);

  const cRidgeNight = new THREE.Color(0xa6c4ec);
  const cRidgeDusk = new THREE.Color(0xc8a4a6);
  const cRidgeDawn = new THREE.Color(0xcde0f8);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpFogCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor ?? 0.85, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0.15, e.windStrength ?? 0.68);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 相机水平视差平滑跟踪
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

    const fireBreath = 0.86 + 0.10 * Math.sin(elapsed * 4.9) + 0.04 * Math.cos(elapsed * 11.7);
    const nightWeight = Math.max(0.35, night * 0.9 + dusk * 0.45);

    // 动态计算四时同步大气雾色
    tmpFogCol.copy(cFogNight);
    if (dusk > 0.01) tmpFogCol.lerp(cFogDusk, dusk * 0.72);
    if (sun > 0.01) tmpFogCol.lerp(cFogDay, sun * 0.78);
    if (lightning > 0.01) tmpFogCol.lerp(cFlash, lightning * 0.35);

    // 1. 主手绘全景弧幕动态融合（暴雪蓝夜 × 冲天火光高清晰度常亮 + 大气雾同步）
    backdropPivot.position.x = BACKDROP_BASE_X + smoothCamX * 0.26;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, null, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cNightTint);
      if (sun > 0.01) tmpColA.lerp(cDawnTint, sun * 0.28);
      if (dusk > 0.01) tmpColA.lerp(cDuskTint, dusk * 0.34);
      const hazeMix = Math.min(0.40, 0.05 + fog * 0.32 + rain * 0.06);
      tmpColA.lerp(tmpFogCol, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.36);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 保持暴雪夜全景庄园与火光壮阔可见度，随火势微颤呼吸并严格防过曝
      const baseEmit = 0.78 + night * 0.10 + dusk * 0.06 - fog * 0.12;
      backdrop.material.emissiveIntensity = Math.min(1.18, baseEmit * (0.96 + 0.04 * fireBreath) + lightning * 0.28);
    }

    // 1.5 同心下缘大气雾融合幕
    horizonFogVeil.mat.uniforms.uFogColor.value.copy(tmpFogCol);
    horizonFogVeil.mat.uniforms.uOpacity.value = THREE.MathUtils.clamp(
      0.24 + fog * 0.40 + rain * 0.08,
      0.16,
      0.66
    );
    horizonFogVeil.mat.uniforms.uFireGlow.value = (0.15 + nightWeight * 0.09) * fireBreath * (1.0 - fog * 0.35);
    horizonFogVeil.mesh.position.x = BACKDROP_BASE_X * 0.6 + smoothCamX * 0.22;

    // 2. 同心火映雪岭谷雾层（轻柔衬托不遮盖主殿）
    if (firelitRidge) {
      tmpColA.copy(cRidgeNight);
      if (dusk > 0.01) tmpColA.lerp(cRidgeDusk, dusk * 0.65);
      if (sun > 0.01) tmpColA.lerp(cRidgeDawn, sun * 0.55);
      tmpColA.lerp(tmpFogCol, Math.min(0.45, fog * 0.45));
      firelitRidge.mat.color.copy(tmpColA);
      firelitRidge.mat.opacity = THREE.MathUtils.clamp(
        (0.20 + fog * 0.22 + rain * 0.06) * (0.94 + 0.06 * Math.sin(elapsed * 0.55)),
        0.12,
        0.44
      );
      firelitRidge.mesh.position.x = firelitRidge.baseX + smoothCamX * 0.20;
      firelitRidge.mesh.position.y = firelitRidge.baseY + Math.sin(elapsed * 0.28) * 0.05;
    }

    // 3. 火染暴雪浓烟云带 & 谷底雪雾卷动
    tmpColA.copy(cCloudColdNight);
    if (dusk > 0.01) tmpColA.lerp(cCloudColdDusk, dusk * 0.65);
    if (sun > 0.01) tmpColA.lerp(cCloudColdDawn, sun * 0.52);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.45);

    tmpColB.copy(cCloudFireNight);
    if (dusk > 0.01) tmpColB.lerp(cCloudFireDusk, dusk * 0.55);
    if (sun > 0.01) tmpColB.lerp(cCloudFireDawn, sun * 0.45);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.75 + wind * 1.35)) % 1.0;
      if (cb.offset < 0) cb.offset += 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uColdTint.value.copy(tmpColA);
      cb.mat.uniforms.uFireTint.value.copy(tmpColB);
      cb.mat.uniforms.uFireStrength.value = cb.fireBias * fireBreath * (0.72 + nightWeight * 0.38);
      cb.mat.uniforms.uOpacity.value = THREE.MathUtils.clamp(
        cb.baseOpacity * (0.86 + fog * 0.28) + lightning * 0.08,
        0.08,
        i === 2 ? 0.14 : 0.56
      );
      cb.mesh.position.x = cb.baseX + smoothCamX * (0.22 - i * 0.04);
    }
    if (midPineTransition) {
      midPineTransition.mesh.position.x = midPineTransition.baseX + smoothCamX * 0.08;
      midPineTransition.mat.opacity = THREE.MathUtils.clamp(0.74 - fog * 0.16, 0.45, 0.82);
    }

    // 4. 左翼火海呼吸光晕 + 远景灯火/焰芯星点 + 冷月光晕（收敛加法叠加强度防止远庄园火海烧白）
    firePulseGlow.mat.uniforms.uTime.value = elapsed;
    firePulseGlow.mat.uniforms.uWind.value = wind;
    firePulseGlow.mat.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.36 + night * 0.20 + dusk * 0.10) * fireBreath * (1.0 - fog * 0.24),
      0.18,
      0.62
    );
    firePulseGlow.mesh.position.x = BACKDROP_BASE_X + smoothCamX * 0.35;

    manorLightStars.material.uniforms.uTime.value = elapsed;
    manorLightStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.38 + night * 0.26 + dusk * 0.14) * fireBreath * (1.0 - fog * 0.32),
      0.18,
      0.72
    );
    manorLightStars.points.position.x = smoothCamX * 0.34;

    if (moonHalo) {
      const moonPulse = 0.88 + 0.12 * Math.sin(elapsed * 0.85);
      moonHalo.mat.opacity = THREE.MathUtils.clamp(
        (0.18 + night * 0.24) * (1.0 - fog * 0.50) * moonPulse + lightning * 0.22,
        0.04,
        0.52
      );
      moonHalo.sprite.position.x = moonHalo.baseX + smoothCamX * 0.36;
    }

    // 5. 高空斜飞火星余烬与暴雪雪沫双色流
    emberSnowStream.material.uniforms.uTime.value = elapsed;
    emberSnowStream.material.uniforms.uWind.value = wind;
    emberSnowStream.material.uniforms.uEmberIntensity.value = THREE.MathUtils.clamp(
      (0.58 + night * 0.22 + dusk * 0.10) * fireBreath,
      0.28,
      0.88
    );
    emberSnowStream.material.uniforms.uSnowIntensity.value = THREE.MathUtils.clamp(
      0.56 + rain * 0.42 + fog * 0.22,
      0.30,
      1.05
    );
  }

  function dispose() {
    for (let i = 0; i < maskedObjects.length; i++) {
      try {
        maskedObjects[i].obj.visible = maskedObjects[i].prevVisible;
      } catch (_) {}
    }
    maskedObjects.length = 0;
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
