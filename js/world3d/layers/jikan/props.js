/**
 * js/world3d/layers/jikan/props.js
 * 澄岚镇 · 霁馆剑道庭院（jikan）细致物品景、可逆精修与故事微交互层（R4 / R5 / R6 / R7 / R8 / R9 / R10）
 *
 * 严格零 import、零新增 PointLight、不与既有 4 出口/5 交互/NPC 冲突：
 *   1. 可逆替换粗糙占位（dispose 100% 复原）：
 *      - 替换 jikan.js 硬圆锥地炉火苗与神龛/茶桌烛焰为多层柔边 GLSL 暖焰、车削泪滴焰心与火星粒子
 *      - 替换后院 4 株雪梅树低模二十面体花团为通透手绘 H.createLayeredFoliageCluster 寒梅花冠，让远景露头
 *   2. R5 英雄级核心细致物品景：
 *      - 3 盏精雕庭院暖灯柱（H.createCarvedLanternPost，withLight: false，暖琥珀光晕与地面反光碟片）
 *      - 定制物①：三层精雕胡桃木剑道练木架（白蜡木刀/红橡木刀/竹刀 + 车削剑格柄头 + 系带靛蓝剑袋）
 *      - 定制物②：缘侧木阶雪瓷茶盘小景（矮漆几 + H.createTeaServiceSet + H.createDetailedBookstack + 坐垫）
 *      - 定制物③：霁馆花梨立轴画框屏架（H.createOrnateFramePainting + 梅雪短轴）与前檐草叶风铃和纸短册
 *   3. R6 次级微细节：苔石蹲踞水钵、落雪庭石组、霜花/矮梅灌丛、积雪/落瓣/砾石/青苔地面散落
 *   4. R8 2 处原著澄岚霁馆克制轻小说风 [E] 微交互（带 FloorMarker、3D 演出、音效与柔光脉冲）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 檐下草叶风铃和纸短册 CanvasTexture（由 tracker.tex 托管释放） */
function createTanzakuStripTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 320);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 0, 320);
  bg.addColorStop(0, '#f4f9ff');
  bg.addColorStop(0.55, '#e8f3fb');
  bg.addColorStop(1, '#d9ebe4');
  g.fillStyle = bg;
  g.fillRect(0, 0, 128, 320);

  // 靛蓝雪纹边框与右上寒梅剪影
  g.strokeStyle = '#3b6ea5';
  g.lineWidth = 4;
  g.strokeRect(8, 8, 112, 304);
  g.strokeStyle = 'rgba(212, 172, 88, 0.72)';
  g.lineWidth = 1.6;
  g.strokeRect(14, 14, 100, 292);

  g.fillStyle = 'rgba(225, 29, 72, 0.25)';
  g.beginPath();
  g.arc(92, 54, 14, 0, Math.PI * 2);
  g.arc(102, 72, 9, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = '#1b365d';
  g.font = 'bold 28px "STKaiti", "KaiTi", Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  ['雪', '霁', '风', '清', '澄', '岚', '安'].forEach((ch, idx) => {
    g.fillText(ch, 64, 48 + idx * 36);
  });

  // 朱红小印
  g.fillStyle = '#b91c1c';
  g.fillRect(52, 282, 24, 18);
  g.fillStyle = '#fef3c7';
  g.font = 'bold 12px serif';
  g.fillText('霁', 64, 292);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 廊间梅雪清咏立轴小笺 CanvasTexture */
function createPlumPoemScrollTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 512);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  g.fillStyle = '#d6ccb8';
  g.fillRect(0, 0, 256, 512);
  g.strokeStyle = '#7e6a4b';
  g.lineWidth = 5;
  g.strokeRect(12, 18, 232, 476);

  const paper = g.createLinearGradient(0, 30, 0, 482);
  paper.addColorStop(0, '#f7f3e8');
  paper.addColorStop(1, '#e7decb');
  g.fillStyle = paper;
  g.fillRect(22, 30, 212, 452);

  // 淡青远雪坡与斜枝红梅
  g.fillStyle = 'rgba(100, 138, 178, 0.22)';
  g.beginPath();
  g.moveTo(22, 360);
  g.quadraticCurveTo(128, 305, 234, 345);
  g.lineTo(234, 482);
  g.lineTo(22, 482);
  g.closePath();
  g.fill();

  g.strokeStyle = '#33221d';
  g.lineWidth = 3.5;
  g.beginPath();
  g.moveTo(234, 140);
  g.quadraticCurveTo(165, 175, 118, 224);
  g.moveTo(168, 172);
  g.quadraticCurveTo(152, 130, 128, 112);
  g.stroke();

  [[122, 222], [150, 192], [178, 168], [134, 118], [160, 138]].forEach(([mx, my]) => {
    g.fillStyle = '#be123c';
    g.beginPath();
    g.arc(mx, my, 6.5, 0, Math.PI * 2);
    g.fill();
  });

  g.fillStyle = '#1e293b';
  g.font = 'bold 34px "STKaiti", "KaiTi", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  ['寒', '梅', '映', '雪', '剑', '心', '澄'].forEach((ch, idx) => {
    g.fillText(ch, 78, 92 + idx * 46);
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'jikan_layer_props';

  // 可逆复原队列与安全延迟事件队列（dispose 时 100% 复原、零泄漏）
  const restorers = [];
  const scheduledEvents = [];
  function hideReversibly(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      obj.visible = prev;
    });
  }
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  function cloneTexRepeat(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // PBR 凹凸/粗糙度贴图引用（绝不传入 tracker.tex）
  const bumpWalnut = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughWalnut = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpTapestry = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTexRepeat(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTexRepeat(worldTex.woodPlanks('warm').map, 1.4, 1.4)
    : null;

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3f281b,
    map: darkPlankMap,
    bumpMap: bumpWalnut,
    bumpScale: 0.016,
    roughnessMap: roughWalnut,
    roughness: 0.62,
    metalness: 0.05,
  }));

  const darkLacquerMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x221614,
    roughness: 0.24,
    metalness: 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  }));

  const ashWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6d5b2,
    map: warmPlankMap,
    bumpMap: bumpWalnut,
    bumpScale: 0.010,
    roughness: 0.42,
    metalness: 0.04,
  }));

  const redOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e5632,
    bumpMap: bumpWalnut,
    bumpScale: 0.012,
    roughness: 0.50,
    metalness: 0.05,
  }));

  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9bf7a,
    roughness: 0.46,
    metalness: 0.05,
  }));

  const wrapIvoryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4eee0,
    bumpMap: bumpTapestry,
    bumpScale: 0.012,
    roughness: 0.84,
  }));

  const indigoClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1f3a68,
    bumpMap: bumpTapestry,
    bumpScale: 0.016,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const crimsonCordMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9f1239,
    roughness: 0.70,
  }));

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf2f7fd,
    roughness: 0.24,
    metalness: 0.04,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb35e,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x768496,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.82,
    metalness: 0.06,
  }));

  const snowDustMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    roughness: 0.50,
    clearcoat: 0.26,
    clearcoatRoughness: 0.44,
  }));

  const mossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3c6945,
    roughness: 0.92,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];

  /* ==========================================================================
   * 【一】总控 1080p 审图即时纠偏：可逆替换硬圆锥火焰 & 粗糙二十面体梅花团
   * ========================================================================== */
  let replacedFlameCones = 0;
  let replacedPlumPuffs = 0;
  let trackedHearthLight = null;

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const wp = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;
      if (obj.isPointLight) {
        obj.getWorldPosition(wp);
        if (Math.hypot(wp.x - 1.2, wp.z - (-2.25)) < 1.2) {
          trackedHearthLight = obj;
        }
        return;
      }
      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(wp);

      // (a) 替换地炉硬圆锥火苗 (1.2, 0.35, -2.95) & 神龛/茶桌硬圆锥烛焰
      if (gType === 'ConeGeometry' && obj.material && obj.material.isMeshBasicMaterial) {
        const nearHearth = Math.hypot(wp.x - 1.2, wp.z - (-2.95)) < 0.7 && wp.y > 0.15 && wp.y < 0.85;
        const nearShrineCandle = Math.abs(Math.abs(wp.x) - 0.36) < 0.12 && Math.abs(wp.z - (-4.55)) < 0.15 && wp.y > 0.9 && wp.y < 1.45;
        const nearTableCandle = Math.hypot(wp.x - 2.36, wp.z - (-2.99)) < 0.25 && wp.y > 0.45 && wp.y < 0.9;
        if (nearHearth || nearShrineCandle || nearTableCandle) {
          hideReversibly(obj);
          replacedFlameCones++;
          return;
        }
      }

      // (b) 替换后院 4 株雪梅树的粗糙二十面体花团与积雪球 (z < -7.4, y > 1.5, detail === 1)
      if (gType === 'IcosahedronGeometry' && params.detail === 1 && wp.z < -7.4 && wp.y > 1.5) {
        hideReversibly(obj);
        replacedPlumPuffs++;
      }
    });
  }

  // 1a. 多层柔和体积地炉暖焰（GLSL 羽化火舌 + 车削泪滴焰心 + 暖晕光环 + 18 枚上升火星）
  const hearthFlameGroup = new THREE.Group();
  hearthFlameGroup.position.set(1.2, 0.22, -2.95);
  group.add(hearthFlameGroup);

  const flameShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 7.5 + p.y * 8.0 + position.x * 5.0) * 0.045 * uv.y * uBoost;
        p.x += sway;
        p.z += cos(uTime * 6.2 + p.y * 7.0) * 0.032 * uv.y * uBoost;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - vec2(0.5, 0.12);
        float rx = c.x * (2.25 + vUv.y * 1.45);
        float ry = (vUv.y - 0.26) * 1.38;
        float r = length(vec2(rx, ry));
        float wave = 0.08 * sin(vUv.y * 11.0 - uTime * 9.5 + vUv.x * 6.0);
        float shape = smoothstep(0.68 + wave, 0.05, r) * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.62, vUv.y);
        vec3 outerCol = vec3(1.0, 0.34, 0.08);
        vec3 midCol = vec3(1.0, 0.72, 0.24);
        vec3 coreCol = vec3(1.0, 0.96, 0.78);
        vec3 col = mix(outerCol, midCol, smoothstep(0.08, 0.45, shape));
        col = mix(col, coreCol, smoothstep(0.45, 0.82, shape));
        float alpha = clamp(shape * 0.88 * uBoost, 0.0, 0.95);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const flameBladeGeo = tracker.geo(new THREE.PlaneGeometry(0.48, 0.62, 6, 8));
  flameBladeGeo.translate(0, 0.28, 0);
  const flameTongues = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(flameBladeGeo, flameShaderMat);
    m.rotation.y = (i / 4) * Math.PI + 0.2;
    const sc = i === 0 ? 1.05 : 0.78 + (i % 2) * 0.14;
    m.scale.set(sc, sc, sc);
    m.position.set((i - 1.5) * 0.055, 0, ((i % 2) - 0.5) * 0.05);
    hearthFlameGroup.add(m);
    flameTongues.push(m);
  }

  // 车削泪滴内焰核 + 柔和地炉光晕精灵
  const teardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.05),
    new THREE.Vector2(0.075, 0.13),
    new THREE.Vector2(0.044, 0.23),
    new THREE.Vector2(0.014, 0.31),
    new THREE.Vector2(0.002, 0.34),
  ], 10));
  const teardropCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffe8a6,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthCore = new THREE.Mesh(teardropGeo, teardropCoreMat);
  hearthCore.position.y = 0.02;
  hearthFlameGroup.add(hearthCore);

  const hearthHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffa64d,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthHalo = new THREE.Sprite(hearthHaloMat);
  hearthHalo.position.set(0, 0.30, 0);
  hearthHalo.scale.set(1.65, 1.45, 1);
  hearthFlameGroup.add(hearthHalo);

  // 18 枚上升火星微粒（零 GC BufferGeometry）
  const emberCount = 18;
  const emberPos = new Float32Array(emberCount * 3);
  const emberPhase = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberPhase[i] = i / emberCount;
    emberPos[i * 3] = 0;
    emberPos[i * 3 + 1] = 0.2;
    emberPos[i * 3 + 2] = 0;
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = tracker.mat(new THREE.PointsMaterial({
    map: glowDiscTex,
    color: 0xffb347,
    size: 0.12,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  hearthFlameGroup.add(new THREE.Points(emberGeo, emberMat));

  // 1b. 神龛双烛与茶桌小烛柔和泪滴暖焰替身
  const smallCandleFlames = [];
  const candleDropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.018, 0.02),
    new THREE.Vector2(0.016, 0.055),
    new THREE.Vector2(0.005, 0.095),
    new THREE.Vector2(0.001, 0.11),
  ], 8));
  const candleCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));

  [
    { x: -0.36, y: 1.095, z: -4.55, sc: 1.0 },
    { x: 0.36, y: 1.095, z: -4.55, sc: 1.0 },
    { x: 2.36, y: 0.60, z: -2.99, sc: 0.82 },
  ].forEach((cf, idx) => {
    const cg = new THREE.Group();
    cg.position.set(cf.x, cf.y, cf.z);
    const drop = new THREE.Mesh(candleDropGeo, candleCoreMat);
    drop.scale.setScalar(cf.sc);
    const cHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffcb6e,
      transparent: true,
      opacity: 0.50,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const cHalo = new THREE.Sprite(cHaloMat);
    cHalo.position.y = 0.06 * cf.sc;
    cHalo.scale.set(0.46 * cf.sc, 0.46 * cf.sc, 1);
    cg.add(drop, cHalo);
    group.add(cg);
    smallCandleFlames.push({ drop, haloMat: cHaloMat, baseSc: cf.sc, phase: idx * 2.15 });
  });

  // 1c. 后院 4 株傲雪红梅原位换装通透手绘寒梅花冠（留出远景露头空隙，彻底消除低模二十面体球）
  const plumCrownSpecs = [
    { x: -6.8, y: 3.72, z: -8.8, sc: 1.24, seed: 81 },
    { x: -1.4, y: 3.36, z: -11.4, sc: 1.08, seed: 82 },
    { x: 6.1, y: 3.82, z: -8.5, sc: 1.26, seed: 83 },
    { x: 11.6, y: 3.48, z: -11.0, sc: 1.14, seed: 84 },
  ];
  for (let i = 0; i < plumCrownSpecs.length; i++) {
    const pc = plumCrownSpecs[i];
    const mainCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'cherry',
      width: 3.25 * pc.sc,
      height: 2.05 * pc.sc,
      depth: 2.15 * pc.sc,
      layers: 9,
      swayAmp: 0.048,
      seed: pc.seed,
      withShadow: false,
    });
    mainCanopy.position.set(pc.x, pc.y, pc.z);

    const crimsonAccent = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'rose',
      width: 2.35 * pc.sc,
      height: 1.55 * pc.sc,
      depth: 1.65 * pc.sc,
      layers: 7,
      swayAmp: 0.052,
      seed: pc.seed + 11,
      withShadow: false,
    });
    crimsonAccent.position.set(pc.x + (i % 2 === 0 ? 0.35 : -0.35), pc.y + 0.38, pc.z + 0.18);

    const frostBlossom = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 1.95 * pc.sc,
      height: 0.95 * pc.sc,
      depth: 1.35 * pc.sc,
      layers: 5,
      swayAmp: 0.045,
      seed: pc.seed + 23,
      withShadow: false,
    });
    frostBlossom.position.set(pc.x, pc.y + 0.78 * pc.sc, pc.z);

    group.add(mainCanopy, crimsonAccent, frostBlossom);
    foliageItems.push(mainCanopy, crimsonAccent, frostBlossom);
  }

  /* ==========================================================================
   * 【二】R5 庭院暖灯体系（3 盏精雕庭院灯柱，withLight: false 零新增 PointLight）
   * ========================================================================== */
  const lanternSpecs = [
    { x: -8.80, y: -0.22, z: -6.85, style: 'curved', height: 2.55, ry: 0.42 },
    { x: 2.85, y: -0.22, z: -7.65, style: 'curved', height: 2.65, ry: -2.55 },
    { x: -5.15, y: -0.18, z: 4.35, style: 'standing', height: 2.38, ry: 0.0 },
  ];
  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.32, 22));
  poolGeo.rotateX(-Math.PI * 0.5);

  lanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffc668,
      ironColor: 0x24201f,
      goldTrim: true,
      withLight: false, // 铁律：严禁新增 PointLight
      withShadow: true,
      scale: 0.94,
    });
    post.position.set(spec.x, spec.y, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc870,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.52 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.52 : 0;
    pool.position.set(spec.x + ox, spec.y + 0.022, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.65 });
  });

  /* ==========================================================================
   * 【三】R5 定制招牌物 ①：三层精雕胡桃木剑道练木架 @ (-3.05, 0.008, 2.48)
   * 呼应原著「左手边练习木架，挂着木刀和竹剑」「第三排，从左边数第四个」
   * ========================================================================== */
  const rackGroup = new THREE.Group();
  rackGroup.name = 'jikan_walnut_bokken_rack';
  rackGroup.position.set(-3.05, 0.008, 2.48);
  rackGroup.rotation.y = 0.22;
  group.add(rackGroup);

  rackGroup.add(H.createContactShadowDecal(tracker, { w: 1.88, d: 0.96, opacity: 0.44, shape: 'rect' }));

  // 雕花云纹胡桃木侧立板（ExtrudeGeometry 优雅弧形架体）
  const trestleShape = new THREE.Shape();
  trestleShape.moveTo(-0.26, 0.0);
  trestleShape.lineTo(0.26, 0.0);
  trestleShape.quadraticCurveTo(0.22, 0.16, 0.13, 0.26);
  trestleShape.lineTo(0.09, 1.02);
  trestleShape.quadraticCurveTo(0.0, 1.12, -0.09, 1.02);
  trestleShape.lineTo(-0.13, 0.26);
  trestleShape.quadraticCurveTo(-0.22, 0.16, -0.26, 0.0);
  trestleShape.closePath();

  const trestleGeo = tracker.geo(new THREE.ExtrudeGeometry(trestleShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  trestleGeo.translate(0, 0, -0.03);
  trestleGeo.rotateY(Math.PI * 0.5);

  [-0.58, 0.58].forEach((tx) => {
    const leg = new THREE.Mesh(trestleGeo, walnutMat);
    leg.position.set(tx, 0.03, 0);
    leg.castShadow = true;
    const pad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.035, 0.56)), porcelainMat);
    pad.position.set(tx, 0.018, 0);
    const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.04, 0.14)), brassMat);
    clasp.position.set(tx, 0.98, 0);
    rackGroup.add(leg, pad, clasp);
  });

  // 三层横向托梁与底板
  [0.24, 0.58, 0.90].forEach((ry, idx) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.055, 0.09)), idx === 0 ? walnutMat : redOakMat);
    bar.position.set(0, ry, 0);
    rackGroup.add(bar);
    // 剑托凹槽铜护托
    [-0.44, 0.44].forEach((nx) => {
      const notch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.01, 6, 12, Math.PI)), brassMat);
      notch.rotation.z = Math.PI;
      notch.position.set(nx, ry + 0.05, 0.02);
      rackGroup.add(notch);
    });
  });

  // 精雕白蜡木刀 / 红橡练习剑构建函数（弧形剑身 + LatheGeometry 车削剑格与柄头 + 缠绳）
  const tsubaGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.052, 0.005),
    new THREE.Vector2(0.058, 0.014),
    new THREE.Vector2(0.048, 0.022),
    new THREE.Vector2(0.018, 0.024),
  ], 14));
  const pommelGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.027, 0.018),
    new THREE.Vector2(0.016, 0.038),
    new THREE.Vector2(0.002, 0.044),
  ], 12));

  function createDetailedBokken(bladeMat, wrapMat, length = 1.22) {
    const bg = new THREE.Group();
    // 微弧白蜡木刀身
    const bladeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-length * 0.14, 0, 0),
      new THREE.Vector3(length * 0.18, 0.016, 0),
      new THREE.Vector3(length * 0.48, 0.042, 0),
      new THREE.Vector3(length * 0.64, 0.058, 0),
    ]);
    const blade = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bladeCurve, 14, 0.019, 8, false)), bladeMat);
    blade.scale.set(1, 1.35, 0.58);
    blade.castShadow = true;

    // 剑格（Tsuba）
    const guard = new THREE.Mesh(tsubaGeo, darkLacquerMat);
    guard.rotation.z = Math.PI * 0.5;
    guard.position.set(-length * 0.14, 0, 0);

    // 剑柄与缠绳细节（Tsuka-ito）
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.30, 8)), wrapMat);
    grip.rotation.z = Math.PI * 0.5;
    grip.position.set(-length * 0.14 - 0.16, 0, 0);

    for (let k = 0; k < 5; k++) {
      const cord = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.021, 0.0045, 5, 10)), indigoClothMat);
      cord.rotation.y = Math.PI * 0.5;
      cord.position.set(-length * 0.14 - 0.05 - k * 0.052, 0, 0);
      bg.add(cord);
    }

    const cap = new THREE.Mesh(pommelGeo, brassMat);
    cap.rotation.z = Math.PI * 0.5;
    cap.position.set(-length * 0.14 - 0.31, 0, 0);

    bg.add(blade, guard, grip, cap);
    return bg;
  }

  // 下层：红橡木刀；中层：修长竹刀；上层（第3排）：眷寒渔常握的白蜡练剑（交互会跃起演示微弧剑势）
  const lowSword = createDetailedBokken(redOakMat, wrapIvoryMat, 1.24);
  lowSword.position.set(-0.08, 0.31, 0.02);
  const midSword = createDetailedBokken(bambooMat, wrapIvoryMat, 1.28);
  midSword.position.set(-0.06, 0.65, 0.02);
  const heroBokken = createDetailedBokken(ashWoodMat, wrapIvoryMat, 1.22);
  heroBokken.position.set(-0.08, 0.97, 0.02);
  rackGroup.add(lowSword, midSword, heroBokken);

  // 白蜡练剑交互寒银剑芒光带
  const bokkenGlintMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bokkenGlint = new THREE.Sprite(bokkenGlintMat);
  bokkenGlint.position.set(0.32, 0.06, 0.05);
  bokkenGlint.scale.set(0.95, 0.38, 1);
  heroBokken.add(bokkenGlint);

  // 倚靠在架侧的系带靛蓝布剑袋（LatheGeometry 束口布囊 + 红绳结 + 露出的竹刀柄）
  const bagGroup = new THREE.Group();
  bagGroup.position.set(0.76, 0.0, 0.06);
  bagGroup.rotation.z = 0.20;
  const bagGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.04),
    new THREE.Vector2(0.078, 0.42),
    new THREE.Vector2(0.062, 0.86),
    new THREE.Vector2(0.042, 0.94),
    new THREE.Vector2(0.054, 1.02),
  ], 12));
  const bagMesh = new THREE.Mesh(bagGeo, indigoClothMat);
  bagMesh.castShadow = true;
  const tieCord = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.011, 6, 14)), crimsonCordMat);
  tieCord.rotation.x = Math.PI * 0.5;
  tieCord.position.y = 0.92;
  const bagHilt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.019, 0.24, 8)), wrapIvoryMat);
  bagHilt.position.y = 1.08;
  bagGroup.add(bagMesh, tieCord, bagHilt);
  rackGroup.add(bagGroup);

  /* ==========================================================================
   * 【四】R5 定制招牌物 ②：木阶雪瓷茶盘小景 @ (2.65, 0.008, 2.42)
   * 缘侧矮漆几 + H.createTeaServiceSet + H.createDetailedBookstack + 坐垫
   * ========================================================================== */
  const verandaTeaGroup = new THREE.Group();
  verandaTeaGroup.name = 'jikan_veranda_tea_set';
  verandaTeaGroup.position.set(2.65, 0.008, 2.42);
  verandaTeaGroup.rotation.y = -0.18;
  group.add(verandaTeaGroup);

  verandaTeaGroup.add(H.createContactShadowDecal(tracker, { w: 1.44, d: 0.96, opacity: 0.44, shape: 'rect' }));

  // 雕花乌漆矮几（桌面高 y = 0.36m，绝不挡任何后景）
  const chabudaiTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.055, 0.68)), darkLacquerMat);
  chabudaiTop.position.y = 0.34;
  chabudaiTop.castShadow = true;
  chabudaiTop.receiveShadow = true;
  const chabudaiTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.012, 0.70)), brassMat);
  chabudaiTrim.position.y = 0.338;
  verandaTeaGroup.add(chabudaiTop, chabudaiTrim);

  [[-0.46, -0.25], [0.46, -0.25], [-0.46, 0.25], [0.46, 0.25]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.022, 0.32, 8)), darkLacquerMat);
    leg.position.set(lx, 0.16, lz);
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.028, 0.035, 8)), brassMat);
    foot.position.set(lx, 0.018, lz);
    verandaTeaGroup.add(leg, foot);
  });

  // 冰白描金雪瓷茶具与点心架（含热气袅袅动画）
  const verandaTeaService = H.createTeaServiceSet(tracker, {
    scale: 0.84,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  verandaTeaService.position.set(-0.04, 0.37, 0.0);
  verandaTeaService.rotation.y = 0.22;
  verandaTeaGroup.add(verandaTeaService);

  // 缘侧素雅靛边坐垫（置于矮几左侧）
  const seatGroup = new THREE.Group();
  seatGroup.position.set(1.82, 0.008, 2.34);
  const seatPad = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.38, 0.08, 16)), indigoClothMat);
  seatPad.position.y = 0.04;
  const seatBorder = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.022, 6, 18)), wrapIvoryMat);
  seatBorder.rotation.x = Math.PI * 0.5;
  seatBorder.position.y = 0.04;
  seatGroup.add(seatPad, seatBorder, H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.36 }));
  group.add(seatGroup);

  // 剑术心得笔记与澄岚旅记手札（置于矮几右侧木阶上）
  const swordNotesStack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.72,
    seed: 27,
    withShadow: true,
  });
  swordNotesStack.position.set(3.42, 0.008, 2.48);
  swordNotesStack.rotation.y = -0.32;
  group.add(swordNotesStack);

  /* ==========================================================================
   * 【五】R5 定制招牌物 ③：霁馆梅雪画框屏架 + 檐下草叶风铃与和纸短册
   * ========================================================================== */

  // 1. 廊间花梨镂空画框屏架 @ (4.75, 0, -4.78)（置于神龛右侧空位，通透不挡雪梅）
  const easelGroup = new THREE.Group();
  easelGroup.name = 'jikan_gallery_screen';
  easelGroup.position.set(4.75, 0, -4.78);
  easelGroup.rotation.y = -0.16;
  group.add(easelGroup);

  easelGroup.add(H.createContactShadowDecal(tracker, { w: 1.98, d: 0.86, opacity: 0.42, shape: 'rect' }));

  [-0.86, 0.86].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 2.18, 0.09)), walnutMat);
    post.position.set(px, 1.09, 0);
    post.castShadow = true;
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.10, 0.54)), walnutMat);
    foot.position.set(px, 0.05, 0);
    const ferrule = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.06, 0.11)), brassMat);
    ferrule.position.set(px, 2.18, 0);
    easelGroup.add(post, foot, ferrule);
  });
  [0.52, 2.08].forEach((by) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 0.075, 0.08)), walnutMat);
    bar.position.set(0, by, 0);
    easelGroup.add(bar);
  });

  // 左主画：H.createOrnateFramePainting（北境雪峰油画 + 顶灯条，withPointLight: false）
  const jikanPainting = H.createOrnateFramePainting(tracker, {
    width: 1.12,
    height: 0.90,
    frameWidth: 0.082,
    subject: 'alpine',
    seed: 19,
    frameColor: 0xd8b15e,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  jikanPainting.position.set(-0.24, 1.32, 0.04);
  easelGroup.add(jikanPainting);

  // 右副轴：自绘梅雪清咏立轴小笺
  const poemScrollTex = createPlumPoemScrollTex(THREE, tracker);
  const poemScrollMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.42, 0.86)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: poemScrollTex, roughness: 0.76, side: THREE.DoubleSide }))
  );
  poemScrollMesh.position.set(0.56, 1.32, 0.045);
  const scrollRodGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.48, 8));
  scrollRodGeo.rotateZ(Math.PI * 0.5);
  const rodTop = new THREE.Mesh(scrollRodGeo, darkLacquerMat);
  rodTop.position.set(0.56, 1.75, 0.045);
  const rodBot = new THREE.Mesh(scrollRodGeo, darkLacquerMat);
  rodBot.position.set(0.56, 0.89, 0.045);
  easelGroup.add(poemScrollMesh, rodTop, rodBot);

  // 2. 前廊檐下草叶风铃与和纸短册 @ (4.35, 3.88, 2.92)（紧邻缘侧茶盘，交互联动清响！）
  const verandaChimeRoot = new THREE.Group();
  verandaChimeRoot.position.set(4.35, 3.88, 2.92);
  group.add(verandaChimeRoot);

  const hangerPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 1.78, 8)), walnutMat);
  hangerPost.position.set(0, 0.89, 0);
  const hangerArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.055, 0.055)), walnutMat);
  hangerArm.position.set(-0.14, 0.02, 0);
  verandaChimeRoot.add(hangerPost, hangerArm);

  const verandaChimePivot = new THREE.Group();
  verandaChimePivot.position.set(-0.32, 0.0, 0);
  verandaChimeRoot.add(verandaChimePivot);

  const chimeCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.44, 6)), wrapIvoryMat);
  chimeCord.position.y = -0.22;
  const copperBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.16),
    new THREE.Vector2(0.036, 0.15),
    new THREE.Vector2(0.068, 0.10),
    new THREE.Vector2(0.095, 0.02),
    new THREE.Vector2(0.112, 0.0),
    new THREE.Vector2(0.104, 0.0),
    new THREE.Vector2(0.088, 0.025),
  ], 16));
  const copperBell = new THREE.Mesh(copperBellGeo, brassMat);
  copperBell.position.y = -0.58;
  verandaChimePivot.add(chimeCord, copperBell);

  // 5 片青翠琉璃弧形草叶吊坠
  const jadeLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: new THREE.Color(0x10b981),
    emissiveIntensity: 0.36,
    roughness: 0.14,
    metalness: 0.16,
    transparent: true,
    opacity: 0.88,
  }));
  const grassCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.03, -0.10, 0),
    new THREE.Vector3(0.015, -0.22, 0),
    new THREE.Vector3(-0.01, -0.30, 0),
  ]);
  const grassBladeGeo = tracker.geo(new THREE.TubeGeometry(grassCurve, 8, 0.015, 5, false));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const blade = new THREE.Mesh(grassBladeGeo, jadeLeafMat);
    blade.position.set(Math.cos(a) * 0.085, -0.58, Math.sin(a) * 0.085);
    blade.rotation.y = a;
    blade.scale.set(1.0, 1.0, 0.45);
    verandaChimePivot.add(blade);
  }

  // 垂挂和纸短册（「雪霁风清 澄岚安」）
  const tanzakuTex = createTanzakuStripTex(THREE, tracker);
  const tanzakuMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.16, 0.46)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: tanzakuTex, roughness: 0.72, side: THREE.DoubleSide }))
  );
  tanzakuMesh.position.y = -1.04;
  verandaChimePivot.add(tanzakuMesh);

  // 风铃清响同心声波光环（交互时扩散）
  const chimeWaveRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x6ee7b7,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const chimeWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.14, 0.22, 24)), chimeWaveRingMat);
  chimeWaveRing.position.set(4.03, 3.22, 2.92);
  chimeWaveRing.visible = false;
  group.add(chimeWaveRing);

  /* ==========================================================================
   * 【六】R6 次级微细节与庭院禅韵（蹲踞石水钵、落雪庭石、霜花矮梅灌丛、地面散落）
   * ========================================================================== */

  // 1. 后院苔石蹲踞水钵（Tsukubai + 竹笕流水管，呼应 near.js 后院水镜）
  const tsukubai = new THREE.Group();
  tsukubai.position.set(-3.45, -0.22, -7.15);
  const basinGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.36, 0.16),
    new THREE.Vector2(0.34, 0.42),
    new THREE.Vector2(0.29, 0.46),
    new THREE.Vector2(0.22, 0.44),
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.002, 0.34),
  ], 14));
  const basinMesh = new THREE.Mesh(basinGeo, stoneMat);
  const basinWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.22, 14)),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x7db5e8, roughness: 0.06, clearcoat: 1.0 }))
  );
  basinWater.rotation.x = -Math.PI * 0.5;
  basinWater.position.y = 0.40;
  const spoutPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.72, 8)), bambooMat);
  spoutPost.position.set(-0.34, 0.36, -0.10);
  const spoutPipe = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.42, 8)), bambooMat);
  spoutPipe.rotation.z = -1.25;
  spoutPipe.position.set(-0.18, 0.62, -0.05);
  const mossCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 8, 6)), mossMat);
  mossCap.scale.set(1.2, 0.42, 1.0);
  mossCap.position.set(0.24, 0.06, 0.20);
  tsukubai.add(
    basinMesh,
    basinWater,
    spoutPost,
    spoutPipe,
    mossCap,
    H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.42, y: 0.012 })
  );
  group.add(tsukubai);

  // 2. 落雪庭石组与苔石矮梅/霜花灌丛（H.createLayeredFoliageCluster bush/flowerbed）
  const rockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.42, 1));
  const rockSnowGeo = tracker.geo(new THREE.SphereGeometry(0.36, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.48));
  const zenRockSpots = [
    { x: -7.55, y: -0.22, z: -7.15, sc: 1.05, style: 'frostBloom', seed: 41 },
    { x: -1.15, y: -0.22, z: -7.65, sc: 0.92, style: 'rose', seed: 42 },
    { x: 4.35, y: -0.22, z: -7.45, sc: 1.08, style: 'frostBloom', seed: 43 },
    { x: 9.65, y: -0.22, z: -7.35, sc: 0.96, style: 'rose', seed: 44 },
    { x: -4.25, y: -0.18, z: 4.48, sc: 0.82, style: 'frostBloom', seed: 45 },
    { x: 4.38, y: -0.18, z: 4.48, sc: 0.85, style: 'rose', seed: 46 },
  ];

  for (let i = 0; i < zenRockSpots.length; i++) {
    const rs = zenRockSpots[i];
    const rg = new THREE.Group();
    rg.position.set(rs.x, rs.y, rs.z);

    const boulderA = new THREE.Mesh(rockGeo, stoneMat);
    boulderA.scale.set(1.25 * rs.sc, 0.72 * rs.sc, 0.98 * rs.sc);
    boulderA.position.set(0, 0.24 * rs.sc, 0);
    boulderA.rotation.y = i * 1.1;

    const boulderB = new THREE.Mesh(rockGeo, stoneMat);
    boulderB.scale.set(0.76 * rs.sc, 0.50 * rs.sc, 0.68 * rs.sc);
    boulderB.position.set(0.46 * rs.sc, 0.16 * rs.sc, 0.22 * rs.sc);

    const snowCap = new THREE.Mesh(rockSnowGeo, snowDustMat);
    snowCap.scale.set(1.22 * rs.sc, 0.46 * rs.sc, 0.95 * rs.sc);
    snowCap.position.set(0, 0.42 * rs.sc, 0);

    const shrub = H.createLayeredFoliageCluster(tracker, {
      variant: i % 2 === 0 ? 'bush' : 'flowerbed',
      style: rs.style,
      width: 1.18 * rs.sc,
      height: 0.78 * rs.sc,
      depth: 0.96 * rs.sc,
      layers: 6,
      swayAmp: 0.042,
      seed: rs.seed,
      withShadow: false,
    });
    shrub.position.set(-0.34 * rs.sc, 0.02, -0.18 * rs.sc);
    foliageItems.push(shrub);

    rg.add(
      boulderA,
      boulderB,
      snowCap,
      shrub,
      H.createContactShadowDecal(tracker, { w: 1.65 * rs.sc, d: 1.35 * rs.sc, opacity: 0.38, y: 0.012 })
    );
    group.add(rg);
  }

  // 3. 庭院石径与廊沿自然散落物（H.createGroundScatterCluster：snow/petals/stones/moss）
  const scatterSpecs = [
    // 檐下积雪堆
    { x: -8.6, y: -0.18, z: 4.30, opts: { type: 'snow', count: 16, width: 6.2, depth: 0.95, scale: 0.86, seed: 101 } },
    { x: 8.6, y: -0.18, z: 4.30, opts: { type: 'snow', count: 16, width: 6.2, depth: 0.95, scale: 0.86, seed: 102 } },
    { x: 0.0, y: -0.22, z: -6.28, opts: { type: 'snow', count: 22, width: 16.0, depth: 0.90, scale: 0.82, seed: 103 } },
    // 寒梅落瓣（前廊茶盘/木架周边与后廊边缘）
    { x: 2.45, y: 0.012, z: 2.95, opts: { type: 'petals', count: 18, radius: 1.55, scale: 0.95, seed: 201 } },
    { x: -2.95, y: 0.012, z: 2.95, opts: { type: 'petals', count: 18, radius: 1.55, scale: 0.95, seed: 202 } },
    { x: -4.8, y: 0.010, z: -4.65, opts: { type: 'petals', count: 20, width: 4.8, depth: 1.25, scale: 0.92, seed: 203 } },
    { x: 5.2, y: 0.010, z: -4.55, opts: { type: 'petals', count: 20, width: 4.8, depth: 1.25, scale: 0.92, seed: 204 } },
    // 庭院砾石边
    { x: 0.0, y: -0.18, z: 4.62, opts: { type: 'stones', count: 28, width: 14.5, depth: 0.85, scale: 0.78, color: 0x7c8a9e, seed: 301 } },
    { x: -5.5, y: -0.22, z: -6.55, opts: { type: 'stones', count: 22, width: 8.5, depth: 0.75, scale: 0.76, color: 0x758399, seed: 302 } },
    { x: 5.5, y: -0.22, z: -6.55, opts: { type: 'stones', count: 22, width: 8.5, depth: 0.75, scale: 0.76, color: 0x758399, seed: 303 } },
    // 湿润青苔斑（蹲踞水钵与灯柱石阶边）
    { x: -3.35, y: -0.22, z: -7.15, opts: { type: 'moss', count: 14, radius: 1.25, scale: 0.88, seed: 401 } },
    { x: -5.05, y: -0.18, z: 4.40, opts: { type: 'moss', count: 12, radius: 1.10, scale: 0.82, seed: 402 } },
    { x: 4.45, y: -0.18, z: 4.45, opts: { type: 'moss', count: 12, radius: 1.10, scale: 0.82, seed: 403 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, sc.y, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  /* ==========================================================================
   * 【七】R8 原著澄岚霁馆克制轻小说风 [E] 微交互（2 处，间距均 >= 2.97m，落在 walkBounds 内）
   *   1. jikan_ashwood_bokken_rack @ (-3.05, 1.50) r=1.75
   *   2. jikan_veranda_tea_chime   @ ( 2.55, 1.55) r=1.75
   * ========================================================================== */
  const fxState = {
    bokkenTime: -1,
    bokkenIdx: 0,
    teaTime: -1,
    teaIdx: 0,
    chimeBoost: 0,
  };

  const bokkenLines = [
    '第三排从左数第四把，正是霁岚指给我的位置。指腹抚过白蜡木剑柄上微旧的麻绳，老霁那句「虎口不用握那么紧，剑是活的」又顺着凉意浮上心头。',
    '试着平举挥出一记轻劈，比魔杖沉几分，却意外衬手。第一次摸剑时笨得让老霁只「嗯」了一声，如今风声倒算干净了些。',
    '木架旁倚着靛蓝布剑袋，红绳系得整整齐齐。霁馆空了这么多排架子，老霁却还是每天把每一把木刀都擦得没有一点浮灰。',
    '剑格处沾着一星院里飘进来的寒梅碎瓣。在这里练完剑不用赶着去交功课，也不必向谁交代去向——这样的清闲，大概就是我一直在找的日子。',
  ];

  const verandaTeaLines = [
    '在缘侧坐下，端起冰白描金的雪瓷茶杯抿了一口。温度刚好。比起老霁那口号称「三代锅气传承」的铁锅，泡茶和清晨的米粥倒是温和得多。',
    '檐下的草叶风铃被雪风拨动，青翠琉璃撞出细碎清音。院角那棵修剪得一丝不苟的梅树安静落着雪——难怪昨夜老霁会提着灯笼在树下站了那么久。',
    '漆几旁的摊开手札上还夹着铜书签，页角潦草记着今天在公会领的铜级铭牌编号，以及霁岚教的握剑步距。……风再吹下去，纸页就要卷边了。',
    '热茶白气在微凉的暮雪里慢慢散开，远处竹影与飞檐都柔成淡青色。不赶时间。先把这一盏茶喝完，再决定明天去不去北林吧。',
  ];

  function addMarker(x, z, color) {
    const fm = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    fm.group.position.set(x, 0.01, z);
    group.add(fm.group);
    interactMarkers.push(fm);
  }
  addMarker(-3.05, 1.50, 0x93c5fd);
  addMarker(2.55, 1.55, 0xfde68a);

  const interactables = [
    {
      id: 'jikan_ashwood_bokken_rack',
      label: '试挥胡桃木剑架上的白蜡练剑',
      prompt: '按 [E] 试挥白蜡练剑 · 轻抚胡桃木架上的剑柄缠绳',
      x: -3.05,
      z: 1.50,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.bokkenTime = 0;
        playSfx('wood');
        scheduleEvent(0.28, () => playSfx('wind'));
        triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.2, x: -3.05, y: 1.35, z: 2.35 });

        const msg = bokkenLines[fxState.bokkenIdx % bokkenLines.length];
        fxState.bokkenIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'jikan_veranda_tea_chime',
      label: '缘侧雪瓷品茶与听草叶风铃',
      prompt: '按 [E] 坐上缘侧木阶品茶 · 听檐下草叶风铃轻响',
      x: 2.55,
      z: 1.55,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.teaTime = 0;
        fxState.chimeBoost = 1.0;
        playSfx('chime');
        scheduleEvent(0.32, () => playSfx('water'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.0, x: 2.65, y: 1.15, z: 2.35 });

        const msg = verandaTeaLines[fxState.teaIdx % verandaTeaLines.length];
        fxState.teaIdx++;
        notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【八】零每帧 GC 动态帧循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let teaSteamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 多层柔和地炉暖焰 + 火星 + 烛焰呼吸（自动同步 jikan.js 地炉拨旺状态）
    const hearthBoost = trackedHearthLight
      ? THREE.MathUtils.clamp(trackedHearthLight.intensity / 3.8, 0.85, 2.15)
      : 1.0;
    flameShaderMat.uniforms.uTime.value = elapsed;
    flameShaderMat.uniforms.uBoost.value = hearthBoost;

    const coreFlicker = 0.90 + 0.14 * Math.sin(elapsed * 10.4) + 0.06 * Math.cos(elapsed * 17.8);
    hearthCore.scale.set(
      0.94 + 0.10 * Math.sin(elapsed * 8.2),
      coreFlicker * (0.88 + (hearthBoost - 1.0) * 0.45),
      0.94 + 0.10 * Math.cos(elapsed * 7.6)
    );
    hearthHaloMat.opacity = Math.min(0.82, (0.42 + dusk * 0.12 + night * 0.16) * coreFlicker * Math.min(1.45, hearthBoost));

    const ePosAttr = emberGeo.attributes.position;
    const eArr = ePosAttr.array;
    for (let i = 0; i < emberCount; i++) {
      const cyc = (elapsed * (0.36 * hearthBoost) + emberPhase[i]) % 1.0;
      const ang = emberPhase[i] * Math.PI * 6 + elapsed * 1.4;
      const rad = 0.08 + cyc * 0.24;
      eArr[i * 3] = Math.cos(ang) * rad;
      eArr[i * 3 + 1] = 0.18 + cyc * 1.25;
      eArr[i * 3 + 2] = Math.sin(ang) * rad;
    }
    ePosAttr.needsUpdate = true;

    for (let i = 0; i < smallCandleFlames.length; i++) {
      const cf = smallCandleFlames[i];
      const f = 0.90 + 0.16 * Math.sin(elapsed * 11.2 + cf.phase);
      cf.drop.scale.set(cf.baseSc * 0.95, cf.baseSc * f, cf.baseSc * 0.95);
      cf.haloMat.opacity = Math.min(0.75, (0.36 + dusk * 0.16 + night * 0.22) * f);
    }

    // 3. 3 盏庭院精雕暖灯柱（withLight: false）与地面暖光碟片
    const nightWarm = 0.34 + dusk * 0.66 + night * 0.98;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      cl.post.update(elapsed, safeEnv);
      const breath = 0.90 + 0.10 * Math.sin(elapsed * 4.4 + cl.phase);
      cl.poolMat.opacity = Math.min(0.56, (0.12 + nightWarm * 0.18) * breath);
    }

    // 4. 白蜡练剑交互试挥演出
    if (fxState.bokkenTime >= 0) {
      fxState.bokkenTime += safeDt;
      const t = fxState.bokkenTime;
      if (t < 2.2) {
        const arc = Math.sin((t / 2.2) * Math.PI);
        heroBokken.position.set(-0.08 + arc * 0.16, 0.97 + arc * 0.36, 0.02 + arc * 0.26);
        heroBokken.rotation.set(arc * 0.28, arc * 0.55, arc * 0.62);
        bokkenGlintMat.opacity = arc * (0.72 + 0.24 * Math.sin(elapsed * 16.0));
      } else {
        heroBokken.position.set(-0.08, 0.97, 0.02);
        heroBokken.rotation.set(0, 0, 0);
        bokkenGlintMat.opacity = 0;
        fxState.bokkenTime = -1;
      }
    }

    // 5. 缘侧雪瓷茶具热气、手札铜书签、画框灯条与檐下草叶风铃摇曳
    let teaBoost = 0;
    if (fxState.teaTime >= 0) {
      fxState.teaTime += safeDt;
      if (fxState.teaTime < 3.6) {
        teaBoost = Math.sin((fxState.teaTime / 3.6) * Math.PI);
        chimeWaveRing.visible = true;
        const p = (fxState.teaTime % 1.2) / 1.2;
        chimeWaveRing.scale.setScalar(1.0 + p * 4.5);
        chimeWaveRingMat.opacity = Math.sin(p * Math.PI) * 0.62 * teaBoost;
      } else {
        chimeWaveRing.visible = false;
        chimeWaveRingMat.opacity = 0;
        fxState.teaTime = -1;
      }
    }

    teaSteamClock += safeDt * (1.0 + teaBoost * 1.15);
    verandaTeaService.update(teaSteamClock);
    swordNotesStack.update(elapsed);
    jikanPainting.update(elapsed, safeEnv);

    fxState.chimeBoost = Math.max(0, fxState.chimeBoost - safeDt * 0.42);
    const chimeAmp = 0.045 + wind * 0.14 + fxState.chimeBoost * 0.32;
    verandaChimePivot.rotation.z = Math.sin(elapsed * (2.4 + fxState.chimeBoost * 3.2)) * chimeAmp;
    verandaChimePivot.rotation.x = Math.cos(elapsed * 1.9) * chimeAmp * 0.45;
    jadeLeafMat.emissiveIntensity = 0.32 + fxState.chimeBoost * 0.85;

    // 6. 寒梅花冠、霜花矮梅灌丛、地面散落微细节与交互地标更新
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, safeEnv);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    smallCandleFlames.length = 0;
    flameTongues.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
    stats: {
      replacedFlameCones,
      replacedPlumPuffs,
      carvedLanternCount: carvedLanterns.length,
    },
  };
}
