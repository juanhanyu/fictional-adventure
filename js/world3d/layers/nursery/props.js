/**
 * js/world3d/layers/nursery/props.js
 * Step B 细致物品景与贵族育婴室器物增强层 — 公爵府 · 育婴室（nursery）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 无损精修替换 nursery.js 窗台/书柜低模圆球盆栽与吊灯硬质圆锥烛火（dispose() 100% 复原）；
 * 2. R5 英雄级贵族育婴室定制器物：
 *    - 奶白描金雕花护理矮几（ExtrudeGeometry 柔弧台面 + LatheGeometry 车削几腿 + 蜂蜜牛奶茶具组 + 摊开《北境童话集》绘本 + 曲面多瓣雪瓷玫瑰插花）；
 *    - 鎏金冰晶八音盒星空挂铃立架（LatheGeometry 星盘底座 + 弯月银环 + 6 枚棱面冰晶星坠 + 交互螺旋星辉粒子池）；
 *    - 雕花雪松摇马（顶点雕塑圆润肩臀马身 + 倒角弧轨 + 曲贴皮雕绣金软马鞍 + 温和摇摆律动）；
 *    - 古典奶油布艺褶皱伞罩落地阅读灯（零户外路灯柱、零新增 PointLight）；
 *    - 侧墙温情家族挂画（关闭现代灯管，完整让出后墙中跨与摇篮呼吸感）；
 * 3. R6 次级微细节：高分段顶点雕塑饱满簇绒软坐垫（自然软褶与垂坠小绒球，零硬刺）、
 *    衣柜纪念首饰盒、散落星月木积木与窗下柔粉花瓣（全配接触阴影）；
 * 4. R7–R8 动态呼吸（零每帧 GC）+ 2 处原著克制西幻轻小说风 [E] 微交互（远距隐藏地标、靠近柔显，永久隐藏悬浮八面体）。
 */

const CHIME_NOTES = [
  '指尖轻触垂落的冰晶挂铃，几枚菱面晶坠撞出细碎清音——窗外北境的冷风似乎也被这声轻响拦在了玻璃之外。',
  '挂铃底盘里藏着一枚小小的黄铜发条，转起时星月银环缓缓流泻出柔和冷辉，倒很像冬夜里不刺眼的守夜灯。',
  '风铃的余韵慢慢落在绒毯上。不用理会什么领地事务，只听着清叮声打个盹，果然才是育婴室最体面的用法。',
];

const STORYBOOK_NOTES = [
  '摊开的《北境童话集》停在“雪原萤尾羊”那一页，书角留着淡淡的洋甘菊香——母亲念完睡前故事后，总会把铜书签压在星图边。',
  '旁边的绘本空白处，还画着几笔稚嫩的水滴与银莲花，大概是姐姐贝阿特丽丝闲来无事凑在矮几边悄悄添上的涂鸦。',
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

    // 纯矢量童趣木积木图案（八芒星/新月/雪晶/五瓣花/爱心/王冠，严格零字母零 fillText）
    const code = String(symbol || '0').charCodeAt(0) % 6;
    g.fillStyle = fgHex;
    g.strokeStyle = fgHex;
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (code === 0) {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
        const r = i % 2 === 0 ? 30 : 11;
        if (i === 0) g.moveTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
        else g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
    } else if (code === 1) {
      g.beginPath();
      g.arc(64, 64, 26, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = bgHex;
      g.beginPath();
      g.arc(75, 56, 20, 0, Math.PI * 2);
      g.fill();
    } else if (code === 2) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.beginPath();
        g.moveTo(64, 64);
        g.lineTo(64 + Math.cos(a) * 28, 64 + Math.sin(a) * 28);
        g.stroke();
      }
      g.beginPath();
      g.arc(64, 64, 7, 0, Math.PI * 2);
      g.fill();
    } else if (code === 3) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI * 0.5;
        g.beginPath();
        g.arc(64 + Math.cos(a) * 15, 64 + Math.sin(a) * 15, 11, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = borderHex;
      g.beginPath();
      g.arc(64, 64, 8, 0, Math.PI * 2);
      g.fill();
    } else if (code === 4) {
      g.beginPath();
      g.moveTo(64, 88);
      g.bezierCurveTo(34, 68, 32, 42, 49, 40);
      g.bezierCurveTo(58, 39, 64, 48, 64, 52);
      g.bezierCurveTo(64, 48, 70, 39, 79, 40);
      g.bezierCurveTo(96, 42, 94, 68, 64, 88);
      g.closePath();
      g.fill();
    } else {
      g.beginPath();
      g.moveTo(35, 82);
      g.lineTo(39, 48);
      g.lineTo(52, 62);
      g.lineTo(64, 42);
      g.lineTo(76, 62);
      g.lineTo(89, 48);
      g.lineTo(93, 82);
      g.closePath();
      g.fill();
    }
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
      roughness: 0.50,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    paleBlueRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: new THREE.Color(0xbfdbfe),
      emissiveIntensity: 0.08,
      roughness: 0.50,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    creamRoseCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfef6e4,
      roughness: 0.48,
      side: THREE.DoubleSide,
    })),
    saddleLeather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9b6440,
      bumpMap: woodBump,
      bumpScale: 0.012,
      roughness: 0.52,
      metalness: 0.08,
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
  // 精工共用组件：雪瓷青花玫瑰花瓶（LatheGeometry + 真曲面多瓣玫瑰，零十二面体！）
  // =========================================================================
  const vaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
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

  // 真曲面多瓣玫瑰几何（内圈 4 片卷瓣 + 外圈 6 片舒展曲面花瓣，彻底告别十二面体假花）
  function buildCurvedRoseBloomGeo(radius = 0.046) {
    const positions = [];
    const indices = [];
    let vOff = 0;

    function addPetal(ang, tier, pLen, pWid, tilt, cup) {
      const segU = 3;
      const segV = 4;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const baseR = tier === 0 ? radius * 0.10 : radius * 0.22;
      const baseY = tier === 0 ? radius * 0.08 : 0.0;
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV;
        const w = Math.sin(Math.pow(v, 0.72) * Math.PI) * pWid * (0.85 + 0.24 * v);
        const outR = baseR + Math.sin(v * Math.PI * 0.62) * pLen * tilt;
        const archY = baseY + Math.pow(v, 0.85) * pLen * (1.0 - tilt * 0.35) - Math.pow(Math.max(0, v - 0.62), 2) * pLen * 0.50;
        for (let iu = 0; iu <= segU; iu++) {
          const u = (iu / segU) * 2.0 - 1.0;
          const sideOff = u * w;
          const rLocal = outR + (1.0 - u * u) * cup * Math.sin(v * Math.PI);
          positions.push(
            ca * rLocal - sa * sideOff,
            archY + u * u * cup * 0.42 * v,
            sa * rLocal + ca * sideOff
          );
        }
      }
      const stride = segU + 1;
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = vOff + iv * stride + iu;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          indices.push(a, b, d, a, d, c);
        }
      }
      vOff += (segU + 1) * (segV + 1);
    }

    for (let i = 0; i < 4; i++) {
      addPetal((i / 4) * Math.PI * 2 + 0.35, 0, radius * 0.72, radius * 0.35, 0.46, radius * 0.16);
    }
    for (let i = 0; i < 6; i++) {
      addPetal((i / 6) * Math.PI * 2, 1, radius * 1.05, radius * 0.44, 0.86, radius * 0.18);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  function buildCurvedLeafBladeGeo(len = 0.145, halfW = 0.032) {
    const positions = [];
    const indices = [];
    const segU = 2;
    const segV = 4;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const w = Math.sin(Math.pow(v, 0.75) * Math.PI) * halfW;
      const z = v * len;
      const y = Math.sin(v * Math.PI * 0.78) * len * 0.16 - v * v * len * 0.18;
      for (let iu = 0; iu <= segU; iu++) {
        const u = (iu / segU) * 2.0 - 1.0;
        positions.push(u * w, y + Math.abs(u) * halfW * 0.16, z);
      }
    }
    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const sculptedRoseGeo = buildCurvedRoseBloomGeo(0.052);
  const roseStamenGeo = tracker.geo(new THREE.SphereGeometry(0.011, 8, 6));
  const leafFrondGeo = buildCurvedLeafBladeGeo(0.145, 0.032);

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

    const crown = new THREE.Group();
    crown.position.set(0, 0.365, 0);
    const coords = [
      [0.0, 0.14, 0.0, 1.12, 0.0, 0.0],
      [-0.085, 0.095, 0.058, 0.96, 0.24, -0.28],
      [0.092, 0.105, 0.048, 0.96, 0.20, 0.30],
      [-0.068, 0.082, -0.078, 0.90, -0.26, -0.22],
      [0.075, 0.088, -0.068, 0.90, -0.24, 0.24],
      [0.0, 0.068, 0.105, 0.86, 0.32, 0.0],
    ];
    for (let i = 0; i < coords.length; i++) {
      const [rx, ry, rz, rs, tx, tz] = coords[i];
      const stemCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(rx * 0.2, -0.04, rz * 0.2),
        new THREE.Vector3(rx * 0.6, ry * 0.52, rz * 0.6),
        new THREE.Vector3(rx, ry, rz)
      );
      const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 6, 0.0045, 5, false)), mats.silverLeaf);
      const useBlue = blueAccent ? (i % 2 === 1) : (i % 3 === 1);
      const bloom = new THREE.Mesh(sculptedRoseGeo, useBlue ? mats.paleBlueRose : mats.whiteRose);
      bloom.position.set(rx, ry, rz);
      bloom.scale.setScalar(rs);
      bloom.rotation.set(tx, i * 1.05, tz);
      const stamen = new THREE.Mesh(roseStamenGeo, mats.creamRoseCore);
      stamen.position.set(rx, ry + 0.012 * rs, rz);
      crown.add(stem, bloom, stamen);
    }
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2 + 0.25;
      const lf = new THREE.Mesh(leafFrondGeo, mats.silverLeaf);
      lf.position.set(Math.cos(ang) * 0.055, 0.035 + (s % 2) * 0.018, Math.sin(ang) * 0.055);
      lf.rotation.set(0.32, -ang + Math.PI * 0.5, 0);
      crown.add(lf);
    }
    vg.add(crown);

    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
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

      // (b) 绘本矮柜顶部已升级为真 3D 多瓣玫瑰雕塑花束，不再隐藏原花瓶！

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

  // （已移除违和的迷你外侧窗台小花瓶，统一保留 nursery.js 原生大雅雕塑窗台绣球花艺）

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

  const tblW = 1.82;
  const tblD = 0.76;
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

  for (const [lx, lz] of [[-0.58, -0.23], [0.58, -0.23], [-0.58, 0.23], [0.58, 0.23]]) {
    const leg = new THREE.Mesh(lowLegGeo, mats.creamLacquer);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const cBot = new THREE.Mesh(collarSmallGeo, mats.gold);
    cBot.position.set(lx, 0.042, lz);
    const cTop = new THREE.Mesh(collarSmallGeo, mats.gold);
    cTop.position.set(lx, 0.44, lz);
    careTableGroup.add(leg, cBot, cTop);
    const legAo = H.createContactShadowDecal(tracker, {
      w: 0.24,
      d: 0.24,
      opacity: 0.32,
      y: 0.007,
      shape: 'oval',
    });
    legAo.position.set(lx, 0.007, lz);
    careTableGroup.add(legAo);
  }

  const lowerShelf = new THREE.Mesh(buildExtrudedOvalGeo(tblW - 0.24, tblD - 0.20, 0.020, 0.005), mats.snowCedar);
  lowerShelf.position.y = 0.15;
  careTableGroup.add(lowerShelf);

  // 下层搁板多层圆角柔折软绒小毯 + 柔曲香槟金丝带与小蝴蝶结（彻底告别硬直木块折毯）
  const blanketStack = new THREE.Group();
  blanketStack.position.set(-0.18, 0.162, 0.0);
  blanketStack.rotation.y = 0.09;
  const foldLayerColors = [mats.cloudVelvet, mats.periwinkleVelvet, mats.cloudVelvet];
  for (let li = 0; li < 3; li++) {
    const lw = 0.44 - li * 0.014;
    const ld = 0.28 - li * 0.008;
    const lh = 0.028;
    const layerGeo = new THREE.BoxGeometry(lw, lh, ld, 12, 3, 8);
    const lp = layerGeo.attributes.position;
    for (let vi = 0; vi < lp.count; vi++) {
      const vx = lp.getX(vi);
      const vy = lp.getY(vi);
      const vz = lp.getZ(vi);
      const nx = vx / (lw * 0.5);
      const nz = vz / (ld * 0.5);
      // 柔和圆角枕膨起伏 + 边缘自然圆折收拢
      const crown = Math.max(0, 1.0 - nx * nx * 0.72) * Math.max(0, 1.0 - nz * nz * 0.72);
      const edgeTaper = 1.0 - Math.pow(Math.max(Math.abs(nx), Math.abs(nz)), 3.0) * 0.32;
      const ny = vy * edgeTaper + (vy > 0 ? crown * 0.011 : -crown * 0.004) + Math.sin(vx * 18 + li) * 0.0025;
      lp.setXYZ(vi, vx, ny, vz);
    }
    layerGeo.computeVertexNormals();
    const layerMesh = new THREE.Mesh(tracker.geo(layerGeo), foldLayerColors[li]);
    layerMesh.position.set((li - 1) * 0.008, 0.016 + li * 0.026, (li === 1 ? 0.005 : -0.003));
    layerMesh.rotation.y = (li - 1) * 0.03;
    blanketStack.add(layerMesh);
  }
  // 两侧柔和布料圆折卷边
  const foldEdgeGeo = tracker.geo(new THREE.CapsuleGeometry(0.016, 0.24, 6, 10));
  foldEdgeGeo.rotateX(Math.PI * 0.5);
  const foldEdgeL = new THREE.Mesh(foldEdgeGeo, mats.cloudVelvet);
  foldEdgeL.position.set(-0.215, 0.044, 0);
  const foldEdgeR = new THREE.Mesh(foldEdgeGeo, mats.periwinkleVelvet);
  foldEdgeR.position.set(0.215, 0.044, 0);
  // 贴合叠毯弧面的香槟金柔缎束带与小蝴蝶结
  const ribbonLoopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.004, -0.145),
    new THREE.Vector3(0, 0.048, -0.152),
    new THREE.Vector3(0, 0.094, -0.09),
    new THREE.Vector3(0, 0.098, 0.0),
    new THREE.Vector3(0, 0.094, 0.09),
    new THREE.Vector3(0, 0.048, 0.152),
    new THREE.Vector3(0, 0.004, 0.145),
  ]);
  const blanketRibbon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribbonLoopCurve, 20, 0.010, 6, false)), mats.softGold);
  blanketRibbon.scale.set(2.2, 1.0, 1.0);
  const bBowKnot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 8, 6)), mats.gold);
  bBowKnot.scale.set(1.2, 0.7, 1.0);
  bBowKnot.position.set(0, 0.102, 0.01);
  for (const sx of [-1, 1]) {
    const bl = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.006, 6, 12)), mats.softGold);
    bl.scale.set(1.3, 0.65, 0.6);
    bl.position.set(sx * 0.028, 0.106, 0.01);
    bl.rotation.set(0.45, 0, sx * -0.35);
    blanketStack.add(bl);
  }
  blanketStack.add(foldEdgeL, foldEdgeR, blanketRibbon, bBowKnot);
  careTableGroup.add(blanketStack);

  // 护理矮几柔和环境遮蔽接触阴影（配合四腿独立脚底 AO 精准贴合中央绒毯面，无硬黑斑）
  careTableGroup.add(H.createContactShadowDecal(tracker, {
    w: tblW + 0.28,
    d: tblD + 0.28,
    opacity: 0.30,
    y: 0.006,
  }));

  const tableSurfaceY = tblH + 0.002;

  // 几面左侧：爱丽丝备好的温热蜂蜜牛奶与雪瓷银金茶具组（按 0.98 真实比例饱满呈现！）
  const nurseryTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.98,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xfbfcff,
    goldColor: 0xe8c776,
    accentBlue: 0x3b82f6,
  });
  nurseryTeaSet.position.set(-0.22, tableSurfaceY, 0.02);
  careTableGroup.add(nurseryTeaSet);

  // 几面中右侧：《北境童话集》与魔法启蒙翻开绘本（leaning: 0 严密稳放，与 0.98 茶具组留足净空）
  const fairyBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.58,
    seed: 14,
    withShadow: true,
  });
  fairyBooks.position.set(0.50, tableSurfaceY, 0.03);
  careTableGroup.add(fairyBooks);

  // 几面远左角：曲面真花瓣雪瓷白玫瑰小花瓶
  const tableBudVase = createNurseryPorcelainVase({ scale: 0.62, seed: 88, blueAccent: false });
  tableBudVase.position.set(-0.74, tableSurfaceY, -0.08);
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
  storybookGlow.position.set(0.34, tableSurfaceY + 0.28, 0.04);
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
  const crownHub = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 10, 8)), mats.gold);
  crownHub.position.y = -0.14;
  const outerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.011, 8, 32)), mats.gold);
  outerRing.rotation.x = Math.PI * 0.5;
  outerRing.position.y = -0.14;
  const innerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.008, 8, 24)), mats.silverRim);
  innerRing.rotation.x = Math.PI * 0.5;
  innerRing.position.y = -0.16;
  // 补建 4 根十字鎏金主辐条 + 4 根斜拉细银辐条，严密承托 outerRing 与 innerRing 零悬空！
  const outerSpokeGeo = tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.48, 6));
  const spokeX = new THREE.Mesh(outerSpokeGeo, mats.gold);
  spokeX.rotation.z = Math.PI * 0.5;
  spokeX.position.y = -0.14;
  const spokeZ = new THREE.Mesh(outerSpokeGeo, mats.gold);
  spokeZ.rotation.x = Math.PI * 0.5;
  spokeZ.position.y = -0.14;
  chimeCrownPivot.add(dropCord, crownHub, outerRing, innerRing, spokeX, spokeZ);
  for (let si = 0; si < 4; si++) {
    const sa = (si / 4) * Math.PI * 2 + Math.PI * 0.25;
    const strutCurve = new THREE.LineCurve3(
      new THREE.Vector3(0, -0.14, 0),
      new THREE.Vector3(Math.cos(sa) * 0.145, -0.16, Math.sin(sa) * 0.145)
    );
    const strut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strutCurve, 4, 0.0038, 6, false)), mats.silverRim);
    chimeCrownPivot.add(strut);
  }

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
    w: 1.54,
    d: 0.66,
    opacity: 0.24,
    y: 0.008,
  }));
  // 双弧雪松滑轨精准贴地接触 AO（柔和条状咬地影，与滑轨间距 ±0.17m 严丝合缝）
  for (const rz of [-0.17, 0.17]) {
    const railAo = H.createContactShadowDecal(tracker, {
      w: 1.18,
      d: 0.16,
      opacity: 0.30,
      y: 0.009,
      shape: 'oval',
    });
    railAo.position.set(0, 0.009, rz);
    rockingHorseRoot.add(railAo);
  }

  // 摇马滚摆枢轴精准锚定地面接触点 y=0.004，内部 horsePivot 下移 -0.083m 令弧脚全程贴地零悬空零穿地！
  const horseRockPivot = new THREE.Group();
  horseRockPivot.position.set(0, 0.004, 0);
  rockingHorseRoot.add(horseRockPivot);

  const horsePivot = new THREE.Group();
  horsePivot.position.set(0, -0.083, 0);
  horseRockPivot.add(horsePivot);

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

  // 四肢车削斜腿 + 暖雪松马蹄（稳稳咬合双弧滑轨与马腹肩臀）
  const horseLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.026, 0.065),
    new THREE.Vector2(0.029, 0.24),
    new THREE.Vector2(0.044, 0.42),
    new THREE.Vector2(0.042, 0.48),
  ], 12));
  const hoofGeo = tracker.geo(new THREE.CylinderGeometry(0.027, 0.036, 0.055, 10));
  const legDefs = [
    [-0.24, -0.11, 0.22],
    [-0.24, 0.11, 0.22],
    [0.24, -0.11, -0.22],
    [0.24, 0.11, -0.22],
  ];
  for (const [lx, lz, rz] of legDefs) {
    const legG = new THREE.Group();
    legG.position.set(lx, 0.15, lz);
    legG.rotation.z = rz;
    const leg = new THREE.Mesh(horseLegGeo, mats.creamLacquer);
    leg.castShadow = true;
    const hoof = new THREE.Mesh(hoofGeo, mats.warmCedarTrim);
    hoof.position.y = 0.028;
    legG.add(leg, hoof);
    horsePivot.add(legG);
  }

  // ExtrudeGeometry 精雕优雅马身、流畅拱颈与圆润马吻轮廓（严格逆时针非自交闭合，彻底消灭颈部豁口！）
  const horseBodyShape = new THREE.Shape();
  horseBodyShape.moveTo(0.0, 0.44);
  // 腹部 -> 圆润后臀 -> 背鞍微凹 -> 肩隆
  horseBodyShape.quadraticCurveTo(0.18, 0.44, 0.29, 0.47);
  horseBodyShape.quadraticCurveTo(0.41, 0.52, 0.39, 0.62);
  horseBodyShape.quadraticCurveTo(0.35, 0.70, 0.21, 0.66);
  horseBodyShape.quadraticCurveTo(0.03, 0.61, -0.14, 0.69);
  // 后颈拱弧（鬃毛侧）-> 头顶耳根
  horseBodyShape.quadraticCurveTo(-0.19, 0.87, -0.30, 1.02);
  // 额头 -> 鼻梁 -> 圆润马吻与下唇
  horseBodyShape.quadraticCurveTo(-0.40, 1.00, -0.49, 0.90);
  horseBodyShape.quadraticCurveTo(-0.55, 0.84, -0.52, 0.78);
  horseBodyShape.quadraticCurveTo(-0.48, 0.75, -0.41, 0.79);
  // 下颌颊圆 -> 喉窝 -> 挺拔前胸 -> 回到腹底
  horseBodyShape.quadraticCurveTo(-0.36, 0.81, -0.34, 0.76);
  horseBodyShape.quadraticCurveTo(-0.37, 0.64, -0.36, 0.54);
  horseBodyShape.quadraticCurveTo(-0.32, 0.45, -0.18, 0.44);
  horseBodyShape.quadraticCurveTo(-0.09, 0.44, 0.0, 0.44);
  horseBodyShape.closePath();

  const horseBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(horseBodyShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.046,
    bevelSize: 0.030,
    bevelSegments: 5,
    curveSegments: 24,
  }));
  horseBodyGeo.translate(0, 0, -0.07);
  // 顶点雕塑圆润肩胸、饱满胸腹与后臀鼓胀（彻底告别平板木剪影！）
  {
    const hPos = horseBodyGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const vx = hPos.getX(i);
      const vy = hPos.getY(i);
      const vz = hPos.getZ(i);
      // 胸腹圆桶鼓胀（x ≈ 0.04, y ≈ 0.56）
      const bellyW = Math.exp(-Math.pow((vx - 0.04) / 0.26, 2) - Math.pow((vy - 0.56) / 0.14, 2));
      // 浑圆雕刻后臀（x ≈ 0.29, y ≈ 0.58）
      const rumpW = Math.exp(-Math.pow((vx - 0.29) / 0.15, 2) - Math.pow((vy - 0.58) / 0.13, 2));
      // 挺拔圆润前胸与肩隆（x ≈ -0.23, y ≈ 0.58）
      const chestW = Math.exp(-Math.pow((vx + 0.23) / 0.15, 2) - Math.pow((vy - 0.58) / 0.14, 2));
      // 圆润马颊微鼓与鼻吻优雅收窄
      const cheekW = Math.exp(-Math.pow((vx + 0.36) / 0.09, 2) - Math.pow((vy - 0.88) / 0.09, 2));
      const snoutTaper = Math.exp(-Math.pow((vx + 0.51) / 0.08, 2) - Math.pow((vy - 0.81) / 0.09, 2));
      const zMul = 1.0 + bellyW * 0.44 + rumpW * 0.38 + chestW * 0.36 + cheekW * 0.10 - snoutTaper * 0.28;
      // 略微柔和圆化边缘脊线
      const spineRound = Math.exp(-Math.pow((vy - 0.57) / 0.16, 2)) * 0.012 * Math.sign(vz) * Math.min(1, Math.abs(vz) / 0.06);
      hPos.setZ(i, vz * zMul + spineRound * (bellyW + rumpW + chestW));
    }
    hPos.needsUpdate = true;
    horseBodyGeo.computeVertexNormals();
  }
  const horseBody = new THREE.Mesh(horseBodyGeo, mats.creamLacquer);
  horseBody.castShadow = true;
  horsePivot.add(horseBody);

  // 雕花尖耳、灵动圆眼与香槟金马勒缰绳
  const earGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.082, 8));
  const horseEyeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x241d1c,
    roughness: 0.12,
    metalness: 0.18,
  }));
  const horseEyeGeo = tracker.geo(new THREE.SphereGeometry(0.017, 10, 10));
  const horseEyeGlintGeo = tracker.geo(new THREE.SphereGeometry(0.0055, 6, 6));
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, mats.creamLacquer);
    ear.position.set(-0.31, 1.045, side * 0.048);
    ear.rotation.set(side * 0.16, 0, 0.18);
    const eye = new THREE.Mesh(horseEyeGeo, horseEyeMat);
    eye.position.set(-0.39, 0.92, side * 0.098);
    const glint = new THREE.Mesh(horseEyeGlintGeo, mats.porcelain);
    glint.position.set(-0.402, 0.926, side * 0.11);
    horsePivot.add(ear, eye, glint);
  }

  // 鎏金精致马勒鼻箍与颊带
  const noseband = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.0085, 8, 20)), mats.gold);
  noseband.scale.set(0.86, 0.72, 1.15);
  noseband.position.set(-0.465, 0.835, 0);
  noseband.rotation.set(0, Math.PI * 0.5, 0.55);
  horsePivot.add(noseband);
  for (const side of [-1, 1]) {
    const reinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.46, 0.82, side * 0.088),
      new THREE.Vector3(-0.36, 0.88, side * 0.105),
      new THREE.Vector3(-0.24, 0.76, side * 0.125),
      new THREE.Vector3(-0.08, 0.69, side * 0.12),
    ]);
    horsePivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(reinCurve, 14, 0.007, 6, false)), mats.gold));
  }

  // 多层雕花波浪鎏金鬃毛（5 缕错落卷翘雕毛 + 额前小流海，告别单根面条管）
  const maneStrands = [
    [[-0.31, 1.03, 0], [-0.36, 1.02, 0], [-0.40, 0.97, 0]],
    [[-0.27, 1.01, 0], [-0.21, 0.97, 0.015], [-0.18, 0.90, 0.025]],
    [[-0.23, 0.94, 0], [-0.16, 0.89, -0.018], [-0.13, 0.82, -0.022]],
    [[-0.20, 0.86, 0], [-0.13, 0.82, 0.020], [-0.10, 0.75, 0.022]],
    [[-0.17, 0.78, 0], [-0.10, 0.75, -0.015], [-0.07, 0.69, -0.018]],
  ];
  for (let mi = 0; mi < maneStrands.length; mi++) {
    const pts = maneStrands[mi].map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const mc = new THREE.CatmullRomCurve3(pts);
    const mTube = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mc, 10, mi === 0 ? 0.018 : 0.026, 8, false)),
      mi % 2 === 0 ? mats.softGold : mats.gold
    );
    horsePivot.add(mTube);
  }

  // 飘逸双缕雕花鎏金马尾
  const tailCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.37, 0.62, 0),
    new THREE.Vector3(0.49, 0.57, 0),
    new THREE.Vector3(0.56, 0.44, 0),
    new THREE.Vector3(0.52, 0.31, 0),
  ]);
  const tailCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.37, 0.60, 0),
    new THREE.Vector3(0.47, 0.52, 0.025),
    new THREE.Vector3(0.51, 0.40, 0.018),
    new THREE.Vector3(0.46, 0.30, 0),
  ]);
  const tail1 = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurve1, 14, 0.028, 8, false)), mats.softGold);
  const tail2 = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurve2, 12, 0.020, 8, false)), mats.gold);
  const gripBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 10)), mats.warmCedarTrim);
  gripBar.rotation.x = Math.PI * 0.5;
  gripBar.position.set(-0.32, 0.91, 0);
  for (const gz of [-0.17, 0.17]) {
    const gCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 8, 8)), mats.gold);
    gCap.position.set(-0.32, 0.91, gz);
    horsePivot.add(gCap);
  }

  // 曲贴圆润马背的皇家蓝绒绣金鞍褥 + 雕花棕金皮软马鞍（完美吻合雕塑圆桶马身）
  const saddleBlanketShape = new THREE.Shape();
  saddleBlanketShape.moveTo(-0.185, -0.175);
  saddleBlanketShape.quadraticCurveTo(-0.185, 0.035, 0.0, 0.056);
  saddleBlanketShape.quadraticCurveTo(0.185, 0.035, 0.185, -0.175);
  saddleBlanketShape.lineTo(0.154, -0.175);
  saddleBlanketShape.quadraticCurveTo(0.154, 0.005, 0.0, 0.024);
  saddleBlanketShape.quadraticCurveTo(-0.154, 0.005, -0.154, -0.175);
  saddleBlanketShape.closePath();
  const saddleBlanketGeo = tracker.geo(new THREE.ExtrudeGeometry(saddleBlanketShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 3,
    curveSegments: 18,
  }));
  saddleBlanketGeo.translate(0, 0, -0.17);
  saddleBlanketGeo.rotateY(Math.PI * 0.5);
  const saddleBlanket = new THREE.Mesh(saddleBlanketGeo, mats.royalVelvet);
  saddleBlanket.position.set(0.04, 0.650, 0);

  // 鞍褥绣金弧饰滚边
  const saddleTrimGeo = tracker.geo(new THREE.ExtrudeGeometry(saddleBlanketShape, {
    depth: 0.354,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 18,
  }));
  saddleTrimGeo.translate(0, 0, -0.177);
  saddleTrimGeo.rotateY(Math.PI * 0.5);
  const saddleTrimArch = new THREE.Mesh(saddleTrimGeo, mats.gold);
  saddleTrimArch.scale.set(1.0, 1.03, 1.012);
  saddleTrimArch.position.set(0.04, 0.642, 0);

  // 曲贴皮雕绣金软马鞍座面（柔弧贴脊马鞍革 + 侧面圆弧马鞍翼）
  const leatherSeatShape = new THREE.Shape();
  leatherSeatShape.moveTo(-0.168, -0.105);
  leatherSeatShape.quadraticCurveTo(-0.168, 0.048, 0.0, 0.068);
  leatherSeatShape.quadraticCurveTo(0.168, 0.048, 0.168, -0.105);
  leatherSeatShape.lineTo(0.142, -0.105);
  leatherSeatShape.quadraticCurveTo(0.142, 0.022, 0.0, 0.040);
  leatherSeatShape.quadraticCurveTo(-0.142, 0.022, -0.142, -0.105);
  leatherSeatShape.closePath();
  const leatherSeatGeo = tracker.geo(new THREE.ExtrudeGeometry(leatherSeatShape, {
    depth: 0.25,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.010,
    bevelSegments: 3,
    curveSegments: 16,
  }));
  leatherSeatGeo.translate(0, 0, -0.125);
  leatherSeatGeo.rotateY(Math.PI * 0.5);
  const leatherSeat = new THREE.Mesh(leatherSeatGeo, mats.saddleLeather);
  leatherSeat.position.set(0.04, 0.658, 0);

  const pommel = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.032, 0.12, 6, 10)), mats.saddleLeather);
  pommel.rotation.x = Math.PI * 0.5;
  pommel.position.set(-0.088, 0.715, 0);
  const cantle = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.038, 0.135, 6, 10)), mats.saddleLeather);
  cantle.rotation.x = Math.PI * 0.5;
  cantle.position.set(0.168, 0.725, 0);
  const pommelGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.035, 0.0065, 6, 14)), mats.gold);
  pommelGold.position.set(-0.088, 0.715, 0);
  pommelGold.rotation.y = Math.PI * 0.5;
  const cantleGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.041, 0.0065, 6, 14)), mats.gold);
  cantleGold.position.set(0.168, 0.725, 0);
  cantleGold.rotation.y = Math.PI * 0.5;
  horsePivot.add(tail1, tail2, gripBar, saddleBlanket, saddleTrimArch, leatherSeat, pommel, cantle, pommelGold, cantleGold);

  for (const sz of [-0.188, 0.188]) {
    const strapCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.04, 0.61, sz * 0.92),
      new THREE.Vector3(0.04, 0.51, sz * 1.04),
      new THREE.Vector3(0.04, 0.41, sz * 0.98)
    );
    const strap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurve, 8, 0.0075, 6, false)), mats.saddleLeather);
    const stirrup = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.025, 0.006, 6, 12)), mats.gold);
    stirrup.position.set(0.04, 0.392, sz * 0.98);
    stirrup.rotation.y = Math.PI * 0.5;
    horsePivot.add(strap, stirrup);
  }

  group.add(rockingHorseRoot);

  // =========================================================================
  // 4. R5 英雄器物 ④：古典奶油布艺褶皱伞罩落地阅读灯 × 2（替换户外路灯柱，零新增 PointLight！）
  // =========================================================================
  const floorLampSpecs = [
    { x: -9.15, z: -2.55, rotY: 0.45 },
    { x: 10.85, z: -2.55, rotY: -2.65 },
  ];
  const floorLampBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.21, 0.028),
    new THREE.Vector2(0.165, 0.055),
    new THREE.Vector2(0.115, 0.085),
    new THREE.Vector2(0.075, 0.135),
    new THREE.Vector2(0.052, 0.195),
    new THREE.Vector2(0.026, 0.255),
  ], 20));
  const floorLampCollarGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.044, 0.04),
    new THREE.Vector2(0.052, 0.085),
    new THREE.Vector2(0.036, 0.13),
    new THREE.Vector2(0.022, 0.16),
  ], 14));
  const floorLampStemGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.024, 1.46, 12));
  const floorLampFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.022, 0.012),
    new THREE.Vector2(0.026, 0.035),
    new THREE.Vector2(0.014, 0.068),
    new THREE.Vector2(0.003, 0.092),
  ], 10));

  // 奶油亚麻褶皱伞罩（带 18 道柔美放射布褶与优雅裙摆微张）
  const pleatedShadeGeo = new THREE.CylinderGeometry(0.155, 0.345, 0.33, 36, 5, true);
  {
    const sp = pleatedShadeGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i);
      const y = sp.getY(i);
      const z = sp.getZ(i);
      const ang = Math.atan2(z, x);
      const r = Math.hypot(x, z);
      const downT = Math.max(0, Math.min(1, 0.5 - y / 0.33)); // 0 顶 -> 1 底
      const pleat = Math.sin(ang * 18) * (0.0055 + 0.0085 * downT);
      const bell = Math.pow(downT, 1.8) * 0.022;
      const nr = r + pleat + bell;
      const scaleR = r > 1e-4 ? nr / r : 1.0;
      sp.setXYZ(i, x * scaleR, y, z * scaleR);
    }
    sp.needsUpdate = true;
    pleatedShadeGeo.computeVertexNormals();
  }
  tracker.geo(pleatedShadeGeo);

  const floorLampShadeMats = [];
  const floorLampHalos = [];
  for (let i = 0; i < floorLampSpecs.length; i++) {
    const fl = floorLampSpecs[i];
    const lg = new THREE.Group();
    lg.name = `nursery_classic_floor_lamp_${i}`;
    lg.position.set(fl.x, 0, fl.z);
    lg.rotation.y = fl.rotY;

    const base = new THREE.Mesh(floorLampBaseGeo, mats.porcelain);
    base.castShadow = true;
    const baseGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.195, 0.011, 8, 24)), mats.gold);
    baseGoldRing.rotation.x = Math.PI * 0.5;
    baseGoldRing.position.y = 0.032;
    const stem = new THREE.Mesh(floorLampStemGeo, mats.gold);
    stem.position.y = 0.94;
    stem.castShadow = true;
    const midUrn = new THREE.Mesh(floorLampCollarGeo, mats.porcelain);
    midUrn.position.y = 0.88;
    const topCollar = new THREE.Mesh(floorLampCollarGeo, mats.gold);
    topCollar.scale.setScalar(0.82);
    topCollar.position.y = 1.50;

    const shadeMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdf5e6,
      emissive: new THREE.Color(0xffd088),
      emissiveIntensity: 0.42,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }));
    floorLampShadeMats.push(shadeMat);
    const shade = new THREE.Mesh(pleatedShadeGeo, shadeMat);
    shade.position.y = 1.72;
    shade.castShadow = true;

    const shadeRimTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.158, 0.008, 8, 28)), mats.gold);
    shadeRimTop.rotation.x = Math.PI * 0.5;
    shadeRimTop.position.y = 1.885;
    const shadeRimBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.365, 0.010, 8, 32)), mats.softGold);
    shadeRimBot.rotation.x = Math.PI * 0.5;
    shadeRimBot.position.y = 1.555;
    const finial = new THREE.Mesh(floorLampFinialGeo, mats.gold);
    finial.position.y = 1.89;

    const lampHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffdca0,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const lampHalo = new THREE.Sprite(lampHaloMat);
    lampHalo.position.set(0, 1.66, 0);
    lampHalo.scale.set(1.15, 0.92, 1);
    floorLampHalos.push(lampHaloMat);

    lg.add(
      base,
      baseGoldRing,
      stem,
      midUrn,
      topCollar,
      shade,
      shadeRimTop,
      shadeRimBot,
      finial,
      lampHalo,
      H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.34, y: 0.008 })
    );
    group.add(lg);
  }

  // =========================================================================
  // 5. R5 英雄器物 ⑤：东西侧墙古典鎏金家族挂画（彻底删除中跨挡摇篮小画，关闭现代灯管 withLightBar: false）
  // =========================================================================
  const paintingSpecs = [
    { x: -14.58, y: 3.65, z: -2.95, rotY: Math.PI * 0.5, w: 1.20, h: 1.42, subject: 'portrait', seed: 48 },
    { x: 14.58, y: 3.65, z: -2.95, rotY: -Math.PI * 0.5, w: 1.20, h: 1.42, subject: 'estate', seed: 60 },
  ];
  const wallPaintings = [];
  for (let i = 0; i < paintingSpecs.length; i++) {
    const ps = paintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: ps.w,
      height: ps.h,
      frameWidth: 0.085,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xe6c470,
      withLightBar: false,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    if (ps.rotY) p.rotation.y = ps.rotY;
    group.add(p);
    wallPaintings.push(p);
  }

  // =========================================================================
  // 6. R6 次级微细节与生活气息：高分段顶点雕塑饱满簇绒软坐垫、衣柜首饰盒、星月木积木与窗根柔瓣
  // =========================================================================

  // 6a. 3 枚高分段 12 瓣饱满簇绒丝绒拉扣软垫（对齐 nursery.js 饱满簇绒几何 + 底裙贴合滚边，彻底移除腰间虚线穿模与四脚蜘蛛垂珠）
  const cushionSpecs = [
    { x: -0.26, y: 0.036, z: 2.18, r: 0.40, mat: mats.cloudVelvet, rotY: 0.25 },
    { x: 3.18, y: 0.036, z: 2.18, r: 0.39, mat: mats.ivoryVelvet, rotY: -0.4 },
    { x: -6.45, y: 0.0, z: 1.72, r: 0.41, mat: mats.periwinkleVelvet, rotY: 0.6 },
  ];
  const cushionButtonGeo = tracker.geo(new THREE.SphereGeometry(0.038, 14, 10));

  function buildSculptedPoufGeo(radius) {
    const scale = radius / 0.50;
    const baseShift = 0.145 * scale;
    const geo = new THREE.SphereGeometry(radius, 48, 28);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const rn = Math.min(1, r / Math.max(0.01, radius));
      const ang = Math.atan2(z, x);
      // 12 瓣饱满辐射簇绒褶 + 深拉扣中心酒窝 + 底部平稳贴毯（底裙在 y=0.036 处微收，确保 r=0.82*radius 滚边 100% 连续零虚线）
      const lobe = Math.pow(Math.abs(Math.sin(ang * 6)), 0.72);
      const upperMask = Math.max(0, Math.min(1, (y / scale + 0.12) / 0.30));
      const tuftY = (lobe - 0.35) * 0.044 * scale * Math.sin(rn * Math.PI * 0.88) * upperMask;
      const centerDimple = y > 0 ? Math.exp(-rn * rn * 14.0) * 0.072 * scale : 0;
      const flatY = y < 0 ? Math.max(-baseShift, y * 0.32) : y * 0.48;
      const ny = flatY + baseShift + tuftY - centerDimple;
      const radialScale = 1.0 + (lobe - 0.30) * 0.038 * rn * (0.4 + 0.6 * upperMask);
      pos.setXYZ(i, x * radialScale, Math.max(0.0, ny), z * radialScale);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  for (let i = 0; i < cushionSpecs.length; i++) {
    const cs = cushionSpecs[i];
    const scale = cs.r / 0.50;
    const cg = new THREE.Group();
    cg.position.set(cs.x, cs.y, cs.z);
    cg.rotation.y = cs.rotY;

    const poufMesh = new THREE.Mesh(buildSculptedPoufGeo(cs.r), cs.mat);
    poufMesh.castShadow = true;
    poufMesh.receiveShadow = true;

    // 连续优雅底裙金滚边（r = cs.r * 0.82, y = 0.036，彻底告别腰间虚线穿模）
    const piping = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(cs.r * 0.82, 0.010, 8, 36)),
      mats.softGold
    );
    piping.rotation.x = Math.PI * 0.5;
    piping.position.y = 0.036;

    // 中心拉扣金扣精准端坐于深酒窝顶面（中心表面 y = 0.313 * scale）
    const button = new THREE.Mesh(cushionButtonGeo, mats.gold);
    button.scale.set(1.0, 0.52, 1.0);
    button.position.y = 0.313 * scale + 0.014;
    cg.add(poufMesh, piping, button);

    cg.add(H.createContactShadowDecal(tracker, {
      w: cs.r * 2.38,
      d: cs.r * 2.38,
      opacity: 0.34,
      y: 0.006,
    }));
    group.add(cg);
  }

  // 6b. 左侧梳妆五斗柜台面纪念小首饰盒与银摇铃（同步校准新台面 y=1.06m，置于 -10.04, 1.06, -4.30 彻底避开香水瓶零穿模！）
  {
    const keepsakeGroup = new THREE.Group();
    keepsakeGroup.name = 'nursery_vanity_keepsake_casket';
    keepsakeGroup.position.set(-10.04, 1.06, -4.30);
    const casketFootGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 6));
    for (const [fx, fz] of [[-0.13, -0.08], [0.13, -0.08], [-0.13, 0.08], [0.13, 0.08]]) {
      const cf = new THREE.Mesh(casketFootGeo, mats.gold);
      cf.position.set(fx, 0.012, fz);
      keepsakeGroup.add(cf);
    }
    const boxBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.105, 0.20)), mats.porcelain);
    boxBody.position.y = 0.068;
    const boxGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.312, 0.016, 0.212)), mats.gold);
    boxGoldTrim.position.y = 0.118;
    const lidGeo = tracker.geo(new THREE.CylinderGeometry(0.102, 0.102, 0.31, 14, 1, false, 0, Math.PI));
    lidGeo.rotateZ(Math.PI * 0.5);
    const boxLid = new THREE.Mesh(lidGeo, mats.creamLacquer);
    boxLid.scale.set(1.0, 0.42, 1.0);
    boxLid.position.y = 0.122;
    const clasp = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.020, 0)), mats.gold);
    clasp.position.set(0, 0.115, 0.11);
    const bellCup = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.044, 0.078, 14)), mats.silverRim);
    bellCup.position.set(0.26, 0.040, 0.05);
    const bellHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.015, 0.072, 10)), mats.gold);
    bellHandle.position.set(0.26, 0.108, 0.05);
    const bellTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 8, 8)), mats.gold);
    bellTop.position.set(0.26, 0.148, 0.05);
    keepsakeGroup.add(
      boxBody,
      boxGoldTrim,
      boxLid,
      clasp,
      bellCup,
      bellHandle,
      bellTop,
      H.createContactShadowDecal(tracker, { w: 0.64, d: 0.34, opacity: 0.28, y: 0.004 })
    );
    group.add(keepsakeGroup);
  }

  // 6c. 摇马与矮几旁散落的柔彩星月木积木（统一校准为 0.11m 真实婴童积木尺度，且外移最右块避开护理矮几！）
  const extraBlockDefs = [
    { x: -3.52, y: 0.0, z: 2.18, ry: 0.32, sym: '★', bg: '#e0f2fe', bd: '#93c5fd', fg: '#1d4ed8' },
    { x: -3.34, y: 0.0, z: 2.06, ry: -0.45, sym: '☾', bg: '#fef9e7', bd: '#e8c776', fg: '#b4832b' },
    { x: -3.43, y: 0.11, z: 2.12, ry: 0.12, sym: '❄', bg: '#f1f5fe', bd: '#bfdbfe', fg: '#2563eb' },
    { x: -0.72, y: 0.036, z: 2.68, ry: 0.58, sym: '✦', bg: '#eef6ff', bd: '#e8c776', fg: '#3b82f6' },
  ];
  const smallBlockGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.11, 0.11));
  for (let i = 0; i < extraBlockDefs.length; i++) {
    const bd = extraBlockDefs[i];
    const tex = makeNurseryBlockTex(bd.sym, bd.bg, bd.bd, bd.fg);
    const bMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: tex ? 0xffffff : bd.bg,
      map: tex || null,
      roughness: 0.58,
    }));
    const mesh = new THREE.Mesh(smallBlockGeo, bMat);
    mesh.position.set(bd.x, bd.y + 0.055, bd.z);
    mesh.rotation.y = bd.ry;
    mesh.castShadow = true;
    group.add(mesh);
    if (bd.y < 0.05) {
      const sh = H.createContactShadowDecal(tracker, { w: 0.20, d: 0.20, opacity: 0.28, y: bd.y + 0.006 });
      sh.position.set(bd.x, bd.y + 0.006, bd.z);
      group.add(sh);
    }
  }

  // 6d. 游戏垫星图卡片与窗根轻落柔粉樱瓣（已彻底清理左地板白纸屑 scatterSpecs[0]）
  const scatterClusters = [];
  const scatterSpecs = [
    { type: 'papers', x: 7.82, z: -1.18, w: 1.05, d: 0.56, count: 4, scale: 0.62, color: 0x60a5fa, y: 0.038, seed: 317 },
    { type: 'petals', x: -5.4, z: -4.25, w: 1.65, d: 0.45, count: 6, scale: 0.44, color: 0xf2cdd8, y: 0.011, seed: 331 },
    { type: 'petals', x: 5.4, z: -4.25, w: 1.65, d: 0.45, count: 6, scale: 0.44, color: 0xf2cdd8, y: 0.011, seed: 349 },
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

  // 地板交互标记：远距彻底隐藏（opacity = 0）、玩家走近柔和浮现，且永久隐藏悬浮八面体菱晶！
  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.54,
      isPortal: false,
      opacity: 0,
    });
    mk.group.position.set(d.x, 0.015, d.z);
    let ringMesh = null;
    let ringUniformOpacity = null;
    mk.group.traverse((child) => {
      if (!child || !child.isMesh || !child.geometry) return;
      if (child.geometry.type === 'OctahedronGeometry') {
        child.visible = false;
      } else if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
        ringMesh = child;
        ringUniformOpacity = child.material.uniforms.uOpacity;
        ringUniformOpacity.value = 0;
        child.visible = false;
      }
    });
    group.add(mk.group);
    interactMarkers.push({
      mk,
      x: d.x,
      z: d.z,
      ringMesh,
      ringUniformOpacity,
    });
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

    // 8a. 古典布艺落地阅读灯、侧墙挂画、散落花瓣与花瓶/茶具/绘本更新
    const lampEm = 0.34 + dusk * 0.42 + night * 0.68;
    const lampHaloOp = Math.min(0.46, 0.14 + dusk * 0.16 + night * 0.24);
    for (let i = 0; i < floorLampShadeMats.length; i++) {
      const flk = 0.96 + 0.04 * Math.sin(elapsed * 4.2 + i * 1.4);
      floorLampShadeMats[i].emissiveIntensity = lampEm * flk;
      floorLampHalos[i].opacity = lampHaloOp * flk;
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

    // 交互地标：远距严格不可见，玩家走近（< 1.65m）平滑柔显
    const hasPlayer = typeof e.playerX === 'number' && typeof e.playerZ === 'number';
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      let targetOp = 0;
      if (hasPlayer) {
        const dist = Math.hypot(e.playerX - im.x, e.playerZ - im.z);
        if (dist < 1.65) {
          const t = Math.max(0, Math.min(1, (1.65 - dist) / 0.62));
          targetOp = t * t * (3 - 2 * t) * 0.24;
        }
      }
      if (targetOp > 0.004) {
        im.mk.update(elapsed + i * 0.9);
        if (im.ringMesh) im.ringMesh.visible = true;
        if (im.ringUniformOpacity) im.ringUniformOpacity.value = targetOp;
      } else {
        if (im.ringMesh) im.ringMesh.visible = false;
        if (im.ringUniformOpacity) im.ringUniformOpacity.value = 0;
      }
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

    // 8c. 雕花雪松摇马柔和摇摆（围绕地面接触枢轴滚摆，零悬空零穿地！）
    horseRockPivot.rotation.z = Math.sin(elapsed * 1.18 + 0.6) * (0.042 + wind * 0.015);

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
