/**
 * js/world3d/layers/garden/far.js
 * 公爵府 · 雪瓷玫瑰花园（garden）— 远景增强层
 *
 * 视觉主题：雪瓷玫瑰花园 · 巴洛克庄园晨雪全景
 * 规范约束：
 *   - 零 import 语句；统一经 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载高清手绘全景弧幕 assets/world3d/backdrops/garden_far.webp，精准对齐地平线使巴洛克蓝顶庄园、晨曦金阳与晨雪山峦在主镜头与远景镜头均壮阔入画
 *   - 可逆掩隐原场景 z <= -25 处无贴图纯色/顶点色远山山脊墙（nearHillRidge/farMountainRidge 等 PlaneGeometry/ExtrudeGeometry/BufferGeometry）及旧版低模圆锥远山（dispose 100% 还原原可见性）
 *   - 同心弧面高空无缝微光云带 + 2 层克制通透晨雪山岚雾带 + 左侧晨曦日光冰晶散射 + 远景巴洛克宫殿窗火与花房反光微闪烁 + 远空冰金微尘
 *   - 零新增 PointLight，全部新建几何/材质/纹理经 H.createTracker() 闭环回收，无 DOM 环境安全退化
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
 * 确保云带、晨雾带与主弧幕在任意横移与仰角下永不穿模相交。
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
 * 绘制无缝水平循环的高空雪瓷晨光云带贴图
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
    const baseCy = h * (0.38 + rng() * 0.30);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 38,
        rx: 46 + rng() * 82,
        ry: 15 + rng() * 25,
        alpha: 0.15 + rng() * 0.22,
        warm: 0.30 + rng() * 0.60,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 云顶雪瓷冷白层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.18);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 253, 248, ${(p.alpha * 1.08).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(220, 238, 255, ${(p.alpha * 0.54).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(220, 238, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云腹淡暖金晨曦镶边层
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.32);
      ctx.scale(1, (p.ry * 0.65) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(255, 234, 194, ${(p.alpha * p.warm * 0.72).toFixed(3)})`);
      gRim.addColorStop(0.6, `rgba(224, 212, 238, ${(p.alpha * p.warm * 0.28).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(224, 212, 238, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边遮罩（左右保持 RepeatWrapping 无缝）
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
 * 绘制轻薄雪林晨雾山岚贴图（柔和贴合雪松林与远山谷口，绝不遮蔽巴洛克宫殿主体）
 */
function createSnowMistBandTex(THREE, tracker, {
  seed = 211,
  mistColor = '#d8ebff',
  warmColor = '#fff1d6',
  density = 0.65,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 多重柔和乳白冰蓝雾缕（中央略薄，让出远景庄园主体清晰轮廓）
  for (let i = 0; i < 34; i++) {
    const u = rng();
    const cx = u * w;
    const cy = h * (0.42 + rng() * 0.34);
    const rx = 75 + rng() * 155;
    const ry = 18 + rng() * 34;
    // 左侧朝阳附近略带晨金，右侧保持雪瓷冰蓝
    const useWarm = u < 0.36 && rng() > 0.35;
    const col = useWarm ? warmColor : mistColor;
    // 中右段巴洛克主殿与右上晴空处大幅减淡浓度，确保清晨模式右上远景清晰通透不泛白
    const manorClear = u > 0.44 ? 0.28 : 0.85;

    const grad = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    grad.addColorStop(0.0, col);
    grad.addColorStop(0.52, col);
    grad.addColorStop(1.0, 'rgba(216, 235, 255, 0)');

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = density * manorClear * (0.11 + rng() * 0.16);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 四周柔边羽化遮罩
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
  maskY.addColorStop(0.24, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.76, 'rgba(255,255,255,1)');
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
 * 构建左侧晨曦金阳与冰晶散射光晕面片（GLSL Shader，呼应 garden_far.webp 左侧太阳方位）
 */
function createDawnSunScatterGlow(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(34, 24, 1, 1));
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.72 },
      uCoreColor: { value: new THREE.Color(0xfff5d6) },
      uHaloColor: { value: new THREE.Color(0xbce3ff) },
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
      uniform vec3 uCoreColor;
      uniform vec3 uHaloColor;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - vec2(0.5)) * vec2(1.42, 1.0);
        float r = length(p);
        if (r > 0.96) discard;
        float ang = atan(p.y, p.x);
        float rays = 0.78 + 0.22 * sin(ang * 10.0 + uTime * 0.28) * cos(ang * 6.0 - uTime * 0.19);
        float core = exp(-r * r * 18.0);
        float outer = exp(-r * r * 3.6) * rays;
        float rimFade = smoothstep(0.96, 0.36, r);
        vec3 col = mix(uHaloColor, uCoreColor, clamp(core * 1.45 + 0.28, 0.0, 1.0));
        float alpha = (core * 0.65 + outer * 0.38) * rimFade * uIntensity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, mat };
}

/**
 * 构建远景巴洛克宫殿暖光窗火、尖顶琉璃反光与雪林灯火星点（GLSL Points Shader）
 */
function createManorGlintStars(THREE, tracker, rng) {
  // 精准呼应 garden_far.webp（y=2.2, height=33 → y∈[-14.3,+18.7]）右中侧巴洛克宫殿窗廊、皇家蓝尖顶与左侧凉亭/花廊灯火
  const clusters = [
    // 主殿中层暖光窗廊与立柱灯（右中，v ≈ 0.56..0.68；白天微隐，黄昏/入夜柔和亮起）
    { cx: 14.5, cy: 6.2, cz: -35.8, sx: 13.5, sy: 2.4, sz: 1.6, count: 22, warmBias: 0.88 },
    // 主殿顶部皇家蓝尖塔与鎏金檐饰反光点
    { cx: 17.5, cy: 11.2, cz: -36.2, sx: 10.0, sy: 2.2, sz: 1.4, count: 10, warmBias: 0.52 },
    // 远东侧花房/侧翼玻璃廊暖灯
    { cx: 33.5, cy: 5.0, cz: -33.2, sx: 7.0, sy: 2.0, sz: 1.8, count: 10, warmBias: 0.72 },
    // 远西侧雪松林与观景亭微光灯火
    { cx: -21.0, cy: 4.2, cz: -34.6, sx: 8.5, sy: 1.8, sz: 1.6, count: 10, warmBias: 0.78 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);
  const isWarm = new Float32Array(total);

  const warmGold = new THREE.Color(0xffe19c);
  const warmAmber = new THREE.Color(0xffbe6b);
  const iceCyan = new THREE.Color(0xbce8ff);
  const snowWhite = new THREE.Color(0xf4f9ff);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(2.5, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick < cl.warmBias) {
        tmpCol.copy(pick < cl.warmBias * 0.45 ? warmAmber : warmGold);
        isWarm[idx] = 1.0;
      } else {
        tmpCol.copy(rng() > 0.45 ? iceCyan : snowWhite);
        isWarm[idx] = 0.0;
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 2.6 + rng() * 3.8;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 0.85 + rng() * 1.4;
      idx++;
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aWarm', new THREE.BufferAttribute(isWarm, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWarmIntensity: { value: 0.55 },
      uIceIntensity: { value: 0.65 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aWarm;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vWarm;
      void main() {
        vColor = aColor;
        vWarm = aWarm;
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = sin(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vTwinkle = 0.58 + 0.28 * w1 + 0.14 * w2;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(12.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist) * (0.9 + 0.16 * vTwinkle), 2.0, 24.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uWarmIntensity;
      uniform float uIceIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vWarm;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 26.0);
        float halo = smoothstep(0.5, 0.05, d) * 0.36;
        float crossFlare = (exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 7.0) +
                            exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 7.0)) * 0.24;
        float scaleInt = mix(uIceIntensity, uWarmIntensity, vWarm);
        float alpha = clamp((core + halo + crossFlare) * vTwinkle * scaleInt, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.95), core * 0.5);
        gl_FragColor = vec4(col * (0.95 + core * 0.35), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, mat };
}

// 远景建筑与群山完全交由高清 GPT 手绘全景弧幕 garden_far.webp 与柔和山岚衔接，严禁再叠加纯色圆锥/灰白三角折纸山。

/**
 * 公爵府雪瓷玫瑰花园远景增强入口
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
  group.name = 'garden_far_layer';
  const rng = makeSeededRng(20260619);

  /* ==========================================================================
   * 1. 可逆掩隐原场景远山挡板（dispose() 100% 还原原可见性）：
   *    - 兼容旧版 z <= -22 低模圆锥远山（ConeGeometry, radius >= 14）
   *    - 精准命中 z <= -25 的无贴图/顶点色纯色远山山脊墙（garden.js nearHillRidge@z=-29.6 width=118、
   *      farMountainRidge@z=-35.6 width=136），绝不触碰草坪(z=-5)、主宅(z=-13.5)、东围墙(z=-11.2)或树木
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

  const maskedFarObjs = [];
  function scanAndMaskFarBlockers(container, parentZ = 0, depth = 0) {
    if (!container || !Array.isArray(container.children) || depth > 2) return;
    const children = container.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || obj === group) continue;
      if (obj.isMesh) {
        const worldZ = getMeshWorldCenterZ(obj, parentZ);
        const isLegacyFarCone =
          obj.geometry &&
          obj.geometry.type === 'ConeGeometry' &&
          worldZ <= -22 &&
          obj.geometry.parameters &&
          obj.geometry.parameters.radius >= 14;
        if (isLegacyFarCone || isFarPureColorRidgeWall(obj, worldZ)) {
          maskedFarObjs.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        }
      } else if (obj.isGroup && depth < 2 && obj.name !== 'garden_far_layer') {
        // 仅向下扫描位于原点的通用容器，绝不深入有位移的宅邸/围墙等建筑组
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
   * 2. GPT 高清手绘全景远景弧幕（assets/world3d/backdrops/garden_far.webp）
   *    基准：z = -41.5, curveRadius = 62（共享同心弧心 ARC_CENTER_Z = +20.5）
   *    width = 108, height = 33, y = 2.2 → 竖直覆盖 y ∈ [-14.3, +18.7]：
   *      - 底部深埋 y = -14.3，远低于草坪后沿投影(y = -1.68, v = 0.382)，主/远镜头均零空缝断层；
   *      - 庄园雪瓷露台与雪松林(v ≈ 0.43..0.58) 顺接东侧锻铁围墙外视野；
   *      - 左侧晨曦金阳(v ≈ 0.69, y = +8.5m) 与右侧巴洛克皇家蓝主殿屋脊(v ≈ 0.68..0.81, y = +8.1..+12.4m)
   *        完整落入 hero 主镜头上三分之一视野(y_top = +12.36m, v = 0.808)，零提前雾裁；
   *      - 顶缘 18% 柔羽化自 y = +12.76m 起衔接蓝天穹顶，尖塔主顶(v ≈ 0.96, y = +17.4m) 在 far 镜头壮阔直插晴空。
   * ========================================================================== */
  const ARC_CENTER_Z = 20.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 2.2, -41.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/garden_far.webp',
    fallbackType: 'garden',
    width: 108,
    height: 33,
    curveRadius: ARC_CENTER_Z - (-41.5),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.72,
    parallax: 0.11,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 高空无缝微光云带（2 层同心弧幕 GLSL，水平缓慢漫游，呼应雪瓷冰白+淡金主调）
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
        uTint: { value: new THREE.Color(0xf6fbff) },
        uGlowTint: { value: new THREE.Color(0xffe7c2) },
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
    cloudBands.push(buildCloudBand({
      zPos: -38.4,
      yPos: 19.6,
      width: 100,
      height: 10.2,
      tex: cloudTexA,
      repeatX: 1.45,
      speed: 0.0048,
      baseOpacity: 0.22,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -36.8,
      yPos: 15.2,
      width: 94,
      height: 7.4,
      tex: cloudTexB,
      repeatX: 1.75,
      speed: 0.0074,
      baseOpacity: 0.15,
    }));
  }

  /* ==========================================================================
   * 4. 同心多层晨雪山岚雾带（2 层极通透低谷轻雾，柔化草坪后沿且绝不遮白右上庄园与晴空）
   * ========================================================================== */
  const mistConfigs = [
    {
      zPos: -34.4,
      yPos: 3.0,
      width: 94,
      height: 7.2,
      baseOpacity: 0.10,
      parallaxFactor: 0.20,
      dayHex: 0xd4e8fa,
      duskHex: 0xd8b4b8,
      nightHex: 0x304a7d,
      texOpts: { seed: 211, mistColor: '#d4e8fa', warmColor: '#ffedd0', density: 0.46 },
    },
    {
      zPos: -28.8,
      yPos: 1.6,
      width: 86,
      height: 5.4,
      baseOpacity: 0.11,
      parallaxFactor: 0.11,
      dayHex: 0xdfeffc,
      duskHex: 0xc9a8bc,
      nightHex: 0x253b68,
      texOpts: { seed: 479, mistColor: '#dfeffc', warmColor: '#ffe5bf', density: 0.44 },
    },
  ];

  const mistBands = [];
  for (let i = 0; i < mistConfigs.length; i++) {
    const mc = mistConfigs[i];
    const tex = createSnowMistBandTex(THREE, tracker, mc.texOpts);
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
    mistBands.push({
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
   * 5. 左侧晨曦日光冰晶散射 + 远景巴洛克宫殿窗火星点（黄昏/夜晚亮起）+ 极克制远空微尘
   * ========================================================================== */
  const dawnScatter = createDawnSunScatterGlow(THREE, tracker);
  dawnScatter.mesh.position.set(-25.5, 8.5, -37.6);
  dawnScatter.mesh.rotation.y = 0.30;
  group.add(dawnScatter.mesh);

  const manorStars = createManorGlintStars(THREE, tracker, rng);
  group.add(manorStars.points);

  // 远空极细腻晨曦微芒（克制颗粒密度与体量，杜绝满屏浮噪白点）
  const farSkyDust = H.createSunbeamDustMotes(tracker, {
    count: 26,
    width: 58,
    height: 16,
    depth: 10,
    colors: [0xfff8e6, 0xe0f2fe, 0xffefbf],
    size: 8.5,
    opacity: 0.20,
    speed: 0.18,
    seed: 801,
  });
  farSkyDust.position.set(0, 10.6, -24.5);
  group.add(farSkyDust);

  /* ==========================================================================
   * 6. 零每帧 GC 动态更新循环 update(dt, elapsed, env) 与完整还原 dispose()
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || (meta && meta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -16.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 16.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（零 GC）
  const cDayBackdrop = new THREE.Color(0xeef5fc);
  const cDuskBackdrop = new THREE.Color(0xffe8d2);
  const cNightBackdrop = new THREE.Color(0x5272ad);
  const cFogDay = new THREE.Color(0xd6e6f7);
  const cFogDusk = new THREE.Color(0xc89a9c);
  const cFogNight = new THREE.Color(0x233863);
  const cFlash = new THREE.Color(0xe0f2fe);

  const cCloudDay = new THREE.Color(0xf6fbff);
  const cCloudDusk = new THREE.Color(0xdfcbe8);
  const cCloudNight = new THREE.Color(0x4b6ba3);
  const cCloudGlowDay = new THREE.Color(0xfff5dc);
  const cCloudGlowDusk = new THREE.Color(0xffbf82);
  const cCloudGlowNight = new THREE.Color(0x88b4f0);

  const cSunCoreDawn = new THREE.Color(0xfff7dc);
  const cSunCoreDusk = new THREE.Color(0xffc078);
  const cSunCoreNight = new THREE.Color(0xbce6ff);
  const cSunHaloDawn = new THREE.Color(0xbce3ff);
  const cSunHaloDusk = new THREE.Color(0xffa67a);
  const cSunHaloNight = new THREE.Color(0x5c8ad6);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor ?? (1 - night * 0.85), 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.30);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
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
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.0));
    }

    // 1. 全景弧幕视差与昼夜/大气融雾联动
    backdropPivot.position.x = smoothCamX * 0.26;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.68);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.84);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.82);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.88);

      const hazeMix = Math.min(0.28, fog * 0.24 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // R8 P1：清晨模式收敛远景弧幕与右上雾光亮度，保持巴洛克蓝顶主殿清脆层次不泛白
      const dayLit = 0.56 + sun * 0.10;
      const duskLit = 0.62;
      const nightLit = 0.38;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.16);
      backdrop.material.emissiveIntensity = emit + lightning * 0.45;
    }

    // 2. 高空无缝微光云带漫游
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.75);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.84);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.50);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.82);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.82);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.72 + wind * 1.40)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.26 + dusk * 0.50 + (1 - night) * 0.14;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.66,
        cb.baseOpacity * (0.88 + fog * 0.28 + rain * 0.16) * (1 - night * 0.26) + lightning * 0.16
      );
      cb.mesh.position.x = smoothCamX * (0.22 - i * 0.04);
    }

    // 3. 晨雪山岚雾带轻柔呼吸流动
    for (let i = 0; i < mistBands.length; i++) {
      const mb = mistBands[i];
      tmpColA.copy(mb.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mb.duskCol, dusk * 0.85);
      if (night > 0.01) tmpColA.lerp(mb.nightCol, night * 0.88);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.35);
      mb.mat.color.copy(tmpColA);

      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 0.34 + mb.phase);
      mb.mat.opacity = Math.min(0.38, mb.baseOpacity * (0.76 + fog * 0.72 + rain * 0.18) * breathe);
      mb.mesh.position.x = smoothCamX * mb.parallaxFactor + Math.sin(elapsed * 0.15 + mb.phase) * 0.52;
      mb.mesh.position.y = mb.baseY + Math.cos(elapsed * 0.22 + mb.phase) * 0.09;
    }

    // 4. 左侧晨曦日光与月华冰晶散射（清晨柔和收敛防过曝泛白）
    const uSun = dawnScatter.mat.uniforms;
    uSun.uTime.value = elapsed;
    tmpColA.copy(cSunCoreDawn);
    if (dusk > 0.01) tmpColA.lerp(cSunCoreDusk, dusk * 0.82);
    if (night > 0.01) tmpColA.lerp(cSunCoreNight, night * 0.88);
    uSun.uCoreColor.value.copy(tmpColA);

    tmpColB.copy(cSunHaloDawn);
    if (dusk > 0.01) tmpColB.lerp(cSunHaloDusk, dusk * 0.82);
    if (night > 0.01) tmpColB.lerp(cSunHaloNight, night * 0.88);
    uSun.uHaloColor.value.copy(tmpColB);

    const sunStrength = (0.50 * (1 - night * 0.72) + dusk * 0.16 + night * 0.20) * (1 - fog * 0.38 - rain * 0.22);
    uSun.uIntensity.value = THREE.MathUtils.clamp(sunStrength + lightning * 0.35, 0.10, 0.76);
    dawnScatter.mesh.position.x = -25.5 + smoothCamX * 0.24;

    // 5. 远景巴洛克宫殿窗火星点（清晨隐匿不泛黄噪点，黄昏与夜晚温暖亮起）
    manorStars.mat.uniforms.uTime.value = elapsed;
    manorStars.mat.uniforms.uWarmIntensity.value = THREE.MathUtils.clamp(
      (0.02 + dusk * 0.54 + night * 0.88) * (1 - fog * 0.38),
      0.01,
      0.98
    );
    manorStars.mat.uniforms.uIceIntensity.value = THREE.MathUtils.clamp(
      (0.03 + dusk * 0.12 + night * 0.24) * (1 - fog * 0.34) + lightning * 0.28,
      0.02,
      0.48
    );

    // 6. 远空晨曦微尘
    farSkyDust.update(safeDt, elapsed, e);
  }

  function dispose() {
    for (let i = 0; i < maskedFarObjs.length; i++) {
      try {
        maskedFarObjs[i].obj.visible = maskedFarObjs[i].prevVisible;
      } catch (_) {}
    }
    maskedFarObjs.length = 0;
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
