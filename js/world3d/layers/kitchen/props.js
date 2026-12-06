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
  '三层点心架最上层还剩两枚冰晶蓝莓马卡龙与一块焦糖酥挞。希尔维亚不动声色地把盘子转了半圈遮住空缺，心想这回厨娘大概不会发现少了一枚吧。',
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
  // 2. R5 英雄级摆件 ①：精雕双层锻铁抛光红铜锅具与高汤铜釜陈列架（右移至 x = 6.35, z = -2.95，宽 1.32m，与备餐岛台拉开 1.09m 宽绰走道且与右碗柜清爽错开！）
  // =========================================================================
  const copperRackGroup = new THREE.Group();
  copperRackGroup.position.set(6.35, 0, -2.95);
  copperRackGroup.rotation.y = -0.10;
  group.add(copperRackGroup);

  // 柔和落地环境遮蔽阴影（配合四柱脚独立接触 AO）
  copperRackGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.70,
    d: 1.04,
    opacity: 0.32,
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
    const footAo = H.createContactShadowDecal(tracker, {
      w: 0.26,
      d: 0.26,
      opacity: 0.34,
      y: 0.010,
      shape: 'oval',
      color: 0x1a1410,
    });
    footAo.position.set(px, 0.010, pz);
    copperRackGroup.add(post, foot, footAo);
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

  // 2a. LatheGeometry 精车抛光双耳红铜高汤锅（口径校准至 42cm 真实厨房尺度，双耳配黄铜铆钉托片，距铁架立柱净距 11cm 零穿模！）
  const stockPotProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.175, 0.0),
    new THREE.Vector2(0.205, 0.06),
    new THREE.Vector2(0.212, 0.19),
    new THREE.Vector2(0.205, 0.30),
    new THREE.Vector2(0.222, 0.325),
    new THREE.Vector2(0.196, 0.330),
    new THREE.Vector2(0.188, 0.28),
  ];
  const stockPotGroup = new THREE.Group();
  stockPotGroup.position.set(-0.28, 0.321, 0.02);
  stockPotGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stockPotProfile, 24)), mats.copperPolished));
  const lidProfile = [
    new THREE.Vector2(0.212, 0.330),
    new THREE.Vector2(0.178, 0.365),
    new THREE.Vector2(0.098, 0.392),
    new THREE.Vector2(0.002, 0.400),
  ];
  stockPotGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(lidProfile, 22)), mats.copperDeep));
  const lidLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.009, 8, 16, Math.PI)), mats.brass);
  lidLoop.position.y = 0.400;
  stockPotGroup.add(lidLoop);
  const rivetDotGeo = tracker.geo(new THREE.SphereGeometry(0.007, 6, 6));
  [-1, 1].forEach((side) => {
    const pad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.048, 0.068)), mats.brass);
    pad.position.set(side * 0.208, 0.245, 0);
    const ear = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.0095, 8, 16)), mats.brass);
    ear.position.set(side * 0.224, 0.245, 0);
    ear.rotation.y = Math.PI * 0.5;
    [-0.020, 0.020].forEach((rz) => {
      const rv = new THREE.Mesh(rivetDotGeo, mats.copperDeep);
      rv.position.set(side * 0.216, 0.245, rz);
      stockPotGroup.add(rv);
    });
    stockPotGroup.add(pad, ear);
  });
  copperRackGroup.add(stockPotGroup);

  // 2b. LatheGeometry 车制抛光红铜长柄奶锅（下层右侧，29cm 精巧尺度 + 扁平铆钉黄铜手柄斜收架内，零刺铁柱！）
  const saucePanProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.128, 0.0),
    new THREE.Vector2(0.145, 0.032),
    new THREE.Vector2(0.148, 0.155),
    new THREE.Vector2(0.160, 0.172),
    new THREE.Vector2(0.140, 0.174),
    new THREE.Vector2(0.132, 0.142),
  ];
  const saucePan = new THREE.Group();
  saucePan.position.set(0.30, 0.321, 0.05);
  saucePan.rotation.y = Math.PI * 0.80;
  saucePan.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(saucePanProfile, 20)), mats.copperDeep));
  const panBolster = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.042, 0.056)), mats.brass);
  panBolster.position.set(0.148, 0.138, 0);
  const panHandle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.014, 0.026)), mats.brass);
  panHandle.rotation.z = 0.20;
  panHandle.position.set(0.262, 0.162, 0);
  const panEye = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.015, 0.0045, 6, 12)), mats.brass);
  panEye.rotation.x = Math.PI * 0.5;
  panEye.position.set(0.382, 0.186, 0);
  saucePan.add(panBolster, panHandle, panEye);
  copperRackGroup.add(saucePan);

  // 2c. LatheGeometry + TubeGeometry 鹅颈天鹅嘴抛光红铜烧水壶（中层左侧，0mm 稳坐搁板 y=1.101）
  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(-0.28, 1.101, 0.04);
  kettleGroup.rotation.y = 0.44;
  const kettleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.142, 0.0),
    new THREE.Vector2(0.185, 0.062),
    new THREE.Vector2(0.176, 0.155),
    new THREE.Vector2(0.115, 0.218),
    new THREE.Vector2(0.098, 0.242),
    new THREE.Vector2(0.062, 0.260),
    new THREE.Vector2(0.002, 0.268),
  ];
  kettleGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(kettleProfile, 22)), mats.copperPolished));
  const kettleKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 10, 10)), mats.brass);
  kettleKnob.position.y = 0.282;
  const kettleSpout = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.152, 0.082, 0),
    new THREE.Vector3(0.238, 0.128, 0),
    new THREE.Vector3(0.272, 0.235, 0),
    new THREE.Vector3(0.305, 0.262, 0),
  ]);
  const kettleBail = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.124, 0.190, 0),
    new THREE.Vector3(-0.108, 0.335, 0),
    new THREE.Vector3(0, 0.382, 0),
    new THREE.Vector3(0.108, 0.335, 0),
    new THREE.Vector3(0.124, 0.190, 0),
  ]);
  kettleGroup.add(
    kettleKnob,
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(kettleSpout, 16, 0.015, 8, false)), mats.copperPolished),
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(kettleBail, 18, 0.011, 8, false)), mats.brass)
  );
  const kettleGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.118, 8)), mats.walnut);
  kettleGrip.rotation.z = Math.PI * 0.5;
  kettleGrip.position.y = 0.378;
  kettleGroup.add(kettleGrip);
  copperRackGroup.add(kettleGroup);

  // 2d. 中层右侧：抛光红铜打蛋钵 + 精工多丝气球形打蛋器（5 环交叉钢丝弧 + 车木手柄与黄铜箍，彻底告别单根直棍！）
  const copperBowlProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.108, 0.0),
    new THREE.Vector2(0.188, 0.098),
    new THREE.Vector2(0.205, 0.162),
    new THREE.Vector2(0.192, 0.164),
    new THREE.Vector2(0.172, 0.098),
    new THREE.Vector2(0.100, 0.016),
    new THREE.Vector2(0.002, 0.016),
  ];
  const bowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(copperBowlProfile, 22)), mats.copperPolished);
  bowl.position.set(0.28, 1.101, 0.02);
  const whiskGroup = new THREE.Group();
  whiskGroup.position.set(0.34, 1.255, 0.03);
  whiskGroup.rotation.z = -0.44;
  const whiskHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.012, 0.14, 10)), mats.walnut);
  whiskHandle.position.y = 0.11;
  const whiskCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.015, 0.024, 10)), mats.brass);
  whiskCollar.position.y = 0.032;
  whiskGroup.add(whiskHandle, whiskCollar);
  for (let w = 0; w < 5; w++) {
    const wa = (w / 5) * Math.PI;
    const wireCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.024, 0),
      new THREE.Vector3(Math.cos(wa) * 0.044, -0.055, Math.sin(wa) * 0.044),
      new THREE.Vector3(0, -0.115, 0),
      new THREE.Vector3(-Math.cos(wa) * 0.044, -0.055, -Math.sin(wa) * 0.044),
      new THREE.Vector3(0, 0.024, 0),
    ]);
    whiskGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(wireCurve, 18, 0.0028, 5, false)), mats.tinLining));
  }
  copperRackGroup.add(bowl, whiskGroup);

  // 2e. 上横挂杆 5 件立体弧壁 LatheGeometry 红铜锅与深奶锅（扁平黄铜铆钉手柄 + 吊孔，比例精准互不碰撞！）
  const rackHangingItems = [];
  [-0.48, -0.24, 0.0, 0.24, 0.48].forEach((hx, idx) => {
    const pv = new THREE.Group();
    pv.position.set(hx, rackH - 0.06, idx % 2 === 0 ? 0.14 : -0.14);
    const baseYaw = (idx % 2 === 0 ? 1 : -1) * (0.24 + (idx % 3) * 0.06);
    pv.rotation.y = baseYaw;
    const hook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.0075, 6, 10, Math.PI * 1.4)), mats.wroughtIron);
    hook.position.y = -0.024;
    const handleBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.23, 0.011)), mats.brass);
    handleBar.position.set(0, -0.148, 0.026);
    const handleLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.014, 0.004, 6, 12)), mats.brass);
    handleLoop.position.set(0, -0.042, 0.026);
    const cupR = 0.095 + (idx % 3) * 0.018;
    const cupD = idx % 2 === 0 ? 0.060 : 0.092;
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
    potBody.position.y = -0.255 - cupR * 0.86;
    const potTin = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(cupR * 0.78, 16)), mats.tinLining);
    potTin.position.set(0, -0.255 - cupR * 0.86, -cupD * 0.30);
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(cupR * 0.99, 0.0095, 6, 18)), copperMat);
    potRim.position.set(0, -0.255 - cupR * 0.86, cupD * 0.47);
    // 手柄与锅沿双颗红铜铆钉
    [-0.010, 0.010].forEach((rx) => {
      const rv = new THREE.Mesh(rivetDotGeo, mats.copperDeep);
      rv.scale.setScalar(0.72);
      rv.position.set(rx, -0.255, 0.032);
      pv.add(rv);
    });
    pv.add(hook, handleBar, handleLoop, potBody, potTin, potRim);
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
    sp.position.set(-0.22 + (i % 2) * 0.1, 1.42 + i * 0.12, 0.04);
    sp.scale.set(0.18, 0.22, 1);
    copperRackGroup.add(sp);
    kettleSteamWisps.push({ sprite: sp, mat: sm, phase: i * 1.55, baseX: i < 2 ? -0.32 : -0.02, baseY: i < 2 ? 0.74 : 1.38 });
  }

  // =========================================================================
  // 3. R5 英雄级摆件 ②：公爵府点心茶歇与雪霜糖粉试味小圆案（x = -2.35, z = 2.86）
  //    紧贴走道南缘西侧，完整让出中央通行主道，并落入 hero / near / props 三机位黄金构图位！
  // =========================================================================
  const teaTableGroup = new THREE.Group();
  teaTableGroup.position.set(-2.35, 0, 2.86);
  group.add(teaTableGroup);

  teaTableGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.62,
    d: 1.62,
    opacity: 0.32,
    y: 0.009,
    shape: 'oval',
    color: 0x1a1410,
  }));

  // 车削胡桃木四爪卷脚圆案立柱 + 抛光雪瓷大理石圆台面（精确校准至 0.78m 标准贵族茶桌高，r=0.68m 充裕容纳 0.98 比例雪瓷茶具与玻璃甜点罩！）
  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.04),
    new THREE.Vector2(0.14, 0.04),
    new THREE.Vector2(0.115, 0.12),
    new THREE.Vector2(0.075, 0.20),
    new THREE.Vector2(0.112, 0.34),
    new THREE.Vector2(0.074, 0.52),
    new THREE.Vector2(0.155, 0.67),
    new THREE.Vector2(0.24, 0.715),
  ];
  const teaPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedestalProfile, 22)), mats.walnut);
  teaPedestal.castShadow = true;
  // 4 支法式雕花外展 S 卷腿 + 黄铜狮爪脚套（严密贴地 y=0，并配独立柔和脚底接触 AO）
  for (let f = 0; f < 4; f++) {
    const a = (f / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.10, 0.19, sa * 0.10),
      new THREE.Vector3(ca * 0.22, 0.14, sa * 0.22),
      new THREE.Vector3(ca * 0.32, 0.055, sa * 0.32),
      new THREE.Vector3(ca * 0.37, 0.022, sa * 0.37),
    ]);
    const legTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 14, 0.028, 8, false)), mats.walnut);
    legTube.castShadow = true;
    const claw = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.034, 0.036, 10)), mats.brass);
    claw.position.set(ca * 0.375, 0.018, sa * 0.375);
    const clawAo = H.createContactShadowDecal(tracker, {
      w: 0.22,
      d: 0.22,
      opacity: 0.34,
      y: 0.010,
      shape: 'oval',
      color: 0x1a1410,
    });
    clawAo.position.set(ca * 0.375, 0.010, sa * 0.375);
    teaTableGroup.add(legTube, claw, clawAo);
  }
  const teaRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.114, 0.011, 8, 22)), mats.brass);
  teaRing.rotation.x = Math.PI * 0.5;
  teaRing.position.y = 0.34;
  const teaUpperRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.078, 0.008, 8, 20)), mats.brass);
  teaUpperRing.rotation.x = Math.PI * 0.5;
  teaUpperRing.position.y = 0.52;
  const teaRimWood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.68, 0.655, 0.062, 32)), mats.walnut);
  teaRimWood.position.y = 0.742;
  teaRimWood.castShadow = true;
  const teaTopMarble = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.63, 0.63, 0.020, 32)), mats.snowMarble);
  teaTopMarble.position.y = 0.770;
  teaTopMarble.receiveShadow = true;
  const teaGoldEdge = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.672, 0.011, 8, 36)), mats.brass);
  teaGoldEdge.rotation.x = Math.PI * 0.5;
  teaGoldEdge.position.y = 0.768;
  teaTableGroup.add(teaPedestal, teaRing, teaUpperRing, teaRimWood, teaTopMarble, teaGoldEdge);

  const teaSurfaceY = 0.780;

  // 3a. 左侧：公爵府雪瓷银边红茶与三层点心架（H.createTeaServiceSet 比例升至 0.98 真实精致尺度！）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.98,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdce6f5,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(-0.22, teaSurfaceY, -0.02);
  teaService.rotation.y = 0.45;
  teaTableGroup.add(teaService);
  updaters.push((dt, elapsed) => teaService.update(elapsed));

  // 3b. 右侧：刚出炉的雪霜糖粉点心盘 + 镀金玻璃蛋糕罩（交互 ② 视觉核心！）
  const pastryDisplay = new THREE.Group();
  pastryDisplay.position.set(0.31, teaSurfaceY, 0.16);
  pastryDisplay.scale.setScalar(0.84);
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

  // 精雕多层法式甜点：中央双层雪莓奶油小蛋糕 + 2 枚挤花酥皮泡芙 + 2 枚夹心冰蓝/鼠尾草马卡龙 + 1 枚焦糖花边果挞（彻底告别扁球体！）
  const swirlCreamGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.004),
    new THREE.Vector2(0.026, 0.016),
    new THREE.Vector2(0.016, 0.028),
    new THREE.Vector2(0.006, 0.038),
    new THREE.Vector2(0.002, 0.044),
  ], 14));
  const tartCrustGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.046, 0.022),
    new THREE.Vector2(0.040, 0.025),
    new THREE.Vector2(0.032, 0.008),
    new THREE.Vector2(0.002, 0.008),
  ], 16));
  const smallBerryGeo = tracker.geo(new THREE.SphereGeometry(0.011, 8, 8));

  // 1) 中央双层雪霜莓果奶油小蛋糕
  const centerCake = new THREE.Group();
  centerCake.position.set(0, 0.122, 0);
  const cakeLayer1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.058, 0.028, 18)), mats.creamFrost);
  cakeLayer1.position.y = 0.014;
  const cakeJam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.008, 18)), mats.iceBerryBlue);
  cakeJam.position.y = 0.032;
  const cakeLayer2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.054, 0.026, 18)), mats.creamFrost);
  cakeLayer2.position.y = 0.048;
  const cakeSwirl = new THREE.Mesh(swirlCreamGeo, mats.flourSnow);
  cakeSwirl.position.y = 0.060;
  centerCake.add(cakeLayer1, cakeJam, cakeLayer2, cakeSwirl);
  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * Math.PI * 2 + 0.4;
    const br = new THREE.Mesh(smallBerryGeo, mats.iceBerryBlue);
    br.position.set(Math.cos(ba) * 0.030, 0.067, Math.sin(ba) * 0.030);
    centerCake.add(br);
  }
  pastryDisplay.add(centerCake);

  // 2) 外圈 5 枚精致法式酥点（2 泡芙 + 2 双片夹心马卡龙 + 1 焦糖酥挞）
  const outerTreats = [
    { kind: 'choux', a: 0.2 },
    { kind: 'macaron', a: 1.45, mat: mats.iceBerryBlue },
    { kind: 'tart', a: 2.7 },
    { kind: 'macaron', a: 3.95, mat: mats.sageMatcha },
    { kind: 'choux', a: 5.2 },
  ];
  outerTreats.forEach((tr) => {
    const tx = Math.cos(tr.a) * 0.114;
    const tz = Math.sin(tr.a) * 0.114;
    const tg = new THREE.Group();
    tg.position.set(tx, 0.124, tz);
    if (tr.kind === 'choux') {
      const bot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.038, 12, 8)), mats.crustGold);
      bot.scale.set(1.0, 0.56, 1.0);
      bot.position.y = 0.018;
      const creamBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.031, 0.011, 8, 14)), mats.creamFrost);
      creamBand.rotation.x = Math.PI * 0.5;
      creamBand.position.y = 0.034;
      const topCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 12, 8)), mats.crustGold);
      topCap.scale.set(1.0, 0.48, 1.0);
      topCap.position.y = 0.044;
      const snowDust = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.030, 0.008, 12)), mats.flourSnow);
      snowDust.position.y = 0.060;
      tg.add(bot, creamBand, topCap, snowDust);
    } else if (tr.kind === 'macaron') {
      const shBot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.035, 12, 8)), tr.mat);
      shBot.scale.set(1.0, 0.40, 1.0);
      shBot.position.y = 0.012;
      const fill = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 12)), mats.creamFrost);
      fill.position.y = 0.024;
      const shTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.035, 12, 8)), tr.mat);
      shTop.scale.set(1.0, 0.42, 1.0);
      shTop.position.y = 0.036;
      tg.add(shBot, fill, shTop);
    } else {
      tg.add(new THREE.Mesh(tartCrustGeo, mats.crustGold));
      const cFill = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.035, 0.014, 14)), mats.caramelAmber);
      cFill.position.y = 0.018;
      const cSwirl = new THREE.Mesh(swirlCreamGeo, mats.creamFrost);
      cSwirl.scale.setScalar(0.68);
      cSwirl.position.y = 0.025;
      tg.add(cFill, cSwirl);
    }
    pastryDisplay.add(tg);
  });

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

  // 圆案旁青花雪瓷花瓶 + 柔和立体多瓣花束（外移至 x=-3.36, z=2.66，与 0.68m 半径圆桌缘保持 12cm 呼吸净距零擦碰！）
  const teaHerbPot = new THREE.Group();
  teaHerbPot.position.set(-3.36, 0, 2.66);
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
    w: 2.00,
    d: 1.06,
    opacity: 0.32,
    y: 0.009,
    shape: 'rect',
    color: 0x1a1410,
  }));

  const btW = 1.72;
  const btD = 0.84;
  const btH = 0.78;

  // 倒角圆角胡桃木烘焙桌板 + 正面双抽屉雕花围板 + 四根车花黄铜箍桌腿 + 实木条板下搁板（校准至 0.78m 标准案高！）
  const btTopShape = new THREE.Shape();
  {
    const hw = btW * 0.5 - 0.032;
    const hd = btD * 0.5 - 0.032;
    const r = 0.036;
    btTopShape.moveTo(-hw + r, -hd);
    btTopShape.lineTo(hw - r, -hd);
    btTopShape.quadraticCurveTo(hw, -hd, hw, -hd + r);
    btTopShape.lineTo(hw, hd - r);
    btTopShape.quadraticCurveTo(hw, hd, hw - r, hd);
    btTopShape.lineTo(-hw + r, hd);
    btTopShape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    btTopShape.lineTo(-hw, -hd + r);
    btTopShape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    btTopShape.closePath();
  }
  const btTopGeo = tracker.geo(new THREE.ExtrudeGeometry(btTopShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.011,
    bevelSegments: 2,
  }));
  btTopGeo.rotateX(Math.PI * 0.5);
  const btTop = new THREE.Mesh(btTopGeo, mats.walnut);
  btTop.position.y = btH - 0.011; // top face flush at btH = 0.780!
  btTop.castShadow = true;
  btTop.receiveShadow = true;
  const btGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(btW - 0.04, 0.012, btD - 0.04)), mats.brass);
  btGoldTrim.position.y = btH - 0.068;
  const btApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(btW - 0.16, 0.115, btD - 0.14)), mats.walnutLight);
  btApron.position.y = btH - 0.128;
  // 正背两面双雕花抽屉面与黄铜半环拉手
  [-0.38, 0.38].forEach((dx) => {
    const drwFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.082, 0.020)), mats.walnut);
    drwFront.position.set(dx, btH - 0.128, (btD - 0.14) * 0.5 + 0.008);
    const drwPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.028, 0.008)), mats.brass);
    drwPlate.position.set(dx, btH - 0.128, (btD - 0.14) * 0.5 + 0.020);
    const drwPull = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.0055, 6, 12, Math.PI)), mats.brass);
    drwPull.rotation.z = Math.PI;
    drwPull.position.set(dx, btH - 0.128, (btD - 0.14) * 0.5 + 0.028);
    bakingTableGroup.add(drwFront, drwPlate, drwPull);
  });
  // 下层透气实木条板搁板（纵横框架 + 5 条独立实木条板，顶面精确位于 y = 0.238m）
  [-0.28, 0.28].forEach((rz) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(btW - 0.20, 0.036, 0.044)), mats.walnut);
    rail.position.set(0, 0.212, rz);
    bakingTableGroup.add(rail);
  });
  for (let s = 0; s < 5; s++) {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(btW - 0.26, 0.022, 0.095)), mats.walnutLight);
    slat.position.set(0, 0.227, -0.23 + s * 0.115);
    slat.receiveShadow = true;
    bakingTableGroup.add(slat);
  }
  bakingTableGroup.add(btTop, btGoldTrim, btApron);

  const turnedLegProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.036, 0.045),
    new THREE.Vector2(0.026, 0.10),
    new THREE.Vector2(0.040, 0.22),
    new THREE.Vector2(0.030, 0.50),
    new THREE.Vector2(0.044, 0.62),
    new THREE.Vector2(0.040, 0.72),
  ];
  const btLegGeo = tracker.geo(new THREE.LatheGeometry(turnedLegProfile, 14));
  const btLegShoeGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.030, 0.048, 12));
  const btLegRingGeo = tracker.geo(new THREE.TorusGeometry(0.037, 0.006, 6, 14));
  [
    [-btW * 0.42, -btD * 0.36],
    [btW * 0.42, -btD * 0.36],
    [-btW * 0.42, btD * 0.36],
    [btW * 0.42, btD * 0.36],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(btLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const shoe = new THREE.Mesh(btLegShoeGeo, mats.brass);
    shoe.position.set(lx, 0.024, lz);
    const legAo = H.createContactShadowDecal(tracker, {
      w: 0.26,
      d: 0.26,
      opacity: 0.34,
      y: 0.010,
      shape: 'oval',
      color: 0x1a1410,
    });
    legAo.position.set(lx, 0.010, lz);
    bakingTableGroup.add(legAo);
    const ring = new THREE.Mesh(btLegRingGeo, mats.brass);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(lx, 0.22, lz);
    bakingTableGroup.add(leg, shoe, ring);
  });

  // 左侧倒角雪瓷大理石揉面石板（烘焙温控专用，顶面精确位于 btH + 0.028）
  const slabShape = new THREE.Shape();
  {
    const sw = 0.37, sd = 0.30, sr = 0.022;
    slabShape.moveTo(-sw + sr, -sd);
    slabShape.lineTo(sw - sr, -sd);
    slabShape.quadraticCurveTo(sw, -sd, sw, -sd + sr);
    slabShape.lineTo(sw, sd - sr);
    slabShape.quadraticCurveTo(sw, sd, sw - sr, sd);
    slabShape.lineTo(-sw + sr, sd);
    slabShape.quadraticCurveTo(-sw, sd, -sw, sd - sr);
    slabShape.lineTo(-sw, -sd + sr);
    slabShape.quadraticCurveTo(-sw, -sd, -sw + sr, -sd);
    slabShape.closePath();
  }
  const marbleSlabGeo = tracker.geo(new THREE.ExtrudeGeometry(slabShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  }));
  marbleSlabGeo.rotateX(Math.PI * 0.5);
  const marbleSlab = new THREE.Mesh(marbleSlabGeo, mats.snowMarble);
  marbleSlab.position.set(-0.38, btH + 0.023, 0.0); // bottom btH+0.000, top btH+0.028!
  marbleSlab.receiveShadow = true;
  bakingTableGroup.add(marbleSlab);
  const SLAB_TOP_Y = btH + 0.028;

  // 大理石揉面台面细节：面粉云尘 + 揉圆小面团 + 车制擀面杖 + 木框黄铜面粉筛（三者彼此净距 >= 8cm，0mm 坐落零穿模！）
  const flourLayer = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.21, 18)), mats.flourSnow);
  flourLayer.rotation.x = -Math.PI * 0.5;
  flourLayer.position.set(-0.52, SLAB_TOP_Y + 0.002, -0.02);
  bakingTableGroup.add(flourLayer);

  const btDoughGeo = tracker.geo(new THREE.SphereGeometry(0.088, 16, 12));
  btDoughGeo.scale(1.12, 0.58, 1.02);
  const btDough = new THREE.Mesh(btDoughGeo, mats.creamFrost);
  btDough.position.set(-0.54, SLAB_TOP_Y + 0.050, -0.02);
  [-0.028, 0.028].forEach((sx) => {
    const score = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.0048, 6, 12, Math.PI * 0.72)), mats.crustGold);
    score.position.set(sx, 0.038, 0);
    score.rotation.set(0.2, 0.5, 0.15);
    btDough.add(score);
  });
  bakingTableGroup.add(btDough);

  // LatheGeometry 车制双柄擀面杖（半径 0.026，中心 y = SLAB_TOP_Y + 0.026 严密贴板，距面团与面粉筛 >= 9cm！）
  const rollerProfile = [
    new THREE.Vector2(0.002, -0.20),
    new THREE.Vector2(0.014, -0.195),
    new THREE.Vector2(0.013, -0.145),
    new THREE.Vector2(0.025, -0.128),
    new THREE.Vector2(0.026, 0.0),
    new THREE.Vector2(0.025, 0.128),
    new THREE.Vector2(0.013, 0.145),
    new THREE.Vector2(0.014, 0.195),
    new THREE.Vector2(0.002, 0.20),
  ];
  const rollerGeo = tracker.geo(new THREE.LatheGeometry(rollerProfile, 16));
  rollerGeo.rotateZ(Math.PI * 0.5);
  const rollingPin = new THREE.Mesh(rollerGeo, mats.mapleWood);
  rollingPin.position.set(-0.42, SLAB_TOP_Y + 0.026, 0.18);
  rollingPin.rotation.y = 0.18;
  bakingTableGroup.add(rollingPin);

  // 圆框木质面粉筛（中空外圈 + 黄铜细网筛底，0mm 坐落石板右上角）
  const sieveGroup = new THREE.Group();
  sieveGroup.position.set(-0.18, SLAB_TOP_Y, -0.14);
  const sieveWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.105, 0.076, 20, 1, true)), mats.mapleWood);
  sieveWall.position.y = 0.038;
  const sieveRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.105, 0.007, 6, 22)), mats.brass);
  sieveRim.rotation.x = Math.PI * 0.5;
  sieveRim.position.y = 0.076;
  const sieveBottom = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.102, 18)), mats.sieveMesh);
  sieveBottom.rotation.x = -Math.PI * 0.5;
  sieveBottom.position.y = 0.016;
  sieveGroup.add(sieveWall, sieveRim, sieveBottom);
  bakingTableGroup.add(sieveGroup);

  // 下层搁板：带斜割口烤色渐变法棍编织敞口竹篮（衬布 + 立体斜割裂耳）+ 双柄铜边烤盘焦糖布丁烤盅（0mm 坐落搁板顶 y = 0.238）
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
  // 敞口 Lathe 椭圆形藤编面包篮 + 皇家蓝亚麻餐布衬垫 + 两根带 3D 立体斜割裂耳的法棍
  const btShelfY = 0.238;
  const openBasketGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.165, 0.0),
    new THREE.Vector2(0.225, 0.068),
    new THREE.Vector2(0.235, 0.084),
    new THREE.Vector2(0.215, 0.086),
    new THREE.Vector2(0.160, 0.014),
    new THREE.Vector2(0.003, 0.014),
  ], 20));
  const breadBasketGrp = new THREE.Group();
  breadBasketGrp.position.set(-0.28, btShelfY, 0.02);
  const breadBasket = new THREE.Mesh(openBasketGeo, mats.walnutLight);
  breadBasket.scale.set(1.24, 1.0, 0.84);
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.226, 0.011, 7, 22)), mats.mapleWood);
  basketRim.rotation.x = Math.PI * 0.5;
  basketRim.scale.set(1.24, 0.84, 1.0);
  basketRim.position.y = 0.084;
  const basketLiner = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.205, 0.160, 0.042, 18)), mats.linenBlue);
  basketLiner.scale.set(1.18, 1.0, 0.80);
  basketLiner.position.y = 0.044;
  breadBasketGrp.add(breadBasket, basketRim, basketLiner);
  bakingTableGroup.add(breadBasketGrp);

  const baguetteLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, -0.22),
    new THREE.Vector2(0.024, -0.19),
    new THREE.Vector2(0.042, -0.11),
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.042, 0.11),
    new THREE.Vector2(0.024, 0.19),
    new THREE.Vector2(0.003, 0.22),
  ], 14));
  [-0.31, -0.22].forEach((bx, bi) => {
    const loafGrp = new THREE.Group();
    const loaf = new THREE.Mesh(baguetteLatheGeo, baguetteMat);
    loaf.rotation.z = Math.PI * 0.5;
    loafGrp.add(loaf);
    // 3 道真实 3D 鼓起法棍斜割金脆裂耳
    [-0.095, 0.0, 0.095].forEach((sx) => {
      const ear = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.0055, 6, 10, Math.PI * 0.72)), mats.creamFrost);
      ear.position.set(sx, 0.026, 0);
      ear.rotation.set(0.18, 0.55, 0.12);
      loafGrp.add(ear);
    });
    loafGrp.rotation.y = 0.18 + bi * 0.16;
    loafGrp.position.set(bx, btShelfY + 0.082 + bi * 0.014, 0.02 + (bi - 0.5) * 0.078);
    bakingTableGroup.add(loafGrp);
  });
  // 右侧：双黄铜提耳铜边烤盘 + 2 只雪白陶瓷烤盅（内含淡黄蛋奶布丁与琥珀焦糖镜面顶！）
  const lowerTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.020, 0.34)), mats.wroughtIron);
  lowerTray.position.set(0.32, btShelfY + 0.010, 0.0);
  const lowerTrayRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.014, 0.36)), mats.copperDeep);
  lowerTrayRim.position.set(0.32, btShelfY + 0.022, 0.0);
  [-0.275, 0.275].forEach((hx) => {
    const hLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.0065, 6, 12, Math.PI)), mats.brass);
    hLoop.rotation.y = Math.PI * 0.5;
    hLoop.position.set(0.32 + hx, btShelfY + 0.024, 0.0);
    bakingTableGroup.add(hLoop);
  });
  bakingTableGroup.add(lowerTray, lowerTrayRim);

  const ramekinLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.082, 0.065),
    new THREE.Vector2(0.088, 0.075),
    new THREE.Vector2(0.078, 0.077),
    new THREE.Vector2(0.072, 0.060),
  ], 18));
  [-0.11, 0.11].forEach((rx) => {
    const rm = new THREE.Mesh(ramekinLatheGeo, mats.porcelain);
    rm.position.set(0.32 + rx, btShelfY + 0.024, 0.0);
    const rmGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.0048, 6, 18)), mats.brass);
    rmGold.rotation.x = Math.PI * 0.5;
    rmGold.position.set(0.32 + rx, btShelfY + 0.098, 0.0);
    const custard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.070, 0.072, 0.024, 16)), mats.creamFrost);
    custard.position.set(0.32 + rx, btShelfY + 0.094, 0.0);
    const caramelCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.070, 0.071, 0.011, 16)), mats.caramelAmber);
    caramelCap.position.set(0.32 + rx, btShelfY + 0.109, 0.0);
    bakingTableGroup.add(rm, rmGold, custard, caramelCap);
  });

  // 右侧：《公爵府秘传甜点食谱》精装典籍与翻开手稿（H.createDetailedBookstack，交互 ① 视觉核心！）
  const recipeBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 19,
    withShadow: true,
  });
  recipeBooks.position.set(0.28, btH + 0.002, 0.04);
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
  const teardropFlameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.012, 0.008),
    new THREE.Vector2(0.017, 0.024),
    new THREE.Vector2(0.012, 0.048),
    new THREE.Vector2(0.005, 0.066),
    new THREE.Vector2(0.002, 0.076),
  ], 12));
  const wickTinyGeo = tracker.geo(new THREE.CylinderGeometry(0.002, 0.002, 0.012, 5));

  function mountTableHurricaneCandle(parentGroup, lx, ly, lz, phase) {
    const cg = new THREE.Group();
    cg.position.set(lx, ly, lz);
    const foot = new THREE.Mesh(holderFootGeo, mats.brass);
    const glassShade = new THREE.Mesh(hurricaneGlassGeo, mats.clocheGlass);
    const topRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.071, 0.005, 6, 18)), mats.brass);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.position.y = 0.285;
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.03, 0.13, 12)), candleWaxMat);
    wax.position.y = 0.115;
    const wick = new THREE.Mesh(wickTinyGeo, mats.wroughtIron);
    wick.position.y = 0.184;
    const flame = new THREE.Mesh(teardropFlameGeo, candleFlameMat);
    flame.position.y = 0.184;
    const glowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffd07a,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glowSp = new THREE.Sprite(glowMat);
    glowSp.position.y = 0.22;
    glowSp.scale.set(0.58, 0.58, 1);
    cg.add(foot, glassShade, topRim, wax, wick, flame, glowSp);

    // 严格遵守 PointLight <= 2 预算（仅非软件渲染启用）
    let pLight = null;
    if (!isSoftware) {
      pLight = new THREE.PointLight(0xffd284, 1.30, 6.2, 1.8);
      pLight.position.set(0, 0.34, 0);
      cg.add(pLight);
    }
    parentGroup.add(cg);
    hurricaneCandles.push({ flame, glowMat, pLight, phase });
  }
  mountTableHurricaneCandle(teaTableGroup, 0.04, teaSurfaceY, -0.44, 0.4);
  mountTableHurricaneCandle(bakingTableGroup, 0.68, btH + 0.002, -0.26, 2.1);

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
    const potAo = H.createContactShadowDecal(tracker, {
      w: 0.32,
      d: 0.32,
      opacity: 0.32,
      y: 0.004,
      shape: 'oval',
      color: 0x1a1410,
    });
    pg.add(pot, potRim, soil, herb, potAo);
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
