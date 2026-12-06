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

/** 廊间梅雪清咏立轴小笺高清 CanvasTexture（宣纸纤维 + 苍劲枯枝 + 多瓣红梅 + 行楷书法 + 实心朱印） */
function createPlumPoemScrollTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 768);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  // 淡雅宋锦装裱底与细金回纹边
  const silk = g.createLinearGradient(0, 0, 0, 768);
  silk.addColorStop(0, '#cfd6dc');
  silk.addColorStop(0.5, '#dde2e6');
  silk.addColorStop(1, '#c8d0d8');
  g.fillStyle = silk;
  g.fillRect(0, 0, 384, 768);

  // 天地头暗锦纹
  g.strokeStyle = 'rgba(100, 118, 138, 0.14)';
  g.lineWidth = 1.2;
  for (let y = 8; y < 768; y += 16) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(384, y);
    g.stroke();
  }

  g.strokeStyle = '#9a8158';
  g.lineWidth = 4;
  g.strokeRect(18, 34, 348, 700);
  g.strokeStyle = 'rgba(180, 150, 96, 0.55)';
  g.lineWidth = 1.5;
  g.strokeRect(25, 41, 334, 686);

  // 高精古宣纸画芯与纤维肌理
  const paper = g.createLinearGradient(0, 54, 0, 714);
  paper.addColorStop(0, '#f8f5ec');
  paper.addColorStop(0.55, '#f2ecde');
  paper.addColorStop(1, '#e8dfc9');
  g.fillStyle = paper;
  g.fillRect(32, 54, 320, 660);

  let s = 7391;
  const prand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 420; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(255,253,245,0.28)' : 'rgba(148,132,106,0.06)';
    g.fillRect(34 + prand() * 300, 56 + prand() * 654, 8 + prand() * 24, 1.2);
  }

  // 淡青水墨远雪峰晕染
  const mistGrad = g.createLinearGradient(0, 470, 0, 714);
  mistGrad.addColorStop(0, 'rgba(98, 128, 162, 0.24)');
  mistGrad.addColorStop(0.55, 'rgba(116, 146, 178, 0.14)');
  mistGrad.addColorStop(1, 'rgba(232, 223, 201, 0.02)');
  g.fillStyle = mistGrad;
  g.beginPath();
  g.moveTo(32, 550);
  g.quadraticCurveTo(138, 468, 224, 520);
  g.quadraticCurveTo(295, 480, 352, 515);
  g.lineTo(352, 714);
  g.lineTo(32, 714);
  g.closePath();
  g.fill();

  // 虬曲枯笔墨梅斜枝
  g.lineCap = 'round';
  g.strokeStyle = '#2d2320';
  g.lineWidth = 7.5;
  g.beginPath();
  g.moveTo(352, 236);
  g.bezierCurveTo(308, 248, 265, 294, 210, 336);
  g.stroke();
  g.lineWidth = 4.2;
  g.beginPath();
  g.moveTo(276, 268);
  g.bezierCurveTo(254, 220, 238, 192, 196, 162);
  g.moveTo(240, 310);
  g.bezierCurveTo(212, 326, 182, 368, 152, 396);
  g.stroke();
  g.lineWidth = 2.0;
  g.strokeStyle = 'rgba(45, 35, 32, 0.72)';
  g.beginPath();
  g.moveTo(222, 186);
  g.quadraticCurveTo(248, 150, 272, 134);
  g.moveTo(192, 352);
  g.quadraticCurveTo(218, 384, 242, 412);
  g.stroke();

  // 多瓣层次红梅与花蕾
  function drawInkPlum(cx, cy, r, rot) {
    for (let p = 0; p < 5; p++) {
      const a = rot + (p / 5) * Math.PI * 2;
      const px = cx + Math.cos(a) * r * 0.62;
      const py = cy + Math.sin(a) * r * 0.62;
      const pg = g.createRadialGradient(px, py, 1, px, py, r * 0.65);
      pg.addColorStop(0, '#f43f5e');
      pg.addColorStop(0.65, '#be123c');
      pg.addColorStop(1, 'rgba(159, 18, 57, 0.78)');
      g.fillStyle = pg;
      g.beginPath();
      g.ellipse(px, py, r * 0.52, r * 0.44, a, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#fde68a';
    for (let st = 0; st < 5; st++) {
      const sa = st * 1.25;
      g.beginPath();
      g.arc(cx + Math.cos(sa) * r * 0.24, cy + Math.sin(sa) * r * 0.24, 1.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  [
    [212, 332, 12, 0.2], [250, 298, 14, 0.8], [292, 260, 11, 1.3],
    [232, 206, 13, 0.4], [198, 166, 10, 1.1], [268, 140, 9, 0.6],
    [172, 376, 11, 1.5], [234, 404, 8, 0.3],
  ].forEach(([mx, my, mr, rot]) => drawInkPlum(mx, my, mr, rot));

  // 左侧素月光晕、零星飞花瓣与纯几何梅花朱红闲章（严守零文字规范）
  const moonG = g.createRadialGradient(106, 178, 8, 106, 178, 56);
  moonG.addColorStop(0, 'rgba(255, 252, 244, 0.90)');
  moonG.addColorStop(0.6, 'rgba(220, 232, 242, 0.36)');
  moonG.addColorStop(1, 'rgba(220, 232, 242, 0.0)');
  g.fillStyle = moonG;
  g.beginPath();
  g.arc(106, 178, 56, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(120, 140, 160, 0.32)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(106, 178, 36, 0, Math.PI * 2);
  g.stroke();

  [[124, 300, 0.3], [92, 390, -0.5], [118, 480, 0.6]].forEach(([px, py, rot]) => {
    g.save();
    g.translate(px, py);
    g.rotate(rot);
    g.fillStyle = 'rgba(196, 42, 74, 0.70)';
    g.beginPath();
    g.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  });

  // 纯几何梅花朱印（零文字）
  g.fillStyle = '#b91c1c';
  g.fillRect(90, 594, 32, 32);
  g.strokeStyle = '#fef3c7';
  g.lineWidth = 1.6;
  g.strokeRect(93, 597, 26, 26);
  g.fillStyle = '#fef3c7';
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2 - Math.PI * 0.5;
    g.beginPath();
    g.arc(106 + Math.cos(a) * 6, 610 + Math.sin(a) * 6, 3.2, 0, Math.PI * 2);
    g.fill();
  }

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

  const sampleSnowY =
    built && built.group && built.group.userData && typeof built.group.userData.sampleSnowY === 'function'
      ? built.group.userData.sampleSnowY
      : (wx, wz) => {
          const sz = wz - (-12.3);
          const wallBank = Math.exp(-Math.pow((wz - (-13.6)) / 1.45, 2)) * 0.24;
          const eaveBank = Math.exp(-Math.pow((wz - (-5.95)) / 1.15, 2)) * 0.14;
          const roll = Math.sin(wx * 0.22 + 0.5) * 0.10 + Math.cos(sz * 0.45 + wx * 0.12) * 0.08 + Math.sin(wx * 0.48 - sz * 0.35) * 0.04;
          const pdx = (wx - (-2.40)) / 2.25;
          const pdz = (wz - (-7.25)) / 1.35;
          const puddleDip = Math.exp(-(pdx * pdx + pdz * pdz) * 1.6);
          return -0.28 + (wallBank + eaveBank + roll) * (1.0 - 0.85 * puddleDip) - 0.05 * puddleDip;
        };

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
  // 霁馆东方雪瓷茶寮家纹（GPT 唯一稳定 heraldryTexture，共享缓存绝不传入 tracker.tex）
  const jikanCrestTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('crest_jikan_teahouse')
    : null;
  const jikanCrestNormal = (jikanCrestTex && jikanCrestTex.userData && jikanCrestTex.userData.normalMap) || null;
  const jikanCrestRough = (jikanCrestTex && jikanCrestTex.userData && jikanCrestTex.userData.roughnessMap) || null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTexRepeat(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTexRepeat(worldTex.woodPlanks('warm').map, 1.4, 1.4)
    : null;

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6e4d36,
    emissive: new THREE.Color(0x1a1009),
    emissiveIntensity: 0.15,
    map: darkPlankMap,
    bumpMap: bumpWalnut,
    bumpScale: 0.015,
    roughnessMap: roughWalnut,
    roughness: 0.60,
    metalness: 0.04,
  }));

  const darkLacquerMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x382621,
    roughness: 0.30,
    metalness: 0.10,
    clearcoat: 0.65,
    clearcoatRoughness: 0.24,
  }));

  const ashWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6d5b2,
    map: warmPlankMap,
    bumpMap: bumpWalnut,
    bumpScale: 0.010,
    roughness: 0.46,
    metalness: 0.04,
  }));

  const redOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x865b3d,
    bumpMap: bumpWalnut,
    bumpScale: 0.012,
    roughness: 0.54,
    metalness: 0.04,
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
    color: 0x2e5086,
    bumpMap: bumpTapestry,
    bumpScale: 0.016,
    roughness: 0.84,
    metalness: 0.03,
  }));

  // 手织靛蓝粗麻布剑袋纹理（柔和纵向布褶明暗 + 细腻亚麻织纹 + 袋口浅金滚边，告别黑塑料管！）
  const swordBagClothTex = (() => {
    const cv = makeSafeCanvas(256, 512);
    if (!cv) return null;
    const g = cv.getContext('2d');
    if (!g) return null;
    g.fillStyle = '#335994';
    g.fillRect(0, 0, 256, 512);
    // 纵向自然布褶明暗条带
    for (let x = 0; x < 256; x += 4) {
      const fold = Math.sin((x / 256) * Math.PI * 10) * 0.5 + 0.5;
      g.fillStyle = fold > 0.5
        ? `rgba(186, 214, 248, ${(fold - 0.5) * 0.22})`
        : `rgba(14, 26, 52, ${(0.5 - fold) * 0.28})`;
      g.fillRect(x, 0, 4, 512);
    }
    // 粗麻织布经纬细线
    g.fillStyle = 'rgba(224, 238, 255, 0.07)';
    for (let y = 0; y < 512; y += 4) g.fillRect(0, y, 256, 1.2);
    for (let x = 0; x < 256; x += 6) g.fillRect(x, 0, 1.2, 512);
    // 袋口浅金刺绣细边（对应 tieCord 上方袋领）
    g.fillStyle = 'rgba(228, 202, 140, 0.62)';
    g.fillRect(0, 38, 256, 8);
    g.fillStyle = 'rgba(228, 202, 140, 0.36)';
    g.fillRect(0, 52, 256, 3);
    const t = new THREE.CanvasTexture(cv);
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.needsUpdate = true;
    return tracker.tex(t);
  })();

  const swordBagClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: swordBagClothTex,
    color: 0xffffff,
    emissive: new THREE.Color(0x16294a),
    emissiveIntensity: 0.20,
    bumpMap: bumpTapestry,
    bumpScale: 0.022,
    roughness: 0.88,
    metalness: 0.02,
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
        if (Math.hypot(wp.x - 1.48, wp.z - (-1.75)) < 1.2) {
          trackedHearthLight = obj;
        }
        return;
      }
      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(wp);

      // (a) 替换地炉硬圆锥火苗 (1.48, 0.35, -2.45) & 神龛双烛 (±0.64, -4.55) / 茶桌硬圆锥烛焰 (2.72, -2.49)
      if (gType === 'ConeGeometry' && obj.material && obj.material.isMeshBasicMaterial) {
        const nearHearth = Math.hypot(wp.x - 1.48, wp.z - (-2.45)) < 0.7 && wp.y > 0.15 && wp.y < 0.85;
        const nearShrineCandle = Math.abs(Math.abs(wp.x) - 0.64) < 0.14 && Math.abs(wp.z - (-4.55)) < 0.15 && wp.y > 0.9 && wp.y < 1.45;
        const nearTableCandle = Math.hypot(wp.x - 2.72, wp.z - (-2.49)) < 0.25 && wp.y > 0.45 && wp.y < 0.9;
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

  // 1a. 多层柔和体积地炉暖焰（GLSL 羽化火舌 + 车削泪滴焰心 + 暖晕光环 + 18 枚上升火星，与围炉新位 z=-2.45 对齐）
  const hearthFlameGroup = new THREE.Group();
  hearthFlameGroup.position.set(1.48, 0.22, -2.45);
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
    { x: -0.64, y: 1.095, z: -4.55, sc: 1.0 },
    { x: 0.64, y: 1.095, z: -4.55, sc: 1.0 },
    { x: 2.72, y: 0.60, z: -2.49, sc: 0.82 },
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

  // 1c. 后院 4 株樱梅树已于 jikan.js 原生重塑为 TubeGeometry 沧桑树干分枝 + worldTex.foliageCluster('cherry') 分层体积花冠，此处不再重复堆叠

  /* ==========================================================================
   * 【二】R5 东方庭院低矮暖灯体系（彻底移除维多利亚铸铁户外街灯与欧式鹅颈路灯！）
   *      - 前廊檐角左右：2 盏低矮木制和风雪见行灯（Andon，高 0.86m）
   *      - 后院梅径边缘：2 盏低矮青石雪见灯笼（Yukimi-doro，高 0.94m）
   *      零新增 PointLight，克制柔光，杜绝大黄光饼
   * ========================================================================== */
  const carvedLanterns = [];
  const lanternPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff6df,
    emissive: new THREE.Color(0xffbe66),
    emissiveIntensity: 1.05,
    roughness: 0.48,
    metalness: 0.02,
  }));
  const andonCrestGeo = tracker.geo(new THREE.PlaneGeometry(0.165, 0.165));
  const andonCrestMat = jikanCrestTex
    ? tracker.mat(new THREE.MeshStandardMaterial({
        map: jikanCrestTex,
        color: 0xfff4df,
        emissive: new THREE.Color(0xffc978),
        emissiveMap: jikanCrestTex,
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.88,
        roughness: 0.50,
        metalness: 0.04,
      }))
    : null;
  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c384b,
    bumpMap: bumpAshlar,
    bumpScale: 0.016,
    roughness: 0.72,
    metalness: 0.10,
  }));
  const poolGeo = tracker.geo(new THREE.CircleGeometry(0.95, 20));
  poolGeo.rotateX(-Math.PI * 0.5);

  // 微翘弧面四坡和风行灯檐顶构建器（告别两层纸锥！）
  function createCurvedHipRoofGeo(size, rise, cornerLift = 0.032, segs = 12) {
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    const half = size * 0.5;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const ax = Math.min(1.0, Math.abs(vx) / half);
      const az = Math.min(1.0, Math.abs(vz) / half);
      const cheb = Math.max(ax, az); // 四坡屋脊距离
      const slopeY = Math.pow(Math.max(0, 1.0 - cheb), 1.48) * rise;
      // 四隅飞檐柔和微翘
      const cornerFlare = Math.pow(ax * az, 1.45) * cornerLift;
      pos.setY(i, slopeY + cornerFlare);
    }
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const andonRoofGeo = createCurvedHipRoofGeo(0.58, 0.16, 0.034, 14);
  const andonSnowGeo = createCurvedHipRoofGeo(0.50, 0.14, 0.026, 12);
  const andonFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.034, 0.016),
    new THREE.Vector2(0.022, 0.032),
    new THREE.Vector2(0.030, 0.054),
    new THREE.Vector2(0.014, 0.078),
    new THREE.Vector2(0.002, 0.092),
  ], 12));

  function addJapaneseAndonLantern(x, y, z, ry, phase) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;

    // 石踏脚与深胡桃木底座
    const stoneFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.08, 0.46)), stoneMat);
    stoneFoot.position.y = 0.04;
    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.10, 0.36)), walnutMat);
    basePlinth.position.y = 0.13;
    g.add(stoneFoot, basePlinth);

    // 四角细木立柱 + 横格栅 + 温润和纸灯芯
    [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(([px, pz]) => {
      const st = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.54, 0.036)), walnutMat);
      st.position.set(px, 0.44, pz);
      g.add(st);
    });
    [0.32, 0.52].forEach((ly) => {
      const barX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.31, 0.02, 0.31)), walnutMat);
      barX.position.y = ly;
      g.add(barX);
    });
    const core = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.46, 0.24)), lanternPaperMat);
    core.position.y = 0.44;
    g.add(core);
    if (andonCrestMat) {
      // 嵌于上下横格栅（y=0.32 / 0.52）正中格的前后透光家纹灯面，严密避开四角木柱零穿模
      const crestFront = new THREE.Mesh(andonCrestGeo, andonCrestMat);
      crestFront.position.set(0, 0.42, 0.122);
      const crestBack = new THREE.Mesh(andonCrestGeo, andonCrestMat);
      crestBack.rotation.y = Math.PI;
      crestBack.position.set(0, 0.42, -0.122);
      g.add(crestFront, crestBack);
    }

    // 微翘弧面四坡青瓦飞檐顶盖 + 雕木檐托框 + 贴合弧面薄雪 + 车削铜宝珠顶（彻底告别两层纸锥！）
    const eaveBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.042, 0.38)), walnutMat);
    eaveBox.position.y = 0.70;
    const roofUnder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.024, 0.50)), walnutMat);
    roofUnder.position.y = 0.722;
    const roof = new THREE.Mesh(andonRoofGeo, slateRoofMat);
    roof.position.y = 0.725;
    const roofSnow = new THREE.Mesh(andonSnowGeo, snowDustMat);
    roofSnow.position.y = 0.746;
    const finial = new THREE.Mesh(andonFinialGeo, brassMat);
    finial.position.y = 0.875;
    g.add(eaveBox, roofUnder, roof, roofSnow, finial, H.createContactShadowDecal(tracker, { w: 0.88, d: 0.88, opacity: 0.38, y: 0.012 }));
    group.add(g);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffcf7d,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(x, y + 0.020, z);
    group.add(pool);

    carvedLanterns.push({ poolMat, phase });
  }

  function addYukimiStoneLantern(x, y, z, phase) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // 传统三弯青石足（底端向下延伸至 -0.06m 深扎雪坡确保坡面零漏缝）
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.31, -0.06, Math.sin(a) * 0.31),
        new THREE.Vector3(Math.cos(a) * 0.29, 0.02, Math.sin(a) * 0.29),
        new THREE.Vector3(Math.cos(a) * 0.22, 0.20, Math.sin(a) * 0.22),
        new THREE.Vector3(Math.cos(a) * 0.11, 0.38, Math.sin(a) * 0.11),
      ]);
      g.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 10, 0.052, 6, false)), stoneMat));
    }

    // 12 瓣仰莲雕石中台（chudai）+ 六角镂空火袋 + 翘角六角雪笠顶 + 莲蕾宝珠
    const chudai = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.14, 0.0),
      new THREE.Vector2(0.22, 0.035),
      new THREE.Vector2(0.29, 0.085),
      new THREE.Vector2(0.28, 0.115),
      new THREE.Vector2(0.24, 0.12),
    ], 12)), stoneMat);
    chudai.position.y = 0.36;
    chudai.castShadow = true;
    const fireCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.125, 0.22, 6)), lanternPaperMat);
    fireCore.position.y = 0.59;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.019, 0.023, 0.25, 6)), stoneMat);
      strut.position.set(Math.cos(a) * 0.155, 0.59, Math.sin(a) * 0.155);
      g.add(strut);
    }
    const kasaProfile = [
      new THREE.Vector2(0.002, 0.23),
      new THREE.Vector2(0.16, 0.165),
      new THREE.Vector2(0.38, 0.06),
      new THREE.Vector2(0.48, 0.005),
      new THREE.Vector2(0.46, -0.022),
      new THREE.Vector2(0.18, 0.02),
    ];
    const kasa = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(kasaProfile, 6)), stoneMat);
    kasa.position.y = 0.715;
    kasa.castShadow = true;
    const kasaSnow = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.145),
      new THREE.Vector2(0.16, 0.10),
      new THREE.Vector2(0.36, 0.03),
      new THREE.Vector2(0.43, 0.0),
    ], 6)), snowDustMat);
    kasaSnow.position.y = 0.795;
    const hoju = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.068, 0.015),
      new THREE.Vector2(0.048, 0.052),
      new THREE.Vector2(0.058, 0.095),
      new THREE.Vector2(0.032, 0.145),
      new THREE.Vector2(0.003, 0.18),
    ], 10)), stoneMat);
    hoju.position.y = 0.935;

    g.add(chudai, fireCore, kasa, kasaSnow, hoju, H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.40, y: 0.042 }));
    group.add(g);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffcf7d,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(x, y + 0.048, z);
    group.add(pool);

    carvedLanterns.push({ poolMat, phase });
  }

  // 前廊外檐角低矮和风行灯（右灯略外移至 5.56 彻底避让右侧庭石组与草簇，绝不戳上室内地板！）
  addJapaneseAndonLantern(-5.32, -0.18, 4.32, 0.18, 0.4);
  addJapaneseAndonLantern(5.56, -0.18, 4.32, -0.18, 1.8);
  // 后院雪梅径低矮青石雪见灯笼（左灯外移至 -8.88 彻底避让左庭石草簇，动态按 sampleSnowY 落底并埋雪 3cm！）
  addYukimiStoneLantern(-8.88, sampleSnowY(-8.88, -7.02) - 0.03, -7.02, 3.1);
  addYukimiStoneLantern(2.95, sampleSnowY(2.95, -7.75) - 0.03, -7.75, 4.6);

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
    // 沉稳深胡桃木底座脚垫（告别刺眼白瓷垫脚）
    const pad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.038, 0.58)), walnutMat);
    pad.position.set(tx, 0.019, 0);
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

  // 倚靠在架侧的系带靛蓝粗麻布剑袋（内收至 x=0.72, y=-0.005, z=0.04, rz=0.11：袋肩紧靠木架立柱、袋底扎实落地 + 专属接触阴影 + 柔和褶皱与提亮 #2e5086 粗麻布纹！）
  const bagGroup = new THREE.Group();
  bagGroup.position.set(0.72, -0.005, 0.04);
  bagGroup.rotation.z = 0.11;
  const bagGeoRaw = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.064, 0.012),
    new THREE.Vector2(0.076, 0.08),
    new THREE.Vector2(0.080, 0.36),
    new THREE.Vector2(0.072, 0.68),
    new THREE.Vector2(0.056, 0.88),
    new THREE.Vector2(0.040, 0.93),
    new THREE.Vector2(0.056, 1.02),
  ], 18);
  // 柔和织物纵向垂坠褶皱位移（彻底告别光滑硬塑料管）
  const bPos = bagGeoRaw.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const vx = bPos.getX(i);
    const vy = bPos.getY(i);
    const vz = bPos.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r > 0.005) {
      const ang = Math.atan2(vz, vx);
      const pinch = Math.exp(-Math.pow((vy - 0.92) / 0.12, 2)) * 0.12;
      const drape = (0.065 + pinch) * Math.sin(ang * 5.0 + vy * 3.2) + 0.032 * Math.cos(ang * 3.0 - vy * 2.4);
      const scaleR = 1.0 + drape;
      bPos.setX(i, vx * scaleR);
      bPos.setZ(i, vz * scaleR);
    }
  }
  bagGeoRaw.computeVertexNormals();
  const bagGeo = tracker.geo(bagGeoRaw);
  const bagMesh = new THREE.Mesh(bagGeo, swordBagClothMat);
  bagMesh.castShadow = true;
  const tieCord = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.011, 7, 16)), crimsonCordMat);
  tieCord.rotation.x = Math.PI * 0.5;
  tieCord.position.y = 0.92;
  // 红绳结与垂坠双流苏带
  const knotBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 8, 8)), crimsonCordMat);
  knotBall.position.set(0, 0.92, 0.048);
  [-1, 1].forEach((side) => {
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.91, 0.050),
      new THREE.Vector3(side * 0.024, 0.84, 0.062),
      new THREE.Vector3(side * 0.036, 0.76, 0.068),
    ]);
    bagGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurve, 6, 0.0055, 6, false)), crimsonCordMat));
  });
  const bagHilt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.019, 0.24, 8)), wrapIvoryMat);
  bagHilt.position.y = 1.08;
  bagGroup.add(bagMesh, tieCord, knotBall, bagHilt);
  const bagShadow = H.createContactShadowDecal(tracker, { w: 0.36, d: 0.36, opacity: 0.46, y: 0.008 });
  bagShadow.position.set(0.72, 0.004, 0.04);
  rackGroup.add(bagShadow, bagGroup);

  /* ==========================================================================
   * 【四】R5 定制招牌物 ②：缘侧东方雪瓷茶盘小景 @ (2.65, 0.008, 2.42)
   * 彻底撤换英式蕾丝三层下午茶塔与欧式精装书 -> 雪瓷冰蓝茶壶茶碗 + 漆木麦饼果盘 + 线装剑术手札 + 厚实织物方垫
   * ========================================================================== */
  const verandaTeaGroup = new THREE.Group();
  verandaTeaGroup.name = 'jikan_veranda_tea_set';
  verandaTeaGroup.position.set(2.65, 0.008, 2.42);
  verandaTeaGroup.rotation.y = -0.18;
  group.add(verandaTeaGroup);

  verandaTeaGroup.add(H.createContactShadowDecal(tracker, { w: 1.48, d: 0.98, opacity: 0.44, shape: 'rect' }));

  // 雕花倒角乌漆矮几（桌面顶严密齐平 y = 0.367m，带精致束腰牙条与暗金包边！）
  const chabudaiShape = new THREE.Shape();
  chabudaiShape.moveTo(-0.56, -0.33);
  chabudaiShape.lineTo(0.56, -0.33);
  chabudaiShape.lineTo(0.56, 0.33);
  chabudaiShape.lineTo(-0.56, 0.33);
  chabudaiShape.closePath();
  const chabudaiTopGeo = tracker.geo(new THREE.ExtrudeGeometry(chabudaiShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.016,
    bevelSegments: 2,
  }));
  chabudaiTopGeo.rotateX(-Math.PI * 0.5);
  const chabudaiTop = new THREE.Mesh(chabudaiTopGeo, darkLacquerMat);
  chabudaiTop.position.y = 0.321;
  chabudaiTop.castShadow = true;
  chabudaiTop.receiveShadow = true;
  const chabudaiApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.044, 0.58)), walnutMat);
  chabudaiApron.position.y = 0.296;
  const chabudaiTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.009, 0.70)), brassMat);
  chabudaiTrim.position.y = 0.339;
  verandaTeaGroup.add(chabudaiTop, chabudaiApron, chabudaiTrim);

  [[-0.48, -0.26], [0.48, -0.26], [-0.48, 0.26], [0.48, 0.26]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.022, 0.31, 8)), darkLacquerMat);
    leg.position.set(lx, 0.155, lz);
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.026, 0.030, 8)), brassMat);
    foot.position.set(lx, 0.015, lz);
    verandaTeaGroup.add(leg, foot);
  });

  // 编织细竹茶垫（替代英式蕾丝桌布）
  const bambooMatTex = (() => {
    const cv = makeSafeCanvas(256, 192);
    if (!cv) return null;
    const g = cv.getContext('2d');
    if (!g) return null;
    g.fillStyle = '#c9ae78';
    g.fillRect(0, 0, 256, 192);
    for (let y = 0; y < 192; y += 6) {
      g.fillStyle = y % 12 === 0 ? 'rgba(255,246,220,0.22)' : 'rgba(92,68,36,0.18)';
      g.fillRect(0, y, 256, 3);
    }
    g.fillStyle = '#253a5e';
    g.fillRect(0, 0, 14, 192);
    g.fillRect(242, 0, 14, 192);
    const t = new THREE.CanvasTexture(cv);
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return tracker.tex(t);
  })();
  const teaRunner = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.76, 0.008, 0.50)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: bambooMatTex, roughness: 0.78 }))
  );
  teaRunner.position.set(-0.14, 0.371, 0.0);
  verandaTeaGroup.add(teaRunner);

  // 雪瓷冰蓝茶壶（严格校准 1.65m 角色比例：壶腹直径 13.8cm × 高 11.2cm + 皇家蓝冰纹腰带 + 细木横把 + 弯流）
  const snowPorcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf1f7ff,
    roughness: 0.16,
    metalness: 0.04,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
  }));
  const iceBlueGlazeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1658eb,
    roughness: 0.22,
    metalness: 0.10,
    clearcoat: 0.75,
  }));
  const teaSoupMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x925420,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.90,
  }));

  const teapotGroup = new THREE.Group();
  teapotGroup.position.set(-0.26, 0.375, -0.04);
  const potBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.068, 0.028),
    new THREE.Vector2(0.070, 0.062),
    new THREE.Vector2(0.054, 0.092),
    new THREE.Vector2(0.036, 0.102),
    new THREE.Vector2(0.040, 0.108),
  ], 22));
  teapotGroup.add(new THREE.Mesh(potBodyGeo, snowPorcelainMat));
  const potLid = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.037, 0.103),
    new THREE.Vector2(0.031, 0.116),
    new THREE.Vector2(0.011, 0.123),
    new THREE.Vector2(0.002, 0.125),
  ], 18)), snowPorcelainMat);
  const potKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.010, 10, 10)), iceBlueGlazeMat);
  potKnob.position.y = 0.132;
  const potBlueBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.069, 0.0038, 6, 22)), iceBlueGlazeMat);
  potBlueBand.rotation.x = Math.PI * 0.5;
  potBlueBand.position.y = 0.060;
  const potGoldLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.039, 0.0026, 6, 20)), brassMat);
  potGoldLip.rotation.x = Math.PI * 0.5;
  potGoldLip.position.y = 0.107;
  // 弯流壶嘴
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.058, 0.048, 0),
    new THREE.Vector3(0.094, 0.072, 0),
    new THREE.Vector3(0.114, 0.098, 0),
  ]);
  const spoutMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 10, 0.0095, 8, false)), snowPorcelainMat);
  // 东方横把急须木柄
  const sideHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0085, 0.0115, 0.095, 8)), walnutMat);
  sideHandle.rotation.x = Math.PI * 0.5;
  sideHandle.position.set(0, 0.068, -0.095);
  teapotGroup.add(potLid, potKnob, potBlueBand, potGoldLip, spoutMesh, sideHandle);
  verandaTeaGroup.add(teapotGroup);

  // 2 只雪瓷冰蓝釉边茶碗（校准 1.65m 比例：直径 8.2cm × 高 5.4cm + 雕漆圆茶托）
  const bowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.020, 0.0),
    new THREE.Vector2(0.022, 0.008),
    new THREE.Vector2(0.037, 0.025),
    new THREE.Vector2(0.041, 0.052),
    new THREE.Vector2(0.037, 0.054),
    new THREE.Vector2(0.032, 0.018),
    new THREE.Vector2(0.002, 0.013),
  ], 20));
  const teaSteamPuffs = [];
  const teaSteamMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xf4f9ff,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  }));
  [[-0.01, 0.12], [0.11, -0.09]].forEach(([cx, cz], idx) => {
    const coaster = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.048, 0.009, 18)), darkLacquerMat);
    coaster.position.set(cx, 0.378, cz);
    const bowl = new THREE.Mesh(bowlGeo, snowPorcelainMat);
    bowl.position.set(cx, 0.382, cz);
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.040, 0.0026, 6, 18)), iceBlueGlazeMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(cx, 0.435, cz);
    const liquid = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.035, 16)), teaSoupMat);
    liquid.rotation.x = -Math.PI * 0.5;
    liquid.position.set(cx, 0.422, cz);
    verandaTeaGroup.add(coaster, bowl, rim, liquid);

    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Sprite(teaSteamMat);
      sp.position.set(cx, 0.46 + s * 0.12, cz);
      verandaTeaGroup.add(sp);
      teaSteamPuffs.push({ sp, bx: cx, bz: cz, phase: idx * 0.45 + s / 3 });
    }
  });

  // 漆木麦饼果盘（校准直径 25cm，盛放精致手工烤麦饼与糖渍寒梅）
  const plateGroup = new THREE.Group();
  plateGroup.position.set(0.35, 0.369, 0.05);
  const plateGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.122, 0.016),
    new THREE.Vector2(0.128, 0.024),
    new THREE.Vector2(0.118, 0.024),
    new THREE.Vector2(0.084, 0.009),
    new THREE.Vector2(0.002, 0.008),
  ], 22));
  const lacquerPlateMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x3b1b16,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.62,
  }));
  plateGroup.add(new THREE.Mesh(plateGeo, lacquerPlateMat));
  const bakedCakeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdca04c,
    bumpMap: bumpTapestry,
    bumpScale: 0.008,
    roughness: 0.72,
  }));
  const bakedCrustMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b5a22,
    roughness: 0.76,
  }));
  [[-0.036, -0.015, 0.06], [0.038, 0.022, -0.08]].forEach(([mx, mz, rz]) => {
    const cakeGeo = tracker.geo(new THREE.SphereGeometry(0.050, 14, 10));
    cakeGeo.scale(1.0, 0.38, 1.0);
    const cake = new THREE.Mesh(cakeGeo, bakedCakeMat);
    cake.position.set(mx, 0.025, mz);
    cake.rotation.z = rz;
    const sear = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.028, 10)), bakedCrustMat);
    sear.rotation.x = -Math.PI * 0.5;
    sear.position.set(mx, 0.045, mz);
    plateGroup.add(cake, sear);
  });
  const plumFruitMat = tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x8f2438, roughness: 0.34, clearcoat: 0.4 }));
  [[0.008, -0.058], [0.052, -0.042], [-0.052, 0.046]].forEach(([px, pz]) => {
    const berry = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 10, 8)), plumFruitMat);
    berry.position.set(px, 0.022, pz);
    plateGroup.add(berry);
  });
  verandaTeaGroup.add(plateGroup);

  // 缘侧厚实织物方形座布団（替换单薄塑料圆垫）
  function buildSquareZabuton(w, d, h, clothMat, trimMat) {
    const zg = new THREE.Group();
    const gGeo = tracker.geo(new THREE.BoxGeometry(w, h, d, 10, 4, 10));
    const gp = gGeo.attributes.position;
    for (let i = 0; i < gp.count; i++) {
      const x = gp.getX(i);
      const y = gp.getY(i);
      const z = gp.getZ(i);
      const nx = x / (w * 0.5);
      const nz = z / (d * 0.5);
      const r2 = Math.min(1.0, (nx * nx + nz * nz) * 0.58);
      const puff = Math.cos(r2 * Math.PI * 0.5);
      const dimple = Math.exp(-(nx * nx + nz * nz) * 14.0) * 0.24;
      if (y > 0) {
        gp.setY(i, y * (0.46 + 0.72 * puff - dimple));
      } else {
        gp.setY(i, y * (0.62 + 0.38 * puff));
      }
      // 柔和微圆角收边
      const cornerShrink = 1.0 - 0.06 * Math.abs(nx * nz);
      gp.setX(i, x * cornerShrink);
      gp.setZ(i, z * cornerShrink);
    }
    gGeo.computeVertexNormals();
    const pad = new THREE.Mesh(gGeo, clothMat);
    pad.position.y = h * 0.52;
    pad.castShadow = true;
    pad.receiveShadow = true;
    zg.add(pad);
    // 四角精巧流苏结
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const tassel = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 7, 6)), trimMat);
      tassel.position.set(sx * (w * 0.48), h * 0.42, sz * (d * 0.48));
      zg.add(tassel);
    });
    zg.add(H.createContactShadowDecal(tracker, { w: w * 1.24, d: d * 1.24, opacity: 0.36, shape: 'rect' }));
    return zg;
  }

  const zabutonClothTex = (() => {
    const cv = makeSafeCanvas(256, 256);
    if (!cv) return null;
    const g = cv.getContext('2d');
    if (!g) return null;
    g.fillStyle = '#223a60';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(218, 232, 248, 0.14)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 256; i += 8) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
    }
    g.strokeStyle = 'rgba(212, 180, 110, 0.38)';
    g.lineWidth = 5;
    g.strokeRect(14, 14, 228, 228);
    const t = new THREE.CanvasTexture(cv);
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return tracker.tex(t);
  })();
  const verandaZabutonMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: zabutonClothTex,
    bumpMap: bumpTapestry,
    bumpScale: 0.014,
    roughness: 0.90,
  }));
  const seatGroup = buildSquareZabuton(0.68, 0.68, 0.11, verandaZabutonMat, wrapIvoryMat);
  // 左移至 (1.48, 0.008, 2.42)：与茶桌左前铜脚 (2.131, 2.590) 含流苏净距 >= 0.25m、距后方门槛 >= 0.20m，彻底零穿模！
  seatGroup.position.set(1.48, 0.008, 2.42);
  seatGroup.rotation.y = 0.12;
  group.add(seatGroup);

  // 古风线装剑术手札组（右移至 x=3.82, z=2.45，与茶桌右腿净距 >= 0.32m 彻底零穿模！）
  const swordNotesGroup = new THREE.Group();
  swordNotesGroup.position.set(3.82, 0.008, 2.45);
  swordNotesGroup.rotation.y = -0.24;
  group.add(swordNotesGroup);
  swordNotesGroup.add(H.createContactShadowDecal(tracker, { w: 0.96, d: 0.72, opacity: 0.36, shape: 'rect' }));

  const xianzhuangCoverTex = (() => {
    const cv = makeSafeCanvas(256, 340);
    if (!cv) return null;
    const g = cv.getContext('2d');
    if (!g) return null;
    g.fillStyle = '#20385e';
    g.fillRect(0, 0, 256, 340);
    // 粗麻布纹
    g.fillStyle = 'rgba(255,255,255,0.04)';
    for (let y = 0; y < 340; y += 4) g.fillRect(0, y, 256, 1);
    // 白色竖式素雅竹叶纹签条（零文字）
    g.fillStyle = '#f5efe2';
    g.fillRect(36, 36, 46, 168);
    g.strokeStyle = '#9b8358';
    g.lineWidth = 2;
    g.strokeRect(39, 39, 40, 162);
    g.strokeStyle = '#365848';
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(59, 184);
    g.quadraticCurveTo(64, 120, 56, 56);
    g.stroke();
    [[64, 88, 0.5], [52, 118, -0.5], [64, 148, 0.45]].forEach(([bx, by, rot]) => {
      g.save();
      g.translate(bx, by);
      g.rotate(rot);
      g.fillStyle = '#47725d';
      g.beginPath();
      g.ellipse(0, 0, 10, 3.2, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    });
    // 右侧四孔传统白线装订线
    g.strokeStyle = '#f1eadc';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(230, 18); g.lineTo(230, 322);
    [52, 130, 210, 288].forEach((hy) => {
      g.moveTo(230, hy); g.lineTo(256, hy);
    });
    g.stroke();
    const t = new THREE.CanvasTexture(cv);
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return tracker.tex(t);
  })();

  const openNotesPageTex = (() => {
    const cv = makeSafeCanvas(512, 320);
    if (!cv) return null;
    const g = cv.getContext('2d');
    if (!g) return null;
    g.fillStyle = '#f4ede0';
    g.fillRect(0, 0, 512, 320);
    // 传统朱丝栏界格与中缝鱼尾
    g.strokeStyle = 'rgba(148, 92, 64, 0.34)';
    g.lineWidth = 1.6;
    g.strokeRect(18, 20, 224, 280);
    g.strokeRect(270, 20, 224, 280);
    for (let x = 52; x < 240; x += 34) {
      g.beginPath(); g.moveTo(x, 20); g.lineTo(x, 300); g.stroke();
    }
    // 右页手绘剑式弧线图解
    g.strokeStyle = '#253244';
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(310, 236); g.quadraticCurveTo(372, 118, 456, 86);
    g.stroke();
    g.strokeStyle = '#b91c1c';
    g.lineWidth = 2.0;
    g.setLineDash([6, 4]);
    g.beginPath();
    g.arc(386, 170, 56, -Math.PI * 0.78, Math.PI * 0.25);
    g.stroke();
    g.setLineDash([]);
    // 左页提瓦特/枫丹风花体剑术手记（零汉字/英文字母）
    if (H && typeof H.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(g, 30, 36, 198, 248, {
        size: 13,
        lineHeight: 24,
        lines: 7,
        color: '#253244',
        titleColor: '#1b2638',
        accentColor: '#b91c1c',
        seed: 3307,
        withHeader: true,
        withDivider: true,
        withWaxSeal: true,
        sealColor: '#b91c1c',
      });
    }
    const t = new THREE.CanvasTexture(cv);
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return tracker.tex(t);
  })();

  const xianzhuangCoverMat = tracker.mat(new THREE.MeshStandardMaterial({ map: xianzhuangCoverTex, roughness: 0.86 }));
  const xianzhuangPageMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf3ecdc, roughness: 0.88 }));
  const openPageMat = tracker.mat(new THREE.MeshStandardMaterial({ map: openNotesPageTex, roughness: 0.86 }));

  // 叠放 3 册线装古籍
  for (let b = 0; b < 3; b++) {
    const book = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.24, 0.032, 0.32)),
      [xianzhuangPageMat, xianzhuangPageMat, xianzhuangCoverMat, xianzhuangCoverMat, xianzhuangPageMat, xianzhuangPageMat]
    );
    book.position.set(-0.20 + b * 0.012, 0.016 + b * 0.033, -0.06 + (b % 2) * 0.014);
    book.rotation.y = (b - 1) * 0.10;
    book.castShadow = true;
    swordNotesGroup.add(book);
  }
  // 旁边摊开的一册宣纸剑术手札（微弧翻页曲面 + 独立微弧书脊 + 压纸铜镇尺）
  const openBookBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.47, 0.012, 0.305)), indigoClothMat);
  openBookBase.position.set(0.18, 0.006, 0.06);
  const openPageBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.445, 0.014, 0.285)), xianzhuangPageMat);
  openPageBlock.position.set(0.18, 0.016, 0.06);
  const openSpine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.305, 8)), indigoClothMat);
  openSpine.rotation.x = Math.PI * 0.5;
  openSpine.position.set(0.18, 0.011, 0.06);

  const openPagesGeo = tracker.geo(new THREE.PlaneGeometry(0.44, 0.28, 18, 4));
  openPagesGeo.rotateX(-Math.PI * 0.5);
  const opPos = openPagesGeo.attributes.position;
  for (let i = 0; i < opPos.count; i++) {
    const px = opPos.getX(i); // [-0.22, +0.22]
    const ax = Math.min(1.0, Math.abs(px) / 0.22);
    // 真实书脊中缝微凹 + 左右摊开纸页优雅微弧隆起
    const archY = Math.sin(ax * Math.PI) * 0.018 + ax * 0.004;
    opPos.setY(i, archY);
  }
  openPagesGeo.computeVertexNormals();
  const openPages = new THREE.Mesh(openPagesGeo, openPageMat);
  openPages.position.set(0.18, 0.023, 0.06);

  const paperWeight = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.016, 0.20)), brassMat);
  paperWeight.position.set(0.07, 0.044, 0.06);
  paperWeight.rotation.y = 0.08;
  const bookmarkRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.020, 0.004, 0.14)), crimsonCordMat);
  bookmarkRibbon.position.set(0.18, 0.026, 0.22);
  swordNotesGroup.add(openBookBase, openPageBlock, openSpine, openPages, paperWeight, bookmarkRibbon);

  /* ==========================================================================
   * 【五】R5 定制招牌物 ③：霁馆花梨画框屏架（撤出右侧观雪大窗与 NPC 遮挡轴线，迁至西翼实墙前 (-10.55, 0, -4.50)！）
   *      显式绑定 painting_gallery_alpine 并提亮暖光还原雪山城堡！
   * ========================================================================== */

  // 1. 西翼实墙前花梨镂空画框屏架 @ (-9.95, 0, -4.25)（姿态端正舒展，与后窗/立柱/乌木刀几留足清晰净距！）
  const easelGroup = new THREE.Group();
  easelGroup.name = 'jikan_gallery_screen';
  easelGroup.position.set(-9.95, 0, -4.25);
  easelGroup.rotation.y = 0.16;
  group.add(easelGroup);

  easelGroup.add(H.createContactShadowDecal(tracker, { w: 2.34, d: 0.88, opacity: 0.42, shape: 'rect' }));

  [-1.06, 1.06].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 2.22, 0.09)), walnutMat);
    post.position.set(px, 1.11, 0);
    post.castShadow = true;
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.10, 0.56)), walnutMat);
    foot.position.set(px, 0.05, 0);
    const ferrule = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.06, 0.11)), brassMat);
    ferrule.position.set(px, 2.22, 0);
    easelGroup.add(post, foot, ferrule);
  });
  [0.50, 2.12].forEach((by) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.075, 0.08)), walnutMat);
    bar.position.set(0, by, 0);
    easelGroup.add(bar);
  });
  // 中间分隔细竖棂，明确分隔油画与梅雪诗笺两栏（x = +0.26）
  const dividerPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 1.62, 0.065)), walnutMat);
  dividerPost.position.set(0.26, 1.31, 0);
  easelGroup.add(dividerPost);

  // 左主画：显式绑定 worldTex.artTexture('painting_gallery_alpine')（彻底修复错配星图 Bug，彻底移除现代 LED 灯条！）
  const alpinePaintGroup = new THREE.Group();
  alpinePaintGroup.position.set(-0.38, 1.32, 0.04); // 宽度 1.04 => 右缘 x = +0.14，与分隔棂及诗笺保持充分净空！
  const pw = 1.04;
  const ph = 0.84;
  const fw = 0.055;
  const frameOuter = new THREE.Shape();
  frameOuter.moveTo(-pw * 0.5, -ph * 0.5);
  frameOuter.lineTo(pw * 0.5, -ph * 0.5);
  frameOuter.lineTo(pw * 0.5, ph * 0.5);
  frameOuter.lineTo(-pw * 0.5, ph * 0.5);
  frameOuter.closePath();
  const frameHole = new THREE.Path();
  frameHole.moveTo(-pw * 0.5 + fw, -ph * 0.5 + fw);
  frameHole.lineTo(pw * 0.5 - fw, -ph * 0.5 + fw);
  frameHole.lineTo(pw * 0.5 - fw, ph * 0.5 - fw);
  frameHole.lineTo(-pw * 0.5 + fw, ph * 0.5 - fw);
  frameHole.closePath();
  frameOuter.holes.push(frameHole);
  const alpineFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameOuter, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  }));
  const alpineFrameMesh = new THREE.Mesh(alpineFrameGeo, walnutMat);
  alpineFrameMesh.castShadow = true;
  // 细雅淡金内框线
  const goldInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw - fw * 1.82, ph - fw * 1.82, 0.022)), brassMat);
  goldInlay.position.z = 0.016;

  const alpineArtTex = worldTex && typeof worldTex.artTexture === 'function'
    ? worldTex.artTexture('painting_gallery_alpine')
    : null;
  if (alpineArtTex) {
    alpineArtTex.wrapS = THREE.ClampToEdgeWrapping;
    alpineArtTex.wrapT = THREE.ClampToEdgeWrapping;
    alpineArtTex.repeat.set(1, 1);
    alpineArtTex.offset.set(0, 0);
  }
  const alpineCanvasMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: alpineArtTex,
    normalMap: (alpineArtTex && alpineArtTex.userData && alpineArtTex.userData.normalMap) || null,
    color: 0xffffff,
    roughness: 0.44,
    metalness: 0.02,
    emissive: new THREE.Color(0xfff4e2),
    emissiveMap: alpineArtTex,
    emissiveIntensity: 0.46,
  }));
  const alpineCanvasMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(pw - fw * 2.02, ph - fw * 2.02)),
    alpineCanvasMat
  );
  alpineCanvasMesh.position.z = 0.032;
  alpinePaintGroup.add(alpineFrameMesh, goldInlay, alpineCanvasMesh);
  easelGroup.add(alpinePaintGroup);

  // 右副轴：高精梅雪清咏立轴小笺（置于 x = +0.66，宽 0.40 => 左缘 +0.46，滚轴左端 +0.43，与画框右缘 +0.14 净距 0.29m >= 0.14m！）
  const poemScrollTex = createPlumPoemScrollTex(THREE, tracker);
  const poemScrollMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.40, 0.86)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: poemScrollTex,
      emissive: new THREE.Color(0xfff5e4),
      emissiveMap: poemScrollTex,
      emissiveIntensity: 0.24,
      roughness: 0.78,
      side: THREE.DoubleSide,
    }))
  );
  poemScrollMesh.position.set(0.66, 1.32, 0.045);
  const scrollRodGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.45, 8));
  scrollRodGeo.rotateZ(Math.PI * 0.5);
  const rodTop = new THREE.Mesh(scrollRodGeo, darkLacquerMat);
  rodTop.position.set(0.66, 1.75, 0.045);
  const rodBot = new THREE.Mesh(scrollRodGeo, darkLacquerMat);
  rodBot.position.set(0.66, 0.89, 0.045);
  // 白玉轴头点缀
  [-0.23, 0.23].forEach((ox) => {
    const capT = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.026, 8)), snowPorcelainMat);
    capT.rotation.z = Math.PI * 0.5;
    capT.position.set(0.66 + ox, 1.75, 0.045);
    const capB = capT.clone();
    capB.position.y = 0.89;
    easelGroup.add(capT, capB);
  });
  easelGroup.add(poemScrollMesh, rodTop, rodBot);

  // 屏架顶额胡桃漆木鎏金「霁馆霜月仙鹤」冠徽牌（双铜座柱承接顶梁 y=2.1575，绝不触碰下方油画与立轴）
  const jikanPropCrestMat = jikanCrestTex
    ? tracker.mat(new THREE.MeshStandardMaterial({
        map: jikanCrestTex,
        ...(jikanCrestNormal ? { normalMap: jikanCrestNormal, normalScale: new THREE.Vector2(0.40, 0.40) } : {}),
        ...(jikanCrestRough ? { roughnessMap: jikanCrestRough } : {}),
        color: 0xffffff,
        emissive: new THREE.Color(0xf6ead4),
        emissiveMap: jikanCrestTex,
        emissiveIntensity: 0.24,
        roughness: 0.46,
        metalness: 0.14,
      }))
    : null;
  if (jikanPropCrestMat) {
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 2.38, 0);
    const crownBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.38, 0.040)), walnutMat);
    const crownTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.33, 0.33, 0.044)), brassMat);
    const crownFaceF = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.305, 0.305)), jikanPropCrestMat);
    crownFaceF.position.z = 0.024;
    const crownFaceB = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.305, 0.305)), jikanPropCrestMat);
    crownFaceB.rotation.y = Math.PI;
    crownFaceB.position.z = -0.024;
    crownGroup.add(crownBack, crownTrim, crownFaceF, crownFaceB);
    [-0.12, 0.12].forEach((px) => {
      const peg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.055, 8)), brassMat);
      peg.position.set(px, -0.205, 0);
      crownGroup.add(peg);
    });
    easelGroup.add(crownGroup);
  }

  // 2. 东翼茶席低矮「霁馆雪月双折风炉先屏风（Furosaki Byobu）」@ (6.65, 0.008, -4.15)
  // 整体东移并微内旋 -0.32，完整避开 NPC 霁岚投影，让水墨雪梅左扇 + GPT 仙鹤右扇 + 铜合页同时清晰亮相！
  const byobuLeftTex = (() => {
    const cv = makeSafeCanvas(384, 512);
    if (!cv) return null;
    const g = cv.getContext('2d');
    if (!g) return null;
    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#eef3f8');
    bg.addColorStop(0.55, '#e8edf2');
    bg.addColorStop(1, '#dce3ec');
    g.fillStyle = bg;
    g.fillRect(0, 0, 384, 512);
    // 宣纸细纤维
    g.fillStyle = 'rgba(130, 146, 168, 0.06)';
    for (let y = 0; y < 512; y += 5) g.fillRect(0, y, 384, 1);
    // 淡青靛蓝水墨远雪峰
    const mGrad = g.createLinearGradient(0, 290, 0, 512);
    mGrad.addColorStop(0, 'rgba(54, 82, 128, 0.28)');
    mGrad.addColorStop(0.65, 'rgba(72, 102, 148, 0.14)');
    mGrad.addColorStop(1, 'rgba(220, 227, 236, 0.04)');
    g.fillStyle = mGrad;
    g.beginPath();
    g.moveTo(0, 390);
    g.quadraticCurveTo(108, 300, 214, 355);
    g.quadraticCurveTo(304, 308, 384, 344);
    g.lineTo(384, 512);
    g.lineTo(0, 512);
    g.closePath();
    g.fill();
    // 素雅斜梅细枝与雪白梅点
    g.strokeStyle = 'rgba(42, 46, 58, 0.72)';
    g.lineWidth = 4.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 210);
    g.bezierCurveTo(92, 198, 174, 164, 266, 118);
    g.moveTo(132, 184);
    g.quadraticCurveTo(188, 214, 244, 238);
    g.stroke();
    [[148, 172, 8], [198, 150, 9], [248, 126, 7], [216, 224, 8], [94, 196, 7]].forEach(([bx, by, br]) => {
      g.fillStyle = 'rgba(255, 255, 255, 0.92)';
      g.beginPath();
      g.arc(bx, by, br, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(198, 164, 98, 0.72)';
      g.lineWidth = 1.4;
      g.stroke();
    });
    // 淡金内框线
    g.strokeStyle = 'rgba(186, 156, 98, 0.65)';
    g.lineWidth = 4;
    g.strokeRect(18, 18, 348, 476);
    const t = new THREE.CanvasTexture(cv);
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return tracker.tex(t);
  })();

  const byobuSilkBgMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x162756,
    bumpMap: bumpTapestry,
    bumpScale: 0.012,
    roughness: 0.84,
    metalness: 0.04,
  }));
  const byobuLeftMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: byobuLeftTex,
    color: 0xffffff,
    emissive: new THREE.Color(0xf4f0e6),
    emissiveMap: byobuLeftTex,
    emissiveIntensity: 0.14,
    roughness: 0.78,
    metalness: 0.02,
  }));

  const byobuGroup = new THREE.Group();
  byobuGroup.name = 'jikan_furosaki_byobu';
  byobuGroup.position.set(6.48, 0.008, -4.22);
  byobuGroup.rotation.y = -0.28;
  group.add(byobuGroup);
  byobuGroup.add(H.createContactShadowDecal(tracker, { w: 1.72, d: 0.62, opacity: 0.40, shape: 'rect' }));

  const leafW = 0.78;
  const leafH = 0.94;
  const leafD = 0.036;
  const bFrameW = 0.042;
  const byobuSideStileGeo = tracker.geo(new THREE.BoxGeometry(bFrameW, leafH, leafD));
  const byobuRailGeo = tracker.geo(new THREE.BoxGeometry(leafW - bFrameW * 2, bFrameW, leafD));
  const byobuCoreGeo = tracker.geo(new THREE.BoxGeometry(leafW - bFrameW * 2 + 0.004, leafH - bFrameW * 2 + 0.004, 0.018));
  const kanaguHGeo = tracker.geo(new THREE.BoxGeometry(0.082, 0.034, leafD + 0.006));
  const kanaguVGeo = tracker.geo(new THREE.BoxGeometry(0.034, 0.082, leafD + 0.006));

  function buildByobuLeaf(sideDir, withCrest) {
    const lg = new THREE.Group();
    const ox = sideDir * (leafW * 0.5);
    const stileL = new THREE.Mesh(byobuSideStileGeo, darkLacquerMat);
    stileL.position.set(ox - leafW * 0.5 + bFrameW * 0.5, leafH * 0.5, 0);
    stileL.castShadow = true;
    const stileR = new THREE.Mesh(byobuSideStileGeo, darkLacquerMat);
    stileR.position.set(ox + leafW * 0.5 - bFrameW * 0.5, leafH * 0.5, 0);
    stileR.castShadow = true;
    const railTop = new THREE.Mesh(byobuRailGeo, darkLacquerMat);
    railTop.position.set(ox, leafH - bFrameW * 0.5, 0);
    const railBot = new THREE.Mesh(byobuRailGeo, darkLacquerMat);
    railBot.position.set(ox, bFrameW * 0.5, 0);
    const coreSlab = new THREE.Mesh(byobuCoreGeo, byobuSilkBgMat);
    coreSlab.position.set(ox, leafH * 0.5, 0);
    lg.add(stileL, stileR, railTop, railBot, coreSlab);

    // 传统雕金包角金具（kanagu：四角 L 形鎏金铜饰片，彻底告别单薄纸片屏风！）
    [[-1, 0], [-1, 1], [1, 0], [1, 1]].forEach(([sx, isTop]) => {
      const cx = ox + sx * (leafW * 0.5 - 0.042);
      const cy = isTop ? leafH - 0.018 : 0.018;
      const kh = new THREE.Mesh(kanaguHGeo, brassMat);
      kh.position.set(cx, cy, 0);
      const kv = new THREE.Mesh(kanaguVGeo, brassMat);
      kv.position.set(ox + sx * (leafW * 0.5 - 0.018), isTop ? leafH - 0.042 : 0.042, 0);
      lg.add(kh, kv);
    });

    // 淡金细内压线框（方正直角，无圆框套圆框）
    const trimTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(leafW - bFrameW * 2, 0.012, 0.024)), brassMat);
    trimTop.position.set(ox, leafH - bFrameW - 0.006, 0.003);
    const trimBot = trimTop.clone();
    trimBot.position.y = bFrameW + 0.006;
    lg.add(trimTop, trimBot);

    if (withCrest && jikanPropCrestMat) {
      // 1:1 居中镶嵌霁馆霜月仙鹤茶烟家纹织锦，上下配深靛青织锦留白与细金界线
      const crestPanel = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.66, 0.66)), jikanPropCrestMat);
      crestPanel.position.set(ox, leafH * 0.5, 0.012);
      const sepTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.008, 0.008)), brassMat);
      sepTop.position.set(ox, leafH * 0.5 + 0.335, 0.011);
      const sepBot = sepTop.clone();
      sepBot.position.y = leafH * 0.5 - 0.335;
      lg.add(crestPanel, sepTop, sepBot);
    } else {
      const inkPanel = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(leafW - bFrameW * 2 - 0.01, leafH - bFrameW * 2 - 0.02)),
        byobuLeftMat
      );
      inkPanel.position.set(ox, leafH * 0.5, 0.012);
      lg.add(inkPanel);
    }
    return lg;
  }

  const byobuLeftLeaf = buildByobuLeaf(-1, false);
  byobuLeftLeaf.rotation.y = 0.34;
  const byobuRightLeaf = buildByobuLeaf(1, true);
  byobuRightLeaf.rotation.y = -0.24;
  byobuGroup.add(byobuLeftLeaf, byobuRightLeaf);

  // 中缝 3 枚拉丝黄铜折页合页
  [0.20, 0.47, 0.74].forEach((hy) => {
    const hinge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.075, 8)), brassMat);
    hinge.position.set(0, hy, 0);
    byobuGroup.add(hinge);
  });

  // 风铃清响柔和同心声波光环（联动 jikan.js 位于 (6.2, 3.35, -2.45) 的唯一雅致草叶风铃）
  const chimeWaveRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x99e2d0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const chimeWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.14, 0.21, 24)), chimeWaveRingMat);
  chimeWaveRing.position.set(6.2, 3.35, -2.45);
  chimeWaveRing.visible = false;
  group.add(chimeWaveRing);

  /* ==========================================================================
   * 【六】R6 次级微细节与庭院禅韵（蹲踞石水钵、高细分有机雪石组、霜花灌丛、地面散落）
   * ========================================================================== */

  // 1. 后院苔石蹲踞水钵（Tsukubai · 按 sampleSnowY 动态落底并底部延展埋雪 6cm，零浮空）
  const tsukubai = new THREE.Group();
  const tsukubaiY = sampleSnowY(-3.45, -7.15) - 0.03;
  tsukubai.position.set(-3.45, tsukubaiY, -7.15);
  const basinGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.06),
    new THREE.Vector2(0.30, -0.06),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.36, 0.16),
    new THREE.Vector2(0.34, 0.42),
    new THREE.Vector2(0.29, 0.46),
    new THREE.Vector2(0.22, 0.44),
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.002, 0.34),
  ], 18));
  const basinMesh = new THREE.Mesh(basinGeo, stoneMat);

  // 3A 微涟漪蹲踞水面（H.createWaterPlane · fountain 冰晶青清泉预设 + 石钵底质 + 旁侧石灯笼柔影）
  const basinWater = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 0.22,
    preset: 'fountain',
    bedStyle: 'stone',
    bedColor: 0x526778,
    maxDepth: 0.35,
    waveAmp: 0.08,
    flowSpeed: 0.24,
    lanterns: [
      { x: -5.0, y: 1.55, z: -7.80, color: 0xffc67a, intensity: 0.72 },
    ],
  });
  basinWater.mesh.position.y = 0.40;

  // 竹立柱与微向下倾的细竹笕出水筒（立柱底端向下延展 6cm 稳扎雪坡）
  const spoutPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.78, 10)), bambooMat);
  spoutPost.position.set(-0.34, 0.33, -0.10);
  const spoutPipe = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.42, 10)), bambooMat);
  spoutPipe.rotation.z = -1.78;
  spoutPipe.position.set(-0.16, 0.61, -0.06);

  // 竹筒黑润内孔（增强近观竹口纵深）
  const spoutBoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x132018 }));
  const spoutBore = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.014, 10)), spoutBoreMat);
  spoutBore.position.set(0.044, 0.566, -0.06);
  spoutBore.rotation.y = Math.PI * 0.5;

  // 细竹筒抛物线落水丝（自定义流动冰晶水丝 GLSL，带高光丝流 + ACES 色调映射防过曝）
  const streamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.042, 0.562, -0.060),
    new THREE.Vector3(0.058, 0.525, -0.058),
    new THREE.Vector3(0.066, 0.468, -0.056),
    new THREE.Vector3(0.068, 0.400, -0.055),
  ]);
  const streamGeo = tracker.geo(new THREE.TubeGeometry(streamCurve, 14, 0.0072, 8, false));
  const streamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uNight: { value: 0 },
      uDusk: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uNight;
      uniform float uDusk;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fres = pow(1.0 - clamp(abs(dot(normalize(vNormalW), V)), 0.0, 1.0), 1.8);
        // 沿水丝由竹口向下流动的细密晶亮水丝纹（uv.x 沿管长 0 -> 1）
        float flow1 = sin(vUv.x * 24.0 - uTime * 11.5) * 0.5 + 0.5;
        float flow2 = cos(vUv.x * 42.0 - uTime * 16.0 + vUv.y * 6.2831) * 0.5 + 0.5;
        float streak = smoothstep(0.32, 0.92, flow1 * 0.62 + flow2 * 0.38);
        float endFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        vec3 baseCol = mix(vec3(0.56, 0.80, 0.94), vec3(0.88, 0.96, 1.00), streak * 0.62 + fres * 0.38);
        baseCol *= mix(1.0, 0.68, clamp(uNight * 0.72 + uDusk * 0.20, 0.0, 1.0));
        float alpha = clamp((0.46 + streak * 0.28 + fres * 0.20) * (0.65 + 0.35 * endFade), 0.0, 0.84);
        gl_FragColor = vec4(baseCol, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  const waterStreamMesh = new THREE.Mesh(streamGeo, streamMat);
  waterStreamMesh.renderOrder = 3;

  // 落水点细沫微白泡沫环（随落水节奏微呼吸，与蹲踞水面微涟漪无缝衔接）
  const splashRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdff4ff,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const splashRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.008, 0.024, 16)), splashRingMat);
  splashRing.rotation.x = -Math.PI * 0.5;
  splashRing.position.set(0.068, 0.404, -0.055);
  splashRing.renderOrder = 3;

  const mossCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 14, 10)), mossMat);
  mossCap.scale.set(1.2, 0.38, 1.0);
  mossCap.position.set(0.24, 0.05, 0.20);
  tsukubai.add(
    basinMesh,
    basinWater.mesh,
    spoutPost,
    spoutPipe,
    spoutBore,
    waterStreamMesh,
    splashRing,
    mossCap,
    H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.42, y: 0.042 })
  );
  group.add(tsukubai);

  // 2. 削面锐脊天然庭石组（多方向切面削平 + 锐利石脊噪点 + 高频岩石凹凸法线贴图，彻底告别光滑灰肥皂！）
  function createSnowRockTexSuite() {
    const cv = makeSafeCanvas(512, 512);
    if (!cv) return { map: null, normalMap: null, roughnessMap: null };
    const g = cv.getContext('2d');
    if (!g) return { map: null, normalMap: null, roughnessMap: null };

    // 纵向映射：v=0(顶部) 柔和积雪过渡 -> v=0.32~0.48 不规则雪缘 -> 下部削面青灰岩石肌理
    const baseG = g.createLinearGradient(0, 0, 0, 512);
    baseG.addColorStop(0.0, '#eef5fc');
    baseG.addColorStop(0.22, '#e2edf8');
    baseG.addColorStop(0.35, '#8fa3b7');
    baseG.addColorStop(0.50, '#5d6b7c');
    baseG.addColorStop(0.76, '#485463');
    baseG.addColorStop(1.0, '#323b46');
    g.fillStyle = baseG;
    g.fillRect(0, 0, 512, 512);

    let rs = 4219;
    const rrand = () => { rs = (rs * 16807) % 2147483647; return (rs - 1) / 2147483646; };

    // 同步绘制高频岩石凹凸高度图（用于生成真实锐利切面与石裂法线贴图）与粗糙度贴图
    const hCv = makeSafeCanvas(512, 512);
    const rCv = makeSafeCanvas(512, 512);
    const hg = hCv ? hCv.getContext('2d') : null;
    const rg = rCv ? rCv.getContext('2d') : null;
    if (hg) {
      hg.fillStyle = '#808080';
      hg.fillRect(0, 0, 512, 512);
    }
    if (rg) {
      const rGrad = rg.createLinearGradient(0, 0, 0, 512);
      rGrad.addColorStop(0.0, '#b4b4b4'); // 顶雪略带细霜微光
      rGrad.addColorStop(0.34, '#c4c4c4');
      rGrad.addColorStop(0.45, '#e8e8e8'); // 粗砺石面高粗糙度
      rGrad.addColorStop(1.0, '#f2f2f2');
      rg.fillStyle = rGrad;
      rg.fillRect(0, 0, 512, 512);
    }

    // 自然波浪雪缘与石隙残雪
    g.fillStyle = '#ebf3fb';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(512, 0);
    g.lineTo(512, 160);
    for (let x = 512; x >= 0; x -= 16) {
      const wave = 152 + Math.sin(x * 0.036) * 26 + Math.cos(x * 0.085) * 14;
      g.lineTo(x, wave);
    }
    g.closePath();
    g.fill();

    // 锐利多边形岩石削面片区与明暗棱脊（彻底打破圆滑均一灰面）
    for (let i = 0; i < 110; i++) {
      const cx = rrand() * 512;
      const cy = 150 + rrand() * 360;
      const rx = 14 + rrand() * 34;
      const ry = 8 + rrand() * 20;
      const sides = 4 + Math.floor(rrand() * 3);
      const baseAng = rrand() * Math.PI * 2;
      const bright = i % 3 === 0;
      const mossy = i % 11 === 0;
      g.fillStyle = mossy
        ? 'rgba(64, 98, 72, 0.26)'
        : (bright ? 'rgba(176, 194, 212, 0.16)' : 'rgba(28, 35, 46, 0.26)');
      g.beginPath();
      for (let s = 0; s < sides; s++) {
        const a = baseAng + (s / sides) * Math.PI * 2 + (rrand() - 0.5) * 0.35;
        const px = cx + Math.cos(a) * rx;
        const py = cy + Math.sin(a) * ry;
        if (s === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();

      if (hg) {
        const hShade = bright ? 168 + Math.floor(rrand() * 48) : 64 + Math.floor(rrand() * 44);
        hg.fillStyle = `rgba(${hShade},${hShade},${hShade},0.48)`;
        hg.beginPath();
        for (let s = 0; s < sides; s++) {
          const a = baseAng + (s / sides) * Math.PI * 2;
          const px = cx + Math.cos(a) * rx;
          const py = cy + Math.sin(a) * ry;
          if (s === 0) hg.moveTo(px, py); else hg.lineTo(px, py);
        }
        hg.closePath();
        hg.fill();
      }
    }

    // 锐利石缝裂纹与层理暗槽
    for (let c = 0; c < 46; c++) {
      let lx = rrand() * 512;
      let ly = 155 + rrand() * 345;
      const segs = 3 + Math.floor(rrand() * 4);
      const dirA = (rrand() - 0.5) * 1.1;
      const pts = [[lx, ly]];
      for (let s = 0; s < segs; s++) {
        lx += Math.cos(dirA + (rrand() - 0.5) * 0.65) * (18 + rrand() * 26);
        ly += Math.sin(dirA + (rrand() - 0.5) * 0.65) * (10 + rrand() * 18);
        pts.push([lx, ly]);
      }
      // 暗裂缝
      g.strokeStyle = 'rgba(20, 26, 34, 0.54)';
      g.lineWidth = 1.4 + rrand() * 1.8;
      g.beginPath();
      pts.forEach(([px, py], idx) => { if (idx === 0) g.moveTo(px, py); else g.lineTo(px, py); });
      g.stroke();
      // 裂缘细浅高光脊
      g.strokeStyle = 'rgba(196, 212, 228, 0.24)';
      g.lineWidth = 1.0;
      g.beginPath();
      pts.forEach(([px, py], idx) => { if (idx === 0) g.moveTo(px, py - 1.5); else g.lineTo(px, py - 1.5); });
      g.stroke();

      if (hg) {
        hg.strokeStyle = 'rgba(18, 18, 18, 0.85)';
        hg.lineWidth = 2.4 + rrand() * 1.6;
        hg.beginPath();
        pts.forEach(([px, py], idx) => { if (idx === 0) hg.moveTo(px, py); else hg.lineTo(px, py); });
        hg.stroke();
        hg.strokeStyle = 'rgba(235, 235, 235, 0.45)';
        hg.lineWidth = 1.4;
        hg.beginPath();
        pts.forEach(([px, py], idx) => { if (idx === 0) hg.moveTo(px, py - 2.0); else hg.lineTo(px, py - 2.0); });
        hg.stroke();
      }
    }

    // 高频矿物粗砾颗粒噪点
    for (let i = 0; i < 1200; i++) {
      const rx = rrand() * 512;
      const ry = 155 + rrand() * 355;
      const sz = 1.2 + rrand() * 3.4;
      g.fillStyle = i % 3 === 0 ? 'rgba(24, 30, 40, 0.26)' : 'rgba(202, 216, 230, 0.16)';
      g.fillRect(rx, ry, sz, sz * 0.85);
      if (hg) {
        const hv = i % 2 === 0 ? 215 : 42;
        hg.fillStyle = `rgba(${hv},${hv},${hv},0.34)`;
        hg.fillRect(rx, ry, sz * 1.1, sz);
      }
    }

    // 顶雪微蓝阴影肌理
    for (let i = 0; i < 160; i++) {
      const sx = rrand() * 512;
      const sy = rrand() * 165;
      g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.30)' : 'rgba(176, 206, 236, 0.18)';
      g.beginPath();
      g.ellipse(sx, sy, 6 + rrand() * 16, 3 + rrand() * 7, 0, 0, Math.PI * 2);
      g.fill();
      if (hg) {
        const sh = i % 2 === 0 ? 152 : 112;
        hg.fillStyle = `rgba(${sh},${sh},${sh},0.22)`;
        hg.beginPath();
        hg.ellipse(sx, sy, 6 + rrand() * 14, 3 + rrand() * 6, 0, 0, Math.PI * 2);
        hg.fill();
      }
    }

    const diffTex = new THREE.CanvasTexture(cv);
    if ('SRGBColorSpace' in THREE) diffTex.colorSpace = THREE.SRGBColorSpace;
    diffTex.wrapS = THREE.RepeatWrapping;
    diffTex.wrapT = THREE.ClampToEdgeWrapping;
    diffTex.anisotropy = 4;
    diffTex.needsUpdate = true;

    // Sobel 高度转切线空间高频岩石法线贴图
    let normalTex = null;
    if (hCv && hg) {
      const nCv = makeSafeCanvas(512, 512);
      const ng = nCv ? nCv.getContext('2d') : null;
      if (nCv && ng && typeof hg.getImageData === 'function') {
        const src = hg.getImageData(0, 0, 512, 512).data;
        const dstImg = ng.createImageData(512, 512);
        const dst = dstImg.data;
        const strength = 3.6;
        const sampleH = (x, y) => {
          const wx = (x + 512) & 511;
          const wy = Math.max(0, Math.min(511, y));
          return src[(wy * 512 + wx) * 4] / 255.0;
        };
        for (let y = 0; y < 512; y++) {
          for (let x = 0; x < 512; x++) {
            const tl = sampleH(x - 1, y - 1);
            const t = sampleH(x, y - 1);
            const tr = sampleH(x + 1, y - 1);
            const l = sampleH(x - 1, y);
            const r = sampleH(x + 1, y);
            const bl = sampleH(x - 1, y + 1);
            const b = sampleH(x, y + 1);
            const br = sampleH(x + 1, y + 1);
            const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
            const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
            const nx = -dx * strength;
            const ny = -dy * strength;
            const nz = 1.0;
            const inv = 1.0 / Math.hypot(nx, ny, nz);
            const idx = (y * 512 + x) * 4;
            dst[idx] = Math.round((nx * inv * 0.5 + 0.5) * 255);
            dst[idx + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
            dst[idx + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
            dst[idx + 3] = 255;
          }
        }
        ng.putImageData(dstImg, 0, 0);
        normalTex = new THREE.CanvasTexture(nCv);
        if ('NoColorSpace' in THREE) normalTex.colorSpace = THREE.NoColorSpace;
        normalTex.wrapS = THREE.RepeatWrapping;
        normalTex.wrapT = THREE.ClampToEdgeWrapping;
        normalTex.anisotropy = 4;
        normalTex.needsUpdate = true;
        tracker.tex(normalTex);
      }
    }

    let roughTex = null;
    if (rCv) {
      roughTex = new THREE.CanvasTexture(rCv);
      if ('NoColorSpace' in THREE) roughTex.colorSpace = THREE.NoColorSpace;
      roughTex.wrapS = THREE.RepeatWrapping;
      roughTex.wrapT = THREE.ClampToEdgeWrapping;
      roughTex.needsUpdate = true;
      tracker.tex(roughTex);
    }

    return { map: tracker.tex(diffTex), normalMap: normalTex, roughnessMap: roughTex };
  }

  function createOrganicBoulderGeo(radius, seedVal) {
    const geo = new THREE.SphereGeometry(radius, 28, 22);
    const pos = geo.attributes.position;
    // 7 组多方向天然解理削平面（平切石面 + 清晰折棱，告别圆肥皂！）
    const rawPlanes = [
      [0.82, 0.42, 0.38, 0.78],
      [-0.78, 0.46, 0.42, 0.80],
      [0.18, 0.52, -0.84, 0.76],
      [-0.36, 0.30, -0.88, 0.82],
      [0.64, -0.18, -0.74, 0.81],
      [-0.86, -0.14, 0.48, 0.79],
      [0.12, 0.96, 0.24, 0.78],
    ];
    const rotA = seedVal * 1.17;
    const cosR = Math.cos(rotA);
    const sinR = Math.sin(rotA);
    const planes = rawPlanes.map(([px, py, pz, d], idx) => {
      const rx = px * cosR - pz * sinR;
      const rz = px * sinR + pz * cosR;
      const plen = Math.hypot(rx, py, rz) || 1;
      const jitter = ((idx % 3) - 1) * 0.045;
      return [rx / plen, py / plen, rz / plen, radius * (d + jitter)];
    });

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const len = Math.hypot(vx, vy, vz) || 1;
      const nx = vx / len;
      const ny = vy / len;
      const nz = vz / len;

      // 多方向切面削平（锐利平滑极小值保留天然岩石棱脊）
      let r = radius * 1.12;
      for (let p = 0; p < planes.length; p++) {
        const pl = planes[p];
        const dot = nx * pl[0] + ny * pl[1] + nz * pl[2];
        if (dot > 0.14) {
          const planeR = pl[3] / dot;
          const k = radius * 0.055;
          const h = Math.max(0, k - Math.abs(r - planeR)) / k;
          r = Math.min(r, planeR) - h * h * k * 0.22;
        }
      }

      // 锐利石脊噪点（Ridged Noise + 水平层理暗槽）
      const ridge1 = 1.0 - Math.abs(Math.sin(nx * 4.3 + nz * 3.1 + seedVal * 1.4));
      const ridge2 = 1.0 - Math.abs(Math.sin(ny * 5.8 - nx * 4.7 + nz * 3.9 + seedVal * 2.3));
      const strata = Math.sin(ny * 13.5 + nx * 2.4 + seedVal) * 0.022;
      const crag = (ridge1 * 0.085 + ridge2 * 0.052 - 0.068) + strata;
      // 底部稳妥压平嵌入地面
      const flatBot = ny < -0.22 ? 0.78 : 1.0;
      const finalR = Math.max(radius * 0.42, r * (1.0 + crag) * flatBot);
      pos.setXYZ(i, nx * finalR, ny * finalR, nz * finalR);
    }
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const snowRockSuite = createSnowRockTexSuite();
  const snowRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: snowRockSuite.map,
    ...(snowRockSuite.normalMap
      ? { normalMap: snowRockSuite.normalMap, normalScale: new THREE.Vector2(1.45, 1.45) }
      : { bumpMap: bumpAshlar, bumpScale: 0.032 }),
    roughnessMap: snowRockSuite.roughnessMap || roughAshlar,
    roughness: 0.90,
    metalness: 0.02,
  }));

  const organicRockGeoA = createOrganicBoulderGeo(0.45, 1.7);
  const organicRockGeoB = createOrganicBoulderGeo(0.37, 4.3);

  // 立体多枝柔边小雪草簇（取代生硬竖立红纸片灌木，零穿石头！）
  const snowGrassBladeTex = (() => {
    const cv = makeSafeCanvas(64, 256);
    if (!cv) return null;
    const g = cv.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, 64, 256);
    const lg = g.createLinearGradient(0, 256, 0, 0);
    lg.addColorStop(0.0, '#2a463a');
    lg.addColorStop(0.55, '#4c7361');
    lg.addColorStop(0.84, '#92b4aa');
    lg.addColorStop(1.0, '#e6f1fa'); // 叶梢轻霜积雪
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(22, 256);
    g.quadraticCurveTo(18, 130, 32, 8);
    g.quadraticCurveTo(46, 130, 42, 256);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(232, 245, 255, 0.34)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(32, 246);
    g.lineTo(32, 16);
    g.stroke();
    const t = new THREE.CanvasTexture(cv);
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return tracker.tex(t);
  })();

  const snowGrassBladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: snowGrassBladeTex,
    color: 0xe6f2ec,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.01,
  }));

  // 优雅向外弯拱的 3D 立体草叶几何体
  const grassArcGeo = (() => {
    const geo = new THREE.PlaneGeometry(0.11, 0.44, 2, 7);
    geo.translate(0, 0.22, 0);
    const gp = geo.attributes.position;
    for (let i = 0; i < gp.count; i++) {
      const vx = gp.getX(i);
      const vy = gp.getY(i);
      const t = vy / 0.44; // 0 base -> 1 tip
      gp.setX(i, vx * (1.0 - t * 0.72));
      gp.setZ(i, t * t * 0.20);
      gp.setY(i, vy * (1.0 - t * 0.12));
    }
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();

  const frostBudMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdceeff,
    emissive: new THREE.Color(0x6ba6dc),
    emissiveIntensity: 0.14,
    roughness: 0.56,
    side: THREE.DoubleSide,
  }));
  const winterBerryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0c2cf,
    emissive: new THREE.Color(0x6e3245),
    emissiveIntensity: 0.12,
    roughness: 0.58,
    side: THREE.DoubleSide,
  }));
  const sprigStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b5944,
    roughness: 0.86,
  }));
  const calyxLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b7458,
    roughness: 0.82,
    side: THREE.DoubleSide,
  }));

  // 共享微倾弧形花枝、细尖萼片与收尖合瓣几何（告别 5 根直棍顶圆球大头针！）
  const sprigStemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.014, 0.10, 0.022),
    new THREE.Vector3(0.028, 0.20, 0.068),
    new THREE.Vector3(0.036, 0.27, 0.118),
  ]);
  const sprigStemGeo = tracker.geo(new THREE.TubeGeometry(sprigStemCurve, 8, 0.0042, 5, false));
  const sprigSubCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.018, 0.13, 0.034),
    new THREE.Vector3(-0.012, 0.17, 0.064),
    new THREE.Vector3(-0.028, 0.21, 0.088),
  ]);
  const sprigSubGeo = tracker.geo(new THREE.TubeGeometry(sprigSubCurve, 6, 0.0032, 5, false));

  const sepalShape = new THREE.Shape();
  sepalShape.moveTo(0, 0);
  sepalShape.quadraticCurveTo(0.011, 0.012, 0.007, 0.028);
  sepalShape.quadraticCurveTo(0, 0.038, -0.007, 0.028);
  sepalShape.quadraticCurveTo(-0.011, 0.012, 0, 0);
  const sepalGeo = tracker.geo(new THREE.ShapeGeometry(sepalShape, 5));

  const foldedPetalShape = new THREE.Shape();
  foldedPetalShape.moveTo(0, 0);
  foldedPetalShape.quadraticCurveTo(0.014, 0.014, 0.010, 0.034);
  foldedPetalShape.quadraticCurveTo(0, 0.044, -0.010, 0.034);
  foldedPetalShape.quadraticCurveTo(-0.014, 0.014, 0, 0);
  const foldedPetalGeo = tracker.geo(new THREE.ShapeGeometry(foldedPetalShape, 6));

  function buildLayeredFrostBud(budMat) {
    const bg = new THREE.Group();
    // 外层 4 枚微张尖萼片
    for (let s = 0; s < 4; s++) {
      const ang = (s / 4) * Math.PI * 2 + 0.35;
      const sep = new THREE.Mesh(sepalGeo, calyxLeafMat);
      sep.rotation.order = 'YXZ';
      sep.rotation.y = ang;
      sep.rotation.x = 0.68;
      bg.add(sep);
    }
    // 中层 4 枚微弧合拢花瓣
    for (let p = 0; p < 4; p++) {
      const ang = (p / 4) * Math.PI * 2;
      const pet = new THREE.Mesh(foldedPetalGeo, budMat);
      pet.position.y = 0.004;
      pet.rotation.order = 'YXZ';
      pet.rotation.y = ang;
      pet.rotation.x = 0.34;
      bg.add(pet);
    }
    // 内层 3 枚含苞花心瓣
    for (let p = 0; p < 3; p++) {
      const ang = (p / 3) * Math.PI * 2 + 0.52;
      const inner = new THREE.Mesh(foldedPetalGeo, budMat);
      inner.position.y = 0.008;
      inner.scale.set(0.66, 0.78, 0.66);
      inner.rotation.order = 'YXZ';
      inner.rotation.y = ang;
      inner.rotation.x = 0.14;
      bg.add(inner);
    }
    return bg;
  }

  function createSnowGrassTuft(sc, seedVal, withPaleBlossom = false) {
    const tg = new THREE.Group();
    let ls = Math.floor(seedVal * 9301 + 49297) % 233280;
    const lrand = () => { ls = (ls * 9301 + 49297) % 233280; return ls / 233280; };

    // 低矮雪霜苔垫底座（自然贴合地面零悬浮）
    const baseMoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.18 * sc, 10, 7)), mossMat);
    baseMoss.scale.set(1.35, 0.28, 1.20);
    baseMoss.position.y = 0.03 * sc;
    tg.add(baseMoss);

    // 16 枚立体多向弯拱雪草叶簇
    const blades = [];
    const bladeCount = 16;
    for (let b = 0; b < bladeCount; b++) {
      const ang = (b / bladeCount) * Math.PI * 2 + (lrand() - 0.5) * 0.28;
      const ringR = (b < 6 ? 0.04 : 0.10 + lrand() * 0.07) * sc;
      const blade = new THREE.Mesh(grassArcGeo, snowGrassBladeMat);
      blade.position.set(Math.cos(ang) * ringR, 0.01, Math.sin(ang) * ringR);
      const pitch = 0.14 + (b < 6 ? 0.08 : 0.24) + lrand() * 0.18;
      blade.rotation.set(pitch, -ang + Math.PI * 0.5, (lrand() - 0.5) * 0.14);
      const bSc = sc * (b < 6 ? (0.85 + lrand() * 0.30) : (0.62 + lrand() * 0.34));
      blade.scale.set(bSc, bSc, bSc);
      tg.add(blade);
      blades.push({ mesh: blade, baseRx: pitch, phase: lrand() * Math.PI * 2 });
    }

    // 4 支微倾柔弧细枝 + 多层尖萼与叠瓣冬蕾（彻底告别直棍顶圆球大头针！）
    const budMat = withPaleBlossom ? winterBerryMat : frostBudMat;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + seedVal * 0.73 + (lrand() - 0.5) * 0.35;
      const r = (0.04 + lrand() * 0.06) * sc;
      const sprig = new THREE.Group();
      sprig.position.set(Math.cos(a) * r, 0.015, Math.sin(a) * r);
      const baseRx = 0.10 + lrand() * 0.14;
      sprig.rotation.set(baseRx, -a + Math.PI * 0.5, (lrand() - 0.5) * 0.18);
      const spSc = sc * (0.82 + lrand() * 0.36);
      sprig.scale.setScalar(spSc);

      const mainStem = new THREE.Mesh(sprigStemGeo, sprigStemMat);
      const subStem = new THREE.Mesh(sprigSubGeo, sprigStemMat);
      const mainBud = buildLayeredFrostBud(budMat);
      mainBud.position.set(0.036, 0.27, 0.118);
      mainBud.rotation.set(0.42, 0.2, -0.12);
      const sideBud = buildLayeredFrostBud(budMat);
      sideBud.position.set(-0.028, 0.21, 0.088);
      sideBud.scale.setScalar(0.76);
      sideBud.rotation.set(0.36, -0.4, 0.18);
      sprig.add(mainStem, subStem, mainBud, sideBud);
      tg.add(sprig);
      blades.push({ mesh: sprig, baseRx, phase: lrand() * Math.PI * 2 });
    }

    return {
      group: tg,
      update(elapsed, env) {
        const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.28;
        const amp = 0.035 + wind * 0.075;
        for (let j = 0; j < blades.length; j++) {
          const bl = blades[j];
          bl.mesh.rotation.x = bl.baseRx + Math.sin(elapsed * 1.9 + bl.phase) * amp;
        }
      },
    };
  }

  const zenRockSpots = [
    { x: -7.25, y: sampleSnowY(-7.25, -7.22) - 0.02, z: -7.22, sc: 1.02, palePink: false, seed: 41 },
    { x: -1.15, y: sampleSnowY(-1.15, -7.65) - 0.02, z: -7.65, sc: 0.92, palePink: true, seed: 42 },
    { x: 4.35, y: sampleSnowY(4.35, -7.45) - 0.02, z: -7.45, sc: 1.05, palePink: false, seed: 43 },
    { x: 9.65, y: sampleSnowY(9.65, -7.35) - 0.02, z: -7.35, sc: 0.96, palePink: true, seed: 44 },
    { x: -4.22, y: -0.18, z: 4.55, sc: 0.78, palePink: false, seed: 45 },
    { x: 4.18, y: -0.18, z: 4.55, sc: 0.78, palePink: true, seed: 46 },
  ];

  for (let i = 0; i < zenRockSpots.length; i++) {
    const rs = zenRockSpots[i];
    const rg = new THREE.Group();
    rg.position.set(rs.x, rs.y, rs.z);
    // 右侧前景石组镜像布置副石与草簇，避免草簇逼近右侧融雪水洼
    const sideDir = rs.z > 0 && rs.x > 0 ? -1 : 1;

    const boulderA = new THREE.Mesh(organicRockGeoA, snowRockMat);
    boulderA.scale.set(1.26 * rs.sc, 0.66 * rs.sc, 0.96 * rs.sc);
    boulderA.position.set(0, 0.21 * rs.sc, 0);
    boulderA.rotation.y = i * 1.15;
    boulderA.receiveShadow = true;

    const boulderB = new THREE.Mesh(organicRockGeoB, snowRockMat);
    boulderB.scale.set(0.84 * rs.sc, 0.48 * rs.sc, 0.74 * rs.sc);
    boulderB.position.set(sideDir * 0.46 * rs.sc, 0.14 * rs.sc, 0.20 * rs.sc);
    boulderB.rotation.y = i * 1.7 + 0.8;
    boulderB.receiveShadow = true;

    // 立体多枝柔边小雪草簇与主石中心距拉开至 hypot(0.62, 0.36)*sc = 0.717*sc >= 0.64*sc，彻底零穿模！
    const tuft = createSnowGrassTuft(rs.sc * 0.96, rs.seed, rs.palePink);
    tuft.group.position.set(-sideDir * 0.62 * rs.sc, 0.0, -0.36 * rs.sc);
    foliageItems.push(tuft);

    rg.add(
      boulderA,
      boulderB,
      tuft.group,
      H.createContactShadowDecal(tracker, { w: 1.65 * rs.sc, d: 1.35 * rs.sc, opacity: 0.38, y: 0.012 })
    );
    group.add(rg);
  }

  // 3. 庭院石径与廊沿自然散落物（柔和细雪屑、寒梅落瓣、砾石与青苔，严禁圆鼓大雪团！）
  const scatterSpecs = [
    // 檐下轻薄细雪屑（外移至 |x| >= 6.8，远离 ±5.25 和风行灯底座 >= 1.0m，彻底杜绝行灯旁白雪饼！）
    { x: -9.6, y: -0.18, z: 4.30, opts: { type: 'snow', count: 9, width: 5.4, depth: 0.85, scale: 0.46, seed: 101 } },
    { x: 9.6, y: -0.18, z: 4.30, opts: { type: 'snow', count: 9, width: 5.4, depth: 0.85, scale: 0.46, seed: 102 } },
    { x: 0.0, y: 0.0, z: -6.28, useSnowY: true, opts: { type: 'snow', count: 14, width: 16.0, depth: 0.80, scale: 0.46, seed: 103 } },
    // 寒梅落瓣（前廊茶盘/木架周边与后廊边缘）
    { x: 2.45, y: 0.012, z: 2.95, opts: { type: 'petals', count: 18, radius: 1.55, scale: 0.95, seed: 201 } },
    { x: -2.95, y: 0.012, z: 2.95, opts: { type: 'petals', count: 18, radius: 1.55, scale: 0.95, seed: 202 } },
    { x: -4.8, y: 0.010, z: -4.65, opts: { type: 'petals', count: 20, width: 4.8, depth: 1.25, scale: 0.92, seed: 203 } },
    { x: 5.2, y: 0.010, z: -4.55, opts: { type: 'petals', count: 20, width: 4.8, depth: 1.25, scale: 0.92, seed: 204 } },
    // 庭院砾石边
    { x: 0.0, y: -0.18, z: 4.62, opts: { type: 'stones', count: 28, width: 14.5, depth: 0.85, scale: 0.78, color: 0x7c8a9e, seed: 301 } },
    { x: -5.5, y: 0.0, z: -6.55, useSnowY: true, opts: { type: 'stones', count: 22, width: 8.5, depth: 0.75, scale: 0.76, color: 0x758399, seed: 302 } },
    { x: 5.5, y: 0.0, z: -6.55, useSnowY: true, opts: { type: 'stones', count: 22, width: 8.5, depth: 0.75, scale: 0.76, color: 0x758399, seed: 303 } },
    // 湿润青苔斑（蹲踞水钵与灯柱石阶边）
    { x: -3.35, y: 0.0, z: -7.15, useSnowY: true, opts: { type: 'moss', count: 14, radius: 1.25, scale: 0.88, seed: 401 } },
    { x: -5.05, y: -0.18, z: 4.40, opts: { type: 'moss', count: 12, radius: 1.10, scale: 0.82, seed: 402 } },
    { x: 4.45, y: -0.18, z: 4.45, opts: { type: 'moss', count: 12, radius: 1.10, scale: 0.82, seed: 403 } },
  ];

  const scTmpM4 = new THREE.Matrix4();
  const scTmpP = new THREE.Vector3();
  const scTmpQ = new THREE.Quaternion();
  const scTmpS = new THREE.Vector3();
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    if (sc.useSnowY) {
      // 后院雪面起伏区域逐实例按 sampleSnowY(wx, wz) 精准贴地，彻底告别边缘悬浮！
      cluster.position.set(sc.x, 0, sc.z);
      cluster.traverse((obj) => {
        if (!obj) return;
        if (obj.isInstancedMesh && obj.count > 0) {
          for (let k = 0; k < obj.count; k++) {
            obj.getMatrixAt(k, scTmpM4);
            scTmpM4.decompose(scTmpP, scTmpQ, scTmpS);
            scTmpP.y = sampleSnowY(sc.x + scTmpP.x, sc.z + scTmpP.z) + 0.010;
            scTmpM4.compose(scTmpP, scTmpQ, scTmpS);
            obj.setMatrixAt(k, scTmpM4);
          }
          obj.instanceMatrix.needsUpdate = true;
        } else if (obj.isMesh && !obj.isInstancedMesh) {
          obj.position.y = sampleSnowY(sc.x + obj.position.x, sc.z + obj.position.z) + 0.010;
        }
      });
    } else {
      cluster.position.set(sc.x, sc.y, sc.z);
    }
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

  // 隐藏全部交互地标悬浮八面体菱晶，地面柔光星环实行「远离隐藏、走近柔显」（d < 2.05m 渐显）
  function addMarker(x, z, color) {
    const fm = H.createFloorMarker(tracker, { color, radius: 0.50, isPortal: false, opacity: 0.22 });
    fm.group.position.set(x, 0.01, z);
    let ringMesh = null;
    fm.group.traverse((ch) => {
      if (!ch || !ch.isMesh) return;
      if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
        ch.visible = false;
      } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ringMesh = ch;
        ch.material.uniforms.uOpacity.value = 0;
        ch.visible = false;
      }
    });
    group.add(fm.group);
    interactMarkers.push({ fm, ringMesh, x, z, maxOp: 0.22, showDist: 2.05, fullDist: 1.15 });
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
  let tsukubaiRippleClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 0. 后院蹲踞微涟漪水面 + 细竹筒落水丝流动与周期微涟漪触发
    basinWater.update(elapsed, safeEnv);
    streamMat.uniforms.uTime.value = elapsed;
    streamMat.uniforms.uDusk.value = dusk;
    streamMat.uniforms.uNight.value = night;
    const splashPulse = 0.86 + 0.22 * Math.sin(elapsed * 7.8) + 0.10 * Math.cos(elapsed * 13.4);
    splashRing.scale.setScalar(splashPulse);
    splashRingMat.opacity = (0.44 + 0.14 * Math.sin(elapsed * 6.2)) * (1.0 - night * 0.28);
    tsukubaiRippleClock += safeDt;
    if (tsukubaiRippleClock >= 0.85) {
      tsukubaiRippleClock = 0;
      basinWater.triggerRipple(0.655, 0.625);
    }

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

    // 3. 东方低矮和风行灯与青石雪见灯笼微呼吸（无 PointLight、无大黄光饼）
    const nightWarm = 0.28 + dusk * 0.52 + night * 0.78;
    const andonGlow = Math.min(1.22, 0.72 + dusk * 0.24 + night * 0.30 + Math.sin(elapsed * 3.6) * 0.05);
    lanternPaperMat.emissiveIntensity = andonGlow;
    if (andonCrestMat) {
      andonCrestMat.emissiveIntensity = Math.min(0.95, andonGlow * 0.68);
    }
    if (jikanPropCrestMat) {
      jikanPropCrestMat.emissiveIntensity = 0.20 + dusk * 0.10 + night * 0.14;
    }
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const breath = 0.92 + 0.08 * Math.sin(elapsed * 4.0 + cl.phase);
      cl.poolMat.opacity = Math.min(0.28, (0.06 + nightWarm * 0.12) * breath);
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

    // 5. 缘侧东方雪瓷茶碗热气、手札书签微动与远端唯一风铃声波联动
    let teaBoost = 0;
    if (fxState.teaTime >= 0) {
      fxState.teaTime += safeDt;
      if (fxState.teaTime < 3.6) {
        teaBoost = Math.sin((fxState.teaTime / 3.6) * Math.PI);
        chimeWaveRing.visible = true;
        const p = (fxState.teaTime % 1.2) / 1.2;
        chimeWaveRing.scale.setScalar(1.0 + p * 4.2);
        chimeWaveRingMat.opacity = Math.sin(p * Math.PI) * 0.42 * teaBoost;
      } else {
        chimeWaveRing.visible = false;
        chimeWaveRingMat.opacity = 0;
        fxState.teaTime = -1;
      }
    }

    teaSteamClock += safeDt * (0.55 + teaBoost * 0.75);
    for (let i = 0; i < teaSteamPuffs.length; i++) {
      const sp = teaSteamPuffs[i];
      const cyc = (teaSteamClock + sp.phase) % 1.0;
      sp.sp.position.set(
        sp.bx + Math.sin(elapsed * 2.1 + sp.phase * 6.0) * 0.032,
        0.46 + cyc * 0.42,
        sp.bz + Math.cos(elapsed * 1.7 + sp.phase * 5.0) * 0.024
      );
      const sc = 0.08 + cyc * 0.16;
      sp.sp.scale.set(sc, sc, 1);
    }
    teaSteamMat.opacity = 0.18 + teaBoost * 0.16;
    bookmarkRibbon.rotation.x = Math.sin(elapsed * 1.8) * (0.04 + wind * 0.08);
    fxState.chimeBoost = Math.max(0, fxState.chimeBoost - safeDt * 0.42);

    // 6. 霜花雪草簇、地面散落微细节与近距柔显交互地标更新（悬浮八面体恒隐，远离全隐、走近柔显）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, safeEnv);
    }
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    for (let i = 0; i < interactMarkers.length; i++) {
      const m = interactMarkers[i];
      m.fm.update(elapsed);
      if (m.ringMesh && m.ringMesh.material && m.ringMesh.material.uniforms) {
        let prox = 0;
        if (px !== null && pz !== null) {
          const dist = Math.hypot(px - m.x, pz - m.z);
          if (dist < m.showDist) {
            const t = THREE.MathUtils.clamp((m.showDist - dist) / (m.showDist - m.fullDist), 0, 1);
            prox = t * t * (3 - 2 * t);
          }
        }
        const op = prox * (m.maxOp + 0.02 * Math.sin(elapsed * 2.4));
        m.ringMesh.material.uniforms.uOpacity.value = op;
        m.ringMesh.visible = op > 0.004;
      }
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
