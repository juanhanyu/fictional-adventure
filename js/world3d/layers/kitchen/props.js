/**
 * js/world3d/layers/kitchen/props.js
 * 暖炉大厨房（kitchen）英雄级细致物品景、生活烟火气与原著微交互增强层
 *
 * 契约：
 * - 严格零外部模块引入语句，仅导出 enhanceProps(THREE, ctx, built)
 * - 可逆替换原场景低模球形窗台草团与粗硬圆锥倒挂草药（dispose() 100% 复原，并释放中央高窗远景视野）
 * - 新增 PointLight 严格 <= 2（且 isSoftware 下为 0），与 far.js(0) + near.js(0) 合计 <= 2
 * - 全部落地器物下方铺设 H.createContactShadowDecal，全部新建资源交 H.createTracker() 托管
 */

const RECIPE_LECTERN_NOTES = [
  '翻开大理石案上的羊皮纸食谱：主厨工整写着“焦糖布丁出炉前须以炭火微炙三息”，页角还有一行小字——“大小姐偏爱略带焦苦的琥珀脆壳，切记留出最里侧那一盅”。',
  '铜书签夹在《冰镇果茶与夏秋酥点》一页，空白处画着一朵歪歪扭扭的六瓣雪晶。大概是去年盛夏，我悄悄教厨娘用冰系魔力把莓果冻成细碎雪沙时留下的记号。',
  '书页间夹着一片压平的干迷迭香与公爵府采购单，末行批注着“北境白霜糖再添两罐——二小姐与三小姐本周也常来讨点心”。看来悠闲的午后茶会还得继续好好筹备呢。',
];

const SNOW_PASTRY_NOTES = [
  '掀开微温的镀金玻璃罩，细腻的雪霜糖粉像北境初雪般覆在酥皮泡芙上。指尖借一丝极轻的霜系魔力替糖衣定住脆度，咬下去时竟带着恰到好处的清凉与奶香。',
  '端起雪瓷银边红茶轻抿一口，佛手柑的暖香瞬间化开了唇齿间的焦糖甜意。窗外雪影清冷，屋里炉火融融——能这样安安静静偷闲吃块点心，果然是最惬意的时刻。',
  '三层点心架最上层还剩两枚冰晶蓝莓马卡龙与一块焦糖酥挞。希尔维亚不动声色地把盘子转了半圈遮住空缺，心想这回玛莎大概不会发现少了一枚吧。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'kitchen_layer_props';

  const restorers = [];
  const updaters = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // =========================================================================
  // 1. 可逆替换原场景低模球形窗台草团与粗硬圆锥倒挂草药（dispose() 100% 复原）
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 替换高窗窗台上的粗糙 IcosahedronGeometry 低模球形香草团
      if (
        gType === 'IcosahedronGeometry' &&
        tmpWorld.y > 3.7 &&
        tmpWorld.y < 4.8 &&
        tmpWorld.z < -5.2 &&
        tmpWorld.z > -6.1
      ) {
        hideTemporarily(obj);
        return;
      }

      // 替换案台后上方用 ConeGeometry(0.075, 0.48, 6) 拼成的粗硬六棱锥干草药
      if (
        gType === 'ConeGeometry' &&
        Math.abs((params.radius || 0) - 0.075) < 0.015 &&
        Math.abs((params.height || 0) - 0.48) < 0.04 &&
        tmpWorld.y > 4.2 &&
        tmpWorld.y < 5.15 &&
        Math.abs(tmpWorld.z - (-4.45)) < 0.35
      ) {
        hideTemporarily(obj);
      }
    });
  }

  // =========================================================================
  // 共享精工材质与程序化画布贴图（含严格的无 DOM 防护）
  // =========================================================================
  function makeBlueWhitePorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f8fbff');
    bg.addColorStop(0.55, '#edf4fc');
    bg.addColorStop(1.0, '#dae8f7');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    g.fillStyle = '#1658eb';
    g.fillRect(0, 14, 256, 10);
    g.fillRect(0, 224, 256, 10);
    g.fillStyle = '#d8b464';
    g.fillRect(0, 26, 256, 3);
    g.fillRect(0, 220, 256, 3);

    g.strokeStyle = '#1d4ed8';
    g.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 128;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.75)' : 'rgba(125,180,248,0.58)';
        g.beginPath();
        g.ellipse(0, -16, 4.2, 10, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 4.5, 0, Math.PI * 2);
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

  function makeSieveMeshTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    if (!g) return null;
    g.fillStyle = '#f7f3e8';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(130, 108, 72, 0.55)';
    g.lineWidth = 1.2;
    for (let i = 0; i <= 128; i += 6) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 128);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(128, i);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const bumps = (worldTex && worldTex.bumps) || {};
  const roughs = (worldTex && worldTex.roughness) || {};
  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function'
    ? worldTex.glowDisc()
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x52321e,
      map: darkWoodMap || null,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.018,
      roughnessMap: roughs.walnut || null,
      roughness: 0.48,
      metalness: 0.06,
    })),
    walnutLight: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f623c,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.015,
      roughness: 0.56,
      metalness: 0.04,
    })),
    mapleWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd3a872,
      roughness: 0.62,
      metalness: 0.03,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fe,
      bumpMap: bumps.marble || null,
      bumpScale: 0.012,
      roughnessMap: roughs.marble || null,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.88,
      clearcoatRoughness: 0.1,
    })),
    copperPolished: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3844e,
      roughness: 0.17,
      metalness: 0.93,
    })),
    copperDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc96636,
      roughness: 0.22,
      metalness: 0.9,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe1b75b,
      roughness: 0.25,
      metalness: 0.9,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x20252f,
      bumpMap: bumps.iron || null,
      bumpScale: 0.016,
      roughnessMap: roughs.iron || null,
      roughness: 0.44,
      metalness: 0.84,
    })),
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf8fbff,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })),
    bluePorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeBlueWhitePorcelainTex(),
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })),
    clocheGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef7ff,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })),
    flourSnow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdfcf7,
      roughness: 0.96,
      transparent: true,
      opacity: 0.88,
    })),
    crustGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd48e3b,
      roughness: 0.68,
    })),
    caramelAmber: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc05c14,
      emissive: new THREE.Color(0x9a3412),
      emissiveIntensity: 0.16,
      roughness: 0.16,
      clearcoat: 0.95,
    })),
    creamFrost: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      roughness: 0.56,
    })),
    iceBerryBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7db9f5,
      roughness: 0.48,
    })),
    sageMatcha: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x89b37d,
      roughness: 0.58,
    })),
    sieveMesh: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeSieveMeshTex(),
      color: 0xf7f2e5,
      roughness: 0.82,
      side: THREE.DoubleSide,
    })),
    terracotta: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb25838,
      roughness: 0.78,
    })),
    linenBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e4ea8,
      roughness: 0.82,
    })),
    herbGreen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x457343,
      roughness: 0.84,
    })),
    herbWheat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd1ad5e,
      roughness: 0.8,
    })),
    herbLavender: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7362a6,
      roughness: 0.82,
    })),
    twine: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9c794e,
      roughness: 0.92,
    })),
  };

  // =========================================================================
  // 1b. 高精替换组件：窗台精致香草花簇 & 两侧多层干香草束（释放中央高窗视野）
  // =========================================================================
  // 左右高窗各 2 盆陶盆香草（对齐原窗台坐标）
  const origWindowPotCoords = [
    { x: -11.88, y: 4.14, z: -5.61, seed: 12 },
    { x: -10.38, y: 4.14, z: -5.61, seed: 24 },
    { x: 7.42, y: 4.14, z: -5.61, seed: 36 },
    { x: 8.92, y: 4.14, z: -5.61, seed: 48 },
  ];
  origWindowPotCoords.forEach((wp) => {
    const herb = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 0.42,
      height: 0.34,
      depth: 0.38,
      layers: 5,
      color: 0xcbe8c5,
      swayAmp: 0.016,
      withShadow: false,
      seed: wp.seed,
    });
    herb.position.set(wp.x, wp.y, wp.z);
    group.add(herb);
    updaters.push((dt, elapsed) => herb.sway(elapsed, 0.32));
  });

  // 替换案台后上方粗硬圆锥干草药：仅在两侧悬挂精致多层枝叶香草束，正中 1.3/2.15 彻底留空透出中央雪景大窗！
  const refinedOverheadHerbs = [
    { x: -0.4, mat: mats.herbGreen, tip: mats.herbWheat, phase: 0.3 },
    { x: 0.35, mat: mats.herbLavender, tip: mats.herbGreen, phase: 1.5 },
    { x: 3.15, mat: mats.herbWheat, tip: mats.herbGreen, phase: 2.8 },
    { x: 3.85, mat: mats.herbGreen, tip: mats.herbLavender, phase: 4.1 },
  ];
  const fineStemGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.01, 0.56, 5));
  const fineLeafGeo = tracker.geo(new THREE.BoxGeometry(0.048, 0.11, 0.01));
  refinedOverheadHerbs.forEach((rh) => {
    const hg = new THREE.Group();
    hg.position.set(rh.x, 5.15, -4.45);
    const twine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.28, 6)), mats.twine);
    twine.position.y = -0.14;
    hg.add(twine);

    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2 + rh.phase;
      const sprig = new THREE.Group();
      sprig.position.set(Math.cos(a) * 0.045, -0.28, Math.sin(a) * 0.045);
      sprig.rotation.set(Math.sin(a) * 0.22, a, -Math.cos(a) * 0.22);
      const st = new THREE.Mesh(fineStemGeo, mats.herbGreen);
      st.position.y = -0.26;
      sprig.add(st);
      const lm = s % 2 === 0 ? rh.mat : rh.tip;
      for (let k = 0; k < 4; k++) {
        const lf = new THREE.Mesh(fineLeafGeo, lm);
        lf.position.set((k % 2 === 0 ? 1 : -1) * 0.026, -0.12 - k * 0.1, 0);
        lf.rotation.z = k % 2 === 0 ? -0.38 : 0.38;
        sprig.add(lf);
      }
      hg.add(sprig);
    }
    group.add(hg);
    updaters.push((dt, elapsed) => {
      hg.rotation.z = Math.sin(elapsed * 1.15 + rh.phase) * 0.032;
    });
  });

  // =========================================================================
  // 2. R5 英雄级摆件 ①：精雕双层锻铁抛光红铜锅具与高汤铜釜陈列架（x = 6.35, z = -3.35）
  // =========================================================================
  const copperRackGroup = new THREE.Group();
  copperRackGroup.position.set(6.35, 0, -3.35);
  copperRackGroup.rotation.y = -0.24;
  group.add(copperRackGroup);

  // 落地接触阴影
  copperRackGroup.add(H.createContactShadowDecal(tracker, {
    w: 2.15,
    d: 1.18,
    opacity: 0.46,
    y: 0.009,
    shape: 'rect',
    color: 0x1a1410,
  }));

  // 锻铁四柱架体 + 拱形顶部挂杆 + 双层橡木格栅搁板
  const rackW = 1.68;
  const rackD = 0.72;
  const rackH = 2.18;
  const postGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, rackH, 8));
  const footGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.068, 0.08, 8));
  [
    [-rackW * 0.5, -rackD * 0.5],
    [rackW * 0.5, -rackD * 0.5],
    [-rackW * 0.5, rackD * 0.5],
    [rackW * 0.5, rackD * 0.5],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, mats.wroughtIron);
    post.position.set(px, rackH * 0.5, pz);
    post.castShadow = true;
    const foot = new THREE.Mesh(footGeo, mats.brass);
    foot.position.set(px, 0.04, pz);
    copperRackGroup.add(post, foot);
  });

  // 顶部拱形锻铁卷草冠饰 + 双横挂杆
  const topArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-rackW * 0.5, rackH, 0),
    new THREE.Vector3(-rackW * 0.28, rackH + 0.34, 0),
    new THREE.Vector3(0, rackH + 0.44, 0),
    new THREE.Vector3(rackW * 0.28, rackH + 0.34, 0),
    new THREE.Vector3(rackW * 0.5, rackH, 0),
  ]);
  copperRackGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(topArchCurve, 22, 0.024, 8, false)), mats.wroughtIron));
  const topFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.065, 0)), mats.brass);
  topFinial.position.set(0, rackH + 0.48, 0);
  topFinial.scale.set(0.85, 1.4, 0.85);
  copperRackGroup.add(topFinial);

  [-0.14, 0.14].forEach((rz) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, rackW + 0.14, 8)), mats.wroughtIron);
    bar.rotation.z = Math.PI * 0.5;
    bar.position.set(0, rackH - 0.04, rz);
    copperRackGroup.add(bar);
  });

  // 双层橡木搁板（y = 0.28 下层，y = 1.06 中层）
  [0.28, 1.06].forEach((sy) => {
    const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(rackW + 0.06, 0.055, rackD + 0.06)), mats.wroughtIron);
    frame.position.y = sy;
    const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(rackW - 0.04, 0.042, rackD - 0.06)), mats.walnut);
    plank.position.y = sy + 0.02;
    plank.receiveShadow = true;
    copperRackGroup.add(frame, plank);
  });

  // 2a. LatheGeometry 精车大号双耳抛光红铜高汤锅（放于下层左侧）
  const stockPotProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.29, 0.08),
    new THREE.Vector2(0.30, 0.24),
    new THREE.Vector2(0.285, 0.38),
    new THREE.Vector2(0.31, 0.41),
    new THREE.Vector2(0.275, 0.415),
    new THREE.Vector2(0.265, 0.36),
  ];
  const stockPotGroup = new THREE.Group();
  stockPotGroup.position.set(-0.36, 0.32, 0.02);
  stockPotGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stockPotProfile, 24)), mats.copperPolished));
  const lidProfile = [
    new THREE.Vector2(0.295, 0.415),
    new THREE.Vector2(0.25, 0.46),
    new THREE.Vector2(0.14, 0.495),
    new THREE.Vector2(0.002, 0.505),
  ];
  stockPotGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(lidProfile, 22)), mats.copperDeep));
  const lidLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.011, 8, 16, Math.PI)), mats.brass);
  lidLoop.position.y = 0.505;
  stockPotGroup.add(lidLoop);
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.065, 0.013, 8, 16)), mats.brass);
    ear.position.set(side * 0.31, 0.31, 0);
    ear.rotation.y = Math.PI * 0.5;
    stockPotGroup.add(ear);
  });
  copperRackGroup.add(stockPotGroup);

  // 2b. LatheGeometry 车制抛光红铜长柄奶锅（下层右侧）
  const saucePanProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.17, 0.0),
    new THREE.Vector2(0.195, 0.04),
    new THREE.Vector2(0.20, 0.19),
    new THREE.Vector2(0.215, 0.21),
    new THREE.Vector2(0.19, 0.212),
    new THREE.Vector2(0.18, 0.17),
  ];
  const saucePan = new THREE.Group();
  saucePan.position.set(0.38, 0.32, 0.04);
  saucePan.rotation.y = -0.52;
  saucePan.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(saucePanProfile, 20)), mats.copperDeep));
  const panHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.34, 8)), mats.brass);
  panHandle.rotation.z = Math.PI * 0.44;
  panHandle.position.set(0.32, 0.2, 0);
  saucePan.add(panHandle);
  copperRackGroup.add(saucePan);

  // 2c. LatheGeometry + TubeGeometry 鹅颈天鹅嘴抛光红铜烧水壶（中层左侧）
  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(-0.34, 1.1, 0.04);
  kettleGroup.rotation.y = 0.38;
  const kettleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.21, 0.07),
    new THREE.Vector2(0.20, 0.17),
    new THREE.Vector2(0.13, 0.24),
    new THREE.Vector2(0.11, 0.265),
    new THREE.Vector2(0.07, 0.285),
    new THREE.Vector2(0.002, 0.295),
  ];
  kettleGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(kettleProfile, 22)), mats.copperPolished));
  const kettleKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 10)), mats.brass);
  kettleKnob.position.y = 0.31;
  const kettleSpout = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.17, 0.09, 0),
    new THREE.Vector3(0.27, 0.14, 0),
    new THREE.Vector3(0.31, 0.26, 0),
    new THREE.Vector3(0.35, 0.29, 0),
  ]);
  const kettleBail = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0.21, 0),
    new THREE.Vector3(-0.12, 0.37, 0),
    new THREE.Vector3(0, 0.42, 0),
    new THREE.Vector3(0.12, 0.37, 0),
    new THREE.Vector3(0.14, 0.21, 0),
  ]);
  kettleGroup.add(
    kettleKnob,
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(kettleSpout, 16, 0.017, 8, false)), mats.copperPolished),
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(kettleBail, 18, 0.012, 8, false)), mats.brass)
  );
  const kettleGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.13, 8)), mats.walnut);
  kettleGrip.rotation.z = Math.PI * 0.5;
  kettleGrip.position.y = 0.415;
  kettleGroup.add(kettleGrip);
  copperRackGroup.add(kettleGroup);

  // 2d. 中层右侧：层叠抛光红铜烘烤深锅 + 黄铜打蛋钵
  const copperBowlProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.21, 0.11),
    new THREE.Vector2(0.23, 0.18),
    new THREE.Vector2(0.215, 0.182),
    new THREE.Vector2(0.19, 0.11),
    new THREE.Vector2(0.11, 0.018),
    new THREE.Vector2(0.002, 0.018),
  ];
  const bowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(copperBowlProfile, 20)), mats.copperPolished);
  bowl.position.set(0.36, 1.1, 0.02);
  const whiskStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.28, 6)), mats.brass);
  whiskStem.position.set(0.42, 1.24, 0.04);
  whiskStem.rotation.z = -0.38;
  copperRackGroup.add(bowl, whiskStem);

  // 2e. 上横挂杆 5 件悬吊抛光小铜锅与量勺（随厨房热流微摆）
  const rackHangingItems = [];
  [-0.6, -0.3, 0.0, 0.3, 0.6].forEach((hx, idx) => {
    const pv = new THREE.Group();
    pv.position.set(hx, rackH - 0.06, idx % 2 === 0 ? 0.14 : -0.14);
    const hook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 10, Math.PI * 1.4)), mats.wroughtIron);
    hook.position.y = -0.025;
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.012, 0.26, 6)), mats.brass);
    stem.position.y = -0.16;
    const cupR = 0.095 + (idx % 3) * 0.022;
    const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(cupR, cupR * 0.84, 0.075, 16)), idx % 2 === 0 ? mats.copperPolished : mats.copperDeep);
    cup.rotation.x = Math.PI * 0.5;
    cup.position.y = -0.34;
    pv.add(hook, stem, cup);
    copperRackGroup.add(pv);
    rackHangingItems.push({ pv, phase: idx * 1.1 });
  });

  // 铜水壶与高汤锅柔和袅袅蒸汽（零每帧 GC）
  const kettleSteamWisps = [];
  for (let i = 0; i < 4; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xfff8ec,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.position.set(-0.22 + (i % 2) * 0.1, 1.46 + i * 0.12, 0.04);
    sp.scale.set(0.18, 0.22, 1);
    copperRackGroup.add(sp);
    kettleSteamWisps.push({ sprite: sp, mat: sm, phase: i * 1.55, baseX: i < 2 ? -0.34 : -0.02, baseY: i < 2 ? 0.85 : 1.4 });
  }

  // =========================================================================
  // 3. R5 英雄级摆件 ②：公爵府点心茶歇与雪霜糖粉试味小圆案（x = -2.35, z = 2.86）
  //    紧贴走道南缘西侧，完整让出中央通行主道，并落入 hero / near / props 三机位黄金构图位！
  // =========================================================================
  const teaTableGroup = new THREE.Group();
  teaTableGroup.position.set(-2.35, 0, 2.86);
  group.add(teaTableGroup);

  teaTableGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 1.56,
    opacity: 0.46,
    y: 0.009,
    shape: 'oval',
    color: 0x1a1410,
  }));

  // 车削胡桃木圆案底座立柱 + 抛光雪瓷大理石圆台面
  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.30, 0.055),
    new THREE.Vector2(0.18, 0.11),
    new THREE.Vector2(0.085, 0.2),
    new THREE.Vector2(0.115, 0.36),
    new THREE.Vector2(0.078, 0.56),
    new THREE.Vector2(0.16, 0.72),
    new THREE.Vector2(0.24, 0.76),
  ];
  const teaPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedestalProfile, 20)), mats.walnut);
  teaPedestal.castShadow = true;
  const teaRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.012, 8, 20)), mats.brass);
  teaRing.rotation.x = Math.PI * 0.5;
  teaRing.position.y = 0.36;
  const teaRimWood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.6, 0.068, 28)), mats.walnut);
  teaRimWood.position.y = 0.79;
  teaRimWood.castShadow = true;
  const teaTopMarble = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.57, 0.57, 0.022, 28)), mats.snowMarble);
  teaTopMarble.position.y = 0.822;
  teaTopMarble.receiveShadow = true;
  const teaGoldEdge = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.612, 0.012, 8, 32)), mats.brass);
  teaGoldEdge.rotation.x = Math.PI * 0.5;
  teaGoldEdge.position.y = 0.816;
  teaTableGroup.add(teaPedestal, teaRing, teaRimWood, teaTopMarble, teaGoldEdge);

  const teaSurfaceY = 0.834;

  // 3a. 左侧：公爵府雪瓷银边红茶与三层点心架（H.createTeaServiceSet）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.66,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdce6f5,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(-0.2, teaSurfaceY, -0.06);
  teaService.rotation.y = 0.42;
  teaTableGroup.add(teaService);
  updaters.push((dt, elapsed) => teaService.update(elapsed));

  // 3b. 右侧：刚出炉的雪霜糖粉点心盘 + 镀金玻璃蛋糕罩（交互 ② 视觉核心！）
  const pastryDisplay = new THREE.Group();
  pastryDisplay.position.set(0.24, teaSurfaceY, 0.14);
  teaTableGroup.add(pastryDisplay);

  const standFootProfile = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.085, 0),
    new THREE.Vector2(0.032, 0.035),
    new THREE.Vector2(0.024, 0.095),
    new THREE.Vector2(0.21, 0.115),
    new THREE.Vector2(0.23, 0.135),
    new THREE.Vector2(0.21, 0.138),
    new THREE.Vector2(0.002, 0.12),
  ];
  pastryDisplay.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(standFootProfile, 22)), mats.porcelain));
  const trayGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.222, 0.006, 8, 24)), mats.brass);
  trayGoldRim.rotation.x = Math.PI * 0.5;
  trayGoldRim.position.y = 0.135;
  pastryDisplay.add(trayGoldRim);

  // 雪霜糖粉泡芙、焦糖布丁挞与冰晶蓝莓马卡龙（优雅雪瓷+香槟+冰蓝+鼠尾草色系，零荧光粉）
  const treatColors = [mats.creamFrost, mats.iceBerryBlue, mats.caramelAmber, mats.sageMatcha, mats.crustGold];
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const rad = p === 0 ? 0 : 0.105;
    const px = Math.cos(a) * rad;
    const pz = Math.sin(a) * rad;
    const puff = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(p === 0 ? 0.058 : 0.044, 12, 10)),
      treatColors[p % treatColors.length]
    );
    puff.scale.set(1.0, 0.72, 1.0);
    puff.position.set(px, 0.156 + (p === 0 ? 0.015 : 0), pz);
    // 顶部细雪糖粉冠
    const frostCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.038, 0.012, 10)), mats.flourSnow);
    frostCap.position.set(px, puff.position.y + 0.028, pz);
    pastryDisplay.add(puff, frostCap);
  }

  // 清透镀金玻璃蛋糕罩
  const clocheDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.205, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    mats.clocheGlass
  );
  clocheDome.position.y = 0.135;
  const clocheFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), mats.brass);
  clocheFinial.position.y = 0.358;
  clocheFinial.scale.set(0.9, 1.25, 0.9);
  pastryDisplay.add(clocheDome, clocheFinial);

  // 互动 ② 触发时的香气冰金光晕精灵
  const pastryGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pastryGlow = new THREE.Sprite(pastryGlowMat);
  pastryGlow.position.set(0, 0.34, 0);
  pastryGlow.scale.set(1.25, 1.05, 1);
  pastryDisplay.add(pastryGlow);

  // 圆案旁青花雪瓷矮盆香草花簇
  const teaHerbPot = new THREE.Group();
  teaHerbPot.position.set(-3.16, 0, 2.48);
  teaHerbPot.add(H.createContactShadowDecal(tracker, { w: 0.58, d: 0.58, opacity: 0.4, y: 0.009 }));
  const potProfile = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.21, 0.18),
    new THREE.Vector2(0.18, 0.34),
    new THREE.Vector2(0.20, 0.38),
    new THREE.Vector2(0.175, 0.385),
  ];
  teaHerbPot.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(potProfile, 18)), mats.bluePorcelain));
  const teaFoliage = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 0.52,
    height: 0.42,
    depth: 0.52,
    layers: 6,
    color: 0xeaf4ff,
    swayAmp: 0.018,
    withShadow: false,
    seed: 71,
  });
  teaFoliage.position.y = 0.35;
  teaHerbPot.add(teaFoliage);
  group.add(teaHerbPot);
  updaters.push((dt, elapsed) => teaFoliage.sway(elapsed, 0.35));

  // =========================================================================
  // 4. R5 英雄级摆件 ③：大理石面粉烘焙展示案 & 《公爵府秘传甜点食谱》（x = 2.65, z = 2.86）
  // =========================================================================
  const bakingTableGroup = new THREE.Group();
  bakingTableGroup.position.set(2.65, 0, 2.86);
  group.add(bakingTableGroup);

  bakingTableGroup.add(H.createContactShadowDecal(tracker, {
    w: 2.02,
    d: 1.08,
    opacity: 0.46,
    y: 0.009,
    shape: 'rect',
    color: 0x1a1410,
  }));

  const btW = 1.72;
  const btD = 0.82;
  const btH = 0.84;

  // 倒角胡桃木烘焙桌架 + 四根车削桌腿 + 下层搁板 + 嵌入式冷白雪瓷大理石揉面石板
  const btTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(btW, 0.07, btD)), mats.walnut);
  btTop.position.y = btH - 0.035;
  btTop.castShadow = true;
  btTop.receiveShadow = true;
  const btApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(btW - 0.16, 0.11, btD - 0.14)), mats.walnutLight);
  btApron.position.y = btH - 0.12;
  const btShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(btW - 0.22, 0.036, btD - 0.2)), mats.walnut);
  btShelf.position.y = 0.22;
  bakingTableGroup.add(btTop, btApron, btShelf);

  const turnedLegProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.04, 0.05),
    new THREE.Vector2(0.028, 0.11),
    new THREE.Vector2(0.042, 0.24),
    new THREE.Vector2(0.032, 0.56),
    new THREE.Vector2(0.046, 0.68),
    new THREE.Vector2(0.042, 0.78),
  ];
  const btLegGeo = tracker.geo(new THREE.LatheGeometry(turnedLegProfile, 12));
  [
    [-btW * 0.42, -btD * 0.36],
    [btW * 0.42, -btD * 0.36],
    [-btW * 0.42, btD * 0.36],
    [btW * 0.42, btD * 0.36],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(btLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    bakingTableGroup.add(leg);
  });

  // 左侧嵌入式冷白雪瓷大理石揉面石板（烘焙温控专用）
  const marbleSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.028, 0.62)), mats.snowMarble);
  marbleSlab.position.set(-0.38, btH + 0.012, 0.0);
  marbleSlab.receiveShadow = true;
  bakingTableGroup.add(marbleSlab);

  // 大理石揉面台面细节：轻撒面粉层 + LatheGeometry 精致车制擀面杖 + 木框黄铜细网面粉筛 + 法棍与布丁烤盘
  const flourLayer = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.24, 18)), mats.flourSnow);
  flourLayer.rotation.x = -Math.PI * 0.5;
  flourLayer.position.set(-0.46, btH + 0.028, 0.06);
  bakingTableGroup.add(flourLayer);

  // LatheGeometry 车制双柄擀面杖
  const rollerProfile = [
    new THREE.Vector2(0.002, -0.24),
    new THREE.Vector2(0.018, -0.235),
    new THREE.Vector2(0.016, -0.17),
    new THREE.Vector2(0.034, -0.15),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.034, 0.15),
    new THREE.Vector2(0.016, 0.17),
    new THREE.Vector2(0.018, 0.235),
    new THREE.Vector2(0.002, 0.24),
  ];
  const rollerGeo = tracker.geo(new THREE.LatheGeometry(rollerProfile, 14));
  rollerGeo.rotateZ(Math.PI * 0.5);
  const rollingPin = new THREE.Mesh(rollerGeo, mats.mapleWood);
  rollingPin.position.set(-0.45, btH + 0.062, 0.12);
  rollingPin.rotation.y = 0.34;
  bakingTableGroup.add(rollingPin);

  // 圆框木质面粉筛（中空外圈 + 黄铜细网筛底）
  const sieveGroup = new THREE.Group();
  sieveGroup.position.set(-0.18, btH + 0.026, -0.14);
  const sieveWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.115, 0.085, 20, 1, true)), mats.mapleWood);
  sieveWall.position.y = 0.042;
  const sieveRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.008, 6, 22)), mats.brass);
  sieveRim.rotation.x = Math.PI * 0.5;
  sieveRim.position.y = 0.084;
  const sieveBottom = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.112, 18)), mats.sieveMesh);
  sieveBottom.rotation.x = -Math.PI * 0.5;
  sieveBottom.position.y = 0.018;
  sieveGroup.add(sieveWall, sieveRim, sieveBottom);
  bakingTableGroup.add(sieveGroup);

  // 下层搁板：两只法棍竹篮与焦糖布丁烤盘
  const baguetteGeo = tracker.geo(new THREE.CapsuleGeometry(0.042, 0.32, 6, 12));
  [-0.32, -0.16].forEach((bx, bi) => {
    const loaf = new THREE.Mesh(baguetteGeo, mats.crustGold);
    loaf.rotation.z = Math.PI * 0.5;
    loaf.rotation.y = 0.25 + bi * 0.18;
    loaf.position.set(bx, 0.285, 0.02);
    bakingTableGroup.add(loaf);
  });
  const lowerTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.022, 0.34)), mats.wroughtIron);
  lowerTray.position.set(0.32, 0.25, 0.0);
  const lowerPudding = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.11, 0.085, 16)), mats.caramelAmber);
  lowerPudding.position.set(0.32, 0.3, 0.0);
  bakingTableGroup.add(lowerTray, lowerPudding);

  // 右侧：《公爵府秘传甜点食谱》精装典籍与翻开手稿（H.createDetailedBookstack，交互 ① 视觉核心！）
  const recipeBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.66,
    seed: 19,
    withShadow: true,
  });
  recipeBooks.position.set(0.24, btH + 0.002, 0.02);
  recipeBooks.rotation.y = -0.16;
  bakingTableGroup.add(recipeBooks);
  updaters.push((dt, elapsed) => recipeBooks.update(elapsed));

  // 互动 ① 触发时的暖金书页光晕精灵
  const recipeGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const recipeGlow = new THREE.Sprite(recipeGlowMat);
  recipeGlow.position.set(0.48, btH + 0.32, 0.08);
  recipeGlow.scale.set(1.3, 1.1, 1);
  bakingTableGroup.add(recipeGlow);

  // =========================================================================
  // 5. R5 厨廊巴洛克描金静物/领地油画（H.createOrnateFramePainting）+ 2 盏暖光立灯
  //    PointLight 预算铁律：仅 2 盏立灯在 !isSoftware 下带点光，全三层合计 <= 2！
  // =========================================================================
  const paintingSpecs = [
    { x: 13.0, y: 5.02, z: -5.84, rotY: 0, w: 1.46, h: 1.72, subject: 'stilllife', seed: 14 },
    { x: -16.02, y: 4.55, z: 0.28, rotY: Math.PI * 0.5, w: 1.56, h: 1.24, subject: 'estate', seed: 8 },
    { x: 16.02, y: 4.65, z: -2.55, rotY: -Math.PI * 0.5, w: 1.56, h: 1.24, subject: 'alpine', seed: 11 },
  ];
  const paintings = [];
  paintingSpecs.forEach((ps) => {
    const p = H.createOrnateFramePainting(tracker, {
      width: ps.w,
      height: ps.h,
      frameWidth: 0.11,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xd9ad56,
      withLightBar: true,
      withPointLight: false, // 严格省光源预算
    });
    p.position.set(ps.x, ps.y, ps.z);
    if (ps.rotY) p.rotation.y = ps.rotY;
    group.add(p);
    paintings.push(p);
  });

  // 2 盏雕花铸铁暖光厨房立灯（唯一新增点光源来源：非软件渲染下共 2 盏，软件渲染下 0 盏）
  const lanternPosts = [];
  [
    { x: -3.58, z: 2.94, rotY: 0.35 },
    { x: 3.78, z: 2.94, rotY: Math.PI - 0.35 },
  ].forEach((ls) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: 2.34,
      style: 'curved',
      color: 0xffd17a,
      ironColor: 0x222732,
      goldTrim: true,
      withLight: !isSoftware,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    post.rotation.y = ls.rotY;
    group.add(post);
    lanternPosts.push(post);
  });

  // =========================================================================
  // 6. R6 次级微细节与生活烟火气：中央窗台香草盆栽 + 蓝白厨巾挂幔 + 地面微散布
  // =========================================================================

  // 6a. 中央新增哥特大窗窗台左右角香草红陶盆（低矮靠两侧，零遮挡远景雪塔）
  [
    { x: 0.62, seed: 83 },
    { x: 2.98, seed: 97 },
  ].forEach((cp) => {
    const pg = new THREE.Group();
    pg.position.set(cp.x, 3.94, -5.6);
    const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.1, 0.22, 12)), mats.terracotta);
    pot.position.y = 0.11;
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.142, 0.014, 6, 14)), mats.terracotta);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.y = 0.21;
    const herb = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 0.38,
      height: 0.32,
      depth: 0.36,
      layers: 5,
      color: 0xd4edd0,
      swayAmp: 0.015,
      withShadow: false,
      seed: cp.seed,
    });
    herb.position.y = 0.2;
    pg.add(pot, potRim, herb);
    group.add(pg);
    updaters.push((dt, elapsed) => herb.sway(elapsed, 0.3));
  });

  // 6b. 后墙蓝白公爵府绣花厨巾/围裙挂幔（H.createDrapedFabricBanner，位于水槽旁与碗柜旁）
  const kitchenCloths = [];
  [
    { x: -13.18, y: 2.46, z: -5.75, w: 0.62, h: 1.08, phase: 0.7 },
    { x: 13.05, y: 2.46, z: -5.75, w: 0.64, h: 1.12, phase: 2.3 },
  ].forEach((kc) => {
    const cloth = H.createDrapedFabricBanner(tracker, {
      style: 'tapestry',
      width: kc.w,
      height: kc.h,
      primaryColor: '#1b4fb8',
      accentColor: '#eef5ff',
      emblem: 'crystal',
      pleats: 3,
      foldDepth: 0.045,
      swallowtail: false,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    cloth.position.set(kc.x, kc.y, kc.z);
    group.add(cloth);
    kitchenCloths.push({ handle: cloth, phase: kc.phase });
  });

  // 6c. 地面微散布（H.createGroundScatterCluster：柴堆碎屑、面粉轻尘、手写食谱纸笺）
  const scatterSpecs = [
    { type: 'leaves', x: -7.25, z: -3.15, w: 1.75, d: 1.25, count: 16, scale: 0.58, color: 0xc2955e, seed: 31 },
    { type: 'petals', x: -0.55, z: -1.92, w: 1.85, d: 0.85, count: 14, scale: 0.52, color: 0xfefcf5, seed: 47 },
    { type: 'papers', x: 2.32, z: 2.18, w: 1.25, d: 0.78, count: 5, scale: 0.72, color: 0x1658eb, seed: 61 },
  ];
  const scatters = [];
  scatterSpecs.forEach((sc) => {
    const cl = H.createGroundScatterCluster(tracker, {
      type: sc.type,
      count: sc.count,
      width: sc.w,
      depth: sc.d,
      scale: sc.scale,
      color: sc.color,
      y: 0.015,
      seed: sc.seed,
    });
    cl.position.set(sc.x, 0, sc.z);
    group.add(cl);
    scatters.push(cl);
  });

  // =========================================================================
  // 7. R7 厨房中景暖金蒸汽/麦香光尘（H.createSunbeamDustMotes）+ 烤炉柔光余烬呼吸
  // =========================================================================
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const kitchenMotes = [];
  [
    { x: 6.1, y: 2.1, z: -2.4, w: 3.4, h: 3.6, d: 2.6, count: Math.round(42 * moteDensity), colors: [0xffe4a0, 0xfff6dc, 0xffc784], seed: 811 },
    { x: 0.15, y: 1.85, z: 1.85, w: 6.2, h: 3.2, d: 2.4, count: Math.round(48 * moteDensity), colors: [0xfff4d4, 0xffe49e, 0xbae6fd], seed: 853 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: ms.colors,
      size: 19,
      opacity: 0.6,
      speed: 0.24,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    kitchenMotes.push(dm);
  });

  // 烤炉前口极柔和暖金炉火光晕呼吸精灵（深化暖冷对比层次，绝不挡铰链门与烤盘）
  const ovenHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffa048,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ovenHalo = new THREE.Sprite(ovenHaloMat);
  ovenHalo.position.set(-4.5, 2.25, -3.42);
  ovenHalo.scale.set(2.8, 2.4, 1);
  group.add(ovenHalo);

  // =========================================================================
  // 8. R8 新增 2 处原著感 [E] 微交互（避开既有 5 交互与 3 出口坐标）
  // =========================================================================
  const state = {
    recipeIdx: 0,
    recipePulse: 0,
    pastryIdx: 0,
    pastryPulse: 0,
  };

  const interactDefs = [
    {
      id: 'pastry_recipe_lectern',
      label: '翻看甜点主厨的秘传食谱架',
      prompt: '按 [E] 翻看甜点主厨的秘传食谱架',
      x: 2.65,
      z: 1.85,
      radius: 1.55,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = RECIPE_LECTERN_NOTES[state.recipeIdx % RECIPE_LECTERN_NOTES.length];
        state.recipeIdx++;
        state.recipePulse = 1.0;
        api.playSfx('paper');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 4.0, x: 2.65, y: 1.32, z: 2.8 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'snow_frost_pastry_tray',
      label: '品鉴刚出炉的雪霜糖粉点心盘',
      prompt: '按 [E] 品鉴刚出炉的雪霜糖粉点心盘',
      x: -2.35,
      z: 1.85,
      radius: 1.55,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = SNOW_PASTRY_NOTES[state.pastryIdx % SNOW_PASTRY_NOTES.length];
        state.pastryIdx++;
        state.pastryPulse = 1.0;
        api.playSfx('crystal');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.2, x: -2.35, y: 1.28, z: 2.8 });
        api.notify(msg, 4800);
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
  // 实时帧更新（零每帧 GC）
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.6,
    duskFactor: 0.42,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.16,
  };
  const clothDraftEnv = { windStrength: 0.14 };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.42);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.16;

    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.5, indoorEnv);
    }

    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.85, indoorEnv);
    }

    for (let i = 0; i < kitchenMotes.length; i++) {
      kitchenMotes[i].update(safeDt, elapsed, e);
    }

    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(elapsed, e);
    }

    clothDraftEnv.windStrength = 0.1 + indoorEnv.windStrength * 0.25;
    for (let i = 0; i < kitchenCloths.length; i++) {
      const kc = kitchenCloths[i];
      kc.handle.update(elapsed + kc.phase, clothDraftEnv);
    }

    for (let i = 0; i < rackHangingItems.length; i++) {
      const it = rackHangingItems[i];
      it.pv.rotation.z = Math.sin(elapsed * 1.25 + it.phase) * 0.024;
    }

    // 红铜水壶与高汤锅袅袅上升蒸汽
    for (let i = 0; i < kettleSteamWisps.length; i++) {
      const sw = kettleSteamWisps[i];
      const cyc = (elapsed * 0.34 + sw.phase) % 1.0;
      sw.sprite.position.y = sw.baseY + cyc * 0.46;
      sw.sprite.position.x = sw.baseX + Math.sin(elapsed * 1.7 + sw.phase) * 0.04;
      sw.sprite.scale.set(0.12 + cyc * 0.18, 0.14 + cyc * 0.24, 1);
      sw.mat.opacity = Math.sin(cyc * Math.PI) * 0.24;
    }

    // 烤炉暖金光晕微颤呼吸
    const hearthPulse = 0.88 + 0.12 * Math.sin(elapsed * 8.4) + 0.05 * Math.sin(elapsed * 15.2);
    ovenHaloMat.opacity = (0.2 + indoorEnv.nightFactor * 0.12) * hearthPulse;

    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }

    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }

    // 交互 ① 食谱架暖金光晕脉动
    if (state.recipePulse > 0.001) {
      state.recipePulse = Math.max(0, state.recipePulse - safeDt * 0.72);
      const p = Math.sin(state.recipePulse * Math.PI);
      recipeGlowMat.opacity = p * 0.52;
      const sc = 1.15 + (1.0 - state.recipePulse) * 0.42;
      recipeGlow.scale.set(sc, sc * 0.85, 1);
    } else if (recipeGlowMat.opacity > 0) {
      recipeGlowMat.opacity = 0;
    }

    // 交互 ② 雪霜糖粉点心盘香气冰金光晕脉动
    if (state.pastryPulse > 0.001) {
      state.pastryPulse = Math.max(0, state.pastryPulse - safeDt * 0.7);
      const p = Math.sin(state.pastryPulse * Math.PI);
      pastryGlowMat.opacity = p * 0.48;
      const sc = 1.1 + (1.0 - state.pastryPulse) * 0.45;
      pastryGlow.scale.set(sc, sc * 0.86, 1);
    } else if (pastryGlowMat.opacity > 0) {
      pastryGlowMat.opacity = 0;
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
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
