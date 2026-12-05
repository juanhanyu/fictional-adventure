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

  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x332218,
    bumpMap: bumpWood,
    bumpScale: 0.028,
    roughnessMap: roughWood,
    roughness: 0.88,
    metalness: 0.03,
  }));

  const splinterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6b4b32,
    bumpMap: bumpWood,
    bumpScale: 0.018,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5f6e86,
    bumpMap: bumpAshlar,
    bumpScale: 0.032,
    roughnessMap: roughAshlar,
    roughness: 0.80,
    metalness: 0.08,
  }));

  const darkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3f4c63,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughness: 0.86,
    metalness: 0.08,
  }));

  const snowMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f2ff,
    roughness: 0.56,
    metalness: 0.04,
    clearcoat: 0.28,
    clearcoatRoughness: 0.44,
  }));

  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f1ff,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.16,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.80,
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

  // 辅助函数：挂一排长短错落的冰凌
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.038, 1.0, 5));
  icicleGeo.rotateX(Math.PI);
  function addIcicleRow(parent, x0, x1, y, z, count, lenMin = 0.22, lenMax = 0.56) {
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0.5;
      const len = lenMin + rng() * (lenMax - lenMin);
      const ic = new THREE.Mesh(icicleGeo, icicleMat);
      ic.position.set(x0 + (x1 - x0) * t + (rng() - 0.5) * 0.04, y - len * 0.48, z + (rng() - 0.5) * 0.04);
      ic.scale.set(0.75 + rng() * 0.55, len, 0.75 + rng() * 0.55);
      parent.add(ic);
    }
  }

  /* ==========================================================================
   * 【一】R2 前景电影级框景（z > walkBounds.maxZ，严格避开中央雪径与四机位视线）
   *   1. 左右对称暴雪压折断枝雪松主干 + 锯齿挂雪枯枝 + snowPine 叶簇
   *   2. 南坡残损低矮木栅栏分段（InstancedMesh 合批）
   *   3. 前景斜飞暖橙余烬与暴雪飞雪丝带
   * ========================================================================== */

  function addBrokenSnowPineWing({ x, z, dirSign, trunkH = 6.2, reach = 2.45, seedBase = 101 }) {
    const gy = sampleGroundY(x, z);
    const wing = new THREE.Group();
    wing.position.set(x, gy - 0.15, z);

    // 1. 暴雪压倾的粗壮深棕松干（微微向画面内侧倾斜，顶端撕裂折断茬口）
    const trunkTilt = -dirSign * 0.16;
    const trunkGroup = new THREE.Group();
    trunkGroup.rotation.z = trunkTilt;

    const lowerTrunk = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.24, 0.36, trunkH * 0.65, 9)),
      barkMat
    );
    lowerTrunk.position.y = trunkH * 0.325;
    lowerTrunk.castShadow = true;

    const upperTrunk = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.16, 0.24, trunkH * 0.38, 8)),
      barkMat
    );
    upperTrunk.position.set(dirSign * 0.08, trunkH * 0.80, -0.05);
    upperTrunk.rotation.z = -dirSign * 0.08;
    trunkGroup.add(lowerTrunk, upperTrunk);

    // 锯齿状折断木茬（3 根错落参差的断裂木刺 + 积雪堆盖）
    for (let s = 0; s < 3; s++) {
      const sh = 0.42 + s * 0.16;
      const splinter = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.055, sh, 5)),
        s === 1 ? splinterWoodMat : barkMat
      );
      splinter.position.set(
        dirSign * 0.12 + (s - 1) * 0.07,
        trunkH * 0.98 + sh * 0.35,
        -0.06 + (s % 2) * 0.05
      );
      splinter.rotation.z = (s - 1) * 0.22;
      trunkGroup.add(splinter);
    }

    // 根部半埋厚雪堆与接触阴影
    const rootSnow = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.76, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      snowMat
    );
    rootSnow.scale.set(1.25, 0.48, 1.12);
    rootSnow.position.y = 0.05;
    wing.add(trunkGroup, rootSnow);

    const sh = H.createContactShadowDecal(tracker, { w: 2.35, d: 2.15, opacity: 0.48, y: 0.16 });
    wing.add(sh);

    // 2. 两条向画面上角斜探的锯齿挂雪断枝（带白雪脊层，吃足移轴前景虚化，绝不挡中央火光庄园）
    const boughPivot = new THREE.Group();
    boughPivot.position.set(dirSign * 0.22, trunkH * 0.78, -0.18);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.24, 0.10),
      new THREE.Vector3(dirSign * reach * 0.38, 0.04, -0.08),
      new THREE.Vector3(dirSign * reach * 0.72, -0.26, -0.22),
      new THREE.Vector3(dirSign * reach, -0.44, -0.34),
    ]);
    const mainBough = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.088, 7, false)),
      barkMat
    );
    // 挂雪厚白顶脊（略向上偏移贴合树枝上背）
    const snowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.31, 0.10),
      new THREE.Vector3(dirSign * reach * 0.38, 0.11, -0.08),
      new THREE.Vector3(dirSign * reach * 0.72, -0.19, -0.22),
      new THREE.Vector3(dirSign * reach * 0.94, -0.35, -0.32),
    ]);
    const boughSnow = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(snowCurve, 12, 0.068, 6, false)),
      snowMat
    );

    const forkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.32, 0.0, -0.06),
      new THREE.Vector3(dirSign * reach * 0.58, -0.52, -0.26),
      new THREE.Vector3(dirSign * reach * 0.78, -0.84, -0.38),
    ]);
    const forkBough = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(forkCurve, 10, 0.048, 6, false)),
      barkMat
    );
    boughPivot.add(mainBough, boughSnow, forkBough);

    // 挂雪断枝冰凌点缀
    addIcicleRow(boughPivot, dirSign * reach * 0.24, dirSign * reach * 0.80, -0.16, -0.18, 4, 0.18, 0.38);

    // 3. 覆雪寒松多层手绘叶簇（H.createLayeredFoliageCluster snowPine）
    const pineClusterA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.65,
      height: 1.72,
      depth: 1.55,
      layers: 8,
      swayAmp: 0.065,
      seed: seedBase + 1,
      withShadow: false,
    });
    pineClusterA.position.set(dirSign * reach * 0.62, -0.18, -0.18);

    const pineClusterB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.05,
      height: 1.38,
      depth: 1.25,
      layers: 6,
      swayAmp: 0.072,
      seed: seedBase + 2,
      withShadow: false,
    });
    pineClusterB.position.set(dirSign * reach * 0.25, -0.85, -0.30);

    boughPivot.add(pineClusterA, pineClusterB);
    foliageAnimators.push(pineClusterA, pineClusterB);
    wing.add(boughPivot);
    group.add(wing);

    boughSwayers.push({ pivot: boughPivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左右对称前景断枝雪松（严格守在 hero/far 极左右 bokeh 画框边角，四机位中央 60% 视野 100% 零遮挡）
  addBrokenSnowPineWing({ x: -8.45, z: 5.95, dirSign: 1, trunkH: 6.1, reach: 2.15, seedBase: 111 });
  addBrokenSnowPineWing({ x: 8.65, z: 5.95, dirSign: -1, trunkH: 6.2, reach: 2.15, seedBase: 211 });
  // 东西远端漫游框景雪松
  addBrokenSnowPineWing({ x: -19.2, z: 5.45, dirSign: 1, trunkH: 5.8, reach: 2.10, seedBase: 311 });
  addBrokenSnowPineWing({ x: 18.9, z: 5.35, dirSign: -1, trunkH: 5.9, reach: 2.10, seedBase: 411 });

  // 2. 南坡低矮残损雪地木栅栏分段（InstancedMesh 高效合批，高度 <= 0.88m 绝不遮挡任何机位）
  const fenceBays = [
    [-18.6, -14.8],
    [-12.6, -8.4],
    [-4.8, -2.0],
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

  // 2. 庄园外围界墙残构：左右分列于悬崖观望台外侧（x = -5.1 和 x = +5.7，z = -3.35）
  //    中央 [-3.7, +4.3] 完全留空，保证远景燃烧公爵府壮阔全景 100% 畅通！
  function buildRuinedEstateGatePier({ x, z, sideSign }) {
    const gy = sampleGroundY(x, z);
    const pg = new THREE.Group();
    pg.position.set(x, gy - 0.08, z);

    // 侧翼风化哥特尖拱残窗（向山林外侧延展）
    const ruinArch = H.createExtrudedGothicArch(tracker, {
      width: 1.62,
      height: 3.35,
      frameWidth: 0.26,
      depth: 0.44,
      springRatio: 0.60,
      color: 0x677790,
      accentColor: 0x94a3b8,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    ruinArch.position.set(sideSign * 1.15, 0, 0);
    ruinArch.rotation.y = sideSign * -0.14;
    pg.add(ruinArch);

    // 内侧主石界柱（阶梯底座 + 凹凸石身 + 崩缺柱冠 + 厚雪盖）
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.44, 1.08)), darkStoneMat);
    plinth.position.y = 0.22;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 2.95, 0.80)), weatheredStoneMat);
    shaft.position.y = 1.88;
    shaft.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.22, 0.96)), darkStoneMat);
    collar.position.y = 3.42;
    const capSnow = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.56, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      snowMat
    );
    capSnow.scale.set(1.05, 0.48, 1.02);
    capSnow.position.y = 3.52;

    // 残断矮石界墙向外侧衔接（高度渐低至 1.25m）
    const lowWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.65, 1.28, 0.46)), weatheredStoneMat);
    lowWall.position.set(sideSign * 3.15, 0.62, -0.18);
    lowWall.rotation.y = sideSign * -0.18;
    const wallSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.72, 0.20, 0.54)), snowMat);
    wallSnow.position.set(sideSign * 3.15, 1.32, -0.18);
    wallSnow.rotation.y = sideSign * -0.18;

    // 墙头两根弯折铁矛尖
    for (let k = 0; k < 3; k++) {
      const sp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.022, 0.52, 6)), ironMat);
      sp.position.set(sideSign * (2.3 + k * 0.72), 1.56, -0.18);
      sp.rotation.z = (k - 1) * 0.14;
      pg.add(sp);
    }

    addIcicleRow(pg, -0.40, 0.40, 3.30, 0.46, 4, 0.18, 0.44);
    addIcicleRow(pg, sideSign * 0.45, sideSign * 1.85, 3.10, 0.26, 4, 0.16, 0.38);

    pg.add(
      plinth, shaft, collar, capSnow, lowWall, wallSnow,
      H.createContactShadowDecal(tracker, { w: 2.8, d: 1.85, opacity: 0.46, y: 0.10, shape: 'rect' })
    );
    group.add(pg);
  }

  buildRuinedEstateGatePier({ x: -5.10, z: -3.35, sideSign: -1 });
  buildRuinedEstateGatePier({ x: 5.70, z: -3.35, sideSign: 1 });

  // 3. 观望悬崖旧石护桩底座线脚升级（贴合原场景 x = -0.1..4.25, z = -2.95 的 4 根矮石桩）
  for (let i = 0; i < 4; i++) {
    const px = -0.1 + i * 1.45;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.18, 0.36)), darkStoneMat);
    collar.position.set(px, 0.09, -2.95);
    const frostDrift = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.24, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      snowMat
    );
    frostDrift.scale.set(1.2, 0.42, 1.0);
    frostDrift.position.set(px, 0.02, -2.85);
    group.add(collar, frostDrift);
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

  // 2. 雪辙道路两侧风化界石修边（InstancedMesh 单批绘制，勾勒逃亡雪径边界）
  const curbList = [];
  for (let x = -17.5; x <= 17.5; x += 2.35) {
    // 北沿避开西林出口(-1.8)与观望台(1.8)
    if (Math.abs(x + 1.8) > 2.2 && Math.abs(x - 1.8) > 2.6) {
      const nz = -2.42 + (rng() - 0.5) * 0.16;
      curbList.push({ x, y: sampleGroundY(x, nz) + 0.05, z: nz, sx: 0.38 + rng() * 0.24, sy: 0.14 + rng() * 0.08, sz: 0.24 + rng() * 0.12, ry: (rng() - 0.5) * 0.4 });
    }
    // 南沿错落覆雪路缘石
    const sz = 2.94 + (rng() - 0.5) * 0.18;
    curbList.push({ x: x + 0.65, y: sampleGroundY(x + 0.65, sz) + 0.05, z: sz, sx: 0.34 + rng() * 0.26, sy: 0.13 + rng() * 0.08, sz: 0.22 + rng() * 0.12, ry: (rng() - 0.5) * 0.5 });
  }
  buildInst(new THREE.DodecahedronGeometry(0.5, 0), darkStoneMat, curbList, (o, it) => {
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

  // 原场景 18 棵雪松树根接触阴影
  const basePineCoords = [
    [-21.5, -3.4, 1.25], [-17.8, -5.2, 1.15], [-14.2, -4.4, 1.32],
    [-11.4, -6.8, 1.18], [-8.2, -5.4, 1.05], [-5.4, -6.2, 0.96],
    [-15.6, 4.4, 0.92], [-7.4, 4.9, 0.86], [5.8, 4.7, 0.88],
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

  // 1. 寒风中猎猎作响的残破深蓝威斯特利亚旅旗与路标布条（H.createDrapedFabricBanner）
  const bannerSpecs = [
    { x: -5.10, y: 3.12, z: -2.90, ry: 0.14, w: 0.72, h: 1.92, p: '#163a8a', a: '#cbd5e1', emblem: 'crystal', fringe: false },
    { x: 5.70, y: 3.12, z: -2.90, ry: -0.14, w: 0.72, h: 1.92, p: '#163a8a', a: '#cbd5e1', emblem: 'crest', fringe: false },
    { x: 16.55, y: 2.38, z: -2.15, ry: -0.28, w: 0.54, h: 1.48, p: '#1e3a8a', a: '#e2c57e', emblem: 'fleur', fringe: false },
  ];
  // 为东侧路标残旗立一根微斜铁木旗杆
  const eastFlagPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.055, 2.65, 7)), barkMat);
  eastFlagPole.position.set(16.55, 1.25, -2.28);
  eastFlagPole.rotation.z = -0.10;
  group.add(eastFlagPole);
  addGroundedShadow(16.55, -2.28, 0.85, 0.85, 0.38, 'oval');

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: true,
      fringe: bs.fringe,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.z);
    banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 1.15 });
  }

  // 2. 低矮覆雪冷杉灌丛（H.createLayeredFoliageCluster bush + snowPine，柔和衔接石墙与雪丘）
  const bushCoords = [
    [-14.8, -3.15, 1.65, 1.05],
    [-6.6, -3.25, 1.55, 0.96],
    [6.9, -3.25, 1.60, 0.98],
    [13.4, -3.10, 1.68, 1.04],
    [-11.6, 3.85, 1.55, 0.95],
    [-5.8, 4.35, 1.48, 0.92],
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

    // 2. 寒风残破深蓝旅旗剧烈猎猎作响
    const bannerWind = 1.25 + wind * 2.15;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed * 1.35 + ba.phase, bannerWind);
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
