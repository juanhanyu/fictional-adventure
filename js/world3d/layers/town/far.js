/**
 * js/world3d/layers/town/far.js
 * 利维莫尔镇 · 哥特滨水主街（town）— 远景增强层
 *
 * 规范约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载 GPT 高清手绘全景远景 assets/world3d/backdrops/town_far.webp（同心弧幕精确对齐运河水岸与哥特大教堂/雪峰天际线）
 *   - 可逆掩隐原场景 z <= -25 处无贴图纯平蓝灰 ExtrudeGeometry 山墙（z=-28.6/-31.8, width=92/104）及旧版低模圆锥远山（绝不触碰风车、剪影屋、中景建筑、运河、出口与交互，dispose 100% 还原）
 *   - 3 层低对比冰蓝/暮紫柔雾山脊 + 暮光低空水岸金霞柔雾带 + 远处哥特尖顶与暖窗微闪烁星点
 *   - 高空缓行微光云带 + 远空缓翔剪影海鸥/候鸟 InstancedMesh + 远岸运河倒影光带
 *   - 晨/昼/昏/夜/雨/闪电全气候精细色彩与通透度过渡（热循环零 GC）
 *   - 全部新建几何/材质/纹理交由 H.createTracker() 统一释放，绝不误销毁共享 worldTex 纹理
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
 * 绘制低对比冰蓝 / 暮紫大气纵深山脊与谷雾贴图（柔和羽化上下与左右边缘）
 */
function createMistRidgeTex(THREE, tracker, {
  seed = 101,
  peaks = [],
  baseYRatio = 0.62,
  ridgeAmp = 0.28,
  ridgeColor = '#5d74a8',
  mistColor = '#b9d4f5',
  rimColor = '#dcecff',
  mistOpacity = 0.72,
  gothicSpireHints = false,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 计算连续起伏山脊轮廓 y(x)
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + seed * 0.37) * 0.24 +
      Math.sin(u * Math.PI * 7.0 + seed * 1.13) * 0.14 +
      Math.cos(u * Math.PI * 13.0 + seed * 2.07) * 0.06;

    // 叠加具象峰峦与城廓谷口（中央偏左略微让出礼拜堂/城堡主峰视线）
    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.8);
    }

    const y = h * (baseYRatio - Math.max(-0.18, Math.min(0.45, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.14, Math.min(h * 0.84, y));
  }

  // 1. 柔和山体剪影渐变（上部略带山岚，下部过渡入谷雾）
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
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.48, ridgeColor);
  bodyGrad.addColorStop(0.84, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(185, 212, 245, 0.0)');
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 山脊微光天际轮廓边（模拟冰雪/暮光空气散射边缘光）
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.34;
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // 3. 可选远处低对比哥特尖顶与石拱桥剪影暗示（融入山岚不喧宾夺主）
  if (gothicSpireHints) {
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.56;
    const spireSites = [0.16, 0.27, 0.34, 0.62, 0.71, 0.84];
    for (let i = 0; i < spireSites.length; i++) {
      const sx = Math.floor(spireSites[i] * w);
      const base = ridgeYs[Math.min(w - 1, sx)] + 6;
      const sh = 20 + (i % 3) * 11;
      const sw = 7 + (i % 2) * 4;
      ctx.beginPath();
      ctx.moveTo(sx - sw, base + 14);
      ctx.lineTo(sx - sw * 0.75, base - sh * 0.45);
      ctx.lineTo(sx, base - sh);
      ctx.lineTo(sx + sw * 0.75, base - sh * 0.45);
      ctx.lineTo(sx + sw, base + 14);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. 绵软飘散的谷底柔雾带（多层横向椭圆软云）
  for (let i = 0; i < 28; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.32);
    const rx = 70 + rng() * 145;
    const ry = 18 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(185, 212, 245, 0.0)');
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

  // 5. 四周柔边遮罩（destination-in 确保绝无生硬矩形边）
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
 * 绘制无缝水平循环的高空手绘微光云带贴图
 * R 通道编码云体主密度，G 通道编码暖光受光底缘，A 通道编码整体柔和透明度
 */
function createSeamlessCloudBandTex(THREE, tracker, seed = 407) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 绘制无缝环绕云团（超出 0..w 边缘自动对称绘制一份以保证 RepeatWrapping 零接缝）
  const puffs = [];
  const clusterCount = 11;
  for (let cl = 0; cl < clusterCount; cl++) {
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 58;
    const baseCy = h * (0.36 + rng() * 0.34);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 125) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 42,
        rx: 42 + rng() * 78,
        ry: 16 + rng() * 26,
        alpha: 0.16 + rng() * 0.24,
        warm: 0.35 + rng() * 0.65,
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
      gTop.addColorStop(0.0, `rgba(255, 248, 240, ${(p.alpha * 1.05).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(218, 232, 255, ${(p.alpha * 0.58).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(218, 232, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云腹日落暖金镶边层
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.32);
      ctx.scale(1, (p.ry * 0.68) / (p.rx * 0.92));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.92);
      gRim.addColorStop(0.0, `rgba(255, 224, 182, ${(p.alpha * p.warm * 0.72).toFixed(3)})`);
      gRim.addColorStop(0.6, `rgba(232, 186, 178, ${(p.alpha * p.warm * 0.32).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(232, 186, 178, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边遮罩（左右保持无缝循环，水平淡出交由着色器 UV 控制）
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
 * 构建远处哥特尖顶与暖光窗火微闪烁星点层（GLSL Shader Points）
 */
function createDistantWindowStars(THREE, tracker, rng) {
  // 建筑群集群锚点：精确匹配 town_far.webp（y=2.2, height=34 → y∈[-14.8,+19.2]）左侧大教堂高塔、中部阶梯高架城廓、右侧坡地尖顶与风车哨塔
  const clusters = [
    // 左远方哥特大教堂与露台城廓（从北岸礼拜堂与西商铺上方壮阔透出）
    { cx: -27.5, cy: 5.8, cz: -31.2, sx: 6.8, sy: 2.8, sz: 2.2, count: 24, warmBias: 0.9 },
    { cx: -16.8, cy: 8.2, cz: -32.2, sx: 6.2, sy: 3.2, sz: 1.8, count: 28, warmBias: 0.85 },
    { cx: -11.8, cy: 10.6, cz: -33.0, sx: 4.2, sy: 2.4, sz: 1.4, count: 14, warmBias: 0.82 },
    // 中远方阶梯镇廓与拱桥高架（两侧与山墙外侧延展）
    { cx: -5.2, cy: 4.6, cz: -29.6, sx: 6.8, sy: 2.2, sz: 2.0, count: 20, warmBias: 0.88 },
    { cx: 6.4, cy: 5.0, cz: -30.2, sx: 7.2, sy: 2.4, sz: 2.0, count: 22, warmBias: 0.86 },
    // 右远方丘陵尖顶镇与雪坡风车哨塔
    { cx: 17.4, cy: 5.6, cz: -31.0, sx: 6.4, sy: 2.4, sz: 2.0, count: 22, warmBias: 0.9 },
    { cx: 28.6, cy: 6.6, cz: -29.4, sx: 6.2, sy: 2.8, sz: 2.2, count: 20, warmBias: 0.84 },
    { cx: 34.0, cy: 8.8, cz: -30.6, sx: 4.8, sy: 2.2, sz: 1.6, count: 12, warmBias: 0.88 },
    // 近远岸河畔灯火（与既有剪影屋顶/水岸衔接，z: -24.6 ~ -26.8）
    { cx: -18.5, cy: 2.4, cz: -25.2, sx: 8.8, sy: 1.2, sz: 1.2, count: 14, warmBias: 0.92 },
    { cx: 18.2, cy: 2.5, cz: -25.4, sx: 9.2, sy: 1.3, sz: 1.2, count: 14, warmBias: 0.92 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const warmGold = new THREE.Color(0xffd782);
  const warmAmber = new THREE.Color(0xffb454);
  const softIvory = new THREE.Color(0xfff1cc);
  const arcaneIce = new THREE.Color(0x9ee2ff);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
    const cl = clusters[cIdx];
    for (let k = 0; k < cl.count; k++) {
      // 模拟真实窗格/尖顶灯阵的微妙成排聚散
      const rx = (rng() - 0.5) * 2.0 * cl.sx;
      const ry = (rng() - 0.5) * 2.0 * cl.sy;
      const rz = (rng() - 0.5) * 2.0 * cl.sz;

      positions[idx * 3] = cl.cx + rx;
      positions[idx * 3 + 1] = Math.max(0.75, cl.cy + ry);
      positions[idx * 3 + 2] = cl.cz + rz;

      const pick = rng();
      if (pick > cl.warmBias) {
        tmpCol.copy(arcaneIce);
      } else if (pick < 0.34) {
        tmpCol.copy(warmAmber);
      } else if (pick < 0.72) {
        tmpCol.copy(warmGold);
      } else {
        tmpCol.copy(softIvory);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.5 + rng() * 9.5;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 1.1 + rng() * 2.4;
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
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        float waveA = sin(uTime * aSpeed + aPhase);
        float waveB = sin(uTime * (aSpeed * 0.47) + aPhase * 1.7);
        vTwinkle = 0.62 + 0.28 * waveA + 0.14 * waveB;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(12.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (44.0 / dist) * (0.9 + 0.16 * vTwinkle), 2.0, 26.0);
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
        // 温暖窗心 + 十字微星芒晕染
        float core = exp(-d * d * 28.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.42;
        float crossFlare = (exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 6.5) +
                            exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 6.5)) * 0.28;
        float alpha = clamp((core + halo + crossFlare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), core * 0.55);
        gl_FragColor = vec4(col * (0.95 + core * 0.4), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 构建远处哥特尖顶低对比大气轮廓点缀（实例化单批绘制，轻盈融合雾岚）
 */
function createDistantSpireAccents(THREE, tracker) {
  const spireSpecs = [
    { x: -32.2, y: 3.6, z: -29.8, r: 1.12, h: 7.0 },
    { x: -24.6, y: 4.2, z: -31.2, r: 0.98, h: 8.2 },
    { x: -13.2, y: 4.6, z: -31.8, r: 1.20, h: 9.4 },
    { x: -9.8,  y: 3.8, z: -30.2, r: 0.82, h: 6.4 },
    { x: 10.8,  y: 4.2, z: -30.8, r: 1.08, h: 8.4 },
    { x: 18.4,  y: 3.9, z: -29.6, r: 0.94, h: 7.2 },
    { x: 31.6,  y: 3.8, z: -28.8, r: 1.04, h: 7.6 },
  ];

  const spireGeo = tracker.geo(new THREE.ConeGeometry(1.0, 1.0, 4));
  spireGeo.translate(0, 0.5, 0);
  const spireMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x455886,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    fog: false,
  }));

  const inst = new THREE.InstancedMesh(spireGeo, spireMat, spireSpecs.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < spireSpecs.length; i++) {
    const s = spireSpecs[i];
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, Math.PI * 0.25, 0);
    dummy.scale.set(s.r, s.h, s.r);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  return { mesh: inst, material: spireMat };
}

/**
 * 构建远岸运河延伸水面与城市灯火/天光倒影波光带（GLSL Shader）
 * 位于 y = -0.52, z: -12.3 ~ -34.3，与主运河(z=-12.6, y=-0.52)重叠 0.3m 彻底闭合原 2.6m 运河断档
 */
function createFarCanalReflectionBand(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(88, 22.0, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.4 },
      uWarmStrength: { value: 0.78 },
      uWaterDeep: { value: new THREE.Color(0x10274b) },
      uSkyReflect: { value: new THREE.Color(0x6394d8) },
      uWarmGlow: { value: new THREE.Color(0xffca72) },
      uIceGlow: { value: new THREE.Color(0x9be2ff) },
      uOpacity: { value: 0.86 },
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
      uniform float uWarmStrength;
      uniform vec3 uWaterDeep;
      uniform vec3 uSkyReflect;
      uniform vec3 uWarmGlow;
      uniform vec3 uIceGlow;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(float n) { return fract(sin(n) * 43758.5453123); }

      void main() {
        // vUv.y: 0 = 远岸(z=-34.3), 1 = 近岸接缝(z=-12.3)，仅在最后 6% 与主运河重叠处平滑羽化
        float distFade = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        float sideFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

        float spd = 0.65 + uWind * 1.15;
        float rippleA = sin(vWorldPos.z * 2.8 + uTime * (1.8 * spd) + sin(vWorldPos.x * 0.45) * 1.4);
        float rippleB = cos(vWorldPos.z * 5.1 - uTime * (2.5 * spd) + vWorldPos.x * 0.85);
        float wave = 0.5 + 0.3 * rippleA + 0.2 * rippleB;

        // 沿远岸分布的多条暖金城堡/灯火倒影柱（随水波横向微摇）
        float wx = vWorldPos.x + rippleA * 0.32;
        float colRefl = 0.0;
        colRefl += exp(-pow((wx + 19.5) * 0.24, 2.0)) * 0.85;
        colRefl += exp(-pow((wx + 9.2)  * 0.30, 2.0)) * 1.00;
        colRefl += exp(-pow((wx - 0.5)  * 0.22, 2.0)) * 0.72;
        colRefl += exp(-pow((wx - 9.8)  * 0.28, 2.0)) * 1.05;
        colRefl += exp(-pow((wx - 19.6) * 0.24, 2.0)) * 0.90;

        float shimmerLine = smoothstep(0.54, 0.95, wave) * colRefl;
        float farHorizonBand = exp(-pow((vUv.y - 0.38) * 3.6, 2.0));
        float iceGlint = smoothstep(0.68, 0.98, 0.5 + 0.5 * sin(vWorldPos.x * 1.6 + vWorldPos.z * 3.4 - uTime * 2.2)) * farHorizonBand;

        vec3 col = mix(uWaterDeep, uSkyReflect, 0.26 + 0.34 * (1.0 - vUv.y));
        col += uWarmGlow * (shimmerLine * 0.95 + farHorizonBand * colRefl * 0.22) * uWarmStrength;
        col += uIceGlow * iceGlint * (0.28 + (1.0 - uWarmStrength) * 0.32);

        float alpha = distFade * sideFade * clamp(uOpacity * (0.64 + shimmerLine * 0.34 + farHorizonBand * 0.14), 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -0.52, -23.3);
  return { mesh, material: mat };
}

/**
 * 构建暮光低空水平水岸金霞柔雾带（纯程序 GLSL 同心弧幕，低对比柔化弧幕与运河衔接）
 */
function createHorizonGoldenHazeBand(THREE, tracker, arcCenterZ) {
  const zPos = -31.8;
  const geo = createConcentricArcGeo(THREE, tracker, 104, 9.2, arcCenterZ - zPos, 36, 2);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.35 },
      uBaseColor: { value: new THREE.Color(0xc8d8f0) },
      uGlowColor: { value: new THREE.Color(0xffc996) },
      uGlowMix: { value: 0.58 },
      uOpacity: { value: 0.34 },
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
      uniform float uWind;
      uniform vec3 uBaseColor;
      uniform vec3 uGlowColor;
      uniform float uGlowMix;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        float spd = 0.018 + uWind * 0.025;
        float xA = vUv.x * 9.5 + uTime * spd * 3.2;
        float xB = vUv.x * 18.0 - uTime * spd * 2.1;
        float wisp = 0.54
          + 0.24 * sin(xA + sin(vUv.y * 5.2) * 1.1)
          + 0.14 * cos(xB + vUv.y * 8.4)
          + 0.08 * sin(vUv.x * 29.0 + uTime * 0.25);

        // 柔和低空水平霞雾带（重心压在 vUv.y ≈ 0.36，上下彻底羽化零硬边）
        float vertBand = exp(-pow((vUv.y - 0.38) * 3.15, 2.0));
        float topCut = smoothstep(1.0, 0.72, vUv.y);
        float botCut = smoothstep(0.0, 0.16, vUv.y);
        float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);

        // 左侧西霞偏暖、右侧雪峰偏冷的自然暮光色温梯度
        float warmHorizon = (0.62 + 0.38 * (1.0 - vUv.x)) * exp(-pow((vUv.y - 0.44) * 3.6, 2.0));
        vec3 col = mix(uBaseColor, uGlowColor, clamp(warmHorizon * uGlowMix, 0.0, 0.92));

        float alpha = vertBand * topCut * botCut * sideFade * clamp(wisp, 0.32, 1.0) * uOpacity;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 2.05, zPos);
  return { mesh, material: mat, baseY: 2.05 };
}

/**
 * 构建远空缓翔剪影海鸥 / 候鸟（单 Draw Call InstancedMesh + 拟真间歇轻拍滑翔 Shader，零 GC）
 */
function createDistantGlidingBirds(THREE, tracker, rng) {
  const count = 14;

  // 优雅极简双段折翼海鸥剪影网格（左右对称，机身微尖，aWingSpan 控制柔性弯曲振翅）
  const verts = new Float32Array([
    // 机身菱片（前喙 -> 左肩 -> 右肩，尾羽）
    0.0,   0.0,  0.22,   -0.06, 0.01, -0.02,    0.06, 0.01, -0.02,
    -0.06, 0.01, -0.02,   0.0,  0.0,  -0.28,    0.06, 0.01, -0.02,
    // 左内翼
    -0.05, 0.01,  0.08,  -0.46, 0.06,  0.02,   -0.05, 0.01, -0.07,
    -0.46, 0.06,  0.02,  -0.44, 0.05, -0.09,   -0.05, 0.01, -0.07,
    // 左外翼尖（微微后掠）
    -0.46, 0.06,  0.02,  -0.96, 0.02, -0.14,   -0.44, 0.05, -0.09,
    // 右内翼
    0.05,  0.01,  0.08,   0.05, 0.01, -0.07,    0.46, 0.06,  0.02,
    0.46,  0.06,  0.02,   0.05, 0.01, -0.07,    0.44, 0.05, -0.09,
    // 右外翼尖
    0.46,  0.06,  0.02,   0.44, 0.05, -0.09,    0.96, 0.02, -0.14,
  ]);
  const wingSpans = new Float32Array(verts.length / 3);
  for (let i = 0; i < wingSpans.length; i++) {
    wingSpans[i] = Math.min(1.0, Math.abs(verts[i * 3]) / 0.96);
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setAttribute('aWingSpan', new THREE.BufferAttribute(wingSpans, 1));

  const birdPhases = new Float32Array(count);
  const flapSpeeds = new Float32Array(count);
  const birds = [];
  for (let i = 0; i < count; i++) {
    const dir = i % 3 === 0 ? -1 : 1;
    const lane = i / count;
    birdPhases[i] = rng() * Math.PI * 2;
    flapSpeeds[i] = 4.2 + rng() * 1.9;
    birds.push({
      dir,
      baseX: (rng() - 0.5) * 68,
      baseY: 11.2 + lane * 8.2 + (rng() - 0.5) * 1.6,
      baseZ: -25.8 - rng() * 9.8,
      speed: (1.15 + rng() * 1.1) * dir,
      ampY: 0.45 + rng() * 0.75,
      ampZ: 1.1 + rng() * 1.8,
      phase: rng() * Math.PI * 2,
      scale: 0.34 + rng() * 0.24,
      wrapHalfX: 39,
    });
  }
  geo.setAttribute('aBirdPhase', new THREE.InstancedBufferAttribute(birdPhases, 1));
  geo.setAttribute('aFlapSpeed', new THREE.InstancedBufferAttribute(flapSpeeds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x3a476a) },
      uRimColor: { value: new THREE.Color(0xffcfa0) },
      uRimMix: { value: 0.32 },
      uOpacity: { value: 0.52 },
    },
    vertexShader: /* glsl */ `
      attribute float aWingSpan;
      attribute float aBirdPhase;
      attribute float aFlapSpeed;
      uniform float uTime;
      varying float vSpan;
      void main() {
        vSpan = aWingSpan;
        vec3 p = position;
        // 缓翔为主、间歇轻拍 2-3 下翅膀的自然海鸥节奏
        float glideWave = sin(uTime * 0.44 + aBirdPhase * 1.6);
        float activeFlap = smoothstep(-0.1, 0.72, glideWave);
        float stroke = sin(uTime * aFlapSpeed + aBirdPhase);
        float bend = aWingSpan * aWingSpan;
        p.y += bend * (stroke * 0.28 * (0.22 + 0.78 * activeFlap) + 0.08 * (1.0 - activeFlap));
        vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uRimColor;
      uniform float uRimMix;
      uniform float uOpacity;
      varying float vSpan;
      void main() {
        vec3 col = mix(uColor, uRimColor, vSpan * uRimMix);
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  }));

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();

  function updateBirds(elapsed, wind, stormDip, camOffsetX) {
    mat.uniforms.uTime.value = elapsed;
    const windBoost = 0.82 + wind * 0.55;
    for (let i = 0; i < count; i++) {
      const b = birds[i];
      const span = b.wrapHalfX * 2;
      let x = b.baseX + elapsed * b.speed * windBoost;
      x = (((x + b.wrapHalfX) % span) + span) % span - b.wrapHalfX;
      const y = b.baseY - stormDip + Math.sin(elapsed * 0.52 + b.phase) * b.ampY;
      const z = b.baseZ + Math.cos(elapsed * 0.36 + b.phase) * b.ampZ;

      dummy.position.set(x + camOffsetX, y, z);
      const yaw = b.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      const bank = Math.sin(elapsed * 0.52 + b.phase) * 0.16 * b.dir;
      const pitch = Math.cos(elapsed * 0.52 + b.phase) * 0.08;
      dummy.rotation.set(pitch, yaw + Math.sin(elapsed * 0.36 + b.phase) * 0.14, bank);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  // 初始化矩阵以防首帧原点闪烁
  updateBirds(0, 0.35, 0, 0);

  return { mesh, material: mat, updateBirds };
}

/**
 * 利维莫尔镇远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
export function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'town_far_layer';

  const rng = makeSeededRng(20260417);

  /* ==========================================================================
   * 1. 可逆掩隐原场景远山挡板（dispose() 100% 还原原可见性）：
   *    - 兼容旧版 z <= -32 低模圆锥远山（ConeGeometry, radius >= 12）
   *    - 精准命中 z <= -25 的无贴图纯平蓝灰远山山脊墙（town.js addSmoothMountainRidge:
   *      ExtrudeGeometry @ z=-28.6 width=92 & z=-31.8 width=104），绝不误伤风车 Group、
   *      剪影屋 Group(z=-22..-24.5, w<6)、运河河床(z=-14)及任何北岸教堂/钟楼/商铺/枫树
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
    if (worldZ > -21.5) return false;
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
        const isLegacyFarCone =
          obj.geometry &&
          obj.geometry.type === 'ConeGeometry' &&
          worldZ <= -32 &&
          obj.geometry.parameters &&
          obj.geometry.parameters.radius >= 12;
        if (isLegacyFarCone || isFarPureColorRidgeWall(obj, worldZ)) {
          maskedFarCones.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        }
      } else if (obj.isGroup && obj.name !== 'town_far_layer') {
        const groupWorldZ = parentZ + (obj.position ? obj.position.z : 0);
        // 同步可逆隐藏 z <= -21.5 的漏网低模剪影屋群（town.js silhouetteHouses: z=-22.0..-24.5），避免生硬剪影块切穿远景弧幕与河道！
        if (groupWorldZ <= -21.5) {
          maskedFarCones.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        } else if (depth < 2 && Math.abs(obj.position.x) < 0.01 && Math.abs(obj.position.y) < 0.01 && Math.abs(obj.position.z) < 0.01) {
          scanAndMaskFarBlockers(obj, groupWorldZ, depth + 1);
        }
      }
    }
  }
  if (built && built.group) {
    scanAndMaskFarBlockers(built.group, 0, 0);
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景远景弧幕（town_far.webp）
   *    基准：z = -40.8, curveRadius = 63（共享同心弧心 Z_center = +22.2）
   *    y = 2.2, width = 114, height = 34 → 竖直覆盖 y ∈ [-14.8, +19.2]：
   *      - 底部深埋 y = -14.8，远低于运河水岸(y = -0.52 / -0.95, v ≈ 0.41..0.42)，主/远镜头均零缝断层；
   *      - 远景哥特大教堂立面(v ≈ 0.60..0.82)、左侧晚霞落日(v ≈ 0.76)、阿尔卑斯雪峰群(v ≈ 0.60..0.84)
   *        与雪坡风车群在 hero 主镜头(y_top = +12.77m, v = 0.811) 完整壮阔呈现且零提前裁切；
   *      - 顶缘 18% 柔雾渐隐自 y = +13.08m 起平滑融入天空穹顶，教堂高尖塔(v ≈ 0.96, y = +17.8m) 在 far 镜头耸立云端。
   * ========================================================================== */
  const ARC_CENTER_Z = 22.2;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 4.2, -40.8);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/town_far.webp',
    fallbackType: 'town',
    width: 122,
    height: 39,
    curveRadius: ARC_CENTER_Z - (-40.8),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.72,
    parallax: 0.12,
    segsX: 44,
    segsY: 8,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 高空缓行微光云带（2 层同心弧幕 GLSL，水平无缝漫游，昼夜/风力/闪电联动）
   * ========================================================================== */
  const cloudTexA = createSeamlessCloudBandTex(THREE, tracker, 407);
  const cloudTexB = createSeamlessCloudBandTex(THREE, tracker, 919);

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
        uTint: { value: new THREE.Color(0xf6f9ff) },
        uGlowTint: { value: new THREE.Color(0xffd7b0) },
        uGlowMix: { value: 0.45 },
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
      zPos: -37.2,
      yPos: 19.6,
      width: 108,
      height: 11.6,
      tex: cloudTexA,
      repeatX: 1.55,
      speed: 0.0055,
      baseOpacity: 0.36,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -35.6,
      yPos: 15.2,
      width: 104,
      height: 8.8,
      tex: cloudTexB,
      repeatX: 1.85,
      speed: 0.0085,
      baseOpacity: 0.28,
    }));
  }

  /* ==========================================================================
   * 4. 多层次低对比冰蓝 / 暮紫柔雾山脊（z: -33.6 / -29.8 / -25.8 同心弧幕）
   *    保持克制通透度，烘托远景空气透视而不遮蔽手绘大教堂与阿尔卑斯雪峰主体
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -33.6,
      yPos: 3.4,
      width: 100,
      height: 10.6,
      baseOpacity: 0.20,
      parallaxFactor: 0.24,
      dayHex: 0xc2daf8,
      dawnHex: 0xebd2d8,
      duskHex: 0xa293c4,
      nightHex: 0x354d82,
      texOpts: {
        seed: 311,
        baseYRatio: 0.58,
        ridgeAmp: 0.30,
        ridgeColor: '#6984b8',
        mistColor: '#c8defa',
        rimColor: '#eaf4ff',
        mistOpacity: 0.64,
        gothicSpireHints: false,
        peaks: [
          { u: 0.14, w: 0.12, h: 0.65 },
          { u: 0.46, w: 0.14, h: 0.35 },
          { u: 0.72, w: 0.13, h: 0.72 },
          { u: 0.89, w: 0.11, h: 0.56 },
        ],
      },
    },
    {
      zPos: -29.8,
      yPos: 2.2,
      width: 95,
      height: 8.4,
      baseOpacity: 0.18,
      parallaxFactor: 0.16,
      dayHex: 0x9ec0ea,
      dawnHex: 0xd9bfd4,
      duskHex: 0x7f75ab,
      nightHex: 0x293d6c,
      texOpts: {
        seed: 577,
        baseYRatio: 0.60,
        ridgeAmp: 0.26,
        ridgeColor: '#4c5f94',
        mistColor: '#a6c4ec',
        rimColor: '#d9e6ff',
        mistOpacity: 0.68,
        gothicSpireHints: true,
        peaks: [
          { u: 0.20, w: 0.13, h: 0.52 },
          { u: 0.58, w: 0.12, h: 0.42 },
          { u: 0.82, w: 0.12, h: 0.58 },
        ],
      },
    },
    {
      zPos: -25.8,
      yPos: 1.2,
      width: 88,
      height: 6.2,
      baseOpacity: 0.17,
      parallaxFactor: 0.09,
      dayHex: 0xd4e6fa,
      dawnHex: 0xecd8dc,
      duskHex: 0x9e8eb8,
      nightHex: 0x233864,
      texOpts: {
        seed: 823,
        baseYRatio: 0.66,
        ridgeAmp: 0.18,
        ridgeColor: '#5f76a8',
        mistColor: '#cbe1fb',
        rimColor: '#e8f3ff',
        mistOpacity: 0.76,
        gothicSpireHints: false,
        peaks: [
          { u: 0.12, w: 0.15, h: 0.35 },
          { u: 0.42, w: 0.16, h: 0.22 },
          { u: 0.76, w: 0.14, h: 0.34 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createMistRidgeTex(THREE, tracker, rc.texOpts);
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
      dawnCol: new THREE.Color(rc.dawnHex),
      duskCol: new THREE.Color(rc.duskHex),
      nightCol: new THREE.Color(rc.nightHex),
      phase: i * 1.9,
    });
  }

  /* ==========================================================================
   * 4B. 暮光低空水平水岸金霞柔雾带 & 远空缓翔剪影海鸥/候鸟
   * ========================================================================== */
  const goldenHazeBand = createHorizonGoldenHazeBand(THREE, tracker, ARC_CENTER_Z);
  group.add(goldenHazeBand.mesh);

  const glidingBirds = createDistantGlidingBirds(THREE, tracker, rng);
  group.add(glidingBirds.mesh);

  /* ==========================================================================
   * 5. 远处哥特尖顶低对比剪影 & 暖窗微闪烁星点（z: -24.6 ~ -33.2）
   * ========================================================================== */
  const distantSpires = createDistantSpireAccents(THREE, tracker);
  group.add(distantSpires.mesh);

  const windowStars = createDistantWindowStars(THREE, tracker, rng);
  group.add(windowStars.points);

  /* ==========================================================================
   * 6. 远岸运河延伸水面与倒影光带（y = -0.52, z: -12.3 ~ -34.3，无缝闭合 2.6m 运河断档）
   * ========================================================================== */
  const farCanal = createFarCanalReflectionBand(THREE, tracker);
  group.add(farCanal.mesh);

  /* ==========================================================================
   * 7. 动态实时更新循环 update(dt, elapsed, env)
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -18.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 18.5;
  let smoothCamX = 0;
  let hasInitCam = false;
  let smoothDawn = 0;

  // 预分配复用色值（热循环零 GC 分配，完整覆盖晨/昼/昏/夜/雨/雷电）
  const cDayBackdrop = new THREE.Color(0xf6faff);
  const cDawnBackdrop = new THREE.Color(0xfff1e8);
  const cDuskBackdrop = new THREE.Color(0xffead8);
  const cNightBackdrop = new THREE.Color(0x4e6ea8);
  const cFogDay = new THREE.Color(0xdce8f8);
  const cFogDawn = new THREE.Color(0xeedde6);
  const cFogDusk = new THREE.Color(0xc5928e);
  const cFogNight = new THREE.Color(0x21355e);
  const cRainDamp = new THREE.Color(0x889db8);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudDay = new THREE.Color(0xf4f9ff);
  const cCloudDawn = new THREE.Color(0xf8e7eb);
  const cCloudDusk = new THREE.Color(0xd8cbe8);
  const cCloudNight = new THREE.Color(0x4d6ca4);
  const cCloudGlowDay = new THREE.Color(0xfff4e0);
  const cCloudGlowDawn = new THREE.Color(0xffd2be);
  const cCloudGlowDusk = new THREE.Color(0xffbe82);
  const cCloudGlowNight = new THREE.Color(0x7ca6e8);

  const cSpireDay = new THREE.Color(0x6d87b8);
  const cSpireDawn = new THREE.Color(0x7b78a4);
  const cSpireDusk = new THREE.Color(0x494f82);
  const cSpireNight = new THREE.Color(0x1b2b54);

  const cWaterDeepDay = new THREE.Color(0x113262);
  const cWaterDeepDawn = new THREE.Color(0x132b56);
  const cWaterDeepDusk = new THREE.Color(0x091a36);
  const cWaterDeepNight = new THREE.Color(0x061024);
  const cSkyReflDay = new THREE.Color(0x6ba2dc);
  const cSkyReflDawn = new THREE.Color(0xb896a8);
  const cSkyReflDusk = new THREE.Color(0x526b98);
  const cSkyReflNight = new THREE.Color(0x1e3664);

  const cHazeBaseDay = new THREE.Color(0xcde2fa);
  const cHazeBaseDawn = new THREE.Color(0xe6dae8);
  const cHazeBaseDusk = new THREE.Color(0x8ea4cf);
  const cHazeBaseNight = new THREE.Color(0x243b6b);
  const cHazeGlowDay = new THREE.Color(0xf4f8ff);
  const cHazeGlowDawn = new THREE.Color(0xf6d8c8);
  const cHazeGlowDusk = new THREE.Color(0xf0d2bc);
  const cHazeGlowNight = new THREE.Color(0x6e98d6);

  const cBirdDay = new THREE.Color(0x526588);
  const cBirdDawn = new THREE.Color(0x5b5878);
  const cBirdDusk = new THREE.Color(0x3a3f66);
  const cBirdNight = new THREE.Color(0x203158);
  const cBirdRimDay = new THREE.Color(0xeaf3ff);
  const cBirdRimDawn = new THREE.Color(0xffd7be);
  const cBirdRimDusk = new THREE.Color(0xffc992);
  const cBirdRimNight = new THREE.Color(0x88b4ef);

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
    const targetDawn = typeof e.dawnFactor === 'number'
      ? THREE.MathUtils.clamp(e.dawnFactor, 0, 1)
      : (e.timeKey === 'dawn' ? 1 : 0);
    if (!hasInitCam || !safeDt) {
      smoothDawn = targetDawn;
    } else {
      smoothDawn += (targetDawn - smoothDawn) * (1 - Math.exp(-safeDt * 3.8));
    }
    const dawn = smoothDawn * (1 - Math.min(1, dusk + night));

    // 同步相机横移，驱动全景弧幕与多层次雾脊的细腻深度视差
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

    // 1. 全景弧幕更新与晨/昼/昏/夜/雨雾/雷电色彩融合
    backdropPivot.position.x = smoothCamX * 0.28;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dawn > 0.01) tmpColA.lerp(cDawnBackdrop, dawn * 0.78);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.74);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.85);

      tmpColB.copy(cFogDay);
      if (dawn > 0.01) tmpColB.lerp(cFogDawn, dawn * 0.78);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.85);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.90);
      if (rain > 0.05) tmpColB.lerp(cRainDamp, rain * 0.26);

      const hazeMix = Math.min(0.24, fog * 0.22 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.48);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.72 + sun * 0.10 - dawn * 0.04;
      const duskLit = 0.72;
      const nightLit = 0.36;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.12 - rain * 0.06);
      backdrop.material.emissiveIntensity = emit + lightning * 0.52;
    }

    // 2. 高空缓行微光云带更新
    tmpColA.copy(cCloudDay);
    if (dawn > 0.01) tmpColA.lerp(cCloudDawn, dawn * 0.76);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.86);
    if (rain > 0.05) tmpColA.lerp(cRainDamp, rain * 0.28);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.58);

    tmpColB.copy(cCloudGlowDay);
    if (dawn > 0.01) tmpColB.lerp(cCloudGlowDawn, dawn * 0.82);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.85);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.82);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.45);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.7 + wind * 1.45)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = (0.26 + dawn * 0.34 + dusk * 0.54 + (1 - night) * 0.10) * (1 - rain * 0.35);
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.74,
        cb.baseOpacity * (0.88 + fog * 0.32 + rain * 0.20) * (1 - night * 0.25) + lightning * 0.20
      );
      cb.mesh.position.x = smoothCamX * (0.24 - i * 0.04);
    }

    // 3. 三层低对比冰蓝/暮紫柔雾山脊动态响应
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dawn > 0.01) tmpColA.lerp(mr.dawnCol, dawn * 0.80);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.88);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.90);
      if (rain > 0.05) tmpColA.lerp(cRainDamp, rain * 0.22);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.38 + mr.phase);
      mr.mat.opacity = Math.min(0.46, mr.baseOpacity * (0.76 + fog * 0.58 + rain * 0.18) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.14 + mr.phase) * 0.45;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.22 + mr.phase) * 0.08;
    }

    // 3B. 克制冰紫—淡金远岸柔雾带（彻底消除平涂棕黄横条色带，保持东桥后方雪山教堂全景通透！）
    const uHaze = goldenHazeBand.material.uniforms;
    uHaze.uTime.value = elapsed;
    uHaze.uWind.value = wind;
    tmpColA.copy(cHazeBaseDay);
    if (dawn > 0.01) tmpColA.lerp(cHazeBaseDawn, dawn * 0.72);
    if (dusk > 0.01) tmpColA.lerp(cHazeBaseDusk, dusk * 0.80);
    if (night > 0.01) tmpColA.lerp(cHazeBaseNight, night * 0.88);
    if (rain > 0.05) tmpColA.lerp(cRainDamp, rain * 0.20);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.36);
    uHaze.uBaseColor.value.copy(tmpColA);

    tmpColB.copy(cHazeGlowDay);
    if (dawn > 0.01) tmpColB.lerp(cHazeGlowDawn, dawn * 0.72);
    if (dusk > 0.01) tmpColB.lerp(cHazeGlowDusk, dusk * 0.64);
    if (night > 0.01) tmpColB.lerp(cHazeGlowNight, night * 0.82);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.50);
    uHaze.uGlowColor.value.copy(tmpColB);

    uHaze.uGlowMix.value = THREE.MathUtils.clamp((0.18 + dawn * 0.28 + dusk * 0.34 + night * 0.14) * (1 - rain * 0.30), 0.10, 0.52);
    uHaze.uOpacity.value = THREE.MathUtils.clamp(
      (0.06 + dawn * 0.05 + dusk * 0.06 + fog * 0.09 + rain * 0.03) * (1 - night * 0.22) + lightning * 0.08,
      0.05,
      0.18
    );
    goldenHazeBand.mesh.position.x = smoothCamX * 0.20;
    goldenHazeBand.mesh.position.y = goldenHazeBand.baseY + Math.sin(elapsed * 0.26) * 0.09;

    // 3C. 远空缓翔剪影海鸥/候鸟更新（零 GC，夜晚与暴雨柔和收低）
    tmpColA.copy(cBirdDay);
    if (dawn > 0.01) tmpColA.lerp(cBirdDawn, dawn * 0.75);
    if (dusk > 0.01) tmpColA.lerp(cBirdDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cBirdNight, night * 0.90);
    glidingBirds.material.uniforms.uColor.value.copy(tmpColA);

    tmpColB.copy(cBirdRimDay);
    if (dawn > 0.01) tmpColB.lerp(cBirdRimDawn, dawn * 0.82);
    if (dusk > 0.01) tmpColB.lerp(cBirdRimDusk, dusk * 0.88);
    if (night > 0.01) tmpColB.lerp(cBirdRimNight, night * 0.86);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.6);
    glidingBirds.material.uniforms.uRimColor.value.copy(tmpColB);
    glidingBirds.material.uniforms.uRimMix.value = 0.20 + dawn * 0.32 + dusk * 0.42 + lightning * 0.25;
    glidingBirds.material.uniforms.uOpacity.value = THREE.MathUtils.clamp(
      (0.56 - rain * 0.28 - fog * 0.16) * (1 - night * 0.82) + lightning * 0.12,
      0.08,
      0.62
    );
    glidingBirds.updateBirds(elapsed, wind, rain * 1.8, smoothCamX * 0.18);

    // 4. 远处哥特尖顶轮廓与暖窗星点闪烁
    tmpColA.copy(cSpireDay);
    if (dawn > 0.01) tmpColA.lerp(cSpireDawn, dawn * 0.78);
    if (dusk > 0.01) tmpColA.lerp(cSpireDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cSpireNight, night * 0.90);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.30);
    distantSpires.material.color.copy(tmpColA);
    distantSpires.material.opacity = THREE.MathUtils.clamp(0.36 - fog * 0.14 + night * 0.12, 0.15, 0.54);

    windowStars.material.uniforms.uTime.value = elapsed;
    const starGlow = (0.16 + dawn * 0.22 + dusk * 0.74 + night * 1.06) * (1.0 - fog * 0.40 - rain * 0.12);
    windowStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(starGlow, 0.10, 1.35);

    // 5. 远岸运河倒影光带波光涌动
    const uCanal = farCanal.material.uniforms;
    uCanal.uTime.value = elapsed;
    uCanal.uWind.value = wind;
    uCanal.uWarmStrength.value = THREE.MathUtils.clamp(0.22 + dawn * 0.28 + dusk * 0.70 + night * 0.92, 0.18, 1.25);

    tmpColA.copy(cWaterDeepDay);
    if (dawn > 0.01) tmpColA.lerp(cWaterDeepDawn, dawn * 0.78);
    if (dusk > 0.01) tmpColA.lerp(cWaterDeepDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cWaterDeepNight, night * 0.92);
    uCanal.uWaterDeep.value.copy(tmpColA);

    tmpColB.copy(cSkyReflDay);
    if (dawn > 0.01) tmpColB.lerp(cSkyReflDawn, dawn * 0.82);
    if (dusk > 0.01) tmpColB.lerp(cSkyReflDusk, dusk * 0.85);
    if (night > 0.01) tmpColB.lerp(cSkyReflNight, night * 0.92);
    if (rain > 0.05) tmpColB.lerp(cRainDamp, rain * 0.22);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.68);
    uCanal.uSkyReflect.value.copy(tmpColB);
    uCanal.uOpacity.value = THREE.MathUtils.clamp(0.84 - fog * 0.22 + rain * 0.06, 0.45, 0.94);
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
