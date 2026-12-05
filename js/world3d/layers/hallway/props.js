/**
 * js/world3d/layers/hallway/props.js
 * Step B 试点 · hallway（公爵府 · 祖先画廊长廊）细致物品景与贵族器物增强层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 enhanceProps(THREE, ctx, built)
 * - 只增不减，严禁遮挡 walkBounds 通道、11 处传送门及既有 5 处微交互
 * - 每件落地摆件下方均配置 H.createContactShadowDecal 接触阴影
 * - 全部几何体 / 材质 / 贴图由 H.createTracker() 托管并于 dispose() 彻底释放
 */

const GENEALOGY_NOTES = [
  '翻开家谱手稿：泛黄羊皮纸上以皇家蓝墨水抄录着维斯特利亚历代承袭——“希尔维亚”一行旁，父亲以细银笔悄悄添了句“愿此生安稳无忧”。',
  '指尖掠过冰晶铜书签与尚带余温的雪瓷银边红茶：茶壶里泡着后园晒干的薄荷白花茶。若能一直这样慢悠悠地喝着下午茶度日，那该有多好呀。',
  '细读家谱夹页里的泛黄批注：原来维斯特利亚的冰系魔力不只用于北境守疆，先祖们也常在盛夏悄悄用它冰镇红茶与甜点……这点倒是深得我心。',
];

const DUCHESS_NOTES = [
  '端详巴洛克描金画框中的初代冰系女爵：画中人银发如雪、眉目沉静，执凝霜权杖立于北境冰原之前——暖金画灯映照下，竟与镜中的自己有几分神似。',
  '俯身细读画架铜牌铭文：“与其炫耀毁城之威，不如以霜雪护佑庭院灯火。”——这位先祖女爵的心性，倒意外地和想过悠闲日子的我合拍呢。',
  '画廊暖光灯条微微亮起，油彩颜料间掺入的细碎冰晶云母泛起幽蓝柔辉，仿佛在静静回应维斯特利亚血脉中流淌的霜系魔力。',
];

const ARMILLARY_NOTES = [
  '轻拨黄铜黄道环：几道刻着北境星座的细环缓缓错位转动，中央冰晶核映出赫兰雪原冬季的星轨——那片父亲常年守望的冻土，离暖融融的公爵府其实很远，又很近。',
  '细看底座铭文，竟是二代公爵夫人赛琳娜留下的星象测仪。铜环咬合的轻响不疾不徐，让人莫名想起冬日午后壁炉旁慢悠悠走动的座钟。',
  '指尖刚触到冰凉的黄铜极轴，悬浮的霜核便泛起一圈澄澈浅蓝微光，仿佛感应到了维斯特利亚血脉里的魔力。要是哪天能借着这般顺手的星图，安安稳稳逛遍领地就好了。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'hallway_layer_props';

  const updaters = [];
  const restorers = [];

  function hideReversibly(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  // =========================================================================
  // 共享精工材质与程序化纹理（全部纳入 tracker 托管）
  // =========================================================================
  function makeBlueWhitePorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    // 雪瓷釉白底色与细微垂直光泽过渡
    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f8fbff');
    bg.addColorStop(0.45, '#eef5fc');
    bg.addColorStop(0.85, '#e2edf9');
    bg.addColorStop(1.0, '#d7e5f5');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 瓶口与瓶肩皇家蓝钴青纹带 + 银金边线
    g.fillStyle = '#1658eb';
    g.fillRect(0, 12, 256, 10);
    g.fillRect(0, 56, 256, 6);
    g.fillRect(0, 224, 256, 10);
    g.fillStyle = '#dbe6f5';
    g.fillRect(0, 23, 256, 3);
    g.fillRect(0, 220, 256, 3);

    // 瓶腹缠枝青花雪莲与冰晶藤蔓纹样
    g.strokeStyle = '#1e4fc2';
    g.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 140;
      // 八瓣冰莲
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.78)' : 'rgba(96,165,250,0.62)';
        g.beginPath();
        g.ellipse(0, -18, 4.5, 11, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 5, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // 卷草连接藤蔓
      g.beginPath();
      g.moveTo(cx + 22, cy - 10);
      g.quadraticCurveTo(cx + 32, cy - 30, cx + 42, cy - 8);
      g.quadraticCurveTo(cx + 32, cy + 28, cx + 22, cy + 12);
      g.stroke();
    }

    // 上下回字冰晶菱格花边
    g.strokeStyle = 'rgba(22,88,235,0.52)';
    g.lineWidth = 1.6;
    for (let x = 8; x < 256; x += 16) {
      g.beginPath();
      g.moveTo(x, 76);
      g.lineTo(x + 8, 86);
      g.lineTo(x, 96);
      g.lineTo(x - 8, 86);
      g.closePath();
      g.stroke();

      g.beginPath();
      g.moveTo(x, 194);
      g.lineTo(x + 8, 204);
      g.lineTo(x, 214);
      g.lineTo(x - 8, 204);
      g.closePath();
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeBrassPlaqueTex(title, subtitle) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 72;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 256, 72);
    bg.addColorStop(0, '#2a1f14');
    bg.addColorStop(0.5, '#3b2b1a');
    bg.addColorStop(1, '#231910');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 72);
    g.strokeStyle = '#e5c16b';
    g.lineWidth = 4;
    g.strokeRect(4, 4, 248, 64);
    g.lineWidth = 1.4;
    g.strokeRect(10, 10, 236, 52);
    g.fillStyle = '#fef3c7';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 21px "Microsoft YaHei", Georgia, serif';
    g.fillText(title, 128, subtitle ? 28 : 36);
    if (subtitle) {
      g.fillStyle = '#e5c16b';
      g.font = '12px Georgia, serif';
      g.fillText(subtitle, 128, 50);
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const darkWoodBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4e301f,
      map: darkWoodBase || null,
      roughness: 0.44,
      metalness: 0.08,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b2214,
      roughness: 0.38,
      metalness: 0.1,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fe,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3be67,
      roughness: 0.25,
      metalness: 0.88,
    })),
    silverRim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce7f5,
      roughness: 0.18,
      metalness: 0.92,
    })),
    velvetBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a3e8c,
      roughness: 0.84,
      metalness: 0.05,
    })),
    porcelainVase: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeBlueWhitePorcelainTex(),
      roughness: 0.13,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffcf7,
      emissive: new THREE.Color(0xf8fafc),
      emissiveIntensity: 0.08,
      roughness: 0.56,
      metalness: 0.02,
    })),
    roseCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfce7f3,
      roughness: 0.54,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbe0ee,
      roughness: 0.46,
      metalness: 0.16,
      side: THREE.DoubleSide,
    })),
    agedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc89f4c,
      roughness: 0.30,
      metalness: 0.86,
    })),
    crimsonCloth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7f1d28,
      roughness: 0.84,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    snowVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2556b8,
      roughness: 0.78,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })),
    parchment: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6ebd4,
      roughness: 0.82,
      metalness: 0.02,
    })),
    waxSeal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x991b2b,
      roughness: 0.36,
      metalness: 0.12,
    })),
    polishedSilver: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6eff9,
      roughness: 0.14,
      metalness: 0.94,
      clearcoat: 0.65,
      clearcoatRoughness: 0.12,
    })),
    armillaryCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9adfff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.72,
      roughness: 0.10,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.92,
    })),
  };

  function makeArmillaryDialTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const bg = g.createRadialGradient(128, 128, 36, 128, 128, 126);
    bg.addColorStop(0.0, '#102447');
    bg.addColorStop(0.68, '#1a3566');
    bg.addColorStop(0.86, '#43311a');
    bg.addColorStop(1.0, '#2a1e10');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    g.strokeStyle = '#e5c16b';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(128, 128, 118, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(128, 128, 96, 0, Math.PI * 2);
    g.stroke();

    // 24 等分方位刻度与十二星曜菱点
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = i % 2 === 0 ? 96 : 104;
      g.strokeStyle = i % 2 === 0 ? '#fef3c7' : '#d8b05c';
      g.lineWidth = i % 2 === 0 ? 2.2 : 1.2;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
      g.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116);
      g.stroke();
      if (i % 2 === 0) {
        g.fillStyle = '#bae6fd';
        g.beginPath();
        g.arc(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86, 3.2, 0, Math.PI * 2);
        g.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // =========================================================================
  // 精工子组件 1：青花雪瓷高脚花瓶 + 白玫瑰与银叶簇（H.createLayeredFoliageCluster）
  // =========================================================================
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.082, 0.024),
    new THREE.Vector2(0.046, 0.055),
    new THREE.Vector2(0.044, 0.082),
    new THREE.Vector2(0.095, 0.145),
    new THREE.Vector2(0.118, 0.215),
    new THREE.Vector2(0.096, 0.285),
    new THREE.Vector2(0.056, 0.332),
    new THREE.Vector2(0.068, 0.368),
    new THREE.Vector2(0.084, 0.388),
    new THREE.Vector2(0.072, 0.392),
    new THREE.Vector2(0.048, 0.352),
  ];
  const vaseGeo = tracker.geo(new THREE.LatheGeometry(vaseProfile, 24));
  const roseOuterGeo = tracker.geo(new THREE.DodecahedronGeometry(0.042, 0));
  const roseInnerGeo = tracker.geo(new THREE.OctahedronGeometry(0.024, 0));
  const silverFrondGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.18, 5));

  function createPorcelainRoseVase({ scale = 1.0, seed = 11 } = {}) {
    const vg = new THREE.Group();

    const body = new THREE.Mesh(vaseGeo, mats.porcelainVase);
    body.castShadow = true;
    vg.add(body);

    // 瓶口与高脚鎏金/银边箍环
    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.081, 0.0055, 8, 22)), mats.gold);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.388;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.086, 0.006, 8, 22)), mats.silverRim);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.012;
    vg.add(lipRing, footRing);

    // 瓶底接触阴影（落于桌面，杜绝悬浮感）
    const baseShadow = H.createContactShadowDecal(tracker, {
      w: 0.24,
      d: 0.24,
      opacity: 0.34,
      y: 0.004,
    });
    vg.add(baseShadow);

    // 瓶口插花：H.createLayeredFoliageCluster（flowerbed）银叶冰花基底
    const bouquet = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.46,
      height: 0.38,
      depth: 0.46,
      layers: 6,
      color: 0xeaf4ff,
      swayAmp: 0.018,
      withShadow: false,
      seed,
    });
    bouquet.position.set(0, 0.34, 0);
    vg.add(bouquet);

    // 精雕白玫瑰花苞与舒展银叶簇（在近景 props 镜头下轮廓清晰优雅）
    const roseCrown = new THREE.Group();
    roseCrown.position.set(0, 0.39, 0);
    const roseCoords = [
      [0.0, 0.16, 0.0, 1.12],
      [-0.10, 0.11, 0.07, 0.96],
      [0.11, 0.12, 0.06, 0.98],
      [-0.08, 0.09, -0.09, 0.92],
      [0.09, 0.10, -0.08, 0.90],
      [0.0, 0.07, 0.13, 0.86],
      [0.02, 0.13, -0.11, 0.88],
    ];
    for (let i = 0; i < roseCoords.length; i++) {
      const [rx, ry, rz, rs] = roseCoords[i];
      const rMesh = new THREE.Mesh(roseOuterGeo, mats.whiteRose);
      rMesh.position.set(rx, ry, rz);
      rMesh.scale.set(rs, rs * 0.84, rs);
      rMesh.rotation.set(i * 0.5, i * 1.1, i * 0.3);
      const core = new THREE.Mesh(roseInnerGeo, mats.roseCore);
      core.position.set(rx, ry + 0.014, rz);
      core.scale.setScalar(rs);
      roseCrown.add(rMesh, core);
    }
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2 + 0.3;
      const leaf = new THREE.Mesh(silverFrondGeo, mats.silverLeaf);
      leaf.position.set(Math.cos(ang) * 0.14, 0.06, Math.sin(ang) * 0.14);
      leaf.rotation.set(Math.sin(ang) * 0.85, ang, -Math.cos(ang) * 0.85);
      leaf.scale.set(1.0, 1.0, 0.35);
      roseCrown.add(leaf);
    }
    vg.add(roseCrown);

    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      bouquet.sway(elapsed, 0.35);
      roseCrown.rotation.z = Math.sin(elapsed * 1.25 + seed) * 0.016;
    });
    return vg;
  }

  // =========================================================================
  // 精工子组件 2：胡桃木雕花边几（支持靠墙半圆 demilune 与走廊双弧 salon 两种造型）
  // =========================================================================
  const legProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.045),
    new THREE.Vector2(0.028, 0.085),
    new THREE.Vector2(0.034, 0.22),
    new THREE.Vector2(0.046, 0.26),
    new THREE.Vector2(0.032, 0.31),
    new THREE.Vector2(0.038, 0.56),
    new THREE.Vector2(0.052, 0.64),
    new THREE.Vector2(0.042, 0.72),
    new THREE.Vector2(0.046, 0.76),
  ];
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(legProfile, 12));
  const brassCollarGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.007, 6, 14));
  brassCollarGeo.rotateX(Math.PI * 0.5);
  const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.022, 8));
  rosetteGeo.rotateX(Math.PI * 0.5);

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.016) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 24,
    }));
    // rotateX(+PI/2) 将 2D +Y 映射为 +Z，将挤出深度映射为 -Y，顶面精确位于 y = +bevel
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  function createCarvedWalnutConsole({
    mode = 'demilune', // 'demilune'（平背靠墙半圆边几） | 'salon'（双弧对称画廊茶几边台）
    width = 1.62,
    depth = 0.68,
    height = 0.84,
  } = {}) {
    const cg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.015;
    const topThick = 0.045;
    const apronH = 0.115;

    function makeContour(wHalf, dVal) {
      const sh = new THREE.Shape();
      if (mode === 'demilune') {
        sh.moveTo(-wHalf, 0);
        sh.lineTo(wHalf, 0);
        sh.absellipse(0, 0, wHalf, dVal, 0, Math.PI, false, 0);
        sh.closePath();
      } else {
        // 贵族双圆端弧形画廊台面（前后皆为优雅弧边，任意视角无平背穿帮）
        const r = dVal * 0.5;
        const straight = Math.max(0.05, wHalf - r);
        sh.moveTo(-straight, -r);
        sh.lineTo(straight, -r);
        sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
        sh.lineTo(-straight, r);
        sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
        sh.closePath();
      }
      return sh;
    }

    // 1. 倒角胡桃木桌面边框 + 嵌入式抛光雪瓷大理石台面
    const topGeo = buildExtrudedPlanGeo(makeContour(hw, depth), topThick, bevel);
    const topMesh = new THREE.Mesh(topGeo, mats.walnut);
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    cg.add(topMesh);

    const inlayGeo = buildExtrudedPlanGeo(
      makeContour(hw - 0.055, depth - 0.055),
      0.012,
      0.004
    );
    const inlayMesh = new THREE.Mesh(inlayGeo, mats.snowMarble);
    inlayMesh.position.y = height - 0.002;
    inlayMesh.receiveShadow = true;
    cg.add(inlayMesh);

    // 2. 雕花胡桃木裙边与鎏金玫瑰纹浮雕饰钉
    const apronGeo = buildExtrudedPlanGeo(
      makeContour(hw - 0.06, depth - 0.06),
      apronH,
      0.008
    );
    const apronMesh = new THREE.Mesh(apronGeo, mats.walnutTrim);
    apronMesh.position.y = height - topThick - bevel - 0.006;
    cg.add(apronMesh);

    const apronMidY = height - topThick - bevel - apronH * 0.56;
    if (mode === 'demilune') {
      const rosetteAngles = [0.22, 0.36, 0.5, 0.64, 0.78];
      const rxRad = hw - 0.048;
      const rzRad = depth - 0.048;
      for (let i = 0; i < rosetteAngles.length; i++) {
        const a = rosetteAngles[i] * Math.PI;
        const rx = Math.cos(a) * rxRad;
        const rz = Math.sin(a) * rzRad;
        const ros = new THREE.Mesh(rosetteGeo, mats.gold);
        ros.position.set(rx, apronMidY, rz);
        ros.rotation.y = Math.atan2(Math.cos(a) / rxRad, Math.sin(a) / rzRad);
        cg.add(ros);
      }
    } else {
      const rHalf = depth * 0.5 - 0.018;
      [-1, 1].forEach((side) => {
        [-0.48, 0, 0.48].forEach((ox) => {
          const ros = new THREE.Mesh(rosetteGeo, mats.gold);
          ros.position.set(ox, apronMidY, side * rHalf);
          cg.add(ros);
        });
      });
    }

    // 3. 车削胡桃木桌腿 + 黄铜套环 + 底层弧形联撑搁板
    const legTopY = height - topThick - bevel - 0.02;
    const legScaleY = legTopY / 0.76;
    const legCoords = mode === 'demilune'
      ? [
          [-hw + 0.14, 0.10],
          [hw - 0.14, 0.10],
          [-hw * 0.52, depth * 0.76],
          [hw * 0.52, depth * 0.76],
        ]
      : [
          [-hw + 0.34, -depth * 0.32],
          [hw - 0.34, -depth * 0.32],
          [-hw + 0.34, depth * 0.32],
          [hw - 0.34, depth * 0.32],
        ];
    for (let i = 0; i < legCoords.length; i++) {
      const [lx, lz] = legCoords[i];
      const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const footCollar = new THREE.Mesh(brassCollarGeo, mats.gold);
      footCollar.position.set(lx, 0.055 * legScaleY, lz);
      const topCollar = new THREE.Mesh(brassCollarGeo, mats.gold);
      topCollar.position.set(lx, 0.64 * legScaleY, lz);
      cg.add(leg, footCollar, topCollar);
    }

    const shelfGeo = buildExtrudedPlanGeo(
      makeContour(hw - 0.16, depth - 0.16),
      0.024,
      0.006
    );
    const shelfMesh = new THREE.Mesh(shelfGeo, mats.walnutTrim);
    shelfMesh.position.y = 0.22;
    cg.add(shelfMesh);

    // 4. 落地接触阴影（严格防止家具悬浮）
    const sh = H.createContactShadowDecal(tracker, {
      w: width + 0.32,
      d: depth + 0.32,
      opacity: 0.46,
      y: 0.008,
    });
    sh.position.z = mode === 'demilune' ? depth * 0.46 : 0;
    cg.add(sh);

    return { group: cg, surfaceY: height + 0.002 };
  }

  // =========================================================================
  // 1. 6 幅错落有致的巴洛克描金框油画（H.createOrnateFramePainting，自带暖光灯条）
  //    ① 中央东翼地面雕花胡桃木画架：英雄级「初代冰系女爵油画」
  //    ②–⑤ 高窗层 4 处无窗无旗空白石墙段：北境雪峰 / 星夜霜穹 / 领地古堡 / 海岸晴帆
  //    ⑥ 东翼走廊空白墙段：雪瓷白玫瑰静物油画
  // =========================================================================

  // ① 英雄级地面胡桃木雕花画架 + 「初代冰系女爵油画」（位于 4.45, 0, -2.55，不挡任何门与通道）
  const duchessEasel = new THREE.Group();
  duchessEasel.position.set(4.45, 0, -2.55);
  duchessEasel.rotation.y = -0.26;

  // 画架接触阴影
  duchessEasel.add(H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 1.38,
    opacity: 0.45,
    y: 0.008,
  }));

  // 画架前倾双立柱、后撑腿、下横梁与雕花托盘
  const easelFrame = new THREE.Group();
  easelFrame.rotation.x = -0.11;
  [-0.42, 0.42].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.062, 2.48, 0.068)), mats.walnut);
    leg.position.set(lx * 0.72, 1.24, 0);
    leg.rotation.z = lx > 0 ? 0.14 : -0.14;
    leg.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.04, 0.08, 8)), mats.gold);
    cap.position.set(lx * 1.05, 0.04, 0.01);
    easelFrame.add(leg, cap);
  });
  const lowerBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.06, 0.055)), mats.walnutTrim);
  lowerBar.position.set(0, 0.42, 0);
  const topCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.1, 0.075)), mats.walnutTrim);
  topCrown.position.set(0, 2.52, 0);
  const crownFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), mats.gold);
  crownFinial.scale.set(0.85, 1.4, 0.85);
  crownFinial.position.set(0, 2.66, 0);

  // 托画雕花横架与鎏金端头、铜牌
  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.075, 0.18)), mats.walnut);
  ledge.position.set(0, 0.96, 0.075);
  const ledgePad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.018, 0.12)), mats.velvetBlue);
  ledgePad.position.set(0, 1.005, 0.075);
  [-0.68, 0.68].forEach((fx) => {
    const fin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 10, 10)), mats.gold);
    fin.position.set(fx, 0.96, 0.075);
    easelFrame.add(fin);
  });
  const plaqueBacking = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.18, 0.025)), mats.gold);
  plaqueBacking.position.set(0, 0.84, 0.088);
  const easelPlaque = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.56, 0.15)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: makeBrassPlaqueTex('初代冰系女爵', 'First Frost Duchess'),
      roughness: 0.34,
      metalness: 0.3,
    }))
  );
  easelPlaque.position.set(0, 0.84, 0.103);
  easelFrame.add(lowerBar, topCrown, crownFinial, ledge, ledgePad, plaqueBacking, easelPlaque);

  // 后撑稳固斜腿与联杆
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.058, 2.38, 0.062)), mats.walnut);
  backLeg.position.set(0, 1.15, -0.34);
  backLeg.rotation.x = 0.28;
  const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.045, 0.56)), mats.walnutTrim);
  brace.position.set(0, 0.52, -0.26);
  duchessEasel.add(backLeg, brace);

  // 英雄级巴洛克描金油画（H.createOrnateFramePainting）
  const heroPortrait = H.createOrnateFramePainting(tracker, {
    width: 1.24,
    height: 1.54,
    frameWidth: 0.11,
    subject: 'portrait',
    seed: 7,
    frameColor: 0xe3be67,
    withLightBar: true,
    withPointLight: !isSoftware,
  });
  heroPortrait.position.set(0, 1.79, 0.06);
  easelFrame.add(heroPortrait);

  // 端详交互触发时的霜金柔光叠层
  const duchessAuraMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const duchessAura = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.55, 1.85)), duchessAuraMat);
  duchessAura.position.set(0, 1.79, 0.168);
  easelFrame.add(duchessAura);

  duchessEasel.add(easelFrame);
  group.add(duchessEasel);

  // ②–⑥ 5 幅墙面巴洛克描金框领地风物与静物油画（严格落于无门/无窗/无旗空墙段）
  const wallPaintingSpecs = [
    { x: -12.12, y: 6.55, z: -3.36, w: 1.32, h: 1.10, subject: 'estate', seed: 5 },
    { x: -5.08, y: 6.55, z: -3.36, w: 1.32, h: 1.10, subject: 'alpine', seed: 2 },
    { x: 4.92, y: 6.55, z: -3.36, w: 1.32, h: 1.10, subject: 'starry', seed: 3 },
    { x: 7.88, y: 6.55, z: -3.36, w: 1.32, h: 1.10, subject: 'seascape', seed: 4 },
    { x: 24.25, y: 3.12, z: -3.35, w: 1.46, h: 1.72, subject: 'stilllife', seed: 6 },
  ];
  const wallPaintings = [heroPortrait];
  for (let i = 0; i < wallPaintingSpecs.length; i++) {
    const wp = wallPaintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: wp.w,
      height: wp.h,
      frameWidth: 0.11,
      subject: wp.subject,
      seed: wp.seed,
      frameColor: 0xdcb45c,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(wp.x, wp.y, wp.z);
    group.add(p);
    wallPaintings.push(p);
  }

  // =========================================================================
  // 2. 胡桃木雕花边几陈设组（中央英雄茶叙家谱边几 + 东西两翼靠墙半圆胡桃木边几）
  //    陈设：雪瓷银边茶具组 + 公爵家谱典籍与翻开手稿 + 青花雪瓷高脚白玫瑰银叶花瓶
  // =========================================================================

  // 2A. 中央画廊英雄级雕花胡桃木边几（位于 1.65, 0, 2.52，hero/props 镜头黄金构图位）
  const heroConsole = createCarvedWalnutConsole({
    mode: 'salon',
    width: 2.04,
    depth: 0.80,
    height: 0.82,
  });
  heroConsole.group.position.set(1.65, 0, 2.52);

  // 左侧：雪瓷银边下午茶具组（H.createTeaServiceSet）
  const heroTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.68,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xd8e4f4, // 典雅冷银白金镶边
    accentBlue: 0x1658eb,
  });
  heroTeaSet.position.set(-0.52, heroConsole.surfaceY, 0.02);
  heroConsole.group.add(heroTeaSet);

  // 中央：公爵家谱典籍与翻开的谱系手稿（H.createDetailedBookstack）
  const heroBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 3,
    withShadow: true,
  });
  heroBooks.position.set(0.08, heroConsole.surfaceY, 0.03);
  heroConsole.group.add(heroBooks);

  // 右侧：青花/雪瓷高脚花瓶插白玫瑰与银叶簇
  const heroVase = createPorcelainRoseVase({ scale: 0.96, seed: 11 });
  heroVase.position.set(0.74, heroConsole.surfaceY, -0.04);
  heroConsole.group.add(heroVase);

  // 翻阅家谱互动时的暖金书页光晕
  const manuscriptGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const manuscriptGlow = new THREE.Sprite(manuscriptGlowMat);
  manuscriptGlow.position.set(0.26, heroConsole.surfaceY + 0.34, 0.06);
  manuscriptGlow.scale.set(1.35, 1.15, 1);
  heroConsole.group.add(manuscriptGlow);

  group.add(heroConsole.group);
  updaters.push((dt, elapsed) => {
    heroTeaSet.update(elapsed);
    heroBooks.update(elapsed);
  });

  // 2B. 东翼靠墙半圆胡桃木雕花边几（位于 24.25, 0, -3.35，平背严丝合缝贴靠雪瓷护墙板）
  const eastDemilune = createCarvedWalnutConsole({
    mode: 'demilune',
    width: 1.72,
    depth: 0.72,
    height: 0.84,
  });
  eastDemilune.group.position.set(24.25, 0, -3.35);

  const eastTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.56,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xd8e4f4,
    accentBlue: 0x1658eb,
  });
  eastTeaSet.position.set(-0.34, eastDemilune.surfaceY, 0.28);
  eastDemilune.group.add(eastTeaSet);

  const eastBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.58,
    seed: 9,
    withShadow: true,
  });
  eastBooks.position.set(0.14, eastDemilune.surfaceY, 0.32);
  eastDemilune.group.add(eastBooks);

  const eastVase = createPorcelainRoseVase({ scale: 0.90, seed: 23 });
  eastVase.position.set(0.48, eastDemilune.surfaceY, 0.24);
  eastDemilune.group.add(eastVase);

  group.add(eastDemilune.group);
  updaters.push((dt, elapsed) => {
    eastTeaSet.update(elapsed);
    eastBooks.update(elapsed);
  });

  // 2C. 西翼靠墙半圆胡桃木雕花边几（位于 -16.22, 0, -3.35，紧贴家族冰莲徽章墙面正下方）
  const westDemilune = createCarvedWalnutConsole({
    mode: 'demilune',
    width: 0.98,
    depth: 0.52,
    height: 0.84,
  });
  westDemilune.group.position.set(-16.22, 0, -3.35);

  const westVase = createPorcelainRoseVase({ scale: 0.86, seed: 31 });
  westVase.position.set(-0.18, westDemilune.surfaceY, 0.21);
  westDemilune.group.add(westVase);

  const westBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.54,
    seed: 17,
    withShadow: true,
  });
  westBooks.position.set(0.18, westDemilune.surfaceY, 0.22);
  westDemilune.group.add(westBooks);

  group.add(westDemilune.group);

  // =========================================================================
  // 2D. R6 增补：既有 3 组胡桃木边几下层搁板（y=0.232）补齐精装典籍与银烛台托盘
  //     所有搁板摆件高度严格 <= 0.34m（裙边底 y=0.63），杜绝穿模与悬空
  // =========================================================================
  function createSilverCandlestickTray({ compact = false } = {}) {
    const tg = new THREE.Group();
    const rx = compact ? 0.18 : 0.25;
    const rz = compact ? 0.12 : 0.16;

    // 搁板接触阴影
    const sh = H.createContactShadowDecal(tracker, {
      w: rx * 2.35,
      d: rz * 2.35,
      opacity: 0.32,
      y: 0.004,
    });
    tg.add(sh);

    // 雕花椭圆抛光银托盘
    const trayGeo = tracker.geo(new THREE.CylinderGeometry(rx, rx * 0.9, 0.016, 20));
    trayGeo.scale(1.0, 1.0, rz / rx);
    const tray = new THREE.Mesh(trayGeo, mats.polishedSilver);
    tray.position.y = 0.009;
    const rimGeo = tracker.geo(new THREE.TorusGeometry(rx * 0.97, 0.009, 6, 24));
    rimGeo.rotateX(Math.PI * 0.5);
    rimGeo.scale(1.0, 1.0, rz / rx);
    const rim = new THREE.Mesh(rimGeo, mats.gold);
    rim.position.y = 0.018;
    tg.add(tray, rim);

    // 矮柄银质烛台（车削轮廓）+ 奶油白蜂蜡烛 + 灭烛剪
    const stickProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.048, 0.0),
      new THREE.Vector2(0.042, 0.016),
      new THREE.Vector2(0.016, 0.045),
      new THREE.Vector2(0.022, 0.095),
      new THREE.Vector2(0.014, 0.135),
      new THREE.Vector2(0.036, 0.162),
      new THREE.Vector2(0.028, 0.172),
    ];
    const stickGeo = tracker.geo(new THREE.LatheGeometry(stickProfile, 14));
    const waxGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.014, 0.10, 8));
    const stickXs = compact ? [0.0] : [-0.085, 0.065];
    for (let i = 0; i < stickXs.length; i++) {
      const sx = stickXs[i];
      const stick = new THREE.Mesh(stickGeo, mats.polishedSilver);
      stick.position.set(sx, 0.016, i === 0 ? -0.015 : 0.02);
      const wax = new THREE.Mesh(waxGeo, mats.parchment);
      wax.position.set(sx, 0.228, i === 0 ? -0.015 : 0.02);
      tg.add(stick, wax);
    }

    if (!compact) {
      // 小巧银质灭烛器与冰蓝釉糖罐
      const snuffer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.15, 6)), mats.gold);
      snuffer.rotation.z = Math.PI * 0.5;
      snuffer.rotation.y = 0.25;
      snuffer.position.set(0.02, 0.024, -0.065);
      const caddy = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 0.068, 12)), mats.porcelainVase);
      caddy.position.set(0.14, 0.052, -0.02);
      const caddyLid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), mats.polishedSilver);
      caddyLid.position.set(0.14, 0.086, -0.02);
      tg.add(snuffer, caddy, caddyLid);
    }
    return tg;
  }

  function createBoundTomeStack({ count = 3, scale = 1.0 } = {}) {
    const bg = new THREE.Group();
    const sh = H.createContactShadowDecal(tracker, {
      w: 0.44 * scale,
      d: 0.34 * scale,
      opacity: 0.34,
      y: 0.004,
    });
    bg.add(sh);

    const coverMats = [mats.velvetBlue, mats.crimsonCloth, mats.walnutTrim];
    let curY = 0.004;
    for (let i = 0; i < count; i++) {
      const w = (0.31 - i * 0.028) * scale;
      const d = (0.22 - i * 0.018) * scale;
      const h = (0.044 - i * 0.004) * scale;
      const rotY = (i % 2 === 0 ? 0.14 : -0.18) * (i + 0.5);
      const book = new THREE.Group();
      book.position.set((i - 1) * 0.012, curY + h * 0.5, (i % 2 === 0 ? 0.01 : -0.01));
      book.rotation.y = rotY;

      const cover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), coverMats[i % coverMats.length]);
      const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.94, h * 0.78, d * 0.92)), mats.parchment);
      pages.position.x = 0.006 * scale;
      const spineBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014 * scale, h * 1.02, d * 0.72)), mats.gold);
      spineBand.position.x = -w * 0.49;
      book.add(cover, pages, spineBand);
      bg.add(book);
      curY += h;
    }
    return bg;
  }

  // 中央英雄边几下层搁板（y=0.226）：左精装大典 + 右雕花银烛台托盘
  {
    const shelfTomes = createBoundTomeStack({ count: 3, scale: 1.08 });
    shelfTomes.position.set(-0.42, 0.226, 0.01);
    const shelfTray = createSilverCandlestickTray({ compact: false });
    shelfTray.position.set(0.36, 0.226, 0.0);
    heroConsole.group.add(shelfTomes, shelfTray);
  }
  // 东翼半圆边几下层搁板
  {
    const eastShelfTomes = createBoundTomeStack({ count: 3, scale: 0.92 });
    eastShelfTomes.position.set(-0.26, 0.226, 0.24);
    const eastShelfTray = createSilverCandlestickTray({ compact: true });
    eastShelfTray.position.set(0.24, 0.226, 0.24);
    eastDemilune.group.add(eastShelfTomes, eastShelfTray);
  }
  // 西翼半圆边几下层搁板
  {
    const westShelfTomes = createBoundTomeStack({ count: 2, scale: 0.78 });
    westShelfTomes.position.set(-0.08, 0.226, 0.18);
    const westCrystalWeight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), mats.armillaryCrystal);
    westCrystalWeight.position.set(0.18, 0.272, 0.19);
    westDemilune.group.add(westShelfTomes, westCrystalWeight);
  }

  // =========================================================================
  // 2E. R5 西翼英雄级招牌器物：维斯特利亚「北境霜星浑天仪」（x=-7.75, z=2.42）
  //     与东翼「初代冰系女爵油画画架」(4.45,-2.55) 形成东西双星呼应，零新增 PointLight！
  // =========================================================================
  const armillaryGroup = new THREE.Group();
  armillaryGroup.name = 'hallway_props_frost_armillary';
  armillaryGroup.position.set(-7.75, 0, 2.42);
  armillaryGroup.rotation.y = 0.28;
  group.add(armillaryGroup);

  // 落地双层接触阴影（彻底咬地）
  armillaryGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.38,
    d: 1.38,
    opacity: 0.48,
    y: 0.008,
    shape: 'rect',
  }));
  armillaryGroup.add(H.createContactShadowDecal(tracker, {
    w: 0.98,
    d: 0.98,
    opacity: 0.34,
    y: 0.011,
    shape: 'oval',
  }));

  // 八角斜角雪瓷大理石台座（ExtrudeGeometry）
  function makeOctagonShape(r) {
    const sh = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    sh.closePath();
    return sh;
  }
  const armPlinthLow = new THREE.Mesh(buildExtrudedPlanGeo(makeOctagonShape(0.46), 0.14, 0.018), mats.snowMarble);
  armPlinthLow.position.y = 0.16;
  armPlinthLow.castShadow = true;
  armPlinthLow.receiveShadow = true;
  const armPlinthMid = new THREE.Mesh(buildExtrudedPlanGeo(makeOctagonShape(0.36), 0.12, 0.014), mats.walnutTrim);
  armPlinthMid.position.y = 0.28;
  const armPlinthGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.016, 8, 24)), mats.gold);
  armPlinthGoldRing.rotation.x = Math.PI * 0.5;
  armPlinthGoldRing.position.y = 0.285;
  armillaryGroup.add(armPlinthLow, armPlinthMid, armPlinthGoldRing);

  // 4 枚精雕黄铜狮爪底脚
  const clawGeo = tracker.geo(new THREE.SphereGeometry(0.056, 8, 8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const claw = new THREE.Mesh(clawGeo, mats.agedBrass);
    claw.scale.set(1.15, 0.65, 1.15);
    claw.position.set(Math.cos(a) * 0.42, 0.036, Math.sin(a) * 0.42);
    armillaryGroup.add(claw);
  }

  // 台座南北双面黄铜铭牌（+Z 面向相机主视角，-Z 面向走廊中央）
  const armPlaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: makeBrassPlaqueTex('北境霜星浑天仪', 'Northern Frost Armillary'),
    roughness: 0.32,
    metalness: 0.34,
  }));
  const armPlaqueFrameGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.14, 0.022));
  const armPlaqueFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.42, 0.115));
  [-1, 1].forEach((side) => {
    const pFrame = new THREE.Mesh(armPlaqueFrameGeo, mats.gold);
    pFrame.position.set(0, 0.11, side * 0.44);
    const pFace = new THREE.Mesh(armPlaqueFaceGeo, armPlaqueMat);
    pFace.position.set(0, 0.11, side * 0.453);
    if (side < 0) pFace.rotation.y = Math.PI;
    armillaryGroup.add(pFrame, pFace);
  });

  // 车削雪瓷与鎏金宝瓶立柱（LatheGeometry）
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.05),
    new THREE.Vector2(0.14, 0.11),
    new THREE.Vector2(0.105, 0.20),
    new THREE.Vector2(0.165, 0.36),
    new THREE.Vector2(0.185, 0.46),
    new THREE.Vector2(0.135, 0.58),
    new THREE.Vector2(0.092, 0.68),
    new THREE.Vector2(0.148, 0.76),
    new THREE.Vector2(0.195, 0.80),
    new THREE.Vector2(0.16, 0.83),
    new THREE.Vector2(0.002, 0.84),
  ];
  const pedShaft = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 22)), mats.snowMarble);
  pedShaft.position.y = 0.29;
  pedShaft.castShadow = true;
  const pedWaistGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.186, 0.015, 8, 22)), mats.gold);
  pedWaistGold.rotation.x = Math.PI * 0.5;
  pedWaistGold.position.y = 0.75;
  const pedNeckGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.102, 0.014, 8, 20)), mats.gold);
  pedNeckGold.rotation.x = Math.PI * 0.5;
  pedNeckGold.position.y = 0.97;
  armillaryGroup.add(pedShaft, pedWaistGold, pedNeckGold);

  // 4 根弧形黄铜承托弯臂 + 水平星座刻盘（Horizon Ring）
  const armCenterY = 1.62;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.14, 1.11, sa * 0.14),
      new THREE.Vector3(ca * 0.36, 1.24, sa * 0.36),
      new THREE.Vector3(ca * 0.48, 1.44, sa * 0.48),
      new THREE.Vector3(ca * 0.50, armCenterY - 0.02, sa * 0.50),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.018, 8, false)), mats.agedBrass);
    armillaryGroup.add(armMesh);
  }

  // 水平黄铜赤道刻盘（带 Canvas2D 星座刻盘贴图，双面渲染杜绝低角度透明穿帮）
  const horizonDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: makeArmillaryDialTex(),
    roughness: 0.28,
    metalness: 0.62,
    side: THREE.DoubleSide,
  }));
  const horizonRingMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.42, 0.53, 36)), horizonDialMat);
  horizonRingMesh.rotation.x = -Math.PI * 0.5;
  horizonRingMesh.position.y = armCenterY;
  const horizonRimOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.53, 0.018, 8, 36)), mats.gold);
  horizonRimOuter.rotation.x = Math.PI * 0.5;
  horizonRimOuter.position.y = armCenterY;
  const horizonRimInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.012, 8, 32)), mats.agedBrass);
  horizonRimInner.rotation.x = Math.PI * 0.5;
  horizonRimInner.position.y = armCenterY;
  armillaryGroup.add(horizonRingMesh, horizonRimOuter, horizonRimInner);

  // 多层独立旋转交错黄铜浑天环组
  const armSpherePivot = new THREE.Group();
  armSpherePivot.position.set(0, armCenterY, 0);
  armillaryGroup.add(armSpherePivot);

  // 外子午环（带极轴与南北冰蓝星尖）
  const meridianGroup = new THREE.Group();
  const meridianRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.019, 10, 36)), mats.gold);
  const polarAxis = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 1.06, 8)), mats.agedBrass);
  polarAxis.rotation.z = 0.41; // 23.5° 倾斜地轴
  const northFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.armillaryCrystal);
  northFinial.position.set(-Math.sin(0.41) * 0.54, Math.cos(0.41) * 0.54, 0);
  northFinial.scale.set(0.75, 1.45, 0.75);
  northFinial.rotation.z = 0.41;
  meridianGroup.add(meridianRing, polarAxis, northFinial);
  armSpherePivot.add(meridianGroup);

  // 中层倾斜黄道带环（宽带镂空金环 + 8 枚星曜金钉）
  const eclipticGroup = new THREE.Group();
  eclipticGroup.rotation.z = 0.41;
  const eclipticBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.37, 0.37, 0.068, 32, 1, true)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3be67,
    roughness: 0.24,
    metalness: 0.88,
    side: THREE.DoubleSide,
  })));
  const eclipticRimA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.372, 0.012, 8, 32)), mats.gold);
  eclipticRimA.rotation.x = Math.PI * 0.5;
  eclipticRimA.position.y = 0.034;
  const eclipticRimB = eclipticRimA.clone();
  eclipticRimB.position.y = -0.034;
  eclipticGroup.add(eclipticBand, eclipticRimA, eclipticRimB);
  const starStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.018, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(starStudGeo, mats.polishedSilver);
    stud.position.set(Math.cos(a) * 0.382, 0, Math.sin(a) * 0.382);
    eclipticGroup.add(stud);
  }
  armSpherePivot.add(eclipticGroup);

  // 内层赤道星环 + 3 颗公转微缩星珠
  const innerOrbitGroup = new THREE.Group();
  innerOrbitGroup.rotation.x = 0.55;
  const innerEquatorialRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.27, 0.011, 8, 28)), mats.polishedSilver);
  innerEquatorialRing.rotation.x = Math.PI * 0.5;
  innerOrbitGroup.add(innerEquatorialRing);
  const orbiterBeads = [];
  const beadGeo = tracker.geo(new THREE.SphereGeometry(0.024, 10, 10));
  const beadSpecs = [
    { r: 0.27, y: 0.0, spd: 0.85, phase: 0.0, mat: mats.polishedSilver },
    { r: 0.21, y: 0.06, spd: -1.15, phase: 2.1, mat: mats.gold },
    { r: 0.16, y: -0.05, spd: 1.45, phase: 4.2, mat: mats.armillaryCrystal },
  ];
  for (let i = 0; i < beadSpecs.length; i++) {
    const bs = beadSpecs[i];
    const bm = new THREE.Mesh(beadGeo, bs.mat);
    innerOrbitGroup.add(bm);
    orbiterBeads.push({ mesh: bm, r: bs.r, y: bs.y, spd: bs.spd, phase: bs.phase });
  }
  armSpherePivot.add(innerOrbitGroup);

  // 中央悬浮维斯特利亚冰晶星核 + 零 PointLight 柔和星霜辉光精灵
  const armCoreGroup = new THREE.Group();
  const armCoreOuter = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.105, 0)), mats.armillaryCrystal);
  armCoreOuter.scale.set(0.88, 1.38, 0.88);
  const armCoreInner = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.058, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe0f7ff, transparent: true, opacity: 0.92 }))
  );
  armCoreInner.scale.set(0.85, 1.32, 0.85);
  armCoreGroup.add(armCoreOuter, armCoreInner);
  armSpherePivot.add(armCoreGroup);

  const armGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0x93d5fd,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const armGlowSprite = new THREE.Sprite(armGlowMat);
  armGlowSprite.scale.set(1.18, 1.18, 1);
  armSpherePivot.add(armGlowSprite);

  // 底座地面微光星霜环（互动与火夜自动联动）
  const armFloorAuraMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const armFloorAura = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.46, 0.58, 32)), armFloorAuraMat);
  armFloorAura.rotation.x = -Math.PI * 0.5;
  armFloorAura.position.y = 0.018;
  armillaryGroup.add(armFloorAura);

  // =========================================================================
  // 2F. R6 增补：两张贵宾天鹅绒长凳（x=-21.0, 14.2）旁端头小脚凳、折叠雪瓷蓝披肩与火漆信笺
  //     严禁占据长凳坐面穿模！脚凳安置于长凳端头外侧（-19.55 与 12.75，z=2.42）
  // =========================================================================
  const letterScatterClusters = [];
  {
    const benchSideSpecs = [
      { x: -19.55, z: 2.42, rotY: 0.16, letterX: -19.02, letterZ: 2.16, seed: 611 },
      { x: 12.75, z: 2.42, rotY: -0.18, letterX: 12.22, letterZ: 2.18, seed: 641 },
    ];
    const footLegGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.016, 0.24, 8));
    const cushionGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.11, 0.38));
    const trimGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.045, 0.42));
    const shawlFoldGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.032, 0.36));
    const shawlDrapeGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.18, 0.026));
    const shawlTrimGeo = tracker.geo(new THREE.BoxGeometry(0.33, 0.016, 0.032));
    const envGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.008, 0.12));
    const sealGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.008, 10));

    for (let i = 0; i < benchSideSpecs.length; i++) {
      const bs = benchSideSpecs[i];
      const og = new THREE.Group();
      og.position.set(bs.x, 0, bs.z);
      og.rotation.y = bs.rotY;

      og.add(H.createContactShadowDecal(tracker, {
        w: 0.78,
        d: 0.62,
        opacity: 0.42,
        y: 0.008,
        shape: 'rect',
      }));

      const trim = new THREE.Mesh(trimGeo, mats.walnut);
      trim.position.y = 0.25;
      const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.59, 0.014, 0.43)), mats.gold);
      goldBand.position.y = 0.23;
      const cushion = new THREE.Mesh(cushionGeo, mats.velvetBlue);
      cushion.position.y = 0.325;
      cushion.castShadow = true;
      og.add(trim, goldBand, cushion);

      [[-0.22, -0.15], [0.22, -0.15], [-0.22, 0.15], [0.22, 0.15]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(footLegGeo, mats.gold);
        leg.position.set(lx, 0.12, lz);
        og.add(leg);
      });

      // 折叠雪瓷蓝银边丝绒披肩（优雅轻搭于脚凳一侧并自然垂下流苏）
      const shawlTop = new THREE.Mesh(shawlFoldGeo, mats.snowVelvet);
      shawlTop.position.set(i === 0 ? -0.06 : 0.06, 0.392, 0.0);
      shawlTop.rotation.y = i === 0 ? 0.08 : -0.08;
      const shawlDrape = new THREE.Mesh(shawlDrapeGeo, mats.snowVelvet);
      shawlDrape.position.set(i === 0 ? -0.06 : 0.06, 0.30, -0.185);
      shawlDrape.rotation.x = -0.12;
      const shawlFringe = new THREE.Mesh(shawlTrimGeo, mats.silverRim);
      shawlFringe.position.set(i === 0 ? -0.06 : 0.06, 0.205, -0.198);
      og.add(shawlTop, shawlDrape, shawlFringe);

      // 脚凳另一角静置一封绯红火漆印贵族信笺
      const envMesh = new THREE.Mesh(envGeo, mats.parchment);
      envMesh.position.set(i === 0 ? 0.15 : -0.15, 0.386, 0.04);
      envMesh.rotation.y = i === 0 ? -0.34 : 0.32;
      const sealMesh = new THREE.Mesh(sealGeo, mats.waxSeal);
      sealMesh.position.set(i === 0 ? 0.15 : -0.15, 0.393, 0.04);
      og.add(envMesh, sealMesh);

      group.add(og);

      // 脚凳旁大理石边缘几页散落信笺（严避绯红长毯）
      if (typeof H.createGroundScatterCluster === 'function') {
        const letters = H.createGroundScatterCluster(tracker, {
          type: 'letters',
          count: 4,
          width: 0.65,
          depth: 0.42,
          scale: 0.68,
          color: 0x991b2b,
          y: 0.013,
          seed: bs.seed,
        });
        letters.position.set(bs.letterX, 0, bs.letterZ);
        group.add(letters);
        letterScatterClusters.push(letters);
      }
    }
  }

  // =========================================================================
  // 2G. 1080p 实机审图专项纠偏：可逆隐藏 hallway.js 低模占位物 + 原位高精替换
  //     全部采用 restorers 在 dispose() 100% 恢复，绝不触碰交互点/机关/出口！
  // =========================================================================
  const sceneVistaPlanes = [];
  const upgradedBrazierFlames = [];
  const upgradedFernClusters = [];
  const knightAccentBindings = [];

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    const brazierPositions = [
      { x: -1.1, z: 2.28, s: 1.0, isMain: true },
      { x: -1.1, z: -2.62, s: 1.06, isMain: false },
      { x: -15.2, z: -2.62, s: 0.85, isMain: false },
      { x: -6.9, z: -2.62, s: 0.85, isMain: false },
      { x: 8.0, z: -2.62, s: 0.85, isMain: false },
      { x: 14.8, z: -2.62, s: 0.85, isMain: false },
    ];
    const oldTableXs = [-21.4, -11.1, -6.1, 8.9, 13.7];
    const replacedTables = new Set();
    const knightSpots = [
      { x: -23.2, z: -2.35, rotY: 0.32, isHero: false },
      { x: -4.2, z: 2.38, rotY: Math.PI - 0.25, isHero: false },
      { x: 4.72, z: 1.62, rotY: -Math.PI * 0.72, isHero: true },
      { x: 18.1, z: -2.35, rotY: -0.25, isHero: false },
    ];
    const matchedKnightBodies = new Map();
    let hiddenFerns = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // (a) 记录窗外景深面用于实时采样火夜回响系数 uFireMix
      if (
        gType === 'PlaneGeometry' &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uFireMix
      ) {
        sceneVistaPlanes.push(obj);
        return;
      }

      // (b) 可逆隐藏花园拱门两侧 12 个粗糙 5 边硬绿圆锥银叶蕨
      if (
        gType === 'ConeGeometry' &&
        Math.abs((params.height || 0) - 0.62) < 0.03 &&
        Math.abs((params.radius || 0) - 0.14) < 0.03 &&
        Math.abs(tmpW.z - (-2.76)) < 0.55
      ) {
        hideReversibly(obj);
        hiddenFerns++;
        return;
      }

      // (c) 可逆隐藏后墙 5 张原边桌上的粗糙蓝圆台花瓶与 12 面体硬白球花
      if (Math.abs(tmpW.z - (-2.92)) < 0.22 && tmpW.y > 1.0 && tmpW.y < 1.6) {
        const isOldVase = gType === 'CylinderGeometry' &&
          Math.abs((params.height || 0) - 0.34) < 0.03 &&
          Math.abs((params.radiusBottom || 0) - 0.12) < 0.02;
        const isOldBloom = gType === 'DodecahedronGeometry' &&
          Math.abs((params.radius || 0) - 0.14) < 0.02;
        if (isOldVase || isOldBloom) {
          hideReversibly(obj);
          for (let ti = 0; ti < oldTableXs.length; ti++) {
            if (Math.abs(tmpW.x - (oldTableXs[ti] - 0.34)) < 0.3) {
              replacedTables.add(ti);
            }
          }
          return;
        }
      }

      // (d) 可逆隐藏 6 尊青铜火盆里的 18 枚硬质 7 边圆锥火焰
      if (
        gType === 'ConeGeometry' &&
        params.radialSegments === 7 &&
        (params.height || 0) > 0.42 &&
        (params.height || 0) < 0.74
      ) {
        for (let bi = 0; bi < brazierPositions.length; bi++) {
          const bp = brazierPositions[bi];
          if (Math.hypot(tmpW.x - bp.x, tmpW.z - bp.z) < 0.55) {
            hideReversibly(obj);
            return;
          }
        }
      }

      // (e) 可逆隐藏 4 尊骑士粗糙尖锥头盔羽饰，并定位对应 armorBody 以同步震颤姿态
      if (
        gType === 'ConeGeometry' &&
        Math.abs((params.radius || 0) - 0.085) < 0.015 &&
        Math.abs((params.height || 0) - 0.38) < 0.03 &&
        tmpW.y > 1.9 && tmpW.y < 2.6
      ) {
        for (let ki = 0; ki < knightSpots.length; ki++) {
          const ks = knightSpots[ki];
          if (Math.hypot(tmpW.x - ks.x, tmpW.z - ks.z) < 0.65) {
            hideReversibly(obj);
            if (obj.parent) matchedKnightBodies.set(ki, obj.parent);
            return;
          }
        }
      }
    });

    // 高精替换 1：花园拱门两侧 2 盆霜雪银叶蕨与冰莲雪花盆景（取代 12 枚硬绿圆锥）
    if (hiddenFerns > 0 && typeof H.createLayeredFoliageCluster === 'function') {
      const urnXs = [-0.52, 3.32];
      for (let i = 0; i < urnXs.length; i++) {
        const fg = new THREE.Group();
        fg.position.set(urnXs[i], 0.58, -2.76);

        const fernBase = H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: 'ivy',
          width: 0.72,
          height: 0.64,
          depth: 0.72,
          layers: isSoftware ? 4 : 6,
          color: 0xaed4ce,
          swayAmp: 0.022,
          withShadow: false,
          seed: 911 + i * 17,
        });
        const frostTop = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: 'frostBloom',
          width: 0.58,
          height: 0.56,
          depth: 0.58,
          layers: isSoftware ? 4 : 5,
          color: 0xeaf6ff,
          swayAmp: 0.025,
          withShadow: false,
          seed: 937 + i * 19,
        });
        frostTop.position.y = 0.14;
        fg.add(fernBase, frostTop);
        group.add(fg);
        upgradedFernClusters.push({ fernBase, frostTop, phase: i * 1.45 });
      }
    }

    // 高精替换 2：后墙 5 张原边桌上的精工车削青花雪瓷花瓶 + 霜白玫瑰银叶簇
    replacedTables.forEach((ti) => {
      const px = oldTableXs[ti];
      const fineVase = createPorcelainRoseVase({ scale: 0.88, seed: 41 + ti * 13 });
      fineVase.position.set(px - 0.34, 1.01, -2.92);
      group.add(fineVase);
    });

    // 高精替换 3：6 尊青铜火盆电影级有机柔羽火焰幕 + 炭心暖晕 + 上升火星余烬（零新增 PointLight！）
    const flamePlaneGeo = tracker.geo(new THREE.PlaneGeometry(0.68, 0.96, 1, 1));
    flamePlaneGeo.translate(0, 0.44, 0);
    const emberDotGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));
    const emberDotMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffd278,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));

    for (let bi = 0; bi < brazierPositions.length; bi++) {
      const bp = brazierPositions[bi];
      const fg = new THREE.Group();
      fg.position.set(bp.x, 0.98 * bp.s, bp.z);
      fg.scale.setScalar(bp.s);

      const flameMat = tracker.mat(new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: bp.isMain ? 0.55 : 0.0 },
          uPhase: { value: bi * 1.73 + 0.4 },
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
          uniform float uIntensity;
          uniform float uPhase;
          varying vec2 vUv;
          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }
          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }
          void main() {
            if (uIntensity < 0.01) discard;
            vec2 p = vUv;
            float sway = (noise(vec2(p.y * 2.8 - uTime * 2.6 + uPhase, uPhase)) - 0.5) * 0.24 * p.y;
            float x = (p.x - 0.5 + sway) * 2.0;
            float taper = mix(0.92, 0.12, pow(p.y, 0.85));
            float radial = abs(x) / max(0.08, taper);
            float n1 = noise(vec2(p.x * 4.2 + uPhase, p.y * 4.6 - uTime * 3.8));
            float n2 = noise(vec2(p.x * 8.5 - uPhase, p.y * 7.8 - uTime * 6.2));
            float turb = n1 * 0.65 + n2 * 0.35;
            float shape = smoothstep(1.05, 0.12, radial + (turb - 0.42) * 0.48);
            float baseFade = smoothstep(0.0, 0.14, p.y);
            float tipFade = smoothstep(1.0, 0.22 + (1.0 - min(1.0, uIntensity)) * 0.35, p.y);
            float alpha = shape * baseFade * tipFade * min(1.0, uIntensity * 1.15);
            if (alpha < 0.01) discard;
            vec3 coreCol = vec3(1.0, 0.94, 0.72);
            vec3 midCol = vec3(1.0, 0.54, 0.14);
            vec3 tipCol = vec3(0.86, 0.16, 0.06);
            vec3 col = mix(coreCol, midCol, smoothstep(0.08, 0.46, p.y + radial * 0.32));
            col = mix(col, tipCol, smoothstep(0.45, 0.92, p.y));
            gl_FragColor = vec4(col, alpha * 0.88);
          }
        `,
      }));

      // 三向交叉柔羽火焰面片，任意相机角度饱满立体无薄片穿帮
      const flamePlanes = [];
      for (let a = 0; a < 3; a++) {
        const fm = new THREE.Mesh(flamePlaneGeo, flameMat);
        fm.rotation.y = (a / 3) * Math.PI;
        fm.renderOrder = 4;
        fm.visible = bp.isMain;
        fg.add(fm);
        flamePlanes.push(fm);
      }

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
        color: 0xffa94d,
        transparent: true,
        opacity: bp.isMain ? 0.38 : 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.28;
      halo.scale.set(1.25, 1.35, 1);
      fg.add(halo);

      // 5 颗轻盈盘旋上升火星余烬
      const sparks = [];
      for (let s = 0; s < 5; s++) {
        const sp = new THREE.Mesh(emberDotGeo, emberDotMat);
        sp.visible = bp.isMain;
        fg.add(sp);
        sparks.push({ mesh: sp, phase: bi * 1.9 + s * 1.25, rad: 0.10 + s * 0.04, spd: 0.55 + s * 0.14 });
      }

      group.add(fg);
      upgradedBrazierFlames.push({ group: fg, flamePlanes, flameMat, haloMat, halo, sparks, isMain: bp.isMain, phase: bi * 1.3 });
    }

    // 高精替换 4：4 尊镀银全身骑士铠甲流线羽饰与哥特雕花板甲精修件（同步 armorBody 震颤，100% 独立释放）
    const plumeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.80, -0.02),
      new THREE.Vector3(0, 1.98, -0.10),
      new THREE.Vector3(0, 2.02, -0.25),
      new THREE.Vector3(0, 1.84, -0.34),
      new THREE.Vector3(0, 1.62, -0.36),
    ]);
    const plumeStemGeo = tracker.geo(new THREE.TubeGeometry(plumeCurve, 16, 0.042, 8, false));
    const plumeTipGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.18, 8));
    const gorgetGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.032, 8, 18));
    gorgetGeo.rotateX(Math.PI * 0.5);
    const chestRidgeGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
    const pauldronLameGeo = tracker.geo(new THREE.TorusGeometry(0.148, 0.022, 6, 14, Math.PI));
    const beltGeo = tracker.geo(new THREE.TorusGeometry(0.215, 0.024, 8, 18));
    beltGeo.rotateX(Math.PI * 0.5);
    const hiltWingGeo = tracker.geo(new THREE.TorusGeometry(0.12, 0.015, 6, 14, Math.PI));

    for (let ki = 0; ki < knightSpots.length; ki++) {
      const ks = knightSpots[ki];
      const kg = new THREE.Group();
      kg.position.set(ks.x, 0.38, ks.z);
      kg.rotation.y = ks.rotY;

      const bodyPivot = new THREE.Group();
      kg.add(bodyPivot);

      const plumeMat = ks.isHero ? mats.snowVelvet : mats.crimsonCloth;
      const crestHold = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.048, 0.09, 8)), mats.gold);
      crestHold.position.set(0, 1.81, -0.02);
      const plumeFlow = new THREE.Mesh(plumeStemGeo, plumeMat);
      const plumeTip = new THREE.Mesh(plumeTipGeo, plumeMat);
      plumeTip.rotation.x = Math.PI;
      plumeTip.position.set(0, 1.54, -0.36);

      // 鎏金颈甲、棱脊护心胸饰与哥特腰甲束带
      const gorget = new THREE.Mesh(gorgetGeo, mats.gold);
      gorget.position.set(0, 1.49, 0.01);
      const chestMedallion = new THREE.Mesh(chestRidgeGeo, mats.polishedSilver);
      chestMedallion.scale.set(0.88, 1.35, 0.36);
      chestMedallion.position.set(0, 1.26, 0.22);
      const chestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.045, 0)), ks.isHero ? mats.armillaryCrystal : mats.gold);
      chestGem.position.set(0, 1.28, 0.26);
      const belt = new THREE.Mesh(beltGeo, mats.gold);
      belt.position.set(0, 0.99, 0);

      // 双肩分层鎏金鳞甲护边
      [-1, 1].forEach((side) => {
        for (let l = 0; l < 2; l++) {
          const lame = new THREE.Mesh(pauldronLameGeo, mats.gold);
          lame.position.set(side * (0.29 + l * 0.02), 1.40 - l * 0.075, 0);
          lame.rotation.y = side * Math.PI * 0.5;
          lame.rotation.z = side * 0.35;
          bodyPivot.add(lame);
        }
      });

      // 大剑雕花双翼护手与剑首镶钻
      const hiltWingL = new THREE.Mesh(hiltWingGeo, mats.gold);
      hiltWingL.position.set(-0.14, 1.08, 0.28);
      hiltWingL.rotation.z = Math.PI * 0.85;
      const hiltWingR = new THREE.Mesh(hiltWingGeo, mats.gold);
      hiltWingR.position.set(0.14, 1.08, 0.28);
      hiltWingR.rotation.z = -Math.PI * 0.85;
      const pommelGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), mats.armillaryCrystal);
      pommelGem.position.set(0, 1.36, 0.28);

      bodyPivot.add(crestHold, plumeFlow, plumeTip, gorget, chestMedallion, chestGem, belt, hiltWingL, hiltWingR, pommelGem);
      group.add(kg);

      knightAccentBindings.push({
        pivot: bodyPivot,
        srcBody: matchedKnightBodies.get(ki) || null,
      });
    }
  }

  // =========================================================================
  // 3. 4 盏室内雕花立式烛台灯柱（H.createCarvedLanternPost，暖金烛焰随 elapsed 呼吸微颤）
  //    R9 PointLight 审计收紧：仅保留 x=3.18 一盏实时点光 + heroPortrait 一盏 = 全 3 层总计 <= 2 盏实时 PointLight！
  // =========================================================================
  const lanternSpecs = [
    { x: -13.55, z: 2.48, height: 2.42, withLight: false },
    { x: -2.70, z: 2.48, height: 2.46, withLight: false },
    { x: 3.18, z: 2.52, height: 2.46, withLight: !isSoftware },
    { x: 7.35, z: 2.48, height: 2.42, withLight: false },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: 'standing',
      color: 0xffd47e,
      ironColor: 0x252a38,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true, // 内置 H.createContactShadowDecal 落地接触阴影
      scale: 0.94,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
  }

  // =========================================================================
  // 4. 窗下大理石地坪微尘光粒（H.createSunbeamDustMotes）与极少许白玫瑰花瓣
  // =========================================================================
  const moteSpecs = [
    { x: 1.4, y: 2.3, z: -0.35, w: 4.4, h: 4.2, d: 3.4, count: 56, seed: 101 },
    { x: -8.6, y: 2.2, z: -0.35, w: 3.8, h: 4.0, d: 3.2, count: 44, seed: 202 },
    { x: 11.4, y: 2.2, z: -0.35, w: 3.8, h: 4.0, d: 3.2, count: 44, seed: 303 },
  ];
  const dustMotes = [];
  for (let i = 0; i < moteSpecs.length; i++) {
    const ms = moteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xfff4c8, 0xffe49e, 0xbae6fd, 0xe0f2fe],
      size: 21,
      opacity: 0.70,
      speed: 0.27,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // 极少许飘落于大理石地坪边缘的白玫瑰花瓣（严格避开 0.028m 高绯红长毯）
  const petalSpecs = [
    { x: 2.35, z: 1.95, w: 1.85, d: 0.95, count: 11, seed: 41 },
    { x: 3.85, z: -1.95, w: 1.65, d: 0.85, count: 9, seed: 52 },
    { x: -8.6, z: -1.78, w: 2.1, d: 0.82, count: 8, seed: 63 },
  ];
  const petalClusters = [];
  for (let i = 0; i < petalSpecs.length; i++) {
    const ps = petalSpecs[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.76,
      color: 0xf8fbff,
      y: 0.015,
      seed: ps.seed,
    });
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    petalClusters.push(pc);
  }

  // =========================================================================
  // 5. 新增 3 处原著感 [E] 微交互（克制细腻贴合希尔维亚人设：家谱边几 + 初代女爵画架 + 北境霜星浑天仪）
  // =========================================================================
  const state = {
    genealogyIdx: 0,
    genealogyPulse: 0,
    duchessIdx: 0,
    duchessPulse: 0,
    armillaryIdx: 0,
    armillaryPulse: 0,
    armillarySpinBoost: 0,
  };

  const interactDefs = [
    {
      id: 'genealogy_console',
      label: '翻阅公爵府家谱边几',
      prompt: '按 [E] 翻阅公爵府家谱边几',
      x: 1.55,
      z: 1.45,
      radius: 1.55,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = GENEALOGY_NOTES[state.genealogyIdx % GENEALOGY_NOTES.length];
        state.genealogyIdx++;
        state.genealogyPulse = 1.0;
        api.playSfx('paper');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 4.2, x: 1.65, y: 1.35, z: 2.45 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'first_duchess_painting',
      label: '端详初代冰系女爵油画',
      prompt: '按 [E] 端详初代冰系女爵油画',
      x: 4.25,
      z: -1.35,
      radius: 1.55,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = DUCHESS_NOTES[state.duchessIdx % DUCHESS_NOTES.length];
        state.duchessIdx++;
        state.duchessPulse = 1.0;
        api.playSfx('crystal');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.8, x: 4.45, y: 2.05, z: -2.35 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'frost_armillary',
      label: '拨动北境霜星浑天仪',
      prompt: '按 [E] 拨动北境霜星浑天仪',
      x: -7.75,
      z: 1.52,
      radius: 1.40,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = ARMILLARY_NOTES[state.armillaryIdx % ARMILLARY_NOTES.length];
        state.armillaryIdx++;
        state.armillaryPulse = 1.0;
        state.armillarySpinBoost = 1.0;
        api.playSfx('crystal');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.6, x: -7.75, y: 1.75, z: 2.42 });
        api.notify(msg, 5000);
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
  // 实时帧更新（零每帧 GC 对象分配）
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.6,
    duskFactor: 0.38,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.15,
  };

  const colArmIce = new THREE.Color(0x38bdf8);
  const colArmGlowIce = new THREE.Color(0x93d5fd);
  const colArmFire = new THREE.Color(0xff6b35);
  const colArmGlowFire = new THREE.Color(0xff8e53);
  let armOrbitPhase = 0;

  function sampleFireNightMix() {
    if (sceneVistaPlanes.length > 0) {
      const u = sceneVistaPlanes[0].material && sceneVistaPlanes[0].material.uniforms;
      if (u && u.uFireMix) return THREE.MathUtils.clamp(u.uFireMix.value, 0, 1);
    }
    return 0;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;
    const fm = sampleFireNightMix();

    // 室内烛光环境保底：白昼仍保持柔和暖烛微光，黄昏与星夜自然提亮
    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.38);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength || 0.15;

    for (let i = 0; i < wallPaintings.length; i++) {
      wallPaintings[i].update(elapsed + i * 0.45, indoorEnv);
    }

    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.72, indoorEnv);
    }

    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }

    for (let i = 0; i < petalClusters.length; i++) {
      petalClusters[i].update(elapsed, e);
    }

    for (let i = 0; i < letterScatterClusters.length; i++) {
      letterScatterClusters[i].update(elapsed, indoorEnv);
    }

    for (let i = 0; i < upgradedFernClusters.length; i++) {
      const uf = upgradedFernClusters[i];
      const sw = 0.4 + indoorEnv.windStrength * 0.85;
      uf.fernBase.sway(elapsed + uf.phase, sw);
      uf.frostTop.sway(elapsed + uf.phase + 0.6, sw * 0.9);
    }

    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }

    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.85);
    }

    // R7 北境霜星浑天仪：三层黄铜环交错公转自转 + 冰晶核呼吸 + 火夜暖红微光联动（零每帧 GC）
    if (state.armillaryPulse > 0.001) {
      state.armillaryPulse = Math.max(0, state.armillaryPulse - safeDt * 0.55);
    }
    if (state.armillarySpinBoost > 0.001) {
      state.armillarySpinBoost = Math.max(0, state.armillarySpinBoost - safeDt * 0.42);
    }
    const spinRate = 1.0 + state.armillarySpinBoost * 3.8 + fm * 0.85;
    armOrbitPhase += safeDt * spinRate;

    meridianGroup.rotation.y = armOrbitPhase * 0.16;
    eclipticGroup.rotation.y = -armOrbitPhase * 0.28;
    innerOrbitGroup.rotation.y = armOrbitPhase * 0.48;
    innerOrbitGroup.rotation.x = 0.55 + Math.sin(armOrbitPhase * 0.35) * 0.14;

    armCoreGroup.position.y = Math.sin(elapsed * 2.1) * 0.026;
    armCoreGroup.rotation.y = armOrbitPhase * 0.82;

    for (let i = 0; i < orbiterBeads.length; i++) {
      const ob = orbiterBeads[i];
      const ang = armOrbitPhase * ob.spd + ob.phase;
      ob.mesh.position.set(Math.cos(ang) * ob.r, ob.y + Math.sin(ang * 2.0) * 0.018, Math.sin(ang) * ob.r);
    }

    const pulseWave = state.armillaryPulse > 0.001 ? Math.sin(state.armillaryPulse * Math.PI) : 0;
    const armBreath = 0.88 + 0.12 * Math.sin(elapsed * 2.4);
    mats.armillaryCrystal.emissive.copy(colArmIce).lerp(colArmFire, fm * 0.62);
    mats.armillaryCrystal.emissiveIntensity = (0.64 + indoorEnv.nightFactor * 0.32 + fm * 0.34 + pulseWave * 1.15) * armBreath;

    armGlowMat.color.copy(colArmGlowIce).lerp(colArmGlowFire, fm * 0.72);
    armGlowMat.opacity = Math.min(0.86, (0.34 + indoorEnv.nightFactor * 0.22 + fm * 0.18 + pulseWave * 0.42) * armBreath);
    const gs = 1.12 + pulseWave * 0.58 + fm * 0.16;
    armGlowSprite.scale.set(gs, gs, 1);

    armFloorAuraMat.color.copy(colArmGlowIce).lerp(colArmGlowFire, fm * 0.78);
    armFloorAuraMat.opacity = Math.min(0.75, 0.14 + 0.05 * Math.sin(elapsed * 2.1) + pulseWave * 0.48 + fm * 0.14);
    const auraScale = 1.0 + (1.0 - state.armillaryPulse) * (state.armillaryPulse > 0.01 ? 0.55 : 0.0) + 0.04 * Math.sin(elapsed * 2.0);
    armFloorAura.scale.setScalar(auraScale);

    // 6 尊青铜火盆高精有机柔羽火焰与火星余烬更新（随火夜回响丝滑同步）
    for (let i = 0; i < upgradedBrazierFlames.length; i++) {
      const bf = upgradedBrazierFlames[i];
      const baseLvl = bf.isMain ? 0.48 : 0.0;
      const lvl = baseLvl + fm * (1.35 - baseLvl);
      const flameVis = lvl > 0.015;
      for (let p = 0; p < bf.flamePlanes.length; p++) {
        bf.flamePlanes[p].visible = flameVis;
      }
      if (flameVis) {
        bf.flameMat.uniforms.uTime.value = elapsed;
        bf.flameMat.uniforms.uIntensity.value = lvl;
      }

      const flicker = 0.88 + 0.12 * Math.sin(elapsed * 9.5 + bf.phase);
      bf.haloMat.opacity = Math.min(0.82, (bf.isMain ? 0.32 : 0.04) + fm * 0.52) * flicker;
      const hs = 1.05 + lvl * 0.75;
      bf.halo.scale.set(hs, hs * 1.12, 1);

      const showSparks = lvl > 0.15;
      for (let s = 0; s < bf.sparks.length; s++) {
        const sp = bf.sparks[s];
        sp.mesh.visible = showSparks;
        if (showSparks) {
          const cycle = (elapsed * sp.spd * (0.85 + fm * 0.7) + sp.phase) % 1.0;
          const ang = elapsed * 2.4 + sp.phase * 2.3;
          const r = sp.rad * (0.75 + cycle * 0.9);
          sp.mesh.position.set(Math.cos(ang) * r, 0.12 + cycle * (0.75 + fm * 0.65), Math.sin(ang) * r);
          const sc = (1.0 - cycle) * (0.7 + lvl * 0.55);
          sp.mesh.scale.setScalar(Math.max(0.05, sc));
        }
      }
    }

    // 同步 4 尊镀银骑士板甲精修件与原生 armorBody 震颤姿态
    for (let i = 0; i < knightAccentBindings.length; i++) {
      const kb = knightAccentBindings[i];
      if (kb.srcBody) {
        kb.pivot.rotation.copy(kb.srcBody.rotation);
      }
    }

    // 翻阅家谱边几的暖金柔光脉动衰减
    if (state.genealogyPulse > 0.001) {
      state.genealogyPulse = Math.max(0, state.genealogyPulse - safeDt * 0.75);
      const pulse = Math.sin(state.genealogyPulse * Math.PI);
      manuscriptGlowMat.opacity = pulse * 0.48;
      const sc = 1.18 + (1.0 - state.genealogyPulse) * 0.45;
      manuscriptGlow.scale.set(sc, sc * 0.85, 1);
    } else if (manuscriptGlowMat.opacity > 0) {
      manuscriptGlowMat.opacity = 0;
    }

    // 端详初代冰系女爵油画的霜蓝柔光脉动衰减
    if (state.duchessPulse > 0.001) {
      state.duchessPulse = Math.max(0, state.duchessPulse - safeDt * 0.68);
      const pulse = Math.sin(state.duchessPulse * Math.PI);
      duchessAuraMat.opacity = pulse * 0.36;
      if (heroPortrait.lampMat) {
        heroPortrait.lampMat.emissiveIntensity += pulse * 1.15;
      }
      if (heroPortrait.light) {
        heroPortrait.light.intensity += pulse * 0.95;
      }
    } else if (duchessAuraMat.opacity > 0) {
      duchessAuraMat.opacity = 0;
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    letterScatterClusters.length = 0;
    upgradedFernClusters.length = 0;
    upgradedBrazierFlames.length = 0;
    knightAccentBindings.length = 0;
    sceneVistaPlanes.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
