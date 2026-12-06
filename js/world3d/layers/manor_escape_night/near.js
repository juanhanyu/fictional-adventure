/**
 * js/world3d/layers/manor_escape_night/near.js
 * 转折点 · 逃亡雪夜与火光庄园（manor_escape_night）— 前景框景与中景地貌精修层（R2 + R3 + R4 + R6 + R7）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、零每帧 GC 与四机位零遮挡铁律：
 *   - R2 前景电影级框景（z > walkBounds.maxZ = 3.0）：左右对称暴雪压折断枝雪松、锯齿挂雪枯枝、
 *        低矮残损雪地木栅栏（InstancedMesh 合批）、前景斜掠暖橙火星与风雪丝带；严留中央雪径与四机位视野。
 *   - R3 中景石构解积木化：为密道岩门与庄园外围断壁叠加风化哥特尖拱石框（H.createExtrudedGothicArch）、
 *        PBR ashlar 凹凸/粗糙度贴图、积雪压檐与半透明冰凌，中轴火光庄园视野完全畅通。
 *   - R4 地坪、半冻黑冰水洼与接触阴影：4 处黑冰融雪水洼（H.createWetPuddleMirror，冷月蓝与远火橙双色微映 +
 *        踏水涟漪）、雪辙路缘石修边，以及全场景松树/巨石/石碑/断木/出口接触阴影彻底去悬浮。
 *   - R6 & R7 猎猎作响的深蓝残旗、低矮覆雪冷杉灌丛、双色雪沫/火星体积光尘。
 */

function sampleGroundY(wx, wz) {
  let y = 0;
  if (wz < -2.65) {
    const d = -2.65 - wz;
    const viewNotch = Math.exp(-Math.pow((wx - 1.8) / 6.8, 2));
    y += Math.min(2.6, d * 0.24) * (1.0 - viewNotch * 0.72);
    if (wz < -6.2) y -= (-6.2 - wz) * 0.18 * viewNotch;
  } else if (wz > 3.25) {
    y += Math.min(1.4, (wz - 3.25) * 0.22);
  }
  if (wx < -19.6) {
    y += Math.min(3.8, (-19.6 - wx) * 0.42);
  }
  const pathMask = (wz >= -2.55 && wz <= 3.15 && wx >= -19.5 && wx <= 19.6) ? 0.1 : 1.0;
  y += (Math.sin(wx * 0.38 + wz * 0.55) * 0.14 + Math.cos(wx * 0.82 - wz * 0.45) * 0.07) * pathMask;
  return y;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 构建连续平滑渐细树干/枝干几何（Bishop 平行传输标架、底部板根扩张与树皮纵沟，杜绝双圆柱阶梯接缝）
 */
function buildTaperedBarkSplineGeo(THREE, curve, rStart, rEnd, tubularSegs = 14, radialSegs = 10, rootFlare = 0, seedPhase = 0) {
  const tSegs = Math.max(4, tubularSegs);
  const rSegs = Math.max(6, radialSegs);
  const ringVerts = rSegs + 1;
  const rings = tSegs + 1;
  const positions = new Float32Array((rings * ringVerts + 1) * 3);
  const uvs = new Float32Array((rings * ringVerts + 1) * 2);
  const indices = [];

  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const lastP = new THREE.Vector3();
  const lastT = new THREE.Vector3(0, 1, 0);
  const curveLen = Math.max(0.2, curve.getLength());
  const uvScaleV = curveLen / Math.max(0.18, rStart * Math.PI * 2);

  for (let i = 0; i <= tSegs; i++) {
    const t = i / tSegs;
    curve.getPoint(t, P);
    curve.getTangent(t, T);
    if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
    else T.normalize();

    if (i === 0) {
      if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
      else tmp.set(1, 0, 0);
      N.crossVectors(tmp, T).normalize();
      B.crossVectors(T, N).normalize();
    } else {
      N.addScaledVector(T, -N.dot(T));
      if (N.lengthSq() < 1e-10) {
        if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
        else tmp.set(1, 0, 0);
        N.crossVectors(tmp, T).normalize();
      } else {
        N.normalize();
      }
      B.crossVectors(T, N).normalize();
    }

    if (i === tSegs) {
      lastP.copy(P);
      lastT.copy(T);
    }

    const baseR = rStart * Math.pow(Math.max(0.05, rEnd / rStart), Math.pow(t, 0.9));
    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      let rad = baseR * (1.0 + 0.04 * Math.sin(t * Math.PI * 3.0 + seedPhase));
      if (rootFlare > 0 && t < 0.34) {
        const ft = 1.0 - t / 0.34;
        const lobe = 0.5 + 0.5 * Math.cos(theta * 5.0 + seedPhase);
        rad *= 1.0 + rootFlare * ft * ft * ft * (0.45 + 0.85 * lobe);
      }
      const furrow = Math.sin(theta * 6.0 + t * 2.2 + seedPhase) * 0.045;
      rad = Math.max(0.006, rad * (1.0 + furrow));

      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const vi = i * ringVerts + j;
      positions[vi * 3] = P.x + (N.x * c + B.x * s) * rad;
      positions[vi * 3 + 1] = P.y + (N.y * c + B.y * s) * rad;
      positions[vi * 3 + 2] = P.z + (N.z * c + B.z * s) * rad;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = t * uvScaleV;
    }
  }

  for (let i = 0; i < tSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const tipIdx = rings * ringVerts;
  positions[tipIdx * 3] = lastP.x + lastT.x * Math.min(rEnd * 0.6, 0.06);
  positions[tipIdx * 3 + 1] = lastP.y + lastT.y * Math.min(rEnd * 0.6, 0.06);
  positions[tipIdx * 3 + 2] = lastP.z + lastT.z * Math.min(rEnd * 0.6, 0.06);
  uvs[tipIdx * 2] = 0.5;
  uvs[tipIdx * 2 + 1] = uvScaleV;
  const lastStart = tSegs * ringVerts;
  for (let j = 0; j < rSegs; j++) {
    indices.push(lastStart + j, tipIdx, lastStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建贴地柔和风吹哑光雪坡环裙 / 贴合石檐垂雪帽（零光滑球蛋）
 */
function createMatteSnowCollarGeo(THREE, seed, rx, rz, h = 0.16) {
  const geo = new THREE.PlaneGeometry(rx * 2, rz * 2, 14, 14);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / rx;
    const nz = z / rz;
    const r2 = nx * nx + nz * nz;
    const ang = Math.atan2(nz, nx);
    const asym = 1.0 + 0.15 * Math.sin(ang * 2.0 + seed) + 0.08 * Math.cos(ang * 3.0 - seed);
    const mound = Math.max(0, 1.0 - r2 / (asym * asym));
    pos.setY(i, -0.02 + Math.pow(mound, 1.55) * h);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createOverhangingSnowCapGeo(THREE, width, depth, thickness = 0.16, seed = 1.0) {
  const geo = new THREE.BoxGeometry(width + 0.12, thickness, depth + 0.12, 10, 3, 10);
  const pos = geo.attributes.position;
  const hw = (width + 0.12) * 0.5;
  const hd = (depth + 0.12) * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.min(1, Math.abs(x) / Math.max(0.01, hw));
    const az = Math.min(1, Math.abs(z) / Math.max(0.01, hd));
    const edge = Math.max(ax, az);
    const drift = Math.sin(x * 3.6 + seed) * 0.022 + Math.cos(z * 4.1 - seed) * 0.018;
    if (y > 0) {
      // 顶面自然微拱并向迎风侧倾斜，边缘收薄
      const crown = (1.0 - edge * edge) * thickness * 0.42;
      pos.setY(i, y + crown + drift - edge * edge * thickness * 0.35);
    } else {
      // 下缘形成贴檐微垂雪唇（自然覆盖石檐，绝不鼓成圆面包）
      const lip = edge > 0.72 ? -0.038 * (edge - 0.72) / 0.28 * (0.65 + 0.35 * Math.sin(x * 7.5 + z * 6.0 + seed)) : 0;
      pos.setY(i, y + lip);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createSmoothCurbStoneGeo(THREE, seed = 13.7) {
  const geo = new THREE.SphereGeometry(0.5, 12, 9);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const n = 1.0 + Math.sin(x * 4.5 + seed) * Math.cos(z * 4.1 - seed) * 0.16;
    x *= n;
    z *= n;
    y = y < -0.18 ? -0.18 + (y + 0.18) * 0.3 : y * n;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建前景深度带斜飞的暖橙火星余烬 + 暴雪寒风雪丝（GPU 驱动，零每帧 GC）
 */
function createForegroundEmberSnowSweep(THREE, tracker, rng, count = 110) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count * 3);

  const cEmber1 = new THREE.Color(0xff5e1a);
  const cEmber2 = new THREE.Color(0xff9f38);
  const cEmber3 = new THREE.Color(0xffe082);
  const cSnow1 = new THREE.Color(0xe0f2fe);
  const cSnow2 = new THREE.Color(0x93c5fd);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const isEmber = i < Math.floor(count * 0.52);
    positions[i * 3] = (rng() - 0.5) * 32;
    positions[i * 3 + 1] = 0.4 + rng() * 5.8;
    positions[i * 3 + 2] = 3.55 + rng() * 4.4;

    if (isEmber) {
      const p = rng();
      tmpCol.copy(p < 0.35 ? cEmber1 : p < 0.78 ? cEmber2 : cEmber3);
      sizes[i] = 9.0 + rng() * 14.0;
    } else {
      tmpCol.copy(rng() > 0.4 ? cSnow1 : cSnow2);
      sizes[i] = 6.0 + rng() * 10.0;
    }

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
    seeds[i * 3] = rng();
    seeds[i * 3 + 1] = 0.75 + rng() * 0.9;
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
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.72 },
      uIntensity: { value: 0.86 },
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

      void main() {
        float phase = aSeed.x;
        float spd = aSeed.y;
        float isEmber = aSeed.z;
        vColor = aColor;

        vec3 p = position;
        float w = 0.6 + uWind * 1.3;
        if (isEmber > 0.5) {
          float cyc = fract(phase + uTime * 0.11 * spd * w);
          p.x = mix(-18.0, 18.0, cyc);
          p.y = 0.45 + fract(phase * 1.7 + cyc * 0.55) * 5.2 + sin(uTime * 3.2 + phase * 19.0) * 0.35;
          vAlpha = sin(cyc * 3.14159) * (0.68 + 0.32 * sin(uTime * 10.5 + phase * 24.0));
        } else {
          float cyc = fract(phase + uTime * 0.16 * spd * w);
          p.x = mix(19.0, -19.0, cyc);
          p.y = 6.4 - fract(phase * 1.3 + cyc * 0.85) * 6.0;
          vAlpha = sin(cyc * 3.14159) * 0.62;
        }

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(2.5, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (11.0 / dist), 2.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float halo = smoothstep(0.5, 0.04, d);
        float hot = exp(-d * d * 24.0);
        float a = clamp((halo * 0.58 + hot * 0.62) * vAlpha * uIntensity, 0.0, 0.96);
        gl_FragColor = vec4(mix(vColor, vec3(1.0, 0.96, 0.88), hot * 0.42), a);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'manor_escape_night_near_layer';
  const rng = makeSeededRng(20260491);

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -20, maxX: 20, minZ: -2.4, maxZ: 3.0,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.54; // 3.54（贴合南侧雪坡前沿，不侵占步行区）

  // 共享 PBR 凹凸与粗糙度贴图（严禁传入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const glowTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // P0-2：月光冷褐松树皮材质（接入古木树皮 PBR，提亮暗部色阶杜绝 #060608 死黑电线杆！）
  let barkDiffTex = null;
  try {
    if (worldTex && typeof worldTex.bark === 'function') {
      const bRaw = worldTex.bark('ancient');
      barkDiffTex = bRaw && bRaw.isTexture ? bRaw : (bRaw && bRaw.map) || null;
    }
  } catch (_) {
    barkDiffTex = null;
  }
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: barkDiffTex ? 0x8e796b : 0x675447,
    ...(barkDiffTex ? { map: barkDiffTex } : {}),
    bumpMap: bumpWood,
    bumpScale: 0.030,
    roughnessMap: roughWood,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const splinterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e6b4c,
    bumpMap: bumpWood,
    bumpScale: 0.018,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x677790,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.78,
    metalness: 0.07,
  }));

  const darkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b5b74,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.07,
  }));

  // P0-5：哑光风吹自然积雪材质（彻底禁用高光 clearcoat 肥皂光泽）
  const snowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3effc,
    roughness: 0.88,
    metalness: 0.02,
  }));

  // P1-2：晶莹纤细半透明冰凌材质（彻底告别粗钝白鲨牙）
  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe2f5ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.10,
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2432,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughness: 0.42,
    metalness: 0.84,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];

  // 辅助函数：挂一排纤细晶透冰棱（针状比例 r = 0.014）
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.014, 1.0, 6));
  icicleGeo.rotateX(Math.PI);
  function addIcicleRow(parent, x0, x1, y, z, count, lenMin = 0.16, lenMax = 0.40) {
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0.5;
      const len = lenMin + rng() * (lenMax - lenMin);
      const ic = new THREE.Mesh(icicleGeo, icicleMat);
      ic.position.set(x0 + (x1 - x0) * t + (rng() - 0.5) * 0.04, y - len * 0.48, z + (rng() - 0.5) * 0.03);
      const radSc = 0.65 + rng() * 0.45;
      ic.scale.set(radSc, len, radSc);
      parent.add(ic);
    }
  }

  /* ==========================================================================
   * 【一】R2 前景电影级框景（z > walkBounds.maxZ，严格避开中央雪径与四机位视线）
   *   1. 左右对称暴雪压折断枝雪松主干 + 锯齿挂雪枯枝 + snowPine 叶簇
   *   2. 南坡残损低矮木栅栏分段（InstancedMesh 合批）
   *   3. 前景斜飞暖橙余烬与暴雪飞雪丝带
   * ========================================================================== */

  // P0-2：连续平滑渐细松干 + 自然覆雪寒松繁茂枝叶框景（彻底消灭阶梯双圆柱与白 PVC 管！）
  function addBrokenSnowPineWing({ x, z, dirSign, trunkH = 6.2, reach = 2.45, seedBase = 101 }) {
    const gy = sampleGroundY(x, z);
    const wing = new THREE.Group();
    wing.position.set(x, gy - 0.14, z);

    // 1. 一体成型有机弯弧渐细树干（带底部板根扩张 + 树皮沟壑，绝无两段圆柱错位）
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.18, 0),
      new THREE.Vector3(dirSign * 0.18, trunkH * 0.30, -0.04),
      new THREE.Vector3(dirSign * 0.44, trunkH * 0.66, -0.12),
      new THREE.Vector3(dirSign * 0.62, trunkH * 0.98, -0.18),
    ]);
    const trunkMesh = new THREE.Mesh(
      tracker.geo(buildTaperedBarkSplineGeo(THREE, trunkCurve, 0.33, 0.12, 16, 12, 0.58, seedBase * 0.37)),
      barkMat
    );
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    wing.add(trunkMesh);

    // 顶端自然劈裂折茬（紧贴树干顶端延伸）
    const topPt = trunkCurve.getPoint(0.98);
    for (let s = 0; s < 3; s++) {
      const sh = 0.32 + s * 0.12;
      const splinter = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.038, sh, 6)),
        s === 1 ? splinterWoodMat : barkMat
      );
      splinter.position.set(
        topPt.x + (s - 1) * 0.045,
        topPt.y + sh * 0.35,
        topPt.z + (s % 2) * 0.04
      );
      splinter.rotation.z = -dirSign * 0.14 + (s - 1) * 0.18;
      wing.add(splinter);
    }

    // 根部哑光贴地风雪环裙 + 接触阴影
    const rootSnow = new THREE.Mesh(
      tracker.geo(createMatteSnowCollarGeo(THREE, seedBase + 1.9, 1.08, 0.96, 0.24)),
      snowMat
    );
    rootSnow.position.y = 0.08;
    wing.add(rootSnow);

    const sh = H.createContactShadowDecal(tracker, { w: 2.35, d: 2.15, opacity: 0.46, y: 0.14 });
    wing.add(sh);

    // 2. 向画面边缘优雅伸展的渐细寒松主侧枝 + 丰满多层雪松针叶枝簇（彻底移除白色 PVC 管！）
    const boughOrigin = trunkCurve.getPoint(0.76);
    const boughPivot = new THREE.Group();
    boughPivot.position.copy(boughOrigin);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.06, 0.04),
      new THREE.Vector3(dirSign * reach * 0.36, -0.06, -0.08),
      new THREE.Vector3(dirSign * reach * 0.72, -0.28, -0.20),
      new THREE.Vector3(dirSign * reach, -0.34, -0.28),
    ]);
    const mainBough = new THREE.Mesh(
      tracker.geo(buildTaperedBarkSplineGeo(THREE, mainCurve, 0.082, 0.018, 12, 8, 0, seedBase + 5.1)),
      barkMat
    );

    const forkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.28, -0.02, -0.06),
      new THREE.Vector3(dirSign * reach * 0.54, -0.46, -0.22),
      new THREE.Vector3(dirSign * reach * 0.76, -0.72, -0.32),
    ]);
    const forkBough = new THREE.Mesh(
      tracker.geo(buildTaperedBarkSplineGeo(THREE, forkCurve, 0.052, 0.014, 10, 7, 0, seedBase + 9.3)),
      barkMat
    );
    boughPivot.add(mainBough, forkBough);

    // 稀疏纤细晶透冰凌微饰
    addIcicleRow(boughPivot, dirSign * reach * 0.26, dirSign * reach * 0.74, -0.22, -0.18, 3, 0.14, 0.28);

    // 3. 三组错落饱满的覆雪寒松针叶枝冠（自然托覆松枝，完全隐藏枯棍感）
    const pineClusterShoulder = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.35,
      height: 1.52,
      depth: 1.48,
      layers: 7,
      swayAmp: 0.048,
      seed: seedBase + 0,
      withShadow: false,
    });
    pineClusterShoulder.position.set(dirSign * reach * 0.16, 0.12, -0.06);

    const pineClusterA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.65,
      height: 1.68,
      depth: 1.55,
      layers: 8,
      swayAmp: 0.058,
      seed: seedBase + 1,
      withShadow: false,
    });
    pineClusterA.position.set(dirSign * reach * 0.62, -0.16, -0.18);

    const pineClusterB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.05,
      height: 1.38,
      depth: 1.25,
      layers: 6,
      swayAmp: 0.064,
      seed: seedBase + 2,
      withShadow: false,
    });
    pineClusterB.position.set(dirSign * reach * 0.34, -0.78, -0.26);

    boughPivot.add(pineClusterShoulder, pineClusterA, pineClusterB);
    foliageAnimators.push(pineClusterShoulder, pineClusterA, pineClusterB);
    wing.add(boughPivot);
    group.add(wing);

    boughSwayers.push({ pivot: boughPivot, seed: seedBase * 0.67, dirSign });
  }

  // P0-2：将左侧前景寒松彻底退让至极左画框外缘 x = -12.85（校准 spawns.default[0] = -4.2），绝不切割画面左 1/3！
  addBrokenSnowPineWing({ x: -12.85, z: 5.85, dirSign: 1, trunkH: 6.1, reach: 2.20, seedBase: 111 });
  addBrokenSnowPineWing({ x: 11.40, z: 5.85, dirSign: -1, trunkH: 6.2, reach: 2.20, seedBase: 211 });
  // 东西远端漫游框景雪松
  addBrokenSnowPineWing({ x: -19.4, z: 5.45, dirSign: 1, trunkH: 5.8, reach: 2.10, seedBase: 311 });
  addBrokenSnowPineWing({ x: 19.2, z: 5.35, dirSign: -1, trunkH: 5.9, reach: 2.10, seedBase: 411 });

  // P0-1：南坡低矮残损雪地木栅栏分段（彻底移除 [-4.8, -2.0] 栏段，确保希尔维亚全身、雪靴与前方雪径 100% 畅通无遮挡）
  const fenceBays = [
    [-18.6, -14.8],
    [-12.6, -8.2],
    [4.4, 9.0],
    [11.4, 15.6],
  ];
  const postList = [];
  const railList = [];
  const snowCapList = [];
  const bracketList = [];

  for (let b = 0; b < fenceBays.length; b++) {
    const [x0, x1] = fenceBays[b];
    const span = x1 - x0;
    const postCount = Math.max(3, Math.round(span / 1.35) + 1);
    const step = span / (postCount - 1);

    for (let i = 0; i < postCount; i++) {
      const px = x0 + i * step;
      const pz = fgEdgeZ + (rng() - 0.5) * 0.14;
      const gy = sampleGroundY(px, pz);
      const broken = (i === 1 && b % 2 === 0);
      const h = broken ? 0.54 + rng() * 0.14 : 0.78 + rng() * 0.14;
      const tiltZ = (rng() - 0.5) * 0.22 + (broken ? 0.18 : 0);
      const tiltX = (rng() - 0.5) * 0.12;
      postList.push({ x: px, y: gy + h * 0.44, z: pz, h, rx: tiltX, rz: tiltZ });
      snowCapList.push({ x: px - Math.sin(tiltZ) * h * 0.46, y: gy + h * 0.90, z: pz, sx: 0.16, sy: 0.08, sz: 0.16, rz: tiltZ });

      if (i < postCount - 1) {
        const nx = x0 + (i + 1) * step;
        const midX = (px + nx) * 0.5;
        const midY = sampleGroundY(midX, fgEdgeZ);
        const dropTop = (b === 2 && i === 1) || (b === 3 && i === 2);
        // 上横梁（部分被雪压折斜垂）
        railList.push({
          x: midX,
          y: midY + (dropTop ? 0.46 : 0.68),
          z: fgEdgeZ + 0.03,
          len: step * 1.04,
          rz: dropTop ? -0.24 : (rng() - 0.5) * 0.06,
        });
        if (!dropTop) {
          snowCapList.push({
            x: midX,
            y: midY + 0.745,
            z: fgEdgeZ + 0.03,
            sx: step * 0.92,
            sy: 0.065,
            sz: 0.095,
            rz: 0,
          });
        }
        // 下横梁
        railList.push({
          x: midX,
          y: midY + 0.32,
          z: fgEdgeZ + 0.02,
          len: step * 1.02,
          rz: (rng() - 0.5) * 0.05,
        });
        bracketList.push({ x: px, y: midY + 0.68, z: fgEdgeZ + 0.065 });
      }
    }
  }

  const tmpObj = new THREE.Object3D();
  function buildInst(geo, mat, list, applyFn) {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i]);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    return inst;
  }

  buildInst(new THREE.CylinderGeometry(0.052, 0.068, 1.0, 7), barkMat, postList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(it.rx, 0, it.rz);
    o.scale.set(1, it.h, 1);
  });
  buildInst(new THREE.BoxGeometry(1.0, 0.072, 0.055), splinterWoodMat, railList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0, 0, it.rz);
    o.scale.set(it.len, 1, 1);
  });
  buildInst(new THREE.SphereGeometry(0.5, 7, 5), snowMat, snowCapList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0, 0, it.rz);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInst(new THREE.BoxGeometry(0.08, 0.04, 0.03), ironMat, bracketList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 前景斜飞火星余烬与风雪丝带
  const fgSweep = createForegroundEmberSnowSweep(THREE, tracker, rng, 110);
  group.add(fgSweep.points);

  /* ==========================================================================
   * 【二】R3 中景石墙残构与密道古石界门解积木化（H.createExtrudedGothicArch + PBR 凹凸 + 积雪冰凌）
   * ========================================================================== */

  // 1. 左侧密道石暗门外覆斜角风化哥特拱框与积雪压檐（对齐 secretDoorGroup @ (-20.4, 0, -0.75), ry=0.42π）
  const secretArchWrap = new THREE.Group();
  secretArchWrap.position.set(-20.4, 0, -0.75);
  secretArchWrap.rotation.y = Math.PI * 0.42;

  const secretGothicArch = H.createExtrudedGothicArch(tracker, {
    width: 3.10,
    height: 4.45,
    frameWidth: 0.36,
    depth: 0.56,
    springRatio: 0.58,
    color: 0x62738c,
    accentColor: 0x94a3b8,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: true,
  });
  secretGothicArch.position.set(0, 0, 0.68);
  secretArchWrap.add(secretGothicArch);

  // 两侧风化扶壁石墩 + 积雪厚压檐 + 冰凌
  [-2.25, 2.25].forEach((bx) => {
    const buttress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 4.95, 1.05)), weatheredStoneMat);
    buttress.position.set(bx, 2.42, 0.36);
    buttress.castShadow = true;
    const bCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.24, 1.22)), snowMat);
    bCap.position.set(bx, 4.98, 0.36);
    secretArchWrap.add(buttress, bCap);
  });
  const archCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.2, 0.32, 0.95)), darkStoneMat);
  archCornice.position.set(0, 4.78, 0.55);
  const archSnowDrift = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.35, 0.26, 1.06)), snowMat);
  archSnowDrift.position.set(0, 5.04, 0.56);
  secretArchWrap.add(archCornice, archSnowDrift);
  addIcicleRow(secretArchWrap, -2.1, 2.1, 4.62, 0.92, 9, 0.24, 0.62);
  group.add(secretArchWrap);

  // P1-2：庄园外围残垣矮墙翼构（外扩至 x = -8.25 与 +8.45 并降低为残破矮界墙，优雅陪衬而不与 z = -7.6 主锻铁大门打架）
  function buildRuinedEstateGatePier({ x, z, sideSign }) {
    const gy = sampleGroundY(x, z);
    const pg = new THREE.Group();
    pg.position.set(x, gy - 0.10, z);

    // 侧翼低矮风化哥特残拱窗（高度收束至 2.15m，不压过主大门）
    const ruinArch = H.createExtrudedGothicArch(tracker, {
      width: 1.48,
      height: 2.18,
      frameWidth: 0.24,
      depth: 0.42,
      springRatio: 0.58,
      color: 0x677790,
      accentColor: 0x94a3b8,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    ruinArch.position.set(sideSign * 1.12, 0, -0.05);
    ruinArch.rotation.y = sideSign * -0.14;
    pg.add(ruinArch);

    // 残破外围矮石墙垛（阶梯底座 + 风化墙墩 + 贴檐垂雪帽，高度约 2.08m）
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.38, 1.02)), darkStoneMat);
    plinth.position.y = 0.19;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 1.56, 0.76)), weatheredStoneMat);
    shaft.position.y = 1.14;
    shaft.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.18, 0.90)), darkStoneMat);
    collar.position.y = 1.98;
    // P0-5：贴合檐口的外垂风雪厚帽（彻底取代圆面包球顶）
    const capSnow = new THREE.Mesh(
      tracker.geo(createOverhangingSnowCapGeo(THREE, 0.92, 0.90, 0.15, x * 0.7)),
      snowMat
    );
    capSnow.position.y = 2.13;

    // 残断矮石界墙向外侧衔接（高度 1.12m）
    const lowWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.55, 1.12, 0.44)), weatheredStoneMat);
    lowWall.position.set(sideSign * 3.05, 0.56, -0.22);
    lowWall.rotation.y = sideSign * -0.18;
    const wallSnow = new THREE.Mesh(
      tracker.geo(createOverhangingSnowCapGeo(THREE, 2.55, 0.46, 0.12, x * 1.1)),
      snowMat
    );
    wallSnow.position.set(sideSign * 3.05, 1.16, -0.22);
    wallSnow.rotation.y = sideSign * -0.18;

    // 墙头弯折锻铁矛尖
    for (let k = 0; k < 3; k++) {
      const sp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.020, 0.46, 6)), ironMat);
      sp.position.set(sideSign * (2.25 + k * 0.68), 1.40, -0.22);
      sp.rotation.z = (k - 1) * 0.14;
      pg.add(sp);
    }

    addIcicleRow(pg, -0.38, 0.38, 1.92, 0.44, 4, 0.14, 0.30);
    addIcicleRow(pg, sideSign * 0.48, sideSign * 1.75, 2.02, 0.22, 3, 0.12, 0.26);

    pg.add(
      plinth, shaft, collar, capSnow, lowWall, wallSnow,
      H.createContactShadowDecal(tracker, { w: 2.6, d: 1.75, opacity: 0.44, y: 0.10, shape: 'rect' })
    );
    group.add(pg);
  }

  buildRuinedEstateGatePier({ x: -8.25, z: -3.55, sideSign: -1 });
  buildRuinedEstateGatePier({ x: 8.45, z: -3.55, sideSign: 1 });

  // P1-3：观望悬崖八角哥特石护桩底缘哑光风雪坡裙与接触阴影（取代粗糙方块环与光滑雪球）
  for (let i = 0; i < 4; i++) {
    const px = -0.1 + i * 1.45;
    const pz = -2.95;
    const gy = sampleGroundY(px, pz);
    const frostDrift = new THREE.Mesh(
      tracker.geo(createMatteSnowCollarGeo(THREE, 31 + i * 9, 0.42, 0.36, 0.095)),
      snowMat
    );
    frostDrift.position.set(px, gy + 0.01, pz + 0.04);
    const sh = H.createContactShadowDecal(tracker, { w: 0.62, d: 0.58, opacity: 0.38, y: gy + 0.014 });
    sh.position.set(px, gy + 0.014, pz);
    group.add(frostDrift, sh);
  }

  /* ==========================================================================
   * 【三】R4 地坪修边、4 处半冻结黑冰融雪水洼与全场景接触阴影扎根
   * ========================================================================== */

  // 1. 4 处半冻结黑冰融雪水洼（H.createWetPuddleMirror + 冷月蓝/远火橙双色反光 + 薄冰冻边）
  const puddleSpecs = [
    { x: -5.60, z: 0.85, rx: 1.58, rz: 0.78, baseOp: 0.78, fireBias: 0.46, seed: 19 },
    { x: -0.85, z: 1.65, rx: 1.82, rz: 0.88, baseOp: 0.82, fireBias: 0.54, seed: 37 }, // 英雄主水洼（联动 R8 交互）
    { x: 4.65, z: 0.95, rx: 1.52, rz: 0.74, baseOp: 0.76, fireBias: 0.42, seed: 53 },
    { x: 10.20, z: -0.65, rx: 1.44, rz: 0.72, baseOp: 0.74, fireBias: 0.38, seed: 71 },
  ];

  const iceRimGeo = tracker.geo(new THREE.RingGeometry(0.84, 1.06, 28));
  iceRimGeo.rotateX(-Math.PI * 0.5);
  const fireSheenGeo = tracker.geo(new THREE.CircleGeometry(0.76, 20));
  fireSheenGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: 0x3b5882, // 寒夜深黑冰蓝基底
      opacity: ps.baseOp,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: true, // 暴雪微风持续吹起极细冰面微澜
      y: 0.029, // 严格高于原车辙贴花 0.025，零 Z-fighting
    });
    puddle.position.set(ps.x, 0, ps.z);

    // 边缘结霜薄冰壳环
    const rimMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.38,
      metalness: 0.08,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }));
    const rim = new THREE.Mesh(iceRimGeo, rimMat);
    rim.scale.set(ps.rx * 0.98, 1, ps.rz * 0.98);
    rim.position.y = 0.031;
    puddle.add(rim);

    // 远方燃烧庄园投在黑冰左半面的琥珀橙红倒影微光（随火光呼吸，零额外光源）
    let fireSheenMat = null;
    if (glowTex) {
      fireSheenMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0xff7b2c,
        transparent: true,
        opacity: 0.28 * ps.fireBias,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const fireSheen = new THREE.Mesh(fireSheenGeo, fireSheenMat);
      fireSheen.scale.set(ps.rx * 0.85, 1, ps.rz * 0.72);
      fireSheen.position.set(-ps.rx * 0.24, 0.034, -ps.rz * 0.08);
      puddle.add(fireSheen);
    }

    group.add(puddle);
    puddleEntries.push({
      puddle,
      fireSheenMat,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOp: ps.baseOp,
      fireBias: ps.fireBias,
      phase: i * 1.65,
      lastStepRipple: -10,
    });
  }

  // 2. 雪辙道路两侧风化自然界石修边（平滑位移圆石、避开希尔维亚正面通道，零折纸多面体）
  const curbList = [];
  for (let x = -17.5; x <= 17.5; x += 2.35) {
    // 北沿避开西林出口(-1.8)与观望台(1.8)
    if (Math.abs(x + 1.8) > 2.2 && Math.abs(x - 1.8) > 2.6) {
      const nz = -2.42 + (rng() - 0.5) * 0.16;
      curbList.push({ x, y: sampleGroundY(x, nz) + 0.03, z: nz, sx: 0.38 + rng() * 0.22, sy: 0.12 + rng() * 0.06, sz: 0.24 + rng() * 0.12, ry: (rng() - 0.5) * 0.4 });
    }
    // 南沿避开希尔维亚出生正面视线通道 x ∈ [-6.8, -1.2]
    const sx = x + 0.65;
    if (sx < -6.8 || sx > -1.2) {
      const sz = 2.94 + (rng() - 0.5) * 0.18;
      curbList.push({ x: sx, y: sampleGroundY(sx, sz) + 0.03, z: sz, sx: 0.34 + rng() * 0.24, sy: 0.11 + rng() * 0.06, sz: 0.22 + rng() * 0.12, ry: (rng() - 0.5) * 0.5 });
    }
  }
  buildInst(createSmoothCurbStoneGeo(THREE, 19.3), darkStoneMat, curbList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0, it.ry, 0);
    o.scale.set(it.sx, it.sy, it.sz);
  });

  // 3. 全场景接触阴影扎根（彻底消除雪松、巨石、石碑、木桩、残轮与灯柱的悬浮感）
  function addGroundedShadow(x, z, w, d, opacity = 0.42, shape = 'oval') {
    const gy = sampleGroundY(x, z);
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y: gy + 0.015,
      shape,
      color: 0x0b1224,
    });
    sh.position.set(x, gy + 0.015, z);
    group.add(sh);
  }

  // 原场景 18 棵雪松树根接触阴影（与更新后 pineSpecs 坐标严格同步）
  const basePineCoords = [
    [-21.5, -3.4, 1.25], [-17.8, -5.2, 1.15], [-14.2, -4.4, 1.32],
    [-13.4, -7.6, 1.14], [-15.4, -6.4, 1.12], [-12.2, -5.2, 1.02],
    [-15.6, 4.4, 0.92], [-11.2, 5.1, 0.90], [5.8, 4.7, 0.88],
    [13.8, 4.5, 0.95], [8.8, -5.6, 1.12], [11.6, -4.5, 1.28],
    [14.8, -6.4, 1.16], [17.6, -4.6, 1.3], [21.2, -3.5, 1.24],
    [22.4, -7.2, 1.38], [-19.4, -8.8, 1.35], [10.4, -9.2, 1.1],
  ];
  for (let i = 0; i < basePineCoords.length; i++) {
    const [tx, tz, sc] = basePineCoords[i];
    addGroundedShadow(tx, tz, 2.35 * sc, 2.15 * sc, 0.40, 'oval');
  }

  // 原场景 9 块覆雪巨石接触阴影
  const baseRockCoords = [
    [-16.4, -3.4, 1.4], [-12.2, -3.8, 1.1], [-6.2, -3.4, 0.95],
    [4.6, -3.5, 1.25], [9.8, -3.4, 1.35], [15.4, -3.2, 1.2],
    [-13.8, 3.6, 0.9], [3.2, 3.8, 0.82], [16.2, 3.7, 1.05],
  ];
  for (let i = 0; i < baseRockCoords.length; i++) {
    const [rx, rz, sc] = baseRockCoords[i];
    addGroundedShadow(rx, rz, 2.2 * sc, 1.85 * sc, 0.42, 'oval');
  }

  // 原场景既有石碑、石灯、提灯木桩、马车残轮、霜盾观望石板、蓝银缎带与北境木桩阴影
  addGroundedShadow(-2.95, -2.90, 1.35, 1.15, 0.44, 'rect');  // 西林旧石路标
  addGroundedShadow(-0.58, -3.00, 1.10, 1.10, 0.42, 'oval');  // 西林石灯笼
  addGroundedShadow(1.80, -1.10, 2.75, 2.75, 0.36, 'oval');   // 观望石板
  addGroundedShadow(-9.20, -0.90, 1.45, 1.35, 0.44, 'oval');  // 留信木桩与提灯
  addGroundedShadow(7.40, -1.40, 2.65, 2.05, 0.46, 'oval');   // 倾覆残轮与皮箱
  addGroundedShadow(12.60, 0.90, 1.42, 1.18, 0.36, 'oval');   // 雪丘缎带
  addGroundedShadow(19.30, -1.10, 1.15, 1.15, 0.40, 'oval');  // 右侧路桩风灯
  addGroundedShadow(19.95, 2.10, 1.05, 1.05, 0.38, 'oval');   // 右侧南路桩

  /* ==========================================================================
   * 【四】R6 & R7 寒风残破深蓝旅旗 + 低矮覆雪冷杉灌丛 + 双色雪沫/火星光尘
   * ========================================================================== */

  // P1-2：寒风中猎猎作响的残破深蓝威斯特利亚旅旗（同步外扩至 ±8.25/8.45 残垣墙垛，加深垂褶与风蚀碎裂下摆）
  const bannerSpecs = [
    { x: -8.25, y: 2.18, z: -3.08, ry: 0.16, w: 0.64, h: 1.48, p: '#163a8a', a: '#cbd5e1', emblem: 'crystal', fringe: true },
    { x: 8.45, y: 2.18, z: -3.08, ry: -0.16, w: 0.64, h: 1.48, p: '#163a8a', a: '#cbd5e1', emblem: 'crest', fringe: true },
    { x: 16.55, y: 2.38, z: -2.15, ry: -0.28, w: 0.54, h: 1.44, p: '#1e3a8a', a: '#e2c57e', emblem: 'fleur', fringe: true },
  ];
  // 为东侧路标残旗立一根微斜铁木旗杆
  const eastFlagPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.055, 2.65, 7)), barkMat);
  eastFlagPole.position.set(16.55, 1.25, -2.28);
  eastFlagPole.rotation.z = -0.10;
  group.add(eastFlagPole);
  addGroundedShadow(16.55, -2.28, 0.85, 0.85, 0.38, 'oval');

  const weatheredHemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x162d68,
    roughness: 0.90,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      pleats: 5,
      foldDepth: 0.105,
      swallowtail: true,
      fringe: bs.fringe,
      withRod: true,
      anchor: 'top',
    });
    // 添加风雪撕裂的残破布绺下摆（与旗面同频摇曳）
    const shredGroup = new THREE.Group();
    shredGroup.position.set(0, -bs.h + 0.06, 0.01);
    for (let s = 0; s < 5; s++) {
      const u = (s + 0.5) / 5;
      const sx = (u - 0.5) * bs.w * 0.86;
      const slen = 0.14 + ((s * 3 + i) % 4) * 0.055;
      const sw = 0.045 + (s % 2) * 0.025;
      const strip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sw, slen, 2, 3)), weatheredHemMat);
      strip.position.set(sx, -slen * 0.45, Math.sin(u * 5 * Math.PI * 2) * 0.05);
      strip.rotation.z = (s - 2) * 0.06;
      shredGroup.add(strip);
    }
    banner.add(shredGroup);
    banner.position.set(bs.x, bs.y, bs.z);
    banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, shredGroup, phase: i * 1.15 });
  }

  // 2. 低矮覆雪冷杉灌丛（移出希尔维亚正面通道，柔和衔接石墙与雪丘）
  const bushCoords = [
    [-14.8, -3.15, 1.65, 1.05],
    [-9.6, -3.35, 1.55, 0.96],
    [9.8, -3.35, 1.60, 0.98],
    [13.4, -3.10, 1.68, 1.04],
    [-11.6, 3.85, 1.55, 0.95],
    [-8.4, 4.35, 1.48, 0.92],
    [6.1, 4.25, 1.52, 0.94],
    [14.6, 3.85, 1.62, 0.98],
  ];
  for (let i = 0; i < bushCoords.length; i++) {
    const [bx, bz, bw, bh] = bushCoords[i];
    const gy = sampleGroundY(bx, bz);
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: bw,
      height: bh,
      depth: bw * 0.78,
      layers: 6,
      swayAmp: 0.055,
      seed: 601 + i * 17,
      withShadow: true,
    });
    bush.position.set(bx, gy - 0.05, bz);
    group.add(bush);
    foliageAnimators.push(bush);
  }

  // 3. 双色体积光尘体系（H.createSunbeamDustMotes：冷蓝斜吹雪沫 + 炽橙飘摇余烬）
  const dustConfigs = [
    // 斜吹暴雪雪沫（左中 + 右中）
    {
      x: -6.2, y: 2.85, z: -0.6, rz: -0.34,
      opts: { count: 78, width: 11.5, height: 5.4, depth: 5.2, colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xffffff], size: 17, opacity: 0.62, speed: 0.46, seed: 801 },
    },
    {
      x: 7.4, y: 2.95, z: -0.5, rz: -0.32,
      opts: { count: 74, width: 11.5, height: 5.4, depth: 5.2, colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xffffff], size: 17, opacity: 0.60, speed: 0.44, seed: 802 },
    },
    // 飘摇明灭的琥珀橙余烬微粒（集中于中央观望窗与西林岔口）
    {
      x: 0.6, y: 2.65, z: -1.65, rz: 0.24,
      opts: { count: 68, width: 9.8, height: 5.2, depth: 4.8, colors: [0xff5a1f, 0xff8c2b, 0xffc15e, 0xffe4a0], size: 19, opacity: 0.74, speed: 0.40, seed: 803 },
    },
    {
      x: -11.4, y: 2.55, z: -1.25, rz: 0.20,
      opts: { count: 52, width: 8.4, height: 4.8, depth: 4.2, colors: [0xff6b26, 0xff9e3c, 0xffd27a], size: 18, opacity: 0.68, speed: 0.36, seed: 804 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()（零每帧 GC）
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = Math.max(0.25, typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.72);
    const rain = THREE.MathUtils.clamp(safeEnv.rainIntensity || 0, 0, 1);
    const night = THREE.MathUtils.clamp(safeEnv.nightFactor ?? 0.85, 0, 1);
    const dusk = THREE.MathUtils.clamp(safeEnv.duskFactor || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(safeEnv.lightningFlash || 0, 0, 1);
    const fireFlicker = 0.84 + 0.12 * Math.sin(elapsed * 6.3) + 0.04 * Math.cos(elapsed * 13.1);

    // 1. 前景与中景覆雪冷杉叶簇迎风剧烈摇摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.022 + wind * 0.044;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 1.9) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 1.25 + bs.seed) * boughAmp * 0.42;
    }

    // 2. 寒风残破深蓝旅旗剧烈猎猎作响（同步带动碎裂下摆布绺）
    const bannerWind = 1.25 + wind * 2.15;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed * 1.35 + ba.phase, bannerWind);
      if (ba.shredGroup) {
        ba.shredGroup.rotation.x = Math.sin(elapsed * 2.55 + ba.phase) * (0.14 + wind * 0.14);
      }
    }

    // 3. 4 处半冻结黑冰水洼：火光微映呼吸 + 风雪与踏水微澜
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.76 + rain * 0.24));
      }
      if (pe.fireSheenMat) {
        const pulse = 0.85 + 0.15 * Math.sin(elapsed * 4.8 + pe.phase);
        pe.fireSheenMat.opacity = Math.min(
          0.56,
          pe.fireBias * (0.28 + night * 0.24 + dusk * 0.14) * fireFlicker * pulse + lightning * 0.12
        );
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.45) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.86) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 4. 前景斜飞余烬雪丝 + 双色体积光尘
    fgSweep.material.uniforms.uTime.value = elapsed;
    fgSweep.material.uniforms.uWind.value = wind;
    fgSweep.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.68 + night * 0.28 + rain * 0.14) * fireFlicker,
      0.38,
      1.12
    );

    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }

    // 5. 冰凌冷蓝与雷电微折射
    icicleMat.emissiveIntensity = 0.12 + night * 0.14 + lightning * 0.55;
  }

  function dispose() {
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
