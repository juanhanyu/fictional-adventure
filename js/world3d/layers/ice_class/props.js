/**
 * js/world3d/layers/ice_class/props.js
 * Squad S6 细致物品景与原著微交互层 — 圣阿斯拉 · 冰系八座静室（ice_class）
 *
 * 零 import 规范：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. R5 英雄级精雕器物组（LatheGeometry + ExtrudeGeometry）：
 *    - 东前「凝霜玻璃棱镜仪与寒晶研习器皿台」（高脚凝霜玻璃烧杯/分馏瓶、六棱冰花折射台、银质冰针卡尺、冰系讲义）
 *    - 西前「雪瓷暖茶与北极铃兰冰膜台」（雪瓷暖手热红茶与点心碟 + 覆薄冰膜的北极铃兰花盆 + 霜晶批注）
 *    - 艾诺讲台「寒晶教鞭银托座」与全部 8 座雪瓷研习台桌面精修（雪瓷书垫、罗马席号铜牌、典籍/器皿/暖茶）
 *    - 4 幅描金冰峰星穹画框（H.createOrnateFramePainting）与 4 盏银白冰焰立灯（新增 PointLight 严格 <= 2，isSoftware 为 0）
 * 2. R6 次级微细节与冬日雪瓷烟火气：窗隅冰莲花盆（frostBloom 严禁亮粉）、窗下微散晶雪与研习落页（snow/papers）
 * 3. R7 冰白×浅青×淡金体积光尘与零 GC 动态呼吸（折射棱镜悬浮自转、冰膜微辉、茶气袅袅）
 * 4. R8 2 处原著感 [E] 微交互（带 H.createFloorMarker，坐标严格在 walkBounds 内且距既有出口/交互 >= 1.8m）
 */

const GLASSWARE_NOTES = [
  '凝霜分馏瓶壁上挂着一层极细的冰雾，刻度停在零下两度。整个圣阿斯拉只有八张座位的冰系教室里，连玻璃器皿相碰的声音都轻得像落雪。',
  '银质冰针卡尺旁叠着几页工整的晶格草图，第八席的边角记着一行小字：「凝冰时莫急，先听空气安静下来。」——字迹端正，却带着几分北境人特有的克制。',
  '六棱寒晶折射台在指尖轻触后缓缓转过半圈，窗外雪峰的日光折成一缕淡青色光斑，正好落在雪瓷桌沿的银线上。',
];

const BELLFLOWER_NOTES = [
  '雪瓷花盆里的北极铃兰罩着一层极薄的冰膜，左下角略微薄了一分，却安稳地护住了整株花。盆沿下压着艾诺留的一页霜晶批注，只简短写着：「三小时，够稳。」',
  '旁边的雪瓷红茶杯还留着温热茶气，茶碟边搁着两枚淡奶油饼干。艾诺一向不善言辞，却总记得在冷清的冰系教室里，给早到的学生留一壶暖手的热茶。',
  '翻到批注背面，有一行极淡的铅笔注记：「赫兰湖封冻前的声音与寻常冰面不同，莫只看结晶，要听纹路里的余韵。」——语气淡得像在报天气，字里行间却全是细心。',
];

const SEAT_SPECS = [
  { x: -7.2, z: -4.6, roman: 'I', kind: 'sylvia' },
  { x: -3.2, z: -4.6, roman: 'II', kind: 'beaker_books' },
  { x: 3.2, z: -4.6, roman: 'III', kind: 'lens_openbook' },
  { x: 7.2, z: -4.6, roman: 'IV', kind: 'caliper_books' },
  { x: -7.2, z: -7.4, roman: 'V', kind: 'tea_flask' },
  { x: -3.2, z: -7.4, roman: 'VI', kind: 'openbook_beaker' },
  { x: 3.2, z: -7.4, roman: 'VII', kind: 'books_caliper' },
  { x: 7.2, z: -7.4, roman: 'VIII', kind: 'eighth_seat' },
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_class_layer_props';

  const updaters = [];
  const safeTex = (fn) => { try { return fn(); } catch (_) { return null; } };
  const glowTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  // =========================================================================
  // 无 DOM 安全 Canvas 纹理构建器（Node 冒烟自动安全降级返回 null）
  // =========================================================================
  function makePorcelainFrostPotTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f8fbff');
    bg.addColorStop(0.5, '#edf5fd');
    bg.addColorStop(1.0, '#d8e7f6');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 冰蓝青花细边带
    g.fillStyle = '#1b4f9c';
    g.fillRect(0, 14, 256, 8);
    g.fillRect(0, 224, 256, 8);
    g.fillStyle = '#93c5fd';
    g.fillRect(0, 24, 256, 3);
    g.fillRect(0, 219, 256, 3);

    // 六角霜花缠枝冰晶纹
    g.strokeStyle = '#2563c2';
    g.lineWidth = 2.0;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 128;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const ex = cx + Math.cos(a) * 22;
        const ey = cy + Math.sin(a) * 22;
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(ex, ey);
        g.stroke();
      }
      g.beginPath();
      g.arc(cx, cy, 7, 0, Math.PI * 2);
      g.fillStyle = '#f8fbff';
      g.fill();
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeSeatPlaqueTex(roman) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#162742';
    g.fillRect(0, 0, 128, 64);
    g.strokeStyle = '#cbe4ff';
    g.lineWidth = 4;
    g.strokeRect(4, 4, 120, 56);
    g.fillStyle = '#f0f8ff';
    g.font = 'bold 28px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(roman, 64, 33);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeAinoSlipTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const g = c.getContext('2d');
    g.fillStyle = '#f4f8fd';
    g.fillRect(0, 0, 256, 192);
    g.strokeStyle = '#93c5fd';
    g.lineWidth = 3;
    g.strokeRect(10, 10, 236, 172);
    g.fillStyle = '#1e3a5f';
    g.font = 'bold 22px "Microsoft YaHei", serif';
    g.fillText('三小时，够稳。', 34, 68);
    g.strokeStyle = '#64748b';
    g.lineWidth = 2;
    for (let y = 104; y <= 148; y += 22) {
      g.beginPath();
      g.moveTo(34, y);
      g.lineTo(208 - (y % 40), y);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // =========================================================================
  // 共享精工 PBR 材质库（全部纳入 tracker 托管）
  // =========================================================================
  const darkWoodMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && worldTex.woodPlanks('dark').map);
  const marbleBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.marble);
  const marbleRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble);

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4f3222,
      map: darkWoodMap || null,
      roughness: 0.44,
      metalness: 0.06,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3a2316,
      roughness: 0.38,
      metalness: 0.08,
    })),
    snowPorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      bumpMap: marbleBump,
      bumpScale: 0.012,
      roughnessMap: marbleRough,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
    })),
    porcelainPot: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makePorcelainFrostPotTex(),
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2eeff,
      roughness: 0.16,
      metalness: 0.92,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcb96b,
      roughness: 0.26,
      metalness: 0.88,
    })),
    velvetTray: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x163464,
      roughness: 0.86,
      metalness: 0.04,
    })),
    frostedGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.14,
      roughness: 0.09,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.54,
    })),
    chilledLiquid: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.62,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.84,
    })),
    prismCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd6f4ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.45,
      roughness: 0.04,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.86,
    })),
    prismEdge: tracker.mat(new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.82,
    })),
    iceDome: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd8f3ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.22,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    })),
    ainoSlip: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeAinoSlipTex(),
      color: 0xf6faff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.05,
      roughness: 0.72,
    })),
    bellflowerPetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef8ff,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.22,
      roughness: 0.42,
      metalness: 0.04,
    })),
    frostLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa5cde6,
      roughness: 0.56,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })),
  };

  // =========================================================================
  // 精工共用几何体（LatheGeometry + ExtrudeGeometry 招牌器物库）
  // =========================================================================
  const legGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.04, 0.045),
    new THREE.Vector2(0.026, 0.09),
    new THREE.Vector2(0.034, 0.26),
    new THREE.Vector2(0.044, 0.3),
    new THREE.Vector2(0.03, 0.35),
    new THREE.Vector2(0.038, 0.58),
    new THREE.Vector2(0.05, 0.66),
    new THREE.Vector2(0.044, 0.74),
  ], 12));
  const collarGeo = tracker.geo(new THREE.TorusGeometry(0.045, 0.006, 6, 14));
  collarGeo.rotateX(Math.PI * 0.5);

  // 高脚凝霜玻璃烧杯 Lathe 轮廓
  const beakerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.058, 0.014),
    new THREE.Vector2(0.018, 0.032),
    new THREE.Vector2(0.016, 0.082),
    new THREE.Vector2(0.058, 0.115),
    new THREE.Vector2(0.068, 0.185),
    new THREE.Vector2(0.064, 0.258),
    new THREE.Vector2(0.072, 0.275),
    new THREE.Vector2(0.062, 0.276),
    new THREE.Vector2(0.056, 0.19),
  ], 22));
  const beakerLiqGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.118),
    new THREE.Vector2(0.05, 0.125),
    new THREE.Vector2(0.056, 0.195),
    new THREE.Vector2(0.002, 0.196),
  ], 16));

  // 冰晶分馏长颈烧瓶 Lathe 轮廓
  const flaskGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.054, 0.0),
    new THREE.Vector2(0.095, 0.055),
    new THREE.Vector2(0.105, 0.115),
    new THREE.Vector2(0.082, 0.175),
    new THREE.Vector2(0.032, 0.215),
    new THREE.Vector2(0.028, 0.325),
    new THREE.Vector2(0.042, 0.345),
    new THREE.Vector2(0.034, 0.348),
    new THREE.Vector2(0.022, 0.31),
  ], 24));
  const flaskLiqGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.012),
    new THREE.Vector2(0.084, 0.055),
    new THREE.Vector2(0.092, 0.115),
    new THREE.Vector2(0.068, 0.148),
    new THREE.Vector2(0.002, 0.149),
  ], 18));

  // 雪瓷冰莲花盆 Lathe 轮廓
  const planterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.18, 0.045),
    new THREE.Vector2(0.24, 0.19),
    new THREE.Vector2(0.25, 0.31),
    new THREE.Vector2(0.275, 0.355),
    new THREE.Vector2(0.25, 0.368),
    new THREE.Vector2(0.215, 0.315),
  ], 20));

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.014) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 22,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  // 构建精雕双弧雪瓷镶嵌研习边台（ExtrudeGeometry 倒角台面 + Lathe 桌腿 + 接触阴影）
  function createPorcelainStudyConsole({ width = 1.92, depth = 0.68, height = 0.80 } = {}) {
    const cg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.014;
    const topThick = 0.042;

    function makeSalonShape(wHalf, dVal) {
      const sh = new THREE.Shape();
      const r = dVal * 0.5;
      const straight = Math.max(0.06, wHalf - r);
      sh.moveTo(-straight, -r);
      sh.lineTo(straight, -r);
      sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
      sh.lineTo(-straight, r);
      sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
      sh.closePath();
      return sh;
    }

    const topMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonShape(hw, depth), topThick, bevel),
      mats.walnut
    );
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    cg.add(topMesh);

    // 嵌入式抛光雪瓷石台面
    const inlayMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonShape(hw - 0.055, depth - 0.055), 0.012, 0.004),
      mats.snowPorcelain
    );
    inlayMesh.position.y = height - 0.002;
    inlayMesh.receiveShadow = true;
    cg.add(inlayMesh);

    // 雕花胡桃木裙边与银霜菱形铆钉
    const apron = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonShape(hw - 0.06, depth - 0.06), 0.095, 0.008),
      mats.walnutTrim
    );
    apron.position.y = height - topThick - bevel - 0.006;
    cg.add(apron);

    const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));
    [-1, 1].forEach((side) => {
      [-0.46, 0, 0.46].forEach((ox) => {
        const st = new THREE.Mesh(studGeo, mats.silver);
        st.position.set(ox, height - 0.11, side * (depth * 0.5 - 0.018));
        cg.add(st);
      });
    });

    // 4 根车旋胡桃木桌腿 + 冰银箍环 + 底层搁板
    const legTopY = height - topThick - bevel - 0.018;
    const legScaleY = legTopY / 0.74;
    [
      [-hw + 0.34, -depth * 0.3],
      [hw - 0.34, -depth * 0.3],
      [-hw + 0.34, depth * 0.3],
      [hw - 0.34, depth * 0.3],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const c1 = new THREE.Mesh(collarGeo, mats.silver);
      c1.position.set(lx, 0.055 * legScaleY, lz);
      const c2 = new THREE.Mesh(collarGeo, mats.silver);
      c2.position.set(lx, 0.64 * legScaleY, lz);
      cg.add(leg, c1, c2);
    });

    const shelf = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonShape(hw - 0.16, depth - 0.16), 0.022, 0.006),
      mats.walnutTrim
    );
    shelf.position.y = 0.22;
    cg.add(shelf);

    // 严密落地接触阴影
    cg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.32,
      d: depth + 0.32,
      opacity: 0.45,
      y: 0.008,
    }));

    return { group: cg, surfaceY: height + 0.002 };
  }

  // 构建精雕「凝霜玻璃分馏瓶与高脚烧杯组」
  function createFrostedGlasswareSet(scale = 1.0) {
    const gg = new THREE.Group();

    // 1. 左侧冰晶分馏长颈瓶 + 曲颈冷凝管
    const flaskGroup = new THREE.Group();
    flaskGroup.position.set(-0.08, 0, -0.02);
    const flaskBody = new THREE.Mesh(flaskGeo, mats.frostedGlass);
    const flaskLiq = new THREE.Mesh(flaskLiqGeo, mats.chilledLiquid);
    const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.005, 6, 16)), mats.silver);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.y = 0.295;
    const stopper = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.034, 0)), mats.prismCrystal);
    stopper.scale.set(0.8, 1.35, 0.8);
    stopper.position.y = 0.365;

    // 优雅弯曲冷凝玻璃导管（TubeGeometry）
    const coilCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.025, 0.285, 0),
      new THREE.Vector3(0.11, 0.32, 0.02),
      new THREE.Vector3(0.17, 0.26, 0.04),
      new THREE.Vector3(0.19, 0.17, 0.04),
    ]);
    const coilTube = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(coilCurve, 18, 0.0085, 8, false)),
      mats.frostedGlass
    );
    flaskGroup.add(flaskBody, flaskLiq, neckRing, stopper, coilTube);
    gg.add(flaskGroup);

    // 2. 右侧高脚凝霜玻璃烧杯（承接冷凝液滴）
    const beakerGroup = new THREE.Group();
    beakerGroup.position.set(0.12, 0, 0.03);
    const beakerBody = new THREE.Mesh(beakerGeo, mats.frostedGlass);
    const beakerLiq = new THREE.Mesh(beakerLiqGeo, mats.chilledLiquid);
    const rimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.004, 6, 18)), mats.silver);
    rimRing.rotation.x = Math.PI * 0.5;
    rimRing.position.y = 0.272;
    beakerGroup.add(beakerBody, beakerLiq, rimRing);
    gg.add(beakerGroup);

    // 桌面微接触阴影
    gg.add(H.createContactShadowDecal(tracker, { w: 0.44, d: 0.28, opacity: 0.3, y: 0.003 }));

    if (scale !== 1.0) gg.scale.setScalar(scale);
    return gg;
  }

  // 构建精雕「六棱冰花折射台」（ExtrudeGeometry 六角倒角底座 + 银游标环 + 悬浮自转六角寒晶棱镜）
  function createHexRefractometerStage(scale = 1.0) {
    const rg = new THREE.Group();

    const hexShape = new THREE.Shape();
    const hexR = 0.145;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const hx = Math.cos(a) * hexR;
      const hy = Math.sin(a) * hexR;
      if (i === 0) hexShape.moveTo(hx, hy);
      else hexShape.lineTo(hx, hy);
    }
    hexShape.closePath();

    const baseGeo = buildExtrudedPlanGeo(hexShape, 0.032, 0.008);
    const baseMesh = new THREE.Mesh(baseGeo, mats.snowPorcelain);
    baseMesh.position.y = 0.044;
    rg.add(baseMesh);

    // 三枚调平黄铜足钉与银霜游标度盘环
    const footGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.018, 8));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const ft = new THREE.Mesh(footGeo, mats.brass);
      ft.position.set(Math.cos(a) * 0.11, 0.009, Math.sin(a) * 0.11);
      rg.add(ft);
    }

    const vernierRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.008, 8, 24)), mats.silver);
    vernierRing.rotation.x = Math.PI * 0.5;
    vernierRing.position.y = 0.06;
    const gimbalRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.007, 8, 28)), mats.brass);
    gimbalRing.position.y = 0.21;
    rg.add(vernierRing, gimbalRing);

    // 悬浮自转六角多面体折射棱镜
    const floatingCrystal = new THREE.Group();
    floatingCrystal.position.y = 0.21;
    const cShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 6));
    const cTipGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.055, 6));
    const cShaft = new THREE.Mesh(cShaftGeo, mats.prismCrystal);
    const cTop = new THREE.Mesh(cTipGeo, mats.prismCrystal);
    cTop.position.y = 0.0975;
    const cBot = new THREE.Mesh(cTipGeo, mats.prismCrystal);
    cBot.rotation.x = Math.PI;
    cBot.position.y = -0.0975;
    const cEdges = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(cShaftGeo)), mats.prismEdge);
    floatingCrystal.add(cShaft, cTop, cBot, cEdges);
    rg.add(floatingCrystal);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.21;
    halo.scale.set(0.46, 0.46, 1);
    rg.add(halo);

    rg.add(H.createContactShadowDecal(tracker, { w: 0.34, d: 0.34, opacity: 0.32, y: 0.003 }));

    if (scale !== 1.0) rg.scale.setScalar(scale);
    return { group: rg, floatingCrystal, gimbalRing, haloMat };
  }

  // 构建精雕「银质冰针卡尺」（置于深蓝天鹅绒托盘上）
  function createSilverIceCaliper(scale = 1.0) {
    const cg = new THREE.Group();

    const tray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.016, 0.14)), mats.velvetTray);
    tray.position.y = 0.008;
    const trayRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.335, 0.012, 0.155)), mats.silver);
    trayRim.position.y = 0.006;
    cg.add(trayRim, tray);

    // 游标主尺身 + 固定爪 + 滑动卡爪 + 双冰针探尖（ExtrudeGeometry 轮廓）
    const beamShape = new THREE.Shape();
    beamShape.moveTo(-0.13, -0.008);
    beamShape.lineTo(0.13, -0.008);
    beamShape.lineTo(0.13, 0.008);
    beamShape.lineTo(-0.10, 0.008);
    beamShape.lineTo(-0.115, 0.048);
    beamShape.lineTo(-0.13, 0.044);
    beamShape.closePath();
    const beamGeo = buildExtrudedPlanGeo(beamShape, 0.006, 0.0015);
    const beam = new THREE.Mesh(beamGeo, mats.silver);
    beam.position.set(0, 0.022, -0.012);
    cg.add(beam);

    // 滑动游标卡爪
    const jawShape = new THREE.Shape();
    jawShape.moveTo(-0.016, -0.012);
    jawShape.lineTo(0.016, -0.012);
    jawShape.lineTo(0.016, 0.012);
    jawShape.lineTo(0.002, 0.012);
    jawShape.lineTo(-0.006, 0.048);
    jawShape.lineTo(-0.016, 0.044);
    jawShape.closePath();
    const jawGeo = buildExtrudedPlanGeo(jawShape, 0.008, 0.0015);
    const jaw = new THREE.Mesh(jawGeo, mats.brass);
    jaw.position.set(-0.02, 0.023, -0.012);
    cg.add(jaw);

    // 并列两枚细银冰针
    const needleGeo = tracker.geo(new THREE.CylinderGeometry(0.0018, 0.0045, 0.18, 6));
    needleGeo.rotateZ(Math.PI * 0.5);
    [-0.036, -0.052].forEach((nz) => {
      const needle = new THREE.Mesh(needleGeo, mats.silver);
      needle.position.set(0.02, 0.021, nz);
      cg.add(needle);
    });

    if (scale !== 1.0) cg.scale.setScalar(scale);
    return cg;
  }

  // 构建「冬日冰莲花盆」（LatheGeometry 冰花青花雪瓷盆 + frostBloom 严格冬日白冰青配色）
  function createFrostBloomPlanter({ scale = 1.0, seed = 17, withIceDome = false } = {}) {
    const pg = new THREE.Group();
    const pot = new THREE.Mesh(planterGeo, mats.porcelainPot);
    pot.castShadow = true;
    pg.add(pot);

    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.262, 0.009, 8, 24)), mats.silver);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.36;
    pg.add(lipRing);

    const foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.62,
      height: 0.46,
      depth: 0.62,
      layers: isSoftware ? 5 : 7,
      color: 0xeef7ff,
      swayAmp: 0.02,
      withShadow: false,
      seed,
    });
    foliage.position.set(0, 0.32, 0);
    pg.add(foliage);

    // 细雕淡冰白北极铃兰花苞与霜叶点缀（严守雪瓷冰白配色，绝无亮粉）
    const bloomCrown = new THREE.Group();
    bloomCrown.position.set(0, 0.36, 0);
    const bellGeo = tracker.geo(new THREE.ConeGeometry(0.034, 0.072, 6));
    const leafGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.2, 5));
    const bellPts = [
      [0.0, 0.22, 0.0],
      [-0.1, 0.17, 0.07],
      [0.11, 0.18, 0.06],
      [-0.08, 0.15, -0.09],
      [0.09, 0.16, -0.08],
      [0.01, 0.13, 0.12],
    ];
    for (let i = 0; i < bellPts.length; i++) {
      const [bx, by, bz] = bellPts[i];
      const bell = new THREE.Mesh(bellGeo, mats.bellflowerPetal);
      bell.position.set(bx, by, bz);
      bell.rotation.set(Math.PI + 0.18, i * 1.1, (i % 2 === 0 ? 1 : -1) * 0.22);
      bloomCrown.add(bell);
    }
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2 + 0.25;
      const lf = new THREE.Mesh(leafGeo, mats.frostLeaf);
      lf.position.set(Math.cos(a) * 0.15, 0.08, Math.sin(a) * 0.15);
      lf.rotation.set(Math.sin(a) * 0.78, a, -Math.cos(a) * 0.78);
      lf.scale.set(1.0, 1.0, 0.35);
      bloomCrown.add(lf);
    }
    pg.add(bloomCrown);

    let domeMesh = null;
    if (withIceDome) {
      // 呼应原著「希尔维亚为北极铃兰覆上三小时薄冰膜」名场面
      const domeGeo = tracker.geo(
        new THREE.SphereGeometry(0.31, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54)
      );
      domeMesh = new THREE.Mesh(domeGeo, mats.iceDome);
      domeMesh.position.y = 0.34;
      const domeRim = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.308, 0.008, 6, 28)),
        mats.prismCrystal
      );
      domeRim.rotation.x = Math.PI * 0.5;
      domeRim.position.y = 0.35;
      pg.add(domeMesh, domeRim);
    }

    pg.add(H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.38, y: 0.006 }));

    if (scale !== 1.0) pg.scale.setScalar(scale);
    updaters.push((dt, elapsed, env) => {
      foliage.update(elapsed + seed * 0.3, env);
      bloomCrown.rotation.z = Math.sin(elapsed * 1.15 + seed) * 0.015;
    });
    return { group: pg, domeMesh };
  }

  // =========================================================================
  // 1. R5 英雄级前景东/西双研习边台（精准落于 hero & props 镜头黄金区，零挡步道）
  // =========================================================================

  // 1A. 东前英雄器物台：「凝霜玻璃棱镜仪与寒晶研习器皿台」 at (2.15, 0, 2.72)
  const glasswareBench = createPorcelainStudyConsole({ width: 1.96, depth: 0.68, height: 0.80 });
  glasswareBench.group.position.set(2.15, 0, 2.72);

  const heroGlassware = createFrostedGlasswareSet(1.18);
  heroGlassware.position.set(-0.56, glasswareBench.surfaceY, -0.02);
  glasswareBench.group.add(heroGlassware);

  const heroRefractometer = createHexRefractometerStage(1.24);
  heroRefractometer.group.position.set(0.02, glasswareBench.surfaceY, 0.02);
  glasswareBench.group.add(heroRefractometer.group);

  const heroCaliper = createSilverIceCaliper(1.1);
  heroCaliper.position.set(0.04, glasswareBench.surfaceY, -0.22);
  heroCaliper.rotation.y = 0.14;
  glasswareBench.group.add(heroCaliper);

  const heroStudyBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.5,
    seed: 8,
    withShadow: true,
  });
  heroStudyBooks.position.set(0.56, glasswareBench.surfaceY, 0.02);
  heroStudyBooks.rotation.y = -0.18;
  glasswareBench.group.add(heroStudyBooks);

  // 交互触发时的冰青折射光晕精灵
  const glasswarePulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const glasswarePulseSprite = new THREE.Sprite(glasswarePulseMat);
  glasswarePulseSprite.position.set(-0.18, glasswareBench.surfaceY + 0.34, 0.02);
  glasswarePulseSprite.scale.set(1.45, 1.15, 1);
  glasswareBench.group.add(glasswarePulseSprite);

  group.add(glasswareBench.group);
  updaters.push((dt, elapsed) => {
    heroStudyBooks.update(elapsed);
  });

  // 1B. 西前静谧茶叙与北极铃兰台：「雪瓷暖茶与北极铃兰冰膜台」 at (-2.45, 0, 2.72)
  const bellflowerBench = createPorcelainStudyConsole({ width: 1.92, depth: 0.68, height: 0.80 });
  bellflowerBench.group.position.set(-2.45, 0, 2.72);

  // 左侧：暖手雪瓷红茶与点心碟（H.createTeaServiceSet）
  const benchTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.58,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xd8e6f6,
    accentBlue: 0x1658eb,
  });
  benchTeaSet.position.set(-0.46, bellflowerBench.surfaceY, 0.02);
  bellflowerBench.group.add(benchTeaSet);

  // 中右：覆极薄冰膜的北极铃兰花盆（直接呼应原著冰系教室照顾北极铃兰桥段）
  const heroBellflower = createFrostBloomPlanter({ scale: 0.82, seed: 42, withIceDome: true });
  heroBellflower.group.position.set(0.32, bellflowerBench.surfaceY, -0.04);
  bellflowerBench.group.add(heroBellflower.group);

  // 花盆旁压着的艾诺极简霜晶批注笺与小银镇纸
  const ainoSlipMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.26, 0.2)),
    mats.ainoSlip
  );
  ainoSlipMesh.rotation.set(-Math.PI * 0.5, 0, 0.22);
  ainoSlipMesh.position.set(0.72, bellflowerBench.surfaceY + 0.004, 0.1);
  const slipWeight = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.032, 0)),
    mats.prismCrystal
  );
  slipWeight.position.set(0.78, bellflowerBench.surfaceY + 0.028, 0.04);
  bellflowerBench.group.add(ainoSlipMesh, slipWeight);

  const bellPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bellPulseSprite = new THREE.Sprite(bellPulseMat);
  bellPulseSprite.position.set(0.32, bellflowerBench.surfaceY + 0.44, -0.02);
  bellPulseSprite.scale.set(1.25, 1.15, 1);
  bellflowerBench.group.add(bellPulseSprite);

  group.add(bellflowerBench.group);
  updaters.push((dt, elapsed) => {
    benchTeaSet.update(elapsed);
  });

  // =========================================================================
  // 2. 艾诺讲台（x = -3.8, z = -3.2）寒晶教鞭银托座与雪瓷霜砚
  // =========================================================================
  const pointerStand = new THREE.Group();
  pointerStand.position.set(-3.8, 1.326, -3.52);
  pointerStand.rotation.x = 0.18;

  const cradleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.036, 0),
    new THREE.Vector2(0.028, 0.025),
    new THREE.Vector2(0.016, 0.068),
    new THREE.Vector2(0.026, 0.095),
    new THREE.Vector2(0.008, 0.115),
  ], 10));
  [-0.24, 0.24].forEach((cx) => {
    const cr = new THREE.Mesh(cradleGeo, mats.silver);
    cr.position.set(cx, 0, 0);
    pointerStand.add(cr);
  });

  // 寒晶教鞭本体（六棱冰晶细杆 + 冰银握柄 + 尖锥冰晶头）
  const pointerShaft = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.01, 0.015, 0.74, 6)),
    mats.prismCrystal
  );
  pointerShaft.rotation.z = Math.PI * 0.5;
  pointerShaft.position.set(0, 0.118, 0);
  const pointerGrip = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.018, 0.016, 0.14, 8)),
    mats.silver
  );
  pointerGrip.rotation.z = Math.PI * 0.5;
  pointerGrip.position.set(-0.32, 0.118, 0);
  const pointerTip = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.012, 0.09, 6)),
    mats.prismCrystal
  );
  pointerTip.rotation.z = -Math.PI * 0.5;
  pointerTip.position.set(0.415, 0.118, 0);
  pointerStand.add(pointerShaft, pointerGrip, pointerTip);
  group.add(pointerStand);

  // =========================================================================
  // 3. 八座雪瓷研习台全员精修（雪瓷嵌入书垫 + 罗马席号铜牌 + 差异化讲义/器皿/暖茶）
  // =========================================================================
  const blotterGeo = tracker.geo(new THREE.BoxGeometry(1.38, 0.008, 0.68));
  const blotterRimGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.005, 0.72));
  const plaqueBackGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.08, 0.016));
  const plaqueFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.145, 0.068));

  const miniTeaSets = [];
  const deskBookstacks = [];

  SEAT_SPECS.forEach((seat, idx) => {
    const dg = new THREE.Group();
    dg.position.set(seat.x, 0, seat.z);
    const ty = 0.844;

    // 雪瓷抛光研习书垫与银线压框（赋予八张胡桃木课桌雪瓷研习台质感）
    const blotterRim = new THREE.Mesh(blotterRimGeo, mats.silver);
    blotterRim.position.set(0, ty - 0.001, 0);
    const blotter = new THREE.Mesh(blotterGeo, mats.snowPorcelain);
    blotter.position.set(0, ty + 0.002, 0);
    blotter.receiveShadow = true;
    dg.add(blotterRim, blotter);

    // 书桌前檐罗马席号牌（I .. VIII）
    const plBack = new THREE.Mesh(plaqueBackGeo, mats.silver);
    plBack.position.set(0.56, 0.76, 0.432);
    const plFace = new THREE.Mesh(
      plaqueFaceGeo,
      tracker.mat(new THREE.MeshStandardMaterial({
        map: makeSeatPlaqueTex(seat.roman),
        roughness: 0.35,
        metalness: 0.25,
      }))
    );
    plFace.position.set(0.56, 0.76, 0.442);
    dg.add(plBack, plFace);

    const topY = ty + 0.007;

    if (seat.kind === 'sylvia') {
      // 第一席（希尔维亚）：右侧加设雪瓷暖手红茶杯碟与袖珍凝霜试瓶
      const tea = H.createTeaServiceSet(tracker, {
        scale: 0.34,
        includeStand: false,
        cups: 1,
        laceDoily: true,
        withSteam: true,
        porcelainColor: 0xf7fbff,
        goldColor: 0xd8e6f6,
        accentBlue: 0x1658eb,
      });
      tea.position.set(0.48, topY, 0.16);
      dg.add(tea);
      miniTeaSets.push(tea);
    } else if (seat.kind === 'beaker_books') {
      const bs = H.createDetailedBookstack(tracker, {
        count: 3,
        openBook: false,
        bookmark: false,
        leaning: 0,
        scale: 0.4,
        seed: 12,
        withShadow: true,
      });
      bs.position.set(-0.52, topY, -0.14);
      dg.add(bs);
      deskBookstacks.push(bs);

      const bk = new THREE.Mesh(beakerGeo, mats.frostedGlass);
      bk.scale.setScalar(0.68);
      bk.position.set(0.54, topY, 0.14);
      dg.add(bk);
    } else if (seat.kind === 'lens_openbook') {
      const bs = H.createDetailedBookstack(tracker, {
        count: 2,
        openBook: true,
        openLayout: 'top',
        bookmark: true,
        leaning: 0,
        scale: 0.38,
        seed: 21,
        withShadow: true,
      });
      bs.position.set(-0.5, topY, -0.12);
      dg.add(bs);
      deskBookstacks.push(bs);

      const fl = new THREE.Mesh(flaskGeo, mats.frostedGlass);
      fl.scale.setScalar(0.62);
      fl.position.set(0.56, topY, 0.12);
      dg.add(fl);
    } else if (seat.kind === 'caliper_books') {
      const bs = H.createDetailedBookstack(tracker, {
        count: 3,
        openBook: false,
        bookmark: false,
        leaning: 0,
        scale: 0.42,
        seed: 34,
        withShadow: true,
      });
      bs.position.set(-0.52, topY, -0.1);
      dg.add(bs);
      deskBookstacks.push(bs);

      const cal = createSilverIceCaliper(0.76);
      cal.position.set(0.08, topY, 0.22);
      cal.rotation.y = -0.15;
      dg.add(cal);
    } else if (seat.kind === 'tea_flask') {
      const tea = H.createTeaServiceSet(tracker, {
        scale: 0.34,
        includeStand: false,
        cups: 1,
        laceDoily: true,
        withSteam: true,
        porcelainColor: 0xf7fbff,
        goldColor: 0xd8e6f6,
        accentBlue: 0x1658eb,
      });
      tea.position.set(0.46, topY, -0.1);
      dg.add(tea);
      miniTeaSets.push(tea);

      const fl = new THREE.Mesh(flaskGeo, mats.frostedGlass);
      fl.scale.setScalar(0.58);
      fl.position.set(-0.56, topY, -0.16);
      dg.add(fl);
    } else if (seat.kind === 'openbook_beaker') {
      const bs = H.createDetailedBookstack(tracker, {
        count: 3,
        openBook: true,
        openLayout: 'top',
        bookmark: true,
        leaning: 0,
        scale: 0.38,
        seed: 45,
        withShadow: true,
      });
      bs.position.set(-0.52, topY, -0.14);
      dg.add(bs);
      deskBookstacks.push(bs);

      const bk = new THREE.Mesh(beakerGeo, mats.frostedGlass);
      bk.scale.setScalar(0.72);
      bk.position.set(0.54, topY, 0.14);
      dg.add(bk);
    } else if (seat.kind === 'books_caliper') {
      const bs = H.createDetailedBookstack(tracker, {
        count: 3,
        openBook: false,
        bookmark: false,
        leaning: 0,
        scale: 0.4,
        seed: 57,
        withShadow: true,
      });
      bs.position.set(-0.52, topY, -0.12);
      dg.add(bs);
      deskBookstacks.push(bs);

      const cal = createSilverIceCaliper(0.72);
      cal.position.set(0.05, topY, 0.22);
      cal.rotation.y = 0.2;
      dg.add(cal);
    } else {
      // 第八席（x = 7.2, z = -7.4）：整套袖珍凝霜分馏器、冰系讲义与雪瓷红茶
      const miniGlass = createFrostedGlasswareSet(0.68);
      miniGlass.position.set(0.48, topY, -0.1);
      dg.add(miniGlass);

      const bs = H.createDetailedBookstack(tracker, {
        count: 3,
        openBook: true,
        openLayout: 'top',
        bookmark: true,
        leaning: 0,
        scale: 0.38,
        seed: 68,
        withShadow: true,
      });
      bs.position.set(-0.5, topY, -0.12);
      dg.add(bs);
      deskBookstacks.push(bs);
    }

    group.add(dg);
  });

  // =========================================================================
  // 4. 4 幅描金冰峰与冰晶谱系画框（H.createOrnateFramePainting，withPointLight: false）
  //    精准落于后墙挂旗下方（y=4.70 以下）与腰线上方（y=2.35 以上）空墙段
  // =========================================================================
  const paintingSpecs = [
    { x: -5.0, y: 3.36, z: -11.42, w: 1.38, h: 1.48, subject: 'alpine', seed: 12 },
    { x: 5.0, y: 3.36, z: -11.42, w: 1.38, h: 1.48, subject: 'starry', seed: 24 },
    { x: -21.2, y: 3.36, z: -11.42, w: 1.46, h: 1.54, subject: 'estate', seed: 18 },
    { x: 21.2, y: 3.36, z: -11.42, w: 1.46, h: 1.54, subject: 'stilllife', seed: 31 },
  ];
  const wallPaintings = [];
  for (let i = 0; i < paintingSpecs.length; i++) {
    const ps = paintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: ps.w,
      height: ps.h,
      frameWidth: 0.11,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xdec484,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    group.add(p);
    wallPaintings.push(p);
  }

  // =========================================================================
  // 5. 4 盏银白冰焰立灯（H.createCarvedLanternPost）
  //    严格控光：仅中央左右 2 盏在非软渲染模式下启用 PointLight（总计 <= 2，isSoftware 为 0）
  // =========================================================================
  const lanternSpecs = [
    { x: -11.4, z: 2.52, height: 2.34, withLight: false },
    { x: -4.45, z: 2.52, height: 2.4, withLight: !isSoftware },
    { x: 4.45, z: 2.52, height: 2.4, withLight: !isSoftware },
    { x: 11.4, z: 2.52, height: 2.34, withLight: false },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: 'standing',
      color: 0xbae6fd,
      ironColor: 0x627796,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.9,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
  }

  // =========================================================================
  // 6. R6 次级微细节：窗隅与窗台冰莲花盆（frostBloom 严禁亮粉）+ 地面微雪与落页笔记
  // =========================================================================
  const cornerPlanterSpecs = [
    { x: -10.8, y: 0, z: -10.35, scale: 1.05, seed: 19 },
    { x: 10.8, y: 0, z: -10.35, scale: 1.05, seed: 29 },
    { x: -14.35, y: 0, z: -3.55, scale: 0.96, seed: 39 },
    { x: 14.35, y: 0, z: -2.45, scale: 0.96, seed: 49 },
    // 窗台上严丝合缝的袖珍冰莲（呼应窗台北极铃兰）
    { x: -9.5, y: 1.96, z: -11.02, scale: 0.56, seed: 61 },
  ];
  cornerPlanterSpecs.forEach((cp) => {
    const p = createFrostBloomPlanter({ scale: cp.scale, seed: cp.seed, withIceDome: false });
    p.group.position.set(cp.x, cp.y, cp.z);
    group.add(p.group);
  });

  // 地面微散晶莹雪粒（沿高窗墙脚与冷角落微缀，绝不铺满通道或长毯）
  const scatterClusters = [];
  const snowScatterSpecs = [
    { x: -15.5, z: -10.65, w: 2.6, d: 0.9, count: 14, scale: 0.24, seed: 101 },
    { x: -9.5, z: -10.65, w: 2.6, d: 0.9, count: 14, scale: 0.24, seed: 113 },
    { x: 9.5, z: -10.65, w: 2.6, d: 0.9, count: 14, scale: 0.24, seed: 127 },
    { x: 15.5, z: -10.65, w: 2.6, d: 0.9, count: 14, scale: 0.24, seed: 139 },
  ];
  for (let i = 0; i < snowScatterSpecs.length; i++) {
    const ss = snowScatterSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'snow',
      count: ss.count,
      width: ss.w,
      depth: ss.d,
      scale: ss.scale,
      color: 0xf2f9ff,
      y: 0.008,
      seed: ss.seed,
    });
    sc.position.set(ss.x, 0, ss.z);
    group.add(sc);
    scatterClusters.push(sc);
  }

  // 散落于器物台边、艾诺讲台旁与东翼课桌间的少许研习笔记落页（冰蓝封蜡）
  const paperScatterSpecs = [
    { x: 1.22, z: 2.04, w: 0.95, d: 0.65, count: 4, scale: 0.68, seed: 211 },
    { x: -4.55, z: -2.18, w: 1.15, d: 0.72, count: 4, scale: 0.68, seed: 223 },
    { x: 8.2, z: -5.85, w: 1.25, d: 1.1, count: 5, scale: 0.66, seed: 239 },
  ];
  for (let i = 0; i < paperScatterSpecs.length; i++) {
    const ps = paperScatterSpecs[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: ps.scale,
      color: 0x1d4ed8,
      y: 0.012,
      seed: ps.seed,
    });
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    scatterClusters.push(pc);
  }

  // =========================================================================
  // 7. R7 前景双器物台悬浮冰花微尘（H.createSunbeamDustMotes）
  // =========================================================================
  const localMotes = [];
  const moteDensity = isSoftware ? 0.65 : 1.0;
  [
    { x: 2.15, y: 1.75, z: 2.38, seed: 311 },
    { x: -2.45, y: 1.75, z: 2.38, seed: 337 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(30 * moteDensity),
      width: 2.4,
      height: 2.2,
      depth: 1.6,
      colors: [0xf8fcff, 0xbae6fd, 0x7dd3fc, 0xfff3cb],
      size: 18,
      opacity: 0.56,
      speed: 0.22,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    localMotes.push(dm);
  });

  // =========================================================================
  // 8. R8 新增 2 处原著感 [E] 微交互（带 H.createFloorMarker，间距 >= 1.8m）
  //    校核：既有交互点 (0,-1.1) (5.4,-1.1) (10.2,-1.6) (-5.2,-1.4) (-8.6,-1.2)
  //          既有出口 (-13.8,1.2) (-13.8,-1.4) (0,-2.0) (13.8,0.4)
  //    新增点① (2.15, 1.65) 与新增点② (-2.45, 1.65) 距全部既有坐标均 >= 3.49m，
  //    且距出生点 (0, 0.9) >= 2.28m，严格位于 walkBounds [-15..15, -2.4..2.6] 内！
  // =========================================================================
  const state = {
    glasswareIdx: 0,
    glasswarePulse: 0,
    bellflowerIdx: 0,
    bellflowerPulse: 0,
    prismAngle: 0,
  };

  const interactDefs = [
    {
      id: 'frost_glassware_bench',
      label: '检视雪瓷研习台与凝霜器皿',
      prompt: '按 [E] 检视凝霜玻璃棱镜仪与研习器皿',
      x: 2.15,
      z: 1.65,
      radius: 1.45,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = GLASSWARE_NOTES[state.glasswareIdx % GLASSWARE_NOTES.length];
        state.glasswareIdx++;
        state.glasswarePulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: 2.15, y: 1.35, z: 2.58 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'arctic_bellflower_notes',
      label: '细读北极铃兰旁的霜晶批注',
      prompt: '按 [E] 端详北极铃兰冰膜与艾诺批注',
      x: -2.45,
      z: 1.65,
      radius: 1.45,
      markerColor: 0xbae6fd,
      onInteract(api) {
        const msg = BELLFLOWER_NOTES[state.bellflowerIdx % BELLFLOWER_NOTES.length];
        state.bellflowerIdx++;
        state.bellflowerPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.0, x: -2.45, y: 1.35, z: 2.58 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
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
  // 9. 零 GC 实时帧更新
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.7,
    duskFactor: 0.28,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.16,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;
    const nightF = e.nightFactor || 0;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.28);
    indoorEnv.nightFactor = nightF;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength || 0.16;

    // 寒晶折射台六角棱镜悬浮自转 + 交互加速脉动
    const prismSpin = 0.52 + state.glasswarePulse * 3.2;
    state.prismAngle += prismSpin * safeDt;
    heroRefractometer.floatingCrystal.rotation.y = state.prismAngle;
    heroRefractometer.floatingCrystal.position.y =
      0.21 + Math.sin(elapsed * 2.15) * (0.012 + state.glasswarePulse * 0.012);
    heroRefractometer.gimbalRing.rotation.y = -state.prismAngle * 0.45;
    heroRefractometer.gimbalRing.rotation.z = Math.sin(elapsed * 0.85) * 0.22;
    heroRefractometer.haloMat.opacity =
      Math.min(0.82, 0.26 + nightF * 0.18 + state.glasswarePulse * 0.44 + Math.sin(elapsed * 2.6) * 0.04);

    if (state.glasswarePulse > 0.001) {
      state.glasswarePulse = Math.max(0, state.glasswarePulse - safeDt * 0.45);
      const p = Math.sin(state.glasswarePulse * Math.PI);
      glasswarePulseMat.opacity = p * 0.46;
      const sc = 1.2 + (1.0 - state.glasswarePulse) * 0.42;
      glasswarePulseSprite.scale.set(sc, sc * 0.82, 1);
      mats.chilledLiquid.emissiveIntensity = 0.62 + p * 0.85;
    } else if (glasswarePulseMat.opacity > 0) {
      glasswarePulseMat.opacity = 0;
      mats.chilledLiquid.emissiveIntensity = 0.62;
    }

    // 北极铃兰薄冰膜与批注笺微光脉动
    if (state.bellflowerPulse > 0.001) {
      state.bellflowerPulse = Math.max(0, state.bellflowerPulse - safeDt * 0.45);
      const p = Math.sin(state.bellflowerPulse * Math.PI);
      bellPulseMat.opacity = p * 0.44;
      mats.iceDome.emissiveIntensity = 0.22 + p * 0.85;
      mats.iceDome.opacity = 0.28 + p * 0.18;
      mats.ainoSlip.emissiveIntensity = 0.05 + p * 0.55;
    } else if (bellPulseMat.opacity > 0) {
      bellPulseMat.opacity = 0;
      mats.iceDome.emissiveIntensity = 0.22;
      mats.iceDome.opacity = 0.28;
      mats.ainoSlip.emissiveIntensity = 0.05;
    }

    for (let i = 0; i < wallPaintings.length; i++) {
      wallPaintings[i].update(elapsed + i * 0.5, indoorEnv);
    }

    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.68, indoorEnv);
    }

    for (let i = 0; i < miniTeaSets.length; i++) {
      miniTeaSets[i].update(elapsed + i * 0.9);
    }

    for (let i = 0; i < deskBookstacks.length; i++) {
      deskBookstacks[i].update(elapsed + i * 0.7);
    }

    for (let i = 0; i < localMotes.length; i++) {
      localMotes[i].update(safeDt, elapsed, e);
    }

    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }

    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }

    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.95);
    }
  }

  function dispose() {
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
