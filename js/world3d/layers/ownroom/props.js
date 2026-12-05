/**
 * js/world3d/layers/ownroom/props.js
 * 公爵府 · 希尔维亚的房间（ownroom）英雄器物、生活微细节、动态呼吸与原著微交互层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心打磨：
 * - 可逆升级 ownroom.js 既有低模占位件（restorers 在 dispose() 100% 复原，零动出口与交互点）：
 *   1. 将三盏吊灯 18 枚粗糙六棱圆锥火焰无损替换为 LatheGeometry 柔润水滴烛芯与暖金辉晕；
 *   2. 将西角简陋圆柱多面体花瓶无损升级为青花雪瓷高脚长颈瓶与 H.createLayeredFoliageCluster 冰白玫瑰银叶花艺。
 * - R5 英雄级少女贵族招牌器物组（全定制 LatheGeometry / ExtrudeGeometry / TubeGeometry，严避既有家具零穿模）：
 *   1. 右前景「胡桃木雕花魔导测验茶几与悬浮冰晶棱镜仪」(+2.35, +2.72)，配 H.createTeaServiceSet 与 H.createDetailedBookstack；
 *   2. 左窗下「鎏金雪瓷三折梳妆台镜盒与冰晶香水瓶阵列」(-3.78, -4.22，总高 1.37m < 窗台 1.50m 绝不挡窗) + 丝绒软凳；
 *   3. 左前景「丝绒抱枕阅读角与低矮手札托盘」(-3.15, +2.68) + 青花雪瓷高脚冰白玫瑰花瓶；
 *   4. 鎏金蕾丝风雪银落地台灯柱（H.createCarvedLanternPost，全 3 层合计仅新增 1 盏 PointLight 且 isSoftware 下为 0）；
 *   5. 3 幅巴洛克描金油画（领地雪峰、白玫瑰静物、霜月星夜，H.createOrnateFramePainting，withPointLight: false）。
 * - R6 次级生活气息微细节 + 全量落地/桌面 H.createContactShadowDecal 接触阴影；
 * - R7 悬浮棱镜自转、茶雾、烛火、花艺与局部光尘呼吸动画（零每帧 GC）；
 * - R8 2 处克制轻小说希尔维亚口吻 [E] 微交互（轻触冰晶魔导棱镜 / 翻看桌畔的悠闲生活备忘录），零重叠。
 */

const PRISM_NOTES = [
  '指尖刚挨到棱镜，霜蓝光晕便顺着细银星环漾开。测魔力纯度的小摆件，平日摆在茶几边当镇纸倒是刚刚好。',
  '冰晶在银托里慢悠悠地转了半圈，散出一缕清凉水汽。盛夏午后用来替红茶和奶油泡芙镇凉，可比拿去演武场实用多了。',
  '棱镜折出几道细碎星芒落在雪瓷杯沿上。父亲总说这东西能替人梳理魔力回路，不过对我来说，看着它发会儿呆也挺惬意的。',
];

const MEMO_NOTES = [
  '翻开夹着干白玫瑰的羊皮手札，扉页工整写着三条准则：“一、不主动招惹麻烦；二、准时喝下午茶；三、留足午睡时间。”',
  '纸页边缘记着几行细字：“厨房周四烤的杏仁酥最松软，要提醒玛莎多留两块；爱丽丝最近总想偷拿我的发带，得收在第二层。”',
  '最后一行墨迹还未干透：“等礼仪课和魔导测验都敷衍过去，周末就在窗边软榻窝一整天吧。”——字尾还随手画了朵小小的雪花。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ownroom_layer_props';

  const restorers = [];
  const updaters = [];

  // ===========================================================================
  // 共享程序化釉瓷纹样与精致 PBR 材质库（全量 tracker 托管）
  // ===========================================================================
  function makeIceLotusPorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#fafdff');
    bg.addColorStop(0.5, '#eef5fc');
    bg.addColorStop(1.0, '#dceaf8');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 瓶口与瓶底皇家蓝细带 + 香槟银描边
    g.fillStyle = '#1658eb';
    g.fillRect(0, 12, 256, 9);
    g.fillRect(0, 54, 256, 5);
    g.fillRect(0, 224, 256, 9);
    g.fillStyle = '#e8c776';
    g.fillRect(0, 22, 256, 3);
    g.fillRect(0, 220, 256, 3);

    // 缠枝冰莲与六角霜纹
    g.strokeStyle = '#2563eb';
    g.lineWidth = 2.0;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 138;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.72)' : 'rgba(125,211,252,0.62)';
        g.beginPath();
        g.ellipse(0, -17, 4.2, 10.5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 4.6, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.beginPath();
      g.moveTo(cx + 21, cy - 8);
      g.quadraticCurveTo(cx + 32, cy - 26, cx + 43, cy - 6);
      g.quadraticCurveTo(cx + 32, cy + 26, cx + 21, cy + 10);
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const darkWoodBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function'
    ? worldTex.glowDisc()
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x523423,
      map: darkWoodBase || null,
      roughness: 0.42,
      metalness: 0.08,
    })),
    walnutDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3e2517,
      roughness: 0.38,
      metalness: 0.1,
    })),
    snowPorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fe,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    })),
    ivoryWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6f3ec,
      roughness: 0.36,
      metalness: 0.05,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.24,
      metalness: 0.88,
    })),
    silverFiligree: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f6,
      roughness: 0.18,
      metalness: 0.92,
    })),
    royalVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1b3c8c,
      roughness: 0.84,
      metalness: 0.05,
    })),
    iceSilk: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.56,
      metalness: 0.08,
    })),
    cashmereWhite: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5f8fd,
      roughness: 0.88,
      metalness: 0.02,
    })),
    mirrorGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdcf0ff,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.18,
      roughness: 0.05,
      metalness: 0.62,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })),
    porcelainGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeIceLotusPorcelainTex(),
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    })),
    iceRosePetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfcfdff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.1,
      roughness: 0.52,
      metalness: 0.02,
    })),
    iceRoseCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.48,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc9dfee,
      roughness: 0.46,
      metalness: 0.16,
      side: THREE.DoubleSide,
    })),
    perfumeGlacier: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.22,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
    })),
    perfumeMist: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.16,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
    })),
    perfumeLilac: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc7d2fe,
      emissive: new THREE.Color(0x818cf8),
      emissiveIntensity: 0.18,
      roughness: 0.1,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.8,
    })),
    perfumeAmber: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xfde68a),
      emissiveIntensity: 0.18,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
    })),
  };

  // ===========================================================================
  // 0. 实机审图无损替换：升级三盏吊灯生硬圆锥烛焰 + 西角低模占位花瓶（100% 可逆）
  // ===========================================================================
  const upgradedCandleFlames = [];
  const teardropFlameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.055),
    new THREE.Vector2(0.026, -0.022),
    new THREE.Vector2(0.024, 0.018),
    new THREE.Vector2(0.011, 0.056),
    new THREE.Vector2(0.002, 0.078),
  ], 10));
  const teardropFlameMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff2ba,
  }));

  let replacedWestCornerVase = false;

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    const rawCones = [];
    let westCornerVaseGroup = null;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 0a. 捕获吊灯粗糙六棱圆锥硬火焰（radius ≈ 0.045, height ≈ 0.14, y > 5.0）
      if (
        gType === 'ConeGeometry' &&
        tmpW.y > 5.0 &&
        Math.abs((p.radius || 0) - 0.045) < 0.01 &&
        Math.abs((p.height || 0) - 0.14) < 0.02 &&
        obj.parent
      ) {
        rawCones.push(obj);
        return;
      }

      // 0b. 捕获西角粗糙占位花瓶（世界坐标 (-13.3, 0.48, -4.15) 圆柱体父组）
      if (
        !westCornerVaseGroup &&
        gType === 'CylinderGeometry' &&
        Math.abs(tmpW.x - (-13.3)) < 0.25 &&
        Math.abs(tmpW.z - (-4.15)) < 0.25 &&
        Math.abs((p.height || 0) - 0.95) < 0.08 &&
        obj.parent &&
        obj.parent !== built.group
      ) {
        westCornerVaseGroup = obj.parent;
      }
    });

    // 无损替换 18 枚吊灯硬圆锥火焰 -> 柔润水滴烛芯 + 暖金柔晕（随吊灯本体同步轻摇）
    for (let i = 0; i < rawCones.length; i++) {
      const cone = rawCones[i];
      const prevVis = cone.visible;
      cone.visible = false;

      const parent = cone.parent;
      const flMesh = new THREE.Mesh(teardropFlameGeo, teardropFlameMat);
      flMesh.position.copy(cone.position);

      const hMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffdf96,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(hMat);
      halo.position.copy(cone.position);
      halo.position.y += 0.02;
      halo.scale.set(0.54, 0.54, 1);

      parent.add(flMesh, halo);
      upgradedCandleFlames.push({ flMesh, hMat, phase: i * 1.15 });

      restorers.push(() => {
        parent.remove(flMesh, halo);
        cone.visible = prevVis;
      });
    }

    // 无损隐藏西角粗糙占位花瓶组，原位替换精雕青花雪瓷冰莲花瓶
    if (westCornerVaseGroup) {
      const prevVaseVis = westCornerVaseGroup.visible;
      westCornerVaseGroup.visible = false;
      restorers.push(() => { westCornerVaseGroup.visible = prevVaseVis; });
      replacedWestCornerVase = true;
    }
  }

  // ===========================================================================
  // 精工子组件 A：青花雪瓷冰白玫瑰花瓶（LatheGeometry + createLayeredFoliageCluster）
  // ===========================================================================
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.086, 0.028),
    new THREE.Vector2(0.048, 0.065),
    new THREE.Vector2(0.046, 0.095),
    new THREE.Vector2(0.105, 0.165),
    new THREE.Vector2(0.128, 0.245),
    new THREE.Vector2(0.102, 0.325),
    new THREE.Vector2(0.056, 0.378),
    new THREE.Vector2(0.068, 0.422),
    new THREE.Vector2(0.088, 0.445),
    new THREE.Vector2(0.074, 0.45),
    new THREE.Vector2(0.048, 0.405),
  ];
  const vaseGeo = tracker.geo(new THREE.LatheGeometry(vaseProfile, 24));
  const roseOuterGeo = tracker.geo(new THREE.DodecahedronGeometry(0.042, 0));
  const roseInnerGeo = tracker.geo(new THREE.OctahedronGeometry(0.023, 0));
  const silverLeafGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.18, 5));

  function createIceRosePorcelainVase({ scale = 1.0, seed = 11, shadowY = 0.004 } = {}) {
    const vg = new THREE.Group();

    const body = new THREE.Mesh(vaseGeo, mats.porcelainGlaze);
    body.castShadow = true;
    vg.add(body);

    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.0055, 8, 22)), mats.champagneGold);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.445;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.006, 8, 22)), mats.silverFiligree);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.014;
    vg.add(lipRing, footRing);

    if (shadowY !== null) {
      vg.add(H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.36, y: shadowY }));
    }

    // 柔和冰蓝银叶花簇（严选 frostBloom 雪白冰蓝配调，绝无突兀亮玫红）
    const bouquet = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.48,
      height: 0.4,
      depth: 0.48,
      layers: 6,
      color: 0xeef7ff,
      swayAmp: 0.018,
      withShadow: false,
      seed,
    });
    bouquet.position.set(0, 0.39, 0);
    vg.add(bouquet);

    // 精雕雪白冰玫瑰花冠与舒展银叶
    const crown = new THREE.Group();
    crown.position.set(0, 0.445, 0);
    const roseCoords = [
      [0.0, 0.16, 0.0, 1.12],
      [-0.1, 0.11, 0.07, 0.96],
      [0.11, 0.12, 0.06, 0.98],
      [-0.08, 0.09, -0.09, 0.92],
      [0.09, 0.1, -0.08, 0.9],
      [0.0, 0.07, 0.12, 0.86],
      [0.02, 0.13, -0.11, 0.88],
    ];
    for (let i = 0; i < roseCoords.length; i++) {
      const [rx, ry, rz, rs] = roseCoords[i];
      const rMesh = new THREE.Mesh(roseOuterGeo, mats.iceRosePetal);
      rMesh.position.set(rx, ry, rz);
      rMesh.scale.set(rs, rs * 0.84, rs);
      rMesh.rotation.set(i * 0.5, i * 1.1, i * 0.3);
      const core = new THREE.Mesh(roseInnerGeo, mats.iceRoseCore);
      core.position.set(rx, ry + 0.014, rz);
      core.scale.setScalar(rs);
      crown.add(rMesh, core);
    }
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2 + 0.25;
      const leaf = new THREE.Mesh(silverLeafGeo, mats.silverLeaf);
      leaf.position.set(Math.cos(ang) * 0.145, 0.06, Math.sin(ang) * 0.145);
      leaf.rotation.set(Math.sin(ang) * 0.85, ang, -Math.cos(ang) * 0.85);
      leaf.scale.set(1.0, 1.0, 0.34);
      crown.add(leaf);
    }
    vg.add(crown);

    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      bouquet.sway(elapsed, 0.32);
      crown.rotation.z = Math.sin(elapsed * 1.2 + seed) * 0.015;
    });
    return vg;
  }

  // 共享挤出桌面与车削桌腿工具
  const legProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.038, 0.045),
    new THREE.Vector2(0.024, 0.088),
    new THREE.Vector2(0.03, 0.22),
    new THREE.Vector2(0.042, 0.265),
    new THREE.Vector2(0.028, 0.315),
    new THREE.Vector2(0.034, 0.56),
    new THREE.Vector2(0.048, 0.64),
    new THREE.Vector2(0.038, 0.72),
    new THREE.Vector2(0.042, 0.76),
  ];
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(legProfile, 12));
  const collarRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.0065, 6, 14));
  collarRingGeo.rotateX(Math.PI * 0.5);
  const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 0.02, 8));
  rosetteGeo.rotateX(Math.PI * 0.5);

  function buildExtrudedSlabGeo(shape, thickness, bevel = 0.014) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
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

  function makeOvalPlanShape(halfW, depth) {
    const sh = new THREE.Shape();
    const r = depth * 0.5;
    const straight = Math.max(0.04, halfW - r);
    sh.moveTo(-straight, -r);
    sh.lineTo(straight, -r);
    sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    sh.lineTo(-straight, r);
    sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    sh.closePath();
    return sh;
  }

  // ===========================================================================
  // 1. R5 英雄器物①：胡桃木雕花魔导测验茶几 + 悬浮冰晶棱镜仪 + 雪瓷下午茶 + 修行笔记
  //    坐标 (+2.35, 0, +2.72)：严格退让中央行走通道(walkBounds.maxZ=2.6)，落于 hero/props 黄金右下前景位
  // ===========================================================================
  const teaSalonGroup = new THREE.Group();
  teaSalonGroup.name = 'ownroom_hero_prism_tea_table';
  teaSalonGroup.position.set(2.35, 0, 2.72);
  group.add(teaSalonGroup);

  const tW = 1.88;
  const tD = 0.78;
  const tH = 0.78;
  const tHalfW = tW * 0.5;
  const tBevel = 0.014;
  const tSurfaceY = tH + 0.003;

  // 1a. 倒角胡桃木双弧台框 + 抛光雪瓷大理石内嵌桌面 + 鎏金玫瑰纹裙边 + 四根车削桌腿 + 搁板
  const tableTop = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(tHalfW, tD), 0.042, tBevel),
    mats.walnut
  );
  tableTop.position.y = tH - tBevel;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;

  const tableInlay = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(tHalfW - 0.052, tD - 0.052), 0.012, 0.004),
    mats.snowPorcelain
  );
  tableInlay.position.y = tH - 0.002;
  tableInlay.receiveShadow = true;

  const tableApron = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(tHalfW - 0.056, tD - 0.056), 0.1, 0.007),
    mats.walnutDeep
  );
  tableApron.position.y = tH - 0.042 - tBevel - 0.005;

  const tableShelf = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(tHalfW - 0.16, tD - 0.16), 0.022, 0.006),
    mats.walnutDeep
  );
  tableShelf.position.y = 0.21;

  teaSalonGroup.add(tableTop, tableInlay, tableApron, tableShelf);

  [-1, 1].forEach((side) => {
    [-0.44, 0, 0.44].forEach((ox) => {
      const ros = new THREE.Mesh(rosetteGeo, mats.champagneGold);
      ros.position.set(ox, tH - 0.11, side * (tD * 0.5 - 0.022));
      teaSalonGroup.add(ros);
    });
  });

  const legScaleY = (tH - 0.068) / 0.76;
  [[-0.62, -0.25], [0.62, -0.25], [-0.62, 0.25], [0.62, 0.25]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.scale.set(1, legScaleY, 1);
    leg.castShadow = true;
    const cBot = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cBot.position.set(lx, 0.055 * legScaleY, lz);
    const cTop = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cTop.position.set(lx, 0.64 * legScaleY, lz);
    teaSalonGroup.add(leg, cBot, cTop);
  });

  // 茶几落地接触阴影（落于地毯前缘之上 y = 0.029）
  teaSalonGroup.add(H.createContactShadowDecal(tracker, {
    w: tW + 0.36,
    d: tD + 0.36,
    opacity: 0.46,
    y: 0.029,
  }));

  // 1b. 桌面左侧：希尔维亚最爱的午后红茶与雪瓷银边三层点心架（H.createTeaServiceSet）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.64,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdbe6f5,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(-0.44, tSurfaceY, 0.02);
  teaSalonGroup.add(teaService);

  // 1c. 桌面中央：魔导笔记与带银铜书签的翻开手札（H.createDetailedBookstack）
  const teaBookstack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.52,
    seed: 14,
    withShadow: true,
  });
  teaBookstack.position.set(0.02, tSurfaceY, 0.08);
  teaSalonGroup.add(teaBookstack);

  // 1d. 桌面右侧：定制英雄级「悬浮冰晶魔导棱镜仪」（LatheGeometry + TubeGeometry + 双星环 + 自转晶核）
  const prismGroup = new THREE.Group();
  prismGroup.position.set(0.54, tSurfaceY, -0.02);
  teaSalonGroup.add(prismGroup);

  const prismBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.138, 0.02),
    new THREE.Vector2(0.102, 0.042),
    new THREE.Vector2(0.056, 0.072),
    new THREE.Vector2(0.068, 0.095),
    new THREE.Vector2(0.11, 0.118),
    new THREE.Vector2(0.096, 0.128),
    new THREE.Vector2(0.002, 0.115),
  ];
  const prismPedestal = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(prismBaseProfile, 22)),
    mats.snowPorcelain
  );
  const prismBaseRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.14, 0.007, 8, 24)),
    mats.champagneGold
  );
  prismBaseRing.rotation.x = Math.PI * 0.5;
  prismBaseRing.position.y = 0.018;
  const prismBowlRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.106, 0.006, 8, 22)),
    mats.silverFiligree
  );
  prismBowlRing.rotation.x = Math.PI * 0.5;
  prismBowlRing.position.y = 0.124;
  prismGroup.add(prismPedestal, prismBaseRing, prismBowlRing);
  prismGroup.add(H.createContactShadowDecal(tracker, { w: 0.34, d: 0.34, opacity: 0.36, y: 0.004 }));

  // 三爪雕花银丝托臂（TubeGeometry）
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2 + 0.3;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.096, 0.122, sa * 0.096),
      new THREE.Vector3(ca * 0.155, 0.21, sa * 0.155),
      new THREE.Vector3(ca * 0.17, 0.31, sa * 0.17),
      new THREE.Vector3(ca * 0.135, 0.39, sa * 0.135),
    ]);
    const claw = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(clawCurve, 14, 0.0075, 7, false)),
      mats.silverFiligree
    );
    const tipGem = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.014, 0)),
      mats.champagneGold
    );
    tipGem.position.set(ca * 0.135, 0.39, sa * 0.135);
    prismGroup.add(claw, tipGem);
  }

  // 悬浮旋转核心组（八面冰晶棱镜 + 双正交子午星环 + 柔蓝光晕）
  const prismFloatPivot = new THREE.Group();
  prismFloatPivot.position.set(0, 0.32, 0);
  prismGroup.add(prismFloatPivot);

  const prismCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f3ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.65,
    roughness: 0.05,
    metalness: 0.14,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const prismCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.088, 0)), prismCrystalMat);
  prismCore.scale.set(0.76, 1.48, 0.76);
  prismFloatPivot.add(prismCore);

  const gimbalOuter = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.148, 0.0065, 8, 30)),
    mats.champagneGold
  );
  gimbalOuter.rotation.set(0.55, 0.25, 0.1);
  const gimbalInner = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.118, 0.005, 8, 26)),
    mats.silverFiligree
  );
  gimbalInner.rotation.set(-0.68, 0.4, 0.22);

  // 子午环上的 4 枚微星钉
  const starPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.013, 0));
  for (let s = 0; s < 4; s++) {
    const sa = (s / 4) * Math.PI * 2;
    const pin = new THREE.Mesh(starPinGeo, mats.champagneGold);
    pin.position.set(Math.cos(sa) * 0.148, Math.sin(sa) * 0.148, 0);
    gimbalOuter.add(pin);
  }
  prismFloatPivot.add(gimbalOuter, gimbalInner);

  const prismHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prismHalo = new THREE.Sprite(prismHaloMat);
  prismHalo.scale.set(0.76, 0.76, 1);
  prismFloatPivot.add(prismHalo);

  // 轻触棱镜时展开的微型水平冰晶符文环
  const prismPulseRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prismPulseRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.16, 0.22, 28)),
    prismPulseRingMat
  );
  prismPulseRing.rotation.x = -Math.PI * 0.5;
  prismPulseRing.position.y = 0.0;
  prismFloatPivot.add(prismPulseRing);

  // ===========================================================================
  // 2. R5 英雄器物②：鎏金雪瓷三折梳妆台镜盒与冰晶香水瓶阵列 + 皇家蓝丝绒圆凳
  //    坐标 (-3.78, 0, -4.22)：坐落于左观景花窗下采光位（总高 1.37m < 左窗底沿 1.50m，零挡窗！）
  //    净空校验：左侧床头几(-5.25, r=0.48 -> 右沿 -4.77) 留隙 0.32m；右侧镜台(左沿 -2.45) 留隙 0.66m
  // ===========================================================================
  const vanityGroup = new THREE.Group();
  vanityGroup.name = 'ownroom_hero_trifold_vanity';
  vanityGroup.position.set(-3.78, 0, -4.22);
  group.add(vanityGroup);

  const vW = 1.34;
  const vD = 0.54;
  const vH = 0.76;
  const vSurfY = vH + 0.002;

  // 2a. 弧形前缘雪瓷梳妆台面、三屉雕花金珠拉手与四根雪瓷车削腿
  const vShape = new THREE.Shape();
  const vhw = vW * 0.5;
  vShape.moveTo(-vhw, -vD * 0.5);
  vShape.lineTo(vhw, -vD * 0.5);
  vShape.lineTo(vhw, vD * 0.34);
  vShape.quadraticCurveTo(0, vD * 0.62, -vhw, vD * 0.34);
  vShape.closePath();

  const vTop = new THREE.Mesh(buildExtrudedSlabGeo(vShape, 0.04, 0.012), mats.ivoryWood);
  vTop.position.y = vH - 0.012;
  vTop.castShadow = true;
  vTop.receiveShadow = true;

  const vInlay = new THREE.Mesh(buildExtrudedSlabGeo(vShape, 0.01, 0.004), mats.snowPorcelain);
  vInlay.scale.set(0.94, 1, 0.9);
  vInlay.position.y = vH - 0.002;

  const vApron = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(vW - 0.1, 0.14, vD - 0.1)),
    mats.snowPorcelain
  );
  vApron.position.set(0, vH - 0.12, -0.02);
  vanityGroup.add(vTop, vInlay, vApron);

  [-0.38, 0, 0.38].forEach((dx) => {
    const drawerFace = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.34, 0.1, 0.022)),
      mats.ivoryWood
    );
    drawerFace.position.set(dx, vH - 0.12, vD * 0.5 - 0.04);
    const pull = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 8)), mats.champagneGold);
    pull.position.set(dx, vH - 0.12, vD * 0.5 - 0.016);
    vanityGroup.add(drawerFace, pull);
  });

  const vLegScale = (vH - 0.06) / 0.76;
  [[-0.56, -0.18], [0.56, -0.18], [-0.56, 0.18], [0.56, 0.18]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.snowPorcelain);
    leg.position.set(lx, 0, lz);
    leg.scale.set(0.92, vLegScale, 0.92);
    const ring = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    ring.position.set(lx, 0.055 * vLegScale, lz);
    ring.scale.setScalar(0.92);
    vanityGroup.add(leg, ring);
  });

  // 梳妆台接地阴影（落于后墙大理石边带之上 y = 0.031）
  vanityGroup.add(H.createContactShadowDecal(tracker, {
    w: vW + 0.32,
    d: vD + 0.32,
    opacity: 0.44,
    y: 0.031,
  }));

  // 2b. 定制「鎏金雪瓷三折梳妆台镜盒」（ExtrudeGeometry 拱形主镜 + 左右折翼镜 + 丝绒首饰盒底座）
  const triMirrorGroup = new THREE.Group();
  triMirrorGroup.position.set(-0.08, vSurfY, -0.11);
  vanityGroup.add(triMirrorGroup);

  // 镜盒雪瓷首饰匣底座 + 皇室蓝丝绒内衬 + 珍珠饰物
  const boxBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.055, 0.24)), mats.snowPorcelain);
  boxBase.position.set(0, 0.028, 0.04);
  const boxRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.014, 0.255)), mats.champagneGold);
  boxRim.position.set(0, 0.056, 0.04);
  const velvetTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.012, 0.18)), mats.royalVelvet);
  velvetTray.position.set(0, 0.06, 0.04);
  triMirrorGroup.add(boxBase, boxRim, velvetTray);
  triMirrorGroup.add(H.createContactShadowDecal(tracker, { w: 0.68, d: 0.36, opacity: 0.34, y: 0.004 }));

  // 丝绒匣内珍珠耳饰与银发簪
  const pearlGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 8));
  [[-0.14, 0.075, 0.04], [-0.1, 0.075, 0.06], [0.11, 0.075, 0.03]].forEach(([px, py, pz]) => {
    const pearl = new THREE.Mesh(pearlGeo, mats.snowPorcelain);
    pearl.position.set(px, py, pz);
    triMirrorGroup.add(pearl);
  });
  const hairpin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.006, 0.18, 6)), mats.silverFiligree);
  hairpin.rotation.z = Math.PI * 0.5;
  hairpin.rotation.y = 0.28;
  hairpin.position.set(0.02, 0.072, 0.07);
  triMirrorGroup.add(hairpin);

  // ExtrudeGeometry 拱形主镜框（镜顶达 y = 0.76 + 0.61 = 1.37m < 窗台 1.50m！）
  function buildArchedMirrorPanel(w, h, thick = 0.022) {
    const pg = new THREE.Group();
    const hw = w * 0.5;
    const fw = 0.036;
    const springY = h * 0.68;

    const outer = new THREE.Shape();
    outer.moveTo(-hw, 0);
    outer.lineTo(hw, 0);
    outer.lineTo(hw, springY);
    outer.quadraticCurveTo(hw, h, 0, h);
    outer.quadraticCurveTo(-hw, h, -hw, springY);
    outer.closePath();

    const ihw = hw - fw;
    const ih = h - fw * 1.1;
    const ispring = springY - fw * 0.2;
    const hole = new THREE.Path();
    hole.moveTo(-ihw, fw);
    hole.lineTo(ihw, fw);
    hole.lineTo(ihw, ispring);
    hole.quadraticCurveTo(ihw, ih, 0, ih);
    hole.quadraticCurveTo(-ihw, ih, -ihw, ispring);
    hole.closePath();
    outer.holes.push(hole);

    const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(outer, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
      curveSegments: 16,
    }));
    const frameMesh = new THREE.Mesh(frameGeo, mats.champagneGold);
    frameMesh.position.z = -thick * 0.5;

    const glassShape = new THREE.Shape();
    glassShape.moveTo(-ihw - 0.005, fw - 0.005);
    glassShape.lineTo(ihw + 0.005, fw - 0.005);
    glassShape.lineTo(ihw + 0.005, ispring);
    glassShape.quadraticCurveTo(ihw + 0.005, ih + 0.005, 0, ih + 0.005);
    glassShape.quadraticCurveTo(-ihw - 0.005, ih + 0.005, -ihw - 0.005, ispring);
    glassShape.closePath();
    const glassMesh = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(glassShape, 14)), mats.mirrorGlass);
    glassMesh.position.z = 0.002;

    const backMesh = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(glassShape, 14)), mats.snowPorcelain);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -thick * 0.5 - 0.003;

    pg.add(frameMesh, glassMesh, backMesh);
    return pg;
  }

  const centerMirror = buildArchedMirrorPanel(0.46, 0.52, 0.022);
  centerMirror.position.set(0, 0.056, -0.055);
  const mirrorCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), mats.champagneGold);
  mirrorCrown.scale.set(1.2, 0.72, 0.45);
  mirrorCrown.position.set(0, 0.59, -0.048);
  triMirrorGroup.add(centerMirror, mirrorCrown);

  // 左右两扇可折合铰链翼镜（向内轻折 28°）
  [-1, 1].forEach((side) => {
    const hingePivot = new THREE.Group();
    hingePivot.position.set(side * 0.232, 0.056, -0.055);
    hingePivot.rotation.y = -side * 0.48;
    const wing = buildArchedMirrorPanel(0.24, 0.44, 0.018);
    wing.position.x = side * 0.122;
    const hingePin = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.32, 8)),
      mats.silverFiligree
    );
    hingePin.position.set(0, 0.2, 0.006);
    hingePivot.add(wing, hingePin);
    triMirrorGroup.add(hingePivot);
  });

  // 2c. 冰晶香水瓶阵列（4 支造型各异的 LatheGeometry 晶莹香水瓶 + 香粉盒）
  function addPerfumeBottle(parent, x, z, profilePts, bodyMat, stopperType = 'crystal') {
    const bg = new THREE.Group();
    bg.position.set(x, vSurfY, z);
    const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(profilePts, 14)), bodyMat);
    const topY = profilePts[profilePts.length - 1].y;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018, 0.004, 6, 12)), mats.champagneGold);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = topY - 0.008;
    bg.add(body, collar);

    if (stopperType === 'crystal') {
      const stop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.022, 0)), mats.perfumeMist);
      stop.scale.set(0.85, 1.35, 0.85);
      stop.position.y = topY + 0.022;
      bg.add(stop);
    } else if (stopperType === 'atomizer') {
      const nozzle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.012, 0.028, 8)), mats.champagneGold);
      nozzle.position.y = topY + 0.014;
      const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 10)), mats.royalVelvet);
      bulb.position.set(0.042, topY + 0.016, 0.01);
      const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.01, 0.042, 6)), mats.champagneGold);
      tassel.position.set(0.044, topY - 0.024, 0.01);
      bg.add(nozzle, bulb, tassel);
    } else {
      const ball = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 10)), mats.silverFiligree);
      ball.position.y = topY + 0.016;
      bg.add(ball);
    }
    bg.add(H.createContactShadowDecal(tracker, { w: 0.11, d: 0.11, opacity: 0.28, y: 0.003 }));
    parent.add(bg);
  }

  addPerfumeBottle(vanityGroup, -0.46, 0.06, [
    new THREE.Vector2(0.002, 0), new THREE.Vector2(0.036, 0), new THREE.Vector2(0.046, 0.045),
    new THREE.Vector2(0.038, 0.095), new THREE.Vector2(0.016, 0.125), new THREE.Vector2(0.018, 0.145),
  ], mats.perfumeGlacier, 'crystal');

  addPerfumeBottle(vanityGroup, -0.35, 0.12, [
    new THREE.Vector2(0.002, 0), new THREE.Vector2(0.028, 0), new THREE.Vector2(0.032, 0.08),
    new THREE.Vector2(0.028, 0.135), new THREE.Vector2(0.014, 0.158), new THREE.Vector2(0.016, 0.175),
  ], mats.perfumeMist, 'silver');

  addPerfumeBottle(vanityGroup, -0.52, -0.05, [
    new THREE.Vector2(0.002, 0), new THREE.Vector2(0.034, 0), new THREE.Vector2(0.044, 0.035),
    new THREE.Vector2(0.042, 0.072), new THREE.Vector2(0.016, 0.102), new THREE.Vector2(0.018, 0.118),
  ], mats.perfumeLilac, 'atomizer');

  addPerfumeBottle(vanityGroup, 0.3, 0.11, [
    new THREE.Vector2(0.002, 0), new THREE.Vector2(0.03, 0), new THREE.Vector2(0.038, 0.042),
    new THREE.Vector2(0.026, 0.088), new THREE.Vector2(0.015, 0.108),
  ], mats.perfumeAmber, 'crystal');

  // 梳妆台右侧青花小花瓶（冰白玫瑰点缀晨妆台）
  const vanityVase = createIceRosePorcelainVase({ scale: 0.62, seed: 42, shadowY: 0.004 });
  vanityVase.position.set(0.48, vSurfY, -0.04);
  vanityGroup.add(vanityVase);

  // 2d. 梳妆台前皇家蓝丝绒圆软凳（坐标 (-3.78, 0, -3.38)）
  const ottomanGroup = new THREE.Group();
  ottomanGroup.position.set(0, 0, 0.84);
  vanityGroup.add(ottomanGroup);

  const seatCushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.29, 0.13, 20)), mats.royalVelvet);
  seatCushion.position.y = 0.4;
  const seatTopDome = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45)), mats.royalVelvet);
  seatTopDome.scale.set(1, 0.24, 1);
  seatTopDome.position.y = 0.455;
  const seatGoldPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.285, 0.01, 8, 24)), mats.champagneGold);
  seatGoldPiping.rotation.x = Math.PI * 0.5;
  seatGoldPiping.position.y = 0.46;
  const seatApron = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.26, 0.055, 20)), mats.snowPorcelain);
  seatApron.position.y = 0.31;
  ottomanGroup.add(seatCushion, seatTopDome, seatGoldPiping, seatApron);

  for (let l = 0; l < 4; l++) {
    const a = (l / 4) * Math.PI * 2 + Math.PI * 0.25;
    const leg = new THREE.Mesh(turnedLegGeo, mats.champagneGold);
    leg.position.set(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2);
    leg.scale.set(0.75, 0.41, 0.75);
    ottomanGroup.add(leg);
  }
  ottomanGroup.add(H.createContactShadowDecal(tracker, { w: 0.74, d: 0.74, opacity: 0.42, y: 0.009 }));

  // ===========================================================================
  // 3. R5 & R6 左前景悠闲生活抱枕角 + 低矮胡桃木备忘录托盘 + 高脚冰白玫瑰花瓶
  //    坐标 (-3.15, 0, +2.68)：与右侧魔导茶几对称框景，零阻挡 walkBounds 通道！
  // ===========================================================================
  const cozyNookGroup = new THREE.Group();
  cozyNookGroup.name = 'ownroom_cozy_memo_nook';
  cozyNookGroup.position.set(-3.15, 0, 2.68);
  group.add(cozyNookGroup);

  // 3a. 叠层丝绒地面抱枕与羊绒软毯（柔软圆润造型，告别方块积木感）
  function addPlushCushion(parent, x, y, z, rx, rz, scaleX, scaleZ, mat, tiltX = 0, tiltZ = 0) {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.rotation.set(tiltX, rx, tiltZ);
    const body = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 16, 12)), mat);
    body.scale.set(scaleX, 0.34, scaleZ);
    const piping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.011, 8, 22)), mats.champagneGold);
    piping.rotation.x = Math.PI * 0.5;
    piping.scale.set(scaleX, scaleZ, 1);
    const button = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), mats.champagneGold);
    button.position.y = 0.105;
    cg.add(body, piping, button);
    parent.add(cg);
    return cg;
  }

  addPlushCushion(cozyNookGroup, -0.42, 0.12, 0.08, 0.32, 0, 1.18, 1.04, mats.royalVelvet);
  addPlushCushion(cozyNookGroup, -0.26, 0.25, -0.02, -0.45, 0, 0.96, 0.92, mats.iceSilk, 0.16, -0.12);
  // 随手搭在软垫边缘的雪白羊绒小披毯
  const foldedThrow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.12, 0.56, 12)), mats.cashmereWhite);
  foldedThrow.rotation.z = Math.PI * 0.5;
  foldedThrow.rotation.y = 0.38;
  foldedThrow.scale.set(1.0, 1.0, 0.62);
  foldedThrow.position.set(-0.56, 0.11, 0.32);
  cozyNookGroup.add(foldedThrow);
  cozyNookGroup.add(H.createContactShadowDecal(tracker, { w: 1.08, d: 0.98, opacity: 0.42, y: 0.029 }));

  // 3b. 低矮胡桃木雕花阅读托盘几（承载希尔维亚的「悠闲生活备忘录」）
  const lapTrayGroup = new THREE.Group();
  lapTrayGroup.position.set(0.34, 0, 0.02);
  lapTrayGroup.rotation.y = 0.14;
  cozyNookGroup.add(lapTrayGroup);

  const trayTop = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(0.42, 0.52), 0.026, 0.009),
    mats.walnut
  );
  trayTop.position.y = 0.24;
  const trayInlay = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(0.38, 0.46), 0.008, 0.003),
    mats.ivoryWood
  );
  trayInlay.position.y = 0.25;
  lapTrayGroup.add(trayTop, trayInlay);
  [[-0.28, -0.16], [0.28, -0.16], [-0.28, 0.16], [0.28, 0.16]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.walnutDeep);
    leg.position.set(lx, 0, lz);
    leg.scale.set(0.7, 0.31, 0.7);
    lapTrayGroup.add(leg);
  });
  lapTrayGroup.add(H.createContactShadowDecal(tracker, { w: 0.98, d: 0.68, opacity: 0.4, y: 0.029 }));

  const memoBookstack = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.56,
    seed: 29,
    withShadow: true,
  });
  memoBookstack.position.set(-0.08, 0.26, 0.02);
  lapTrayGroup.add(memoBookstack);

  // 翻看悠闲生活备忘录时的暖金书页光晕
  const memoGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const memoGlow = new THREE.Sprite(memoGlowMat);
  memoGlow.position.set(0.08, 0.52, 0.04);
  memoGlow.scale.set(1.15, 0.95, 1);
  lapTrayGroup.add(memoGlow);

  // 3c. 三尊青花雪瓷高脚冰白玫瑰落地花瓶（左前景底座 + 无损替换西角花瓶 + 东角对称花瓶）
  function addTallFloorUrn(x, z, { scale = 1.25, seed = 55, shadowY = 0.03 } = {}) {
    const ug = new THREE.Group();
    ug.position.set(x, 0, z);
    const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 8)), mats.snowPorcelain);
    plinth.position.y = 0.11;
    const plinthRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.245, 0.01, 6, 8)), mats.champagneGold);
    plinthRim.rotation.x = Math.PI * 0.5;
    plinthRim.position.y = 0.22;
    ug.add(plinth, plinthRim);
    ug.add(H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.42, y: shadowY }));

    const vase = createIceRosePorcelainVase({ scale, seed, shadowY: null });
    vase.position.y = 0.22;
    ug.add(vase);
    group.add(ug);
    return ug;
  }

  addTallFloorUrn(-4.22, 2.76, { scale: 1.24, seed: 51, shadowY: 0.029 });
  if (replacedWestCornerVase) {
    addTallFloorUrn(-13.3, -4.15, { scale: 1.52, seed: 63, shadowY: 0.031 });
  }
  addTallFloorUrn(13.45, -4.15, { scale: 1.48, seed: 74, shadowY: 0.031 });

  // 微精修 ownroom.js 中央镜台旁小圆桌 (+1.55, 0.87, -3.55)：增补一只微雕珍珠香粉盒
  const daisAccent = new THREE.Group();
  daisAccent.position.set(1.55, 0.87, -3.55);
  const powderBox = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.072, 0.048, 16)), mats.snowPorcelain);
  powderBox.position.set(0.06, 0.024, 0.18);
  const powderLid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.069, 0.006, 6, 16)), mats.champagneGold);
  powderLid.rotation.x = Math.PI * 0.5;
  powderLid.position.set(0.06, 0.046, 0.18);
  daisAccent.add(powderBox, powderLid);
  group.add(daisAccent);

  // ===========================================================================
  // 4. R5 鎏金蕾丝风格雪银落地台灯柱（H.createCarvedLanternPost）
  //    严控全 3 层新增 PointLight <= 2（此处仅左灯柱在 !isSoftware 下启用 1 盏，isSoftware 下为 0）
  // ===========================================================================
  const lanternPosts = [];
  const lanternSpecs = [
    { x: -9.95, z: 2.72, rotY: 0.35, withLight: !isSoftware },
    { x: 9.95, z: 2.72, rotY: Math.PI - 0.35, withLight: false },
  ];
  const laceCollarGeo = tracker.geo(new THREE.TorusGeometry(0.21, 0.012, 8, 20));
  laceCollarGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: 2.34,
      style: 'curved',
      color: 0xffe0a3,
      ironColor: 0xdbe6f5,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    post.rotation.y = ls.rotY;
    // 叠加香槟金蕾丝灯罩细箍，贴合闺房雪瓷冰金审美
    const laceRing = new THREE.Mesh(laceCollarGeo, mats.champagneGold);
    laceRing.position.set(0.68, 2.38, 0);
    post.add(laceRing);
    group.add(post);
    lanternPosts.push(post);
  }

  // ===========================================================================
  // 5. R5 三幅巴洛克描金框油画（H.createOrnateFramePainting，withPointLight: false）
  //    精准落于空墙段，绝不与床头画(-7.4)、星盘(+5.2)、门牌、壁灯或挂毯冲突
  // ===========================================================================
  const paintingSpecs = [
    // 后墙中右空墙段（介于壁柱 +2.05 与书桌 +3.77 之间，hero 主镜头直接可见领地雪峰风景）
    { x: 3.08, y: 3.92, z: -5.12, rotY: 0, w: 1.36, h: 1.12, subject: 'alpine', seed: 12 },
    // 西端墙后翼空段：雪瓷白玫瑰静物画
    { x: -15.22, y: 3.68, z: -2.75, rotY: Math.PI * 0.5, w: 1.32, h: 1.52, subject: 'stilllife', seed: 19 },
    // 东端墙后翼空段：北境星夜霜穹画
    { x: 15.22, y: 3.68, z: -2.75, rotY: -Math.PI * 0.5, w: 1.32, h: 1.52, subject: 'starry', seed: 27 },
  ];
  const wallPaintings = [];
  for (let i = 0; i < paintingSpecs.length; i++) {
    const ps = paintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: ps.w,
      height: ps.h,
      frameWidth: 0.1,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xe8c776,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    if (ps.rotY) p.rotation.y = ps.rotY;
    group.add(p);
    wallPaintings.push(p);
  }

  // ===========================================================================
  // 6. R6 & R7 次级生活微细节：散落书信与干白玫瑰花瓣 + 局部微光尘
  // ===========================================================================
  const scatterClusters = [];

  const petalSpecs = [
    { x: -3.78, z: -2.92, w: 1.4, d: 0.72, count: 10, y: 0.014, seed: 81 },
    { x: -2.75, z: 2.15, w: 1.5, d: 0.85, count: 10, y: 0.03, seed: 88 },
    { x: 2.48, z: 2.12, w: 1.5, d: 0.82, count: 9, y: 0.03, seed: 95 },
  ];
  for (let i = 0; i < petalSpecs.length; i++) {
    const ps = petalSpecs[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.72,
      color: 0xf4faff,
      y: ps.y,
      seed: ps.seed,
    });
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    scatterClusters.push(pc);
  }

  const letterSpecs = [
    { x: -2.35, z: 2.5, w: 0.82, d: 0.52, count: 5, y: 0.031, seed: 107 },
    { x: 4.25, z: -1.85, w: 0.76, d: 0.56, count: 4, y: 0.031, seed: 118 },
  ];
  for (let i = 0; i < letterSpecs.length; i++) {
    const ls = letterSpecs[i];
    const lc = H.createGroundScatterCluster(tracker, {
      type: 'letters',
      count: ls.count,
      width: ls.w,
      depth: ls.d,
      scale: 0.78,
      color: 0x1e40af,
      y: ls.y,
      seed: ls.seed,
    });
    lc.position.set(ls.x, 0, ls.z);
    group.add(lc);
    scatterClusters.push(lc);
  }

  // 梳妆台与前景魔导茶几上方柔和漂浮光尘
  const propDustMotes = [];
  const moteDensity = isSoftware ? 0.65 : 1.0;
  [
    { x: -3.78, y: 1.75, z: -3.45, w: 2.2, h: 2.4, d: 1.9, count: Math.round(32 * moteDensity), seed: 211 },
    { x: 2.35, y: 1.65, z: 2.42, w: 2.4, h: 2.2, d: 1.8, count: Math.round(34 * moteDensity), seed: 223 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xbae6fd, 0xe0f2fe, 0xfff3cc, 0x7dd3fc],
      size: 18,
      opacity: 0.62,
      speed: 0.22,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    propDustMotes.push(dm);
  });

  // ===========================================================================
  // 7. R8 新增 2 处原著轻小说希尔维亚口吻 [E] 微交互（精准避开全部 3 出口与 5 既有交互点）
  // ===========================================================================
  const state = {
    prismIdx: 0,
    prismPulse: 0,
    memoIdx: 0,
    memoPulse: 0,
  };

  const interactDefs = [
    {
      id: 'arcane_prism_orrery',
      label: '轻触冰晶魔导棱镜',
      prompt: '按 [E] 轻触冰晶魔导棱镜',
      x: 2.35,
      z: 1.72,
      radius: 1.45,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = PRISM_NOTES[state.prismIdx % PRISM_NOTES.length];
        state.prismIdx++;
        state.prismPulse = 1.0;
        api.playSfx('crystal');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.5, x: 2.89, y: 1.25, z: 2.7 });
        api.notify(msg, 4600);
      },
    },
    {
      id: 'leisure_memo_book',
      label: '翻看桌畔的悠闲生活备忘录',
      prompt: '按 [E] 翻看桌畔的悠闲生活备忘录',
      x: -3.15,
      z: 1.72,
      radius: 1.45,
      markerColor: 0xe8c776,
      onInteract(api) {
        const msg = MEMO_NOTES[state.memoIdx % MEMO_NOTES.length];
        state.memoIdx++;
        state.memoPulse = 1.0;
        api.playSfx('paper');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 3.6, x: -2.81, y: 0.72, z: 2.7 });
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
    mk.group.position.set(d.x, 0.025, d.z);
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

  // ===========================================================================
  // 8. R7 零每帧 GC 动态呼吸更新
  // ===========================================================================
  const indoorEnv = {
    sunFactor: 0.5,
    duskFactor: 0.42,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.16,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.4);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength || 0.16;

    // 8a. 悬浮冰晶魔导棱镜微浮缓转、星环反向公转与交互脉动
    if (state.prismPulse > 0.001) {
      state.prismPulse = Math.max(0, state.prismPulse - safeDt * 0.62);
    }
    const pp = state.prismPulse;
    const pWave = Math.sin(pp * Math.PI);
    prismFloatPivot.position.y = 0.32 + Math.sin(elapsed * 1.9) * 0.028 + pWave * 0.065;
    prismCore.rotation.y = elapsed * (0.95 + pp * 4.2);
    prismCore.rotation.z = Math.sin(elapsed * 1.1) * 0.12;
    gimbalOuter.rotation.y = elapsed * (0.68 + pp * 2.8);
    gimbalOuter.rotation.x = 0.55 + Math.sin(elapsed * 0.85) * 0.12;
    gimbalInner.rotation.y = -elapsed * (1.05 + pp * 3.6);
    gimbalInner.rotation.z = elapsed * 0.45;
    prismCrystalMat.emissiveIntensity = 0.58 + (e.nightFactor || 0) * 0.42 + Math.sin(elapsed * 2.6) * 0.12 + pWave * 1.45;
    prismHaloMat.opacity = Math.min(0.92, 0.36 + (e.nightFactor || 0) * 0.2 + pWave * 0.48);
    const haloSc = 0.72 + Math.sin(elapsed * 2.4) * 0.06 + pWave * 0.45;
    prismHalo.scale.set(haloSc, haloSc, 1);

    if (pp > 0.005) {
      prismPulseRingMat.opacity = pWave * 0.65;
      const rSc = 0.85 + (1.0 - pp) * 1.35;
      prismPulseRing.scale.set(rSc, rSc, 1);
      prismPulseRing.rotation.z = elapsed * 1.8;
    } else if (prismPulseRingMat.opacity > 0) {
      prismPulseRingMat.opacity = 0;
    }

    // 8b. 翻看悠闲生活备忘录的暖金书页辉光脉动
    if (state.memoPulse > 0.001) {
      state.memoPulse = Math.max(0, state.memoPulse - safeDt * 0.72);
      const mp = Math.sin(state.memoPulse * Math.PI);
      memoGlowMat.opacity = mp * 0.46;
      const sc = 1.05 + (1.0 - state.memoPulse) * 0.42;
      memoGlow.scale.set(sc, sc * 0.85, 1);
    } else if (memoGlowMat.opacity > 0) {
      memoGlowMat.opacity = 0;
    }

    // 8c. 升级后的吊灯柔润水滴烛芯与暖金辉晕呼吸
    const candleLv = 0.78 + (e.duskFactor || 0) * 0.38 + (e.nightFactor || 0) * 0.55;
    for (let i = 0; i < upgradedCandleFlames.length; i++) {
      const cf = upgradedCandleFlames[i];
      const flk = 0.9 + 0.1 * Math.sin(elapsed * 8.4 + cf.phase);
      cf.flMesh.scale.set(0.95 + 0.06 * Math.cos(elapsed * 6.8 + cf.phase), flk * candleLv, 0.95 + 0.06 * Math.sin(elapsed * 6.2 + cf.phase));
      cf.hMat.opacity = Math.min(0.84, 0.36 * candleLv * flk);
    }

    // 8d. 茶具蒸汽、书签微动、油画灯条、落地灯柱、花瓣与局部光尘
    teaService.update(elapsed);
    teaBookstack.update(elapsed);
    memoBookstack.update(elapsed);

    for (let i = 0; i < wallPaintings.length; i++) {
      wallPaintings[i].update(elapsed + i * 0.5, indoorEnv);
    }
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.8, indoorEnv);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, indoorEnv);
    }
    for (let i = 0; i < propDustMotes.length; i++) {
      propDustMotes[i].update(safeDt, elapsed, e);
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
    updaters.length = 0;
    upgradedCandleFlames.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
