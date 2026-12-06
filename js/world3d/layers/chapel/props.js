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
  const normals = (worldTex && worldTex.normals) || {};
  const roughs = (worldTex && worldTex.roughness) || {};

  // =========================================================================
  // 纯净青花雪瓷冰纹贴图（洁白瓷釉 + 极细皇家蓝几何纹带 + 香槟金丝细线，彻底杜绝糊斑鬼脸！）
  // =========================================================================
  function makeSacredPorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0.0, '#ffffff');
    bg.addColorStop(0.45, '#f6faff');
    bg.addColorStop(0.85, '#ebf3fd');
    bg.addColorStop(1.0, '#e1ecfb');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 512);

    // 极细冰瓷暗纹（极淡雅冰裂/竖向瓷棱，绝不产生任何深色糊团）
    g.strokeStyle = 'rgba(147, 197, 253, 0.22)';
    g.lineWidth = 1.4;
    for (let x = 16; x < 512; x += 32) {
      g.beginPath();
      g.moveTo(x, 64);
      g.lineTo(x, 448);
      g.stroke();
    }

    // 顶部与底部精细皇家蓝青花边带 + 香槟金双细线
    g.fillStyle = '#1658eb';
    g.fillRect(0, 26, 512, 10);
    g.fillRect(0, 466, 512, 10);
    g.fillStyle = '#2563eb';
    g.fillRect(0, 42, 512, 3);
    g.fillRect(0, 456, 512, 3);
    g.fillStyle = '#e5c16b';
    g.fillRect(0, 18, 512, 4);
    g.fillRect(0, 480, 512, 4);

    // 优雅青花莲瓣细描边（清透镂空线描，无任何实心黑蓝圆斑）
    g.strokeStyle = 'rgba(22, 88, 235, 0.62)';
    g.lineWidth = 2.0;
    const petals = 16;
    const pw = 512 / petals;
    for (let i = 0; i < petals; i++) {
      const cx = (i + 0.5) * pw;
      // 底部莲瓣细描拱
      g.beginPath();
      g.moveTo(cx - pw * 0.45, 450);
      g.quadraticCurveTo(cx - pw * 0.42, 392, cx, 368);
      g.quadraticCurveTo(cx + pw * 0.42, 392, cx + pw * 0.45, 450);
      g.stroke();
      // 顶部垂缨细描拱
      g.beginPath();
      g.moveTo(cx - pw * 0.44, 48);
      g.quadraticCurveTo(cx, 88, cx + pw * 0.44, 48);
      g.stroke();
      // 细金菱点点缀
      g.fillStyle = '#e5c16b';
      g.beginPath();
      g.moveTo(cx, 102);
      g.lineTo(cx + 4, 110);
      g.lineTo(cx, 118);
      g.lineTo(cx - 4, 110);
      g.closePath();
      g.fill();
    }

    // 腰部极细冰蓝金丝双环纹
    g.strokeStyle = 'rgba(22, 88, 235, 0.36)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(0, 244);
    g.lineTo(512, 244);
    g.moveTo(0, 268);
    g.lineTo(512, 268);
    g.stroke();
    g.strokeStyle = 'rgba(229, 193, 107, 0.78)';
    g.lineWidth = 2.0;
    g.beginPath();
    g.moveTo(0, 256);
    g.lineTo(512, 256);
    g.stroke();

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
      color: 0xe6effa,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x25354c),
      emissiveIntensity: 0.14,
      roughness: 0.26,
      metalness: 0.86,
      envMapIntensity: 1.38,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4c06c,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.30, 0.30),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.20,
      roughness: 0.32,
      metalness: 0.84,
      envMapIntensity: 1.42,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc69a4a,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.36, 0.36),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.17,
      roughness: 0.38,
      metalness: 0.82,
      envMapIntensity: 1.36,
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
      color: 0x7c4f30,
      map: darkWoodMap || null,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.020,
      roughnessMap: roughs.walnut || null,
      roughness: 0.44,
      metalness: 0.05,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3820,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.018,
      roughness: 0.46,
      metalness: 0.06,
    })),
    velvetRoyalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1649bd,
      bumpMap: bumps.tapestry || null,
      bumpScale: 0.014,
      roughnessMap: roughs.tapestry || null,
      roughness: 0.78,
      metalness: 0.05,
    })),
    royalEnamel: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1658eb,
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 1.0,
    })),
    beeswax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdf5e0,
      roughness: 0.54,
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
    whiteLily: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xf0f7ff),
      emissiveIntensity: 0.16,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.35,
      side: THREE.DoubleSide,
    })),
    iceLotus: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f4ff,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.20,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.85,
      side: THREE.DoubleSide,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5d8b78,
      emissive: new THREE.Color(0x16382c),
      emissiveIntensity: 0.08,
      roughness: 0.42,
      metalness: 0.06,
      side: THREE.DoubleSide,
    })),
    stemGreen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b7762,
      roughness: 0.56,
      metalness: 0.04,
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

  // 车制纯净雪瓷冰纹花瓮 + 多层立体 3D 白色圣百合花束（彻底删除锯齿纸片假花与纸板水晶刺！）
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
  ], 26));

  // 3D 弯曲圣百合花瓣几何体（微弧向外舒卷，带中脉立体曲率）
  function buildCurvedPetalGeo(len, halfW, curlOut, cupDepth) {
    const segU = 4, segV = 8;
    const geo = new THREE.PlaneGeometry(1, 1, segU, segV);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) * 2.0; // -1..1 across width
      const v = pos.getY(i) + 0.5; // 0 (base) .. 1 (tip)
      const widthEnv = Math.sin(Math.pow(v, 0.72) * Math.PI);
      const x = u * halfW * widthEnv;
      const y = v * len;
      const recurveZ = Math.pow(v, 1.85) * curlOut - (1.0 - u * u) * cupDepth * widthEnv;
      pos.setXYZ(i, x, y, recurveZ);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const lilyPetalOuterGeo = buildCurvedPetalGeo(0.165, 0.046, 0.092, 0.016);
  const lilyPetalInnerGeo = buildCurvedPetalGeo(0.152, 0.040, 0.070, 0.014);
  const lilyBudGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.020, 0.03),
    new THREE.Vector2(0.032, 0.075),
    new THREE.Vector2(0.022, 0.125),
    new THREE.Vector2(0.002, 0.16),
  ], 10));
  const lanceLeafGeo = buildCurvedPetalGeo(0.32, 0.044, 0.13, 0.012);
  const stamenFilamentGeo = tracker.geo(new THREE.CylinderGeometry(0.003, 0.004, 0.105, 5));
  const stamenAntherGeo = tracker.geo(new THREE.SphereGeometry(0.0085, 6, 6));
  const lotusPetalGeo = tracker.geo(new THREE.OctahedronGeometry(0.044, 0));

  function createWhiteMadonnaLily(scale = 1.0) {
    const fl = new THREE.Group();
    // 外层 3 片 + 内层 3 片舒卷洁白圣百合 3D 立体花瓣
    for (let i = 0; i < 6; i++) {
      const isOuter = i < 3;
      const a = ((i % 3) / 3) * Math.PI * 2 + (isOuter ? 0 : Math.PI / 3);
      const pHolder = new THREE.Group();
      pHolder.rotation.y = a;
      const petal = new THREE.Mesh(isOuter ? lilyPetalOuterGeo : lilyPetalInnerGeo, isOuter ? mats.whiteLily : mats.iceLotus);
      petal.rotation.x = isOuter ? 0.56 : 0.42;
      pHolder.add(petal);
      fl.add(pHolder);
    }
    // 6 枚鎏金花药雄蕊
    for (let s = 0; s < 6; s++) {
      const sa = (s / 6) * Math.PI * 2 + 0.25;
      const sg = new THREE.Group();
      sg.rotation.y = sa;
      sg.rotation.x = 0.22;
      const fil = new THREE.Mesh(stamenFilamentGeo, mats.stemGreen);
      fil.position.y = 0.052;
      const ant = new THREE.Mesh(stamenAntherGeo, mats.gold);
      ant.scale.set(0.75, 1.5, 0.75);
      ant.position.y = 0.108;
      sg.add(fil, ant);
      fl.add(sg);
    }
    if (scale !== 1.0) fl.scale.setScalar(scale);
    return fl;
  }

  function createSacredLilyUrn({ scale = 1.0, seed = 13, withShadow = true } = {}) {
    const ug = new THREE.Group();
    const body = new THREE.Mesh(urnGeo, mats.porcelain);
    body.castShadow = true;
    body.receiveShadow = true;
    ug.add(body);

    const lip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.012, 8, 24)), mats.gold);
    lip.rotation.x = Math.PI * 0.5;
    lip.position.y = 0.828;
    const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.010, 8, 22)), mats.royalEnamel);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.y = 0.748;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.176, 0.012, 8, 24)), mats.gold);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.028;
    ug.add(lip, neckRing, footRing);

    // 多层纯 3D 雕塑白色圣百合花束（弯曲花茎 + 舒展 3D 剑叶 + 8 朵 6 瓣舒卷圣百合 + 3 枚花苞）
    const crown = new THREE.Group();
    crown.position.y = 0.78;

    // 10 片舒展垂弧 3D 翠银百合长叶
    for (let f = 0; f < 10; f++) {
      const a = (f / 10) * Math.PI * 2 + seed * 0.17;
      const tier = f % 2;
      const holder = new THREE.Group();
      holder.rotation.y = a;
      const leaf = new THREE.Mesh(lanceLeafGeo, mats.silverLeaf);
      leaf.position.set(0, 0.02 + tier * 0.06, 0.07);
      leaf.rotation.x = 0.72 + tier * 0.24;
      leaf.scale.setScalar(0.95 + tier * 0.18);
      holder.add(leaf);
      crown.add(holder);
    }

    // 8 朵高低错落的纯 3D 盛放圣百合（含弯曲立体花茎）
    const lilySpots = [
      { x: 0.0, y: 0.52, z: 0.0, rx: 0.08, rz: 0.0, s: 1.08 },
      { x: -0.17, y: 0.39, z: 0.13, rx: 0.54, rz: 0.42, s: 0.96 },
      { x: 0.18, y: 0.41, z: 0.12, rx: 0.50, rz: -0.46, s: 0.98 },
      { x: -0.16, y: 0.35, z: -0.16, rx: -0.52, rz: 0.38, s: 0.92 },
      { x: 0.16, y: 0.36, z: -0.15, rx: -0.48, rz: -0.40, s: 0.94 },
      { x: 0.0, y: 0.28, z: 0.23, rx: 0.72, rz: 0.0, s: 0.90 },
      { x: -0.24, y: 0.26, z: -0.02, rx: 0.15, rz: 0.72, s: 0.88 },
      { x: 0.24, y: 0.27, z: -0.02, rx: 0.15, rz: -0.70, s: 0.88 },
    ];
    for (let i = 0; i < lilySpots.length; i++) {
      const sp = lilySpots[i];
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sp.x * 0.18, -0.04, sp.z * 0.18),
        new THREE.Vector3(sp.x * 0.62, sp.y * 0.55, sp.z * 0.62),
        new THREE.Vector3(sp.x, sp.y, sp.z),
      ]);
      crown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0085, 5, false)), mats.stemGreen));
      const bloom = createWhiteMadonnaLily(sp.s);
      bloom.position.set(sp.x, sp.y, sp.z);
      bloom.rotation.set(sp.rx, i * 0.7, sp.rz);
      crown.add(bloom);
    }

    // 顶冠 3 枚挺拔含苞待放的圣百合花蕾
    [
      [-0.08, 0.58, -0.06, -0.18, 0.22],
      [0.09, 0.56, -0.05, -0.15, -0.24],
      [0.01, 0.62, 0.08, 0.20, 0.04],
    ].forEach(([bx, by, bz, rx, rz]) => {
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(bx * 0.6, by * 0.55, bz * 0.6),
        new THREE.Vector3(bx, by, bz),
      ]);
      crown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bCurve, 6, 0.007, 5, false)), mats.stemGreen));
      const bud = new THREE.Mesh(lilyBudGeo, mats.whiteLily);
      bud.position.set(bx, by, bz);
      bud.rotation.set(rx, 0, rz);
      crown.add(bud);
    });

    ug.add(crown);

    if (withShadow) {
      const urnAo = H.createContactShadowDecal(tracker, {
        w: 0.86,
        d: 0.86,
        opacity: 0.30,
        y: 0.004 / Math.max(0.5, scale),
        shape: 'oval',
        color: 0x1e2436,
      });
      urnAo.name = 'chapel_lily_urn_ao';
      urnAo.renderOrder = 3;
      if (urnAo.material) {
        urnAo.material.depthWrite = false;
        urnAo.material.depthTest = true;
      }
      ug.add(urnAo);
    }
    if (scale !== 1.0) ug.scale.setScalar(scale);

    updaters.push((dt, elapsed) => {
      crown.rotation.z = Math.sin(elapsed * 1.15 + seed) * 0.012;
      crown.rotation.x = Math.cos(elapsed * 0.92 + seed) * 0.008;
    });
    return ug;
  }

  // 小巧矮白瓷金边窗台百合花盆（专配米白雪瓷石窗台平面 y=1.390：稳固宽底、清晰可见白瓷花盆与金边、零失支撑感！）
  const sillPlanterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.158, 0.0),
    new THREE.Vector2(0.152, 0.032),
    new THREE.Vector2(0.128, 0.068),
    new THREE.Vector2(0.205, 0.145),
    new THREE.Vector2(0.228, 0.215),
    new THREE.Vector2(0.206, 0.252),
    new THREE.Vector2(0.244, 0.278),
    new THREE.Vector2(0.232, 0.286),
    new THREE.Vector2(0.186, 0.246),
    new THREE.Vector2(0.002, 0.235),
  ], 24));

  function createSillLilyPlanter({ scale = 1.0, seed = 35 } = {}) {
    const pg = new THREE.Group();
    const pot = new THREE.Mesh(sillPlanterGeo, mats.porcelain);
    pot.castShadow = true;
    pot.receiveShadow = true;
    pg.add(pot);

    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.238, 0.012, 8, 24)), mats.gold);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.280;
    const collarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.009, 8, 22)), mats.royalEnamel);
    collarRing.rotation.x = Math.PI * 0.5;
    collarRing.position.y = 0.246;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.156, 0.011, 8, 24)), mats.gold);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.022;
    pg.add(lipRing, collarRing, footRing);

    const crown = new THREE.Group();
    crown.position.y = 0.245;

    // 8 片垂弧 3D 翠银百合长叶（靠窗一侧挺拔前倾，100% 远离后方彩绘玻璃窗框与玻璃面！）
    for (let f = 0; f < 8; f++) {
      const a = (f / 8) * Math.PI * 2 + seed * 0.19;
      const tier = f % 2;
      const isBackSide = Math.cos(a) < -0.10;
      const holder = new THREE.Group();
      holder.rotation.y = a;
      const leaf = new THREE.Mesh(lanceLeafGeo, mats.silverLeaf);
      leaf.position.set(0, 0.02 + tier * 0.04, isBackSide ? 0.022 : 0.058);
      leaf.rotation.x = isBackSide ? (0.18 + tier * 0.06) : (0.58 + tier * 0.16);
      leaf.scale.setScalar((isBackSide ? 0.56 : 0.74) + tier * 0.08);
      holder.add(leaf);
      crown.add(holder);
    }

    // 6 朵高低错落盛放 3D 白色圣百合（整体微倾面向中殿，绝不向后触碰窗框）
    const sillLilies = [
      { x: 0.0, y: 0.44, z: 0.04, rx: 0.20, rz: 0.0, s: 1.00 },
      { x: -0.15, y: 0.34, z: 0.12, rx: 0.56, rz: 0.38, s: 0.92 },
      { x: 0.15, y: 0.35, z: 0.12, rx: 0.54, rz: -0.40, s: 0.92 },
      { x: -0.13, y: 0.34, z: -0.04, rx: -0.16, rz: 0.32, s: 0.84 },
      { x: 0.13, y: 0.34, z: -0.04, rx: -0.16, rz: -0.32, s: 0.84 },
      { x: 0.0, y: 0.25, z: 0.18, rx: 0.72, rz: 0.0, s: 0.88 },
    ];
    for (let i = 0; i < sillLilies.length; i++) {
      const sp = sillLilies[i];
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sp.x * 0.16, -0.03, sp.z * 0.16),
        new THREE.Vector3(sp.x * 0.60, sp.y * 0.55, sp.z * 0.60),
        new THREE.Vector3(sp.x, sp.y, sp.z),
      ]);
      crown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.008, 5, false)), mats.stemGreen));
      const bloom = createWhiteMadonnaLily(sp.s);
      bloom.position.set(sp.x, sp.y, sp.z);
      bloom.rotation.set(sp.rx, i * 0.65, sp.rz);
      crown.add(bloom);
    }

    [
      [-0.07, 0.49, -0.03, -0.14, 0.18],
      [0.07, 0.48, -0.02, -0.12, -0.18],
    ].forEach(([bx, by, bz, rx, rz]) => {
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(bx * 0.6, by * 0.55, bz * 0.6),
        new THREE.Vector3(bx, by, bz),
      ]);
      crown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bCurve, 6, 0.0068, 5, false)), mats.stemGreen));
      const bud = new THREE.Mesh(lilyBudGeo, mats.whiteLily);
      bud.position.set(bx, by, bz);
      bud.rotation.set(rx, 0, rz);
      crown.add(bud);
    });

    pg.add(crown);
    pg.add(H.createContactShadowDecal(tracker, { w: 0.44, d: 0.44, opacity: 0.50, y: 0.004 }));
    if (scale !== 1.0) pg.scale.setScalar(scale);

    updaters.push((dt, elapsed) => {
      crown.rotation.z = Math.sin(elapsed * 1.12 + seed) * 0.011;
      crown.rotation.x = Math.cos(elapsed * 0.90 + seed) * 0.007;
    });
    return pg;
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

    const menorahDripGeo = tracker.geo(new THREE.CylinderGeometry(0.0045, 0.003, 0.065, 5));
    const menorahDropGeo = tracker.geo(new THREE.SphereGeometry(0.0052, 5, 5));
    for (let i = 0; i < branchSpecs.length; i++) {
      const bs = branchSpecs[i];
      const cup = new THREE.Mesh(candCupGeo, mats.gold);
      cup.position.set(bs.x, bs.y, 0);
      const wax = new THREE.Mesh(altarWaxGeo, mats.beeswax);
      wax.scale.y = bs.h / 0.24;
      wax.position.set(bs.x, bs.y + 0.02 + bs.h * 0.5, 0);
      const dSide = i % 2 === 0 ? 1 : -1;
      const drip = new THREE.Mesh(menorahDripGeo, mats.beeswax);
      drip.position.set(bs.x + dSide * 0.017, bs.y + 0.02 + bs.h - 0.036, 0.006);
      const drop = new THREE.Mesh(menorahDropGeo, mats.beeswax);
      drop.position.set(bs.x + dSide * 0.017, bs.y + 0.02 + bs.h - 0.068, 0.006);
      cg.add(cup, wax, drip, drop);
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

    // 清澈半透明波纹冰水 GLSL 镜面（纯净同心涟漪 + 透显底部雪瓷内壁，彻底消除 4 瓣深色鬼脸斑！）
    const basinFloor = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.38, 24)), mats.snowPorcelainPure);
    basinFloor.rotation.x = -Math.PI * 0.5;
    basinFloor.position.y = 0.955;
    fg.add(basinFloor);

    const waterMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uRippleTime: { value: -10.0 },
        uPulse: { value: 0.0 },
        uDeepCol: { value: new THREE.Color(0x60a5fa) },
        uGlowCol: { value: new THREE.Color(0xe0f5ff) },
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
          // 纯净同心柔波与水下焦散高光（零对称暗斑）
          float ring1 = 0.5 + 0.5 * sin(r * 22.0 - uTime * 2.1);
          float ring2 = 0.5 + 0.5 * sin(r * 34.0 - uTime * 2.9 + 1.4);
          float caustic = smoothstep(0.62, 0.98, ring1 * 0.6 + ring2 * 0.4) * (1.0 - r * 0.55);
          float age = uTime - uRippleTime;
          float wave = 0.0;
          if (age > 0.0 && age < 2.8) {
            float rad1 = age * 0.42;
            float rad2 = max(0.0, age - 0.35) * 0.40;
            float fade = 1.0 - age / 2.8;
            wave += smoothstep(0.08, 0.0, abs(r - rad1)) * fade;
            wave += smoothstep(0.07, 0.0, abs(r - rad2)) * fade * 0.7;
          }
          vec3 col = mix(uDeepCol, uGlowCol, 0.52 + (1.0 - r) * 0.24 + caustic * 0.26);
          col += vec3(0.95, 0.99, 1.0) * (caustic * 0.28 + wave * 0.80 + uPulse * 0.35);
          float rimSpec = smoothstep(0.78, 0.98, r) * 0.20;
          float alpha = clamp(0.56 + r * 0.16 + caustic * 0.14 + wave * 0.24 + rimSpec, 0.0, 0.92);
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

    const fontAo = H.createContactShadowDecal(tracker, {
      w: 1.18,
      d: 1.18,
      opacity: 0.30,
      y: 0.004 / Math.max(0.5, scale),
      shape: 'oval',
      color: 0x1e2436,
    });
    fontAo.name = interactive ? 'chapel_hero_font_ao' : 'chapel_west_font_ao';
    fontAo.renderOrder = 3;
    if (fontAo.material) {
      fontAo.material.depthWrite = false;
      fontAo.material.depthTest = true;
    }
    fg.add(fontAo);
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

      // 1e. 可逆替换祭坛台面简陋圆柱圣杯（0.76, 1.78..1.94, -4.19）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs(tmpW.x - 0.76) < 0.15 &&
        Math.abs(tmpW.z - (-4.19)) < 0.20 &&
        tmpW.y > 1.65 &&
        tmpW.y < 2.20
      ) {
        hideTemporarily(obj);
      }
    });
  }

  // 右侧花园门廊补建细腻垂藤与雪白冰莲花环（高挂门拱上方 y=5.10 / height=1.65，底沿 3.45 彻底避开 y=3.1 门廊火炬与东端墙画作！）
  const gardenVines = [];
  [-1.32, 1.32].forEach((oz, vi) => {
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vi === 0 ? 'ivy' : 'frostBloom',
      width: 0.54,
      height: 1.65,
      depth: 0.30,
      layers: 5,
      color: vi === 0 ? 0xdbeee8 : 0xeaf6ff,
      swayAmp: 0.020,
      withShadow: false,
      seed: 61 + vi * 17,
    });
    vine.position.set(16.72, 5.10, 0.4 + oz);
    vine.rotation.y = -Math.PI * 0.5;
    group.add(vine);
    gardenVines.push(vine);
  });

  // 西门精雕雪瓷圣水盆（原位 -12.2, 0, -2.55 升级）
  const westFont = createPorcelainHolyWaterFont({ interactive: false, scale: 1.08 });
  westFont.group.position.set(-12.2, 0, -2.55);
  group.add(westFont.group);

  // =========================================================================
  // 2. R5 ① 水晶祭坛圣烛与圣器礼仪组（同步校准后祭坛台面 y=1.728，圣杯与圣盘/香炉彻底零互插！）
  // =========================================================================
  const altarSurfaceY = 1.728;

  // 双侧车制银金七枝圣烛台（坐落于祭坛台面 ±1.44, 1.728, -4.56）
  [-1.44, 1.44].forEach((cx, ci) => {
    const menorah = createSevenBranchCandelabra(ci * 3.1 + 0.5);
    menorah.position.set(cx, altarSurfaceY, -4.56);
    menorah.rotation.y = ci === 0 ? 0.16 : -0.16;
    group.add(menorah);
  });

  // 原位升级车制银金水晶圣杯与圣盘（0.74, 1.728, -4.19；圣盘移至圣杯内侧 x=-0.20，与 1.24 处鎏金香炉留出 >=0.24m 清爽净距！）
  const chaliceProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.082, 0.0),
    new THREE.Vector2(0.074, 0.016),
    new THREE.Vector2(0.030, 0.044),
    new THREE.Vector2(0.020, 0.106),
    new THREE.Vector2(0.038, 0.132),
    new THREE.Vector2(0.020, 0.154),
    new THREE.Vector2(0.066, 0.200),
    new THREE.Vector2(0.090, 0.282),
    new THREE.Vector2(0.098, 0.310),
    new THREE.Vector2(0.088, 0.310),
    new THREE.Vector2(0.062, 0.212),
    new THREE.Vector2(0.002, 0.190),
  ];
  const chaliceGeo = tracker.geo(new THREE.LatheGeometry(chaliceProfile, 22));

  const sacredChalice = new THREE.Group();
  sacredChalice.position.set(0.74, altarSurfaceY, -4.19);
  sacredChalice.add(new THREE.Mesh(chaliceGeo, mats.gold));
  const chaliceGemBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.0075, 6, 20)), mats.crystal);
  chaliceGemBand.rotation.x = Math.PI * 0.5;
  chaliceGemBand.position.y = 0.270;
  const patenDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.102, 0.012, 20)), mats.silver);
  patenDisc.position.set(-0.21, 0.006, 0.06);
  sacredChalice.add(chaliceGemBand, patenDisc, H.createContactShadowDecal(tracker, { w: 0.24, d: 0.24, opacity: 0.34, y: 0.004 }));
  group.add(sacredChalice);

  // 左侧水晶圣杯与银边圣油瓶（-1.18, 1.728, -4.08）
  const crystalChalice = new THREE.Group();
  crystalChalice.position.set(-1.18, altarSurfaceY, -4.08);
  const cCup = new THREE.Mesh(chaliceGeo, mats.crystal);
  cCup.scale.setScalar(0.86);
  const cRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.006, 6, 18)), mats.silver);
  cRim.rotation.x = Math.PI * 0.5;
  cRim.position.y = 0.266;
  crystalChalice.add(cCup, cRim, H.createContactShadowDecal(tracker, { w: 0.22, d: 0.22, opacity: 0.32, y: 0.004 }));
  group.add(crystalChalice);

  // 右侧鎏金雕花三足香炉 + 袅袅升腾银雾（+1.24, 1.728, -4.08，与圣杯圣盘零穿模！）
  const censerGroup = new THREE.Group();
  censerGroup.position.set(1.24, altarSurfaceY, -4.08);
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

  // 入口英雄级雪瓷圣水钵（前移至 9.45, 0, 2.95，距右前簇柱 9.85,4.55 柱脚留出 >=0.22m 清爽呼吸净距，彻底零穿柱！）
  const heroFont = createPorcelainHolyWaterFont({ interactive: true, scale: 1.0 });
  heroFont.group.position.set(9.45, 0, 2.95);
  group.add(heroFont.group);

  // =========================================================================
  // 3. R5 ② 礼拜长椅细节精修、胡桃木赞美诗诵经谱架与圣器侧供桌
  // =========================================================================

  // 3a. 英雄级胡桃木雕花赞美诗诵经谱架（配四足哥特飞扶壁爪脚与雕花镂空铜书栏，归位 3.68, 0, -1.32）
  const lecternGroup = new THREE.Group();
  lecternGroup.name = 'chapel_wood_lectern';
  lecternGroup.position.set(3.68, 0, -1.32);
  lecternGroup.rotation.y = -0.32;

  const lecternPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.055),
    new THREE.Vector2(0.145, 0.11),
    new THREE.Vector2(0.082, 0.22),
    new THREE.Vector2(0.066, 0.56),
    new THREE.Vector2(0.095, 0.62),
    new THREE.Vector2(0.060, 0.68),
    new THREE.Vector2(0.056, 0.96),
    new THREE.Vector2(0.11, 1.02),
    new THREE.Vector2(0.002, 1.05),
  ], 16));
  const lecternPed = new THREE.Mesh(lecternPedGeo, mats.walnut);
  lecternPed.castShadow = true;
  const lecternOctPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.30, 0.055, 8)), mats.walnutDark);
  lecternOctPlinth.position.y = 0.0275;
  lecternGroup.add(lecternPed, lecternOctPlinth);

  // 四足哥特胡桃木卷爪扶壁 + 黄铜脚垫
  for (let f = 0; f < 4; f++) {
    const a = (f / 4) * Math.PI * 2 + Math.PI * 0.25;
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.09, 0.34, Math.sin(a) * 0.09),
      new THREE.Vector3(Math.cos(a) * 0.21, 0.18, Math.sin(a) * 0.21),
      new THREE.Vector3(Math.cos(a) * 0.28, 0.035, Math.sin(a) * 0.28),
    ]);
    const claw = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(clawCurve, 10, 0.022, 6, false)), mats.walnutDark);
    const clawPad = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.034, 0.022, 8)), mats.gold);
    clawPad.position.set(Math.cos(a) * 0.28, 0.011, Math.sin(a) * 0.28);
    lecternGroup.add(claw, clawPad);
  }

  const lecternCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.096, 0.012, 8, 18)), mats.gold);
  lecternCollar.rotation.x = Math.PI * 0.5;
  lecternCollar.position.y = 0.62;
  lecternGroup.add(lecternCollar);

  // 倾斜雕花诵经台板 + 皇家蓝金边垂布 + 鎏金托书挡条与顶沿哥特尖拱花丝眉饰
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 1.08, 0.02);
  deskGroup.rotation.x = 0.26;
  const deskBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.045, 0.52)), mats.walnutDark);
  const deskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.048, 0.035)), mats.gold);
  deskLip.position.set(0, 0.032, 0.25);
  const deskCrestRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.020, 0.022)), mats.gold);
  deskCrestRail.position.set(0, 0.048, -0.25);
  [-0.24, 0, 0.24].forEach((gx) => {
    const gArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.008, 6, 12, Math.PI)), mats.gold);
    gArch.position.set(gx, 0.048, -0.25);
    deskGroup.add(gArch);
  });
  const deskCloth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.052, 0.54)), mats.velvetRoyalBlue);
  deskCloth.position.set(0, 0.002, 0);
  const deskDrop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.36, 0.022)), mats.velvetRoyalBlue);
  deskDrop.position.set(0, -0.18, -0.265);
  const deskDropGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.032, 0.028)), mats.gold);
  deskDropGold.position.set(0, -0.35, -0.265);
  deskGroup.add(deskBoard, deskLip, deskCrestRail, deskCloth, deskDrop, deskDropGold);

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

  const lecternAo = H.createContactShadowDecal(tracker, { w: 0.88, d: 0.88, opacity: 0.32, y: 0.004, color: 0x1e2436 });
  lecternAo.renderOrder = 3;
  lecternGroup.add(lecternAo);
  group.add(lecternGroup);
  updaters.push((dt, elapsed) => { prayerBookStack.update(elapsed); });

  // 3b. 4 排礼拜长椅细节精修：皇家蓝丝绒祈祷软垫（稳坐于原深红底座 y=0.550 之上）、赞美诗集（稳放于软垫顶面 y=0.595 零下陷）与外挑过道卷草壁挂铜烛架（彻底避开端板三叶尖顶零穿模！）
  const pewCoords = [
    { x: -5.55, z: -3.55, len: 3.6, aisleSign: 1, aisleWallX: -3.69, seed: 12 },
    { x: -5.55, z: -2.42, len: 3.6, aisleSign: 1, aisleWallX: -3.69, seed: 24 },
    { x: 5.45, z: -3.55, len: 3.4, aisleSign: -1, aisleWallX: 3.69, seed: 36 },
    { x: 5.45, z: -2.42, len: 3.4, aisleSign: -1, aisleWallX: 3.69, seed: 48 },
  ];
  const cushionGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.044, 0.34));
  const tasselDotGeo = tracker.geo(new THREE.SphereGeometry(0.016, 6, 6));
  const pewBracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.022, 0.16, 0.068));
  const pewWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.021, 0.19, 8));
  const pewDripGeo = tracker.geo(new THREE.CylinderGeometry(0.0045, 0.003, 0.055, 5));

  for (let i = 0; i < pewCoords.length; i++) {
    const pw = pewCoords[i];
    // 椅面整齐摆放 3 枚皇家蓝丝绒祈祷软垫（Y∈[0.550, 0.594]，与底座严密叠合零穿模）+ 香槟金四角软穗
    [-pw.len * 0.30, 0.0, pw.len * 0.30].forEach((ox) => {
      const pad = new THREE.Mesh(cushionGeo, mats.velvetRoyalBlue);
      pad.position.set(pw.x + ox, 0.572, pw.z - 0.01);
      group.add(pad);
      [[-0.34, -0.15], [0.34, -0.15], [-0.34, 0.15], [0.34, 0.15]].forEach(([tx, tz]) => {
        const ts = new THREE.Mesh(tasselDotGeo, mats.gold);
        ts.position.set(pw.x + ox + tx, 0.576, pw.z - 0.01 + tz);
        group.add(ts);
      });
    });

    // 长椅坐席侧端陈列烫银《圣霜颂歌集》书叠（稳坐软垫顶面 y = 0.596，彻底告别陷垫！）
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
    const hx = pw.x + (pw.x < 0 ? pw.len * 0.30 : -pw.len * 0.30);
    hymnal.position.set(hx, 0.596, pw.z - 0.01);
    hymnal.rotation.y = pw.x < 0 ? 0.24 : -0.24;
    group.add(hymnal);
    updaters.push((dt, elapsed) => { hymnal.update(elapsed); });

    // 长椅靠过道外端板锚固 S 形鎏金卷草壁挂小烛架（烛杆内移至 |x|=3.61、y 起自 1.15，100% 避开三叶尖顶端板与祭坛第 1 阶 ±3.50！）
    const sconceG = new THREE.Group();
    const cz = pw.z + 0.04;
    const plate = new THREE.Mesh(pewBracketPlateGeo, mats.antiqueGold);
    plate.position.set(pw.aisleWallX, 1.06, cz);
    const dir = pw.aisleSign;
    const candX = pw.aisleWallX + dir * 0.085;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pw.aisleWallX, 1.02, cz),
      new THREE.Vector3(pw.aisleWallX + dir * 0.050, 1.05, cz),
      new THREE.Vector3(candX, 1.15, cz),
      new THREE.Vector3(candX, 1.36, cz),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.011, 6, false)), mats.gold);
    const cup = new THREE.Mesh(candCupGeo, mats.gold);
    cup.position.set(candX, 1.36, cz);
    const wax = new THREE.Mesh(pewWaxGeo, mats.beeswax);
    wax.position.set(candX, 1.475, cz);
    const drip = new THREE.Mesh(pewDripGeo, mats.beeswax);
    drip.position.set(candX + dir * 0.018, 1.525, cz + 0.008);
    sconceG.add(plate, arm, cup, wax, drip);
    group.add(sconceG);
    createSoftCandleFlame(group, candX, 1.57, cz, {
      scale: 0.62,
      haloScale: 0.42,
      haloColor: 0xffd888,
      phase: i * 1.7 + 0.3,
    });
  }

  // 3c. 西侧廊贵族圣器供桌（-10.8, 0, -3.85）：0.94m 优雅侧供桌（台布顶面 y=0.950、茶具与经书稳落 y=0.954 零浮空零沉陷！）
  const credenceGroup = new THREE.Group();
  credenceGroup.position.set(-10.8, 0, -3.85);
  credenceGroup.rotation.y = 0.22;

  const credTopShape = new THREE.Shape();
  const cHw = 0.76, cHd = 0.36, cRad = 0.16;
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
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 16,
  }));
  credTopGeo.rotateX(Math.PI * 0.5);
  const credTop = new THREE.Mesh(credTopGeo, mats.walnut);
  credTop.position.y = 0.915;
  credTop.castShadow = true;
  credTop.receiveShadow = true;

  // 雕花胡桃木裙板围框 + 香槟金细边线 + 下层搁板与 H 形雕花横撑（总台面高 0.94m）
  const credApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.11, 0.56)), mats.walnutDark);
  credApron.position.y = 0.820;
  const credApronGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.29, 0.020, 0.59)), mats.gold);
  credApronGold.position.y = 0.768;
  const credMarble = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.30, 0.018, 0.58)), mats.snowPorcelainPure);
  credMarble.position.y = 0.932;
  const credShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.036, 0.46)), mats.walnutDark);
  credShelf.position.y = 0.25;
  const credShelfGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.015, 0.48)), mats.antiqueGold);
  credShelfGold.position.y = 0.27;
  const credCenterStretcher = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 1.12, 10)), mats.walnut);
  credCenterStretcher.rotation.z = Math.PI * 0.5;
  credCenterStretcher.position.y = 0.22;
  credenceGroup.add(credTop, credApron, credApronGold, credMarble, credShelf, credShelfGold, credCenterStretcher);

  // 垂褶皇家蓝金大马士革织锦桌布（512x512 高精程序化刺绣织锦纹 + 多谐波柔和丝绒垂褶，彻底移除硬八面体黄块与粗齿锥！）
  let credBrocadeTex = null;
  if (typeof document !== 'undefined' && document.createElement) {
    const bc = document.createElement('canvas');
    bc.width = 512;
    bc.height = 512;
    const bctx = bc.getContext('2d');
    if (bctx) {
      const grad = bctx.createLinearGradient(0, 0, 512, 0);
      grad.addColorStop(0.0, '#0f2b70');
      grad.addColorStop(0.22, '#1646b4');
      grad.addColorStop(0.50, '#1e58da');
      grad.addColorStop(0.78, '#1646b4');
      grad.addColorStop(1.0, '#0f2b70');
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, 512, 512);
      // 柔和冰蓝斜格大马士革织锦暗纹 + 菱心小十字点饰
      bctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
      bctx.lineWidth = 1.6;
      for (let k = -512; k < 1024; k += 40) {
        bctx.beginPath();
        bctx.moveTo(k, 0);
        bctx.lineTo(k + 512, 512);
        bctx.stroke();
        bctx.beginPath();
        bctx.moveTo(k + 512, 0);
        bctx.lineTo(k, 512);
        bctx.stroke();
      }
      bctx.fillStyle = 'rgba(224, 242, 254, 0.11)';
      for (let gy = 20; gy < 460; gy += 40) {
        for (let gx = 20; gx < 500; gx += 40) {
          bctx.beginPath();
          bctx.moveTo(gx, gy - 5);
          bctx.lineTo(gx + 5, gy);
          bctx.lineTo(gx, gy + 5);
          bctx.lineTo(gx - 5, gy);
          bctx.closePath();
          bctx.fill();
        }
      }
      // 双层精雅金丝绣框 + 四角金丝回纹小花结
      bctx.strokeStyle = '#dfba62';
      bctx.lineWidth = 10;
      bctx.strokeRect(20, 16, 472, 444);
      bctx.strokeStyle = 'rgba(248, 228, 166, 0.78)';
      bctx.lineWidth = 3;
      bctx.strokeRect(36, 32, 440, 412);
      bctx.fillStyle = '#f3d88b';
      [[48, 44], [464, 44], [48, 432], [464, 432]].forEach(([fx, fy]) => {
        bctx.beginPath();
        bctx.arc(fx, fy, 7, 0, Math.PI * 2);
        bctx.fill();
      });
      // 织入布面的精雅霜星金绣纹章（512 高精双环珠链 + 8 芒金银交替星瓣 + 蓝宝核心）
      bctx.save();
      bctx.translate(256, 236);
      bctx.strokeStyle = 'rgba(232, 198, 112, 0.78)';
      bctx.lineWidth = 3.6;
      bctx.beginPath();
      bctx.arc(0, 0, 78, 0, Math.PI * 2);
      bctx.stroke();
      bctx.strokeStyle = 'rgba(186, 230, 253, 0.56)';
      bctx.lineWidth = 1.8;
      bctx.beginPath();
      bctx.arc(0, 0, 68, 0, Math.PI * 2);
      bctx.stroke();
      for (let d = 0; d < 16; d++) {
        const da = (d / 16) * Math.PI * 2;
        bctx.fillStyle = d % 2 === 0 ? '#f3d88b' : '#dbeafe';
        bctx.beginPath();
        bctx.arc(Math.cos(da) * 73, Math.sin(da) * 73, 2.4, 0, Math.PI * 2);
        bctx.fill();
      }
      for (let r = 0; r < 8; r++) {
        bctx.save();
        bctx.rotate((r / 8) * Math.PI * 2);
        bctx.fillStyle = r % 2 === 0 ? '#f2d482' : '#d5ecff';
        bctx.beginPath();
        bctx.moveTo(0, r % 2 === 0 ? -62 : -40);
        bctx.lineTo(9.5, -11);
        bctx.lineTo(0, 0);
        bctx.lineTo(-9.5, -11);
        bctx.closePath();
        bctx.fill();
        bctx.restore();
      }
      bctx.fillStyle = '#1d4ed8';
      bctx.beginPath();
      bctx.arc(0, 0, 11, 0, Math.PI * 2);
      bctx.fill();
      bctx.strokeStyle = '#f6df98';
      bctx.lineWidth = 2.4;
      bctx.stroke();
      bctx.restore();
      // 底沿细密金丝编织流苏穗边
      bctx.fillStyle = '#c89e47';
      bctx.fillRect(16, 464, 480, 6);
      for (let fx = 16; fx < 496; fx += 8) {
        bctx.fillStyle = (fx % 16 === 0) ? '#e5c168' : '#b78d3c';
        bctx.fillRect(fx, 470, 4.5, 42);
      }
      credBrocadeTex = new THREE.CanvasTexture(bc);
      if ('SRGBColorSpace' in THREE) credBrocadeTex.colorSpace = THREE.SRGBColorSpace;
      if (typeof credBrocadeTex.anisotropy === 'number') credBrocadeTex.anisotropy = 8;
      credBrocadeTex.needsUpdate = true;
      tracker.tex(credBrocadeTex);
    }
  }
  const credBrocadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: credBrocadeTex ? 0xffffff : 0x1649bd,
    map: credBrocadeTex || null,
    emissiveMap: credBrocadeTex || null,
    emissive: new THREE.Color(0xcbdfff),
    emissiveIntensity: credBrocadeTex ? 0.14 : 0.0,
    bumpMap: bumps.tapestry || null,
    bumpScale: 0.012,
    roughnessMap: roughs.tapestry || null,
    roughness: 0.78,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));

  const credClothTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.022, 0.76)), mats.velvetRoyalBlue);
  credClothTop.position.y = 0.942;
  const credClothTopTrimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.025, 0.77)), mats.gold);
  credClothTopTrimL.position.set(-0.548, 0.944, 0);
  const credClothTopTrimR = credClothTopTrimL.clone();
  credClothTopTrimR.position.x = 0.548;
  credenceGroup.add(credClothTop, credClothTopTrimL, credClothTopTrimR);

  // 前后垂褶织锦布幅（高度 0.44m 自 y=0.94 自然垂至 y=0.50，柔美多层垂褶！）
  const credDropGeo = tracker.geo(new THREE.PlaneGeometry(1.12, 0.44, 22, 8));
  const cdPos = credDropGeo.attributes.position;
  for (let i = 0; i < cdPos.count; i++) {
    const px = cdPos.getX(i);
    const py = cdPos.getY(i);
    const df = Math.max(0, Math.min(1, (0.22 - py) / 0.44));
    const wave = (Math.sin(px * 13.0) * 0.024 + Math.sin(px * 26.0 + 0.7) * 0.008) * df;
    cdPos.setZ(i, wave + df * 0.018);
  }
  credDropGeo.computeVertexNormals();
  [-1, 1].forEach((side) => {
    const drop = new THREE.Mesh(credDropGeo, credBrocadeMat);
    drop.position.set(0, 0.72, side * 0.382);
    if (side < 0) drop.rotation.y = Math.PI;
    credenceGroup.add(drop);
  });

  // 两侧柔和短垂锦帘（包裹桌沿形成自然贵族台布垂感）
  const credSideDropGeo = tracker.geo(new THREE.PlaneGeometry(0.76, 0.22, 12, 4));
  const csdPos = credSideDropGeo.attributes.position;
  for (let i = 0; i < csdPos.count; i++) {
    const px = csdPos.getX(i);
    const py = csdPos.getY(i);
    const df = Math.max(0, Math.min(1, (0.11 - py) / 0.22));
    csdPos.setZ(i, Math.sin(px * 14.0) * 0.014 * df + df * 0.010);
  }
  credSideDropGeo.computeVertexNormals();
  [-1, 1].forEach((sx) => {
    const sDrop = new THREE.Mesh(credSideDropGeo, mats.velvetRoyalBlue);
    sDrop.rotation.y = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    sDrop.position.set(sx * 0.562, 0.83, 0);
    credenceGroup.add(sDrop);
  });

  // 4 根古典车削巴洛克胡桃木雕花腿（高 0.865m 承托 0.94m 优雅供桌 + 鎏金束环 + 雕花腿腋拱托）
  const credLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.00),
    new THREE.Vector2(0.054, 0.00),
    new THREE.Vector2(0.062, 0.044),
    new THREE.Vector2(0.050, 0.095),
    new THREE.Vector2(0.034, 0.158),
    new THREE.Vector2(0.050, 0.220),
    new THREE.Vector2(0.052, 0.278),
    new THREE.Vector2(0.036, 0.370),
    new THREE.Vector2(0.058, 0.510),
    new THREE.Vector2(0.052, 0.630),
    new THREE.Vector2(0.037, 0.725),
    new THREE.Vector2(0.050, 0.790),
    new THREE.Vector2(0.056, 0.865),
  ], 16));
  const credCapBlockGeo = tracker.geo(new THREE.BoxGeometry(0.110, 0.11, 0.110));
  const credFootCollarGeo = tracker.geo(new THREE.TorusGeometry(0.054, 0.008, 8, 16));
  credFootCollarGeo.rotateX(Math.PI * 0.5);
  const credSideStretcherGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.44, 8));
  credSideStretcherGeo.rotateX(Math.PI * 0.5);
  const credKneeGeo = tracker.geo(new THREE.TorusGeometry(0.078, 0.014, 6, 10, Math.PI * 0.5));

  [-0.55, 0.55].forEach((sx) => {
    const sBar = new THREE.Mesh(credSideStretcherGeo, mats.walnutDark);
    sBar.position.set(sx, 0.22, 0);
    credenceGroup.add(sBar);
  });

  [[-0.55, -0.22], [0.55, -0.22], [-0.55, 0.22], [0.55, 0.22]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(credLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const capBlock = new THREE.Mesh(credCapBlockGeo, mats.walnutDark);
    capBlock.position.set(lx, 0.830, lz);
    const collarLow = new THREE.Mesh(credFootCollarGeo, mats.gold);
    collarLow.position.set(lx, 0.105, lz);
    const collarHigh = new THREE.Mesh(credFootCollarGeo, mats.gold);
    collarHigh.position.set(lx, 0.745, lz);
    const knee = new THREE.Mesh(credKneeGeo, mats.gold);
    knee.position.set(lx + (lx < 0 ? 0.06 : -0.06), 0.70, lz);
    knee.rotation.z = lx < 0 ? Math.PI * 0.5 : 0;
    const footShadow = H.createContactShadowDecal(tracker, {
      w: 0.28,
      d: 0.28,
      opacity: 0.34,
      y: 0.0045,
      color: 0x1e2436,
      shape: 'oval',
    });
    footShadow.position.set(lx, 0.0045, lz);
    footShadow.renderOrder = 3;
    credenceGroup.add(leg, capBlock, collarLow, collarHigh, knee, footShadow);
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
  quietTea.position.set(-0.24, 0.954, 0.02);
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
  psalterStack.position.set(0.36, 0.954, 0.0);
  psalterStack.rotation.y = -0.28;
  credenceGroup.add(psalterStack);

  const credMainShadow = H.createContactShadowDecal(tracker, { w: 1.78, d: 1.02, opacity: 0.30, y: 0.004, color: 0x1e2436 });
  credMainShadow.renderOrder = 3;
  credenceGroup.add(credMainShadow);
  group.add(credenceGroup);
  updaters.push((dt, elapsed) => {
    quietTea.update(elapsed);
    psalterStack.update(elapsed);
  });

  // =========================================================================
  // 4. R5 ③ 端墙圣画与哥特鎏金雪瓷立烛柱（彻底删除黑色维多利亚户外街灯与重复画架！）
  // =========================================================================
  const paintings = [];

  // 4a. 东西两侧端墙 4 幅大幅描金圣画（显式绑定 sacred 题材，withPointLight: false 省光预算）
  [
    { x: -17.30, y: 3.65, z: -2.65, rotY: Math.PI * 0.5, subject: 'chapel_sacred', seed: 11 },
    { x: -17.30, y: 3.65, z: 3.35, rotY: Math.PI * 0.5, subject: 'chapel_sacred', seed: 12 },
    { x: 17.30, y: 3.65, z: -2.65, rotY: -Math.PI * 0.5, subject: 'chapel_sacred', seed: 12 },
    { x: 17.30, y: 3.65, z: 3.35, rotY: -Math.PI * 0.5, subject: 'chapel_sacred', seed: 11 },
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

  // 4b. 圣坛两翼圣画由 chapel.js 巴洛克多层镀金圣画架统一呈现（彻底删除 props.js 重复画架）

  // 4c. 4 座 3A 重铸哥特凹槽雪瓷鎏金大立烛柱（阶梯八角大理石雕花座 + 4 鎏金卷爪 + 6 道竖向鎏金凹槽棱肋 + 哥特尖拱冠廊 + 雕花蜡盘与蜜蜡滴泪！）
  // 预算铁律：全三层新增 PointLight <= 2（仅内殿双柱在 !isSoftware 下启用，isSoftware 下为 0）
  const pillarBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.07),
    new THREE.Vector2(0.16, 0.16),
    new THREE.Vector2(0.105, 0.34),
    new THREE.Vector2(0.142, 0.42),
    new THREE.Vector2(0.092, 0.52),
    new THREE.Vector2(0.084, 1.38),
    new THREE.Vector2(0.132, 1.48),
    new THREE.Vector2(0.080, 1.58),
    new THREE.Vector2(0.074, 2.00),
    new THREE.Vector2(0.170, 2.12),
    new THREE.Vector2(0.235, 2.21),
    new THREE.Vector2(0.195, 2.25),
    new THREE.Vector2(0.002, 2.23),
  ], 24));
  const pillarOctPlinthA = tracker.geo(new THREE.CylinderGeometry(0.27, 0.31, 0.09, 8));
  const pillarOctPlinthB = tracker.geo(new THREE.CylinderGeometry(0.21, 0.25, 0.10, 8));
  const pillarFluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.012, 0.84, 6));
  const pillarCrownArchGeo = tracker.geo(new THREE.TorusGeometry(0.056, 0.009, 6, 12, Math.PI));
  const pillarWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.027, 0.031, 0.32, 10));
  const pillarDripGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.004, 0.09, 5));
  const pillarDropGeo = tracker.geo(new THREE.SphereGeometry(0.007, 5, 5));
  const lanternPosts = [];

  function createGothicPorcelainCandlePillar({ x, z, scale = 1.0, lightColor = 0xffd98a, withLight = false, lightScale = 1.0, phase = 0 }) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);

    const plinthA = new THREE.Mesh(pillarOctPlinthA, mats.porcelain);
    plinthA.position.y = 0.045;
    plinthA.receiveShadow = true;
    const plinthB = new THREE.Mesh(pillarOctPlinthB, mats.snowPorcelainPure);
    plinthB.position.y = 0.135;
    const shaft = new THREE.Mesh(pillarBaseGeo, mats.snowPorcelainPure);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pg.add(plinthA, plinthB, shaft);

    // 皇家蓝瓷釉束环 + 6 道竖向香槟金凹槽棱肋 + 鎏金哥特冠廊小尖拱 + 四足鎏金卷爪
    [0.095, 0.42, 1.48, 2.12, 2.22].forEach((ry, ri) => {
      const r = ri === 0 ? 0.265 : ri === 4 ? 0.232 : ri === 3 ? 0.172 : 0.140;
      const gRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, ri === 4 ? 0.013 : 0.015, 8, 22)), mats.gold);
      gRing.rotation.x = Math.PI * 0.5;
      gRing.position.y = ry;
      pg.add(gRing);
    });
    const enamelBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.092, 0.092, 0.26, 16)), mats.royalEnamel);
    enamelBand.position.y = 0.96;
    pg.add(enamelBand);

    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const fluteRib = new THREE.Mesh(pillarFluteRibGeo, mats.gold);
      fluteRib.position.set(Math.cos(a) * 0.088, 0.96, Math.sin(a) * 0.088);
      pg.add(fluteRib);
      const crownArch = new THREE.Mesh(pillarCrownArchGeo, mats.gold);
      crownArch.position.set(Math.cos(a) * 0.205, 2.13, Math.sin(a) * 0.205);
      crownArch.rotation.y = -a + Math.PI * 0.5;
      pg.add(crownArch);
    }

    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2 + Math.PI * 0.25;
      const footCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.12, 0.28, Math.sin(a) * 0.12),
        new THREE.Vector3(Math.cos(a) * 0.24, 0.15, Math.sin(a) * 0.24),
        new THREE.Vector3(Math.cos(a) * 0.30, 0.025, Math.sin(a) * 0.30),
      ]);
      pg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 10, 0.020, 6, false)), mats.antiqueGold));
    }

    // 顶盘三支高低错落暖金蜜蜡圣烛 + 滴蜡微雕 + 泪滴柔焰
    const candleOffsets = [
      { ox: 0.0, oz: 0.0, h: 0.38 },
      { ox: -0.095, oz: 0.055, h: 0.28 },
      { ox: 0.095, oz: 0.055, h: 0.31 },
    ];
    candleOffsets.forEach((co, ci) => {
      const cup = new THREE.Mesh(candCupGeo, mats.gold);
      cup.position.set(co.ox, 2.24, co.oz);
      const wax = new THREE.Mesh(pillarWaxGeo, mats.beeswax);
      wax.scale.y = co.h / 0.32;
      wax.position.set(co.ox, 2.25 + co.h * 0.5, co.oz);
      const dSide = ci === 1 ? -1 : 1;
      const drip = new THREE.Mesh(pillarDripGeo, mats.beeswax);
      drip.position.set(co.ox + dSide * 0.026, 2.25 + co.h - 0.05, co.oz + 0.010);
      const drop = new THREE.Mesh(pillarDropGeo, mats.beeswax);
      drop.position.set(co.ox + dSide * 0.026, 2.25 + co.h - 0.095, co.oz + 0.010);
      pg.add(cup, wax, drip, drop);
      createSoftCandleFlame(pg, co.ox, 2.25 + co.h, co.oz, {
        scale: ci === 0 ? 0.92 : 0.76,
        haloScale: ci === 0 ? 0.62 : 0.46,
        haloColor: lightColor,
        phase: phase + ci * 1.1,
      });
    });

    let pLight = null;
    if (withLight) {
      pLight = new THREE.PointLight(lightColor, 0.74 * lightScale, 7.8, 1.85);
      pLight.position.set(0, 2.65, 0.18);
      pg.add(pLight);
    }

    const pillarAo = H.createContactShadowDecal(tracker, {
      w: 0.82,
      d: 0.82,
      opacity: 0.30,
      y: 0.004 / Math.max(0.5, scale),
      color: 0x1e2436,
    });
    pillarAo.renderOrder = 3;
    pg.add(pillarAo);
    if (scale !== 1.0) pg.scale.setScalar(scale);
    group.add(pg);

    return {
      update(elapsed, env) {
        if (!pLight) return;
        const flk = 0.92 + 0.08 * Math.sin(elapsed * 7.6 + phase);
        pLight.intensity = (0.56 + (env?.duskFactor || 0) * 0.22 + (env?.nightFactor || 0) * 0.42) * lightScale * flk;
      },
    };
  }

  // 4 座哥特鎏金雪瓷立烛柱精准错开全部柱旗（±3.25 / ±8.65 / ±14.6）与两幅圣画（-8.35 / +8.20），微压左侧补光防中左雪瓷柱过曝！
  [
    { x: -4.08, z: -4.45, scale: 0.92, lightColor: 0xffde9a, withLight: !isSoftware, lightScale: 0.72, phase: 0.4 },
    { x: 4.08, z: -4.45, scale: 0.92, lightColor: 0xffde9a, withLight: !isSoftware, lightScale: 0.92, phase: 1.8 },
    { x: -15.45, z: -1.95, scale: 0.92, lightColor: 0xffd584, withLight: false, phase: 3.1 },
    { x: 15.45, z: -1.95, scale: 0.92, lightColor: 0xffd584, withLight: false, phase: 4.5 },
  ].forEach((ls) => {
    lanternPosts.push(createGothicPorcelainCandlePillar(ls));
  });

  // =========================================================================
  // 5. R6 次级微细节：3D 白色圣百合雪瓷花瓮、圣坛主柱外挑垂旗与洁白礼仪花瓣微屑
  // =========================================================================
  // 前廊翼侧 4 座 3D 白色圣百合雪瓷花瓮（西花瓮归位 -13.35, -4.35，彻底远离西侧圣器供桌、左圣画架、西圣水盆与西侧簇柱！）
  [
    { x: -4.92, z: -1.42, s: 0.94, seed: 15, name: 'chapel_lily_urn_front_L' },
    { x: 4.92, z: -1.42, s: 0.94, seed: 25, name: 'chapel_lily_urn_front_R' },
    { x: -13.35, z: -4.35, s: 0.88, seed: 55, name: 'chapel_lily_urn_west' },
    { x: 14.55, z: -3.45, s: 0.88, seed: 65, name: 'chapel_lily_urn_east' },
  ].forEach((us) => {
    const urn = createSacredLilyUrn({ scale: us.s, seed: us.seed, withShadow: true });
    urn.name = us.name;
    urn.position.set(us.x, 0, us.z);
    group.add(urn);
  });

  // 左右靠窗矮白瓷金边百合花盆前移至 z = -5.54（scale 0.86，100% 稳坐于拓宽后的雪瓷石窗台 Z[-6.11,-5.37] 且彻底远离后方 -5.78 尖拱窗框与玻璃！）
  [
    { x: -5.80, y: 1.390, z: -5.54, s: 0.86, seed: 35, name: 'chapel_sill_lily_planter_L' },
    { x: 5.80, y: 1.390, z: -5.54, s: 0.86, seed: 45, name: 'chapel_sill_lily_planter_R' },
  ].forEach((sp) => {
    const planter = createSillLilyPlanter({ scale: sp.s, seed: sp.seed });
    planter.name = sp.name;
    planter.position.set(sp.x, sp.y, sp.z);
    group.add(planter);
  });

  // 圣坛两侧核心束柱（±3.25）紧贴柱面鎏金支架垂旗（同步 near.js 挑臂延展至 0.26m、旗面移至 z=-4.77，距柱环金珠 z=-4.923 留出 >=0.12m 净距，根绝穿旗！）
  const sanctuaryBanners = [];
  const sbPlateGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.28, 0.045));
  const sbArmGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.26, 8));
  sbArmGeo.rotateX(Math.PI * 0.5);
  const sbBraceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.15, 0.01),
    new THREE.Vector3(0, -0.075, 0.14),
    new THREE.Vector3(0, 0.01, 0.262),
  ]);
  const sbBraceGeo = tracker.geo(new THREE.TubeGeometry(sbBraceCurve, 12, 0.012, 6, false));
  const sbWidth = 0.92;
  const sbRodLen = sbWidth + 0.14;
  const sbRodGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, sbRodLen, 12));
  sbRodGeo.rotateZ(Math.PI * 0.5);
  const sbFinialGeo = tracker.geo(new THREE.SphereGeometry(0.030, 10, 8));
  const sbRingGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.006, 6, 12));
  sbRingGeo.rotateY(Math.PI * 0.5);

  [-3.25, 3.25].forEach((bx, bi) => {
    const bracket = new THREE.Group();
    bracket.position.set(bx, 5.66, -5.04);
    const plate = new THREE.Mesh(sbPlateGeo, mats.antiqueGold);
    plate.position.set(0, -0.08, 0);
    const arm = new THREE.Mesh(sbArmGeo, mats.gold);
    arm.position.set(0, 0.01, 0.13);
    const brace = new THREE.Mesh(sbBraceGeo, mats.gold);
    const rod = new THREE.Mesh(sbRodGeo, mats.gold);
    rod.position.set(0, 0.018, 0.26);
    bracket.add(plate, arm, brace, rod);
    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(sbFinialGeo, mats.gold);
      fin.scale.set(1.15, 0.88, 0.88);
      fin.position.set(side * (sbRodLen * 0.5 + 0.015), 0.018, 0.26);
      bracket.add(fin);
    });
    for (let r = 0; r < 5; r++) {
      const rx = ((r + 0.5) / 5 - 0.5) * sbWidth * 0.90;
      const ring = new THREE.Mesh(sbRingGeo, mats.gold);
      ring.position.set(rx, 0.010, 0.26);
      bracket.add(ring);
    }
    group.add(bracket);

    // 圣坛核心束柱专属维斯特利亚家族礼拜堂 GPT 守护双翼挂毯（悬于 z=-4.77，零穿柱环！）
    const sb = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: 'banner_vesteria_chapel',
          width: sbWidth,
          height: 1.92,
          hemStyle: 'straight',
          pleats: 4,
          foldDepth: 0.020,
          withRod: false,
          withFringe: false,
          withBrackets: false,
          goldColor: 0xdcb866,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: sbWidth,
          height: 1.92,
          primaryColor: '#1658eb',
          accentColor: '#e2f0ff',
          emblem: 'crystal',
          pleats: 4,
          foldDepth: 0.022,
          swallowtail: false,
          tieBack: false,
          fringe: false,
          withRod: false,
          anchor: 'top',
        });
    if (sb && sb.clothMat && sb.artTex) {
      sb.clothMat.emissiveMap = sb.artTex;
      sb.clothMat.emissive = new THREE.Color(0xdbeafe);
      sb.clothMat.emissiveIntensity = 0.26;
      sb.clothMat.needsUpdate = true;
    }
    sb.name = bi === 0 ? 'chapel_sanctuary_banner_L' : 'chapel_sanctuary_banner_R';
    sb.position.set(bx, 5.65, -4.77);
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
      y: 0.0055,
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
    { x: 0.0, y: 2.25, z: -3.55, w: 3.8, h: 3.2, d: 2.6, count: 44, seed: 311 },
    { x: 9.45, y: 1.45, z: 2.95, w: 1.8, h: 2.0, d: 1.8, count: 24, seed: 353 },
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
      x: 4.05,
      z: -1.00,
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
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.6, x: 3.68, y: 1.55, z: -1.32 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5000);
        }
      },
    },
    {
      id: 'chapel_holy_water_font',
      label: '轻触东入口柱畔的雪瓷圣水钵',
      prompt: '按 [E] 轻触东入口柱畔的雪瓷圣水钵',
      x: 9.45,
      z: 2.05,
      radius: 1.65,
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
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.8, x: 9.45, y: 1.35, z: 2.95 });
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
    draftEnv.windStrength = 0.08 + indoorEnv.windStrength * 0.20;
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
