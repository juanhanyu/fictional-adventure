/**
 * js/world3d/layers/parlor/props.js
 * 英雄级沙龙贵族器物、次级生活微细节与原著风 [E] 微交互层 — 场景 #4「公爵府 · 阳光起居室」(parlor)
 *
 * 严格零 import、纯 LF 行尾约束；仅导出 enhanceProps(THREE, ctx, built)。
 * 核心职责：
 *  1. R5 英雄级定制贵族沙龙器物组（全部置于空闲沙龙展位，绝不与原有沙发/茶几/竖琴/出口/NPC穿模）：
 *     - 招牌定制器物 ①：雕花胡桃木鎏金三层下午茶甜点推车（LatheGeometry 车制轮毂与雕花立柱 +
 *       ExtrudeGeometry 倒角椭圆胡桃木托盘嵌雪瓷大理石面 + H.createTeaServiceSet 完整三姐妹雪瓷皇家蓝银边茶具组
 *       与三层点心塔 + 蜂蜜杏仁玛德琳碟），位于 (-2.12, 0, 2.30)，精准落于 hero/near/props 黄金视角；
 *     - 招牌定制器物 ②：雕花胡桃木双层沙龙手记边几（-4.45, 0, 2.38）+ H.createDetailedBookstack 时尚画报/乐谱与
 *       翻开的《三姐妹午后茶会记录》+ LatheGeometry 青花雪瓷花瓶与 H.createLayeredFoliageCluster 冰蓝绣球白玫瑰；
 *     - 招牌定制器物 ③：琉璃雪瓷花架盆景柱台（7.05, 0, 2.38）+ 东西翼雕花边几（-10.2, 2.55 与 10.6, 2.55）；
 *     - 4 幅巴洛克描金框油画（H.createOrnateFramePainting，含暖光画灯，覆盖领地田园、海岸晴帆、雪谷与静物）；
 *     - 3 盏优雅室内落地烛台灯柱（H.createCarvedLanternPost，严格控制全场景 3 层合计新增 PointLight <= 1，且 isSoftware 时为 0）；
 *  2. R6 次级微细节：室内冰蓝绣球/白玫瑰雪瓷花钵盆景、可逆替换原低模尖锥盆栽/硬圆锥壁炉火苗/壁炉台红球花束、
 *     散落雪白香槟花瓣与请柬卡片（H.createGroundScatterCluster）、全量 H.createContactShadowDecal 接地；
 *  3. R7 动态呼吸：茶雾柔升、绣球花叶轻摆、柔和体积壁炉火苗与烛火微颤、茶桌与推车微尘光粒流动（零每帧 GC）；
 *  4. R8 新增 2 处克制明朗的西幻轻小说风 [E] 微交互（与原有 5 出口、5 交互、NPC 爱丽丝零重叠）：
 *     - 「品尝推车上的蜂蜜杏仁茶点」（-2.02, 1.32）
 *     - 「翻阅三姐妹午后茶会手记」（-4.45, 1.35）
 */

const TROLLEY_PASTRY_NOTES = [
  '取了一枚刚温好的蜂蜜杏仁茶点，外壳酥脆得轻轻一碰就掉渣，配着微苦的伯爵茶正合适——能在阳光底下这样慢悠悠地度过午后，果然是转生以来最让人松口气的日常。',
  '银碟边缘留着一张厨娘写的小便签：“蜂蜜特意少放了半勺，按希尔维亚小姐喜欢的清爽甜度烤的。”难怪这回吃起来一点也不腻。',
  '碧翠丝习惯先挑最底层的司康，爱丽丝总盯着顶层的草莓马卡龙不放；至于这碟安静摆在一旁的杏仁小饼，倒成了我独享的午后小秘密。',
];

const TEA_CHRONICLE_NOTES = [
  '翻开摊在边几上的《三姐妹午后茶会手记》：前几页是碧翠丝工整的红茶产区笔记，末尾添了一行小字——“今日希尔维亚练完魔力控制后小憩了半刻钟，脸色比上周安稳许多。”',
  '手记夹着一张压平的白玫瑰干花书签，旁边记着上月雨天的茶单：烤苹果司康配肉桂暖茶，角落里还贴着爱丽丝用蓝蜡笔补画的小雪花印章。',
  '纸页边缘记着几首竖琴午后曲目，最末一页留着大段空白。合上笔帽时窗外正好掠过一阵暖风——以后把更多清闲无事的晴天都写进这本册子里，好像也不错。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'parlor_layer_props';

  const updaters = [];
  const pendingTimers = new Set();
  const restorers = [];
  const CARPET_TOP_Y = 0.040;

  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  function scheduleLater(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      fn();
    }, ms);
    pendingTimers.add(id);
    return id;
  }

  // =========================================================================
  // 共享精工材质与程序化青花雪瓷/黄铜铭牌纹理（兼容无 DOM 的 Node 环境）
  // =========================================================================
  function makeHydrangeaPorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#fbfdff');
    bg.addColorStop(0.5, '#eef5fc');
    bg.addColorStop(1.0, '#dce8f6');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 皇家蓝釉带与香槟金细线
    g.fillStyle = '#1658eb';
    g.fillRect(0, 14, 256, 9);
    g.fillRect(0, 224, 256, 9);
    g.fillStyle = '#e8c776';
    g.fillRect(0, 25, 256, 3);
    g.fillRect(0, 56, 256, 3);
    g.fillRect(0, 219, 256, 3);

    // 瓶腹冰蓝绣球花团与鎏金枝叶
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 138;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.fillStyle = p % 2 === 0 ? 'rgba(56,189,248,0.68)' : 'rgba(22,88,235,0.72)';
        g.beginPath();
        g.arc(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 7.5, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 6, 0, Math.PI * 2);
      g.fill();

      g.strokeStyle = 'rgba(214,174,84,0.85)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(cx + 18, cy + 4);
      g.quadraticCurveTo(cx + 32, cy - 22, cx + 46, cy + 4);
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeSalonCardTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 112;
    const g = c.getContext('2d');
    g.fillStyle = '#fffdf6';
    g.fillRect(0, 0, 160, 112);
    g.strokeStyle = '#e5c16b';
    g.lineWidth = 5;
    g.strokeRect(5, 5, 150, 102);
    g.strokeStyle = '#1658eb';
    g.lineWidth = 1.5;
    g.strokeRect(12, 12, 136, 88);
    g.fillStyle = '#1e3a8a';
    g.font = 'italic bold 16px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('Vesteria Salon', 80, 44);
    g.fillStyle = '#78716c';
    g.font = '12px Georgia, serif';
    g.fillText('Afternoon Tea', 80, 68);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const warmWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('warm').map
    : null;
  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3823,
      map: darkWoodMap || warmWoodMap || null,
      roughness: 0.42,
      metalness: 0.08,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x412516,
      roughness: 0.38,
      metalness: 0.10,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7fafe,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.90,
      clearcoatRoughness: 0.10,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.24,
      metalness: 0.90,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4a94f,
      roughness: 0.28,
      metalness: 0.85,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6eef8,
      roughness: 0.16,
      metalness: 0.92,
    })),
    crystalGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      roughness: 0.06,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.72,
    })),
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeHydrangeaPorcelainTex(),
      roughness: 0.13,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    })),
    linen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      roughness: 0.86,
      side: THREE.DoubleSide,
    })),
    royalVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a44a8,
      roughness: 0.82,
      metalness: 0.05,
    })),
    honeyPastry: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2a44c,
      roughness: 0.56,
    })),
    almondGlaze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff5db,
      roughness: 0.34,
    })),
    hydrangeaIce: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbce3ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.12,
      roughness: 0.56,
    })),
    hydrangeaBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7cb8f8,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.08,
      roughness: 0.58,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffdf8,
      emissive: new THREE.Color(0xfff5e0),
      emissiveIntensity: 0.08,
      roughness: 0.54,
    })),
    softLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4f8c5b,
      roughness: 0.68,
      side: THREE.DoubleSide,
    })),
    salonCard: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeSalonCardTex(),
      color: 0xffffff,
      roughness: 0.72,
    })),
    waxSeal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb91c3c,
      roughness: 0.36,
      metalness: 0.14,
    })),
  };

  // =========================================================================
  // 复用的精雕子组件工厂：ExtrudeGeometry 倒角轮廓、雪瓷绣球白玫瑰花瓶、雕花胡桃木边几
  // =========================================================================
  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.015) {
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

  function makeOvalShape(rx, rz) {
    const sh = new THREE.Shape();
    sh.absellipse(0, 0, rx, rz, 0, Math.PI * 2, false, 0);
    sh.closePath();
    return sh;
  }

  function makeSalonShape(halfW, depth) {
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

  // 车削雪瓷青花花瓶几何 + 绣球白玫瑰插花构建器
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.086, 0.0),
    new THREE.Vector2(0.080, 0.024),
    new THREE.Vector2(0.046, 0.056),
    new THREE.Vector2(0.044, 0.082),
    new THREE.Vector2(0.098, 0.148),
    new THREE.Vector2(0.122, 0.218),
    new THREE.Vector2(0.096, 0.285),
    new THREE.Vector2(0.056, 0.332),
    new THREE.Vector2(0.070, 0.370),
    new THREE.Vector2(0.086, 0.390),
    new THREE.Vector2(0.072, 0.394),
    new THREE.Vector2(0.046, 0.352),
  ];
  const vaseGeo = tracker.geo(new THREE.LatheGeometry(vaseProfile, 22));
  const hydrangeaFloretGeo = tracker.geo(new THREE.DodecahedronGeometry(0.052, 0));
  const roseBudGeo = tracker.geo(new THREE.DodecahedronGeometry(0.036, 0));
  const leafBladeGeo = tracker.geo(new THREE.ConeGeometry(0.038, 0.17, 5));

  function createHydrangeaRoseVase({ scale = 1.0, seed = 13 } = {}) {
    const vg = new THREE.Group();
    const body = new THREE.Mesh(vaseGeo, mats.porcelain);
    body.castShadow = true;
    vg.add(body);

    const lipGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.0055, 8, 22)), mats.gold);
    lipGold.rotation.x = Math.PI * 0.5;
    lipGold.position.y = 0.390;
    const footSilver = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.006, 8, 22)), mats.silver);
    footSilver.rotation.x = Math.PI * 0.5;
    footSilver.position.y = 0.012;
    vg.add(lipGold, footSilver);

    vg.add(H.createContactShadowDecal(tracker, { w: 0.24, d: 0.24, opacity: 0.32, y: 0.004 }));

    // 瓶口饱满冰蓝绣球与白玫瑰（H.createLayeredFoliageCluster + 3D 立体花球）
    const foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.48,
      height: 0.36,
      depth: 0.48,
      layers: 6,
      color: 0xecf6ff,
      swayAmp: 0.018,
      withShadow: false,
      seed,
    });
    foliage.position.set(0, 0.34, 0);
    vg.add(foliage);

    const crown = new THREE.Group();
    crown.position.set(0, 0.39, 0);
    const bloomCoords = [
      [0.0, 0.16, 0.0, 1.15, 'ice'],
      [-0.11, 0.11, 0.07, 1.0, 'blue'],
      [0.11, 0.12, 0.06, 1.02, 'white'],
      [-0.08, 0.09, -0.09, 0.96, 'white'],
      [0.09, 0.10, -0.08, 0.95, 'ice'],
      [0.0, 0.07, 0.13, 0.90, 'blue'],
      [0.02, 0.14, -0.11, 0.92, 'white'],
    ];
    for (let i = 0; i < bloomCoords.length; i++) {
      const [bx, by, bz, bs, kind] = bloomCoords[i];
      const mat = kind === 'blue' ? mats.hydrangeaBlue : kind === 'ice' ? mats.hydrangeaIce : mats.whiteRose;
      const geo = kind === 'white' ? roseBudGeo : hydrangeaFloretGeo;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(bx, by, bz);
      m.scale.set(bs, bs * 0.88, bs);
      m.rotation.set(i * 0.5, i * 1.2, i * 0.3);
      crown.add(m);
    }
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2 + 0.25;
      const lf = new THREE.Mesh(leafBladeGeo, mats.softLeaf);
      lf.position.set(Math.cos(ang) * 0.14, 0.055, Math.sin(ang) * 0.14);
      lf.rotation.set(Math.sin(ang) * 0.82, ang, -Math.cos(ang) * 0.82);
      lf.scale.set(1.0, 1.0, 0.34);
      crown.add(lf);
    }
    vg.add(crown);

    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      foliage.sway(elapsed, 0.38);
      crown.rotation.z = Math.sin(elapsed * 1.22 + seed) * 0.015;
    });
    return vg;
  }

  // 车削胡桃木雕花边几桌腿
  const turnedLegProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.040, 0.045),
    new THREE.Vector2(0.026, 0.088),
    new THREE.Vector2(0.034, 0.24),
    new THREE.Vector2(0.046, 0.28),
    new THREE.Vector2(0.030, 0.34),
    new THREE.Vector2(0.036, 0.58),
    new THREE.Vector2(0.050, 0.66),
    new THREE.Vector2(0.042, 0.76),
  ];
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(turnedLegProfile, 12));
  const legCollarGeo = tracker.geo(new THREE.TorusGeometry(0.045, 0.007, 6, 14));
  legCollarGeo.rotateX(Math.PI * 0.5);

  function createCarvedSalonConsole({ width = 1.68, depth = 0.74, height = 0.82, shadowY = 0.009 } = {}) {
    const cg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.014;
    const topThick = 0.044;

    // 1. 倒角双弧胡桃木台面 + 嵌入雪瓷白大理石面
    const topGeo = buildExtrudedPlanGeo(makeSalonShape(hw, depth), topThick, bevel);
    const topMesh = new THREE.Mesh(topGeo, mats.walnut);
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    cg.add(topMesh);

    const inlayGeo = buildExtrudedPlanGeo(makeSalonShape(hw - 0.055, depth - 0.055), 0.012, 0.004);
    const inlayMesh = new THREE.Mesh(inlayGeo, mats.snowMarble);
    inlayMesh.position.y = height - 0.002;
    cg.add(inlayMesh);

    // 2. 雕花木裙边与香槟金花饰扣
    const apronGeo = buildExtrudedPlanGeo(makeSalonShape(hw - 0.06, depth - 0.06), 0.10, 0.008);
    const apron = new THREE.Mesh(apronGeo, mats.walnutDark);
    apron.position.y = height - topThick - bevel - 0.005;
    cg.add(apron);

    const rosGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 0.02, 8));
    rosGeo.rotateX(Math.PI * 0.5);
    [-1, 1].forEach((side) => {
      [-hw * 0.42, 0, hw * 0.42].forEach((ox) => {
        const ros = new THREE.Mesh(rosGeo, mats.gold);
        ros.position.set(ox, height - 0.11, side * (depth * 0.5 - 0.02));
        cg.add(ros);
      });
    });

    // 3. 四根车削胡桃木桌腿 + 黄铜套环 + 底层置物搁板
    const legScaleY = (height - topThick - bevel - 0.02) / 0.76;
    const legPts = [
      [-hw + 0.30, -depth * 0.30],
      [hw - 0.30, -depth * 0.30],
      [-hw + 0.30, depth * 0.30],
      [hw - 0.30, depth * 0.30],
    ];
    for (let i = 0; i < legPts.length; i++) {
      const [lx, lz] = legPts[i];
      const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const c1 = new THREE.Mesh(legCollarGeo, mats.gold);
      c1.position.set(lx, 0.055 * legScaleY, lz);
      const c2 = new THREE.Mesh(legCollarGeo, mats.gold);
      c2.position.set(lx, 0.64 * legScaleY, lz);
      cg.add(leg, c1, c2);
    }

    const shelfGeo = buildExtrudedPlanGeo(makeSalonShape(hw - 0.16, depth - 0.16), 0.024, 0.006);
    const shelf = new THREE.Mesh(shelfGeo, mats.walnutDark);
    shelf.position.y = 0.23;
    cg.add(shelf);

    // 4. 落地接触阴影
    cg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.34,
      d: depth + 0.34,
      opacity: 0.44,
      y: shadowY,
    }));

    return { group: cg, surfaceY: height + 0.002, shelfY: 0.242 };
  }

  // =========================================================================
  // 1. R5 招牌定制英雄器物 ①：雕花胡桃木鎏金三层下午茶甜点推车
  //    位于 (-2.12, 0, 2.30)，精准落于 hero/near/props 三机位黄金构图位，中央通道 [-1.2..+1.2] 100% 畅通！
  // =========================================================================
  const trolleyGroup = new THREE.Group();
  trolleyGroup.name = 'parlor_hero_tea_trolley';
  trolleyGroup.position.set(-2.12, 0, 2.30);
  trolleyGroup.rotation.y = 0.24;
  group.add(trolleyGroup);

  const TROLLEY_RX = 0.68;
  const TROLLEY_RZ = 0.42;
  const TROLLEY_TOP_Y = 0.84;
  const TROLLEY_MID_Y = 0.54;
  const TROLLEY_LOW_Y = 0.24;

  // 推车接触阴影（落于中央绯红花毯顶面 y = 0.041）
  trolleyGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.72,
    d: 1.24,
    opacity: 0.46,
    y: CARPET_TOP_Y + 0.001,
  }));

  // 1a. 三层倒角椭圆胡桃木托盘 + 顶层雪瓷大理石嵌板 + 鎏金雕花护栏围杆
  const topTrayGeo = buildExtrudedPlanGeo(makeOvalShape(TROLLEY_RX, TROLLEY_RZ), 0.036, 0.012);
  const topTray = new THREE.Mesh(topTrayGeo, mats.walnut);
  topTray.position.y = TROLLEY_TOP_Y - 0.012;
  topTray.castShadow = true;
  topTray.receiveShadow = true;

  const topMarbleGeo = buildExtrudedPlanGeo(makeOvalShape(TROLLEY_RX - 0.055, TROLLEY_RZ - 0.048), 0.010, 0.004);
  const topMarble = new THREE.Mesh(topMarbleGeo, mats.snowMarble);
  topMarble.position.y = TROLLEY_TOP_Y;

  const midTrayGeo = buildExtrudedPlanGeo(makeOvalShape(TROLLEY_RX - 0.04, TROLLEY_RZ - 0.035), 0.028, 0.009);
  const midTray = new THREE.Mesh(midTrayGeo, mats.walnutDark);
  midTray.position.y = TROLLEY_MID_Y;

  const lowTray = new THREE.Mesh(midTrayGeo, mats.walnut);
  lowTray.position.y = TROLLEY_LOW_Y;
  trolleyGroup.add(topTray, topMarble, midTray, lowTray);

  // 顶层与底层鎏金围栏椭圆扶手 + 12 根细车制护栏立杆
  const railRingGeo = tracker.geo(new THREE.TorusGeometry(1.0, 0.013, 8, 36));
  railRingGeo.rotateX(Math.PI * 0.5);
  const topRail = new THREE.Mesh(railRingGeo, mats.gold);
  topRail.scale.set(TROLLEY_RX - 0.025, 1.0, TROLLEY_RZ - 0.022);
  topRail.position.y = TROLLEY_TOP_Y + 0.072;
  const lowRail = new THREE.Mesh(railRingGeo, mats.brass);
  lowRail.scale.set(TROLLEY_RX - 0.06, 1.0, TROLLEY_RZ - 0.052);
  lowRail.position.y = TROLLEY_LOW_Y + 0.064;
  trolleyGroup.add(topRail, lowRail);

  const railSpindleGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.010, 0.074, 6));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sp = new THREE.Mesh(railSpindleGeo, mats.gold);
    sp.position.set(Math.cos(a) * (TROLLEY_RX - 0.028), TROLLEY_TOP_Y + 0.036, Math.sin(a) * (TROLLEY_RZ - 0.025));
    trolleyGroup.add(sp);
  }

  // 1b. 四根车削黄铜雕花立柱 + S 型弯曲推手（TubeGeometry + LatheGeometry 手柄）
  const trolleyPostProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.02),
    new THREE.Vector2(0.018, 0.16),
    new THREE.Vector2(0.028, 0.22),
    new THREE.Vector2(0.018, 0.30),
    new THREE.Vector2(0.028, 0.52),
    new THREE.Vector2(0.018, 0.62),
    new THREE.Vector2(0.024, 0.72),
  ];
  const trolleyPostGeo = tracker.geo(new THREE.LatheGeometry(trolleyPostProfile, 10));
  const postAngles = [0.22, 0.78, 1.22, 1.78];
  for (let i = 0; i < postAngles.length; i++) {
    const a = postAngles[i] * Math.PI;
    const post = new THREE.Mesh(trolleyPostGeo, mats.gold);
    post.position.set(Math.cos(a) * (TROLLEY_RX - 0.08), 0.14, Math.sin(a) * (TROLLEY_RZ - 0.06));
    trolleyGroup.add(post);
  }

  // 右侧弧形推手架 + 车削胡桃木推柄
  [-0.24, 0.24].forEach((hz) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(TROLLEY_RX - 0.06, TROLLEY_TOP_Y + 0.01, hz),
      new THREE.Vector3(TROLLEY_RX + 0.11, TROLLEY_TOP_Y + 0.06, hz),
      new THREE.Vector3(TROLLEY_RX + 0.18, TROLLEY_TOP_Y + 0.17, hz),
    ]);
    trolleyGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.013, 8, false)), mats.gold));
  });
  const handleGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.019, 0.019, 0.52, 12)), mats.walnut);
  handleGrip.rotation.x = Math.PI * 0.5;
  handleGrip.position.set(TROLLEY_RX + 0.18, TROLLEY_TOP_Y + 0.17, 0);
  trolleyGroup.add(handleGrip);

  // 1c. 两枚精雕维多利亚辐条大铜轮（左侧）+ 两枚万向前导小铜轮（右侧）
  const wheelRimGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.015, 8, 24));
  const wheelHubGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.036, 12));
  wheelHubGeo.rotateX(Math.PI * 0.5);
  const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.35, 6));
  const casterGeo = tracker.geo(new THREE.TorusGeometry(0.065, 0.014, 8, 16));

  [-TROLLEY_RZ + 0.02, TROLLEY_RZ - 0.02].forEach((wz) => {
    const wg = new THREE.Group();
    wg.position.set(-TROLLEY_RX * 0.62, 0.195, wz);
    wg.add(new THREE.Mesh(wheelRimGeo, mats.gold));
    wg.add(new THREE.Mesh(wheelHubGeo, mats.brass));
    for (let s = 0; s < 4; s++) {
      const sp = new THREE.Mesh(spokeGeo, mats.gold);
      sp.rotation.z = (s / 4) * Math.PI;
      wg.add(sp);
    }
    trolleyGroup.add(wg);

    const caster = new THREE.Mesh(casterGeo, mats.brass);
    caster.position.set(TROLLEY_RX * 0.60, 0.095, wz * 0.78);
    const cFork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.14, 8)), mats.gold);
    cFork.position.set(TROLLEY_RX * 0.60, 0.165, wz * 0.78);
    trolleyGroup.add(caster, cFork);
  });

  // 1d. 推车顶层：H.createTeaServiceSet（三姐妹雪瓷皇家蓝银边茶具组与三层点心塔，带袅袅热气）+ 蜂蜜杏仁玛德琳碟
  const trolleyTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.72,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf8fbff,
    goldColor: 0xe6c776,
    accentBlue: 0x1658eb,
  });
  trolleyTeaSet.position.set(-0.08, TROLLEY_TOP_Y + 0.008, 0.0);
  trolleyGroup.add(trolleyTeaSet);

  // 蜂蜜杏仁茶点专属鎏金贝壳碟（互动亮点物）
  const pastryDish = new THREE.Group();
  pastryDish.position.set(0.38, TROLLEY_TOP_Y + 0.008, 0.06);
  const dishBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.095, 0.022, 18)), mats.silver);
  dishBase.position.y = 0.011;
  const dishRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.007, 6, 20)), mats.gold);
  dishRim.rotation.x = Math.PI * 0.5;
  dishRim.position.y = 0.022;
  pastryDish.add(dishBase, dishRim);

  const madeleineGeo = tracker.geo(new THREE.SphereGeometry(0.032, 10, 8));
  const icingGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 6));
  const pastryCoords = [
    [-0.045, 0.034, -0.025],
    [0.045, 0.034, -0.020],
    [0.0, 0.034, 0.048],
    [0.0, 0.064, 0.005],
  ];
  for (let i = 0; i < pastryCoords.length; i++) {
    const [px, py, pz] = pastryCoords[i];
    const mad = new THREE.Mesh(madeleineGeo, mats.honeyPastry);
    mad.scale.set(1.2, 0.72, 0.9);
    mad.position.set(px, py, pz);
    mad.rotation.y = i * 1.1;
    const glaze = new THREE.Mesh(icingGeo, mats.almondGlaze);
    glaze.scale.set(1.0, 0.45, 1.0);
    glaze.position.set(px, py + 0.020, pz);
    pastryDish.add(mad, glaze);
  }
  trolleyGroup.add(pastryDish);

  // 中层与底层陈设：叠放骨瓷甜点碟、水晶蜂蜜糖罐与折角奶油餐巾
  const stackPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.085, 0.016, 16));
  for (let p = 0; p < 4; p++) {
    const pl = new THREE.Mesh(stackPlateGeo, mats.snowMarble);
    pl.position.set(-0.26, TROLLEY_MID_Y + 0.014 + p * 0.017, 0.02);
    trolleyGroup.add(pl);
  }
  const honeyJarProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.072, 0.045),
    new THREE.Vector2(0.068, 0.115),
    new THREE.Vector2(0.046, 0.145),
    new THREE.Vector2(0.052, 0.162),
  ];
  const honeyJar = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(honeyJarProfile, 16)), mats.crystalGlass);
  honeyJar.position.set(0.24, TROLLEY_MID_Y + 0.008, -0.04);
  const honeyCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.058, 0.095, 12)), mats.honeyPastry);
  honeyCore.position.set(0.24, TROLLEY_MID_Y + 0.062, -0.04);
  const jarKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.02, 8, 8)), mats.gold);
  jarKnob.position.set(0.24, TROLLEY_MID_Y + 0.182, -0.04);
  const napkinFold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.036, 0.18)), mats.linen);
  napkinFold.position.set(-0.18, TROLLEY_LOW_Y + 0.024, 0.02);
  napkinFold.rotation.y = 0.22;
  const spareTeapot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 14, 12)), mats.porcelain);
  spareTeapot.scale.set(1.1, 0.82, 1.1);
  spareTeapot.position.set(0.24, TROLLEY_LOW_Y + 0.088, 0.0);
  trolleyGroup.add(honeyJar, honeyCore, jarKnob, napkinFold, spareTeapot);

  // 品尝茶点互动时的暖金蜜香光晕精灵
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const trolleyGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffdf8c,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const trolleyGlow = new THREE.Sprite(trolleyGlowMat);
  trolleyGlow.position.set(0.18, TROLLEY_TOP_Y + 0.36, 0.04);
  trolleyGlow.scale.set(1.35, 1.15, 1);
  trolleyGroup.add(trolleyGlow);

  updaters.push((dt, elapsed) => {
    trolleyTeaSet.update(elapsed);
  });

  // =========================================================================
  // 2. R5 招牌定制英雄器物 ②：胡桃木雕花午后手记边几 + 冰蓝绣球青花花瓶 + 沙龙手记
  //    位于 (-4.45, 0, 2.38)，优雅呼应左侧壁炉区且完全避让通道与壁炉交互
  // =========================================================================
  const chronicleConsole = createCarvedSalonConsole({
    width: 1.76,
    depth: 0.74,
    height: 0.82,
    shadowY: CARPET_TOP_Y + 0.001,
  });
  chronicleConsole.group.position.set(-4.45, 0, 2.38);
  chronicleConsole.group.rotation.y = 0.16;
  group.add(chronicleConsole.group);

  // 边几右侧：时尚画报、乐谱与摊开的《三姐妹午后茶会记录》（H.createDetailedBookstack）
  const chronicleBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 14,
    withShadow: true,
  });
  chronicleBooks.position.set(0.06, chronicleConsole.surfaceY, 0.02);
  chronicleConsole.group.add(chronicleBooks);

  // 边几左侧：青花雪瓷高脚花瓶插冰蓝绣球与白玫瑰
  const consoleVase = createHydrangeaRoseVase({ scale: 0.96, seed: 29 });
  consoleVase.position.set(-0.56, chronicleConsole.surfaceY, -0.02);
  chronicleConsole.group.add(consoleVase);

  // 边几一角的沙龙烫金请柬卡片与火漆印章
  const cardMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.006, 0.125)), mats.salonCard);
  cardMesh.position.set(0.64, chronicleConsole.surfaceY + 0.005, 0.10);
  cardMesh.rotation.y = -0.35;
  const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.008, 12)), mats.waxSeal);
  waxSeal.position.set(0.64, chronicleConsole.surfaceY + 0.011, 0.10);
  const stampHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.022, 0.095, 10)), mats.gold);
  stampHandle.position.set(0.58, chronicleConsole.surfaceY + 0.048, -0.10);
  chronicleConsole.group.add(cardMesh, waxSeal, stampHandle);

  // 翻阅手记互动时的冰蓝暖金柔光晕
  const chronicleGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const chronicleGlow = new THREE.Sprite(chronicleGlowMat);
  chronicleGlow.position.set(0.22, chronicleConsole.surfaceY + 0.34, 0.04);
  chronicleGlow.scale.set(1.38, 1.12, 1);
  chronicleConsole.group.add(chronicleGlow);

  updaters.push((dt, elapsed) => {
    chronicleBooks.update(elapsed);
  });

  // =========================================================================
  // 3. R5 招牌定制英雄器物 ③：琉璃雪瓷花架柱台（7.05, 0, 2.38）+ 东西翼精雕胡桃木边几
  // =========================================================================
  const floralPedestal = new THREE.Group();
  floralPedestal.name = 'parlor_crystal_floral_pedestal';
  floralPedestal.position.set(7.05, 0, 2.38);
  group.add(floralPedestal);

  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.30, 0.09),
    new THREE.Vector2(0.22, 0.18),
    new THREE.Vector2(0.145, 0.30),
    new THREE.Vector2(0.132, 0.88),
    new THREE.Vector2(0.19, 0.96),
    new THREE.Vector2(0.29, 1.04),
    new THREE.Vector2(0.27, 1.08),
    new THREE.Vector2(0.002, 1.08),
  ];
  const pedColumn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 18)), mats.snowMarble);
  pedColumn.castShadow = true;
  pedColumn.receiveShadow = true;
  const pedGoldBase = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.018, 8, 22)), mats.gold);
  pedGoldBase.rotation.x = Math.PI * 0.5;
  pedGoldBase.position.y = 0.18;
  const pedGoldTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.018, 8, 24)), mats.gold);
  pedGoldTop.rotation.x = Math.PI * 0.5;
  pedGoldTop.position.y = 1.05;

  // 琉璃花钵与丰盈冰蓝绣球白玫瑰盆景
  const bowlProfile = [
    new THREE.Vector2(0.002, 1.08),
    new THREE.Vector2(0.14, 1.09),
    new THREE.Vector2(0.28, 1.24),
    new THREE.Vector2(0.33, 1.38),
    new THREE.Vector2(0.30, 1.40),
    new THREE.Vector2(0.24, 1.25),
    new THREE.Vector2(0.002, 1.15),
  ];
  const crystalBowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bowlProfile, 22)), mats.crystalGlass);
  const bowlRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.315, 0.012, 8, 24)), mats.gold);
  bowlRim.rotation.x = Math.PI * 0.5;
  bowlRim.position.y = 1.39;

  const pedestalFoliage = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 0.78,
    height: 0.58,
    depth: 0.78,
    layers: 7,
    color: 0xeaf5ff,
    swayAmp: 0.020,
    withShadow: false,
    seed: 51,
  });
  pedestalFoliage.position.set(0, 1.28, 0);

  const pedWisteriaAccent = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'wisteria',
    width: 0.64,
    height: 0.48,
    depth: 0.64,
    layers: 5,
    color: 0xf4f8ff,
    swayAmp: 0.018,
    withShadow: false,
    seed: 67,
  });
  pedWisteriaAccent.position.set(0, 1.34, 0);

  floralPedestal.add(
    pedColumn,
    pedGoldBase,
    pedGoldTop,
    crystalBowl,
    bowlRim,
    pedestalFoliage,
    pedWisteriaAccent,
    H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.44, y: 0.009 })
  );
  updaters.push((dt, elapsed) => {
    pedestalFoliage.sway(elapsed, 0.42);
    pedWisteriaAccent.sway(elapsed + 1.1, 0.36);
  });

  // 东西翼雕花胡桃木边几（-10.2, 2.55 与 +10.6, 2.55，严密避开所有门与交互点）
  const westWingConsole = createCarvedSalonConsole({ width: 1.46, depth: 0.66, height: 0.82, shadowY: 0.009 });
  westWingConsole.group.position.set(-10.2, 0, 2.55);
  const westWingVase = createHydrangeaRoseVase({ scale: 0.92, seed: 41 });
  westWingVase.position.set(-0.34, westWingConsole.surfaceY, 0.0);
  const westWingBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 1,
    scale: 0.62,
    seed: 22,
    withShadow: true,
  });
  westWingBooks.position.set(0.28, westWingConsole.surfaceY, 0.04);
  westWingConsole.group.add(westWingVase, westWingBooks);
  group.add(westWingConsole.group);

  const eastWingConsole = createCarvedSalonConsole({ width: 1.46, depth: 0.66, height: 0.82, shadowY: 0.009 });
  eastWingConsole.group.position.set(10.6, 0, 2.55);
  const eastWingVase = createHydrangeaRoseVase({ scale: 0.92, seed: 53 });
  eastWingVase.position.set(0.36, eastWingConsole.surfaceY, 0.0);
  const eastWingBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.62,
    seed: 33,
    withShadow: true,
  });
  eastWingBooks.position.set(-0.24, eastWingConsole.surfaceY, 0.02);
  eastWingConsole.group.add(eastWingVase, eastWingBooks);
  group.add(eastWingConsole.group);
  updaters.push((dt, elapsed) => {
    eastWingBooks.update(elapsed);
  });

  // =========================================================================
  // 4. R5 4 幅巴洛克描金框领地田园与海岸晴帆油画（H.createOrnateFramePainting，含暖光画灯，0 PointLight）
  // =========================================================================
  const paintingSpecs = [
    // 后墙中央落地窗与书架之间黄金空墙段（hero 视角清晰可见）
    { x: 4.35, y: 4.42, z: -5.06, rotY: 0, w: 1.32, h: 1.62, subject: 'estate', seed: 4 },
    // 西侧墙空墙段（育婴室门北侧）
    { x: -15.22, y: 4.18, z: -3.15, rotY: Math.PI * 0.5, w: 1.44, h: 1.18, subject: 'seascape', seed: 8 },
    // 东侧墙空墙段（宴会双开门两侧）
    { x: 15.22, y: 4.18, z: -2.42, rotY: -Math.PI * 0.5, w: 1.46, h: 1.18, subject: 'alpine', seed: 11 },
    { x: 15.22, y: 4.18, z: 2.38, rotY: -Math.PI * 0.5, w: 1.34, h: 1.14, subject: 'stilllife', seed: 6 },
  ];
  const paintings = [];
  for (let i = 0; i < paintingSpecs.length; i++) {
    const ps = paintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: ps.w,
      height: ps.h,
      frameWidth: 0.11,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xe6c46e,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    if (ps.rotY) p.rotation.y = ps.rotY;
    group.add(p);
    paintings.push(p);
  }

  // =========================================================================
  // 5. R5 优雅室内落地烛台灯柱（H.createCarvedLanternPost）
  //    严格预算控制：仅左侧主展位 1 盏在非软渲染模式启用 PointLight（总新增 <= 1，isSoftware 时为 0）
  // =========================================================================
  const lanternSpecs = [
    { x: -3.22, z: 2.52, height: 2.32, withLight: !isSoftware },
    { x: 5.55, z: 2.58, height: 2.32, withLight: false },
    { x: 9.25, z: 2.56, height: 2.26, withLight: false },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: 'standing',
      color: 0xffe09a,
      ironColor: 0x3b312a,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.90,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
  }

  // =========================================================================
  // 6. R6 次级微细节：室内雪瓷绣球白玫瑰盆景花钵 + 散落精致花瓣与请柬卡片 + 茶桌微尘光粒
  // =========================================================================
  const floorPlanterProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.06),
    new THREE.Vector2(0.32, 0.34),
    new THREE.Vector2(0.35, 0.56),
    new THREE.Vector2(0.31, 0.58),
    new THREE.Vector2(0.26, 0.42),
  ];
  const floorPlanterGeo = tracker.geo(new THREE.LatheGeometry(floorPlanterProfile, 18));
  const floorPlanterSpecs = [
    { x: -7.75, z: -4.38, style: 'frostBloom', seed: 73, scale: 0.95 },
    { x: 4.35, z: -4.42, style: 'wisteria', seed: 89, scale: 0.95 },
  ];
  for (let i = 0; i < floorPlanterSpecs.length; i++) {
    const fp = floorPlanterSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(fp.x, 0, fp.z);
    const pot = new THREE.Mesh(floorPlanterGeo, mats.porcelain);
    pot.castShadow = true;
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.33, 0.016, 8, 22)), mats.gold);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.y = 0.57;
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: fp.style,
      width: 0.88,
      height: 0.78,
      depth: 0.88,
      layers: 7,
      color: fp.style === 'frostBloom' ? 0xedf6ff : 0xf2f7ff,
      swayAmp: 0.022,
      withShadow: false,
      seed: fp.seed,
    });
    bush.position.set(0, 0.48, 0);
    pg.add(pot, potRim, bush, H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.42, y: 0.009 }));
    pg.scale.setScalar(fp.scale);
    group.add(pg);
    updaters.push((dt, elapsed, env) => {
      bush.update(elapsed + i * 0.8, env);
    });
  }

  // 6b. 可逆升级 parlor.js 中的低模占位件（壁炉硬圆锥火焰 / 东西角尖锥盆栽 / 壁炉台原始红球花束）
  //     所有被隐藏网格均登记至 restorers，在 dispose() 100% 原样复原，绝不触碰交互点与出口！
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    let replacedHearthCones = 0;
    let replacedCornerLeavesW = 0;
    let replacedCornerLeavesE = 0;
    let replacedMantelSpheres = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // (i) 壁炉内部 3 枚低模硬圆锥火焰（位于 x≈-5.4, y≈0.52, z≈-4.60）
      if (
        gType === 'ConeGeometry' &&
        Math.abs(tmpW.x - (-5.4)) < 0.75 &&
        tmpW.y > 0.15 && tmpW.y < 1.15 &&
        Math.abs(tmpW.z - (-4.60)) < 0.55
      ) {
        hideTemporarily(obj);
        replacedHearthCones++;
        return;
      }

      // (ii) 东西角落雪瓷花盆里的尖刺圆锥叶片（位于 (-13.8,-4.1) 与 (13.9,-4.1)）
      if (
        gType === 'ConeGeometry' &&
        Math.abs((params.height || 0) - 0.95) < 0.12 &&
        Math.abs(tmpW.z - (-4.1)) < 0.55
      ) {
        if (Math.abs(tmpW.x - (-13.8)) < 0.55) {
          hideTemporarily(obj);
          replacedCornerLeavesW++;
          return;
        }
        if (Math.abs(tmpW.x - 13.9) < 0.55) {
          hideTemporarily(obj);
          replacedCornerLeavesE++;
          return;
        }
      }

      // (iii) 壁炉台面双瓷瓶上的低模亮红球花苞（x≈-6.0/-4.8, y≈3.05, z≈-4.62）
      if (
        gType === 'SphereGeometry' &&
        Math.abs((params.radius || 0) - 0.06) < 0.015 &&
        tmpW.y > 2.90 && tmpW.y < 3.25 &&
        Math.abs(tmpW.z - (-4.62)) < 0.25 &&
        tmpW.x > -6.3 && tmpW.x < -4.5
      ) {
        hideTemporarily(obj);
        replacedMantelSpheres++;
      }
    });

    // 高精替代 ①：柔和多层体积感壁炉薪火核心 + 暖金余烬光晕（彻底告别硬圆锥火苗）
    if (replacedHearthCones > 0) {
      const softFireMat = tracker.mat(new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 1.0 },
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
          varying vec2 vUv;
          void main() {
            vec2 p = vUv - vec2(0.5, 0.08);
            float sway = sin(vUv.y * 7.5 - uTime * 7.2) * 0.08 * vUv.y + cos(vUv.y * 12.0 - uTime * 11.4) * 0.04 * vUv.y;
            float dx = abs(p.x + sway) / max(0.08, (1.0 - vUv.y * 0.82) * 0.42);
            float body = smoothstep(1.0, 0.08, dx) * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
            float flick = 0.84 + 0.16 * sin(uTime * 13.5 + vUv.y * 9.0) * cos(uTime * 8.3 - vUv.x * 6.0);
            vec3 outerCol = vec3(1.0, 0.38, 0.08);
            vec3 midCol = vec3(1.0, 0.72, 0.22);
            vec3 coreCol = vec3(1.0, 0.96, 0.78);
            vec3 col = mix(outerCol, midCol, smoothstep(0.15, 0.65, body));
            col = mix(col, coreCol, smoothstep(0.62, 0.96, body) * (1.0 - vUv.y * 0.55));
            float alpha = clamp(body * flick * uIntensity * 0.86, 0.0, 0.95);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }));
      const fireGroup = new THREE.Group();
      fireGroup.position.set(-5.4, 0.22, -4.60);
      const fireCardGeo = tracker.geo(new THREE.PlaneGeometry(0.92, 0.96));
      fireCardGeo.translate(0, 0.48, 0);
      [-0.24, 0.0, 0.24].forEach((ox, idx) => {
        const fc = new THREE.Mesh(fireCardGeo, softFireMat);
        fc.position.set(ox, 0, idx === 1 ? 0.04 : -0.02);
        fc.rotation.y = (idx - 1) * 0.52;
        fc.scale.set(idx === 1 ? 1.05 : 0.78, idx === 1 ? 1.08 : 0.84, 1);
        fireGroup.add(fc);
      });
      const emberBedMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffa64d,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const emberBed = new THREE.Sprite(emberBedMat);
      emberBed.position.set(0, 0.34, 0.08);
      emberBed.scale.set(1.55, 1.05, 1);
      fireGroup.add(emberBed);
      group.add(fireGroup);

      updaters.push((dt, elapsed, env) => {
        const nightBoost = 1.0 + ((env && env.duskFactor) || 0) * 0.16 + ((env && env.nightFactor) || 0) * 0.28;
        softFireMat.uniforms.uTime.value = elapsed;
        softFireMat.uniforms.uIntensity.value = nightBoost;
        emberBedMat.opacity = (0.52 + 0.10 * Math.sin(elapsed * 9.4)) * Math.min(1.3, nightBoost);
      });
    }

    // 高精替代 ②：东西两角雪瓷大盆的高雅霜花+常春藤盆景（无尖刺圆锥）
    const cornerReplacements = [];
    if (replacedCornerLeavesW > 0) cornerReplacements.push({ x: -13.8, z: -4.1, seed: 613 });
    if (replacedCornerLeavesE > 0) cornerReplacements.push({ x: 13.9, z: -4.1, seed: 641 });
    for (let i = 0; i < cornerReplacements.length; i++) {
      const cr = cornerReplacements[i];
      const baseIvy = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: 'ivy',
        width: 1.08,
        height: 1.04,
        depth: 1.08,
        layers: 7,
        color: 0xecf8ee,
        swayAmp: 0.022,
        withShadow: false,
        seed: cr.seed,
      });
      baseIvy.position.set(cr.x, 0.48, cr.z);
      const topFrost = H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: 'frostBloom',
        width: 0.88,
        height: 0.72,
        depth: 0.88,
        layers: 6,
        color: 0xf4faff,
        swayAmp: 0.020,
        withShadow: false,
        seed: cr.seed + 17,
      });
      topFrost.position.set(cr.x, 0.72, cr.z);
      group.add(baseIvy, topFrost);
      updaters.push((dt, elapsed, env) => {
        baseIvy.update(elapsed + i * 0.7, env);
        topFrost.update(elapsed + i * 0.7 + 0.5, env);
      });
    }

    // 高精替代 ③：壁炉台面双雪瓷花瓶的精巧雪白冰蓝霜花插花
    if (replacedMantelSpheres > 0) {
      [-6.0, -4.8].forEach((vx, vi) => {
        const mantelBouquet = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: 'frostBloom',
          width: 0.36,
          height: 0.30,
          depth: 0.36,
          layers: 5,
          color: 0xf6fbff,
          swayAmp: 0.014,
          withShadow: false,
          seed: 701 + vi * 29,
        });
        mantelBouquet.position.set(vx, 2.98, -4.62);
        group.add(mantelBouquet);
        updaters.push((dt, elapsed) => {
          mantelBouquet.sway(elapsed + vi * 0.9, 0.28);
        });
      });
    }
  }

  // 散落精致雪白/香槟花瓣与少量沙龙请柬纸片（H.createGroundScatterCluster，严格控制密度与高度）
  const scatterSpecs = [
    { type: 'petals', x: -1.35, z: -3.62, w: 1.9, d: 0.85, count: 10, scale: 0.78, color: 0xfffdf6, y: 0.014, seed: 103 },
    { type: 'petals', x: 1.45, z: -3.62, w: 1.9, d: 0.85, count: 10, scale: 0.78, color: 0xf2f8ff, y: 0.014, seed: 127 },
    { type: 'petals', x: -2.22, z: 2.12, w: 1.5, d: 0.75, count: 8, scale: 0.72, color: 0xfff8e7, y: CARPET_TOP_Y + 0.004, seed: 149 },
    { type: 'letters', x: -4.15, z: 1.92, w: 0.95, d: 0.55, count: 3, scale: 0.66, color: 0x1658eb, y: CARPET_TOP_Y + 0.005, seed: 173 },
  ];
  const scatterClusters = [];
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

  // R7 近景下午茶推车与花架上方柔亮阳光微尘（增强 props 镜头近距呼吸感）
  const localMoteSpecs = [
    { x: -2.12, y: 1.75, z: 2.15, w: 2.4, h: 2.4, d: 1.8, count: isSoftware ? 22 : 34, seed: 811 },
    { x: 2.45, y: 1.85, z: -0.25, w: 2.8, h: 2.5, d: 2.2, count: isSoftware ? 22 : 34, seed: 853 },
  ];
  const localMotes = [];
  for (let i = 0; i < localMoteSpecs.length; i++) {
    const lm = localMoteSpecs[i];
    const m = H.createSunbeamDustMotes(tracker, {
      count: lm.count,
      width: lm.w,
      height: lm.h,
      depth: lm.d,
      colors: [0xfff5cc, 0xffe49c, 0xe0f2fe, 0xbae6fd],
      size: 18,
      opacity: 0.62,
      speed: 0.24,
      seed: lm.seed,
    });
    m.position.set(lm.x, lm.y, lm.z);
    group.add(m);
    localMotes.push(m);
  }

  // =========================================================================
  // 7. R8 新增 2 处原著克制西幻风 [E] 微交互（与既有 5 出口 / 5 交互 / 爱丽丝零重叠）
  // =========================================================================
  const state = {
    trolleyIdx: 0,
    trolleyPulse: 0,
    chronicleIdx: 0,
    chroniclePulse: 0,
  };

  const interactDefs = [
    {
      id: 'honey_tea_trolley',
      label: '品尝三层架上的蜂蜜杏仁茶点',
      prompt: '按 [E] 品尝推车上的蜂蜜杏仁茶点',
      x: -2.02,
      z: 1.32,
      radius: 1.55,
      markerColor: 0xf2cb72,
      onInteract(api) {
        const msg = TROLLEY_PASTRY_NOTES[state.trolleyIdx % TROLLEY_PASTRY_NOTES.length];
        state.trolleyIdx++;
        state.trolleyPulse = 1.0;
        api.playSfx('chime');
        scheduleLater(() => api.playSfx('water'), 220);
        api.triggerAtmospherePulse({ color: 0xffe094, intensity: 4.2, x: -2.12, y: 1.45, z: 2.30 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'sisters_tea_chronicle',
      label: '翻阅三姐妹午后茶会手记',
      prompt: '按 [E] 翻阅三姐妹午后茶会手记',
      x: -4.45,
      z: 1.35,
      radius: 1.55,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = TEA_CHRONICLE_NOTES[state.chronicleIdx % TEA_CHRONICLE_NOTES.length];
        state.chronicleIdx++;
        state.chroniclePulse = 1.0;
        api.playSfx('paper');
        scheduleLater(() => api.playSfx('chime'), 180);
        api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.0, x: -4.45, y: 1.40, z: 2.38 });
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
    mk.group.position.set(d.x, 0.036, d.z);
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
  // 8. R7 实时帧更新（零每帧 GC 分配）
  // =========================================================================
  const salonLightEnv = {
    sunFactor: 0.8,
    duskFactor: 0.25,
    nightFactor: 0.0,
    fogDensity: 0.0,
    windStrength: 0.16,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || salonLightEnv;

    salonLightEnv.sunFactor = e.sunFactor || 0;
    salonLightEnv.duskFactor = Math.max(e.duskFactor || 0, 0.28);
    salonLightEnv.nightFactor = e.nightFactor || 0;
    salonLightEnv.fogDensity = e.fogDensity || 0;
    salonLightEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.16;

    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.55, salonLightEnv);
    }

    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.8, salonLightEnv);
    }

    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }

    for (let i = 0; i < localMotes.length; i++) {
      localMotes[i].update(safeDt, elapsed, e);
    }

    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }

    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }

    // 推车品茗互动柔光脉冲衰减
    if (state.trolleyPulse > 0.001) {
      state.trolleyPulse = Math.max(0, state.trolleyPulse - safeDt * 0.72);
      const pulse = Math.sin(state.trolleyPulse * Math.PI);
      trolleyGlowMat.opacity = pulse * 0.46;
      const sc = 1.2 + (1.0 - state.trolleyPulse) * 0.42;
      trolleyGlow.scale.set(sc, sc * 0.86, 1);
    } else if (trolleyGlowMat.opacity > 0) {
      trolleyGlowMat.opacity = 0;
    }

    // 三姐妹茶会手记翻阅柔光脉冲衰减
    if (state.chroniclePulse > 0.001) {
      state.chroniclePulse = Math.max(0, state.chroniclePulse - safeDt * 0.70);
      const pulse = Math.sin(state.chroniclePulse * Math.PI);
      chronicleGlowMat.opacity = pulse * 0.42;
      const sc = 1.22 + (1.0 - state.chroniclePulse) * 0.40;
      chronicleGlow.scale.set(sc, sc * 0.84, 1);
    } else if (chronicleGlowMat.opacity > 0) {
      chronicleGlowMat.opacity = 0;
    }
  }

  function dispose() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers.clear();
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
