/**
 * js/world3d/layers/requiem_basin/props.js
 * 终章 · 安魂之地（requiem_basin）— 英雄级细致物品景、破冰生机微细节与终章温情微交互层（R5 + R6 + R7 + R8）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染 worldTex 共享贴图、
 * 全部 CanvasTexture 含安全 document 检查、update 热循环零每帧 GC、dispose() 100% 释放与复原。
 *
 * 核心分层内容：
 *   - 可逆替换原场景火油引火盆 3 枚硬圆锥火焰为柔和多层流体暖金长明焰（dispose 100% 复原）
 *   - R5 三组终章英雄级细致物品景：
 *       1) 4 处雪中白花簇与精雕白石融冰花坛（雪白冬花 + 初青嫩芽 + 3D 垂铃白花）
 *       2) 4 盏雪瓷淡金雕花安魂长明灯柱（withLight: false）+ 雪瓷清茶悼念茶席与翻开雪国手札
 *       3) 破冰终章圣像纪念画碑小亭（H.createOrnateFramePainting 晨曦雪谷画作 + 手刻白石安魂诗碑）
 *   - R6 次级破冰生机：破雪白花嫩草簇、散落纯白落瓣、透亮融冰碎晶、晨风微掀手札纸页、祈愿丝带石堆
 *   - R7 暖金破冰光尘、茶汽、烛火呼吸、丝带微摆（零每帧 GC）
 *   - R8 2 处原著终章克制温情 [E] 微交互（严避原场景 2 出口 / 5 交互 / 1 NPC）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 绘制手刻雪瓷白石安魂诗碑 CanvasTexture（含安全 document 检查，由 tracker.tex 管理）
 */
function createRequiemVerseTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润雪瓷白大理石底面
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f6fafe');
  bg.addColorStop(0.55, '#ebf3fc');
  bg.addColorStop(1, '#dce9f7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 极淡大理石自然冰纹
  ctx.strokeStyle = 'rgba(148, 178, 214, 0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(20 + i * 55, 16);
    ctx.bezierCurveTo(60 + i * 42, 180, 140 + i * 24, 320, 350 - i * 32, 496);
    ctx.stroke();
  }

  // 香槟金双层哥特碑框与浅天蓝内线
  ctx.strokeStyle = '#d9b55c';
  ctx.lineWidth = 5;
  ctx.strokeRect(16, 16, 352, 480);
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.36)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(26, 26, 332, 460);

  // 顶部银蓝与暖金破晓八芒星雪晶徽记
  const cx = 192;
  const cy = 94;
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48);
  halo.addColorStop(0, 'rgba(253, 230, 138, 0.55)');
  halo.addColorStop(0.6, 'rgba(186, 230, 253, 0.32)');
  halo.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#c9a145';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 40 : 24;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // 手刻碑文标题与克制终章铭句
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1e3a6d';
  ctx.font = 'bold 24px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('安 魂 铭 碑', 192, 162);

  ctx.fillStyle = '#6480a8';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText('— SOL-HELIODOR · THAW OF HELA —', 192, 188);

  ctx.strokeStyle = 'rgba(201, 161, 69, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(64, 210);
  ctx.lineTo(320, 210);
  ctx.stroke();

  const verses = [
    '风雪已歇于群山之北，',
    '长夜尽处，冰镜初明。',
    '谨以温茶一盏、冬花一束，',
    '致曾钉枪守土的诸位姓名。',
    '愿寒渊静默，故人安眠，',
    '来日晴雪，归途犹暖。',
  ];
  ctx.fillStyle = '#2d4468';
  ctx.font = '18px "Microsoft YaHei", "PingFang SC", serif';
  for (let i = 0; i < verses.length; i++) {
    ctx.fillText(verses[i], 192, 248 + i * 32);
  }

  // 底部极细白花枝线描与北境历铭落款
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(96, 444);
  ctx.lineTo(288, 444);
  ctx.stroke();

  ctx.fillStyle = '#5a769e';
  ctx.font = '14px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('赫兰北境 · 初晴晨记', 192, 468);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建柔和多层流体长明暖金火苗（可逆替代原场景硬圆锥引火盆火焰，零新增 PointLight）
 */
function createSoftBrazierFlame(THREE, tracker, glowDiscTex) {
  const g = new THREE.Group();
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uStrength: { value: 0.25 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 5.6 + uv.y * 5.2) * 0.065 * uv.y * (0.4 + uStrength * 0.8);
        p.x += sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
        float wobble = sin(p.y * 7.5 - uTime * 8.2) * 0.16 * p.y;
        float width = mix(0.68, 0.04, pow(p.y, 0.78));
        float dist = abs(p.x - wobble) / max(0.05, width);
        float body = smoothstep(1.0, 0.15, dist) * smoothstep(0.0, 0.14, p.y) * smoothstep(1.0, 0.55, p.y);
        float core = exp(-dist * dist * 4.5) * smoothstep(0.68, 0.05, p.y);

        vec3 outerCol = vec3(0.98, 0.56, 0.18);
        vec3 midCol = vec3(1.0, 0.82, 0.42);
        vec3 coreCol = vec3(1.0, 0.97, 0.86);
        vec3 col = mix(outerCol, midCol, clamp(body * 1.1, 0.0, 1.0));
        col = mix(col, coreCol, clamp(core * 0.9, 0.0, 1.0));

        float alpha = clamp((body * 0.76 + core * 0.55) * uStrength, 0.0, 0.94);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const planeGeo = tracker.geo(new THREE.PlaneGeometry(0.62, 0.88, 6, 10));
  planeGeo.translate(0, 0.44, 0);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(planeGeo, mat);
    m.rotation.y = (i / 3) * Math.PI;
    g.add(m);
  }

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffd27d,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 0.28;
  halo.scale.set(1.45, 1.45, 1);
  g.add(halo);

  return { group: g, mat, haloMat };
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'requiem_basin_props_layer';

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零原生定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 引用共享 PBR 凹凸与粗糙度贴图（严禁将 worldTex 贴图塞入 tracker.tex()！）
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const glowDiscTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 明亮雪瓷、大理石、香槟金与融冰共用精制材质
  const snowPorcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf6faff,
    emissive: new THREE.Color(0x27426b),
    emissiveIntensity: 0.22,
    bumpMap: marbleBump,
    bumpScale: 0.014,
    roughnessMap: marbleRough,
    roughness: 0.26,
    metalness: 0.05,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  }));

  const carvedMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6effa,
    emissive: new THREE.Color(0x223b62),
    emissiveIntensity: 0.22,
    bumpMap: ashlarBump,
    bumpScale: 0.020,
    roughness: 0.56,
    metalness: 0.06,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xefd07c,
    emissive: new THREE.Color(0x6e5218),
    emissiveIntensity: 0.24,
    roughness: 0.24,
    metalness: 0.88,
  }));

  const iceSlateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x567aa8,
    emissive: new THREE.Color(0x1e3a68),
    emissiveIntensity: 0.26,
    roughness: 0.44,
    metalness: 0.22,
  }));

  const clearIceRimMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdaf3ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.80,
  }));

  const whiteFlowerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.30,
    roughness: 0.34,
    metalness: 0.02,
  }));

  const springStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: new THREE.Color(0x166534),
    emissiveIntensity: 0.26,
    roughness: 0.54,
    metalness: 0.02,
  }));

  const goldStamenMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfef08a,
  }));

  const darkSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b485c,
    roughness: 0.90,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const prayerRibbons = [];
  const snowbellGroups = [];

  /* ==========================================================================
   * 【1080p 审图纠偏】可逆替换原场景火油引火盆 3 枚粗糙硬圆锥火焰为柔和流体暖金焰
   * （仅记录 prevVisible 于 dispose() 100% 复原，绝不触碰任何出口/交互/NPC）
   * ========================================================================== */
  const restoredCones = [];
  let brazierLightRef = null;
  if (built && built.group && Array.isArray(built.group.children)) {
    for (let i = 0; i < built.group.children.length; i++) {
      const child = built.group.children[i];
      if (
        child &&
        child.isGroup &&
        child.position &&
        Math.abs(child.position.x - (-9.8)) < 0.2 &&
        Math.abs(child.position.z - (-1.8)) < 0.2 &&
        Array.isArray(child.children)
      ) {
        for (let k = 0; k < child.children.length; k++) {
          const sub = child.children[k];
          if (
            sub &&
            sub.isGroup &&
            sub.position &&
            Math.abs(sub.position.x - 0.15) < 0.15 &&
            Math.abs(sub.position.z - 1.08) < 0.15 &&
            Array.isArray(sub.children)
          ) {
            for (let m = 0; m < sub.children.length; m++) {
              const item = sub.children[m];
              if (item && item.isPointLight) {
                brazierLightRef = item;
              } else if (
                item &&
                item.isMesh &&
                item.geometry &&
                item.geometry.type === 'ConeGeometry' &&
                item.material &&
                item.material.type === 'MeshBasicMaterial'
              ) {
                restoredCones.push({ obj: item, prevVisible: item.visible });
                item.visible = false;
              }
            }
          }
        }
      }
    }
  }

  const softBrazierFlame = createSoftBrazierFlame(THREE, tracker, glowDiscTex);
  softBrazierFlame.group.position.set(-9.65, 0.56, -0.72);
  group.add(softBrazierFlame.group);

  /* ==========================================================================
   * 【R5 · 英雄小景 1】雪中白花簇与精雕白石融冰花坛（4 处破雪白冬花与早春白铃）
   * ========================================================================== */
  const basinProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.38, 0.08),
    new THREE.Vector2(0.56, 0.22),
    new THREE.Vector2(0.62, 0.34),
    new THREE.Vector2(0.57, 0.36),
    new THREE.Vector2(0.48, 0.24),
    new THREE.Vector2(0.002, 0.24),
  ];
  const basinGeo = tracker.geo(new THREE.LatheGeometry(basinProfile, 12));
  const basinGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.60, 0.016, 8, 24));
  const basinSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.50, 0.44, 0.06, 12));
  const iceShardGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  const bellPetalGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.095, 6, 1, true));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));

  function buildSnowbellSprig(height, leanAngle, rotY) {
    const sg = new THREE.Group();
    sg.rotation.y = rotY;
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.32, height * 0.65, 0),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.72, height, 0),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.92, height * 0.88, 0),
    ]);
    const stem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.009, 5, false)),
      springStemMat
    );
    const tip = stemCurve.getPoint(1);
    const bell = new THREE.Mesh(bellPetalGeo, whiteFlowerMat);
    bell.position.set(tip.x, tip.y - 0.03, tip.z);
    bell.rotation.z = leanAngle * 0.35;
    const stamen = new THREE.Mesh(stamenGeo, goldStamenMat);
    stamen.position.set(tip.x, tip.y - 0.065, tip.z);
    sg.add(stem, bell, stamen);
    return sg;
  }

  function buildWhiteBlossomIcePlanter({ x, z, scale = 1.0, seed = 101 }) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.scale.setScalar(scale);

    const basin = new THREE.Mesh(basinGeo, snowPorcelainMat);
    basin.castShadow = true;
    basin.receiveShadow = true;

    const goldRim = new THREE.Mesh(basinGoldRimGeo, champagneGoldMat);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.34;

    const soil = new THREE.Mesh(basinSoilGeo, darkSoilMat);
    soil.position.y = 0.27;

    pg.add(
      basin,
      goldRim,
      soil,
      H.createContactShadowDecal(tracker, { w: 1.56, d: 1.56, opacity: 0.42 })
    );

    // 盆沿透亮融冰边沿晶块
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + seed * 0.2;
      const shard = new THREE.Mesh(iceShardGeo, clearIceRimMat);
      shard.position.set(Math.cos(a) * 0.55, 0.31, Math.sin(a) * 0.55);
      shard.scale.set(1.2, 0.52, 0.72);
      shard.rotation.set(0.25, a, -0.35);
      pg.add(shard);
    }

    // 破雪盛放的纯白冬花主簇 + 初青嫩枝
    const whiteCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 1.08,
      height: 0.62,
      depth: 1.08,
      layers: 7,
      color: 0xf8fdff,
      seed,
      swayAmp: 0.042,
      withShadow: false,
    });
    whiteCluster.position.y = 0.28;

    const greenShoots = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'ivy',
      width: 0.86,
      height: 0.46,
      depth: 0.86,
      layers: 5,
      color: 0xd1fae5,
      seed: seed + 13,
      swayAmp: 0.038,
      withShadow: false,
    });
    greenShoots.position.y = 0.27;

    // 5 枝精雕 3D 早春白铃雪滴花探出花坛
    const bellHolder = new THREE.Group();
    bellHolder.position.y = 0.28;
    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * Math.PI * 2 + seed * 0.3;
      const sprig = buildSnowbellSprig(0.42 + (b % 3) * 0.09, 0.42 + (b % 2) * 0.14, ang);
      sprig.position.set(Math.cos(ang) * 0.16, 0, Math.sin(ang) * 0.16);
      bellHolder.add(sprig);
    }
    snowbellGroups.push({ group: bellHolder, phase: seed * 0.43 });

    pg.add(whiteCluster, greenShoots, bellHolder);
    foliageItems.push(whiteCluster, greenShoots);
    group.add(pg);
  }

  // 4 处白石融冰白花坛（严避所有裂口、圣剑基座与出口，均衡勾勒安魂盆地节奏）
  buildWhiteBlossomIcePlanter({ x: 2.25, z: -2.25, scale: 1.04, seed: 201 });
  buildWhiteBlossomIcePlanter({ x: -0.55, z: 2.15, scale: 0.90, seed: 202 });
  buildWhiteBlossomIcePlanter({ x: 6.95, z: -2.22, scale: 0.98, seed: 203 });
  buildWhiteBlossomIcePlanter({ x: 12.65, z: 1.72, scale: 0.94, seed: 204 });

  /* ==========================================================================
   * 【R5 · 英雄小景 2A】4 盏雪瓷淡金雕花安魂长明灯柱（withLight: false 守住 PointLight 预算）
   * ========================================================================== */
  const carvedLanternSpecs = [
    { x: -5.45, z: -2.62, style: 'curved', height: 2.85, ry: 0.14, tag: 'pavilion' },
    { x: 1.92, z: -2.62, style: 'curved', height: 2.85, ry: Math.PI - 0.14, tag: 'mirror' },
    { x: -13.35, z: -2.25, style: 'standing', height: 3.15, ry: 0.0, tag: 'west' },
    { x: 11.85, z: -2.22, style: 'standing', height: 3.15, ry: 0.0, tag: 'east' },
  ];

  const carvedLanterns = [];
  const lanternPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.40, 0.22, 8));
  const lanternPoolGeo = tracker.geo(new THREE.CircleGeometry(1.48, 24));
  lanternPoolGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < carvedLanternSpecs.length; i++) {
    const spec = carvedLanternSpecs[i];
    const plinth = new THREE.Mesh(lanternPlinthGeo, snowPorcelainMat);
    plinth.position.set(spec.x, 0.11, spec.z);
    plinth.receiveShadow = true;
    const plinthShadow = H.createContactShadowDecal(tracker, { w: 1.18, d: 1.18, opacity: 0.42 });
    plinthShadow.position.set(spec.x, 0.011, spec.z);
    group.add(plinth, plinthShadow);

    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xfde68a,
      ironColor: 0x4b6284, // 霜银冷钢配香槟金饰环，契合雪瓷圣地
      goldTrim: true,
      withLight: false,
      withShadow: false, // 接地阴影由下方贴地石座统一承载，避免随石座抬高悬空
      scale: 1.0,
    });
    post.position.set(spec.x, 0.20, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    // 地面暖金柔和光晕反光碟（零 PointLight 营造温柔长明灯氛围）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xfde68a,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(lanternPoolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.58 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.58 : 0;
    pool.position.set(spec.x + ox, 0.016, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: i * 1.52, tag: spec.tag });
  }

  /* ==========================================================================
   * 【R5 · 英雄小景 2B】素雅雪瓷祭茶席、悼念白花瓶与独立白石手札矮几（x: -2.65 ~ -1.85, z: 1.66 ~ 1.88）
   * 位于默认出生点 (-4.0, 1.05) 右前方与 props 机位清晰视野内，全件高度 <= 0.78m 绝不挡后景
   * ========================================================================== */
  const teaAltarGroup = new THREE.Group();
  teaAltarGroup.name = 'requiem_tea_altar';
  group.add(teaAltarGroup);

  const stoneTableGroup = new THREE.Group();
  stoneTableGroup.position.set(-2.65, 0, 1.86);
  const tableProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.28, 0.07),
    new THREE.Vector2(0.14, 0.16),
    new THREE.Vector2(0.095, 0.28),
    new THREE.Vector2(0.115, 0.46),
    new THREE.Vector2(0.088, 0.62),
    new THREE.Vector2(0.18, 0.70),
    new THREE.Vector2(0.002, 0.71),
  ];
  const tablePedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(tableProfile, 16)), snowPorcelainMat);
  tablePedestal.castShadow = true;
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.58, 0.55, 0.055, 24)), snowPorcelainMat);
  tableTop.position.y = 0.73;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.575, 0.012, 8, 28)), champagneGoldMat);
  tableGoldRim.rotation.x = Math.PI * 0.5;
  tableGoldRim.position.y = 0.742;

  stoneTableGroup.add(
    tablePedestal,
    tableTop,
    tableGoldRim,
    H.createContactShadowDecal(tracker, { w: 1.56, d: 1.56, opacity: 0.44 })
  );
  teaAltarGroup.add(stoneTableGroup);

  // 素雅白金配色雪瓷清茶（居中稳放于雪瓷圆桌，两盏清茶：一盏敬故人，一盏伴晨曦）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.88,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf8fcff,
    goldColor: 0xefd07c,
    accentBlue: 0x3b82f6,
  });
  teaService.position.set(-2.68, 0.76, 1.88);
  teaService.rotation.y = 0.32;
  teaAltarGroup.add(teaService);

  // 桌缘雪瓷悼念小白花瓶与一束破雪白花（距桌心 0.40m，与茶盏零重叠）
  const vaseGroup = new THREE.Group();
  vaseGroup.position.set(-2.36, 0.76, 1.56);
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.082, 0.08),
    new THREE.Vector2(0.064, 0.16),
    new THREE.Vector2(0.042, 0.21),
    new THREE.Vector2(0.056, 0.24),
  ];
  const vaseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vaseProfile, 14)), snowPorcelainMat);
  const vaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.006, 6, 16)), champagneGoldMat);
  vaseRing.rotation.x = Math.PI * 0.5;
  vaseRing.position.y = 0.14;
  vaseGroup.add(vaseMesh, vaseRing);
  for (let i = 0; i < 4; i++) {
    const sprig = buildSnowbellSprig(0.24 + (i % 2) * 0.06, 0.45, (i / 4) * Math.PI * 2 + 0.4);
    sprig.position.y = 0.20;
    vaseGroup.add(sprig);
  }
  teaAltarGroup.add(vaseGroup);
  snowbellGroups.push({ group: vaseGroup, phase: 3.14 });

  // 祭茶席东侧精雕白石手札矮几 + 翻开的雪国追忆手札（独立台面彻底杜绝悬边与穿模）
  const journalStandGroup = new THREE.Group();
  journalStandGroup.position.set(-1.82, 0, 1.66);
  journalStandGroup.rotation.y = -0.22;
  const jStandBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.52, 0.54)), carvedMarbleMat);
  jStandBody.position.y = 0.26;
  jStandBody.castShadow = true;
  jStandBody.receiveShadow = true;
  const jStandTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.055, 0.62)), snowPorcelainMat);
  jStandTop.position.y = 0.545;
  jStandTop.receiveShadow = true;
  const jStandTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.79, 0.025, 0.57)), champagneGoldMat);
  jStandTrim.position.y = 0.48;
  journalStandGroup.add(
    jStandBody,
    jStandTop,
    jStandTrim,
    H.createContactShadowDecal(tracker, { w: 1.04, d: 0.84, opacity: 0.42, shape: 'rect' })
  );
  teaAltarGroup.add(journalStandGroup);

  const memorialJournal = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.72,
    seed: 91,
    withShadow: true,
  });
  memorialJournal.position.set(-1.96, 0.576, 1.66);
  memorialJournal.rotation.y = -0.22;
  teaAltarGroup.add(memorialJournal);

  // 茶席西侧低矮雕花白石安魂长凳（高 0.48m，供旅人歇脚望晨曦）
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-3.75, 0, 2.08);
  benchGroup.rotation.y = 0.26;
  const benchTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.09, 0.46)), snowPorcelainMat);
  benchTop.position.y = 0.46;
  benchTop.castShadow = true;
  benchTop.receiveShadow = true;
  const benchTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.025, 0.48)), champagneGoldMat);
  benchTrim.position.y = 0.42;
  const benchLegGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.42, 0.38));
  [-0.50, 0.50].forEach((lx) => {
    const leg = new THREE.Mesh(benchLegGeo, carvedMarbleMat);
    leg.position.set(lx, 0.21, 0);
    leg.castShadow = true;
    benchGroup.add(leg);
  });
  benchGroup.add(
    benchTop,
    benchTrim,
    H.createContactShadowDecal(tracker, { w: 1.72, d: 0.78, opacity: 0.40, shape: 'rect' })
  );
  teaAltarGroup.add(benchGroup);

  /* ==========================================================================
   * 【R5 · 英雄小景 3】破冰终章圣像纪念画碑白石小亭（x: -4.15, z: -2.42）
   * 位于西侧镜池后方，总高 2.38m 优雅精巧，绝不遮挡远方雪谷破冰霞光！
   * 左嵌 H.createOrnateFramePainting 晨曦雪谷画作，右嵌手刻白石安魂诗碑。
   * ========================================================================== */
  const pavilionGroup = new THREE.Group();
  pavilionGroup.name = 'requiem_memorial_pavilion';
  pavilionGroup.position.set(-4.15, 0, -2.42);
  pavilionGroup.rotation.y = 0.20;
  group.add(pavilionGroup);

  pavilionGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.52, d: 1.24, opacity: 0.44, shape: 'rect' })
  );

  // 阶梯大理石台基 + 车床旋削雪瓷白石立柱
  const pavBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.28, 0.20, 0.62)), carvedMarbleMat);
  pavBase.position.y = 0.10;
  pavBase.receiveShadow = true;
  const pavStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.10, 0.52)), snowPorcelainMat);
  pavStep.position.y = 0.24;
  pavilionGroup.add(pavBase, pavStep);

  const pavColProfile = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.08, 0.14),
    new THREE.Vector2(0.068, 1.72),
    new THREE.Vector2(0.095, 1.84),
    new THREE.Vector2(0.11, 1.92),
  ];
  const pavColGeo = tracker.geo(new THREE.LatheGeometry(pavColProfile, 12));
  [-1.00, 1.00].forEach((cx) => {
    const col = new THREE.Mesh(pavColGeo, snowPorcelainMat);
    col.position.set(cx, 0.26, 0);
    col.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.013, 6, 16)), champagneGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(cx, 2.06, 0);
    pavilionGroup.add(col, collar);
  });

  // 雕花雪瓷背板与冰蓝双坡小亭檐（总高 2.38m）
  const pavBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 1.22, 0.085)), carvedMarbleMat);
  pavBack.position.set(0, 1.34, 0);
  pavBack.castShadow = true;
  pavBack.receiveShadow = true;
  const pavLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.08, 0.22)), snowPorcelainMat);
  pavLedge.position.set(0, 0.72, 0.05);
  const pavBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.22, 0.09, 0.22)), snowPorcelainMat);
  pavBeam.position.set(0, 2.02, 0);
  pavilionGroup.add(pavBack, pavLedge, pavBeam);

  const roofFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.07, 0.50)), iceSlateRoofMat);
  roofFront.position.set(0, 2.24, 0.17);
  roofFront.rotation.x = 0.44;
  roofFront.castShadow = true;
  const roofBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.07, 0.48)), iceSlateRoofMat);
  roofBack.position.set(0, 2.24, -0.16);
  roofBack.rotation.x = -0.44;
  const roofRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.06, 0.08)), champagneGoldMat);
  roofRidge.position.set(0, 2.36, 0.01);
  const roofFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.082, 0)), champagneGoldMat);
  roofFinial.position.set(0, 2.48, 0.01);
  pavilionGroup.add(roofFront, roofBack, roofRidge, roofFinial);

  // 左半展板：H.createOrnateFramePainting 银蓝晨曦雪谷放晴画作（withPointLight: false）
  const dawnPainting = H.createOrnateFramePainting(tracker, {
    width: 1.04,
    height: 0.88,
    frameWidth: 0.082,
    subject: 'alpine',
    seed: 9,
    frameColor: 0xefd07c,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  dawnPainting.position.set(-0.36, 1.34, 0.055);
  pavilionGroup.add(dawnPainting);

  // 右半展板：CanvasTexture 手刻白石安魂诗碑（无 DOM 环境安全降级为洁白碑面）
  const verseTex = createRequiemVerseTex(THREE, tracker);
  const steleFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.92, 0.042)), champagneGoldMat);
  steleFrame.position.set(0.56, 1.34, 0.058);
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: verseTex,
    color: 0xffffff,
    emissive: new THREE.Color(0x28436b),
    emissiveIntensity: 0.22,
    roughness: 0.54,
    metalness: 0.05,
  }));
  const steleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.65, 0.85)), steleFaceMat);
  steleFace.position.set(0.56, 1.34, 0.082);
  pavilionGroup.add(steleFrame, steleFace);

  // 画碑前低矮雪瓷白花槽
  const pavPlanter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.24, 0.32)), carvedMarbleMat);
  pavPlanter.position.set(0, 0.12, 0.34);
  const pavFlowers = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.36,
    height: 0.46,
    depth: 0.36,
    layers: 6,
    color: 0xf8fdff,
    seed: 309,
    swayAmp: 0.038,
    withShadow: false,
  });
  pavFlowers.position.set(0, 0.24, 0.34);
  pavilionGroup.add(pavPlanter, pavFlowers);
  foliageItems.push(pavFlowers);

  /* ==========================================================================
   * 【R6】次级微细节与破冰生机
   *   - 初雪消融处冒头的白花与嫩绿草叶
   *   - 石径边散落的纯白落瓣、透亮小冰晶、被晨风轻掀的手札纸页
   *   - 4 处迷你白石安魂祈愿石堆与晨风轻扬的银蓝祈愿丝带
   * ========================================================================== */

  // 1. 破雪而出的低矮白花与初青嫩草簇（点缀水镜边缘、圣剑外沿与风神石阶）
  const sproutSpots = [
    { x: 0.22, z: 1.15, style: 'frostBloom', color: 0xf8fdff, w: 0.88, h: 0.40, seed: 401 },
    { x: 3.45, z: 1.25, style: 'ivy', color: 0xcffce0, w: 0.78, h: 0.34, seed: 402 },
    { x: -5.65, z: -1.12, style: 'frostBloom', color: 0xf4fbff, w: 0.84, h: 0.38, seed: 403 },
    { x: -5.25, z: -1.35, style: 'ivy', color: 0xd1fae5, w: 0.68, h: 0.32, seed: 404 },
    { x: 6.22, z: 1.52, style: 'frostBloom', color: 0xf8fdff, w: 0.86, h: 0.40, seed: 405 },
    { x: 8.85, z: 1.38, style: 'ivy', color: 0xcffce0, w: 0.74, h: 0.34, seed: 406 },
    { x: 13.45, z: -0.65, style: 'frostBloom', color: 0xf6fbff, w: 0.82, h: 0.38, seed: 407 },
  ];
  for (let i = 0; i < sproutSpots.length; i++) {
    const sp = sproutSpots[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: sp.style,
      width: sp.w,
      height: sp.h,
      depth: sp.w * 0.88,
      layers: 5,
      color: sp.color,
      seed: sp.seed,
      swayAmp: 0.04,
      withShadow: false,
    });
    cl.position.set(sp.x, 0.0, sp.z);
    group.add(cl);
    foliageItems.push(cl);
  }

  // 2. 地面自然散落微细节（H.createGroundScatterCluster：纯白落瓣、融冰碎晶、微掀手札页、残雪块）
  const scatterSpecs = [
    // 纯白落瓣：环绕中央镜池、祭茶席、圣剑外沿与老霁剑旁
    { x: 1.85, z: 1.55, opts: { type: 'petals', count: 24, width: 3.8, depth: 1.5, scale: 0.96, color: 0xf8fcff, y: 0.036, seed: 501 } },
    { x: -2.45, z: 1.55, opts: { type: 'petals', count: 22, radius: 1.85, scale: 0.94, color: 0xf4fbff, y: 0.036, seed: 502 } },
    { x: 5.85, z: 0.85, opts: { type: 'petals', count: 20, radius: 2.2, scale: 0.92, color: 0xfffdf5, y: 0.036, seed: 503 } },
    { x: 13.45, z: 0.92, opts: { type: 'petals', count: 16, radius: 1.75, scale: 0.90, color: 0xf4fbff, y: 0.036, seed: 504 } },
    // 透亮融冰小冰晶石子：沿步道南北融雪边自然铺陈
    { x: -6.5, z: -2.18, opts: { type: 'pebbles', count: 24, width: 9.5, depth: 0.65, scale: 0.78, color: 0xbde0fe, seed: 601 } },
    { x: 5.5, z: 2.28, opts: { type: 'pebbles', count: 26, width: 12.0, depth: 0.58, scale: 0.76, color: 0xc8e7ff, seed: 602 } },
    // 晨风轻掀的追忆手札纸页：茶席与纪念画碑干燥石边
    { x: -2.15, z: 1.38, opts: { type: 'papers', count: 5, radius: 0.95, scale: 0.84, color: 0x3b82f6, y: 0.037, seed: 701 } },
    { x: -3.55, z: -1.78, opts: { type: 'papers', count: 5, radius: 0.88, scale: 0.82, color: 0x60a5fa, y: 0.037, seed: 702 } },
    // 步道边缘零星柔软融雪积块
    { x: -12.5, z: 2.12, opts: { type: 'snow', count: 10, width: 5.2, depth: 0.85, scale: 0.62, color: 0xf0f8ff, seed: 801 } },
    { x: 10.6, z: 2.08, opts: { type: 'snow', count: 10, width: 4.8, depth: 0.85, scale: 0.62, color: 0xf0f8ff, seed: 802 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // 3. 4 处迷你白石祈愿石堆与晨风轻拂的银蓝/雪白祈愿丝带
  const cairnStoneGeo = tracker.geo(new THREE.DodecahedronGeometry(0.14, 1));
  const ribbonMatBlue = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.28,
    roughness: 0.52,
    side: THREE.DoubleSide,
  }));
  const ribbonMatWhite = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fdff,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.26,
    roughness: 0.50,
    side: THREE.DoubleSide,
  }));

  const cairnSpecs = [
    { x: 3.42, z: 0.48, ry: -0.35, blue: true, phase: 0.4 },
    { x: -3.28, z: -0.95, ry: 0.42, blue: false, phase: 1.7 },
    { x: 8.65, z: 0.85, ry: -0.22, blue: true, phase: 3.0 },
    { x: 13.38, z: -0.28, ry: -0.50, blue: false, phase: 4.3 },
  ];

  for (let i = 0; i < cairnSpecs.length; i++) {
    const cs = cairnSpecs[i];
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);
    cg.rotation.y = cs.ry;

    // 3 枚叠放圆润雪白鹅卵祈愿石
    for (let s = 0; s < 3; s++) {
      const st = new THREE.Mesh(cairnStoneGeo, s === 1 ? carvedMarbleMat : snowPorcelainMat);
      const rSc = 1.15 - s * 0.26;
      st.scale.set(rSc * 1.15, 0.52, rSc);
      st.position.set((s - 1) * 0.02, 0.06 + s * 0.11, 0);
      cg.add(st);
    }

    // 细长冰银立签与迎风轻扬丝带
    const stake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.015, 0.68, 6)), champagneGoldMat);
    stake.position.set(0.02, 0.36, 0);
    cg.add(stake);

    const ribGeo = tracker.geo(new THREE.PlaneGeometry(0.52, 0.085, 8, 1));
    ribGeo.translate(0.26, 0, 0);
    const ribPos = ribGeo.attributes.position;
    const ribRestZ = new Float32Array(ribPos.count);
    for (let v = 0; v < ribPos.count; v++) ribRestZ[v] = ribPos.getZ(v);

    const ribbon = new THREE.Mesh(ribGeo, cs.blue ? ribbonMatBlue : ribbonMatWhite);
    ribbon.position.set(0.02, 0.62, 0);
    cg.add(ribbon, H.createContactShadowDecal(tracker, { w: 0.56, d: 0.56, opacity: 0.32 }));
    group.add(cg);

    prayerRibbons.push({ geo: ribGeo, restZ: ribRestZ, phase: cs.phase });
  }

  /* ==========================================================================
   * 【R7】小景局部暖金光尘（环绕祭茶席与纪念画碑轻盈上升）
   * ========================================================================== */
  const altarMotes = H.createSunbeamDustMotes(tracker, {
    count: 54,
    width: 5.4,
    height: 3.6,
    depth: 4.8,
    colors: [0xfde68a, 0xfffbeb, 0xf8fbff, 0xbae6fd],
    size: 19,
    opacity: 0.72,
    speed: 0.26,
    seed: 977,
  });
  altarMotes.position.set(-3.15, 1.85, -0.15);
  group.add(altarMotes);

  /* ==========================================================================
   * 【R8】新增 2 处原著终章「破冰终章·告别与新生」克制温情 [E] 微交互
   *   1) requiem_mirror_sky      @ (1.85, 1.52)   r = 1.55（中央安魂冰镜水池南缘）
   *   2) requiem_blossom_journal @ (-3.25, 1.38)  r = 1.55（祭茶席、安魂白花与追忆手札旁）
   *   均严格落在 walkBounds(x∈[-18.5,18.5], z∈[-2.5,2.6])内，
   *   与既有 2 出口、5 交互、1 NPC 间距均 > 2.7m，零冲突。
   * ========================================================================== */
  const fxState = {
    mirrorBurstTimer: 0,
    mirrorBurstTotal: 4.2,
    mirrorDialogIdx: 0,

    journalBurstTimer: 0,
    journalBurstTotal: 4.4,
    journalDialogIdx: 0,
  };

  const mirrorSkyLines = [
    '融雪汇成的浅池意外地平，连高空散开的淡金色云边都倒映得很清楚。冰面下还沉着几片细碎的雪壳，被风推得轻轻碰在一起，发出一声极轻的脆响。',
    '伸手拂过水面，凉意比先前淡了不少。刚才还让人喘不过气的凛风停了，山谷里安静得能听见远处冰棱融化、一滴一滴落进雪堆里的声音。',
    '水镜里映出的天色是干净的银蓝色。……等回到赫兰城，大概该先去买几条厚实些的披肩，再把艾诺和大家约出来，安安稳稳喝上一壶热茶。',
    '涟漪一圈圈荡到雪岸边就散了。漫长的冬天好像真的在不知不觉间退到了山脊后面，脚边湿润的碎石缝里，已经能闻到一点泥土和融雪混在一起的味道。',
  ];

  const blossomJournalLines = [
    '融冰沿边冒出了一簇细小的纯白冬花，花瓣上还挂着半化未化的晨露。石桌上的两只雪瓷茶杯里，清茶尚带余温，其中一只安静地朝向盆地深处。',
    '摊开的雪国手札用铜书签压住了被风掀起的纸页，墨迹很淡，只记着几段北境的日期与守军轮值的名字。……纸角沾了一点早已干透的雪水痕迹。',
    '指尖轻轻碰过花萼，几片素白花瓣被晨风带起，慢慢飘向远处的冰崖。不远处的石碑上刻着几行浅字，没有华丽的辞藻，只祝愿留在这里的人都能安稳睡去。',
    '暖金色的光尘在白花和茶盏之间缓缓浮起。把没合上的手札替主人理平压好后，忽然觉得往后的路，大概真的可以像从前想的那样，走得慢一点、悠闲一点了。',
  ];

  function addPropInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.60, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interactMarkers.push(mk);
  }
  addPropInteractMarker(1.85, 1.52, 0xbae6fd);
  addPropInteractMarker(-3.25, 1.38, 0xfde68a);

  const interactables = [
    {
      id: 'requiem_mirror_sky',
      label: '驻足凝视冰镜水池中初晴的天光',
      prompt: '按 [E] 驻足凝视冰镜水池中初晴的天光',
      x: 1.85,
      z: 1.52,
      radius: 1.55,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.mirrorBurstTimer = fxState.mirrorBurstTotal;
        playSfx('water');
        scheduleEvent(0.28, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.2, x: 1.85, y: 1.25, z: 0.72 });

        const msg = mirrorSkyLines[fxState.mirrorDialogIdx % mirrorSkyLines.length];
        fxState.mirrorDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'requiem_blossom_journal',
      label: '轻触破雪盛放的安魂白花与手札',
      prompt: '按 [E] 轻触破雪盛放的安魂白花 · 翻看雪国手札',
      x: -3.25,
      z: 1.38,
      radius: 1.55,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.journalBurstTimer = fxState.journalBurstTotal;
        playSfx('crystal');
        scheduleEvent(0.26, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.0, x: -2.55, y: 1.45, z: 1.85 });

        const msg = blossomJournalLines[fxState.journalDialogIdx % blossomJournalLines.length];
        fxState.journalDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 实时动态更新循环 update(dt, elapsed, env)（严格零每帧分配）与完整释放 dispose()
   * ========================================================================== */
  const flutterEnv = { windStrength: 0.35 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.1);
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.30;
    const rain = safeEnv.rainIntensity || 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 驱动延迟音效事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 微交互光效平滑衰减
    let mirrorBoost = 0;
    if (fxState.mirrorBurstTimer > 0) {
      fxState.mirrorBurstTimer = Math.max(0, fxState.mirrorBurstTimer - safeDt);
      mirrorBoost = Math.sin((1 - fxState.mirrorBurstTimer / fxState.mirrorBurstTotal) * Math.PI);
    }
    let journalBoost = 0;
    if (fxState.journalBurstTimer > 0) {
      fxState.journalBurstTimer = Math.max(0, fxState.journalBurstTimer - safeDt);
      journalBoost = Math.sin((1 - fxState.journalBurstTimer / fxState.journalBurstTotal) * Math.PI);
    }

    // 3. 柔和多层流体引火盆长明焰同步原引火盆开关光强
    const brazierInt = brazierLightRef ? brazierLightRef.intensity : 0.35;
    const flameLevel = THREE.MathUtils.clamp((brazierInt - 0.15) / 4.2, 0.16, 1.0);
    softBrazierFlame.mat.uniforms.uTime.value = elapsed;
    softBrazierFlame.mat.uniforms.uStrength.value = flameLevel;
    softBrazierFlame.haloMat.opacity = 0.18 + flameLevel * 0.44;
    const fSc = 0.62 + flameLevel * 0.56;
    softBrazierFlame.group.scale.set(fSc, 0.52 + flameLevel * 0.68, fSc);

    // 4. 4 盏雪瓷淡金安魂长明灯柱呼吸微光 + 地面暖金光池
    const lanternWarm = 0.42 + dusk * 0.55 + night * 0.85;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = (cl.tag === 'pavilion' ? journalBoost : cl.tag === 'mirror' ? mirrorBoost : 0);
      cl.post.setForcedOn(tagBoost > 0.10 || night > 0.35);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.0 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.56,
        (0.14 + lanternWarm * 0.16 + rain * 0.08 + tagBoost * 0.22) * breath
      );
    }

    // 5. 雪瓷清茶温热白汽、手札铜书签微动、圣像纪念画碑顶灯条呼吸
    steamClock += safeDt * (1.0 + journalBoost * 1.05);
    teaService.update(steamClock);
    memorialJournal.update(elapsed);
    dawnPainting.update(elapsed, safeEnv);
    if (dawnPainting.lampMat && journalBoost > 0.02) {
      dawnPainting.lampMat.emissiveIntensity += journalBoost * 1.45;
    }

    // 6. 雪中白花簇、3D 白铃雪滴花与祈愿丝带轻风柔摆
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const bellAmp = 0.03 + wind * 0.055;
    for (let i = 0; i < snowbellGroups.length; i++) {
      const sg = snowbellGroups[i];
      sg.group.rotation.z = Math.sin(elapsed * 1.9 + sg.phase) * bellAmp;
      sg.group.rotation.x = Math.cos(elapsed * 1.4 + sg.phase) * bellAmp * 0.6;
    }

    const ribAmp = 0.035 + wind * 0.075 + (mirrorBoost + journalBoost) * 0.03;
    for (let i = 0; i < prayerRibbons.length; i++) {
      const pr = prayerRibbons[i];
      const posAttr = pr.geo.attributes.position;
      for (let v = 0; v < posAttr.count; v++) {
        const vx = posAttr.getX(v);
        const weight = Math.max(0, Math.min(1, vx / 0.52));
        const wave = Math.sin(elapsed * (3.2 + wind * 2.4) - vx * 8.5 + pr.phase) * ribAmp * weight * weight;
        posAttr.setZ(v, pr.restZ[v] + wave);
      }
      posAttr.needsUpdate = true;
    }

    // 7. 地面落瓣与手札纸页随晨风轻掀（复用 flutterEnv 杜绝逐帧 GC）
    flutterEnv.windStrength = (mirrorBoost > 0.05 || journalBoost > 0.05)
      ? Math.max(wind, 0.52)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    // 8. 局部暖金破冰光尘与交互提示光环
    altarMotes.update(safeDt, elapsed, safeEnv);
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = 0; i < restoredCones.length; i++) {
      try {
        restoredCones[i].obj.visible = restoredCones[i].prevVisible;
      } catch (_) {}
    }
    restoredCones.length = 0;
    brazierLightRef = null;

    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    prayerRibbons.length = 0;
    snowbellGroups.length = 0;
    carvedLanterns.length = 0;

    if (group.parent) {
      group.parent.remove(group);
    }
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
