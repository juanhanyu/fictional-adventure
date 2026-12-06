/**
 * js/world3d/layers/road/far.js
 * 北境旅途 · 冻土官道与雪松驿站（road）— 远景增强层
 *
 * 规范约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载全景弧幕 assets/world3d/backdrops/road_far.webp（fallbackType: 'road'），同心弧幕精准对齐雪原官道地平线、晨曦朝阳与北境阿尔卑斯雪峰
 *   - 可逆掩隐 road.js 中 z <= -25 的无贴图/顶点色远山山脊（farAlpine@z=-74、midAlpine@z=-47）、旧版低模圆锥山体与占位云片（z <= -38），绝不触碰雪坡地面、官道、两侧近中景岩壁、雪松白桦、驿站、牌坊、出口与交互；dispose() 100% 恢复
 *   - 3 层低对比北境雪山寒雾同心弧带 + 2 层慢移雪原高空云带（GLSL Shader）+ 远岭哨塔轮廓与暖火星点（GLSL Points）+ 高空风雪微尘雾纱
 *   - 全程零每帧 GC、零新增 PointLight，所有新建资源交由 tracker 统一释放（绝不销毁共享 worldTex）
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
 * 构建共享同心弧心（Z_center = zPos + radius）的远景圆柱弧面，
 * 保证多层雪山雾带与全景弧幕在任意横向漫游与视角切换下永不相交穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 40, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.26, Math.min(1.26, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制低对比北境雪山与寒雾山脊同心弧贴图（柔和四边羽化，绝无生硬矩形边界）
 */
function createNorthernMistRidgeTex(THREE, tracker, {
  seed = 801,
  peaks = [],
  baseYRatio = 0.60,
  ridgeAmp = 0.28,
  ridgeColor = '#5b7aa6',
  snowRimColor = '#eef6ff',
  mistColor = '#cde2fa',
  mistOpacity = 0.74,
  pineEdgeHints = false,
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
      Math.sin(u * Math.PI * 3.0 + seed * 0.41) * 0.22 +
      Math.sin(u * Math.PI * 7.0 + seed * 1.19) * 0.14 +
      Math.cos(u * Math.PI * 15.0 + seed * 2.03) * 0.06;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.6);
    }

    // 中央偏左（澄岚谷口方位 u ≈ 0.47）略留柔和山口豁口，让视距延展更舒朗
    const valleyDip = Math.exp(-Math.pow((u - 0.47) / 0.085, 2)) * 0.16;
    elev -= valleyDip;

    const y = h * (baseYRatio - Math.max(-0.20, Math.min(0.46, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.12, Math.min(h * 0.86, y));
  }

  // 1. 低对比冷蓝雪山主体剪影（下部柔和融入谷底寒雾）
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
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.46, ridgeColor);
  bodyGrad.addColorStop(0.82, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(205, 226, 250, 0.0)');
  ctx.globalAlpha = 0.58;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 山脊高寒覆雪受光银边
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x] + 1.5);
    else ctx.lineTo(x, ridgeYs[x] + 1.5);
  }
  ctx.strokeStyle = snowRimColor;
  ctx.globalAlpha = 0.46;
  ctx.lineWidth = 4.2;
  ctx.stroke();

  // 3. 远坡细微针叶雪松林冠锯齿剪影（仅近远景山麓层启用）
  if (pineEdgeHints) {
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.48;
    for (let x = 24; x < w - 24; x += 11) {
      const u = x / w;
      if (Math.abs(u - 0.47) < 0.065) continue;
      const base = ridgeYs[x] + 3;
      const th = 7 + (rng() * 11);
      const tw = 3.5 + rng() * 3.5;
      ctx.beginPath();
      ctx.moveTo(x - tw, base + 6);
      ctx.lineTo(x, base - th);
      ctx.lineTo(x + tw, base + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. 山腰与冻原交界处的流动寒雾带
  for (let i = 0; i < 32; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.34);
    const rx = 68 + rng() * 150;
    const ry = 16 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(205, 226, 250, 0.0)');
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

  // 5. 四周柔边羽化遮罩（destination-in 确保无缝融入穹顶与雾色）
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
 * 绘制无缝水平循环的北境高空雪原云带贴图
 */
function createSnowCloudBandTex(THREE, tracker, seed = 881) {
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
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 62;
    const baseCy = h * (0.34 + rng() * 0.34);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 38,
        rx: 46 + rng() * 82,
        ry: 15 + rng() * 25,
        alpha: 0.15 + rng() * 0.22,
        warm: 0.32 + rng() * 0.62,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 雪云冷白主体
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.16);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(248, 252, 255, ${(p.alpha * 1.05).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(206, 226, 250, ${(p.alpha * 0.56).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(206, 226, 250, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云底晨曦/暮光微暖镶边
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.30);
      ctx.scale(1, (p.ry * 0.64) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(255, 224, 188, ${(p.alpha * p.warm * 0.68).toFixed(3)})`);
      gRim.addColorStop(0.58, `rgba(224, 198, 206, ${(p.alpha * p.warm * 0.28).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(224, 198, 206, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 仅做上下柔边，左右无缝循环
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
 * 远处雪岭零星哨塔与隘口暖火微光星点（GLSL Shader Points，零每帧 GC）
 */
function createDistantWatchtowerBeacons(THREE, tracker, rng) {
  // 呼应北境官道远山隘口：西侧雪岭哨台、澄岚谷口远灯、北风堡方向山腰烽火与高寒星芒
  const beaconAnchors = [
    // 西北雪岭哨塔与驿道守望火盆
    { cx: -31.5, cy: 6.2, cz: -34.2, sx: 2.2, sy: 0.9, sz: 1.2, count: 10, warmBias: 0.92, big: true },
    { cx: -18.2, cy: 5.1, cz: -35.8, sx: 3.4, sy: 1.1, sz: 1.5, count: 12, warmBias: 0.88, big: false },
    // 澄岚谷地深处点点暮灯（沿中央谷口隐约透出）
    { cx: -1.8,  cy: 3.2, cz: -32.6, sx: 4.5, sy: 0.8, sz: 1.4, count: 16, warmBias: 0.84, big: false },
    // 东侧北风堡方向山脊哨塔暖火
    { cx: 14.6,  cy: 5.8, cz: -34.8, sx: 2.8, sy: 1.0, sz: 1.4, count: 12, warmBias: 0.92, big: true },
    { cx: 28.4,  cy: 6.9, cz: -33.6, sx: 3.2, sy: 1.2, sz: 1.6, count: 14, warmBias: 0.90, big: true },
    { cx: 38.5,  cy: 5.4, cz: -31.8, sx: 3.6, sy: 1.0, sz: 1.4, count: 10, warmBias: 0.86, big: false },
    // 极远山脊高寒霜晶星光微点（匹配 y=2.8, h=32 调整后的雪峰脊线）
    { cx: 0.0,   cy: 9.4, cz: -38.5, sx: 36.0, sy: 2.8, sz: 2.2, count: 24, warmBias: 0.16, big: false },
  ];

  let total = 0;
  for (let i = 0; i < beaconAnchors.length; i++) total += beaconAnchors[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cEmber = new THREE.Color(0xffa448);
  const cTorch = new THREE.Color(0xffd27a);
  const cIvory = new THREE.Color(0xfff0c8);
  const cFrost = new THREE.Color(0xa6e0ff);
  const tmp = new THREE.Color();

  let idx = 0;
  for (let a = 0; a < beaconAnchors.length; a++) {
    const cl = beaconAnchors[a];
    for (let k = 0; k < cl.count; k++) {
      const isPrimary = cl.big && k === 0;
      positions[idx * 3] = cl.cx + (isPrimary ? 0 : (rng() - 0.5) * 2.0 * cl.sx);
      positions[idx * 3 + 1] = Math.max(1.2, cl.cy + (isPrimary ? 0.35 : (rng() - 0.5) * 2.0 * cl.sy));
      positions[idx * 3 + 2] = cl.cz + (isPrimary ? 0 : (rng() - 0.5) * 2.0 * cl.sz);

      const p = rng();
      if (isPrimary) {
        tmp.copy(cEmber);
      } else if (p > cl.warmBias) {
        tmp.copy(cFrost);
      } else if (p < 0.38) {
        tmp.copy(cEmber);
      } else if (p < 0.76) {
        tmp.copy(cTorch);
      } else {
        tmp.copy(cIvory);
      }
      colors[idx * 3] = tmp.r;
      colors[idx * 3 + 1] = tmp.g;
      colors[idx * 3 + 2] = tmp.b;

      sizes[idx] = isPrimary ? (16.5 + rng() * 4.0) : (5.5 + rng() * 8.5);
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = isPrimary ? (2.6 + rng() * 1.4) : (1.2 + rng() * 2.4);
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
      varying float vFlicker;
      void main() {
        vColor = aColor;
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = sin(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vFlicker = 0.64 + 0.24 * w1 + 0.14 * w2;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float dist = max(14.0, -mvPos.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist) * (0.90 + 0.16 * vFlicker), 2.0, 28.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vFlicker;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 26.0);
        float halo = smoothstep(0.5, 0.05, d) * 0.44;
        float starCross = (exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 6.0) +
                           exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 6.0)) * 0.26;
        float alpha = clamp((core + halo + starCross) * vFlicker * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.97, 0.90), core * 0.58);
        gl_FragColor = vec4(col * (0.95 + core * 0.45), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 远山隘口零星木石哨塔低对比大气剪影（InstancedMesh 合批）
 */
function createDistantWatchtowerSilhouettes(THREE, tracker) {
  const specs = [
    { x: -31.5, y: 4.5, z: -34.5, w: 0.95, h: 3.1 },
    { x: -18.2, y: 3.6, z: -36.0, w: 0.85, h: 2.7 },
    { x: 14.6,  y: 4.2, z: -35.0, w: 0.98, h: 3.2 },
    { x: 28.4,  y: 5.1, z: -33.9, w: 1.08, h: 3.5 },
    { x: 38.5,  y: 3.9, z: -32.2, w: 0.92, h: 2.8 },
  ];

  const towerGeo = tracker.geo(new THREE.CylinderGeometry(0.42, 0.62, 1.0, 6));
  towerGeo.translate(0, 0.5, 0);
  const roofGeo = tracker.geo(new THREE.ConeGeometry(0.76, 0.48, 6));
  roofGeo.translate(0, 1.22, 0);

  const mat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x45608a,
    transparent: true,
    opacity: 0.40,
    depthWrite: false,
    fog: false,
  }));

  const bodyInst = new THREE.InstancedMesh(towerGeo, mat, specs.length);
  const roofInst = new THREE.InstancedMesh(roofGeo, mat, specs.length);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, i * 0.45, 0);
    dummy.scale.set(s.w, s.h, s.w);
    dummy.updateMatrix();
    bodyInst.setMatrixAt(i, dummy.matrix);
    roofInst.setMatrixAt(i, dummy.matrix);
  }
  bodyInst.instanceMatrix.needsUpdate = true;
  roofInst.instanceMatrix.needsUpdate = true;

  const holder = new THREE.Group();
  holder.add(bodyInst, roofInst);
  return { group: holder, material: mat };
}

/**
 * 远景雪原斜吹细雪流风纱（GLSL Shader Points，随风力横向吹雪，零每帧 GC）
 */
function createDistantSpindriftVeil(THREE, tracker, rng) {
  const count = 120;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rng() - 0.5) * 96.0;
    positions[i * 3 + 1] = 1.6 + rng() * 14.5;
    positions[i * 3 + 2] = -21.0 - rng() * 13.0;
    phases[i] = rng() * 100.0;
    sizes[i] = 4.0 + rng() * 7.5;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.45 },
      uColor: { value: new THREE.Color(0xe2f0ff) },
      uOpacity: { value: 0.36 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uWind;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 pos = position;
        float speed = 1.4 + uWind * 3.8;
        float driftX = mod(pos.x - uTime * speed + aPhase * 0.7 + 48.0, 96.0) - 48.0;
        float driftY = pos.y + sin(uTime * 0.9 + aPhase) * 0.85 - mod(uTime * 0.38 + aPhase * 0.2, 6.0) * 0.28;
        pos.x = driftX;
        pos.y = max(0.8, driftY);
        vAlpha = 0.55 + 0.45 * sin(uTime * 1.6 + aPhase * 2.1);
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        float dist = max(12.0, -mvPos.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / dist), 1.5, 16.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5)) * 2.0;
        if (d > 1.0) discard;
        float soft = pow(1.0 - d, 2.0);
        gl_FragColor = vec4(uColor, soft * vAlpha * uOpacity);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 北境冻土官道与雪松驿站远景增强入口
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
  group.name = 'road_far_layer';

  const rng = makeSeededRng(20260801);

  /* ==========================================================================
   * 1. 可逆掩隐 road.js 中与手绘全景弧幕硬穿帮的远山挡板与占位云片（dispose() 100% 复原）：
   *    - 精准命中 mountainGroup 内 z <= -25 的无贴图/顶点色纯色远山山脊（farAlpine@z=-74 width=230、
   *      midAlpine@z=-47 width=204，防止 midAlpine 前坡直穿 z=-46 弧幕！）
   *    - 兼容旧版 z <= -30 低模 ConeGeometry 与 z <= -38 云片 Sprite
   *    - 绝不触碰雪坡地面(z=-10.5)、两侧岩壁(z=-21.5/-22.2)、雪松白桦、驿站、牌坊、出口与交互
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

  const maskedFarObjects = [];
  function scanAndMaskFarLowPoly(container, parentZ = 0, depth = 0) {
    if (!container || !Array.isArray(container.children) || depth > 2) return;
    const list = container.children;
    for (let i = 0; i < list.length; i++) {
      const obj = list[i];
      if (!obj || obj === group) continue;
      if (obj.isMesh) {
        const worldZ = getMeshWorldCenterZ(obj, parentZ);
        const isLegacyFarCone =
          obj.geometry &&
          obj.geometry.type === 'ConeGeometry' &&
          worldZ <= -30 &&
          obj.geometry.parameters &&
          obj.geometry.parameters.radius >= 5.0;
        if (isLegacyFarCone || isFarPureColorRidgeWall(obj, worldZ)) {
          maskedFarObjects.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        }
      } else if (
        obj.isSprite &&
        obj.position &&
        (parentZ + obj.position.z) <= -38 &&
        obj.scale &&
        obj.scale.x >= 18
      ) {
        maskedFarObjects.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      } else if (obj.isGroup && depth < 2 && obj.name !== 'road_far_layer') {
        // 仅向下扫描位于原点的容器（road.js 的 mountainGroup position=(0,0,0)）
        if (Math.abs(obj.position.x) < 0.01 && Math.abs(obj.position.y) < 0.01 && Math.abs(obj.position.z) < 0.01) {
          scanAndMaskFarLowPoly(obj, parentZ + (obj.position.z || 0), depth + 1);
        }
      }
    }
  }
  if (built && built.group) {
    scanAndMaskFarLowPoly(built.group, 0, 0);
  }

  /* ==========================================================================
   * 2. 全景手绘远景同心弧幕（assets/world3d/backdrops/road_far.webp）
   *    基准：z = -46.0, curveRadius = 68.0（共享同心弧心 ARC_CENTER_Z = +22.0）
   *    width = 122, height = 32, y = 2.8 → 竖直覆盖 y ∈ [-13.2, +18.8]：
   *      - 底部深埋 y = -13.2，远低于中央雪谷地平投影(y = -0.27, v = 0.404)，主/远镜头均零空缝断层；
   *      - 雪原白桦针叶林线(v ≈ 0.40..0.52) 与两侧雪坡顶(y = +5.88, v = 0.596) 无缝接壤；
   *      - 左侧晨曦金阳(v ≈ 0.65, y = +7.6m) 与右侧阿尔卑斯雪峰主脉(v ≈ 0.60..0.85, y = +6.0..+14.0m)
   *        完整落入 hero 主镜头上三分之一视野(y_top = +13.08m, v = 0.821)，顶缘 18% 自 y = +13.04m 柔羽融入穹顶。
   * ========================================================================== */
  const ARC_CENTER_Z = 22.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 3.2, -46.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/road_far.webp',
    fallbackType: 'road',
    width: 122,
    height: 32,
    curveRadius: ARC_CENTER_Z - (-46.0),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.72,
    parallax: 0.10,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 慢移雪原高空云带（2 层同心弧幕 GLSL Shader，风速/昼夜/闪电联动）
   * ========================================================================== */
  const cloudTexA = createSnowCloudBandTex(THREE, tracker, 881);
  const cloudTexB = createSnowCloudBandTex(THREE, tracker, 947);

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
        uTint: { value: new THREE.Color(0xf0f7ff) },
        uGlowTint: { value: new THREE.Color(0xffe1be) },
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
      zPos: -41.6,
      yPos: 19.2,
      width: 114,
      height: 10.6,
      tex: cloudTexA,
      repeatX: 1.65,
      speed: 0.0052,
      baseOpacity: 0.28,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -37.8,
      yPos: 15.0,
      width: 108,
      height: 8.0,
      tex: cloudTexB,
      repeatX: 1.92,
      speed: 0.0082,
      baseOpacity: 0.22,
    }));
  }

  /* ==========================================================================
   * 4. 3 层克制低矮北境谷雾同心弧带（z: -38.8 / -33.6 / -27.8）
   *    保持通透克制，柔和衔接 z=-38.5 北坡山脚与地平线，绝不盖死全景雪峰与晨曦画幅
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -38.8,
      yPos: 3.1,
      width: 112,
      height: 9.2,
      baseOpacity: 0.14,
      parallaxFactor: 0.24,
      dayHex: 0xcbe2fa,
      duskHex: 0xb79ec8,
      nightHex: 0x354f85,
      texOpts: {
        seed: 811,
        baseYRatio: 0.62,
        ridgeAmp: 0.24,
        ridgeColor: '#6687b8',
        snowRimColor: '#f2f8ff',
        mistColor: '#d0e4fc',
        mistOpacity: 0.62,
        pineEdgeHints: false,
        peaks: [
          { u: 0.12, w: 0.11, h: 0.62 },
          { u: 0.31, w: 0.13, h: 0.50 },
          { u: 0.66, w: 0.12, h: 0.64 },
          { u: 0.86, w: 0.12, h: 0.56 },
        ],
      },
    },
    {
      zPos: -33.6,
      yPos: 2.1,
      width: 104,
      height: 7.8,
      baseOpacity: 0.13,
      parallaxFactor: 0.16,
      dayHex: 0xaac9ef,
      duskHex: 0x8e7fa8,
      nightHex: 0x294070,
      texOpts: {
        seed: 853,
        baseYRatio: 0.64,
        ridgeAmp: 0.20,
        ridgeColor: '#4c6894',
        snowRimColor: '#e6f2ff',
        mistColor: '#b7d4f5',
        mistOpacity: 0.66,
        pineEdgeHints: true,
        peaks: [
          { u: 0.18, w: 0.13, h: 0.44 },
          { u: 0.59, w: 0.13, h: 0.38 },
          { u: 0.80, w: 0.12, h: 0.48 },
        ],
      },
    },
    {
      zPos: -27.8,
      yPos: 1.1,
      width: 98,
      height: 5.4,
      baseOpacity: 0.16,
      parallaxFactor: 0.08,
      dayHex: 0xd9ebff,
      duskHex: 0xb098bc,
      nightHex: 0x263d6a,
      texOpts: {
        seed: 887,
        baseYRatio: 0.68,
        ridgeAmp: 0.14,
        ridgeColor: '#5c78a4',
        snowRimColor: '#eef6ff',
        mistColor: '#d2e6fc',
        mistOpacity: 0.76,
        pineEdgeHints: false,
        peaks: [
          { u: 0.15, w: 0.15, h: 0.24 },
          { u: 0.72, w: 0.16, h: 0.28 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createNorthernMistRidgeTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 36, 2);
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
      phase: i * 2.05,
    });
  }

  /* ==========================================================================
   * 5. 远岭哨塔剪影 + 哨塔暖火星点 + 远景风雪流风纱（全 GLSL，零每帧 GC）
   * ========================================================================== */
  const watchtowers = createDistantWatchtowerSilhouettes(THREE, tracker);
  group.add(watchtowers.group);

  const watchBeacons = createDistantWatchtowerBeacons(THREE, tracker, rng);
  group.add(watchBeacons.points);

  const spindrift = createDistantSpindriftVeil(THREE, tracker, rng);
  group.add(spindrift.points);

  /* ==========================================================================
   * 6. 动态实时更新循环 update(dt, elapsed, env)（零堆内存分配）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -18.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 18.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（热循环零 GC）
  const cDayBackdrop = new THREE.Color(0xf4f9ff);
  const cDuskBackdrop = new THREE.Color(0xffe5d0);
  const cNightBackdrop = new THREE.Color(0x4b6ca8);
  const cFogDay = new THREE.Color(0xdbe9fa);
  const cFogDusk = new THREE.Color(0xc89a9e);
  const cFogNight = new THREE.Color(0x223863);
  const cFlash = new THREE.Color(0xe0f2fe);

  const cCloudDay = new THREE.Color(0xf2f8ff);
  const cCloudDusk = new THREE.Color(0xdccae8);
  const cCloudNight = new THREE.Color(0x4d6ca4);
  const cCloudGlowDay = new THREE.Color(0xfff1dc);
  const cCloudGlowDusk = new THREE.Color(0xffbe88);
  const cCloudGlowNight = new THREE.Color(0x82b0ee);

  const cTowerDay = new THREE.Color(0x5c7aa8);
  const cTowerDusk = new THREE.Color(0x4d507c);
  const cTowerNight = new THREE.Color(0x1b2d56);

  const cDriftDay = new THREE.Color(0xe6f3ff);
  const cDriftDusk = new THREE.Color(0xffdec4);
  const cDriftNight = new THREE.Color(0x9bc4f5);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, typeof e.windStrength === 'number' ? e.windStrength : 0.38);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    // 相机水平视差平滑同步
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

    // 1. 全景雪山弧幕昼夜/风雪/雾色融合
    backdropPivot.position.x = smoothCamX * 0.26;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.70);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.84);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.82);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.88);

      const hazeMix = Math.min(0.46, fog * 0.36 + rain * 0.12);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.45);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.66 + sun * 0.12;
      const duskLit = 0.60;
      const nightLit = 0.32;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.14);
      backdrop.material.emissiveIntensity = Math.min(1.28, emit + lightning * 0.42);
    }

    // 2. 慢移雪原云带更新
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.85);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.55);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.85);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.82);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.72 + wind * 1.55)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.26 + dusk * 0.52 + (1 - night) * 0.10;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.74,
        cb.baseOpacity * (0.86 + fog * 0.34 + rain * 0.20) * (1 - night * 0.24) + lightning * 0.18
      );
      cb.mesh.position.x = smoothCamX * (0.22 - i * 0.04);
    }

    // 3. 三层北境雪山寒雾同心弧带更新
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.86);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.90);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.38);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.36 + mr.phase);
      mr.mat.opacity = Math.min(0.64, mr.baseOpacity * (0.86 + fog * 0.72 + rain * 0.24) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.15 + mr.phase) * 0.48;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.21 + mr.phase) * 0.08;
    }

    // 4. 远岭哨塔剪影与暖火微光星点更新
    tmpColA.copy(cTowerDay);
    if (dusk > 0.01) tmpColA.lerp(cTowerDusk, dusk * 0.84);
    if (night > 0.01) tmpColA.lerp(cTowerNight, night * 0.90);
    watchtowers.material.color.copy(tmpColA);
    watchtowers.material.opacity = THREE.MathUtils.clamp(0.36 - fog * 0.14 + night * 0.12, 0.14, 0.54);

    watchBeacons.material.uniforms.uTime.value = elapsed;
    const beaconGlow = (0.28 + dusk * 0.68 + night * 1.02) * (1.0 - fog * 0.38);
    watchBeacons.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(beaconGlow, 0.18, 1.38);

    // 5. 远景风雪流风纱更新
    tmpColA.copy(cDriftDay);
    if (dusk > 0.01) tmpColA.lerp(cDriftDusk, dusk * 0.72);
    if (night > 0.01) tmpColA.lerp(cDriftNight, night * 0.82);
    spindrift.material.uniforms.uTime.value = elapsed;
    spindrift.material.uniforms.uWind.value = wind;
    spindrift.material.uniforms.uColor.value.copy(tmpColA);
    spindrift.material.uniforms.uOpacity.value = THREE.MathUtils.clamp(
      (0.22 + wind * 0.26 + rain * 0.18 + fog * 0.12) * (1.0 - night * 0.18),
      0.14,
      0.62
    );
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
