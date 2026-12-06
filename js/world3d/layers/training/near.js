/**
 * js/world3d/layers/training/near.js
 * 公爵府 · 砂地练武场（training）— 前景框景、中景建筑精修与地坪水镜层（R2 / R3 / R4 / R6 / R7）
 *
 * 规范铁律：
 *   - 零 import 语句；统一通过 enhanceNear(THREE, ctx, built) 注入依赖
 *   - 零新增 PointLight；所有新建几何/材质/纹理经 H.createTracker() 管理（严禁把共享 worldTex 塞入 tracker.tex）
 *   - 可逆精修原场景粗糙占位物（蔷薇拱门多面体粉球 → 苍绿藤与雪蓝霜花；火盆硬边圆锥火焰 → 柔光 GLSL 跃动焰舌与火星），dispose() 100% 复原
 *   - R2 前景框景严守 z > walkBounds.maxZ，中央通道与 hero/near/props/far 四机位零遮挡
 *   - R3 后方雪瓷矮墙/连廊拱门解积木化 + 靶场护墙与冰霜斩痕
 *   - R4 3 处冻融湿砂倒影水洼 + 青石压顶修边 + 全场景接触阴影扎根
 *   - update() 零每帧 GC；纯 LF 行尾
 */

function createSoftFlameMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: 0 },
      uIntensity: { value: 1.0 },
      uWind: { value: 0.3 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      uniform float uWind;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = pow(uv.y, 1.45);
        p.x += (sin(uTime * 8.2 + uv.y * 5.0 + uPhase) * 0.08 + uWind * 0.14) * sway;
        p.z += cos(uTime * 6.8 + uv.y * 4.2 + uPhase * 1.3) * 0.05 * sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - vec2(0.5, 0.0);
        float w = mix(0.46, 0.06, pow(vUv.y, 0.85));
        float dx = abs(p.x + sin(vUv.y * 7.5 - uTime * 9.5 + uPhase) * 0.06 * vUv.y);
        float shape = smoothstep(w, w * 0.18, dx) * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.32, vUv.y);
        float flicker = 0.82 + 0.18 * sin(uTime * 13.4 + vUv.y * 9.0 + uPhase);
        vec3 colCore = vec3(1.0, 0.94, 0.72);
        vec3 colMid  = vec3(1.0, 0.62, 0.18);
        vec3 colTip  = vec3(0.92, 0.28, 0.08);
        vec3 col = mix(colMid, colCore, smoothstep(0.35, 0.0, dx) * (1.0 - vUv.y * 0.65));
        col = mix(col, colTip, smoothstep(0.45, 0.95, vUv.y));
        float alpha = clamp(shape * flicker * uIntensity, 0.0, 0.95);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col * (1.1 + 0.35 * uIntensity), alpha);
      }
    `,
  }));
}

/**
 * 柔和羽化冻融湿砂水洼（晴朗干燥时隐藏高镜面水层、仅雨天展开天光倒影与涟漪，零塑料打蜡感）
 */
function createFeatheredSandPuddle(THREE, tracker, {
  radiusX = 1.0,
  radiusZ = 0.6,
  seed = 13,
  baseOpacity = 0.72,
  clearDampOpacity = 0.0,
  y = 0.015,
} = {}) {
  const s1 = ((seed * 1.37) % 6.283);
  const s2 = ((seed * 2.91 + 1.1) % 6.283);
  const s3 = ((seed * 4.13 + 2.4) % 6.283);

  const uniforms = {
    uTime: { value: 0 },
    uRain: { value: 0 },
    uDusk: { value: 0 },
    uNight: { value: 0 },
    uBaseOpacity: { value: baseOpacity },
    uClearDamp: { value: clearDampOpacity },
    uSeeds: { value: new THREE.Vector3(s1, s2, s3) },
    uStepOrigin: { value: new THREE.Vector2(0, 0) },
    uStepAge: { value: 9.9 },
  };

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms,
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
      uniform float uRain;
      uniform float uDusk;
      uniform float uNight;
      uniform float uBaseOpacity;
      uniform float uClearDamp;
      uniform vec3 uSeeds;
      uniform vec2 uStepOrigin;
      uniform float uStepAge;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        float rainGate = smoothstep(0.04, 0.28, uRain);
        if (rainGate < 0.005 && uClearDamp < 0.005) discard;

        vec2 p = (vUv - 0.5) * 2.0;
        float ang = atan(p.y, p.x);
        float organic = 1.0
          + 0.14 * cos(2.0 * ang + uSeeds.x)
          + 0.10 * sin(3.0 * ang + uSeeds.y)
          + 0.05 * cos(5.0 * ang + uSeeds.z);
        float r = length(p) / max(0.35, organic);
        if (r > 1.0) discard;

        // 1. 外圈柔和羽化哑光湿砂浸暗过渡晕（晴天仅极淡桶前泼水微湿印，零高光镜面）
        float dampBand = (1.0 - smoothstep(0.42, 0.98, r));
        float dampStrength = max(uClearDamp, rainGate * (0.28 + uRain * 0.16));
        float dampAlpha = pow(dampBand, 1.65) * dampStrength;
        vec3 dampSandCol = mix(vec3(0.58, 0.51, 0.42), vec3(0.28, 0.33, 0.44), uNight * 0.72);

        // 2. 内圈浅水天光柔和反射与微风涟漪（严格仅在雨天 rainGate > 0 时启用）
        float waterMask = 1.0 - smoothstep(0.34, 0.70, r);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = clamp(0.24 + 0.76 * pow(1.0 - max(0.0, viewDir.y), 2.4), 0.0, 1.0);

        float ripAmp = 0.025 + uRain * 0.095;
        float w1 = sin(vWorldPos.x * 8.5 + vWorldPos.z * 5.2 + uTime * 2.2 + uSeeds.x);
        float w2 = cos(vWorldPos.x * 5.4 - vWorldPos.z * 9.8 - uTime * 2.7 + uSeeds.y);
        float shimmer = 0.5 + 0.5 * (w1 * 0.58 + w2 * 0.42);

        float stepWave = 0.0;
        if (uStepAge < 2.2) {
          float sd = length(p - uStepOrigin);
          float front = uStepAge * 0.65;
          float ring = exp(-pow((sd - front) * 14.0, 2.0));
          stepWave = ring * (1.0 - uStepAge / 2.2) * 0.65;
        }

        vec3 skyZenith = mix(vec3(0.56, 0.76, 0.95), vec3(0.22, 0.34, 0.58), uNight);
        vec3 skyHorizon = mix(vec3(0.95, 0.96, 0.99), vec3(0.96, 0.78, 0.58), uDusk);
        skyHorizon = mix(skyHorizon, vec3(0.38, 0.52, 0.76), uNight);
        float gradT = clamp(vUv.y * 0.75 + 0.15 + (shimmer - 0.5) * ripAmp * 2.2, 0.0, 1.0);
        vec3 skyRefl = mix(skyHorizon, skyZenith, gradT);

        vec3 waterCol = mix(dampSandCol * 0.95, skyRefl, 0.48 + fresnel * 0.42);
        waterCol += vec3(0.95, 0.98, 1.0) * (pow(shimmer, 5.0) * (0.14 + uRain * 0.16) + stepWave * 0.38);

        float waterAlpha = rainGate * waterMask * uBaseOpacity * (0.44 + fresnel * 0.38 + uRain * 0.18 + stepWave * 0.25);
        float totalAlpha = clamp(max(dampAlpha, waterAlpha), 0.0, 0.84);
        vec3 finalCol = mix(dampSandCol, waterCol, clamp(waterAlpha / max(0.001, totalAlpha), 0.0, 1.0));

        if (totalAlpha < 0.006) discard;
        gl_FragColor = vec4(finalCol, totalAlpha);
      }
    `,
  }));

  const geo = tracker.geo(new THREE.PlaneGeometry(radiusX * 2.45, radiusZ * 2.45, 1, 1));
  geo.rotateX(-Math.PI * 0.5);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  mesh.renderOrder = 2;
  mesh.visible = clearDampOpacity > 0.005;

  const group = new THREE.Group();
  group.add(mesh);

  let lastTriggerAt = -99;
  return {
    group,
    mesh,
    material: mat,
    update(elapsed, env) {
      const e = env || {};
      const rVal = typeof e.rainIntensity === 'number' ? e.rainIntensity : 0;
      uniforms.uTime.value = elapsed;
      uniforms.uRain.value = rVal;
      uniforms.uDusk.value = e.duskFactor || 0;
      uniforms.uNight.value = e.nightFactor || 0;
      uniforms.uStepAge.value = Math.min(9.9, Math.max(0, elapsed - lastTriggerAt));
      mesh.visible = rVal > 0.04 || clearDampOpacity > 0.005;
    },
    triggerRipple(lx, lz, elapsed = 0) {
      uniforms.uStepOrigin.value.set(
        THREE.MathUtils.clamp(lx / Math.max(0.2, radiusX), -0.65, 0.65),
        THREE.MathUtils.clamp(lz / Math.max(0.2, radiusZ), -0.65, 0.65)
      );
      lastTriggerAt = elapsed;
      uniforms.uStepAge.value = 0;
    },
  };
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds)
    || (meta && meta.walkBounds)
    || { minX: -18, maxX: 18, minZ: -2.6, maxZ: 3.0 };

  // 共享 PBR 漫反射、法线与粗糙度贴图（严禁塞入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const normAshlar = (worldTex && worldTex.normals && worldTex.normals.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && (worldTex.bumps.walnut || worldTex.bumps.wood)) || null;
  const normWood = (worldTex && worldTex.normals && (worldTex.normals.walnut || worldTex.normals.wood)) || null;
  const roughWood = (worldTex && worldTex.roughness && (worldTex.roughness.walnut || worldTex.roughness.wood)) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;

  const darkPlankSuite = (worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark') : null) || null;
  const warmPlankSuite = (worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('warm') : null) || null;
  const darkPlankMap = (darkPlankSuite && (darkPlankSuite.map || (darkPlankSuite.isTexture ? darkPlankSuite : null))) || null;
  const warmPlankMap = (warmPlankSuite && (warmPlankSuite.map || (warmPlankSuite.isTexture ? warmPlankSuite : null))) || null;
  const limestoneRaw = (worldTex && typeof worldTex.carvedLimestone === 'function' ? worldTex.carvedLimestone('porcelain') : null) || null;
  const limestoneMap = (limestoneRaw && (limestoneRaw.isTexture ? limestoneRaw : limestoneRaw.map)) || null;

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6eef8,
    map: limestoneMap,
    ...(normAshlar ? { normalMap: normAshlar, normalScale: new THREE.Vector2(0.32, 0.32) } : { bumpMap: bumpAshlar, bumpScale: 0.024 }),
    roughnessMap: roughAshlar,
    roughness: 0.62,
    metalness: 0.06,
  }));

  const bluestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa6b8,
    map: limestoneMap,
    ...(normAshlar ? { normalMap: normAshlar, normalScale: new THREE.Vector2(0.40, 0.40) } : { bumpMap: bumpAshlar, bumpScale: 0.028 }),
    roughnessMap: roughAshlar,
    roughness: 0.76,
    metalness: 0.07,
  }));

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: darkPlankMap ? 0x9c7b62 : 0x4b3120,
    map: darkPlankMap,
    ...(normWood ? { normalMap: normWood, normalScale: new THREE.Vector2(0.54, 0.54) } : { bumpMap: bumpWood, bumpScale: 0.022 }),
    roughnessMap: (darkPlankSuite && darkPlankSuite.roughnessMap) || roughWood,
    roughness: 0.74,
    metalness: 0.04,
  }));

  const honeyWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: warmPlankMap ? 0xc29c76 : 0x7d5536,
    map: warmPlankMap,
    ...(normWood ? { normalMap: normWood, normalScale: new THREE.Vector2(0.46, 0.46) } : { bumpMap: bumpWood, bumpScale: 0.018 }),
    roughnessMap: (warmPlankSuite && warmPlankSuite.roughnessMap) || roughWood,
    roughness: 0.70,
    metalness: 0.04,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2533,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.85,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4c270,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.44,
    metalness: 0.16,
  }));

  const sconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: new THREE.Color(0xffca68),
    emissiveIntensity: 0.85,
    roughness: 0.14,
  }));

  const iceSlashMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xb8ebff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.68,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
  }));

  // 可逆隐藏的原场景粗糙/重影网格列表（dispose 时 100% 复原）
  const maskedOriginals = [];
  const maskedSet = new Set();
  function maskOriginal(obj) {
    if (!obj || maskedSet.has(obj)) return;
    maskedSet.add(obj);
    maskedOriginals.push({ obj, prevVisible: obj.visible });
    obj.visible = false;
  }

  // 动态对象收集表
  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const softFlames = [];
  const emberSpecs = [];

  /* ==========================================================================
   * 【零】可逆替换原场景粗糙占位物与双拱重影网格（消除西侧双拱互穿、去亮粉花球、去硬边圆锥火）
   * ========================================================================== */
  const brazierCoords = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const kids = built.group.children;
    for (let i = 0; i < kids.length; i++) {
      const obj = kids[i];
      if (!obj || !obj.isGroup || !obj.position) continue;

      // 1a. 左侧雪瓷连廊拱门 (-18.2, 0, -1.4)：可逆隐藏原石拱门柱/柱础/半圆拱/锁心石（保留门扉、青瓦斜檐、气窗与挂灯光源）
      if (obj.name === 'training_hallway_gate' || (
        Math.abs(obj.position.x - (-18.2)) < 0.35 && Math.abs(obj.position.z - (-1.4)) < 0.35
      )) {
        for (let c = 0; c < obj.children.length; c++) {
          const ch = obj.children[c];
          if (!ch || !ch.isMesh || !ch.geometry) continue;
          const gt = ch.geometry.type;
          const isOrigArchPart =
            ch.name === 'hallway_orig_col'
            || ch.name === 'hallway_orig_base'
            || ch.name === 'hallway_orig_arch'
            || ch.name === 'hallway_orig_keystone'
            || gt === 'TorusGeometry'
            || (gt === 'BoxGeometry' && (
              Math.abs(Math.abs(ch.position.x) - 1.25) < 0.25
              || (Math.abs(ch.position.x) < 0.15 && ch.position.y > 4.4 && ch.position.y < 5.0)
            ));
          if (isOrigArchPart) {
            maskOriginal(ch);
          }
        }
      }

      // 1b. 左前蔷薇拱门 (-18.0, 0, 1.4)：可逆隐藏原石柱/半圆石拱与低模花叶多面体，由精雕哥特花拱无重影接管
      if (obj.name === 'training_garden_arch' || (
        Math.abs(obj.position.x - (-18.0)) < 0.35 && Math.abs(obj.position.z - 1.4) < 0.35
      )) {
        for (let c = 0; c < obj.children.length; c++) {
          const ch = obj.children[c];
          if (!ch || !ch.isMesh || !ch.geometry) continue;
          const gt = ch.geometry.type;
          if (
            ch.name === 'garden_orig_post'
            || ch.name === 'garden_orig_arch'
            || gt === 'IcosahedronGeometry'
            || gt === 'DodecahedronGeometry'
            || gt === 'BoxGeometry'
            || gt === 'TorusGeometry'
          ) {
            maskOriginal(ch);
          }
        }
      }

      // 2. 两座铁艺火盆 (-15.4, 0, -4.5) 与 (14.8, 0, -4.5)：仅隐藏粗糙硬边圆锥火焰（保留铁盆与既有 PointLight）
      if (Math.abs(obj.position.z - (-4.5)) < 0.35 && (
        Math.abs(obj.position.x - (-15.4)) < 0.45 || Math.abs(obj.position.x - 14.8) < 0.45
      )) {
        brazierCoords.push({ x: obj.position.x, z: obj.position.z });
        for (let c = 0; c < obj.children.length; c++) {
          const ch = obj.children[c];
          if (ch && ch.isMesh && ch.geometry && ch.geometry.type === 'ConeGeometry') {
            maskOriginal(ch);
          }
        }
      }
    }
  }

  // 练武场出口精雕透明 RGBA 动漫门牌构造器（plaque_garden_rose / plaque_vesteria_manor）
  function buildTrainingExitPlaque(cnTitle, enTitle, { textureKey = 'plaque_vesteria_manor', width = 1.44, height = 0.72 } = {}) {
    const isBakedTitle = textureKey === 'plaque_garden_rose' || textureKey === 'plaque_sylvia_room';
    const pg = new THREE.Group();
    const baseTex = typeof worldTex?.heraldryTexture === 'function'
      ? worldTex.heraldryTexture(textureKey)
      : (typeof worldTex?.artTexture === 'function' ? worldTex.artTexture(textureKey) : null);
    const planeGeo = tracker.geo(new THREE.PlaneGeometry(width, height));

    if (baseTex) {
      const shadowMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: baseTex,
        color: 0x000000,
        transparent: true,
        opacity: 0.26,
        alphaTest: 0.14,
        depthWrite: false,
      }));
      const shadowMesh = new THREE.Mesh(planeGeo, shadowMat);
      shadowMesh.position.set(0.016, -0.020, -0.016);
      shadowMesh.renderOrder = 1;
      pg.add(shadowMesh);
    }

    const plateMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: baseTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: baseTex,
      emissiveIntensity: 0.14,
      transparent: true,
      alphaTest: 0.14,
      depthWrite: true,
      roughness: 0.46,
      metalness: 0.12,
    }));
    const plateMesh = new THREE.Mesh(planeGeo, plateMat);
    plateMesh.receiveShadow = true;
    pg.add(plateMesh);

    if (!isBakedTitle && (cnTitle || enTitle) && typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 512;
      const g = c.getContext('2d');
      if (g) {
        g.clearRect(0, 0, 1024, 512);
        const cx = 512;
        const maxW = 1024 * 0.72;
        g.save();
        g.translate(cx, 512 * 0.55);
        g.scale(maxW * 0.52, 512 * 0.20);
        const rad = g.createRadialGradient(0, 0, 0.15, 0, 0, 1.0);
        rad.addColorStop(0.0, 'rgba(5, 13, 38, 0.44)');
        rad.addColorStop(0.7, 'rgba(6, 16, 44, 0.20)');
        rad.addColorStop(1.0, 'rgba(6, 16, 44, 0.0)');
        g.fillStyle = rad;
        g.beginPath();
        g.arc(0, 0, 1.0, 0, Math.PI * 2);
        g.fill();
        g.restore();

        g.textAlign = 'center';
        g.textBaseline = 'middle';
        if (cnTitle) {
          g.font = '700 76px "Noto Serif SC", "Songti SC", "Microsoft YaHei", Georgia, serif';
          g.save();
          g.shadowColor = 'rgba(3, 8, 24, 0.95)';
          g.shadowBlur = 10;
          g.shadowOffsetY = 3;
          g.lineJoin = 'round';
          g.lineWidth = 6;
          g.strokeStyle = 'rgba(4, 10, 30, 0.92)';
          g.strokeText(cnTitle, cx, 512 * (enTitle ? 0.468 : 0.525), maxW);
          g.fillStyle = '#fff4cf';
          g.fillText(cnTitle, cx, 512 * (enTitle ? 0.468 : 0.525), maxW);
          g.restore();
        }
        if (enTitle) {
          g.font = '700 30px "Cinzel", Georgia, "Microsoft YaHei", serif';
          g.save();
          g.shadowColor = 'rgba(3, 8, 24, 0.92)';
          g.shadowBlur = 6;
          g.shadowOffsetY = 2;
          g.lineJoin = 'round';
          g.lineWidth = 3.5;
          g.strokeStyle = 'rgba(4, 10, 30, 0.88)';
          g.strokeText(enTitle, cx, 512 * 0.652, maxW * 0.92);
          g.fillStyle = '#cfe8ff';
          g.fillText(enTitle, cx, 512 * 0.652, maxW * 0.92);
          g.restore();
        }
      }
      const textTex = tracker.tex(new THREE.CanvasTexture(c));
      textTex.wrapS = THREE.ClampToEdgeWrapping;
      textTex.wrapT = THREE.ClampToEdgeWrapping;
      if ('SRGBColorSpace' in THREE) textTex.colorSpace = THREE.SRGBColorSpace;
      textTex.anisotropy = 4;
      textTex.needsUpdate = true;
      const textMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: textTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      const textMesh = new THREE.Mesh(planeGeo, textMat);
      textMesh.position.z = 0.014;
      textMesh.renderOrder = 4;
      pg.add(textMesh);
    }
    return pg;
  }

  // 在左前花园石拱门原位换装协调的苍绿藤蔓 + 雪蓝白霜花簇 + 精雕斜角哥特石拱外框 + 「雪瓷玫瑰花园」透明动漫门牌
  const gardenArchFix = new THREE.Group();
  gardenArchFix.position.set(-18.0, 0, 1.4);
  gardenArchFix.rotation.y = Math.PI * 0.5;
  const gardenGothic = H.createExtrudedGothicArch(tracker, {
    width: 2.18,
    height: 4.18,
    frameWidth: 0.24,
    depth: 0.36,
    springRatio: 0.68,
    color: 0xe7eff9,
    accentColor: 0xe4c270,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  const gardenArchPlaque = buildTrainingExitPlaque('雪瓷玫瑰花园', '', {
    textureKey: 'plaque_garden_rose',
    width: 1.32,
    height: 0.66,
  });
  gardenArchPlaque.position.set(0, 4.66, 0.44);
  gardenArchFix.add(gardenGothic, gardenArchPlaque);

  const gardenVineTop = H.createLayeredFoliageCluster(tracker, {
    variant: 'canopy',
    style: 'ivy',
    width: 2.55,
    height: 1.05,
    depth: 0.92,
    layers: 7,
    swayAmp: 0.045,
    seed: 19,
    withShadow: false,
  });
  gardenVineTop.position.set(0, 3.85, 0.14);
  const gardenFrostTop = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.85,
    height: 0.62,
    depth: 0.72,
    layers: 6,
    swayAmp: 0.042,
    seed: 29,
    withShadow: false,
  });
  gardenFrostTop.position.set(0, 3.55, 0.20);
  gardenArchFix.add(gardenVineTop, gardenFrostTop);
  foliageAnimators.push(gardenVineTop, gardenFrostTop);

  [-1.12, 1.12].forEach((sx, idx) => {
    const drape = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.72,
      height: 2.25,
      depth: 0.36,
      layers: 5,
      swayAmp: 0.055,
      seed: 41 + idx * 13,
      withShadow: false,
    });
    drape.position.set(sx, 3.25, 0.22);
    gardenArchFix.add(drape);
    foliageAnimators.push(drape);
  });
  group.add(gardenArchFix);

  // 为两座铁艺火盆换装柔光 GLSL 跃动焰舌与飘升余烬微火星（零新增 PointLight）
  const fallbackBraziers = brazierCoords.length ? brazierCoords : [{ x: -15.4, z: -4.5 }, { x: 14.8, z: -4.5 }];
  const flameGeo = tracker.geo(new THREE.PlaneGeometry(0.76, 1.08, 4, 8));
  flameGeo.translate(0, 0.54, 0);
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const emberGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  const emberMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffd27d,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  fallbackBraziers.forEach((bc, bIdx) => {
    const fg = new THREE.Group();
    fg.position.set(bc.x, 1.34, bc.z);
    for (let k = 0; k < 3; k++) {
      const fMat = createSoftFlameMaterial(THREE, tracker);
      fMat.uniforms.uPhase.value = bIdx * 2.4 + k * 1.85;
      const m = new THREE.Mesh(flameGeo, fMat);
      m.rotation.y = (k / 3) * Math.PI;
      m.scale.set(0.86 + k * 0.08, 0.92 + (k === 1 ? 0.22 : 0), 1);
      fg.add(m);
      softFlames.push(fMat);
    }
    // 火盆碗口柔光暖晕
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffa64d,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.42;
    halo.scale.set(2.05, 2.05, 1);
    fg.add(halo);

    // 6 枚循环升腾的余烬微星
    for (let e = 0; e < 6; e++) {
      const em = new THREE.Mesh(emberGeo, emberMat);
      fg.add(em);
      emberSpecs.push({
        mesh: em,
        phase: bIdx * 3.1 + e * 1.07,
        rad: 0.14 + (e % 3) * 0.09,
        speed: 0.55 + (e % 4) * 0.14,
      });
    }
    group.add(fg);
  });

  /* ==========================================================================
   * 【一】R2 电影级前景框景（严格 z > walkBounds.maxZ = 3.0，严留空中央通道与四机位视野）
   * ========================================================================== */

  // 1. 左右对称包铁硬木演武场立柱与木质武器护栏框架
  function addForegroundTimberFrame(x, z, rotY, hasLantern = true) {
    const frame = new THREE.Group();
    frame.position.set(x, 0, z);
    frame.rotation.y = rotY;

    // 雪瓷雕花青石柱础（吃实地面，杜绝悬浮）
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.36, 0.68)), bluestoneMat);
    plinth.position.y = 0.18;
    plinth.receiveShadow = true;
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.10, 0.76)), porcelainMat);
    plinthCap.position.y = 0.40;
    frame.add(plinth, plinthCap);

    // 主粗壮硬木演武方柱
    const mainPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 5.85, 0.36)), walnutMat);
    mainPost.position.y = 3.30;
    mainPost.castShadow = true;
    frame.add(mainPost);

    // 4 道包铁铆钉箍环 + 顶饰铁帽
    [0.68, 2.15, 3.85, 5.55].forEach((by) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.41, 0.11, 0.41)), ironMat);
      band.position.y = by;
      frame.add(band);
    });
    const postCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.30, 0.34, 4)), ironMat);
    postCap.rotation.y = Math.PI * 0.25;
    postCap.position.y = 6.38;
    frame.add(postCap);

    // 外侧延伸武器护栏框架（向外侧展开 1.55m，绝不侵入中央视线）
    const outerSign = x < 0 ? -1 : 1;
    const sidePost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 1.38, 0.24)), walnutMat);
    sidePost.position.set(outerSign * 1.48, 0.69, 0);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.12, 0.14)), honeyWoodMat);
    railTop.position.set(outerSign * 0.76, 1.18, 0);
    const railMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.09, 0.10)), honeyWoodMat);
    railMid.position.set(outerSign * 0.76, 0.66, 0);
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 1.25, 0.11)), walnutMat);
    brace.position.set(outerSign * 0.48, 4.92, 0);
    brace.rotation.z = outerSign * 0.72;
    const topBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.65, 0.18, 0.22)), walnutMat);
    topBeam.position.set(outerSign * 0.76, 5.55, 0);
    frame.add(sidePost, railTop, railMid, brace, topBeam);

    // 挂在护栏横木上的练习木剑与锻铁栓马环（增加练武场辨识度）
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.018, 6, 14)), ironMat);
    ring.position.set(-outerSign * 0.21, 1.25, 0.12);
    frame.add(ring);

    // 内侧柱身纯自发光演武铁艺小壁灯（零 PointLight，吃前景散景暖光）
    if (hasLantern) {
      const innerSign = -outerSign;
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.05, 0.05)), ironMat);
      arm.position.set(innerSign * 0.28, 3.05, 0.12);
      const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.16, 6)), ironMat);
      hood.position.set(innerSign * 0.42, 3.20, 0.12);
      const crystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.10, 0)), sconceGlowMat);
      crystal.position.set(innerSign * 0.42, 3.04, 0.12);
      frame.add(arm, hood, crystal);
    }

    frame.add(H.createContactShadowDecal(tracker, { width: 1.55, depth: 1.35, opacity: 0.42, shape: 'rect' }));
    group.add(frame);
    return frame;
  }

  // 主画面左右对称前景立柱框架（位于视野最左右边缘外侧，中央 [-6.0, +6.0] 100% 净空不擦右缘）
  addForegroundTimberFrame(-7.25, walkBounds.maxZ + 3.35, 0.48, true);
  addForegroundTimberFrame(7.25, walkBounds.maxZ + 3.35, -0.48, true);
  // 东西远端收边框景立柱（漫游到长廊门与晶碑时延续画框层次）
  addForegroundTimberFrame(-18.6, walkBounds.maxZ + 2.95, 0.44, false);
  addForegroundTimberFrame(18.6, walkBounds.maxZ + 2.95, -0.44, false);

  // 2. InstancedMesh 合批构建工具（前景保留主场景优雅的垂绳木桩，移除重复的双轨围栏）
  const tmpObj = new THREE.Object3D();
  function buildInstanced(geo, mat, list, applyFn) {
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

  // 3. 左右上角斜探入镜的苍松/秋枫手绘枝叶（严格保持苍松冷绿 + 枫琥珀/霜蓝协调配色，绝无亮粉）
  function addOverhangingBough({ rootX, rootY, rootZ, dirSign, styleA, styleB, seedBase, reach = 2.95 }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.32, 0.20),
      new THREE.Vector3(dirSign * reach * 0.38, 0.08, 0.02),
      new THREE.Vector3(dirSign * reach * 0.74, -0.18, -0.18),
      new THREE.Vector3(dirSign * reach, -0.34, -0.32),
    ]);
    pivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainCurve, 12, 0.085, 7, false)), walnutMat));

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.34, 0.06, 0.04),
      new THREE.Vector3(dirSign * reach * 0.66, -0.44, -0.32),
      new THREE.Vector3(dirSign * reach * 0.88, -0.68, -0.42),
    ]);
    pivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subCurve, 9, 0.048, 6, false)), walnutMat));

    const canopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: styleA,
      width: 2.65,
      height: 1.65,
      depth: 1.48,
      layers: 8,
      swayAmp: 0.055,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyA.position.set(dirSign * reach * 0.78, -0.22, -0.22);
    pivot.add(canopyA);
    foliageAnimators.push(canopyA);

    const canopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: styleB,
      width: 2.05,
      height: 1.32,
      depth: 1.25,
      layers: 6,
      swayAmp: 0.060,
      seed: seedBase + 7,
      withShadow: false,
    });
    canopyB.position.set(dirSign * reach * 0.45, -0.52, -0.38);
    pivot.add(canopyB);
    foliageAnimators.push(canopyB);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主景左上/右上斜探苍松与红蓝秋枫（底缘维持 y >= 5.3m，吃足顶角移轴虚化、零挡视野）
  addOverhangingBough({ rootX: -8.35, rootY: 6.95, rootZ: 7.55, dirSign: 1, styleA: 'snowPine', styleB: 'mapleRed', seedBase: 101, reach: 2.95 });
  addOverhangingBough({ rootX: 8.35, rootY: 6.95, rootZ: 7.55, dirSign: -1, styleA: 'snowPine', styleB: 'mapleBlue', seedBase: 201, reach: 2.95 });
  // 东西远端探枝
  addOverhangingBough({ rootX: -20.2, rootY: 6.55, rootZ: 6.65, dirSign: 1, styleA: 'mapleRed', styleB: 'snowPine', seedBase: 301, reach: 2.65 });
  addOverhangingBough({ rootX: 20.2, rootY: 6.55, rootZ: 6.65, dirSign: -1, styleA: 'mapleBlue', styleB: 'snowPine', seedBase: 401, reach: 2.65 });

  /* ==========================================================================
   * 【二】R3 中景公爵府矮墙/拱门立面解积木化 & 靶场护墙与冰霜斩痕精修
   * ========================================================================== */

  // 1. 左侧雪瓷连廊拱门（hallwayGate @ -18.2, -1.4，严密贴紧门扉/气窗/矮石墙与青瓦斜檐，零缝隙无重影）
  const hallwayGothic = H.createExtrudedGothicArch(tracker, {
    width: 1.96,
    height: 5.04,
    frameWidth: 0.48,
    depth: 0.68,
    springRatio: 0.70,
    color: 0xeaf1fa,
    accentColor: 0xe4c270,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  hallwayGothic.position.set(-18.20, 0.0, -1.4);
  hallwayGothic.rotation.y = Math.PI * 0.5;
  const hallwayGatePlaque = buildTrainingExitPlaque('公爵府长廊', 'GRAND HALLWAY', {
    textureKey: 'plaque_vesteria_manor',
    width: 1.44,
    height: 0.72,
  });
  hallwayGatePlaque.position.set(0, 5.56, 0.74);
  hallwayGothic.add(hallwayGatePlaque);
  group.add(hallwayGothic);

  // 2. 后方雪瓷矮墙方柱索引（保留统一纯石雕刻立柱与壁龛建筑，零叠加 Z-fighting 领箍与冲突盲拱）
  const pillarXs = [-18.2, -13.2, -8.2, -3.2, 1.8, 6.8, 11.8, 16.8];

  // 3. 右侧演武凝神晶碑（17.5, -0.2）四周低矮雕花符文护角石墩（零挡出口）
  const cornerAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  const cornerPostGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.18, 0.78, 6));
  const cornerGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.09, 0));
  for (let i = 0; i < cornerAngles.length; i++) {
    const a = cornerAngles[i];
    const cx = 17.5 + Math.cos(a) * 2.15;
    const cz = -0.2 + Math.sin(a) * 2.15;
    const cp = new THREE.Mesh(cornerPostGeo, porcelainMat);
    cp.position.set(cx, 0.39, cz);
    const cg = new THREE.Mesh(cornerGemGeo, iceSlashMat);
    cg.position.set(cx, 0.90, cz);
    group.add(cp, cg);
  }

  // 4. 靶场低矮精雕格栅实木防箭挡墙（压低至 1.34m 并后退至 z = -4.46，与前方木桩/冰靶及后方路灯双侧留足净空拉开层次感！）
  const rangeWall = new THREE.Group();
  rangeWall.name = 'training_range_wall';
  rangeWall.position.set(7.6, 0, -4.46);

  // 倒角条石基础勒脚
  const rwPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.52, 0.18, 0.24)), bluestoneMat);
  rwPlinth.position.y = 0.09;
  rwPlinth.receiveShadow = true;
  const rwSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.60, 0.055, 0.26)), porcelainMat);
  rwSill.position.y = 0.205;
  rangeWall.add(rwPlinth, rwSill);

  // 5 根粗壮硬木立柱 + 底部锻铁柱靴 + 顶帽箍（压低至总檐高 ~1.34m，绝不与上方冰靶抢戏）
  const rwPostXs = [-2.52, -1.26, 0, 1.26, 2.52];
  const rwPostGeo = tracker.geo(new THREE.BoxGeometry(0.15, 1.00, 0.16));
  const rwShoeGeo = tracker.geo(new THREE.BoxGeometry(0.19, 0.12, 0.20));
  const rwStrapGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.92, 0.030));
  const rwBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.042, 6));
  rwBoltGeo.rotateX(Math.PI * 0.5);

  rwPostXs.forEach((rx) => {
    const post = new THREE.Mesh(rwPostGeo, walnutMat);
    post.position.set(rx, 0.72, 0);
    post.castShadow = true;
    post.receiveShadow = true;
    const shoe = new THREE.Mesh(rwShoeGeo, ironMat);
    shoe.position.set(rx, 0.28, 0);
    const strap = new THREE.Mesh(rwStrapGeo, ironMat);
    strap.position.set(rx, 0.72, 0.084);
    rangeWall.add(post, shoe, strap);
    [0.38, 0.72, 1.06].forEach((by) => {
      const bolt = new THREE.Mesh(rwBoltGeo, goldMat);
      bolt.position.set(rx, by, 0.098);
      rangeWall.add(bolt);
    });
  });

  // 5 道交错实木板条墙板（保留透气缝隙与厚实木纹，克制压低高度突出前方靶桩与魔力冰靶）
  const plankGeo = tracker.geo(new THREE.BoxGeometry(5.16, 0.145, 0.085));
  for (let p = 0; p < 5; p++) {
    const plank = new THREE.Mesh(plankGeo, p % 2 === 0 ? honeyWoodMat : walnutMat);
    plank.position.set(0, 0.34 + p * 0.172, 0.0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    rangeWall.add(plank);
  }
  // 背面 2 段对角斜撑防冲击木梁
  [-1.26, 1.26].forEach((bx) => {
    const diag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.075, 0.055)), walnutMat);
    diag.position.set(bx, 0.72, -0.068);
    diag.rotation.z = bx < 0 ? 0.38 : -0.38;
    rangeWall.add(diag);
  });

  // 顶部紧凑双坡人字木质防雨屋檐（檐顶止于 y = 1.35m，前后半深严格 <= 0.22m 避让路灯与木桩）
  const eavePlateGeo = tracker.geo(new THREE.BoxGeometry(5.64, 0.054, 0.23));
  const eaveFront = new THREE.Mesh(eavePlateGeo, walnutMat);
  eaveFront.position.set(0, 1.255, 0.095);
  eaveFront.rotation.x = 0.34;
  eaveFront.castShadow = true;
  const eaveBack = new THREE.Mesh(eavePlateGeo, walnutMat);
  eaveBack.position.set(0, 1.255, -0.095);
  eaveBack.rotation.x = -0.34;
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.70, 0.072, 0.09)), honeyWoodMat);
  ridgeBeam.position.set(0, 1.315, 0);
  const ridgeIron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.72, 0.036, 0.060)), ironMat);
  ridgeIron.position.set(0, 1.352, 0);
  rangeWall.add(eaveFront, eaveBack, ridgeBeam, ridgeIron);

  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.18, 0.20));
  rwPostXs.forEach((rx) => {
    const corb = new THREE.Mesh(corbelGeo, honeyWoodMat);
    corb.position.set(rx, 1.15, 0.10);
    corb.rotation.x = 0.45;
    rangeWall.add(corb);
  });

  rangeWall.add(H.createContactShadowDecal(tracker, { width: 5.95, depth: 0.72, opacity: 0.34, shape: 'rect' }));
  group.add(rangeWall);

  // 为 3 座靶桩（x: 5.8, 7.6, 9.4, z: -3.65）脚底撒落自然刨木屑（冰霜斩痕已精细手绘至高分靶面贴图）
  const stakeXs = [5.8, 7.6, 9.4];
  const chipGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.020, 0.034));
  const chipList = [];
  for (let i = 0; i < stakeXs.length; i++) {
    const sx = stakeXs[i];
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2 + i * 0.7;
      const r = 0.34 + (k % 3) * 0.16;
      chipList.push({
        x: sx + Math.cos(ang) * r,
        y: 0.014,
        z: -3.65 + Math.sin(ang) * r,
        ry: ang * 1.7,
        sc: 0.72 + (k % 3) * 0.32,
      });
    }
  }
  buildInstanced(chipGeo, honeyWoodMat, chipList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0.12, it.ry, 0.08);
    o.scale.setScalar(it.sc);
  });

  /* ==========================================================================
   * 【三】R4 东西出口嵌入式石踏板、3 处柔边冻融湿砂水洼与全场景接触阴影扎根
   * ========================================================================== */

  // 1. 东西出口方向嵌入式青石步道踏板（保留主场景统一倒角石边，彻底消除斑马条纹叠加）
  const steppingStones = [];
  [
    [-16.4, -1.4], [-15.2, -1.2], [-16.2, 1.4], [-15.0, 1.3],
    [15.4, 0.0], [14.1, 0.1],
  ].forEach(([sx, sz]) => {
    steppingStones.push({ x: sx, y: 0.012, z: sz, sx: 1.04, sy: 0.032, sz: 0.80 });
  });
  buildInstanced(new THREE.BoxGeometry(1, 1, 1), bluestoneMat, steppingStones, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });

  // 2. 3 处雨天羽化湿砂水洼（晴朗干燥时 0 镜面水反光，仅饮水木桶前留一抹极克制哑光湿砂印，雨天全数浮现天光涟漪）
  const puddleConfigs = [
    // 水洼 1：雷纳德饮水木桶前微湿砂印（晴天仅极淡哑光暗砂印 0.20，雨天展开倒影水洼）
    { x: -2.35, z: 2.58, rx: 0.72, rz: 0.42, baseOp: 0.64, clearDamp: 0.20, seed: 13 },
    // 水洼 2：水冰测力石墩前雨天积水洼（晴朗清晨严格隐藏，杜绝打蜡反光）
    { x: 2.38,  z: -2.90, rx: 1.08, rz: 0.56, baseOp: 0.66, clearDamp: 0.0, seed: 29 },
    // 水洼 3：冰靶区雨天积水洼（晴朗清晨严格隐藏）
    { x: 7.55,  z: -2.20, rx: 1.12, rz: 0.58, baseOp: 0.64, clearDamp: 0.0, seed: 47 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = createFeatheredSandPuddle(THREE, tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      baseOpacity: pc.baseOp,
      clearDampOpacity: pc.clearDamp,
      seed: pc.seed,
      y: 0.015,
    });
    puddle.group.position.set(pc.x, 0, pc.z);
    group.add(puddle.group);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 3. 全场景接触阴影扎根（坐标与优化后的靶桩、稻草人、路灯与红衣角色双靴核心 Contact AO 100% 对齐）
  function addShadow(x, z, w, d, opacity = 0.40, shape = 'oval', y = 0.010, color = 0x0e1828) {
    const sh = H.createContactShadowDecal(tracker, { width: w, depth: d, opacity, y, shape, color });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 红衣角色贝阿特丽丝（-3.6, -0.8）双靴正下方核心 Contact AO 阴影补强（对齐主角接地权重，亮白砂地零发飘）
  addShadow(-3.60, -0.80, 1.32, 0.70, 0.34, 'oval', 0.012, 0x101c2e);
  addShadow(-3.60, -0.80, 0.84, 0.40, 0.56, 'oval', 0.014, 0x0a1322);
  addShadow(-3.75, -0.79, 0.36, 0.24, 0.68, 'oval', 0.016, 0x070e1a); // 左靴底核心 AO
  addShadow(-3.45, -0.79, 0.36, 0.24, 0.68, 'oval', 0.016, 0x070e1a); // 右靴底核心 AO

  // 3 座包铁木桩靶座 + 稻草人靶与木人桩（坐标与 scenes/training.js 同步）
  stakeXs.forEach((sx) => addShadow(sx, -3.65, 1.28, 1.28, 0.42, 'oval'));
  addShadow(11.40, -3.45, 1.18, 1.18, 0.40, 'oval');
  addShadow(13.45, -3.65, 1.26, 1.26, 0.40, 'oval');
  // 双层兵器架主体 + 分离排布的蓝鸢盾与圆盾 + 剑鞘桶 + 沙袋
  addShadow(-7.8, -3.6, 3.45, 1.55, 0.42, 'rect');
  addShadow(-9.64, -3.36, 1.02, 0.84, 0.40, 'oval');
  addShadow(-10.50, -3.18, 0.96, 0.80, 0.38, 'oval');
  addShadow(-5.65, -3.38, 1.48, 1.05, 0.38, 'oval');
  // 3 座魔力测力石墩
  [-0.6, 1.4, 3.4].forEach((mx) => addShadow(mx, -4.2, 1.58, 1.58, 0.42, 'oval'));
  // 雷纳德长椅与矮凳
  addShadow(-11.6, -2.2, 2.55, 1.28, 0.42, 'rect');
  addShadow(-12.95, -2.05, 0.96, 0.84, 0.36, 'rect');
  // 4 根高杆旗杆（错开路灯的开间后侧） + 4 盏柱位北墙路灯 + 2 座火盆
  [-10.7, -5.7, 4.3, 14.3].forEach((fx) => addShadow(fx, -6.02, 0.92, 0.92, 0.34, 'oval'));
  [-13.2, -8.2, 6.8, 15.95].forEach((lx) => addShadow(lx, -4.96, 1.02, 1.02, 0.36, 'oval'));
  [-15.4, 14.8].forEach((bx) => addShadow(bx, -4.5, 1.35, 1.35, 0.40, 'oval'));
  // 后墙方柱 + 左右出口门柱 + 右侧凝神晶碑底座
  pillarXs.forEach((px) => addShadow(px, -5.35, 1.24, 1.08, 0.38, 'rect'));
  addShadow(-17.85, -1.4, 1.65, 3.45, 0.40, 'rect');
  addShadow(-17.85, 1.4, 1.25, 2.95, 0.38, 'rect');
  addShadow(17.5, -0.2, 4.95, 4.95, 0.36, 'oval');

  /* ==========================================================================
   * 【四】R6 皇家蓝淡金平墙垂挂纹章旗与场边苍松灌木 + R7 晨光砂尘与微冰晶尘
   * ========================================================================== */

  // 1. 4 面维斯特利亚家族官方 GPT 矮墙垂挂演武纹章旗（H.createHeraldicBannerMesh：banner_vesteria_hallway 与 crest_vesteria_master 交错，零穿墙零垂地）
  const wallBannerXs = [-12.05, -4.45, -1.95, 13.05];
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.036, 0.18));
  const bracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.07, 0.025));
  for (let i = 0; i < wallBannerXs.length; i++) {
    const bx = wallBannerXs[i];
    const isCrest = i % 2 === 1;
    const plate = new THREE.Mesh(bracketPlateGeo, ironMat);
    plate.position.set(bx, 1.44, -5.27);
    const armL = new THREE.Mesh(bracketArmGeo, ironMat);
    armL.position.set(bx - 0.17, 1.44, -5.19);
    const armR = new THREE.Mesh(bracketArmGeo, ironMat);
    armR.position.set(bx + 0.17, 1.44, -5.19);
    group.add(plate, armL, armR);

    let b = null;
    const wallBannerKey = i === 0
      ? 'banner_vesteria_hallway'
      : i === 1
        ? 'banner_asra_combat'
        : i === 2
          ? 'crest_vesteria_master'
          : 'banner_vesteria_hallway';
    const isSquareCrest = wallBannerKey === 'crest_vesteria_master';
    if (typeof H.createHeraldicBannerMesh === 'function') {
      b = H.createHeraldicBannerMesh(tracker, {
        textureKey: wallBannerKey,
        width: isSquareCrest ? 0.54 : 0.44,
        height: isSquareCrest ? 0.56 : 0.86,
        hemStyle: 'straight',
        pleats: 2,
        foldDepth: 0.024,
        withRod: true,
        withFringe: false,
        withBrackets: false,
        goldColor: 0xe6c572,
        anchor: 'top',
      });
    } else {
      b = H.createDrapedFabricBanner(tracker, {
        style: 'banner',
        width: isSquareCrest ? 0.52 : 0.42,
        height: isSquareCrest ? 0.56 : 0.86,
        primaryColor: isSquareCrest ? '#1e40af' : '#1658eb',
        accentColor: '#e6c572',
        emblem: isSquareCrest ? 'crest' : 'crystal',
        swallowtail: false,
        fringe: false,
        withRod: true,
        anchor: 'top',
      });
    }
    b.position.set(bx, 1.41, -5.10);
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 1.15 });
  }

  // 2. 场边拐角苍松冷绿与秋枫低矮灌丛（严禁突兀亮粉，保持冷松绿+霜蓝+枫琥珀统一色盘）
  const cornerBushes = [
    { x: -16.4, z: -4.85, style: 'snowPine', w: 1.65, h: 1.12, seed: 511 },
    { x: 13.0,  z: -4.95, style: 'snowPine', w: 1.72, h: 1.15, seed: 523 },
    { x: -15.6, z: 4.35,  style: 'ivy',      w: 1.55, h: 0.92, seed: 537 },
    { x: 15.6,  z: 4.35,  style: 'frostBloom', w: 1.55, h: 0.92, seed: 549 },
    { x: -5.8,  z: 5.75,  style: 'snowPine', w: 1.45, h: 0.95, seed: 561 },
    { x: 5.8,   z: 5.75,  style: 'mapleRed', w: 1.45, h: 0.92, seed: 573 },
  ];
  for (let i = 0; i < cornerBushes.length; i++) {
    const cb = cornerBushes[i];
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: cb.style,
      width: cb.w,
      height: cb.h,
      depth: 1.12,
      layers: 6,
      swayAmp: 0.042,
      seed: cb.seed,
      withShadow: true,
    });
    bush.position.set(cb.x, 0, cb.z);
    group.add(bush);
    foliageAnimators.push(bush);
  }

  // 3. 4 组体积光尘（R7 晨光砂尘与微冰晶尘）
  const dustConfigs = [
    // 中央演武沙地晨曦金光尘
    {
      x: 0.0, y: 2.95, z: -0.6, rz: -0.22,
      opts: { count: 84, width: 10.5, height: 5.4, depth: 5.8, colors: [0xffe9a8, 0xfff8e6, 0x93c5fd, 0xbae6fd], size: 20, opacity: 0.68, speed: 0.30, seed: 701 },
    },
    // 冰水测力石墩与冰靶区冰青霜尘
    {
      x: 5.4, y: 2.55, z: -2.8, rz: -0.16,
      opts: { count: 68, width: 8.8, height: 4.6, depth: 4.2, colors: [0x7dd3fc, 0xbae6fd, 0xe0f2fe, 0xffe9a8], size: 19, opacity: 0.72, speed: 0.34, seed: 702 },
    },
    // 西侧长椅与兵器架树荫暖金砂尘
    {
      x: -9.6, y: 2.65, z: -1.8, rz: -0.24,
      opts: { count: 62, width: 7.8, height: 4.6, depth: 4.4, colors: [0xffdf9e, 0xfff4d4, 0xfdba74], size: 19, opacity: 0.64, speed: 0.28, seed: 703 },
    },
    // 右侧凝神晶碑寒晶微光尘
    {
      x: 15.8, y: 3.15, z: -0.4, rz: 0.14,
      opts: { count: 56, width: 4.8, height: 5.8, depth: 4.4, colors: [0x7dd3fc, 0x38bdf8, 0xf0f9ff], size: 21, opacity: 0.74, speed: 0.36, seed: 704 },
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
   * 【五】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.34;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景铁艺小壁灯与靶面冰霜剑痕光泽微颤（常规 <= 1.15，闪电瞬间 <= 1.45 防过曝烧白）
    const sconceBase = Math.min(
      1.15,
      0.56 + dusk * 0.24 + night * 0.48 + Math.sin(elapsed * 2.5) * 0.06
    );
    sconceGlowMat.emissiveIntensity = Math.min(1.45, sconceBase + lightning * 0.30);
    iceSlashMat.emissiveIntensity = Math.min(1.15, 0.56 + night * 0.45 + Math.sin(elapsed * 2.2) * 0.10);

    // 2. 替换后的火盆柔光 GLSL 焰舌与余烬火星更新
    const flameBoost = 0.82 + dusk * 0.32 + night * 0.52 - rain * 0.18;
    for (let i = 0; i < softFlames.length; i++) {
      const fm = softFlames[i];
      fm.uniforms.uTime.value = elapsed;
      fm.uniforms.uWind.value = wind;
      fm.uniforms.uIntensity.value = Math.max(0.45, flameBoost);
    }
    for (let i = 0; i < emberSpecs.length; i++) {
      const es = emberSpecs[i];
      const cyc = (elapsed * es.speed + es.phase) % 1.0;
      const a = elapsed * 2.1 + es.phase * 3.0;
      es.mesh.position.set(
        Math.cos(a) * es.rad * (1.0 + cyc * 0.9) + wind * cyc * 0.32,
        0.18 + cyc * 1.48,
        Math.sin(a) * es.rad * (1.0 + cyc * 0.9)
      );
      const sc = Math.sin(cyc * Math.PI) * 1.15;
      es.mesh.scale.setScalar(Math.max(0.01, sc));
    }

    // 3. 前景与中景叶簇、探枝随风轻摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.014 + wind * 0.030;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.15 + wind * 1.30) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.88 + bs.seed) * boughAmp * 0.42;
    }

    // 4. 矮墙维斯特利亚 GPT 纹章旗随风翻卷
    const bannerStrength = 0.45 + wind * 1.45;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      if (ba.banner && typeof ba.banner.sway === 'function') {
        ba.banner.sway(elapsed + ba.phase, bannerStrength);
      }
    }

    // 5. 3 处冻融湿砂水洼：雨势涟漪 + 主角踏水微澜
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.42) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.92) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65, elapsed);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 6. 晨光砂尘与微冰晶尘漂浮
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedOriginals.length; i++) {
      try {
        maskedOriginals[i].obj.visible = maskedOriginals[i].prevVisible;
      } catch (_) {}
    }
    maskedOriginals.length = 0;
    maskedSet.clear();
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    for (let i = 0; i < bannerAnimators.length; i++) {
      if (bannerAnimators[i].banner && typeof bannerAnimators[i].banner.dispose === 'function') {
        bannerAnimators[i].banner.dispose();
      }
    }
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    softFlames.length = 0;
    emberSpecs.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
