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
    // 提亮为温润暖胡桃木（乘以 darkWoodMap 后呈现明亮清晰木纹，彻底告别死黑炭块！）
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc89568,
      map: darkWoodMap || null,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.018,
      roughnessMap: roughs.walnut || null,
      roughness: 0.46,
      metalness: 0.05,
    })),
    walnutLight: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb88254,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.015,
      roughness: 0.54,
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
      metalness: 0.92,
      side: THREE.DoubleSide,
    })),
    copperDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc96636,
      roughness: 0.22,
      metalness: 0.9,
      side: THREE.DoubleSide,
    })),
    tinLining: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4ecf5,
      roughness: 0.2,
      metalness: 0.88,
      side: THREE.DoubleSide,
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
  // 1b. 高精窗台迷迭香/罗勒构造器（左右高窗与风干香草已由 kitchen.js 原生高精实装，零重复叠放！）
  // =========================================================================
  const sillSoilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.96 }));
  const rosemaryStemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5e4c38, roughness: 0.88 }));
  const rosemaryLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4f7658, roughness: 0.78 }));
  const basilLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3d7d3a, roughness: 0.56, side: THREE.DoubleSide }));
  const basilLeafLightMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x54984a, roughness: 0.54, side: THREE.DoubleSide }));
  const needleGeo = tracker.geo(new THREE.BoxGeometry(0.011, 0.052, 0.006));
  const basilLeafGeo = tracker.geo(new THREE.SphereGeometry(0.04, 7, 5));
  basilLeafGeo.scale(1.15, 0.14, 0.72);

  function buildFineHerbSprigs(kind, seedNum) {
    let s = seedNum >>> 0;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const fg = new THREE.Group();
    if (kind === 'rosemary') {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + rnd() * 0.4;
        const h = 0.25 + rnd() * 0.13;
        const tilt = 0.14 + rnd() * 0.2;
        const sp = new THREE.Group();
        sp.position.set(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03);
        sp.rotation.set(Math.sin(a) * tilt, a, -Math.cos(a) * tilt);
        const st = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.008, h, 5)), rosemaryStemMat);
        st.position.y = h * 0.5;
        sp.add(st);
        for (let lv = 0; lv < 7; lv++) {
          const ly = 0.04 + (lv / 6) * (h - 0.05);
          for (let k = 0; k < 3; k++) {
            const la = k * 2.094 + lv * 0.85;
            const nd = new THREE.Mesh(needleGeo, rosemaryLeafMat);
            nd.position.set(Math.cos(la) * 0.017, ly, Math.sin(la) * 0.017);
            nd.rotation.set(Math.sin(la) * 0.65, la, -Math.cos(la) * 0.65);
            sp.add(nd);
          }
        }
        fg.add(sp);
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + rnd() * 0.45;
        const h = 0.22 + rnd() * 0.11;
        const tilt = 0.17 + rnd() * 0.2;
        const sp = new THREE.Group();
        sp.position.set(Math.cos(a) * 0.034, 0, Math.sin(a) * 0.034);
        sp.rotation.set(Math.sin(a) * tilt, a, -Math.cos(a) * tilt);
        const st = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.007, h, 5)), mats.herbGreen);
        st.position.y = h * 0.5;
        sp.add(st);
        for (let pair = 0; pair < 4; pair++) {
          const ly = 0.05 + (pair / 3.2) * (h - 0.05);
          const sc = 0.72 + (1 - pair / 5) * 0.4;
          [-1, 1].forEach((side) => {
            const lf = new THREE.Mesh(basilLeafGeo, pair % 2 === 0 ? basilLeafMat : basilLeafLightMat);
            lf.position.set(side * 0.035, ly, (pair % 2 === 0 ? 1 : -1) * 0.01);
            lf.rotation.set(0.22, pair * 1.15, side * -0.4);
            lf.scale.setScalar(sc);
            sp.add(lf);
          });
        }
        fg.add(sp);
      }
    }
    return fg;
  }

  // =========================================================================
  // 2. R5 英雄级摆件 ①：精雕双层锻铁抛光红铜锅具与高汤铜釜陈列架（x = 5.65, z = -2.85，宽 1.32m，与长桌及右拱窗碗柜双双清爽错开！）
  // =========================================================================
  const copperRackGroup = new THREE.Group();
  copperRackGroup.position.set(5.65, 0, -2.85);
  copperRackGroup.rotation.y = -0.10;
  group.add(copperRackGroup);

  // 落地接触阴影
  copperRackGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.72,
    d: 1.06,
    opacity: 0.46,
    y: 0.009,
    shape: 'rect',
    color: 0x1a1410,
  }));

  // 锻铁四柱架体 + 拱形顶部挂杆 + 双层橡木格栅搁板
  const rackW = 1.32;
  const rackD = 0.66;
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
  stockPotGroup.position.set(-0.29, 0.32, 0.02);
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

  // 2b. LatheGeometry 车制抛光红铜长柄奶锅（下层右侧，黄铜长柄朝架内左收进框不刺铁柱）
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
  saucePan.position.set(0.30, 0.32, 0.06);
  saucePan.rotation.y = Math.PI * 0.72;
  saucePan.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(saucePanProfile, 20)), mats.copperDeep));
  const panHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.32, 8)), mats.brass);
  panHandle.rotation.z = Math.PI * 0.44;
  panHandle.position.set(0.31, 0.2, 0);
  saucePan.add(panHandle);
  copperRackGroup.add(saucePan);

  // 2c. LatheGeometry + TubeGeometry 鹅颈天鹅嘴抛光红铜烧水壶（中层左侧）
  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(-0.28, 1.1, 0.04);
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
  bowl.position.set(0.29, 1.1, 0.02);
  const whiskStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.28, 6)), mats.brass);
  whiskStem.position.set(0.35, 1.24, 0.04);
  whiskStem.rotation.z = -0.38;
  copperRackGroup.add(bowl, whiskStem);

  // 2e. 上横挂杆 5 件立体弧壁 LatheGeometry 红铜锅与深奶锅（告别扁饼干圆片！）
  const rackHangingItems = [];
  [-0.48, -0.24, 0.0, 0.24, 0.48].forEach((hx, idx) => {
    const pv = new THREE.Group();
    pv.position.set(hx, rackH - 0.06, idx % 2 === 0 ? 0.14 : -0.14);
    const baseYaw = (idx % 2 === 0 ? 1 : -1) * (0.24 + (idx % 3) * 0.06);
    pv.rotation.y = baseYaw;
    const hook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 10, Math.PI * 1.4)), mats.wroughtIron);
    hook.position.y = -0.025;
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.014, 0.24, 8)), mats.brass);
    stem.position.set(0, -0.15, 0.028);
    const cupR = 0.108 + (idx % 3) * 0.022;
    const cupD = idx % 2 === 0 ? 0.068 : 0.105;
    const copperMat = idx % 2 === 0 ? mats.copperPolished : mats.copperDeep;
    const potBodyGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.003, -cupD * 0.5),
      new THREE.Vector2(cupR * 0.72, -cupD * 0.5),
      new THREE.Vector2(cupR * 0.90, -cupD * 0.25),
      new THREE.Vector2(cupR * 0.98, cupD * 0.28),
      new THREE.Vector2(cupR * 1.06, cupD * 0.48),
      new THREE.Vector2(cupR * 0.94, cupD * 0.50),
      new THREE.Vector2(cupR * 0.86, cupD * 0.18),
      new THREE.Vector2(cupR * 0.68, -cupD * 0.34),
      new THREE.Vector2(0.003, -cupD * 0.34),
    ], 20));
    const potBody = new THREE.Mesh(potBodyGeo, copperMat);
    potBody.rotation.x = Math.PI * 0.5;
    potBody.position.y = -0.27 - cupR * 0.86;
    const potTin = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(cupR * 0.78, 16)), mats.tinLining);
    potTin.position.set(0, -0.27 - cupR * 0.86, -cupD * 0.30);
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(cupR * 0.99, 0.011, 6, 18)), copperMat);
    potRim.position.set(0, -0.27 - cupR * 0.86, cupD * 0.47);
    pv.add(hook, stem, potBody, potTin, potRim);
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

  // 清透镀金玻璃蛋糕罩（底缘细金圈 + 浅香槟金亮面小底托提手，晶莹典雅不发黑）
  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7df9c,
    emissive: new THREE.Color(0xd8b25a),
    emissiveIntensity: 0.22,
    roughness: 0.22,
    metalness: 0.72,
  }));
  const clocheDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.205, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    mats.clocheGlass
  );
  clocheDome.position.y = 0.135;
  const clocheBaseRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.205, 0.0055, 8, 28)), champagneGoldMat);
  clocheBaseRim.rotation.x = Math.PI * 0.5;
  clocheBaseRim.position.y = 0.140;
  const clocheFinialCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.018, 0.028, 0.014, 14)),
    champagneGoldMat
  );
  clocheFinialCollar.position.y = 0.342;
  const clocheFinialNeck = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.017, 0.0035, 6, 14)), champagneGoldMat);
  clocheFinialNeck.rotation.x = Math.PI * 0.5;
  clocheFinialNeck.position.y = 0.350;
  const clocheFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 1)), champagneGoldMat);
  clocheFinial.position.y = 0.372;
  clocheFinial.scale.set(0.88, 1.22, 0.88);
  pastryDisplay.add(clocheDome, clocheBaseRim, clocheFinialCollar, clocheFinialNeck, clocheFinial);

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

  // 圆案旁青花雪瓷花瓶 + 柔和立体多瓣花束（彻底告别蓝波点硬扇片！）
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

  const bouquetGroup = new THREE.Group();
  bouquetGroup.position.y = 0.35;
  const petalWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbfdff, roughness: 0.55, side: THREE.DoubleSide }));
  const petalIceMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbe3fd, roughness: 0.52, side: THREE.DoubleSide }));
  const petalCreamMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfaf0d7, roughness: 0.56, side: THREE.DoubleSide }));
  const stamenGoldMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6be5c, roughness: 0.45 }));
  const petalGeo = tracker.geo(new THREE.SphereGeometry(0.036, 8, 6));
  petalGeo.scale(0.85, 0.24, 1.32);

  // 7 支弧弯花茎 + 柔软绿叶 + 多层杯状雪白/冰蓝/奶金多瓣花朵
  const bloomSpecs = [
    { x: 0.0, y: 0.36, z: 0.0, tiltX: 0.04, tiltZ: 0.05, mat: petalWhiteMat, sc: 1.15 },
    { x: -0.11, y: 0.31, z: 0.07, tiltX: 0.28, tiltZ: 0.32, mat: petalIceMat, sc: 1.0 },
    { x: 0.12, y: 0.30, z: 0.06, tiltX: 0.22, tiltZ: -0.34, mat: petalCreamMat, sc: 1.02 },
    { x: -0.09, y: 0.29, z: -0.10, tiltX: -0.32, tiltZ: 0.24, mat: petalCreamMat, sc: 0.96 },
    { x: 0.10, y: 0.32, z: -0.09, tiltX: -0.28, tiltZ: -0.26, mat: petalWhiteMat, sc: 1.04 },
    { x: 0.01, y: 0.25, z: 0.14, tiltX: 0.44, tiltZ: -0.06, mat: petalWhiteMat, sc: 0.92 },
    { x: -0.02, y: 0.26, z: -0.14, tiltX: -0.42, tiltZ: 0.10, mat: petalIceMat, sc: 0.92 },
  ];
  bloomSpecs.forEach((bs, bi) => {
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bs.x * 0.2, 0, bs.z * 0.2),
      new THREE.Vector3(bs.x * 0.65, bs.y * 0.55, bs.z * 0.65),
      new THREE.Vector3(bs.x, bs.y, bs.z),
    ]);
    bouquetGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.006, 5, false)), mats.herbGreen));

    // 立体多瓣杯状花冠（7 片外瓣 + 5 片内瓣 + 香槟金花蕊）
    const head = new THREE.Group();
    head.position.set(bs.x, bs.y, bs.z);
    head.rotation.set(bs.tiltX, bi * 0.9, bs.tiltZ);
    head.scale.setScalar(bs.sc);
    for (let p = 0; p < 7; p++) {
      const a = (p / 7) * Math.PI * 2;
      const pet = new THREE.Mesh(petalGeo, bs.mat);
      pet.position.set(Math.cos(a) * 0.036, 0.005, Math.sin(a) * 0.036);
      pet.rotation.set(Math.sin(a) * 0.35, -a + Math.PI * 0.5, -Math.cos(a) * 0.35);
      head.add(pet);
    }
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 + 0.35;
      const pet = new THREE.Mesh(petalGeo, p % 2 === 0 ? petalWhiteMat : bs.mat);
      pet.scale.setScalar(0.68);
      pet.position.set(Math.cos(a) * 0.02, 0.018, Math.sin(a) * 0.02);
      pet.rotation.set(Math.sin(a) * 0.58, -a + Math.PI * 0.5, -Math.cos(a) * 0.58);
      head.add(pet);
    }
    const center = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 8, 6)), stamenGoldMat);
    center.position.y = 0.018;
    head.add(center);
    bouquetGroup.add(head);
  });
  // 底部环绕 8 片柔软鼠尾草绿叶托衬
  for (let l = 0; l < 8; l++) {
    const a = (l / 8) * Math.PI * 2 + 0.2;
    const leaf = new THREE.Mesh(basilLeafGeo, l % 2 === 0 ? basilLeafMat : basilLeafLightMat);
    leaf.position.set(Math.cos(a) * 0.14, 0.11 + (l % 2) * 0.05, Math.sin(a) * 0.14);
    leaf.rotation.set(0.45, -a, 0.3);
    leaf.scale.set(1.75, 1.0, 1.35);
    bouquetGroup.add(leaf);
  }
  teaHerbPot.add(bouquetGroup);
  group.add(teaHerbPot);
  updaters.push((dt, elapsed) => {
    bouquetGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.022;
  });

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

  // 下层搁板：带斜割口烤色渐变法棍竹篮 + 双只白瓷烤盅焦糖布丁烤盘
  function makeBaguetteTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    if (!g) return null;
    const bg = g.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0.0, '#b56822');
    bg.addColorStop(0.45, '#dda14e');
    bg.addColorStop(0.85, '#c47c30');
    bg.addColorStop(1.0, '#8f4c18');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 128);
    // 4 道法式斜割口（金脆裂耳 + 浅奶油内瓤）
    for (let i = 0; i < 4; i++) {
      const sx = 38 + i * 56;
      g.save();
      g.translate(sx, 62);
      g.rotate(-0.48);
      g.fillStyle = '#783c10';
      g.beginPath();
      g.ellipse(0, 0, 26, 7.5, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#f5dfb0';
      g.beginPath();
      g.ellipse(0, 1, 21, 4.2, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const baguetteMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: makeBaguetteTex(),
    color: 0xffffff,
    roughness: 0.72,
  }));
  // 浅藤编面包篮 + 两根两头尖收的斜割口法棍
  const breadBasket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.19, 0.08, 16)), mats.walnutLight);
  breadBasket.scale.set(1.25, 1.0, 0.85);
  breadBasket.position.set(-0.26, 0.275, 0.02);
  bakingTableGroup.add(breadBasket);

  const baguetteLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, -0.23),
    new THREE.Vector2(0.026, -0.20),
    new THREE.Vector2(0.044, -0.12),
    new THREE.Vector2(0.047, 0.0),
    new THREE.Vector2(0.044, 0.12),
    new THREE.Vector2(0.026, 0.20),
    new THREE.Vector2(0.003, 0.23),
  ], 14));
  [-0.30, -0.20].forEach((bx, bi) => {
    const loaf = new THREE.Mesh(baguetteLatheGeo, baguetteMat);
    loaf.rotation.z = Math.PI * 0.5;
    loaf.rotation.y = 0.22 + bi * 0.20;
    loaf.position.set(bx, 0.335 + bi * 0.015, 0.02 + (bi - 0.5) * 0.08);
    bakingTableGroup.add(loaf);
  });
  // 右侧：铜边烤盘 + 2 只雪白陶瓷烤盅（内含淡黄蛋奶布丁与琥珀焦糖镜面顶！）
  const lowerTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.022, 0.34)), mats.wroughtIron);
  lowerTray.position.set(0.32, 0.25, 0.0);
  const lowerTrayRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.014, 0.36)), mats.copperDeep);
  lowerTrayRim.position.set(0.32, 0.264, 0.0);
  bakingTableGroup.add(lowerTray, lowerTrayRim);

  const ramekinLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.086, 0.068),
    new THREE.Vector2(0.092, 0.078),
    new THREE.Vector2(0.082, 0.080),
    new THREE.Vector2(0.076, 0.064),
  ], 18));
  [-0.11, 0.11].forEach((rx) => {
    const rm = new THREE.Mesh(ramekinLatheGeo, mats.porcelain);
    rm.position.set(0.32 + rx, 0.262, 0.0);
    const rmGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.005, 6, 18)), mats.brass);
    rmGold.rotation.x = Math.PI * 0.5;
    rmGold.position.set(0.32 + rx, 0.34, 0.0);
    const custard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.074, 0.076, 0.026, 16)), mats.creamFrost);
    custard.position.set(0.32 + rx, 0.336, 0.0);
    const caramelCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.074, 0.075, 0.012, 16)), mats.caramelAmber);
    caramelCap.position.set(0.32 + rx, 0.352, 0.0);
    bakingTableGroup.add(rm, rmGold, custard, caramelCap);
  });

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

  // 彻底删除室内两根遮挡视线的 2.34m 户外黑路灯！改在两张前景桌案配 <=0.32m 矮黄铜玻璃防风烛台（100% 解放烤炉与天平视野！）
  const hurricaneCandles = [];
  const candleWaxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef4dc, roughness: 0.55 }));
  const candleFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe484 }));
  const hurricaneGlassGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.056, 0.045),
    new THREE.Vector2(0.072, 0.13),
    new THREE.Vector2(0.068, 0.24),
    new THREE.Vector2(0.074, 0.285),
    new THREE.Vector2(0.068, 0.285),
  ], 18));
  const holderFootGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.076, 0.0),
    new THREE.Vector2(0.072, 0.018),
    new THREE.Vector2(0.032, 0.032),
    new THREE.Vector2(0.062, 0.048),
    new THREE.Vector2(0.054, 0.052),
  ], 18));

  function mountTableHurricaneCandle(parentGroup, lx, ly, lz, phase) {
    const cg = new THREE.Group();
    cg.position.set(lx, ly, lz);
    const foot = new THREE.Mesh(holderFootGeo, mats.brass);
    const glassShade = new THREE.Mesh(hurricaneGlassGeo, mats.clocheGlass);
    const topRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.071, 0.005, 6, 18)), mats.brass);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.position.y = 0.285;
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.03, 0.13, 10)), candleWaxMat);
    wax.position.y = 0.115;
    const flame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.072, 6)), candleFlameMat);
    flame.position.y = 0.215;
    const glowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffd07a,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glowSp = new THREE.Sprite(glowMat);
    glowSp.position.y = 0.22;
    glowSp.scale.set(0.65, 0.65, 1);
    cg.add(foot, glassShade, topRim, wax, flame, glowSp);

    // 严格遵守 PointLight <= 2 预算（仅非软件渲染启用）
    let pLight = null;
    if (!isSoftware) {
      pLight = new THREE.PointLight(0xffd284, 1.35, 6.4, 1.8);
      pLight.position.set(0, 0.34, 0);
      cg.add(pLight);
    }
    parentGroup.add(cg);
    hurricaneCandles.push({ flame, glowMat, pLight, phase });
  }
  mountTableHurricaneCandle(teaTableGroup, 0.02, teaSurfaceY, -0.34, 0.4);
  mountTableHurricaneCandle(bakingTableGroup, 0.68, btH + 0.002, -0.24, 2.1);

  // =========================================================================
  // 6. R6 次级微细节与生活烟火气：中央窗台细长多叶迷迭香/罗勒 + 蓝白厨巾挂幔 + 地面微散布
  // =========================================================================

  // 6a. 中央新增哥特大窗窗台左右角细长多叶迷迭香与甜罗勒陶盆（告别绿色西兰花塑料球！）
  [
    { x: 0.62, kind: 'rosemary', seed: 83 },
    { x: 2.98, kind: 'basil', seed: 97 },
  ].forEach((cp, idx) => {
    const pg = new THREE.Group();
    pg.position.set(cp.x, 3.94, -5.6);
    const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.095, 0.22, 12)), mats.terracotta);
    pot.position.y = 0.11;
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.138, 0.013, 6, 14)), mats.terracotta);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.y = 0.21;
    const soil = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.125, 12)), sillSoilMat);
    soil.rotation.x = -Math.PI * 0.5;
    soil.position.y = 0.205;
    const herb = buildFineHerbSprigs(cp.kind, cp.seed);
    herb.position.y = 0.205;
    pg.add(pot, potRim, soil, herb);
    group.add(pg);
    updaters.push((dt, elapsed) => {
      herb.rotation.z = Math.sin(elapsed * 1.15 + idx * 1.7) * 0.022;
    });
  });

  // 6b. 后墙维斯特利亚公爵府皇家蓝银莲动漫丝绸小挂旗（H.createHeraldicBannerMesh + banner_vesteria_hallway）
  const kitchenCloths = [];
  [
    { x: -13.18, y: 2.46, z: -5.75, w: 0.62, h: 1.12, phase: 0.7 },
    { x: 13.68, y: 2.46, z: -5.75, w: 0.64, h: 1.16, phase: 2.3 },
  ].forEach((kc) => {
    const cloth = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: 'banner_vesteria_hallway',
          width: kc.w,
          height: kc.h,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.040,
          withRod: true,
          withFringe: false,
          withBrackets: true,
          goldColor: 0xe2c375,
          anchor: 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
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
          fringe: false,
          withRod: true,
          anchor: 'center',
        });
    cloth.position.set(kc.x, kc.y, kc.z);
    group.add(cloth);
    kitchenCloths.push({ handle: cloth, phase: kc.phase });
  });

  // 6c. 地面微散布（H.createGroundScatterCluster：柴架下深褐压扁树皮碎木屑、面粉轻尘、手写食谱纸笺）
  const scatterSpecs = [
    { type: 'pebbles', x: -8.15, z: -3.68, radius: 0.62, count: 14, scale: 0.26, scaleY: 0.24, color: 0x7c5534, yOffset: 0.004, seed: 31 },
    { type: 'petals', x: -0.55, z: -1.92, w: 1.85, d: 0.85, count: 14, scale: 0.52, color: 0xfefcf5, seed: 47 },
    { type: 'papers', x: 2.32, z: 2.18, w: 1.25, d: 0.78, count: 5, scale: 0.72, color: 0x1658eb, seed: 61 },
  ];
  const scatters = [];
  scatterSpecs.forEach((sc) => {
    const scatterOpts = {
      type: sc.type,
      count: sc.count,
      scale: sc.scale,
      color: sc.color,
      y: 0.015,
      seed: sc.seed,
    };
    if (sc.radius !== undefined) scatterOpts.radius = sc.radius;
    if (sc.w !== undefined) scatterOpts.width = sc.w;
    if (sc.d !== undefined) scatterOpts.depth = sc.d;
    const cl = H.createGroundScatterCluster(tracker, scatterOpts);
    cl.position.set(sc.x, sc.yOffset || 0, sc.z);
    if (sc.scaleY) cl.scale.y = sc.scaleY;
    group.add(cl);
    scatters.push(cl);
  });

  // =========================================================================
  // 7. R7 厨房中景克制暖金麦香微尘（缩小粒子，告别白色雪花感）+ 烤炉柔光余烬呼吸
  // =========================================================================
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const kitchenMotes = [];
  [
    { x: 6.1, y: 2.1, z: -2.4, w: 3.0, h: 3.2, d: 2.2, count: Math.round(20 * moteDensity), colors: [0xffe4a0, 0xfff3d4, 0xffc784], seed: 811 },
    { x: 0.15, y: 1.75, z: 2.05, w: 5.4, h: 2.6, d: 2.0, count: Math.round(22 * moteDensity), colors: [0xfff0c8, 0xffe49e, 0xbae6fd], seed: 853 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: ms.colors,
      size: 8.5,
      opacity: 0.28,
      speed: 0.22,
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
      radius: 0.42,
      isPortal: false,
      opacity: 0.11,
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

    const warmBoost = 0.92 + indoorEnv.duskFactor * 0.24 + indoorEnv.nightFactor * 0.45;
    for (let i = 0; i < hurricaneCandles.length; i++) {
      const hc = hurricaneCandles[i];
      const flk = 0.9 + 0.1 * Math.sin(elapsed * 10.2 + hc.phase) + 0.05 * Math.cos(elapsed * 17.4 + hc.phase);
      hc.flame.scale.set(0.92 + 0.08 * flk, flk * warmBoost, 0.92 + 0.08 * flk);
      hc.glowMat.opacity = 0.36 * flk * warmBoost;
      if (hc.pLight) hc.pLight.intensity = 1.3 * flk * warmBoost;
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
