/**
 * js/world3d/layers/chapel/props.js
 * 冰蓝彩窗小礼拜堂（chapel）英雄级礼仪细景、植物花艺、动态烛雾与原著微交互层
 *
 * 严格零外部模块引入约束：仅导出 enhanceProps(THREE, ctx, built)，资源全归 H.createTracker() 托管。
 * 预算铁律：全三层合计新增 PointLight <= 2（本层仅在 !isSoftware 时于圣坛双侧礼仪烛柱配置 2 盏，isSoftware 下为 0）。
 * 色彩协调：雪瓷冰白 + 皇家蓝 + 冰青银辉 + 香槟暖金，零荧光粉叶团。
 */

const PRAYERBOOK_NOTES = [
  '翻开烫银封面的《维斯特利亚圣霜祷文》，扉页上以银青墨水工整誊着先祖祝词：“愿霜雪止于北境，愿灯火常驻檐下。”读到最后一行，倒觉得历代公爵的心愿都挺朴实。',
  '书页间夹着一枚压平的干枯白玫瑰书签，页脚还留着年幼时歪歪扭扭的铅笔小字：“希望明天的宫廷礼仪课因为下雪取消，改在暖炉旁喝热可可。”',
  '指腹轻抚书脊上的冰晶纹章，羊皮纸残存的淡雅冷香与微弱水元素轻轻荡开——比起祈求显赫功业，还是祝愿家人平安、午后红茶常暖更合心意。',
];

const HOLY_FONT_NOTES = [
  '指尖轻触微凉的圣水，雪瓷钵面随即漾开一圈淡银涟漪。清冽的水元素顺着腕脉漫开，把方才在画廊里积攒的那点倦意涤得干干净净。',
  '钵心静得像一面冰蓝小镜，倒映着穹顶垂落的烛火与玫瑰彩窗的碎光。微微拨动水面，浮在中央的那朵冰晶白莲便慢悠悠地转了半圈。',
  '礼拜堂的圣水里融了北境雪泉与宁神魔纹，触手沁凉却不刺骨——要是盛夏能借一捧去冰镇果茶，大概会被神父兼礼拜堂管事念叨一整周吧。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chapel_layer_props';

  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prev = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prev; });
  }

  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const bumps = (worldTex && worldTex.bumps) || {};
  const roughs = (worldTex && worldTex.roughness) || {};

  // =========================================================================
  // 共享程序化雪瓷钴青纹饰贴图（带无 DOM 防护，Node 环境安全降级）
  // =========================================================================
  function makeSacredPorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f9fcff');
    bg.addColorStop(0.5, '#eef5fd');
    bg.addColorStop(1.0, '#dae8f8');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 皇家蓝与香槟金圣礼纹带
    g.fillStyle = '#1658eb';
    g.fillRect(0, 14, 256, 9);
    g.fillRect(0, 224, 256, 9);
    g.fillStyle = '#e5c16b';
    g.fillRect(0, 25, 256, 3);
    g.fillRect(0, 219, 256, 3);

    // 八瓣冰莲与雪晶连纹
    g.strokeStyle = '#1d4fc4';
    g.lineWidth = 2.0;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 128;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.74)' : 'rgba(96,165,250,0.52)';
        g.beginPath();
        g.ellipse(0, -18, 4.2, 11, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 4.8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }

    // 菱格星纹边饰
    g.strokeStyle = 'rgba(22,88,235,0.42)';
    g.lineWidth = 1.5;
    for (let x = 8; x < 256; x += 16) {
      g.beginPath();
      g.moveTo(x, 58);
      g.lineTo(x + 8, 67);
      g.lineTo(x, 76);
      g.lineTo(x - 8, 67);
      g.closePath();
      g.stroke();

      g.beginPath();
      g.moveTo(x, 180);
      g.lineTo(x + 8, 189);
      g.lineTo(x, 198);
      g.lineTo(x - 8, 189);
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

  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const sacredPorcelainTex = makeSacredPorcelainTex();

  const mats = {
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: sacredPorcelainTex,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })),
    snowPorcelainPure: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      bumpMap: bumps.marble || null,
      bumpScale: 0.012,
      roughnessMap: roughs.marble || null,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.10,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2ecf8,
      roughness: 0.18,
      metalness: 0.92,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.88,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc89e48,
      roughness: 0.34,
      metalness: 0.84,
    })),
    crystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdcf4ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.42,
      roughness: 0.07,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4d301e,
      map: darkWoodMap || null,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.022,
      roughnessMap: roughs.walnut || null,
      roughness: 0.48,
      metalness: 0.06,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x351f13,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.020,
      roughness: 0.44,
      metalness: 0.08,
    })),
    velvetRoyalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x163d94,
      bumpMap: bumps.tapestry || null,
      bumpScale: 0.014,
      roughnessMap: roughs.tapestry || null,
      roughness: 0.84,
      metalness: 0.05,
    })),
    beeswax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdf5e0,
      roughness: 0.56,
      metalness: 0.02,
    })),
    flameOuter: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffd97d,
      transparent: true,
      opacity: 0.92,
    })),
    flameCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
    })),
    emberGlow: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffb347,
    })),
    whiteLily: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfcfdff,
      emissive: new THREE.Color(0xe0f2fe),
      emissiveIntensity: 0.12,
      roughness: 0.48,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    iceLotus: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbf3ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.24,
      roughness: 0.16,
      metalness: 0.06,
      clearcoat: 0.9,
      side: THREE.DoubleSide,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc5dced,
      roughness: 0.48,
      metalness: 0.14,
      side: THREE.DoubleSide,
    })),
  };

  // =========================================================================
  // 共用精雕几何原件：柔美泪滴烛焰、圣杯、白百合花冠与冰莲花瓮
  // =========================================================================
  const teardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.024, 0.026),
    new THREE.Vector2(0.028, 0.055),
    new THREE.Vector2(0.018, 0.095),
    new THREE.Vector2(0.007, 0.132),
    new THREE.Vector2(0.001, 0.155),
  ], 10));
  const teardropCoreGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.012),
    new THREE.Vector2(0.013, 0.036),
    new THREE.Vector2(0.009, 0.072),
    new THREE.Vector2(0.001, 0.098),
  ], 8));

  const animatedFlames = [];
  function createSoftCandleFlame(parent, x, y, z, { scale = 1.0, haloScale = 0.56, haloColor = 0xffd27a, phase = 0 } = {}) {
    const fg = new THREE.Group();
    fg.position.set(x, y, z);
    const outer = new THREE.Mesh(teardropGeo, mats.flameOuter);
    const core = new THREE.Mesh(teardropCoreGeo, mats.flameCore);
    outer.scale.setScalar(scale);
    core.scale.setScalar(scale);
    fg.add(outer, core);

    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: haloColor,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.position.y = 0.075 * scale;
    halo.scale.set(haloScale, haloScale, 1);
    fg.add(halo);

    parent.add(fg);
    animatedFlames.push({ outer, core, halo, hMat, baseScale: scale, baseHalo: haloScale, phase });
    return fg;
  }

  // 车制雪瓷花瓮轮廓 + 纯洁白百合与冰莲花簇（零粉红，严格雪瓷冰蓝调性）
  const urnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.17, 0.05),
    new THREE.Vector2(0.10, 0.12),
    new THREE.Vector2(0.095, 0.22),
    new THREE.Vector2(0.19, 0.36),
    new THREE.Vector2(0.24, 0.52),
    new THREE.Vector2(0.21, 0.66),
    new THREE.Vector2(0.15, 0.75),
    new THREE.Vector2(0.22, 0.82),
    new THREE.Vector2(0.20, 0.84),
    new THREE.Vector2(0.13, 0.74),
  ], 22));
  const lilyTrumpetGeo = tracker.geo(new THREE.ConeGeometry(0.058, 0.145, 6, 1, true));
  const lotusPetalGeo = tracker.geo(new THREE.OctahedronGeometry(0.044, 0));
  const frondGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.24, 5));

  function createSacredLilyUrn({ scale = 1.0, seed = 13, withShadow = true } = {}) {
    const ug = new THREE.Group();
    const body = new THREE.Mesh(urnGeo, mats.porcelain);
    body.castShadow = true;
    body.receiveShadow = true;
    ug.add(body);

    const lip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.012, 8, 22)), mats.gold);
    lip.rotation.x = Math.PI * 0.5;
    lip.position.y = 0.828;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.176, 0.012, 8, 22)), mats.silver);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.028;
    ug.add(lip, footRing);

    // 底层冰蓝叶簇（H.createLayeredFoliageCluster，纯净冰白/浅蓝调）
    const foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.76,
      height: 0.56,
      depth: 0.76,
      layers: 6,
      color: 0xf2f9ff,
      swayAmp: 0.015,
      withShadow: false,
      seed,
    });
    foliage.position.y = 0.76;
    ug.add(foliage);

    // 顶层舒展雪白百合与冰莲花苞
    const crown = new THREE.Group();
    crown.position.y = 0.86;
    const lilySpots = [
      [0.0, 0.28, 0.0, 0.0, 0.0, 1.15],
      [-0.14, 0.21, 0.11, 0.38, 0.45, 1.0],
      [0.15, 0.22, 0.10, 0.34, -0.48, 1.02],
      [-0.12, 0.18, -0.14, -0.42, 0.36, 0.94],
      [0.14, 0.19, -0.12, -0.38, -0.36, 0.96],
      [0.0, 0.15, 0.19, 0.52, 0.0, 0.90],
    ];
    for (let i = 0; i < lilySpots.length; i++) {
      const [lx, ly, lz, rx, rz, ls] = lilySpots[i];
      const lily = new THREE.Mesh(lilyTrumpetGeo, i % 2 === 0 ? mats.whiteLily : mats.iceLotus);
      lily.position.set(lx, ly, lz);
      lily.rotation.set(Math.PI + rx, i * 0.9, rz);
      lily.scale.setScalar(ls);
      const stamen = new THREE.Mesh(lotusPetalGeo, mats.gold);
      stamen.position.set(lx, ly + 0.025, lz);
      stamen.scale.set(0.32, 0.75, 0.32);
      crown.add(lily, stamen);
    }
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2 + 0.25;
      const leaf = new THREE.Mesh(frondGeo, mats.silverLeaf);
      leaf.position.set(Math.cos(a) * 0.21, 0.08, Math.sin(a) * 0.21);
      leaf.rotation.set(Math.sin(a) * 0.82, a, -Math.cos(a) * 0.82);
      leaf.scale.set(1.0, 1.0, 0.32);
      crown.add(leaf);
    }
    ug.add(crown);

    if (withShadow) {
      ug.add(H.createContactShadowDecal(tracker, { w: 0.76, d: 0.76, opacity: 0.42, y: 0.009 }));
    }
    if (scale !== 1.0) ug.scale.setScalar(scale);

    updaters.push((dt, elapsed) => {
      foliage.sway(elapsed, 0.32);
      crown.rotation.z = Math.sin(elapsed * 1.15 + seed) * 0.014;
    });
    return ug;
  }

  // 车制银金七枝圣烛台（LatheGeometry 柱身 + TubeGeometry 弧臂 + 7 支柔光泪滴圣烛）
  const candBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.135, 0.028),
    new THREE.Vector2(0.075, 0.068),
    new THREE.Vector2(0.042, 0.14),
    new THREE.Vector2(0.056, 0.19),
    new THREE.Vector2(0.028, 0.24),
    new THREE.Vector2(0.024, 0.56),
    new THREE.Vector2(0.048, 0.60),
    new THREE.Vector2(0.032, 0.64),
  ], 16));
  const candCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.024, 0.005),
    new THREE.Vector2(0.046, 0.026),
    new THREE.Vector2(0.042, 0.034),
  ], 12));
  const altarWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.020, 0.24, 8));

  function createSevenBranchCandelabra(seedPhase = 0) {
    const cg = new THREE.Group();
    cg.add(new THREE.Mesh(candBaseGeo, mats.silver));

    const midCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.008, 6, 16)), mats.gold);
    midCollar.rotation.x = Math.PI * 0.5;
    midCollar.position.y = 0.38;
    cg.add(midCollar);

    // 3 对对称拱形银金枝臂 + 中央主烛
    const branchSpecs = [
      { x: 0.0, y: 0.64, h: 0.28 },
      { x: -0.11, y: 0.59, h: 0.25 },
      { x: 0.11, y: 0.59, h: 0.25 },
      { x: -0.22, y: 0.54, h: 0.23 },
      { x: 0.22, y: 0.54, h: 0.23 },
      { x: -0.32, y: 0.48, h: 0.21 },
      { x: 0.32, y: 0.48, h: 0.21 },
    ];
    [0.11, 0.22, 0.32].forEach((span, bi) => {
      const yTop = 0.59 - bi * 0.055;
      const yJoin = 0.44 - bi * 0.055;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-span, yTop, 0),
        new THREE.Vector3(-span * 0.68, yJoin - 0.03, 0),
        new THREE.Vector3(0, yJoin, 0),
        new THREE.Vector3(span * 0.68, yJoin - 0.03, 0),
        new THREE.Vector3(span, yTop, 0),
      ]);
      cg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 18, 0.010, 6, false)), bi === 1 ? mats.gold : mats.silver));
    });

    for (let i = 0; i < branchSpecs.length; i++) {
      const bs = branchSpecs[i];
      const cup = new THREE.Mesh(candCupGeo, mats.gold);
      cup.position.set(bs.x, bs.y, 0);
      const wax = new THREE.Mesh(altarWaxGeo, mats.beeswax);
      wax.scale.y = bs.h / 0.24;
      wax.position.set(bs.x, bs.y + 0.02 + bs.h * 0.5, 0);
      cg.add(cup, wax);
      createSoftCandleFlame(cg, bs.x, bs.y + 0.02 + bs.h, 0, {
        scale: 0.58,
        haloScale: 0.36,
        haloColor: 0xffd98a,
        phase: seedPhase + i * 0.85,
      });
    }

    cg.add(H.createContactShadowDecal(tracker, { w: 0.36, d: 0.34, opacity: 0.36, y: 0.004 }));
    return cg;
  }

  // 车制精细雪瓷圣水钵构建器（用于入口英雄圣水钵与西门圣水盆可逆精修）
  const fontPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.34, 0.07),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.16, 0.26),
    new THREE.Vector2(0.13, 0.52),
    new THREE.Vector2(0.18, 0.62),
    new THREE.Vector2(0.14, 0.70),
    new THREE.Vector2(0.28, 0.82),
    new THREE.Vector2(0.47, 0.98),
    new THREE.Vector2(0.50, 1.08),
    new THREE.Vector2(0.45, 1.11),
    new THREE.Vector2(0.41, 1.04),
    new THREE.Vector2(0.26, 0.94),
    new THREE.Vector2(0.002, 0.92),
  ], 28));

  function createPorcelainHolyWaterFont({ interactive = false, scale = 1.0 } = {}) {
    const fg = new THREE.Group();
    const body = new THREE.Mesh(fontPedGeo, mats.porcelain);
    body.castShadow = true;
    body.receiveShadow = true;
    fg.add(body);

    // 钵沿香槟金箍环、银色束腰环与 4 道哥特细卷扶肋
    const topRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.475, 0.018, 8, 28)), mats.gold);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.position.y = 1.095;
    const waistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.016, 8, 20)), mats.silver);
    waistRing.rotation.x = Math.PI * 0.5;
    waistRing.position.y = 0.62;
    const baseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.345, 0.016, 8, 24)), mats.gold);
    baseRing.rotation.x = Math.PI * 0.5;
    baseRing.position.y = 0.05;
    fg.add(topRim, waistRing, baseRing);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.25, 0.14, Math.sin(a) * 0.25),
        new THREE.Vector3(Math.cos(a) * 0.19, 0.45, Math.sin(a) * 0.19),
        new THREE.Vector3(Math.cos(a) * 0.24, 0.72, Math.sin(a) * 0.24),
        new THREE.Vector3(Math.cos(a) * 0.44, 0.96, Math.sin(a) * 0.44),
      ]);
      fg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 12, 0.018, 6, false)), mats.snowPorcelainPure));
    }

    // GLSL 清澈冰蓝圣水微澜镜面（支持交互触发扩圈魔力涟漪）
    const waterMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uRippleTime: { value: -10.0 },
        uPulse: { value: 0.0 },
        uDeepCol: { value: new THREE.Color(0x1658eb) },
        uGlowCol: { value: new THREE.Color(0xbae6fd) },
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
        uniform float uRippleTime;
        uniform float uPulse;
        uniform vec3 uDeepCol;
        uniform vec3 uGlowCol;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float shimmer = 0.5 + 0.5 * sin(r * 16.0 - uTime * 2.2) * cos(atan(p.y, p.x) * 4.0 + uTime * 0.8);
          float age = uTime - uRippleTime;
          float wave = 0.0;
          if (age > 0.0 && age < 2.8) {
            float rad1 = age * 0.42;
            float rad2 = max(0.0, age - 0.35) * 0.40;
            float fade = 1.0 - age / 2.8;
            wave += smoothstep(0.09, 0.0, abs(r - rad1)) * fade;
            wave += smoothstep(0.08, 0.0, abs(r - rad2)) * fade * 0.7;
          }
          vec3 col = mix(uDeepCol, uGlowCol, 0.45 + shimmer * 0.28 + (1.0 - r) * 0.22);
          col += vec3(0.92, 0.98, 1.0) * (wave * 0.85 + uPulse * 0.35);
          float alpha = 0.84 + wave * 0.14;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const waterDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.415, 28)), waterMat);
    waterDisc.rotation.x = -Math.PI * 0.5;
    waterDisc.position.y = 1.045;
    fg.add(waterDisc);

    // 浮于圣水中央的晶莹冰莲花朵
    const lotusGroup = new THREE.Group();
    lotusGroup.position.y = 1.055;
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const pet = new THREE.Mesh(lotusPetalGeo, p % 2 === 0 ? mats.whiteLily : mats.iceLotus);
      pet.position.set(Math.cos(a) * 0.068, 0.015, Math.sin(a) * 0.068);
      pet.scale.set(0.95, 0.36, 1.55);
      pet.rotation.y = -a + Math.PI * 0.5;
      lotusGroup.add(pet);
    }
    const lotusGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), mats.crystal);
    lotusGem.position.y = 0.035;
    lotusGroup.add(lotusGem);
    fg.add(lotusGroup);

    // 圣水钵上方柔和冰蓝水波光晕精灵（交互时膨胀绽辉）
    const auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: interactive ? 0.24 : 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const aura = new THREE.Sprite(auraMat);
    aura.position.y = 1.24;
    aura.scale.set(1.05, 0.85, 1);
    fg.add(aura);

    fg.add(H.createContactShadowDecal(tracker, { w: 1.18, d: 1.18, opacity: 0.46, y: 0.009 }));
    if (scale !== 1.0) fg.scale.setScalar(scale);

    return { group: fg, waterMat, lotusGroup, aura, auraMat };
  }

  // =========================================================================
  // 1. 可逆精修原场景粗糙低模占位物（严格保留所有交互与出口，dispose 100% 还原）
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    let flameIdx = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 1a. 可逆替换祭坛双侧多叉烛台与东西门廊壁挂火炬的硬边 6 棱锥烛焰
      if (
        gType === 'ConeGeometry' &&
        (p.radialSegments || 0) <= 6 &&
        obj.material &&
        obj.material.isMeshBasicMaterial
      ) {
        const isCandelabraFlame =
          Math.abs((p.radius || 0) - 0.042) < 0.008 &&
          Math.abs((p.height || 0) - 0.15) < 0.015 &&
          tmpW.y > 2.4 &&
          Math.abs(tmpW.z - (-4.5)) < 0.6;
        const isSconceFlame =
          Math.abs((p.radius || 0) - 0.065) < 0.008 &&
          Math.abs((p.height || 0) - 0.22) < 0.015 &&
          Math.abs(tmpW.x) > 16.0;

        if (isCandelabraFlame || isSconceFlame) {
          hideTemporarily(obj);
          createSoftCandleFlame(group, tmpW.x, tmpW.y - (isSconceFlame ? 0.09 : 0.06), tmpW.z, {
            scale: isSconceFlame ? 1.25 : 0.88,
            haloScale: isSconceFlame ? 0.78 : 0.48,
            haloColor: 0xffd580,
            phase: flameIdx++ * 1.13,
          });
          return;
        }
      }

      // 1b. 可逆替换右侧花园门廊粗糙 12 面体藤蔓叶片与八面体花块
      if (
        tmpW.x > 16.35 &&
        tmpW.x < 17.0 &&
        tmpW.y > 0.6 &&
        tmpW.y < 5.6 &&
        ((gType === 'DodecahedronGeometry' && Math.abs((p.radius || 0) - 0.16) < 0.03) ||
          (gType === 'OctahedronGeometry' && Math.abs((p.radius || 0) - 0.11) < 0.03))
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1c. 可逆替换祭坛两侧简陋圆柱供瓶（±3.85, 0.41, -4.75）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs((p.height || 0) - 0.82) < 0.06 &&
        Math.abs(Math.abs(tmpW.x) - 3.85) < 0.25 &&
        Math.abs(tmpW.z - (-4.75)) < 0.25
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1d. 可逆替换西门旁粗糙 8/12 棱柱圣水盆（-12.2, 0, -2.55）
      if (
        Math.abs(tmpW.x - (-12.2)) < 0.3 &&
        Math.abs(tmpW.z - (-2.55)) < 0.3 &&
        ((gType === 'CylinderGeometry' && (Math.abs((p.height || 0) - 0.96) < 0.06 || Math.abs((p.height || 0) - 0.34) < 0.06)) ||
          (gType === 'CircleGeometry' && Math.abs((p.radius || 0) - 0.46) < 0.06))
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1e. 可逆替换祭坛台面简陋圆柱圣杯（0.76, 2.02..2.18, -4.19）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs(tmpW.x - 0.76) < 0.15 &&
        Math.abs(tmpW.z - (-4.19)) < 0.20 &&
        tmpW.y > 1.9 &&
        tmpW.y < 2.35
      ) {
        hideTemporarily(obj);
      }
    });
  }

  // 右侧花园门廊补建细腻垂藤与雪白冰莲花环（替换低模十二面体）
  const gardenVines = [];
  [-1.58, 1.58].forEach((oz, vi) => {
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vi === 0 ? 'ivy' : 'frostBloom',
      width: 0.82,
      height: 3.45,
      depth: 0.45,
      layers: 5,
      color: vi === 0 ? 0xdbeee8 : 0xeaf6ff,
      swayAmp: 0.025,
      withShadow: false,
      seed: 61 + vi * 17,
    });
    vine.position.set(16.72, 4.95, 0.4 + oz);
    vine.rotation.y = -Math.PI * 0.5;
    group.add(vine);
    gardenVines.push(vine);
  });

  // 西门精雕雪瓷圣水盆（原位 -12.2, 0, -2.55 升级）
  const westFont = createPorcelainHolyWaterFont({ interactive: false, scale: 1.08 });
  westFont.group.position.set(-12.2, 0, -2.55);
  group.add(westFont.group);

  // =========================================================================
  // 2. R5 ① 水晶祭坛圣烛与圣器礼仪组（七枝银金圣烛台 + 水晶圣杯 + 鎏金香炉 + 入口雪瓷圣水钵）
  // =========================================================================
  const altarSurfaceY = 1.966;

  // 双侧车制银金七枝圣烛台（坐落于祭坛台面 ±1.42, 1.966, -4.56）
  [-1.42, 1.42].forEach((cx, ci) => {
    const menorah = createSevenBranchCandelabra(ci * 3.1 + 0.5);
    menorah.position.set(cx, altarSurfaceY, -4.56);
    menorah.rotation.y = ci === 0 ? 0.16 : -0.16;
    group.add(menorah);
  });

  // 原位升级车制银金水晶圣杯与圣盘（0.76, 1.966, -4.19）
  const chaliceProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.080, 0.018),
    new THREE.Vector2(0.032, 0.048),
    new THREE.Vector2(0.022, 0.115),
    new THREE.Vector2(0.042, 0.142),
    new THREE.Vector2(0.022, 0.165),
    new THREE.Vector2(0.072, 0.215),
    new THREE.Vector2(0.098, 0.305),
    new THREE.Vector2(0.108, 0.335),
    new THREE.Vector2(0.096, 0.335),
    new THREE.Vector2(0.068, 0.228),
    new THREE.Vector2(0.002, 0.205),
  ];
  const chaliceGeo = tracker.geo(new THREE.LatheGeometry(chaliceProfile, 22));

  const sacredChalice = new THREE.Group();
  sacredChalice.position.set(0.76, altarSurfaceY, -4.19);
  sacredChalice.add(new THREE.Mesh(chaliceGeo, mats.gold));
  const chaliceGemBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.096, 0.008, 6, 20)), mats.crystal);
  chaliceGemBand.rotation.x = Math.PI * 0.5;
  chaliceGemBand.position.y = 0.292;
  const patenDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.112, 0.012, 20)), mats.silver);
  patenDisc.position.set(0.22, 0.006, 0.05);
  sacredChalice.add(chaliceGemBand, patenDisc, H.createContactShadowDecal(tracker, { w: 0.26, d: 0.26, opacity: 0.34, y: 0.004 }));
  group.add(sacredChalice);

  // 左侧水晶圣杯与银边圣油瓶（-1.16, 1.966, -4.08）
  const crystalChalice = new THREE.Group();
  crystalChalice.position.set(-1.16, altarSurfaceY, -4.08);
  const cCup = new THREE.Mesh(chaliceGeo, mats.crystal);
  cCup.scale.setScalar(0.86);
  const cRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.006, 6, 18)), mats.silver);
  cRim.rotation.x = Math.PI * 0.5;
  cRim.position.y = 0.288;
  crystalChalice.add(cCup, cRim, H.createContactShadowDecal(tracker, { w: 0.22, d: 0.22, opacity: 0.32, y: 0.004 }));
  group.add(crystalChalice);

  // 右侧鎏金雕花三足香炉 + 袅袅升腾银雾（+1.16, 1.966, -4.08）
  const censerGroup = new THREE.Group();
  censerGroup.position.set(1.16, altarSurfaceY, -4.08);
  const censerBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.04),
    new THREE.Vector2(0.095, 0.06),
    new THREE.Vector2(0.122, 0.12),
    new THREE.Vector2(0.105, 0.17),
    new THREE.Vector2(0.116, 0.185),
    new THREE.Vector2(0.088, 0.22),
    new THREE.Vector2(0.045, 0.27),
    new THREE.Vector2(0.016, 0.31),
    new THREE.Vector2(0.002, 0.33),
  ], 18));
  censerGroup.add(new THREE.Mesh(censerBodyGeo, mats.gold));
  for (let l = 0; l < 3; l++) {
    const a = (l / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.08, 6)), mats.antiqueGold);
    leg.position.set(Math.cos(a) * 0.078, 0.04, Math.sin(a) * 0.078);
    censerGroup.add(leg);
  }
  const ember = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), mats.emberGlow);
  ember.position.y = 0.175;
  censerGroup.add(ember, H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.36, y: 0.004 }));

  // 香炉袅袅银雾粒子（5 枚缓慢旋升消散的柔光雾团，R7 呼吸感）
  const incenseWisps = [];
  for (let i = 0; i < 5; i++) {
    const wm = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(wm);
    sp.position.set(0, 0.34 + i * 0.16, 0);
    sp.scale.set(0.22, 0.28, 1);
    censerGroup.add(sp);
    incenseWisps.push({ sprite: sp, mat: wm, phase: i * 1.25 });
  }
  group.add(censerGroup);

  // 入口英雄级雪瓷圣水钵（位于南侧中殿入口黄金构图位 2.55, 0, 2.35，hero/near/props 三机位清晰呈现）
  const heroFont = createPorcelainHolyWaterFont({ interactive: true, scale: 1.0 });
  heroFont.group.position.set(2.55, 0, 2.35);
  group.add(heroFont.group);

  // =========================================================================
  // 3. R5 ② 礼拜长椅细节精修、胡桃木赞美诗诵经谱架与圣器侧供桌
  // =========================================================================

  // 3a. 英雄级胡桃木雕花赞美诗诵经谱架 + 烫银《维斯特利亚圣霜祷文》（位于 3.45, 0, -1.78，紧邻右前长椅扶手旁）
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(3.45, 0, -1.78);
  lecternGroup.rotation.y = -0.34;

  const lecternPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.055),
    new THREE.Vector2(0.16, 0.11),
    new THREE.Vector2(0.085, 0.22),
    new THREE.Vector2(0.068, 0.56),
    new THREE.Vector2(0.095, 0.62),
    new THREE.Vector2(0.062, 0.68),
    new THREE.Vector2(0.058, 0.96),
    new THREE.Vector2(0.11, 1.02),
    new THREE.Vector2(0.002, 1.05),
  ], 16));
  const lecternPed = new THREE.Mesh(lecternPedGeo, mats.walnut);
  lecternPed.castShadow = true;
  lecternGroup.add(lecternPed);

  const lecternCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.096, 0.012, 8, 18)), mats.gold);
  lecternCollar.rotation.x = Math.PI * 0.5;
  lecternCollar.position.y = 0.62;
  lecternGroup.add(lecternCollar);

  // 倾斜雕花诵经台板 + 皇家蓝金边垂布 + 鎏金托书挡条
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 1.08, 0.02);
  deskGroup.rotation.x = 0.26;
  const deskBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.045, 0.52)), mats.walnutDark);
  const deskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.048, 0.035)), mats.gold);
  deskLip.position.set(0, 0.032, 0.25);
  const deskCloth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.052, 0.54)), mats.velvetRoyalBlue);
  deskCloth.position.set(0, 0.002, 0);
  const deskDrop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.36, 0.022)), mats.velvetRoyalBlue);
  deskDrop.position.set(0, -0.18, -0.265);
  const deskDropGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.032, 0.028)), mats.gold);
  deskDropGold.position.set(0, -0.35, -0.265);
  deskGroup.add(deskBoard, deskLip, deskCloth, deskDrop, deskDropGold);

  // 谱架上摊开的烫银《维斯特利亚圣霜祷文》（H.createDetailedBookstack）
  const prayerBookStack = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.72,
    seed: 42,
    withShadow: true,
  });
  prayerBookStack.position.set(0, 0.026, -0.02);
  deskGroup.add(prayerBookStack);
  lecternGroup.add(deskGroup);

  // 翻开祷文交互时的冰银柔光脉动精灵
  const prayerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prayerGlow = new THREE.Sprite(prayerGlowMat);
  prayerGlow.position.set(0, 1.38, 0.08);
  prayerGlow.scale.set(1.25, 1.05, 1);
  lecternGroup.add(prayerGlow);

  lecternGroup.add(H.createContactShadowDecal(tracker, { w: 0.88, d: 0.88, opacity: 0.44, y: 0.009 }));
  group.add(lecternGroup);
  updaters.push((dt, elapsed) => { prayerBookStack.update(elapsed); });

  // 3b. 4 排礼拜长椅细节精修：皇家蓝丝绒祈祷软垫、烫银《圣霜颂歌集》书叠与椅端细铜烛柱
  const pewCoords = [
    { x: -6.4, z: -3.55, len: 4.9, aisleEnd: -3.88, seed: 12 },
    { x: -6.4, z: -2.42, len: 4.9, aisleEnd: -3.88, seed: 24 },
    { x: 6.1, z: -3.55, len: 4.5, aisleEnd: 3.78, seed: 36 },
    { x: 6.1, z: -2.42, len: 4.5, aisleEnd: 3.78, seed: 48 },
  ];
  const cushionGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.055, 0.34));
  const tasselDotGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));
  const pewStemGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.024, 0.34, 8));
  const pewWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.16, 7));

  for (let i = 0; i < pewCoords.length; i++) {
    const pw = pewCoords[i];
    // 椅面整齐摆放 3 枚皇家蓝丝绒祈祷软垫 + 香槟金四角软穗
    [-pw.len * 0.32, 0.0, pw.len * 0.32].forEach((ox) => {
      const pad = new THREE.Mesh(cushionGeo, mats.velvetRoyalBlue);
      pad.position.set(pw.x + ox, 0.565, pw.z - 0.01);
      group.add(pad);
      [[-0.36, -0.15], [0.36, -0.15], [-0.36, 0.15], [0.36, 0.15]].forEach(([tx, tz]) => {
        const ts = new THREE.Mesh(tasselDotGeo, mats.gold);
        ts.position.set(pw.x + ox + tx, 0.568, pw.z - 0.01 + tz);
        group.add(ts);
      });
    });

    // 长椅坐席侧端陈列烫银《圣霜颂歌集》书叠（H.createDetailedBookstack）
    const hymnal = H.createDetailedBookstack(tracker, {
      count: 3,
      openBook: i % 2 === 1,
      openLayout: 'top',
      bookmark: true,
      leaning: 0,
      scale: 0.44,
      seed: pw.seed,
      withShadow: true,
    });
    const hx = pw.x + (pw.x < 0 ? pw.len * 0.38 : -pw.len * 0.38);
    hymnal.position.set(hx, 0.555, pw.z + 0.02);
    hymnal.rotation.y = pw.x < 0 ? 0.24 : -0.24;
    group.add(hymnal);
    updaters.push((dt, elapsed) => { hymnal.update(elapsed); });

    // 长椅靠过道一侧精致细铜小烛架 + 柔光泪滴圣烛（零额外 PointLight）
    const stem = new THREE.Mesh(pewStemGeo, mats.gold);
    stem.position.set(pw.aisleEnd, 1.38, pw.z + 0.18);
    const cup = new THREE.Mesh(candCupGeo, mats.gold);
    cup.position.set(pw.aisleEnd, 1.54, pw.z + 0.18);
    const wax = new THREE.Mesh(pewWaxGeo, mats.beeswax);
    wax.position.set(pw.aisleEnd, 1.63, pw.z + 0.18);
    group.add(stem, cup, wax);
    createSoftCandleFlame(group, pw.aisleEnd, 1.71, pw.z + 0.18, {
      scale: 0.62,
      haloScale: 0.42,
      haloColor: 0xffd888,
      phase: i * 1.7 + 0.3,
    });
  }

  // 3c. 左侧南缘静谧胡桃木圣器侧供桌（-2.55, 0, 2.35，与右侧雪瓷圣水钵对称框住前景）
  // 桌上摆放一册银装礼仪诗篇与一盏雪瓷银边温热薄荷红茶（呼应原著希尔维亚躲避礼仪课来此发呆的静谧习惯）
  const credenceGroup = new THREE.Group();
  credenceGroup.position.set(-2.55, 0, 2.35);

  const credTopShape = new THREE.Shape();
  const cHw = 0.72, cHd = 0.34, cRad = 0.18;
  credTopShape.moveTo(-cHw + cRad, -cHd);
  credTopShape.lineTo(cHw - cRad, -cHd);
  credTopShape.quadraticCurveTo(cHw, -cHd, cHw, -cHd + cRad);
  credTopShape.lineTo(cHw, cHd - cRad);
  credTopShape.quadraticCurveTo(cHw, cHd, cHw - cRad, cHd);
  credTopShape.lineTo(-cHw + cRad, cHd);
  credTopShape.quadraticCurveTo(-cHw, cHd, -cHw, cHd - cRad);
  credTopShape.lineTo(-cHw, -cHd + cRad);
  credTopShape.quadraticCurveTo(-cHw, -cHd, -cHw + cRad, -cHd);
  credTopShape.closePath();

  const credTopGeo = tracker.geo(new THREE.ExtrudeGeometry(credTopShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  credTopGeo.rotateX(Math.PI * 0.5);
  const credTop = new THREE.Mesh(credTopGeo, mats.walnut);
  credTop.position.y = 0.80;
  credTop.castShadow = true;
  credTop.receiveShadow = true;

  const credMarble = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.016, 0.56)), mats.snowPorcelainPure);
  credMarble.position.y = 0.816;
  const credShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.028, 0.48)), mats.walnutDark);
  credShelf.position.y = 0.22;
  credenceGroup.add(credTop, credMarble, credShelf);

  const credLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.038, 0.05),
    new THREE.Vector2(0.026, 0.14),
    new THREE.Vector2(0.040, 0.24),
    new THREE.Vector2(0.028, 0.34),
    new THREE.Vector2(0.036, 0.68),
    new THREE.Vector2(0.046, 0.76),
  ], 10));
  [[-0.54, -0.22], [0.54, -0.22], [-0.54, 0.22], [0.54, 0.22]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(credLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.006, 6, 12)), mats.gold);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(lx, 0.06, lz);
    credenceGroup.add(leg, collar);
  });

  const quietTea = H.createTeaServiceSet(tracker, {
    scale: 0.62,
    includeStand: false,
    cups: 1,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdbe6f6,
    accentBlue: 0x1658eb,
  });
  quietTea.position.set(-0.24, 0.825, 0.02);
  credenceGroup.add(quietTea);

  const psalterStack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 1,
    scale: 0.54,
    seed: 73,
    withShadow: true,
  });
  psalterStack.position.set(0.36, 0.825, 0.0);
  psalterStack.rotation.y = -0.28;
  credenceGroup.add(psalterStack);

  credenceGroup.add(H.createContactShadowDecal(tracker, { w: 1.72, d: 0.96, opacity: 0.45, y: 0.009 }));
  group.add(credenceGroup);
  updaters.push((dt, elapsed) => {
    quietTea.update(elapsed);
    psalterStack.update(elapsed);
  });

  // =========================================================================
  // 4. R5 ③ 礼拜堂侧廊圣画（H.createOrnateFramePainting）与哥特礼仪烛柱（H.createCarvedLanternPost）
  // =========================================================================
  const paintings = [];

  // 4a. 东西两侧端墙 4 幅大幅描金圣画（北境雪峰 / 星夜圣穹，withPointLight: false 省光预算）
  [
    { x: -17.30, y: 3.65, z: -2.65, rotY: Math.PI * 0.5, subject: 'alpine', seed: 11 },
    { x: -17.30, y: 3.65, z: 3.35, rotY: Math.PI * 0.5, subject: 'starry', seed: 19 },
    { x: 17.30, y: 3.65, z: -2.65, rotY: -Math.PI * 0.5, subject: 'starry', seed: 23 },
    { x: 17.30, y: 3.65, z: 3.35, rotY: -Math.PI * 0.5, subject: 'alpine', seed: 29 },
  ].forEach((ps) => {
    const p = H.createOrnateFramePainting(tracker, {
      width: 1.75,
      height: 2.15,
      frameWidth: 0.13,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xe3be67,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    p.rotation.y = ps.rotY;
    group.add(p);
    paintings.push(p);
  });

  // 4b. 圣坛两翼雕花胡桃木立式圣画架（±4.55, 0, -5.25，面向中殿三分构图，hero/near 可见）
  [
    { x: -4.55, z: -5.25, rotY: 0.28, subject: 'alpine', seed: 37 },
    { x: 4.55, z: -5.25, rotY: -0.28, subject: 'starry', seed: 41 },
  ].forEach((ep) => {
    const eg = new THREE.Group();
    eg.position.set(ep.x, 0, ep.z);
    eg.rotation.y = ep.rotY;

    const frame = new THREE.Group();
    frame.rotation.x = -0.10;
    [-0.36, 0.36].forEach((lx) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 2.25, 0.06)), mats.walnut);
      leg.position.set(lx * 0.72, 1.12, 0);
      leg.rotation.z = lx > 0 ? 0.12 : -0.12;
      frame.add(leg);
    });
    const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.068, 0.16)), mats.walnutDark);
    ledge.position.set(0, 0.92, 0.065);
    const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 2.15, 0.056)), mats.walnut);
    backLeg.position.set(0, 1.05, -0.32);
    backLeg.rotation.x = 0.26;
    frame.add(ledge);
    eg.add(backLeg);

    const art = H.createOrnateFramePainting(tracker, {
      width: 1.12,
      height: 1.38,
      frameWidth: 0.10,
      subject: ep.subject,
      seed: ep.seed,
      frameColor: 0xe3be67,
      withLightBar: true,
      withPointLight: false,
    });
    art.position.set(0, 1.65, 0.055);
    frame.add(art);
    paintings.push(art);

    eg.add(frame, H.createContactShadowDecal(tracker, { w: 1.35, d: 1.18, opacity: 0.44, y: 0.009 }));
    group.add(eg);
  });

  // 4c. 4 盏哥特礼仪烛柱（H.createCarvedLanternPost）
  // 严格控制全三层总新增 PointLight <= 2（仅内殿双柱在 !isSoftware 下启用，isSoftware 下为 0）
  const lanternPosts = [];
  [
    { x: -3.78, z: -3.45, h: 2.85, col: 0x93c5fd, withLight: !isSoftware },
    { x: 3.78, z: -3.45, h: 2.85, col: 0xffd98a, withLight: !isSoftware },
    { x: -10.2, z: 2.45, h: 2.65, col: 0xffd584, withLight: false },
    { x: 10.2, z: 2.45, h: 2.65, col: 0xffd584, withLight: false },
  ].forEach((ls) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.h,
      style: 'standing',
      color: ls.col,
      ironColor: 0x242c3e,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
  });

  // =========================================================================
  // 5. R6 次级微细节：雪白百合与冰莲盆花、圣坛主柱垂旗与洁白礼仪花瓣微屑
  // =========================================================================
  // 祭坛阶前双侧与原位升级花瓮（±3.32, -2.55 + ±3.85, -4.75 + ±8.65, -4.65）
  [
    { x: -3.32, z: -2.55, s: 0.94, seed: 15 },
    { x: 3.32, z: -2.55, s: 0.94, seed: 25 },
    { x: -3.85, z: -4.75, s: 1.05, seed: 35 },
    { x: 3.85, z: -4.75, s: 1.05, seed: 45 },
    { x: -8.65, z: -4.65, s: 0.90, seed: 55 },
    { x: 8.65, z: -4.65, s: 0.90, seed: 65 },
  ].forEach((us) => {
    const urn = createSacredLilyUrn({ scale: us.s, seed: us.seed, withShadow: true });
    urn.position.set(us.x, 0, us.z);
    group.add(urn);
  });

  // 圣坛两侧核心束柱（±3.25）垂挂皇家蓝银霜雪晶圣仪长旗
  const sanctuaryBanners = [];
  [-3.25, 3.25].forEach((bx, bi) => {
    const sb = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.78,
      height: 2.55,
      primaryColor: '#1658eb',
      accentColor: '#e2f0ff',
      emblem: 'crystal',
      pleats: 3,
      foldDepth: 0.065,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    sb.position.set(bx, 6.85, -4.92);
    group.add(sb);
    sanctuaryBanners.push({ handle: sb, phase: bi * 1.8 + 0.6 });
  });

  // 中殿大理石砖畔极少许洁白礼仪花瓣微屑（显式覆写为纯雪白/冰蓝，绝无粉红杂色）
  const petalClusters = [];
  const pureWhitePalette = [0xffffff, 0xf4f9ff, 0xe0f2fe, 0xf8fafc];
  const tmpPetalCol = new THREE.Color();
  [
    { x: -2.55, z: -2.05, w: 1.55, d: 0.75, count: 9, seed: 71 },
    { x: 2.55, z: -2.05, w: 1.55, d: 0.75, count: 9, seed: 82 },
    { x: -1.65, z: 1.92, w: 1.75, d: 0.68, count: 8, seed: 93 },
    { x: 1.65, z: 1.92, w: 1.75, d: 0.68, count: 8, seed: 104 },
  ].forEach((ps) => {
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.68,
      color: 0xffffff,
      y: 0.015,
      seed: ps.seed,
    });
    if (pc.mesh && typeof pc.mesh.setColorAt === 'function') {
      for (let k = 0; k < ps.count; k++) {
        tmpPetalCol.setHex(pureWhitePalette[(k + ps.seed) % pureWhitePalette.length]);
        pc.mesh.setColorAt(k, tmpPetalCol);
      }
      if (pc.mesh.instanceColor) pc.mesh.instanceColor.needsUpdate = true;
    }
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    petalClusters.push(pc);
  });

  // R7 低空圣坛与雪瓷圣水钵细碎星尘微光（H.createSunbeamDustMotes）
  const localMotes = [];
  const moteScale = isSoftware ? 0.62 : 1.0;
  [
    { x: 0.0, y: 2.45, z: -3.55, w: 3.8, h: 3.2, d: 2.6, count: 44, seed: 311 },
    { x: 2.55, y: 1.45, z: 2.35, w: 1.8, h: 2.0, d: 1.8, count: 24, seed: 353 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ms.count * moteScale),
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xe0f2fe, 0xbae6fd, 0xfff3cc, 0x93c5fd],
      size: 18,
      opacity: 0.64,
      speed: 0.22,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    localMotes.push(dm);
  });

  // =========================================================================
  // 6. R8 原著剧情 [E] 微交互（2 处，坐标严格避开全部既有交互与出口半径）
  // =========================================================================
  const state = {
    prayerIdx: 0,
    prayerPulse: 0,
    fontIdx: 0,
    fontPulse: 0,
    lastElapsed: 0,
  };

  const interactDefs = [
    {
      id: 'chapel_frost_prayerbook',
      label: '翻开长椅上的《维斯特利亚圣霜祷文》',
      prompt: '按 [E] 翻开长椅上的《维斯特利亚圣霜祷文》',
      x: 4.10,
      z: -1.05,
      radius: 1.50,
      markerColor: 0xbae6fd,
      onInteract(api) {
        const msg = PRAYERBOOK_NOTES[state.prayerIdx % PRAYERBOOK_NOTES.length];
        state.prayerIdx++;
        state.prayerPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.6, x: 3.45, y: 1.55, z: -1.78 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5000);
        }
      },
    },
    {
      id: 'chapel_holy_water_font',
      label: '轻触礼拜堂入口的雪瓷圣水钵',
      prompt: '按 [E] 轻触礼拜堂入口的雪瓷圣水钵',
      x: 2.55,
      z: 1.85,
      radius: 1.45,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = HOLY_FONT_NOTES[state.fontIdx % HOLY_FONT_NOTES.length];
        state.fontIdx++;
        state.fontPulse = 1.0;
        heroFont.waterMat.uniforms.uRippleTime.value = state.lastElapsed;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('water');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.8, x: 2.55, y: 1.35, z: 2.35 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5000);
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
  // 7. 零 GC 实时帧更新
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.55,
    duskFactor: 0.42,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.16,
  };
  const draftEnv = { windStrength: 0.18 };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    state.lastElapsed = elapsed;
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.42);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.16;

    // 7a. 柔美泪滴烛焰微颤
    for (let i = 0; i < animatedFlames.length; i++) {
      const f = animatedFlames[i];
      const swayX = Math.sin(elapsed * 8.4 + f.phase) * 0.06;
      const stretchY = 0.90 + 0.18 * Math.sin(elapsed * 10.6 + f.phase * 1.4);
      const pulseW = 0.94 + 0.07 * Math.cos(elapsed * 7.5 + f.phase);
      f.outer.scale.set(f.baseScale * pulseW, f.baseScale * stretchY, f.baseScale * pulseW);
      f.outer.rotation.z = swayX;
      f.core.scale.set(f.baseScale * pulseW, f.baseScale * (0.94 + 0.12 * stretchY), f.baseScale * pulseW);
      const hPulse = 0.88 + 0.14 * Math.sin(elapsed * 9.2 + f.phase);
      f.hMat.opacity = Math.min(0.78, 0.46 * hPulse + indoorEnv.nightFactor * 0.14);
      const hs = f.baseHalo * (0.94 + 0.08 * hPulse);
      f.halo.scale.set(hs, hs, 1);
    }

    // 7b. 香炉袅袅银雾缓慢旋升
    for (let i = 0; i < incenseWisps.length; i++) {
      const w = incenseWisps[i];
      const life = ((elapsed * 0.24 + w.phase * 0.2) % 1.0);
      w.sprite.position.set(
        Math.sin(elapsed * 1.25 + w.phase) * (0.04 + life * 0.12),
        0.33 + life * 0.92,
        Math.cos(elapsed * 0.95 + w.phase) * (0.03 + life * 0.08)
      );
      const sc = 0.14 + life * 0.34;
      w.sprite.scale.set(sc, sc * 1.25, 1);
      w.mat.opacity = Math.sin(life * Math.PI) * 0.24;
    }

    // 7c. 双圣水钵镜面水波与冰莲轻旋
    westFont.waterMat.uniforms.uTime.value = elapsed;
    westFont.lotusGroup.rotation.y = elapsed * 0.18;
    heroFont.waterMat.uniforms.uTime.value = elapsed;
    heroFont.lotusGroup.rotation.y = elapsed * (0.20 + state.fontPulse * 1.4);

    if (state.fontPulse > 0.001) {
      state.fontPulse = Math.max(0, state.fontPulse - safeDt * 0.58);
      const p = Math.sin(state.fontPulse * Math.PI);
      heroFont.waterMat.uniforms.uPulse.value = p;
      heroFont.auraMat.opacity = 0.24 + p * 0.48;
      const sc = 1.05 + p * 0.65;
      heroFont.aura.scale.set(sc, sc * 0.82, 1);
    } else {
      heroFont.waterMat.uniforms.uPulse.value = 0;
      heroFont.auraMat.opacity = 0.22 + 0.05 * Math.sin(elapsed * 1.8);
      heroFont.aura.scale.set(1.05, 0.85, 1);
    }

    // 7d. 祷文谱架交互冰银光晕衰减
    if (state.prayerPulse > 0.001) {
      state.prayerPulse = Math.max(0, state.prayerPulse - safeDt * 0.62);
      const p = Math.sin(state.prayerPulse * Math.PI);
      prayerGlowMat.opacity = p * 0.52;
      const sc = 1.15 + (1.0 - state.prayerPulse) * 0.48;
      prayerGlow.scale.set(sc, sc * 0.86, 1);
    } else if (prayerGlowMat.opacity > 0) {
      prayerGlowMat.opacity = 0;
    }

    // 7e. 圣画灯条、礼仪烛柱、垂旗、花藤、星尘、花瓣与交互光印更新
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.55, indoorEnv);
    }
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.85, indoorEnv);
    }
    draftEnv.windStrength = 0.14 + indoorEnv.windStrength * 0.36;
    for (let i = 0; i < sanctuaryBanners.length; i++) {
      sanctuaryBanners[i].handle.update(elapsed + sanctuaryBanners[i].phase, draftEnv);
    }
    for (let i = 0; i < gardenVines.length; i++) {
      gardenVines[i].update(elapsed + i * 0.9, indoorEnv);
    }
    for (let i = 0; i < localMotes.length; i++) {
      localMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < petalClusters.length; i++) {
      petalClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
