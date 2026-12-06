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
  '端详巴洛克描金画框中的《维斯特利亚三姐妹像》：画中长姐贝蒂沉静端庄、次女希尔维亚银发澄澈、幼妹爱丽丝笑意明朗——暖金画灯映照下，仿佛定格了府邸最安稳的午后。',
  '俯身细读画架铜牌铭文：《维斯特利亚三姐妹像 · Sisters of Vesteria》——“愿雪瓷长廊永护三位明珠岁岁安澜。”父亲请宫廷画师落笔时，定是怀着这样的心愿吧。',
  '画廊暖光灯条微微亮起，油彩颜料间掺入的细碎冰晶云母泛起柔和清辉，映得画中三姐妹裙摆上的蓝金缎带流光溢彩。',
];

const ARMILLARY_NOTES = [
  '轻拨黄铜黄道环：几道刻着北境星座的细环缓缓错位转动，中央冰晶核映出赫兰雪原冬季的星轨——那片父亲常年守望的冻土，离暖融融的公爵府其实很远，又很近。',
  '细看底座铭文，竟是二代公爵夫人留下的星象测仪。铜环咬合的轻响不疾不徐，让人莫名想起冬日午后壁炉旁慢悠悠走动的座钟。',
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

  // 统一深炭蓝黑羽化接触阴影贴图（绑定 SRGBColorSpace，在暗色长毯与雪瓷大理石上均真实压暗不发灰发蓝！）
  function makeSoftSlateShadowTex(shape = 'oval') {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    if (shape === 'rect') {
      const gx = g.createLinearGradient(0, 0, 128, 0);
      gx.addColorStop(0.0, 'rgba(8,6,16,0.0)');
      gx.addColorStop(0.20, 'rgba(8,6,16,0.70)');
      gx.addColorStop(0.50, 'rgba(8,6,16,0.92)');
      gx.addColorStop(0.80, 'rgba(8,6,16,0.70)');
      gx.addColorStop(1.0, 'rgba(8,6,16,0.0)');
      g.fillStyle = gx;
      g.fillRect(0, 0, 128, 128);
      g.globalCompositeOperation = 'destination-in';
      const gy = g.createLinearGradient(0, 0, 0, 128);
      gy.addColorStop(0.0, 'rgba(0,0,0,0.0)');
      gy.addColorStop(0.22, 'rgba(0,0,0,0.78)');
      gy.addColorStop(0.50, 'rgba(0,0,0,1.0)');
      gy.addColorStop(0.78, 'rgba(0,0,0,0.78)');
      gy.addColorStop(1.0, 'rgba(0,0,0,0.0)');
      g.fillStyle = gy;
      g.fillRect(0, 0, 128, 128);
    } else {
      const rg = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      rg.addColorStop(0.0, 'rgba(8,6,16,0.92)');
      rg.addColorStop(0.38, 'rgba(8,6,16,0.58)');
      rg.addColorStop(0.70, 'rgba(8,6,16,0.20)');
      rg.addColorStop(0.92, 'rgba(8,6,16,0.03)');
      rg.addColorStop(1.0, 'rgba(8,6,16,0.0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const softShadowOvalTex = makeSoftSlateShadowTex('oval');
  const softShadowRectTex = makeSoftSlateShadowTex('rect');
  const softShadowUnitGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  softShadowUnitGeo.rotateX(-Math.PI * 0.5);

  function createSoftShadow({ w = 1.0, d = 1.0, opacity = 0.28, y = 0.010, shape = 'oval', renderOrder = 3, maxOpacity = 0.44 } = {}) {
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: shape === 'rect' ? softShadowRectTex : softShadowOvalTex,
      transparent: true,
      opacity: Math.min(maxOpacity, opacity),
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const mesh = new THREE.Mesh(softShadowUnitGeo, mat);
    mesh.scale.set(w, 1, d);
    mesh.position.y = y;
    mesh.renderOrder = renderOrder;
    return mesh;
  }

  const darkWoodBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const propsWalnutNorm = worldTex && worldTex.normals ? worldTex.normals.walnut : null;
  const propsWalnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const propsMarbleNorm = worldTex && worldTex.normals ? worldTex.normals.marble : null;
  const propsMarbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const propsIronNorm = worldTex && worldTex.normals ? worldTex.normals.iron : null;
  const propsIronRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4e301f,
      map: darkWoodBase || null,
      ...(propsWalnutNorm ? { normalMap: propsWalnutNorm, normalScale: new THREE.Vector2(0.46, 0.46) } : {}),
      ...(propsWalnutRough ? { roughnessMap: propsWalnutRough } : {}),
      roughness: 0.64,
      metalness: 0.05,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b2214,
      ...(propsWalnutNorm ? { normalMap: propsWalnutNorm, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
      ...(propsWalnutRough ? { roughnessMap: propsWalnutRough } : {}),
      roughness: 0.56,
      metalness: 0.05,
    })),
    snowMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f6fc,
      ...(propsMarbleNorm ? { normalMap: propsMarbleNorm, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
      ...(propsMarbleRough ? { roughnessMap: propsMarbleRough } : {}),
      roughness: 0.42,
      metalness: 0.04,
      envMapIntensity: 0.72,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcc07a,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.28,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    silverRim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce7f5,
      roughness: 0.18,
      metalness: 0.92,
    })),
    velvetBlue: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x16347e,
      ...(worldTex && worldTex.normals && worldTex.normals.tapestry ? { normalMap: worldTex.normals.tapestry, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
      roughness: 0.86,
      metalness: 0.04,
      sheen: 0.70,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(0x5b92f0),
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
      color: 0xc5a154,
      ...(worldTex && worldTex.normals && worldTex.normals.iron ? { normalMap: worldTex.normals.iron, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(worldTex && worldTex.roughness && worldTex.roughness.iron ? { roughnessMap: worldTex.roughness.iron } : {}),
      roughness: 0.28,
      metalness: 0.90,
      envMapIntensity: 1.35,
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
    darkGunmetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3d4859,
      emissive: new THREE.Color(0x182538),
      emissiveIntensity: 0.14,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.33,
      metalness: 0.82,
      envMapIntensity: 1.55,
    })),
    bluedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x384b6b,
      emissive: new THREE.Color(0x1c345c),
      emissiveIntensity: 0.18,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.26, 0.26) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.26,
      metalness: 0.86,
      envMapIntensity: 1.68,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcfa85c,
      emissive: new THREE.Color(0x453112),
      emissiveIntensity: 0.16,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.27,
      metalness: 0.84,
      envMapIntensity: 1.62,
    })),
    brushedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3c276,
      emissive: new THREE.Color(0x4d3814),
      emissiveIntensity: 0.18,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.23,
      metalness: 0.86,
      envMapIntensity: 1.72,
    })),
    darkBronzeBolt: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x564c3e,
      emissive: new THREE.Color(0x261e12),
      emissiveIntensity: 0.12,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.32,
      metalness: 0.82,
      envMapIntensity: 1.48,
    })),
    cageDarkMetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2d3b54,
      emissive: new THREE.Color(0x1a355c),
      emissiveIntensity: 0.20,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.20, 0.20) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.24,
      metalness: 0.88,
      envMapIntensity: 1.72,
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
  // 精工子组件 1：青花雪瓷高脚花瓶 + 精细立体多瓣蓝白玫瑰与铃兰花束（彻底淘汰多面体泥球与圆锥叶！）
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
  const vaseGeo = tracker.geo(new THREE.LatheGeometry(vaseProfile, 26));
  const petalShapeGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.032, 0.018, 0.026, 0.050);
    s.quadraticCurveTo(0, 0.066, -0.026, 0.050);
    s.quadraticCurveTo(-0.032, 0.018, 0, 0);
    s.closePath();
    return tracker.geo(new THREE.ShapeGeometry(s, 6));
  })();
  const leafBladeGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.028, 0.036, 0.014, 0.086);
    s.quadraticCurveTo(0, 0.112, -0.014, 0.086);
    s.quadraticCurveTo(-0.028, 0.036, 0, 0);
    s.closePath();
    return tracker.geo(new THREE.ShapeGeometry(s, 5));
  })();
  const bellFlowerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.032),
    new THREE.Vector2(0.014, 0.026),
    new THREE.Vector2(0.020, 0.011),
    new THREE.Vector2(0.024, 0.0),
  ], 10));
  const stemGreenMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x265840, roughness: 0.62, metalness: 0.04 }));
  const leafDeepMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a664b, roughness: 0.54, metalness: 0.05, side: THREE.DoubleSide }));
  const rosePetalWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfffcf8, roughness: 0.42, metalness: 0.03, side: THREE.DoubleSide }));
  const rosePetalIceMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbe5ff, roughness: 0.38, metalness: 0.05, side: THREE.DoubleSide }));
  const rosePetalBlushMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfde2e8, roughness: 0.44, metalness: 0.03, side: THREE.DoubleSide }));
  const rosePetalRoyalMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x457be8, roughness: 0.38, metalness: 0.06, side: THREE.DoubleSide }));

  function buildSculptedRose(petalMat, sc = 1.0) {
    const rg = new THREE.Group();
    const whorls = [
      { n: 4, r: 0.008, y: 0.012, tilt: 0.36, s: 0.55 },
      { n: 5, r: 0.018, y: 0.006, tilt: 0.68, s: 0.80 },
      { n: 6, r: 0.026, y: 0.0, tilt: 1.05, s: 1.0 },
    ];
    for (let w = 0; w < whorls.length; w++) {
      const wh = whorls[w];
      for (let i = 0; i < wh.n; i++) {
        const a = (i / wh.n) * Math.PI * 2 + w * 0.62;
        const p = new THREE.Mesh(petalShapeGeo, petalMat);
        p.position.set(Math.cos(a) * wh.r, wh.y, Math.sin(a) * wh.r);
        p.rotation.order = 'YXZ';
        p.rotation.y = -a + Math.PI * 0.5;
        p.rotation.x = wh.tilt;
        p.scale.setScalar(wh.s);
        rg.add(p);
      }
    }
    rg.scale.setScalar(sc);
    return rg;
  }

  function createPorcelainRoseVase({ scale = 1.0, seed = 11 } = {}) {
    const vg = new THREE.Group();

    const body = new THREE.Mesh(vaseGeo, mats.porcelainVase);
    body.castShadow = true;
    vg.add(body);

    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.081, 0.0055, 8, 24)), mats.gold);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.388;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.086, 0.006, 8, 24)), mats.silverRim);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.012;
    vg.add(lipRing, footRing);

    vg.add(createSoftShadow({ w: 0.25, d: 0.25, opacity: 0.32, y: 0.004, renderOrder: 4 }));

    // 精致立体多瓣玫瑰与铃兰舒展花束（5 枝弯曲玫瑰花茎 + 对生叶 + 4 枝珍珠白铃兰花穗）
    const roseCrown = new THREE.Group();
    const specs = [
      { dx: 0.0, dz: 0.01, h: 0.61, tx: 0.12, tz: -0.06, mat: rosePetalWhiteMat, s: 1.08 },
      { dx: -0.10, dz: 0.05, h: 0.55, tx: 0.38, tz: 0.44, mat: rosePetalIceMat, s: 0.96 },
      { dx: 0.10, dz: 0.06, h: 0.54, tx: 0.40, tz: -0.40, mat: rosePetalWhiteMat, s: 0.94 },
      { dx: -0.07, dz: -0.08, h: 0.56, tx: -0.36, tz: 0.30, mat: rosePetalBlushMat, s: 0.90 },
      { dx: 0.06, dz: -0.09, h: 0.57, tx: -0.38, tz: -0.26, mat: rosePetalRoyalMat, s: 0.86 },
    ];
    const rotBase = seed * 0.45;
    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const rx = sp.dx * Math.cos(rotBase) - sp.dz * Math.sin(rotBase);
      const rz = sp.dx * Math.sin(rotBase) + sp.dz * Math.cos(rotBase);
      const stemCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.34, 0),
        new THREE.Vector3(rx * 0.48, 0.48, rz * 0.48),
        new THREE.Vector3(rx, sp.h, rz)
      );
      roseCrown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 10, 0.0052, 6, false)), stemGreenMat));

      const bloom = buildSculptedRose(sp.mat, sp.s);
      bloom.position.set(rx, sp.h, rz);
      bloom.rotation.set(sp.tx, i * 1.15, sp.tz);
      roseCrown.add(bloom);

      const midPt = stemCurve.getPoint(0.56);
      [-1, 1].forEach((side) => {
        const lf = new THREE.Mesh(leafBladeGeo, side > 0 ? leafDeepMat : mats.silverLeaf);
        lf.position.copy(midPt);
        lf.rotation.set(0.78, i * 1.2 + side * 0.95, side * 0.42);
        roseCrown.add(lf);
      });
    }

    // 4 枝舒展垂弧铃兰花穗
    for (let l = 0; l < 4; l++) {
      const a = (l / 4) * Math.PI * 2 + 0.38 + rotBase;
      const sx = Math.cos(a) * 0.165;
      const sz = Math.sin(a) * 0.165;
      const sprayCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.35, 0),
        new THREE.Vector3(sx * 0.52, 0.64, sz * 0.52),
        new THREE.Vector3(sx, 0.49, sz)
      );
      roseCrown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sprayCurve, 10, 0.0038, 5, false)), stemGreenMat));
      [0.46, 0.64, 0.80, 0.96].forEach((t, bi) => {
        const pt = sprayCurve.getPoint(t);
        const bell = new THREE.Mesh(bellFlowerGeo, rosePetalWhiteMat);
        bell.position.set(pt.x, pt.y - 0.03, pt.z);
        bell.scale.setScalar(1.0 - bi * 0.12);
        roseCrown.add(bell);
      });
    }

    vg.add(roseCrown);
    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      roseCrown.rotation.z = Math.sin(elapsed * 1.25 + seed) * 0.015;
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
      // 每条胡桃木桌腿脚底双层精准贴地 Contact AO 阴影（外柔晕 + 核心深压影，彻底消除家具漂浮感）
      const legAo = createSoftShadow({
        w: 0.30,
        d: 0.30,
        opacity: 0.42,
        y: 0.011,
        shape: 'oval',
        renderOrder: 4,
      });
      legAo.position.set(lx, 0.011, lz);
      const legCoreAo = createSoftShadow({
        w: 0.16,
        d: 0.16,
        opacity: 0.38,
        y: 0.013,
        shape: 'oval',
        renderOrder: 5,
      });
      legCoreAo.position.set(lx, 0.013, lz);
      cg.add(leg, footCollar, topCollar, legAo, legCoreAo);
    }

    const shelfGeo = buildExtrudedPlanGeo(
      makeContour(hw - 0.16, depth - 0.16),
      0.024,
      0.006
    );
    const shelfMesh = new THREE.Mesh(shelfGeo, mats.walnutTrim);
    shelfMesh.position.y = 0.22;
    cg.add(shelfMesh);

    // 4. 柔和冷灰蓝定向落地投影（顺北窗光照微偏 +Z，renderOrder 高于地坪与地毯）
    const sh = createSoftShadow({
      w: width + 0.42,
      d: depth + 0.46,
      opacity: 0.24,
      y: 0.009,
      shape: 'oval',
      renderOrder: 3,
    });
    sh.position.z = (mode === 'demilune' ? depth * 0.46 : 0) + 0.08;
    cg.add(sh);

    return { group: cg, surfaceY: height + 0.002 };
  }

  // =========================================================================
  // 1. 博物馆级巴洛克油画（显式绑定 worldTex.artTexture + oil_canvas_n + 暗酒红天鹅绒内衬 + 纤细弧颈黄铜画灯）
  //    ① 右侧胡桃木画架：显式绑定 painting_sisters_trio（精确 3:2 画幅，彻底告别简笔人脸与路灯爆头！）
  //    ② 东翼空墙：显式绑定 painting_gallery_stilllife（已彻底清除二层 4 幅被旗帜遮挡的叠罗汉画框！）
  // =========================================================================
  const burgundyLinerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4e111d,
    roughness: 0.90,
    metalness: 0.04,
  }));

  function buildMuseumBaroquePainting({ artKey, canvasW, canvasH, withPointLight = false, wallMounted = false }) {
    const pg = new THREE.Group();
    const framePad = 0.11;
    const linerPad = 0.048;
    const ow = canvasW * 0.5 + linerPad + framePad;
    const oh = canvasH * 0.5 + linerPad + framePad;
    const lw = canvasW * 0.5 + linerPad;
    const lh = canvasH * 0.5 + linerPad;
    const cw = canvasW * 0.5;
    const ch = canvasH * 0.5;

    // 实心暗胡桃木/古铜背板（消除画框侧视透空感；挂墙画同步配贴墙羽化投影）
    const backBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ow * 2 + 0.03, oh * 2 + 0.03, 0.036)), mats.walnutTrim);
    backBoard.position.z = -0.010;
    pg.add(backBoard);
    if (wallMounted && softShadowRectTex) {
      const wallDrop = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(ow * 2 + 0.24, oh * 2 + 0.24)),
        tracker.mat(new THREE.MeshBasicMaterial({
          map: softShadowRectTex,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }))
      );
      wallDrop.position.set(0, -0.025, -0.026);
      wallDrop.renderOrder = 2;
      pg.add(wallDrop);
    }

    // 外层倒角镀金巴洛克画框
    const outerShape = new THREE.Shape();
    outerShape.moveTo(-ow, -oh);
    outerShape.lineTo(ow, -oh);
    outerShape.lineTo(ow, oh);
    outerShape.lineTo(-ow, oh);
    outerShape.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-lw, -lh);
    hole.lineTo(lw, -lh);
    hole.lineTo(lw, lh);
    hole.lineTo(-lw, lh);
    hole.closePath();
    outerShape.holes.push(hole);
    const frameMesh = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(outerShape, {
        depth: 0.055,
        bevelEnabled: true,
        bevelThickness: 0.028,
        bevelSize: 0.024,
        bevelSegments: 3,
      })),
      mats.gold
    );
    frameMesh.castShadow = true;
    pg.add(frameMesh);

    // 暗酒红天鹅绒内衬凹槽 + 内斜金边
    const linerShape = new THREE.Shape();
    linerShape.moveTo(-lw, -lh);
    linerShape.lineTo(lw, -lh);
    linerShape.lineTo(lw, lh);
    linerShape.lineTo(-lw, lh);
    linerShape.closePath();
    const cHole = new THREE.Path();
    cHole.moveTo(-cw, -ch);
    cHole.lineTo(cw, -ch);
    cHole.lineTo(cw, ch);
    cHole.lineTo(-cw, ch);
    cHole.closePath();
    linerShape.holes.push(cHole);
    const linerMesh = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(linerShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      })),
      burgundyLinerMat
    );
    linerMesh.position.z = 0.018;
    pg.add(linerMesh);

    // 四角卷草雕花金饰
    const cornerRosGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 1));
    [[-ow + 0.055, oh - 0.055], [ow - 0.055, oh - 0.055], [-ow + 0.055, -oh + 0.055], [ow - 0.055, -oh + 0.055]].forEach(([rx, ry]) => {
      const ros = new THREE.Mesh(cornerRosGeo, mats.gold);
      ros.scale.set(1.0, 1.0, 0.5);
      ros.position.set(rx, ry, 0.082);
      pg.add(ros);
    });

    // 显式绑定 worldTex.artTexture(artKey) + oil_canvas_n 法线微纹 + 清晰通透画廊对比度补亮
    const tex = worldTex && typeof worldTex.artTexture === 'function' ? worldTex.artTexture(artKey) : null;
    if (tex && typeof tex.anisotropy === 'number') tex.anisotropy = Math.max(tex.anisotropy || 1, 8);
    const norm = tex && tex.userData ? tex.userData.normalMap : null;
    const canvasMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      emissiveMap: tex,
      ...(norm ? { normalMap: norm, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
      emissive: new THREE.Color(0xfffcf5),
      emissiveIntensity: 0.22,
      roughness: 0.42,
      metalness: 0.03,
    }));
    const canvasMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(canvasW + 0.01, canvasH + 0.01)), canvasMat);
    canvasMesh.position.z = 0.028;
    pg.add(canvasMesh);

    // 纤细弧颈黄铜美术馆画灯（零粗胖热狗肠圆柱！）
    const lampW = Math.min(canvasW * 0.42, 0.52);
    const barY = oh + 0.13;
    const barZ = 0.28;
    [-lampW * 0.32, lampW * 0.32].forEach((sx) => {
      const neckCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, oh - 0.03, 0.03),
        new THREE.Vector3(sx, barY + 0.04, 0.14),
        new THREE.Vector3(sx, barY, barZ),
      ]);
      pg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(neckCurve, 12, 0.008, 7, false)), mats.agedBrass));
    });
    const hood = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.019, 0.019, lampW, 12, 1, false, -Math.PI * 0.15, Math.PI * 1.15)),
      mats.agedBrass
    );
    hood.rotation.z = Math.PI * 0.5;
    hood.rotation.x = -0.35;
    hood.position.set(0, barY, barZ);
    const lampMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: new THREE.Color(0xffd78a),
      emissiveIntensity: 0.96,
      roughness: 0.22,
    }));
    const strip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lampW * 0.88, 0.01, 0.012)), lampMat);
    strip.position.set(0, barY - 0.014, barZ - 0.006);
    pg.add(hood, strip);

    let light = null;
    if (withPointLight) {
      light = new THREE.PointLight(0xffdca0, 1.1, 4.8, 1.8);
      light.position.set(0, barY - 0.12, barZ - 0.04);
      pg.add(light);
    }

    return {
      group: pg,
      lampMat,
      light,
      setArtKey(nextKey) {
        const nextTex = worldTex && typeof worldTex.artTexture === 'function' ? worldTex.artTexture(nextKey) : null;
        if (nextTex && typeof nextTex.anisotropy === 'number') nextTex.anisotropy = Math.max(nextTex.anisotropy || 1, 8);
        const nextNorm = nextTex && nextTex.userData ? nextTex.userData.normalMap : null;
        canvasMat.map = nextTex;
        canvasMat.emissiveMap = nextTex;
        canvasMat.normalMap = nextNorm || null;
        if (nextNorm) canvasMat.normalScale.set(0.24, 0.24);
        canvasMat.needsUpdate = true;
      },
      update(elapsed = 0, env = null) {
        const lv = env ? (0.68 + (env.duskFactor || 0) * 0.28 + (env.nightFactor || 0) * 0.44) : 1.0;
        const pulse = 0.97 + 0.03 * Math.sin(elapsed * 3.1);
        lampMat.emissiveIntensity = Math.min(1.12, 0.90 * lv * pulse);
        if (light) light.intensity = 1.02 * lv * pulse;
      },
    };
  }

  // ① 右侧路易十六车花胡桃木鎏金雕花博物馆画架 + 年龄联动三姐妹油画
  //    P0 左移至 (4.05, 0, -1.95, rotY=-0.15)，画幅精修 0.96×0.64 (严格 3:2)，收束后撑腿 z=-0.50，与花园右花瓮 (3.75,-2.57) 及礼拜堂左柱 (4.99,-2.92) 双向留足安全净空！
  const duchessEasel = new THREE.Group();
  duchessEasel.name = 'hallway_props_sisters_easel';
  duchessEasel.position.set(4.05, 0, -1.95);
  duchessEasel.rotation.y = -0.15;
  const easelBaseShadow = createSoftShadow({ w: 1.04, d: 0.72, opacity: 0.16, y: 0.008, renderOrder: 3 });
  easelBaseShadow.position.z = -0.14;
  duchessEasel.add(easelBaseShadow);

  // 画架三条车花腿落地点精准贴地柔和接触影（左前腿、右前腿、后撑腿）
  [
    { x: -0.38, z: 0.01, w: 0.22, d: 0.22 },
    { x: 0.38, z: 0.01, w: 0.22, d: 0.22 },
    { x: 0.0, z: -0.44, w: 0.22, d: 0.22 },
  ].forEach((footSh, fIdx) => {
    const legShadow = createSoftShadow({ w: footSh.w, d: footSh.d, opacity: 0.30, y: 0.011, renderOrder: 4 });
    legShadow.name = `hallway_easel_leg_shadow_${fIdx}`;
    legShadow.position.set(footSh.x, 0.011, footSh.z);
    duchessEasel.add(legShadow);
  });

  const easelFrame = new THREE.Group();
  easelFrame.rotation.x = -0.10;
  // 车旋凹槽路易十六立柱腿 + 鎏金狮爪铜足 + 雕花横梁 + 巴洛克贝壳冠饰（彻底升级三条素木方棍！）
  const easelUprightGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.032, 0.04),
    new THREE.Vector2(0.022, 0.12),
    new THREE.Vector2(0.034, 0.24),
    new THREE.Vector2(0.024, 0.36),
    new THREE.Vector2(0.028, 1.02),
    new THREE.Vector2(0.036, 1.08),
    new THREE.Vector2(0.024, 1.15),
    new THREE.Vector2(0.022, 1.88),
    new THREE.Vector2(0.034, 1.98),
    new THREE.Vector2(0.018, 2.06),
    new THREE.Vector2(0.002, 2.10),
  ], 14));
  [-0.38, 0.38].forEach((lx) => {
    const leg = new THREE.Mesh(easelUprightGeo, mats.walnut);
    leg.position.set(lx, 0.0, 0);
    leg.rotation.z = lx > 0 ? 0.11 : -0.11;
    leg.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0), new THREE.Vector2(0.034, 0), new THREE.Vector2(0.038, 0.032), new THREE.Vector2(0.024, 0.08),
    ], 12)), mats.gold);
    cap.position.set(lx, 0.0, 0.0);
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.035, 0.007, 6, 14)), mats.gold);
    goldBand.rotation.x = Math.PI * 0.5;
    goldBand.position.set(lx * 0.72, 1.08, 0.0);
    easelFrame.add(leg, cap, goldBand);
  });
  const lowerBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.048, 0.044)), mats.walnutTrim);
  lowerBar.position.set(0, 0.38, 0);
  const lowerBarGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.016, 0.052)), mats.gold);
  lowerBarGold.position.set(0, 0.38, 0);
  const centerSpine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 1.72, 0.036)), mats.walnutTrim);
  centerSpine.position.set(0, 1.24, -0.012);
  // 巴洛克雕花山花顶冠 + 左右卷涡 + 鎏金火炬顶饰
  const topCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.072, 0.058)), mats.walnutTrim);
  topCrown.position.set(0, 2.08, 0);
  const topCrownGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.020, 0.064)), mats.gold);
  topCrownGold.position.set(0, 2.12, 0);
  const crownCrest = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.072, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), mats.gold);
  crownCrest.scale.set(1.35, 0.92, 0.42);
  crownCrest.position.set(0, 2.13, 0.012);
  const crownFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.gold);
  crownFinial.scale.set(0.82, 1.45, 0.82);
  crownFinial.position.set(0, 2.24, 0.008);

  // 倒角雕刻胡桃木画托 + 鎏金饰边 + 皇家蓝天鹅绒护垫 + 两端车花黄铜球饰 + 棘齿调节托架
  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.060, 0.145)), mats.walnut);
  ledge.position.set(0, 0.98, 0.068);
  const ledgeTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.20, 0.016, 0.155)), mats.gold);
  ledgeTrim.position.set(0, 0.955, 0.068);
  const ledgePad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 0.016, 0.098)), mats.velvetBlue);
  ledgePad.position.set(0, 1.016, 0.068);
  [-0.59, 0.59].forEach((fx) => {
    const fin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 10, 10)), mats.gold);
    fin.position.set(fx, 0.98, 0.068);
    easelFrame.add(fin);
  });
  [-0.22, 0.22].forEach((cx) => {
    const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.09, 0.09)), mats.agedBrass);
    bracket.position.set(cx, 0.92, 0.04);
    easelFrame.add(bracket);
  });
  easelFrame.add(lowerBar, lowerBarGold, centerSpine, topCrown, topCrownGold, crownCrest, crownFinial, ledge, ledgeTrim, ledgePad);

  // 紧凑后撑腿（高度 1.66m、倾角 +0.17rad、底脚落于 local z=-0.44 -> 世界 (4.12,-2.38)，零撞后墙/柱础/右花瓮！）
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 1.66, 12)), mats.walnut);
  backLeg.position.set(0, 0.83, -0.30);
  backLeg.rotation.x = 0.17;
  backLeg.castShadow = true;
  const backLegCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.075, 10)), mats.gold);
  backLegCap.position.set(0, 0.038, -0.44);
  const backHinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.076, 0.064, 0.078)), mats.agedBrass);
  backHinge.position.set(0, 1.64, -0.18);
  const brace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 8)), mats.agedBrass);
  brace.rotation.x = Math.PI * 0.5;
  brace.position.set(0, 0.38, -0.20);
  duchessEasel.add(backLeg, backLegCap, backHinge, brace);

  const initialPortraitAge = (ctx && ctx.env && ctx.env.age != null)
    ? ctx.env.age
    : (ctx && ctx.age != null ? ctx.age : undefined);
  let currentHeroPortraitKey = (worldTex && typeof worldTex.getAgePortraitKey === 'function')
    ? worldTex.getAgePortraitKey(initialPortraitAge, 'hallway')
    : 'painting_sisters_trio';
  const heroPortrait = buildMuseumBaroquePainting({
    artKey: currentHeroPortraitKey,
    canvasW: 0.96,
    canvasH: 0.64,
    withPointLight: !isSoftware,
  });
  heroPortrait.group.position.set(0, 1.48, 0.052);
  easelFrame.add(heroPortrait.group);

  const duchessAuraMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const duchessAura = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.32, 1.02)), duchessAuraMat);
  duchessAura.position.set(0, 1.48, 0.165);
  easelFrame.add(duchessAura);

  duchessEasel.add(easelFrame);
  group.add(duchessEasel);

  // ② 东翼空墙静物油画（严密贴合 z=-3.41 实墙零浮空，已彻底删除二层 4 幅被皇家蓝旗遮挡的叠罗汉画框！）
  const eastStillLife = buildMuseumBaroquePainting({
    artKey: 'painting_gallery_stilllife',
    canvasW: 1.24,
    canvasH: 1.36,
    withPointLight: false,
    wallMounted: true,
  });
  eastStillLife.group.position.set(24.25, 3.12, -3.384);
  group.add(eastStillLife.group);
  const wallPaintings = [heroPortrait, eastStillLife];

  // =========================================================================
  // 2. 胡桃木雕花边几陈设组（中央英雄茶叙家谱边几 + 东西两翼靠墙半圆胡桃木边几）
  //    陈设：雪瓷银边茶具组 + 公爵家谱典籍与翻开手稿 + 青花雪瓷高脚白玫瑰银叶花瓶
  // =========================================================================

  // 2A. 中央画廊英雄级雕花胡桃木边几（精修高度 0.78m，heroTeaSet 升至 scale=1.0 与精简书堆 0.56 / 花瓶 0.80 比例 100% 协调！）
  const heroConsole = createCarvedWalnutConsole({
    mode: 'salon',
    width: 2.02,
    depth: 0.72,
    height: 0.78,
  });
  heroConsole.group.position.set(1.65, 0, 2.52);

  // 左侧：雪瓷银边下午茶具组（scale 升至 1.0 彻底告别顶针茶杯！）
  const heroTeaSet = H.createTeaServiceSet(tracker, {
    scale: 1.0,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xd8e4f4, // 典雅冷银白金镶边
    accentBlue: 0x1658eb,
  });
  heroTeaSet.position.set(-0.54, heroConsole.surfaceY, 0.01);
  heroConsole.group.add(heroTeaSet);

  // 中央：公爵家谱典籍与翻开的谱系手稿（协调书本比例 scale=0.56）
  const heroBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.56,
    seed: 3,
    withShadow: true,
  });
  heroBooks.position.set(0.14, heroConsole.surfaceY, 0.03);
  heroConsole.group.add(heroBooks);

  // 右侧：青花/雪瓷高脚花瓶插白玫瑰与银叶簇（协调比例 scale=0.80）
  const heroVase = createPorcelainRoseVase({ scale: 0.80, seed: 11 });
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
    scale: 0.86,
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
    scale: 0.52,
    seed: 9,
    withShadow: true,
  });
  eastBooks.position.set(0.16, eastDemilune.surfaceY, 0.32);
  eastDemilune.group.add(eastBooks);

  const eastVase = createPorcelainRoseVase({ scale: 0.78, seed: 23 });
  eastVase.position.set(0.50, eastDemilune.surfaceY, 0.24);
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

  const westVase = createPorcelainRoseVase({ scale: 0.76, seed: 31 });
  westVase.position.set(-0.18, westDemilune.surfaceY, 0.21);
  westDemilune.group.add(westVase);

  const westBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.50,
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
  // 2E. R5 西翼英雄级精密机械浑天仪：维斯特利亚「北境霜星浑天仪」（对标 Obs-RefBenchmarks-1）
  //     - 阶梯暗枪灰 + 拉丝黄铜机械甲板与倒角六角螺栓（ExtrudeGeometry）
  //     - 3 枚精确啮合斜角正齿轮（18T : 12T : 10T，含辐条镂空与倒角，严格按齿数反比联动）
  //     - 4 层古铜黄铜 (#B8964E) 与烤蓝精钢 (#232D3F) 交替刻齿万向环（径向刻度凸耳 + 轴销轴承套）
  //     - 发光霜晶核心外围暗金属测地线立体线框笼（InstancedMesh 120 撑杆 + 42 铆钉，零额外 PointLight）
  // =========================================================================
  const armillaryGroup = new THREE.Group();
  armillaryGroup.name = 'hallway_props_frost_armillary';
  armillaryGroup.position.set(-8.95, 0, 2.38);
  armillaryGroup.rotation.y = 0.28;
  armillaryGroup.scale.setScalar(0.88);
  group.add(armillaryGroup);

  // 落地羽化主体阴影（配后续 4 枚调平底脚精准 Contact AO，彻底消除浮空感）
  armillaryGroup.add(createSoftShadow({
    w: 1.40,
    d: 1.40,
    opacity: 0.30,
    y: 0.008,
    shape: 'oval',
  }));

  // 精密机械辅助几何构造器（全部纳入 tracker 托管）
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

  // 倒角六角螺栓几何体（立于 +Y，底面精确位于 y=0）
  function buildChamferedHexBoltGeo(radius = 0.015, height = 0.012, bevel = 0.0028) {
    const sh = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: height,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 4,
    });
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, bevel, 0);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  // 精密斜角正齿轮构造器（ExtrudeGeometry 渐开线齿廓 + 倒角 + 辐条扇形/圆孔镂空，平铺于 XZ 面中心 y=0）
  function buildSpurGearGeo({
    teeth = 18,
    moduleSize = 0.0135,
    thickness = 0.018,
    bevel = 0.0026,
    hubR = 0.036,
    rimInnerR = 0.090,
    cutoutMode = 'sector', // 'sector' | 'holes'
    cutoutCount = 6,
  }) {
    const rPitch = (moduleSize * teeth) * 0.5;
    const rTip = rPitch + moduleSize * 0.80;
    const rRoot = rPitch - moduleSize * 1.05;
    const step = (Math.PI * 2) / teeth;
    const sh = new THREE.Shape();

    for (let i = 0; i < teeth; i++) {
      const c = i * step;
      const pts = [
        [c - step * 0.44, rRoot],
        [c - step * 0.27, rRoot],
        [c - step * 0.20, rPitch],
        [c - step * 0.11, rTip],
        [c + step * 0.11, rTip],
        [c + step * 0.20, rPitch],
        [c + step * 0.27, rRoot],
      ];
      for (let j = 0; j < pts.length; j++) {
        const ang = pts[j][0];
        const rad = pts[j][1];
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0 && j === 0) sh.moveTo(px, py);
        else sh.lineTo(px, py);
      }
    }
    sh.closePath();

    // 辐条镂空孔洞（严格顺时针 CW，避免倒角挤压自交）
    if (cutoutMode === 'sector' && rimInnerR - hubR > 0.022 && cutoutCount >= 3) {
      const secStep = (Math.PI * 2) / cutoutCount;
      const halfSpokeAng = Math.min(0.20, secStep * 0.22);
      const arcSegs = 6;
      for (let k = 0; k < cutoutCount; k++) {
        const a0 = k * secStep + halfSpokeAng;
        const a1 = (k + 1) * secStep - halfSpokeAng;
        if (a1 - a0 < 0.14) continue;
        const hole = new THREE.Path();
        for (let s = arcSegs; s >= 0; s--) {
          const a = a0 + (a1 - a0) * (s / arcSegs);
          const px = Math.cos(a) * rimInnerR;
          const py = Math.sin(a) * rimInnerR;
          if (s === arcSegs) hole.moveTo(px, py);
          else hole.lineTo(px, py);
        }
        for (let s = 0; s <= arcSegs; s++) {
          const a = a0 + (a1 - a0) * (s / arcSegs);
          hole.lineTo(Math.cos(a) * hubR, Math.sin(a) * hubR);
        }
        hole.closePath();
        sh.holes.push(hole);
      }
    } else if (cutoutMode === 'holes' && rimInnerR - hubR > 0.016 && cutoutCount >= 3) {
      const midR = (hubR + rimInnerR) * 0.5;
      const holeR = Math.min((rimInnerR - hubR) * 0.34, (Math.PI * midR) / cutoutCount * 0.52);
      if (holeR > 0.005) {
        for (let k = 0; k < cutoutCount; k++) {
          const a = (k / cutoutCount) * Math.PI * 2;
          const hole = new THREE.Path();
          hole.absarc(Math.cos(a) * midR, Math.sin(a) * midR, holeR, 0, Math.PI * 2, true);
          sh.holes.push(hole);
        }
      }
    }

    const g = new THREE.ExtrudeGeometry(sh, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.82,
      bevelSegments: 2,
      curveSegments: 8,
    });
    g.translate(0, 0, -thickness * 0.5);
    g.rotateX(Math.PI * 0.5);
    g.computeVertexNormals();
    return { geo: tracker.geo(g), rPitch, rTip, rRoot };
  }

  // 倒角带刻齿径向凸耳与轴销轴承套的万向环构造器（默认立于 XY 面，中心原点）
  const gimbalLugMajorGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.016, 0.020));
  const gimbalLugMinorGeo = tracker.geo(new THREE.BoxGeometry(0.009, 0.011, 0.015));
  const axleCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.012, 12));
  const axleCapGeo = buildChamferedHexBoltGeo(0.0095, 0.007, 0.0018);

  function buildNotchedGimbalRing({
    rIn,
    rOut,
    depth = 0.020,
    bevel = 0.0028,
    ringMat,
    lugMat,
    lugCount = 20,
    pinAxis = null, // 'x' | 'y' | null
    parentRIn = 0,
    pinMat = null,
    skipPinAngles = false,
  }) {
    const rg = new THREE.Group();
    const sh = new THREE.Shape();
    sh.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
    sh.holes.push(hole);

    const ringGeo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 48,
    }));
    ringGeo.translate(0, 0, -depth * 0.5);
    ringGeo.computeVertexNormals();
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.castShadow = true;
    rg.add(ringMesh);

    // 径向刻度凸耳（交替主刻度/副刻度，避开轴销孔位）
    const lugR = rOut + 0.0065;
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      if (skipPinAngles && pinAxis === 'x' && (Math.abs(Math.sin(a)) < 0.14)) continue;
      if (skipPinAngles && pinAxis === 'y' && (Math.abs(Math.cos(a)) < 0.14)) continue;
      const isMajor = (i % 2 === 0);
      const lug = new THREE.Mesh(isMajor ? gimbalLugMajorGeo : gimbalLugMinorGeo, lugMat);
      lug.position.set(Math.cos(a) * lugR, Math.sin(a) * lugR, 0);
      lug.rotation.z = a - Math.PI * 0.5;
      rg.add(lug);
    }

    // 对称精密万向轴销 + 轴承套筒（严格搭接子环外缘 rOut 至父环内缘 parentRIn）
    if (pinAxis && parentRIn > rOut + 0.004) {
      const span = parentRIn - rOut + 0.008;
      const pinGeo = tracker.geo(new THREE.CylinderGeometry(0.0072, 0.0072, span, 10));
      const midR = (rOut + parentRIn) * 0.5;
      const pMat = pinMat || lugMat;
      for (let side = -1; side <= 1; side += 2) {
        const pin = new THREE.Mesh(pinGeo, pMat);
        const colInner = new THREE.Mesh(axleCollarGeo, mats.darkBronzeBolt);
        const colOuter = new THREE.Mesh(axleCollarGeo, mats.darkBronzeBolt);
        const cap = new THREE.Mesh(axleCapGeo, pMat);
        if (pinAxis === 'x') {
          pin.rotation.z = Math.PI * 0.5;
          pin.position.set(side * midR, 0, 0);
          colInner.rotation.z = Math.PI * 0.5;
          colInner.position.set(side * (rOut + 0.005), 0, 0);
          colOuter.rotation.z = Math.PI * 0.5;
          colOuter.position.set(side * (parentRIn - 0.004), 0, 0);
          cap.rotation.z = -side * Math.PI * 0.5;
          cap.position.set(side * (parentRIn + 0.002), 0, 0);
        } else {
          pin.position.set(0, side * midR, 0);
          colInner.position.set(0, side * (rOut + 0.005), 0);
          colOuter.position.set(0, side * (parentRIn - 0.004), 0);
          cap.rotation.z = side > 0 ? 0 : Math.PI;
          cap.position.set(0, side * (parentRIn + 0.002), 0);
        }
        rg.add(pin, colInner, colOuter, cap);
      }
    }

    return rg;
  }

  // -------------------------------------------------------------------------
  // A. 阶梯雪瓷底座 + 暗枪灰/拉丝黄铜精密机械甲板 + 倒角六角螺栓（y = 0.00..0.30）
  // -------------------------------------------------------------------------
  const boltLgGeo = buildChamferedHexBoltGeo(0.0155, 0.013, 0.0028);
  const boltSmGeo = buildChamferedHexBoltGeo(0.0115, 0.010, 0.0022);
  const washerLgGeo = tracker.geo(new THREE.CylinderGeometry(0.021, 0.022, 0.0045, 12));
  const washerSmGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.017, 0.0038, 12));

  // 4 枚精密机械黄铜调平底脚（底盘垫片 + 暗枪灰调节螺套 + 黄铜球节）
  const footPadGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.064, 0.018, 16));
  const footCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.050, 0.018, 14));
  const footKnuckleGeo = tracker.geo(new THREE.SphereGeometry(0.042, 12, 10));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const fx = Math.cos(a) * 0.43;
    const fz = Math.sin(a) * 0.43;
    const pad = new THREE.Mesh(footPadGeo, mats.antiqueBrass);
    pad.position.set(fx, 0.009, fz);
    const col = new THREE.Mesh(footCollarGeo, mats.darkGunmetal);
    col.position.set(fx, 0.025, fz);
    const knu = new THREE.Mesh(footKnuckleGeo, mats.brushedBrass);
    knu.scale.set(1.0, 0.68, 1.0);
    knu.position.set(fx, 0.040, fz);
    const footAo = createSoftShadow({ w: 0.22, d: 0.22, opacity: 0.40, y: 0.012, shape: 'oval', renderOrder: 4 });
    footAo.position.set(fx, 0.012, fz);
    armillaryGroup.add(pad, col, knu, footAo);
  }

  // 第一级：哑缎雪瓷八角石基座（y = 0.030..0.156）
  const armPlinthLow = new THREE.Mesh(buildExtrudedPlanGeo(makeOctagonShape(0.46), 0.096, 0.015), mats.snowMarble);
  armPlinthLow.position.y = 0.141;
  armPlinthLow.castShadow = true;
  armPlinthLow.receiveShadow = true;

  // 第二级：暗枪灰阶梯机械底盘 + 八角斜边上甲板（y = 0.152..0.252）
  const armDeckLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.405, 0.428, 0.068, 24)), mats.darkGunmetal);
  armDeckLow.position.y = 0.186;
  armDeckLow.castShadow = true;
  armDeckLow.receiveShadow = true;
  const armDeckOct = new THREE.Mesh(buildExtrudedPlanGeo(makeOctagonShape(0.376), 0.022, 0.009), mats.darkGunmetal);
  armDeckOct.position.y = 0.243;
  armDeckOct.receiveShadow = true;

  // 第三级：拉丝黄铜环形压板 + 烤蓝精钢内嵌凹盘 + 双道黄铜倒角环（y = 0.250..0.288）
  const armDeckBrass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.348, 0.362, 0.022, 32)), mats.brushedBrass);
  armDeckBrass.position.y = 0.262;
  const armDeckInlay = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.286, 0.292, 0.014, 32)), mats.bluedSteel);
  armDeckInlay.position.y = 0.278;
  const armDeckOuterRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.354, 0.012, 10, 36)), mats.antiqueBrass);
  armDeckOuterRing.rotation.x = Math.PI * 0.5;
  armDeckOuterRing.position.y = 0.271;
  const armDeckInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.292, 0.009, 8, 32)), mats.brushedBrass);
  armDeckInnerRing.rotation.x = Math.PI * 0.5;
  armDeckInnerRing.position.y = 0.284;
  armillaryGroup.add(armPlinthLow, armDeckLow, armDeckOct, armDeckBrass, armDeckInlay, armDeckOuterRing, armDeckInnerRing);

  // 下甲板 8 枚倒角六角螺栓 + 垫圈
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const bx = Math.cos(a) * 0.326;
    const bz = Math.sin(a) * 0.326;
    const wash = new THREE.Mesh(washerLgGeo, mats.antiqueBrass);
    wash.position.set(bx, 0.275, bz);
    const bolt = new THREE.Mesh(boltLgGeo, mats.darkBronzeBolt);
    bolt.position.set(bx, 0.277, bz);
    bolt.rotation.y = a;
    armillaryGroup.add(wash, bolt);
  }

  // -------------------------------------------------------------------------
  // B. 车削暗枪灰立柱 + 4 根拉丝黄铜结构拉杆 + 上层精密齿轮甲板（y = 0.28..1.093）
  // -------------------------------------------------------------------------
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.215, 0.0),
    new THREE.Vector2(0.200, 0.045),
    new THREE.Vector2(0.130, 0.095),
    new THREE.Vector2(0.096, 0.180),
    new THREE.Vector2(0.148, 0.330),
    new THREE.Vector2(0.162, 0.420),
    new THREE.Vector2(0.118, 0.525),
    new THREE.Vector2(0.088, 0.610),
    new THREE.Vector2(0.140, 0.690),
    new THREE.Vector2(0.190, 0.740),
    new THREE.Vector2(0.002, 0.745),
  ];
  const pedShaft = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 24)), mats.darkGunmetal);
  pedShaft.position.y = 0.282;
  pedShaft.castShadow = true;
  const pedWaistBrass = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.164, 0.015, 10, 28)), mats.brushedBrass);
  pedWaistBrass.rotation.x = Math.PI * 0.5;
  pedWaistBrass.position.y = 0.702;
  const pedNeckBrass = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.096, 0.013, 8, 24)), mats.antiqueBrass);
  pedNeckBrass.rotation.x = Math.PI * 0.5;
  pedNeckBrass.position.y = 0.892;
  const pedBaseCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.014, 8, 28)), mats.antiqueBrass);
  pedBaseCollar.rotation.x = Math.PI * 0.5;
  pedBaseCollar.position.y = 0.302;
  armillaryGroup.add(pedShaft, pedWaistBrass, pedNeckBrass, pedBaseCollar);

  // 4 根拉丝黄铜结构拉杆（连接下甲板至上齿轮甲板，两端带倒角锁紧螺母）
  const tieRodGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.76, 10));
  const tieCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 6));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rx = Math.cos(a) * 0.195;
    const rz = Math.sin(a) * 0.195;
    const rod = new THREE.Mesh(tieRodGeo, mats.brushedBrass);
    rod.position.set(rx, 0.66, rz);
    const nutBot = new THREE.Mesh(tieCollarGeo, mats.darkBronzeBolt);
    nutBot.position.set(rx, 0.296, rz);
    const nutTop = new THREE.Mesh(tieCollarGeo, mats.darkBronzeBolt);
    nutTop.position.set(rx, 1.022, rz);
    armillaryGroup.add(rod, nutBot, nutTop);
  }

  // 上层阶梯暗枪灰 + 拉丝黄铜齿轮甲板（顶部精密平面 y = 1.093）
  const gearDeckFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.302, 0.242, 0.034, 32)), mats.darkGunmetal);
  gearDeckFlange.position.y = 1.036;
  const gearDeckMain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.328, 0.340, 0.036, 32)), mats.darkGunmetal);
  gearDeckMain.position.y = 1.068;
  gearDeckMain.castShadow = true;
  gearDeckMain.receiveShadow = true;
  const gearDeckBrassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.332, 0.013, 10, 36)), mats.brushedBrass);
  gearDeckBrassRim.rotation.x = Math.PI * 0.5;
  gearDeckBrassRim.position.y = 1.084;
  const gearDeckBrassPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.320, 0.322, 0.007, 32)), mats.brushedBrass);
  gearDeckBrassPlate.position.y = 1.087;
  const gearDeckWell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.288, 0.290, 0.008, 32)), mats.bluedSteel);
  gearDeckWell.position.y = 1.091;
  armillaryGroup.add(gearDeckFlange, gearDeckMain, gearDeckBrassRim, gearDeckBrassPlate, gearDeckWell);

  // 上层齿轮甲板外缘 12 枚倒角六角螺栓 + 垫圈（R = 0.306）
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const bx = Math.cos(a) * 0.306;
    const bz = Math.sin(a) * 0.306;
    const wash = new THREE.Mesh(washerSmGeo, mats.antiqueBrass);
    wash.position.set(bx, 1.092, bz);
    const bolt = new THREE.Mesh(boltSmGeo, mats.darkBronzeBolt);
    bolt.position.set(bx, 1.094, bz);
    bolt.rotation.y = a;
    armillaryGroup.add(wash, bolt);
  }

  // -------------------------------------------------------------------------
  // C. 3 枚精确啮合斜角正齿轮（ExtrudeGeometry 倒角 + 辐条镂空，齿数 18 : 12 : 10 反比传动）
  // -------------------------------------------------------------------------
  const gearModule = 0.0135;
  const gearY = 1.116;
  const gearTeethA = 18;
  const gearTeethB = 12;
  const gearTeethC = 10;

  const gearSpecA = buildSpurGearGeo({
    teeth: gearTeethA,
    moduleSize: gearModule,
    thickness: 0.019,
    bevel: 0.0028,
    hubR: 0.036,
    rimInnerR: 0.089,
    cutoutMode: 'sector',
    cutoutCount: 6,
  });
  const gearSpecB = buildSpurGearGeo({
    teeth: gearTeethB,
    moduleSize: gearModule,
    thickness: 0.019,
    bevel: 0.0026,
    hubR: 0.022,
    rimInnerR: 0.052,
    cutoutMode: 'sector',
    cutoutCount: 4,
  });
  const gearSpecC = buildSpurGearGeo({
    teeth: gearTeethC,
    moduleSize: gearModule,
    thickness: 0.019,
    bevel: 0.0025,
    hubR: 0.018,
    rimInnerR: 0.040,
    cutoutMode: 'holes',
    cutoutCount: 4,
  });

  // 中心主动大齿轮 A（拉丝黄铜，18 齿，位于正中驱动子午环主轴）
  const gearGroupA = new THREE.Group();
  gearGroupA.position.set(0, gearY, 0);
  const gearMeshA = new THREE.Mesh(gearSpecA.geo, mats.brushedBrass);
  gearMeshA.castShadow = true;
  const gearHubA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.034, 18)), mats.darkGunmetal);
  gearHubA.position.y = 0.008;
  const gearBossCapA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.024, 14)), mats.antiqueBrass);
  gearBossCapA.position.y = 0.030;
  gearGroupA.add(gearMeshA, gearHubA, gearBossCapA);
  armillaryGroup.add(gearGroupA);

  // 前右啮合中齿轮 B（古铜黄铜 #B8964E，12 齿，精确中心距 D_AB = rPitchA + rPitchB）
  const gearAngleB = 0.55;
  const gearDistAB = gearSpecA.rPitch + gearSpecB.rPitch;
  const gearPhaseB0 = (Math.PI - gearTeethA * gearAngleB) / gearTeethB - gearAngleB - Math.PI;
  const gearBx = Math.cos(gearAngleB) * gearDistAB;
  const gearBz = Math.sin(gearAngleB) * gearDistAB;
  const gearGroupB = new THREE.Group();
  gearGroupB.position.set(gearBx, gearY, gearBz);
  gearGroupB.rotation.y = gearPhaseB0;
  const gearMeshB = new THREE.Mesh(gearSpecB.geo, mats.antiqueBrass);
  gearMeshB.castShadow = true;
  const gearHubB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.028, 14)), mats.darkGunmetal);
  gearHubB.position.y = 0.005;
  const gearNutB = new THREE.Mesh(boltSmGeo, mats.brushedBrass);
  gearNutB.position.y = 0.019;
  gearGroupB.add(gearMeshB, gearHubB, gearNutB);
  // 齿轮 B 固定承托轴柱
  const gearPostB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.026, 12)), mats.darkBronzeBolt);
  gearPostB.position.set(gearBx, 1.104, gearBz);
  armillaryGroup.add(gearGroupB, gearPostB);

  // 前左啮合小齿轮 C（烤蓝精钢 #232D3F，10 齿，精确中心距 D_AC = rPitchA + rPitchC）
  const gearAngleC = Math.PI - 0.55;
  const gearDistAC = gearSpecA.rPitch + gearSpecC.rPitch;
  const gearPhaseC0 = (Math.PI - gearTeethA * gearAngleC) / gearTeethC - gearAngleC - Math.PI;
  const gearCx = Math.cos(gearAngleC) * gearDistAC;
  const gearCz = Math.sin(gearAngleC) * gearDistAC;
  const gearGroupC = new THREE.Group();
  gearGroupC.position.set(gearCx, gearY, gearCz);
  gearGroupC.rotation.y = gearPhaseC0;
  const gearMeshC = new THREE.Mesh(gearSpecC.geo, mats.bluedSteel);
  gearMeshC.castShadow = true;
  const gearHubC = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.026, 14)), mats.antiqueBrass);
  gearHubC.position.y = 0.005;
  const gearNutC = new THREE.Mesh(boltSmGeo, mats.darkBronzeBolt);
  gearNutC.position.y = 0.018;
  gearGroupC.add(gearMeshC, gearHubC, gearNutC);
  const gearPostC = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.014, 0.026, 12)), mats.darkBronzeBolt);
  gearPostC.position.set(gearCx, 1.104, gearCz);
  armillaryGroup.add(gearGroupC, gearPostC);

  // -------------------------------------------------------------------------
  // D. 4 根外扩弧形精密承托支架 + 刻齿地平星盘（armCenterY = 1.66，彻底避开 3 枚齿轮！）
  // -------------------------------------------------------------------------
  const armCenterY = 1.66;
  const bracketGeo = tracker.geo(new THREE.BoxGeometry(0.048, 0.036, 0.058));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.322, 1.074, sa * 0.322),
      new THREE.Vector3(ca * 0.455, 1.240, sa * 0.455),
      new THREE.Vector3(ca * 0.540, 1.470, sa * 0.540),
      new THREE.Vector3(ca * 0.542, armCenterY - 0.022, sa * 0.542),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 16, 0.017, 10, false)), mats.antiqueBrass);
    armMesh.castShadow = true;
    const footBracket = new THREE.Mesh(bracketGeo, mats.darkGunmetal);
    footBracket.position.set(ca * 0.322, 1.084, sa * 0.322);
    footBracket.rotation.y = -a;
    const topBracket = new THREE.Mesh(bracketGeo, mats.darkGunmetal);
    topBracket.position.set(ca * 0.542, armCenterY - 0.020, sa * 0.542);
    topBracket.rotation.y = -a;
    const topBolt = new THREE.Mesh(boltSmGeo, mats.brushedBrass);
    topBolt.position.set(ca * 0.542, armCenterY + 0.008, sa * 0.542);
    armillaryGroup.add(armMesh, footBracket, topBracket, topBolt);
  }

  // 水平刻齿赤道星盘（古铜黄铜外圈 + 烤蓝精钢内圈 + 24 枚径向刻度凸耳 + 微自发光几何星盘纹面防背光暗沉）
  const horizonDialTex = makeArmillaryDialTex();
  const horizonDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: horizonDialTex,
    ...(horizonDialTex ? { emissiveMap: horizonDialTex } : {}),
    emissive: new THREE.Color(0x9ec5f0),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.58,
    side: THREE.DoubleSide,
  }));
  const horizonRingMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.488, 0.585, 48)), horizonDialMat);
  horizonRingMesh.rotation.x = -Math.PI * 0.5;
  horizonRingMesh.position.y = armCenterY;
  const horizonRimOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.586, 0.018, 10, 48)), mats.antiqueBrass);
  horizonRimOuter.rotation.x = Math.PI * 0.5;
  horizonRimOuter.position.y = armCenterY;
  const horizonRimInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.488, 0.013, 10, 42)), mats.bluedSteel);
  horizonRimInner.rotation.x = Math.PI * 0.5;
  horizonRimInner.position.y = armCenterY;
  armillaryGroup.add(horizonRingMesh, horizonRimOuter, horizonRimInner);

  // 地平环外缘 24 枚径向刻度凸耳
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const isMajor = (i % 2 === 0);
    const hLug = new THREE.Mesh(isMajor ? gimbalLugMajorGeo : gimbalLugMinorGeo, isMajor ? mats.brushedBrass : mats.bluedSteel);
    hLug.position.set(Math.cos(a) * 0.604, armCenterY, Math.sin(a) * 0.604);
    hLug.rotation.order = 'YXZ';
    hLug.rotation.set(Math.PI * 0.5, Math.PI * 0.5 - a, 0);
    armillaryGroup.add(hLug);
  }

  // -------------------------------------------------------------------------
  // E. 4 层古铜黄铜 (#B8964E) & 烤蓝精钢 (#232D3F) 交替刻齿万向环（嵌套轴销真实咬合！）
  // -------------------------------------------------------------------------
  const armSpherePivot = new THREE.Group();
  armSpherePivot.position.set(0, armCenterY, 0);
  armillaryGroup.add(armSpherePivot);

  // 第 1 环：外子午万向环（古铜黄铜 #B8964E，rIn=0.420, rOut=0.456，南轴直连中心大齿轮 A！）
  const meridianGroup = new THREE.Group();
  const meridianRingNode = buildNotchedGimbalRing({
    rIn: 0.420,
    rOut: 0.456,
    depth: 0.022,
    bevel: 0.003,
    ringMat: mats.antiqueBrass,
    lugMat: mats.bluedSteel,
    lugCount: 24,
    pinAxis: null,
  });
  const southDriveSpindle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.12, 12)), mats.bluedSteel);
  southDriveSpindle.position.set(0, -0.495, 0);
  const southSpindleCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.024, 14)), mats.brushedBrass);
  southSpindleCollar.position.set(0, -0.456, 0);
  const northCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.018, 0.028, 14)), mats.brushedBrass);
  northCollar.position.set(0, 0.464, 0);
  const northFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 0)), mats.armillaryCrystal);
  northFinial.position.set(0, 0.526, 0);
  northFinial.scale.set(0.72, 1.42, 0.72);
  meridianGroup.add(meridianRingNode, southDriveSpindle, southSpindleCollar, northCollar, northFinial);
  armSpherePivot.add(meridianGroup);

  // 第 2 环：二分二至副环（烤蓝精钢 #232D3F，rIn=0.362, rOut=0.396，X 轴黄铜轴销直连第 1 环！）
  const colureGroup = new THREE.Group();
  colureGroup.rotation.x = 0.34;
  const colureRingNode = buildNotchedGimbalRing({
    rIn: 0.362,
    rOut: 0.396,
    depth: 0.020,
    bevel: 0.0028,
    ringMat: mats.bluedSteel,
    lugMat: mats.antiqueBrass,
    lugCount: 20,
    pinAxis: 'x',
    parentRIn: 0.420,
    pinMat: mats.brushedBrass,
    skipPinAngles: true,
  });
  colureGroup.add(colureRingNode);
  meridianGroup.add(colureGroup);

  // 第 3 环：宽带黄道万向环（古铜黄铜 #B8964E，rIn=0.302, rOut=0.336，Y 轴烤蓝钢轴销直连第 2 环！）
  const eclipticGroup = new THREE.Group();
  const eclipticRingNode = buildNotchedGimbalRing({
    rIn: 0.302,
    rOut: 0.336,
    depth: 0.036,
    bevel: 0.0030,
    ringMat: mats.antiqueBrass,
    lugMat: mats.bluedSteel,
    lugCount: 16,
    pinAxis: 'y',
    parentRIn: 0.362,
    pinMat: mats.bluedSteel,
    skipPinAngles: true,
  });
  const eclipticBeadFront = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.320, 0.007, 8, 36)), mats.brushedBrass);
  eclipticBeadFront.position.z = 0.020;
  const eclipticBeadBack = eclipticBeadFront.clone();
  eclipticBeadBack.position.z = -0.020;
  eclipticGroup.add(eclipticRingNode, eclipticBeadFront, eclipticBeadBack);
  const starStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.013, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const stud = new THREE.Mesh(starStudGeo, mats.polishedSilver);
    stud.position.set(Math.cos(a) * 0.320, Math.sin(a) * 0.320, 0.021);
    const studB = new THREE.Mesh(starStudGeo, mats.polishedSilver);
    studB.position.set(Math.cos(a) * 0.320, Math.sin(a) * 0.320, -0.021);
    eclipticGroup.add(stud, studB);
  }
  colureGroup.add(eclipticGroup);

  // 第 4 环：内层星轨万向环（烤蓝精钢 #232D3F，rIn=0.236, rOut=0.264，X 轴古铜黄铜轴销直连第 3 环！）
  const innerOrbitGroup = new THREE.Group();
  innerOrbitGroup.rotation.x = 0.55;
  const innerRingNode = buildNotchedGimbalRing({
    rIn: 0.236,
    rOut: 0.264,
    depth: 0.017,
    bevel: 0.0025,
    ringMat: mats.bluedSteel,
    lugMat: mats.brushedBrass,
    lugCount: 12,
    pinAxis: 'x',
    parentRIn: 0.302,
    pinMat: mats.antiqueBrass,
    skipPinAngles: true,
  });
  innerOrbitGroup.add(innerRingNode);
  const orbiterBeads = [];
  const beadGeo = tracker.geo(new THREE.SphereGeometry(0.020, 12, 10));
  const beadSpecs = [
    { r: 0.214, y: 0.0, spd: 0.85, phase: 0.0, mat: mats.polishedSilver },
    { r: 0.190, y: 0.048, spd: -1.15, phase: 2.1, mat: mats.brushedBrass },
    { r: 0.168, y: -0.042, spd: 1.45, phase: 4.2, mat: mats.armillaryCrystal },
  ];
  for (let i = 0; i < beadSpecs.length; i++) {
    const bs = beadSpecs[i];
    const bm = new THREE.Mesh(beadGeo, bs.mat);
    innerOrbitGroup.add(bm);
    orbiterBeads.push({ mesh: bm, r: bs.r, y: bs.y, spd: bs.spd, phase: bs.phase });
  }
  eclipticGroup.add(innerOrbitGroup);

  // -------------------------------------------------------------------------
  // F. 暗金属测地线立体线框笼（InstancedMesh 120 撑杆 + 42 铜铆钉）环绕发光霜晶核心（零 PointLight）
  // -------------------------------------------------------------------------
  const armCoreCageGroup = new THREE.Group();
  {
    const cageRadius = 0.130;
    const refIco = new THREE.IcosahedronGeometry(cageRadius, 1);
    const posAttr = refIco.attributes.position;
    const vertMap = new Map();
    const uniqueVerts = [];
    const edgeSet = new Set();
    const edgePairs = [];

    function getVertIndex(x, y, z) {
      const key = `${Math.round(x * 10000)},${Math.round(y * 10000)},${Math.round(z * 10000)}`;
      let idx = vertMap.get(key);
      if (idx === undefined) {
        idx = uniqueVerts.length;
        uniqueVerts.push(new THREE.Vector3(x, y, z));
        vertMap.set(key, idx);
      }
      return idx;
    }

    for (let i = 0; i < posAttr.count; i += 3) {
      const ia = getVertIndex(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
      const ib = getVertIndex(posAttr.getX(i + 1), posAttr.getY(i + 1), posAttr.getZ(i + 1));
      const ic = getVertIndex(posAttr.getX(i + 2), posAttr.getY(i + 2), posAttr.getZ(i + 2));
      const triEdges = [[ia, ib], [ib, ic], [ic, ia]];
      for (let e = 0; e < 3; e++) {
        const u = Math.min(triEdges[e][0], triEdges[e][1]);
        const v = Math.max(triEdges[e][0], triEdges[e][1]);
        const ek = `${u}_${v}`;
        if (!edgeSet.has(ek)) {
          edgeSet.add(ek);
          edgePairs.push([u, v]);
        }
      }
    }
    refIco.dispose();

    const strutGeo = tracker.geo(new THREE.CylinderGeometry(0.0038, 0.0038, 1.0, 6));
    const strutInst = new THREE.InstancedMesh(strutGeo, mats.cageDarkMetal, edgePairs.length);
    const rivetGeo = tracker.geo(new THREE.OctahedronGeometry(0.0072, 0));
    const rivetInst = new THREE.InstancedMesh(rivetGeo, mats.antiqueBrass, uniqueVerts.length);

    const upVec = new THREE.Vector3(0, 1, 0);
    const tmpMid = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpScale = new THREE.Vector3(1, 1, 1);
    const tmpMat = new THREE.Matrix4();

    for (let i = 0; i < edgePairs.length; i++) {
      const va = uniqueVerts[edgePairs[i][0]];
      const vb = uniqueVerts[edgePairs[i][1]];
      tmpMid.addVectors(va, vb).multiplyScalar(0.5);
      tmpDir.subVectors(vb, va);
      const len = tmpDir.length();
      if (len > 1e-5) {
        tmpDir.divideScalar(len);
        tmpQuat.setFromUnitVectors(upVec, tmpDir);
        tmpScale.set(1, len, 1);
        tmpMat.compose(tmpMid, tmpQuat, tmpScale);
        strutInst.setMatrixAt(i, tmpMat);
      }
    }
    strutInst.instanceMatrix.needsUpdate = true;

    tmpQuat.identity();
    tmpScale.set(1, 1, 1);
    for (let i = 0; i < uniqueVerts.length; i++) {
      tmpMat.compose(uniqueVerts[i], tmpQuat, tmpScale);
      rivetInst.setMatrixAt(i, tmpMat);
    }
    rivetInst.instanceMatrix.needsUpdate = true;

    // 笼体双道精密暗金属子午箍带
    const cageCollarA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(cageRadius + 0.006, 0.0042, 6, 32)), mats.darkGunmetal);
    const cageCollarB = cageCollarA.clone();
    cageCollarB.rotation.x = Math.PI * 0.5;
    armCoreCageGroup.add(strutInst, rivetInst, cageCollarA, cageCollarB);
  }
  armSpherePivot.add(armCoreCageGroup);

  // 中央悬浮维斯特利亚冰晶星核 + 零 PointLight 柔和星霜辉光精灵
  const armCoreGroup = new THREE.Group();
  const armCoreOuter = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.080, 0)), mats.armillaryCrystal);
  armCoreOuter.scale.set(0.88, 1.26, 0.88);
  const armCoreInner = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.046, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe0f7ff, transparent: true, opacity: 0.94 }))
  );
  armCoreInner.scale.set(0.85, 1.22, 0.85);
  armCoreGroup.add(armCoreOuter, armCoreInner);
  armSpherePivot.add(armCoreGroup);

  const armGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0x93d5fd,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const armGlowSprite = new THREE.Sprite(armGlowMat);
  armGlowSprite.scale.set(1.16, 1.16, 1);
  armSpherePivot.add(armGlowSprite);

  // 精密霜星仪双色掠射提亮系统（温和暖金前右掠射 + 澄澈冰蓝前左掠射 + 齿轮甲板暖金微辉，彻底消除前景背光暗沉！）
  const armWarmGrazeLight = new THREE.PointLight(0xffdfa0, isSoftware ? 1.15 : 1.38, 4.4, 1.75);
  armWarmGrazeLight.name = 'hallway_armillary_warm_graze_light';
  armWarmGrazeLight.position.set(0.64, 1.44, 0.78);
  armillaryGroup.add(armWarmGrazeLight);

  let armIceGrazeLight = null;
  if (!isSoftware) {
    armIceGrazeLight = new THREE.PointLight(0x7dd3fc, 0.96, 3.6, 1.85);
    armIceGrazeLight.name = 'hallway_armillary_ice_graze_light';
    armIceGrazeLight.position.set(-0.48, 1.76, 0.58);
    armillaryGroup.add(armIceGrazeLight);
  }

  const armWarmDeckHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xffe29e,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const armWarmDeckHalo = new THREE.Sprite(armWarmDeckHaloMat);
  armWarmDeckHalo.position.set(0.14, 1.24, 0.28);
  armWarmDeckHalo.scale.set(1.05, 0.78, 1);
  armillaryGroup.add(armWarmDeckHalo);

  // 底座地面微光星霜环（互动与火夜自动联动）
  const armFloorAuraMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const armFloorAura = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.47, 0.59, 40)), armFloorAuraMat);
  armFloorAura.rotation.x = -Math.PI * 0.5;
  armFloorAura.position.y = 0.018;
  armillaryGroup.add(armFloorAura);

  // =========================================================================
  // 2F. R6 增补：两张贵宾天鹅绒长凳（x=-21.0, 14.2）旁端头雕花拉扣脚凳、折叠雪瓷蓝披肩与火漆信笺
  //     外移至 -19.22 与 12.42（与长凳端头拉出 >=0.24m 清晰净距，零穿模！）
  // =========================================================================
  const letterScatterClusters = [];
  {
    const benchSideSpecs = [
      { x: -19.22, z: 2.42, rotY: 0.16, letterX: -18.68, letterZ: 2.16, seed: 611 },
      { x: 12.42, z: 2.42, rotY: -0.18, letterX: 11.88, letterZ: 2.18, seed: 641 },
    ];
    const footLegGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0), new THREE.Vector2(0.018, 0), new THREE.Vector2(0.022, 0.025),
      new THREE.Vector2(0.014, 0.07), new THREE.Vector2(0.024, 0.14), new THREE.Vector2(0.030, 0.21), new THREE.Vector2(0.024, 0.24),
    ], 12));
    const cushionGeo = (() => {
      const g = new THREE.BoxGeometry(0.54, 0.11, 0.38, 12, 5, 8);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const nx = x / 0.27, ny = y / 0.055, nz = z / 0.19;
        const soft = Math.max(0, 1 - nx * nx * 0.65) * Math.max(0, 1 - nz * nz * 0.65);
        p.setXYZ(i, x * (1 - 0.04 * ny * ny), y + (ny > 0 ? 0.024 * soft : 0), z * (1 - 0.04 * ny * ny));
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
      return tracker.geo(g);
    })();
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

      og.add(createSoftShadow({
        w: 0.78,
        d: 0.62,
        opacity: 0.20,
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
        leg.position.set(lx, 0, lz);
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
      { x: -15.12, z: -2.16, s: 0.85, isMain: false },
      { x: -7.22, z: -2.08, s: 0.85, isMain: false },
      { x: 8.25, z: 2.28, s: 0.85, isMain: false },
      { x: 14.74, z: -2.16, s: 0.85, isMain: false },
    ];
    const oldTableXs = [-21.4, -11.1, -6.1, 8.9, 13.7];
    const replacedTables = new Set();
    let hiddenFerns = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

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
    });

    if (hiddenFerns > 0 && typeof H.createLayeredFoliageCluster === 'function') {
      // 同步玫瑰园拱门两侧花钵世界坐标 (-0.95, -2.57) 与 (+3.75, -2.57)
      const urnXs = [-0.95, 3.75];
      for (let i = 0; i < urnXs.length; i++) {
        const fg = new THREE.Group();
        fg.position.set(urnXs[i], 0.58, -2.57);
        const fernBase = H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: 'ivy',
          width: 0.58,
          height: 0.50,
          depth: 0.58,
          layers: isSoftware ? 4 : 5,
          color: 0xaed4ce,
          swayAmp: 0.018,
          withShadow: false,
          seed: 911 + i * 17,
        });
        const frostTop = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: 'frostBloom',
          width: 0.46,
          height: 0.44,
          depth: 0.46,
          layers: isSoftware ? 3 : 4,
          color: 0xeaf6ff,
          swayAmp: 0.020,
          withShadow: false,
          seed: 937 + i * 19,
        });
        frostTop.position.y = 0.12;
        fg.add(fernBase, frostTop);
        group.add(fg);
        upgradedFernClusters.push({ fernBase, frostTop, phase: i * 1.45 });
      }
    }

    replacedTables.forEach((ti) => {
      const px = oldTableXs[ti];
      const fineVase = createPorcelainRoseVase({ scale: 0.82, seed: 41 + ti * 13 });
      fineVase.position.set(px - 0.34, 0.84, -2.88);
      group.add(fineVase);
    });

    // 5 尊三足镂空圣火盆多层有机摇曳焰心 + 熔金炭心暖晕 + 极柔和暖金星火微粒（杜绝任何硬边黑点与橙色糊团！）
    const flamePlaneGeo = tracker.geo(new THREE.PlaneGeometry(0.56, 0.78, 1, 1));
    flamePlaneGeo.translate(0, 0.36, 0);
    const sparkTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

    for (let bi = 0; bi < brazierPositions.length; bi++) {
      const bp = brazierPositions[bi];
      const fg = new THREE.Group();
      fg.position.set(bp.x, 0.96 * bp.s, bp.z);
      fg.scale.setScalar(bp.s);

      const flameMat = tracker.mat(new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: bp.isMain ? 0.56 : 0.34 },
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
            // 多缕自然分叉摇曳焰舌（主焰心 + 左右轻颤小焰舌）
            float sway = (noise(vec2(p.y * 2.6 - uTime * 2.5 + uPhase, uPhase)) - 0.5) * 0.28 * p.y;
            float x = (p.x - 0.5 + sway) * 2.0;
            float n1 = noise(vec2(p.x * 4.8 + uPhase, p.y * 5.2 - uTime * 3.9));
            float n2 = noise(vec2(p.x * 9.5 - uPhase, p.y * 8.6 - uTime * 6.4));
            float turb = n1 * 0.62 + n2 * 0.38;

            float mainTaper = mix(0.84, 0.08, pow(p.y, 0.78));
            float mainRadial = abs(x) / max(0.06, mainTaper);
            float mainTongue = smoothstep(1.0, 0.14, mainRadial + (turb - 0.44) * 0.54);

            float sideL = smoothstep(0.95, 0.18, abs(x + 0.34) / max(0.08, mix(0.46, 0.06, pow(p.y, 0.65))) + (n2 - 0.42) * 0.45)
              * smoothstep(0.76, 0.18, p.y);
            float sideR = smoothstep(0.95, 0.18, abs(x - 0.32) / max(0.08, mix(0.44, 0.06, pow(p.y, 0.68))) + (n1 - 0.42) * 0.45)
              * smoothstep(0.72, 0.18, p.y);

            float shape = clamp(mainTongue + (sideL + sideR) * 0.58, 0.0, 1.0);
            float baseFade = smoothstep(0.0, 0.14, p.y);
            float tipFade = smoothstep(0.96, 0.22 + (1.0 - min(1.0, uIntensity)) * 0.30, p.y);
            float alpha = shape * baseFade * tipFade * min(1.0, uIntensity * 1.08);
            if (alpha < 0.015) discard;

            float coreMask = smoothstep(0.55, 0.05, mainRadial) * smoothstep(0.52, 0.08, p.y);
            vec3 coreCol = vec3(1.0, 0.96, 0.80);
            vec3 midCol = vec3(1.0, 0.56, 0.15);
            vec3 tipCol = vec3(0.78, 0.14, 0.04);
            vec3 col = mix(midCol, coreCol, coreMask);
            col = mix(col, tipCol, smoothstep(0.44, 0.90, p.y));
            gl_FragColor = vec4(col, alpha * 0.82);
          }
        `,
      }));

      const flamePlanes = [];
      for (let a = 0; a < 4; a++) {
        const fm = new THREE.Mesh(flamePlaneGeo, flameMat);
        fm.rotation.y = (a / 4) * Math.PI;
        fm.renderOrder = 4;
        fg.add(fm);
        flamePlanes.push(fm);
      }

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: sparkTex,
        color: 0xffa445,
        transparent: true,
        opacity: bp.isMain ? 0.28 : 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.22;
      halo.scale.set(1.05, 1.12, 1);
      fg.add(halo);

      // 柔和暖金星火微粒（Additive Sprite 替代硬几何八面体，彻底杜绝任何悬空小黑点瑕疵！）
      const sparks = [];
      for (let s = 0; s < 4; s++) {
        const sMat = tracker.mat(new THREE.SpriteMaterial({
          map: sparkTex,
          color: 0xffd57a,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const sp = new THREE.Sprite(sMat);
        sp.scale.set(0.075, 0.075, 1);
        fg.add(sp);
        sparks.push({ mesh: sp, mat: sMat, phase: bi * 1.9 + s * 1.55, rad: 0.09 + s * 0.035, spd: 0.52 + s * 0.12 });
      }

      group.add(fg);
      upgradedBrazierFlames.push({ group: fg, flamePlanes, flameMat, haloMat, halo, sparks, isMain: bp.isMain, phase: bi * 1.3 });
    }
  }

  // =========================================================================
  // 3. 彻底删除违和的室内黑色户外街头路灯（含爆头挡死右侧画架的那根！）
  //    改为优雅贴墙黄铜雪瓷郁金香壁灯（Sconce），安装于前景拱柱内侧，严格避开全部肖像与右侧画架！
  // =========================================================================
  const sconceShadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfffaf0,
    emissive: new THREE.Color(0xffe19e),
    emissiveIntensity: 0.82,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.65,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  }));
  const sconceTulipGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.020, 0.0),
    new THREE.Vector2(0.032, 0.03),
    new THREE.Vector2(0.058, 0.095),
    new THREE.Vector2(0.068, 0.155),
    new THREE.Vector2(0.076, 0.185),
  ], 16));

  function createPorcelainWallSconce({ withLight = false } = {}) {
    const sg = new THREE.Group();
    const backplate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.098, 0.078, 0.38, 16)), mats.gold);
    backplate.scale.set(0.80, 1.0, 0.34);
    const porcelainInset = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.064, 0.048, 0.27, 16)), mats.snowMarble);
    porcelainInset.scale.set(0.80, 1.0, 0.38);
    porcelainInset.position.z = 0.022;
    const crown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 0)), mats.gold);
    crown.scale.set(0.88, 1.45, 0.45);
    crown.position.set(0, 0.23, 0.02);
    const botCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), mats.armillaryCrystal);
    botCrystal.scale.set(0.75, 1.6, 0.75);
    botCrystal.position.set(0, -0.23, 0.025);
    sg.add(backplate, porcelainInset, crown, botCrystal);

    const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
    const coreGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfff4c6,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));

    [-1, 1].forEach((side) => {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.02, 0.03),
        new THREE.Vector3(side * 0.12, -0.10, 0.16),
        new THREE.Vector3(side * 0.18, 0.02, 0.18),
      ]);
      const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.012, 8, false)), mats.agedBrass);
      const bobeche = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.040, 0.010, 8, 16)), mats.gold);
      bobeche.rotation.x = Math.PI * 0.5;
      bobeche.position.set(side * 0.18, 0.025, 0.18);
      const shade = new THREE.Mesh(sconceTulipGeo, sconceShadeMat);
      shade.position.set(side * 0.18, 0.028, 0.18);
      const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.076, 0.007, 6, 16)), mats.gold);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(side * 0.18, 0.212, 0.18);
      const drop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.018, 0)), mats.armillaryCrystal);
      drop.scale.set(0.7, 1.5, 0.7);
      drop.position.set(side * 0.18, -0.025, 0.18);
      const cupGlow = new THREE.Sprite(coreGlowMat);
      cupGlow.position.set(side * 0.18, 0.145, 0.20);
      cupGlow.scale.set(0.42, 0.48, 1);
      sg.add(arm, bobeche, shade, rim, drop, cupGlow);
    });

    const glowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe096,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glow = new THREE.Sprite(glowMat);
    glow.position.set(0, 0.14, 0.23);
    glow.scale.set(1.38, 1.32, 1);

    const outerGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffc268,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const outerGlow = new THREE.Sprite(outerGlowMat);
    outerGlow.position.set(0, 0.16, 0.16);
    outerGlow.scale.set(2.35, 2.48, 1);
    sg.add(glow, outerGlow);

    let ptLight = null;
    if (withLight) {
      ptLight = new THREE.PointLight(0xffdca0, 1.05, 8.5, 1.7);
      ptLight.position.set(0, 0.12, 0.34);
      sg.add(ptLight);
    }

    return {
      group: sg,
      update(elapsed = 0, env = null) {
        const lv = env ? (0.76 + (env.duskFactor || 0) * 0.36 + (env.nightFactor || 0) * 0.52) : 1.0;
        const flk = 0.95 + 0.05 * Math.sin(elapsed * 6.5);
        coreGlowMat.opacity = Math.min(0.68, 0.38 * lv * flk);
        glowMat.opacity = Math.min(0.56, 0.31 * lv * flk);
        outerGlowMat.opacity = Math.min(0.32, 0.14 * lv * flk);
        if (ptLight) ptLight.intensity = 1.08 * lv * flk;
      },
    };
  }

  // 安装于前景白色石柱正立面中心（对齐 coupledPierXs = ±19.40 / ±7.15, z = 4.61），
  // 确保金色背板 100% 稳固贴合雪瓷石柱石面、彻底远离后方 z = 3.90 蓝丝绒窗帘布面，且绝不遮挡任何肖像、NPC 或右侧画架！
  const sconceSpecs = [
    { x: -19.40, y: 3.12, z: 4.61, rotY: 0, withLight: false },
    { x: -7.15, y: 3.12, z: 4.61, rotY: 0, withLight: false },
    { x: 7.15, y: 3.12, z: 4.61, rotY: 0, withLight: !isSoftware },
    { x: 19.40, y: 3.12, z: 4.61, rotY: 0, withLight: false },
  ];
  const lanternPosts = [];
  for (let i = 0; i < sconceSpecs.length; i++) {
    const ss = sconceSpecs[i];
    const sconce = createPorcelainWallSconce({ withLight: ss.withLight });
    sconce.group.position.set(ss.x, ss.y, ss.z);
    sconce.group.rotation.y = ss.rotY;
    group.add(sconce.group);
    lanternPosts.push(sconce);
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
      label: '端详《维斯特利亚三姐妹像》',
      prompt: '按 [E] 端详《维斯特利亚三姐妹像》',
      x: 4.05,
      z: -1.25,
      radius: 1.55,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = DUCHESS_NOTES[state.duchessIdx % DUCHESS_NOTES.length];
        state.duchessIdx++;
        state.duchessPulse = 1.0;
        api.playSfx('crystal');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.8, x: 4.05, y: 1.85, z: -1.88 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'frost_armillary',
      label: '拨动北境霜星浑天仪',
      prompt: '按 [E] 拨动北境霜星浑天仪',
      x: -8.95,
      z: 1.50,
      radius: 1.40,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = ARMILLARY_NOTES[state.armillaryIdx % ARMILLARY_NOTES.length];
        state.armillaryIdx++;
        state.armillaryPulse = 1.0;
        state.armillarySpinBoost = 1.0;
        api.playSfx('crystal');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.6, x: -8.95, y: 1.65, z: 2.38 });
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
      opacity: 0.045,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: d.z });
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

    if (worldTex && typeof worldTex.getAgePortraitKey === 'function') {
      const nextKey = worldTex.getAgePortraitKey(env && env.age != null ? env.age : undefined, 'hallway');
      if (nextKey && nextKey !== currentHeroPortraitKey) {
        currentHeroPortraitKey = nextKey;
        heroPortrait.setArtKey(nextKey);
      }
    }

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

    const hasPlayer = e && typeof e.playerX === 'number' && typeof e.playerZ === 'number';
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed + i * 0.85);
      const uOp = im.mk?.ring?.material?.uniforms?.uOpacity;
      if (uOp) {
        const dist = hasPlayer ? Math.hypot(e.playerX - im.x, e.playerZ - im.z) : 99;
        const prox = THREE.MathUtils.clamp(1.0 - (dist - 1.4) / 3.2, 0.0, 1.0);
        uOp.value = 0.042 + prox * 0.25 + 0.008 * Math.sin(elapsed * 2.4 + i * 0.85);
      }
    }

    // R7 北境霜星浑天仪：3 枚斜角正齿轮按齿数反比精确啮合 + 4 层嵌套万向环 + 测地线笼与冰晶核联动（零每帧 GC）
    if (state.armillaryPulse > 0.001) {
      state.armillaryPulse = Math.max(0, state.armillaryPulse - safeDt * 0.55);
    }
    if (state.armillarySpinBoost > 0.001) {
      state.armillarySpinBoost = Math.max(0, state.armillarySpinBoost - safeDt * 0.42);
    }
    const spinRate = 1.0 + state.armillarySpinBoost * 3.8 + fm * 0.85;
    armOrbitPhase += safeDt * spinRate;

    // 3 枚啮合齿轮严格按齿数反比驱动：Z_A=18, Z_B=12 (-1.5x), Z_C=10 (-1.8x)
    const gearPhase = armOrbitPhase * 0.46;
    gearGroupA.rotation.y = gearPhase;
    gearGroupB.rotation.y = gearPhaseB0 - gearPhase * (gearTeethA / gearTeethB);
    gearGroupC.rotation.y = gearPhaseC0 - gearPhase * (gearTeethA / gearTeethC);

    // 4 层嵌套古铜黄铜 / 烤蓝精钢万向环沿各自真实轴销转动
    meridianGroup.rotation.y = armOrbitPhase * 0.18;
    colureGroup.rotation.x = 0.34 + Math.sin(armOrbitPhase * 0.26) * 0.40;
    eclipticGroup.rotation.y = -armOrbitPhase * 0.34;
    innerOrbitGroup.rotation.x = 0.55 + armOrbitPhase * 0.48;

    // 暗金属测地线笼反向慢旋 + 内部发光霜晶核心柔和浮沉
    armCoreCageGroup.rotation.y = -armOrbitPhase * 0.38;
    armCoreCageGroup.rotation.z = Math.sin(armOrbitPhase * 0.22) * 0.24;
    armCoreGroup.position.y = Math.sin(elapsed * 2.1) * 0.014;
    armCoreGroup.rotation.y = armOrbitPhase * 0.85;

    for (let i = 0; i < orbiterBeads.length; i++) {
      const ob = orbiterBeads[i];
      const ang = armOrbitPhase * ob.spd + ob.phase;
      ob.mesh.position.set(Math.cos(ang) * ob.r, ob.y + Math.sin(ang * 2.0) * 0.014, Math.sin(ang) * ob.r);
    }

    const pulseWave = state.armillaryPulse > 0.001 ? Math.sin(state.armillaryPulse * Math.PI) : 0;
    const armBreath = 0.88 + 0.12 * Math.sin(elapsed * 2.4);
    mats.armillaryCrystal.emissive.copy(colArmIce).lerp(colArmFire, fm * 0.62);
    mats.armillaryCrystal.emissiveIntensity = (0.64 + indoorEnv.nightFactor * 0.32 + fm * 0.34 + pulseWave * 1.15) * armBreath;

    armGlowMat.color.copy(colArmGlowIce).lerp(colArmGlowFire, fm * 0.72);
    armGlowMat.opacity = Math.min(0.88, (0.40 + indoorEnv.nightFactor * 0.22 + fm * 0.18 + pulseWave * 0.42) * armBreath);
    const gs = 1.12 + pulseWave * 0.52 + fm * 0.16;
    armGlowSprite.scale.set(gs, gs, 1);

    // 精密霜星仪暖金 / 冰蓝双掠射补光随昼夜、火夜与互动脉动温和呼吸
    const grazeLv = 0.92 + indoorEnv.duskFactor * 0.18 + indoorEnv.nightFactor * 0.32;
    armWarmGrazeLight.intensity = (isSoftware ? 1.15 : 1.38) * grazeLv * (0.96 + 0.04 * armBreath) + pulseWave * 0.85;
    if (armIceGrazeLight) {
      armIceGrazeLight.color.copy(colArmIce).lerp(colArmFire, fm * 0.68);
      armIceGrazeLight.intensity = (0.96 * grazeLv + pulseWave * 1.35 + fm * 0.38) * armBreath;
    }
    armWarmDeckHaloMat.opacity = Math.min(0.32, (0.15 + indoorEnv.nightFactor * 0.08 + pulseWave * 0.12) * armBreath);

    const armDist = hasPlayer ? Math.hypot(e.playerX - (-8.95), e.playerZ - 2.38) : 99;
    const armProx = THREE.MathUtils.clamp(1.0 - (armDist - 1.6) / 3.2, 0.0, 1.0);
    armFloorAuraMat.color.copy(colArmGlowIce).lerp(colArmGlowFire, fm * 0.78);
    armFloorAuraMat.opacity = Math.min(0.70, 0.045 + armProx * 0.14 + 0.015 * Math.sin(elapsed * 2.1) + pulseWave * 0.48 + fm * 0.14);
    const auraScale = 1.0 + (1.0 - state.armillaryPulse) * (state.armillaryPulse > 0.01 ? 0.55 : 0.0) + 0.03 * Math.sin(elapsed * 2.0);
    armFloorAura.scale.setScalar(auraScale);

    // 5 尊三足镂空圣火盆高精有机柔羽火焰与火星余烬更新（日常常燃暖焰，火夜狂燃！）
    for (let i = 0; i < upgradedBrazierFlames.length; i++) {
      const bf = upgradedBrazierFlames[i];
      const baseLvl = bf.isMain ? 0.50 : 0.28;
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
      bf.haloMat.opacity = Math.min(0.72, (bf.isMain ? 0.28 : 0.14) + fm * 0.45) * flicker;
      const hs = 1.0 + lvl * 0.65;
      bf.halo.scale.set(hs, hs * 1.12, 1);

      const showSparks = lvl > 0.15;
      for (let s = 0; s < bf.sparks.length; s++) {
        const sp = bf.sparks[s];
        sp.mesh.visible = showSparks;
        if (showSparks) {
          const cycle = (elapsed * sp.spd * (0.85 + fm * 0.7) + sp.phase) % 1.0;
          const ang = elapsed * 2.2 + sp.phase * 2.3;
          const r = sp.rad * (0.72 + cycle * 0.85);
          sp.mesh.position.set(Math.cos(ang) * r, 0.10 + cycle * (0.58 + fm * 0.55), Math.sin(ang) * r);
          const fade = Math.sin(cycle * Math.PI);
          const sc = (0.045 + fade * 0.055) * (0.85 + lvl * 0.35);
          sp.mesh.scale.set(sc, sc, 1);
          if (sp.mat) sp.mat.opacity = Math.min(0.75, fade * (0.55 + fm * 0.35));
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
