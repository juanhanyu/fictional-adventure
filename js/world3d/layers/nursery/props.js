/**
 * js/world3d/layers/nursery/props.js
 * Step B 细致物品景与贵族育婴室器物增强层 — 公爵府 · 育婴室（nursery）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 无损精修替换 nursery.js 窗台/书柜低模圆球盆栽与吊灯硬质圆锥烛火（dispose() 100% 复原）；
 * 2. R5 英雄级贵族育婴室定制器物：
 *    - 奶白描金雕花护理矮几（ExtrudeGeometry 柔弧台面 + LatheGeometry 车削几腿 + 蜂蜜牛奶茶具组 + 摊开《北境童话集》绘本 + 雪瓷玫瑰插花）；
 *    - 鎏金冰晶八音盒星空挂铃立架（LatheGeometry 星盘底座 + 弯月银环 + 6 枚棱面冰晶星坠 + 交互螺旋星辉粒子池）；
 *    - 雕花雪松摇马（ExtrudeGeometry 倒角弧轨与马身 + 皇家蓝天鹅绒鞍座 + 温和摇摆律动）；
 *    - 柔和护眼暖金落地夜灯柱（H.createCarvedLanternPost，全 3 层合计仅 1 盏新 PointLight 且 isSoftware 下为 0）；
 *    - 5 幅温情家族小画与北境星月插画框（H.createOrnateFramePainting，严守墙面槽位与 near.js 挂毯零重叠）；
 * 3. R6 次级微细节：雪瓷花瓶与霜白花艺（frostBloom 雅致冰白/淡蓝/香槟金配色，零突兀亮玫红）、
 *    丝绒软垫、衣柜纪念首饰盒、散落星月木积木、手绘星图卡与窗下白花瓣（全配接触阴影）；
 * 4. R7–R8 动态呼吸（零每帧 GC）+ 2 处原著克制西幻轻小说风 [E] 微交互（与既有出口/5 交互/出生点/NPC 安全隔距）。
 */

const CHIME_NOTES = [
  '指尖轻触垂落的冰晶挂铃，几枚菱面晶坠撞出细碎清音——窗外北境的冷风似乎也被这声轻响拦在了玻璃之外。',
  '挂铃底盘里藏着一枚小小的黄铜发条，转起时星月银环缓缓流泻出柔和冷辉，倒很像冬夜里不刺眼的守夜灯。',
  '风铃的余韵慢慢落在绒毯上。不用理会什么领地事务，只听着清叮声打个盹，果然才是育婴室最体面的用法。',
];

const STORYBOOK_NOTES = [
  '摊开的《北境童话集》停在“雪原萤尾羊”那一页，书角留着淡淡的洋甘菊香——母亲念完睡前故事后，总会把铜书签压在星图边。',
  '旁边的绘本空白处，还画着几笔稚嫩的水滴与银莲花，大概是两位姐姐闲来无事凑在矮几边悄悄添上的涂鸦。',
  '雪瓷小壶里的蜂蜜牛奶仍带着温热。翻两页插画、抿一口甜奶，外头哪怕飘着大雪，这间屋子也暖得让人不想挪步。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'nursery_layer_props';

  const restorers = [];
  const updaters = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  // =========================================================================
  // 程序化精致 Canvas 贴图（全由 tracker.tex 托管，安全判断 headless 环境）
  // =========================================================================
  function makePorcelainFloralTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#fbfdff');
    bg.addColorStop(0.5, '#f2f7fe');
    bg.addColorStop(1.0, '#e2eefb');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 淡皇家蓝与香槟金细带
    g.fillStyle = '#3b82f6';
    g.fillRect(0, 14, 256, 7);
    g.fillRect(0, 226, 256, 7);
    g.fillStyle = '#e8c776';
    g.fillRect(0, 22, 256, 4);
    g.fillRect(0, 56, 256, 3);
    g.fillRect(0, 220, 256, 4);

    // 柔和银莲与雪花纹样
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 138;
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(96,165,250,0.58)' : 'rgba(186,230,253,0.72)';
        g.beginPath();
        g.ellipse(0, -16, 4.5, 11, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f3dca2';
      g.beginPath();
      g.arc(cx, cy, 4.2, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeStarDialTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    if (!g) return null;

    const grad = g.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, '#1e3a8a');
    grad.addColorStop(0.7, '#172d6e');
    grad.addColorStop(1, '#0f1f4d');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(128, 128, 124, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = '#e8c776';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(128, 128, 114, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(128, 128, 84, 0, Math.PI * 2);
    g.stroke();

    // 星盘十二分度刻度与星座连线
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
      g.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112);
      g.stroke();
    }
    g.fillStyle = '#fef08a';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const r = 36 + (i % 3) * 18;
      g.beginPath();
      g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 3.6, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeNurseryBlockTex(symbol, bgHex, borderHex, fgHex) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    if (!g) return null;
    g.fillStyle = bgHex;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = borderHex;
    g.lineWidth = 9;
    g.strokeRect(8, 8, 112, 112);
    g.fillStyle = fgHex;
    g.font = 'bold 58px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(symbol, 64, 67);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // =========================================================================
  // 共享精工材质库（雪瓷奶白 + 暖雪松木 + 淡云蓝 + 香槟金，雅致柔和零刺眼亮玫红）
  // =========================================================================
  const woodBump = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const woodRough = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const fabricBump = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;
  const paleWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('pale').map
    : null;

  const mats = {
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf8fbff,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    })),
    porcelainFloral: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makePorcelainFloralTex(),
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.96,
      clearcoatRoughness: 0.08,
    })),
    creamLacquer: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfaf3e8,
      roughness: 0.34,
      metalness: 0.05,
    })),
    snowCedar: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcc29e,
      map: paleWoodMap || null,
      bumpMap: cloneRepeatMap(woodBump, 2, 2),
      bumpScale: 0.015,
      roughnessMap: cloneRepeatMap(woodRough, 2, 2),
      roughness: 0.48,
      metalness: 0.05,
    })),
    warmCedarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc29e74,
      bumpMap: woodBump,
      bumpScale: 0.014,
      roughness: 0.44,
      metalness: 0.06,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c470,
      roughness: 0.25,
      metalness: 0.88,
    })),
    softGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2dba2,
      roughness: 0.32,
      metalness: 0.78,
    })),
    silverRim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2ecf8,
      roughness: 0.18,
      metalness: 0.90,
    })),
    royalVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2654b8,
      bumpMap: fabricBump,
      bumpScale: 0.009,
      roughness: 0.82,
      metalness: 0.05,
    })),
    cloudVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa7ccf4,
      bumpMap: fabricBump,
      bumpScale: 0.008,
      roughness: 0.82,
      metalness: 0.03,
    })),
    ivoryVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6efe4,
      bumpMap: fabricBump,
      bumpScale: 0.008,
      roughness: 0.84,
      metalness: 0.02,
    })),
    periwinkleVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc8daf7,
      bumpMap: fabricBump,
      bumpScale: 0.008,
      roughness: 0.82,
      metalness: 0.03,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfefeff,
      emissive: new THREE.Color(0xf1f5ff),
      emissiveIntensity: 0.08,
      roughness: 0.54,
      metalness: 0.02,
    })),
    paleBlueRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: new THREE.Color(0xbfdbfe),
      emissiveIntensity: 0.08,
      roughness: 0.54,
      metalness: 0.02,
    })),
    creamRoseCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfef6e4,
      roughness: 0.50,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb7d1c6,
      roughness: 0.52,
      metalness: 0.10,
      side: THREE.DoubleSide,
    })),
    starDial: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeStarDialTex(),
      roughness: 0.30,
      metalness: 0.35,
    })),
  };

  // =========================================================================
  // 精工共用组件：雪瓷青花玫瑰花瓶（LatheGeometry + frostBloom 霜白/淡蓝花艺）
  // =========================================================================
  const vaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.082, 0.0),
    new THREE.Vector2(0.075, 0.022),
    new THREE.Vector2(0.044, 0.052),
    new THREE.Vector2(0.046, 0.078),
    new THREE.Vector2(0.092, 0.140),
    new THREE.Vector2(0.112, 0.205),
    new THREE.Vector2(0.090, 0.270),
    new THREE.Vector2(0.054, 0.312),
    new THREE.Vector2(0.068, 0.348),
    new THREE.Vector2(0.080, 0.366),
    new THREE.Vector2(0.068, 0.370),
    new THREE.Vector2(0.046, 0.332),
  ], 22));
  const roseOuterGeo = tracker.geo(new THREE.DodecahedronGeometry(0.038, 0));
  const roseCoreGeo = tracker.geo(new THREE.OctahedronGeometry(0.020, 0));
  const leafFrondGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.16, 5));

  function createNurseryPorcelainVase({ scale = 1.0, seed = 11, blueAccent = false } = {}) {
    const vg = new THREE.Group();

    const body = new THREE.Mesh(vaseGeo, mats.porcelainFloral);
    body.castShadow = true;
    vg.add(body);

    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.077, 0.005, 8, 22)), mats.gold);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.366;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.080, 0.0055, 8, 22)), mats.silverRim);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.012;
    vg.add(lipRing, footRing);

    vg.add(H.createContactShadowDecal(tracker, {
      w: 0.23,
      d: 0.23,
      opacity: 0.30,
      y: 0.004,
    }));

    // 严格选用 frostBloom（雪白/冰蓝/淡金雅致调），零突兀亮玫红
    const bouquet = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.42,
      height: 0.34,
      depth: 0.42,
      layers: 6,
      color: blueAccent ? 0xe8f3ff : 0xf6fbff,
      swayAmp: 0.016,
      withShadow: false,
      seed,
    });
    bouquet.position.set(0, 0.32, 0);
    vg.add(bouquet);

    const crown = new THREE.Group();
    crown.position.set(0, 0.37, 0);
    const coords = [
      [0.0, 0.14, 0.0, 1.08],
      [-0.09, 0.10, 0.06, 0.94],
      [0.10, 0.11, 0.05, 0.94],
      [-0.07, 0.08, -0.08, 0.88],
      [0.08, 0.09, -0.07, 0.88],
      [0.0, 0.06, 0.11, 0.82],
    ];
    for (let i = 0; i < coords.length; i++) {
      const [rx, ry, rz, rs] = coords[i];
      const useBlue = blueAccent ? (i % 2 === 1) : (i % 3 === 1);
      const petal = new THREE.Mesh(roseOuterGeo, useBlue ? mats.paleBlueRose : mats.whiteRose);
      petal.position.set(rx, ry, rz);
      petal.scale.set(rs, rs * 0.84, rs);
      petal.rotation.set(i * 0.45, i * 1.1, i * 0.25);
      const core = new THREE.Mesh(roseCoreGeo, mats.creamRoseCore);
      core.position.set(rx, ry + 0.012, rz);
      core.scale.setScalar(rs);
      crown.add(petal, core);
    }
    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2 + 0.25;
      const lf = new THREE.Mesh(leafFrondGeo, mats.silverLeaf);
      lf.position.set(Math.cos(ang) * 0.125, 0.05, Math.sin(ang) * 0.125);
      lf.rotation.set(Math.sin(ang) * 0.82, ang, -Math.cos(ang) * 0.82);
      lf.scale.set(1.0, 1.0, 0.35);
      crown.add(lf);
    }
    vg.add(crown);

    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      bouquet.sway(elapsed, 0.32);
      crown.rotation.z = Math.sin(elapsed * 1.15 + seed) * 0.014;
    });
    return vg;
  }

  // =========================================================================
  // 0. 无损替换 nursery.js 粗糙低模占位件（窗台/书柜圆球盆栽 + 吊灯硬圆锥烛火）
  //    所有隐藏与挂载均注册进 restorers，dispose() 时 100% 原样复原！
  // =========================================================================
  const softCandleFlames = [];
  const flameOuterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.032),
    new THREE.Vector2(0.026, 0.075),
    new THREE.Vector2(0.011, 0.122),
    new THREE.Vector2(0.002, 0.145),
  ], 10));
  const flameInnerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.012),
    new THREE.Vector2(0.017, 0.038),
    new THREE.Vector2(0.012, 0.076),
    new THREE.Vector2(0.002, 0.098),
  ], 8));
  const flameOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffd27a,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const flameInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfffce8,
  }));
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    const toUpgradeFlames = [];

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // (a) 窗台粗糙低模盆栽（x ≈ ±4.25, y ∈ [1.62, 2.38], z ≈ -4.84）
      if (
        Math.abs(Math.abs(tmpW.x) - 4.25) < 0.35 &&
        tmpW.y >= 1.60 && tmpW.y <= 2.40 &&
        Math.abs(tmpW.z - (-4.84)) < 0.30 &&
        (gType === 'DodecahedronGeometry' || gType === 'SphereGeometry' || gType === 'CylinderGeometry')
      ) {
        hideTemporarily(obj);
        return;
      }

      // (b) 绘本矮柜顶部粗糙低模花瓶+十二面体圆球花束（x ≈ 9.48, y ∈ [2.32, 3.18], z ≈ -4.45）
      if (
        Math.abs(tmpW.x - 9.48) < 0.25 &&
        tmpW.y >= 2.32 && tmpW.y <= 3.18 &&
        Math.abs(tmpW.z - (-4.45)) < 0.25 &&
        (gType === 'DodecahedronGeometry' || gType === 'CylinderGeometry')
      ) {
        hideTemporarily(obj);
        return;
      }

      // (c) 三盏吊灯上的硬质圆锥烛火（ConeGeometry r≈0.045 h≈0.14, y > 5.4）
      if (
        gType === 'ConeGeometry' &&
        Math.abs((params.radius || 0) - 0.045) < 0.01 &&
        Math.abs((params.height || 0) - 0.14) < 0.02 &&
        tmpW.y > 5.4
      ) {
        toUpgradeFlames.push(obj);
      }
    });

    // 为吊灯烛火换装柔和双层水滴火芯 + 暖金微晕（挂载于原父级随吊灯同步轻摆，dispose 时全量摘除）
    for (let i = 0; i < toUpgradeFlames.length; i++) {
      const orig = toUpgradeFlames[i];
      if (!orig.parent) continue;
      hideTemporarily(orig);

      const fg = new THREE.Group();
      fg.position.set(orig.position.x, orig.position.y - 0.055, orig.position.z);
      const outer = new THREE.Mesh(flameOuterGeo, flameOuterMat);
      const inner = new THREE.Mesh(flameInnerGeo, flameInnerMat);
      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xffd98a,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.065;
      halo.scale.set(0.56, 0.56, 1);
      fg.add(outer, inner, halo);

      const parentRef = orig.parent;
      parentRef.add(fg);
      restorers.push(() => {
        if (fg.parent) fg.parent.remove(fg);
      });
      softCandleFlames.push({ group: fg, haloMat, phase: i * 1.17 });
    }
  }

  // 原位高精替换：两扇拱窗内侧原盆栽位（±4.25）+ 对称外侧窗台花瓶（±6.48）+ 矮柜顶部青花雪瓷花瓶（9.48）
  const sillVaseSpecs = [
    { x: -4.25, y: 1.71, z: -4.84, scale: 0.88, seed: 21, blue: false },
    { x: 4.25, y: 1.71, z: -4.84, scale: 0.88, seed: 34, blue: true },
    { x: -6.48, y: 1.71, z: -4.84, scale: 0.72, seed: 47, blue: true },
    { x: 6.48, y: 1.71, z: -4.84, scale: 0.72, seed: 59, blue: false },
    { x: 9.48, y: 2.35, z: -4.45, scale: 1.06, seed: 73, blue: true },
  ];
  for (let i = 0; i < sillVaseSpecs.length; i++) {
    const sv = sillVaseSpecs[i];
    const vase = createNurseryPorcelainVase({ scale: sv.scale, seed: sv.seed, blueAccent: sv.blue });
    vase.position.set(sv.x, sv.y, sv.z);
    group.add(vase);
  }

  // =========================================================================
  // 1. R5 英雄器物 ①：奶白描金雕花护理矮几（-1.68, 0.036, 2.34）
  //    落于中央星云圆毯前沿，hero / props 镜头清晰可读；
  //    几面陈设：温热蜂蜜牛奶茶具组 + 母亲留下的《北境童话集》翻开绘本 + 雪瓷小花瓶
  // =========================================================================
  function buildExtrudedOvalGeo(width, depth, thickness, bevel = 0.014) {
    const hw = width * 0.5;
    const r = depth * 0.5;
    const straight = Math.max(0.04, hw - r);
    const sh = new THREE.Shape();
    sh.moveTo(-straight, -r);
    sh.lineTo(straight, -r);
    sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    sh.lineTo(-straight, r);
    sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    sh.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 24,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  const careTableGroup = new THREE.Group();
  careTableGroup.name = 'nursery_hero_care_low_table';
  careTableGroup.position.set(-1.68, 0.036, 2.34);

  const tblW = 1.56;
  const tblD = 0.68;
  const tblH = 0.56;
  const tblBevel = 0.014;

  // 倒角柔弧雪松奶白桌面 + 嵌入式抛光雪瓷面板 + 雕花裙边与鎏金圆扣
  const topRim = new THREE.Mesh(buildExtrudedOvalGeo(tblW, tblD, 0.036, tblBevel), mats.creamLacquer);
  topRim.position.y = tblH - tblBevel;
  topRim.castShadow = true;
  topRim.receiveShadow = true;
  const topInlay = new THREE.Mesh(buildExtrudedOvalGeo(tblW - 0.09, tblD - 0.09, 0.010, 0.004), mats.porcelain);
  topInlay.position.y = tblH - 0.002;
  topInlay.receiveShadow = true;
  const apron = new THREE.Mesh(buildExtrudedOvalGeo(tblW - 0.10, tblD - 0.10, 0.082, 0.007), mats.snowCedar);
  apron.position.y = tblH - 0.052;
  careTableGroup.add(topRim, topInlay, apron);

  // 裙边前后香槟金梅花饰钉
  const studGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.018, 8));
  studGeo.rotateX(Math.PI * 0.5);
  for (const side of [-1, 1]) {
    for (const ox of [-0.36, 0, 0.36]) {
      const st = new THREE.Mesh(studGeo, mats.gold);
      st.position.set(ox, tblH - 0.092, side * (tblD * 0.5 - 0.04));
      careTableGroup.add(st);
    }
  }

  // 4 根 LatheGeometry 车削雪瓷梨形桌腿 + 黄铜脚套与颈环 + 下层收纳搁板
  const lowLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.034, 0.035),
    new THREE.Vector2(0.022, 0.075),
    new THREE.Vector2(0.038, 0.19),
    new THREE.Vector2(0.044, 0.25),
    new THREE.Vector2(0.026, 0.34),
    new THREE.Vector2(0.036, 0.44),
    new THREE.Vector2(0.042, 0.49),
  ], 14));
  const collarSmallGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.006, 6, 14));
  collarSmallGeo.rotateX(Math.PI * 0.5);

  for (const [lx, lz] of [[-0.48, -0.20], [0.48, -0.20], [-0.48, 0.20], [0.48, 0.20]]) {
    const leg = new THREE.Mesh(lowLegGeo, mats.creamLacquer);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const cBot = new THREE.Mesh(collarSmallGeo, mats.gold);
    cBot.position.set(lx, 0.042, lz);
    const cTop = new THREE.Mesh(collarSmallGeo, mats.gold);
    cTop.position.set(lx, 0.44, lz);
    careTableGroup.add(leg, cBot, cTop);
  }

  const lowerShelf = new THREE.Mesh(buildExtrudedOvalGeo(tblW - 0.24, tblD - 0.20, 0.020, 0.005), mats.snowCedar);
  lowerShelf.position.y = 0.15;
  careTableGroup.add(lowerShelf);

  // 下层搁板折叠的云蓝毛绒小毯与香槟金丝带
  const foldedBlanket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.085, 0.30)), mats.cloudVelvet);
  foldedBlanket.position.set(-0.18, 0.195, 0.0);
  foldedBlanket.rotation.y = 0.08;
  const blanketStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.092, 0.31)), mats.softGold);
  blanketStrap.position.set(-0.18, 0.195, 0.0);
  blanketStrap.rotation.y = 0.08;
  careTableGroup.add(foldedBlanket, blanketStrap);

  // 护理矮几接触阴影（精确坐落于中央绒毯面之上）
  careTableGroup.add(H.createContactShadowDecal(tracker, {
    w: tblW + 0.30,
    d: tblD + 0.30,
    opacity: 0.40,
    y: 0.006,
  }));

  const tableSurfaceY = tblH + 0.002;

  // 几面左侧：爱丽丝备好的温热蜂蜜牛奶与雪瓷银金小茶具（H.createTeaServiceSet）
  const nurseryTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.54,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xfbfcff,
    goldColor: 0xe8c776,
    accentBlue: 0x3b82f6,
  });
  nurseryTeaSet.position.set(-0.36, tableSurfaceY, 0.02);
  careTableGroup.add(nurseryTeaSet);

  // 几面中右侧：《北境童话集》与魔法启蒙翻开绘本（H.createDetailedBookstack）
  const fairyBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.56,
    seed: 14,
    withShadow: true,
  });
  fairyBooks.position.set(0.18, tableSurfaceY, 0.02);
  careTableGroup.add(fairyBooks);

  // 几面远左角：迷你雪瓷白玫瑰小花瓶
  const tableBudVase = createNurseryPorcelainVase({ scale: 0.58, seed: 88, blueAccent: false });
  tableBudVase.position.set(-0.62, tableSurfaceY, -0.11);
  careTableGroup.add(tableBudVase);

  // 翻看童话绘本交互时的暖金柔光精灵
  const storybookGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffe4a4,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const storybookGlow = new THREE.Sprite(storybookGlowMat);
  storybookGlow.position.set(0.30, tableSurfaceY + 0.28, 0.04);
  storybookGlow.scale.set(1.22, 1.02, 1);
  careTableGroup.add(storybookGlow);

  group.add(careTableGroup);
  updaters.push((dt, elapsed) => {
    nurseryTeaSet.update(elapsed);
    fairyBooks.update(elapsed);
  });

  // =========================================================================
  // 2. R5 英雄器物 ②：鎏金冰晶八音盒星空挂铃立架（2.24, 0.036, 2.22）
  //    LatheGeometry 星盘底座 + 弯弧鎏金吊臂 + 双环星空挂冠 + 6 枚棱面冰晶星坠 + 交互光粒环
  // =========================================================================
  const chimeStand = new THREE.Group();
  chimeStand.name = 'nursery_hero_ice_crystal_chime_stand';
  chimeStand.position.set(2.24, 0.036, 2.22);

  // 接触阴影（紧贴星云圆毯上表面）
  chimeStand.add(H.createContactShadowDecal(tracker, {
    w: 0.86,
    d: 0.86,
    opacity: 0.42,
    y: 0.006,
  }));

  // 雕花雪瓷鎏金阶梯底座 + 嵌入星盘八音盒鼓面 + 黄铜上弦发条匙
  const chimePedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.25, 0.032),
    new THREE.Vector2(0.20, 0.058),
    new THREE.Vector2(0.21, 0.095),
    new THREE.Vector2(0.18, 0.135),
    new THREE.Vector2(0.16, 0.162),
    new THREE.Vector2(0.002, 0.165),
  ], 24));
  const chimePed = new THREE.Mesh(chimePedGeo, mats.porcelain);
  chimePed.castShadow = true;
  const chimeGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.012, 8, 28)), mats.gold);
  chimeGoldRing.rotation.x = Math.PI * 0.5;
  chimeGoldRing.position.y = 0.095;
  const starDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.145, 24)), mats.starDial);
  starDial.rotation.x = -Math.PI * 0.5;
  starDial.position.y = 0.168;
  const dialRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.148, 0.010, 8, 28)), mats.gold);
  dialRim.rotation.x = Math.PI * 0.5;
  dialRim.position.y = 0.168;
  chimeStand.add(chimePed, chimeGoldRing, starDial, dialRim);

  // 侧方小黄铜发条匙
  const chimeKey = new THREE.Group();
  chimeKey.position.set(0.215, 0.092, 0);
  const keyStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.08, 8)), mats.gold);
  keyStem.rotation.z = Math.PI * 0.5;
  const keyEar1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.007, 6, 12)), mats.gold);
  keyEar1.position.set(0.055, 0.024, 0);
  const keyEar2 = keyEar1.clone();
  keyEar2.position.y = -0.024;
  chimeKey.add(keyStem, keyEar1, keyEar2);
  chimeStand.add(chimeKey);

  // 优雅 S 形弯曲鎏金立柱吊臂 + 对称花丝卷涡
  const archArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, 0.15, 0),
    new THREE.Vector3(-0.22, 0.62, 0),
    new THREE.Vector3(-0.24, 1.12, 0),
    new THREE.Vector3(-0.08, 1.44, 0),
    new THREE.Vector3(0.06, 1.46, 0),
    new THREE.Vector3(0.02, 1.36, 0),
  ]);
  const archArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archArmCurve, 28, 0.017, 10, false)), mats.gold);
  archArm.castShadow = true;
  const scrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.23, 0.96, 0),
    new THREE.Vector3(-0.32, 1.14, 0),
    new THREE.Vector3(-0.22, 1.28, 0),
    new THREE.Vector3(-0.14, 1.22, 0),
  ]);
  const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 16, 0.009, 8, false)), mats.softGold);
  const topStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.gold);
  topStar.position.set(-0.02, 1.50, 0);
  topStar.scale.set(0.9, 1.35, 0.9);
  chimeStand.add(archArm, scrollMesh, topStar);

  // 悬吊旋转冰晶星空挂铃冠（chimeCrownPivot）
  const chimeCrownPivot = new THREE.Group();
  chimeCrownPivot.position.set(0.02, 1.34, 0);
  chimeStand.add(chimeCrownPivot);

  const dropCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 6)), mats.softGold);
  dropCord.position.y = -0.07;
  const outerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.011, 8, 32)), mats.gold);
  outerRing.rotation.x = Math.PI * 0.5;
  outerRing.position.y = -0.14;
  const innerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.008, 8, 24)), mats.silverRim);
  innerRing.rotation.x = Math.PI * 0.5;
  innerRing.position.y = -0.16;
  chimeCrownPivot.add(dropCord, outerRing, innerRing);

  // 中央倒角鎏金弯月（ExtrudeGeometry 精雕新月）
  const moonShape = new THREE.Shape();
  moonShape.absarc(0, 0, 0.075, -Math.PI * 0.55, Math.PI * 0.55, false);
  moonShape.absarc(0.032, 0, 0.056, Math.PI * 0.45, -Math.PI * 0.45, true);
  moonShape.closePath();
  const moonGeo = tracker.geo(new THREE.ExtrudeGeometry(moonShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  }));
  moonGeo.translate(0, 0, -0.007);
  const centerMoon = new THREE.Mesh(moonGeo, mats.gold);
  centerMoon.position.set(0, -0.34, 0);
  const centerCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.20, 6)), mats.softGold);
  centerCord.position.y = -0.24;
  chimeCrownPivot.add(centerCord, centerMoon);

  // 6 枚棱面冰晶星坠 + 微型雪银铃铛
  const crystalColors = [0xbae6fd, 0xe0f2fe, 0xfef3c7, 0x93c5fd, 0xf8fbff, 0xc7d2fe];
  const prismGeo = tracker.geo(new THREE.OctahedronGeometry(0.038, 0));
  const miniBellGeo = tracker.geo(new THREE.ConeGeometry(0.022, 0.048, 8));
  const threadGeo = tracker.geo(new THREE.CylinderGeometry(0.003, 0.003, 0.26, 4));
  const crystalPrisms = [];

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ox = Math.cos(a) * 0.23;
    const oz = Math.sin(a) * 0.23;
    const dropLen = 0.22 + (i % 2) * 0.09;

    const th = new THREE.Mesh(threadGeo, mats.silverRim);
    th.scale.y = dropLen / 0.26;
    th.position.set(ox, -0.14 - dropLen * 0.5, oz);

    const cMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4fbff,
      emissive: new THREE.Color(crystalColors[i]),
      emissiveIntensity: 0.52,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }));
    const prism = new THREE.Mesh(prismGeo, cMat);
    prism.scale.set(0.75, 1.45, 0.75);
    prism.position.set(ox, -0.14 - dropLen - 0.03, oz);

    const bell = new THREE.Mesh(miniBellGeo, mats.gold);
    bell.position.set(ox, -0.14 - dropLen - 0.095, oz);

    chimeCrownPivot.add(th, prism, bell);
    crystalPrisms.push({ mesh: prism, mat: cMat, phase: i * 1.05 });
  }

  // 挂铃柔光晕精灵 + 12 枚预分配交互星辉精灵（零每帧 GC）
  const chimeHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const chimeHalo = new THREE.Sprite(chimeHaloMat);
  chimeHalo.position.set(0.02, 0.96, 0);
  chimeHalo.scale.set(1.05, 1.05, 1);
  chimeStand.add(chimeHalo);

  const chimeSparkles = [];
  for (let i = 0; i < 12; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: crystalColors[i % crystalColors.length],
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.scale.setScalar(0.14 + (i % 3) * 0.035);
    chimeStand.add(sp);
    chimeSparkles.push({
      sp,
      mat: sm,
      angle: (i / 12) * Math.PI * 2,
      life: i / 12,
      radius: 0.22 + (i % 4) * 0.07,
    });
  }

  group.add(chimeStand);

  // =========================================================================
  // 3. R5 英雄器物 ③：雕花雪松摇马（-4.45, 0, 2.12，沐浴在左拱窗暖阳之下）
  //    全倒角雪松双弧滑轨 + ExtrudeGeometry 精雕马身马颈 + 皇家蓝绒鞍座 + 温和轻摆
  // =========================================================================
  const rockingHorseRoot = new THREE.Group();
  rockingHorseRoot.name = 'nursery_hero_cedar_rocking_horse';
  rockingHorseRoot.position.set(-4.45, 0, 2.12);
  rockingHorseRoot.rotation.y = 0.48;

  rockingHorseRoot.add(H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 0.68,
    opacity: 0.38,
    y: 0.008,
  }));

  const horsePivot = new THREE.Group();
  horsePivot.position.set(0, 0.015, 0);
  rockingHorseRoot.add(horsePivot);

  // 双弧形倒角雪松滑轨（ExtrudeGeometry 实心厚木滑轨，精准贴地不穿模）
  const skidShape = new THREE.Shape();
  skidShape.moveTo(-0.64, 0.24);
  skidShape.quadraticCurveTo(0, -0.05, 0.64, 0.24);
  skidShape.lineTo(0.61, 0.31);
  skidShape.quadraticCurveTo(0, 0.04, -0.61, 0.31);
  skidShape.closePath();
  const skidGeo = tracker.geo(new THREE.ExtrudeGeometry(skidShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 24,
  }));
  skidGeo.translate(0, 0, -0.021);
  const stretcherGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 8));
  stretcherGeo.rotateX(Math.PI * 0.5);

  for (const sz of [-0.17, 0.17]) {
    const skid = new THREE.Mesh(skidGeo, mats.snowCedar);
    skid.position.set(0, 0.03, sz);
    skid.castShadow = true;
    horsePivot.add(skid);
    for (const ex of [-0.62, 0.62]) {
      const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 8, 8)), mats.gold);
      cap.position.set(ex, 0.30, sz);
      horsePivot.add(cap);
    }
  }
  for (const [sx, sy] of [[-0.44, 0.21], [0, 0.10], [0.44, 0.21]]) {
    const bar = new THREE.Mesh(stretcherGeo, mats.warmCedarTrim);
    bar.position.set(sx, sy, 0);
    horsePivot.add(bar);
  }

  // 四肢车削斜腿 + 雪瓷马蹄
  const horseLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.026, 0.06),
    new THREE.Vector2(0.030, 0.24),
    new THREE.Vector2(0.044, 0.42),
    new THREE.Vector2(0.040, 0.46),
  ], 10));
  const legDefs = [
    [-0.24, -0.12, 0.24],
    [-0.24, 0.12, 0.24],
    [0.24, -0.12, -0.24],
    [0.24, 0.12, -0.24],
  ];
  for (const [lx, lz, rz] of legDefs) {
    const leg = new THREE.Mesh(horseLegGeo, mats.creamLacquer);
    leg.position.set(lx, 0.15, lz);
    leg.rotation.z = rz;
    leg.castShadow = true;
    horsePivot.add(leg);
  }

  // ExtrudeGeometry 精雕优雅马身与弧颈轮廓（彻底摆脱方盒拼接）
  const horseBodyShape = new THREE.Shape();
  horseBodyShape.moveTo(-0.34, 0.46);
  horseBodyShape.quadraticCurveTo(-0.36, 0.64, -0.22, 0.72);
  horseBodyShape.quadraticCurveTo(-0.26, 0.88, -0.34, 1.00);
  horseBodyShape.quadraticCurveTo(-0.46, 0.99, -0.52, 0.88);
  horseBodyShape.quadraticCurveTo(-0.50, 0.81, -0.40, 0.81);
  horseBodyShape.quadraticCurveTo(-0.35, 0.72, -0.22, 0.60);
  horseBodyShape.quadraticCurveTo(0.04, 0.56, 0.28, 0.60);
  horseBodyShape.quadraticCurveTo(0.38, 0.58, 0.34, 0.45);
  horseBodyShape.quadraticCurveTo(0.05, 0.42, -0.34, 0.46);
  horseBodyShape.closePath();

  const horseBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(horseBodyShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.032,
    bevelSegments: 3,
    curveSegments: 20,
  }));
  horseBodyGeo.translate(0, 0, -0.09);
  const horseBody = new THREE.Mesh(horseBodyGeo, mats.creamLacquer);
  horseBody.castShadow = true;
  horsePivot.add(horseBody);

  // 雕花尖耳、波浪鬃毛、雪松手柄、飘逸马尾与皇家蓝绒鞍座+鎏金马镫
  const earGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.075, 6));
  for (const ez of [-0.045, 0.045]) {
    const ear = new THREE.Mesh(earGeo, mats.creamLacquer);
    ear.position.set(-0.34, 1.04, ez);
    ear.rotation.z = 0.22;
    horsePivot.add(ear);
  }
  const maneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.31, 1.01, 0),
    new THREE.Vector3(-0.22, 0.90, 0),
    new THREE.Vector3(-0.18, 0.78, 0),
    new THREE.Vector3(-0.14, 0.68, 0),
  ]);
  const mane = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(maneCurve, 14, 0.032, 8, false)), mats.softGold);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.35, 0.56, 0),
    new THREE.Vector3(0.47, 0.52, 0),
    new THREE.Vector3(0.54, 0.40, 0),
    new THREE.Vector3(0.50, 0.30, 0),
  ]);
  const tail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurve, 14, 0.030, 8, false)), mats.softGold);
  const gripBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 8)), mats.warmCedarTrim);
  gripBar.rotation.x = Math.PI * 0.5;
  gripBar.position.set(-0.34, 0.92, 0);

  const saddle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.08, 0.29)), mats.royalVelvet);
  saddle.position.set(0.02, 0.62, 0);
  const saddleTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.026, 0.31)), mats.gold);
  saddleTrim.position.set(0.02, 0.59, 0);
  horsePivot.add(mane, tail, gripBar, saddle, saddleTrim);

  for (const sz of [-0.15, 0.15]) {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.18, 0.01)), mats.warmCedarTrim);
    strap.position.set(0.02, 0.50, sz);
    const stirrup = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.006, 6, 12)), mats.gold);
    stirrup.position.set(0.02, 0.40, sz);
    stirrup.rotation.y = Math.PI * 0.5;
    horsePivot.add(strap, stirrup);
  }

  group.add(rockingHorseRoot);

  // =========================================================================
  // 4. R5 英雄器物 ④：护眼暖金落地夜灯柱（H.createCarvedLanternPost × 2）
  //    严控 PointLight 预算：全 3 层仅左灯 1 盏新 PointLight，且 isSoftware 下严格为 0！
  // =========================================================================
  const lanternSpecs = [
    { x: -9.15, z: -2.55, rotY: 0.45, withLight: !isSoftware },
    { x: 10.85, z: -2.55, rotY: -2.65, withLight: false },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: 2.04,
      style: 'curved',
      color: 0xffdf9e,
      ironColor: 0xd6be94, // 温润香槟古铜，融于奶白雪瓷育婴室而不显暗硬
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    post.rotation.y = ls.rotY;
    group.add(post);
    lanternPosts.push(post);
  }

  // =========================================================================
  // 5. R5 英雄器物 ⑤：5 幅温情家族小画与北境星月插画框（H.createOrnateFramePainting）
  //    严格落在与 near.js 挂毯完全错开的墙面槽位，全部 withPointLight: false
  // =========================================================================
  const paintingSpecs = [
    { x: -8.75, y: 3.65, z: -4.96, rotY: 0, w: 1.24, h: 1.44, subject: 'stilllife', seed: 12 },
    { x: 1.82, y: 3.65, z: -4.96, rotY: 0, w: 1.24, h: 1.44, subject: 'starry', seed: 24 },
    { x: 9.15, y: 4.38, z: -4.96, rotY: 0, w: 1.48, h: 1.18, subject: 'alpine', seed: 36 },
    { x: -14.58, y: 3.65, z: -2.95, rotY: Math.PI * 0.5, w: 1.20, h: 1.42, subject: 'portrait', seed: 48 },
    { x: 14.58, y: 3.65, z: -2.95, rotY: -Math.PI * 0.5, w: 1.20, h: 1.42, subject: 'estate', seed: 60 },
  ];
  const wallPaintings = [];
  for (let i = 0; i < paintingSpecs.length; i++) {
    const ps = paintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: ps.w,
      height: ps.h,
      frameWidth: 0.10,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xe6c470,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    if (ps.rotY) p.rotation.y = ps.rotY;
    group.add(p);
    wallPaintings.push(p);
  }

  // =========================================================================
  // 6. R6 次级微细节与生活气息：丝绒软坐垫、衣柜首饰盒、星月木积木、星图卡片与柔和白花瓣
  // =========================================================================

  // 6a. 3 枚软绒簇扣坐垫（云蓝/象牙/柔薰蓝，全配接触阴影与鎏金滚边）
  const cushionSpecs = [
    { x: -0.42, y: 0.036, z: 2.24, r: 0.44, mat: mats.cloudVelvet, rotY: 0.2 },
    { x: 3.18, y: 0.036, z: 2.18, r: 0.40, mat: mats.ivoryVelvet, rotY: -0.4 },
    { x: -5.38, y: 0.0, z: 2.28, r: 0.42, mat: mats.periwinkleVelvet, rotY: 0.6 },
  ];
  const cushionButtonGeo = tracker.geo(new THREE.SphereGeometry(0.038, 10, 8));
  const cushionTasselGeo = tracker.geo(new THREE.ConeGeometry(0.025, 0.075, 6));

  for (let i = 0; i < cushionSpecs.length; i++) {
    const cs = cushionSpecs[i];
    const cg = new THREE.Group();
    cg.position.set(cs.x, cs.y, cs.z);
    cg.rotation.y = cs.rotY;

    const body = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(cs.r * 0.94, cs.r, 0.14, 24)),
      cs.mat
    );
    body.position.y = 0.07;
    body.receiveShadow = true;
    const domeTop = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(cs.r * 0.94, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)),
      cs.mat
    );
    domeTop.scale.set(1, 0.24, 1);
    domeTop.position.y = 0.125;
    const piping = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(cs.r * 0.95, 0.016, 8, 28)),
      mats.softGold
    );
    piping.rotation.x = Math.PI * 0.5;
    piping.position.y = 0.135;
    const button = new THREE.Mesh(cushionButtonGeo, mats.gold);
    button.scale.set(1, 0.45, 1);
    button.position.y = 0.21;
    cg.add(body, domeTop, piping, button);

    for (let t = 0; t < 4; t++) {
      const a = (t / 4) * Math.PI * 2 + Math.PI * 0.25;
      const tas = new THREE.Mesh(cushionTasselGeo, mats.softGold);
      tas.position.set(Math.cos(a) * (cs.r + 0.02), 0.06, Math.sin(a) * (cs.r + 0.02));
      tas.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8);
      cg.add(tas);
    }

    cg.add(H.createContactShadowDecal(tracker, {
      w: cs.r * 2.38,
      d: cs.r * 2.38,
      opacity: 0.34,
      y: 0.006,
    }));
    group.add(cg);
  }

  // 6b. 左侧衣柜台面纪念小首饰盒与银摇铃（-10.12, 1.76, -4.34，避开叠被与圆镜）
  {
    const keepsakeGroup = new THREE.Group();
    keepsakeGroup.position.set(-10.12, 1.76, -4.34);
    const boxBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.12, 0.22)), mats.porcelain);
    boxBody.position.y = 0.06;
    const boxLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.036, 0.24)), mats.creamLacquer);
    boxLid.position.y = 0.135;
    const clasp = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.024, 0)), mats.gold);
    clasp.position.set(0, 0.11, 0.12);
    const bellCup = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.085, 12)), mats.silverRim);
    bellCup.position.set(0.28, 0.044, 0.06);
    const bellHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.075, 8)), mats.gold);
    bellHandle.position.set(0.28, 0.115, 0.06);
    keepsakeGroup.add(
      boxBody,
      boxLid,
      clasp,
      bellCup,
      bellHandle,
      H.createContactShadowDecal(tracker, { w: 0.68, d: 0.38, opacity: 0.28, y: 0.004 })
    );
    group.add(keepsakeGroup);
  }

  // 6c. 摇马与矮几旁散落的柔彩星月木积木（带自定义符号贴图与落地接触阴影）
  const extraBlockDefs = [
    { x: -3.52, y: 0.0, z: 2.18, ry: 0.32, sym: '★', bg: '#e0f2fe', bd: '#93c5fd', fg: '#1d4ed8' },
    { x: -3.28, y: 0.0, z: 2.04, ry: -0.45, sym: '☾', bg: '#fef9e7', bd: '#e8c776', fg: '#b4832b' },
    { x: -3.40, y: 0.18, z: 2.11, ry: 0.12, sym: '❄', bg: '#f1f5fe', bd: '#bfdbfe', fg: '#2563eb' },
    { x: -0.92, y: 0.036, z: 2.52, ry: 0.58, sym: '✦', bg: '#eef6ff', bd: '#e8c776', fg: '#3b82f6' },
  ];
  const smallBlockGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.18, 0.18));
  for (let i = 0; i < extraBlockDefs.length; i++) {
    const bd = extraBlockDefs[i];
    const tex = makeNurseryBlockTex(bd.sym, bd.bg, bd.bd, bd.fg);
    const bMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: tex ? 0xffffff : bd.bg,
      map: tex || null,
      roughness: 0.58,
    }));
    const mesh = new THREE.Mesh(smallBlockGeo, bMat);
    mesh.position.set(bd.x, bd.y + 0.09, bd.z);
    mesh.rotation.y = bd.ry;
    mesh.castShadow = true;
    group.add(mesh);
    if (bd.y < 0.05) {
      const sh = H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.28, y: bd.y + 0.006 });
      sh.position.set(bd.x, bd.y + 0.006, bd.z);
      group.add(sh);
    }
  }

  // 6d. 手绘星图卡片与窗下飘入的柔白花瓣（H.createGroundScatterCluster）
  const scatterClusters = [];
  const scatterSpecs = [
    { type: 'papers', x: -2.92, z: 1.78, w: 0.95, d: 0.65, count: 5, scale: 0.72, color: 0x3b82f6, y: 0.010, seed: 301 },
    { type: 'papers', x: 7.82, z: -1.18, w: 1.15, d: 0.62, count: 5, scale: 0.68, color: 0x60a5fa, y: 0.038, seed: 317 },
    { type: 'petals', x: -5.4, z: -3.65, w: 2.35, d: 0.95, count: 14, scale: 0.72, color: 0xf6fbff, y: 0.011, seed: 331 },
    { type: 'petals', x: 5.4, z: -3.65, w: 2.35, d: 0.95, count: 14, scale: 0.72, color: 0xf6fbff, y: 0.011, seed: 349 },
    { type: 'petals', x: -3.55, z: 1.52, w: 1.45, d: 0.78, count: 8, scale: 0.66, color: 0xf8fbff, y: 0.011, seed: 367 },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const ss = scatterSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: ss.type,
      count: ss.count,
      width: ss.w,
      depth: ss.d,
      scale: ss.scale,
      color: ss.color,
      y: ss.y,
      seed: ss.seed,
    });
    sc.position.set(ss.x, 0, ss.z);
    group.add(sc);
    scatterClusters.push(sc);
  }

  // =========================================================================
  // 7. R8 新增 2 处原著克制西幻风 [E] 微交互
  //    坐标严格位于 walkBounds 内，与双出口、出生点、爱丽丝 NPC 与既有 5 交互均保持安全隔距
  // =========================================================================
  const state = {
    chimeIdx: 0,
    chimeSpinVel: 0.36,
    chimeSwing: 0.0,
    chimeSwingVel: 0.0,
    chimePulse: 0.0,
    bookIdx: 0,
    bookPulse: 0.0,
  };

  const interactDefs = [
    {
      id: 'ice_crystal_chime',
      label: '轻拨冰晶八音盒挂铃',
      prompt: '按 [E] 轻拨冰晶八音盒挂铃',
      x: 2.24,
      z: 1.38,
      radius: 1.50,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = CHIME_NOTES[state.chimeIdx % CHIME_NOTES.length];
        state.chimeIdx++;
        state.chimeSpinVel = Math.min(4.6, state.chimeSpinVel + 2.4);
        state.chimeSwingVel += (state.chimeSwing >= 0 ? -0.52 : 0.52);
        state.chimePulse = 1.0;
        api.playSfx('chime');
        api.playSfx('crystal');
        api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.2, x: 2.24, y: 1.25, z: 2.22 });
        api.notify(msg, 4600);
      },
    },
    {
      id: 'northland_storybook',
      label: '翻看母亲留下的北境童话绘本',
      prompt: '按 [E] 翻看母亲留下的北境童话绘本',
      x: -1.68,
      z: 1.42,
      radius: 1.50,
      markerColor: 0xfde68a,
      onInteract(api) {
        const msg = STORYBOOK_NOTES[state.bookIdx % STORYBOOK_NOTES.length];
        state.bookIdx++;
        state.bookPulse = 1.0;
        api.playSfx('paper');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xffe4a8, intensity: 3.8, x: -1.68, y: 0.92, z: 2.34 });
        api.notify(msg, 4600);
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.54,
      isPortal: false,
    });
    // 两处交互点均位于中央星云圆毯（y = 0.036）之上，抬升 0.015 使光环清晰贴合于 y = 0.045
    mk.group.position.set(d.x, 0.015, d.z);
    group.add(mk.group);
    interactMarkers.push(mk);
    return {
      id: d.id,
      label: d.label,
      prompt: d.prompt,
      x: d.x,
      z: d.z,
      radius: d.radius,
      onInteract: d.onInteract,
    };
  });

  // =========================================================================
  // 8. R7 实时帧更新（零每帧 GC 分配）
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.7,
    duskFactor: 0.34,
    nightFactor: 0.0,
    fogDensity: 0.0,
    windStrength: 0.16,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.18;

    // 室内柔和保底光感，夜晚与黄昏自动渐暖提亮
    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(dusk, 0.34);
    indoorEnv.nightFactor = night;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = wind;

    // 8a. 落地夜灯柱、挂画灯条、散落花瓣与花瓶/茶具/绘本更新
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.82, indoorEnv);
    }
    for (let i = 0; i < wallPaintings.length; i++) {
      wallPaintings[i].update(elapsed + i * 0.55, indoorEnv);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }

    // 8b. 替换后的柔和吊灯水滴烛火呼吸律动
    const flameBoost = 0.78 + dusk * 0.35 + night * 0.52;
    for (let i = 0; i < softCandleFlames.length; i++) {
      const cf = softCandleFlames[i];
      const fPulse = 0.88 + 0.16 * Math.sin(elapsed * 7.8 + cf.phase);
      const swayX = 0.94 + 0.08 * Math.cos(elapsed * 6.4 + cf.phase);
      cf.group.scale.set(swayX, fPulse * Math.min(1.28, flameBoost), swayX);
      cf.haloMat.opacity = Math.min(0.75, (0.28 + dusk * 0.22 + night * 0.30) * fPulse);
    }

    // 8c. 雕花雪松摇马柔和摇摆
    horsePivot.rotation.z = Math.sin(elapsed * 1.18 + 0.6) * (0.042 + wind * 0.015);

    // 8d. 冰晶八音盒星空挂铃缓转、阻尼摆动与星辉爆发衰减
    const targetSpin = 0.36 + wind * 0.32;
    state.chimeSpinVel += (targetSpin - state.chimeSpinVel) * (1 - Math.exp(-safeDt * 1.15));
    chimeCrownPivot.rotation.y += state.chimeSpinVel * safeDt;
    chimeKey.rotation.x -= state.chimeSpinVel * 0.85 * safeDt;

    const swingAccel = -8.5 * state.chimeSwing - 1.9 * state.chimeSwingVel + Math.sin(elapsed * 1.5) * 0.03;
    state.chimeSwingVel += swingAccel * safeDt;
    state.chimeSwing += state.chimeSwingVel * safeDt;
    chimeCrownPivot.rotation.z = state.chimeSwing;

    if (state.chimePulse > 0.001) {
      state.chimePulse = Math.max(0, state.chimePulse - safeDt * 0.55);
    }
    const pulseWave = Math.sin(state.chimePulse * Math.PI);
    const crystalEmBase = 0.44 + night * 0.36 + dusk * 0.18 + pulseWave * 0.95;
    for (let i = 0; i < crystalPrisms.length; i++) {
      const cp = crystalPrisms[i];
      cp.mesh.rotation.y = elapsed * (1.2 + i * 0.22);
      cp.mat.emissiveIntensity = crystalEmBase * (0.86 + 0.14 * Math.sin(elapsed * 3.4 + cp.phase));
    }
    chimeHaloMat.opacity = Math.min(0.78, 0.18 + night * 0.22 + pulseWave * 0.48);
    const haloSc = 0.98 + pulseWave * 0.45 + 0.05 * Math.sin(elapsed * 2.3);
    chimeHalo.scale.set(haloSc, haloSc, 1);

    // 挂铃星辉粒子环（日常极淡微尘，拨动时清脆螺旋升腾）
    const sparkleEnergy = Math.max(0.18 + night * 0.16, state.chimePulse);
    for (let i = 0; i < chimeSparkles.length; i++) {
      const sk = chimeSparkles[i];
      sk.life = (sk.life + safeDt * (0.20 + state.chimePulse * 0.65)) % 1.0;
      const a = sk.angle + sk.life * Math.PI * 2.8;
      const rad = sk.radius * (0.75 + sk.life * 0.65);
      sk.sp.position.set(0.02 + Math.cos(a) * rad, 0.72 + sk.life * 0.85, Math.sin(a) * rad);
      sk.mat.opacity = Math.sin(sk.life * Math.PI) * sparkleEnergy * 0.72;
    }

    // 8e. 翻看母亲童话绘本的暖金光晕衰减
    if (state.bookPulse > 0.001) {
      state.bookPulse = Math.max(0, state.bookPulse - safeDt * 0.68);
      const p = Math.sin(state.bookPulse * Math.PI);
      storybookGlowMat.opacity = p * 0.48;
      const sc = 1.08 + (1.0 - state.bookPulse) * 0.42;
      storybookGlow.scale.set(sc, sc * 0.84, 1);
    } else if (storybookGlowMat.opacity > 0) {
      storybookGlowMat.opacity = 0;
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    softCandleFlames.length = 0;
    updaters.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
